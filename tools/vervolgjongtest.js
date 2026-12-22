// Scherm na de gratis instaptoets (opnTestDicht in opnapp.js), alle vakken gelijk.
// Groep 3-4: korte zinnen (hooguit 8 woorden), geen niveaugetal, een Lees voor-knop. Groep 5 en hoger: het gewone scherm.
// Keuring Onderwijskwaliteit 22-12 (topo-pr94-22-12.tsv, vervolgscherm). Draai: node tools/vervolgjongtest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8798;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
const woorden = t => Math.max(0, ...t.split(/[.!?]+/).map(z => z.trim().split(/\s+/).filter(Boolean).length));
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch();
  for (const g of [3, 4, 6]) {
    const c = await b.newContext(); const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
    await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
    await p.goto(`http://127.0.0.1:${poort}/index.html?schil=1&groep=${g}&test=1`); await p.waitForTimeout(1500);
    const r = await p.evaluate(async (g) => { globalThis.OPN_GROEP = g; window.__lees = 0;
      for (const f of ['zegNu', 'aoedeLees', 'speelStukken']) if (typeof globalThis[f] === 'function') { const echt = globalThis[f]; globalThis[f] = (...a) => { window.__lees++; }; }
      opnTestDicht(); await new Promise(r => setTimeout(r, 700)); const el = document.getElementById('app') || document.body;
      return { t: [...el.querySelectorAll('h2,p')].filter(x => !/Voor ouders/.test(x.textContent)).map(x => x.textContent).join('. '), lees: !!document.getElementById('opnTestLees'), niveau: /niveau \d/i.test(el.textContent), koppel: !!document.getElementById('opnTestKoppel'), gelezen: window.__lees } }, g);
    if (g <= 4) {
      ok(r.lees && r.koppel, `groep ${g}: Lees voor en Ik heb een koppelcode staan er`);
      ok(woorden(r.t) <= 8, `groep ${g}: hooguit 8 woorden per zin (${woorden(r.t)})`);
      ok(!r.niveau, `groep ${g}: geen niveaugetal`);
      ok(r.gelezen > 0, `groep ${g}: de stem leest het vanzelf voor`);
    } else ok(!r.lees && r.koppel, `groep ${g}: het gewone scherm`);
    ok(!e.length, `groep ${g}: geen scriptfouten${e.length ? ' (' + e[0] + ')' : ''}`);
    await c.close();
  }
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Scherm na de instaptoets klopt voor groep 3-4'); process.exit(fout ? 1 : 0);
})();
