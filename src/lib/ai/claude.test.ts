import { afterEach, describe, expect, it } from "vitest";
import { buildBody, isCoveredModel, models, objectSchema, parseResponse } from "./claude";

afterEach(() => {
  delete process.env.ANTHROPIC_FAST_MODEL;
  delete process.env.ANTHROPIC_WRITING_MODEL;
});

describe("Claude helper", () => {
  it("defaults to current models and refuses Covered Models", () => {
    expect(models.fast()).toBe("claude-haiku-5-5");
    expect(models.writing()).toBe("claude-sonnet-5-5");
    process.env.ANTHROPIC_WRITING_MODEL = "claude-fable-5-2";
    expect(models.writing()).toBe("claude-sonnet-5-5");
    expect(isCoveredModel("claude-mythos-5-1")).toBe(true);
  });

  it("sends explicit effort and structured output, never sampling parameters", () => {
    const body = buildBody({ model: "claude-sonnet-5-5", system: "s", user: "u", maxTokens: 1000, effort: "low", schema: objectSchema({ a: { type: "string" } }) });
    expect(body.output_config).toEqual({
      effort: "low",
      format: { type: "json_schema", schema: { type: "object", properties: { a: { type: "string" } }, required: ["a"], additionalProperties: false } },
    });
    expect(body).not.toHaveProperty("temperature");
    expect(body).not.toHaveProperty("tool_choice");
    expect(body.fallbacks).toBe("default");
    expect(buildBody({ model: "claude-haiku-5-5", system: "s", user: "u", maxTokens: 10, effort: "low" })).not.toHaveProperty("fallbacks");
  });

  it("reads the text block after thinking and handles refusals and truncation", () => {
    expect(parseResponse({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: "Hello" }] }, "m")).toEqual({ ok: true, text: "Hello", model: "m" });
    expect(parseResponse({ stop_reason: "refusal", content: [] }, "m")).toEqual({ ok: false, reason: "refused" });
    expect(parseResponse({ stop_reason: "max_tokens", content: [{ type: "text", text: "{" }] }, "m")).toEqual({ ok: false, reason: "truncated" });
  });
});
