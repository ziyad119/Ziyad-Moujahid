/* Studio PHD — musique originale générée (aucun droit d'auteur) avec Web Audio, calée sur le tempo du montage. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const SR = 44100;
  // Ambiances : accords, instruments, batterie
  const STYLES = {
    cinematique: { prog: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]], pad: 0.022, arp: 0.03, wave: 'square', kick: 1, hat: 0.12, snare: 0.35, bass: 1 },
    chill: { prog: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]], pad: 0.026, arp: 0.02, wave: 'triangle', kick: 0.6, hat: 0.06, snare: 0.15, bass: 0.8 },
    pop: { prog: [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], pad: 0.018, arp: 0.035, wave: 'square', kick: 1.1, hat: 0.16, snare: 0.45, bass: 1.1 },
    epique: { prog: [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]], pad: 0.03, arp: 0.025, wave: 'sawtooth', kick: 1.3, hat: 0.1, snare: 0.5, bass: 1.2 },
    lofi: { prog: [[62, 65, 69, 72], [59, 62, 65, 69], [57, 60, 64, 67], [55, 59, 62, 65]], pad: 0.02, arp: 0.015, wave: 'triangle', kick: 0.8, hat: 0.07, snare: 0.25, bass: 0.9 },
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function noiseBuffer(ctx) {
    const b = ctx.createBuffer(1, SR, SR); const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  async function synth(duration, bpm, styleName, cuts, secs) {
    const levelAt = t => { if (!secs) return t < 60 / bpm * 4 ? 0 : 1; const x = secs.find(s => t >= s[0] - 0.05 && t < s[1]); return x ? x[2] : (secs.length ? secs[secs.length - 1][2] : 1); };
    const ST = STYLES[styleName] || STYLES.cinematique, PROG = ST.prog;
    const dur = Math.max(2, duration + 0.5);
    const ctx = new OfflineAudioContext(2, Math.ceil(SR * dur), SR);
    const beat = 60 / bpm, bar = beat * 4;
    const master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    // fondu d'entrée et de sortie
    master.gain.setValueAtTime(0.0001, 0);
    master.gain.exponentialRampToValueAtTime(0.8, Math.min(1.2, dur / 3));
    master.gain.setValueAtTime(0.8, Math.max(1.3, dur - 2.2));
    master.gain.linearRampToValueAtTime(0.0001, dur);

    // réverb simple (délai en écho)
    const delay = ctx.createDelay(1); delay.delayTime.value = beat * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.28; const wet = ctx.createGain(); wet.gain.value = 0.25;
    delay.connect(fb).connect(delay); delay.connect(wet).connect(master);

    const nb = noiseBuffer(ctx);
    const bars = Math.ceil(dur / bar);
    for (let b = 0; b < bars; b++) {
      const t0 = b * bar, chord = PROG[b % 4];
      // nappe
      chord.forEach((m, k) => {
        [-6, 6].forEach(det => {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
          const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t0); f.frequency.linearRampToValueAtTime(1500, t0 + bar * 0.5); f.frequency.linearRampToValueAtTime(800, t0 + bar);
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(ST.pad, t0 + 0.25); g.gain.setValueAtTime(ST.pad, t0 + bar - 0.2); g.gain.linearRampToValueAtTime(0.0001, t0 + bar + 0.05);
          o.connect(f).connect(g); g.connect(master); g.connect(delay);
          o.start(t0); o.stop(t0 + bar + 0.1);
        });
      });
      // basse
      for (let i = 0; i < 8; i++) {
        const t = t0 + i * beat / 2; const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(chord[0] - 24);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((i % 2 ? 0.12 : 0.2) * ST.bass, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + beat / 2);
        o.connect(g).connect(master); o.start(t); o.stop(t + beat / 2 + 0.02);
      }
      // arpège
      for (let i = 0; i < 8; i++) {
        const t = t0 + i * beat / 2; const m = chord[[0, 2, 1, 3, 2, 1, 3, 2][i]] + 12;
        const o = ctx.createOscillator(); o.type = ST.wave; o.frequency.value = mtof(m);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ST.arp, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 0.45);
        o.connect(f).connect(g); g.connect(master); g.connect(delay); o.start(t); o.stop(t + beat * 0.5);
      }
      // batterie : suit l'énergie du montage (rien à l'intro, normale à la montée, renforcée au climax)
      const lv = levelAt(t0 + 0.1);
      if (lv === 2) { // charleston en doubles-croches et sous-basse au climax
        for (let i = 0; i < 16; i++) {
          const th = t0 + i * beat / 4, h = ctx.createBufferSource(); h.buffer = nb; const hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 8000;
          const hg = ctx.createGain(); hg.gain.setValueAtTime(ST.hat * (i % 2 ? 0.45 : 0.75), th); hg.gain.exponentialRampToValueAtTime(0.0001, th + 0.04);
          h.connect(hf).connect(hg).connect(master); h.start(th, Math.random() * 0.5, 0.05);
        }
        for (let i = 0; i < 4; i++) { const t = t0 + i * beat, o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(chord[0] - 36);
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.28 * ST.bass, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 0.9);
          o.connect(g).connect(master); o.start(t); o.stop(t + beat); }
      }
      if (lv === 0) { // intro / final : battement doux sur les temps 1 et 3, pour garder de la présence
        if (b > 0) [0, 2].forEach(i => { const t = t0 + i * beat, k = ctx.createOscillator(); k.frequency.setValueAtTime(110, t); k.frequency.exponentialRampToValueAtTime(45, t + 0.2);
          const kg = ctx.createGain(); kg.gain.setValueAtTime(0.45 * ST.kick, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); k.connect(kg).connect(master); k.start(t); k.stop(t + 0.4); });
        continue;
      }
      if (b % 4 === 1) { // cymbale au début de chaque phrase musicale
        const cr = ctx.createBufferSource(); cr.buffer = nb; const cf = ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 5000;
        const cg = ctx.createGain(); cg.gain.setValueAtTime(ST.hat * 1.4, t0); cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        cr.connect(cf).connect(cg); cg.connect(master); cg.connect(delay); cr.start(t0, 0, 1);
      }
      if (b % 4 === 0) { // roulement de caisse claire à la fin de la phrase
        for (let j = 0; j < 4; j++) {
          const t = t0 + 3 * beat + j * beat / 4, s = ctx.createBufferSource(); s.buffer = nb; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1800 + j * 200;
          const sg = ctx.createGain(); sg.gain.setValueAtTime(ST.snare * (0.4 + j * 0.15), t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
          s.connect(sf).connect(sg).connect(master); s.start(t, Math.random() * 0.5, 0.12);
        }
      }
      for (let i = 0; i < 4; i++) {
        const t = t0 + i * beat;
        const k = ctx.createOscillator(); k.frequency.setValueAtTime(140, t); k.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        const kg = ctx.createGain(); kg.gain.setValueAtTime(0.9 * ST.kick, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        k.connect(kg).connect(master); k.start(t); k.stop(t + 0.32);
        const h = ctx.createBufferSource(); h.buffer = nb; const hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 7000;
        const hg = ctx.createGain(); const th = t + beat / 2;
        hg.gain.setValueAtTime(ST.hat, th); hg.gain.exponentialRampToValueAtTime(0.0001, th + 0.06);
        h.connect(hf).connect(hg).connect(master); h.start(th, Math.random() * 0.5, 0.08);
        if (i % 2 === 1) {
          const s = ctx.createBufferSource(); s.buffer = nb; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1800;
          const sg = ctx.createGain(); sg.gain.setValueAtTime(ST.snare, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          s.connect(sf).connect(sg); sg.connect(master); sg.connect(delay); s.start(t, Math.random() * 0.5, 0.2);
        }
      }
    }
    // montée (riser) avant le climax, puis impact au moment où il démarre
    if (secs) secs.forEach((sx, k) => {
      if (sx[2] !== 2 || (k && secs[k - 1][2] === 2)) return;
      const tD = sx[0], a = Math.max(0, tD - bar * 2);
      if (tD - a > 0.5) {
        const r = ctx.createBufferSource(); r.buffer = nb; r.loop = true; const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.Q.value = 2;
        rf.frequency.setValueAtTime(300, a); rf.frequency.exponentialRampToValueAtTime(6000, tD);
        const rg = ctx.createGain(); rg.gain.setValueAtTime(0.0001, a); rg.gain.exponentialRampToValueAtTime(0.3, tD - 0.02); rg.gain.linearRampToValueAtTime(0.0001, tD);
        r.connect(rf).connect(rg).connect(ctx.destination); r.start(a); r.stop(tD + 0.05);
      }
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, tD); o.frequency.exponentialRampToValueAtTime(28, tD + 1.2);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.9, tD); og.gain.exponentialRampToValueAtTime(0.0001, tD + 1.5);
      o.connect(og).connect(ctx.destination); o.start(tD); o.stop(tD + 1.6);
      const cr = ctx.createBufferSource(); cr.buffer = nb; const cf = ctx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 3000;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.35, tD); cg.gain.exponentialRampToValueAtTime(0.0001, tD + 2);
      cr.connect(cf).connect(cg); cg.connect(ctx.destination); cg.connect(delay); cr.start(tD, 0, 1);
    });
    // effets sonores « whoosh » calés sur les transitions énergiques
    (cuts || []).forEach(ct => {
      const a = Math.max(0, ct - 0.4), e = ct + 0.15; if (e > dur) return;
      const w = ctx.createBufferSource(); w.buffer = nb; const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.Q.value = 1.2;
      wf.frequency.setValueAtTime(400, a); wf.frequency.exponentialRampToValueAtTime(5000, ct); wf.frequency.exponentialRampToValueAtTime(1200, e);
      const wg = ctx.createGain(); wg.gain.setValueAtTime(0.0001, a); wg.gain.exponentialRampToValueAtTime(0.35, ct); wg.gain.exponentialRampToValueAtTime(0.0001, e);
      w.connect(wf).connect(wg); wg.connect(ctx.destination); wg.connect(delay); w.start(a, Math.random() * 0.3, e - a + 0.05);
    });
    // mastering : on monte le niveau jusqu'à -1 dB crête, avec un limiteur doux (son plein, sans saturation)
    const out = await ctx.startRendering();
    let peak = 1e-6; for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i += 2) { const v = Math.abs(d[i]); if (v > peak) peak = v; } }
    const g = Math.min(3.5, 0.89 / peak);
    for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = d[i] * g; d[i] = v > 0.8 ? 0.8 + (v - 0.8) / (1 + Math.pow((v - 0.8) / 0.2, 2)) : v < -0.8 ? -0.8 + (v + 0.8) / (1 + Math.pow((v + 0.8) / 0.2, 2)) : v; } }
    return out;
  }

  /* tempo et premier temps d'une musique (détection d'attaques + autocorrélation) */
  function detectBeat(buf) {
    const sr = buf.sampleRate, hop = Math.round(sr * 0.01), len = Math.min(buf.length, sr * 75), ch = buf.numberOfChannels;
    const n = Math.floor(len / hop), env = new Float32Array(n);
    const d0 = buf.getChannelData(0), d1 = ch > 1 ? buf.getChannelData(1) : d0;
    let lp = 0;
    for (let k = 0; k < n; k++) { let e = 0; for (let i = k * hop; i < (k + 1) * hop; i++) { lp += 0.15 * ((d0[i] + d1[i]) / 2 - lp); e += lp * lp; } env[k] = Math.sqrt(e / hop); }
    const on = new Float32Array(n); for (let k = 1; k < n; k++) on[k] = Math.max(0, env[k] - env[k - 1]);
    let best = 0, bestV = -1;
    for (let lag = Math.round(100 * 60 / 180); lag <= Math.round(100 * 60 / 70); lag++) {
      let v = 0; for (let k = lag; k < n; k++) v += on[k] * on[k - lag];
      const bpm = 6000 / lag, w = Math.exp(-Math.pow(Math.log2(bpm / 120), 2) / 0.5);
      v *= w; if (v > bestV) { bestV = v; best = lag; }
    }
    // affinage : période au centième près et phase du premier temps (peigne d'impulsions)
    let P = best, ph = 0, phV = -1;
    for (let q = best - 1; q <= best + 1; q += 0.02) {
      for (let p = 0; p < q; p++) { let v = 0; for (let k = p; k < n; k += q) { const j = Math.round(k); v += on[j] + 0.5 * ((on[j - 1] || 0) + (on[j + 1] || 0)); } if (v > phV) { phV = v; ph = p; P = q; } }
    }
    return { bpm: +(6000 / P).toFixed(2), offset: +(Math.max(0, ph - 1) / 100).toFixed(3) };
  }

  Studio.Music = { synth, STYLES, detectBeat };
})();
