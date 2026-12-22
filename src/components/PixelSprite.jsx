import { useEffect, useRef } from 'react'
import { useCanvasTheme } from '../theme/ThemeContext'

const FRAMES = [
  [
    [0,0,0,1,1,0,0,0],
    [0,0,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,0],
    [1,1,0,1,1,0,1,1],
    [1,1,1,1,1,1,1,1],
    [0,0,1,0,0,1,0,0],
    [0,1,0,1,1,0,1,0],
    [1,0,0,0,0,0,0,1],
  ],
  [
    [0,0,0,1,1,0,0,0],
    [0,0,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,0],
    [1,1,0,1,1,0,1,1],
    [1,1,1,1,1,1,1,1],
    [0,1,1,0,0,1,1,0],
    [1,0,1,1,1,1,0,1],
    [0,1,0,0,0,0,1,0],
  ],
]

const PX = 4
const FPS = 12
const FRAME_MS = 1000 / FPS

function paintFrame(ctx, canvas, frameIdx, fill) {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = fill
  FRAMES[frameIdx].forEach((row, y) => {
    row.forEach((on, x) => {
      if (on) ctx.fillRect(x * PX, y * PX, PX, PX)
    })
  })
}

export default function PixelSprite() {
  const { colors, colorsRef, reducedMotion } = useCanvasTheme()
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')

    const cols = FRAMES[0][0].length
    const rows = FRAMES[0].length
    canvas.width = cols * PX
    canvas.height = rows * PX

    if (reducedMotion) {
      paintFrame(ctx, canvas, 0, colorsRef.current.c1)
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

      paintFrame(ctx, canvas, frame, colorsRef.current.c1)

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
  }, [colorsRef, reducedMotion])

  // Repaint static frame cleanly when accent changes under reduced motion
  useEffect(() => {
    if (!reducedMotion || !ref.current) return
    paintFrame(ref.current.getContext('2d'), ref.current, 0, colors.c1)
  }, [colors.c1, reducedMotion])

  return (
    <canvas
      ref={ref}
      style={{ imageRendering: 'pixelated', display: 'block' }}
    />
  )
}
