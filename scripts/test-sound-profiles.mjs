import assert from 'node:assert/strict'
import { SKIN_IDS, SKY_IDS } from '../src/theme/registry.js'
import { setAudioProfile, getAudioProfile, playClick, isAmbientPlaying } from '../src/utils/sound.js'

// 1. Every skin × sky resolves valid timbre, bpm, and scale without instantiating AudioContext
for (const skin of SKIN_IDS) {
  for (const skyId of SKY_IDS) {
    setAudioProfile({ skin, skyId, sfxEnabled: true })
    const p = getAudioProfile()
    assert.equal(p.skin, skin)
    assert.equal(p.skyId, skyId)
    assert.ok(p.bpm === 96 || p.bpm === 72)
    assert.ok(Array.isArray(p.melody) && p.melody.length >= 6)
    assert.ok(p.ambientGain <= 0.04)
    assert.equal(isAmbientPlaying(), false, 'setAudioProfile must never autoplay ambient')
  }
}

// 2. Day skies use bright major 96 BPM; night/storm skies use cozy minor 72 BPM
setAudioProfile({ skin: 'classic', skyId: 'day', sfxEnabled: true })
assert.equal(getAudioProfile().bpm, 96)
setAudioProfile({ skin: 'classic', skyId: 'storm', sfxEnabled: true })
assert.equal(getAudioProfile().bpm, 72)

// 3. sfxEnabled: false makes UI SFX a safe no-op even without window.AudioContext
setAudioProfile({ skin: 'dmg', skyId: 'night', sfxEnabled: false })
assert.doesNotThrow(() => playClick())

console.log('test-sound-profiles: ALL PASS')
