/* Studio PHD — médias offerts : vidéos et photos générées par le code (libres de droits). */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lin(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  function ridge(x, seed, freq) {
    return Math.sin(x * freq + seed) * 0.5 + Math.sin(x * freq * 2.3 + seed * 1.7) * 0.25 +
      Math.sin(x * freq * 5.1 + seed * 3.1) * 0.12 + Math.sin(x * freq * 11.7 + seed * 0.3) * 0.05;
  }
  function mountains(ctx, W, H, base, amp, seed, freq, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += Math.max(2, W / 400)) ctx.lineTo(x, base - (ridge(x / W, seed, freq) + 0.6) * amp);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  function glow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function stars(ctx, W, H, n, seed, t, maxY) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H * (maxY || 1), s = r() * 1.6 + 0.3, ph = r() * 6.28;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.5 + r()) + ph));
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, s * H / 1080 * 1.5, s * H / 1080 * 1.5);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- VIDÉOS ---------- */
  const videos = [
    { id: 'v-ocean', name: 'Coucher de soleil sur l\'océan', draw(ctx, W, H, t) {
      const hz = H * 0.58;
      ctx.fillStyle = lin(ctx, 0, hz, [[0, '#2b1055'], [0.45, '#d5527a'], [0.8, '#ff9a5a'], [1, '#ffd18a']]);
      ctx.fillRect(0, 0, W, hz);
      const sy = hz - H * 0.15 + (t % 25) * H * 0.003;
      glow(ctx, W * 0.5, sy, H * 0.45, 'rgba(255,190,120,0.55)');
      ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.arc(W * 0.5, sy, H * 0.07, 0, 7); ctx.fill();
      ctx.fillStyle = lin(ctx, hz, H, [[0, '#7a3a6a'], [0.4, '#3a1d4f'], [1, '#120a24']]);
      ctx.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 70; i++) {
        const y = hz + Math.pow(i / 70, 1.6) * (H - hz);
        const w = (W * 0.04 + i * W * 0.004) * (0.6 + 0.4 * Math.sin(t * 2 + i * 1.3));
        const x = W * 0.5 + Math.sin(t * 1.4 + i * 0.7) * i * W * 0.0015;
        ctx.globalAlpha = 0.75 * (1 - i / 80);
        ctx.fillStyle = '#ffd59a'; ctx.fillRect(x - w / 2, y, w, Math.max(1, H * 0.003));
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) { // oiseaux
        const bx = ((t * 0.05 + i * 0.13) % 1.2 - 0.1) * W, by = H * (0.22 + i * 0.05) + Math.sin(t * 3 + i) * H * 0.01;
        const f = Math.sin(t * 9 + i * 2) * H * 0.008;
        ctx.strokeStyle = '#2b1338'; ctx.lineWidth = H * 0.003; ctx.beginPath();
        ctx.moveTo(bx - H * 0.015, by - f); ctx.quadraticCurveTo(bx - H * 0.006, by - H * 0.006, bx, by);
        ctx.quadraticCurveTo(bx + H * 0.006, by - H * 0.006, bx + H * 0.015, by - f); ctx.stroke();
      }
    } },
    { id: 'v-neon', name: 'Ville néon la nuit', draw(ctx, W, H, t) {
      ctx.fillStyle = lin(ctx, 0, H, [[0, '#05010f'], [0.6, '#1d0b3a'], [1, '#3b0f4f']]);
      ctx.fillRect(0, 0, W, H);
      stars(ctx, W, H, 120, 7, t, 0.4);
      const r = rng(42); const cols = ['#ff2bd6', '#28e0ff', '#ffd23f', '#8b5cf6'];
      for (let layer = 0; layer < 2; layer++) {
        let x = -W * 0.02;
        const shift = (t * (layer ? 30 : 12) * W / 1920) % (W * 0.5);
        while (x < W * 1.6) {
          const bw = W * (0.04 + r() * 0.06), bh = H * (0.25 + r() * (layer ? 0.4 : 0.5)) * (layer ? 0.8 : 1);
          const bx = x - shift, by = H * 0.86 - bh;
          ctx.fillStyle = layer ? '#0c0618' : '#160b2c'; ctx.fillRect(bx, by, bw, bh + H);
          const c = cols[(r() * 4) | 0];
          for (let wy = by + H * 0.02; wy < H * 0.84; wy += H * 0.028) for (let wx = bx + bw * 0.12; wx < bx + bw * 0.85; wx += bw * 0.18) {
            const on = Math.sin(wx * 0.13 + wy * 0.7 + Math.floor(t * 1.5 + wx) * 0.9) > 0.1;
            if (on) { ctx.fillStyle = c; ctx.globalAlpha = 0.65; ctx.fillRect(wx, wy, bw * 0.08, H * 0.012); }
          }
          ctx.globalAlpha = 1;
          if (r() > 0.6) { ctx.shadowColor = c; ctx.shadowBlur = H * 0.03; ctx.fillStyle = c; ctx.fillRect(bx + bw * 0.1, by - H * 0.01, bw * 0.8, H * 0.006); ctx.shadowBlur = 0; }
          x += bw + W * 0.008;
        }
      }
      ctx.fillStyle = '#0a0414'; ctx.fillRect(0, H * 0.86, W, H);
      for (let i = 0; i < 14; i++) { // traînées de voitures
        const sp = 0.25 + (i % 5) * 0.08, dir = i % 2 ? 1 : -1;
        const x = (((t * sp + i * 0.37) % 1.4) - 0.2) * W; const xx = dir > 0 ? x : W - x;
        const y = H * (0.89 + (i % 4) * 0.025);
        const g = ctx.createLinearGradient(xx - dir * W * 0.12, 0, xx, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, dir > 0 ? '#ff3b5c' : '#fff4c2');
        ctx.fillStyle = g; ctx.fillRect(Math.min(xx, xx - dir * W * 0.12), y, W * 0.12, H * 0.005);
      }
    } },
    { id: 'v-aurora', name: 'Aurore boréale', draw(ctx, W, H, t) {
      ctx.fillStyle = lin(ctx, 0, H, [[0, '#010614'], [0.7, '#06213a'], [1, '#0b3550']]);
      ctx.fillRect(0, 0, W, H);
      stars(ctx, W, H, 260, 3, t, 0.75);
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 4; b++) {
        const hue = [140, 160, 280, 190][b];
        for (let x = 0; x < W; x += W / 240) {
          const u = x / W;
          const y = H * (0.28 + b * 0.05) + Math.sin(u * 5 + t * 0.45 + b) * H * 0.07 + Math.sin(u * 13 - t * 0.7 + b * 2) * H * 0.025;
          const h = H * (0.18 + 0.12 * Math.sin(u * 7 + t * 0.6 + b * 1.3));
          const a = 0.05 + 0.06 * (0.5 + 0.5 * Math.sin(u * 9 + t * 0.9 + b));
          const g = ctx.createLinearGradient(0, y - h, 0, y + H * 0.02);
          g.addColorStop(0, `hsla(${hue},90%,60%,0)`); g.addColorStop(0.75, `hsla(${hue},90%,60%,${a})`); g.addColorStop(1, `hsla(${hue},90%,75%,${a * 1.6})`);
          ctx.fillStyle = g; ctx.fillRect(x, y - h, W / 240 + 1, h + H * 0.02);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      mountains(ctx, W, H, H * 0.82, H * 0.14, 1.2, 6, '#05101e');
      mountains(ctx, W, H, H * 0.92, H * 0.1, 4.4, 9, '#020812');
    } },
    { id: 'v-galaxy', name: 'Voyage dans la galaxie', draw(ctx, W, H, t) {
      ctx.fillStyle = '#02010a'; ctx.fillRect(0, 0, W, H);
      stars(ctx, W, H, 200, 11, t);
      const cx = W / 2, cy = H / 2, s = H / 1080; const r = rng(99);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, cx, cy, H * 0.35, 'rgba(255,200,150,0.35)');
      for (let i = 0; i < 2600; i++) {
        const arm = i % 3, d = Math.pow(r(), 0.7) * H * 0.62;
        const ang = arm * 2.094 + d / (H * 0.12) + (r() - 0.5) * 0.6 - t * (0.12 + 30 / (d + 60));
        const x = cx + Math.cos(ang) * d * 1.35, y = cy + Math.sin(ang) * d * 0.62;
        const hue = 200 + 120 * (d / (H * 0.62)) + r() * 40;
        ctx.fillStyle = `hsla(${hue},80%,${60 + r() * 30}%,${0.5 + r() * 0.5})`;
        const sz = (r() * 2 + 0.6) * s * 1.6; ctx.fillRect(x, y, sz, sz);
      }
      ctx.globalCompositeOperation = 'source-over';
    } },
    { id: 'v-rain', name: 'Forêt sous la pluie', draw(ctx, W, H, t) {
      ctx.fillStyle = lin(ctx, 0, H, [[0, '#9fb8a8'], [0.5, '#5f7f6c'], [1, '#1d2e25']]);
      ctx.fillRect(0, 0, W, H);
      const layers = [['#4c6b5a', 0.55, 7], ['#34503f', 0.7, 3], ['#1e3327', 0.85, 13], ['#0f1d15', 1.0, 21]];
      layers.forEach(([c, sc, seed]) => {
        const r = rng(seed); ctx.fillStyle = c;
        for (let i = 0; i < 26; i++) {
          const x = r() * W * 1.1 - W * 0.05, h = H * (0.35 + r() * 0.35) * sc, w = H * 0.05 * sc, base = H * (0.62 + sc * 0.38);
          const sway = Math.sin(t * 0.8 + i) * w * 0.08;
          ctx.beginPath(); ctx.moveTo(x - w, base); ctx.lineTo(x + sway, base - h); ctx.lineTo(x + w, base); ctx.fill();
          ctx.fillRect(x - w * 0.08, base - h * 0.1, w * 0.16, h * 0.2);
        }
        ctx.fillStyle = 'rgba(200,220,210,0.10)'; ctx.fillRect(0, 0, W, H);
      });
      const r = rng(5); ctx.strokeStyle = 'rgba(220,235,240,0.45)'; ctx.lineWidth = Math.max(1, H / 900);
      ctx.beginPath();
      for (let i = 0; i < 380; i++) {
        const x = r() * W, sp = 0.8 + r() * 0.6, y = ((r() + t * sp) % 1) * H * 1.1 - H * 0.05, l = H * (0.03 + r() * 0.03);
        ctx.moveTo(x, y); ctx.lineTo(x - l * 0.15, y + l);
      }
      ctx.stroke();
    } },
    { id: 'v-gold', name: 'Particules dorées', draw(ctx, W, H, t) {
      ctx.fillStyle = lin(ctx, 0, H, [[0, '#0d0705'], [1, '#2a160a']]);
      ctx.fillRect(0, 0, W, H);
      const r = rng(17); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 90; i++) {
        const sz = H * (0.01 + Math.pow(r(), 3) * 0.08), sp = 0.03 + r() * 0.06;
        const x = r() * W + Math.sin(t * 0.5 + i) * W * 0.02, y = H * 1.1 - ((r() + t * sp) % 1.2) * H;
        const a = 0.15 + r() * 0.35;
        glow(ctx, x, y, sz, `rgba(255,${180 + (r() * 60) | 0},90,${a})`);
      }
      ctx.globalCompositeOperation = 'source-over';
    } },
  ];

  /* ---------- PHOTOS ---------- */
  const photos = [
    { id: 'p-dawn', name: 'Montagnes à l\'aube', draw(ctx, W, H) {
      ctx.fillStyle = lin(ctx, 0, H, [[0, '#2e3a78'], [0.4, '#c77dab'], [0.65, '#ffc49a'], [1, '#ffe3c0']]);
      ctx.fillRect(0, 0, W, H);
      glow(ctx, W * 0.68, H * 0.55, H * 0.5, 'rgba(255,220,170,0.6)');
      const cols = ['#9b7fb0', '#7d6599', '#5c4a7d', '#3d3060', '#231b3f'];
      cols.forEach((c, i) => mountains(ctx, W, H, H * (0.62 + i * 0.09), H * (0.2 - i * 0.02), i * 1.9 + 0.4, 4 + i * 2, c));
    } },
    { id: 'p-desert', name: 'Dunes du désert', draw(ctx, W, H) {
      ctx.fillStyle = lin(ctx, 0, H * 0.6, [[0, '#2f80c9'], [1, '#bfe3ff']]); ctx.fillRect(0, 0, W, H);
      glow(ctx, W * 0.2, H * 0.22, H * 0.2, 'rgba(255,255,230,0.9)');
      const cols = ['#e9b77a', '#dca065', '#c98650', '#b26d3e', '#8f5430'];
      cols.forEach((c, i) => {
        const base = H * (0.55 + i * 0.1);
        ctx.fillStyle = lin(ctx, base - H * 0.15, base + H * 0.1, [[0, c], [1, cols[Math.min(4, i + 1)]]]);
        ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 4) ctx.lineTo(x, base - Math.abs(Math.sin(x / W * (2 + i) + i * 1.7)) * H * 0.12);
        ctx.lineTo(W, H); ctx.fill();
      });
    } },
    { id: 'p-lake', name: 'Lac miroir', draw(ctx, W, H) {
      const hz = H * 0.55;
      ctx.fillStyle = lin(ctx, 0, hz, [[0, '#4a7bd0'], [1, '#cfe6ff']]); ctx.fillRect(0, 0, W, hz);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
      mountains(ctx, W, H, hz + H * 0.02, H * 0.3, 2.2, 3, '#6d86a8');
      mountains(ctx, W, H, hz + H * 0.02, H * 0.16, 5.1, 7, '#2f4a3a');
      ctx.restore();
      ctx.save(); ctx.translate(0, hz * 2); ctx.scale(1, -1); ctx.globalAlpha = 0.75;
      ctx.fillStyle = lin(ctx, 0, hz, [[0, '#4a7bd0'], [1, '#cfe6ff']]); ctx.fillRect(0, 0, W, hz);
      mountains(ctx, W, H, hz + H * 0.02, H * 0.3, 2.2, 3, '#6d86a8');
      mountains(ctx, W, H, hz + H * 0.02, H * 0.16, 5.1, 7, '#2f4a3a');
      ctx.restore();
      ctx.fillStyle = 'rgba(20,50,90,0.25)'; ctx.fillRect(0, hz, W, H - hz);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      for (let i = 0; i < 40; i++) ctx.fillRect(W * ((i * 0.37) % 1), hz + (i / 40) * (H - hz), W * 0.05, 1.5);
    } },
    { id: 'p-nebula', name: 'Nébuleuse', draw(ctx, W, H) {
      ctx.fillStyle = '#03020a'; ctx.fillRect(0, 0, W, H);
      const r = rng(23); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 60; i++) {
        const hue = [280, 320, 200, 20][i % 4];
        glow(ctx, W * (0.2 + r() * 0.6), H * (0.2 + r() * 0.6), H * (0.1 + r() * 0.35), `hsla(${hue},85%,55%,${0.05 + r() * 0.08})`);
      }
      ctx.globalCompositeOperation = 'source-over';
      stars(ctx, W, H, 500, 31, 1);
    } },
    { id: 'p-beach', name: 'Plage tropicale', draw(ctx, W, H) {
      ctx.fillStyle = lin(ctx, 0, H * 0.5, [[0, '#1e90ff'], [1, '#bdf0ff']]); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = lin(ctx, H * 0.5, H * 0.72, [[0, '#0aa3c2'], [1, '#5fe3d8']]); ctx.fillRect(0, H * 0.5, W, H * 0.22);
      ctx.fillStyle = '#f3dfb0'; ctx.beginPath(); ctx.moveTo(0, H * 0.75);
      for (let x = 0; x <= W; x += 6) ctx.lineTo(x, H * 0.72 + Math.sin(x / W * 9) * H * 0.012); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = H * 0.006; ctx.beginPath();
      for (let x = 0; x <= W; x += 6) ctx.lineTo(x, H * 0.72 + Math.sin(x / W * 9) * H * 0.012); ctx.stroke();
      const px = W * 0.78, py = H * 0.82; // palmier
      ctx.strokeStyle = '#4a3020'; ctx.lineWidth = H * 0.022; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - W * 0.02, H * 0.55, px + W * 0.03, H * 0.33); ctx.stroke();
      ctx.fillStyle = '#1f6b3a';
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.05 + i * 0.5; ctx.save(); ctx.translate(px + W * 0.03, H * 0.33); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(H * 0.12, 0, H * 0.14, H * 0.025, 0.25, 0, 7); ctx.fill(); ctx.restore();
      }
      glow(ctx, W * 0.15, H * 0.15, H * 0.12, 'rgba(255,255,220,0.9)');
    } },
    { id: 'p-dusk', name: 'Ville au crépuscule', draw(ctx, W, H) {
      ctx.fillStyle = lin(ctx, 0, H, [[0, '#1b2a6b'], [0.5, '#e0607e'], [0.8, '#ffb36b'], [1, '#ffd9a0']]);
      ctx.fillRect(0, 0, W, H);
      const r = rng(8); let x = 0;
      while (x < W) {
        const bw = W * (0.03 + r() * 0.05), bh = H * (0.15 + r() * 0.45);
        ctx.fillStyle = '#140d26'; ctx.fillRect(x, H - bh, bw, bh);
        for (let wy = H - bh + H * 0.02; wy < H - H * 0.02; wy += H * 0.03) for (let wx = x + bw * 0.15; wx < x + bw * 0.8; wx += bw * 0.22)
          if (r() > 0.55) { ctx.fillStyle = 'rgba(255,214,140,0.85)'; ctx.fillRect(wx, wy, bw * 0.1, H * 0.012); }
        if (r() > 0.85) { ctx.fillStyle = '#140d26'; ctx.fillRect(x + bw * 0.45, H - bh - H * 0.08, bw * 0.06, H * 0.08); }
        x += bw + 1;
      }
    } },
  ];
  videos.forEach(v => (v.kind = 'video'));
  photos.forEach(p => (p.kind = 'photo'));
  Studio.Scenes = { videos, photos, all: videos.concat(photos), byId: id => videos.concat(photos).find(s => s.id === id) };
})();
