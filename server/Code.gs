// Geschiedenis op Niveau © 2026 Op Niveau. Alle rechten voorbehouden. Zie LICENSE.
/**
 * Geschiedenis op Niveau – server (Google Apps Script)
 * Zelfde opzet als de economie-apps: leerling maakt een account met naam + klas,
 * krijgt een leerling-ID + herstelcode (6 cijfers), de docent kijkt mee met een docentcode.
 *
 * Tabbladen die dit script maakt en vult:
 *   Leerlingen  – één rij per leerling (ID, naam, klas, herstelcode, huidig niveau, samenvatting)
 *   Voortgang   – één rij per leerling × niveau × domein, wordt bijgewerkt (beheersing, status)
 *   Foutenlog   – één rij per fout antwoord (wordt toegevoegd, nooit overschreven)
 *   Toetsen     – één rij per gemaakte niveautoets
 *   Data        – volledige app-staat per leerling (JSON, in 4 delen) voor herstel op een andere iPad
 *   Logboek     – nieuw account, herstel, docentacties
 *
 * Installatie (5 minuten):
 *   1. Maak een nieuwe Google Sheet, bijv. "Geschiedenis op Niveau – resultaten".
 *   2. Extensies > Apps Script. Plak dit hele bestand in Code.gs en sla op.
 *   3. Stel je docentcode in: Projectinstellingen (tandwiel) > Scripteigenschappen > Eigenschap toevoegen:
 *      DOCENT_CODE = <jouw code>. Daar blijft hij staan als je later een nieuwe versie van dit bestand plakt.
 *      (Vul je hem hieronder in CFG.DOCENT_CODE in, dan zet "setup" hem ook in de scripteigenschappen.)
 *      Optioneel: MASTER_CODE = jouw persoonlijke master-ontwikkelaarscode (opent het docentscherm in al je apps).
 *   4. Kies bovenaan de functie "setup" en klik Uitvoeren (geef toestemming).
 *   5. Implementeren > Nieuwe implementatie > Type: Web-app.
 *      Uitvoeren als: Ikzelf. Toegang: Iedereen. Kopieer de URL (eindigt op /exec).
 *   6. Zet die URL in de app (src/core.js: DATA_ENDPOINT_URL) of bouw met ENDPOINT=<url> python3 src/build.py
 *   Na een wijziging in dit script: Implementeren > Implementaties beheren > bewerken > Nieuwe versie.
 *   Controleren: kies de functie "belastingTest" en klik Uitvoeren. Het logboek (Uitvoeringslog) zegt hoeveel
 *   leerlingen tegelijk de server aankan. Ruim daarna op met "ruimTestOp".
 */
// Versie van dit script. De app kijkt hiernaar en meldt het in het docentenscherm als dit bestand verouderd is.
const SERVER_VERSIE = 6;   // 6 = 30-11-2026: contactformulier (tabblad Contact); 5 = 30-11-2026: beveiligingstest (rem op codes, voorlezen alleen voor leerlingen, schone invoer)
                           // 4 = 30-11-2026: nieuwe accounts alleen met een inschrijfcode (scripteigenschap INSCHRIJFCODE)
const CFG = {
  DOCENT_CODE: 'VERANDER-MIJ',          // liever in Scripteigenschappen (DOCENT_CODE), zie de installatie hierboven
  // gelijk aan KLASSEN in de app: groep 3 t/m 8, daarna klas 1 t/m 4 vmbo, 1 t/m 5 havo, 1 t/m 6 vwo
  KLASSEN: ['groep 3', 'groep 4', 'groep 5', 'groep 6', 'groep 7', 'groep 8',
    'klas 1 vmbo', 'klas 2 vmbo', 'klas 3 vmbo', 'klas 4 vmbo', 'klas 1 havo', 'klas 2 havo', 'klas 3 havo', 'klas 4 havo', 'klas 5 havo',
    'klas 1 vwo', 'klas 2 vwo', 'klas 3 vwo', 'klas 4 vwo', 'klas 5 vwo', 'klas 6 vwo'],
  // Het echte startniveau bepaalt de instaptoets in de app. Dit is alleen het startpunt van die toets.
  MAX_MISLUKT: 10,                      // na zoveel foute herstelpogingen wordt herstellen geblokkeerd
  // Automatische kwaliteitscontrole van opgavesjablonen (leerdoel + vraagvorm)
  ITEM_MIN: 30,                         // pas vanaf zoveel pogingen oordeelt het systeem
  ITEM_P_MIN: 0.15,                     // minder dan 15% goed: bijna iedereen fout → blokkeren
  ITEM_SKIP_MAX: 0.25,                  // meer dan 25% overgeslagen/vastgelopen → blokkeren
  ITEM_TIJD_MAX: 300,                   // gemiddeld langer dan 5 minuten → blokkeren
  ITEM_STERK_MIN: 0.30,                 // sterke leerlingen minder dan 30% goed → blokkeren
  // false = niet automatisch blokkeren, alleen markeren als 'Verdacht' zodat een docent of vakgenoot beslist.
  // Met de kleine aantallen van een pilot (en 'sterk' gemeten met de app zelf) is automatisch blokkeren te riskant.
  ITEM_AUTOBLOK: false,
  SIGNAAL_DAGEN: 14                     // signalen (vastgelopen, snel klikken) zo lang tonen in het docentenscherm
};

const DOMEINEN = { T: 'Tijd', P: 'Tijdvakken', C: 'Canon', B: 'Begrippen', R: 'Bronnen', V: 'Verbanden' };
const DOMEIN_IDS = ['T', 'P', 'C', 'B', 'R', 'V'];
const NIVEAUS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];   // Niveau 1 (groep 3) t/m 12 (vwo-eindniveau)
const VER = 2;
// startniveau van de instaptoets per groep/klas (zelfde regel als in de app)
function startNiveau_(klas) {
  const g = String(klas).match(/^groep (\d)/); if (g) return Number(g[1]) - 2;
  const m = String(klas).match(/^klas (\d) (\w+)/); if (!m) return 5;
  const t = { vmbo: [4, 8], havo: [5, 11], vwo: [6, 12] }[m[2]] || [6, 12];
  return Math.min(t[1], t[0] + Number(m[1]));
}
// oude namen (8 niveaus) → nieuwe namen
const KLAS_OUD = { '1e klas': 'klas 1 vwo', '2e klas': 'klas 2 vwo', '3e klas': 'klas 3 vwo', '4e klas': 'klas 4 vwo', '5e klas': 'klas 5 vwo', '6e klas': 'klas 6 vwo', 'Thuis': 'groep 6' };
// staat van 8 naar 12 niveaus: Niveau n wordt n + 4 (zelfde regel als migreer() in de app)
function migreer_(st) {
  if (!st || (st.ver || 1) >= VER) return st;
  const p = function (x) { return typeof x === 'number' && x > 0 ? x + 4 : x; };
  st.niv = p(st.niv); st.max = p(st.max); st.recNiv = p(st.recNiv);
  if (st.plaatsing && st.plaatsing.niv) st.plaatsing.niv = p(st.plaatsing.niv);
  const dom = {}; Object.keys(st.dom || {}).forEach(function (k) { const a = k.split('.'); dom[(Number(a[0]) + 4) + '.' + a[1]] = st.dom[k]; }); st.dom = dom;
  const dip = {}; Object.keys(st.diplomas || {}).forEach(function (k) { dip[String(Number(k) + 4)] = st.diplomas[k]; }); st.diplomas = dip;
  Object.keys(st.fb || {}).forEach(function (k) { const f = st.fb[k]; if (f && f.niv) f.niv = p(f.niv); });
  (st.toetsen || []).forEach(function (t) { if (t && t.niveau) t.niveau = p(t.niveau); if (t && t.niv) t.niv = p(t.niv); });
  if (KLAS_OUD[st.klas]) st.klas = KLAS_OUD[st.klas];
  st.ver = VER; return st;
}
// leerling uit de oude opzet: klas omzetten en de oude voortgangsregels (oude niveaunummers) weghalen
function migreerLeerling_(r) {
  if (KLAS_OUD[r.klas]) { r.klas = KLAS_OUD[r.klas]; sheet_('Leerlingen').getRange(r.rij, 3).setValue(r.klas); }
  const vg = sheet_('Voortgang'); const ids = kolom_(vg, 3).map(String);
  for (let i = ids.length - 1; i >= 0; i--) if (ids[i].toUpperCase() === r.id.toUpperCase()) vg.deleteRow(i + 2);
}

