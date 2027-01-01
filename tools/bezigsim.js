// Gebruik: POORT=8765 SEEDS=24 GRENS=.75 node tools/bezigsim.js (nabootsing, niet in de CI)
// Nabootsing proef "minder nieuwe stof onder 75%": 30 dagen, 20 vragen per dag, Slim oefenen; groep o (oud) tegen n (nieuw).
const { chromium } = require('playwright');
const POORT = process.env.POORT || 8765, SEEDS = +(process.env.SEEDS || 6), KLAS = +(process.env.KLAS || 6);
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${POORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const uit = await p.evaluate(({ SEEDS, KLAS, GRENS, SB }) => { window.GRENS = GRENS;
    const echtNu = Date.now; let T = echtNu.call(Date); Date.now = () => T;
    let seed = 1; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; Math.random = rnd;
    planSync = () => {}; if (window.GRENS) BEZIG_GRENS = +window.GRENS; try { sync = () => {} } catch (e) {} ; bewaar = () => {};
    const res = {};
    for (const G of ['o', 'n']) for (const [type, base] of [['zwak', .45], ['gemiddeld', .68], ['sterk', .88]]) {
      const r = { beheerst: 0, gezien: 0, nooitTerug: 0, eerste16: 0 };
      for (let s = 1; s <= SEEDS; s++) {
        seed = s * SB; T = Date.UTC(2027, 0, 4, 15);
        S = nieuweStaat(); S.naam = 'Sim'; S.klas = KLAS; S.gezin = true; S.id = 'SIM-' + s; S.niv = typeof startNiveau === 'function' ? startNiveau(KLAS) : 5;
        proefGroep = (l, v) => v === 'bezig75' ? G : '';
        const eerst = {}, later = {};
        for (let d = 0; d < 30; d++) {
          SES = { soort: 'oefen', ctx: { modus: 'slim' }, i: 0, n: 20, res: [], recent: [] };
          for (let q = 0; q < 20; q++) {
            let it = null; try { it = volgende(Object.assign({}, SES.ctx, { recent: SES.recent })) } catch (e) { }
            if (!it) continue;
            const x = ldS(it.ld); const pk = Math.max(.05, Math.min(.97, base + .003 * x.b + .02 * Math.min(5, x.n) - (it.niv > S.niv ? .15 : 0)));
            const goed = rnd() < pk;
            try { verwerk(it, { goed, zeker: true, gegeven: goed ? 'g' : 'f', juist: 'g' }) } catch (e) { try { verwerkStil(it, { goed, zeker: true }) } catch (e2) { } }
            SES.recent.push(it.ld); SES.i++;
            if (eerst[it.ld] == null) eerst[it.ld] = d; else if (d > eerst[it.ld]) later[it.ld] = 1;
            T += 25000;
          }
          T += 864e5 - 20 * 25000;
        }
        const ids = Object.keys(S.ld || {});
        r.beheerst += ids.filter(k => ldS(k).b >= 80).length; r.gezien += ids.filter(k => ldS(k).n > 0).length;
        const e16 = Object.keys(eerst).filter(k => eerst[k] < 16); r.eerste16 += e16.length; r.nooitTerug += e16.filter(k => !later[k]).length;
      }
      res[G + ' ' + type] = { beheerst: +(r.beheerst / SEEDS).toFixed(1), gezien: +(r.gezien / SEEDS).toFixed(1), nooitTerug: Math.round(100 * r.nooitTerug / Math.max(1, r.eerste16)) + '%' };
    }
    Date.now = echtNu; return res;
  }, { SEEDS, KLAS, GRENS: process.env.GRENS || '', SB: +(process.env.SB || 7919) });
  console.log(JSON.stringify(uit, null, 1)); await b.close();
})();
