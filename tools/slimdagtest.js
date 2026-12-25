// Een oude Slimme Start telt niet meer: blijft een tabblad 's nachts open (tijd al meer dan een uur om), dan verdwijnt
// het klokje en "deel 1 klaar", zodat de Slimme Start van vandaag weer met de volle tijd begint. Een Slimme Start die
// net klaar is, of die over middernacht loopt, blijft gewoon staan.
// Laadt alleen src/opnapp.js in een lege pagina (geen account of server nodig). Draai: node tools/slimdagtest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/leeg.html?schil=1&slim=10&deel=herhaal&volgend=Taal', OPN=require('path').join(__dirname,'..','src','opnapp.js');
let fouten=0; const ok=(c,t)=>{ console.log((c?'✓ ':'✗ ')+t); if(!c) fouten++ };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext(); await c.route(/script\.google|supabase|unsplash/,r=>r.abort()); await c.route(/127\.0\.0\.1:8765\/leeg\.html/,r=>r.fulfill({status:200,contentType:'text/html',body:'<!DOCTYPE html><html><body></body></html>'}));
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300);
  const st=()=>p.evaluate(()=>({tot:+sessionStorage.getItem('opn-slim-tot')||0,fn:opnSlimTot()}));
  const klok=()=>p.evaluate(()=>{ opnSlimBalk(); const b=document.getElementById('opnSlim'); return b&&!b.hidden?b.textContent:'' });
  let s=await st();
  ok(s.tot>Date.now()+9*60000&&s.fn===s.tot,'Slimme Start: 10 minuten');
  ok(/nog 10 min/.test(await klok()),'klokje rechtsboven: nog 10 minuten');
  // net klaar (5 minuten geleden): blijft staan, zodat deel 2 nog kan
  await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()-5*60000))); s=await st();
  ok(s.fn===s.tot&&s.tot>0,'net klaar: de Slimme Start blijft staan (deel 2 kan nog)');
  ok((await klok())!=='','klokje of "deel 1 klaar" blijft zichtbaar');
  // over middernacht: tijd loopt nog, datum maakt niet uit
  await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()+5*60000))); s=await st();
  ok(s.fn===s.tot,'loopt nog (ook over middernacht): blijft gewoon doorlopen');
  // nacht voorbij: het tabblad stond nog open, de tijd is al uren om
  await p.evaluate(()=>{ sessionStorage.setItem('opn-slim-tot',String(Date.now()-8*3600000)); document.dispatchEvent(new Event('visibilitychange')) });
  await p.waitForTimeout(300);
  s=await st();
  ok(s.fn===0&&!s.tot&&!(await p.evaluate(()=>sessionStorage.getItem('opn-slim-deel'))),'oude Slimme Start is weg zodra het tabblad weer in beeld komt');
  ok(await p.evaluate(()=>{ const b=document.getElementById('opnSlim'); return !b||b.hidden }),'geen klokje of "deel 1 klaar" van gisteren');
  // vandaag opnieuw beginnen vanaf het startscherm: weer de volle tijd
  await p.goto(URL); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+9*60000,'nieuwe Slimme Start: weer de volle 10 minuten');
  // eerder stoppen (Sander 25-12): de resterende tijd gaat mee naar het startscherm, en ?slims= begint met precies die rest
  await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()+240000)));
  let u=await p.evaluate(()=>opnStartUrl());
  ok(/[?&]slimrest=2(39|40)&slimdeel=herhaal/.test(u),'terug naar alle vakken na 6 minuten: nog 4 minuten gaan mee ('+u.replace(/^.*\?/,'?')+')');
  await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()-1000))); u=await p.evaluate(()=>opnStartUrl());
  ok(!/slimrest/.test(u),'tijd om: geen rest mee');
  await p.evaluate(()=>{ sessionStorage.setItem('opn-slim-tot',String(Date.now()+240000)); sessionStorage.removeItem('opn-slim-deel') }); u=await p.evaluate(()=>opnStartUrl());
  ok(!/slimrest/.test(u),'Slimme Start van één vak (geen deel): geen rest mee');
  await p.goto(URL.replace('slim=10','slims=240')); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+230000&&s.tot<Date.now()+241000&&/nog 4 min/.test(await klok()),'verder met ?slims=240: nog 4 minuten op het klokje');
  // app helemaal afgesloten midden in een blok: bij de volgende Slimme Start van vandaag verder met de bewaarde rest
  await p.evaluate(()=>{ sessionStorage.setItem('opn-slim-tot',String(Date.now()+180000)); opnSlimBalk(); });
  const bw=await p.evaluate(()=>JSON.parse(localStorage.getItem('opn-slimrest-vak')||'null'));
  ok(bw&&bw.deel==='herhaal'&&bw.rest>=175&&bw.rest<=180,'tussendoor bewaard: nog 3 minuten in deel herhaal');
  await p.evaluate(()=>sessionStorage.clear());   /* app dicht: sessionStorage weg, localStorage blijft */
  await p.goto(URL+'&slimverder=1'); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+170000&&s.tot<Date.now()+181000,'app opnieuw open, "Ga verder waar je was" (?slimverder=1): verder met nog 3 minuten in plaats van 10');
  await p.evaluate(()=>{ sessionStorage.setItem('opn-slim-tot',String(Date.now()+8000)); opnSlimBalk(); sessionStorage.clear() });
  ok((await p.evaluate(()=>JSON.parse(localStorage.getItem('opn-slimrest-vak')||'null')))?.rest===0,'dicht met minder dan 15 s over: bewaard als klaar (0)');
  await p.goto(URL+'&slimverder=1'); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot<=Date.now()+1500,'verder met minder dan 15 s: meteen klaar, geen nieuwe 10 minuten (SR2)');
  await p.evaluate(()=>{ localStorage.setItem('opn-slimrest-vak',JSON.stringify({d:(d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())(new Date()),deel:'herhaal',rest:100})); sessionStorage.clear() });
  await p.goto(URL); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+9*60000&&!(await p.evaluate(()=>localStorage.getItem('opn-slimrest-vak'))),'nieuwe Slimme Start (zonder slimverder): volle 10 minuten, oude rest weg');
  await p.goto(URL.replace('slim=10','slims=1700')); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot<=Date.now()+601000,'?slims hooguit 10 minuten (SR6)');
  await p.goto(URL); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+9*60000,'daarna (of de volgende dag) weer de volle 10 minuten');
  await p.evaluate(()=>{ localStorage.setItem('opn-slimrest-vak',JSON.stringify({d:'2020-1-1',deel:'herhaal',rest:100})); sessionStorage.clear() });
  await p.goto(URL+'&slimverder=1'); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+9*60000,'een rest van een andere dag telt niet');
  await p.evaluate(()=>{ localStorage.setItem('opn-slimrest-vak',JSON.stringify({d:(d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())(new Date()),deel:'nieuw',rest:100})); sessionStorage.clear() });
  await p.goto(URL+'&slimverder=1'); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+9*60000,'een rest van het andere deel telt niet');
  ok(/const u = opnStartUrl\(\), bijna = opnSlimTot\(\) - Date\.now\(\) < 15000;/.test(require('fs').readFileSync(OPN,'utf8')) && /location\.href = bijna \? u \+ \(u\.indexOf\('\?'\) > -1 \? '&' : '\?'\) \+ \(volgend \? 'verder=1' : 'slimklaar=1'\) : u;/.test(require('fs').readFileSync(OPN,'utf8')),'Stoppen: eerst het adres met de rest, dan pas wissen; minder dan 15 s over telt als klaar');
  { const src = require('fs').readFileSync(OPN,'utf8'); ok(/b\.style\.cssText = 'display:block;position:relative;[^']*-webkit-touch-callout:none'/.test(src) && !/b\.style\.cssText = 'position:fixed/.test(src) && /kop\.after\(b\)/.test(src) && /b\.style\.webkitTouchCallout = 'none'; b\.setAttribute\('draggable', 'false'\)/.test(src), 'klok als strook onder de kop, niet zwevend (dekt geen antwoord af), en geen voorvertoning bij lang indrukken');
    ok(/let n = 20;/.test(src) && /'Over ' \+ n \+ \(n === 1 \? ' seconde' : ' seconden'\) \+ ' ga je vanzelf verder\.'/.test(src) && /document\.hidden \|\| document\.querySelector\('\.feest'\)\) return; n--;/.test(src)
      && /const rust = \(\) => \{ n = 20; zet\(\); \}/.test(src) && /\['scroll', 'touchstart', 'pointerdown', 'keydown', 'wheel'\]/.test(src), 'tijd om: na 20 s rust vanzelf verder, niet tijdens lezen, tikken of een feestvenster (SR21)');
    ok(/\['slim', 'slims', 'slimverder', 'deel', 'volgend'\]\.forEach\(k => q\.delete\(k\)\)/.test(src) && /history\.replaceState\(/.test(src), 'Slimme Start-gegevens uit het adres: de terugknop start geen nieuw deel 1 (SR18)');
    ok(/!OPN_SLIM_BEZIG\.includes\(opnSchermNu\)/.test(src), 'klokje: na de tijd alleen klikbaar buiten een vraag (SR20)');
    ok(/if \(o\.rest < 15\) sessionStorage\.removeItem\('opn-slim-start'\)/.test(src), 'Ga verder zonder rest: meteen klaar, geen nieuwe ronde (SR2b)');
    ok(!/if \(rest > 0\) el\.querySelectorAll\('\.voet button/.test(src), 'ook na de tijd geen Naar dashboard of Nog een ronde naast de knop'); }
  /* iPhone (390 px): het klokje staat als strook onder de kop en dekt bij geen enkele scrollstand een antwoord af (melding 25-12) */
  { const t=await b.newContext({viewport:{width:390,height:700}}); await t.route(/127\.0\.0\.1:8765\/leeg\.html/,r=>r.fulfill({status:200,contentType:'text/html',body:'<!DOCTYPE html><html><body style="margin:0"><header style="height:60px;background:#0C1D48"></header><main>'+Array.from({length:8},(_,i)=>'<button class="optie" style="display:block;width:90%;height:120px;margin:12px auto">Antwoord '+i+'</button>').join('')+'</main></body></html>'})); await t.route(/script\.google|supabase|unsplash/,r=>r.abort());
    const q=await t.newPage(); await q.goto(URL); await q.addScriptTag({path:OPN}); await q.waitForTimeout(300);
    const r=await q.evaluate(async()=>{ opnSlimBalk(); const k=document.getElementById('opnSlim'); if(!k||k.hidden) return 'geen klokje'; if(k.previousElementSibling!==document.querySelector('header')) return 'niet onder de kop'; let mis='';
      for(let y=0;y<=document.documentElement.scrollHeight;y+=80){ window.scrollTo(0,y); await new Promise(z=>requestAnimationFrame(z)); const a=k.getBoundingClientRect();
        document.querySelectorAll('.optie').forEach((o,i)=>{ const c=o.getBoundingClientRect(); if(a.height&&c.top<a.bottom&&c.bottom>a.top&&c.left<a.right&&c.right>a.left&&a.bottom>0&&a.top<innerHeight) mis='antwoord '+i+' bij scroll '+y }) } return mis });
    ok(r==='','klokje op de telefoon dekt geen antwoord af'+(r?': '+r:'')); await t.close(); }
  { const t=await b.newContext({viewport:{width:390,height:700}}); await t.route(/127\.0\.0\.1:8765\/leeg\.html/,r=>r.fulfill({status:200,contentType:'text/html',body:'<!DOCTYPE html><html><body style="margin:0"><header style="position:sticky;top:0;z-index:10;height:60px;background:#0C1D48"></header><main style="height:3000px"></main></body></html>'})); await t.route(/script\.google|supabase|unsplash/,r=>r.abort());
    const q=await t.newPage(); await q.goto(URL); await q.addScriptTag({path:OPN}); await q.waitForTimeout(300);
    const r=await q.evaluate(async()=>{ opnSlimBalk(); document.getElementById('opnSlim').style.pointerEvents='auto'; /* anders ziet elementFromPoint de strook niet */ window.scrollTo(0,20); await new Promise(z=>requestAnimationFrame(z));
      const e=document.elementFromPoint(195,50); const kop=!!(e&&e.closest('header'));
      window.scrollTo(0,400); await new Promise(z=>requestAnimationFrame(z)); opnSlimInBeeld(); await new Promise(z=>requestAnimationFrame(z)); return {kop, boven: scrollY===0} });
    ok(r.kop,'strook schuift onder de vaste kop door, niet eroverheen (keuring 25-12)');
    ok(r.boven,'opnSlimInBeeld: klokje uit beeld gescrold, dan terug naar boven'); await t.close(); }
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.slice(0,2).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Slimme Start: oud tabblad begint opnieuw, middernacht loopt door, stoppen bewaart de rest'); process.exit(fouten?1:0);
})();
