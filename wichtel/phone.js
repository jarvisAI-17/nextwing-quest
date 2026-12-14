/* Handy der Spieler: zeigt die eigene Aufgabe, Notizen und das Inventar */
const ME = ROLE;
const PH = { S: null, off: 0, key: '', knutN: -1, hintN: 0, inv: null, step: null, ready: false, sheet: null };
const tvSend = d => send('tv', d);
function phToast(t, cls = '') { const e = $('knutToast'); e.textContent = t; e.className = 'toast on ' + cls; clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 6000); }
function shakeScreen() { const m = $('ph'); m.classList.remove('jolt'); void m.offsetWidth; m.classList.add('jolt'); }
function phRemaining(S) { const el = S.acc + (S.run ? Date.now() + PH.off - S.t0 : 0); return GAME_MIN * 60000 - el; }
function answerBox(step, ph, type = 'text') {
  return `<form class="ans" data-step="${step}"><input ${type === 'digit' ? 'inputmode="numeric" maxlength="1" pattern="[0-9]"' : 'autocomplete="off" autocapitalize="characters"'} placeholder="${ph}" aria-label="${ph}"><button class="btn">Prüfen</button></form>`;
}
const shareBtn = (kind, id = '') => `<button class="share" data-kind="${kind}" data-id="${id}">Auf den Fernseher</button>`;
function taskHtml(S) {
  const st = S.step[ME], has = i => S.inv[ME].includes(i), p = digitPlan(S.cfg.code);
  if (S.phase === 'lobby') return PH.ready || S.ready[ME] ? `<div class="card"><h2>Fertig, ${P[ME].name}!</h2><p>Warte, bis alle drei bereit sind. Dann geht es am Fernseher los.</p></div>`
    : `<div class="card"><h2>Hallo ${P[ME].name}!</h2><p>Du bist heute ${P[ME].title === 'Werkstattkünstlerin' ? 'die' : P[ME].title === 'Kräuterwichtelin' ? 'die' : 'der'} <b>${P[ME].title}</b>. Ton an, Handy nicht stumm schalten.</p><p>Gleich fragt dein Handy nach Bewegung und Mikrofon. Bitte erlauben, das brauchen wir für ein paar Aktionen.</p><button class="btn big" id="readyBtn">Bereit machen</button></div>`;
  if (S.phase === 'intro') return `<div class="card center" style="--c:${P[ME].color}"><h2>Schaut auf den Fernseher!</h2><p>Knut erzählt euch, was passiert ist.</p><p class="roleBadge">${P[ME].name} · ${P[ME].title}</p></div>`;
  if (S.phase === 'bells' || S.phase === 'bellsDone') return `<div class="card center"><h2>${STEP_TITLE.bells}</h2><p>Deine zwei Glocken. Spielt Knuts Melodie gemeinsam nach. Wer ist als Nächstes dran?</p><div class="bellBtns">${BELLS.list.map((b, i) => b.who === ME ? `<button class="bellBtn" data-b="${i}" style="--b:${b.hex}">${bellSvg(b.hex)}<span>${b.c}</span></button>` : '').join('')}</div><button class="btn ghost" id="replayBtn">Melodie nochmal hören</button></div>`;
  if (S.phase === 'door') {
    if (S.cipherOk) return `<div class="card center"><h2>Alle gleichzeitig halten!</h2><p>Drückt eure Schneeflocke zusammen und lasst nicht los, bis die Tür aufspringt.</p><button class="holdBtn" id="holdBtn" aria-label="Gedrückt halten">${glyph('flake', '#0b1220')}</button></div>`;
    return `<div class="card"><h2>${STEP_TITLE.door}</h2><p>Dein Teil der Wichtelschrift. Die anderen haben die restlichen Zeichen.</p><div class="key">${CIPHER.keys[ME].map(l => `<div>${glyph(CIPHER.map[l], '#fff3c4')}<b>${l}</b></div>`).join('')}</div>${shareBtn('key')}${answerBox('door', 'Lösungswort')}</div>`;
  }
  if (S.phase === 'finale') return `<div class="card center"><h2>Knut auftauen!</h2><p>Alle drei gleichzeitig ins Mikrofon pusten. Unten am Handy.</p><button class="btn big" id="micBtn">Mikrofon an und pusten</button><div class="meter big"><i id="myBlow"></i></div><button class="btn ghost" id="rubBtn">Klappt nicht? Hier schnell tippen</button></div>`;
  if (S.phase === 'code' || S.phase === 'photo') return `<div class="card center"><h2>Geschafft!</h2>${p ? `<div class="code">${p.order.map(r => `<div><b>${esc(S.digits[r] != null ? S.digits[r] : '?')}</b><span>${r === 'knut' ? 'Knut' : P[r].name}</span></div>`).join('')}</div>` : ''}<p class="go">Ab zur Kiste!</p></div>`;
  if (S.phase !== 'mid') return '';
  if (st === 'sled') return `<div class="card game"><h2>${STEP_TITLE.sled}</h2><p>Handy flach halten und kippen. Weich den Bäumen aus!</p><canvas id="sledCv" width="360" height="460"></canvas><p class="small">Kippen klappt nicht? Links oder rechts auf das Bild tippen.</p></div>`;
  if (st === 'hunt') return `<div class="card"><h2>${STEP_TITLE.hunt}</h2><p>Knut hat seine Trainernotizen irgendwo im <b>echten</b> Wohnzimmer versteckt. Darauf steht ein Wort.</p><p class="where">${esc(S.cfg.huntWhere || HUNT.where)}</p>${answerBox('hunt', 'Wort vom Zettel')}</div>`;
  if (st === 'shed') return `<div class="card center"><h2>${STEP_TITLE.shed}</h2>${icon('schluessel', 'bigIcon dim')}<p>Das Schloss am Schuppen ist aus Holz geschnitzt. Ohne passenden Holzschlüssel geht hier nichts.</p><p class="small">Wer bastelt bei euch eigentlich so etwas?</p></div>`;
  if (st === 'team') { const n = teamNumbers(p ? p.eric : 7); return `<div class="card"><h2>${STEP_TITLE.team}</h2><p>Im Schuppen hängt das Mannschaftsfoto von Knuts Rentier-Elf. Die Ziffer für die Kiste ist die Rückennummer des Stürmers.</p><div class="team">${TEAM.names.map(x => `<div><b>${n[x]}</b><span>${x}</span></div>`).join('')}</div><p class="small">Positionen von hinten nach vorne: Tor, Abwehr, Mittelfeld, Sturm.</p><ul>${TEAM.clues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>${shareBtn('team')}${answerBox('team', 'Nummer', 'digit')}</div>`; }
  if (st === 'herbs') {
    if (S.herbsOk) return `<div class="card center"><h2>Rezept geknackt!</h2>${icon('minze', 'bigIcon dim')}<p>Kamille, Salbei und … das Pfefferminz-Glas ist leer.</p><p class="small">Frag mal die, die das Zeug literweise trinkt.</p></div>`;
    return `<div class="card"><h2>${STEP_TITLE.herbs}</h2><p>Der Heiltrank für die eingefrorenen Rentiere. Wähle genau drei Zutaten aus dem Regal.</p><div class="herbs">${HERBS.list.map(h => `<button class="herb" data-h="${h}" aria-pressed="false">${h}</button>`).join('')}</div><ul>${HERBS.clues.map(c => `<li>${esc(c)}</li>`).join('')}</ul><p class="small">Eric und Hase haben noch Zettel für dich.</p>${shareBtn('herbs')}<button class="btn big" id="herbGo">In den Kessel</button></div>`;
  }
  if (st === 'shake') return `<div class="card center game"><h2>${STEP_TITLE.shake}</h2><p>Schüttel dein Handy kräftig, bis der Trank fertig ist!</p><div class="kessel" id="kessel"><div class="fill"><i id="myShake"></i></div></div><button class="btn ghost" id="tapShake">Klappt nicht? Hier schnell tippen</button></div>`;
  if (st === 'tea') return `<div class="card"><h2>${STEP_TITLE.tea}</h2><p>Knut grummelt: „Ohne Pfefferminz läuft bei dir ja eh nichts.“</p><p>Irgendwo hier im Wohnzimmer hängt ein <b>echter</b> Teebeutel. Auf dem Etikett am Faden steht ein Wort.</p>${answerBox('tea', 'Wort vom Etikett')}</div>`;
  if (st === 'draw') {
    if (!has('pinsel')) return `<div class="card center"><h2>${STEP_TITLE.draw}</h2>${icon('pinsel', 'bigIcon dim')}<p>Ohne Pinsel malst du hier gar nichts.</p><p class="small">Frag mal den Sportler, der rennt eh überall rum.</p></div>`;
    return `<div class="card game"><h2>Male: ${DRAW_WORD.show}</h2><p>Nur malen, keine Buchstaben! Eric und Lotte raten auf ihren Handys.</p><canvas id="drawCvP" width="600" height="400"></canvas><div class="row">${['#1a1f36', '#d7262e', '#4d7cff', '#2f8a4f', '#a0643c'].map((c, i) => `<button class="col ${i ? '' : 'on'}" data-c="${c}" style="background:${c}" aria-label="Farbe"></button>`).join('')}<button class="btn ghost" id="drawClear">Neu</button></div></div>`;
  }
  if (st === 'paint') {
    if (!has('farbe')) return `<div class="card center"><h2>${STEP_TITLE.paint}</h2>${icon('farbe', 'bigIcon dim')}<p>Das Gemälde in der Werkstatt hat ein Geheimnis. Mit normaler Farbe kommst du da nicht ran.</p><p class="small">Irgendwer hier braut doch ständig was zusammen.</p></div>`;
    return `<div class="card game"><h2>${STEP_TITLE.paint}</h2><p>Reibe mit dem Finger über das Bild. Was leuchtet da?</p><div class="paintBox"><canvas id="paintBase" width="500" height="380"></canvas><canvas id="paintTop" width="500" height="380"></canvas></div>${shareBtn('img')}${answerBox('paint', 'Ziffer', 'digit')}</div>`;
  }
  if (st === 'done') return `<div class="card center"><h2>Deine Ziffer: ${esc(S.digits[ME] != null ? S.digits[ME] : '?')}</h2><p>Sie leuchtet schon an der Kiste am Fernseher. Hilf jetzt den anderen!</p></div>`;
  return '';
}
function notesHtml(S) {
  if (S.phase !== 'mid') return '';
  const n = S.notes[ME] || []; if (!n.length) return '';
  return `<h3>Deine Notizen</h3>` + n.map(id => `<div class="note"><p>${esc(NOTES[id])}</p><span class="small">Wichtig für ${P[NOTE_FOR[id]].name}</span>${shareBtn('note', id)}</div>`).join('');
}
function invHtml(S) {
  const it = S.inv[ME] || [];
  return it.length ? it.map(i => `<button class="item" data-item="${i}">${icon(i)}<span>${ITEMS[i].name}</span></button>`).join('') + '<span class="small">Antippen zum Verschicken</span>' : '<span class="small">Noch keine Gegenstände</span>';
}
function phRender() {
  const S = PH.S; if (!S) return;
  const st = S.step[ME], drawing = S.phase === 'mid' && S.step.hase === 'draw' && S.inv.hase.includes('pinsel') && ME !== 'hase';
  const key = [S.phase, S.cfg.huntWhere, S.cipherOk, st, S.herbsOk, (S.inv[ME] || []).join(), S.digits[ME], S.cfg.code, S.ready[ME], PH.ready].join('|');
  if (key !== PH.key) { stopGames(); PH.key = key; $('task').innerHTML = taskHtml(S); bindTask(S); }
  $('guessBox').hidden = !drawing; turnBar(S);
  $('notes').innerHTML = notesHtml(S); $('inv').innerHTML = invHtml(S);
  const h = S.hint[ME]; if (h && h.n !== PH.hintN && h.step === st) { PH.hintN = h.n; $('hintBox').innerHTML = `<b>Tipp</b> ${esc(h.t)}`; $('hintBox').hidden = false; sfx('bell'); buzz(80); }
  if (h && h.step !== st) $('hintBox').hidden = true;
  if (S.knut.n !== PH.knutN) { if (PH.knutN >= 0 && S.phase !== 'lobby') phToast('Knut: ' + S.knut.t); PH.knutN = S.knut.n; }
  if (PH.inv) { (S.inv[ME] || []).filter(i => !PH.inv.includes(i)).forEach(i => { sfx('boing'); shakeScreen(); buzz([80, 60, 120]); phToast('Neu bei dir: ' + ITEMS[i].name, 'good'); }); }
  PH.inv = (S.inv[ME] || []).slice();
  if (PH.step && PH.step !== st && S.phase === 'mid') sfx(ME === 'eric' ? 'pfiff' : ME === 'lotte' ? 'blubb' : 'pinsel');
  PH.step = st;
  $('phPause').hidden = !S.paused; if (S.paused) $('phPauseTxt').textContent = S.resumeAt ? 'Gleich geht es weiter …' : KNUT.pause;
}
function bindTask(S) {
  const rb = $('readyBtn'); if (rb) rb.onclick = getReady;
  document.querySelectorAll('#task form.ans').forEach(f => f.onsubmit = e => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return; tvSend({ k: 'ans', step: f.dataset.step, v }); f.querySelector('input').value = ''; sfx('klick'); });
  document.querySelectorAll('#task .herb').forEach(b => b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; if (on && document.querySelectorAll('#task .herb[aria-pressed=true]').length >= 3) return phToast('Genau drei Zutaten, nicht mehr.'); b.setAttribute('aria-pressed', on); sfx('klick'); });
  const hg = $('herbGo'); if (hg) hg.onclick = () => { const v = [...document.querySelectorAll('#task .herb[aria-pressed=true]')].map(b => b.dataset.h); if (v.length !== 3) return phToast('Wähle genau drei Zutaten.'); tvSend({ k: 'ans', step: 'herbs', v }); };
  const hb = $('holdBtn'); if (hb) bindHold(hb);
  document.querySelectorAll('#task .bellBtn').forEach(b => b.onclick = () => { audioInit(); bellTone(+b.dataset.b); buzz(30); tvSend({ k: 'bell', b: +b.dataset.b }); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
  const rp = $('replayBtn'); if (rp) rp.onclick = () => { tvSend({ k: 'replay' }); phToast('Schaut und hört zum Fernseher!'); };
  if ($('sledCv')) startSled(); if ($('kessel')) startShake(); if ($('drawCvP')) startDraw(); if ($('paintTop')) startPaint(S); if ($('micBtn')) startBlow();
}
function getReady() {
  audioInit(); sfx('bell');
  const ask = [];
  try { if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) ask.push(DeviceMotionEvent.requestPermission().catch(() => {})); } catch (e) {}
  try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) ask.push(DeviceOrientationEvent.requestPermission().catch(() => {})); } catch (e) {}
  Promise.all(ask).then(async () => {
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); } catch (e) {}
    PH.ready = true; tvSend({ k: 'ready' }); phRender();
  });
}
function bindHold(b) {
  const on = e => { e.preventDefault(); b.classList.add('on'); tvSend({ k: 'hold', on: true }); buzz(40); };
  const off = () => { b.classList.remove('on'); tvSend({ k: 'hold', on: false }); };
  b.addEventListener('pointerdown', on); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, off));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
