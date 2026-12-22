import {
  storageGetJSON,
  storageGet,
  storageGetNumber,
  storageSet,
  storageSetJSON,
} from './storage.js'

const COINS_KEY = 'portfolio-coins'
const UNLOCKED_KEY = 'unlocked-companions'
const ACTIVE_KEY = 'active-companion'

export const COMPANIONS = [
  {
    id: 'explorer',
    label: 'EXPLORER',
    cost: 0,
    description: 'Classic retro pixel invader',
    frames: [
      [
        [0, 0, 0, 1, 1, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 0, 0],
        [0, 1, 2, 1, 1, 2, 1, 0],
        [1, 1, 3, 1, 1, 3, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 2, 0, 0, 2, 0, 0],
        [0, 1, 0, 2, 2, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 0, 1],
      ],
      [
        [0, 0, 0, 1, 1, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 0, 0],
        [0, 1, 2, 1, 1, 2, 1, 0],
        [1, 1, 3, 1, 1, 3, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 2, 0, 0, 2, 1, 0],
        [1, 0, 1, 2, 2, 1, 0, 1],
        [0, 1, 0, 0, 0, 0, 1, 0],
      ],
    ],
  },
  {
    id: 'cat',
    label: 'PIXEL CAT',
    cost: 30,
    description: 'Walking cat with animated tail',
    frames: [
      [
        [1, 0, 0, 0, 0, 1, 0, 1],
        [1, 0, 0, 0, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 3, 1, 3],
        [0, 1, 1, 1, 1, 1, 2, 1],
        [0, 0, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 2, 1, 2, 1, 0],
        [0, 0, 1, 0, 0, 0, 1, 0],
        [0, 0, 3, 0, 0, 3, 0, 0],
      ],
      [
        [0, 0, 0, 0, 0, 1, 0, 1],
        [2, 0, 0, 0, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 3, 1, 3],
        [1, 1, 1, 1, 1, 1, 2, 1],
        [0, 0, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 2, 1, 2, 1, 0],
        [0, 0, 0, 1, 0, 1, 0, 0],
        [0, 0, 0, 3, 0, 0, 3, 0],
      ],
    ],
  },
  {
    id: 'robot',
    label: 'BYTE BOT',
    cost: 45,
    description: 'Antenna bot with blinking visor',
    frames: [
      [
        [0, 0, 0, 3, 0, 0, 0, 0],
        [0, 0, 0, 2, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 0],
        [0, 1, 2, 3, 3, 2, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 2, 2, 1, 1, 0],
        [0, 0, 1, 0, 0, 1, 0, 0],
        [0, 1, 3, 0, 0, 3, 1, 0],
      ],
      [
        [0, 0, 0, 2, 0, 0, 0, 0],
        [0, 0, 0, 1, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 0],
        [0, 1, 2, 2, 2, 2, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 3, 3, 1, 1, 0],
        [0, 1, 0, 0, 0, 0, 1, 0],
        [0, 0, 3, 0, 0, 3, 0, 0],
      ],
    ],
  },
  {
    id: 'qubit',
    label: 'QUBIT ORB',
    cost: 60,
    description: 'Quantum Bloch orb with phase ring',
    frames: [
      [
        [0, 0, 0, 1, 1, 0, 2, 0],
        [0, 0, 1, 3, 1, 2, 0, 0],
        [0, 1, 1, 1, 2, 1, 1, 0],
        [0, 1, 1, 2, 3, 1, 1, 0],
        [0, 1, 2, 1, 1, 1, 1, 0],
        [0, 2, 1, 1, 1, 1, 0, 0],
        [2, 0, 0, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
      ],
      [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 2, 0, 1, 1, 0, 0, 0],
        [0, 0, 2, 1, 3, 1, 0, 0],
        [0, 1, 1, 2, 1, 1, 1, 0],
        [0, 1, 1, 3, 2, 1, 1, 0],
        [0, 1, 1, 1, 1, 2, 1, 0],
        [0, 0, 1, 1, 1, 1, 2, 0],
        [0, 0, 0, 1, 1, 0, 0, 2],
      ],
    ],
  },
]

export const COMPANION_MAP = Object.create(null)
for (const c of COMPANIONS) {
  COMPANION_MAP[c.id] = c
}

export const COMPANION_IDS = COMPANIONS.map(c => c.id)
export const FREE_COMPANION_IDS = COMPANIONS.filter(c => c.cost === 0).map(c => c.id)
export const LOCKED_COMPANION_IDS = COMPANIONS.filter(c => c.cost > 0).map(c => c.id)

const DEFAULT_COMPANION_ID = FREE_COMPANION_IDS[0] ?? 'explorer'

function readCoins() {
  return storageGetNumber(COINS_KEY, 0, { min: 0 })
}

function spendCoinsAtomic(cost) {
  const amt = Number(cost)
  if (!Number.isFinite(amt) || amt < 0) return null
  const current = readCoins()
  if (current < amt) return null
  const next = Math.max(0, Math.floor(current - amt))
  storageSet(COINS_KEY, next)
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('coins-update', { detail: next }))
  }
  return next
}

function dispatchSafe(eventName, detail) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return
  if (detail !== undefined) {
    window.dispatchEvent(new CustomEvent(eventName, { detail }))
  } else {
    window.dispatchEvent(new Event(eventName))
  }
}

export function getUnlockedCompanions() {
  const saved = storageGetJSON(UNLOCKED_KEY, [], Array.isArray)
    .filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(COMPANION_MAP, id))
  return Array.from(new Set([...FREE_COMPANION_IDS, ...saved]))
}

export function getActiveCompanion() {
  const active = storageGet(ACTIVE_KEY, DEFAULT_COMPANION_ID)
  if (typeof active !== 'string' || !Object.prototype.hasOwnProperty.call(COMPANION_MAP, active)) {
    return DEFAULT_COMPANION_ID
  }
  const unlocked = getUnlockedCompanions()
  return unlocked.includes(active) ? active : DEFAULT_COMPANION_ID
}

export function setActiveCompanion(id) {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(COMPANION_MAP, id)) {
    return false
  }
  const unlocked = getUnlockedCompanions()
  if (!unlocked.includes(id)) return false
  storageSet(ACTIVE_KEY, id)
  dispatchSafe('companion-change', id)
  return true
}

export function unlockCompanion(id) {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(COMPANION_MAP, id)) {
    return { ok: false, balance: readCoins(), unlocked: getUnlockedCompanions() }
  }
  const existing = getUnlockedCompanions()
  if (existing.includes(id)) {
    return { ok: true, balance: readCoins(), unlocked: existing }
  }
  const cost = COMPANION_MAP[id].cost
  const next = spendCoinsAtomic(cost)
  if (next === null) {
    return { ok: false, balance: readCoins(), unlocked: existing }
  }
  const updated = Array.from(new Set([...existing, id]))
  storageSetJSON(UNLOCKED_KEY, updated)
  dispatchSafe('companion-unlocked', id)
  return { ok: true, balance: next, unlocked: updated }
}
