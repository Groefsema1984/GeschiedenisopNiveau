// ===== Op Niveau-app (App Store en Google Play) · © 2026 Op Niveau =====
// De winkel-app zet "OpNiveauApp" in de user-agent. Dan: geen uitleg over het beginscherm, geen betaalknoppen (inStoreApp),
// een knop terug naar alle vakken, en na het koppelen terug naar op-niveau.nl (zo koppelt één link alle vakken achter elkaar).
// Ook vanaf het startscherm op op-niveau.nl/app in de browser (?schil=1): knop terug, voortgang mee terug, Slimme Start.
// Zelfde bestand in Rekenen, Taal, Topo en Typen. Wat per vak anders is, staat in OPN_VAK (src/opnvak.js).
const OPN_APP = /OpNiveauApp/.test((typeof navigator !== 'undefined' && navigator.userAgent) || '');
const OPN_START = 'https://op-niveau.nl/app/?winkel=1';
const OPN_SCHIL = OPN_APP || (() => { try {
  if (/[?&]schil=0/.test(location.search)) { ['opn-schil', 'opn-test', 'opn-terug', 'opn-slim-tot', 'opn-slim-start', 'opn-slim-deel', 'opn-slim-volgend', 'opn-slim-dag'].forEach(k => sessionStorage.removeItem(k)); return false; }   // ?schil=0: gewone site (bv. 'Meer over' na de instaptoets)
  if (/[?&]schil=1/.test(location.search)) sessionStorage.setItem('opn-schil', '1');
  return sessionStorage.getItem('opn-schil') === '1';
} catch (e) { return false; } })();
const OPN_TERUG = (() => { try {
  const t = new URLSearchParams(location.search).get('terug') || '';
  if (/^https:\/\/op-niveau\.nl\/[^\s<>"']*$/.test(t)) sessionStorage.setItem('opn-terug', t);
  return sessionStorage.getItem('opn-terug') || '';
} catch (e) { return ''; } })();
// ?koppelen=1: de app opent dit vak om een koppelcode in te typen (knop op het startscherm van de app)
let OPN_KOPPELEN = OPN_APP && (() => { try { return /[?&]koppelen=1/.test(location.search); } catch (e) { return false; } })();
// Slimme Start (?slim=15): meteen oefenen, een kwartier lang. Daarna terug naar alle vakken.
// Slimme Start voor alle vakken bestaat uit twee delen van 10 minuten: ?slim=10&deel=herhaal&volgend=Taal (eerst herhalen in dit vak),
// daarna via het startscherm ?slim=10&deel=nieuw in een ander vak (nieuwe stof).
(() => { try {
  const q = new URLSearchParams(location.search), m = /^\d+$/.exec(q.get('slim') || ''), s = (x => x && +x[0] >= 15 ? x : null)(/^[1-9]\d{1,4}$/.exec(q.get('slims') || ''));   /* slims onder 15 is ongeldig, niet ophogen (keuring 16 V2) */
  if (m || s) {   // slims: de resterende seconden van een blok dat eerder vandaag gestopt is (Sander 25-12)
    sessionStorage.setItem('opn-slim-tot', String(Date.now() + (s ? Math.min(q.get('deel') ? 600 : 900, +s[0]) * 1000 : Math.min(30, Math.max(5, +m[0])) * 60000))); sessionStorage.setItem('opn-slim-start', '1');
    const deel = q.get('deel'), volgend = q.get('volgend') || '';
    if (deel === 'herhaal' || deel === 'nieuw') sessionStorage.setItem('opn-slim-deel', deel); else sessionStorage.removeItem('opn-slim-deel');
    // werd dit blok vandaag al eens afgebroken (app helemaal afgesloten)? Dan verder met de bewaarde rest (Sander 25-12)
    // alleen via "Ga verder waar je was" (?slimverder=1); een nieuwe Slimme Start begint met de volle tijd (keuring 16 SR1)
    if (!s && (deel === 'herhaal' || deel === 'nieuw')) { const d = new Date(), vandaag = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      const o = JSON.parse(localStorage.getItem('opn-slimrest-vak') || 'null');
      if (q.get('slimverder') === '1' && o && o.d === vandaag && o.deel === deel) { sessionStorage.setItem('opn-slim-tot', String(Date.now() + (o.rest >= 15 ? Math.min(600, o.rest) * 1000 : 0)));
        if (o.rest < 15) sessionStorage.removeItem('opn-slim-start'); }   /* niets meer over: meteen de klaar-knop, geen nieuwe ronde (SR2b) */   /* minder dan 15 s over telt als klaar (SR2) */
      else localStorage.removeItem('opn-slimrest-vak'); }
    /* Slimme Start van één vak (15 min): app dicht of tabblad weg? Dan verder met de rest, op weg naar de ster (27-12).
       Gestopt via Stoppen of het menu: dan geeft het startscherm de rest mee als ?slims=. */
    if (!s && !deel) { const d = new Date(), vandaag = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      const o = JSON.parse(localStorage.getItem('opn-slimrest-vak') || 'null');
      if (o && o.d === vandaag && o.deel === 'vak' && o.rest >= 15) sessionStorage.setItem('opn-slim-tot', String(Date.now() + Math.min(900, o.rest) * 1000));
      else localStorage.removeItem('opn-slimrest-vak'); }
    if (deel === 'herhaal' && /^[A-Za-z &]{2,30}$/.test(volgend)) sessionStorage.setItem('opn-slim-volgend', volgend); else sessionStorage.removeItem('opn-slim-volgend');
    /* gelezen: weg uit het adres. De terugknop (Android, iOS vegen) in deel 2 start zo geen nieuw deel 1 (keuring 16 SR18) */
    sessionStorage.setItem('opn-slim-len', String(Math.max(0, (+sessionStorage.getItem('opn-slim-tot') || 0) - Date.now()))); sessionStorage.removeItem('opn-slim-gemeld');   /* lengte van dit blok, voor de meting */
    ['slim', 'slims', 'slimverder', 'deel', 'volgend'].forEach(k => q.delete(k)); const z = q.toString();
    history.replaceState(history.state, '', location.pathname + (z ? '?' + z : '') + location.hash);
  }
} catch (e) { } })();
// Slimme Start meten (Sander 28-12, privacy 19): per afgerond of gestopt blok één event { t: 'slim', vak, deel, min }.
// Geen tijdstip, volgorde of apparaat: de server bewaart alleen deze vier velden, en alleen bij thuisaccounts.
function opnSlimMeld() { try {
  const deel = opnSlimDeel(), tot = +sessionStorage.getItem('opn-slim-tot') || 0, len = +sessionStorage.getItem('opn-slim-len') || 0;
  if (!tot || !len || (deel !== 'herhaal' && deel !== 'nieuw') || sessionStorage.getItem('opn-slim-gemeld') === String(tot) || typeof event !== 'function' || typeof OPN_VAK === 'undefined') return;
  sessionStorage.setItem('opn-slim-gemeld', String(tot));
  event({ t: 'slim', vak: OPN_VAK.id, deel, min: Math.max(0, Math.min(15, Math.round((len - Math.max(0, tot - Date.now())) / 60000))) });
} catch (e) { } }
const opnSlimDeel = () => { try { return sessionStorage.getItem('opn-slim-deel') || ''; } catch (e) { return ''; } };
const opnSlimVolgend = () => { try { return sessionStorage.getItem('opn-slim-volgend') || ''; } catch (e) { return ''; } };
// Een oude Slimme Start (tabblad bleef bv. 's nachts open, tijd al meer dan een uur om) telt niet meer: dan verdwijnt
// het klokje en begint de Slimme Start vanaf het startscherm weer met de volle tijd. Zo kan een oud tabblad ook niet
// meteen "deel 1 klaar" zeggen. Een Slimme Start die over middernacht loopt, loopt gewoon door.
const OPN_SLIM_OUD = 3600000;
const opnSlimTot = () => { try {
  const tot = +sessionStorage.getItem('opn-slim-tot') || 0;
  if (tot && Date.now() - tot > OPN_SLIM_OUD) { ['opn-slim-tot', 'opn-slim-start', 'opn-slim-deel', 'opn-slim-volgend', 'opn-slim-dag'].forEach(k => sessionStorage.removeItem(k)); return 0; }
  return +sessionStorage.getItem('opn-slim-tot') || 0; } catch (e) { return 0; } };
// De resterende tijd van een blok ook op dit apparaat bewaren (Sander 25-12): wordt de app midden in een blok helemaal
// afgesloten, dan gaat dit vak bij de volgende Slimme Start van vandaag verder met die rest ('opn-slimrest-vak', alleen hier).
// 'nog 5 minuten', 'nog 1 minuut', onder een minuut 'nog even' (keuring 16 T1: 'min' kent groep 3 niet, en in Rekenen is het het minteken)
const opnMinuten = tot => { const ms = tot - Date.now(), r = Math.ceil(ms / 60000); return ms < 60000 ? 'even' : r === 1 ? '1 minuut' : r + ' minuten'; };
function opnSlimBewaar() { try {
  const tot = +sessionStorage.getItem('opn-slim-tot') || 0, deel = opnSlimDeel() || (tot ? 'vak' : ''); if (!deel) return;   /* 'vak' = Slimme Start van één vak (27-12) */
  const d = new Date(), rest = Math.round((tot - Date.now()) / 1000);
  if (tot) localStorage.setItem('opn-slimrest-vak', JSON.stringify({ d: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), deel, rest: rest >= 15 ? rest : 0 }));   /* 0 = klaar (SR2) */
  else localStorage.removeItem('opn-slimrest-vak'); } catch (e) { } }
if (typeof document !== 'undefined') { const opnWeerInBeeld = () => { if (document.hidden) { opnSlimBewaar(); return; } if (typeof opnSlimBalk === 'function' && document.body) opnSlimBalk(); };
  document.addEventListener('visibilitychange', opnWeerInBeeld); window.addEventListener('pageshow', opnWeerInBeeld); window.addEventListener('pagehide', opnSlimBewaar); }
// Gratis instaptoets (?test=1, vanaf het startscherm bij een vak dat nog niet open is): zonder account één keer per vak
// per apparaat de instaptoets (Typen: de proefles). Daarna gaat het vak dicht: uitslag en "vraag je ouder om te koppelen".
// Er gaat niets naar de server; de uitslag (alleen getallen) staat in localStorage 'opn-test-<vak>'. Zie OPN_VAK.test.
let OPN_TEST = OPN_SCHIL && (() => { try {
  if (/[?&]test=1/.test(location.search)) sessionStorage.setItem('opn-test', '1');
  return sessionStorage.getItem('opn-test') === '1';
} catch (e) { return false; } })();
const opnTestSleutel = () => 'opn-test-' + (typeof OPN_VAK !== 'undefined' ? OPN_VAK.id : '');
function opnTestUitslag() { try { return JSON.parse(localStorage.getItem(opnTestSleutel()) || 'null'); } catch (e) { return null; } }
// true: dit scherm is overgenomen door de instaptoets (beginnen of het dichte vak)
function opnTestStap(scherm) {
  const T = typeof OPN_VAK !== 'undefined' && OPN_VAK.test;
  if (!T || typeof document === 'undefined' || !document.body) return false;
  if (T.heeftAccount()) { if (OPN_TEST) { OPN_TEST = false; try { sessionStorage.removeItem('opn-test'); } catch (e) { } } return false; }
  if (scherm === 'gezinKoppel') return false;   // koppelen mag altijd: dan vervangt het account de test
  // gewone browser zonder startscherm: de voorpagina en inloggen blijven gewoon bereikbaar (bijvoorbeeld voor de ouder)
  if (!OPN_SCHIL && ['voorpagina', 'welkom', 'inloggen', 'installeren', 'kopen'].includes(scherm)) return false;
  if (!T.isTest()) {
    if (!OPN_TEST) return false;
    if (!opnTestUitslag()) { setTimeout(() => T.start(), 0); return true; }
    opnTestDicht(); return true;                  // de test is op dit apparaat al gedaan
  }
  if (T.klaar() && !opnTestUitslag()) {
    const u = T.uitslag(); u.t = Date.now();
    try { localStorage.setItem(opnTestSleutel(), JSON.stringify(u)); } catch (e) { }
    if (scherm === T.uitslagScherm) return false;   // eerst de gewone uitslag van de toets laten zien
  }
  if (opnTestUitslag()) { opnTestDicht(); return true; }
  if (!T.mag(scherm)) { setTimeout(() => T.start(), 0); return true; }
  return false;
}
// Regel voor ouders onder de uitslag van de instaptoets. Alleen in de browser: in de winkel-app geen oproep of link naar
// aanmelden (Apple 3.1.1(a), NL-winkel; Google Play betalingsbeleid). Nieuwjaarsactie t/m 31 januari 2027: 30 dagen gratis.
function opnOuderRegel() {
  if (OPN_APP) return '<p style="margin:0 0 6px;font-size:15px;color:#4A5578">Voor ouders: heeft u al een account? Maak dan in het ouderportaal een QR-code en scan die hier met <b>Ik heb een koppelcode</b>.</p>';
  const d = new Date(), actie = d >= new Date(2026, 11, 31) && d < new Date(2027, 1, 1);
  if (!actie) return '<p style="margin:0 0 6px;font-size:15px;color:#4A5578">Voor ouders: op <a href="https://op-niveau.nl/" style="color:#0C1D48;font-weight:700">op-niveau.nl</a> kunt u alle vakken 7 dagen gratis proberen.</p>';
  // het aanbod (met einddatum) is voor de ouder: dicht achter "Voor ouders", niet open op het scherm van het kind (kwaliteitscontrole 31, expert-verslaving)
  return '<details class="opn-ouder" style="margin:14px 0 6px;padding:10px 14px;border-radius:12px;background:#F4F6FA;border:1px solid rgba(12,29,72,.15);font-size:15px;text-align:left">' +
    '<summary style="cursor:pointer;font-weight:700;color:#0C1D48">Voor ouders</summary><div style="margin-top:8px">' +
    '<b>Nu 30 dagen gratis</b><br>Maak vóór 1 februari een account en probeer alle vakken 30 dagen gratis, zonder betaalgegevens. Daarna stopt het vanzelf. Na het aanmelden koppelt u dit apparaat met een QR-code.' +
    '<br><a href="https://op-niveau.nl/account.html?aanmelden=1&van=instaptoets" style="display:inline-block;margin-top:8px;color:#0C1D48;font-weight:700">Account maken →</a></div></details>';
}
function opnTestDicht() {
  const u = opnTestUitslag() || {}, naam = OPN_VAK.naam || '', wat = OPN_VAK.test.wat || 'instaptoets', el = document.getElementById('app') || document.body;
  const esc2 = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const delen = (u.delen || []).map(([d, n]) => '<li style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:6px 0;border-bottom:1px solid rgba(12,29,72,.1)"><span>' + esc2(d) + '</span><b>' + (typeof n === 'number' ? 'niveau ' + n : esc2(n || '–')) + '</b></li>').join('');
  // groep 3-4: korte zinnen (hooguit 8 woorden), geen niveaugetal, en de stem leest het voor (keuring 16, 22-12)
  const gr = (() => { try { const g = Number(globalThis.OPN_GROEP || 0); if (g) return g; const k = typeof S !== 'undefined' && S ? String(S.groep || S.klas || '') : ''; return /^(groep )?[3-8]$/i.test(k.trim()) ? Number(k.replace(/\D/g, '')) : 0; } catch (e) { return 0; } })();
  if (gr >= 3 && gr <= 4) {
    // net klaar (minder dan 10 minuten geleden): "Goed gedaan" en vanzelf voorlezen; later terug: "al gedaan" en wachten op de knop
    const vers = !!(u.t && Date.now() - u.t < 10 * 60 * 1000);
    const kop = vers ? 'Goed gedaan, je bent klaar!' : 'Deze toets heb je al gedaan.', zin = 'Wil je verder oefenen? Vraag thuis of op school om hulp.', slot = 'Deze toets doe je één keer.';
    el.innerHTML = '<div style="max-width:560px;margin:28px auto 90px;padding:0 16px"><div style="background:#fff;border:1px solid rgba(12,29,72,.12);border-radius:18px;padding:24px 20px;text-align:center;box-shadow:0 6px 24px rgba(12,29,72,.08);color:#0C1D48;font-size:20px">' +
      '<h2 id="opnTestKop" tabindex="-1" style="margin:6px 0 14px">' + kop + '</h2><p style="margin:0 0 6px">' + zin + '</p>' +
      opnOuderRegel() +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px"><button type="button" id="opnTestLees" style="font:700 16px system-ui,sans-serif;min-height:48px;border-radius:12px;border:' + (vers ? '2px solid #0C1D48;background:#fff' : '0;background:#F28C28') + ';color:#0C1D48;cursor:pointer"><span aria-hidden="true">🔊 </span>Lees voor</button>' +
      '<button type="button" id="opnTestKoppel" style="font:700 16px system-ui,sans-serif;min-height:48px;border-radius:12px;border:' + (vers ? '0;background:#F28C28' : '2px solid #0C1D48;background:#fff') + ';color:#0C1D48;cursor:pointer">Ik heb een koppelcode</button>' +
      '<a id="opnTestTerug" href="' + esc2(opnStartUrl()) + '" style="font:700 16px/48px system-ui,sans-serif;min-height:48px;border-radius:12px;border:2px solid #0C1D48;color:#0C1D48;text-decoration:none"><span aria-hidden="true">← </span>Alle vakken</a></div>' +
      '<p style="margin:14px 0 0;font-size:15px;color:#4A5578">' + slot + '</p></div></div>';
    // voorlezen met de eigen stem en het eigen tempo van het vak
    const lees = () => { const t = kop + ' ' + zin + ' ' + slot; try {
      if (typeof zegNu === 'function') zegNu(t);
      else if (typeof speelStukken === 'function') speelStukken([{ taal: 'nl', t }]);
      else if (typeof aoedeLees === 'function') aoedeLees([{ taal: 'nl', t }], typeof roosTempo === 'function' ? { aoedeTempo: roosTempo() } : {});
    } catch (e) { } };
    clearTimeout(globalThis.OPN_JONG_TIMER);
    const l = document.getElementById('opnTestLees'); if (l) l.onclick = () => { clearTimeout(globalThis.OPN_JONG_TIMER); lees(); };
    if (vers && !globalThis.OPN_JONG_GELEZEN) globalThis.OPN_JONG_TIMER = setTimeout(() => { globalThis.OPN_JONG_GELEZEN = true; lees(); }, 500);   // hooguit één keer per bezoek vanzelf
    const k = document.getElementById('opnTestKoppel'); if (k) k.onclick = () => { clearTimeout(globalThis.OPN_JONG_TIMER); if (typeof go === 'function') go('gezinKoppel'); };
    const a = document.getElementById('opnAlle'); if (a) a.hidden = true;
    window.scrollTo(0, 0); try { document.getElementById('opnTestKop').focus({ preventScroll: true }); } catch (e) { }
    return;
  }
  el.innerHTML = '<div style="max-width:560px;margin:28px auto 90px;padding:0 16px"><div style="background:#fff;border:1px solid rgba(12,29,72,.12);border-radius:18px;padding:24px 20px;text-align:center;box-shadow:0 6px 24px rgba(12,29,72,.08);color:#0C1D48">' +
    '<div style="font:700 12px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#C8651A">Gratis ' + wat + '</div>' +
    '<h2 style="margin:10px 0 14px">' + (u.t ? 'Je ' + wat + ' voor ' + esc2(naam) + ' is klaar!' : 'Je hebt de ' + wat + ' voor ' + esc2(naam) + ' al gedaan') + '</h2>' +
    (u.n ? '<div style="display:inline-grid;place-items:center;width:110px;height:110px;border-radius:50%;border:10px solid #F28C28;font:800 40px/1 system-ui,sans-serif">' + u.n + '</div><p style="margin:8px 0 0"><b>Jij zit op niveau ' + u.n + '</b> van de 12 niveaus.</p>' : '') +
    (delen ? '<ul style="list-style:none;padding:0;margin:16px auto;max-width:340px;text-align:left">' + delen + '</ul>' : '') +
    '<p style="margin:16px 0 6px">Wil je verder oefenen op jouw niveau? Vraag je ouder of verzorger om ' + esc2(naam) + ' te koppelen.</p>' +
    opnOuderRegel() +
    '<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px"><button type="button" id="opnTestKoppel" style="font:700 16px system-ui,sans-serif;min-height:48px;border-radius:12px;border:0;background:#F28C28;color:#0C1D48;cursor:pointer">Ik heb een koppelcode</button>' +
    '<a id="opnTestTerug" href="' + esc2(opnStartUrl()) + '" style="font:700 16px/48px system-ui,sans-serif;min-height:48px;border-radius:12px;border:2px solid #0C1D48;color:#0C1D48;text-decoration:none">← Alle vakken</a></div>' +
    '<p style="margin:14px 0 0;font-size:14px;color:#4A5578">De gratis ' + wat + ' kun je één keer per vak doen.</p></div></div>';
  const k = document.getElementById('opnTestKoppel'); if (k) k.onclick = () => { if (typeof go === 'function') go('gezinKoppel'); };
  const a = document.getElementById('opnAlle'); if (a) a.hidden = true;
  window.scrollTo(0, 0);
}
// Het adres van het startscherm, met de voortgang van dit vak erbij (alleen getallen: niveau, procent, per onderdeel).
function opnStartUrl() {
  let u = OPN_APP ? OPN_START : 'https://op-niveau.nl/app/';
  if (location.hostname === 'raw.githack.com') u = 'https://raw.githack.com/Groefsema1984/doorsturen-op-niveau/claude/project-thread-jfgxyj/app/index.html';   // alleen de testlink
  try {
    const v = typeof OPN_VAK !== 'undefined' && OPN_VAK.voortgang && OPN_VAK.voortgang();
    if (v && v.d) u += (u.indexOf('?') > -1 ? '&' : '?') + 'vg=' + [OPN_VAK.id, v.n || 0, Math.round(v.p || 0), v.d.map(x => Math.max(0, Math.min(100, Math.round(x || 0)))).join('.'), Math.max(0, Math.min(999, Math.round(v.h || 0))), Math.max(0, Math.min(99999, Math.round((typeof S !== 'undefined' && S && S.aantal) || 0)))].join('~');   /* 6e veld: aantal antwoorden, voor de verdeling in de Slimme Start */
  } catch (e) { }
  try {   // nog tijd over in een blok van de Slimme Start? Dan onthoudt het startscherm die rest voor vandaag (Sander 25-12)
    const tot = opnSlimTot(), deel = opnSlimDeel() || (tot ? 'vak' : '');
    /* slimvak: het startscherm geeft rest en ster alleen aan het vak dat ze stuurt (keuring 16 V1) */
    const sv = deel === 'vak' && typeof OPN_VAK !== 'undefined' && /^[a-z]{2,20}$/.test(OPN_VAK.id || '') ? 'slimvak=' + OPN_VAK.id : '';
    if (deel && tot - Date.now() >= 15000) u += (u.indexOf('?') > -1 ? '&' : '?') + 'slimrest=' + Math.round((tot - Date.now()) / 1000) + '&slimdeel=' + deel + (sv ? '&' + sv : '');
    else if (sv) u += (u.indexOf('?') > -1 ? '&' : '?') + sv;
  } catch (e) { }
  return u;
}
// na het koppelen (of als dit apparaat al gekoppeld was): terug naar de koppelpagina op op-niveau.nl voor het volgende vak
function opnNaKoppelen() { if (!OPN_TERUG) return false; try { sessionStorage.removeItem('opn-terug'); } catch (e) { } location.href = OPN_TERUG; return true; }
// knop "Alle vakken" (in de winkel-app en vanaf het startscherm, alleen op het beginscherm van het vak).
// reclame: dit scherm is de voorpagina of het koopscherm van het vak (standaard: schermnaam 'voorpagina' of 'kopen').
function opnKnop(scherm, reclame) {
  if (OPN_KOPPELEN && OPN_SCHIL && typeof document !== 'undefined' && document.body && scherm !== 'gezinKoppel') {   // eerst koppelen, ook na de proefles (Typen PR 113, tegencontrole 31)
    OPN_KOPPELEN = false;
    const al = typeof S !== 'undefined' && S && S.gezin;
    if (al && opnNaKoppelen()) return;   // al gekoppeld: meteen terug
    if (!al && typeof go === 'function') { setTimeout(() => go('gezinKoppel'), 0); return; }
  }
  if (opnTestStap(scherm)) return;
  if (!OPN_SCHIL || typeof document === 'undefined' || !document.body) return;
  if (OPN_SCHIL) {
    // de voorpagina en het koopscherm van een vak (met prijzen en aanmelden) horen niet in de winkel-app: terug naar alle vakken
    if (reclame === undefined ? (scherm === 'voorpagina' || scherm === 'kopen') : reclame) { location.replace(opnStartUrl()); return; }
    // winkelregels: geen links naar prijzen, het ouderportaal of aanmelden, ook niet in het menu of de voettekst
    document.querySelectorAll('a[href]').forEach(l => { if (/prijzen|account\.html|aanmelden|kopen/.test(l.getAttribute('href') || '')) l.style.display = 'none'; });
  }
  // Slimme Start: zodra het kind op het beginscherm van het vak is (ingelogd), meteen beginnen (herhalen of slim oefenen)
  try {
    if (scherm === 'home' && sessionStorage.getItem('opn-slim-start') && typeof OPN_VAK !== 'undefined' && OPN_VAK.slim) {
      sessionStorage.removeItem('opn-slim-start');
      const herhaal = opnSlimDeel() === 'herhaal' && OPN_VAK.herhaal;
      setTimeout(() => herhaal ? OPN_VAK.herhaal() : OPN_VAK.slim(), 0);
    }
  } catch (e) { }
  let a = document.getElementById('opnAlle');
  if (!a) {
    a = document.createElement('a'); a.id = 'opnAlle'; a.textContent = '← Alle vakken';
    a.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:60;background:#0C1D48;color:#fff;font:700 15px/1 system-ui,sans-serif;padding:12px 16px;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    a.onclick = () => { a.href = opnStartUrl(); };
    document.body.appendChild(a);
  }
  a.href = opnStartUrl();
  a.hidden = !['home', 'welkom', 'voorpagina', 'instapIntro'].includes(scherm);
  opnSchermNu = scherm;
  opnSlimBalk();
  // Slimme Start: ronde klaar, maar het blok van 10 minuten loopt nog: verder in dit vak (zie opnSlimNaRonde)
  if (scherm === 'uitslag' && typeof SES !== 'undefined' && SES && SES.soort === 'oefen' && !SES.klaarVoorNu) opnSlimNaRonde(document.querySelector('#app .kaart'), SES);
}
// Klokje bovenaan (strook onder de kop) tijdens Slimme Start: hoeveel minuten nog, daarna terug naar alle vakken (of door naar deel 2).
// Na de tijd is het klokje alleen klikbaar buiten een vraag (keuring 16 SR20); in een vraag maakt het kind die eerst af.
let opnSchermNu = '';
const OPN_SLIM_BEZIG = ['quiz', 'oefentoets', 'examen', 'exTaalQ', 'lokaalQuiz', 'begrippenspel', 'spel', 'les', 'instap', 'typen', 'oefen',
  'herhaal', 'foutloos', 'haas', 'luister', 'paren', 'regen', 'schrijf', 'snel', 'niveautoets', 'opfris', 'echt', 'eigen', 'accent'];   /* alleen op een scherm met een vraag of een opdracht moet het kind eerst afmaken (keuring 16 SR28) */
// Komt de volgende vraag in beeld terwijl het klokje boven uit beeld is gescrold, dan terug naar boven (Topo, keuring 25-12).
function opnSlimInBeeld() {
  const b = document.getElementById('opnSlim');
  if (b && !b.hidden && b.getBoundingClientRect().top < 0) window.scrollTo(0, 0);   /* ook half uit beeld telt (keuring 16) */
}
function opnSlimBalk() {
  opnSlimBewaar();   /* elke 20 seconden (en bij terugkomen) de rest bewaren */
  const tot = opnSlimTot(); let b = document.getElementById('opnSlim');
  if (!tot) { if (b) b.hidden = true; const a = document.getElementById('opnAlle'); if (a) a.style.bottom = 'calc(12px + env(safe-area-inset-bottom))'; return; }
  const deel = opnSlimDeel(), volgend = opnSlimVolgend();
  const klaarUrl = () => { const u = opnStartUrl(); return u + (u.indexOf('?') > -1 ? '&' : '?') + (volgend ? 'verder=1' : 'slimklaar=1'); /* slimklaar: vinkje van vandaag op het startscherm */ };
  if (!b) {
    b = document.createElement('a'); b.id = 'opnSlim'; b.setAttribute('role', 'status');   /* -webkit-touch-callout:none in de stijl hieronder: iPad opent dan geen voorvertoning bij lang indrukken (melding Sander 25-12) */
    b.style.cssText = 'display:block;position:relative;z-index:9;box-sizing:border-box;width:100%;background:#F28C28;color:#0C1D48;font:700 15px/1.25 system-ui,sans-serif;padding:9px 16px;text-align:center;text-decoration:none;-webkit-touch-callout:none';
    /* niet meer zwevend: zwevend viel de klok over de naamknop (iPad) en over antwoorden (iPhone, meldingen 25-12) */
    b.onclick = e => { if (Date.now() < opnSlimTot()) { e.preventDefault(); return; } b.href = klaarUrl(); try { ['opn-slim-tot', 'opn-slim-deel', 'opn-slim-volgend'].forEach(k => sessionStorage.removeItem(k)); localStorage.removeItem('opn-slimrest-vak'); } catch (x) { } };
    /* Een strook in de pagina, direct onder de kop: zo dekt het klokje nooit een antwoord af (melding 25-12, iPhone: knop lag over antwoord C) */
    const kop = document.querySelector('body>header,body>.topnav,body>.app-kop');
    if (kop && kop.parentNode === document.body) kop.after(b); else document.body.insertBefore(b, document.body.firstChild);
    setInterval(opnSlimBalk, 20000);
  }
  b.hidden = false;
  const rest = Math.ceil((tot - Date.now()) / 60000);
  const wat = deel === 'herhaal' ? 'Deel 1 · herhalen' : deel === 'nieuw' ? 'Deel 2 · nieuwe stof' : 'Slimme Start';
  if (rest > 0) { b.textContent = '⏱ ' + (deel ? wat + ' · nog ' + opnMinuten(tot) : 'Nog ' + opnMinuten(tot) + ' voor een ster'); b.removeAttribute('href'); b.style.pointerEvents = 'none'; b.style.opacity = '.92'; }
  else {
    opnSlimMeld();   /* tijd om: blok telt */
    const vrij = !OPN_SLIM_BEZIG.includes(opnSchermNu);
    b.textContent = !vrij ? '⏱ Tijd is om · maak dit af' : volgend ? '✓ Klaar! Naar deel 2 →' : '✓ Klaar! Terug naar alle vakken →';   /* kort: 1-2 regels (SR20) */
    if (vrij) { b.href = klaarUrl(); b.style.pointerEvents = 'auto'; b.style.opacity = '1'; } else { b.removeAttribute('href'); b.style.pointerEvents = 'none'; b.style.opacity = '.92'; }
    b.style.fontSize = '17px'; b.style.padding = '12px 16px';
  }
  /* 'Alle vakken' blijft linksonder; het klokje staat nu bovenaan in de pagina en dekt niets af */
  try { const a = document.getElementById('opnAlle'); if (a) a.style.bottom = 'calc(12px + env(safe-area-inset-bottom))'; } catch (e) { }
}

// Slimme Start-blok van 10 minuten (Sander 25-12): is een ronde klaar en loopt de tijd nog, dan gaat het kind in hetzelfde
// vak verder (OPN_VAK.verder: na het herhalen nieuwe stof, bij voorkeur in hetzelfde onderdeel). Er komt dus geen herhaling
// van steeds dezelfde twee of drie vragen. Is de tijd om, dan wijst één grote knop naar deel 2 of terug naar alle vakken.
// el: de kaart met de uitslag van de ronde; vorig: de ronde die net klaar is (alleen om het onderdeel te kiezen).
// Tijd om tijdens een ronde die binnen de Slimme Start begon: de ronde stopt na de vraag van nu (keuring 16 SB2).
// Een ronde die pas na de tijd begint (bijvoorbeeld Nog een ronde) loopt gewoon door.
function opnSlimVoorbij(ses) {
  const t = opnSlimTot(); if (!t || !ses) return false;
  if (ses.slimTot == null) ses.slimTot = Date.now() < t ? t : 0;
  return !!ses.slimTot && Date.now() >= ses.slimTot;
}
function opnSlimNaRonde(el, vorig) {
  try {
    const tot = opnSlimTot(); if (!tot || !el || typeof OPN_VAK === 'undefined' || typeof document === 'undefined') return false;
    const volgend = opnSlimVolgend(), deel = opnSlimDeel(), rest = Math.ceil((tot - Date.now()) / 60000);
    const knop = document.createElement('div'); knop.id = 'opnSlimVerder';
    knop.style.cssText = 'margin:0 0 16px;padding:14px 16px;border-radius:14px;background:#FFF3E6;border:2px solid #F28C28;color:#0C1D48;text-align:center';
    const b = document.createElement(rest > 0 ? 'button' : 'a'); b.type = 'button';
    b.style.cssText = 'display:block;width:100%;font:700 18px/1.2 system-ui,sans-serif;min-height:52px;border-radius:12px;border:0;background:#F28C28;color:#0C1D48;cursor:pointer;text-decoration:none;padding:14px 12px;margin-top:8px';
    b.style.webkitTouchCallout = 'none'; b.setAttribute('draggable', 'false');
    const p = document.createElement('p'); p.style.cssText = 'margin:0;font:600 16px/1.35 system-ui,sans-serif';
    if (rest > 0 && typeof OPN_VAK.verder === 'function') {
      const herh = vorig && vorig.ctx && (vorig.ctx.modus === 'herhaal' || vorig.ctx.modus === 'fouten');
      const nog = 'Nog ' + opnMinuten(tot);   /* minuten voluit, onder een minuut 'Nog even' (keuring 16 SB2b, T1, T3) */
      p.textContent = herh ? 'Goed herhaald! Nu krijg je nieuwe vragen. ' + nog + '.' : 'Goed bezig! ' + nog + ' oefenen.';
      /* Slimme Start van één vak: de knop noemt de minuten tot de ster (27-12) */
      if (!deel) { p.textContent = herh ? 'Goed herhaald! Nu krijg je nieuwe vragen.' : 'Goed bezig!'; b.textContent = 'Speel nog ' + opnMinuten(tot) + ' voor een ster →'; }
      else b.textContent = 'Verder oefenen →';
      b.onclick = () => { if (Date.now() >= opnSlimTot()) { knop.remove(); opnSlimNaRonde(el, vorig); return; }   /* tijd intussen om: geen nieuwe ronde meer */
        try { OPN_VAK.verder(vorig); } catch (e) { } };
    } else if (rest <= 0) {
      opnSlimMeld();
      p.textContent = volgend ? 'Deel 1 is klaar!' : 'Je Slimme Start is klaar!';
      b.textContent = volgend ? 'Door naar deel 2: ' + volgend + ' →' : 'Terug naar alle vakken →';
      const u = opnStartUrl(); b.href = u + (u.indexOf('?') > -1 ? '&' : '?') + (volgend ? 'verder=1' : 'slimklaar=1');
      b.onclick = () => { try { ['opn-slim-tot', 'opn-slim-deel', 'opn-slim-volgend'].forEach(k => sessionStorage.removeItem(k)); localStorage.removeItem('opn-slimrest-vak'); } catch (e) { } };
      const vanzelf = document.createElement('small'); vanzelf.style.cssText = 'display:block;margin-top:8px;font:500 14px/1.3 system-ui,sans-serif';
      /* vanzelf verder pas na 20 s rust: tikken, scrollen of een toets zet de teller terug, en een open feestvenster (nieuwe ster) of
         een tabblad op de achtergrond houdt hem stil (keuring 16 SR21). De tekst telt zichtbaar af. */
      let n = 20; const zet = () => { vanzelf.textContent = 'Over ' + n + (n === 1 ? ' seconde' : ' seconden') + ' ga je vanzelf verder.'; }; zet(); setTimeout(() => knop.appendChild(vanzelf), 0);
      const rust = () => { n = 20; zet(); }, ev = ['scroll', 'touchstart', 'pointerdown', 'keydown', 'wheel'];
      ev.forEach(x => addEventListener(x, rust, { passive: true }));
      const tik = setInterval(() => { if (!document.body.contains(b)) { clearInterval(tik); ev.forEach(x => removeEventListener(x, rust)); return; }
        if (document.hidden || document.querySelector('.feest')) return; n--; zet();
        if (n <= 0) { clearInterval(tik); ev.forEach(x => removeEventListener(x, rust)); b.onclick(); location.href = b.href; } }, 1000);
    } else return false;
    knop.appendChild(p); knop.appendChild(b);
    if (rest > 0) {   // stoppen mag altijd; het startscherm onthoudt de resterende tijd voor vandaag (Sander 25-12)
      const st = document.createElement('button'); st.type = 'button'; st.textContent = 'Stoppen';
      st.style.cssText = 'display:block;margin:10px auto 0;background:none;border:0;color:#0C1D48;font:600 15px/1.2 system-ui,sans-serif;text-decoration:underline;cursor:pointer;min-height:44px;min-width:120px;padding:8px 16px;border-radius:10px';
      st.onfocus = () => { st.style.outline = '3px solid #0C1D48'; st.style.outlineOffset = '2px'; }; st.onblur = () => { st.style.outline = ''; };
      st.onclick = () => { const u = opnStartUrl(), bijna = opnSlimTot() - Date.now() < 15000;   /* minder dan 15 s over: telt als klaar (keuring 16 SR2) */
        opnSlimMeld();   /* gestopt: de minuten tot nu tellen */
        try { ['opn-slim-tot', 'opn-slim-deel', 'opn-slim-volgend', 'opn-slim-start'].forEach(k => sessionStorage.removeItem(k)); localStorage.removeItem('opn-slimrest-vak'); } catch (e) { }
        location.href = bijna ? u + (u.indexOf('?') > -1 ? '&' : '?') + (volgend ? 'verder=1' : 'slimklaar=1') : u; };
      knop.appendChild(st);
    }
    el.insertBefore(knop, el.firstChild);
    // tijdens het blok geen andere wegen uit de uitslag: de andere knoppen onderaan verdwijnen (stoppen mag; de rest blijft bewaard)
    el.querySelectorAll('.voet button, .voet a, .rij button, .rij a').forEach(x => { if (!knop.contains(x)) x.style.display = 'none'; });
    try { b.focus({ preventScroll: true }); } catch (e) { }
    return true;
  } catch (e) { return false; }
}

// Groep uit de app: op-niveau.nl/app geeft ?groep= mee, alleen een getal 3-14 (3-8 = groep 3-8, 9-14 = klas 1-6).
// Het vak kiest daarmee zelf de groep voor als die nog niet bekend is. Er wordt niets anders bewaard dan dit getal, alleen in deze sessie.
globalThis.OPN_GROEP = (() => { try {
  const q = new URLSearchParams(location.search).get('groep'), n = +(q || sessionStorage.getItem('opn-groep') || 0);
  if (n >= 3 && n <= 14) { if (q) sessionStorage.setItem('opn-groep', String(n)); return n; }
} catch (e) { } return 0; })();

// In de app (winkel-app of het startscherm van op-niveau.nl/app) leidt niets naar buiten: geen andere sites, geen prijzen,
// aanmelden, sociale media of winkels. Alleen links binnen dit scherm, bestanden die de app zelf maakt (blob:/data:)
// en de knop terug naar alle vakken mogen. Ook wat later op het scherm komt, wordt meteen nagekeken.
(function opnLinkWacht() {
  if (typeof OPN_SCHIL === 'undefined' || !OPN_SCHIL || typeof document === 'undefined') return;
  const magLink = h => {
    if (!h || /^(#|javascript:|blob:|data:)/i.test(h)) return true;
    let u; try { u = new URL(h, location.href); } catch (e) { return false; }
    if (u.origin === location.origin && u.pathname === location.pathname) return true;
    try { const s = new URL(opnStartUrl(), location.href); return u.origin === s.origin && u.pathname === s.pathname; } catch (e) { return false; }
  };
  const ruim = () => document.querySelectorAll('a[href]').forEach(a => {
    if (a.id !== 'opnAlle' && a.style.display !== 'none' && !magLink(a.getAttribute('href'))) a.style.display = 'none';
  });
  const begin = () => {
    const st = document.createElement('style'); st.textContent = '.voettekst{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
    ruim(); if (document.body) new MutationObserver(ruim).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin); else begin();
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a && a.id !== 'opnAlle' && !magLink(a.getAttribute('href'))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  const open = window.open; window.open = function (u) { return magLink(String(u || '')) ? open.apply(window, arguments) : null; };
})();

/* iPhone/iPad-app: de statusbalk (klok, batterij) krijgt de achtergrond van de pagina, zodat tekst die omhoog schuift
   er niet onderdoor loopt (Sander 25-12, titel "Instaptoets" onder de klok). In een gewone browser is de hoogte 0. */
function opnStatusBalk(){ try { if (document.getElementById('opnStatusBalk') || !document.body) return;
  const kl = x => x && x !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(x) ? x : '';
  const d = document.createElement('div'); d.id = 'opnStatusBalk'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top);z-index:9997;pointer-events:none;background:' + (kl(getComputedStyle(document.body).backgroundColor) || kl(getComputedStyle(document.documentElement).backgroundColor) || '#fff');
  document.body.appendChild(d) } catch (e) { } }
if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', opnStatusBalk); else opnStatusBalk() }
