// Messages vocaux → texte (Whisper sur Cloudflare Workers AI). L'audio n'est pas gardé.
import { json, err, handle, limited } from '../_lib.js';

export const onRequestPost = handle(async ({ request, env }) => {
  if (!env.AI) return err('no-ai', 'Transcription non configurée.', 503);
  if (env.DB && await limited(env, request, 'stt', 40, 600000)) return err('rate', 'Trop de messages vocaux. Attends un peu.', 429);
  const len = Number(request.headers.get('Content-Length') || 0);
  if (!len || len > 8 * 1048576) return err('size', 'Message vocal trop long (max 8 Mo).', 413);
  const type = (request.headers.get('Content-Type') || '').split(';')[0];
  if (!/^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac)$/.test(type)) return err('type', 'Format audio refusé.');
  const buf = new Uint8Array(await request.arrayBuffer());
  let b64 = ''; for (let i = 0; i < buf.length; i += 0x8000) b64 += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  const lang = (new URL(request.url).searchParams.get('lang') || '').slice(0, 2);
  const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: btoa(b64), ...(/^[a-z]{2}$/.test(lang) ? { language: lang } : {}) });
  const out = { text: String(r?.text || '').trim().slice(0, 4000), lang: r?.transcription_info?.language || lang };
  // pour les sous-titres automatiques : morceaux de phrases avec leur moment
  if (new URL(request.url).searchParams.get('segments') === '1') {
    out.segments = (Array.isArray(r?.segments) ? r.segments : []).slice(0, 300)
      .map(s => ({ start: Number(s.start) || 0, end: Number(s.end) || 0, text: String(s.text || '').trim().slice(0, 200) }))
      .filter(s => s.text && s.end > s.start);
  }
  return json(out);
});
