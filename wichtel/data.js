/* Die verriegelte Weihnachtswerkstatt – Inhalte: Rollen, Rätsel, Hinweise, Knuts Sprüche */
const PLAYERS = ['eric', 'lotte', 'hase'];
const P = {
  eric: { name: 'Eric', title: 'Schlittenläufer', color: '#4d7cff', soft: '#15224a' },
  lotte: { name: 'Lotte', title: 'Kräuterwichtelin', color: '#3fae6a', soft: '#0e2e20' },
  hase: { name: 'Hase', title: 'Werkstattkünstlerin', color: '#ff6a1f', soft: '#3a1c0e' }
};
const ITEMS = {
  pinsel: { name: 'Zauberpinsel', from: 'eric', to: 'hase' },
  minze: { name: 'Pfefferminze', from: 'hase', to: 'lotte' },
  farbe: { name: 'Leuchtfarbe', from: 'lotte', to: 'hase' },
  schluessel: { name: 'Holzschlüssel', from: 'hase', to: 'eric' }
};
const GAME_MIN = 30;

/* Rätsel 1, alle: Wichtelschrift an der Tür. Jeder hat ein Drittel des Schlüssels. */
const CIPHER = {
  word: 'MISTELZWEIG',
  map: { M: 'tree', I: 'star', S: 'bell', T: 'moon', E: 'flake', L: 'heart', Z: 'tri', W: 'ring', G: 'box' },
  keys: { eric: ['M', 'I', 'S'], lotte: ['T', 'E', 'L'], hase: ['Z', 'W', 'G'] }
};

/* Eric: Rentier-Aufstellung. Lösung: Knut Tor, Flocke Abwehr, Bodo Mittelfeld, Blitz Sturm. */
const TEAM = {
  names: ['Knut', 'Bodo', 'Flocke', 'Blitz'],
  clues: ['Knut ist zu faul zum Laufen. Er steht da, wo man am wenigsten rennt.', 'Flocke spielt weder im Tor noch im Sturm.', 'Bodo spielt nicht in der Abwehr.'],
  lotteClue: 'Rentier-Tratsch: „Blitz steht auf dem Platz immer weiter vorne als Bodo.“',
  striker: 'Blitz'
};
/* Lotte: drei Zutaten. Lösung: Kamille, Salbei, Pfefferminze. */
const HERBS = {
  list: ['Kamille', 'Salbei', 'Lavendel', 'Ringelblume', 'Thymian', 'Pfefferminze'],
  ok: ['Kamille', 'Pfefferminze', 'Salbei'],
  clues: ['Der Trank braucht genau drei Zutaten.', 'Lavendel macht müde. Die Rentiere sollen fliegen, nicht schlafen.', 'Genau eine Zutat ist eine Blüte. Blüten im Regal: Kamille, Lavendel, Ringelblume.'],
  ericClue: 'Notiz im Schnee: „Gegen kalte Rentiernasen hilft nur, was einen kühlen Kopf macht.“',
  haseClue: 'Zettel am Pinselglas: „Ohne Salbei wird das nix. Und Salbei verträgt sich nicht mit Ringelblume.“'
};
/* Gemeinsames Glockenspiel vor dem Finale: jeder hat zwei Glocken, die Melodie wechselt zwischen allen dreien. */
const BELLS = {
  list: [
    { c: 'Rot', hex: '#e0413a', n: 72, who: 'eric' }, { c: 'Gelb', hex: '#f5c451', n: 74, who: 'hase' }, { c: 'Grün', hex: '#3fae6a', n: 76, who: 'lotte' },
    { c: 'Blau', hex: '#4d7cff', n: 79, who: 'eric' }, { c: 'Lila', hex: '#a26bff', n: 81, who: 'lotte' }, { c: 'Orange', hex: '#ff6a1f', n: 84, who: 'hase' }
  ],
  seq: [3, 2, 1, 0, 4, 5]
};
/* Echtes Versteck für Eric: ein Zettel im Wohnzimmer, Wort und Ort stellt die Spielleitung ein. */
const HUNT = { word: 'ABSEITS', where: 'Schau dort, wo bei euch die Fernbedienung liegt.' };
const DRAW_WORD = { show: 'SCHLÜSSEL', ok: ['schluessel', 'schlussel', 'schlüssel', 'holzschluessel', 'holzschlüssel', 'holzschlussel', 'key', 'türschlüssel', 'tuerschluessel'] };
const STEP_TITLE = {
  door: 'Die verriegelte Tür', sled: 'Schlittenfahrt', shed: 'Der Schlittenschuppen', team: 'Die Rentier-Aufstellung',
  herbs: 'Der Heiltrank', shake: 'Trank mischen', tea: 'Die Pfefferminz-Spur', draw: 'Der gemalte Schlüssel', paint: 'Das Leuchtgemälde', hunt: 'Knuts Trainernotizen', bells: 'Das Glockenspiel', blow: 'Knut auftauen', done: 'Fertig'
};

