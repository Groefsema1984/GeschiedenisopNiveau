# Geschiedenis op Niveau

Eén adaptieve leerlijn geschiedenis van groep 5 tot en met klas 3, gebouwd op de **tien tijdvakken** en de **Canon van Nederland**
(50 vensters, versie 2020). Een losse app van Op Niveau, het zusje van Rekenen en Taal op Niveau: dezelfde motor (adaptief oefenen,
foutenbank, herhaalplanning, instaptoets, niveautoets, docentenscherm, ouders, offline wachtrij) en de huisstijl Op Niveau v1.

Blauwdruk: https://claude.ai/artifact/JwxfbvexTg57DwPJSWTDaM

| Niveau | Doelgroep | Inhoud |
|---|---|---|
| 1–2 | groep 5 | tijdvak 1–3, tijdsbesef (eeuwen, voor/na Christus) |
| 3–4 | groep 6 | tijdvak 4–5 |
| 5–6 | groep 7 | tijdvak 6–8 |
| 7–8 | groep 8 | tijdvak 9–10, niveau 8 = de hele tijdlijn |
| 9–11 | klas 1–3 | opnieuw door de tijdvakken, nu met de kenmerkende aspecten (SLO onderbouw) |
| 12 | klas 3 havo/vwo | alle tijdvakken en kenmerkende aspecten door elkaar |

Doel per schooltype: vmbo tot niveau 11, havo en vwo tot niveau 12.

Zes domeinen: **Tijd** (eeuwen, ordenen, rekenen met jaartallen, perioden), **Tijdvakken**, **Canon van Nederland**,
**Begrippen**, **Bronnen** (inhoud, maker, betrouwbaarheid, feit en mening) en **Verbanden** (oorzaak en gevolg, verandering, toen en nu).

Het dashboard toont **de tijdlijn die volloopt**: tien balken (één per tijdvak) en een bolletje per canonvenster. Een tijdvak is
beheerst bij 80%. Vanuit de tijdlijn opent elk tijdvak een eigen scherm met de kenmerken, de kenmerkende aspecten (klas 1–3)
en de vensters, en kun je per tijdvak oefenen.

- **App:** `index.html` met de app-code in `app.<bouwcode>.js`, allebei gebouwd uit `src/` met `python3 src/build.py` (commit ze samen; de bouw ruimt oude app-bestanden op)
- **Vragenbank:** `src/inhoud/` (`g0-data.js` tijdvakken, canon en kenmerkende aspecten; `g1-tijd.js`; `g2-tijdvakken-canon.js`; `g3-bronnen-verbanden.js`), 345 leerdoelen
- **Tijdlijn:** `src/tijdlijn.js`
- **Huisstijl:** `huisstijl/` (Op Niveau v1) en `src/huisstijl-app.css` (koppelt de app aan de huisstijl)
- **Server:** `server/Code.gs` (eigen Google Apps Script + eigen Google Sheet, zelfde opzet als Taal op Niveau)
- **Controle van alle opgaven:** `node tools/controleer.js`
- **Dekking van tijdvakken, canon en kenmerkende aspecten:** `node tools/dekking.js` maakt [DEKKING.md](DEKKING.md)
- **Test van de server zonder Google:** `node tools/servertest.js` en `node tools/beveiligingstest.js`
- **Test van de app in de browser:** `python3 -m http.server 8765` (in de map van de repo) en dan `node tools/apptest.js` (en installtest, xsstest, contacttest, voorpaginatest, vormtest)
- **Automatisch:** deze controles draaien bij elke wijziging op GitHub (`.github/workflows/controle.yml`)

Zonder server-URL draait de app in testmodus (alles blijft op het apparaat). De server-URL zet je bij het bouwen:
`ENDPOINT=https://script.google.com/macros/s/.../exec python3 src/build.py`, of vul `TON_SERVER` in `src/core.js` in.

Geschiedenis op Niveau gebruikt eigen opslagsleutels (`gesniveau-…`) en een eigen service worker met eigen caches (`gon-…`), zodat
het naast de andere apps op hetzelfde domein kan draaien zonder dat de apps elkaars gegevens raken.

## Mijn regio en Op stap (regiocanons)

