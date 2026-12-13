// Spanish in Christian's World: the words, who knows which, and the "Palabra mágica" check.
//
// Roger, 11 Dec 2026: build what the research says works for 7- to 9-year-olds into the game, for both kids.
// The research (Center for Applied Linguistics; Andrä et al. 2020; the Welsh Government review; see agent.md):
//   - English every time makes a child wait for the English. So English FADES: a new word comes with its
//     English twice, then it is Spanish only, with an "English?" button for when they are stuck.
//   - Meaning should come from PICTURES, not translation: every question is answered by tapping a picture.
//   - RECALL beats hearing it again, at GROWING GAPS: a word got right comes back later each time; a word
//     missed comes straight back. Kept for each player in this browser.
//   - SAYING it aloud helps from about seven: a new word is spoken at once, then the microphone opens by
//     itself and waits to hear the child say it ("I said it!" is the way round a microphone that cannot).
// Nothing here leaves the device.

// [Spanish, English, picture, how to say it in a command]
export const BANK = {
  welcome: [['hola', 'hello', '👋'], ['casa', 'house', '🏠', 'la casa'], ['carro', 'car', '🚗', 'el carro']],
  pizza: [['pizza', 'pizza', '🍕', 'la pizza'], ['rojo', 'red', '🔴', 'el color rojo'], ['rápido', 'fast', '⚡']],
  taxi: [['taxi', 'taxi', '🚕', 'el taxi'], ['amarillo', 'yellow', '🟡', 'el color amarillo'], ['derecha', 'right', '➡️', 'la derecha']],
  bus: [['autobús', 'bus', '🚌', 'el autobús'], ['escuela', 'school', '🏫', 'la escuela'], ['niños', 'kids', '🧒', 'los niños']],
  farm: [['granja', 'farm', '🚜', 'la granja'], ['vaca', 'cow', '🐄', 'la vaca'], ['camión', 'truck', '🚚', 'el camión']],
  puppies: [['perro', 'dog', '🐶', 'el perro'], ['parque', 'park', '🌳', 'el parque'], ['cinco', 'five', '5️⃣', 'el número cinco']],
  mountain: [['montaña', 'mountain', '⛰️', 'la montaña'], ['grande', 'big', '🐘'], ['arriba', 'up', '⬆️']],
  rings: [['cielo', 'sky', '☁️', 'el cielo'], ['helicóptero', 'helicopter', '🚁', 'el helicóptero'], ['azul', 'blue', '🔵', 'el color azul']],
  kittens: [['gato', 'cat', '🐱', 'el gato'], ['pequeño', 'small', '🐜'], ['ayuda', 'help', '🆘']],
  slalom: [['barco', 'boat', '⛵', 'el barco'], ['agua', 'water', '💧', 'el agua'], ['mar', 'sea', '🌊', 'el mar']],
  bottles: [['botella', 'bottle', '🍾', 'la botella'], ['playa', 'beach', '🏖️', 'la playa'], ['carta', 'letter', '✉️', 'la carta']],
  icecream: [['helado', 'ice cream', '🍦', 'el helado'], ['frío', 'cold', '🥶'], ['me gusta', 'I like', '👍']],
  bandit: [['galleta', 'cookie', '🍪', 'la galleta'], ['policía', 'police', '🚓', 'la policía'], ['morado', 'purple', '🟣', 'el color morado']],
  stunts: [['salto', 'jump', '🤸', 'el salto'], ['alto', 'high', '🗼'], ['otra vez', 'again', '🔁']],
  lanterns: [['luz', 'light', '💡', 'la luz'], ['noche', 'night', '🌃', 'la noche'], ['luna', 'moon', '🌙', 'la luna']],
  race: [['carrera', 'race', '🏁', 'la carrera'], ['primero', 'first', '🥇'], ['ganar', 'to win', '🏆']],
  bots: [['robot', 'robot', '🤖', 'el robot'], ['tres', 'three', '3️⃣', 'el número tres'], ['mojado', 'wet', '💦']],
  fires: [['fuego', 'fire', '🔥', 'el fuego'], ['bombero', 'firefighter', '🧑‍🚒', 'el bombero'], ['caliente', 'hot', '🥵']],
  octo: [['pulpo', 'octopus', '🐙', 'el pulpo'], ['ocho', 'eight', '8️⃣', 'el número ocho'], ['pierna', 'leg', '🦵', 'la pierna']],
};
const word = ([es, en, pic, say], mission) => ({ es, en, pic, say: say || es, mission });
export const ALL = Object.entries(BANK).flatMap(([m, list]) => list.map((w) => word(w, m)));
export const wordsOf = (mission) => (BANK[mission] || []).map((w) => word(w, mission));

