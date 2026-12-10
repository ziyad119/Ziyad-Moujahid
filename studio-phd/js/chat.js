/* Studio PHD — le robot 🤖 : discute de tout (IA sur le serveur), applique les remarques sur la vidéo et les enregistre. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const FB_KEY = 'phd-feedback';
  const $ = s => document.querySelector(s);

  const JOKES = [
    'Pourquoi les vidéos ne se disputent jamais ? Parce qu\'elles savent faire des coupes nettes ✂️',
    'Un monteur entre dans un bar… puis dans un autre bar… puis dans un fondu enchaîné.',
    'Quel est le comble pour un robot ? Avoir un bug d\'humour. Heureusement, pas moi 😄',
    'Pourquoi le pixel est-il timide ? Parce qu\'il se sent tout petit dans la 4K.',
  ];

  // calculatrice sûre (pas d'eval) : + - * / et parenthèses
  function calc(src) {
    const s = src.replace(/\s+/g, ''); let i = 0;
    const num = () => { const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
    const atom = () => { if (s[i] === '(') { i++; const v = expr(); if (s[i++] !== ')') throw 0; return v; } if (s[i] === '-') { i++; return -atom(); } return num(); };
    const term = () => { let v = atom(); while (s[i] === '*' || s[i] === '/') { const o = s[i++]; const w = atom(); v = o === '*' ? v * w : v / w; } return v; };
    const expr = () => { let v = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const w = term(); v = o === '+' ? v + w : v - w; } return v; };
    const v = expr(); if (i !== s.length) throw 0; return v;
  }

  function isRemark(t) {
    return /\b(remarque|suggestion|avis|conseil|probl[eè]me|bug|erreur|marche pas|fonctionne pas|j'aime|je n'aime|j'aime pas|nul|g[eé]nial|super|trop |pas assez|am[eé]liore|ajoute|change|enl[eè]ve|retire|corrige)/i.test(t);
  }

  function localBot(text) {
    const t = text.toLowerCase().trim();
    if (/^(salut|bonjour|bonsoir|coucou|hello|hey|slt|cc)\b/.test(t)) return 'Salut ! 👋 Je suis le Robot PHD. Je peux monter ta vidéo, changer son style, et je note toutes tes remarques. Qu\'est-ce que tu veux faire ?';
    if (/qui es[- ]tu|t'es qui|tu es qui/.test(t)) return 'Je suis le robot du Studio PHD 🤖. Je pilote l\'essaim de 100 000 micro-agents qui analysent tes vidéos, et j\'applique tes remarques sur le montage.';
    if (/blague|rigol|dr[oô]le/.test(t)) return JOKES[(Math.random() * JOKES.length) | 0];
    if (/quelle heure|l'heure/.test(t)) return `Il est ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} ⏰`;
    if (/quel jour|la date|on est quel/.test(t)) return `Nous sommes le ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} 📅`;
    if (/^[\d\s+\-*/().,]+$/.test(t) && /\d/.test(t) && /[+\-*/]/.test(t)) {
      try { const v = calc(t.replace(/,/g, '.')); if (isFinite(v)) return `${text.trim()} = ${+v.toFixed(10)}`; } catch (e) {}
    }
    if (/merci/.test(t)) return 'Avec plaisir ! 😊';
    if (/comment|aide|help|marche|utilise/.test(t)) return '1) Importe tes vidéos/photos (ou prends-en dans la Galerie)\n2) Clique sur ✨ Auto-montage PHD\n3) Dis-moi tes remarques : « plus lumineux », « format TikTok », « titre : Mes vacances », « noir et blanc », « plus rapide »…\n4) Clique sur ⤓ Exporter.';
    if (/[çc]a va|comment vas/.test(t)) return 'Je vais très bien, mes 100 000 agents aussi ! Et toi ? 😄';
    return 'Je suis en mode hors-ligne pour l\'instant : la discussion libre sur tous les sujets marche quand le site est en ligne sur Cloudflare (l\'IA y est incluse). En attendant, je peux modifier ta vidéo : dis par exemple « plus lumineux », « format TikTok », « titre : Mon été » ou « lance le montage ».';
  }

  const Chat = {
    history: [],
    online: null,
    init() {
      $('#botFab').onclick = () => this.toggle(true);
      $('#chatClose').onclick = () => this.toggle(false);
      $('#chatForm').onsubmit = e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (v) { $('#chatIn').value = ''; this.send(v); } };
      ['Lance le montage', 'Plus lumineux', 'Format TikTok', 'Style cinéma', 'Raconte une blague'].forEach(q => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.onclick = () => this.send(q); $('#quick').appendChild(b);
      });
      this.say('Salut ! 👋 Je suis le Robot PHD. Parle-moi de n\'importe quoi, ou dis-moi une remarque sur ta vidéo : je l\'applique tout de suite et je la note.');
    },
    toggle(open) { $('#chat').hidden = !open; if (open) $('#chatIn').focus(); },
    add(role, text) {
      const d = document.createElement('div'); d.className = 'msg ' + role; d.textContent = text; // toujours du texte, jamais du HTML
      $('#msgs').appendChild(d); $('#msgs').scrollTop = 1e9; return d;
    },
    say(text) { this.add('bot', text); this.history.push({ role: 'assistant', content: text }); },
    notify(text) { this.say(text); },

    async send(text) {
      text = String(text).slice(0, 1000);
      this.add('user', text); this.history.push({ role: 'user', content: text });
      const done = Studio.App ? Studio.App.interpret(text) : [];
      const remark = isRemark(text);
      if (remark) this.saveFeedback(text, done);
      if (done.length) {
        this.say('✅ ' + done.join('\n✅ ') + (remark ? '\n📝 Remarque notée, merci !' : ''));
        return;
      }
      const typing = this.add('bot typing', '…');
      let reply;
      try { reply = await this.askAI(); this.setMode(true); }
      catch (e) { reply = localBot(text); this.setMode(false); }
      typing.remove();
      if (remark) reply += '\n\n📝 Ta remarque est enregistrée.';
      this.say(reply);
    },
    setMode(on) { this.online = on; $('#botMode').textContent = on ? '· IA en ligne' : '· mode hors-ligne'; },
    async askAI() {
      if (location.protocol === 'file:') throw new Error('offline');
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 25000);
      try {
        const r = await fetch('api/chat', {
          method: 'POST', headers: { 'content-type': 'application/json' }, signal: ctl.signal,
          body: JSON.stringify({ messages: this.history.slice(-12), context: Studio.App ? Studio.App.summary() : '' }),
        });
        if (!r.ok) throw new Error('http ' + r.status);
        const j = await r.json(); if (!j.reply) throw new Error('vide');
        return String(j.reply).slice(0, 4000);
      } finally { clearTimeout(tm); }
    },

    feedback() { try { return JSON.parse(localStorage.getItem(FB_KEY) || '[]'); } catch (e) { return []; } },
    saveFeedback(text, applied) {
      const list = this.feedback(); const item = { text, applied: applied || [], date: new Date().toISOString() };
      list.unshift(item); localStorage.setItem(FB_KEY, JSON.stringify(list.slice(0, 200)));
      if (location.protocol !== 'file:') fetch('api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, applied: item.applied }) }).catch(() => {});
      Studio.App && Studio.App.renderFeedback();
    },
  };
  Studio.Chat = Chat;
})();
