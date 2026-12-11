// Spanish in Christian's World: the words, who knows which, and the "Palabra mágica" check.
//
// Roger, 11 Dec 2026: build what the research says works for 7- to 9-year-olds into the game, for both kids.
// The research (Center for Applied Linguistics; Andrä et al. 2020; the Welsh Government review; see agent.md):
//   - English every time makes a child wait for the English. So English FADES: a new word comes with its
//     English twice, then it is Spanish only, with an "English?" button for when they are stuck.
//   - Meaning should come from PICTURES, not translation: every question is answered by tapping a picture.
//   - RECALL beats hearing it again, at GROWING GAPS: a word got right comes back later each time; a word
//     missed comes straight back. Kept for each player in this browser.
//   - SAYING it aloud helps from about seven: a new word only counts after "I said it!".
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
  met() { return Object.keys(this.w).filter((k) => this.w[k].met > 0).length; }
  stars() { return Object.keys(this.w).filter((k) => (this.w[k].days || []).length >= 3).length; }
  // The words to ask now: met before, due, shakiest first. `from` is the list of missions whose words count.
  due(from, n, now = Date.now()) {
    return ALL.filter((w) => from.includes(w.mission) && this.of(w.es).met > 0 && this.of(w.es).due <= now)
      .sort((a, b) => this.of(a.es).box - this.of(b.es).box || this.of(a.es).due - this.of(b.es).due).slice(0, n);
  }
}

// --------------------------------------------------------------------------- voice --
let voice = null;
const pick = () => { const vs = window.speechSynthesis ? speechSynthesis.getVoices() : []; const rank = (v) => (/^es[-_](MX|US|419)/i.test(v.lang) ? 3 : /^es/i.test(v.lang) ? 2 : 0); voice = vs.filter((v) => rank(v) > 0).sort((a, b) => rank(b) - rank(a))[0] || null; };
if (typeof window !== 'undefined' && window.speechSynthesis) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }
export const spanishVoice = () => voice;
export function say(text, slow) { if (!voice) return false; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.rate = slow ? 0.6 : 0.85; speechSynthesis.speak(u); return true; } catch (e) { return false; } }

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

export class Palabra {
  constructor(game) {
    this.g = game; this.open = false;
    const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    const el = this.el = document.createElement('div'); el.id = 'palabra'; el.hidden = true;
    el.innerHTML = `<div class="card" role="dialog" aria-label="Palabra mágica">
      <h2 id="pm-title">Palabra mágica</h2>
      <div id="pm-pic" aria-hidden="true"></div><div id="pm-es" lang="es"></div><div id="pm-en"></div>
      <div id="pm-grid"></div>
      <div class="row">
        <button class="btn go" id="pm-said" type="button">🗣 I said it!</button>
        <button class="btn small" id="pm-again" type="button">🔊 Again</button>
        <button class="btn small" id="pm-eng" type="button">❓ English?</button>
        <button class="btn small" id="pm-skip" type="button">Skip</button>
      </div>
      <div id="pm-foot"></div></div>`;
    document.body.appendChild(el);
    const $ = (id) => document.getElementById(id); this.$ = $;
    $('pm-said').onclick = () => this.next();
    $('pm-again').onclick = () => this.cur && say(this.cur.spoken, true);
    $('pm-eng').onclick = () => { if (this.cur) $('pm-en').textContent = this.cur.w.en; };
    $('pm-skip').onclick = () => this.close(false);
    const eat = (e) => { if (this.open) e.stopImmediatePropagation(); };
    window.addEventListener('keydown', eat, true); window.addEventListener('keyup', eat, true);
  }

  // Build the run for a mission that is starting. Returns false if there is nothing to ask.
  start(mission, tracker, who) {
    if (this.open) return false;
    const fresh = wordsOf(mission).filter((w) => tracker.needsEnglish(w.es));
    const done = (this.g.state?.done || []).concat(mission);
    const ask = tracker.due(done, 2).filter((w) => !fresh.some((f) => f.es === w.es));
    this.steps = fresh.map((w) => ({ kind: 'learn', w })).concat(ask.map((w) => ({ kind: 'ask', w })));
    if (!this.steps.length) return false;
    this.t = tracker; this.who = who; this.i = -1; this.asked = ask.length; this.right = 0;
    this.open = true; this.wasPaused = this.g.paused; this.g.paused = true; this.g.input?.down?.clear?.();
    this.el.hidden = false; this.next(); return true;
  }

  next() {
    const $ = this.$; if (!this.open) return;
    const s = this.cur = this.steps[++this.i];
    if (!s) return this.close(true);
    $('pm-en').textContent = ''; $('pm-grid').innerHTML = '';
    $('pm-foot').textContent = `Palabras: ${this.t.met()} met · ⭐ ${this.t.stars()} learned`;
    if (s.kind === 'learn') {
      // a new word: the picture carries the meaning; English is there only the first two times
      const withEnglish = this.t.needsEnglish(s.w.es); this.t.meet(s.w.es);
      s.spoken = s.w.es; $('pm-title').textContent = 'Palabra nueva';
      $('pm-pic').textContent = s.w.pic; $('pm-pic').hidden = false; $('pm-es').textContent = s.w.es; if (withEnglish) $('pm-en').textContent = s.w.en;
      $('pm-said').hidden = false; $('pm-eng').hidden = withEnglish; $('pm-grid').hidden = true;
      this.el.dataset.step = 'learn:' + s.w.es;
    } else {
      // recall: Spanish only, spoken and written, answered by tapping a picture
      s.spoken = s.w.say === s.w.es ? `¿Cuál es «${s.w.es}»?` : `Toca ${s.w.say}`; $('pm-title').textContent = 'Escucha y toca';
      $('pm-pic').hidden = true; $('pm-es').textContent = s.spoken; $('pm-said').hidden = true; $('pm-eng').hidden = false;
      const grid = $('pm-grid'); grid.hidden = false; grid.className = this.who.choices === 3 ? 'three' : '';
      for (const c of choicesFor(s.w, this.who.choices)) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = c.pic; b.dataset.es = c.es; b.setAttribute('aria-label', 'picture');
        b.onclick = () => this.answer(b, c.es === s.w.es); grid.appendChild(b);
      }
      this.el.dataset.step = 'ask:' + s.w.es;
    }
    say(s.spoken, false);
  }

  answer(btn, right) {
    const s = this.cur; if (!s || s.answered) return;
    if (right) { s.answered = true; btn.classList.add('right'); if (!s.missed) this.right++; this.t.mark(s.w.es, !s.missed); this.g.sound?.coin?.(); setTimeout(() => this.next(), 700); }
    else { s.missed = true; btn.classList.add('wrong'); btn.disabled = true; say(s.spoken, true); }   // no telling off: hear it again, slower, and try another picture
  }

  close(finished) {
    if (!this.open) return; this.open = false; this.el.hidden = true; this.cur = null; this.g.paused = !!this.wasPaused;
    try { speechSynthesis?.cancel(); } catch (e) { /* not speaking */ }
    if (finished && this.asked && this.right === this.asked) { this.g.addMoney?.(50); this.g.save?.(); this.g.ui?.toast?.('¡Palabra mágica! +$50', 3); }
    document.getElementById('view')?.focus();
  }
}
