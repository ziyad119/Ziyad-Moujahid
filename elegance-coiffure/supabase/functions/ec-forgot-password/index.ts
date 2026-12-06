// =====================================================================
//  Elegance Coiffure — « Mot de passe oublié » de l'espace gérant
//  POST { email }  →  envoie un lien de réinitialisation (valable 1 h)
//
//  Envoi de l'e-mail (au choix, via les secrets Supabase → Edge Functions) :
//   - Gmail du salon : GMAIL_APP_PASSWORD  (+ GMAIL_USER, sinon = adresse du gérant)
//   - ou Resend      : RESEND_API_KEY + EC_MAIL_FROM  (ex. "Elegance Coiffure <noreply@votre-domaine.ma>")
//
//  Sécurité : le lien est créé par la base (ec_request_reset, réservée au serveur),
//  il pointe toujours vers l'adresse de l'espace gérant enregistrée à la dernière
//  connexion réussie, et la réponse est la même que l'adresse existe ou non.
// =====================================================================
import nodemailer from 'npm:nodemailer@6.9.16';
import postgres from 'npm:postgres@3.4.5';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 1, idle_timeout: 20 });

const mailConfigured = () =>
  !!Deno.env.get('GMAIL_APP_PASSWORD') || !!(Deno.env.get('RESEND_API_KEY') && Deno.env.get('EC_MAIL_FROM'));

function emailHtml(link: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4ede4;font-family:Arial,Helvetica,sans-serif;color:#140d12">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden">
      <tr><td style="background:#140d12;padding:28px;text-align:center">
        <div style="font-family:Georgia,serif;font-size:26px;color:#faf6f1">Elegance <i style="color:#ecd5a3">Coiffure</i></div>
        <div style="font-size:11px;letter-spacing:3px;color:#c9a26a;margin-top:6px">ESPACE GÉRANT</div>
      </td></tr>
      <tr><td style="padding:32px 32px 8px">
        <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;margin:0 0 14px">Nouveau mot de passe</h1>
        <p style="font-size:15px;line-height:1.6;margin:0 0 24px;color:#4a3d43">Vous avez demandé à réinitialiser le mot de passe de l'espace gérant. Cliquez sur le bouton ci-dessous pour en choisir un nouveau.</p>
        <p style="text-align:center;margin:0 0 26px"><a href="${link}" style="display:inline-block;background:#c9a26a;color:#140d12;text-decoration:none;font-weight:bold;font-size:15px;padding:15px 30px;border-radius:40px">Choisir un nouveau mot de passe</a></p>
        <p style="font-size:13px;line-height:1.6;color:#7d6e74;margin:0 0 8px">Ce lien est valable <b>1 heure</b> et ne fonctionne qu'une seule fois.</p>
        <p style="font-size:13px;line-height:1.6;color:#7d6e74;margin:0 0 24px">Vous n'avez rien demandé ? Ignorez simplement cet e-mail : votre mot de passe actuel reste valable.</p>
        <p style="font-size:12px;color:#a8999f;word-break:break-all;margin:0 0 28px">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>${link}</p>
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

async function sendMail(to: string, link: string) {
  const subject = 'Réinitialiser votre mot de passe — Elegance Coiffure';
  const text = `Bonjour,\n\nPour choisir un nouveau mot de passe de l'espace gérant Elegance Coiffure, ouvrez ce lien (valable 1 heure) :\n${link}\n\nVous n'avez rien demandé ? Ignorez cet e-mail.`;
  const html = emailHtml(link);

  const resendKey = Deno.env.get('RESEND_API_KEY'), from = Deno.env.get('EC_MAIL_FROM');
  if (resendKey && from) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });
    if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
    return;
  }
  const pass = (Deno.env.get('GMAIL_APP_PASSWORD') || '').replace(/\s+/g, '');
  const user = Deno.env.get('GMAIL_USER') || to;
  const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  await transport.sendMail({ from: `"Elegance Coiffure" <${user}>`, to, subject, html, text });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);

  let email = '';
  try {
    email = String((await req.json())?.email ?? '').trim().toLowerCase().slice(0, 200);
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'email' }, 400);
  if (!mailConfigured()) return json({ ok: false, error: 'mail_not_configured' });

  try {
    const [{ r }] = await sql`select public.ec_request_reset(${email}) as r`;
    if (r?.send) await sendMail(r.email, r.link);
    else if (r?.reason) console.log('reset non envoyé :', r.reason);
    return json({ ok: true });
  } catch (e) {
    console.error('ec-forgot-password', e);
    return json({ ok: false, error: 'server' }, 500);
  }
});
