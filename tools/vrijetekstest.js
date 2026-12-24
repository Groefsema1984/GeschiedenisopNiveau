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
    const extra = {
      sabNaam: gegevenVeilig({ vorm: 'sab' }, { gegeven: 'zin 3: Lisa de Vries', juist: 'Hij loopt naar huis.', mis: 'dt' }),
      sabAdres: gegevenVeilig({ vorm: 'sab' }, { gegeven: 'zin 2: Dorpsstraat 12, 1234 AB Utrecht', juist: 'Ze wordt boos.', mis: 'dt' }),
      sabGoed: gegevenVeilig({ vorm: 'sab' }, { gegeven: 'zin 2: Ze word boos.', juist: 'Ze wordt boos.', mis: 'dt' }),
      getalTekst: gegevenVeilig({ vorm: 'open' }, { gegeven: '14000 ik heet Lisa', juist: '1400', mis: 'misconceptie' }),
      eenheidTekst: gegevenVeilig({ vorm: 'open', eenheden: ['m³', 'cm³'] }, { gegeven: '56 Lisa de Vries m³', juist: '56', mis: 'eenheid' }),
      eenheidGoed: gegevenVeilig({ vorm: 'open', eenheden: ['m³', 'cm³'] }, { gegeven: '56 cm³', juist: '56', mis: 'eenheid' }),
      v3Raar: gegevenVeilig({ vorm: 'v3' }, { gegeven: 'Lisa de Vries' }),
      alSchoon: gegevenVeilig({ vorm: 'open' }, { gegeven: '[eigen antwoord, 32 tekens]' }) };
    const alles = JSON.stringify(outbox()) + JSON.stringify(S.fb), nev = outbox().length;
    // oude foutenbank en wachtrij op dit apparaat worden bij het laden één keer opgeschoond
    S.gv = 0; S.fb = { oud1: { ld: 'x', vorm: 'open', gegeven: 'ik heet Lisa de Vries, Dorpsstraat 12 Zwolle', juist: '12' }, oud2: { vorm: 'open', gegeven: '125', juist: '12,5' } };
    bewaar(false); zetOutbox([{ t: 'fout', eid: 'oud', vorm: 'open', gegeven: 'Lisa de Vries 1234 AB 12', juist: '7' }]);
    laad(); const naLaden = { fb: JSON.stringify(S.fb), ob: JSON.stringify(outbox()), gv: S.gv, getal: S.fb && S.fb.oud2 && S.fb.oud2.gegeven };

    return { n, alles, v3, gevallen, extra, naLaden, nev };
  });
  ok(r.n >= 10 && r.nev > 0, 'fouten in open vragen gespeeld: ' + r.n + ' vragen, ' + r.nev + ' events');
  ok(!/Lauren|Jansen|@|0612345678|https?:/.test(r.alles), 'geen getypte tekst in de events of de foutenbank ' + (r.alles.match(/.{0,40}(Lauren|@|0612).{0,20}/) || [''])[0]);
  ok(/\[eigen antwoord, \d+ tekens\]/.test(r.alles), 'in plaats daarvan staat er hoe lang het antwoord was');
  ok(r.v3 === 'Eigen aanpak: bijna', 'v3: alleen het eigen oordeel gaat mee (' + r.v3 + ')');
  const g = r.gevallen;
  ok(g.getal === '12,5' && g.woord === 'hont' && g.keuze === 'De Rijn', 'getal, één woord en een eigen keuze blijven bewaard ' + JSON.stringify(g));
  ok(/^\[eigen antwoord/.test(g.telefoon) && /^\[eigen antwoord/.test(g.zin) && /^\[eigen antwoord/.test(g.mail) && /^\[eigen antwoord/.test(g.naam), 'telefoonnummer, zin, mailadres en een los ander woord (naam) niet');
  const x = r.extra;
  ok(x.sabNaam === 'zin 3: [eigen antwoord, 13 tekens]' && /^zin 2: \[eigen antwoord/.test(x.sabAdres), 'saboteur: een naam of adres gaat niet mee, ook niet met een bekende denkfout ' + JSON.stringify([x.sabNaam, x.sabAdres]));
  ok(x.sabGoed === 'zin 2: Ze word boos.', 'saboteur: een verbetering die bijna goed is, gaat wel mee (' + x.sabGoed + ')');
  ok(/^\[eigen antwoord/.test(x.getalTekst) && /^\[eigen antwoord/.test(x.eenheidTekst), 'getal met tekst of eenheid met tekst: niet mee, ook niet met een denkfout ' + JSON.stringify([x.getalTekst, x.eenheidTekst]));
  ok(x.eenheidGoed === '56 cm³' && x.alSchoon === '[eigen antwoord, 32 tekens]' && /^\[eigen antwoord/.test(x.v3Raar), 'getal met eenheid uit de lijst blijft; al schoongemaakt blijft gelijk; v3 zonder oordeel niet mee');
  const nl = r.naLaden;
  ok(!/Lisa|Dorpsstraat|Zwolle|1234 AB/.test(nl.fb + nl.ob) && nl.gv === 1 && nl.getal === '125', 'oude foutenbank en wachtrij op het apparaat zijn na het laden schoon ' + (nl.fb + nl.ob).slice(0, 160));
  ok(!errs.length, 'geen JavaScript-fouten ' + errs.slice(0, 3).join(' | '));
  await b.close(); if (srv) srv.kill();
  console.log(fouten ? '\n' + fouten + ' vrijetekstest(s) mislukt' : '\nGetypte tekst blijft op het apparaat'); process.exit(fouten ? 1 : 0);
})();
