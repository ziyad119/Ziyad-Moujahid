import { StrictMode, useEffect } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource-variable/fraunces/opsz.css'
import './index.css'
import { App } from './App'

const ARTIFACT = import.meta.env.MODE === 'artifact'

/* Versión «artifact»: la página vive en un marco donde solo el #nombre se conserva en la URL.
   La ruta se guarda como #carta, #reservas…; un # desconocido (p. ej. #contenido) no cambia de página. */
const routes = ['nosotros', 'carta', 'galeria', 'preguntas-frecuentes', 'reservas', 'aviso-legal', 'privacidad']
const hashPath = () => {
  const h = window.location.hash.slice(1)
  return routes.includes(h) ? `/${h}` : null
}

function HashSync() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const want = pathname === '/' ? '' : pathname.slice(1)
    const cur = window.location.hash.slice(1)
    if (cur !== want && (routes.includes(cur) || want)) {
      try { window.location.hash = want } catch { /* sin acceso a la URL: se ignora */ }
    }
  }, [pathname])
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.slice(1)
      if (h === '') navigate('/')
      else if (routes.includes(h)) navigate(`/${h}`)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [navigate])
  return null
}

const root = document.getElementById('root')!
const tree = (
  <StrictMode>
    {ARTIFACT ? (
      <MemoryRouter initialEntries={[hashPath() ?? '/']}>
        <HashSync />
        <App />
      </MemoryRouter>
    ) : (
      <BrowserRouter>
        <App />
      </BrowserRouter>
    )}
  </StrictMode>
)

// Páginas prerenderizadas: se hidratan. En desarrollo (sin HTML previo): render normal.
if (root.hasChildNodes()) {
  // Los metadatos prerenderizados se sustituyen por los que gestiona React (evita duplicados)
  document.head.querySelectorAll('[data-ssr]').forEach((el) => el.remove())
  hydrateRoot(root, tree)
}
else createRoot(root).render(tree)
;(window as unknown as { __hydrated: boolean }).__hydrated = true
