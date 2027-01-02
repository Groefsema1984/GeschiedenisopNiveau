// Tegencontrole 31 (2-1-2027): instaptoets zonder fout niet te laag, "Klaar voor nu" stopt echt, drie fouten op rij telt
// een goede spiegelvraag mee, en tijdens een toets vraagt het menu eerst. Gebruik: POORT=8765 node tools/tegentest.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  // 1. instaptoets: alles goed met twee keer Twijfel (meerkeuze) is geen slecht niveau
  const r1 = await p.evaluate(() => {
    S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 0; S.id = 'TEST-1'; S.toetsen = []; S.ld = {}; S.fb = {};
    const top = Math.min(nivMax(), 6), log = [];
    for (let i = 0; i < 20; i++) { const niv = Math.max(nivMin(), Math.min(top, nivMin() + Math.floor(i / 2))); log.push({ niv, goed: true, zeker: i < 2 ? false : true, vorm: 'mc', dom: DOMEINEN[i % DOMEINEN.length].id }); }
    const uit = instapNiveau(log); const fout = log.map((x, i) => i === 1 ? Object.assign({}, x, { goed: false }) : x);
    const prof = instapProfiel(log.map(x => Object.assign({}, x, { zeker: false })), uit);
    let jong = null; if (typeof instapNiveauJong === 'function' && /J\.eigen/.test(instapNiveauJong.toString())) {
      SES = { jong: { eigen: nivMin() + 1, klas: 'groep 4' }, log: Array.from({ length: 10 }, (x, i) => ({ niv: nivMin(), goed: i > 0, zeker: false })) };
      jong = { uit: instapNiveauJong(nivMin()), eigen: nivMin() + 1 }; SES = null; }
    return { uit, laag: nivMin(), top, metFout: instapNiveau(fout), prof: Object.values(prof), jong };
  });
  ok(r1.uit > r1.laag + 1, `20 van 20 goed met twee keer Twijfel: niveau ${r1.uit}, niet ${r1.laag}`);
  ok(r1.metFout <= r1.uit, `met een echte fout op dat niveau mag het lager (${r1.metFout})`);
  ok(r1.prof.every(x => x === r1.uit), 'profiel: alles goed in een domein (ook met Twijfel) = het plaatsingsniveau (' + r1.prof.join(',') + ')');
  if (r1.jong) ok(r1.jong.uit === r1.jong.eigen, `groep 4 met 9 van 10 goed: minstens de eigen groep (${r1.jong.uit})`);
  // 2. drie fouten op rij: fout, spiegel goed, fout, spiegel goed, fout = geen rem; drie echte fouten wel
  const speel = async (metSpiegel) => p.evaluate((metSpiegel) => {
    S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 4; S.id = 'TEST-1'; S.toetsen = []; S.ld = {}; S.fb = {};
    const lds = LDS.filter(l => l.niv === 4 && !l.regio && !l.oefen); startOefen({ modus: 'slim' }); SES.slimTot = Date.now() + 600000;
    const kies = (it, goed) => { Q = { it, keuze: it.opties.findIndex(o => !!o.goed === goed), klaar: false, hint: true }; go('quiz'); Q.hint = true; indienen(true); };
    let rem = false, k = 0, mcs = [], spg = 0;
    for (const l of lds) { let it = null; try { it = maakItem(l.id, { trede: 3, bron: 'oefen', vorm: 'mc' }) } catch (e) { } if (it && it.vorm === 'mc' && it.opties && it.opties.some(o => !o.goed)) mcs.push(it); if (mcs.length >= 3) break; }
    for (const it of mcs) { kies(it, false); rem = rem || /Drie keer fout op rij/.test(document.querySelector('#qfb').textContent); k++;
      if (metSpiegel && k < 3) { let sp = null; for (let t = 0; t < 5 && !(sp && sp.opties); t++) { try { sp = maakItem(it.ld, { trede: 3, bron: 'spiegel', vorm: 'mc' }) } catch (e) { } } if (sp && sp.opties && sp.opties.some(o => o.goed)) { sp.bron = 'spiegel'; Q.spiegel = null; kies(sp, true); spg++; } } }
    return { rem, n: mcs.length, spg, knoppen: document.querySelector('#qknoppen') && document.querySelector('#qknoppen').textContent };
  }, metSpiegel);
  const zonder = await speel(false), met = await speel(true);
  ok(zonder.n === 3 && zonder.rem, 'drie echte fouten op rij: de rem komt (' + zonder.n + ' vragen)');
  ok(met.spg === 2 && !met.rem, 'fout, spiegelvraag goed, fout, spiegelvraag goed, fout: geen "Drie keer fout op rij" (' + met.spg + ' spiegelvragen)');
  // 3. "Klaar voor nu" in de Slimme Start: stoppen, rustige tekst, geen cijfer, geen nieuwe ronde
  await speel(false); await p.evaluate(() => { const k = [...document.querySelectorAll('#qknoppen button')].find(x => /Klaar voor nu/.test(x.textContent)); k.click(); });
  await p.waitForTimeout(300);
  const r3 = await p.evaluate(() => ({ scherm, tekst: document.querySelector('#app').textContent, knoppen: [...document.querySelectorAll('#app button')].map(x => x.textContent.trim()).filter(Boolean) }));
  ok(r3.scherm === 'uitslag' && /Goed dat je het probeerde/.test(r3.tekst), '"Klaar voor nu": rustige uitslag');
  ok(!/van de \d+ goed|\d+%/.test(r3.tekst), '"Klaar voor nu": geen cijfer en geen procent');
  ok(!r3.knoppen.some(x => /ronde|Speel|nog \d+ min|Volgende vak|verder/i.test(x)), '"Klaar voor nu": geen knop om door te gaan (' + r3.knoppen.join(' | ') + ')');
  // 4. tijdens de instaptoets: het menu vraagt eerst; nee = de toets blijft, ja = weg
  let modus = 'nee', gevraagd = 0; p.on('dialog', d => { gevraagd++; modus === 'nee' ? d.dismiss() : d.accept(); });
  const r4 = await p.evaluate(() => { S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 0; S.id = 'TEST-1'; S.toetsen = []; S.ld = {}; S.fb = {}; go('instapIntro');
    startInstap(); const voor = scherm; go('home'); return { voor, na: scherm, soort: SES && SES.soort }; });
  ok(r4.voor === 'quiz' && r4.na === 'quiz' && r4.soort === 'instap', 'menu tijdens de instaptoets, kind kiest Annuleren: de toets blijft (' + JSON.stringify(r4) + ')');
  gevraagd = 0; modus = 'ja';
  const r5 = await p.evaluate(() => { go('home'); return scherm; });
  ok(gevraagd === 1 && r5 !== 'quiz', 'kind kiest OK: de toets stopt (' + r5 + ')');
  gevraagd = 0;
  await p.evaluate(() => { startInstap(); stopSessie(); }); await p.waitForTimeout(200);
  ok(gevraagd === 1, 'Stoppen vraagt één keer, niet twee keer (' + gevraagd + ')');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Tegencontrole: goed'); process.exit(fouten ? 1 : 0);
})();
