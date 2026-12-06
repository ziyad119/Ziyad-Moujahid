import { useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { tween } from '../lib/motion'

type Props = { to: number; decimals?: number; prefix?: string; suffix?: string }

const fmt = (n: number, decimals: number) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

/**
 * El HTML prerenderizado (y lectores de pantalla) muestran siempre el valor final.
 * Con JS, la cifra cuenta desde 0 la primera vez que entra en pantalla.
 */
export function Counter({ to, decimals = 0, prefix = '', suffix = '' }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const [val, setVal] = useState(to)
  useEffect(() => {
    const el = ref.current
    if (!el || reduce || !('IntersectionObserver' in window)) return
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight && r.bottom > 0) return // ya visible al cargar: no parpadear
    setVal(0)
    let stop: (() => void) | undefined
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      stop = tween(0, to, 2000, setVal)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      stop?.()
    }
  }, [to, reduce])
  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden>
        {prefix}
        {fmt(val, decimals)}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {fmt(to, decimals)}
        {suffix}
      </span>
    </span>
  )
}
