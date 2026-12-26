// Op Niveau © 2026. Test kopje bij tikvragen (keuring 16, 25-12): zijn de keuzes hele zinnen, dan staat er
// "Tik de goede zinnen aan"; zijn het losse woorden, dan "Tik de goede woorden aan"; anders "Tik de goede antwoorden aan".
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/tikkoptest.js
// Andere poort: POORT=8799 node tools/tikkoptest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{
    const uit={vast:[], zinnen:0, woorden:0, groepen:0, fout:[]};
    /* vaste gevallen */
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['De hond blaft hard.','Ik loop naar school.','Wat een mooie dag!']}})==='Tik de goede zinnen aan');
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['hond','lopen','mooi','snel']}})==='Tik de goede woorden aan');
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['op je telefoon kijken','naar buiten gaan','een boek lezen']}})==='Tik de goede antwoorden aan');   /* woordgroep van 3+ woorden is geen zin */
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['één (1)','twee (2)','drie (3)']}})!=='Tik de goede zinnen aan');
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['naar buiten','lezen','spelen'],kopZinnen:true}})==='Tik de goede zinnen aan');
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['naar buiten','lezen','spelen'],zin:true}})!=='Tik de goede zinnen aan');   /* zin:true = niet schudden, geen kopje */
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['De hond blaft hard','Ik loop naar school','Wat een mooie dag']}})!=='Tik de goede zinnen aan');   /* zonder leesteken geen zin */
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['de hond blaft hard.','ik loop naar school.','wat een mooie dag!']}})!=='Tik de goede zinnen aan');   /* zonder hoofdletter geen zin */
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['De','hond','blaft','.']}})==='Tik de goede woorden aan');
    uit.vast.push(vormLabel({vorm:'mc'})===TREDE_LABEL.mc);
    uit.vast.push(vormLabel({vorm:'tik',tik:{woorden:['je schoolfoto','draai naar links','de deur']}})==='Tik de goede antwoorden aan');
    uit.vast.push(vormLabel({vorm:'tik',tik:{alineas:[1],woorden:['De hond blaft hard.']}})===TREDE_LABEL.tik);
    /* alle tikvragen van het vak */
    const lds=(typeof LDS!=='undefined'?LDS:Object.values(LD)).map(l=>l.id||l.k).filter(id=>LD[id]&&typeof LD[id].tik==='function');
    for(const id of lds) for(let s=1;s<=3;s++){ let it; try{ it=maakItem(id,{seed:s*7919+13,trede:3,vorm:'tik',bron:'oefen'}) }catch(e){ continue }
      if(!it||it.vorm!=='tik'||!it.tik||it.tik.alineas) continue;
      const lab=vormLabel(it), w=it.tik.woorden.map(x=>String(x).replace(/<[^>]+>/g,' ').trim());
      const langst=Math.max(...w.map(x=>x.split(/\s+/).length));
      if(lab==='Tik de goede zinnen aan') uit.zinnen++; else if(lab==='Tik de goede woorden aan') uit.woorden++; else uit.groepen++;
      if(lab==='Tik de goede woorden aan'&&langst>1) uit.fout.push(id+': woorden bij woordgroepen');
      if(lab==='Tik de goede zinnen aan'&&!it.tik.kopZinnen&&w.filter(tikKeuzeIsZin).length*2<=w.length) uit.fout.push(id+': zinnen bij keuzes die geen zin zijn');
      if(lab!=='Tik de goede zinnen aan'&&w.every(tikKeuzeIsZin)) uit.fout.push(id+': geen zinnen-kopje bij hele zinnen') }
    return uit });
  ok(r.vast.every(Boolean),'vaste gevallen: zinnen, losse woorden, woordgroepen van 3+ woorden, getallen, kopZinnen, zin:true, zonder leesteken, zonder hoofdletter, een zin in losse woorden, andere vormen');
  console.log('  tikvragen: '+r.zinnen+' met zinnen, '+r.woorden+' met woorden, '+r.groepen+' met woordgroepen');
  ok(!r.fout.length,'kopje past bij de keuzes'+(r.fout.length?' ('+r.fout.slice(0,4).join('; ')+')':''));
  ok(!errs.length,'geen paginafouten'+(errs.length?': '+errs[0]:''));
  await b.close(); process.exit(fouten?1:0);
})();
