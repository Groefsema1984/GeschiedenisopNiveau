// Privacy (24-12): getypte tekst van een kind gaat nooit letterlijk naar de server. Speelt fouten met vrije tekst in open vragen
// en controleert de wachtrij naar de server (outbox), de foutenbank in de staat en de melding. Alle motorvakken gelijk.
// Draai: node tools/vrijetekstest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8796;
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', x => errs.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    if (!S) { try { laad() } catch (e) { } } if (!S) S = Object.assign(nieuweStaat(), { id: 'T1', code: 'X', naam: 'Test', klas: 'groep 7', niv: 3, max: 3 });
    S.demo = false; try { demoModus = false } catch (e) { } S.fb = {}; zetOutbox([]);
    const GEHEIM = 'ik heet Lauren Jansen, mail lauren@voorbeeld.nl of bel 0612345678 https://x.nl';
    const lds = LDS.filter(l => vormen(l).includes('open')).slice(0, 60); let n = 0;
    for (const l of lds) { let it; try { it = maakItem(l.id, { trede: 3, vorm: 'open', bron: 'oefen' }) } catch (e) { continue }
      if (!it || it.vorm !== 'open') continue; n++;
      try { verwerk(it, { goed: false, zeker: true, gegeven: GEHEIM, juist: String(it.antw == null ? '' : it.antw) }) } catch (e) { } }
    // v3: eigen aanpak gaat niet mee, het eigen oordeel wel
    const v3 = gegevenVeilig({ vorm: 'v3' }, { gegeven: 'Eigen aanpak: bijna · ' + GEHEIM });
    const gevallen = {
      getal: gegevenVeilig({ vorm: 'open' }, { gegeven: '12,5' }), telefoon: gegevenVeilig({ vorm: 'open' }, { gegeven: '0612345678' }),
      woord: gegevenVeilig({ vorm: 'open' }, { gegeven: 'hont', juist: 'hond' }), naam: gegevenVeilig({ vorm: 'open' }, { gegeven: 'Lauren', juist: 'hond' }), zin: gegevenVeilig({ vorm: 'open' }, { gegeven: GEHEIM }),
      keuze: gegevenVeilig({ vorm: 'mc', opties: [{ t: 'De <b>Rijn</b>' }, { t: 'De Maas' }] }, { gegeven: 'De Rijn' }),
      mail: gegevenVeilig({ vorm: 'open' }, { gegeven: 'a@b.nl' }) };
    const alles = JSON.stringify(outbox()) + JSON.stringify(S.fb);
    return { n, alles, v3, gevallen, nev: outbox().length };
  });
  ok(r.n >= 10 && r.nev > 0, 'fouten in open vragen gespeeld: ' + r.n + ' vragen, ' + r.nev + ' events');
  ok(!/Lauren|Jansen|@|0612345678|https?:/.test(r.alles), 'geen getypte tekst in de events of de foutenbank ' + (r.alles.match(/.{0,40}(Lauren|@|0612).{0,20}/) || [''])[0]);
  ok(/\[eigen antwoord, \d+ tekens\]/.test(r.alles), 'in plaats daarvan staat er hoe lang het antwoord was');
  ok(r.v3 === 'Eigen aanpak: bijna', 'v3: alleen het eigen oordeel gaat mee (' + r.v3 + ')');
  const g = r.gevallen;
  ok(g.getal === '12,5' && g.woord === 'hont' && g.keuze === 'De Rijn', 'getal, één woord en een eigen keuze blijven bewaard ' + JSON.stringify(g));
  ok(/^\[eigen antwoord/.test(g.telefoon) && /^\[eigen antwoord/.test(g.zin) && /^\[eigen antwoord/.test(g.mail) && /^\[eigen antwoord/.test(g.naam), 'telefoonnummer, zin, mailadres en een los ander woord (naam) niet');
  ok(!errs.length, 'geen JavaScript-fouten ' + errs.slice(0, 3).join(' | '));
  await b.close(); if (srv) srv.kill();
  console.log(fouten ? '\n' + fouten + ' vrijetekstest(s) mislukt' : '\nGetypte tekst blijft op het apparaat'); process.exit(fouten ? 1 : 0);
})();
