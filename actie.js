/* actie.js: alleen de tekstwissel van de nieuwjaarsactie, zonder de winkel-omleiding van winkel.js. Veilig voor vakpagina's en uitlegpagina's (ook in de winkel-app). Houd gelijk met het actiedeel van js/winkel.js. */
/* Nieuwjaarsactie (Sander 30-12): t/m 31 januari 2027 "30 dagen gratis" in plaats van "7 dagen gratis".
   Na 1 februari 2027 00:00 (NL) doet dit vanzelf niets meer. Alleen tekst in de pagina; de aanmelding zelf regelt de server. */
(function () {
  var TOT = Date.UTC(2027, 0, 31, 23, 0, 0); // 1 februari 00:00 NL
  if (Date.now() >= TOT) return;
  var REGELS = [
    [/\b7 dagen gratis\b/g, '30 dagen gratis'],
    [/\bDe eerste 7 dagen zijn gratis\b/g, 'De eerste 30 dagen zijn gratis'],
    [/\bEerste 7 dagen\b/g, 'Eerste 30 dagen'],
    [/\bbinnen die 7 dagen\b/g, 'binnen die 30 dagen']
  ];
  function pas(t) { for (var i = 0; i < REGELS.length; i++) t = t.replace(REGELS[i][0], REGELS[i][1]); return t; }
  function loop(n) {
    if (n.nodeType === 3) { if (/7 dagen/.test(n.nodeValue)) { var w = pas(n.nodeValue); if (w !== n.nodeValue) n.nodeValue = w; } return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.nodeName)) return;
    for (var c = n.firstChild; c; c = c.nextSibling) loop(c);
  }
  function start() {
    loop(document.body);
    if (window.MutationObserver) new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'characterData') loop(m.target); else for (var j = 0; j < m.addedNodes.length; j++) loop(m.addedNodes[j]); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
