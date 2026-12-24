import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const backendFetch = vi.fn();
const sendRunwayReminderEmail = vi.fn();
const sendJobMatchEmail = vi.fn();
vi.mock("@/lib/backendClient", () => ({ backendFetch: (...args: unknown[]) => backendFetch(...args) }));
vi.mock("@/lib/emails", () => ({
  sendRunwayReminderEmail: (...args: unknown[]) => sendRunwayReminderEmail(...args),
  sendJobMatchEmail: (...args: unknown[]) => sendJobMatchEmail(...args),
}));

import { GET } from "./route";

const TOKEN = "v1.dXx1c2VyLTF8Zm9sbG93LXVwc3wxODAwMDAwMDAw.AAAAAAAAAAAAAAAAAAAAAA";

function run(secret = "cron-test") {
  return GET(new NextRequest("https://novapivots.com/api/cron/welcome-drip", { headers: { authorization: `Bearer ${secret}` } }));
}

/** What the backend returns for day 2 and day 4. */
function backendReturns(day2: unknown, day4: unknown) {
  backendFetch.mockImplementation(async (path: string) => Response.json(path.endsWith("daysAgo=2") ? day2 : day4));
}

describe("welcome-drip cron", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "cron-test");
    backendFetch.mockReset();
    sendRunwayReminderEmail.mockReset().mockResolvedValue(true);
    sendJobMatchEmail.mockReset().mockResolvedValue(true);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends each person the email for their day, with their own unsubscribe token", async () => {
    backendReturns(
      [{ email: "two@example.com", name: "Two", unsubscribeToken: TOKEN }],
      [{ email: "four@example.com", name: "", unsubscribeToken: `${TOKEN}x` }],
    );
    expect(await (await run()).json()).toMatchObject({ sent: 2 });
    expect(sendRunwayReminderEmail.mock.calls).toEqual([["two@example.com", "Two", TOKEN]]);
    expect(sendJobMatchEmail.mock.calls).toEqual([["four@example.com", "", `${TOKEN}x`]]);
  });

  it("sends nothing to people the backend left out or gave no valid token", async () => {
    backendReturns([], [{ email: "old@example.com", name: "Old" }, { email: "bad@example.com", name: "Bad", unsubscribeToken: "nope" }]);
    expect(await (await run()).json()).toMatchObject({ sent: 0 });
    expect(sendRunwayReminderEmail).not.toHaveBeenCalled();
    expect(sendJobMatchEmail).not.toHaveBeenCalled();
  });

  it("sends nothing when the backend can't check who opted out", async () => {
    backendFetch.mockImplementation(async () => new Response("{}", { status: 500 }));
    expect(await (await run()).json()).toMatchObject({ sent: 0 });
    expect(sendRunwayReminderEmail).not.toHaveBeenCalled();
  });

  it("needs the cron secret", async () => {
    expect((await run("wrong")).status).toBe(401);
    expect(backendFetch).not.toHaveBeenCalled();
  });
});
