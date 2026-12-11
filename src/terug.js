// ===== Terugknop van de browser en de telefoon =====
// Elk scherm krijgt een eigen plek in de geschiedenis van de browser. Zo werkt de gewone terugknop (laptop, telefoon,
// swipe) overal, en hoeft niemand op "← Terug" te drukken. Het adres blijft gewoon (alleen de inlogpagina heeft #inloggen).
let _terugBezig = false;
const TIJDELIJK = ['quiz', 'code'];                                     // hier ga je met "terug" niet opnieuw naartoe
const VOOR_INLOG = ['welkom', 'inloggen', 'pilotWelkom', 'gezinKoppel']; // na inloggen niet meer terug naar het inlogscherm
const schermUrl = naam => location.pathname + location.search + (naam === 'inloggen' ? '#inloggen' : '');
function geschiedenis(naam, p) {
  if (_terugBezig) return;
  const st = history.state, eigen = st && st.opniveau, url = schermUrl(naam);
  let data; try { data = JSON.parse(JSON.stringify(p || {})) } catch (e) { data = {} }
  const nieuw = { opniveau: 1, s: naam, p: data };
  try {
    if (!eigen || st.s === naam) history.replaceState(nieuw, '', url);   // eerste scherm, of hetzelfde scherm opnieuw getekend
    else history.pushState(nieuw, '', url);
  } catch (e) {}
}
window.addEventListener('popstate', e => {
  const st = e.state, ingelogd = !!(S && S.naam);
  if (!(st && st.opniveau) && location.hash && location.hash !== '#inloggen') return;   // de app zet zelf een #adres (bijv. #docent vlak voor herladen)
  // midden in een toets of instaptoets: eerst vragen; bij "nee" blijft de leerling waar hij was
  if (scherm === 'quiz' && typeof oefenActief !== 'undefined' && oefenActief && typeof SES !== 'undefined' && SES && (SES.soort === 'toets' || SES.soort === 'instap')) {
    if (!confirm(SES.soort === 'toets' ? 'Wil je stoppen met de toets? Je antwoorden tellen dan niet.' : 'Wil je stoppen met de instaptoets? Je kunt hem later opnieuw starten.')) {
      try { history.pushState({ opniveau: 1, s: 'quiz', p: {} }, '', schermUrl('quiz')) } catch (x) {}
      return;
    }
  }
  if (scherm === 'quiz') { try { bewaar() } catch (x) {} }
  let doel = st && st.opniveau ? st.s : (location.hash === '#inloggen' ? 'inloggen' : (ingelogd ? 'home' : 'welkom'));
  if (TIJDELIJK.includes(doel)) { history.back(); return }                 // een afgelopen oefenronde sla je over
  if (ingelogd && VOOR_INLOG.includes(doel)) doel = 'home';
  if (!ingelogd && !VOOR_INLOG.concat(['contact', 'installeren', 'docentLogin', 'pilotInfo', 'docent', 'docentLeerling', 'docentAnalyse', 'docentEffect', 'docentStem', 'werkbladen', 'codekaarten', 'iepInvoer', 'dev']).includes(doel)) doel = 'welkom';
  if (doel === 'home' && ingelogd && typeof KLASSEN !== 'undefined' && !S.niv) doel = 'instapIntro';
  _terugBezig = true;
  try { go(doel, (st && st.opniveau && st.s === doel && st.p) || {}) } finally { _terugBezig = false }
  try { const nu = history.state; if (!nu || !nu.opniveau || nu.s !== scherm) history.replaceState({ opniveau: 1, s: scherm, p: param || {} }, '', schermUrl(scherm)) } catch (x) {}
});
