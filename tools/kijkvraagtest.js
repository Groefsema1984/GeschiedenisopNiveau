// Filmpjes terug in de apps (Sander 29-12, "Ja, alle drie"; src/kijkvraag.js, gedeeld in de zes motorvakken):
// kijkvraag na het uitkijken (1 tot 3 foute antwoorden, terugkijken vanaf de seconde), het filmpje als hulp in de herhaling,
// en de filmmeting (groep n filmpje + kijkvraag, groep o alleen de uitleg; daarna proef.film op de vragen van dat leerdoel).
// Gebruik: POORT=8765 node tools/kijkvraagtest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(() => {
    const u = {};
    // 1. lezen van de vragen
    u.lees3 = kvLees('Wat zag je?|Een boom|Een huis|Een auto|Een fiets|12|Uitleg.');
    u.lees1 = kvLees('Wat zag je?|Ja|Nee|5|Uitleg.');
    u.leesFout = [kvLees('a|b|c'), kvLees('a|b|b|3|u'), kvLees('a|b|c|x|u'), kvLees('a|b|c|d|e|f|3|u')];
    // 2. filmlijst nabootsen (Geschiedenis heeft UFILMS, de andere vakken FILMS)
    if (!S) { S = nieuweStaat(); S.id = 'TEST-KV'; S.naam = 'Test' }
    const l = LDS.find(x => x.uitleg && !x.hd) || LDS[0]; const f = { id: 'kv-test', vak: FILM_VAK, groep: filmGroep(l.niv), titel: 'Testfilm', vragen: ['Wat zag je in het filmpje?|Een boom|Een huis|Een auto|12|In het filmpje stond een boom.'] };
    const lijst = { lijst: [f], perLd: { [l.id]: [f] }, perId: { [f.id]: f } };
    if (typeof UFILMS !== 'undefined') UFILMS = lijst; else FILMS = lijst;
    u.films = !!kvFilms();
    // 3. kijkvraag na het uitkijken
    const doos = document.createElement('div'); doos.className = 'filmbeeld'; doos.innerHTML = filmVideo(f) + '<p class="filmna" hidden><button>Probeer</button></p>'; document.body.appendChild(doos);
    const v = doos.querySelector('video'); v.dispatchEvent(new Event('ended'));
    const kv = doos.querySelector('.kijkvraag'); u.kv = !!kv; u.kvOpties = kv ? kv.querySelectorAll('.kvoptie').length : 0; u.naVolgorde = !!(kv && kv.nextElementSibling === doos.querySelector('.filmna'));
    v.dispatchEvent(new Event('ended')); u.eenKeer = doos.querySelectorAll('.kijkvraag').length;
    const foutKnop = [...kv.querySelectorAll('.kvoptie')].find(k => !/Een boom/.test(k.textContent)); foutKnop.click();
    u.terug = (kv.querySelector('.kvterug') || {}).textContent || ''; u.goedGetoond = !!kv.querySelector('.kvgoed'); u.dicht = [...kv.querySelectorAll('.kvoptie')].every(k => k.disabled);
    u.naOpen = !doos.querySelector('.filmna').hidden; u.uitleg = /stond een boom/.test(kv.querySelector('.kvfb').textContent);
    let gespeeld = 0; v.play = () => { gespeeld++; return Promise.resolve() }; kv.querySelector('.kvterug').click(); u.tijd = v.currentTime; u.gespeeld = gespeeld;
    doos.remove();
    // zonder vragen: geen kijkvraag
    const f2 = Object.assign({}, f, { id: 'kv-zonder', vragen: undefined }); lijst.perId[f2.id] = f2;
    const d2 = document.createElement('div'); d2.innerHTML = filmVideo(f2); document.body.appendChild(d2); d2.querySelector('video').dispatchEvent(new Event('ended')); u.zonder = !d2.querySelector('.kijkvraag'); d2.remove();
    // 4. meting en feedbackkaart
    const gOud = window.proefGroep; localStorage.removeItem(FILM_SLEUTEL);
    const fb = (bron, groep) => { window.proefGroep = () => groep; SES = { soort: 'oefen', ldFout: {} }; const it = { ld: l.id, bron }; filmNaFout(it); return filmNaFout(it) };
    const n = fb('oefen', 'n'); u.nFilm = /filmvideo/.test(n); u.nProbeerMeteen = /<p class="filmna">/.test(n) || !/filmna/.test(n); u.nTag = maakItem(l.id, { trede: 3, bron: 'oefen' }).proef;
    localStorage.removeItem(FILM_SLEUTEL);
    const o = fb('oefen', 'o'); u.oFilm = /filmvideo/.test(o); u.oUitleg = /Uitleg/.test(o); u.oTag = maakItem(l.id, { trede: 3, bron: 'oefen' }).proef;
    localStorage.removeItem(FILM_SLEUTEL);
    const zonder = fb('oefen', ''); u.geenGroepFilm = /filmvideo/.test(zonder); u.geenTag = (maakItem(l.id, { trede: 3, bron: 'oefen' }).proef || {}).film;
    // 5. herhaling: bij de eerste fout het filmpje als hulp, niet bij groep o, 1x per dag
    localStorage.removeItem(FILM_SLEUTEL); window.proefGroep = () => 'n'; SES = { soort: 'oefen', ldFout: {} };
    const h1 = filmNaFout({ ld: l.id, bron: 'onderhoud' }); u.hulp = /<details/.test(h1) && /Hulp: bekijk/.test(h1) && /filmvideo/.test(h1); u.hulp2 = filmNaFout({ ld: l.id, bron: 'herhaal' });
    localStorage.removeItem(FILM_SLEUTEL); window.proefGroep = () => 'o'; filmMeetStart(l.id); u.hulpO = filmNaFout({ ld: l.id, bron: 'onderhoud' });
    localStorage.removeItem(FILM_SLEUTEL); window.proefGroep = () => 'o'; u.hulpONietGemeten = /filmvideo/.test(filmNaFout({ ld: l.id, bron: 'onderhoud' }));
    window.proefGroep = gOud; localStorage.removeItem(FILM_SLEUTEL);
    u.spiegel = filmNaFout({ ld: l.id, bron: 'spiegel' });
    return u;
  });
  ok(r.lees3 && r.lees3.fout.length === 3 && r.lees3.sec === 12, 'kijkvraag lezen: 3 foute antwoorden en de seconde');
  ok(r.lees1 && r.lees1.fout.length === 1 && r.lees1.sec === 5, 'kijkvraag lezen: ook met 1 fout antwoord');
  ok(r.leesFout.every(x => x === null), 'kijkvraag lezen: te kort, goed = fout, geen seconde of te veel foute antwoorden wordt overgeslagen');
  ok(r.films, 'filmlijst gevonden');
  ok(r.kv && r.kvOpties === 3, 'na het uitkijken: kijkvraag met 3 keuzes (1 goed, 2 fout) onder het filmpje');
  ok(r.naVolgorde, 'kijkvraag staat boven "Probeer er nu zelf een"');
  ok(r.eenKeer === 1, 'nog een keer uitkijken: geen tweede kijkvraag');
  ok(r.goedGetoond && r.dicht && r.uitleg, 'fout antwoord: goede keuze gemarkeerd, keuzes dicht, uitleg erbij');
  ok(/Kijk terug vanaf 0:12/.test(r.terug), 'fout antwoord: knop "Kijk terug vanaf 0:12" (' + r.terug + ')');
  ok(r.tijd === 12 && r.gespeeld === 1, 'terugkijken: het filmpje speelt vanaf seconde 12');
  ok(r.naOpen, 'na het antwoord: "Probeer er nu zelf een" zichtbaar');
  ok(r.zonder, 'filmpje zonder vragen: geen kijkvraag');
  ok(r.nFilm && r.nTag && r.nTag.film === 'n', 'meting groep n: filmpje na 2 fouten, daarna proef.film = n op de vragen');
  ok(r.nProbeerMeteen, 'meting groep n: "Probeer er nu zelf een" meteen zichtbaar, ook zonder het filmpje te kijken (zoals groep o)');
  ok(!r.oFilm && r.oUitleg && r.oTag && r.oTag.film === 'o', 'meting groep o: alleen de uitleg, daarna proef.film = o');
  ok(r.geenGroepFilm && !r.geenTag, 'zonder meting (school, demo): filmpje zoals altijd, geen proef.film');
  ok(r.hulp, 'herhaling: bij een fout het filmpje achter een hulpknop');
  ok(r.hulp2 === '', 'herhaling: hoogstens 1x per dag per leerdoel');
  ok(r.hulpO === '', 'herhaling: geen filmpje als het leerdoel in de meting in groep o zit');
  ok(r.hulpONietGemeten, 'herhaling: wel hulp als het leerdoel niet in de meting zit');
  ok(r.spiegel === '', 'spiegelvraag: geen filmkaart');
  ok(!errs.length, 'geen fouten in de pagina' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(fout ? `\n${fout} fout(en) in de kijkvraag` : '\nKijkvraag klopt'); process.exit(fout ? 1 : 0);
})();
