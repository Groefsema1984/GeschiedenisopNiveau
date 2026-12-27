// Verbetervraag (De Saboteur) ruimer nakijken en kiezen uit drie (27-12, voorstel + akkoord).
// Feitenvakken: een ontkenning van de foute zin en een goede woordgroep in een langere zin tellen goed; uitzonderingen, het foute stuk
// en getallen niet. Alle vakken met een verbetervraag: na een foute verbetering nog één poging, daarna kiezen uit drie.
// Gebruik: POORT=8797 node tools/verbeterruimtest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8797;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const fouten = []; p.on('pageerror', e => fouten.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++; };
  // vaste gevallen met ECHTE vragen uit de app (keuring 16 B1: geen nagebouwde sb-objecten)
  const feit = await p.evaluate(() => typeof sabRuim === 'function');
  if (feit) {
    const gevallen = await p.evaluate(() => {
      // alle verbetervragen zoals de app ze maakt: Burgerschap via de themalijst, andere vakken via maakItem
      const alle = [];
      if (typeof TH !== 'undefined') for (const t of Object.values(TH)) for (const x of (t.sab || [])) alle.push(sabMetStuk(x));
      for (const k of Object.keys(LD)) { if (!LD[k].sab) continue; for (let n = 1; n < 12; n++) { try { const it = maakItem(k, { vorm: 'sab', trede: 3, seed: n * 7919 }); if (it && it.sab) alle.push(it.sab) } catch (e) {} } }
      const vind = t => alle.find(x => x.stuk && x.fw.includes(t)) || alle.find(x => String(x.fw || '').includes(t));
      const goedV = (g, sb) => !!(tekstGelijk(g, [sb.juist].concat(sb.alt || []), { hoofd: false }) || sabZinGoed(g, sb) || sabRuim(g, sb));   // zoals het nakijken in vraag.js
      const uit = [], mis = []; const c = (t, g, moet) => { const sb = vind(t); if (sb) uit.push([g, goedV(g, sb), moet]); else mis.push(t) };
      // voorbeelden uit de praktijk (27-12)
      c('De burgemeester wordt door de inwoners gekozen', 'De burgemeester wordt niet door de inwoners gekozen', true);
      c('De burgemeester wordt door de inwoners gekozen', 'de burgemeester wordt niet door de inwoners gekozen.', true);
      c('De burgemeester wordt door de inwoners gekozen', 'niet door de inwoners gekozen', true);
      c('Kinderrechten gelden alleen', 'Kinderrechten gelden niet alleen voor kinderen in Nederland', true);
      c('Kinderrechten gelden alleen', 'voor alle kinderen in de wereld', true);
      c('Kinderrechten gelden alleen', 'Kinderrechten gelden voor alle kinderen in de wereld', true);
      c('Een gezin bestaat altijd', 'Een gezin bestaat niet altijd uit een vader, een moeder en kinderen', true);
      // B3: 'niet' alleen direct voor het foute stuk; 'geen' alleen op 'een' in het foute stuk; getallen nooit
      c('De burgemeester wordt door de inwoners gekozen', 'De burgemeester niet wordt door de inwoners gekozen', false);
      c('De burgemeester wordt door de inwoners gekozen', 'De burgemeester wordt door de inwoners niet gekozen', false);
      c('De burgemeester wordt door de inwoners gekozen', 'De burgemeester wordt door de inwoners gekozen', false);
      c('Kinderrechten gelden alleen', 'Kinderrechten gelden alleen niet voor kinderen in Nederland', false);
      c('Een gezin bestaat altijd', 'Een gezin bestaat altijd niet uit een vader, een moeder en kinderen', false);
      c('Een gezin bestaat altijd', 'Geen gezin bestaat altijd uit een vader, een moeder en kinderen', false);
      c('stemhokje zei een buurman', 'In het stemhokje zei geen buurman wat hij moest kiezen', false);
      c('De Tweede Kamer heeft', 'De Tweede Kamer heeft niet 75 leden', false);
      c('kiesdrempel van', 'Er is geen kiesdrempel van vijf procent', false);
      c('kiesdrempel van', 'Er is een kiesdrempel van niet vijf procent', false);
      c('Na vier weken', 'Na vier weken heb ik niet 8 euro gespaard', false);
      // keuring 16 r2: ontkenningen alleen als ze per vraag met de hand in {…} staan
      c('De rechters krijgen hun opdrachten', 'De rechters niet krijgen hun opdrachten van de minister', false);
      c('De rechters krijgen hun opdrachten', 'De rechters krijgen hun opdrachten niet van de minister', true);
      c('Joden vieren', 'Joden vieren geen Divali', true);
      c('Joden vieren', 'Pesach Divali', false);
      c('Beledigen en aanzetten', 'Beledigen en aanzetten tot haat zijn niet altijd toegestaan', false);
      c('Voetbal is de leukste sport', '"Voetbal is de leukste sport" is een niet feit', false);
      c('Voetbal is de leukste sport', 'geen feit', true);
      c('Het idee met de', 'Het idee met de niet minste stemmen won', false);
      // keuring 16 r3 B6/B7: de gewone ontkenning, ook als hele zin
      c('De gemeenteraad wordt gekozen door de koning', 'De gemeenteraad wordt niet gekozen door de koning', true);
      c('De provincie wordt geleid', 'De provincie wordt niet geleid door de burgemeester.', true);
      c('voert de wetten uit', 'De Tweede Kamer voert de wetten niet uit', true);
      c('De koning legt zelf verantwoording', 'De koning legt zelf geen verantwoording af aan het parlement', true);
      c('Het Europees Parlement wordt benoemd', 'Het Europees Parlement wordt niet benoemd door de regeringen', true);
      c('mag een demonstratie verbieden', 'De burgemeester mag een demonstratie niet verbieden omdat hij het niet eens is met de mening', true);
      c('praten we er doorheen', 'Als iemand praat, praten we er niet doorheen', true);
      c('Internationaal Strafhof', 'Klachten over het EVRM gaan niet naar het Internationaal Strafhof', true);
      c('ombudsman doet uitspraak', 'De Nationale ombudsman doet geen uitspraak in strafzaken', true);
      c('naar de gevangenis gaat', 'De politie bepaalt niet of iemand naar de gevangenis gaat', true);
      c('welke straf de verdachte', 'De politie bepaalt niet welke straf de verdachte krijgt', true);
      c('tellen sommige kinderen meer mee', 'Daarom tellen sommige kinderen niet meer mee dan anderen', true);
      c('Een norm is iets', 'Een norm is niet iets wat je belangrijk vindt', true);
      c('Val de persoon', 'Val de persoon niet aan als je het niet eens bent', true);
      c('Batterijen gooi je', 'Batterijen gooi je niet bij het gewone afval', true);
      c('winst van de koning', 'De verzorgingsstaat wordt niet betaald uit de winst van de koning', true);
      c('Voetbal is de leukste sport', '"Voetbal is de leukste sport" is geen feit', true);
      c('De burgemeester wordt door de inwoners gekozen', 'De burgemeester wordt niet gekozen door de inwoners', true);
      c('regeert altijd in haar eentje', 'De partij met de meeste stemmen regeert niet altijd in haar eentje', true);
      c('De rechters krijgen hun opdrachten', 'De rechters krijgen geen opdrachten van de minister', true);
      c('Je identiteit blijft', 'Je identiteit blijft niet je hele leven precies hetzelfde', true);
      c('Joden vieren', 'Joden vieren Divali niet', true);
      c('Het algoritme laat iedereen', 'Het algoritme laat niet iedereen precies dezelfde berichten zien', true);
      // r4 (keuring 16 B6b/B9): middenveldvolgorde, leestekens, inspraak.3
      c('De gemeenteraad wordt gekozen', 'De gemeenteraad wordt niet door de koning gekozen', true);
      c('De provincie wordt geleid', 'De provincie wordt niet door de burgemeester geleid', true);
      c('benoemd door de regeringen', 'Het Europees Parlement wordt niet door de regeringen benoemd', true);
      c('winst van de koning', 'De verzorgingsstaat wordt niet uit de winst van de koning betaald', true);
      c('Voetbal is de leukste sport', 'Voetbal is de leukste sport is geen feit', true);
      c('Voetbal is de leukste sport', "'Voetbal is de leukste sport' is geen feit", true);
      c('praten we er doorheen', 'Als iemand praat praten we er niet doorheen', true);
      c('stemmen won', 'Het idee met de minste stemmen won niet', true);
      c('CO2 maakt de aarde', 'CO2 maakt de aarde niet kouder', false);
      // B8: niet sterker dan de uitleg
      c('Bij een dilemma is er', 'Bij een dilemma is er geen antwoord dat goed is', false);
      c('Bij een dilemma is er', 'Bij een dilemma is er niet één antwoord dat goed is', false);
      c('Bij een dilemma is er', 'Bij een dilemma is er niet altijd één antwoord dat goed is', true);
      c('Een deepfake herken je', 'Een deepfake herken je bijna nooit', false);
      // B4: een zin uit de uitleg loopt niet over een dubbele punt heen
      c('Het idee met de', 'meeste stemmen de meerderheid beslist', false);
      // B4: geen vrije extra woorden achter het goede stuk
      c('Kinderrechten gelden alleen', 'voor alle kinderen in Nederland', false);
      c('Kinderrechten gelden alleen', 'voor alle kinderen behalve in Afrika', false);
      c('Kinderrechten gelden alleen', 'voor alle kinderen niet', false);
      c('Kinderrechten gelden alleen', 'voor alle kinderen is fout', false);
      c('Kinderrechten gelden alleen', 'voor alle kinderen klopt', false);
      c('De burgemeester wordt door de inwoners gekozen', 'benoemd door de inwoners', false);
      c('De burgemeester wordt door de inwoners gekozen', 'benoemd op de app', false);
      // B1: een eigen vraag (Geschiedenis: bij welk tijdvak hoort het wel?) wordt nooit ruimer nagekeken
      const eigen = alle.filter(x => x.vraag && !/^hoe moet het wel/i.test(x.vraag));
      for (const sb of eigen.slice(0, 5)) uit.push(['eigen vraag: ' + sb.vraag.slice(0, 30), !!sabRuim('niet ' + sb.fw, sb) || !!sabRuim(sb.juist + ' in de wereld', sb), false]);
      return { uit, mis, n: alle.length, metStuk: alle.filter(x => x.stuk).length, eigen: eigen.length, burg: typeof TH !== 'undefined' };
    });
    console.log(`· ${gevallen.n} verbetervragen uit de app, ${gevallen.metStuk} met een foute stuk, ${gevallen.eigen} met een eigen vraag`);
    if (gevallen.burg) ok(!gevallen.mis.length, `alle vaste gevallen gevonden in de echte vragen (${gevallen.uit.length})` + (gevallen.mis.length ? ', mist: ' + gevallen.mis.join(' | ') : ''));
    gevallen.uit.forEach(([g, r, m]) => ok(r === m, `"${g}" telt ${m ? 'goed' : 'fout'}`));
  } else console.log('· taalvak: alleen de tweede poging en kiezen uit drie');
    // keuring 16 r5: de hint 'Je zin klopt, maar maak hem precies' alleen bij precies één niet/geen direct bij het foute stuk
    const hints = await p.evaluate(() => {
      const sb = (fw, juist) => sabMetStuk({ fw, fout: 0, juist, uitleg: '' });
      const B = sb('De burgemeester wordt [door de inwoners gekozen]{benoemd/niet gekozen maar benoemd}.', 'benoemd');
      const T = sb('De Tweede Kamer heeft [100]{150} leden.', '150');
      const N = sb('Kinderen mogen [nooit]{soms} meebeslissen.', 'soms');
      const M = sb('Je moet [de minste] stemmen halen om te winnen.', 'de meeste');
      const h = (g, s, moet) => [g, !!sabAlleenNiet(s, { gegeven: g }), moet];
      return [h('De Tweede Kamer heeft niet 100 leden', T, true), h('de tweede kamer heeft niet 100 leden.', T, true), h('Kinderen mogen niet nooit meebeslissen', N, true),
        h('De Tweede Kamer heeft 100 niet leden', T, false), h('zin 1: De Tweede Kamer heeft niet 100 leden', T, true), h('niet 100', T, true), h('zin 1: niet 100', T, true), h('100 niet', T, false), h('Je moet niet de minste stemmen halen om te winnen', M, true), h('Je moet de niet minste stemmen halen om te winnen', M, false), h('Kinderen mogen nooit niet meebeslissen', N, false), h('De burgemeester wordt door de niet inwoners gekozen', B, false), h('De niet burgemeester wordt door de inwoners gekozen', B, false),
        h('door de niet burgemeester', B, false), h('minste niet', M, false), h('Je moet de minste niet', M, false), h('De Tweede Kamer heeft 100 leden', T, false),
        h('De Tweede Kamer heeft niet 150 leden', T, false), h('Niet de Tweede Kamer heeft 100 leden', T, false), h('De Tweede Kamer heeft niet niet 100 leden', T, false),
        h('Kinderen mogen nooit niet geen meebeslissen', N, false),
        ['hintTekst toont de zin', /maak hem precies/.test(hintTekst({ vorm: 'sab', sab: T, niv: 5 }, { gegeven: 'zin 1: De Tweede Kamer heeft niet 100 leden' })), typeof sabRuim === 'function' || sabEigen(T)],   // taalvak: daar gaat het om de vorm, geen feitenhint
        ['hintTekst zonder niet', /maak hem precies/.test(hintTekst({ vorm: 'sab', sab: T, niv: 5 }, { gegeven: 'De Tweede Kamer heeft 120 leden' })), false]];
    });
    hints.forEach(([g, r, m]) => ok(r === m, `hint "maak hem precies" bij "${g}": ${m ? 'ja' : 'nee'}`));
  // het verloop: fout, nog één poging, fout, kiezen uit drie
  const st = await p.evaluate(() => {
    if (!S) { S = nieuweStaat(); S.id = 'TEST-VR'; S.demo = true } if (typeof KLASSEN !== 'undefined' && !KLASSEN.includes(S.klas)) S.klas = KLASSEN[5]; if (!S.niv) S.niv = 5;
    let k = null, seed = 0; for (const x of Object.keys(LD)) { if (!LD[x].sab) continue; for (let n = 1; n < 30 && !k; n++) { try { const it = maakItem(x, { vorm: 'sab', trede: 3, seed: n * 7919 }); if (it.sab && !it.sab.vrij) { k = x; seed = n * 7919 } } catch (e) {} } if (k) break }
    if (!k) return null; SES = { soort: 'oefen', n: 10, res: [], i: 0, recent: [], titel: 'Test', ctx: { modus: 'vrij' }, tw: [] };
    const it = maakItem(k, { vorm: 'sab', trede: 3, seed }); toonItem(it);
    if (scherm !== 'quiz') { try { if (typeof introKlaar === 'function') introKlaar() } catch (e) {} Q = { it, keuze: null, klaar: false, start: Date.now() }; go('quiz') }
    return { k, seed, fout: it.sab.fout, juist: it.sab.juist } });
  if (st) ok(true, 'leerdoel met verbetervraag gevonden: ' + st.k); else console.log('· geen verbetervraag in dit vak (alleen de vaste gevallen)');
  if (st) {
    const kies = () => p.evaluate(f => { const b = document.querySelectorAll('.sabstap')[f]; b.click(); }, st.fout);
    await kies(); await p.waitForTimeout(100); await p.fill('#antw', 'xyz onzin'); await p.evaluate(() => indienen(true)); await p.waitForTimeout(150);
    let s = await p.evaluate(() => ({ hint: !!document.querySelector('#qfb .fb.hint'), klaar: Q.klaar, leeg: document.querySelector('#antw').value === '', res: SES.res.length, ev: true }));
    ok(s.hint && !s.klaar && s.leeg && s.res === 0, 'eerste foute verbetering: nog één poging (de goede zin was gekozen)');
    await p.fill('#antw', 'nog steeds onzin'); await p.evaluate(() => indienen(true)); await p.waitForTimeout(150);
    s = await p.evaluate(() => ({ n: document.querySelectorAll('.sabkies>.optie').length, vol: /naVraag|naarSpiegel/.test(document.querySelector('#qknoppen').innerHTML), res: SES.res.length }));
    ok(s.n >= 2 && s.n <= 3 && !s.vol && s.res === 0, `tweede foute verbetering: kiezen uit ${s.n} verbeteringen, nog niet verder`);
    await p.evaluate(j => { const b = [...document.querySelectorAll('.sabkies>.optie')].find(x => normTekst(x.textContent, {}) === normTekst(zonderHtml(j), {})); b.click() }, st.juist); await p.waitForTimeout(1000);
    s = await p.evaluate(() => ({ goedKnop: !!document.querySelector('.sabkies>.optie.goed'), fb: document.querySelector('#qfb').innerText, res: SES.res.slice(), vol: /naVraag|naarSpiegel/.test(document.querySelector('#qknoppen').innerHTML) }));
    ok(/Goed gekozen/.test(s.fb) && s.res[0] === false && s.vol, JSON.stringify(s).slice(0,300)+' '+'goede keuze: "Goed gekozen", maar de vraag telt als fout en daarna gaat het verder');
    // goede verbetering in de tweede poging: goed met hulp (komt later terug)
    await p.evaluate(k => { SES = { soort: 'oefen', n: 10, res: [], i: 0, recent: [], titel: 'Test', ctx: { modus: 'vrij' }, tw: [] }; const it = maakItem(k[0], { vorm: 'sab', trede: 3, seed: k[1] }); Q = { it, keuze: null, klaar: false, start: Date.now() }; go('quiz') }, [st.k, st.seed]);
    await kies(); await p.fill('#antw', 'xyz onzin'); await p.evaluate(() => indienen(true)); await p.fill('#antw', zonder(st.juist)); await p.evaluate(() => indienen(true)); await p.waitForTimeout(150);
    s = await p.evaluate(() => ({ goed: !!document.querySelector('#qfb .fb.goed'), hint: Q.res && Q.res.metHint }));
    ok(s.goed && s.hint, 'goede verbetering in de tweede poging: goed, met hulp (komt later nog eens terug)');
  }
  ok(!fouten.length, 'geen fouten in de pagina' + (fouten.length ? ': ' + fouten.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fout ? `\n${fout} fout(en)` : '\nVerbetervraag: ruimer nakijken en kiezen uit drie werkt'); process.exit(fout ? 1 : 0);
})();
function zonder(t) { return String(t).replace(/<[^>]+>/g, '') }
