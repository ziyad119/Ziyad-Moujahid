/* Studio PHD — préférences (gardées sur l'appareil et dans le compte), petits composants d'interface, page Paramètres. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const KEY = 'phd-prefs';

  /* ---------- composants d'interface réutilisables ---------- */
  const UI = {
    el(tag, props, ...kids) {
      const e = document.createElement(tag);
      if (props) for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
      }
      kids.flat().forEach(c => c != null && c !== false && e.append(c.nodeType ? c : document.createTextNode(String(c))));
      return e;
    },
    icon(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + name); s.appendChild(u); return s; },
    slider(label, value, min, max, step, onInput, fmt) {
      const f = fmt || (v => (+v).toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2));
      const out = UI.el('output', { text: f(value) });
      const inp = UI.el('input', { type: 'range', min, max, step, value, 'aria-label': label });
      inp.addEventListener('input', () => { out.textContent = f(inp.value); onInput(+inp.value, false); });
      inp.addEventListener('change', () => onInput(+inp.value, true));
      inp.addEventListener('dblclick', () => { if (inp.dataset.def != null) { inp.value = inp.dataset.def; inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change')); } });
      const row = UI.el('label', { class: 'sl' }, UI.el('span', { text: label }), out, inp);
      row.input = inp; return row;
    },
    select(options, value, onChange, label) {
      const s = UI.el('select', { 'aria-label': label || '' });
      options.forEach(([v, t]) => s.appendChild(UI.el('option', { value: v, text: t })));
      s.value = String(value); s.onchange = () => onChange(s.value); return s;
    },
    toggle(value, onChange, label) {
      const inp = UI.el('input', { type: 'checkbox', checked: !!value, 'aria-label': label || '' });
      inp.onchange = () => onChange(inp.checked);
      return UI.el('span', { class: 'switch' }, inp, UI.el('i'));
    },
    chips(options, value, onChange) {
      const box = UI.el('div', { class: 'chips' });
      options.forEach(([v, t]) => box.appendChild(UI.el('button', { type: 'button', class: String(v) === String(value) ? 'on' : '', text: t, onclick: () => { box.querySelectorAll('button').forEach(b => b.classList.remove('on')); box.querySelector(`[data-v="${CSS.escape(String(v))}"]`).classList.add('on'); onChange(v); }, 'data-v': v })));
      return box;
    },
    async dialog(title, text, opts = {}) {
      const d = $('#dlg'); $('#dlgTitle').textContent = title; $('#dlgText').textContent = text || '';
      const inp = $('#dlgInput'); inp.hidden = !opts.input; inp.value = opts.value || ''; inp.type = opts.type || 'text'; inp.placeholder = opts.placeholder || '';
      $('#dlgOk').textContent = opts.ok || 'OK'; $('#dlgOk').className = 'btn' + (opts.danger ? ' danger' : '');
      d.returnValue = ''; d.showModal(); if (opts.input) setTimeout(() => inp.focus(), 30);
      await new Promise(r => d.addEventListener('close', r, { once: true }));
      if (d.returnValue !== 'ok') return null;
      return opts.input ? inp.value : true;
    },
  };
  Studio.UI = UI;

  /* ---------- préférences ---------- */
  const DEFAULTS = {
    lang: '', theme: 'light', bigText: false, reduceMotion: false, startPage: 'accueil', autosave: true,
    defAspect: '16:9', defRes: 1080, defFps: 30, defLook: 'naturel', defTrans: 'fade', photoDur: 3.5, snap: true, confirmDelete: true, tlZoom: 70,
    power: 'standard', cores: 0, autoLook: true, autoTitle: true, liveEdit: true, autoOnDrop: true,
    autoSpeak: false, voiceName: '', voiceRate: 1, voiceLang: '', enterSend: true,
    musicStyle: 'cinematique', musicVol: 0.7, videoVol: 1,
    bitrate: 'high', container: 'auto', fileName: '{titre}-PHD', cloudExport: false,
  };
  const Prefs = {
    data: Object.assign({}, DEFAULTS),
    load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} this.applyLook(); },
    get(k, d) { return k in this.data ? this.data[k] : d; },
    set(k, v) {
      this.data[k] = v; localStorage.setItem(KEY, JSON.stringify(this.data));
      if (['theme', 'bigText', 'reduceMotion'].includes(k)) this.applyLook();
      if (k === 'power' && Studio.Swarm) Studio.Swarm.setPower(v);
      clearTimeout(this.syncT); this.syncT = setTimeout(() => Studio.Auth && Studio.Auth.syncPrefs && Studio.Auth.syncPrefs(this.data), 1200);
      document.dispatchEvent(new CustomEvent('prefs', { detail: { k, v } }));
    },
    merge(o) { if (o && typeof o === 'object') { for (const k in o) if (k in DEFAULTS) this.data[k] = o[k]; localStorage.setItem(KEY, JSON.stringify(this.data)); this.applyLook(); } },
    applyLook() {
      const th = this.data.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : this.data.theme;
      document.documentElement.dataset.theme = th;
      document.documentElement.classList.toggle('big-text', !!this.data.bigText);
      document.documentElement.classList.toggle('reduce', !!this.data.reduceMotion);
      const tc = $('#themeColor'); if (tc) tc.content = th === 'dark' ? '#0c0d13' : '#ffffff';
      const tb = $('#themeBtn use'); if (tb) tb.setAttribute('href', th === 'dark' ? '#i-sun' : '#i-moon');
    },
    refreshVoices() { if (Settings.current === 'robot') Settings.render(); },
    DEFAULTS,
  };
  Studio.Prefs = Prefs;

  /* ---------- page Paramètres ---------- */
  const P = (k) => Prefs.get(k);
  const S = (k) => (v) => Prefs.set(k, v);
  const row = (title, desc, ctl, extra) => UI.el('div', { class: 'srow' + (extra || ''), 'data-search': (title + ' ' + (desc || '')).toLowerCase() },
    UI.el('div', { class: 'lbl' }, UI.el('b', { text: title }), desc ? UI.el('small', { text: desc }) : null), UI.el('div', { class: 'ctl' }, ctl));
  const btn = (txt, fn, cls) => UI.el('button', { type: 'button', class: 'btn ' + (cls || 'ghost sm'), text: txt, onclick: fn });
  const fmtBytes = b => b > 1073741824 ? (b / 1073741824).toFixed(2) + ' Go' : (b / 1048576).toFixed(1) + ' Mo';

  const SECTIONS = [
    { id: 'general', icon: 'gear', title: 'Général', desc: 'Langue, apparence et confort de lecture.', build: () => [
      row('Langue', 'Langue de l\'interface. Le robot, lui, répond dans la langue où tu lui parles.', UI.select(Object.entries(Studio.I18n.LANGS), Studio.I18n.lang, v => { Prefs.set('lang', v); Studio.App.setLang(v); })),
      row('Thème', 'Clair, sombre, ou selon ton appareil.', UI.chips([['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Automatique']], P('theme'), S('theme'))),
      row('Grand texte', 'Agrandit tous les textes du site.', UI.toggle(P('bigText'), S('bigText'))),
      row('Réduire les animations', 'Pour un site plus calme (accessibilité).', UI.toggle(P('reduceMotion'), S('reduceMotion'))),
      row('Page d\'ouverture', 'Ce que tu vois en ouvrant l\'application.', UI.select([['accueil', 'Accueil'], ['studio', 'Studio'], ['videos', 'Mes vidéos']], P('startPage'), S('startPage'))),
      row('Sauvegarde automatique', 'Garde ton montage en cours sur cet appareil, même si tu fermes la page.', UI.toggle(P('autosave'), S('autosave'))),
    ] },
    { id: 'montage', icon: 'scissors', title: 'Montage', desc: 'Réglages par défaut des nouveaux projets et de la timeline.', build: () => [
      row('Format par défaut', null, UI.select([['16:9', '16:9 · YouTube'], ['9:16', '9:16 · TikTok / Reels'], ['1:1', '1:1 · Carré'], ['4:5', '4:5 · Instagram']], P('defAspect'), S('defAspect'))),
      row('Qualité par défaut', null, UI.select([['720', '720p'], ['1080', '1080p Full HD'], ['1440', '1440p 2K'], ['2160', '2160p 4K']], P('defRes'), v => Prefs.set('defRes', +v))),
      row('Images par seconde', '60 i/s = plus fluide, fichier plus lourd.', UI.chips([[24, '24'], [30, '30'], [60, '60']], P('defFps'), v => Prefs.set('defFps', +v))),
      row('Style de couleurs par défaut', null, UI.select(Object.entries(Studio.Engine.LOOKS).map(([k, L]) => [k, L.label]), P('defLook'), S('defLook'))),
      row('Transition par défaut', 'Utilisée quand tu ajoutes un clip.', UI.select(Studio.App.TRANS_LIST(), P('defTrans'), S('defTrans'))),
      row('Durée des photos', 'En secondes, à l\'ajout.', UI.slider('', P('photoDur'), 1, 10, 0.5, S('photoDur'))),
      row('Aimantation', 'Les éléments s\'accrochent au début / à la fin des clips et à la tête de lecture.', UI.toggle(P('snap'), S('snap'))),
      row('Confirmer avant de supprimer', null, UI.toggle(P('confirmDelete'), S('confirmDelete'))),
    ] },
    { id: 'auto', icon: 'sparkles', title: 'Auto-montage', desc: 'L\'essaim de micro-agents qui analyse tes vidéos.', build: () => [
      row('Puissance', 'Standard : 100 000 agents sur des images 160×90. Max : 1 000 000 agents sur des images 320×180, plus précis mais plus long.', UI.chips([['standard', 'Standard · 100 000'], ['max', 'Max · 1 000 000']], P('power'), v => { Prefs.set('power', v); Studio.App.syncPower(); })),
      row('Cœurs du processeur', `Ton appareil en a ${navigator.hardwareConcurrency || '?'}. 0 = automatique. Pris en compte au prochain chargement.`, UI.slider('', P('cores'), 0, Math.max(2, navigator.hardwareConcurrency || 8), 1, S('cores'))),
      row('Choisir le style automatiquement', 'Passe en style Cinéma si le style est encore « Naturel ».', UI.toggle(P('autoLook'), S('autoLook'))),
      row('Montage automatique dès l\'ajout', 'Quand tu poses une vidéo ou une photo, le montage se lance tout seul et tu le regardes se faire.', UI.toggle(P('autoOnDrop'), S('autoOnDrop'))),
      row('Montage en direct', 'Montre chaque étape du montage professionnel (dérushage, bout-à-bout, étalonnage…). Désactive pour aller plus vite.', UI.toggle(P('liveEdit'), S('liveEdit'))),
      row('Titre automatique', 'Ajoute un titre et un texte de fin s\'il n\'y en a pas.', UI.toggle(P('autoTitle'), S('autoTitle'))),
      UI.el('p', { class: 'hint', text: 'Honnêtement : un « milliard de robots » n\'existe pas dans un navigateur. Ici, chaque micro-agent est une vraie petite tâche de calcul (une tranche d\'image) exécutée en parallèle sur tous les cœurs de ton appareil, et le compteur affiche le vrai nombre de tâches terminées.' }),
    ] },
    { id: 'robot', icon: 'bot', title: 'Robot', desc: 'Voix, langue et comportement du robot.', build: () => {
      const voices = (window.speechSynthesis ? speechSynthesis.getVoices() : []).map(v => [v.name, `${v.name} (${v.lang})`]);
      return [
        row('Lire les réponses à voix haute', 'Le robot parle après chaque réponse.', UI.toggle(P('autoSpeak'), S('autoSpeak'))),
        row('Voix', voices.length ? 'Les voix proviennent de ton appareil.' : 'Aucune voix trouvée sur cet appareil.', UI.select([['', 'Automatique (selon la langue)'], ...voices], P('voiceName'), S('voiceName'))),
        row('Vitesse de la voix', null, UI.slider('', P('voiceRate'), 0.6, 1.6, 0.05, S('voiceRate'))),
        row('Langue du micro', 'La langue dans laquelle tu parles au robot.', UI.select([['', 'Comme le site'], ['fr', 'Français'], ['ar', 'العربية / Darija'], ['es', 'Español'], ['en', 'English'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['tr', 'Türkçe']], P('voiceLang'), S('voiceLang'))),
        row('Entrée envoie le message', 'Sinon, Maj + Entrée.', UI.toggle(P('enterSend'), S('enterSend'))),
        row('Tester la voix', null, btn('▶ Écouter', () => Studio.Chat.TTS.speak({ fr: 'Bonjour, je suis le robot PHD.', en: 'Hello, I am the PHD robot.', es: 'Hola, soy el robot PHD.', ar: 'مرحبًا، أنا روبوت PHD.' }[Studio.I18n.lang], Studio.I18n.lang))),
        row('Effacer la conversation', null, btn('Effacer', () => { Studio.Chat.clear(); Studio.App.toast('Conversation effacée'); })),
      ];
    } },
    { id: 'audio', icon: 'music', title: 'Audio', desc: 'Musique et volumes par défaut.', build: () => [
      row('Ambiance musicale par défaut', null, UI.select([['cinematique', 'Cinématique'], ['chill', 'Chill'], ['pop', 'Pop'], ['epique', 'Épique'], ['lofi', 'Lo-fi']], P('musicStyle'), S('musicStyle'))),
      row('Volume de la musique', null, UI.slider('', P('musicVol'), 0, 1.5, 0.05, S('musicVol'))),
      row('Volume des vidéos', null, UI.slider('', P('videoVol'), 0, 1.5, 0.05, S('videoVol'))),
    ] },
    { id: 'export', icon: 'download', title: 'Export', desc: 'Qualité et fichiers produits.', build: () => [
      row('Débit vidéo', 'Plus haut = plus net, fichier plus lourd.', UI.chips([['standard', 'Standard'], ['high', 'Haute'], ['max', 'Maximale']], P('bitrate'), S('bitrate'))),
      row('Format de fichier', 'MP4 quand ton navigateur le permet (Safari, Chrome récent), sinon WebM.', UI.select([['auto', 'Automatique (MP4 si possible)'], ['webm', 'WebM']], P('container'), S('container'))),
      row('Nom du fichier', '{titre} et {date} sont remplacés.', (() => { const i = UI.el('input', { value: P('fileName'), maxlength: 60 }); i.onchange = () => Prefs.set('fileName', i.value || DEFAULTS.fileName); return i; })()),
      row('Sauvegarder chaque export dans mon compte', 'Nécessite un compte.', UI.toggle(P('cloudExport'), S('cloudExport'))),
    ] },
    { id: 'compte', icon: 'lock', title: 'Compte & sécurité', desc: 'Profil, mot de passe, données personnelles.', build: () => Studio.Auth.settingsRows(row, btn) },
    { id: 'stockage', icon: 'folder', title: 'Stockage', desc: 'Ce qui est gardé sur cet appareil et dans ton compte.', build: () => {
      const out = [];
      let local = 0; try { for (const k in localStorage) if (k.startsWith('phd')) local += (localStorage.getItem(k) || '').length * 2; } catch (e) {}
      out.push(row('Sur cet appareil', `Préférences, projet en cours, remarques : ${fmtBytes(local)}. Tes vidéos ne quittent jamais ton appareil sauf si tu les sauvegardes dans ton compte.`,
        btn('Vider', async () => { if (await UI.dialog('Vider les données locales ?', 'Le projet en cours, les remarques et les préférences de cet appareil seront effacés.', { ok: 'Vider', danger: true })) { Object.keys(localStorage).filter(k => k.startsWith('phd')).forEach(k => localStorage.removeItem(k)); location.reload(); } })));
      if (navigator.storage && navigator.storage.estimate) {
        const r = row('Espace du navigateur', 'Calcul…', UI.el('span'));
        navigator.storage.estimate().then(e => { r.querySelector('small').textContent = `${fmtBytes(e.usage || 0)} utilisés sur ${fmtBytes(e.quota || 0)} disponibles.`; });
        out.push(r);
      }
      const cl = row('Dans ton compte', Studio.Auth.user ? 'Calcul…' : 'Connecte-toi pour sauvegarder tes vidéos.', Studio.Auth.user ? btn('Voir mes vidéos', () => (location.hash = '#videos')) : btn('Se connecter', () => (location.hash = '#compte')));
      if (Studio.Auth.user) Studio.Auth.api('api/media').then(j => { cl.querySelector('small').textContent = `${fmtBytes(j.used)} sur ${fmtBytes(j.quota)} · fichiers jusqu'à ${fmtBytes(j.maxFile)}.`; }).catch(() => { cl.querySelector('small').textContent = 'Indisponible.'; });
      out.push(cl);
      return out;
    } },
    { id: 'raccourcis', icon: 'keyboard', title: 'Raccourcis clavier', desc: 'Pour aller plus vite dans le Studio.', build: () => [
      ['Espace', 'Lecture / pause'], ['← / →', 'Reculer / avancer d\'1 image (Maj : 1 seconde)'], ['S', 'Diviser le clip à la tête de lecture'], ['D', 'Dupliquer le clip'], ['Suppr', 'Supprimer le clip ou le texte sélectionné'],
      ['Ctrl + Z', 'Annuler'], ['Ctrl + Maj + Z / Ctrl + Y', 'Rétablir'], ['T', 'Ajouter un texte'], ['F', 'Plein écran'], ['Début / Fin', 'Aller au début / à la fin'], ['Ctrl + S', 'Sauvegarder le projet'], ['Ctrl + E', 'Exporter'],
    ].map(([k, d]) => row(d, null, UI.el('span', { class: 'kbd', text: k }))) },
    { id: 'serveur', icon: 'server', title: 'Serveur', desc: 'L\'état des services en ligne du site.', build: () => {
      const list = UI.el('div', { class: 'srv-list' }, UI.el('div', { text: 'Chargement…' }));
      const lat = UI.el('small', { class: 'muted', text: '' });
      const box = UI.el('div', { class: 'srv' }, UI.el('img', { src: 'icons/server.svg', alt: 'Serveur Studio PHD' }), UI.el('div', {}, list, lat, UI.el('p'), btn('Actualiser', () => fill())));
      const fill = async () => {
        const st = await Studio.App.status(true); list.textContent = '';
        const item = (ok, label) => list.appendChild(UI.el('div', {}, UI.el('span', { class: 'dot ' + (ok ? 'ok' : 'off') }), label));
        if (!st) { item(false, 'Serveur injoignable : mode local (tout le montage marche quand même)'); lat.textContent = ''; return; }
        item(st.online, 'Serveur en ligne'); item(st.database, 'Base de données (comptes)'); item(st.storage, 'Stockage des vidéos');
        item(!!st.ai, st.ai === 'claude' ? 'Robot : Claude (Anthropic)' : st.ai ? 'Robot : IA Cloudflare' : 'Robot : mode local');
        item(st.voice, 'Reconnaissance vocale serveur'); item(st.email, 'E-mails (mot de passe oublié)'); item(st.google, 'Connexion Google'); item(st.apple, 'Connexion Apple');
        lat.textContent = `Temps de réponse : ${st.rtt} ms · ${new Date(st.time).toLocaleString()}`;
      };
      fill();
      return [box];
    } },
    { id: 'remarques', icon: 'chat', title: 'Remarques', desc: 'Ce que tu as dit au robot sur tes vidéos et sur le site.', build: () => {
      const list = UI.el('div', { class: 'list' });
      const fb = Studio.Chat.feedback();
      if (!fb.length) list.appendChild(UI.el('p', { class: 'muted', text: 'Aucune remarque pour l\'instant. Ouvre le robot et dis ce que tu penses !' }));
      fb.slice(0, 50).forEach(f => list.appendChild(UI.el('div', { class: 'item' }, UI.el('div', {}, UI.el('small', { class: 'muted', text: new Date(f.date).toLocaleString() }), UI.el('div', { text: f.text }), f.applied && f.applied.length ? UI.el('small', { class: 'muted', text: '✓ ' + f.applied.join(', ') }) : null))));
      const tok = UI.el('input', { type: 'password', placeholder: 'Jeton administrateur', autocomplete: 'off' });
      const srv = UI.el('div', { class: 'list' });
      return [list, row('Administration', 'Lire les remarques de tous les visiteurs (jeton ADMIN_TOKEN du serveur).', UI.el('div', { style: 'display:flex;gap:8px;width:100%' }, tok, btn('Charger', async () => {
        srv.textContent = 'Chargement…';
        try { const r = await fetch('api/feedback', { headers: { authorization: 'Bearer ' + tok.value } }); if (!r.ok) throw new Error(r.status === 401 ? 'Jeton refusé' : 'Serveur indisponible'); const j = await r.json(); srv.textContent = '';
          if (!j.items.length) srv.textContent = 'Aucune remarque.';
          j.items.forEach(f => srv.appendChild(UI.el('div', { class: 'item' }, UI.el('div', {}, UI.el('small', { class: 'muted', text: new Date(f.created_at).toLocaleString() }), UI.el('div', { text: f.text }))))); }
        catch (e) { srv.textContent = e.message; }
      }))), srv];
    } },
    { id: 'apropos', icon: 'info', title: 'À propos', desc: '', build: () => [
      row('Version', null, UI.el('span', { text: 'Studio PHD 2.0' })),
      row('Confidentialité', 'Le montage se fait entièrement dans ton navigateur. Rien n\'est envoyé sauf : les messages au robot (pour qu\'il réponde), les messages vocaux si ton navigateur ne sait pas les transcrire, et ce que tu choisis de sauvegarder dans ton compte.', UI.el('span')),
      row('Médias de la galerie', 'Créés par le code du studio : libres d\'utilisation, même commerciale.', UI.el('span')),
      row('Installer l\'application', 'Sur téléphone : menu du navigateur → « Ajouter à l\'écran d\'accueil ». Sur ordinateur : bouton « Installer » en haut.', UI.el('span')),
    ] },
  ];

  const Settings = {
    current: 'general',
    SECTIONS,
    init() {
      const nav = $('#setNav');
      SECTIONS.forEach(s => nav.appendChild(UI.el('button', { type: 'button', 'data-sec': s.id, onclick: () => this.go(s.id) }, UI.icon(s.icon), s.title)));
      $('#setSearch').addEventListener('input', e => this.filter(e.target.value));
    },
    go(id) { this.current = SECTIONS.some(s => s.id === id) ? id : 'general'; $('#setSearch').value = ''; this.render(); },
    render(all) {
      const body = $('#setBody'); body.textContent = '';
      document.querySelectorAll('#setNav button').forEach(b => b.classList.toggle('on', !all && b.dataset.sec === this.current));
      (all ? SECTIONS : SECTIONS.filter(s => s.id === this.current)).forEach(s => {
        let rows; try { rows = s.build(); } catch (e) { console.error(e); rows = [UI.el('p', { class: 'muted', text: 'Indisponible.' })]; }
        body.appendChild(UI.el('section', { class: 'set-sec', id: 'sec-' + s.id }, UI.el('h2', {}, UI.icon(s.icon), s.title), s.desc ? UI.el('p', { class: 'desc', text: s.desc }) : null, rows));
      });
    },
    filter(q) {
      q = q.trim().toLowerCase();
      if (!q) { this.render(); return; }
      this.render(true);
      document.querySelectorAll('#setBody .srow').forEach(r => { r.hidden = !(r.dataset.search || '').includes(q); });
      document.querySelectorAll('#setBody .set-sec').forEach(s => { s.hidden = !s.querySelector('.srow:not([hidden])'); });
    },
  };
  Studio.Settings = Settings;
  Prefs.load();
})();
