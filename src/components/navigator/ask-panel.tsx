"use client";

import * as React from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import * as Dialog from "@radix-ui/react-dialog";
import { Sparkles, Send, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Persona } from "@/lib/persona";
import type { ScoredResource } from "@/lib/matching";

type Props = {
  persona: Persona;
  topResources: ScoredResource[];
  demoName?: string;
};

export function AskPanel({ persona, topResources, demoName }: Props) {
  const [open, setOpen] = React.useState(false);

  // The body-payload sent with each request — gets re-evaluated as the user
  // adjusts the form, so the assistant's grounding stays in sync.
  const transport = React.useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: {
            messages,
            persona: { ...persona, demoName },
            resources: topResources.slice(0, 25).map((s) => ({
              title: s.resource.title,
              description: s.resource.description,
              topics: s.resource.topics,
              communities: s.resource.communities,
              link: s.resource.link,
            })),
            ...(typeof body === "object" && body !== null ? body : {}),
          },
        }),
      }),
    [persona, topResources, demoName]
  );

  const { messages, sendMessage, status, error } = useChat({
    transport,
  });

  const [input, setInput] = React.useState("");
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || status === "streaming") return;
    sendMessage({ text: input.trim() });
    setInput("");
  };

  const suggestions = React.useMemo(
    () => buildSuggestions(persona),
    [persona]
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed right-6 bottom-6 z-30 inline-flex items-center gap-2 h-12 rounded-full bg-midnight text-white px-5 shadow-lg hover:bg-onyx transition-colors group"
      >
        <Sparkles className="h-4 w-4 text-accent" />
        <span className="font-display font-bold">Ask the Navigator</span>
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen} modal={false}>
        <Dialog.Portal>
          <Dialog.Content
            onInteractOutside={(e) => e.preventDefault()}
            className="fixed right-0 top-0 z-40 h-full w-full sm:max-w-md bg-background border-l border-border shadow-2xl data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right flex flex-col"
          >
            <header className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h2 className="font-display font-extrabold text-base">Ask the Navigator</h2>
              </div>
              <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </header>

            <div className="px-5 pt-4 pb-2 border-b border-border">
              <p className="text-xs text-foreground-muted leading-relaxed">
                Grounded in the {topResources.length} resources matching your form.
                {demoName ? ` Demo as ${demoName}.` : ""}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.length === 0 && (
                <div className="space-y-2">
                  <p className="eyebrow !mb-1">Try asking</p>
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage({ text: s })}
                      className="block w-full text-left text-sm px-3 py-2 rounded-lg border border-border hover:bg-background-alt hover:border-primary/30 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((m) => (
                <Bubble key={m.id} message={m} />
              ))}

              {status === "streaming" && (
                <div className="flex items-center gap-2 text-foreground-muted text-xs">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Thinking…
                </div>
              )}

              {error && (
                <p className="text-xs text-red-600">
                  Error: {error.message ?? "something went wrong"}
                </p>
              )}
            </div>

            <form
              onSubmit={submit}
              className="border-t border-border p-3 flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about these resources…"
                className="flex-1 h-10 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || status === "streaming"}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function Bubble({ message }: { message: UIMessage }) {
  const role = message.role;
  const text = message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");

  if (!text) return null;

  return (
    <div className={role === "user" ? "flex justify-end" : "flex justify-start"}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          role === "user"
            ? "bg-primary text-white"
            : "bg-background-alt text-foreground"
        }`}
      >
        {role === "assistant" ? (
          <Markdown text={text} />
        ) : (
          <span className="whitespace-pre-wrap">{text}</span>
        )}
      </div>
    </div>
  );
}

/** Tiny inline markdown — bold + paragraphs, nothing fancy. */
function Markdown({ text }: { text: string }) {
  const html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br/>");
  return (
    <div
      className="space-y-2 [&_strong]:text-midnight [&_strong]:font-bold"
      dangerouslySetInnerHTML={{ __html: `<p>${html}</p>` }}
    />
  );
}

function buildSuggestions(persona: Persona): string[] {
  const out: string[] = [];
  if (persona.goal === "Find funding") {
    out.push("Which of these is best for a first non-dilutive grant?");
    out.push("Compare SBIR/STTR routes for someone at my stage.");
  }
  if (persona.communities.includes("Veteran")) {
    out.push("What veteran-specific programs should I prioritize?");
  }
  if (persona.communities.includes("Woman-owned")) {
    out.push("Which programs prioritize women-owned businesses?");
  }
  if (persona.region !== "Wasatch Front") {
    out.push(`Are there programs specifically for ${persona.region}?`);
  }
  if (persona.goal === "Expand internationally") {
    out.push("How does the State International Trade program differ from federal STEP?");
  }
  // Always-on fallbacks
  out.push("In one paragraph, what should I do this week?");
  out.push("Which of these resources is the easiest to start with?");
  return out.slice(0, 4);
}
