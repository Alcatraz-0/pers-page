import { useCallback, useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { addCoins } from '../utils/coins'
import { storageGetNumber, storageSet } from '../utils/storage'

const COLS = 20, ROWS = 16, CELL = 18

function randPos(snake) {
  const occupied = new Set(snake.map(s => `${s.x},${s.y}`))
  const empty = []
  for (let x = 0; x < COLS; x++) {
    for (let y = 0; y < ROWS; y++) {
      if (!occupied.has(`${x},${y}`)) empty.push({ x, y })
    }
  }
  if (empty.length === 0) return null
  return empty[Math.floor(Math.random() * empty.length)]
}

const initState = () => ({
  snake: [{ x: 10, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 8 }],
  dir: { x: 1, y: 0 },
  dirQueue: [],
  food: { x: 15, y: 8 },
  score: 0,
  state: 'idle', // idle | running | dead | won
})

export default function SnakeGame({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const canvasRef = useRef(null)
  const gameRef = useRef(initState())
  const loopRef = useRef(null)
  const coinsPaidRef = useRef(false)
  const headColorRef = useRef('#2dd4bf')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => storageGetNumber('snake-best', 0, { min: 0 }))
  const bestRef = useRef(best)
  bestRef.current = best
  const [phase, setPhase] = useState('idle') // idle | running | dead | won

  // Cache --c1 outside the rAF loop to avoid per-frame getComputedStyle thrash
  useEffect(() => {
    const readColor = () => {
      const target = modalRef.current || document.documentElement
      headColorRef.current = getComputedStyle(target).getPropertyValue('--c1').trim() || '#2dd4bf'
    }
    readColor()
    const obs = new MutationObserver(readColor)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette', 'data-theme'] })
    return () => obs.disconnect()
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const g = gameRef.current
    const c1 = headColorRef.current

    ctx.fillStyle = '#050c10'
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL)

    // Grid dots
    ctx.fillStyle = 'rgba(255,255,255,0.04)'
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++)
        ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 2, 2)

    // Food — pulsing
    if (g.food) {
      const pulse = 0.7 + 0.3 * Math.sin(Date.now() * 0.008)
      ctx.fillStyle = `rgba(255,80,80,${pulse})`
      ctx.fillRect(g.food.x * CELL + 2, g.food.y * CELL + 2, CELL - 4, CELL - 4)
    }

    // Snake — clamp tail alpha >= 0.25 so long snakes stay visible
    g.snake.forEach((seg, i) => {
      const alpha = Math.max(0.25, 0.9 - i * 0.04)
      ctx.fillStyle = i === 0 ? c1 : `rgba(45,212,191,${alpha})`
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2)
    })
  }, [])

  const endGame = useCallback((finalScore) => {
    const newBest = Math.max(finalScore, bestRef.current)
    bestRef.current = newBest
    setBest(newBest)
    storageSet('snake-best', newBest)
    if (finalScore > 0 && !coinsPaidRef.current) {
      coinsPaidRef.current = true
      addCoins(finalScore * 2)
    }
    if (finalScore > 5) {
      window.dispatchEvent(new CustomEvent('achievement', {
        detail: { id: 'snake-charmer', title: 'SNAKE CHARMER', desc: 'Score > 5 in Snake' }
      }))
    }
  }, [])

  const tick = useCallback(() => {
    const g = gameRef.current
    if (g.state !== 'running') return

    if (g.dirQueue.length > 0) {
      g.dir = g.dirQueue.shift()
    }
    const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y }
    const willEat = Boolean(g.food && head.x === g.food.x && head.y === g.food.y)

    const wallHit = head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS
    // Exclude the popping tail segment when not eating
    const body = willEat ? g.snake : g.snake.slice(0, -1)
    const selfHit = body.some(s => s.x === head.x && s.y === head.y)
    if (wallHit || selfHit) {
      g.state = 'dead'
      setPhase('dead')
      endGame(g.score)
      return
    }

    g.snake = [head, ...g.snake]
    if (!willEat) {
      g.snake.pop()
    } else {
      g.score++
      setScore(g.score)
      const nextFood = randPos(g.snake)
      if (!nextFood) {
        g.food = null
        g.state = 'won'
        setPhase('won')
        endGame(g.score)
        return
      }
      g.food = nextFood
    }
  }, [endGame])

  const startGame = () => {
    const s = initState()
    s.food = randPos(s.snake)
    s.state = 'running'
    gameRef.current = s
    coinsPaidRef.current = false
    setScore(0)
    setPhase('running')
  }

  // Input — 2-turn queue, guarded so global WASD/Arrows only hijack when running
  useEffect(() => {
    const queueDir = (nd) => {
      const g = gameRef.current
      if (g.state !== 'running') return
      const refDir = g.dirQueue.length > 0 ? g.dirQueue[g.dirQueue.length - 1] : g.dir
      if (nd.x === refDir.x && nd.y === refDir.y) return
      if (nd.x === -refDir.x && nd.y === -refDir.y) return
      if (g.dirQueue.length < 2) g.dirQueue.push(nd)
    }

    const onKey = (e) => {
      if (gameRef.current.state !== 'running') return
      const map = {
        ArrowUp:    { x: 0,  y: -1 },
        ArrowDown:  { x: 0,  y: 1  },
        ArrowLeft:  { x: -1, y: 0  },
        ArrowRight: { x: 1,  y: 0  },
        w: { x: 0,  y: -1 },
        s: { x: 0,  y: 1  },
        a: { x: -1, y: 0  },
        d: { x: 1,  y: 0  },
      }
      const nd = map[e.key] || map[e.key.toLowerCase()]
      if (nd) { e.preventDefault(); queueDir(nd) }
    }
    window.addEventListener('keydown', onKey)

    const canvas = canvasRef.current
    const SWIPE_MIN = 24
    let tx = 0, ty = 0, active = false
    const onTouchStart = (e) => {
      if (!e.touches.length) return
      const t = e.touches[0]
      tx = t.clientX; ty = t.clientY; active = true
    }
    const onTouchMove = (e) => {
      if (!active || !e.touches.length) return
      e.preventDefault()
      const t = e.touches[0]
      const dx = t.clientX - tx, dy = t.clientY - ty
      if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return
      if (Math.abs(dx) > Math.abs(dy)) queueDir({ x: dx > 0 ? 1 : -1, y: 0 })
      else                              queueDir({ x: 0, y: dy > 0 ? 1 : -1 })
      tx = t.clientX; ty = t.clientY
    }
    const onTouchEnd = () => { active = false }
    canvas?.addEventListener('touchstart',  onTouchStart, { passive: true })
    canvas?.addEventListener('touchmove',   onTouchMove,  { passive: false })
    canvas?.addEventListener('touchend',    onTouchEnd,   { passive: true })
    canvas?.addEventListener('touchcancel', onTouchEnd,   { passive: true })

    return () => {
      window.removeEventListener('keydown', onKey)
      canvas?.removeEventListener('touchstart',  onTouchStart)
      canvas?.removeEventListener('touchmove',   onTouchMove)
      canvas?.removeEventListener('touchend',    onTouchEnd)
      canvas?.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [])

  // Run rAF only while playing; draw single static frame when idle/dead/won
  useEffect(() => {
    draw()
    if (phase !== 'running') return
    let last = 0
    const SPEED = 120
    const frame = (ts) => {
      if (ts - last >= SPEED) { tick(); last = ts }
      draw()
      if (gameRef.current.state === 'running') {
        loopRef.current = requestAnimationFrame(frame)
      }
    }
    loopRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(loopRef.current)
  }, [phase, tick, draw])

  return (
    <div className="snake-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="snake-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="snake-title"
        tabIndex={-1}
      >
        <div className="snake-header">
          <span id="snake-title" className="snake-title">◆ SNAKE ◆</span>
          <span className="snake-scores">SCORE: {score} · BEST: {best}</span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Close Snake">✕</button>
        </div>

        <canvas
          ref={canvasRef}
          width={COLS * CELL}
          height={ROWS * CELL}
          className="snake-canvas"
        />

        {phase !== 'running' && (
          <div className="snake-overlay-msg">
            {phase === 'won'  && <p className="snake-dead">★ BOARD CLEARED! SCORE: {score}</p>}
            {phase === 'dead' && <p className="snake-dead">GAME OVER — SCORE: {score}</p>}
            {phase === 'idle' && <p className="snake-idle">PRESS START</p>}
            <button type="button" className="btn btn-primary" onClick={startGame}>
              {phase === 'idle' ? 'START GAME' : 'PLAY AGAIN'}
            </button>
          </div>
        )}

        <p className="snake-hint">ARROWS / WASD / SWIPE · ESC TO CLOSE</p>
      </div>
    </div>
  )
}
