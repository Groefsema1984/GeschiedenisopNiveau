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
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.slice(0,2).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Slimme Start: oud tabblad begint opnieuw, middernacht loopt door'); process.exit(fouten?1:0);
})();
