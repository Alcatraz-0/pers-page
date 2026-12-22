// Pure ESM multi-window state reducer for the Opt-In Win98 Desktop OS Shell.
// Zero DOM globals so Node tests and React UI share the exact same logic.

export const DEFAULT_BOUNDS = { vw: 1280, vh: 800 }
export const TASKBAR_HEIGHT = 40
export const TITLEBAR_HEIGHT = 32
export const MIN_VISIBLE_TITLEBAR_W = 160

export const INITIAL_WINDOW_STATE = {
  windows: [],
  nextZ: 10,
  activeId: null,
}

export function createInitialWindowState(initialWindows = []) {
  return initialWindows.reduce(
    (state, win) => windowReducer(state, { type: 'OPEN', ...win }),
    INITIAL_WINDOW_STATE
  )
}

function normalizeBounds(bounds) {
  const vw = Number.isFinite(bounds?.vw) && bounds.vw > 0 ? bounds.vw : DEFAULT_BOUNDS.vw
  const vh = Number.isFinite(bounds?.vh) && bounds.vh > 0 ? bounds.vh : DEFAULT_BOUNDS.vh
  return { vw, vh }
}

export function clampWindowPos(x, y, w = 640, h = 420, bounds = DEFAULT_BOUNDS) {
  const { vw, vh } = normalizeBounds(bounds)
  const visibleW = Math.min(Math.max(120, w), MIN_VISIBLE_TITLEBAR_W)
  const maxX = Math.max(0, vw - visibleW)
  const maxY = Math.max(0, vh - TASKBAR_HEIGHT - TITLEBAR_HEIGHT)
  const safeX = Number.isFinite(x) ? x : 0
  const safeY = Number.isFinite(y) ? y : 0
  return {
    x: Math.round(Math.min(Math.max(0, safeX), maxX)),
    y: Math.round(Math.min(Math.max(0, safeY), maxY)),
  }
}

function findTopVisibleId(windows) {
  let top = null
  for (const win of windows) {
    if (win.minimized) continue
    if (!top || win.z > top.z) top = win
  }
  return top ? top.id : null
}

export function windowReducer(state = INITIAL_WINDOW_STATE, action) {
  if (!action || typeof action !== 'object') return state

  switch (action.type) {
    case 'OPEN': {
      const id = String(action.id || '')
      if (!id) return state

      const existing = state.windows.find(w => w.id === id)
      if (existing) {
        const nextZ = state.nextZ
        const nextWindows = state.windows.map(w => {
          if (w.id !== id) return w
          return {
            ...w,
            title: action.title ?? w.title,
            props: action.props ? { ...w.props, ...action.props } : w.props,
            minimized: false,
            z: nextZ,
          }
        })
        return {
          windows: nextWindows,
          nextZ: nextZ + 1,
          activeId: id,
        }
      }

      const bounds = action.bounds || (
        action.vw != null || action.vh != null
          ? { vw: action.vw, vh: action.vh }
          : DEFAULT_BOUNDS
      )
      const w = Number.isFinite(action.w) ? action.w : 660
      const h = Number.isFinite(action.h) ? action.h : 440
      const slot = state.windows.length % 7
      const rawX = Number.isFinite(action.x) ? action.x : 132 + slot * 28
      const rawY = Number.isFinite(action.y) ? action.y : 28 + slot * 28
      const pos = clampWindowPos(rawX, rawY, w, h, bounds)

      const win = {
        id,
        app: action.app || 'explorer',
        title: action.title || id,
        x: pos.x,
        y: pos.y,
        w,
        h,
        z: state.nextZ,
        minimized: false,
        props: action.props || {},
      }

      return {
        windows: [...state.windows, win],
        nextZ: state.nextZ + 1,
        activeId: id,
      }
    }

    case 'CLOSE': {
      if (!state.windows.some(w => w.id === action.id)) return state
      const nextWindows = state.windows.filter(w => w.id !== action.id)
      const nextActive = state.activeId === action.id
        ? findTopVisibleId(nextWindows)
        : state.activeId
      return {
        ...state,
        windows: nextWindows,
        activeId: nextActive,
      }
    }

    case 'FOCUS': {
      const target = state.windows.find(w => w.id === action.id)
      if (!target) return state
      if (state.activeId === target.id && !target.minimized && target.z === state.nextZ - 1) {
        return state
      }
      const nextZ = state.nextZ
      return {
        windows: state.windows.map(w =>
          w.id === target.id ? { ...w, minimized: false, z: nextZ } : w
        ),
        nextZ: nextZ + 1,
        activeId: target.id,
      }
    }

    case 'MINIMIZE': {
      const target = state.windows.find(w => w.id === action.id)
      if (!target || target.minimized) return state
      const nextWindows = state.windows.map(w =>
        w.id === target.id ? { ...w, minimized: true } : w
      )
      const nextActive = state.activeId === target.id
        ? findTopVisibleId(nextWindows)
        : state.activeId
      return {
        ...state,
        windows: nextWindows,
        activeId: nextActive,
      }
    }

    case 'RESTORE': {
      const target = state.windows.find(w => w.id === action.id)
      if (!target) return state
      const nextZ = state.nextZ
      return {
        windows: state.windows.map(w =>
          w.id === target.id ? { ...w, minimized: false, z: nextZ } : w
        ),
        nextZ: nextZ + 1,
        activeId: target.id,
      }
    }

    case 'MOVE': {
      const target = state.windows.find(w => w.id === action.id)
      if (!target) return state
      const bounds = action.bounds || (
        action.vw != null || action.vh != null
          ? { vw: action.vw, vh: action.vh }
          : DEFAULT_BOUNDS
      )
      const pos = clampWindowPos(action.x, action.y, target.w, target.h, bounds)
      if (pos.x === target.x && pos.y === target.y) return state
      return {
        ...state,
        windows: state.windows.map(w =>
          w.id === target.id ? { ...w, x: pos.x, y: pos.y } : w
        ),
      }
    }

    case 'CLOSE_ALL': {
      if (state.windows.length === 0 && state.activeId === null) return state
      return {
        windows: [],
        nextZ: INITIAL_WINDOW_STATE.nextZ,
        activeId: null,
      }
    }

    default:
      return state
  }
}