export const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

// ------------------------------------------------------------------ who is playing --
// Two players share the island; each has their own words. The younger player gets shorter sentences and
// three pictures to choose from, not four. Names stay in this file and this browser.
export const PLAYERS = [{ id: 'p1', label: '🚗 Christian', age: 9, choices: 4 }, { id: 'p2', label: '🦄 Player 2', age: 8, choices: 3 }];
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage is off: play on */ } } };
export const player = () => PLAYERS.find((p) => p.id === store.get('cw-es-player', null)) || null;
export const setPlayer = (id) => store.set('cw-es-player', id);

// ------------------------------------------------------------------- who knows what --
// A word climbs five steps. Right: up a step, and it is not asked again until that step's gap has passed.
// Wrong: back to the bottom, asked again at once. A star is a word got right on three different days.
export const GAPS = [0, 10 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3, 7 * 24 * 3600e3];
export const ENGLISH_TIMES = 2;   // a new word is shown with its English this many times, then never unasked
export class Tracker {
  constructor(id) { this.key = 'cw-es-words-' + id; this.w = store.get(this.key, {}); if (!this.w || typeof this.w !== 'object') this.w = {}; }
  of(es) { return this.w[es] || { box: 0, due: 0, met: 0, days: [] }; }
  save() { store.set(this.key, this.w); }
  meet(es) { const r = this.of(es); r.met++; this.w[es] = r; this.save(); return r; }
  needsEnglish(es) { return this.of(es).met < ENGLISH_TIMES; }
  mark(es, right, now = Date.now()) {
    const r = this.of(es);
    if (right) { r.box = Math.min(GAPS.length - 1, r.box + 1); r.due = now + GAPS[r.box]; const day = new Date(now).toISOString().slice(0, 10); if (!r.days.includes(day)) r.days = r.days.concat(day).slice(-3); }
    else { r.box = 0; r.due = 0; }
    this.w[es] = r; this.save(); return r;
  }
  asked() { return store.get(this.key + '-asked', 0) || 0; }
  countAsk() { store.set(this.key + '-asked', this.asked() + 1); }
  met() { return Object.keys(this.w).filter((k) => this.w[k].met > 0).length; }
  stars() { return Object.keys(this.w).filter((k) => (this.w[k].days || []).length >= 3).length; }
  // The words to ask now: met before, due, shakiest first. `from` is the list of missions whose words count.
  due(from, n, now = Date.now()) {
    return ALL.filter((w) => from.includes(w.mission) && this.of(w.es).met > 0 && this.of(w.es).due <= now)
      .sort((a, b) => this.of(a.es).box - this.of(b.es).box || this.of(a.es).due - this.of(b.es).due).slice(0, n);
  }
}

// --------------------------------------------------------------------------- voice --
// Roger, 11 Dec: "I don't want to be pushing a bunch of buttons. Let's have the microphone turn on
// automatically and the speaker in Español speak instantly and automatically."
// speak() says it out loud straight away and resolves when the voice has finished, so the microphone can
// open the moment it stops (never while it is talking, or it would hear itself).
let voice = null, voiceEn = null;
const pick = () => {
  const vs = typeof window !== 'undefined' && window.speechSynthesis ? speechSynthesis.getVoices() : []; const nice = (v) => (/google|natural|paulina|dalia/i.test(v.name || '') ? 0.5 : 0);
  const best = (rank) => vs.filter((v) => rank(v) > 0).sort((x, y) => rank(y) - rank(x))[0] || null;
  voice = best((v) => (/^es[-_](MX|US|419)/i.test(v.lang) ? 3 : /^es/i.test(v.lang) ? 2 : 0) + nice(v));
  voiceEn = best((v) => (/^en[-_]US/i.test(v.lang) ? 3 : /^en/i.test(v.lang) ? 2 : 0) + nice(v));
};
// Roger, 11 Dec, playing it himself: "Since I have no idea what the hell they're saying, it needs to be
// spoken first in Español, then in English." So English is now SPOKEN, not only shown:
//   - a new word: Spanish, then its English, out loud (the first two meetings; every time if switched on);
//   - a question: Spanish, then WHAT TO DO in English ("Tap the picture for..."), then the word again. The
//     word's meaning is not said before they try, or it stops being recall and becomes matching English,
//     which is what stopped his daughter listening. After one miss the meaning IS said;
//   - the call: no answer from the child, and Octoclank says it again in English before listening again.
// "English: every time" (a switch on the card) says the English straight after the Spanish everywhere.
export const englishAlways = () => store.get('cw-es-english', 'smart') === 'always';
export const setEnglishAlways = (on) => store.set('cw-es-english', on ? 'always' : 'smart');
if (typeof window !== 'undefined' && window.speechSynthesis) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }
export const spanishVoice = () => voice;

