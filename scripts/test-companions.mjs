import assert from 'node:assert/strict'
import { storageSet } from '../src/utils/storage.js'
import {
  COMPANIONS,
  COMPANION_MAP,
  COMPANION_IDS,
  FREE_COMPANION_IDS,
  LOCKED_COMPANION_IDS,
  getUnlockedCompanions,
  getActiveCompanion,
  setActiveCompanion,
  unlockCompanion,
} from '../src/utils/companions.js'

// 1. Companion list and IDs
assert.equal(COMPANIONS.length, 4, 'Expected 4 companions')
assert.deepEqual(COMPANION_IDS, ['explorer', 'cat', 'robot', 'qubit'])
assert.deepEqual(FREE_COMPANION_IDS, ['explorer'])
assert.deepEqual(LOCKED_COMPANION_IDS, ['cat', 'robot', 'qubit'])

// 2. Costs
assert.equal(COMPANION_MAP.explorer.cost, 0)
assert.equal(COMPANION_MAP.cat.cost, 30)
assert.equal(COMPANION_MAP.robot.cost, 45)
assert.equal(COMPANION_MAP.qubit.cost, 60)

// 3. Prototype safety
assert.equal(Object.getPrototypeOf(COMPANION_MAP), null, 'COMPANION_MAP must have null prototype')
assert.equal(COMPANION_MAP.__proto__, undefined)
assert.equal(COMPANION_MAP.toString, undefined)
assert.equal(COMPANION_MAP.constructor, undefined)

// 4. Sprite frames validation: 2 frames, 8 rows x 8 cols, values strictly in 0..3
for (const c of COMPANIONS) {
  assert.equal(typeof c.id, 'string')
  assert.equal(typeof c.label, 'string')
  assert.ok(Array.isArray(c.frames) && c.frames.length === 2, `${c.id} must have 2 walk frames`)
  for (let f = 0; f < c.frames.length; f++) {
    const frame = c.frames[f]
    assert.ok(Array.isArray(frame) && frame.length === 8, `${c.id} frame ${f} must have 8 rows`)
    let nonZero = 0
    for (let r = 0; r < 8; r++) {
      const row = frame[r]
      assert.ok(Array.isArray(row) && row.length === 8, `${c.id} frame ${f} row ${r} must have length 8`)
      for (let col = 0; col < 8; col++) {
        const px = row[col]
        assert.ok(Number.isInteger(px) && px >= 0 && px <= 3, `${c.id} frame ${f}[${r}][${col}] invalid value ${px}`)
        if (px > 0) nonZero++
      }
    }
    assert.ok(nonZero > 0, `${c.id} frame ${f} must not be empty`)
  }
  assert.notDeepEqual(c.frames[0], c.frames[1], `${c.id} frames should animate`)
}

// 5. Storage / unlock / active behavior (runs in Node without window)
assert.deepEqual(getUnlockedCompanions(), ['explorer'])
assert.equal(getActiveCompanion(), 'explorer')
assert.equal(setActiveCompanion('cat'), false, 'Cannot equip locked companion')
assert.equal(setActiveCompanion('__proto__'), false, 'Cannot equip prototype key')
assert.equal(setActiveCompanion('explorer'), true)

// Insufficient funds
storageSet('portfolio-coins', 20)
const failRes = unlockCompanion('cat')
assert.equal(failRes.ok, false)
assert.equal(failRes.balance, 20)
assert.deepEqual(failRes.unlocked, ['explorer'])

// Sufficient funds
storageSet('portfolio-coins', 50)
const okRes = unlockCompanion('cat')
assert.equal(okRes.ok, true)
assert.equal(okRes.balance, 20)
assert.ok(okRes.unlocked.includes('cat'))
assert.equal(setActiveCompanion('cat'), true)
assert.equal(getActiveCompanion(), 'cat')

// Idempotent unlock
const dupRes = unlockCompanion('cat')
assert.equal(dupRes.ok, true)
assert.equal(dupRes.balance, 20)

console.log('test-companions: ALL PASS')
