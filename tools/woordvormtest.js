// Bijna goed bij een andere woordvorm (melding Engels 27-12): één nieuwe poging, geen "bekende denkfout", geen zekere fout;
// en geen dubbele uitleg als de regel al boven de vraag staat.
const fs=require('fs'), path=require('path');
const ui=fs.readFileSync(path.join(__dirname,'..','src','ui.js'),'utf8'), vr=fs.readFileSync(path.join(__dirname,'..','src','vraag.js'),'utf8');
let fout=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fout++ };
const bron=ui.match(/function bijnaVorm\(it,res\)\{[^\n]*\}/); ok(!!bron,'bijnaVorm bestaat');
let SES={soort:'oefen'}; const bijnaVorm=eval('('+bron[0]+')');
const it={vorm:'open',bron:'nieuw'};
ok(bijnaVorm(it,{mis:'woordvorm',fb:'Bijna: winning'})===true,'woordvorm bij oefenen geeft nog een poging');
ok(bijnaVorm(it,{mis:'misconceptie',fb:'x'})===false,'gewone denkfout niet');
ok(bijnaVorm({vorm:'mc',bron:'nieuw'},{mis:'woordvorm',fb:'x'})===false,'alleen open vragen');
ok(bijnaVorm({vorm:'open',bron:'spiegel'},{mis:'woordvorm',fb:'x'})===false,'niet bij een spiegelvraag');
SES={soort:'toets'}; ok(bijnaVorm(it,{mis:'woordvorm',fb:'x'})===false,'niet in een toets');
ok(/res\.mis!=='woordvorm'\)/.test(ui),'geen "bekende denkfout" bij woordvorm');
ok(/if\(bijnaVorm\(it,res\)\) res\.zeker=null;/.test(ui),'woordvorm telt niet als zekere fout');
ok(/\$\{andersHtml\(it\)\|\|uitwerkingHtml\(it\)\?`<div class="anders">/.test(ui),'blok "Andere uitleg" valt weg als het leeg is');
ok(/querySelector\('#qbody \.modelsteun'\)\?'':/.test(vr),'geen tweede keer de regel als die al boven de vraag staat');
console.log(fout?fout+' fout(en)':'Alles goed'); process.exit(fout?1:0);
