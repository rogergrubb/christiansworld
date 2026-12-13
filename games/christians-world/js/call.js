// Octoclank's phone call: a one-minute Spanish conversation after a mission.
//
// Roger, Dec 2026: Christian is finding Spanish hard; make the game teach it. Duolingo's "Video Call" is the
// model: a character rings, asks ONE easy question at the learner's level about what they just did, coaches
// when they are stuck, and hangs up after about a minute. He speaks at once and the microphone opens by
// itself when he stops (Roger: no pushing buttons); captions; no clock running.
//
// TRIAL: this file does nothing unless the page address ends in ?es=1 (or ?call=1), so Roger can try it first.
// The words, each player's progress and the picture check before a mission are in spanish.js.
//
// What leaves the device: Chrome turns speech into text using its own speech service. Only that TEXT, the
// mission's word list and a few "likes" (kept in this browser) go to /api/octo-call. No name, no audio.
// If the server or the AI is not there, the call still happens from a script built out of the same words.

import { BANK, plain, wordsOf, Tracker, Palabra, AlVuelo, PLAYERS, player, setPlayer, speak, hush, listen, stopListening, canListen, listening, englishAlways } from './spanish.js';
export { plain };

const Q = new URLSearchParams(location.search);
const ON = Q.get('call') === '1' || Q.get('es') === '1';

// What a call practises: the words of the last mission finished, plus up to two older words this player
// is shakiest on (so words come back at growing gaps in speech too, not only in the picture check).
export function wordsFor(done, tracker) {
  const d = (done || []).filter((id) => BANK[id]); const id = d.length ? d[d.length - 1] : 'welcome';
  const words = wordsOf(id); const old = tracker ? tracker.due(d.filter((x) => x !== id), 2) : [];
  return { id, words: words.concat(old).map(({ es, en }) => ({ es, en })) };
}

// The call with no AI behind it: hello, say each word, one "do you like", goodbye.
export function scripted(words) {
  const w = words.slice(0, 3);
  const steps = [{ es: '¡Hola! Soy Octoclank. ¿Cómo estás?', en: 'Hello! I am Octoclank. How are you?', hint_es: 'Bien', hint_en: 'Good', want: ['bien', 'mal', 'hola'] }];
  for (const x of w) steps.push({ es: `Repite conmigo: ${x.es}.`, en: `Say it with me: "${x.es}". It means ${x.en}.`, hint_es: x.es, hint_en: x.en, want: [x.es] });
  steps.push({ es: '¿Te gusta la pizza?', en: 'Do you like pizza?', hint_es: 'Sí, me gusta', hint_en: 'Yes, I like it', want: ['si', 'no', 'gusta'] });
  steps.push({ es: '¡Muy bien! Tengo ocho piernas felices. ¡Adiós, amigo!', en: 'Very good! I have eight happy legs. Goodbye, friend!', hint_es: 'Adiós', hint_en: 'Goodbye', done: true });
  return { i: 0, next(said) { const prev = steps[this.i - 1]; const s = { ...steps[Math.min(this.i, steps.length - 1)] }; s.praise = !!(prev && said && prev.want && prev.want.some((k) => plain(said).includes(plain(k)))); this.i++; return s; } };
}

