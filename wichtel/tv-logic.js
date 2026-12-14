/* Fernseher als Gastgeber: hält den Spielstand, prüft Antworten, verteilt Gegenstände */
let S = null;
const LIVE = { holds: {}, holdSince: 0, sled: 0, shake: 0, blow: {}, share: null, drawn: false, lastProgress: Date.now() };
const MILESTONES = 10;
function fresh(cfg) {
  return {
    v: 4, phase: 'lobby', paused: false, resumeAt: 0, t0: 0, acc: 0, run: false, now: Date.now(), endMs: 0,
    cfg: Object.assign({ code: '', tea: 'FRISCH', autoHint: true, hunt: HUNT.word, huntWhere: HUNT.where }, cfg || {}), introN: 0, bellPos: 0, bellN: 0, bellHit: null,
    ready: { eric: false, lotte: false, hase: false },
    step: { eric: 'door', lotte: 'door', hase: 'door' },
    inv: { eric: [], lotte: [], hase: [] },
    notes: { eric: [], lotte: ['team'], hase: ['herbGlass'] },
    cipherOk: false, herbsOk: false, digits: {}, done: 0, melt: 0,
    knut: { t: KNUT.lobby[0], n: 0 }, feed: [], hint: {}, hintIdx: {}, share: null, fly: null, gongs: {}, nudged: {}, photo: 0, n: 0
  };
}
const plan = () => digitPlan(S.cfg.code);
function elapsed() { return S.acc + (S.run ? Date.now() - S.t0 : 0); }
function remaining() { return GAME_MIN * 60000 - elapsed(); }
let pushT = 0;
function push() { S.now = Date.now(); S.n++; publish(S); render(); }
function pushSoon() { clearTimeout(pushT); pushT = setTimeout(push, 120); }
function knut(t) { S.knut = { t, n: S.knut.n + 1 }; }
function feed(t) { S.feed.push({ t, at: Date.now() }); if (S.feed.length > 6) S.feed = S.feed.slice(-6); }
function milestone() { S.done++; S.melt = Math.min(.6, .6 * S.done / MILESTONES); LIVE.lastProgress = Date.now(); }
function giveDigit(role) { const p = plan(); S.digits[role] = p ? p[role] : '?'; sfx('fanfare'); }
function addItem(role, item) { if (!S.inv[role].includes(item)) S.inv[role].push(item); }
function moveItem(item, to) { PLAYERS.forEach(r => { S.inv[r] = S.inv[r].filter(x => x !== item); }); addItem(to, item); }