const KOP = {
  Leerlingen: ['Leerling-ID', 'Naam', 'Klas', 'Herstelcode', 'Aangemaakt', 'Laatst gezien', 'Huidig niveau',
    'Hoogst ontgrendeld', 'Oefentijd totaal (min)', 'Oefentijd deze week (min)', 'Opgaven gemaakt',
    'Tijd %', 'Tijdvakken %', 'Canon %', 'Begrippen %', 'Bronnen %', 'Verbanden %', 'Open fouten', 'Zeker én fout (open)',
    'Toetsen geslaagd', 'Mislukte herstelpogingen'],
  Voortgang: ['Sleutel', 'Bijgewerkt', 'Leerling-ID', 'Naam', 'Klas', 'Niveau', 'Domein', 'Beheersing %', 'Status',
    'Opgaven gemaakt', 'Laatst geoefend'],
  Foutenlog: ['Event-ID', 'Datum/tijd', 'Leerling-ID', 'Naam', 'Klas', 'Niveau', 'Domein', 'Leerdoel', 'Opgave-ID',
    'Vraagtype', 'Trede', 'Gegeven antwoord', 'Juiste antwoord', 'Zeker/gok', 'Fouttype', 'Regelkaart gebruikt',
    'Spiegelvraag goed', 'Misconceptie'],
  Toetsen: ['Event-ID', 'Datum/tijd', 'Leerling-ID', 'Naam', 'Klas', 'Soort', 'Niveau', 'Poging', 'Totaal %',
    'Tijd %', 'Tijdvakken %', 'Canon %', 'Begrippen %', 'Bronnen %', 'Verbanden %', 'Geslaagd', 'Duur (min)', 'Terug naar domeinen'],
  Data: ['Leerling-ID', 'Bijgewerkt', 'Staat (deel 1)', 'Staat (deel 2)', 'Staat (deel 3)', 'Staat (deel 4)'],
  Logboek: ['Tijd', 'Leerling-ID', 'Naam', 'Klas', 'Actie', 'Details'],
  Sjablonen: ['Sjabloon', 'Leerdoel', 'Vorm', 'Niveau', 'Pogingen', 'Goed', 'Zeker en fout', 'Overgeslagen', 'Tijd totaal (s)',
    'Sterk pogingen', 'Sterk goed', 'Zwak pogingen', 'Zwak goed', 'p-waarde', 'Discriminatie', 'Gem. tijd (s)',
    'Status', 'Reden', 'Docent', 'Bijgewerkt'],
  Wachtrij: ['Tijd', 'Item-events (JSON)']   // antwoorden voor de itemanalyse, worden elke 10 minuten verwerkt in Sjablonen
};
const KOL_MISLUKT = KOP.Leerlingen.length;  // laatste kolom van Leerlingen
const STATUS = { oefenen: 'Oefenen', check: 'Klaar voor de check', beheerst: 'Beheerst', herkansing: 'Terug naar oefenen' };

// =====================================================================
// Installatie
// =====================================================================
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const P = PropertiesService.getScriptProperties();
  if (CFG.DOCENT_CODE !== 'VERANDER-MIJ' && !P.getProperty('DOCENT_CODE')) P.setProperty('DOCENT_CODE', String(CFG.DOCENT_CODE));
  Object.keys(KOP).forEach(function (n) {
    const b = blad_(n, KOP[n]);
    const p = b.protect().setDescription('Alleen docent en script');
    p.removeEditors(p.getEditors()); if (p.canDomainEdit()) p.setDomainEdit(false);
  });
  ['Data', 'Wachtrij'].forEach(function (n) { ss.getSheetByName(n).hideSheet(); });
  ss.getSheetByName('Foutenlog').getRange('A:A').setFontColor('#999999');
  ss.getSheetByName('Toetsen').getRange('A:A').setFontColor('#999999');
  ss.getSheetByName('Voortgang').getRange('A:A').setFontColor('#999999');
  const s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Blad1');
  if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  // voorwaardelijke opmaak beheersing
  const vg = ss.getSheetByName('Voortgang');
  const r = vg.getRange('H2:H');
  vg.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(80).setBackground('#d7f0e4').setRanges([r]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(50).setBackground('#f8dcda').setRanges([r]).build()
  ]);
}
function blad_(naam, kop) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let b = ss.getSheetByName(naam);
  if (!b) b = ss.insertSheet(naam);
  b.getRange(1, 1, 1, kop.length).setValues([kop]).setFontWeight('bold').setBackground('#171c24').setFontColor('#ffffff');
  b.setFrozenRows(1);
  return b;
}