const CSS = `
#octocall{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(10,14,30,.86);font-family:var(--body)}
#octocall[hidden]{display:none}
#octocall .card{width:min(560px,100%);max-height:100%;overflow-y:auto;background:linear-gradient(170deg,#243a5e,#111a30);color:#fff;border:4px solid #fff;border-radius:22px;box-shadow:0 0 0 5px #111a30,0 14px 40px rgba(0,0,0,.6);padding:16px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
#octocall h2{margin:0;font-family:var(--display);font-weight:400;font-size:22px;color:var(--paint)}
#octocall .card>*{flex-shrink:0}
#octocall svg{width:min(46vw,190px);height:auto}
#octocall svg.ring{animation:ocring .5s ease-in-out infinite alternate}
@keyframes ocring{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
#oc-es{font-size:clamp(20px,5vw,28px);font-weight:700;line-height:1.25;min-height:1.3em}
#oc-en{font-size:15px;color:#cfe0ff;min-height:1.2em}
#oc-you{font-size:14px;color:#9dff8a;min-height:1.2em}
#oc-hint{background:#fff;color:var(--ink);border-radius:12px;padding:6px 12px;font-size:16px}
#oc-hint b{font-size:19px}
#octocall .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#octocall .btn.small{font-size:14px;padding:8px 12px}
#oc-talk{font-size:22px;padding:16px 30px;background:#3ddc6c}
#oc-talk.live{background:var(--stop);color:#fff;animation:ocpulse .7s infinite alternate}
@keyframes ocpulse{to{transform:scale(1.05)}}
#oc-hang{background:var(--stop);color:#fff}
#oc-type{display:flex;gap:6px;width:100%}
#oc-type input{flex:1;min-width:0;font:inherit;font-size:18px;padding:8px 10px;border-radius:10px;border:3px solid var(--ink)}
#oc-stars{font-size:22px;letter-spacing:2px;min-height:1.2em}
#oc-note{font-size:12.5px;color:#b9c6e0}
@media (max-height:520px){#octocall .card{position:relative;gap:5px;padding:8px 12px;width:min(680px,100%)}#octocall svg{position:absolute;left:10px;top:8px;width:74px}#oc-title,#oc-note{display:none}#oc-ring{margin:14px 0 14px 80px}#oc-stars,#oc-en,#oc-you{min-height:0}#oc-es{font-size:21px;margin:0 84px}#oc-talk{padding:9px 22px;font-size:18px}#octocall .btn.small{padding:6px 10px}}
`;

const FACE = `<svg id="oc-face" viewBox="0 0 200 180" aria-hidden="true">
<line x1="60" y1="34" x2="48" y2="8" stroke="#9aa3ad" stroke-width="4"/><circle cx="47" cy="7" r="7" fill="#e23b2e"/>
<ellipse cx="100" cy="98" rx="84" ry="70" fill="#c9a45c" stroke="#5a4220" stroke-width="5"/>
<ellipse cx="100" cy="122" rx="66" ry="40" fill="#a8823f"/>
<g fill="#eee9dc" stroke="#5a4220" stroke-width="5"><circle cx="66" cy="78" r="25"/><circle cx="134" cy="78" r="25"/></g>
<g id="oc-pupils" fill="#1d232b"><circle cx="66" cy="80" r="10"/><circle cx="134" cy="80" r="10"/></g>
<g id="oc-lids" fill="#b08a48" stroke="#5a4220" stroke-width="5" style="display:none"><circle cx="66" cy="78" r="25"/><circle cx="134" cy="78" r="25"/><path d="M45 84 H87 M113 84 H155" fill="none"/></g>
<rect x="56" y="118" width="88" height="34" rx="10" fill="#343a44"/>
<g id="oc-mouth" fill="#ffd21f"><rect x="64" y="131" width="10" height="8" rx="2"/><rect x="80" y="131" width="10" height="8" rx="2"/><rect x="96" y="131" width="10" height="8" rx="2"/><rect x="112" y="131" width="10" height="8" rx="2"/><rect x="128" y="131" width="10" height="8" rx="2"/></g>
<g fill="#7c858f"><circle cx="24" cy="98" r="4"/><circle cx="176" cy="98" r="4"/><circle cx="100" cy="34" r="4"/><circle cx="40" cy="140" r="4"/><circle cx="160" cy="140" r="4"/></g>
</svg>`;

