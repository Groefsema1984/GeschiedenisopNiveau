# opentaal-woorden.txt.gz

Nederlandse woordenlijst (woorden van 4+ letters, kleine letters). Bron: het npm-pakket
`an-array-of-dutch-words` (https://github.com/evanzummeren/an-array-of-dutch-words, MIT), afgeleid van de
woordenlijst van OpenTaal (opentaal.org). Daaruit zijn de woorden weggelaten die de spellingcontrole van
LanguageTool (de Nederlandse lijst uit tools/taalcheck) niet kent (17-12-2026: 158.892 -> 156.797 woorden).

`src/build.py` haalt hieruit alleen de bestaande woorden zonder accent of trema die één letter anders zijn dan een
woord uit de app, of twee letters omgedraaid, met dezelfde eerste letter (ECHTWOORDEN; 17-12-2026 ronde 14:
N&T 4.460, Geschiedenis 6.066). De nakijkmotor rekent zo'n tikfout dan niet goed, omdat de invoer zelf een
bestaand Nederlands woord is (kurk/kruk, vlucht/vrucht, keizer/kiezer). Niet bij namen en niet bij een letter erbij
of eraf (dat zijn vaak verbuigingen of zeldzame woorden).

## Licentie an-array-of-dutch-words

MIT License

Copyright (c) the an-array-of-dutch-words contributors (fork of an-array-of-english-words by Zeke Sikelianos)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of
the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
IN THE SOFTWARE.
