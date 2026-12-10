/* Studio PHD — musique originale générée (aucun droit d'auteur) avec Web Audio, calée sur le tempo du montage. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const SR = 44100;
  const PROG = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]]; // Am F C G
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function noiseBuffer(ctx) {
    const b = ctx.createBuffer(1, SR, SR); const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  async function synth(duration, bpm) {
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
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.022, t0 + 0.25); g.gain.setValueAtTime(0.022, t0 + bar - 0.2); g.gain.linearRampToValueAtTime(0.0001, t0 + bar + 0.05);
          o.connect(f).connect(g); g.connect(master); g.connect(delay);
          o.start(t0); o.stop(t0 + bar + 0.1);
        });
      });
      // basse
      for (let i = 0; i < 8; i++) {
        const t = t0 + i * beat / 2; const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(chord[0] - 24);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(i % 2 ? 0.12 : 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + beat / 2);
        o.connect(g).connect(master); o.start(t); o.stop(t + beat / 2 + 0.02);
      }
      // arpège
      for (let i = 0; i < 8; i++) {
        const t = t0 + i * beat / 2; const m = chord[[0, 2, 1, 3, 2, 1, 3, 2][i]] + 12;
        const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = mtof(m);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 0.45);
        o.connect(f).connect(g); g.connect(master); g.connect(delay); o.start(t); o.stop(t + beat * 0.5);
      }
      // batterie (entre après la 1re mesure)
      if (b === 0) continue;
      for (let i = 0; i < 4; i++) {
        const t = t0 + i * beat;
        const k = ctx.createOscillator(); k.frequency.setValueAtTime(140, t); k.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        const kg = ctx.createGain(); kg.gain.setValueAtTime(0.9, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        k.connect(kg).connect(master); k.start(t); k.stop(t + 0.32);
        const h = ctx.createBufferSource(); h.buffer = nb; const hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 7000;
        const hg = ctx.createGain(); const th = t + beat / 2;
        hg.gain.setValueAtTime(0.12, th); hg.gain.exponentialRampToValueAtTime(0.0001, th + 0.06);
        h.connect(hf).connect(hg).connect(master); h.start(th, Math.random() * 0.5, 0.08);
        if (i % 2 === 1) {
          const s = ctx.createBufferSource(); s.buffer = nb; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1800;
          const sg = ctx.createGain(); sg.gain.setValueAtTime(0.35, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          s.connect(sf).connect(sg); sg.connect(master); sg.connect(delay); s.start(t, Math.random() * 0.5, 0.2);
        }
      }
    }
    return ctx.startRendering();
  }

  Studio.Music = { synth };
})();
