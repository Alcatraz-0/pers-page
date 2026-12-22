import assert from 'node:assert/strict'
import { contrastRatio, pickOnInk, autoFixToAA, isValidHex } from '../src/theme/contrast.js'
import { encodeShareHash, decodeShareHash } from '../src/theme/shareCodec.js'

// 1. Contrast ratio & ink polarity
assert.ok(contrastRatio('#000000', '#ffffff') > 20.9)
assert.equal(pickOnInk('#1d4ed8'), '#ffffff')
assert.equal(pickOnInk('#2dd4bf'), '#0c0a08')
assert.equal(isValidHex('#0f766e'), true)
assert.equal(isValidHex('javascript:alert(1)'), false)

// 2. autoFixToAA guarantees >= 4.5:1 on both light and dark surfaces
const fixedLight = autoFixToAA('#7dd3fc', ['#f5f0e8', '#faf7f2'], 4.6)
assert.ok(contrastRatio(fixedLight, '#f5f0e8') >= 4.5, `Light auto-fix failed: ${fixedLight}`)
assert.ok(contrastRatio(fixedLight, '#faf7f2') >= 4.5, `Light card auto-fix failed: ${fixedLight}`)

const fixedDark = autoFixToAA('#1e3a8a', ['#1a1612', '#24201b'], 4.6)
assert.ok(contrastRatio(fixedDark, '#1a1612') >= 4.5, `Dark auto-fix failed: ${fixedDark}`)
assert.ok(contrastRatio(fixedDark, '#24201b') >= 4.5, `Dark card auto-fix failed: ${fixedDark}`)

// 3. Share codec round-trip + hostile input rejection
const hash = encodeShareHash({
  skin: 'blueprint',
  mode: 'dark',
  palette: 'aurora',
  skyId: 'storm',
  customC1: '#38bdf8',
  customC2: '#f472b6',
})
assert.ok(hash.startsWith('#theme=v3.'))
const decoded = decodeShareHash(hash)
assert.deepEqual(decoded, {
  skin: 'blueprint',
  mode: 'dark',
  palette: 'aurora',
  skyId: 'storm',
  customC1: '#38bdf8',
  customC2: '#f472b6',
})

assert.equal(decodeShareHash('#projects'), null)
assert.equal(decodeShareHash('#theme=v3.!!!invalid!!!'), null)
assert.equal(decodeShareHash('#theme=v3.e30'), null)

console.log('test-contrast-and-share: ALL PASS')
