/* Studio PHD — moteur de rendu : lecture, transitions, étalonnage, textes, son et export vidéo. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const LOOKS = {
    naturel: { label: 'Naturel', b: 1, c: 1.03, s: 1.05, sepia: 0, warm: 0, teal: 0, letterbox: false },
    cinema: { label: 'Cinéma', b: 0.98, c: 1.14, s: 1.04, sepia: 0, warm: 0.07, teal: 0.14, letterbox: true },
    vif: { label: 'Vif', b: 1.03, c: 1.12, s: 1.38, sepia: 0, warm: 0.02, teal: 0, letterbox: false },
    chaud: { label: 'Été chaud', b: 1.03, c: 1.06, s: 1.15, sepia: 0.08, warm: 0.16, teal: 0, letterbox: false },
    froid: { label: 'Hiver froid', b: 1, c: 1.08, s: 0.95, sepia: 0, warm: -0.15, teal: 0.05, letterbox: false },
    vintage: { label: 'Vintage', b: 1.02, c: 0.92, s: 0.82, sepia: 0.35, warm: 0.06, teal: 0, letterbox: false },
    noir: { label: 'Noir & blanc', b: 1.02, c: 1.28, s: 0, sepia: 0, warm: 0, teal: 0, letterbox: true },
  };
  const ease = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const Engine = {
    LOOKS,
    clips: [],
    settings: {
      aspect: '16:9', res: 1080, fps: 30, look: 'naturel', bpm: 100, transDur: 0.6,
      brightness: 1, contrast: 1, saturation: 1, warmth: 0, vignette: 0.3, grain: 0.04,
      title: '', subtitle: '', endText: '', music: 'synth', musicVol: 0.7, videoVol: 1,
    },
    t: 0, total: 0, playing: false, exporting: false,
    handlers: {},
    on(e, f) { (this.handlers[e] = this.handlers[e] || []).push(f); },
    emit(e, d) { (this.handlers[e] || []).slice().forEach(f => f(d)); },

    init(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.layers = [0, 1].map(() => document.createElement('canvas'));
      this.grainCv = document.createElement('canvas'); this.grainCv.width = this.grainCv.height = 256;
      const g = this.grainCv.getContext('2d'), id = g.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
      this.photoCache = new Map();
      this.resize();
    },

    dims() {
      const r = +this.settings.res, a = this.settings.aspect;
      const long = Math.round(r * 16 / 9 / 2) * 2;
      if (a === '9:16') return [r, long];
      if (a === '1:1') return [r, r];
      return [long, r];
    },
    resize() {
      const [W, H] = this.dims();
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      this.layers.forEach(l => { if (l.width !== W || l.height !== H) { l.width = W; l.height = H; } });
      this.W = W; this.H = H; this.photoCache.clear();
    },

    /* ---------- audio ---------- */
    ensureAudio() {
      if (this.audio) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audio = new AC();
      this.master = this.audio.createGain();
      this.master.connect(this.audio.destination);
      this.recDest = this.audio.createMediaStreamDestination();
      this.master.connect(this.recDest);
    },
    attachMedia(c) {
      if (c.type !== 'video' || c.gain) return;
      this.ensureAudio();
      try {
        const src = this.audio.createMediaElementSource(c.el);
        c.gain = this.audio.createGain(); src.connect(c.gain).connect(this.master);
      } catch (e) { console.warn(e); }
    },

    /* ---------- timeline ---------- */
    clipLen(c) { return c.type === 'video' ? Math.max(0.2, c.out - c.in) : Math.max(0.3, +c.dur || 3); },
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

    /* ---------- synchro des vidéos ---------- */
    syncMedia(t, playing) {
      const act = this.activeAt(t);
      this.clips.forEach((c, i) => {
        if (c.type !== 'video') return;
        const el = c.el;
        if (act.includes(c)) {
          const lt = t - c.start, want = c.in + lt;
          if (playing) {
            if (el.paused) { if (Math.abs(el.currentTime - want) > 0.08) el.currentTime = want; el.play().catch(() => {}); }
            else if (Math.abs(el.currentTime - want) > 0.3) el.currentTime = want;
          } else {
            if (!el.paused) el.pause();
            if (Math.abs(el.currentTime - want) > 0.04) el.currentTime = want;
          }
          let v = (c.volume ?? 1) * this.settings.videoVol;
          if (c.ov && lt < c.ov) v *= lt / c.ov;
          const nx = this.clips[i + 1];
          if (nx && nx.ov) { const rem = c.start + c.len - t; if (rem < nx.ov) v *= rem / nx.ov; }
          if (c.gain) c.gain.gain.value = clamp(v, 0, 2); else el.volume = clamp(v, 0, 1);
        } else {
          if (!el.paused) el.pause();
          if (t < c.start && c.start - t < 1.5 && Math.abs(el.currentTime - c.in) > 0.1 && !el.seeking) el.currentTime = c.in;
        }
      });
    },

    /* ---------- rendu ---------- */
    filterFor(c) {
      const s = this.settings, L = LOOKS[s.look] || LOOKS.naturel, a = c.auto || { b: 1, c: 1, s: 1 };
      const b = s.brightness * a.b * L.b, k = s.contrast * a.c * L.c, sa = s.saturation * a.s * L.s;
      if (Math.abs(b - 1) < 1e-3 && Math.abs(k - 1) < 1e-3 && Math.abs(sa - 1) < 1e-3 && !L.sepia) return 'none';
      return `brightness(${b.toFixed(3)}) contrast(${k.toFixed(3)}) saturate(${sa.toFixed(3)})` + (L.sepia ? ` sepia(${L.sepia})` : '');
    },
    drawCover(ctx, src, sw, sh, zoom, ox, oy) {
      if (!sw || !sh) return;
      const { W, H } = this, sc = Math.max(W / sw, H / sh) * zoom, dw = sw * sc, dh = sh * sc;
      ctx.drawImage(src, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh);
    },
    photoCanvas(scene) {
      let cv = this.photoCache.get(scene.id);
      if (!cv) {
        cv = document.createElement('canvas'); cv.width = this.W; cv.height = this.H;
        scene.draw(cv.getContext('2d'), this.W, this.H, 0); this.photoCache.set(scene.id, cv);
      }
      return cv;
    },
    drawSource(ctx, c, lt) {
      const { W, H } = this;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const q = clamp(lt / c.len, 0, 1), kb = c.kb ?? 1;
      if (c.type === 'video') {
        if (c.el.readyState >= 2) this.drawCover(ctx, c.el, c.el.videoWidth, c.el.videoHeight, 1, 0, 0);
      } else if (c.type === 'image') {
        const z = 1.04 + 0.1 * (kb > 0 ? q : 1 - q);
        this.drawCover(ctx, c.el, c.el.naturalWidth, c.el.naturalHeight, z, (q - 0.5) * 0.05 * W * kb, (0.5 - q) * 0.02 * H);
      } else if (c.type === 'scene') {
        if (c.scene.kind === 'photo') {
          const z = 1.04 + 0.1 * (kb > 0 ? q : 1 - q), cv = this.photoCanvas(c.scene);
          this.drawCover(ctx, cv, cv.width, cv.height, z, (q - 0.5) * 0.05 * W * kb, 0);
        } else {
          ctx.save(); c.scene.draw(ctx, W, H, (c.offset || 0) + lt); ctx.restore();
        }
      }
    },
    render() {
      const { ctx, W, H } = this, s = this.settings, L = LOOKS[s.look] || LOOKS.naturel, t = this.t;
      ctx.save();
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const act = this.activeAt(t);
      let flash = 0;
      act.forEach((c, k) => {
        const lt = Math.min(t, this.total - 1e-3) - c.start;
        const layer = this.layers[k % 2], lc = layer.getContext('2d');
        this.drawSource(lc, c, lt);
        ctx.save();
        ctx.filter = this.filterFor(c);
        if (k > 0 && c.ov && lt < c.ov) {
          const p = ease(clamp(lt / c.ov, 0, 1));
          switch (c.transition) {
            case 'slide': ctx.translate((1 - p) * W, 0); break;
            case 'zoom': ctx.globalAlpha = p; ctx.translate(W / 2, H / 2); ctx.scale(1.35 - 0.35 * p, 1.35 - 0.35 * p); ctx.translate(-W / 2, -H / 2); break;
            case 'wipe': ctx.beginPath(); ctx.rect(0, 0, W * p, H); ctx.clip(); break;
            case 'flash': flash = Math.max(flash, 1 - Math.abs(2 * p - 1)); if (p < 0.5) ctx.globalAlpha = 0; break;
            case 'blur': ctx.globalAlpha = p; ctx.filter = (ctx.filter === 'none' ? '' : ctx.filter + ' ') + `blur(${((1 - p) * H / 60).toFixed(1)}px)`; break;
            default: ctx.globalAlpha = p;
          }
        }
        ctx.drawImage(layer, 0, 0);
        ctx.restore();
      });
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.9})`; ctx.fillRect(0, 0, W, H); }

      // couleur : orange & bleu-vert ciné, chaleur
      const warm = s.warmth + L.warm;
      if (L.teal) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(0,110,130,${L.teal})`; ctx.fillRect(0, 0, W, H); }
      if (warm) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = warm > 0 ? `rgba(255,140,40,${warm * 1.4})` : `rgba(40,120,255,${-warm * 1.4})`; ctx.fillRect(0, 0, W, H); }
      ctx.globalCompositeOperation = 'source-over';
      // vignette
      if (s.vignette > 0) {
        const R = Math.hypot(W, H) / 2, g = ctx.createRadialGradient(W / 2, H / 2, R * 0.45, W / 2, H / 2, R);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${s.vignette})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      // grain argentique
      if (s.grain > 0) {
        ctx.globalAlpha = s.grain; ctx.globalCompositeOperation = 'overlay';
        const ox = (Math.random() * 256) | 0, oy = (Math.random() * 256) | 0;
        ctx.fillStyle = ctx.createPattern(this.grainCv, 'repeat');
        ctx.translate(-ox, -oy); ctx.fillRect(ox, oy, W, H); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      // bandes cinéma
      if (L.letterbox && W > H) { const bh = Math.round(H * 0.065); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); }
      this.drawTexts(t, act);
      // fondu au noir début / fin
      if (this.total > 0) {
        const fin = clamp(t / 0.4, 0, 1), fout = clamp((this.total - t) / 0.8, 0, 1), f = Math.min(fin, fout);
        if (f < 1 && this.clips.length) { ctx.fillStyle = `rgba(0,0,0,${1 - f})`; ctx.fillRect(0, 0, W, H); }
      }
      ctx.restore();
    },
    textBlock(lines, alpha, dy, y0) {
      const { ctx, W, H } = this, u = Math.min(W, H);
      ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = u * 0.03;
      let y = y0 + dy;
      lines.forEach(([txt, size, weight, spacing]) => {
        if (!txt) return;
        ctx.font = `${weight} ${Math.round(u * size)}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${(u * spacing).toFixed(1)}px`;
        let sz = u * size; while (ctx.measureText(txt).width > W * 0.88 && sz > 10) { sz *= 0.92; ctx.font = `${weight} ${Math.round(sz)}px system-ui,sans-serif`; }
        ctx.fillStyle = '#fff'; ctx.fillText(txt, W / 2, y); y += sz * 1.35;
      });
      ctx.restore();
    },
    drawTexts(t, act) {
      const s = this.settings, { H } = this;
      const fade = (lt, d) => clamp(Math.min(lt / 0.6, (d - lt) / 0.6), 0, 1);
      if (s.title || s.subtitle) {
        const d = Math.min(3.6, this.total * 0.5);
        if (t < d) { const a = fade(t, d); this.textBlock([[s.title, 0.11, 800, 0.004], [s.subtitle, 0.045, 400, 0.012]], a, (1 - ease(clamp(t / 0.8, 0, 1))) * H * 0.03, H * 0.45); }
      }
      if (s.endText) {
        const d = Math.min(3.2, this.total * 0.4), lt = t - (this.total - d);
        if (lt > 0) this.textBlock([[s.endText, 0.075, 700, 0.003]], fade(lt, d + 0.6), (1 - ease(clamp(lt / 0.8, 0, 1))) * H * 0.03, H * 0.5);
      }
      const c = act[act.length - 1];
      if (c && c.caption) {
        const lt = t - c.start, a = fade(lt, c.len), { ctx, W } = this, u = Math.min(W, H);
        ctx.save(); ctx.globalAlpha = a; ctx.font = `600 ${Math.round(u * 0.042)}px system-ui,sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = Math.min(ctx.measureText(c.caption).width, W * 0.9), y = H * (W > H ? 0.84 : 0.78), ph = u * 0.07;
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(W / 2 - tw / 2 - u * 0.025, y - ph / 2, tw + u * 0.05, ph, ph / 2) : ctx.rect(W / 2 - tw / 2 - u * 0.025, y - ph / 2, tw + u * 0.05, ph)); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(c.caption, W / 2, y, W * 0.9); ctx.restore();
      }
    },

    /* ---------- musique ---------- */
    async prepareMusic() {
      const s = this.settings;
      if (s.music === 'synth') {
        const key = `${this.total.toFixed(2)}|${s.bpm}`;
        if (this.synthKey !== key) { this.synthBuf = await Studio.Music.synth(this.total, s.bpm); this.synthKey = key; }
        this.musicBuf = this.synthBuf;
      } else if (s.music === 'file') this.musicBuf = this.fileBuf || null;
      else this.musicBuf = null;
    },
    startMusic(offset) {
      this.stopMusic();
      if (!this.musicBuf || offset >= this.musicBuf.duration) return;
      const a = this.audio, src = a.createBufferSource(), g = a.createGain();
      src.buffer = this.musicBuf;
      const now = a.currentTime, end = now + (this.total - offset), vol = this.settings.musicVol;
      g.gain.setValueAtTime(vol, now);
      if (this.total - offset > 2) { g.gain.setValueAtTime(vol, end - 2); g.gain.linearRampToValueAtTime(0.0001, end); }
      src.connect(g).connect(this.master); src.start(now, offset); src.stop(end + 0.05);
      this.musicSrc = src; this.musicGain = g;
    },
    stopMusic() { if (this.musicSrc) { try { this.musicSrc.stop(); } catch (e) {} this.musicSrc = null; } },

    /* ---------- transport ---------- */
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
      this.playing = false; cancelAnimationFrame(this.raf); this.stopMusic();
      this.clips.forEach(c => c.type === 'video' && !c.el.paused && c.el.pause());
      this.emit('pause');
    },
    seek(t) {
      this.t = clamp(t, 0, this.total);
      if (this.playing) { this.t0 = this.audio.currentTime - this.t; this.startMusic(this.t); this.syncMedia(this.t, true); }
      else this.syncMedia(this.t, false);
      this.render(); this.emit('time');
    },

    /* ---------- export ---------- */
    pickMime() {
      const c = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    },
    async exportVideo(onProgress) {
      if (!this.clips.length) throw new Error('Rien à exporter');
      if (!window.MediaRecorder || !this.canvas.captureStream) throw new Error('Ton navigateur ne sait pas enregistrer la vidéo (essaie Chrome, Edge ou Firefox).');
      this.pause(); this.ensureAudio(); await this.audio.resume();
      this.layout(); this.t = 0; this.syncMedia(0, false);
      await new Promise(r => setTimeout(r, 400)); this.render();
      const [W, H] = this.dims();
      const mime = this.pickMime();
      const stream = new MediaStream([...this.canvas.captureStream(this.settings.fps).getVideoTracks(), ...this.recDest.stream.getAudioTracks()]);
      const bits = Math.round(W * H * this.settings.fps * 0.26); // ≈ 16 Mb/s en 1080p30
      const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: bits, audioBitsPerSecond: 192000 });
      const chunks = []; rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
      const stopped = new Promise(r => (rec.onstop = r));
      this.exporting = true; this.cancelled = false;
      const prog = () => onProgress && onProgress(this.t / this.total);
      this.on('time', prog);
      rec.start(500);
      const ended = new Promise(r => { const f = () => { this.handlers.ended = this.handlers.ended.filter(x => x !== f); r(); }; this.on('ended', f); });
      await this.play();
      await ended;
      await new Promise(r => setTimeout(r, 250));
      rec.stop(); await stopped;
      stream.getVideoTracks().forEach(tr => tr.stop());
      this.handlers.time = this.handlers.time.filter(x => x !== prog);
      this.exporting = false;
      if (this.cancelled) return null;
      const type = (mime || 'video/webm').split(';')[0];
      return new Blob(chunks, { type });
    },
    cancelExport() { if (this.exporting) { this.cancelled = true; this.pause(); this.emit('ended'); } },
  };
  Studio.Engine = Engine;
})();
