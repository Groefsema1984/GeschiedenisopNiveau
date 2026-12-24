// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest van de geschiedenis-app met de nagebootste server (gs-mock.js).
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/apptest.js
const {chromium}=require('playwright');
const path=require('path');
const {maakServer}=require('./gs-mock.js');
const {props,bladen,ctx,post}=maakServer(path.join(__dirname,'..','server','Code.gs'));
props.DOCENT_CODE='geheim'; props.INSCHRIJFCODE='WELKOM-2026'; ctx.setup();
const acc=post({actie:'nieuw2',inschrijfcode:'WELKOM-2026',naam:'Anna Proef',klas:'klas 1 vwo'});
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}}); await c.addInitScript(()=>{ window.TON_ENDPOINT='' }); const p=await c.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  let posts=0, kapot=false;
  await c.route(/script\.google\.com/,async r=>{ posts++; if(kapot) return r.fulfill({status:200,contentType:'text/html',body:'<html><body>Autorisatie is vereist om deze actie uit te voeren.</body></html>'}); const j=post(JSON.parse(r.request().postData())); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  await c.route(/unsplash/,r=>r.abort());
  const dk=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const dag={}; for(let i=0;i<4;i++){ const x=new Date(); x.setDate(x.getDate()-i); dag[dk(x)]=600 }
  await c.addInitScript(()=>{ window.TON_ENDPOINT='https://script.google.com/macros/s/TEST/exec' });
  await p.addInitScript(([acc,dag])=>{ if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',JSON.stringify({id:acc.id,code:acc.code,naam:'Anna Proef',klas:'klas 1 vwo',niv:7,max:7,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag,week:{},tijd:2400,upd:Date.now()})) },[acc,dag]);
  await p.goto(URL); await p.waitForTimeout(800);
  const wk=await p.locator('.weekkaart').innerText().catch(()=>'');
  ok(/Op weg naar Niveau 8/.test(wk)&&/4 oefendagen/.test(wk)&&!/Weekdoel/.test(wk),'dashboard toont progressiemeter en dagenteller: '+wk.replace(/\n+/g,' | ').slice(0,140));
  if(process.env.FOTO) await p.locator('.weekkaart').screenshot({path:process.env.FOTO+'/home.png'});
  { let lo=false; for(let k=0;k<12&&!lo;k++){ await p.evaluate(()=>{ startOefen({modus:'slim'}) }); await p.waitForTimeout(200); lo=await p.locator('#qbody .leeropdracht').count()>0 }
    ok(lo,'nieuw leerdoel begint met uitleg vooraf ("Nieuw! Dit ga je leren")') }
  await p.evaluate(()=>{ startOefen({modus:'slim'}); for(let k=0;k<10;k++){ const it=Q.it; onthoudBegin(it); verwerk(it,{goed:true,zeker:true,gegeven:'',juist:''}); SES.res.push(true); SES.recent.push(it.ld); if(k<9) volgendeItem() } eindeSessie() });
  await p.waitForTimeout(300);
  const uit=await p.locator('#app').innerText();
  ok(/Op weg naar Niveau 8: \d+%/.test(uit)&&/oefendag/.test(uit),'uitslag na een ronde toont progressiemeter en dagenteller');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/uitslag.png'});
  await p.waitForTimeout(2500);
  ok(posts>=1&&bladen.Data.getLastRow()===2,'staat na de ronde naar de server ('+posts+' verzoeken)');
  await p.evaluate(()=>{ event({t:'fout',niveau:7,domein:'S',leerdoel:LDS.find(l=>l.niv===7).id,opgave:'x',type:'open',trede:3,gegeven:'1',juist:'2',zeker:true,misc:'Jaartal en eeuw door elkaar (1450 ligt in de 15e eeuw)'}); sync() });
  await p.waitForTimeout(1500);
  ok(bladen.Foutenlog.getLastRow()===2&&await p.evaluate(()=>outbox().length)===0,'fout komt in de Foutenlog, wachtrij leeg');
  await c.setOffline(true); await p.waitForTimeout(300);
  await p.evaluate(()=>{ event({t:'signaal',soort:'test'}) }); await p.waitForTimeout(300);
  ok(/Offline/.test(await p.locator('#syncStatus').innerText()),'offline-melding: '+await p.locator('#syncStatus').innerText());
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/offline.png'});
  await c.setOffline(false); await p.waitForTimeout(3000);
  ok(await p.evaluate(()=>outbox().length)===0,'weer online: alles verstuurd');
  await p.evaluate(()=>{ const l=outbox(); l.push({t:'signaal',soort:'oud',eid:'oud1',tijd:Date.now()-2*864e5}); zetOutbox(l); syncStatus='fout'; toonSync() });
  ok(/nog niet verstuurd/.test(await p.locator('#syncStatus').innerText()),'waarschuwing na een dag niet verstuurd');
  ok(await p.evaluate(()=>document.fonts.check('700 16px Lexend')),'Lexend uit de huisstijlmap geladen');
  // server geeft een HTML-foutpagina (bijv. implementatie of toestemming): de reden is te lezen op het accountscherm
  kapot=true; await p.evaluate(()=>{ go('account') }); await p.click('button:has-text("Nu opslaan")'); await p.waitForTimeout(800);
  ok(/Reden: De server gaf geen geldig antwoord/.test(await p.locator('#app').innerText()),'reden van een mislukte opslag staat op het accountscherm');
  kapot=false; await p.evaluate(()=>{ zetOutbox([]); syncNietVoor=0 });
  // docent
  const p2=await c.newPage(); p2.on('pageerror',e=>errs.push('docent: '+e.message));
  await p2.goto(URL+'#docent'); await p2.waitForTimeout(500);
  await p2.evaluate(async()=>{ DOC.code='geheim'; DOC.data=await api('overzicht',{docentcode:'geheim'}); go('docent') });
  await p2.waitForTimeout(300);
  const tb=await p2.locator('.kaart',{hasText:'Terugblik van vandaag'}).innerText().catch(()=>'');
  ok(/Jaartal en eeuw door elkaar/.test(tb),'docent: terugblik van vandaag');
  ok(!(await p2.locator('.servermelding').count()),'geen melding over een oude server');
  await p2.click('button:has-text("Op het bord")'); await p2.waitForTimeout(200); await p2.click('#bord >> text=Toon de uitwerking');
  const bord=await p2.locator('#bord').innerText();
  ok(/Antwoord:/.test(bord),'bordweergave met uitwerking');
  if(process.env.FOTO) await p2.screenshot({path:process.env.FOTO+'/bord.png'});
  // master-ontwikkelaarscode: in een schone browser (testhash), daarna ontwikkelaarsmodus én docentscherm via de server
  const MC='test-master-code-1234', mz='00112233445566778899aabbccddeeff';
  const mh=require('crypto').pbkdf2Sync(MC,Buffer.from(mz,'hex'),310000,32,'sha256').toString('hex');
  const klaar=async(pg,f)=>{ for(let i=0;i<120;i++){ try{ if(await pg.evaluate(f)) return true }catch(e){} await pg.waitForTimeout(250) } return false };   // de pagina laadt zichzelf opnieuw na het narekenen
  props.MASTER_CODE=MC;
  const c3=await b.newContext({viewport:{width:1024,height:768},serviceWorkers:'block'}); await c3.route(/\/app\.[0-9a-f]+\.js/,async r=>{ const a=await r.fetch(), t=await a.text(); await r.fulfill({response:a,body:t.replace(/(GS_MASTER = \{ zout:')[0-9a-f]+('.*?hash:')[0-9a-f]+'/,(_,x,y)=>x+mz+y+mh+"'")}) });   // testcode in plaats van de echte: ook het narekenen na herladen loopt echt
   await c3.addInitScript(()=>{ window.TON_ENDPOINT='https://script.google.com/macros/s/test/exec' }); await c3.route(/script\.google\.com/,async r=>{ const j=post(JSON.parse(r.request().postData())); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  await c3.addInitScript(()=>{ window.TON_ENDPOINT='https://script.google.com/macros/s/TEST/exec' }); const p3=await c3.newPage(); p3.on('pageerror',e=>errs.push('master: '+e.message));
  await p3.goto(URL+'#docent'); await p3.waitForTimeout(400);
  await p3.evaluate(([z,h])=>{ GS_MASTER.zout=z; GS_MASTER.hash=h },[mz,mh]);
  await p3.fill('#dCode','Fout-Code-0000-xx'); await p3.click('button:has-text("Inloggen")'); await p3.waitForTimeout(2500);
  ok(await p3.evaluate(()=>!gsMaster()&&!DEV),'master: foute code ontgrendelt niets');
  await p3.evaluate(([z,h])=>{ GS_MASTER.zout=z; GS_MASTER.hash=h },[mz,mh]);
  await p3.fill('#dCode',' Test-Master-Code-1234'); await p3.click('button:has-text("Inloggen")');
  await klaar(p3,()=>typeof DEV!=='undefined'&&DEV&&gsMaster()&&S&&S.dev);
  ok(await p3.evaluate(()=>DEV&&gsMaster()&&S&&S.dev&&S.niv===12),'master: ontwikkelaarsmodus staat aan, niveau 12');
  ok(/Docentendashboard/.test(await p3.locator('#app').innerText()),'master: docentendashboard via de server geopend');
  ok(await p3.evaluate(mc=>!JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]).toLowerCase().includes(mc),MC),'master: de code staat nergens leesbaar in de opslag (P09)');
  ok(await p3.evaluate(()=>gsOpslag(o=>o.get('m')).then(s=>s instanceof CryptoKey&&!s.extractable)),'master: de bewaarde sleutel is niet uit te lezen');
  const p4=await c3.newPage(); await p4.goto(URL).catch(()=>{}); await klaar(p4,()=>typeof DEV!=='undefined'&&DEV&&S);
  ok(await p4.evaluate(()=>DEV&&S.max===NIVEAUS.length),'master: nieuw tabblad (andere app op hetzelfde adres) meteen open');
  await p4.evaluate(()=>{ window.confirm=()=>true; devUit() }).catch(()=>{}); await klaar(p4,()=>typeof DEV!=='undefined'&&!DEV&&gsMaster());
  ok(await p4.evaluate(()=>!DEV&&gsMaster()),'master: ontwikkelaarsmodus verlaten blijft uit, master blijft bewaard');
  // alleen de vlaggen zetten (zonder sleutel) opent niets; de oude leesbare 'gs-master' wordt gewist
  { const c5=await b.newContext({serviceWorkers:'block'}); const p5=await c5.newPage(); await p5.goto(URL); await p5.evaluate(()=>{ localStorage.setItem('opn-master-sleutel','aan'); sessionStorage.setItem('opn-master-ok','1'); localStorage.setItem('gs-master','oude-code') }); await p5.reload().catch(()=>{});
    ok(await klaar(p5,()=>typeof DEV!=='undefined'&&!gsMaster()&&!localStorage.getItem('opn-master-sleutel')&&!localStorage.getItem('gs-master')),'master: vlaggen zonder sleutel gaan meteen op slot, en de oude leesbare code is weg'); await c5.close(); }
  { // P09 herkeuring: de ontwikkelaarsvlag of vervalste master-vlaggen openen zonder code niets, ook niet na herladen
    const c6=await b.newContext({serviceWorkers:'block'}); await c6.route(/supabase|script\.google|unsplash/, r=>r.abort()); const p6=await c6.newPage(); await p6.goto(URL);
    await p6.evaluate(()=>{ localStorage.setItem(DEV_VLAG,'1') }); await p6.reload().catch(()=>{}); await p6.waitForTimeout(1500);
    const a=await p6.evaluate(()=>typeof DEV!=='undefined'&&DEV);
    await p6.evaluate(()=>{ localStorage.setItem(DEV_VLAG,'1'); localStorage.setItem('opn-master-sleutel','aan'); sessionStorage.setItem('opn-master-ok','1') }); await p6.reload().catch(()=>{});
    const dicht=await klaar(p6,()=>typeof DEV!=='undefined'&&!gsMaster()&&!localStorage.getItem('opn-master-sleutel')); await p6.reload().catch(()=>{}); await p6.waitForTimeout(1500);
    const b2=await p6.evaluate(()=>typeof DEV!=='undefined'&&DEV);
    ok(!a&&dicht&&!b2,'master: de ontwikkelaarsvlag of vervalste vlaggen zonder code geven geen ontwikkelaarsmodus'); await c6.close(); }
  await c3.close(); delete props.MASTER_CODE;
  // tijdlijn die volloopt: tien tijdvakken, vijftig canonvensters; een beheerst venster kleurt vol
  await p.evaluate(()=>{ go('home') }); await p.waitForTimeout(300);
  ok(await p.locator('.tijdlijn .tlrij').count()===10&&await p.locator('.tijdlijn .tlvensters i').count()===50,'tijdlijn: 10 tijdvakken en 50 canonvensters op het dashboard');
  await p.evaluate(()=>{ S.ld['C.1']={b:90,n:4,tr:3,rij:2,frij:0,l:Date.now(),u:Date.now()}; go('home') }); await p.waitForTimeout(200);
  ok(await p.evaluate(()=>document.querySelectorAll('.tijdlijn .tlvensters i.af').length===1&&tvB(1)>0),'tijdlijn: beheerst venster kleurt vol, balk van tijdvak 1 loopt op');
  if(process.env.FOTO) await p.locator('.tijdlijn').screenshot({path:process.env.FOTO+'/tijdlijn.png'});
  await p.click('.tijdlijn .tlrij >> nth=5'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>scherm==='tijdvak'&&document.querySelectorAll('.tlvenster').length===CANON.filter(c=>c.tv===6).length),'tijdvakscherm: kenmerken en de vensters van het tijdvak');
  const tvok=await p.evaluate(()=>{ startOefen({modus:'tijdvak',tv:6}); const ids=[]; for(let k=0;k<8;k++){ ids.push(Q.it.ld); const it=Q.it; onthoudBegin(it); verwerk(it,{goed:true,zeker:true,gegeven:'',juist:''}); SES.res.push(true); SES.recent.push(it.ld); volgendeItem() } go('home'); return ids.every(id=>LD[id].tv===6)?'':ids.join(',') });
  ok(tvok==='','oefenen per tijdvak geeft alleen opgaven van dat tijdvak '+tvok);
  // instaptoets: 20 vragen uit alle zes domeinen, elke vraag wordt getoond; alles goed = omhoog, alles fout = laagste niveau
  const instap=await p.evaluate(()=>{ const kopie=JSON.parse(JSON.stringify(S)); const uit=[];
    for(const goed of [true,false]){ S.klas='groep 7'; const doms=new Set(); startInstap(); let n=0;
      while(n<INSTAP_N){ doms.add(Q.it.dom); if(!(itemHtml(Q.it)||'').length) return 'lege vraag '+Q.it.ld; instapAntwoord({goed,zeker:true}); n++ }
      uit.push([n,doms.size,S.plaatsing.niv,STARTNIVEAU_KLAS['groep 7']]) }
    S=kopie; bewaar(false); go('home'); return uit });
  ok(Array.isArray(instap)&&instap[0][0]===20&&instap[0][1]===6&&instap[0][2]>instap[0][3]&&instap[1][2]===1,'instaptoets: '+JSON.stringify(instap)+' alles goed '+(instap[0]&&instap[0][2])+' (start '+(instap[0]&&instap[0][3])+'), alles fout '+(instap[1]&&instap[1][2]));
  ok(!errs.length,'geen JavaScript-fouten'+(errs.length?': '+errs.join(' / '):''));
  await b.close();
  console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle apptests geslaagd'); process.exit(fouten?1:0);
})();