// =====================================================================
// Contactformulier (website en app): berichten komen in het tabblad Contact.
// Geen e-mail versturen vanuit het script (dan moet het script opnieuw toestemming krijgen). Wil je een mail bij elk
// nieuw bericht: open de Sheet > Extra > Meldingsregels > "Er wijzigingen worden aangebracht" > "Direct per e-mail".
// Tegen spam: een verborgen veld dat mensen niet zien (website), minstens 3 seconden invultijd, en hooguit
// 20 berichten per 10 minuten voor de hele server.
// =====================================================================
const CONTACT_KOP = ['Ontvangen', 'App', 'Ik ben', 'Naam', 'E-mail', 'Onderwerp', 'Bericht', 'Afgehandeld'];
const CONTACT_ROLLEN = ['ouder', 'leerkracht', 'schoolleiding', 'leerling', 'anders'];
function schoonTekst_(x, max) {
  return String(x || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max)
    .replace(/^[=+\-@'\s]+/, '');   // geen formule-begin in de Sheet
}
function contact_(d) {
  if (String(d.website || '')) return { ok: true };                     // verborgen veld ingevuld: robot, stil negeren
  if (getal_(d.ms) < 3000) return { ok: true };                          // in minder dan 3 seconden ingevuld: robot
  rem_('contact', 20);
  const naam = schoonNaam_(d.naam), mail = String(d.email || '').trim().slice(0, 120), bericht = schoonTekst_(d.bericht, 3000);
  if (naam.length < 2) throw new Error('Vul je naam in.');
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(mail)) throw new Error('Vul een geldig e-mailadres in, dan kunnen we je antwoorden.');
  if (bericht.length < 5) throw new Error('Vul je bericht in.');
  const rol = CONTACT_ROLLEN.indexOf(String(d.rol)) >= 0 ? String(d.rol) : 'anders';
  const app = ['rekenen', 'taal', 'geschiedenis', 'website'].indexOf(String(d.app)) >= 0 ? String(d.app) : 'website';
  remTel_('contact');
  const b = sheet_('Contact') || blad_('Contact', CONTACT_KOP);
  voegToe_(b, [[new Date(), app, rol, naam, mail, schoonTekst_(d.onderwerp, 120), bericht, '']]);
  return { ok: true };
}

// =====================================================================
// Web-app
// =====================================================================
function doGet() { return uit_({ ok: true, app: 'gesniveau', versie: SERVER_VERSIE }); }
/**
 * Een hele klas tegelijk: leerlingen schrijven alleen in hun eigen rijen, en dat kan tegelijk. Alleen het toevoegen van nieuwe
 * rijen onderaan een blad gebeurt onder een (kort) slot, zodat twee leerlingen niet dezelfde lege rij pakken.
 * Lezen voor het docentenscherm gebeurt zonder slot, zodat leerlingen er niet op hoeven te wachten.
 */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return uit_({ ok: false, fout: 'Onleesbaar verzoek' }); }
  try {
    switch (d.actie) {
      case 'tts': return uit_(tts_(d));
      case 'sync2': return uit_(sync_(d));
      case 'nieuw2': return uit_(metSlot_(function () { return nieuw_(d); }));
      case 'herstel2': return uit_(metSlot_(function () { return herstel_(d); }));
      case 'nieuw': case 'herstel': case 'sync':   // oude app-versie (8 niveaus): niet meer mengen met de nieuwe niveaunummers
        return uit_({ ok: false, fout: 'Er is een nieuwe versie van Geschiedenis op Niveau. Herlaad de pagina.' });
      case 'overzicht': return uit_(overzicht_(d));
      case 'leerling': return uit_(leerling_(d));
      case 'klasinstelling': return uit_(metSlot_(function () { return klasinstelling_(d); }));
      case 'vrijgeven': return uit_(vrijgeven_(d));
      case 'analyse': return uit_(analyse_(d));
      case 'sjablonen': return uit_(sjablonen_());
      case 'itemanalyse': return uit_(itemanalyse_(d));
      case 'sjabloonstatus': return uit_(sjabloonStatus_(d));
      case 'effect': return uit_(effect_(d));
      case 'steminstelling': return uit_(stemInstelling_(d));
      case 'contact': return uit_(contact_(d));
      case 'versie': return uit_({ ok: true });
      default: return uit_({ ok: false, fout: 'Onbekende actie' });
    }
  } catch (err) {
    const fout = String(err.message || err);
    // bewuste wachttijd tegen raden: pas hier, nadat het slot is losgelaten (anders wachten alle leerlingen mee)
    if (err.wacht) Utilities.sleep(Math.min(err.wacht, 3000));
    // onverwachte fouten (geen gewone meldingen zoals een foute code) in het Logboek, zodat je ze in de Sheet terugziet
    if (!/herstelcode|docentcode|bestaat niet|Onbekend|Vul je|Kies|druk|pogingen|inschrijfcode/.test(fout)) { try { log_(String(d.id || ''), '', '', 'serverfout', d.actie + ': ' + fout + (err.stack ? ' | ' + String(err.stack).slice(0, 300) : '')); } catch (x) {} }
    return uit_({ ok: false, fout: fout });
  }
}
// kort slot rond een stukje werk (nieuwe rijen toevoegen, nieuwe leerling); wacht hooguit 25 seconden
let SLOT_DIEPTE_ = 0;   // binnen een slot nog eens om het slot vragen hoeft niet
function metSlot_(f) {
  if (SLOT_DIEPTE_ > 0) return f();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Error('De server is even druk. Je werk staat veilig op de iPad en wordt zo opnieuw verstuurd.');
  SLOT_DIEPTE_++;
  try { return f(); } finally { SLOT_DIEPTE_--; try { lock.releaseLock(); } catch (x) {} }
}
// rijen onderaan een blad toevoegen, onder het slot
function voegToe_(b, rijen) {
  if (!rijen.length) return;
  metSlot_(function () { b.getRange(b.getLastRow() + 1, 1, rijen.length, rijen[0].length).setValues(rijen); });
}
// Fout met een bewuste wachttijd (tegen raden). doPost wacht pas nadat het slot is losgelaten.
function traag_(tekst, ms) { const e = new Error(tekst); e.wacht = ms || 1000; return e; }
// Rem per soort (doc = docentcode, inschr = inschrijfcode, herst = herstellen): hooguit `max` foute pogingen
// per 10 minuten voor de hele server. Daarna is die ingang 10 minuten dicht, ook voor de juiste code.
function remSleutel_(soort) { return 'rem' + soort + Math.floor(Date.now() / 600000); }
function rem_(soort, max) {
  const n = Number(CacheService.getScriptCache().get(remSleutel_(soort)) || 0);
  if (n >= max) throw new Error('Te veel foute pogingen. Probeer het over 10 minuten opnieuw.');
}
function remTel_(soort) { const c = CacheService.getScriptCache(), k = remSleutel_(soort); c.put(k, String(Number(c.get(k) || 0) + 1), 700); }
// willekeurig getal 0 … n-1 uit een cryptografisch sterke bron (UUID v4), niet Math.random
function rndGetal_(n) { return parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % n; }
function getal_(x, std) { const n = Number(x); return isFinite(n) ? n : (std || 0); }
// naam zoals de leerling hem intypt: geen HTML-tekens en geen formule-begin (= + - @) in de Sheet
function schoonNaam_(x) {
  return String(x || '').replace(/[<>"`&\\\u0000-\u001f]/g, '').trim().replace(/\s+/g, ' ').replace(/^[=+\-@'\s]+/, '').slice(0, 60);
}
// sjabloonsleutel (leerdoel|vorm) uit de app: geen HTML- of scripttekens, geen formule-begin
function goedSj_(sj) { return !!sj && !/[<>"'`&\\]/.test(sj) && !/^[=+\-@]/.test(sj); }
function uit_(o) { o.sv = SERVER_VERSIE; return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// =====================================================================
// Leerling-acties
// =====================================================================
// Nieuwe accounts alleen met een inschrijfcode van de beheerder: scripteigenschap INSCHRIJFCODE
// (meerdere codes gescheiden door komma's, elk minstens 6 tekens). Zonder eigenschap kan niemand zelf een account maken.
function inschrijfCode_(c) {
  c = String(c || '').trim(); if (!c) return '';
  if (isMaster_(c)) return 'master';
  const lijst = String(PropertiesService.getScriptProperties().getProperty('INSCHRIJFCODE') || '').split(',')
    .map(function (x) { return x.trim().toUpperCase(); }).filter(function (x) { return x.length >= 6; });
  return lijst.indexOf(c.toUpperCase()) >= 0 ? c.toUpperCase() : '';
}
function nieuw_(d, intern) {   // intern: editorfuncties (belastingtest, testleerling) hebben geen code nodig
  if (!intern) rem_('inschr', 20);
  const ic = intern ? 'editor' : inschrijfCode_(d.inschrijfcode);
  if (!ic) { remTel_('inschr'); throw traag_('Een nieuw account maken kan alleen met een inschrijfcode. Vraag die aan je leerkracht of via Contact onderaan de pagina.', 1200); }
  const naam = schoonNaam_(d.naam);
  const klas = String(d.klas || '');
  if (naam.length < 3) throw new Error('Vul je voor- en achternaam in');
  if (CFG.KLASSEN.indexOf(klas) < 0) throw new Error('Onbekende klas');
  const sp = sheet_('Leerlingen'); const ids = kolom_(sp, 1); const codes = kolom_(sp, 4).map(String);
  const pre = /^groep/.test(klas) ? 'G' + klas.match(/\d/)[0] : ({ vmbo: 'VM', havo: 'HA', vwo: 'VW' }[klas.split(' ')[2]] || 'K') + klas.match(/\d/)[0];   // G3 … G8, VM1, HA2, VW6
  let id; do { id = pre + '-' + rndTekst_(4); } while (ids.indexOf(id) >= 0);
  let code; do { code = String(100000 + rndGetal_(900000)); } while (codes.indexOf("'" + code) >= 0 || codes.indexOf(code) >= 0);
  const nu = new Date(); const ki = klasInst_(klas);
  const rij = [id, naam, klas, "'" + code, nu, nu, ki.start, ki.start, 0, 0, 0, '', '', '', '', 0, 0, 0, 0];
  sp.appendRow(rij);
  log_(id, naam, klas, 'nieuw', 'startniveau ' + ki.start + ' · inschrijfcode ' + ic);
  return { ok: true, id: id, code: code, klasinst: ki };
}

function herstel_(d) {
  rem_('herst', 60);
  const r = zoek_(d.id); if (!r) { remTel_('herst'); throw traag_('Dit leerling-ID bestaat niet. Controleer je invoer.', 1000); }
  try { controleerCode_(r, d.code); } catch (e) { remTel_('herst'); throw e; }
  let staat = leesStaat_(r.id) || {};
  if (staat.niv && (staat.ver || 1) < VER) { staat = migreer_(staat); schrijfStaat_(r.id, staat); migreerLeerling_(r); }
  staat.ver = VER; staat.id = r.id; staat.naam = r.naam; staat.klas = r.klas; staat.code = String(d.code);
  log_(r.id, r.naam, r.klas, 'herstel', '');
  return { ok: true, staat: staat, klasinst: klasInst_(r.klas) };
}

/**
 * sync: { actie:'sync', id, code, staat:{...}, events:[ {t:'fout', eid, ...}, {t:'toets', eid, ...} ] }
 * - staat wordt samengevoegd met de serverversie (per onderdeel wint de nieuwste tijdstempel 'u')
 * - events worden precies één keer toegevoegd aan Foutenlog/Toetsen (ontdubbeld op eid)
 * - antwoord bevat de samengevoegde staat + de klasinstelling + de eid's die verwerkt zijn
 */
function sync_(d) {
  const r = zoek_(d.id); if (!r) throw new Error('Onbekend leerling-ID');
  controleerCode_(r, d.code);
  let oud = leesStaat_(r.id);
  if (oud && (oud.ver || 1) < VER) { oud = migreer_(oud); metSlot_(function () { migreerLeerling_(r); }); }
  if (KLAS_OUD[r.klas]) metSlot_(function () { migreerLeerling_(r); });
  let nieuw = oud, terugStaat = null;
  // zonder staat (er is sinds de vorige keer niets veranderd) alleen de events verwerken
  if (d.staat) {
    const binnen = migreer_(d.staat);
    // de leerling mag zelf zijn groep/klas aanpassen (nieuw schooljaar); de server controleert de naam
    if (binnen.klas && binnen.klas !== r.klas && CFG.KLASSEN.indexOf(binnen.klas) >= 0) { sheet_('Leerlingen').getRange(r.rij, 3).setValue(binnen.klas); log_(r.id, r.naam, binnen.klas, 'klas', r.klas + ' → ' + binnen.klas); r.klas = binnen.klas; }
    nieuw = oud ? mergeStaat_(oud, binnen) : binnen;
    nieuw.id = r.id; nieuw.naam = r.naam; nieuw.klas = r.klas; nieuw.ver = VER;   // naam bepaalt de server
    delete nieuw.code; delete binnen.code;                       // code niet in de data opslaan
    const json = JSON.stringify(nieuw);
    if (!oud || json !== JSON.stringify(oud)) schrijfStaat_(r.id, json);
    schrijfVoortgang_(r, nieuw, oud);
    schrijfSamenvatting_(r, nieuw);
    // alleen de staat terugsturen als de server iets had dat de iPad nog niet had (bijv. van een andere iPad)
    binnen.id = r.id; binnen.naam = r.naam; binnen.klas = r.klas; binnen.ver = VER; binnen.upd = nieuw.upd;
    if (json !== JSON.stringify(binnen)) { terugStaat = JSON.parse(json); terugStaat.code = String(d.code); }
  } else if (!oud) {
    return { ok: true, staat: null, vraagStaat: true, klasinst: klasInst_(r.klas), verwerkt: [] };
  } else {
    sheet_('Leerlingen').getRange(r.rij, 6).setValue(new Date());   // laatst gezien
  }
  const verwerkt = verwerkEvents_(r, d.events || []);
  return { ok: true, staat: terugStaat, klasinst: klasInst_(r.klas), verwerkt: verwerkt };
}

// =====================================================================
// Docent-acties
// =====================================================================
function docentCode_() { return PropertiesService.getScriptProperties().getProperty('DOCENT_CODE') || CFG.DOCENT_CODE; }
function checkDocent_(d) {
  rem_('doc', 30);
  if (isMaster_(d.docentcode)) return;
  const code = String(docentCode_());
  if (code === 'VERANDER-MIJ') throw new Error('Er is nog geen docentcode ingesteld. Zet in Apps Script bij Projectinstellingen > Scripteigenschappen: DOCENT_CODE = jouw code.');
  if (String(d.docentcode) !== code) { remTel_('doc'); throw traag_('Onjuiste docentcode', 1500); }
}
/** Master-ontwikkelaarscode van de maker (scripteigenschap MASTER_CODE, in al zijn apps dezelfde). Niet ingesteld = uit. */
function isMaster_(c) {
  const m = String(PropertiesService.getScriptProperties().getProperty('MASTER_CODE') || '').trim().toLowerCase();
  return m.length >= 12 && String(c || '').trim().toLowerCase() === m;
}

/** Klassenoverzicht: samenvatting per leerling (geen volledige staat, dat houdt het antwoord klein). */
function overzicht_(d) {
  checkDocent_(d);
  const sp = sheet_('Leerlingen');
  const n = sp.getLastRow() - 1;
  const rijen = n > 0 ? sp.getRange(2, 1, n, KOP.Leerlingen.length).getValues() : [];
  const leerlingen = rijen.filter(function (x) { return x[0]; })
    .filter(function (x) { return !d.klas || x[2] === d.klas; })
    .map(function (x) {
      const o = {}; KOP.Leerlingen.forEach(function (k, i) { o[k] = x[i] instanceof Date ? x[i].getTime() : x[i]; });
      o['Herstelcode'] = String(o['Herstelcode']).replace(/^'/, '');
      return o;
    });
  // hardnekkigste fouten per klas: opgaven die het vaakst "zeker én fout" zijn
  const top = topFouten_(d.klas);
  const topmisc = topMisc_(d.klas);
  const dag = new Date(); dag.setHours(0, 0, 0, 0);
  const topmiscVandaag = topMisc_(d.klas, dag.getTime());
  const sig = signalen_();
  leerlingen.forEach(function (o) { o.Signalen = sig[String(o['Leerling-ID']).toUpperCase()] || []; });
  const inst = {}; CFG.KLASSEN.forEach(function (k) { inst[k] = klasInst_(k); });
  return { ok: true, klassen: CFG.KLASSEN, leerlingen: leerlingen, topfouten: top, topmisc: topmisc, topmiscVandaag: topmiscVandaag, klasinst: inst };
}

/** Signalen uit het Logboek van de laatste CFG.SIGNAAL_DAGEN dagen, per leerling-ID: [{tijd, tekst}]. */
function signalen_() {
  const b = sheet_('Logboek'); if (!b) return {}; const n = b.getLastRow() - 1; if (n <= 0) return {};
  const van = Math.max(2, b.getLastRow() - 3000 + 1); const grens = Date.now() - CFG.SIGNAAL_DAGEN * 864e5; const uit = {};
  b.getRange(van, 1, b.getLastRow() - van + 1, 6).getValues().forEach(function (x) {
    if (x[4] !== 'signaal') return; const t = x[0] instanceof Date ? x[0].getTime() : Number(x[0]); if (!(t >= grens)) return;
    const id = String(x[1]).toUpperCase(); (uit[id] = uit[id] || []).push({ tijd: t, tekst: String(x[5]) });
  });
  return uit;
}

/** Detail van één leerling: volledige staat + zijn/haar fouten en toetsen uit de logs. */
function leerling_(d) {
  checkDocent_(d);
  const r = zoek_(d.id); if (!r) throw new Error('Onbekend leerling-ID');
  const staat = leesStaat_(r.id) || {};
  const fouten = rijenVan_('Foutenlog', 3, r.id, 400);
  const toetsen = rijenVan_('Toetsen', 3, r.id, 100);
  return { ok: true, leerling: { id: r.id, naam: r.naam, klas: r.klas, code: r.code }, staat: staat,
    fouten: fouten, toetsen: toetsen };
}

/**
 * Instelling per klas: startniveau, hoogst toegestane niveau, regelkaart-modus en of de toets vrij is.
 * { actie:'klasinstelling', docentcode, klas, start:3, max:8, toetsVrij:true, opdracht?:{titel, niv, dom?, sub?, ld?, tot} | null, regio?:'provincie/canon' | '' }
 * regio = de regiocanon van de klas (canonvannederland.nl); een instelling van de school, nooit van een leerling.
 */
function klasinstelling_(d) {
  checkDocent_(d);
  if (CFG.KLASSEN.indexOf(d.klas) < 0) throw new Error('Onbekende klas');
  const alle = leesKlasInst_();
  const oud = klasInst_(d.klas);
  const start = NIVEAUS.indexOf(Number(d.start)) >= 0 ? Number(d.start) : oud.start;
  const max = NIVEAUS.indexOf(Number(d.max)) >= 0 ? Math.max(Number(d.max), start) : Math.max(oud.max, start);
  const toetsVrij = d.toetsVrij === undefined ? oud.toetsVrij : d.toetsVrij !== false;
  const opdracht = d.opdracht === undefined ? (oud.opdracht || null) : schoonOpdracht_(d.opdracht);
  const regio = d.regio === undefined ? (oud.regio || '') : schoonRegio_(d.regio);
  alle[d.klas] = { start: start, max: max, toetsVrij: toetsVrij, opdracht: opdracht, regio: regio };
  PropertiesService.getScriptProperties().setProperty('KLASINST', JSON.stringify(alle));
  log_('', '', d.klas, 'klasinstelling', JSON.stringify(alle[d.klas]));
  return { ok: true, klasinst: alle[d.klas] };
}

/** Herstelblokkade opheffen na te veel foute pogingen. */
function vrijgeven_(d) {
  checkDocent_(d);
  const r = zoek_(d.id); if (!r) throw new Error('Onbekend leerling-ID');
  sheet_('Leerlingen').getRange(r.rij, KOL_MISLUKT).setValue(0);
  log_(r.id, r.naam, r.klas, 'vrijgegeven', '');
  return { ok: true };
}

// opdracht van de docent: alleen bekende velden, korte tekst, datum als 'jjjj-mm-dd'
function schoonOpdracht_(o) {
  if (!o || typeof o !== 'object') return null;
  const niv = Number(o.niv); if (NIVEAUS.indexOf(niv) < 0) return null;
  const r = { titel: tekst_(o.titel).slice(0, 80), niv: niv, gemaakt: Date.now() };
  if (DOMEIN_IDS.indexOf(o.dom) >= 0) r.dom = o.dom;
  if (o.sub) r.sub = String(o.sub).replace(/[^a-z]/g, '').slice(0, 20);
  if (o.ld) r.ld = String(o.ld).replace(/[^A-Za-z0-9.]/g, '').slice(0, 40);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(o.tot || ''))) r.tot = String(o.tot);
  r.n = Math.max(5, Math.min(40, Number(o.n) || 10));
  return r;
}
// regiocanon: alleen 'provincie/canon' met kleine letters, cijfers en streepjes (bijvoorbeeld 'noord-holland/alkmaar')
function schoonRegio_(x) { const s = String(x || '').toLowerCase().slice(0, 80); return /^[a-z-]+\/[a-z0-9-]+$/.test(s) ? s : ''; }
function leesKlasInst_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('KLASINST') || '{}'); } catch (e) { return {}; }
}
function klasInst_(klas) {
  const k = leesKlasInst_()[klas] || {};
  return { start: k.start || startNiveau_(klas), max: k.max || 12, toetsVrij: k.toetsVrij !== false, opdracht: k.opdracht || null, regio: k.regio || '' };
}

// =====================================================================
// Events -> Foutenlog en Toetsen
// =====================================================================
function verwerkEvents_(r, events) {
  if (!events.length) return [];
  const fl = sheet_('Foutenlog'), tt = sheet_('Toetsen');
  const nk = KOP.Foutenlog.length; if (fl.getRange(1, nk).getValue() !== KOP.Foutenlog[nk - 1]) fl.getRange(1, nk).setValue(KOP.Foutenlog[nk - 1]).setFontWeight('bold').setBackground('#171c24').setFontColor('#ffffff');
  // Dubbele events voorkomen: eerst in het snelle geheugen (CacheService) kijken. Alleen als de app een event opnieuw stuurt
  // (ev.n > 1: het antwoord van de vorige keer kwam niet aan) kijken we ook in de laatste rijen van de bladen.
  const cache = CacheService.getScriptCache(); const gezien = {};
  const sleutels = events.slice(0, 500).map(function (ev) { return 'ev' + String(ev.eid || '').slice(0, 40); });
  try { const c = cache.getAll(sleutels); Object.keys(c).forEach(function (k) { gezien[k.slice(2)] = 1; }); } catch (x) {}
  if (events.some(function (ev) { return (ev.n || 1) > 1 && !gezien[String(ev.eid || '').slice(0, 40)]; })) {
    laatsteIds_(fl, 3000).forEach(function (x) { gezien[x] = 1; });
    laatsteIds_(tt, 1000).forEach(function (x) { gezien[x] = 1; });
  }
  const logRij = [];
  const fRij = [], tRij = [], ok = [], items = [];
  events.slice(0, 500).forEach(function (ev) {
    const eid = String(ev.eid || '').slice(0, 40);
    if (!eid) return;
    if (gezien[eid]) { ok.push(eid); return; }   // al binnen: alleen bevestigen
    gezien[eid] = 1;
    const tijd = ev.tijd ? new Date(ev.tijd) : new Date();
    if (ev.t === 'fout') {
      fRij.push([eid, tijd, r.id, r.naam, r.klas, num_(ev.niveau), DOMEINEN[ev.domein] || tekst_(ev.domein), tekst_(ev.leerdoel),
        tekst_(ev.opgave), tekst_(ev.type), num_(ev.trede), tekst_(ev.gegeven), tekst_(ev.juist),
        ev.zeker === true ? 'Zeker (!)' : ev.zeker === false ? 'Twijfel (?)' : '', tekst_(ev.fouttype),
        (ev.regelkaart || ev.rekenmachine) ? 'ja' : 'nee', ev.spiegelGoed === true ? 'ja' : ev.spiegelGoed === false ? 'nee' : '', tekst_(ev.misc)]);
      ok.push(eid);
    } else if (ev.t === 'toets') {
      const p = ev.perDomein || {};
      tRij.push([eid, tijd, r.id, r.naam, r.klas, ['Instaptoets', 'Oefentoets', 'Voormeting', 'Nameting'].indexOf(ev.soort) >= 0 ? (ev.soort + (ev.examen ? ' ' + ev.examen : '')) : 'Niveautoets', num_(ev.niveau), num_(ev.poging), num_(ev.totaal)].concat(
        DOMEIN_IDS.map(function (d) { return num_(p[d]); }), [ev.geslaagd ? 'ja' : 'nee', num_(ev.duurMin),
        (ev.terug || []).map(function (k) { return DOMEINEN[k] || k; }).join(', ')]));
      ok.push(eid);
    } else if (ev.t === 'item') {
      items.push(ev); ok.push(eid);
    } else if (ev.t === 'signaal') {
      logRij.push([new Date(), r.id, r.naam, r.klas, 'signaal', tekst_(ev.soort) + (ev.niveau ? ' · Niveau ' + num_(ev.niveau) : '') + (ev.pGoed !== undefined ? ' · ' + num_(ev.pGoed) + '% goed' : '') + (ev.leerdoelen ? ' · ' + tekst_(ev.leerdoelen) : '')]);
      ok.push(eid);
    } else if (ev.t === 'niveau') {
      logRij.push([new Date(), r.id, r.naam, r.klas, 'niveau', 'van ' + num_(ev.van) + ' naar ' + num_(ev.naar) + (ev.reden ? ' (' + tekst_(ev.reden) + ')' : '')]);
      ok.push(eid);
    } else if (ev.t === 'melding') {
      // "Klopt deze vraag niet?" in de app (zie KWALITEIT.md): in het logboek, zodat de docent en de maandcontrole hem zien
      logRij.push([new Date(), r.id, r.naam, r.klas, 'melding', ('Twijfelvraag (' + tekst_(ev.reden) + ') ' + tekst_(ev.sj) + ' ' + tekst_(ev.vc) + ': ' + tekst_(ev.vraag)).slice(0, 500)]);
      ok.push(eid);
    } else {
      ok.push(eid);   // onbekend soort event: bevestigen zodat het niet blijft hangen
    }
  });
  // alles in één keer onder het slot toevoegen
  if (fRij.length || tRij.length || logRij.length || items.length) metSlot_(function () {
    if (fRij.length) fl.getRange(fl.getLastRow() + 1, 1, fRij.length, fRij[0].length).setValues(fRij);
    if (tRij.length) tt.getRange(tt.getLastRow() + 1, 1, tRij.length, tRij[0].length).setValues(tRij);
    if (logRij.length) { const lb = sheet_('Logboek'); lb.getRange(lb.getLastRow() + 1, 1, logRij.length, 6).setValues(logRij); }
    if (items.length) { const w = wachtrij_(); w.getRange(w.getLastRow() + 1, 1, 1, 2).setValues([[new Date(), JSON.stringify(items).slice(0, 49000)]]); }
  });
  try { const c = {}; ok.forEach(function (e) { c['ev' + e] = '1'; }); if (ok.length) cache.putAll(c, 21600); } catch (x) {}
  // de itemanalyse bijwerken mag het opslaan van de leerling nooit laten mislukken
  if (items.length) { try { verwerkWachtrij_(false); } catch (x) { try { PropertiesService.getScriptProperties().setProperty('WACHTRIJ_FOUT', new Date().toISOString() + ' ' + x); } catch (y) {} } }
  return ok;
}

// =====================================================================
// Kwaliteitscontrole: itemanalyse per opgavesjabloon
// =====================================================================
function sjBlad_() { return sheet_('Sjablonen') || blad_('Sjablonen', KOP.Sjablonen); }
function leesSjablonen_() {
  const b = sjBlad_(); const n = b.getLastRow() - 1; const K = KOP.Sjablonen.length;
  return { b: b, rijen: n > 0 ? b.getRange(2, 1, n, K).getValues() : [] };
}
// De antwoorden voor de itemanalyse komen eerst in de verborgen Wachtrij. Hooguit eens per 10 minuten (of als de docent
// de analyse opent) worden ze in één keer verwerkt in Sjablonen. Zo hoeft niet elke leerling bij elke opslag het hele blad te lezen.
function wachtrij_() { return sheet_('Wachtrij') || (function () { const b = blad_('Wachtrij', KOP.Wachtrij); b.hideSheet(); return b; })(); }
function verwerkWachtrij_(nu) {
  const P = PropertiesService.getScriptProperties();
  if (!nu && Date.now() - Number(P.getProperty('WACHTRIJ_TIJD') || 0) < 10 * 60 * 1000) return;
  const dl = LockService.getDocumentLock() || LockService.getScriptLock();
  if (!dl.tryLock(nu ? 20000 : 0)) return;   // iemand anders is al bezig
  try {
    P.setProperty('WACHTRIJ_TIJD', String(Date.now()));
    const w = wachtrij_(); let rijen = [];
    metSlot_(function () {
      const n = w.getLastRow() - 1; if (n <= 0) return;
      rijen = w.getRange(2, 2, n, 1).getValues(); w.getRange(2, 1, n, 2).clearContent();   // leegmaken, niet verwijderen (een blad mag niet al zijn rijen kwijt)
    });
    const items = []; rijen.forEach(function (x) { try { JSON.parse(x[0]).forEach(function (ev) { items.push(ev); }); } catch (e) {} });
    if (items.length) werkSjablonenBij_(items);
  } finally { try { dl.releaseLock(); } catch (x) {} }
}
// tellers bijwerken met nieuwe item-events en de status opnieuw bepalen
function werkSjablonenBij_(items) {
  const L = leesSjablonen_(); const pos = {};
  L.rijen.forEach(function (x, i) { pos[x[0]] = i; });
  items.forEach(function (ev) {
    const sj = String(ev.sj || '').slice(0, 60); if (!goedSj_(sj)) return;
    let i = pos[sj];
    if (i === undefined) { i = L.rijen.length; pos[sj] = i; L.rijen.push([sj, tekst_(ev.ld), tekst_(ev.vorm), num_(ev.niv), 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '', '', '', '', '']); }
    const x = L.rijen[i];
    if (ev.skip) { x[7] = (+x[7] || 0) + 1; }
    else {
      x[4] = (+x[4] || 0) + 1; if (ev.goed) x[5] = (+x[5] || 0) + 1; else if (ev.zeker === true) x[6] = (+x[6] || 0) + 1;
      x[8] = (+x[8] || 0) + Math.min(1800, +ev.sec || 0);
      if (ev.sterk) { x[9] = (+x[9] || 0) + 1; if (ev.goed) x[10] = (+x[10] || 0) + 1; }
      else { x[11] = (+x[11] || 0) + 1; if (ev.goed) x[12] = (+x[12] || 0) + 1; }
    }
    x[19] = new Date();
  });
  L.rijen.forEach(beoordeel_);
  if (L.rijen.length) L.b.getRange(2, 1, L.rijen.length, KOP.Sjablonen.length).setValues(L.rijen);
}
// regels: genoeg pogingen → slecht werkende sjablonen blokkeren, goed onderscheidende sjablonen "Werkt goed"
function beoordeel_(x) {
  const n = +x[4] || 0, g = +x[5] || 0, skip = +x[7] || 0, sN = +x[9] || 0, sG = +x[10] || 0, zN = +x[11] || 0, zG = +x[12] || 0;
  const p = n ? g / n : 0, pS = sN ? sG / sN : null, pZ = zN ? zG / zN : null, D = pS !== null && pZ !== null ? pS - pZ : null, tijd = n ? (+x[8] || 0) / n : 0;
  x[13] = n ? Math.round(p * 100) / 100 : ''; x[14] = D !== null && sN >= 5 && zN >= 5 ? Math.round(D * 100) / 100 : ''; x[15] = n ? Math.round(tijd) : '';
  const docent = String(x[18] || '');
  if (docent === 'vrijgegeven') { x[16] = 'Actief'; x[17] = 'Door docent vrijgegeven'; return; }
  if (docent === 'geblokkeerd') { x[16] = 'Geblokkeerd'; x[17] = 'Door docent geblokkeerd'; return; }
  if (n + skip < CFG.ITEM_MIN) { x[16] = 'Te weinig gegevens'; x[17] = (n + skip) + ' van ' + CFG.ITEM_MIN + ' pogingen'; return; }
  const reden = [];
  if (p < CFG.ITEM_P_MIN) reden.push('bijna iedereen fout (' + Math.round(p * 100) + '% goed)');
  if (skip / (n + skip) > CFG.ITEM_SKIP_MAX) reden.push('vaak overgeslagen of vastgelopen (' + Math.round(100 * skip / (n + skip)) + '%)');
  if (tijd > CFG.ITEM_TIJD_MAX) reden.push('duurt gemiddeld ' + Math.round(tijd / 60) + ' minuten');
  if (sN >= 10 && pS < CFG.ITEM_STERK_MIN) reden.push('ook sterke leerlingen fout (' + Math.round(pS * 100) + '% goed)');
  if (sN >= 10 && zN >= 10 && D < -0.1) reden.push('sterke leerlingen doen het slechter dan zwakke');
  if (reden.length) { x[16] = CFG.ITEM_AUTOBLOK ? 'Geblokkeerd' : 'Verdacht'; x[17] = reden.join('; '); return; }
  if (D !== null && sN >= 10 && zN >= 10 && D >= 0.2 && p >= 0.3 && p <= 0.9) { x[16] = 'Werkt goed'; x[17] = 'onderscheidt goed tussen sterk en zwak'; return; }
  x[16] = 'Actief'; x[17] = p > 0.97 ? 'erg makkelijk' : '';
}
// openbaar: alleen de lijst sjabloon-sleutels (geen leerlinggegevens)
function sjablonen_() {
  verwerkWachtrij_(false);
  const L = leesSjablonen_(); const blok = [], sterk = [];
  L.rijen.forEach(function (x) { if (x[16] === 'Geblokkeerd') blok.push(x[0]); else if (x[16] === 'Werkt goed') sterk.push(x[0]); });
  return { ok: true, blok: blok, sterk: sterk };
}
function itemanalyse_(d) {
  checkDocent_(d); verwerkWachtrij_(true);
  const L = leesSjablonen_(); const k = KOP.Sjablonen;
  return { ok: true, min: CFG.ITEM_MIN, sjablonen: L.rijen.map(function (x) { const o = {}; k.forEach(function (h, i) { o[h] = x[i] instanceof Date ? x[i].toISOString() : x[i]; }); return o; }) };
}
// docent: sjabloon handmatig vrijgeven, blokkeren, of terug naar automatisch ('')
function sjabloonStatus_(d) {
  checkDocent_(d); verwerkWachtrij_(true);
  const L = leesSjablonen_(); const sj = String(d.sj || '').slice(0, 60); if (!goedSj_(sj)) throw new Error('Onbekend sjabloon'); const st = ['vrijgegeven', 'geblokkeerd', ''].indexOf(d.status) >= 0 ? d.status : '';
  let i = -1; L.rijen.forEach(function (x, j) { if (x[0] === sj) i = j; });
  if (i < 0) { L.rijen.push([sj, sj.split('|')[0], sj.split('|')[1] || '', '', 0, 0, 0, 0, 0, 0, 0, 0, 0, '', '', '', '', '', '', '']); i = L.rijen.length - 1; }
  L.rijen[i][18] = st; L.rijen[i][19] = new Date(); beoordeel_(L.rijen[i]);
  L.b.getRange(2, 1, L.rijen.length, KOP.Sjablonen.length).setValues(L.rijen);
  log_('', 'docent', '', 'sjabloon', sj + ' → ' + (st || 'automatisch'));
  return { ok: true, status: L.rijen[i][16] };
}
function laatsteIds_(b, max) {
  const n = b.getLastRow() - 1; if (n <= 0) return [];
  const van = Math.max(2, b.getLastRow() - max + 1);
  return b.getRange(van, 1, b.getLastRow() - van + 1, 1).getValues().map(function (x) { return String(x[0]); });
}
function num_(x) { const n = Number(x); return isFinite(n) && x !== '' && x !== null && x !== undefined ? n : ''; }
function tekst_(x) {
  if (x === null || x === undefined) return '';
  const s = typeof x === 'object' ? JSON.stringify(x) : String(x);
  return /^[=+\-@]/.test(s) ? "'" + s.slice(0, 300) : s.slice(0, 300);   // geen formule-injectie in de Sheet
}

// =====================================================================
// Voortgang (één rij per leerling × niveau × domein, wordt bijgewerkt)
// staat.dom = { "3.G": { b: 72, st: 'oefenen', n: 41, l: 1732612345678, u: ... }, ... }
// =====================================================================
function schrijfVoortgang_(r, staat, oud) {
  const dom = staat.dom || {}; const oudDom = (oud && oud.dom) || {};
  // alleen domeinen die sinds de vorige opslag veranderd zijn (of nog geen rij hebben gehad)
  const keys = Object.keys(dom).filter(function (k) { const a = dom[k] || {}, b = oudDom[k]; return !b || JSON.stringify(a) !== JSON.stringify(b); });
  if (!keys.length) return;
  const vg = sheet_('Voortgang');
  const sleutels = kolom_(vg, 1).map(String);
  const nu = new Date(); const nieuw = [];
  keys.forEach(function (k) {
    const p = k.split('.'); const niv = Number(p[0]); const dm = p[1];
    if (NIVEAUS.indexOf(niv) < 0 || DOMEIN_IDS.indexOf(dm) < 0) return;
    const x = dom[k] || {};
    const sl = r.id + '|' + niv + '|' + dm;
    const rij = [sl, nu, r.id, r.naam, r.klas, niv, DOMEINEN[dm], Math.round(x.b || 0), STATUS[x.st] || 'Oefenen',
      x.n || 0, x.l ? new Date(x.l) : ''];
    const i = sleutels.indexOf(sl);
    if (i < 0) nieuw.push(rij); else vg.getRange(i + 2, 1, 1, rij.length).setValues([rij]);
  });
  if (nieuw.length) voegToe_(vg, nieuw);
}

function schrijfSamenvatting_(r, s) {
  const niv = NIVEAUS.indexOf(getal_(s.niv)) >= 0 ? getal_(s.niv) : 1;
  const dom = s.dom || {};
  const pct = DOMEIN_IDS.map(function (d) { const x = dom[niv + '.' + d]; return x ? Math.round(x.b || 0) : ''; });
  const fb = s.fb || {}; let open = 0, zf = 0;
  Object.keys(fb).forEach(function (k) { const f = fb[k]; if (!f.opgelost) { open++; if (f.zf) zf++; } });
  const toetsen = (s.toetsen || []).filter(function (t) { return t.geslaagd; }).length;
  const rij = [new Date(), niv, NIVEAUS.indexOf(getal_(s.max)) >= 0 ? getal_(s.max) : niv, Math.round(getal_(s.tijd) / 60), Math.round(getal_((s.week || {})[weekId_()]) / 60),
    Math.max(0, Math.round(getal_(s.aantal)))].concat(pct, [open, zf, toetsen]);
  sheet_('Leerlingen').getRange(r.rij, 6, 1, rij.length).setValues([rij]);
}

/** Denkfouten (misconcepties) per klas: hoe vaak, bij hoeveel leerlingen en in welke leerdoelen. */
function topMisc_(klas, sinds) {
  const fl = sheet_('Foutenlog'); if (fl.getLastRow() < 2) return [];
  const nk = KOP.Foutenlog.length; const van = Math.max(2, fl.getLastRow() - 5000 + 1);
  const v = fl.getRange(van, 1, fl.getLastRow() - van + 1, nk).getValues(); const tel = {};
  v.forEach(function (x) {
    if (klas && x[4] !== klas) return; const m = x[nk - 1]; if (!m) return;
    if (sinds && !(x[1] instanceof Date && x[1].getTime() >= sinds)) return;
    const t = tel[m] || (tel[m] = { naam: m, keer: 0, zeker: 0, leerlingen: {}, leerdoelen: {} });
    t.keer++; if (String(x[13]).indexOf('Zeker') === 0) t.zeker++; const w = t.leerlingen[x[2]] || (t.leerlingen[x[2]] = { id: x[2], naam: x[3], keer: 0 }); w.keer++; t.leerdoelen[x[7]] = (t.leerdoelen[x[7]] || 0) + 1;
  });
  return Object.keys(tel).map(function (k) { const t = tel[k]; const wie = Object.keys(t.leerlingen).map(function (k) { return t.leerlingen[k]; }).sort(function (a, b) { return b.keer - a.keer; });
    return { naam: t.naam, keer: t.keer, zeker: t.zeker, leerlingen: wie.length, wie: wie,
    leerdoelen: Object.keys(t.leerdoelen).sort(function (a, b) { return t.leerdoelen[b] - t.leerdoelen[a]; }).slice(0, 4) }; })
    .sort(function (a, b) { return b.leerlingen * 3 + b.keer - (a.leerlingen * 3 + a.keer); }).slice(0, 12);
}

// =====================================================================
// Voorleesstem (ElevenLabs). Sleutel en stem-ID staan in Projectinstellingen > Scripteigenschappen:
//   ELEVENLABS_KEY   = je API-sleutel (nooit in de code of in de app zetten)
//   ELEVENLABS_VOICE = de voice-ID van de stem (bijv. Roos)
// Optioneel: STEM_MAX_TEKENS (standaard 9500 per maand). STEM_AAN = 'nee' zet de stem uit.
// Alleen opgavetekst komt hier binnen; er gaan geen leerlinggegevens naar ElevenLabs.
// =====================================================================
function tts_(d) {
  const P = PropertiesService.getScriptProperties();
  const key = P.getProperty('ELEVENLABS_KEY'), voice = P.getProperty('ELEVENLABS_VOICE');
  if (!key || !voice || P.getProperty('STEM_AAN') === 'nee') return { ok: false, uit: true };
  const lln = zoek_(d.id); if (!lln || lln.mislukt >= CFG.MAX_MISLUKT || String(d.code || '') !== lln.code) return { ok: false, fout: 'Stem niet beschikbaar' };
  const tekst = String(d.tekst || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (!tekst) return { ok: false, fout: 'Geen tekst' };
  const hash = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, voice + '|' + tekst)).slice(0, 40);
  const cache = CacheService.getScriptCache(); const hit = cache.get('tts' + hash);
  if (hit) return { ok: true, audio: hit, mime: 'audio/mpeg', cache: true };
  const maand = Utilities.formatDate(new Date(), 'Europe/Amsterdam', 'yyyy-MM'); const tk = 'STEM_TEKENS_' + maand;
  const max = Number(P.getProperty('STEM_MAX_TEKENS') || 9500), gebruikt = Number(P.getProperty(tk) || 0);
  if (gebruikt + tekst.length > max) return { ok: false, op: true };
  const r = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voice) + '?output_format=mp3_22050_32', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key, 'Accept': 'audio/mpeg' },
    payload: JSON.stringify({ text: tekst, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.6, similarity_boost: 0.8 } })
  });
  if (r.getResponseCode() !== 200) {
    P.setProperty('STEM_LAATSTE_FOUT', new Date().toISOString() + ' ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300));
    return { ok: false, op: r.getResponseCode() === 401 || r.getResponseCode() === 402 || r.getResponseCode() === 429, fout: 'Stem niet beschikbaar' };
  }
  P.setProperty(tk, String(gebruikt + tekst.length));
  const b64 = Utilities.base64Encode(r.getContent());
  if (b64.length < 95000) cache.put('tts' + hash, b64, 21600);
  return { ok: true, audio: b64, mime: 'audio/mpeg' };
}
/** Docent: stem aan/uit en verbruik deze maand bekijken. { docentcode, aan?: true|false } */
function stemInstelling_(d) {
  checkDocent_(d); const P = PropertiesService.getScriptProperties();
  if (d.aan === true) P.setProperty('STEM_AAN', 'ja'); if (d.aan === false) P.setProperty('STEM_AAN', 'nee');
  const maand = Utilities.formatDate(new Date(), 'Europe/Amsterdam', 'yyyy-MM');
  return { ok: true, ingesteld: !!(P.getProperty('ELEVENLABS_KEY') && P.getProperty('ELEVENLABS_VOICE')), aan: P.getProperty('STEM_AAN') !== 'nee',
    gebruikt: Number(P.getProperty('STEM_TEKENS_' + maand) || 0), max: Number(P.getProperty('STEM_MAX_TEKENS') || 9500), fout: P.getProperty('STEM_LAATSTE_FOUT') || '' };
}

