/*! Atlas RP · dessin de la carte d'identité (recto, verso, QR code, PDF).
    Ce fichier est le SEUL endroit où la carte est dessinée : le build l'injecte dans les deux Workers.
    QR code : qrcode-generator (c) 2009 Kazuhiko Arase, licence MIT. */
import qrcode from 'qrcode-generator';

function cardAge(b){if(!b)return 0;var p=b.split('-');var n=new Date();var a=n.getFullYear()-(+p[0]);var m=n.getMonth()+1-(+p[1]);if(m<0||(m===0&&n.getDate()<(+p[2])))a--;return a;}
function cardDate(s){if(!s)return '—';var p=s.slice(0,10).split('-');return p[2]+'.'+p[1]+'.'+p[0];}
function cardValid(s){if(!s)return '—';var p=s.slice(0,10).split('-');return p[2]+'.'+p[1]+'.'+((+p[0])+5);}
function voiceLabel(v){return v==='18+'?'Oui · 18 ans +':(v==='13-18'?'Oui · 13 – 18 ans':'Non');}

var W=1000,H=630;
var INK='#1a2333',LAB='#4d6a5a',RED='#a8232a',GREEN='#006233';

// Outils de dessin communs au recto et au verso
function tools(x){
  var t={};
  t.rr=function(a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();};
  t.star=function(cx,cy,R,color,lw,fill){x.beginPath();for(var i=0;i<5;i++){var k=(i*2)%5;var ang=-Math.PI/2+k*2*Math.PI/5;var px=cx+R*Math.cos(ang),py=cy+R*Math.sin(ang);if(i===0)x.moveTo(px,py);else x.lineTo(px,py);}x.closePath();if(fill){x.fillStyle=fill;x.fill();}x.lineWidth=lw;x.strokeStyle=color;x.lineJoin='miter';x.stroke();};
  t.fit=function(s,max){s=String(s==null||s===''?'—':s);if(x.measureText(s).width<=max)return s;while(s.length>1&&x.measureText(s+'…').width>max)s=s.slice(0,-1);return s+'…';};
  t.cover=function(img,a,b,w,h){var s=Math.max(w/img.width,h/img.height),iw=img.width*s,ih=img.height*s;x.drawImage(img,a+(w-iw)/2,b+(h-ih)/2,iw,ih);};
  t.field=function(fr,ar,val,fx,fy,w,big){
    x.textBaseline='alphabetic';x.textAlign='left';x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText(fr,fx,fy);
    x.textAlign='right';x.font='700 13px Tahoma, Arial, sans-serif';x.fillText(ar,fx+w,fy);
    x.textAlign='left';x.fillStyle=INK;x.font=(big?'800 26px':'800 21px')+' Arial, sans-serif';x.fillText(t.fit(val,w),fx,fy+(big?30:26));
  };
  // fond de sécurité : dégradé, guillochis, rosace, micro-texte
  t.background=function(cxr,cyr){
    var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#e9f1e6');g.addColorStop(.45,'#f6efe1');g.addColorStop(1,'#e5edf5');x.fillStyle=g;x.fillRect(0,0,W,H);
    var i,k;
    x.lineWidth=1;
    for(k=0;k<46;k++){x.beginPath();for(i=0;i<=W;i+=6){var yy=40+k*13+Math.sin(i/58+k*.55)*14+Math.sin(i/23+k)*3;if(i===0)x.moveTo(i,yy);else x.lineTo(i,yy);}x.strokeStyle=k%2?'rgba(0,98,51,.07)':'rgba(168,35,42,.055)';x.stroke();}
    for(k=0;k<48;k++){var ang=k*Math.PI/24;x.beginPath();x.ellipse(cxr+Math.cos(ang)*46,cyr+Math.sin(ang)*46,120,46,ang,0,Math.PI*2);x.strokeStyle='rgba(0,98,51,.06)';x.stroke();}
    t.star(cxr,cyr,150,'rgba(0,98,51,.07)',14);
    x.fillStyle='rgba(0,98,51,.16)';x.font='700 7px Arial, sans-serif';x.textBaseline='top';
    var micro='ATLAS RP • EMERGENCY HAMBURG • ';var line='';while(x.measureText(line).width<W)line+=micro;
    x.fillText(line,0,118);x.fillText(line,0,444);
    var hb=x.createLinearGradient(0,0,W,0);hb.addColorStop(0,'#c1272d');hb.addColorStop(.5,'#d4a640');hb.addColorStop(1,GREEN);x.fillStyle=hb;x.fillRect(0,0,W,9);
  };
  t.header=function(title,arabic,no){
    t.star(72,62,30,GREEN,6,'rgba(0,98,51,.08)');
    x.textBaseline='alphabetic';x.textAlign='left';
    x.fillStyle=RED;x.font='900 30px Montserrat, Arial Black, Arial, sans-serif';x.fillText('ATLAS RP',118,58);
    x.fillStyle=INK;x.font='800 15px Arial, sans-serif';x.fillText(title,118,82);
    x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText('EMERGENCY HAMBURG · SERVEUR PRIVÉ',118,101);
    x.textAlign='right';x.fillStyle=INK;x.font='800 24px Tahoma, Arial, sans-serif';x.fillText(arabic,W-44,56);
    x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText('N° DE CARTE',W-44,84);
    x.fillStyle=RED;x.font='800 25px Courier New, monospace';x.fillText(no||'',W-44,110);x.textAlign='left';
  };
  return t;
}