/* Einleitung in drei Bildern: Geschichte, die drei Rollen, die Spielregeln */
const INTRO = [['intro', 17500], ['introRoles', 13500], ['introRules', 13500]];
let introT = 0;
function startIntro() { if (S.phase !== 'lobby') return; S.phase = 'intro'; introStep(0); }
function introStep(i) {
  clearTimeout(introT); if (S.phase !== 'intro') return;
  if (i >= INTRO.length) return startDoor();
  S.introN = i; knut(KNUT[INTRO[i][0]]); push();
  introT = setTimeout(() => { if (!S.paused) introStep(i + 1); else introT = setTimeout(function w() { if (S.paused) introT = setTimeout(w, 500); else introStep(i + 1); }, 500); }, INTRO[i][1]);
}
function startDoor() { clearTimeout(introT); S.phase = 'door'; S.run = true; S.t0 = Date.now(); S.acc = 0; knut('Die Tür hat Wichtelschrift. Jeder von euch kennt ein Drittel davon.'); musicStart(); push(); }
function openDoor() {
  S.phase = 'mid'; S.step = { eric: 'sled', lotte: 'herbs', hase: 'tea' }; milestone(); knut(KNUT.doorOpen); sfx('door'); feed('Die Werkstatt-Tür ist offen.'); push();
}
function settle() {
  if (S.phase !== 'mid') return;
  const has = (r, i) => S.inv[r].includes(i);
  if (S.step.eric === 'shed' && has('eric', 'schluessel')) { S.step.eric = 'team'; knut(KNUT.shedOpen); sfx('lock'); }
  if (S.step.lotte === 'herbs' && S.herbsOk && has('lotte', 'minze')) { S.step.lotte = 'shake'; }
  if (PLAYERS.every(r => S.step[r] === 'done')) startBells();
}
/* Glockenspiel: Knut spielt vor, alle spielen gemeinsam nach. Ein falscher Ton und es geht von vorn los. */
let bellWrongAt = 0;
function startBells() {
  S.phase = 'bells'; S.step = { eric: 'bells', lotte: 'bells', hase: 'bells' }; S.bellPos = 0; S.bellHit = null;
  knut(KNUT.bellsStart); feed('Alle Rätsel gelöst. Jetzt das Glockenspiel!'); LIVE.lastProgress = Date.now();
  setTimeout(() => { if (S.phase === 'bells') playMelody(); }, 11000);
}
function onBell(from, b) {
  b = +b; const bell = BELLS.list[b]; if (S.phase !== 'bells' || !bell || bell.who !== from) return;
  S.bellN++; S.bellHit = { b, n: S.bellN };
  if (b === BELLS.seq[S.bellPos]) {
    S.bellPos++;
    if (S.bellPos >= BELLS.seq.length) { milestone(); knut(KNUT.bellsOk); sfx('fanfare'); feed('Die Glocken klingen wieder.'); S.phase = 'bellsDone'; setTimeout(startFinale, 6500); }
  } else {
    S.bellHit.bad = true; S.bellPos = 0; send(from, { k: 'wrong' });
    if (Date.now() - bellWrongAt > 6000) { bellWrongAt = Date.now(); knut(KNUT.bellsWrong); }
  }
  push();
}
function startFinale() {
  if (S.phase !== 'bellsDone' && S.phase !== 'bells') return;
  S.phase = 'finale'; S.step = { eric: 'blow', lotte: 'blow', hase: 'blow' }; knut(KNUT.finale); feed('Jetzt Knut auftauen!'); push();
}
function finish() {
  S.phase = 'code'; S.melt = 1; S.endMs = elapsed(); S.acc = S.endMs; S.run = false; MUSIC.fast = false;
  const p = plan(); if (p && p.len === 4) S.digits.knut = p.knut;
  knut(KNUT.free); sfx('crack'); setTimeout(() => sfx('fanfare'), 600); feed('Knut ist frei!'); push();
  setTimeout(() => { knut(KNUT.code); push(); }, 5000);
}
function wrong(role, extra) { send(role, { k: 'wrong' }); knut(pick(extra && RND() < .6 ? extra : KNUT.wrong)); pushSoon(); }
const WRONG = { eric: KNUT.wrongEric, lotte: KNUT.wrongLotte, hase: KNUT.wrongHase };

