import { storageGetJSON, storageGetNumber, storageSet, storageSetJSON } from './storage'

const KEY = 'portfolio-coins'
const PALETTES_KEY = 'unlocked-palettes'
const SKINS_KEY = 'unlocked-skins'

export const getCoins = () => storageGetNumber(KEY, 0, { min: 0 })

export const addCoins = (n) => {
  const delta = Number(n)
  const current = getCoins()
  if (!Number.isFinite(delta)) return current
  const next = Math.max(0, Math.floor(current + delta))
  storageSet(KEY, next)
  window.dispatchEvent(new CustomEvent('coins-update', { detail: next }))
  return next
}

// Atomic spend check against live storage — returns new balance or null if insufficient funds
export const spendCoins = (cost) => {
  const amt = Number(cost)
  if (!Number.isFinite(amt) || amt < 0) return null
  const current = getCoins()
  if (current < amt) return null
  return addCoins(-amt)
}

export const getUnlockedPalettes = () =>
  storageGetJSON(PALETTES_KEY, [], Array.isArray).filter(x => typeof x === 'string')

export const getUnlockedSkins = () =>
  storageGetJSON(SKINS_KEY, [], Array.isArray).filter(x => typeof x === 'string')

export const unlockPalette = (id, cost = 50) => {
  const existing = getUnlockedPalettes()
  if (existing.includes(id)) return { ok: true, balance: getCoins(), unlocked: existing }
  const next = spendCoins(cost)
  if (next === null) return { ok: false, balance: getCoins(), unlocked: existing }
  const updated = [...existing, id]
  storageSetJSON(PALETTES_KEY, updated)
  window.dispatchEvent(new Event('palette-unlocked'))
  return { ok: true, balance: next, unlocked: updated }
}

export const unlockSkin = (id, cost = 50) => {
  const existing = getUnlockedSkins()
  if (existing.includes(id)) return { ok: true, balance: getCoins(), unlocked: existing }
  const next = spendCoins(cost)
  if (next === null) return { ok: false, balance: getCoins(), unlocked: existing }
  const updated = [...existing, id]
  storageSetJSON(SKINS_KEY, updated)
  window.dispatchEvent(new Event('skin-unlocked'))
  return { ok: true, balance: next, unlocked: updated }
}
