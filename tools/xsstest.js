// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest: kwaadaardige leerlinggegevens in de Sheet mogen in het docentenscherm nooit code laten draaien.
// De gegevens worden rechtstreeks in de nagebootste Sheet gezet (alsof een oudere server ze doorliet), zodat de app zelf getest wordt.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/xsstest.js
const {chromium}=require('playwright');
const vm=require('vm');
const {props,bladen,ctx,post}=maakServerMetData();
function maakServerMetData(){
  const s=require('./gs-mock.js').maakServer(); s.props.INSCHRIJFCODE='WELKOM-2026'; s.props.DOCENT_CODE='geheim'; s.ctx.setup(); return s }
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const X1='<img src=x onerror="window.__xss=1">', X2="x');window.__xss=2;//|open", X3='"><img src=x onerror=window.__xss=3>';
const acc=post({actie:'nieuw2',inschrijfcode:'WELKOM-2026',naam:'Anna Proef',klas:'klas 1 vwo'});
const DOM=vm.runInContext('DOMEIN_IDS',ctx)[0];
post({actie:'sync2',id:acc.id,code:acc.code,staat:{ver:2,upd:Date.now(),niv:7,max:7,tijd:60,aantal:3,dom:{},fb:{},toetsen:[],dag:{},week:{}},
  events:[{t:'fout',eid:'e1',niveau:7,domein:DOM,leerdoel:'x',opgave:'o',type:'open',gegeven:'1',juist:'2',misc:'Iets'}]});
// kwaadaardige waarden rechtstreeks in de Sheet
const rij=bladen.Leerlingen.rijen.find(x=>x[0]===acc.id); rij[1]=X1; rij[6]=X1; rij[7]=X3; rij[10]=X1;
const d=bladen.Data.rijen.find(x=>x[0]===acc.id); const st=JSON.parse(d.slice(2).join('')); st.niv=X1; st.fb={[X1]:{keer:X1,gegeven:X3,u:1}}; d[2]=JSON.stringify(st); d[3]=d[4]=d[5]='';
bladen.Foutenlog.rijen.find(x=>x[0]==='e1')[17]=X1;
const kop=vm.runInContext('KOP.Sjablonen',ctx); const sj=kop.map(()=>''); sj[0]=X2; sj[1]='x'; sj[2]='open'; sj[4]=40; sj[16]='Verdacht'; bladen.Sjablonen.rijen.push(sj);
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}}); await c.addInitScript(()=>{ window.TON_ENDPOINT='https://script.google.com/macros/s/test/exec' }); 
  await c.route(/script\.google\.com/,async r=>{ const j=post(JSON.parse(r.request().postData())); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  await c.route(/unsplash/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',dl=>{ errs.push('dialoog'); dl.dismiss() });
  await p.goto(URL+'#docent'); await p.waitForTimeout(500);
  await p.evaluate(async()=>{ DOC.code='geheim'; DOC.data=await api('overzicht',{docentcode:'geheim'}); go('docent') }); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>!window.__xss&&!document.querySelector('#app img[src="x"]')),'klassenoverzicht: geen code uit leerlinggegevens');
  ok(/Anna|‹img/.test(await p.locator('#app').innerText()),'klassenoverzicht toont de leerling nog');
  await p.evaluate(id=>docentLeerling(id),acc.id); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>!window.__xss&&!document.querySelector('#app img[src="x"]')),'leerlingdetail: geen code uit de opgeslagen voortgang');
  await p.evaluate(()=>go('docent')); await p.waitForTimeout(200);
  await p.evaluate(()=>typeof docentAnalyse==='function'?docentAnalyse():go('docentAnalyse')); await p.waitForTimeout(800);
  for(const k of await p.locator('#app button:has-text("Blokkeer"), #app button:has-text("Herstel"), #app button:has-text("Automatisch")').all()) await k.click().catch(()=>{});
  await p.waitForTimeout(400);
  ok(await p.evaluate(()=>!window.__xss),'kwaliteitscontrole: knoppen bij een vals sjabloon voeren geen code uit');
  ok(!errs.includes('dialoog'),'geen pop-up');
  await b.close();
  console.log(fouten?`\n${fouten} XSS-test(s) mislukt`:'\nAlle XSS-tests geslaagd'); process.exit(fouten?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
