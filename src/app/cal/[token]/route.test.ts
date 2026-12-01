import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.fn();
vi.mock("@/lib/backendClient", () => ({ backendFetch: (...args: unknown[]) => backendFetch(...args) }));

import { GET, HEAD } from "./route";

const TOKEN = "abcdefghijklmnopqrstuvwxyzABCDEF";
const ICS = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:NovaPivots deadlines\r\nEND:VCALENDAR\r\n";
const params = (token: string) => ({ params: Promise.resolve({ token }) });

describe("/cal/[token].ics feed proxy", () => {
  beforeEach(() => backendFetch.mockReset());

  it("relays the backend feed as text/calendar, private and not indexed", async () => {
    backendFetch.mockResolvedValue(new Response(ICS, { status: 200, headers: { "content-type": "text/calendar" } }));
    const res = await GET(new Request(`https://novapivots.com/cal/${TOKEN}.ics`, { headers: { "x-forwarded-for": "198.51.100.1" } }), params(`${TOKEN}.ics`));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(ICS);
    expect(res.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("private, max-age=900");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(backendFetch.mock.calls[0][0]).toBe(`/api/calendar/${TOKEN}.ics`);
  });

  it("answers 404 for malformed, unknown or revoked tokens", async () => {
    expect((await GET(new Request("https://novapivots.com/cal/x.ics"), params("x.ics"))).status).toBe(404);
    expect((await GET(new Request("https://novapivots.com/cal/..%2F.ics"), params("../etc.ics"))).status).toBe(404);
    expect(backendFetch).not.toHaveBeenCalled();
    backendFetch.mockResolvedValue(new Response("Not found", { status: 404 }));
    expect((await GET(new Request(`https://novapivots.com/cal/${TOKEN}.ics`), params(`${TOKEN}.ics`))).status).toBe(404);
  });

  it("HEAD returns the headers without a body", async () => {
    backendFetch.mockResolvedValue(new Response(ICS, { status: 200 }));
    const res = await HEAD(new Request(`https://novapivots.com/cal/${TOKEN}.ics`, { method: "HEAD" }), params(`${TOKEN}.ics`));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    expect(await res.text()).toBe("");
  });

  it("limits one address to 60 fetches in ten minutes", async () => {
    backendFetch.mockImplementation(async () => new Response(ICS, { status: 200 }));
    const req = () => new Request(`https://novapivots.com/cal/${TOKEN}.ics`, { headers: { "x-forwarded-for": "192.0.2.77" } });
    let last = 200;
    for (let i = 0; i < 61; i++) last = (await GET(req(), params(`${TOKEN}.ics`))).status;
    expect(last).toBe(429);
  });
});
