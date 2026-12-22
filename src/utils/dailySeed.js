// Deterministic UTC daily PRNG + CRC-4 validated cross-device Save Code (AM1.<b64url>.<crc4>)
// Pure ESM — zero DOM globals so Node tests and browser components share one implementation.
import { LOCKED_SKIN_IDS, LOCKED_PALETTE_IDS } from '../theme/registry.js'

export function getUtcDayKey(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

export function hashDateSeed(dayKey = getUtcDayKey()) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

export function pickDailyIndex(length, date = new Date()) {
  if (!Number.isInteger(length) || length <= 0) return 0
  return hashDateSeed(getUtcDayKey(date)) % length
}

function crc16Hex(str) {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i)
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? ((crc >>> 1) ^ 0xa001) : (crc >>> 1)
    }
  }
  return (crc & 0xffff).toString(16).padStart(4, '0')
}

function toB64Url(str) {
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64url')
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  bytes.forEach(b => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromB64Url(b64) {
  if (!/^[A-Za-z0-9_-]{4,1200}$/.test(b64)) return null
  if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64url').toString('utf8')
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4)
  const bin = atob(padded)
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

const VALID_SKINS = new Set(LOCKED_SKIN_IDS)
const VALID_PALS = new Set(LOCKED_PALETTE_IDS)

export function exportSaveCode({ coins = 0, unlockedSkins = [], unlockedPalettes = [], seenAchievements = [] } = {}) {
  const payload = {
    c: Math.max(0, Math.min(99999, Math.floor(Number(coins) || 0))),
    s: Array.isArray(unlockedSkins) ? unlockedSkins.filter(x => VALID_SKINS.has(x)) : [],
    p: Array.isArray(unlockedPalettes) ? unlockedPalettes.filter(x => VALID_PALS.has(x)) : [],
    a: Array.isArray(seenAchievements) ? seenAchievements.filter(x => typeof x === 'string').slice(0, 32) : [],
  }
  const b64 = toB64Url(JSON.stringify(payload))
  return `AM1.${b64}.${crc16Hex(b64)}`
}

export function importSaveCode(raw) {
  const clean = String(raw || '').trim()
  const parts = clean.split('.')
  if (parts.length !== 3 || parts[0] !== 'AM1') return { ok: false, error: 'Invalid save code prefix (expected AM1.)' }
  const [, b64, sig] = parts
  if (crc16Hex(b64) !== sig.toLowerCase()) return { ok: false, error: 'Checksum mismatch — save code was modified or truncated.' }
  try {
    const json = fromB64Url(b64)
    if (!json) return { ok: false, error: 'Malformed payload.' }
    const obj = JSON.parse(json)
    if (!obj || typeof obj !== 'object') return { ok: false, error: 'Corrupt save data.' }
    return {
      ok: true,
      data: {
        coins: Math.max(0, Math.min(99999, Math.floor(Number(obj.c) || 0))),
        unlockedSkins: Array.isArray(obj.s) ? [...new Set(obj.s.filter(x => VALID_SKINS.has(x)))] : [],
        unlockedPalettes: Array.isArray(obj.p) ? [...new Set(obj.p.filter(x => VALID_PALS.has(x)))] : [],
        seenAchievements: Array.isArray(obj.a) ? [...new Set(obj.a.filter(x => typeof x === 'string').slice(0, 32))] : [],
      },
    }
  } catch {
    return { ok: false, error: 'Unable to decode save code.' }
  }
}
