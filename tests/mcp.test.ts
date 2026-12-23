import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mcp/route";

function rpc(body: unknown) {
  return POST(new Request("http://localhost/api/mcp", { method: "POST", body: JSON.stringify(body) }));
}

describe("MCP route", () => {
  it("echoes the JSON-RPC request id", async () => {
    const res = await rpc({ jsonrpc: "2.0", id: 7, method: "tools/list" });
    const body = await res.json();
    expect(body.id).toBe(7);
    expect(body.result.tools.map((t: { name: string }) => t.name)).toEqual(["list_concerts", "get_seat_map"]);
  });

  const call = async (name: string, args?: object | null) =>
    (await rpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } })).json();

  it("lists the sample concerts", async () => {
    const { result } = await call("list_concerts");
    expect(result.concerts).toHaveLength(6);
    expect(result.concerts[0].zones[0]).toHaveProperty("price");
  });

  it("answers the seat map of one concert and date", async () => {
    const { result } = await call("get_seat_map", { concert: "piano-khuen" });
    expect(result.zones).toHaveLength(5);
    expect(result.zones[2].openSeats).toHaveLength(result.zones[2].available);
    expect((await call("get_seat_map", { concert: "piano-khuen", date: result.date })).result).toEqual(result);
  });

  it("rejects an unknown concert or date", async () => {
    expect((await call("get_seat_map", { concert: "nope" })).error.code).toBe(-32602);
    expect((await call("get_seat_map", { concert: "piano-khuen", date: "2020-01-01" })).error.code).toBe(-32602);
  });

  it("rejects arguments that are not an object", async () => {
    expect((await call("get_seat_map", null)).error.code).toBe(-32602);
  });

  it("rejects a date that is not text", async () => {
    const { result } = await call("get_seat_map", { concert: "piano-khuen" });
    expect((await call("get_seat_map", { concert: "piano-khuen", date: [result.date] })).error.code).toBe(-32602);
  });

  it("leaves out dates that have passed", async () => {
    vi.useFakeTimers({ now: new Date("2027-02-21T05:00:00Z"), toFake: ["Date"] });
    try {
      const { result } = await call("list_concerts");
      expect(result.concerts.find((c: { id: string }) => c.id === "fah-lang-fon").dates).toEqual(["2027-02-21"]);
      expect((await call("get_seat_map", { concert: "fah-lang-fon", date: "2027-02-20" })).error.code).toBe(-32602);
    } finally {
      vi.useRealTimers();
    }
  });

  it("answers initialize", async () => {
    expect((await (await rpc({ jsonrpc: "2.0", id: 9, method: "initialize" })).json()).result.serverInfo.name).toBe("Ticket Booking");
  });

  it("rejects an unknown tool instead of pretending to call it", async () => {
    const body = await (await rpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "book_seats" } })).json();
    expect(body.result).toBeUndefined();
    expect(body.error.code).toBe(-32602);
  });

  it("answers an unknown method and malformed JSON with JSON-RPC errors", async () => {
    expect((await (await rpc({ jsonrpc: "2.0", id: 5, method: "nope" })).json()).error.code).toBe(-32601);
    const res = await POST(new Request("http://localhost/api/mcp", { method: "POST", body: "{" }));
    expect((await res.json()).error.code).toBe(-32700);
  });
});
