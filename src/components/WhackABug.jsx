import { useEffect, useRef, useState, useCallback } from 'react'
import { addCoins } from '../utils/coins'
import { playSuccess } from '../utils/sound'
import { storageGetNumber, storageSet } from '../utils/storage'

const SPIDER_SRC     = '/sprites/animated_spider_48x48.gif'
const SPAWN_INTERVAL = 2200   // ms between spawns
const BUG_LIFETIME   = 3800   // ms before bug escapes
const MAX_BUGS       = 5

let nextId = 1

function spawnEdgePos() {
  const edge = Math.floor(Math.random() * 4) // 0=top 1=right 2=bottom 3=left
  const vw = window.innerWidth, vh = window.innerHeight
  const padX = Math.min(48, Math.floor(vw * 0.12))
  const padY = Math.min(72, Math.floor(vh * 0.14))
  const spanX = Math.max(20, vw - padX * 2)
  const spanY = Math.max(20, vh - padY * 2)
  switch (edge) {
    case 0: return { x: Math.random() * spanX + padX, y: -48, edge }
    case 1: return { x: vw + 4, y: Math.random() * spanY + padY, edge }
    case 2: return { x: Math.random() * spanX + padX, y: vh + 4, edge }
    case 3: return { x: -52, y: Math.random() * spanY + padY, edge }
    default: return { x: padX, y: padY, edge: 0 }
  }
}

function targetPos(edge) {
  const vw = window.innerWidth, vh = window.innerHeight
  const maxM = Math.min(140, Math.floor(Math.min(vw, vh) * 0.28))
  const minM = Math.min(64, maxM)
  const margin = minM + Math.random() * Math.max(10, maxM - minM)
  switch (edge) {
    case 0: return { x: null, y: Math.max(70, margin) }
    case 1: return { x: Math.max(24, vw - margin - 48), y: null }
    case 2: return { x: null, y: Math.max(70, vh - margin - 64) }
    case 3: return { x: Math.min(vw - 72, margin), y: null }
    default: return { x: null, y: null }
  }
}

export default function WhackABug({ active, onClose }) {
  const [bugs, setBugs] = useState([])
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  scoreRef.current = score
  const [squashed, setSquashed] = useState([]) // [{id, x, y}]

  const bugsRef = useRef([])
  bugsRef.current = bugs
  const elRefs = useRef(new Map())
  const squashedIdsRef = useRef(new Set())
  const spawnRef = useRef(null)
  const timersRef = useRef([])

  const scheduleTimer = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current = timersRef.current.filter(t => t !== id)
      fn()
    }, ms)
    timersRef.current.push(id)
    return id
  }, [])

  const removeBug = useCallback((id) => {
    elRefs.current.delete(id)
    setBugs(prev => prev.filter(b => b.id !== id))
  }, [])

  const squashBug = useCallback((bug) => {
    // Guard against double-click / double-squash on the same bug
    if (squashedIdsRef.current.has(bug.id)) return
    squashedIdsRef.current.add(bug.id)

    const el = elRefs.current.get(bug.id)
    const rect = el ? el.getBoundingClientRect() : { left: bug.targetX, top: bug.targetY }
    const x = rect.left
    const y = rect.top

    playSuccess()
    addCoins(3)
    setScore(s => s + 1)
    setSquashed(prev => [...prev, { id: bug.id, x, y }])
    scheduleTimer(() => setSquashed(prev => prev.filter(s => s.id !== bug.id)), 600)
    removeBug(bug.id)

    const total = storageGetNumber('wab-total-bugs', 0, { min: 0 }) + 1
    storageSet('wab-total-bugs', total)
    if (total >= 10) {
      window.dispatchEvent(new CustomEvent('achievement', {
        detail: { id: 'bug-slayer', title: 'BUG SLAYER', desc: '10 bugs squashed total!' }
      }))
    }
  }, [removeBug, scheduleTimer])

  // Escape closes Whack-a-Bug mode
  useEffect(() => {
    if (!active || !onClose) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onClose])

  const saveBest = useCallback(() => {
    const cur = scoreRef.current
    if (cur > 0) {
      const prev = storageGetNumber('wab-best', 0, { min: 0 })
      if (cur > prev) storageSet('wab-best', cur)
    }
  }, [])

  // Reset score when toggled on; save best score when deactivated
  useEffect(() => {
    if (active) {
      scoreRef.current = 0
      setScore(0)
      squashedIdsRef.current.clear()
      return
    }
    saveBest()
  }, [active, saveBest])

  // Save best score on unmount or page unload
  useEffect(() => {
    window.addEventListener('beforeunload', saveBest)
    return () => {
      window.removeEventListener('beforeunload', saveBest)
      saveBest()
    }
  }, [saveBest])

  // Spawn + lifetime expiry (no 60fps React state loop)
  useEffect(() => {
    if (!active) {
      setBugs([])
      setSquashed([])
      elRefs.current.clear()
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
      return
    }

    spawnRef.current = setInterval(() => {
      if (bugsRef.current.length >= MAX_BUGS) return
      const { x, y, edge } = spawnEdgePos()
      const target = targetPos(edge)
      const vw = window.innerWidth, vh = window.innerHeight
      const id = nextId++
      const bug = {
        id,
        x,
        y,
        targetX: Math.min(vw - 56, Math.max(12, target.x ?? x + (Math.random() - 0.5) * 60)),
        targetY: Math.min(vh - 76, Math.max(64, target.y ?? y + (Math.random() - 0.5) * 60)),
        born: performance.now(),
      }
      setBugs(prev => (prev.length >= MAX_BUGS ? prev : [...prev, bug]))
      scheduleTimer(() => removeBug(id), BUG_LIFETIME)
    }, SPAWN_INTERVAL)

    return () => {
      clearInterval(spawnRef.current)
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [active, removeBug, scheduleTimer])

  // Update bug DOM transforms directly in rAF — zero React re-renders per frame
  useEffect(() => {
    if (!active || bugs.length === 0) return
    let raf = 0
    const step = (ts) => {
      for (const bug of bugsRef.current) {
        const el = elRefs.current.get(bug.id)
        if (!el) continue
        const progress = Math.min(1, Math.max(0, (ts - bug.born) / BUG_LIFETIME))
        const t = Math.min(1, progress * 1.6)
        const cx = bug.x + (bug.targetX - bug.x) * t
        const cy = bug.y + (bug.targetY - bug.y) * t
        el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [active, bugs.length])

  if (!active) return null

  return (
    <>
      {/* Score badge */}
      <div className="wab-score" role="status" aria-live="polite">
        🕷 BUGS SQUASHED: {score} · ESC TO EXIT
      </div>

      {/* Bugs */}
      {bugs.map(bug => (
        <button
          key={bug.id}
          type="button"
          ref={(node) => {
            if (node) elRefs.current.set(bug.id, node)
            else elRefs.current.delete(bug.id)
          }}
          className="wab-bug"
          style={{ transform: `translate3d(${bug.x}px, ${bug.y}px, 0)` }}
          onClick={() => squashBug(bug)}
          aria-label="Squash the bug!"
        >
          <img src={SPIDER_SRC} alt="" width={48} height={48} />
        </button>
      ))}

      {/* Squash splats */}
      {squashed.map(s => (
        <div
          key={s.id}
          className="wab-splat"
          aria-hidden="true"
          style={{ left: `${s.x}px`, top: `${s.y}px` }}
        >
          +3 🪙
        </div>
      ))}
    </>
  )
}
