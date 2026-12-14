/* Fernseher: Darstellung, Malfläche, fliegende Gegenstände, Siegerfoto */
const TV = { bellN: 0, melT: 0, armed: false, knutN: -1, stageKey: '', flyN: 0, shareT: 0, meltDrawn: -1 };
const playerUrl = r => location.origin + location.pathname + '?r=' + r + (ROOM !== 'wichtel-2026' ? '&raum=' + ROOM : '');
function qrSvg(text) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { return ''; } }
function statusOf(r) {
  const st = S.step[r], has = i => S.inv[r].includes(i);
  if (S.phase === 'lobby') return S.ready[r] ? 'bereit' : (NET.roles.includes(r) ? 'verbunden, noch nicht bereit' : 'noch nicht da');
  const w = waitFor(S, r); if (w) return '⟵ wartet auf ' + w.what + ' von ' + P[w.from].name;
  if (st === 'hunt') return 'sucht Knuts Trainernotizen im echten Wohnzimmer';
  if (st === 'done') return 'fertig, hilft den anderen';
  return STEP_TITLE[st] || '';
}
function renderCards() {
  if (!S) return;
  $('cards').innerHTML = PLAYERS.map(r => `<div class="pc ${S.phase === 'mid' ? (waitFor(S, r) ? 'wait' : S.step[r] === 'done' ? 'fin' : 'act') : ''}" id="card-${r}" style="--c:${P[r].color}">
    <div class="pcTop"><span class="dot ${NET.roles.includes(r) ? 'on' : ''}"></span><b>${P[r].name}</b><span class="pcT">${P[r].title}</span>${S.digits[r] != null ? `<span class="pcD">${esc(S.digits[r])}</span>` : ''}</div>
    <div class="pcS">${esc(statusOf(r))}</div><div class="pcI">${S.inv[r].map(i => `<span title="${ITEMS[i].name}">${icon(i)}</span>`).join('')}</div></div>`).join('');
}
function renderSlots() {
  const p = plan(), order = p ? p.order : ['eric', 'lotte', 'hase', 'knut'], showOrder = S.phase === 'code' || S.phase === 'photo' || !p || p.len === 4;
  const roles = showOrder ? order : ['eric', 'lotte', 'hase'];
  $('slots').innerHTML = roles.map(r => `<div class="slot ${S.digits[r] != null ? 'got' : ''}"><b>${S.digits[r] != null ? esc(S.digits[r]) : '?'}</b><span>${r === 'knut' ? 'Knut' : P[r].name}</span></div>`).join('');
  $('chestArt').innerHTML = chestSvg(S.phase === 'code' || S.phase === 'photo');
  $('feed').innerHTML = S.feed.slice(-4).reverse().map(f => `<li>${esc(f.t)}</li>`).join('');
}
function laneHtml(r) {
  const st = S.step[r], has = i => S.inv[r].includes(i);
  let vis = '';
  if (st === 'sled') vis = `<div class="bar"><i id="lvSled"></i></div>`;
  else if (st === 'shake') vis = `<div class="bar"><i id="lvShake"></i></div>`;
  else if (st === 'done') vis = `<div class="laneOk">Ziffer gefunden</div>`;
  return `<div class="lane ${waitFor(S, r) ? 'wait' : ''}" style="--c:${P[r].color}"><b>${P[r].name}</b><span>${esc(statusOf(r))}</span>${vis}</div>`;
}
function stageHtml() {
  const ph = S.phase;
  if (ph === 'lobby') return `<div class="lobby"><h1>Die verriegelte Weihnachtswerkstatt</h1><p>Scannt den Code aus eurem Brief. Oder diesen hier.</p>
    <div class="qrs">${PLAYERS.map(r => `<div class="qr" style="--c:${P[r].color}">${qrSvg(playerUrl(r))}<b>${P[r].name}</b><span>${S.ready[r] ? 'bereit' : P[r].title}</span></div>`).join('')}</div>
    ${TV.armed ? '<p class="small">Das Spiel startet, sobald alle drei bereit sind.</p>' : ''}</div>`;
  if (ph === 'intro' && !S.introN) return `<div class="intro"><svg viewBox="0 0 400 300" aria-hidden="true"><rect x="110" y="40" width="180" height="250" rx="90" fill="#7a4a30" stroke="${INK}" stroke-width="8"/><path d="M200 40 V290" stroke="${INK}" stroke-width="6"/><rect x="170" y="150" width="60" height="70" rx="10" fill="#f5c451" stroke="${INK}" stroke-width="6"/><path d="M185 150 v-22 a15 15 0 0 1 30 0 v22" fill="none" stroke="${INK}" stroke-width="8"/><circle cx="200" cy="180" r="7" fill="${INK}"/></svg><p>${esc(KNUT.intro)}</p></div>`;
  if (ph === 'intro' && S.introN === 1) return `<div class="introRoles"><h2>Eure Rollen heute Abend</h2><div class="roles">${PLAYERS.map((r, i) => `<div class="role" style="--c:${P[r].color};animation-delay:${1.5 + i * 3.2}s"><b>${P[r].name}</b><span>${P[r].title}</span>${icon(({ eric: 'schluessel', lotte: 'minze', hase: 'pinsel' })[r], 'roleIco')}</div>`).join('')}</div></div>`;
  if (ph === 'intro' && S.introN === 2) return `<div class="introRules"><h2>So funktioniert's</h2><ol><li><b>Jeder sieht etwas anderes.</b> Lest euch eure Hinweise vor.</li><li><b>Gegenstände verschicken:</b> unten auf dem Handy antippen.</li><li><b>Hier am Fernseher</b> seht ihr, wer gerade auf wen wartet.</li></ol><p class="small">Knut hat Zeit. Ihr habt dreißig Minuten.</p></div>`;
  if (ph === 'bells' || ph === 'bellsDone') return `<div class="bellsTv"><h2>${ph === 'bellsDone' ? 'Die Glocken klingen wieder!' : 'Spielt Knuts Melodie nach!'}</h2>
    <div class="bellRow">${BELLS.list.map((b, i) => `<div class="bellTv" id="bt-${i}" style="--b:${b.hex}">${bellSvg(b.hex)}<span>${b.c}</span></div>`).join('')}</div>
    <div class="bellDots">${BELLS.seq.map((_, i) => `<i class="${i < S.bellPos || ph === 'bellsDone' ? 'on' : ''}"></i>`).join('')}</div>
    <p class="small">Jeder hat zwei Glocken auf dem Handy. Die Melodie wechselt zwischen euch.</p></div>`;
  if (ph === 'door') {
    const g = CIPHER.word.split('').map(ch => glyph(CIPHER.map[ch], '#fff3c4')).join('');
    return `<div class="door"><h2>An der Tür steht in Wichtelschrift:</h2><div class="glyphs">${g}</div>
      ${S.cipherOk ? `<h2>Jetzt alle drei gleichzeitig halten!</h2><div class="hands">${PLAYERS.map(r => `<div class="hand" id="hd-${r}" style="--c:${P[r].color}"><span>${P[r].name}</span></div>`).join('')}</div><div class="bar big"><i id="lvHold"></i></div>` : '<p>Tippt das Lösungswort auf einem eurer Handys ein.</p>'}</div>`;
  }
  if (ph === 'mid') {
    const drawing = S.step.hase === 'draw' && S.inv.hase.includes('pinsel');
    return `<div class="mid ${drawing ? 'drawing' : ''}"><div class="lanes">${PLAYERS.map(laneHtml).join('')}</div>${drawing ? '<h2 class="drawH">Hase malt. Was ist das? Ratet auf euren Handys!</h2>' : '<div class="scene">' + knutSvgSmallScene() + '</div>'}</div>`;
  }
  if (ph === 'finale') return `<div class="fin"><div id="finKnut">${knutSvg(S.melt)}</div><div class="meters">${PLAYERS.map(r => `<div class="meter" style="--c:${P[r].color}"><i id="bm-${r}"></i><span>${P[r].name}</span></div>`).join('')}</div><h2>Pustet alle drei gleichzeitig!</h2></div>`;
  if (ph === 'code') {
    const p = plan(); if (!p) return `<div class="code"><h2>Knut ist frei!</h2><p>Der Code fehlt noch. Bitte in der Spielleitung eintragen.</p></div>`;
    return `<div class="code"><div id="finKnut" class="small">${knutSvg(1, 'happy')}</div><h2>Der Code für die Kiste</h2><div class="digits">${p.order.map(r => `<div><b>${esc(S.digits[r] != null ? S.digits[r] : '?')}</b><span>${r === 'knut' ? 'Knut' : P[r].name}</span></div>`).join('')}</div>
      ${p.len === 3 ? '<p>Im Eis stand die Reihenfolge: ' + p.order.map(r => P[r].name).join(' · ') + '</p>' : ''}<p class="go">Öffnet die Kiste!</p><p class="small">Zeit: ${fmt(S.endMs)}</p></div>`;
  }
  if (ph === 'photo') return `<div class="photo"><video id="cam" playsinline muted></video><canvas id="shot" hidden></canvas><div id="camCount"></div><div id="camMsg"></div><a id="dl" class="btn" hidden download="Weihnachtswerkstatt-2026.jpg">Foto speichern</a></div>`;
  return '';
}
function knutSvgSmallScene() {
  return `<svg viewBox="0 0 600 200" aria-hidden="true"><rect x="0" y="150" width="600" height="50" fill="#dde7fa"/><g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
    <path d="M60 150 V70 L150 20 L240 70 V150Z" fill="#7a4a30"/><rect x="125" y="95" width="50" height="55" fill="#ffc46b"/>
    <path d="M330 150 L380 60 L430 150Z M360 150 L410 80 L460 150Z" fill="#2f8a4f"/><rect x="480" y="110" width="70" height="40" rx="6" fill="#d7262e"/></g></svg>`;
}
function renderShare() {
  const sh = LIVE.share, el = $('shareOv');
  if (!sh || Date.now() - sh.at > 30000 || !['mid', 'door'].includes(S.phase)) { el.hidden = true; return; }
  let body = '';
  if (sh.img) body = `<img src="${sh.img}" alt="Geteiltes Bild von ${P[sh.role].name}">`;
  else if (sh.kind === 'key') body = `<div class="key">${CIPHER.keys[sh.role].map(l => `<div>${glyph(CIPHER.map[l], '#fff3c4')}<b>${l}</b></div>`).join('')}</div>`;
  else if (sh.kind === 'note' && NOTES[sh.id]) body = `<p>${esc(NOTES[sh.id])}</p>`;
  else if (sh.kind === 'team') { const n = teamNumbers(plan() ? plan().eric : 7); body = `<div class="team">${TEAM.names.map(x => `<div><b>${n[x]}</b><span>${x}</span></div>`).join('')}</div><ul>${TEAM.clues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`; }
  else if (sh.kind === 'herbs') body = `<p>${HERBS.list.join(' · ')}</p><ul>${HERBS.clues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;
  else return;
  el.innerHTML = `<div class="shTop" style="--c:${P[sh.role].color}">${P[sh.role].name} zeigt euch:</div>${body}`; el.hidden = false;
  clearTimeout(TV.shareT); TV.shareT = setTimeout(renderShare, 30500);
}
function render() {
  if (!S || ROLE !== 'tv') return;
  document.body.dataset.phase = S.phase;
  const key = [S.phase, S.introN, S.bellPos, S.cipherOk, S.step.eric, S.step.lotte, S.step.hase, S.herbsOk, PLAYERS.map(r => S.inv[r].join()).join('/'), S.cfg.code, TV.armed, PLAYERS.map(r => S.ready[r]).join(), NET.roles.length].join('|');
  if (key !== TV.stageKey) { TV.stageKey = key; $('stage').innerHTML = stageHtml(); $('drawWrap').hidden = !(S.phase === 'mid' && S.step.hase === 'draw' && S.inv.hase.includes('pinsel')); if (S.phase === 'photo') runPhoto(); }
  renderCards(); renderSlots(); renderShare();
  if (S.phase !== 'finale' && S.phase !== 'code' && Math.abs(S.melt - TV.meltDrawn) > .01) { $('knutArt').innerHTML = knutSvg(S.melt); TV.meltDrawn = S.melt; }
  if (S.knut.n !== TV.knutN) { const first = TV.knutN < 0; TV.knutN = S.knut.n; const b = $('bubble'); b.textContent = S.knut.t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); if (!first && S.phase !== 'lobby') { hush(); say(S.knut.t); } }
  if (S.bellHit && S.bellHit.n !== TV.bellN) { TV.bellN = S.bellHit.n; bellTone(S.bellHit.b); flashBell(S.bellHit.b, S.bellHit.bad); }
  if (S.fly && S.fly.n !== TV.flyN) { const first = TV.flyN === 0 && S.fly.n > 1; TV.flyN = S.fly.n; if (!first) fly(S.fly); }
  const pv = $('pauseOv'); pv.hidden = !S.paused;
  if (S.paused) $('pauseTxt').textContent = S.resumeAt ? 'Gleich geht es weiter …' : KNUT.pause;
  $('tvSetup').hidden = S.phase !== 'lobby';
}
function drawLive() {
  if (!S) return;
  const now = Date.now(), set = (id, v) => { const e = $(id); if (e) e.style.width = Math.round(v * 100) + '%'; };
  set('lvSled', LIVE.sled); set('lvShake', LIVE.shake);
  if (S.phase === 'door' && S.cipherOk) { PLAYERS.forEach(r => { const e = $('hd-' + r); if (e) e.classList.toggle('on', !!(LIVE.holds[r] && now - LIVE.holds[r] < 15000)); }); set('lvHold', LIVE.holdSince ? Math.min(1, (now - LIVE.holdSince) / 2500) : 0); }
  if (S.phase === 'finale') {
    PLAYERS.forEach(r => set('bm-' + r, LIVE.blow[r] && now - LIVE.blow[r].at < 700 ? LIVE.blow[r].l : 0));
    if (Math.abs(S.melt - TV.meltDrawn) > .02) { const k = $('finKnut'); if (k) k.innerHTML = knutSvg(S.melt); TV.meltDrawn = S.melt; }
  }
}
function updateTimer() {
  if (!S) return;
  const t = $('timer'), rem = S.phase === 'lobby' || S.phase === 'intro' ? GAME_MIN * 60000 : (S.phase === 'code' || S.phase === 'photo' ? GAME_MIN * 60000 - S.endMs : remaining());
  t.textContent = fmt(rem); t.className = rem <= 0 ? 'over' : rem <= 60000 ? 'last' : rem <= 600000 ? 'warn' : '';
  if (S.resumeAt) $('pauseTxt').textContent = 'Weiter in ' + Math.max(1, Math.ceil((S.resumeAt - Date.now()) / 1000));
}
/* Malfläche: Striche kommen normiert (0..1) von Hases Handy */
const DCV = { cv: null, ctx: null };
function drawStroke(d) {
  if (!DCV.ctx) { DCV.cv = $('drawCv'); DCV.ctx = DCV.cv.getContext('2d'); }
  const c = DCV.ctx, W = DCV.cv.width, H = DCV.cv.height;
  if (d.clear) { c.clearRect(0, 0, W, H); return; }
  const p = Array.isArray(d.seg) ? d.seg : []; if (p.length < 4) return;
  c.strokeStyle = /^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#1a1f36'; c.lineWidth = Math.max(2, Math.min(30, +d.w || 8)) * W / 600; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(p[0] * W, p[1] * H); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * W, p[i + 1] * H); c.stroke();
}
function clearDrawing() { drawStroke({ clear: true }); }
/* Gegenstand fliegt von Karte zu Karte (oder prallt zurück) */
function fly(f) {
  const from = f.from === 'knut' ? $('knutBox') : $('card-' + f.from), to = $('card-' + f.to); if (!from || !to) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), el = document.createElement('div');
  el.className = 'flyer'; el.innerHTML = icon(f.item); document.body.appendChild(el);
  const x0 = a.left + a.width / 2 - 60, y0 = a.top + a.height / 2 - 60, x1 = b.left + b.width / 2 - 60, y1 = b.top + b.height / 2 - 60;
  const kf = f.bounce ? [{ transform: `translate(${x0}px,${y0}px) scale(.6)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 200}px) scale(1.3) rotate(180deg)` }, { transform: `translate(${x1}px,${y1}px) scale(1)` }, { transform: `translate(${x0}px,${y0}px) scale(.6) rotate(360deg)` }]
    : [{ transform: `translate(${x0}px,${y0}px) scale(.6)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 220}px) scale(1.4) rotate(200deg)` }, { transform: `translate(${x1}px,${y1}px) scale(.9) rotate(360deg)` }];
  const an = el.animate(kf, { duration: f.bounce ? 2200 : 1500, easing: 'ease-in-out' });
  an.onfinish = () => { el.remove(); if (!f.bounce) { to.classList.add('got'); setTimeout(() => to.classList.remove('got'), 900); sfx('boing'); } };
}
/* Siegerfoto mit der Laptop-Kamera, bleibt nur auf diesem Gerät */
let camStream = null;
function startPhoto() { if (S.phase !== 'code' && S.phase !== 'photo') return; S.phase = 'photo'; knut(KNUT.photo); push(); }
async function runPhoto() {
  const v = $('cam'), msg = $('camMsg');
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false }); }
  catch (e) { msg.textContent = 'Die Kamera ist nicht erlaubt. Bitte im Browser freigeben und in der Spielleitung nochmal „Siegerfoto“ tippen.'; S.phase = 'code'; TV.stageKey = ''; return; }
  v.srcObject = camStream; try { await v.play(); } catch (e) {}
  for (const n of [3, 2, 1]) { $('camCount').textContent = n; sfx('tick'); await sleep(1000); }
  $('camCount').textContent = ''; sfx('photo');
  const cv = $('shot'), W = 1280, H = 720; cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.drawImage(v, 0, 0, W, H); camStream.getTracks().forEach(t => t.stop());
  c.lineWidth = 24; c.strokeStyle = '#ff6a1f'; c.strokeRect(12, 12, W - 24, H - 24);
  c.fillStyle = 'rgba(11,18,32,.86)'; c.fillRect(24, H - 150, W - 48, 126);
  c.fillStyle = '#fff3c4'; c.font = '800 46px Outfit, sans-serif'; c.fillText('Die Weihnachtswerkstatt ist offen!', 56, H - 92);
  c.fillStyle = '#eef2fb'; c.font = '600 30px Outfit, sans-serif'; c.fillText(`Eric · Lotte · Hase  ·  Zeit ${fmt(S.endMs)}  ·  Heiligabend 2026`, 56, H - 46);
  const url = cv.toDataURL('image/jpeg', .92); v.hidden = true; cv.hidden = false; const dl = $('dl'); dl.href = url; dl.hidden = false; sfx('fanfare');
}
/* Bedienung am Laptop */
async function armTv() {
  audioInit(); TV.armed = true; sfx('bell'); musicStart();
  try { if (navigator.wakeLock) TV.lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  try { await document.documentElement.requestFullscreen(); } catch (e) {}
  TV.stageKey = ''; render(); $('arm').textContent = 'Fernseher ist bereit';
}
async function testCam() { const b = $('camTest'); try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach(t => t.stop()); b.textContent = 'Kamera klappt'; } catch (e) { b.textContent = 'Kamera nicht erlaubt'; } }
function bootTv() {
  $('tv').hidden = false; $('arm').onclick = armTv; $('camTest').onclick = testCam;
  $('voiceTest').onclick = () => { audioInit(); say('Ich bin Knut. Und ich friere.'); };
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && TV.armed) try { TV.lock = await navigator.wakeLock.request('screen'); } catch (e) {} });
  document.addEventListener('keydown', e => {
    if (!S) return; const k = e.key.toLowerCase();
    if (k === 'f') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); }
    if (k === 'p') S.paused ? resume() : pause();
    if (k === 'm') { AU.on = !AU.on; if (!AU.on) musicStop(); else if (TV.armed) musicStart(); }
    if (k === 'v') { TTS.on = !TTS.on; if (!TTS.on) hush(); }
    if (k === ' ' && S.phase === 'lobby' && TV.armed) { e.preventDefault(); startIntro(); }
  });
  connect({
    hello: st => { S = st && st.v === 4 ? st : fresh(st && st.cfg); if (TV.armed) musicStart(); push(); },
    msg: onMsg, presence: () => { if (S) { TV.stageKey = ''; render(); } },
    status: on => { $('conn').textContent = on ? 'live' : 'verbinde …'; $('conn').className = on ? 'on' : ''; }
  });
  setInterval(tick, 200); setInterval(updateTimer, 250);
}

/* Glockenspiel am Fernseher */
function flashBell(i, bad) { const e = $('bt-' + i); if (!e) return; e.classList.remove('ring', 'bad'); void e.offsetWidth; e.classList.add(bad ? 'bad' : 'ring'); }
function playMelody() {
  if (Date.now() - TV.melT < 6000) return; TV.melT = Date.now();
  BELLS.seq.forEach((b, k) => setTimeout(() => { bellTone(b); flashBell(b); }, 600 + k * 700));
}