function build() {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.id = 'octocall'; el.hidden = true;
  el.innerHTML = `<div class="card" role="dialog" aria-label="Phone call with Octoclank">
    <h2 id="oc-title">Octoclank is calling…</h2>${FACE}
    <div id="oc-ring" class="row"><button class="btn go" id="oc-answer" type="button">📞 Answer</button><button class="btn small" id="oc-later" type="button">Not now</button></div>
    <div id="oc-live" hidden style="display:contents">
      <div id="oc-stars" aria-label="Stars"></div>
      <div id="oc-es" lang="es"></div><div id="oc-en"></div><div id="oc-you"></div>
      <div id="oc-hint" hidden></div>
      <button class="btn" id="oc-talk" type="button">🎤 Tap to talk</button>
      <form id="oc-type" hidden><input id="oc-input" type="text" lang="es" autocomplete="off" autocapitalize="off" maxlength="120" placeholder="Type your answer in Spanish" aria-label="Type your answer"><button class="btn small go" type="submit">Send</button></form>
      <div class="row">
        <button class="btn small" id="oc-slow" type="button">🐢 Slower</button>
        <button class="btn small" id="oc-mean" type="button">❓ In English</button>
        <button class="btn small" id="oc-help" type="button">💡 Help me</button>
        <button class="btn small" id="oc-keys" type="button">⌨ Type</button>
        <button class="btn small" id="oc-hang" type="button">Hang up</button>
      </div>
      <div id="oc-note"></div>
    </div></div>`;
  document.body.appendChild(el);
  return el;
}

export class OctoCall {
  constructor(game) {
    this.g = game; this.tracker = null; this.who = PLAYERS[0]; this.el = build(); this.open = false; this.busy = false; this.line = null; this.history = []; this.stars = 0; this.script = null; this.via = '';
    const $ = (id) => document.getElementById(id); this.$ = $;
    this.sp = 0; this.silences = 0;
    $('oc-answer').onclick = () => this.answer();
    $('oc-later').onclick = () => this.close();
    $('oc-hang').onclick = () => this.finish(true);
    $('oc-slow').onclick = async () => { if (this.line && await this.sayLine(this.line.es, true)) this.autoListen(); };
    $('oc-mean').onclick = async () => { if (!this.line) return; $('oc-en').textContent = this.line.en; if (await this.sayLine(this.line.en, false, true)) this.autoListen(); };
    $('oc-help').onclick = () => this.help();
    $('oc-keys').onclick = () => this.typing(true);
    $('oc-talk').onclick = () => this.talk();
    $('oc-type').onsubmit = (e) => { e.preventDefault(); const v = $('oc-input').value.trim(); if (v) { $('oc-input').value = ''; this.heard(v); } };
    // While the call is up the game must not hear the keyboard (typing "p" would unpause it).
    const eat = (e) => { if (this.open) e.stopImmediatePropagation(); };
    window.addEventListener('keydown', eat, true); window.addEventListener('keyup', eat, true);
    setInterval(() => this.blink(), 2600);
  }

  facts() { try { return JSON.parse(localStorage.getItem('cw-octo-facts-' + this.who.id) || '[]').filter((f) => typeof f === 'string').slice(0, 8); } catch (e) { return []; } }
  learn(fact) { if (!fact) return; try { const f = this.facts().filter((x) => x !== fact); f.unshift(fact); localStorage.setItem('cw-octo-facts-' + this.who.id, JSON.stringify(f.slice(0, 8))); } catch (e) { /* storage is off */ } }

  // The phone rings. Nothing happens until the child presses Answer.
  ring() {
    if (this.open) return; const g = this.g, $ = this.$;
    this.open = true; this.wasPaused = g.paused; g.paused = true; g.input?.down?.clear?.();
    try { g.sound?.ctx?.suspend?.(); } catch (e) { /* no sound yet */ }
    this.topic = wordsFor(g.state?.done, this.tracker); this.history = []; this.stars = 0; this.line = null; this.script = null; this.busy = false;
    $('oc-title').textContent = 'Octoclank is calling…'; $('oc-ring').hidden = false; $('oc-live').hidden = true; $('oc-face').classList.add('ring');
    this.el.hidden = false; $('oc-answer').focus(); this.beep(true);
  }

  answer() {
    const $ = this.$; this.beep(false);
    $('oc-ring').hidden = true; $('oc-live').hidden = false; $('oc-face').classList.remove('ring'); $('oc-title').textContent = 'Octoclank';
    $('oc-note').textContent = canListen() ? 'Just answer out loud in Spanish. He is listening.' : 'This browser cannot listen. Type your answer instead.';
    this.typing(!canListen()); this.paint(); this.turn(null);
  }

