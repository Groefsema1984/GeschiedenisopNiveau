// Zeker en Twijfel (Sander 28-12): de knop heet overal "Twijfel" (niet meer "Gok"), de uitleg staat één keer bij de eerste vraag
// en de voorleesstem legt hem uit zolang de knoppen er staan.
const fs=require('fs'), path=require('path');
const src=path.join(__dirname,'..','src'); let fout=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fout++ };
const alles=fs.readdirSync(src).filter(f=>/\.(js|html)$/.test(f)).map(f=>[f,fs.readFileSync(path.join(src,f),'utf8')]);
const zichtbaar=alles.flatMap(([f,s])=>s.split('\n').map((l,i)=>[f+':'+(i+1),l])).filter(([,l])=>!/^\s*\/\//.test(l)&&/(<b>Gok|> ?Gok<|\? Gok\b|title="Ik gok"|' \(gok\)'|Kies Zeker of Gok|Tik dan op <b>Gok)/.test(l));
ok(!zichtbaar.length,'nergens meer een knop of tekst "Gok"'+(zichtbaar.length?': '+zichtbaar.map(x=>x[0]).join(', '):''));
const ui=fs.readFileSync(path.join(src,'ui.js'),'utf8');
ok(/class="knop gokknop" onclick="indienen\(false\)" title="Ik twijfel"><b>\?<\/b> Twijfel<\/button>/.test(ui),'knop "? Twijfel"');
const f1=ui.match(/function twijfelUitleg\(it\)\{[\s\S]*?\}\n/); ok(!!f1,'twijfelUitleg bestaat');
if(f1){ const S={}; const tw=new Function('S','return ('+f1[0]+')')(S);
  ok(/Weet je het niet zeker\? Kies dan <b>\? Twijfel<\/b>\./.test(tw({vorm:'open'})),'eerste vraag: uitleg erbij');
  ok(tw({vorm:'open'})==='','tweede vraag: geen uitleg meer in beeld'); }
ok(/\$\{itemHtml\(it\)\}<\/div>\$\{twijfelUitleg\(it\)\}/.test(ui),'uitleg staat onder de vraag, buiten de voorleestekst');
ok(/function twijfelVoorlees\(\)\{ return document\.querySelector\('\.gokknop:not\(\[disabled\]\)'\)\?' Weet je het niet zeker\? Kies dan Twijfel\.':'' \}/.test(ui),'voorlezen legt Twijfel uit zolang de knoppen er staan');
const st=alles.map(x=>x[1]).join('\n');
ok(/const t=t0\+twijfelVoorlees\(\)|st\.push\(\{taal:'nl',t:twijfelVoorlees\(\)\.trim\(\)\}\)/.test(st),'voorleesknop gebruikt twijfelVoorlees');
console.log(fout?fout+' fout(en)':'Alles goed'); process.exit(fout?1:0);