function openSheet(item) {
  const others = PLAYERS.filter(r => r !== ME);
  $('sendSheet').innerHTML = `<div class="sheet"><h3>${ITEMS[item].name} schicken an …</h3>${others.map(r => `<button class="btn big" data-to="${r}" style="--c:${P[r].color}">${P[r].name}</button>`).join('')}<button class="btn ghost" data-to="">Abbrechen</button></div>`;
  $('sendSheet').hidden = false;
  $('sendSheet').querySelectorAll('button').forEach(b => b.onclick = () => { $('sendSheet').hidden = true; if (b.dataset.to) { tvSend({ k: 'give', item, to: b.dataset.to }); sfx('whoosh'); } });
}
function phMsg(from, d) {
  if (from !== 'tv') return;
  if (d.k === 'wrong') { sfx('wrong'); shakeScreen(); buzz(200); }
  if (d.k === 'bounce') { sfx('plopp'); shakeScreen(); buzz([60, 40, 60]); phToast('Plopp! Falscher Empfänger, das kam zurück.', 'bad'); }
}
function bootPhone() {
  $('ph').hidden = false; document.documentElement.style.setProperty('--c', P[ME].color); document.documentElement.style.setProperty('--cs', P[ME].soft);
  $('phName').textContent = P[ME].name; $('phTitle').textContent = P[ME].title;
  $('inv').addEventListener('click', e => { const b = e.target.closest('.item'); if (b) openSheet(b.dataset.item); });
  document.addEventListener('click', e => { const b = e.target.closest('.share'); if (!b) return; if (b.dataset.kind === 'img') shareCanvas(); else tvSend({ k: 'share', kind: b.dataset.kind, id: b.dataset.id }); phToast('Ist auf dem Fernseher.'); sfx('klick'); });
  $('guessBox').onsubmit = e => { e.preventDefault(); const i = $('guessIn'), v = i.value.trim(); if (v) { tvSend({ k: 'guess', v }); i.value = ''; sfx('klick'); } };
  document.addEventListener('pointerdown', () => audioInit(), { once: true });
  connect({
    hello: st => { if (st) { PH.S = st; PH.off = (st.now || Date.now()) - Date.now(); phRender(); } else $('task').innerHTML = '<div class="card"><h2>Der Fernseher ist noch nicht da.</h2><p>Sobald das Spiel am Fernseher läuft, geht es hier los.</p></div>'; },
    state: st => { PH.S = st; PH.off = (st.now || Date.now()) - Date.now(); phRender(); },
    msg: phMsg,
    status: on => { $('phConn').className = 'dot ' + (on ? 'on' : ''); }
  });
  setInterval(() => { const S = PH.S; if (!S) return; const rem = S.phase === 'lobby' || S.phase === 'intro' ? GAME_MIN * 60000 : (S.phase === 'code' || S.phase === 'photo' ? GAME_MIN * 60000 - S.endMs : phRemaining(S)); const t = $('phTimer'); t.textContent = fmt(rem); t.className = rem <= 0 ? 'over' : rem <= 60000 ? 'last' : ''; }, 500);
}

/* Klarer Balken oben: Bin ich dran, oder warte ich auf jemanden? */
function turnBar(S) {
  const el = $('phTurn'); if (!el) return; let t = '', cls = '';
  if (S.phase === 'door') { t = 'Alle zusammen: die Tür'; cls = 'all'; }
  else if (S.phase === 'bells' || S.phase === 'bellsDone') { t = 'Alle zusammen: das Glockenspiel'; cls = 'all'; }
  else if (S.phase === 'finale') { t = 'Alle zusammen: Knut auftauen'; cls = 'all'; }
  else if (S.phase === 'mid') {
    const w = waitFor(S, ME), st = S.step[ME];
    if (w) { t = 'Du wartest auf ' + w.what + ' von ' + P[w.from].name + '. Sag Bescheid!'; cls = 'wait'; }
    else if (st === 'done') { t = 'Du bist fertig. Hilf den anderen!'; cls = 'fin'; }
    else { t = 'Du bist dran: ' + (STEP_TITLE[st] || ''); cls = 'go'; }
  }
  el.hidden = !t; el.textContent = t; el.className = 'turn ' + cls;
}
