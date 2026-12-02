# Taal op Niveau

Eén adaptieve leerlijn Nederlands zonder klasgrenzen, van groep 3 tot vwo-eindniveau. Een losse app, het zusje van Rekenen op Niveau: dezelfde
opbouw, dezelfde motor (adaptief oefenen, foutenbank, herhaalplanning, instaptoets, niveautoets, docentenscherm, ouders,
offline wachtrij, itemanalyse) en dezelfde huisstijl. Twaalf niveaus, vier domeinen:
**Lezen en luisteren** (zakelijke teksten, schema's en grafieken, fictie en literatuur, luisterfragmenten), **Woordenschat**, **Spelling** en **Grammatica, schrijven en spreken**.

| Niveau | Doelgroep | Referentie |
|---|---|---|
| 1–4 | groep 3 t/m 6 | kerndoelen groep 3–6 |
| 5 | groep 7 | 1F |
| 6 | groep 8 | 2F (streefniveau) |
| 7–9 | vwo 1–3 (havo één, vmbo twee niveaus lager) | 2F, op weg naar 3F |
| 10–11 | vwo 4–5 | 3F (eindniveau havo = niveau 11) |
| 12 | vwo 6 | 4F |

Doel per schooltype: vmbo tot niveau 8 (2F), havo tot niveau 11 (3F), vwo tot niveau 12 (4F).

- **App:** `index.html` met de app-code in `app.<bouwcode>.js`, allebei gebouwd uit `src/` met `python3 src/build.py` (commit ze samen; de bouw ruimt oude app-bestanden op)
- **Vragenbank:** `src/inhoud/` (lezen, luisteren, schema's, fictie, woordenschat, spelling, grammatica, schrijven en spreken; 327 leerdoelen, 60 leesteksten)
- **Server:** `server/Code.gs` (eigen Google Apps Script + eigen Google Sheet; zie [HANDLEIDING-DOCENT.md](HANDLEIDING-DOCENT.md))
- **Controle van alle opgaven:** `node tools/controleer.js`
- **Dekking van het referentiekader:** `node tools/dekking.js` maakt [DEKKING.md](DEKKING.md)
- **Generale repetitie op de iPad:** [TESTLIJST.md](TESTLIJST.md)
- **Test van de server zonder Google:** `node tools/servertest.js`
- **Test van de app in de browser:** `python3 -m http.server 8765` (in de map van de repo) en dan `node tools/apptest.js`
- **Automatisch:** deze controles draaien bij elke wijziging op GitHub (`.github/workflows/controle.yml`)
- **Wetenschappelijke onderbouwing:** [VERANTWOORDING.md](VERANTWOORDING.md)

Live (zodra GitHub Pages aanstaat): `https://groefsema1984.github.io/taalopniveau/`.
Zonder server-URL draait de app in testmodus (alles blijft op het apparaat). De server-URL zet je bij het bouwen:
`ENDPOINT=https://script.google.com/macros/s/.../exec python3 src/build.py`.

Taal op Niveau gebruikt eigen opslagsleutels (`taalniveau-…`) en een eigen service worker met eigen caches (`ton-…`), zodat
het naast Rekenen op Niveau op hetzelfde domein (github.io) kan draaien zonder dat de apps elkaars gegevens raken.

## Eigendom
© 2026 Op Niveau. Alle rechten voorbehouden. Zie [LICENSE](LICENSE).
