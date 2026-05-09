import Image from "next/image";
import { Nav } from "@/components/nav";

export const dynamic = "force-static";

type Item = {
  src: string;
  title: string;
  caption: string;
  /** Hex bg color for the product card behind the image */
  bg: string;
  /** Tag line displayed under the product */
  tag: string;
};

const ITEMS: Item[] = [
  {
    src: "/brand/swag/tee.webp",
    title: "Tee",
    caption: "Heather grey · screen-printed mark over Mulish wordmark.",
    bg: "linear-gradient(180deg,#E4E5E7 0%,#D3D4D9 100%)",
    tag: "Apparel",
  },
  {
    src: "/brand/swag/polo.webp",
    title: "Polo",
    caption: "Embroidered Vibrant Green mark on midnight cotton.",
    bg: "linear-gradient(180deg,#0A192E 0%,#091322 100%)",
    tag: "Apparel",
  },
  {
    src: "/brand/swag/backpack.webp",
    title: "Cotopaxi backpack",
    caption: "Co-branded Cotopaxi 25L. Embroidered front pocket.",
    bg: "linear-gradient(180deg,#3a4d3e 0%,#2a3b2e 100%)",
    tag: "Bags",
  },
  {
    src: "/brand/swag/tumbler-black.webp",
    title: "Insulated tumbler",
    caption: "30oz handle tumbler. Screen-print stack.",
    bg: "linear-gradient(180deg,#171717 0%,#0a0a0a 100%)",
    tag: "Drinkware",
  },
  {
    src: "/brand/swag/tumbler-white.webp",
    title: "Insulated tumbler · white",
    caption: "Snow-white edition. Color-print mark.",
    bg: "linear-gradient(180deg,#F6F7F8 0%,#E4E5E7 100%)",
    tag: "Drinkware",
  },
  {
    src: "/brand/swag/stickers.webp",
    title: "Sticker pack",
    caption: "Six designs. Vinyl die-cuts. \"Start something here.\"",
    bg: "linear-gradient(180deg,#A3F0AE 0%,#13DF81 100%)",
    tag: "Stickers",
  },
];

export default function SwagPage() {
  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col">
        {/* HERO with the Large Gradient brand pattern */}
        <section className="relative isolate overflow-hidden bg-off-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 h-[120%] w-[60%] opacity-30"
            style={{
              backgroundImage: "url(/brand/large-gradient-pattern.svg)",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right top",
              backgroundSize: "auto 100%",
            }}
          />
          <div className="relative mx-auto max-w-[1200px] px-6 py-24 sm:py-28">
            <p className="eyebrow !mb-3">Brand at work</p>
            <h1 className="h-display text-5xl sm:text-7xl max-w-3xl">
              <span className="text-foreground">Swag worth</span>{" "}
              <span className="serif-italic text-primary">earning.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-foreground-muted leading-relaxed">
              The Startup State brand at human scale. Tees, polos, packs,
              tumblers, and stickers founders can wear into a meeting,
              demo day, or a customer&apos;s office. Limited runs ship from GOEO.
            </p>
            <div className="mt-10 inline-flex items-center gap-3 rounded-full border border-border bg-background px-4 py-2.5 text-sm">
              <span className="font-bold text-foreground">Coming soon</span>
              <span className="opacity-60">
                · designs based on pages 29-32 of the Startup State brand book
              </span>
            </div>
          </div>
        </section>

        {/* PRODUCT GRID */}
        <section className="bg-background border-y border-border">
          <div className="mx-auto max-w-[1200px] px-6 py-20">
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {ITEMS.map((it) => (
                <li
                  key={it.src}
                  className="group rounded-2xl overflow-hidden border border-border bg-background hover:border-primary/40 hover:shadow-md transition-all"
                >
                  <div
                    className="relative aspect-[5/4] overflow-hidden"
                    style={{ background: it.bg }}
                  >
                    <Image
                      src={it.src}
                      alt={it.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-contain transition-transform group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-5">
                    <p className="eyebrow !mb-1.5 !text-[0.6rem]">{it.tag}</p>
                    <h3 className="font-display font-extrabold text-lg tracking-tight mb-1.5">
                      {it.title}
                    </h3>
                    <p className="text-sm text-foreground-muted leading-snug">
                      {it.caption}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* PATTERN CALL-OUT */}
        <section className="relative bg-midnight text-white overflow-hidden border-b border-white/10">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.55]"
            style={{
              backgroundImage: "url(/brand/topography-tile.webp)",
              backgroundSize: "auto 100%",
              backgroundRepeat: "repeat",
            }}
          />
          <div className="relative mx-auto max-w-[1200px] px-6 py-20 grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div>
              <p className="eyebrow !text-bright-green !mb-2">The patterns</p>
              <h2 className="h-display text-3xl sm:text-4xl mb-3">
                Three brand patterns. One unmistakable identity.
              </h2>
              <p className="text-white/75 leading-relaxed">
                Topographical lines for backgrounds. Large gradient for
                statement art. Small icon repeat for surfaces and packaging.
              </p>
            </div>

            <article className="rounded-2xl border border-white/15 bg-white/5 backdrop-blur p-6">
              <p className="eyebrow !text-bright-green !mb-2 !text-[0.6rem]">
                Topographical lines
              </p>
              <div
                className="aspect-[3/2] rounded-md overflow-hidden mb-3"
                style={{
                  backgroundImage: "url(/brand/topography-tile.webp)",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              />
              <p className="text-sm text-white/75 leading-snug">
                Varied-weight contour lines, purple at 20% opacity on midnight.
                Used for hero backgrounds &amp; landing surfaces.
              </p>
            </article>

            <article className="rounded-2xl border border-white/15 bg-white/5 backdrop-blur p-6">
              <p className="eyebrow !text-bright-green !mb-2 !text-[0.6rem]">
                Small icon
              </p>
              <div
                className="aspect-[3/2] rounded-md overflow-hidden mb-3 bg-onyx"
                style={{
                  backgroundImage: "url(/brand/small-icon-pattern.svg)",
                  backgroundRepeat: "repeat",
                  backgroundSize: "120px 120px",
                  backgroundColor: "#414042",
                }}
              />
              <p className="text-sm text-white/75 leading-snug">
                Mark glyphs in alternating diagonal rows. Used on sticker
                packaging and backpack interior linings.
              </p>
            </article>
          </div>
        </section>
      </main>
    </>
  );
}
