// Toetsbalk (Sander 28-12, keuze A): tijdens een toets, instaptoets of meting geen goed of fout in de streepjes bovenin.
// Elke gemaakte vraag wordt een blauw streepje (logo #18337F, in nachtmodus lichter); oefenen houdt groen/rood. Gebruik: POORT=8765 node tools/toetsbalktest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(() => { const uit = {}; if (!S) { S = nieuweStaat(); S.id = 'TEST-TB'; S.naam = 'Test'; S.demo = true } if (!S.niv) S.niv = 3;
    const k = Object.keys(LD).find(k => { try { return maakItem(k, { vorm: 'open', trede: 3, seed: 1 }) } catch (e) { return false } }); Q = { it: maakItem(k, { vorm: 'open', trede: 3, seed: 1 }), keuze: null, klaar: false, start: Date.now() };
    for (const soort of ['toets', 'instap', 'oefen']) { SES = { soort, titel: 'T', n: 5, i: 2, res: [true, false], herst: [], antw: [] }; const d = document.createElement('div'); d.innerHTML = quizHtml(); document.body.appendChild(d);
      const ii = [...d.querySelectorAll('.voortgang i')]; uit[soort] = { kl: ii.slice(0, 2).map(i => i.className), titels: ii.slice(0, 2).map(i => i.title), kleur: getComputedStyle(ii[0]).backgroundColor, tekst: d.querySelector('.voortgang').outerHTML };
      document.body.classList.add('th-nacht'); uit[soort].nacht = getComputedStyle(ii[0]).backgroundColor; document.body.classList.remove('th-nacht'); d.remove() }
    return uit });
  for (const s of ['toets', 'instap']) {
    ok(r[s].kl.join() === 'b,b', `${s}: goed en fout zien er hetzelfde uit (blauw): ${r[s].kl}`);
    ok(r[s].titels.every(t => t === 'gemaakt') && !/goed|fout/.test(r[s].tekst), `${s}: geen "goed" of "fout" in de streepjes, ook niet voor een schermlezer`);
    ok(r[s].kleur === 'rgb(24, 51, 127)', `${s}: blauw van het logo (${r[s].kleur})`);
    ok(r[s].nacht !== r[s].kleur, `${s}: in nachtmodus een lichter blauw (${r[s].nacht})`) }
  ok(r.oefen.kl.join() === 'g,f', 'oefenen: groen en rood blijven: ' + r.oefen.kl);
  await b.close(); console.log(fout ? fout + ' fout(en)' : 'Toetsbalk klopt'); process.exit(fout ? 1 : 0);
})();
