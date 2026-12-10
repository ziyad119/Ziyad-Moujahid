// ============================================================
//  Cloudflare Turnstile (anti-robots)
//  Activé seulement si les DEUX réglages existent :
//    variable TURNSTILE_SITE_KEY  et  secret TURNSTILE_SECRET
// ============================================================
import { clientIp } from './util.js';

export function turnstileOn(env) {
  return !!(env.TURNSTILE_SECRET && siteKey(env));
}
export function siteKey(env) {
  const k = String(env.TURNSTILE_SITE_KEY || '');
  return /^[0-9A-Za-z_-]{10,100}$/.test(k) ? k : '';
}

export async function turnstileOk(env, req, token) {
  if (!turnstileOn(env)) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const fd = new FormData();
    fd.append('secret', env.TURNSTILE_SECRET);
    fd.append('response', token);
    fd.append('remoteip', clientIp(req));
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd });
    const j = await r.json();
    return j && j.success === true;
  } catch (e) {
    return false;
  }
}
