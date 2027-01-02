// Herstel uit de kwaliteitscontrole van 1-1-2027 (gedeelde motor, gelijk in alle motorvakken):
// 1) een gestopte oefentoets loopt niet door; 2) twee keer Twijfel aan het begin drukt het instapniveau niet;
// 3) een fout die voor morgen staat, is niet dezelfde dag al opgelost. Gebruik: POORT=8765 node tools/herstel11test.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' });
  const r = await p.evaluate(() => {
    if (typeof S === 'undefined' || !S) S = nieuweStaat(); S.naam = S.naam || 'Kim'; S.niv = S.niv || 3; S.toetsen = S.toetsen || [];
    // 1. oefentoets gestopt: ander scherm, tijd om -> geen uitslag, niets bewaard
    const voor = S.toetsen.length; const oudS = SES;
    SES = { soort: 'toets', eind: Date.now() - 1000, items: [], antw: [], res: [] }; scherm = 'ouders';
    let fout1 = ''; try { toetsKlokTik(); } catch (e) { fout1 = e.message; }
    const klok = { bewaard: S.toetsen.length - voor, scherm, fout1 }; SES = oudS;
    // 2. instaptoets: twee keer goed met Twijfel op een laag niveau aan het begin, daarna alles zeker goed tot hoog
    const log = [{ niv: 2, goed: true, zeker: false }, { niv: 2, goed: true, zeker: false }];
    for (let i = 0; i < 18; i++) log.push({ niv: Math.min(9, 3 + Math.floor(i / 2.5)), goed: true, zeker: true });
    const niv = instapNiveau(log);
    const log2 = log.slice(0, 14).concat([{ niv: 6, goed: false }, { niv: 6, goed: false }, { niv: 9, goed: true }, { niv: 9, goed: true }, { niv: 9, goed: true }, { niv: 9, goed: true }]);
    const niv2 = instapNiveau(log2);
    // meerkeuze met Twijfel blijft half tellen (een gok): 5 keer mc-Twijfel-goed en 1 echte fout op niveau 6, daarna fouten op niveau 8.
    // Zonder die ene fout telt niveau 6 niet als slecht (tegencontrole 31, expert-leren:2): dat bewaakt tegentest.js.
    const log3 = [];
    for (let i = 0; i < 5; i++) log3.push({ niv: 6, goed: true, zeker: false, it: { vorm: 'mc' } });
    log3.push({ niv: 6, goed: false, zeker: true, it: { vorm: 'mc' } });
    for (let i = 0; i < 6; i++) log3.push({ niv: 8, goed: false, zeker: true, it: { vorm: 'open' } });
    const niv3 = instapNiveau(log3);
    const log4 = log3.map(x => x.niv === 6 ? Object.assign({}, x, { it: { vorm: 'open' } }) : x);
    const niv4 = instapNiveau(log4);
    // 3. foutenbank: één keer goed, staat voor morgen; nog een keer goed vandaag -> niet opgelost
    const k = Object.keys(LD)[0]; const oudFb = S.fb[k];
    S.fb[k] = { rij: 1, nodig: 2, dueN: 1e12, dueT: Date.now() + 864e5, opgelost: false, t: Date.now() - 3600e3, u: Date.now() - 60e3 };
    foutenbank({ ld: k, bron: 'herhaal' }, { goed: true, zeker: true });
    const fb = Object.assign({}, S.fb[k]);
    S.fb[k] = Object.assign({}, fb, { dueT: Date.now() - 1000 }); foutenbank({ ld: k, bron: 'herhaal' }, { goed: true, zeker: true });
    const fbLater = Object.assign({}, S.fb[k]);
    if (oudFb) S.fb[k] = oudFb; else delete S.fb[k];
    return { klok, niv, niv2, niv3, niv4, fb, fbLater };
  });
  ok(r.klok.bewaard === 0 && r.klok.scherm === 'ouders' && !r.klok.fout1, 'oefentoets gestopt: tijd om op een ander scherm geeft geen uitslag en bewaart niets' + (r.klok.fout1 ? ' (' + r.klok.fout1 + ')' : ''));
  ok(r.niv >= 8, 'instaptoets: twee keer Twijfel aan het begin, daarna alles goed tot niveau 9: niveau ' + r.niv + ' (was 2)');
  ok(r.niv2 <= 6, 'instaptoets: een slecht niveau in de laatste vragen telt nog wel: niveau ' + r.niv2);
  ok(r.niv3 <= 6, 'instaptoets: meerkeuze met Twijfel telt half, dus niet boven dat niveau: niveau ' + r.niv3);
  ok(r.niv4 === 8, 'instaptoets: typvraag met Twijfel telt volledig: niveau ' + r.niv4);
  ok(!r.fb.opgelost && r.fb.rij === 1, 'foutenbank: nog een keer goed vóór morgen is niet opgelost');
  ok(r.fbLater.opgelost === true, 'foutenbank: goed als hij aan de beurt is, is wel opgelost');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Herstel 1-1: goed'); process.exit(fouten ? 1 : 0);
})();
