// Pure theme migration, validation, effective resolution, preview transitions, and canvas color lookup.
// Zero browser globals — runs identically in Node ESM tests and Vite/React.
import {
  SKINS, FREE_SKIN_IDS,
  PALETTES, MIXABLE_PALETTE_IDS, FREE_PALETTE_IDS,
  SKY_MAP, SKY_IDS, skyIdFromTime,
  CANVAS_THEMES,
} from './registry.js'

export const DEFAULT_PERSISTED_THEME = {
  v: 2,
  skin: 'classic',
  mode: 'dark',
  paletteLight: 'seafoam',
  paletteDark: 'ocean',
  crtPhosphor: 'phosphor-green',
  synthPalette: 'synthwave',
  skyId: 'night',
  skyAuto: true,
  lastLightSky: 'day',
  lastDarkSky: 'night',
  fx: {
    scanlines: 'auto',
    texture: true,
    sfx: true,
  },
}

const SCANLINE_PREFS = ['auto', 'off', 'subtle', 'retro']

function sanitizePersisted(raw, fallbackSkyId) {
  const skyFallbackDark = Boolean(SKY_MAP[fallbackSkyId]?.dark)
  const out = {
    ...DEFAULT_PERSISTED_THEME,
    skyId: fallbackSkyId,
    mode: skyFallbackDark ? 'dark' : 'light',
    fx: { ...DEFAULT_PERSISTED_THEME.fx },
  }
  if (!raw || typeof raw !== 'object') return out

  if (typeof raw.skin === 'string' && Object.hasOwn(SKINS, raw.skin)) {
    out.skin = raw.skin
  }
  if (raw.mode === 'light' || raw.mode === 'dark') {
    out.mode = raw.mode
  }
  if (typeof raw.paletteLight === 'string' && MIXABLE_PALETTE_IDS.includes(raw.paletteLight)) {
    out.paletteLight = raw.paletteLight
  }
  if (typeof raw.paletteDark === 'string' && MIXABLE_PALETTE_IDS.includes(raw.paletteDark)) {
    out.paletteDark = raw.paletteDark
  }
  if (raw.crtPhosphor === 'phosphor-green' || raw.crtPhosphor === 'phosphor-amber') {
    out.crtPhosphor = raw.crtPhosphor
  }
  if (typeof raw.synthPalette === 'string' && SKINS.synthwave.allowedPalettes.includes(raw.synthPalette)) {
    out.synthPalette = raw.synthPalette
  }
  if (typeof raw.skyAuto === 'boolean') {
    out.skyAuto = raw.skyAuto
  }
  if (typeof raw.skyId === 'string' && SKY_IDS.includes(raw.skyId)) {
    out.skyId = raw.skyId
  }
  if (typeof raw.lastLightSky === 'string' && SKY_IDS.includes(raw.lastLightSky) && !SKY_MAP[raw.lastLightSky].dark) {
    out.lastLightSky = raw.lastLightSky
  }
  if (typeof raw.lastDarkSky === 'string' && SKY_IDS.includes(raw.lastDarkSky) && SKY_MAP[raw.lastDarkSky].dark) {
    out.lastDarkSky = raw.lastDarkSky
  }
  if (raw.fx && typeof raw.fx === 'object') {
    if (SCANLINE_PREFS.includes(raw.fx.scanlines)) out.fx.scanlines = raw.fx.scanlines
    if (typeof raw.fx.texture === 'boolean') out.fx.texture = raw.fx.texture
    if (typeof raw.fx.sfx === 'boolean') out.fx.sfx = raw.fx.sfx
  }

  if (out.skyAuto) {
    out.skyId = fallbackSkyId
    out.mode = skyFallbackDark ? 'dark' : 'light'
  }
  return out
}

export function loadInitialThemeState({ readLocal, readSession, search = '', now = new Date() }) {
  const timedSky = skyIdFromTime(now)
  const cleanFromUrl = /(?:^|[?&])clean=1(?:&|$)/.test(search || '')
  const cleanMode = cleanFromUrl || readSession?.('clean-mode') === '1'

  const rawV2 = readLocal?.('theme-v2', null)
  if (rawV2) {
    try {
      const parsed = JSON.parse(rawV2)
      if (parsed && typeof parsed === 'object') {
        return { persisted: sanitizePersisted(parsed, timedSky), cleanMode, cleanFromUrl }
      }
    } catch {
      // Fall through to legacy/defaults on malformed JSON
    }
  }

  const legTheme = readLocal?.('theme', null)
  const legLight = readLocal?.('palette-light', null)
  const legDark = readLocal?.('palette-dark', null)

  const seeded = {
    ...DEFAULT_PERSISTED_THEME,
    skyId: timedSky,
    mode: SKY_MAP[timedSky].dark ? 'dark' : 'light',
    fx: { ...DEFAULT_PERSISTED_THEME.fx },
  }
  if (typeof legLight === 'string' && MIXABLE_PALETTE_IDS.includes(legLight)) {
    seeded.paletteLight = legLight
  }
  if (typeof legDark === 'string' && MIXABLE_PALETTE_IDS.includes(legDark)) {
    seeded.paletteDark = legDark
  }
  if (legTheme === 'light' || legTheme === 'dark') {
    seeded.mode = legTheme
    seeded.skyAuto = false
    seeded.skyId = legTheme === 'dark' ? 'night' : 'day'
  } else {
    seeded.skyAuto = true
  }

  return { persisted: seeded, cleanMode, cleanFromUrl }
}

