/* Studio PHD — moteur de rendu : lecture, transitions, étalonnage, cadrage, textes animés, logo, son et export. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const LOOKS = {
    naturel: { label: 'Naturel', b: 1, c: 1.03, s: 1.05, sepia: 0, warm: 0, teal: 0, letterbox: false },
    cinema: { label: 'Cinéma', b: 0.98, c: 1.14, s: 1.04, sepia: 0, warm: 0.07, teal: 0.14, letterbox: true },
    vif: { label: 'Vif', b: 1.03, c: 1.12, s: 1.38, sepia: 0, warm: 0.02, teal: 0, letterbox: false },
    chaud: { label: 'Été chaud', b: 1.03, c: 1.06, s: 1.15, sepia: 0.08, warm: 0.16, teal: 0, letterbox: false },
    froid: { label: 'Hiver froid', b: 1, c: 1.08, s: 0.95, sepia: 0, warm: -0.15, teal: 0.05, letterbox: false },
    teal: { label: 'Orange & bleu', b: 1, c: 1.18, s: 1.12, sepia: 0, warm: 0.1, teal: 0.24, letterbox: false },
    pastel: { label: 'Pastel', b: 1.08, c: 0.88, s: 0.9, sepia: 0.05, warm: 0.05, teal: 0, letterbox: false },
    vintage: { label: 'Vintage', b: 1.02, c: 0.92, s: 0.82, sepia: 0.35, warm: 0.06, teal: 0, letterbox: false },
    noir: { label: 'Noir & blanc', b: 1.02, c: 1.28, s: 0, sepia: 0, warm: 0, teal: 0, letterbox: true },
    film: { label: 'Pellicule', b: 1.01, c: 1.08, s: 0.92, sepia: 0.12, warm: 0.09, teal: 0.08, letterbox: false },
    nuit: { label: 'Nuit urbaine', b: 0.95, c: 1.2, s: 1.1, sepia: 0, warm: -0.12, teal: 0.2, letterbox: true },
    desert: { label: 'Désert doré', b: 1.04, c: 1.1, s: 1.08, sepia: 0.15, warm: 0.2, teal: 0, letterbox: false },
    doux: { label: 'Doux & lumineux', b: 1.1, c: 0.92, s: 1.02, sepia: 0, warm: 0.04, teal: 0, letterbox: false },
    drame: { label: 'Dramatique', b: 0.94, c: 1.32, s: 0.8, sepia: 0, warm: -0.04, teal: 0.1, letterbox: true },
  };
  const ease = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic",Tahoma,sans-serif';

  /* Registre des médias (une source = un fichier, une image ou une scène de la galerie) */
  const Media = {
    items: {},
    add(m) { this.items[m.id] = m; return m; },
    get(id) { return this.items[id]; },
  };

  const DEFAULTS = {
    aspect: '16:9', res: 1080, fps: 30, look: 'naturel', bpm: 100, transDur: 0.6, fit: 'cover', letterbox: 'auto',
    brightness: 1, contrast: 1, saturation: 1, warmth: 0, vignette: 0.3, grain: 0.04,
    title: '', subtitle: '', endText: '', titleStyle: 'classique', music: 'synth', musicStyle: 'cinematique', musicVol: 0.7, videoVol: 1,
    bitrate: 'high', container: 'auto', leaks: 0, pulse: 0, duck: true, sfx: true, voiceVol: 1.2, progressBar: false,
  };

  const Engine = {
    LOOKS, Media, DEFAULTS,
    clips: [], texts: [], logo: null,
    settings: JSON.parse(JSON.stringify(DEFAULTS)),
    t: 0, total: 0, playing: false, exporting: false,
    handlers: {},
    on(e, f) { (this.handlers[e] = this.handlers[e] || []).push(f); },
    off(e, f) { this.handlers[e] = (this.handlers[e] || []).filter(x => x !== f); },
    emit(e, d) { (this.handlers[e] || []).slice().forEach(f => f(d)); },

    init(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.layers = [0, 1].map(() => document.createElement('canvas'));
      this.grainCv = document.createElement('canvas'); this.grainCv.width = this.grainCv.height = 256;
      const g = this.grainCv.getContext('2d'), id = g.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
      this.photoCache = new Map(); this.els = new Map();
      this.resize();
    },

    dims() {
      const r = +this.settings.res, a = this.settings.aspect;
      const even = v => Math.round(v / 2) * 2;
      if (a === '9:16') return [r, even(r * 16 / 9)];
      if (a === '1:1') return [r, r];
      if (a === '4:5') return [r, even(r * 5 / 4)];
      return [even(r * 16 / 9), r];
    },
    resize() {
      const [W, H] = this.dims();
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      this.layers.forEach(l => { if (l.width !== W || l.height !== H) { l.width = W; l.height = H; } });
      if (this.W !== W || this.H !== H) this.photoCache.clear();
      this.W = W; this.H = H;
    },

    /* ---------- audio ---------- */
    ensureAudio() {
      if (this.audio) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audio = new AC();
      // bus master : compresseur + gain de rattrapage, comme sur une console de mixage (son plus plein et régulier)
      this.master = this.audio.createGain();
      const comp = this.audio.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.25;
      const mk = this.audio.createGain(); mk.gain.value = 1.7;
      const lim = this.audio.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08; // limiteur : jamais de saturation
      this.master.connect(comp).connect(mk).connect(lim); lim.connect(this.audio.destination);
      this.recDest = this.audio.createMediaStreamDestination(); lim.connect(this.recDest);
    },
    /* Chaque clip vidéo a son propre lecteur (un même fichier peut être coupé en plusieurs clips). */
    elFor(c) {
      if (c.type !== 'video') return null;
      let e = this.els.get(c.id);
      if (e) return e;
      const m = Media.get(c.src); if (!m) return null;
      const el = document.createElement('video');
      el.preload = 'auto'; el.playsInline = true; el.src = m.url; el.crossOrigin = m.cross ? 'use-credentials' : null;
      if (m.url.startsWith('/') || m.url.startsWith('api/')) el.crossOrigin = null;
      el.addEventListener('seeked', () => { if (!this.playing) this.render(); });
      el.addEventListener('loadeddata', () => { if (!this.playing) this.render(); });
      e = { el, gain: null };
      try { this.ensureAudio(); const s = this.audio.createMediaElementSource(el); e.gain = this.audio.createGain(); s.connect(e.gain).connect(this.master); } catch (err) { console.warn(err); }
      this.els.set(c.id, e);
      return e;
    },
    dropEl(id) { const e = this.els.get(id); if (e) { e.el.pause(); e.el.removeAttribute('src'); e.el.load(); this.els.delete(id); } },
    gc() { const ids = new Set(this.clips.map(c => c.id)); [...this.els.keys()].forEach(k => { if (!ids.has(k)) this.dropEl(k); }); },

    /* ---------- timeline ---------- */
    clipLen(c) { return c.type === 'video' ? Math.max(0.1, (c.out - c.in) / (c.speed || 1) / (c.ramp ? 0.65 : 1)) : Math.max(0.3, +c.dur || 3); },
    // rampe de vitesse : vitesse normale → ralenti au milieu → vitesse normale (position dans la source et vitesse instantanée)
    rampPos(c, lt) { const L = c.len, sp = c.speed || 1; return sp * (lt - 0.7 * (lt / 2 - L / (4 * Math.PI) * Math.sin(2 * Math.PI * lt / L))); },
    rampRate(c, lt) { const s = Math.sin(Math.PI * clamp(lt / c.len, 0, 1)); return (c.speed || 1) * (1 - 0.7 * s * s); },
    layout() {
      let end = 0; const T = +this.settings.transDur;
      this.clips.forEach((c, i) => {
        c.len = this.clipLen(c);
        const prev = this.clips[i - 1];
        c.ov = (i > 0 && c.transition !== 'none') ? Math.min(T, c.len / 2, prev.len / 2) : 0;
        c.start = i === 0 ? 0 : end - c.ov;
        end = c.start + c.len;
      });
      this.total = end;
      if (this.t > this.total) this.t = this.total;
    },
    activeAt(t) {
      const tt = Math.min(t, Math.max(0, this.total - 1e-3));
      return this.clips.filter(c => tt >= c.start && tt < c.start + c.len);
    },
    clipAt(t) { const a = this.activeAt(t); return a[a.length - 1] || null; },

    syncMedia(t, playing) {
      const act = this.activeAt(t);
      // la musique baisse toute seule quand un clip vidéo a du son (voix, ambiance)
      if (this.duckGain && this.audio) {
        const vo = this.voice && this.voice.buf && t >= this.voice.start && t < this.voice.start + this.voice.buf.duration;
        const talk = this.settings.duck !== false && (vo || act.some(c => c.type === 'video' && !c.muted && (c.volume ?? 1) >= 0.9 && this.settings.videoVol > 0.05));
        this.duckGain.gain.setTargetAtTime(talk ? 0.35 : 1, this.audio.currentTime, 0.25);
      }
      this.clips.forEach((c, i) => {
        if (c.type !== 'video') return;
        const isAct = act.includes(c);
        const near = !isAct && t < c.start && c.start - t < 1.5;
        if (!isAct && !near && !this.els.has(c.id)) return;
        const E = this.elFor(c); if (!E) return;
        const el = E.el, sp = c.speed || 1;
        if (isAct) {
          const lt = t - c.start, want = c.in + (c.ramp ? this.rampPos(c, lt) : lt * sp), rate = c.ramp ? this.rampRate(c, lt) : sp;
          if (Math.abs(el.playbackRate - rate) > 0.02) el.playbackRate = rate;
          if (playing) {
            if (el.paused) { if (Math.abs(el.currentTime - want) > 0.08) el.currentTime = want; el.play().catch(() => {}); }
            else if (Math.abs(el.currentTime - want) > 0.3) el.currentTime = want;
          } else {
            if (!el.paused) el.pause();
            if (Math.abs(el.currentTime - want) > 0.04) el.currentTime = want;
          }
          let v = c.muted ? 0 : (c.volume ?? 1) * this.settings.videoVol;
          if (c.ov && lt < c.ov) v *= lt / c.ov;
          const nx = this.clips[i + 1];
          if (nx && nx.ov) { const rem = c.start + c.len - t; if (rem < nx.ov) v *= rem / nx.ov; }
          if (E.gain) E.gain.gain.value = clamp(v, 0, 2); else el.volume = clamp(v, 0, 1);
        } else {
          if (!el.paused) el.pause();
          if (near && Math.abs(el.currentTime - c.in) > 0.1 && !el.seeking) el.currentTime = c.in;
        }
      });
    },

    /* ---------- rendu ---------- */
    filterFor(c) {
      const s = this.settings, L = LOOKS[s.look] || LOOKS.naturel, a = c.auto || { b: 1, c: 1, s: 1 }, m = c.adj || { b: 1, c: 1, s: 1 };
      const b = s.brightness * a.b * m.b * L.b, k = s.contrast * a.c * m.c * L.c, sa = s.saturation * a.s * m.s * L.s;
      const FX = { nb: ' grayscale(1)', sepia: ' sepia(0.85)', negatif: ' invert(1)', flou: ` blur(${(Math.min(this.W, this.H) / 90).toFixed(1)}px)`, pop: ' saturate(1.6) contrast(1.15)', thermique: ' hue-rotate(180deg) saturate(2.2)' }[c.fx] || '';
      if (Math.abs(b - 1) < 1e-3 && Math.abs(k - 1) < 1e-3 && Math.abs(sa - 1) < 1e-3 && !L.sepia && !FX) return 'none';
      return `brightness(${b.toFixed(3)}) contrast(${k.toFixed(3)}) saturate(${sa.toFixed(3)})` + (L.sepia ? ` sepia(${L.sepia})` : '') + FX;
    },
    sourceOf(c) {
      const m = Media.get(c.src);
      if (!m) return null;
      if (c.type === 'video') { const E = this.els.get(c.id); const el = E && E.el; return el && el.readyState >= 2 ? { img: el, w: el.videoWidth, h: el.videoHeight } : null; }
      if (c.type === 'image') return m.el && m.el.naturalWidth ? { img: m.el, w: m.el.naturalWidth, h: m.el.naturalHeight } : null;
      if (m.scene.kind === 'photo') { const cv = this.photoCanvas(m.scene); return { img: cv, w: cv.width, h: cv.height }; }
      return { scene: m.scene };
    },
    photoCanvas(scene) {
      let cv = this.photoCache.get(scene.id);
      if (!cv) { cv = document.createElement('canvas'); cv.width = this.W; cv.height = this.H; scene.draw(cv.getContext('2d'), this.W, this.H, 0); this.photoCache.set(scene.id, cv); }
      return cv;
    },
    drawSource(ctx, c, lt) {
      const { W, H } = this;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const src = this.sourceOf(c); if (!src) return;
      const q = clamp(lt / c.len, 0, 1), kb = ((c.type !== 'video' && c.kenburns !== false) || (c.type === 'video' && c.vzoom)) ? (c.kb || 1) : 0;
      const rot = ((+c.rot || 0) % 360 + 360) % 360, swap = rot === 90 || rot === 270;
      const fit = c.fit || this.settings.fit || 'cover';
      if (src.scene) { // scène animée : dessinée directement
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(rot * Math.PI / 180); ctx.scale((c.flipH ? -1 : 1) * (c.zoom || 1), (c.flipV ? -1 : 1) * (c.zoom || 1));
        ctx.translate(-W / 2, -H / 2); src.scene.draw(ctx, W, H, (c.offset || 0) + lt); ctx.restore(); return;
      }
      const sw = swap ? src.h : src.w, sh = swap ? src.w : src.h;
      const place = (mode, extraZoom) => {
        const base = mode === 'cover' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh);
        const kz = kb ? 1.04 + 0.1 * (kb > 0 ? q : 1 - q) : 1;
        const z = base * (c.zoom || 1) * kz * extraZoom;
        let ox = (c.px || 0) * W + (kb ? (q - 0.5) * 0.05 * W * kb : 0), oy = (c.py || 0) * H;
        if (mode === 'cover' && c.focus != null && !swap) { // recadrage intelligent : le sujet reste dans le cadre
          const dw = src.w * z, dh = src.h * z;
          ox += clamp(-(c.focus - 0.5) * dw, -(dw - W) / 2, (dw - W) / 2);
          if (c.focusY != null) oy += clamp(-(c.focusY - 0.5) * dh, -(dh - H) / 2, (dh - H) / 2);
        }
        ctx.save(); ctx.translate(W / 2 + ox, H / 2 + oy); ctx.rotate(rot * Math.PI / 180); ctx.scale(c.flipH ? -1 : 1, c.flipV ? -1 : 1);
        ctx.drawImage(src.img, -src.w * z / 2, -src.h * z / 2, src.w * z, src.h * z); ctx.restore();
      };
      if (fit === 'blur') {
        ctx.save(); ctx.filter = `blur(${Math.round(Math.min(W, H) / 28)}px) brightness(0.6)`; place('cover', 1.15); ctx.restore(); ctx.filter = 'none';
        place('contain', 1);
      } else place(fit === 'contain' ? 'contain' : 'cover', 1);
    },

    render() {
      if (!this.ctx) return;
      const { ctx, W, H } = this, s = this.settings, L = LOOKS[s.look] || LOOKS.naturel, t = this.t;
      ctx.save();
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const act = this.activeAt(t);
      let flash = 0;
      act.forEach((c, k) => {
        const lt = Math.min(t, this.total - 1e-3) - c.start;
        const layer = this.layers[k % 2], lc = layer.getContext('2d');
        this.drawSource(lc, c, lt);
        if (c.fx) this.applyFx(lc, c, lt);
        ctx.save();
        if (c.fx === 'secousse') ctx.translate(Math.sin(t * 47) * W * 0.006, Math.cos(t * 39) * H * 0.006);
        ctx.filter = this.filterFor(c);
        const nx = act[k + 1];
        if (nx && nx.ov) { // le clip qui sort bouge aussi pour certaines transitions
          const lt2 = Math.min(t, this.total - 1e-3) - nx.start;
          if (lt2 < nx.ov) {
            const p2 = ease(clamp(lt2 / nx.ov, 0, 1));
            if (nx.transition === 'push') ctx.translate(-p2 * W, 0);
            else if (nx.transition === 'whip') { ctx.translate(-p2 * W, 0); ctx.filter = (ctx.filter === 'none' ? '' : ctx.filter + ' ') + `blur(${(Math.sin(p2 * Math.PI) * W / 90).toFixed(1)}px)`; }
            else if (nx.transition === 'dip') ctx.globalAlpha = clamp(1 - p2 * 2, 0, 1);
            else if (nx.transition === 'pushup') ctx.translate(0, -p2 * H);
          }
        }
        if (k > 0 && c.ov && lt < c.ov) {
          const p = ease(clamp(lt / c.ov, 0, 1));
          switch (c.transition) {
            case 'slide': ctx.translate((1 - p) * W, 0); break;
            case 'zoom': ctx.globalAlpha = p; ctx.translate(W / 2, H / 2); ctx.scale(1.35 - 0.35 * p, 1.35 - 0.35 * p); ctx.translate(-W / 2, -H / 2); break;
            case 'spin': ctx.globalAlpha = p; ctx.translate(W / 2, H / 2); ctx.rotate((1 - p) * 0.35); ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p); ctx.translate(-W / 2, -H / 2); break;
            case 'wipe': ctx.beginPath(); ctx.rect(0, 0, W * p, H); ctx.clip(); break;
            case 'flash': flash = Math.max(flash, 1 - Math.abs(2 * p - 1)); if (p < 0.5) ctx.globalAlpha = 0; break;
            case 'push': ctx.translate((1 - p) * W, 0); break;
            case 'pushup': ctx.translate(0, (1 - p) * H); break;
            case 'whip': ctx.translate((1 - p) * W, 0); ctx.filter = (ctx.filter === 'none' ? '' : ctx.filter + ' ') + `blur(${(Math.sin(p * Math.PI) * W / 90).toFixed(1)}px)`; break;
            case 'dip': ctx.globalAlpha = clamp(p * 2 - 1, 0, 1); break;
            case 'iris': ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * p, 0, Math.PI * 2); ctx.clip(); break;
            case 'rideau': ctx.beginPath(); ctx.rect(W / 2 * (1 - p), 0, W * p, H); ctx.clip(); break;
            case 'glitch': { const st = Math.floor(p * 9); ctx.globalAlpha = st % 2 ? 1 : p; ctx.translate(((st * 7919) % 13 - 6) / 6 * W * 0.04 * (1 - p), 0); if (p < 0.85) flash = Math.max(flash, 0.12 * (1 - p)); break; }
            case 'blur': ctx.globalAlpha = p; ctx.filter = (ctx.filter === 'none' ? '' : ctx.filter + ' ') + `blur(${((1 - p) * H / 60).toFixed(1)}px)`; break;
            default: ctx.globalAlpha = p;
          }
        }
        const pa = c.pulse != null ? c.pulse : s.pulse;
        if (pa > 0) { const bp = 60 / (s.bpm || 100), ph = (t % bp) / bp, z = 1 + pa * 0.035 * Math.exp(-ph * 6); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); }
        ctx.drawImage(layer, 0, 0);
        ctx.restore();
      });
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.9})`; ctx.fillRect(0, 0, W, H); }
      const warm = s.warmth + L.warm;
      if (L.teal) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(0,110,130,${L.teal})`; ctx.fillRect(0, 0, W, H); }
      if (warm) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = warm > 0 ? `rgba(255,140,40,${warm * 1.4})` : `rgba(40,120,255,${-warm * 1.4})`; ctx.fillRect(0, 0, W, H); }
      if (s.leaks > 0) { // fuites de lumière animées, comme sur une vraie pellicule
        ctx.globalCompositeOperation = 'screen';
        const R = Math.max(W, H);
        [[0.9, 0.35, 0.1, 255, 120, 40], [1.7, 0.21, 2.3, 255, 60, 120], [2.6, 0.13, 4.1, 255, 200, 90]].forEach(([sp, a, ph, r, g, b]) => {
          const x = W * (0.5 + 0.55 * Math.sin(t * sp * 0.31 + ph)), y = H * (0.5 + 0.5 * Math.cos(t * sp * 0.23 + ph * 1.3));
          const al = s.leaks * a * (0.6 + 0.4 * Math.sin(t * sp + ph));
          const gr = ctx.createRadialGradient(x, y, 0, x, y, R * 0.6);
          gr.addColorStop(0, `rgba(${r},${g},${b},${al.toFixed(3)})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
          ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        });
      }
      ctx.globalCompositeOperation = 'source-over';
      if (s.vignette > 0) {
        const R = Math.hypot(W, H) / 2, g = ctx.createRadialGradient(W / 2, H / 2, R * 0.45, W / 2, H / 2, R);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${s.vignette})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      if (s.grain > 0) {
        ctx.globalAlpha = s.grain; ctx.globalCompositeOperation = 'overlay';
        const ox = (Math.random() * 256) | 0, oy = (Math.random() * 256) | 0;
        ctx.fillStyle = ctx.createPattern(this.grainCv, 'repeat');
        ctx.translate(-ox, -oy); ctx.fillRect(ox, oy, W, H); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      const lb = s.letterbox === 'auto' ? L.letterbox : s.letterbox === true || s.letterbox === 'true';
      if (lb && W > H) { const bh = Math.round(H * 0.065); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); }
      this.drawTitles(t, act);
      this.texts.forEach(x => this.drawText(x, t));
      this.drawLogo();
      if (s.progressBar && this.total > 0) { const bh = Math.max(4, Math.round(Math.min(W, H) * 0.008)); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, H - bh, W, bh); ctx.fillStyle = '#ff4fd8'; ctx.fillRect(0, H - bh, W * clamp(t / this.total, 0, 1), bh); }
      if (this.total > 0 && this.clips.length) {
        const fin = clamp(t / 0.4, 0, 1), fout = clamp((this.total - t) / 0.8, 0, 1), f = Math.min(fin, fout);
        if (f < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - f})`; ctx.fillRect(0, 0, W, H); }
      }
      ctx.restore();
    },

    /* ---------- effets de clip dessinés ---------- */
    applyFx(lc, c, lt) {
      const { W, H } = this, fx = c.fx;
      if (!['miroir', 'vhs', 'reve', 'pixel'].includes(fx)) return;
      if (!this.fxCv) this.fxCv = document.createElement('canvas');
      const tmp = this.fxCv; if (tmp.width !== W || tmp.height !== H) { tmp.width = W; tmp.height = H; }
      const tx = tmp.getContext('2d'); tx.setTransform(1, 0, 0, 1, 0, 0); tx.filter = 'none'; tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
      lc.save(); lc.setTransform(1, 0, 0, 1, 0, 0); lc.filter = 'none';
      if (fx === 'miroir') { lc.translate(W, 0); lc.scale(-1, 1); lc.drawImage(lc.canvas, 0, 0, W / 2, H, 0, 0, W / 2, H); }
      else if (fx === 'vhs') {
        tx.clearRect(0, 0, W, H); tx.drawImage(lc.canvas, 0, 0);
        lc.globalCompositeOperation = 'lighter'; lc.globalAlpha = 0.22; lc.drawImage(tmp, W * 0.007, 0); lc.drawImage(tmp, -W * 0.007, 0);
        lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.fillStyle = 'rgba(0,0,0,0.16)';
        for (let y = 0; y < H; y += 4) lc.fillRect(0, y, W, 1.5);
        const band = ((lt * 0.37) % 1) * H; lc.fillStyle = 'rgba(255,255,255,0.08)'; lc.fillRect(0, band, W, H * 0.03);
      } else if (fx === 'reve') {
        tx.clearRect(0, 0, W, H); tx.filter = `blur(${Math.round(H / 40)}px) brightness(1.25)`; tx.drawImage(lc.canvas, 0, 0); tx.filter = 'none';
        lc.globalCompositeOperation = 'screen'; lc.globalAlpha = 0.55; lc.drawImage(tmp, 0, 0);
      } else if (fx === 'pixel') {
        const sw = Math.max(16, Math.round(W / 28)), sh = Math.max(9, Math.round(H / 28));
        tx.clearRect(0, 0, W, H); tx.imageSmoothingEnabled = false; tx.drawImage(lc.canvas, 0, 0, sw, sh);
        lc.imageSmoothingEnabled = false; lc.drawImage(tmp, 0, 0, sw, sh, 0, 0, W, H); lc.imageSmoothingEnabled = true;
      }
      lc.restore();
    },

    /* ---------- textes ---------- */
    fitFont(ctx, txt, weight, size, maxW) {
      let sz = size; ctx.font = `${weight} ${Math.round(sz)}px ${FONT}`;
      while (ctx.measureText(txt).width > maxW && sz > 10) { sz *= 0.92; ctx.font = `${weight} ${Math.round(sz)}px ${FONT}`; }
      return sz;
    },
    paintText(txt, x, y, size, opts) {
      const { ctx, W } = this, style = opts.style || 'classique', color = opts.color || '#ffffff', weight = opts.weight || 800;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const sz = this.fitFont(ctx, txt, weight, size, W * 0.9);
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${(sz * (opts.spacing || 0)).toFixed(1)}px`;
      const tw = ctx.measureText(txt).width;
      if (style === 'boite') {
        const ph = sz * 1.45, pw = tw + sz * 0.9;
        ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph * 0.3) : ctx.rect(x - pw / 2, y - ph / 2, pw, ph)); ctx.fill();
      }
      if (style === 'bandeau') { // bandeau titre façon reportage
        const ph = sz * 1.6, pw = tw + sz * 1.4, bar = sz * 0.28;
        ctx.fillStyle = 'rgba(12,12,22,0.82)'; ctx.fillRect(x - pw / 2, y - ph / 2, pw, ph);
        ctx.fillStyle = opts.accent || '#6d5dfc'; ctx.fillRect(x - pw / 2, y - ph / 2, bar, ph);
        ctx.fillStyle = color === '#ffffff' || !opts.color ? '#fff' : color; ctx.fillText(txt, x + bar / 2, y); ctx.restore(); return sz;
      }
      if (style === 'neon') { ctx.shadowColor = color; ctx.shadowBlur = sz * 0.6; ctx.fillStyle = '#fff'; ctx.fillText(txt, x, y); ctx.shadowBlur = sz * 0.25; }
      else if (style === 'contour') { ctx.lineWidth = sz * 0.12; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(txt, x, y); }
      else if (style !== 'boite') { ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = sz * 0.35; ctx.shadowOffsetY = sz * 0.04; }
      ctx.fillStyle = color; ctx.fillText(txt, x, y);
      ctx.restore();
      return sz;
    },
    animate(anim, lt, d, txt) {
      const fin = clamp(lt / Math.min(0.6, d * 0.15), 0, 1), fout = clamp((d - lt) / Math.min(0.5, d * 0.12), 0, 1);
      const r = { alpha: Math.min(fin, fout), dy: 0, scale: 1, text: txt };
      if (anim === 'glisse') r.dy = (1 - ease(fin)) * 0.04;
      if (anim === 'pop') { r.scale = fin < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - fin, 3)) + Math.sin(fin * Math.PI) * 0.08 : 1; }
      if (anim === 'zoom') { r.scale = 1 + (1 - ease(fin)) * 0.35; }
      if (anim === 'rebond') { r.dy = fin < 1 ? -Math.abs(Math.cos(fin * Math.PI * 2.5)) * (1 - fin) * 0.08 : 0; r.scale = fin < 1 ? 0.9 + 0.1 * fin : 1; }
      if (anim === 'mots') { const w = txt.split(/(\s+)/), n = Math.ceil(w.length * clamp(lt / Math.max(0.5, Math.min(2, d * 0.5)), 0, 1)); r.text = w.slice(0, n).join(''); r.alpha = fout; r.scale = 1 + 0.06 * (1 - clamp((lt * 4) % 1, 0, 1)) * (n < w.length ? 1 : 0); }
      if (anim === 'flottant') { r.dy = Math.sin(lt * 2.2) * 0.008; }
      if (anim === 'machine') { const n = Math.ceil([...txt].length * clamp(lt / Math.max(0.4, Math.min(1.6, d * 0.4)), 0, 1)); r.text = [...txt].slice(0, n).join(''); r.alpha = fout; }
      return r;
    },
    drawTextAt(txt, cx, cy, sizeFrac, opts, lt, d) {
      if (!txt) return;
      const { ctx, H } = this, a = this.animate(opts.anim || 'glisse', lt, d, txt);
      if (a.alpha <= 0 || !a.text) return;
      ctx.save(); ctx.globalAlpha = a.alpha;
      ctx.translate(cx, cy + a.dy * H); ctx.scale(a.scale, a.scale);
      this.paintText(a.text, 0, 0, sizeFrac * Math.min(this.W, H), opts);
      ctx.restore();
    },
    drawTitles(t, act) {
      const s = this.settings, { W, H } = this;
      const TS = { classique: { weight: 800, style: 'classique', anim: 'glisse', spacing: 0.01 }, neon: { weight: 700, style: 'neon', anim: 'fondu', color: '#ff4fd8', spacing: 0.04 },
        machine: { weight: 600, style: 'boite', anim: 'machine', spacing: 0 }, impact: { weight: 900, style: 'contour', anim: 'pop', spacing: 0 }, elegant: { weight: 300, style: 'classique', anim: 'zoom', spacing: 0.18 },
        tiktok: { weight: 900, style: 'boite', anim: 'rebond', spacing: 0 }, minimal: { weight: 500, style: 'classique', anim: 'fondu', spacing: 0.3 }, karaoke: { weight: 800, style: 'contour', anim: 'mots', spacing: 0, color: '#ffe45c' } }[s.titleStyle] || {};
      if (s.title || s.subtitle) {
        const d = Math.min(3.6, this.total * 0.5);
        if (t < d) {
          this.drawTextAt(s.title, W / 2, H * 0.46, 0.11, TS, t, d);
          this.drawTextAt(s.subtitle, W / 2, H * 0.46 + Math.min(W, H) * 0.11, 0.045, { ...TS, weight: 400, style: TS.style === 'contour' ? 'classique' : TS.style, anim: TS.anim === 'machine' ? 'fondu' : TS.anim }, Math.max(0, t - 0.25), d - 0.25);
        }
      }
      if (s.endText) {
        const d = Math.min(3.2, this.total * 0.4), lt = t - (this.total - d);
        if (lt > 0) this.drawTextAt(s.endText, W / 2, H * 0.5, 0.075, { ...TS, weight: 700 }, lt, d + 0.6);
      }
      const c = act[act.length - 1];
      if (c && c.caption) this.drawTextAt(c.caption, W / 2, H * (W > H ? 0.84 : 0.78), 0.042, { weight: 600, style: 'boite', anim: 'fondu' }, t - c.start, c.len);
    },
    drawText(x, t) {
      if (!x.text || t < x.start || t > x.end) return;
      this.drawTextAt(x.text, (x.x ?? 0.5) * this.W, (x.y ?? 0.5) * this.H, (x.size || 7) / 100, { style: x.style, color: x.color, anim: x.anim, weight: x.weight || 800 }, t - x.start, x.end - x.start);
    },
    drawLogo() {
      const L = this.logo; if (!L) return;
      const m = Media.get(L.src); if (!m || !m.el || !m.el.naturalWidth) return;
      const { ctx, W, H } = this, u = Math.min(W, H), w = u * (L.size || 0.16), h = w * m.el.naturalHeight / m.el.naturalWidth, pad = u * 0.035;
      const pos = L.pos || 'br';
      const x = pos.includes('r') ? W - w - pad : pos.includes('l') ? pad : (W - w) / 2, y = pos.includes('b') ? H - h - pad : pad;
      ctx.save(); ctx.globalAlpha = L.opacity ?? 0.85; ctx.drawImage(m.el, x, y, w, h); ctx.restore();
    },

    /* ---------- musique ---------- */
    async prepareMusic() {
      const s = this.settings;
      if (s.music === 'synth') {
        const ENERGY = ['whip', 'push', 'pushup', 'zoom', 'glitch', 'flash', 'slide', 'spin'];
        const cuts = s.sfx === false ? [] : this.clips.filter((c, i) => i > 0 && ENERGY.includes(c.transition)).map(c => +(c.start + c.ov / 2).toFixed(2));
        // l'énergie de la musique suit la structure du montage (intro calme, montée, climax, final)
        const LV = { intro: 0, build: 1, drop: 2, outro: 0 }, secs = [];
        if (this.clips.some(c => c.sec)) this.clips.forEach(c => { const lv = LV[c.sec] ?? 1, last = secs[secs.length - 1]; if (last && last[2] === lv) last[1] = c.start + c.len; else secs.push([c.start, c.start + c.len, lv]); });
        const key = `${this.total.toFixed(2)}|${s.bpm}|${s.musicStyle}|${cuts.join(',')}|${secs.map(x => x.map(v => v.toFixed ? v.toFixed(2) : v).join(':')).join(',')}`;
        if (this.synthKey !== key) { this.synthBuf = await Studio.Music.synth(this.total, s.bpm, s.musicStyle, cuts, secs.length ? secs : null); this.synthKey = key; }
        this.musicBuf = this.synthBuf;
      } else if (s.music === 'file') this.musicBuf = this.fileBuf || null;
      else this.musicBuf = null;
    },
    startMusic(offset) {
      this.stopMusic();
      if (this.voice && this.voice.buf) { // voix off enregistrée
        const v = this.voice, a = this.audio, rel = offset - v.start, src = a.createBufferSource(), g = a.createGain();
        src.buffer = v.buf; g.gain.value = this.settings.voiceVol ?? 1.2; src.connect(g).connect(this.master);
        if (rel < v.buf.duration) { if (rel >= 0) src.start(a.currentTime, rel); else src.start(a.currentTime - rel); this.voiceSrc = src; }
      }
      if (!this.musicBuf || offset + (this.settings.music === 'file' ? (+this.settings.musicOffset || 0) : 0) >= this.musicBuf.duration) return;
      const a = this.audio, src = a.createBufferSource(), g = a.createGain();
      src.buffer = this.musicBuf;
      const now = a.currentTime, end = now + (this.total - offset), vol = this.settings.musicVol;
      g.gain.setValueAtTime(vol, now);
      if (this.total - offset > 2) { g.gain.setValueAtTime(vol, end - 2); g.gain.linearRampToValueAtTime(0.0001, end); }
      if (!this.duckGain) { this.duckGain = a.createGain(); this.duckGain.connect(this.master); }
      const mo = this.settings.music === 'file' ? (+this.settings.musicOffset || 0) : 0;
      src.connect(g).connect(this.duckGain); src.start(now, offset + mo); src.stop(end + 0.05);
      this.musicSrc = src;
    },
    stopMusic() { if (this.musicSrc) { try { this.musicSrc.stop(); } catch (e) {} this.musicSrc = null; } if (this.voiceSrc) { try { this.voiceSrc.stop(); } catch (e) {} this.voiceSrc = null; } },

    /* ---------- lecture ---------- */
    async play() {
      if (!this.clips.length || this.playing) return;
      this.ensureAudio(); await this.audio.resume();
      this.layout();
      if (this.t >= this.total - 0.05) this.t = 0;
      await this.prepareMusic();
      this.playing = true;
      this.t0 = this.audio.currentTime - this.t;
      this.startMusic(this.t);
      this.emit('play');
      const loop = () => {
        if (!this.playing) return;
        this.t = this.audio.currentTime - this.t0;
        if (this.t >= this.total) { this.t = this.total; this.render(); this.pause(); this.emit('time'); this.emit('ended'); return; }
        this.syncMedia(this.t, true); this.render(); this.emit('time');
        this.raf = requestAnimationFrame(loop);
      };
      loop();
    },
    pause() {
      const was = this.playing;
      this.playing = false; cancelAnimationFrame(this.raf); this.stopMusic();
      this.els.forEach(e => !e.el.paused && e.el.pause());
      if (was) this.emit('pause');
    },
    seek(t) {
      this.t = clamp(t, 0, this.total);
      if (this.playing) { this.t0 = this.audio.currentTime - this.t; this.startMusic(this.t); this.syncMedia(this.t, true); }
      else this.syncMedia(this.t, false);
      this.render(); this.emit('time');
    },

    /* ---------- export ---------- */
    pickMime(pref) {
      const mp4 = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4'];
      const webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const list = pref === 'webm' ? webm.concat(mp4) : mp4.concat(webm);
      return list.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    },
    async exportVideo(onProgress) {
      if (!this.clips.length) throw new Error('Rien à exporter');
      if (!window.MediaRecorder || !this.canvas.captureStream) throw new Error('Ton navigateur ne sait pas enregistrer la vidéo (essaie Chrome, Edge ou Firefox).');
      this.pause(); this.ensureAudio(); await this.audio.resume();
      this.resize(); this.layout(); this.t = 0; this.syncMedia(0, false);
      await new Promise(r => setTimeout(r, 500)); this.render();
      const [W, H] = this.dims(), fps = +this.settings.fps || 30;
      const mime = this.pickMime(this.settings.container);
      const stream = new MediaStream([...this.canvas.captureStream(fps).getVideoTracks(), ...this.recDest.stream.getAudioTracks()]);
      const k = { standard: 0.12, high: 0.2, max: 0.32 }[this.settings.bitrate] || 0.2;
      const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: Math.round(W * H * fps * k), audioBitsPerSecond: 256000 });
      const chunks = []; rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
      const stopped = new Promise(r => (rec.onstop = r));
      this.exporting = true; this.cancelled = false;
      const prog = () => onProgress && onProgress(this.t / this.total);
      this.on('time', prog);
      rec.start(500);
      const ended = new Promise(r => { const f = () => { this.off('ended', f); r(); }; this.on('ended', f); });
      await this.play();
      await ended;
      await new Promise(r => setTimeout(r, 250));
      rec.stop(); await stopped;
      stream.getVideoTracks().forEach(tr => tr.stop());
      this.off('time', prog);
      this.exporting = false;
      if (this.cancelled) return null;
      return new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] });
    },
    cancelExport() { if (this.exporting) { this.cancelled = true; this.pause(); this.emit('ended'); } },

    /* ---------- état (annuler / sauvegarder) ---------- */
    snapshot() {
      const strip = c => { const o = {}; for (const k in c) if (!['len', 'start', 'ov'].includes(k)) o[k] = c[k]; return o; };
      return JSON.parse(JSON.stringify({ clips: this.clips.map(strip), texts: this.texts, logo: this.logo, settings: this.settings }));
    },
    restore(st) {
      this.clips = st.clips.filter(c => Media.get(c.src)); this.texts = st.texts || []; this.logo = st.logo || null;
      this.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), st.settings || {});
      this.gc(); this.resize(); this.layout();
    },
  };
  Studio.Engine = Engine;
  Studio.Media = Media;
})();
