"use client";

/**
 * The personalized "this step, for you" panel on /playbook step pages.
 * Streams from /api/playbook/synthesize. Re-runs whenever the URL persona
 * params change (so editing the persona bar re-personalizes the page).
 *
 * Empty-state (no persona): pulls the no-persona "general" cache row OR
 * triggers a fresh synthesis with persona = null. Either way produces a
 * solid baseline page.
 */
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { paramsToPersona } from "@/lib/persona";
import { renderMarkdown } from "@/lib/markdown";
import { Sparkles, Loader2 } from "lucide-react";

type Phase = "idle" | "streaming" | "complete" | "error" | "cache-hit";

type SynthesisPayload = {
  body_md: string;
  week_bullets: string[];
  cited_program_ids: string[];
  cached: boolean;
};

export function StepSynthesisPanel({ stepId }: { stepId: string }) {
  const sp = useSearchParams();
  const hasPersona = sp.has("stage");
  const persona = hasPersona ? paramsToPersona(sp) : null;

  const [phase, setPhase] = React.useState<Phase>("idle");
  const [streamedText, setStreamedText] = React.useState("");
  const [payload, setPayload] = React.useState<SynthesisPayload | null>(null);

  // Re-fetch whenever the persona-bar params change
  const personaKey = React.useMemo(() => {
    if (!persona) return "";
    return [
      persona.stage,
      persona.sector,
      persona.region,
      [...persona.communities].sort().join("|"),
      persona.goal,
      persona.revenue,
    ].join("::");
  }, [persona]);

  React.useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function run() {
      setPhase("streaming");
      setStreamedText("");
      setPayload(null);

      try {
        const resp = await fetch("/api/playbook/synthesize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step_id: stepId, persona }),
          signal: controller.signal,
        });
        if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`);

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Parse SSE messages
          let nl;
          while ((nl = buffer.indexOf("\n\n")) >= 0) {
            const block = buffer.slice(0, nl);
            buffer = buffer.slice(nl + 2);
            const line = block.split("\n").find((l) => l.startsWith("data: "));
            if (!line) continue;
            const raw = line.slice(6);
            if (raw === "[DONE]") return;
            let evt: { phase: string; text?: string; payload?: SynthesisPayload; message?: string };
            try {
              evt = JSON.parse(raw);
            } catch {
              continue;
            }
            if (cancelled) return;
            if (evt.phase === "delta" && evt.text) {
              setStreamedText((prev) => prev + evt.text!);
            } else if (evt.phase === "done" && evt.payload) {
              setPayload(evt.payload);
              setPhase(evt.payload.cached ? "cache-hit" : "complete");
            } else if (evt.phase === "error") {
              throw new Error(evt.message ?? "Unknown error");
            }
          }
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        if (cancelled) return;
        setPhase("error");
        console.error("[playbook synthesis]", e);
      }
    }

    run();
    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepId, personaKey]);

  // Decide what HTML to render
  let bodyHtml = "";
  let bullets: string[] = [];
  if (payload) {
    bodyHtml = renderMarkdown(payload.body_md);
    bullets = payload.week_bullets;
  } else if (phase === "streaming" && streamedText) {
    // Try to extract a partial body_md from the streaming JSON for live preview
    const partial = extractPartialBodyMd(streamedText);
    if (partial) bodyHtml = renderMarkdown(partial);
  }

  const eyebrowLabel =
    phase === "idle"
      ? hasPersona
        ? "Personalized for you"
        : "Personalize this for your business"
      : phase === "streaming"
      ? "Writing this for you…"
      : phase === "cache-hit"
      ? hasPersona
        ? "Personalized for you"
        : "General overview"
      : phase === "complete"
      ? "Personalized for you"
      : phase === "error"
      ? "Couldn't personalize this"
      : "";

  return (
    <section className="bg-background border-b border-border">
      <div className="mx-auto max-w-[860px] px-6 py-10">
        <div
          className="rounded-xl border border-bright-green/40 bg-bright-green/5 p-6 sm:p-7"
          style={{
            background: hasPersona
              ? "linear-gradient(135deg, rgba(0,162,76,0.06) 0%, rgba(19,223,129,0.10) 100%)"
              : undefined,
          }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-primary" />
            <p className="eyebrow !mb-0 !text-primary">{eyebrowLabel}</p>
            {phase === "streaming" ? (
              <Loader2 className="h-3.5 w-3.5 text-primary/70 animate-spin ml-1" />
            ) : null}
          </div>

          {bodyHtml ? (
            <div
              className="playbook-prose"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          ) : phase === "streaming" ? (
            <div className="space-y-2 text-foreground-muted text-sm">
              <div className="h-3 w-3/4 rounded bg-foreground-muted/15 animate-pulse" />
              <div className="h-3 w-5/6 rounded bg-foreground-muted/15 animate-pulse" />
              <div className="h-3 w-2/3 rounded bg-foreground-muted/15 animate-pulse" />
            </div>
          ) : phase === "error" ? (
            <p className="text-sm text-foreground-muted">
              We couldn&apos;t generate the personalized version right now.
              The canonical guidance below still has everything you need.
            </p>
          ) : null}

          {bullets.length > 0 ? (
            <div className="mt-7 rounded-lg bg-background border border-border p-5">
              <p className="eyebrow !mb-2 !text-[0.6rem]">Your week</p>
              <ul className="space-y-1.5">
                {bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm leading-snug">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * The Claude response is a JSON object whose first key is `body_md`.
 * While streaming, we try to fish out the partial markdown content of
 * `body_md` so we can render it live. Best-effort; falls back to the
 * skeleton if extraction fails.
 */
function extractPartialBodyMd(stream: string): string | null {
  const idx = stream.indexOf('"body_md"');
  if (idx < 0) return null;
  // Find the colon + opening quote
  const colon = stream.indexOf(":", idx);
  if (colon < 0) return null;
  const quote = stream.indexOf('"', colon);
  if (quote < 0) return null;
  let out = "";
  let i = quote + 1;
  while (i < stream.length) {
    const ch = stream[i];
    if (ch === "\\") {
      const next = stream[i + 1];
      if (next === "n") out += "\n";
      else if (next === '"') out += '"';
      else if (next === "\\") out += "\\";
      else if (next) out += next;
      i += 2;
      continue;
    }
    if (ch === '"') break; // end of body_md value
    out += ch;
    i += 1;
  }
  return out.length > 4 ? out : null;
}
