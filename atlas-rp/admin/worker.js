// ============================================================
//  Worker admin (espace patron / équipe) — Atlas RP (version 2.0.0)
//  FICHIER GÉNÉRÉ par « npm run build » : c'est ce fichier qu'on colle dans Cloudflare.
//  Pour modifier le code, change les fichiers dans src/ et shared/, puis relance le build.
// ============================================================

// admin/src/page.html
var page_default = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="theme-color" content="#070a14"><title>Atlas RP · Admin</title>
<style>
:root{--bg:#070a14;--card:#111830;--line:#24305a;--gold:#e9c46a;--red:#c1272d;--green:#0a8f4a;--blue:#1e5bd8;--txt:#e8ecf6;--mut:#8f9bb8}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--txt);background:var(--bg);min-height:100vh;-webkit-text-size-adjust:100%}
.top{height:6px;background:linear-gradient(90deg,var(--red),#d4a640,var(--green))}
.wrap{max-width:1000px;margin:0 auto;padding:18px 14px 60px}
.brand{display:flex;align-items:center;gap:10px}.brand b{font-size:24px;letter-spacing:3px;color:var(--gold);font-weight:900}
.box{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;margin-top:14px}
.narrow{max-width:420px;margin:40px auto}
label.f{display:block;font-weight:700;font-size:14px;margin:14px 0 6px}
input,select{width:100%;padding:12px 13px;border-radius:12px;border:1px solid var(--line);background:#0b1124;color:var(--txt);font-size:16px}
.btn{padding:13px 16px;border:0;border-radius:12px;background:var(--blue);color:#fff;font-size:15px;font-weight:800;cursor:pointer;min-height:46px}
.btn.full{width:100%;margin-top:18px}.btn.red{background:var(--red)}.btn.ghost{background:#1b2547}.btn.green{background:#0a6b3a}.btn.sm{padding:8px 11px;font-size:13px;min-height:38px}
.btn:disabled{opacity:.6}
.link{background:none;border:0;color:#7fb0ff;text-decoration:underline;cursor:pointer;font-size:14px;margin-top:12px;padding:0}
.msg{padding:12px;border-radius:12px;margin-top:14px;display:none}.msg.e{background:rgba(193,39,45,.18);border:1px solid var(--red);color:#ffd2d4}.msg.o{background:rgba(10,143,74,.18);border:1px solid var(--green);color:#cff5df}
.bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.tabs{display:flex;gap:8px;margin-top:14px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}
.tab{flex:1 0 auto;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:#0b1124;color:var(--txt);font-weight:800;cursor:pointer;white-space:nowrap}
.tab.on{background:var(--blue);border-color:var(--blue)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-top:14px}
.it{background:#0b1124;border:1px solid var(--line);border-radius:14px;padding:9px;cursor:pointer;text-align:center}
.it img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;border:2px solid #d4a640;background:#060912}
.it b{display:block;margin-top:8px;word-break:break-all}.it small{color:var(--mut)}
.pill{display:inline-block;padding:3px 9px;border-radius:20px;background:#1b2547;font-size:12px;margin:5px 2px 0}
.row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}
.row .who{min-width:200px}.row .who small{color:var(--mut);display:block}
.acts{display:flex;gap:6px;flex-wrap:wrap}
.modal{position:fixed;inset:0;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;z-index:9;padding:10px}
.sheet{background:var(--card);border-radius:20px;max-width:760px;width:100%;max-height:94vh;overflow:auto;padding:16px}
canvas{display:block;width:100%;height:auto;border-radius:14px;margin-bottom:10px}
.hide{display:none!important}.mut{color:var(--mut)}
.stats{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:14px}.st{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px;text-align:center}
.st b{display:block;font-size:24px;color:var(--gold)}.st small{color:var(--mut);font-size:12px}
@media(max-width:760px){.stats{grid-template-columns:repeat(3,1fr)}}
.log{font-size:14px}.log .row{padding:9px 0}.log time{color:var(--mut);font-size:12px;display:block}
h3{margin:0 0 6px}
</style></head><body><div class="top"></div><div class="wrap">
<div class="bar"><div class="brand"><svg width="32" height="32" viewBox="0 0 200 200" aria-hidden="true"><path d="M100,8 L154,174 L12,71 L188,71 L46,174 Z" fill="none" stroke="#19a45a" stroke-width="16"/></svg><b>ATLAS RP</b><span class="mut">· Admin</span></div>
<div id="who" class="hide"><span id="whoTxt" class="mut"></span> <button class="btn ghost sm" id="logout">Déconnexion</button></div></div>

<!-- Connexion -->
<div id="vLogin" class="box narrow hide">
  <h3>Connexion</h3><p class="mut">Espace réservé au patron, au staff et aux développeurs.</p>
  <label class="f">E-mail</label><input id="le" type="email" autocomplete="username">
  <label class="f">Mot de passe</label><input id="lp" type="password" autocomplete="current-password">
  <div id="tsLogin" style="margin-top:14px"></div>
  <div class="msg e" id="lm"></div>
  <button class="btn full" id="lb">Se connecter</button>
  <button class="link" id="toForgot">Mot de passe oublié ?</button>
</div>

<!-- Mot de passe oublié -->
<div id="vForgot" class="box narrow hide">
  <h3>Mot de passe oublié</h3><p class="mut">Entre ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.</p>
  <label class="f">E-mail</label><input id="fe" type="email">
  <div id="tsForgot" style="margin-top:14px"></div>
  <div class="msg" id="fm"></div>
  <button class="btn full" id="fb">Envoyer le lien</button>
  <button class="link" id="toLogin1">← Retour à la connexion</button>
</div>

<!-- Nouveau mot de passe (lien reçu par e-mail) -->
<div id="vReset" class="box narrow hide">
  <h3>Nouveau mot de passe</h3>
  <label class="f">Nouveau mot de passe (8 caractères minimum)</label><input id="rp" type="password" autocomplete="new-password">
  <label class="f">Confirme le mot de passe</label><input id="rp2" type="password" autocomplete="new-password">
  <div class="msg" id="rm"></div>
  <button class="btn full" id="rb">Enregistrer</button>
  <button class="link" id="toLogin2">← Retour à la connexion</button>
</div>

<!-- Changement de mot de passe obligatoire -->
<div id="vForce" class="box narrow hide">
  <h3>🔒 Change ton mot de passe</h3>
  <p class="mut">Pour ta sécurité, tu dois choisir un nouveau mot de passe avant de continuer (le mot de passe actuel est provisoire).</p>
  <label class="f">Mot de passe actuel</label><input id="xc" type="password" autocomplete="current-password">
  <label class="f">Nouveau mot de passe (8 caractères minimum)</label><input id="xn" type="password" autocomplete="new-password">
  <label class="f">Confirme le nouveau mot de passe</label><input id="xn2" type="password" autocomplete="new-password">
  <div class="msg" id="xm"></div>
  <button class="btn full" id="xb">Enregistrer et continuer</button>
</div>

<!-- Tableau de bord -->
<div id="vApp" class="hide">
  <div class="stats" id="stats"></div>
  <div class="tabs"><button class="tab on" data-t="cards">🪪 Cartes</button><button class="tab hide" data-t="apps" id="tabApps">📝 Demandes <span id="appCount"></span></button><button class="tab hide" data-t="log" id="tabLog">📜 Journal</button><button class="tab" data-t="settings">⚙️ Paramètres</button></div>
  <div id="tCards" class="box">
    <div class="bar"><h3>Toutes les cartes <span id="count" class="mut"></span></h3><a class="btn ghost sm hide" id="csv" href="/api/export.csv">⬇️ Export CSV</a></div>
    <input id="q" placeholder="🔎 Nom Roblox, pseudo Discord ou N° de carte" style="margin-top:10px">
    <div class="grid" id="grid"></div>
    <p class="mut hide" id="empty">Aucune carte pour l'instant.</p>
  </div>
  <div id="tApps" class="box hide">
    <h3>📝 Demandes pour devenir staff ou développeur</h3>
    <p class="mut">Accepte une demande puis crée son compte dans Paramètres → L'équipe (le patron le fait).</p>
    <div id="apps"></div>
    <p class="mut hide" id="appsEmpty">Aucune demande pour l'instant.</p>
  </div>
  <div id="tLog" class="box hide">
    <h3>📜 Journal d'activité</h3>
    <p class="mut">Qui a fait quoi, et quand (connexions, vérifications, suppressions, équipe…). Gardé 1 an.</p>
    <div id="logList" class="log"></div>
    <button class="btn ghost full hide" id="logMore">Voir plus</button>
  </div>
  <div id="tSettings" class="hide">
    <div class="box">
      <h3>🔑 Mon mot de passe</h3>
      <label class="f">Mot de passe actuel</label><input id="pc" type="password" autocomplete="current-password">
      <label class="f">Nouveau mot de passe (8 caractères minimum)</label><input id="pn" type="password" autocomplete="new-password">
      <div class="msg" id="pm"></div>
      <button class="btn full" id="pb">Changer mon mot de passe</button>
    </div>
    <div class="box hide" id="featBox">
      <h3>🧩 Fonctions activées</h3>
      <div id="feats"></div>
      <div id="migBox" class="hide" style="margin-top:12px">
        <p class="mut" id="migTxt"></p>
        <button class="btn green" id="migBtn">📦 Déplacer les anciennes photos vers R2</button>
        <div class="msg" id="migMsg"></div>
      </div>
    </div>
    <div class="box hide" id="teamBox">
      <h3>👥 L'équipe</h3><p class="mut">Ajoute un gérant, un staff, un modérateur ou un développeur. Ils pourront voir toutes les cartes d'identité.</p>
      <div id="team"></div>
      <h3 style="margin-top:22px">➕ Ajouter un membre</h3>
      <label class="f">Nom</label><input id="nn" placeholder="Ex : Yassine">
      <label class="f">E-mail (Gmail)</label><input id="ne" type="email" placeholder="exemple@gmail.com">
      <label class="f">Mot de passe (8 caractères minimum)</label><input id="np" type="text" autocomplete="off">
      <label class="f">Rôle</label><select id="nr"><option value="gérant">Gérant</option><option value="staff" selected>Staff</option><option value="modérateur">Modérateur</option><option value="développeur">Développeur</option></select>
      <div class="msg" id="nm"></div>
      <button class="btn full" id="nb">Ajouter</button>
    </div>
  </div>
</div>
</div>

<div class="modal hide" id="cardModal"><div class="sheet">
  <canvas id="cv"></canvas>
  <canvas id="cvb"></canvas>
  <p class="mut" id="cardInfo" style="margin:10px 2px"></p>
  <div id="upBox" class="hide" style="margin:6px 2px 12px"><small class="mut">Photo postée par le joueur :</small><br><img id="upImg" style="width:110px;height:110px;object-fit:cover;border-radius:10px;border:2px solid #d4a640;margin-top:6px" alt=""></div>
  <div class="acts"><button class="btn" id="dl">⬇️ Recto</button><button class="btn" id="dlb">⬇️ Verso</button><button class="btn ghost" id="pdf">📄 PDF</button>
    <button class="btn hide green" id="ver">✔ Marquer vérifiée</button><button class="btn ghost hide" id="rbx">🤖 Relire la description Roblox</button>
    <button class="btn red hide" id="del">🗑️ Supprimer</button><button class="btn ghost" id="close">Fermer</button></div>
  <div class="msg" id="cardMsg"></div>
</div></div>

<script>window.ATLAS=/*CFG*/{};</script>
<!--CARD_JS-->
<script>
var CFG=window.ATLAS||{};
var $=function(i){return document.getElementById(i)};
var me=null,stats=null,features={},publicUrl='',cards=[],canDelete=false,canVerify=false,current=null;
function msg(id,t,ok){var e=$(id);if(!t){e.style.display='none';return;}e.textContent=t;e.className='msg '+(ok?'o':'e');e.style.display='block';}
function api(path,opt){opt=opt||{};opt.headers={'Content-Type':'application/json'};opt.credentials='same-origin';if(opt.body&&typeof opt.body!=='string')opt.body=JSON.stringify(opt.body);
  return fetch(path,opt).then(function(r){return r.json().then(function(j){j._status=r.status;return j;})});}
function view(v){['vLogin','vForgot','vReset','vApp','vForce'].forEach(function(x){$(x).classList.toggle('hide',x!==v)});
  if(v==='vLogin')tsRender('tsLogin');if(v==='vForgot')tsRender('tsForgot');}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function fmt(d){try{return new Date(d).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'});}catch(e){return d;}}

// Turnstile (anti-robots), seulement s'il est activé
var TS={};
if(CFG.ts){var sc=document.createElement('script');sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';sc.async=true;document.head.appendChild(sc);}
function tsRender(id){if(!CFG.ts)return;(function go(){if(!window.turnstile){setTimeout(go,300);return;}if(TS[id]!==undefined){try{turnstile.reset(TS[id]);}catch(e){}return;}TS[id]=turnstile.render('#'+id,{sitekey:CFG.ts,theme:'dark'});})();}
function tsToken(id){try{return CFG.ts&&window.turnstile&&TS[id]!==undefined?turnstile.getResponse(TS[id])||'':'';}catch(e){return '';}}
function tsReset(id){try{if(CFG.ts&&window.turnstile&&TS[id]!==undefined)turnstile.reset(TS[id]);}catch(e){}}

var params=new URLSearchParams(location.search);var resetToken=params.get('reset');
function start(){
  if(resetToken){view('vReset');return;}
  api('/api/me').then(function(j){if(j.me){me=j.me;stats=j.stats;features=j.features||{};publicUrl=j.publicUrl||'';enter();}else view('vLogin');});
}
function enter(){
  $('who').classList.remove('hide');$('whoTxt').textContent=me.name+' · '+me.role;
  if(me.must_change){view('vForce');return;}
  view('vApp');
  if(stats){var S=[['🪪',stats.cards,'Cartes'],['🆕',stats.today,'Dernières 24 h'],['📝',stats.apps,'Demandes'],['👥',stats.team,'Équipe'],['🔐',stats.roblox,'Roblox prouvé'],['💬',stats.discord,'Discord lié']];
    $('stats').innerHTML='';S.forEach(function(z){var d=el('div','st');d.appendChild(el('b',null,z[1]==null?0:z[1]));d.appendChild(el('small',null,z[0]+' '+z[2]));$('stats').appendChild(d);});}
  var boss=me.role==='patron';
  $('teamBox').classList.toggle('hide',!boss);$('tabLog').classList.toggle('hide',!boss);$('csv').classList.toggle('hide',!boss);$('featBox').classList.toggle('hide',!boss);
  loadCards();if(boss){loadTeam();showFeatures();}
  if(me.role==='patron'||me.role==='gérant'){$('tabApps').classList.remove('hide');loadApps();}}
function showFeatures(){var f=$('feats');f.innerHTML='';
  [['Photos dans R2',features.r2],['Anti-robots Turnstile',features.turnstile],['Bot Discord (retirer le rôle)',features.discord],['E-mails « mot de passe oublié »',features.mail]].forEach(function(z){
    f.appendChild(el('div','pill',(z[1]?'✅ ':'⚪ ')+z[0]));});
  var left=features.legacyPhotos||0;$('migBox').classList.toggle('hide',!features.r2||!left);
  $('migTxt').textContent=left+' carte(s) ont encore leur photo dans la base D1. Déplace-les vers R2 (20 par clic).';}
$('migBtn').onclick=function(){var b=this;b.disabled=true;msg('migMsg');api('/api/admin/migrate-photos',{method:'POST'}).then(function(j){b.disabled=false;
  if(j.error)return msg('migMsg',j.error);features.legacyPhotos=j.left;msg('migMsg',j.moved+' carte(s) déplacée(s). Il en reste '+j.left+'.',true);
  $('migTxt').textContent=j.left+' carte(s) restantes.';if(!j.left)b.classList.add('hide');});};
function loadApps(){api('/api/applications').then(function(j){var box=$('apps');box.innerHTML='';var list=j.applications||[];
  var pend=list.filter(function(x){return x.status==='en attente'}).length;$('appCount').textContent=pend?'('+pend+')':'';
  $('appsEmpty').classList.toggle('hide',list.length>0);
  list.forEach(function(x){var r=el('div','row');r.style.alignItems='flex-start';
    var w=el('div','who');w.style.flex='1';
    w.appendChild(el('b',null,(x.wanted==='développeur'?'💻 ':'🛡️ ')+x.roblox_username+' · '+x.wanted+' · '+x.age+' ans'));
    w.appendChild(el('small',null,'Discord : '+x.discord+' · '+x.email+' · '+new Date(x.created_at).toLocaleDateString('fr-FR')));
    var mo=el('p',null,'« '+x.motivation+' »');mo.style.margin='8px 0 4px';w.appendChild(mo);
    if(x.experience)w.appendChild(el('small',null,'Expérience : '+x.experience));
    var st=el('span','pill',x.status);st.style.background=x.status==='acceptée'?'#0a6b3a':(x.status==='refusée'?'#7a1d22':'#7a5a12');w.appendChild(st);r.appendChild(w);
    var a=el('div','acts');
    if(x.status==='en attente'){
      var ok=el('button','btn sm','✅ Accepter');ok.onclick=function(){api('/api/applications/'+x.id,{method:'POST',body:{status:'acceptée'}}).then(function(){
        loadApps();if(me.role==='patron'){goTab('settings');$('nn').value=x.roblox_username;$('ne').value=x.email;$('nr').value=x.wanted;$('np').focus();
        msg('nm','Choisis un mot de passe pour '+x.roblox_username+' puis clique sur Ajouter.',true);}});};a.appendChild(ok);
      var no=el('button','btn red sm','❌ Refuser');no.onclick=function(){api('/api/applications/'+x.id,{method:'POST',body:{status:'refusée'}}).then(loadApps);};a.appendChild(no);
    }
    var dx=el('button','btn ghost sm','🗑️');dx.onclick=function(){if(confirm('Supprimer cette demande ?'))api('/api/applications/'+x.id,{method:'DELETE'}).then(loadApps);};a.appendChild(dx);
    r.appendChild(a);box.appendChild(r);});
});}
// Journal
var logLast=0;
function loadLog(more){api('/api/activity'+(more&&logLast?'?before='+logLast:'')).then(function(j){var box=$('logList');if(!more)box.innerHTML='';var list=j.activity||[];
  list.forEach(function(a){var r=el('div','row');var w=el('div','who');w.style.flex='1';
    w.appendChild(el('time',null,fmt(a.ts)));
    w.appendChild(el('b',null,a.action));
    w.appendChild(el('small',null,[a.actor+(a.actor_role?' ('+a.actor_role+')':''),a.target,a.details].filter(Boolean).join(' · ')));
    r.appendChild(w);box.appendChild(r);logLast=a.id;});
  if(!more&&!list.length)box.appendChild(el('p','mut','Rien pour l’instant.'));
  $('logMore').classList.toggle('hide',list.length<100);});}
$('logMore').onclick=function(){loadLog(true)};

$('toForgot').onclick=function(){view('vForgot')};$('toLogin1').onclick=function(){view('vLogin')};
$('toLogin2').onclick=function(){history.replaceState(null,'','/');resetToken=null;view('vLogin')};
$('lb').onclick=function(){msg('lm');if(CFG.ts&&!tsToken('tsLogin'))return msg('lm','Coche la case anti-robot.');
  api('/api/login',{method:'POST',body:{email:$('le').value,password:$('lp').value,turnstile:tsToken('tsLogin')}}).then(function(j){tsReset('tsLogin');
  if(j.error)return msg('lm',j.error);start();});};
$('lp').onkeydown=function(e){if(e.key==='Enter')$('lb').click()};
$('fb').onclick=function(){msg('fm');if(CFG.ts&&!tsToken('tsForgot'))return msg('fm','Coche la case anti-robot.');
  api('/api/forgot',{method:'POST',body:{email:$('fe').value,turnstile:tsToken('tsForgot')}}).then(function(j){tsReset('tsForgot');msg('fm',j.message||j.error,j.ok);});};
$('rb').onclick=function(){msg('rm');if($('rp').value!==$('rp2').value)return msg('rm','Les deux mots de passe ne sont pas pareils.');
  api('/api/reset',{method:'POST',body:{token:resetToken,password:$('rp').value}}).then(function(j){if(j.error)return msg('rm',j.error);
  msg('rm','Mot de passe changé ✅ Tu peux te connecter.',true);});};
$('xb').onclick=function(){msg('xm');if($('xn').value!==$('xn2').value)return msg('xm','Les deux mots de passe ne sont pas pareils.');
  api('/api/password',{method:'POST',body:{current:$('xc').value,password:$('xn').value}}).then(function(j){if(j.error)return msg('xm',j.error);start();});};
$('logout').onclick=function(){api('/api/logout',{method:'POST'}).then(function(){location.href='/'})};
var TABS={cards:'tCards',apps:'tApps',log:'tLog',settings:'tSettings'};
document.querySelectorAll('.tab').forEach(function(t){t.onclick=function(){document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('on',x===t)});
  for(var k in TABS)$(TABS[k]).classList.toggle('hide',t.dataset.t!==k);if(t.dataset.t==='log')loadLog(false);}});
function goTab(n){document.querySelector('.tab[data-t='+n+']').click();}
var qt;$('q').oninput=function(){clearTimeout(qt);qt=setTimeout(loadCards,300)};
function loadCards(){api('/api/cards?q='+encodeURIComponent($('q').value.trim())).then(function(j){
  if(j._status===401)return location.reload();cards=j.cards||[];canDelete=!!j.canDelete;canVerify=!!j.canVerify;$('count').textContent='('+cards.length+')';
  var g=$('grid');g.innerHTML='';$('empty').classList.toggle('hide',cards.length>0);
  cards.forEach(function(c){var d=el('div','it');
    var im=el('img');im.loading='lazy';im.src='/api/photo/'+c.id+'?v=thumb';im.alt='';d.appendChild(im);
    d.appendChild(el('b',null,c.roblox_username));
    d.appendChild(el('small',null,c.card_no+' · '+cardAge(c.birth_date)+' ans'));
    d.appendChild(el('div','pill','🎙️ '+voiceLabel(c.voice)));
    if(c.verified){var vf=el('div','pill','✔ Staff');vf.style.background='#0a6b3a';d.appendChild(vf);}
    if(c.roblox_verified){var rv=el('div','pill','🔐 Roblox');rv.style.background='#0a6b3a';d.appendChild(rv);}
    if(c.discord_linked){var dl=el('div','pill','💬 Discord');dl.style.background='#4752c4';d.appendChild(dl);}
    if(c.ready_at&&c.ready_at>Date.now()){var w=el('div','pill','⏳ En préparation');w.style.background='#7a5a12';d.appendChild(w);}
    d.onclick=function(){openCard(c)};g.appendChild(d);});
});}
function openCard(c0){api('/api/cards/'+c0.id).then(function(j){if(j.error)return alert(j.error);if(j.publicUrl)publicUrl=j.publicUrl;showCard(j.card);});}
function verifyUrl(c){return (publicUrl||'')+'/verifier/'+c.card_no;}
function showCard(c){current=c;$('cardModal').classList.remove('hide');msg('cardMsg');drawCard($('cv'),c);drawCardBack($('cvb'),c,verifyUrl(c));
  $('ver').classList.toggle('hide',!canVerify);$('ver').textContent=c.verified?'↩️ Retirer la vérification':'✔ Marquer vérifiée';
  $('rbx').classList.toggle('hide',!canVerify||!!c.roblox_verified);
  var info=['Photo : '+(c.photo_source==='roblox'?'récupérée par le bot sur Roblox':'posée par le joueur'),'Langue : '+c.language];
  if(c.discord)info.push('Discord écrit : '+c.discord);
  info.push(c.discord_linked?'Discord lié : '+(c.discord_name||'')+' ('+c.discord_id+')'+(c.dm_sent?' · carte envoyée en privé':''):'Discord non lié');
  info.push(c.roblox_verified?'Compte Roblox prouvé ✅':'Compte Roblox pas encore prouvé');
  if(c.verified)info.push('Vérifiée par '+(c.verified_by||'le staff'));
  $('cardInfo').textContent=info.join(' · ');
  $('del').classList.toggle('hide',!canDelete);$('upBox').classList.toggle('hide',!c.upload);if(c.upload)$('upImg').src=c.upload;}
$('ver').onclick=function(){if(!current)return;var v=!current.verified;
  api('/api/cards/'+current.id+'/verify',{method:'POST',body:{verified:v}}).then(function(j){if(j.error)return alert(j.error);current.verified=v?1:0;current.verified_by=v?me.name:null;showCard(current);loadCards();});};
$('rbx').onclick=function(){if(!current)return;var b=this;b.disabled=true;api('/api/cards/'+current.id+'/roblox-check',{method:'POST'}).then(function(j){b.disabled=false;
  if(j.error)return msg('cardMsg',j.error);if(j.verified){current.roblox_verified=1;showCard(current);loadCards();msg('cardMsg','✅ Compte Roblox prouvé.',true);}else msg('cardMsg',j.message||'Pas trouvé.');});};
$('close').onclick=function(){$('cardModal').classList.add('hide')};
$('cardModal').onclick=function(e){if(e.target===this)this.classList.add('hide')};
$('dl').onclick=function(){downloadCard($('cv'),current&&current.roblox_username,'recto')};
$('dlb').onclick=function(){downloadCard($('cvb'),current&&current.roblox_username,'verso')};
$('pdf').onclick=function(){if(current)exportPdf($('cv'),$('cvb'),current)};
$('del').onclick=function(){if(!current||!confirm('Supprimer la carte de '+current.roblox_username+' ?'))return;
  api('/api/cards/'+current.id,{method:'DELETE'}).then(function(j){if(j.error)return alert(j.error);$('cardModal').classList.add('hide');loadCards();});};
$('pb').onclick=function(){msg('pm');api('/api/password',{method:'POST',body:{current:$('pc').value,password:$('pn').value}}).then(function(j){
  if(j.error)return msg('pm',j.error);$('pc').value='';$('pn').value='';msg('pm','Mot de passe changé ✅',true);});};
function loadTeam(){api('/api/staff').then(function(j){var t=$('team');t.innerHTML='';(j.staff||[]).forEach(function(s){
  var r=el('div','row');var w=el('div','who');
  w.appendChild(el('b',null,s.name+' · '+s.role));w.appendChild(el('small',null,s.email+(s.last_login?' · dernière connexion : '+fmt(s.last_login):' · jamais connecté')));r.appendChild(w);
  if(s.role!=='patron'){var a=el('div','acts');
    var sel=el('select');sel.style.width='auto';['gérant','staff','modérateur','développeur'].forEach(function(x){var o=el('option',null,x);o.value=x;if(x===s.role)o.selected=true;sel.appendChild(o);});
    sel.onchange=function(){api('/api/staff/'+s.id+'/role',{method:'POST',body:{role:sel.value}}).then(function(k){if(k.error)alert(k.error);loadTeam();});};a.appendChild(sel);
    var pw=el('button','btn ghost sm','🔑 Mot de passe');pw.onclick=function(){var v=prompt('Nouveau mot de passe pour '+s.name+' (8 caractères minimum) :');if(!v)return;
      api('/api/staff/'+s.id+'/password',{method:'POST',body:{password:v}}).then(function(k){alert(k.error||'Mot de passe changé ✅');});};a.appendChild(pw);
    var dx=el('button','btn red sm','Retirer');dx.onclick=function(){if(!confirm('Retirer '+s.name+' de l\\'équipe ?'))return;
      api('/api/staff/'+s.id,{method:'DELETE'}).then(function(k){if(k.error)alert(k.error);loadTeam();});};a.appendChild(dx);r.appendChild(a);}
  t.appendChild(r);});});}
$('nb').onclick=function(){msg('nm');api('/api/staff',{method:'POST',body:{name:$('nn').value,email:$('ne').value,password:$('np').value,role:$('nr').value}}).then(function(j){
  if(j.error)return msg('nm',j.error);['nn','ne','np'].forEach(function(i){$(i).value=''});msg('nm','Membre ajouté ✅ Donne-lui son e-mail et son mot de passe.',true);loadTeam();});};
start();
</script></body></html>
`;

// atlas:virtual:card-js
var virtual_card_js_default = `(()=>{var G=function(n,i){let l=n,s=Q[i],o=null,r=0,a=null,h=[],A={},p=function(c,d){r=l*4+17,o=(function(f){let u=new Array(f);for(let g=0;g<f;g+=1){u[g]=new Array(f);for(let w=0;w<f;w+=1)u[g][w]=null}return u})(r),T(0,0),T(r-7,0),T(0,r-7),v(),_(),k(c,d),l>=7&&x(c),a==null&&(a=X(l,s,h)),D(a,d)},T=function(c,d){for(let f=-1;f<=7;f+=1)if(!(c+f<=-1||r<=c+f))for(let u=-1;u<=7;u+=1)d+u<=-1||r<=d+u||(0<=f&&f<=6&&(u==0||u==6)||0<=u&&u<=6&&(f==0||f==6)||2<=f&&f<=4&&2<=u&&u<=4?o[c+f][d+u]=!0:o[c+f][d+u]=!1)},b=function(){let c=0,d=0;for(let f=0;f<8;f+=1){p(!0,f);let u=j.getLostPoint(A);(f==0||c>u)&&(c=u,d=f)}return d},_=function(){for(let c=8;c<r-8;c+=1)o[c][6]==null&&(o[c][6]=c%2==0);for(let c=8;c<r-8;c+=1)o[6][c]==null&&(o[6][c]=c%2==0)},v=function(){let c=j.getPatternPosition(l);for(let d=0;d<c.length;d+=1)for(let f=0;f<c.length;f+=1){let u=c[d],g=c[f];if(o[u][g]==null)for(let w=-2;w<=2;w+=1)for(let y=-2;y<=2;y+=1)w==-2||w==2||y==-2||y==2||w==0&&y==0?o[u+w][g+y]=!0:o[u+w][g+y]=!1}},x=function(c){let d=j.getBCHTypeNumber(l);for(let f=0;f<18;f+=1){let u=!c&&(d>>f&1)==1;o[Math.floor(f/3)][f%3+r-8-3]=u}for(let f=0;f<18;f+=1){let u=!c&&(d>>f&1)==1;o[f%3+r-8-3][Math.floor(f/3)]=u}},k=function(c,d){let f=s<<3|d,u=j.getBCHTypeInfo(f);for(let g=0;g<15;g+=1){let w=!c&&(u>>g&1)==1;g<6?o[g][8]=w:g<8?o[g+1][8]=w:o[r-15+g][8]=w}for(let g=0;g<15;g+=1){let w=!c&&(u>>g&1)==1;g<8?o[8][r-g-1]=w:g<9?o[8][15-g-1+1]=w:o[8][15-g-1]=w}o[r-8][8]=!c},D=function(c,d){let f=-1,u=r-1,g=7,w=0,y=j.getMaskFunction(d);for(let B=r-1;B>0;B-=2)for(B==6&&(B-=1);;){for(let m=0;m<2;m+=1)if(o[u][B-m]==null){let R=!1;w<c.length&&(R=(c[w]>>>g&1)==1),y(u,B-m)&&(R=!R),o[u][B-m]=R,g-=1,g==-1&&(w+=1,g=7)}if(u+=f,u<0||r<=u){u-=f,f=-f;break}}},O=function(c,d){let f=0,u=0,g=0,w=new Array(d.length),y=new Array(d.length);for(let C=0;C<d.length;C+=1){let M=d[C].dataCount,L=d[C].totalCount-M;u=Math.max(u,M),g=Math.max(g,L),w[C]=new Array(M);for(let I=0;I<w[C].length;I+=1)w[C][I]=255&c.getBuffer()[I+f];f+=M;let $=j.getErrorCorrectPolynomial(L),et=Y(w[C],$.getLength()-1).mod($);y[C]=new Array($.getLength()-1);for(let I=0;I<y[C].length;I+=1){let nt=I+et.getLength()-y[C].length;y[C][I]=nt>=0?et.getAt(nt):0}}let B=0;for(let C=0;C<d.length;C+=1)B+=d[C].totalCount;let m=new Array(B),R=0;for(let C=0;C<u;C+=1)for(let M=0;M<d.length;M+=1)C<w[M].length&&(m[R]=w[M][C],R+=1);for(let C=0;C<g;C+=1)for(let M=0;M<d.length;M+=1)C<y[M].length&&(m[R]=y[M][C],R+=1);return m},X=function(c,d,f){let u=rt.getRSBlocks(c,d),g=ot();for(let y=0;y<f.length;y+=1){let B=f[y];g.put(B.getMode(),4),g.put(B.getLength(),j.getLengthInBits(B.getMode(),c)),B.write(g)}let w=0;for(let y=0;y<u.length;y+=1)w+=u[y].dataCount;if(g.getLengthInBits()>w*8)throw"code length overflow. ("+g.getLengthInBits()+">"+w*8+")";for(g.getLengthInBits()+4<=w*8&&g.put(0,4);g.getLengthInBits()%8!=0;)g.putBit(!1);for(;!(g.getLengthInBits()>=w*8||(g.put(236,8),g.getLengthInBits()>=w*8));)g.put(17,8);return O(g,u)};A.addData=function(c,d){d=d||"Byte";let f=null;switch(d){case"Numeric":f=pt(c);break;case"Alphanumeric":f=Tt(c);break;case"Byte":f=At(c);break;case"Kanji":f=wt(c);break;default:throw"mode:"+d}h.push(f),a=null},A.isDark=function(c,d){if(c<0||r<=c||d<0||r<=d)throw c+","+d;return o[c][d]},A.getModuleCount=function(){return r},A.make=function(){if(l<1){let c=1;for(;c<40;c++){let d=rt.getRSBlocks(c,s),f=ot();for(let g=0;g<h.length;g++){let w=h[g];f.put(w.getMode(),4),f.put(w.getLength(),j.getLengthInBits(w.getMode(),c)),w.write(f)}let u=0;for(let g=0;g<d.length;g++)u+=d[g].dataCount;if(f.getLengthInBits()<=u*8)break}l=c}p(!1,b())},A.createTableTag=function(c,d){c=c||2,d=typeof d=="undefined"?c*4:d;let f="";f+='<table style="',f+=" border-width: 0px; border-style: none;",f+=" border-collapse: collapse;",f+=" padding: 0px; margin: "+d+"px;",f+='">',f+="<tbody>";for(let u=0;u<A.getModuleCount();u+=1){f+="<tr>";for(let g=0;g<A.getModuleCount();g+=1)f+='<td style="',f+=" border-width: 0px; border-style: none;",f+=" border-collapse: collapse;",f+=" padding: 0px; margin: 0px;",f+=" width: "+c+"px;",f+=" height: "+c+"px;",f+=" background-color: ",f+=A.isDark(u,g)?"#000000":"#ffffff",f+=";",f+='"/>';f+="</tr>"}return f+="</tbody>",f+="</table>",f},A.createSvgTag=function(c,d,f,u){let g={};typeof arguments[0]=="object"&&(g=arguments[0],c=g.cellSize,d=g.margin,f=g.alt,u=g.title),c=c||2,d=typeof d=="undefined"?c*4:d,f=typeof f=="string"?{text:f}:f||{},f.text=f.text||null,f.id=f.text?f.id||"qrcode-description":null,u=typeof u=="string"?{text:u}:u||{},u.text=u.text||null,u.id=u.text?u.id||"qrcode-title":null;let w=A.getModuleCount()*c+d*2,y,B,m,R,C="",M;for(M="l"+c+",0 0,"+c+" -"+c+",0 0,-"+c+"z ",C+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',C+=g.scalable?"":' width="'+w+'px" height="'+w+'px"',C+=' viewBox="0 0 '+w+" "+w+'" ',C+=' preserveAspectRatio="xMinYMin meet"',C+=u.text||f.text?' role="img" aria-labelledby="'+U([u.id,f.id].join(" ").trim())+'"':"",C+=">",C+=u.text?'<title id="'+U(u.id)+'">'+U(u.text)+"</title>":"",C+=f.text?'<description id="'+U(f.id)+'">'+U(f.text)+"</description>":"",C+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',C+='<path d="',m=0;m<A.getModuleCount();m+=1)for(R=m*c+d,y=0;y<A.getModuleCount();y+=1)A.isDark(m,y)&&(B=y*c+d,C+="M"+B+","+R+M);return C+='" stroke="transparent" fill="black"/>',C+="</svg>",C},A.createDataURL=function(c,d){c=c||2,d=typeof d=="undefined"?c*4:d;let f=A.getModuleCount()*c+d*2,u=d,g=f-d;return vt(f,f,function(w,y){if(u<=w&&w<g&&u<=y&&y<g){let B=Math.floor((w-u)/c),m=Math.floor((y-u)/c);return A.isDark(m,B)?0:1}else return 1})},A.createImgTag=function(c,d,f){c=c||2,d=typeof d=="undefined"?c*4:d;let u=A.getModuleCount()*c+d*2,g="";return g+="<img",g+=' src="',g+=A.createDataURL(c,d),g+='"',g+=' width="',g+=u,g+='"',g+=' height="',g+=u,g+='"',f&&(g+=' alt="',g+=U(f),g+='"'),g+="/>",g};let U=function(c){let d="";for(let f=0;f<c.length;f+=1){let u=c.charAt(f);switch(u){case"<":d+="&lt;";break;case">":d+="&gt;";break;case"&":d+="&amp;";break;case'"':d+="&quot;";break;default:d+=u;break}}return d},J=function(c){c=typeof c=="undefined"?2:c;let f=A.getModuleCount()*1+c*2,u=c,g=f-c,w,y,B,m,R,C={"██":"█","█ ":"▀"," █":"▄","  ":" "},M={"██":"▀","█ ":"▀"," █":" ","  ":" "},L="";for(w=0;w<f;w+=2){for(B=Math.floor((w-u)/1),m=Math.floor((w+1-u)/1),y=0;y<f;y+=1)R="█",u<=y&&y<g&&u<=w&&w<g&&A.isDark(B,Math.floor((y-u)/1))&&(R=" "),u<=y&&y<g&&u<=w+1&&w+1<g&&A.isDark(m,Math.floor((y-u)/1))?R+=" ":R+="█",L+=c<1&&w+1>=g?M[R]:C[R];L+=\`
\`}return f%2&&c>0?L.substring(0,L.length-f-1)+Array(f+1).join("▀"):L.substring(0,L.length-1)};return A.createASCII=function(c,d){if(c=c||1,c<2)return J(d);c-=1,d=typeof d=="undefined"?c*2:d;let f=A.getModuleCount()*c+d*2,u=d,g=f-d,w,y,B,m,R=Array(c+1).join("██"),C=Array(c+1).join("  "),M="",L="";for(w=0;w<f;w+=1){for(B=Math.floor((w-u)/c),L="",y=0;y<f;y+=1)m=1,u<=y&&y<g&&u<=w&&w<g&&A.isDark(B,Math.floor((y-u)/c))&&(m=0),L+=m?R:C;for(B=0;B<c;B+=1)M+=L+\`
\`}return M.substring(0,M.length-1)},A.renderTo2dContext=function(c,d){d=d||2;let f=A.getModuleCount();for(let u=0;u<f;u++)for(let g=0;g<f;g++)c.fillStyle=A.isDark(u,g)?"black":"white",c.fillRect(g*d,u*d,d,d)},A};G.stringToBytes=function(n){let i=[];for(let e=0;e<n.length;e+=1){let t=n.charCodeAt(e);i.push(t&255)}return i};G.createStringToBytes=function(n,i){let e=(function(){let l=bt(n),s=function(){let a=l.read();if(a==-1)throw"eof";return a},o=0,r={};for(;;){let a=l.read();if(a==-1)break;let h=s(),A=s(),p=s(),T=String.fromCharCode(a<<8|h),b=A<<8|p;r[T]=b,o+=1}if(o!=i)throw o+" != "+i;return r})(),t=63;return function(l){let s=[];for(let o=0;o<l.length;o+=1){let r=l.charCodeAt(o);if(r<128)s.push(r);else{let a=e[l.charAt(o)];typeof a=="number"?(a&255)==a?s.push(a):(s.push(a>>>8),s.push(a&255)):s.push(t)}}return s}};var P={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},Q={L:1,M:0,Q:3,H:2},F={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},j=(function(){let n=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],i=1335,e=7973,t=21522,l={},s=function(o){let r=0;for(;o!=0;)r+=1,o>>>=1;return r};return l.getBCHTypeInfo=function(o){let r=o<<10;for(;s(r)-s(i)>=0;)r^=i<<s(r)-s(i);return(o<<10|r)^t},l.getBCHTypeNumber=function(o){let r=o<<12;for(;s(r)-s(e)>=0;)r^=e<<s(r)-s(e);return o<<12|r},l.getPatternPosition=function(o){return n[o-1]},l.getMaskFunction=function(o){switch(o){case F.PATTERN000:return function(r,a){return(r+a)%2==0};case F.PATTERN001:return function(r,a){return r%2==0};case F.PATTERN010:return function(r,a){return a%3==0};case F.PATTERN011:return function(r,a){return(r+a)%3==0};case F.PATTERN100:return function(r,a){return(Math.floor(r/2)+Math.floor(a/3))%2==0};case F.PATTERN101:return function(r,a){return r*a%2+r*a%3==0};case F.PATTERN110:return function(r,a){return(r*a%2+r*a%3)%2==0};case F.PATTERN111:return function(r,a){return(r*a%3+(r+a)%2)%2==0};default:throw"bad maskPattern:"+o}},l.getErrorCorrectPolynomial=function(o){let r=Y([1],0);for(let a=0;a<o;a+=1)r=r.multiply(Y([1,H.gexp(a)],0));return r},l.getLengthInBits=function(o,r){if(1<=r&&r<10)switch(o){case P.MODE_NUMBER:return 10;case P.MODE_ALPHA_NUM:return 9;case P.MODE_8BIT_BYTE:return 8;case P.MODE_KANJI:return 8;default:throw"mode:"+o}else if(r<27)switch(o){case P.MODE_NUMBER:return 12;case P.MODE_ALPHA_NUM:return 11;case P.MODE_8BIT_BYTE:return 16;case P.MODE_KANJI:return 10;default:throw"mode:"+o}else if(r<41)switch(o){case P.MODE_NUMBER:return 14;case P.MODE_ALPHA_NUM:return 13;case P.MODE_8BIT_BYTE:return 16;case P.MODE_KANJI:return 12;default:throw"mode:"+o}else throw"type:"+r},l.getLostPoint=function(o){let r=o.getModuleCount(),a=0;for(let p=0;p<r;p+=1)for(let T=0;T<r;T+=1){let b=0,_=o.isDark(p,T);for(let v=-1;v<=1;v+=1)if(!(p+v<0||r<=p+v))for(let x=-1;x<=1;x+=1)T+x<0||r<=T+x||v==0&&x==0||_==o.isDark(p+v,T+x)&&(b+=1);b>5&&(a+=3+b-5)}for(let p=0;p<r-1;p+=1)for(let T=0;T<r-1;T+=1){let b=0;o.isDark(p,T)&&(b+=1),o.isDark(p+1,T)&&(b+=1),o.isDark(p,T+1)&&(b+=1),o.isDark(p+1,T+1)&&(b+=1),(b==0||b==4)&&(a+=3)}for(let p=0;p<r;p+=1)for(let T=0;T<r-6;T+=1)o.isDark(p,T)&&!o.isDark(p,T+1)&&o.isDark(p,T+2)&&o.isDark(p,T+3)&&o.isDark(p,T+4)&&!o.isDark(p,T+5)&&o.isDark(p,T+6)&&(a+=40);for(let p=0;p<r;p+=1)for(let T=0;T<r-6;T+=1)o.isDark(T,p)&&!o.isDark(T+1,p)&&o.isDark(T+2,p)&&o.isDark(T+3,p)&&o.isDark(T+4,p)&&!o.isDark(T+5,p)&&o.isDark(T+6,p)&&(a+=40);let h=0;for(let p=0;p<r;p+=1)for(let T=0;T<r;T+=1)o.isDark(T,p)&&(h+=1);let A=Math.abs(100*h/r/r-50)/5;return a+=A*10,a},l})(),H=(function(){let n=new Array(256),i=new Array(256);for(let t=0;t<8;t+=1)n[t]=1<<t;for(let t=8;t<256;t+=1)n[t]=n[t-4]^n[t-5]^n[t-6]^n[t-8];for(let t=0;t<255;t+=1)i[n[t]]=t;let e={};return e.glog=function(t){if(t<1)throw"glog("+t+")";return i[t]},e.gexp=function(t){for(;t<0;)t+=255;for(;t>=256;)t-=255;return n[t]},e})(),Y=function(n,i){if(typeof n.length=="undefined")throw n.length+"/"+i;let e=(function(){let l=0;for(;l<n.length&&n[l]==0;)l+=1;let s=new Array(n.length-l+i);for(let o=0;o<n.length-l;o+=1)s[o]=n[o+l];return s})(),t={};return t.getAt=function(l){return e[l]},t.getLength=function(){return e.length},t.multiply=function(l){let s=new Array(t.getLength()+l.getLength()-1);for(let o=0;o<t.getLength();o+=1)for(let r=0;r<l.getLength();r+=1)s[o+r]^=H.gexp(H.glog(t.getAt(o))+H.glog(l.getAt(r)));return Y(s,0)},t.mod=function(l){if(t.getLength()-l.getLength()<0)return t;let s=H.glog(t.getAt(0))-H.glog(l.getAt(0)),o=new Array(t.getLength());for(let r=0;r<t.getLength();r+=1)o[r]=t.getAt(r);for(let r=0;r<l.getLength();r+=1)o[r]^=H.gexp(H.glog(l.getAt(r))+s);return Y(o,0).mod(l)},t},rt=(function(){let n=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],i=function(l,s){let o={};return o.totalCount=l,o.dataCount=s,o},e={},t=function(l,s){switch(s){case Q.L:return n[(l-1)*4+0];case Q.M:return n[(l-1)*4+1];case Q.Q:return n[(l-1)*4+2];case Q.H:return n[(l-1)*4+3];default:return}};return e.getRSBlocks=function(l,s){let o=t(l,s);if(typeof o=="undefined")throw"bad rs block @ typeNumber:"+l+"/errorCorrectionLevel:"+s;let r=o.length/3,a=[];for(let h=0;h<r;h+=1){let A=o[h*3+0],p=o[h*3+1],T=o[h*3+2];for(let b=0;b<A;b+=1)a.push(i(p,T))}return a},e})(),ot=function(){let n=[],i=0,e={};return e.getBuffer=function(){return n},e.getAt=function(t){let l=Math.floor(t/8);return(n[l]>>>7-t%8&1)==1},e.put=function(t,l){for(let s=0;s<l;s+=1)e.putBit((t>>>l-s-1&1)==1)},e.getLengthInBits=function(){return i},e.putBit=function(t){let l=Math.floor(i/8);n.length<=l&&n.push(0),t&&(n[l]|=128>>>i%8),i+=1},e},pt=function(n){let i=P.MODE_NUMBER,e=n,t={};t.getMode=function(){return i},t.getLength=function(o){return e.length},t.write=function(o){let r=e,a=0;for(;a+2<r.length;)o.put(l(r.substring(a,a+3)),10),a+=3;a<r.length&&(r.length-a==1?o.put(l(r.substring(a,a+1)),4):r.length-a==2&&o.put(l(r.substring(a,a+2)),7))};let l=function(o){let r=0;for(let a=0;a<o.length;a+=1)r=r*10+s(o.charAt(a));return r},s=function(o){if("0"<=o&&o<="9")return o.charCodeAt(0)-48;throw"illegal char :"+o};return t},Tt=function(n){let i=P.MODE_ALPHA_NUM,e=n,t={};t.getMode=function(){return i},t.getLength=function(s){return e.length},t.write=function(s){let o=e,r=0;for(;r+1<o.length;)s.put(l(o.charAt(r))*45+l(o.charAt(r+1)),11),r+=2;r<o.length&&s.put(l(o.charAt(r)),6)};let l=function(s){if("0"<=s&&s<="9")return s.charCodeAt(0)-48;if("A"<=s&&s<="Z")return s.charCodeAt(0)-65+10;switch(s){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+s}};return t},At=function(n){let i=P.MODE_8BIT_BYTE,e=n,t=G.stringToBytes(n),l={};return l.getMode=function(){return i},l.getLength=function(s){return t.length},l.write=function(s){for(let o=0;o<t.length;o+=1)s.put(t[o],8)},l},wt=function(n){let i=P.MODE_KANJI,e=n,t=G.stringToBytes;(function(o,r){let a=t(o);if(a.length!=2||(a[0]<<8|a[1])!=r)throw"sjis not supported."})("友",38726);let l=t(n),s={};return s.getMode=function(){return i},s.getLength=function(o){return~~(l.length/2)},s.write=function(o){let r=l,a=0;for(;a+1<r.length;){let h=(255&r[a])<<8|255&r[a+1];if(33088<=h&&h<=40956)h-=33088;else if(57408<=h&&h<=60351)h-=49472;else throw"illegal char at "+(a+1)+"/"+h;h=(h>>>8&255)*192+(h&255),o.put(h,13),a+=2}if(a<r.length)throw"illegal char at "+(a+1)},s},it=function(){let n=[],i={};return i.writeByte=function(e){n.push(e&255)},i.writeShort=function(e){i.writeByte(e),i.writeByte(e>>>8)},i.writeBytes=function(e,t,l){t=t||0,l=l||e.length;for(let s=0;s<l;s+=1)i.writeByte(e[s+t])},i.writeString=function(e){for(let t=0;t<e.length;t+=1)i.writeByte(e.charCodeAt(t))},i.toByteArray=function(){return n},i.toString=function(){let e="";e+="[";for(let t=0;t<n.length;t+=1)t>0&&(e+=","),e+=n[t];return e+="]",e},i},yt=function(){let n=0,i=0,e=0,t="",l={},s=function(r){t+=String.fromCharCode(o(r&63))},o=function(r){if(r<0)throw"n:"+r;if(r<26)return 65+r;if(r<52)return 97+(r-26);if(r<62)return 48+(r-52);if(r==62)return 43;if(r==63)return 47;throw"n:"+r};return l.writeByte=function(r){for(n=n<<8|r&255,i+=8,e+=1;i>=6;)s(n>>>i-6),i-=6},l.flush=function(){if(i>0&&(s(n<<6-i),n=0,i=0),e%3!=0){let r=3-e%3;for(let a=0;a<r;a+=1)t+="="}},l.toString=function(){return t},l},bt=function(n){let i=n,e=0,t=0,l=0,s={};s.read=function(){for(;l<8;){if(e>=i.length){if(l==0)return-1;throw"unexpected end of file./"+l}let a=i.charAt(e);if(e+=1,a=="=")return l=0,-1;if(a.match(/^\\s$/))continue;t=t<<6|o(a.charCodeAt(0)),l+=6}let r=t>>>l-8&255;return l-=8,r};let o=function(r){if(65<=r&&r<=90)return r-65;if(97<=r&&r<=122)return r-97+26;if(48<=r&&r<=57)return r-48+52;if(r==43)return 62;if(r==47)return 63;throw"c:"+r};return s},Ct=function(n,i){let e=n,t=i,l=new Array(n*i),s={};s.setPixel=function(h,A,p){l[A*e+h]=p},s.write=function(h){h.writeString("GIF87a"),h.writeShort(e),h.writeShort(t),h.writeByte(128),h.writeByte(0),h.writeByte(0),h.writeByte(0),h.writeByte(0),h.writeByte(0),h.writeByte(255),h.writeByte(255),h.writeByte(255),h.writeString(","),h.writeShort(0),h.writeShort(0),h.writeShort(e),h.writeShort(t),h.writeByte(0);let A=2,p=r(A);h.writeByte(A);let T=0;for(;p.length-T>255;)h.writeByte(255),h.writeBytes(p,T,255),T+=255;h.writeByte(p.length-T),h.writeBytes(p,T,p.length-T),h.writeByte(0),h.writeString(";")};let o=function(h){let A=h,p=0,T=0,b={};return b.write=function(_,v){if(_>>>v)throw"length over";for(;p+v>=8;)A.writeByte(255&(_<<p|T)),v-=8-p,_>>>=8-p,T=0,p=0;T=_<<p|T,p=p+v},b.flush=function(){p>0&&A.writeByte(T)},b},r=function(h){let A=1<<h,p=(1<<h)+1,T=h+1,b=a();for(let D=0;D<A;D+=1)b.add(String.fromCharCode(D));b.add(String.fromCharCode(A)),b.add(String.fromCharCode(p));let _=it(),v=o(_);v.write(A,T);let x=0,k=String.fromCharCode(l[x]);for(x+=1;x<l.length;){let D=String.fromCharCode(l[x]);x+=1,b.contains(k+D)?k=k+D:(v.write(b.indexOf(k),T),b.size()<4095&&(b.size()==1<<T&&(T+=1),b.add(k+D)),k=D)}return v.write(b.indexOf(k),T),v.write(p,T),v.flush(),_.toByteArray()},a=function(){let h={},A=0,p={};return p.add=function(T){if(p.contains(T))throw"dup key:"+T;h[T]=A,A+=1},p.size=function(){return A},p.indexOf=function(T){return h[T]},p.contains=function(T){return typeof h[T]!="undefined"},p};return s},vt=function(n,i,e){let t=Ct(n,i);for(let r=0;r<i;r+=1)for(let a=0;a<n;a+=1)t.setPixel(a,r,e(a,r));let l=it();t.write(l);let s=yt(),o=l.toByteArray();for(let r=0;r<o.length;r+=1)s.writeByte(o[r]);return s.flush(),"data:image/gif;base64,"+s},lt=G,Pt=G.stringToBytes;/*! Atlas RP · dessin de la carte d'identité (recto, verso, QR code, PDF).
    Ce fichier est le SEUL endroit où la carte est dessinée : le build l'injecte dans les deux Workers.
    QR code : qrcode-generator (c) 2009 Kazuhiko Arase, licence MIT. */function ft(n){if(!n)return 0;var i=n.split("-"),e=new Date,t=e.getFullYear()-+i[0],l=e.getMonth()+1-+i[1];return(l<0||l===0&&e.getDate()<+i[2])&&t--,t}function z(n){if(!n)return"—";var i=n.slice(0,10).split("-");return i[2]+"."+i[1]+"."+i[0]}function st(n){if(!n)return"—";var i=n.slice(0,10).split("-");return i[2]+"."+i[1]+"."+(+i[0]+5)}function ct(n){return n==="18+"?"Oui · 18 ans +":n==="13-18"?"Oui · 13 – 18 ans":"Non"}var S=1e3,E=630,N="#1a2333",V="#4d6a5a",K="#a8232a",Z="#006233";function ut(n){var i={};return i.rr=function(e,t,l,s,o){n.beginPath(),n.moveTo(e+o,t),n.arcTo(e+l,t,e+l,t+s,o),n.arcTo(e+l,t+s,e,t+s,o),n.arcTo(e,t+s,e,t,o),n.arcTo(e,t,e+l,t,o),n.closePath()},i.star=function(e,t,l,s,o,r){n.beginPath();for(var a=0;a<5;a++){var h=a*2%5,A=-Math.PI/2+h*2*Math.PI/5,p=e+l*Math.cos(A),T=t+l*Math.sin(A);a===0?n.moveTo(p,T):n.lineTo(p,T)}n.closePath(),r&&(n.fillStyle=r,n.fill()),n.lineWidth=o,n.strokeStyle=s,n.lineJoin="miter",n.stroke()},i.fit=function(e,t){if(e=String(e==null||e===""?"—":e),n.measureText(e).width<=t)return e;for(;e.length>1&&n.measureText(e+"…").width>t;)e=e.slice(0,-1);return e+"…"},i.cover=function(e,t,l,s,o){var r=Math.max(s/e.width,o/e.height),a=e.width*r,h=e.height*r;n.drawImage(e,t+(s-a)/2,l+(o-h)/2,a,h)},i.field=function(e,t,l,s,o,r,a){n.textBaseline="alphabetic",n.textAlign="left",n.fillStyle=V,n.font="700 12px Arial, sans-serif",n.fillText(e,s,o),n.textAlign="right",n.font="700 13px Tahoma, Arial, sans-serif",n.fillText(t,s+r,o),n.textAlign="left",n.fillStyle=N,n.font=(a?"800 26px":"800 21px")+" Arial, sans-serif",n.fillText(i.fit(l,r),s,o+(a?30:26))},i.background=function(e,t){var l=n.createLinearGradient(0,0,S,E);l.addColorStop(0,"#e9f1e6"),l.addColorStop(.45,"#f6efe1"),l.addColorStop(1,"#e5edf5"),n.fillStyle=l,n.fillRect(0,0,S,E);var s,o;for(n.lineWidth=1,o=0;o<46;o++){for(n.beginPath(),s=0;s<=S;s+=6){var r=40+o*13+Math.sin(s/58+o*.55)*14+Math.sin(s/23+o)*3;s===0?n.moveTo(s,r):n.lineTo(s,r)}n.strokeStyle=o%2?"rgba(0,98,51,.07)":"rgba(168,35,42,.055)",n.stroke()}for(o=0;o<48;o++){var a=o*Math.PI/24;n.beginPath(),n.ellipse(e+Math.cos(a)*46,t+Math.sin(a)*46,120,46,a,0,Math.PI*2),n.strokeStyle="rgba(0,98,51,.06)",n.stroke()}i.star(e,t,150,"rgba(0,98,51,.07)",14),n.fillStyle="rgba(0,98,51,.16)",n.font="700 7px Arial, sans-serif",n.textBaseline="top";for(var h="ATLAS RP • EMERGENCY HAMBURG • ",A="";n.measureText(A).width<S;)A+=h;n.fillText(A,0,118),n.fillText(A,0,444);var p=n.createLinearGradient(0,0,S,0);p.addColorStop(0,"#c1272d"),p.addColorStop(.5,"#d4a640"),p.addColorStop(1,Z),n.fillStyle=p,n.fillRect(0,0,S,9)},i.header=function(e,t,l){i.star(72,62,30,Z,6,"rgba(0,98,51,.08)"),n.textBaseline="alphabetic",n.textAlign="left",n.fillStyle=K,n.font="900 30px Montserrat, Arial Black, Arial, sans-serif",n.fillText("ATLAS RP",118,58),n.fillStyle=N,n.font="800 15px Arial, sans-serif",n.fillText(e,118,82),n.fillStyle=V,n.font="700 12px Arial, sans-serif",n.fillText("EMERGENCY HAMBURG · SERVEUR PRIVÉ",118,101),n.textAlign="right",n.fillStyle=N,n.font="800 24px Tahoma, Arial, sans-serif",n.fillText(t,S-44,56),n.fillStyle=V,n.font="700 12px Arial, sans-serif",n.fillText("N° DE CARTE",S-44,84),n.fillStyle=K,n.font="800 25px Courier New, monospace",n.fillText(l||"",S-44,110),n.textAlign="left"},i}function Bt(n,i){if(!(!i.verified&&!i.roblox_verified)){var e=i.verified&&i.roblox_verified?"STAFF + ROBLOX":i.verified?"PAR LE STAFF":"COMPTE ROBLOX";n.save(),n.translate(686,468),n.rotate(-.18),n.globalAlpha=.85,n.beginPath(),n.arc(0,0,40,0,Math.PI*2),n.lineWidth=3,n.strokeStyle=K,n.stroke(),n.beginPath(),n.arc(0,0,33,0,Math.PI*2),n.lineWidth=1.5,n.stroke(),n.fillStyle=K,n.textAlign="center",n.font="900 13px Arial, sans-serif",n.fillText("VÉRIFIÉE",0,-2),n.font="800 "+(e.length>12?8:10)+"px Arial, sans-serif",n.fillText(e,0,13),n.restore(),n.textAlign="left"}}function xt(n,i){if(!n){i(null);return}var e=new Image;e.onload=function(){i(e)},e.onerror=function(){i(null)},e.src=n}function mt(n,i){n.width=S,n.height=E;var e=n.getContext("2d"),t=ut(e);function l(s){e.clearRect(0,0,S,E),t.rr(0,0,S,E,30),e.save(),e.clip(),t.background(790,330),t.header("CARTE D'IDENTITÉ RP","بطاقة التعريف",i.card_no),e.save(),e.shadowColor="rgba(0,0,0,.25)",e.shadowBlur=10,e.shadowOffsetY=3,t.rr(44,134,232,288,12),e.fillStyle="#d9dfe6",e.fill(),e.restore(),s&&(e.save(),t.rr(44,134,232,288,12),e.clip(),t.cover(s,44,134,232,288),e.restore()),t.rr(44,134,232,288,12),e.lineWidth=2,e.strokeStyle="rgba(26,35,51,.35)",e.stroke(),e.save(),e.globalAlpha=.5,e.beginPath(),e.arc(258,402,46,0,Math.PI*2);var o=e.createConicGradient?e.createConicGradient(0,258,402):null;if(o)o.addColorStop(0,"#ff8a8a"),o.addColorStop(.2,"#ffe27a"),o.addColorStop(.4,"#8affb5"),o.addColorStop(.6,"#7ad7ff"),o.addColorStop(.8,"#c48aff"),o.addColorStop(1,"#ff8a8a"),e.fillStyle=o;else{var r=e.createRadialGradient(258,402,0,258,402,46);r.addColorStop(0,"#ffffff"),r.addColorStop(1,"#9fd8ff"),e.fillStyle=r}e.fill(),e.globalAlpha=.8,t.star(258,402,26,"rgba(255,255,255,.9)",3),e.restore(),e.fillStyle=V,e.font="700 11px Arial, sans-serif",e.fillText("SIGNATURE DU TITULAIRE",48,452),e.fillStyle="#1c3a8a",e.font="italic 30px Snell Roundhand, Brush Script MT, Segoe Script, cursive",e.fillText(t.fit(i.roblox_display||i.roblox_username,230),50,488),e.beginPath(),e.moveTo(48,496),e.lineTo(276,496),e.strokeStyle="rgba(26,35,51,.3)",e.lineWidth=1,e.stroke();var a=860,h=150;t.rr(a,h,92,70,11);var A=e.createLinearGradient(a,h,a+92,h+70);A.addColorStop(0,"#f7dc8c"),A.addColorStop(.5,"#d9a93f"),A.addColorStop(1,"#f3d27a"),e.fillStyle=A,e.fill(),e.strokeStyle="rgba(120,80,10,.55)",e.lineWidth=1.5,e.stroke(),e.beginPath(),e.moveTo(a,h+23),e.lineTo(a+30,h+23),e.moveTo(a,h+47),e.lineTo(a+30,h+47),e.moveTo(a+62,h+23),e.lineTo(a+92,h+23),e.moveTo(a+62,h+47),e.lineTo(a+92,h+47),e.moveTo(a+46,h),e.lineTo(a+46,h+14),e.moveTo(a+46,h+56),e.lineTo(a+46,h+70),e.stroke(),t.rr(a+30,h+14,32,42,7),e.stroke();var p=306,T=590,b=250,_=240;t.field("NOM ROBLOX","الاسم",i.roblox_username,p,150,b,!0),t.field("NOM AFFICHÉ","الاسم المعروض",i.roblox_display||i.roblox_username,p,216,b),t.field("ID ROBLOX","رقم روبلوكس",i.roblox_id||"—",T,216,_),t.field("NÉ(E) LE","تاريخ الازدياد",z(i.birth_date)+"  ·  "+ft(i.birth_date)+" ans",p,278,b),t.field("LANGUE","اللغة",i.language,T,278,_),t.field("VOICE CHAT","الدردشة الصوتية",ct(i.voice),p,340,b),t.field("DISCORD","ديسكورد",i.discord_name||i.discord||"—",T,340,_),t.field("DÉLIVRÉE LE","تاريخ الإصدار",z(i.created_at),p,402,b),t.field("VALABLE JUSQU'AU","صالحة إلى",st(i.created_at),T,402,_),t.rr(306,448,300,44,22),e.fillStyle=Z,e.fill(),e.fillStyle="#fff",e.font="800 17px Arial, sans-serif",e.textAlign="center",e.fillText("★ "+String(i.role||"Bon citoyen").toUpperCase()+"  ·  مواطن صالح",456,476),e.textAlign="left",Bt(e,i),s&&(e.save(),e.globalAlpha=.22,t.rr(860,404,92,112,8),e.clip(),e.filter="grayscale(1)",t.cover(s,860,404,92,112),e.restore(),e.filter="none"),e.fillStyle="rgba(26,35,51,.55)",e.font="italic 11px Arial, sans-serif",e.textAlign="right",e.fillText("Document de jeu · sans valeur officielle",S-44,530),e.textAlign="left",e.fillStyle="rgba(255,255,255,.72)",e.fillRect(0,E-90,S,90),e.fillStyle="rgba(0,98,51,.25)",e.fillRect(0,E-90,S,2);var v=String(i.roblox_username||"").toUpperCase().replace(/[^A-Z0-9]/g,"<"),x="<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<",k=("IDATL"+String(i.card_no||"")+"<<"+v+x).slice(0,44),D=i.voice==="18+"?"V18":i.voice==="13-18"?"V13":"V00",O=(String(i.birth_date||"").replace(/-/g,"").slice(2)+"<"+D+"<MAR<<BONCITOYEN"+x).slice(0,44);e.fillStyle="#1a2333",e.font="700 25px OCR B, Courier New, monospace",e.fillText(k,44,E-54),e.fillText(O,44,E-22),e.restore(),t.rr(1,1,S-2,E-2,30),e.lineWidth=2,e.strokeStyle="rgba(26,35,51,.18)",e.stroke()}return new Promise(function(s){xt(i.photo,function(o){l(o),s()})})}function ht(n){var i=lt(0,"M");i.addData(n),i.make();for(var e=i.getModuleCount(),t=[],l=0;l<e;l++){for(var s=[],o=0;o<e;o++)s.push(i.isDark(l,o));t.push(s)}return t}function St(n,i,e,t,l){var s=ht(i),o=s.length,r=4,a=l/(o+r*2);n.fillStyle="#ffffff",n.fillRect(e,t,l,l),n.fillStyle="#111827";for(var h=0;h<o;h++)for(var A=0;A<o;A++)s[h][A]&&n.fillRect(Math.floor(e+(A+r)*a),Math.floor(t+(h+r)*a),Math.ceil(a),Math.ceil(a))}function _t(n,i,e){n.width=S,n.height=E;var t=n.getContext("2d"),l=ut(t);t.clearRect(0,0,S,E),l.rr(0,0,S,E,30),t.save(),t.clip(),l.background(300,330),l.header("CARTE D'IDENTITÉ RP · VERSO","الوجه الخلفي",i.card_no);var s=44,o=330,r=250;l.field("STATUT","الصفة","★ "+String(i.role||"Bon citoyen"),s,150,r),l.field("COMPTE ROBLOX","حساب روبلوكس",i.roblox_verified?"Prouvé ✓":"Non prouvé",o,150,r),l.field("CONTRÔLE STAFF","مراقبة الطاقم",i.verified?"Vérifiée ✓":"En attente",s,212,r),l.field("DISCORD","ديسكورد",i.discord_linked||i.discord_id?"Compte lié ✓":"Non lié",o,212,r),t.save(),l.rr(44,262,536,206,16),t.fillStyle="rgba(255,255,255,.62)",t.fill(),t.lineWidth=1.5,t.strokeStyle="rgba(0,98,51,.35)",t.stroke(),t.restore(),t.textBaseline="alphabetic",t.textAlign="left",t.fillStyle=Z,t.font="900 15px Arial, sans-serif",t.fillText("RÈGLES DU CITOYEN",64,292),t.textAlign="right",t.font="800 15px Tahoma, Arial, sans-serif",t.fillText("قواعد المواطن",560,292),t.textAlign="left";var a=["Je parle français aux joueurs francophones.","Aucune insulte, en jeu comme sur Discord.","En cas de problème, je contacte le staff.","Je respecte toutes les règles du serveur et du RP."];t.fillStyle=N,t.font="700 17px Arial, sans-serif";for(var h=0;h<a.length;h++)t.fillStyle=K,t.fillText(String(h+1)+".",64,330+h*36),t.fillStyle=N,t.fillText(l.fit(a[h],470),90,330+h*36);t.save(),t.shadowColor="rgba(0,0,0,.2)",t.shadowBlur=10,t.shadowOffsetY=3,l.rr(664,132,272,272,16),t.fillStyle="#fff",t.fill(),t.restore(),e&&(t.save(),l.rr(664,132,272,272,16),t.clip(),St(t,e,672,140,256),t.restore()),t.textAlign="center",t.fillStyle=N,t.font="900 16px Arial, sans-serif",t.fillText("SCANNE POUR VÉRIFIER",800,432),t.fillStyle=V,t.font="800 15px Tahoma, Arial, sans-serif",t.fillText("امسح الرمز للتحقق",800,454),t.font="700 11px Arial, sans-serif",t.fillText(l.fit(String(e||"").replace(/^https?:\\/\\//,""),300),800,474),t.textAlign="left";var A=0,p=String(i.card_no||"ATLAS");for(h=0;h<p.length;h++)A=A*31+p.charCodeAt(h)>>>0;var T=44;for(t.fillStyle=N;T<560;){A=A*1103515245+12345>>>0;var b=1+(A>>>16)%4;t.fillRect(T,490,b,34),T+=b+1+(A>>>8)%3}return t.font="700 11px Courier New, monospace",t.fillText(String(i.card_no||""),44,537),t.fillStyle="rgba(26,35,51,.55)",t.font="italic 11px Arial, sans-serif",t.textAlign="right",t.fillText("Document de jeu · sans valeur officielle",S-44,530),t.textAlign="left",t.fillStyle="rgba(255,255,255,.72)",t.fillRect(0,E-90,S,90),t.fillStyle="rgba(0,98,51,.25)",t.fillRect(0,E-90,S,2),t.fillStyle=N,t.font="800 16px Arial, sans-serif",t.fillText("Si tu trouves cette carte, rends-la à son propriétaire sur Discord.",44,E-50),t.fillStyle=V,t.font="700 12px Arial, sans-serif",t.fillText("Délivrée par Atlas RP · Emergency Hamburg · communauté marocaine",44,E-26),t.textAlign="right",t.fillStyle=N,t.font="800 16px Tahoma, Arial, sans-serif",t.fillText("إذا وجدت هذه البطاقة، أرجعها لصاحبها",S-44,E-50),t.textAlign="left",t.restore(),l.rr(1,1,S-2,E-2,30),t.lineWidth=2,t.strokeStyle="rgba(26,35,51,.18)",t.stroke(),Promise.resolve()}function gt(n){return String(n||"citoyen").replace(/[^A-Za-z0-9_-]/g,"")}function Mt(n,i){var e=document.createElement("a"),t=URL.createObjectURL(n);e.download=i,e.href=t,document.body.appendChild(e),e.click(),e.remove(),setTimeout(function(){URL.revokeObjectURL(t)},4e3)}function Rt(n,i,e){var t=document.createElement("a");t.download="carte-atlas-rp-"+gt(i)+(e?"-"+e:"")+".png",t.href=n.toDataURL("image/png"),document.body.appendChild(t),t.click(),t.remove()}function at(n){for(var i=atob(n.split(",")[1]),e=new Uint8Array(i.length),t=0;t<i.length;t++)e[t]=i.charCodeAt(t);return e}function W(n){var i="";n=String(n);for(var e=0;e<n.length;e++){var t=n.charCodeAt(e);t===8217&&(t=39),t===40||t===41||t===92?i+="\\\\"+n[e]:t<32||t>255?i+="?":t>126?i+="\\\\"+("00"+t.toString(8)).slice(-3):i+=n[e]}return"("+i+")"}function dt(n,i,e){var t=[],l=0,s=[];function o(u){for(var g=new Uint8Array(u.length),w=0;w<u.length;w++)g[w]=u.charCodeAt(w)&255;return g}function r(u){typeof u=="string"&&(u=o(u)),t.push(u),l+=u.length}function a(u,g){s[u]=l,r(u+\` 0 obj
\`);for(var w=0;w<g.length;w++)r(g[w]);r(\`
endobj
\`)}function h(u,g,w){var y=typeof w=="string"?o(w):w;a(u,["<< "+g+" /Length "+y.length+\` >>
stream
\`,y,\`
endstream\`])}var A=595.28,p=841.89,T=242.65,b=152.98,_=(A-T)/2,v=\`0.4 w 0.55 g
\`,x=700;v+="BT /F1 18 Tf 56 790 Td "+W("Atlas RP - Carte d'identité RP")+\` Tj ET
\`,v+="BT /F2 10 Tf 56 772 Td "+W("N° "+(e||"")+"  ·  Document de jeu, sans valeur officielle.")+\` Tj ET
\`,v+="BT /F2 10 Tf 56 756 Td "+W("Imprime à 100 % (taille réelle), découpe le contour, plie sur les pointillés et colle les deux faces.")+\` Tj ET
\`,v+="q "+T+" 0 0 "+b+" "+_+" "+(x-b)+\` cm /Im1 Do Q
\`,v+="q "+T+" 0 0 "+b+" "+_+" "+(x-2*b)+\` cm /Im2 Do Q
\`,v+="0.6 G 0.5 w "+_+" "+(x-2*b)+" "+T+" "+2*b+\` re S
\`,v+="[4 3] 0 d "+(_-18)+" "+(x-b)+" m "+(_+T+18)+" "+(x-b)+\` l S [] 0 d
\`,v+="BT /F2 8 Tf "+(_+T+22)+" "+(x-b-3)+" Td "+W("pli")+\` Tj ET
\`;var k=A-112,D=k*n.h/n.w,O="BT /F1 13 Tf 56 800 Td "+W("Recto")+\` Tj ET
\`;O+="q "+k+" 0 0 "+D+" 56 "+(790-D)+\` cm /Im1 Do Q
\`,O+="BT /F1 13 Tf 56 "+(790-D-28)+" Td "+W("Verso")+\` Tj ET
\`,O+="q "+k+" 0 0 "+D+" 56 "+(790-2*D-38)+\` cm /Im2 Do Q
\`;var X="/Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im1 5 0 R /Im2 6 0 R >> >>";r(\`%PDF-1.4
%âãÏÓ
\`),a(1,["<< /Type /Catalog /Pages 2 0 R >>"]),a(2,["<< /Type /Pages /Kids [7 0 R 9 0 R] /Count 2 >>"]),a(3,["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"]),a(4,["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"]),h(5,"/Type /XObject /Subtype /Image /Width "+n.w+" /Height "+n.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",n.bytes),h(6,"/Type /XObject /Subtype /Image /Width "+i.w+" /Height "+i.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",i.bytes),a(7,["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+A+" "+p+"] "+X+" /Contents 8 0 R >>"]),h(8,"",v),a(9,["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+A+" "+p+"] "+X+" /Contents 10 0 R >>"]),h(10,"",O);for(var U=l,J=\`xref
0 11
0000000000 65535 f 
\`,c=1;c<=10;c++)J+=("0000000000"+s[c]).slice(-10)+\` 00000 n 
\`;r(J+\`trailer
<< /Size 11 /Root 1 0 R >>
startxref
\`+U+\`
%%EOF
\`);var d=new Uint8Array(l),f=0;for(c=0;c<t.length;c++)d.set(t[c],f),f+=t[c].length;return d}function Et(n,i,e){var t={bytes:at(n.toDataURL("image/jpeg",.92)),w:n.width,h:n.height},l={bytes:at(i.toDataURL("image/jpeg",.92)),w:i.width,h:i.height};Mt(new Blob([dt(t,l,e&&e.card_no)],{type:"application/pdf"}),"carte-atlas-rp-"+gt(e&&e.roblox_username)+".pdf")}var tt={drawCard:mt,drawCardBack:_t,downloadCard:Rt,exportPdf:Et,buildPdf:dt,qrMatrix:ht,cardAge:ft,cardDate:z,cardValid:st,voiceLabel:ct};for(q in tt)window[q]=tt[q];var q;window.AtlasCard=tt;})();
`;

// shared/schema.js
var SCHEMA_VERSION = 3;
var TABLES = [
  `CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY, card_no TEXT UNIQUE, roblox_username TEXT, roblox_key TEXT UNIQUE,
      roblox_display TEXT, roblox_id TEXT, discord TEXT, language TEXT, birth_date TEXT,
      voice TEXT, photo TEXT, photo_source TEXT, role TEXT DEFAULT 'Bon citoyen',
      policies_accepted INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, ready_at INTEGER DEFAULT 0, access TEXT, upload TEXT, verified INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, pass_hash TEXT, salt TEXT, created_at TEXT, must_change INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT, ts INTEGER)`,
  `CREATE INDEX IF NOT EXISTS hits_k ON hits (k, ts)`,
  `CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY, roblox_username TEXT, discord TEXT, email TEXT, age INTEGER, wanted TEXT,
      motivation TEXT, experience TEXT, status TEXT DEFAULT 'en attente', created_at TEXT)`,
  // --- nouveautés (version 2) ---
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS claims (token TEXT PRIMARY KEY, roblox_key TEXT, roblox_id TEXT, code TEXT, expires INTEGER, done INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS oauth_states (state TEXT PRIMARY KEY, card_id TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, actor TEXT, actor_role TEXT, action TEXT, target TEXT, details TEXT)`,
  `CREATE TABLE IF NOT EXISTS discord_members (id TEXT PRIMARY KEY, name TEXT)`,
  // --- version 3 : le joueur se connecte avec Discord AVANT de créer sa carte ---
  `CREATE TABLE IF NOT EXISTS discord_links (token TEXT PRIMARY KEY, discord_id TEXT, discord_name TEXT, expires INTEGER)`
];
var COLUMNS = {
  cards: [
    "ready_at INTEGER DEFAULT 0",
    "access TEXT",
    "upload TEXT",
    "verified INTEGER DEFAULT 0",
    // v2
    "thumb TEXT",
    // miniature (chemin R2 ou image)
    "verify_code TEXT",
    // code ATLAS-XXXX à mettre dans la description Roblox
    "roblox_verified INTEGER DEFAULT 0",
    // 1 = le joueur a prouvé que le compte Roblox est à lui
    "roblox_verified_at TEXT",
    "verified_by TEXT",
    // nom du membre du staff qui a vérifié
    "discord_id TEXT",
    "discord_name TEXT",
    "role_given INTEGER DEFAULT 0",
    "dm_sent INTEGER DEFAULT 0",
    "deliver_tries INTEGER DEFAULT 0"
  ],
  staff: ["must_change INTEGER DEFAULT 0", "last_login TEXT"]
};
var INDEXES = [
  `CREATE UNIQUE INDEX IF NOT EXISTS cards_discord_id ON cards (discord_id)`,
  `CREATE INDEX IF NOT EXISTS cards_ready ON cards (ready_at)`,
  `CREATE INDEX IF NOT EXISTS cards_access ON cards (access)`,
  `CREATE INDEX IF NOT EXISTS activity_ts ON activity (ts)`
];
var ready = false;
async function initDb(env, afterInit) {
  if (ready) return;
  let version = null;
  try {
    const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'schema'").first();
    version = r && r.v;
  } catch (e) {
  }
  if (String(version) !== String(SCHEMA_VERSION)) {
    await env.DB.batch(TABLES.map((s) => env.DB.prepare(s)));
    for (const [table, cols] of Object.entries(COLUMNS)) {
      for (const col of cols) {
        try {
          await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${col}`).run();
        } catch (e) {
        }
      }
    }
    for (const ix of INDEXES) {
      try {
        await env.DB.prepare(ix).run();
      } catch (e) {
      }
    }
    await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('schema', ?)").bind(String(SCHEMA_VERSION)).run();
  }
  if (afterInit) await afterInit(env);
  ready = true;
}

// shared/util.js
var SEC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Cross-Origin-Opener-Policy": "same-origin"
};
var json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS, ...headers }
});
function csp(turnstile) {
  const ts = turnstile ? " https://challenges.cloudflare.com" : "";
  return "default-src 'none'; script-src 'unsafe-inline'" + ts + "; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'" + ts + "; font-src 'self'; frame-src" + (ts || " 'none'") + "; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
}
function html(body2, { turnstile = false, status = 200 } = {}) {
  return new Response(body2, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": csp(turnstile), "Cache-Control": "no-store", ...SEC_HEADERS }
  });
}
var hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
var unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
var randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(t) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
}
function sameText(a, b) {
  a = String(a);
  b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function clientIp(req) {
  return req.headers.get("CF-Connecting-IP") || "inconnu";
}
async function ipKey(req, action) {
  return action + ":" + (await sha256("atlas:" + clientIp(req))).slice(0, 32);
}
async function limited(env, req, action, max, windowMs, record = true) {
  const key = await ipKey(req, action);
  const now = Date.now();
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM hits WHERE ts < ?").bind(now - 864e5).run();
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM hits WHERE k = ? AND ts > ?").bind(key, now - windowMs).first();
  if (r && r.n >= max) return true;
  if (record) await env.DB.prepare("INSERT INTO hits (k, ts) VALUES (?, ?)").bind(key, now).run();
  return false;
}
async function hit(env, req, action) {
  await env.DB.prepare("INSERT INTO hits (k, ts) VALUES (?, ?)").bind(await ipKey(req, action), Date.now()).run();
}
function badOrigin(req, url) {
  if (req.method === "GET" || req.method === "HEAD") return false;
  const o = req.headers.get("Origin");
  return !!o && o !== url.origin;
}
async function readJson(req, maxBytes = 64 * 1024) {
  const len = Number(req.headers.get("Content-Length") || 0);
  if (len > maxBytes) return null;
  try {
    const t = await req.text();
    if (t.length > maxBytes) return null;
    const v = JSON.parse(t);
    return v && typeof v === "object" ? v : null;
  } catch (e) {
    return null;
  }
}
function toB64(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(s);
}
function fromB64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function getSetting(env, k) {
  try {
    const r = await env.DB.prepare("SELECT v FROM settings WHERE k = ?").bind(k).first();
    return r ? r.v : null;
  } catch (e) {
    return null;
  }
}
async function publicUrl(env) {
  const v = env.PUBLIC_URL || await getSetting(env, "origin") || "";
  return /^https?:\/\/[^\s/]+$/.test(String(v).replace(/\/$/, "")) ? String(v).replace(/\/$/, "") : "";
}
function pageConfig(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}
function getCookie(req, name) {
  const c = req.headers.get("Cookie") || "";
  const m = c.match(new RegExp("(?:^|; )" + name + "=([^;]+)"));
  return m ? m[1] : null;
}

// shared/photos.js
var DATA_URL = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
function r2On(env) {
  return !!(env.PHOTOS && typeof env.PHOTOS.put === "function");
}
function parseDataUrl(s) {
  const m = typeof s === "string" && s.match(DATA_URL);
  if (!m) return null;
  try {
    return { type: m[1], bytes: fromB64(m[2]) };
  } catch (e) {
    return null;
  }
}
async function savePhoto(env, key, dataUrl) {
  if (!dataUrl) return null;
  if (!r2On(env)) return dataUrl;
  const p = parseDataUrl(dataUrl);
  if (!p) return null;
  await env.PHOTOS.put(key, p.bytes, { httpMetadata: { contentType: p.type } });
  return "r2:" + key;
}
async function loadPhoto(env, ref) {
  if (!ref) return null;
  if (ref.startsWith("data:")) return parseDataUrl(ref);
  if (ref.startsWith("r2:") && r2On(env)) {
    const o = await env.PHOTOS.get(ref.slice(3));
    if (!o) return null;
    const type = o.httpMetadata && o.httpMetadata.contentType || "image/jpeg";
    if (!/^image\/(png|jpeg|webp)$/.test(type)) return null;
    return { type, bytes: new Uint8Array(await o.arrayBuffer()) };
  }
  return null;
}
async function loadPhotoDataUrl(env, ref) {
  if (ref && ref.startsWith("data:")) return ref;
  const p = await loadPhoto(env, ref);
  return p ? `data:${p.type};base64,${toB64(p.bytes)}` : null;
}
async function deleteCardFiles(env, cardId) {
  if (!r2On(env) || !cardId) return;
  try {
    const l = await env.PHOTOS.list({ prefix: `cards/${cardId}/` });
    const keys = (l.objects || []).map((o) => o.key);
    if (keys.length) await env.PHOTOS.delete(keys);
  } catch (e) {
  }
}
async function migrateToR2(env, max = 20) {
  if (!r2On(env)) return { moved: 0, left: 0 };
  const { results } = await env.DB.prepare(
    "SELECT id, photo, upload, thumb FROM cards WHERE photo LIKE 'data:%' OR upload LIKE 'data:%' OR thumb LIKE 'data:%' LIMIT ?"
  ).bind(max).all();
  let moved = 0;
  for (const c of results) {
    const photo = c.photo && c.photo.startsWith("data:") ? await savePhoto(env, `cards/${c.id}/photo`, c.photo) : c.photo;
    const upload = c.upload && c.upload.startsWith("data:") ? await savePhoto(env, `cards/${c.id}/upload`, c.upload) : c.upload;
    const thumb = c.thumb && c.thumb.startsWith("data:") ? await savePhoto(env, `cards/${c.id}/thumb`, c.thumb) : c.thumb;
    await env.DB.prepare("UPDATE cards SET photo = ?, upload = ?, thumb = ? WHERE id = ?").bind(photo, upload, thumb, c.id).run();
    moved++;
  }
  const left = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM cards WHERE photo LIKE 'data:%' OR upload LIKE 'data:%' OR thumb LIKE 'data:%'"
  ).first();
  return { moved, left: left ? left.n : 0 };
}
async function legacyPhotoCount(env) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE photo LIKE 'data:%' OR upload LIKE 'data:%'").first();
  return r ? r.n : 0;
}

// shared/turnstile.js
function turnstileOn(env) {
  return !!(env.TURNSTILE_SECRET && siteKey(env));
}
function siteKey(env) {
  const k = String(env.TURNSTILE_SITE_KEY || "");
  return /^[0-9A-Za-z_-]{10,100}$/.test(k) ? k : "";
}
async function turnstileOk(env, req, token) {
  if (!turnstileOn(env)) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const fd = new FormData();
    fd.append("secret", env.TURNSTILE_SECRET);
    fd.append("response", token);
    fd.append("remoteip", clientIp(req));
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: fd });
    const j = await r.json();
    return j && j.success === true;
  } catch (e) {
    return false;
  }
}

// shared/activity.js
async function logActivity(env, actor, actorRole, action, target = "", details = "") {
  try {
    await env.DB.prepare("INSERT INTO activity (ts, actor, actor_role, action, target, details) VALUES (?,?,?,?,?,?)").bind(
      (/* @__PURE__ */ new Date()).toISOString(),
      String(actor || "").slice(0, 80),
      String(actorRole || "").slice(0, 30),
      String(action).slice(0, 80),
      String(target || "").slice(0, 120),
      String(details || "").slice(0, 300)
    ).run();
  } catch (e) {
  }
}

// shared/discord.js
var API = "https://discord.com/api/v10";
var ID = /^\d{5,25}$/;
function discordBotOn(env) {
  return !!(env.DISCORD_BOT_TOKEN && ID.test(String(env.DISCORD_GUILD_ID || "")));
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function bot(env, method, path, body2, reason) {
  for (let tries = 0; tries < 2; tries++) {
    const headers = { Authorization: "Bot " + env.DISCORD_BOT_TOKEN, "User-Agent": "DiscordBot (atlas-rp, 2.0)" };
    if (reason) headers["X-Audit-Log-Reason"] = encodeURIComponent(reason);
    let payload;
    if (body2 instanceof FormData) payload = body2;
    else if (body2 !== void 0) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body2);
    }
    let r;
    try {
      r = await fetch(API + path, { method, headers, body: payload });
    } catch (e) {
      return { ok: false, status: 0, json: async () => ({}) };
    }
    if (r.status === 429 && tries === 0) {
      let wait = 1;
      try {
        wait = Number((await r.json()).retry_after) || 1;
      } catch (e) {
      }
      if (wait <= 3) {
        await sleep(wait * 1e3);
        continue;
      }
    }
    return r;
  }
}
async function removeRole(env, userId) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_ROLE_ID || "")) || !ID.test(String(userId || ""))) return false;
  const r = await bot(env, "DELETE", `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_ROLE_ID}`, void 0, "Carte d’identité Atlas RP supprimée");
  return r.ok;
}

