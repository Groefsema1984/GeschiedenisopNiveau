// Proef "minder nieuwe stof onder 75%" (keuze Sander 1-1-2027): groep n maakt eerst begonnen leerdoelen af, groep o niet.
// Gebruik: POORT=8765 node tools/bezigproeftest.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const echt = proefGroep; S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 5; S.gezin = true; S.id = 'TEST-1';
    const u = { thuis: bezigProef(), };
    S.school = true; u.school = bezigProef(); S.school = false;
    const lds = LDS.filter(l => l.niv === 5 && !l.regio); const begonnen = [].concat(...DOMEINEN.map(d => lds.filter(l => l.dom === d.id).slice(0, 3).map(l => l.id)));
    const N = 200;   // 40 was te weinig: bij p = 0,25 is een verschil van 8 ongeveer 2 sd, dus 1 op 20 runs vals rood (CI Gesch 2-1-2027)
    const meet = (g, score) => { proefGroep = (l, v) => v === 'bezig75' ? g : ''; let raak = 0, tag = '';
      for (let k = 0; k < N; k++) { S.ld = {}; begonnen.forEach(id => S.ld[id] = { b: 40, n: 3, tr: 2, rij: 0, frij: 1, l: Date.now() - 3600e3, u: Date.now() - 3600e3 }); S.fb = {};
        S.rec = Array.from({ length: 10 }, (_, i) => i < score * 10 ? 1 : 0);
        const it = volgende({ modus: 'slim', recent: [] }); if (it && begonnen.includes(it.ld)) raak++; if (it && it.proef && it.proef.bezig75) tag = it.proef.bezig75; }
      return { raak, tag }; };
    u.n6 = meet('n', .6); u.o6 = meet('o', .6); u.n8 = meet('n', .8); u.o8 = meet('o', .8);
    proefGroep = echt; return u;
  });
  ok(['n', 'o'].includes(r.thuis) && r.school === '', 'alleen thuiskinderen doen mee aan de proef (thuis ' + r.thuis + ', school "' + r.school + '")');
  ok(r.n6.raak > r.o6.raak + 40, `onder 75% goed: groep n kiest vaker een begonnen leerdoel (${r.n6.raak} tegen ${r.o6.raak} van 200)`);
  ok(Math.abs(r.n8.raak - r.o8.raak) <= 30, `op 80% goed: geen verschil tussen de groepen (${r.n8.raak} en ${r.o8.raak} van 200; grens 30, ruim 3 sd)`);
  ok(r.n6.tag === 'n' && r.o6.tag === 'o', 'de groep gaat mee in het leer-event (proef.bezig75)');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Proef minder nieuwe stof: goed'); process.exit(fouten ? 1 : 0);
})();