/* Tipps je Schritt, in steigender Deutlichkeit */
const HINTS = {
  door: ['Jeder von euch hat ein Drittel der Wichtelschrift. Lest euch die Zeichen gegenseitig vor.', 'Das Wort hat 11 Buchstaben und hängt zu Weihnachten über Türen.', 'Es ist der MISTELZWEIG.'],
  sled: ['Handy flach halten und vorsichtig nach links und rechts kippen.', 'Klappt das Kippen nicht, tippe links oder rechts auf den Bildschirm.'],
  shed: ['Der Schuppen braucht einen Holzschlüssel. Wer bastelt hier wohl Schlüssel?', 'Hase bekommt den Schlüssel, wenn ihr erratet, was sie malt.'],
  team: ['Ordnet die Positionen von hinten nach vorne: Tor, Abwehr, Mittelfeld, Sturm.', 'Lotte hat einen Tratsch-Zettel über Blitz und Bodo.', 'Knut steht im Tor. Bodo muss ins Mittelfeld. Wer bleibt für den Sturm?'],
  herbs: ['Eric und Hase haben je einen Zettel für dich. Fragt nach!', 'Kühler Kopf heißt Pfefferminze. Salbei muss rein, Ringelblume nicht.', 'Kamille, Salbei und Pfefferminze.'],
  shake: ['Kräftig schütteln, als wärst du ein Cocktail-Shaker.', 'Klappt das Schütteln nicht, tippe ganz schnell auf den Kessel.'],
  tea: ['Irgendwo im Wohnzimmer hängt ein echter Teebeutel. Was trinkst du am liebsten?', 'Schau beim Weihnachtsbaum. Auf dem Etikett am Faden steht das Wort.'],
  draw: ['Male den Gegenstand groß und einfach. Kein Text!', 'Eric und Lotte raten auf ihren Handys. Es öffnet Türen …'],
  paint: ['Reibe mit dem Finger über das ganze Bild, dann leuchten Sterne auf.', 'Die leuchtenden Sterne bilden zusammen eine Ziffer.'],
  hunt: ['Der Zettel liegt wirklich im Wohnzimmer, nicht im Handy. Lies den Ortshinweis nochmal genau.', 'Frag die Spielleitung: warm oder kalt?'],
  bells: ['Hört euch die Melodie nochmal an, der Knopf ist auf jedem Handy.', 'Sagt laut an, welche Farbe als Nächstes kommt, und wer sie hat.', 'Reihenfolge: Blau, Grün, Gelb, Rot, Lila, Orange.'],
  blow: ['Alle drei gleichzeitig ins Mikrofon pusten, unten am Handy.', 'Klappt das Pusten nicht, tippt schnell auf den Knopf.']
};