/** Effectmeting: per leerling de eerste voormeting en de laatste nameting, met groepsstatistiek (gemiddelde winst en effectgrootte). */
function effect_(d) {
  checkDocent_(d);
  const b = sheet_('Toetsen'); const n = b.getLastRow() - 1; if (n <= 0) return { ok: true, leerlingen: [], stat: null };
  const v = b.getRange(2, 1, n, KOP.Toetsen.length).getValues(); const per = {};
  v.forEach(function (x) {
    const soort = String(x[5]); const vor = soort.indexOf('Voormeting') === 0, na = soort.indexOf('Nameting') === 0; if (!vor && !na) return;
    if (d.klas && x[4] !== d.klas) return;
    const id = String(x[2]); const o = per[id] || (per[id] = { id: id, naam: x[3], klas: x[4], voor: null, na: null });
    const t = x[1] instanceof Date ? x[1].getTime() : x[1];
    const m = { tijd: t, niveau: x[6], totaal: Number(x[8]) };
    if (vor && !o.voor) o.voor = m; if (na) o.na = m;
  });
  const ll = Object.keys(per).map(function (k) { return per[k]; });
  const paren = ll.filter(function (o) { return o.voor && o.na; }).map(function (o) { return o.na.totaal - o.voor.totaal; });
  let stat = null;
  if (paren.length) {
    const gem = paren.reduce(function (a, b) { return a + b; }, 0) / paren.length;
    const sd = Math.sqrt(paren.reduce(function (a, b) { return a + (b - gem) * (b - gem); }, 0) / Math.max(1, paren.length - 1));
    const voor = ll.filter(function (o) { return o.voor && o.na; }).map(function (o) { return o.voor.totaal; });
    // Effectgrootte: gemiddelde winst gedeeld door de spreiding van de VOORMETING (Cohen's d). De oude maat (winst gedeeld door
    // de spreiding van de winst, 'dz') valt bij voor- en nameting vaak veel hoger uit; die geven we alleen ter informatie mee.
    const gemV = voor.reduce(function (a, b) { return a + b; }, 0) / voor.length;
    const sdV = Math.sqrt(voor.reduce(function (a, b) { return a + (b - gemV) * (b - gemV); }, 0) / Math.max(1, voor.length - 1));
    stat = { n: paren.length, voor: gemV, winst: gem, sd: sd, sdVoor: sdV, d: sdV > 0 && paren.length >= 2 ? gem / sdV : null, dz: sd > 0 ? gem / sd : null,
      beter: paren.filter(function (x) { return x > 0; }).length };
  }
  return { ok: true, leerlingen: ll, stat: stat };
}

