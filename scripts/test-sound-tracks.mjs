import assert from 'node:assert/strict'
import { SOUND_TRACKS } from '../src/utils/soundTracks.js'
import { getAmbientTrack, setAmbientTrack, getAmbientVolume, setAmbientVolume, getFrequencyBins } from '../src/utils/sound.js'

assert.equal(SOUND_TRACKS.length, 5)
for (const t of SOUND_TRACKS) {
  assert.ok(typeof t.id === 'string' && typeof t.title === 'string')
  if (t.id !== 'auto') {
    assert.ok(t.bpm >= 70 && t.bpm <= 140)
    assert.ok(Array.isArray(t.melody) && t.melody.length >= 6)
    assert.ok(t.melody.every(f => Number.isFinite(f) && f > 50))
  }
}

assert.equal(setAmbientTrack('cartridge'), true)
assert.equal(getAmbientTrack().id, 'cartridge')
assert.equal(setAmbientTrack('__proto__'), false)
assert.equal(setAmbientTrack('auto'), true)

assert.equal(setAmbientVolume(2.5), 1)
assert.equal(setAmbientVolume(-1), 0)
assert.equal(setAmbientVolume(0.75), 0.75)
assert.equal(getAmbientVolume(), 0.75)

const bins = getFrequencyBins(16)
assert.equal(bins.length, 16)
assert.ok(bins.every(v => v === 0))

console.log('test-sound-tracks: ALL PASS')
