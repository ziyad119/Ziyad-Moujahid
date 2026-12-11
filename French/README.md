# French Crepes · Public website

Customer website for **French Crepes**, 290 West Green Road, London N15 3QR.
Static site: no build step, no server code, works on any static host.

## Structure

```
public/
├── index.html            Home page (hero, menu, order basket, reviews, visit)
├── 404.html              "Page not found" page
├── css/style.css         All styles and animations
├── js/data.js            Default content (menu, prices, hours, reviews) + storage helpers
├── js/main.js            Page logic (rendering, open/closed status, WhatsApp order)
├── assets/img/           Favicon, app icons, social share image
├── site.webmanifest      "Add to home screen" settings
├── robots.txt            Search engine rules
└── sitemap.xml           Page list for Google
```

## Deploy

1. Upload the **contents** of this folder to the root of the domain
   (Cloudflare Pages, Netlify, GitHub Pages or any web host).
2. Upload the **admin** package into a folder named `admin/` on the same domain,
   so the staff area is at `https://your-domain/admin/`.
3. Replace `https://www.example.com` in `robots.txt` and `sitemap.xml` with the real domain.

The public site and the staff area must be on the **same domain**: they share the
content saved by the staff area.

## Editing content

The manager edits menu, prices, hours, texts and photos from the staff area (`/admin/`).
Default content lives in `js/data.js`. Keep this file identical in both packages.

> Note: changes made in the staff area are stored in the browser (localStorage).
> To show them on every customer's device, connect a small database
> (for example Supabase); only `fcLoad` / `fcSave` in `js/data.js` need to change.

## Browser support

Latest Chrome, Safari (iOS and macOS), Firefox and Edge. Respects "reduce motion".