Naast de landelijke canon heeft bijna elke streek een eigen canon op [canonvannederland.nl/nl/regiocanons](https://www.canonvannederland.nl/nl/regiocanons).

- **Alle regio's:** `src/inhoud/g5-regio.js` bevat alle 12 provincies en het Caribisch gebied met hun regiocanons (bronlinks).
- **Uitgewerkt:** de Canon van Alkmaar (`src/inhoud/g6-regio-alkmaar.js` en `g6b-regio-alkmaar-2.js`): alle 40 vensters met een les voor jong en oud, vragen,
  opdrachten op de plek per leeftijd (6–8, 8–10, 10–12, 12–15 en 15–18 jaar) en een uitje voor de klas.
- **Ook uitgewerkt:** Zuid-Holland: de Canon van Rotterdam (`g6-regio-rotterdam.js` en `g6b-regio-rotterdam-2.js`), alle 52 vensters.
- **Ook uitgewerkt:** Utrecht: de Canon van de stad Utrecht (`g6-regio-utrecht.js`, `g6b-regio-utrecht-2.js` en `g6c-regio-utrecht-3.js`), alle 50 vensters. In de lijst van provincie Utrecht staan nu ook de Utrechtse canon in de klas, de Regenboogcanon en de Canon van Leidsche Rijn; Zuid-Holland kreeg tien canons erbij.
- **Ook uitgewerkt:** Gelderland: De Gelderse canon (`g6-regio-gelderland.js` t/m `g6d-regio-gelderland-4.js`), alle 50 vensters.
- **Ook uitgewerkt:** Noord-Brabant: de Canon van ’s-Hertogenbosch (`g6-regio-den-bosch.js` t/m `g6c-regio-den-bosch-3.js`), alle 37 vensters.
- **Ook uitgewerkt:** Limburg: De Nieuwe Canon van Limburg (`g6-regio-limburg.js` t/m `g6e-regio-limburg-5.js`), alle 54 vensters.
- **Ook uitgewerkt:** Zeeland: De Zeeuwse Canon (`g6-regio-zeeland.js` t/m `g6d-regio-zeeland-4.js`), alle 50 vensters; de vensters staan op zeeuwseankers.nl.
- **Ook uitgewerkt:** Friesland: de Fryske Kanon (`g6-regio-fryslan.js` t/m `g6d-regio-fryslan-4.js`), alle 41 vensters; wij gebruiken de Nederlandse titels van deze tweetalige canon.
- **Ook uitgewerkt:** Groningen: de Canon van Groningen (`g6-regio-groningen.js` t/m `g6d-regio-groningen-4.js`), alle 41 vensters.
- **Ook uitgewerkt:** Drenthe: de Onderwijscanon van Drenthe (po) (`g6-regio-drenthe.js` t/m `g6d-regio-drenthe-4.js`), alle 50 vensters.
- **Ook uitgewerkt:** Overijssel: de Canon van Overijssel (`g6-regio-overijssel.js` t/m `g6d-regio-overijssel-4.js`), alle 50 vensters.
- **Ook uitgewerkt:** Flevoland: de Canon van Flevoland (`g6-regio-flevoland.js` en `g6b-regio-flevoland-2.js`), alle 16 vensters.
- **Ook uitgewerkt:** Curaçao: de Canon van Curaçao (`g6-regio-curacao.js` t/m `g6d-regio-curacao-4.js`), alle 50 vensters.
- **Ook uitgewerkt:** Noord-Holland: de Onderwijscanon West-Friesland (`g6-regio-west-friesland.js`), alle 10 vensters.
- **Ook uitgewerkt:** Noord-Holland: de Canon van West-Friesland (`g6b-regio-west-friesland-canon.js` en `g6c-…-2.js`), alle 29 vensters; de Canon van Kennemerland (`g6-regio-kennemerland.js` en `g6b-…-2.js`), alle 27 vensters.
- **Ook uitgewerkt:** Noord-Holland: de Canon van de Noordkop (`g6-regio-noordkop.js` en `g6b-…-2.js`), alle 29 vensters; de Onderwijscanon van de Noordkop (`g6c-regio-onderwijscanon-noordkop.js`), alle 10 vensters, overgenomen uit de Canon van de Noordkop.
- **Ook uitgewerkt:** Noord-Holland: de Canon van Hollands Kroon (`g6-regio-hollands-kroon.js` en `g6b-…-2.js`), alle 30 vensters.
- **Ook uitgewerkt:** Noord-Holland: de Canon van Haarlem (`g6-regio-haarlem.js` en `g6b-…-2.js`), alle 21 vensters; de Onderwijscanon van Kennemerland (`g6c-regio-onderwijscanon-kennemerland.js`), alle 10 vensters, overgenomen uit de Canon van Kennemerland.
- **Ook uitgewerkt:** Noord-Holland: de Canon van Velsen (`g6-regio-velsen.js` en `g6b-…-2.js`), alle 26 vensters; de Onderwijscanon Velsen (`g6c-regio-onderwijscanon-velsen.js`), alle 7 vensters, overgenomen uit de Canon van Velsen.
- **Ook uitgewerkt:** Noord-Holland: Canon van Waterland (23 vensters) en Onderwijscanon Waterland (10 vensters, uitgewerkt met de vensters uit de Canon van Waterland).
- **Ook uitgewerkt:** Noord-Holland: Canon van de Zaanstreek (27 vensters) en Onderwijscanon Zaanstreek (10 vensters, uitgewerkt met de vensters uit de Canon van de Zaanstreek).
- **Ook uitgewerkt:** Noord-Holland: Canon van Amstelland en de Meerlanden (24 vensters) en Onderwijscanon Amstelland en de Meerlanden (10 vensters, uitgewerkt met de vensters uit de Canon van Amstelland en de Meerlanden).
- **Ook uitgewerkt:** Noord-Holland: Canon van Diemen (28 vensters) en Onderwijscanon van Diemen (10 vensters, uitgewerkt met de vensters uit de Canon van Diemen)
- **Ook uitgewerkt:** Noord-Holland: Onderwijscanon van Gooi en Vechtstreek (10 vensters)
- **Ook uitgewerkt:** Noord-Holland: Canon van Heemstede en Bennebroek (22 vensters)
- **Ook uitgewerkt:** Noord-Holland: Canon van Huizen (30 vensters)
- **Ook uitgewerkt:** Noord-Holland: Onderwijscanon van Amsterdam (48 vensters)
- **Ook uitgewerkt:** Noord-Holland: Canon van de Noord-Hollandse archeologie (11 vensters, meeste op huisvanhilde.nl)
- **Ook uitgewerkt:** Noord-Holland: Canon van de Zijpe (40 vensters, op zijpermuseum.nl)
- **Ook uitgewerkt:** Drenthe: Onderwijscanon van Drenthe (vo) (50 vensters, zelfde vensters als de po-canon)
- **Ook uitgewerkt:** Friesland: Canon van Leeuwarden (25 vensters)
- **Ook uitgewerkt:** Friesland: Canon van Ameland (31 vensters)
- **Ook uitgewerkt:** Drenthe: Canon van Borger-Odoorn, groep 7 en 8 en groep 5 en 6 (19 vensters, dezelfde uitwerking)
- **Ook uitgewerkt:** Drenthe: Canon van Coevorden (19 vensters)
- **Ook uitgewerkt:** Drenthe: Canon van Hoogeveen (33 vensters)
- **Ook uitgewerkt:** Drenthe: Canon van Meppel (15 vensters)
- **Ook uitgewerkt:** Drenthe: Canon van Noordenveld (21 vensters)
- **Ook uitgewerkt:** Drenthe: Canon van Tynaarlo (20 vensters)
- **Ook uitgewerkt:** Drenthe: Canon van Zuidwolde (20 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Arnhem (39 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Barneveld (15 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Buren (50 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Culemborg (50 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Doetinchem (45 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Ede (21 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Ermelo (50 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Groesbeek (50 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Harderwijk (47 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Hattem (27 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Lingewaard (35 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Lochem (47 vensters)
- **Ook uitgewerkt:** Gelderland: Verhaal tussen Maas en Waal (48 vensters)
- **Ook uitgewerkt:** Gelderland: Nijkerk (50 vensters)
- **Ook uitgewerkt:** Gelderland: Nijmegen (50 vensters)
- **Ook uitgewerkt:** Gelderland: Putten (40 vensters)
- **Ook uitgewerkt:** Gelderland: Rheden (40 vensters)
- **Ook uitgewerkt:** Gelderland: Ruurlo (43 vensters)
- **Ook uitgewerkt:** Gelderland: West Betuwe (50 vensters)
- **Ook uitgewerkt:** Groningen: Onderwijscanon van Groningen (25 vensters)
- **Ook uitgewerkt:** Groningen: Canon van het Oldambt (21 vensters)
- **Ook uitgewerkt:** Groningen: Canon van het Westerkwartier (30 vensters)
- **Ook uitgewerkt:** Groningen: Onderwijscanon van het Westerkwartier (37 vensters, venster 0 tot en met 36)
- **Ook uitgewerkt:** Groningen: Canon van Westerwolde (46 vensters)
- **Ook uitgewerkt:** Groningen: Onderwijscanon van Westerwolde (8 vensters)
- **Ook uitgewerkt:** Limburg: Canon van Gennep (27 vensters)
- **Ook uitgewerkt:** Gelderland: Canon van Tiel (50 vensters)
- **Ook uitgewerkt:** Overijssel: Canon van Overijssel in de klas (10 vensters)
- **Ook uitgewerkt:** Zeeland: Vensters op Zeeuws erfgoed (6 vensters)
- **Ook uitgewerkt:** Zeeland: Canon van Vlissingen (25 vensters)
- **Ook uitgewerkt:** Overijssel: Canon van het Land van Vollenhove (44 vensters)
- **Ook uitgewerkt:** Utrecht: Regenboogcanon van Utrecht (13 vensters)
- **Ook uitgewerkt:** Utrecht: Canon van Utrecht Noordwest (23 vensters)
- **Ook uitgewerkt:** Utrecht: Canon van Eemland (31 vensters)
- **Ook uitgewerkt:** Utrecht: Canon van Utrecht Zuidwest (23 vensters)
- **Ook uitgewerkt:** Utrecht: Canon van Utrecht Zuidoost (26 vensters)
- **Ook uitgewerkt:** Utrecht: Utrechtse canon in de klas (23 vensters)
- **Ook uitgewerkt:** Utrecht: Canon van Leidsche Rijn (48 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Blikken op Brabant (34 vensters)
- **Ook uitgewerkt:** Noord-Brabant: De Canon van Lammers (27 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Altena (56 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Oost-, West- en Middelbeers (9 vensters) en Canon van Best (20 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Eindhoven (26 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Gemert-Bakel (21 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Gilze en Rijen (20 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Grave (50 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van het Bossche water (33 vensters)
- **Ook uitgewerkt:** Noord-Brabant: Canon van Hilvarenbeek (45 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Hoeven (50 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van De Kempen (50 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Meierijstad (55 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Tachtigjarige Oorlog en boerenverdriet in de Meierij (35 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Nuenen, Gerwen en Nederwetten (48 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Rosmalen e.o. (40 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Waalre (36 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Waalwijk (30 vensters).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Oirschot (26 vensters, op canonvanoirschot.nl).
- **Ook uitgewerkt:** Noord-Brabant: Canon van Moerdijk (48 vensters, op canonvanmoerdijk.nl).
- **Ook uitgewerkt:** Zuid-Holland: Canon van Zuid-Holland (50 vensters).
  Vensters met een eigen adres op de canonsite (`/nl/page/<nummer>/<naam>`) krijgen het veld `url`. Jaren voor Christus zijn negatief (`j:-8000`).
- **Leerdoelen:** `src/inhoud/g7-regio-leerdoelen.js` maakt per uitgewerkt venster een leerdoel (`G.<canon>.<nr>`). Ze staan niet in `LDS`:
  ze tellen niet mee voor de domeinen en toetsen, want niet elke school heeft dezelfde regio. Oefenen gaat via de modus `regio`.
- **Schermen:** `src/regio.js`: Mijn regio (leerling), werkblad om te printen, lesbrief en uitje (docent), de regio per klas (klasinstelling,
  nooit per leerling) en **Op stap** (`#opstap`): stadsopdrachten voor ouders zonder account. Er gaat niets naar een server.
- **Een nieuwe regio uitwerken:** maak een bestand zoals `g6-regio-alkmaar.js` (zelfde velden), schrijf alles in eigen woorden op basis
  van de feiten, link elk venster als bron en loop de nakijklijst uit KWALITEIT.md na. Test: `node tools/regiotest.js`.
- **Auteursrecht:** teksten en beelden van de regiocanons zijn van de makers. Neem niets over; schrijf zelf en verwijs naar het venster.

## Bronnen

- Canon van Nederland (herziene versie 2020), canonvannederland.nl
- SLO, Tijdvakken en kenmerkende aspecten onderbouw havo/vwo en vmbo
- Kerndoelen primair onderwijs (52 en 53) en onderbouw vo (36 en 37); de conceptkerndoelen mens en maatschappij (SLO, 2024) als label

## Eigendom
© 2026 Op Niveau. Alle rechten voorbehouden. Zie [LICENSE](LICENSE).
