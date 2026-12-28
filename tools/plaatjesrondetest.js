// Plaatjes per ronde (N&T 28-12, advies 16: minstens 2 vragen met een plaatje per ronde). Halverwege een ronde met minder dan 2
// plaatjes kiest de motor een leerdoel met plaatjes:true als meerkeuze; beide proefgroepen krijgen hetzelfde leerdoel, groep 'o' zonder plaatje (keuring 16); de afwisselregel gaat voor.
// Gebruik: POORT=8765 node tools/plaatjesrondetest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(() => { if (!S) { S = nieuweStaat(); S.id = 'TEST-PL'; S.naam = 'Test' }
    const l = LDS.find(l => l.opties && l.plaatjes) || LDS.find(l => l.opties && l.fig) || LDS.find(l => l.opties); if (!l) return { geen: true };
    S.niv = l.niv; const ctx = { modus: 'slim', niv: l.niv }, ses = x => { SES = Object.assign({ soort: 'oefen', ctx, n: 10, i: 5, figN: 0, vormen: [], res: [], recent: [] }, x) };
    const inS = () => true, u = { ld: l.id }; const vlag = LDS.filter(x => x.plaatjes); vlag.forEach(x => delete x.plaatjes);   // vakken met eigen vlaggen (N&T): eerst uit
    ses(); u.zonderVlag = plaatjesVraag(ctx, l.niv, [], inS);
    const figOud = l.fig; let fk = 0; l.fig = () => '<svg data-t="' + (fk++) + '"></svg>';   // testplaatje: elke vraag een ander plaatje
    l.plaatjes = true; const gOud = window.proefGroep; window.proefGroep = () => 'b';   // groep met plaatjes
    ses(); const it = plaatjesVraag(ctx, l.niv, [], inS); u.met = it && { ld: it.ld, vorm: it.vorm, fig: !!it.fig, beurt: !!it.plaatjesBeurt }; u.heeftFig = !!l.fig; window.proefGroep = gOud;
    ses({ plN: 2 }); u.maxPl = plaatjesVraag(ctx, l.niv, [], inS);
    window.proefGroep = () => 'b'; ses(); const e1 = plaatjesVraag(ctx, l.niv, [], inS); ses({ figZien: e1 && e1.fig ? [e1.fig] : [] }); let her = 0; for (let k = 0; k < 10; k++) { const e2 = plaatjesVraag(ctx, l.niv, [], inS); if (e1 && e1.fig && e2 && e2.fig === e1.fig) her++ } u.herhaal = her; const fNu = l.fig; l.fig = () => '<svg vast></svg>'; ses({ figZien: ['<svg vast></svg>'] }); u.alGezien = plaatjesVraag(ctx, l.niv, [], inS); { const oudPr = l.proef; l.proef = 'testproef'; window.proefGroep = () => 'o'; ses({ figZien: ['<svg vast></svg>'] }); u.oAlGezien = plaatjesVraag(ctx, l.niv, [], inS); l.proef = oudPr; window.proefGroep = () => 'b' } l.fig = fNu; window.proefGroep = gOud;
    ses({ i: 2 }); u.vroeg = plaatjesVraag(ctx, l.niv, [], inS);
    ses({ figN: 2 }); u.genoeg = plaatjesVraag(ctx, l.niv, [], inS);
    ses({ vormen: ['mc', 'mc'] }); u.tweeMc = plaatjesVraag(ctx, l.niv, [], inS);
    ses({ soort: 'toets' }); u.toets = plaatjesVraag(ctx, l.niv, [], inS);
    const oudP = l.proef, oudG = window.proefGroep; l.proef = 'testproef'; window.proefGroep = () => 'o';
    ses(); const o = plaatjesVraag(ctx, l.niv, [], inS); u.groepO = o && o.ld === l.id && o.plaatjesBeurt; vormGetoond(o); u.oTelt = SES.figN; window.proefGroep = () => 'b'; ses(); u.groepB = !!plaatjesVraag(ctx, l.niv, [], inS);
    l.proef = oudP; window.proefGroep = oudG;
    // vormGetoond telt de plaatjes
    ses(); vormGetoond({ vorm: 'open', fig: '<svg></svg>' }); vormGetoond({ vorm: 'mc', fig: '' }); u.telt = SES.figN;
    // in volgende(): halverwege zonder plaatjes komt het leerdoel met de vlag
    ses(); const v = volgende(ctx); u.volgende = v && v.ld; delete l.plaatjes; l.fig = figOud; vlag.forEach(x => x.plaatjes = true);
    return u });
  ok(!r.geen, 'er is een leerdoel met meerkeuze');
  ok(r.zonderVlag === null, 'zonder plaatjes:true verandert er niets');
  ok(r.met && r.met.ld === r.ld && r.met.vorm === 'mc' && r.met.beurt, 'halverwege met minder dan 2 plaatjes: leerdoel met plaatjes als meerkeuze');
  ok(!r.heeftFig || r.met.fig, 'de gestuurde vraag heeft echt een plaatje (als het leerdoel plaatjes heeft)');
  ok(r.vroeg === null, 'voor de helft van de ronde nog niet');
  ok(r.genoeg === null, 'al 2 plaatjes in de ronde: niet nodig');
  ok(r.tweeMc === null, 'afwisselregel gaat voor: na 2 keer meerkeuze geen derde');
  ok(r.toets === null, 'in een toets nooit');
  ok(r.groepO === true && r.groepB === true, "beide proefgroepen krijgen hetzelfde leerdoel (meting blijft eerlijk)");
  ok(r.maxPl === null, 'hoogstens 2 gestuurde vragen per ronde');
  ok(r.herhaal === 0, 'een plaatje dat het kind deze ronde al zag, komt niet terug (' + r.herhaal + ' van 10)');
  ok(r.alGezien === null, 'is er alleen een plaatje dat het kind al zag, dan stuurt de motor niet');
  ok(r.oAlGezien === null, "groep 'o' wordt ook niet gestuurd als groep 'n' geen nieuw plaatje zou krijgen");
  ok(r.oTelt === 1, "een gestuurde beurt telt ook in groep 'o' mee, ook zonder plaatje");
  ok(r.telt === 1, 'vormGetoond telt alleen vragen met een plaatje');
  ok(r.volgende === r.ld, 'volgende() kiest het leerdoel met plaatjes');
  await b.close(); console.log(fout ? fout + ' fout(en)' : 'Plaatjes per ronde klopt'); process.exit(fout ? 1 : 0);
})();
