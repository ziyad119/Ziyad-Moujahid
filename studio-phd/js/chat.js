/* Studio PHD — le robot 🤖 : discute de tout, dans toutes les langues, par écrit ou à la voix.
   Messages vocaux, conversation vocale en direct, réponses lues à voix haute, et il modifie le montage. */
window.Studio = window.Studio || {};
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const t = k => Studio.t(k);
  const pref = (k, d) => (Studio.Prefs ? Studio.Prefs.get(k, d) : d);
  const FB_KEY = 'phd-feedback', HIST_KEY = 'phd-chat';
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const LOCALES = { fr: 'fr-FR', en: 'en-US', es: 'es-ES', ar: 'ar-MA', de: 'de-DE', it: 'it-IT', pt: 'pt-PT', tr: 'tr-TR', nl: 'nl-NL', ru: 'ru-RU', zh: 'zh-CN', ja: 'ja-JP', hi: 'hi-IN' };

  /* ---------- langue d'un texte ---------- */
  function detectLang(s) {
    if (/[؀-ۿ]/.test(s)) return 'ar';
    const w = ' ' + s.toLowerCase().replace(/[^\p{L}\s']/gu, ' ') + ' ';
    const score = (list) => list.reduce((n, x) => n + (w.includes(' ' + x + ' ') ? 1 : 0), 0);
    const sc = { fr: score(['le', 'la', 'les', 'est', 'je', 'tu', 'et', 'un', 'une', 'des', 'pour', 'avec', 'mon', 'ma', 'mets', 'plus', 'pas', 'salut', 'bonjour', 'vidéo', 'merci']),
      en: score(['the', 'is', 'and', 'you', 'my', 'make', 'it', 'please', 'more', 'add', 'hello', 'hi', 'what', 'how', 'video', 'thanks', 'can']),
      es: score(['el', 'los', 'las', 'es', 'y', 'yo', 'tú', 'mi', 'más', 'pon', 'hola', 'gracias', 'qué', 'cómo', 'por', 'para', 'con', 'vídeo', 'quiero']) };
    const best = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
    return best[1] > 0 ? best[0] : Studio.I18n.lang;
  }

  /* ---------- petite calculatrice sûre (pas d'eval) ---------- */
  function calc(src) {
    const s = src.replace(/\s+/g, '').replace(/,/g, '.').replace(/x/gi, '*'); let i = 0;
    const num = () => { const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
    const atom = () => { if (s[i] === '(') { i++; const v = expr(); if (s[i++] !== ')') throw 0; return v; } if (s[i] === '-') { i++; return -atom(); } return num(); };
    const pow = () => { let v = atom(); while (s[i] === '^') { i++; v = Math.pow(v, atom()); } return v; };
    const term = () => { let v = pow(); while (s[i] === '*' || s[i] === '/' || s[i] === '%') { const o = s[i++]; const w = pow(); v = o === '*' ? v * w : o === '/' ? v / w : v % w; } return v; };
    const expr = () => { let v = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const w = term(); v = o === '+' ? v + w : v - w; } return v; };
    const v = expr(); if (i !== s.length) throw 0; return v;
  }

  /* ---------- réponses hors-ligne, en 4 langues ---------- */
  const LOCAL = {
    fr: { hi: 'Salut ! 👋 Comment je peux t\'aider ? Je peux monter ta vidéo, changer les couleurs, les textes, la musique… dis-moi tout.', who: 'Je suis le Robot PHD 🤖 : je pilote l\'essaim d\'agents qui analyse tes vidéos et je modifie ton montage quand tu me le demandes.',
      thanks: 'Avec plaisir ! 😊', how: 'Ça va très bien, merci ! Et toi ?', help: '1) Ajoute tes vidéos (ou prends-en dans la Galerie)\n2) Clique sur « Lancer l\'auto-montage »\n3) Dis-moi tes remarques : « plus lumineux », « format TikTok », « titre : Mes vacances », « transition zoom », « plus rapide »…\n4) Clique sur Exporter.',
      offline: 'Je suis en mode local pour l\'instant, donc je ne peux pas discuter de tous les sujets. Mais je peux modifier ta vidéo : essaie « plus lumineux », « noir et blanc », « format TikTok », « titre : Mon été » ou « lance le montage ».',
      done: 'C\'est fait', noted: 'Remarque notée, merci !', jokes: ['Pourquoi les vidéos ne se disputent jamais ? Parce qu\'elles savent faire des coupes nettes ✂️', 'Quel est le comble pour un robot ? Avoir un bug d\'humour. Heureusement, pas moi 😄', 'Pourquoi le pixel est-il timide ? Il se sent tout petit dans la 4K.'],
      time: 'Il est', date: 'Nous sommes le', vfail: 'Je n\'ai pas réussi à comprendre le message vocal. Réessaie en parlant un peu plus fort, ou écris-moi.' },
    en: { hi: 'Hi! 👋 How can I help? I can edit your video, change colours, text, music… just ask.', who: 'I\'m the PHD Robot 🤖: I run the agent swarm that analyses your videos and I change your edit when you ask.',
      thanks: 'You\'re welcome! 😊', how: 'I\'m great, thanks! And you?', help: '1) Add your videos (or pick some in the Gallery)\n2) Click "Run auto-edit"\n3) Tell me what to change: "brighter", "TikTok format", "title: My holiday", "zoom transition", "faster"…\n4) Click Export.',
      offline: 'I\'m in local mode right now, so I can\'t chat about every topic. But I can edit your video: try "brighter", "black and white", "TikTok format", "title: My summer" or "start the edit".',
      done: 'Done', noted: 'Feedback saved, thanks!', jokes: ['Why do videos never argue? They know how to make clean cuts ✂️', 'Why is the pixel shy? It feels tiny in 4K.'], time: 'It\'s', date: 'Today is', vfail: 'I couldn\'t understand the voice message. Try again a bit louder, or type it.' },
    es: { hi: '¡Hola! 👋 ¿En qué te ayudo? Puedo editar tu vídeo, cambiar colores, textos, música… pídeme lo que quieras.', who: 'Soy el Robot PHD 🤖: dirijo el enjambre de agentes que analiza tus vídeos y cambio tu edición cuando me lo pides.',
      thanks: '¡De nada! 😊', how: '¡Muy bien, gracias! ¿Y tú?', help: '1) Añade tus vídeos (o elige en la Galería)\n2) Pulsa «Lanzar auto-edición»\n3) Dime qué cambiar: «más brillo», «formato TikTok», «título: Mis vacaciones», «transición zoom», «más rápido»…\n4) Pulsa Exportar.',
      offline: 'Ahora estoy en modo local, así que no puedo hablar de todos los temas. Pero puedo editar tu vídeo: prueba «más brillo», «blanco y negro», «formato TikTok» o «título: Mi verano».',
      done: 'Hecho', noted: '¡Comentario guardado, gracias!', jokes: ['¿Por qué los vídeos nunca discuten? Porque saben hacer cortes limpios ✂️'], time: 'Son las', date: 'Hoy es', vfail: 'No entendí el mensaje de voz. Inténtalo un poco más alto o escríbeme.' },
    ar: { hi: 'مرحبًا! 👋 كيف أساعدك؟ أستطيع تركيب فيديوك وتغيير الألوان والنصوص والموسيقى… اطلب ما تريد.', who: 'أنا روبوت PHD 🤖: أدير سرب الوكلاء الذي يحلل فيديوهاتك وأعدّل المونتاج عندما تطلب.',
      thanks: 'العفو! 😊', how: 'أنا بخير، شكرًا! وأنت؟', help: '1) أضف فيديوهاتك (أو اختر من المعرض)\n2) اضغط «ابدأ المونتاج التلقائي»\n3) قل لي ما تريد: «أكثر إضاءة»، «صيغة تيك توك»، «العنوان: عطلتي»، «انتقال تكبير»، «أسرع»…\n4) اضغط تصدير.',
      offline: 'أنا في الوضع المحلي الآن، فلا أستطيع الحديث في كل المواضيع. لكن أستطيع تعديل فيديوك: جرّب «أكثر إضاءة»، «أبيض وأسود»، «صيغة تيك توك» أو «العنوان: صيفي».',
      done: 'تم', noted: 'تم حفظ ملاحظتك، شكرًا!', jokes: ['لماذا لا تتشاجر الفيديوهات أبدًا؟ لأنها تعرف كيف تقطع بنظافة ✂️'], time: 'الساعة الآن', date: 'اليوم هو', vfail: 'لم أفهم الرسالة الصوتية. أعد المحاولة بصوت أعلى قليلًا أو اكتب لي.' },
  };
  function localBot(text, lang) {
    const L = LOCAL[lang] || LOCAL.fr, s = text.toLowerCase().trim();
    if (/^(salut|bonjour|bonsoir|coucou|hello|hey|hi|hola|buenas|slm|salam|مرحبا|السلام|سلام|أهلا|اهلا)/.test(s)) return L.hi;
    if (/qui es[- ]tu|who are you|quién eres|من أنت|شكون نتا/.test(s)) return L.who;
    if (/blague|joke|chiste|نكتة|نكته/.test(s)) return L.jokes[(Math.random() * L.jokes.length) | 0];
    if (/heure|time|hora|الساعة|ساعة/.test(s) && s.length < 40) return `${L.time} ${new Date().toLocaleTimeString(LOCALES[lang] || 'fr-FR', { hour: '2-digit', minute: '2-digit' })} ⏰`;
    if (/quel jour|la date|what day|today|qué día|fecha|اليوم|التاريخ/.test(s) && s.length < 40) return `${L.date} ${new Date().toLocaleDateString(LOCALES[lang] || 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} 📅`;
    if (/^[\d\s+\-*/().,x^%]+$/i.test(s) && /\d/.test(s) && /[+\-*/x^%]/i.test(s)) { try { const v = calc(s); if (isFinite(v)) return `${text.trim()} = ${+v.toFixed(10)}`; } catch (e) {} }
    if (/merci|thank|gracias|شكرا|شكرًا/.test(s)) return L.thanks;
    if (/[çc]a va|how are you|qué tal|cómo estás|كيف حالك|لاباس/.test(s)) return L.how;
    if (/aide|help|ayuda|comment (ça )?marche|how does|cómo funciona|مساعدة|كيف/.test(s)) return L.help;
    return L.offline;
  }

  function isRemark(s) {
    return /\b(remarque|suggestion|avis|conseil|probl[eè]me|bug|erreur|marche pas|j'aime|je n'aime|nul|g[eé]nial|trop |pas assez|am[eé]liore|feedback|issue|i (don't )?like|too |not enough|comentario|problema|me gusta|demasiado)|ملاحظة|مشكلة|اقتراح|عجبني|ما عجبنيش|بزاف/i.test(s);
  }

  /* ---------- synthèse vocale ---------- */
  const TTS = {
    voices() { return window.speechSynthesis ? speechSynthesis.getVoices() : []; },
    speak(text, lang, onEnd) {
      if (!window.speechSynthesis) { onEnd && onEnd(); return; }
      speechSynthesis.cancel();
      const clean = text.replace(/[*_#`>]/g, '').replace(/\p{Extended_Pictographic}/gu, '').slice(0, 1200);
      const u = new SpeechSynthesisUtterance(clean);
      const loc = LOCALES[lang] || LOCALES.fr; u.lang = loc;
      const wanted = pref('voiceName', '');
      const vs = this.voices();
      u.voice = (wanted && vs.find(v => v.name === wanted && v.lang.startsWith(lang))) || vs.find(v => v.lang === loc && /natural|neural|premium|enhanced|google/i.test(v.name)) || vs.find(v => v.lang === loc) || vs.find(v => v.lang.startsWith(lang)) || null;
      u.rate = +pref('voiceRate', 1); u.pitch = 1;
      u.onend = u.onerror = () => onEnd && onEnd();
      speechSynthesis.speak(u);
    },
    stop() { window.speechSynthesis && speechSynthesis.cancel(); },
  };

  /* ---------- enregistrement audio ---------- */
  function pickAudioMime() {
    return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  }
  async function transcribe(blob, lang) {
    if (location.protocol === 'file:') throw new Error('offline');
    const r = await fetch('api/transcribe?lang=' + encodeURIComponent(lang || ''), { method: 'POST', headers: { 'Content-Type': blob.type.split(';')[0] }, body: blob });
    if (!r.ok) throw new Error('stt ' + r.status);
    const j = await r.json(); return j.text || '';
  }

  const Chat = {
    history: [], busy: false, mode: null, talk: null,
    init() {
      $('#botFab').onclick = () => this.toggle(true);
      $('#chatClose').onclick = () => this.toggle(false);
      $('#chatForm').onsubmit = e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (v) { $('#chatIn').value = ''; this.send(v); } };
      $('#chatIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && pref('enterSend', true)) { e.preventDefault(); $('#chatForm').requestSubmit(); } });
      this.setupMic(); this.setupTalk();
      this.renderQuick();
      try { const h = JSON.parse(sessionStorage.getItem(HIST_KEY) || '[]'); if (Array.isArray(h) && h.length) { h.forEach(m => this.add(m.role === 'user' ? 'user' : 'bot', m.content)); this.history = h; } } catch (e) {}
      if (!this.history.length) this.add('bot', t('chat.hello'));
      if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => Studio.Prefs && Studio.Prefs.refreshVoices && Studio.Prefs.refreshVoices();
    },
    renderQuick() {
      const q = { fr: ['Lance le montage', 'Plus lumineux', 'Format TikTok', 'Style cinéma', 'Ajoute un titre'], en: ['Start the edit', 'Brighter', 'TikTok format', 'Cinema look', 'Add a title'],
        es: ['Lanza la edición', 'Más brillo', 'Formato TikTok', 'Estilo cine', 'Añade un título'], ar: ['ابدأ المونتاج', 'أكثر إضاءة', 'صيغة تيك توك', 'أسلوب سينمائي', 'أضف عنوانًا'] }[Studio.I18n.lang] || [];
      const box = $('#quick'); box.textContent = '';
      q.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = () => this.send(x); box.appendChild(b); });
    },
    toggle(open) { $('#chat').hidden = !open; $('#botFab').classList.toggle('open', open); if (open) setTimeout(() => $('#chatIn').focus(), 50); else this.stopTalk(); },
    add(role, text, extra) {
      const d = document.createElement('div'); d.className = 'msg ' + role;
      if (extra && extra.audio) { const a = document.createElement('audio'); a.controls = true; a.src = extra.audio; a.className = 'vmsg'; d.appendChild(a); }
      const p = document.createElement('div'); p.className = 'mtext'; p.textContent = text; // texte seulement, jamais de HTML
      if (/[؀-ۿ]/.test(text)) p.dir = 'rtl';
      d.appendChild(p);
      if (extra && extra.meta) { const m = document.createElement('div'); m.className = 'mmeta'; m.textContent = extra.meta; d.appendChild(m); }
      if (role === 'bot' && text && window.speechSynthesis) {
        const sp = document.createElement('button'); sp.className = 'speak'; sp.type = 'button'; sp.title = '🔊'; sp.textContent = '🔊';
        sp.onclick = () => TTS.speak(text, detectLang(text)); d.appendChild(sp);
      }
      $('#msgs').appendChild(d); $('#msgs').scrollTop = 1e9; return d;
    },
    remember(role, content) {
      this.history.push({ role, content }); this.history = this.history.slice(-30);
      try { sessionStorage.setItem(HIST_KEY, JSON.stringify(this.history)); } catch (e) {}
    },
    say(text, opts = {}) {
      this.add('bot', text, opts); this.remember('assistant', text);
      if (opts.speak || pref('autoSpeak', false)) TTS.speak(text, opts.lang || detectLang(text), opts.onSpoken);
      else opts.onSpoken && opts.onSpoken();
    },
    notify(text) { this.say(text); },
    clear() { this.history = []; sessionStorage.removeItem(HIST_KEY); $('#msgs').textContent = ''; this.add('bot', t('chat.hello')); },

    async send(text, opts = {}) {
      text = String(text).slice(0, 2000).trim(); if (!text) return;
      if (!opts.silentUser) this.add('user', text, opts.audio ? { audio: opts.audio } : null);
      this.remember('user', text);
      const lang = detectLang(text), L = LOCAL[lang] || LOCAL.fr;
      const remark = isRemark(text);
      const typing = this.add('bot typing', t('chat.thinking'));
      let reply, done = [], engine = null;
      try {
        const r = await this.askAI();
        typing.remove();
        done = Studio.App.applyActions(r.actions || []);
        reply = r.reply; engine = r.engine;
        this.setMode(r.engine);
      } catch (e) {
        typing.remove(); this.setMode(null);
        done = Studio.App.interpret(text);
        reply = done.length ? `✅ ${L.done} :\n• ${done.join('\n• ')}` : localBot(text, lang);
      }
      if (remark) { this.saveFeedback(text, done); if (!engine) reply += '\n📝 ' + L.noted; }
      const meta = engine && done.length ? '✓ ' + done.join(' · ') : '';
      this.say(reply, { speak: opts.speak, lang, onSpoken: opts.onSpoken, meta });
    },
    setMode(engine) {
      this.mode = engine;
      $('#botMode').textContent = engine === 'claude' ? '· Claude' : engine === 'cloudflare' ? '· IA en ligne' : '· local';
    },
    async askAI() {
      if (location.protocol === 'file:') throw new Error('offline');
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 90000);
      try {
        const r = await fetch('api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: ctl.signal,
          body: JSON.stringify({ messages: this.history.slice(-16), context: Studio.App.context() }) });
        if (!r.ok) throw new Error('http ' + r.status);
        const j = await r.json(); if (!j.reply) throw new Error('vide');
        return j;
      } finally { clearTimeout(tm); }
    },

    /* ---------- message vocal (maintenir le bouton micro) ---------- */
    setupMic() {
      const btn = $('#micBtn');
      if (!navigator.mediaDevices || !window.MediaRecorder) { btn.hidden = true; return; }
      let rec = null, chunks = [], recog = null, said = '', stream = null, startAt = 0;
      const start = async (e) => {
        e.preventDefault(); if (rec) return;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
        catch (err) { Studio.App.toast('🎤 Micro refusé : autorise le micro dans ton navigateur.'); return; }
        const mime = pickAudioMime(); chunks = []; said = '';
        rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        rec.ondataavailable = ev => ev.data.size && chunks.push(ev.data);
        rec.start(); startAt = Date.now(); btn.classList.add('rec'); $('#chatIn').placeholder = t('chat.listening');
        if (SR) { try { recog = new SR(); recog.lang = LOCALES[pref('voiceLang', '') || Studio.I18n.lang] || 'fr-FR'; recog.interimResults = false; recog.continuous = true;
          recog.onresult = ev => { said = [...ev.results].map(r => r[0].transcript).join(' '); }; recog.start(); } catch (err) { recog = null; } }
      };
      const stop = async () => {
        if (!rec) return;
        const r = rec; rec = null; btn.classList.remove('rec'); $('#chatIn').placeholder = t('chat.ph');
        const ended = new Promise(res => (r.onstop = res)); r.stop(); stream.getTracks().forEach(x => x.stop());
        if (recog) { try { recog.stop(); } catch (err) {} }
        await ended; await new Promise(res => setTimeout(res, 250));
        if (Date.now() - startAt < 500) { Studio.App.toast(t('chat.hold')); return; }
        const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' }), url = URL.createObjectURL(blob);
        let text = said.trim();
        const bubble = this.add('user', text || '🎤 …', { audio: url });
        if (!text) { try { text = await transcribe(blob, pref('voiceLang', '') || ''); } catch (err) { text = ''; } }
        if (!text) { bubble.querySelector('.mtext').textContent = '🎤'; this.say((LOCAL[Studio.I18n.lang] || LOCAL.fr).vfail); return; }
        bubble.querySelector('.mtext').textContent = text; if (/[؀-ۿ]/.test(text)) bubble.querySelector('.mtext').dir = 'rtl';
        this.send(text, { silentUser: true, speak: pref('autoSpeak', false) });
      };
      btn.addEventListener('pointerdown', start);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
      btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !rec) start(e); });
      btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
    },

    /* ---------- conversation vocale en direct ---------- */
    setupTalk() {
      $('#talkBtn').onclick = () => (this.talk ? this.stopTalk() : this.startTalk());
      $('#talkStop').onclick = () => this.stopTalk();
    },
    talkState(state, label) {
      const o = $('#talkOrb'); o.dataset.state = state; $('#talkLabel').textContent = label || '';
    },
    async startTalk() {
      if (!navigator.mediaDevices) { Studio.App.toast('Micro indisponible sur cet appareil.'); return; }
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { Studio.App.toast('🎤 Micro refusé : autorise le micro dans ton navigateur.'); return; }
      this.talk = { stream, on: true };
      $('#talkPanel').hidden = false; $('#talkBtn').classList.add('on');
      this.listenLoop();
    },
    stopTalk() {
      if (!this.talk) return;
      this.talk.on = false; TTS.stop();
      try { this.talk.recog && this.talk.recog.abort(); } catch (e) {}
      try { this.talk.rec && this.talk.rec.state !== 'inactive' && this.talk.rec.stop(); } catch (e) {}
      this.talk.stream.getTracks().forEach(x => x.stop());
      cancelAnimationFrame(this.talk.raf);
      this.talk = null; $('#talkPanel').hidden = true; $('#talkBtn').classList.remove('on');
    },
    async listenLoop() {
      const T = this.talk; if (!T || !T.on) return;
      this.talkState('listen', t('chat.listening'));
      const text = SR ? await this.listenSR(T) : await this.listenVAD(T);
      if (!this.talk || !T.on) return;
      if (!text) { this.listenLoop(); return; }
      this.talkState('think', t('chat.thinking'));
      await this.send(text, { speak: true, onSpoken: () => { if (this.talk && T.on) this.listenLoop(); } });
      if (this.talk && T.on) this.talkState('speak', '🔊');
    },
    listenSR(T) {
      return new Promise(res => {
        const r = new SR(); T.recog = r;
        r.lang = LOCALES[pref('voiceLang', '') || Studio.I18n.lang] || 'fr-FR'; r.interimResults = true; r.continuous = false;
        let final = '';
        r.onresult = ev => { const tr = [...ev.results].map(x => x[0].transcript).join(' '); $('#talkLabel').textContent = tr; if (ev.results[ev.results.length - 1].isFinal) final = tr; };
        r.onerror = () => {}; r.onend = () => res(final.trim());
        try { r.start(); } catch (e) { res(''); }
      });
    },
    listenVAD(T) { // sans reconnaissance vocale du navigateur : on détecte la voix, on enregistre, et le serveur transcrit
      return new Promise(res => {
        Studio.Engine.ensureAudio(); const ac = Studio.Engine.audio; ac.resume();
        const src = ac.createMediaStreamSource(T.stream), an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
        const buf = new Float32Array(an.fftSize);
        const mime = pickAudioMime(); const rec = new MediaRecorder(T.stream, mime ? { mimeType: mime } : undefined); T.rec = rec;
        const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        let speaking = false, lastVoice = 0; const t0 = Date.now();
        rec.onstop = async () => {
          src.disconnect(); if (!speaking || !T.on) return res('');
          this.talkState('think', t('chat.thinking'));
          try { res(await transcribe(new Blob(chunks, { type: rec.mimeType }), pref('voiceLang', ''))); } catch (e) { res(''); }
        };
        rec.start(200);
        const tick = () => {
          if (!T.on) { if (rec.state !== 'inactive') rec.stop(); return; }
          an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const rms = Math.sqrt(s / buf.length);
          $('#talkOrb').style.setProperty('--lvl', Math.min(1, rms * 12).toFixed(2));
          const now = Date.now();
          if (rms > 0.03) { speaking = true; lastVoice = now; }
          if ((speaking && now - lastVoice > 1200) || now - t0 > 30000 || (!speaking && now - t0 > 12000)) { rec.stop(); return; }
          T.raf = requestAnimationFrame(tick);
        };
        tick();
      });
    },

    /* ---------- remarques ---------- */
    feedback() { try { return JSON.parse(localStorage.getItem(FB_KEY) || '[]'); } catch (e) { return []; } },
    saveFeedback(text, applied) {
      const list = this.feedback(); const item = { text, applied: applied || [], date: new Date().toISOString() };
      list.unshift(item); localStorage.setItem(FB_KEY, JSON.stringify(list.slice(0, 200)));
      if (location.protocol !== 'file:') fetch('api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, applied: item.applied }) }).catch(() => {});
      Studio.App && Studio.App.renderFeedback && Studio.App.renderFeedback();
    },
  };
  Chat.TTS = TTS; Chat.detectLang = detectLang; Chat.LOCALES = LOCALES;
  Studio.Chat = Chat;
})();
