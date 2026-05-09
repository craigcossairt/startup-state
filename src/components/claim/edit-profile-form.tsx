"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  ALL_REVENUES,
  ALL_SECTORS,
  ALL_STAGES,
  SECTOR_LABEL,
  STAGE_LABEL,
  type Startup,
} from "@/lib/startup";

type Props = {
  startup: Startup;
};

const EMPLOYEE_BUCKETS = [
  "1",
  "2-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1K",
  "1K-5K",
  "Undisclosed",
] as const;

export function EditProfileForm({ startup }: Props) {
  const router = useRouter();
  const supabase = React.useMemo(() => createSupabaseBrowserClient(), []);

  const [form, setForm] = React.useState(() => ({
    name: startup.name,
    website: startup.website ?? "",
    linkedin_url: startup.linkedin_url ?? "",
    description: startup.description ?? "",
    full_address: startup.full_address ?? "",
    sector: startup.sector,
    stage: startup.stage ?? null,
    employees_bucket: startup.employees_bucket,
    revenue_bucket: startup.revenue_bucket,
    founding_year: startup.founding_year ?? null,
    is_hiring: startup.is_hiring,
    careers_url: startup.careers_url ?? "",
  }));

  const [status, setStatus] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("saving");
    setErrorMessage(null);
    const payload = {
      ...form,
      website: form.website.trim() || null,
      linkedin_url: form.linkedin_url.trim() || null,
      description: form.description.trim() || null,
      full_address: form.full_address.trim() || null,
      careers_url: form.careers_url.trim() || null,
      founding_year: form.founding_year ? Number(form.founding_year) : null,
    };
    const { error } = await supabase
      .from("startups")
      .update(payload)
      .eq("id", startup.id);
    if (error) {
      setErrorMessage(error.message);
      setStatus("error");
      return;
    }
    setStatus("saved");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Company name">
        <Input
          required
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </Field>

      <Field label="Description">
        <textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          rows={4}
          className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
          placeholder="What does your company do? One short paragraph."
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Website">
          <Input
            value={form.website}
            onChange={(e) => set("website", e.target.value)}
            placeholder="example.com"
          />
        </Field>
        <Field label="LinkedIn">
          <Input
            value={form.linkedin_url}
            onChange={(e) => set("linkedin_url", e.target.value)}
            placeholder="https://linkedin.com/company/..."
          />
        </Field>
      </div>

      <Field label="Full address">
        <Input
          value={form.full_address}
          onChange={(e) => set("full_address", e.target.value)}
          placeholder="123 Main St, City, UT"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Sector">
          <Select value={form.sector} onValueChange={(v) => set("sector", v as typeof form.sector)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_SECTORS.map((s) => (
                <SelectItem key={s} value={s}>
                  {SECTOR_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Stage">
          <Select
            value={form.stage ?? "_none"}
            onValueChange={(v) =>
              set("stage", (v === "_none" ? null : v) as typeof form.stage)
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">— not specified —</SelectItem>
              {ALL_STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STAGE_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Employees">
          <Select value={form.employees_bucket} onValueChange={(v) => set("employees_bucket", v as typeof form.employees_bucket)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EMPLOYEE_BUCKETS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Revenue">
          <Select value={form.revenue_bucket} onValueChange={(v) => set("revenue_bucket", v as typeof form.revenue_bucket)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_REVENUES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Founding year">
        <Input
          type="number"
          min="1800"
          max={String(new Date().getFullYear())}
          value={form.founding_year ?? ""}
          onChange={(e) =>
            set(
              "founding_year",
              e.target.value ? (Number(e.target.value) as unknown as null) : null
            )
          }
          placeholder="2024"
        />
      </Field>

      <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-md border border-border cursor-pointer">
        <Checkbox
          checked={form.is_hiring}
          onCheckedChange={(v) => set("is_hiring", !!v)}
        />
        <div>
          <p className="text-sm font-semibold">Currently hiring</p>
          <p className="text-xs text-foreground-muted">
            When on, your marker shows a green halo on the investor map.
          </p>
        </div>
      </label>

      {form.is_hiring && (
        <Field label="Careers / job postings URL">
          <Input
            value={form.careers_url}
            onChange={(e) => set("careers_url", e.target.value)}
            placeholder="https://yourcompany.com/careers"
          />
        </Field>
      )}

      {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}

      <div className="flex items-center gap-3 pt-2 border-t border-border">
        <Button type="submit" disabled={status === "saving"}>
          {status === "saving" ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" />
              Save changes
            </>
          )}
        </Button>
        {status === "saved" && (
          <span className="inline-flex items-center gap-1 text-sm text-primary">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Saved · audit log updated
          </span>
        )}
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      {children}
    </label>
  );
}
