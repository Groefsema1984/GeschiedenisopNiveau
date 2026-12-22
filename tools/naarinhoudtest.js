// "Naar de inhoud"-link (WCAG 2.4.1, rapport grote ronde 22-12): de eerste Tab geeft een zichtbare link, Enter zet de focus
// op de inhoud. Zonder toetsenbord blijft de link uit beeld. Alle motorvakken gelijk. Draai: node tools/naarinhoudtest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8794;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const uit = await p.evaluate(() => { const a = document.querySelector('.naarinhoud'); return a ? a.getBoundingClientRect().bottom : 999 });
  ok(uit <= 0, 'zonder toetsenbord staat de link buiten beeld');
  await p.keyboard.press('Tab');
  const f = await p.evaluate(() => { const a = document.activeElement; return { klas: a.className, tekst: a.textContent, top: a.getBoundingClientRect().top } });
  ok(f.klas === 'naarinhoud' && f.tekst === 'Naar de inhoud' && f.top >= 0, 'eerste Tab: zichtbare link "Naar de inhoud"');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'app'), 'Enter: de focus staat op de inhoud');
  ok(!e.length, 'geen scriptfouten' + (e.length ? ': ' + e[0] : ''));
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Naar de inhoud werkt');
  process.exit(fout ? 1 : 0);
})();
