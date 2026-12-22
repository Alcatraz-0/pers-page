import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { useCanvasTheme } from '../theme/ThemeContext'
import { BREAKOUT_BRICKS } from '../theme/registry'
import { addCoins } from '../utils/coins'
import { playEat, playSuccess, playGameOver } from '../utils/sound'
import { storageGetNumber, storageSet } from '../utils/storage'

const W = 400, H = 320, PW = 60, PH = 8, PAD_Y = H - 20, BALL_R = 4
const BCOLS = 8, BROWS = 4, BW = 44, BH = 18, BP = 4

function GameInstance({ onClose, onRetry }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)
  const { colorsRef, canvasThemeKey } = useCanvasTheme()
  const bricksRef = useRef(BREAKOUT_BRICKS[canvasThemeKey] ?? BREAKOUT_BRICKS.default)
  bricksRef.current = BREAKOUT_BRICKS[canvasThemeKey] ?? BREAKOUT_BRICKS.default

  const canvasRef = useRef(null)
  const [info, setInfo] = useState({ lives: 3, score: 0, status: 'idle' })

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = null, padX = W / 2 - PW / 2, bx = W / 2, by = PAD_Y - BALL_R - 2, bdx = 2.5, bdy = -2.5
    let launched = false, lives = 3, score = 0, level = 1
    const makeBricks = () => {
      const b = []
      for (let r = 0; r < BROWS; r++)
        for (let c = 0; c < BCOLS; c++)
          b.push({ r, c, alive: true, x: BP + c * (BW + BP) + 2, y: 30 + r * (BH + BP) })
      return b
    }
    let bs = makeBricks()
    const keys = {}

    const launch = () => {
      if (!launched && lives > 0) {
        launched = true
        setInfo(i => ({ ...i, status: 'playing' }))
      }
    }

    const onKey = e => {
      if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault()
      keys[e.key] = e.type === 'keydown'
      if (e.key === ' ' && e.type === 'keydown') launch()
    }
    // Mousemove moves paddle only — never auto-launches on hover
    const onMouseMove = e => {
      const r = canvas.getBoundingClientRect()
      const scale = W / r.width
      padX = Math.min(W - PW, Math.max(0, (e.clientX - r.left) * scale - PW / 2))
    }
    const onClick = e => {
      onMouseMove(e)
      launch()
    }
    const onTouchStart = e => {
      e.preventDefault()
      const t = e.touches[0]
      if (!t) return
      const r = canvas.getBoundingClientRect()
      const scale = W / r.width
      padX = Math.min(W - PW, Math.max(0, (t.clientX - r.left) * scale - PW / 2))
      launch()
    }
    const onTouchMove = e => {
      e.preventDefault()
      const t = e.touches[0]
      if (!t) return
      const r = canvas.getBoundingClientRect()
      const scale = W / r.width
      padX = Math.min(W - PW, Math.max(0, (t.clientX - r.left) * scale - PW / 2))
    }
    const onBlur = () => { Object.keys(keys).forEach(k => { keys[k] = false }) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onBlur)
    canvas.addEventListener('mousemove', onMouseMove)
    canvas.addEventListener('click', onClick)
    canvas.addEventListener('touchstart', onTouchStart, { passive: false })
    canvas.addEventListener('touchmove',  onTouchMove,  { passive: false })

    const reset = (keepLevel = false) => {
      padX = W / 2 - PW / 2
      bx = padX + PW / 2
      by = PAD_Y - BALL_R - 2
      const spd = 2.5 + (level - 1) * 0.4
      bdx = spd * (Math.random() < 0.5 ? 1 : -1)
      bdy = -spd
      launched = false
      if (!keepLevel) { bs = makeBricks(); level = 1 }
    }
    reset()

    let last = 0
    const loop = (ts) => {
      const dt = last ? Math.min(32, Math.max(0, ts - last)) : 16.67
      last = ts
      const step = dt / 16.67

      const c = colorsRef.current
      const bricks = bricksRef.current
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H)
      ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'
      bs.forEach(b => {
        if (!b.alive) return
        const br = bricks[b.c % bricks.length]
        ctx.fillStyle = br.bg; ctx.fillRect(b.x, b.y, BW, BH)
        ctx.fillStyle = br.fg
        ctx.fillText(br.label, b.x + BW / 2, b.y + 12)
      })

      // Allow keyboard paddle positioning both before and after launch
      if (keys['ArrowLeft'])  padX = Math.max(0, padX - 6 * step)
      if (keys['ArrowRight']) padX = Math.min(W - PW, padX + 6 * step)

      if (launched) {
        bx += bdx * step
        by += bdy * step

        // Clamp strictly inside walls and ceiling
        if (bx <= BALL_R) { bx = BALL_R; bdx = Math.abs(bdx) }
        else if (bx >= W - BALL_R) { bx = W - BALL_R; bdx = -Math.abs(bdx) }
        if (by <= BALL_R) { by = BALL_R; bdy = Math.abs(bdy) }

        // Paddle collision (only when descending, no air-gap)
        if (
          bdy > 0 &&
          by + BALL_R >= PAD_Y &&
          by - BALL_R <= PAD_Y + PH &&
          bx + BALL_R >= padX &&
          bx - BALL_R <= padX + PW
        ) {
          by = PAD_Y - BALL_R
          bdy = -Math.abs(bdy)
          bdx = ((bx - (padX + PW / 2)) / (PW / 2)) * 3.5
        }

        if (by - BALL_R > H) {
          lives--
          setInfo(i => ({ ...i, lives }))
          if (lives <= 0) {
            const prevBest = storageGetNumber('breakout-best', 0, { min: 0 })
            if (score > prevBest) storageSet('breakout-best', score)
            setInfo(i => ({ ...i, status: 'dead' }))
            playGameOver()
            raf = null; return
          }
          reset(true)
          setInfo(i => ({ ...i, status: 'idle' }))
        }

        // Break after 1 brick hit per frame to prevent double-inversion
        for (const b of bs) {
          if (!b.alive) continue
          if (bx + BALL_R >= b.x && bx - BALL_R <= b.x + BW && by + BALL_R >= b.y && by - BALL_R <= b.y + BH) {
            b.alive = false
            bdy *= -1
            score += 10
            setInfo(i => ({ ...i, score: i.score + 10 }))
            addCoins(1)
            playEat()
            break
          }
        }

        if (bs.every(b => !b.alive)) {
          level++; addCoins(10); playSuccess()
          bs = makeBricks(); reset(true)
          setInfo(i => ({ ...i, status: 'idle' }))
        }
      } else {
        bx = padX + PW / 2
        by = PAD_Y - BALL_R - 2
      }

      ctx.fillStyle = c.c1; ctx.fillRect(padX, PAD_Y, PW, PH)
      ctx.fillStyle = c.ink; ctx.fillRect(bx - BALL_R, by - BALL_R, BALL_R * 2, BALL_R * 2)
      ctx.fillStyle = c.muted; ctx.font = '10px monospace'; ctx.textAlign = 'left'
      ctx.fillText(`♥${lives} SCORE:${score} LVL:${level}`, 6, 18)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onBlur)
      canvas.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('click', onClick)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove',  onTouchMove)
    }
  }, [])

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="snake-modal breakout-modal arcade-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="breakout-title"
        tabIndex={-1}
      >
        <div className="snake-header">
          <span id="breakout-title" className="snake-title">▦ TECH DEBT SMASHER</span>
          <span className="snake-scores">♥{info.lives} · {info.score}pts</span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Close Tech Debt Smasher">✕</button>
        </div>
        <canvas ref={canvasRef} width={W} height={H} className="breakout-canvas" />
        {info.status === 'idle' && (
          <p className="snake-hint">CLICK / TAP / SPACE TO LAUNCH · MOVE PADDLE WITH MOUSE, FINGER, OR ARROWS</p>
        )}
        {info.status === 'dead' && (
          <div style={{ textAlign: 'center', padding: '0.5rem' }}>
            <p className="snake-hint">GAME OVER</p>
            <button type="button" className="w98-btn-ok" onClick={onRetry}>RETRY</button>
          </div>
        )}
      </div>
    </div>
  )
}

// Wrapper holds a remount key so RETRY fully re-initializes the canvas effect
export default function BreakoutGame({ onClose }) {
  const [runKey, setRunKey] = useState(0)
  return (
    <GameInstance
      key={runKey}
      onClose={onClose}
      onRetry={() => setRunKey(k => k + 1)}
    />
  )
}
