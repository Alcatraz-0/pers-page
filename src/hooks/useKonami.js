import { useEffect } from 'react'

const SEQ = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'b', 'a',
]

// Precomputed KMP prefix table so overlapping sequences (e.g. ↑↑↑↓↓←→←→BA) match properly
const LPS = (() => {
  const lps = new Array(SEQ.length).fill(0)
  let len = 0
  for (let i = 1; i < SEQ.length; i++) {
    while (len > 0 && SEQ[i] !== SEQ[len]) len = lps[len - 1]
    if (SEQ[i] === SEQ[len]) len++
    lps[i] = len
  }
  return lps
})()

export function useKonami(onActivate) {
  useEffect(() => {
    let i = 0
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      while (i > 0 && key !== SEQ[i]) {
        i = LPS[i - 1]
      }
      if (key === SEQ[i]) {
        i++
        if (i === SEQ.length) {
          i = 0
          onActivate()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onActivate])
}
