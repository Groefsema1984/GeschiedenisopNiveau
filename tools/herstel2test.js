// Tweede kwaliteitscontrole 1-1-2027: "Herhaal nu" telt per dag (net als de knop), nooit een ronde van 0 vragen,
// en na drie fouten op rij geen spiegelvraag maar echt iets makkelijkers. Gebruik: POORT=8765 node tools/herstel2test.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 4; S.id = 'TEST-1'; S.toetsen = []; S.ld = {}; S.fb = {};
    const lds = LDS.filter(l => l.niv === 4 && !l.regio && !l.oefen); const doel = lds[0], dom = doel.dom;
    const u = {};
    // 2. herhaalmoment pas vanaf 40 (b loopt van 0 tot 100)
    const it = maakItem(doel.id, { trede: 3, bron: 'oefen' }); const x1 = { b: 20 }, x2 = { b: 45 };
    onderhoudBij(it, { goed: true }, x1); onderhoudBij(it, { goed: true }, x2); u.laag = !!x1.hd; u.half = !!x2.hd;
    // 3. herhaling die later vandaag aan de beurt is: de knop telt hem, de ronde ook
    const t = Date.now() + Math.max(1000, (dagEinde() - Date.now()) / 2);
    lds.slice(0, 3).forEach(l => S.ld[l.id] = { b: 90, n: 10, tr: 3, rij: 3, frij: 0, h: 0, hd: t, l: 0, u: 0 });
    u.knop = herhaalPlanning().filter(x => dagenTot(x.t) <= 0).length;
    startOefen({ modus: 'herhaal' }); u.ronde = { scherm, bron: Q && Q.it && Q.it.bron, n: SES.res.length };
    // niets te herhalen: geen "0 van de 0 goed"
    S.ld = {}; S.fb = {}; startOefen({ modus: 'herhaal' }); eindeSessie(); u.leeg = { scherm, nul: /0 van de 0/.test(document.body.textContent) };
    // 4. drie fouten op rij: geen spiegelvraag, wel echt iets makkelijkers
    S.ld = {}; S.fb = {}; lds.filter(l => l.id !== doel.id && l.dom === dom).slice(0, 3).forEach(l => S.ld[l.id] = { b: 95, n: 20, tr: 3, rij: 5, frij: 0, l: 0, u: Date.now() });
    startOefen({ modus: 'slim' }); const fout = { goed: false, zeker: false, gegeven: '1', juist: '2' };
    for (let k = 0; k < 3; k++) { const x = maakItem(doel.id, { trede: 3, bron: 'oefen' }); Q = { it: x, keuze: null, klaar: false }; go('quiz'); verwerk(x, fout); SES.res.push(false); SES.foutRij = (SES.foutRij || 0) + 1; toonFeedback(x, fout); }
    u.knoppen = document.querySelector('#qknoppen').textContent; u.tekst = document.querySelector('#qfb').textContent;
    naVraag(); u.volg = Q.it && Q.it.bron; u.volgB = Q.it && ldS(Q.it.ld).b;
    { const y = Q.it; const goed = { goed: true, zeker: true, gegeven: '', juist: '' }; verwerk(y, goed); SES.res.push(true); toonFeedback(y, goed); u.spiegelMeteen = /spiegelvraag/i.test(document.querySelector('#qknoppen').textContent); }
    // niveau 1 zonder iets beheerst: geen belofte "iets makkelijkers"
    S.niv = 1; S.ld = {}; S.fb = {}; startOefen({ modus: 'slim' }); const l1 = LDS.filter(l => l.niv === 1 && !l.regio && !l.oefen);
    for (let k = 0; k < 3; k++) { const x = maakItem(l1[k % l1.length].id, { trede: 3, bron: 'oefen' }); Q = { it: x, keuze: null, klaar: false }; go('quiz'); verwerk(x, fout); SES.res.push(false); SES.foutRij = (SES.foutRij || 0) + 1; toonFeedback(x, fout); }
    u.tekst1 = document.querySelector('#qfb').textContent; u.knoppen1 = document.querySelector('#qknoppen').textContent;
    return u;
  });
  // herhaalgrens: blijft voorlopig .4; de leerexpert rekent 40 eerst door (31, 2-1-2027)
  ok(r.knop === 3 && r.ronde.scherm === 'quiz' && r.ronde.bron === 'onderhoud', 'herhaling later vandaag: knop telt 3 en de ronde begint meteen (' + JSON.stringify(r.ronde) + ')');
  ok(r.leeg.scherm !== 'uitslag' && !r.leeg.nul, 'niets te herhalen: geen uitslag "0 van de 0 goed" (' + JSON.stringify(r.leeg) + ')');
  ok(!/spiegelvraag/i.test(r.knoppen) && /makkelijkers/.test(r.knoppen) && /Klaar voor nu/.test(r.knoppen), 'drie fouten op rij: knoppen "' + r.knoppen.trim() + '"');
  ok(/Drie keer fout op rij/.test(r.tekst) && /iets makkelijkers/.test(r.tekst), 'drie fouten op rij: tekst belooft iets makkelijkers');
  ok(r.volg === 'succes' && r.volgB >= 80, `daarna echt iets wat het kind al kan (bron ${r.volg}, stand ${r.volgB})`);
  ok(!r.spiegelMeteen, 'de even moeilijke spiegelvraag komt niet meteen na de makkelijke vraag terug');
  { const v = await p.evaluate(() => { S.fb = {}; S.ld = {}; const k = Object.keys(LD).find(x => LD[x].niv === S.niv) || Object.keys(LD)[0];
      S.fb[k] = { dueN: S.aantal + 8, opgelost: false, n: 1 }; const n = herhaalNu(); startOefen({ modus: 'herhaal' }); return { n, sesN: SES.n, plan: herhaalPlanning().filter(x => dagenTot(x.t) <= 0).length, eerste: Q.it && Q.it.ld === k }; });
    ok(v.n === 1 && v.sesN === 1 && v.plan === 1 && v.eerste, 'verse fout: de knop, de rondelengte en de eerste vraag zijn het eens (' + JSON.stringify(v) + ')'); }
  ok(/Drie keer fout op rij/.test(r.tekst1) && !/iets makkelijkers/.test(r.tekst1) && !/spiegelvraag/i.test(r.knoppen1), 'niveau 1 zonder iets beheerst: geen belofte die niet klopt ("' + r.tekst1.slice(-80).trim() + '")');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Herstel tweede controle: goed'); process.exit(fouten ? 1 : 0);
})();