/* Knut, grummeliger Rentier-Chef im Eisblock */
const KNUT = {
  lobby: ['Na endlich. Ich friere hier seit dem Sommer fest.', 'Scannt eure Codes. Ich warte. Wie immer.'],
  intro: 'Heiligabend, kurz vor Mitternacht. Der Weihnachtsmann hat sich aus seiner eigenen Werkstatt ausgesperrt. Drinnen liegt das wichtigste Geschenk des Jahres. Nur drei Wichtel-Spezialisten können die Tür noch öffnen. Ihr habt dreißig Minuten.',
  introRoles: 'Ich bin Knut, Rentier-Chef. Und ihr seid meine Retter: Eric, der Schlittenläufer. Lotte, die Kräuterwichtelin. Und Hase, die Werkstattkünstlerin.',
  introRules: 'Jeder von euch hat andere Hinweise auf dem Handy. Also redet miteinander! Gegenstände verschickt ihr mit einem Antippen. Und hier seht ihr, wer gerade wartet.',
  huntStart: 'Eric, meine Trainernotizen liegen irgendwo im echten Wohnzimmer. Such sie!',
  bellsStart: 'Fast geschafft. Aber die Glocken im Turm sind verstimmt. Hört gut zu und spielt mir die Melodie nach. Jeder hat zwei Glocken.',
  bellsWrong: 'Schief. Nochmal von vorn.',
  bellsOk: 'Herrlich. Fast so schön wie mein Gegrummel.',
  doorOk: 'Mistelzweig. Romantisch. Jetzt alle gleichzeitig drücken. Aber bitte ohne Knutschen.',
  doorOpen: 'Die Tür ist auf! Ich bin trotzdem noch eingefroren, falls das wen interessiert.',
  wrong: ['Nö.', 'Knapp daneben ist auch vorbei.', 'Hat das Rentier gerade gelacht? Ja.', 'Versuch es nochmal. Ich hab ja Zeit. Ich bin eingefroren.', 'Wenn das richtig war, fress ich meinen Schlitten.'],
  wrongEric: ['Eric, das war ein Eigentor.', 'Abseits, Eric. Ganz klar.'],
  wrongLotte: ['Lotte, der Kessel hat gerade gehustet.', 'Das riecht nicht nach Heiltrank, Lotte.'],
  wrongHase: ['Hase, das war künstlerisch wertvoll. Aber falsch.', 'Schön gebastelt, Hase. Leider daneben.'],
  sent: ['Zack, Lieferung!', 'Post ist da.', 'Schneller als die Paketdienste.'],
  bounce: ['Falscher Empfänger! Zurück an den Absender.', 'Plopp. Der will das nicht.', 'Das braucht jemand anderes. Rate mal, wer.'],
  pinselEric: 'Eric, du hast einen Pinsel und spielst damit Fußball? Rüber damit!',
  minzeHase: 'Natürlich Pfefferminz. Was auch sonst.',
  sled: 'Eric fährt Schlitten. Bitte nicht die Bäume küssen.',
  sledDone: 'Eric hat im Schnee was gefunden. Einen Pinsel. Wer malt hier nochmal?',
  herbsOk: 'Die Zutaten stimmen. Nur das Pfefferminz-Glas ist leer. Frag mal die, die das Zeug literweise trinkt.',
  shakeDone: 'Der Trank ist fertig. Und es bleibt Leuchtfarbe übrig. Wer braucht denn sowas?',
  drawStart: 'Hase malt. Ratet auf euren Handys, was das wird!',
  guessWrong: ['„{g}“? Echt jetzt?', '„{g}“. Mutig.', 'Nein, kein „{g}“.'],
  drawDone: 'Ein Schlüssel! Hase bastelt ihn aus Holz. Und Eric wartet schon sehnsüchtig.',
  shedOpen: 'Der Schuppen ist offen. Darin: das Mannschaftsfoto meiner Rentier-Elf.',
  teamDone: 'Blitz stürmt! Typisch. Immer vorne dabei, nie im Stall.',
  paintDone: 'Die Sterne leuchten. Hase, das hängen wir in den Louvre.',
  digit: 'Eine Ziffer für die Kiste!',
  finale: 'Alles gelöst. Und ich? Immer noch Eis. Pustet mich frei, alle drei gleichzeitig!',
  free: 'Ich bin frei! Endlich spür ich meine Hufe wieder.',
  code: 'Der Code ist komplett. Ab zur Kiste, aber zack!',
  photo: 'Alle zusammenrücken! Drei, zwei, eins …',
  t20: 'Noch zwanzig Minuten. Ich sag ja nur.',
  t10: 'Zehn Minuten! Ich spüre meine Nase schon nicht mehr.',
  t1: 'Letzte Minute! Jetzt aber hurtig!',
  over: ['Die Zeit ist um. Ich zähle trotzdem weiter. Aus Prinzip.', 'Ihr seid zu spät. Ich hab euch trotzdem lieb. Ein bisschen.', 'Überstunden am Heiligabend. Herrlich.'],
  pause: 'Hundealarm! Alle Pfoten stillhalten.',
  idle: ['Redet miteinander! Jeder weiß etwas, was die anderen brauchen.', 'Habt ihr eure Notizen schon getauscht?', 'Ein Rentier im Eis hört alles. Und ihr redet zu wenig.']
};

/* Ziffernschrift 5x7 für das Leuchtgemälde */
const DOTS = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100']
};
/* Welche Rolle bekommt welche Stelle des echten Schlosscodes */
function digitPlan(code) {
  const c = String(code || '').replace(/\D/g, '');
  if (c.length === 4) return { len: 4, eric: c[0], lotte: c[1], hase: c[2], knut: c[3], order: ['eric', 'lotte', 'hase', 'knut'] };
  if (c.length === 3) return { len: 3, lotte: c[0], hase: c[1], eric: c[2], knut: null, order: ['lotte', 'hase', 'eric'] };
  return null;
}
function teamNumbers(d) { d = +d; return { Blitz: d, Knut: (d + 3) % 10, Bodo: (d + 5) % 10, Flocke: (d + 8) % 10 }; }
function norm(s) { return String(s || '').toLowerCase().trim().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, ''); }
const pick = a => a[Math.floor(Math.random() * a.length)];
const NOTES = { team: TEAM.lotteClue, herbSnow: HERBS.ericClue, herbGlass: HERBS.haseClue };
const NOTE_FOR = { team: 'eric', herbSnow: 'lotte', herbGlass: 'lotte' };

/* Wartet diese Person gerade auf einen Gegenstand von jemand anderem? */
function waitFor(S, r) {
  if (!S || S.phase !== 'mid') return null; const st = S.step[r], has = i => S.inv[r].includes(i);
  const w = (item) => ({ item, what: ({ schluessel: 'den Holzschlüssel', minze: 'die Pfefferminze', pinsel: 'den Zauberpinsel', farbe: 'die Leuchtfarbe' })[item], from: ITEMS[item].from });
  if (st === 'shed' && !has('schluessel')) return w('schluessel');
  if (st === 'herbs' && S.herbsOk && !has('minze')) return w('minze');
  if (st === 'draw' && !has('pinsel')) return w('pinsel');
  if (st === 'paint' && !has('farbe')) return w('farbe');
  return null;
}
