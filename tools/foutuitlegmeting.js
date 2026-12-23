// Op Niveau © 2026. Meting "uitleg waarom bij elke fout" (rapport grote ronde 22-12, wetenschapspunt 4.4, Mertens, Finn & Lindner 2022):
// feedback die alleen zegt dat het fout is en het goede antwoord toont, werkt het minst. Dit script telt per vak:
//  - welk deel van de foute keuzes bij meerkeuze een eigen uitleg heeft (waarom deze keuze niet klopt);
//  - welke leerdoelen bij een fout ALLEEN het goede antwoord tonen: geen eigen uitleg bij foute keuzes, geen bekende denkfouten,
//    geen andere uitleg en geen uitwerking (de algemene uitleg van het leerdoel telt apart als "alleen algemene uitleg").
// Alle motorvakken gebruiken hetzelfde script. Draai: node tools/foutuitlegmeting.js [poort] [--max-kaal N] [--lijst]
//  --min-keuze P faalt als minder dan P% van de foute meerkeuzekeuzes een eigen uitleg heeft (de lat mag alleen omhoog; vaste seed, dus lat = precies de stand)
//  --max-kaal N  faalt als meer dan N leerdoelen bij een fout alleen het goede antwoord tonen (de lat mag alleen omlaag)
//  --max-weinig N / --max-algemeen N  idem voor leerdoelen waar de meeste foute keuzes geen eigen uitleg hebben / alleen de algemene uitleg
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const arg = process.argv.slice(2); const losGetal = arg.filter((a, i) => /^\d+$/.test(a) && !/^--/.test(arg[i - 1] || '')); const poort = +losGetal[0] || 8797;
const maxI = arg.indexOf('--max-kaal'), MAX = maxI >= 0 ? +arg[maxI + 1] : null;
const minI = arg.indexOf('--min-keuze'), MINK = minI >= 0 ? +arg[minI + 1] : null;
const TREK = 200;   // trekkingen per leerdoel (meer = meer vragen geraakt)
const opt = n => { const i = arg.indexOf(n); return i >= 0 ? +arg[i + 1] : null }, MAXW = opt('--max-weinig'), MAXA = opt('--max-algemeen');
(async () => {
  const eigen = !losGetal.length;
  const srv = eigen ? spawn('python3', ['-m', 'http.server', String(poort)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }) : null;
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage();
  // vaste seed: elke run trekt dezelfde steekproef, zodat de latten precies op de stand kunnen staan
  await p.addInitScript(() => { let a = 20231223; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } });
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  const r = await p.evaluate(TREK => {
    if (typeof S === 'undefined' || !S) { try { laad() } catch (e) { } } if (!S) S = nieuweStaat();
    const kaal = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const uit = { ko: 0, ku: 0, ld: 0, metUitleg: 0, alleenAlgemeen: [], alleenGoed: [], weinigKeuze: [], band: {} };
    // eigen seed per leerdoel: een extra trekking bij het ene leerdoel schuift de steekproef van de andere niet op
    const zaai = str => { let a = 2166136261; for (const c of str) a = Math.imul(a ^ c.charCodeAt(0), 16777619); Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
    for (const id of Object.keys(LD)) {
      const ld = LD[id]; uit.ld++; zaai(id);
      let ko = 0, ku = 0, denk = false;
      if (ld.opties) for (let i = 0; i < TREK; i++) { try { const it = maakItem(id, { trede: 3, vorm: 'mc', bron: 'oefen' }); for (const o of it.opties || []) if (!o.goed) { ko++; if (kaal(o.fb).length >= 20 || o.tag) ku++ } } catch (e) { } }
      try { const v = maakItem(id, { trede: 3, bron: 'oefen' }).v; const f = ld.fouten ? ld.fouten(v) : []; denk = (f || []).some(x => x && kaal(x[1]).length >= 20) } catch (e) { }
      const anders = typeof ld.anders === 'function', stappen = typeof ld.stappen === 'function';
      uit.ko += ko; uit.ku += ku; if (ko && ku / ko < .5 && !denk) uit.weinigKeuze.push(id + ' (' + ku + '/' + ko + ')');
      const bnd = 'niveau ' + ld.niv, x = uit.band[bnd] || (uit.band[bnd] = { ld: 0, goed: 0 }); x.ld++;
      if (ku || denk || anders || stappen) { uit.metUitleg++; x.goed++ }
      else if (kaal(ld.uitleg).length >= 20) uit.alleenAlgemeen.push(id);
      else uit.alleenGoed.push(id);
    }
    return uit;
  }, TREK);
  await b.close(); if (srv) srv.kill();
  const pc = (a, n) => n ? Math.round(100 * a / n) + '%' : '-';
  console.log(`foutuitleg: ${r.metUitleg} van ${r.ld} leerdoelen (${pc(r.metUitleg, r.ld)}) leggen bij een fout uit waarom`);
  console.log(`  foute meerkeuzekeuzes met eigen uitleg: ${r.ku} van ${r.ko} (${pc(r.ku, r.ko)})`);
  console.log(`  leerdoelen waar de meeste foute keuzes geen eigen uitleg hebben: ${r.weinigKeuze.length}`);
  console.log(`  alleen de algemene uitleg van het leerdoel: ${r.alleenAlgemeen.length}`);
  console.log(`  alleen het goede antwoord: ${r.alleenGoed.length}`);
  Object.entries(r.band).sort((a, c) => parseInt(a[0].slice(7)) - parseInt(c[0].slice(7))).forEach(([k, x]) => console.log(`  ${k.padEnd(11)} ${pc(x.goed, x.ld).padStart(4)} (${x.goed}/${x.ld})`));
  if (arg.includes('--lijst')) { console.log('alleen algemene uitleg: ' + r.alleenAlgemeen.join(', ')); console.log('alleen goed antwoord: ' + r.alleenGoed.join(', ')); console.log('meeste foute keuzes zonder uitleg: ' + r.weinigKeuze.join(', ')) }
  if (MAX !== null && r.alleenGoed.length > MAX) { console.log(`✗ ${r.alleenGoed.length} leerdoelen tonen bij een fout alleen het goede antwoord (lat: ${MAX})`); process.exit(1) }
  if (MINK !== null && 100 * r.ku / r.ko < MINK) { console.log(`✗ ${pc(r.ku, r.ko)} van de foute meerkeuzekeuzes heeft een eigen uitleg (lat: ${MINK}%)`); process.exit(1) }
  if (MAXW !== null && r.weinigKeuze.length > MAXW) { console.log(`✗ ${r.weinigKeuze.length} leerdoelen waar de meeste foute keuzes geen eigen uitleg hebben (lat: ${MAXW})`); process.exit(1) }
  if (MAXA !== null && r.alleenAlgemeen.length > MAXA) { console.log(`✗ ${r.alleenAlgemeen.length} leerdoelen met alleen de algemene uitleg (lat: ${MAXA})`); process.exit(1) }
  process.exit(0);
})();
