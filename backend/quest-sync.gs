/**
 * Fenrik Quest – gemeinsamer Spielstand für Mehrspieler-Quests.
 * Bereitstellen als Web-App (Ausführen als: ich, Zugriff: Jeder).
 * Bei Änderungen: Bereitstellen → Bereitstellungen verwalten → Bearbeiten → Version „Neue Version“ (URL bleibt gleich).
 *
 * ADVENTSKALENDER: Spieler, Codes und E-Mails stehen NUR hier (privat in deinem Google-Konto).
 * Neue Spieler einfach unten ergänzen, Feld `from` = ab welchem Tag sie mitspielen (1 = von Anfang an).
 * Wer aussteigt, bekommt `until: <letzter Tag>`. Danach speichern und eine neue Version bereitstellen.
 * Einmalig: Funktion installAdventTriggers() auswählen und ausführen (20 Uhr Erinnerung, 22 Uhr Bericht).
 * Zeitzone des Projekts muss Europe/Berlin sein (Projekteinstellungen).
 */
var ADVENT = {
  link: 'https://quest.fenrik.de/advent/',
  helpHour: 21,
  lead: { code: 'POLARSTERN-LEITUNG', name: 'Spielleitung', email: '' },   // email: deine Adresse für den Tagesbericht
  games: {
    'advent-2026': { start: '2026-12-01', players: [
      // { id: 'p1', name: 'Anna', code: 'ANNA-STERN', email: 'anna@example.de', from: 1 },
    ]},
    'advent-probe': { start: '2026-11-23', players: [
      // Testlauf 23.–27.11.
    ]}
  },
  phrase: 'FROHEWEIHNACHTENALLESAMT',
  titles: ['Der Knall am Nordpol','Frau Weihnachtsmanns Plätzchen','Der verschlüsselte Wunschzettel','Das Wichtel-Memory','Der Weg zum Rentierstall','Nikolaus kommt zu Besuch','Das Glockenspiel im Turm','Der Rentier-Dienstplan','Stau im Geschenkelager','Das Polarlicht funkt','Die Lebkuchen-Rechnung','Stromausfall in der Werkstatt','Die Christbaumkugeln','Der vereiste Brief','Die große Schneeballschlacht','Die Kuckucksuhr','Wichtelnamen-Salat','Das Geschenkpapier-Muster','Der Glühweinkessel','Spuren im Schnee','Der Tresor des Weihnachtsmanns','Sternschnuppen','Der Schlitten klemmt','Heiligabend']
};

