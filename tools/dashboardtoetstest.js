// Dashboard (Sander 27-12): "Klaar voor de toets. Nog N onderdelen." op de domeinkaart en het blok van de
// niveautoets bovenaan bij Jouw groei. De tekst bij Jouw groei en de knop volgen dezelfde domeinen.
// Draai: node tools/dashboardtoetstest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8796;
let fout = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fout++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const e = []; p.on('pageerror', x => e.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    if (!S) { S = nieuweStaat(); S.id = 'TEST-DT'; S.demo = true } if (typeof KLASSEN !== 'undefined' && !KLASSEN.includes(S.klas)) S.klas = KLASSEN[5];
    S.niv = S.niv || 5; S.diplomas = {}; const n = S.niv, ds = toetsDomeinen(n);
    const zet = (d, b) => { const sb = (typeof SUBS !== 'undefined' && SUBS[n] && SUBS[n][d.id]) || null; return b };
    const u = { n, aantal: ds.length };
    // forceer de beheersing per domein via domB
    const oud = domB; window.__b = {}; domB = (nn, id) => window.__b[id] != null ? window.__b[id] : 0;
    ds.forEach((d, i) => window.__b[d.id] = i === 0 ? 85 : 40);
    u.tekst1 = klaarTekst(n); u.nog1 = nogOnderdelen(n);
    go('home'); u.label = [...document.querySelectorAll('.status.check')].map(x => x.textContent);
    const groei = document.querySelector('.groeikaart'); u.inGroei = !!(groei && groei.querySelector('.groeitoets'));
    u.losseKaart = [...document.querySelectorAll('.kaartkop')].some(x => /^Jouw [a-z]*toets$/.test(x.textContent));
    u.groeiEerst = (() => { const k = [...document.querySelectorAll('.rechterkol > .kaart')]; return k.length && k[0].classList.contains('groeikaart') })();
    ds.forEach(d => window.__b[d.id] = 90); go('home');
    u.tekst0 = klaarTekst(n); u.knop = !!document.querySelector('.groeitoets button[onclick*="toetsIntro"]'); u.klaar = klaarVoorToets(n); u.open = toetsOpen(n);
    ds.forEach((d, i) => window.__b[d.id] = i === ds.length - 1 ? 70 : 90); u.tekstEen = klaarTekst(n); { const kl=S.klas; S.klas='groep 3'; u.jong=klaarTekst(n); const ki0=S.klasinst; S.klasinst={toetsVrij:false}; u.jongSlot=klaarTekst(n); S.klasinst=ki0; S.klas=kl; }
    // keuring 16: toets op slot bij de leerkracht
    ds.forEach(d => window.__b[d.id] = 90); const ki = S.klasinst; S.klasinst = Object.assign({}, ki || {}, { toetsVrij: false }); go('home');
    u.slotTekst = klaarTekst(n); u.slotGroei = (document.querySelector('.groeikaart') || {}).textContent || ''; u.slotKnop = !!document.querySelector('button[onclick*="toetsIntro"]'); u.slotTwee = ((document.querySelector('.groeikaart') || {}).textContent || '').split('juf of meester').length - 1;
    ds.forEach((d, i) => window.__b[d.id] = i === 0 ? 90 : 40); go('home'); u.slotNog = klaarTekst(n); u.slotNogGroei = (document.querySelector('.groeikaart') || {}).textContent || ''; S.klasinst = ki;
    domB = oud; return u });
  ok(r.nog1 === r.aantal - 1 && r.tekst1 === `Dit beheers je goed. Nog ${r.aantal - 1} onderdelen tot de toets.`, 'domein op 80%: ' + r.tekst1);
  ok(r.label.length === 1 && r.label[0] === r.tekst1, 'label op de domeinkaart: ' + r.label.join(' | '));
  ok(r.tekstEen === 'Dit beheers je goed. Nog 1 onderdeel tot de toets.', 'enkelvoud: ' + r.tekstEen);
  ok(r.jong === 'Dit gaat goed! Nog 1 onderdeel tot de toets.', 'groep 3-4: ' + r.jong);
  ok(r.jongSlot === 'Dit gaat goed! Nog 1 onderdeel. Daarna opent je juf of meester de toets.' && r.jongSlot.split(/[.!] /).every(z => z.split(' ').length <= 8), 'groep 3-4 op slot, korte zinnen: ' + r.jongSlot);
  ok(r.tekst0 === 'Dit beheers je goed. Je kunt de toets maken.', 'alles op 80%: ' + r.tekst0);
  ok(r.inGroei && !r.losseKaart, 'niveautoets staat in Jouw groei, niet meer als losse kaart onderaan');
  ok(r.slotTekst === 'Dit beheers je goed. Je juf of meester zet de toets open.' && !r.slotKnop && /juf of meester zet de toets open/.test(r.slotGroei) && !/Klaar voor de toets van/.test(r.slotGroei) && !/gaat open als/.test(r.slotGroei), 'toets op slot: geen "Klaar voor de toets", wel "je juf of meester zet de toets open"');
  ok(r.slotTwee === 1, `toets op slot: de juf-zin staat één keer in Jouw groei (${r.slotTwee})`);
  ok(/^Dit beheers je goed\. Nog \d+ onderde(el|len), dan zet je juf of meester de toets open\.$/.test(r.slotNog) && !/Klaar voor de toets/.test(r.slotNogGroei) && /Daarna zet je juf of meester hem open/.test(r.slotNogGroei), 'toets op slot en nog onderdelen open: ' + r.slotNog);
  ok(r.groeiEerst, 'Jouw groei is de eerste kaart rechts');
  ok(r.knop && r.klaar === r.open, 'alles op 80%: knop "Start" in Jouw groei, groene balk en knop volgen dezelfde domeinen');
  if (process.env.FOTO) { await p.evaluate(() => { const oud = domB; domB = (n, id) => toetsDomeinen(n)[0].id === id ? 85 : 40; go('home'); }); await p.screenshot({ path: process.env.FOTO, fullPage: false }) }
  ok(e.length === 0, 'geen fouten in de pagina ' + e.join(' | ').slice(0, 200));
  await b.close(); if (srv) srv.kill(); console.log(fout ? fout + ' fout(en)' : 'Alles goed'); process.exit(fout ? 1 : 0);
})();