// THE GOOD VOICE. Roger, 11 Dec, after playing it: "Can you find a model that pronounces Spanish correctly?"
// The browser's own voice is whatever the device has, and with no Spanish voice installed an English one
// reads the Spanish. So Spanish is now fetched as real recorded-quality sound from /api/say (a speech model
// with the language forced to Spanish) and played; the browser's voice is only the fallback, used when the
// server has no voice set up, is slow, or the sound cannot start. English stays on the browser's voice.
//   - words and fixed phrases from the game's own list: GET, so the CDN and the browser keep them;
//   - Octoclank's live lines: POST (they can echo what a child said, which never goes in an address).
const SAY_V = '2';            // change to make every browser fetch fresh sounds (after a change of voice)
const clips = new Map();      // text -> Promise<object URL | null>
let sayOff = 0, audioEl = null, stopClip = null, speakGen = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function clip(text, fixed) {
  if (clips.has(text)) return clips.get(text);
  if (Date.now() < sayOff || typeof fetch === 'undefined' || typeof Audio === 'undefined') return Promise.resolve(null);
  const p = (async () => {
    try {
      const r = fixed && text.length <= 48 ? await fetch(`/api/say?l=es&v=${SAY_V}&t=${encodeURIComponent(text)}`)
        : await fetch('/api/say', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang: 'es' }) });
      if (!r.ok || !/^audio\//.test(r.headers.get('content-type') || '')) { sayOff = Date.now() + 2 * 60 * 1000; clips.delete(text); return null; }   // no voice there: leave it alone for two minutes
      return URL.createObjectURL(await r.blob());
    } catch (e) { sayOff = Date.now() + 30 * 1000; clips.delete(text); return null; }
  })();
  clips.set(text, p); return p;
}
// Fetch sounds before they are needed, so a word is spoken the instant its card appears.
export const warm = (texts) => { for (const t of texts) if (t) clip(t, true); };
export const serverVoice = () => Date.now() >= sayOff;
// One <audio> for everything, started inside the player's first tap or key press: phones only let a page
// play sound by itself through an element that a real touch has already played.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
function unlock() { if (audioEl || typeof Audio === 'undefined') return; try { audioEl = new Audio(); audioEl.preload = 'auto'; audioEl.src = SILENCE; const p = audioEl.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no sound on this device */ } }
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { capture: true, passive: true });
function playClip(url, slow) {
  return new Promise((res) => {
    let fin = false, guard = 0; const a = audioEl || (audioEl = new Audio());
    const done = (ok) => { if (fin) return; fin = true; clearTimeout(guard); a.onended = a.onerror = null; if (stopClip === stop) stopClip = null; res(ok); };
    const stop = () => { try { a.pause(); } catch (e) { /* not playing */ } done(true); };
    try {
      stopClip?.(); stopClip = stop;
      a.onended = () => done(true); a.onerror = () => done(false);
      a.src = url; a.defaultPlaybackRate = a.playbackRate = slow ? 0.72 : 1; a.preservesPitch = true;   // slower, same pitch
      const p = a.play(); if (p && p.catch) p.catch(() => done(false));
      guard = setTimeout(() => done(true), 20000);
    } catch (e) { done(false); }
  });
}

