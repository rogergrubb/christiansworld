// The Spanish voice: the server side.
//
// Roger, 11 Dec 2026, after playing the trial: "Can you find a model that pronounces Spanish correctly?"
// The game was using whatever voice the browser happens to have, and on a device with no Spanish voice an
// English one reads the Spanish, which is gibberish. This asks a real speech model to say the text, with
// the LANGUAGE FORCED to Spanish (a lone word like "once", "pan" or "sol" is otherwise read as English),
// and sends the sound back. The game falls back to the browser's voice if this cannot answer.
//
// WHERE THE VOICE COMES FROM (first one that works wins; no key is ever in this file or this repo):
//   1. ELEVENLABS_API_KEY in this project's Vercel Environment Variables -> ElevenLabs directly.
//      ELEVENLABS_VOICE_ID picks the voice (a native Mexican or Latin American one from the account's
//      "My Voices"); with none set, the account's voices are searched for a Spanish one.
//   2. otherwise Vercel AI Gateway, signed in with the deployment's own short-lived token (no key at all),
//      trying SAY_GATEWAY_MODELS in order.
//   3. otherwise { fallback: true }, and the game uses the browser's own voice as before.
//
// GET  /api/say?t=<text>&l=es   short fixed words from the game's own word list (cached by the CDN)
// POST /api/say {text, lang}     Octoclank's live lines (never put in an address, never cached)
// GET  /api/say?selftest=1       which voices answer, as JSON;  &play=<n> to HEAR sample n
// NOTHING IS STORED HERE beyond a small in-memory cache of sounds already made.
'use strict';

const ALLOWED_HOSTS = /^(christiansworld\.app|www\.christiansworld\.app|christiansworld\.vercel\.app|christiansworld-[a-z0-9-]+\.vercel\.app|localhost(:\d+)?|127\.0\.0\.1(:\d+)?)$/;
const PER_IP = { n: 90, ms: 10 * 60 * 1000 };
const PER_DAY = 800;          // per warm server: a ceiling on cost if somebody hammers it
const MAX_GET = 48, MAX_POST = 220;
const SAMPLE = 'Hola, amigo. El niño tiene un perro rojo y once manzanas.';
// SEEN LIVE (11 Dec): on this account's free tier ElevenLabs Flash v2.5 answers (0.3 s), Gemini TTS is refused
// ("Free tier users do not have access"), and Fish's free voice answers but takes 2 s. So ElevenLabs goes first.
const GATEWAY_MODELS = 'elevenlabs/eleven-flash-v2.5,google/gemini-3.8-flash-tts,fish-audio/s3-pro-free';
const GATEWAY_URL = 'https://ai-gateway.vercel.sh/v4/ai/speech-model';
const XI = 'https://api.elevenlabs.io/v1';
const XI_LAST_RESORT = 'JBFqnCBsd6RMkjVDRZzb';       // the voice ElevenLabs' own API page uses in its example
const GATEWAY_XI_VOICE = 'hpp4J3VqNfWAUOO0d1Us';     // the voice Vercel's AI Gateway page uses in its example
const STYLE = {
  es: 'A warm, friendly teacher speaking clear, natural Mexican Spanish to a young child. Unhurried, every syllable clear.',
  en: 'A warm, friendly teacher speaking clear American English to a young child.',
};

const hits = new Map(); let day = { at: 0, n: 0 };
function limited(ip, now) {
  if (now - day.at > 24 * 3600 * 1000) day = { at: now, n: 0 };
  if (++day.n > PER_DAY) return true;
  const h = hits.get(ip) || { at: now, n: 0 };
  if (now - h.at > PER_IP.ms) { h.at = now; h.n = 0; }
  h.n++; hits.set(ip, h);
  if (hits.size > 5000) hits.clear();
  return h.n > PER_IP.n;
}

// Only what a voice can say: letters in any alphabet, digits, spaces and plain punctuation.
const clean = (s, max) => String(s == null ? '' : s).replace(/[«»"]/g, '').replace(/[^\p{L}\p{N} ¡!¿?.,;:'()-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const short = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);

function providers(req) {
  const out = [];
  const xi = process.env.ELEVENLABS_API_KEY;
  if (xi) out.push({ via: 'elevenlabs', model: process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5', key: xi });
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (token) for (const m of (process.env.SAY_GATEWAY_MODELS || GATEWAY_MODELS).split(',').map((x) => x.trim()).filter((x) => /^[a-z0-9-]+\/[A-Za-z0-9._:-]+$/.test(x)).slice(0, 5)) out.push({ via: 'gateway', model: m, token });
  return out;
}

async function call(url, opt, ms = 15000) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...opt, signal: ctl.signal }); } finally { clearTimeout(timer); }
}

