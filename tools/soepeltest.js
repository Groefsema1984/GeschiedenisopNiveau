// Soepel nakijken (25-12, Sander: "lampje" bij licht): bewijst dat foute antwoorden fout blijven.
// Per leerdoel met een open antwoord: de goede antwoorden van andere vragen uit hetzelfde onderdeel zijn foute antwoorden.
// Telt hoeveel daarvan door de nieuwe regels (vormen, "je"/"aan", één tikfout) ineens goed zouden tellen. Dat moet exact de
// nagekeken lijst hieronder zijn (TOEGESTAAN: echt hetzelfde woord in een andere vorm); elk nieuw geval maakt de test rood.
// Gebruik: POORT=8797 node tools/soepeltest.js [--lijst]
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8797, LIJST = process.argv.includes('--lijst'), SCHRIJF = process.argv.includes('--schrijf');   // --schrijf: alleen na nakijken van --lijst
const TOEGESTAAN = new Set(require('./soepel-toegestaan.json'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/index.html?test=1`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const uit = await p.evaluate(() => {
    const ids = Object.keys(LD).filter(k => LD[k].antw && LD[k].gen), pool = {}, items = [];
    for (const k of ids) { const ld = LD[k]; for (let s = 1; s <= 12; s++) { let v; try { v = ld.gen(RNG(s * 7919)) } catch (e) { continue }
      const alle = [ld.antw(v)].concat(ld.alt ? ld.alt(v) : []).filter(x => typeof x === 'string' && x.trim());
      if (!alle.length) continue; items.push({ k, alle }); (pool[ld.dom] = pool[ld.dom] || new Set()); alle.forEach(x => pool[ld.dom].add(x)) } }
    const nieuw = new Set(), pos = [];
    const tikNieuw = (g, alle, ld) => typeof tikfoutGoed === 'function' && !ld.tikfout && !ld.streng && !/\d/.test(g) && normTekst(g).length >= 4 &&
      soepelTekst(normTekst(g)).replace(/^(?:de|het|een) /, '').length >= 5 && alle.some(a => tikfoutGoed(g, a, alle));
    for (const it of items) { const ld = LD[it.k];
      for (const c of pool[ld.dom]) { if (tekstGelijk(c, it.alle, ld)) continue;
        if (vormGelijk(c, it.alle, ld) || tikNieuw(c, it.alle, ld)) nieuw.add(it.k + ' | ' + it.alle[0] + ' <- ' + c) } }
    return { n: items.length, nieuw: [...nieuw].sort() };
  });
  // vaste voorbeelden: deze moeten goed tellen
  const vb = await p.evaluate(() => [['lampje', ['licht', 'lampen', 'lampjes']], ['je lampjes aan', ['licht', 'lampjes']], ['de bloemen', ['bloem']], ['bloemetje', ['bloem']], ['spiegelen', ['spiegel'], false]]
    .map(([x, g, moet]) => [x, vormGelijk(x, g, {}), moet !== false]));
  await b.close();
  let fout = 0;
  vb.forEach(([x, r, moet]) => { const ok = r === moet; console.log((ok ? '✓' : '✗') + ' "' + x + '" telt ' + (moet ? 'goed' : 'fout')); if (!ok) fout++ });
  const onbekend = uit.nieuw.filter(x => !TOEGESTAAN.has(x)), weg = [...TOEGESTAAN].filter(x => !uit.nieuw.includes(x));
  if (LIJST) uit.nieuw.forEach(x => console.log('  ' + x));
  if (SCHRIJF) { require('fs').writeFileSync(__dirname + '/soepel-toegestaan.json', JSON.stringify(uit.nieuw, null, 1) + '\n'); console.log('soepel-toegestaan.json geschreven (' + uit.nieuw.length + ')'); process.exit(0) }
  console.log((onbekend.length ? '✗' : '✓') + ` ${uit.n} vragen nagekeken: ${uit.nieuw.length} foute antwoorden van andere vragen tellen nu goed, allemaal nagekeken (${onbekend.length} nieuw)`);
  onbekend.forEach(x => console.log('    nieuw: ' + x)); if (onbekend.length) fout++;
  if (weg.length) { console.log('✗ nagekeken lijst bevat gevallen die niet meer voorkomen: ' + weg.join('; ')); fout++ }
  console.log('Soepel nakijken: foute antwoorden blijven fout'); process.exit(fout ? 1 : 0);
})();
