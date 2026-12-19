/* Studio PHD — comptes (e-mail, Google, Apple, mot de passe oublié) et sauvegarde des vidéos / projets dans le compte. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const UI = Studio.UI;
  const fmtBytes = b => b > 1073741824 ? (b / 1073741824).toFixed(2) + ' Go' : (b / 1048576).toFixed(1) + ' Mo';

  function strength(p) {
    let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/i.test(p) && /\d/.test(p)) s++; if (/[^a-z0-9]/i.test(p)) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
    return Math.min(4, s);
  }

  const Auth = {
    user: null, providers: { google: false, apple: false, email: false }, online: false,

    async api(url, opts = {}) {
      const o = Object.assign({ credentials: 'same-origin' }, opts);
      if (o.json !== undefined) { o.method = o.method || 'POST'; o.headers = Object.assign({ 'content-type': 'application/json' }, o.headers || {}); o.body = JSON.stringify(o.json); delete o.json; }
      const r = await fetch(url, o);
      let j = null; try { j = await r.json(); } catch (e) {}
      if (!r.ok) { const e = new Error((j && j.message) || (r.status === 401 ? 'Connecte-toi d\'abord.' : 'Le serveur ne répond pas (' + r.status + ').')); e.code = j && j.error; e.status = r.status; throw e; }
      return j || {};
    },

    async init() {
      this.bindForms();
      const st = await Studio.App.status();
      this.online = !!(st && st.database);
      $('#authOffline').hidden = this.online;
      if (!this.online) { this.render(); return; }
      try { this.providers = await this.api('api/auth/providers'); } catch (e) {}
      [['#gBtn', 'google'], ['#aBtn', 'apple']].forEach(() => {});
      document.querySelectorAll('.oauth-btn').forEach(a => {
        const p = a.classList.contains('apple') ? 'apple' : 'google';
        if (!this.providers[p]) { a.classList.add('off'); a.addEventListener('click', e => { e.preventDefault(); Studio.App.toast(`Connexion ${p === 'apple' ? 'Apple' : 'Google'} pas encore branchée sur ce serveur.`); }); }
      });
      await this.refresh();
      const q = new URLSearchParams((location.hash.split('?')[1]) || '');
      if (q.get('erreur')) Studio.App.toast('Connexion impossible : ' + q.get('erreur'));
      if (q.get('bienvenue') && this.user) Studio.App.toast(`Bienvenue ${this.user.name} !`);
    },
    async refresh() {
      try { const j = await this.api('api/auth/me'); this.user = j.user; } catch (e) { this.user = null; }
      if (this.user && this.user.settings) Studio.Prefs.merge(this.user.settings);
      this.render();
    },
    syncPrefs(data) { if (this.user) this.api('api/auth/profile', { json: { settings: data } }).catch(() => {}); },

    show(which) {
      ['fLogin', 'fRegister', 'fForgot', 'fReset'].forEach(id => ($('#' + id).hidden = id !== which));
      $('#profile').hidden = which !== 'profile';
      document.querySelectorAll('.aform .err, .aform .ok').forEach(e => (e.textContent = ''));
    },
    render() {
      const u = this.user;
      $('#accTxt').textContent = u ? u.name : Studio.t('nav.login');
      if (u) {
        $('#profName').textContent = u.name; $('#profMail').textContent = u.email;
        $('#avatar').textContent = (u.name || u.email || '?').trim().charAt(0).toUpperCase();
        if (!this.resetToken) this.show('profile');
      } else if ($('#profile').hidden === false || !this.view) this.show(this.resetToken ? 'fReset' : 'fLogin');
      this.view = true;
      $('#videosGuest').hidden = !!u; $('#videosUser').hidden = !u;
    },
    handleReset(token) { this.resetToken = token; this.show('fReset'); },

    bindForms() {
      document.querySelectorAll('[data-auth]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); this.show({ login: 'fLogin', register: 'fRegister', forgot: 'fForgot' }[a.dataset.auth]); }));
      document.querySelectorAll('.eye').forEach(b => (b.onclick = () => { const i = b.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; }));
      document.querySelectorAll('.aform').forEach(f => {
        const pw = f.querySelector('input[autocomplete="new-password"]'), m = f.querySelector('.meter i');
        if (pw && m) pw.addEventListener('input', () => { const s = strength(pw.value); m.style.width = (s * 25) + '%'; m.style.background = ['#e5484d', '#e5484d', '#e8a317', '#17a673', '#0f8a5f'][s]; });
      });
      const submit = (id, fn) => $('#' + id).addEventListener('submit', async e => {
        e.preventDefault(); const f = e.target, b = f.querySelector('button[type=submit]'), er = f.querySelector('.err');
        er.textContent = '';
        if (!this.online) { er.textContent = 'Les comptes ont besoin du serveur (mode local).'; return; }
        b.disabled = true;
        try { await fn(Object.fromEntries(new FormData(f)), f); } catch (x) { er.textContent = x.message; } finally { b.disabled = false; }
      });
      submit('fLogin', async d => { await this.api('api/auth/login', { json: { email: d.email, password: d.password } }); await this.refresh(); Studio.App.toast('Connecté ✓'); location.hash = '#studio'; });
      submit('fRegister', async (d, f) => {
        if (!f.querySelector('[name=ok]').checked) throw new Error('Coche la case pour continuer.');
        await this.api('api/auth/register', { json: { name: d.name, email: d.email, password: d.password } }); await this.refresh(); Studio.App.toast('Compte créé ✓ Bienvenue !'); location.hash = '#studio';
      });
      submit('fForgot', async (d, f) => { await this.api('api/auth/forgot', { json: { email: d.email } }); f.querySelector('.ok').textContent = 'Si un compte existe avec cette adresse, un e-mail vient de partir. Regarde aussi dans les spams.'; });
      submit('fReset', async d => { await this.api('api/auth/reset', { json: { token: this.resetToken, password: d.password } }); this.resetToken = null; history.replaceState(null, '', '#compte'); await this.refresh(); Studio.App.toast('Mot de passe changé ✓'); });
      $('#logoutBtn').onclick = async () => { try { await this.api('api/auth/logout', { method: 'POST' }); } catch (e) {} this.user = null; this.show('fLogin'); this.render(); Studio.App.toast('Déconnecté'); };
    },

    /* lignes de la section « Compte & sécurité » des paramètres */
    settingsRows(row, btn) {
      const u = this.user;
      if (!this.online) return [row('Mode local', 'Les comptes ont besoin du serveur. Tout le montage fonctionne quand même.', UI.el('span'))];
      if (!u) return [row('Tu n\'es pas connecté', 'Crée un compte gratuit pour sauvegarder tes vidéos et tes réglages.', btn('Se connecter', () => (location.hash = '#compte'), 'btn sm'))];
      const name = UI.el('input', { value: u.name, maxlength: 60 });
      name.onchange = async () => { try { await this.api('api/auth/profile', { json: { name: name.value } }); await this.refresh(); Studio.App.toast('Nom enregistré'); } catch (e) { Studio.App.toast(e.message); } };
      const cur = UI.el('input', { type: 'password', placeholder: 'Mot de passe actuel', autocomplete: 'current-password', hidden: !u.hasPassword });
      const nw = UI.el('input', { type: 'password', placeholder: 'Nouveau mot de passe', autocomplete: 'new-password' });
      return [
        row('Nom affiché', null, name),
        row('Adresse e-mail', u.email, UI.el('span', { class: 'muted', text: [u.google && 'Google', u.apple && 'Apple', u.hasPassword && 'mot de passe'].filter(Boolean).join(' · ') })),
        row(u.hasPassword ? 'Changer le mot de passe' : 'Créer un mot de passe', '8 caractères minimum, une lettre et un chiffre. Tes autres appareils seront déconnectés.',
          UI.el('div', { style: 'display:grid;gap:6px;width:100%' }, cur, nw, btn('Enregistrer', async () => { try { await this.api('api/auth/password', { json: { current: cur.value, password: nw.value } }); cur.value = nw.value = ''; Studio.App.toast('Mot de passe changé ✓'); this.refresh(); } catch (e) { Studio.App.toast(e.message); } }, 'btn sm'))),
        row('Déconnecter tous mes appareils', 'Si tu as perdu un téléphone ou utilisé un ordinateur public.', btn('Tout déconnecter', async () => { await this.api('api/auth/logout-all', { method: 'POST' }); this.user = null; this.render(); location.hash = '#compte'; })),
        row('Télécharger mes données', 'Un fichier avec ton profil, la liste de tes vidéos, tes projets et tes remarques.', btn('Télécharger', () => { location.href = 'api/auth/export'; })),
        row('Supprimer mon compte', 'Efface définitivement ton compte, tes vidéos et tes projets.', btn('Supprimer', async () => {
          const v = await UI.dialog('Supprimer ton compte ?', 'Tout sera effacé, sans retour possible. Écris SUPPRIMER pour confirmer.', { input: true, placeholder: 'SUPPRIMER', ok: 'Supprimer', danger: true });
          if (v == null) return;
          try { await this.api('api/auth/account', { method: 'DELETE', json: { confirm: v.trim() } }); this.user = null; this.render(); Studio.App.toast('Compte supprimé'); location.hash = '#accueil'; } catch (e) { Studio.App.toast(e.message); }
        }, 'btn sm danger')),
      ];
    },

    /* ---------- cloud : vidéos et projets ---------- */
    async upload(blob, kind, name) {
      return this.api(`api/media?kind=${kind}&name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'content-type': (blob.type || 'application/octet-stream').split(';')[0] }, body: blob });
    },
    async saveExport(blob, name) {
      if (!this.user) { Studio.App.toast('Connecte-toi pour sauvegarder dans ton compte.'); location.hash = '#compte'; return false; }
      Studio.App.toast('Envoi dans ton compte…');
      try { await this.upload(blob, 'export', name); Studio.App.toast('✅ Vidéo sauvegardée dans « Mes vidéos »'); return true; }
      catch (e) { Studio.App.toast(e.message); return false; }
    },
    async saveProject(state, name, id) {
      if (!this.user) { Studio.App.toast('Connecte-toi pour sauvegarder tes projets.'); location.hash = '#compte'; return null; }
      const M = Studio.Media, used = new Set(state.clips.map(c => c.src)); if (state.logo) used.add(state.logo.src);
      const media = [];
      for (const mid of used) {
        const m = M.get(mid); if (!m) continue;
        if (m.scene) { media.push({ id: mid, type: m.type, name: m.name, scene: m.scene.id }); continue; }
        if (!m.cloudId && m.file) {
          Studio.App.toast(`Envoi de « ${m.name} »…`);
          try { const r = await this.upload(m.file, 'source', m.name); m.cloudId = r.id; } catch (e) { Studio.App.toast(`« ${m.name} » non envoyé : ${e.message}`); continue; }
        }
        if (m.cloudId) media.push({ id: mid, type: m.type, name: m.name, cloud: m.cloudId, duration: m.duration });
      }
      const body = { name, data: { v: 2, state, media } };
      const r = id ? await this.api('api/projects/' + id, { method: 'PUT', json: body }) : await this.api('api/projects', { json: body });
      Studio.App.toast('✅ Projet sauvegardé'); return r.id;
    },
    async renderVideos() {
      if (!this.user) return;
      const ex = $('#myExports'), pr = $('#myProjects');
      ex.textContent = 'Chargement…'; pr.textContent = '';
      try {
        const [m, p] = await Promise.all([this.api('api/media'), this.api('api/projects')]);
        $('#storeTxt').textContent = `${fmtBytes(m.used)} / ${fmtBytes(m.quota)}`;
        $('#storeBar').style.width = Math.min(100, m.used / m.quota * 100).toFixed(1) + '%';
        ex.textContent = '';
        const exports = m.items.filter(i => i.kind === 'export');
        if (!exports.length) ex.appendChild(UI.el('p', { class: 'muted', text: Studio.t('videos.none') }));
        exports.forEach(i => {
          const v = UI.el('video', { src: 'api/media/' + i.id, controls: true, preload: 'metadata', playsInline: true });
          ex.appendChild(UI.el('div', { class: 'gcard' }, v, UI.el('div', { class: 'gb' },
            UI.el('b', {}, i.name, UI.el('small', { text: `${fmtBytes(i.size)} · ${new Date(i.created_at).toLocaleDateString()}` })),
            UI.el('a', { class: 'btn xs ghost', href: 'api/media/' + i.id + '?dl', title: Studio.t('gallery.dl') }, UI.icon('download')),
            UI.el('button', { type: 'button', class: 'btn xs ghost', title: Studio.t('common.rename'), onclick: async () => { const n = await UI.dialog('Renommer', '', { input: true, value: i.name }); if (n) { await this.api('api/media/' + i.id, { method: 'PATCH', json: { name: n } }); this.renderVideos(); } } }, '✎'),
            UI.el('button', { type: 'button', class: 'btn xs ghost danger-txt', title: Studio.t('common.delete'), onclick: async () => { if (await UI.dialog('Supprimer cette vidéo ?', i.name, { ok: 'Supprimer', danger: true })) { await this.api('api/media/' + i.id, { method: 'DELETE' }); this.renderVideos(); } } }, UI.icon('trash')))));
        });
        if (!p.items.length) pr.appendChild(UI.el('p', { class: 'muted', text: Studio.t('videos.none') }));
        p.items.forEach(i => pr.appendChild(UI.el('div', { class: 'item' }, UI.icon('folder'), UI.el('b', { text: i.name }), UI.el('small', { class: 'muted', text: new Date(i.updated_at).toLocaleString() }),
          UI.el('button', { type: 'button', class: 'btn sm', text: Studio.t('common.open'), onclick: () => this.openProject(i.id) }),
          UI.el('button', { type: 'button', class: 'btn sm ghost danger-txt', onclick: async () => { if (await UI.dialog('Supprimer ce projet ?', i.name, { ok: 'Supprimer', danger: true })) { await this.api('api/projects/' + i.id, { method: 'DELETE' }); this.renderVideos(); } } }, UI.icon('trash')))));
      } catch (e) { ex.textContent = e.message; }
    },
    async openProject(id) {
      try {
        const p = await this.api('api/projects/' + id);
        await Studio.App.loadProject(p.data, p.name, p.id);
        location.hash = '#studio'; Studio.App.toast(`Projet « ${p.name} » ouvert`);
      } catch (e) { Studio.App.toast(e.message); }
    },
  };
  Studio.Auth = Auth;
})();
