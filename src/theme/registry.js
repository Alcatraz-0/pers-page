// Single Source of Truth (SSOT) for the hybrid theme architecture:
//   skin × mode × sky × palette + fx
// Pure ESM — zero browser globals so both Vite/React and Node scripts import it directly.

export const SKIN_IDS = ['classic', 'blueprint', 'crt', 'dmg', 'synthwave']
export const FREE_SKIN_IDS = ['classic', 'blueprint']
export const LOCKED_SKIN_IDS = ['crt', 'dmg', 'synthwave']

export const MIXABLE_PALETTE_IDS = [
  'hacker', 'arcade', 'cartridge', 'cyberpunk', 'moody', 'ocean',
  'seafoam', 'synthwave', 'aurora', 'ember', 'neon', 'teal',
]
export const FREE_PALETTE_IDS = ['hacker', 'arcade', 'cartridge', 'cyberpunk', 'moody', 'ocean', 'seafoam']
export const LOCKED_PALETTE_IDS = ['synthwave', 'aurora', 'ember', 'neon', 'teal']

export const SKY_IDS = ['night', 'dawn', 'day', 'afternoon', 'sunset', 'evening', 'storm']

function makePalette(id, label, cost, lightC1, lightC2, darkC1, darkC2, opts = {}) {
  return {
    id,
    label,
    cost,
    mixable: opts.mixable ?? true,
    light: {
      c1: lightC1,
      onC1: opts.lightOnC1 ?? '#ffffff',
      c2: lightC2,
      onC2: opts.lightOnC2 ?? '#ffffff',
      titlebarStart: lightC1,
      titlebarEnd: lightC2,
      onTitlebar: opts.lightOnTitlebar ?? '#ffffff',
    },
    dark: {
      c1: darkC1,
      onC1: opts.darkOnC1 ?? '#0c0a08',
      c2: darkC2,
      onC2: opts.darkOnC2 ?? '#0c0a08',
      titlebarStart: darkC1,
      titlebarEnd: darkC2,
      onTitlebar: opts.darkOnTitlebar ?? '#0c0a08',
    },
  }
}

export const PALETTES = {
  // 7 free mixable palettes
  hacker:    makePalette('hacker',    'HACKER',    0,  '#1d4ed8', '#166534', '#60a5fa', '#4ade80'),
  arcade:    makePalette('arcade',    'ARCADE',    0,  '#1d4ed8', '#b91c1c', '#60a5fa', '#f87171'),
  cartridge: makePalette('cartridge', 'CARTRIDGE', 0,  '#166534', '#b91c1c', '#4ade80', '#f87171'),
  cyberpunk: makePalette('cyberpunk', 'CYBERPUNK', 0,  '#4338ca', '#1d4ed8', '#a5b4fc', '#60a5fa'),
  moody:     makePalette('moody',     'MOODY',     0,  '#b91c1c', '#4338ca', '#f87171', '#a5b4fc'),
  ocean:     makePalette('ocean',     'OCEAN',     0,  '#0369a1', '#1d4ed8', '#22d3ee', '#60a5fa'),
  seafoam:   makePalette('seafoam',   'SEAFOAM',   0,  '#0f766e', '#047857', '#2dd4bf', '#5eead4'),
  // 5 CoinShop mixable palettes (50★ each)
  synthwave: makePalette('synthwave', 'SYNTHWAVE', 50, '#be185d', '#6d28d9', '#f472b6', '#c084fc'),
  aurora:    makePalette('aurora',    'AURORA',    50, '#6d28d9', '#0369a1', '#c4b5fd', '#38bdf8'),
  ember:     makePalette('ember',     'EMBER',     50, '#9a3412', '#92400e', '#fb923c', '#fbbf24'),
  // Tightened neon.light.c1 from #c2410c -> #b03606 (~4.5% lightness drop) so it passes
  // >= 3.0:1 focus ring on authentic Win98 #c0c0c0 chrome and >= 4.5:1 on all sky-tinted light surfaces.
  neon:      makePalette('neon',      'NEON',      50, '#b03606', '#854d0e', '#fb923c', '#facc15'),
  teal:      makePalette('teal',      'TEAL',      50, '#0f766e', '#0369a1', '#2dd4bf', '#38bdf8'),
  // 3 skin-specific curated/locked palettes (not mixable on Classic/Blueprint)
  'phosphor-green': makePalette('phosphor-green', 'PHOSPHOR GREEN', 0, '#0d5e2b', '#14532d', '#4ade80', '#22c55e', {
    mixable: false, darkOnC1: '#041208', darkOnC2: '#041208', darkOnTitlebar: '#041208',
  }),
  'phosphor-amber': makePalette('phosphor-amber', 'PHOSPHOR AMBER', 0, '#854d0e', '#9a3412', '#fbbf24', '#f59e0b', {
    mixable: false, darkOnC1: '#140c03', darkOnC2: '#140c03', darkOnTitlebar: '#140c03',
  }),
  'dmg-lcd': makePalette('dmg-lcd', 'DMG-01 OLIVE', 0, '#1c3812', '#294a1c', '#1c3812', '#294a1c', {
    mixable: false,
    lightOnC1: '#d8e6b4', lightOnC2: '#d8e6b4', lightOnTitlebar: '#d8e6b4',
    darkOnC1: '#d8e6b4', darkOnC2: '#d8e6b4', darkOnTitlebar: '#d8e6b4',
  }),
}

const DARK_HERO = {
  ink: '#ffffff',
  eyebrow: '#ffffff',
  halo: '0 0 2px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.85), 0 0 14px rgba(0,0,0,0.55), 0 1px 2px rgba(0,0,0,0.90), 1px 1px 0 rgba(0,0,0,0.55), -1px -1px 0 rgba(0,0,0,0.55)',
  scrim: 'rgba(6, 10, 18, 0.28)',
  outlineBg: 'rgba(10, 14, 24, 0.78)',
  outlineInk: '#ffffff',
}

const NIGHT_HERO = {
  ink: '#f8fafc',
  eyebrow: '#f8fafc',
  halo: '0 0 2px rgba(0,0,0,0.88), 0 0 6px rgba(0,0,0,0.72), 0 1px 2px rgba(0,0,0,0.85)',
  scrim: 'rgba(4, 8, 16, 0.20)',
  outlineBg: 'rgba(10, 14, 24, 0.76)',
  outlineInk: '#ffffff',
}

const LIGHT_HERO = {
  ink: '#0f172a',
  eyebrow: '#064e3b',
  halo: '0 1px 3px rgba(255,255,255,0.92), 0 0 8px rgba(255,255,255,0.75)',
  scrim: 'rgba(255, 255, 255, 0.16)',
  outlineBg: 'rgba(255, 255, 255, 0.88)',
  outlineInk: '#0f172a',
}

