/* =========================================================================
   ELEGANCE COIFFURE — Espace gérant (réservations en temps réel)
   ========================================================================= */
(() => {
  'use strict';
  const C = window.EC_CONFIG, S = window.SALON;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const KEY = 'ec_admin_code';
  const ADDRESS = '68, Rue Omar Alhas, Tanger';

  let code = localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || '';
  let items = [], known = new Set(), firstLoad = true, channel = null, rtOk = false, pollTimer = null, audio = null;
  let fStatus = 'active', fWhen = 'upcoming', q = '';
  let soundOn = localStorage.getItem('ec_sound') !== '0';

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

  /* ---------------------------------------------------------------- toasts, son, notifications */
  function toast(title, text, opts = {}) {
    const el = document.createElement('div');
    el.className = 'toast' + (opts.plain ? ' toast--plain' : '');
    el.innerHTML = `<i>${opts.icon || '✦'}</i><div><b>${esc(title)}</b>${text ? `<small>${esc(text)}</small>` : ''}</div>`;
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
  function osNotify(it) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const n = new Notification('Nouvelle réservation ✨', {
        body: `${prettyPhone(it.telephone)}${it.nom ? ' · ' + it.nom : ''}\n${(it.services || []).join(', ')}\n${dayLabel(it.date)}${it.heure ? ' à ' + it.heure : ''}`,
        icon: 'assets/favicon.svg', tag: it.id
      });
      n.onclick = () => { window.focus(); focusCard(it.id); n.close(); };
    } catch (_) { /* certains mobiles exigent un service worker */ }
  }
  function updateNotifBtn() {
    const b = $('#btn-notif');
    const on = 'Notification' in window && Notification.permission === 'granted';
    b.classList.toggle('is-off', !on);
    b.title = on ? 'Notifications activées' : 'Activer les notifications du navigateur';
  }
  $('#btn-notif').addEventListener('click', async () => {
    if (!('Notification' in window)) return toast('Notifications non disponibles', 'Ce navigateur ne les gère pas. Le son et les alertes à l\'écran restent actifs.', { plain: true, icon: 'ℹ' });
    const p = await Notification.requestPermission();
    updateNotifBtn();
    toast(p === 'granted' ? 'Notifications activées' : 'Notifications refusées', p === 'granted' ? 'Vous serez alerté même si l\'onglet est en arrière-plan.' : 'Vous pouvez les autoriser dans les réglages du navigateur.', { plain: true, icon: '🔔' });
  });
  const updateSoundBtn = () => { $('#btn-sound').textContent = soundOn ? '🔊' : '🔇'; $('#btn-sound').classList.toggle('is-off', !soundOn); };
  $('#btn-sound').addEventListener('click', () => { soundOn = !soundOn; localStorage.setItem('ec_sound', soundOn ? '1' : '0'); updateSoundBtn(); if (soundOn) chime(); });

  function setLive(state) {
    const el = $('#live');
    el.className = 'live' + (state === 'on' ? ' is-on' : state === 'off' ? ' is-off' : '');
    $('span', el).textContent = state === 'on' ? 'En direct' : state === 'off' ? 'Hors ligne' : 'Actualisation auto';
  }

  /* ---------------------------------------------------------------- connexion */
  const loginForm = $('.login__card');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (_) {}
    const c = $('#code').value.trim().toUpperCase();
    const btn = $('button[type=submit]', loginForm); btn.disabled = true; btn.textContent = 'Vérification…';
    let res = null;
    try { res = await rpc('ec_admin_list', { p_code: c }); } catch (_) { res = { ok: false, error: 'network' }; }
    btn.disabled = false; btn.textContent = 'Entrer';
    if (!res.ok) {
      $('.login__err').textContent = { bad_code: 'Code incorrect.', locked: 'Trop d\'essais. Réessayez dans 15 minutes.', network: 'Connexion impossible. Vérifiez internet.' }[res.error] || 'Erreur.';
      loginForm.classList.remove('shake'); void loginForm.offsetWidth; loginForm.classList.add('shake');
      return;
    }
    code = c;
    ($('#remember').checked ? localStorage : sessionStorage).setItem(KEY, code);
    start(res);
  });
  function logout() { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); location.reload(); }

  async function boot() {
    updateNotifBtn(); updateSoundBtn();
    if (!code) { document.body.classList.add('locked'); $('#code').focus(); return; }
    try {
      const res = await rpc('ec_admin_list', { p_code: code });
      if (res.ok) return start(res);
      localStorage.removeItem(KEY); sessionStorage.removeItem(KEY);
    } catch (_) {
      $('.login__err').textContent = 'Connexion impossible. Vérifiez internet.';
    }
    document.body.classList.add('locked');
  }

  function start(res) {
    $('#login').classList.add('is-out'); document.body.classList.remove('locked');
    channel = res.channel;
    applyData(res.items);
    connectRealtime();
    schedulePoll();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    addEventListener('online', refresh);
  }

  /* ---------------------------------------------------------------- données & temps réel */
  let refreshing = false, again = false;
  async function refresh() {
    if (refreshing) { again = true; return; }
    refreshing = true;
    try {
      const res = await rpc('ec_admin_list', { p_code: code });
      if (!res.ok) { if (res.error === 'bad_code') { toast('Session expirée', 'Le code d\'accès a changé.', { plain: true, icon: '🔑' }); setTimeout(logout, 1500); } return; }
      applyData(res.items);
      setLive(rtOk ? 'on' : 'poll');
    } catch (_) { setLive('off'); }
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

  // message WhatsApp pré-rempli, dans la langue choisie par la cliente sur le site
  function waMessage(b) {
    const first = b.nom ? b.nom.trim().split(/\s+/)[0] : '';
    if (b.langue === 'ar') {
      const names = (b.serviceIds && b.serviceIds.length ? b.serviceIds : []).map((id) => { const s = (window.SALON.services || []).find((x) => x.id === id); return s ? s.ar[0] : ''; }).filter(Boolean);
      const day = b.date ? new Date(b.date + 'T12:00').toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
      const when = day ? ` يوم ${day}${b.heure ? ' على الساعة \u2066' + b.heure + '\u2069' : ''}` : '';
      const hi = first ? `مرحباً ${first}` : 'مرحباً';
      return b.status === 'ko'
        ? `${hi}، نعتذر، الموعد المطلوب في Elegance Coiffure غير متاح. هل يناسبك وقت آخر؟ (المرجع ${b.ref})`
        : `${hi} ✨ تم تأكيد موعدك في Elegance Coiffure${when}${names.length ? ' — ' + names.join('، ') : ''}. العنوان: ${ADDRESS}. في انتظارك! (المرجع ${b.ref})`;
    }
    const hi = first ? `Bonjour ${first}` : 'Bonjour';
    const when = b.date ? ` ${dayLabel(b.date).toLowerCase()}${b.heure ? ' à ' + b.heure : ''}` : '';
    return b.status === 'ko'
      ? `${hi}, nous sommes désolés : le créneau demandé chez Elegance Coiffure n'est pas disponible. Souhaitez-vous un autre horaire ? (Réf. ${b.ref})`
      : `${hi} ✨ Votre rendez-vous chez Elegance Coiffure est confirmé${when}${b.services && b.services.length ? ' — ' + b.services.join(', ') : ''}. Adresse : ${ADDRESS}. À très vite ! (Réf. ${b.ref})`;
  }

  function card(b) {
    const status = { new: '<span class="tag tag--new">À traiter</span>', ok: '<span class="tag tag--ok">Confirmée</span>', ko: '<span class="tag tag--ko">Annulée</span>' }[b.status];
    const src = b.source === 'admin' ? '<span class="tag tag--src">Ajoutée au salon</span>' : '<span class="tag tag--src">Site web</span>';
    const msg = waMessage(b);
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
        <a class="btn btn--sm btn--wa" target="_blank" rel="noopener" href="https://wa.me/${waNumber(b.telephone)}?text=${encodeURIComponent(msg)}">WhatsApp</a>
        <a class="btn btn--sm" href="tel:${esc(normPhone(b.telephone))}">Appeler</a>
        ${b.status !== 'ok' ? `<button class="btn btn--sm btn--dark" data-act="ok" data-id="${b.id}">Confirmer</button>` : ''}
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
  $('#list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === 'open-add') return openAdd();
    if (act === 'del' && !confirm('Supprimer définitivement cette réservation ?')) return;
    b.disabled = true;
    try {
      const res = act === 'del'
        ? await rpc('ec_admin_delete', { p_code: code, p_id: id })
        : await rpc('ec_admin_set_status', { p_code: code, p_id: id, p_status: act });
      if (!res.ok) throw new Error(res.error);
      const it = items.find((x) => x.id === id);
      if (act === 'del') items = items.filter((x) => x.id !== id); else if (it) it.status = act;
      render();
      toast(act === 'ok' ? 'Réservation confirmée' : act === 'ko' ? 'Réservation annulée' : 'Réservation supprimée',
        act === 'ok' ? 'Pensez à prévenir la cliente via le bouton WhatsApp.' : '', { plain: true, icon: act === 'ok' ? '✓' : act === 'ko' ? '⊘' : '✕', duration: 4000 });
      refresh();
    } catch (_) { b.disabled = false; toast('Action impossible', 'Vérifiez la connexion internet.', { plain: true, icon: '!' }); }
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
  $('#btn-code').addEventListener('click', async () => {
    const n1 = prompt('Nouveau code d\'accès (8 caractères minimum) :'); if (!n1) return;
    const n2 = prompt('Confirmez le nouveau code :'); if (n1 !== n2) return toast('Les deux codes sont différents', '', { plain: true, icon: '!' });
    const nc = n1.trim().toUpperCase();
    if (nc.length < 8) return toast('Code trop court', '8 caractères minimum.', { plain: true, icon: '!' });
    try {
      const res = await rpc('ec_admin_change_code', { p_code: code, p_new: nc });
      if (!res.ok) throw new Error(res.error);
      code = nc;
      (localStorage.getItem(KEY) ? localStorage : sessionStorage).setItem(KEY, code);
      toast('Code modifié', 'Les autres appareils devront se reconnecter avec le nouveau code.', { plain: true, icon: '🔑' });
    } catch (_) { toast('Modification impossible', 'Réessayez.', { plain: true, icon: '!' }); }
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
    if ((e.key === 'n' || e.key === 'N') && modal.hidden && document.activeElement.tagName !== 'INPUT' && $('#login').classList.contains('is-out')) { e.preventDefault(); openAdd(); }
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
      const res = await rpc('ec_admin_add', { p_code: code, p: {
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
      toast('Réservation ajoutée', `${prettyPhone(res.item.telephone)} — ${dayLabel(res.item.date)} ${res.item.heure || ''}`, { plain: true, icon: '✓', duration: 4000 });
    } catch (_) {
      toast('Enregistrement impossible', 'Vérifiez la connexion internet.', { plain: true, icon: '!' });
    } finally { btn.disabled = false; btn.textContent = 'Enregistrer'; }
  });

  setInterval(render, 60000); // « Aujourd'hui / Demain » restent justes après minuit
  boot();
})();