export function speak(text, { slow = false, pitch = 1, en = false, fixed = false, onStart, onEnd } = {}) {
  hush(); const my = ++speakGen;
  return new Promise((done) => {
    let ended = false, guard = 0; const end = () => { if (ended) return; ended = true; clearTimeout(guard); onEnd?.(); done(); };
    const guess = Math.min(9000, 700 + text.length * (slow ? 110 : 75));
    const browserVoice = () => {
      onStart?.();
      const synth = typeof window !== 'undefined' && window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { guard = setTimeout(end, guess); return; }
      if (!(en ? voiceEn : voice)) pick();   // some phones only list their voices late, or never say that they have
      const v = en ? voiceEn : voice;
      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text); if (v) u.voice = v;
        u.lang = v ? v.lang : en ? 'en-US' : 'es-MX';   // no such voice listed: ask for the language anyway; silence teaches nothing
        u.rate = en ? 1 : slow ? 0.6 : 0.88; u.pitch = pitch; u.onend = end; u.onerror = end;
        setTimeout(() => { if (my !== speakGen) return end(); try { synth.speak(u); } catch (e) { end(); } }, 60);   // Chrome can drop a speak() that follows cancel() at once
        guard = setTimeout(end, guess + 4000);
      } catch (e) { guard = setTimeout(end, guess); }
    };
    if (en) return browserVoice();
    // Spanish: the good voice if it comes back in time, otherwise the browser's.
    Promise.race([clip(text, fixed), wait(fixed ? 2500 : 4500).then(() => null)]).then(async (url) => {
      if (my !== speakGen) return end();          // something newer is being said
      if (!url) return browserVoice();
      onStart?.();
      const ok = await playClip(url, slow);
      if (ok || my !== speakGen) return end();
      browserVoice();                               // the sound would not start (a phone before its first tap)
    });
  });
}
// hush() also cancels a line that is still being fetched: it will not start late, over whatever came next.
export const hush = () => { speakGen++; try { stopClip?.(); } catch (e) { /* not playing */ } try { window.speechSynthesis?.cancel(); } catch (e) { /* not speaking */ } };