/** Itemanalyse: per leerdoel hoeveel zelfstandige pogingen, % goed en % zeker-fout (uit de opgeslagen staat). */
function analyse_(d) {
  checkDocent_(d);
  const sp = sheet_('Leerlingen'); const n = sp.getLastRow() - 1; const klasVan = {};
  if (n > 0) sp.getRange(2, 1, n, 3).getValues().forEach(function (x) { klasVan[String(x[0]).toUpperCase()] = x[2]; });
  const db = sheet_('Data'); const m = db.getLastRow() - 1; const tel = {};
  if (m > 0) db.getRange(2, 1, m, 6).getValues().forEach(function (x) {
    const id = String(x[0]).toUpperCase(); if (d.klas && klasVan[id] !== d.klas) return;
    let st; try { st = JSON.parse([x[2], x[3], x[4], x[5]].join('')); } catch (e) { return; }
    const ld = (st && st.ld) || {};
    Object.keys(ld).forEach(function (k) { const o = ld[k]; if (!o || !o.p3) return;
      const t = tel[k] || (tel[k] = { ld: k, pogingen: 0, goed: 0, zekerFout: 0, leerlingen: 0 });
      t.pogingen += o.p3; t.goed += o.g3 || 0; t.zekerFout += o.zf3 || 0; t.leerlingen++; });
  });
  return { ok: true, items: Object.keys(tel).map(function (k) { return tel[k]; }) };
}

