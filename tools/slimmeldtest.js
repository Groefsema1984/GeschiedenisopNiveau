// Slimme Start meten (Sander 28-12, privacy 19): per blok precies één event met alleen t, vak, deel en min (0-15).
// Draai: node tools/slimmeldtest.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../src/opnapp.js', 'utf8');
const stuk = (a, e) => { const i = src.indexOf(a), j = src.indexOf(e, i); if (i < 0 || j < 0) throw new Error('niet gevonden: ' + a); return src.slice(i, j) };
let fouten = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fouten++ };
const ss = {}, evs = [];
const ctx = { sessionStorage: { getItem: k => k in ss ? ss[k] : null, setItem: (k, v) => { ss[k] = String(v) }, removeItem: k => { delete ss[k] } }, OPN_VAK: { id: 'rekenen' }, event: e => evs.push(e), Date, Math, String };
vm.createContext(ctx);
vm.runInContext(stuk('function opnSlimMeld', 'const opnSlimVolgend') + ';this.meld=opnSlimMeld;', ctx);
const zet = (deel, len, restMs) => { for (const k in ss) delete ss[k]; ss['opn-slim-tot'] = String(Date.now() + restMs); ss['opn-slim-len'] = String(len); if (deel) ss['opn-slim-deel'] = deel; evs.length = 0 };
zet('herhaal', 600000, -1000); ctx.meld(); ctx.meld();
ok(evs.length === 1, 'tijd om: precies één event, ook als het twee keer gevraagd wordt');
ok(JSON.stringify(Object.keys(evs[0]).sort()) === JSON.stringify(['deel', 'min', 't', 'vak']), 'alleen t, vak, deel en min: ' + JSON.stringify(evs[0]));
ok(evs[0].t === 'slim' && evs[0].vak === 'rekenen' && evs[0].deel === 'herhaal' && evs[0].min === 10, 'deel 1 van 10 minuten: min 10');
zet('nieuw', 600000, 360000); ctx.meld(); ok(evs.length === 1 && evs[0].min === 4 && evs[0].deel === 'nieuw', 'gestopt na 4 minuten in deel 2: min 4');
zet('', 900000, -1000); ctx.meld(); ok(evs.length === 0, 'Slimme Start van één vak (geen deel): geen event');
zet('nieuw', 3600000 * 5, -1000); ctx.meld(); ok(evs.length === 1 && evs[0].min === 15, 'min nooit meer dan 15');
zet('herhaal', 0, -1000); ctx.meld(); ok(evs.length === 0, 'zonder bekende bloklengte: geen event');
ok(!/tijd|uur|apparaat|volg/.test(stuk('event({ t: \'slim\'', '\n')), 'geen tijdstip, volgorde of apparaat in het event');
console.log(fouten ? fouten + ' fout(en)' : 'Alles goed'); process.exit(fouten ? 1 : 0);
