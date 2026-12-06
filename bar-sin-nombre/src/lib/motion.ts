import { useEffect, type RefObject } from 'react'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

/** Interpolación numérica mínima (sustituye a `animate` de framer-motion: ~40 KB menos). */
export function tween(from: number, to: number, ms: number, onUpdate: (v: number) => void) {
  let raf = 0
  const t0 = performance.now()
  const frame = (now: number) => {
    const t = Math.min(1, (now - t0) / ms)
    onUpdate(from + (to - from) * easeOutExpo(t))
    if (t < 1) raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(raf)
}

/**
 * Parallax ligero: desplaza `target` en Y según el progreso de scroll de `section`.
 * Solo escribe `transform` (compositor), una vez por frame, y se desactiva con reduced-motion.
 */
export function useParallax(section: RefObject<HTMLElement | null>, target: RefObject<HTMLElement | null>, distance: number) {
  useEffect(() => {
    const s = section.current
    const el = target.current
    if (!s || !el || reduced()) return
    let raf = 0
    const update = () => {
      raf = 0
      const r = s.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / r.height))
      el.style.transform = `translate3d(0, ${(p * distance).toFixed(1)}px, 0)`
    }
    const onScroll = () => (raf ||= requestAnimationFrame(update))
    window.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [section, target, distance])
}
