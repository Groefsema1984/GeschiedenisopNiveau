// Toets hervatten na herladen (kwaliteitscontrole 1-1-2027): alleen op dit toestel, hoogstens één dag, weg na Stoppen of een ander scherm.
// Gebruik: POORT=8765 node tools/hervattest.js
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const js = []; p.on('pageerror', e => js.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1,3).join(' ')));
  await p.route(/supabase|googleapis|texttospeech|unsplash/, r => r.abort());
  let vraag = null, antwoord = true; p.on('dialog', d => { vraag = d.message(); antwoord ? d.accept() : d.dismiss(); });
  const url = `http://127.0.0.1:${process.env.POORT || 8765}/`;
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const start = () => p.evaluate(() => { S = nieuweStaat(); S.naam = 'Kim'; S.klas = S.klas || 6; S.niv = 3; S.toetsen = S.toetsen || []; bewaar(false);
    startToets(3); SES.i = 3; volgendeItem(); return { n: SES.n, sleutel: toetsSleutel(), bewaard: !!localStorage.getItem(toetsSleutel()) }; });
  const s1 = await start();
  ok(s1.bewaard, 'niveautoets wordt na elke vraag op dit toestel bewaard (' + s1.sleutel + ')');
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  const r1 = await p.evaluate(() => ({ soort: SES && SES.soort, i: SES && SES.i, scherm, qbody: !!document.querySelector('#qbody') }));
  ok(!!vraag && /verder gaan/.test(vraag), 'na herladen vraagt de app of het kind verder wil: "' + vraag + '"');
  ok(r1.soort === 'toets' && r1.i === 3 && r1.scherm === 'quiz' && r1.qbody, 'verder: dezelfde toets bij vraag 4 (' + JSON.stringify(r1) + ')');
  // nee = opnieuw beginnen: weg
  await start(); vraag = null; antwoord = false; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  const r2 = await p.evaluate(() => ({ weg: !localStorage.getItem(toetsSleutel()), scherm }));
  ok(!!vraag && r2.weg && r2.scherm !== 'quiz', 'kiest het kind niet verder, dan is de toets weg');
  // Stoppen: weg
  antwoord = true; await start(); await p.evaluate(() => stopSessie());
  ok(await p.evaluate(() => !localStorage.getItem(toetsSleutel())), 'na Stoppen is de toets weg');
  // ouder dan een dag: geen vraag, weg
  await start(); await p.evaluate(() => { const x = JSON.parse(localStorage.getItem(toetsSleutel())); x.t -= 25 * 3600e3; localStorage.setItem(toetsSleutel(), JSON.stringify(x)); });
  vraag = null; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  ok(!vraag && await p.evaluate(() => !localStorage.getItem(toetsSleutel())), 'na meer dan een dag: geen vraag en weg');
  // uitslag al bewaard (andere toets erbij): niet nog eens
  await start(); await p.evaluate(() => { S.toetsen = S.toetsen.concat([{ niveau: 3, geslaagd: false }]); bewaar(false); });
  vraag = null; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  ok(!vraag, 'is de uitslag al bewaard, dan komt de vraag niet');
  // oefentoets: de tijd loopt niet door terwijl de app dicht is
  const o = await p.evaluate(() => { if (typeof EXAMENS === 'undefined' || !EXAMENS.length) return null; S.niv = 3; bewaar(false); startOefentoets(EXAMENS[0].id); SES.eind = Date.now() + 10 * 60000; volgendeItem();
    const x = JSON.parse(localStorage.getItem(toetsSleutel())); x.t -= 3600e3; localStorage.setItem(toetsSleutel(), JSON.stringify(x)); return true; });
  if (o) { vraag = null; antwoord = true; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
    const rest = await p.evaluate(() => SES && SES.eind ? Math.round((SES.eind - Date.now()) / 60000) : -1);
    ok(!!vraag && rest >= 9 && rest <= 10, 'oefentoets: na een uur dicht nog ' + rest + ' minuten (was 10)'); }
  // 2e controle 1-1-2027: na herladen moet de instaptoets echt verder kunnen (SES.gezien was na JSON geen Set meer, dan liep hij vast)
  antwoord = true;
  await p.evaluate(() => { S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 0; S.toetsen = []; bewaar(false); startInstap(); for (let k = 0; k < 3; k++) { SES.i++; volgendeItem(); } toetsBewaar(); });
  vraag = null; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  const h = await p.evaluate(() => { if (!SES || SES.soort !== 'instap') return { soort: SES && SES.soort }; const i0 = SES.i; let fout = '';
    try { for (let k = 0; k < 4; k++) { SES.i++; volgendeItem(); } } catch (e) { fout = e.message }
    return { soort: SES.soort, fout, set: !SES.gezien || SES.gezien instanceof Set, verder: SES.i - i0, qbody: !!document.querySelector('#qbody') }; });
  ok(!!vraag && h.soort === 'instap' && !h.fout && h.set && h.verder === 4 && h.qbody, 'instaptoets gaat na herladen gewoon verder (' + JSON.stringify(h) + ')');
  // niveautoets: na herladen is SES.gezien weer een Set, dus extra vragen (toetsVerlengen) lopen niet vast
  await p.evaluate(() => { S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 3; S.toetsen = []; bewaar(false); startToets(3); SES.i = 5; volgendeItem(); });
  vraag = null; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  const t2 = await p.evaluate(() => { let fout = ''; try { if (typeof toetsVerlengen === 'function') { SES.antw = SES.items.slice(0, SES.i).map((it, k) => ({ it, res: { goed: k % 3 !== 0 } })); toetsVerlengen(); } } catch (e) { fout = e.message }
    return { soort: SES && SES.soort, fout, set: !SES.gezien || SES.gezien instanceof Set }; });
  ok(t2.soort === 'toets' && !t2.fout && t2.set, 'niveautoets na herladen: extra vragen zonder fout (' + JSON.stringify(t2) + ')');
  // 2e controle 1-1-2027 (expert ICT): na herladen de toets afmaken tot en met de uitslag, met goede én foute antwoorden.
  // Een vraag met een functie in v (zoals v.toon bij "samen 100") verloor die bij het bewaren, dan liep de toets vast.
  await p.evaluate(() => { S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 3; S.toetsen = []; bewaar(false); startToets(3);
    const fnLd = Object.keys(LD).find(k => { try { const v = LD[k].gen(RNG(12345)); return v && typeof v === 'object' && Object.values(v).some(w => typeof w === 'function'); } catch (e) { return false; } });
    window.__fnLd = fnLd || '';
    if (fnLd) { const vs = (typeof vormen === 'function' ? vormen(LD[fnLd]) : ['open']).filter(x => ['open', 'mc'].includes(x)); if (vs.length) SES.items[SES.i + 1] = maakItem(fnLd, { bron: 'toets', vorm: vs[0], seed: 12345 }); }
    volgendeItem(); toetsBewaar(); });
  vraag = null; antwoord = true; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  const af = await p.evaluate(async () => { const uit = { fout: '', goed: 0, fout_: 0, ander: 0, fn: false, stappen: 0 };
    try { for (let k = 0; k < 200 && SES && SES.soort === 'toets' && scherm === 'quiz' && Q && Q.it; k++) { const it = Q.it, wilGoed = k % 2 === 0; uit.stappen++;
        if (it.v && Object.values(it.v).some(w => typeof w === 'function')) uit.fn = true;
        if (it.vorm === 'mc' && it.opties) { const i = it.opties.findIndex(o => wilGoed ? o.goed : !o.goed); Q.keuze = i < 0 ? 0 : i; document.querySelectorAll('.optie')[Q.keuze] && document.querySelectorAll('.optie')[Q.keuze].classList.add('gekozen'); }
        else if (it.vorm === 'open' && document.querySelector('#antw')) { document.querySelector('#antw').value = wilGoed ? String(it.antw).replace('.', ',') : (typeof it.antw === 'number' ? String(it.antw * 7 + 13) : 'qqqq'); }
        else { uit.ander++; SES.res.push(true); SES.antw.push({ it, res: { goed: true, zeker: true, gegeven: '', juist: '' } }); SES.i++; volgendeItem(); continue; }
        const voor = SES.i; indienen(true); await new Promise(r => setTimeout(r, 20));
        if (SES && SES.soort === 'toets' && SES.i === voor && scherm === 'quiz') { uit.ander++; SES.res.push(true); SES.antw.push({ it, res: { goed: true, zeker: true, gegeven: '', juist: '' } }); SES.i++; volgendeItem(); }
        else if (SES && SES.antw && SES.antw.length) { const a = SES.antw[SES.antw.length - 1]; if (a && a.res && a.res.goed) uit.goed++; else uit.fout_++; } } }
    catch (e) { uit.fout = e.message; }
    uit.scherm = scherm; uit.fnLd = window.__fnLd; return uit; });
  ok(!af.fout && af.scherm !== 'quiz' && af.fout_ > 0 && (!af.fnLd || af.fn), 'niveautoets na herladen afgemaakt tot de uitslag, met foute antwoorden (' + JSON.stringify(af) + ')');
  // idem voor de instaptoets: na herladen afmaken tot de plaatsing
  await p.evaluate(() => { S = nieuweStaat(); S.naam = 'Kim'; S.klas = 6; S.niv = 0; S.toetsen = []; bewaar(false); startInstap();
    const fnLd = Object.keys(LD).find(k => { try { const v = LD[k].gen(RNG(12345)); return v && typeof v === 'object' && Object.values(v).some(w => typeof w === 'function'); } catch (e) { return false; } });
    window.__fnLd = '';
    if (fnLd) { const vs = (typeof vormen === 'function' ? vormen(LD[fnLd]) : ['open']).filter(x => ['open', 'mc'].includes(x)); if (vs.length) 0 && maakItem(fnLd, { bron: 'toets', vorm: vs[0], seed: 12345 }); }
    volgendeItem(); toetsBewaar(); });
  vraag = null; antwoord = true; await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  const ai = await p.evaluate(async () => { const uit = { fout: '', goed: 0, fout_: 0, ander: 0, fn: false, stappen: 0 };
    try { for (let k = 0; k < 200 && SES && SES.soort === 'instap' && scherm === 'quiz' && Q && Q.it; k++) { const it = Q.it, wilGoed = k % 2 === 0; uit.stappen++;
        if (it.v && Object.values(it.v).some(w => typeof w === 'function')) uit.fn = true;
        if (it.vorm === 'mc' && it.opties) { const i = it.opties.findIndex(o => wilGoed ? o.goed : !o.goed); Q.keuze = i < 0 ? 0 : i; document.querySelectorAll('.optie')[Q.keuze] && document.querySelectorAll('.optie')[Q.keuze].classList.add('gekozen'); }
        else if (it.vorm === 'open' && document.querySelector('#antw')) { document.querySelector('#antw').value = wilGoed ? String(it.antw).replace('.', ',') : (typeof it.antw === 'number' ? String(it.antw * 7 + 13) : 'qqqq'); }
        else { uit.ander++; instapAntwoord({ goed: true, zeker: true, gegeven: '', juist: '' }); continue; }
        const voor = SES.i; indienen(true); await new Promise(r => setTimeout(r, 20));
        if (SES && SES.soort === 'instap' && SES.i === voor && scherm === 'quiz') { uit.ander++; instapAntwoord({ goed: true, zeker: true, gegeven: '', juist: '' }); }
        else if (SES && SES.res && SES.res.length) { if (SES.res[SES.res.length - 1]) uit.goed++; else uit.fout_++; } } }
    catch (e) { uit.fout = e.message; }
    uit.scherm = scherm; uit.fnLd = window.__fnLd; return uit; });
  ok(!ai.fout && ai.scherm !== 'quiz' && ai.fout_ > 0 && (!ai.fnLd || ai.fn), 'instaptoets na herladen afgemaakt tot de uitslag, met foute antwoorden (' + JSON.stringify(ai) + ')');
  ok(!js.length, 'geen JavaScript-fouten' + (js.length ? ': ' + js[0] : ''));
  await b.close(); console.log(fouten ? fouten + ' fout(en)' : 'Toets hervatten: goed'); process.exit(fouten ? 1 : 0);
})();