// shared/cards.js
async function deleteCard(env, id) {
  const c = await env.DB.prepare("SELECT id, discord_id, role_given FROM cards WHERE id = ?").bind(id).first();
  if (!c) return false;
  await env.DB.prepare("DELETE FROM cards WHERE id = ?").bind(id).run();
  await deleteCardFiles(env, id);
  if (c.discord_id && c.role_given) {
    try {
      await removeRole(env, c.discord_id);
    } catch (e) {
    }
  }
  return true;
}

// shared/roblox.js
async function robloxUser(id) {
  if (!/^\d{1,20}$/.test(String(id || ""))) return null;
  try {
    const r = await fetch(`https://users.roblox.com/v1/users/${id}`, { headers: { Accept: "application/json" } });
    if (!r.ok) return null;
    const u = await r.json();
    return { id: String(u.id), name: u.name, displayName: u.displayName, description: String(u.description || ""), isBanned: !!u.isBanned };
  } catch (e) {
    return null;
  }
}
function descriptionHasCode(description, code) {
  const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const c = norm(code);
  return c.length >= 9 && norm(description).includes(c);
}
async function robloxIdByName(username) {
  try {
    const r = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: true })
    });
    if (!r.ok) return null;
    const j = await r.json();
    const u = j.data && j.data[0];
    return u ? String(u.id) : null;
  } catch (e) {
    return null;
  }
}

