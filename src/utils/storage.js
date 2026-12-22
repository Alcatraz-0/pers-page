// Safe localStorage / sessionStorage helpers with in-memory fallback.
// In-memory maps are ONLY populated when setItem throws (e.g. SecurityError / QuotaExceededError),
// and failed-write keys are read from memory so stale storage does not override failed writes,
// while clearing normal storage keys never resurrects old values.

const localMem = new Map()
const localFailed = new Set()
const sessionMem = new Map()
const sessionFailed = new Set()

export function storageGet(key, fallback = null) {
  if (localFailed.has(key)) return localMem.get(key)
  try {
    const val = window.localStorage.getItem(key)
    return val !== null ? val : fallback
  } catch {
    return localMem.has(key) ? localMem.get(key) : fallback
  }
}

export function storageSet(key, value) {
  const str = String(value)
  try {
    window.localStorage.setItem(key, str)
    localFailed.delete(key)
    localMem.delete(key)
  } catch {
    localMem.set(key, str)
    localFailed.add(key)
  }
}

export function sessionGet(key, fallback = null) {
  if (sessionFailed.has(key)) return sessionMem.get(key)
  try {
    const val = window.sessionStorage.getItem(key)
    return val !== null ? val : fallback
  } catch {
    return sessionMem.has(key) ? sessionMem.get(key) : fallback
  }
}

export function sessionSet(key, value) {
  const str = String(value)
  try {
    window.sessionStorage.setItem(key, str)
    sessionFailed.delete(key)
    sessionMem.delete(key)
  } catch {
    sessionMem.set(key, str)
    sessionFailed.add(key)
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
  if (min !== null && n < min) return min
  if (max !== null && n > max) return max
  return n
}
