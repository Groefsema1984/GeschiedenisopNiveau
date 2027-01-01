// Zwakke plekken groep 8 (referentiesets, advies Onderwijskwaliteit, Sander 1-1-2027): in groep 7-8 komen in de Slimme Start
// de onderdelen uit FOCUS_G8 iets vaker terug, met een kleine weging, en alleen zolang het kind ze nog niet beheerst.
const fs=require('fs'), path=require('path'), vm=require('vm');
const lees=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const ad=lees('adaptief.js'), core=lees('core.js');
let fout=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fout++ };
const hulp=ad.match(/const FOCUS_DOM = 10, FOCUS_LD = 15;\n[\s\S]*?\nconst focusOpen = [^\n]*\n/); ok(!!hulp,'hulpfuncties gevonden');
const gRegel=ad.match(/    const g=doms\.map\([^\n]*\);\n/); ok(!!gRegel&&/fg&&focusOpen\(niv,d\)\?FOCUS_DOM:0/.test(gRegel[0]),'domeinkeuze: +FOCUS_DOM voor een domein met een open focusonderdeel');
ok(/  const fg=focusG8Aan\(ctx\);\n  if\(doms\.length>1\)\{/.test(ad),'fg wordt bepaald vóór de domeinkeuze');
ok(/const score=l=>\{ const x=ldS\(l\.id\); return \(100-x\.b\) \+ \(fg&&focusLd\(l\)&&x\.b<DREMPEL\?FOCUS_LD:0\)/.test(ad),'leerdoelscore: +FOCUS_LD alleen voor een focusleerdoel onder DREMPEL');
const fc=core.match(/const FOCUS_G8 = (\{[^;\n]*\});/);
console.log(fc?'Dit vak: FOCUS_G8 = '+fc[1]:'Dit vak heeft geen FOCUS_G8: de motor verandert hier niets.');
// sandbox met de echte hulpfuncties
function ctxVoor({klas='groep 8',slim=true,b=50,focus=fc?vm.runInNewContext('('+fc[1]+')'):{sub:['procent']}}={}){
  const store={}; if(slim) store['opn-slim-tot']=String(Date.now()+60000);
  const c={ S:{klas}, DREMPEL:80, FOCUS_G8:focus, sessionStorage:{getItem:k=>store[k]??null},
    LDS:[{id:'a',niv:6,dom:'X',sub:(focus.sub||[])[0]},{id:'b',niv:6,dom:'Y',sub:'anders'}], ldS:id=>({b:id==='a'?b:50}) };
  vm.createContext(c); vm.runInContext(hulp[0].replace(/^const /gm,'var ').replace(/^function /gm,'function '),c); return c }
{ const c=ctxVoor(); ok(c.focusG8Aan({modus:'slim'}),'groep 8, Slimme Start, slim: aan') }
{ const c=ctxVoor({klas:'groep 7'}); ok(c.focusG8Aan({modus:'slim'}),'groep 7: aan') }
for(const k of ['groep 6','groep 3','klas 1','']) { const c=ctxVoor({klas:k}); ok(!c.focusG8Aan({modus:'slim'}),`${k||'geen groep'}: uit`) }
{ const c=ctxVoor({slim:false}); ok(!c.focusG8Aan({modus:'slim'}),'gewoon oefenen buiten de Slimme Start: uit') }
for(const m of ['domein','sub','ld','fouten','herhaal']) { const c=ctxVoor(); ok(!c.focusG8Aan({modus:m}),`modus ${m}: uit`) }
{ const c=ctxVoor({focus:undefined}); c.FOCUS_G8=undefined; ok(!c.focusG8Aan({modus:'slim'})&&!c.focusLd(c.LDS[0]),'vak zonder FOCUS_G8: uit') }
{ const c=ctxVoor({b:50}); ok(c.focusOpen(6,'X')&&!c.focusOpen(6,'Y'),'domein met een focusonderdeel onder 80%: open') }
{ const c=ctxVoor({b:85}); ok(!c.focusOpen(6,'X'),'kind beheerst het focusonderdeel (85%): niets extra') }
// kleine weging: kans op het focusdomein bij twee even sterke domeinen
function kans(aan,b){ const c=ctxVoor({b}); const doms=['X','Y'], niv=6, recent=[], LD={};
  const f=new Function('doms','niv','recent','LD','fg','focusOpen','FOCUS_DOM','domB','return (()=>{'+gRegel[0]+' return g })()');
  const g=f(doms,niv,recent,LD,aan&&c.focusG8Aan({modus:'slim'}),c.focusOpen,c.FOCUS_DOM,()=>50); return g[0]/(g[0]+g[1]) }
{ const zonder=kans(false,50), met=kans(true,50); ok(Math.abs(zonder-.5)<1e-9,'zonder focus: 50% kans op elk domein');
  ok(met>zonder&&met-zonder<=.05,`met focus: ${Math.round(met*100)}% (klein: hooguit 5 procentpunt erbij)`);
  ok(Math.abs(kans(true,85)-.5)<1e-9,'beheerst: weer 50%') }
ok(/FOCUS_LD = 15/.test(ad)&&15<25,'leerdoelbonus (15) kleiner dan de toevalsmarge in de score (25)');
console.log(fout?fout+' fout(en)':'Alles goed'); process.exit(fout?1:0);
