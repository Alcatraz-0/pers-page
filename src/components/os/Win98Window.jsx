import { useRef, useState } from 'react'

export default function Win98Window({
  win,
  isActive,
  icon = '📁',
  onFocus,
  onMinimize,
  onClose,
  onMove,
  children,
}) {
  const dragRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleWindowMouseDown = () => {
    if (!isActive) onFocus?.(win.id)
  }

  const handleTitlePointerDown = (e) => {
    // Do not initiate drag when clicking window control buttons
    if (e.target.closest('button')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return

    onFocus?.(win.id)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    }
    setDragging(true)
  }

  const handleTitlePointerMove = (e) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const nextX = drag.origX + (e.clientX - drag.startX)
    const nextY = drag.origY + (e.clientY - drag.startY)
    onMove?.(win.id, nextX, nextY, {
      vw: window.innerWidth,
      vh: window.innerHeight,
    })
  }

  const finishDrag = (e) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    dragRef.current = null
    setDragging(false)
  }

  return (
    <div
      role="region"
      className={`os-window${isActive ? ' os-window--active' : ''}${win.minimized ? ' os-window--minimized' : ''}${dragging ? ' os-window--dragging' : ''}`}
      style={{
        '--win-x': `${win.x}px`,
        '--win-y': `${win.y}px`,
        '--win-w': `${win.w}px`,
        '--win-h': `${win.h}px`,
        zIndex: win.z,
      }}
      hidden={win.minimized}
      aria-label={win.title}
      onMouseDown={handleWindowMouseDown}
    >
      <div
        className={`os-window-titlebar${isActive ? ' os-window-titlebar--active' : ' os-window-titlebar--inactive'}`}
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        <div className="os-window-title-left">
          <span className="os-window-icon" aria-hidden="true">{icon}</span>
          <span className="os-window-title">{win.title}</span>
        </div>
        <div className="os-window-controls">
          <button
            type="button"
            className="os-win-ctrl"
            aria-label={`Minimize ${win.title}`}
            title="Minimize"
            onClick={(e) => {
              e.stopPropagation()
              onMinimize?.(win.id)
            }}
          >
            _
          </button>
          <button
            type="button"
            className="os-win-ctrl os-win-ctrl--close"
            aria-label={`Close ${win.title}`}
            title="Close"
            onClick={(e) => {
              e.stopPropagation()
              onClose?.(win.id)
            }}
          >
            ✕
          </button>
        </div>
      </div>
      <div className="os-window-body">
        {children}
      </div>
    </div>
  )
}
