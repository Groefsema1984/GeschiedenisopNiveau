// "Ik heb een koppelcode" in de app (?koppelen=1) na een gedane instaptoets: het koppelscherm, niet "je test is klaar"
// (Typen PR 113, tegencontrole 31). Gebruik: POORT=8765 node tools/koppeltest.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ userAgent: 'Mozilla/5.0 OpNiveauApp/1.0' }), p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  const basis = `http://127.0.0.1:${process.env.POORT || 8765}/`;
  await p.goto(basis + '?test=1', { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.evaluate(() => { localStorage.setItem(opnTestSleutel(), JSON.stringify({ niv: 3, delen: [] })); });
  await p.goto(basis + '?koppelen=1', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => ({ scherm, dicht: /klaar/i.test((document.querySelector('#app') || document.body).textContent.slice(0, 400)) }));
  ok(r.scherm === 'gezinKoppel', 'app met ?koppelen=1 na de instaptoets: koppelscherm (' + JSON.stringify(r) + ')');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Koppelen in de app: goed'); process.exit(fouten ? 1 : 0);
})();
