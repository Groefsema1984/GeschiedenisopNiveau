# Bronnen van de witte lijst (meldwoorden.txt)

Gebruikt voor het getypte antwoord bij een melding "Er zijn meer goede antwoorden" (keuring 16 en privacy 19, 25-12-2026).
Opnieuw maken: `python3 tools/meldwoorden/maak.py` (en met `--vakken` de vakwoorden uit de lesstof).

| Bestand | Bron | Licentie |
|---|---|---|
| bron/opentaal-wordlist.txt.gz | OpenTaal, wordlist.txt (github.com/OpenTaal/opentaal-wordlist) | BSD / CC BY 3.0, zie LICENSE-opentaal.txt |
| bron/engels-word-list.txt.gz | npm-pakket word-list 4.1.0 (SCOWL) | MIT, zie LICENSE-word-list |
| bron/voornamen-zxcvbn.txt | npm-pakketten @zxcvbn-ts/language-nl-be en @zxcvbn-ts/language-en (voornamen) | MIT |
| bron/veelgebruikt-zxcvbn-nl.json | @zxcvbn-ts/language-nl-be, commonWords (OpenSubtitles) | MIT / ODC-BY |
| bron/bag-woonplaatsen.txt | BAG woonplaatsen via PDOK (service.pdok.nl) | CC0 |
| bron/familienamen.txt.gz | Nederlandse familienamenbank (Meertens), via github.com/bartbroere/namenlijsten | alleen gebruikt om achternamen uit de vakwoorden te halen |
| bron/voornamen-extra.txt | eigen aanvulling | - |
| bron/vakwoorden.txt | woorden uit de lesstof van de vakken (Romeinen, Brabanders) | - |
| invoer-16.tsv | invoerset van thread 16 (Onderwijskwaliteit) voor de CI | - |
