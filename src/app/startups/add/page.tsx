import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Nav } from "@/components/nav";
import { AddListingForm } from "@/components/map/add-listing-form";

export const dynamic = "force-static";

export default function AddListingPage() {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-2xl px-6 py-10 space-y-6">
        <Link
          href="/startups"
          className="inline-flex items-center gap-1 text-sm text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to map
        </Link>

        <div className="space-y-2">
          <p className="eyebrow !mb-0">Add your startup</p>
          <h1 className="h-display text-4xl">
            Put your company on the Utah map.
          </h1>
          <p className="serif-italic text-foreground-muted">
            Submit the basics — GOED reviews and approves, then your listing
            goes live. After approval you can claim it via the magic-link flow.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background p-6">
          <AddListingForm />
        </div>

        <p className="text-xs text-foreground-muted flex items-center gap-1.5">
          <ShieldCheck className="h-3 w-3" />
          New submissions enter the GOED review queue. We don&apos;t publish
          listings without approval.
        </p>
      </main>
    </>
  );
}
