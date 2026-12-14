/* Die verriegelte Weihnachtswerkstatt – Verbindung, Ton, Stimme, Zeichnungen */
const Q = new URLSearchParams(location.search);
const ROOM = (Q.get('raum') || 'wichtel-2026').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'wichtel-2026';
const ROLE = ({ eric: 'eric', lotte: 'lotte', hase: 'hase', leitung: 'leitung' })[(Q.get('r') || '').toLowerCase()] || 'tv';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function fmt(ms) { const neg = ms < 0, s = Math.floor(Math.abs(ms) / 1000); return (neg ? '−' : '') + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

/* ---------- Live-Verbindung ---------- */
const NET = { ws: null, open: false, roles: [], h: {} };
function connect(handlers) {
  NET.h = handlers; let retry = 0;
  const url = (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/api/room?id=' + ROOM + '&role=' + ROLE;
  const go = () => {
    let ws; try { ws = new WebSocket(url); } catch (e) { setTimeout(go, 2000); return; }
    NET.ws = ws;
    ws.onopen = () => { retry = 0; NET.open = true; handlers.status && handlers.status(true); };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'presence') { NET.roles = m.roles; handlers.presence && handlers.presence(m.roles); }
      else if (m.t === 'hello') { NET.roles = m.roles; handlers.presence && handlers.presence(m.roles); handlers.hello && handlers.hello(m.state); }
      else if (m.t === 'state') handlers.state && handlers.state(m.state);
      else if (m.t === 'msg') handlers.msg && handlers.msg(m.from, m.d || {});
    };
    ws.onclose = () => { if (NET.ws !== ws) return; NET.open = false; handlers.status && handlers.status(false); setTimeout(go, Math.min(5000, 400 * 2 ** retry++)); };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  };
  go();
  setInterval(() => { if (NET.open) try { NET.ws.send('{"t":"ping"}'); } catch (e) {} }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (!NET.ws || NET.ws.readyState > 1)) go(); });
}
const send = (to, d) => { if (NET.open) try { NET.ws.send(JSON.stringify({ t: 'msg', to, d })); return true; } catch (e) {} return false; };
const publish = s => { if (NET.open) try { NET.ws.send(JSON.stringify({ t: 'state', state: s })); } catch (e) {} };

