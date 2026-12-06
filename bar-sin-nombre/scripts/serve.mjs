/**
 * Servidor estático que imita a Netlify / Cloudflare Pages para probar el build:
 * URLs limpias (/carta -> carta.html), 404.html con estado 404 y cabeceras de dist/_headers.
 * Uso: npm run preview  (puerto 4173, o PORT=xxxx)
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'

const root = join(process.cwd(), 'dist')
const port = Number(process.env.PORT || 4173)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' }

// Parser mínimo del formato _headers
const rules = []
if (existsSync(join(root, '_headers'))) {
  let cur
  for (const line of readFileSync(join(root, '_headers'), 'utf8').split('\n')) {
    if (!line.trim()) continue
    if (!line.startsWith(' ')) rules.push((cur = { pattern: line.trim(), headers: {} }))
    else if (cur) {
      const i = line.indexOf(':')
      cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim()
    }
  }
}
const match = (p, url) => (p.endsWith('*') ? url.startsWith(p.slice(0, -1)) : p === url)

createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const safe = normalize(url).replace(/^(\.\.[/\\])+/, '')
  const candidates = [join(root, safe), join(root, safe + '.html'), join(root, safe, 'index.html')]
  let file = candidates.find((f) => f.startsWith(root) && existsSync(f) && statSync(f).isFile())
  let status = 200
  if (!file) [file, status] = [join(root, '404.html'), 404]
  for (const r of rules) if (match(r.pattern, url)) for (const [k, v] of Object.entries(r.headers)) res.setHeader(k, v)
  const type = types[extname(file)] || 'application/octet-stream'
  let body = readFileSync(file)
  const headers = { 'Content-Type': type, Vary: 'Accept-Encoding' }
  // Compresión como en Netlify/Cloudflare (Brotli si el navegador lo acepta)
  if (/text|javascript|json|svg|manifest/.test(type)) {
    const enc = String(req.headers['accept-encoding'] || '')
    if (enc.includes('br')) [body, headers['Content-Encoding']] = [brotliCompressSync(body), 'br']
    else if (enc.includes('gzip')) [body, headers['Content-Encoding']] = [gzipSync(body), 'gzip']
  }
  res.writeHead(status, headers)
  res.end(body)
}).listen(port, () => console.log(`Sirviendo dist/ en http://localhost:${port}`))
