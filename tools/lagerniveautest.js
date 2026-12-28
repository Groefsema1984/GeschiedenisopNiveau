// Lager niveau gekozen (melding Economie 28-12): Slimme Start "verder" blijft op dat niveau, titel en knop noemen het niveau.
// Gebruik: POORT=8765 node tools/lagerniveautest.js
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++ };
  const r = await p.evaluate(() => {
    if (!S) { S = nieuweStaat(); S.id = 'TEST-LN'; S.naam = 'Test'; S.demo = true } S.niv = Math.min(5, nivMax());
    const uit = {}; const laag = S.niv - 2;
    startOefen({ modus: 'slim', niv: laag }); uit.titel = SES.titel; uit.ctxNiv = SES.ctx.niv;
    const vorig = SES; OPN_VAK.verder(vorig); uit.verderNiv = SES.ctx.niv; uit.verderTitel = SES.titel;
    SES.res = [true]; uit.lager = lagerNiv();
    startOefen({ modus: 'herhaal', niv: laag }); const v2 = SES; OPN_VAK.verder(v2); uit.naHerhaal = SES.ctx.niv;
    startOefen({ modus: 'slim' }); uit.eigenTitel = SES.titel; uit.eigenLager = lagerNiv(); OPN_VAK.verder(SES); uit.eigenVerder = SES.ctx.niv;
    const ld = Object.keys(LD).find(k => LD[k].niv === laag); startOefen({ modus: 'ld', ld, niv: laag }); OPN_VAK.verder(SES); uit.naLd = SES.ctx.modus + ':' + SES.ctx.niv;
    const dom = LD[ld].dom; startOefen({ modus: 'domein', dom, niv: laag }); uit.domTitel = SES.titel;
    startOefen({ modus: 'slim', niv: laag, opdracht: 'T1' }); uit.opdrLager = lagerNiv(); OPN_VAK.verder(SES); uit.naOpdr = (SES.ctx.opdracht || '') + ':' + SES.ctx.niv;
    startOefen({ modus: 'slim', niv: laag }); SES.alGehad = true; OPN_VAK.verder(SES); uit.naOp = SES.ctx.modus + ':' + SES.ctx.niv;
    uit.laag = laag; uit.niv = S.niv; return uit });
  ok(r.ctxNiv === r.laag && /Niveau \d+$/.test(r.titel), `titel noemt het lagere niveau: "${r.titel}"`);
  ok(r.verderNiv === r.laag, `Slimme Start verder blijft op Niveau ${r.laag} (kreeg ${r.verderNiv})`);
  ok(r.lager === true, 'na de ronde: knop "Nog een ronde op Niveau …" in plaats van de toets');
  ok(r.naHerhaal === r.niv, `na herhalen gewoon verder op het eigen niveau (${r.naHerhaal})`);
  ok(r.eigenTitel === 'Slim oefenen' && !r.eigenLager && r.eigenVerder === r.niv, 'eigen niveau: niets veranderd');
  ok(r.naLd === 'slim:' + r.laag, `na een los leerdoel slim verder op Niveau ${r.laag} (${r.naLd})`);
  ok(/· Niveau \d+$/.test(r.domTitel), `domein op lager niveau noemt het niveau: "${r.domTitel}"`);
  ok(!r.opdrLager && r.naOpdr === ':' + r.niv, `opdracht van de docent valt niet onder de regel (${r.naOpdr})`);
  ok(r.naOp === 'slim:' + r.laag, `onderdeel op: slim verder op Niveau ${r.laag} (${r.naOp})`);
  await b.close(); console.log(fout ? fout + ' fout(en)' : 'Lager niveau klopt'); process.exit(fout ? 1 : 0);
})();
