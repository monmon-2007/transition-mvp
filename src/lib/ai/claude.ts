/**
 * Shared Claude Messages API call for the Next.js routes that call Anthropic directly (resume
 * tailoring, cover letters, skill suggestions, negotiation emails). Raw HTTP because the project
 * takes no SDK dependency.
 *
 * - Current models only: ANTHROPIC_FAST_MODEL (default claude-haiku-5-5) and
 *   ANTHROPIC_WRITING_MODEL (default claude-sonnet-5-5). Covered Models (Claude Fable, Claude
 *   Mythos), which require 30-day data retention, are refused.
 * - Effort is always explicit; JSON comes from structured outputs (output_config.format);
 *   no sampling parameters (rejected on API version 2026-10-21); no forced tool use.
 * - Thinking blocks may come first in the response, so the first text block is read.
 * - Server-side refusal fallback is opted into for models that support it.
 */
export const API_VERSION = "2026-10-21";
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";
export const DEFAULT_FAST_MODEL = "claude-haiku-5-5";
export const DEFAULT_WRITING_MODEL = "claude-sonnet-5-5";

export function isCoveredModel(model: string): boolean {
  return /^claude-(fable|mythos)/i.test(model);
}

function pick(env: string | undefined, fallback: string): string {
  const m = env?.trim();
  return m && !isCoveredModel(m) ? m : fallback;
}

export const models = {
  fast: () => pick(process.env.ANTHROPIC_FAST_MODEL, DEFAULT_FAST_MODEL),
  writing: () => pick(process.env.ANTHROPIC_WRITING_MODEL, DEFAULT_WRITING_MODEL),
};

export function anthropicConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function supportsServerFallback(model: string): boolean {
  return model.startsWith("claude-sonnet-5-5") || model.startsWith("claude-opus-5-5") || model === "claude-opus-5";
}

export type ClaudeRequest = {
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  effort: "low" | "medium" | "high";
  /** JSON schema for structured output (every object needs additionalProperties: false). */
  schema?: Record<string, unknown>;
  timeoutMs?: number;
};

export type ClaudeResult =
  | { ok: true; text: string; model: string }
  | { ok: false; reason: "not_configured" | "refused" | "truncated" | "http" | "network" | "empty"; status?: number };

export function buildBody(req: ClaudeRequest): Record<string, unknown> {
  const outputConfig: Record<string, unknown> = { effort: req.effort };
  if (req.schema) outputConfig.format = { type: "json_schema", schema: req.schema };
  const body: Record<string, unknown> = {
    model: req.model,
    max_tokens: req.maxTokens,
    system: req.system,
    output_config: outputConfig,
    messages: [{ role: "user", content: req.user }],
  };
  if (supportsServerFallback(req.model)) body.fallbacks = "default";
  return body;
}

/** Reads a Messages API response body into a result. */
export function parseResponse(data: unknown, model: string): ClaudeResult {
  const d = data as { stop_reason?: string; content?: { type?: string; text?: string }[]; model?: string };
  if (d?.stop_reason === "refusal") return { ok: false, reason: "refused" };
  if (d?.stop_reason === "max_tokens") return { ok: false, reason: "truncated" };
  const block = Array.isArray(d?.content) ? d.content.find((b) => b?.type === "text" && typeof b.text === "string") : undefined;
  let text = block?.text?.trim() ?? "";
  if (text.startsWith("```")) text = text.replace(/^```[a-z]*\n?/i, "").replace(/```\s*$/, "").trim();
  if (!text) return { ok: false, reason: "empty" };
  return { ok: true, text, model: d.model ?? model };
}

export async function callClaude(req: ClaudeRequest): Promise<ClaudeResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, reason: "not_configured" };
  const model = isCoveredModel(req.model) ? DEFAULT_WRITING_MODEL : req.model;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-api-key": key,
    "anthropic-version": API_VERSION,
  };
  if (supportsServerFallback(model)) headers["anthropic-beta"] = FALLBACK_BETA;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify(buildBody({ ...req, model })),
      signal: AbortSignal.timeout(req.timeoutMs ?? 90_000),
    });
    if (!res.ok) {
      console.error("Anthropic API error:", res.status, (await res.text().catch(() => "")).slice(0, 300));
      return { ok: false, reason: "http", status: res.status };
    }
    return parseResponse(await res.json(), model);
  } catch (err) {
    console.error("Anthropic request failed:", err);
    return { ok: false, reason: "network" };
  }
}

/** A strict object schema: every property required, no extras. */
export function objectSchema(properties: Record<string, unknown>): Record<string, unknown> {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}
