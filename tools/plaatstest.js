// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest "Plaatje op de tijdlijn" (Sander 25-12) op telefoon, tablet en computer:
// slepen naar een tijdvak kiest dat tijdvak, tikken werkt ook, alleen de eerste poging telt, de uitleg bij fout wijst naar het kenmerk,
// en vanaf niveau 5 komt na een goede plaatsing soms "Waaraan zag je het?".
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/plaatstest.js [poort]
// Met FOTO=map maakt de test schermafbeeldingen.
const {chromium,devices}=require('playwright');
const poort=+process.argv[2]||8765, URL=`http://127.0.0.1:${poort}/index.html`;
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const PROFIEL=JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 7',niv:6,max:6,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[]});
const TOESTELLEN=[['telefoon',devices['iPhone 12']],['tablet',devices['iPad (gen 7)']],['computer',{viewport:{width:1280,height:900}}]];
(async()=>{
  const b=await chromium.launch();
  for(const [naam,dev] of TOESTELLEN){
    const c=await b.newContext(dev); await c.addInitScript(p=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',p) },PROFIEL);
    await c.route(/unsplash|supabase|googleapis|texttospeech/,r=>r.abort());
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto(URL); await p.waitForTimeout(800);
    // toon een opgave van T{niv}.plaats; metWaarom: alleen een opgave met (of zonder) "Waaraan zag je het?"
    const toon=async(niv,metWaarom)=>{ const q=await toon0(niv,metWaarom); await p.waitForTimeout(500); return q };
    const toon0=(niv,metWaarom)=>p.evaluate(([niv,mw])=>{ const id=`T${niv}.plaats`; startOefen({modus:'ld',ld:id,niv}); let it=null;
      for(let s=1;s<400;s++){ it=maakItem(id,{vorm:'plaats',seed:s*7919+3,trede:3}); if(it.vorm==='plaats'&&(mw==null||!!it.plaats.waarom===mw)) break }
      toonItem(it); return {vorm:it.vorm,goed:it.opties.findIndex(o=>o.goed),n:it.opties.length,waarom:!!it.plaats.waarom} },[niv,metWaarom]);
    const klaar=async()=>{ await p.evaluate(()=>indienen(true)); await p.waitForTimeout(150); return p.evaluate(()=>({goed:!!(Q.res&&Q.res.goed),fb:document.querySelector('#qfb')?document.querySelector('#qfb').innerText:''})) };
    const foto=async n=>{ if(process.env.FOTO) await p.screenshot({path:`${process.env.FOTO}/plaats-${naam}-${n}.png`,fullPage:true}) };
    const sleep=async(naarSel)=>{ await p.evaluate(()=>document.querySelector('#plaatsSleep').scrollIntoView({block:'start',behavior:'instant'})); await p.waitForFunction(()=>{ const i=document.querySelector('#plaatsSleep img'); return i&&i.complete }); await p.waitForTimeout(300);
      const a=await p.locator('#plaatsSleep').boundingBox(); const x0=a.x+a.width/2, y0=a.y+a.height-20;
      // onderkant van het plaatje pakken: de tijdvakken staan dan in beeld
      await p.mouse.move(x0,y0); await p.mouse.down(); await p.mouse.move(x0+15,y0+15,{steps:3});
      const z=await p.locator(naarSel).boundingBox(); await p.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:8}); await p.mouse.up(); await p.waitForTimeout(120) };
    // 1. slepen naar het goede tijdvak
    let q=await toon(4,null); ok(q.vorm==='plaats'&&q.n>=4,`${naam}: opgave met ${q.n} tijdvakken op de tijdlijn`);
    ok(await p.locator('#plaatsSleep img').isVisible(),`${naam}: plaatje in beeld`);
    await sleep(`#plaatsLijn .plaatsrij[data-i="${q.goed}"]`);
    ok((await p.evaluate(()=>Q.keuze))===q.goed&&!(await p.locator('.pspook').count()),`${naam}: slepen naar een tijdvak kiest dat tijdvak, geen los plaatje`);
    await foto('gesleept'); let r=await klaar(); ok(r.goed,`${naam}: goed geplaatst telt goed`);
    // 2. tikken op een fout tijdvak: fout, uitleg wijst naar wat je ziet, geen tweede poging
    q=await toon(4,null); const fout=(q.goed+1)%q.n; await p.click(`#plaatsLijn .plaatsrij[data-i="${fout}"]`);
    r=await klaar(); ok(!r.goed&&/Zie je /.test(r.fb),`${naam}: tikken op een fout tijdvak telt fout en de uitleg wijst naar het kenmerk`);
    ok(await p.evaluate(()=>!!Q.klaar),`${naam}: na de eerste poging is de vraag klaar (geen proberen tot het past)`);
    await foto('fout');
    // 3. slepen en ernaast loslaten: niets gekozen
    q=await toon(4,null); await sleep('.vraag'); ok((await p.evaluate(()=>Q.keuze))==null,`${naam}: buiten de tijdlijn loslaten kiest niets`);
    // 4. niveau 6: "Waaraan zag je het?" na een goede plaatsing
    q=await toon(6,true); await p.click(`#plaatsLijn .plaatsrij[data-i="${q.goed}"]`); r=await klaar();
    ok(r.goed&&await p.locator('#waaromVak').isVisible(),`${naam}: niveau 6 vraagt na goed "Waaraan zag je het?"`);
    const w=await p.evaluate(()=>Q.it.plaats.waarom.keuzes.indexOf(Q.it.plaats.waarom.goed)); await p.click(`#waaromVak .optie[data-k="${w}"]`);
    ok(/precies/.test(await p.locator('#waaromFb').innerText()),`${naam}: goed kenmerk gekozen geeft "Ja, precies"`);
    await foto('waarom');
    q=await toon(3,null); await p.click(`#plaatsLijn .plaatsrij[data-i="${q.goed}"]`); await klaar(); ok(!(await p.locator('#waaromVak').count()),`${naam}: niveau 3 krijgt geen waarom-vraag`);
    ok(!errs.length,`${naam}: geen JavaScript-fouten`+(errs.length?': '+errs.join(' | '):''));
    await c.close();
  }
  await b.close(); console.log(fouten?`plaatstest: ${fouten} fouten`:'plaatstest: alles goed'); process.exit(fouten?1:0);
})();
