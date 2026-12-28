// Plaatjes per ronde (N&T 28-12, advies 16: minstens 2 vragen met een plaatje per ronde). Halverwege een ronde met minder dan 2
// plaatjes kiest de motor een leerdoel met plaatjes:true als meerkeuze; nooit voor proefgroep 'o'; de afwisselregel gaat voor.
// Gebruik: POORT=8765 node tools/plaatjesrondetest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(() => { if (!S) { S = nieuweStaat(); S.id = 'TEST-PL'; S.naam = 'Test' }
    const l = LDS.find(l => l.opties); if (!l) return { geen: true };
    S.niv = l.niv; const ctx = { modus: 'slim', niv: l.niv }, ses = x => { SES = Object.assign({ soort: 'oefen', ctx, n: 10, i: 5, figN: 0, vormen: [], res: [], recent: [] }, x) };
    const inS = () => true, u = { ld: l.id };
    ses(); u.zonderVlag = plaatjesVraag(ctx, l.niv, [], inS);
    l.plaatjes = true;
    ses(); const it = plaatjesVraag(ctx, l.niv, [], inS); u.met = it && { ld: it.ld, vorm: it.vorm };
    ses({ i: 2 }); u.vroeg = plaatjesVraag(ctx, l.niv, [], inS);
    ses({ figN: 2 }); u.genoeg = plaatjesVraag(ctx, l.niv, [], inS);
    ses({ vormen: ['mc', 'mc'] }); u.tweeMc = plaatjesVraag(ctx, l.niv, [], inS);
    ses({ soort: 'toets' }); u.toets = plaatjesVraag(ctx, l.niv, [], inS);
    const oudP = l.proef, oudG = window.proefGroep; l.proef = 'testproef'; window.proefGroep = () => 'o';
    ses(); u.groepO = plaatjesVraag(ctx, l.niv, [], inS); window.proefGroep = () => 'b'; ses(); u.groepB = !!plaatjesVraag(ctx, l.niv, [], inS);
    l.proef = oudP; window.proefGroep = oudG;
    // vormGetoond telt de plaatjes
    ses(); vormGetoond({ vorm: 'open', fig: '<svg></svg>' }); vormGetoond({ vorm: 'mc', fig: '' }); u.telt = SES.figN;
    // in volgende(): halverwege zonder plaatjes komt het leerdoel met de vlag
    ses(); const v = volgende(ctx); u.volgende = v && v.ld; delete l.plaatjes;
    return u });
  ok(!r.geen, 'er is een leerdoel met meerkeuze');
  ok(r.zonderVlag === null, 'zonder plaatjes:true verandert er niets');
  ok(r.met && r.met.ld === r.ld && r.met.vorm === 'mc', 'halverwege met minder dan 2 plaatjes: leerdoel met plaatjes als meerkeuze');
  ok(r.vroeg === null, 'voor de helft van de ronde nog niet');
  ok(r.genoeg === null, 'al 2 plaatjes in de ronde: niet nodig');
  ok(r.tweeMc === null, 'afwisselregel gaat voor: na 2 keer meerkeuze geen derde');
  ok(r.toets === null, 'in een toets nooit');
  ok(r.groepO === null && r.groepB === true, "proefgroep 'o' (zonder plaatjes) nooit, de andere groep wel");
  ok(r.telt === 1, 'vormGetoond telt alleen vragen met een plaatje');
  ok(r.volgende === r.ld, 'volgende() kiest het leerdoel met plaatjes');
  await b.close(); console.log(fout ? fout + ' fout(en)' : 'Plaatjes per ronde klopt'); process.exit(fout ? 1 : 0);
})();