/* ---------- Ton (im Browser erzeugt) ---------- */
const AU = { ctx: null, on: true };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AU.out = AU.ctx.createGain(); AU.out.connect(AU.ctx.destination);
    AU.fx = AU.ctx.createGain(); AU.fx.gain.value = .6; AU.fx.connect(AU.out);
    AU.mus = AU.ctx.createGain(); AU.mus.gain.value = .16; AU.mus.connect(AU.out);
    const b = AU.ctx.createBuffer(1, AU.ctx.sampleRate, AU.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.nb = b;
  } catch (e) { AU.ctx = null; }
}
const mf = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(f, t, d, o = {}) {
  const { type = 'sine', v = .3, a = .01, r = .1, dest = AU.fx, f2 = null, det = 0 } = o;
  const os = AU.ctx.createOscillator(), g = AU.ctx.createGain();
  os.type = type; os.frequency.setValueAtTime(f, t); if (f2) os.frequency.exponentialRampToValueAtTime(f2, t + d); os.detune.value = det;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, d - r)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  os.connect(g); g.connect(dest); os.start(t); os.stop(t + d + .05);
}
function noise(t, d, o = {}) {
  const { v = .3, f = 1000, q = 1, type = 'bandpass', a = .005, f2 = null, dest = AU.fx } = o;
  const s = AU.ctx.createBufferSource(), fl = AU.ctx.createBiquadFilter(), g = AU.ctx.createGain();
  s.buffer = AU.nb; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * .5); s.stop(t + d + .05);
}
const RND = Math.random;
const SFX = {
  find: t => [1568, 2093, 2637].forEach((f, i) => tone(f, t + i * .07, .5, { v: .14, r: .45, type: 'triangle' })),
  bell: t => { for (let i = 0; i < 14; i++) tone(3000 + RND() * 1800, t + i * .06, .16, { type: 'triangle', v: .05, r: .14 }); },
  whoosh: t => noise(t, .6, { v: .35, f: 300, f2: 3500, q: 1.2, a: .2 }),
  plopp: t => { tone(700, t, .12, { f2: 200, v: .35 }); tone(300, t + .14, .18, { f2: 900, v: .25 }); },
  boing: t => { tone(180, t, .45, { f2: 520, v: .3, type: 'triangle', r: .3 }); },
  ok: t => { tone(988, t, .5, { v: .2, r: .45 }); tone(1319, t + .1, .6, { v: .18, r: .5 }); },
  wrong: t => { tone(220, t, .25, { type: 'square', v: .06, f2: 160 }); tone(160, t + .2, .35, { type: 'square', v: .06, f2: 110 }); },
  fanfare: t => [[523, 0, .2], [659, .16, .2], [784, .32, .2], [1047, .48, 1]].forEach(([f, d, l]) => { tone(f, t + d, l, { type: 'sawtooth', v: .045, det: -6, r: l * .5 }); tone(f, t + d, l, { type: 'sawtooth', v: .045, det: 6, r: l * .5 }); }),
  gong: t => { tone(110, t, 3, { v: .4, r: 2.9 }); tone(166, t, 2.4, { v: .15, r: 2.3 }); tone(277, t, 1.6, { v: .08, r: 1.5 }); },
  tick: t => noise(t, .03, { v: .25, f: 3000, q: 4 }),
  pfiff: t => { tone(2400, t, .25, { v: .1, type: 'square', f2: 2600 }); tone(2400, t + .3, .5, { v: .1, type: 'square' }); },
  blubb: t => { for (let i = 0; i < 6; i++) tone(200 + RND() * 300, t + i * .09, .12, { f2: 600 + RND() * 400, v: .2 }); },
  pinsel: t => { for (let i = 0; i < 3; i++) noise(t + i * .22, .2, { v: .2, f: 1800, f2: 900, q: 1, a: .06 }); },
  klick: t => { noise(t, .04, { v: .5, f: 2500, q: 3 }); tone(1200, t, .06, { v: .1, type: 'square' }); },
  lock: t => { noise(t, .05, { v: .5, f: 2000, q: 2 }); noise(t + .18, .08, { v: .6, f: 1200, q: 2 }); tone(523, t + .3, .8, { v: .2, r: .7 }); tone(784, t + .4, 1, { v: .18, r: .9 }); },
  crack: t => { noise(t, .4, { v: .6, f: 3000, q: .7 }); noise(t + .1, .6, { v: .4, f: 900, f2: 300, type: 'lowpass' }); },
  rumms: t => { tone(90, t, .3, { f2: 40, v: .5 }); noise(t, .2, { v: .3, f: 500 }); },
  door: t => { tone(80, t, 1.2, { type: 'sawtooth', v: .08, f2: 60 }); noise(t, 1.2, { v: .2, f: 300, type: 'lowpass' }); SFX.bell(t + .6); },
  photo: t => { noise(t, .06, { v: .6, f: 4000, q: 1 }); noise(t + .09, .05, { v: .4, f: 2500, q: 1 }); }
};
function sfx(n) { if (!AU.ctx || !AU.on || !SFX[n]) return; try { SFX[n](AU.ctx.currentTime + .02); } catch (e) {} }
function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

