// Leereffect anoniem meten (rapport grote ronde 22-12, §5.1 en §5.2). Alle motorvakken gelijk.
//  - een herhalingsmoment stuurt bron, de stap in het schema (h) en de dagen sinds de vorige keer (dg) mee;
//  - de eindmeting stuurt groei op geoefende en op niet-geoefende leerdoelen (controle binnen het kind), alleen getallen.
// Draai: node tools/leereffecttest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8795;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    if (typeof S === 'undefined' || !S) { try { laad() } catch (e) { } } if (!S) S = nieuweStaat();
    const uit = {}; const ids = Object.keys(LD); const ld = ids[0];
    S.ld = {}; S.ld[ld] = { b: 1, h: 2, hd: Date.now() - 864e5 };     // stap 2 = 14 dagen, één dag te laat
    uit.her = herhaalVelden({ ld, bron: 'onderhoud' }); uit.geen = herhaalVelden({ ld, bron: 'oefen' });
    // eindmeting: 2 leerdoelen geoefend (p3 +5), 2 niet
    const l = ids.slice(0, 4), voor = { tijd: Date.now() - 30 * 864e5, niv: 3, perLd: {}, oef: {} }, na = { tijd: Date.now(), niv: 3, perLd: {}, oef: {} };
    l.forEach((id, i) => { voor.perLd[id] = [2, 1]; voor.oef[id] = 1; na.perLd[id] = i < 2 ? [2, 2] : [2, 1]; na.oef[id] = i < 2 ? 6 : 2 });
    uit.eff = metingEffect(voor, na); uit.leeg = metingEffect({}, na);
    return uit;
  });
  ok(r.her.h === 2 && r.her.dg === 15, `herhalingsmoment: stap ${r.her.h}, ${r.her.dg} dagen sinds de vorige keer`);
  ok(!Object.keys(r.geen).length, 'gewone oefenvraag: geen herhaalvelden');
  ok(r.eff && r.eff.t === 'metingeffect' && r.eff.geoefend.n === 2 && r.eff.geoefend.voor === 50 && r.eff.geoefend.na === 100 && r.eff.niet.n === 2 && r.eff.niet.na === 50 && r.eff.dagen === 30, 'eindmeting: groei geoefend (50 naar 100) en niet geoefend (50 naar 50)');
  ok(!/naam|klas|antw|gegeven/i.test(JSON.stringify(r.eff)), 'alleen getallen, geen naam of antwoorden');
  ok(r.leeg === null, 'zonder startmeting per leerdoel: geen event');
  ok(!e.length, 'geen scriptfouten' + (e.length ? ': ' + e[0] : ''));
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Leereffect wordt anoniem gemeten');
  process.exit(fout ? 1 : 0);
})();
