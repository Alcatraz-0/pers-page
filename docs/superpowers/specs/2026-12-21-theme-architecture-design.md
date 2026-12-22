# Creative Theme Architecture Design Specification

**Date:** 2026-12-21  
**Project:** `anandmeena.dev` (`pers page`, React 18 + Vite 5, Cloudflare Pages)  
**Status:** Approved (2026-12-21)

---

## 1. Intent & Why

The portfolio already has a distinctive nostalgic identity: a Windows 98 window chrome, a 7-state pixel-art Hero sky with parallax clouds and weather canvas, 12 WCAG-AA accent palettes (7 free + 5 CoinShop unlockables), a pixel-art forest Footer, 8 playable arcade games, an interactive Terminal, and synthesized Web Audio.

However, the current theming layer under-delivers and has accumulated structural drift:

1. **Accent-only swapping:** All 12 palettes only swap `--c1` and `--c2`. Surfaces (`#f5f0e8` / `#1a1612`), borders, chrome bevels, and dialogs stay static.
2. **5-way palette duplication:** Palette IDs, hexes, and lock metadata are duplicated across `src/index.css`, `src/utils/paletteColors.js`, `src/components/Nav.jsx`, `src/components/CoinShop.jsx`, and `src/components/Terminal.jsx`.
3. **Dark-mode Win98 chrome & dialog fractures:** Dark menubar/tray use cool navy `#1a1a2e` clashing with warm `#1a1612` surfaces; `.w98-chrome` bevels and `.w98-ctrl` buttons remain bright silver; `.w98-dialog` popups (Help, Close, CoinShop, Leaderboard, Error) hard-reset to light `#c0c0c0` / `#f5f0e8` in dark mode.
4. **Disconnected Hero & Footer skies:** `skyIdx` is trapped inside `Hero.jsx`. Toggling light/dark in Nav wipes chosen skies (`dawn`, `sunset`, `storm`) back to `day`/`night`, and `FooterLandscape.jsx` renders only 2 binary day/night states instead of matching all 7 hero skies.
5. **Hardcoded overlays & canvases + live bugs:** Boot, Terminal, Quiz, RPG, CodeTyper, `SceneCanvas`, `FooterLandscape`, and arcade canvases bypass CSS tokens; `PixelSprite.jsx` omits `data-theme` from its `MutationObserver` (stale tint on theme toggle); reloading in dark mode flashes light briefly (no pre-hydration script); `SceneCanvas` storm lightning flashes, `FooterLandscape` fireflies, `PixelSprite`, `BootSequence`, and the 180ms `theme-flash` do not gate on `prefers-reduced-motion`.

This project upgrades the theme architecture into a cohesive, single-source-of-truth world system (`skin × mode × sky × palette + fx`) that fixes every structural bug while unlocking five creative upgrades with zero new runtime dependencies.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Single Source of Truth (SSOT):** Define all skins, palettes, skies, unlockables, canvas color maps, 2048 tile ramps, and audio profiles in `src/theme/registry.js`, generating `src/theme/tokens.css` and syncing `public/theme-init.js` at build time.
- **7-Sky Atmospheric World Sync:** Lift `skyId` globally (`html[data-sky]`), apply subtle (≤ 3% luminance drift) page surface temperature tints on mixable skins, preserve `lastLightSky`/`lastDarkSky` across Nav toggles, and upgrade `FooterLandscape.jsx` to all 7 atmospheres (including storm rain, dawn mist, and dusk tinting).
- **5 Cohesive OS Era / World Skins (`html[data-skin]`):** Deliver `classic` (default), `blueprint` (free), `crt` (50★), `dmg` (75★), and `synthwave` (75★) shifting surfaces, chrome geometry/bevels, borders, shadows, dialogs, overlays, and CSS color-graded skies/footer with zero new image assets.
- **Win98 "Display Properties" Theme Studio:** Replace Nav's unlabelled 24×20 swatch popover with a lazy-loaded nostalgic Win98 Display Properties modal featuring a live mini-CRT preview, 3 accessible tabs (`World Skin`, `Accent & Sky`, `Display FX`), 10-second live preview on locked skins, and direct CoinShop unlock buttons.
- **Dual-Audience Layer:** Add `?clean=1` Recruiter Focus Mode (`html[data-mode="clean"]`) and interactive Terminal theme CLI commands (`theme`, `palette`, `sky`, `crt`, `clean`, enhanced `matrix`).
- **Paired Procedural Web Audio:** Extend `src/utils/sound.js` with skin-matched oscillator timbres and sky-modulated major/minor key & tempo (strictly opt-in, never autoplay).
- **Automated WCAG AA Enforcement:** Guarantee ≥ 4.5:1 normal text contrast, ≥ 3.0:1 UI/focus contrast, zero reload FOUC under strict CSP, complete `prefers-reduced-motion` gating, and clean white/black `@media print`.

### Non-Goals
- Adding new image assets (PNGs/GIFs) or runtime npm dependencies (no CSS-in-JS libraries, no external audio files).
- Changing portfolio resume copy, project data, or recruiter credibility facts (`src/data/index.js`, `public/resume.pdf`).
- Modifying Cloudflare Pages `Content-Security-Policy` to relax `script-src 'self'` (no `'unsafe-inline'` scripts).
- Replacing `DM Sans` body typography with bitmap/pixel fonts in any skin.

