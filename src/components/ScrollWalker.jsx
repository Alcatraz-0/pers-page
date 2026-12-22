import { useEffect, useRef, useState } from 'react'
import PixelSprite from './PixelSprite'

function shouldDisableWalker() {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return (
    window.matchMedia('(hover: none)').matches ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.matchMedia('(max-width: 768px)').matches
  )
}

export default function ScrollWalker() {
  const [disabled, setDisabled] = useState(shouldDisableWalker)
  const wrapRef = useRef(null)
  const spriteRef = useRef(null)
  const [bubble, setBubble] = useState(null)
  const [jumping, setJumping] = useState(false)
  const lastMilestone = useRef(null)
  const bubbleTimer = useRef(null)
  const jumpTimer = useRef(null)

  useEffect(() => {
    const mqTouch = window.matchMedia('(hover: none)')
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mqNarrow = window.matchMedia('(max-width: 768px)')
    const sync = () => setDisabled(mqTouch.matches || mqReduce.matches || mqNarrow.matches)
    mqTouch.addEventListener('change', sync)
    mqReduce.addEventListener('change', sync)
    mqNarrow.addEventListener('change', sync)
    return () => {
      mqTouch.removeEventListener('change', sync)
      mqReduce.removeEventListener('change', sync)
      mqNarrow.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    if (disabled) return
    const el = wrapRef.current
    if (!el) return

    const TOP_OFFSET = 80, BOT_OFFSET = 120

    const showBubble = (text) => {
      clearTimeout(bubbleTimer.current)
      clearTimeout(jumpTimer.current)
      setBubble(text)
      setJumping(true)
      bubbleTimer.current = setTimeout(() => setBubble(null), 2500)
      jumpTimer.current = setTimeout(() => setJumping(false), 400)
    }

    let total = document.body.scrollHeight - window.innerHeight
    let viewH = window.innerHeight
    const recompute = () => {
      total = document.body.scrollHeight - window.innerHeight
      viewH = window.innerHeight
    }

    let rafId = 0
    const write = () => {
      rafId = 0
      if (total <= 0) return
      const progress = Math.min(1, Math.max(0, window.scrollY / total))
      const top = TOP_OFFSET + progress * (viewH - TOP_OFFSET - BOT_OFFSET)
      el.style.transform = `translate3d(0, ${top}px, 0)`
      if (spriteRef.current) {
        spriteRef.current.style.transform = progress < 0.5 ? 'scaleX(1)' : 'scaleX(-1)'
      }

      const pct = Math.round(progress * 100)
      if (pct >= 50 && pct < 55 && lastMilestone.current !== 50) {
        lastMilestone.current = 50
        showBubble('HALFWAY THERE!')
      } else if (pct >= 98 && lastMilestone.current !== 100) {
        lastMilestone.current = 100
        showBubble('YOU MADE IT! ★')
      } else if (pct < 5) {
        lastMilestone.current = 0
      }
    }
    const onScroll = () => {
      if (rafId) return
      rafId = requestAnimationFrame(write)
    }

    write()
    const bodyRo = new ResizeObserver(() => {
      recompute()
      onScroll()
    })
    bodyRo.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', recompute)
    return () => {
      bodyRo.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', recompute)
      if (rafId) cancelAnimationFrame(rafId)
      clearTimeout(bubbleTimer.current)
      clearTimeout(jumpTimer.current)
    }
  }, [disabled])

  if (disabled) return null

  return (
    <div
      ref={wrapRef}
      className={`scroll-walker${jumping ? ' walker-jumping' : ''}`}
      title="Scroll walker"
      aria-hidden="true"
    >
      {bubble && <div className="walker-bubble">{bubble}</div>}
      <div ref={spriteRef} className="walker-sprite">
        <PixelSprite />
      </div>
    </div>
  )
}
