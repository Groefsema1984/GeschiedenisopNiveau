// ===== Dyslexiemodus en dyscalculiemodus =====
// Twee neutrale schakelaars per kind: S.leessteun (dyslexiemodus) en S.rekensteun (dyscalculiemodus).
// De ouder zet ze aan in het portaal op op-niveau.nl (dan komen ze mee bij koppelen en opslaan), of het kind zet ze
// aan bij Account. We bewaren alleen aan of uit: geen reden, geen verklaring. Ieder kind mag ze gebruiken.
// We gebruiken alleen hulpmiddelen uit de landelijke richtlijnen voor scholen (Rijksoverheid, Protocol ERWD):
// voorlezen, meer ruimte in de tekst, extra tijd zonder klok, spelling niet meetellen buiten spelling, minder typen;
// bij rekenen ook hulpkaarten (tafelkaart, honderdveld, plaatswaarde), stap voor stap en kortere rondes.
// Bewust NIET: een speciaal dyslexielettertype (onderzoek: helpt niet) en een leesliniaal (geen bewijs).
// Dit bestand is in Rekenen, Taal en Geschiedenis hetzelfde; alleen HULP_VAK verschilt per app.
const HULP_VAK = 'geschiedenis';
const leesSteun = () => !!(typeof S !== 'undefined' && S && S.leessteun);
const rekenSteun = () => !!(typeof S !== 'undefined' && S && S.rekensteun);
const extraTijd = () => !!(typeof S !== 'undefined' && S && (S.rustig || S.leessteun || S.rekensteun));
// Per vak alleen wat in dat vak echt gebeurt (zo staat het ook in het ouderportaal).
const HULP_LEES = {
  rekenen: ['De vraag en de antwoorden worden vanzelf voorgelezen.', 'Meer ruimte tussen letters, woorden en regels.', '50% extra tijd bij toetsen. De klok staat standaard uit.', 'Een rustig scherm zonder bewegende plaatjes.'],
  geschiedenis: ['De vraag en de antwoorden worden vanzelf voorgelezen.', 'Meer ruimte tussen letters, woorden en regels.', '50% extra tijd bij toetsen. De klok staat standaard uit.', 'Bij namen en begrippen die je zelf typt, telt een kleine spelfout niet mee.', 'Een rustig scherm zonder bewegende plaatjes.'],
  taal: ['De vraag en de antwoorden worden vanzelf voorgelezen.', 'Meer ruimte tussen letters, woorden en regels.', '50% extra tijd bij toetsen. De klok staat standaard uit.', 'Bij Lezen en Woordenschat telt een kleine spelfout niet mee. Bij Spelling wel.', 'Een rustig scherm zonder bewegende plaatjes.'],
};
const HULP_TEKST = {
  leessteun: { naam: 'Dyslexiemodus', sub: 'extra leessteun', punten: HULP_LEES[HULP_VAK] || HULP_LEES.taal },
  rekensteun: { naam: 'Dyscalculiemodus', sub: 'extra rekensteun', alleen: 'rekenen', punten: [
    '50% extra tijd bij toetsen. De klok staat standaard uit.',
    'Hulpkaarten die je altijd kunt openen: tafelkaart, honderdveld en plaatswaarde.',
    'Getallen krijgen een kleur per plaats: eenheden, tientallen, honderdtallen, duizendtallen.',
    'Vaker eerst een voorbeeld, daarna de som in stapjes.',
    'Kortere rondes en vaker herhalen.'] },
};
function hulpstandToepassen() {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.classList.toggle('leessteun', leesSteun());
  document.body.classList.toggle('rekensteun', rekenSteun());
  document.body.classList.toggle('rustig', !!(S && S.rustig) || leesSteun() || rekenSteun());
}
function zetSteun(veld, aan) {
  if (!S || !HULP_TEKST[veld]) return;
  S[veld] = !!aan; bewaar(); hulpstandToepassen();
  melding(HULP_TEKST[veld].naam + (aan ? ' staat aan.' : ' staat uit.'));
  if (typeof scherm !== 'undefined' && scherm === 'account') go('account');
}
// Stand uit het ouderportaal. Alleen overnemen als de ouder iets veranderde: zet het kind zelf iets om,
// dan blijft dat staan tot de ouder het in het portaal weer wijzigt.
function steunVanServer(st) {
  if (!S || !st || typeof st !== 'object') return;
  const was = S.steunSrv || {}; let anders = false;
  for (const [k, veld] of [['lezen', 'leessteun'], ['rekenen', 'rekensteun']]) {
    if (typeof st[k] === 'boolean' && st[k] !== was[k]) { if (!!S[veld] !== st[k]) anders = true; S[veld] = st[k]; }
  }
  S.steunSrv = { lezen: !!st.lezen, rekenen: !!st.rekenen };
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (anders) hulpstandToepassen();
}
function steunKaart() {
  const blok = veld => { const t = HULP_TEKST[veld], aan = !!S[veld];
    return `<div class="steunblok"><label class="steunvink"><input type="checkbox" ${aan ? 'checked' : ''} onchange="zetSteun('${veld}',this.checked)"> <b>${t.naam}</b> <span class="zacht">(${t.sub})</span></label>
     <ul class="klein">${t.punten.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`; };
  return `<div class="kaart steunkaart"><h2 style="margin-top:0">Extra steun</h2>
   ${Object.keys(HULP_TEKST).filter(v => !HULP_TEKST[v].alleen || HULP_TEKST[v].alleen === HULP_VAK).map(blok).join('')}
   <p class="klein zacht">Deze hulpmiddelen komen uit de landelijke richtlijnen voor scholen. Je hebt geen verklaring nodig. We bewaren alleen of het aan is.${S.gezin ? ' Je ouder kan het ook aanzetten op op-niveau.nl.' : ''}</p></div>`;
}

