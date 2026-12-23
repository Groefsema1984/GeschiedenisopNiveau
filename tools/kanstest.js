// Vraagkeuze op 75-85% kans goed (rapport grote ronde 22-12, wetenschapspunt 4.1, Vermeiren e.a. 2025): krijgt de app van de
// server per sjabloon een p-waarde (sterke en zwakke leerlingen apart), dan krijgt een vorm met een verwachte kans van 75-85%
// goed een extra beurt binnen het leerdoel. Zonder gegevens verandert er niets. Alle motorvakken gelijk.
// Draai: node tools/kanstest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8796;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    if (typeof S === 'undefined' || !S) { try { laad() } catch (e) { } } if (!S) S = nieuweStaat();
    const ld = LD[Object.keys(LD)[0]]; const vs = ['mc', 'open', 'tik'];
    const tel = (l, v) => l.filter(x => x === v).length;
    const oud = JSON.stringify(SJ); const uit = {};
    SJ = { blok: [], sterk: [], kans: {}, t: 0 }; uit.leeg = JSON.stringify(sjabloonFilter(ld, vs)) === JSON.stringify(vs);
    SJ.kans[sjKey(ld.id, 'open')] = { s: 95, z: 80 }; SJ.kans[sjKey(ld.id, 'mc')] = { s: 80, z: 97 };
    S.ld = {}; S.niv = ld.niv;   // geen beheersing: zwakke leerling -> p voor zwak
    const zwak = sjabloonFilter(ld, vs); uit.zwak = tel(zwak, 'open') === 2 && tel(zwak, 'mc') === 1 && tel(zwak, 'tik') === 1;
    S.niv = ld.niv + 1;            // leerdoel onder het eigen niveau: sterke leerling -> p voor sterk
    const sterk = sjabloonFilter(ld, vs); uit.sterk = tel(sterk, 'mc') === 2 && tel(sterk, 'open') === 1;
    SJ.kans = { [sjKey(ld.id, 'open')]: { z: 60 } }; S.niv = ld.niv; uit.buiten = tel(sjabloonFilter(ld, vs), 'open') === 1;
    SJ.kans = 'kapot'; try { uit.kapot = sjabloonFilter(ld, vs).length === 3 } catch (x) { uit.kapot = false }
    SJ = JSON.parse(oud); return uit;
  });
  ok(r.leeg, 'zonder p-waarden: vraagkeuze ongewijzigd');
  ok(r.zwak, 'zwakke leerling: vorm met 80% kans goed (voor zwakke leerlingen) krijgt een extra beurt');
  ok(r.sterk, 'sterke leerling: de p-waarde voor sterke leerlingen telt');
  ok(r.buiten, 'kans buiten 75-85%: geen extra beurt');
  ok(r.kapot, 'onverwachte gegevens van de server: geen fout');
  ok(!e.length, 'geen scriptfouten' + (e.length ? ': ' + e[0] : ''));
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Vraagkeuze kiest vaker de vorm met 75-85% kans goed');
  process.exit(fout ? 1 : 0);
})();
