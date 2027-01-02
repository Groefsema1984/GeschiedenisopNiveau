// Tekstpunten uit de tweede kwaliteitscontrole (31, expert-nederlands en expert-verslaving), in alle motorvakken.
const fs = require('fs'), p = f => __dirname + '/../' + f, lees = f => fs.existsSync(p(f)) ? fs.readFileSync(p(f), 'utf8') : '';
let fout = 0; const moet = (ok, w) => { if (!ok) { fout++; console.error('✗ ' + w); } };
const gezin = lees('src/gezin.js');
moet(!/De code werkt 7 dagen, één keer/.test(gezin), 'gezin.js: "De code werkt 7 dagen, één keer" is onduidelijk');
const opn = lees('src/opnapp.js'), m = opn.match(/function opnOuderRegel\(\)[\s\S]*?\n}/);
moet(m && /<details[^>]*>'?\s*\+?\s*'?<summary[^>]*>Voor ouders<\/summary>/.test(m[0].replace(/'\s*\+\s*'/g, '')) && /1 februari[\s\S]*<\/details>/.test(m[0]), 'opnapp.js: het aanbod met einddatum staat niet dicht achter "Voor ouders"');
moet(!/Testmodus: alleen op dit apparaat/.test(lees('src/core.js')), 'core.js: "Testmodus:" staat nog in de kop');
for (const f of ['src/voorpagina.js', 'uitleg/index.html']) moet(!/tracking-cookies|lange-termijngeheugen/.test(lees(f)), f + ': tracking-cookies of lange-termijngeheugen');
const ouders = lees('src/ouders.js');
moet(!/[Ll]aat je kind/.test(ouders), 'ouders.js: ouder is u ("Laat je kind")');
const vr = lees('src/vraag.js'), inl = vr.match(/^const INLEIDING=(\/.*\/i);/m);
if (inl) { const re = eval(inl[1]); moet(re.test('het woord is longen') && re.test('Het goede woord is longen') && re.test('het antwoord is longen'), 'vraag.js: "het woord is longen" telt niet als inleiding'); }
if (fout) process.exit(1);
console.log('Tekstpunten kwaliteitscontrole: goed');
