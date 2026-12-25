// Getypt antwoord bij een melding (Sander 25-12-2026, keuring 16 + 19): alleen bij "meer goede antwoorden" en een typvraag,
// kort en gefilterd; een naam, e-mailadres, telefoonnummer of "ik heet ..." gaat nooit mee. Bij een gekoppeld account gaat
// het getypte antwoord niet mee in het event, maar los en zonder koppeling (bij:1). Draai: node tools/meldgegeventest.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../src/kwaliteit.js', 'utf8');
const stuk = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('niet gevonden: ' + a); return src.slice(i, j) };
let fouten = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fouten++ };
const vr = 'Wat moet er voor en achter op je fiets aan?';
const gevallen = [['lampjes aan', 'lampjes aan'], ['Lauren', null], ['ik heet Lauren', null], ['ik heet lauren', null], ['lauren@gmail.com', null], ['0612345678', null],
  ['06-12 34 56 78', null], ['www.lampje.nl', null], ['mijn naam is piet', null], ['ik woon in heiloo', null], ['een heel lang antwoord van meer dan dertig tekens', null],
  ['Fiets lampjes', 'Fiets lampjes'], ['Lampje', null], ['<b>licht</b>', 'licht']];
const verstuurd = [], events = [];
const ctx = { console, S: null, demoModus: false, serverModus: () => true, localStorage: { setItem() {}, getItem() { return null } },
  document: { querySelector: () => ({ value: 'meer' }) }, $: () => null, GEGEVEN_MAX: 40, gegevenVeilig: () => '[eigen antwoord]',
  vraagCode: () => 'vq:test', sjKey: () => 'sj', event: e => events.push(e), GEMELD: [], GEMELD_KEY: 'x' };
vm.createContext(ctx);
vm.runInContext('var MELD;' + stuk('const MELD_GEGEVEN_MAX', 'const meldTekst') + stuk('const meldTekst', '\n') + '\n' + stuk('function meldStuur', '\n}\n') + '\n}\nthis.meldGegeven=meldGegeven;this.meldStuur=meldStuur;this.zet=m=>{MELD=m};', ctx);
ctx.meldAnoniem = m => verstuurd.push(m);
for (const [g, moet] of gevallen) ok(ctx.meldGegeven(g, vr, '') === moet, 'meldGegeven(' + JSON.stringify(g) + ') = ' + JSON.stringify(moet));
const it = { ld: 'z2', vorm: 'open', niv: 4, vraag: vr };
// zonder koppeling
ctx.S = null; ctx.zet({ it, res: { goed: false, gegeven: 'lampjes aan', juist: 'licht' } }); ctx.meldStuur();
ok(verstuurd.length === 1 && verstuurd[0].gegeven === 'lampjes aan' && verstuurd[0].reden === 'meer', 'zonder koppeling: getypt antwoord gaat mee bij "meer goede antwoorden"');
verstuurd.length = 0; ctx.zet({ it, res: { goed: false, gegeven: 'ik heet Lauren', juist: 'licht' } }); ctx.meldStuur();
ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'zonder koppeling: "ik heet Lauren" gaat nooit mee');
verstuurd.length = 0; ctx.document = { querySelector: () => ({ value: 'taal' }) }; vm.runInContext('', ctx);
ctx.zet({ it, res: { goed: false, gegeven: 'lampje', juist: 'licht' } }); vm.runInContext('document=this.document', ctx); ctx.meldStuur();
ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'andere reden: geen getypt antwoord');
verstuurd.length = 0; ctx.document = { querySelector: () => ({ value: 'meer' }) }; vm.runInContext('document=this.document', ctx);
ctx.zet({ it: Object.assign({}, it, { opties: [{ t: 'licht' }, { t: 'bel' }] }), res: { goed: false, gegeven: 'bel', juist: 'licht' } }); ctx.meldStuur();
ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'meerkeuze: geen getypt antwoord');
// met koppeling
verstuurd.length = 0; events.length = 0; ctx.S = { id: 'k1' }; vm.runInContext('S=this.S', ctx);
ctx.zet({ it, res: { goed: false, gegeven: 'lampjes aan', juist: 'licht' } }); ctx.meldStuur();
ok(events.length === 1 && events[0].gegeven === '[eigen antwoord]' && verstuurd.length === 1 && verstuurd[0].bij === 1 && verstuurd[0].gegeven === 'lampjes aan',
  'met koppeling: het event houdt het gemaskeerde antwoord, het getypte antwoord gaat los zonder koppeling');
verstuurd.length = 0; events.length = 0; ctx.zet({ it, res: { goed: false, gegeven: 'Lauren', juist: 'licht' } }); ctx.meldStuur();
ok(events.length === 1 && verstuurd.length === 0, 'met koppeling: een naam gaat nergens mee');
console.log(fouten ? fouten + ' fout(en)' : 'Getypt antwoord bij melding: kort, gefilterd, nooit een naam');
process.exit(fouten ? 1 : 0);
