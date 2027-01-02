// Meldknop voor iedereen (thread 20, 14-12-2026): ook zonder gekoppelde app (demo, proberen) kan een kind of ouder
// "Klopt deze vraag niet?" gebruiken. De melding gaat anoniem naar de server: alleen de vraag zoals de app hem toonde
// en een vaste reden, geen tekstveld en niets wat het kind intypte. Daarna gaat de oefening gewoon door.
// Gebruik: repo serveren (python3 -m http.server 8765), dan node tools/meldknoptest.js [poort]
const { chromium } = require('playwright');
const poort = process.argv[2] || 8765;
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++ };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext(); const verstuurd = [];
  await c.route(u => !u.href.startsWith(`http://127.0.0.1:${poort}`), r => {
    if (/functions\/v1\/teller/.test(r.request().url())) { verstuurd.push(r.request().postData()); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }) }
    return r.abort() });
  const p = await c.newPage(); const fouten = []; p.on('pageerror', e => fouten.push(e.message));
  await p.goto(`http://127.0.0.1:${poort}/?schil=0`); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    const ld = LDS.find(l => vormen(l).includes('mc')) || LDS[0];
    const it = maakItem(ld.id, { seed: 4242, vorm: vormen(ld).includes('mc') ? 'mc' : undefined });
    let fb = document.getElementById('qfb'); if (!fb) { fb = document.createElement('div'); fb.id = 'qfb'; document.body.appendChild(fb); }
    fb.innerHTML = ''; meldKnop(it, { goed: false, juist: 'x', gegeven: 'GETYPT-DOOR-KIND' });
    const knop = document.querySelector('#meldVak button'); if (!knop) return { knop: false };
    knop.click();
    const tekstveld = !!document.querySelector('#meldVak textarea, #meldVak input[type=text], #meldVak input:not([type])');
    document.querySelector('input[name="meldReden"][value="taal"]').click();
    document.querySelector('#meldVak .knop:not(.zacht)').click();
    return { knop: true, tekstveld, dank: document.getElementById('meldVak').textContent };
  });
  await p.waitForTimeout(500);
  ok(r.knop, 'zonder koppeling staat de knop "Klopt deze vraag niet?" er');
  ok(r.knop && !r.tekstveld, 'geen tekstveld, alleen vaste keuzes');
  ok(r.dank && /Dank je/.test(r.dank), 'bedankje na versturen');
  const m = verstuurd.length ? JSON.parse(verstuurd[0]) : {};
  ok(verstuurd.length === 1 && m.actie === 'melding' && m.reden === 'taal' && /^[a-z]{2}:/.test(m.vc) && m.app && m.app !== 'onbekend', 'melding anoniem naar de server (app, vraagcode, reden)');
  ok(!JSON.stringify(m).includes('GETYPT-DOOR-KIND') && Object.keys(m).every(k => ['actie', 'app', 'vc', 'sj', 'ld', 'niv', 'reden', 'vraag', 'opties', 'juist'].includes(k)), 'niets wat het kind intypt en geen andere gegevens (wel het goede antwoord uit de app)');
  ok(!fouten.length, 'geen fouten in de app' + (fouten.length ? ': ' + fouten[0] : ''));
  await b.close(); console.log(f ? `${f} fout(en)` : 'Meldknoptest geslaagd'); process.exit(f ? 1 : 0);
})();
