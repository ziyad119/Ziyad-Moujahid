import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router'
import { App } from './App'

const tree = (url: string) => (
  <StrictMode>
    <StaticRouter location={url}>
      <App />
    </StaticRouter>
  </StrictMode>
)

/**
 * Genera el HTML estático de una ruta (usado por scripts/prerender.mjs).
 * 1) Un primer prerender resuelve los componentes lazy (las páginas se cargan bajo demanda).
 * 2) Con todo resuelto, renderToString produce HTML completo y síncrono, sin los scripts en línea
 *    que React usa para completar Suspense (bloqueados por nuestra CSP estricta).
 */
export async function render(url: string): Promise<string> {
  const { prelude } = await prerenderToNodeStream(tree(url))
  for await (const _ of prelude as unknown as AsyncIterable<unknown>) void _
  return renderToString(tree(url))
}
