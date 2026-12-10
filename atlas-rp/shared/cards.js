// ============================================================
//  Suppression complète d'une carte (base, photos R2, rôle Discord)
// ============================================================
import { deleteCardFiles } from './photos.js';
import { removeRole } from './discord.js';

export async function deleteCard(env, id) {
  const c = await env.DB.prepare('SELECT id, discord_id, role_given FROM cards WHERE id = ?').bind(id).first();
  if (!c) return false;
  await env.DB.prepare('DELETE FROM cards WHERE id = ?').bind(id).run();
  await deleteCardFiles(env, id);
  // Retire le rôle « Bon citoyen » (seulement si le bot est réglé dans ce Worker)
  if (c.discord_id && c.role_given) { try { await removeRole(env, c.discord_id); } catch (e) {} }
  return true;
}
