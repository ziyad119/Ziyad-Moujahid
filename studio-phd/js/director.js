/* Studio PHD — le réalisateur : transforme tes rushes en un vrai film monté.
   Méthode de monteur professionnel :
   1. on repère les meilleurs moments de chaque rush (analyse de l'essaim : lumière, netteté, mouvement) ;
   2. on construit une structure musicale : intro → montée → climax → final, en mesures de 4 temps ;
   3. chaque plan a une durée en temps de musique (coupes sur le temps fort) ;
   4. les plans des différents rushes sont entrecroisés dans l'ordre de l'histoire (montage parallèle) ;
   5. accroche au début (le meilleur moment, en teaser), recadrages « punch-in » quand deux plans se suivent,
      ralentis sur les moments forts, coupes sèches et transitions choisies par section, zoom pulsé au climax. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // durées des plans (en temps) par section, selon le rythme
  const PACE = {
    calme: { intro: [8], build: [8, 4], drop: [4, 2, 2, 4], outro: [8] },
    normal: { intro: [8, 4], build: [4, 4, 2, 2], drop: [2, 2, 1, 1, 2, 2], outro: [8] },
    rapide: { intro: [4, 2], build: [2, 2, 4], drop: [1, 1, 2, 1, 1, 2], outro: [4] },
  };
  // transitions par section : surtout des coupes sèches (comme les pros), quelques transitions pour ponctuer
  const PAL = {
    calme: { intro: ['fade', 'dip', 'blur'], build: ['fade', 'none', 'blur', 'none'], drop: ['none', 'fade', 'none', 'iris'], outro: ['fade', 'dip'] },
    normal: { intro: ['fade', 'dip', 'blur'], build: ['none', 'none', 'push', 'none', 'whip'], drop: ['none', 'flash', 'none', 'zoom', 'none', 'glitch', 'whip'], outro: ['fade', 'blur'] },
    rapide: { intro: ['fade', 'whip'], build: ['none', 'whip', 'none', 'push'], drop: ['none', 'flash', 'glitch', 'none', 'zoom', 'whip'], outro: ['fade'] },
  };
  const SEC_LABEL = { intro: 'Intro', build: 'Montée', drop: 'Climax', outro: 'Final' };

  function makePlan(bars, P, beat) {
    const total = bars * 4;
    let intro = Math.max(4, Math.round(bars * 0.2) * 4), outro = Math.max(4, Math.round(bars * 0.15) * 4), drop = Math.round(bars * 0.3) * 4;
    let build = total - intro - outro - drop;
    if (build < 0) { drop = Math.max(0, drop + build); build = 0; }
    const minBeat = beat < 0.42 ? 2 : 1;
    const plan = [];
    [['intro', intro], ['build', build], ['drop', drop], ['outro', outro]].forEach(([sec, n]) => {
      let left = n, k = 0;
      while (left > 0) {
        let b = Math.max(minBeat, P[sec][k++ % P[sec].length]);
        if (b > left) b = left;
        if (b < minBeat) { if (plan.length) plan[plan.length - 1].beats += b; break; }
        plan.push({ beats: b, sec }); left -= b;
      }
    });
    return plan;
  }

  // meilleurs moments d'un rush : les images les mieux notées, bien espacées
  function moments(frames, D) {
    const fr = frames.slice().sort((a, b) => a.time - b.time);
    const sm = fr.map((f, i) => {
      const a = fr[i - 1], b = fr[i + 1];
      return { t: f.time, motion: f.motion, fx: f.fx, fy: f.fy, score: (f.score * 2 + (a ? a.score : f.score) + (b ? b.score : f.score)) / 4 };
    });
    const sep = Math.max(1.5, D / 40), out = [];
    sm.slice().sort((a, b) => b.score - a.score).forEach(m => { if (out.every(o => Math.abs(o.t - m.t) >= sep)) out.push(m); });
    return out; // trié du meilleur au moins bon
  }

  const autoOf = r => ({
    b: +clamp(Math.pow(0.47 / Math.max(r.mean, 0.04), 0.55), 0.85, 1.4).toFixed(3),
    c: +clamp(Math.pow(0.21 / Math.max(r.std, 0.03), 0.4), 0.92, 1.3).toFixed(3),
    s: +clamp(Math.pow(0.38 / Math.max(r.sat, 0.05), 0.4), 0.95, 1.35).toFixed(3),
  });

  /* sources : [{ clip, media }] (une par fichier/média), res : analyse de l'essaim pour chaque source,
     opts : { tpl, newId, settings }. Renvoie { clips, patch, report }. */
  function build(sources, res, opts) {
    const tpl = opts.tpl || {}, newId = opts.newId;
    const avgMotion = res.reduce((a, r) => a + r.motion, 0) / Math.max(1, res.length);
    // musique et rythme : du modèle, sinon choisis d'après les images (beaucoup de mouvement → énergique)
    const energetic = avgMotion > 0.045;
    const bpm = tpl.bpm || (energetic ? 118 : 94), beat = 60 / bpm;
    const pace = tpl.pace || (energetic ? 'normal' : 'calme');
    const P = PACE[pace] || PACE.normal, PL = PAL[pace] || PAL.normal;

    // ce dont on dispose
    const S = sources.map((s, i) => {
      const c = s.clip, m = s.media, r = res[i];
      const isVid = c.type === 'video', isAnim = c.type === 'scene' && m.scene && m.scene.kind === 'video';
      const D = isVid ? (m.duration || c.out || 5) : isAnim ? 30 : 0;
      const mo = (isVid || isAnim) ? moments(r.frames, D) : [{ t: 0, score: r.score, motion: r.motion }];
      const nSrc = sources.length;
      const maxm = isVid ? Math.max(1, Math.min(mo.length, Math.floor(D / 1.6) + 1)) : isAnim ? Math.min(4, mo.length) : (nSrc <= 3 ? 3 : nSrc <= 10 ? 2 : 1);
      if (!isVid && !isAnim) {
        if (r.frames && r.frames[0] && r.frames[0].fx != null) { mo[0].fx = r.frames[0].fx; mo[0].fy = r.frames[0].fy; }
        for (let k = 1; k < maxm; k++) mo.push(Object.assign({}, mo[0])); // une photo peut donner plusieurs plans (cadrages différents)
      }
      const w = isVid ? Math.sqrt(D) : isAnim ? 2 : 1;
      return { i, c, m, r, isVid, isAnim, D, mo, maxm, w, auto: autoOf(r) };
    });
    const Fv = S.reduce((a, s) => a + (s.isVid ? s.D : 0), 0), nPh = S.filter(s => !s.isVid && !s.isAnim).length, nAn = S.filter(s => s.isAnim).length;
    const totalMax = S.reduce((a, s) => a + s.maxm, 0);
    const T = clamp(6 + Fv * 0.3 + nPh * 2.6 + nAn * 3.2, 12, tpl.maxLen || 60);
    let bars = Math.max(3, Math.round(T / (4 * beat))), plan = makePlan(bars, P, beat);
    for (let g = 0; g < 80; g++) {
      if (plan.length < S.length && bars < 64) bars++;
      else if (plan.length > totalMax * 2.2 && bars > 3) bars--;
      else break;
      plan = makePlan(bars, P, beat);
    }
    // fusionne le plan le plus court avec son voisin le plus court (de préférence dans la même section)
    const mergeShortest = () => {
      let k = -1, kv = 1e9;
      plan.forEach((p, j) => { const v = p.beats + (plan[j - 1] && plan[j - 1].sec === p.sec ? 0 : 0.5); if (v < kv) { kv = v; k = j; } });
      const a = plan[k - 1], b = plan[k + 1];
      const j = !a ? k + 1 : !b ? k - 1 : (a.sec === plan[k].sec && (b.sec !== plan[k].sec || a.beats <= b.beats)) ? k - 1 : k + 1;
      plan[j].beats += plan[k].beats; plan.splice(k, 1);
    };
    // photos seules : un plan doit durer assez longtemps pour qu'on la voie (≈ 1 s minimum)
    const onlyStills = S.every(s => !s.isVid && !s.isAnim);
    if (onlyStills) { const minB = Math.ceil(0.95 / beat); while (plan.length > 1 && plan.some(p => p.beats < minB)) mergeShortest(); }
    while (plan.length > totalMax && plan.length > 1) mergeShortest();

    // combien de plans pour chaque rush
    const n = plan.length, quota = S.map(() => 0);
    let left = n;
    S.slice().sort((a, b) => b.w - a.w).forEach(s => { if (left > 0) { quota[s.i] = 1; left--; } });
    while (left > 0) {
      let best = -1, bv = -1;
      S.forEach(s => { if (quota[s.i] < s.maxm) { const v = s.w / (quota[s.i] + 1); if (v > bv) { bv = v; best = s.i; } } });
      if (best < 0) break; quota[best]++; left--;
    }
    // les moments retenus, entrecroisés dans l'ordre de l'histoire
    let picks = [];
    S.forEach(s => {
      const chosen = s.mo.slice(0, quota[s.i]).sort((a, b) => a.t - b.t);
      chosen.forEach((mo, k) => picks.push({ s, mo, pos: s.isVid || s.isAnim ? mo.t / Math.max(1, s.D) : (k + 0.5) / Math.max(1, quota[s.i]) * 0.9 + s.i / S.length * 0.1 }));
    });
    picks.sort((a, b) => a.pos - b.pos || a.s.i - b.s.i);
    for (let k = 1; k < picks.length - 1; k++) if (picks[k].s === picks[k - 1].s && picks[k + 1].s !== picks[k].s && S.length > 1) { const x = picks[k]; picks[k] = picks[k + 1]; picks[k + 1] = x; }
    while (picks.length < plan.length && plan.length > 1) mergeShortest();
    while (plan.length < picks.length) picks.pop();

    // accroche : le meilleur moment en teaser, avant l'histoire
    const vidPicks = picks.filter(p => p.s.isVid || p.s.isAnim);
    if (plan.length >= 6 && vidPicks.length) {
      const hook = vidPicks.slice().sort((a, b) => (b.mo.score + b.mo.motion * 2) - (a.mo.score + a.mo.motion * 2))[0];
      picks.unshift({ s: hook.s, mo: hook.mo, hook: true }); plan.unshift({ beats: beat < 0.42 ? 4 : 2, sec: 'intro', hook: true });
    }

    // les plans
    const transDur = +clamp(tpl.transDur || beat * 0.5, 0.25, 0.9).toFixed(3);
    const motions = picks.map(p => p.mo.motion).sort((a, b) => a - b), medMot = motions[Math.floor(motions.length / 2)] || 0;
    const secCount = {}, clips = [], usedBy = {};
    let rampCount = 0;
    let dir = 1;
    plan.forEach((slot, i) => {
      const p = picks[i], s = p.s, prev = clips[i - 1], prevSec = i ? plan[i - 1].sec : null;
      const sc = secCount[slot.sec] = (secCount[slot.sec] || 0) + 1;
      let tr = i === 0 ? 'fade' : slot.sec !== prevSec ? (slot.sec === 'drop' ? 'flash' : slot.sec === 'outro' ? 'fade' : (tpl.trans && tpl.trans[0]) || 'dip')
        : PL[slot.sec][(sc - 1) % PL[slot.sec].length];
      if (plan[i - 1] && plan[i - 1].hook) tr = 'dip';
      if (tr !== 'none' && tr !== 'fade' && tr !== 'dip' && tr !== 'flash' && tpl.trans && sc % 3 === 0) tr = tpl.trans[(i + sc) % tpl.trans.length];
      const L = slot.beats * beat;
      const c = { id: newId(), src: s.c.src, type: s.c.type, transition: tr, caption: '', auto: s.auto, adj: { b: 1, c: 1, s: 1 }, volume: tpl.keepAudio ? 1 : 0.6, speed: 1, sec: slot.sec, beats: slot.beats };
      dir = -dir; c.kb = dir;
      // recadrage « punch-in » : deux plans du même rush à la suite → on resserre le cadre, comme un 2e angle de caméra
      if (prev && prev.src === c.src) { c.zoom = (prev.zoom || 1) > 1.05 ? 1 : 1.3; c.px = (prev.zoom || 1) > 1.05 ? 0 : +(dir * 0.04).toFixed(2); }
      else if (slot.sec === 'drop' && sc % 3 === 2) c.zoom = 1.12;
      if (slot.sec === 'drop') c.pulse = tpl.pulse != null ? Math.max(0.3, tpl.pulse) : 0.55;
      if (s.isVid) {
        let sp = 1;
        // ralenti sur les moments forts quand on a le temps (intro, final, plans longs)
        if (tpl.slowmo !== false && (slot.sec === 'intro' || slot.sec === 'outro' || p.hook) && slot.beats >= 2 && p.mo.motion >= medMot && s.D >= L * 0.5) sp = 0.5;
        // rampe de vitesse (ralenti progressif au cœur du plan) sur les plans très animés de la montée et du climax
        const ramp = sp === 1 && tpl.slowmo !== false && (slot.sec === 'build' || slot.sec === 'drop') && slot.beats >= 4 && p.mo.motion >= motions[Math.floor(motions.length * 0.7)] && rampCount < 3;
        if (ramp) { rampCount++; c.ramp = true; }
        if (L * sp * (ramp ? 0.65 : 1) > s.D) sp = clamp(s.D / L, 0.25, 1);
        const span = Math.min(s.D, L * sp * (ramp ? 0.65 : 1));
        let a = clamp(p.mo.t - span * 0.4, 0, Math.max(0, s.D - span));
        // jamais deux fois les mêmes images (sauf l'accroche, qui est un teaser)
        const used = (usedBy[s.i] = usedBy[s.i] || []);
        if (!p.hook) {
          for (let g = 0; g < 6; g++) {
            const hit = used.find(u => a < u[1] && a + span > u[0]); if (!hit) break;
            const after = hit[1] + 0.05, before = hit[0] - span - 0.05;
            if (after + span <= s.D && (before < 0 || Math.abs(after - a) <= Math.abs(before - a))) a = after; else if (before >= 0) a = before; else break;
          }
          used.push([a, a + span + transDur]);
        }
        c.in = +a.toFixed(2); c.out = +Math.min(s.D, a + span).toFixed(2); c.speed = +sp.toFixed(3);
        c.vzoom = slot.beats >= 4 && sp === 1 && !c.ramp;
        if (p.mo.fx != null) { c.focus = +p.mo.fx.toFixed(3); c.focusY = +p.mo.fy.toFixed(3); } // recadrage intelligent sur le sujet
      } else if (s.isAnim) { c.dur = +L.toFixed(3); c.offset = +p.mo.t.toFixed(2); }
      else {
        c.dur = +L.toFixed(3); c.kenburns = true;
        if (p.mo.fx != null) { c.focus = +p.mo.fx.toFixed(3); c.focusY = +p.mo.fy.toFixed(3); }
        // même photo réutilisée : nouveau cadrage (plan serré décalé), comme un second angle
        const seenN = clips.filter(x => x.src === c.src).length;
        if (seenN) { c.zoom = seenN === 1 ? 1.35 : 1.18; c.px = +((seenN === 1 ? 1 : -1) * dir * 0.06).toFixed(2); c.py = seenN === 1 ? -0.03 : 0.03; }
      }
      clips.push(c);
    });
    // les transitions démarrent sur le temps : on rallonge chaque plan de la durée de la transition qui le suit
    clips.forEach((c, i) => {
      const nx = clips[i + 1]; if (!nx || nx.transition === 'none') return;
      const L = c.type === 'video' ? (c.out - c.in) / c.speed / (c.ramp ? 0.65 : 1) : c.dur;
      if (L < transDur * 2.2 || (nx.type === 'video' ? (nx.out - nx.in) / nx.speed : nx.dur) < transDur * 2.2) { nx.transition = 'none'; return; }
      if (c.type === 'video') { const m = sources.find(s => s.clip.src === c.src).media, D = m.duration || c.out; const add = transDur * c.speed * (c.ramp ? 0.65 : 1); if (c.out + add <= D) c.out = +(c.out + add).toFixed(2); else if (c.in - add >= 0) c.in = +(c.in - add).toFixed(2); }
      else c.dur = +(c.dur + transDur).toFixed(3);
    });

    const secs = {}; plan.forEach(p => (secs[p.sec] = (secs[p.sec] || 0) + 1));
    const report = {
      bpm, pace, shots: clips.length, sources: S.length, hook: !!plan[0].hook,
      cuts: clips.filter((c, i) => i && c.transition === 'none').length, slow: clips.filter(c => c.speed < 1).length, ramps: clips.filter(c => c.ramp).length,
      punch: clips.filter(c => (c.zoom || 1) > 1.05).length, sections: secs,
    };
    const patch = { bpm, transDur };
    if (!tpl.musicStyle) patch.musicStyle = energetic ? 'pop' : 'cinematique';
    return { clips, patch, report };
  }

  Studio.Director = { build, SEC_LABEL, PACE };
})();
