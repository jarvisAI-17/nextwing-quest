/* Spielleitung auf Stefans Handy: Einstellungen, Pause, Tipps, Gegenstände, Überspringen */
const GM = { S: null, off: 0, confirm: '' };
const gm = d => send('tv', d);
function gmStatus(S, r) { const st = S.step[r]; return S.phase === 'lobby' ? (S.ready[r] ? 'bereit' : NET.roles.includes(r) ? 'verbunden' : 'nicht da') : (STEP_TITLE[st] || st) + (S.digits[r] != null ? ' · Ziffer ' + S.digits[r] : ''); }
function gmRender() {
  const S = GM.S; if (!S) return;
  const p = digitPlan(S.cfg.code), tvOn = NET.roles.includes('tv');
  $('gmBody').innerHTML = `
  <section class="card"><h2>Stand</h2><p><b>${{ lobby: 'Warten auf Spieler', intro: 'Intro', door: 'Tür-Rätsel', mid: 'Werkstatt-Rätsel', bells: 'Glockenspiel', bellsDone: 'Glockenspiel geschafft', finale: 'Finale: Pusten', code: 'Code komplett', photo: 'Siegerfoto' }[S.phase] || S.phase}</b>${S.paused ? ' · pausiert' : ''} · Fernseher ${tvOn ? 'verbunden' : '<span class="warn">nicht verbunden</span>'}</p>
    <ul class="plist">${PLAYERS.map(r => `<li style="--c:${P[r].color}"><span class="dot ${NET.roles.includes(r) ? 'on' : ''}"></span><b>${P[r].name}</b> ${esc(gmStatus(S, r))}<span class="inv">${S.inv[r].map(i => icon(i)).join('')}</span></li>`).join('')}</ul>
    ${!p ? '<p class="warn">Schlosscode fehlt noch. Bitte unten eintragen.</p>' : `<p class="small">Code ${esc(S.cfg.code)}: ${p.order.map(r => (r === 'knut' ? 'Knut' : P[r].name) + ' ' + p[r]).join(' · ')}</p>`}</section>
  <section class="card"><h2>Steuerung</h2><div class="grid2">
    ${S.phase === 'lobby' || S.phase === 'intro' ? `<button class="btn big" data-a="start">${S.phase === 'lobby' ? 'Spiel starten' : 'Intro überspringen'}</button>` : ''}
    ${S.phase !== 'lobby' ? `<button class="btn big ${S.paused ? '' : 'alt'}" data-a="${S.paused ? 'resume' : 'pause'}">${S.paused ? 'Fortsetzen (3, 2, 1)' : 'Pause'}</button>` : ''}
    ${S.phase === 'code' || S.phase === 'photo' ? '<button class="btn big" data-a="photo">Siegerfoto</button>' : ''}</div></section>
  <section class="card"><h2>Tipp schicken</h2><div class="grid3">${PLAYERS.map(r => `<button class="btn" data-a="hint" data-role="${r}" style="--c:${P[r].color}">${P[r].name}</button>`).join('')}</div>
    <p class="small">Jeder Tipp wird deutlicher. Der letzte verrät die Lösung.</p></section>
  <section class="card"><h2>Gegenstand zustellen</h2><div class="grid2">${Object.keys(ITEMS).map(i => `<button class="btn ghost" data-a="give" data-item="${i}">${icon(i)} ${ITEMS[i].name} an ${P[ITEMS[i].to].name}</button>`).join('')}</div></section>
  <section class="card"><h2>Rätsel überspringen</h2><div class="grid3">${PLAYERS.map(r => `<button class="btn ghost" data-a="skip" data-role="${r}">${P[r].name}</button>`).join('')}</div>
    <p class="small">Bei Tür und Finale überspringt jeder Knopf den gemeinsamen Schritt. Zweimal tippen zum Bestätigen.</p></section>
  <section class="card"><h2>Vor dem Spiel</h2><form id="cfgForm">
    <label>Code des echten Zahlenschlosses (3 oder 4 Ziffern)<input id="cfgCode" inputmode="numeric" maxlength="4" value="${esc(S.cfg.code)}"></label>
    <label>Wort auf dem Etikett am Pfefferminztee<input id="cfgTea" value="${esc(S.cfg.tea)}"></label>
    <label>Wort auf Erics Versteck-Zettel (Trainernotizen)<input id="cfgHunt" value="${esc(S.cfg.hunt || HUNT.word)}"></label>
    <label>Ortshinweis für Eric<input id="cfgWhere" value="${esc(S.cfg.huntWhere || HUNT.where)}"></label>
    <label class="chk"><input type="checkbox" id="cfgAuto" ${S.cfg.autoHint !== false ? 'checked' : ''}> Nach Ablauf der Zeit automatisch Tipps geben</label>
    <button class="btn">Speichern</button></form>
    <p class="small">Links für die Briefe: ${PLAYERS.map(r => `<br>${P[r].name}: <code>${esc(location.origin + location.pathname + '?r=' + r)}</code>`).join('')}</p></section>
  <section class="card"><h2>Neustart</h2><button class="btn ghost danger" data-a="reset">Spiel komplett zurücksetzen</button><p class="small">Zweimal tippen. Code und Tee-Wort bleiben erhalten.</p></section>`;
  $('cfgForm').onsubmit = e => { e.preventDefault(); const code = $('cfgCode').value.replace(/\D/g, ''); if (code.length !== 3 && code.length !== 4) return alertGm('Bitte 3 oder 4 Ziffern eintragen.'); gm({ a: 'cfg', code, tea: $('cfgTea').value.trim() || 'FRISCH', autoHint: $('cfgAuto').checked, hunt: $('cfgHunt').value.trim() || HUNT.word, huntWhere: $('cfgWhere').value.trim() || HUNT.where }); alertGm('Gespeichert.'); };
}
function alertGm(t) { const e = $('gmToast'); e.textContent = t; e.className = 'toast on'; clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 2500); }
function bootGm() {
  $('gm').hidden = false;
  $('gmBody').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = b.dataset.a, needs2 = a === 'skip' || a === 'reset', key = a + (b.dataset.role || '');
    if (needs2 && GM.confirm !== key) { GM.confirm = key; b.classList.add('arm'); b.dataset.label = b.textContent; b.textContent = 'Nochmal tippen zum Bestätigen'; setTimeout(() => { if (GM.confirm === key) { GM.confirm = ''; gmRender(); } }, 3000); return; }
    GM.confirm = ''; gm({ a, role: b.dataset.role, item: b.dataset.item }); alertGm('Gesendet.');
  });
  connect({
    hello: st => { GM.S = st; if (st) gmRender(); else $('gmBody').innerHTML = '<section class="card"><h2>Der Fernseher ist noch nicht verbunden.</h2><p>Öffne am Laptop quest.fenrik.de/wichtel/ und klicke dort auf „Fernseher bereit machen“.</p></section>'; },
    state: st => { const first = !GM.S; GM.S = st; if (first || !document.activeElement || !document.activeElement.closest('#cfgForm')) gmRender(); },
    presence: () => { if (GM.S && !(document.activeElement && document.activeElement.closest('#cfgForm'))) gmRender(); },
    status: on => { $('gmConn').className = 'dot ' + (on ? 'on' : ''); }
  });
}
