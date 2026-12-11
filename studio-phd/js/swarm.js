/* Studio PHD — l'essaim : 100 000 micro-agents d'analyse répartis sur tous les cœurs du processeur (Web Workers).
   Chaque micro-agent analyse une petite tranche d'une image de ta vidéo : lumière, contraste, couleurs, netteté, mouvement.
   Les résultats servent à choisir les meilleurs moments et à corriger l'image automatiquement. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  // Puissance : « standard » = 100 000 agents sur des images 160×90 ; « max » = 1 000 000 agents sur des images 320×180.
  const POWER = { standard: { agents: 100000, w: 160, h: 90, samples: 24 }, max: { agents: 1000000, w: 320, h: 180, samples: 40 } };
  let AGENTS = 100000, AW = 160, AH = 90, SAMPLES = 24;

  const workerSrc = `
  self.onmessage = function (e) {
    var m = e.data, d = m.data, p = m.prev, w = m.w, h = m.h;
    function L(arr, i) { var q = i * 4; return (0.2126 * arr[q] + 0.7152 * arr[q + 1] + 0.0722 * arr[q + 2]) / 255; }
    var res = { sum: 0, sq: 0, sat: 0, mot: 0, sharp: 0, n: 0, ns: 0 };
    var N = w * h;
    for (var k = m.k0; k < m.k1; k++) {                  // une itération = un micro-agent (une tranche de l'image)
      var a = Math.floor(N * k / m.T), b = Math.floor(N * (k + 1) / m.T);
      for (var i = a; i < b; i++) {
        var q = i * 4, r = d[q], g = d[q + 1], bl = d[q + 2];
        var l = (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255;
        res.sum += l; res.sq += l * l; res.n++;
        var mx = Math.max(r, g, bl), mn = Math.min(r, g, bl);
        res.sat += mx ? (mx - mn) / mx : 0;
        if (p) res.mot += Math.abs(l - L(p, i));
        var x = i % w, y = (i / w) | 0;
        if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
          res.sharp += Math.abs(4 * l - L(d, i - 1) - L(d, i + 1) - L(d, i - w) - L(d, i + w)); res.ns++;
        }
      }
    }
    self.postMessage({ id: m.id, res: res, count: m.k1 - m.k0, g0: m.g0, wid: m.wid });
  };`;

  // où est le sujet ? centre de gravité des détails (contours) et du mouvement, pour recadrer intelligemment
  function focusOf(d, p) {
    let sx = 0, sy = 0, sw = 0;
    const L = i => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    for (let y = 1; y < AH - 1; y += 2) for (let x = 1; x < AW - 1; x += 2) {
      const i = (y * AW + x) * 4, l = L(i);
      let w = Math.abs(l - L(i + 4)) + Math.abs(l - L(i + AW * 4));
      if (p) w += 2 * Math.abs(l - (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]));
      w = w * w; sx += x * w; sy += y * w; sw += w;
    }
    if (sw < 1e-6) return { fx: 0.5, fy: 0.5 };
    return { fx: 0.5 + (sx / sw / AW - 0.5) * 0.92, fy: 0.5 + (sy / sw / AH - 0.5) * 0.92 };
  }

  const Swarm = {
    POWER,
    get AGENTS() { return AGENTS; },
    setPower(name) { const p = POWER[name] || POWER.standard; AGENTS = p.agents; AW = p.w; AH = p.h; SAMPLES = p.samples; },
    cores: Math.min(16, Math.max(2, navigator.hardwareConcurrency || 4)),
    workers: [],
    init() {
      if (this.workers.length) return;
      const url = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
      for (let i = 0; i < this.cores; i++) this.workers.push(new Worker(url));
    },

    async sampleClip(clip, drawFn) {
      const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      const frames = [];
      // une longue vidéo est échantillonnée plus finement (environ une image toutes les 1,2 s)
      const D = clip.type === 'video' ? (clip.out - clip.in) : 0;
      const NS = D ? Math.round(Math.min(SAMPLES * 2.5, Math.max(SAMPLES, D / 1.2))) : SAMPLES;
      for (let s = 0; s < NS; s++) {
        const u = (s + 0.5) / NS;
        const time = await drawFn(cx, clip, u, AW, AH);
        const data = cx.getImageData(0, 0, AW, AH).data, prev = frames.length ? frames[frames.length - 1].data : null;
        frames.push({ time, data, ...focusOf(data, prev) });
      }
      return frames;
    },

    /* clips : clips du montage ; drawFn(ctx, clip, u, w, h) dessine l'échantillon u∈[0,1] et renvoie son temps.
       onProgress(done, total, info) ; onAgents(g0, count, workerId) pour l'affichage. */
    async run(clips, drawFn, onProgress, onAgents) {
      this.init();
      const all = []; // {clip, ci, time, data, prev}
      for (let ci = 0; ci < clips.length; ci++) {
        onProgress && onProgress(0, AGENTS, `Échantillonnage du clip ${ci + 1}/${clips.length}…`);
        const fr = await this.sampleClip(clips[ci], drawFn);
        fr.forEach((f, k) => all.push({ ci, time: f.time, data: f.data, prev: k ? fr[k - 1].data : null, fx: f.fx, fy: f.fy }));
      }
      const F = all.length, N = AW * AH;
      const jobs = [];
      let g = 0;
      all.forEach((f, fi) => {
        const T = Math.floor(AGENTS * (fi + 1) / F) - Math.floor(AGENTS * fi / F); // agents pour cette image
        f.acc = { sum: 0, sq: 0, sat: 0, mot: 0, sharp: 0, n: 0, ns: 0 };
        const per = Math.ceil(T / this.cores);
        for (let w = 0; w < this.cores; w++) {
          const k0 = w * per, k1 = Math.min(T, (w + 1) * per);
          if (k1 > k0) jobs.push({ fi, k0, k1, T, g0: g + k0 });
        }
        g += T;
      });

      let done = 0, next = 0;
      await new Promise(resolve => {
        let active = 0;
        const launch = (wid) => {
          if (next >= jobs.length) { if (!active) resolve(); return; }
          const j = jobs[next], id = next++; const f = all[j.fi]; active++;
          const wk = this.workers[wid];
          wk.onmessage = (e) => {
            active--;
            const r = e.data.res, a = f.acc;
            for (const k in r) a[k] += r[k];
            done += e.data.count;
            onAgents && onAgents(e.data.g0, e.data.count, wid);
            onProgress && onProgress(done, AGENTS, `${done.toLocaleString()} micro-agents ont fini leur analyse`);
            launch(wid);
          };
          wk.postMessage({ id, data: f.data, prev: f.prev, w: AW, h: AH, k0: j.k0, k1: j.k1, T: j.T, g0: j.g0, wid });
        };
        for (let w = 0; w < this.workers.length; w++) launch(w);
      });

      // synthèse par clip
      return clips.map((c, ci) => {
        const frames = all.filter(f => f.ci === ci).map(f => {
          const a = f.acc, mean = a.sum / a.n;
          return { time: f.time, fx: f.fx, fy: f.fy, mean, std: Math.sqrt(Math.max(0, a.sq / a.n - mean * mean)), sat: a.sat / a.n, motion: a.mot / a.n, sharp: a.sharp / Math.max(1, a.ns) };
        });
        frames[0] && frames.length > 1 && (frames[0].motion = frames[1].motion);
        const maxSharp = Math.max(1e-6, ...frames.map(f => f.sharp));
        const maxMot = Math.max(1e-6, ...frames.map(f => f.motion));
        frames.forEach(f => {
          const expo = 1 - Math.min(1, Math.abs(f.mean - 0.5) * 2);
          f.score = 0.35 * expo + 0.25 * Math.min(1, f.std / 0.22) + 0.25 * (f.sharp / maxSharp) + 0.15 * (f.motion / maxMot);
        });
        const avg = k => frames.reduce((s, f) => s + f[k], 0) / Math.max(1, frames.length);
        return { frames, mean: avg('mean'), std: avg('std'), sat: avg('sat'), motion: avg('motion'), score: avg('score') };
      });
    },
  };
  Studio.Swarm = Swarm;
})();