/* Leise Spieluhr-Musik am Fernseher: Jingle Bells und Stille Nacht (gemeinfrei), in der letzten Minute schneller */
const MUSIC = { on: false, fast: false, t: 0 };
const TUNES = [
  { mel: (() => { const A = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5]];
      return A.concat([[76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2]], A, [[79, 1], [79, 1], [77, 1], [74, 1], [72, 4], [0, 4]]); })(),
    bass: [48, 48, 48, 48, 53, 48, 50, 55, 48, 48, 48, 48, 53, 48, 55, 48, 48], bar: 4, beat: .42 },
  { mel: [[67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6], [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 12], [0, 6]],
    bass: [48, 48, 43, 48, 53, 48, 53, 48, 43, 48, 48, 48, 48], bar: 12, beat: .28 }
];
/* Warmer Spieluhr-Klang: wenige weiche Obertöne, Tiefpass und etwas Hall statt reiner Sinustöne */
function musChain() {
  if (AU.mbus) return AU.mbus;
  const c = AU.ctx, lp = c.createBiquadFilter(), dry = c.createGain(), wet = c.createGain(), cv = c.createConvolver();
  lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = .5;
  const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  cv.buffer = ir; dry.gain.value = .8; wet.gain.value = .35;
  lp.connect(dry); lp.connect(cv); cv.connect(wet); dry.connect(AU.mus); wet.connect(AU.mus);
  AU.wave = c.createPeriodicWave(new Float32Array([0, 1, .28, .1, .04, .02]), new Float32Array(6));
  return AU.mbus = lp;
}
function mnote(f, t, d, v) {
  const c = AU.ctx, os = c.createOscillator(), g = c.createGain();
  os.setPeriodicWave(AU.wave); os.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  os.connect(g); g.connect(musChain()); os.start(t); os.stop(t + d + .05);
}
function musicStart() {
  if (!AU.ctx || MUSIC.on) return; musChain(); MUSIC.on = true; MUSIC.t = AU.ctx.currentTime + .3;
  let song = 0, n = 0, b = 0, x = 0;
  const loop = () => {
    if (!MUSIC.on) return;
    while (MUSIC.t < AU.ctx.currentTime + 1.5) {
      const T = TUNES[song], sp = MUSIC.fast ? .6 : 1, beat = T.beat * sp, [note, len] = T.mel[n];
      if (AU.on && note) mnote(mf(note - 5), MUSIC.t, 1.6, .16);
      if (AU.on && Math.abs(x % T.bar) < .001 && T.bass[b]) { mnote(mf(T.bass[b]), MUSIC.t, Math.min(3, T.bar * beat), .11); mnote(mf(T.bass[b] + 7), MUSIC.t + beat, Math.min(2.5, T.bar * beat), .06); }
      const step = len * beat; x += len; while (x >= T.bar * (b + 1) - .001) b++;
      MUSIC.t += step; n++;
      if (n >= T.mel.length) { n = 0; b = 0; x = 0; song = (song + 1) % TUNES.length; }
    }
    setTimeout(loop, 400);
  };
  loop();
}
function musicStop() { MUSIC.on = false; }
function duck(on) { try { if (AU.mus) AU.mus.gain.setTargetAtTime(on ? .05 : .16, AU.ctx.currentTime, .2); } catch (e) {} }

/* Knuts Stimme: beste deutsche Männerstimme, tief und gemütlich */
const TTS = { on: true, v: null };
function pickVoice() {
  const vs = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => /^de/i.test(v.lang));
  const sc = v => (/natural|online|neural/i.test(v.name) ? 4 : 0) + (/conrad|stefan|killian|florian|ralf|male|markus|bernd/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 1 : 0);
  vs.sort((a, b) => sc(b) - sc(a)); TTS.v = vs[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
/* Aufgenommene Knut-Sätze (ElevenLabs) zuerst, Browserstimme nur als Ersatz */
const KA = { el: null };
function knutClip(text) {
  if (typeof KMAP === 'undefined') return null;
  if (KMAP[text] !== undefined) return KMAP[text];
  if (/^„/.test(text)) return KMAP[/Echt jetzt\?$/.test(text) ? 'Echt jetzt?' : /Mutig\.$/.test(text) ? 'Mutig.' : 'Nein, das ist es nicht.'];
  return null;
}
function say(text) {
  if (!TTS.on) return;
  const id = knutClip(text);
  if (id != null) {
    try { if (KA.el) KA.el.pause(); const a = new Audio('k/' + id + '.mp3'); KA.el = a; duck(true); a.onended = a.onpause = () => duck(false); const p = a.play(); if (p && p.catch) p.catch(() => { duck(false); ttsSay(text); }); a.onerror = () => { duck(false); ttsSay(text); }; return; } catch (e) {}
  }
  ttsSay(text);
}
function ttsSay(text) {
  if (!window.speechSynthesis || !TTS.v) return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.voice = TTS.v; u.pitch = .75; u.rate = .98; speechSynthesis.speak(u); } catch (e) {}
}
function hush() { try { speechSynthesis.cancel(); } catch (e) {} if (KA.el) { try { KA.el.pause(); } catch (e) {} KA.el = null; } }

