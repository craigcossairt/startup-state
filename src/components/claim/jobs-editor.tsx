"use client";

import * as React from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Job = {
  id: string;
  title: string;
  link: string | null;
};

type Props = {
  startupId: string;
  initial: Job[];
};

const MAX_JOBS = 8;

export function JobsEditor({ startupId, initial }: Props) {
  const supabase = React.useMemo(() => createSupabaseBrowserClient(), []);
  const [jobs, setJobs] = React.useState<Job[]>(initial);
  const [title, setTitle] = React.useState("");
  const [link, setLink] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return;
    if (jobs.length >= MAX_JOBS) {
      setError(`Max ${MAX_JOBS} postings.`);
      return;
    }
    setBusy(true);
    const { data, error: insErr } = await supabase
      .from("startup_jobs")
      .insert({
        startup_id: startupId,
        title: title.trim(),
        link: link.trim() || null,
      })
      .select()
      .single();
    setBusy(false);
    if (insErr) {
      setError(insErr.message);
      return;
    }
    setJobs((prev) => [
      ...prev,
      { id: data.id as string, title: data.title as string, link: data.link as string | null },
    ]);
    setTitle("");
    setLink("");
  };

  const remove = async (job: Job) => {
    setError(null);
    const previous = jobs;
    setJobs((prev) => prev.filter((j) => j.id !== job.id));
    const { error: delErr } = await supabase
      .from("startup_jobs")
      .delete()
      .eq("id", job.id);
    if (delErr) {
      setJobs(previous);
      setError(delErr.message);
    }
  };

  return (
    <div className="space-y-3">
      {jobs.length > 0 && (
        <ul className="space-y-2">
          {jobs.map((j) => (
            <li
              key={j.id}
              className="flex items-center gap-2 px-3 py-2.5 rounded-md border border-border"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{j.title}</p>
                {j.link && (
                  <a
                    href={j.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-foreground-muted hover:text-foreground truncate block"
                  >
                    {j.link}
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => remove(j)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt text-foreground-muted hover:text-red-600"
                aria-label={`Remove ${j.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {jobs.length < MAX_JOBS && (
        <form onSubmit={add} className="space-y-2">
          <Input
            placeholder="Senior Product Designer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={busy}
          />
          <div className="flex gap-2">
            <Input
              placeholder="https://yourcompany.com/jobs/12 (optional)"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              disabled={busy}
            />
            <Button type="submit" size="md" disabled={busy || !title.trim()}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add
            </Button>
          </div>
        </form>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
      <p className="text-[11px] text-foreground-muted">
        {jobs.length}/{MAX_JOBS} postings · shown on the investor map slide-over.
      </p>
    </div>
  );
}
