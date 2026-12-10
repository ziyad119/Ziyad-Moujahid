// Tests de sécurité des deux Workers.
// Lancer depuis le dossier admin :  node tests/securite.test.mjs   (Node 22+, aucun paquet à installer)
// Le dossier client/ doit être à côté du dossier admin/.
import { DatabaseSync } from 'node:sqlite';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
const db = new DatabaseSync(':memory:');
function stmt(sql){ let args=[]; const o={ bind(...a){args=a;return o;},
  async first(){ return db.prepare(sql).get(...args)??null; }, async all(){ return {results: db.prepare(sql).all(...args)}; },
  async run(){ db.prepare(sql).run(...args); return {}; }, _run(){ db.prepare(sql).run(...args);} }; return o; }
const env={DB:{ prepare:stmt, async batch(l){ for(const s of l) s._run(); return []; } }};
globalThis.fetch = async ()=>{ throw new Error('offline'); };
const pub=(await import('../../client/worker.js')).default;
const adm=(await import('../worker.js')).default;
let ip='1.1.1.1';
const call=async(w,path,opt={},cookie,origin)=>{ const h={'Content-Type':'application/json','CF-Connecting-IP':ip}; if(cookie)h.Cookie=cookie; if(origin)h.Origin=origin;
  const r=await w.fetch(new Request('https://x.dev'+path,{method:opt.method||'GET',headers:h,body:opt.body?JSON.stringify(opt.body):undefined}),env);
  const ct=r.headers.get('content-type')||''; return {s:r.status, j: ct.includes('json')?await r.json():await r.text(), c:r.headers.get('set-cookie'), h:r.headers}; };
const T=(n,c)=>console.log((c?'✅':'❌')+' '+n);
const photo='data:image/jpeg;base64,'+Buffer.from('fakejpeg').toString('base64');
const base={username:'Ziyad_RP',discord:'zz',language:'Français',birthDate:'2010-05-01',voice:'13-18',policies:true,photo};
let r=await call(pub,'/'); T('CSP sur la page publique', !!r.h.get('content-security-policy'));
r=await call(pub,'/api/register',{method:'POST',body:base},null,'https://evil.com'); T('autre site bloqué (CSRF)', r.s===403);
r=await call(pub,'/api/register',{method:'POST',body:base}); T('carte créée', r.s===200&&r.j.pending); const code=r.j.code;
ip='2.2.2.2';
r=await call(pub,'/api/register',{method:'POST',body:{...base,discord:'pirate'}}); T('impossible de voler/écraser la carte de quelqu’un', r.s===409);
const row=db.prepare('SELECT card_no, discord FROM cards').get(); T('carte originale intacte ('+row.card_no+', '+row.discord+')', row.discord==='zz' && /^[A-Z]{2}\d{6}$/.test(row.card_no));
ip='3.3.3.3'; let lim=0; for(let i=0;i<8;i++){ r=await call(pub,'/api/register',{method:'POST',body:{...base,username:'U_'+i}}); if(r.s===429)lim++; } T('anti-spam inscriptions (6/heure)', lim===2);
r=await call(pub,'/api/card?code='+code); T('carte en attente 3 min', r.j.pending===true);
// admin — on remplace le mot de passe du patron par un mot de passe de test (le vrai n'est jamais dans les tests)
ip='4.4.4.4';
await call(adm,'/api/me');
const TESTPW='MotDePasseTest1';const salt=randomBytes(16).toString('hex');
db.prepare('UPDATE staff SET pass_hash=?, salt=? WHERE role=?').run(pbkdf2Sync(TESTPW,Buffer.from(salt,'hex'),100000,32,'sha256').toString('hex'),salt,'patron');
r=await call(adm,'/api/login',{method:'POST',body:{email:'ziyad2014aze@gmail.com',password:TESTPW}}); const ck=r.c.split(';')[0];
T('cookie HttpOnly Secure SameSite', /HttpOnly/.test(r.c)&&/Secure/.test(r.c)&&/SameSite=Strict/.test(r.c));
const tokInDb=db.prepare('SELECT token FROM sessions').get().token; T('jeton de session haché en base', !r.c.includes(tokInDb));
r=await call(adm,'/api/cards',{},ck); T('mot de passe provisoire → tout bloqué tant qu’il n’est pas changé', r.s===403&&r.j.mustChange);
r=await call(adm,'/api/password',{method:'POST',body:{current:TESTPW,password:TESTPW}},ck); T('refuse le même mot de passe', r.s===400);
r=await call(adm,'/api/password',{method:'POST',body:{current:TESTPW,password:'NouveauMdp2026'}},ck); T('mot de passe changé', r.j.ok);
r=await call(adm,'/api/cards',{},ck); T('liste des cartes sans les photos (rapide)', r.s===200 && !('photo' in r.j.cards[0]));
const cid=r.j.cards[0].id;
r=await call(adm,'/api/photo/'+cid,{},ck); T('photo servie à part', r.s===200);
r=await call(adm,'/api/photo/'+cid); T('photo refusée sans connexion', r.s===401);
r=await call(adm,'/api/cards/'+cid,{},ck); T('détail sans code secret', r.j.card && !('access' in r.j.card));
r=await call(adm,'/api/cards/'+cid+'/verify',{method:'POST',body:{verified:true}},ck); T('patron vérifie une carte', r.j.ok);
r=await call(adm,'/api/staff',{method:'POST',body:{name:'Dev',email:'dev@gmail.com',password:'motdepasse1',role:'développeur'}},ck); T('patron ajoute un développeur', r.j.ok);
r=await call(adm,'/api/staff',{method:'POST',body:{name:'X',email:'x@gmail.com',password:'motdepasse1',role:'patron'}},ck); T('impossible de créer un 2e patron', r.s===400);
ip='5.5.5.5';
r=await call(adm,'/api/login',{method:'POST',body:{email:'dev@gmail.com',password:'motdepasse1'}}); const ck2=r.c.split(';')[0];
r=await call(adm,'/api/password',{method:'POST',body:{current:'motdepasse1',password:'devdev2026'}},ck2);
r=await call(adm,'/api/cards',{},ck2); T('développeur voit toutes les cartes', r.s===200&&r.j.cards.length>0);
r=await call(adm,'/api/cards/'+cid+'/verify',{method:'POST',body:{verified:false}},ck2); T('développeur ne peut pas vérifier', r.s===403);
r=await call(adm,'/api/cards/'+cid,{method:'DELETE'},ck2); T('développeur ne peut pas supprimer', r.s===403);
r=await call(adm,'/api/staff',{},ck2); T('développeur ne gère pas l’équipe', r.s===403);
ip='6.6.6.6'; let locked=false; for(let i=0;i<10;i++){ r=await call(adm,'/api/login',{method:'POST',body:{email:'ziyad2014aze@gmail.com',password:'faux'+i}}); if(r.s===429)locked=true; }
T('anti force brute (8 essais / 15 min)', locked);
r=await call(adm,'/api/me',{},'atlas_admin=faux'); T('faux cookie refusé', r.s===401);
