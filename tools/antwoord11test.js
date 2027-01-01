// Kwaliteitscontrole 1-1-2027: goede antwoorden in andere woorden (getal met eenheid; in sommige vakken ook inleiding en voorzetsel).
// Gebruik: POORT=8765 node tools/antwoord11test.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
  await p.route(/supabase|googleapis|texttospeech/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' });
  const r = await p.evaluate(() => {
    const g = (x, goed, v) => getalGelijk(x, goed, null, v);
    const u = {
      km: g('160 kilometer', '160', 'Hoeveel kilometer is het van Alkmaar naar Utrecht?'),
      kmu: g('15 kilometer per uur', '15', 'Hoeveel kilometer per uur mag je hier?'),
      kmh: !g('50 km', '50', 'Hoeveel km/h mag je in de stad?'),
      ander: !g('8 meter', '8', 'Hoeveel planeten heeft ons zonnestelsel?'),
      getalFout: !g('9 planeten', '8', 'Hoeveel planeten heeft ons zonnestelsel?'),
      plan: g('8 planeten', '8', 'Hoeveel planeten heeft ons zonnestelsel?'),
      onzin: !g('80 planeten', '8', 'Hoeveel planeten heeft ons zonnestelsel?') && !g('8 per', '8', 'Hoeveel kilometer per uur mag je hier?') && !g('niet 8 planeten', '8', 'Hoeveel planeten heeft ons zonnestelsel?'),
    };
    if (typeof zonderInleiding === 'function') {
      u.inl = { denk: zonderInleiding('ik denk dat het water is', ['water']), antw: zonderInleiding('Het goede antwoord is water', ['water']), gewoon: zonderInleiding('het is water', ['water']), blijft: zonderInleiding('water', ['water']) };
    }
    const tg = (z, goed) => !!z && tekstGelijk(z, goed, {});
    if (typeof zonderInleiding === 'function') u.inlOnzin = !tg(zonderInleiding('ik denk dat het niet water is', ['water']), ['water']) && !tg(zonderInleiding('het goede antwoord is niet water', ['water']), ['water']) && !tg(zonderInleiding('ik denk dat het is', ['water']), ['water']);
    if (typeof zonderVoorzetsel === 'function') u.vzOnzin = !tg(zonderVoorzetsel('met je neus', ['longen'], 'Waarmee adem je?'), ['longen']) && !tg(zonderVoorzetsel('met longen en kieuwen', ['longen'], 'Waarmee adem je?'), ['longen']);
    if (typeof zonderVoorzetsel === 'function') {
      u.vz = { longen: zonderVoorzetsel('met je longen', ['longen'], 'Waarmee adem je?'), tijdvak: zonderVoorzetsel('in tijdvak 9', ['tijdvak 9'], 'In welk tijdvak leefde hij?'),
        geenVraag: zonderVoorzetsel('met je longen', ['longen'], 'Wat doe je als je ademt?'), goedBegint: zonderVoorzetsel('met de fiets', ['met de fiets'], 'Waarmee ga je naar school?') };
    }
    return u;
  });
  ok(r.km && r.kmu && r.plan, 'getal met de eenheid uit de vraag telt goed (160 kilometer, 15 kilometer per uur, 8 planeten)');
  ok(r.kmh && r.ander && r.getalFout, 'andere eenheid, km bij km/h of een ander getal blijft fout');
  if (r.inl) ok(r.inl.denk === 'water' && r.inl.antw === 'water' && r.inl.gewoon === 'water' && r.inl.blijft === null, 'inleiding: "ik denk dat het X is" en "het goede antwoord is X" tellen als X');
  if (r.vz) ok(r.vz.longen === 'longen' && r.vz.tijdvak === 'tijdvak 9' && r.vz.geenVraag === null && r.vz.goedBegint === null, 'voorzetsel dat de vraag al noemt telt niet mee; anders niet');
  ok(r.onzin, 'onzin blijft fout: 80 planeten, 8 per, niet 8 planeten');
  if ('inlOnzin' in r) ok(r.inlOnzin, 'onzin blijft fout: ik denk dat het niet water is, het goede antwoord is niet water, ik denk dat het is');
  if ('vzOnzin' in r) ok(r.vzOnzin, 'onzin blijft fout: met je neus, met longen en kieuwen');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Antwoorden 1-1: goed'); process.exit(fouten ? 1 : 0);
})();