function onAnswer(role, step, v) {
  const p = plan();
  if (step === 'door' && S.phase === 'door' && !S.cipherOk) {
    if (norm(v) === norm(CIPHER.word)) { S.cipherOk = true; knut(KNUT.doorOk); sfx('ok'); feed(P[role].name + ' hat die Wichtelschrift geknackt.'); push(); }
    else wrong(role, WRONG[role]);
    return;
  }
  if (S.phase !== 'mid' || S.step[role] !== step) return;
  if (step === 'tea') {
    if (norm(v) && norm(v) === norm(S.cfg.tea)) { addItem('hase', 'minze'); S.step.hase = 'draw'; milestone(); knut(KNUT.minzeHase); sfx('find'); feed('Hase hat die echte Pfefferminze gefunden.'); }
    else return wrong(role, WRONG.hase);
  } else if (step === 'hunt') {
    if (norm(v) && norm(v) === norm(S.cfg.hunt)) { S.step.eric = 'shed'; milestone(); sfx('find'); feed('Eric hat Knuts Trainernotizen gefunden.'); }
    else return wrong(role, WRONG.eric);
  } else if (step === 'herbs') {
    const got = (Array.isArray(v) ? v : []).slice().sort().join('|');
    if (got === HERBS.ok.slice().sort().join('|')) { if (!S.herbsOk) milestone(); S.herbsOk = true; sfx('ok'); feed('Lotte kennt das Rezept.'); if (!S.inv.lotte.includes('minze')) knut(KNUT.herbsOk); }
    else return wrong(role, WRONG.lotte);
  } else if (step === 'team') {
    if (p && String(v).trim() === String(p.eric)) { S.step.eric = 'done'; giveDigit('eric'); milestone(); knut(KNUT.teamDone); feed('Eric hat seine Ziffer.'); }
    else return wrong(role, WRONG.eric);
  } else if (step === 'paint') {
    if (p && String(v).trim() === String(p.hase)) { S.step.hase = 'done'; giveDigit('hase'); milestone(); knut(KNUT.paintDone); feed('Hase hat ihre Ziffer.'); }
    else return wrong(role, WRONG.hase);
  }
  settle(); push();
}
function onDone(role, what) {
  if (S.phase !== 'mid') return;
  if (what === 'sled' && S.step.eric === 'sled') { addItem('eric', 'pinsel'); S.notes.eric.push('herbSnow'); S.step.eric = 'hunt'; setTimeout(() => { if (S.step.eric === 'hunt') { knut(KNUT.huntStart); push(); } }, 7500); S.gotPinsel = Date.now(); milestone(); knut(KNUT.sledDone); sfx('find'); feed('Eric hat im Schnee einen Zauberpinsel gefunden.'); }
  if (what === 'shake' && S.step.lotte === 'shake') { S.step.lotte = 'done'; addItem('lotte', 'farbe'); giveDigit('lotte'); milestone(); knut(KNUT.shakeDone); feed('Lottes Trank ist fertig.'); }
  settle(); push();
}
function onGive(from, item, to) {
  if (!ITEMS[item] || !S.inv[from] || !S.inv[from].includes(item) || !PLAYERS.includes(to) || to === from) return;
  if (ITEMS[item].to === to) {
    moveItem(item, to); S.fly = { item, from, to, n: (S.fly ? S.fly.n : 0) + 1 }; knut(pick(KNUT.sent)); sfx('whoosh');
    feed(`${P[from].name} hat ${P[to].name} ${({ pinsel: 'den', minze: 'die', farbe: 'die', schluessel: 'den' })[item]} ${ITEMS[item].name} geschickt.`);
    settle();
  } else { S.fly = { item, from, to, bounce: true, n: (S.fly ? S.fly.n : 0) + 1 }; send(from, { k: 'bounce' }); knut(pick(KNUT.bounce)); sfx('plopp'); }
  push();
}
function onGuess(role, v) {
  if (S.phase !== 'mid' || S.step.hase !== 'draw' || !S.inv.hase.includes('pinsel')) return;
  if (DRAW_WORD.ok.includes(norm(v))) {
    addItem('hase', 'schluessel'); S.step.hase = 'paint'; milestone(); knut(KNUT.drawDone); sfx('ok'); feed(`${P[role].name} hat Hases Schlüssel erraten.`); settle(); push();
  } else { send(role, { k: 'wrong' }); knut(pick(KNUT.guessWrong).replace('{g}', String(v).slice(0, 24))); pushSoon(); }
}
function giveHint(role) {
  let step = S.step[role]; if (!step || step === 'done') return;
  if (step === 'door' || step === 'blow' || step === 'bells') { PLAYERS.forEach(r => hintTo(r, step)); }
  else hintTo(role, step);
  push();
}
function hintTo(role, step) {
  const arr = HINTS[step]; if (!arr) return;
  const key = role + ':' + step, i = S.hintIdx[key] | 0; S.hintIdx[key] = i + 1;
  S.hint[role] = { t: arr[Math.min(i, arr.length - 1)], n: ((S.hint[role] && S.hint[role].n) | 0) + 1, step };
  feed('Tipp für ' + P[role].name + '.');
}
function pause() { if (S.paused || S.phase === 'lobby') return; S.paused = true; S.resumeAt = 0; if (S.run) { S.acc = elapsed(); S.run = false; S.wasRun = true; } knut(KNUT.pause); hush(); if (AU.ctx) AU.ctx.suspend(); push(); }
function resume() { if (!S.paused || S.resumeAt) return; S.resumeAt = Date.now() + 3000; push(); setTimeout(() => { S.paused = false; S.resumeAt = 0; if (S.wasRun) { S.run = true; S.t0 = Date.now(); S.wasRun = false; } if (AU.ctx) AU.ctx.resume(); push(); }, 3000); }

