// ===== Kop voor bezoekers van een vaksite: hetzelfde menu als op op-niveau.nl (gedeeld bestand, in elk vak gelijk) =====
// Nodig in shell.html: <nav class="opmenu" id="opmenu" aria-label="Hoofdmenu"></nav> in .topnav .rij1, na de logoknop.
// Roep opnMenuVul() aan bij elke render (bijvoorbeeld in ui.js naast het vullen van #menu).
const OPN_SITE = 'https://op-niveau.nl/';
function opnMenuHtml() {
  return '<a href="' + OPN_SITE + '#vakken">De vakken</a>'
    + '<a href="' + OPN_SITE + '#zo-werkt-het" onclick="return opnZoWerktHet()">Zo werkt het</a>'
    + '<a href="' + OPN_SITE + 'prijzen.html">Prijzen</a>'
    + '<a href="' + OPN_SITE + 'scholen.html">Voor scholen</a>';
}
// "Zo werkt het": naar het blok op de eigen voorpagina als dat er is, anders naar op-niveau.nl
function opnZoWerktHet() {
  if (typeof vpNaar === 'function') { vpNaar('zo-werkt-het'); if (document.getElementById('zo-werkt-het')) return false; }
  return true;
}
// alleen voor bezoekers: niet als een kind is ingelogd en niet op een schoolaccount
function opnMenuVul() {
  const om = document.getElementById('opmenu'); if (!om) return;
  const kind = typeof S !== 'undefined' && S && S.naam, school = typeof SCHOOL !== 'undefined' && SCHOOL;
  om.innerHTML = !kind && !school ? opnMenuHtml() : '';
}