  typing(on) { const $ = this.$; $('oc-type').hidden = !on; $('oc-talk').hidden = on && !canListen(); if (on) setTimeout(() => $('oc-input').focus(), 30); }
  paint() { this.$('oc-stars').textContent = '⭐'.repeat(this.stars); }

  // Ask what Octoclank says next: the AI if it answers, the script if it does not.
  async turn(said) {
    const $ = this.$; this.busy = true; this.sp++; stopListening(); this.idle(); $('oc-talk').disabled = true; $('oc-hint').hidden = true; $('oc-en').textContent = '';
    if (said) { this.history.push({ who: 'kid', text: said }); if (this.tracker) for (const w of this.topic.words) if ((' ' + plain(said) + ' ').includes(' ' + plain(w.es) + ' ')) { this.tracker.meet(w.es); this.tracker.mark(w.es, true); } }
    let line = null;
    if (!this.script) {
      try {
        const r = await fetch('/api/octo-call', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ words: this.topic.words, history: this.history, facts: this.facts(), level: 1, age: this.who.age }) });
        const j = r.ok ? await r.json() : null;
        if (j && j.line && j.line.es) { line = j.line; this.via = j.via || 'ai'; }
      } catch (e) { /* offline, or the page is not on the game's own site */ }
      if (!line) { this.script = scripted(this.topic.words); this.script.i = Math.min(this.history.filter((h) => h.who === 'octo').length, 5); this.via = 'script'; }
    }
    if (!line) line = this.script.next(said);
    if (!this.open) return;
    this.line = line; this.history.push({ who: 'octo', text: line.es });
    if (line.praise) { this.stars++; this.paint(); this.chime(); }
    this.learn(line.fact);
    $('oc-es').textContent = line.es; this.busy = false; this.silences = 0; $('oc-talk').disabled = false;
    this.el.dataset.via = this.via; this.el.dataset.turns = String(this.history.filter((h) => h.who === 'octo').length);
    let ok = await this.sayLine(line.es, false);   // spoken the moment it arrives: Spanish first
    if (ok && englishAlways() && line.en) { $('oc-en').textContent = line.en; ok = await this.sayLine(line.en, false, true); }   // then English, if that is switched on
    if (!this.open) return;
    if (line.done) setTimeout(() => { if (this.open) this.finish(false); }, 900);
    else if (ok) this.autoListen();                  // and the microphone opens the moment he stops
  }

  async help() { const l = this.line, $ = this.$; if (!l || !l.hint_es) return; $('oc-hint').hidden = false; $('oc-hint').innerHTML = ''; const b = document.createElement('b'); b.lang = 'es'; b.textContent = l.hint_es; $('oc-hint').append('You could say: ', b, l.hint_en ? ` (${l.hint_en})` : ''); let ok = await this.sayLine(l.hint_es, true); if (ok && l.hint_en) ok = await this.sayLine(l.hint_en, false, true); if (ok) this.autoListen(); }

  heard(text) { if (this.busy || !this.open) return; stopListening(); this.idle(); this.$('oc-you').textContent = `You said: ${text}`; this.turn(text.slice(0, 200)); }

  // Say a line in Spanish with his mouth moving. Resolves true if nothing newer has been said since, which
  // is when it is safe to open the microphone (never while he is talking: it would hear him).
  async sayLine(text, slow, en = false) {
    const id = ++this.sp; stopListening(); this.idle();
    const bars = [...document.querySelectorAll('#oc-mouth rect')]; const set = (h) => bars.forEach((b) => { const v = typeof h === 'function' ? h() : h; b.setAttribute('height', v); b.setAttribute('y', 135 - v / 2); });
    await speak(text, { slow, en, pitch: en ? 1 : 0.75, onStart: () => { clearInterval(this.mouthT); this.mouthT = setInterval(() => set(() => 4 + Math.random() * 20), 90); }, onEnd: () => { if (id === this.sp) { clearInterval(this.mouthT); set(8); } } });
    return this.open && id === this.sp;
  }

  idle() { const b = this.$('oc-talk'); b.classList.remove('live'); b.textContent = '🎤 Tap to talk'; this.el.dataset.mic = 'off'; }
  noMic() { this.idle(); this.$('oc-note').textContent = 'The microphone is off for this page. Type your answer instead.'; this.typing(true); }

  // The microphone opens by itself after each thing he says. Nothing heard: he says it again in English and
  // listens once more, then he offers a phrase to say (Spanish, then what it means), then he stops and waits for a tap, so it never listens on and on to an empty room.
  autoListen() { if (!this.open || this.busy || !this.line || this.line.done) return; if (!canListen()) return this.noMic(); setTimeout(() => { if (this.open && !this.busy && !listening()) this.hear(); }, 250); }
  hear() {
    const $ = this.$, id = this.sp, b = $('oc-talk');
    b.classList.add('live'); b.textContent = '👂 Listening…'; this.el.dataset.mic = 'on';
    listen(async (text) => {
      if (!this.open || id !== this.sp) return;
      this.idle();
      if (text) return this.heard(text);
      if (!canListen()) return this.noMic();
      this.silences++;
      if (this.silences === 1) {   // no answer: perhaps they did not understand. Say it in English, then listen again.
        $('oc-you').textContent = 'He is listening. Say it out loud!';
        if (!englishAlways() && this.line.en) { $('oc-en').textContent = this.line.en; if (await this.sayLine(this.line.en, false, true)) this.autoListen(); } else this.autoListen();
      }
      else if (this.silences === 2) this.help();
      else $('oc-you').textContent = 'Tap the green button when you are ready.';
    });
  }

  // The green button: stop him listening, or start him again.
  talk() {
    if (this.busy) return;
    if (listening()) { this.sp++; stopListening(); this.idle(); return; }
    if (!canListen()) return this.noMic();
    hush(); this.sp++; this.silences = 0; this.$('oc-you').textContent = ''; this.hear();
  }

  blink() { const lids = document.getElementById('oc-lids'); if (!this.open || !lids) return; lids.style.display = ''; setTimeout(() => { lids.style.display = 'none'; }, 130); }

  tone(f, at, dur, vol = 0.08) { try { const AC = window.AudioContext || window.webkitAudioContext; const c = this.ac || (this.ac = new AC()); c.resume?.(); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(vol, c.currentTime + at); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur); o.connect(g).connect(c.destination); o.start(c.currentTime + at); o.stop(c.currentTime + at + dur + 0.02); } catch (e) { /* no sound on this device */ } }
  beep(on) { clearInterval(this.ringT); if (!on) return; const one = () => { this.tone(880, 0, 0.18); this.tone(1100, 0.22, 0.18); }; one(); this.ringT = setInterval(one, 1500); }
  chime() { this.tone(660, 0, 0.12); this.tone(990, 0.12, 0.2); }

  finish(hungUp) {
    const g = this.g, turns = this.history.filter((h) => h.who === 'kid').length;
    const pay = hungUp && turns < 2 ? 0 : 20 + this.stars * 10;
    this.close();
    if (pay && g.addMoney) { g.addMoney(pay); g.save?.(); g.ui?.toast?.(`¡Muy bien! ${this.stars ? '⭐'.repeat(this.stars) + ' ' : ''}+$${pay} for speaking Spanish`, 4); }
    try { localStorage.setItem('cw-octo-last', String(Date.now())); } catch (e) { /* storage is off */ }
  }

  close() {
    if (!this.open) return; this.open = false; this.beep(false); clearInterval(this.mouthT);
    this.sp++; stopListening(); hush();
    this.el.hidden = true; this.g.paused = !!this.wasPaused;
    try { this.g.sound?.ctx?.resume?.(); } catch (e) { /* no sound */ }
    document.getElementById('view')?.focus();
  }
}

