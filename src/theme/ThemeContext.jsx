import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react'
import { flushSync } from 'react-dom'
import {
  SKINS, FREE_SKIN_IDS, PALETTES, FREE_PALETTE_IDS, SKY_MAP,
} from './registry'
import { skyIdFromSolar } from './solarSky'
import {
  loadInitialThemeState, resolveEffectiveTheme, transitionPreview, computeCanvasTheme,
} from './resolveTheme'
import { isValidHex, pickOnInk } from './contrast'
import { decodeShareHash, encodeShareHash } from './shareCodec'
import { storageGet, storageSetJSON, sessionGet, sessionSet } from '../utils/storage'
import { getUnlockedPalettes, getUnlockedSkins, unlockPalette, unlockSkin } from '../utils/coins'
import { setAudioProfile } from '../utils/sound'

const ThemeContext = createContext(null)
const PREVIEW_DURATION_SEC = 10

function getInitialReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function ThemeProvider({ children }) {
  const initialRef = useRef(null)
  if (initialRef.current === null) {
    initialRef.current = loadInitialThemeState({
      readLocal: storageGet,
      readSession: sessionGet,
      search: typeof window !== 'undefined' ? window.location.search : '',
      now: new Date(),
    })
  }

  const [persisted, setPersisted] = useState(initialRef.current.persisted)
  const [cleanMode, setCleanModeState] = useState(initialRef.current.cleanMode)
  const [cleanFromUrl, setCleanFromUrl] = useState(initialRef.current.cleanFromUrl)
  const [unlockedSkins, setUnlockedSkins] = useState(getUnlockedSkins)
  const [unlockedPalettes, setUnlockedPalettes] = useState(getUnlockedPalettes)
  const [reducedMotion, setReducedMotion] = useState(getInitialReducedMotion)
  const [previewState, setPreviewState] = useState(null) // { skin, token } | null
  const [previewSec, setPreviewSec] = useState(0)
  const [transitioning, setTransitioning] = useState(false)
  const [customAccent, setCustomAccentState] = useState(null) // { c1, c2 } | null
  const [weatherOverride, setWeatherOverride] = useState('auto') // 'auto' | 'snow' | 'aurora' | 'petals' | 'fireflies' | 'storm-rain' | 'clear'
  const [bloomFx, setBloomFx] = useState(false)

  const previewTokenRef = useRef(0)
  const previewTimeoutRef = useRef(null)
  const previewTickRef = useRef(null)
  const flashTimerRef = useRef(null)
  const viewTransitionRef = useRef(null)
  const persistedRef = useRef(persisted)
  persistedRef.current = persisted
  const reducedRef = useRef(reducedMotion)
  reducedRef.current = reducedMotion
  const cleanRef = useRef(cleanMode)
  cleanRef.current = cleanMode

  const clearPreviewTimers = useCallback(() => {
    clearTimeout(previewTimeoutRef.current)
    clearInterval(previewTickRef.current)
    previewTimeoutRef.current = null
    previewTickRef.current = null
  }, [])

  useEffect(() => () => {
    clearPreviewTimers()
    clearTimeout(flashTimerRef.current)
  }, [clearPreviewTimers])

  // Track live prefers-reduced-motion changes
  useEffect(() => {
    let mq
    try {
      mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    } catch {
      return undefined
    }
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  // Sync unlock lists when updated externally (e.g. CoinShop / DisplayProperties)
  useEffect(() => {
    const syncSkins = () => setUnlockedSkins(getUnlockedSkins())
    const syncPals = () => setUnlockedPalettes(getUnlockedPalettes())
    window.addEventListener('skin-unlocked', syncSkins)
    window.addEventListener('palette-unlocked', syncPals)
    return () => {
      window.removeEventListener('skin-unlocked', syncSkins)
      window.removeEventListener('palette-unlocked', syncPals)
    }
  }, [])

  // Persist theme-v2 whenever persisted state changes (never writes ?clean=1 or preview)
  const isFirstPersist = useRef(true)
  useEffect(() => {
    if (isFirstPersist.current) {
      isFirstPersist.current = false
      return
    }
    storageSetJSON('theme-v2', persisted)
  }, [persisted])

  // 60s clock tick — single source of truth for skyAuto across Hero & Footer
  useEffect(() => {
    const id = setInterval(() => {
      if (!persistedRef.current.skyAuto) return
      const nextSky = skyIdFromSolar(new Date())
      const nextDark = SKY_MAP[nextSky].dark
      const nextMode = nextDark ? 'dark' : 'light'
      setPersisted(prev => {
        if (!prev.skyAuto || (prev.skyId === nextSky && prev.mode === nextMode)) return prev
        return {
          ...prev,
          skyId: nextSky,
          mode: nextMode,
          lastDarkSky: nextDark ? nextSky : prev.lastDarkSky,
          lastLightSky: !nextDark ? nextSky : prev.lastLightSky,
        }
      })
    }, 60_000)
    return () => clearInterval(id)
  }, [])

  const resolved = useMemo(
    () => resolveEffectiveTheme(persisted, {
      unlockedSkins,
      unlockedPalettes,
      previewSkin: previewState?.skin ?? null,
      cleanMode,
      reducedMotion,
    }),
    [persisted, unlockedSkins, unlockedPalettes, previewState, cleanMode, reducedMotion],
  )

  const canvasColors = useMemo(() => computeCanvasTheme(resolved), [resolved])
  const canvasColorsRef = useRef(canvasColors)
  canvasColorsRef.current = canvasColors

  // Sync all 7 data-* attributes before paint
  useLayoutEffect(() => {
    const el = document.documentElement
    el.setAttribute('data-skin', resolved.activeSkinId)
    el.setAttribute('data-theme', resolved.effectiveMode)
    el.setAttribute('data-palette', resolved.effectivePalette)
    el.setAttribute('data-sky', resolved.skyId)
    el.setAttribute('data-fx-scanlines', resolved.effectiveScanlines)
    el.setAttribute('data-fx-texture', resolved.effectiveTexture ? 'on' : 'off')
    el.setAttribute('data-fx-bloom', bloomFx && !reducedMotion && !cleanMode ? 'on' : 'off')
    el.setAttribute('data-mode', cleanMode ? 'clean' : 'normal')
    const customVars = ['--c1', '--c2', '--on-c1', '--on-c2', '--titlebar-start', '--titlebar-end', '--on-titlebar']
    if (customAccent && resolved.canMixPalettes && !cleanMode) {
      const onC1 = pickOnInk(customAccent.c1)
      const onC2 = pickOnInk(customAccent.c2)
      el.style.setProperty('--c1', customAccent.c1)
      el.style.setProperty('--c2', customAccent.c2)
      el.style.setProperty('--on-c1', onC1)
      el.style.setProperty('--on-c2', onC2)
      el.style.setProperty('--titlebar-start', customAccent.c1)
      el.style.setProperty('--titlebar-end', customAccent.c2)
      el.style.setProperty('--on-titlebar', onC1)
    } else {
      customVars.forEach(v => el.style.removeProperty(v))
    }
    canvasColorsRef.current = canvasColors
  }, [resolved, cleanMode, canvasColors, customAccent, bloomFx, reducedMotion])

  // Sync procedural Web Audio profile without ever autoplaying ambient music
  useEffect(() => {
    setAudioProfile({
      skin: resolved.activeSkinId,
      skyId: resolved.skyId,
      sfxEnabled: resolved.effectiveSfx,
    })
  }, [resolved.activeSkinId, resolved.skyId, resolved.effectiveSfx])

  const cancelPreview = useCallback(() => {
    clearPreviewTimers()
    setPreviewState(prev => transitionPreview(prev, { type: 'cancel' }))
    setPreviewSec(0)
  }, [clearPreviewTimers])

  const startPreview = useCallback((skinId) => {
    if (!Object.hasOwn(SKINS, skinId)) return
    clearPreviewTimers()
    const token = ++previewTokenRef.current
    setPreviewState(prev => transitionPreview(prev, { type: 'start', skin: skinId, token }))
    setPreviewSec(PREVIEW_DURATION_SEC)
    previewTickRef.current = setInterval(() => {
      setPreviewSec(sec => (sec > 1 ? sec - 1 : 0))
    }, 1000)
    previewTimeoutRef.current = setTimeout(() => {
      clearPreviewTimers()
      setPreviewState(prev => transitionPreview(prev, { type: 'expire', token }))
      setPreviewSec(0)
    }, PREVIEW_DURATION_SEC * 1000)
  }, [clearPreviewTimers])

  const cancelFlash = useCallback(() => {
    clearTimeout(flashTimerRef.current)
    flashTimerRef.current = null
    try { viewTransitionRef.current?.skipTransition?.() } catch { /* noop */ }
    viewTransitionRef.current = null
    setTransitioning(false)
  }, [])

  const runFlash = useCallback((apply) => {
    cancelFlash()
    if (reducedRef.current || cleanRef.current) {
      apply()
      return
    }
    if (typeof document !== 'undefined' && typeof document.startViewTransition === 'function') {
      try {
        const vt = document.startViewTransition(() => {
          flushSync(() => apply())
        })
        viewTransitionRef.current = vt
        vt.ready?.catch(() => {})
        vt.updateCallbackDone?.catch(() => {})
        vt.finished?.catch(() => {}).finally(() => {
          if (viewTransitionRef.current === vt) viewTransitionRef.current = null
        })
        return
      } catch { /* fall back to classic flash */ }
    }
    setTransitioning(true)
    flashTimerRef.current = setTimeout(() => {
      flashTimerRef.current = null
      apply()
      setTransitioning(false)
    }, 180)
  }, [cancelFlash])

  const setSkin = useCallback((skinId) => {
    if (!Object.hasOwn(SKINS, skinId)) return false
    const owned = FREE_SKIN_IDS.includes(skinId) || getUnlockedSkins().includes(skinId)
    if (!owned) return false
    clearPreviewTimers()
    runFlash(() => {
      setPreviewState(prev => transitionPreview(prev, { type: 'unlock', skin: skinId }))
      setPreviewSec(0)
      setPersisted(prev => ({
        ...prev,
        skin: skinId,
        mode: SKINS[skinId].modes.includes(prev.mode) ? prev.mode : SKINS[skinId].modes[0],
      }))
    })
    return true
  }, [runFlash, clearPreviewTimers])

  const setMode = useCallback((nextMode, opts = {}) => {
    if (nextMode !== 'light' && nextMode !== 'dark') return
    const persistSky = opts.persist !== false
    cancelFlash()
    setPersisted(prev => {
      const nextSky = nextMode === 'dark' ? prev.lastDarkSky : prev.lastLightSky
      return {
        ...prev,
        mode: nextMode,
        skyAuto: persistSky ? false : prev.skyAuto,
        skyId: persistSky ? nextSky : prev.skyId,
      }
    })
  }, [cancelFlash])

  const toggleMode = useCallback(() => {
    if (resolved.isSingleModeSkin) return
    runFlash(() => {
      setPersisted(prev => {
        const nextMode = prev.mode === 'dark' ? 'light' : 'dark'
        return {
          ...prev,
          mode: nextMode,
          skyAuto: false,
          skyId: nextMode === 'dark' ? prev.lastDarkSky : prev.lastLightSky,
        }
      })
    })
  }, [resolved.isSingleModeSkin, runFlash])

  const setPalette = useCallback((id) => {
    if (!Object.hasOwn(PALETTES, id)) return false
    const curSkin = resolved.activeSkinId
    const skinSpec = SKINS[curSkin] ?? SKINS.classic
    if (skinSpec.palettePolicy === 'locked') return false
    setCustomAccentState(null)

    if (curSkin === 'crt') {
      if (!skinSpec.allowedPalettes.includes(id)) return false
      setPersisted(prev => ({ ...prev, crtPhosphor: id }))
      return true
    }
    if (curSkin === 'synthwave') {
      if (!skinSpec.allowedPalettes.includes(id)) return false
      const unlocked = id === 'synthwave' || id === 'cyberpunk' || getUnlockedPalettes().includes(id)
      if (!unlocked) return false
      setPersisted(prev => ({ ...prev, synthPalette: id }))
      return true
    }
    // Mixable skin (classic / blueprint)
    if (!PALETTES[id].mixable) return false
    const unlocked = FREE_PALETTE_IDS.includes(id) || getUnlockedPalettes().includes(id)
    if (!unlocked) return false
    const isDark = resolved.effectiveMode === 'dark'
    setPersisted(prev => isDark ? { ...prev, paletteDark: id } : { ...prev, paletteLight: id })
    return true
  }, [resolved.activeSkinId, resolved.effectiveMode])

  const setSky = useCallback((skyId) => {
    if (!Object.hasOwn(SKY_MAP, skyId)) return
    cancelFlash()
    const isSkyDark = SKY_MAP[skyId].dark
    setPersisted(prev => ({
      ...prev,
      skyAuto: false,
      skyId,
      mode: isSkyDark ? 'dark' : 'light',
      lastDarkSky: isSkyDark ? skyId : prev.lastDarkSky,
      lastLightSky: !isSkyDark ? skyId : prev.lastLightSky,
    }))
  }, [cancelFlash])

  const setSkyAuto = useCallback((enabled) => {
    cancelFlash()
    const next = Boolean(enabled)
    setPersisted(prev => {
      if (!next) return { ...prev, skyAuto: false }
      const timed = skyIdFromTime()
      const timedDark = SKY_MAP[timed].dark
      return {
        ...prev,
        skyAuto: true,
        skyId: timed,
        mode: timedDark ? 'dark' : 'light',
        lastDarkSky: timedDark ? timed : prev.lastDarkSky,
        lastLightSky: !timedDark ? timed : prev.lastLightSky,
      }
    })
  }, [cancelFlash])

  const setScanlines = useCallback((pref) => {
    if (!['auto', 'off', 'subtle', 'retro'].includes(pref)) return
    setPersisted(prev => ({ ...prev, fx: { ...prev.fx, scanlines: pref } }))
  }, [])

  const setTexture = useCallback((on) => {
    setPersisted(prev => ({ ...prev, fx: { ...prev.fx, texture: Boolean(on) } }))
  }, [])

  const setSfx = useCallback((on) => {
    setPersisted(prev => ({ ...prev, fx: { ...prev.fx, sfx: Boolean(on) } }))
  }, [])

  const setCleanMode = useCallback((on) => {
    cancelFlash()
    const next = Boolean(on)
    if (next) {
      clearPreviewTimers()
      setPreviewState(prev => transitionPreview(prev, { type: 'clean' }))
      setPreviewSec(0)
    }
    setCleanModeState(next)
    sessionSet('clean-mode', next ? '1' : '0')
    if (!next && cleanFromUrl) {
      setCleanFromUrl(false)
      try {
        const url = new URL(window.location.href)
        url.searchParams.delete('clean')
        window.history.replaceState({}, '', url.pathname + url.search + url.hash)
      } catch {
        // Ignore History API errors
      }
    }
  }, [cancelFlash, cleanFromUrl, clearPreviewTimers])

  const resetClassic = useCallback(() => {
    cancelFlash()
    cancelPreview()
    setCustomAccentState(null)
    setWeatherOverride('auto')
    setBloomFx(false)
    setPersisted(prev => ({
      ...prev,
      skin: 'classic',
      paletteLight: 'seafoam',
      paletteDark: 'ocean',
      fx: { ...prev.fx, scanlines: 'auto', texture: true },
    }))
  }, [cancelFlash, cancelPreview])

  const purchaseSkin = useCallback((skinId) => {
    const spec = SKINS[skinId]
    if (!spec) return { ok: false }
    const res = unlockSkin(skinId, spec.cost)
    if (res.ok) {
      cancelFlash()
      setUnlockedSkins(res.unlocked)
      clearPreviewTimers()
      setPreviewState(prev => transitionPreview(prev, { type: 'unlock', skin: skinId }))
      setPreviewSec(0)
      setPersisted(prev => ({
        ...prev,
        skin: skinId,
        mode: spec.modes.includes(prev.mode) ? prev.mode : spec.modes[0],
      }))
    }
    return res
  }, [cancelFlash, clearPreviewTimers])

  const purchasePalette = useCallback((palId) => {
    const spec = PALETTES[palId]
    if (!spec) return { ok: false }
    const res = unlockPalette(palId, spec.cost)
    if (res.ok) {
      setUnlockedPalettes(res.unlocked)
    }
    return res
  }, [])

  const setCustomAccent = useCallback((c1, c2) => {
    if (!isValidHex(c1) || !isValidHex(c2)) return false
    setCustomAccentState({ c1: c1.toLowerCase(), c2: c2.toLowerCase() })
    return true
  }, [])

  const clearCustomAccent = useCallback(() => {
    setCustomAccentState(null)
  }, [])

  const getShareUrl = useCallback(() => {
    const hash = encodeShareHash({
      skin: resolved.activeSkinId,
      mode: resolved.effectiveMode,
      palette: resolved.effectivePalette,
      skyId: resolved.skyId,
      customC1: customAccent?.c1,
      customC2: customAccent?.c2,
    })
    if (typeof window === 'undefined') return hash
    return `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`
  }, [resolved, customAccent])

  // Apply #theme=v3.<b64url> shared theme hash safely on mount (never bypasses paid skin unlocks)
  useEffect(() => {
    if (typeof window === 'undefined' || cleanRef.current) return
    const shared = decodeShareHash(window.location.hash)
    if (!shared) return
    if (shared.skin && Object.hasOwn(SKINS, shared.skin)) {
      const owned = FREE_SKIN_IDS.includes(shared.skin) || getUnlockedSkins().includes(shared.skin)
      if (owned) setPersisted(p => ({ ...p, skin: shared.skin }))
      else startPreview(shared.skin)
    }
    if (shared.mode || shared.skyId) {
      setPersisted(p => ({
        ...p,
        ...(shared.mode ? { mode: shared.mode } : {}),
        ...(shared.skyId ? { skyId: shared.skyId, skyAuto: false } : {}),
      }))
    }
    if (shared.customC1 && shared.customC2) {
      setCustomAccentState({ c1: shared.customC1, c2: shared.customC2 })
    }
  }, [startPreview])

  const preview = useMemo(
    () => (previewState ? { skin: previewState.skin, remainingSec: previewSec } : null),
    [previewState, previewSec],
  )

  const value = useMemo(() => ({
    persisted,
    resolved,
    preview,
    unlockedSkins,
    unlockedPalettes,
    reducedMotion,
    cleanMode,
    cleanFromUrl,
    transitioning,
    customAccent,
    setCustomAccent,
    clearCustomAccent,
    weatherOverride,
    setWeatherOverride,
    bloomFx,
    setBloomFx,
    getShareUrl,
    setSkin,
    setMode,
    toggleMode,
    setPalette,
    setSky,
    setSkyAuto,
    setScanlines,
    setTexture,
    setSfx,
    setCleanMode,
    startPreview,
    cancelPreview,
    resetClassic,
    purchaseSkin,
    purchasePalette,
    canvasColors,
    canvasColorsRef,
  }), [
    persisted, resolved, preview, unlockedSkins, unlockedPalettes, reducedMotion,
    cleanMode, cleanFromUrl, transitioning, customAccent, setCustomAccent,
    clearCustomAccent, weatherOverride, setWeatherOverride, bloomFx, setBloomFx, getShareUrl, setSkin, setMode, toggleMode, setPalette,
    setSky, setSkyAuto, setScanlines, setTexture, setSfx, setCleanMode, startPreview,
    cancelPreview, resetClassic, purchaseSkin, purchasePalette, canvasColors,
  ])

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}

export function useCanvasTheme() {
  const { canvasColors, canvasColorsRef, resolved, reducedMotion, cleanMode, weatherOverride } = useTheme()
  const canvasThemeKey = resolved.activeSkinId === 'crt' && resolved.effectivePalette === 'phosphor-amber'
    ? 'crt-amber'
    : resolved.activeSkinId
  const effectiveWeather = weatherOverride && weatherOverride !== 'auto'
    ? weatherOverride
    : canvasColors.skyWeather
  return {
    colors: canvasColors,
    colorsRef: canvasColorsRef,
    canvasThemeKey,
    skyId: resolved.skyId,
    skyWeather: effectiveWeather,
    skinId: resolved.activeSkinId,
    isDark: resolved.isDark,
    reducedMotion,
    cleanMode,
  }
}
