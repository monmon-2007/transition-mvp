import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.fn();
vi.mock("@/lib/backendClient", () => ({ backendFetch: (...args: unknown[]) => backendFetch(...args) }));

import { GET, POST } from "./route";

const TOKEN = "v1.dXxhYmMxMjN8fDE4MDAwMDAwMDA.AAAAAAAAAAAAAAAAAAAAAA";

function backendBody(call: number): { token: string; method: string } {
  return JSON.parse(backendFetch.mock.calls[call][1].body as string);
}

describe("/u one-click unsubscribe", () => {
  beforeEach(() => backendFetch.mockReset());

  it("GET only shows a confirm page; link scanners can't unsubscribe anyone", async () => {
    const res = await GET(new Request(`https://novapivots.com/u?t=${TOKEN}`));
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Stop reminder emails?");
    expect(html).toContain('<form method="post" action="/u">');
    expect(html).toContain(`value="${TOKEN}"`);
    expect(res.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("RFC 8058 POST acts at once, without cookies", async () => {
    backendFetch.mockResolvedValue(new Response(JSON.stringify({ result: "ok" }), { status: 200 }));
    const res = await POST(
      new Request(`https://novapivots.com/u?t=${TOKEN}`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
        body: "List-Unsubscribe=One-Click",
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("Unsubscribed\n");
    expect(backendFetch.mock.calls[0][0]).toBe("/api/reminders/unsubscribe");
    expect(backendBody(0)).toEqual({ token: TOKEN, method: "one_click_header" });
    expect(backendFetch.mock.calls[0][1].headers["X-Client-Ip"]).toBe("203.0.113.9");
  });

  it("recognizes a multipart one-click POST", async () => {
    backendFetch.mockResolvedValue(new Response("{}", { status: 200 }));
    const body = '--b\r\nContent-Disposition: form-data; name="List-Unsubscribe"\r\n\r\nOne-Click\r\n--b--\r\n';
    const res = await POST(
      new Request(`https://novapivots.com/u?t=${TOKEN}`, {
        method: "POST",
        headers: { "content-type": "multipart/form-data; boundary=b" },
        body,
      }),
    );
    expect(res.status).toBe(200);
    expect(backendBody(0).method).toBe("one_click_header");
  });

  it("the confirm page's button unsubscribes with method email_link", async () => {
    backendFetch.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await POST(
      new Request("https://novapivots.com/u", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: `t=${TOKEN}`,
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("You won&#39;t get reminder emails anymore");
    expect(backendBody(0)).toEqual({ token: TOKEN, method: "email_link" });
  });

  it("a follow-up link says it stops follow-ups, and posts the same token", async () => {
    // Same shape as the backend's token: purpose|user|scope|expiry (TokenService, FollowUpService.TOKEN_SCOPE).
    const token = `v1.${Buffer.from("u|user-1|follow-ups|1800000000").toString("base64url")}.AAAAAAAAAAAAAAAAAAAAAA`;
    const page = await (await GET(new Request(`https://novapivots.com/u?t=${token}`))).text();
    expect(page).toContain("Stop follow-up emails?");
    expect(page).toContain(`value="${token}"`);
    expect(page).not.toContain("Stop reminder emails");
    expect(backendFetch).not.toHaveBeenCalled();

    backendFetch.mockResolvedValue(new Response("{}", { status: 200 }));
    const done = await POST(
      new Request("https://novapivots.com/u", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: `t=${token}`,
      }),
    );
    expect(await done.text()).toContain("You won&#39;t get follow-up emails anymore");
    expect(backendBody(0)).toEqual({ token, method: "email_link" });
  });

  it("rejects malformed tokens without calling the backend", async () => {
    expect((await GET(new Request("https://novapivots.com/u?t=nope"))).status).toBe(400);
    const res = await POST(new Request("https://novapivots.com/u?t=<script>", { method: "POST", body: "List-Unsubscribe=One-Click" }));
    expect(res.status).toBe(400);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("an expired link is reported, and a down backend asks for a retry", async () => {
    backendFetch.mockResolvedValueOnce(new Response("{}", { status: 400 }));
    expect((await POST(new Request(`https://novapivots.com/u?t=${TOKEN}`, { method: "POST", body: "List-Unsubscribe=One-Click" }))).status).toBe(400);
    backendFetch.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect((await POST(new Request(`https://novapivots.com/u?t=${TOKEN}`, { method: "POST", body: "List-Unsubscribe=One-Click" }))).status).toBe(503);
  });
});
