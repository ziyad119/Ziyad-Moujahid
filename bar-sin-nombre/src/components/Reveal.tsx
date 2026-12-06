import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react'

/**
 * Aparición al hacer scroll sin JavaScript de animación:
 * CSS hace la transición y un único IntersectionObserver compartido añade `.is-in`.
 * Sin JS (o si el JS falla) el contenido es visible: solo se oculta bajo `html.js`.
 */
let io: IntersectionObserver | null = null
function observer() {
  if (io || typeof window === 'undefined' || !('IntersectionObserver' in window)) return io
  io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add('is-in')
        io?.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -8% 0px' },
  )
  return io
}

type Props = { children: ReactNode; delay?: number; y?: number; className?: string; as?: ElementType }

export function Reveal({ children, delay = 0, y = 28, className = '', as: Tag = 'div' }: Props) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = observer()
    if (!obs) {
      el.classList.add('is-in')
      return
    }
    obs.observe(el)
    return () => obs.unobserve(el)
  }, [])
  const style = { '--d': `${delay}s`, '--ry': `${y}px` } as CSSProperties
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={style}>
      {children}
    </Tag>
  )
}
