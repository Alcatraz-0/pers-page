import assert from 'node:assert/strict'
import { loadInitialThemeState, resolveEffectiveTheme, transitionPreview, computeCanvasTheme } from '../src/theme/resolveTheme.js'

const mem = (obj = {}) => (k, fb = null) => (k in obj ? obj[k] : fb)

// 1. Legacy migration from theme/palette-light/palette-dark
const mig = loadInitialThemeState({
  readLocal: mem({ theme: 'light', 'palette-light': 'arcade', 'palette-dark': 'cyberpunk' }),
  readSession: mem(), search: '', now: new Date('2026-12-21T23:00:00'),
})
assert.equal(mig.persisted.mode, 'light')
assert.equal(mig.persisted.skyAuto, false)
assert.equal(mig.persisted.skyId, 'day')
assert.equal(mig.persisted.paletteLight, 'arcade')
assert.equal(mig.persisted.paletteDark, 'cyberpunk')

// 2. Fresh visit uses clock skyAuto=true
const fresh = loadInitialThemeState({
  readLocal: mem(), readSession: mem(), search: '', now: new Date('2026-12-21T13:00:00'),
})
assert.equal(fresh.persisted.skyAuto, true)
assert.equal(fresh.persisted.skyId, 'day')
assert.equal(fresh.persisted.mode, 'light')

// 3. Corrupted theme-v2 + tampered locked skin falls back safely
const bad = loadInitialThemeState({
  readLocal: mem({ 'theme-v2': '{"v":2,"skin":"dmg","fx":null}' }),
  readSession: mem(), search: '', now: new Date('2026-12-21T22:00:00'),
})
const badRes = resolveEffectiveTheme(bad.persisted, {
  unlockedSkins: [], unlockedPalettes: [], previewSkin: null, cleanMode: false, reducedMotion: false,
})
assert.equal(badRes.activeSkinId, 'classic')
assert.equal(badRes.effectiveScanlines, 'off')

// 4. Single-mode CRT skin + auto scanlines + preview + reducedMotion override
const base = { ...fresh.persisted, skin: 'classic', mode: 'light', fx: { scanlines: 'auto', texture: true, sfx: true } }
const crtPrev = resolveEffectiveTheme(base, {
  unlockedSkins: [], unlockedPalettes: [], previewSkin: 'crt', cleanMode: false, reducedMotion: false,
})
assert.equal(crtPrev.activeSkinId, 'crt')
assert.equal(crtPrev.effectiveMode, 'dark')
assert.equal(crtPrev.effectivePalette, 'phosphor-green')
assert.equal(crtPrev.effectiveScanlines, 'subtle')
assert.equal(crtPrev.isSingleModeSkin, true)

const crtReduced = resolveEffectiveTheme(base, {
  unlockedSkins: ['crt'], unlockedPalettes: [], previewSkin: 'crt', cleanMode: false, reducedMotion: true,
})
assert.equal(crtReduced.effectiveScanlines, 'off')

// 5. Clean Mode clamps dmg/crt/synthwave to classic, keeps blueprint, never mutates persisted
const cleanDmg = resolveEffectiveTheme(
  { ...base, skin: 'dmg' },
  { unlockedSkins: ['dmg'], unlockedPalettes: [], previewSkin: null, cleanMode: true, reducedMotion: false }
)
assert.equal(cleanDmg.activeSkinId, 'classic')
assert.equal(cleanDmg.effectiveScanlines, 'off')
const cleanBp = resolveEffectiveTheme(
  { ...base, skin: 'blueprint' },
  { unlockedSkins: [], unlockedPalettes: [], previewSkin: null, cleanMode: true, reducedMotion: false }
)
assert.equal(cleanBp.activeSkinId, 'blueprint')

// 6. Synthwave skin grants default synthwave palette while active even without standalone palette unlock
const synthRes = resolveEffectiveTheme(
  { ...base, skin: 'synthwave', synthPalette: 'synthwave' },
  { unlockedSkins: ['synthwave'], unlockedPalettes: [], previewSkin: null, cleanMode: false, reducedMotion: false }
)
assert.equal(synthRes.effectivePalette, 'synthwave')
assert.ok(computeCanvasTheme(synthRes).c1.startsWith('#'))

// 7. Concurrent 10s preview transitions: superseding & stale timer token safety
const p1 = transitionPreview(null, { type: 'start', skin: 'crt', token: 1 })
const p2 = transitionPreview(p1, { type: 'start', skin: 'dmg', token: 2 })
assert.equal(p2.skin, 'dmg')
assert.equal(transitionPreview(p2, { type: 'expire', token: 1 }).skin, 'dmg', 'stale token 1 must not clear dmg preview')
assert.equal(transitionPreview(p2, { type: 'unlock', skin: 'dmg' }), null)
assert.equal(transitionPreview(p2, { type: 'clean' }), null)

console.log('test-theme-resolver: ALL PASS')
