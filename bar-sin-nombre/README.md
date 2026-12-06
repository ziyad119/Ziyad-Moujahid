# Bar Sin Nombre · Sitio web (propuesta de diseño)

Web completa para el **Bar Sin Nombre** (Alcalá la Real, Jaén): React + TypeScript + Tailwind CSS 4 + Framer Motion + Lucide.

> Es una **maqueta de demostración** para presentar al bar. Un aviso discreto lo indica en pantalla
> (`src/components/DemoBanner.tsx`). Elimínalo cuando el propietario apruebe la web.

## Páginas

| URL | Contenido |
| --- | --- |
| `/` | Inicio: hero, cifras de Google, la casa, platos estrella, razones, opiniones, galería, FAQ |
| `/nosotros` | La casa: historia, un día en el bar, servicios |
| `/carta` | Carta completa con precios, buscador y navegación por categorías |
| `/galeria` | Galería filtrable con visor a pantalla completa (teclado y táctil) |
| `/preguntas-frecuentes` | FAQ con datos estructurados (schema.org FAQPage) |
| `/reservas` | Formulario validado que abre WhatsApp con la reserva escrita, teléfonos y mapa |
| `/aviso-legal`, `/privacidad` | Textos legales (LSSI-CE y RGPD) |

## Lanzar en local

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera dist/
npm run preview   # sirve dist/ en http://localhost:4173
```

## Desplegar

La carpeta `dist/` es estática. Ya incluye la redirección SPA para que todas las URLs funcionen:

- **Netlify**: arrastra `dist/` a app.netlify.com/drop, o conecta el repo (build `npm run build`, publish `dist`). Usa `public/_redirects`.
- **Vercel**: importa el repo; usa `vercel.json`.
- **Cloudflare Pages**: build `npm run build`, salida `dist`. Usa `public/_redirects`.

## Qué cambiar antes de publicar

Todo el contenido está en `src/data/`:

- `site.ts`: teléfonos, WhatsApp, valoración, enlaces de Maps y **el dominio** (`url`).
- Modo propuesta: la web lleva `noindex`, `robots.txt` bloquea a los buscadores y el aviso «Propuesta de diseño» es permanente. Al publicar la versión oficial, quita el `noindex` de `index.html`, permite la indexación en `robots.txt`, añade un `sitemap.xml` y elimina `DemoBanner`.
- `menu.ts`: carta y precios (transcritos de la carta más reciente). Los pescados sin precio visible muestran «Consultar».
- `faq.ts`: preguntas frecuentes.
- Fotos en `public/img/` (WebP, 480 y 960 px). Las actuales son fotos de clientes publicadas en Google Maps: **sustituirlas por fotos propias del bar**.
- Pendiente de confirmar con el propietario: dirección exacta, horario completo y los datos fiscales del aviso legal.
