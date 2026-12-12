// node tools/tweelingtest.js [poort] : tweelingvragen (regel 12-12). Server moet draaien (python3 -m http.server <poort>).
// 1. Open en meerkeuze van dezelfde vraag delen een tweelingSleutel.
// 2. In een oefenronde per leerdoel (10 vragen) komt geen tweeling voor; heeft het leerdoel te weinig vragen, dan stopt de ronde eerder.
const { chromium } = require('playwright');
const poort = process.argv[2] || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const fouten = []; p.on('pageerror', e => fouten.push(e.message));
  await p.goto(`http://127.0.0.1:${poort}/?schil=0`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    S = nieuweStaat(); S.naam = 'Test'; S.niv = 1; window.go = () => {};   // geen schermen tekenen
    const vt = it => it.vorm === 'sab' ? it.sab && it.sab.intro : it.vorm === 'koppel' ? it.kvraag : it.vorm === 'tik' ? it.tik && it.tik.vraag : it.vorm === 'volgorde' ? it.vvraag : it.vraag;
    let paren = 0, gelijk = 0, rondes = 0, botsing = 0, voorbeeld = '';
    for (const l of LDS) {
      // 1. tweelingparen zoeken: zelfde vraagtekst en antwoord, andere vorm
      const per = {}; for (let i = 0; i < 16; i++) { let it; try { it = maakItem(l.id, { trede: 3 }) } catch (e) { continue } (per[it.vorm] = per[it.vorm] || []).push(it) }
      const vs = Object.keys(per);
      if (vs.includes('mc') && vs.includes('open')) for (const a of per.mc) for (const o of per.open) {
        const ga = (a.opties || []).find(x => x.goed);
        if (String(vt(a)) === String(vt(o)) && ga && String(ga.t).trim().toLowerCase() === String(o.antw).trim().toLowerCase() && (a.tekst || '') === (o.tekst || '')) { paren++; if (tweelingSleutels(a).some(k => tweelingSleutels(o).includes(k))) gelijk++ }
      }
      // 2. oefenronde van 10 vragen op dit leerdoel
            rondes++;
      SES = { soort: 'oefen', ctx: { modus: 'ld', ld: l.id, niv: l.niv }, titel: '', n: 10, i: 0, res: [], recent: [] };
      const gezien = [];
      let eerder = false; window.eindeSessie = () => { eerder = true }; for (let i = 0; i < 10; i++) { SES.i = i; Q = null; volgendeItem(); if (eerder || !Q || !Q.it) break; const ks = tweelingSleutels(Q.it); const k = ks.find(x => gezien.includes(x)); if (Q.it.bron !== 'spiegel' && k) { botsing++; if (!voorbeeld) voorbeeld = l.id + ': ' + k.slice(0, 90) } gezien.push(...ks); SES.recent.push(Q.it.ld) }
    }
    // 3. toets/oefentoets/meting: een lijst van 12 items per leerdoel bevat na zonderTweelingen geen tweelingen als het leerdoel genoeg vragen heeft
    let lijstBotsing = 0;
    for (const l of LDS.slice(0, 120)) { let items = []; for (let i = 0; i < 12; i++) { try { items.push(maakItem(l.id, { trede: 3, bron: 'toets' })) } catch (e) {} }
      const pool = new Set(); for (let i = 0; i < 60; i++) { try { pool.add(tweelingSleutels(maakItem(l.id, { trede: 3 })).slice(-1)[0]) } catch (e) {} } if (pool.size < 40) continue;
      const g = []; for (const it of zonderTweelingen(items)) { const ks = tweelingSleutels(it); if (ks.some(k => g.includes(k))) lijstBotsing++; g.push(...ks) } }
    return { paren, gelijk, rondes, botsing, voorbeeld, lijstBotsing };
  });
  console.log(JSON.stringify(r));
  let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++ };
  ok(r.paren > 0 ? r.gelijk === r.paren : true, `open en meerkeuze van dezelfde vraag: zelfde sleutel (${r.gelijk}/${r.paren} paren)`);
  ok(r.botsing === 0, `geen tweeling in ${r.rondes} oefenrondes van 10 vragen${r.voorbeeld ? ' (bijv. ' + r.voorbeeld + ')' : ''}`);
  ok(r.lijstBotsing === 0, `toetslijst zonder tweelingen (${r.lijstBotsing} botsingen)`);
  ok(!fouten.length, 'geen JavaScript-fouten' + (fouten.length ? ': ' + fouten[0] : ''));
  console.log(f ? f + ' fout(en)' : 'Alle tweelingtests geslaagd'); await b.close(); process.exit(f ? 1 : 0);
})();
