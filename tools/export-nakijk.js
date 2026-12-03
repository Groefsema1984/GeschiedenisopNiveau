#!/usr/bin/env node
// Maakt een nakijkbestand (Markdown) met alle leerdoelen en voorbeeldvragen van een reeks niveaus,
// voor een vakdocent of neerlandicus (zie KWALITEIT.md, punt 6).
//   node tools/export-nakijk.js 9 12 > nakijk-niveau-9-12.md
const fs = require('fs'), path = require('path'), vm = require('vm');
const [van = '1', tot = '12', aantal = '5'] = process.argv.slice(2);
const ROOT = process.cwd(), SRC = path.join(ROOT, 'src');
const ctx = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Number, String, Object, Array, Set, Map, RegExp, isFinite, isNaN, parseFloat, parseInt,
  setTimeout: () => {}, setInterval: () => {}, clearTimeout: () => {}, window: { addEventListener() {} }, document: { addEventListener() {}, visibilityState: 'visible' },
  localStorage: { getItem() { return null }, setItem() {}, removeItem() {} }, melding() {}, navigator: {} };
vm.createContext(ctx);
const map = fs.existsSync(path.join(SRC, 'inhoud')) ? 'inhoud' : 'niveaus';
const files = ['core.js', 'svg.js', 'vraag.js', 'adaptief.js'].filter(f => fs.existsSync(path.join(SRC, f))).map(f => path.join(SRC, f))
  .concat(fs.readdirSync(path.join(SRC, map)).filter(f => /\.js$/.test(f)).sort().map(f => path.join(SRC, map, f)));
vm.runInContext(files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + '\n;globalThis.LDS=LDS;globalThis.maakItem=maakItem;globalThis.vormen=typeof vormen!=="undefined"?vormen:null;', ctx);
const { LDS, maakItem, vormen } = ctx;
const T = s => String(s == null ? '' : s).replace(/<svg[\s\S]*?<\/svg>/g, '[figuur]').replace(/<br\s*\/?>/g, ' / ').replace(/<\/(p|li|div|td|th|tr|h[1-6])>/g, ' ')
  .replace(/<(b|strong)>/g, '**').replace(/<\/(b|strong)>/g, '**').replace(/<(i|em)>/g, '*').replace(/<\/(i|em)>/g, '*').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();
const naam = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')).name || 'Op Niveau';
const uit = [`# ${naam}: nakijkbestand niveau ${van} tot en met ${tot}`, '',
  'Per leerdoel staan de uitleg en een aantal voorbeeldvragen. Het goede antwoord is **vet** en gemarkeerd met ✓. Achter een fout antwoord staat tussen haken de feedback die het kind ziet.', '',
  'Graag per vraag letten op: is er precies één goed antwoord, klopt de vakinhoud, is het taalgebruik correct en past het bij het niveau? Opmerkingen kunnen direct in dit bestand, onder de vraag.', ''];
let n = 0;
for (const ld of LDS) {
  if (ld.niv < +van || ld.niv > +tot) continue;
  n++;
  uit.push(`## ${ld.id} · niveau ${ld.niv} · ${T(ld.naam)}`, '');
  if (typeof ld.uitleg === 'string') uit.push('**Uitleg:** ' + T(ld.uitleg), '');
  const vs = vormen ? [...new Set(vormen(ld))] : ['mc', 'open'];
  const gezien = new Set();
  for (let s = 1; s <= 40 && gezien.size < +aantal; s++) for (const vorm of vs) {
    if (gezien.size >= +aantal) break;
    let it; try { it = maakItem(ld.id, { seed: s * 7919 + 13, vorm, trede: 3 }); } catch { continue; }
    const q = T(it.vraag); if (!q || gezien.has(q)) continue; gezien.add(q);
    uit.push(`${gezien.size}. ${q}${it.fig ? ' [figuur]' : ''}`);
    if (it.tekst && gezien.size === 1) uit.push(`   > ${T(it.tekst).slice(0, 1500)}`);
    if (it.opties) for (const o of it.opties) uit.push(o.goed ? `   - ✓ **${T(o.t)}**` : `   - ${T(o.t)}${o.fb ? ` (${T(o.fb)})` : ''}`);
    else if (it.antw != null) uit.push(`   - ✓ **${T(it.antw)}${it.eenheid ? ' ' + T(it.eenheid) : ''}**`);
    uit.push('');
  }
}
process.stdout.write(uit.join('\n') + '\n');
process.stderr.write(`${n} leerdoelen geëxporteerd\n`);
