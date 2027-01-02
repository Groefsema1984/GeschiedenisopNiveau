// Meldingen: opmaak (vet, cursief) geeft geen losse spatie voor een leesteken (Economie, vq:1x5wt09).
// "de letter <b>A</b>." moet in de melding "de letter A." worden, niet "de letter A .". Blokcodes (br, p) geven wel een spatie.
const fs = require('fs'), vm = require('vm');
const s = fs.readFileSync(__dirname + '/../src/kwaliteit.js', 'utf8');
const r = s.match(/^const meldTekst=.*$/m);
if (!r) { console.error('✗ meldTekst niet gevonden'); process.exit(1); }
const c = {}; vm.createContext(c); vm.runInContext(r[0] + ';this.meldTekst=meldTekst;', c);
let fout = 0;
const moet = (in_, uit) => { const x = c.meldTekst(in_, 400); if (x !== uit) { fout++; console.error(`✗ ${JSON.stringify(in_)} -> ${JSON.stringify(x)}, verwacht ${JSON.stringify(uit)}`); } };
moet('Kies de letter <b>A</b>.', 'Kies de letter A.');
moet('Wat betekent <i>snel</i>?', 'Wat betekent snel?');
moet('<strong>Let op:</strong> lees goed', 'Let op: lees goed');
moet('Een vierkant van 3 m<sup>2</sup>.', 'Een vierkant van 3 m2.');
moet('<span class="vrij">hond</span>, kat', 'hond, kat');
moet('Regel een<br>regel twee', 'Regel een regel twee');
moet('<p>Eerste</p><p>Tweede</p>', 'Eerste Tweede');
moet('Kijk: <svg viewBox="0 0 1 1"><rect/></svg> wat zie je?', 'Kijk: [figuur] wat zie je?');
moet('<div class="q">Vraag</div>', 'Vraag');
moet('<span class="chip">she</span><span class="chip">has</span> a dog', 'she has a dog');  // woordchips naast elkaar (keuring 16)
moet('<b>Let</b><i>op</i>', 'Let op');
if (fout) process.exit(1);
console.log('Meldtekst: opmaak zonder losse spatie, blokken met spatie');
