// ===== Op Niveau-app: dit vak op het startscherm · © 2026 Op Niveau =====
// Voortgang die mee teruggaat naar het startscherm (alleen getallen) en hoe Slimme Start begint. Zie opnapp.js.
// n = niveau (1 t/m 12), p = hoe ver op weg in dat niveau (gemiddelde van de domeinen), d = procent per domein.
const OPN_VAK = {
  id: 'geschiedenis', naam: 'Geschiedenis',
  voortgang() {
    if (typeof S === 'undefined' || !S || !S.niv) return null;
    const d = DOMEINEN.map(x => domB(S.niv, x.id));
    return { n: S.niv, p: d.reduce((a, b) => a + b, 0) / d.length, d, h: this.teHerhalen() };
  },
  // h = hoeveel er klaarstaat om te herhalen: herhalingen die op tijd terug moeten komen + fouten uit de foutenbank
  teHerhalen() { return onderhoudDue(dagEinde()).length + fbDue(dagEinde()).length; },
  slim() { if (S && S.niv) startOefen({ modus: 'slim' }); },
  // Slimme Start deel 1 (herhalen): eerst wat op tijd terug moet komen, dan de foutenbank; is er niets, dan gewoon slim oefenen
  herhaal() { if (!S || !S.niv) return; startOefen({ modus: onderhoudDue(dagEinde()).length ? 'herhaal' : fbDue(dagEinde()).length ? 'fouten' : 'slim' }); },
  // Slimme Start: de ronde is klaar, maar het blok van 10 minuten loopt nog (opnapp.js opnSlimNaRonde). Na het herhalen
  // nieuwe stof in het onderdeel dat het meest terugkwam (de motor kiest net boven wat je al kunt); daarna gewoon slim oefenen.
  verder(vorig) {
    if (!S || !S.niv) return;
    const c = vorig && vorig.ctx, tel = {};
    if (c && (c.modus === 'herhaal' || c.modus === 'fouten')) for (const k of vorig.recent || []) { const d = LD[k] && LD[k].dom; if (d) tel[d] = (tel[d] || 0) + 1; }
    const dom = Object.keys(tel).sort((a, b) => tel[b] - tel[a])[0];
    // Zelf een lager niveau gekozen (melding Economie 28-12): de Slimme Start gaat verder op dat niveau, niet terug naar het eigen niveau
    // (niet bij een opdracht van de docent; een los leerdoel gaat daarna verder met slim oefenen op dat niveau)
    if (c && c.niv && c.niv < S.niv && !c.opdracht && !['herhaal', 'fouten'].includes(c.modus)) return startOefen(c.modus === 'ld' || vorig.alGehad || c.les ? { modus: 'slim', niv: c.niv } : c, vorig && vorig.vormen);
    startOefen(dom && DOM[dom] ? { modus: 'domein', dom } : { modus: 'slim' }, vorig && vorig.vormen);
  },
  // Gratis instaptoets in de app (zie opnapp.js): een anonieme toestand op dit apparaat ('Gast', demo: er gaat niets naar
  // de server), groep of klas kiezen, de instaptoets, daarna dicht. Uitslag: niveau en per domein het niveau van de plaatsing.
  test: {
    uitslagScherm: 'uitslag',
    heeftAccount() { return !!(S && !S.opnTest && (S.gezin || S.pilot || S.code || (S.id && S.naam))); },
    isTest() { return !!(S && S.opnTest); },
    start() { S = nieuweStaat(); Object.assign(S, { id: 'TEST-' + Math.random().toString(36).slice(2, 6).toUpperCase(), naam: 'Gast', demo: true, opnTest: true }); bewaar(false); go('klasKiezen'); },
    klaar() { return !!(S && S.opnTest && S.niv); },
    mag(scherm) { return ['klasKiezen', 'instapIntro', 'quiz', 'uitslag'].includes(scherm) || (scherm === 'home' && !S.niv && !!S.klas); },
    uitslag() { const pr = (S.plaatsing && S.plaatsing.profiel) || {}; return { n: S.niv, delen: DOMEINEN.map(d => [d.naam, pr[d.id] || S.niv]) }; }
  }
};

// Leerlingdossier: dezelfde getallen gaan bij het opslaan mee naar de server (alleen getallen, geen naam), zodat het
// startscherm, het ouderportaal en de leerkracht alle vakken samen kunnen laten zien. od = aantal oefendagen (5 min of meer).
// n staat op de gezamenlijke schaal van alle vakken (groep 3 = 1 ... groep 8 = 6, klas 1 = 7, klas 2 = 8, klas 3 = 9).
// Geschiedenis begint in groep 5, dus niveau 1 en 2 (groep 5) worden 3, enzovoort. x.niv = het eigen niveau van deze app.
function opnSchaal(niv) {
  const r = ((NIVEAUS.find(x => x.n === niv) || {}).ref) || '';
  const g = /Groep (\d)/.exec(r); if (g) return Math.max(1, +g[1] - 2);
  const k = /Klas (\d)/.exec(r); return k ? 6 + (+k[1]) : 0;
}
function opnDossierVak() {
  try {
    const v = OPN_VAK.voortgang(); if (!v || !v.n) return null;
    const n = opnSchaal(v.n); if (!n) return null;
    const dag = (typeof S !== 'undefined' && S && S.dag) || {};
    return { n, p: Math.round(v.p || 0), d: (v.d || []).map(x => Math.round(x || 0)), h: Math.min(999, v.h || 0), od: Math.min(999, Object.values(dag).filter(s => s >= 300).length), x: { niv: v.n } };
  } catch (e) { return null; }
}
