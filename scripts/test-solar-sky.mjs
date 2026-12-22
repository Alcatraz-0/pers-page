import assert from 'node:assert/strict'
import { computeSolarElevation, skyIdFromSolar, WEATHER_MODES } from '../src/theme/solarSky.js'

// 1. San Francisco summer noon (2026-06-21 20:00 UTC = 1pm PDT) -> high positive elevation -> 'day'
const sfNoon = new Date('2026-06-21T20:00:00Z')
const elevNoon = computeSolarElevation(sfNoon, 37.77, -122.42)
assert.ok(elevNoon.elevationDeg > 60, `Expected SF summer noon > 60 deg, got ${elevNoon.elevationDeg}`)
assert.equal(skyIdFromSolar(sfNoon, 'America/Los_Angeles'), 'day')

// 2. San Francisco midnight (2026-06-21 08:00 UTC = 1am PDT) -> negative elevation -> 'night'
const sfMid = new Date('2026-06-21T08:00:00Z')
const elevMid = computeSolarElevation(sfMid, 37.77, -122.42)
assert.ok(elevMid.elevationDeg < -20)
assert.equal(skyIdFromSolar(sfMid, 'America/Los_Angeles'), 'night')

// 3. Polar latitudes never produce NaN
const arcticSummer = computeSolarElevation(new Date('2026-06-21T12:00:00Z'), 89.9, 0)
const antarcticWinter = computeSolarElevation(new Date('2026-06-21T12:00:00Z'), -89.9, 0)
assert.ok(Number.isFinite(arcticSummer.elevationDeg))
assert.ok(Number.isFinite(antarcticWinter.elevationDeg))

// 4. Unknown timezone falls back cleanly to valid skyId
const fallback = skyIdFromSolar(new Date('2026-06-21T12:00:00Z'), 'Mars/Olympus_Mons')
assert.ok(['night', 'dawn', 'day', 'afternoon', 'sunset', 'evening'].includes(fallback))

// 5. Weather modes valid
assert.ok(WEATHER_MODES.some(w => w.id === 'snow'))
assert.ok(WEATHER_MODES.some(w => w.id === 'aurora'))
assert.ok(WEATHER_MODES.some(w => w.id === 'petals'))

console.log('test-solar-sky: ALL PASS')