function topFouten_(klas) {
  const fl = sheet_('Foutenlog'); const n = fl.getLastRow() - 1; if (n <= 0) return [];
  const van = Math.max(2, fl.getLastRow() - 5000 + 1);
  const v = fl.getRange(van, 1, fl.getLastRow() - van + 1, KOP.Foutenlog.length).getValues();
  const tel = {};
  v.forEach(function (x) {
    if (klas && x[4] !== klas) return;
    const k = x[8]; if (!k) return;
    const t = tel[k] || (tel[k] = { opgave: k, niveau: x[5], domein: x[6], leerdoel: x[7], keer: 0, zeker: 0, leerlingen: {} });
    t.keer++; if (x[13] === 'Zeker (!)') t.zeker++; t.leerlingen[x[2]] = 1;
  });
  return Object.keys(tel).map(function (k) { const t = tel[k]; t.leerlingen = Object.keys(t.leerlingen).length; return t; })
    .sort(function (a, b) { return (b.zeker * 2 + b.leerlingen) - (a.zeker * 2 + a.leerlingen); }).slice(0, 25);
}

function rijenVan_(naam, kol, id, max) {
  const b = sheet_(naam); const n = b.getLastRow() - 1; if (n <= 0) return [];
  const kop = KOP[naam];
  const v = b.getRange(2, 1, n, kop.length).getValues().filter(function (x) { return String(x[kol - 1]) === id; });
  return v.slice(-max).map(function (x) {
    const o = {}; kop.forEach(function (k, i) { o[k] = x[i] instanceof Date ? x[i].getTime() : x[i]; }); return o;
  });
}

