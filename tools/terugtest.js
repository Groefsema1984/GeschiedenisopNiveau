// Terugknop van de browser: elk scherm heeft een eigen plek in de geschiedenis (terug.js).
// Start eerst: python3 -m http.server 8765
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/';
let fouten=0; const ok=(c,t)=>{ console.log((c?'✓ ':'✗ ')+t); if(!c) fouten++ };
(async()=>{
  const b=await chromium.launch(); const errs=[];
  const c=await b.newContext({viewport:{width:1100,height:800}}); await c.route(/unsplash|script\.google\.com|supabase/,r=>r.abort());
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  const s=()=>p.evaluate(()=>scherm), terug=async()=>{ await p.goBack(); await p.waitForTimeout(300) };
  await p.goto(URL+'?school=geen'); await p.waitForTimeout(500);
  await p.evaluate(()=>go('contact')); await p.waitForTimeout(200);
  await terug(); ok(await s()==='welkom','contact → terug → voorpagina');
  await p.evaluate(()=>vpNaarInloggen()); await p.waitForTimeout(200);
  ok(await p.evaluate(()=>location.hash==='#inloggen'),'inlogpagina heeft #inloggen');
  await p.evaluate(()=>go('docentLogin')); await p.waitForTimeout(200);
  await terug(); ok(await s()==='inloggen','docent → terug → inlogpagina');
  await terug(); ok(await s()==='welkom','inlogpagina → terug → voorpagina');
  await p.goForward(); await p.waitForTimeout(300); ok(await s()==='inloggen','vooruit werkt ook');
  // ingelogde leerling
  const c2=await b.newContext(); await c2.route(/unsplash|script\.google\.com|supabase/,r=>r.abort());
  const q=await c2.newPage(); q.on('pageerror',e=>errs.push(e.message));
  await q.addInitScript(()=>{ for(const k of ['rekenvel-v1','taalniveau-v1','gesniveau-v1']) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify({id:'X1-TEST',code:'123456',naam:'Anna Proef',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await q.goto(URL); await q.waitForTimeout(500);
  const qs=()=>q.evaluate(()=>scherm), qt=async()=>{ await q.goBack(); await q.waitForTimeout(300) };
  ok(await qs()==='home','ingelogd: start op het dashboard');
  await q.evaluate(()=>go('niveaus')); await q.evaluate(()=>go('account')); await q.evaluate(()=>go('contact'));
  await qt(); ok(await qs()==='account','contact → terug → account');
  await qt(); ok(await qs()==='niveaus','account → terug → niveaus');
  await qt(); ok(await qs()==='home','niveaus → terug → dashboard');
  await q.evaluate(()=>startOefen({modus:'slim'})); await q.waitForTimeout(300);
  ok(await qs()==='quiz','oefenen gestart');
  await qt(); ok(await qs()==='home','oefenen → terug → dashboard');
  await q.evaluate(()=>go('fouten')); await qt(); ok(await qs()==='home','de afgebroken oefenronde wordt overgeslagen');
  // instaptoets: terug vraagt eerst of je wilt stoppen
  await q.evaluate(()=>{ S.plaatsing=null; startInstap() }); await q.waitForTimeout(300);
  let vraag=''; q.once('dialog',d=>{ vraag=d.message(); d.dismiss() });
  await qt(); ok(/stoppen/.test(vraag)&&await qs()==='quiz','instaptoets: terug vraagt eerst, bij "nee" blijf je in de toets');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle terugknoptests geslaagd'); process.exit(fouten?1:0);
})();