// Tampon rouge « VÉRIFIÉE » : par le staff, par le code Roblox, ou les deux
function stamp(x,d){
  if(!d.verified&&!d.roblox_verified)return;
  var sub=d.verified&&d.roblox_verified?'STAFF + ROBLOX':(d.verified?'PAR LE STAFF':'COMPTE ROBLOX');
  x.save();x.translate(686,468);x.rotate(-0.18);x.globalAlpha=.85;
  x.beginPath();x.arc(0,0,40,0,Math.PI*2);x.lineWidth=3;x.strokeStyle=RED;x.stroke();
  x.beginPath();x.arc(0,0,33,0,Math.PI*2);x.lineWidth=1.5;x.stroke();
  x.fillStyle=RED;x.textAlign='center';x.font='900 13px Arial, sans-serif';x.fillText('VÉRIFIÉE',0,-2);
  x.font='800 '+(sub.length>12?8:10)+'px Arial, sans-serif';x.fillText(sub,0,13);x.restore();x.textAlign='left';
}

function loadImg(src,cb){if(!src){cb(null);return;}var img=new Image();img.onload=function(){cb(img);};img.onerror=function(){cb(null);};img.src=src;}

// ---------------- RECTO ----------------
function drawCard(cv,d){
  cv.width=W;cv.height=H;var x=cv.getContext('2d');var T=tools(x);
  function paint(img){
    x.clearRect(0,0,W,H);
    T.rr(0,0,W,H,30);x.save();x.clip();
    T.background(790,330);
    T.header("CARTE D'IDENTITÉ RP",'بطاقة التعريف',d.card_no);
    // photo
    x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=10;x.shadowOffsetY=3;T.rr(44,134,232,288,12);x.fillStyle='#d9dfe6';x.fill();x.restore();
    if(img){x.save();T.rr(44,134,232,288,12);x.clip();T.cover(img,44,134,232,288);x.restore();}
    T.rr(44,134,232,288,12);x.lineWidth=2;x.strokeStyle='rgba(26,35,51,.35)';x.stroke();
    // hologramme
    x.save();x.globalAlpha=.5;x.beginPath();x.arc(258,402,46,0,Math.PI*2);
    var hg=x.createConicGradient?x.createConicGradient(0,258,402):null;
    if(hg){hg.addColorStop(0,'#ff8a8a');hg.addColorStop(.2,'#ffe27a');hg.addColorStop(.4,'#8affb5');hg.addColorStop(.6,'#7ad7ff');hg.addColorStop(.8,'#c48aff');hg.addColorStop(1,'#ff8a8a');x.fillStyle=hg;}
    else{var rg=x.createRadialGradient(258,402,0,258,402,46);rg.addColorStop(0,'#ffffff');rg.addColorStop(1,'#9fd8ff');x.fillStyle=rg;}
    x.fill();x.globalAlpha=.8;T.star(258,402,26,'rgba(255,255,255,.9)',3);x.restore();
    // signature
    x.fillStyle=LAB;x.font='700 11px Arial, sans-serif';x.fillText('SIGNATURE DU TITULAIRE',48,452);
    x.fillStyle='#1c3a8a';x.font='italic 30px Snell Roundhand, Brush Script MT, Segoe Script, cursive';x.fillText(T.fit(d.roblox_display||d.roblox_username,230),50,488);
    x.beginPath();x.moveTo(48,496);x.lineTo(276,496);x.strokeStyle='rgba(26,35,51,.3)';x.lineWidth=1;x.stroke();
    // puce
    var cxp=860,cyp=150;T.rr(cxp,cyp,92,70,11);var cg=x.createLinearGradient(cxp,cyp,cxp+92,cyp+70);cg.addColorStop(0,'#f7dc8c');cg.addColorStop(.5,'#d9a93f');cg.addColorStop(1,'#f3d27a');x.fillStyle=cg;x.fill();
    x.strokeStyle='rgba(120,80,10,.55)';x.lineWidth=1.5;x.stroke();
    x.beginPath();x.moveTo(cxp,cyp+23);x.lineTo(cxp+30,cyp+23);x.moveTo(cxp,cyp+47);x.lineTo(cxp+30,cyp+47);x.moveTo(cxp+62,cyp+23);x.lineTo(cxp+92,cyp+23);x.moveTo(cxp+62,cyp+47);x.lineTo(cxp+92,cyp+47);
    x.moveTo(cxp+46,cyp);x.lineTo(cxp+46,cyp+14);x.moveTo(cxp+46,cyp+56);x.lineTo(cxp+46,cyp+70);x.stroke();T.rr(cxp+30,cyp+14,32,42,7);x.stroke();
    // champs
    var c1=306,c2=590,w1=250,w2=240;
    T.field('NOM ROBLOX','الاسم',d.roblox_username,c1,150,w1,true);
    T.field('NOM AFFICHÉ','الاسم المعروض',d.roblox_display||d.roblox_username,c1,216,w1);
    T.field('ID ROBLOX','رقم روبلوكس',d.roblox_id||'—',c2,216,w2);
    T.field('NÉ(E) LE','تاريخ الازدياد',cardDate(d.birth_date)+'  ·  '+cardAge(d.birth_date)+' ans',c1,278,w1);
    T.field('LANGUE','اللغة',d.language,c2,278,w2);
    T.field('VOICE CHAT','الدردشة الصوتية',voiceLabel(d.voice),c1,340,w1);
    T.field('DISCORD','ديسكورد',d.discord_name||d.discord||'—',c2,340,w2);
    T.field('DÉLIVRÉE LE','تاريخ الإصدار',cardDate(d.created_at),c1,402,w1);
    T.field("VALABLE JUSQU'AU",'صالحة إلى',cardValid(d.created_at),c2,402,w2);
    // statut
    T.rr(306,448,300,44,22);x.fillStyle=GREEN;x.fill();x.fillStyle='#fff';x.font='800 17px Arial, sans-serif';x.textAlign='center';x.fillText('★ '+String(d.role||'Bon citoyen').toUpperCase()+'  ·  مواطن صالح',456,476);x.textAlign='left';
    stamp(x,d);
    // photo fantôme
    if(img){x.save();x.globalAlpha=.22;T.rr(860,404,92,112,8);x.clip();x.filter='grayscale(1)';T.cover(img,860,404,92,112);x.restore();x.filter='none';}
    x.fillStyle='rgba(26,35,51,.55)';x.font='italic 11px Arial, sans-serif';x.textAlign='right';x.fillText('Document de jeu · sans valeur officielle',W-44,530);x.textAlign='left';
    // bande MRZ
    x.fillStyle='rgba(255,255,255,.72)';x.fillRect(0,H-90,W,90);x.fillStyle='rgba(0,98,51,.25)';x.fillRect(0,H-90,W,2);
    var u=String(d.roblox_username||'').toUpperCase().replace(/[^A-Z0-9]/g,'<');
    var fill='<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<';
    var l1=('IDATL'+String(d.card_no||'')+'<<'+u+fill).slice(0,44);
    var vc=d.voice==='18+'?'V18':(d.voice==='13-18'?'V13':'V00');
    var l2=(String(d.birth_date||'').replace(/-/g,'').slice(2)+'<'+vc+'<MAR<<BONCITOYEN'+fill).slice(0,44);
    x.fillStyle='#1a2333';x.font='700 25px OCR B, Courier New, monospace';x.fillText(l1,44,H-54);x.fillText(l2,44,H-22);
    x.restore();
    T.rr(1,1,W-2,H-2,30);x.lineWidth=2;x.strokeStyle='rgba(26,35,51,.18)';x.stroke();
  }
  return new Promise(function(res){loadImg(d.photo,function(img){paint(img);res();});});
}

