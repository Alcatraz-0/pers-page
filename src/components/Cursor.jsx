import { useEffect } from 'react'
import { useCanvasTheme } from '../theme/ThemeContext'
import { storageGet } from '../utils/storage'

const TRAIL_LEN = 6
const POOL_SIZE = 24

// Unified, idle-sleeping, reduced-motion-safe pixel cursor trail + pooled sparkle particles
export default function Cursor() {
  const { colorsRef, reducedMotion, cleanMode } = useCanvasTheme()

  useEffect(() => {
    if (cleanMode) return undefined
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return undefined

    document.body.classList.add('custom-cursor')

    if (reducedMotion) {
      return () => { document.body.classList.remove('custom-cursor') }
    }

    let rainbow = storageGet('cursor-rainbow') === '1'
    const onUpgrade = (e) => {
      if (e.detail === 'cursor-rainbow') rainbow = true
    }
    window.addEventListener('upgrade-unlocked', onUpgrade)

    // Pre-allocated pixel trail nodes
    const trails = Array.from({ length: TRAIL_LEN }, (_, i) => {
      const el = document.createElement('div')
      el.className = 'cursor-trail'
      el.style.opacity = '0'
      el.style.width = el.style.height = `${Math.max(2, 4.4 - i * 0.4)}px`
      document.body.appendChild(el)
      return el
    })

    // Pre-allocated sparkle pool (no DOM churn, no forced offsetWidth reflow)
    const pool = Array.from({ length: POOL_SIZE }, () => {
      const el = document.createElement('div')
      el.className = 'cursor-sparkle'
      el.style.opacity = '0'
      document.body.appendChild(el)
      return { el, active: false, x: 0, y: 0, vx: 0, vy: 0, alpha: 0, decay: 0.05 }
    })

    let poolIdx = 0
    let mx = -100, my = -100
    let lastSpawnX = -99, lastSpawnY = -99
    let moved = false
    let idleFrames = 0
    let raf = 0

    const positions = Array.from({ length: TRAIL_LEN }, () => ({ x: -100, y: -100 }))

    function spawnOne(x, y) {
      const p = pool[poolIdx % POOL_SIZE]
      poolIdx++
      const size = 2 + ((Math.random() * 3) | 0)
      p.active = true
      p.x = x + (Math.random() - 0.5) * 8
      p.y = y + (Math.random() - 0.5) * 8
      p.vx = (Math.random() - 0.5) * 2.2
      p.vy = -(Math.random() * 1.8 + 0.8)
      p.alpha = 0.9
      p.decay = 0.045 + Math.random() * 0.03
      p.el.style.width = `${size}px`
      p.el.style.height = `${size}px`
      const pal = colorsRef.current.sparkles
      p.el.style.background = rainbow
        ? pal[(Math.random() * pal.length) | 0]
        : (poolIdx % 2 === 0 ? colorsRef.current.c1 : colorsRef.current.c2)
    }

    function schedule() {
      if (!raf && !document.hidden) {
        raf = requestAnimationFrame(loop)
      }
    }

    const onMove = (e) => {
      mx = e.clientX
      my = e.clientY
      moved = true
      idleFrames = 0
      const dx = mx - lastSpawnX
      const dy = my - lastSpawnY
      if (dx * dx + dy * dy > 64) {
        spawnOne(mx, my)
        if (rainbow) spawnOne(mx, my)
        lastSpawnX = mx
        lastSpawnY = my
      }
      schedule()
    }

    const onLeave = () => {
      trails.forEach(el => { el.style.opacity = '0' })
    }

    function loop() {
      raf = 0
      if (document.hidden) return

      positions.unshift({ x: mx, y: my })
      positions.length = TRAIL_LEN

      if (moved) {
        moved = false
      } else {
        idleFrames++
      }

      const trailActive = idleFrames < TRAIL_LEN + 2
      trails.forEach((el, i) => {
        el.style.transform = `translate3d(${positions[i].x - 2}px, ${positions[i].y - 2}px, 0)`
        el.style.opacity = trailActive ? String(Math.max(0, 0.5 - i * 0.07)) : '0'
      })

      let anySparkle = false
      for (const p of pool) {
        if (!p.active) continue
        p.x += p.vx
        p.y += p.vy
        p.alpha -= p.decay
        if (p.alpha <= 0) {
          p.active = false
          p.el.style.opacity = '0'
        } else {
          anySparkle = true
          p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
          p.el.style.opacity = String(p.alpha)
        }
      }

      // Sleep completely when mouse is idle and all particles have faded
      if (trailActive || anySparkle) {
        raf = requestAnimationFrame(loop)
      }
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('upgrade-unlocked', onUpgrade)
      if (raf) cancelAnimationFrame(raf)
      document.body.classList.remove('custom-cursor')
      trails.forEach(el => el.remove())
      pool.forEach(p => p.el.remove())
    }
  }, [colorsRef, reducedMotion, cleanMode])

  return null
}
