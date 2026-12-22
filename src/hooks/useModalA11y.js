import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

const CLOSE_BTN_SELECTOR =
  '.snake-close, .w98-close-sm, .terminal-close, [aria-label^="Close"]'

// Module-level LIFO stack so nested/stacked modals (e.g. Terminal -> Game -> ErrorBoundary)
// route Escape and Tab trapping strictly to the topmost open modal.
const modalStack = []
let scrollLockCount = 0
let savedBodyOverflow = ''

export function hasOpenModal() {
  return modalStack.length > 0
}

function isFocusableVisible(node) {
  if (!node || !node.isConnected) return false
  const style = window.getComputedStyle(node)
  if (style.display === 'none' || style.visibility === 'hidden') return false
  if (node.closest('[hidden], [inert], [aria-hidden="true"]')) return false
  const rect = node.getBoundingClientRect()
  return rect.width > 0 || rect.height > 0
}

export function useModalA11y(containerRef, onClose, options = {}) {
  const { lockScroll = true } = options
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const prevFocus = document.activeElement
    const el = containerRef.current
    if (!el) return

    const entry = { el, onCloseRef }
    modalStack.push(entry)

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
    const visibleFocusables = Array.from(el.querySelectorAll(FOCUSABLE)).filter(isFocusableVisible)
    const explicitTarget = visibleFocusables.find(n => n.hasAttribute('data-modal-initial'))
    const primaryTarget = explicitTarget || visibleFocusables.find(n => !n.matches(CLOSE_BTN_SELECTOR))

    if (primaryTarget) {
      primaryTarget.focus({ preventScroll: true })
    } else {
      el.focus({ preventScroll: true })
    }

    const onKeyDown = (e) => {
      // Only the topmost modal in LIFO order handles Escape and Tab trapping
      if (modalStack[modalStack.length - 1] !== entry) return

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

      const nodes = Array.from(el.querySelectorAll(FOCUSABLE)).filter(isFocusableVisible)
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
      const idx = modalStack.indexOf(entry)
      if (idx !== -1) modalStack.splice(idx, 1)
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
