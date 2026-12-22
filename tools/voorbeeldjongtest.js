// Groep 3-4: een nieuw leerdoel begint met 2 voorbeeldbeurten (trede 1) voordat het kind zelf ophaalt
// (rapport grote ronde 22-12, wetenschapspunt 4.2, Káldi e.a. 2025). Groep 5 en hoger: ongewijzigd. Alle motorvakken gelijk.
// Draai: node tools/voorbeeldjongtest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8798;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const e = []; p.on('pageerror', x => e.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const uit = { jong: 0, jongFout: [], oud: 0, oudFout: [], maak: [] };
    if (typeof S === 'undefined' || !S) { try { laad() } catch (e) { } } if (!S) S = nieuweStaat(); S.niv = S.niv || 1;
    const ids = Object.keys(LD);
    const jong = ids.filter(id => LD[id].niv <= 2), oud = ids.filter(id => LD[id].niv >= 3);
    // elk leerdoel van groep 3-4 kan een voorbeeldbeurt maken
    for (const id of jong) { try { const it = maakItem(id, { trede: 1, bron: 'nieuw' }); if (!it || it.trede !== 1) uit.maak.push(id) } catch (x) { uit.maak.push(id + ': ' + x.message) } }
    // uitgewerkt voorbeeld (faded1): na de eerste voorbeeldbeurt zegt de feedback 'nog één voorbeeld', na de tweede 'nu ga je het zelf proberen'
    const toonTekst = it => { const d = document.createElement('div'); d.id = 'qfb'; const k = document.createElement('div'); k.id = 'qknoppen'; const o1 = document.getElementById('qfb'), o2 = document.getElementById('qknoppen'); if (!o1) document.body.append(d); if (!o2) document.body.append(k); try { toonFeedback(it, { goed: true, zeker: true, gegeven: 'x', juist: 'y' }) } catch (x) { } return /Nog één voorbeeld/.test(document.getElementById('qfb').textContent); };
    const beurt = (id, goed) => { const it = itemVoor(id); verwerk(it, { goed, zeker: goed ? true : null, gegeven: 'x', juist: 'y' }); return it; };
    for (const id of jong.slice(0, 25)) {
      S.ld = {}; S.fb = {}; S.lo = {};
      const a = beurt(id, true); if (a.vorm === 'faded1' && !toonTekst(a)) uit.tekst1 = (uit.tekst1 || 0) + 1;
      const b2 = beurt(id, true); if (b2.vorm === 'faded1' && toonTekst(b2)) uit.tekst2 = (uit.tekst2 || 0) + 1; const c = itemVoor(id);
      if (a.trede === 1 && b2.trede === 1 && c.trede === 2) uit.jong++; else uit.jongFout.push(id + ' ' + a.trede + b2.trede + c.trede);
    }
    for (const id of oud.slice(0, 25)) {
      S.ld = {}; S.fb = {}; S.lo = {};
      const a = itemVoor(id); if (a.trede === 3) uit.oud++; else uit.oudFout.push(id + ' ' + a.trede);
    }
    uit.nJong = Math.min(25, jong.length); uit.nOud = Math.min(25, oud.length);
    return uit;
  });
  ok(!r.maak.length, `elk leerdoel van groep 3-4 heeft een voorbeeldbeurt (${r.maak.slice(0, 3).join(' | ')})`);
  ok(r.jong === r.nJong, `groep 3-4: 2 voorbeeldbeurten, dan trede 2 (${r.jong}/${r.nJong}) ${r.jongFout.slice(0, 3).join(' | ')}`);
  ok(!r.tekst1 && !r.tekst2, `na de eerste voorbeeldbeurt 'Nog één voorbeeld', na de tweede niet (${r.tekst1 || 0}/${r.tekst2 || 0} mis)`);
  ok(r.oud === r.nOud, `groep 5 en hoger: nieuw leerdoel begint nog steeds met zelf ophalen (${r.oud}/${r.nOud}) ${r.oudFout.slice(0, 3).join(' | ')}`);
  ok(!e.length, 'geen scriptfouten' + (e.length ? ': ' + e[0] : ''));
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Groep 3-4 krijgt 2 voorbeeldbeurten per nieuw leerdoel');
  process.exit(fout ? 1 : 0);
})();
