// Leerroute 28-12 (advies Onderwijskwaliteit, akkoord Sander): instapplaatsing, plaatsingscontrole, zwak en sterk kind, Vooruit,
// en de punten uit Engels (vormen en tweelingen over de rondegrens, verwisselde buurletters, korte zinnen, invulvak in beeld).
const fs=require('fs'), path=require('path');
const lees=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const toets=lees('toets.js'), ad=lees('adaptief.js'), ui=lees('ui.js'), hh=lees('herhalen.js'), vr=lees('vraag.js');
let fout=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fout++ };
// 1. instapNiveau: niveau waar de trap op uitkomt, nooit boven een niveau met de helft of meer fout
const bron=toets.match(/function instapNiveau\(log\)\{[\s\S]*?\n\}\n/); ok(!!bron,'instapNiveau gevonden');
const instapPunt=x=>x.goed?(x.zeker===false?.5:1):0, instapMin=()=>1, nivMin=()=>1;
const instapNiveau=eval('('+bron[0]+')');
function trap(start,max,antw){ let k=start,reeks=0; const log=[]; antw.forEach(g=>{ log.push({niv:k,goed:g}); if(g){ reeks++; if(reeks>=2&&k<max){ k++; reeks=0 } } else { reeks=0; if(k>1) k-- } }); return log }
for(const start of [1,2,3,4]) for(const plek of [0,1,2,3]){ const a=Array(20).fill(true); a[plek]=false; const log=trap(start,8,a); const n=instapNiveau(log);
  ok(n>=Math.max(...log.slice(-6).map(x=>x.niv))-1&&n>1,`19 van 20 goed, fout op vraag ${plek+1}, start ${start}: niveau ${n} (niet 1)`) }
{ const log=[5,5,5,5,6,6,6,6,6,6].map((niv,i)=>({niv,goed:niv===6||i%2===0})); ok(instapNiveau(log)<=5,'Taal: niveau 5 half fout, dan niet op niveau 6 ('+instapNiveau(log)+')') }
{ const a=Array(20).fill(true); a[19]=false; const log=trap(2,8,a); const n=instapNiveau(log); ok(n>=Math.max(...log.slice(-6).map(x=>x.niv))-1&&n>1,'fout op de allerlaatste vraag: niveau '+n) }
{ const log=trap(3,8,Array(20).fill(false)); ok(instapNiveau(log)===1,'alles fout: laagste niveau') }
{ const log=trap(1,8,Array(20).fill(true)); ok(instapNiveau(log)>=7,'alles goed: hoog niveau ('+instapNiveau(log)+')') }
// plaatsingscontrole in de eerste 20 opgaven
ok(/S\.plaatsCheck=\{niv:S\.niv,n:0,g:0\}/.test(toets),'plaatsingscontrole start na de instaptoets');
const tel=ad.match(/  if\(S\.plaatsCheck&&S\.plaatsCheck\.niv===S\.niv[^\n]*\n[^\n]*\n/); ok(!!tel,'telling plaatsingscontrole');
{ const nivMax=()=>8; let S={niv:3,plaatsCheck:{niv:3,n:0,g:0}}; const f=new Function('S','it','res','nivMax',tel[0]);
  for(let i=0;i<20;i++) f(S,{niv:3,trede:3,bron:'oefen'},{goed:i!==4},nivMax); ok(S.plaatsVoorstel===4&&!S.plaatsCheck,'19 van 20 goed: voorstel een niveau omhoog');
  S={niv:3,plaatsCheck:{niv:3,n:0,g:0}}; for(let i=0;i<20;i++) f(S,{niv:3,trede:3,bron:'oefen'},{goed:i%4!==0},nivMax); ok(!S.plaatsVoorstel&&!S.plaatsCheck,'75% goed: geen voorstel');
  S={niv:3,plaatsCheck:{niv:3,n:0,g:0}}; f(S,{niv:3,trede:3,bron:'spiegel'},{goed:true},nivMax); ok(S.plaatsCheck.n===0,'spiegelvraag telt niet mee');
  f(S,{niv:2,trede:3,bron:'oefen'},{goed:true},nivMax); ok(S.plaatsCheck.n===0,'opgave van een lager niveau telt niet mee');
  f(S,{niv:4,trede:3,bron:'oefen',vooruit:true},{goed:true},nivMax); ok(S.plaatsCheck.n===0,'Vooruit-opgave telt niet mee');
  f(S,{niv:3,trede:3,bron:'succes'},{goed:true},nivMax); ok(S.plaatsCheck.n===0,'succesvraag telt niet mee');
  f(S,{niv:3,trede:2,bron:'oefen'},{goed:true},nivMax); ok(S.plaatsCheck.n===0,'voorbeeldtrede telt niet mee') }
ok(/if\(Q\.it&&Q\.it\.vooruit&&!res\.goed\) res\.zeker=null;/.test(ui),'Vooruit fout: geen zekere fout');
ok(/if\(it\.bron==='spiegel'&&!it\.vooruit\)\{/.test(ui)&&/if\(x&&it\.vooruit\) x\.vooruit=true/.test(ui),'Vooruit: geen noodrem, ook niet bij de spiegelvraag');
ok(/P\.n>=10&&P\.g\/P\.n<\.4/.test(ad),'onder 40% na 10 opgaven eerder terug');
ok(/S\.rec\.length<14\) return false/.test(ad),'niveau terug na 14 zelfstandige antwoorden (was 24)');
ok(/function plaatsOmhoog\(\)/.test(ad)&&/onclick="plaatsOmhoog\(\)"/.test(ui)&&/onclick="plaatsNee\(\)"/.test(ui),'kind kiest zelf: omhoog of blijven');
// zwak en sterk kind
ok(/Math\.random\(\)<\(\(zwakDom\|\|zwakNu\(\)\)\?\.35:\.12\)/.test(ad),'zwak kind: 35% kans op een lager niveau');
ok(/Vandaag \$\{h===1\?'1 fout':h\+' fouten'\} hersteld/.test(ui),'"Vandaag N fouten hersteld"');
ok(/bezig>=3\?\(x\.n>0&&x\.b<DREMPEL\?40:x\.n===0\?-40:0\):0/.test(ad),'sterk kind: eerst begonnen leerdoelen afmaken');
ok(/\(S\.rec\|\|\[\]\)\.slice\(-2\)\.join\(''\)==='11'/.test(ad),'2 keer goed op rij: meteen zelf doen');
// Vooruit
ok(/domB\(niv,doms\[0\]\)>=DREMPEL&&Math\.random\(\)<\.3/.test(ad)&&/it\.vooruit=true/.test(ad)&&/Vooruit · alvast een stapje verder/.test(ui),'Vooruit: 30% kans op niveau+1 in een domein op 80%, met label');
ok(/it\.niv===S\.niv&&it\.trede===3&&it\.bron!=='spiegel'/.test(ad),'Vooruit-opgaven tellen niet mee voor het niveau (alleen eigen niveau in S.rec)');
// punten uit Engels
ok(/vormen:\(vormenVan\|\|vorigeVormen\(\)\)\.slice\(-2\),tw:vorigeTw\(\),/.test(ui),'vormen en tweelingen tellen door over de rondegrens');
const bg=vr.match(/function bijnaGoed\(a,b\)\{[\s\S]*?\n\n/);
if(bg){ const normTekst=x=>String(x).toLowerCase().trim(), soepelTekst=x=>x; const bijnaGoed=eval('('+bg[0]+')');
  ok(bijnaGoed('affodr','afford'),'verwisselde buurletters: bijna goed'); ok(bijnaGoed('afford','aford'),'letter te weinig: bijna goed'); ok(!bijnaGoed('abcd','dcba'),'door elkaar: niet bijna') }
ok(/kortZin\(\)\?`<p class="hinfo">📅 Deze vraag komt later nog eens terug\.<\/p>`/.test(hh),'korte zin foutenbank voor groep 3-6');
ok(/Je was zeker, maar het was fout\. Deze komt vaker terug\./.test(ui),'korte zin zeker-fout voor groep 3-6');
ok(/addEventListener\('focusin'/.test(ui)&&/scrollIntoView\(\{block:'center'/.test(ui),'invulvak blijft in beeld boven het toetsenbord');
// einde van een ronde (keuring Digitaal 30-12): geen voorstel 'naar Niveau n+1' als de niveautoets al open is; geen '0 oefendagen'
ok(/S\.plaatsVoorstel===S\.niv\+1&&!open&&/.test(ui),'geen voorstel naar het volgende niveau als de niveautoets open is');
{ const mv=lees('motivatie.js'); ok(/\$\{od\?` · \$\{od\} oefendag/.test(mv)&&!/· \$\{od\} oefendag\$\{od===1\?'':'en'\}\./.test(mv),'geen "0 oefendagen" na een eerste korte ronde') }
console.log(fout?fout+' fout(en)':'Alles goed'); process.exit(fout?1:0);
