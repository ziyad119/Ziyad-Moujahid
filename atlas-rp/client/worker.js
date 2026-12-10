// ============================================================
//  Worker emergency-hamburg (site public) — Atlas RP (version 2.0.0)
//  FICHIER GÉNÉRÉ par « npm run build » : c'est ce fichier qu'on colle dans Cloudflare.
//  Pour modifier le code, change les fichiers dans src/ et shared/, puis relance le build.
// ============================================================

// client/src/page.html
var page_default = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#070a14">
<title>Atlas RP · Carte d'identité</title>
<style>
:root{--bg:#070a14;--card:#111830;--line:#24305a;--gold:#e9c46a;--red:#c1272d;--green:#0a8f4a;--blue:#1e5bd8;--txt:#e8ecf6;--mut:#8f9bb8;--disc:#5865f2}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,"Noto Sans Arabic",Arial,sans-serif;color:var(--txt);
background:radial-gradient(circle at 0 0,rgba(193,39,45,.25),transparent 45%),radial-gradient(circle at 100% 100%,rgba(30,91,216,.25),transparent 45%),var(--bg);min-height:100vh;-webkit-text-size-adjust:100%}
.top{height:6px;background:linear-gradient(90deg,var(--red),#d4a640,var(--green))}
.wrap{max-width:560px;margin:0 auto;padding:20px 16px 40px;padding-bottom:max(40px,env(safe-area-inset-bottom))}
.head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:6px}
.brand{display:flex;align-items:center;gap:12px}.brand b{font-size:26px;letter-spacing:3px;color:var(--gold);font-weight:900}
.langs{display:flex;gap:4px;background:#0b1124;border:1px solid var(--line);border-radius:12px;padding:3px}
.langs button{border:0;background:none;color:var(--mut);font-weight:800;font-size:13px;padding:8px 10px;border-radius:9px;cursor:pointer;min-height:36px}
.langs button.on{background:var(--blue);color:#fff}
.sub{color:var(--mut);margin:4px 0 18px;line-height:1.45}
.box{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px}
.box2{background:#0b1124;border:1px solid var(--line);border-radius:16px;padding:16px;margin-top:16px;text-align:start}
.box2 h3{margin:0 0 8px;font-size:17px}.box2 p{margin:6px 0;line-height:1.45}.box2 ol{margin:8px 0;padding-inline-start:22px;line-height:1.5}
label.f{display:block;font-weight:700;font-size:14px;margin:16px 0 6px}
input[type=text],input[type=date],select,textarea{width:100%;padding:13px 14px;border-radius:12px;border:1px solid var(--line);background:#0b1124;color:var(--txt);font-size:16px;font-family:inherit}
input:focus,select:focus,textarea:focus{outline:2px solid var(--blue);border-color:transparent}
.opt{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid var(--line);border-radius:12px;margin-top:8px;background:#0b1124;cursor:pointer;min-height:50px}
.opt input{width:22px;height:22px;accent-color:var(--blue);flex:none}
.opt.off{opacity:.45;pointer-events:none}
.hint{color:var(--mut);font-size:13px;margin-top:6px;line-height:1.45}
.pol{margin-top:20px;padding:16px;border-radius:14px;background:rgba(30,91,216,.14);border:2px solid var(--blue)}
.pol label{display:flex;gap:12px;align-items:center;font-weight:800;color:#cfe0ff;cursor:pointer}
.pol input{width:24px;height:24px;accent-color:var(--blue);flex:none}
.link{background:none;border:0;color:#7fb0ff;text-decoration:underline;font-size:15px;padding:0;margin-top:10px;cursor:pointer;font-family:inherit}
.link.danger{color:#ff9aa0}
.btn{display:block;width:100%;margin-top:18px;padding:15px;border:0;border-radius:14px;background:linear-gradient(90deg,var(--red),#d4a640);color:#fff;font-size:17px;font-weight:800;cursor:pointer;min-height:52px;font-family:inherit}
.btn.sec{background:#1b2547}.btn.disc{background:var(--disc)}.btn.green{background:var(--green)}.btn:disabled{opacity:.6}
.btn.sm{display:inline-block;width:auto;margin:0;padding:9px 14px;font-size:14px;min-height:40px}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.row2 .btn{margin-top:12px}
.err,.ok{padding:12px;border-radius:12px;margin-top:14px;display:none;line-height:1.45}
.err{background:rgba(193,39,45,.18);border:1px solid var(--red);color:#ffd2d4}
.ok{background:rgba(10,143,74,.18);border:1px solid var(--green);color:#cff5df}
.ok.show{display:block}
.hide{display:none!important}
.center{text-align:center}
.spin{width:54px;height:54px;border:5px solid var(--line);border-top-color:var(--gold);border-radius:50%;margin:18px auto;animation:s 1s linear infinite}@keyframes s{to{transform:rotate(360deg)}}
.prev{width:170px;height:170px;border-radius:20px;border:4px solid #d4a640;object-fit:cover;background:#0b1124;margin:10px auto;display:block}
canvas{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.55);margin-bottom:14px}
.badge{display:inline-block;margin-top:6px;background:var(--blue);padding:10px 18px;border-radius:30px;font-weight:800}
.modal{position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center;z-index:9}
.sheet{background:var(--card);border-radius:22px 22px 0 0;max-width:620px;width:100%;max-height:88vh;overflow:auto;padding:22px;padding-bottom:max(22px,env(safe-area-inset-bottom))}
.sheet h2{margin-top:0;color:var(--gold)}.sheet li{margin:8px 0;line-height:1.45}
.drop{display:block;border:2px dashed var(--line);border-radius:14px;padding:22px;text-align:center;cursor:pointer;margin-top:0;color:var(--mut)}
.code{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#060912;border:2px dashed var(--gold);border-radius:12px;padding:10px 12px;margin:10px 0}
.code b{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:22px;letter-spacing:2px;color:var(--gold);direction:ltr}
.cd{font-size:40px;font-weight:900;color:var(--gold);letter-spacing:2px;margin:6px 0 12px;direction:ltr}
.foot{text-align:center;margin-top:18px;color:var(--mut);font-size:13px}.foot a{color:#7fb0ff}
[dir=rtl] .opt,[dir=rtl] .pol label{text-align:right}
.ltr{direction:ltr;text-align:left}
</style></head><body><div class="top"></div><div class="wrap">
<div class="head">
  <div class="brand"><svg width="36" height="36" viewBox="0 0 200 200" aria-hidden="true"><path d="M100,8 L154,174 L12,71 L188,71 L46,174 Z" fill="none" stroke="#19a45a" stroke-width="16"/></svg><b>ATLAS RP</b></div>
  <div class="langs" role="group" aria-label="Langue"><button data-l="fr">FR</button><button data-l="ar">العربية</button><button data-l="da">Darija</button></div>
</div>
<p class="sub" data-i18n="sub"></p>

<div id="step1" class="box">
  <div id="dcLogin" class="box2 hide" style="margin-top:0;margin-bottom:6px">
    <h3 data-i18n="dcT"></h3>
    <div id="dcTodo"><p data-i18n="dcHint"></p><button class="btn disc" type="button" id="dcBtn" data-i18n="dcBtn"></button></div>
    <div id="dcDone" class="hide"><div class="ok" id="dcOk" style="display:block;margin-top:0"></div>
      <button class="link" type="button" id="dcChange" data-i18n="dcChange"></button></div>
    <div class="err" id="eDc"></div>
  </div>
  <label class="f" for="u" data-i18n="lU"></label>
  <input id="u" type="text" class="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ex : Ziyad_RP">
  <div id="dcManual"><label class="f" for="dc" data-i18n="lD"></label>
  <input id="dc" type="text" class="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ex : ziyad123"></div>
  <label class="f" data-i18n="lP"></label>
  <label class="drop"><input type="file" id="file" accept="image/*" class="hide"><span id="fileTxt"></span></label>
  <img class="prev hide" id="uimg" alt="">
  <label class="f" for="lg" data-i18n="lL"></label>
  <select id="lg"><option value="" data-i18n="choose"></option></select>
  <label class="f" for="bd" data-i18n="lB"></label>
  <input id="bd" type="date">
  <label class="f" data-i18n="lV"></label>
  <label class="opt" id="o1"><input type="checkbox" id="v1"> <span data-i18n="v1"></span></label>
  <label class="opt" id="o2"><input type="checkbox" id="v2"> <span data-i18n="v2"></span></label>
  <div class="hint" id="vh"></div>
  <div class="pol">
    <label><input type="checkbox" id="pc"> <span data-i18n="polC"></span></label>
    <button class="link" type="button" id="openPol" data-i18n="polRead"></button>
  </div>
  <div class="err" id="e1"></div>
  <button class="btn" id="next" data-i18n="next"></button>
</div>

<div id="step2" class="box center hide">
  <div id="look"><div class="spin"></div><p data-i18n="look"></p></div>
  <div id="found" class="hide">
    <p data-i18n="found"></p>
    <img class="prev" id="pimg" alt="">
    <h3 id="pname" style="margin:6px 0" class="ltr" dir="ltr"></h3>
  </div>
  <div id="upl" class="hide">
    <p id="uplMsg"></p>
    <p class="hint" data-i18n="usePosted"></p>
    <img class="prev" id="uimg2" alt="">
  </div>
  <div id="claim" class="box2 hide">
    <h3 data-i18n="cT"></h3>
    <p data-i18n="cP"></p>
    <div class="code"><b id="ccode">…</b><button class="btn sm sec" type="button" id="copyC" data-i18n="copy"></button></div>
    <ol><li data-i18n="proof1"></li><li data-i18n="proof2"></li><li data-i18n="proof3"></li></ol>
    <button class="btn green" type="button" id="cBtn" data-i18n="proofBtn"></button>
    <div class="err" id="eC"></div>
  </div>
  <div id="tsReg" style="margin-top:14px;display:flex;justify-content:center"></div>
  <button class="btn hide" id="make" data-i18n="make"></button>
  <div class="err" id="e2"></div>
  <button class="btn sec" id="back" data-i18n="back"></button>
</div>

<div id="stepW" class="box center hide">
  <div style="font-size:54px">✅</div>
  <h2 style="margin:6px 0" data-i18n="doneT"></h2>
  <p style="font-size:18px;line-height:1.5" data-i18n-html="waitP"></p>
  <div class="spin"></div>
  <p class="hint" data-i18n="making"></p>
  <div id="cd" class="cd">--:--</div>
  <p class="hint" data-i18n="keepLink"></p>
  <button class="btn sec" id="copy" data-i18n="copyLink"></button>
  <div class="err" id="eW"></div>
  <p style="margin:22px 0 0;font-weight:800" id="meanwhile" data-i18n="meanwhile"></p>
  <div id="slotW"></div>
</div>

<div id="step3" class="hide">
  <canvas id="cv" aria-label="Recto de la carte"></canvas>
  <canvas id="cvb" aria-label="Verso de la carte"></canvas>
  <div class="center"><span class="badge" data-i18n="roleBadge"></span></div>
  <div class="row2"><button class="btn" id="dl" data-i18n="dlFront"></button><button class="btn" id="dlb" data-i18n="dlBack"></button></div>
  <button class="btn sec" id="pdf" data-i18n="pdf"></button>
  <p class="hint center" id="staffHint"></p>
  <div id="slot3"></div>
  <div class="center"><button class="link danger" id="delMe" data-i18n="delMe"></button></div>
  <div class="ok" id="okDel"></div>
</div>

<!-- boîtes déplacées entre la page d'attente et la carte -->
<div id="proof" class="box2">
  <h3 data-i18n="proofT"></h3>
  <div id="proofTodo">
    <p data-i18n="proofP"></p>
    <div class="code"><b id="vcode">…</b><button class="btn sm sec" type="button" id="copyV" data-i18n="copy"></button></div>
    <ol><li data-i18n="proof1"></li><li data-i18n="proof2"></li><li data-i18n="proof3"></li></ol>
    <button class="btn green" type="button" id="proofBtn" data-i18n="proofBtn"></button>
    <div class="err" id="eP"></div>
  </div>
  <div class="ok" id="proofOk" data-i18n="proofOk"></div>
</div>
<div id="dbox" class="box2 hide">
  <h3 data-i18n="dT"></h3>
  <div id="dTodo"><p data-i18n="dP"></p><button class="btn disc" type="button" id="dBtn" data-i18n="dBtn"></button></div>
  <div class="ok" id="dOk"></div>
  <div class="err" id="eD"></div>
</div>
</div>

<div class="wrap" style="padding-top:0">
  <button class="btn sec" id="openApp" data-i18n="staffBtn"></button>
  <p class="foot"><a href="/verifier" data-i18n="verifyLink"></a></p>
</div>

<div class="modal hide" id="app"><div class="sheet">
<h2 data-i18n="appT"></h2>
<p class="hint" data-i18n="appP"></p>
<label class="f" data-i18n="post"></label>
<label class="opt"><input type="radio" name="wanted" value="staff"> <span data-i18n="rStaff"></span></label>
<label class="opt"><input type="radio" name="wanted" value="développeur"> <span data-i18n="rDev"></span></label>
<label class="f" for="au" data-i18n="lU"></label><input id="au" type="text" class="ltr" autocomplete="off" autocapitalize="off" spellcheck="false">
<label class="f" for="ad" data-i18n="aD"></label><input id="ad" type="text" class="ltr" autocomplete="off" autocapitalize="off" spellcheck="false">
<label class="f" for="ae" data-i18n="aE"></label><input id="ae" type="text" class="ltr" inputmode="email" autocomplete="email" autocapitalize="off">
<label class="f" for="aa" data-i18n="aA"></label><input id="aa" type="text" inputmode="numeric">
<label class="f" for="am" data-i18n="aM"></label><textarea id="am" rows="4"></textarea>
<label class="f" for="ax" data-i18n="aX"></label><textarea id="ax" rows="3"></textarea>
<div id="tsApp" style="margin-top:14px;display:flex;justify-content:center"></div>
<div class="err" id="eA"></div>
<div class="ok" id="oA"></div>
<button class="btn" id="sendApp" data-i18n="send"></button>
<button class="btn sec" id="closeApp" data-i18n="close"></button>
</div></div>

<div class="modal hide" id="pol"><div class="sheet">
<h2 data-i18n="polT"></h2>
<ol>
<li data-i18n-html="p1"></li>
<li data-i18n-html="p2"></li>
<li data-i18n-html="p3"></li>
<li data-i18n-html="p4"></li>
<li data-i18n-html="p5"></li>
<li data-i18n-html="p6"></li>
</ol>
<p class="hint" data-i18n="polWarn"></p>
<button class="btn" id="okPol" data-i18n="polOk"></button>
</div></div>

<script>window.ATLAS=/*CFG*/{};</script>
<!--CARD_JS-->
<script>
// ---------- textes en 3 langues (français, arabe, darija) ----------
var I18N={
fr:{sub:"Crée ta carte d'identité RP pour le serveur Emergency Hamburg 🇲🇦",lU:"Nom d'utilisateur Roblox",lD:"Nom d'utilisateur Discord",dcT:"💬 Ton compte Discord",dcHint:"Connecte-toi avec Discord : ton nom est pris directement sur ton compte, personne ne peut mettre le compte d'un autre.",dcBtn:"Se connecter avec Discord",dcOk:"✅ Connecté : {n}",dcChange:"Changer de compte Discord",eDiscLogin:"Connecte d'abord ton compte Discord (en haut).",dHasCard:"Ce compte Discord a déjà une carte. Retrouve-la avec ton lien, ou demande au staff.",dcCancel:"Connexion Discord annulée.",lP:"Ta photo de profil Roblox",
fileTxt:"📷 Poster ma photo de profil Roblox",fileOk:"✅ Photo postée (appuie pour changer)",lL:"Ta langue",choose:"Choisis…",lB:"Date de naissance",lV:"Voice chat",
v1:"J'ai le voice chat · 13 – 18 ans",v2:"J'ai le voice chat · 18 ans +",under13:"Moins de 13 ans : pas de voice chat sur Roblox.",polC:"J'ai lu toutes les politiques",polRead:"📜 Lire nos politiques",
next:"Suivant →",look:"🤖 Le bot cherche ton profil Roblox…",found:"Le bot a trouvé ton profil :",make:"Créer ma carte d'identité",creating:"Création…",
noPhoto:"Le bot n'a pas pu récupérer ta photo de profil Roblox.",foundNoPhoto:"Le bot a trouvé ton compte mais pas ta photo de profil.",notFound:"Le bot n'a pas trouvé ce nom sur Roblox (ou Roblox ne répond pas).",
usePosted:"Pas de souci : on utilise la photo que tu as postée.",back:"← Retour",doneT:"Vérifications terminées !",
waitP:"Attends <b>3 minutes</b> et tu vas recevoir ta <b>carte d'identité</b> 🪪",making:"🤖 Le bot fabrique ta carte… elle arrive dans :",
keepLink:"Tu peux fermer la page : garde ce lien pour revenir chercher ta carte.",copyLink:"🔗 Copier mon lien",copied:"✅ Lien copié",yourLink:"Ton lien :",
meanwhile:"⏳ En attendant, tu peux :",roleBadge:"🎖️ Tu as reçu le rôle « Bon citoyen »",dlFront:"⬇️ Recto",dlBack:"⬇️ Verso",pdf:"📄 PDF à imprimer (recto + verso)",
staffHint:"Montre ta carte au staff sur Discord pour recevoir ton rôle sur le serveur.",staffHintD:"Lie ton Discord ci-dessous : le bot te donne ton rôle tout seul.",
proofT:"🔐 Prouve que ce compte Roblox est à toi",proofP:"Le bot va lire ta description Roblox. Mets-y ce code :",proof1:"Ouvre Roblox → ton profil → « À propos » (description).",
proof2:"Colle le code dans ta description et enregistre.",proof3:"Reviens ici et appuie sur « Vérifier ma description ».",proofBtn:"🤖 Vérifier ma description",checking:"🤖 Le bot lit ta description…",
proofOk:"✅ Compte Roblox prouvé ! Ta carte est « vérifiée ». Tu peux enlever le code de ta description.",copy:"Copier",copiedShort:"✅ Copié",
dT:"💬 Discord",dP:"Lie ton compte Discord : le bot te donne le rôle « Bon citoyen » sur le serveur Atlas RP et t'envoie ta carte en message privé.",dBtn:"Lier mon Discord",
dOk:"✅ Discord lié : {n}",dmSent:"📩 Ta carte t'a été envoyée en message privé.",dmSoon:"📩 Le bot t'enverra ta carte en message privé dès qu'elle est prête.",
dDeja:"Ce compte Discord est déjà lié à une autre carte.",dErr:"La connexion Discord a échoué. Réessaie.",dCancel:"Connexion Discord annulée.",
cT:"Ce nom Roblox a déjà une carte",cP:"Si c'est vraiment TON compte, prouve-le : le bot supprimera l'autre carte et tu pourras créer la tienne.",
delMe:"🗑️ Supprimer ma carte",delAsk:"Pour supprimer ta carte pour toujours, écris son numéro ({n}) :",delOk:"Ta carte a été supprimée. Tu peux en créer une nouvelle.",
staffBtn:"🛠️ Devenir staff ou développeur",verifyLink:"🔎 Vérifier une carte",appT:"🛠️ Rejoindre l'équipe Atlas RP",appP:"Envoie ta demande : le patron et le staff la verront et te répondront sur Discord.",
post:"Poste souhaité",rStaff:"🛡️ Staff",rDev:"💻 Développeur",aD:"Pseudo Discord",aE:"E-mail (Gmail)",aA:"Ton âge",aM:"Pourquoi veux-tu ce poste ?",aX:"Ton expérience (RP, modération, Roblox Studio, code…)",
send:"Envoyer ma demande",close:"Fermer",appOk:"✅ Demande envoyée ! Le staff te répondra sur Discord.",polT:"📜 Nos politiques",
p1:"🗣️ Si tu croises un joueur francophone, tu lui parles en <b>français</b>, même si tu es Marocain.",p2:"🚫 <b>Aucune insulte</b>, ni à l'écrit ni en vocal, en jeu comme sur Discord.",
p3:"🆘 En cas de problème, tu <b>contactes le staff</b>.",p4:"📏 Tu respectes <b>toutes les règles</b> du serveur et du RP.",p5:"🪪 Ta carte est un <b>document de jeu</b>, sans valeur officielle.",
p6:"🔒 Pour créer ta carte, on garde ton nom Roblox, ton nom Discord, la photo que tu postes, ta langue, ta date de naissance, ton choix de voice chat et ta photo de profil Roblox. Seuls le patron, le staff et les développeurs d'Atlas RP peuvent les voir. Tu peux <b>supprimer ta carte toi-même</b> à tout moment avec ton lien.",
polWarn:"Tout manquement peut entraîner un avertissement, un mute ou un bannissement.",polOk:"J'ai lu toutes les politiques ✔",
eUser:"Écris ton nom d'utilisateur Roblox (lettres, chiffres et _ uniquement).",eDisc:"Écris ton nom d'utilisateur Discord.",ePhoto:"Poste ta photo de profil Roblox.",eLang:"Choisis ta langue.",
eBirth:"Entre ta date de naissance.",eBirthBad:"Date de naissance invalide.",eVoice:"Coche une case pour le voice chat.",eV13:"Avec ton âge, coche « 13 – 18 ans ».",eV18:"Avec ton âge, coche « 18 ans + ».",
ePol:"Coche « J'ai lu toutes les politiques ».",eNet:"Erreur réseau, réessaie.",eConn:"Connexion perdue, nouvel essai dans 10 secondes…",eNotFound:"Carte introuvable.",eRobot:"Coche la case anti-robot."},
ar:{sub:"أنشئ بطاقة تعريفك RP لسيرفر Emergency Hamburg 🇲🇦",lU:"اسم المستخدم في روبلوكس",lD:"اسم المستخدم في ديسكورد",dcT:"💬 حسابك في ديسكورد",dcHint:"سجّل الدخول بديسكورد: يؤخذ اسمك مباشرة من حسابك، ولا يمكن لأحد أن يضع حساب شخص آخر.",dcBtn:"تسجيل الدخول بديسكورد",dcOk:"✅ متصل: {n}",dcChange:"تغيير حساب ديسكورد",eDiscLogin:"سجّل الدخول بحساب ديسكورد أولاً (في الأعلى).",dHasCard:"هذا الحساب في ديسكورد لديه بطاقة بالفعل. ابحث عنها برابطك أو اسأل الطاقم.",dcCancel:"تم إلغاء الاتصال بديسكورد.",lP:"صورة ملفك الشخصي في روبلوكس",
fileTxt:"📷 أرسل صورة ملفك في روبلوكس",fileOk:"✅ تم إرسال الصورة (اضغط لتغييرها)",lL:"لغتك",choose:"اختر…",lB:"تاريخ الازدياد",lV:"الدردشة الصوتية",
v1:"عندي الدردشة الصوتية · من 13 إلى 18 سنة",v2:"عندي الدردشة الصوتية · 18 سنة فما فوق",under13:"أقل من 13 سنة: لا توجد دردشة صوتية في روبلوكس.",polC:"قرأت جميع السياسات",polRead:"📜 اقرأ سياساتنا",
next:"التالي",look:"🤖 البوت يبحث عن ملفك في روبلوكس…",found:"وجد البوت ملفك:",make:"أنشئ بطاقة تعريفي",creating:"جارٍ الإنشاء…",
noPhoto:"لم يتمكن البوت من جلب صورة ملفك من روبلوكس.",foundNoPhoto:"وجد البوت حسابك لكن لم يجد صورة ملفك.",notFound:"لم يجد البوت هذا الاسم في روبلوكس (أو روبلوكس لا يستجيب).",
usePosted:"لا مشكلة: سنستعمل الصورة التي أرسلتها.",back:"رجوع",doneT:"انتهى التحقق!",
waitP:"انتظر <b>3 دقائق</b> وستتوصل <b>ببطاقة تعريفك</b> 🪪",making:"🤖 البوت يصنع بطاقتك… ستصل بعد:",
keepLink:"يمكنك إغلاق الصفحة: احتفظ بهذا الرابط للرجوع إلى بطاقتك.",copyLink:"🔗 انسخ رابطي",copied:"✅ تم نسخ الرابط",yourLink:"رابطك:",
meanwhile:"⏳ أثناء الانتظار، يمكنك:",roleBadge:"🎖️ حصلت على رتبة «مواطن صالح»",dlFront:"⬇️ الوجه الأمامي",dlBack:"⬇️ الوجه الخلفي",pdf:"📄 ملف PDF للطباعة (الوجهان)",
staffHint:"أظهر بطاقتك للطاقم في ديسكورد لتحصل على رتبتك في السيرفر.",staffHintD:"اربط حسابك في ديسكورد أسفله: البوت يعطيك رتبتك تلقائيًا.",
proofT:"🔐 أثبت أن حساب روبلوكس هذا ملكك",proofP:"سيقرأ البوت وصف حسابك في روبلوكس. ضع فيه هذا الرمز:",proof1:"افتح روبلوكس ← ملفك ← «نبذة» (الوصف).",
proof2:"الصق الرمز في الوصف واحفظه.",proof3:"ارجع هنا واضغط «تحقق من وصفي».",proofBtn:"🤖 تحقق من وصفي",checking:"🤖 البوت يقرأ وصفك…",
proofOk:"✅ تم إثبات حسابك! بطاقتك الآن «موثقة». يمكنك حذف الرمز من وصفك.",copy:"نسخ",copiedShort:"✅ تم النسخ",
dT:"💬 ديسكورد",dP:"اربط حسابك في ديسكورد: البوت يعطيك رتبة «مواطن صالح» في سيرفر Atlas RP ويرسل لك بطاقتك في رسالة خاصة.",dBtn:"ربط حسابي في ديسكورد",
dOk:"✅ تم ربط ديسكورد: {n}",dmSent:"📩 أُرسلت بطاقتك في رسالة خاصة.",dmSoon:"📩 سيرسل لك البوت بطاقتك في رسالة خاصة عندما تكون جاهزة.",
dDeja:"حساب ديسكورد هذا مرتبط ببطاقة أخرى.",dErr:"فشل الاتصال بديسكورد. حاول مرة أخرى.",dCancel:"تم إلغاء الاتصال بديسكورد.",
cT:"هذا الاسم في روبلوكس عنده بطاقة من قبل",cP:"إذا كان هذا حسابك فعلًا، أثبت ذلك: سيحذف البوت البطاقة الأخرى ويمكنك إنشاء بطاقتك.",
delMe:"🗑️ احذف بطاقتي",delAsk:"لحذف بطاقتك نهائيًا، اكتب رقمها ({n}):",delOk:"تم حذف بطاقتك. يمكنك إنشاء بطاقة جديدة.",
staffBtn:"🛠️ كن من الطاقم أو مطورًا",verifyLink:"🔎 التحقق من بطاقة",appT:"🛠️ انضم إلى فريق Atlas RP",appP:"أرسل طلبك: سيراه المسؤول والطاقم وسيردون عليك في ديسكورد.",
post:"المنصب المطلوب",rStaff:"🛡️ طاقم",rDev:"💻 مطور",aD:"اسمك في ديسكورد",aE:"البريد الإلكتروني (Gmail)",aA:"عمرك",aM:"لماذا تريد هذا المنصب؟",aX:"خبرتك (RP، الإشراف، Roblox Studio، البرمجة…)",
send:"أرسل طلبي",close:"إغلاق",appOk:"✅ تم إرسال طلبك! سيرد عليك الطاقم في ديسكورد.",polT:"📜 سياساتنا",
p1:"🗣️ إذا صادفت لاعبًا يتكلم الفرنسية، تكلمه <b>بالفرنسية</b>، حتى لو كنت مغربيًا.",p2:"🚫 <b>ممنوع السب</b>، كتابةً أو صوتًا، في اللعبة وفي ديسكورد.",
p3:"🆘 إذا وقع مشكل، <b>اتصل بالطاقم</b>.",p4:"📏 احترم <b>جميع قوانين</b> السيرفر والـRP.",p5:"🪪 بطاقتك <b>وثيقة لعب</b> بدون قيمة رسمية.",
p6:"🔒 لإنشاء بطاقتك نحتفظ باسمك في روبلوكس واسمك في ديسكورد والصورة التي ترسلها ولغتك وتاريخ ازديادك واختيارك للدردشة الصوتية وصورة ملفك في روبلوكس. لا يراها إلا المسؤول والطاقم ومطورو Atlas RP. يمكنك <b>حذف بطاقتك بنفسك</b> في أي وقت عبر رابطك.",
polWarn:"أي مخالفة قد تؤدي إلى إنذار أو كتم أو طرد.",polOk:"قرأت جميع السياسات ✔",
eUser:"اكتب اسم المستخدم في روبلوكس (حروف وأرقام و _ فقط).",eDisc:"اكتب اسم المستخدم في ديسكورد.",ePhoto:"أرسل صورة ملفك في روبلوكس.",eLang:"اختر لغتك.",
eBirth:"أدخل تاريخ ازديادك.",eBirthBad:"تاريخ الازدياد غير صحيح.",eVoice:"اختر خانة للدردشة الصوتية.",eV13:"حسب عمرك، اختر «من 13 إلى 18 سنة».",eV18:"حسب عمرك، اختر «18 سنة فما فوق».",
ePol:"ضع علامة على «قرأت جميع السياسات».",eNet:"خطأ في الشبكة، حاول مرة أخرى.",eConn:"انقطع الاتصال، محاولة جديدة بعد 10 ثوانٍ…",eNotFound:"البطاقة غير موجودة.",eRobot:"أكمل خانة التحقق من أنك لست روبوتًا."},
da:{sub:"Sawb la carte d'identité RP dyalek l server Emergency Hamburg 🇲🇦",lU:"Smiya dyalek f Roblox (username)",lD:"Smiya dyalek f Discord (username)",dcT:"💬 L compte Discord dyalek",dcHint:"Dkhol b Discord: smiya dyalek katjib mn l compte dyalek nichan, 7ta wa7ed ma y9der ydir compte dyal chi 7ed akhor.",dcBtn:"Dkhol b Discord",dcOk:"✅ Mconnecti: {n}",dcChange:"Beddel l compte Discord",eDiscLogin:"Dkhol b Discord dyalek l-wel (l-fou9).",dHasCard:"Had l compte Discord 3ando deja carte. L9aha b l-lien dyalek, wla sowel staff.",dcCancel:"Lghiti l connexion m3a Discord.",lP:"Tswira dyal profil dyalek f Roblox",
fileTxt:"📷 Zid tswira dyal profil Roblox",fileOk:"✅ Tswira tzadt (brek bach tbeddelha)",lL:"Lougha dyalek",choose:"Khtar…",lB:"Nhar li tzaditi",lV:"Voice chat",
v1:"3endi voice chat · 13 – 18 3am",v2:"3endi voice chat · 18 3am o fo9",under13:"Ta7t 13 3am: ma kaynch voice chat f Roblox.",polC:"9rit ga3 l9awanin",polRead:"📜 9ra l9awanin dyalna",
next:"Zid →",look:"🤖 L bot kayqelleb 3la profil dyalek f Roblox…",found:"L bot l9a profil dyalek:",make:"Sawb liya la carte",creating:"Kansawbouha…",
noPhoto:"L bot ma9derch yjib tswira dyalek men Roblox.",foundNoPhoto:"L bot l9a l compte dyalek walakin ma l9ach tswira.",notFound:"L bot ma l9ach had smiya f Roblox (wla Roblox ma kayjawebch).",
usePosted:"Machi mochkil: ghadi nkhedmo b tswira li zditi.",back:"← Rje3",doneT:"Salina t-tahaqqoq!",
waitP:"Tsenna <b>3 d9ay9</b> o ghadi twslek <b>la carte d'identité</b> dyalek 🪪",making:"🤖 L bot kaysawb la carte dyalek… ghadi twsel men daba:",
keepLink:"T9der tsedd la page: khbbi had l-lien bach trje3 l la carte dyalek.",copyLink:"🔗 Copier l-lien dyali",copied:"✅ L-lien tcopia",yourLink:"L-lien dyalek:",
meanwhile:"⏳ Ma7ed katsenna, t9der:",roleBadge:"🎖️ Khditi r-role « Bon citoyen »",dlFront:"⬇️ L-wejh",dlBack:"⬇️ L-ura",pdf:"📄 PDF bach tprinti (jouj wjouh)",
staffHint:"Werri la carte dyalek l staff f Discord bach yatiwek r-role f server.",staffHintD:"Rbet Discord dyalek l-te7t: l bot ghadi yatik r-role bou7do.",
proofT:"🔐 Bayen belli had l compte Roblox dyalek",proofP:"L bot ghadi y9ra la description dyalek f Roblox. 7et fiha had l code:",proof1:"7el Roblox → profil dyalek → « About » (description).",
proof2:"Lsse9 l code f description o sauvegardi.",proof3:"Rje3 hna o brek 3la « Verifier la description ».",proofBtn:"🤖 Verifier la description",checking:"🤖 L bot kay9ra description dyalek…",
proofOk:"✅ Bayenti belli l compte dyalek! La carte welat « vérifiée ». T9der t7ayyed l code men description.",copy:"Copier",copiedShort:"✅ Tcopia",
dT:"💬 Discord",dP:"Rbet l compte Discord dyalek: l bot ghadi yatik r-role « Bon citoyen » f server Atlas RP o ysiftlek la carte f message privé.",dBtn:"Rbet Discord dyali",
dOk:"✅ Discord mrbout: {n}",dmSent:"📩 La carte tsiftat lik f message privé.",dmSoon:"📩 L bot ghadi ysiftlek la carte f privé melli tkoun wajda.",
dDeja:"Had l compte Discord deja mrbout b carte okhra.",dErr:"Ma tconnectach m3a Discord. 3awed jarreb.",dCancel:"Lghiti l connexion m3a Discord.",
cT:"Had smiya f Roblox 3endha deja carte",cP:"Ila kan had l compte dyalek bse7, bayen dak chi: l bot ghadi y7ayyed l carte lokhra o t9der tsawb dyalek.",
delMe:"🗑️ 7ayyed la carte dyali",delAsk:"Bach t7ayyed la carte dyalek nhaiyan, kteb ra9mha ({n}):",delOk:"La carte dyalek t7aydat. T9der tsawb wa7da jdida.",
staffBtn:"🛠️ Wli staff wla développeur",verifyLink:"🔎 Verifier chi carte",appT:"🛠️ Dkhol l l'équipe Atlas RP",appP:"Sifet talab dyalek: l patron o staff ghadi ychoufouh o yjawbouk f Discord.",
post:"Chno bghiti tkoun",rStaff:"🛡️ Staff",rDev:"💻 Développeur",aD:"Smiya dyalek f Discord",aE:"E-mail (Gmail)",aA:"Ch7al f 3mrek",aM:"3lach bghiti had l poste?",aX:"Tajriba dyalek (RP, modération, Roblox Studio, code…)",
send:"Sifet talab dyali",close:"Sedd",appOk:"✅ Talab dyalek tsifet! Staff ghadi yjawbek f Discord.",polT:"📜 L9awanin dyalna",
p1:"🗣️ Ila tla9iti m3a chi joueur kaytkellem fransawiya, hder m3ah <b>b fransawiya</b>, wakha tkoun Maghribi.",p2:"🚫 <b>Mamnou3 sebb</b>, la b l-ktaba la b sout, f l-la3ba o f Discord.",
p3:"🆘 Ila w9e3 chi mochkil, <b>tewasel m3a staff</b>.",p4:"📏 7terem <b>ga3 l9awanin</b> dyal server o RP.",p5:"🪪 La carte dyalek <b>wati9a dyal l-la3ba</b>, ma 3endha 7ta 9ima rasmiya.",
p6:"🔒 Bach nsawbo la carte dyalek, kankhebbiw smiya dyalek f Roblox o Discord, tswira li kat3ti, lougha dyalek, nhar li tzaditi, voice chat o tswira dyal profil Roblox. Ghir l patron, staff o les développeurs dyal Atlas RP li y9edro ychoufouha. T9der <b>t7ayyed la carte b rasek</b> f ay we9t b l-lien dyalek.",
polWarn:"Ay mokhalafa t9der tjib avertissement, mute wla ban.",polOk:"9rit ga3 l9awanin ✔",
eUser:"Kteb smiya dyalek f Roblox (7rouf, ar9am o _ ghir).",eDisc:"Kteb smiya dyalek f Discord.",ePhoto:"Zid tswira dyal profil Roblox.",eLang:"Khtar lougha dyalek.",
eBirth:"Dkhel nhar li tzaditi.",eBirthBad:"Tarikh dyal lwilada ghalet.",eVoice:"Khtar wa7da men khanat dyal voice chat.",eV13:"3la 7sab 3mrek, khtar « 13 – 18 3am ».",eV18:"3la 7sab 3mrek, khtar « 18 3am o fo9 ».",
ePol:"Cocher « 9rit ga3 l9awanin ».",eNet:"Mochkil f réseau, 3awed jarreb.",eConn:"T9te3 l internet, ghadi n3awdo jarrbo men daba 10 tawani…",eNotFound:"La carte ma kaynach.",eRobot:"Cocher l khana dyal anti-robot."}
};
var CFG=window.ATLAS||{};
var LANG='fr';try{LANG=localStorage.getItem('atlasLang')||'fr';}catch(e){}if(!I18N[LANG])LANG='fr';
function t(k,p){var s=(I18N[LANG]&&I18N[LANG][k])||I18N.fr[k]||k;if(p)for(var q in p)s=s.split('{'+q+'}').join(p[q]);return s;}

var LANGS=['Français','Darija','Arabe','Anglais','Espagnol','Allemand','Néerlandais','Autre'];
var $=function(i){return document.getElementById(i)};
LANGS.forEach(function(l){var o=document.createElement('option');o.value=l;o.textContent=l;$('lg').appendChild(o);});
var form={},card=null,upPhoto=null,upThumb=null,claimToken=null,cst={},lookupMsg='',dName=null;

function applyLang(){
  document.documentElement.lang=LANG==='fr'?'fr':(LANG==='ar'?'ar':'ar-MA');
  document.documentElement.dir=LANG==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(function(e){e.textContent=t(e.getAttribute('data-i18n'));});
  // textes avec du gras : ils viennent uniquement du dictionnaire ci-dessus (jamais d'un joueur)
  document.querySelectorAll('[data-i18n-html]').forEach(function(e){e.innerHTML=t(e.getAttribute('data-i18n-html'));});
  document.querySelectorAll('.langs button').forEach(function(b){b.classList.toggle('on',b.dataset.l===LANG);});
  $('fileTxt').textContent=upPhoto?t('fileOk'):t('fileTxt');
  $('vh').textContent=$('o1').classList.contains('off')?t('under13'):'';
  if(lookupMsg)$('uplMsg').textContent=t(lookupMsg);
  $('staffHint').textContent=CFG.discord?t('staffHintD'):t('staffHint');
  if(typeof renderDc==='function'&&$('dcLogin'))renderDc();
  renderStatus();
}
document.querySelectorAll('.langs button').forEach(function(b){b.onclick=function(){LANG=b.dataset.l;try{localStorage.setItem('atlasLang',LANG);}catch(e){}applyLang();};});

function err(id,m){var e=$(id);if(!m){e.style.display='none';return;}e.textContent=m;e.style.display='block';}
function okMsg(id,m){var e=$(id);if(!m){e.classList.remove('show');return;}e.textContent=m;e.classList.add('show');}
function show(n){['step1','step2','stepW','step3'].forEach(function(s){$(s).classList.toggle('hide',s!==n)});window.scrollTo(0,0);}
function post(path,body){return fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json();});}
function copyText(txt,btn,label){function done(){if(btn){btn.textContent=label;setTimeout(function(){applyLang();},2000);}}
  if(navigator.clipboard)navigator.clipboard.writeText(txt).then(done,function(){prompt(t('yourLink'),txt);});else prompt(t('yourLink'),txt);}

// ---------- Turnstile (anti-robots), seulement s'il est activé ----------
var TS={};
if(CFG.ts){var sc=document.createElement('script');sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';sc.async=true;document.head.appendChild(sc);}
function tsRender(id){if(!CFG.ts)return;(function go(){if(!window.turnstile){setTimeout(go,300);return;}
  if(TS[id]!==undefined){try{turnstile.reset(TS[id]);}catch(e){}return;}TS[id]=turnstile.render('#'+id,{sitekey:CFG.ts,theme:'dark'});})();}
function tsToken(id){try{return CFG.ts&&window.turnstile&&TS[id]!==undefined?turnstile.getResponse(TS[id])||'':'';}catch(e){return '';}}
function tsReset(id){try{if(CFG.ts&&window.turnstile&&TS[id]!==undefined)turnstile.reset(TS[id]);}catch(e){}}

// ---------- étape 1 : le formulaire ----------
$('v1').onchange=function(){if(this.checked)$('v2').checked=false};
$('v2').onchange=function(){if(this.checked)$('v1').checked=false};
$('bd').onchange=function(){var a=cardAge(this.value);var off=!!(this.value&&a<13);$('o1').classList.toggle('off',off);$('o2').classList.toggle('off',off);
  if(off){$('v1').checked=false;$('v2').checked=false;}$('vh').textContent=off?t('under13'):'';};
$('openPol').onclick=function(){$('pol').classList.remove('hide')};
$('okPol').onclick=function(){$('pc').checked=true;$('pol').classList.add('hide')};
$('pol').onclick=function(e){if(e.target===this)this.classList.add('hide')};
$('back').onclick=function(){show('step1')};
$('next').onclick=function(){
  err('e1');
  var u=$('u').value.trim(),lg=$('lg').value,bd=$('bd').value;
  if(!/^[A-Za-z0-9_]{3,20}$/.test(u))return err('e1',t('eUser'));
  if(CFG.discord){if(!dName){$('dcLogin').scrollIntoView({behavior:'smooth'});return err('e1',t('eDiscLogin'));}}
  else if($('dc').value.trim().length<2)return err('e1',t('eDisc'));
  if(!upPhoto)return err('e1',t('ePhoto'));
  if(!lg)return err('e1',t('eLang'));
  if(!bd)return err('e1',t('eBirth'));
  var a=cardAge(bd);if(a<5||a>100)return err('e1',t('eBirthBad'));
  var v=$('v1').checked?'13-18':($('v2').checked?'18+':'');
  if(a>=13&&!v)return err('e1',t('eVoice'));
  if(a>=13&&a<18&&v!=='13-18')return err('e1',t('eV13'));
  if(a>=18&&v!=='18+')return err('e1',t('eV18'));
  if(!$('pc').checked)return err('e1',t('ePol'));
  form={username:u,discord:CFG.discord?dName:$('dc').value.trim(),language:lg,birthDate:bd,voice:a<13?'none':v,policies:true};
  claimToken=null;lookupMsg='';
  show('step2');err('e2');$('look').classList.remove('hide');$('found').classList.add('hide');$('upl').classList.add('hide');$('claim').classList.add('hide');$('make').classList.add('hide');
  tsRender('tsReg');
  fetch('/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u})})
   .then(function(r){return r.json()}).then(function(j){
     $('look').classList.add('hide');$('make').classList.remove('hide');
     if(j.found&&j.photo){$('pimg').src=j.photo;$('pname').textContent=j.displayName+' (@'+j.name+')';$('found').classList.remove('hide');}
     else{$('uimg2').src=upPhoto;lookupMsg=j.found?'foundNoPhoto':'notFound';$('uplMsg').textContent=t(lookupMsg);$('upl').classList.remove('hide');}
   }).catch(function(){$('look').classList.add('hide');$('make').classList.remove('hide');$('uimg2').src=upPhoto;lookupMsg='noPhoto';$('uplMsg').textContent=t(lookupMsg);$('upl').classList.remove('hide');});
};
// Photo : recadrée en 420×420 (carte) + 150×150 (miniature pour l'équipe), en JPEG, dans le navigateur
$('file').onchange=function(){
  var f=this.files[0];if(!f)return;var rd=new FileReader();
  rd.onload=function(){var im=new Image();im.onload=function(){
    function crop(S,q){var c=document.createElement('canvas');c.width=S;c.height=S;var x=c.getContext('2d');var s=Math.max(S/im.width,S/im.height);
      x.drawImage(im,(S-im.width*s)/2,(S-im.height*s)/2,im.width*s,im.height*s);return c.toDataURL('image/jpeg',q);}
    upPhoto=crop(420,.85);upThumb=crop(150,.8);$('uimg').src=upPhoto;$('uimg').classList.remove('hide');$('fileTxt').textContent=t('fileOk');};im.src=rd.result;};
  rd.readAsDataURL(f);
};

// ---------- étape 2 : création de la carte ----------
function make(){
  var btn=$('make');err('e2');
  if(CFG.ts&&!tsToken('tsReg'))return err('e2',t('eRobot'));
  btn.disabled=true;btn.textContent=t('creating');
  var body=Object.assign({},form);body.photo=upPhoto;body.thumb=upThumb;body.turnstile=tsToken('tsReg');if(claimToken)body.claim=claimToken;
  post('/api/register',body).then(function(j){
     btn.disabled=false;btn.textContent=t('make');tsReset('tsReg');
     if(j.error){err('e2',j.error);if(j.claimable)startClaim();if(j.discordNeeded){dName=null;renderDc();}return;}
     try{sessionStorage.removeItem('atlasForm');}catch(e){}
     cst={verify_code:j.verifyCode,roblox_verified:j.robloxVerified?1:0,discord_linked:!!j.discordName,discord_name:j.discordName};
     wait(j.code,j.remaining);
   }).catch(function(){btn.disabled=false;btn.textContent=t('make');tsReset('tsReg');err('e2',t('eNet'));});
}
$('make').onclick=make;

// « Ce nom a déjà une carte mais c'est MON compte » : on prouve avec la description Roblox
function startClaim(){
  $('claim').classList.remove('hide');$('ccode').textContent='…';err('eC');
  post('/api/claim/start',{username:form.username}).then(function(j){
    if(j.error){err('eC',j.error);return;}claimToken=j.claim;$('ccode').textContent=j.code;
  }).catch(function(){err('eC',t('eNet'));});
}
$('copyC').onclick=function(){copyText($('ccode').textContent,this,t('copiedShort'));};
$('cBtn').onclick=function(){
  if(!claimToken)return;var b=this;b.disabled=true;b.textContent=t('checking');err('eC');
  post('/api/claim/check',{claim:claimToken}).then(function(j){b.disabled=false;b.textContent=t('proofBtn');
    if(!j.ok){err('eC',j.error||t('eNet'));return;}$('claim').classList.add('hide');err('e2');make();
  }).catch(function(){b.disabled=false;b.textContent=t('proofBtn');err('eC',t('eNet'));});
};

// ---------- attente de 3 minutes ----------
var timer=null,poll=null,code=null;
function mmss(ms){var tt=Math.max(0,Math.ceil(ms/1000));var m=Math.floor(tt/60),s=tt%60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;}
function wait(c,remaining){
  code=c;try{localStorage.setItem('atlasCard',c);}catch(e){}
  history.replaceState(null,'','?carte='+c);show('stepW');err('eW');
  $('slotW').appendChild($('proof'));$('slotW').appendChild($('dbox'));renderStatus();
  var end=Date.now()+remaining;clearInterval(timer);clearTimeout(poll);
  timer=setInterval(function(){var r=end-Date.now();$('cd').textContent=mmss(r);if(r<=0){clearInterval(timer);fetchCard();}},500);
  $('cd').textContent=mmss(remaining);
}
function fetchCard(){
  fetch('/api/card?code='+code).then(function(r){return r.json()}).then(function(j){
    if(j.card){card=j.card;cst=j.card;showCard();return;}
    if(j.pending){cst=j;wait(code,j.remaining);return;}
    try{localStorage.removeItem('atlasCard');}catch(e){}
    history.replaceState(null,'','/');show('step1');err('e1',j.error||t('eNotFound'));
  }).catch(function(){poll=setTimeout(fetchCard,10000);err('eW',t('eConn'));});
}
$('copy').onclick=function(){copyText(location.origin+'/?carte='+code,this,t('copied'));};

// ---------- la carte ----------
function verifyUrl(){return location.origin+'/verifier/'+(card&&card.card_no);}
function showCard(){
  show('step3');$('slot3').appendChild($('proof'));$('slot3').appendChild($('dbox'));renderStatus();
  drawCardBack($('cvb'),card,verifyUrl());
  drawCard($('cv'),card).then(function(){
    // Discord lié et carte pas encore envoyée : on envoie l'image au bot pour le message privé
    if(card.discord_linked&&!card.dm_sent){try{post('/api/card/png',{code:code,png:$('cv').toDataURL('image/png')}).then(function(j){if(j.dm){card.dm_sent=true;cst.dm_sent=true;renderStatus();}}).catch(function(){});}catch(e){}}
  });
}
$('dl').onclick=function(){downloadCard($('cv'),card&&card.roblox_username,'recto')};
$('dlb').onclick=function(){downloadCard($('cvb'),card&&card.roblox_username,'verso')};
$('pdf').onclick=function(){exportPdf($('cv'),$('cvb'),card)};
$('delMe').onclick=function(){if(!card)return;var v=prompt(t('delAsk',{n:card.card_no}));if(v===null)return;
  post('/api/card/delete',{code:code,confirm:v}).then(function(j){if(j.error)return alert(j.error);
    try{localStorage.removeItem('atlasCard');}catch(e){}history.replaceState(null,'','/');card=null;code=null;
    show('step1');err('e1');okMsg('okDel');var o=$('okDel');$('step1').appendChild(o);okMsg('okDel',t('delOk'));}).catch(function(){alert(t('eNet'));});};

// ---------- boîtes « prouver mon compte Roblox » et « Discord » ----------
function renderStatus(){
  var proven=!!cst.roblox_verified,active=!!code;
  $('proofTodo').classList.toggle('hide',proven||!cst.verify_code);
  okMsg('proofOk',proven?t('proofOk'):'');
  $('proof').classList.toggle('hide',!active||(!proven&&!cst.verify_code));
  $('vcode').textContent=cst.verify_code||'…';
  $('dbox').classList.toggle('hide',!active||!CFG.discord);
  $('dTodo').classList.toggle('hide',!!cst.discord_linked);
  okMsg('dOk',cst.discord_linked?t('dOk',{n:cst.discord_name||'✔'})+' '+(cst.dm_sent?t('dmSent'):t('dmSoon')):'');
  $('meanwhile').classList.toggle('hide',$('proof').classList.contains('hide')&&$('dbox').classList.contains('hide'));
}
$('copyV').onclick=function(){copyText($('vcode').textContent,this,t('copiedShort'));};
$('proofBtn').onclick=function(){
  var b=this;b.disabled=true;b.textContent=t('checking');err('eP');
  post('/api/verify-roblox',{code:code}).then(function(j){b.disabled=false;b.textContent=t('proofBtn');
    if(!j.verified){err('eP',j.error||t('eNet'));return;}
    cst.roblox_verified=1;if(card){card.roblox_verified=1;drawCard($('cv'),card);drawCardBack($('cvb'),card,verifyUrl());}renderStatus();
  }).catch(function(){b.disabled=false;b.textContent=t('proofBtn');err('eP',t('eNet'));});
};
$('dBtn').onclick=function(){
  var b=this;b.disabled=true;err('eD');
  post('/api/discord/start',{code:code}).then(function(j){b.disabled=false;if(j.error)return err('eD',j.error);location.href=j.url;})
   .catch(function(){b.disabled=false;err('eD',t('eNet'));});
};

// ---------- connexion Discord avant la carte ----------
function renderDc(){
  $('dcLogin').classList.toggle('hide',!CFG.discord);$('dcManual').classList.toggle('hide',!!CFG.discord);
  $('dcTodo').classList.toggle('hide',!!dName);$('dcDone').classList.toggle('hide',!dName);
  $('dcOk').textContent=dName?t('dcOk',{n:dName}):'';
}
// Le formulaire est gardé pendant l'aller-retour sur Discord
function saveForm(){try{sessionStorage.setItem('atlasForm',JSON.stringify({u:$('u').value,lg:$('lg').value,bd:$('bd').value,
  v1:$('v1').checked,v2:$('v2').checked,pc:$('pc').checked,p:upPhoto,th:upThumb}));}catch(e){}}
function restoreForm(){try{var f=JSON.parse(sessionStorage.getItem('atlasForm')||'null');if(!f)return;
  $('u').value=f.u||'';$('lg').value=f.lg||'';$('bd').value=f.bd||'';if(f.bd)$('bd').onchange.call($('bd'));
  $('v1').checked=!!f.v1;$('v2').checked=!!f.v2;$('pc').checked=!!f.pc;
  if(f.p){upPhoto=f.p;upThumb=f.th||null;$('uimg').src=upPhoto;$('uimg').classList.remove('hide');$('fileTxt').textContent=t('fileOk');}}catch(e){}}
$('dcBtn').onclick=function(){
  var b=this;b.disabled=true;err('eDc');saveForm();
  post('/api/discord/start',{pre:true}).then(function(j){b.disabled=false;if(j.error)return err('eDc',j.error);location.href=j.url;})
   .catch(function(){b.disabled=false;err('eDc',t('eNet'));});
};
$('dcChange').onclick=function(){post('/api/discord/forget',{}).then(function(){dName=null;renderDc();$('dcBtn').click();}).catch(function(){});};
if(CFG.discord){renderDc();restoreForm();
  fetch('/api/discord/me').then(function(r){return r.json();}).then(function(j){dName=j.name||null;renderDc();}).catch(function(){});}

// ---------- retour sur la page avec le lien secret ----------
(function(){var q=new URLSearchParams(location.search);var c=q.get('carte');if(!c){try{c=localStorage.getItem('atlasCard');}catch(e){}}
  var d=q.get('discord');
  if(c&&/^[a-f0-9]{48}$/.test(c)){code=c;fetchCard();
    if(d){history.replaceState(null,'','?carte='+c);
      var m={deja:'dDeja',erreur:'dErr',annule:'dCancel'}[d];if(m)setTimeout(function(){err('eD',t(m));},300);}}
  else if(d){history.replaceState(null,'','/');
    var m2={erreur:'dErr',annule:'dcCancel',acarte:'dHasCard'}[d];if(m2)err('eDc',t(m2));}})();

// ---------- candidature staff / développeur ----------
$('openApp').onclick=function(){$('app').classList.remove('hide');tsRender('tsApp');};
$('closeApp').onclick=function(){$('app').classList.add('hide')};
$('app').onclick=function(e){if(e.target===this)this.classList.add('hide')};
$('sendApp').onclick=function(){
  err('eA');okMsg('oA');var w=document.querySelector('input[name=wanted]:checked');
  if(CFG.ts&&!tsToken('tsApp'))return err('eA',t('eRobot'));
  var b={wanted:w?w.value:'',username:$('au').value.trim(),discord:$('ad').value.trim(),email:$('ae').value.trim(),age:$('aa').value.trim(),motivation:$('am').value.trim(),experience:$('ax').value.trim(),turnstile:tsToken('tsApp')};
  var btn=this;btn.disabled=true;
  post('/api/apply',b).then(function(j){
    btn.disabled=false;tsReset('tsApp');if(j.error)return err('eA',j.error);
    okMsg('oA',t('appOk'));
    ['au','ad','ae','aa','am','ax'].forEach(function(i){$(i).value=''});
  }).catch(function(){btn.disabled=false;tsReset('tsApp');err('eA',t('eNet'));});
};
applyLang();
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
async function cleanup(env) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM hits WHERE ts < ?").bind(now - 864e5),
    env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(now),
    env.DB.prepare("DELETE FROM resets WHERE expires < ?").bind(now),
    env.DB.prepare("DELETE FROM claims WHERE expires < ?").bind(now),
    env.DB.prepare("DELETE FROM oauth_states WHERE expires < ?").bind(now),
    env.DB.prepare("DELETE FROM discord_links WHERE expires < ?").bind(now),
    env.DB.prepare("DELETE FROM activity WHERE ts < ?").bind(new Date(now - 365 * 864e5).toISOString())
  ]);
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
function html(body, { turnstile = false, status = 200 } = {}) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": csp(turnstile), "Cache-Control": "no-store", ...SEC_HEADERS }
  });
}
function redirect(location, headers = {}) {
  return new Response(null, { status: 302, headers: { Location: location, "Cache-Control": "no-store", ...SEC_HEADERS, ...headers } });
}
var hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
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
function ageFrom(b) {
  const [y, m, d] = b.split("-").map(Number);
  const n = /* @__PURE__ */ new Date();
  let a = n.getUTCFullYear() - y;
  const dm = n.getUTCMonth() + 1 - m;
  if (dm < 0 || dm === 0 && n.getUTCDate() < d) a--;
  return a;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
async function getSetting(env, k) {
  try {
    const r = await env.DB.prepare("SELECT v FROM settings WHERE k = ?").bind(k).first();
    return r ? r.v : null;
  } catch (e) {
    return null;
  }
}
async function setSetting(env, k, v) {
  await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES (?, ?)").bind(k, String(v)).run();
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

// shared/roblox.js
async function headshot(id, size) {
  try {
    const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=${size}&format=Png&isCircular=false`);
    const tj = await t.json();
    const it = tj.data && tj.data[0];
    if (it && it.state === "Completed" && it.imageUrl && /^https:\/\/[a-z0-9.-]+\.rbxcdn\.com\//.test(it.imageUrl)) {
      const im = await fetch(it.imageUrl);
      if (im.ok) {
        const buf = await im.arrayBuffer();
        if (buf.byteLength > 0 && buf.byteLength < 6e5) return "data:image/png;base64," + toB64(buf);
      }
    }
  } catch (e) {
  }
  return null;
}
async function robloxLookup(username, { thumb = false } = {}) {
  try {
    const r = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: true })
    });
    if (!r.ok) return { found: false, error: true };
    const j = await r.json();
    const u = j.data && j.data[0];
    if (!u) return { found: false };
    const photo = await headshot(u.id, "420x420");
    const res = { found: true, id: String(u.id), name: u.name, displayName: u.displayName, photo };
    if (thumb && photo) res.thumb = await headshot(u.id, "150x150");
    return res;
  } catch (e) {
    return { found: false, error: true };
  }
}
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
function makeVerifyCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const r = crypto.getRandomValues(new Uint8Array(4));
  return "ATLAS-" + [...r].map((x) => L[x % L.length]).join("");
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
function validImageDataUrl(s, maxLen) {
  return typeof s === "string" && s.length < maxLen && DATA_URL.test(s) ? s : null;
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
function isPng(bytes) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  return bytes && bytes.length > 8 && sig.every((b, i) => bytes[i] === b);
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
function oauthOn(env) {
  return !!(env.DISCORD_CLIENT_SECRET && ID.test(String(env.DISCORD_CLIENT_ID || "")));
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function bot(env, method, path, body, reason) {
  for (let tries = 0; tries < 2; tries++) {
    const headers = { Authorization: "Bot " + env.DISCORD_BOT_TOKEN, "User-Agent": "DiscordBot (atlas-rp, 2.0)" };
    if (reason) headers["X-Audit-Log-Reason"] = encodeURIComponent(reason);
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== void 0) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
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
function plain(s, max = 64) {
  return String(s == null ? "" : s).replace(/([\\*_~`|>])/g, "\\$1").replace(/\s+/g, " ").slice(0, max);
}
function authorizeUrl(env, redirectUri, state) {
  const p = new URLSearchParams({
    response_type: "code",
    client_id: String(env.DISCORD_CLIENT_ID),
    scope: discordBotOn(env) ? "identify guilds.join" : "identify",
    state,
    redirect_uri: redirectUri,
    prompt: "consent"
  });
  return "https://discord.com/oauth2/authorize?" + p.toString();
}
async function exchangeCode(env, code, redirectUri) {
  try {
    const r = await fetch(API + "/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: "Basic " + btoa(env.DISCORD_CLIENT_ID + ":" + env.DISCORD_CLIENT_SECRET)
      },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }).toString()
    });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.access_token === "string" ? j.access_token : null;
  } catch (e) {
    return null;
  }
}
async function oauthUser(accessToken) {
  try {
    const r = await fetch(API + "/users/@me", { headers: { Authorization: "Bearer " + accessToken } });
    if (!r.ok) return null;
    const u = await r.json();
    if (!ID.test(String(u.id || ""))) return null;
    const name = u.discriminator && u.discriminator !== "0" ? `${u.username}#${u.discriminator}` : u.username;
    return { id: String(u.id), name: String(name || "").slice(0, 40) };
  } catch (e) {
    return null;
  }
}
async function joinGuild(env, userId, accessToken) {
  if (!discordBotOn(env)) return false;
  const r = await bot(env, "PUT", `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}`, { access_token: accessToken }, "Carte d’identité Atlas RP");
  return r.ok;
}
async function addRole(env, userId) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_ROLE_ID || ""))) return false;
  const r = await bot(env, "PUT", `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_ROLE_ID}`, void 0, "Carte d’identité Atlas RP : Bon citoyen");
  return r.ok;
}
async function removeRole(env, userId) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_ROLE_ID || "")) || !ID.test(String(userId || ""))) return false;
  const r = await bot(env, "DELETE", `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_ROLE_ID}`, void 0, "Carte d’identité Atlas RP supprimée");
  return r.ok;
}
async function sendDm(env, userId, payload, png) {
  const ch = await bot(env, "POST", "/users/@me/channels", { recipient_id: userId });
  if (!ch.ok) return false;
  const { id } = await ch.json();
  let body = payload;
  if (png) {
    body = new FormData();
    body.append("payload_json", JSON.stringify({ ...payload, attachments: [{ id: 0, filename: "carte-atlas-rp.png" }] }));
    body.append("files[0]", new Blob([png], { type: "image/png" }), "carte-atlas-rp.png");
  }
  const r = await bot(env, "POST", `/channels/${id}/messages`, body);
  return r.ok;
}
async function postMessage(env, channelId, payload) {
  if (!ID.test(String(channelId || ""))) return false;
  const r = await bot(env, "POST", `/channels/${channelId}/messages`, payload);
  return r.ok;
}
async function guildInfo(env) {
  try {
    const g2 = JSON.parse(await getSetting(env, "guild_info") || "null");
    if (g2 && Date.now() - g2.ts < 36e5) return g2;
  } catch (e) {
  }
  const fallback = { name: "Atlas RP", icon: null, count: null, ts: Date.now() };
  const r = await bot(env, "GET", `/guilds/${env.DISCORD_GUILD_ID}?with_counts=true`);
  if (!r.ok) return fallback;
  const j = await r.json();
  const g = {
    name: String(j.name || "Atlas RP"),
    icon: j.icon ? `https://cdn.discordapp.com/icons/${env.DISCORD_GUILD_ID}/${j.icon}.${String(j.icon).startsWith("a_") ? "gif" : "png"}?size=256` : null,
    count: j.approximate_member_count || null,
    ts: Date.now()
  };
  await setSetting(env, "guild_info", JSON.stringify(g));
  return g;
}
function cardMessage(card, origin, g, withImage) {
  const fields = [
    { name: "N° de carte", value: plain(card.card_no, 20), inline: true },
    { name: "Nom Roblox", value: plain(card.roblox_username, 40), inline: true },
    { name: "Statut", value: "★ Bon citoyen · مواطن صالح", inline: false },
    {
      name: "Compte Roblox",
      value: card.roblox_verified ? "✅ Prouvé (code dans la description)" : "⏳ Pas encore prouvé : ouvre ta carte et suis les étapes « Prouver mon compte Roblox ».",
      inline: false
    }
  ];
  if (origin) fields.push({ name: "Vérifier la carte", value: `${origin}/verifier/${card.card_no}`, inline: false });
  const embed = {
    title: "🪪 Ta carte d’identité Atlas RP",
    description: "Tu as reçu le rôle **Bon citoyen** sur le serveur. Garde bien ta carte !",
    color: 692042,
    fields,
    footer: { text: "Atlas RP · Emergency Hamburg · document de jeu sans valeur officielle" }
  };
  if (origin && card.access) embed.url = `${origin}/?carte=${card.access}`;
  if (g && g.icon) {
    embed.thumbnail = { url: g.icon };
    embed.footer.icon_url = g.icon;
  }
  if (withImage) embed.image = { url: "attachment://carte-atlas-rp.png" };
  return { content: "Ta carte d’identité **Atlas RP** est prête ! 🇲🇦", embeds: [embed], allowed_mentions: { parse: [] } };
}
async function deliverCard(env, card, origin, png) {
  const out = { role: !!card.role_given, dm: !!card.dm_sent };
  if (!discordBotOn(env) || !card.discord_id) return out;
  if (!out.role) out.role = ID.test(String(env.DISCORD_ROLE_ID || "")) ? await addRole(env, card.discord_id) : true;
  if (!out.dm) {
    const g = await guildInfo(env);
    out.dm = await sendDm(env, card.discord_id, cardMessage(card, origin, g, !!png), png);
  }
  await env.DB.prepare("UPDATE cards SET role_given = ?, dm_sent = ?, deliver_tries = IFNULL(deliver_tries, 0) + 1 WHERE id = ?").bind(out.role ? 1 : 0, out.dm ? 1 : 0, card.id).run();
  return out;
}
async function processDeliveries(env, origin) {
  if (!discordBotOn(env)) return 0;
  const { results } = await env.DB.prepare(
    `SELECT id, card_no, roblox_username, access, discord_id, role_given, dm_sent, roblox_verified, verified FROM cards
     WHERE discord_id IS NOT NULL AND ready_at <= ? AND (role_given = 0 OR dm_sent = 0) AND IFNULL(deliver_tries, 0) < 5
     ORDER BY ready_at LIMIT 5`
  ).bind(Date.now() - 9e4).all();
  for (const c of results) {
    let png = null;
    if (!c.dm_sent && r2On(env)) {
      try {
        const o = await env.PHOTOS.get(`cards/${c.id}/card.png`);
        if (o) png = new Uint8Array(await o.arrayBuffer());
      } catch (e) {
      }
    }
    await deliverCard(env, c, origin, png);
  }
  return results.length;
}
function avatarUrl(u) {
  if (u.avatar) return `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=256`;
  let n = 0;
  try {
    n = Number((BigInt(u.id) >> 22n) % 6n);
  } catch (e) {
  }
  return `https://cdn.discordapp.com/embed/avatars/${n}.png`;
}
function welcomeMessage(member, origin, g) {
  const u = member.user;
  const embed = {
    author: { name: g.name || "Atlas RP", icon_url: g.icon || void 0 },
    title: "Bienvenue sur Atlas RP ! 🇲🇦",
    description: `Salut <@${u.id}> ! Bienvenue dans la ville.

` + (origin ? `🪪 Crée ta **carte d’identité RP** ici : ${origin}
` : "") + "📜 Lis bien les règles et respecte tout le monde.",
    color: 692042,
    thumbnail: { url: avatarUrl(u) },
    footer: { text: g.count ? `Nous sommes ${g.count} membres` : "Atlas RP · Emergency Hamburg", icon_url: g.icon || void 0 }
  };
  return { content: `<@${u.id}>`, embeds: [embed], allowed_mentions: { users: [u.id] } };
}
function leaveMessage(name, g) {
  return {
    embeds: [{
      author: { name: g.name || "Atlas RP", icon_url: g.icon || void 0 },
      title: "Au revoir 👋",
      description: `**${plain(name, 40)}** a quitté Atlas RP. Bonne route !`,
      color: 12658477,
      thumbnail: g.icon ? { url: g.icon } : void 0
    }],
    allowed_mentions: { parse: [] }
  };
}
async function syncMembers(env, origin) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_WELCOME_CHANNEL_ID || ""))) return null;
  const all = [];
  let after = "0";
  for (let page2 = 0; ; page2++) {
    if (page2 >= 10) return null;
    const r = await bot(env, "GET", `/guilds/${env.DISCORD_GUILD_ID}/members?limit=1000&after=${after}`);
    if (!r.ok) return null;
    const list = await r.json();
    if (!Array.isArray(list)) return null;
    all.push(...list);
    if (list.length < 1e3) break;
    after = list[list.length - 1].user.id;
  }
  const now = /* @__PURE__ */ new Map();
  for (const m of all) {
    if (m && m.user && !m.user.bot) now.set(m.user.id, m);
  }
  const { results } = await env.DB.prepare("SELECT id, name FROM discord_members").all();
  const known = new Map(results.map((r) => [r.id, r.name]));
  const firstRun = !await getSetting(env, "members_init");
  const joins = [...now.keys()].filter((id) => !known.has(id));
  const leaves = [...known.keys()].filter((id) => !now.has(id));
  const nameOf = (m) => String(m.nick || m.user.global_name || m.user.username || "").slice(0, 40);
  const stmts = [
    ...joins.map((id) => env.DB.prepare("INSERT OR REPLACE INTO discord_members (id, name) VALUES (?, ?)").bind(id, nameOf(now.get(id)))),
    ...leaves.map((id) => env.DB.prepare("DELETE FROM discord_members WHERE id = ?").bind(id))
  ];
  for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
  if (firstRun) {
    await setSetting(env, "members_init", "1");
    return { joins: 0, leaves: 0, first: true };
  }
  const g = await guildInfo(env);
  const leaveCh = env.DISCORD_LEAVE_CHANNEL_ID || env.DISCORD_WELCOME_CHANNEL_ID;
  for (const id of joins.slice(0, 8)) await postMessage(env, env.DISCORD_WELCOME_CHANNEL_ID, welcomeMessage(now.get(id), origin, g));
  for (const id of leaves.slice(0, 8)) await postMessage(env, leaveCh, leaveMessage(known.get(id), g));
  return { joins: joins.length, leaves: leaves.length, first: false };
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