### Anti-Goals (Failure Conditions Even If Technically Working)
- Any recruiter landing on `/` seeing a gimmicky/unreadable default skin (default MUST remain Win98 Classic with `DM Sans` body copy and ≥ 4.5:1 contrast).
- Breaking existing CoinShop palette unlocks or losing saved `localStorage` preferences on upgrade.
- Introducing continuous idle `requestAnimationFrame` loops, per-frame `getComputedStyle()` calls, layout shifts (CLS), or `html/body` CSS `filter` properties that break `position: fixed`.
- Allowing storm lightning flashes, scanlines, or theme flash overlays to fire when `prefers-reduced-motion: reduce` is active.
- Letting a user get trapped in `?clean=1` mode with no visible exit or leaking ephemeral `?clean=1` / 10s previews into saved `localStorage`.

---

## 3. Constraints

- **Stack:** React 18.3, Vite 5.4, vanilla CSS custom properties, pure Node ESM build/verification scripts, Puppeteer (existing devDependency). Zero new runtime dependencies.
- **Strict CSP (`public/_headers`):** `script-src 'self'` forbids inline `<script>` tags in `index.html`. Pre-hydration FOUC prevention MUST use a synchronous same-origin external script (`<script src="/theme-init.js"></script>`).
- **Accessibility:** WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3.0:1` non-text UI & focus rings), `:focus-visible` preserved site-wide, `>= 0.69rem` pixel font floor, LIFO modal focus trapping via `useModalA11y`, ARIA `tablist`/`tab`/`tabpanel` in Display Properties, full `prefers-reduced-motion` gating across CSS + JS/Canvas, clean `@media print`.
- **Performance:** `DisplayProperties.jsx` MUST be `React.lazy`-loaded (~0 KB initial bundle impact). Canvas animations MUST pause via `IntersectionObserver` + `visibilitychange` and read colors from a memoized ref (`useCanvasTheme()`), never `getComputedStyle()` inside rAF loops.
- **Existing Storage Safety:** All `localStorage`/`sessionStorage` access in React MUST go through `src/utils/storage.js` (`storageGet`/`storageSet`/`storageGetJSON`/`storageSetJSON`/`sessionGet`/`sessionSet`). `public/theme-init.js` MUST wrap all storage/JSON reads in `try/catch`.
- **Git Hygiene:** Deliver implementation in clean, individual, well-documented commits per logical unit.

---

## 4. Architectural Approaches Considered

| Dimension | Approach A: Semantic Surface + 7-Sky Layer | Approach B: Monolithic World Presets | **Approach C: Hybrid Worlds + Custom Mixer (Chosen)** |
|---|---|---|---|
| **Mental Model** | `mode × sky × palette` (refined Win98 only) | `world × sky` (retires 12 mixable palettes) | `skin × mode × sky × palette + fx` with per-skin `palettePolicy` |
| **12 Palettes & CoinShop** | Preserved 100%; no new skin unlockables | Breaking change: retires mix-and-match palettes | Preserves all 12 palettes on `classic` & `blueprint`; unlocks stylized skins (`crt`, `dmg`, `synthwave`) cleanly |
| **Visual Range** | Cohesion + polish only | Full materiality shift | Full materiality shift **without** ugly skin + palette clashes |
| **WCAG Matrix** | 84 states | ~10–14 states | **~174 reachable states** vs 840+ naive cartesian product |
| **Migration** | Smallest (~10 files), caps creative ceiling | Big-bang (~20 files), breaking | **3 clean incremental phases** (~18 files total, zero rework) |

**Decision:** **Approach C (Full — all 3 phases)** was chosen by the user. It fixes every audited bug on a clean 4-layer CSS custom property cascade, preserves backward compatibility for all 12 accent palettes and CoinShop purchases, unlocks transformative OS World Skins without illegible palette collisions, and keeps the reachable WCAG state matrix small enough to verify exhaustively on every build (`<100ms`).

---

## 5. Detailed Design

### 5.1 DOM Attribute Contract (`<html>`)

All global visual state lives on `document.documentElement` (`<html>`) as data attributes:

| Attribute | Values | Purpose |
|---|---|---|
| `data-skin` | `classic` \| `blueprint` \| `crt` \| `dmg` \| `synthwave` | Active World Skin (effective skin, incl. active 10s preview or Clean Mode clamp) |
| `data-theme` | `light` \| `dark` | Effective polarity (`clamped` to skin's allowed modes) |
| `data-palette` | Any of 12 mixable IDs, or `phosphor-green` / `phosphor-amber` (`crt`), or `dmg-lcd` (`dmg`) | Effective accent palette |
| `data-sky` | `night` \| `dawn` \| `day` \| `afternoon` \| `sunset` \| `evening` \| `storm` | Global sky atmosphere (Hero, surfaces, FooterLandscape) |
| `data-fx-scanlines` | `off` \| `subtle` \| `retro` | Effective global CRT overlay intensity (resolved from `fx.scanlines` + active skin default; forced `off` under reduced motion, Clean Mode, print) |
| `data-fx-texture` | `on` \| `off` | Skin surface texture toggle (Blueprint 24px drafting grid, DMG LCD dot matrix) |
| `data-mode` | `normal` \| `clean` | Recruiter Clean Focus Mode |

### 5.2 Single Source of Truth (`src/theme/registry.js`) & Build Pipeline

`src/theme/registry.js` exports pure ESM data (importable by both Vite/React and Node build/test scripts with zero DOM dependencies):

1. **`SKINS`** (5 entries):
   - **`classic`** (Default, Free): `modes: ['light', 'dark']`, `palettePolicy: 'mixable'`, refined warm paper `#f5f0e8` / espresso `#1a1612` surfaces, fixed dark Win98 chrome (warm charcoal `#2a2520` chrome & `#1f1b17` dialog body instead of clashing `#1a1a2e` navy or hardcoded light `#c0c0c0`).
   - **`blueprint`** (Free): `modes: ['light', 'dark']`, `palettePolicy: 'mixable'`, light vellum `#f4f6fa` + faint 24px CSS drafting grid (`opacity: 0.05` when `data-fx-texture="on"`) + flat `1px` crisp architectural borders (no 3D Win98 bevels); dark cyanotype navy `#0b192c` + `#11243d` cards + chalk ink `#eaf2fc`.
   - **`crt`** (CoinShop `50★`): `modes: ['dark']`, `palettePolicy: 'curated'`, `allowedPalettes: ['phosphor-green', 'phosphor-amber']`, `defaultPalette: 'phosphor-green'`, `defaultScanlines: 'subtle'`, obsidian-green/amber terminal surfaces (`#060d08` / `#0c1710` for green, `#0f0a04` / `#191208` for amber via `[data-skin="crt"][data-palette="phosphor-amber"]`), hairline phosphor borders, subtle CSS scene color-grade on Hero/Footer.
   - **`dmg`** (CoinShop `75★`): `modes: ['light']`, `palettePolicy: 'locked'`, `defaultPalette: 'dmg-lcd'`, authentic 4-tone olive LCD surfaces (`#c8d6a0` bg, `#b6c78c` card, `#11220c` ink, `#253b1a` muted, `#1c3812`/`#294a1c` accents, `#dce8b8` on-accent — all calibrated ≥ 4.5:1), chunky `3px` cartridge borders, subtle LCD dot texture, CSS `sepia(0.85) hue-rotate(48deg) saturate(1.15)` color-grade on Hero/Footer layers so all 25 sky PNGs render as monochrome handheld LCD art.
   - **`synthwave`** (CoinShop `75★`): `modes: ['dark']`, `palettePolicy: 'curated'`, `allowedPalettes: ['synthwave', 'aurora', 'neon', 'cyberpunk']`, `defaultPalette: 'synthwave'`, midnight-plum surfaces (`#130d24` bg, `#1c1433` card), dusk bevel chrome, crisp neon hairline borders, dusk scene color-grade. *(Design call: unlocking the `synthwave` skin grants use of its default `synthwave` palette while the skin is active even if the standalone `synthwave` palette was not separately purchased; other curated palettes `aurora`/`neon` remain gated by `unlocked-palettes`, while `cyberpunk` is free.)*

