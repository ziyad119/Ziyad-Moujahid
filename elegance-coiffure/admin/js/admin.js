/* =========================================================================
   ELEGANCE COIFFURE — Espace gérant (réservations en temps réel)
   ========================================================================= */
(() => {
  'use strict';
  const C = window.EC_CONFIG, S = window.SALON;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const KEY = 'ec_admin_session', KEY_EMAIL = 'ec_admin_email';
  const ADDRESS = '68, Rue Omar Alhas, Tanger';
  // stockage protégé : si le navigateur bloque le stockage, l'espace gérant fonctionne quand même (session non mémorisée)
  const st = (area) => ({
    get: (k) => { try { return window[area].getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { window[area].setItem(k, v); } catch (_) { /* stockage bloqué */ } },
    del: (k) => { try { window[area].removeItem(k); } catch (_) { /* stockage bloqué */ } }
  });
  const LS = st('localStorage'), SS = st('sessionStorage');
  LS.del('ec_admin_code'); SS.del('ec_admin_code');   // ancien système (code d'accès)

  let token = LS.get(KEY) || SS.get(KEY) || '';
  let items = [], known = new Set(), firstLoad = true, channel = null, rtOk = false, pollTimer = null, audio = null, started = false;
  let fStatus = 'active', fWhen = 'upcoming', q = '';
  let soundOn = LS.get('ec_sound') !== '0';

  /* ---------------------------------------------------------------- utils */
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => dayKey(new Date());
  const toDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fmtDur = (m) => { if (!m) return ''; const h = Math.floor(m / 60), mm = m % 60; return h ? `${h} h${mm ? ' ' + pad(mm) : ''}` : `${mm} min`; };
  const fmtMoney = (n) => (n || 0).toLocaleString('fr-FR');
  const normPhone = (v) => String(v || '').replace(/[^\d+]/g, '');
  const validPhone = (v) => /^(\+212|00212|0)[5-7]\d{8}$/.test(normPhone(v)) || /^\+\d{8,15}$/.test(normPhone(v));
  const prettyPhone = (v) => {
    const n = normPhone(v);
    if (/^0\d{9}$/.test(n)) return n.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');
    if (/^\+212\d{9}$/.test(n)) return n.replace(/^\+212(\d)(\d{2})(\d{2})(\d{2})(\d{2})/, '+212 $1 $2 $3 $4 $5');
    return n;
  };
  const typingPhone = (v) => {
    const n = normPhone(v);
    if (/^0\d*$/.test(n) && n.length <= 10) return n.replace(/^(\d{2})(\d{0,2})(\d{0,2})(\d{0,2})(\d{0,2}).*/, (_, a, b, c, d, e) => [a, b, c, d, e].filter(Boolean).join(' '));
    return v;
  };
  const waNumber = (v) => { const n = normPhone(v); return n.startsWith('+') ? n.slice(1) : n.startsWith('00') ? n.slice(2) : n.startsWith('0') ? '212' + n.slice(1) : n; };
  const dayLabel = (k) => {
    if (!k) return 'Sans date';
    const t0 = toDate(today()), d = toDate(k), diff = Math.round((d - t0) / 864e5);
    if (diff === 0) return "Aujourd'hui";
    if (diff === 1) return 'Demain';
    if (diff === -1) return 'Hier';
    return cap(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
  };

  async function rpc(fn, body) {
    const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/${fn}`, {
      method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  // appel « gérant » : ajoute le jeton ; si la session a expiré on revient à l'écran de connexion
  async function adminRpc(fn, body = {}) {
    const res = await rpc(fn, { p_token: token, ...body });
    if (res && res.ok === false && res.error === 'auth') { sessionExpired(); throw new Error('auth'); }
    return res;
  }

  /* ---------------------------------------------------------------- application installable */
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone()) document.documentElement.classList.add('is-standalone');
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const sheet = $('#install-sheet');
  let deferredPrompt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
  addEventListener('appinstalled', () => { deferredPrompt = null; document.documentElement.classList.add('is-standalone'); closeSheet(); });
  function openSheet() {
    sheet.classList.toggle('is-ios', isIOS);
    sheet.hidden = false;
    $('[data-close].btn', sheet).focus({ preventScroll: true });
  }
  function closeSheet() { sheet.hidden = true; }
  $$('.js-install').forEach((b) => b.addEventListener('click', async () => {
    $('#dropdown').hidden = true;
    if (deferredPrompt) {
      const p = deferredPrompt; deferredPrompt = null;
      try { p.prompt(); await p.userChoice; } catch (_) { openSheet(); }
      return;
    }
    openSheet();
  }));
  $$('[data-close]', sheet).forEach((el) => el.addEventListener('click', closeSheet));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // clic sur une notification → la carte de la réservation est mise en avant
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'focus' && e.data.id) focusCard(e.data.id); });
  }

  /* ---------------------------------------------------------------- toasts, son, notifications */
  function toast(title, text, opts = {}) {
    const el = document.createElement('div');
    el.className = 'toast' + (opts.plain ? ' toast--plain' : '');
    el.innerHTML = `<i>${opts.icon || '✦'}</i><div><b>${esc(title)}</b>${text ? `<small>${esc(text)}</small>` : ''}${
      opts.action ? `<a class="toast__btn" href="${esc(opts.action.href)}" target="_blank" rel="noopener">${esc(opts.action.label)}</a>` : ''}</div>`;
    const close = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 400); };
    el.addEventListener('click', () => { close(); opts.onClick && opts.onClick(); });
    $('#toasts').prepend(el);
    setTimeout(close, opts.duration || 7000);
  }
  function chime() {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const now = audio.currentTime;
      [[880, 0], [1318.5, .16], [1760, .32]].forEach(([f, t]) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, now + t); g.gain.linearRampToValueAtTime(.22, now + t + .02); g.gain.exponentialRampToValueAtTime(.0001, now + t + .6);
        o.connect(g).connect(audio.destination); o.start(now + t); o.stop(now + t + .65);
      });
    } catch (_) { /* audio indisponible */ }
  }
  async function osNotify(it) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const title = 'Nouvelle réservation ✨';
    const opt = {
      body: `${prettyPhone(it.telephone)}${it.nom ? ' · ' + it.nom : ''}\n${(it.services || []).join(', ')}\n${dayLabel(it.date)}${it.heure ? ' à ' + it.heure : ''}`,
      icon: 'assets/icons/icon-192.png', badge: 'assets/icons/icon-192.png', tag: String(it.id), data: { id: it.id }
    };
    // Android / application installée : seules les notifications du service worker sont autorisées
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg && reg.showNotification) { await reg.showNotification(title, opt); return; }
    } catch (_) { /* on tente la méthode classique */ }
    try {
      const n = new Notification(title, opt);
      n.onclick = () => { window.focus(); focusCard(it.id); n.close(); };
    } catch (_) { /* notifications indisponibles : le son et le toast restent */ }
  }
  function updateNotifBtn() {
    const b = $('#btn-notif');
    const on = 'Notification' in window && Notification.permission === 'granted';
    b.classList.toggle('is-off', !on);
    b.title = on ? 'Notifications activées' : 'Activer les notifications du navigateur';
  }
  $('#btn-notif').addEventListener('click', async () => {
    if (!('Notification' in window)) {
      return isIOS && !standalone()
        ? toast('Sur iPhone : installez d\'abord l\'app', 'Menu ⋯ → « Installer l\'app », ouvrez-la depuis l\'icône, puis touchez 🔔.', { plain: true, icon: '📲', duration: 9000, onClick: openSheet })
        : toast('Notifications non disponibles', 'Ce navigateur ne les gère pas. Le son et les alertes à l\'écran restent actifs.', { plain: true, icon: 'ℹ' });
    }
    const p = await Notification.requestPermission();
    updateNotifBtn();
    toast(p === 'granted' ? 'Notifications activées' : 'Notifications refusées', p === 'granted' ? 'Vous serez alerté même si l\'onglet est en arrière-plan.' : 'Vous pouvez les autoriser dans les réglages du navigateur.', { plain: true, icon: '🔔' });
  });
  const updateSoundBtn = () => { $('#btn-sound').textContent = soundOn ? '🔊' : '🔇'; $('#btn-sound').classList.toggle('is-off', !soundOn); };
  $('#btn-sound').addEventListener('click', () => { soundOn = !soundOn; LS.set('ec_sound', soundOn ? '1' : '0'); updateSoundBtn(); if (soundOn) chime(); });

  function setLive(state) {
    const el = $('#live');
    el.className = 'live' + (state === 'on' ? ' is-on' : state === 'off' ? ' is-off' : '');
    $('span', el).textContent = state === 'on' ? 'En direct' : state === 'off' ? 'Hors ligne' : 'Actualisation auto';
  }

  /* ---------------------------------------------------------------- connexion */
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
  const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  const views = { login: $('#v-login'), forgot: $('#v-forgot'), reset: $('#v-reset') };
  function showView(name, msg) {
    Object.entries(views).forEach(([k, v]) => { v.hidden = k !== name; });
    const v = views[name];
    $$('.login__err', v).forEach((x) => { x.textContent = ''; });
    if (msg) $('.login__err', v).textContent = msg;
    if (name === 'forgot') { $('#f-email').value = $('#l-email').value.trim() || LS.get(KEY_EMAIL) || ''; $('.login__sent', v).hidden = true; }
    const first = $('input:not([type=checkbox])', v);
    if (first && matchMedia('(pointer: fine)').matches) setTimeout(() => (first.value && $('input[type=password]', v) ? $('input[type=password]', v) : first).focus(), 60);
  }
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
  // œil : afficher / masquer le mot de passe
  document.addEventListener('click', (e) => {
    const eye = e.target.closest('.pw__eye'); if (!eye) return;
    const inp = $('input', eye.parentElement), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    eye.classList.toggle('is-on', show);
    eye.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    inp.focus();
  });
  function saveSession(tok, email, remember) {
    token = tok;
    LS.del(KEY); SS.del(KEY);
    (remember ? LS : SS).set(KEY, tok);
    if (email) LS.set(KEY_EMAIL, email);
  }
  function clearSession() { token = ''; LS.del(KEY); SS.del(KEY); }
  function sessionExpired() {
    clearSession(); clearInterval(pollTimer);
    $('#login').classList.remove('is-out'); document.body.classList.add('locked');
    showView('login', 'Votre session a expiré. Reconnectez-vous.');
  }
  const adminUrl = () => (/^https?:$/.test(location.protocol) ? location.origin + location.pathname : null);

  // 1. se connecter
  views.login.addEventListener('submit', async (e) => {
    e.preventDefault();
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (_) {}
    const email = $('#l-email').value.trim().toLowerCase(), pass = $('#l-pass').value, err = $('.login__err', views.login);
    err.textContent = '';
    if (!isEmail(email)) { err.textContent = 'Entrez une adresse e-mail valide.'; $('#l-email').focus(); return shake(views.login); }
    if (!pass) { err.textContent = 'Entrez votre mot de passe.'; $('#l-pass').focus(); return shake(views.login); }
    const btn = $('button[type=submit]', views.login); btn.disabled = true; btn.textContent = 'Connexion…';
    let res;
    try { res = await rpc('ec_admin_login', { p_email: email, p_password: pass, p_remember: $('#remember').checked, p_url: adminUrl() }); }
    catch (_) { res = { ok: false, error: 'network' }; }
    btn.disabled = false; btn.textContent = 'Se connecter';
    if (!res.ok) {
      err.textContent = {
        bad_login: 'E-mail ou mot de passe incorrect.',
        locked: 'Trop d\'essais. Réessayez dans 15 minutes, ou utilisez « Mot de passe oublié ».',
        network: 'Connexion impossible. Vérifiez internet.'
      }[res.error] || 'Erreur, réessayez.';
      $('#l-pass').select();
      return shake(views.login);
    }
    saveSession(res.token, res.email, $('#remember').checked);
    $('#l-pass').value = '';
    loadAndStart();
  });

  // 2. mot de passe oublié → e-mail avec lien
  let forgotCooldown = 0;
  views.forgot.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#f-email').value.trim().toLowerCase(), err = $('.login__err', views.forgot), sent = $('.login__sent', views.forgot);
    err.textContent = ''; sent.hidden = true;
    if (!isEmail(email)) { err.textContent = 'Entrez une adresse e-mail valide.'; $('#f-email').focus(); return shake(views.forgot); }
    if (Date.now() < forgotCooldown) { err.textContent = 'Patientez quelques secondes avant de redemander un lien.'; return; }
    const btn = $('button[type=submit]', views.forgot); btn.disabled = true; btn.textContent = 'Envoi…';
    let res;
    try {
      const r = await fetch(`${C.supabaseUrl}/functions/v1/ec-forgot-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.supabaseKey }, body: JSON.stringify({ email })
      });
      res = await r.json().catch(() => ({ ok: false, error: 'server' }));
    } catch (_) { res = { ok: false, error: 'network' }; }
    btn.disabled = false;
    if (res.ok) { btn.textContent = 'Renvoyer le lien'; sent.hidden = false; LS.set(KEY_EMAIL, email); forgotCooldown = Date.now() + 30000; return; }
    btn.textContent = 'Recevoir le lien';
    err.textContent = {
      email: 'Adresse e-mail invalide.',
      mail_not_configured: 'L\'envoi des e-mails n\'est pas encore activé pour ce site. Contactez WEBZIYA.',
      network: 'Connexion impossible. Vérifiez internet.'
    }[res.error] || 'Envoi impossible pour le moment. Réessayez dans quelques minutes.';
  });

  // 3. lien reçu par e-mail → nouveau mot de passe
  let resetTok = new URLSearchParams(location.search).get('reset') || '';
  async function openReset() {
    history.replaceState(null, '', location.pathname);   // le lien ne reste pas dans l'historique
    showView('reset');
    const sub = $('#reset-for'), form = views.reset;
    $$('input, button[type=submit]', form).forEach((x) => { x.disabled = true; });
    let res;
    try { res = await rpc('ec_check_reset', { p_reset: resetTok }); } catch (_) { res = { ok: false, error: 'network' }; }
    if (res.ok) {
      sub.innerHTML = `Pour le compte <b>${esc(res.email)}</b>. Choisissez un mot de passe d'au moins 8 caractères.`;
      $$('input, button[type=submit]', form).forEach((x) => { x.disabled = false; });
      if (matchMedia('(pointer: fine)').matches) $('#r-pass').focus();
    } else {
      sub.textContent = res.error === 'network' ? 'Connexion impossible. Vérifiez internet puis rouvrez le lien.' : 'Ce lien a expiré ou a déjà été utilisé.';
      $('#reset-again').hidden = res.error === 'network';
    }
  }
  views.reset.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = $('#r-pass').value, p2 = $('#r-pass2').value, err = $('.login__err', views.reset);
    err.textContent = '';
    if (p1.length < 8) { err.textContent = 'Le mot de passe doit contenir au moins 8 caractères.'; $('#r-pass').focus(); return shake(views.reset); }
    if (p1 !== p2) { err.textContent = 'Les deux mots de passe ne sont pas identiques.'; $('#r-pass2').focus(); return shake(views.reset); }
    const btn = $('button[type=submit]', views.reset); btn.disabled = true; btn.textContent = 'Enregistrement…';
    let res;
    try { res = await rpc('ec_admin_reset_password', { p_reset: resetTok, p_new: p1, p_remember: true }); } catch (_) { res = { ok: false, error: 'network' }; }
    btn.disabled = false; btn.textContent = 'Enregistrer et me connecter';
    if (!res.ok) {
      err.textContent = { invalid_link: 'Ce lien a expiré ou a déjà été utilisé.', short: 'Le mot de passe doit contenir au moins 8 caractères.', network: 'Connexion impossible. Vérifiez internet.' }[res.error] || 'Erreur, réessayez.';
      if (res.error === 'invalid_link') $('#reset-again').hidden = false;
      return shake(views.reset);
    }
    resetTok = '';
    saveSession(res.token, res.email, true);
    $('#r-pass').value = $('#r-pass2').value = '';
    await loadAndStart();
    toast('Mot de passe modifié', 'Vous êtes connecté. Les autres appareils devront se reconnecter.', { plain: true, icon: '🔑', duration: 6000 });
  });

  function logout() {
    if (token) rpc('ec_admin_logout', { p_token: token }).catch(() => {});
    clearSession();
    setTimeout(() => location.reload(), 150);
  }

  async function loadAndStart() {
    let res;
    try { res = await rpc('ec_admin_list', { p_token: token }); }
    catch (_) { showView('login', 'Connexion impossible. Vérifiez internet.'); return; }
    if (!res.ok) { clearSession(); showView('login', res.error === 'auth' ? 'Votre session a expiré. Reconnectez-vous.' : ''); return; }
    start(res);
  }

  function boot() {
    updateNotifBtn(); updateSoundBtn();
    $('#l-email').value = LS.get(KEY_EMAIL) || '';
    document.body.classList.add('locked');
    if (resetTok) return openReset();
    if (!token) return showView('login');
    loadAndStart();
  }

  function start(res) {
    $('#login').classList.add('is-out'); document.body.classList.remove('locked');
    $('#who').textContent = res.email ? 'Connecté : ' + res.email : '';
    channel = res.channel;
    applyData(res.items);
    if (started) { schedulePoll(); return; }
    started = true;
    connectRealtime();
    schedulePoll();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && token) refresh(); });
    addEventListener('online', () => token && refresh());
  }

  /* ---------------------------------------------------------------- données & temps réel */
  let refreshing = false, again = false;
  async function refresh() {
    if (!token) return;
    if (refreshing) { again = true; return; }
    refreshing = true;
    try {
      const res = await adminRpc('ec_admin_list');
      if (!res.ok) return;
      applyData(res.items);
      setLive(rtOk ? 'on' : 'poll');
    } catch (e) { if (e.message !== 'auth') setLive('off'); }
    finally { refreshing = false; if (again) { again = false; refresh(); } }
  }
  function schedulePoll() {
    clearInterval(pollTimer);
    pollTimer = setInterval(refresh, rtOk ? 30000 : 8000);   // filet de sécurité si le temps réel est coupé
  }
  function connectRealtime() {
    if (!window.supabase || !channel) { setLive('poll'); return; }
    const client = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
    let t = null;
    client.channel(channel, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'change' }, () => { clearTimeout(t); t = setTimeout(refresh, 250); })
      .subscribe((status) => {
        rtOk = status === 'SUBSCRIBED';
        setLive(rtOk ? 'on' : 'poll');
        schedulePoll();
        if (rtOk) refresh();
      });
  }

  function applyData(list) {
    const fresh = firstLoad ? [] : list.filter((x) => !known.has(x.id));
    known = new Set(list.map((x) => x.id));
    items = list;
    render();
    fresh.forEach((it) => {
      if (it.source !== 'site') return;
      chime(); osNotify(it);
      toast('Nouvelle réservation', `${prettyPhone(it.telephone)}${it.nom ? ' · ' + it.nom : ''} — ${(it.services || []).join(', ')} — ${dayLabel(it.date)}${it.heure ? ' ' + it.heure : ''}`, { onClick: () => focusCard(it.id), duration: 12000 });
      flash(it.id);
      $('.kpi--alert strong').classList.remove('bump'); void $('.kpi--alert').offsetWidth; $('.kpi--alert strong').classList.add('bump');
    });
    firstLoad = false;
  }

  /* ---------------------------------------------------------------- rendu */
  function filtered() {
    const tk = today(), qq = q.toLowerCase(), qd = q.replace(/\D/g, '');
    return items.filter((b) => {
      if (fStatus === 'active' && b.status === 'ko') return false;
      if (!['active', 'all'].includes(fStatus) && b.status !== fStatus) return false;
      if (fWhen === 'upcoming' && b.date && b.date < tk) return false;
      if (fWhen === 'today' && b.date !== tk) return false;
      if (fWhen === 'past' && !(b.date && b.date < tk)) return false;
      if (q) {
        const hay = [b.nom, b.ref, b.message, ...(b.services || [])].join(' ').toLowerCase();
        const phoneHit = qd.length >= 3 && normPhone(b.telephone).replace(/\D/g, '').includes(qd.replace(/^0/, ''));
        if (!hay.includes(qq) && !phoneHit) return false;
      }
      return true;
    }).sort((a, b) => {
      const ka = (a.date || '9999') + (a.heure || ''), kb = (b.date || '9999') + (b.heure || '');
      return fWhen === 'past' ? kb.localeCompare(ka) : ka.localeCompare(kb);
    });
  }

  function render() {
    const tk = today();
    const kNew = items.filter((b) => b.status === 'new').length;
    $('#k-today').textContent = items.filter((b) => b.date === tk && b.status !== 'ko').length;
    $('#k-new').textContent = kNew;
    $('.kpi--alert').classList.toggle('has-new', kNew > 0);
    $('#k-ok').textContent = items.filter((b) => b.status === 'ok' && (!b.date || b.date >= tk)).length;
    $('#k-ca').textContent = fmtMoney(items.filter((b) => b.status === 'ok').reduce((a, b) => a + (b.prix || 0), 0));
    document.title = (kNew ? `(${kNew}) ` : '') + 'Réservations — Elegance Coiffure';

    const list = filtered();
    if (!list.length) {
      $('#list').innerHTML = `<div class="empty"><h3>${items.length ? 'Aucun résultat' : 'Aucune réservation pour l\'instant'}</h3>
        <p>${items.length ? 'Changez les filtres ou la recherche.' : 'Les demandes du site apparaîtront ici en direct, avec un son et une notification.'}</p>
        <button class="btn btn--gold" data-act="open-add">＋ Ajouter une réservation</button></div>`;
      return;
    }
    let html = '', cur = null;
    list.forEach((b) => {
      const k = b.date || '';
      if (k !== cur) {
        cur = k;
        const n = list.filter((x) => (x.date || '') === k).length;
        html += `<div class="day-head"><h3>${esc(dayLabel(k))}</h3><span>${n} rendez-vous</span></div>`;
      }
      html += card(b);
    });
    $('#list').innerHTML = html;
  }

  // ---- messages WhatsApp pré-remplis, dans la langue choisie par la cliente sur le site
  //   ok  → « demande acceptée »   ko → créneau indisponible   new → simple prise de contact
  function waMessage(b) {
    const first = b.nom ? b.nom.trim().split(/\s+/)[0] : '';
    const d = b.date ? new Date(b.date + 'T12:00') : null;
    const lines = (arr) => arr.filter((x) => x !== null).join('\n');
    if (b.langue === 'ar') {
      const arNames = (b.serviceIds || []).map((id) => { const s = S.services.find((x) => x.id === id); return s ? s.ar[0] : ''; }).filter(Boolean);
      const names = arNames.length ? arNames : (b.services || []);
      const day = d ? d.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
      const when = day ? `${day}${b.heure ? ' على الساعة ⁦' + b.heure + '⁩' : ''}` : '';
      const hi = first ? `مرحباً ${first}` : 'مرحباً';
      if (b.status === 'ok') return lines([`${hi} ✨`, 'تم قبول طلب موعدك في Elegance Coiffure ✅', '',
        when ? `📅 ${when}` : null, names.length ? `💇‍♀️ ${names.join('، ')}` : null, `📍 ${ADDRESS}`, '', `في انتظارك! (المرجع ${b.ref})`]);
      if (b.status === 'ko') return lines([`${hi}،`, `نعتذر، الموعد المطلوب في Elegance Coiffure${when ? ' (' + when + ')' : ''} غير متاح.`,
        'هل يناسبك وقت آخر؟ يكفي أن تردّي على هذه الرسالة 🙏', `(المرجع ${b.ref})`]);
      return lines([`${hi}، معك Elegance Coiffure 👋`, `توصلنا بطلب موعدك${when ? ' ' + when : ''}.`, `(المرجع ${b.ref})`]);
    }
    const day = d ? cap(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) : '';
    const when = day ? `${day}${b.heure ? ' à ' + b.heure : ''}` : '';
    const hi = first ? `Bonjour ${first}` : 'Bonjour';
    const names = b.services || [];
    if (b.status === 'ok') return lines([`${hi} ✨`, 'Votre demande de rendez-vous chez Elegance Coiffure est acceptée ✅', '',
      when ? `📅 ${when}` : null, names.length ? `💇‍♀️ ${names.join(', ')}` : null, `📍 ${ADDRESS}`, '', `À très vite ! (Réf. ${b.ref})`]);
    if (b.status === 'ko') return lines([`${hi},`, `Nous sommes désolés : le créneau demandé chez Elegance Coiffure${when ? ' (' + when.charAt(0).toLowerCase() + when.slice(1) + ')' : ''} n'est pas disponible.`,
      'Souhaitez-vous un autre horaire ? Répondez simplement à ce message 🙏', `(Réf. ${b.ref})`]);
    return lines([`${hi}, ici Elegance Coiffure 👋`, `Nous avons bien reçu votre demande de rendez-vous${when ? ' du ' + when.charAt(0).toLowerCase() + when.slice(1) : ''}.`, `(Réf. ${b.ref})`]);
  }
  const waUrl = (b) => `https://wa.me/${waNumber(b.telephone)}?text=${encodeURIComponent(waMessage(b))}`;

  function card(b) {
    const status = { new: '<span class="tag tag--new">À traiter</span>', ok: '<span class="tag tag--ok">Confirmée</span>', ko: '<span class="tag tag--ko">Annulée</span>' }[b.status];
    const src = b.source === 'admin' ? '<span class="tag tag--src">Ajoutée au salon</span>' : '<span class="tag tag--src">Site web</span>';
    const received = new Date(b.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return `<article class="card is-${b.status}" id="c-${b.id}">
      <div class="when"><b>${esc(b.heure || '—')}</b><small>${esc(fmtDur(b.duree) || 'durée ?')}</small></div>
      <div class="who">
        <a class="phone" href="tel:${esc(normPhone(b.telephone))}">${esc(prettyPhone(b.telephone))}</a>
        <span class="name ${b.nom ? '' : 'is-empty'}">${esc(b.nom || 'Nom non renseigné')}</span>
        <div class="meta">${status}${b.premiere_visite ? '<span class="tag tag--first">1re visite</span>' : ''}${src}</div>
      </div>
      <div class="what">${(b.services || []).map(esc).join(' · ') || '<span style="color:var(--muted)">Prestation à définir</span>'}
        <em>${b.prix ? 'dès ' + fmtMoney(b.prix) + ' DH · ' : ''}Réf. ${esc(b.ref)} · reçue le ${received}</em>
        ${b.message ? `<q>${esc(b.message)}</q>` : ''}</div>
      <div class="actions">
        <a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="${esc(waUrl(b))}" title="Écrire à la cliente sur WhatsApp">WhatsApp</a>
        <a class="btn btn--sm" href="tel:${esc(normPhone(b.telephone))}">Appeler</a>
        ${b.status !== 'ok' ? `<button class="btn btn--sm btn--dark" data-act="ok" data-id="${b.id}" title="Confirme et ouvre WhatsApp avec le message « demande acceptée »">✓ Confirmer</button>` : ''}
        ${b.status !== 'ko' ? `<button class="btn btn--sm" data-act="ko" data-id="${b.id}">Annuler</button>` : ''}
        <button class="btn btn--sm" data-act="del" data-id="${b.id}" title="Supprimer" aria-label="Supprimer">✕</button>
      </div>
    </article>`;
  }

  function flash(id) { const el = $('#c-' + id); if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }
  function focusCard(id) {
    if (!$('#c-' + id)) { fStatus = 'all'; fWhen = 'any'; q = ''; $('#q').value = ''; syncSeg(); render(); }
    const el = $('#c-' + id); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); flash(id); }
  }

  /* ---------------------------------------------------------------- actions */
  // ouvre WhatsApp pendant le clic (sinon le navigateur bloque la fenêtre)
  function openWa(url) {
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (_) {} }
    return !!w;
  }
  $('#list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === 'open-add') return openAdd();
    const it = items.find((x) => x.id === id); if (!it) return;
    if (act === 'del' && !confirm('Supprimer définitivement cette réservation ?')) return;
    // Confirmer → WhatsApp s'ouvre directement sur le numéro de la cliente avec « demande acceptée »
    let opened = false, url = '';
    if (act === 'ok') { url = waUrl({ ...it, status: 'ok' }); opened = openWa(url); }
    b.disabled = true;
    try {
      const res = act === 'del'
        ? await adminRpc('ec_admin_delete', { p_id: id })
        : await adminRpc('ec_admin_set_status', { p_id: id, p_status: act });
      if (!res.ok) throw new Error(res.error);
      if (act === 'del') items = items.filter((x) => x.id !== id); else Object.assign(it, res.item || { status: act });
      render();
      if (act === 'ok') {
        toast('Réservation confirmée', opened ? 'WhatsApp s\'ouvre avec le message « demande acceptée » : il reste à appuyer sur Envoyer.' : 'Envoyez le message « demande acceptée » à la cliente :',
          { plain: true, icon: '✓', duration: 10000, action: { label: opened ? 'Rouvrir WhatsApp' : 'Ouvrir WhatsApp', href: url } });
      } else if (act === 'ko') {
        toast('Réservation annulée', 'Prévenir la cliente que le créneau n\'est pas disponible ?', { plain: true, icon: '⊘', duration: 10000, action: { label: 'Prévenir sur WhatsApp', href: waUrl(it) } });
      } else {
        toast('Réservation supprimée', '', { plain: true, icon: '✕', duration: 3500 });
      }
      refresh();
    } catch (err) {
      b.disabled = false;
      if (err.message !== 'auth') toast('Action impossible', act === 'ok' && opened ? 'La confirmation n\'a pas été enregistrée : vérifiez internet puis réessayez.' : 'Vérifiez la connexion internet.', { plain: true, icon: '!' });
    }
  });

  const syncSeg = () => {
    $$('#seg-status button').forEach((x) => x.classList.toggle('is-on', x.dataset.v === fStatus));
    $$('#seg-when button').forEach((x) => x.classList.toggle('is-on', x.dataset.v === fWhen));
  };
  $('#seg-status').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; fStatus = b.dataset.v; syncSeg(); render(); });
  $('#seg-when').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; fWhen = b.dataset.v; syncSeg(); render(); });
  $('#q').addEventListener('input', (e) => { q = e.target.value.trim(); render(); });

  /* menu */
  $('#btn-menu').addEventListener('click', (e) => { e.stopPropagation(); $('#dropdown').hidden = !$('#dropdown').hidden; });
  document.addEventListener('click', () => { $('#dropdown').hidden = true; });
  $('#btn-logout').addEventListener('click', logout);
  $('#btn-csv').addEventListener('click', () => {
    const st = { new: 'À traiter', ok: 'Confirmée', ko: 'Annulée' };
    const rows = [['Référence', 'Statut', 'Date', 'Heure', 'Téléphone', 'Nom', 'Prestations', 'Durée (min)', 'Prix dès (DH)', '1re visite', 'Source', 'Note', 'Reçue le']]
      .concat(items.map((b) => [b.ref, st[b.status], b.date, b.heure, prettyPhone(b.telephone), b.nom, (b.services || []).join(' + '), b.duree, b.prix, b.premiere_visite ? 'oui' : 'non', b.source === 'admin' ? 'Salon' : 'Site', b.message, new Date(b.createdAt).toLocaleString('fr-FR')]));
    const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `reservations-elegance-${today()}.csv`; a.click();
  });
  /* changer le mot de passe */
  const pwModal = $('#pw-modal'), pwForm = $('#pw-form');
  function openPw() {
    pwForm.reset(); $('.f__msg', pwForm).textContent = '';
    $$('input', pwForm).forEach((i) => { i.type = 'password'; });
    $$('.pw__eye', pwForm).forEach((x) => x.classList.remove('is-on'));
    pwModal.hidden = false; document.body.classList.add('locked');
    setTimeout(() => pwForm.elements.old.focus(), 80);
  }
  function closePw() { pwModal.hidden = true; document.body.classList.remove('locked'); }
  $('#btn-pass').addEventListener('click', openPw);
  $$('[data-close]', pwModal).forEach((el) => el.addEventListener('click', closePw));
  pwForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = pwForm.elements, msg = $('.f__msg', pwForm);
    msg.textContent = '';
    if (!f.old.value) { msg.textContent = 'Entrez votre mot de passe actuel.'; return f.old.focus(); }
    if (f.new1.value.length < 8) { msg.textContent = 'Le nouveau mot de passe doit contenir au moins 8 caractères.'; return f.new1.focus(); }
    if (f.new1.value !== f.new2.value) { msg.textContent = 'Les deux nouveaux mots de passe ne sont pas identiques.'; return f.new2.focus(); }
    const btn = $('button[type=submit]', pwForm); btn.disabled = true; btn.textContent = 'Enregistrement…';
    try {
      const res = await adminRpc('ec_admin_change_password', { p_old: f.old.value, p_new: f.new1.value });
      if (!res.ok) { msg.textContent = { bad_password: 'Mot de passe actuel incorrect.', short: '8 caractères minimum.' }[res.error] || 'Erreur, réessayez.'; return; }
      closePw();
      toast('Mot de passe modifié', 'Les autres appareils ont été déconnectés.', { plain: true, icon: '🔑', duration: 5000 });
    } catch (err) { if (err.message !== 'auth') msg.textContent = 'Connexion impossible. Vérifiez internet.'; }
    finally { btn.disabled = false; btn.textContent = 'Enregistrer'; }
  });

  /* ---------------------------------------------------------------- modale « Ajouter » */
  const modal = $('#modal'), addForm = $('#add-form');
  let addSel = new Set(), addStatus = 'ok';
  function openAdd() {
    addForm.reset(); addSel = new Set(); addStatus = 'ok';
    $$('.f', addForm).forEach((x) => x.classList.remove('is-error', 'is-valid'));
    $$('#add-status button').forEach((x) => x.classList.toggle('is-on', x.dataset.v === 'ok'));
    $('#add-services').innerHTML = S.services.map((s) => `<button type="button" class="chip" data-id="${s.id}">${esc(s.fr[0])}</button>`).join('');
    addForm.elements.date.value = today();
    const opts = [];
    for (let m = S.open * 60; m < S.close * 60; m += 15) opts.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    const next = opts.find((h) => { const [hh, mm] = h.split(':').map(Number); return hh * 60 + mm >= nowM; }) || opts[0];
    $('#add-time').innerHTML = opts.map((h) => `<option ${h === next ? 'selected' : ''}>${h}</option>`).join('');
    updateAddTotal();
    modal.hidden = false; document.body.classList.add('locked');
    setTimeout(() => addForm.elements.telephone.focus(), 80);
  }
  function closeAdd() { modal.hidden = true; document.body.classList.remove('locked'); }
  function updateAddTotal() {
    const sv = [...addSel].map((id) => S.services.find((s) => s.id === id));
    const dur = sv.reduce((a, s) => a + s.dur, 0), price = sv.reduce((a, s) => a + s.price, 0);
    $('#add-total').textContent = sv.length ? `${sv.length} prestation${sv.length > 1 ? 's' : ''} · ${fmtDur(dur)} · dès ${fmtMoney(price)} DH` : 'Aucune prestation sélectionnée';
    return { sv, dur, price };
  }
  $('#btn-add').addEventListener('click', openAdd);
  $('#fab-add').addEventListener('click', openAdd);
  $$('[data-close]', modal).forEach((el) => el.addEventListener('click', closeAdd));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeAdd();
    if (e.key === 'Escape' && !$('#pw-modal').hidden) closePw();
    if (e.key === 'Escape' && !sheet.hidden) closeSheet();
    if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey && modal.hidden && $('#pw-modal').hidden
      && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && $('#login').classList.contains('is-out')) { e.preventDefault(); openAdd(); }
  });
  $('#add-services').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    addSel.has(c.dataset.id) ? addSel.delete(c.dataset.id) : addSel.add(c.dataset.id);
    c.classList.toggle('is-on'); updateAddTotal();
  });
  $('#add-status').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    addStatus = b.dataset.v; $$('#add-status button').forEach((x) => x.classList.toggle('is-on', x === b));
  });
  const phoneField = addForm.elements.telephone;
  phoneField.addEventListener('input', () => {
    phoneField.value = typingPhone(phoneField.value);
    const ok = validPhone(phoneField.value);
    phoneField.closest('.f').classList.toggle('is-valid', ok);
    if (ok) phoneField.closest('.f').classList.remove('is-error');
  });
  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = addForm.elements;
    if (!validPhone(f.telephone.value)) { f.telephone.closest('.f').classList.add('is-error'); f.telephone.focus(); return; }
    const { sv, dur, price } = updateAddTotal();
    const btn = $('#add-submit'); btn.disabled = true; btn.textContent = 'Enregistrement…';
    try {
      const res = await adminRpc('ec_admin_add', { p: {
        telephone: normPhone(f.telephone.value), nom: f.nom.value.trim(), services: sv.map((s) => s.fr[0]), serviceIds: sv.map((s) => s.id),
        date: f.date.value, heure: f.heure.value, duree: dur, prix: price, message: f.message.value.trim(), status: addStatus
      } });
      if (!res.ok) {
        if (res.error === 'phone') { f.telephone.closest('.f').classList.add('is-error'); return; }
        throw new Error(res.error);
      }
      closeAdd();
      known.add(res.item.id);
      items = [res.item, ...items.filter((x) => x.id !== res.item.id)];
      if (res.item.date && res.item.date < today()) fWhen = 'any';
      if (fStatus !== 'all' && fStatus !== 'active' && fStatus !== res.item.status) fStatus = 'active';
      syncSeg(); render(); focusCard(res.item.id);
      toast('Réservation ajoutée', `${prettyPhone(res.item.telephone)} — ${dayLabel(res.item.date)} ${res.item.heure || ''}`, {
        plain: true, icon: '✓', duration: 10000,
        action: res.item.status === 'ok' ? { label: 'Envoyer la confirmation WhatsApp', href: waUrl(res.item) } : null
      });
    } catch (e) {
      if (e.message !== 'auth') toast('Enregistrement impossible', 'Vérifiez la connexion internet.', { plain: true, icon: '!' });
    } finally { btn.disabled = false; btn.textContent = 'Enregistrer'; }
  });

  setInterval(render, 60000); // « Aujourd'hui / Demain » restent justes après minuit
  boot();
})();
