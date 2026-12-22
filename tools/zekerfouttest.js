// Zeker-fout na een week nog één keer terug (hypercorrectie, rapport 22-12 punt 4.10) en badges voor leergedrag (4.9). Alle motorvakken gelijk.
// Draai: node tools/zekerfouttest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8799;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const uit = {}; if (typeof S === 'undefined' || !S) { try { laad() } catch (e) { } } if (!S) S = {}; S.fb = S.fb || {}; S.aantal = S.aantal || 0;
    const ld = Object.keys(LD)[0]; const it = { ld, niv: LD[ld].niv, dom: LD[ld].dom, bron: 'herhaal' };
    S.fb = {}; foutenbank({ ...it, bron: 'oefen' }, { goed: false, zeker: true, gegeven: 'x', juist: 'y' });
    uit.zf = !!S.fb[ld].zf && S.fb[ld].nodig === 3;
    for (let i = 0; i < 3; i++) foutenbank(it, { goed: true });
    const f = S.fb[ld]; uit.opgelost = f.opgelost; uit.naWeek = f.na ? Math.round((f.na - Date.now()) / 864e5) : 0;
    uit.nogNiet = !fbDue().some(([k]) => k === ld);
    S.fb[ld].na = Date.now() - 1000; uit.terug = fbDue().some(([k]) => k === ld);
    foutenbank(it, { goed: true }); uit.klaar = S.fb[ld].opgelost && !S.fb[ld].na && !fbDue().some(([k]) => k === ld);
    // nog eens: na de week fout -> weer open in de foutenbank
    S.fb = {}; foutenbank({ ...it, bron: 'oefen' }, { goed: false, zeker: true }); for (let i = 0; i < 3; i++) foutenbank(it, { goed: true });
    S.fb[ld].na = Date.now() - 1000; foutenbank(it, { goed: false, zeker: true }); uit.weerOpen = !S.fb[ld].opgelost && S.fb[ld].zf;
    // een gewone fout (niet zeker) krijgt geen extra week
    S.fb = {}; foutenbank({ ...it, bron: 'oefen' }, { goed: false, zeker: false }); for (let i = 0; i < 2; i++) foutenbank(it, { goed: true }); uit.gewoon = S.fb[ld].opgelost && !S.fb[ld].na;
    // 4.9: badges voor leergedrag
    const bd = id => BADGES.find(x => x.id === id); uit.geenAantal = !BADGES.some(x => /opgaven gemaakt/.test(x.uit));
    S.ld = {}; const x = {}; S.ld[ld] = x; for (let i = 0; i < 10; i++) onderhoudBij({ ...it, trede: 3, bron: 'onderhoud' }, { goed: i < 9 }, x);
    uit.hg = x.hg; uit.h10nee = bd('h10') && !bd('h10').test(); x.hg = 10; uit.h10 = bd('h10').test();
    S.fb = {}; for (let i = 0; i < 5; i++) S.fb['x' + i] = { opgelost: true, zf: true }; uit.zf5 = bd('zf5').test();
    return uit;
  });
  ok(r.zf, 'Zeker én fout komt in de foutenbank met 3 keer goed nodig');
  ok(r.opgelost && r.naWeek === 7, `na 3 keer goed opgelost, en over 7 dagen nog één keer terug (${r.naWeek})`);
  ok(r.nogNiet, 'binnen de week komt hij niet terug');
  ok(r.terug, 'na de week staat hij klaar');
  ok(r.klaar, 'goed na de week: echt klaar, komt niet meer terug');
  ok(r.weerOpen, 'fout na de week: weer open in de foutenbank');
  ok(r.gewoon, 'een gewone fout (niet zeker) krijgt geen extra week');
  ok(r.geenAantal, 'geen badge meer voor alleen het aantal opgaven');
  ok(r.hg === 9 && r.h10nee && r.h10, `herhalingsmomenten goed onthouden worden geteld (${r.hg} van 10) en geven de badge Herhaler bij 10`);
  ok(r.zf5, 'badge voor 5 opgeloste Zeker-fouten');
  ok(!e.length, 'geen scriptfouten' + (e.length ? ' (' + e[0] + ')' : ''));
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Zeker-fout komt na een week nog één keer terug; badges voor leergedrag'); process.exit(fout ? 1 : 0);
})();
