// Privacy (24-12, keuring 16 GV en GV2): getypte tekst van een kind gaat nooit letterlijk naar de server. Eén strikte witte
// lijst op de waarde zelf (gegevenSchoon), dezelfde als op de server en in de database. Speelt echte fouten via verwerk() en
// controleert de wachtrij naar de server (outbox), de foutenbank, de reservekopieën en de staat na een sync. Alle motorvakken gelijk.
// Draai: node tools/vrijetekstest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8796;
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
const P = t => '[eigen antwoord, ' + [...t].length + ' tekens]';
const GEGEVEN_GEVALLEN = [
  ['12,5', '12,5'], ['hont', 'hont', 'hond'], ['56 cm³', '56 cm³'], ['56cm³', '56cm³'], ['12 meter', '12 meter'], ['€ 5,50', '€ 5,50'], ['3 x 4 = 12', '3 x 4 = 12'],
  ['B', 'B'], ['b', 'B'], ['A-2, B-1', 'A-2, B-1'], ['1 → 3 → 2', '1 → 3 → 2'], ['ja', 'ja'], ['niet waar', 'niet waar'], ['fout', 'fout'],
  ['Eigen aanpak: bijna', 'Eigen aanpak: bijna'], ['Eigen aanpak: bijna · ik heet Lisa', 'Eigen aanpak: bijna'], ['(niet gemaakt)', '(niet gemaakt)'],
  ['zin 2', 'zin 2'], ['zin 3: 12', 'zin 3: 12'], ['zin 3: hont', 'zin 3: hont', 'hond'], ['[eigen antwoord, 32 tekens]', '[eigen antwoord, 32 tekens]'],
  ['zin 3: [eigen antwoord, 13 tekens]', 'zin 3: [eigen antwoord, 13 tekens]'], ['[weggelaten]', '[weggelaten]'],
  ['De Rijn', P('De Rijn')], ['Lisa de Vries', P('Lisa de Vries')], ['ik heet Lisa', P('ik heet Lisa')], ['ik word gepest', P('ik word gepest')],
  ['mijn moeder slaat me', P('mijn moeder slaat me')], ['14000 ik heet Lisa', P('14000 ik heet Lisa')], ['14 Lisa', P('14 Lisa')], ['56 Lisa de Vries m³', P('56 Lisa de Vries m³')],
  ['zin 3: Lisa de Vries', 'zin 3: ' + P('Lisa de Vries')], ['zin 3: Lisa wordt morgen tien jaar.', 'zin 3: ' + P('Lisa wordt morgen tien jaar.')],
  ['zin 2: Lisa loopt naar huis.', 'zin 2: ' + P('Lisa loopt naar huis.')], ['zin 2: Zoë wordt boos.', 'zin 2: ' + P('Zoë wordt boos.')],
  ['zin 3: Haar opa heeft Sem voor haar gekocht', 'zin 3: ' + P('Haar opa heeft Sem voor haar gekocht')], ['zin 2: Ze word boos.', 'zin 2: ' + P('Ze word boos.')],
  ['lisa at gmail dot com', P('lisa at gmail dot com')], ['06.1234.5678', P('06.1234.5678')], ['06 1234 5678', P('06 1234 5678')], ['0612345678', P('0612345678')],
  ['1234AB12', P('1234AB12')], ['1234 AB', P('1234 AB')], ['@lisa_2014', P('@lisa_2014')], ['lisa_2014', P('lisa_2014')], ['a@b.nl', P('a@b.nl')], ['https://a.nl/b', P('https://a.nl/b')],
  ['1-1-2015', P('1-1-2015')], ['3-3-15', P('3-3-15')], ['3.3.2015', P('3.3.2015')], ['12/03/2015', P('12/03/2015')], ['zin 3: 1-1-2015', 'zin 3: ' + P('1-1-2015')],
  ['12 maart 2015', P('12 maart 2015')], ['Dorpsstraat 14 Zwolle', P('Dorpsstraat 14 Zwolle')], ['ik heet Sanne Bakker', P('ik heet Sanne Bakker')],
  ['Eigen aanpak: misschien', P('Eigen aanpak: misschien')], ['lisa2015.de', P('lisa2015.de')], ['1234567', P('1234567')],
  ['hond', 'hond', '<b>hond</b>'], ['Zwolle', 'Zwolle', 'Zwolle'], ['zwole', 'zwole', 'Zwolle'], ['Noord-Holland', 'Noord-Holland', 'Noord-Holland'],
  ['Amsterdam', 'Amsterdam', 'de hoofdstad Amsterdam'], ['zin 3: liep', 'zin 3: liep', 'liep'], ['stap 2: 45', 'stap 2: 45'], ['stap 2: Lisa', 'stap 2: ' + P('Lisa')],
  // GV3-01/02/03 (keuring 16, ronde 3): een los woord alleen als het op het goede antwoord lijkt; geen telefoonnummer als rijtje
  ['Lisa', P('Lisa')], ['Mohammed', P('Mohammed')], ['Lisa', P('Lisa'), '12'], ['Mohammed', P('Mohammed'), 'molen'], ['zin 3: Lisa', 'zin 3: ' + P('Lisa')],
  ['zin 3: Lisa', 'zin 3: ' + P('Lisa'), 'loopt'], ['zin 12: Mohammed', 'zin 12: ' + P('Mohammed')], ['LisaDeVries', P('LisaDeVries'), 'LisaDeVries'],
  ['Lisa-de-Vries', P('Lisa-de-Vries'), 'Lisa-de-Vries'], ['ikheet-lisa-devries', P('ikheet-lisa-devries')], ['LisaJansen', P('LisaJansen'), 'Lisa Jansen'],
  ['ikheetlisadevries', P('ikheetlisadevries')], ["Lisa's", P("Lisa's"), "Lisa's"], ['Dorpsstraat', P('Dorpsstraat')], ['Zwolle', P('Zwolle')], ['Zwolle', P('Zwolle'), '12'],
  ['gepest', P('gepest')], ['mishandeld', P('mishandeld'), 'handel'], ['zin 3: gepest', 'zin 3: ' + P('gepest')], ['06,12,34,56,78', P('06,12,34,56,78')],
  ['06 > 12 > 34 > 56 > 78', P('06 > 12 > 34 > 56 > 78')], ['06;12;34;56;78', P('06;12;34;56;78')], ['zin 3: 06,12,34,56,78', 'zin 3: ' + P('06,12,34,56,78')],
  ['6,12,34,56,78', P('6,12,34,56,78')], ['06-12', '06-12'],
  // GV4-01/04 (keuring 16, ronde 4): korte woorden in 'juist' tellen niet, kleinere marge, stoplijst; spelfouten blijven
  ['Koen', P('Koen'), 'Grieken en Romeinen'], ['Elin', P('Elin'), 'Grieken en Romeinen'], ['Mila', P('Mila'), '82 min'], ['Mia', P('Mia'), '82 min'],
  ['Nina', P('Nina'), '82 min'], ['Finn', P('Finn'), '82 min'], ['Daan', P('Daan'), 'Commissaris van de Koning'], ['Jan', P('Jan'), 'Commissaris van de Koning'],
  ['Can', P('Can'), 'Commissaris van de Koning'], ['Lisa', P('Lisa'), 'Hij liest een boek'], ['Saar', P('Saar'), 'kaas'], ['Lisa', P('Lisa'), 'Lies'],
  ['gepest', P('gepest'), 'gepast'], ['Gepest', P('Gepest'), 'gepakt'], ['misbruikt', P('misbruikt'), 'misbruik'], ['gepest', P('gepest'), 'gepest'],
  ['scool', 'scool', 'school'], ['polietie', 'polietie', 'politie'], ['freind', 'freind', 'friend'], ['bycicle', 'bycicle', 'bicycle'],
  ['gebeurd', 'gebeurd', 'gebeurt'], ['zin 2: loopt', 'zin 2: loopt', 'liep loopt']];
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', x => errs.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(async (GEVALLEN) => {
    if (!S) { try { laad() } catch (e) { } } if (!S) S = Object.assign(nieuweStaat(), { id: 'T1', code: 'X', naam: 'Test', klas: 'groep 7', niv: 3, max: 3 });
    S.demo = false; try { demoModus = false } catch (e) { } S.fb = {}; zetOutbox([]);
    // 1. echte fouten via verwerk(): elke invoer uit de lijst als antwoord op een open vraag
    const lds = LDS.filter(l => vormen(l).includes('open')); const its = [];
    for (const l of lds) { let it; try { it = maakItem(l.id, { trede: 3, vorm: 'open', bron: 'oefen' }) } catch (e) { continue } if (it && it.vorm === 'open' && !Array.isArray(it.opties)) its.push(it); if (its.length >= GEVALLEN.length) break; }
    const verkeerd = [];
    GEVALLEN.forEach(([g, w, j], i) => { const it = its[i % its.length]; const voor = outbox().length;
      try { verwerk(it, { goed: false, zeker: true, gegeven: g, juist: j != null ? j : '7', mis: 'dt' }) } catch (e) { }
      const ev = outbox().slice(voor).find(e => e && e.t === 'fout'); const fb = S.fb[it.key] || Object.values(S.fb).find(f => f && f.ld === it.ld);
      if (!ev || ev.gegeven !== w || (fb && fb.gegeven !== w)) verkeerd.push([g, ev && ev.gegeven, fb && fb.gegeven, w]); });
    const alles = JSON.stringify(outbox().map(e => e && e.gegeven)) + JSON.stringify(Object.values(S.fb).map(f => f && f.gegeven));   // alleen wat het kind typte (juist is onze eigen tekst)
    // 2. keuze en v3 in de app
    const keuze = gegevenVeilig({ vorm: 'mc', opties: [{ t: 'De <b>Rijn</b>' }, { t: 'De Maas' }] }, { gegeven: 'De Rijn' });
    const v3 = gegevenVeilig({ vorm: 'v3' }, { gegeven: 'Eigen aanpak: bijna · ik heet Lisa de Vries' });
    const tekst = [gegevenTekst('B'), gegevenTekst('12,5'), gegevenTekst('')];
    const twee = GEVALLEN.filter(([g, w, j]) => { const a = gegevenSchoon(g, j); return gegevenSchoon(a, j) !== a }).map(x => x[0]);
    // GV3-05: de letter volgt de vaste volgorde van vóór het schudden; het kind ziet op dit apparaat wat het koos (niet op de server)
    const vast = gegevenVeilig({ vorm: 'mc', opties: [{ n: 2, t: 'De Maas' }, { n: 0, t: 'De Rijn' }, { n: 1, t: 'De Waal' }] }, { gegeven: 'De Maas' });
    let echt = null;
    for (const l of LDS.filter(l => vormen(l).includes('mc'))) { let it; try { it = maakItem(l.id, { trede: 3, vorm: 'mc', bron: 'oefen' }) } catch (e) { continue }
      if (!it || !Array.isArray(it.opties) || it.opties.length < 3) continue; const fout = it.opties.find(o => !o.goed); if (!fout) continue;
      const g = fout.t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), voor = outbox().length; S.fb = {};
      verwerk(it, { goed: false, zeker: false, gegeven: g, juist: '7', mis: '' });
      const ev = outbox().slice(voor).find(e => e && e.t === 'fout');
      echt = { ld: it.ld, n: fout.n, letter: ev && ev.gegeven, verwacht: 'ABCDEF'[fout.n], lokaal: (S.fb[it.ld] || {}).kz, evKz: ev && ev.kz, g, opServer: JSON.stringify(outbox()) + JSON.stringify(S) }; break; }
    // GV4-07: een latere open fout op hetzelfde leerdoel vervangt de oude keuze
    let naOpen = null;
    if (echt) { const lo = LDS.find(l => l.id === echt.ld && vormen(l).includes('open')) || LDS.find(l => vormen(l).includes('open') && vormen(l).includes('mc'));
      if (lo) { let im, io; try { im = maakItem(lo.id, { trede: 3, vorm: 'mc', bron: 'oefen' }); io = maakItem(lo.id, { trede: 3, vorm: 'open', bron: 'oefen' }) } catch (e) { }
        if (im && io && Array.isArray(im.opties) && !Array.isArray(io.opties)) { S.fb = {}; const fo = im.opties.find(o => !o.goed);
          if (fo) { verwerk(im, { goed: false, zeker: false, gegeven: fo.t.replace(/<[^>]+>/g, ' ').trim(), juist: '7', mis: '' }); const a = (S.fb[lo.id] || {}).kz;
            verwerk(io, { goed: false, zeker: false, gegeven: '12', juist: '7', mis: '' }); naOpen = { a, b: (S.fb[lo.id] || {}).kz || '', g: (S.fb[lo.id] || {}).gegeven }; } } } }
    if (echt) echt.naOpen = naOpen; 
    // 3. oude staat op dit apparaat (live app: fb met vorm mc en ruwe tekst), reservekopieën en geneste wachtrij
    S.gv = 0; S.fb = { oud1: { ld: 'x', vorm: 'mc', gegeven: 'ik heet Lisa de Vries', juist: '12' }, oud2: { vorm: 'open', gegeven: '125', juist: '12,5' } };
    S.toetsen = (S.toetsen || []).concat([{ score: 7, antw: [{ goed: false, gegeven: 'mijn moeder slaat me' }] }]);
    bewaar(false); bewaar(false);   // de reserve bevat nu ook de ruwe staat
    localStorage.setItem(KEY + '-v1-kopie', JSON.stringify({ fb: { o: { gegeven: 'Dorpsstraat 14 Zwolle' } } }));
    zetOutbox([{ t: 'fout', eid: 'oud', vorm: 'open', gegeven: '1-1-2015', items: [{ gegeven: 'ik heet Sanne Bakker' }] }]);
    laad();
    const naLaden = { s: JSON.stringify(S), ob: JSON.stringify(outbox()), res: localStorage.getItem(KEY + '-reserve') || '', vk: localStorage.getItem(KEY + '-v1-kopie') || '', gv: S.gv, getal: S.fb.oud2 && S.fb.oud2.gegeven };
    // 4. een sync die een oude staat van de server terugkrijgt (ander apparaat met de oude app)
    const oudApi = api, oudSrv = S.srv; let naSync = '', syncFout = '';
    try {
      api = async () => ({ ok: true, staat: Object.assign({}, S, { upd: (S.upd || 0) + 99999, fb: Object.assign({}, S.fb, { srv1: { vorm: 'mc', gegeven: 'Dorpsstraat 14 Zwolle', juist: '3' } }) }) });
      S.srv = 'http://127.0.0.1:9/nep'; S.id = S.id || 'T1'; S.code = S.code || 'X'; S.demo = false;
      await sync(); naSync = JSON.stringify(S) + (localStorage.getItem(KEY) || '');
    } catch (e) { syncFout = e.message } finally { api = oudApi; S.srv = oudSrv; }
    return { n: GEVALLEN.length, its: its.length, verkeerd, alles, keuze, v3, tekst, twee, naLaden, naSync, syncFout, vast, echt: echt && { n: echt.n, letter: echt.letter, verwacht: echt.verwacht, lokaal: echt.lokaal, evKz: echt.evKz, g: echt.g, naOpen: echt.naOpen } };
  }, GEGEVEN_GEVALLEN);
  ok(r.its >= 5 && !r.verkeerd.length, 'echte fouten via verwerk(): ' + r.n + ' invoeren geven in het event en de foutenbank precies de verwachte uitkomst ' + JSON.stringify(r.verkeerd.slice(0, 4)));
  ok(!/Lisa|Sanne|Sem|Zoë|moeder|gepest|Dorpsstraat|@|gmail|2015|5678/.test(r.alles), 'geen namen in zinnen, adressen, datums, mail of telefoon in de wachtrij of de foutenbank');
  ok(r.keuze === 'A' && r.v3 === 'Eigen aanpak: bijna', 'een eigen keuze gaat als letter mee, bij v3 alleen het oordeel (' + r.keuze + ', ' + r.v3 + ')');
  ok(r.tekst[0] === 'keuze B' && r.tekst[1] === '12,5' && r.tekst[2] === '', 'op het scherm heet een keuze "keuze B"');
  ok(!r.twee.length, 'twee keer schoonmaken geeft hetzelfde ' + JSON.stringify(r.twee));
  ok(r.vast === 'C' && r.echt && typeof r.echt.n === 'number' && r.echt.letter === r.echt.verwacht, 'een keuze gaat als letter in de vaste volgorde van vóór het schudden (GV3-05) ' + JSON.stringify([r.vast, r.echt]));
  ok(r.echt && r.echt.lokaal === r.echt.g && r.echt.evKz === r.echt.g, 'kind (foutenbank) en docent (fout-event kz) zien de gekozen optie als onze eigen tekst (GV4-11) ' + JSON.stringify(r.echt));
  ok(r.echt && (!r.echt.naOpen || (r.echt.naOpen.a && r.echt.naOpen.b === '' && r.echt.naOpen.g === '12')), 'een latere open fout vervangt de oude keuze in de foutenbank (GV4-07) ' + JSON.stringify(r.echt && r.echt.naOpen));
  const nl = r.naLaden, weg = /Lisa|moeder|Dorpsstraat|Zwolle|Sanne|1-1-2015/;
  ok(!weg.test(nl.s) && !weg.test(nl.ob) && nl.gv === 3 && nl.getal === '125', 'na het laden: oude foutenbank (ook vorm mc), toetsen en geneste wachtrij schoon ' + (nl.s.match(/.{0,30}(Lisa|moeder|Dorps).{0,20}/) || [''])[0]);
  ok(!weg.test(nl.res) && !weg.test(nl.vk), 'ook de reservekopie en de kopie van vóór de migratie zijn schoon');
  ok(!r.syncFout && r.naSync && !/Dorpsstraat|Zwolle/.test(r.naSync), 'na een sync met een oude staat van de server: meteen schoon ' + r.syncFout);
  ok(!errs.length, 'geen JavaScript-fouten ' + errs.slice(0, 3).join(' | '));
  await b.close(); if (srv) srv.kill();
  console.log(fouten ? '\n' + fouten + ' vrijetekstest(s) mislukt' : '\nGetypte tekst blijft op het apparaat'); process.exit(fouten ? 1 : 0);
})();
