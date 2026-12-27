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
if(fout){ console.log(fout+' fout(en)'); process.exit(1) } console.log('Keuzeletters botsen niet met letters in plaatje, tabel of keuzes');
