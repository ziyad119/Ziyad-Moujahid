# Bar Sin Nombre · Sitio web (propuesta de diseño)

Web completa para el **Bar Sin Nombre** (Alcalá la Real, Jaén): React 19 + TypeScript + Tailwind CSS 4 + Framer Motion + Lucide,
con **prerenderizado estático** de cada página (HTML completo, legible sin JavaScript).

> Es una **maqueta de demostración** para presentar al bar. Un aviso permanente lo indica en pantalla
> (`src/components/DemoBanner.tsx`) y la web no se indexa. Ver «Modo propuesta» más abajo.

## Páginas

| URL | Contenido |
| --- | --- |
| `/` | Inicio: hero, cifras de Google, la casa, platos estrella, razones, opiniones, galería, FAQ |
| `/nosotros` | La casa: historia, un día en el bar, servicios |
| `/carta` | Carta completa con precios, buscador y navegación por categorías |
| `/galeria` | Galería filtrable con visor a pantalla completa (teclado, táctil, foco atrapado) |
| `/preguntas-frecuentes` | Preguntas frecuentes en acordeón accesible |
| `/reservas` | Formulario validado que abre WhatsApp con la reserva escrita, teléfonos y mapa (se carga solo al pulsar, RGPD) |
| `/aviso-legal`, `/privacidad` | Textos legales (LSSI-CE y RGPD) |
| cualquier otra | Página 404 con estado HTTP 404 real |

## Lanzar en local

```bash
npm install
npm run dev       # desarrollo: http://localhost:5173
npm run build     # typecheck + build cliente + SSR + prerender → dist/
npm run preview   # sirve dist/ como en producción: http://localhost:4173
```

`npm run preview` (`scripts/serve.mjs`) imita a Netlify: URLs limpias, 404 real, cabeceras de `dist/_headers` y compresión Brotli/gzip.

## Cómo está construida

- **SSG**: `src/entry-server.tsx` renderiza cada ruta y `scripts/prerender.mjs` escribe `dist/<ruta>.html` con el CSS
  crítico en línea, título y metadatos por página, `modulepreload` de los chunks de esa ruta y `404.html`.
  El cliente hidrata (`hydrateRoot`).
- **Seguridad**: `prerender.mjs` genera `dist/_headers` con CSP estricta (hash del único script en línea),
  HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, caché inmutable para `/assets/*`
  y `X-Robots-Tag: noindex`.
- **Rendimiento**: Framer Motion se carga en diferido (`LazyMotion`), animaciones de entrada en CSS sin opacidad 0
  (no retrasan el LCP), un único IntersectionObserver para las apariciones, imágenes **AVIF + WebP** en 160/480/960 px
  con dimensiones reservadas (CLS 0) y precarga de rutas al pasar el ratón.
- **Accesibilidad**: WCAG 2.2 AA sin incidencias en axe-core (escritorio y móvil, las 9 páginas), menú y visor
  con foco atrapado e `inert`, enlace «Saltar al contenido», `prefers-reduced-motion` respetado.

Lighthouse móvil (servidor local comprimido): Rendimiento 88–98 · Accesibilidad 100 · Buenas prácticas 100.
(SEO ≈ 65 a propósito: la propuesta lleva `noindex`.)

## Desplegar

`dist/` es 100 % estático:

- **Netlify**: arrastra `dist/` a app.netlify.com/drop, o conecta el repo (build `npm run build`, publish `dist`).
  Netlify lee `_headers` y sirve `404.html` automáticamente.
- **Cloudflare Pages**: build `npm run build`, salida `dist`. También lee `_headers` y `404.html`.
- **Vercel**: importa el repo; `vercel.json` activa las URLs limpias (las cabeceras de `_headers` habría que copiarlas a `vercel.json`).

## Qué cambiar antes de publicar

Todo el contenido está en `src/data/`:

- `site.ts`: teléfonos, WhatsApp, horario de apertura (`opensAt`), valoración, enlaces de Maps y **el dominio** (`url`).
- `menu.ts`: carta y precios (transcritos de la carta más reciente). Los pescados sin precio visible muestran «Consultar».
- `faq.ts`: preguntas frecuentes.
- Fotos en `public/img/` (`nombre-{160,480,960}.{avif,webp}`). Las actuales son fotos de clientes publicadas en Google Maps:
  **sustituirlas por fotos propias del bar**.
- Pendiente de confirmar con el propietario: dirección exacta, horario completo y los datos fiscales del aviso legal.

### Modo propuesta → versión oficial

Mientras sea una propuesta: `noindex` en `index.html` y en `_headers`, `robots.txt` con `Disallow: /`, sin URL canónica
ni datos estructurados, y aviso «Propuesta de diseño» permanente. Cuando el propietario la apruebe:

1. Quitar `DemoBanner` de `src/App.tsx` y « · Propuesta» de los títulos (`src/components/Seo.tsx`).
2. Quitar el `noindex` de `index.html` y de `scripts/prerender.mjs`; permitir la indexación en `robots.txt`.
3. Añadir URL canónica, `sitemap.xml` y datos estructurados `Restaurant` con el dominio definitivo.
