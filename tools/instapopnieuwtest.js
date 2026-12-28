// Instaptoets opnieuw (Sander 28-12, gelijk in alle vakken): met een account één keer per maand; ging het niveau de
// vorige keer omhoog, dan meteen weer; een ouder kan het eerder toestaan (S.instapVrij). Zonder account altijd.
// Met een account zakt het niveau nooit. Gebruik: POORT=8765 node tools/instapopnieuwtest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(() => { if (!S) { S = nieuweStaat(); S.id = 'TEST-IO'; S.naam = 'Test' } if (!S.niv) S.niv = 4;
    const dag = 864e5, nu = Date.now(), u = {};
    S.gezin = 1; S.plaatsing = { niv: 4, tijd: nu - 5 * dag };
    u.vijfDagen = instapMag().mag; u.intro = SCHERMEN.instapIntro(); u.account = SCHERMEN.account ? SCHERMEN.account() : '';
    S.plaatsing = { niv: 4, tijd: nu - 31 * dag }; u.maand = instapMag().mag;
    S.plaatsing = { niv: 5, tijd: nu - 1 * dag, omhoog: true }; u.omhoog = instapMag().mag;
    S.plaatsing = { niv: 4, tijd: nu - 1 * dag }; S.instapVrij = nu; u.ouder = instapMag().mag;
    S.instapVrij = nu - 2 * dag; u.ouderOud = instapMag().mag; delete S.instapVrij;
    S.gezin = 0; S.pilot = 0; u.zonder = instapMag().mag; S.pilot = 1; u.school = instapMag().mag; S.pilot = 0; S.gezin = 1;
    delete S.plaatsing; u.eerste = instapMag().mag;
    return u });
  ok(r.vijfDagen === false, 'met account: na 5 dagen nog niet opnieuw');
  ok(/één keer per maand/.test(r.intro) && !/Zeker \(!\)/.test(r.intro), 'het scherm instaptoets zegt wanneer het weer kan en start de toets niet');
  ok(!r.account || (!/>Instaptoets opnieuw</.test(r.account) && /weer opnieuw maken vanaf/.test(r.account)), 'account: geen knop, wel de datum');
  ok(r.maand === true, 'na een maand mag het weer');
  ok(r.omhoog === true, 'ging het niveau de vorige keer omhoog, dan meteen weer');
  ok(r.ouder === true, 'ouder heeft het na de laatste toets toegestaan: mag');
  ok(r.ouderOud === false, 'toestemming van vóór de laatste toets is al gebruikt');
  ok(r.zonder === true, 'zonder account (alleen dit apparaat): altijd');
  ok(r.school === false, 'schoolaccount: dezelfde regel');
  ok(r.eerste === true, 'eerste instaptoets: altijd');
  // instapKlaar onthoudt of het niveau omhoog ging, en met een account zakt het niet
  const k = await p.evaluate(() => { const uit = {}; S.gezin = 1; S.niv = 5; S.plaatsing = { niv: 5, tijd: Date.now() - 40 * 864e5 };
    SES = { soort: 'instap', log: [], start: Date.now() }; try { instapKlaar(3) } catch (e) { uit.err = e.message } uit.laag = { niv: S.niv, omhoog: S.plaatsing.omhoog };
    SES = { soort: 'instap', log: [], start: Date.now() }; try { instapKlaar(7) } catch (e) { uit.err = e.message } uit.hoog = { niv: S.niv, omhoog: S.plaatsing.omhoog, mag: instapMag().mag };
    return uit });
  ok(!k.err, 'instapKlaar loopt zonder fout' + (k.err ? ': ' + k.err : ''));
  ok(k.laag && k.laag.niv === 5 && k.laag.omhoog === false, 'lager uitgekomen: niveau blijft 5, niet omhoog');
  ok(k.hoog && k.hoog.niv >= 6 && k.hoog.omhoog === true && k.hoog.mag === true, 'hoger uitgekomen: omhoog en meteen weer mogen');
  await b.close(); console.log(fout ? fout + ' fout(en)' : 'Instaptoets opnieuw klopt'); process.exit(fout ? 1 : 0);
})();
