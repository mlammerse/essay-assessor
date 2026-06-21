// Turn an AI Gateway / AI SDK error into a short message safe to show a teacher.
// We surface the real cause (wrong key, restricted model, rate limit) instead of
// a generic "something went wrong", so the app is self-diagnosing.
export function friendlyAiError(err: unknown): string {
  const raw =
    (err as { responseBody?: string })?.responseBody ??
    (err instanceof Error ? err.message : "") ??
    "";
  const text = String(raw).toLowerCase();

  if (text.includes("free tier") || text.includes("restrictedmodels") || text.includes("top-up")) {
    return "This Vercel account can't use the selected model on the free tier. Add credits in the Vercel AI dashboard, or set AI_MODEL to a model your plan allows.";
  }
  if (text.includes("401") || text.includes("unauthorized") || text.includes("api key")) {
    return "The AI Gateway couldn't authenticate. Add a valid AI_GATEWAY_API_KEY to .env.local.";
  }
  if (text.includes("rate") && text.includes("limit")) {
    return "Hit the AI Gateway rate limit. Wait a moment and try again.";
  }
  return "The AI request failed. Check the server logs and your AI Gateway setup, then try again.";
}
