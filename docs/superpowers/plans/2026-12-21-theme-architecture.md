# Creative Theme Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `anandmeena.dev` to a single-source-of-truth hybrid theme architecture (`skin × mode × sky × palette + fx`) delivering 7-sky world sync, 5 OS World Skins, a lazy-loaded Win98 Display Properties studio with 10s live preview, `?clean=1` Recruiter Focus Mode + Terminal theme CLI, skin/sky-paired procedural Web Audio, and automated two-tier WCAG AA verification.

**Architecture:** `src/theme/registry.js` is the single ESM source of truth for all skins, palettes, skies, unlockables, canvas themes, game ramps, and audio profiles. A build-time Node script (`scripts/build-theme-css.mjs`) compiles `registry.js` into a 4-layer CSS custom property sheet (`src/theme/tokens.css`, zero `!important`) and a CSP-safe synchronous bootstrap (`public/theme-init.js`). React state lives in `ThemeContext.jsx` (with pure testable resolution logic in `resolveTheme.js`), replacing `useIsDark.js` and `MutationObserver` hacks with a zero-per-frame-DOM-read `useCanvasTheme()` hook.

**Tech Stack:** React 18.3, Vite 5.4, vanilla CSS custom properties, Web Audio API, Node ESM scripts (zero new runtime dependencies), Puppeteer (existing devDependency).

**Spec:** [docs/superpowers/specs/2026-12-21-theme-architecture-design.md](../specs/2026-12-21-theme-architecture-design.md)

## Global Constraints

- **Zero new runtime dependencies:** Do not add packages to `dependencies` in `package.json` and do not add PNG/GIF/audio files to `public/`.
- **Strict CSP (`public/_headers`):** Keep `script-src 'self'` untouched (no inline `<script>` in `index.html`; FOUC bootstrap MUST load via `<script src="/theme-init.js"></script>`).
- **WCAG 2.1 AA:** ≥ 4.5:1 normal text contrast, ≥ 3.0:1 UI/focus contrast, `|ΔL| <= 0.03` sky surface luminance drift on mixable skins, ≥ `0.69rem` pixel font floor, `:focus-visible` preserved site-wide, `DM Sans` locked as body font in all 5 skins, clean `#fff`/`#000` `@media print`.
- **Storage safety:** All React storage reads/writes MUST use `src/utils/storage.js`; `public/theme-init.js` MUST wrap every storage/JSON call in `try/catch`.
- **Accessibility & Performance:** `DisplayProperties.jsx` MUST be `React.lazy`-loaded; canvas loops MUST read from `useCanvasTheme().colorsRef.current` (zero `getComputedStyle` inside rAF), pause on `IntersectionObserver` + `visibilitychange`, and halt completely under `prefers-reduced-motion: reduce`; `--scene-filter` MUST never apply to `html`/`body`.
- **Git hygiene:** Commit each task as its own clean, well-documented commit (never bundle unrelated tasks).

## Review Focus

1. **Corrupted or tampered `localStorage['theme-v2']` / `unlocked-skins` / `unlocked-palettes`** (invalid JSON, unknown skin/palette IDs, locked skin written manually without ownership, `fx: null`, or `localStorage` throwing `SecurityError`) → both `public/theme-init.js` and `resolveTheme.js` fall back to valid owned defaults without throwing or bypassing locks. *(Pinned in Task 1 & Task 2 tests.)*
2. **Concurrent 10s skin preview races** (starting a preview of `dmg` while a `crt` preview timer is running, unlocking a skin mid-preview, or entering Clean Mode mid-preview) → prior timer is cancelled cleanly, active unlock sticks, and preview state never leaks into `localStorage['theme-v2']`. *(Pinned in Task 2 & Task 6 tests.)*
3. **Reload zero-FOUC under strict CSP (`script-src 'self'`)** (reloading when `sessionStorage['booted'] === 'true'` in dark mode, `crt`, `dmg`, `synthwave`, or `?clean=1`) → `public/theme-init.js` stamps exact `data-*` attributes before first paint with zero CSP errors. *(Pinned in Task 1 & Task 9 tests.)*
4. **Polarity-mismatched skies on single-mode skins + `prefers-reduced-motion: reduce`** (`crt`/`synthwave` on `day`/`afternoon`, `dmg` on `night`/`storm`) → skin-specific Hero/Footer scrims & filters preserve ≥ 4.5:1 text contrast, and reduced motion disables storm lightning, fireflies, scanlines, and the 180ms `theme-flash`. *(Pinned in Task 1, Task 4 & Task 9 tests.)*
5. **Clean Mode (`?clean=1`) round-trip & LIFO modal stacking** (`/?clean=1` with saved `dmg` skin; `Terminal` open -> open `DisplayProperties`) → Clean Mode skips boot, hides HUDs, clamps skin without mutating `theme-v2`, `EXIT CLEAN` restores saved skin and cleans the URL without reload; `Escape`/`Tab` target the topmost modal only. *(Pinned in Task 2, Task 5 & Task 9 tests.)*

---

## File Structure Map

| File | Responsibility |
|---|---|
| `src/theme/registry.js` | Pure ESM SSOT for `SKINS`, `PALETTES`, `SKY_STATES`, `UPGRADES`, `CANVAS_THEMES`, `TILE_2048_RAMPS`, `BREAKOUT_BRICKS`, `AUDIO_PROFILES`, `skyIdFromHour()`. |
| `src/theme/resolveTheme.js` | Pure state migration, validation, effective `(skin, mode, palette, sky, scanlines, texture, cleanMode)` resolution, and `computeCanvasTheme()`. |
| `src/theme/ThemeContext.jsx` | React `ThemeProvider`, `useTheme()`, `useCanvasTheme()`, DOM `data-*` sync, 10s preview timer, 60s clock tick, `?clean=1` URL sync, audio profile sync. |
| `src/theme/tokens.css` | Generated 4-layer CSS custom property sheet (zero `!important`). |
| `public/theme-init.js` | Generated ~500B CSP-safe synchronous `<head>` FOUC-prevention script. |
| `scripts/build-theme-css.mjs` | Compiles `src/theme/registry.js` → `src/theme/tokens.css` + `public/theme-init.js`. |
| `scripts/verify-contrast.mjs` | Tier-1 pure-Node WCAG 2.1 AA matrix verifier (~195 states, `prebuild` gate). |
| `scripts/verify-contrast-dom.mjs` | Tier-2 Puppeteer live-DOM, skin/sky visual, reduced-motion, CSP, and print audit. |
| `src/utils/canvasRain.js` | Shared rain-drop particle helpers used by `SceneCanvas.jsx` and `FooterLandscape.jsx`. |
| `src/components/DisplayProperties.jsx` | Lazy-loaded Win98 Display Properties modal (mini-CRT preview + 3 ARIA tabs + CoinShop bridge). |
| `src/components/SkinPreviewBar.jsx` | Non-blocking countdown bar shown during 10s locked-skin previews. |
| `src/components/terminalCommands.js` | Pure command dispatcher (safe `Object.hasOwn`) powering `Terminal.jsx` + unit tests. |

---

## Phase 1: Semantic Foundation, 7-Sky Sync & Dual-Audience Layer

### Task 1: Theme Registry SSOT, Build-Time Codegen & Tier-1 WCAG Contrast Gate

**Files:**
- Create: `src/theme/registry.js`
- Create: `scripts/build-theme-css.mjs`
- Create: `scripts/verify-contrast.mjs`
- Create: `scripts/test-theme-core.mjs`
- Generate: `src/theme/tokens.css`, `public/theme-init.js`
- Modify: `package.json`, `src/utils/paletteColors.js`

**Interfaces:**
- Produces in `src/theme/registry.js`:
  - `SKINS` (object keyed by `'classic' | 'blueprint' | 'crt' | 'dmg' | 'synthwave'`), `SKIN_IDS`, `FREE_SKIN_IDS`, `LOCKED_SKIN_IDS`
  - `PALETTES` (object keyed by 12 mixable IDs + `'phosphor-green' | 'phosphor-amber' | 'dmg-lcd'`), `MIXABLE_PALETTE_IDS`, `FREE_PALETTE_IDS`, `LOCKED_PALETTE_IDS`
  - `SKY_STATES` (ordered 7-element array: `night`, `dawn`, `day`, `afternoon`, `sunset`, `evening`, `storm`), `SKY_MAP`, `SKY_IDS`, `skyIdxFromTime(date?)`, `skyIdFromTime(date?)`
  - `UPGRADES`, `CANVAS_THEMES`, `TILE_2048_RAMPS`, `BREAKOUT_BRICKS`, `AUDIO_PROFILES`
  - Each skin defines: `{ id, label, shortLabel, desc, cost, modes, palettePolicy, allowedPalettes?, defaultPalette?, defaultScanlines, previewSwatches, surfaces: { light?, dark? }, chrome: { light?, dark? }, overlays, geometry, texture, sceneFilter, heroBySky?, footerBySky? }`
  - Each palette defines: `{ id, label, cost, mixable, light: { c1, onC1, c2, onC2, titlebarStart, titlebarEnd, onTitlebar }, dark: { c1, onC1, c2, onC2, titlebarStart, titlebarEnd, onTitlebar } }`
