// Shareable URL hash codec (#theme=v3.<base64url>) — pure ESM, zero DOM globals.
import { SKINS, PALETTES, SKY_IDS } from './registry.js'
import { isValidHex } from './contrast.js'

const PREFIX = 'theme=v3.'

function toBase64Url(str) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64url')
  }
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  bytes.forEach(b => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(b64) {
  if (!/^[A-Za-z0-9_-]{4,240}$/.test(b64)) return null
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64url').toString('utf8')
  }
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4)
  const bin = atob(padded)
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeShareHash({ skin, mode, palette, skyId, customC1, customC2 } = {}) {
  const payload = {}
  if (skin && Object.hasOwn(SKINS, skin)) payload.s = skin
  if (mode === 'light' || mode === 'dark') payload.m = mode
  if (palette && Object.hasOwn(PALETTES, palette)) payload.p = palette
  if (skyId && SKY_IDS.includes(skyId)) payload.k = skyId
  if (isValidHex(customC1)) payload.c1 = customC1.toLowerCase()
  if (isValidHex(customC2)) payload.c2 = customC2.toLowerCase()
  return `#${PREFIX}${toBase64Url(JSON.stringify(payload))}`
}

export function decodeShareHash(hashStr) {
  const clean = String(hashStr || '').replace(/^#/, '').trim()
  if (!clean.startsWith(PREFIX)) return null
  try {
    const raw = fromBase64Url(clean.slice(PREFIX.length))
    if (!raw) return null
    const obj = JSON.parse(raw)
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
    const out = {}
    if (typeof obj.s === 'string' && Object.hasOwn(SKINS, obj.s)) out.skin = obj.s
    if (obj.m === 'light' || obj.m === 'dark') out.mode = obj.m
    if (typeof obj.p === 'string' && Object.hasOwn(PALETTES, obj.p)) out.palette = obj.p
    if (typeof obj.k === 'string' && SKY_IDS.includes(obj.k)) out.skyId = obj.k
    if (isValidHex(obj.c1)) out.customC1 = obj.c1.toLowerCase()
    if (isValidHex(obj.c2)) out.customC2 = obj.c2.toLowerCase()
    return Object.keys(out).length > 0 ? out : null
  } catch {
    return null
  }
}
