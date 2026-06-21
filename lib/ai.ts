// Central place for the model id. We route through the Vercel AI Gateway by
// passing a plain "provider/model" string — no provider SDK needed. The gateway
// resolves credentials from AI_GATEWAY_API_KEY locally, or OIDC on Vercel.
// Override the model per-environment with AI_MODEL if you want a different tier.
export const MODEL = process.env.AI_MODEL ?? "anthropic/claude-sonnet-4.5";

// Bloom's Taxonomy cognitive levels, lowest → highest order. We deliberately
// target the upper levels for critical-thinking checks.
export const BLOOM_LEVELS = [
  "remember",
  "understand",
  "apply",
  "analyze",
  "evaluate",
  "create",
] as const;

export type BloomLevel = (typeof BLOOM_LEVELS)[number];
