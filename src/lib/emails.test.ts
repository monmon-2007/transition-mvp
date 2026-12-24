import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendEmail, sendJobMatchEmail, sendRunwayReminderEmail, sendWelcomeEmail } from "./emails";

const TOKEN = "v1.dXx1c2VyLTF8Zm9sbG93LXVwc3wxODAwMDAwMDAw.AAAAAAAAAAAAAAAAAAAAAA";
const LINK = `https://www.novapivots.com/u?t=${TOKEN}`;

type ResendBody = { to: string[]; html: string; text?: string; headers?: Record<string, string> };

// Every test stubs fetch, so nothing is ever sent.
const fetchMock = vi.fn();
const body = (): ResendBody => JSON.parse(fetchMock.mock.calls[0][1].body as string);

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("APP_URL", "https://www.novapivots.com/");
  vi.stubEnv("POSTAL_ADDRESS", "");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe.each([
  ["day 2, runway calculator", sendRunwayReminderEmail],
  ["day 4, job-search tools", sendJobMatchEmail],
])("follow-up email: %s", (_, send) => {
  it("carries the unsubscribe link and one-click headers", async () => {
    expect(await send("jo@example.com", "Jo Li", TOKEN)).toBe(true);
    const mail = body();
    expect(mail.to).toEqual(["jo@example.com"]);
    expect(mail.headers).toEqual({
      "List-Unsubscribe": `<${LINK}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    expect(mail.html).toContain(`<a href="${LINK}"`);
    expect(mail.text).toContain(`Unsubscribe: ${LINK}`);
    expect(mail.text).toContain("You're getting this email because you signed up for NovaPivots.");
    expect(mail.text).toContain(": https://www.novapivots.com/app\n");
    expect(mail.text).not.toMatch(/[<>]|&#?\w+;/);
  });

  it("shows the postal address only when POSTAL_ADDRESS is set", async () => {
    await send("jo@example.com", "Jo", TOKEN);
    expect(body().html).not.toContain("NovaPivots, ");
    fetchMock.mockClear();
    vi.stubEnv("POSTAL_ADDRESS", "PO Box 1 & 2, Example, CA 90000");
    await send("jo@example.com", "Jo", TOKEN);
    expect(body().html).toContain("NovaPivots, PO Box 1 &amp; 2, Example, CA 90000");
    expect(body().text).toContain("NovaPivots, PO Box 1 & 2, Example, CA 90000");
  });

  it("logs the link and headers when there is no Resend key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await send("jo@example.com", "Jo", TOKEN);
    expect(fetchMock).not.toHaveBeenCalled();
    const logged = log.mock.calls[0][0] as string;
    expect(logged).toContain(`List-Unsubscribe: <${LINK}>`);
    expect(logged).toContain("List-Unsubscribe-Post: List-Unsubscribe=One-Click");
    expect(logged).toContain(`Unsubscribe: ${LINK}`);
  });
});

describe("account email", () => {
  it("has no unsubscribe link, extra headers or postal address", async () => {
    vi.stubEnv("POSTAL_ADDRESS", "PO Box 1");
    await sendWelcomeEmail("jo@example.com", "Jo");
    expect(body()).not.toHaveProperty("headers");
    expect(body()).not.toHaveProperty("text");
    expect(body().html).not.toMatch(/unsubscribe|PO Box/i);
    fetchMock.mockClear();
    await sendEmail("jo@example.com", "Your receipt", "<p>Paid</p>", "Paid");
    expect(Object.keys(body()).sort()).toEqual(["from", "html", "subject", "text", "to"]);
  });
});