// Who is playing: asked once, changed with the button beside the phone.
function askPlayer(game, then) {
  const el = document.createElement('div'); el.id = 'whoplays'; el.style.cssText = 'position:fixed;inset:0;z-index:62;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,14,30,.86)';
  el.innerHTML = '<div class="sign" style="padding:18px 20px;text-align:center;max-width:520px"><h2 style="font-family:var(--display);font-weight:400;margin:0 0 6px">¿Quién juega?</h2><p style="margin:0 0 12px">Who is playing?</p><div id="who-row" style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"></div></div>';
  const was = game.paused; game.paused = true;
  for (const p of PLAYERS) { const b = document.createElement('button'); b.className = 'btn go'; b.type = 'button'; b.textContent = p.label; b.dataset.id = p.id; b.onclick = () => { setPlayer(p.id); el.remove(); game.paused = was; then(p); }; el.querySelector('#who-row').appendChild(b); }
  document.body.appendChild(el);
}

// Switch it on: who is playing and a phone button. A mission's new words arrive on a chip WHILE it is played
// (nothing stops); when it is won there is a short bonus round of picture questions, and then Octoclank rings.
// ?cards=1 is the first way it was built: the words on cards before the mission starts, no bonus round.
const CARDS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cards') === '1';
function start(game) {
  const call = new OctoCall(game); window.__octoCall = call; const palabra = new Palabra(game); window.__palabra = palabra;
  const top = document.getElementById('topbtns');
  const who = document.createElement('button'); who.className = 'btn'; who.id = 'btn-who'; who.type = 'button';
  const use = (p) => { call.who = p; call.tracker = new Tracker(p.id); who.textContent = p.label; };
  who.onclick = () => { if (!call.open && !palabra.open) askPlayer(game, use); };
  const b = document.createElement('button'); b.className = 'btn'; b.id = 'btn-call'; b.type = 'button'; b.textContent = '📞 Octoclank';
  b.onclick = () => { if (!palabra.open) call.ring(); }; top?.prepend(b); top?.prepend(who);
  const p0 = player(); if (p0) use(p0); else { who.textContent = '👤'; const wait = setInterval(() => { if (game.mode === 'play' && !game.ui?.dialogOpen) { clearInterval(wait); if (!player()) askPlayer(game, use); } }, 500); }

  const vuelo = new AlVuelo(game); window.__vuelo = vuelo;
  let seen = (game.state?.done || []).length, lastActive = null, bonusAt = 0, callAt = 0;
  setInterval(() => {
    const now = Date.now();
    if (game.mode !== 'play' || !call.tracker || call.open || palabra.open || document.getElementById('whoplays')) { vuelo.hold(); return; }
    const act = game.missions?.active, id = act && !act.shift ? act.id : null, busy = !!(game.paused || game.ui?.dialogOpen);
    // a mission has just started: straight in. Its new words come to the child as they play
    if (id !== lastActive && !busy) { lastActive = id; bonusAt = callAt = 0; if (id && BANK[id]) { if (CARDS) palabra.start(id, call.tracker, call.who); else vuelo.begin(id, call.tracker, call.who, now); } return; }
    if (!id) { lastActive = null; vuelo.stop(); } else vuelo.tick(now, busy);
    const n = (game.state?.done || []).length;
    if (n < seen) seen = n;
    if (n > seen && !act && !busy) {
      seen = n;
      if (CARDS) setTimeout(() => { if (game.mode === 'play' && !game.missions?.active && !game.ui?.dialogOpen && !palabra.open) call.ring(); }, 5000);
      else bonusAt = now + 2500;
    }
    if (act) { bonusAt = callAt = 0; return; }      // off on the next mission already: leave them to it
    // a mission has just been won: the bonus round, and when that is put away, Octoclank rings
    if (bonusAt && now >= bonusAt && !busy) { bonusAt = 0; callAt = palabra.start(null, call.tracker, call.who, { bonus: true }) ? -1 : now + 2500; return; }
    if (callAt === -1) callAt = now + 3500;         // only reached once the bonus round has closed
    if (callAt > 0 && now >= callAt && !busy) { callAt = 0; call.ring(); }
  }, 700);
}

if (ON && typeof window !== 'undefined') { const wait = setInterval(() => { if (window.__cw) { clearInterval(wait); start(window.__cw); } }, 250); }
