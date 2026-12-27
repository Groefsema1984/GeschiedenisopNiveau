// Keuzeletters botsen niet met letters in het plaatje, een tabel of de keuzes (keuring 16, 27-12)
const fs=require('fs'), path=require('path');
const s=fs.readFileSync(path.join(__dirname,'..','src','vraag.js'),'utf8'); const i=s.indexOf('function keuzeLabels(');
if(i<0){ console.log('✗ keuzeLabels ontbreekt'); process.exit(1) } const f=new Function(s.slice(i, s.indexOf('\n}\n',i)+3)+'; return keuzeLabels;')();
let fout=0; const t=(h,o,v,w)=>{ const r=f(h,o); if(r!==v) fout++; console.log((r===v?'✓ ':'✗ ')+w+' -> '+r) };
t('<p>Hoeveel is 3+4?</p>',[{t:'7'},{t:'8'}],'ABCDEF','gewone vraag: letters');
t('<svg><text x="1">B</text></svg>',[{t:'longen'}],'123456','letter in de tekening: cijfers');
t('<table><tr><td>Potje A</td><td>donker</td></tr><tr><td>B</td></tr></table>',[{t:'B'},{t:'C'}],'123456','letter in een tabel (potje A/B/C): cijfers');
t('<p>Welke toren is het laagst?</p>',[{t:'Toren C'},{t:'Toren A'},{t:'Toren B'}],'123456','keuzes met een letter (Toren C): cijfers');
t('<p>Welk woord?</p>',[{t:'Appel'},{t:'Banaan'}],'ABCDEF','woorden met hoofdletter zijn geen losse letter');
t('<p>Kies</p>',[{t:'Een auto'},{t:'Twee B'}],'123456','woord + losse letter telt als letter');
t('<table><tr><td>Amsterdam</td></tr></table>',[{t:'x'}],'ABCDEF','tabel zonder losse letter: letters');
t('<p>Welk standpunt past bij de VVD?</p><p>Standpunt A: lagere belasting.</p>',[{t:'Standpunt A'},{t:'Standpunt B'}],'123456','Standpunt A/B: cijfers');
t('<p>Lees Tekst A en Tekst B.</p>',[{t:'In tekst A staat een mening.'},{t:'Allebei'}],'123456','Tekst A in de vraag: cijfers');
t('<p>Welke klopt?</p>',[{t:'B, want die is groter'},{t:'C, want die is kleiner'}],'123456','keuze begint met losse letter (B, want): cijfers');
t('<p>Welke klopt?</p>',[{t:'Alleen A klopt'},{t:'Allebei kloppen'}],'123456','Alleen A klopt: cijfers');
t('<p>Land C heeft de hoogste belasting.</p>',[{t:'Ja'},{t:'Nee'}],'123456','Land C in de vraag: cijfers');
t('<p>A: Ik vind het leuk. B: Ik niet.</p>',[{t:'Ja'},{t:'Nee'}],'123456','A: in de vraag: cijfers');
t('<p>Who is speaking?</p>',[{t:'Speaker A'},{t:'Speaker B'}],'123456','Speaker A (Engels): cijfers');
t('<p>Choose the right sentence.</p>',[{t:'A dog is barking.'},{t:'The dog are barking.'}],'ABCDEF','Engels lidwoord A: letters');
t('<p>Welke vitamine zit in sinaasappels?</p>',[{t:'Vitamine C'},{t:'Vitamine D'}],'ABCDEF','vitamine C is geen keuzeletter');
t('<p>Wat is een a?</p>',[{t:'Een klinker'},{t:'Een medeklinker'}],'ABCDEF','gewoon woord met a: letters');
// punt 6 r2: docentscherm, flits en werkblad kijken ook naar het plaatje en de tekst, net als de vraag zelf
for(const b of ['docent.js','flits.js','werkblad.js']){ const p=path.join(__dirname,'..','src',b); if(!fs.existsSync(p)) continue;
  const z=fs.readFileSync(p,'utf8'), ok=!/keuzeLabels\(it\.vraag,/.test(z); if(!ok) fout++; console.log((ok?'✓ ':'✗ ')+b+': keuzeletters met plaatje en tekst') }
if(fout){ console.log(fout+' fout(en)'); process.exit(1) } console.log('Keuzeletters botsen niet met letters in plaatje, tabel of keuzes');