// =====================================================================
// Opslag
// =====================================================================
function sheet_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function kolom_(b, k) { return b.getLastRow() > 1 ? b.getRange(2, k, b.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; }) : []; }
// rijnummer van een sleutel in kolom A: eerst uit de cache (en dan controleren), anders de hele kolom doorzoeken
function rijVan_(b, naam, sleutel) {
  const cache = CacheService.getScriptCache(); const ck = 'rij' + naam + ':' + sleutel.toUpperCase();
  let c = 0; try { c = Number(cache.get(ck) || 0); } catch (x) {}
  if (c >= 2 && c <= b.getLastRow() && String(b.getRange(c, 1).getValue()).toUpperCase() === sleutel.toUpperCase()) return c;
  const ids = kolom_(b, 1).map(function (x) { return String(x).toUpperCase(); });
  const i = ids.indexOf(sleutel.toUpperCase()); if (i < 0) return 0;
  try { cache.put(ck, String(i + 2), 21600); } catch (x) {} return i + 2;
}
function zoek_(id) {
  id = String(id || '').trim().toUpperCase(); if (!id) return null;
  const sp = sheet_('Leerlingen'); const rij = rijVan_(sp, 'L', id); if (!rij) return null;
  const v = sp.getRange(rij, 1, 1, KOL_MISLUKT).getValues()[0];
  return { rij: rij, id: String(v[0]), naam: v[1], klas: v[2], code: String(v[3]).replace(/^'/, ''), mislukt: Number(v[KOL_MISLUKT - 1]) || 0 };
}
function controleerCode_(r, code) {
  const sp = sheet_('Leerlingen');
  if (r.mislukt >= CFG.MAX_MISLUKT) throw new Error('Te veel foute pogingen. Vraag je docent om je account vrij te geven.');
  if (String(code) !== r.code) {
    sp.getRange(r.rij, KOL_MISLUKT).setValue(r.mislukt + 1);
    throw traag_('De herstelcode klopt niet.', 1000);
  }
  if (r.mislukt) sp.getRange(r.rij, KOL_MISLUKT).setValue(0);
}
function leesStaat_(id) {
  const db = sheet_('Data'); const rij = rijVan_(db, 'D', String(id)); if (!rij) return null;
  const v = db.getRange(rij, 3, 1, 4).getValues()[0];
  try { return JSON.parse(v.join('')); } catch (e) { return null; }
}
function schrijfStaat_(id, json) {
  if (typeof json !== 'string') json = JSON.stringify(json);
  const db = sheet_('Data'); const N = 45000;
  if (json.length > 4 * N) throw new Error('Voortgang te groot om op te slaan');
  const delen = []; for (let k = 0; k < 4; k++) delen.push(json.slice(k * N, (k + 1) * N));
  const rij = [id, new Date()].concat(delen);
  const i = rijVan_(db, 'D', id);
  if (i) db.getRange(i, 1, 1, 6).setValues([rij]);
  else metSlot_(function () { if (!rijVan_(db, 'D', id)) db.appendRow(rij); });
}
function log_(id, naam, klas, actie, details) { sheet_('Logboek').appendRow([new Date(), id, naam, klas, actie, details]); }
function rndTekst_(n) { const t = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; while (s.length < n) s += t[rndGetal_(32)]; return s; }
function weekId_(d) {
  d = d || new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + ('0' + Math.ceil(((t - y) / 864e5 + 1) / 7)).slice(-2);
}

// =====================================================================
// Samenvoegen van twee staten (zelfde regels als in de app, zie src/core.js mergeStaat)
//  - objecten met een tijdstempel 'u' (leerdoelen, domeinen, foutenbank-items): de nieuwste wint als geheel
//    → beheersing mag dus ook dalen, en een opgeloste fout blijft opgelost
//  - tellers (tijd, aantal, max = hoogst ontgrendeld niveau): grootste wint
//  - lijsten met 'eid' (toetsen, badges): vereniging, ontdubbeld
//  - overige waarden: de staat met de nieuwste 'upd' wint
// =====================================================================
const MAX_VELDEN = { tijd: 1, aantal: 1, goed: 1, max: 1 };
function mergeStaat_(p, q) {
  const xy = (p.upd || 0) <= (q.upd || 0) ? [p, q] : [q, p];   // [oud, nieuw]
  const m = merge_(xy[0], xy[1], '');
  m.upd = Math.max(xy[0].upd || 0, xy[1].upd || 0);
  return m;
}
function merge_(a, b, pad) {
  if (a === undefined || a === null) return b;
  if (b === undefined || b === null) return a;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.concat(b).every(function (x) { return x && typeof x === 'object' && x.eid; })) {
      const seen = {}; const u = [];
      a.concat(b).forEach(function (x) { if (!seen[x.eid]) { seen[x.eid] = 1; u.push(x); } });
      return u.sort(function (x, y) { return (x.tijd || 0) - (y.tijd || 0); });
    }
    if (a.concat(b).every(function (x) { return typeof x === 'string'; })) {
      const u = a.slice(); b.forEach(function (x) { if (u.indexOf(x) < 0) u.push(x); }); return u;
    }
    return b;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    if ('u' in a || 'u' in b) return (a.u || 0) > (b.u || 0) ? a : b;
    const o = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (!(k in o)) o[k] = merge_(a[k], b[k], pad + '.' + k); });
    return o;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    const veld = pad.split('.').pop();
    if (MAX_VELDEN[veld] || pad.indexOf('.week.') === 0 || pad.indexOf('.dag.') === 0) return Math.max(a, b);
  }
  return b;
}

