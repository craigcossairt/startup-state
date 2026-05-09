"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function Nav({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-background/85 border-b border-border">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0 shrink-0">
          <Image
            src="/brand/startup-state-mark.svg"
            alt="Startup State"
            width={28}
            height={28}
            priority
            className="h-7 w-7 shrink-0"
          />
          <span className="hidden sm:inline font-display font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors">
            Startup State
          </span>
          <Image
            src="/brand/goeo-only-black.webp"
            alt="Governor's Office of Economic Opportunity"
            width={140}
            height={36}
            className="hidden md:inline-block h-7 w-auto pl-3 ml-1 border-l border-border opacity-80"
          />
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          <NavLink href="/navigator" active={pathname.startsWith("/navigator")}>
            Navigator
          </NavLink>
          <NavLink href="/map" active={pathname.startsWith("/map")}>
            Map
          </NavLink>
          <NavLink href="/talent" active={pathname.startsWith("/talent")}>
            Talent
          </NavLink>
          <NavLink href="/news" active={pathname.startsWith("/news")}>
            News
          </NavLink>
          <a
            href="https://business.utah.gov/events/list/?tribe_eventcategory%5B0%5D=2732"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex px-3 h-9 items-center text-sm font-semibold rounded-md text-foreground-muted hover:text-foreground hover:bg-background-alt transition-colors"
          >
            Events ↗
          </a>
          {children}
        </nav>
      </div>
    </header>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "px-3 h-9 inline-flex items-center text-sm font-semibold rounded-md transition-colors",
        active
          ? "text-primary bg-accent-soft/40"
          : "text-foreground-muted hover:text-foreground hover:bg-background-alt"
      )}
    >
      {children}
    </Link>
  );
}