// ---------- dyslexiemodus: vanzelf voorlezen ----------
// Na het tonen van een opgave lezen we die vanzelf voor (de knop Lees voor blijft om opnieuw te luisteren of te stoppen).
function steunNaRender() {
  if (leesSteun() && typeof voorlezen === 'function') setTimeout(() => { try { if (!bezigMetVoorlezen() && document.querySelector('#qbody')) voorlezen(); } catch (e) {} }, 350);
  if (rekenSteun() && HULP_VAK === 'rekenen') try { plaatswaardeKleuren(document.querySelector('#qbody')); } catch (e) {}
}

// ---------- dyscalculiemodus: kleur per plaatswaarde ----------
// Hele getallen van 10 tot en met 9.999 krijgen per cijfer een vaste kleur (E, T, H, D). Kommagetallen en
// getallen in invulvakken, figuren en formules blijven zoals ze zijn. De tekst zelf verandert niet (voorlezen klopt).
const PW_RE = /(^|[^\d.,])(\d\.\d{3}|\d{2,4})(?![\d]|[.,]\d)/g;
function plaatswaardeKleuren(root) {
  if (!root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n =>
    n.parentElement && !n.parentElement.closest('svg,input,textarea,select,button,.pw,.formule,.katex,code') && /\d{2}/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const lijst = []; while (w.nextNode()) lijst.push(w.currentNode);
  for (const n of lijst) {
    const t = n.nodeValue; if (!PW_RE.test(t)) continue; PW_RE.lastIndex = 0;
    const f = document.createDocumentFragment(); let i = 0, m;
    while ((m = PW_RE.exec(t))) {
      const start = m.index + m[1].length, getal = m[2], cijfers = getal.replace('.', '');
      if (+cijfers > 9999) continue;
      f.append(t.slice(i, start));
      const s = document.createElement('span'); s.className = 'pw';
      let pos = cijfers.length;
      for (const c of getal) { if (c === '.') { s.append('.'); continue; } pos--; const d = document.createElement('span'); d.className = 'pw' + pos; d.textContent = c; s.append(d); }
      f.append(s); i = start + getal.length;
    }
    if (!i) continue;
    f.append(t.slice(i)); n.replaceWith(f);
  }
}

// ---------- dyscalculiemodus: hulpkaarten ----------
function toonHulpkaart(soort) {
  const el = $('#rekenmachine'); if (!el) return;
  if (!el.hidden && el.dataset.kaart === soort) { el.hidden = true; return; }
  el.hidden = false; el.dataset.kaart = soort; el.dataset.soort = 'hk';
  if (typeof Q !== 'undefined' && Q && Q.it) Q.it.tkGebruikt = true;
  const tabs = rekenSteun() ? `<div class="hktabs">${[['tafel', 'Tafels'], ['honderd', 'Honderdveld'], ['plaats', 'Plaatswaarde']].map(([k, t]) => `<button class="knop klein ${k === soort ? '' : 'zacht'}" onclick="toonHulpkaart('${k}')">${t}</button>`).join('')}</div>` : '';
  let inhoud = '';
  if (soort === 'honderd') inhoud = `<div class="tabelwrap"><table class="honderdveld"><tbody>${[...Array(10)].map((_, r) => `<tr>${[...Array(10)].map((_, k) => { const g = r * 10 + k + 1; return `<td class="${g % 10 === 0 ? 'tien' : ''}">${g}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  else if (soort === 'plaats') inhoud = `<table class="plaatskaart"><thead><tr><th class="pw3">D</th><th class="pw2">H</th><th class="pw1">T</th><th class="pw0">E</th></tr></thead><tbody>
     <tr><td class="pw3">duizendtallen</td><td class="pw2">honderdtallen</td><td class="pw1">tientallen</td><td class="pw0">eenheden</td></tr>
     <tr><td class="pw3">1000</td><td class="pw2">100</td><td class="pw1">10</td><td class="pw0">1</td></tr>
     <tr><td class="pw3">3</td><td class="pw2">4</td><td class="pw1">0</td><td class="pw0">7</td></tr></tbody></table>
     <p class="klein">Voorbeeld: <span class="pw"><span class="pw3">3</span>.<span class="pw2">4</span><span class="pw1">0</span><span class="pw0">7</span></span> = 3 duizendtallen, 4 honderdtallen, 0 tientallen en 7 eenheden.</p>`;
  else inhoud = `<div class="tabelwrap"><table><thead><tr><th>×</th>${[...Array(10)].map((_, j) => `<th>${j + 1}</th>`).join('')}</tr></thead><tbody>${[...Array(10)].map((_, i) => `<tr><th>${i + 1}</th>${[...Array(10)].map((_, j) => `<td>${(i + 1) * (j + 1)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  el.innerHTML = `<div class="kaart tafelkaart"><div class="mkop"><b>${rekenSteun() ? 'Hulpkaart' : 'Tafelkaart'}</b><button class="mdicht" onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div>${tabs}${inhoud}</div>`;
}