// =====================================================================
// Belastingtest: draai "belastingTest" in de editor. Hij doet 15 keer een opslag zoals een leerling die doet
// (10 antwoorden per keer) en rekent uit hoeveel leerlingen de server tegelijk aankan. Daarna "ruimTestOp".
// =====================================================================
function belastingTest() {
  const n = nieuw_({ naam: 'Belasting Test', klas: CFG.KLASSEN[CFG.KLASSEN.length - 1] }, true);
  const tijden = []; const dom = {};
  for (let k = 0; k < 15; k++) {
    const nu = Date.now(); dom['8.G'] = { b: 40 + k, st: 'oefenen', n: k * 10, l: nu, u: nu };
    const ev = []; for (let j = 0; j < 10; j++) ev.push({ t: 'item', eid: 'bt' + nu + '-' + j, sj: 'TEST|open', ld: 'TEST', vorm: 'open', niv: 8, goed: j % 2 === 0, sec: 20 });
    ev.push({ t: 'fout', eid: 'btf' + nu, niveau: 8, domein: 'S', leerdoel: 'TEST', opgave: 'TEST', type: 'open', trede: 3, gegeven: '1', juist: '2' });
    const t0 = Date.now();
    sync_({ id: n.id, code: n.code, staat: { ver: VER, upd: nu, niv: 8, max: 8, tijd: k * 60, aantal: k * 10, dom: dom, fb: {}, toetsen: [] }, events: ev });
    tijden.push(Date.now() - t0);
  }
  const gem = tijden.slice(1).reduce(function (a, b) { return a + b; }, 0) / (tijden.length - 1);
  // een leerling slaat ongeveer eens per minuut op; het slot wordt maar een klein deel van die tijd gebruikt
  Logger.log('Gemiddeld ' + Math.round(gem) + ' ms per opslag (' + tijden.join(', ') + ').');
  Logger.log('Daarmee kan de server ongeveer ' + Math.floor(60000 / gem * 6) + ' leerlingen tegelijk aan (bij één opslag per minuut per leerling, opslagen lopen grotendeels tegelijk).');
  Logger.log('Testleerling: ' + n.id + '. Draai nu "ruimTestOp" om de testgegevens weg te halen.');
}
function ruimTestOp() {
  verwerkWachtrij_(true);
  const ids = {}; const sp = sheet_('Leerlingen');
  if (sp.getLastRow() > 1) sp.getRange(2, 1, sp.getLastRow() - 1, 2).getValues().forEach(function (x) { if (x[1] === 'Belasting Test') ids[String(x[0])] = 1; });
  ['Leerlingen', 'Data', 'Voortgang', 'Foutenlog', 'Logboek', 'Sjablonen'].forEach(function (naam) {
    const b = sheet_(naam); if (!b || b.getLastRow() < 2) return;
    const v = b.getRange(2, 1, b.getLastRow() - 1, Math.min(5, b.getLastColumn())).getValues();
    for (let i = v.length - 1; i >= 0; i--) if (v[i].some(function (c) { return ids[String(c)] || /^TEST\|/.test(String(c)); })) b.deleteRow(i + 2);
  });
  Logger.log('Testgegevens verwijderd (' + Object.keys(ids).length + ' testleerling(en)).');
}

// =====================================================================
// Testfunctie: draai in de editor om te controleren of alles werkt (maakt een testleerling in de laatste klas)
// =====================================================================
function test() {
  const n = nieuw_({ naam: 'Test Leerling', klas: CFG.KLASSEN[CFG.KLASSEN.length - 1] }, true);
  const staat = { ver: 2, upd: Date.now(), niv: 3, max: 3, tijd: 120, aantal: 5,
    dom: { '3.G': { b: 64, st: 'oefenen', n: 5, l: Date.now(), u: Date.now() } }, fb: {}, toetsen: [] };
  const s = sync_({ id: n.id, code: n.code, staat: staat, events: [
    { t: 'fout', eid: 'test-' + Date.now(), niveau: 3, domein: 'S', leerdoel: 'S3.verlengen', opgave: 'N3-G-012',
      type: 'open', trede: 3, gegeven: '15', juist: '12', zeker: true, fouttype: 'Begripsfout' }] });
  Logger.log(JSON.stringify(s).slice(0, 500));
}
