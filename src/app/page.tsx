import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="relative isolate flex flex-1 items-center justify-center px-6 py-24 sm:py-32 bg-background overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(0,162,76,0.08),transparent_60%)]"
        />
        <div className="mx-auto max-w-4xl text-center">
          <p className="eyebrow mb-6">Startup State · Utah</p>
          <h1 className="h-display text-5xl sm:text-7xl">
            Find what you need to build a Utah startup
            <span className="serif-italic text-primary"> in under two minutes.</span>
          </h1>
          <p className="mt-8 text-lg text-foreground-muted max-w-2xl mx-auto leading-relaxed">
            A personalized guide to Utah&apos;s 200+ founder resources — and the
            investor-ready map of the state&apos;s startup ecosystem.
          </p>
          <div className="mt-12 flex flex-col sm:flex-row gap-3 items-center justify-center">
            <Button asChild size="lg">
              <Link href="/navigator">I&apos;m a founder →</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/map">I&apos;m an investor →</Link>
            </Button>
          </div>
          <p className="mt-12 text-xs text-foreground-muted">
            213 resources · 224 startups · 6 personas tested
          </p>
        </div>
      </section>
    </main>
  );
}
