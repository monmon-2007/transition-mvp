import { describe, expect, it } from "vitest";
import { redactAnalyticsUrl, scrubAnalyticsProperties } from "./analyticsUrl";

const site = "https://www.novapivots.com";

describe("redactAnalyticsUrl", () => {
  it("drops tokens, emails and unknown params but keeps campaign tags", () => {
    expect(redactAnalyticsUrl(`${site}/reset-password?token=abc&email=a%40b.co&utm_source=google#x`)).toBe(
      `${site}/reset-password?utm_source=google`,
    );
  });

  it("hides private ids in the path", () => {
    expect(redactAnalyticsUrl(`${site}/agreement/123?t=secret`)).toBe(`${site}/agreement/redacted`);
    expect(redactAnalyticsUrl(`${site}/brief/p_9/print`)).toBe(`${site}/brief/redacted/print`);
  });

  it("leaves public pages alone and rejects bad input", () => {
    expect(redactAnalyticsUrl(`${site}/tools/final-paycheck-deadline/texas`)).toBe(
      `${site}/tools/final-paycheck-deadline/texas`,
    );
    expect(redactAnalyticsUrl("nope")).toBeNull();
  });
});

describe("scrubAnalyticsProperties", () => {
  it("redacts every URL and pathname and leaves other values alone", () => {
    expect(
      scrubAnalyticsProperties({
        $current_url: `${site}/verify-email?token=abc`,
        $session_entry_url: `${site}/agreement/42`,
        $prev_pageview_pathname: "/brief/p_9",
        $referrer: "$direct",
        location: "hero",
        dates: 3,
      }),
    ).toEqual({
      $current_url: `${site}/verify-email`,
      $session_entry_url: `${site}/agreement/redacted`,
      $prev_pageview_pathname: "/brief/redacted",
      $referrer: "$direct",
      location: "hero",
      dates: 3,
    });
  });
});
