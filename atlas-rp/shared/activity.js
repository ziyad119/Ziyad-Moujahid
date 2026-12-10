// ============================================================
//  Journal d'activité (qui a fait quoi, et quand). Visible par le patron.
// ============================================================
export async function logActivity(env, actor, actorRole, action, target = '', details = '') {
  try {
    await env.DB.prepare('INSERT INTO activity (ts, actor, actor_role, action, target, details) VALUES (?,?,?,?,?,?)')
      .bind(new Date().toISOString(), String(actor || '').slice(0, 80), String(actorRole || '').slice(0, 30),
        String(action).slice(0, 80), String(target || '').slice(0, 120), String(details || '').slice(0, 300))
      .run();
  } catch (e) {
    // le journal ne doit jamais bloquer une action
  }
}
