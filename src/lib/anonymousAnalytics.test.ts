import { describe, expect, it } from "vitest";
import { isEmbedPath, toAnonymousEvent } from "./anonymousAnalytics";

const base = { token: "t", distinct_id: "$posthog_cookieless", $cookieless_mode: true, $pathname: "/plan" };

describe("toAnonymousEvent", () => {
  it("keeps page views and our own events", () => {
    expect(toAnonymousEvent({ event: "$pageview", properties: base })?.properties).toEqual(base);
    const click = { ...base, location: "hero", utm_source: "linkedin" };
    expect(toAnonymousEvent({ event: "cta_clicked", properties: click })?.properties).toEqual(click);
  });

  it("drops PostHog's automatic events", () => {
    for (const event of ["$autocapture", "$pageleave", "$$heatmap", "$identify", "$set"]) {
      expect(toAnonymousEvent({ event, properties: base })).toBeNull();
    }
  });

  it("drops answers, agreement details and ad click ids", () => {
    const sent = toAnonymousEvent({
      event: "intake_completed",
      properties: {
        ...base,
        has_severance: true,
        employment_type: "full_time",
        dates: 4,
        fbclid: "abc",
        $session_entry_fbclid: "abc",
      },
      $set: { email: "a@b.co" },
      $set_once: { $initial_fbclid: "abc" },
    });
    expect(sent?.properties).toEqual(base);
    expect(sent?.$set).toBeUndefined();
    expect(sent?.$set_once).toBeUndefined();
  });

  it("doesn't count calculators embedded on other sites", () => {
    expect(toAnonymousEvent({ event: "$pageview", properties: { ...base, $pathname: "/embed/cobra" } })).toBeNull();
    expect(isEmbedPath("/embedded-guide")).toBe(false);
  });
});
