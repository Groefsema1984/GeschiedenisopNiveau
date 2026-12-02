# Huisstijl Op Niveau (v1, 2 december 2026)

Eén huisstijl voor alle apps van Op Niveau: Rekenen, Taal, Engels, Topo, Geschiedenis, Woordjes en de basissite voor ouders.

**Status:** voorstel, goedgekeurd om mee te bouwen in nieuwe apps (Topo, Engels, Geschiedenis, Woordjes). De live sites van Rekenen, Taal en de basissite zijn nog **niet** omgezet; dat gebeurt pas als Sander het voorstel goedkeurt.

Voorstel met mockups: https://claude.ai/artifact/FPZeP9Q7oapNusYtQPARhc

## De regel in één zin

Kleur alleen in de boven- en onderbanner (en bij een beloning). Alles waar een kind mee werkt is rustig: wit, lichtgrijs en één gedempte vakkleur.

## Inhoud van deze map

| Map / bestand | Waarvoor |
|---|---|
| `op-niveau.css` | Kleuren, letters en onderdelen (banner, oefenbalk, onderbanner, knoppen, kaarten, opgaven, voortgang). Alles begint met `on-`, zodat het niet botst met bestaande code. |
| `fonts/` | Montserrat (koppen, woordmerk) en Lexend (alle lees- en opgavetekst; ontworpen om vlotter te lezen, met gewone cijfers zonder streep door de 0), zelf gehost (geen Google-verbinding nodig, beter voor privacy). |
| `logo/icoon.svg` | Het algemene icoon (afgeronde hoeken). Ook als favicon. |
| `logo/icoon-vierkant.svg`, `icoon-maskable.svg` | Voor iOS (vierkant, iOS rondt zelf af) en Android/PWA (maskable, inhoud in de veilige zone). |
| `logo/woordmerk-<vak>-licht.svg` | Woordmerk met witte tekst, voor op de donkerblauwe banner. |
| `logo/woordmerk-<vak>-donker.svg` | Woordmerk met donkerblauwe tekst, voor op wit. |
| `logo/golfpijl.svg` | De golvende pijl als decoratie rechts in de bovenbanner. |
| `logo/draad.svg` | Het dunne vierkleurenlijntje bovenaan de onderbanner. |
| `logo/kaart-nederland.svg` | Het kaartje achter Topo. |
| `logo/png/` | Alle iconen en woordmerken als PNG, plus `og-<vak>.png` (1200×630) voor Google en social media. |
| `voorbeeld.html` | Werkend voorbeeld van een app-pagina. Open in de browser; met de knopjes wissel je van vak. |

Vakken met een woordmerk: `algemeen` (alleen "Op Niveau"), `onderwijs`, `rekenen`, `taal`, `engels`, `topo`, `geschiedenis`, `woordjes`.

## Gebruiken in een nieuwe app

1. Kopieer deze hele map als `huisstijl/` in de repo.
2. In `index.html`:
   ```html
   <html lang="nl" data-vak="topo">
   <link rel="stylesheet" href="huisstijl/op-niveau.css">
   <link rel="icon" href="huisstijl/logo/icoon.svg" type="image/svg+xml">
   <link rel="apple-touch-icon" href="huisstijl/logo/png/icoon-vierkant-180.png">
   <meta name="theme-color" content="#0C1D48">
   <meta property="og:image" content="https://<domein>/huisstijl/logo/png/og-topo.png">
   <body class="on-body">
   ```
3. Manifest (PWA):
   ```json
   "background_color": "#0C1D48", "theme_color": "#0C1D48",
   "icons": [
     {"src": "huisstijl/logo/png/icoon-192.png", "sizes": "192x192", "type": "image/png"},
     {"src": "huisstijl/logo/png/icoon-512.png", "sizes": "512x512", "type": "image/png"},
     {"src": "huisstijl/logo/png/icoon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
     {"src": "huisstijl/logo/png/icoon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
   ]
   ```
4. Gebruik de woordmerken als `<img>` (niet inline plakken: de SVG's gebruiken dezelfde id's voor hun kleurverloop).

## Opbouw van een scherm

- **Bovenbanner** `header.on-banner.on-raster` met `img.on-golf` (golfpijl), `.on-balk` (woordmerk, tabs `.on-tab`, rechts `.on-rechts`). Eén oranje actieknop `.on-knop-actie` (Verder oefenen / Aanmelden).
- **Tijdens het oefenen** geen grote banner, maar `.on-oefenbalk` (woordmerk + Stoppen) met `.on-voortgang` eronder.
- **Inhoud** op `--on-bg`, vlakken `.on-kaart`, knoppen `.on-knop-vak` (in de vakkleur) of `.on-knop-rand`.
- **Opgave** `.on-opgave`, antwoorden `.on-optie` (+ `.gekozen`, `.goed`, `.fout`), uitleg na een fout `.on-uitleg`.
- **Beloning** (toets gehaald, badge) `.on-feest`: hier mogen de logokleuren weer.
- **Onderbanner** `footer.on-onder > .on-in`, met woordmerk `algemeen-licht`.

## Kleuren

| Rol | Kleur |
|---|---|
| Nachtblauw (banners) | `#0C1D48` → `#16307A` |
| Oranje (actieknop, Rekenen in banner) | `#F28C28` |
| Geel | `#F7C948` |
| Turkoois | `#22B8A7` |
| Paars | `#7B55D6` |
| Ondergrond / vlak / tekst | `#F5F6F9` / `#FFFFFF` / `#17213C` |

| Vak | Op wit (knoppen, koppen) | Op nachtblauw (banner) |
|---|---|---|
| Rekenen | `#C8651A` | `#F28C28` |
| Taal | `#127F76` | `#22B8A7` |
| Engels | `#6544B8` | `#A98BF0` |
| Topo | `#9A6B00` | `#F7C948` |
| Geschiedenis | `#8A4B2A` | `#E39A6B` |
| Woordjes | `#2F6FB3` | `#7FB0E6` |

Rekenen houdt binnen het vak de vier domeinkleuren (Getallen, Verhoudingen, Meten, Verbanden), maar gedempt: `#C8651A`, `#1F6FA8`, `#2E7D4F`, `#6544B8`.

## Gekozen standaarden (Sander kan ze nog wijzigen)

1. Taal wordt **turkoois** (was blauw), zodat de vier hoofdvakken de vier logokleuren hebben.
2. Topo krijgt het **kaartje van Nederland** achter de naam; de wereldbol alleen binnen de app bij Europa en Wereld.
3. Het overkoepelende merk heet **Op Niveau** (woordmerk `algemeen`). `onderwijs` bestaat als reserve voor onderwijsopniveau.nl.
4. Scholen met eigen pagina (zoals /dekerkuil) houden hun **eigen kleur in de bovenbanner**, met "Op Niveau" klein in de onderbanner. De lesomgeving is voor iedereen gelijk.
5. Geen tekst in het app-icoon: de naam staat eronder op het beginscherm.

## Niet doen

- Geen felle logokleuren als achtergrond van vlakken, opgaven of tabellen.
- Niet meer dan één oranje actieknop per scherm.
- Geen Sanders naam; altijd "Op Niveau".
- Het oude Raleway-lettertype niet mengen met deze letters.
