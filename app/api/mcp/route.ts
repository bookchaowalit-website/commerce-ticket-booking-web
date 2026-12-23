import { NextResponse } from "next/server";
import { bangkokNow, isOpen, nextDate, seatRows, seatsLeft, showsOn } from "@/lib/concerts";

// Stateless JSON-RPC MCP endpoint over the sample shows. Tickets live only in each visitor's browser, so no tool can
// book and no tool reports anyone's tickets.

type RpcRequest = { id?: number | string | null; method?: string; params?: { name?: string; arguments?: unknown } };

const TOOLS = [
  { name: "list_concerts", description: "The sample concerts with dates, zones and prices in baht (made-up data)", inputSchema: { type: "object", properties: {} } },
  {
    name: "get_seat_map",
    description: "Open seats per zone for one sample concert and date (no visitor bookings)",
    inputSchema: { type: "object", properties: { concert: { type: "string", description: "Concert id from list_concerts" }, date: { type: "string", description: "YYYY-MM-DD, the next date when left out" } }, required: ["concert"] },
  },
];

class RpcError extends Error {
  constructor(readonly code: number, message: string) {
    super(message);
  }
}

function callTool(name: string | undefined, args: unknown = {}) {
  if (typeof args !== "object" || args === null) throw new RpcError(-32602, "arguments must be an object");
  const { concert, date: asked } = args as Record<string, unknown>;
  const now = bangkokNow();
  const shows = showsOn(now).map((show) => ({ ...show, dates: show.dates.filter((day) => isOpen(show, day, now)) }));
  switch (name) {
    case "list_concerts":
      return { concerts: shows.map(({ id, name, genre, city, venue, dates, time, zones }) => ({ id, name, genre, city, venue, dates, time, zones: zones.map((z) => ({ name: z.name, price: z.price })) })) };
    case "get_seat_map": {
      const show = shows.find((item) => item.id === concert);
      if (!show) throw new RpcError(-32602, `No concert ${String(concert)}`);
      const date = asked === undefined ? nextDate(show, now) : asked;
      if (typeof date !== "string" || !show.dates.includes(date)) throw new RpcError(-32602, `No date ${String(date)}`);
      return {
        concert: show.id, date,
        zones: show.zones.map((z) => ({ name: z.name, price: z.price, standing: !z.cols, available: seatsLeft(show, date, z), openSeats: seatRows(show, date, z).flatMap((r) => r.seats).filter((s) => !s.taken).map((s) => s.id) })),
      };
    }
    default:
      throw new RpcError(-32602, `Unknown tool: ${String(name)}`);
  }
}

export async function POST(request: Request) {
  let id: RpcRequest["id"] = null;
  try {
    const body = (await request.json()) as RpcRequest;
    id = body.id ?? null;
    let result: unknown;
    switch (body.method) {
      case "initialize":
        result = { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "Ticket Booking", version: "2.0.0" } };
        break;
      case "tools/list":
        result = { tools: TOOLS };
        break;
      case "tools/call":
        result = callTool(body.params?.name, body.params?.arguments);
        break;
      default:
        throw new RpcError(-32601, `Unknown method: ${String(body.method)}`);
    }
    return NextResponse.json({ jsonrpc: "2.0", id, result });
  } catch (error) {
    const code = error instanceof RpcError ? error.code : -32700;
    const message = error instanceof RpcError ? error.message : "Parse error";
    return NextResponse.json({ jsonrpc: "2.0", id, error: { code, message } }, { status: 400 });
  }
}
