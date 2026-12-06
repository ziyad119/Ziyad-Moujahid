import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource-variable/fraunces/opsz.css'
import './index.css'
import { App } from './App'

const root = document.getElementById('root')!
const tree = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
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
