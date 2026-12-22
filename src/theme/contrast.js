// Shared WCAG 2.1 AA contrast & auto-fix math — pure ESM, zero DOM globals.
// Used by both scripts/verify-contrast.mjs (build gate) and DisplayProperties Theme Studio v3.

export function isValidHex(hex) {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim())
}

export function parseHex(hex) {
  const clean = String(hex || '').replace('#', '').trim()
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`Invalid hex color: ${hex}`)
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

export function parseColor(str) {
  const s = String(str || '').trim()
  if (s.startsWith('#')) {
    const [r, g, b] = parseHex(s)
    return { r, g, b, a: 1 }
  }
  const m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i)
  if (m) {
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) }
  }
  throw new Error(`Unsupported color format: ${str}`)
}

function channelToLinear(c) {
  const v = c / 255
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

export function relativeLuminance(color) {
  const { r, g, b } = typeof color === 'string' ? parseColor(color) : color
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b)
}

export function compositeOver(fgColor, bgHex) {
  const fg = parseColor(fgColor)
  const bg = parseColor(bgHex)
  const a = fg.a
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  }
}

export function rgbToHex({ r, g, b }) {
  const to = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

export function contrastRatio(fg, bg, alpha = 1) {
  const parsedFg = parseColor(fg)
  const effectiveFg = alpha < 1 || parsedFg.a < 1
    ? compositeOver(`rgba(${parsedFg.r},${parsedFg.g},${parsedFg.b},${parsedFg.a * alpha})`, bg)
    : parsedFg
  const L1 = relativeLuminance(effectiveFg)
  const L2 = relativeLuminance(bg)
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
}

export function pickOnInk(bgHex) {
  const white = contrastRatio('#ffffff', bgHex)
  const dark = contrastRatio('#0c0a08', bgHex)
  return white >= dark ? '#ffffff' : '#0c0a08'
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [h / 6, s, l]
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = l * 255
    return { r: v, g: v, b: v }
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const hue2rgb = (t) => {
    let x = t
    if (x < 0) x += 1
    if (x > 1) x -= 1
    if (x < 1 / 6) return p + (q - p) * 6 * x
    if (x < 1 / 2) return q
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6
    return p
  }
  return {
    r: hue2rgb(h + 1 / 3) * 255,
    g: hue2rgb(h) * 255,
    b: hue2rgb(h - 1 / 3) * 255,
  }
}

// Shift lightness in minimal steps until fgHex reaches >= minRatio against every bgHex in bgList.
export function autoFixToAA(fgHex, bgList, minRatio = 4.6) {
  const bgs = Array.isArray(bgList) ? bgList : [bgList]
  const passes = (hex) => bgs.every(bg => contrastRatio(hex, bg) >= minRatio)
  if (passes(fgHex)) return fgHex.toLowerCase()

  const [r, g, b] = parseHex(fgHex)
  const [h, s, l] = rgbToHsl(r, g, b)
  const avgBgLum = bgs.reduce((acc, bg) => acc + relativeLuminance(bg), 0) / bgs.length
  const dir = avgBgLum > 0.5 ? -1 : 1

  for (let step = 1; step <= 100; step++) {
    const nextL = Math.max(0.04, Math.min(0.96, l + dir * step * 0.01))
    const cand = rgbToHex(hslToRgb(h, s, nextL))
    if (passes(cand)) return cand
  }
  return dir < 0 ? '#111111' : '#f8fafc'
}
