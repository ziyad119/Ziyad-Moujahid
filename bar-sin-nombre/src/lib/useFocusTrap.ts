import { useEffect, type RefObject } from 'react'

const NONE: string[] = []
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'

/**
 * Mantiene el foco dentro de `ref` mientras `active` sea true, cierra con Escape
 * y devuelve el foco al elemento que lo tenía al abrir. Además vuelve inerte el resto de la página.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, onEscape?: () => void, keepOutside: string[] = NONE) {
  useEffect(() => {
    if (!active) return
    const node = ref.current
    if (!node) return
    const previous = document.activeElement as HTMLElement | null
    const outside = ['#contenido', 'body > #root > footer', 'header', ...keepOutside]
      .flatMap((sel) => Array.from(document.querySelectorAll<HTMLElement>(sel)))
      .filter((el) => !el.contains(node) && !node.contains(el))
    outside.forEach((el) => el.setAttribute('inert', ''))
    document.body.style.overflow = 'hidden'

    const first = node.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape?.()
        return
      }
      if (e.key !== 'Tab') return
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const [a, z] = [items[0], items[items.length - 1]]
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      outside.forEach((el) => el.removeAttribute('inert'))
      document.body.style.overflow = ''
      previous?.focus?.({ preventScroll: true })
    }
  }, [active, ref, onEscape, keepOutside])
}
