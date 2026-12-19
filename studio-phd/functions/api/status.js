// État du serveur (pour la page Paramètres → Serveur). Ne révèle aucun secret, seulement « branché / pas branché ».
import { json } from '../_lib.js';

export async function onRequestGet({ env }) {
  const t0 = Date.now();
  let dbOk = false;
  if (env.DB) { try { await env.DB.prepare('SELECT 1').first(); dbOk = true; } catch (e) {} }
  return json({
    online: true,
    latencyMs: Date.now() - t0,
    database: dbOk,
    storage: !!env.MEDIA,
    ai: env.ANTHROPIC_API_KEY ? 'claude' : env.AI ? 'cloudflare' : null,
    voice: !!env.AI,
    email: !!env.RESEND_API_KEY,
    google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    apple: !!(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY),
    time: new Date().toISOString(),
  });
}