2. **`PALETTES`** (12 mixable + 3 skin-specific curated/locked entries):
   - Each entry defines `{ id, label, cost (0 or 50), mixable: boolean, light: { c1, onC1, c2, onC2, titlebarStart, titlebarEnd, onTitlebar }, dark: { c1, onC1, c2, onC2, titlebarStart, titlebarEnd, onTitlebar } }`.
   - Eliminates `src/utils/paletteColors.js` duplication (kept only as a thin compatibility re-export from `registry.js`, or removed after migrating all imports).

3. **`SKY_STATES`** (7 entries, moved from `Hero.jsx`, with `Hero.jsx` re-exporting `SKY_STATES` and `skyIdxFromTime` for safety):
   - `night`, `dawn`, `day`, `afternoon`, `sunset`, `evening`, `storm` — each with `id`, `label`, `icon`, `dark`, `heroCanvas` (`night` | `evening` | `storm` | `none`), `footerWeather` (`fireflies` | `dawn-mist` | `butterflies` | `golden` | `sunset-glow` | `storm-rain`), `variants[]`, surface tint tokens (`bg`, `cardBg` for mixable skins, bounded `|ΔL| <= 0.03`), hero readability tokens (`--hero-ink`, `--hero-eyebrow`, `--hero-halo`, `--hero-outline-bg`, `--hero-outline-ink`, `--hero-horizon-0/1/2` replacing all `#hero !important` overrides), and footer CSS tokens (`--footer-sky-gradient`, `--footer-tree-filter`, `--footer-bg-tree-filter`, `--footer-shrine-filter`).

4. **`UPGRADES`**, **`CANVAS_THEMES`**, **`TILE_2048_RAMPS`**, **`BREAKOUT_BRICKS`**, and **`AUDIO_PROFILES`** — single registry feeding CoinShop, Terminal `shop`, arcade canvases, and `sound.js`.

5. **Build-Time Codegen (`scripts/build-theme-css.mjs`):**
   - Pure Node ESM script generating:
     - `src/theme/tokens.css` (imported at top of `src/main.jsx` before `src/index.css`) containing the deterministic 4-layer CSS custom property cascade with zero `!important` rules.
     - `public/theme-init.js` (tiny ~500B CSP-safe synchronous bootstrap matching exact schema defaults, skin polarity maps, and sky clock schedule).
   - Wired in `package.json`:
     - `"theme:build": "node scripts/build-theme-css.mjs"`
     - `"verify:contrast": "node scripts/verify-contrast.mjs"`
     - `"verify:dom": "node scripts/verify-contrast-dom.mjs"`
     - `"predev": "npm run theme:build"`
     - `"prebuild": "npm run theme:build && npm run verify:contrast"`

### 5.3 CSS Token Architecture (`src/theme/tokens.css` + `src/index.css`)

Four deterministic cascade layers (no `!important`):

