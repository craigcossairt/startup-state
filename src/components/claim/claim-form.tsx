"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  startupId: string;
  domain: string | null;
};

export function ClaimForm({ startupId, domain }: Props) {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "submitting" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatus("submitting");
    try {
      const res = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startupId, email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json.error ?? "Could not send the link.");
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Network error");
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div className="rounded-lg border border-primary/40 bg-accent-soft/30 p-4 flex items-start gap-3">
        <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold text-sm">Check your inbox</p>
          <p className="text-sm text-foreground-muted mt-1 leading-relaxed">
            We just sent a one-time sign-in link to{" "}
            <span className="font-mono text-foreground">{email}</span>. Click it
            to verify and start editing this listing.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="text-sm font-semibold">
          Your work email
          {domain && (
            <span className="text-foreground-muted font-normal">
              {" "}
              (must be at <span className="font-mono">@{domain}</span>)
            </span>
          )}
        </span>
        <Input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={domain ? `you@${domain}` : "you@your-company.com"}
          className="mt-1.5"
          disabled={status === "submitting"}
        />
      </label>

      {errorMessage && (
        <p className="text-xs text-red-600">{errorMessage}</p>
      )}

      <Button type="submit" className="w-full" disabled={status === "submitting"}>
        {status === "submitting" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Sending link…
          </>
        ) : (
          <>
            <Mail className="h-3.5 w-3.5" />
            Email me a sign-in link
          </>
        )}
      </Button>

      <p className="text-[10px] text-foreground-muted leading-snug">
        We never store passwords. The link expires in 1 hour. Your IP and
        timestamp are logged for audit.
      </p>
    </form>
  );
}
