#!/usr/bin/env bash
# Génère les deux livrables : dist/index-zip-publique.zip et dist/index-zip-admin.zip
set -euo pipefail
cd "$(dirname "$0")"
cp public/js/data.js admin/js/data.js          # même carte des prestations côté admin
cp public/js/config.js admin/js/config.js
rm -rf dist && mkdir -p dist
(cd public && zip -qr ../dist/index-zip-publique.zip . -x '.*')
(cd admin  && zip -qr ../dist/index-zip-admin.zip  . -x '.*')
ls -lh dist
