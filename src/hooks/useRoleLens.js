import { useCallback, useEffect, useState } from 'react'
import { normalizeRoleId, ROLE_LENS_MAP } from '../data/roles'

function readRoleFromUrl() {
  if (typeof window === 'undefined') return 'all'
  try {
    const params = new URLSearchParams(window.location.search)
    return normalizeRoleId(params.get('role'))
  } catch {
    return 'all'
  }
}

export function useRoleLens() {
  const [roleId, setRoleIdState] = useState(readRoleFromUrl)

  useEffect(() => {
    const onPop = () => setRoleIdState(readRoleFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const setRoleId = useCallback((nextRaw) => {
    const next = normalizeRoleId(nextRaw)
    setRoleIdState(next)
    try {
      const url = new URL(window.location.href)
      if (next === 'all') url.searchParams.delete('role')
      else url.searchParams.set('role', next)
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
    } catch { /* ignore history restrictions */ }
  }, [])

  return {
    roleId,
    lens: ROLE_LENS_MAP[roleId] || ROLE_LENS_MAP.all,
    setRoleId,
  }
}