function doGet(e) {
  var p = e.parameter || {};
  var game = String(p.g || 'default').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
  var out;
  if (p.a === 'login') return json(adventLogin(game, p.code));
  var lock = LockService.getScriptLock();
  lock.waitLock(8000);
  try {
    var props = PropertiesService.getScriptProperties();
    var key = 'state-' + game;
    var st = JSON.parse(props.getProperty(key) || 'null');
    if (p.a === 'ev' && p.d) {
      var ev = JSON.parse(p.d);
      ev.t = Date.now();
      if (ADVENT.games[game]) {
        var who = whoIs(game, ev.code);
        delete ev.code;
        if (who && !(ev.k === 'solve' && !who.lead && (ev.day > dayOf(game) || ev.day < 1))) { ev.p = who.id; st = reduceAdvent(st, ev, who.lead); props.setProperty(key, JSON.stringify(st)); }
      } else {
        st = reduce(st, ev);
        props.setProperty(key, JSON.stringify(st));
      }
    }
    out = { ok: true, state: st };
  } catch (err) {
    out = { ok: false, error: String(err) };
  } finally {
    lock.releaseLock();
  }
  return json(out);
}
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function normCode(s) { return String(s || '').toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS').replace(/[^A-Z0-9]/g, ''); }

/* ---------- Kirmes und andere Rundenspiele ---------- */
function reduce(st, ev) {
  if (!st || ev.k === 'reset') st = { v: 1, p: {}, feed: [], fin: null };
  var t = ev.t || Date.now();
  if (!ev.p || !/^[A-Z]$/.test(ev.p)) return st;
  var p = st.p[ev.p] = st.p[ev.p] || { s: {}, join: 0, seen: 0 };
  function push(o) { o.t = t; o.p = ev.p; st.feed.push(o); if (st.feed.length > 40) st.feed = st.feed.slice(-40); }
  if (ev.k === 'join') { if (!p.join) { p.join = t; push({ k: 'join' }); } p.seen = t; }
  if (ev.k === 'seen') p.seen = t;
  if (ev.k === 'solve' && ev.r != null && !p.s[ev.r]) { p.s[ev.r] = { t: t, tips: ev.tips | 0, l: String(ev.l || '').slice(0, 1) }; push({ k: 'solve', r: ev.r, tips: ev.tips | 0 }); }
  if (ev.k === 'cheer' && ev.to) push({ k: 'cheer', to: String(ev.to).slice(0, 1), e: String(ev.e || '👏').slice(0, 4) });
  if (ev.k === 'final' && !st.fin) { st.fin = { p: ev.p, t: t }; push({ k: 'final' }); }
  return st;
}

/* ---------- Adventskalender ---------- */
function players(game) { return (ADVENT.games[game] || { players: [] }).players; }
function whoIs(game, code) {
  var c = normCode(code);
  if (!c) return null;
  if (c === normCode(ADVENT.lead.code)) return { id: 'lead', name: ADVENT.lead.name, lead: true };
  var ps = players(game);
  for (var i = 0; i < ps.length; i++) if (normCode(ps[i].code) === c) return { id: ps[i].id, name: ps[i].name };
  return null;
}
function publicPlayers(game) { return players(game).map(function (p) { return { id: p.id, name: p.name, from: p.from || 1, until: p.until || null }; }); }
function adventLogin(game, code) {
  var who = whoIs(game, code);
  if (!who) return { ok: false };
  return { ok: true, me: who, players: publicPlayers(game) };
}
function reduceAdvent(st, ev, isLead) {
  if (!st || (ev.k === 'reset' && isLead)) st = { v: 1, p: {}, d: {}, feed: [], fin: null };
  if (ev.k === 'reset') return st;
  st.p = st.p || {}; st.d = st.d || {}; st.feed = st.feed || [];
  var t = ev.t || Date.now();
  if (!ev.p || ev.p === 'lead') return st;
  var p = st.p[ev.p] = st.p[ev.p] || { join: 0, seen: 0 };
  function push(o) { o.t = t; o.p = ev.p; st.feed.push(o); if (st.feed.length > 60) st.feed = st.feed.slice(-60); }
  if (ev.k === 'join') { if (!p.join) { p.join = t; push({ k: 'join' }); } p.seen = t; }
  if (ev.k === 'seen') p.seen = t;
  if (ev.k === 'solve' && ev.day >= 1 && ev.day <= 24 && !st.d[ev.day]) { st.d[ev.day] = { by: ev.p, t: t, tips: ev.tips | 0, help: !!ev.help, l: ADVENT.phrase.charAt(ev.day - 1) }; push({ k: 'solve', day: ev.day, help: !!ev.help }); }
  if (ev.k === 'cheer' && ev.to) push({ k: 'cheer', to: String(ev.to).slice(0, 8), e: String(ev.e || '👏').slice(0, 4) });
  if (ev.k === 'final' && !st.fin) { st.fin = { p: ev.p, t: t }; push({ k: 'final' }); }
  return st;
}
/* Reihum, neue Spieler stellen sich hinten an (identisch mit dem Spiel). */
function assignments(ps) {
  var q = [], out = {};
  for (var d = 1; d <= 24; d++) {
    ps.forEach(function (p) { if (Math.max(1, p.from || 1) === d) q.push(p.id); });
    var id = null;
    for (var k = 0, n = q.length; k < n; k++) {
      var c = q.shift(), pl = ps.filter(function (x) { return x.id === c; })[0];
      if (pl && (!pl.until || pl.until >= d)) { id = c; q.push(c); break; }
    }
    out[d] = id;
  }
  return out;
}
function dayOf(game) {
  var s = ADVENT.games[game].start.split('-');
  var start = new Date(+s[0], +s[1] - 1, +s[2]);
  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - start) / 864e5) + 1;
}
function stateOf(game) { return JSON.parse(PropertiesService.getScriptProperties().getProperty('state-' + game) || 'null') || { d: {}, p: {} }; }

