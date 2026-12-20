import { useEffect, useState } from 'react'

export function useActiveSection(ids) {
  const [active, setActive] = useState('')

  useEffect(() => {
    const observers = ids.map(id => {
      const el = document.getElementById(id)
      if (!el) return null

      const observer = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActive(id) },
        { rootMargin: '-40% 0px -55% 0px' }
      )
      observer.observe(el)
      return observer
    })

    const onScroll = () => {
      const first = document.getElementById(ids[0])
      if (first && first.getBoundingClientRect().top > window.innerHeight * 0.45) {
        setActive('')
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observers.forEach(o => o?.disconnect())
      window.removeEventListener('scroll', onScroll)
    }
  }, [ids])

  return active
}
