"use client";

import { Nav } from "@/components/nav";
import { Button } from "@/components/ui/button";

export default function ClaimError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-2xl px-6 py-20 text-center space-y-4">
        <p className="eyebrow !mb-0">Hmm</p>
        <h1 className="h-display text-3xl">We couldn&apos;t load that claim page.</h1>
        <p className="text-foreground-muted">
          Probably a transient cold-start. Click reload — it usually works on
          the second try.
        </p>
        <Button onClick={() => reset()}>Reload</Button>
      </main>
    </>
  );
}
