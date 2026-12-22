// Scherm na de gratis instaptoets (opnTestDicht in opnapp.js), alle vakken gelijk.
// Groep 3-4: korte zinnen (hooguit 8 woorden), geen niveaugetal, een Lees voor-knop. Net klaar: "Goed gedaan" en één keer vanzelf
// voorlezen. Later terug: "Deze toets heb je al gedaan." en wachten op de knop. Groep 5 en hoger: het gewone scherm.
// Keuring Onderwijskwaliteit 22-12 (topo-pr94-22-12.tsv, vervolg-jong-22-12.tsv). Draai: node tools/vervolgjongtest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8798;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
const woorden = t => Math.max(0, ...t.split(/[.!?]+/).map(z => z.trim().split(/\s+/).filter(Boolean).length));
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch();
  // soort: 'app' = groep uit de app (OPN_GROEP), 'opslag' = groep alleen in de opslag van het vak
  const toon = async (g, soort, oud) => {
    const c = await b.newContext(); const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
    await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
    await p.goto(`http://127.0.0.1:${poort}/index.html?schil=1&test=1${soort === 'app' ? '&groep=' + g : ''}`); await p.waitForTimeout(1500);
    const r = await p.evaluate(async ([g, soort, oud]) => {
      if (soort === 'app') globalThis.OPN_GROEP = g; else { globalThis.OPN_GROEP = 0; if (typeof S !== 'undefined' && S) { S.klas = 'groep ' + g; S.groep = g; } }
      localStorage.setItem(opnTestSleutel(), JSON.stringify({ n: 2, t: Date.now() - (oud ? 86400000 : 5000) }));
      window.__lees = 0; for (const f of ['zegNu', 'aoedeLees', 'speelStukken']) if (typeof globalThis[f] === 'function') globalThis[f] = () => { window.__lees++; };
      opnTestDicht(); opnTestDicht(); await new Promise(r => setTimeout(r, 900)); const el = document.getElementById('app') || document.body;
      const tekst = [...el.querySelectorAll('h2,p')].filter(x => !/Voor ouders/.test(x.textContent)).map(x => x.textContent);
      return { t: tekst.join('. '), kop: (el.querySelector('h2') || {}).textContent || '', een: tekst.some(x => /één keer/.test(x)), lees: !!document.getElementById('opnTestLees'),
        niveau: /niveau \d/i.test(el.textContent), koppel: !!document.getElementById('opnTestKoppel'), gelezen: window.__lees, focus: document.activeElement && document.activeElement.tagName };
    }, [g, soort, oud]);
    await c.close(); return { ...r, e };
  };
  for (const g of [3, 4]) {
    const r = await toon(g, 'app', false);
    ok(r.lees && r.koppel && r.een, `groep ${g}: Lees voor, Ik heb een koppelcode en "één keer" staan er`);
    ok(woorden(r.t) <= 8 && !r.niveau, `groep ${g}: hooguit 8 woorden per zin, geen niveaugetal (${woorden(r.t)})`);
    ok(/Goed gedaan/.test(r.kop) && r.gelezen === 1, `groep ${g}, net klaar: "Goed gedaan" en precies één keer vanzelf voorgelezen (${r.gelezen})`);
    ok(r.focus === 'H2', `groep ${g}: de focus staat op de kop`);
    ok(!r.e.length, `groep ${g}: geen scriptfouten${r.e.length ? ' (' + r.e[0] + ')' : ''}`);
    const o = await toon(g, 'app', true);
    ok(/al gedaan/.test(o.kop) && o.gelezen === 0, `groep ${g}, later terug: "al gedaan" en niet vanzelf voorlezen (${o.gelezen})`);
    const s = await toon(g, 'opslag', false);
    ok(s.lees && !s.niveau, `groep ${g} zonder groep uit de app (groep uit de vakopslag): ook het korte scherm`);
  }
  const r6 = await toon(6, 'app', false);
  ok(!r6.lees && r6.koppel && !r6.e.length, 'groep 6: het gewone scherm');
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Scherm na de instaptoets klopt voor groep 3-4'); process.exit(fout ? 1 : 0);
})();
