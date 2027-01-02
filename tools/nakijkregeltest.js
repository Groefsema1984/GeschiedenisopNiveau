// Nakijkregel verbetervragen (tegencontrole 31, hulp/varianten.js V12): elk goed antwoord telt ook op de plek van het foute
// stuk, in een deel van de zin en in de hele zin. Foute antwoorden (het foute stuk, de onveranderde zin, een half stuk,
// een antwoord van een andere vraag) blijven fout: minstens 200, en 0 mag goed tellen. In N&T ook de rekenvragen (.rk-):
// 1,0 = 1 en km/uur = km/h, maar een foute eenheid of een foute keuze blijft fout. Gebruik: POORT=8765 node tools/nakijkregeltest.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 6; S.id = 'TEST-1'; S.toetsen = []; S.ld = {}; S.fb = {}; startOefen({ modus: 'slim' });
    const kijk = (it, tekst) => { Q = { it, keuze: null, klaar: false, sabStap: it.sab.fout }; go('quiz'); Q.sabStap = it.sab.fout;
      let a = document.querySelector('#antw'); if (!a) { a = document.createElement('input'); a.id = 'antw'; document.querySelector('#app').appendChild(a); } a.value = tekst; return nakijk().goed; };
    const u = { goedN: 0, goedOk: 0, foutN: 0, foutGoed: [], items: 0, mis: [] }; const items = [];
    for (const l of LDS.filter(l => l.sab)) for (let i = 0; i < 4; i++) { let it = null; try { it = maakItem(l.id, { seed: 500 + i * 7919, vorm: 'sab' }) } catch (e) { } if (it && it.vorm === 'sab' && it.sab && it.sab.stuk) items.push(it); }
    u.items = items.length;
    items.forEach((it, k) => { const sb = it.sab, s = sb.stuk, W = sabWoorden, F = W(sb.fw), a = W(s.voor).length, n = W(s.fout).length, pre = F.slice(0, a), post = F.slice(a + n);
      for (const g of [...new Set([sb.juist].concat(sb.alt || [], s.inZin || []))].filter(Boolean)) { u.goedN++; if (kijk(it, g) || kijk(it, pre.concat(W(g), post).join(' '))) u.goedOk++; else if (u.mis.length < 5) u.mis.push([it.ld, g, sb.fw]); }   // de goede antwoorden zelf, niet via sabPast (anders test de regel zichzelf)
      const ander = items[(k + 7) % items.length].sab.juist;
      for (const f of [s.fout, sb.fw, pre.join(' '), post.join(' '), pre.concat(W(s.fout), post).join(' '), W(ander).length && ander !== sb.juist && !(sb.alt || []).includes(ander) ? ander : null])
        if (f && f.trim() && ![sb.juist].concat(sb.alt || [], s.inZin || []).some(g => g && normTekst(g, {}) === normTekst(f, {}))) { u.foutN++; if (kijk(it, f)) u.foutGoed.push([it.ld, f, sb.juist]); } });
    if (typeof rkGelijk === 'function') { u.rk = { goedN: 0, goedOk: 0, foutN: 0, foutGoed: [] };
      const S2 = { 'g/cm³': ['g per cm3', 'gram/cm3', 'g/cm^3'], 'km/h': ['km/uur', 'kmh', 'km p/u', 'km/u'], 'N/cm²': ['N per cm2', 'N/cm^2'] }, W2 = { 'g/cm³': ['g/cm²', 'kg/cm3', 'g'], 'km/h': ['m/s', 'km', 'km/min'], 'N/cm²': ['N/cm3', 'N/m²', 'N'], 'km': ['m', 'km/h', 'cm'], 'g': ['kg', 'mg'], 'cm³': ['cm²', 'm³'], 'kWh': ['W', 'kW'], 'W': ['kWh', 'kW'] };
      for (const l of LDS.filter(l => /\.rk-/.test(l.id))) for (let i = 0; i < 20; i++) { const v = l.gen(RNG(i * 17 + 3)), an = String(l.antw(v)), alle = [an].concat(l.alt ? l.alt(v) : []), e = (v.eenheden || [])[0];
        const getal = an.match(/^-?[\d.,]+/); if (!getal) continue; const kaal = an.slice(getal[0].length).trim();
        u.rk.goedN++; if (rkGelijk(/,/.test(getal[0]) ? an.replace(getal[0], getal[0] + '0') : an.replace(getal[0], getal[0] + ',0'), alle)) u.rk.goedOk++;
        for (const x of S2[e] || []) { u.rk.goedN++; if (rkGelijk(getal[0] + ' ' + x, alle)) u.rk.goedOk++; }
        for (const x of W2[e] || []) { u.rk.foutN++; if (rkGelijk(getal[0] + ' ' + x, alle)) u.rk.foutGoed.push([l.id, getal[0] + ' ' + x, an]); }
        for (const f of (l.fouten ? l.fouten(v) : []).map(f => String(f[0]))) if (!alle.includes(f)) { u.rk.foutN++; if (rkGelijk(f, alle)) u.rk.foutGoed.push([l.id, f, an]); }
        { const n2 = String(Number(getal[0].replace(',', '.')) + 1).replace('.', ','); u.rk.foutN++; if (rkGelijk(n2 + (kaal ? ' ' + kaal : ''), alle)) u.rk.foutGoed.push([l.id, n2, an]); } } }
    return u;
  });
  if (r.items) {
    ok(r.goedOk === r.goedN, `verbetervragen: ${r.goedOk} van ${r.goedN} goede antwoorden tellen goed (los of in de zin), ${r.items} vragen` + (r.mis.length ? ' ' + JSON.stringify(r.mis) : ''));
    ok(r.foutN >= 200 && !r.foutGoed.length, `verbetervragen: ${r.foutN} foute antwoorden, ${r.foutGoed.length} telden goed` + (r.foutGoed.length ? ' ' + JSON.stringify(r.foutGoed.slice(0, 3)) : ''));
  } else console.log('(geen verbetervragen in dit vak)');
  if (r.rk) {
    ok(r.rk.goedOk === r.rk.goedN, `rekenvragen: ${r.rk.goedOk} van ${r.rk.goedN} (1,0 en km/uur) tellen goed`);
    ok(r.rk.foutN >= 200 && !r.rk.foutGoed.length, `rekenvragen: ${r.rk.foutN} foute antwoorden, ${r.rk.foutGoed.length} telden goed` + (r.rk.foutGoed.length ? ' ' + JSON.stringify(r.rk.foutGoed.slice(0, 3)) : ''));
  }
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Nakijkregel: goed'); process.exit(fouten ? 1 : 0);
})();
