import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.fn();
vi.mock("@/lib/backendClient", () => ({ backendFetch: (...args: unknown[]) => backendFetch(...args) }));

import { GET, POST } from "./route";

const TOKEN = "v1.ZHx1MXw0MnwxODAwMDAwMDAw.BBBBBBBBBBBBBBBBBBBBBB";

describe("/r/done", () => {
  beforeEach(() => backendFetch.mockReset());

  it("GET previews the deadline and only asks for confirmation", async () => {
    backendFetch.mockResolvedValue(
      new Response(JSON.stringify({ valid: true, title: "File for unemployment benefits", dueDate: "2027-01-09", done: false }), { status: 200 }),
    );
    const res = await GET(new Request(`https://novapivots.com/r/done?t=${TOKEN}`));
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain("Mark &quot;File for unemployment benefits&quot; as done?");
    expect(html).toContain('action="/r/done"');
    expect(backendFetch).toHaveBeenCalledTimes(1);
    expect(backendFetch.mock.calls[0][0]).toBe("/api/reminders/link-preview");
    expect(JSON.parse(backendFetch.mock.calls[0][1].body)).toEqual({ token: TOKEN, purpose: "done" });
  });

  it("POST marks it done", async () => {
    backendFetch.mockResolvedValue(new Response(JSON.stringify({ result: "ok", title: "File for unemployment benefits" }), { status: 200 }));
    const res = await POST(
      new Request("https://novapivots.com/r/done", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: `t=${TOKEN}`,
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Marked as done");
    expect(backendFetch.mock.calls[0][0]).toBe("/api/reminders/done");
  });

  it("says so when the deadline is gone or the link is bad", async () => {
    backendFetch.mockResolvedValue(new Response(JSON.stringify({ result: "not_found" }), { status: 404 }));
    const gone = await POST(new Request(`https://novapivots.com/r/done?t=${TOKEN}`, { method: "POST", body: "" }));
    expect(await gone.text()).toContain("isn&#39;t in your reminders anymore");
    backendFetch.mockReset();
    expect((await GET(new Request("https://novapivots.com/r/done?t=bad"))).status).toBe(400);
    expect(backendFetch).not.toHaveBeenCalled();
  });
});
