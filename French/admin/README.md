# French Crepes · Staff area

Private dashboard for the manager of **French Crepes**: orders, menu & prices,
opening hours, announcement banner, texts and photos.

## Structure

```
admin/
├── index.html            Staff area (PIN screen + dashboard)
├── css/admin.css         Styles
├── src/3d/               Readable source of the 3D scene
├── js/login-3d.js        3D scene, ready to use (built from src/3d/)
├── js/data.js            Shared content + storage helpers (same file as the public site)
├── js/admin.js           Dashboard logic
├── assets/img/           Favicon
└── robots.txt            Keeps the staff area out of Google
```

## Deploy

Place this folder at `/admin/` on the **same domain** as the public website,
for example `https://your-domain/admin/`. The "View site" link goes to `../`.

## Access

- Default PIN: **1234**. Change it on first login in **Settings**.
- The PIN is a basic lock. If the shop starts storing customer details here,
  switch to a proper sign-in (for example Supabase Auth or Cloudflare Access).

## Good to know

Changes are saved in this browser (localStorage) and appear on the public site
opened in the same browser. A database is needed to share them across devices.

## 3D scene

The PIN screen shows a real-time 3D crêpe stand (Three.js, WebGL). It is built in code, in
the usual 3D production order, all in `src/3d/crepe-stand.js`:

1. **Blockout**: grey boxes for proportions and camera
2. **Model**: final shapes (counter, striped awning, griddles, crêpes, stools, plant, menu board)
3. **Color**: brand palette
4. **Texture**: wood, awning stripes, cobblestones, crêpe and sign, drawn on canvas
5. **Materials**: physically based (roughness, metalness, reflections)
6. **Sky**: gradient sky, sun, drifting clouds, fog and outdoor light

`js/login-3d.js` is the ready-to-use build (Three.js included, nothing to install).
To rebuild after editing `src/3d/`: `npx esbuild src/3d/login-3d.js --bundle --minify --format=esm --outfile=js/login-3d.js`
(with `three` installed by `npm i three esbuild`).

Performance: animation pauses when the scene is off screen, lighter settings on phones,
no animation when "reduce motion" is on. Without WebGL the original illustration stays.

Buttons at the bottom of the PIN screen switch between the six steps.
