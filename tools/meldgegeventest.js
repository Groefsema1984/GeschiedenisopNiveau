// Getypt antwoord bij een melding (Sander 25-12-2026; keuring 16 MG-01 t/m MG-14, privacy 19): een witte lijst.
// Alleen bij "meer goede antwoorden" en een typvraag; een naam, contactgegeven, adres, school of social gaat nooit mee.
// Gaat het getypte antwoord mee, dan alleen in een losse melding zonder koppeling (geen gekoppeld meldevent).
// De invoerset van 16 (tools/meldwoorden/invoer-16.tsv) letterlijk: elke "weg" blijft weg, elke "door" komt door.
// Draai: node tools/meldgegeventest.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(root + '/src/kwaliteit.js', 'utf8');
const stuk = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('niet gevonden: ' + a); return src.slice(i, j) };
let fouten = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fouten++ };
const lijstTekst = fs.readFileSync(root + '/meldwoorden.txt', 'utf8');
const APP = (lijstTekst.match(/^#meldwoorden [23] ([a-z]+)\n/) || [])[1];
ok(!!APP && lijstTekst.includes('\n#blok\n') && lijstTekst.includes('\n#nl\n') && lijstTekst.length < 600e3, 'meldwoorden.txt staat in de app (witte lijst van dit vak: ' + APP + ', ' + Math.round(lijstTekst.length / 1e3) + ' kB)');
if (fs.existsSync(root + '/platform/supabase/functions/_shared/meldwoorden.js')) {   // alleen in Rekenen: de server heeft dezelfde lijst
  const js = fs.readFileSync(root + '/platform/supabase/functions/_shared/meldwoorden.js', 'utf8');
  const b64 = (js.match(new RegExp('"' + APP + '": "([^"]+)"')) || [])[1];
  ok(!!b64 && require('zlib').gunzipSync(Buffer.from(b64, 'base64')).toString('utf8') === lijstTekst, 'server en app hebben precies dezelfde woordenlijst voor ' + APP);
  const vakken = [...js.matchAll(/^"([a-z]+)": "/gm)].map(m => m[1]).sort().join(',');
  ok(vakken === 'burgerschap,engels,geschiedenis,natuur,rekenen,taal,verkeer', 'de server heeft een lijst per vak (' + vakken + ')');
}
const verstuurd = [], events = []; let haalOk = true, gehaald = 0;
const ctx = { console, S: null, demoModus: false, serverModus: () => true, localStorage: { setItem() {}, getItem() { return null } },
  document: { querySelector: () => ({ value: 'meer' }) }, $: () => null, GEGEVEN_MAX: 40, gegevenVeilig: () => '[eigen antwoord]',
  vraagCode: () => 'vq:test', sjKey: () => 'sj', event: e => events.push(e), meldAnoniem: m => verstuurd.push(m), GEMELD: [], GEMELD_KEY: 'x',
  fetch: async u => { gehaald++; if (!haalOk) throw new Error('offline'); if (u !== 'meldwoorden.txt') throw new Error(u);   /* relatief pad (R2-11) */ return { ok: true, text: async () => lijstTekst } } };
vm.createContext(ctx);
vm.runInContext('var MELD;' + stuk('const MELD_GEGEVEN_MAX', 'const meldTekst') + stuk('const meldTekst', '\n') + '\n' + stuk('function meldVraagTekst', '\nfunction meldStuur') + '\n' + stuk('function meldStuur', '\n}\n') + '\n}\n' +
  'this.meldGegeven=meldGegeven;this.meldLijstUitTekst=meldLijstUitTekst;this.meldStuur=meldStuur;this.zet=m=>{MELD=m};this.reset=()=>{MELD_LIJST=null};', ctx);
const W = ctx.meldLijstUitTekst(lijstTekst);
const invoer = fs.readFileSync(root + '/tools/meldwoorden/invoer-r5.tsv', 'utf8').split('\n').filter(r => r && r[0] !== '#').map(r => r.split('\t'))
  .filter(([vak]) => vak === 'alle' || vak === APP).map(([vak, g, v]) => [JSON.parse(g), v]);
const mis = invoer.filter(([g, v]) => (ctx.meldGegeven(g, '', '', W, APP === 'engels') !== null) !== (v === 'door'));
ok(invoer.filter(x => x[1] === 'weg').length >= 250 && !mis.length, `invoerset ronde 3 (${APP}): ${invoer.filter(x => x[1] === 'weg').length}× weg, ${invoer.filter(x => x[1] === 'door').length}× door (mis: ${mis.map(x => JSON.stringify(x[0]) + '=' + x[1]).join(', ')})`);
ok(ctx.meldGegeven('lampjes aan fiets', '', '', W, false) === null && ctx.meldGegeven('ik', '', '', W, false) === null, 'hooguit 2 woorden; een los voornaamwoord gaat nooit mee');
ok(ctx.meldGegeven('Emma', 'Emma koopt 3 appels. Hoeveel?', '', W, false) === 'emma' && ctx.meldGegeven('emma', 'Wat zit op je fiets?', '', W, false) === null, 'een naam mag alleen als hij in de vraag staat');
ok(ctx.meldGegeven('lampje', '', '', null, false) === null, 'zonder woordenlijst gaat er niets mee');
const vr = 'Wat moet er voor en achter op je fiets aan?', it = { ld: 'z2', vorm: 'open', niv: 4, vraag: vr };
const wacht = () => new Promise(r => setTimeout(r, 20));
(async () => {
  // zonder koppeling
  ctx.zet({ it, res: { goed: false, gegeven: 'Fiets', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(verstuurd.length === 1 && verstuurd[0].gegeven === 'fiets' && verstuurd[0].reden === 'meer' && !('kg' in verstuurd[0]), 'zonder koppeling: getypt antwoord gaat mee (in kleine letters, zonder vlag kg)');
  verstuurd.length = 0; ctx.zet({ it, res: { goed: false, gegeven: 'ik ben emma', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'zonder koppeling: "ik ben emma" gaat nooit mee, de melding wel');
  verstuurd.length = 0; vm.runInContext('document={querySelector:()=>({value:"taal"})}', ctx); gehaald = 0;
  ctx.zet({ it, res: { goed: false, gegeven: 'lampje', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]) && gehaald === 0, 'andere reden: geen getypt antwoord en geen woordenlijst geladen');
  verstuurd.length = 0; vm.runInContext('document={querySelector:()=>({value:"meer"})}', ctx);
  ctx.zet({ it: Object.assign({}, it, { opties: [{ t: 'licht' }, { t: 'bel' }] }), res: { goed: false, gegeven: 'bel', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'meerkeuze: geen getypt antwoord');
  // met koppeling
  verstuurd.length = 0; events.length = 0; vm.runInContext('S={id:"k1"}', ctx);
  ctx.zet({ it, res: { goed: false, gegeven: 'fiets', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(events.length === 0 && verstuurd.length === 1 && verstuurd[0].gegeven === 'fiets' && !('bij' in verstuurd[0]) && !('kg' in verstuurd[0]) && !('id' in verstuurd[0]),
    'met koppeling: het getypte antwoord gaat alleen los, zonder vlag kg en zonder welk kind (R5-01); geen gekoppeld meldevent (MG-07)');
  verstuurd.length = 0; events.length = 0; ctx.zet({ it, res: { goed: false, gegeven: 'insta emma', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(events.length === 0 && verstuurd.length === 1 && !('gegeven' in verstuurd[0]) && verstuurd[0].juist === 'licht', 'met koppeling: zonder bruikbaar getypt antwoord een anonieme melding zonder antwoord (altijd anoniem, 2-1-2027)');
  verstuurd.length = 0; events.length = 0; ctx.reset(); haalOk = false; ctx.zet({ it, res: { goed: false, gegeven: 'lampje', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(events.length === 0 && verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'woordenlijst niet te laden (offline): de melding gaat wel (anoniem), het getypte antwoord niet');
  // ronde 5: Rekenen stuurt nooit een getypt antwoord mee (keuring R4-11); de melding zelf gaat wel
  verstuurd.length = 0; events.length = 0; ctx.reset(); haalOk = true; vm.runInContext('S=null;var GEZIN_APP="rekenen"', ctx);
  ctx.zet({ it, res: { goed: false, gegeven: 'fiets', juist: 'licht' } }); ctx.meldStuur(); await wacht();
  ok(verstuurd.length === 1 && !('gegeven' in verstuurd[0]), 'Rekenen: nooit een getypt antwoord, wel de melding');
  // ronde 5: meer woorden alleen als woordgroep die letterlijk een goed antwoord is; nooit voornaam + achternaam of naam + plaats
  const g1 = [...W.groep][0];
  ok(!g1 || ctx.meldGegeven('De ' + g1, '', '', W, APP === 'engels') === 'de ' + g1, 'een woordgroep uit de antwoorden van het vak gaat mee (ook met lidwoord): ' + g1);
  ok(['roos bakker', 'storm visser', 'elke groen', 'iris in assen', 'max groen', 'ken bos'].every(g => ctx.meldGegeven(g, '', '', W, APP === 'engels') === null), 'voornaam + achternaam of + plaats gaat nooit mee');
  console.log(fouten ? fouten + ' fout(en)' : 'Getypt antwoord bij melding: witte lijst, nooit een naam of contactgegeven');
  process.exit(fouten ? 1 : 0);
})();