export const SKY_STATES = [
  {
    id: 'night', label: 'NIGHT', icon: '◐', dark: true,
    canvas: 'night', heroCanvas: 'night', footerWeather: 'fireflies',
    variants: ['/sky/night.png', '/sky/night_2.png', '/sky/night_3.png'],
    hero: NIGHT_HERO,
    horizon: ['rgba(26,22,18,0.12)', 'rgba(26,22,18,0.68)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #020810 0%, #04101e 52%, #081828 100%)',
    footerTreeFilter: 'brightness(0.45) saturate(0.55) hue-rotate(190deg)',
    footerBgTreeFilter: 'brightness(0.32) saturate(0.45) hue-rotate(190deg)',
    footerShrineFilter: 'brightness(0.75) saturate(0.85)',
    surfaceTints: {
      classic:   { light: { bg: '#f2eee9', cardBg: '#f8f5f1' }, dark: { bg: '#17151a', cardBg: '#211e25' } },
      blueprint: { light: { bg: '#f1f3f8', cardBg: '#f9fafc' }, dark: { bg: '#091526', cardBg: '#0f2038' } },
    },
  },
  {
    id: 'dawn', label: 'DAWN', icon: '◑', dark: true,
    canvas: 'none', heroCanvas: 'none', footerWeather: 'dawn-mist',
    variants: ['/sky/dawn.png', '/sky/dawn_2.png', '/sky/dawn_3.png', '/sky/dawn_4.png'],
    hero: DARK_HERO,
    horizon: ['rgba(29,22,24,0.10)', 'rgba(29,22,24,0.64)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #1e1830 0%, #4b2d47 46%, #a6646d 82%, #d8a28c 100%)',
    footerTreeFilter: 'brightness(0.58) saturate(0.72) hue-rotate(310deg)',
    footerBgTreeFilter: 'brightness(0.46) saturate(0.60) hue-rotate(305deg)',
    footerShrineFilter: 'brightness(0.82) saturate(0.95)',
    surfaceTints: {
      classic:   { light: { bg: '#f6eceb', cardBg: '#fbf3f2' }, dark: { bg: '#1d1618', cardBg: '#272023' } },
      blueprint: { light: { bg: '#f7f3f7', cardBg: '#fcf9fc' }, dark: { bg: '#11162a', cardBg: '#19203a' } },
    },
  },
  {
    id: 'day', label: 'DAY', icon: '○', dark: false,
    canvas: 'none', heroCanvas: 'none', footerWeather: 'butterflies',
    variants: ['/sky/day.png', '/sky/day_2.png', '/sky/day_3.png', '/sky/day_4.png'],
    hero: LIGHT_HERO,
    horizon: ['rgba(245,240,232,0.08)', 'rgba(245,240,232,0.58)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #87ceeb 0%, #b0d8f0 50%, #c8e8fb 100%)',
    footerTreeFilter: 'none',
    footerBgTreeFilter: 'brightness(0.92) saturate(0.88)',
    footerShrineFilter: 'none',
    surfaceTints: {
      classic:   { light: { bg: '#f5f0e8', cardBg: '#faf7f2' }, dark: { bg: '#1a1612', cardBg: '#24201b' } },
      blueprint: { light: { bg: '#f4f6fa', cardBg: '#fbfcfe' }, dark: { bg: '#0b192c', cardBg: '#11243d' } },
    },
  },
  {
    id: 'afternoon', label: 'AFTERNOON', icon: '◔', dark: false,
    canvas: 'none', heroCanvas: 'none', footerWeather: 'golden',
    variants: ['/sky/afternoon.png', '/sky/afternoon_2.png', '/sky/afternoon_3.png', '/sky/afternoon_4.png'],
    hero: LIGHT_HERO,
    horizon: ['rgba(247,240,226,0.08)', 'rgba(247,240,226,0.58)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #6cb4e8 0%, #a9d0ec 45%, #f2d9b1 100%)',
    footerTreeFilter: 'sepia(0.18) saturate(1.12) brightness(1.02)',
    footerBgTreeFilter: 'sepia(0.22) saturate(0.96) brightness(0.92)',
    footerShrineFilter: 'sepia(0.15) saturate(1.08)',
    surfaceTints: {
      classic:   { light: { bg: '#f7f0e2', cardBg: '#fcf6ea' }, dark: { bg: '#1d1812', cardBg: '#28221a' } },
      blueprint: { light: { bg: '#f5f5f2', cardBg: '#fcfcf9' }, dark: { bg: '#0d1a2a', cardBg: '#14263b' } },
    },
  },
  {
    id: 'sunset', label: 'SUNSET', icon: '◕', dark: true,
    canvas: 'none', heroCanvas: 'none', footerWeather: 'sunset-glow',
    variants: ['/sky/sunset.png', '/sky/sunset_2.png', '/sky/sunset_3.png', '/sky/sunset_4.png'],
    hero: DARK_HERO,
    horizon: ['rgba(32,22,25,0.12)', 'rgba(32,22,25,0.68)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #201233 0%, #6d264d 42%, #c95f44 78%, #f0a46b 100%)',
    footerTreeFilter: 'brightness(0.55) sepia(0.35) saturate(1.20) hue-rotate(330deg)',
    footerBgTreeFilter: 'brightness(0.42) sepia(0.30) saturate(1.05) hue-rotate(325deg)',
    footerShrineFilter: 'brightness(0.84) sepia(0.28) saturate(1.15)',
    surfaceTints: {
      classic:   { light: { bg: '#f6ede6', cardBg: '#fbf4ee' }, dark: { bg: '#201619', cardBg: '#2b1f23' } },
      blueprint: { light: { bg: '#f7f3f6', cardBg: '#fcf9fb' }, dark: { bg: '#12152b', cardBg: '#1a1f3c' } },
    },
  },
  {
    id: 'evening', label: 'EVENING', icon: '●', dark: true,
    canvas: 'evening', heroCanvas: 'evening', footerWeather: 'fireflies',
    variants: ['/sky/evening.png', '/sky/evening_2.png', '/sky/evening_3.png', '/sky/evening_4.png'],
    hero: DARK_HERO,
    horizon: ['rgba(22,24,33,0.12)', 'rgba(22,24,33,0.68)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #0b1024 0%, #1c2444 50%, #3a3158 100%)',
    footerTreeFilter: 'brightness(0.50) saturate(0.65) hue-rotate(205deg)',
    footerBgTreeFilter: 'brightness(0.38) saturate(0.52) hue-rotate(205deg)',
    footerShrineFilter: 'brightness(0.78) saturate(0.90)',
    surfaceTints: {
      classic:   { light: { bg: '#eff0f5', cardBg: '#f5f6fa' }, dark: { bg: '#161821', cardBg: '#20232f' } },
      blueprint: { light: { bg: '#f1f4fa', cardBg: '#f8fafe' }, dark: { bg: '#0a162b', cardBg: '#10213d' } },
    },
  },
  {
    id: 'storm', label: 'STORM', icon: '⚡', dark: true,
    canvas: 'storm', heroCanvas: 'storm', footerWeather: 'storm-rain',
    variants: ['/sky/storm.png', '/sky/storm_2.png'],
    hero: NIGHT_HERO,
    horizon: ['rgba(21,26,32,0.14)', 'rgba(21,26,32,0.70)', 'var(--bg)'],
    footerSky: 'linear-gradient(to bottom, #0c131d 0%, #1a2838 52%, #2c3e52 100%)',
    footerTreeFilter: 'brightness(0.46) saturate(0.38) contrast(1.08)',
    footerBgTreeFilter: 'brightness(0.34) saturate(0.32) contrast(1.05)',
    footerShrineFilter: 'brightness(0.68) saturate(0.62)',
    surfaceTints: {
      classic:   { light: { bg: '#ecf0f3', cardBg: '#f3f6f8' }, dark: { bg: '#151a20', cardBg: '#1e252d' } },
      blueprint: { light: { bg: '#f0f5f8', cardBg: '#f7fafc' }, dark: { bg: '#091726', cardBg: '#0f2236' } },
    },
  },
]

export const SKY_MAP = Object.fromEntries(SKY_STATES.map(s => [s.id, s]))

export function skyIdxFromTime(date = new Date()) {
  const h = date.getHours()
  if (h < 5)  return 0
  if (h < 7)  return 1
  if (h < 16) return 2
  if (h < 18) return 3
  if (h < 20) return 4
  if (h < 22) return 5
  return 0
}

export function skyIdFromTime(date = new Date()) {
  return SKY_STATES[skyIdxFromTime(date)].id
}

function makeSkinHeroBySky(heroCfg, sceneFilters = null) {
  const out = {}
  for (const s of SKY_STATES) {
    out[s.id] = {
      ...heroCfg,
      ...(sceneFilters ? { sceneFilter: sceneFilters[s.id] ?? sceneFilters.default } : {}),
    }
  }
  return out
}

function makeSkinFooterBySky(gradients, treeFilter, bgTreeFilter, shrineFilter) {
  const out = {}
  for (const s of SKY_STATES) {
    out[s.id] = {
      footerSky: gradients[s.id] ?? gradients.default,
      footerTreeFilter: treeFilter,
      footerBgTreeFilter: bgTreeFilter,
      footerShrineFilter: shrineFilter,
    }
  }
  return out
}

const CRT_HERO_BASE = {
  ink: '#d9ffe6',
  eyebrow: '#4ade80',
  halo: '0 0 4px rgba(0,0,0,0.92), 0 0 12px rgba(0,0,0,0.8)',
  scrim: 'rgba(4, 12, 6, 0.72)',
  outlineBg: 'rgba(6, 16, 9, 0.88)',
  outlineInk: '#d9ffe6',
  horizon: ['rgba(6,13,8,0.16)', 'rgba(6,13,8,0.68)', 'var(--bg)'],
}

const CRT_AMBER_HERO_BASE = {
  ink: '#ffedd5',
  eyebrow: '#fbbf24',
  halo: '0 0 4px rgba(0,0,0,0.92), 0 0 12px rgba(0,0,0,0.8)',
  scrim: 'rgba(14, 9, 3, 0.74)',
  outlineBg: 'rgba(20, 13, 5, 0.90)',
  outlineInk: '#ffedd5',
  horizon: ['rgba(15,10,4,0.18)', 'rgba(15,10,4,0.72)', 'var(--bg)'],
}

const DMG_HERO_BASE = {
  ink: '#11220c',
  eyebrow: '#1c3812',
  halo: '0 1px 0 rgba(216,230,180,0.85)',
  scrim: 'rgba(200, 214, 160, 0.68)',
  outlineBg: 'rgba(216, 230, 180, 0.92)',
  outlineInk: '#11220c',
  horizon: ['rgba(200,214,160,0.18)', 'rgba(200,214,160,0.68)', 'var(--bg)'],
}

const SYNTH_HERO_BASE = {
  ink: '#f5efff',
  eyebrow: '#f472b6',
  halo: '0 0 4px rgba(10,4,24,0.95), 0 0 12px rgba(10,4,24,0.82)',
  scrim: 'rgba(19, 13, 36, 0.66)',
  outlineBg: 'rgba(28, 20, 51, 0.88)',
  outlineInk: '#f5efff',
  horizon: ['rgba(19,13,36,0.18)', 'rgba(19,13,36,0.72)', 'var(--bg)'],
}

export const SKINS = {
  classic: {
    id: 'classic',
    label: 'WIN98 CLASSIC',
    shortLabel: 'CLASSIC',
    desc: 'Warm paper & espresso surfaces with authentic Win98 bevel chrome.',
    cost: 0,
    modes: ['light', 'dark'],
    palettePolicy: 'mixable',
    defaultScanlines: 'off',
    previewSwatches: ['#f5f0e8', '#c0c0c0', '#0f766e', '#1a1612'],
    surfaces: {
      light: {
        bg: '#f5f0e8', cardBg: '#faf7f2', elevated: '#ffffff', sunken: '#ebe4d6',
        ink: '#1a1612', muted: '#5a5448', border: '#c8bfaa', borderStrong: '#6e6556', shadow: '#a89f8c',
        statusOk: '#15803d', statusOkOnChrome: '#14532d', statusErr: '#b91c1c', statusWarn: '#9a3412', statusGold: '#854d0e',
      },
      dark: {
        bg: '#1a1612', cardBg: '#24201b', elevated: '#2d2822', sunken: '#120f0c',
        ink: '#f5f0e8', muted: '#c2b9a8', border: '#3d3730', borderStrong: '#8e8474', shadow: '#0d0b09',
        statusOk: '#4ade80', statusOkOnChrome: '#4ade80', statusErr: '#f87171', statusWarn: '#fb923c', statusGold: '#fbbf24',
      },
    },
    chrome: {
      light: {
        bg: '#c0c0c0', ink: '#111111', muted: '#3b3b3b', sepLo: '#808080', sepHi: '#ffffff',
        bevelOuter: 'inset -1px -1px #0a0a0a, inset 1px 1px #dfdfdf, inset -2px -2px #808080, inset 2px 2px #fff',
        bevelCtrl: 'inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf',
        bevelCtrlActive: 'inset 1px 1px #0a0a0a, inset -1px -1px #fff, inset 2px 2px #808080, inset -2px -2px #dfdfdf',
        bevelInset: 'inset 1px 1px #808080, inset -1px -1px #fff, inset 2px 2px #404040, inset -2px -2px #dfdfdf',
        ctrlBg: '#c0c0c0', ctrlHover: '#d4d4d4', ctrlInk: '#111111',
        dialogBg: '#c0c0c0', dialogBodyBg: '#f5f0e8', dialogInk: '#1a1612', dialogMuted: '#524c44',
        btnDisabledBg: '#d4d0c8', btnDisabledInk: '#524c44',
        focusRing: null, // uses --c1 (all 12 light palettes verified >= 3.0:1 on #c0c0c0)
      },
      dark: {
        // Warm charcoal chrome matching #1a1612 espresso surfaces (fixes #1a1a2e clash)
        bg: '#2a2520', ink: '#f2ece1', muted: '#bdb3a2', sepLo: '#14110e', sepHi: '#4a4239',
        bevelOuter: 'inset -1px -1px #0e0c0a, inset 1px 1px #4f463d, inset -2px -2px #1a1613, inset 2px 2px #60564b',
        bevelCtrl: 'inset -1px -1px #0e0c0a, inset 1px 1px #5d5349, inset -2px -2px #1a1613, inset 2px 2px #473f37',
        bevelCtrlActive: 'inset 1px 1px #0e0c0a, inset -1px -1px #5d5349, inset 2px 2px #1a1613, inset -2px -2px #473f37',
        bevelInset: 'inset 1px 1px #14110e, inset -1px -1px #4a4239, inset 2px 2px #0a0807, inset -2px -2px #362f28',
        ctrlBg: '#363029', ctrlHover: '#463e35', ctrlInk: '#f5f0e8',
        dialogBg: '#2a2520', dialogBodyBg: '#1f1b17', dialogInk: '#f5f0e8', dialogMuted: '#c2b9a8',
        btnDisabledBg: '#24201b', btnDisabledInk: '#9c9282',
        focusRing: null,
      },
    },
    overlays: {
      surface: '#050c10', panel: '#0a1520', panelHover: '#102133', recessed: '#02070a',
      ink: '#e8f1f8', muted: '#9ec0d8', border: '#254055', borderStrong: '#4f7a99', shadow: '#02060a',
      c1Source: 'dark', ok: '#4ade80', err: '#f87171', warn: '#fb923c', gold: '#fbbf24',
    },
    geometry: { radiusSm: '0px', radiusMd: '0px', borderW: '2px', cardShadow: '3px 3px 0 var(--shadow)', cardShadowHover: '5px 5px 0 var(--shadow)' },
    texture: { image: 'none', size: 'auto', opacity: '0' },
    sceneFilter: 'none',
  },

  blueprint: {
    id: 'blueprint',
    label: 'BLUEPRINT',
    shortLabel: 'BLUEPRINT',
    desc: 'Architectural vellum drafting grid in light mode; cyanotype navy in dark.',
    cost: 0,
    modes: ['light', 'dark'],
    palettePolicy: 'mixable',
    defaultScanlines: 'off',
    previewSwatches: ['#f4f6fa', '#1d4ed8', '#0b192c', '#60a5fa'],
    surfaces: {
      light: {
        bg: '#f4f6fa', cardBg: '#fbfcfe', elevated: '#ffffff', sunken: '#e7ecf5',
        ink: '#0f1f36', muted: '#435873', border: '#b6c4d8', borderStrong: '#526b8c', shadow: '#90a3be',
        statusOk: '#15803d', statusOkOnChrome: '#14532d', statusErr: '#b91c1c', statusWarn: '#9a3412', statusGold: '#854d0e',
      },
      dark: {
        bg: '#0b192c', cardBg: '#11243d', elevated: '#17304f', sunken: '#07111f',
        ink: '#eaf2fc', muted: '#a9c0dc', border: '#29486b', borderStrong: '#648ab5', shadow: '#040a14',
        statusOk: '#4ade80', statusOkOnChrome: '#4ade80', statusErr: '#f87171', statusWarn: '#fb923c', statusGold: '#facc15',
      },
    },
    chrome: {
      light: {
        bg: '#e5ebf4', ink: '#0f1f36', muted: '#3b4f69', sepLo: '#b6c4d8', sepHi: '#ffffff',
        bevelOuter: 'inset 0 -1px #90a3be',
        bevelCtrl: '0 0 0 1px #7d92b0',
        bevelCtrlActive: 'inset 1px 1px #7d92b0',
        bevelInset: 'inset 0 0 0 1px #8ea2be',
        ctrlBg: '#f8fafd', ctrlHover: '#dce5f2', ctrlInk: '#0f1f36',
        dialogBg: '#e5ebf4', dialogBodyBg: '#fbfcfe', dialogInk: '#0f1f36', dialogMuted: '#435873',
        btnDisabledBg: '#e2e8f0', btnDisabledInk: '#475569',
        focusRing: null,
      },
      dark: {
        bg: '#10233b', ink: '#eaf2fc', muted: '#a9c0dc', sepLo: '#071220', sepHi: '#29486b',
        bevelOuter: 'inset 0 -1px #29486b',
        bevelCtrl: '0 0 0 1px #3d638f',
        bevelCtrlActive: 'inset 1px 1px #648ab5',
        bevelInset: 'inset 0 0 0 1px #2d4e75',
        ctrlBg: '#16304f', ctrlHover: '#20426b', ctrlInk: '#eaf2fc',
        dialogBg: '#10233b', dialogBodyBg: '#0b192c', dialogInk: '#eaf2fc', dialogMuted: '#a9c0dc',
        btnDisabledBg: '#142942', btnDisabledInk: '#8ea9c9',
        focusRing: null,
      },
    },
    overlays: {
      surface: '#061222', panel: '#0d2038', panelHover: '#153152', recessed: '#030a14',
      ink: '#eaf2fc', muted: '#a6c0de', border: '#29486b', borderStrong: '#648ab5', shadow: '#02060d',
      c1Source: 'dark', ok: '#4ade80', err: '#f87171', warn: '#fb923c', gold: '#facc15',
    },
    geometry: { radiusSm: '2px', radiusMd: '2px', borderW: '1px', cardShadow: '0 0 0 1px var(--border)', cardShadowHover: '0 0 0 1px var(--c1)' },
    texture: {
      image: 'linear-gradient(to right, rgba(59,130,246,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,0.14) 1px, transparent 1px)',
      size: '24px 24px',
      opacity: '0.45',
    },
    sceneFilter: 'saturate(0.88)',
  },

  crt: {
    id: 'crt',
    label: 'CRT PHOSPHOR',
    shortLabel: 'CRT',
    desc: 'Obsidian phosphor terminal (green or amber) with subtle scanlines.',
    cost: 50,
    modes: ['dark'],
    palettePolicy: 'curated',
    allowedPalettes: ['phosphor-green', 'phosphor-amber'],
    defaultPalette: 'phosphor-green',
    defaultScanlines: 'subtle',
    previewSwatches: ['#060d08', '#4ade80', '#16291b', '#fbbf24'],
    surfaces: {
      dark: {
        bg: '#060d08', cardBg: '#0c1710', elevated: '#122218', sunken: '#030704',
        ink: '#d9ffe6', muted: '#8ec7a2', border: '#1e462b', borderStrong: '#3ca360', shadow: '#010402',
        statusOk: '#4ade80', statusOkOnChrome: '#4ade80', statusErr: '#ff7b72', statusWarn: '#fbbf24', statusGold: '#fde047',
      },
    },
    // Variant overrides when user chooses phosphor-amber on CRT
    paletteSurfaceOverrides: {
      'phosphor-amber': {
        bg: '#0f0a04', cardBg: '#191208', elevated: '#241a0c', sunken: '#080502',
        ink: '#ffedd5', muted: '#d6b482', border: '#543916', borderStrong: '#b57b28', shadow: '#040200',
        chromeBg: '#171006', chromeCtrlBg: '#261a0a', chromeCtrlHover: '#382710',
        dialogBg: '#171006', dialogBodyBg: '#0f0a04', btnDisabledBg: '#191208', btnDisabledInk: '#a88758',
        overlay: '#0a0602', panel: '#140e06', panelHover: '#21170a', recessed: '#050301',
        hero: CRT_AMBER_HERO_BASE,
        footerSky: 'linear-gradient(to bottom, #0a0602 0%, #1a1106 55%, #2b1c0a 100%)',
        footerTreeFilter: 'grayscale(1) sepia(1) hue-rotate(-5deg) brightness(0.42) saturate(2.1)',
        footerBgTreeFilter: 'grayscale(1) sepia(1) hue-rotate(-5deg) brightness(0.30) saturate(1.8)',
        footerShrineFilter: 'grayscale(1) sepia(1) hue-rotate(-5deg) brightness(0.68) saturate(1.9)',
        sceneFilterDefault: 'grayscale(0.9) sepia(1) hue-rotate(-8deg) brightness(0.46) contrast(1.12) saturate(1.8)',
        sceneFilterDay: 'grayscale(0.92) sepia(1) hue-rotate(-8deg) brightness(0.28) contrast(1.18) saturate(1.9)',
        textureImage: 'repeating-linear-gradient(0deg, rgba(251,191,36,0.06) 0px, rgba(251,191,36,0.06) 1px, transparent 1px, transparent 3px)',
        cardShadowHover: '0 0 12px rgba(251,191,36,0.22)',
        statusOkOnChrome: '#fbbf24',
      },
    },
    chrome: {
      dark: {
        bg: '#0b170f', ink: '#d9ffe6', muted: '#8ec7a2', sepLo: '#040906', sepHi: '#1f4d2e',
        bevelOuter: 'inset 0 -1px #1e462b',
        bevelCtrl: '0 0 0 1px #2f7045',
        bevelCtrlActive: 'inset 1px 1px #4ade80',
        bevelInset: 'inset 0 0 0 1px #1f4d2e',
        ctrlBg: '#122418', ctrlHover: '#1c3825', ctrlInk: '#d9ffe6',
        dialogBg: '#0b170f', dialogBodyBg: '#060d08', dialogInk: '#d9ffe6', dialogMuted: '#8ec7a2',
        btnDisabledBg: '#0c1710', btnDisabledInk: '#6ea882',
        focusRing: null,
      },
    },
    overlays: {
      surface: '#040906', panel: '#0a150e', panelHover: '#122619', recessed: '#020503',
      ink: '#d9ffe6', muted: '#8ec7a2', border: '#1e462b', borderStrong: '#3ca360', shadow: '#010301',
      c1Source: 'dark', ok: '#4ade80', err: '#ff7b72', warn: '#fbbf24', gold: '#fde047',
    },
    geometry: { radiusSm: '0px', radiusMd: '0px', borderW: '1px', cardShadow: '0 0 0 1px var(--border)', cardShadowHover: '0 0 12px rgba(74,222,128,0.22)' },
    texture: {
      image: 'repeating-linear-gradient(0deg, rgba(74,222,128,0.06) 0px, rgba(74,222,128,0.06) 1px, transparent 1px, transparent 3px)',
      size: '100% 3px',
      opacity: '0.6',
    },
    sceneFilter: 'grayscale(0.92) sepia(0.85) hue-rotate(78deg) brightness(0.45) contrast(1.15) saturate(1.7)',
    heroBySky: makeSkinHeroBySky(CRT_HERO_BASE, {
      default:   'grayscale(0.92) sepia(0.85) hue-rotate(78deg) brightness(0.42) contrast(1.15) saturate(1.7)',
      day:       'grayscale(0.94) sepia(0.85) hue-rotate(78deg) brightness(0.26) contrast(1.22) saturate(1.8)',
      afternoon: 'grayscale(0.94) sepia(0.85) hue-rotate(78deg) brightness(0.28) contrast(1.20) saturate(1.8)',
    }),
    footerBySky: makeSkinFooterBySky(
      {
        default:   'linear-gradient(to bottom, #030805 0%, #07140c 55%, #0d2415 100%)',
        dawn:      'linear-gradient(to bottom, #050d07 0%, #0b1c11 55%, #163220 100%)',
        sunset:    'linear-gradient(to bottom, #050d08 0%, #0d2013 55%, #183622 100%)',
        storm:     'linear-gradient(to bottom, #020604 0%, #050e08 55%, #0a1b10 100%)',
      },
      'grayscale(1) sepia(1) hue-rotate(78deg) brightness(0.42) saturate(2.0)',
      'grayscale(1) sepia(1) hue-rotate(78deg) brightness(0.30) saturate(1.7)',
      'grayscale(1) sepia(1) hue-rotate(78deg) brightness(0.68) saturate(1.9)',
    ),
  },

  dmg: {
    id: 'dmg',
    label: 'GAME BOY DMG-01',
    shortLabel: 'DMG',
    desc: 'Authentic 4-tone olive LCD handheld cartridge look (WCAG AA tuned).',
    cost: 75,
    modes: ['light'],
    palettePolicy: 'locked',
    defaultPalette: 'dmg-lcd',
    defaultScanlines: 'off',
    previewSwatches: ['#c8d6a0', '#b6c78c', '#294a1c', '#11220c'],
    surfaces: {
      light: {
        bg: '#c8d6a0', cardBg: '#b6c78c', elevated: '#d4e1ae', sunken: '#a4b77a',
        ink: '#11220c', muted: '#203616', border: '#3e5a2b', borderStrong: '#1c3812', shadow: '#486234',
        statusOk: '#15340d', statusOkOnChrome: '#11220c', statusErr: '#5c1910', statusWarn: '#4d2b06', statusGold: '#3e3106',
      },
    },
    chrome: {
      light: {
        bg: '#a8b982', ink: '#11220c', muted: '#203616', sepLo: '#486234', sepHi: '#d4e1ae',
        bevelOuter: 'inset -2px -2px #486234, inset 2px 2px #d4e1ae',
        bevelCtrl: 'inset -1px -1px #2f4920, inset 1px 1px #d4e1ae',
        bevelCtrlActive: 'inset 1px 1px #2f4920, inset -1px -1px #d4e1ae',
        bevelInset: 'inset 2px 2px #486234, inset -2px -2px #d4e1ae',
        ctrlBg: '#b8c991', ctrlHover: '#cad8a6', ctrlInk: '#11220c',
        dialogBg: '#a8b982', dialogBodyBg: '#c8d6a0', dialogInk: '#11220c', dialogMuted: '#203616',
        btnDisabledBg: '#b0c08a', btnDisabledInk: '#2f4522',
        focusRing: '#11220c',
      },
    },
    overlays: {
      surface: '#c4d29b', panel: '#b0c285', panelHover: '#9fb273', recessed: '#d2dfa9',
      ink: '#11220c', muted: '#203616', border: '#3e5a2b', borderStrong: '#1c3812', shadow: '#486234',
      c1Source: 'light', ok: '#15340d', err: '#5c1910', warn: '#4d2b06', gold: '#3e3106',
    },
    geometry: { radiusSm: '2px', radiusMd: '4px', borderW: '3px', cardShadow: '4px 4px 0 #486234', cardShadowHover: '5px 5px 0 #294a1c' },
    texture: {
      image: 'radial-gradient(rgba(17,34,12,0.16) 1px, transparent 0)',
      size: '4px 4px',
      opacity: '0.55',
    },
    sceneFilter: 'grayscale(0.65) sepia(0.85) hue-rotate(48deg) saturate(1.15) contrast(1.06)',
    heroBySky: makeSkinHeroBySky(DMG_HERO_BASE, {
      default: 'grayscale(0.70) sepia(0.90) hue-rotate(48deg) saturate(1.10) brightness(1.08) contrast(0.96)',
      night:   'grayscale(0.78) sepia(0.90) hue-rotate(48deg) saturate(1.10) brightness(1.55) contrast(0.78)',
      storm:   'grayscale(0.78) sepia(0.90) hue-rotate(48deg) saturate(1.05) brightness(1.42) contrast(0.82)',
      evening: 'grayscale(0.74) sepia(0.90) hue-rotate(48deg) saturate(1.10) brightness(1.38) contrast(0.84)',
    }),
    footerBySky: makeSkinFooterBySky(
      {
        default:   'linear-gradient(to bottom, #b8c990 0%, #c8d6a0 52%, #d4e1ae 100%)',
        night:     'linear-gradient(to bottom, #9ab072 0%, #b0c285 52%, #c4d29b 100%)',
        storm:     'linear-gradient(to bottom, #92a66c 0%, #a8bc7f 52%, #bdcd94 100%)',
        sunset:    'linear-gradient(to bottom, #a4b878 0%, #b9ca8e 52%, #ccd9a4 100%)',
      },
      'grayscale(0.85) sepia(0.90) hue-rotate(48deg) saturate(1.2) brightness(0.78)',
      'grayscale(0.85) sepia(0.90) hue-rotate(48deg) saturate(1.1) brightness(0.90)',
      'grayscale(0.85) sepia(0.90) hue-rotate(48deg) saturate(1.15) brightness(0.82)',
    ),
  },

  synthwave: {
    id: 'synthwave',
    label: "SYNTHWAVE '86",
    shortLabel: 'SYNTHWAVE',
    desc: 'Midnight-plum dusk arcade chrome with neon-ruled dividers.',
    cost: 75,
    modes: ['dark'],
    palettePolicy: 'curated',
    allowedPalettes: ['synthwave', 'aurora', 'neon', 'cyberpunk'],
    defaultPalette: 'synthwave',
    defaultScanlines: 'off',
    previewSwatches: ['#130d24', '#f472b6', '#c084fc', '#2a1a4d'],
    surfaces: {
      dark: {
        bg: '#130d24', cardBg: '#1c1433', elevated: '#261b44', sunken: '#0b0717',
        ink: '#f5efff', muted: '#c7b8e6', border: '#462c6e', borderStrong: '#9362cc', shadow: '#080412',
        statusOk: '#4ade80', statusOkOnChrome: '#4ade80', statusErr: '#fb7185', statusWarn: '#fb923c', statusGold: '#fde047',
      },
    },
    chrome: {
      dark: {
        bg: '#1f1538', ink: '#f5efff', muted: '#c7b8e6', sepLo: '#0c071a', sepHi: '#59378a',
        bevelOuter: 'inset -1px -1px #090514, inset 1px 1px #6a42a3, inset -2px -2px #160d2b, inset 2px 2px #442a6b',
        bevelCtrl: 'inset -1px -1px #090514, inset 1px 1px #6a42a3',
        bevelCtrlActive: 'inset 1px 1px #090514, inset -1px -1px #6a42a3',
        bevelInset: 'inset 1px 1px #0c071a, inset -1px -1px #59378a',
        ctrlBg: '#2b1c4d', ctrlHover: '#3d286b', ctrlInk: '#f5efff',
        dialogBg: '#1f1538', dialogBodyBg: '#130d24', dialogInk: '#f5efff', dialogMuted: '#c7b8e6',
        btnDisabledBg: '#1b1230', btnDisabledInk: '#a593c7',
        focusRing: null,
      },
    },
    overlays: {
      surface: '#0d081c', panel: '#18102e', panelHover: '#261947', recessed: '#070410',
      ink: '#f5efff', muted: '#c7b8e6', border: '#462c6e', borderStrong: '#9362cc', shadow: '#05020c',
      c1Source: 'dark', ok: '#4ade80', err: '#fb7185', warn: '#fb923c', gold: '#fde047',
    },
    geometry: { radiusSm: '2px', radiusMd: '4px', borderW: '2px', cardShadow: '3px 3px 0 #080412', cardShadowHover: '0 0 14px rgba(244,114,182,0.32)' },
    texture: { image: 'none', size: 'auto', opacity: '0' },
    sceneFilter: 'hue-rotate(308deg) saturate(1.22) brightness(0.84)',
    heroBySky: makeSkinHeroBySky(SYNTH_HERO_BASE, {
      default:   'hue-rotate(308deg) saturate(1.22) brightness(0.68)',
      day:       'hue-rotate(300deg) saturate(1.18) brightness(0.38) contrast(1.12)',
      afternoon: 'hue-rotate(304deg) saturate(1.22) brightness(0.42) contrast(1.12)',
    }),
    footerBySky: makeSkinFooterBySky(
      {
        default:   'linear-gradient(to bottom, #0d0624 0%, #2b114d 48%, #702060 84%, #b34078 100%)',
        dawn:      'linear-gradient(to bottom, #14082b 0%, #44165c 48%, #9b2c6d 84%, #d66885 100%)',
        storm:     'linear-gradient(to bottom, #09051a 0%, #1d0e3b 52%, #3a1a5e 100%)',
      },
      'brightness(0.48) saturate(1.35) hue-rotate(285deg)',
      'brightness(0.36) saturate(1.20) hue-rotate(280deg)',
      'brightness(0.82) saturate(1.30) hue-rotate(295deg)',
    ),
  },
}

export const UPGRADES = [
  { id: 'cursor-rainbow', label: 'RAINBOW CURSOR', cost: 100, desc: '2× sparkle effects' },
  { id: 'guestbook-vip',  label: 'VIP BADGE',      cost: 25,  desc: '★VIP on guestbook posts' },
]

export const CANVAS_THEMES = {
  classic: {
    stars: 'rgba(220, 235, 255, 1)',
    shooter: 'rgba(255, 255, 240, 1)',
    rain: 'rgba(180, 210, 255, 0.55)',
    lightning: 'rgba(200, 230, 255, 1)',
    lightningFlash: 'rgba(200, 220, 255, 0.08)',
    firefly: '#aaff55',
    sparkles: ['#00e5cc', '#ffe066', '#ff6eaf', '#88ff88', '#a0c4ff'],
    snakeBody: '#2dd4bf',
    snakeFood: '#ff5050',
    invaderBug: '#ff6644',
  },
  blueprint: {
    stars: 'rgba(219, 234, 254, 1)',
    shooter: 'rgba(255, 255, 255, 1)',
    rain: 'rgba(147, 197, 253, 0.55)',
    lightning: 'rgba(219, 234, 254, 1)',
    lightningFlash: 'rgba(191, 219, 254, 0.07)',
    firefly: '#7dd3fc',
    sparkles: ['#60a5fa', '#93c5fd', '#38bdf8', '#a5b4fc', '#e0f2fe'],
    snakeBody: '#60a5fa',
    snakeFood: '#f87171',
    invaderBug: '#fb923c',
  },
  crt: {
    stars: 'rgba(134, 239, 172, 1)',
    shooter: 'rgba(220, 252, 231, 1)',
    rain: 'rgba(74, 222, 128, 0.52)',
    lightning: 'rgba(187, 247, 208, 1)',
    lightningFlash: 'rgba(74, 222, 128, 0.08)',
    firefly: '#4ade80',
    sparkles: ['#4ade80', '#22c55e', '#86efac', '#bbf7d0', '#16a34a'],
    snakeBody: '#22c55e',
    snakeFood: '#fde047',
    invaderBug: '#86efac',
  },
  'crt-amber': {
    stars: 'rgba(253, 230, 138, 1)',
    shooter: 'rgba(255, 247, 237, 1)',
    rain: 'rgba(251, 191, 36, 0.48)',
    lightning: 'rgba(254, 240, 138, 1)',
    lightningFlash: 'rgba(251, 191, 36, 0.07)',
    firefly: '#fbbf24',
    sparkles: ['#fbbf24', '#f59e0b', '#fde047', '#fed7aa', '#d97706'],
    snakeBody: '#f59e0b',
    snakeFood: '#fb7185',
    invaderBug: '#fde047',
  },
  dmg: {
    stars: 'rgba(17, 34, 12, 0.85)',
    shooter: 'rgba(17, 34, 12, 1)',
    rain: 'rgba(28, 56, 18, 0.55)',
    lightning: 'rgba(17, 34, 12, 0.9)',
    lightningFlash: 'rgba(17, 34, 12, 0.06)',
    firefly: '#1c3812',
    sparkles: ['#11220c', '#1c3812', '#294a1c', '#3e5a2b', '#486234'],
    snakeBody: '#294a1c',
    snakeFood: '#11220c',
    invaderBug: '#11220c',
  },
  synthwave: {
    stars: 'rgba(245, 208, 254, 1)',
    shooter: 'rgba(254, 240, 138, 1)',
    rain: 'rgba(244, 114, 182, 0.50)',
    lightning: 'rgba(232, 121, 249, 1)',
    lightningFlash: 'rgba(192, 132, 252, 0.09)',
    firefly: '#f472b6',
    sparkles: ['#f472b6', '#c084fc', '#22d3ee', '#fde047', '#fb7185'],
    snakeBody: '#c084fc',
    snakeFood: '#fde047',
    invaderBug: '#f472b6',
  },
}

const DEFAULT_2048_RAMP = {
  0:    { bg: '#cdc1b4', fg: '#1a1612' },
  2:    { bg: '#eee4da', fg: '#1a1612' },
  4:    { bg: '#ede0c8', fg: '#1a1612' },
  8:    { bg: '#f2b179', fg: '#1a1612' },
  16:   { bg: '#f59563', fg: '#1a1612' },
  32:   { bg: '#c0392b', fg: '#ffffff' },
  64:   { bg: '#a91d1d', fg: '#ffffff' },
  128:  { bg: '#edcf72', fg: '#1a1612' },
  256:  { bg: '#edcc61', fg: '#1a1612' },
  512:  { bg: '#edc850', fg: '#1a1612' },
  1024: { bg: '#edc53f', fg: '#1a1612' },
  2048: { bg: '#edc22e', fg: '#1a1612' },
}

export const TILE_2048_RAMPS = {
  classic: DEFAULT_2048_RAMP,
  blueprint: {
    0:    { bg: '#16304f', fg: '#eaf2fc' },
    2:    { bg: '#dbeafe', fg: '#0f1f36' },
    4:    { bg: '#bfdbfe', fg: '#0f1f36' },
    8:    { bg: '#93c5fd', fg: '#0f1f36' },
    16:   { bg: '#60a5fa', fg: '#0a1628' },
    32:   { bg: '#2563eb', fg: '#ffffff' },
    64:   { bg: '#1d4ed8', fg: '#ffffff' },
    128:  { bg: '#1e40af', fg: '#ffffff' },
    256:  { bg: '#38bdf8', fg: '#081826' },
    512:  { bg: '#0ea5e9', fg: '#06131f' },
    1024: { bg: '#0369a1', fg: '#ffffff' },
    2048: { bg: '#facc15', fg: '#1a1612' },
  },
  crt: {
    0:    { bg: '#0d1e13', fg: '#8ec7a2' },
    2:    { bg: '#14331f', fg: '#d9ffe6' },
    4:    { bg: '#194529', fg: '#d9ffe6' },
    8:    { bg: '#1e5c34', fg: '#e8fff0' },
    16:   { bg: '#166534', fg: '#ecfdf5' },
    32:   { bg: '#15803d', fg: '#f0fdf4' },
    64:   { bg: '#4ade80', fg: '#051a0c' },
    128:  { bg: '#22c55e', fg: '#041208' },
    256:  { bg: '#86efac', fg: '#051a0c' },
    512:  { bg: '#bbf7d0', fg: '#051a0c' },
    1024: { bg: '#fde047', fg: '#141004' },
    2048: { bg: '#d9ffe6', fg: '#041208' },
  },
  'crt-amber': {
    0:    { bg: '#211608', fg: '#d6b482' },
    2:    { bg: '#30200b', fg: '#ffedd5' },
    4:    { bg: '#422c0e', fg: '#ffedd5' },
    8:    { bg: '#573912', fg: '#fff7ed' },
    16:   { bg: '#713f12', fg: '#fffbeb' },
    32:   { bg: '#92400e', fg: '#ffffff' },
    64:   { bg: '#b45309', fg: '#ffffff' },
    128:  { bg: '#f59e0b', fg: '#170f03' },
    256:  { bg: '#fbbf24', fg: '#170f03' },
    512:  { bg: '#fcd34d', fg: '#170f03' },
    1024: { bg: '#fde68a', fg: '#170f03' },
    2048: { bg: '#ffedd5', fg: '#170f03' },
  },
  dmg: {
    0:    { bg: '#b6c78c', fg: '#11220c' },
    2:    { bg: '#d4e1ae', fg: '#11220c' },
    4:    { bg: '#c8d6a0', fg: '#11220c' },
    8:    { bg: '#a4b77a', fg: '#11220c' },
    16:   { bg: '#92a866', fg: '#11220c' },
    32:   { bg: '#3e5a2b', fg: '#e4efc4' },
    64:   { bg: '#2e4a1f', fg: '#e4efc4' },
    128:  { bg: '#243f18', fg: '#e4efc4' },
    256:  { bg: '#1c3812', fg: '#e4efc4' },
    512:  { bg: '#162d0e', fg: '#e4efc4' },
    1024: { bg: '#12260b', fg: '#e4efc4' },
    2048: { bg: '#0c1b07', fg: '#e4efc4' },
  },
  synthwave: {
    0:    { bg: '#21163b', fg: '#d6c8f0' },
    2:    { bg: '#382461', fg: '#f5efff' },
    4:    { bg: '#4c2c7a', fg: '#f5efff' },
    8:    { bg: '#6d28d9', fg: '#ffffff' },
    16:   { bg: '#7e22ce', fg: '#ffffff' },
    32:   { bg: '#a21caf', fg: '#ffffff' },
    64:   { bg: '#be185d', fg: '#ffffff' },
    128:  { bg: '#f472b6', fg: '#1a0814' },
    256:  { bg: '#c084fc', fg: '#140821' },
    512:  { bg: '#22d3ee', fg: '#071a1f' },
    1024: { bg: '#38bdf8', fg: '#071722' },
    2048: { bg: '#fde047', fg: '#171104' },
  },
}

// 8 bricks per skin family — every fg/bg pair verified >= 4.5:1 by verify-contrast.mjs
export const BREAKOUT_BRICKS = {
  default: [
    { label: 'var',   bg: '#b91c1c', fg: '#ffffff' },
    { label: 'TODO',  bg: '#c2410c', fg: '#ffffff' },
    { label: 'any',   bg: '#eab308', fg: '#1a1612' },
    { label: 'log()', bg: '#15803d', fg: '#ffffff' },
    { label: '!imp',  bg: '#1d4ed8', fg: '#ffffff' },
    { label: 'goto',  bg: '#6d28d9', fg: '#ffffff' },
    { label: 'magic', bg: '#0f766e', fg: '#ffffff' },
    { label: 'hack',  bg: '#be185d', fg: '#ffffff' },
  ],
  crt: [
    { label: 'var',   bg: '#14532d', fg: '#dcfce7' },
    { label: 'TODO',  bg: '#166534', fg: '#dcfce7' },
    { label: 'any',   bg: '#15803d', fg: '#f0fdf4' },
    { label: 'log()', bg: '#4ade80', fg: '#051a0c' },
    { label: '!imp',  bg: '#22c55e', fg: '#041208' },
    { label: 'goto',  bg: '#86efac', fg: '#051a0c' },
    { label: 'magic', bg: '#bbf7d0', fg: '#051a0c' },
    { label: 'hack',  bg: '#fde047', fg: '#141004' },
  ],
  'crt-amber': [
    { label: 'var',   bg: '#713f12', fg: '#fef3c7' },
    { label: 'TODO',  bg: '#92400e', fg: '#fef3c7' },
    { label: 'any',   bg: '#b45309', fg: '#ffffff' },
    { label: 'log()', bg: '#d97706', fg: '#140c02' },
    { label: '!imp',  bg: '#f59e0b', fg: '#140c02' },
    { label: 'goto',  bg: '#fbbf24', fg: '#140c02' },
    { label: 'magic', bg: '#fcd34d', fg: '#140c02' },
    { label: 'hack',  bg: '#fde68a', fg: '#140c02' },
  ],
  dmg: [
    { label: 'var',   bg: '#11220c', fg: '#e4efc4' },
    { label: 'TODO',  bg: '#1c3812', fg: '#e4efc4' },
    { label: 'any',   bg: '#294a1c', fg: '#e4efc4' },
    { label: 'log()', bg: '#3e5a2b', fg: '#e4efc4' },
    { label: '!imp',  bg: '#92a866', fg: '#11220c' },
    { label: 'goto',  bg: '#a4b77a', fg: '#11220c' },
    { label: 'magic', bg: '#d4e1ae', fg: '#11220c' },
    { label: 'hack',  bg: '#1c3812', fg: '#e4efc4' },
  ],
  synthwave: [
    { label: 'var',   bg: '#be185d', fg: '#ffffff' },
    { label: 'TODO',  bg: '#9333ea', fg: '#ffffff' },
    { label: 'any',   bg: '#6d28d9', fg: '#ffffff' },
    { label: 'log()', bg: '#f472b6', fg: '#1c0612' },
    { label: '!imp',  bg: '#c084fc', fg: '#140821' },
    { label: 'goto',  bg: '#22d3ee', fg: '#061a1f' },
    { label: 'magic', bg: '#38bdf8', fg: '#061722' },
    { label: 'hack',  bg: '#fde047', fg: '#1a1204' },
  ],
}

// Skin- & sky-paired procedural Web Audio profiles (ambientGain <= 0.04, strictly opt-in)
export const AUDIO_PROFILES = {
  classic: {
    wave: 'square',
    sfxWave: 'triangle',
    filterHz: 1800,
    ambientGain: 0.028,
    major: [523.25, 587.33, 659.25, 783.99, 698.46, 659.25, 523.25, 440.00],
    minor: [440.00, 493.88, 523.25, 659.25, 587.33, 523.25, 493.88, 392.00],
  },
  blueprint: {
    wave: 'sine',
    sfxWave: 'sine',
    filterHz: 1400,
    ambientGain: 0.032,
    major: [392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 440.00, 392.00],
    minor: [329.63, 392.00, 493.88, 523.25, 493.88, 392.00, 369.99, 329.63],
  },
  crt: {
    wave: 'square',
    sfxWave: 'square',
    filterHz: 950,
    ambientGain: 0.024,
    major: [261.63, 329.63, 392.00, 329.63, 440.00, 392.00, 329.63, 293.66],
    minor: [220.00, 261.63, 329.63, 261.63, 349.23, 329.63, 293.66, 220.00],
  },
  dmg: {
    wave: 'pulse25',
    sfxWave: 'pulse25',
    filterHz: 2200,
    ambientGain: 0.026,
    major: [523.25, 659.25, 783.99, 1046.50, 783.99, 659.25, 587.33, 523.25],
    minor: [440.00, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 440.00],
  },
  synthwave: {
    wave: 'sawpair',
    sfxWave: 'sawtooth',
    filterHz: 1100,
    ambientGain: 0.028,
    major: [261.63, 329.63, 392.00, 493.88, 440.00, 392.00, 329.63, 293.66],
    minor: [220.00, 261.63, 329.63, 392.00, 349.23, 329.63, 261.63, 246.94],
  },
}
