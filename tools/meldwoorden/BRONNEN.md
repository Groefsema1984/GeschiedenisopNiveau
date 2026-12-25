# Bronnen van de witte lijst (meldwoorden.txt)

Gebruikt voor het getypte antwoord bij een melding "Er zijn meer goede antwoorden" (keuring 16 en privacy 19, ronde 3, 25-12-2026).

Elk vak heeft een eigen lijst: alleen de woorden uit de lesstof van dat vak (vragen, opties, uitleg, lessen), in kleine letters.
Er zit geen algemene woordenlijst meer in. Opnieuw maken (vanuit RekenenopNiveau, met de vakken naast elkaar uitgecheckt):

```
python3 tools/meldwoorden/maak.py rekenen=. taal=../TaalopNiveau engels=../EngelsopNiveau natuur=../NatuurenTechniekopNiveau \
  burgerschap=../BurgerschapopNiveau geschiedenis=../GeschiedenisopNiveau verkeer=../VerkeeropNiveau
```

Dat schrijft `meldwoorden.txt` in elk vak en `platform/supabase/functions/_shared/meldwoorden.js` (de server).
Daarna in elk vak de bundel opnieuw bouwen en de tests draaien.

| Bestand | Bron | Licentie |
|---|---|---|
| bron/voornamen-zxcvbn.txt | npm-pakketten @zxcvbn-ts/language-nl-be en @zxcvbn-ts/language-en (voornamen) | MIT |
| bron/voornamen-extra.txt | eigen aanvulling | - |
| bron/bag-woonplaatsen.txt | BAG woonplaatsen via PDOK (service.pdok.nl) | CC0 |
| invoer-r3.tsv | invoerset voor de CI, uit de keuringen van thread 16 (ronde 1 en 2) | - |

Voornamen en woonplaatsen staan alleen in de lijst als ze zelf in een zin van de lesstof staan (een roos, de bergen),
nooit via een vorm of samenstelling. In Geschiedenis en Verkeer gaat een woord dat vaker met een hoofdletter staat
(Willem, Alkmaar) er helemaal uit. Wat dan nog doorkomt, ziet de beheerder pas als hetzelfde antwoord bij dezelfde vraag
minstens 3 keer is gemeld (k-anonimiteit).
