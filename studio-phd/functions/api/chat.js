// Robot PHD : discussion libre avec l'IA de Cloudflare (Workers AI).
import { json, sameOrigin, rateLimited, readJson } from './_util.js';

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const FALLBACK = '@cf/meta/llama-3.1-8b-instruct';
const SYSTEM = `Tu es « Robot PHD », l'assistant du site Studio PHD, un studio de montage vidéo automatique dans le navigateur.
Tu discutes de n'importe quel sujet, avec gentillesse, dans la langue de l'utilisateur (le plus souvent le français), en réponses courtes et claires.
Le site : on importe des vidéos/photos ou on prend celles de la Galerie, on clique sur « Auto-montage PHD » (100 000 micro-agents analysent les images en parallèle sur le processeur pour choisir les meilleurs passages et corriger lumière et couleurs), puis on exporte.
L'utilisateur peut te dire des remarques comme « plus lumineux », « format TikTok », « titre : Mon été », « noir et blanc », « plus rapide », « sans musique », « transition zoom » : le site les applique tout seul.
Si l'utilisateur fait une remarque, remercie-le et dis qu'elle est notée. N'invente jamais de fonctions qui n'existent pas. Refuse poliment ce qui est dangereux ou illégal.`;

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'origine refusée' }, 403);
  if (!env.AI) return json({ error: 'IA non configurée' }, 503);
  if (await rateLimited(request, env, 'chat', 30, 600)) return json({ error: 'Trop de messages, réessaie dans quelques minutes.' }, 429);
  let body;
  try { body = await readJson(request, 32000); } catch { return json({ error: 'requête invalide' }, 400); }
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-12)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 1500) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json({ error: 'message manquant' }, 400);
  const ctx = typeof body.context === 'string' ? body.context.slice(0, 400) : '';
  const messages = [{ role: 'system', content: SYSTEM + (ctx ? `\nÉtat actuel du montage : ${ctx}` : '') }, ...msgs];
  for (const model of [MODEL, FALLBACK]) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 700, temperature: 0.7 });
      const reply = (r && (r.response || r.result?.response) || '').toString().trim();
      if (reply) return json({ reply });
    } catch (e) { /* essaie le modèle suivant */ }
  }
  return json({ error: 'IA indisponible' }, 502);
}
