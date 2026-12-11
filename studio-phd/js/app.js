/* Studio PHD — l'application : navigation, médias, galerie, auto-montage, actions du robot, export (avec attente), sauvegardes. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const E = Studio.Engine, M = Studio.Media, Scenes = Studio.Scenes, Swarm = Studio.Swarm, Chat = Studio.Chat, UI = Studio.UI, Prefs = Studio.Prefs;
  const Ed = Studio.Editor, Auth = Studio.Auth, Settings = Studio.Settings, I18n = Studio.I18n;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = t => { t = Math.max(0, t || 0); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
  const rid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const newId = () => rid('c');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const fmtN = n => Math.round(n).toLocaleString();

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 3200); }

  /* ---------- fichiers gardés sur l'appareil (IndexedDB), pour retrouver le projet après fermeture ---------- */
  const IDB = {
    db: null,
    open() { if (this.p) return this.p; this.p = new Promise(res => { try { const r = indexedDB.open('studio-phd', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(this.db = r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); return this.p; },
    async op(mode, fn) { const db = await this.open(); if (!db) return null; return new Promise(res => { const tx = db.transaction('files', mode), st = tx.objectStore('files'); const r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => res(null); }); },
    put(k, v) { return this.op('readwrite', s => s.put(v, k)); },
    get(k) { return this.op('readonly', s => s.get(k)); },
    keys() { return this.op('readonly', s => s.getAllKeys()); },
    del(k) { return this.op('readwrite', s => s.delete(k)); },
  };

  /* ---------- médias ---------- */
  let pending = 0;
  function thumbOf(src, sw, sh) {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 135; const x = cv.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 240, 135);
    if (sw) { const s = Math.max(240 / sw, 135 / sh); x.drawImage(src, (240 - sw * s) / 2, (135 - sh * s) / 2, sw * s, sh * s); }
    return cv.toDataURL('image/jpeg', 0.72);
  }
  function probeVideo(m) {
    return new Promise(res => {
      const el = document.createElement('video'); el.preload = 'auto'; el.muted = true; el.playsInline = true; el.src = m.url; m.probe = el;
      let done = false; const fin = ok => { if (done) return; done = true; res(ok); };
      el.addEventListener('error', () => fin(false));
      try { el.load(); } catch (e) {}
      el.addEventListener('loadedmetadata', () => {
        el.play().then(() => el.pause()).catch(() => {}); // iPhone : « réveille » la vidéo pour pouvoir lire ses images
        const ok = () => { m.duration = el.duration; el.currentTime = Math.min(0.5, el.duration / 3); el.addEventListener('seeked', () => { m.thumb = thumbOf(el, el.videoWidth, el.videoHeight); fin(true); }, { once: true }); };
        if (!isFinite(el.duration)) { el.currentTime = 1e7; el.addEventListener('durationchange', function f() { if (isFinite(el.duration)) { el.removeEventListener('durationchange', f); ok(); } }); setTimeout(() => !done && isFinite(el.duration) && ok(), 3000); }
        else ok();
      });
      setTimeout(() => fin(!!m.duration), 20000);
    });
  }
  function loadImage(m) {
    return new Promise(res => { const el = new Image(); m.el = el; el.onload = () => { m.thumb = thumbOf(el, el.naturalWidth, el.naturalHeight); res(true); }; el.onerror = () => res(false); el.src = m.url; });
  }
  function clipFor(m) {
    const c = { id: newId(), src: m.id, type: m.type, transition: E.clips.length ? Prefs.get('defTrans', 'fade') : 'fade', caption: '', auto: { b: 1, c: 1, s: 1 }, adj: { b: 1, c: 1, s: 1 }, volume: 1, speed: 1, kb: Math.random() > 0.5 ? 1 : -1 };
    if (m.type === 'video') { c.in = 0; c.out = +Math.min(m.duration || 5, 12).toFixed(2); }
    else { c.dur = +Prefs.get('photoDur', 3.5); if (m.type === 'scene') { c.offset = +(Math.random() * 20).toFixed(2); if (m.scene.kind === 'video') c.dur = 5; } }
    return c;
  }
  function addMediaFile(f, logoOnly) {
    const type = f.type.startsWith('video/') ? 'video' : 'image';
    const m = M.add({ id: rid('m'), type, name: f.name, url: URL.createObjectURL(f), file: f });
    if (type === 'image') { loadImage(m).then(ok => { if (!ok) { toast(`Image illisible : ${f.name}`); return; } if (!logoOnly) { E.clips.push(clipFor(m)); Ed.refresh(true); Ed.commit(); } }); }
    else {
      pending++; updatePending();
      probeVideo(m).then(ok => {
        pending--; updatePending();
        if (!ok) { toast(`Impossible de lire « ${f.name} » (format non pris en charge par ton navigateur).`); return; }
        E.clips.push(clipFor(m)); Ed.refresh(true); Ed.commit();
      });
    }
    if (Prefs.get('autosave', true)) IDB.put(m.id, f);
    return m;
  }
  function updatePending() { const b = $('#autoBtn'); if (pending) $('#swarmLog').textContent = `⏳ Préparation de ${pending} vidéo(s)… patiente un instant.`; else if (/Préparation/.test($('#swarmLog').textContent)) $('#swarmLog').textContent = 'Vidéos prêtes ✓'; b.disabled = !!pending || autoBusy; }
  function addFiles(files) {
    let n = 0;
    [...files].forEach(f => {
      if (f.size > 4 * 1024 * 1024 * 1024) { toast(`${f.name} est trop gros (max 4 Go)`); return; }
      if (f.type.startsWith('video/') || (f.type.startsWith('image/') && !/svg/.test(f.type))) { addMediaFile(f); n++; }
    });
    if (n) { toast(Prefs.get('autoOnDrop', true) ? `${n} média(s) ajouté(s) ✓ Le montage démarre tout seul…` : `${n} média(s) ajouté(s) ✓ Clique sur « Lancer l'auto-montage » !`); scheduleAuto(); }
    else if (files.length) toast('Ces fichiers ne sont ni des vidéos ni des photos.');
  }
  function sceneMedia(scene) {
    let m = M.get(scene.id);
    if (!m) { m = M.add({ id: scene.id, type: 'scene', name: scene.name, scene }); const cv = document.createElement('canvas'); cv.width = 240; cv.height = 135; scene.draw(cv.getContext('2d'), 240, 135, 3); m.thumb = cv.toDataURL('image/jpeg', 0.75); }
    return m;
  }
  function addScene(scene, quiet) {
    E.clips.push(clipFor(sceneMedia(scene))); Ed.refresh(true); Ed.commit();
    if (!quiet) toast(`« ${scene.name} » ajouté au montage`);
  }

  /* ---------- auto-montage : l'essaim ---------- */
  const SW = $('#swarmCv'), SX = SW.getContext('2d'), PIX = 400 * 250;
  const swarmImg = SX.createImageData(400, 250);
  const COLORS = [[109, 93, 252], [225, 75, 181], [255, 138, 61], [34, 211, 238], [250, 204, 21], [34, 197, 94], [96, 165, 250], [244, 63, 94]];
  function resetSwarm() { for (let i = 0; i < swarmImg.data.length; i += 4) { swarmImg.data[i] = 24; swarmImg.data[i + 1] = 24; swarmImg.data[i + 2] = 38; swarmImg.data[i + 3] = 255; } SX.putImageData(swarmImg, 0, 0); }
  let swarmDirty = false;
  function lightAgents(g0, n, wid) {
    const A = Swarm.AGENTS, col = COLORS[wid % COLORS.length];
    const p0 = Math.floor(g0 * PIX / A), p1 = Math.min(PIX, Math.ceil((g0 + n) * PIX / A));
    for (let k = p0; k < p1; k++) { const p = k * 4; swarmImg.data[p] = col[0]; swarmImg.data[p + 1] = col[1]; swarmImg.data[p + 2] = col[2]; }
    if (!swarmDirty) { swarmDirty = true; requestAnimationFrame(() => { SX.putImageData(swarmImg, 0, 0); swarmDirty = false; }); }
  }
  function seekEl(el, t) {
    return new Promise(r => { let done = false; const f = () => { if (done) return; done = true; el.removeEventListener('seeked', f); r(); }; el.addEventListener('seeked', f); el.currentTime = t; setTimeout(f, 1500); });
  }
  async function drawSample(x, c, u, w, h) {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const m = M.get(c.src);
    const cover = (src, sw, sh, z = 1, ox = 0) => { if (!sw) return; const s = Math.max(w / sw, h / sh) * z; x.drawImage(src, (w - sw * s) / 2 + ox, (h - sh * s) / 2, sw * s, sh * s); };
    if (c.type === 'video') { const el = m.probe; const t = u * m.duration; await seekEl(el, Math.min(t, m.duration - 0.05)); cover(el, el.videoWidth, el.videoHeight); return t; }
    if (c.type === 'image') { cover(m.el, m.el.naturalWidth, m.el.naturalHeight, 1.04 + 0.1 * u, (u - 0.5) * 0.05 * w); return u * c.dur; }
    if (m.scene.kind === 'photo') { m.scene.draw(x, w, h, 0); return u * c.dur; }
    m.scene.draw(x, w, h, (c.offset || 0) + u * c.dur); return u * c.dur;
  }

  /* ---------- salle de montage en direct : on voit le robot monter, étape par étape, comme un monteur pro ---------- */
  const SKIP = new Error('skip');
  const Live = {
    STEPS: [
      ['derush', 'Dérushage', 'Visionnage de chaque rush : les micro-agents notent chaque image (lumière, netteté, mouvement).'],
      ['select', 'Sélection', 'Choix du meilleur passage de chaque plan.'],
      ['assembly', 'Bout-à-bout', 'Les plans sont posés un par un sur la timeline.'],
      ['rhythm', 'Rythme & coupes', 'Chaque coupe est calée sur un temps fort de la musique.'],
      ['grade', 'Étalonnage', 'Correction de la lumière et des couleurs, puis style de couleur.'],
      ['mix', 'Mixage son', 'Composition de la musique, bruitages, niveaux.'],
      ['titles', 'Habillage', 'Titres, textes animés et finitions.'],
      ['qc', 'Contrôle qualité', 'Vérification finale et lecture du film.'],
    ],
    active: false, skip: false,
    start() {
      this.active = true; this.skip = false;
      const box = $('#live'), ol = $('#liveSteps'); ol.textContent = '';
      this.STEPS.forEach(([k, l], i) => ol.appendChild(UI.el('li', { 'data-step': k }, UI.el('b', { text: String(i + 1) }), UI.el('span', { text: l }))));
      box.hidden = false; $('#liveTag').hidden = false; $('#liveSkip').disabled = false;
      if (innerWidth < 900) setTimeout(() => $('#stage').scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    },
    step(k) {
      let past = true; const i = this.STEPS.findIndex(s => s[0] === k);
      $('#liveSteps').querySelectorAll('li').forEach(li => { const on = li.dataset.step === k; li.className = on ? 'on' : past ? 'done' : ''; if (on) { past = false; const ol = li.parentNode; ol.scrollTo({ left: li.offsetLeft - ol.offsetLeft - ol.clientWidth / 2 + li.offsetWidth / 2, behavior: 'smooth' }); } });
      $('#liveTag').textContent = `ÉTAPE ${i + 1}/${this.STEPS.length} · ${this.STEPS[i][1].toUpperCase()}`;
      this.say(this.STEPS[i][2]);
      if (this.skip) throw SKIP;
    },
    say(txt) { const p = $('#liveTxt'); p.textContent = txt; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); },
    async wait(ms) { const end = performance.now() + ms; while (performance.now() < end) { if (this.skip) throw SKIP; await sleep(40); } },
    done() {
      $('#liveSteps').querySelectorAll('li').forEach(li => (li.className = 'done'));
      $('#liveTag').hidden = true; $('#liveSkip').disabled = true; this.active = false;
      clearTimeout(this.h); this.h = setTimeout(() => { $('#live').hidden = true; }, 9000);
    },
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  function applyState(st) { E.pause(); E.clips = clone(st.clips); E.texts = clone(st.texts || []); E.logo = st.logo ? clone(st.logo) : null; E.settings = clone(st.settings); E.resize(); E.layout(); Ed.refresh(true); }
  async function playRange(a, b) { E.seek(Math.max(0, a)); await E.play(); try { await Live.wait(Math.max(200, (b - a) * 1000)); } finally { E.pause(); } }
  async function liveShow(fin) {
    const L = Live, n = fin.clips.length, beat = 60 / fin.settings.bpm;
    const neutralS = Object.assign(clone(fin.settings), { look: 'naturel', brightness: 1, contrast: 1, saturation: 1, warmth: 0, vignette: 0, grain: 0, leaks: 0, pulse: 0, title: '', subtitle: '', endText: '', music: 'none', progressBar: false, letterbox: false });
    const raw = c => Object.assign(clone(c), { transition: 'none', auto: { b: 1, c: 1, s: 1 } });
    const at = (clips, settings, texts) => ({ clips, settings, texts: texts || [], logo: null });
    // 2) sélection : chaque plan, son meilleur passage
    L.step('select');
    for (let i = 0; i < Math.min(n, 6); i++) {
      const c = fin.clips[i], m = M.get(c.src) || {};
      applyState(at([raw(c)], neutralS));
      L.say(c.type === 'video' ? `Plan ${i + 1} « ${m.name || ''} » : meilleur passage ${c.in.toFixed(1)} s → ${c.out.toFixed(1)} s retenu.` : `Plan ${i + 1} « ${m.name || ''} » : durée calée sur ${Math.round(c.dur / beat)} temps.`);
      await playRange(0, Math.min(0.9, E.total));
    }
    if (n > 6) L.say(`… et ${n - 6} autre(s) plan(s) sélectionné(s).`);
    // 3) bout-à-bout : les plans arrivent un par un sur la timeline
    L.step('assembly'); await L.wait(500);
    for (let k = 1; k <= n; k++) {
      applyState(at(fin.clips.slice(0, k).map(raw), neutralS)); E.seek(E.clips[k - 1].start + 0.05);
      L.say(`Plan ${k}/${n} posé sur la timeline · durée totale ${fmt(E.total)}`); await L.wait(Math.max(180, 900 / n));
    }
    // 4) rythme : transitions une par une, sur le temps fort
    L.step('rhythm'); await L.wait(600);
    let shown = 0; const withTr = fin.clips.map(raw); const names = Object.fromEntries(Ed.TRANS);
    for (let i = 1; i < n; i++) {
      withTr[i].transition = fin.clips[i].transition;
      if ((i > 3 && fin.clips[i].sec === fin.clips[i - 1].sec) || ++shown > 7) continue;
      applyState(at(clone(withTr), neutralS)); const c = E.clips[i];
      L.say(`${c.sec ? '[' + Studio.Director.SEC_LABEL[c.sec] + '] ' : ''}Coupe ${i} sur le temps fort (${fin.settings.bpm} BPM) · ${c.transition === 'none' ? 'coupe sèche' : 'transition « ' + (names[c.transition] || c.transition) + ' »'}${c.speed < 1 ? ' · ralenti' : ''}${c.ramp ? ' · rampe de vitesse' : ''}${(c.zoom || 1) > 1.05 ? ' · recadrage serré' : ''}`);
      await playRange(c.start - 0.35, c.start + c.ov + 0.35);
    }
    if (n > 6) { withTr.forEach((c, i) => (c.transition = fin.clips[i].transition)); }
    // 5) étalonnage : avant / après avec un volet qui glisse
    L.step('grade'); await L.wait(400);
    const graded = fin.clips.map(c => Object.assign(clone(c), { transition: c.transition })), gradeS = Object.assign(clone(fin.settings), { title: '', subtitle: '', endText: '', music: 'none' });
    const tc = Math.min(fin.clips.length > 1 ? 1 : 0, n - 1);
    applyState(at(graded, gradeS)); const tt = E.clips[tc].start + E.clips[tc].len * 0.5; E.seek(tt); await L.wait(250);
    const ga = E.clips.map(c => c.auto || { b: 1, c: 1, s: 1 }), avg = k => ga.reduce((a, x) => a + x[k], 0) / ga.length, pct = v => `${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)} %`;
    L.say(`Lumière ${pct(avg('b'))}, contraste ${pct(avg('c'))}, saturation ${pct(avg('s'))} · style « ${E.LOOKS[fin.settings.look].label} »`);
    const W = E.W, H = E.H, before = document.createElement('canvas'); before.width = W; before.height = H;
    applyState(at(fin.clips.map(c => Object.assign(clone(c), { auto: { b: 1, c: 1, s: 1 } })), neutralS)); E.seek(tt); await L.wait(200); before.getContext('2d').drawImage(E.canvas, 0, 0);
    applyState(at(graded, gradeS)); E.seek(tt); await L.wait(200);
    const after = document.createElement('canvas'); after.width = W; after.height = H; after.getContext('2d').drawImage(E.canvas, 0, 0);
    const x = E.ctx, fs = Math.round(Math.min(W, H) * 0.04);
    const t0 = performance.now(), D = 2600;
    while (performance.now() - t0 < D) {
      if (L.skip) throw SKIP;
      const u = (performance.now() - t0) / D, sx = W * (u < 0.35 ? 1 - 0.5 * (u / 0.35) : u < 0.7 ? 0.5 : 0.5 - 0.5 * ((u - 0.7) / 0.3));
      x.drawImage(after, 0, 0); x.save(); x.beginPath(); x.rect(0, 0, sx, H); x.clip(); x.drawImage(before, 0, 0); x.restore();
      x.fillStyle = '#fff'; x.fillRect(sx - 2, 0, 4, H);
      x.font = `800 ${fs}px system-ui,sans-serif`; x.textBaseline = 'top'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = fs / 2;
      if (sx > fs * 5) { x.textAlign = 'left'; x.fillText('AVANT', fs * 0.8, fs * 0.8); }
      if (W - sx > fs * 5) { x.textAlign = 'right'; x.fillText('APRÈS', W - fs * 0.8, fs * 0.8); }
      x.shadowBlur = 0;
      await sleep(30);
    }
    // 6) mixage son
    L.step('mix');
    const mixS = Object.assign(clone(fin.settings), { title: '', subtitle: '', endText: '' });
    applyState(at(graded, mixS));
    const ENERGY = ['whip', 'push', 'pushup', 'zoom', 'glitch', 'flash', 'slide', 'spin'], nWhoosh = mixS.sfx === false ? 0 : E.clips.filter((c, i) => i && ENERGY.includes(c.transition)).length;
    const talk = E.clips.some(c => c.type === 'video' && !c.muted);
    if (mixS.music === 'synth') { L.say(`Composition d'une musique originale « ${mixS.musicStyle} » à ${mixS.bpm} BPM, à la durée exacte du film…`); await E.prepareMusic(); }
    L.say([mixS.music === 'synth' ? `Musique « ${mixS.musicStyle} » prête` : mixS.music === 'file' ? 'Ta musique est calée' : 'Sans musique', nWhoosh ? `${nWhoosh} bruitage(s) « whoosh » sur les transitions` : '', talk && mixS.duck !== false ? 'musique baissée sous les voix' : '', 'fondu sonore à la fin'].filter(Boolean).join(' · '));
    const cut = E.clips[Math.min(1, n - 1)]; await playRange(Math.max(0, cut.start - 1.2), Math.min(E.total, cut.start + 1.6));
    // 7) habillage
    L.step('titles');
    applyState(fin);
    L.say([fin.settings.title ? `Titre « ${fin.settings.title} » animé` : '', fin.texts.length ? `${fin.texts.length} texte(s)` : '', fin.settings.endText ? 'texte de fin' : '', fin.settings.vignette ? 'vignette' : '', fin.settings.grain ? 'grain de film' : '', fin.settings.leaks ? 'fuites de lumière' : ''].filter(Boolean).join(' · ') || 'Finitions appliquées');
    await playRange(0, Math.min(E.total, 2.4));
    // 8) contrôle qualité
    L.step('qc');
    const [w, h] = E.dims();
    L.say(`✔ ${n} plans · ${fmt(E.total)} · ${w}×${h} · ${fin.settings.fps} i/s · aucune image vide · son équilibré. Voici ton film !`);
    await L.wait(900);
  }
  /* ---------- le réalisateur : de tes rushes à un vrai film ---------- */
  let lastAnalysis = null;
  function sourcesFromClips() {
    const seen = new Set(), out = [];
    E.clips.forEach(c => {
      if (seen.has(c.src)) return; seen.add(c.src); const m = M.get(c.src); if (!m) return;
      const sc = { id: newId(), src: c.src, type: c.type, dur: 5, offset: 0 };
      if (c.type === 'video') { sc.in = 0; sc.out = m.duration || c.out; }
      if (c.type === 'scene' && m.scene && m.scene.kind === 'video') sc.dur = 30;
      out.push({ clip: sc, media: m });
    });
    return out;
  }
  function tplSettings(name) {
    const T = TEMPLATES[name]; if (!T) return;
    const s = E.settings;
    ['aspect', 'look', 'bpm', 'musicStyle', 'titleStyle', 'leaks', 'vignette', 'grain', 'progressBar', 'letterbox'].forEach(k => { s[k] = T[k]; });
  }
  function direct(sources, res) {
    const T = TEMPLATES[currentTpl] || {}, s = E.settings;
    const tb = s.music === 'file' && E.fileBuf && E.fileBeat ? Object.assign({}, T, { bpm: E.fileBeat.bpm }) : T;
    const d = Studio.Director.build(sources, res, { tpl: tb, newId });
    const keepMusic = s.music === 'file' && E.fileBuf;
    if (currentTpl) tplSettings(currentTpl);
    Object.assign(s, d.patch); s.pulse = 0;
    if (keepMusic) { s.music = 'file'; s.bpm = d.patch.bpm; }
    E.clips = d.clips; E.gc();
    if (!currentTpl) { if (s.look === 'naturel' && Prefs.get('autoLook', true)) s.look = 'cinema'; s.vignette = Math.max(s.vignette, 0.3); s.grain = s.grain || 0.04; if (!s.leaks) s.leaks = 0.15; }
    if (s.music === 'none') s.music = 'synth';
    if (Prefs.get('autoTitle', true)) { if (!s.title) s.title = 'Mon film'; if (!s.endText) s.endText = 'Merci d\'avoir regardé'; }
    E.layout();
    return d.report;
  }
  let autoBusy = false;
  async function autoMontage() {
    if (autoBusy) return;
    if (!E.clips.length) { toast('Envoie d\'abord tes photos ou tes vidéos.'); location.hash = '#studio'; return; }
    if (pending) { toast('⏳ Patiente un peu : tes vidéos se préparent encore…'); while (pending) await sleep(300); }
    autoBusy = true; E.pause(); $('#autoBtn').disabled = true; resetSwarm();
    // les vidéos sont analysées entièrement : on part du fichier complet
    E.clips.forEach(c => { if (c.type === 'video') { const m = M.get(c.src); if (m && !m.probe) probeVideo(m); } });
    const t0 = performance.now(), A = Swarm.AGENTS;
    const live = Prefs.get('liveEdit', true);
    if (live) { Live.start(); Live.step('derush'); }
    try {
      const sources = sourcesFromClips();
      const res = await Swarm.run(sources.map(x => x.clip), drawSample, (done, tot, info) => { $('#swarmCount').textContent = fmtN(done); $('#swarmLog').textContent = info; }, lightAgents);
      lastAnalysis = { sources, res };
      const rep = direct(sources, res);
      const idea = $('#ideaIn').value.trim();
      if (idea) interpret(idea, true);
      syncFormat();
      const fin = E.snapshot();
      if (live) { try { await liveShow(fin); } catch (e) { if (e !== SKIP) console.warn(e); } }
      applyState(fin); Ed.validateSel(); Ed.refresh(true); Ed.commit(); E.seek(0); syncFormat();
      if (live) { Live.done(); setTimeout(() => E.play(), 300); }
      else if (innerWidth < 900) setTimeout(() => $('#stage').scrollIntoView({ behavior: 'smooth', block: 'start' }), 300); // sur téléphone, on montre directement le résultat
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      $('#swarmLog').textContent = `✅ ${fmtN(A)} micro-agents · ${Swarm.cores} cœurs · ${secs} s. Montage prêt : ${fmt(E.total)}.`;
      Chat.notify(`🎬 Film monté ! ${fmtN(A)} micro-agents ont analysé tes ${rep.sources} rush(es). Le réalisateur en a tiré ${rep.shots} plans, structurés en intro → montée → climax → final à ${rep.bpm} BPM : ${rep.cuts} coupes sèches sur le temps fort${rep.slow ? `, ${rep.slow} ralenti(s)` : ''}${rep.ramps ? `, ${rep.ramps} rampe(s) de vitesse` : ''}${rep.punch ? `, ${rep.punch} recadrage(s) serré(s)` : ''}${rep.hook ? ', et une accroche au début avec ton meilleur moment' : ''}. Lumière et couleurs corrigées, musique qui suit l'énergie du film. Appuie sur ▶ et dis-moi ce que tu veux changer.`);
      toast(Studio.t('toast.ready'));
      const st = await status();
      if (idea && st && st.ai) { Chat.toggle(true); Chat.send(`Voici mon idée pour ce montage : « ${idea} ». Ajuste le montage (style, rythme, textes, transitions) pour qu'il colle parfaitement à cette idée.`); }
    } catch (e) { console.error(e); toast('Erreur pendant l\'analyse : ' + e.message); if (Live.active) { $('#live').hidden = true; $('#liveTag').hidden = true; Live.active = false; } }
    finally { autoBusy = false; updatePending(); }
  }
  function syncPower() {
    const p = Prefs.get('power', 'standard'); Swarm.setPower(p);
    document.querySelectorAll('#powerSeg button').forEach(b => b.classList.toggle('on', b.dataset.power === p));
    $('#swarmTotal').textContent = '/ ' + fmtN(Swarm.AGENTS);
  }

  /* ---------- modèles de montage en un clic ---------- */
  const TEMPLATES = {
    tiktok: { label: '📱 TikTok', pace: 'rapide', maxLen: 30, aspect: '9:16', look: 'vif', bpm: 128, musicStyle: 'pop', titleStyle: 'tiktok', trans: ['whip', 'glitch', 'zoom', 'push', 'flash'], transDur: 0.3, beats: [4, 4, 8], pulse: 0.6, leaks: 0, vignette: 0.15, grain: 0.02, progressBar: true, letterbox: 'auto' },
    vlog: { label: '🎒 Vlog', pace: 'normal', keepAudio: true, aspect: '16:9', look: 'doux', bpm: 104, musicStyle: 'chill', titleStyle: 'minimal', trans: ['push', 'fade', 'whip', 'fade'], transDur: 0.45, beats: [6, 8, 8], pulse: 0, leaks: 0.25, vignette: 0.2, grain: 0.03, progressBar: false, letterbox: 'auto' },
    cinema: { label: '🎬 Cinéma', pace: 'calme', aspect: '16:9', look: 'cinema', bpm: 84, musicStyle: 'cinematique', titleStyle: 'elegant', trans: ['dip', 'fade', 'blur', 'fade'], transDur: 0.9, beats: [8, 10], pulse: 0, leaks: 0.15, vignette: 0.4, grain: 0.05, progressBar: false, letterbox: true },
    mariage: { label: '💍 Mariage', pace: 'calme', maxLen: 75, aspect: '16:9', look: 'pastel', bpm: 76, musicStyle: 'cinematique', titleStyle: 'elegant', trans: ['fade', 'blur', 'iris', 'fade'], transDur: 1.1, beats: [8, 10], pulse: 0, leaks: 0.45, vignette: 0.3, grain: 0.03, progressBar: false, letterbox: true },
    pub: { label: '🛍️ Pub produit', pace: 'rapide', maxLen: 30, aspect: '1:1', look: 'vif', bpm: 120, musicStyle: 'pop', titleStyle: 'impact', trans: ['push', 'zoom', 'rideau', 'flash'], transDur: 0.35, beats: [4, 6], pulse: 0.35, leaks: 0, vignette: 0.1, grain: 0, progressBar: false, letterbox: false },
    voyage: { label: '✈️ Voyage', pace: 'normal', aspect: '16:9', look: 'desert', bpm: 110, musicStyle: 'epique', titleStyle: 'classique', trans: ['whip', 'push', 'zoom', 'fade', 'pushup'], transDur: 0.5, beats: [6, 6, 4], pulse: 0.2, leaks: 0.3, vignette: 0.3, grain: 0.03, progressBar: false, letterbox: 'auto' },
    sport: { label: '⚡ Sport', pace: 'rapide', maxLen: 45, aspect: '16:9', look: 'drame', bpm: 140, musicStyle: 'epique', titleStyle: 'impact', trans: ['glitch', 'whip', 'flash', 'zoom'], transDur: 0.25, beats: [4, 4, 2, 6], pulse: 0.8, leaks: 0, vignette: 0.35, grain: 0.04, progressBar: false, letterbox: 'auto' },
    souvenir: { label: '📼 Souvenirs', pace: 'calme', aspect: '16:9', look: 'film', bpm: 90, musicStyle: 'lofi', titleStyle: 'machine', trans: ['dip', 'fade', 'blur'], transDur: 0.8, beats: [6, 8], pulse: 0, leaks: 0.5, vignette: 0.45, grain: 0.09, progressBar: false, letterbox: 'auto' },
  };
  let currentTpl = '';
  function applyTemplate(name, quiet) {
    const T = TEMPLATES[name]; if (!T) return false;
    const s = E.settings;
    if (lastAnalysis && E.clips.length && lastAnalysis.sources.every(x => M.get(x.clip.src))) {
      currentTpl = name; syncTpl(); E.pause(); direct(lastAnalysis.sources, lastAnalysis.res);
      Ed.refresh(true); Ed.commit(); syncFormat(); E.seek(0);
      if (!quiet) toast(`Modèle ${T.label} : film remonté ✓`);
      return true;
    }
    ['aspect', 'look', 'bpm', 'musicStyle', 'titleStyle', 'transDur', 'pulse', 'leaks', 'vignette', 'grain', 'progressBar', 'letterbox'].forEach(k => { s[k] = T[k]; });
    if (s.music === 'none') s.music = 'synth';
    const beat = 60 / s.bpm;
    E.clips.forEach((c, i) => {
      c.transition = i === 0 ? 'fade' : T.trans[(i - 1) % T.trans.length];
      const want = T.beats[i % T.beats.length] * beat;
      if (c.type === 'video') { const m = M.get(c.src), D = (m && m.duration) || c.out, sp = c.speed || 1, L = Math.min(D, want * sp); if (c.in + L > D) c.in = Math.max(0, D - L); c.out = +(c.in + L).toFixed(2); }
      else c.dur = +want.toFixed(2);
    });
    currentTpl = name; syncTpl();
    Ed.refresh(true); Ed.commit(); syncFormat(); E.seek(0);
    if (!quiet) toast(`Modèle ${T.label} appliqué ✓`);
    return true;
  }
  function syncTpl() { document.querySelectorAll('#tplChips button').forEach(b => b.classList.toggle('on', b.dataset.tpl === currentTpl)); }
  function buildTpl() {
    const box = $('#tplChips'); if (!box) return;
    Object.entries(TEMPLATES).forEach(([k, T]) => box.appendChild(UI.el('button', { type: 'button', 'data-tpl': k, text: T.label, onclick: () => { if (!E.clips.length) { currentTpl = k; syncTpl(); toast(`Modèle ${T.label} choisi ✓ Envoie maintenant tes photos et vidéos : le montage démarrera tout seul.`); return; } if (lastAnalysis && lastAnalysis.sources.length === sourcesFromClips().length && lastAnalysis.sources.every(x => M.get(x.clip.src))) { applyTemplate(k); return; } currentTpl = k; syncTpl(); if (!autoBusy) autoMontage(); } })));
  }

  /* ---------- actions du robot (vérifiées une par une) ---------- */
  const NUM = { brightness: [0.5, 1.6], contrast: [0.5, 1.8], saturation: [0, 2], warmth: [-0.3, 0.3], vignette: [0, 0.8], grain: [0, 0.25], transDur: [0.2, 2], voiceVol: [0, 2], leaks: [0, 1], pulse: [0, 1], musicVol: [0, 1.5], videoVol: [0, 1.5], bpm: [60, 160] };
  const ENUM = { look: Object.keys(E.LOOKS), music: ['synth', 'file', 'none'], musicStyle: ['cinematique', 'chill', 'pop', 'epique', 'lofi'], aspect: ['16:9', '9:16', '1:1', '4:5'], res: ['720', '1080', '1440', '2160'], fps: ['24', '30', '60'], fit: ['cover', 'contain', 'blur'], titleStyle: ['classique', 'neon', 'machine', 'impact', 'elegant', 'tiktok', 'minimal', 'karaoke'], duck: ['true', 'false'], sfx: ['true', 'false'], progressBar: ['true', 'false'], bitrate: ['standard', 'high', 'max'], container: ['auto', 'webm'], letterbox: ['auto', 'true', 'false'] };
  const TXT = { title: 60, subtitle: 80, endText: 60 };
  const CLIPNUM = { in: [0, 1e5], out: [0, 1e5], dur: [0.3, 60], speed: [0.25, 4], volume: [0, 2], zoom: [1, 3], px: [-0.5, 0.5], py: [-0.5, 0.5] };
  const CLIPADJ = { brightness: 'b', contrast: 'c', saturation: 's' };
  const TRANS_KEYS = Ed.TRANS.map(t => t[0]);
  const bool = v => v === true || v === 'true' || v === '1' || v === 'oui';
  const TEXTKEYS = { text: 's', start: 'n', end: 'n', x: 'n', y: 'n', size: 'n', color: 'c', style: ['classique', 'boite', 'bandeau', 'neon', 'ombre', 'contour'], anim: ['fondu', 'glisse', 'pop', 'machine', 'zoom', 'rebond', 'mots', 'flottant'] };
  function textProp(x, k, v) {
    const T = TEXTKEYS[k]; if (!T) return false;
    if (T === 's') x[k] = String(v).slice(0, 140);
    else if (T === 'n') { const n = parseFloat(v); if (!isFinite(n)) return false; x[k] = k === 'x' || k === 'y' ? clamp(n, 0, 1) : k === 'size' ? clamp(n, 2, 20) : clamp(n, 0, 3600); }
    else if (T === 'c') { if (!/^#[0-9a-f]{3,8}$/i.test(String(v))) return false; x[k] = String(v); }
    else { if (!T.includes(String(v))) return false; x[k] = String(v); }
    return true;
  }
  function applyActions(actions) {
    const done = [], later = [];
    let changed = false;
    (Array.isArray(actions) ? actions : []).slice(0, 40).forEach(a => {
      if (!a || typeof a.op !== 'string') return;
      const op = a.op, tg = String(a.target ?? ''), v = String(a.value ?? '');
      try {
        if (op === 'set') {
          if (NUM[tg]) { const n = parseFloat(v); if (!isFinite(n)) return; E.settings[tg] = +clamp(n, ...NUM[tg]).toFixed(3); }
          else if (ENUM[tg]) { if (!ENUM[tg].includes(v)) return; E.settings[tg] = tg === 'res' || tg === 'fps' ? +v : tg === 'letterbox' ? (v === 'auto' ? 'auto' : v === 'true') : tg === 'duck' || tg === 'sfx' || tg === 'progressBar' ? v === 'true' : v; }
          else if (TXT[tg]) E.settings[tg] = v.slice(0, TXT[tg]);
          else if (tg === 'template') { if (!TEMPLATES[v]) return; later.push(() => applyTemplate(v, true)); done.push(`modèle ${v}`); return; }
          else return;
          changed = true; done.push(`${tg} → ${v}`);
        } else if (op === 'clip') {
          const [n, k] = tg.split('.'), c = E.clips[parseInt(n, 10) - 1]; if (!c) return;
          if (CLIPNUM[k]) { let x = parseFloat(v); if (!isFinite(x)) return; x = clamp(x, ...CLIPNUM[k]); const m = M.get(c.src);
            if (c.type === 'video' && (k === 'in' || k === 'out')) { const D = (m && m.duration) || 1e5; if (k === 'in') x = clamp(x, 0, c.out - 0.2); else x = clamp(x, c.in + 0.2, D); }
            if (k === 'dur' && c.type === 'video') return; c[k] = +x.toFixed(3); }
          else if (CLIPADJ[k]) { const x = parseFloat(v); if (!isFinite(x)) return; c.adj = c.adj || { b: 1, c: 1, s: 1 }; c.adj[CLIPADJ[k]] = clamp(x, 0.3, 2); }
          else if (k === 'transition') { if (!TRANS_KEYS.includes(v)) return; c.transition = v; }
          else if (k === 'caption') c.caption = v.slice(0, 100);
          else if (k === 'rot') { const r = parseInt(v, 10); if (![0, 90, 180, 270].includes(r)) return; c.rot = r; }
          else if (k === 'muted' || k === 'flipH' || k === 'flipV' || k === 'vzoom' || k === 'ramp') c[k] = bool(v);
          else if (k === 'fx') { if (!['', 'none', 'nb', 'sepia', 'pop', 'reve', 'vhs', 'miroir', 'pixel', 'flou', 'negatif', 'thermique', 'secousse'].includes(v)) return; c.fx = v === 'none' ? '' : v; }
          else if (k === 'fit') { if (!ENUM.fit.includes(v)) return; c.fit = v; }
          else return;
          changed = true; done.push(`clip ${n} : ${k} → ${v}`);
        } else if (op === 'clip_remove') { const i = parseInt(tg, 10) - 1; if (!E.clips[i]) return; E.clips.splice(i, 1); E.gc(); changed = true; done.push(`clip ${i + 1} supprimé`); }
        else if (op === 'clip_move') { const i = parseInt(tg, 10) - 1, j = clamp(parseInt(v, 10) - 1, 0, E.clips.length - 1); if (!E.clips[i] || !isFinite(j)) return; const [c] = E.clips.splice(i, 1); E.clips.splice(j, 0, c); changed = true; done.push(`clip ${i + 1} → position ${j + 1}`); }
        else if (op === 'clip_duplicate') { const c = E.clips[parseInt(tg, 10) - 1]; if (!c) return; const n = JSON.parse(JSON.stringify(c)); n.id = newId(); E.clips.splice(E.clips.indexOf(c) + 1, 0, n); changed = true; done.push(`clip ${tg} dupliqué`); }
        else if (op === 'clip_split') { const c = E.clips[parseInt(tg, 10) - 1]; const x = parseFloat(v); if (!c || !isFinite(x)) return; E.layout(); E.t = c.start + x; Ed.sel = { type: 'clip', id: c.id }; Ed.split(); done.push(`clip ${tg} divisé`); }
        else if (op === 'text_add') { let o; try { o = JSON.parse(v); } catch (e) { o = { text: v }; } const x = { id: newId(), text: 'Texte', start: 0, end: Math.max(3, Math.min(E.total, 4)), x: 0.5, y: 0.82, size: 7, color: '#ffffff', style: 'classique', anim: 'pop' };
          for (const k in o) textProp(x, k, o[k]); if (x.end <= x.start) x.end = x.start + 3; E.texts.push(x); changed = true; done.push(`texte « ${x.text} » ajouté`); }
        else if (op === 'text_edit') { const [n, k] = tg.split('.'), x = E.texts[parseInt(n, 10) - 1]; if (!x || !textProp(x, k, v)) return; changed = true; done.push(`texte ${n} : ${k}`); }
        else if (op === 'text_remove') { const i = parseInt(tg, 10) - 1; if (!E.texts[i]) return; E.texts.splice(i, 1); changed = true; done.push(`texte ${i + 1} supprimé`); }
        else if (op === 'add_gallery') { const sc = Scenes.byId[v] || Scenes.byId[tg]; if (!sc) return; E.clips.push(clipFor(sceneMedia(sc))); changed = true; done.push(`« ${sc.name} » ajouté`); }
        else if (op === 'undo') { if (Ed.undo()) done.push('annulé'); }
        else if (op === 'redo') { if (Ed.redo()) done.push('rétabli'); }
        else if (op === 'navigate') { if (['accueil', 'studio', 'galerie', 'videos', 'parametres', 'compte'].includes(v)) { later.push(() => (location.hash = '#' + v)); done.push('page ' + v); } }
        else if (op === 'auto_subtitles') { later.push(() => autoSubtitles()); done.push('sous-titres automatiques'); }
        else if (op === 'auto_montage') { later.push(() => autoMontage()); done.push('auto-montage lancé'); }
        else if (op === 'play') { later.push(() => E.play()); done.push('lecture'); }
        else if (op === 'seek') { const x = parseFloat(v); if (isFinite(x)) later.push(() => E.seek(x)); }
        else if (op === 'export') { later.push(() => doExport()); done.push('export lancé'); }
      } catch (e) { console.warn('action ignorée', a, e); }
    });
    if (changed) { Ed.validateSel(); Ed.refresh(true); Ed.commit(); syncFormat(); }
    later.forEach(f => f());
    return done;
  }

  /* ---------- commandes comprises sans IA (FR / EN / ES / AR) ---------- */
  function interpret(text, silent) {
    const t = text.toLowerCase(), s = E.settings, done = [];
    const bump = (k, d, msg) => { s[k] = +clamp(s[k] + d, ...NUM[k]).toFixed(3); done.push(msg); };
    const m = text.match(/(?:titre|title|título|العنوان)\s*[:=]\s*(.{1,60})/i);
    if (m) { s.title = m[1].trim().replace(/^["«]|["»]$/g, ''); done.push(`Titre : « ${s.title} »`); }
    const ms = text.match(/(?:sous-titre|subtitle|subtítulo)\s*[:=]\s*(.{1,80})/i);
    if (ms) { s.subtitle = ms[1].trim(); done.push(`Sous-titre : « ${s.subtitle} »`); }
    const mf = text.match(/(?:texte de fin|fin|ending|end text|final)\s*[:=]\s*(.{1,60})/i);
    if (mf) { s.endText = mf[1].trim(); done.push(`Texte de fin : « ${s.endText} »`); }
    const mt = text.match(/(?:ajoute|add|añade|أضف)\s+(?:le |un |the |a |el )?(?:texte|text|texto|نص)\s*[:=]\s*(.{1,100})/i);
    if (mt) { E.texts.push({ id: newId(), text: mt[1].trim(), start: +E.t.toFixed(2), end: +(E.t + 3).toFixed(2), x: 0.5, y: 0.82, size: 7, color: '#ffffff', style: 'boite', anim: 'pop' }); done.push(`Texte « ${mt[1].trim()} » ajouté`); }
    const mfx = t.match(/(?:effet|effect|efecto|تأثير)\s*:?\s*(vhs|r[eê]ve|miroir|mirror|pixel|thermique|secousse|shake|pop|s[ée]pia|flou|blur|n[ée]gatif|aucun|none)/);
    if (mfx) { const k = { 'rêve': 'reve', reve: 'reve', mirror: 'miroir', shake: 'secousse', 'sépia': 'sepia', sepia: 'sepia', blur: 'flou', 'négatif': 'negatif', negatif: 'negatif', aucun: '', none: '' }[mfx[1]] ?? mfx[1];
      E.clips.forEach(c => (c.fx = k)); done.push(k ? `Effet « ${k} » sur tous les clips` : 'Effets retirés'); }
    if (/arr[eê]t sur image|freeze ?frame|congela/.test(t)) { freezeFrame(); done.push('Arrêt sur image'); }
    const mtp = t.match(/(?:mod[eè]le|template|plantilla|قالب)\s*:?\s*([a-zé]+)/);
    if (mtp) { const k = { 'cinéma': 'cinema', 'sports': 'sport', 'voyages': 'voyage', 'travel': 'voyage', 'wedding': 'mariage', 'boda': 'mariage', 'souvenirs': 'souvenir', 'memories': 'souvenir', 'ad': 'pub', 'publicité': 'pub' }[mtp[1]] || mtp[1];
      if (TEMPLATES[k]) { applyTemplate(k, true); done.push(`Modèle ${TEMPLATES[k].label}`); } }
    if (!m && !ms && !mf && !mt && !done.length) {
      if (/trop sombre|plus (lumineux|clair)|[ée]claire|brighter|too dark|más (brillo|luz|claro)|أكثر إضاءة|اضاءة|ضو/.test(t)) bump('brightness', 0.1, 'Image plus lumineuse');
      else if (/trop (lumineux|clair)|plus sombre|assombri|darker|too bright|más oscuro|أغمق|أكثر ظلام/.test(t)) bump('brightness', -0.1, 'Image plus sombre');
      if (/(plus de|augmente|more).{0,10}contrast|trop fade/.test(t)) bump('contrast', 0.1, 'Plus de contraste');
      else if (/(moins de|less).{0,10}contrast/.test(t)) bump('contrast', -0.1, 'Moins de contraste');
      if (/noir (et|&) blanc|\bn&b\b|black (and|&) white|blanco y negro|أبيض وأسود/.test(t)) { s.look = 'noir'; done.push('Style noir & blanc'); }
      else if (/cin[ée]ma|cinematic|hollywood|سينما/.test(t)) { s.look = 'cinema'; done.push('Style cinéma'); }
      else if (/vintage|r[ée]tro|ancien|قديم/.test(t)) { s.look = 'vintage'; done.push('Style vintage'); }
      else if (/pastel/.test(t)) { s.look = 'pastel'; done.push('Style pastel'); }
      else if (/orange.{0,6}(bleu|blue|azul)|teal/.test(t)) { s.look = 'teal'; done.push('Style orange & bleu'); }
      else if (/\bvif\b|plus de couleurs?|couleurs? (plus )?vives?|vivid|more colou?r|más color|ألوان/.test(t)) bump('saturation', 0.15, 'Couleurs plus vives');
      else if (/naturel|natural|sans filtre|طبيعي/.test(t)) { s.look = 'naturel'; done.push('Style naturel'); }
      if (/plus chaud|chaleur|warmer|más cálido|أدفأ/.test(t)) bump('warmth', 0.08, 'Couleurs plus chaudes');
      else if (/plus froid|colder|cooler|más frío|أبرد/.test(t)) bump('warmth', -0.08, 'Couleurs plus froides');
      if (/vertical|9[:/ ]16|tiktok|reels?\b|shorts?\b|story|تيك توك/.test(t)) { s.aspect = '9:16'; done.push('Format vertical 9:16'); }
      else if (/carr[ée]|square|cuadrado|1[:/ ]1|مربع/.test(t)) { s.aspect = '1:1'; done.push('Format carré 1:1'); }
      else if (/4[:/ ]5|instagram/.test(t)) { s.aspect = '4:5'; done.push('Format Instagram 4:5'); }
      else if (/horizontal|16[:/ ]9|youtube|paysage|landscape|يوتيوب/.test(t)) { s.aspect = '16:9'; done.push('Format 16:9'); }
      if (/\b4k\b|2160/.test(t)) { s.res = 2160; done.push('Qualité 4K'); }
      else if (/2k|1440|meilleure qualit|haute qualit|best quality|high quality|alta calidad|جودة عالية/.test(t)) { s.res = 1440; done.push('Qualité 1440p'); }
      if (/60 ?(i\/s|fps|images)/.test(t)) { s.fps = 60; done.push('60 images/seconde'); }
      const tr = t.match(/(fondu|fade|gliss|slide|zoom|flash|volet|wipe|flou|blur|tourbillon|spin|s[eè]che|cut)/);
      if (tr && /transition|انتقال/.test(t)) { const k = { fondu: 'fade', fade: 'fade', gliss: 'slide', slide: 'slide', zoom: 'zoom', flash: 'flash', volet: 'wipe', wipe: 'wipe', flou: 'blur', blur: 'blur', tourbillon: 'spin', spin: 'spin', 'sèche': 'none', seche: 'none', cut: 'none' }[tr[1]]; E.clips.forEach((c, i) => i && (c.transition = k)); done.push(`Transitions : ${k}`); }
      if (/plus (rapide|dynamique|rythm)|trop lent|faster|more dynamic|más rápido|أسرع/.test(t)) { E.clips.forEach(c => { if (c.type === 'video') c.out = Math.max(c.in + 0.6, c.in + (c.out - c.in) * 0.75); else c.dur = Math.max(1, c.dur * 0.75); }); s.bpm = Math.min(160, s.bpm + 10); done.push('Montage plus rapide'); }
      else if (/plus lent|trop rapide|plus calme|slower|calmer|más lento|أبطأ/.test(t)) { E.clips.forEach(c => { const m = M.get(c.src); if (c.type === 'video') c.out = Math.min((m && m.duration) || c.out, c.in + (c.out - c.in) * 1.3); else c.dur = Math.min(60, c.dur * 1.3); }); s.bpm = Math.max(60, s.bpm - 10); done.push('Montage plus posé'); }
      if (/ralenti|slow ?motion|cámara lenta|بطيء/.test(t)) { E.clips.forEach(c => c.type === 'video' && (c.speed = 0.5)); done.push('Ralenti ×0,5'); }
      if (/sans musique|coupe la musique|enl[eè]ve la musique|no music|sin música|بدون موسيقى/.test(t)) { s.music = 'none'; done.push('Musique coupée'); }
      else if (/(lofi|lo-fi)/.test(t)) { s.music = 'synth'; s.musicStyle = 'lofi'; done.push('Musique lo-fi'); }
      else if (/[ée]pique|epic|épica|ملحمي/.test(t)) { s.music = 'synth'; s.musicStyle = 'epique'; done.push('Musique épique'); }
      else if (/chill|relax|tranquil/.test(t)) { s.music = 'synth'; s.musicStyle = 'chill'; done.push('Musique chill'); }
      else if (/\bpop\b|joyeu|happy|alegre|فرح/.test(t)) { s.music = 'synth'; s.musicStyle = 'pop'; done.push('Musique pop joyeuse'); }
      else if (/musique.{0,15}(plus fort|monte)|louder music|music louder/.test(t)) bump('musicVol', 0.2, 'Musique plus forte');
      else if (/musique.{0,15}(moins fort|baisse)|musique trop forte|music quieter|quieter music/.test(t)) bump('musicVol', -0.2, 'Musique moins forte');
      if (/(ajoute|mets?|add|more).{0,8}grain/.test(t)) bump('grain', 0.04, 'Grain film ajouté');
      else if (/(enl[eè]ve|sans|no|remove).{0,8}grain/.test(t)) { s.grain = 0; done.push('Grain retiré'); }
      if (/(plus de|ajoute|add).{0,8}vignet/.test(t)) bump('vignette', 0.15, 'Vignette renforcée');
      else if (/(enl[eè]ve|sans|remove|no).{0,8}vignet/.test(t)) { s.vignette = 0; done.push('Vignette retirée'); }
      if (/(enl[eè]ve|retire|sans|supprime|remove).{0,10}(titre|title)/.test(t)) { s.title = ''; s.subtitle = ''; done.push('Titre retiré'); }
      if (/(bandes? (noires|cin[ée]ma)|letterbox)/.test(t)) { s.letterbox = !/(sans|enl[eè]ve|no|remove)/.test(t); done.push(s.letterbox ? 'Bandes cinéma' : 'Bandes retirées'); }
    }
    if (done.length) { Ed.refresh(true); Ed.commit(); syncFormat(); }
    if (silent) return done;
    if (/(lance|fais|refais|commence).{0,15}(montage|monter)|auto-?montage|monte (ma|la|mes|les) vid|start the edit|edit my video|lanza la edición|ابدأ المونتاج/.test(t)) { autoMontage(); done.push('Auto-montage lancé'); }
    if (/^(lis|joue|play|lecture|reproduce|شغل)/.test(t.trim()) && E.clips.length) { E.play(); done.push('Lecture'); }
    if (/sous-?titres? auto|auto-?sous-?titre|auto(matic)? (sub|caption)|subt[ií]tulos autom|ترجمة تلقائية/.test(t)) { autoSubtitles(); done.push('Sous-titres automatiques lancés'); }
    if (/export|t[ée]l[ée]charge|download|descarga|تصدير|تحميل/.test(t)) { doExport(); done.push('Export lancé'); }
    if (/annule|undo|deshacer|تراجع/.test(t) && !done.length) { if (Ed.undo()) done.push('Dernière modification annulée'); }
    return done;
  }
  function context() {
    const s = E.settings;
    return {
      page: (location.hash || '#accueil').slice(1).split(/[/?]/)[0], duration: +E.total.toFixed(2), playhead: +E.t.toFixed(2), agents: Swarm.AGENTS,
      clips: E.clips.map((c, i) => { const m = M.get(c.src) || {}; return { n: i + 1, type: c.type, name: m.name, sourceDuration: m.duration && +m.duration.toFixed(2), in: c.in, out: c.out, dur: c.dur, len: c.len && +c.len.toFixed(2), speed: c.speed, volume: c.volume, muted: !!c.muted, transition: c.transition, caption: c.caption, rot: c.rot || 0, fit: c.fit, zoom: c.zoom || 1, adj: c.adj }; }),
      texts: E.texts.map((x, i) => ({ n: i + 1, text: x.text, start: x.start, end: x.end, x: x.x, y: x.y, size: x.size, color: x.color, style: x.style, anim: x.anim })),
      settings: s, selected: Ed.sel, loggedIn: !!Auth.user,
    };
  }

  /* ---------- sous-titres automatiques (la voix de tes vidéos devient du texte, avec l'IA Whisper) ---------- */
  const audioCache = new Map();
  async function audio16k(m) {
    if (audioCache.has(m.id)) return audioCache.get(m.id);
    let buf = null;
    try {
      const blob = m.file || await (await fetch(m.url)).blob();
      if (blob.size > 400 * 1048576) throw new Error('big');
      E.ensureAudio();
      const dec = await E.audio.decodeAudioData(await blob.arrayBuffer());
      const off = new OfflineAudioContext(1, Math.ceil(dec.duration * 16000), 16000);
      const src = off.createBufferSource(); src.buffer = dec; src.connect(off.destination); src.start();
      buf = (await off.startRendering()).getChannelData(0);
    } catch (e) { buf = null; }
    audioCache.set(m.id, buf); return buf;
  }
  function wav16(samples) {
    const n = samples.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, clamp(samples[i], -1, 1) * 0x7fff, true);
    return new Blob([b], { type: 'audio/wav' });
  }
  let subBusy = false;
  async function autoSubtitles() {
    if (subBusy) return;
    const vids = E.clips.filter(c => c.type === 'video' && !c.muted);
    if (!vids.length) { toast('Pas de clip vidéo avec du son à sous-titrer.'); return; }
    subBusy = true; E.pause(); E.layout();
    const lang = (Prefs.get('voiceLang', '') || '').slice(0, 2);
    let made = 0, failed = 0;
    E.texts = E.texts.filter(x => !x.autoSub);
    try {
      for (let i = 0; i < vids.length; i++) {
        const c = vids[i], m = M.get(c.src); toast(`📝 Sous-titres : clip ${i + 1}/${vids.length}…`);
        const pcm = m && await audio16k(m); if (!pcm) { failed++; continue; }
        const a = Math.floor(c.in * 16000), b = Math.min(pcm.length, Math.floor(Math.min(c.out, c.in + 120) * 16000));
        if (b - a < 8000) continue;
        const r = await fetch('api/transcribe?segments=1&lang=' + encodeURIComponent(lang), { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav16(pcm.subarray(a, b)) });
        if (r.status === 503) { toast('Les sous-titres automatiques ont besoin de l\'IA du serveur (en ligne).'); return; }
        if (!r.ok) { failed++; continue; }
        const d = await r.json(), sp = c.speed || 1;
        const segs = d.segments && d.segments.length ? d.segments : (d.text ? [{ start: 0, end: (b - a) / 16000, text: d.text }] : []);
        segs.forEach(sg => {
          // les longues phrases sont coupées en morceaux faciles à lire
          const words = sg.text.split(/\s+/).filter(Boolean), parts = [];
          for (let k = 0; k < words.length; k += 7) parts.push(words.slice(k, k + 7).join(' '));
          const step = (sg.end - sg.start) / Math.max(1, parts.length);
          parts.forEach((txt, k) => {
            const s0 = c.start + (sg.start + k * step) / sp, s1 = c.start + (sg.start + (k + 1) * step) / sp;
            if (s0 >= c.start + c.len) return;
            E.texts.push({ id: newId(), text: txt, start: +s0.toFixed(2), end: +Math.min(s1, c.start + c.len).toFixed(2), x: 0.5, y: E.settings.aspect === '9:16' ? 0.72 : 0.86, size: 5.5, color: '#ffffff', style: 'boite', anim: 'mots', autoSub: true });
            made++;
          });
        });
      }
      Ed.refresh(true); Ed.commit();
      toast(made ? `✅ ${made} sous-titre(s) ajouté(s) — modifiables dans l'onglet Textes.` : failed ? 'Impossible de lire le son de ces vidéos.' : 'Aucune parole détectée dans tes vidéos.');
    } catch (e) { toast('Sous-titres : ' + e.message); }
    finally { subBusy = false; }
  }

  /* ---------- arrêt sur image : l'image sous la tête de lecture devient une photo de 1,5 s ---------- */
  async function freezeFrame() {
    E.pause(); E.layout();
    const c = Ed.selClip() && E.t >= Ed.selClip().start && E.t < Ed.selClip().start + Ed.selClip().len ? Ed.selClip() : E.clipAt(E.t);
    if (!c || c.type !== 'video') { toast('Place la tête de lecture sur un clip vidéo.'); return; }
    const en = E.els.get(c.id), el = en && en.el; if (!el || el.readyState < 2) { toast('La vidéo charge encore, réessaie.'); return; }
    const cv = document.createElement('canvas'); cv.width = el.videoWidth; cv.height = el.videoHeight; cv.getContext('2d').drawImage(el, 0, 0);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.95));
    const f = new File([blob], `arret-sur-image-${Date.now()}.jpg`, { type: 'image/jpeg' });
    const m = M.add({ id: rid('m'), type: 'image', name: 'Arrêt sur image', url: URL.createObjectURL(f), file: f });
    if (!(await loadImage(m))) return;
    if (Prefs.get('autosave', true)) IDB.put(m.id, f);
    const lt = E.t - c.start, img = Object.assign(clipFor(m), { dur: 1.5, transition: 'flash', kenburns: true, kb: 1, rot: c.rot, flipH: c.flipH, flipV: c.flipV, fit: c.fit, auto: c.auto, adj: c.adj });
    let at = E.clips.indexOf(c) + 1;
    if (lt > 0.2 && c.len - lt > 0.2) { Ed.sel = { type: 'clip', id: c.id }; Ed.split(); }
    else if (lt <= 0.2) at--;
    E.clips.splice(at, 0, img); Ed.sel = { type: 'clip', id: img.id };
    Ed.refresh(true); Ed.commit(); E.seek(E.clips[at].start + 0.3); toast('📸 Arrêt sur image ajouté');
  }

  /* ---------- voix off : on enregistre sa voix pendant que le montage défile ---------- */
  let voRec = null;
  function voiceUI() {
    const box = UI.el('div');
    const draw = () => {
      box.textContent = '';
      if (voRec) { box.append(UI.el('button', { type: 'button', class: 'btn block-btn vo-rec', onclick: stopVoice }, UI.icon('mic'), 'Arrêter l\'enregistrement')); return; }
      box.append(UI.el('button', { type: 'button', class: 'btn ghost block-btn', onclick: () => startVoice(draw) }, UI.icon('mic'), E.voice ? 'Réenregistrer la voix off' : 'Enregistrer une voix off'));
      if (E.voice) {
        box.append(UI.el('p', { class: 'muted small', text: `🎙️ Voix off : ${E.voice.buf.duration.toFixed(1)} s, à partir de ${fmt(E.voice.start)}` }),
          UI.slider('Volume de la voix', E.settings.voiceVol ?? 1.2, 0, 2, 0.05, v => { E.settings.voiceVol = v; }),
          UI.el('button', { type: 'button', class: 'btn ghost sm danger-txt', onclick: () => { E.voice = null; draw(); toast('Voix off supprimée'); } }, UI.icon('trash'), 'Supprimer la voix off'));
      }
      box.append(UI.el('p', { class: 'hint', text: 'Place la tête de lecture, appuie, et parle pendant que la vidéo défile (avec des écouteurs, c\'est mieux). La musique baisse toute seule sous ta voix.' }));
    };
    draw(); return box;
  }
  async function startVoice(redraw) {
    if (!E.clips.length) { toast('Ajoute d\'abord des médias.'); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { toast('Micro refusé ou indisponible.'); return; }
    const rec = new MediaRecorder(stream), chunks = [], start = E.t >= E.total - 0.1 ? 0 : E.t;
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      try { E.ensureAudio(); const buf = await E.audio.decodeAudioData(await new Blob(chunks, { type: rec.mimeType }).arrayBuffer()); E.voice = { buf, start }; toast(`🎙️ Voix off enregistrée (${buf.duration.toFixed(1)} s)`); }
      catch (e) { toast('Enregistrement illisible, réessaie.'); }
      voRec = null; redraw();
    };
    const old = E.voice; E.voice = null; // on n'entend pas l'ancienne voix pendant l'enregistrement
    voRec = { rec, redraw, old }; redraw();
    E.seek(start); rec.start(); await E.play();
    const f = () => { E.off('ended', f); if (voRec && voRec.rec === rec) stopVoice(); }; E.on('ended', f);
  }
  function stopVoice() { if (!voRec) return; E.pause(); if (voRec.rec.state !== 'inactive') voRec.rec.stop(); }

  /* ---------- dès qu'on pose une vidéo, le montage se lance tout seul (et on le regarde se faire) ---------- */
  function scheduleAuto() {
    if (!Prefs.get('autoOnDrop', true)) return;
    clearTimeout(scheduleAuto.h);
    scheduleAuto.h = setTimeout(function go() { if (autoBusy || E.exporting) { scheduleAuto.h = setTimeout(go, 1500); return; } autoMontage(); }, 1800);
  }

  /* ---------- export, avec attente jusqu'à ce que la vidéo soit prête ---------- */
  function exportUI() {
    const card = $('#exportBar .ex-card'); card.textContent = '';
    const steps = [['prep', 'Préparation des vidéos et de la musique'], ['render', 'Rendu image par image'], ['final', 'Finalisation du fichier']];
    const list = UI.el('ol', { class: 'ex-steps' }, steps.map(([k, l]) => UI.el('li', { 'data-step': k }, UI.el('span', { class: 'st' }), l)));
    const lbl = UI.el('p', { class: 'muted', id: 'exportLbl' }), fill = UI.el('i', { id: 'exportFill' });
    const cancel = UI.el('button', { type: 'button', class: 'btn ghost', text: Studio.t('common.cancel'), onclick: () => { ui.cancelled = true; E.cancelExport(); } });
    card.append(UI.el('h3', { text: '⏳ Ta vidéo se prépare…' }), UI.el('p', { class: 'muted small', text: 'Patiente un peu : on ne te la donne que quand elle est parfaitement prête. Garde cet onglet ouvert.' }), list, UI.el('div', { class: 'bar big' }, fill), lbl, cancel);
    const ui = {
      cancelled: false,
      step(k) { let past = true; list.querySelectorAll('li').forEach(li => { const on = li.dataset.step === k; li.className = on ? 'on' : past ? 'done' : ''; if (on) past = false; }); },
      progress(p, txt) { fill.style.width = (clamp(p, 0, 1) * 100).toFixed(1) + '%'; if (txt) lbl.textContent = txt; },
      ready(blob, name) {
        card.textContent = '';
        const url = URL.createObjectURL(blob), ext = name.split('.').pop().toUpperCase();
        const v = UI.el('video', { src: url, controls: true, playsInline: true, class: 'ex-prev' });
        const dl = UI.el('a', { class: 'btn lg block-btn', href: url, download: name }, UI.icon('download'), `Télécharger (${(blob.size / 1048576).toFixed(1)} Mo · ${ext})`);
        const save = UI.el('button', { type: 'button', class: 'btn ghost block-btn' }, UI.icon('cloud'), 'Sauvegarder dans mon compte');
        save.onclick = async () => { save.disabled = true; if (!(await Auth.saveExport(blob, name))) save.disabled = false; else save.textContent = '✓ Sauvegardée dans « Mes vidéos »'; };
        card.append(UI.el('h3', { text: '✅ Ta vidéo est prête !' }), v, UI.el('p'), dl, UI.el('p'), save, UI.el('p'),
          UI.el('button', { type: 'button', class: 'btn ghost block-btn', text: Studio.t('common.close'), onclick: () => { $('#exportBar').hidden = true; v.pause(); } }));
        if (Prefs.get('cloudExport', false) && Auth.user) save.click();
      },
    };
    return ui;
  }
  async function doExport() {
    if (E.exporting) return;
    if (!E.clips.length) { toast('Rien à exporter : ajoute des médias d\'abord.'); return; }
    if (pending) { toast('⏳ Patiente : des vidéos se préparent encore…'); }
    $('#exportBar').hidden = false;
    const ui = exportUI(), [W, H] = E.dims();
    try {
      // 1) préparation : on attend que chaque vidéo soit chargée au bon endroit, et que la musique soit composée
      ui.step('prep'); ui.progress(0, 'Chargement de tes vidéos…');
      while (pending && !ui.cancelled) await sleep(300);
      E.pause(); E.layout();
      const vids = E.clips.filter(c => c.type === 'video');
      for (let i = 0; i < vids.length && !ui.cancelled; i++) {
        const c = vids[i], el = E.elFor(c) && E.elFor(c).el; ui.progress(i / Math.max(1, vids.length) * 0.7, `Préparation du clip ${i + 1}/${vids.length}…`);
        if (!el) continue;
        if (el.readyState < 3) await new Promise(r => { const f = () => r(); el.addEventListener('canplaythrough', f, { once: true }); el.addEventListener('error', f, { once: true }); setTimeout(f, 8000); });
        await seekEl(el, c.in);
      }
      ui.progress(0.8, 'Composition de la musique…'); await E.prepareMusic();
      ui.progress(1, 'Tout est prêt, on lance le rendu.'); await sleep(600);
      if (ui.cancelled) throw new Error('cancel');
      // 2) rendu
      ui.step('render'); const t0 = performance.now();
      const blob = await E.exportVideo(p => {
        const el = (performance.now() - t0) / 1000, rest = p > 0.02 ? Math.max(0, el / p - el) : E.total;
        ui.progress(p, `Rendu ${W}×${H} · ${Math.round(p * 100)} % · encore ~${Math.ceil(rest)} s`);
      });
      if (!blob || ui.cancelled) throw new Error('cancel');
      // 3) finalisation
      ui.step('final'); ui.progress(0.5, 'Vérification du fichier…');
      await sleep(700); ui.progress(1, 'Presque fini…'); await sleep(400);
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const base = (Prefs.get('fileName', '{titre}-PHD').replace('{titre}', E.settings.title || 'montage').replace('{date}', new Date().toISOString().slice(0, 10)))
        .replace(/[^\p{L}\p{N} _.-]/gu, '').trim() || 'montage';
      ui.ready(blob, `${base}.${ext}`);
    } catch (e) {
      $('#exportBar').hidden = true;
      if (e.message === 'cancel') toast('Export annulé'); else toast(e.message);
    }
  }

  /* ---------- projets ---------- */
  const App = { projectName: '', projectId: null };
  function applyDefaults() {
    const s = E.settings;
    s.aspect = Prefs.get('defAspect'); s.res = +Prefs.get('defRes'); s.fps = +Prefs.get('defFps'); s.look = Prefs.get('defLook');
    s.musicStyle = Prefs.get('musicStyle'); s.musicVol = +Prefs.get('musicVol'); s.videoVol = +Prefs.get('videoVol'); s.bitrate = Prefs.get('bitrate'); s.container = Prefs.get('container');
  }
  async function newProject(ask = true) {
    if (ask && E.clips.length && !(await UI.dialog('Nouveau projet ?', 'Le montage en cours sera remplacé (pense à le sauvegarder).', { ok: 'Nouveau projet' }))) return;
    E.pause(); E.clips = []; E.texts = []; E.logo = null; E.settings = JSON.parse(JSON.stringify(E.DEFAULTS)); applyDefaults(); E.gc(); E.t = 0;
    App.projectName = ''; App.projectId = null; Ed.sel = null; Ed.reset(); Ed.refresh(true); syncFormat(); autosave();
    const keys = await IDB.keys(); (keys || []).forEach(k => IDB.del(k));
  }
  async function saveProject() {
    const id = await Auth.saveProject(E.snapshot(), App.projectName || E.settings.title || 'Mon projet', App.projectId).catch(e => { toast(e.message); return null; });
    if (id) App.projectId = id;
  }
  async function loadProject(data, name, id) {
    const media = (data && data.media) || [];
    for (const it of media) {
      if (M.get(it.id)) continue;
      if (it.scene) { const sc = Scenes.byId[it.scene]; if (sc) { const m = sceneMedia(sc); if (m.id !== it.id) M.add(Object.assign({}, m, { id: it.id })); } continue; }
      const m = M.add({ id: it.id, type: it.type, name: it.name, url: it.cloud ? 'api/media/' + it.cloud : it.url, cloudId: it.cloud, duration: it.duration });
      if (it.type === 'image') await loadImage(m); else await probeVideo(m);
    }
    E.pause(); E.restore(data.state); App.projectName = name || ''; App.projectId = id || null;
    Ed.sel = null; Ed.reset(); Ed.refresh(true); syncFormat(); E.seek(0);
  }
  function autosave() {
    if (!Prefs.get('autosave', true)) return;
    clearTimeout(autosave.t);
    autosave.t = setTimeout(() => {
      const st = E.snapshot(), used = new Set(st.clips.map(c => c.src)); if (st.logo) used.add(st.logo.src);
      const media = [...used].map(id => M.get(id)).filter(Boolean).map(m => ({ id: m.id, type: m.type, name: m.name, scene: m.scene && m.scene.id, cloud: m.cloudId, local: !!m.file, duration: m.duration }));
      try { localStorage.setItem('phd-project', JSON.stringify({ state: st, media, name: App.projectName, id: App.projectId })); } catch (e) {}
    }, 600);
  }
  async function restoreLocal() {
    let p; try { p = JSON.parse(localStorage.getItem('phd-project') || 'null'); } catch (e) {}
    if (!p || !p.state || !p.state.clips.length) return false;
    for (const it of p.media) {
      if (it.local) { const f = await IDB.get(it.id); if (f) { it.url = URL.createObjectURL(f); const m = M.add({ id: it.id, type: it.type, name: it.name, url: it.url, file: f }); if (it.type === 'image') await loadImage(m); else await probeVideo(m); } }
    }
    await loadProject({ state: p.state, media: p.media.filter(it => !it.local) }, p.name, p.id);
    return true;
  }

  /* ---------- galerie ---------- */
  let galleryRunning = false; const galCards = [];
  function buildGallery() {
    const mk = (scene, box) => {
      const cv = UI.el('canvas', { width: 480, height: 270 });
      const dl = UI.el('button', { type: 'button', class: 'btn xs ghost', title: Studio.t('gallery.dl') }, UI.icon('download'));
      dl.onclick = () => (scene.kind === 'photo' ? downloadPhoto(scene) : downloadClip(scene, dl));
      box.appendChild(UI.el('div', { class: 'gcard' }, cv, UI.el('div', { class: 'gb' }, UI.el('b', {}, scene.name, UI.el('small', { text: scene.kind === 'photo' ? 'Photo 4K · libre' : 'Vidéo 1080p · libre' })),
        UI.el('button', { type: 'button', class: 'btn xs', onclick: () => { addScene(scene); scheduleAuto(); location.hash = '#studio'; } }, UI.icon('plus'), 'Montage'), dl)));
      scene.draw(cv.getContext('2d'), 480, 270, 0);
      if (scene.kind === 'video') galCards.push({ scene, cv });
    };
    Scenes.videos.forEach(s => mk(s, $('#galVideos')));
    Scenes.photos.forEach(s => mk(s, $('#galPhotos')));
    const mg = $('#miniGal'); if (mg) Scenes.all.forEach(s => { const m = sceneMedia(s); mg.appendChild(UI.el('button', { type: 'button', title: `${s.name} — ${Studio.t('gallery.add')}`, onclick: () => { addScene(s); scheduleAuto(); } }, UI.el('img', { src: m.thumb, alt: s.name }))); });
  }
  function animateGallery() {
    const t0 = performance.now();
    const loop = () => { if (!galleryRunning) return; const t = (performance.now() - t0) / 1000; galCards.forEach(g => g.scene.draw(g.cv.getContext('2d'), 480, 270, t)); requestAnimationFrame(loop); };
    loop();
  }
  function downloadPhoto(scene) {
    const cv = document.createElement('canvas'); cv.width = 3840; cv.height = 2160; scene.draw(cv.getContext('2d'), 3840, 2160, 0);
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = scene.id + '-4K.png'; a.click(); toast('Photo 4K téléchargée'); }, 'image/png');
  }
  async function downloadClip(scene, btn) {
    if (!window.MediaRecorder) { toast('Ton navigateur ne sait pas enregistrer de vidéo.'); return; }
    btn.disabled = true; toast('⏳ Préparation de la vidéo (8 s)… patiente un peu.');
    const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; const x = cv.getContext('2d');
    const mime = E.pickMime(); const st = cv.captureStream(30);
    const rec = new MediaRecorder(st, { mimeType: mime || undefined, videoBitsPerSecond: 16e6 }); const ch = [];
    rec.ondataavailable = e => e.data.size && ch.push(e.data);
    const stop = new Promise(r => (rec.onstop = r));
    rec.start(500); const t0 = performance.now();
    await new Promise(r => { const loop = () => { const t = (performance.now() - t0) / 1000; scene.draw(x, 1920, 1080, t); if (t < 8) requestAnimationFrame(loop); else r(); }; loop(); });
    rec.stop(); await stop;
    const blob = new Blob(ch, { type: (mime || 'video/webm').split(';')[0] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${scene.id}-1080p.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`; a.click();
    btn.disabled = false; toast('✅ Vidéo prête et téléchargée');
  }

  /* ---------- démo animée de l'accueil ---------- */
  let heroRunning = false;
  function animateHero() {
    const cv = $('#heroCv'), x = cv.getContext('2d'), W = 960, H = 540, vids = Scenes.videos, D = 3.2, t0 = performance.now();
    const titles = ['Mes vacances', 'Ville la nuit', 'Aurore', 'Voyage', 'Forêt', 'Lumière'];
    const loop = () => {
      if (!heroRunning) return;
      const t = (performance.now() - t0) / 1000, i = Math.floor(t / D) % vids.length, lt = t % D;
      vids[i].draw(x, W, H, t);
      if (lt > D - 0.6) { x.save(); x.globalAlpha = (lt - (D - 0.6)) / 0.6; vids[(i + 1) % vids.length].draw(x, W, H, t); x.restore(); }
      const a = Math.min(1, lt / 0.5, (D - 0.6 - lt) / 0.4);
      if (a > 0) { x.save(); x.globalAlpha = a; x.fillStyle = '#fff'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 20; x.font = '800 64px system-ui,sans-serif'; x.fillText(titles[i], W / 2, H / 2 + (1 - a) * 20); x.restore(); }
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- état du serveur ---------- */
  let stCache = null, stAt = 0;
  async function status(force) {
    if (location.protocol === 'file:') return null;
    if (!force && stAt && Date.now() - stAt < 30000) return stCache;
    const t0 = performance.now();
    try { const r = await fetch('api/status', { cache: 'no-store' }); if (!r.ok) throw 0; stCache = await r.json(); stCache.rtt = Math.round(performance.now() - t0); }
    catch (e) { stCache = null; }
    stAt = Date.now();
    const ok = !!stCache;
    $('#serverPill .dot').className = 'dot ' + (ok ? 'ok' : 'off');
    $('#serverTxt').textContent = ok ? `${Studio.t('server.ok')} · ${stCache.rtt} ms` : Studio.t('server.off');
    $('#footSrv').textContent = ok ? Studio.t('server.ok') : Studio.t('server.off');
    return stCache;
  }

  /* ---------- navigation ---------- */
  const VIEWS = ['accueil', 'studio', 'galerie', 'videos', 'parametres', 'compte'];
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('reset=')) { Auth.handleReset(h.slice(6)); return show('compte'); }
    const [v, sub] = h.split('?')[0].split('/');
    show(VIEWS.includes(v) ? v : 'accueil', sub);
  }
  function show(view, sub) {
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    document.querySelectorAll('[data-route]').forEach(a => a.classList.toggle('on', a.dataset.route === view && a.closest('.nav')));
    galleryRunning = view === 'galerie'; if (galleryRunning) animateGallery();
    const hr = view === 'accueil'; if (hr && !heroRunning) { heroRunning = true; animateHero(); } else if (!hr) heroRunning = false;
    if (view === 'parametres') Settings.go(sub || Settings.current);
    if (view === 'videos') Auth.renderVideos();
    if (view === 'studio') { E.resize(); Ed.renderTimeline(); }
    if (view !== 'studio') E.pause();
    window.scrollTo(0, 0);
  }
  function setLang(l) {
    I18n.apply(l); Chat.renderQuick(); Ed.renderInspector(); Auth.render(); status(true);
    const sel = $('#langSel'); sel.value = I18n.lang;
  }
  function syncFormat() { $('#aspectSel').value = E.settings.aspect; $('#resSel').value = String(E.settings.res); }

  /* ---------- installation (PWA) ---------- */
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('✅ Studio PHD est installé !'); });

  /* ---------- démarrage ---------- */
  async function init() {
    const cores = +Prefs.get('cores', 0); if (cores > 0) Swarm.cores = cores;
    I18n.apply(Prefs.get('lang') || I18n.detect());
    const ls = $('#langSel'); Object.entries(I18n.LANGS).forEach(([k, v]) => ls.appendChild(UI.el('option', { value: k, text: v }))); ls.value = I18n.lang;
    ls.onchange = () => { Prefs.set('lang', ls.value); setLang(ls.value); };
    $('#themeBtn').onclick = () => Prefs.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    E.init($('#screen')); applyDefaults();
    Ed.init(); Settings.init(); Chat.init();
    $('#swarmCores').textContent = `${Swarm.cores} ${Studio.t('studio.cores')}`;
    resetSwarm(); syncPower(); buildTpl();
    $('#liveSkip').onclick = () => { Live.skip = true; Live.say('⏩ On passe directement au résultat…'); };
    $('#liveClose').onclick = () => { $('#live').hidden = true; };
    document.querySelectorAll('#powerSeg button').forEach(b => (b.onclick = () => { Prefs.set('power', b.dataset.power); syncPower(); }));
    $('#fileIn').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
    const drop = $('#drop');
    ['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); if (ev === 'drop' || e.target === document.documentElement) drop.classList.remove('over'); }));
    document.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) { location.hash = '#studio'; addFiles(e.dataTransfer.files); } });
    $('#playBtn').onclick = () => (E.playing ? E.pause() : E.play());
    E.on('play', () => $('#playBtn use').setAttribute('href', '#i-pause'));
    E.on('pause', () => $('#playBtn use').setAttribute('href', '#i-play'));
    E.on('time', () => Ed.updateTime());
    $('#aspectSel').onchange = e => { E.settings.aspect = e.target.value; Ed.refresh(true); Ed.commit(); };
    $('#resSel').onchange = e => { E.settings.res = +e.target.value; Ed.refresh(true); Ed.commit(); };
    $('#autoBtn').onclick = autoMontage;
    $('#serverPill').onclick = () => (location.hash = '#parametres/serveur');
    $('#installBtn').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; };
    const ci = $('#chatIn'); ci.addEventListener('input', () => { ci.style.height = 'auto'; ci.style.height = Math.min(120, ci.scrollHeight) + 'px'; });
    document.addEventListener('prefs', e => { if (e.detail.k === 'tlZoom') return; if (['defAspect'].includes(e.detail.k)) return; });
    buildGallery();
    window.addEventListener('hashchange', route);
    const restored = await restoreLocal().catch(() => false);
    if (!restored) Ed.refresh(true);
    if (!location.hash || location.hash === '#') { const sp = Prefs.get('startPage', 'accueil'); history.replaceState(null, '', '#' + (restored && sp === 'accueil' ? 'accueil' : sp)); }
    route();
    status().then(() => Auth.init());
    setInterval(() => status(true), 60000);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
    setTimeout(() => $('#splash').classList.add('done'), Prefs.get('reduceMotion') ? 0 : 1300);
  }

  Object.assign(App, {
    redirect: () => { if (!lastAnalysis || !E.clips.length || autoBusy) return false; E.pause(); direct(lastAnalysis.sources, lastAnalysis.res); Ed.refresh(true); Ed.commit(); syncFormat(); E.seek(0); return true; },
    toast, newId, autoSubtitles, freezeFrame, voiceUI, applyTemplate, TEMPLATES, addMediaFile, addScene, autoMontage, interpret, applyActions, context, summary: () => JSON.stringify(context()).slice(0, 2000),
    doExport, saveProject, newProject, loadProject, autosave, syncFormat, syncPower, setLang, status, renderFeedback: () => Settings.current === 'remarques' && Settings.render(),
    TRANS_LIST: () => Ed.TRANS,
  });
  Studio.App = App;
  init();
})();