// The microphone. listen(done) opens it once and calls done(text, why, everythingItMightHaveBeen) when the
// child stops talking; text is '' if nothing was heard. stopListening() closes it without calling done.
let micBlocked = false, rec = null;
export const canListen = () => typeof window !== 'undefined' && !micBlocked && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const listening = () => !!rec;
export function stopListening() { const r = rec; rec = null; if (r) { r.dead = true; try { r.abort(); } catch (e) { /* already closed */ } } }
export function listen(done) {
  stopListening();
  if (!canListen()) { done('', 'none', []); return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = rec = new SR(); r.lang = 'es-MX'; r.interimResults = false; r.maxAlternatives = 3; let alts = [], why = 'silence';
  r.onresult = (e) => { alts = [...e.results[0]].map((x) => x.transcript).filter(Boolean); };
  r.onerror = (e) => { why = e.error || 'error'; if (/not-allowed|service-not-allowed|audio-capture|network|language-not-supported/.test(why)) micBlocked = true; };
  r.onend = () => { if (r.dead) return; r.dead = true; if (rec === r) rec = null; done(alts[0] || '', alts.length ? 'heard' : why, alts); };
  try { r.start(); } catch (e) { rec = null; r.dead = true; done('', 'error', []); }
}

// ------------------------------------------------------------------ Palabra mágica --
// Before a mission: its new words with a picture (and English, the first two times), each said aloud;
// then two Spanish-only questions answered by tapping a picture. Both right pays a bonus.
const CSS = `
#palabra{position:fixed;inset:0;z-index:58;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(10,14,30,.84);font-family:var(--body)}
#palabra[hidden]{display:none}
#palabra .card>*{flex-shrink:0}
#palabra .card{width:min(600px,100%);max-height:100%;overflow-y:auto;background:linear-gradient(170deg,#4a2d7a,#1a1038);color:#fff;border:4px solid #fff;border-radius:22px;box-shadow:0 0 0 5px #1a1038,0 14px 40px rgba(0,0,0,.6);padding:16px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
#palabra h2{margin:0;font-family:var(--display);font-weight:400;font-size:22px;color:var(--paint)}
#pm-es{font-size:clamp(26px,7vw,40px);font-weight:700;line-height:1.15}
#pm-en{font-size:17px;color:#d9ccff;min-height:1.2em}
#pm-how{font-size:15px;color:#ffe9a8}
#pm-pic{font-size:clamp(64px,18vw,110px);line-height:1}
#pm-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;width:100%}
#pm-grid.three{grid-template-columns:repeat(3,1fr)}
#pm-grid button{font-size:clamp(44px,12vw,72px);line-height:1;padding:14px 6px;border-radius:16px;border:4px solid var(--ink);background:#fff;cursor:pointer}
#pm-grid button.right{background:#9dff8a}#pm-grid button.wrong{background:#ffb0a8;opacity:.6}
#palabra .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#palabra .btn.small{font-size:14px;padding:8px 12px}
#pm-foot{font-size:13px;color:#cfc3f5}
@media (max-height:520px){#palabra .card{gap:5px;padding:8px 12px}#pm-pic{font-size:54px}#pm-grid{grid-template-columns:repeat(4,1fr)}#pm-grid button{font-size:38px;padding:6px}#pm-es{font-size:24px}}
`;
export const shuffle = (a, rnd = Math.random) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// Wrong pictures for a question: from other missions, never the same picture or the same English.
export function choicesFor(w, n, rnd = Math.random) { const others = shuffle(ALL.filter((x) => x.mission !== w.mission && x.pic !== w.pic && x.en !== w.en), rnd).slice(0, n - 1); return shuffle([w, ...others], rnd); }

const askLine = (w) => (w.say === w.es ? `¿Cuál es «${w.es}»?` : `Toca ${w.say}`);

export class Palabra {
  constructor(game) {
    this.g = game; this.open = false; this.tok = 0;
    const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    const el = this.el = document.createElement('div'); el.id = 'palabra'; el.hidden = true;
    el.innerHTML = `<div class="card" role="dialog" aria-label="Palabra mágica">
      <h2 id="pm-title">Palabra mágica</h2>
      <div id="pm-pic" aria-hidden="true"></div><div id="pm-es" lang="es"></div><div id="pm-en"></div><div id="pm-how"></div>
      <div id="pm-grid"></div>
      <div class="row">
        <button class="btn go" id="pm-said" type="button"></button>
        <button class="btn small" id="pm-again" type="button">🔊 Again</button>
        <button class="btn small" id="pm-eng" type="button">❓ English?</button>
        <button class="btn small" id="pm-skip" type="button">Skip</button>
        <button class="btn small" id="pm-mode" type="button"></button>
      </div>
      <div id="pm-foot"></div></div>`;
    document.body.appendChild(el);
    const $ = (id) => document.getElementById(id); this.$ = $;
    $('pm-said').onclick = () => this.next();
    $('pm-again').onclick = () => this.present(true);
    $('pm-eng').onclick = () => { const s = this.cur; if (!s) return; $('pm-en').textContent = s.w.en; const tok = ++this.tok; stopListening(); speak(s.w.en, { en: true }).then(() => { if (tok === this.tok && this.open && s.kind === 'learn') this.hear(tok, 0); }); };
    const label = () => { $('pm-mode').textContent = englishAlways() ? 'English: every time' : 'English: when stuck'; }; label();
    $('pm-mode').onclick = () => { setEnglishAlways(!englishAlways()); label(); const s = this.cur; if (!s) return; if (s.kind === 'learn') { s.eng = s.eng || englishAlways(); if (s.eng) $('pm-en').textContent = s.w.en; } else this.how(s); this.present(false); };
    $('pm-skip').onclick = () => this.close(false);
    const eat = (e) => { if (this.open) e.stopImmediatePropagation(); };
    window.addEventListener('keydown', eat, true); window.addEventListener('keyup', eat, true);
  }

  // Build the run for a mission that is starting. Returns false if there is nothing to ask.
  // { bonus: true } is the round at the END of a mission: questions only, no new words (those now arrive on
  // the move, see AlVuelo below).
  start(mission, tracker, who, { bonus = false } = {}) {
    if (this.open) return false;
    const fresh = bonus ? [] : wordsOf(mission).filter((w) => tracker.needsEnglish(w.es));
    const done = bonus ? (this.g.state?.done || []) : (this.g.state?.done || []).concat(mission); this.bonus = bonus;
    const ask = tracker.due(done, 2).filter((w) => !fresh.some((f) => f.es === w.es));
    this.steps = fresh.map((w) => ({ kind: 'learn', w })).concat(ask.map((w) => ({ kind: 'ask', w })));
    if (!this.steps.length) return false;
    this.t = tracker; this.who = who; this.i = -1; this.asked = ask.length; this.right = 0;
    this.open = true; this.wasPaused = this.g.paused; this.g.paused = true; this.g.input?.down?.clear?.();
    warm(this.steps.flatMap((s) => [s.w.es, s.kind === 'ask' ? askLine(s.w) : '']));   // have the sounds ready before the cards need them
    this.el.hidden = false; this.next(); return true;
  }

  next() {
    const $ = this.$; if (!this.open) return;
    stopListening();
    const s = this.cur = this.steps[++this.i];
    if (!s) return this.close(true);
    $('pm-en').textContent = ''; $('pm-how').textContent = ''; $('pm-grid').innerHTML = ''; $('pm-said').textContent = '🗣 I said it!';
    $('pm-foot').textContent = `Palabras: ${this.t.met()} met · ⭐ ${this.t.stars()} learned`;
    if (s.kind === 'learn') {
      // a new word: the picture carries the meaning; English is there only the first two times
      const withEnglish = s.eng = this.t.needsEnglish(s.w.es) || englishAlways(); this.t.meet(s.w.es);
      s.spoken = s.w.es; $('pm-title').textContent = 'Palabra nueva';
      $('pm-pic').textContent = s.w.pic; $('pm-pic').hidden = false; $('pm-es').textContent = s.w.es; if (withEnglish) $('pm-en').textContent = s.w.en;
      $('pm-said').hidden = false; $('pm-eng').hidden = withEnglish; $('pm-grid').hidden = true;
      this.el.dataset.step = 'learn:' + s.w.es;
    } else {
      // recall: Spanish only, spoken and written, answered by tapping a picture
      s.spoken = askLine(s.w); $('pm-title').textContent = this.bonus ? '⭐ ¡Bonus! Escucha y toca' : 'Escucha y toca';
      $('pm-pic').hidden = true; $('pm-es').textContent = s.spoken; $('pm-said').hidden = true; $('pm-eng').hidden = false;
      s.coach = this.t.asked() < 6; this.t.countAsk(); this.how(s);   // what to do, in English: said aloud for a player's first six questions, always written
      const grid = $('pm-grid'); grid.hidden = false; grid.className = this.who.choices === 3 ? 'three' : '';
      for (const c of choicesFor(s.w, this.who.choices)) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = c.pic; b.dataset.es = c.es; b.setAttribute('aria-label', 'picture');
        b.onclick = () => this.answer(b, c.es === s.w.es); grid.appendChild(b);
      }
      this.el.dataset.step = 'ask:' + s.w.es;
    }
    this.present(false);
  }

  how(s) { this.$('pm-how').textContent = englishAlways() ? `Which one is ${s.w.en}?` : `Tap the picture for «${s.w.es}»`; }

  // Say it out loud at once: Spanish first, then English (see the note above speak()). For a new word the
  // microphone then opens by itself and waits for the child to say it: no button. "I said it!" stays for
  // when the microphone is off or cannot make them out.
  async present(slow) {
    const s = this.cur; if (!s || !this.open) return; const tok = ++this.tok; stopListening();
    const still = () => tok === this.tok && this.open;
    await speak(s.spoken, { slow, fixed: true }); if (!still()) return;
    if (s.kind === 'learn') { if (s.eng) { await speak(s.w.en, { en: true }); if (!still()) return; } this.hear(tok, 0); }
    else if (englishAlways()) { if (s.missed) this.$('pm-en').textContent = s.w.en; await speak(`Which one is ${s.w.en}?`, { en: true }); }
    else if (s.missed) { this.$('pm-en').textContent = s.w.en; await speak(s.w.en, { en: true }); }   // after a miss: what it means, out loud
    else if (s.coach) { await speak('Tap the picture for', { en: true }); if (still()) await speak(s.w.es, { fixed: true }); }
  }

  hear(tok, tries) {
    const $ = this.$, s = this.cur; if (!canListen() || !s) return;
    $('pm-said').textContent = '👂 Say it!'; this.el.dataset.mic = 'on';
    listen((text, why, alts) => {
      this.el.dataset.mic = 'off';
      if (tok !== this.tok || !this.open) return;
      const said = [text].concat(alts || []).some((t) => (' ' + plain(t) + ' ').includes(' ' + plain(s.w.es) + ' '));
      const go = (label) => { $('pm-said').textContent = label; const t2 = ++this.tok; setTimeout(() => { if (t2 === this.tok) this.next(); }, 600); };
      if (said) return go('✅ ¡Muy bien!');
      tries++;
      if (text && tries >= 2) return go('👍 ¡Bien!');   // they have had two goes out loud: a microphone that cannot make out a child must not hold them up
      if (!canListen() || tries >= 3) { $('pm-said').textContent = '🗣 I said it!'; return; }   // quiet room, or no microphone: the button is there
      speak(s.spoken, { slow: true, fixed: true }).then(() => { if (tok === this.tok && this.open) this.hear(tok, tries); });
    });
  }

  answer(btn, right) {
    const s = this.cur; if (!s || s.answered) return;
    if (right) { s.answered = true; btn.classList.add('right'); if (!s.missed) this.right++; this.t.mark(s.w.es, !s.missed); const t2 = ++this.tok; setTimeout(() => { if (t2 === this.tok) this.next(); }, 700); }
    else { s.missed = true; btn.classList.add('wrong'); btn.disabled = true; this.present(true); }   // no telling off: hear it again, slower, and try another picture
  }

  close(finished) {
    if (!this.open) return; this.open = false; this.tok++; stopListening(); hush();
    this.el.hidden = true; this.cur = null; this.g.paused = !!this.wasPaused;
    if (finished && this.asked && this.right === this.asked) { this.g.addMoney?.(50); this.g.save?.(); this.g.ui?.toast?.('¡Palabra mágica! +$50', 3); }
    document.getElementById('view')?.focus();
  }
}

