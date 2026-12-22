import assert from 'node:assert/strict'
import {
  INITIAL_WINDOW_STATE,
  TASKBAR_HEIGHT,
  TITLEBAR_HEIGHT,
  clampWindowPos,
  windowReducer,
} from '../src/os/windowReducer.js'

const BOUNDS = { vw: 1200, vh: 800 }

// 1. OPEN creates windows, increments z, sets activeId, and cascades cleanly
let state = windowReducer(INITIAL_WINDOW_STATE, {
  type: 'OPEN',
  id: 'my-computer',
  app: 'explorer',
  title: 'My Computer',
  w: 640,
  h: 420,
  props: { initialPath: '~' },
  bounds: BOUNDS,
})

assert.equal(state.windows.length, 1)
assert.equal(state.activeId, 'my-computer')
const w1 = state.windows[0]
assert.equal(w1.minimized, false)
assert.equal(w1.z, INITIAL_WINDOW_STATE.nextZ)

state = windowReducer(state, {
  type: 'OPEN',
  id: 'projects',
  app: 'explorer',
  title: 'Projects',
  w: 640,
  h: 420,
  props: { initialPath: '~/projects' },
  bounds: BOUNDS,
})

assert.equal(state.windows.length, 2)
assert.equal(state.activeId, 'projects')
const w2 = state.windows[1]
assert.ok(w2.z > w1.z, 'newly opened window must stack above previous')
assert.ok(w2.x > w1.x && w2.y > w1.y, 'second window must cascade cleanly')

// 2. OPEN deduplication restores minimized window, focuses it, and merges props
state = windowReducer(state, { type: 'MINIMIZE', id: 'my-computer' })
assert.equal(state.windows.find(w => w.id === 'my-computer').minimized, true)

const zBeforeDedupe = state.nextZ
state = windowReducer(state, {
  type: 'OPEN',
  id: 'my-computer',
  app: 'explorer',
  title: 'My Computer — Updated',
  props: { initialFile: 'resume.txt' },
  bounds: BOUNDS,
})

assert.equal(state.windows.length, 2, 'OPEN with existing id must not duplicate window')
const deduped = state.windows.find(w => w.id === 'my-computer')
assert.equal(deduped.minimized, false, 'OPEN dedupe must restore minimized window')
assert.equal(deduped.z, zBeforeDedupe, 'OPEN dedupe must promote z-order')
assert.equal(state.activeId, 'my-computer')
assert.equal(deduped.props.initialPath, '~')
assert.equal(deduped.props.initialFile, 'resume.txt')

// 3. FOCUS updates z-order and activeId
state = windowReducer(state, { type: 'FOCUS', id: 'projects' })
assert.equal(state.activeId, 'projects')
assert.ok(
  state.windows.find(w => w.id === 'projects').z >
    state.windows.find(w => w.id === 'my-computer').z,
  'FOCUS must place target above all other windows'
)

// 4. MINIMIZE / RESTORE lifecycle and activeId fallback
state = windowReducer(state, { type: 'MINIMIZE', id: 'projects' })
assert.equal(state.windows.find(w => w.id === 'projects').minimized, true)
assert.equal(state.activeId, 'my-computer', 'minimizing active window falls back to next visible')

state = windowReducer(state, { type: 'MINIMIZE', id: 'my-computer' })
assert.equal(state.activeId, null, 'activeId becomes null when all windows are minimized')

state = windowReducer(state, { type: 'RESTORE', id: 'projects' })
assert.equal(state.windows.find(w => w.id === 'projects').minimized, false)
assert.equal(state.activeId, 'projects')
assert.ok(
  state.windows.find(w => w.id === 'projects').z >
    state.windows.find(w => w.id === 'my-computer').z
)

// 5. MOVE clamps x/y strictly within viewport bounds so titlebar never escapes
state = windowReducer(state, {
  type: 'MOVE',
  id: 'projects',
  x: -500,
  y: -200,
  bounds: BOUNDS,
})
let moved = state.windows.find(w => w.id === 'projects')
assert.equal(moved.x, 0, 'negative x clamps to 0')
assert.equal(moved.y, 0, 'negative y clamps to 0')

state = windowReducer(state, {
  type: 'MOVE',
  id: 'projects',
  x: 9999,
  y: 9999,
  bounds: BOUNDS,
})
moved = state.windows.find(w => w.id === 'projects')
assert.ok(moved.x <= BOUNDS.vw - 160 && moved.x > 0, 'x clamps inside right viewport edge')
assert.equal(
  moved.y,
  BOUNDS.vh - TASKBAR_HEIGHT - TITLEBAR_HEIGHT,
  'y clamps above taskbar leaving titlebar visible'
)

// Tiny viewport clamping stays non-negative
const tinyPos = clampWindowPos(500, 500, 640, 420, { vw: 100, vh: 50 })
assert.equal(tinyPos.x, 0)
assert.equal(tinyPos.y, 0)

// 6. CLOSE and CLOSE_ALL
state = windowReducer(state, { type: 'RESTORE', id: 'my-computer' })
assert.equal(state.activeId, 'my-computer')

state = windowReducer(state, { type: 'CLOSE', id: 'my-computer' })
assert.equal(state.windows.length, 1)
assert.equal(state.activeId, 'projects', 'CLOSE promotes remaining highest visible window')

state = windowReducer(state, { type: 'CLOSE', id: 'projects' })
assert.equal(state.windows.length, 0)
assert.equal(state.activeId, null)

state = windowReducer(state, { type: 'OPEN', id: 'a', app: 'explorer', title: 'A', bounds: BOUNDS })
state = windowReducer(state, { type: 'OPEN', id: 'b', app: 'explorer', title: 'B', bounds: BOUNDS })
state = windowReducer(state, { type: 'CLOSE_ALL' })
assert.equal(state.windows.length, 0)
assert.equal(state.activeId, null)

console.log('test-window-reducer: ALL PASS')
