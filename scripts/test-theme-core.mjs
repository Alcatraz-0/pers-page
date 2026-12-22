import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {
  SKINS, SKIN_IDS, PALETTES, MIXABLE_PALETTE_IDS,
  SKY_STATES, SKY_IDS, UPGRADES, TILE_2048_RAMPS, BREAKOUT_BRICKS, AUDIO_PROFILES,
} from '../src/theme/registry.js'
import { contrastRatio, relativeLuminance } from './verify-contrast.mjs'

// 1. Registry shape & policies
assert.deepEqual(SKIN_IDS, ['classic', 'blueprint', 'crt', 'dmg', 'synthwave'])
assert.equal(SKINS.classic.cost, 0)
assert.equal(SKINS.blueprint.cost, 0)
assert.equal(SKINS.crt.cost, 50)
assert.equal(SKINS.dmg.cost, 75)
assert.equal(SKINS.synthwave.cost, 75)
assert.equal(SKINS.crt.defaultScanlines, 'subtle')
assert.deepEqual(SKINS.crt.allowedPalettes, ['phosphor-green', 'phosphor-amber'])
assert.deepEqual(SKINS.synthwave.allowedPalettes, ['synthwave', 'aurora', 'neon', 'cyberpunk'])
assert.equal(SKINS.dmg.palettePolicy, 'locked')
assert.equal(MIXABLE_PALETTE_IDS.length, 12)
assert.equal(PALETTES['phosphor-green'].mixable, false)
assert.equal(PALETTES['phosphor-amber'].mixable, false)
assert.equal(PALETTES['dmg-lcd'].mixable, false)
assert.deepEqual(SKY_IDS, ['night', 'dawn', 'day', 'afternoon', 'sunset', 'evening', 'storm'])
assert.equal(SKY_STATES.length, 7)
for (const id of SKIN_IDS) assert.ok(AUDIO_PROFILES[id], `missing audio profile for ${id}`)
for (const id of SKIN_IDS) assert.ok(TILE_2048_RAMPS[id], `missing 2048 ramp for ${id}`)
assert.ok(BREAKOUT_BRICKS.default.length === 8 && UPGRADES.length >= 2)

// 2. WCAG math spot checks
assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01)
assert.ok(Math.abs(contrastRatio('#1a1612', '#f5f0e8') - 15.86) < 0.2)
assert.ok(relativeLuminance('#ffffff') === 1 && relativeLuminance('#000000') === 0)

// 3. Generated tokens.css has zero !important and defines all 5 skins & 7 skies
const css = fs.readFileSync('src/theme/tokens.css', 'utf8')
assert.ok(!css.includes('!important'), 'tokens.css must contain zero !important')
for (const id of SKIN_IDS) assert.ok(css.includes(`[data-skin="${id}"]`) || id === 'classic')
for (const id of SKY_IDS) assert.ok(css.includes(`[data-sky="${id}"]`))

// 4. Generated public/theme-init.js handles corrupted storage, locked skin tampering, ?clean=1, and Storage throws
const initSrc = fs.readFileSync('public/theme-init.js', 'utf8')
function runInit({ storage = {}, session = {}, search = '', throwStorage = false, reduced = false } = {}) {
  const attrs = {}
  const sandbox = {
    window: {
      location: { search },
      matchMedia: () => ({ matches: reduced }),
      localStorage: {
        getItem: (k) => { if (throwStorage) throw new Error('SecurityError'); return k in storage ? storage[k] : null },
      },
      sessionStorage: {
        getItem: (k) => { if (throwStorage) throw new Error('SecurityError'); return k in session ? session[k] : null },
      },
    },
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v } } },
  }
  vm.runInNewContext(initSrc, sandbox)
  return attrs
}
// Corrupted JSON + SecurityError do not crash
assert.equal(runInit({ storage: { 'theme-v2': '{bad json' } })['data-skin'], 'classic')
assert.equal(runInit({ throwStorage: true })['data-skin'], 'classic')
// Tampered locked skin without unlocked-skins entry reverts to classic
assert.equal(
  runInit({ storage: { 'theme-v2': JSON.stringify({ v: 2, skin: 'dmg', mode: 'light' }) } })['data-skin'],
  'classic'
)
// Owned CRT skin with fx.scanlines='auto' sets subtle scanlines, forced off under reduced motion
const crtAttrs = runInit({
  storage: {
    'theme-v2': JSON.stringify({ v: 2, skin: 'crt', mode: 'dark', fx: { scanlines: 'auto', texture: true } }),
    'unlocked-skins': JSON.stringify(['crt']),
  },
})
assert.equal(crtAttrs['data-skin'], 'crt')
assert.equal(crtAttrs['data-fx-scanlines'], 'subtle')
const crtReduced = runInit({
  storage: {
    'theme-v2': JSON.stringify({ v: 2, skin: 'crt', mode: 'dark', fx: { scanlines: 'auto', texture: true } }),
    'unlocked-skins': JSON.stringify(['crt']),
  },
  reduced: true,
})
assert.equal(crtReduced['data-fx-scanlines'], 'off')
// ?clean=1 clamps stylized dmg to classic and forces scanlines off
const cleanAttrs = runInit({
  storage: {
    'theme-v2': JSON.stringify({ v: 2, skin: 'dmg', mode: 'light', fx: { scanlines: 'retro', texture: true } }),
    'unlocked-skins': JSON.stringify(['dmg']),
  },
  search: '?clean=1',
})
assert.equal(cleanAttrs['data-mode'], 'clean')
assert.equal(cleanAttrs['data-skin'], 'classic')
assert.equal(cleanAttrs['data-fx-scanlines'], 'off')

// Legacy migration in theme-init.js
const legAttrs = runInit({
  storage: { theme: 'light', 'palette-light': 'arcade' },
})
assert.equal(legAttrs['data-theme'], 'light')
assert.equal(legAttrs['data-palette'], 'arcade')
assert.equal(legAttrs['data-sky'], 'day')

console.log('test-theme-core: ALL PASS')