function onMsg(from, d) {
  if (!S || !d || typeof d !== 'object') return;
  if (from === 'leitung') return onGM(d);
  if (!PLAYERS.includes(from)) return;
  if (S.paused && d.k !== 'ready') return;
  switch (d.k) {
    case 'ready': S.ready[from] = true; feed(P[from].name + ' ist bereit.'); sfx('bell'); push(); break;
    case 'ans': onAnswer(from, d.step, d.v); break;
    case 'done': onDone(from, d.what); break;
    case 'give': onGive(from, d.item, d.to); break;
    case 'guess': onGuess(from, d.v); break;
    case 'hold': LIVE.holds[from] = d.on ? Date.now() : 0; break;
    case 'sled': LIVE.sled = Math.max(0, Math.min(1, +d.p || 0)); drawLive(); break;
    case 'shake': LIVE.shake = Math.max(0, Math.min(1, +d.p || 0)); drawLive(); break;
    case 'bell': onBell(from, d.b); break;
    case 'replay': if (S.phase === 'bells') playMelody(); break;
    case 'blow': LIVE.blow[from] = { l: Math.max(0, Math.min(1, +d.l || 0)), at: Date.now() }; break;
    case 'draw': if (S.step.hase === 'draw' && from === 'hase') { drawStroke(d); if (!LIVE.drawn) { LIVE.drawn = true; knut(KNUT.drawStart); pushSoon(); } } break;
    case 'share': onShare(from, d); break;
  }
}
function onShare(from, d) {
  const img = typeof d.img === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.img) && d.img.length < 500000 ? d.img : null;
  LIVE.share = { role: from, kind: String(d.kind || ''), id: String(d.id || ''), img, at: Date.now() };
  S.share = { role: from, kind: LIVE.share.kind, n: ((S.share && S.share.n) | 0) + 1 }; sfx('klick'); push();
}
function onGM(d) {
  switch (d.a) {
    case 'cfg': S.cfg = { code: String(d.code || '').replace(/\D/g, '').slice(0, 4), tea: String(d.tea || 'FRISCH').slice(0, 30), autoHint: d.autoHint !== false, hunt: String(d.hunt || HUNT.word).slice(0, 30), huntWhere: String(d.huntWhere || HUNT.where).slice(0, 160) }; push(); break;
    case 'start': if (S.phase === 'lobby') startIntro(); else if (S.phase === 'intro') introStep(S.introN + 1); break;
    case 'pause': pause(); break;
    case 'resume': resume(); break;
    case 'hint': if (PLAYERS.includes(d.role)) giveHint(d.role); break;
    case 'give': if (ITEMS[d.item]) { moveItem(d.item, ITEMS[d.item].to); S.fly = { item: d.item, from: 'knut', to: ITEMS[d.item].to, n: (S.fly ? S.fly.n : 0) + 1 }; feed('Die Spielleitung hat ' + ITEMS[d.item].name + ' zugestellt.'); settle(); push(); } break;
    case 'skip': skip(d.role); break;
    case 'photo': startPhoto(); break;
    case 'reset': hush(); clearTimeout(introT); MUSIC.fast = false; S = fresh(S.cfg); Object.assign(LIVE, { holds: {}, sled: 0, shake: 0, blow: {}, share: null, drawn: false }); clearDrawing(); push(); break;
  }
}
function skip(role) {
  if (S.phase === 'intro') return startDoor();
  if (S.phase === 'door') { if (!S.cipherOk) { S.cipherOk = true; push(); } else openDoor(); return; }
  if (S.phase === 'bells' || S.phase === 'bellsDone') { if (S.phase === 'bells') milestone(); S.phase = 'bellsDone'; return startFinale(); }
  if (S.phase === 'finale') return finish();
  if (S.phase !== 'mid' || !PLAYERS.includes(role)) return;
  const st = S.step[role], p = plan();
  if (st === 'sled') return onDone('eric', 'sled');
  if (st === 'hunt') return onAnswer('eric', 'hunt', S.cfg.hunt);
  if (st === 'shed') { moveItem('schluessel', 'eric'); settle(); return push(); }
  if (st === 'team') return onAnswer('eric', 'team', p ? p.eric : '');
  if (st === 'herbs') { if (!S.herbsOk) { S.herbsOk = true; milestone(); } moveItem('minze', 'lotte'); settle(); return push(); }
  if (st === 'shake') return onDone('lotte', 'shake');
  if (st === 'tea') return onAnswer('hase', 'tea', S.cfg.tea);
  if (st === 'draw') { moveItem('pinsel', 'hase'); return onGuess('eric', DRAW_WORD.ok[0]); }
  if (st === 'paint') { moveItem('farbe', 'hase'); return onAnswer('hase', 'paint', p ? p.hase : ''); }
}

