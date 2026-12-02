# Startup State Design System

> **Brand:** Startup State, A Utah Initiative
> **URL:** [startup.utah.gov](https://startup.utah.gov)
> **Operator:** Utah Governor's Office of Economic Opportunity (GOEO)
> **Tagline:** *Start Something Here*
> **Source:** `uploads/12562_StartupState_StyleGuide_web_FIN.pdf` (47-page brand guide)

Startup State is the State of Utah's official program to help residents start, run, and grow a business. The brand presents Utah as the most welcoming place in the country to launch a company — anchored visually in Utah's high-desert "dark-sky" landscapes (Arches/Canyonlands night photography) and the **Pathway → Arrow → Marker** logo mark, which symbolizes leading entrepreneurs along the journey.

This folder is a self-contained design system: foundations (color, type, spacing), brand assets (logos, patterns, photography), iconography, plus React UI kits demonstrating the brand applied to the marketing site and a Startup State web application. It is also packaged as an Agent Skill — see `SKILL.md`.

---

## Index

| File / Folder | What it is |
|---|---|
| `README.md` | This file — context, content & visual foundations, iconography. |
| `SKILL.md` | Agent-skill front-matter so this system can be downloaded and used in Claude Code. |
| `colors_and_type.css` | All color + type CSS custom properties + semantic styles. |
| `fonts/` | Webfont substitutions (see *Fonts* note below). |
| `assets/logos/` | Logo SVGs (mark, stacked, horizontal, white/black variants). |
| `assets/patterns/` | Topographic-line and small-icon repeating patterns. |
| `assets/imagery/` | Hero photography (Utah night skies, arches). |
| `assets/icons/` | Hexagonal + monoline icon set (CDN-linked, see *Iconography*). |
| `preview/` | Cards rendered in the project's Design System tab. |
| `ui_kits/marketing/` | Web marketing site UI kit (homepage, resource hub, CTA blocks). |
| `ui_kits/app/` | Startup State app UI kit (mobile-style stepped resource flow). |
| `slides/` | Sample 16:9 slide templates using brand visual language. |
| `uploads/` | Original PDF and rendered page images for reference. |

---

## CONTENT FUNDAMENTALS

### Voice
The brand voice is **bold, innovative, pioneering, and hopeful** — paired with a **supportive, empowering** posture toward entrepreneurs. It's the voice of a state that *believes* in small business owners and frames Utah as a place of possibility (the "vast opportunities" of Utah's "dark-sky" landscape are repeatedly invoked, both visually and verbally).

### Tone
Tone is **professional and welcoming** in default state, and shifts toward **friendly/encouraging** in directly addressed copy ("Ready to start a business?", "Thinking of starting my business"). It rarely goes humorous or casual — it is a state-government program, and copy reads accordingly.

### Style guide
- **AP Style** is the standard for everything written. **One exception:** Startup State uses **serial commas** for legibility.
- **Casing:** Headers are typically **Title Case** or **ALL CAPS for short callouts/eyebrows**. Body is sentence case.
- **Person:** Mostly **second person ("you")** in marketing copy ("Start Something Here", "Ready to start a business?"); **first-person plural ("we / our")** for institutional voice ("We're #1 for starting a business").
- **Numbers:** Bold filled type for numeric callouts (e.g. "**#1**", "**RANKED #1**").
- **Verbs are imperative and short:** *Start. Build. Find. Explore.*

### Emoji
Emoji are not part of the official brand voice and do not appear in headlines or marketing copy. The PDF references one example LinkedIn About page that ends with "Focused on economic opportunity for Utah businesses and Utahns 📈" — so a single, business-relevant emoji at the **end** of a social-bio line is acceptable. Do not use emoji in headlines, navigation, buttons, or hero copy.

### Specific examples (lifted from the guide)
- Big bold headline: **"YOU'VE ARRIVED IN UTAH: RANKED #1 FOR STARTUPS"**
- Big bold headline: **"WE'RE #1 (FOR STARTING A BUSINESS)"**
- Inviting headline over a Milky-Way photo: **"WELCOME TO UTAH — READY TO START A BUSINESS?"**
- Tagline lockup: *"Start Something Here"* (set in italic serif)
- Logo descriptor: *"A Utah Initiative"*
- Step labels in product UI: *"Find Your Big Idea"*, *"Customer Validation"*, *"Build Your Product or Service"*
- Section eyebrow style: `OUR VOICE`, `BRAND ELEMENTS / PATTERNS`, `IN PRACTICE / DIGITAL`

