// Verbetervraag (De Saboteur) ruimer nakijken en kiezen uit drie (Sander 27-12, voorstel + akkoord).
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
  // vaste gevallen (sb zoals sabMetStuk hem maakt)
  const feit = await p.evaluate(() => typeof sabRuim === 'function');
  if (feit) {
    const gevallen = await p.evaluate(() => {
      const sb = (fw, juist) => sabMetStuk({ fw, fout: 0, juist, uitleg: '' });
      const B = sb('De burgemeester wordt [door de inwoners gekozen]{benoemd/niet gekozen maar benoemd}.', 'benoemd');
      const K = sb('Kinderrechten gelden [alleen voor kinderen in Nederland]{voor alle kinderen/voor elk kind/overal}.', 'voor alle kinderen');
      const G = sb('Een gezin bestaat [altijd]{niet altijd/vaak} uit een vader, een moeder en kinderen.', 'niet altijd');
      const T = sb('De Tweede Kamer heeft [100]{150} leden.', '150');
      const N = sb('Kinderen mogen [nooit]{soms} meebeslissen.', 'soms');
      const c = (g, s, moet) => [g, !!sabRuim(g, s), moet];
      return [c('De burgemeester wordt niet door de inwoners gekozen', B, true), c('de burgemeester wordt niet door de inwoners gekozen.', B, true),
        c('Kinderrechten gelden niet alleen voor kinderen in Nederland', K, true), c('voor alle kinderen in de wereld', K, true),
        c('Kinderrechten gelden voor alle kinderen in de wereld', K, true), c('Een gezin bestaat niet altijd uit een vader, een moeder en kinderen', G, true),
        c('voor alle kinderen in Nederland', K, false), c('voor alle kinderen behalve in Afrika', K, false), c('voor alle kinderen niet', K, false),
        c('De burgemeester wordt door de inwoners gekozen', B, false), c('De Tweede Kamer heeft niet 100 leden', T, false),
        c('Kinderen mogen niet nooit meebeslissen', N, false), c('benoemd door de inwoners', B, false)];
    });
    gevallen.forEach(([g, r, m]) => ok(r === m, `"${g}" telt ${m ? 'goed' : 'fout'}`));
  } else console.log('· taalvak: alleen de tweede poging en kiezen uit drie');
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