// ---------------- QR CODE ----------------
// Renvoie la grille du QR code (true = case noire)
function qrMatrix(text){
  var qr=qrcode(0,'M');qr.addData(text);qr.make();
  var n=qr.getModuleCount(),m=[];
  for(var r=0;r<n;r++){var row=[];for(var c=0;c<n;c++)row.push(qr.isDark(r,c));m.push(row);}
  return m;
}
function drawQr(x,text,px,py,size){
  var m=qrMatrix(text),n=m.length,q=4,cell=size/(n+q*2);
  x.fillStyle='#ffffff';x.fillRect(px,py,size,size);x.fillStyle='#111827';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(m[r][c])x.fillRect(Math.floor(px+(c+q)*cell),Math.floor(py+(r+q)*cell),Math.ceil(cell),Math.ceil(cell));
}

// ---------------- VERSO ----------------
function drawCardBack(cv,d,verifyUrl){
  cv.width=W;cv.height=H;var x=cv.getContext('2d');var T=tools(x);
  x.clearRect(0,0,W,H);
  T.rr(0,0,W,H,30);x.save();x.clip();
  T.background(300,330);
  T.header("CARTE D'IDENTITÉ RP · VERSO",'الوجه الخلفي',d.card_no);
  // état de la carte
  var c1=44,c2=330,w=250;
  T.field('STATUT','الصفة','★ '+String(d.role||'Bon citoyen'),c1,150,w);
  T.field('COMPTE ROBLOX','حساب روبلوكس',d.roblox_verified?'Prouvé ✓':'Non prouvé',c2,150,w);
  T.field('CONTRÔLE STAFF','مراقبة الطاقم',d.verified?'Vérifiée ✓':'En attente',c1,212,w);
  T.field('DISCORD','ديسكورد',(d.discord_linked||d.discord_id)?'Compte lié ✓':'Non lié',c2,212,w);
  // règles du citoyen
  x.save();T.rr(44,262,536,206,16);x.fillStyle='rgba(255,255,255,.62)';x.fill();x.lineWidth=1.5;x.strokeStyle='rgba(0,98,51,.35)';x.stroke();x.restore();
  x.textBaseline='alphabetic';x.textAlign='left';x.fillStyle=GREEN;x.font='900 15px Arial, sans-serif';x.fillText('RÈGLES DU CITOYEN',64,292);
  x.textAlign='right';x.font='800 15px Tahoma, Arial, sans-serif';x.fillText('قواعد المواطن',560,292);x.textAlign='left';
  var rules=['Je parle français aux joueurs francophones.','Aucune insulte, en jeu comme sur Discord.','En cas de problème, je contacte le staff.','Je respecte toutes les règles du serveur et du RP.'];
  x.fillStyle=INK;x.font='700 17px Arial, sans-serif';
  for(var i=0;i<rules.length;i++){x.fillStyle=RED;x.fillText(String(i+1)+'.',64,330+i*36);x.fillStyle=INK;x.fillText(T.fit(rules[i],470),90,330+i*36);}
  // QR code de vérification
  x.save();x.shadowColor='rgba(0,0,0,.2)';x.shadowBlur=10;x.shadowOffsetY=3;T.rr(664,132,272,272,16);x.fillStyle='#fff';x.fill();x.restore();
  if(verifyUrl){x.save();T.rr(664,132,272,272,16);x.clip();drawQr(x,verifyUrl,672,140,256);x.restore();}
  x.textAlign='center';x.fillStyle=INK;x.font='900 16px Arial, sans-serif';x.fillText('SCANNE POUR VÉRIFIER',800,432);
  x.fillStyle=LAB;x.font='800 15px Tahoma, Arial, sans-serif';x.fillText('امسح الرمز للتحقق',800,454);
  x.font='700 11px Arial, sans-serif';x.fillText(T.fit(String(verifyUrl||'').replace(/^https?:\/\//,''),300),800,474);x.textAlign='left';
  // code-barres décoratif (tiré du numéro de carte)
  var seed=0,s=String(d.card_no||'ATLAS');for(i=0;i<s.length;i++)seed=(seed*31+s.charCodeAt(i))>>>0;
  var bx=44;x.fillStyle=INK;
  while(bx<560){seed=(seed*1103515245+12345)>>>0;var bw=1+(seed>>>16)%4;x.fillRect(bx,490,bw,34);bx+=bw+1+(seed>>>8)%3;}
  x.font='700 11px Courier New, monospace';x.fillText(String(d.card_no||''),44,537);
  x.fillStyle='rgba(26,35,51,.55)';x.font='italic 11px Arial, sans-serif';x.textAlign='right';x.fillText('Document de jeu · sans valeur officielle',W-44,530);x.textAlign='left';
  // bande du bas
  x.fillStyle='rgba(255,255,255,.72)';x.fillRect(0,H-90,W,90);x.fillStyle='rgba(0,98,51,.25)';x.fillRect(0,H-90,W,2);
  x.fillStyle=INK;x.font='800 16px Arial, sans-serif';x.fillText('Si tu trouves cette carte, rends-la à son propriétaire sur Discord.',44,H-50);
  x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText('Délivrée par Atlas RP · Emergency Hamburg · communauté marocaine',44,H-26);
  x.textAlign='right';x.fillStyle=INK;x.font='800 16px Tahoma, Arial, sans-serif';x.fillText('إذا وجدت هذه البطاقة، أرجعها لصاحبها',W-44,H-50);x.textAlign='left';
  x.restore();
  T.rr(1,1,W-2,H-2,30);x.lineWidth=2;x.strokeStyle='rgba(26,35,51,.18)';x.stroke();
  return Promise.resolve();
}

// ---------------- TÉLÉCHARGEMENTS ----------------
function safeName(n){return String(n||'citoyen').replace(/[^A-Za-z0-9_-]/g,'');}
function saveBlob(blob,filename){var a=document.createElement('a');var u=URL.createObjectURL(blob);a.download=filename;a.href=u;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},4000);}
function downloadCard(cv,name,side){var a=document.createElement('a');a.download='carte-atlas-rp-'+safeName(name)+(side?'-'+side:'')+'.png';a.href=cv.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();}
function dataUrlBytes(u){var b=atob(u.split(',')[1]);var out=new Uint8Array(b.length);for(var i=0;i<b.length;i++)out[i]=b.charCodeAt(i);return out;}

// Petit fabricant de PDF (sans bibliothèque) : 2 pages A4
//  page 1 : recto + verso en taille réelle (85,6 × 54 mm) à découper et plier
//  page 2 : recto + verso en grand
function pdfText(s){var o='';s=String(s);for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);if(c===0x2019)c=39;if(c===40||c===41||c===92)o+='\\'+s[i];else if(c<32||c>255)o+='?';else if(c>126)o+='\\'+('00'+c.toString(8)).slice(-3);else o+=s[i];}return '('+o+')';}
function buildPdf(front,back,cardNo){
  // front / back : { bytes: JPEG, w, h }
  var parts=[],len=0,off=[];
  function raw(s){var u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u;}
  function push(p){if(typeof p==='string')p=raw(p);parts.push(p);len+=p.length;}
  function obj(n,pieces){off[n]=len;push(n+' 0 obj\n');for(var i=0;i<pieces.length;i++)push(pieces[i]);push('\nendobj\n');}
  function stream(n,dict,content){var b=typeof content==='string'?raw(content):content;obj(n,['<< '+dict+' /Length '+b.length+' >>\nstream\n',b,'\nendstream']);}
  var PW=595.28,PH=841.89,cw=242.65,ch=152.98,cx=(PW-cw)/2;
  var p1='0.4 w 0.55 g\n';
  var top=700;
  p1+='BT /F1 18 Tf 56 790 Td '+pdfText("Atlas RP - Carte d'identité RP")+' Tj ET\n';
  p1+='BT /F2 10 Tf 56 772 Td '+pdfText('N° '+(cardNo||'')+'  ·  Document de jeu, sans valeur officielle.')+' Tj ET\n';
  p1+='BT /F2 10 Tf 56 756 Td '+pdfText('Imprime à 100 % (taille réelle), découpe le contour, plie sur les pointillés et colle les deux faces.')+' Tj ET\n';
  p1+='q '+cw+' 0 0 '+ch+' '+cx+' '+(top-ch)+' cm /Im1 Do Q\n';
  p1+='q '+cw+' 0 0 '+ch+' '+cx+' '+(top-2*ch)+' cm /Im2 Do Q\n';
  p1+='0.6 G 0.5 w '+cx+' '+(top-2*ch)+' '+cw+' '+(2*ch)+' re S\n';
  p1+='[4 3] 0 d '+(cx-18)+' '+(top-ch)+' m '+(cx+cw+18)+' '+(top-ch)+' l S [] 0 d\n';
  p1+='BT /F2 8 Tf '+(cx+cw+22)+' '+(top-ch-3)+' Td '+pdfText('pli')+' Tj ET\n';
  var bw=PW-112,bh=bw*front.h/front.w;
  var p2='BT /F1 13 Tf 56 800 Td '+pdfText('Recto')+' Tj ET\n';
  p2+='q '+bw+' 0 0 '+bh+' 56 '+(790-bh)+' cm /Im1 Do Q\n';
  p2+='BT /F1 13 Tf 56 '+(790-bh-28)+' Td '+pdfText('Verso')+' Tj ET\n';
  p2+='q '+bw+' 0 0 '+bh+' 56 '+(790-2*bh-38)+' cm /Im2 Do Q\n';
  var res='/Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im1 5 0 R /Im2 6 0 R >> >>';
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2,['<< /Type /Pages /Kids [7 0 R 9 0 R] /Count 2 >>']);
  obj(3,['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']);
  obj(4,['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);
  stream(5,'/Type /XObject /Subtype /Image /Width '+front.w+' /Height '+front.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',front.bytes);
  stream(6,'/Type /XObject /Subtype /Image /Width '+back.w+' /Height '+back.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',back.bytes);
  obj(7,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] '+res+' /Contents 8 0 R >>']);
  stream(8,'',p1);
  obj(9,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] '+res+' /Contents 10 0 R >>']);
  stream(10,'',p2);
  var xref=len,s='xref\n0 11\n0000000000 65535 f \n';
  for(var i=1;i<=10;i++)s+=('0000000000'+off[i]).slice(-10)+' 00000 n \n';
  push(s+'trailer\n<< /Size 11 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  var out=new Uint8Array(len),p=0;for(i=0;i<parts.length;i++){out.set(parts[i],p);p+=parts[i].length;}
  return out;
}
function exportPdf(front,back,d){
  var f={bytes:dataUrlBytes(front.toDataURL('image/jpeg',.92)),w:front.width,h:front.height};
  var b={bytes:dataUrlBytes(back.toDataURL('image/jpeg',.92)),w:back.width,h:back.height};
  saveBlob(new Blob([buildPdf(f,b,d&&d.card_no)],{type:'application/pdf'}),'carte-atlas-rp-'+safeName(d&&d.roblox_username)+'.pdf');
}

var api={drawCard:drawCard,drawCardBack:drawCardBack,downloadCard:downloadCard,exportPdf:exportPdf,buildPdf:buildPdf,qrMatrix:qrMatrix,
  cardAge:cardAge,cardDate:cardDate,cardValid:cardValid,voiceLabel:voiceLabel};
for(var k in api)window[k]=api[k];
window.AtlasCard=api;
