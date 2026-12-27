// Spelfout bij een begrip en het hersteld-balkje (Sander 27-12, voorstel + keuring 16).
// 1. Een begrip met één tikfout telt goed, het kind tikt het woord over (vakjes t/m niveau 4, anders het hele woord; bij een herhaling
//    nooit vakjes) en kan pas daarna verder; de vraag gaat als 'met hulp goed' de foutenbank in (komt later terug).
// 2. Een fout gevolgd door een goede spiegelvraag kleurt het streepje in het balkje 'hersteld' (gestreept); een foute spiegelvraag niet.
// Gebruik: POORT=8797 node tools/overtiktest.js   (Rekenen, Taal en Engels: alleen deel 2)
const { chromium } = require('playwright');
const TOON = 'if(typeof scherm!=="undefined"&&scherm!=="quiz"){ try{ if(typeof introKlaar==="function") introKlaar() }catch(e){} Q={it:it,keuze:null,klaar:false,start:Date.now()}; go("quiz") }';   // uitleg vooraf (thema) overslaan
const POORT = process.env.POORT || 8797;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++; };
  const heeftOvertik = await p.evaluate(() => typeof overtikToon === 'function');
  const sessie = () => p.evaluate(() => { if (!S) { S = nieuweStaat(); S.id = 'TEST-OT'; S.naam = 'Test'; S.demo = true } if (typeof KLASSEN !== 'undefined' && !KLASSEN.includes(S.klas)) S.klas = KLASSEN[Math.min(5, KLASSEN.length - 1)]; if (!S.niv) S.niv = 4; SES = { soort: 'oefen', n: 10, res: [], i: 0, recent: [], titel: 'Test', ctx: { modus: 'vrij' }, tw: [] }; });
  // zoek een begrip: open vraag, één woord van 7+ letters zonder hoofdletter, plus een van twee woorden
  const zoek = (minNiv, maxNiv, tweeWoorden) => p.evaluate(([a, z, twee]) => {
    for (const k of Object.keys(LD)) { const ld = LD[k]; if (!ld.antw || !ld.gen || ld.streng || ld.niv < a || ld.niv > z) continue;
      for (let s = 1; s < 6; s++) { let it; try { it = maakItem(k, { vorm: 'open', trede: 3, seed: s * 7919 }) } catch (e) { continue }
        const w = String(it.antw || ''); if (/[\dA-Z<]/.test(w) || (twee ? !/^[a-z]{4,} [a-z]{7,}$/.test(w) && !/^[a-z]{7,} [a-z]{4,}$/.test(w) : !/^[a-z]{7,}$/.test(w))) continue;
        const woorden = w.split(' '), i = woorden.findIndex(x => x.length >= 7), x = woorden[i];
        for (let j = 2; j < x.length - 1; j++) { const tik = woorden.map((y, n) => n === i ? x.slice(0, j) + x.slice(j + 1) : y).join(' ');
          const alle = [it.antw].concat(ld.alt ? ld.alt(it.v) : []);
          if (!tekstGelijk(tik, alle, ld) && !vormGelijk(tik, alle, ld) && alle.some(a => tikfoutGoed(tik, a, alle))) return { k, seed: s * 7919, tik, juist: w, woord: x, niv: ld.niv } } } }
    return null }, [minNiv, maxNiv, !!tweeWoorden]);
  const speel = async (g, bron) => { await sessie();
    await p.evaluate(([k, seed, bron, t]) => { const it = maakItem(k, { vorm: 'open', trede: 3, seed, bron }); S.fb = S.fb || {}; delete S.fb[k]; toonItem(it); eval(t) }, [g.k, g.seed, bron || 'oefen', TOON]);
    const dbg = await p.evaluate(() => [scherm, !!document.querySelector('#antw'), document.querySelector('#antw') && getComputedStyle(document.querySelector('#antw')).visibility, document.body.className, document.body.innerText.slice(0,300), location.href]); if (process.env.DBG) console.log(dbg);
    await p.waitForSelector('#antw'); await p.fill('#antw', g.tik); await p.evaluate(() => indienen(true)); await p.waitForTimeout(200) };
  const stand = () => p.evaluate(() => ({ goed: !!document.querySelector('#qfb .fb.goed'), vakjes: !!document.querySelector('#qfb .vakjes'), veld: !!document.querySelector('#otin'),
    volgende: /naVraag/.test(document.querySelector('#qknoppen').innerHTML), mark: !!document.querySelector('#qfb mark.spelfout'), res: SES.res.slice() }));
  if (heeftOvertik) {
    const jong = await zoek(1, 4), oud = await zoek(5, 12), twee = await zoek(1, 12, true);
    ok(!!jong && !!oud, `begrippen gevonden (jong: ${jong && jong.juist}, oud: ${oud && oud.juist}, twee woorden: ${twee && twee.juist})`);
    if (jong) { await speel(jong); let s = await stand();
      ok(s.goed && s.res[0] === true, `"${jong.tik}" telt goed voor het begrip (niveau ${jong.niv})`);
      ok(s.vakjes && !s.veld && s.mark, 'niveau 1-4: vakjes per letter, foute letter gemarkeerd');
      ok(!s.volgende, 'nog geen Volgende: eerst overtikken');
      await p.locator('.otvakin').pressSequentially('qq'); s = await stand(); ok(!s.volgende, 'foute letter komt niet in het vakje');
      await p.locator('.otvakin').pressSequentially(jong.woord); s = await stand(); ok(s.volgende, 'na goed overtikken verschijnt Volgende');
      const fb = await p.evaluate(k => !!(S.fb && S.fb[k] && !S.fb[k].opgelost), jong.k); ok(fb, 'de vraag gaat de foutenbank in: hij komt later nog eens terug');
      await speel(jong, 'herhaal'); s = await stand(); ok(s.veld && !s.vakjes, 'herhaling: geen vakjes, het kind typt het woord zelf') }
    if (oud) { await speel(oud); let s = await stand();
      ok(s.veld && !s.vakjes && !s.volgende, `niveau ${oud.niv}: het hele woord typen, nog geen Volgende`);
      await p.fill('#otin', oud.tik.split(' ').find(x => !oud.juist.split(' ').includes(x)) || oud.tik); await p.click('#qfb .overtik .knop'); await p.waitForTimeout(1100); s = await stand();
      ok(s.vakjes && !s.volgende, 'weer fout overgetikt: alsnog vakjes');
      await p.locator('.otvakin').pressSequentially(oud.woord); s = await stand(); ok(s.volgende, 'na de vakjes verschijnt Volgende');
      await speel(oud); await p.fill('#otin', oud.woord.toUpperCase()); await p.press('#otin', 'Enter'); s = await stand(); ok(s.volgende, 'hele woord goed (hoofdletters tellen niet): Volgende') }
    if (twee) { await speel(twee); const w = await p.evaluate(() => [...document.querySelectorAll('#qfb .vakje,#otin')].length);
      const n = twee.niv <= 4 ? twee.woord.length : 1; ok(w === n, `twee woorden ("${twee.juist}"): alleen het foute woord overtikken`) }
    // een ander woord blijft fout: een bestaand ander antwoord uit hetzelfde onderdeel telt niet als tikfout (zie soepeltest)
  } else console.log('· geen begripsvragen met overtikken in dit vak (alleen het balkje)');
  // hersteld-balkje
  const sp = await p.evaluate(() => { for (const k of Object.keys(LD)) { const ld = LD[k]; if (!ld.gen) continue; try { const it = maakItem(k, { trede: 3, seed: 7919 }); const s = spiegelVan(it); if (s && ['mc', 'open'].includes(it.vorm)) return k } catch (e) {} } return null });
  ok(!!sp, 'leerdoel met spiegelvraag gevonden: ' + sp);
  const ronde = async spiegelGoed => { await sessie();
    return p.evaluate(([k, goed, t]) => { const it = maakItem(k, { trede: 3, seed: 7919 }); toonItem(it); eval(t); Q.klaar = true; const res = { goed: false, gegeven: 'x', juist: '', fb: '', mis: '' };
      SES.res.push(false); (SES.foutI = SES.foutI || {})[it.key] = 0;   // zoals indienen bij een fout
      const sp = spiegelVan(it); Q = { it: sp, keuze: null, klaar: false, vorigeFout: it.key }; go('quiz');
      // zoals indienen bij de spiegelvraag
      if (goed && SES.foutI && Q.vorigeFout != null && SES.foutI[Q.vorigeFout] != null) (SES.herst = SES.herst || []).push(SES.foutI[Q.vorigeFout]);
      go('quiz'); const i = document.querySelector('.voortgang i'); return { cls: i && i.className, uitleg: !!document.querySelector('.voortgang-uitleg'), achter: getComputedStyle(i).backgroundImage } }, [sp, spiegelGoed, TOON]) };
  if (sp) { const a = await ronde(true), c = await ronde(false);
    ok(a.cls === 'h' && /repeating-linear-gradient/.test(a.achter), 'spiegelvraag goed: streepje gestreept groen (hersteld)');
    ok(c.cls === 'f', 'spiegelvraag fout: streepje blijft rood'); ok(a.uitleg, 'uitleg onder het balkje: goed, hersteld, nog fout');
    // en echt via indienen: zelfde code als in ui.js (bron spiegel)
    const echt = await p.evaluate(() => /SES\.herst=SES\.herst\|\|\[\]\)\.push\(SES\.foutI\[Q\.vorigeFout\]\)/.test(indienen.toString()+(typeof indienenRest==='function'?indienenRest.toString():'')) || /SES\.herst=SES\.herst\|\|\[\]\)\.push\(SES\.foutI\[Q\.vorigeFout\]\)/.test(String(window.oefenVerwerk || '')));
    ok(echt, 'indienen zet het streepje op hersteld na een goede spiegelvraag') }
  const breed = await p.evaluate(() => { const f = document.body.dataset.fase; document.body.dataset.fase = 'jong'; const k = document.createElement('div'); k.className = 'kaart'; k.style.width = '360px';
    k.innerHTML = '<div class="reken taalin"><input type="text" id="antw"></div>'; document.querySelectorAll('#antw').forEach(x => x.id = 'antw-oud'); document.body.appendChild(k);
    const r = k.querySelector('input').getBoundingClientRect().width / k.getBoundingClientRect().width; k.remove(); document.body.dataset.fase = f || ''; return r });   // tekstantwoord (jong en midden hadden max 260px)
  ok(breed > .8, `invulvak bijna zo breed als het kader (${Math.round(breed * 100)}%)`);
  // keuring 16 T2: een letter erbij of eraf die een ander bestaand woord maakt (helpen/helen, kopen/knopen) telt niet als tikfout,
  // behalve een buiging (-s/-e/-n); een letter vergeten die geen woord maakt (fosiele) wel
  const t2 = await p.evaluate(() => { if (typeof ECHTPLUS === 'undefined') return null;
    const nm = /typeof naam==='function'/.test(tikfoutMag.toString()) ? () => false : false;   // Geschiedenis geeft een functie mee
    const vw = [...VAKWOORDEN].filter(w => w.length >= 5), uit = { anderWoord: [], anderGoed: 0, buiging: 0, buigingFout: [], vergeten: 0, vergetenFout: [] };
    for (const x of [...ECHTPLUS].slice(0, 400)) { const y = vw.find(v => v[0] === x[0] && Math.abs(v.length - x.length) === 1 && bijnaGoed(x, v)); if (!y) continue; if (/d$/.test(x) && x + 't' === y || /d$/.test(y) && y + 't' === x) continue;   // d/t aan het eind is een spelfout (keuring 21-12)
      uit.anderWoord.push(x); if (tikfoutMag(x, y, nm, new Set())) { uit.anderGoed++; (uit.anderLijst = uit.anderLijst || []).push(x + '/' + y) } }
    for (const y of vw.slice(0, 300)) { for (const z of ['s', 'n']) { const x = y + z; if (VAKWOORDEN.has(x) || ECHTWOORDEN.has(x)) continue; uit.buiging++; if (!tikfoutMag(x, y, nm, new Set())) uit.buigingFout.push(x + '/' + y) } }
    for (const y of vw.filter(v => v.length >= 7).slice(0, 300)) { const x = y.slice(0, 3) + y.slice(4); if (ECHTPLUS.has(x) || VAKWOORDEN.has(x) || x[2] === y[3]) continue; uit.vergeten++; if (!tikfoutMag(x, y, nm, new Set())) uit.vergetenFout.push(x + '/' + y) }
    uit.n = uit.anderWoord.length; uit.anderWoord = uit.anderWoord.slice(0, 4); return uit });
  if (t2) {
    ok(t2.n >= 20 && t2.anderGoed === 0, `letter erbij/eraf die een ander bestaand woord maakt telt fout (${t2.n} getest, bijv. ${t2.anderWoord.join(', ')})` + (t2.anderGoed ? ': ' + t2.anderLijst.slice(0, 8).join(', ') : ''));
    ok(t2.buiging >= 50 && !t2.buigingFout.length, `buiging -s/-n telt als tikfout (${t2.buiging})` + (t2.buigingFout.length ? ': ' + t2.buigingFout.slice(0, 4).join(', ') : ''));
    ok(t2.vergeten >= 50 && !t2.vergetenFout.length, `letter vergeten zonder ander woord (zoals fosiele) telt als tikfout (${t2.vergeten})` + (t2.vergetenFout.length ? ': ' + t2.vergetenFout.slice(0, 4).join(', ') : ''));
  }
  await b.close(); console.log(fout ? `\n${fout} fout(en)` : '\nOvertikken en hersteld-balkje werken'); process.exit(fout ? 1 : 0);
})();