- Produces in `scripts/verify-contrast.mjs`:
  - Exports `contrastRatio(fgHex, bgHex, alpha?)`, `relativeLuminance(hex)`, `compositeOver(fgRgba, bgHex)`, `verifyAllStates()` (CLI exits `0` on pass, `1` on any failure).
- Produces in `src/utils/paletteColors.js`:
  - Thin re-export of `PALETTE_COLORS_LIGHT` and `PALETTE_COLORS_DARK` derived from `PALETTES` in `src/theme/registry.js`.

- [ ] **Step 1: Write failing unit test suite `scripts/test-theme-core.mjs`**

```js
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {
  SKINS, SKIN_IDS, PALETTES, MIXABLE_PALETTE_IDS,
  SKY_STATES, SKY_IDS, UPGRADES, TILE_2048_RAMPS, BREAKOUT_BRICKS, AUDIO_PROFILES,
} from '../src/theme/registry.js'
import { contrastRatio, relativeLuminance } from './verify-contrast.mjs'

// 1. Registry shape & policies
assert.deepEqual(SKIN_IDS, ['classic', 'blueprint', 'crt', 'dmg', 'synthwave'])
assert.equal(SKINS.classic.cost, 0)
assert.equal(SKINS.blueprint.cost, 0)
assert.equal(SKINS.crt.cost, 50)
assert.equal(SKINS.dmg.cost, 75)
assert.equal(SKINS.synthwave.cost, 75)
assert.equal(SKINS.crt.defaultScanlines, 'subtle')
assert.deepEqual(SKINS.crt.allowedPalettes, ['phosphor-green', 'phosphor-amber'])
assert.deepEqual(SKINS.synthwave.allowedPalettes, ['synthwave', 'aurora', 'neon', 'cyberpunk'])
assert.equal(SKINS.dmg.palettePolicy, 'locked')
assert.equal(MIXABLE_PALETTE_IDS.length, 12)
assert.deepEqual(SKY_IDS, ['night', 'dawn', 'day', 'afternoon', 'sunset', 'evening', 'storm'])
assert.equal(SKY_STATES.length, 7)
for (const id of SKIN_IDS) assert.ok(AUDIO_PROFILES[id], `missing audio profile for ${id}`)
for (const id of SKIN_IDS) assert.ok(TILE_2048_RAMPS[id], `missing 2048 ramp for ${id}`)
assert.ok(BREAKOUT_BRICKS.default.length === 8 && UPGRADES.length >= 2)

// 2. WCAG math spot checks
assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01)
assert.ok(Math.abs(contrastRatio('#1a1612', '#f5f0e8') - 15.86) < 0.2)
assert.ok(relativeLuminance('#ffffff') === 1 && relativeLuminance('#000000') === 0)

// 3. Generated tokens.css has zero !important and defines all 5 skins & 7 skies
const css = fs.readFileSync('src/theme/tokens.css', 'utf8')
assert.ok(!css.includes('!important'), 'tokens.css must contain zero !important')
for (const id of SKIN_IDS) assert.ok(css.includes(`[data-skin="${id}"]`) || id === 'classic')
for (const id of SKY_IDS) assert.ok(css.includes(`[data-sky="${id}"]`))

// 4. Generated public/theme-init.js handles corrupted storage, locked skin tampering, ?clean=1, and Storage throws
const initSrc = fs.readFileSync('public/theme-init.js', 'utf8')
function runInit({ storage = {}, session = {}, search = '', throwStorage = false, reduced = false } = {}) {
  const attrs = {}
  const sandbox = {
    window: {
      location: { search },
      matchMedia: () => ({ matches: reduced }),
      localStorage: {
        getItem: (k) => { if (throwStorage) throw new Error('SecurityError'); return k in storage ? storage[k] : null },
      },
      sessionStorage: {
        getItem: (k) => { if (throwStorage) throw new Error('SecurityError'); return k in session ? session[k] : null },
      },
    },
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v } } },
  }
  vm.runInNewContext(initSrc, sandbox)
  return attrs
}
// Corrupted JSON + SecurityError do not crash
assert.equal(runInit({ storage: { 'theme-v2': '{bad json' } })['data-skin'], 'classic')
assert.equal(runInit({ throwStorage: true })['data-skin'], 'classic')
// Tampered locked skin without unlocked-skins entry reverts to classic
assert.equal(
  runInit({ storage: { 'theme-v2': JSON.stringify({ v: 2, skin: 'dmg', mode: 'light' }) } })['data-skin'],
  'classic'
)
// Owned CRT skin with fx.scanlines='auto' sets subtle scanlines, forced off under reduced motion
const crtAttrs = runInit({
  storage: {
    'theme-v2': JSON.stringify({ v: 2, skin: 'crt', mode: 'dark', fx: { scanlines: 'auto', texture: true } }),
    'unlocked-skins': JSON.stringify(['crt']),
  },
})
assert.equal(crtAttrs['data-skin'], 'crt')
assert.equal(crtAttrs['data-fx-scanlines'], 'subtle')
const crtReduced = runInit({
  storage: {
    'theme-v2': JSON.stringify({ v: 2, skin: 'crt', mode: 'dark', fx: { scanlines: 'auto', texture: true } }),
    'unlocked-skins': JSON.stringify(['crt']),
  },
  reduced: true,
})
assert.equal(crtReduced['data-fx-scanlines'], 'off')
// ?clean=1 clamps stylized dmg to classic and forces scanlines off
const cleanAttrs = runInit({
  storage: {
    'theme-v2': JSON.stringify({ v: 2, skin: 'dmg', mode: 'light', fx: { scanlines: 'retro', texture: true } }),
    'unlocked-skins': JSON.stringify(['dmg']),
  },
  search: '?clean=1',
})
assert.equal(cleanAttrs['data-mode'], 'clean')
assert.equal(cleanAttrs['data-skin'], 'classic')
assert.equal(cleanAttrs['data-fx-scanlines'], 'off')

console.log('test-theme-core: ALL PASS')
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/test-theme-core.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `src/theme/registry.js`).

- [ ] **Step 3: Implement `src/theme/registry.js`**

Create `src/theme/registry.js` with pure ESM exports (zero browser globals):
- `SKINS` for `classic`, `blueprint`, `crt`, `dmg`, `synthwave` matching §5.2 & §5.3 (with warm dark charcoal Win98 chrome `#2a2520`/`#1f1b17` on `classic.dark`, drafting vellum/cyanotype on `blueprint`, obsidian green/amber phosphor on `crt`, 4-tone olive LCD on `dmg`, midnight plum on `synthwave`, plus skin-calibrated `heroBySky` and `footerBySky` overrides on `crt`/`dmg`/`synthwave` so all 7 skies maintain ≥ 4.5:1 contrast).
- `PALETTES` for all 12 mixable palettes (calibrating `neon.light.c1` within ≤ 6% lightness so it passes ≥ 3.0:1 on `#c0c0c0` and ≥ 4.5:1 on all sky-tinted light surfaces; keeping authentic `#c0c0c0` chrome) plus `phosphor-green`, `phosphor-amber`, and `dmg-lcd`.
- `SKY_STATES` (7 entries copied from `Hero.jsx` plus bounded `|ΔL| <= 0.03` surface tint overrides for mixable skins, hero readability tokens, horizon stops, and 7-sky footer gradients/tree/shrine filters) plus `skyIdxFromTime()` / `skyIdFromTime()`.
- `UPGRADES`, `CANVAS_THEMES`, `TILE_2048_RAMPS` (every tile pair ≥ 4.5:1), `BREAKOUT_BRICKS` (8 bricks per skin family, every `fg/bg` ≥ 4.5:1), and `AUDIO_PROFILES` (timbre + major/minor scales for all 5 skins).

