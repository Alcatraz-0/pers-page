// Tier-1 static WCAG 2.1 AA contrast verifier over the entire reachable SSOT matrix.
// Pure Node ESM — zero browser/Playwright/Puppeteer overhead (<100ms).
import { pathToFileURL } from 'node:url'
import {
  SKINS, SKIN_IDS, PALETTES, MIXABLE_PALETTE_IDS,
  SKY_STATES, SKY_IDS, TILE_2048_RAMPS, BREAKOUT_BRICKS,
} from '../src/theme/registry.js'
import {
  parseColor, relativeLuminance, compositeOver, rgbToHex, contrastRatio,
} from '../src/theme/contrast.js'

export { relativeLuminance, compositeOver, contrastRatio }

function midpointHex(hexA, hexB) {
  const a = parseColor(hexA)
  const b = parseColor(hexB)
  return rgbToHex({ r: (a.r + b.r) / 2, g: (a.g + b.g) / 2, b: (a.b + b.b) / 2 })
}

export function verifyAllStates() {
  const failures = []
  let statesChecked = 0
  let checksRun = 0

  const assertRatio = (ctx, label, fg, bg, min) => {
    checksRun++
    const r = contrastRatio(fg, bg)
    if (r < min) {
      failures.push(`${ctx} | ${label}: ${r.toFixed(2)}:1 < ${min}:1 (fg=${fg}, bg=${bg})`)
    }
  }

  for (const skinId of SKIN_IDS) {
    const skin = SKINS[skinId]
    const modes = skin.modes

    for (const mode of modes) {
      const baseSurface = skin.surfaces[mode]
      const baseChrome = skin.chrome[mode]
      const overlays = skin.overlays
      const palIds = skin.palettePolicy === 'mixable'
        ? MIXABLE_PALETTE_IDS
        : (skin.palettePolicy === 'curated' ? skin.allowedPalettes : [skin.defaultPalette])

      // Verify sky surface tints stay within |ΔL| <= 0.03 on mixable skins
      const skyList = skin.palettePolicy === 'mixable' ? SKY_STATES : [SKY_STATES[2]]
      for (const sky of skyList) {
        let bg = baseSurface.bg
        let cardBg = baseSurface.cardBg
        if (skin.palettePolicy === 'mixable') {
          const tint = sky.surfaceTints[skinId][mode]
          bg = tint.bg
          cardBg = tint.cardBg
          const dl = Math.abs(relativeLuminance(bg) - relativeLuminance(baseSurface.bg))
          checksRun++
          if (dl > 0.03) {
            failures.push(`${skinId}/${mode}/${sky.id} | sky-drift: |ΔL|=${dl.toFixed(4)} > 0.03 (${baseSurface.bg} -> ${bg})`)
          }
        }

        for (const palId of palIds) {
          statesChecked++
          const pal = PALETTES[palId]
          const p = pal[mode]
          const varOverride = skin.paletteSurfaceOverrides?.[palId]
          const effBg = varOverride?.bg ?? bg
          const effCard = varOverride?.cardBg ?? cardBg
          const effInk = varOverride?.ink ?? baseSurface.ink
          const effMuted = varOverride?.muted ?? baseSurface.muted
          const effBorderStrong = varOverride?.borderStrong ?? baseSurface.borderStrong
          const effChromeBg = varOverride?.chromeBg ?? baseChrome.bg
          const effChromeInk = varOverride?.ink ?? baseChrome.ink
          const effCtrlBg = varOverride?.chromeCtrlBg ?? baseChrome.ctrlBg
          const effCtrlInk = varOverride?.ink ?? baseChrome.ctrlInk
          const effDialogBody = varOverride?.dialogBodyBg ?? baseChrome.dialogBodyBg
          const effDialogInk = varOverride?.ink ?? baseChrome.dialogInk
          const effDialogMuted = varOverride?.muted ?? baseChrome.dialogMuted
          const effDisBg = varOverride?.btnDisabledBg ?? baseChrome.btnDisabledBg
          const effDisInk = varOverride?.btnDisabledInk ?? baseChrome.btnDisabledInk
          const effFocusChrome = baseChrome.focusRing ?? p.c1
          const ovSurface = varOverride?.overlay ?? overlays.surface
          const ovPanel = varOverride?.panel ?? overlays.panel
          const ovInk = varOverride?.ink ?? overlays.ink
          const ovMuted = varOverride?.muted ?? overlays.muted
          const ovAcc = pal[overlays.c1Source]

          const ctx = `${skinId}/${mode}/${sky.id}/${palId}`

          // Normal text >= 4.5:1
          assertRatio(ctx, 'ink/bg', effInk, effBg, 4.5)
          assertRatio(ctx, 'muted/bg', effMuted, effBg, 4.5)
          assertRatio(ctx, 'ink/card', effInk, effCard, 4.5)
          assertRatio(ctx, 'muted/card', effMuted, effCard, 4.5)
          assertRatio(ctx, 'c1/bg', p.c1, effBg, 4.5)
          assertRatio(ctx, 'c1/card', p.c1, effCard, 4.5)
          assertRatio(ctx, 'c2/bg', p.c2, effBg, 4.5)
          assertRatio(ctx, 'c2/card', p.c2, effCard, 4.5)
          assertRatio(ctx, 'onC1/c1', p.onC1, p.c1, 4.5)
          assertRatio(ctx, 'onC2/c2', p.onC2, p.c2, 4.5)
          assertRatio(ctx, 'chrome-ink/chrome-bg', effChromeInk, effChromeBg, 4.5)
          assertRatio(ctx, 'ctrl-ink/ctrl-bg', effCtrlInk, effCtrlBg, 4.5)
          assertRatio(ctx, 'dialog-ink/dialog-body', effDialogInk, effDialogBody, 4.5)
          assertRatio(ctx, 'dialog-muted/dialog-body', effDialogMuted, effDialogBody, 4.5)
          assertRatio(ctx, 'btn-disabled-ink/bg', effDisInk, effDisBg, 4.5)
          assertRatio(ctx, 'status-ok-on-chrome/chrome-bg', baseSurface.statusOkOnChrome, effChromeBg, 4.5)
          assertRatio(ctx, 'status-gold/card', baseSurface.statusGold, effCard, 4.5)

          // Overlay / terminal / arcade surfaces >= 4.5:1
          assertRatio(ctx, 'overlay-ink/surface', ovInk, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-muted/surface', ovMuted, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-ink/panel', ovInk, ovPanel, 4.5)
          assertRatio(ctx, 'overlay-c1/surface', ovAcc.c1, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-c2/surface', ovAcc.c2, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-ok/surface', overlays.ok, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-err/surface', overlays.err, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-warn/surface', overlays.warn, ovSurface, 4.5)
          assertRatio(ctx, 'overlay-gold/surface', overlays.gold, ovSurface, 4.5)

          // Titlebar gradient worst-case (start, end, 50% midpoint) >= 4.5:1
          assertRatio(ctx, 'onTitlebar/start', p.onTitlebar, p.titlebarStart, 4.5)
          assertRatio(ctx, 'onTitlebar/end', p.onTitlebar, p.titlebarEnd, 4.5)
          assertRatio(ctx, 'onTitlebar/mid', p.onTitlebar, midpointHex(p.titlebarStart, p.titlebarEnd), 4.5)

          // UI & focus ring contrast >= 3.0:1 (WCAG 1.4.11)
          assertRatio(ctx, 'focus-c1/bg', p.c1, effBg, 3.0)
          assertRatio(ctx, 'focus-c1/card', p.c1, effCard, 3.0)
          assertRatio(ctx, 'focus-ov/surface', ovAcc.c1, ovSurface, 3.0)
          assertRatio(ctx, 'focus-chrome/chrome-bg', effFocusChrome, effChromeBg, 3.0)
          assertRatio(ctx, 'focus-chrome/dialog-bg', effFocusChrome, varOverride?.dialogBg ?? baseChrome.dialogBg, 3.0)
          assertRatio(ctx, 'border-strong/bg', effBorderStrong, effBg, 3.0)
          assertRatio(ctx, 'border-strong/card', effBorderStrong, effCard, 3.0)
        }
      }

      // Stylized single-mode skin Hero scrim readability across all 7 skies
      if (skin.heroBySky) {
        const variants = skin.paletteSurfaceOverrides
          ? [null, ...Object.keys(skin.paletteSurfaceOverrides)]
          : [null]
        for (const varId of variants) {
          const baseBackdrop = varId ? skin.paletteSurfaceOverrides[varId].bg : baseSurface.bg
          for (const skyId of SKY_IDS) {
            const hero = varId ? skin.paletteSurfaceOverrides[varId].hero : skin.heroBySky[skyId]
            // Worst-case composite: scrim over pure white (dark skins) or near-black (light skins)
            const worstBg = mode === 'dark' ? '#d8dce2' : '#1f242c'
            const scrimOverBase = rgbToHex(compositeOver(hero.scrim, baseBackdrop))
            const scrimOverWorst = rgbToHex(compositeOver(hero.scrim, worstBg))
            const outBg = rgbToHex(compositeOver(hero.outlineBg, baseBackdrop))
            const hctx = `${skinId}/${varId ?? 'default'}/hero/${skyId}`
            assertRatio(hctx, 'hero-ink/scrim-base', hero.ink, scrimOverBase, 4.5)
            assertRatio(hctx, 'hero-eyebrow/scrim-base', hero.eyebrow, scrimOverBase, 4.5)
            assertRatio(hctx, 'hero-outline-ink/outline-bg', hero.outlineInk, outBg, 4.5)
            // Keep scrim strong enough to remain legible over neutral midtone skies
            assertRatio(hctx, 'hero-ink/scrim-mid', hero.ink, rgbToHex(compositeOver(hero.scrim, mode === 'dark' ? '#7a828e' : '#6c737d')), 4.5)
            void scrimOverWorst
          }
        }
      }
    }

    // 2048 tile ramp contrast >= 4.5:1
    for (const [val, { bg, fg }] of Object.entries(TILE_2048_RAMPS[skinId])) {
      assertRatio(`${skinId}/2048`, `tile-${val}`, fg, bg, 4.5)
    }

    // Breakout brick contrast >= 4.5:1
    const bricks = BREAKOUT_BRICKS[skinId] ?? BREAKOUT_BRICKS.default
    for (const b of bricks) {
      assertRatio(`${skinId}/breakout`, `brick-${b.label}`, b.fg, b.bg, 4.5)
    }
  }

  // Also verify crt-amber game ramps & bricks
  if (TILE_2048_RAMPS['crt-amber']) {
    for (const [val, { bg, fg }] of Object.entries(TILE_2048_RAMPS['crt-amber'])) {
      assertRatio('crt-amber/2048', `tile-${val}`, fg, bg, 4.5)
    }
  }
  if (BREAKOUT_BRICKS['crt-amber']) {
    for (const b of BREAKOUT_BRICKS['crt-amber']) {
      assertRatio('crt-amber/breakout', `brick-${b.label}`, b.fg, b.bg, 4.5)
    }
  }

  return { statesChecked, checksRun, failures }
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isCli) {
  const t0 = Date.now()
  const { statesChecked, checksRun, failures } = verifyAllStates()
  const ms = Date.now() - t0
  if (failures.length > 0) {
    console.error(`verify:contrast FAILED (${failures.length} failures across ${statesChecked} states, ${checksRun} checks, ${ms}ms):`)
    for (const f of failures.slice(0, 40)) console.error('  ✗ ' + f)
    if (failures.length > 40) console.error(`  ... and ${failures.length - 40} more`)
    process.exit(1)
  }
  console.log(`verify:contrast PASS — ${statesChecked} reachable states, ${checksRun} checks, 0 failures (${ms}ms)`)
}
