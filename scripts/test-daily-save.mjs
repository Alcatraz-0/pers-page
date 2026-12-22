import assert from 'node:assert/strict'
import { getUtcDayKey, pickDailyIndex, exportSaveCode, importSaveCode } from '../src/utils/dailySeed.js'

const d1 = new Date('2026-12-22T01:00:00Z')
const d2 = new Date('2026-12-22T23:59:00Z')
assert.equal(getUtcDayKey(d1), '2026-12-22')
assert.equal(pickDailyIndex(8, d1), pickDailyIndex(8, d2), 'Same UTC day must pick identical daily index')
assert.ok(pickDailyIndex(8, d1) >= 0 && pickDailyIndex(8, d1) < 8)

const code = exportSaveCode({
  coins: 275,
  unlockedSkins: ['crt', 'dmg', 'bogus-skin'],
  unlockedPalettes: ['synthwave', 'bogus-pal'],
  seenAchievements: ['projects', 'snake-charmer'],
})
assert.ok(code.startsWith('AM1.'))

const parsed = importSaveCode(code)
assert.equal(parsed.ok, true)
assert.deepEqual(parsed.data, {
  coins: 275,
  unlockedSkins: ['crt', 'dmg'],
  unlockedPalettes: ['synthwave'],
  seenAchievements: ['projects', 'snake-charmer'],
})

// Tampered checksum rejected
const tampered = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0')
assert.equal(importSaveCode(tampered).ok, false)
assert.equal(importSaveCode('NOT_A_SAVE').ok, false)

console.log('test-daily-save: ALL PASS')
