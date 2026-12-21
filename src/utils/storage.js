// Safe localStorage / sessionStorage helpers with in-memory fallback
// Prevents SecurityError, QuotaExceededError, or corrupted JSON from crashing the app.

const localMem = new Map()
const sessionMem = new Map()

export function storageGet(key, fallback = null) {
  try {
    const val = window.localStorage.getItem(key)
    return val !== null ? val : (localMem.has(key) ? localMem.get(key) : fallback)
  } catch {
    return localMem.has(key) ? localMem.get(key) : fallback
  }
}

export function storageSet(key, value) {
  const str = String(value)
  localMem.set(key, str)
  try {
    window.localStorage.setItem(key, str)
  } catch {
    // In-memory fallback already updated
  }
}

export function sessionGet(key, fallback = null) {
  try {
    const val = window.sessionStorage.getItem(key)
    return val !== null ? val : (sessionMem.has(key) ? sessionMem.get(key) : fallback)
  } catch {
    return sessionMem.has(key) ? sessionMem.get(key) : fallback
  }
}

export function sessionSet(key, value) {
  const str = String(value)
  sessionMem.set(key, str)
  try {
    window.sessionStorage.setItem(key, str)
  } catch {
    // In-memory fallback already updated
  }
}

export function storageGetJSON(key, fallback, validator = null) {
  const raw = storageGet(key, null)
  if (raw === null) return fallback
  try {
    const parsed = JSON.parse(raw)
    if (validator && !validator(parsed)) return fallback
    return parsed
  } catch {
    return fallback
  }
}

export function storageSetJSON(key, value) {
  try {
    storageSet(key, JSON.stringify(value))
  } catch {
    // Ignore serialization errors
  }
}

export function storageGetNumber(key, fallback = 0, { min = 0, max = null } = {}) {
  const raw = storageGet(key, null)
  if (raw === null || raw === '') return fallback
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  if (min !== null && n < min) return fallback
  if (max !== null && n > max) return max
  return n
}
