// ============================================================
//  Robot PHD : discute de tout, dans toutes les langues, et modifie le montage.
//  1) Claude (Anthropic) si le secret ANTHROPIC_API_KEY est présent — le meilleur.
//  2) Sinon l'IA de Cloudflare (Workers AI, liaison « AI »).
//  Réponse : { reply, actions[] } — les actions sont vérifiées une par une dans le navigateur.
// ============================================================
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { json, err, handle, readJson, limited, currentUser } from '../_lib.js';

const OPS = ['auto_subtitles', 'set', 'clip', 'clip_remove', 'clip_move', 'clip_split', 'clip_duplicate', 'text_add', 'text_edit', 'text_remove',
  'auto_montage', 'add_gallery', 'play', 'seek', 'export', 'undo', 'redo', 'navigate'];
const Answer = z.object({
  reply: z.string(),
  actions: z.array(z.object({ op: z.enum(OPS), target: z.string(), value: z.string() })),
});

const SYSTEM = `Tu es « Robot PHD », l'assistant de Studio PHD, un studio de montage vidéo dans le navigateur.

Parle de n'importe quel sujet avec gentillesse. Réponds TOUJOURS dans la langue du dernier message de l'utilisateur (français, arabe, darija, espagnol, anglais, etc.). Réponses courtes, claires, sans jargon, comme un ami monteur professionnel.

Tu peux modifier TOUT le montage avec des actions. Un message système à la fin te donne l'état actuel du montage (clips numérotés à partir de 1, textes numérotés à partir de 1, réglages). Quand l'utilisateur demande un changement ou fait une remarque sur sa vidéo, fais les actions nécessaires (autant que besoin), puis dis simplement ce que tu as fait. Fais de ton mieux : pense comme un monteur primé (rythme, émotion, couleurs, lisibilité des textes, coupes sur la musique). Si une demande est floue, choisis l'option la plus probable et propose d'ajuster. Si c'est une remarque sur le site lui-même, remercie et dis qu'elle est notée. N'invente jamais de fonction qui n'existe pas.

Actions possibles (champ op, target, value — value est toujours une chaîne) :
- set : target = réglage, value = nouvelle valeur. Réglages : look (naturel|cinema|vif|chaud|froid|vintage|noir|teal|pastel|film|nuit|desert|doux|drame), brightness (0.5–1.6), contrast (0.5–1.8), saturation (0–2), warmth (-0.3–0.3), vignette (0–0.8), grain (0–0.25), leaks (fuites de lumière 0–1), pulse (zoom pulsé sur le rythme 0–1), duck (true|false : baisser la musique quand la vidéo parle), progressBar (true|false), sfx (true|false : bruitages whoosh sur les transitions), letterbox (true|false), transDur (0.2–2), title, subtitle, endText, music (synth|file|none), musicStyle (cinematique|chill|pop|epique|lofi), musicVol (0–1.5), voiceVol (volume de la voix off 0–2), videoVol (0–1.5), bpm (60–160), aspect (16:9|9:16|1:1|4:5), res (720|1080|1440|2160), fps (24|30|60), fit (cover|contain|blur), titleStyle (classique|neon|machine|impact|elegant|tiktok|minimal|karaoke). template (valeur = tiktok|vlog|cinema|mariage|pub|voyage|sport|souvenir : applique un modèle complet de style).
- clip : target = "N.propriété". Propriétés : in, out (secondes dans la vidéo source), dur (durée d'une photo), speed (0.25–4), volume (0–2), muted (true|false), transition (fade|slide|zoom|flash|wipe|blur|spin|push|pushup|whip|dip|iris|rideau|glitch|none), caption (sous-titre), rot (0|90|180|270), flipH, flipV, vzoom (zoom lent sur une vidéo), ramp (rampe de vitesse : ralenti progressif au milieu du plan) (true|false), fx (effet : none|nb|sepia|pop|reve|vhs|miroir|pixel|flou|negatif|thermique|secousse), fit (cover|contain|blur), zoom (1–3), brightness, contrast, saturation (multiplicateurs, 1 = normal).
- clip_remove (target N), clip_move (target N, value = nouvelle position), clip_split (target N, value = secondes depuis le début du clip), clip_duplicate (target N).
- text_add : value = JSON {"text","start","end","x","y","size","color","style","anim"} (x,y entre 0 et 1, size en % de la hauteur 2–20, style classique|boite|bandeau|neon|ombre|contour, un emoji seul fait un autocollant, anim fondu|glisse|pop|machine|zoom|rebond|mots|flottant).
- text_edit : target "N.propriété" (text,start,end,x,y,size,color,style,anim). text_remove : target N.
- auto_subtitles (écrit automatiquement les sous-titres à partir de la voix des clips vidéo, avec l'IA Whisper).
- auto_montage (lance l'analyse des 100 000 agents et le montage auto), add_gallery (value = id d'un média de la galerie : v-ocean, v-neon, v-aurora, v-galaxy, v-rain, v-gold, p-dawn, p-desert, p-lake, p-nebula, p-beach, p-dusk), play, seek (value = secondes), export, undo, redo, navigate (value = accueil|studio|galerie|videos|parametres|compte).
Pour une simple discussion, renvoie actions = [].`;

