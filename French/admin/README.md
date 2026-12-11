# French Crepes · Staff area

Private dashboard for the manager of **French Crepes**: orders, menu & prices,
opening hours, announcement banner, texts and photos.

## Structure

```
admin/
├── index.html            Staff area (PIN screen + dashboard)
├── css/admin.css         Styles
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
- The PIN is a simple lock for a demo. Before real customer data is stored,
  add proper sign-in (for example Supabase Auth or Cloudflare Access).

## Good to know

Changes are saved in this browser (localStorage) and appear on the public site
opened in the same browser. A database is needed to share them across devices.
