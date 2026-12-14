/* Handy-Aktionen: Schlitten kippen, Trank schütteln, Malen, Leuchtfarbe reiben, Pusten */
const GAME = { stops: [] };
function onGame(stop) { GAME.stops.push(stop); }
function stopGames() { GAME.stops.forEach(f => { try { f(); } catch (e) {} }); GAME.stops = []; }
const paused = () => PH.S && PH.S.paused;
function listen(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); onGame(() => t.removeEventListener(ev, fn, opt)); }

function startSled() {
  const cv = $('sledCv'), c = cv.getContext('2d'), W = cv.width, H = cv.height;
  let x = .5, target = .5, prog = 0, trees = [], last = performance.now(), sent = 0, spawn = 0, tilt = 0, dir = 0, hitFlash = 0, done = false, run = true;
  listen(window, 'deviceorientation', e => { if (e.gamma == null) return; tilt = performance.now(); target = Math.max(.06, Math.min(.94, .5 + e.gamma / 45)); });
  listen(cv, 'pointerdown', e => { const r = cv.getBoundingClientRect(); dir = e.clientX - r.left < r.width / 2 ? -1 : 1; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => listen(cv, t, () => { dir = 0; }));
  const tree = (tx, ty, s = 1) => { c.fillStyle = '#2f8a4f'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(tx, ty - 34 * s); c.lineTo(tx + 22 * s, ty + 10 * s); c.lineTo(tx - 22 * s, ty + 10 * s); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#7a4a30'; c.fillRect(tx - 4 * s, ty + 10 * s, 8 * s, 10 * s); };
  const frame = now => {
    if (!run) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!paused() && !done) {
      if (dir) target = Math.max(.06, Math.min(.94, target + dir * dt * 1.1));
      x += (target - x) * Math.min(1, dt * 10); prog = Math.min(1, prog + dt / 30);
      spawn -= dt; if (spawn <= 0) { spawn = .55 + RND() * .5; trees.push({ x: .08 + RND() * .84, y: -40 }); }
      const sp = 210 + prog * 120; trees.forEach(t => t.y += sp * dt);
      trees = trees.filter(t => { if (t.y > H * .78 - 24 && t.y < H * .78 + 24 && Math.abs(t.x - x) * W < 30) { prog = Math.max(0, prog - .07); hitFlash = .35; sfx('rumms'); buzz(120); return false; } return t.y < H + 40; });
      if (now - sent > 300) { sent = now; tvSend({ k: 'sled', p: prog }); }
      if (prog >= 1) { done = true; tvSend({ k: 'sled', p: 1 }); tvSend({ k: 'done', what: 'sled' }); sfx('find'); }
    }
    hitFlash = Math.max(0, hitFlash - dt);
    c.fillStyle = hitFlash ? '#ffd6d6' : '#f3f7ff'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#dde7fa'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const yy = (now / 4 + i * 90) % H; c.beginPath(); c.moveTo(20 + i * 55, yy); c.lineTo(36 + i * 55, yy + 20); c.stroke(); }
    trees.forEach(t => tree(t.x * W, t.y));
    const sx = x * W, sy = H * .78; c.fillStyle = '#d7262e'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.roundRect(sx - 20, sy - 14, 40, 30, 8); c.fill(); c.stroke();
    c.strokeStyle = '#f5c451'; c.lineWidth = 5; c.beginPath(); c.moveTo(sx - 24, sy + 22); c.lineTo(sx + 26, sy + 22); c.quadraticCurveTo(sx + 34, sy + 22, sx + 30, sy + 10); c.stroke();
    c.fillStyle = '#25304a'; c.fillRect(16, 14, W - 32, 14); c.fillStyle = '#4d7cff'; c.fillRect(16, 14, (W - 32) * prog, 14);
    if (done) { c.fillStyle = 'rgba(11,18,32,.8)'; c.fillRect(0, H / 2 - 50, W, 100); c.fillStyle = '#fff3c4'; c.font = '700 24px Outfit,sans-serif'; c.textAlign = 'center'; c.fillText('Da liegt was im Schnee!', W / 2, H / 2 + 8); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); onGame(() => { run = false; });
}

function startShake() {
  let lvl = 0, lastMag = null, sent = 0, done = false; const bar = $('myShake');
  const bump = v => { if (done || paused()) return; lvl = Math.min(1, lvl + v); bar.style.height = Math.round(lvl * 100) + '%'; if (RND() < .3) sfx('blubb'); if (lvl >= 1) { done = true; tvSend({ k: 'shake', p: 1 }); tvSend({ k: 'done', what: 'shake' }); sfx('fanfare'); buzz([100, 50, 200]); } };
  listen(window, 'devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const m = Math.hypot(a.x, a.y, a.z); if (lastMag != null) { const d = Math.abs(m - lastMag); if (d > 6) bump(d * .0022); } lastMag = m; });
  $('tapShake').onclick = () => bump(.035);
  const iv = setInterval(() => { if (!done && performance.now() - sent > 240) { sent = performance.now(); tvSend({ k: 'shake', p: lvl }); } }, 250); onGame(() => clearInterval(iv));
}

function startDraw() {
  const cv = $('drawCvP'), c = cv.getContext('2d'); let col = '#1a1f36', pts = [], down = false, lastSent = null;
  c.fillStyle = '#fffaf2'; c.fillRect(0, 0, cv.width, cv.height); c.lineCap = c.lineJoin = 'round';
  const pos = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
  const flush = () => { if (pts.length < 2) return; const seg = [].concat(...pts).map(v => +v.toFixed(4)); tvSend({ k: 'draw', seg, c: col, w: 8 }); pts = [pts[pts.length - 1]]; };
  listen(cv, 'pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); down = true; const p = pos(e); pts = [p, p]; });
  listen(cv, 'pointermove', e => { if (!down || paused()) return; const p = pos(e), q = pts[pts.length - 1]; c.strokeStyle = col; c.lineWidth = 8 * cv.width / 600; c.beginPath(); c.moveTo(q[0] * cv.width, q[1] * cv.height); c.lineTo(p[0] * cv.width, p[1] * cv.height); c.stroke(); pts.push(p); });
  ['pointerup', 'pointercancel'].forEach(t => listen(cv, t, () => { down = false; flush(); }));
  const iv = setInterval(flush, 80); onGame(() => clearInterval(iv));
  document.querySelectorAll('#task .col').forEach(b => b.onclick = () => { col = b.dataset.c; document.querySelectorAll('#task .col').forEach(x => x.classList.toggle('on', x === b)); });
  $('drawClear').onclick = () => { c.fillStyle = '#fffaf2'; c.fillRect(0, 0, cv.width, cv.height); tvSend({ k: 'draw', clear: true }); sfx('pinsel'); };
}

function startPaint(S) {
  const base = $('paintBase'), top = $('paintTop'), W = base.width, H = base.height, b = base.getContext('2d'), t = top.getContext('2d');
  const sky = b.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b1220'); sky.addColorStop(1, '#2a3f78'); b.fillStyle = sky; b.fillRect(0, 0, W, H);
  b.fillStyle = '#c7d6f2'; b.beginPath(); b.moveTo(0, 300); b.quadraticCurveTo(150, 250, 280, 300); b.quadraticCurveTo(400, 340, 500, 290); b.lineTo(500, 380); b.lineTo(0, 380); b.fill();
  b.fillStyle = '#7a4a30'; b.fillRect(60, 270, 80, 60); b.fillStyle = '#eef4ff'; b.beginPath(); b.moveTo(50, 272); b.lineTo(100, 232); b.lineTo(150, 272); b.fill(); b.fillStyle = '#ffc46b'; b.fillRect(85, 290, 22, 22);
  const r = rng(5); b.fillStyle = 'rgba(238,242,251,.5)'; for (let i = 0; i < 40; i++) { b.beginPath(); b.arc(r() * W, r() * 230, r() * 1.6 + .5, 0, 7); b.fill(); }
  b.strokeStyle = '#c98a50'; b.lineWidth = 14; b.strokeRect(7, 7, W - 14, H - 14);
  const glow = document.createElement('canvas'); glow.width = W; glow.height = H; const g = glow.getContext('2d');
  g.fillStyle = 'rgba(255,243,196,.16)'; g.fillRect(0, 0, W, H);
  const p = digitPlan(S.cfg.code), d = p ? p.hase : '8', rows = DOTS[d] || DOTS[8], cell = 30, x0 = W / 2 - 2 * cell, y0 = 40;
  rows.forEach((row, yy) => row.split('').forEach((ch, xx) => { if (ch !== '1') return; const cx = x0 + xx * cell, cy = y0 + yy * cell, rg = g.createRadialGradient(cx, cy, 0, cx, cy, 16); rg.addColorStop(0, '#fffbe6'); rg.addColorStop(.35, '#f5c451'); rg.addColorStop(1, 'rgba(245,196,81,0)'); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); }));
  let down = false;
  const rub = e => { const rc = top.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * W, y = (e.clientY - rc.top) / rc.height * H; t.save(); t.beginPath(); t.arc(x, y, 30, 0, 7); t.clip(); t.clearRect(0, 0, W, H); t.drawImage(glow, 0, 0); t.restore(); };
  listen(top, 'pointerdown', e => { e.preventDefault(); top.setPointerCapture(e.pointerId); down = true; rub(e); sfx('pinsel'); });
  listen(top, 'pointermove', e => { if (down && !paused()) rub(e); });
  ['pointerup', 'pointercancel'].forEach(x => listen(top, x, () => { down = false; }));
}
function shareCanvas() {
  const base = $('paintBase'), top = $('paintTop'); if (!base) return;
  const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const x = c.getContext('2d'); x.drawImage(base, 0, 0); x.drawImage(top, 0, 0);
  tvSend({ k: 'share', kind: 'img', img: c.toDataURL('image/jpeg', .75) });
}

function startBlow() {
  let lvl = 0, boost = 0, floor = null, an = null, buf = null, stream = null, run = true, sent = 0; const bar = $('myBlow');
  $('micBtn').onclick = async () => {
    audioInit();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { phToast('Kein Mikrofon erlaubt. Dann bitte unten schnell tippen.'); return; }
    const src = AU.ctx.createMediaStreamSource(stream); an = AU.ctx.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(an.fftSize); src.connect(an); if (AU.ctx.state === 'suspended') AU.ctx.resume();
    $('micBtn').textContent = 'Mikrofon ist an, pusten!'; $('micBtn').disabled = true;
  };
  $('rubBtn').onclick = () => { audioInit(); boost = Math.min(1, boost + .3); };
  const loop = () => {
    if (!run) return;
    let raw = 0; if (an) { an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; const rms = Math.sqrt(s / buf.length);
      floor = floor == null ? rms : Math.min(floor * 1.0005 + .00001, Math.max(floor * .98, rms)); raw = Math.max(0, Math.min(1, (rms - floor * 1.6 - .004) / .06)); }
    boost = Math.max(0, boost - .008); lvl += (Math.max(raw, boost) - lvl) * .3; bar.style.width = Math.round(lvl * 100) + '%';
    const now = performance.now(); if (now - sent > 150 && !paused()) { sent = now; tvSend({ k: 'blow', l: +lvl.toFixed(2) }); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  onGame(() => { run = false; if (stream) stream.getTracks().forEach(t => t.stop()); });
}