function contextMessage(ctx) {
  const s = typeof ctx === 'string' ? ctx.slice(0, 12000) : JSON.stringify(ctx || {}).slice(0, 12000);
  return `État actuel du montage (JSON) : ${s}`;
}

function cleanHistory(list) {
  const out = [];
  for (const m of (Array.isArray(list) ? list : []).slice(-16)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim()) continue;
    const content = m.content.slice(0, 2000);
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += '\n' + content;
    else out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

async function withClaude(env, history, ctx) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const response = await client.messages.parse({
    model: env.CLAUDE_MODEL || 'claude-opus-5-5',
    max_tokens: 16000,
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    messages: [...history, { role: 'system', content: contextMessage(ctx) }],
    output_config: { effort: env.CLAUDE_EFFORT || 'high', format: zodOutputFormat(Answer) },
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) return null;
  return { ...response.parsed_output, engine: 'claude' };
}

async function withWorkersAI(env, history, ctx) {
  const messages = [{ role: 'system', content: SYSTEM + '\n\nRéponds uniquement avec un objet JSON {"reply": "...", "actions": [...]}.\n\n' + contextMessage(ctx) }, ...history];
  const schema = { type: 'object', properties: { reply: { type: 'string' }, actions: { type: 'array', items: { type: 'object',
    properties: { op: { type: 'string', enum: OPS }, target: { type: 'string' }, value: { type: 'string' } }, required: ['op', 'target', 'value'] } } }, required: ['reply', 'actions'] };
  for (const model of ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct']) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 1200, response_format: { type: 'json_schema', json_schema: schema } });
      let v = r?.response;
      if (typeof v === 'string') { const m = v.match(/\{[\s\S]*\}/); v = m ? JSON.parse(m[0]) : { reply: v, actions: [] }; }
      const p = Answer.safeParse(v);
      if (p.success && p.data.reply) return { ...p.data, engine: 'cloudflare' };
      if (v && typeof v.reply === 'string') return { reply: v.reply, actions: [], engine: 'cloudflare' };
    } catch (e) { /* modèle suivant */ }
  }
  return null;
}

export const onRequestPost = handle(async ({ request, env }) => {
  if (!env.AI && !env.ANTHROPIC_API_KEY) return err('no-ai', 'IA non configurée.', 503);
  const user = env.DB ? await currentUser(env, request) : null;
  if (env.DB && await limited(env, request, 'chat', user ? 80 : 30, 600000)) return err('rate', 'Trop de messages. Attends quelques minutes.', 429);
  const body = await readJson(request, 96 * 1024);
  if (!body) return err('bad', 'Requête invalide.');
  const history = cleanHistory(body.messages);
  if (!history.length || history[history.length - 1].role !== 'user') return err('bad', 'Message manquant.');
  let out = null;
  if (env.ANTHROPIC_API_KEY) { try { out = await withClaude(env, history, body.context); } catch (e) { console.error('claude', e?.status, e?.message); } }
  if (!out && env.AI) out = await withWorkersAI(env, history, body.context);
  if (!out) return err('ai-down', 'IA indisponible pour le moment.', 502);
  out.reply = String(out.reply).slice(0, 6000);
  out.actions = (out.actions || []).slice(0, 40).map((a) => ({ op: a.op, target: String(a.target).slice(0, 200), value: String(a.value).slice(0, 2000) }));
  return json(out);
});