1. **Layer 1 — Base & Polarity (`:root`, `html[data-theme="dark"]`):**
   - Semantic surfaces: `--bg`, `--card-bg` (alias `--surface-card`), `--surface-elevated`, `--surface-sunken`, `--surface-overlay`, `--surface-panel`, `--surface-panel-hover`, `--surface-recessed`, `--ink`, `--muted`, `--border`, `--border-strong`, `--shadow`.
   - Win98 Chrome & Dialogs: `--chrome-bg`, `--chrome-ink`, `--chrome-muted`, `--chrome-sep-lo`, `--chrome-sep-hi`, `--chrome-bevel-outer`, `--chrome-bevel-ctrl`, `--chrome-bevel-ctrl-active`, `--chrome-bevel-inset`, `--ctrl-bg`, `--ctrl-hover`, `--ctrl-ink`, `--dialog-bg`, `--dialog-body-bg`, `--dialog-ink`, `--dialog-muted`, `--btn-disabled-bg`, `--btn-disabled-ink`.
   - Status tokens: `--status-ok`, `--status-ok-on-chrome` (used by `.avail-label` — never raw light `--c1` on silver chrome), `--status-err`, `--status-warn`, `--status-gold`.
   - Geometry & FX defaults: `--radius-sm`, `--radius-md`, `--border-w`, `--card-shadow`, `--card-shadow-hover`, `--texture-image`, `--texture-size`, `--texture-opacity`, `--fx-scanline-opacity`, `--scene-filter`, `--font-pixel`, `--font-body` (`'DM Sans', sans-serif` locked across all skins).
2. **Layer 2 — Accent Palettes (`html[data-palette="..."]`):**
   - Declares `--c1-light/dark`, `--on-c1-light/dark`, `--c2-light/dark`, `--on-c2-light/dark`, `--titlebar-start-light/dark`, `--titlebar-end-light/dark`, `--on-titlebar-light/dark`, resolved into `--c1`, `--on-c1`, `--c2`, `--on-c2`, `--titlebar-start`, `--titlebar-end`, `--on-titlebar`.
3. **Layer 3 — Sky Atmosphere (`html[data-sky="..."]`) & Stylized Skin Sky Coherence:**
   - Applies hero readability, horizon gradient stops, and footer sky/tree/shrine tokens for mixable skins (`classic`, `blueprint`) across all 7 skies.
   - Scopes subtle page surface temperature tints (`--bg`, `--card-bg`, `|ΔL| <= 0.03`) to `:where(html[data-skin="classic"], html[data-skin="blueprint"])[data-sky="..."]` so stylized skins keep calibrated surfaces.
   - **Single-mode stylized skin sky overrides (resolved from builder check):** All 7 skies (and `skyAuto`) remain active on `crt`, `dmg`, and `synthwave` without jarring polarity clashes or contrast drops:
     - `crt` and `synthwave` override Layer 3 Hero/Footer readability tokens via `html[data-skin="crt"]` / `html[data-skin="synthwave"]` (using dark phosphor/plum `--hero-scrim`, high-contrast luminous `--hero-ink`/`--hero-eyebrow`/`--hero-outline-*`, and darkened atmospheric `--scene-filter` on daytime skies `day`/`afternoon`) so even midday clouds/butterflies render coherently through a dark CRT phosphor screen or Synthwave visor.
     - `dmg` overrides Layer 3 Hero/Footer readability tokens via `html[data-skin="dmg"]` (using a light olive LCD `--hero-scrim`, dark-olive `#11220c` `--hero-ink`, olive cartridge outline buttons, and an olive monochrome `--scene-filter` across all 7 skies) so even `night`/`storm` renders as an authentic 4-tone Game Boy LCD screen with ≥ 4.5:1 text contrast.
     - Footer sky gradients on `crt`, `dmg`, and `synthwave` likewise derive from skin-calibrated 7-sky gradient tokens (darkened phosphor/plum bands for `crt`/`synthwave`; 4-tone olive bands for `dmg`).
4. **Layer 4 — World Skins (`html[data-skin="..."]`), FX, Clean Mode & Overrides:**
   - Overrides surfaces, chrome geometry/bevels, dialogs, textures, and scene filters per skin.
   - **Overlay Contract (`.arcade-surface`):** Applied to Boot, Terminal, Quiz, RPG, CodeTyper, Snake, Breakout, SpaceInvaders, and 2048 modals — replaces the 6 duplicated dark-override blocks and ~30 hardcoded hexes in `src/index.css`. Resolves to crisp dark cabinet tokens (`#050c10` / `#0a1520`) on `classic`/`blueprint`, and native skin surfaces on `crt`/`dmg`/`synthwave`.
   - **Global Scanline Layer (`.fx-crt-overlay`):** Single fixed `pointer-events: none` element rendered in `App.jsx` outside any `html`/`body` filter scope (so `position: fixed` never breaks). `opacity: var(--fx-scanline-opacity)` (`0` when `off`, `0.06` when `subtle`, `0.14` when `retro`). Forced `display: none` under `html[data-mode="clean"]`, `@media (prefers-reduced-motion: reduce)`, and `@media print`.
   - **Scene Grading Scope:** `--scene-filter` applies ONLY to `.sky-bg-layer`, `.hero-parallax-clouds`, and `.footer-landscape-scene` (never `html`/`body` or interactive text cards like `.island-card`), preserving `position: fixed` and text crispness.
   - **Print Reset (`@media print`):** Always resets to crisp `#ffffff` background, `#000000` ink, zero textures/scanlines/scene filters, regardless of active skin.

### 5.4 React State, Persistence & FOUC Prevention

#### `src/theme/ThemeContext.jsx`
Provides `ThemeProvider`, `useTheme()`, and `useCanvasTheme()`:

- **Persisted State (`localStorage['theme-v2']` via `storageGetJSON`/`storageSetJSON`):**
  ```js
  {
    v: 2,
    skin: 'classic',           // 'classic' | 'blueprint' | 'crt' | 'dmg' | 'synthwave'
    mode: 'dark',              // 'light' | 'dark' (user preference for dual-mode skins)
    paletteLight: 'seafoam',   // user mixable light accent
    paletteDark: 'ocean',      // user mixable dark accent
    crtPhosphor: 'phosphor-green', // 'phosphor-green' | 'phosphor-amber'
    synthPalette: 'synthwave', // 'synthwave' | 'aurora' | 'neon' | 'cyberpunk'
    skyId: 'night',            // active sky ID
    skyAuto: true,             // true = sync with local clock on 60s tick
    lastLightSky: 'day',       // remembered light sky across Nav toggles
    lastDarkSky: 'night',      // remembered dark sky across Nav toggles
    fx: {
      scanlines: 'auto',       // 'auto' | 'off' | 'subtle' | 'retro' ('auto' resolves to active skin default)
      texture: true,           // boolean
      sfx: true,               // boolean (controls UI click/blip SFX)
    },
  }
  ```
- **Ephemeral Runtime State (NOT persisted to `theme-v2`):**
  - `cleanMode`: initialized from URL `?clean=1` (ephemeral) or `sessionStorage['clean-mode'] === '1'`.
  - `preview`: `{ skin, remainingSec } | null` — 10-second live preview of any locked skin; auto-reverts cleanly on timeout, cancel, or unlock.
  - `unlockedPalettes`: synced with `localStorage['unlocked-palettes']` + `'palette-unlocked'` event.
  - `unlockedSkins`: synced with `localStorage['unlocked-skins']` + `'skin-unlocked'` event.
  - `reducedMotion`: live `matchMedia('(prefers-reduced-motion: reduce)')` listener.
  - `transitioning`: drives the 180ms `.theme-flash` overlay ONLY when `!reducedMotion && !cleanMode`.