// --------------------------------------------------------------------- words on the move --
// Roger, 13 Dec, after playing it with the real voice: "It starts off a little slow immediately. I don't know
// if there's a way to make it fun from the first moment and carry through to the end of the game."
// The slow start was this file: a mission began with three cards that stopped the game before the child had
// moved. Now nothing stops. A mission's new words arrive ONE AT A TIME while the child is already playing, on
// a small chip at the top: picture, the word, the good voice (then English, the first two meetings), and the
// microphone opens. Say it back (or say it and tap the chip) and it pays on the spot, more for each one in a
// row. Miss one and nothing bad happens; the run of fire just starts again. The questions that used to open
// the NEXT mission are now a bonus round at the END of this one, when the child has just won and is waiting
// anyway. ?cards=1 brings the old cards-first way back.
const CHIP_CSS = `
#palabra-chip{position:fixed;left:50%;top:max(108px,16vh);transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:12px;max-width:94vw;padding:8px 18px 8px 12px;background:linear-gradient(170deg,#4a2d7a,#1a1038);color:#fff;border:3px solid #fff;border-radius:999px;box-shadow:0 6px 22px rgba(0,0,0,.5);font-family:var(--body);text-align:left;cursor:pointer;animation:chip-in .4s cubic-bezier(.2,1.5,.4,1)}
#palabra-chip[hidden]{display:none}
#pc-pic{font-size:46px;line-height:1}
#pc-es{display:block;font-size:26px;font-weight:700;line-height:1.1}
#pc-en{display:block;font-size:14px;color:#d9ccff;min-height:1em}
#pc-tag{font-size:14px;color:#ffe9a8;white-space:nowrap}
#palabra-chip.win{background:linear-gradient(170deg,#1f8a3a,#0c3d1a)}
#palabra-chip.win #pc-pic{animation:chip-pop .5s}
@keyframes chip-in{from{transform:translate(-50%,-180%)}to{transform:translate(-50%,0)}}
@keyframes chip-pop{50%{transform:scale(1.5) rotate(12deg)}}
@media (prefers-reduced-motion:reduce){#palabra-chip,#palabra-chip.win #pc-pic{animation:none}}
@media (max-height:520px){#palabra-chip{top:92px;padding:4px 14px 4px 8px}#pc-pic{font-size:32px}#pc-es{font-size:20px}}
`;
export const VUELO = { first: 2500, gap: 9000, linger: 3000, pay: 10, cap: 5 };
export class AlVuelo {
  constructor(game) {
    this.g = game; this.queue = []; this.streak = 0; this.tok = 0; this.showing = null; this.won = false; this.at = 0; this.cfg = { ...VUELO };
    const style = document.createElement('style'); style.textContent = CHIP_CSS; document.head.appendChild(style);
    const el = this.el = document.createElement('button'); el.id = 'palabra-chip'; el.type = 'button'; el.hidden = true; el.tabIndex = -1;
    el.innerHTML = '<span id="pc-pic" aria-hidden="true"></span><span><span id="pc-es" lang="es"></span><span id="pc-en"></span></span><span id="pc-tag"></span>';
    document.body.appendChild(el);
    el.onclick = () => { if (this.showing && !this.won) this.win(this.tok); document.getElementById('view')?.focus(); };   // said it and tapped: taken on trust, like "I said it!"
  }
  $(id) { return document.getElementById(id); }
  duck(on) { const s = this.g.sound; try { if (s && s.master) s.master.gain.value = s.on ? s.volume * (on ? 0.25 : 1) : 0; } catch (e) { /* no sound yet */ } }   // the engine and the radio drop back while a word is said and heard

