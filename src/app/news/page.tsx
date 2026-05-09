import { ArrowUpRight } from "lucide-react";
import { Nav } from "@/components/nav";

export const dynamic = "force-static";

/**
 * News mirror — items below are the most recent posts from
 * https://startup.utah.gov/news/ (snapshot 2026-05-08). They link back to
 * the canonical article on startup.utah.gov so SEO + content authority stay
 * with the official site. The list is content-managed (not auto-updated)
 * for the hackathon scope; in production this would be backed by either
 * RSS or a Supabase content table that GOED admins edit.
 */
const NEWS_ITEMS: { title: string; date: string; summary: string; url: string }[] = [
  {
    title: "Healthcare Titans Mark Cuban and Chris Klomp Share Entrepreneurial Insights",
    date: "Feb 27, 2026",
    summary:
      "Utah's first Tech Month featured events with state leaders and industry players sharing entrepreneurial insights.",
    url: "https://startup.utah.gov/healthcare-titans-mark-cuban-and-chris-klomp-share-entrepreneurial-insights/",
  },
  {
    title: "Global Pitch Competition Invites Utah Founders to Compete for $1 Million",
    date: "Feb 18, 2026",
    summary:
      "University of Utah's Lassonde Entrepreneur Institute hosts regional pitch event as gateway to global competition.",
    url: "https://startup.utah.gov/global-pitch-competition-invites-utah-founders-to-compete-for-1-million/",
  },
  {
    title: "Silicon Slopes Introduces Fee-Free Program to Strengthen Startup Ecosystem",
    date: "Feb 13, 2026",
    summary:
      "New accelerator-like offering announced at Summit event to support Utah entrepreneurs without fees.",
    url: "https://startup.utah.gov/silicon-slopes-introduces-fee-free-program-to-strengthen-startup-ecosystem/",
  },
  {
    title: "February Newsletter",
    date: "Feb 6, 2026",
    summary:
      "Newsletter highlights Small Business Development Centers as free resources for entrepreneurs starting and growing ventures.",
    url: "https://startup.utah.gov/february-newsletter-2/",
  },
  {
    title: "The Return of Get Started: 2026's First Winners",
    date: "Jan 30, 2026",
    summary:
      "Get Started business challenge relaunches with revamped live format for funding new business concepts.",
    url: "https://startup.utah.gov/the-return-of-get-started-2026s-first-winners/",
  },
  {
    title: "Builder Day: Supporting Utah's Entrepreneur Ecosystem",
    date: "Jan 22, 2026",
    summary:
      "New event in St. George connects Southern Utah startups with top business leaders and resources.",
    url: "https://startup.utah.gov/builder-day-supporting-utahs-entrepreneur-ecosystem/",
  },
  {
    title: "Experience Live Music From the Comfort of Your Couch",
    date: "Jan 15, 2026",
    summary:
      "Founder Zack Amaral created a service combining entrepreneurial passion with accessible live music experiences.",
    url: "https://startup.utah.gov/experience-live-music-from-the-comfort-of-your-couch/",
  },
  {
    title: "SBDCs: Free Support to Help Small Businesses Start and Grow",
    date: "Jan 8, 2026",
    summary:
      "Small Business Development Centers offer industry-agnostic guidance for new and seasoned business owners.",
    url: "https://startup.utah.gov/sbdcs-free-support-to-help-small-businesses-start-and-grow/",
  },
  {
    title: "January 2026 Newsletter",
    date: "Jan 2, 2026",
    summary:
      "Newsletter features Builder Day event launching in Southern Utah to expand startup network support.",
    url: "https://startup.utah.gov/january-2026-newsletter/",
  },
  {
    title: "Acquire Early Capital With the Everyday Entrepreneur Pitch Competition",
    date: "Dec 22, 2025",
    summary:
      "Pitch competition in Six-County area offers fresh founders opportunity to secure capital and validate ideas.",
    url: "https://startup.utah.gov/acquire-early-capital-with-the-everyday-entrepreneur-pitch-competition/",
  },
];

export default function NewsPage() {
  const [feature, ...rest] = NEWS_ITEMS;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-[1200px] px-6 py-12 space-y-10">
        <header className="space-y-3">
          <p className="eyebrow !mb-0">News + announcements</p>
          <h1 className="h-display text-4xl sm:text-5xl">
            What&apos;s happening in <span className="serif-italic text-primary">Utah&apos;s startup ecosystem.</span>
          </h1>
          <p className="text-foreground-muted text-lg max-w-2xl">
            Curated from{" "}
            <a
              href="https://startup.utah.gov/news/"
              className="underline underline-offset-2 hover:text-foreground"
              target="_blank"
              rel="noopener noreferrer"
            >
              startup.utah.gov/news
            </a>
            . Click any headline for the full article.
          </p>
        </header>

        {/* Featured */}
        <a
          href={feature.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group block rounded-2xl border border-border bg-background p-8 hover:border-primary/40 hover:shadow-md transition-all"
        >
          <p className="eyebrow !mb-3 !text-primary">Featured</p>
          <h2 className="h-display text-2xl sm:text-3xl mb-3 leading-tight">
            {feature.title}
          </h2>
          <p className="text-base text-foreground-muted leading-relaxed mb-4 max-w-3xl">
            {feature.summary}
          </p>
          <div className="flex items-center gap-3 text-xs text-foreground-muted">
            <span>{feature.date}</span>
            <span className="opacity-50">·</span>
            <span className="inline-flex items-center gap-0.5 text-primary font-semibold">
              Read on startup.utah.gov
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </a>

        {/* Grid of the rest */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rest.map((item) => (
            <li key={item.url}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full rounded-xl border border-border bg-background p-5 hover:border-primary/40 hover:shadow-sm transition-all"
              >
                <p className="text-[11px] text-foreground-muted mb-2">{item.date}</p>
                <h3 className="font-display font-bold text-base leading-snug mb-2 group-hover:text-primary transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-foreground-muted leading-snug line-clamp-3">
                  {item.summary}
                </p>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
