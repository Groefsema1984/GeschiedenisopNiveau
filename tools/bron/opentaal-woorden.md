# opentaal-woorden.txt.gz

Nederlandse woordenlijst (woorden van 4+ letters, kleine letters), uit het npm-pakket
`an-array-of-dutch-words` (MIT), dat is afgeleid van de woordenlijst van OpenTaal (opentaal.org).

`src/build.py` haalt hieruit alleen de echte woorden die één letter verschillen van een woord uit de app
(ECHTWOORDEN, ongeveer 6.000). De nakijkmotor rekent een tikfout dan niet goed als de invoer zelf een
bestaand Nederlands woord is (kurk/kruk, vlucht/vrucht, keizer/kiezer).
