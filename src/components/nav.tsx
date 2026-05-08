"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function Nav({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-background/80 border-b border-border">
      <div className="mx-auto max-w-[1400px] px-6 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="h-6 w-6 rounded bg-primary text-white grid place-items-center font-display font-extrabold text-xs">
            SS
          </div>
          <span className="font-display font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors">
            Startup State
          </span>
          <span className="eyebrow !text-[0.6rem] !mb-0 ml-2 hidden sm:inline">Utah</span>
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink href="/navigator" active={pathname.startsWith("/navigator")}>
            Navigator
          </NavLink>
          <NavLink href="/map" active={pathname.startsWith("/map")}>
            Map
          </NavLink>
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