### "Vibe" in one sentence
**Utah-confident, opportunity-forward, plain-spoken government voice — equal parts trail guide and pep talk.**

---

## VISUAL FOUNDATIONS

### Colors
**Primary palette (5):** Onyx `#414042`, Midnight Blue `#0A192E`, Vibrant Green `#00A24C`, Bright Green `#13DF81`, Light Green `#A3F0AE`.
**Secondary palette (6):** Vibrant Blue `#0021FF`, Bright Blue `#0D9DFF`, Purple `#8E32F5`, Platinum `#D3D4D9`, Orange `#FF6840`, Yellow `#FFAD00`.
Tints documented at **75% / 50% / 25%** of each.
- **Greens** are the brand identity — used for the logo, primary CTAs, success/positive callouts, swag, large brand surfaces.
- **Midnight Blue** is the dark canvas (used full-bleed with topographic lines on top).
- **Onyx** is body type and is *not* pure black.
- **Purple** is reserved for **brand-element accents and topographic patterns**, not general UI.
- **Orange / Yellow** are used sparingly as energetic call-out colors in editorial layouts, never for primary CTAs.

The palette is described as inspired by **technology + forward movement** and Utah's **"dark-sky"** regions. It is a high-energy palette but the brand restrains it — most layouts are dominated by white, midnight blue, or one of the greens, with secondary colors as accents.

### Type
- **Soleil** — geometric sans, used for headlines, sub-headers, and occasional body. *(Adobe Fonts.)*
- **Embury Text** — warm modern serif, used for body copy, the tagline lockup, and editorial pull-quotes. *(Adobe Fonts.)*
- **Source Sans 3** — official web font (Adobe + Google Fonts), used in product UI and on the website.
- **Helvetica Neue / Georgia** — system fallbacks for editable docs.

> **⚠️ Font substitution flagged:** Soleil and Embury Text are paid Adobe Fonts that cannot be loaded by hash from a public CDN. `colors_and_type.css` substitutes **Mulish** for Soleil and **Source Serif 4** for Embury Text via Google Fonts. **Please provide an Adobe Fonts kit ID** (or upload .woff2 files to `fonts/`) and we'll wire the originals in.

### Spacing
The PDF doesn't expose a spacing token system explicitly, but layouts are built on a generous **8 / 16 / 24 / 32 / 48 / 64 / 96** scale with **24px clear-space** around the logo (clear-space rule is `2x` the height of the dark-green path of the mark). Tokens in `colors_and_type.css` follow this.

### Backgrounds
- **Full-bleed photography:** night-sky Utah landscapes (Milky Way over Arches, Corona Arch, Turret Arch). Always **dark, cool, slightly desaturated**, with crisp star fields. Used as hero / billboard backgrounds with a subtle dark gradient for legibility.
- **Solid Vibrant Green** — used as a full-color hero panel.
- **Solid Midnight Blue + topographic line pattern** — the signature dark surface (purple lines at 20% opacity).
- **White / off-white** — the default editorial canvas.
- The repeating **small-icon pattern** (logo mark scattered diagonally on Onyx) is used on accessories and back panels.

### Photography vibe
**Cool, slightly desaturated, dramatic.** Two distinct registers:
1. **Landscape:** Utah dark-sky / Milky Way / red-rock arches at night.
2. **People:** real entrepreneurs at work — diverse, smiling, lit naturally, modern offices and coffee-shop settings. Not stocky.

Black-and-white treatments are used selectively for the cover.

### Patterns
- **Topographic line pattern** — purple lines at 20% opacity on Midnight Blue. Origin: Utah topographical maps. Used on slide backgrounds and brand collateral.
- **Small-icon pattern** — the logo mark, white at low opacity, scattered diagonally on Onyx grey. Used on swag.
- **Large gradient** — three rows of the logo mark (50% → 35% → 25% opacity) blown up. Used as a textural background on print collateral and merch.

### Animation
The PDF does not specify motion. Recommended motion language:
- **Easing:** `cubic-bezier(.2,.8,.2,1)` (a soft "expo-out") for entrances; standard ease for hover.
- **Durations:** 120ms (hover), 200ms (state change), 320ms (entrance).
- **Type of motion:** subtle fades + 8px upward translates. **No bounce, no playful overshoot** — the brand is energetic but professional.

### Hover / press states
- **Buttons (filled green):** on hover, darken green by ~6% (or shift Bright → Vibrant); on press, drop shadow + 1% darken.
- **Buttons (outline):** on hover, fill background; on press, slightly inset.
- **Links:** on hover, drop opacity to ~85%; underlined by default in body, plain in nav.
- **Cards:** on hover, lift `shadow-sm → shadow-md` and translate `-2px`.

