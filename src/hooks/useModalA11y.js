import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

const CLOSE_BTN_SELECTOR =
  '.snake-close, .w98-close-sm, .terminal-close, [aria-label^="Close"]'

let scrollLockCount = 0
let savedBodyOverflow = ''

export function useModalA11y(containerRef, onClose, options = {}) {
  const { lockScroll = true } = options
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const prevFocus = document.activeElement
    const el = containerRef.current
    if (!el) return

    // Lock background scroll while a modal is open (ref-counted for safe nested/rapid swaps)
    if (lockScroll) {
      if (scrollLockCount === 0) {
        savedBodyOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
      }
      scrollLockCount += 1
    }

    // Choose initial focus: prefer [data-modal-initial], then first visible non-close focusable,
    // otherwise focus the modal container itself so pressing Enter/Space never auto-closes games.
    const visibleFocusables = Array.from(el.querySelectorAll(FOCUSABLE)).filter(
      n => n.offsetParent !== null
    )
    const explicitTarget = visibleFocusables.find(n => n.hasAttribute('data-modal-initial'))
    const primaryTarget = explicitTarget || visibleFocusables.find(n => !n.matches(CLOSE_BTN_SELECTOR))

    if (primaryTarget) {
      primaryTarget.focus({ preventScroll: true })
    } else {
      el.focus({ preventScroll: true })
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onCloseRef.current?.()
        return
      }
      if (e.key !== 'Tab') return

      // Allow inputs/textareas that opt into Tab indentation (e.g. CodeTyper) to handle Tab itself;
      // Shift+Tab still lets keyboard users leave the field cleanly.
      if (!e.shiftKey && e.target?.closest?.('[data-allow-tab="true"]')) {
        return
      }

      const nodes = Array.from(el.querySelectorAll(FOCUSABLE)).filter(
        n => n.offsetParent !== null
      )
      if (nodes.length === 0) {
        e.preventDefault()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === first || !el.contains(document.activeElement)) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last || !el.contains(document.activeElement)) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      if (lockScroll) {
        scrollLockCount = Math.max(0, scrollLockCount - 1)
        if (scrollLockCount === 0) {
          document.body.style.overflow = savedBodyOverflow
        }
      }
      if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
        prevFocus.focus({ preventScroll: true })
      }
    }
  }, [containerRef, lockScroll])
}
