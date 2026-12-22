// Procedural chiptune track catalog for AnandAmp — pure ESM, zero external audio assets.

export const SOUND_TRACKS = [
  {
    id: 'auto',
    title: '00. SKIN & SKY ADAPTIVE',
    bpm: null, // follows active skin × sky profile
    wave: null,
    melody: null,
    bass: null,
  },
  {
    id: 'sf-dusk',
    title: '01. SAN FRANCISCO DUSK',
    bpm: 84,
    wave: 'triangle',
    melody: [261.63, 329.63, 392.00, 493.88, 523.25, 493.88, 392.00, 329.63],
    bass:   [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.00, 146.83],
  },
  {
    id: 'cartridge',
    title: '02. 8-BIT CARTRIDGE RUN',
    bpm: 118,
    wave: 'pulse25',
    melody: [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33],
    bass:   [130.81, 196.00, 164.81, 196.00, 174.61, 220.00, 146.83, 196.00],
  },
  {
    id: 'phosphor',
    title: '03. PHOSPHOR TERMINAL LOOP',
    bpm: 92,
    wave: 'square',
    melody: [220.00, 261.63, 329.63, 293.66, 261.63, 329.63, 392.00, 329.63],
    bass:   [110.00, 110.00, 130.81, 130.81, 98.00,  98.00,  164.81, 110.00],
  },
  {
    id: 'synthdrive',
    title: '04. SYNTHWAVE MIDNIGHT',
    bpm: 104,
    wave: 'sawpair',
    melody: [293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 261.63],
    bass:   [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.00, 110.00],
  },
]

export const SOUND_TRACK_MAP = Object.fromEntries(SOUND_TRACKS.map(t => [t.id, t]))
