"use client";

import Link from "next/link";
import Image from "next/image";
import { Mail, Phone } from "lucide-react";

const FacebookIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.13 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.77-3.89 1.09 0 2.24.19 2.24.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99C18.34 21.13 22 16.99 22 12z" />
  </svg>
);
const InstagramIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16M12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63c-.79.31-1.46.72-2.13 1.39C1.34 2.69.93 3.36.62 4.15.32 4.91.12 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.25 2.14.55 2.91.31.79.72 1.46 1.39 2.13.67.67 1.34 1.08 2.13 1.39.76.3 1.64.5 2.91.55C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.14-.25 2.91-.55.79-.31 1.46-.72 2.13-1.39.67-.67 1.08-1.34 1.39-2.13.3-.76.5-1.64.55-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.25-2.14-.55-2.91-.31-.79-.72-1.46-1.39-2.13C20.31 1.34 19.64.93 18.85.62c-.76-.3-1.64-.5-2.91-.55C15.67.01 15.26 0 12 0zm0 5.84c-3.4 0-6.16 2.76-6.16 6.16s2.76 6.16 6.16 6.16 6.16-2.76 6.16-6.16S15.4 5.84 12 5.84zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" />
  </svg>
);
const LinkedinIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.27 2.36 4.27 5.43v6.31zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
  </svg>
);
const XIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);
const YoutubeIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M23.5 6.2a3.02 3.02 0 0 0-2.13-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.37.51A3.02 3.02 0 0 0 .5 6.2C0 8.07 0 12 0 12s0 3.93.5 5.8a3.02 3.02 0 0 0 2.13 2.14c1.87.51 9.37.51 9.37.51s7.5 0 9.37-.51A3.02 3.02 0 0 0 23.5 17.8c.5-1.87.5-5.8.5-5.8s0-3.93-.5-5.8zM9.6 15.57V8.43L15.82 12 9.6 15.57z" />
  </svg>
);

const NEWSLETTER_URL =
  "https://cdn.forms-content.sg-form.com/06b418c5-1057-11ee-9a80-ca5180dad175";

export function Footer() {
  return (
    <footer className="bg-midnight text-white border-t border-white/10">
      {/* "Let's connect" thin band */}
      <div className="border-b border-white/10">
        <div className="mx-auto max-w-[1200px] px-6 py-3 flex items-center gap-5">
          <span className="eyebrow !text-white/60 !mb-0">Let&apos;s connect</span>
          <div className="flex items-center gap-2.5 text-white/70">
            <SocialLink href="https://www.facebook.com/BusinessUtah/" label="Facebook">
              <FacebookIcon className="h-3.5 w-3.5" />
            </SocialLink>
            <SocialLink href="https://www.instagram.com/businessutah/" label="Instagram">
              <InstagramIcon className="h-3.5 w-3.5" />
            </SocialLink>
            <SocialLink href="https://twitter.com/BusinessUtah" label="X / Twitter">
              <XIcon className="h-3.5 w-3.5" />
            </SocialLink>
            <SocialLink href="https://www.linkedin.com/company/businessutah/" label="LinkedIn">
              <LinkedinIcon className="h-3.5 w-3.5" />
            </SocialLink>
            <SocialLink href="https://www.youtube.com/c/BusinessUtah" label="YouTube">
              <YoutubeIcon className="h-3.5 w-3.5" />
            </SocialLink>
            <SocialLink href="mailto:business@utah.gov" label="Email">
              <Mail className="h-3.5 w-3.5" />
            </SocialLink>
            <SocialLink href="tel:+18014691600" label="Phone">
              <Phone className="h-3.5 w-3.5" />
            </SocialLink>
          </div>
        </div>
      </div>

      {/* Main band — 3-column grid that re-centers cleanly */}
      <div className="mx-auto max-w-[1200px] px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
        {/* Logos column — partner pairing per brand book p13:
            Stacked SS lockup on top → thin divider 1/2 width of widest logo
            → GOEO horizontal lockup below. All centered on the same vertical
            axis so the divider visually sits between equally-balanced logos. */}
        <div className="flex flex-col items-center gap-5 text-center">
          <Link
            href="/"
            aria-label="Startup State home"
            className="inline-block hover:opacity-90 transition-opacity"
          >
            <Image
              src="/brand/ss-stacked-white.png"
              alt="Startup State"
              width={170}
              height={120}
              className="h-24 w-auto"
              priority
            />
          </Link>
          {/* Per brand book: thin separating line, 1/2 width of widest logo,
              centered between the two logos */}
          <div className="h-px w-32 bg-white/30" aria-hidden />
          <a
            href="https://business.utah.gov/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Governor's Office of Economic Opportunity"
            className="inline-block hover:opacity-90 transition-opacity"
          >
            <Image
              src="/brand/goeo-only-white.png"
              alt="Governor's Office of Economic Opportunity"
              width={240}
              height={56}
              className="h-10 w-auto"
            />
          </a>
        </div>

        {/* Address & email */}
        <div className="space-y-2 text-sm text-white/80 leading-relaxed">
          <p>
            Utah Governor&apos;s Office of
            <br />
            Economic Opportunity (GOEO)
          </p>
          <p>
            60 East South Temple, Suite 300
            <br />
            Salt Lake City, Utah 84111-1041
          </p>
          <a
            href="mailto:business@utah.gov"
            className="inline-flex items-center gap-1.5 text-bright-green hover:underline mt-2"
          >
            <Mail className="h-3.5 w-3.5" />
            business@utah.gov
          </a>
        </div>

        {/* Newsletter */}
        <div>
          <p className="eyebrow !text-bright-green !mb-2">Email Newsletter</p>
          <p className="text-sm text-white/80 leading-relaxed mb-4">
            Sign up for our monthly newsletter to learn more about GOEO programs
            and ecosystem activity.
          </p>
          <a
            href={NEWSLETTER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 h-10 rounded-full border-2 border-bright-green text-bright-green px-5 text-sm font-semibold hover:bg-bright-green hover:text-midnight transition-colors"
          >
            Subscribe to Newsletter
          </a>
        </div>
      </div>

      {/* Bottom band */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-[1200px] px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6 text-[11px] text-white/50">
          <div className="flex items-center gap-3">
            <span className="font-display font-extrabold text-white/85 tracking-tight text-lg">
              UTAH
            </span>
            <span className="text-white/50">An official state of Utah website</span>
          </div>
          <div className="flex items-center gap-4 flex-wrap ml-auto">
            <a href="https://utah.gov" target="_blank" rel="noopener noreferrer" className="hover:text-white">
              Utah.gov
            </a>
            <Link href="/" className="hover:text-white">Home</Link>
            <Link href="/admin" className="hover:text-white">GOED admin</Link>
            <a href="https://startup.utah.gov" target="_blank" rel="noopener noreferrer" className="hover:text-white">
              startup.utah.gov ↗
            </a>
            <span className="opacity-60">Built for AI Builder Day</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="h-7 w-7 inline-flex items-center justify-center rounded-md hover:bg-white/10 hover:text-white transition-colors"
    >
      {children}
    </a>
  );
}
