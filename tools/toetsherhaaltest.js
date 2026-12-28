// Nooit twee keer dezelfde vraag in één toets (melding Sander 28-12: één vraag kwam drie keer in de instaptoets van Digitaal).
// Speelt veel instaptoetsen (wisselend goed en fout, dus ook zakken en stijgen) en niveautoetsen en vergelijkt wat het kind ziet,
// ook als alleen de volgorde van de keuzes of paren anders is. Gebruik: POORT=8765 node tools/toetsdubbeltest.js [aantal per groep]
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765, N = +process.argv[2] || 60;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(N => {
    let z = 28122026; Math.random = () => { z = (z + 0x6D2B79F5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
    const kaal = t => String(t == null ? '' : t).replace(/<[^>]+>/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
    // wat het kind ziet, los van de volgorde van de keuzes
    const zicht = it => { const d = document.createElement('div'); d.innerHTML = itemHtml(it); return it.vorm === 'volgorde' ? 'volgorde ' + kaal(it.vvraag) + it.stappen.map(x => kaal(Array.isArray(x) ? x[0] : x)).sort().join('|')
      : it.vorm === 'koppel' ? 'koppel ' + it.paren.map(x => kaal(JSON.stringify(x))).sort().join('|') : it.vorm === 'tik' ? 'tik ' + kaal(it.tik.vraag) + it.tik.woorden.map(kaal).sort().join('|')
      : it.vorm === 'sab' ? 'sab ' + kaal(JSON.stringify(it.sab)) : 'vraag ' + kaal(it.vraag) + kaal(it.tekst) + String(it.fig || '').replace(/\s+/g, ' ') + '|' + kaal(it.antw) + '|' + [].concat(it.opts || it.opties || it.keuzes || []).map(x => kaal(typeof x === 'object' ? JSON.stringify(x) : x)).sort().join('|') };
    const uit = { instap: 0, vragen: 0, instapDubbel: {}, instapMet: 0, toets: 0, toetsDubbel: {}, toetsMet: 0, drieMc: 0, vormen: {} };
    const tel = (items, doel, met) => { const g = {}; let d = 0; items.forEach(it => { const k = zicht(it); g[k] = (g[k] || 0) + 1; if (g[k] > 1) { d++; doel[it.ld + ' ' + k.slice(0, 80)] = Math.max(doel[it.ld + ' ' + k.slice(0, 80)] || 0, g[k]) } }); if (d) uit[met]++ };
    const nieuw = g => { S = nieuweStaat(); Object.assign(S, { id: 'TEST-DB', naam: 'Test', demo: true, klas: 'groep ' + g }) };
    toonItem = it => { Q = { it, keuze: null, klaar: false, start: Date.now() } };
    for (let g = 3; g <= 8; g++) for (let n = 0; n < N; n++) { nieuw(g); const kans = [.2, .5, .75, 1][n % 4]; startInstap(); const gezien = [];
      for (let i = 0; i < 40 && scherm !== 'uitslag'; i++) { gezien.push(Q.it); uit.vormen[Q.it.vorm] = (uit.vormen[Q.it.vorm] || 0) + 1; instapAntwoord({ goed: Math.random() < kans, gegeven: 'x', juist: 'y', zeker: Math.random() < .7 }) }
      go('home'); uit.instap++; uit.vragen += gezien.length; tel(gezien, uit.instapDubbel, 'instapMet'); if (gezien.some((x, i) => i > 1 && [0, 1, 2].every(k => gezien[i - k].vorm === 'mc'))) uit.drieMc++ }
    for (let niv = 1; niv <= (typeof NIV_OPEN!=="undefined"?NIV_OPEN:nivMax()); niv++) for (let n = 0; n < N; n++) { nieuw(Math.min(8, niv + 2)); S.niv = S.max = niv; startToets(niv); uit.toets++; tel(SES.items, uit.toetsDubbel, 'toetsMet') }
    return uit }, N);
  const lijst = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `\n    ${n}x ${k}`).join('');
  console.log(`  ${r.instap} instaptoetsen (${r.vragen} vragen, ${JSON.stringify(r.vormen)}), ${r.toets} niveautoetsen`);
  ok(r.vragen >= r.instap * 10, 'de instaptoetsen zijn helemaal gespeeld');
  ok(!r.instapMet, `instaptoets: geen vraag twee keer (${r.instapMet} toetsen met een herhaling)` + lijst(r.instapDubbel));
  ok(!r.toetsMet, `niveautoets: geen vraag twee keer (${r.toetsMet} toetsen met een herhaling)` + lijst(r.toetsDubbel));
  ok(!r.drieMc, `nooit drie keer meerkeuze achter elkaar in de instaptoets (${r.drieMc})`);
  await b.close(); console.log(fout ? fout + ' fout(en)' : 'Geen dubbele vragen'); process.exit(fout ? 1 : 0);
})();
