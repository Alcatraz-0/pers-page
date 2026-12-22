import { useEffect, useRef, useState } from 'react'
import { useCanvasTheme } from '../theme/ThemeContext'
import { COMPANION_MAP, getActiveCompanion } from '../utils/companions'

const PX = 4
const FPS = 12
const FRAME_MS = 1000 / FPS

function paintFrame(ctx, canvas, frames, frameIdx, colors) {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const palette = [null, colors.c1, colors.c2 || colors.c1, colors.ink || colors.c1]
  frames[frameIdx].forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell > 0 && palette[cell]) {
        ctx.fillStyle = palette[cell]
        ctx.fillRect(x * PX, y * PX, PX, PX)
      }
    })
  })
}

export default function PixelSprite() {
  const { colors, colorsRef, reducedMotion } = useCanvasTheme()
  const [companionId, setCompanionId] = useState(getActiveCompanion)
  const framesRef = useRef((COMPANION_MAP[companionId] || COMPANION_MAP.explorer).frames)
  framesRef.current = (COMPANION_MAP[companionId] || COMPANION_MAP.explorer).frames
  const ref = useRef(null)

  useEffect(() => {
    const sync = () => setCompanionId(getActiveCompanion())
    window.addEventListener('companion-change', sync)
    return () => window.removeEventListener('companion-change', sync)
  }, [])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')

    const frames = framesRef.current
    const cols = frames[0][0].length
    const rows = frames[0].length
    canvas.width = cols * PX
    canvas.height = rows * PX

    if (reducedMotion) {
      paintFrame(ctx, canvas, frames, 0, colorsRef.current)
      return undefined
    }

    let frame = 0
    let tick = 0
    let raf = null
    let visible = true
    let lastFrame = 0

    function draw(ts) {
      if (!visible || document.hidden) { raf = null; return }
      if (ts - lastFrame < FRAME_MS) { raf = requestAnimationFrame(draw); return }
      lastFrame = ts

      paintFrame(ctx, canvas, framesRef.current, frame, colorsRef.current)

      tick++
      if (tick % 4 === 0) frame = (frame + 1) % 2
      raf = requestAnimationFrame(draw)
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !document.hidden && !raf) raf = requestAnimationFrame(draw)
    }, { threshold: 0 })
    io.observe(canvas)

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = null }
      } else if (visible && !raf) {
        raf = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    raf = requestAnimationFrame(draw)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      raf = null
      document.removeEventListener('visibilitychange', onVisibility)
      io.disconnect()
    }
  }, [colorsRef, reducedMotion, companionId])

  // Repaint static frame cleanly when accent or companion changes under reduced motion
  useEffect(() => {
    if (!reducedMotion || !ref.current) return
    paintFrame(ref.current.getContext('2d'), ref.current, framesRef.current, 0, colors)
  }, [colors, reducedMotion, companionId])

  return (
    <canvas
      ref={ref}
      style={{ imageRendering: 'pixelated', display: 'block' }}
    />
  )
}
