/* Studio PHD — montage manuel : timeline, sélection, découpe, inspecteur complet, annuler / rétablir, raccourcis. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const E = Studio.Engine, UI = Studio.UI, M = Studio.Media, t_ = k => Studio.t(k);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = t => { t = Math.max(0, t || 0); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`; };
  const TRANS = [['fade', 'Fondu'], ['slide', 'Glissement'], ['zoom', 'Zoom'], ['spin', 'Tourbillon'], ['flash', 'Flash'], ['wipe', 'Volet'], ['blur', 'Flou'], ['push', 'Poussée'], ['pushup', 'Poussée vers le haut'], ['whip', 'Panoramique filé'], ['dip', 'Passage au noir'], ['iris', 'Cercle'], ['rideau', 'Rideau'], ['glitch', 'Glitch'], ['none', 'Coupe sèche']];
  const TSTYLE = [['classique', 'Classique'], ['boite', 'Boîte'], ['bandeau', 'Bandeau (reportage)'], ['neon', 'Néon'], ['ombre', 'Ombre'], ['contour', 'Contour']];
  const FXLIST = [['', 'Aucun'], ['nb', 'Noir & blanc'], ['sepia', 'Sépia'], ['pop', 'Couleurs pop'], ['reve', 'Rêve (lueur)'], ['vhs', 'VHS rétro'], ['miroir', 'Miroir'], ['pixel', 'Pixels'], ['flou', 'Flou'], ['negatif', 'Négatif'], ['thermique', 'Caméra thermique'], ['secousse', 'Secousse']];
  const STICKERS = ['😂', '😍', '🔥', '👍', '❤️', '😮', '🎉', '✨', '💯', '👀', '🚀', '⭐', '➡️', '✅', '📍', '🎬'];
  const TANIM = [['fondu', 'Fondu'], ['glisse', 'Glisse'], ['pop', 'Pop'], ['machine', 'Machine à écrire'], ['zoom', 'Zoom'], ['rebond', 'Rebond'], ['mots', 'Mot par mot'], ['flottant', 'Flottant']];

  const Ed = {
    sel: null, undoStack: [], redoStack: [], last: null, tab: 'clip',
    pps() { return +Studio.Prefs.get('tlZoom', 70); },

    /* ---------- historique ---------- */
    reset() { this.undoStack = []; this.redoStack = []; this.last = JSON.stringify(E.snapshot()); this.updateUndo(); },
    commit() {
      const now = JSON.stringify(E.snapshot());
      if (now === this.last) return;
      if (this.last) this.undoStack.push(this.last);
      if (this.undoStack.length > 100) this.undoStack.shift();
      this.redoStack = []; this.last = now; this.updateUndo();
      Studio.App.autosave();
    },
    undo() { if (!this.undoStack.length) return false; this.redoStack.push(JSON.stringify(E.snapshot())); this.apply(this.undoStack.pop()); return true; },
    redo() { if (!this.redoStack.length) return false; this.undoStack.push(JSON.stringify(E.snapshot())); this.apply(this.redoStack.pop()); return true; },
    apply(s) { E.pause(); E.restore(JSON.parse(s)); this.last = s; this.validateSel(); this.refresh(true); Studio.App.syncFormat(); this.updateUndo(); Studio.App.autosave(); },
    updateUndo() { $('#undoBtn').disabled = !this.undoStack.length; $('#redoBtn').disabled = !this.redoStack.length; },

    /* ---------- sélection ---------- */
    selClip() { return this.sel && this.sel.type === 'clip' ? E.clips.find(c => c.id === this.sel.id) : null; },
    selText() { return this.sel && this.sel.type === 'text' ? E.texts.find(x => x.id === this.sel.id) : null; },
    select(type, id, tab) { this.sel = id == null ? null : { type, id }; if (tab) this.setTab(tab); this.renderTimeline(); this.renderInspector(); },
    validateSel() { if (this.sel && !this.selClip() && !this.selText()) this.sel = null; },

    /* ---------- rafraîchissement ---------- */
    refresh(structural) {
      E.layout(); E.resize();
      $('#emptyHint').hidden = E.clips.length > 0;
      const [W, H] = E.dims();
      $('#tlInfo').textContent = E.clips.length ? `${E.clips.length} clip(s) · ${fmt(E.total)} · ${W}×${H}` : '';
      if (structural) { this.renderTimeline(); this.renderInspector(); }
      if (!E.playing) E.seek(E.t);
      this.updateTime();
    },
    updateTime() {
      $('#timeLbl').textContent = `${fmt(E.t)} / ${fmt(E.total)}`;
      $('#playhead').style.left = (E.t * this.pps()) + 'px';
      if (E.playing) { const sc = $('#tlScroll'), x = E.t * this.pps(); if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 40) sc.scrollLeft = x - 60; }
    },

    /* ---------- timeline ---------- */
    renderTimeline() {
      const pps = this.pps(), total = Math.max(E.total, 10) + 4, W = total * pps;
      $('#tlInner').style.width = W + 'px';
      const ru = $('#ruler'); ru.textContent = '';
      const step = pps > 120 ? 1 : pps > 50 ? 2 : pps > 25 ? 5 : 10;
      for (let s = 0; s <= total; s += step) ru.appendChild(UI.el('span', { style: `left:${s * pps}px`, text: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }));
      const vt = $('#vTrack'); vt.textContent = '';
      E.clips.forEach((c, i) => {
        const m = M.get(c.src) || {};
        const d = UI.el('div', { class: 'clip' + (this.sel && this.sel.type === 'clip' && this.sel.id === c.id ? ' sel' : ''), style: `left:${c.start * pps}px;width:${Math.max(18, c.len * pps - 2)}px`, 'data-id': c.id, title: m.name || '' },
          m.thumb ? UI.el('img', { src: m.thumb, alt: '' }) : null,
          UI.el('span', { class: 'cl-badge', text: `${i + 1} · ${c.len.toFixed(1)} s${(c.speed || 1) !== 1 ? ' · ×' + c.speed : ''}` }),
          UI.el('span', { class: 'cl-name', text: c.caption ? '💬 ' + c.caption : (m.name || '') }),
          i > 0 && c.transition !== 'none' ? UI.el('span', { class: 'cl-tr', text: '⟩', title: 'Transition : ' + c.transition }) : null,
          UI.el('span', { class: 'h r', 'data-h': 'r' }));
        d.addEventListener('pointerdown', e => this.dragClip(e, c, d));
        vt.appendChild(d);
      });
      const tt = $('#tTrack'); tt.textContent = '';
      E.texts.forEach(x => {
        const d = UI.el('div', { class: 'tclip' + (this.sel && this.sel.type === 'text' && this.sel.id === x.id ? ' sel' : ''), style: `left:${x.start * pps}px;width:${Math.max(24, (x.end - x.start) * pps - 2)}px`, text: 'T  ' + x.text });
        d.addEventListener('pointerdown', e => this.dragText(e, x, d));
        tt.appendChild(d);
      });
      this.updateTime();
    },
    snapT(t, except) {
      if (!Studio.Prefs.get('snap', true)) return t;
      const pts = [0, E.t, E.total]; E.clips.forEach(c => { if (c !== except) pts.push(c.start, c.start + c.len); });
      const tol = 8 / this.pps(); let best = t, bd = tol;
      pts.forEach(p => { const d = Math.abs(p - t); if (d < bd) { bd = d; best = p; } });
      return best;
    },
    dragClip(e, c, el) {
      if (e.button) return;
      e.preventDefault();
      const pps = this.pps(), x0 = e.clientX, trim = e.target.dataset.h === 'r';
      const st = { in: c.in, out: c.out, dur: c.dur }, i0 = E.clips.indexOf(c);
      let moved = false, mark = null, target = i0;
      this.select('clip', c.id, 'clip');
      el = document.querySelector(`.clip[data-id="${c.id}"]`); el.setPointerCapture(e.pointerId);
      const mv = ev => {
        const dx = ev.clientX - x0; if (Math.abs(dx) > 3) moved = true; if (!moved) return;
        if (trim) {
          const dt = dx / pps;
          if (c.type === 'video') { const m = M.get(c.src); c.out = +clamp(st.out + dt * (c.speed || 1), c.in + 0.2, (m && m.duration) || st.out + 999).toFixed(2); }
          else c.dur = +clamp(st.dur + dt, 0.5, 60).toFixed(2);
          E.layout(); el.style.width = (c.len * pps - 2) + 'px'; el.querySelector('.cl-badge').textContent = `${i0 + 1} · ${c.len.toFixed(1)} s`;
          return;
        }
        el.classList.add('dragging'); el.style.transform = `translateX(${dx}px)`;
        const cx = (c.start + c.len / 2) * pps + dx;
        target = E.clips.filter(o => o !== c && (o.start + o.len / 2) * pps < cx).length;
        if (!mark) { mark = UI.el('div', { class: 'drop-mark' }); $('#vTrack').appendChild(mark); }
        const others = E.clips.filter(o => o !== c);
        mark.style.left = ((target < others.length ? others[target].start : E.total) * pps - 2) + 'px';
      };
      const up = () => {
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (mark) mark.remove();
        if (!moved) { if (!(E.t >= c.start && E.t < c.start + c.len)) E.seek(c.start + 0.01); return; }
        if (!trim && target !== i0) { E.clips.splice(i0, 1); E.clips.splice(target, 0, c); }
        this.refresh(true); this.commit();
      };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    },
    dragText(e, x, el) {
      if (e.button) return;
      e.preventDefault();
      this.select('text', x.id, 'texts');
      el = [...document.querySelectorAll('.tclip')][E.texts.indexOf(x)]; el.setPointerCapture(e.pointerId);
      const pps = this.pps(), x0 = e.clientX, s0 = x.start, d = x.end - x.start; let moved = false;
      const mv = ev => { const dx = ev.clientX - x0; if (Math.abs(dx) > 3) moved = true; if (!moved) return; x.start = +Math.max(0, this.snapT(s0 + dx / pps)).toFixed(2); x.end = +(x.start + d).toFixed(2); el.style.left = x.start * pps + 'px'; if (!E.playing) E.render(); };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (moved) { this.renderInspector(); this.commit(); } else E.seek(x.start + 0.01); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    },
    bindRuler() {
      const ru = $('#ruler');
      const at = ev => { const r = $('#tlInner').getBoundingClientRect(); E.seek(clamp((ev.clientX - r.left) / this.pps(), 0, E.total)); };
      ru.addEventListener('pointerdown', ev => { ru.setPointerCapture(ev.pointerId); at(ev); const mv = e2 => at(e2); ru.addEventListener('pointermove', mv); ru.addEventListener('pointerup', () => ru.removeEventListener('pointermove', mv), { once: true }); });
      $('#tlZoom').value = this.pps();
      $('#tlZoom').oninput = e => { Studio.Prefs.set('tlZoom', +e.target.value); this.renderTimeline(); };
      $('#tlScroll').addEventListener('wheel', ev => { if (ev.ctrlKey) { ev.preventDefault(); const v = clamp(this.pps() * (ev.deltaY < 0 ? 1.15 : 0.87), 20, 200); Studio.Prefs.set('tlZoom', Math.round(v)); $('#tlZoom').value = Math.round(v); this.renderTimeline(); } }, { passive: false });
      $('#vTrack').addEventListener('pointerdown', ev => { if (ev.target.id === 'vTrack') this.select(null); });
    },

    /* ---------- outils ---------- */
    split() {
      const c = this.selClip() && E.t > this.selClip().start && E.t < this.selClip().start + this.selClip().len ? this.selClip() : E.clipAt(E.t);
      if (!c) { Studio.App.toast('Place la tête de lecture sur un clip pour le diviser.'); return; }
      const lt = E.t - c.start; if (lt < 0.2 || c.len - lt < 0.2) { Studio.App.toast('Trop près du bord du clip.'); return; }
      const n = JSON.parse(JSON.stringify(c)); n.id = Studio.App.newId(); n.transition = 'none';
      if (c.type === 'video') { const cut = +(c.in + lt * (c.speed || 1)).toFixed(3); c.out = cut; n.in = cut; }
      else { n.dur = +(c.len - lt).toFixed(2); c.dur = +lt.toFixed(2); n.offset = (c.offset || 0) + lt; }
      E.clips.splice(E.clips.indexOf(c) + 1, 0, n);
      this.sel = { type: 'clip', id: n.id }; this.refresh(true); this.commit(); Studio.App.toast('✂️ Clip divisé');
    },
    duplicate() {
      const c = this.selClip(); if (!c) { const x = this.selText(); if (x) { const n = Object.assign({}, x, { id: Studio.App.newId(), start: x.end, end: x.end + (x.end - x.start) }); E.texts.push(n); this.select('text', n.id); this.commit(); } return; }
      const n = JSON.parse(JSON.stringify(c)); n.id = Studio.App.newId(); delete n.len; delete n.start; delete n.ov;
      E.clips.splice(E.clips.indexOf(c) + 1, 0, n); this.sel = { type: 'clip', id: n.id }; this.refresh(true); this.commit();
    },
    async remove() {
      const c = this.selClip(), x = this.selText();
      if (!c && !x) { Studio.App.toast('Sélectionne d\'abord un clip ou un texte.'); return; }
      if (Studio.Prefs.get('confirmDelete', true) && c && !(await UI.dialog('Supprimer ce clip ?', (M.get(c.src) || {}).name || '', { ok: 'Supprimer', danger: true }))) return;
      if (c) { E.clips.splice(E.clips.indexOf(c), 1); E.gc(); } else E.texts.splice(E.texts.indexOf(x), 1);
      this.sel = null; this.refresh(true); this.commit();
    },
    move(dir) {
      const c = this.selClip(); if (!c) return; const i = E.clips.indexOf(c), j = i + dir;
      if (j < 0 || j >= E.clips.length) return; E.clips.splice(i, 1); E.clips.splice(j, 0, c); this.refresh(true); this.commit();
    },
    addText(text) {
      const x = { id: Studio.App.newId(), text: text || 'Ton texte', start: +E.t.toFixed(2), end: +Math.min(E.t + 3, Math.max(E.total, 3)).toFixed(2), x: 0.5, y: 0.82, size: 7, color: '#ffffff', style: 'classique', anim: 'pop' };
      if (x.end - x.start < 1) { x.start = Math.max(0, x.end - 3); }
      E.texts.push(x); this.select('text', x.id, 'texts'); this.commit(); if (!E.playing) E.seek(x.start + 0.6);
    },
    snapshotPng() {
      if (!E.clips.length) return;
      E.render(); E.canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `capture-${fmt(E.t).replace(/[:.]/g, '-')}.png`; a.click(); Studio.App.toast('📸 Capture enregistrée'); }, 'image/png');
    },
    fullscreen() { const s = $('#stage'); if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen().catch(() => {}); },

    /* ---------- inspecteur ---------- */
    setTab(tab) {
      this.tab = tab;
      document.querySelectorAll('#inspTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
      ['clip', 'style', 'texts', 'audio', 'export'].forEach(t => ($('#insp-' + t).hidden = t !== tab));
      this.renderInspector();
    },
    renderInspector() {
      const box = $('#insp-' + this.tab); if (!box) return;
      box.textContent = '';
      box.append(...(this['insp_' + this.tab]() || []));
    },
    setS(k, v, commit, structural) {
      E.settings[k] = v;
      if (structural) this.refresh(true); else if (!E.playing) E.render();
      if (commit) this.commit();
    },
    sSlider(label, k, min, max, step, structural) {
      const r = UI.slider(label, E.settings[k], min, max, step, (v, done) => this.setS(k, v, done, structural && done));
      r.input.dataset.def = E.DEFAULTS[k]; return r;
    },

    insp_clip() {
      const c = this.selClip();
      if (!c) return [UI.el('p', { class: 'hint', text: t_('studio.noClip') }), UI.el('p', { class: 'hint', text: 'Astuce : glisse un clip pour le déplacer, tire son bord droit pour le raccourcir, double-clique sur un curseur pour le remettre à zéro.' })];
      const m = M.get(c.src) || {}, ch = (k, v, done, structural) => { c[k] = v; if (structural) this.refresh(true); else if (!E.playing) { E.seek(E.t); } if (done) this.commit(); };
      const sl = (label, k, min, max, step, structural, def) => { const r = UI.slider(label, c[k] ?? def, min, max, step, (v, done) => ch(k, v, done, structural && done)); r.input.dataset.def = def; return r; };
      const adj = (label, k) => { c.adj = c.adj || { b: 1, c: 1, s: 1 }; const r = UI.slider(label, c.adj[k], 0.3, 2, 0.01, (v, done) => { c.adj[k] = v; if (!E.playing) E.render(); if (done) this.commit(); }); r.input.dataset.def = 1; return r; };
      const out = [UI.el('h4', { text: `${t_('studio.clip')} ${E.clips.indexOf(c) + 1}` }), UI.el('p', { class: 'muted small', text: `${m.name || ''} · ${c.len.toFixed(2)} s` })];
      if (c.type === 'video') {
        const D = m.duration || c.out;
        out.push(sl(t_('f.in') + ' (s)', 'in', 0, Math.max(0.1, D - 0.2), 0.05, true, 0), sl(t_('f.out') + ' (s)', 'out', 0.2, D, 0.05, true, D));
        out.push(UI.el('h4', { text: t_('f.speed') }), UI.chips([[0.25, '×0,25'], [0.5, '×0,5'], [1, '×1'], [1.5, '×1,5'], [2, '×2'], [4, '×4']], c.speed || 1, v => ch('speed', +v, true, true)));
        out.push(UI.el('label', { class: 'tgl' }, 'Rampe de vitesse (ralenti progressif)', UI.toggle(!!c.ramp, v => ch('ramp', v, true, true))),
          UI.el('label', { class: 'tgl' }, 'Recadrage intelligent (suit le sujet)', UI.toggle(c.focus != null, v => { if (!v) { delete c.focus; delete c.focusY; } else { c.focus = 0.5; c.focusY = 0.5; } ch('focus', c.focus, true); })),
          UI.el('label', { class: 'tgl' }, 'Zoom lent (effet cinéma)', UI.toggle(!!c.vzoom, v => ch('vzoom', v, true))),
          UI.el('button', { type: 'button', class: 'btn ghost sm block-btn', onclick: () => Studio.App.freezeFrame() }, UI.icon('camera'), 'Arrêt sur image (à la tête de lecture)'));
        out.push(UI.el('h4', { text: 'Son' }), sl(t_('f.volume'), 'volume', 0, 2, 0.05, false, 1), UI.el('label', { class: 'tgl' }, t_('f.muted'), UI.toggle(c.muted, v => ch('muted', v, true))));
      } else out.push(sl(t_('f.dur') + ' (s)', 'dur', 0.5, 60, 0.1, true, 3.5), UI.el('label', { class: 'tgl' }, 'Mouvement lent (Ken Burns)', UI.toggle(c.kenburns !== false, v => ch('kenburns', v, true))));
      out.push(UI.el('h4', { text: 'Effet' }), UI.select(FXLIST, c.fx || '', v => { ch('fx', v || undefined, true); }));
      out.push(UI.el('h4', { text: E.clips.indexOf(c) === 0 ? 'Entrée' : t_('f.transition') }), UI.select(TRANS, c.transition, v => ch('transition', v, true, true)));
      const cap = UI.el('input', { value: c.caption || '', maxlength: 100, placeholder: 'Sous-titre affiché sur ce clip…' });
      cap.oninput = () => ch('caption', cap.value); cap.onchange = () => { this.renderTimeline(); this.commit(); };
      out.push(UI.el('h4', { text: t_('f.caption') }), cap);
      out.push(UI.el('h4', { text: 'Cadrage' }), UI.select([['', 'Comme le projet'], ['cover', 'Remplir (recadrer)'], ['contain', 'Image entière (bandes)'], ['blur', 'Image entière + fond flou']], c.fit || '', v => ch('fit', v || undefined, true)),
        sl(t_('f.zoom'), 'zoom', 1, 3, 0.01, false, 1), sl('Décalage horizontal', 'px', -0.5, 0.5, 0.01, false, 0), sl('Décalage vertical', 'py', -0.5, 0.5, 0.01, false, 0),
        UI.el('h4', { text: t_('f.rot') }), UI.chips([[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']], c.rot || 0, v => ch('rot', +v, true)),
        UI.el('label', { class: 'tgl' }, t_('f.flipH'), UI.toggle(c.flipH, v => ch('flipH', v, true))), UI.el('label', { class: 'tgl' }, t_('f.flipV'), UI.toggle(c.flipV, v => ch('flipV', v, true))));
      out.push(UI.el('h4', { text: 'Couleurs de ce clip' }), adj(t_('f.brightness'), 'b'), adj(t_('f.contrast'), 'c'), adj(t_('f.saturation'), 's'));
      if (c.auto && (c.auto.b !== 1 || c.auto.c !== 1 || c.auto.s !== 1)) out.push(UI.el('label', { class: 'tgl' }, 'Correction automatique (essaim)', UI.toggle(true, v => { if (!v) { c.auto = { b: 1, c: 1, s: 1 }; E.render(); this.commit(); this.renderInspector(); } })));
      const b = (ic, txt, fn) => UI.el('button', { type: 'button', class: 'btn ghost sm', onclick: fn }, UI.icon(ic), txt);
      out.push(UI.el('h4', { text: 'Actions' }), UI.el('div', { class: 'row' }, b('left', t_('tool.left'), () => this.move(-1)), b('right', t_('tool.right'), () => this.move(1)), b('scissors', t_('tool.split'), () => this.split()), b('copy', t_('tool.dup'), () => this.duplicate())),
        UI.el('p'), UI.el('button', { type: 'button', class: 'btn ghost sm block-btn danger-txt', onclick: () => this.remove() }, UI.icon('trash'), t_('tool.del')));
      return out;
    },

    insp_style() {
      const s = E.settings, out = [UI.el('h4', { text: 'Style de couleurs' })];
      const looks = UI.el('div', { class: 'looks' });
      Object.entries(E.LOOKS).forEach(([k, L]) => {
        const cv = UI.el('canvas', { width: 96, height: 60 });
        const b = UI.el('button', { type: 'button', class: s.look === k ? 'on' : '', onclick: () => { this.setS('look', k, true); this.renderInspector(); } }, cv, UI.el('span', { text: L.label }));
        const x = cv.getContext('2d'); const sc = Studio.Scenes.byId['p-lake'] || Studio.Scenes.photos[0];
        x.filter = `brightness(${L.b}) contrast(${L.c}) saturate(${L.s})` + (L.sepia ? ` sepia(${L.sepia})` : ''); sc.draw(x, 96, 60, 0); x.filter = 'none';
        if (L.warm) { x.globalCompositeOperation = 'soft-light'; x.fillStyle = L.warm > 0 ? `rgba(255,140,40,${L.warm * 1.4})` : `rgba(40,120,255,${-L.warm * 1.4})`; x.fillRect(0, 0, 96, 60); }
        if (L.teal) { x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(0,110,130,${L.teal})`; x.fillRect(0, 0, 96, 60); }
        looks.appendChild(b);
      });
      out.push(looks, UI.el('h4', { text: 'Réglages fins' }),
        this.sSlider(t_('f.brightness'), 'brightness', 0.5, 1.6, 0.01), this.sSlider(t_('f.contrast'), 'contrast', 0.5, 1.8, 0.01), this.sSlider(t_('f.saturation'), 'saturation', 0, 2, 0.01),
        this.sSlider(t_('f.warmth'), 'warmth', -0.3, 0.3, 0.01), this.sSlider(t_('f.vignette'), 'vignette', 0, 0.8, 0.01), this.sSlider(t_('f.grain'), 'grain', 0, 0.25, 0.005),
        this.sSlider(t_('f.transDur') + ' (s)', 'transDur', 0.2, 2, 0.05, true),
        this.sSlider('Fuites de lumière', 'leaks', 0, 1, 0.01), this.sSlider('Pulsation sur le rythme', 'pulse', 0, 1, 0.01),
        UI.el('label', { class: 'fld' }, 'Barre de progression', UI.select([['false', 'Non'], ['true', 'Oui (style Shorts)']], String(!!s.progressBar), v => this.setS('progressBar', v === 'true', true))),
        UI.el('label', { class: 'fld' }, t_('f.letterbox'), UI.select([['auto', 'Selon le style'], ['true', 'Toujours'], ['false', 'Jamais']], String(s.letterbox), v => this.setS('letterbox', v === 'auto' ? 'auto' : v === 'true', true))),
        UI.el('label', { class: 'fld' }, 'Cadrage par défaut', UI.select([['cover', 'Remplir (recadrer)'], ['contain', 'Image entière'], ['blur', 'Image entière + fond flou']], s.fit, v => this.setS('fit', v, true))));
      out.push(UI.el('h4', { text: 'Titres' }));
      [['title', 'f.title', 60], ['subtitle', 'f.subtitle', 80], ['endText', 'f.endText', 60]].forEach(([k, lk, ml]) => {
        const i = UI.el('input', { value: s[k], maxlength: ml }); i.oninput = () => this.setS(k, i.value); i.onchange = () => this.commit();
        out.push(UI.el('label', { class: 'fld' }, t_(lk), i));
      });
      out.push(UI.el('label', { class: 'fld' }, t_('f.titleStyle'), UI.select([['classique', 'Classique'], ['neon', 'Néon'], ['machine', 'Machine à écrire'], ['impact', 'Impact'], ['elegant', 'Élégant'], ['tiktok', 'TikTok'], ['minimal', 'Minimal'], ['karaoke', 'Karaoké']], s.titleStyle, v => { this.setS('titleStyle', v, true); E.seek(Math.min(1.2, E.total)); })));
      // logo / filigrane
      out.push(UI.el('h4', { text: t_('f.logo') }));
      const fi = UI.el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
      fi.onchange = () => { const f = fi.files[0]; if (!f) return; const m = Studio.App.addMediaFile(f, true); const set = () => { E.logo = { src: m.id, pos: 'br', size: 0.16, opacity: 0.85 }; E.render(); this.commit(); this.renderInspector(); }; m.el.complete ? set() : m.el.addEventListener('load', set, { once: true }); };
      out.push(fi, UI.el('button', { type: 'button', class: 'btn ghost sm block-btn', onclick: () => fi.click() }, UI.icon('upload'), E.logo ? 'Changer le logo' : 'Ajouter un logo'));
      if (E.logo) {
        const L = E.logo, up = (k, v, d) => { L[k] = v; E.render(); if (d) this.commit(); };
        out.push(UI.el('p'), UI.chips([['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘'], ['bc', '↓']], L.pos, v => up('pos', v, true)),
          UI.slider(t_('f.size'), L.size, 0.05, 0.4, 0.01, (v, d) => up('size', v, d)), UI.slider('Opacité', L.opacity, 0.1, 1, 0.01, (v, d) => up('opacity', v, d)),
          UI.el('button', { type: 'button', class: 'btn ghost sm danger-txt', onclick: () => { E.logo = null; E.render(); this.commit(); this.renderInspector(); } }, 'Retirer le logo'));
      }
      return out;
    },

    insp_texts() {
      const out = [UI.el('button', { type: 'button', class: 'btn block-btn', onclick: () => this.addText() }, UI.icon('plus'), t_('studio.addText')),
        UI.el('p'), UI.el('button', { type: 'button', class: 'btn ghost block-btn', onclick: () => Studio.App.autoSubtitles() }, UI.icon('sparkles'), 'Sous-titres automatiques (IA)'),
        UI.el('h4', { text: 'Autocollants' }), UI.el('div', { class: 'stickers' }, STICKERS.map(em => UI.el('button', { type: 'button', text: em, title: 'Ajouter ' + em, onclick: () => { this.addText(em); const x = this.selText(); if (x) { x.size = 14; x.anim = 'rebond'; x.y = 0.3; x.x = 0.75; E.render(); this.renderInspector(); this.commit(); } } }))),
        UI.el('button', { type: 'button', class: 'btn ghost sm block-btn', onclick: () => { this.addText('Ton nom · Ton titre'); const x = this.selText(); if (x) { x.style = 'bandeau'; x.size = 4.5; x.x = 0.3; x.y = 0.8; x.anim = 'glisse'; E.render(); this.renderInspector(); this.commit(); } } }, UI.icon('plus'), 'Bandeau titre (reportage)')];
      if (!E.texts.length) out.push(UI.el('p', { class: 'hint', text: 'Ajoute des textes animés n\'importe où dans ta vidéo : ils apparaissent sur la piste orange de la timeline, que tu peux glisser.' }));
      E.texts.forEach(x => out.push(UI.el('button', { type: 'button', class: 'btn ghost sm block-btn', style: 'justify-content:flex-start;margin-top:6px' + (this.selText() === x ? ';border-color:var(--brand);color:var(--brand)' : ''), onclick: () => this.select('text', x.id) }, 'T  ' + x.text.slice(0, 30) + `  (${x.start.toFixed(1)}–${x.end.toFixed(1)} s)`)));
      const x = this.selText();
      if (x) {
        const up = (k, v, d) => { x[k] = v; if (!E.playing) E.render(); if (d) { this.renderTimeline(); this.commit(); } };
        const ta = UI.el('textarea', { rows: 2, maxlength: 140, value: x.text }); ta.oninput = () => up('text', ta.value); ta.onchange = () => up('text', ta.value, true);
        const col = UI.el('input', { type: 'color', value: x.color || '#ffffff' }); col.oninput = () => up('color', col.value); col.onchange = () => up('color', col.value, true);
        out.push(UI.el('h4', { text: 'Texte sélectionné' }), ta,
          UI.slider(t_('f.start') + ' (s)', x.start, 0, Math.max(E.total, 1), 0.05, (v, d) => { x.start = Math.min(v, x.end - 0.2); up('start', x.start, d); }),
          UI.slider(t_('f.end') + ' (s)', x.end, 0.2, Math.max(E.total, 1) + 5, 0.05, (v, d) => { x.end = Math.max(v, x.start + 0.2); up('end', x.end, d); }),
          UI.slider(t_('f.x'), x.x, 0, 1, 0.01, (v, d) => up('x', v, d)), UI.slider(t_('f.y'), x.y, 0, 1, 0.01, (v, d) => up('y', v, d)), UI.slider(t_('f.size'), x.size, 2, 20, 0.5, (v, d) => up('size', v, d)),
          UI.el('div', { class: 'row' }, UI.el('label', { class: 'fld' }, t_('f.color'), col), UI.el('label', { class: 'fld' }, t_('f.style'), UI.select(TSTYLE, x.style, v => up('style', v, true)))),
          UI.el('label', { class: 'fld' }, t_('f.anim'), UI.select(TANIM, x.anim, v => { up('anim', v, true); E.seek(x.start + 0.05); setTimeout(() => !E.playing && E.play(), 50); })),
          UI.el('div', { class: 'row' }, UI.el('button', { type: 'button', class: 'btn ghost sm', onclick: () => this.duplicate() }, UI.icon('copy'), t_('tool.dup')), UI.el('button', { type: 'button', class: 'btn ghost sm danger-txt', onclick: () => this.remove() }, UI.icon('trash'), t_('tool.del'))));
      }
      return out;
    },

    insp_audio() {
      const s = E.settings;
      const fi = UI.el('input', { type: 'file', accept: 'audio/*', hidden: true });
      fi.onchange = async () => {
        const f = fi.files[0]; if (!f) return;
        try {
          E.ensureAudio(); E.fileBuf = await E.audio.decodeAudioData(await f.arrayBuffer()); E.fileName = f.name;
          // on écoute la musique pour trouver son tempo, et on recale tout le montage sur ses temps
          const bt = Studio.Music.detectBeat(E.fileBuf); E.fileBeat = bt; E.settings.musicOffset = bt.offset;
          this.setS('music', 'file', true);
          const re = Studio.App.redirect && Studio.App.redirect();
          Studio.App.toast(`🎵 ${f.name} · tempo détecté : ${Math.round(bt.bpm)} BPM${re ? ' · montage recalé sur tes temps' : ''}`);
        }
        catch (e) { Studio.App.toast('Fichier audio illisible'); }
        this.renderInspector();
      };
      return [UI.el('h4', { text: t_('f.music') }),
        UI.chips([['synth', 'Musique originale'], ['file', 'Ma musique'], ['none', 'Aucune']], s.music === 'file' && !E.fileBuf ? 'synth' : s.music, v => { if (v === 'file') fi.click(); else this.setS('music', v, true); }), fi,
        E.fileName ? UI.el('p', { class: 'muted small', text: '🎵 ' + E.fileName }) : null,
        UI.el('label', { class: 'fld', style: 'margin-top:12px' }, t_('f.musicStyle'), UI.select([['cinematique', 'Cinématique'], ['chill', 'Chill'], ['pop', 'Pop'], ['epique', 'Épique'], ['lofi', 'Lo-fi']], s.musicStyle, v => this.setS('musicStyle', v, true))),
        this.sSlider(t_('f.bpm') + ' (BPM)', 'bpm', 60, 160, 1),
        UI.el('h4', { text: 'Voix off' }), Studio.App.voiceUI(),
        UI.el('label', { class: 'fld' }, 'Bruitages « whoosh » sur les transitions', UI.select([['true', 'Oui'], ['false', 'Non']], String(s.sfx !== false), v => this.setS('sfx', v === 'true', true))),
        UI.el('label', { class: 'fld' }, 'Baisser la musique sous les voix (clips à volume 90 % ou plus, voix off)', UI.select([['true', 'Oui (conseillé)'], ['false', 'Non']], String(s.duck !== false), v => this.setS('duck', v === 'true', true))), this.sSlider(t_('f.musicVol'), 'musicVol', 0, 1.5, 0.01), this.sSlider(t_('f.videoVol'), 'videoVol', 0, 1.5, 0.01),
        UI.el('p', { class: 'hint', text: 'La musique originale est composée par le studio pour ta vidéo (libre de droits), à la bonne durée, avec un fondu à la fin. Le volume de chaque clip vidéo se règle dans l\'onglet Clip.' })];
    },

    insp_export() {
      const s = E.settings, [W, H] = E.dims();
      const name = UI.el('input', { value: Studio.App.projectName || s.title || 'Mon projet', maxlength: 80 }); name.onchange = () => { Studio.App.projectName = name.value; };
      return [UI.el('h4', { text: 'Résumé' }), UI.el('p', { class: 'muted small', text: `${E.clips.length} clip(s) · ${fmt(E.total)} · ${W}×${H} · ${s.fps} i/s · ${E.LOOKS[s.look].label}` }),
        UI.el('h4', { text: 'Images par seconde' }), UI.chips([[24, '24'], [30, '30'], [60, '60']], s.fps, v => this.setS('fps', +v, true)),
        UI.el('h4', { text: 'Qualité' }), UI.chips([['standard', 'Standard'], ['high', 'Haute'], ['max', 'Maximale']], s.bitrate, v => this.setS('bitrate', v, true)),
        UI.el('label', { class: 'fld', style: 'margin-top:12px' }, 'Fichier', UI.select([['auto', 'MP4 si possible'], ['webm', 'WebM']], s.container, v => this.setS('container', v, true))),
        UI.el('button', { type: 'button', class: 'btn block-btn lg', onclick: () => Studio.App.doExport() }, UI.icon('download'), t_('studio.export')),
        UI.el('p', { class: 'hint', style: 'margin-top:10px', text: 'L\'export se fait en temps réel : une vidéo de 30 s demande environ 30 s, plus un court moment de préparation. Garde l\'onglet ouvert, ta vidéo sera prête à la fin.' }),
        UI.el('h4', { text: 'Projet' }), UI.el('label', { class: 'fld' }, 'Nom du projet', name),
        UI.el('button', { type: 'button', class: 'btn ghost block-btn', onclick: () => Studio.App.saveProject() }, UI.icon('save'), t_('studio.save') + ' dans mon compte'),
        UI.el('p'), UI.el('button', { type: 'button', class: 'btn ghost block-btn', onclick: () => Studio.App.newProject() }, UI.icon('plus'), 'Nouveau projet')];
    },

    /* ---------- clavier ---------- */
    bindKeys() {
      document.addEventListener('keydown', e => {
        const tag = document.activeElement && document.activeElement.tagName;
        if (/INPUT|TEXTAREA|SELECT/.test(tag) || document.activeElement.isContentEditable) return;
        if (!$('#view-studio').classList.contains('active')) return;
        const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
        const step = e.shiftKey ? 1 : 1 / (E.settings.fps || 30);
        if (e.code === 'Space') { e.preventDefault(); E.playing ? E.pause() : E.play(); }
        else if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); }
        else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); this.redo(); }
        else if (mod && k === 's') { e.preventDefault(); Studio.App.saveProject(); }
        else if (mod && k === 'e') { e.preventDefault(); Studio.App.doExport(); }
        else if (mod) return;
        else if (e.key === 'ArrowLeft') { e.preventDefault(); E.seek(E.t - step); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); E.seek(E.t + step); }
        else if (e.key === 'Home') E.seek(0);
        else if (e.key === 'End') E.seek(E.total);
        else if (k === 's') this.split();
        else if (k === 'd') this.duplicate();
        else if (k === 't') this.addText();
        else if (k === 'f') this.fullscreen();
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.remove(); }
      });
    },

    init() {
      document.querySelectorAll('#inspTabs button').forEach(b => (b.onclick = () => this.setTab(b.dataset.tab)));
      $('#undoBtn').onclick = () => this.undo(); $('#redoBtn').onclick = () => this.redo();
      $('#splitBtn').onclick = () => this.split(); $('#dupBtn').onclick = () => this.duplicate(); $('#delBtn').onclick = () => this.remove();
      $('#snapBtn').onclick = () => this.snapshotPng(); $('#fullBtn').onclick = () => this.fullscreen();
      this.bindRuler(); this.bindKeys(); this.setTab('clip'); this.reset();
    },
    TRANS,
  };
  Studio.Editor = Ed;
})();
