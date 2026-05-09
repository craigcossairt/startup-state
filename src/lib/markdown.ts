/**
 * Markdown → HTML helper for Playbook content.
 *
 * Inputs come from two sources, both trusted:
 * 1. journey_step_canonical.body_md — produced by Claude during the
 *    one-shot crawl normalization pass.
 * 2. playbook_synthesis.body_md — produced by Claude per-(step, persona)
 *    in the synthesis layer (M4).
 *
 * We DON'T accept user-submitted markdown anywhere, so XSS via raw HTML
 * isn't a concern. We still pass through `marked.parse()` synchronously
 * with `gfm: true` so we get tables, fenced code, etc. for free.
 */
import { marked } from "marked";

marked.setOptions({
  gfm: true,
  breaks: false,
});

export function renderMarkdown(md: string): string {
  return marked.parse(md, { async: false }) as string;
}