### Borders & rules
- **Hairline rules** of `1px solid #E4E5E7` are used heavily — the PDF's section-nav strip is the canonical example (a thin rule with 3 column markers, the active one accented in Vibrant Green).
- **Cards** in the PDF examples use **square 4px corners** with no border, sitting on a light grey row background `#F2F3F4`.
- **Mobile UI cards** in the in-app mockup use **8–12px corners** filled with brand greens or purples.

### Shadow system
- `shadow-sm` — `0 1px 2px rgba(10,25,46,.06), 0 1px 3px rgba(10,25,46,.08)`
- `shadow-md` — `0 4px 12px rgba(10,25,46,.08), 0 2px 4px rgba(10,25,46,.06)`
- `shadow-lg` — `0 16px 40px rgba(10,25,46,.12), 0 4px 12px rgba(10,25,46,.06)`
Inner shadows are not used in the source material.

### Protection gradients vs capsules
On photography-backed hero billboards (e.g. the airport ads), the guide places **bold solid-fill type directly on the photo** with no protection gradient, but the photos chosen are dark enough at the bottom for legibility. When that fails, a **bottom-aligned linear gradient** (transparent → midnight blue) is added for protection. Capsules / rounded backplates are not used to protect type.

### Layout rules / fixed elements
- **Section-nav strip** anchored at top of every interior page: 3 columns of all-caps eyebrow labels, hairline rule beneath, page number on the right.
- **Logo always sits top-left** with 24px margin from edge on most layouts.
- **Tagline / URL** lockups are left-aligned to the wordmark (not centered to the mark).

### Transparency & blur
- Pattern overlays use **20%** opacity (topo lines) or **25–50%** (large gradient pattern).
- Glassmorphism / backdrop-blur is **not** part of the brand. Avoid frosted-glass cards.

### Imagery color vibe
**Cool, slightly desaturated, deep contrast** — leaning toward midnight-blue undertones in shadows. Warm tones appear only in red-rock formations and warm interior lighting.

### Corner radii
Cards in product mockups: **8–12px**. Buttons: **pill (999px)** or **6px**. Images: **0** (square) for editorial photo blocks, **8–12px** for app cards.

### Cards (defaults)
- Editorial card: `background: #F2F3F4; border-radius: 4px; padding: 24px; no border; no shadow.`
- App card: `background: var(--c-vibrant-green); color: white; border-radius: 12px; padding: 16px 20px; shadow-md.`

---

## ICONOGRAPHY

The brand defines **two distinct icon styles**:

### 1. Hexagonal (filled) icons
Solid hexagonal "tile" with a monoline icon glyph reversed out of it. Hexagon fill uses a brand color (Vibrant Green, Orange, Yellow, Bright Blue) and the glyph is white. Hexagons are sized using a **0.75 ratio** (small hex = 0.75 × large hex). Always use generous padding around each hex when placing them in a row. **Use case:** emphasis — feature highlights, step markers, key benefits.

### 2. Monoline icons
Single-weight stroked icons in a brand color (purple, orange, blue, green) on Midnight Blue or white backgrounds. **Use case:** to organize sections and guide the viewer; secondary support.

### What ships in this design system
The PDF does not include an icon font or sprite — the icons there are illustrations. We've therefore **substituted the closest CDN-available match**: **[Lucide](https://lucide.dev)** for monoline icons (consistent stroke weight, large set, MIT-licensed). For hexagonal applications, we render Lucide glyphs reversed-out of a solid hexagon SVG (see `assets/icons/Hex.jsx` in the UI kits).

> **⚠️ Icon-font substitution flagged.** If Startup State has its own icon library or a preferred set, please share — we'll swap it in. The two icons rendered as illustrations on PDF page 4 (speech bubbles, theater masks) and the hexagonal feature icons (people, hands holding heart, money, store, rocket) are stylized and not part of any standard library.

### Emoji & unicode glyphs
Not used in the brand system. The single LinkedIn-bio example aside, design output should not use emoji or unicode symbols as iconography.

---

## Notes & next-step asks

- **Adobe Fonts kit** — please share the Soleil + Embury Text Adobe Fonts project ID (or upload .woff2) so we can replace Mulish + Source Serif 4 substitutes.
- **Real photography** — we use the cover Milky Way / Arches images from the PDF; if you have a broader approved photo library (people, offices, Utah locations), drop it in `assets/imagery/` and we'll wire it through the kits.
- **Confirm icon library** — is there a sanctioned icon set?
