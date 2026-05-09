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
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
          <Link
            href="/"
            aria-label="Startup State home"
            className="flex items-center gap-2 group shrink-0 hover:opacity-80 transition-opacity"
          >
            <Image
              src="/brand/ss-horiz-color.png"
              alt="Startup State"
              width={140}
              height={36}
              priority
              className="hidden sm:block h-7 w-auto"
            />
            <Image
              src="/brand/startup-state-mark.svg"
              alt="Startup State"
              width={28}
              height={28}
              priority
              className="sm:hidden h-7 w-7"
            />
          </Link>
          <a
            href="https://business.utah.gov/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Governor's Office of Economic Opportunity"
            className="hidden md:inline-flex items-center pl-3 border-l border-border hover:opacity-80 transition-opacity"
          >
            <Image
              src="/brand/goeo-only-color.png"
              alt="Governor's Office of Economic Opportunity"
              width={170}
              height={36}
              className="h-7 w-auto"
            />
          </a>
        </div>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          <NavLink href="/playbook" active={pathname.startsWith("/playbook")}>
            Playbook
          </NavLink>
          <NavLink href="/resources" active={pathname.startsWith("/resources")}>
            Resources
          </NavLink>
          <NavLink href="/startups" active={pathname.startsWith("/startups")}>
            Startups
          </NavLink>
          <NavLink href="/careers" active={pathname.startsWith("/careers")}>
            Careers
          </NavLink>
          <NavLink href="/news" active={pathname.startsWith("/news")}>
            News
          </NavLink>
          <NavLink href="/swag" active={pathname.startsWith("/swag")}>
            Swag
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
