// © 2026 Op Niveau. De Op Niveau-app uit de App Store en Google Play (user-agent "OpNiveauApp"): voorpagina overgeslagen,
// na het koppelen terug naar op-niveau.nl, knop "Alle vakken". Start eerst python3 -m http.server 8765, dan: node tools/winkelapptest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html';
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 OpNiveauApp';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const errs=[];
  const c=await b.newContext({viewport:{width:390,height:844},userAgent:UA});
  await c.route(/script\.google\.com|unsplash/,r=>r.abort());
  await c.route('https://op-niveau.nl/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<title>op-niveau</title>'}));
  await c.route('https://pgdnappzbdlukhtjpkhk.supabase.co/**',r=>r.fulfill({status:200,contentType:'application/json',
    body:JSON.stringify({ok:true,id:'k1',code:'X',naam:'Kim',klas:'groep 6',staat:null,toegang:{ok:true,tot:Date.now()+864e5}})}));
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForURL(/op-niveau\.nl\/app\//,{timeout:8000}).catch(()=>{});
  ok(/op-niveau\.nl\/app\/\?winkel=1/.test(p.url()),'zonder koppeling: voorpagina (met prijzen) overgeslagen, terug naar alle vakken');
  await p.goto(URL+'?koppelen=1&terug='+encodeURIComponent('https://op-niveau.nl/app/?winkel=1&gekoppeld=geschiedenis'));
  await p.waitForSelector('#gzCode',{timeout:8000}).catch(()=>{}); ok(await p.isVisible('#gzCode'),'?koppelen=1 opent het koppelscherm');
  ok(await p.evaluate(()=>![...document.querySelectorAll('a[href]')].some(a=>a.offsetParent&&/prijzen|account\.html|aanmelden|kopen/.test(a.getAttribute('href')))),'koppelscherm: geen links naar prijzen, portaal of aanmelden');
  if(await p.isVisible('#gzCode')){ await p.fill('#gzCode','ABCD-EFGH'); await p.click('#gzStart');
    await p.waitForURL(/gekoppeld=geschiedenis/,{timeout:10000}).catch(()=>{}); ok(/gekoppeld=geschiedenis/.test(p.url()),'na het typen van de code terug naar het startscherm van de app') }
  await c.clearCookies(); await p.goto(URL+'#leeg'); await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
  const terug='https://op-niveau.nl/koppel.html#n=Kim&volgende=1';
  await p.goto(URL+'?koppel=ABCD-EFGH&terug='+encodeURIComponent(terug));
  await p.waitForURL(u=>String(u).startsWith('https://op-niveau.nl/koppel.html'),{timeout:10000}).catch(()=>{});
  ok(p.url().startsWith('https://op-niveau.nl/koppel.html'),'na koppelen terug naar de koppelpagina');
  await p.goto(URL); await p.waitForTimeout(800);
  const sch=await p.evaluate(()=>scherm);
  ok(['home','instapIntro'].includes(sch),'gekoppeld: beginscherm van het vak ('+sch+')');
  ok(await p.isVisible('#opnAlle'),'knop Alle vakken zichtbaar');
  ok(await p.evaluate(()=>inStoreApp()&&alsApp()&&!gezinEerstBeginscherm()),'telt als winkel-app: geen betaalscherm, geen beginscherm-uitleg');
  { await p.evaluate(()=>{S.niv=S.niv||5;bewaar()}); await p.goto(URL+'?slim=15'); await p.waitForTimeout(900);
    ok(await p.evaluate(()=>scherm)==='quiz','Slimme Start (?slim=15) begint meteen met Slim oefenen');
    ok(/Nog 15 minuten voor een ster/.test(await p.textContent('#opnSlim')),'Slimme Start: knopje met de minuten');
    await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()-1000))); ok(await p.evaluate(()=>{opnSlimBalk();const k=document.getElementById('opnSlim');return /Tijd is om/.test(k.textContent)&&!k.getAttribute('href')}),'tijd om midden in een vraag: eerst afmaken, nog geen knop (keuring 16 SR18)'); await p.evaluate(()=>{opnSchermNu='films';opnSlimBalk()});
    ok(/op-niveau\.nl\/app\//.test(await p.getAttribute('#opnSlim','href')||'')&&/Terug naar alle vakken/.test(await p.textContent('#opnSlim'))&&/vg=/.test(await p.getAttribute('#opnSlim','href')),'na een kwartier: terug naar alle vakken, met voortgang'); }
  { await p.goto(URL+'?slim=10&deel=herhaal&volgend=Taal'); await p.waitForTimeout(900);
    ok(await p.evaluate(()=>scherm)==='quiz','Slimme Start deel 1 (herhalen) begint meteen');
    ok(/Deel 1 · herhalen · nog 10 min/.test(await p.textContent('#opnSlim')),'deel 1: knopje met herhalen en de minuten');
    await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()-1000))); ok(await p.evaluate(()=>{opnSlimBalk();const k=document.getElementById('opnSlim');return /Tijd is om/.test(k.textContent)&&!k.getAttribute('href')}),'tijd om midden in een vraag: eerst afmaken, nog geen knop (keuring 16 SR18)'); await p.evaluate(()=>{opnSchermNu='films';opnSlimBalk()});
    ok(/Klaar! Naar deel 2/.test(await p.textContent('#opnSlim'))&&/verder=1/.test(await p.getAttribute('#opnSlim','href')||''),'na deel 1: door naar deel 2 via het startscherm');
    await p.goto(URL+'?slim=10&deel=nieuw'); await p.waitForTimeout(900);
    ok(/Deel 2 · nieuwe stof/.test(await p.textContent('#opnSlim')),'deel 2: knopje nieuwe stof');
    await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()-1000))); ok(await p.evaluate(()=>{opnSlimBalk();const k=document.getElementById('opnSlim');return /Tijd is om/.test(k.textContent)&&!k.getAttribute('href')}),'tijd om midden in een vraag: eerst afmaken, nog geen knop (keuring 16 SR18)'); await p.evaluate(()=>{opnSchermNu='films';opnSlimBalk()});
    ok(/Klaar! Terug naar alle vakken/.test(await p.textContent('#opnSlim'))&&!/verder=1/.test(await p.getAttribute('#opnSlim','href')||''),'na deel 2: klaar voor vandaag, terug naar alle vakken');
    ok(await p.evaluate(()=>typeof OPN_VAK.voortgang().h==='number'),'voortgang telt wat klaarstaat om te herhalen'); }
  await p.goto(URL+'?koppel=ABCD-EFGH&terug='+encodeURIComponent(terug));
  await p.waitForURL(u=>String(u).startsWith('https://op-niveau.nl/koppel.html'),{timeout:10000}).catch(()=>{});
  ok(p.url().startsWith('https://op-niveau.nl/koppel.html'),'al gekoppeld: meteen door naar de koppelpagina');
  { // gratis niveautest (?test=1): zonder account de instaptoets, daarna dicht; een tweede keer meteen dicht
    const t=await b.newContext({viewport:{width:390,height:844},userAgent:UA}); await t.route(/script\.google\.com|unsplash|supabase/,r=>r.abort());
    await t.route('https://op-niveau.nl/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<title>op-niveau</title>'}));
    const q=await t.newPage(); q.on('pageerror',e=>errs.push(e.message)); await q.goto(URL+'?test=1'); await q.waitForTimeout(1000);
    ok(await q.evaluate(()=>scherm==='klasKiezen'&&S.opnTest&&S.demo&&S.naam==='Gast'),'niveautest: anoniem beginnen met groep kiezen');
    await q.evaluate(()=>{ S.klas='groep 6'; bewaar(false); go('instapIntro') });
    await q.goto(URL); await q.waitForTimeout(900);
    ok(!q.url().startsWith('http://127.0.0.1')||await q.evaluate(()=>typeof scherm!=='undefined'&&scherm==='welkom'),'daarna zonder ?test=1: niet de instaptoets (in de app terug naar alle vakken)');
    await q.goto(URL+'?test=1'); await q.waitForTimeout(900);
    ok(await q.evaluate(()=>scherm==='klasKiezen'&&S.opnTest),'opnieuw naar de instaptoets: begint weer met groep of klas kiezen');
    await q.selectOption('#kKlas','groep 6'); await q.evaluate(()=>kiesKlas()); await q.waitForTimeout(300);
    await q.evaluate(()=>startInstap()); await q.evaluate(()=>instapKlaar(4)); await q.waitForTimeout(300);
    ok(await q.evaluate(()=>scherm==='uitslag')&&/"n":4/.test(await q.evaluate(()=>localStorage.getItem('opn-test-geschiedenis')||'')),'niveautest: uitslag van de instaptoets, bewaard op het apparaat');
    await q.evaluate(()=>go('home')); await q.waitForTimeout(300);
    ok(await q.isVisible('#opnTestKoppel')&&!(await q.isVisible('a[href*="prijzen"]')),'na de niveautest: vak dicht, koppelcode, geen kooplinks');
    await q.goto(URL+'?test=1'); await q.waitForTimeout(800); ok(await q.isVisible('#opnTestKoppel'),'niveautest kan maar één keer');
    await q.click('#opnTestKoppel'); await q.waitForTimeout(300); ok(await q.evaluate(()=>scherm)==='gezinKoppel','vanuit het dichte vak naar koppelen');
    await t.close(); }
  const p2=await c.newPage(); await p2.goto(URL+'?terug='+encodeURIComponent('https://boos.example/')); await p2.waitForTimeout(500);
  ok(await p2.evaluate(()=>OPN_TERUG)==='','vreemd terug-adres genegeerd');
  const g=await b.newContext(); await g.route(/script\.google\.com|unsplash/,r=>r.abort()); const p3=await g.newPage(); await p3.goto(URL); await p3.waitForTimeout(600);
  ok(p3.url().startsWith('http://127.0.0.1')&&!(await p3.$('#opnAlle')),'gewone browser: niets anders');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close(); if(fouten){ console.log(fouten+' fout(en)'); process.exit(1) } console.log('winkel-app: alles in orde');
})();
