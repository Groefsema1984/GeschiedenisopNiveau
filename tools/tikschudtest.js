// Op Niveau © 2026. Browsertest tikwoorden schudden (keuring 16, 24-12): bij een tikvraag met een lijst keuzes staan de
// goede woorden niet steeds op dezelfde plek. Over veel weergaven valt een goed woord even vaak op elke plek.
// Een echte zin (losse woorden met een leesteken aan het eind of een hoofdletter vooraan) blijft in de volgorde van de zin.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/tikschudtest.js
// Andere poort: POORT=8799 node tools/tikschudtest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; let t=2412; Math.random=function(){ t=(t+0x6D2B79F5)>>>0; let r=Math.imul(t^(t>>>15),1|t); r^=r+Math.imul(r^(r>>>7),61|r); return ((r^(r>>>14))>>>0)/4294967296 } });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{
    const uit={lijst:0,zin:0,inhoudFout:[],zinFout:[],vast:[],plek:[],verwacht:[],ldVast:0};
    const lds=(typeof LDS!=='undefined'?LDS:Object.values(LD)).map(l=>l.id||l.k).filter(id=>LD[id]&&typeof LD[id].tik==='function');
    const N=80;
    for(const id of lds){
      let lijstHier=0; const plek={}, verw={}; const eerste=new Set();
      for(let s=1;s<=N;s++){ let it; try{ it=maakItem(id,{seed:s*7919+13,trede:3,vorm:'tik',bron:'toets'}) }catch(e){ continue } if(!it||it.vorm!=='tik'||!it.tik) continue;
        const ruw=LD[id].tik(it.v), w=it.tik.woorden.map(String), rw=ruw.woorden.map(String);
        const gS=it.tik.goed.map(i=>w[i]).sort().join('|'), rgS=[].concat(ruw.goed).map(i=>rw[i]).sort().join('|');
        if(w.slice().sort().join('|')!==rw.slice().sort().join('|')||gS!==rgS){ if(uit.inhoudFout.length<3) uit.inhoudFout.push(id); continue }
        if(tikIsZin(ruw)){ uit.zin++; if(w.join('|')!==rw.join('|')&&uit.zinFout.length<3) uit.zinFout.push(id); continue }
        uit.lijst++; lijstHier++; const n=w.length, k=it.tik.goed.length;
        for(let j=0;j<n;j++){ plek[j]=(plek[j]||0)+(it.tik.goed.includes(j)?1:0); verw[j]=(verw[j]||0)+k/n }
        eerste.add(it.tik.goed.join(','));
      }
      if(lijstHier>=20){ for(const j in plek){ uit.plek[j]=(uit.plek[j]||0)+plek[j]; uit.verwacht[j]=(uit.verwacht[j]||0)+verw[j] } if(eerste.size<2){ uit.ldVast++; if(uit.vast.length<3) uit.vast.push(id) } }
    }
    return uit });
  console.log('  tikvragen bekeken: '+r.lijst+' lijsten, '+r.zin+' zinnen');
  ok(!r.inhoudFout.length,'schudden houdt dezelfde woorden en dezelfde goede woorden'+(r.inhoudFout.length?' ('+r.inhoudFout.join(', ')+')':''));
  ok(!r.zinFout.length,'een echte zin blijft in de volgorde van de zin'+(r.zinFout.length?' ('+r.zinFout.join(', ')+')':''));
  ok(!r.ldVast,'geen lijst-tikvraag met de goede woorden steeds op dezelfde plek'+(r.vast.length?' ('+r.vast.join(', ')+')':''));
  if(r.lijst){ const v=Object.keys(r.plek).filter(j=>r.verwacht[j]>=30).map(j=>[+j,r.plek[j]/r.verwacht[j]]);
    const slecht=v.filter(([,x])=>x<0.8||x>1.2);
    console.log('  goede woorden per plek (gezien/verwacht): '+v.map(([j,x])=>(j+1)+':'+x.toFixed(2)).join(' '));
    ok(!slecht.length,'een goed woord staat even vaak op elke plek (binnen 20%)') }
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs[0]:''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'alles goed'); process.exit(fouten?1:0) })();
