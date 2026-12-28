// Motortest woordvorm (heet zo om niet te botsen met Engels tools/woordvormtest.js). Bijna goed bij een andere woordvorm (melding Engels 27-12): één nieuwe poging, geen "bekende denkfout", geen zekere fout;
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
ok(/t===ld\.uitleg\) return/.test(vr)||/o\.tekst===ld\.uitleg&&!o\.svg&&!o\.tabel\) return/.test(vr),'anders gelijk aan uitleg telt als geen andere uitleg (keuring 16 r2, Gesch C.1-C.50)');
const ad=fs.readFileSync(path.join(__dirname,'..','src','adaptief.js'),'utf8'), mc=fs.readFileSync(path.join(__dirname,'..','src','misconcepties.js'),'utf8');
ok(/vorm:res\.mis==='woordvorm'/.test(ui)&&/if\(Q\.hint\.vorm\) res\.woordvorm=true/.test(ui),'tweede poging na een woordvorm is gemarkeerd');
ok(/Bijna! Probeer het nog één keer\./.test(ui)&&/Goed! Nu klopt de vorm ook\./.test(ui),'kop "Bijna!" en "Nu klopt de vorm ook"');
ok(!/foutenbank\(it,[^;]*res\.goed\?/.test(ad)||/res\.goed&&!res\.woordvorm\?/.test(ad),'goed na een woordvorm gaat niet de foutenbank in');
ok(!/function misTag\(fb,tag/.test(mc)||/if\(tag==='woordvorm'\) return 'Woordvorm \(betekenis goed\)'/.test(mc),'docent ziet "Woordvorm (betekenis goed)", geen spelling');
ok(!/leesSteun\(\)&&\['L'/.test(vr)||/\(!mis\|\|mis==='woordvorm'\)&&leesSteun\(\)/.test(vr),'dyslexiemodus wordt niet strenger door een woordvorm');
// Twee keer achter elkaar een woordvorm (Winning, dan weer winning): gewone fout, niet zeker; komt één keer terug via de foutenbank (melding Engels 28-12, keuring 16)
{ const regel=ui.match(/  if\(Q\.hint&&Q\.hint\.vorm&&!res\.goed&&res\.mis==='woordvorm'\)\{[^\n]*\}/); ok(!!regel,'tweede woordvorm herkend');
  const Q={hint:{vorm:true,zeker:null}}; const res={goed:false,mis:'woordvorm',zeker:true}; if(regel) eval(regel[0]);
  ok(res.zeker===null&&res.vormWeer===true,'tweede woordvorm: niet zeker en gemarkeerd');
  const Q2={hint:{vorm:true}}; const r2={goed:false,mis:'misconceptie',zeker:true}; if(regel) eval(regel[0].replace(/Q\./g,'Q2.').replace(/res\./g,'r2.'));
  ok(r2.zeker===true&&!r2.vormWeer,'een andere fout na de hint blijft gewoon tellen');
  ok(/if\(it\.trede===3\|\|it\.bron==='spiegel'\) foutenbank\(/.test(ad),'tweede woordvorm gaat wel de foutenbank in (keuring 16: de vorm komt nog eens terug)');
  ok(/nodig:\(basis\.zf\|\|zf\)\?3:\(res\.vormWeer&&!basis\.keer\?1:2\)/.test(ad),'woordvorm: één keer goed later is genoeg, geen zekere fout'); }
console.log(fout?fout+' fout(en)':'Alles goed'); process.exit(fout?1:0);
