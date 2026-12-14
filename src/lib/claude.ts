// Server only. A provider key by itself must never enable visitor-funded requests.
export function claudeEnabled() {
  return process.env.ENABLE_LIVE_CLAUDE === "true" && !!process.env.ANTHROPIC_API_KEY?.trim();
}

export function claudeUnavailable() {
  return Response.json(
    { error: "Live AI is off in this demo. A self-hosted copy needs an Anthropic API key." },
    { status: 403 }
  );
}
