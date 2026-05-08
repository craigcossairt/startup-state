"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  COMMUNITIES,
  EMPTY_PERSONA,
  GOALS,
  REGIONS,
  REVENUES,
  SECTORS,
  STAGES,
  type Community,
  type Persona,
} from "@/lib/persona";

type Props = {
  value: Persona;
  onChange: (next: Persona) => void;
  onReset?: () => void;
};

export function SmartForm({ value, onChange, onReset }: Props) {
  const set = <K extends keyof Persona>(key: K, v: Persona[K]) =>
    onChange({ ...value, [key]: v });

  const toggleCommunity = (c: Community) => {
    const next = value.communities.includes(c)
      ? value.communities.filter((x) => x !== c)
      : [...value.communities, c];
    set("communities", next);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <p className="eyebrow !mb-0">Tell us about you</p>
        {onReset && (
          <button
            onClick={onReset}
            className="text-xs text-foreground-muted hover:text-foreground transition-colors"
          >
            Reset
          </button>
        )}
      </div>

      <Field label="Where are you in your journey?">
        <Select value={value.stage} onValueChange={(v) => set("stage", v as Persona["stage"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STAGES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Your top goal right now">
        <Select value={value.goal} onValueChange={(v) => set("goal", v as Persona["goal"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GOALS.map((g) => (
              <SelectItem key={g} value={g}>
                {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Sector">
          <Select value={value.sector} onValueChange={(v) => set("sector", v as Persona["sector"])}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SECTORS.map((s) => (
                <SelectItem key={s} value={s}>
                  {prettySector(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Region">
          <Select value={value.region} onValueChange={(v) => set("region", v as Persona["region"])}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Annual revenue">
        <Select value={value.revenue} onValueChange={(v) => set("revenue", v as Persona["revenue"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REVENUES.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field
        label="Identity & community"
        hint="We surface community-specific resources when you self-identify."
      >
        <div className="grid grid-cols-1 gap-2">
          {COMMUNITIES.map((c) => (
            <label
              key={c}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-background-alt cursor-pointer transition-colors"
            >
              <Checkbox
                checked={value.communities.includes(c)}
                onCheckedChange={() => toggleCommunity(c)}
              />
              <span className="text-sm">{c}</span>
            </label>
          ))}
        </div>
      </Field>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div>
        <label className="text-sm font-semibold text-foreground">{label}</label>
        {hint && <p className="text-xs text-foreground-muted mt-0.5">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function prettySector(s: Persona["sector"]): string {
  return (
    {
      Software: "Software / SaaS",
      FinTech: "FinTech",
      BioMedical: "Bio / Medical",
      Manufacturing: "Manufacturing",
      Agriculture: "Agriculture",
      Consumer: "Consumer",
      Energy: "Energy",
      Security: "Security / Defense",
      Marketplaces: "Marketplaces",
      Other: "Other",
    }[s] ?? s
  );
}

// suppress unused warning if EMPTY_PERSONA not imported elsewhere
void EMPTY_PERSONA;