/* 20 Uhr: freundliche Erinnerung an den Tagesspieler, nur wenn das Türchen noch offen ist und eine E-Mail hinterlegt ist. */
function adventReminder() {
  Object.keys(ADVENT.games).forEach(function (game) {
    var d = dayOf(game);
    if (d < 1 || d > 23) return;
    var st = stateOf(game);
    if (st.d && st.d[d]) return;
    var ps = players(game), id = assignments(ps)[d];
    var pl = ps.filter(function (x) { return x.id === id; })[0];
    if (!pl || !pl.email) return;
    var url = ADVENT.link + (game === 'advent-probe' ? '?probe=1' : '') + '#' + normCode(pl.code);
    var body = '<p>Hallo ' + esc(pl.name) + ',</p>' +
      '<p>hier ist Oberwichtel Pfefferkorn. Ich will ja nicht drängeln, aber Türchen ' + d + ' (»' + esc(ADVENT.titles[d - 1]) + '«) ist noch zu, und heute bist du dran.</p>' +
      '<p>Ab ' + ADVENT.helpHour + ' Uhr dürfen die anderen Wichtel mitraten. Du schaffst das vorher, ich hab da ein gutes Gefühl. Meistens.</p>';
    sendXmas(pl.email, 'Türchen ' + d + ' wartet noch auf dich', body, url, 'Zu meinem Türchen');
  });
}
/* 22 Uhr: Tagesbericht an die Spielleitung. */
function adventReport() {
  if (!ADVENT.lead.email) return;
  Object.keys(ADVENT.games).forEach(function (game) {
    var d = dayOf(game);
    if (d < 1 || d > 24) return;
    var ps = players(game); if (!ps.length) return;
    var st = stateOf(game), as = assignments(ps), name = function (id) { var x = ps.filter(function (p) { return p.id === id; })[0]; return x ? x.name : '–'; };
    var s = st.d && st.d[d];
    var found = st.d ? Object.keys(st.d).length : 0;
    var rows = '';
    for (var k = 1; k <= Math.min(d, 24); k++) { var x = st.d && st.d[k]; rows += '<tr><td style="padding:4px 8px">' + k + '</td><td style="padding:4px 8px">' + esc(name(as[k])) + '</td><td style="padding:4px 8px">' + (x ? esc(name(x.by)) + (x.help ? ' (Hilfe)' : '') : '<b style="color:#c2410c">offen</b>') + '</td></tr>'; }
    var body = '<p><b>' + (game === 'advent-probe' ? 'Testlauf, ' : '') + 'Tag ' + d + ':</b> ' + (s ? 'gelöst von ' + esc(name(s.by)) + (s.help ? ' mit Wichtelhilfe' : '') : 'noch offen (dran: ' + esc(name(as[d])) + ')') + '.</p>' +
      '<p>Polarstern: ' + found + ' von 24 Splittern.' + (d < 24 ? ' Morgen ist ' + esc(name(as[d + 1])) + ' dran.' : '') + '</p>' +
      '<table style="border-collapse:collapse;font-size:14px"><tr style="background:#f6f8fc"><th style="padding:4px 8px;text-align:left">Tag</th><th style="padding:4px 8px;text-align:left">dran</th><th style="padding:4px 8px;text-align:left">gelöst von</th></tr>' + rows + '</table>';
    sendXmas(ADVENT.lead.email, 'Polarstern-Advent: Bericht Tag ' + d, body, ADVENT.link + (game === 'advent-probe' ? '?probe=1' : ''), 'Zur Anzeigetafel');
  });
}
/* Sprüche des Tages von Oberwichtel Pfefferkorn, einer pro Türchen. */
var SAYINGS = [
  'Ein Stern zerbricht, eine Mannschaft entsteht. Willkommen im Team Nordpol!',
  'Plätzchen zählen nicht als Frühstück. Außer im Advent.',
  'Wer früh rätselt, hat abends mehr Zeit für Glühwein.',
  'Ein Wichtel vergisst nie. Außer, wo er die Schere hingelegt hat.',
  'Der Weg ist das Ziel. Der Stall ist allerdings auch ganz schön.',
  'Heute ist Nikolaus: Wer gestern brav war, darf heute ein bisschen frech sein.',
  'Glocken läuten nicht von selbst. Rätsel lösen sich leider auch nicht.',
  'Ein guter Plan ist wie ein Rentier: Er zieht, wenn man ihn füttert.',
  'Ordnung ist das halbe Leben. Die andere Hälfte ist Geschenkpapier.',
  'Wenn das Polarlicht flackert, hat ein Wichtel wieder den Stecker gezogen.',
  'Mathe im Advent: Ein Lebkuchen plus ein Lebkuchen ist zu wenig Lebkuchen.',
  'Im Dunkeln leuchten die besten Ideen. Und die Lichterkette, wenn sie geht.',
  'Halbzeit am Nordpol! Der Schlitten ist schon zur Hälfte geputzt.',
  'Ein vereister Brief ist auch nur ein Brief, der Geduld braucht.',
  'Schneebälle werfen ist erlaubt. Auf den Oberwichtel nicht.',
  'Die Kuckucksuhr geht nach. Pfefferkorn auch, aber nur beim Aufstehen.',
  'Namen sind Schall und Rauch. Außer bei Wichteln, da sind sie Programm.',
  'Muster erkennen ist eine Kunst. Socken passend sortieren eine andere.',
  'Gut Ding will Weile haben. Guter Glühwein auch.',
  'Wer Spuren im Schnee lesen kann, findet auch die Fernbedienung.',
  'Jeder Tresor hat einen Code. Jedes Herz übrigens auch.',
  'Wünsch dir was – aber erst nach dem Rätsel.',
  'Fast geschafft! Der Schlitten klemmt, aber der Wille nicht.',
  'Heiligabend! Danke, liebe Wichtel. Ohne euch wäre es dunkel geblieben.'
];

