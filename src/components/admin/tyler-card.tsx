"use client";

/**
 * A closed greeting card sitting at the bottom of /admin.
 * Click → 3D flip animation reveals a handwritten thank-you message
 * for Tyler Jennings (host of AI Builder Day). Confetti burst on open;
 * type-in animation on the body copy.
 *
 * The closed-card button is styled in brand language (Vibrant Green +
 * topography pattern) so it reads as a deliberate brand moment, not a
 * generic CTA.
 */
import * as React from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { X } from "lucide-react";

const MESSAGE_LINES = [
  "Since you didn’t get the card you were hoping for yesterday,",
  "I made one for you.",
  "Thanks for hosting this event!",
];

const TYPE_SPEED_MS_PER_CHAR = 28;

export function TylerCard() {
  const [open, setOpen] = React.useState(false);

  const fireConfetti = React.useCallback(() => {
    // Three small bursts in brand colors to read as celebratory but not chaotic.
    const colors = ["#00A24C", "#13DF81", "#FFAD00"];
    const opts = {
      particleCount: 60,
      spread: 70,
      startVelocity: 35,
      ticks: 200,
      colors,
      scalar: 0.9,
    } as const;
    confetti({ ...opts, origin: { x: 0.5, y: 0.4 } });
    setTimeout(() => confetti({ ...opts, origin: { x: 0.25, y: 0.5 } }), 100);
    setTimeout(() => confetti({ ...opts, origin: { x: 0.75, y: 0.5 } }), 200);
  }, []);

  const handleOpen = () => {
    setOpen(true);
    fireConfetti();
  };

  // Esc to close
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section
      aria-label="A small thank-you to the AI Builder Day host"
      className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-midnight text-white p-10 mt-12"
    >
      {/* Topography pattern background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage: "url(/brand/topography-tile.webp)",
          backgroundSize: "auto 100%",
          backgroundRepeat: "repeat",
        }}
      />

      <div className="relative grid place-items-center min-h-[280px]">
        {!open ? (
          <button
            type="button"
            onClick={handleOpen}
            className="group relative w-[280px] aspect-[4/3] rounded-lg shadow-[0_18px_42px_-12px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-1deg] focus:outline-none focus-visible:ring-2 focus-visible:ring-bright-green"
            style={{
              background:
                "linear-gradient(140deg, #f6f3ec 0%, #ece5d3 60%, #d9cfb5 100%)",
            }}
          >
            {/* Closed card — embossed mark + label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <Image
                src="/brand/startup-state-mark.svg"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 opacity-80"
              />
              <span className="font-display text-midnight/85 text-sm tracking-wide">
                For Tyler
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-midnight/45">
                Tap to open
              </span>
            </div>
            {/* Subtle corner peek on hover */}
            <span
              aria-hidden
              className="absolute -top-1 -right-1 h-7 w-7 origin-top-right bg-[#fdfaf3] rounded-bl-md shadow-md transition-transform duration-300 group-hover:rotate-[-12deg] group-hover:scale-110"
              style={{
                clipPath: "polygon(0 0, 100% 0, 100% 100%)",
              }}
            />
          </button>
        ) : null}

        <AnimatePresence>
          {open ? (
            <div
              className="absolute inset-0 grid place-items-center"
              style={{ perspective: 1400 }}
            >
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-midnight/40"
                onClick={() => setOpen(false)}
              />

              {/* Card */}
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="A thank-you note for Tyler"
                initial={{ rotateY: 90, opacity: 0, y: 8 }}
                animate={{ rotateY: 0, opacity: 1, y: 0 }}
                exit={{ rotateY: -90, opacity: 0, y: 8 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-[min(560px,90vw)] rounded-xl shadow-[0_40px_80px_-20px_rgba(0,0,0,0.55)] p-10 sm:p-12"
                style={{
                  transformStyle: "preserve-3d",
                  background:
                    "linear-gradient(160deg, #fdfaf3 0%, #f6f1e3 100%)",
                  color: "#0d142b",
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="absolute top-3 right-3 h-7 w-7 grid place-items-center rounded-md text-midnight/60 hover:bg-midnight/10 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>

                <Image
                  src="/brand/startup-state-mark.svg"
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 mb-4 opacity-90"
                />

                <h3
                  className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight mb-5"
                  style={{ color: "#00A24C" }}
                >
                  Tyler &mdash;
                </h3>

                <div
                  className="space-y-2 text-base sm:text-lg leading-snug"
                  style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}
                >
                  {MESSAGE_LINES.map((line, i) => (
                    <TypingLine
                      key={i}
                      text={line}
                      delayMs={i === 0 ? 250 : i * 1200 + 250}
                    />
                  ))}
                </div>

                <p className="mt-8 font-display font-extrabold text-sm tracking-tight">
                  &mdash; Craig{" "}
                  <span className="font-normal text-midnight/55">
                    (and Claude)
                  </span>
                </p>
              </motion.div>
            </div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  );
}

/**
 * Types `text` one character at a time, starting after `delayMs`.
 * Used to give the message a handwritten, time-with-it feel.
 */
function TypingLine({ text, delayMs }: { text: string; delayMs: number }) {
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(0);
    const startTimer = setTimeout(() => {
      let i = 0;
      const tick = () => {
        i += 1;
        setShown(i);
        if (i < text.length) {
          setTimeout(tick, TYPE_SPEED_MS_PER_CHAR);
        }
      };
      tick();
    }, delayMs);
    return () => clearTimeout(startTimer);
  }, [text, delayMs]);

  return (
    <p>
      <span>{text.slice(0, shown)}</span>
      {shown < text.length ? (
        <span className="inline-block w-[1ch] -mb-0.5 animate-pulse text-primary">
          |
        </span>
      ) : null}
    </p>
  );
}