/* Takt: Tür halten, Pusten, Gong, Überstunden, Anstupser */
let lastTick = Date.now(), lastSec = -1;
function tick() {
  const now = Date.now(), dt = (now - lastTick) / 1000; lastTick = now;
  if (!S || S.paused) return;
  if (S.phase === 'door' && S.cipherOk) {
    const all = PLAYERS.every(r => LIVE.holds[r] && now - LIVE.holds[r] < 15000);
    if (all) { if (!LIVE.holdSince) LIVE.holdSince = now; if (now - LIVE.holdSince > 2500) { LIVE.holdSince = 0; openDoor(); } } else LIVE.holdSince = 0;
  }
  if (S.phase === 'finale') {
    const lv = PLAYERS.map(r => LIVE.blow[r] && now - LIVE.blow[r].at < 700 ? LIVE.blow[r].l : 0);
    const all3 = lv.every(x => x > .15), sum = lv.reduce((a, b) => a + b, 0);
    /* Jeder Puster taut mit, gemeinsam geht es deutlich schneller */
    S.melt = Math.min(1, S.melt + dt * (.05 * sum + (all3 ? .06 : 0)));
    if (S.melt >= 1) finish();
  }
  if (S.phase === 'lobby' && PLAYERS.every(r => S.ready[r]) && TV.armed) { if (!LIVE.autoAt) LIVE.autoAt = now + 3500; else if (now > LIVE.autoAt) { LIVE.autoAt = 0; startIntro(); } } else LIVE.autoAt = 0;
  if (S.run) {
    const rem = remaining(), sec = Math.floor(rem / 1000);
    if (rem <= 20 * 60000 && !S.gongs.t20) { S.gongs.t20 = 1; sfx('gong'); knut(KNUT.t20); push(); }
    if (rem <= 10 * 60000 && !S.gongs.t10) { S.gongs.t10 = 1; sfx('gong'); knut(KNUT.t10); push(); }
    if (rem <= 60000 && rem > 0) { MUSIC.fast = true; if (sec !== lastSec) sfx('tick'); if (!S.gongs.t1) { S.gongs.t1 = 1; knut(KNUT.t1); push(); } }
    if (rem <= 0) {
      MUSIC.fast = false; const slot = Math.floor(-rem / 120000);
      if (S.gongs.over !== slot) { S.gongs.over = slot; sfx('gong'); knut(pick(KNUT.over)); if (S.cfg.autoHint) PLAYERS.forEach(r => { const st = S.step[r]; if (st && st !== 'done' && HINTS[st]) hintTo(r, st); }); push(); }
    }
    lastSec = sec;
    if (S.phase === 'mid') {
      if (S.inv.eric.includes('pinsel') && S.gotPinsel && now - S.gotPinsel > 50000 && !S.nudged.pinsel) { S.nudged.pinsel = 1; knut(KNUT.pinselEric); push(); }
      if (now - LIVE.lastProgress > 180000) { LIVE.lastProgress = now; knut(pick(KNUT.idle)); push(); }
    }
  }
  if (S.phase === 'finale' && now - (S._pushedMelt || 0) > 700) { S._pushedMelt = now; push(); }
  drawLive();
}
