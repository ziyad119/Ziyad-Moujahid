# French Crepes – site de démonstration

- `public/` : le site pour les clients (menu, commande, avis, horaires).
- `admin/` : l'espace du gérant (code PIN par défaut : 1234) pour modifier le menu, les prix, les horaires et les photos.
- `data.js` : les données partagées par les deux pages.

Les changements faits dans l'admin sont gardés dans le navigateur (localStorage) : ils s'affichent sur le site public seulement dans ce même navigateur, tant qu'il n'y a pas de base de données.
