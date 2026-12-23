import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";

describe("home page", () => {
  it("renders every show, the demo limits and the hub link on the server", () => {
    const html = renderToString(<Home />);
    expect(html).toContain("คืนนี้อยากไปยืนหน้าเวทีไหน");
    expect(html.match(/href="#event-[a-z-]+"/g)).toHaveLength(7);
    expect(html).toContain("ไม่มีการเก็บเงินจริง");
    expect(html).toContain('href="https://bookchaowalit.com/"');
  });
});

describe("sitemap and robots origin", () => {
  // lib/site.ts reads NEXT_PUBLIC_SITE_URL at import: set the env first, then load the routes fresh.
  async function routesWith(url: string | undefined) {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", url ?? "");
    const [{ default: sitemap }, { default: robots }] = await Promise.all([import("@/app/sitemap"), import("@/app/robots")]);
    return { sitemap, robots };
  }
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("defaults to ticket-booking.bookchaowalit.com when NEXT_PUBLIC_SITE_URL is unset", async () => {
    const { sitemap, robots } = await routesWith(undefined);
    expect(sitemap()[0].url).toBe("https://ticket-booking.bookchaowalit.com");
    expect(robots().sitemap).toBe("https://ticket-booking.bookchaowalit.com/sitemap.xml");
  });

  it("uses NEXT_PUBLIC_SITE_URL when set, without a trailing slash", async () => {
    const { sitemap, robots } = await routesWith("https://preview.example.org/");
    expect(sitemap()[0].url).toBe("https://preview.example.org");
    expect(robots().sitemap).toBe("https://preview.example.org/sitemap.xml");
  });
});
