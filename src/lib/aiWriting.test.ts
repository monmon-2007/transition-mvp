import { beforeEach, describe, expect, it, vi } from "vitest";

const backendFetch = vi.fn();
vi.mock("@/lib/backendClient", () => ({ backendFetch: (...args: unknown[]) => backendFetch(...args) }));

import { limitMessage, takeAiDraft } from "./aiWriting";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  backendFetch.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("takeAiDraft", () => {
  it("allows a counted draft and can give it back", async () => {
    backendFetch.mockResolvedValue(json({ counted: true, limit: 10, resetsOn: "2027-01-01" }));
    const use = await takeAiDraft("u 1");
    expect(use.ok).toBe(true);
    expect(backendFetch).toHaveBeenCalledWith("/api/users/u%201/ai-writing", { method: "POST" });
    if (use.ok) await use.giveBack();
    expect(backendFetch).toHaveBeenLastCalledWith("/api/users/u%201/ai-writing", { method: "DELETE" });
  });

  it("gives nothing back when the draft wasn't counted", async () => {
    backendFetch.mockResolvedValue(json({ counted: false, limit: 10, resetsOn: "2027-01-01" }));
    const use = await takeAiDraft("u1");
    if (use.ok) await use.giveBack();
    expect(backendFetch).toHaveBeenCalledTimes(1);
  });

  it("explains the limit and when it resets, without selling the pass", async () => {
    backendFetch.mockResolvedValue(json({ counted: false, limit: 10, resetsOn: "2027-01-01" }, 429));
    const use = await takeAiDraft("u1");
    expect(use.ok).toBe(false);
    if (use.ok) return;
    expect(use.response.status).toBe(429);
    const body = await use.response.json();
    expect(body).toEqual({ error: "You've used this month's 10 free AI drafts. You'll have more on January 1.", code: "MONTHLY_LIMIT" });
    expect(body.error).not.toMatch(/pass|\$/i);
  });

  it.each([404, 500])("refuses when the count can't be checked (%s)", async (status) => {
    backendFetch.mockResolvedValue(json({}, status));
    const use = await takeAiDraft("u1");
    expect(!use.ok && use.response.status).toBe(503);
  });

  it("refuses when the backend is unreachable", async () => {
    backendFetch.mockRejectedValue(new Error("offline"));
    const use = await takeAiDraft("u1");
    expect(!use.ok && use.response.status).toBe(503);
  });
});

describe("limitMessage", () => {
  it("still reads well without a limit or date", () => {
    expect(limitMessage(undefined, "soon")).toBe("You've used this month's free AI drafts.");
  });
});
