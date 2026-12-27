// ===== Spelfout bij een begrip: goed rekenen, één keer goed overtikken, later nog eens terug (Sander 27-12, voorstel + keuring 16) =====
// Een open antwoord met één tikfout (tikfoutGoed in vraag.js) telt goed voor het begrip. Het kind ziet de foute letters gemarkeerd en
// tikt het woord één keer goed over voordat het verder kan ("copy, cover, compare"). Niveau 1-4 (groep 3-6): in vakjes, één per letter,
// zoals in Topo. Vanaf groep 7: het hele woord typen; gaat dat mis, dan alsnog vakjes. Bij een begrip van meer woorden alleen het foute
// woord. Komt de vraag later terug (bron herhaal): nooit vakjes, dan haalt het kind het woord zelf op. Gelijk in Burgerschap, N&T en Geschiedenis.
const otKaal = t => String(t == null ? '' : t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const otZacht = t => otKaal(t).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
// plekken in het goede woord b die anders zijn dan in het getypte woord a (zelfde begin en eind eraf)
function otFoutPlekken(a, b) {
  const x = Array.from(otZacht(a)), y = Array.from(otZacht(b)); let p = 0, s = 0;
  while (p < x.length && p < y.length && x[p] === y[p]) p++;
  while (s < x.length - p && s < y.length - p && x[x.length - 1 - s] === y[y.length - 1 - s]) s++;
  const uit = []; for (let i = p; i < y.length - s; i++) uit.push(i);
  if (!uit.length) uit.push(Math.min(p, y.length - 1), Math.max(0, p - 1));   // een letter te veel getypt: de letters eromheen
  return uit;
}
// welk woord van het goede antwoord is anders? {voor, woord, na, fout}; lukt dat niet, dan het hele antwoord
function otDelen(gegeven, juist) {
  const wj = otKaal(juist).split(' '); let wg = otKaal(gegeven).split(' ');
  if (wg.length === wj.length + 1 && /^(de|het|een|'t)$/i.test(wg[0]) && !/^(de|het|een|'t)$/i.test(wj[0])) wg = wg.slice(1);
  if (wg.length === wj.length) {
    const d = wj.map((w, k) => otZacht(w) !== otZacht(wg[k]) ? k : -1).filter(k => k >= 0);
    if (d.length === 1) { const i = d[0]; return { voor: wj.slice(0, i).join(' '), woord: wj[i], na: wj.slice(i + 1).join(' '), fout: otFoutPlekken(wg[i], wj[i]) }; }
  }
  return { voor: '', woord: otKaal(juist), na: '', fout: otFoutPlekken(gegeven, juist) };
}
const otLetter = c => /[\p{L}\p{N}]/u.test(c);
function otMarkeer(woord, fout) { return Array.from(woord).map((c, i) => fout.includes(i) ? `<mark class="spelfout">${esc(c)}</mark>` : esc(c)).join(''); }
function overtikToon(doos, it, res, klaar) {
  const d = otDelen(res.gegeven, it.antw), herhaal = it.bron === 'herhaal';
  const heel = (d.voor ? esc(d.voor) + ' ' : '') + `<b>${otMarkeer(d.woord, d.fout)}</b>` + (d.na ? ' ' + esc(d.na) : '');
  // keuring 16 U1/U2/K4: 'Je kent het begrip!'; komt de vraag later terug, dan het goede woord pas laten zien na een fout; groep 3-4 kort
  const jong = (it.niv || 9) <= 2;
  doos.insertAdjacentHTML('beforeend', `<div class="overtik"><p><b>Je kent het begrip!</b> ${herhaal ? 'Alleen de spelling is net anders.' : jong ? heel : 'Alleen de spelling is net anders: ' + heel}</p><div class="otvak"></div></div>`);
  const alle = doos.querySelectorAll('.otvak'), vak = alle[alle.length - 1];
  const vakjes = () => otVakjes(vak, d.woord, klaar, jong);
  if (!herhaal && it.niv <= 4) return vakjes();
  vak.innerHTML = `<label class="klein" for="otin">Typ ${d.voor || d.na ? 'het woord' : 'het'} goed over:</label><div class="reken taalin"><input type="text" id="otin" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Typ ${esc(d.woord)} goed over"></div><button class="knop klein" type="button">Klaar</button><p class="otmelding klein" role="status"></p>`;
  const inp = vak.querySelector('#otin'), kn = vak.querySelector('button'), m = vak.querySelector('.otmelding');
  const kijk = () => {
    if (!inp.value.trim()) return;
    if (otZacht(inp.value) === otZacht(d.woord) && otKaal(inp.value).length === otKaal(d.woord).length) { inp.disabled = true; kn.remove(); m.textContent = 'Goed geschreven!'; return klaar(); }
    if (herhaal) { m.innerHTML = `Nog niet goed. Zo schrijf je het: ${heel}. Probeer het nog eens.`; inp.select(); return; }
    m.textContent = 'Nog niet goed. Typ het nu letter voor letter in de vakjes.'; setTimeout(vakjes, 900);
  };
  kn.addEventListener('click', kijk); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); kijk(); } });
  setTimeout(() => inp.focus(), 50);
}
// één vakje per letter; alleen de goede letter komt in het vakje (zoals de spellingsoefening in Topo)
function otVakjes(vak, woord, klaar, jong) {
  const tekens = Array.from(woord), basis = c => otZacht(c); let pos = 0;
  const volgende = () => { while (pos < tekens.length && !otLetter(tekens[pos])) pos++; };
  vak.innerHTML = `<p class="klein">${jong ? '<b>Typ het woord in de vakjes.</b>' : `<b>Schrijf het goed:</b> typ de ${tekens.filter(otLetter).length} letters in de vakjes.`}</p><div class="vakjes">` +
    tekens.map((c, i) => otLetter(c) ? `<span class="vakje" data-i="${i}"></span>` : `<span class="otvast">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('') +
    `<input class="otvakin" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Typ de letters van ${esc(woord)}"></div>`;
  const inp = vak.querySelector('.otvakin'), cel = i => vak.querySelector(`.vakje[data-i="${i}"]`);
  const teken = () => vak.querySelectorAll('.vakje').forEach(v => v.classList.toggle('nu', +v.dataset.i === pos));
  volgende(); teken();
  inp.addEventListener('input', () => {
    const typ = Array.from(inp.value); inp.value = '';
    for (const c of typ) {
      if (pos >= tekens.length) break; if (!otLetter(c)) continue;
      const v = cel(pos);
      if (basis(c) === basis(tekens[pos])) { v.textContent = tekens[pos]; v.classList.add('goed'); pos++; volgende(); }
      else { v.classList.remove('mis'); void v.offsetWidth; v.classList.add('mis'); break; }
    }
    teken();
    if (pos >= tekens.length) { inp.disabled = true; vak.querySelector('.vakjes').classList.add('klaar'); klaar(); }
  });
  setTimeout(() => inp.focus(), 50);
}
