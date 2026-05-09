"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL_REGIONS,
  ALL_SECTORS,
  ALL_STAGES,
  SECTOR_LABEL,
  STAGE_LABEL,
} from "@/lib/startup";

export function AddListingForm() {
  const [form, setForm] = React.useState({
    name: "",
    website: "",
    description: "",
    sector: "Software",
    stage: "Seed",
    region: "Wasatch Front",
    city: "",
    full_address: "",
    submitter_email: "",
  });
  const [status, setStatus] = React.useState<"idle" | "submitting" | "sent" | "error">("idle");
  const [error, setError] = React.useState<string | null>(null);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus("submitting");
    try {
      const res = await fetch("/api/map/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Submit failed");
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div className="rounded-lg border border-primary/40 bg-accent-soft/30 p-4 flex items-start gap-3">
        <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold text-sm">Submission received.</p>
          <p className="text-sm text-foreground-muted mt-1 leading-relaxed">
            GOED will review your listing. Once it&apos;s approved, you&apos;ll
            be able to claim it via{" "}
            <span className="font-mono text-foreground">/claim/&lt;id&gt;</span>
            {" "}— typically within a business day.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Company name" required>
        <Input
          required
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Acme Industries"
          disabled={status === "submitting"}
        />
      </Field>

      <Field label="Website" required>
        <Input
          required
          value={form.website}
          onChange={(e) => set("website", e.target.value)}
          placeholder="acme.com"
          disabled={status === "submitting"}
        />
      </Field>

      <Field label="Description">
        <textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          rows={3}
          className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
          placeholder="What does your company do? One sentence."
          disabled={status === "submitting"}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Sector">
          <Select value={form.sector} onValueChange={(v) => set("sector", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ALL_SECTORS.map((s) => (
                <SelectItem key={s} value={s}>{SECTOR_LABEL[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Stage">
          <Select value={form.stage} onValueChange={(v) => set("stage", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ALL_STAGES.map((s) => (
                <SelectItem key={s} value={s}>{STAGE_LABEL[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Region">
          <Select value={form.region} onValueChange={(v) => set("region", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ALL_REGIONS.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="City">
          <Input
            value={form.city}
            onChange={(e) => set("city", e.target.value)}
            placeholder="Lehi"
            disabled={status === "submitting"}
          />
        </Field>
      </div>

      <Field label="Full address (optional)">
        <Input
          value={form.full_address}
          onChange={(e) => set("full_address", e.target.value)}
          placeholder="123 Main St, Lehi, UT 84043"
          disabled={status === "submitting"}
        />
      </Field>

      <Field label="Your email" required>
        <Input
          required
          type="email"
          value={form.submitter_email}
          onChange={(e) => set("submitter_email", e.target.value)}
          placeholder="you@acme.com"
          disabled={status === "submitting"}
        />
      </Field>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <Button type="submit" disabled={status === "submitting"} className="w-full">
        {status === "submitting" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Submitting…
          </>
        ) : (
          <>
            <Send className="h-3.5 w-3.5" />
            Submit for review
          </>
        )}
      </Button>
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold">
        {label}
        {required && <span className="text-primary"> *</span>}
      </span>
      {children}
    </label>
  );
}