// client/src/verify.js
function verifyPage(state, no) {
  const n = escapeHtml(no || "");
  const blocks = {
    valid: `<div class="res ok"><div class="ic">✅</div><h1>Carte valide</h1><p class="ar">بطاقة صالحة</p>
      <p>La carte <b>${n}</b> a bien été délivrée par Atlas RP.</p></div>`,
    invalid: `<div class="res ko"><div class="ic">❌</div><h1>Carte invalide</h1><p class="ar">بطاقة غير صالحة</p>
      <p>Aucune carte Atlas RP valide ne porte le numéro <b>${n || "—"}</b>.</p></div>`,
    limit: `<div class="res ko"><div class="ic">⏳</div><h1>Trop de vérifications</h1><p>Réessaie dans quelques minutes.</p></div>`,
    form: `<div class="res"><div class="ic">🔎</div><h1>Vérifier une carte</h1><p class="ar">التحقق من بطاقة</p>
      <p>Scanne le QR code au dos de la carte, ou écris son numéro.</p></div>`
  };
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Atlas RP · Vérifier une carte</title><style>
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#070a14;color:#e8ecf6;min-height:100vh}
.top{height:6px;background:linear-gradient(90deg,#c1272d,#d4a640,#0a8f4a)}.wrap{max-width:480px;margin:0 auto;padding:28px 18px}
.brand{font-size:24px;letter-spacing:3px;color:#e9c46a;font-weight:900;margin-bottom:18px}
.res{background:#111830;border:1px solid #24305a;border-radius:18px;padding:26px;text-align:center}
.res.ok{border:2px solid #0a8f4a;background:rgba(10,143,74,.12)}.res.ko{border:2px solid #c1272d;background:rgba(193,39,45,.12)}
.ic{font-size:64px}h1{margin:8px 0 2px}.ar{font-size:20px;margin:0 0 10px;color:#cfd7ea}
form{display:flex;gap:8px;margin-top:18px}input{flex:1;padding:13px;border-radius:12px;border:1px solid #24305a;background:#0b1124;color:#e8ecf6;font-size:16px;text-transform:uppercase}
button{padding:13px 16px;border:0;border-radius:12px;background:#1e5bd8;color:#fff;font-weight:800;font-size:15px}
.mut{color:#8f9bb8;font-size:13px;margin-top:18px;line-height:1.5}a{color:#7fb0ff}
</style></head><body><div class="top"></div><div class="wrap"><div class="brand">★ ATLAS RP</div>
${blocks[state] || blocks.form}
<form method="get" action="/verifier"><input name="n" placeholder="Ex : MR044260" maxlength="8" autocomplete="off" aria-label="Numéro de carte"><button>Vérifier</button></form>
<p class="mut">Cette page ne montre aucune information personnelle. Document de jeu, sans valeur officielle.<br><a href="/">Créer ma carte d'identité RP</a></p>
</div></body></html>`;
}

// client/src/index.js
var LANGUES = ["Français", "Darija", "Arabe", "Anglais", "Espagnol", "Allemand", "Néerlandais", "Autre"];
var USER_RE = /^[A-Za-z0-9_]{3,20}$/;
var CODE_RE = /^[a-f0-9]{48}$/;
var WAIT_MS = 3 * 60 * 1e3;
var PAGE = page_default.replace("<!--CARD_JS-->", () => "<script>" + virtual_card_js_default + "</script>");
function page(env) {
  const cfg = { ts: turnstileOn(env) ? siteKey(env) : "", discord: oauthOn(env) };
  return html(PAGE.replace("/*CFG*/{}", () => pageConfig(cfg)), { turnstile: turnstileOn(env) });
}
function cardNo() {
  const LET = "ABCDEFGHJKLMNPRSTUVWXYZ";
  const r = crypto.getRandomValues(new Uint32Array(3));
  return LET[r[0] % LET.length] + LET[r[1] % LET.length] + String(r[2] % 1e6).padStart(6, "0");
}
var originSaved = false;
async function rememberOrigin(env, url) {
  if (originSaved || env.PUBLIC_URL) return;
  try {
    await setSetting(env, "origin", url.origin);
    originSaved = true;
  } catch (e) {
  }
}
async function cardByCode(env, code, cols) {
  if (!CODE_RE.test(String(code || ""))) return null;
  return env.DB.prepare(`SELECT ${cols} FROM cards WHERE access = ?`).bind(code).first();
}
async function validClaim(env, token, key) {
  if (!/^[a-f0-9]{48}$/.test(String(token || ""))) return null;
  const c = await env.DB.prepare("SELECT * FROM claims WHERE token = ? AND expires > ? AND done = 1").bind(await sha256(token), Date.now()).first();
  return c && c.roblox_key === key ? c : null;
}
async function register(req, env, url) {
  if (await limited(env, req, "register", 6, 36e5)) return json({ error: "Trop de demandes. Réessaie dans une heure." }, 429);
  const b = await readJson(req, 15e5);
  if (!b) return json({ error: "Données invalides." }, 400);
  const username = String(b.username || "").trim();
  let discord = String(b.discord || "").trim().slice(0, 40);
  const language = String(b.language || "");
  const birth = String(b.birthDate || "");
  let voice = String(b.voice || "");
  if (!USER_RE.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  if (!LANGUES.includes(language)) return json({ error: "Choisis ta langue." }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || isNaN(Date.parse(birth))) return json({ error: "Date de naissance invalide." }, 400);
  const age = ageFrom(birth);
  if (age < 5 || age > 100) return json({ error: "Date de naissance invalide." }, 400);
  if (age < 13) voice = "none";
  else if (age < 18 && voice !== "13-18") return json({ error: "Avec ton âge, coche « Voice chat 13 – 18 ans »." }, 400);
  else if (age >= 18 && voice !== "18+") return json({ error: "Avec ton âge, coche « Voice chat 18 ans + »." }, 400);
  if (b.policies !== true) return json({ error: "Tu dois accepter nos politiques." }, 400);
  let link = null;
  if (oauthOn(env)) {
    link = await discordLink(env, req);
    if (!link) return json({ error: "Connecte ton compte Discord.", discordNeeded: true }, 400);
    discord = link.discord_name.slice(0, 40);
    const used = await env.DB.prepare("SELECT id FROM cards WHERE discord_id = ?").bind(link.discord_id).first();
    if (used) return json({ error: "Ce compte Discord a déjà une carte. Retrouve-la avec ton lien, ou demande au staff." }, 409);
  } else if (discord.length < 2) return json({ error: "Écris ton nom d'utilisateur Discord." }, 400);
  const upload = validImageDataUrl(b.photo, 7e5);
  if (!upload) return json({ error: "Poste ta photo de profil Roblox." }, 400);
  const upThumb = validImageDataUrl(b.thumb, 8e4);
  if (!await turnstileOk(env, req, b.turnstile)) return json({ error: "Vérification anti-robot ratée. Réessaie.", turnstile: true }, 403);
  const info = await robloxLookup(username, { thumb: true });
  const key = username.toLowerCase();
  const rid = info.found ? info.id : null;
  const claim = b.claim ? await validClaim(env, b.claim, key) : null;
  const existing = rid ? await env.DB.prepare("SELECT id, card_no, roblox_verified FROM cards WHERE roblox_key = ? OR roblox_id = ?").bind(key, rid).first() : await env.DB.prepare("SELECT id, card_no, roblox_verified FROM cards WHERE roblox_key = ?").bind(key).first();
  if (existing) {
    if (claim && !existing.roblox_verified) {
      await deleteCard(env, existing.id);
      await logActivity(env, "Bot Roblox", "bot", "Carte remplacée (vrai propriétaire Roblox)", existing.card_no + " · " + username);
    } else {
      return json({
        error: existing.roblox_verified ? "Une carte existe déjà pour ce compte Roblox, et son propriétaire l’a prouvé. Si c’est une erreur, contacte le staff." : "Une carte existe déjà pour ce compte Roblox. Si c’est la tienne, retrouve-la avec ton lien, ou demande au staff de la supprimer pour la refaire.",
        claimable: !existing.roblox_verified
      }, 409);
    }
  }
  let photo = upload, source = "upload", thumb = upThumb;
  if (info.found && info.photo) {
    photo = info.photo;
    source = "roblox";
    thumb = info.thumb || null;
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const readyAt = Date.now() + WAIT_MS;
  const access = randHex(24);
  const id = crypto.randomUUID();
  const display = info.found ? info.displayName : username;
  const realName = info.found ? info.name : username;
  const verifyCode = claim ? claim.code : makeVerifyCode();
  const photoRef = await savePhoto(env, `cards/${id}/photo`, photo);
  const uploadRef = await savePhoto(env, `cards/${id}/upload`, upload);
  const thumbRef = thumb ? await savePhoto(env, `cards/${id}/thumb`, thumb) : null;
  let no;
  for (let i = 0; i < 20; i++) {
    no = cardNo();
    try {
      await env.DB.prepare(`INSERT INTO cards (id, card_no, roblox_username, roblox_key, roblox_display, roblox_id, discord, language,
        birth_date, voice, photo, photo_source, role, policies_accepted, created_at, updated_at, ready_at, access, upload,
        thumb, verify_code, roblox_verified, roblox_verified_at, discord_id, discord_name)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'Bon citoyen',1,?,?,?,?,?,?,?,?,?,?,?)`).bind(
        id,
        no,
        realName,
        key,
        display,
        rid || (claim ? claim.roblox_id : null),
        discord,
        language,
        birth,
        voice,
        photoRef,
        source,
        now,
        now,
        readyAt,
        access,
        uploadRef,
        thumbRef,
        verifyCode,
        claim ? 1 : 0,
        claim ? now : null,
        link ? link.discord_id : null,
        link ? link.discord_name : null
      ).run();
      break;
    } catch (e) {
      if (i === 19) {
        await deleteCardFiles(env, id);
        return json({ error: "Erreur, réessaie." }, 500);
      }
    }
  }
  if (claim) await env.DB.prepare("DELETE FROM claims WHERE token = ?").bind(claim.token).run();
  if (link) await env.DB.prepare("DELETE FROM discord_links WHERE token = ?").bind(link.token).run();
  await rememberOrigin(env, url);
  return json({
    pending: true,
    code: access,
    remaining: WAIT_MS,
    verifyCode: claim ? null : verifyCode,
    robloxVerified: !!claim,
    discordName: link ? link.discord_name : null
  }, 200, link ? { "Set-Cookie": linkCookie("", 0) } : {});
}
async function getCard(url, env) {
  const code = String(url.searchParams.get("code") || "");
  if (!CODE_RE.test(code)) return json({ error: "Code invalide." }, 400);
  const c = await cardByCode(env, code, `id, card_no, roblox_username, roblox_display, roblox_id, discord, discord_name, discord_id, language,
    birth_date, voice, photo, role, created_at, ready_at, verified, roblox_verified, verify_code, dm_sent`);
  if (!c) return json({ error: "Carte introuvable. Recommence le formulaire." }, 404);
  if (!c.verify_code && !c.roblox_verified) {
    c.verify_code = makeVerifyCode();
    await env.DB.prepare("UPDATE cards SET verify_code = ? WHERE id = ?").bind(c.verify_code, c.id).run();
  }
  const status = {
    verify_code: c.roblox_verified ? null : c.verify_code,
    roblox_verified: c.roblox_verified ? 1 : 0,
    discord_linked: !!c.discord_id,
    discord_name: c.discord_name || null,
    dm_sent: !!c.dm_sent
  };
  const remaining = (c.ready_at || 0) - Date.now();
  if (remaining > 0) return json({ pending: true, remaining, ...status });
  const card = {
    card_no: c.card_no,
    roblox_username: c.roblox_username,
    roblox_display: c.roblox_display,
    roblox_id: c.roblox_id,
    discord: c.discord,
    language: c.language,
    birth_date: c.birth_date,
    voice: c.voice,
    role: c.role,
    created_at: c.created_at,
    verified: c.verified,
    photo: await loadPhotoDataUrl(env, c.photo),
    ...status
  };
  return json({ card });
}
async function verifyRoblox(req, env) {
  if (await limited(env, req, "rbxcheck", 12, 6e5)) return json({ error: "Trop d’essais. Attends 10 minutes." }, 429);
  const b = await readJson(req);
  const c = b && await cardByCode(env, b.code, "id, card_no, roblox_username, roblox_id, verify_code, roblox_verified");
  if (!c) return json({ error: "Carte introuvable." }, 404);
  if (c.roblox_verified) return json({ ok: true, verified: true });
  const rid = c.roblox_id || await robloxIdByName(c.roblox_username);
  if (!rid) return json({ error: "Le bot ne trouve pas ce compte sur Roblox (ou Roblox ne répond pas). Réessaie dans une minute." }, 502);
  const u = await robloxUser(rid);
  if (!u) return json({ error: "Roblox ne répond pas. Réessaie dans une minute." }, 502);
  if (!descriptionHasCode(u.description, c.verify_code))
    return json({ ok: false, error: `Le bot ne trouve pas le code ${c.verify_code} dans ta description Roblox. Vérifie que tu l’as bien enregistrée (Roblox peut mettre 1 minute).` });
  await env.DB.prepare("UPDATE cards SET roblox_verified = 1, roblox_verified_at = ?, roblox_id = ? WHERE id = ?").bind((/* @__PURE__ */ new Date()).toISOString(), rid, c.id).run();
  await logActivity(env, "Bot Roblox", "bot", "Compte Roblox prouvé", c.card_no + " · " + c.roblox_username);
  return json({ ok: true, verified: true });
}
async function claimStart(req, env) {
  if (await limited(env, req, "claim", 10, 36e5)) return json({ error: "Trop de demandes. Réessaie dans une heure." }, 429);
  const b = await readJson(req);
  const username = String(b && b.username || "").trim();
  if (!USER_RE.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  const key = username.toLowerCase();
  const rid = await robloxIdByName(username);
  if (!rid) return json({ error: "Le bot ne trouve pas ce compte sur Roblox (ou Roblox ne répond pas)." }, 502);
  const ex = await env.DB.prepare("SELECT id, roblox_verified FROM cards WHERE roblox_key = ? OR roblox_id = ?").bind(key, rid).first();
  if (!ex) return json({ error: "Aucune carte n’existe pour ce compte : crée-la normalement." }, 400);
  if (ex.roblox_verified) return json({ error: "Le propriétaire de ce compte Roblox a déjà prouvé que la carte est à lui. Contacte le staff." }, 409);
  const token = randHex(24);
  const code = makeVerifyCode();
  await env.DB.prepare("INSERT INTO claims (token, roblox_key, roblox_id, code, expires, done) VALUES (?,?,?,?,?,0)").bind(await sha256(token), key, rid, code, Date.now() + 30 * 6e4).run();
  return json({ claim: token, code });
}
async function claimCheck(req, env) {
  if (await limited(env, req, "claimcheck", 20, 6e5)) return json({ error: "Trop d’essais. Attends 10 minutes." }, 429);
  const b = await readJson(req);
  const token = String(b && b.claim || "");
  if (!/^[a-f0-9]{48}$/.test(token)) return json({ error: "Demande invalide." }, 400);
  const cl = await env.DB.prepare("SELECT * FROM claims WHERE token = ? AND expires > ?").bind(await sha256(token), Date.now()).first();
  if (!cl) return json({ error: "Demande expirée. Recommence." }, 400);
  if (cl.done) return json({ ok: true });
  const u = await robloxUser(cl.roblox_id);
  if (!u) return json({ error: "Roblox ne répond pas. Réessaie dans une minute." }, 502);
  if (!descriptionHasCode(u.description, cl.code))
    return json({ ok: false, error: `Le bot ne trouve pas le code ${cl.code} dans ta description Roblox. Enregistre-la puis réessaie.` });
  await env.DB.prepare("UPDATE claims SET done = 1, expires = ? WHERE token = ?").bind(Date.now() + 30 * 6e4, cl.token).run();
  const ex = await env.DB.prepare("SELECT id, card_no, roblox_username, roblox_verified FROM cards WHERE roblox_key = ? OR roblox_id = ?").bind(cl.roblox_key, cl.roblox_id).first();
  if (ex && !ex.roblox_verified) {
    await deleteCard(env, ex.id);
    await logActivity(env, "Bot Roblox", "bot", "Carte supprimée (vrai propriétaire Roblox)", ex.card_no + " · " + ex.roblox_username);
  }
  return json({ ok: true });
}
async function apply(req, env) {
  if (await limited(env, req, "apply", 3, 864e5)) return json({ error: "Trop de demandes aujourd’hui. Réessaie demain." }, 429);
  const b = await readJson(req);
  if (!b) return json({ error: "Données invalides." }, 400);
  const username = String(b.username || "").trim();
  const discord = String(b.discord || "").trim().slice(0, 40);
  const email = String(b.email || "").trim().toLowerCase();
  const age = parseInt(b.age, 10);
  const wanted = String(b.wanted || "");
  const motivation = String(b.motivation || "").trim().slice(0, 1e3);
  const experience = String(b.experience || "").trim().slice(0, 1e3);
  if (!USER_RE.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  if (!discord) return json({ error: "Écris ton pseudo Discord." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: "E-mail invalide." }, 400);
  if (!(age >= 8 && age <= 99)) return json({ error: "Âge invalide." }, 400);
  if (!["staff", "développeur"].includes(wanted)) return json({ error: "Choisis le poste : staff ou développeur." }, 400);
  if (motivation.length < 20) return json({ error: "Explique un peu plus pourquoi tu veux ce poste (20 caractères minimum)." }, 400);
  if (!await turnstileOk(env, req, b.turnstile)) return json({ error: "Vérification anti-robot ratée. Réessaie.", turnstile: true }, 403);
  const dup = await env.DB.prepare(
    "SELECT id FROM applications WHERE (lower(roblox_username) = ? OR email = ?) AND status = 'en attente'"
  ).bind(username.toLowerCase(), email).first();
  if (dup) return json({ error: "Tu as déjà une demande en attente. Le staff va te répondre." }, 400);
  await env.DB.prepare(`INSERT INTO applications (id, roblox_username, discord, email, age, wanted, motivation, experience, status, created_at)
    VALUES (?,?,?,?,?,?,?,?,'en attente',?)`).bind(crypto.randomUUID(), username, discord, email, age, wanted, motivation, experience, (/* @__PURE__ */ new Date()).toISOString()).run();
  return json({ ok: true });
}
var OAUTH_COOKIE = "atlas_oauth";
var oauthCookie = (v, maxAge) => `${OAUTH_COOKIE}=${v}; Path=/discord; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
var LINK_COOKIE = "atlas_dlink";
var linkCookie = (v, maxAge) => `${LINK_COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
async function discordLink(env, req) {
  const t = getCookie(req, LINK_COOKIE);
  if (!t || !CODE_RE.test(t)) return null;
  return await env.DB.prepare("SELECT token, discord_id, discord_name FROM discord_links WHERE token = ? AND expires > ?").bind(await sha256(t), Date.now()).first();
}
async function discordMe(req, env) {
  const l = oauthOn(env) ? await discordLink(env, req) : null;
  return json({ name: l ? l.discord_name : null });
}
async function discordForget(req, env) {
  const l = await discordLink(env, req);
  if (l) await env.DB.prepare("DELETE FROM discord_links WHERE token = ?").bind(l.token).run();
  return json({ ok: true }, 200, { "Set-Cookie": linkCookie("", 0) });
}
async function discordStart(req, env, url) {
  if (!oauthOn(env)) return json({ error: "La connexion Discord n’est pas encore activée." }, 400);
  if (await limited(env, req, "oauth", 15, 6e5)) return json({ error: "Trop d’essais. Attends 10 minutes." }, 429);
  const b = await readJson(req);
  if (b && b.pre === true) {
    const state2 = randHex(24);
    await env.DB.prepare("INSERT INTO oauth_states (state, card_id, expires) VALUES (?,NULL,?)").bind(await sha256(state2), Date.now() + 6e5).run();
    return json({ url: authorizeUrl(env, url.origin + "/discord/callback", state2) }, 200, { "Set-Cookie": oauthCookie(state2, 600) });
  }
  const c = b && await cardByCode(env, b.code, "id, discord_id");
  if (!c) return json({ error: "Carte introuvable." }, 404);
  if (c.discord_id) return json({ error: "Un compte Discord est déjà lié à cette carte." }, 400);
  const state = randHex(24);
  await env.DB.prepare("INSERT INTO oauth_states (state, card_id, expires) VALUES (?,?,?)").bind(await sha256(state), c.id, Date.now() + 6e5).run();
  return json({ url: authorizeUrl(env, url.origin + "/discord/callback", state) }, 200, { "Set-Cookie": oauthCookie(state, 600) });
}
async function discordCallback(req, env, url) {
  const clear = { "Set-Cookie": oauthCookie("", 0) };
  const state = String(url.searchParams.get("state") || "");
  const ck = getCookie(req, OAUTH_COOKIE);
  if (!/^[a-f0-9]{48}$/.test(state) || !ck || !sameText(ck, state)) return redirect("/?discord=erreur", clear);
  const h = await sha256(state);
  const st = await env.DB.prepare("SELECT card_id FROM oauth_states WHERE state = ? AND expires > ?").bind(h, Date.now()).first();
  await env.DB.prepare("DELETE FROM oauth_states WHERE state = ?").bind(h).run();
  if (!st) return redirect("/?discord=erreur", clear);
  if (!st.card_id) return discordPreCallback(env, url, clear);
  const card = await env.DB.prepare("SELECT id, card_no, access, ready_at, discord_id, role_given FROM cards WHERE id = ?").bind(st.card_id).first();
  if (!card) return redirect("/?discord=erreur", clear);
  const back = (s) => redirect(`/?carte=${card.access}&discord=${s}`, clear);
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error") || !code) return back("annule");
  const token = await exchangeCode(env, code, url.origin + "/discord/callback");
  if (!token) return back("erreur");
  const u = await oauthUser(token);
  if (!u) return back("erreur");
  if (card.discord_id) return back(card.discord_id === u.id ? "ok" : "deja");
  try {
    await env.DB.prepare("UPDATE cards SET discord_id = ?, discord_name = ? WHERE id = ? AND discord_id IS NULL").bind(u.id, u.name, card.id).run();
  } catch (e) {
    return back("deja");
  }
  await joinGuild(env, u.id, token);
  if (discordBotOn(env) && (card.ready_at || 0) <= Date.now() && !card.role_given) {
    if (await addRole(env, u.id)) await env.DB.prepare("UPDATE cards SET role_given = 1 WHERE id = ?").bind(card.id).run();
  }
  await rememberOrigin(env, url);
  return back("ok");
}
async function discordPreCallback(env, url, clear) {
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error") || !code) return redirect("/?discord=annule", clear);
  const token = await exchangeCode(env, code, url.origin + "/discord/callback");
  if (!token) return redirect("/?discord=erreur", clear);
  const u = await oauthUser(token);
  if (!u) return redirect("/?discord=erreur", clear);
  const used = await env.DB.prepare("SELECT id FROM cards WHERE discord_id = ?").bind(u.id).first();
  if (used) return redirect("/?discord=acarte", clear);
  await joinGuild(env, u.id, token);
  const t = randHex(24);
  await env.DB.prepare("INSERT INTO discord_links (token, discord_id, discord_name, expires) VALUES (?,?,?,?)").bind(await sha256(t), u.id, String(u.name).slice(0, 40), Date.now() + 18e5).run();
  await rememberOrigin(env, url);
  const h = redirect("/?discord=connecte", clear);
  h.headers.append("Set-Cookie", linkCookie(t, 1800));
  return h;
}
async function cardPng(req, env, url) {
  if (await limited(env, req, "png", 10, 6e5)) return json({ error: "Trop d’essais." }, 429);
  const b = await readJson(req, 4 * 1024 * 1024);
  const c = b && await cardByCode(env, b.code, "id, card_no, roblox_username, access, discord_id, role_given, dm_sent, roblox_verified, verified, ready_at");
  if (!c) return json({ error: "Carte introuvable." }, 404);
  if ((c.ready_at || 0) > Date.now()) return json({ error: "Carte pas encore prête." }, 400);
  const p = parseDataUrl(b.png);
  if (!p || p.type !== "image/png" || !isPng(p.bytes) || p.bytes.length > 3 * 1024 * 1024) return json({ error: "Image invalide." }, 400);
  if (r2On(env)) await env.PHOTOS.put(`cards/${c.id}/card.png`, p.bytes, { httpMetadata: { contentType: "image/png" } });
  let dm = !!c.dm_sent;
  if (c.discord_id && !c.dm_sent && discordBotOn(env)) dm = (await deliverCard(env, c, await publicUrl(env) || url.origin, p.bytes)).dm;
  return json({ ok: true, dm });
}
async function selfDelete(req, env) {
  if (await limited(env, req, "selfdelete", 5, 36e5)) return json({ error: "Trop d’essais." }, 429);
  const b = await readJson(req);
  const c = b && await cardByCode(env, b.code, "id, card_no, roblox_username");
  if (!c) return json({ error: "Carte introuvable." }, 404);
  if (String(b.confirm || "").trim().toUpperCase() !== c.card_no) return json({ error: "Écris le numéro de ta carte pour confirmer." }, 400);
  await deleteCard(env, c.id);
  await logActivity(env, "Joueur", "joueur", "Carte supprimée par le joueur", c.card_no + " · " + c.roblox_username);
  return json({ ok: true });
}
async function verifier(req, env, url) {
  const m = url.pathname.match(/^\/verifier\/?([^/]*)$/);
  let no = decodeURIComponent(m && m[1] || "").trim().toUpperCase();
  const q = String(url.searchParams.get("n") || "").trim().toUpperCase();
  if (!no && q) return redirect("/verifier/" + encodeURIComponent(q.replace(/[^A-Z0-9]/g, "")));
  if (!no) return html(verifyPage("form", ""));
  if (!/^[A-Z]{2}\d{6}$/.test(no)) return html(verifyPage("invalid", no.slice(0, 12)));
  if (await limited(env, req, "verif", 60, 6e5)) return html(verifyPage("limit", no), { status: 429 });
  const c = await env.DB.prepare("SELECT ready_at FROM cards WHERE card_no = ?").bind(no).first();
  return html(verifyPage(c && (c.ready_at || 0) <= Date.now() ? "valid" : "invalid", no));
}
var index_default = {
  async fetch(req, env) {
    if (!env.DB) return new Response("Base de données non liée : ajoute une liaison D1 nommée DB.", { status: 500 });
    await initDb(env);
    const url = new URL(req.url);
    const p = url.pathname, m = req.method;
    if (badOrigin(req, url)) return json({ error: "Origine refusée." }, 403);
    if (p === "/api/lookup" && m === "POST") {
      if (await limited(env, req, "lookup", 20, 6e5)) return json({ found: false, error: true });
      const b = await readJson(req) || {};
      const u = String(b.username || "").trim();
      if (!USER_RE.test(u)) return json({ found: false });
      return json(await robloxLookup(u));
    }
    if (p === "/api/register" && m === "POST") return register(req, env, url);
    if (p === "/api/card" && m === "GET") return getCard(url, env);
    if (p === "/api/apply" && m === "POST") return apply(req, env);
    if (p === "/api/verify-roblox" && m === "POST") return verifyRoblox(req, env);
    if (p === "/api/claim/start" && m === "POST") return claimStart(req, env);
    if (p === "/api/claim/check" && m === "POST") return claimCheck(req, env);
    if (p === "/api/discord/start" && m === "POST") return discordStart(req, env, url);
    if (p === "/api/discord/me" && m === "GET") return discordMe(req, env);
    if (p === "/api/discord/forget" && m === "POST") return discordForget(req, env);
    if (p === "/discord/callback" && m === "GET") return discordCallback(req, env, url);
    if (p === "/api/card/png" && m === "POST") return cardPng(req, env, url);
    if (p === "/api/card/delete" && m === "POST") return selfDelete(req, env);
    if (p === "/verifier" || p.startsWith("/verifier/")) return verifier(req, env, url);
    if (p === "/" || p === "/index.html") return page(env);
    return new Response("Page introuvable", { status: 404 });
  },
  // Tâche planifiée (Cloudflare → Worker → Paramètres → Déclencheurs → Cron : « * * * * * »)
  async scheduled(event, env) {
    if (!env.DB) return;
    await initDb(env);
    const minute = new Date(event && event.scheduledTime ? event.scheduledTime : Date.now()).getUTCMinutes();
    if (minute % 10 === 0) {
      try {
        await cleanup(env);
      } catch (e) {
      }
    }
    if (!discordBotOn(env)) return;
    const origin = await publicUrl(env);
    try {
      await processDeliveries(env, origin);
    } catch (e) {
    }
    try {
      await syncMembers(env, origin);
    } catch (e) {
    }
  }
};
export {
  index_default as default
};