/* ---------- Zeichnungen ---------- */
const INK = '#1a1f36';
const GLYPH = {
  tree: '<path d="M50 6 L80 48 H64 L88 82 H12 L36 48 H20Z"/><rect x="43" y="82" width="14" height="12"/>',
  star: '<path d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 71 L22 92 L33 58 L5 38 L39 38Z"/>',
  bell: '<path d="M50 10 C30 10 26 32 26 50 L16 74 H84 L74 50 C74 32 70 10 50 10Z"/><circle cx="50" cy="84" r="8"/>',
  moon: '<path d="M64 8 A42 42 0 1 0 64 92 A34 34 0 1 1 64 8Z"/>',
  flake: '<g stroke-width="9" stroke-linecap="round" fill="none"><path d="M50 8 V92 M14 29 L86 71 M14 71 L86 29"/><path d="M38 14 L50 26 L62 14 M38 86 L50 74 L62 86"/></g>',
  heart: '<path d="M50 88 C8 58 10 20 33 16 C44 14 50 24 50 30 C50 24 56 14 67 16 C90 20 92 58 50 88Z"/>',
  tri: '<path d="M50 10 L92 86 H8Z"/>',
  ring: '<circle cx="50" cy="50" r="33" fill="none" stroke-width="14"/>',
  box: '<rect x="14" y="14" width="72" height="72" rx="8"/>'
};
const glyph = (n, c = '#eef2fb', cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${c}" stroke="${c}">${GLYPH[n]}</g></svg>`;
const ICON = {
  pinsel: `<path d="M22 84 L64 34" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M22 84 L64 34" stroke="#d9a066" stroke-width="9" stroke-linecap="round"/><path d="M60 26 l14 -14 q10 -6 12 6 l-14 18z" fill="#4d7cff" stroke="${INK}" stroke-width="5"/><path d="M78 50 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" fill="#f5c451"/>`,
  minze: `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M50 90 V40" fill="none"/><path d="M50 60 C20 62 14 34 26 22 C44 26 52 42 50 60Z" fill="#3fae6a"/><path d="M50 48 C80 50 88 22 74 12 C56 16 48 30 50 48Z" fill="#5fd3a0"/></g>`,
  farbe: `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><rect x="26" y="18" width="48" height="14" rx="4" fill="#9aa6bd"/><path d="M22 32 H78 V80 Q78 92 66 92 H34 Q22 92 22 80Z" fill="#fff3c4"/><path d="M26 54 H74 V80 Q74 88 66 88 H34 Q26 88 26 80Z" fill="#f5c451" stroke="none"/></g><circle cx="50" cy="66" r="30" fill="#f5c451" opacity=".25"/>`,
  schluessel: `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><circle cx="30" cy="50" r="20" fill="#c98a50"/><circle cx="30" cy="50" r="7" fill="#7a4a30"/><path d="M48 44 H90 V56 H82 V68 H72 V56 H48Z" fill="#c98a50"/></g>`
};
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${ICON[k]}</svg>`;
/* Knut im Eisblock: melt 0 = ganz eingefroren, 1 = frei */
function knutSvg(melt = 0, mood = 'grumpy') {
  const top = 30 + melt * 300, free = melt >= .99;
  const mouth = mood === 'happy' || free ? `<path d="M128 214 Q150 236 172 214" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` : `<path d="M130 222 Q150 212 170 222" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  let s = `<svg viewBox="0 0 300 340" aria-hidden="true"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M110 92 q-30 -40 -64 -48 M84 70 l-30 -2 M76 54 l-8 -26 M190 92 q30 -40 64 -48 M216 70 l30 -2 M224 54 l8 -26" fill="none" stroke-width="16"/>
    <path d="M110 92 q-30 -40 -64 -48 M84 70 l-30 -2 M76 54 l-8 -26 M190 92 q30 -40 64 -48 M216 70 l30 -2 M224 54 l8 -26" fill="none" stroke="#e2c493" stroke-width="8"/>
    <ellipse cx="92" cy="120" rx="30" ry="16" fill="#9a6440" transform="rotate(-25 92 120)"/><ellipse cx="208" cy="120" rx="30" ry="16" fill="#9a6440" transform="rotate(25 208 120)"/>
    <path d="M150 90 C210 90 222 150 214 200 C206 252 180 272 150 272 C120 272 94 252 86 200 C78 150 90 90 150 90Z" fill="#9a6440"/>
    <ellipse cx="150" cy="226" rx="46" ry="38" fill="#c89a70"/><ellipse cx="150" cy="196" rx="20" ry="15" fill="#4a2a1c"/>
    <path d="M110 150 l26 8 M190 150 l-26 8" stroke-width="7"/></g>
    <ellipse cx="124" cy="170" rx="8" ry="${free ? 10 : 6}" fill="${INK}"/><ellipse cx="176" cy="170" rx="8" ry="${free ? 10 : 6}" fill="${INK}"/>${mouth}
    <path d="M60 300 Q150 270 240 300 V340 H60Z" fill="#d7262e" stroke="${INK}" stroke-width="6"/>`;
  if (!free) s += `<g class="ice"><rect x="24" y="${top}" width="252" height="${330 - top}" rx="18" fill="#bfe6ff" opacity=".62" stroke="#eaf7ff" stroke-width="5"/>
    <path d="M50 ${top + 26} l40 -10 M220 ${top + 40} l30 -14 M60 ${top + 90} l22 -6" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    ${melt > .05 ? `<circle cx="70" cy="336" r="6" fill="#bfe6ff" class="drip"/><circle cx="230" cy="336" r="5" fill="#bfe6ff" class="drip d2"/>` : ''}</g>`;
  return s + '</svg>';
}
function chestSvg(open) {
  return `<svg viewBox="0 0 200 150" aria-hidden="true"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round">
    <rect x="16" y="58" width="168" height="84" rx="10" fill="#a0643c"/><path d="M16 84 H184" stroke-width="5"/>
    ${open ? '<path d="M16 58 L40 6 H160 L184 58Z" fill="#c98a50"/><ellipse cx="100" cy="58" rx="70" ry="16" fill="#fff3c4" opacity=".9"/>' : '<path d="M16 58 Q16 16 100 16 Q184 16 184 58Z" fill="#c98a50"/>'}
    <rect x="84" y="66" width="32" height="40" rx="6" fill="#f5c451"/><circle cx="100" cy="82" r="5" fill="${INK}"/></g></svg>`;
}

/* Glocken: gleicher Klang am Fernseher und am Handy */
function bellTone(i) { const b = BELLS.list[i]; if (!b || !AU.ctx || !AU.on) return; const t = AU.ctx.currentTime + .02; tone(mf(b.n), t, 1.4, { v: .28, a: .004, r: 1.3 }); tone(mf(b.n) * 2.76, t, .5, { v: .05, a: .002, r: .45 }); tone(mf(b.n) * 5.4, t, .25, { v: .02, a: .002, r: .2 }); }
function bellSvg(c) { return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 12 C32 12 28 34 28 52 L18 74 H82 L72 52 C72 34 68 12 50 12Z" fill="${c}" stroke="#0b1220" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="84" r="8" fill="${c}" stroke="#0b1220" stroke-width="5"/><path d="M38 30 Q42 22 50 21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>`; }
