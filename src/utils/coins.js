import { storageGetJSON, storageGetNumber, storageSet } from './storage'

const KEY = 'portfolio-coins'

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
  storageGetJSON('unlocked-palettes', [], Array.isArray).filter(x => typeof x === 'string')
