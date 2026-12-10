// Page publique de vérification d'une carte (/verifier/<numéro>).
// Elle ne montre AUCUNE donnée personnelle : seulement « valide » ou « invalide ».
import { escapeHtml } from '../../shared/util.js';

export function verifyPage(state, no) {
  const n = escapeHtml(no || '');
  const blocks = {
    valid: `<div class="res ok"><div class="ic">✅</div><h1>Carte valide</h1><p class="ar">بطاقة صالحة</p>
      <p>La carte <b>${n}</b> a bien été délivrée par Atlas RP.</p></div>`,
    invalid: `<div class="res ko"><div class="ic">❌</div><h1>Carte invalide</h1><p class="ar">بطاقة غير صالحة</p>
      <p>Aucune carte Atlas RP valide ne porte le numéro <b>${n || '—'}</b>.</p></div>`,
    limit: `<div class="res ko"><div class="ic">⏳</div><h1>Trop de vérifications</h1><p>Réessaie dans quelques minutes.</p></div>`,
    form: `<div class="res"><div class="ic">🔎</div><h1>Vérifier une carte</h1><p class="ar">التحقق من بطاقة</p>
      <p>Scanne le QR code au dos de la carte, ou écris son numéro.</p></div>`,
  };
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Atlas RP · Vérifier une carte</title><style>
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#070a14;color:#e8ecf6;min-height:100vh}
.top{height:6px;background:linear-gradient(90deg,#c1272d,#d4a640,#0a8f4a)}.wrap{max-width:480px;margin:0 auto;padding:28px 18px}
.brand{font-size:24px;letter-spacing:3px;color:#e9c46a;font-weight:900;margin-bottom:18px}
.res{background:#111830;border:1px solid #24305a;border-radius:18px;padding:26px;text-align:center}
.res.ok{border:2px solid #0a8f4a;background:rgba(10,143,74,.12)}.res.ko{border:2px solid #c1272d;background:rgba(193,39,45,.12)}
.ic{font-size:64px}h1{margin:8px 0 2px}.ar{font-size:20px;margin:0 0 10px;color:#cfd7ea}
form{display:flex;gap:8px;margin-top:18px}input{flex:1;padding:13px;border-radius:12px;border:1px solid #24305a;background:#0b1124;color:#e8ecf6;font-size:16px;text-transform:uppercase}
button{padding:13px 16px;border:0;border-radius:12px;background:#1e5bd8;color:#fff;font-weight:800;font-size:15px}
.mut{color:#8f9bb8;font-size:13px;margin-top:18px;line-height:1.5}a{color:#7fb0ff}
</style></head><body><div class="top"></div><div class="wrap"><div class="brand">★ ATLAS RP</div>
${blocks[state] || blocks.form}
<form method="get" action="/verifier"><input name="n" placeholder="Ex : MR044260" maxlength="8" autocomplete="off" aria-label="Numéro de carte"><button>Vérifier</button></form>
<p class="mut">Cette page ne montre aucune information personnelle. Document de jeu, sans valeur officielle.<br><a href="/">Créer ma carte d'identité RP</a></p>
</div></body></html>`;
}
