// Groep 3-4: een nieuw leerdoel met een uitgewerkt voorbeeld (stappen) begint met 2 voorbeeldbeurten (trede 1) voordat het kind
// zelf ophaalt (rapport grote ronde 22-12, wetenschapspunt 4.2). Alleen voor een kind op niveau 1-2; een goede, zekere eerste beurt
// gaat meteen door. Leerdoelen zonder voorbeeld en oudere kinderen: ongewijzigd. Alle motorvakken gelijk (vakken zonder stappen: 0).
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
    const uit = { jong: 0, jongFout: [], snel: 0, snelFout: [], oud: 0, oudFout: [], ouderKind: 0, ouderFout: [], zinFout: 0, zin1: 0 };
    if (typeof S === 'undefined' || !S) { try { laad() } catch (e) { } } if (!S) S = nieuweStaat();
    const ids = Object.keys(LD);
    const jong = ids.filter(id => LD[id].niv <= 2 && LD[id].stappen), zonder = ids.filter(id => LD[id].niv <= 2 && !LD[id].stappen);
    const toonTekst = it => { const d = document.createElement('div'); d.id = 'qfb'; const k = document.createElement('div'); k.id = 'qknoppen'; if (!document.getElementById('qfb')) document.body.append(d); if (!document.getElementById('qknoppen')) document.body.append(k); try { toonFeedback(it, { goed: true, zeker: true }) } catch (e) { } return document.getElementById('qfb').textContent.includes('Nog één voorbeeld') };
    const beurt = (id, goed, zeker) => { const it = itemVoor(id); verwerk(it, { goed, zeker, gegeven: 'x', juist: 'y' }); return it; };
    const leeg = niv => { S.niv = niv; S.ld = {}; S.fb = {}; S.lo = {}; };
    for (const id of jong.slice(0, 25)) {
      leeg(1); const a = beurt(id, true, null); if (a.vorm === 'faded1' && toonTekst(a)) uit.zin1++;
      const b2 = beurt(id, true, null); if (b2.vorm === 'faded1' && toonTekst(b2)) uit.zinFout++; const c = itemVoor(id);
      if (a.trede === 1 && b2.trede === 1 && c.trede === 2) uit.jong++; else uit.jongFout.push(id + ' ' + a.trede + b2.trede + c.trede);
      leeg(1); const z = beurt(id, true, true); const z2 = itemVoor(id); if (z.trede === 1 && z2.trede === 2) uit.snel++; else uit.snelFout.push(id + ' ' + z.trede + z2.trede);
      leeg(5); const o = itemVoor(id); if (o.trede !== 1) uit.ouderKind++; else uit.ouderFout.push(id);
    }
    for (const id of zonder.slice(0, 25).concat(ids.filter(id => LD[id].niv >= 3).slice(0, 25))) {
      leeg(1); const a = itemVoor(id); if (a.trede === 3) uit.oud++; else uit.oudFout.push(id + ' ' + a.trede);
    }
    // overal: de zin 'Nog één voorbeeld' verschijnt nooit buiten een uitgewerkt voorbeeld
    for (const id of zonder.slice(0, 25)) { leeg(1); const a = itemVoor(id); if (toonTekst(a)) uit.zinFout++; }
    uit.nJong = Math.min(25, jong.length); uit.nOud = Math.min(25, zonder.length) + Math.min(25, ids.filter(id => LD[id].niv >= 3).length);
    return uit;
  });
  ok(r.jong === r.nJong, `groep 3-4, leerdoel met voorbeeld: 2 voorbeeldbeurten, dan trede 2 (${r.jong}/${r.nJong}) ${r.jongFout.slice(0, 3).join(' | ')}`);
  ok(r.snel === r.nJong, `eerste voorbeeldbeurt goed en zeker: meteen door naar trede 2 (${r.snel}/${r.nJong}) ${r.snelFout.slice(0, 3).join(' | ')}`);
  ok(r.ouderKind === r.nJong, `ouder kind (niveau 5) op een leerdoel van niveau 1-2: geen voorbeeldbeurten (${r.ouderKind}/${r.nJong})`);
  ok(r.oud === r.nOud, `leerdoel zonder voorbeeld of niveau 3+: begint nog steeds met zelf ophalen (${r.oud}/${r.nOud}) ${r.oudFout.slice(0, 3).join(' | ')}`);
  ok(!r.zinFout && r.zin1 === r.nJong, `'Nog één voorbeeld' alleen na de eerste voorbeeldbeurt (${r.zin1}/${r.nJong} goed, ${r.zinFout} verkeerd)`);
  ok(!e.length, 'geen scriptfouten' + (e.length ? ': ' + e[0] : ''));
  await b.close(); if (srv) srv.kill();
  console.log(fout ? fout + ' fout(en)' : 'Groep 3-4 krijgt 2 voorbeeldbeurten bij een nieuw leerdoel met voorbeeld');
  process.exit(fout ? 1 : 0);
})();
