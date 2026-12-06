/* =========================================================================
   ELEGANCE COIFFURE — Interactions
   ========================================================================= */
(() => {
  'use strict';
  const S = window.SALON;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // stockage protégé : si le navigateur bloque les cookies/stockage, le site fonctionne quand même
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* stockage bloqué */ } }
  };
  let lang = store.get('ec_lang') === 'ar' ? 'ar' : 'fr';
  const t = (k) => (I18N[lang] && I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.fr[k] ?? k);
  const L = (o) => o[lang] || o.fr;            // libellé multilingue d'un objet
  const svc = (id) => S.services.find((s) => s.id === id);
  const fmtPrice = (n) => (n === 0 ? t('free') : `${n.toLocaleString('fr-FR')} ${lang === 'ar' ? 'درهم' : S.currency}`);
  const fmtDur = (m) => {
    const h = Math.floor(m / 60), mm = m % 60;
    return h ? `${h} ${t('h')}${mm ? ' ' + String(mm).padStart(2, '0') : ''}` : `${mm} ${t('min')}`;
  };
  const locale = () => (lang === 'ar' ? 'ar-MA' : 'fr-FR');

  /* ------------------------------------------------------------- i18n */
  function applyLang(l) {
    lang = l;
    store.set('ec_lang', l);
    root.lang = l;
    root.dir = l === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    renderMenu(); renderFinder(); renderPick(); renderDays(); renderSlots(); renderSummary(); updateOpen(); updateNavButtons();
  }
  $('.lang').addEventListener('click', () => applyLang(lang === 'fr' ? 'ar' : 'fr'));

  /* ------------------------------------------------------------- loader */
  $$('.loader__word span').forEach((s, i) => s.style.setProperty('--i', i));
  const start = performance.now();
  const finishLoad = () => {
    const wait = Math.max(0, 1700 - (performance.now() - start));
    setTimeout(() => {
      $('.loader').classList.add('is-done');
      document.body.classList.remove('is-loading');
      setTimeout(() => document.body.classList.add('is-ready'), 250);
    }, reduced ? 0 : wait);
  };
  if (document.readyState === 'complete') finishLoad(); else addEventListener('load', finishLoad);
  setTimeout(finishLoad, 4000); // filet de sécurité

  /* ------------------------------------------------------------- nav, progress, scroll */
  const nav = $('.nav'), bar = $('.progress span'), fab = $('.fab-wa');
  let lastY = 0;
  const sections = $$('main section[id]');
  const navLinks = $$('.nav__links a');
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > lastY && y > 500 && !drawer.classList.contains('is-open'));
    const bk = $('#reservation').getBoundingClientRect();
    fab.classList.toggle('is-visible', y > innerHeight * .6 && !(innerWidth < 1080 && bk.top < innerHeight && bk.bottom > 0));
    lastY = y;
    let cur = '';
    sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + cur));
    parallax();
  }
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });

  /* drawer mobile */
  const drawer = $('.drawer'), burger = $('.burger');
  const toggleDrawer = (open) => {
    drawer.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    drawer.setAttribute('aria-hidden', !open);
    document.body.classList.toggle('no-scroll', open);
  };
  burger.addEventListener('click', () => toggleDrawer(!drawer.classList.contains('is-open')));
  $$('a', drawer).forEach((a) => a.addEventListener('click', () => toggleDrawer(false)));

  /* ------------------------------------------------------------- cursor + magnetic */
  if (finePointer && !reduced) {
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; });
    (function loop() { rx += (mx - rx) * .16; ry += (my - ry) * .16; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('mouseover', (e) => cur.classList.toggle('is-hover', !!e.target.closest('a,button,.chip,.swatch,figure,.slot,.day')));

    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });

    const visual = $('.hero__visual');
    const layers = $$('[data-depth]', visual);
    $('.hero').addEventListener('mousemove', (e) => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      layers.forEach((l) => { const d = +l.dataset.depth; l.style.transform = `translate(${-x * d}px,${-y * d}px)`; });
    });
  }

  /* ------------------------------------------------------------- reveal + counters */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      $$('.count', en.target).forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  function countUp(el) {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), dur = 1800, t0 = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (to * e).toFixed(dec).replace('.', ',');
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  const pars = $$('.parallax');
  function parallax() {
    if (reduced) return;
    pars.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const c = r.top + r.height / 2 - innerHeight / 2;
      el.style.transform = `translateY(${c * +el.dataset.speed}px)`;
    });
  }

  /* ------------------------------------------------------------- hero strands (canvas) */
  (function strands() {
    const cv = $('.hero__strands'), ctx = cv.getContext('2d');
    let W, H, dpr, mouse = { x: -9999, y: -9999 }, visible = true, time = 0;
    const N = innerWidth < 700 ? 34 : 64;
    const lines = Array.from({ length: N }, (_, i) => ({
      o: i / N, ph: Math.random() * Math.PI * 2, amp: 20 + Math.random() * 50, w: .4 + Math.random() * 1.1,
      a: .05 + Math.random() * .22, hue: Math.random()
    }));
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size(); addEventListener('resize', size);
    cv.parentElement.addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    cv.parentElement.addEventListener('mouseleave', () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      time += reduced ? 0 : .006;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const l of lines) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, 'rgba(236,213,163,0)');
        g.addColorStop(.35 + l.hue * .2, `rgba(${l.hue > .6 ? '216,135,157' : '236,213,163'},${l.a})`);
        g.addColorStop(1, 'rgba(201,162,106,0)');
        ctx.strokeStyle = g; ctx.lineWidth = l.w;
        ctx.beginPath();
        const steps = 48;
        for (let s = 0; s <= steps; s++) {
          const p = s / steps;
          let x = -60 + p * (W + 120);
          let y = H * (.05 + l.o * .95) - p * H * .35 + Math.sin(p * 3.2 + time * 2 + l.ph) * l.amp
            + Math.sin(p * 9 + time * 3.3 + l.o * 6) * l.amp * .18 + p * p * H * .3;
          const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 40000) { const f = (1 - d2 / 40000) * 46; const d = Math.sqrt(d2) || 1; x += dx / d * f; y += dy / d * f; }
          s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
    frame();
  })();

  /* ------------------------------------------------------------- services menu */
  let activeCat = S.categories[0].id;
  const selected = new Set();
  function renderMenu() {
    const tabs = $('.tabs');
    tabs.innerHTML = S.categories.map((c) => `<button role="tab" data-cat="${c.id}" class="${c.id === activeCat ? 'is-active' : ''}" aria-selected="${c.id === activeCat}">${L(c)}</button>`).join('');
    const items = S.services.filter((s) => s.cat === activeCat);
    $('.menu').innerHTML = items.map((s, i) => {
      const [name, desc] = L(s);
      return `<article class="menu__item" style="--i:${i}">
        <h3 class="menu__name">${name}${s.star ? `<span class="menu__tag">${t('signature')}</span>` : ''}</h3>
        <p class="menu__desc">${desc} · ${fmtDur(s.dur)}</p>
        <div class="menu__meta"><span class="menu__price">${s.price ? `<small>${t('from')}</small>` : ''}${fmtPrice(s.price)}</span>
        <button type="button" class="menu__add ${selected.has(s.id) ? 'is-added' : ''}" data-id="${s.id}">${selected.has(s.id) ? '✓ ' + t('book.added') : '+ ' + t('book.add')}</button></div>
      </article>`;
    }).join('');
  }
  $('.tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; activeCat = b.dataset.cat; renderMenu(); });
  $('.menu').addEventListener('click', (e) => {
    const b = e.target.closest('.menu__add'); if (!b) return;
    toggleService(b.dataset.id, true);
    renderMenu();
    if (!finePointer) goToBooking();
  });

  /* ------------------------------------------------------------- finder (nuancier) */
  const BASES = ['#17110f', '#3b261a', '#6a4630', '#9a7451'];
  const GOALS = ['#a97d55', '#c48c4f', '#dcc39b', '#f1e8d8'];
  const BASE_LVL = [2, 4, 5, 6], GOAL_LVL = [7, 7, 8, 10], STOPS = ['42%', '36%', '24%', '8%'];
  const GOAL_SVC = ['balayage', 'balayage', 'meches', 'blond'];
  let fBase = 1, fGoal = 2;
  const mix = (a, b, p) => {
    const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const A = h(a), B = h(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * p).toString(16).padStart(2, '0')).join('');
  };
  function renderFinder() {
    const sw = (group, arr, labels, act) => arr.map((c, i) => `<button type="button" class="swatch ${i === act ? 'is-active' : ''}" data-g="${group}" data-i="${i}"><i style="--c:${c}"></i>${labels[i]}</button>`).join('');
    $('[data-group="base"]').innerHTML = sw('base', BASES, t('f.base'), fBase);
    $('[data-group="goal"]').innerHTML = sw('goal', GOALS, t('f.goal'), fGoal);
    const diff = GOAL_LVL[fGoal] - BASE_LVL[fBase];
    const sessions = diff <= 3 ? 1 : diff <= 5 ? 2 : 3;
    const base = svc(GOAL_SVC[fGoal]).price;
    const budget = Math.round((base + (sessions - 1) * base * .7) / 50) * 50;
    const dur = Math.min(300, 150 + Math.max(0, diff - 2) * 25);
    const hair = $('.strand__hair');
    hair.style.setProperty('--c1', BASES[fBase]);
    hair.style.setProperty('--c2', mix(BASES[fBase], GOALS[fGoal], .65));
    hair.style.setProperty('--c3', GOALS[fGoal]);
    hair.style.setProperty('--stop', STOPS[fGoal]);
    const card = $('.finder__card');
    card.classList.remove('fade-swap'); void card.offsetWidth; card.classList.add('fade-swap');
    $('.finder__tech').textContent = t('f.tech')[fGoal];
    $('.finder__name').textContent = `${t('f.base')[fBase]} → ${t('f.goal')[fGoal]}`;
    $('.f-sessions').textContent = sessions === 1 ? t('f.sess1') : t('f.sessN').replace('{n}', sessions);
    $('.f-duration').textContent = '≈ ' + fmtDur(dur);
    $('.f-budget').textContent = `${t('from')} ${fmtPrice(budget)}`;
    $('.finder__note').textContent = sessions === 1 ? t('f.noteEasy') : t('f.noteHard');
  }
  $('.finder').addEventListener('click', (e) => {
    const b = e.target.closest('.swatch');
    if (b) { if (b.dataset.g === 'base') fBase = +b.dataset.i; else fGoal = +b.dataset.i; renderFinder(); }
  });
  $('.js-book-look').addEventListener('click', () => {
    toggleService(GOAL_SVC[fGoal], true);
    const note = $('.wizard [name="message"]');
    note.value = `${t('finder.kicker').replace(/^\d+ — /, '')} : ${t('f.base')[fBase]} → ${t('f.goal')[fGoal]}`;
    goToBooking();
  });

  /* ------------------------------------------------------------- gallery + lightbox */
  const figs = $$('.masonry figure');
  $('.filters').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('.filters button').forEach((x) => x.classList.toggle('is-active', x === b));
    figs.forEach((f) => {
      const show = b.dataset.filter === 'all' || f.dataset.cat === b.dataset.filter;
      f.classList.toggle('is-hidden', !show);
      if (show) f.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  });
  const lb = $('.lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let lbIdx = 0;
  const visibleFigs = () => figs.filter((f) => !f.classList.contains('is-hidden'));
  const openLb = (i) => {
    const list = visibleFigs(); lbIdx = (i + list.length) % list.length;
    const f = list[lbIdx]; lbImg.src = $('img', f).src; lbImg.alt = $('img', f).alt; lbCap.textContent = $('figcaption', f).textContent;
    lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); document.body.classList.add('no-scroll');
  };
  const closeLb = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); document.body.classList.remove('no-scroll'); };
  figs.forEach((f) => {
    f.tabIndex = 0; f.setAttribute('role', 'button');
    f.addEventListener('click', () => openLb(visibleFigs().indexOf(f)));
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(visibleFigs().indexOf(f)); } });
  });
  $('.lightbox__close').addEventListener('click', closeLb);
  $('.lightbox__prev').addEventListener('click', () => openLb(lbIdx - 1));
  $('.lightbox__next').addEventListener('click', () => openLb(lbIdx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', (e) => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowRight') openLb(lbIdx + 1);
    if (e.key === 'ArrowLeft') openLb(lbIdx - 1);
  });

  /* ------------------------------------------------------------- opening status */
  function openState(d = new Date()) {
    if (S.closedDays.includes(d.getDay())) return 'closed';
    const h = d.getHours() + d.getMinutes() / 60;
    return h >= S.open && h < S.close ? 'now' : h < S.open ? 'soon' : 'closed';
  }
  function updateOpen() {
    const st = openState();
    $('.live-dot').classList.toggle('is-closed', st !== 'now');
    $('.js-open-status').textContent = st === 'now' ? t('open.now') : t('hero.eyebrow');
    const pill = $('.js-open-pill');
    pill.textContent = t('open.' + st);
    pill.classList.toggle('is-closed', st !== 'now');
  }
  setInterval(updateOpen, 60000);

  /* ------------------------------------------------------------- booking wizard */
  const C = window.EC_CONFIG || {};
  const wizard = $('.wizard'), form = $('.wizard__form');
  const state = { step: 1, date: null, time: null, sending: false };
  const errBox = $('.wizard__error');
  const shake = () => wizard.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function toggleService(id, forceOn) {
    if (forceOn) selected.add(id); else if (selected.has(id)) selected.delete(id); else selected.add(id);
    renderPick(); renderSlots(); renderSummary();
  }
  function goToBooking() {
    if (state.step > 4) restart();
    showStep(1);
    $('#reservation').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  const totals = () => [...selected].reduce((a, id) => { const s = svc(id); a.dur += s.dur; a.price += s.price; return a; }, { dur: 0, price: 0 });

  function renderPick() {
    $('.pick').innerHTML = S.categories.map((c) => `<div class="pick__cat"><p>${L(c)}</p><div class="pick__list">${
      S.services.filter((s) => s.cat === c.id).map((s) => `<button type="button" class="chip ${selected.has(s.id) ? 'is-on' : ''}" data-id="${s.id}" aria-pressed="${selected.has(s.id)}">${L(s)[0]} <small>${fmtPrice(s.price)}</small></button>`).join('')
    }</div></div>`).join('');
  }
  $('.pick').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) { toggleService(c.dataset.id); errBox.textContent = ''; renderMenu(); } });

  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function renderDays() {
    const now = new Date(), out = [];
    for (let i = 0; i < S.bookingDaysAhead; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const closed = S.closedDays.includes(d.getDay()) || (i === 0 && now.getHours() >= S.close - 1);
      const label = i === 0 ? t('today') : i === 1 ? t('tomorrow') : d.toLocaleDateString(locale(), { weekday: 'short' });
      const k = dayKey(d);
      out.push(`<button type="button" class="day ${state.date === k ? 'is-on' : ''}" data-d="${k}" ${closed ? 'disabled' : ''}><small>${label}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString(locale(), { month: 'short' })}</small></button>`);
    }
    $('.days').innerHTML = out.join('');
  }
  function renderSlots() {
    const box = $('.slots');
    if (!state.date) { box.innerHTML = `<p class="slots__empty">${t('wiz.pickDay')}</p>`; return; }
    const [y, m, d] = state.date.split('-').map(Number);
    const dur = Math.max(30, Math.min(totals().dur, 180));
    const now = new Date(), list = [];
    for (let min = S.open * 60; min + Math.min(dur, 60) <= S.close * 60; min += S.slotStep) {
      const dt = new Date(y, m - 1, d, Math.floor(min / 60), min % 60);
      if (dt - now < 60 * 60000) continue;
      list.push(`${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`);
    }
    if (state.time && !list.includes(state.time)) state.time = null;
    box.innerHTML = list.length
      ? list.map((h) => `<button type="button" class="slot ${state.time === h ? 'is-on' : ''}" data-t="${h}">${h}</button>`).join('')
      : `<p class="slots__empty">${t('noSlots')}</p>`;
  }
  $('.days').addEventListener('click', (e) => { const b = e.target.closest('.day'); if (!b) return; state.date = b.dataset.d; renderDays(); renderSlots(); renderSummary(); errBox.textContent = ''; });
  $('.slots').addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (!b) return; state.time = b.dataset.t; renderSlots(); renderSummary(); errBox.textContent = ''; });

  const dateLabel = () => {
    if (!state.date) return '';
    const [y, m, d] = state.date.split('-').map(Number);
    const s = new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    return s.charAt(0).toUpperCase() + s.slice(1) + (state.time ? ` · ${state.time}` : '');
  };
  function renderSummary() {
    const list = $('.summary__list');
    list.innerHTML = selected.size
      ? [...selected].map((id) => { const s = svc(id); return `<li><span>${L(s)[0]}</span><span>${fmtPrice(s.price)}</span></li>`; }).join('')
      : `<li class="summary__empty">${t('sum.empty')}</li>`;
    $('.summary__when').textContent = dateLabel();
    const tt = totals();
    $('.s-duration').textContent = tt.dur ? fmtDur(tt.dur) : '—';
    $('.s-price').textContent = selected.size ? fmtPrice(tt.price) : '—';
  }

  /* --- téléphone : obligatoire, formaté et vérifié en direct --- */
  const normPhone = (v) => v.replace(/[^\d+]/g, '');
  const validPhone = (v) => /^(\+212|00212|0)[5-7]\d{8}$/.test(normPhone(v)) || /^\+\d{8,15}$/.test(normPhone(v));
  const prettyPhone = (v) => {
    const n = normPhone(v);
    if (/^0\d*$/.test(n) && n.length <= 10) return n.replace(/^(\d{2})(\d{0,2})(\d{0,2})(\d{0,2})(\d{0,2}).*/, (_, a, b, c, d, e) => [a, b, c, d, e].filter(Boolean).join(' '));
    return v;
  };
  const phoneInput = form.elements.telephone, nameInput = form.elements.nom;
  phoneInput.addEventListener('input', () => {
    phoneInput.value = prettyPhone(phoneInput.value);
    const ok = validPhone(phoneInput.value);
    phoneInput.closest('.field').classList.toggle('is-valid', ok);
    if (ok) phoneInput.closest('.field').classList.remove('is-error');
  });
  // dès que la cliente corrige un champ, on retire le rouge et le message d'erreur
  form.addEventListener('input', () => {
    if (state.step !== 3) return;
    const fp = phoneInput.closest('.field'), fn = nameInput.closest('.field');
    if (fp.classList.contains('is-error') && validPhone(phoneInput.value)) fp.classList.remove('is-error');
    if (fn.classList.contains('is-error') && nameInput.value.trim()) fn.classList.remove('is-error');
    if (!$('.step[data-step="3"] .is-error', form)) errBox.textContent = '';
  });

  function validate(step) {
    if (step === 1 && !selected.size) return t('err.service');
    if (step === 2 && (!state.date || !state.time)) return t('err.slot');
    if (step === 3) {
      const okP = validPhone(phoneInput.value), okN = !!nameInput.value.trim();
      phoneInput.closest('.field').classList.toggle('is-error', !okP);
      nameInput.closest('.field').classList.toggle('is-error', !okN);
      if (!okP) { phoneInput.focus(); return t('err.phone'); }
      if (!okN) { nameInput.focus(); return t('err.name'); }
    }
    return '';
  }
  function showStep(n) {
    state.step = n;
    $$('.step', form).forEach((s) => s.classList.toggle('is-active', +s.dataset.step === n));
    $$('.wizard__steps li').forEach((li, i) => { li.classList.toggle('is-active', i + 1 === n); li.classList.toggle('is-done', i + 1 < n); });
    wizard.classList.toggle('is-done', n >= 5);
    if (n === 2) renderSlots();
    if (n === 4) renderRecap();
    if (n === 3 && finePointer) setTimeout(() => phoneInput.focus({ preventScroll: true }), 350);
    updateNavButtons();
    errBox.textContent = '';
  }
  function updateNavButtons() {
    const prev = $('.js-prev'), next = $('.js-next');
    prev.hidden = state.step === 1;
    if (!state.sending) next.textContent = t(['wiz.n1', 'wiz.n2', 'wiz.n3', 'wiz.send'][Math.min(state.step, 4) - 1]);
  }
  function renderRecap() {
    const f = form.elements;
    const edit = (step) => `<button type="button" class="recap__edit" data-goto="${step}">✎</button>`;
    $('.recap').innerHTML = `
      <div class="recap__block recap__block--phone"><small>${t('recap.phone')}</small><p dir="ltr">${esc(prettyPhone(f.telephone.value.trim()))}</p>${edit(3)}</div>
      <div class="recap__block"><small>${t('recap.services')}</small><p>${[...selected].map((id) => esc(L(svc(id))[0])).join(' · ')}</p>${edit(1)}</div>
      <div class="recap__block"><small>${t('recap.when')}</small><p>${dateLabel()} — ${fmtDur(totals().dur)}</p>${edit(2)}</div>
      <div class="recap__block"><small>${t('recap.who')}</small><p>${esc(f.nom.value.trim())}</p>${f.message.value.trim() ? `<p class="recap__msg">${esc(f.message.value.trim())}</p>` : ''}${edit(3)}</div>
      <p class="recap__note">${t('recap.note')}</p>`;
  }
  $('.recap').addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b) showStep(+b.dataset.goto); });

  $('.js-prev').addEventListener('click', () => showStep(Math.max(1, Math.min(4, state.step - 1))));
  $('.js-next').addEventListener('click', async () => {
    if (state.sending) return;
    const err = validate(state.step);
    if (err) { errBox.textContent = err; shake(); return; }
    if (state.step < 4) { showStep(state.step + 1); if (innerWidth < 1080) form.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    await submitBooking();
  });
  // Entrée dans un champ = étape suivante
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('.js-next').click(); } });

  function waMessage(ref) {
    const f = form.elements;
    return [
      t('wa.hello'), '',
      ...[...selected].map((id) => `• ${L(svc(id))[0]}`), '',
      `📅 ${t('wa.date')} : ${dateLabel()}`,
      `👤 ${t('wa.name')} : ${f.nom.value.trim()}`,
      `📞 ${t('wa.phone')} : ${prettyPhone(f.telephone.value.trim())}`,
      f.premiere_visite.checked ? `✨ ${t('wa.first')}` : '',
      f.message.value.trim() ? `📝 ${t('wa.note')} : ${f.message.value.trim()}` : '',
      ref ? `\n${t('done.ref')} : ${ref}` : ''
    ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
  }
  const waLink = (ref) => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(waMessage(ref))}`;

  async function submitBooking() {
    const btn = $('.js-next'), f = form.elements, tt = totals();
    state.sending = true; btn.disabled = true; btn.textContent = t('wiz.sending');
    const payload = {
      services: [...selected].map((id) => svc(id).fr[0]), serviceIds: [...selected],
      date: state.date, heure: state.time, duree: tt.dur, prix: tt.price,
      nom: f.nom.value.trim(), telephone: normPhone(f.telephone.value), message: f.message.value.trim(),
      premiere_visite: f.premiere_visite.checked, langue: lang
    };
    let res = null;
    if (f['bot-field'].value) res = { ok: true, ref: 'EC-00000' }; // robot : on ne transmet rien
    else {
      try {
        const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 12000);
        const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/ec_create_reservation`, {
          method: 'POST', signal: ctrl.signal,
          headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p: payload })
        });
        clearTimeout(tm);
        res = await r.json();
      } catch (_) { res = null; }
    }
    state.sending = false; btn.disabled = false; updateNavButtons();

    if (res && res.ok) {
      $('.done__ref').textContent = `${t('done.ref')} · ${res.ref}`;
      $('.done__text').innerHTML = esc(t('done.text')).replace('{phone}', `<b dir="ltr">${esc(prettyPhone(f.telephone.value))}</b>`);
      $('.js-wa-confirm').href = waLink(res.ref);
      showStep(5); confetti();
    } else if (res && (res.error === 'phone' || res.error === 'name')) {
      showStep(3); errBox.textContent = t('err.' + res.error); shake();
    } else if (res && (res.error === 'date' || res.error === 'time')) {
      showStep(2); errBox.textContent = t('err.slot'); shake();
    } else if (res && res.error === 'rate') {
      errBox.textContent = t('err.rate'); shake();
    } else {
      $('.js-wa-fallback').href = waLink('');
      showStep(6);
    }
  }
  $('.js-retry').addEventListener('click', () => { showStep(4); submitBooking(); });

  function restart() {
    selected.clear(); state.date = state.time = null; form.reset();
    $$('.field', form).forEach((x) => x.classList.remove('is-valid', 'is-error'));
    renderPick(); renderDays(); renderSlots(); renderSummary(); renderMenu(); showStep(1);
  }
  $('.js-restart').addEventListener('click', restart);

  /* confettis dorés à la confirmation */
  function confetti() {
    if (reduced) return;
    const box = $('.wizard'), r = box.getBoundingClientRect();
    const cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:60`;
    cv.width = r.width; cv.height = r.height; document.body.appendChild(cv);
    const c = cv.getContext('2d'), cols = ['#ecd5a3', '#c9a26a', '#d8879d', '#faf6f1'];
    const ps = Array.from({ length: 110 }, () => ({ x: r.width / 2, y: r.height * .3, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.random() * 4 | 0] }));
    let f = 0;
    (function tick() {
      c.clearRect(0, 0, cv.width, cv.height);
      ps.forEach((p) => { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); });
      if (++f < 160) requestAnimationFrame(tick); else cv.remove();
    })();
  }

  /* ------------------------------------------------------------- application installable */
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone()) root.classList.add('is-standalone');
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const sheet = $('#install-sheet');
  let deferredPrompt = null, sheetFrom = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
  addEventListener('appinstalled', () => { deferredPrompt = null; root.classList.add('is-standalone'); closeSheet(); });
  function openSheet() {
    sheetFrom = document.activeElement;
    sheet.classList.toggle('is-ios', isIOS);
    sheet.hidden = false; document.body.style.overflow = 'hidden';
    $('.sheet__ok', sheet).focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true; document.body.style.overflow = '';
    if (sheetFrom && sheetFrom.focus) sheetFrom.focus({ preventScroll: true });
  }
  $$('.js-install').forEach((b) => b.addEventListener('click', async () => {
    if (drawer.classList.contains('is-open')) toggleDrawer(false);
    if (deferredPrompt) {                       // Android / Chrome / Edge : vraie fenêtre d'installation
      const p = deferredPrompt; deferredPrompt = null;
      try { p.prompt(); await p.userChoice; } catch (_) { openSheet(); }
      return;
    }
    openSheet();                                // iPhone / autres : mode d'emploi en 2-3 gestes
  }));
  $$('[data-close]', sheet).forEach((el) => el.addEventListener('click', closeSheet));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  /* ------------------------------------------------------------- init */
  $('.js-year').textContent = new Date().getFullYear();
  applyLang(lang);
  onScroll();
})();
