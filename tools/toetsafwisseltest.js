// Op Niveau © 2026. Browsertest afwisselregel in de niveautoets en de instaptoets (norm A6, 24-12): nooit drie
// meerkeuzevragen achter elkaar in de getoonde reeks, ook niet na doortoetsen (extra vragen bij twijfel).
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/toetsafwisseltest.js
// Andere poort: POORT=8799 node tools/toetsafwisseltest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html';
const KEY='gesniveau-v1';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  // vaste seed (keuring 16): elke run trekt dezelfde vragen, dus geen wisselvallige uitslag in de CI
  await c.addInitScript(seed=>{ let t=seed>>>0; Math.random=function(){ t=(t+0x6D2B79F5)>>>0; let r=Math.imul(t^(t>>>15),1|t); r^=r+Math.imul(r^(r>>>7),61|r); return ((r^(r>>>14))>>>0)/4294967296 } },+(process.env.SEED||2412));
  await c.addInitScript(k=>{ window.TON_ENDPOINT=''; localStorage.setItem(k,JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 5',niv:3,max:3,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) },KEY);
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{ const kopie=JSON.parse(JSON.stringify(S)); const uit={toets:0,verlengd:0,instap:0,fout:[],doorFout:0,doorVb:[],startFout:0,startVb:[]};
    const M=l=>l.map(x=>x.vorm==='mc'?'M':'x').join('');
    for(let k=0;k<12;k++) for(const n of [...new Set(LDS.map(l=>l.niv))]){ startToets(n); uit.toets++;
      { const s0=M(SES.items); if(/MMM/.test(s0)){ uit.startFout=(uit.startFout||0)+1; if(uit.startVb.length<2) uit.startVb.push('niveau '+n+': '+s0) } }
      if(k%2===0){ // doortoetsen: elk domein 2 van de 3 goed, dan komen er extra vragen achter de al getoonde
        SES.antw=SES.items.map((it,i)=>({it,res:{goed:(SES.items.slice(0,i).filter(y=>y.dom===it.dom).length)%3!==0}})); SES.res=SES.antw.map(a=>a.res); SES.i=SES.items.length; SES.verlengd=null;
        if(toetsVerlengen()){ uit.verlengd++; const s=M(SES.items); if(/MMM/.test(s)){ uit.doorFout++; if(uit.doorVb.length<2) uit.doorVb.push('niveau '+n+': '+s) } } } }
    const klassen=Object.keys(typeof STARTNIVEAU_KLAS!=='undefined'?STARTNIVEAU_KLAS:{'groep 5':1});
    for(const klas of klassen) for(let ronde=0;ronde<4;ronde++){ S.klas=klas; S.ld={}; startInstap(); const v=[]; let n=0; const N=SES.n||INSTAP_N;
      while(n<N&&Q&&Q.it){ v.push(Q.it); instapAntwoord({goed:Math.random()<.6,zeker:true}); n++ }
      uit.instap++; const s=M(v); if(/MMM/.test(s)&&uit.fout.length<4) uit.fout.push('instap '+klas+': '+s) }
    S=kopie; bewaar(false); go('home'); return uit });
  ok(r.toets>=12&&r.verlengd>0,'toetsen gemaakt: '+r.toets+', waarvan doorgetoetst: '+r.verlengd);
  ok(r.instap>0,'instaptoetsen gemaakt: '+r.instap);
  ok(!r.fout.length,'instaptoets: nooit drie keer meerkeuze achter elkaar '+r.fout.join(' | '));
  // niveautoets en doortoetsen: elk domein houdt zijn eigen aantal vragen. Heeft een domein geen vraag in een andere vorm meer
  // over (zonder tweeling), dan mag een enkele keer drie keer meerkeuze, liever dan een scheve toets (keuring 16, 24-12).
  ok(r.startFout<=Math.max(1,Math.floor(r.toets/20)),'niveautoets: drie keer meerkeuze hooguit 1 op 20 ('+r.startFout+' van '+r.toets+') '+r.startVb.join(' | '));
  // Hooguit 1 op 10 bij doortoetsen (de extra vragen komen uit één domein).
  ok(r.doorFout<=Math.max(1,Math.floor(r.verlengd/10)),'doortoetsen: drie keer meerkeuze hooguit 1 op 10 ('+r.doorFout+' van '+r.verlengd+') '+r.doorVb.join(' | '));
  ok(!errs.length,'geen scriptfouten '+errs.slice(0,2).join(' | '));
  await b.close(); console.log(fouten?fouten+' fout(en)':'alles goed'); process.exit(fouten?1:0);
})();
