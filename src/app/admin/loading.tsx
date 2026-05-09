import { Loader2 } from "lucide-react";
import { Nav } from "@/components/nav";

export default function Loading() {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-[1200px] px-6 py-20 grid place-items-center">
        <div className="text-center space-y-3 text-foreground-muted">
          <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
          <p className="text-sm">Loading admin tables…</p>
        </div>
      </main>
    </>
  );
}