/* 7:30 Uhr: Morgengruß an alle Spieler – wer heute dran ist, Stand, Buchstaben, Dienstplan, Spruch. */
function adventMorning() {
  Object.keys(ADVENT.games).forEach(function (game) {
    var d = dayOf(game);
    if (d < 1 || d > 24) return;
    var ps = players(game); if (!ps.length) return;
    var st = stateOf(game), as = assignments(ps), sd = st.d || {};
    var name = function (id) { var x = ps.filter(function (p) { return p.id === id; })[0]; return x ? x.name : '–'; };
    var found = Object.keys(sd).length;
    var td = 'style="padding:8px 10px;border-bottom:1px solid #e6eaf2"';
    // Gestern
    var y = d > 1 ? sd[d - 1] : null;
    var yLine = d === 1 ? '' : (y
      ? 'Gestern hat <b>' + esc(name(y.by)) + '</b> Türchen ' + (d - 1) + ' geknackt' + (y.help ? ' (mit Wichtelhilfe)' : '') + (y.tips ? ', mit ' + y.tips + (y.tips === 1 ? ' Tipp' : ' Tipps') : ', ganz ohne Tipp') + '. Bravo!'
      : 'Türchen ' + (d - 1) + ' ist noch zu. Wer mag, darf mithelfen – das Türchen läuft nicht weg.');
    var open = []; for (var k = 1; k < d - 1; k++) if (!sd[k]) open.push(k);
    if (open.length) yLine += (yLine ? ' ' : '') + (open.length === 1 ? 'Außerdem wartet Türchen ' + open[0] + ' noch auf Hilfe.' : 'Außerdem warten die Türchen ' + open.join(', ') + ' noch auf Hilfe.');
    // Buchstaben
    var cells = '';
    for (var k = 1; k <= 24; k++) {
      var got = !!sd[k];
      cells += (k === 13 ? '</tr><tr>' : '') + '<td width="22" align="center" bgcolor="' + (got ? '#dbeeff' : '#f6f8fc') + '" style="width:22px;height:28px;border:1px solid ' + (got ? '#9fd2ff' : '#dfe4ee') + ';border-radius:4px;font-weight:700;font-size:15px;color:#0b2a4a">' + (got ? ADVENT.phrase.charAt(k - 1) : '&nbsp;') + '</td>';
    }
    var grid = '<table role="presentation" cellpadding="0" cellspacing="3" border="0" style="margin:6px 0 4px"><tr>' + cells + '</tr></table>';
    // Rangliste
    var rows = ps.map(function (p) {
      var n = 0, t = 0; Object.keys(sd).forEach(function (k) { if (sd[k].by === p.id) { n++; t += sd[k].tips | 0; } });
      return '<tr><td ' + td + '>' + esc(p.name) + '</td><td ' + td + ' align="center">' + n + '</td><td ' + td + ' align="center">' + t + '</td></tr>';
    }).join('');
    var board = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-size:14px;margin:6px 0 4px"><tr><th align="left" style="padding:6px 10px;color:#535e73">Wichtel</th><th style="padding:6px 10px;color:#535e73">Splitter</th><th style="padding:6px 10px;color:#535e73">Tipps</th></tr>' + rows + '</table>';
    // Dienstplan der nächsten Tage
    var plan = '';
    for (var k = d; k <= Math.min(24, d + 3); k++) plan += '<tr><td ' + td + ' nowrap>' + (k === d ? '<b>heute</b>' : k + '. Dez.') + '</td><td ' + td + '>' + esc(name(as[k])) + '</td><td ' + td + ' style="color:#535e73">' + esc(ADVENT.titles[k - 1]) + '</td></tr>';
    plan = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-size:14px;margin:6px 0 4px">' + plan + '</table>';
    var h = function (t) { return '<p style="margin:20px 0 4px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#c2410c">' + t + '</p>'; };

    ps.forEach(function (pl) {
      if (!pl.email) return;
      var me = as[d] === pl.id, next = null;
      for (var k = d + 1; k <= 24; k++) if (as[k] === pl.id) { next = k; break; }
      var head = me
        ? '<p style="margin:0 0 12px;font-size:18px;line-height:26px"><b>Heute bist du dran!</b> Türchen ' + d + ': »' + esc(ADVENT.titles[d - 1]) + '«.</p><p style="margin:0 0 12px">Bis ' + ADVENT.helpHour + ' Uhr gehört es dir allein, danach dürfen alle mitraten.</p>'
        : '<p style="margin:0 0 12px;font-size:18px;line-height:26px">Heute ist <b>' + esc(name(as[d])) + '</b> dran: Türchen ' + d + ', »' + esc(ADVENT.titles[d - 1]) + '«.</p><p style="margin:0 0 12px">Feuer ' + esc(name(as[d])) + ' an – ab ' + ADVENT.helpHour + ' Uhr darfst du mitraten.' + (next ? ' Dein nächster Einsatz: <b>' + (next === d + 1 ? 'morgen, ' : '') + next + '. Dezember</b>.' : '') + '</p>';
      var body = '<p style="margin:0 0 12px">Guten Morgen, ' + esc(pl.name) + '!</p>' + head +
        (yLine ? '<p style="margin:0 0 12px">' + yLine + '</p>' : '') +
        h('Der Polarstern: ' + found + ' von 24 Splittern') + grid +
        '<p style="margin:0;font-size:13px;color:#535e73">Jeder Splitter trägt einen Buchstaben. Am Ende ergeben sie einen Satz.</p>' +
        h('Wer ist wann dran') + plan +
        h('Die Wichtel-Wertung') + board +
        h('Spruch des Tages') + '<p style="margin:0 0 4px;font-style:italic;font-size:16px;line-height:24px;color:#0b1220">„' + esc(SAYINGS[d - 1]) + '“</p>';
      var url = ADVENT.link + (game === 'advent-probe' ? '?probe=1' : '') + '#' + normCode(pl.code);
      sendXmas(pl.email, (me ? 'Heute bist du dran! ' : 'Guten Morgen! ') + 'Türchen ' + d + ' vom Polarstern-Advent', body, url, me ? 'Zu meinem Türchen' : 'Zur Anzeigetafel');
    });
  });
}
/* Zum Ausprobieren: schickt dir den heutigen Morgengruß (als Hase) an die Spielleitungs-Adresse. */
function testMorningMail() {
  var g = ADVENT.games['advent-2026'], keep = g.players;
  g.players = keep.map(function (p) { return { id: p.id, name: p.name, code: p.code, from: p.from, until: p.until, email: p.id === keep[0].id ? ADVENT.lead.email : '' }; });
  try { adventMorning(); } finally { g.players = keep; }
}
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function sendXmas(to, subject, inner, url, label) {
  // Robust für Outlook/GMX: helle Fläche, dunkle Schrift, Link zusätzlich als lesbare Adresse.
  var f = 'font-family:Segoe UI,Arial,sans-serif;';
  var html = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f6f8fc" style="background:#f6f8fc"><tr><td align="center" style="padding:20px 10px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:600px;border:1px solid #dfe4ee;border-radius:10px">' +
    '<tr><td style="padding:18px 22px 10px;' + f + '"><div style="font-size:20px;font-weight:700;color:#0b1220">&#10052; Wichtelpost vom Nordpol</div><div style="font-size:14px;color:#c2410c;font-weight:600">Der Polarstern-Advent</div></td></tr>' +
    '<tr><td height="3" bgcolor="#ff6a1f" style="background:#ff6a1f;font-size:0;line-height:0">&nbsp;</td></tr>' +
    '<tr><td style="padding:20px 22px;' + f + 'font-size:15px;line-height:23px;color:#0e1526">' + inner +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 8px"><tr><td bgcolor="#c2410c" style="background:#c2410c;border-radius:10px;padding:12px 22px"><a href="' + url + '" style="color:#ffffff;text-decoration:none;font-weight:700;font-size:16px">' + label + ' &rarr;</a></td></tr></table>' +
    '<p style="margin:0 0 14px;font-size:14px;color:#0e1526">Oder diesen Link antippen:<br><a href="' + url + '" style="color:#1d4ed8;text-decoration:underline;font-weight:600">' + url + '</a></p>' +
    '<p style="margin:0;font-size:13px;color:#535e73">Mit frostigen Grüßen<br>Oberwichtel Pfefferkorn</p></td></tr></table></td></tr></table>';
  var text = String(inner).replace(/<br\s*\/?>/g, '\n').replace(/<\/p>|<\/table>/g, '\n\n').replace(/<\/tr>/g, '\n').replace(/<\/td>|<\/th>/g, '  ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '_').replace(/&amp;/g, '&') + '\n' + label + ': ' + url + '\n\nMit frostigen Grüßen\nOberwichtel Pfefferkorn';
  MailApp.sendEmail({ to: to, subject: subject, body: text, htmlBody: html, name: 'Oberwichtel Pfefferkorn' });
}
/* Einmal ausführen: legt die beiden täglichen Zeitpläne an. */
function installAdventTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { var f = t.getHandlerFunction(); if (f === 'adventReminder' || f === 'adventReport' || f === 'adventMorning') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('adventReminder').timeBased().everyDays(1).atHour(20).nearMinute(0).create();
  ScriptApp.newTrigger('adventReport').timeBased().everyDays(1).atHour(22).nearMinute(0).create();
  ScriptApp.newTrigger('adventMorning').timeBased().everyDays(1).atHour(7).nearMinute(30).create();
}
/* Zum Ausprobieren der Mails: schickt die Erinnerung sofort an die Spielleitung. */
function testReminderMail() { sendXmas(ADVENT.lead.email, 'Test: Türchen 3 wartet noch auf dich', '<p>Hallo Test,</p><p>so sieht die Erinnerung um 20 Uhr aus.</p>', ADVENT.link, 'Zu meinem Türchen'); }

// Spielstand komplett zurücksetzen (z. B. nach Tests vor dem Start). Einmal im Editor ausführen.
function resetAdventState() { PropertiesService.getScriptProperties().deleteProperty('state-advent-2026'); }