  // A mission has started. Its new words are lined up; the first comes a moment after the child is moving.
  begin(mission, tracker, who, now = Date.now()) {
    this.stop(); this.t = tracker; this.who = who;
    this.queue = wordsOf(mission).filter((w) => tracker.needsEnglish(w.es));
    warm(this.queue.map((w) => w.es)); this.at = now + this.cfg.first;
  }
  stop() { this.hold(); this.queue = []; }
  // Something bigger has opened (the phone, the bonus round): put the chip away at once.
  hold() { if (!this.showing) return; const w = this.showing; this.tok++; clearTimeout(this.doneT); if (!this.won) this.queue.unshift(w); if (this.el.dataset.mic === 'on') stopListening(); hush(); this.hide(); }
  hide() { this.el.hidden = true; this.el.dataset.mic = 'off'; this.showing = null; this.won = false; this.duck(false); }
  tick(now, blocked) {
    if (this.showing || !this.queue.length) return;
    if (blocked) { this.at = Math.max(this.at, now + 1500); return; }
    if (now >= this.at) this.show(this.queue.shift());
  }

  async show(w) {
    const tok = ++this.tok, $ = this.$; this.showing = w; this.won = false;
    const eng = this.t.needsEnglish(w.es) || englishAlways(); this.t.meet(w.es);
    $('pc-pic').textContent = w.pic; $('pc-es').textContent = w.es; $('pc-en').textContent = eng ? w.en : ''; $('pc-tag').textContent = '🔊';
    this.el.className = ''; this.el.dataset.word = w.es; this.el.hidden = false; this.duck(true);
    await speak(w.es, { fixed: true }); if (tok !== this.tok) return;
    if (eng) { await speak(w.en, { en: true }); if (tok !== this.tok) return; }
    if (this.won) return;
    if (!canListen()) { $('pc-tag').textContent = '🗣 Say it, then tap!'; return this.done(tok, this.cfg.linger + 2500); }
    $('pc-tag').textContent = '🎤 ¡Dilo! Say it!'; this.el.dataset.mic = 'on';
    const guard = setTimeout(() => { if (tok === this.tok && !this.won && this.el.dataset.mic === 'on') { stopListening(); this.miss(tok); } }, 9000);
    listen((text, why, alts) => {
      clearTimeout(guard); if (tok !== this.tok || this.won) return; this.el.dataset.mic = 'off';
      const said = [text].concat(alts || []).some((x) => (' ' + plain(x) + ' ').includes(' ' + plain(w.es) + ' '));
      if (said) this.win(tok); else this.miss(tok);
    });
  }
  // Not heard: no telling off. The chip waits a moment in case they did say it (a tap still counts).
  miss(tok) { if (tok !== this.tok || this.won) return; this.el.dataset.mic = 'off'; this.$('pc-tag').textContent = '👆 Tap if you said it!'; this.done(tok, this.cfg.linger); }
  win(tok) {
    if (tok !== this.tok || this.won || !this.showing) return; this.won = true;
    if (this.el.dataset.mic === 'on') stopListening(); this.el.dataset.mic = 'off';
    this.streak++; const pay = this.cfg.pay * Math.min(this.streak, this.cfg.cap);
    this.g.addMoney?.(pay); try { this.streak > 2 ? this.g.sound?.star?.() : this.g.sound?.coin?.(); } catch (e) { /* no sound */ }
    this.el.classList.add('win'); this.$('pc-tag').textContent = `¡Muy bien! +$${pay}${this.streak > 1 ? ' 🔥' + this.streak : ''}`;
    this.done(tok, 1500);
  }
  done(tok, ms) {
    clearTimeout(this.doneT);   // one ending per chip: a tap during the wait after a miss must not be undone by that wait running out
    this.doneT = setTimeout(() => {
      if (tok !== this.tok) return; if (!this.won) this.streak = 0;
      this.hide(); this.at = Date.now() + this.cfg.gap; if (!this.queue.length) this.g.save?.();
    }, ms);
  }
}
