# Pranjal Sapkota — Portfolio

A cinematic, ink-inspired personal portfolio for applied AI and software engineering work. It's a static site built with Vite, plain JavaScript and GSAP. All professional content comes from the CV.

## Commands

```bash
npm install        # once
npm run dev        # dev server at http://localhost:5173
npm run build      # production build to dist/
npm run preview    # serve the production build locally
```

Deploy `dist/` to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Project structure

```
index.html                  All page content and markup (semantic, readable without JS)
public/
  favicon.svg               PS monogram on the midnight tile
  portrait.webp             Hero portrait: background removed, natural black and white (transparent WebP)
  plates/*.svg              Ink-style project illustrations (ring, previews, project details)
src/
  main.js                   Entry: imports fonts and styles, boots every module in order
  styles/
    base.css                Tokens (colours, type, easing), reset, grain, reveal states
    chrome.css              Fixed header + monogram, menu, assistant drawer, preview
    hero.css                Hero layout, cut-out portrait, serif name, ink canvas, responsive hero
    sections.css            About, experience ledger, work ring + index, toolkit, education, contact
  modules/
    env.js                  Reduced-motion and pointer flags shared by all modules
    entrance.js             First-load timeline (goo-filter name reveal, masked lines)
    ink/inkField.js         The hero ink simulation (see Motion below)
    ink/terrainArt.js       Hidden layer the ink reveals: contour map + agent/tool graph
    scrollScenes.js         ScrollTrigger scenes: parallax, line reveals, word reveal, counts, ledger, marquee
    work.js                 3D project ring + ink-clip hover preview
    flood.js                Contact transition (paper-white ink floods the section)
    accordion.js            Expandable rows (experience, projects)
    menu.js                 Full-screen menu (circle reveal, focus trap, Escape)
    clock.js                Live Nepal time
    chat/chatWidget.js      Assistant drawer UI
    chat/chatApi.js         Assistant transport (placeholder until the backend exists)
```

To edit content, change `index.html`. The ring is built from each `.project`'s `data-plate` attribute (every project appears twice), so adding or removing a project needs no JS change.

**Monogram.** The header logo and favicon are an upright P with an italic S stepped down to the right: the hero name's layout in miniature. Both letters are the real Instrument Serif outlines (inline SVG in `index.html`, and `public/favicon.svg`).

## Libraries

| Library | Why |
|---|---|
| `gsap` + `ScrollTrigger` | Entrance timeline, pinned/scrubbed scroll scenes, menu and preview tweens |
| `@fontsource-variable/inter-tight` | Display and body face, self-hosted (no layout shift from a font CDN) |
| `@fontsource/instrument-serif` | Editorial serif for the hero name (roman + italic) and the monogram |
| `@fontsource/jetbrains-mono` | Micro-labels and indices |

There's no React, Three.js or smooth-scroll library. The 3D ring is CSS 3D, and the ink runs on Canvas 2D.

## Motion

- **Hero ink** (`ink/inkField.js`). A low-resolution density field gets brush stamps from the pointer, or from an automatic "ghost brush" on load and on touch screens. Each frame it bleeds (partial blur) and dries (decay). The density plus a fixed paper-grain noise is thresholded twice. The lower threshold gives the charcoal ink body with ragged edges. The higher one gives a dense core that reveals the hidden terrain/system art. Both masks are composited onto the canvas with `destination-in`. The loop sleeps when the hero is off-screen or idle.
- **Name entrance** (`entrance.js`). SVG filters `#goo-0` and `#goo-1` (turbulence → displacement → blur → alpha threshold) relax from heavy blur to none, so the letters condense out of ink blobs. The filter is removed once it finishes.
- **Scroll.** Masked line rises for display headings. The About paragraph lights up word by word at scroll pace. Stats count up. Ledger rows unclip one by one. The Work section pins while the plate ring turns. The toolkit marquee rows move in opposite directions. In Contact, cream paper drops spread (noisy SVG paths clipped to a soak line) until the palette inverts.
- **Hover.** Ledger rows fill off-white from the left. Project titles dim their siblings, and a cursor-following preview opens through an ink-blob `clipPath`. Links and buttons roll their text.

**Accessibility and fallbacks.** With `prefers-reduced-motion`, everything renders in its final state and the hero shows one static ink stroke. Content is only hidden while JS and motion are both active, and a 4-second fail-safe un-hides it if the bundle never boots. The menu and assistant trap focus, close on Escape and return focus to their trigger. Fixed UI uses `mix-blend-mode: difference`, so it stays legible over the paper section.

## Connecting the assistant (later)

The chat UI works today with an honest "not connected yet" reply. To wire up the FastAPI backend, create `.env.local`:

```bash
VITE_CHAT_API_URL=http://localhost:8000/chat
```

The endpoint should accept `POST { message: string, history: {role, content}[] }` and return `{ reply: string }`. See `src/modules/chat/chatApi.js`.

## Design reference

The visual language follows MotionSites' *Ink Portfolio* (dark canvas, editorial grotesk, hairline split, ink cursor reveal, 3D work ring, hover-fill table). It was rebuilt from scratch for this portfolio in a "Midnight Editorial" palette: midnight blue (`--bg`) and cream (`--fg`, `--paper`). All colour tokens, including the hero ink (`--ink-body`, `--ink-line`), are in `src/styles/base.css`.
