import { useEffect, useRef, useState } from 'react'
import { useCanvasTheme } from '../theme/ThemeContext'
import {
  SOUND_TRACKS, getAmbientTrack, setAmbientTrack,
  getAmbientVolume, setAmbientVolume, getFrequencyBins, playClick,
} from '../utils/sound'

const BARS = 16
const FRAME_MS = 1000 / 24

export default function AnandAmp({ musicOn, onToggleMusic, onClose }) {
  const { colorsRef, reducedMotion } = useCanvasTheme()
  const [collapsed, setCollapsed] = useState(false)
  const [trackId, setTrackId] = useState(() => getAmbientTrack().id)
  const [vol, setVol] = useState(() => Math.round(getAmbientVolume() * 100))
  const canvasRef = useRef(null)

  const trackIdx = Math.max(0, SOUND_TRACKS.findIndex(t => t.id === trackId))
  const track = SOUND_TRACKS[trackIdx]

  const switchTrack = (nextIdx) => {
    const wrapped = (nextIdx + SOUND_TRACKS.length) % SOUND_TRACKS.length
    const next = SOUND_TRACKS[wrapped]
    playClick()
    setTrackId(next.id)
    setAmbientTrack(next.id)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || collapsed) return undefined
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = 0

    const drawStatic = () => {
      const c = colorsRef.current
      ctx.fillStyle = c.bg
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = c.border
      const bw = Math.floor((canvas.width - 8) / BARS)
      for (let i = 0; i < BARS; i++) {
        ctx.fillRect(4 + i * bw, canvas.height - 4, bw - 2, 2)
      }
    }

    if (!musicOn || reducedMotion) {
      drawStatic()
      return undefined
    }

    const tick = (ts) => {
      if (document.hidden) { raf = requestAnimationFrame(tick); return }
      if (ts - last >= FRAME_MS) {
        last = ts
        const c = colorsRef.current
        const bins = getFrequencyBins(BARS)
        ctx.fillStyle = c.bg
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const bw = Math.floor((canvas.width - 8) / BARS)
        for (let i = 0; i < BARS; i++) {
          const h = Math.max(2, Math.round(bins[i] * (canvas.height - 6)))
          ctx.fillStyle = i % 3 === 0 ? c.c2 : c.c1
          ctx.fillRect(4 + i * bw, canvas.height - 2 - h, bw - 2, h)
        }
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [musicOn, collapsed, reducedMotion, colorsRef])

  return (
    <aside className="anandamp" role="region" aria-label="AnandAmp chiptune synthesizer">
      <div className="anandamp-titlebar">
        <span className="anandamp-brand">♪ ANANDAMP v1.0</span>
        <div className="anandamp-win-ctrls">
          <button
            type="button"
            className="w98-ctrl"
            onClick={() => { playClick(); setCollapsed(v => !v) }}
            aria-label={collapsed ? 'Expand AnandAmp' : 'Shade AnandAmp'}
            title={collapsed ? 'Expand' : 'Windowshade'}
          >
            {collapsed ? '□' : '_'}
          </button>
          <button
            type="button"
            className="w98-ctrl w98-close-sm"
            onClick={() => { playClick(); onClose() }}
            aria-label="Close AnandAmp"
          >
            ✕
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="anandamp-body">
          <div className="anandamp-lcd">
            <canvas ref={canvasRef} width={248} height={38} className="anandamp-canvas" aria-hidden="true" />
            <div className="anandamp-track">{track.title}</div>
            <div className="anandamp-meta">
              {musicOn ? 'PLAYING' : 'PAUSED'} · {track.bpm ? `${track.bpm} BPM` : 'ADAPTIVE'}
            </div>
          </div>

          <div className="anandamp-controls">
            <button type="button" className="dp-btn" onClick={() => switchTrack(trackIdx - 1)} aria-label="Previous track">⏮</button>
            <button type="button" className={`dp-btn${musicOn ? ' dp-btn-on' : ''}`} onClick={onToggleMusic} aria-pressed={musicOn}>
              {musicOn ? '❚❚ PAUSE' : '▶ PLAY'}
            </button>
            <button type="button" className="dp-btn" onClick={() => switchTrack(trackIdx + 1)} aria-label="Next track">⏭</button>
          </div>

          <label className="anandamp-vol">
            <span>VOL</span>
            <input
              type="range"
              min="0"
              max="100"
              value={vol}
              aria-label="AnandAmp volume"
              onChange={(e) => {
                const next = Number(e.target.value)
                setVol(next)
                setAmbientVolume(next / 100)
              }}
            />
            <span>{vol}%</span>
          </label>
        </div>
      )}
    </aside>
  )
}
