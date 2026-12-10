/* Studio PHD — l'essaim : 100 000 micro-agents d'analyse répartis sur tous les cœurs du processeur (Web Workers).
   Chaque micro-agent analyse une petite tranche d'une image de ta vidéo : lumière, contraste, couleurs, netteté, mouvement.
   Les résultats servent à choisir les meilleurs moments et à corriger l'image automatiquement. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const AGENTS = 100000;
  const AW = 160, AH = 90; // taille d'analyse
  const SAMPLES = 24;      // images échantillonnées par clip

  const workerSrc = `
  self.onmessage = function (e) {
    var m = e.data, d = m.data, p = m.prev, w = m.w, h = m.h;
    function L(arr, i) { var q = i * 4; return (0.2126 * arr[q] + 0.7152 * arr[q + 1] + 0.0722 * arr[q + 2]) / 255; }
    var res = { sum: 0, sq: 0, sat: 0, mot: 0, sharp: 0, n: 0, ns: 0 };
    for (var k = 0; k < m.tasks.length; k++) {            // une itération = un micro-agent
      var a = m.tasks[k][0], b = m.tasks[k][1];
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
    self.postMessage({ id: m.id, res: res, count: m.tasks.length, g0: m.g0, wid: m.wid });
  };`;

  const Swarm = {
    AGENTS,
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
      for (let s = 0; s < SAMPLES; s++) {
        const u = (s + 0.5) / SAMPLES;
        const time = await drawFn(cx, clip, u, AW, AH);
        frames.push({ time, data: cx.getImageData(0, 0, AW, AH).data });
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
        fr.forEach((f, k) => all.push({ ci, time: f.time, data: f.data, prev: k ? fr[k - 1].data : null }));
      }
      const F = all.length, N = AW * AH;
      const jobs = [];
      let g = 0;
      all.forEach((f, fi) => {
        const T = Math.floor(AGENTS * (fi + 1) / F) - Math.floor(AGENTS * fi / F); // agents pour cette image
        f.acc = { sum: 0, sq: 0, sat: 0, mot: 0, sharp: 0, n: 0, ns: 0 };
        const per = Math.ceil(T / this.cores);
        for (let w = 0; w < this.cores; w++) {
          const tasks = [];
          for (let k = w * per; k < Math.min(T, (w + 1) * per); k++) tasks.push([Math.floor(N * k / T), Math.floor(N * (k + 1) / T)]);
          if (tasks.length) jobs.push({ fi, tasks, g0: g + w * per });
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
            onProgress && onProgress(done, AGENTS, `${done.toLocaleString('fr-FR')} micro-agents ont fini leur analyse`);
            launch(wid);
          };
          wk.postMessage({ id, data: f.data, prev: f.prev, w: AW, h: AH, tasks: j.tasks, g0: j.g0, wid });
        };
        for (let w = 0; w < this.workers.length; w++) launch(w);
      });

      // synthèse par clip
      return clips.map((c, ci) => {
        const frames = all.filter(f => f.ci === ci).map(f => {
          const a = f.acc, mean = a.sum / a.n;
          return { time: f.time, mean, std: Math.sqrt(Math.max(0, a.sq / a.n - mean * mean)), sat: a.sat / a.n, motion: a.mot / a.n, sharp: a.sharp / Math.max(1, a.ns) };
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
