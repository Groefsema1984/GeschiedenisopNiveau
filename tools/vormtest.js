// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest van de vraagvormen: elke vorm in beeld, goed te beantwoorden via de knoppen,
// tikfout in een naam telt goed, hints één voor één, en nooit meer dan twee meerkeuzevragen achter elkaar.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/vormtest.js
// Met FOTO=map maakt de test van elke vorm een schermafbeelding.
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 7',niv:6,max:6,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c.route(/unsplash/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(700);
  // toon een opgave van leerdoel id in vorm; geeft de vorm terug die het werd
  const toon=(id,vorm)=>p.evaluate(([id,vorm])=>{ startOefen({modus:'ld',ld:id,niv:LD[id].niv}); let it=null;
    for(let s=1;s<200;s++){ it=maakItem(id,{vorm,seed:s*7919+3,trede:3}); if(it.vorm===vorm) break }
    toonItem(it); return it.vorm },[id,vorm]);
  const klaar=async()=>{ await p.evaluate(()=>indienen(true)); await p.waitForTimeout(150); return p.evaluate(()=>({goed:!!(Q.res&&Q.res.goed),fb:document.querySelector('#qfb')?document.querySelector('#qfb').innerText:''})) };
  const foto=async n=>{ if(process.env.FOTO) await p.locator('#qz .kaart').first().screenshot({path:process.env.FOTO+'/vorm-'+n+'.png'}) };

  // 1. tijdlijn slepen (volgorde): tik de delen aan van oud naar nieuw
  ok(await toon('C.18','volgorde')==='volgorde','tijdlijn: opgave gemaakt');
  ok(await p.locator('.tijdlijnvak').isVisible(),'tijdlijn: lijn met oud en nieuw in beeld');
  const n=await p.evaluate(()=>Q.it.stappen.length); for(let i=0;i<n;i++) await p.click(`.vstap[data-i="${i}"]`);
  await foto('tijdlijn'); let r=await klaar(); ok(r.goed,'tijdlijn: goede volgorde telt goed');
  // 1b. tijdlijn echt slepen: kaartje naar de lijn, op de lijn verschuiven en eraf slepen
  await toon('C.18','volgorde');
  const sleep=async(van,naarSel,dy)=>{ const a=await p.locator(van).boundingBox(), z=await p.locator(naarSel).boundingBox();
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2); await p.mouse.down(); await p.mouse.move(a.x+a.width/2+15,a.y+a.height/2+15,{steps:3});
    await p.mouse.move(z.x+z.width/2,z.y+(dy==null?z.height/2:dy),{steps:6}); await p.mouse.up(); await p.waitForTimeout(100) };
  const m=await p.evaluate(()=>Q.it.stappen.length);
  await sleep('.vstap[data-i="0"]','#volgDoel');
  await sleep('.vstap[data-i="1"]','#volgDoel li[data-i="0"]',2);
  ok((await p.evaluate(()=>Q.volg.join()))==='1,0','tijdlijn slepen: kaartje boven een ander neerzetten');
  await sleep('#volgDoel li[data-i="1"]','#volgDoel li[data-i="0"]',40);
  ok((await p.evaluate(()=>Q.volg.join()))==='0,1','tijdlijn slepen: op de lijn verschuiven');
  await sleep('#volgDoel li[data-i="1"]','.vraag');
  ok((await p.evaluate(()=>Q.volg.join()))==='0'&&!(await p.locator('.vstap[data-i="1"]').isDisabled()),'tijdlijn slepen: van de lijn af slepen zet het kaartje terug');
  for(let i=1;i<m;i++) await sleep(`.vstap[data-i="${i}"]`,'.tijdlijnvak .tltot',2);
  ok((await p.evaluate(()=>Q.volg.length))===m&&!(await p.locator('.vspook').count()),'tijdlijn slepen: alles op de lijn, geen los kaartje');
  ok(!(await p.locator('.vsleep').count()),'tijdlijn slepen: geen half doorzichtig kaartje na het slepen');
  await p.click('button:has-text("Opnieuw")'); ok(!(await p.locator('.vsleep').count())&&(await p.locator('.vstap:not(:disabled)').count())===m,'tijdlijn slepen: na Opnieuw alle kaartjes weer gewoon');
  for(let i=0;i<m;i++) await p.click(`.vstap[data-i="${i}"]`);
  r=await klaar(); ok(r.goed,'tijdlijn slepen: goede volgorde telt goed');
  // keuring 16: twee vingers of een afgebroken aanraking laten geen spookkaartje achter
  await toon('C.18','volgorde');
  { const a=await p.locator('.vstap[data-i="0"]').boundingBox(); await p.mouse.move(a.x+20,a.y+20); await p.mouse.down(); await p.mouse.move(a.x+60,a.y+80,{steps:4});
    ok((await p.locator('.vspook').count())===1,'tijdlijn slepen: spookkaartje tijdens het slepen');
    ok((await p.locator('.vspook[aria-hidden="true"]').count())===1,'tijdlijn slepen: spookkaartje is verborgen voor schermlezers');
    await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerdown',{pointerId:99,isPrimary:false,bubbles:true})));
    ok((await p.locator('.vspook').count())===0&&(await p.evaluate(()=>(Q.volg||[]).length))===0,'tijdlijn slepen: tweede vinger breekt het slepen af, niets verplaatst');
    await p.mouse.up();
    await p.mouse.move(a.x+20,a.y+20); await p.mouse.down(); await p.mouse.move(a.x+60,a.y+80,{steps:4});
    await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));
    ok((await p.locator('.vspook').count())===0&&!(await p.locator('.vsleep').count()),'tijdlijn slepen: pointercancel ruimt alles op'); await p.mouse.up() }
  await p.click('.vstap[data-i="0"]');
  ok(/staat op de tijdlijn/.test(await p.locator('#volgMelding').textContent()),'tijdlijn: melding voor schermlezers na neerzetten');

  // 2. invullen met tikfout
  ok(await toon('C.20','open')==='open','invullen: opgave gemaakt');
  const antw=await p.evaluate(()=>Q.it.antw); const tikfout=antw.slice(0,-2)+antw.slice(-1)+antw.slice(-2,-1);
  await p.fill('#antw',tikfout); await foto('invullen'); r=await klaar();
  ok(r.goed&&/spelling/.test(r.fb),'invullen: "'+tikfout+'" telt goed, met de goede spelling erbij');
  await toon('C.20','open'); await p.fill('#antw','Napoleon'); r=await klaar(); ok(!r.goed,'invullen: een ander venster telt fout');

  // 3. wie of wat ben ik? hints één voor één
  let gevonden=false;
  for(let s=1;s<300&&!gevonden;s++){ gevonden=await p.evaluate(s=>{ const it=maakItem('C.12',{vorm:'mc',seed:s*31+1,trede:3}); if(!/hintblok/.test(it.vraag)) return false; startOefen({modus:'ld',ld:'C.12',niv:4}); toonItem(it); return true },s) }
  ok(gevonden,'wie ben ik: opgave met hints gemaakt');
  ok(await p.locator('.hintlijst li:visible').count()===1,'wie ben ik: eerst één hint zichtbaar');
  await p.click('.hintblok button'); ok(await p.locator('.hintlijst li:visible').count()===2,'wie ben ik: na "Nog een hint" twee hints');
  await foto('wiebenik');
  await p.evaluate(()=>kiesOptie(Q.it.opties.findIndex(o=>o.goed))); r=await klaar(); ok(r.goed&&/⭐/.test(r.fb),'wie ben ik: goed, met sterren voor het aantal hints: '+r.fb.slice(0,80));

  // 4. koppelen komt voor
  ok(await toon('V6.heden','koppel')==='koppel','koppelen: het verleden in het heden');

  // 5. wat klopt er niet?
  ok(await toon('C.27','sab')==='sab','wat klopt er niet: opgave gemaakt');
  const sb=await p.evaluate(()=>({fout:Q.it.sab.fout,juist:Q.it.sab.juist}));
  await p.click(`.sabstap[data-i="${sb.fout}"]`); await p.fill('#antw',sb.juist); await foto('watkloptniet'); r=await klaar();
  ok(r.goed,'wat klopt er niet: goede zin + verbetering "'+sb.juist+'" telt goed');

  // 6. bron- en combinatievraag
  ok(await toon('R6.inhoud','twee')==='twee','combinatievraag: opgave gemaakt');
  await p.evaluate(()=>Q.it.twee.delen.forEach((d,k)=>kiesTwee(k,d.opties.findIndex(o=>o.goed)))); await foto('combinatie'); r=await klaar();
  ok(r.goed,'combinatievraag: beide goed telt goed');
  await toon('R6.inhoud','twee'); await p.evaluate(()=>{ const d=Q.it.twee.delen; kiesTwee(0,d[0].opties.findIndex(o=>o.goed)); kiesTwee(1,d[1].opties.findIndex(o=>!o.goed)) }); r=await klaar();
  ok(!r.goed&&/Vraag 1 had je goed/.test(r.fb),'combinatievraag: half goed telt fout, met uitleg');

  // aantikken (hele zinnen)
  ok(await toon('R6.feit','tik')==='tik','aantikken: opgave gemaakt');
  const g=await p.evaluate(()=>Q.it.tik.goed); for(const i of g) await p.click(`.tikwoord[data-i="${i}"]`); await foto('aantikken'); r=await klaar(); ok(r.goed,'aantikken: alle meningen aangetikt telt goed');

  // afwisseling: in een oefenronde nooit meer dan twee meerkeuzevragen achter elkaar
  const reeks=await p.evaluate(()=>{ const uit=[]; for(const niv of [2,6,10]){ S.niv=niv; const lds=LDS.filter(l=>l.niv===niv&&!l.film&&nietMcVormen(l).length>0);   // een leerdoel dat alleen meerkeuze kan, vervangt volgendeItem door een ander leerdoel (zie afwisselrondetest)   // de filmvraag is alleen meerkeuze; volgende() zet hem nooit na twee meerkeuzevragen SES={soort:'oefen',vormen:[]};
    for(let i=0;i<120;i++){ const it=itemVoor(lds[i%lds.length].id); vormGetoond(it); uit.push(it.vorm) } uit.push('|') } return uit });
  const s=reeks.join(','); ok(!/(^|,)mc,mc,mc(,|$)/.test(s),'afwisseling: nooit drie keer meerkeuze achter elkaar');
  const tel={}; reeks.filter(x=>x!=='|').forEach(x=>tel[x]=(tel[x]||0)+1);
  ok(Object.keys(tel).length>=6,'afwisseling: '+Object.entries(tel).map(([k,v])=>k+' '+v).join(', '));
  // kaartvraag: tik op een genummerde plek op de kaart; Plek 1-4 staan op volgorde
  ok(await toon('R8.kaart','mc')==='mc','kaart: opgave gemaakt');
  ok(await p.locator('.kaartvraag svg .kplek').count()===4,'kaart: vier plekken op de kaart');
  ok(await p.evaluate(()=>Q.it.opties.map(o=>o.t).join()==='Plek 1,Plek 2,Plek 3,Plek 4'),'kaart: keuzes Plek 1 t/m 4 op volgorde');
  { const g=await p.evaluate(()=>+Q.it.opties.find(o=>o.goed).t.slice(5)); await p.click(`.kplek[data-n="${g}"]`);
    ok(await p.evaluate(g=>Q.it.opties[Q.keuze].t==='Plek '+g,g),'kaart: tik op de plek kiest die plek'); await foto('kaart'); r=await klaar(); ok(r.goed,'kaart: goede plek telt goed') }
  ok(await toon('R8.kaart','open')==='open','kaart: ook als invulvraag');
  await p.fill('#antw',await p.evaluate(()=>Q.it.antw)); r=await klaar(); ok(r.goed,'kaart: goede naam typen telt goed');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close();
  console.log(fouten?`\n${fouten} vormtest(s) mislukt`:'\nAlle vormtests geslaagd'); process.exit(fouten?1:0);
})();