- [ ] **Step 4: Implement `scripts/build-theme-css.mjs` and `scripts/verify-contrast.mjs`, wire `package.json` & `src/utils/paletteColors.js`**

- `scripts/build-theme-css.mjs`: Imports `src/theme/registry.js` and emits:
  1. `src/theme/tokens.css` — deterministic 4-layer cascade (`:root` + `[data-theme="dark"]` → `[data-palette]` → `[data-sky]` + `:where([data-skin="classic"], [data-skin="blueprint"])[data-sky]` → `[data-skin]` + `[data-fx-scanlines]` + `[data-fx-texture]` + `[data-mode="clean"]`), zero `!important`.
  2. `public/theme-init.js` — self-contained ~500–800B IIFE with `try/catch` around storage/JSON, exact legacy migration, lock validation against `unlocked-skins` / `unlocked-palettes`, 4-state `scanlines` resolution (`auto|off|subtle|retro`), `?clean=1` & `sessionStorage['clean-mode']` handling, and `prefers-reduced-motion` scanline suppression.
- `scripts/verify-contrast.mjs`: Pure-Node WCAG 2.1 AA verifier checking all ~195 reachable `(skin, mode, sky, palette)` states against every assertion in Spec §5.6 (normal text ≥ 4.5:1, titlebar start/mid/end ≥ 4.5:1, UI/focus rings ≥ 3.0:1, sky luminance drift ≤ 0.03, 2048 tiles & Breakout bricks ≥ 4.5:1, stylized-skin Hero scrim/text ≥ 4.5:1).
- Update `package.json` scripts: add `"theme:build"`, `"verify:contrast"`, `"verify:dom"`, `"predev": "npm run theme:build"`, `"prebuild": "npm run theme:build && npm run verify:contrast"`.
- Update `src/utils/paletteColors.js` to derive `PALETTE_COLORS_LIGHT` and `PALETTE_COLORS_DARK` from `src/theme/registry.js`.

- [ ] **Step 5: Run codegen, Tier-1 contrast gate, and core unit tests**

Run: `npm run theme:build && npm run verify:contrast && node scripts/test-theme-core.mjs`
Expected: `verify-contrast` prints 0 failures across all ~195 states and exits `0`; `test-theme-core: ALL PASS`.

- [ ] **Step 6: Commit**

```bash
git add package.json src/theme/registry.js src/theme/tokens.css public/theme-init.js src/utils/paletteColors.js scripts/build-theme-css.mjs scripts/verify-contrast.mjs scripts/test-theme-core.mjs
git commit -m "Add theme registry SSOT, build-time token codegen, and WCAG AA verifier"
```

---

### Task 2: Pure Theme Resolver, `ThemeContext` / `useCanvasTheme`, CSP-Safe `<head>` Bootstrap & `App.jsx` Migration

**Files:**
- Create: `src/theme/resolveTheme.js`
- Create: `src/theme/ThemeContext.jsx`
- Create: `scripts/test-theme-resolver.mjs`
- Modify: `src/utils/coins.js`
- Modify: `index.html:29-33`
- Modify: `src/main.jsx:1-13`
- Modify: `src/App.jsx:1-306`
- Modify: `src/components/BootSequence.jsx:24-75`
- Delete: `src/hooks/useIsDark.js`

**Interfaces:**
- Consumes: `src/theme/registry.js`, `src/utils/storage.js`, `src/utils/coins.js`.
- Produces in `src/utils/coins.js`:
  - Existing: `getCoins()`, `addCoins(n)`, `spendCoins(cost)`, `getUnlockedPalettes()`
  - New: `getUnlockedSkins() -> string[]`, `unlockPalette(id, cost) -> { ok: boolean, balance: number, unlocked: string[] }`, `unlockSkin(id, cost) -> { ok: boolean, balance: number, unlocked: string[] }` (dispatches `'palette-unlocked'` / `'skin-unlocked'`).
- Produces in `src/theme/resolveTheme.js`:
  - `DEFAULT_PERSISTED_THEME`
  - `loadInitialThemeState({ readLocal, readSession, search, now }) -> { persisted, cleanMode, cleanFromUrl }`
  - `resolveEffectiveTheme(persisted, { unlockedSkins, unlockedPalettes, previewSkin, cleanMode, reducedMotion }) -> { activeSkinId, effectiveMode, effectivePalette, skyId, effectiveScanlines, effectiveTexture, effectiveSfx, isDark, isSingleModeSkin, canMixPalettes }`
  - `transitionPreview(currentPreview, action) -> { skin, token } | null` (pure state transition for `'start' | 'expire' | 'cancel' | 'unlock' | 'clean'` so stale timer tokens can never clobber a newer preview or unlocked skin)
  - `computeCanvasTheme(resolved) -> { bg, cardBg, ink, muted, c1, c2, onC1, onC2, ok, err, warn, gold, stars, rain, lightning, firefly, sparkles, snakeBody, snakeFood, invaderBug, skyWeather }`
- Produces in `src/theme/ThemeContext.jsx`:
  - `ThemeProvider({ children })`
  - `useTheme() -> { persisted, resolved, preview, unlockedSkins, unlockedPalettes, reducedMotion, cleanMode, cleanFromUrl, transitioning, setSkin, setMode, toggleMode, setPalette, setSky, setSkyAuto, setScanlines, setTexture, setSfx, setCleanMode, startPreview, cancelPreview, resetClassic, purchaseSkin, purchasePalette }`
  - `useCanvasTheme() -> { colors, colorsRef, skyId, skyWeather, skinId, isDark, reducedMotion, cleanMode }`

- [ ] **Step 1: Write failing unit tests in `scripts/test-theme-resolver.mjs`**

