/* Studio PHD — interface : import, galerie, timeline, réglages, auto-montage, remarques, export, installation. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const E = Studio.Engine, Scenes = Studio.Scenes, Swarm = Studio.Swarm, Chat = Studio.Chat;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = t => { t = Math.max(0, t || 0); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
  let uid = 1;
  const TRANS = { fade: 'Fondu', slide: 'Glissement', zoom: 'Zoom', flash: 'Flash', wipe: 'Volet', blur: 'Flou', none: 'Coupe sèche' };

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2800); }

  /* ---------- réglages persistants ---------- */
  const SKEY = 'phd-settings';
  const SAVED = ['aspect', 'res', 'look', 'brightness', 'contrast', 'saturation', 'warmth', 'vignette', 'grain', 'transDur', 'title', 'subtitle', 'endText', 'music', 'musicVol', 'videoVol', 'bpm'];
  function loadSettings() { try { const s = JSON.parse(localStorage.getItem(SKEY) || '{}'); SAVED.forEach(k => k in s && (E.settings[k] = s[k])); } catch (e) {} }
  function saveSettings() { const o = {}; SAVED.forEach(k => (o[k] = E.settings[k])); localStorage.setItem(SKEY, JSON.stringify(o)); }

  /* ---------- vues ---------- */
  function show(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    galleryRunning = view === 'gallery'; if (galleryRunning) animateGallery();
  }

  /* ---------- médias ---------- */
  function thumbFrom(drawFn) {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; drawFn(cv.getContext('2d'), 320, 180); return cv.toDataURL('image/jpeg', 0.75);
  }
  function addVideo(url, name) {
    const el = document.createElement('video');
    el.preload = 'auto'; el.playsInline = true; el.src = url;
    const c = { id: uid++, type: 'video', name, el, in: 0, out: 0, duration: 0, transition: 'fade', caption: '', auto: { b: 1, c: 1, s: 1 }, volume: 1, ready: false };
    el.addEventListener('loadedmetadata', () => {
      const ok = () => {
        c.duration = el.duration; c.out = Math.min(el.duration, 12); c.ready = true;
        el.currentTime = Math.min(0.5, el.duration / 3);
        el.addEventListener('seeked', () => { c.thumb = thumbFrom((x, w, h) => { const s = Math.max(w / el.videoWidth, h / el.videoHeight); x.drawImage(el, (w - el.videoWidth * s) / 2, (h - el.videoHeight * s) / 2, el.videoWidth * s, el.videoHeight * s); }); renderTimeline(); }, { once: true });
        refresh(true);
      };
      if (!isFinite(el.duration)) { // certains WebM n'annoncent pas leur durée
        el.currentTime = 1e7; el.addEventListener('durationchange', function f() { if (isFinite(el.duration)) { el.removeEventListener('durationchange', f); el.currentTime = 0; ok(); } });
      } else ok();
    });
    el.addEventListener('seeked', () => { if (!E.playing) E.render(); });
    el.addEventListener('error', () => { toast(`Impossible de lire « ${name} » (format non pris en charge par ton navigateur).`); removeClip(c.id); });
    E.attachMedia(c); E.clips.push(c); refresh(true);
  }
  function addImage(url, name) {
    const el = new Image();
    const c = { id: uid++, type: 'image', name, el, dur: 3, transition: 'fade', caption: '', auto: { b: 1, c: 1, s: 1 }, kb: Math.random() > 0.5 ? 1 : -1 };
    el.onload = () => { c.thumb = thumbFrom((x, w, h) => { const s = Math.max(w / el.naturalWidth, h / el.naturalHeight); x.drawImage(el, (w - el.naturalWidth * s) / 2, (h - el.naturalHeight * s) / 2, el.naturalWidth * s, el.naturalHeight * s); }); refresh(true); };
    el.onerror = () => { toast(`Image illisible : ${name}`); removeClip(c.id); };
    el.src = url; E.clips.push(c); refresh(true);
  }
  function addScene(scene) {
    const c = { id: uid++, type: 'scene', name: scene.name, scene, dur: scene.kind === 'video' ? 5 : 3.5, offset: Math.random() * 20, transition: 'fade', caption: '', auto: { b: 1, c: 1, s: 1 }, kb: Math.random() > 0.5 ? 1 : -1 };
    c.thumb = thumbFrom((x, w, h) => scene.draw(x, w, h, c.offset));
    E.clips.push(c); refresh(true);
    toast(`« ${scene.name} » ajouté au montage`);
  }
  function addFiles(files) {
    let n = 0;
    [...files].forEach(f => {
      if (f.size > 4 * 1024 * 1024 * 1024) { toast(`${f.name} est trop gros (max 4 Go)`); return; }
      const url = URL.createObjectURL(f);
      if (f.type.startsWith('video/')) { addVideo(url, f.name); n++; }
      else if (f.type.startsWith('image/') && !/svg/.test(f.type)) { addImage(url, f.name); n++; }
    });
    if (n) toast(`${n} média(s) ajouté(s). Clique sur ✨ Auto-montage PHD !`);
  }
  function removeClip(id) {
    const i = E.clips.findIndex(c => c.id === id); if (i < 0) return;
    const [c] = E.clips.splice(i, 1);
    if (c.type === 'video') { c.el.pause(); }
    refresh(true);
  }

  /* ---------- timeline ---------- */
  function refresh(structural) {
    E.layout(); E.resize();
    $('#emptyHint').hidden = E.clips.length > 0;
    if (structural) renderTimeline();
    $('#tlInfo').textContent = E.clips.length ? `${E.clips.length} clip(s) · ${fmt(E.total)} · ${E.dims().join('×')}` : '';
    if (!E.playing) E.seek(E.t);
    updateTime();
  }
  function renderTimeline() {
    const tl = $('#timeline'); tl.textContent = '';
    E.clips.forEach((c, i) => {
      const d = document.createElement('div'); d.className = 'clip'; d.dataset.id = c.id;
      const img = document.createElement('img'); img.className = 'thumb'; img.alt = ''; if (c.thumb) img.src = c.thumb; d.appendChild(img);
      const meta = document.createElement('div'); meta.className = 'meta';
      const b = document.createElement('b'); b.textContent = `${i + 1}. ${c.name}`; b.title = c.name;
      const sp = document.createElement('span'); sp.textContent = `${{ video: '🎥', image: '📷', scene: c.scene && c.scene.kind === 'photo' ? '📷' : '🎥' }[c.type]} ${E.clipLen(c).toFixed(1)} s`;
      meta.append(b, sp); d.appendChild(meta);
      const body = document.createElement('div'); body.className = 'body';
      const num = (label, key, min, max) => {
        const l = document.createElement('label'); l.textContent = label;
        const inp = document.createElement('input'); inp.type = 'number'; inp.step = '0.1'; inp.min = min; inp.max = max; inp.value = (+c[key]).toFixed(1);
        inp.onchange = () => {
          let v = clamp(parseFloat(inp.value) || 0, min, max);
          if (key === 'in') v = Math.min(v, c.out - 0.2); if (key === 'out') v = Math.max(v, c.in + 0.2);
          c[key] = v; refresh(true);
        };
        l.appendChild(inp); return l;
      };
      const row = document.createElement('div'); row.className = 'row2';
      if (c.type === 'video') row.append(num('Début (s)', 'in', 0, c.duration || 0), num('Fin (s)', 'out', 0, c.duration || 0));
      else row.append(num('Durée (s)', 'dur', 0.5, 30), document.createElement('span'));
      body.appendChild(row);
      const ls = document.createElement('label'); ls.textContent = i === 0 ? 'Entrée' : 'Transition';
      const sel = document.createElement('select');
      Object.entries(TRANS).forEach(([k, v]) => { const o = document.createElement('option'); o.value = k; o.textContent = v; sel.appendChild(o); });
      sel.value = c.transition; sel.disabled = i === 0; sel.onchange = () => { c.transition = sel.value; refresh(true); };
      ls.appendChild(sel); body.appendChild(ls);
      const cap = document.createElement('input'); cap.placeholder = 'Sous-titre sur ce clip…'; cap.maxLength = 80; cap.value = c.caption || '';
      cap.oninput = () => { c.caption = cap.value; if (!E.playing) E.render(); };
      body.appendChild(cap);
      const acts = document.createElement('div'); acts.className = 'acts';
      [['◀', 'Avancer', () => move(i, -1)], ['▶', 'Reculer', () => move(i, 1)], ['⏵', 'Aller à ce clip', () => E.seek(c.start + 0.01)], ['✕', 'Supprimer', () => removeClip(c.id)]].forEach(([t, title, fn]) => {
        const bt = document.createElement('button'); bt.textContent = t; bt.title = title; bt.onclick = fn; acts.appendChild(bt);
      });
      body.appendChild(acts); d.appendChild(body); tl.appendChild(d);
    });
  }
  function move(i, dir) { const j = i + dir; if (j < 0 || j >= E.clips.length) return; [E.clips[i], E.clips[j]] = [E.clips[j], E.clips[i]]; refresh(true); }
  function updateTime() {
    $('#timeLbl').textContent = `${fmt(E.t)} / ${fmt(E.total)}`;
    if (!scrubbing) $('#scrub').value = E.total ? Math.round(E.t / E.total * 1000) : 0;
    const act = E.activeAt(E.t).map(c => c.id);
    document.querySelectorAll('.clip').forEach(d => d.classList.toggle('playing', act.includes(+d.dataset.id)));
  }
  let scrubbing = false;

  /* ---------- réglages ---------- */
  const SLIDERS = [
    ['brightness', 'Luminosité', 0.5, 1.6, 0.01], ['contrast', 'Contraste', 0.5, 1.8, 0.01], ['saturation', 'Couleurs', 0, 2, 0.01],
    ['warmth', 'Chaleur', -0.3, 0.3, 0.01], ['vignette', 'Vignette', 0, 0.8, 0.01], ['grain', 'Grain film', 0, 0.25, 0.005], ['transDur', 'Transitions (s)', 0.2, 2, 0.05],
  ];
  const AUDIO_SLIDERS = [['musicVol', 'Vol. musique', 0, 1.5, 0.01], ['videoVol', 'Vol. vidéos', 0, 1.5, 0.01], ['bpm', 'Tempo (BPM)', 70, 150, 1]];
  function buildSliders(box, list) {
    list.forEach(([k, label, min, max, step]) => {
      const row = document.createElement('div'); row.className = 'sl';
      const l = document.createElement('span'); l.textContent = label;
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = E.settings[k]; inp.dataset.k = k;
      const out = document.createElement('output'); out.textContent = (+E.settings[k]).toFixed(k === 'bpm' ? 0 : 2);
      inp.oninput = () => { E.settings[k] = +inp.value; out.textContent = (+inp.value).toFixed(k === 'bpm' ? 0 : 2); saveSettings(); if (k === 'transDur') refresh(); else if (!E.playing) E.render(); };
      row.append(l, inp, out); box.appendChild(row);
    });
  }
  function syncControls() {
    document.querySelectorAll('.sl input').forEach(inp => { inp.value = E.settings[inp.dataset.k]; inp.nextSibling.textContent = (+E.settings[inp.dataset.k]).toFixed(inp.dataset.k === 'bpm' ? 0 : 2); });
    document.querySelectorAll('#looks button').forEach(b => b.classList.toggle('on', b.dataset.look === E.settings.look));
    $('#aspectSel').value = E.settings.aspect; $('#resSel').value = String(E.settings.res);
    $('#titleIn').value = E.settings.title; $('#subIn').value = E.settings.subtitle; $('#endIn').value = E.settings.endText;
    $('#musicSel').value = E.settings.music === 'file' && !E.fileBuf ? 'synth' : E.settings.music;
    saveSettings();
  }
  function setLook(k) { E.settings.look = k; syncControls(); if (!E.playing) E.render(); }

  /* ---------- auto-montage : l'essaim ---------- */
  const SW = $('#swarmCv'), SX = SW.getContext('2d');
  const swarmImg = SX.createImageData(400, 250);
  const COLORS = [[139, 92, 246], [236, 72, 153], [34, 211, 238], [250, 204, 21], [34, 197, 94], [249, 115, 22], [96, 165, 250], [244, 63, 94]];
  function resetSwarm() { for (let i = 0; i < swarmImg.data.length; i += 4) { swarmImg.data[i] = 22; swarmImg.data[i + 1] = 22; swarmImg.data[i + 2] = 36; swarmImg.data[i + 3] = 255; } SX.putImageData(swarmImg, 0, 0); }
  let swarmDirty = false;
  function lightAgents(g0, n, wid) {
    const col = COLORS[wid % COLORS.length];
    for (let k = g0; k < g0 + n && k < 100000; k++) { const p = k * 4; swarmImg.data[p] = col[0]; swarmImg.data[p + 1] = col[1]; swarmImg.data[p + 2] = col[2]; }
    if (!swarmDirty) { swarmDirty = true; requestAnimationFrame(() => { SX.putImageData(swarmImg, 0, 0); swarmDirty = false; }); }
  }
  function seekVideo(el, t) {
    return new Promise(r => { let done = false; const f = () => { if (done) return; done = true; el.removeEventListener('seeked', f); r(); }; el.addEventListener('seeked', f); el.currentTime = t; setTimeout(f, 2000); });
  }
  async function drawSample(x, c, u, w, h) {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const cover = (src, sw, sh, z = 1, ox = 0) => { if (!sw) return; const s = Math.max(w / sw, h / sh) * z; x.drawImage(src, (w - sw * s) / 2 + ox, (h - sh * s) / 2, sw * s, sh * s); };
    if (c.type === 'video') { const t = u * c.duration; await seekVideo(c.el, Math.min(t, c.duration - 0.05)); cover(c.el, c.el.videoWidth, c.el.videoHeight); return t; }
    if (c.type === 'image') { cover(c.el, c.el.naturalWidth, c.el.naturalHeight, 1.04 + 0.1 * u, (u - 0.5) * 0.05 * w); return u * c.dur; }
    if (c.scene.kind === 'photo') { c.scene.draw(x, w, h, 0); return u * c.dur; }
    c.scene.draw(x, w, h, (c.offset || 0) + u * c.dur); return u * c.dur;
  }

  let autoBusy = false;
  async function autoMontage() {
    if (autoBusy) return;
    if (!E.clips.length) { toast('Ajoute d\'abord des vidéos/photos, ou prends-en dans la Galerie 🖼️'); show('gallery'); return; }
    if (E.clips.some(c => c.type === 'video' && !c.ready)) { toast('Patiente une seconde, les vidéos se chargent…'); return; }
    autoBusy = true; E.pause(); $('#autoBtn').disabled = true; resetSwarm();
    const t0 = performance.now();
    try {
      const res = await Swarm.run(E.clips, drawSample, (done, tot, info) => { $('#swarmCount').textContent = done.toLocaleString('fr-FR'); $('#swarmLog').textContent = info; }, lightAgents);
      const beat = 60 / E.settings.bpm;
      res.forEach((r, i) => {
        const c = E.clips[i];
        // étalonnage automatique (exposition, contraste, couleurs)
        c.auto = {
          b: +clamp(Math.pow(0.47 / Math.max(r.mean, 0.04), 0.55), 0.85, 1.4).toFixed(3),
          c: +clamp(Math.pow(0.21 / Math.max(r.std, 0.03), 0.4), 0.92, 1.3).toFixed(3),
          s: +clamp(Math.pow(0.38 / Math.max(r.sat, 0.05), 0.4), 0.95, 1.35).toFixed(3),
        };
        if (c.type === 'video') { // meilleur passage, calé sur la musique
          const nb = Math.max(2, Math.floor(Math.min(c.duration, 4.8) / beat));
          const L = Math.min(c.duration, nb * beat);
          let best = 0, bestScore = -1;
          for (let s = 0; s <= c.duration - L + 1e-6; s += 0.1) {
            const fr = r.frames.filter(f => f.time >= s && f.time <= s + L);
            if (!fr.length) continue;
            const sc = fr.reduce((a, f) => a + f.score, 0) / fr.length;
            if (sc > bestScore) { bestScore = sc; best = s; }
          }
          c.in = +best.toFixed(2); c.out = +(best + L).toFixed(2);
        } else c.dur = +((c.type === 'scene' && c.scene.kind === 'video' ? 8 : 5) * beat).toFixed(2);
        const mot = r.motion;
        c.transition = i === 0 ? 'fade' : mot > 0.05 ? (i % 2 ? 'zoom' : 'flash') : ['fade', 'slide', 'fade', 'blur', 'wipe'][i % 5];
      });
      const s = E.settings;
      s.transDur = +beat.toFixed(3);
      if (s.look === 'naturel') s.look = 'cinema';
      s.vignette = Math.max(s.vignette, 0.32); s.grain = s.grain || 0.04;
      if (s.music === 'none') s.music = 'synth';
      if (!s.title) s.title = 'Mon film';
      if (!s.endText) s.endText = 'Merci d\'avoir regardé';
      syncControls(); refresh(true); E.seek(0);
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      $('#swarmLog').textContent = `✅ 100 000 micro-agents · ${Swarm.cores} cœurs · ${secs} s. Montage prêt : ${fmt(E.total)}.`;
      Chat.notify(`✨ Montage terminé ! 100 000 micro-agents ont analysé tes ${E.clips.length} clip(s) en ${secs} s : meilleurs passages choisis, lumière et couleurs corrigées, coupes calées sur la musique. Appuie sur ▶ pour regarder, et dis-moi si tu veux changer quelque chose.`);
      toast('✨ Montage PHD prêt — appuie sur ▶');
    } catch (e) { console.error(e); toast('Erreur pendant l\'analyse : ' + e.message); }
    finally { autoBusy = false; $('#autoBtn').disabled = false; }
  }

  /* ---------- commandes du robot (remarques appliquées) ---------- */
  function interpret(text) {
    const t = text.toLowerCase(), s = E.settings, done = [];
    const bump = (k, d, min, max, msg) => { s[k] = +clamp(s[k] + d, min, max).toFixed(3); done.push(msg); };
    const m = text.match(/titre\s*[:=]\s*(.{1,60})/i);
    if (m) { s.title = m[1].trim().replace(/^["«]|["»]$/g, ''); done.push(`Titre : « ${s.title} »`); }
    const ms = text.match(/sous-titre\s*[:=]\s*(.{1,80})/i);
    if (ms) { s.subtitle = ms[1].trim(); done.push(`Sous-titre : « ${s.subtitle} »`); }
    const mf = text.match(/(?:texte de )?fin\s*[:=]\s*(.{1,60})/i);
    if (mf) { s.endText = mf[1].trim(); done.push(`Texte de fin : « ${s.endText} »`); }
    if (!m && !ms && !mf) {
      if (/trop sombre|plus (lumineux|clair)|[ée]claire|pas assez (lumineux|clair)/.test(t)) bump('brightness', 0.1, 0.5, 1.6, 'Image plus lumineuse');
      else if (/trop (lumineux|clair)|plus sombre|assombri/.test(t)) bump('brightness', -0.1, 0.5, 1.6, 'Image plus sombre');
      if (/(plus de|augmente|monte).{0,10}contraste|pas assez de contraste|trop fade/.test(t)) bump('contrast', 0.1, 0.5, 1.8, 'Plus de contraste');
      else if (/(moins de|baisse|trop de).{0,10}contraste/.test(t)) bump('contrast', -0.1, 0.5, 1.8, 'Moins de contraste');
      if (/noir (et|&) blanc|\bn&b\b|noir\/blanc/.test(t)) { s.look = 'noir'; done.push('Style noir & blanc'); }
      else if (/cin[ée]ma|film|hollywood/.test(t) && !/mon film/.test(t)) { s.look = 'cinema'; done.push('Style cinéma (bandes noires, orange & bleu)'); }
      else if (/vintage|r[ée]tro|ancien/.test(t)) { s.look = 'vintage'; done.push('Style vintage'); }
      else if (/\bvif\b|plus de couleurs?|couleurs? (plus )?vives?|satur/.test(t)) { s.look = s.look === 'noir' ? 'vif' : s.look; bump('saturation', 0.15, 0, 2, 'Couleurs plus vives'); }
      else if (/naturel|normal|sans filtre/.test(t)) { s.look = 'naturel'; done.push('Style naturel'); }
      if (/(plus )?chaud|chaleur|[ée]t[ée]|soleil/.test(t) && !/trop chaud/.test(t)) bump('warmth', 0.08, -0.3, 0.3, 'Couleurs plus chaudes');
      else if (/froid|hiver|trop chaud|bleu/.test(t)) bump('warmth', -0.08, -0.3, 0.3, 'Couleurs plus froides');
      if (/vertical|9[:/ ]16|tiktok|reels?\b|shorts?\b|story/.test(t)) { s.aspect = '9:16'; done.push('Format vertical 9:16 (TikTok / Reels / Shorts)'); }
      else if (/carr[ée]|1[:/ ]1|instagram/.test(t)) { s.aspect = '1:1'; done.push('Format carré 1:1'); }
      else if (/horizontal|16[:/ ]9|youtube|paysage/.test(t)) { s.aspect = '16:9'; done.push('Format 16:9'); }
      if (/\b4k\b|2k|1440|meilleure qualit|haute qualit|max(imum)? qualit/.test(t)) { s.res = 1440; done.push('Qualité 1440p (2K)'); }
      const tr = t.match(/transition.{0,20}(fondu|gliss|zoom|flash|volet|flou|s[eè]che|aucune)/);
      if (tr) { const k = { fondu: 'fade', gliss: 'slide', zoom: 'zoom', flash: 'flash', volet: 'wipe', flou: 'blur', 'sèche': 'none', seche: 'none', aucune: 'none' }[tr[1]]; E.clips.forEach((c, i) => i && (c.transition = k)); done.push(`Transitions : ${TRANS[k]}`); }
      if (/plus (rapide|dynamique|rythm)|trop lent|acc[ée]l[eè]re/.test(t)) { E.clips.forEach(c => { if (c.type === 'video') c.out = Math.max(c.in + 0.6, c.in + (c.out - c.in) * 0.75); else c.dur = Math.max(1, c.dur * 0.75); }); s.bpm = Math.min(150, s.bpm + 10); done.push('Montage plus rapide et musique plus rythmée'); }
      else if (/plus lent|trop rapide|ralenti|plus calme/.test(t)) { E.clips.forEach(c => { if (c.type === 'video') c.out = Math.min(c.duration, c.in + (c.out - c.in) * 1.3); else c.dur = Math.min(30, c.dur * 1.3); }); s.bpm = Math.max(70, s.bpm - 10); done.push('Montage plus posé'); }
      if (/sans musique|coupe la musique|enl[eè]ve la musique|pas de musique/.test(t)) { s.music = 'none'; done.push('Musique coupée'); }
      else if (/musique.{0,15}(plus fort|monte)|monte la musique/.test(t)) bump('musicVol', 0.2, 0, 1.5, 'Musique plus forte');
      else if (/musique.{0,15}(moins fort|baisse)|baisse la musique|musique trop forte/.test(t)) bump('musicVol', -0.2, 0, 1.5, 'Musique moins forte');
      else if (/(ajoute|mets?|avec).{0,12}musique/.test(t)) { s.music = 'synth'; done.push('Musique originale ajoutée'); }
      if (/(plus de|ajoute|mets?).{0,8}grain/.test(t)) bump('grain', 0.04, 0, 0.25, 'Grain film ajouté');
      else if (/(enl[eè]ve|sans|moins de).{0,8}grain/.test(t)) { s.grain = 0; done.push('Grain retiré'); }
      if (/(plus de|ajoute).{0,8}vignet/.test(t)) bump('vignette', 0.15, 0, 0.8, 'Vignette renforcée');
      else if (/(enl[eè]ve|sans|moins de).{0,8}vignet/.test(t)) { s.vignette = 0; done.push('Vignette retirée'); }
      if (/(enl[eè]ve|retire|sans|supprime).{0,10}titre/.test(t)) { s.title = ''; s.subtitle = ''; done.push('Titre retiré'); }
    }
    if (done.length) { syncControls(); refresh(true); }
    if (/(lance|fais|refais|commence).{0,15}(montage|monter)|auto-?montage|monte (ma|la|mes|les) vid/.test(t)) { autoMontage(); done.push('Auto-montage lancé avec les 100 000 micro-agents'); }
    if (/\b(lis|joue|regarder|play|lecture)\b/.test(t) && E.clips.length && !done.length) { E.play(); done.push('Lecture'); }
    if (/export|t[ée]l[ée]charge|enregistre (la|ma) vid/.test(t)) { doExport(); done.push('Export lancé'); }
    return done;
  }
  function summary() {
    const s = E.settings;
    return `Clips: ${E.clips.length}, durée ${fmt(E.total)}, format ${s.aspect} ${s.res}p, style ${E.LOOKS[s.look].label}, titre "${s.title}", musique ${s.music}.`;
  }

  /* ---------- export ---------- */
  async function doExport() {
    if (E.exporting) return;
    if (!E.clips.length) { toast('Rien à exporter : ajoute des médias d\'abord.'); return; }
    $('#exportBar').hidden = false; $('#exportBtn').disabled = true;
    const [W, H] = E.dims();
    $('#exportLbl').textContent = `Rendu ${W}×${H}…`;
    try {
      const blob = await E.exportVideo(p => { $('#exportFill').style.width = (p * 100).toFixed(1) + '%'; $('#exportLbl').textContent = `Rendu ${W}×${H} · ${Math.round(p * 100)} % · garde cet onglet ouvert`; });
      if (blob) {
        const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = `${(E.settings.title || 'montage').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'montage'}-PHD.${ext}`;
        document.body.appendChild(a); a.click(); a.remove();
        toast(`✅ Vidéo exportée (${(blob.size / 1048576).toFixed(1)} Mo, ${ext.toUpperCase()})`);
      } else toast('Export annulé');
    } catch (e) { toast(e.message); }
    finally { $('#exportBar').hidden = true; $('#exportBtn').disabled = false; $('#exportFill').style.width = '0'; }
  }

  /* ---------- galerie ---------- */
  let galleryRunning = false; const galCards = [];
  function buildGallery() {
    const mk = (scene, box) => {
      const card = document.createElement('div'); card.className = 'gcard';
      const cv = document.createElement('canvas'); cv.width = 480; cv.height = 270; card.appendChild(cv);
      const gb = document.createElement('div'); gb.className = 'gb';
      const b = document.createElement('b'); b.textContent = scene.name;
      const add = document.createElement('button'); add.className = 'btn small'; add.textContent = '+ Montage'; add.onclick = () => addScene(scene);
      const dl = document.createElement('button'); dl.className = 'btn small ghost'; dl.textContent = '⤓'; dl.title = 'Télécharger';
      dl.onclick = () => (scene.kind === 'photo' ? downloadPhoto(scene) : downloadClip(scene, dl));
      gb.append(b, add, dl); card.appendChild(gb); box.appendChild(card);
      scene.draw(cv.getContext('2d'), 480, 270, 0);
      if (scene.kind === 'video') galCards.push({ scene, cv });
    };
    Scenes.videos.forEach(s => mk(s, $('#galVideos')));
    Scenes.photos.forEach(s => mk(s, $('#galPhotos')));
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
    btn.disabled = true; btn.textContent = '⏳';
    const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; const x = cv.getContext('2d');
    const mime = E.pickMime(); const st = cv.captureStream(30);
    const rec = new MediaRecorder(st, { mimeType: mime || undefined, videoBitsPerSecond: 16e6 }); const ch = [];
    rec.ondataavailable = e => e.data.size && ch.push(e.data);
    const stop = new Promise(r => (rec.onstop = r));
    rec.start(500); const t0 = performance.now(); const D = 8;
    await new Promise(r => { const loop = () => { const t = (performance.now() - t0) / 1000; scene.draw(x, 1920, 1080, t); if (t < D) requestAnimationFrame(loop); else r(); }; loop(); });
    rec.stop(); await stop;
    const blob = new Blob(ch, { type: (mime || 'video/webm').split(';')[0] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${scene.id}-1080p.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`; a.click();
    btn.disabled = false; btn.textContent = '⤓'; toast('Vidéo 1080p téléchargée');
  }

  /* ---------- remarques ---------- */
  function fbItem(f) {
    const d = document.createElement('div'); d.className = 'fb';
    const tm = document.createElement('time'); tm.textContent = new Date(f.date).toLocaleString('fr-FR');
    const p = document.createElement('div'); p.textContent = f.text;
    d.append(tm, p);
    if (f.applied && f.applied.length) { const a = document.createElement('div'); a.className = 'muted small'; a.textContent = '🤖 Appliqué : ' + f.applied.join(', '); d.appendChild(a); }
    return d;
  }
  function renderFeedback() {
    const box = $('#fbList'); box.textContent = '';
    const list = Chat.feedback();
    if (!list.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Aucune remarque pour l\'instant. Ouvre le robot 🤖 et dis ce que tu penses !'; box.appendChild(p); }
    list.forEach(f => box.appendChild(fbItem(f)));
  }

  /* ---------- installation (PWA) ---------- */
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('✅ Studio PHD est installé !'); });

  /* ---------- démarrage ---------- */
  function init() {
    loadSettings();
    E.init($('#screen'));
    Chat.init();
    $('#swarmCores').textContent = `${Swarm.cores} cœurs en parallèle`;
    resetSwarm();
    document.querySelectorAll('.tabs button').forEach(b => (b.onclick = () => show(b.dataset.view)));
    document.querySelectorAll('[data-goto]').forEach(a => (a.onclick = e => { e.preventDefault(); show(a.dataset.goto); }));
    // import
    $('#fileIn').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
    const drop = $('#drop');
    ['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); if (ev === 'drop' || e.target === document.documentElement) drop.classList.remove('over'); }));
    document.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) { show('studio'); addFiles(e.dataTransfer.files); } });
    // transport
    $('#playBtn').onclick = () => (E.playing ? E.pause() : E.play());
    E.on('play', () => ($('#playBtn').textContent = '❚❚'));
    E.on('pause', () => ($('#playBtn').textContent = '▶'));
    E.on('time', updateTime);
    const sc = $('#scrub');
    sc.oninput = () => { scrubbing = true; E.seek(sc.value / 1000 * E.total); };
    sc.onchange = () => (scrubbing = false);
    document.addEventListener('keydown', e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#playBtn').click(); } });
    $('#aspectSel').onchange = e => { E.settings.aspect = e.target.value; saveSettings(); refresh(); };
    $('#resSel').onchange = e => { E.settings.res = +e.target.value; saveSettings(); refresh(); };
    $('#exportBtn').onclick = doExport;
    $('#exportCancel').onclick = () => E.cancelExport();
    $('#autoBtn').onclick = autoMontage;
    // style
    Object.entries(E.LOOKS).forEach(([k, L]) => { const b = document.createElement('button'); b.textContent = L.label; b.dataset.look = k; b.onclick = () => setLook(k); $('#looks').appendChild(b); });
    buildSliders($('#sliders'), SLIDERS); buildSliders($('#audioSliders'), AUDIO_SLIDERS);
    [['#titleIn', 'title'], ['#subIn', 'subtitle'], ['#endIn', 'endText']].forEach(([sel, k]) => ($(sel).oninput = e => { E.settings[k] = e.target.value; saveSettings(); if (!E.playing) E.render(); }));
    // musique
    $('#musicSel').onchange = e => { if (e.target.value === 'file') $('#musicIn').click(); else { E.settings.music = e.target.value; saveSettings(); } };
    $('#musicIn').onchange = async e => {
      const f = e.target.files[0]; if (!f) { syncControls(); return; }
      try { E.ensureAudio(); E.fileBuf = await E.audio.decodeAudioData(await f.arrayBuffer()); E.settings.music = 'file'; toast(`🎵 Musique : ${f.name}`); }
      catch (err) { toast('Fichier audio illisible'); }
      syncControls();
    };
    $('#installBtn').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; };
    $('#adminForm').onsubmit = async e => {
      e.preventDefault(); const box = $('#fbServer'); box.textContent = 'Chargement…';
      try {
        const r = await fetch('api/feedback', { headers: { authorization: 'Bearer ' + $('#adminTok').value } });
        if (!r.ok) throw new Error(r.status === 401 ? 'Jeton refusé' : 'Serveur indisponible');
        const j = await r.json(); box.textContent = '';
        if (!j.items.length) box.textContent = 'Aucune remarque.';
        j.items.forEach(f => box.appendChild(fbItem(f)));
      } catch (err) { box.textContent = err.message; }
    };
    buildGallery(); renderFeedback(); syncControls(); refresh(true);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  Studio.App = { interpret, summary, renderFeedback, addScene, autoMontage, toast };
  init();
})();