// admin/src/index.js
var OWNER = {
  email: "ziyad2014aze@gmail.com",
  name: "Ziyad",
  salt: "ae2e2a779133c38f29d47a0752e1f40b",
  hash: "0f5924e50b89fca3cf5bf2aff188affabaf33b73db93aa0b128e4e51a0d18077"
};
var ROLES = ["patron", "gérant", "staff", "modérateur", "développeur"];
var CAN_DELETE = ["patron", "gérant"];
var CAN_VERIFY = ["patron", "gérant", "staff", "modérateur"];
var CAN_APPS = ["patron", "gérant"];
var SESSION_DAYS = 7;
var PAGE = page_default.replace("<!--CARD_JS-->", () => "<script>" + virtual_card_js_default + "</script>");
async function seedOwner(env) {
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM staff").first();
  if (!c || c.n === 0) {
    await env.DB.prepare("INSERT INTO staff (id, email, name, role, pass_hash, salt, created_at, must_change) VALUES (?,?,?,?,?,?,?,1)").bind(crypto.randomUUID(), OWNER.email, OWNER.name, "patron", OWNER.hash, OWNER.salt, (/* @__PURE__ */ new Date()).toISOString()).run();
  }
}
async function hashPass(password, saltHex) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(saltHex), iterations: 1e5 }, key, 256);
  return hex(bits);
}
function validPass(p) {
  return typeof p === "string" && p.length >= 8 && p.length <= 100;
}
function validEmail(e) {
  return typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 120;
}
var cookie = (v, maxAge) => `atlas_admin=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
async function currentUser(req, env) {
  const t = getCookie(req, "atlas_admin");
  if (!t) return null;
  const row = await env.DB.prepare(
    "SELECT s.id, s.email, s.name, s.role, s.must_change FROM sessions x JOIN staff s ON s.id = x.staff_id WHERE x.token = ? AND x.expires > ?"
  ).bind(await sha256(t), Date.now()).first();
  return row || null;
}
async function body(req) {
  return await readJson(req) || {};
}
var log = (env, me, action, target, details) => logActivity(env, me.name, me.role, action, target, details);
async function sendResetMail(env, to, link) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM || "Atlas RP <onboarding@resend.dev>",
        to: [to],
        subject: "Atlas RP · Réinitialiser ton mot de passe",
        html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
          <h2 style="color:#c8922e">Atlas RP 🇲🇦</h2>
          <p>Tu as demandé à changer ton mot de passe de l'espace admin.</p>
          <p><a href="${link}" style="display:inline-block;background:#1e5bd8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none">Choisir un nouveau mot de passe</a></p>
          <p style="color:#777;font-size:13px">Ce lien marche pendant 1 heure. Si ce n'est pas toi, ignore cet e-mail.</p></div>`
      })
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}
function csvCell(v) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
function ageOf(b) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b || ""))) return "";
  const [y, m, d] = b.split("-").map(Number);
  const n = /* @__PURE__ */ new Date();
  let a = n.getUTCFullYear() - y;
  if (n.getUTCMonth() + 1 - m < 0 || n.getUTCMonth() + 1 === m && n.getUTCDate() < d) a--;
  return a;
}
async function exportCsv(env) {
  const { results } = await env.DB.prepare(`SELECT card_no, roblox_username, roblox_display, roblox_id, discord, discord_name, discord_id, language,
    birth_date, voice, verified, verified_by, roblox_verified, photo_source, created_at FROM cards ORDER BY created_at`).all();
  const head = [
    "N° de carte",
    "Nom Roblox",
    "Nom affiché",
    "ID Roblox",
    "Discord (écrit)",
    "Discord (lié)",
    "ID Discord",
    "Langue",
    "Date de naissance",
    "Âge",
    "Voice chat",
    "Vérifiée par le staff",
    "Vérifiée par",
    "Compte Roblox prouvé",
    "Photo",
    "Créée le"
  ];
  const lines = [head.map(csvCell).join(";")];
  for (const c of results) {
    lines.push([
      c.card_no,
      c.roblox_username,
      c.roblox_display,
      c.roblox_id,
      c.discord,
      c.discord_name,
      c.discord_id,
      c.language,
      c.birth_date,
      ageOf(c.birth_date),
      c.voice === "none" ? "non" : c.voice,
      c.verified ? "oui" : "non",
      c.verified_by,
      c.roblox_verified ? "oui" : "non",
      c.photo_source === "roblox" ? "Roblox" : "postée",
      c.created_at
    ].map(csvCell).join(";"));
  }
  const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cartes-atlas-rp-${day}.csv"`,
      "Cache-Control": "no-store",
      ...SEC_HEADERS
    }
  });
}
async function api(req, env, url) {
  const p = url.pathname, m = req.method;
  if (p === "/api/login" && m === "POST") {
    if (await limited(env, req, "loginfail", 8, 9e5, false)) return json({ error: "Trop d’essais ratés. Attends 15 minutes." }, 429);
    const b = await body(req);
    if (!await turnstileOk(env, req, b.turnstile)) return json({ error: "Vérification anti-robot ratée. Réessaie.", turnstile: true }, 403);
    const email = String(b.email || "").trim().toLowerCase();
    const u = await env.DB.prepare("SELECT * FROM staff WHERE lower(email) = ?").bind(email).first();
    const ok = u && sameText(await hashPass(String(b.password || ""), u.salt), u.pass_hash);
    if (!ok) {
      await hit(env, req, "loginfail");
      if (u) await logActivity(env, u.name, u.role, "Connexion ratée (mauvais mot de passe)", u.email);
      await new Promise((r) => setTimeout(r, 700));
      return json({ error: "E-mail ou mot de passe incorrect." }, 401);
    }
    const token = randHex(32);
    await env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(Date.now()).run();
    await env.DB.prepare("INSERT INTO sessions (token, staff_id, expires) VALUES (?,?,?)").bind(await sha256(token), u.id, Date.now() + SESSION_DAYS * 864e5).run();
    await env.DB.prepare("UPDATE staff SET last_login = ? WHERE id = ?").bind((/* @__PURE__ */ new Date()).toISOString(), u.id).run();
    await logActivity(env, u.name, u.role, "Connexion");
    return json({ ok: true }, 200, { "Set-Cookie": cookie(token, SESSION_DAYS * 86400) });
  }
  if (p === "/api/forgot" && m === "POST") {
    if (await limited(env, req, "forgot", 5, 36e5)) return json({ ok: false, message: "Trop de demandes. Réessaie dans une heure." }, 429);
    const b = await body(req);
    if (!await turnstileOk(env, req, b.turnstile)) return json({ ok: false, message: "Vérification anti-robot ratée. Réessaie.", turnstile: true }, 403);
    const email = String(b.email || "").trim().toLowerCase();
    const u = await env.DB.prepare("SELECT id, email, name, role FROM staff WHERE lower(email) = ?").bind(email).first();
    if (!env.RESEND_API_KEY)
      return json({ ok: false, message: "L'envoi d'e-mails n'est pas encore activé. Demande au patron de changer ton mot de passe depuis les Paramètres." });
    if (u) {
      const token = randHex(32);
      await env.DB.prepare("DELETE FROM resets WHERE expires < ?").bind(Date.now()).run();
      await env.DB.prepare("INSERT INTO resets (token, staff_id, expires) VALUES (?,?,?)").bind(await sha256(token), u.id, Date.now() + 36e5).run();
      await sendResetMail(env, u.email, `${url.origin}/?reset=${token}`);
      await logActivity(env, u.name, u.role, "Demande « mot de passe oublié »");
    }
    return json({ ok: true, message: "Si ce compte existe, un e-mail avec un lien vient d’être envoyé." });
  }
  if (p === "/api/reset" && m === "POST") {
    const b = await body(req);
    if (!validPass(b.password)) return json({ error: "Le mot de passe doit faire au moins 8 caractères." }, 400);
    if (await limited(env, req, "reset", 10, 36e5)) return json({ error: "Trop d’essais. Réessaie dans une heure." }, 429);
    const r = await env.DB.prepare("SELECT staff_id FROM resets WHERE token = ? AND expires > ?").bind(await sha256(String(b.token || "")), Date.now()).first();
    if (!r) return json({ error: "Lien expiré ou invalide. Recommence « Mot de passe oublié »." }, 400);
    const salt = randHex(16);
    await env.DB.batch([
      env.DB.prepare("UPDATE staff SET pass_hash = ?, salt = ?, must_change = 0 WHERE id = ?").bind(await hashPass(b.password, salt), salt, r.staff_id),
      env.DB.prepare("DELETE FROM resets WHERE staff_id = ?").bind(r.staff_id),
      env.DB.prepare("DELETE FROM sessions WHERE staff_id = ?").bind(r.staff_id)
    ]);
    const u = await env.DB.prepare("SELECT name, role FROM staff WHERE id = ?").bind(r.staff_id).first();
    if (u) await logActivity(env, u.name, u.role, "Mot de passe changé (lien reçu par e-mail)");
    return json({ ok: true });
  }
  const me = await currentUser(req, env);
  if (!me) return json({ error: "Non connecté." }, 401);
  if (p === "/api/logout" && m === "POST") {
    await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(await sha256(getCookie(req, "atlas_admin") || "")).run();
    return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
  }
  if (p === "/api/me") {
    const st = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM cards) AS cards,
      (SELECT COUNT(*) FROM cards WHERE created_at > ?) AS today,
      (SELECT COUNT(*) FROM applications WHERE status = 'en attente') AS apps,
      (SELECT COUNT(*) FROM staff) AS team,
      (SELECT COUNT(*) FROM cards WHERE roblox_verified = 1) AS roblox,
      (SELECT COUNT(*) FROM cards WHERE discord_id IS NOT NULL) AS discord`).bind(new Date(Date.now() - 864e5).toISOString()).first();
    const features = { r2: r2On(env), turnstile: turnstileOn(env), discord: discordBotOn(env), mail: !!env.RESEND_API_KEY };
    if (me.role === "patron" && features.r2) features.legacyPhotos = await legacyPhotoCount(env);
    return json({ me, stats: st, features, publicUrl: await publicUrl(env) });
  }
  if (me.must_change && p !== "/api/password") return json({ error: "Change d’abord ton mot de passe.", mustChange: true }, 403);
  if (p === "/api/cards" && m === "GET") {
    const q = "%" + (url.searchParams.get("q") || "").toLowerCase().slice(0, 60) + "%";
    const { results } = await env.DB.prepare(
      `SELECT id, card_no, roblox_username, roblox_display, roblox_id, discord, discord_name, language, birth_date, voice, photo_source, role,
              created_at, ready_at, verified, roblox_verified, (discord_id IS NOT NULL) AS discord_linked
       FROM cards WHERE lower(roblox_username) LIKE ? OR lower(IFNULL(discord,'')) LIKE ? OR lower(IFNULL(discord_name,'')) LIKE ? OR lower(card_no) LIKE ?
       ORDER BY created_at DESC LIMIT 500`
    ).bind(q, q, q, q).all();
    return json({ cards: results, canDelete: CAN_DELETE.includes(me.role), canVerify: CAN_VERIFY.includes(me.role) });
  }
  if (p === "/api/export.csv" && m === "GET") {
    if (me.role !== "patron") return json({ error: "Seul le patron peut exporter les cartes." }, 403);
    await log(env, me, "Export CSV des cartes");
    return exportCsv(env);
  }
  const ph = p.match(/^\/api\/photo\/([\w-]+)$/);
  if (ph && m === "GET") {
    const r = await env.DB.prepare("SELECT photo, upload, thumb FROM cards WHERE id = ?").bind(ph[1]).first();
    const v = url.searchParams.get("v");
    const ref = r && (v === "upload" ? r.upload : v === "thumb" ? r.thumb || r.photo : r.photo);
    const img = await loadPhoto(env, ref);
    if (!img) return new Response("", { status: 404 });
    return new Response(img.bytes, { headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=3600", ...SEC_HEADERS } });
  }
  const cv = p.match(/^\/api\/cards\/([\w-]+)\/verify$/);
  if (cv && m === "POST") {
    if (!CAN_VERIFY.includes(me.role)) return json({ error: "Les développeurs peuvent voir les cartes mais pas les vérifier." }, 403);
    const b = await body(req);
    const c = await env.DB.prepare("SELECT card_no, roblox_username FROM cards WHERE id = ?").bind(cv[1]).first();
    if (!c) return json({ error: "Carte introuvable." }, 404);
    await env.DB.prepare("UPDATE cards SET verified = ?, verified_by = ? WHERE id = ?").bind(b.verified ? 1 : 0, b.verified ? me.name : null, cv[1]).run();
    await log(env, me, b.verified ? "Carte vérifiée" : "Vérification retirée", c.card_no + " · " + c.roblox_username);
    return json({ ok: true });
  }
  const rc = p.match(/^\/api\/cards\/([\w-]+)\/roblox-check$/);
  if (rc && m === "POST") {
    if (!CAN_VERIFY.includes(me.role)) return json({ error: "Les développeurs ne peuvent pas faire ça." }, 403);
    const c = await env.DB.prepare("SELECT id, card_no, roblox_username, roblox_id, verify_code, roblox_verified FROM cards WHERE id = ?").bind(rc[1]).first();
    if (!c) return json({ error: "Carte introuvable." }, 404);
    if (c.roblox_verified) return json({ ok: true, verified: true });
    if (!c.verify_code) return json({ ok: false, message: "Le joueur n’a pas encore de code : il doit ouvrir sa carte une fois." });
    const rid = c.roblox_id || await robloxIdByName(c.roblox_username);
    const u = rid && await robloxUser(rid);
    if (!u) return json({ ok: false, message: "Roblox ne répond pas ou le compte est introuvable." });
    if (!descriptionHasCode(u.description, c.verify_code)) return json({ ok: false, message: `Le code ${c.verify_code} n’est pas dans la description Roblox.` });
    await env.DB.prepare("UPDATE cards SET roblox_verified = 1, roblox_verified_at = ?, roblox_id = ? WHERE id = ?").bind((/* @__PURE__ */ new Date()).toISOString(), rid, c.id).run();
    await log(env, me, "Compte Roblox prouvé (relance du bot)", c.card_no + " · " + c.roblox_username);
    return json({ ok: true, verified: true });
  }
  const cm = p.match(/^\/api\/cards\/([\w-]+)$/);
  if (cm && m === "GET") {
    const c = await env.DB.prepare("SELECT * FROM cards WHERE id = ?").bind(cm[1]).first();
    if (!c) return json({ error: "Carte introuvable." }, 404);
    c.photo = await loadPhotoDataUrl(env, c.photo);
    c.upload = await loadPhotoDataUrl(env, c.upload);
    c.discord_linked = !!c.discord_id;
    delete c.access;
    delete c.roblox_key;
    delete c.thumb;
    delete c.verify_code;
    return json({ card: c, publicUrl: await publicUrl(env) });
  }
  if (cm && m === "DELETE") {
    if (!CAN_DELETE.includes(me.role)) return json({ error: "Seuls le patron et le gérant peuvent supprimer une carte." }, 403);
    const c = await env.DB.prepare("SELECT card_no, roblox_username FROM cards WHERE id = ?").bind(cm[1]).first();
    if (!c) return json({ error: "Carte introuvable." }, 404);
    await deleteCard(env, cm[1]);
    await log(env, me, "Carte supprimée", c.card_no + " · " + c.roblox_username);
    return json({ ok: true });
  }
  if (p.startsWith("/api/applications")) {
    if (!CAN_APPS.includes(me.role)) return json({ error: "Seuls le patron et le gérant voient les demandes." }, 403);
    if (p === "/api/applications" && m === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM applications ORDER BY created_at DESC LIMIT 200").all();
      return json({ applications: results });
    }
    const am = p.match(/^\/api\/applications\/([\w-]+)$/);
    if (am) {
      const a = await env.DB.prepare("SELECT roblox_username, wanted FROM applications WHERE id = ?").bind(am[1]).first();
      if (!a) return json({ error: "Demande introuvable." }, 404);
      if (m === "POST") {
        const b = await body(req);
        if (!["acceptée", "refusée", "en attente"].includes(b.status)) return json({ error: "Statut invalide." }, 400);
        await env.DB.prepare("UPDATE applications SET status = ? WHERE id = ?").bind(b.status, am[1]).run();
        await log(env, me, "Demande " + b.status, a.roblox_username + " · " + a.wanted);
        return json({ ok: true });
      }
      if (m === "DELETE") {
        await env.DB.prepare("DELETE FROM applications WHERE id = ?").bind(am[1]).run();
        await log(env, me, "Demande supprimée", a.roblox_username + " · " + a.wanted);
        return json({ ok: true });
      }
    }
  }
  if (p === "/api/password" && m === "POST") {
    const b = await body(req);
    const u = await env.DB.prepare("SELECT * FROM staff WHERE id = ?").bind(me.id).first();
    if (!sameText(await hashPass(String(b.current || ""), u.salt), u.pass_hash)) return json({ error: "Mot de passe actuel incorrect." }, 400);
    if (!validPass(b.password)) return json({ error: "Le nouveau mot de passe doit faire au moins 8 caractères." }, 400);
    const salt = randHex(16);
    if (sameText(await hashPass(b.password, u.salt), u.pass_hash)) return json({ error: "Choisis un mot de passe différent de l’ancien." }, 400);
    const cur = await sha256(getCookie(req, "atlas_admin") || "");
    await env.DB.batch([
      env.DB.prepare("UPDATE staff SET pass_hash = ?, salt = ?, must_change = 0 WHERE id = ?").bind(await hashPass(b.password, salt), salt, me.id),
      env.DB.prepare("DELETE FROM sessions WHERE staff_id = ? AND token != ?").bind(me.id, cur)
    ]);
    await log(env, me, me.must_change ? "Mot de passe provisoire remplacé" : "Mot de passe changé");
    return json({ ok: true });
  }
  if (p === "/api/activity" && m === "GET") {
    if (me.role !== "patron") return json({ error: "Seul le patron voit le journal." }, 403);
    const before = parseInt(url.searchParams.get("before") || "0", 10);
    const { results } = before > 0 ? await env.DB.prepare("SELECT * FROM activity WHERE id < ? ORDER BY id DESC LIMIT 100").bind(before).all() : await env.DB.prepare("SELECT * FROM activity ORDER BY id DESC LIMIT 100").all();
    return json({ activity: results });
  }
  if (p === "/api/admin/migrate-photos" && m === "POST") {
    if (me.role !== "patron") return json({ error: "Seul le patron peut faire ça." }, 403);
    if (!r2On(env)) return json({ error: "Ajoute d’abord la liaison R2 « PHOTOS » à ce Worker." }, 400);
    const r = await migrateToR2(env, 20);
    if (r.moved) await log(env, me, "Photos déplacées vers R2", r.moved + " carte(s)");
    return json({ ok: true, ...r });
  }
  if (p.startsWith("/api/staff")) {
    if (me.role !== "patron") return json({ error: "Seul le patron peut gérer l’équipe." }, 403);
    if (p === "/api/staff" && m === "GET") {
      const { results } = await env.DB.prepare("SELECT id, email, name, role, created_at, last_login FROM staff ORDER BY created_at").all();
      return json({ staff: results });
    }
    if (p === "/api/staff" && m === "POST") {
      const b = await body(req);
      const email = String(b.email || "").trim().toLowerCase();
      const name = String(b.name || "").trim().slice(0, 40);
      if (!validEmail(email)) return json({ error: "E-mail invalide." }, 400);
      if (!name) return json({ error: "Écris un nom." }, 400);
      if (!ROLES.includes(b.role) || b.role === "patron") return json({ error: "Rôle invalide." }, 400);
      if (!validPass(b.password)) return json({ error: "Le mot de passe doit faire au moins 8 caractères." }, 400);
      const salt = randHex(16);
      try {
        await env.DB.prepare("INSERT INTO staff (id, email, name, role, pass_hash, salt, created_at, must_change) VALUES (?,?,?,?,?,?,?,1)").bind(crypto.randomUUID(), email, name, b.role, await hashPass(b.password, salt), salt, (/* @__PURE__ */ new Date()).toISOString()).run();
      } catch (e) {
        return json({ error: "Cet e-mail est déjà utilisé." }, 400);
      }
      await log(env, me, "Membre ajouté", name + " · " + b.role, email);
      return json({ ok: true });
    }
    const sm = p.match(/^\/api\/staff\/([\w-]+)(\/password|\/role)?$/);
    if (sm) {
      const target = await env.DB.prepare("SELECT id, role, name FROM staff WHERE id = ?").bind(sm[1]).first();
      if (!target) return json({ error: "Membre introuvable." }, 404);
      const b = await body(req);
      if (sm[2] === "/password" && m === "POST") {
        if (!validPass(b.password)) return json({ error: "Le mot de passe doit faire au moins 8 caractères." }, 400);
        const salt = randHex(16);
        await env.DB.batch([
          env.DB.prepare("UPDATE staff SET pass_hash = ?, salt = ?, must_change = 1 WHERE id = ?").bind(await hashPass(b.password, salt), salt, target.id),
          env.DB.prepare("DELETE FROM sessions WHERE staff_id = ?").bind(target.id)
        ]);
        await log(env, me, "Mot de passe d’un membre changé", target.name + " · " + target.role);
        return json({ ok: true });
      }
      if (sm[2] === "/role" && m === "POST") {
        if (target.id === me.id) return json({ error: "Tu ne peux pas changer ton propre rôle." }, 400);
        if (!ROLES.includes(b.role) || b.role === "patron") return json({ error: "Rôle invalide." }, 400);
        await env.DB.prepare("UPDATE staff SET role = ? WHERE id = ?").bind(b.role, target.id).run();
        await log(env, me, "Rôle changé", target.name, target.role + " → " + b.role);
        return json({ ok: true });
      }
      if (!sm[2] && m === "DELETE") {
        if (target.id === me.id) return json({ error: "Tu ne peux pas supprimer ton propre compte." }, 400);
        await env.DB.batch([
          env.DB.prepare("DELETE FROM sessions WHERE staff_id = ?").bind(target.id),
          env.DB.prepare("DELETE FROM staff WHERE id = ?").bind(target.id)
        ]);
        await log(env, me, "Membre retiré", target.name + " · " + target.role);
        return json({ ok: true });
      }
    }
  }
  return json({ error: "Introuvable." }, 404);
}
var index_default = {
  async fetch(req, env) {
    if (!env.DB) return new Response("Base de données non liée : ajoute une liaison D1 nommée DB.", { status: 500 });
    await initDb(env, seedOwner);
    const url = new URL(req.url);
    if (badOrigin(req, url)) return json({ error: "Origine refusée." }, 403);
    if (url.pathname.startsWith("/api/")) return api(req, env, url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const cfg = { ts: turnstileOn(env) ? siteKey(env) : "" };
      return html(PAGE.replace("/*CFG*/{}", () => pageConfig(cfg)), { turnstile: turnstileOn(env) });
    }
    return new Response("Page introuvable", { status: 404 });
  }
};
export {
  index_default as default
};
