// ===== Uitspraak bij het voorlezen: gelijk in alle vakken van Op Niveau =====
// Dit bestand is in elk vak hetzelfde (Rekenen, Taal, Engels, Topo, Typen, Verkeer, Geschiedenis, N&T, Burgerschap, Begrijpend Lezen).
// Het verandert alleen wat de stem hoort, nooit wat er op het scherm staat. Alleen voor Nederlandse tekst.
// Bron van de regels: luistermoment Sander 22-12 (onderwijskwaliteit/luistermoment/uitslag-sander-22-12.md).
//  - Romeins cijfer na een vorstennaam, ook vlak voor een punt: "Willem V." -> "Willem de Vijfde."
//  - cijfers in subscript gewoon uitspreken: CO₂ -> CO2, H₂O -> H2O
//  - eenheden voluit, ook in breuken: g/cm³ -> gram per kubieke centimeter, 10 N/kg -> 10 newton per kilogram
//  - m²/cm² = vierkante, m³/cm³ = kubieke
//  - een afkorting tussen haakjes direct na het voluit geschreven woord niet voorlezen: kilowattuur (kWh) -> kilowattuur
//  - een eenheid los tussen haakjes: (mm) -> in millimeter (een losse hoofdletter niet: "Verbanden (V)" kan een domeincode zijn)
//  - dubbele punt met spaties tussen getallen = gedeeld door; × (of x tussen getallen) = keer
//  - ",0" achter een geheel getal voor een eenheid niet uitspreken: 1,0 g/cm³ -> 1 gram per kubieke centimeter
//  - luisterronde 2: 1,5 -> anderhalf, andere kommagetallen met "komma" (geld niet), = -> is, H₂O -> H twee O,
//    maat tussen haakjes met een korte pauze, iets dat tussen haakjes herhaald wordt maar één keer
// Kloktijden (12:30), schaal (1:100 zonder spaties) en losse letters zoals "groep 8A" blijven ongemoeid.
const UITSPRAAK_EENHEID = {
  km: 'kilometer', m: 'meter', dm: 'decimeter', cm: 'centimeter', mm: 'millimeter',
  'km²': 'vierkante kilometer', 'm²': 'vierkante meter', 'dm²': 'vierkante decimeter', 'cm²': 'vierkante centimeter', 'mm²': 'vierkante millimeter',
  'km³': 'kubieke kilometer', 'm³': 'kubieke meter', 'dm³': 'kubieke decimeter', 'cm³': 'kubieke centimeter', 'mm³': 'kubieke millimeter',
  kg: 'kilogram', g: 'gram', mg: 'milligram', l: 'liter', dl: 'deciliter', cl: 'centiliter', ml: 'milliliter',
  h: 'uur', u: 'uur', min: 'minuut', s: 'seconde',
  N: 'newton', kN: 'kilonewton', J: 'joule', kJ: 'kilojoule', W: 'watt', kW: 'kilowatt', Wh: 'wattuur', kWh: 'kilowattuur',
  V: 'volt', Pa: 'pascal', hPa: 'hectopascal', kPa: 'kilopascal', Hz: 'hertz', dB: 'decibel', '°C': 'graden Celsius', 'Ω': 'ohm'
};
// eenheden die zonder getal ervoor ook herkenbaar zijn (geen losse letters en geen "Pa": die kunnen ook iets anders zijn)
const UITSPRAAK_LOS = ['km²', 'm²', 'dm²', 'cm²', 'mm²', 'km³', 'm³', 'dm³', 'cm³', 'mm³', 'kWh', 'km', 'cm', 'mm', 'kg', 'mg', 'ml', 'kW', 'Wh', 'hPa', 'kPa', 'Hz', 'dB', '°C'];
const UITSPRAAK_TEL = ['Eerste', 'Tweede', 'Derde', 'Vierde', 'Vijfde', 'Zesde', 'Zevende', 'Achtste', 'Negende', 'Tiende', 'Elfde', 'Twaalfde', 'Dertiende', 'Veertiende', 'Vijftiende', 'Zestiende', 'Zeventiende', 'Achttiende', 'Negentiende', 'Twintigste'];
const UITSPRAAK_VORST = 'Willem|Karel|Filips|Hendrik|Lodewijk|Frederik|Floris|Dirk|Jan|Otto|Eduard|Richard|George|Elizabeth|Elisabeth|Jacobus|Jakob|Leopold|Albert|Boudewijn|Maximiliaan|Ferdinand|Napoleon|Alexander|Nicolaas|Peter|Catharina|Gustaaf|Christiaan|Paulus|Pius|Leo|Gregorius|Innocentius|Bonifatius|Johannes|Benedictus|Constantijn|Rudolf|Maria|Henri|Louis|Charles|Henry';
const UITSPRAAK_GETAL = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
function uitspraakGetal(n) { return UITSPRAAK_GETAL[+n] || n; }
function uitspraakRomeins(r) {
  const w = { I: 1, V: 5, X: 10 }; let n = 0;
  for (let i = 0; i < r.length; i++) { const a = w[r[i]], b = w[r[i + 1]] || 0; n += a < b ? -a : a; }
  return n;
}
// tussen haakjes: geen losse kleine letters, want (m), (v) en (o) zijn ook het geslacht van een woord
const UITSPRAAK_HAAKJES = () => Object.keys(UITSPRAAK_EENHEID).filter(e => !/^[a-z]$/.test(e)).sort((a, b) => b.length - a.length).map(UITSPRAAK_ESC).join('|');
const UITSPRAAK_MEER = { s: 'seconden', min: 'minuten' };
const UITSPRAAK_ESC = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// langste eerst, zodat "kWh" niet als "kW" + "h" gelezen wordt
const UITSPRAAK_ALLE = Object.keys(UITSPRAAK_EENHEID).sort((a, b) => b.length - a.length).map(UITSPRAAK_ESC).join('|');
// na een eenheid mag geen letter of cijfer komen (dus "m" in "meter" of "min" in "minder" telt niet)
const UITSPRAAK_NA = '(?![\\p{L}\\p{N}²³-])';
// 1,5 wordt alleen "anderhalf" vóór een tijd, maat of aantal (anderhalf uur, anderhalve meter) of na "door" (90 gedeeld door anderhalf);
// in een vraag over kommagetallen ("Is 1,5 groter dan 1,25?") hoort het kind hetzelfde getal als het ziet
const UITSPRAAK_HALF_HET = ['uur', 'jaar', 'miljoen', 'miljard', 'kilo', 'gram', 'kilogram', 'procent', 'keer'];
const UITSPRAAK_HALF_DE = ['meter', 'kilometer', 'centimeter', 'millimeter', 'liter', 'deciliter', 'milliliter', 'minuut', 'seconde', 'dag', 'week', 'maand', 'eeuw'];
function UITSPRAAK_ANDERHALF(woord, ervoor) {
  const w = String(woord || '').trim().toLowerCase();
  if (UITSPRAAK_HALF_HET.includes(w)) return 'anderhalf';
  if (UITSPRAAK_HALF_DE.includes(w)) return 'anderhalve';
  if (/\bdoor $/.test(ervoor) && w) return 'anderhalf';
  return '';
}
const UITSPRAAK_REGELS = [
  // cijfers in subscript: CO₂ -> CO2
  [/(\p{L})([₀-₉]+)(?=\p{L})/gu, (m, l, c) => l + ' ' + uitspraakGetal([...c].map(x => x.charCodeAt(0) - 0x2080).join('')) + ' '],   // H₂O -> H twee O
  [/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)],   // CO₂ -> CO2 (zo goedgekeurd)
  // Romeins cijfer na een vorstennaam vlak voor een leesteken: Willem V. -> Willem de Vijfde.
  [new RegExp('\\b(' + UITSPRAAK_VORST + ') (X{0,2}(?:IX|IV|V?I{0,3}))(?=[.,;:!?)])', 'g'), (m, naam, r) => { const n = r ? uitspraakRomeins(r) : 0; return n >= 1 && n <= 20 ? naam + ' de ' + UITSPRAAK_TEL[n - 1] : m; }],
  // ",0" achter een geheel getal vlak voor een eenheid: 1,0 g/cm³ -> 1 g/cm³
  [new RegExp('(\\d),0 ?(?=(?:' + UITSPRAAK_ALLE + ')' + UITSPRAAK_NA + ')', 'gu'), '$1 '],
  // breuk van eenheden: g/cm³, km/h, N/kg -> gram per kubieke centimeter, kilometer per uur, newton per kilogram
  [new RegExp('(^|[^\\p{L}])(' + UITSPRAAK_ALLE + ')\\/(' + UITSPRAAK_ALLE + ')' + UITSPRAAK_NA, 'gu'), (m, voor, a, b) => voor + UITSPRAAK_EENHEID[a] + ' per ' + UITSPRAAK_EENHEID[b]],
  // afkorting tussen haakjes direct na het voluit geschreven woord: kilowattuur (kWh), pascal (Pa) -> weg
  [new RegExp('(\\p{L}+) \\((' + UITSPRAAK_HAAKJES() + ')\\)', 'gu'), (m, woord, e) => UITSPRAAK_EENHEID[e].toLowerCase().endsWith(woord.toLowerCase()) ? woord : /^[A-Z]$/.test(e) ? m : woord + ', in ' + (UITSPRAAK_MEER[e] || UITSPRAAK_EENHEID[e]) + ','] ,
  // eenheid na een getal: 50 mm, 10 N, 3 h -> 50 millimeter, 10 newton, 3 uur (een losse kleine letter alleen met een spatie: 1920s of 18s blijft)
  [new RegExp('(\\d+(?:,\\d+)?)( ?)(' + UITSPRAAK_ALLE + ')' + UITSPRAAK_NA, 'gu'), (m, d, sp, e, op, str) => !sp && /^[a-z]$/.test(e) ? m : e === 'min' && /^ ?\d/.test(str.slice(op + m.length)) ? m : d + ' ' + (d !== '1' && UITSPRAAK_MEER[e] || UITSPRAAK_EENHEID[e])],   // "10 min 7" is min (minus), geen minuten
  // losse eenheid die geen gewoon woord kan zijn: per cm³, in kWh -> per kubieke centimeter, in kilowattuur
  [new RegExp('(^|[^\\p{L}])(' + UITSPRAAK_LOS.sort((a, b) => b.length - a.length).map(UITSPRAAK_ESC).join('|') + ')' + UITSPRAAK_NA, 'gu'), (m, voor, e) => voor + UITSPRAAK_EENHEID[e]],
  // rekentekens tussen getallen
  // schaal en verhouding: schaal 1 : 100 -> 1 op 100, verhouding 2 : 3 : 5 -> 2 staat tot 3 staat tot 5 (vóór de deelregel)
  [/\b(schaal\p{L}*|verhouding\p{L}*)([^.?!:]{0,40}?)(\d+(?:[ .]\d{3})*(?: : \d+(?:[ .]\d{3})*)+)/giu, (m, w, tussen, getal) => w + tussen + getal.replace(/ : /g, /^verhouding/i.test(w) ? ' staat tot ' : ' op ')],
  [/(\d) : (?=\d)/g, '$1 gedeeld door '],
  [/ = *(?=[.?!]|$)/g, ' is ' + 'puntje '.repeat(3).trim()],   // open plek na het isteken
  [/ = /g, ' is '],
  // kommagetallen: 1,5 voor een woord = anderhalf ("anderhalf uur", "door anderhalf is"), in een som blijft het 1 komma 5; andere kommagetallen met het woord komma (de stem liet de komma soms weg). Geld blijft zoals het is.
  [/(^|[^\d.,€])(€ ?)?(\d+),(\d+)(?!\d|[.,]\d| ?(?:euro|cent))(?=( \p{L}+)?)/gu, (m, voor, eur, a, b, woord, op, str) => eur ? m : voor + (a === '1' && b === '5' && UITSPRAAK_ANDERHALF(woord, str.slice(Math.max(0, op - 12), op + voor.length)) || (a + ' komma ' + (b[0] === '0' ? b.split('').join(' ') : b)))],
  [/ × /g, ' keer '],
  [/(\d) ?[×x] ?(?=\d)/g, '$1 keer '],
  // staat tussen haakjes nog eens hetzelfde als ervoor (kilometer per uur (km/h)), dan één keer
  [/([^()]{2,60}) \(([^()]{2,60})\)/g, (m, voor, in_) => voor.toLowerCase().endsWith(in_.toLowerCase()) ? voor : m],
  // een maat tussen haakjes krijgt een korte pauze: (1 gram per kubieke centimeter) -> , 1 gram per kubieke centimeter,
  [/ \(((?:\d[\d.]*(?: komma \d+)?|anderhalf) [\p{L} ]+)\)/gu, ', $1,'],
  [/,(\s*,)+/g, ','], [/,\s*([.?!])/g, '$1'], [/,\s*$/, '']
];
// gaat de vraag over hoe je een afkorting of eenheid schrijft (Taal), dan blijven de eenheden zoals ze er staan
const UITSPRAAK_SCHRIJFVRAAG = /afkort|schrijf je|spelling|een punt\b|zonder punt|geen punt/i;
function aoedeUitspraak(t) {
  let x = String(t ?? '');
  const regels = UITSPRAAK_SCHRIJFVRAAG.test(x) ? UITSPRAAK_REGELS.slice(0, 2) : UITSPRAAK_REGELS;   // alleen subscript en Romeinse cijfers
  for (const [r, v] of regels) x = x.replace(r, v);
  return x.replace(/[ \t]{2,}/g, ' ');
}
if (typeof module !== 'undefined') module.exports = { aoedeUitspraak };