export function resolveEffectiveTheme(
  persisted,
  { unlockedSkins = [], unlockedPalettes = [], previewSkin = null, cleanMode = false, reducedMotion = false } = {},
) {
  const fx = persisted?.fx && typeof persisted.fx === 'object' ? persisted.fx : DEFAULT_PERSISTED_THEME.fx
  const skinSet = new Set([...FREE_SKIN_IDS, ...unlockedSkins])
  const palSet = new Set([...FREE_PALETTE_IDS, ...unlockedPalettes])

  let candidate = previewSkin && Object.hasOwn(SKINS, previewSkin)
    ? previewSkin
    : (Object.hasOwn(SKINS, persisted?.skin) ? persisted.skin : 'classic')

  // Never allow tampered unowned skin unless it is an explicit live preview
  if (!previewSkin && !skinSet.has(candidate)) {
    candidate = 'classic'
  }
  // Clean Mode clamps stylized skins to classic while allowing blueprint
  if (cleanMode && !FREE_SKIN_IDS.includes(candidate)) {
    candidate = 'classic'
  }

  const skinSpec = SKINS[candidate]
  const effectiveMode = skinSpec.modes.includes(persisted?.mode)
    ? persisted.mode
    : skinSpec.modes[0]

  let effectivePalette = 'seafoam'
  if (skinSpec.palettePolicy === 'mixable') {
    const wanted = effectiveMode === 'dark' ? persisted.paletteDark : persisted.paletteLight
    const fallback = effectiveMode === 'dark' ? 'ocean' : 'seafoam'
    effectivePalette = palSet.has(wanted) && MIXABLE_PALETTE_IDS.includes(wanted) ? wanted : fallback
  } else if (candidate === 'crt') {
    effectivePalette = persisted.crtPhosphor === 'phosphor-amber' ? 'phosphor-amber' : 'phosphor-green'
  } else if (candidate === 'dmg') {
    effectivePalette = 'dmg-lcd'
  } else if (candidate === 'synthwave') {
    const wanted = persisted.synthPalette
    // Unlocking (or previewing) the synthwave skin grants its default synthwave palette while active
    const allowed = wanted === 'synthwave' || wanted === 'cyberpunk' || (skinSpec.allowedPalettes.includes(wanted) && palSet.has(wanted))
    effectivePalette = allowed ? wanted : 'synthwave'
  }

  const scanPref = SCANLINE_PREFS.includes(fx.scanlines) ? fx.scanlines : 'auto'
  const effectiveScanlines = (reducedMotion || cleanMode)
    ? 'off'
    : (scanPref === 'auto' ? (skinSpec.defaultScanlines ?? 'off') : scanPref)

  const skyId = SKY_IDS.includes(persisted?.skyId) ? persisted.skyId : 'night'

  return {
    activeSkinId: candidate,
    effectiveMode,
    effectivePalette,
    skyId,
    effectiveScanlines,
    effectiveTexture: Boolean(fx.texture),
    effectiveSfx: fx.sfx !== false,
    isDark: effectiveMode === 'dark',
    isSingleModeSkin: skinSpec.modes.length === 1,
    canMixPalettes: skinSpec.palettePolicy === 'mixable',
  }
}

export function transitionPreview(currentPreview, action) {
  if (!action || typeof action !== 'object') return currentPreview
  switch (action.type) {
    case 'start':
      if (!Object.hasOwn(SKINS, action.skin)) return currentPreview
      return { skin: action.skin, token: action.token }
    case 'expire':
      if (!currentPreview || currentPreview.token !== action.token) return currentPreview
      return null
    case 'cancel':
    case 'clean':
      return null
    case 'unlock':
      if (!currentPreview || currentPreview.skin !== action.skin) return currentPreview
      return null
    default:
      return currentPreview
  }
}

export function computeCanvasTheme(resolved) {
  const skinSpec = SKINS[resolved.activeSkinId] ?? SKINS.classic
  const mode = resolved.effectiveMode === 'dark' ? 'dark' : 'light'
  const surface = skinSpec.surfaces[mode] ?? skinSpec.surfaces[skinSpec.modes[0]]
  const varOverride = skinSpec.paletteSurfaceOverrides?.[resolved.effectivePalette]
  const pal = PALETTES[resolved.effectivePalette] ?? PALETTES.seafoam
  const accent = pal[mode] ?? pal.dark
  const sky = SKY_MAP[resolved.skyId] ?? SKY_MAP.night
  const canvasKey = resolved.activeSkinId === 'crt' && resolved.effectivePalette === 'phosphor-amber'
    ? 'crt-amber'
    : resolved.activeSkinId
  const ct = CANVAS_THEMES[canvasKey] ?? CANVAS_THEMES.classic

  return {
    bg: varOverride?.bg ?? surface.bg,
    cardBg: varOverride?.cardBg ?? surface.cardBg,
    ink: varOverride?.ink ?? surface.ink,
    muted: varOverride?.muted ?? surface.muted,
    c1: accent.c1,
    c2: accent.c2,
    onC1: accent.onC1,
    onC2: accent.onC2,
    ok: surface.statusOk,
    err: surface.statusErr,
    warn: surface.statusWarn,
    gold: surface.statusGold,
    stars: ct.stars,
    shooter: ct.shooter,
    rain: ct.rain,
    lightning: ct.lightning,
    lightningFlash: ct.lightningFlash,
    firefly: ct.firefly,
    sparkles: ct.sparkles,
    snakeBody: ct.snakeBody,
    snakeFood: ct.snakeFood,
    invaderBug: ct.invaderBug,
    skyWeather: sky.footerWeather,
  }
}
