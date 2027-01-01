// Wat het kind zelf typte gaat nooit naar de voorleesstem (thread 19, 1-1-2027): de opnames zijn openbaar, dus een getypt
// antwoord ("Jouw antwoord: ...") mag niet in de tekst voor de stem staan. Zulke plekken krijgen class="vrij" en het
// voorlezen slaat ze over. Gebruik: POORT=8798 node tools/vrijtekstest.js (met de app op http://127.0.0.1:POORT/)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
const src = f => { try { return fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'); } catch (e) { return ''; } };
// 1. in de code: elk getoond gegeven antwoord in de toets staat in een element met class="vrij"
const toets = src('toets.js');
const los = toets.match(/Jouw antwoord: <b>\$\{esc\(a\.res\.gegeven/g) || [];
ok(!los.length && /Jouw antwoord: <b class="vrij">/.test(toets), 'toets.js: het gegeven antwoord staat altijd in class="vrij"');
// 2. de opnames komen straks van stem.op-niveau.nl en stem2.op-niveau.nl: die moeten in media-src staan
const csp = (src('shell.html').match(/media-src[^;"]*/) || [''])[0];
ok(/https:\/\/stem\.op-niveau\.nl/.test(csp) && /https:\/\/stem2\.op-niveau\.nl/.test(csp), 'shell.html: media-src laat stem.op-niveau.nl en stem2.op-niveau.nl toe');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${process.env.POORT || 8798}/`, { waitUntil: 'load' });
  const t = await p.evaluate(() => {
    let q = document.querySelector('#qbody'); if (!q) { q = document.createElement('div'); q.id = 'qbody'; document.body.appendChild(q); }
    q.innerHTML = '<div class="vraag">Wat is een fossiele brandstof?</div><details><summary>Bekijk</summary><div class="fb fout"><p>Jouw antwoord: <b class="vrij">Qzxwv Pimmetje</b></p><p>Goed antwoord: <b>aardgas</b></p></div></details>';
    const lees = typeof voorleesStukken === 'function' ? voorleesStukken(q).map(x => x.t).join(' ') : voorleesTekst();
    return lees;
  });
  ok(!/Qzxwv|Pimmetje/.test(t), 'voorlezen: het getypte antwoord gaat niet naar de stem');
  // 3. algemeen (keuring 16, 1-1-2027): typ een onzinwoord in elke typvorm van elk leerdoel, kijk na, en lees voor.
  //    Het onzinwoord mag nooit in de tekst voor de stem staan, ook niet na het nakijken (feedback, "Je typte", "Bedoel je").
  const r = await p.evaluate(() => {
    const lees = () => { const q = document.querySelector('#qbody'); if (!q) return ''; return typeof voorleesStukken === 'function' ? voorleesStukken(q).map(x => x.t).join(' ') : voorleesTekst(); };
    if (typeof S === 'undefined' || !S) S = nieuweStaat(); S.naam = S.naam || 'Kim'; S.niv = S.niv || 3;
    try { startOefen({ modus: 'slim' }); } catch (e) { }
    const lek = [], vormen = new Set(); let getypt = 0;
    for (const k of Object.keys(LD)) for (const trede of [1, 2, 3]) {
      let it; try { it = maakItem(k, { trede }); } catch (e) { continue; } if (!it) continue;
      try { toonItem(it); } catch (e) { continue; }
      const vak = [...document.querySelectorAll('#qbody input[type=text], #qbody input:not([type]), #qbody textarea, #antw')].filter(x => !x.disabled && !x.readOnly);
      if (!vak.length) continue;
      vak.forEach(x => { x.value = 'Qzxwv'; }); getypt++; vormen.add(it.vorm);
      try { nakijk(); } catch (e) { }
      if (/qzxwv/i.test(lees())) lek.push(k + ' (' + it.vorm + ')');
    }
    return { lek: lek.slice(0, 8), n: lek.length, getypt, vormen: [...vormen].join(',') };
  });
  ok(r.getypt > 0 && r.n === 0, 'elke typvorm (' + r.getypt + ' keer getypt; ' + r.vormen + '): het getypte woord gaat niet naar de stem' + (r.n ? ' LEK: ' + r.lek.join('; ') : ''));
  ok(/fossiele brandstof/.test(t) && /aardgas/.test(t), 'voorlezen: de rest van de tekst wordt wel voorgelezen (' + t.replace(/\s+/g, ' ').trim().slice(0, 80) + ')');
  await b.close();
  console.log(fouten ? fouten + ' fout(en)' : 'Vrije tekst: nooit naar de voorleesstem');
  process.exit(fouten ? 1 : 0);
})();
