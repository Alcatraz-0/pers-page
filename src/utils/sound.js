// Web Audio sound utilities — zero assets required, skin- & sky-paired procedural synthesis.
// Pure ESM import of AUDIO_PROFILES/SKY_MAP so Node tests can verify profiles without AudioContext.
import { AUDIO_PROFILES, SKY_MAP } from '../theme/registry.js'

const BRIGHT_SKIES = new Set(['day', 'afternoon', 'dawn'])

let actx = null
let masterFilter = null
let pulse25Wave = null
let profile = { skin: 'classic', skyId: 'night', sfxEnabled: true }

function getCtx() {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  if (!actx) {
    actx = new Ctor()
    masterFilter = actx.createBiquadFilter()
    masterFilter.type = 'lowpass'
    masterFilter.frequency.value = AUDIO_PROFILES[profile.skin]?.filterHz ?? 1800
    masterFilter.connect(actx.destination)
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {})
  return actx
}

function getPulse25Wave(ac) {
  if (pulse25Wave) return pulse25Wave
  // Fourier coefficients for a 25% duty-cycle pulse wave (Game Boy DMG-01 timbre)
  const harmonics = 16
  const real = new Float32Array(harmonics)
  const imag = new Float32Array(harmonics)
  for (let n = 1; n < harmonics; n++) {
    real[n] = 0
    imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25)
  }
  pulse25Wave = ac.createPeriodicWave(real, imag)
  return pulse25Wave
}

function applyWave(osc, ac, wave) {
  if (wave === 'pulse25') {
    osc.setPeriodicWave(getPulse25Wave(ac))
  } else if (wave === 'sawpair') {
    osc.type = 'sawtooth'
  } else {
    osc.type = wave
  }
}

function resolveProfileState(next) {
  const skin = next?.skin && Object.hasOwn(AUDIO_PROFILES, next.skin) ? next.skin : 'classic'
  const skyId = next?.skyId && Object.hasOwn(SKY_MAP, next.skyId) ? next.skyId : 'night'
  const spec = AUDIO_PROFILES[skin]
  const bright = BRIGHT_SKIES.has(skyId)
  return {
    skin,
    skyId,
    sfxEnabled: next?.sfxEnabled !== false,
    bpm: bright ? 96 : 72,
    wave: spec.wave,
    sfxWave: spec.sfxWave,
    filterHz: spec.filterHz,
    ambientGain: Math.min(0.04, spec.ambientGain),
    melody: bright ? spec.major : spec.minor,
  }
}

export function setAudioProfile(next) {
  profile = {
    skin: next?.skin && Object.hasOwn(AUDIO_PROFILES, next.skin) ? next.skin : profile.skin,
    skyId: next?.skyId && Object.hasOwn(SKY_MAP, next.skyId) ? next.skyId : profile.skyId,
    sfxEnabled: typeof next?.sfxEnabled === 'boolean' ? next.sfxEnabled : profile.sfxEnabled,
  }
  if (masterFilter && actx) {
    const hz = AUDIO_PROFILES[profile.skin]?.filterHz ?? 1800
    try { masterFilter.frequency.setTargetAtTime(hz, actx.currentTime, 0.08) } catch {}
  }
}

export function getAudioProfile() {
  return resolveProfileState(profile)
}

function note(freq, waveOverride, dur, vol = 0.05, when = 0) {
  if (!profile.sfxEnabled) return
  try {
    const ac = getCtx()
    if (!ac) return
    const t = ac.currentTime + when
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.connect(gain)
    gain.connect(masterFilter || ac.destination)
    applyWave(osc, ac, waveOverride || resolveProfileState(profile).sfxWave)
    osc.frequency.value = freq
    gain.gain.setValueAtTime(Math.min(0.07, vol), t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.start(t)
    osc.stop(t + dur + 0.015)
  } catch {}
}

export const playClick    = () => note(660, null, 0.06, 0.04)
export const playCoin     = () => { note(523, null, 0.08, 0.05, 0); note(659, null, 0.1, 0.05, 0.09); note(784, null, 0.14, 0.05, 0.18) }
export const playSuccess  = () => [523, 659, 784, 1047].forEach((f, i) => note(f, null, 0.1, 0.05, i * 0.08))
export const playGameOver = () => [440, 392, 349, 294].forEach((f, i) => note(f, null, 0.18, 0.05, i * 0.11))
export const playEat      = () => note(880, null, 0.04, 0.035)
export const playBlip     = (freq = 440) => note(freq, null, 0.05, 0.035)

// Skin-aware unlock chime (Game Boy 2-tone pulse chime on DMG, warm chord on Synthwave)
export function playUnlockChime() {
  if (!profile.sfxEnabled) return
  if (profile.skin === 'dmg') {
    note(1046.5, 'pulse25', 0.09, 0.05, 0)
    note(2093.0, 'pulse25', 0.24, 0.05, 0.09)
  } else if (profile.skin === 'synthwave') {
    [261.63, 329.63, 392.00, 493.88].forEach((f, i) => note(f, 'sawtooth', 0.36, 0.032, i * 0.05))
  } else if (profile.skin === 'blueprint') {
    [392.00, 493.88, 587.33, 783.99].forEach((f, i) => note(f, 'sine', 0.24, 0.04, i * 0.07))
  } else {
    playSuccess()
  }
}

// ── Ambient procedural loop (strictly opt-in, <= 0.04 gain, lowpass filtered) ──
let ambientNodes = []
let ambientTimer = null
let ambientActive = false

export function isAmbientPlaying() {
  return ambientActive
}

function playAmbientNote(freq, dur, when, p) {
  try {
    const ac = getCtx()
    if (!ac) return
    const t = ac.currentTime + when
    const gain = ac.createGain()
    gain.connect(masterFilter || ac.destination)
    const vol = Math.min(0.04, p.ambientGain)
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.92)

    const oscA = ac.createOscillator()
    applyWave(oscA, ac, p.wave)
    oscA.frequency.value = freq
    oscA.connect(gain)
    oscA.onended = () => { ambientNodes = ambientNodes.filter(n => n !== oscA) }
    oscA.start(t)
    oscA.stop(t + dur + 0.02)
    ambientNodes.push(oscA)

    if (p.wave === 'sawpair') {
      const oscB = ac.createOscillator()
      oscB.type = 'sawtooth'
      oscB.frequency.value = freq * 1.005
      oscB.connect(gain)
      oscB.onended = () => { ambientNodes = ambientNodes.filter(n => n !== oscB) }
      oscB.start(t)
      oscB.stop(t + dur + 0.02)
      ambientNodes.push(oscB)
    }
  } catch {}
}

function scheduleLoop() {
  if (!ambientActive) return
  const p = resolveProfileState(profile)
  const beat = 60 / p.bpm
  const dur = beat * 0.8
  p.melody.forEach((freq, i) => playAmbientNote(freq, dur, i * beat, p))
  ambientTimer = setTimeout(scheduleLoop, p.melody.length * beat * 1000)
}

export function startAmbient() {
  if (ambientActive) return
  if (typeof window === 'undefined') return
  ambientActive = true
  getCtx()
  scheduleLoop()
}

export function stopAmbient() {
  ambientActive = false
  if (ambientTimer) { clearTimeout(ambientTimer); ambientTimer = null }
  ambientNodes.forEach(n => { try { n.stop() } catch {} })
  ambientNodes = []
}