- **Legacy Migration:** When `theme-v2` is absent on load:
  - Read legacy `theme`, `palette-light`, `palette-dark` via `storageGet`.
  - If legacy `theme` is `'light'` or `'dark'`: set `mode = legacy`, `skyAuto = false`, `skyId = legacy === 'dark' ? 'night' : 'day'`.
  - If legacy `theme` is absent: set `skyAuto = true`, derive `skyId = skyFromHour(new Date().getHours())`, `mode = SKY_STATES[skyId].dark ? 'dark' : 'light'`. *(Design call: preserves the portfolio's existing signature time-of-day landing behavior; visitors can switch polarity in 1 click.)*
- **Effective Resolution:**
  - `activeSkinId`: if `cleanMode` and `(preview?.skin ?? skin)` is not `'classic'`/`'blueprint'`, clamp to `'classic'`; otherwise `preview?.skin ?? skin`.
  - `effectiveMode`: if `SKINS[activeSkinId].modes` includes `mode`, use `mode`; else use `SKINS[activeSkinId].modes[0]`.
  - `effectivePalette`:
    - `mixable` skins (`classic`, `blueprint`): `effectiveMode === 'dark' ? paletteDark : paletteLight` (verified against free + `unlockedPalettes`).
    - `crt`: `crtPhosphor` (`'phosphor-green'` or `'phosphor-amber'`).
    - `dmg`: `'dmg-lcd'`.
    - `synthwave`: `synthPalette` (verified against `['synthwave', 'cyberpunk', ...unlockedPalettes]`, fallback `'synthwave'`).
  - `effectiveScanlines`:
    - If `reducedMotion || cleanMode`, always `'off'`.
    - Else if `preview?.skin` is active and `fx.scanlines === 'auto'`, use `SKINS[preview.skin].defaultScanlines ?? 'off'` (so previewing `crt` automatically demonstrates subtle scanlines and cleanly reverts when preview ends).
    - Else if `fx.scanlines === 'auto'`, use `SKINS[activeSkinId].defaultScanlines ?? 'off'` (`'subtle'` on `crt`, `'off'` on all other skins).
    - Else use explicit `fx.scanlines` (`'off' | 'subtle' | 'retro'`).
    - Both `ThemeContext.jsx` and `public/theme-init.js` implement this identical 4-state resolution so reload never flickers scanlines.
- **Sky↔Mode Decoupling:**
  - `selectSky(id)`: sets `skyAuto = false`, sets `skyId = id`, updates `lastDarkSky` or `lastLightSky`, and updates `mode = SKY_STATES[id].dark ? 'dark' : 'light'`. (On single-mode skins like `dmg` or `crt`, `skyId` and Footer/Hero skies update immediately while skin polarity stays clamped to the skin's allowed mode.)
  - `toggleMode()`: on dual-mode skins, flips `mode`, sets `skyAuto = false`, and restores `lastDarkSky` or `lastLightSky` (no longer wiping `dawn`/`sunset`/`storm`!). On single-mode skins (`crt`, `dmg`, `synthwave`), Nav's `☀/🌙` button displays a clear tooltip (`Mode fixed by <Skin> — open Display Properties`) and clicking it opens Display Properties directly to the World Skin tab so the control is never a dead end *(Design call)*.
  - `setSkyAuto(true)`: immediately snaps `skyId` and `mode` to current local clock and re-enables 60s sync.
- **DOM & Audio Sync:**
  - `useLayoutEffect` writes all 7 `data-*` attributes onto `document.documentElement`.
  - `useEffect` notifies `sound.js` via `setAudioProfile({ skin: activeSkinId, skyId, sfxEnabled: fx.sfx })`.
- **`useCanvasTheme()` Hook:**
  - Returns `{ colors, colorsRef, skyId, skyWeather, skinId, reducedMotion, cleanMode }` derived directly from `registry.js` for the resolved `(activeSkinId, effectiveMode, effectivePalette, skyId)`.
  - Canvas rAF loops read `colorsRef.current` with **zero DOM/style queries per frame**. Deletes `src/hooks/useIsDark.js` and removes all `MutationObserver` theme hacks (`PixelSprite.jsx`, `SnakeGame.jsx`, `FooterLandscape.jsx`).

#### CSP-Safe Zero-FOUC Bootstrap (`public/theme-init.js` + `index.html`)
- `index.html` loads `<script src="/theme-init.js"></script>` synchronously inside `<head>` before stylesheets/module scripts.
- Passes `script-src 'self'` CSP with zero `'unsafe-inline'`.
- Reads `theme-v2` (falling back to legacy `theme`/`palette-*` or clock) and `?clean=1` / `sessionStorage['clean-mode']`, validates against embedded skin/palette/sky lists, and writes all `data-*` attributes before first paint.

### 5.5 Component Upgrades

1. **7-Sky `FooterLandscape.jsx` & `SceneCanvas.jsx`:**
   - `FooterLandscape.jsx` switches from binary `useIsDark()` to `useTheme()` + `useCanvasTheme()`.
   - Removes inline `skyBg` styles; background gradient and tree/shrine filters flow from `--footer-sky-gradient`, `--footer-tree-filter`, `--footer-bg-tree-filter`, `--footer-shrine-filter` driven by `html[data-sky]` + `html[data-skin]`.
   - Weather canvas & sprites match all 7 skies:
     - `night` / `evening`: fireflies (tinted from `colorsRef.current.firefly`), dark trees + candles.
     - `dawn`: `.dawn-fog` atmospheric layer, soft muted fireflies, twilight trees.
     - `day` / `afternoon`: daytime cherry-blossom/cedar trees, butterflies, sprout (`afternoon` gets warm golden filter).
     - `sunset`: warm dusk glow particles + amber-tinted trees + shrine candles.
     - `storm`: shared rain renderer + subtle ambient bolt (no fireflies; bolts/flashes disabled under `reducedMotion`).
   - `SceneCanvas.jsx`, `FooterLandscape.jsx`, and `PixelSprite.jsx` all check `reducedMotion`: when true, draw one clean static frame (calm stars/no rain or lightning flash in `SceneCanvas`; empty/calm canvas in `FooterLandscape`; frame 0 in `PixelSprite`) and never schedule rAF loops.
   - `BootSequence.jsx` skips CRT expand/line timers immediately (or shows completed frame with instant dismiss) under `reducedMotion`, and is completely bypassed when `cleanMode` is active.

2. **Win98 "Display Properties" Studio (`src/components/DisplayProperties.jsx`):**
   - Lazy-loaded via `React.lazy` in `App.jsx`; opened by Nav's `🎨` button (`Display Properties`) or from `Nav`'s `☀/🌙` click on single-mode skins.
   - Uses `.w98-dialog` + `useModalA11y` (LIFO stack, Escape close, Tab trap, scroll lock).
   - **Mini CRT Monitor Live Preview** at top: crisp pure-CSS miniature monitor showing live titlebar gradient, active surface + texture, card border/shadow, sample `DM Sans` + pixel text, active sky band, and scanline preview. Updates instantaneously on hover/selection/10s preview.
   - **3 ARIA Tabs** (`role="tablist"` with Left/Right/Home/End keyboard navigation):
     - **Tab 1 — World Skin:** 5 skin cards (`Classic`, `Blueprint`, `CRT Phosphor`, `Game Boy DMG`, `Synthwave '86`) showing swatch preview, polarity badge, status, **Preview (10s)** button on locked skins, and inline **Unlock 50★ / 75★** (calling `spendCoins()` directly, updating CoinShop/Coins reactively, showing balance). Includes a **Reset Classic** button in footer.
     - **Tab 2 — Accent & Sky:** Named 12-palette swatches (reflecting live mode colors, `AA ✓` badge, inline `Unlock 50★` for locked palettes when on mixable skins; CRT Green/Amber selector when on `crt`; curated selector when on `synthwave`; clear "4-tone LCD locked" note on `dmg`), 7-sky buttons matching Hero slider icons/labels, and **Auto-Sync Clock** toggle.
     - **Tab 3 — Display FX:** CRT Scanlines (`Auto` / `Off` / `Subtle` / `Retro`, where `Auto` follows the active skin's default — `Subtle` on CRT, `Off` elsewhere — and notes auto-disabled if reduced motion is on), Surface Texture toggle, UI Sound Effects toggle, Ambient Music toggle, and Recruiter Clean Mode toggle.
   - **Floating 10s Preview Bar (`src/components/SkinPreviewBar.jsx`):** When a 10s skin preview is active and Display Properties is closed (or while browsing the page), displays a compact top/bottom Win98 status bar: `PREVIEWING <SKIN> · <N>s` with `[UNLOCK <COST>★]` and `[REVERT]`.

3. **CoinShop (`src/components/CoinShop.jsx`):**
   - Reads `SKINS`, `PALETTES`, and `UPGRADES` from `src/theme/registry.js` (zero hardcoded hexes or duplicate lists).
   - Adds a **WORLD SKINS** section (`CRT Phosphor 50★`, `Game Boy DMG 75★`, `Synthwave '86 75★`) alongside **PALETTES** and **UPGRADES**, with swatches reflecting live mode colors and an immediate **EQUIP** / **EQUIPPED** action once owned.

4. **Dual-Audience Layer (`?clean=1` + `Terminal.jsx`):**
   - **Clean Mode (`html[data-mode="clean"]`):**
     - Hides `.coin-display`, `.hire-xp-bar`, `.game-launcher-stack`, `.terminal-toggle`, `.scroll-walker`, cursor trails/sparkles, and `.fx-crt-overlay`.
     - Skips `BootSequence` and `.theme-flash`.
     - Clamps stylized skins (`crt`, `dmg`, `synthwave`) to `classic` while preserving `blueprint` if selected.
     - Displays a compact, high-contrast `EXIT CLEAN` control in Nav menubar (when exiting `?clean=1`, cleans the `clean` query param via `history.replaceState` without page reload).
   - **Terminal CLI (`src/components/Terminal.jsx`):**
     - Reads `shop` output dynamically from `registry.js`.
     - Adds commands (all dispatched safely via `Object.hasOwn`):
       - `theme [classic|blueprint|crt|dmg|synthwave|reset]` — lists skins or switches (starts 10s preview + prints unlock price if locked).
       - `palette [id]` — lists palettes or switches (validates unlock + current skin `palettePolicy`).
       - `sky [night|dawn|day|afternoon|sunset|evening|storm|auto]` — shows or sets sky atmosphere.
       - `crt [auto|off|subtle|retro|on]` — shows or sets scanline FX (`on` maps to `subtle`; `auto` follows skin default).
       - `clean [on|off]` — toggles Recruiter Clean Mode.
       - `matrix` — preserves existing binary decode and additionally activates `crt` (if owned) or starts a 10s `crt` preview (if locked) with a friendly hint.

5. **Skin- & Sky-Paired Web Audio (`src/utils/sound.js`):**
   - Exports `setAudioProfile({ skin, skyId, sfxEnabled })` and `playUnlockChime()` alongside all existing exports (`playClick`, `playCoin`, `playSuccess`, `playGameOver`, `playEat`, `playBlip`, `startAmbient`, `stopAmbient`).
   - UI SFX (`playClick`, `playBlip`, etc.) become no-ops when `sfxEnabled === false`.
   - Ambient music remains strictly opt-in (only starts on explicit `♪` click or Display Properties Music toggle; pauses automatically on `visibilitychange`).
   - 5 Skin timbre profiles (`classic` triangle/square, `blueprint` lowpass sine/electric-piano, `crt` crisp lowpass square pulse, `dmg` 25% pulse `PeriodicWave` + classic 2-tone coin/unlock chime, `synthwave` lowpass detuned dual-sawtooth pad), with sky-modulated key/tempo (`day`/`afternoon`/`dawn` = major 96 BPM; `sunset`/`evening`/`night`/`storm` = minor 72 BPM). Master ambient gain capped at `<= 0.04` through a `BiquadFilterNode` lowpass.

6. **Arcade Games & Cursor Token Wiring:**
   - Update `SnakeGame.jsx`, `BreakoutGame.jsx`, `SpaceInvaders.jsx`, `Game2048.jsx`, `CodeTyper.jsx`, `RpgGame.jsx`, `QuizGame.jsx`, and `Cursor.jsx` to consume `useCanvasTheme()` and semantic CSS status/surface tokens (`--status-ok`, `--status-err`, `--status-warn`, `--status-gold`, `.arcade-surface`) so every game adapts cleanly across `classic`/`blueprint` dark cabinets and `crt`/`dmg`/`synthwave` worlds while preserving ≥ 4.5:1 legibility.

### 5.6 Two-Tier Automated WCAG AA Verification

1. **Tier 1 — Static SSOT Matrix Gate (`scripts/verify-contrast.mjs`, `<100ms`, zero extra deps, runs in `prebuild`):**
   - Imports `src/theme/registry.js` and tests all ~195 reachable `(skin, mode, sky, palette)` states (including `(skin × sky)` Hero scrim/ink/button states for `crt`, `dmg`, and `synthwave`).
   - Implements WCAG 2.1 relative luminance + sRGB alpha-compositing.
   - Asserts:
     - **≥ 4.5:1 normal text:** `ink/bg`, `muted/bg`, `ink/card`, `muted/card`, `c1/bg`, `c1/card`, `c2/bg`, `c2/card`, `on-c1/c1`, `on-c2/c2`, `chrome-ink/chrome-bg`, `ctrl-ink/ctrl-bg`, `dialog-ink/dialog-body-bg`, `dialog-muted/dialog-body-bg`, `btn-disabled-ink/bg`, `status-ok-on-chrome/chrome-bg`, `status-gold/card`, overlay text/accents/statuses on `--surface-overlay` & `--surface-panel`, Hero `hero-ink`/`hero-eyebrow`/`hero-outline-ink` on skin/sky scrim & outline bg, 2048 tile `fg/bg`, Breakout brick `fg/bg`.
     - **Titlebar gradient worst-case (≥ 4.5:1):** `on-titlebar` against `titlebar-start`, `titlebar-end`, and 50% sRGB midpoint.
     - **≥ 3.0:1 UI / Focus (WCAG 1.4.11):** `--c1` focus ring on `--bg`, `--card-bg`, `--surface-overlay`; `--focus-ring-chrome` (defaults to `--c1`, with Win98 classic chrome using calibrated accent/chrome focus token) on `--chrome-bg` & `--dialog-bg`; `--border-strong` on `--bg`/`--card-bg`.
     - **Sky luminance drift guard:** `|L(skyBg) - L(baseBg)| <= 0.03` on mixable skins.
     - **Existing palette calibration policy (resolved from builder check):** Authentic Win98 silver chrome (`#c0c0c0`) stays intact. Existing light-mode palette hexes that sit at the WCAG boundary under the stricter new gates (specifically `neon.light.c1`, currently `#c2410c` at `2.85:1` on `#c0c0c0` and `4.56:1` on `#f5f0e8`) may be tightened by ≤ 6% lightness (e.g. `#b53808`, preserving the exact warm burnt-orange hue) so every palette passes both `>= 3.0:1` chrome focus and `>= 4.5:1` across all 7 sky-tinted surfaces with comfortable headroom.

2. **Tier 2 — Live-DOM & Visual Puppeteer Audit (`scripts/verify-contrast-dom.mjs`):**
   - Serves built `dist/` via `vite preview` and audits representative presets across all 5 skins, light & dark modes, skies (including `storm` and `dawn`), desktop (`1280×800`) + mobile (`375×812`).
   - Checks: zero console/page errors, zero horizontal overflow, computed contrast on real rendered elements (including translucent `.island-card` & `.sky-slider-track`), Display Properties modal focus trap/tabs/10s preview, CoinShop skin unlocks, Terminal theme commands, `?clean=1` mode & exit, `prefers-reduced-motion: reduce` (no flash/active storm bolts/scanlines), reload zero-FOUC, and `@media print` white/black sheet.

---

## 6. Phased Delivery Plan (High-Level)

Implementation will be planned in detail via `writing-plans` after approval and shipped in 3 clean phases with individual documented commits:

- **Phase 1 — Semantic Foundation, 7-Sky Sync & Dual-Audience Layer:**
  `src/theme/registry.js`, `scripts/build-theme-css.mjs`, `scripts/verify-contrast.mjs`, `public/theme-init.js` + `index.html`, `src/theme/ThemeContext.jsx`, `src/index.css` chrome/dialog/overlay/hero token refactor, `Hero.jsx` sky lift, `FooterLandscape.jsx` 7-sky upgrade, `SceneCanvas.jsx` + `PixelSprite.jsx` + `BootSequence.jsx` reduced-motion/theme fixes, removal of `useIsDark.js`, `?clean=1` Clean Mode, and Terminal theme CLI commands.
- **Phase 2 — 5 OS World Skins, Display Properties Studio & Arcade Token Wiring:**
  Enable `blueprint`, `crt`, `dmg`, `synthwave` skins + scene filters in `registry.js`, build lazy-loaded `DisplayProperties.jsx` + `SkinPreviewBar.jsx`, update `Nav.jsx` + `CoinShop.jsx`, wire `useCanvasTheme()` & semantic tokens into `Cursor.jsx` and arcade games (`SnakeGame`, `BreakoutGame`, `SpaceInvaders`, `Game2048`, `CodeTyper`, `RpgGame`, `QuizGame`).
- **Phase 3 — Paired Web Audio & Tier-2 Puppeteer Verification:**
  Upgrade `src/utils/sound.js` with skin/sky Web Audio profiles and `playUnlockChime()`, add `scripts/verify-contrast-dom.mjs`, and run full visual + accessibility verification across all presets.

---

## 7. Design Calls Made (Open for Your Review)

These sensible defaults were chosen in the spec so implementation is unambiguous; let me know if you want any changed:

1. **CSP-safe FOUC script:** Used `<script src="/theme-init.js"></script>` in `public/` rather than an inline `<script>` so `public/_headers`'s strict `script-src 'self'` CSP remains untouched.
2. **Fresh-visit default polarity:** Kept local-clock `skyIdxFromTime()` as the initial `skyAuto = true` default (preserving the signature time-of-day Hero sky) rather than letting `prefers-color-scheme` override daytime skies.
3. **Nav `☀/🌙` on single-mode skins (`crt`, `dmg`, `synthwave`):** Rather than silently ejecting the user from their skin or making the button dead, clicking `☀/🌙` on a single-mode skin opens Display Properties on the World Skin tab (with a clear tooltip/aria-label explaining the skin locks polarity).
4. **CRT & Synthwave pricing/unlocks:** Set `crt` at `50★`, `dmg` at `75★`, and `synthwave` at `75★` in CoinShop; Terminal's `matrix` and `theme <locked>` trigger a 10s live preview + unlock hint rather than bypassing CoinShop. Unlocking the `synthwave` skin includes its default `synthwave` palette while that skin is active.
5. **Clean Mode persistence:** `?clean=1` stays strictly ephemeral (never overwrites saved `theme-v2`); manual toggles persist only in `sessionStorage` so returning in a fresh tab restores the full interactive experience.
6. **Single-mode skins across all 7 skies (builder-check call):** Rather than disabling daytime skies on `crt`/`synthwave` or nighttime skies on `dmg`, stylized skins apply skin-specific Hero/Footer readability scrims, gradients, and `--scene-filter` grading so all 7 skies stay interactive and visually cohesive in every skin (verified by Tier-1 & Tier-2 contrast checks).
7. **4-state scanlines (`auto` / `off` / `subtle` / `retro`) (builder-check call):** Added `'auto'` as the default in `theme-v2` and Display Properties Tab 3 so `crt` automatically enables subtle scanlines (including during 10s previews) and switching back to `classic`/`blueprint` turns them off automatically, while explicit user overrides are always respected.
8. **Light-mode `neon` hex calibration (builder-check call):** Authorized tightening `neon.light.c1` by ≤ 6% lightness (keeping Win98 `#c0c0c0` silver intact) so it cleanly passes both the ≥ 3.0:1 chrome focus-ring gate and ≥ 4.5:1 across all 7 sky-tinted light surfaces.

---

## 8. Left to the Builder

- Exact hex tuning of individual sky surface tints, DMG olive LCD tones, Synthwave/CRT surface shades, and ≤ 6% headroom calibration of `neon.light.c1` — constrained strictly by `scripts/verify-contrast.mjs` passing 100% (`>= 4.5:1` text, `>= 3.0:1` UI, `<= 0.03` sky drift).
- Exact mini-CRT SVG/CSS geometry inside `DisplayProperties.jsx` and micro-spacing of tab panels on 375px mobile viewports (must have zero horizontal overflow).
- Exact harmonic intervals / Web Audio gain envelope curves for the 5 `sound.js` profiles (constrained by master gain `<= 0.04` and lowpass filtering).
- Internal helper decomposition for shared rain rendering between `SceneCanvas.jsx` and `FooterLandscape.jsx`.