```js
import assert from 'node:assert/strict'
import { loadInitialThemeState, resolveEffectiveTheme, transitionPreview, computeCanvasTheme } from '../src/theme/resolveTheme.js'

const mem = (obj = {}) => (k, fb = null) => (k in obj ? obj[k] : fb)

// 1. Legacy migration from theme/palette-light/palette-dark
const mig = loadInitialThemeState({
  readLocal: mem({ theme: 'light', 'palette-light': 'arcade', 'palette-dark': 'cyberpunk' }),
  readSession: mem(), search: '', now: new Date('2026-12-21T23:00:00'),
})
assert.equal(mig.persisted.mode, 'light')
assert.equal(mig.persisted.skyAuto, false)
assert.equal(mig.persisted.skyId, 'day')
assert.equal(mig.persisted.paletteLight, 'arcade')

// 2. Fresh visit uses clock skyAuto=true
const fresh = loadInitialThemeState({
  readLocal: mem(), readSession: mem(), search: '', now: new Date('2026-12-21T13:00:00'),
})
assert.equal(fresh.persisted.skyAuto, true)
assert.equal(fresh.persisted.skyId, 'day')
assert.equal(fresh.persisted.mode, 'light')

// 3. Corrupted theme-v2 + tampered locked skin falls back safely
const bad = loadInitialThemeState({
  readLocal: mem({ 'theme-v2': '{"v":2,"skin":"dmg","fx":null}' }),
  readSession: mem(), search: '', now: new Date('2026-12-21T22:00:00'),
})
const badRes = resolveEffectiveTheme(bad.persisted, {
  unlockedSkins: [], unlockedPalettes: [], previewSkin: null, cleanMode: false, reducedMotion: false,
})
assert.equal(badRes.activeSkinId, 'classic')
assert.equal(badRes.effectiveScanlines, 'off')

// 4. Single-mode CRT skin + auto scanlines + preview + reducedMotion override
const base = { ...fresh.persisted, skin: 'classic', mode: 'light', fx: { scanlines: 'auto', texture: true, sfx: true } }
const crtPrev = resolveEffectiveTheme(base, {
  unlockedSkins: [], unlockedPalettes: [], previewSkin: 'crt', cleanMode: false, reducedMotion: false,
})
assert.equal(crtPrev.activeSkinId, 'crt')
assert.equal(crtPrev.effectiveMode, 'dark')
assert.equal(crtPrev.effectivePalette, 'phosphor-green')
assert.equal(crtPrev.effectiveScanlines, 'subtle')
assert.equal(crtPrev.isSingleModeSkin, true)

const crtReduced = resolveEffectiveTheme(base, {
  unlockedSkins: ['crt'], unlockedPalettes: [], previewSkin: 'crt', cleanMode: false, reducedMotion: true,
})
assert.equal(crtReduced.effectiveScanlines, 'off')

// 5. Clean Mode clamps dmg/crt/synthwave to classic, keeps blueprint, never mutates persisted
const cleanDmg = resolveEffectiveTheme(
  { ...base, skin: 'dmg' },
  { unlockedSkins: ['dmg'], unlockedPalettes: [], previewSkin: null, cleanMode: true, reducedMotion: false }
)
assert.equal(cleanDmg.activeSkinId, 'classic')
assert.equal(cleanDmg.effectiveScanlines, 'off')
const cleanBp = resolveEffectiveTheme(
  { ...base, skin: 'blueprint' },
  { unlockedSkins: [], unlockedPalettes: [], previewSkin: null, cleanMode: true, reducedMotion: false }
)
assert.equal(cleanBp.activeSkinId, 'blueprint')

// 6. Synthwave skin grants default synthwave palette while active even without standalone palette unlock
const synthRes = resolveEffectiveTheme(
  { ...base, skin: 'synthwave', synthPalette: 'synthwave' },
  { unlockedSkins: ['synthwave'], unlockedPalettes: [], previewSkin: null, cleanMode: false, reducedMotion: false }
)
assert.equal(synthRes.effectivePalette, 'synthwave')
assert.ok(computeCanvasTheme(synthRes).c1.startsWith('#'))

// 7. Concurrent 10s preview transitions: superseding & stale timer token safety
const p1 = transitionPreview(null, { type: 'start', skin: 'crt', token: 1 })
const p2 = transitionPreview(p1, { type: 'start', skin: 'dmg', token: 2 })
assert.equal(p2.skin, 'dmg')
assert.equal(transitionPreview(p2, { type: 'expire', token: 1 }).skin, 'dmg', 'stale token 1 must not clear dmg preview')
assert.equal(transitionPreview(p2, { type: 'unlock', skin: 'dmg' }), null)
assert.equal(transitionPreview(p2, { type: 'clean' }), null)

console.log('test-theme-resolver: ALL PASS')
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/test-theme-resolver.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `src/theme/resolveTheme.js`).

- [ ] **Step 3: Implement `src/theme/resolveTheme.js`, `src/utils/coins.js`, and `src/theme/ThemeContext.jsx`**

- `src/theme/resolveTheme.js`: Implement `loadInitialThemeState`, `resolveEffectiveTheme`, and `computeCanvasTheme` cleanly using `src/theme/registry.js`.
- `src/utils/coins.js`: Add `getUnlockedSkins()`, `unlockPalette(id, cost)`, and `unlockSkin(id, cost)` backed by atomic `spendCoins()` and `storageGetJSON`/`storageSetJSON`.
- `src/theme/ThemeContext.jsx`:
  - Manages `persisted` (saved to `localStorage['theme-v2']` — never writing `?clean=1` or `preview`), `cleanMode` (`?clean=1` ephemeral or `sessionStorage['clean-mode']`), `preview` (`{ skin, remainingSec }` with 1s countdown & clean timer cancellation on supersede/cancel/unlock/cleanMode), `reducedMotion`, and `transitioning` (180ms `.theme-flash` skipped when `reducedMotion || cleanMode`).
  - `useLayoutEffect` syncs all 7 `data-*` attributes on `document.documentElement`.
  - Runs 60s `skyAuto` clock check inside `ThemeProvider` (single source of truth for sky timing).
  - `toggleMode()` flips polarity and restores `lastDarkSky`/`lastLightSky` on dual-mode skins.
  - `setCleanMode(false)` strips `clean` query param via `window.history.replaceState` if it came from `?clean=1`.
  - Provides `useCanvasTheme()` with stable `colorsRef` updated synchronously on resolved theme change.

- [ ] **Step 4: Wire `index.html`, `src/main.jsx`, `src/App.jsx`, `src/components/BootSequence.jsx`, and delete `src/hooks/useIsDark.js`**

- `index.html`: Add `<script src="/theme-init.js"></script>` in `<head>` right after `<meta name="viewport">`.
- `src/main.jsx`: Import `'./theme/tokens.css'` BEFORE `'./index.css'`, and wrap `<App />` in `<ThemeProvider>`.
- `src/App.jsx`: Consume `useTheme()` (drop local `dark`/`palette`/`transitioning` state & effects), pass compatibility props to `Nav` (`dark={resolved.isDark}`, `toggleDark={toggleMode}`, `palette={resolved.effectivePalette}`, `setPalette={setPalette}`) and `Hero` (`dark={resolved.isDark}`, `hasSavedTheme={!persisted.skyAuto}`, `onSkyThemeChange`) until Tasks 4 & 5 migrate them so the app stays green at every commit, skip `<BootSequence>` when `booted || cleanMode`, mount `<div className="fx-crt-overlay" aria-hidden="true" />`, preserve `<ErrorBoundary>` + LIFO modals.
- `src/components/BootSequence.jsx`: Skip CRT expand/line timers immediately when `prefers-reduced-motion: reduce` (show full lines and allow instant dismiss without animation).
- Remove `src/hooks/useIsDark.js` (update `FooterLandscape.jsx` temporarily to `const { resolved: { isDark: dark } } = useTheme()` so the build stays green at this task boundary; full 7-sky Footer lands in Task 4).

- [ ] **Step 5: Run unit tests and production build**

Run: `node scripts/test-theme-resolver.mjs && npm run build`
Expected: `test-theme-resolver: ALL PASS` and `vite build` succeeds cleanly.

- [ ] **Step 6: Commit**

```bash
git add index.html src/main.jsx src/App.jsx src/utils/coins.js src/theme/resolveTheme.js src/theme/ThemeContext.jsx src/components/BootSequence.jsx src/components/FooterLandscape.jsx scripts/test-theme-resolver.mjs
git rm src/hooks/useIsDark.js
git commit -m "Add ThemeContext, pure resolver, CSP-safe bootstrap, and skin unlocks"
```

---

### Task 3: Semantic Token Refactor & 5-Skin / Clean-Mode / FX Styles in `src/index.css`

**Files:**
- Modify: `src/index.css`
- Create: `scripts/test-css-contracts.mjs`

**Interfaces:**
- Consumes: All CSS custom properties generated in `src/theme/tokens.css` (`--bg`, `--card-bg`, `--surface-overlay`, `--surface-panel`, `--chrome-*`, `--ctrl-*`, `--dialog-*`, `--btn-disabled-*`, `--status-*`, `--hero-*`, `--footer-*`, `--radius-*`, `--border-w`, `--card-shadow*`, `--texture-*`, `--fx-scanline-opacity`, `--scene-filter`, `--focus-ring-chrome`).
- Produces: Semantic classes `.arcade-surface`, `.fx-crt-overlay`, skin geometry/texture rules, `html[data-mode="clean"]` declutter rules, and clean `@media print` reset.

- [ ] **Step 1: Write failing static CSS contract check `scripts/test-css-contracts.mjs`**

```js
import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = fs.readFileSync('src/index.css', 'utf8')
// 1. Legacy inline palette/theme declarations moved to tokens.css
assert.ok(!css.includes('[data-palette="hacker"]'), 'palette vars must live in tokens.css only')
// 2. No #1a1a2e dark chrome clash or hardcoded #c0c0c0 dialog backgrounds
assert.ok(!css.includes('#1a1a2e'), 'remove clashing #1a1a2e dark chrome')
// 3. No !important color overrides in #hero[data-sky]
const heroBlock = css.match(/#hero\[data-sky[\s\S]{0,1200}/)?.[0] || ''
assert.ok(!heroBlock.includes('!important'), 'hero sky readability must use tokens without !important')
// 4. Required new contracts present
assert.ok(css.includes('.arcade-surface'), 'missing .arcade-surface contract')
assert.ok(css.includes('.fx-crt-overlay'), 'missing .fx-crt-overlay rule')
assert.ok(css.includes('[data-mode="clean"]'), 'missing Clean Mode CSS rules')
assert.ok(css.includes('--dialog-bg') && css.includes('--chrome-bg'), 'dialogs & chrome must consume semantic tokens')
assert.ok(css.includes('--scene-filter'), 'scene layers must consume --scene-filter')
// 5. Never apply CSS filter directly to html or body (breaks position: fixed)
assert.ok(!/(?:^|\n)\s*(?:html|body)[^{]*\{[^}]*\bfilter\s*:/m.test(css), 'never apply filter to html/body')

console.log('test-css-contracts: ALL PASS')
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/test-css-contracts.mjs`
Expected: FAIL on legacy `[data-palette="hacker"]` and `#1a1a2e`.

- [ ] **Step 3: Refactor `src/index.css` to consume `src/theme/tokens.css`**

- Remove duplicated `:root` / `[data-palette]` / `[data-theme="dark"]` color blocks (now owned by `src/theme/tokens.css`).
- Refactor `.w98-chrome`, `.w98-titlebar`, `.w98-ctrl`, `.w98-menubar`, `.w98-nav-links`, `.w98-tray`, `.w98-dialog*`, `.w98-btn-ok`, `.shop-buy-btn`, `.avail-label`, `.coin-star` to consume `--chrome-*`, `--ctrl-*`, `--dialog-*`, `--btn-disabled-*`, `--titlebar-*`, `--focus-ring-chrome`, `--status-ok-on-chrome`, `--status-gold`.
- Consolidate `.snake-modal`, `.quiz-modal`, `.rpg-modal`, `.ctyper-modal`, `.terminal-widget`, `.boot-screen` onto `.arcade-surface` tokens (`--surface-overlay`, `--surface-panel`, `--surface-panel-hover`, `--surface-recessed`, `--status-ok`, `--status-err`, `--status-warn`) eliminating ~30 hardcoded hexes.
- Replace `#hero[data-sky=...]` `!important` overrides with `--hero-ink`, `--hero-eyebrow`, `--hero-halo`, `--hero-scrim`, `--hero-outline-bg`, `--hero-outline-ink`, `--hero-horizon-0/1/2` (plus a `::before` scrim layer inside `#hero` driven by `--hero-scrim`).
- Scope `--scene-filter` strictly to `.sky-bg-layer`, `.hero-parallax-clouds`, and `.fl-scene-layers` (never `html`/`body` or `.island-card`).
- Add geometry/texture rules (`body::before` or `.post-hero-content` background-image `var(--texture-image)` / `var(--texture-size)` with `opacity: var(--texture-opacity)` — keeping `position: fixed` untouched), `.fx-crt-overlay` (`position: fixed; inset: 0; pointer-events: none; z-index: 9500; opacity: var(--fx-scanline-opacity)`), `html[data-mode="clean"]` hiding rules (`.coin-display`, `.hire-xp-bar`, `.game-launcher-stack`, `.terminal-toggle`, `.scroll-walker`, `.cursor-trail`, `.cursor-sparkle`, `.fx-crt-overlay`), `.w98-clean-exit` pill styling, and `@media print` / `@media (prefers-reduced-motion: reduce)` overrides (keeping `@media` queries at the bottom of `src/index.css`).

- [ ] **Step 4: Run CSS contract test and build**

Run: `node scripts/test-css-contracts.mjs && npm run build`
Expected: `test-css-contracts: ALL PASS` and `vite build` succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/index.css scripts/test-css-contracts.mjs
git commit -m "Refactor index.css to semantic chrome, dialog, overlay, skin, and clean-mode tokens"
```

---

### Task 4: 7-Sky World Sync Across `Hero`, `FooterLandscape`, `SceneCanvas` & `PixelSprite`

**Files:**
- Create: `src/utils/canvasRain.js`
- Modify: `src/components/Hero.jsx`
- Modify: `src/components/FooterLandscape.jsx`
- Modify: `src/components/SceneCanvas.jsx`
- Modify: `src/components/PixelSprite.jsx`

**Interfaces:**
- Consumes: `useTheme()`, `useCanvasTheme()` from `src/theme/ThemeContext.jsx`; `SKY_STATES`, `SKY_MAP`, `skyIdxFromTime` from `src/theme/registry.js`.
- Produces:
  - `src/utils/canvasRain.js`: `createRainDrops(count, W, H, opts)`, `drawRainDrops(ctx, drops, W, H, dxFactor, color)`
  - `src/components/Hero.jsx`: re-exports `SKY_STATES`, `skyIdxFromTime` from `registry.js`; controls sky via `useTheme().setSky(id)` (clicking already-active sky stop still crossfades to next PNG variant).
  - `src/components/FooterLandscape.jsx`: renders all 7 skies (background from `--footer-sky-gradient`, `.fl-scene-layers` wrapper taking `--scene-filter` while `.contact-island` stays unfiltered, `.dawn-fog` on `dawn`, fireflies on `night`/`evening`, warm glow on `sunset`, rain + reduced-motion-safe bolt on `storm`, butterflies on `day`/`afternoon`).
  - `src/components/SceneCanvas.jsx` & `src/components/PixelSprite.jsx`: zero `MutationObserver` or `getComputedStyle`, halt loops cleanly and draw 1 static frame under `reducedMotion`.

- [ ] **Step 1: Implement `src/utils/canvasRain.js`**

Export `createRainDrops(count, W, H, { minSpeed, maxSpeed, minLen, maxLen, minAlpha, maxAlpha })` and `drawRainDrops(ctx, drops, W, H, dxFactor, color)`.

- [ ] **Step 2: Upgrade `src/components/Hero.jsx`**

- Re-export `SKY_STATES`, `skyIdxFromTime` from `../theme/registry`.
- Replace local `skyIdx` + `manualRef` + `useEffect([dark])` + 60s `setInterval` with `const { resolved, setSky } = useTheme()`, keeping only local `variantIdx` + `variantFading` (and 60s variant-only cycle when Hero is visible and `!reducedMotion`).
- Selecting a different sky stop calls `setSky(SKY_STATES[i].id)`; clicking the active sky stop still cycles variant with crossfade.
- Gate butterfly GIFs and parallax off under `reducedMotion`.

- [ ] **Step 3: Upgrade `src/components/SceneCanvas.jsx`, `src/components/FooterLandscape.jsx`, and `src/components/PixelSprite.jsx`**

- `SceneCanvas.jsx`: Consume `useCanvasTheme()`, use `canvasRain.js`, tint stars/rain/lightning/fireflies from `colorsRef.current`, and when `reducedMotion === true` draw one calm static starfield (night/evening) or empty sky (storm — zero lightning flashes!) with zero rAF loop.
- `FooterLandscape.jsx`: Consume `useCanvasTheme()`, wrap atmospheric scene layers (`.fl-bg-trees`, `.fl-midground`, `.fl-tree-fore`, `.fl-ground`) in `.fl-scene-layers` so `--scene-filter` grades the forest without affecting `.contact-island` text readability; remove inline `skyBg`; implement 7-sky weather canvas (fireflies for `night`/`evening`, `.dawn-fog` + soft mist for `dawn`, golden butterflies for `day`/`afternoon`, dusk embers for `sunset`, `canvasRain.js` storm rain + subtle bolt for `storm`, halted completely on `reducedMotion`).
- `PixelSprite.jsx`: Remove `MutationObserver` and `getComputedStyle`; consume `useCanvasTheme()`, read `colorsRef.current.c1` inside `draw`, draw static frame `0` (re-drawn on `colors.c1` change) with zero rAF loop when `reducedMotion === true`.

- [ ] **Step 4: Verify no legacy observers remain and build passes**

Run: `node -e "const fs=require('fs'); for (const f of ['src/components/PixelSprite.jsx','src/components/FooterLandscape.jsx']) { const s=fs.readFileSync(f,'utf8'); if (s.includes('MutationObserver')||s.includes('useIsDark')) process.exit(1) } console.log('clean')" && npm run build`
Expected: `clean` and `vite build` succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/utils/canvasRain.js src/components/Hero.jsx src/components/FooterLandscape.jsx src/components/SceneCanvas.jsx src/components/PixelSprite.jsx
git commit -m "Sync all 7 skies across Hero, FooterLandscape, SceneCanvas, and PixelSprite"
```

---

### Task 5: Dual-Audience Layer — Terminal Theme CLI & Clean Mode Nav Integration

**Files:**
- Create: `src/components/terminalCommands.js`
- Create: `scripts/test-terminal-commands.mjs`
- Modify: `src/components/Terminal.jsx`
- Modify: `src/components/Nav.jsx`

**Interfaces:**
- Consumes: `useTheme()` from `src/theme/ThemeContext.jsx`, `SKINS`, `PALETTES`, `SKY_IDS`, `UPGRADES` from `src/theme/registry.js`.
- Produces in `src/components/terminalCommands.js`:
  - `executeTerminalCommand(rawCmd, themeApi, envApi) -> '__CLEAR__' | '__EXIT__' | Array<{ text: string, cls?: string }>`
  - Supports all existing commands + new CLI commands: `theme [id|reset]`, `palette [id]`, `sky [id|auto]`, `crt [auto|off|subtle|retro|on]`, `clean [on|off]`, enhanced `matrix`, and dynamic `shop` listing skins + palettes + upgrades from `registry.js`.
- Produces in `src/components/Nav.jsx`:
  - Props: `{ onOpenDisplay }` (reads theme state directly from `useTheme()`).
  - Replaces inline `PalettePicker` popover with Display Properties trigger button (`🎨`, `aria-label="Open Display Properties"`).
  - On single-mode skins, clicking `☀/🌙` calls `onOpenDisplay('skin')` with clear tooltip (`Mode locked by <Skin> — open Display Properties`).
  - When `cleanMode` is active, renders high-contrast `EXIT CLEAN` button in `.w98-menubar-right`.

- [ ] **Step 1: Write failing unit tests in `scripts/test-terminal-commands.mjs`**

```js
import assert from 'node:assert/strict'
import { executeTerminalCommand } from '../src/components/terminalCommands.js'

function makeEnv(overrides = {}) {
  const calls = []
  const themeApi = {
    resolved: { activeSkinId: 'classic', effectiveMode: 'dark', effectivePalette: 'ocean', skyId: 'night', effectiveScanlines: 'off', canMixPalettes: true },
    persisted: { skyAuto: false, fx: { scanlines: 'auto' } },
    unlockedSkins: [],
    unlockedPalettes: [],
    cleanMode: false,
    setSkin: (id) => calls.push(['setSkin', id]),
    startPreview: (id) => calls.push(['startPreview', id]),
    resetClassic: () => calls.push(['resetClassic']),
    setPalette: (id) => calls.push(['setPalette', id]),
    setSky: (id) => calls.push(['setSky', id]),
    setSkyAuto: (v) => calls.push(['setSkyAuto', v]),
    setScanlines: (v) => calls.push(['setScanlines', v]),
    setCleanMode: (v) => calls.push(['setCleanMode', v]),
    ...overrides,
  }
  return { calls, themeApi, envApi: { getCoins: () => 40, getScore: () => null, getSeenAchievements: () => [] } }
}

// 1. Prototype pollution safety preserved
for (const bad of ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty']) {
  const { themeApi, envApi } = makeEnv()
  const out = executeTerminalCommand(bad, themeApi, envApi)
  assert.ok(Array.isArray(out) && out[0].cls === 'err', `${bad} must return command not found`)
}

// 2. theme <locked> triggers 10s preview without bypassing CoinShop
{
  const { calls, themeApi, envApi } = makeEnv()
  const out = executeTerminalCommand('theme dmg', themeApi, envApi)
  assert.deepEqual(calls, [['startPreview', 'dmg']])
  assert.ok(out.some(l => l.text.includes('75')))
}

// 3. theme blueprint switches immediately (free)
{
  const { calls, themeApi, envApi } = makeEnv()
  executeTerminalCommand('theme blueprint', themeApi, envApi)
  assert.deepEqual(calls, [['setSkin', 'blueprint']])
}

// 4. sky auto & sky storm
{
  const { calls, themeApi, envApi } = makeEnv()
  executeTerminalCommand('sky storm', themeApi, envApi)
  executeTerminalCommand('sky auto', themeApi, envApi)
  assert.deepEqual(calls, [['setSky', 'storm'], ['setSkyAuto', true]])
}

// 5. crt on -> subtle, crt auto -> auto, clean on -> true
{
  const { calls, themeApi, envApi } = makeEnv()
  executeTerminalCommand('crt on', themeApi, envApi)
  executeTerminalCommand('crt auto', themeApi, envApi)
  executeTerminalCommand('clean on', themeApi, envApi)
  assert.deepEqual(calls, [['setScanlines', 'subtle'], ['setScanlines', 'auto'], ['setCleanMode', true]])
}

// 6. matrix triggers 10s CRT preview when locked, or equips CRT when owned
{
  const e1 = makeEnv()
  executeTerminalCommand('matrix', e1.themeApi, e1.envApi)
  assert.deepEqual(e1.calls, [['startPreview', 'crt']])

  const e2 = makeEnv({ unlockedSkins: ['crt'] })
  executeTerminalCommand('matrix', e2.themeApi, e2.envApi)
  assert.deepEqual(e2.calls, [['setSkin', 'crt']])
}

console.log('test-terminal-commands: ALL PASS')
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/test-terminal-commands.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `src/components/terminalCommands.js`).

- [ ] **Step 3: Implement `src/components/terminalCommands.js` and update `src/components/Terminal.jsx` & `src/components/Nav.jsx`**

- `terminalCommands.js`: Extract `COMMANDS` from `Terminal.jsx` into pure `executeTerminalCommand(rawCmd, themeApi, envApi)` using `Object.hasOwn`, dynamically reading `SKINS`/`PALETTES`/`UPGRADES` from `registry.js`, implementing `theme`, `palette`, `sky`, `crt`, `clean`, and enhanced `matrix`.
- `Terminal.jsx`: Add `.arcade-surface` class, call `executeTerminalCommand` with `useTheme()`, update `help` output to list new theme commands.
- `Nav.jsx`: Read theme from `useTheme()`, drop old `PalettePicker`, replace `🎨` trigger with Display Properties button (`onOpenDisplay('skin')`), handle single-mode `☀/🌙` click by calling `onOpenDisplay('skin')`, render `EXIT CLEAN` pill when `cleanMode` is active, and update `HelpDialog` text to document Display Properties (`🎨`) and Terminal theme commands.
- Update `App.jsx` temporarily to pass `onOpenDisplay` prop (wiring stub until Task 6 adds `DisplayProperties.jsx`).

- [ ] **Step 4: Run unit tests and build**

Run: `node scripts/test-terminal-commands.mjs && npm run build`
Expected: `test-terminal-commands: ALL PASS` and `vite build` succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/components/terminalCommands.js src/components/Terminal.jsx src/components/Nav.jsx src/App.jsx scripts/test-terminal-commands.mjs
git commit -m "Add Terminal theme CLI commands and Clean Mode Nav controls"
```

---

## Phase 2: Win98 Display Properties Studio, CoinShop World Skins & Arcade Token Wiring

### Task 6: Lazy-Loaded Win98 "Display Properties" Studio & Floating 10s Preview Bar

**Files:**
- Create: `src/components/DisplayProperties.jsx`
- Create: `src/components/SkinPreviewBar.jsx`
- Modify: `src/App.jsx`
- Modify: `src/index.css` (append Display Properties + Preview Bar styles above `@media` queries and responsive overrides inside `@media`)

**Interfaces:**
- Consumes: `useTheme()` from `src/theme/ThemeContext.jsx`, `useModalA11y` from `src/hooks/useModalA11y.js`, `SKINS`, `SKIN_IDS`, `PALETTES`, `MIXABLE_PALETTE_IDS`, `SKY_STATES` from `src/theme/registry.js`, `getCoins` from `src/utils/coins.js`, `startAmbient`, `stopAmbient`, `playClick`, `playBlip`, `playSuccess` from `src/utils/sound.js`.
- Produces:
  - `DisplayProperties({ initialTab = 'skin', onClose, musicOn, onToggleMusic })` (default export, lazy-loaded in `App.jsx`).
  - `SkinPreviewBar()` — renders floating countdown bar whenever `preview !== null` (`PREVIEWING <LABEL> · <N>s`, `UNLOCK <COST>★`, `REVERT`).

- [ ] **Step 1: Implement `src/components/DisplayProperties.jsx`**

Build inside `.w98-dialog` with `useModalA11y(modalRef, onClose)`:
- **Mini CRT Monitor Live Preview** at top: pure CSS/SVG bezel + screen displaying live titlebar gradient (`var(--titlebar-start)` → `var(--titlebar-end)`), active sky band (`var(--footer-sky-gradient)`), active surface + texture, card border/shadow, sample `DM Sans` + pixel heading, and scanline preview. Reflects active skin, mode, palette, sky, and 10s previews live.
- **Accessible ARIA `tablist`** (`World Skin`, `Accent & Sky`, `Display FX`) with `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `role="tabpanel"`, `aria-labelledby`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation.
  - **Tab 1 (`skin`):** 5 skin cards with miniature swatch strip, mode badge (`Light / Dark`, `Dark only`, `LCD`), owned/active indicator, `Preview (10s)` + `Unlock <cost>★` (disabled when `coins < cost`) on locked skins, and `Equip` on owned skins. Shows live coin balance (`★ <coins> COINS`).
  - **Tab 2 (`accent`):**
    - On `mixable` skins (`classic`, `blueprint`): named 12-palette grid using live mode colors (`PALETTES[id][effectiveMode]`), `AA ✓` badge, inline `Unlock 50★` for locked palettes.
    - On `crt`: Phosphor Green vs Phosphor Amber selector.
    - On `synthwave`: Curated palette selector (`synthwave`, `cyberpunk`, plus `aurora`/`neon` with inline unlock if unowned).
    - On `dmg`: Informational card explaining authentic 4-tone olive LCD is locked by the skin.
    - Below palettes: 7-sky buttons (icon + label, `aria-pressed`) + **Auto-Sync Local Clock** toggle (`aria-pressed`).
  - **Tab 3 (`fx`):**
    - **CRT Scanlines** 4-option segmented radio group (`Auto` / `Off` / `Subtle` / `Retro`), showing active resolved state and a clear notice when `reducedMotion` forces scanlines off.
    - **Surface Texture** toggle (`On` / `Off`).
    - **UI Sound Effects** toggle (`On` / `Off`).
    - **Ambient Music** toggle (synced with Nav `♪` via lifted `musicOn` state in `App.jsx`).
    - **Recruiter Clean Mode** toggle (`On` / `Off`).
- **Footer:** `RESET CLASSIC` button + `CLOSE` button (`data-modal-initial`).

- [ ] **Step 2: Implement `src/components/SkinPreviewBar.jsx` and wire into `src/App.jsx`, `src/components/Nav.jsx`, and `src/index.css`**

- `SkinPreviewBar.jsx`: Renders fixed `role="status"` Win98 bar when `preview` is active with remaining seconds, `UNLOCK <cost>★` button (calls `purchaseSkin`), and `REVERT` button (`cancelPreview`).
- `App.jsx`: Lift `musicOn` state (or share cleanly with `Nav` & `DisplayProperties`), lazy-load `DisplayProperties`, mount inside `<ErrorBoundary variant="modal"><Suspense fallback={null}>`, mount `<SkinPreviewBar />`, and wire `Escape` / `closeAllModals`.
- `src/index.css`: Style `.dp-dialog`, `.dp-crt-monitor`, `.dp-tabs`, `.dp-skin-grid`, `.dp-palette-grid`, `.dp-sky-grid`, `.dp-fx-row`, `.skin-preview-bar`, ensuring zero overflow at `375px` mobile width and `>= 4.5:1` contrast across all 5 skins.

- [ ] **Step 3: Build and verify lazy chunk splitting**

Run: `npm run build && node -e "const fs=require('fs'); const files=fs.readdirSync('dist/assets'); const dp=files.find(f=>f.includes('DisplayProperties')); if(!dp) throw new Error('DisplayProperties not lazy-split'); console.log('Lazy chunk:', dp)"`
Expected: `Lazy chunk: DisplayProperties-...js` and clean build.

- [ ] **Step 4: Commit**

```bash
git add src/components/DisplayProperties.jsx src/components/SkinPreviewBar.jsx src/App.jsx src/components/Nav.jsx src/index.css
git commit -m "Add lazy-loaded Win98 Display Properties studio and 10s skin preview bar"
```

---

### Task 7: CoinShop World Skins & Arcade / Cursor Token Wiring

**Files:**
- Modify: `src/components/CoinShop.jsx`
- Modify: `src/components/Cursor.jsx`
- Modify: `src/components/SnakeGame.jsx`
- Modify: `src/components/BreakoutGame.jsx`
- Modify: `src/components/SpaceInvaders.jsx`
- Modify: `src/components/Game2048.jsx`
- Modify: `src/components/CodeTyper.jsx`
- Modify: `src/components/RpgGame.jsx`
- Modify: `src/components/QuizGame.jsx`
- Modify: `src/components/ErrorBoundary.jsx`

**Interfaces:**
- Consumes: `useTheme()`, `useCanvasTheme()` from `src/theme/ThemeContext.jsx`; `SKINS`, `LOCKED_SKIN_IDS`, `PALETTES`, `LOCKED_PALETTE_IDS`, `UPGRADES`, `TILE_2048_RAMPS`, `BREAKOUT_BRICKS` from `src/theme/registry.js`.

- [ ] **Step 1: Upgrade `src/components/CoinShop.jsx`**

- Read `LOCKED_SKIN_IDS`, `LOCKED_PALETTE_IDS`, and `UPGRADES` from `registry.js` (remove `paletteColors.js` import).
- Add **WORLD SKINS** section (`CRT Phosphor 50★`, `Game Boy DMG 75★`, `Synthwave '86 75★`) using `purchaseSkin()` / `setSkin()` from `useTheme()`, showing live swatch strips, `BUY <cost>★`, or `EQUIP` / `✓ ACTIVE` when owned.
- Update **PALETTES** swatches to reflect `resolved.effectiveMode` live and use `purchasePalette()` from `useTheme()`.

- [ ] **Step 2: Wire `useCanvasTheme()` & semantic tokens into `Cursor.jsx`, all 7 arcade modals, and `ErrorBoundary.jsx`**

- `Cursor.jsx`: Consume `useCanvasTheme()`; disable custom trails/sparkles when `cleanMode || reducedMotion`; pull rainbow/skin sparkle colors from `colorsRef.current.sparkles`.
- `SnakeGame.jsx`: Remove `MutationObserver` & `getComputedStyle`; consume `useCanvasTheme()` for canvas background, grid dots, snake head (`c1`), snake body (`snakeBody`), and pulsing food (`snakeFood`); add `.arcade-surface` class.
- `BreakoutGame.jsx`: Consume `useCanvasTheme()` + `BREAKOUT_BRICKS[skinId] ?? BREAKOUT_BRICKS.default` for canvas bg, paddle, ball, and WCAG-verified brick `bg`/`fg`; add `.arcade-surface`.
- `SpaceInvaders.jsx`: Consume `useCanvasTheme()` for canvas bg, ship, lasers, invaders, and bombs; add `.arcade-surface`.
- `Game2048.jsx`: Read `TILE_2048_RAMPS[skinId] ?? TILE_2048_RAMPS.classic` from `registry.js`; add `.arcade-surface`.
- `CodeTyper.jsx`, `RpgGame.jsx`, `QuizGame.jsx`: Replace inline `#4ade80`, `#f87171`, `#f97316` with `var(--status-ok)`, `var(--status-err)`, `var(--status-warn)`; add `.arcade-surface`.
- `ErrorBoundary.jsx`: Ensure root fatal fallback uses inline CSS variable fallbacks (`var(--bg, #111010)`, `var(--ink, #f5f0e8)`, `var(--c1, #22d3ee)`) so errors stay legible even if CSS fails.

- [ ] **Step 3: Verify zero remaining `MutationObserver` theme hacks in `src/` and run build**

Run: `node -e "const fs=require('fs'); for (const f of ['src/components/SnakeGame.jsx','src/components/PixelSprite.jsx','src/components/FooterLandscape.jsx']) { if(fs.readFileSync(f,'utf8').includes('MutationObserver')) process.exit(1) } console.log('zero theme MutationObservers')" && npm run build`
Expected: `zero theme MutationObservers` and `vite build` succeeds cleanly.

- [ ] **Step 4: Commit**

```bash
git add src/components/CoinShop.jsx src/components/Cursor.jsx src/components/SnakeGame.jsx src/components/BreakoutGame.jsx src/components/SpaceInvaders.jsx src/components/Game2048.jsx src/components/CodeTyper.jsx src/components/RpgGame.jsx src/components/QuizGame.jsx src/components/ErrorBoundary.jsx
git commit -m "Add CoinShop world skins and wire semantic canvas tokens across arcade games"
```

---

## Phase 3: Paired Web Audio & Tier-2 Puppeteer Verification

### Task 8: Skin- & Sky-Paired Procedural Web Audio (`src/utils/sound.js`)

**Files:**
- Modify: `src/utils/sound.js`
- Modify: `src/theme/ThemeContext.jsx` (connect `setAudioProfile`)
- Modify: `src/components/CoinShop.jsx` & `src/components/DisplayProperties.jsx` (play `playUnlockChime()` on skin unlock)
- Create: `scripts/test-sound-profiles.mjs`

**Interfaces:**
- Consumes: `AUDIO_PROFILES`, `SKY_MAP` from `src/theme/registry.js`.
- Produces in `src/utils/sound.js`:
  - `setAudioProfile({ skin, skyId, sfxEnabled })` — updates timbre/key/tempo/SFX-mute state without ever auto-starting ambient playback or creating an `AudioContext` before a user gesture.
  - `getAudioProfile()` — pure getter for tests.
  - `playUnlockChime()` — skin-aware unlock chime (iconic 2-tone Game Boy pulse chime on `dmg`, lush synth chord on `synthwave`, classic arpeggio on others).
  - Existing exports (`playClick`, `playCoin`, `playSuccess`, `playGameOver`, `playEat`, `playBlip`, `startAmbient`, `stopAmbient`) preserved, gated by `sfxEnabled` (for UI SFX), capped at `<= 0.04` ambient gain through a `BiquadFilterNode` lowpass.

- [ ] **Step 1: Write failing unit tests in `scripts/test-sound-profiles.mjs`**

```js
import assert from 'node:assert/strict'
import { SKIN_IDS, SKY_IDS } from '../src/theme/registry.js'
import { setAudioProfile, getAudioProfile, playClick, isAmbientPlaying } from '../src/utils/sound.js'

// 1. Every skin × sky resolves valid timbre, bpm, and scale without instantiating AudioContext
for (const skin of SKIN_IDS) {
  for (const skyId of SKY_IDS) {
    setAudioProfile({ skin, skyId, sfxEnabled: true })
    const p = getAudioProfile()
    assert.equal(p.skin, skin)
    assert.equal(p.skyId, skyId)
    assert.ok(p.bpm === 96 || p.bpm === 72)
    assert.ok(Array.isArray(p.melody) && p.melody.length >= 6)
    assert.ok(p.ambientGain <= 0.04)
    assert.equal(isAmbientPlaying(), false, 'setAudioProfile must never autoplay ambient')
  }
}

// 2. Day skies use bright major 96 BPM; night/storm skies use cozy minor 72 BPM
setAudioProfile({ skin: 'classic', skyId: 'day', sfxEnabled: true })
assert.equal(getAudioProfile().bpm, 96)
setAudioProfile({ skin: 'classic', skyId: 'storm', sfxEnabled: true })
assert.equal(getAudioProfile().bpm, 72)

// 3. sfxEnabled: false makes UI SFX a safe no-op even without window.AudioContext
setAudioProfile({ skin: 'dmg', skyId: 'night', sfxEnabled: false })
assert.doesNotThrow(() => playClick())

console.log('test-sound-profiles: ALL PASS')
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/test-sound-profiles.mjs`
Expected: FAIL (`setAudioProfile` is not exported from `src/utils/sound.js`).

- [ ] **Step 3: Implement paired Web Audio profiles in `src/utils/sound.js` and wire into `ThemeContext`, `CoinShop`, and `DisplayProperties`**

- Implement `setAudioProfile`, `getAudioProfile`, `isAmbientPlaying`, `playUnlockChime`, 5 skin timbre generators (including cached `PeriodicWave` 25% pulse wave for `dmg`, detuned dual-sawtooth + lowpass for `synthwave`, soft sine/triangle lowpass for `blueprint`, punchy lowpass square for `crt`, triangle/square for `classic`), sky-modulated major (96 BPM) / minor (72 BPM) schedules, master lowpass filter, and `<= 0.04` ambient gain cap.
- Call `setAudioProfile({ skin: resolved.activeSkinId, skyId: resolved.skyId, sfxEnabled: resolved.effectiveSfx })` inside a `useEffect` in `ThemeContext.jsx`.
- Call `playUnlockChime()` after `purchaseSkin()` succeeds in `CoinShop.jsx` and `DisplayProperties.jsx`.

- [ ] **Step 4: Run unit tests and build**

Run: `node scripts/test-sound-profiles.mjs && npm run build`
Expected: `test-sound-profiles: ALL PASS` and `vite build` succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/utils/sound.js src/theme/ThemeContext.jsx src/components/CoinShop.jsx src/components/DisplayProperties.jsx scripts/test-sound-profiles.mjs
git commit -m "Add skin- and sky-paired procedural Web Audio profiles"
```

---

### Task 9: Tier-2 Live-DOM Puppeteer Verification Suite & Final Polish

**Files:**
- Create: `scripts/verify-contrast-dom.mjs`
- Modify (only if Puppeteer catches any real contrast/layout/a11y defect): affected files, committed cleanly before re-running.

**Interfaces:**
- Spawns `vite preview --host 127.0.0.1 --port 4179 --strictPort` on built `dist/` and runs headless Chromium via existing `puppeteer` devDependency.

- [ ] **Step 1: Implement `scripts/verify-contrast-dom.mjs`**

Verify all end-to-end live-DOM contracts (exit non-zero on any failure):
1. **Zero console errors, page errors, and CSP violations** across all checks.
2. **All 5 skins × representative modes & skies** (`classic` light/day, `classic` dark/storm, `blueprint` light/afternoon, `blueprint` dark/dawn, `crt` dark/day + night, `dmg` light/storm + day, `synthwave` dark/day + sunset):
   - Zero horizontal overflow (`scrollWidth <= innerWidth`) at desktop (`1280×800`) and mobile (`375×812`).
   - Real computed WCAG contrast ≥ 4.5:1 on Hero text/outline buttons, `.avail-label`, nav items, section body/muted text, `.w98-dialog` body & buttons, `.island-card` over FooterLandscape, and `.sky-slider-track`.
   - `FooterLandscape` renders 7 distinct sky gradients and storm rain without errors; `PixelSprite` updates tint on light↔dark toggle.
3. **Reload Zero-FOUC:** With `sessionStorage['booted'] = 'true'` and `theme-v2` set to dark `crt` (owned), intercept `DOMContentLoaded` before React mounts (or inspect initial `<html>` attributes on `domcontentloaded`) and assert `data-skin="crt"`, `data-theme="dark"`, `data-fx-scanlines="subtle"` are already stamped.
4. **Display Properties Studio + 10s Preview + LIFO Modal Stacking:**
   - Open `Terminal` → open `DisplayProperties` via `🎨` → verify `Escape` closes `DisplayProperties` first (leaving `Terminal` open), then second `Escape` closes `Terminal`.
   - Switch ARIA tabs with `ArrowRight`, start 10s preview of locked `dmg`, assert `data-skin="dmg"` + `.skin-preview-bar` visible + `localStorage['theme-v2']` NOT mutated to `dmg`, click `REVERT` and assert `data-skin="classic"`.
   - Grant coins in storage, unlock `crt` inside Display Properties or CoinShop, verify immediate equip & persistence across reload.
5. **Terminal Theme CLI:** Run `theme blueprint`, `sky storm`, `crt retro`, `constructor` (verify error, no crash), and assert DOM updates accordingly.
6. **Clean Mode (`?clean=1`) Round-Trip:** With owned `dmg` saved in `theme-v2`, navigate to `/?clean=1`, assert BootSequence skipped, `data-mode="clean"`, `data-skin="classic"`, `.coin-display`/`.game-launcher-stack`/`.hire-xp-bar` hidden, `theme-v2` untouched; click `EXIT CLEAN`, assert URL no longer has `clean=1` and `data-skin="dmg"` is restored.
7. **`prefers-reduced-motion: reduce`:** Emulate `prefers-reduced-motion: reduce` on `crt` + `storm` sky → assert `data-fx-scanlines="off"`, `.fx-crt-overlay` hidden, and toggling theme skips `.theme-flash`.
8. **`@media print`:** Emulate `mediaType: 'print'` on `dmg` and `synthwave` → assert `body` background is `rgb(255, 255, 255)`, ink is `rgb(0, 0, 0)`, `.w98-chrome` and `.fx-crt-overlay` are `display: none`.

- [ ] **Step 2: Run full verification suite**

Run: `npm run build && node scripts/test-theme-core.mjs && node scripts/test-theme-resolver.mjs && node scripts/test-css-contracts.mjs && node scripts/test-terminal-commands.mjs && node scripts/test-sound-profiles.mjs && npm run verify:dom`
Expected: Every unit script prints `ALL PASS`, `verify:contrast` prints 0 failures across ~195 states, `vite build` succeeds, and `verify:dom` prints `ALL PASS` with 0 errors.

- [ ] **Step 3: Capture & inspect visual screenshots of all 5 skins (desktop + mobile) and fix any visual issues**

Save key verification screenshots to the conversation scratch/artifacts folder (never committing temporary PNGs) and visually inspect `classic`, `blueprint`, `crt`, `dmg`, `synthwave`, Display Properties modal, and `?clean=1` mode. If any spacing, contrast, or polish defect appears, fix it and re-run Step 2.

- [ ] **Step 4: Commit**

```bash
git add scripts/verify-contrast-dom.mjs
git commit -m "Add Tier-2 Puppeteer live-DOM verification suite for themes, skins, and a11y"
```
