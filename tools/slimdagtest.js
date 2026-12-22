// Slimme Start hoort bij één dag: blijft een tabblad 's nachts open, dan telt de Slimme Start van gisteren niet meer
// (geen klokje, geen "deel 1 klaar"), zodat de Slimme Start van vandaag weer met de volle tijd begint.
// Laadt alleen src/opnapp.js in een lege pagina (geen account of server nodig). Draai: node tools/slimdagtest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/leeg.html?schil=1&slim=10&deel=herhaal&volgend=Taal', OPN=require('path').join(__dirname,'..','src','opnapp.js');
let fouten=0; const ok=(c,t)=>{ console.log((c?'✓ ':'✗ ')+t); if(!c) fouten++ };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext(); await c.route(/script\.google|supabase|unsplash/,r=>r.abort()); await c.route(/127\.0\.0\.1:8765\/leeg\.html/,r=>r.fulfill({status:200,contentType:'text/html',body:'<!DOCTYPE html><html><body></body></html>'}));
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300);
  const st=()=>p.evaluate(()=>({tot:+sessionStorage.getItem('opn-slim-tot')||0,dag:sessionStorage.getItem('opn-slim-dag'),fn:opnSlimTot()}));
  let s=await st();
  ok(s.tot>Date.now()+9*60000&&s.dag===await p.evaluate(()=>opnVandaag()),'Slimme Start van vandaag: 10 minuten, met de datum erbij');
  ok(s.fn===s.tot,'opnSlimTot geeft de tijd van vandaag');
  await p.evaluate(()=>opnSlimBalk());
  ok(/nog 10 min/.test(await p.evaluate(()=>{ const b=document.getElementById('opnSlim'); return b&&!b.hidden?b.textContent:'' })),'klokje rechtsboven: nog 10 minuten');
  // nacht voorbij: het tabblad stond nog open, de datum is van gisteren
  await p.evaluate(()=>{ sessionStorage.setItem('opn-slim-dag','2000-1-1'); sessionStorage.setItem('opn-slim-tot',String(Date.now()-3600000)); document.dispatchEvent(new Event('visibilitychange')) });
  await p.waitForTimeout(300);
  s=await st();
  ok(s.fn===0&&!s.tot&&!s.dag,'Slimme Start van gisteren is weg zodra het tabblad weer in beeld komt');
  ok(await p.evaluate(()=>{ const b=document.getElementById('opnSlim'); return !b||b.hidden }),'geen klokje of "deel 1 klaar" van gisteren');
  // vandaag opnieuw beginnen vanaf het startscherm: weer de volle tijd
  await p.goto(URL); await p.addScriptTag({path:OPN}); await p.waitForTimeout(300); s=await st();
  ok(s.tot>Date.now()+9*60000,'nieuwe Slimme Start: weer de volle 10 minuten');
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.slice(0,2).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Slimme Start begint elke dag opnieuw'); process.exit(fouten?1:0);
})();
