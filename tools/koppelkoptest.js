// Koppelvraag op de telefoon (keuring 16 SR30/SR31): de schermlezer hoort de hele tekst van een gekoppeld vakje, ook de
// getallen ("40 mm, paar 2"), en de kopjes komen uit de laatste "Koppel ..."-zin, ook als die midden in de vraag staat.
// Gebruik: node tools/koppelkoptest.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'vraag.js'), 'utf8');
const stuk = (van, tot) => { const i = src.indexOf(van), j = src.indexOf(tot, i); if (i < 0 || j < 0) throw new Error('niet gevonden: ' + van); return src.slice(i, j); };
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<div class="kp" id="a">40 mm</div><div class="kp" id="b">1,5 kg</div><div class="kp" id="c">1153</div>');
  await p.addScriptTag({ content: stuk('function kopUitVraag', 'function koppelKoppen') + stuk('function zonderHtmlKp', 'function tekenKoppel') });
  const lab = await p.evaluate(() => ['a', 'b', 'c'].map((id, n) => { const e = document.getElementById(id);
    e.insertAdjacentHTML('afterbegin', `<i class="kb" aria-hidden="true">${n + 2}</i>`); return zonderHtmlKp(e) + ', paar ' + (n + 2); }));
  ok(lab.join('|') === '40 mm, paar 2|1,5 kg, paar 3|1153, paar 4', 'gekoppeld vakje: de schermlezer hoort ook de getallen (' + lab.join(' | ') + ')');
  const kop = await p.evaluate(() => [
    kopUitVraag('Koppel elk woord aan de betekenis.'),
    kopUitVraag('Er komt een nieuw winkelcentrum. Koppel elke groep aan haar belang.'),
    kopUitVraag('Koppel het plaatje aan de eerste klank'),
    kopUitVraag('Welke hoort bij welke?')].map(x => x ? x.join('/') : '-'));
  ok(kop.join('|') === 'Woord/Betekenis|Groep/Belang|Plaatje/Eerste klank|-', 'kopjes uit de laatste Koppel-zin (' + kop.join(' | ') + ')');
  await b.close();
  console.log(fouten ? fouten + ' fout(en)' : 'Koppelvraag: schermlezer en kopjes in orde');
  process.exit(fouten ? 1 : 0);
})();