// ElevenLabs: which voice. A voice named in the environment wins; otherwise look through the account's own
// voices for a Spanish one (Mexican or Latin American first); otherwise the example voice, which still
// speaks Spanish because the language is forced, only with less of a native sound.
let xiVoice = { at: 0, id: '', name: '' };
function rankVoice(v) {
  const l = v.labels || {}; const langs = Array.isArray(v.verified_languages) ? v.verified_languages : [];
  const text = `${l.language || ''} ${l.accent || ''} ${l.locale || ''}`.toLowerCase();
  let n = 0;
  if (/\bes\b|spanish|español/.test(text)) n += 3;
  if (/mexic|latin|es-mx|es-419|es-us|colombia/.test(text)) n += 2;
  for (const g of langs) { const t = `${g.language || ''} ${g.locale || ''} ${g.accent || ''}`.toLowerCase(); if (/\bes\b|spanish/.test(t)) n = Math.max(n, 1) + (/mexic|latin|es-mx|es-419|es-us/.test(t) ? 1 : 0); }
  return n;
}
async function elevenVoice(p, now) {
  if (process.env.ELEVENLABS_VOICE_ID) return { id: process.env.ELEVENLABS_VOICE_ID.trim(), name: 'chosen in the environment' };
  if (xiVoice.id && now - xiVoice.at < 3600 * 1000) return xiVoice;
  let pickd = { id: XI_LAST_RESORT, name: 'example voice (no Spanish voice found in the account)' };
  try {
    const r = await call(`${XI}/voices`, { headers: { 'xi-api-key': p.key } }, 6000);
    if (r.ok) { const best = ((await r.json()).voices || []).map((v) => ({ v, n: rankVoice(v) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]; if (best) pickd = { id: best.v.voice_id, name: short(best.v.name).slice(0, 60) }; }
  } catch (e) { /* keys can be limited to speech only: use the example voice */ }
  xiVoice = { at: now, ...pickd }; return xiVoice;
}
async function eleven(p, text, lang) {
  const voice = await elevenVoice(p, Date.now());
  const send = (body) => call(`${XI}/text-to-speech/${encodeURIComponent(voice.id)}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': p.key, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const body = { text, model_id: p.model };
  const forced = /flash_v2_5|turbo_v2_5/.test(p.model); if (forced) body.language_code = lang;   // only these models accept a forced language
  let r = await send(body);
  if (!r.ok && forced && (r.status === 400 || r.status === 422)) { delete body.language_code; r = await send(body); }
  if (!r.ok) { let why = ''; try { why = short(await r.text()); } catch (e) { /* no body */ } return { error: `voice ${r.status}`, status: r.status, why }; }
  return { buf: Buffer.from(await r.arrayBuffer()), voice: voice.name };
}

async function gateway(p, text, lang) {
  const body = { text, outputFormat: 'mp3', language: lang };
  if (/^google\//.test(p.model)) { body.voice = process.env.SAY_GEMINI_VOICE || 'Kore'; body.instructions = STYLE[lang]; body.outputFormat = 'wav'; }
  else if (/^elevenlabs\//.test(p.model)) body.voice = (process.env.ELEVENLABS_VOICE_ID || GATEWAY_XI_VOICE).trim();
  else if (/^openai\//.test(p.model)) { body.voice = 'nova'; body.instructions = STYLE[lang]; }
  const r = await call(GATEWAY_URL, { method: 'POST', headers: { authorization: `Bearer ${p.token}`, 'ai-gateway-protocol-version': '0.0.1', 'ai-speech-model-specification-version': '4', 'ai-model-id': p.model, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { let why = ''; try { why = short(await r.text()); } catch (e) { /* no body */ } return { error: `voice ${r.status}`, status: r.status, why }; }
  let j = null; try { j = await r.json(); } catch (e) { /* not json */ }
  const b64 = j && (typeof j.audio === 'string' ? j.audio : j.audio && (j.audio.base64 || j.audio.data));
  if (!b64) return { error: 'no sound in the answer', why: short(JSON.stringify(j || {})).slice(0, 200) };
  return { buf: Buffer.from(b64, 'base64'), warn: Array.isArray(j.warnings) && j.warnings.length ? short(JSON.stringify(j.warnings)) : '' };   // the gateway lists options a model ignored
}

function kind(buf) {
  if (!buf || buf.length < 64) return '';
  const head = buf.subarray(0, 4).toString('latin1');
  if (head === 'RIFF') return 'audio/wav';
  if (head === 'OggS') return 'audio/ogg';
  if (head === 'fLaC') return 'audio/flac';
  if (head.startsWith('ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  return '';
}

let tests = { at: 0, n: 0 };
const off = new Map();        // a voice that refused (no credit, no access): left alone for ten minutes
const made = new Map();       // sounds already made by this warm server
async function one(p, text, lang) {
  const t0 = Date.now(); let out;
  try { out = p.via === 'elevenlabs' ? await eleven(p, text, lang) : await gateway(p, text, lang); }
  catch (e) { out = { error: e && e.name === 'AbortError' ? 'timeout' : 'network' }; }
  if (out.buf) { const type = kind(out.buf); if (!type) out = { error: 'not a sound', why: `${out.buf.length} bytes` }; else out.type = type; }
  return { ...out, via: p.via, model: p.model, ms: Date.now() - t0 };
}
async function say(req, text, lang, now) {
  const key = `${lang}|${text}`; const hit = made.get(key); if (hit) return hit;
  const list = providers(req); if (!list.length) return { error: 'no voice set up' };
  let last = { error: 'no voice set up' };
  for (const p of list) {
    const id = `${p.via}:${p.model}`; if ((off.get(id) || 0) > now) { last = { error: 'voices are resting', via: p.via }; continue; }
    const out = await one(p, text, lang);
    if (out.buf) { if (made.size > 400) made.clear(); made.set(key, out); return out; }
    if ([401, 402, 403, 404].includes(out.status)) off.set(id, now + 10 * 60 * 1000);
    last = out;
  }
  return last;
}

async function handler(req, res) {
  const json = (code, obj) => { res.statusCode = code; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(obj)); };
  const sound = (out, cache) => { res.statusCode = 200; res.setHeader('content-type', out.type); res.setHeader('cache-control', cache); res.setHeader('x-say-via', `${out.via}:${out.model}`); res.end(out.buf); };
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const url = new URL(req.url, 'http://x'); const q = url.searchParams; const now = Date.now();
  const selftest = req.method === 'GET' && q.get('selftest') === '1';
  if (req.method !== 'GET' && req.method !== 'POST') return json(405, { error: 'GET or POST only' });
  if (!selftest) {
    let host = ''; try { host = new URL(req.headers.origin || req.headers.referer || '').host; } catch (e) { /* no origin */ }
    if (!ALLOWED_HOSTS.test(host)) return json(403, { error: 'not from the game' });
  }
  if (limited(ip, now)) return json(429, { fallback: true, error: 'slow down' });

  if (selftest) {
    if (now - tests.at > 10 * 60 * 1000) tests = { at: now, n: 0 };
    if (++tests.n > 8) return json(429, { fallback: true, error: 'slow down' });   // each self-test asks every voice, so it is rationed harder
    // Try every voice with the same sentence and say which answered. &play=<n> sends back sound n, to listen to.
    const list = providers(req); const n = Number(q.get('play'));
    if (Number.isInteger(n) && n >= 1 && n <= list.length) { const out = await one(list[n - 1], SAMPLE, 'es'); return out.buf ? sound(out, 'no-store') : json(200, { fallback: true, error: out.error, why: out.why, via: out.via, model: out.model }); }
    const tried = [];
    for (const p of list) { const o = await one(p, SAMPLE, 'es'); tried.push({ n: tried.length + 1, via: o.via, model: o.model, ok: !!o.buf, ms: o.ms, ...(o.buf ? { bytes: o.buf.length, type: o.type, ...(o.voice ? { voice: o.voice } : {}), ...(o.warn ? { warn: o.warn } : {}) } : { error: o.error, why: o.why }) }); }
    return json(200, { sample: SAMPLE, tried, fallback: !tried.some((t) => t.ok) });
  }

  let text = '', lang = 'es', cache = 'no-store';
  if (req.method === 'GET') { text = clean(q.get('t'), MAX_GET); lang = q.get('l') === 'en' ? 'en' : 'es'; cache = 'public, max-age=86400, s-maxage=2592000'; }
  else { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b && typeof b === 'object' ? b : {}; text = clean(b.text, MAX_POST); lang = b.lang === 'en' ? 'en' : 'es'; }
  if (!/\p{L}/u.test(text)) return json(400, { fallback: true, error: 'nothing to say' });

  const out = await say(req, text, lang, now);
  if (!out.buf) return json(200, { fallback: true, error: out.error, ...(out.via ? { via: out.via } : {}) });   // the reason is only shown to the self-test
  return sound(out, cache);
}

module.exports = handler;
module.exports._test = { clean, providers, rankVoice, kind, limited, ALLOWED_HOSTS, SAMPLE, MAX_GET, MAX_POST, reset() { off.clear(); made.clear(); hits.clear(); day = { at: 0, n: 0 }; tests = { at: 0, n: 0 }; xiVoice = { at: 0, id: '', name: '' }; } };
