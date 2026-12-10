// Construit les DEUX fichiers à coller dans Cloudflare :
//   client/worker.js  (worker-emergency-hamburg)
//   admin/worker.js   (worker-admin)
// Lancer :  npm install  puis  npm run build
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));

// 1) Le code de dessin de la carte (il tourne dans le navigateur) → un seul bout de texte
const card = await esbuild.build({
  entryPoints: ['shared/card.client.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2018',
  write: false,
  legalComments: 'inline',
  charset: 'utf8',
});
const CARD_JS = card.outputFiles[0].text;
if (/<\/script/i.test(CARD_JS)) throw new Error('Le code de la carte contient </script> : impossible de l’insérer dans la page.');

// « import CARD_JS from 'virtual:card-js' » dans les Workers → ce texte
const virtualCard = {
  name: 'atlas-card',
  setup(b) {
    b.onResolve({ filter: /^virtual:card-js$/ }, (a) => ({ path: a.path, namespace: 'atlas' }));
    b.onLoad({ filter: /.*/, namespace: 'atlas' }, () => ({ contents: CARD_JS, loader: 'text' }));
  },
};

const banner = (name) => `// ============================================================
//  ${name} — Atlas RP (version ${pkg.version || '2'})
//  FICHIER GÉNÉRÉ par « npm run build » : c'est ce fichier qu'on colle dans Cloudflare.
//  Pour modifier le code, change les fichiers dans src/ et shared/, puis relance le build.
// ============================================================`;

for (const [dir, name] of [['client', 'Worker emergency-hamburg (site public)'], ['admin', 'Worker admin (espace patron / équipe)']]) {
  await esbuild.build({
    entryPoints: [`${dir}/src/index.js`],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    outfile: `${dir}/worker.js`,
    loader: { '.html': 'text' },
    plugins: [virtualCard],
    banner: { js: banner(name) },
    legalComments: 'inline',
    charset: 'utf8',
    logLevel: 'warning',
  });
  console.log(`✅ ${dir}/worker.js`);
}

// schema.sql (identique dans client/ et admin/), généré depuis shared/schema.js
const { schemaSql, SCHEMA_VERSION } = await import('./shared/schema.js');
const sql = `-- Atlas RP · base D1 partagée (nom : atlas-rp, liaison : DB) · schéma version ${SCHEMA_VERSION}
-- FICHIER GÉNÉRÉ par « npm run build ». Les Workers créent et mettent à jour ces tables tout seuls.
-- Ce fichier sert seulement si tu veux les créer à la main : wrangler d1 execute atlas-rp --remote --file=schema.sql
-- À lancer sur une base VIDE. Une base déjà en service est mise à jour toute seule par les Workers.

${schemaSql()}
`;
for (const dir of ['client', 'admin']) writeFileSync(`${dir}/schema.sql`, sql);
console.log('✅ schema.sql');
