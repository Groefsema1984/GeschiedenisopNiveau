// Nakijken (verzoek 25-12): een getal in woorden telt bij een getalvraag (vijf = 5, five = 5), en bij een kringloop
// (volgorde met kring:true) telt elke draaiing. Draai: node tools/getalwoordtest.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const core = fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8'), vraag = fs.readFileSync(path.join(__dirname, '..', 'src', 'vraag.js'), 'utf8');
let fouten = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fouten++ };
const c = {}; vm.createContext(c); vm.runInContext(core.slice(core.indexOf('// ---------- Getallen in woorden')) + ';this.g=getalGelijk;this.k=kringRotaties', c);
const goed = [['vijf', '5'], ['Five', '5'], ['de vijf', '5'], ['vijf jaar', '5 jaar'], ['eenentwintig', '21'], ['tweeëntwintig', '22'], ['twenty-one', '21'], ['honderd', '100'],
  ['honderdvijf', '105'], ['tweehonderdvijfendertig', '235'], ['a hundred', '100'], ['one hundred and five', '105'], ['duizend', '1000'], ['een', '1'], ['achtentachtig', '88'], ['twaalfhonderd', '1200'], ['eleven hundred', '1100'], ['one hundred one', '101']];
const fout = [['vijf', '5 jaar'], ['zes', '7'], ['5', 'vijf'], ['hoi', '5'], ['vijf', '5,5'], ['vijftig', '15'], ['one one', '2'], ['twenty twenty', '40'], ['vijf vijf', '10']];
ok(goed.every(([x, g]) => c.g(x, g, {}, 'Hoeveel?')), 'getal in woorden telt goed: ' + goed.map(x => x[0] + '=' + x[1]).join(', '));
ok(fout.every(([x, g]) => !c.g(x, g, {}, 'Hoeveel?')), 'blijft fout: ' + fout.map(x => x[0] + '≠' + x[1]).join(', ') + ' (een woord als goed antwoord telt niet als cijfer)');
ok(!c.g('vijf', '5', {}, 'Schrijf het getal in letters.') && !c.g('vijf', '5', { streng: true }, 'Hoeveel?'), 'niet bij een vraag om letters en niet bij ld.streng');
ok(JSON.stringify(c.k(4)) === '[[0,1,2,3],[1,2,3,0],[2,3,0,1],[3,0,1,2]]', 'kringloop: elke draaiing van de volgorde');
ok(/it\.kring=!!g\.kring;/.test(vraag) && /concat\(it\.kring\?kringRotaties\(it\.stappen\.length\):\[\]\)/.test(vraag) || !/vorm==='volgorde'\)\{ const g=ld\.volg/.test(vraag), 'kring:true uit ld.volg telt mee bij het nakijken');
ok(!/\/\/[^\n]*goed=ok\.some/.test(vraag), 'het nakijken van een volgorde staat niet achter een commentaar');
ok(vraag.split('\n').filter(l => /getalUitWoord\(|getalGelijk\(|kringRotaties\(/.test(l)).every(l => !/\/\/[^\n]*[=;]/.test(l.replace(/https?:\/\//g, ''))), 'geen //-commentaar op een regel met nakijkcode (dat zette eerder faded2 en sab uit)');
ok(/it\.fig = ld\.fig&&vorm!=='volgorde'&&vorm!=='koppel'\?ld\.fig\(v\):''/.test(vraag), 'het plaatje van de vraag staat niet bij een tijdlijn of koppelvraag');
ok(/getalGelijk\(gegeven,|getalUitWoord\(\$\('#antw'\)\.value\)/.test(vraag), 'het nakijken van een open vraag gebruikt het getal in woorden');
console.log(fouten ? fouten + ' fout(en)' : 'Getal in woorden en kringloop werken'); process.exit(fouten ? 1 : 0);
