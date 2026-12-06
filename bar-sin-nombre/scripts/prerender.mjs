/**
 * Prerenderizado estático (SSG): genera un HTML completo por ruta a partir del build de cliente.
 *  - Contenido visible sin JavaScript y LCP inmediato.
 *  - <title> y <meta> propios de cada página en el <head>.
 *  - CSS crítico en línea (sin petición bloqueante) y precarga de las fuentes principales.
 *  - 404.html real (estado HTTP 404 en Netlify, Vercel y Cloudflare Pages).
 *  - Cabeceras de seguridad y caché (_headers) con el hash CSP del script en línea.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = 'dist'
const routes = {
  '/': 'src/pages/Home.tsx',
  '/nosotros': 'src/pages/About.tsx',
  '/carta': 'src/pages/Carta.tsx',
  '/galeria': 'src/pages/Gallery.tsx',
  '/preguntas-frecuentes': 'src/pages/Faq.tsx',
  '/reservas': 'src/pages/Reservas.tsx',
  '/aviso-legal': 'src/pages/Legal.tsx',
  '/privacidad': 'src/pages/Privacy.tsx',
  '/404': 'src/pages/NotFound.tsx',
}
// Manifest de Vite: permite precargar (modulepreload) el chunk JS de cada página y así hidratar sin esperas
const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'))
function preloads(src) {
  const seen = new Set()
  const walk = (key) => {
    const e = manifest[key]
    if (!e || e.isEntry || seen.has(e.file)) return
    seen.add(e.file)
    ;(e.imports || []).forEach(walk)
  }
  walk(src)
  return [...seen].map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`)
}
const { render } = await import(pathToFileURL(join(process.cwd(), 'dist-ssr/entry-server.js')).href)

let template = readFileSync(join(dist, 'index.html'), 'utf8')
const assets = readdirSync(join(dist, 'assets'))

// 1. CSS en línea
const cssFile = assets.find((f) => f.endsWith('.css'))
const css = readFileSync(join(dist, 'assets', cssFile), 'utf8')
template = template.replace(/<link rel="stylesheet"[^>]*href="\/assets\/[^"]+\.css"[^>]*>/, `<style>${css}</style>`)

// 2. Precarga de las fuentes que se ven en el primer pantallazo
const fonts = ['inter-latin-wght-normal', 'fraunces-latin-opsz-normal', 'fraunces-latin-opsz-italic']
  .map((p) => assets.find((f) => f.startsWith(p) && f.endsWith('.woff2')))
  .filter(Boolean)
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
  .join('\n    ')
template = template.replace('</title>', `</title>\n    ${fonts}`)

// 3. Quita los metadatos genéricos: cada página aporta los suyos
const generic = [/<title>[\s\S]*?<\/title>/, /<meta\s+name="description"[\s\S]*?\/>/, /<meta property="og:title"[^>]*\/>/, /<meta\s+property="og:description"[\s\S]*?\/>/]
for (const re of generic) template = template.replace(re, '')

const HOIST = /^(?:<title>[\s\S]*?<\/title>|<meta\b[^>]*\/?>|<link\b[^>]*\/?>|<script type="application\/ld\+json">[\s\S]*?<\/script>)/

async function page(url) {
  let body = await render(url)
  const head = [...preloads(routes[url])]
  for (let m = body.match(HOIST); m; m = body.match(HOIST)) {
    head.push(m[0].replace(/^<(\w+)/, '<$1 data-ssr=""'))
    body = body.slice(m[0].length)
  }
  return template.replace('</head>', `    ${head.join('\n    ')}\n  </head>`).replace('<div id="root"></div>', `<div id="root">${body}</div>`)
}

for (const r of Object.keys(routes)) {
  const file = r === '/' ? 'index.html' : `${r.slice(1)}.html`
  writeFileSync(join(dist, file), await page(r))
  console.log('  prerender', r.padEnd(24), '->', file)
}
rmSync(join(dist, '.vite'), { recursive: true, force: true })

// 4. Cabeceras: seguridad + caché. El hash permite el único script en línea sin 'unsafe-inline'.
const inline = template.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? ''
const hash = createHash('sha256').update(inline).digest('base64')
const csp = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${hash}'`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  'frame-src https://maps.google.com https://www.google.com',
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join('; ')
writeFileSync(
  join(dist, '_headers'),
  `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Robots-Tag: noindex, nofollow

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/img/*
  Cache-Control: public, max-age=2592000
`,
)
rmSync('dist-ssr', { recursive: true, force: true })
console.log('  _headers con CSP sha256-' + hash.slice(0, 12) + '…')
