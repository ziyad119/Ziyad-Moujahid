/** Precarga el código de una página al pasar el ratón o enfocar un enlace: la navegación es instantánea. */
const loaders: Record<string, () => Promise<unknown>> = {
  '/nosotros': () => import('../pages/About'),
  '/carta': () => import('../pages/Carta'),
  '/galeria': () => import('../pages/Gallery'),
  '/preguntas-frecuentes': () => import('../pages/Faq'),
  '/reservas': () => import('../pages/Reservas'),
  '/aviso-legal': () => import('../pages/Legal'),
  '/privacidad': () => import('../pages/Privacy'),
}
const done = new Set<string>()
export function prefetch(path: string) {
  if (done.has(path) || !loaders[path]) return
  done.add(path)
  loaders[path]().catch(() => done.delete(path))
}
export const prefetchProps = (path: string) => ({
  onMouseEnter: () => prefetch(path),
  onFocus: () => prefetch(path),
  onTouchStart: () => prefetch(path),
})
