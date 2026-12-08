# Master README: how this portfolio works

A short map of the site. For more detail, see `README.md`.

---

## 1. What it is

- A one-page portfolio for **Pranjal Sapkota**, styled as **Midnight Editorial** (midnight blue with cream).
- Built with **Vite**, **plain JavaScript** and **GSAP** for animation. No React, no framework.
- All content comes from the CV.
- The chatbot is a placeholder for now. It will connect to FastAPI later.

## 2. What was done

- **Theme:** midnight blue and cream, with blue ink in the hero.
- **Name:** set in **Instrument Serif**, with "Sapkota" in italic so it stands apart from the bold statement text.
- **Photo:** the background was removed with an AI cut-out tool. The edges were cleaned, the image sharpened and saved as `portrait.webp`. It stands behind the name and has no frame.
- **Logo:** a "PS" monogram drawn from real Instrument Serif letter shapes. It is also the favicon.
- **Work section:** the Pomodoro app was removed. **Proposal Generation System** and **Web Development** were added.
- **Contact:** Instagram `@pranjal.spk__` added to the menu and the contact section.
- **Removed:** the sticky corner name words, the trial themes, the style switcher and unused code.
- **Cleanup:** caches, build output, temp files and the AI cut-out models were deleted.

## 3. Folder map

```
index.html            the whole page (all sections live here)
public/               files served as-is: portrait.webp, favicon.svg, plates/*.svg
src/main.js           starts everything (imports, then runs each module)
src/styles/           base.css · chrome.css · hero.css · sections.css
src/modules/          one file per feature (menu, chat, ink, work ring, scroll effects…)
```

---

## 4. How the pieces fit together

```
index.html  ──loads──▶  src/main.js  ──imports──▶  fonts + CSS + GSAP + modules
    ▲                                                     │
    └────── modules find elements by data-* attributes ◀──┘
```

### HTML elements

- **The page in order:** a header (logo, Ask AI, Menu), then the sections **Hero**, **About**, **Experience**, **Work**, **Toolkit**, **Education** and **Contact**, then the footer.
- **Overlays:** the full-screen **menu** and the **chat drawer** sit outside the sections and stay hidden until opened.
- **`data-*` attributes are the hooks JavaScript uses.** Examples:
  - `data-ink`: the hero canvas the ink is painted on.
  - `data-menu-toggle`: the Menu button.
  - `data-chat-open`: any button that opens the assistant.
  - `data-plate`: the project images on the 3D ring.
  - `data-reveal`: fades the element in when it is scrolled into view.
  - `data-flood`: the cream ink that floods the Contact section.

### CSS layouts

- **base.css** holds the **colours, fonts and spacing as variables** (`--bg`, `--fg`, `--serif` …). Change a variable once and the whole site follows.
- **chrome.css** styles the parts that float above the page: header, menu, chat drawer, project preview.
- **hero.css** stacks layers with `position: absolute`:
  - ink canvas (back) → photo → name and text (front).
- **sections.css** uses **CSS Grid** for columns (About, Experience, Projects) and **Flexbox** for small rows.
- **Sizes** use `clamp()`, so text and spacing scale smoothly with screen width.
- **Phones (860px and narrower):** columns stack and the photo shrinks.

### JavaScript event handlers

`main.js` runs each module once on load. Each module listens for something and reacts:

| Module | Listens to | Does |
|---|---|---|
| `entrance.js` | page load (one GSAP timeline) | logo, name, photo and text animate in |
| `ink/inkField.js` | `pointermove`, `pointerdown`, `resize` | paints ink in the hero, pauses when off-screen |
| `menu.js` | `click`, `keydown` (Escape) | opens and closes the full-screen menu |
| `chat/chatWidget.js` | `click`, `submit`, `keydown` | opens the chat drawer and sends messages |
| `chat/chatApi.js` | (called by the widget) | returns a placeholder reply until the backend exists |
| `accordion.js` | `click` on a row | expands and collapses Experience and Project details |
| `work.js` | scroll (ScrollTrigger), `pointermove` | spins the 3D project ring, shows the hover preview |
| `scrollScenes.js` | scroll (ScrollTrigger, IntersectionObserver) | heading rises, word reveal, count-ups, marquee, parallax |
| `flood.js` | scroll (ScrollTrigger) | cream ink spreads over the Contact section |
| `clock.js` | a timer every 20 seconds | shows live Nepal time |
| `env.js` | (no events) | checks for reduced motion and mouse vs touch |

**Accessibility:** if the visitor's device asks for **reduced motion**, the animations are skipped and the content shows straight away.

### Imported assets

- **Fonts** come from npm (`@fontsource/...`) and are imported in `main.js`. Vite bundles them, so no Google Fonts request is made.
  - **Instrument Serif:** the name.
  - **Inter Tight:** body and statement text.
  - **JetBrains Mono:** small labels.
- **GSAP + ScrollTrigger** are imported in `main.js` and the modules.
- **`public/` files** are referenced from the HTML by plain paths like `/portrait.webp` and `/plates/nepse.svg`. Vite copies them unchanged.

---

## 5. Commands

```bash
npm install       # first time only
npm run dev       # local site at http://localhost:5173
npm run build     # production files go into dist/
npm run preview   # check the built site
```

## 6. Connecting the chatbot later

1. Create `.env.local` with `VITE_CHAT_API_URL=http://localhost:8000/chat`.
2. The FastAPI endpoint takes `POST { message, history }` and returns `{ reply }`.
3. Restart `npm run dev`. The placeholder replies switch off automatically.
