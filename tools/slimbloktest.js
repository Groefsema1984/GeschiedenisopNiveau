// Slimme Start-blok van 10 minuten (Sander 25-12): is een ronde klaar en loopt de tijd nog, dan gaat het kind in dit vak
// verder (eerst nieuwe stof in het onderdeel van de herhaling), zonder andere knoppen. Is de tijd om, dan één knop naar
// deel 2 (verder=1) of, na het laatste deel, terug naar het startscherm met slimklaar=1 (weekvinkje). Zonder Slimme Start
// verandert er niets. Draai: node tools/slimbloktest.js (server op poort 8765)
const {chromium}=require('playwright');
const POORT=process.env.POORT||8765, URL=`http://127.0.0.1:${POORT}/index.html?schil=1&slim=10&deel=herhaal&volgend=Rekenen`;
let fouten=0; const ok=(c,t)=>{ console.log((c?'✓ ':'✗ ')+t); if(!c) fouten++ };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c.route(/unsplash|script\.google|supabase/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(900);
  const ronde=(modus)=>p.evaluate(m=>{ startOefen({modus:'slim'}); const ld=SES.recent[0]||Object.keys(LD).find(k=>LD[k].niv===S.niv)||Object.keys(LD)[0];
    SES.ctx={modus:m}; SES.recent=[ld,ld,ld]; SES.res=[true,false,true]; SES.i=SES.n; eindeSessie();
    const k=document.getElementById('opnSlimVerder'), a=k&&k.querySelector('a');
    return { knop:!!k, tekst:k?k.textContent:'', href:a?a.getAttribute('href'):'', anders:[...document.querySelectorAll('#app .voet button,#app .voet a')].filter(x=>x.offsetParent&&!(k&&k.contains(x))).length, dom:LD[ld]&&LD[ld].dom }; },modus);
  let r=await ronde('herhaal');
  ok(r.knop&&/Verder oefenen/.test(r.tekst)&&/nieuwe vragen/.test(r.tekst),'herhaling klaar, tijd over: knop "Verder oefenen" met nieuwe vragen');
  ok(r.anders===0,'tijdens het blok geen andere knoppen onder de uitslag');
  ok(await p.evaluate(()=>{ const b=[...document.querySelectorAll('#opnSlimVerder button')].find(x=>x.textContent==='Stoppen'); return !!b&&!!b.offsetParent }),'kleine knop Stoppen staat erbij');
  await p.evaluate(()=>{ SES.vormen=['mc','mc'] });
  await p.evaluate(()=>document.querySelector('#opnSlimVerder button').click()); await p.waitForTimeout(200);
  await p.evaluate(()=>{ if(scherm==='intro'&&typeof introKlaar==='function') introKlaar() });   // eerst de uitleg weg, dan staat de eerste vraag
  ok(await p.evaluate(()=>{ const v=SES.vormen||[]; return v.length>=3&&v[0]==='mc'&&v[1]==='mc'&&v[2]!=='mc' }),'na mc, mc in de vorige ronde is de eerste vraag geen meerkeuze (vormen gaan mee: '+JSON.stringify(await p.evaluate(()=>SES.vormen))+')');
  const na=await p.evaluate(()=>({scherm, modus:SES&&SES.ctx&&SES.ctx.modus, dom:SES&&SES.ctx&&SES.ctx.dom}));
  ok(['quiz','intro'].includes(na.scherm)&&na.modus==='domein'&&na.dom===r.dom,'verder: nieuwe stof in hetzelfde onderdeel ('+na.modus+' '+na.dom+')');
  ok(await p.evaluate(()=>{ SES.slimTot=Date.now()-1; volgendeItem(); return scherm==='uitslag' }),'tijd om midden in een ronde: de ronde stopt na de vraag van nu');
  await p.evaluate(d=>{ startOefen({modus:'domein',dom:d}) },r.dom); await p.waitForTimeout(100);
  r=await ronde('domein');
  ok(await p.evaluate(()=>{ const t=Date.now()+30000; sessionStorage.setItem('opn-slim-tot',String(t)); document.getElementById('opnSlimVerder').remove(); opnSlimNaRonde(document.querySelector('#app .kaart'),SES); return /Nog even/.test(document.getElementById('opnSlimVerder').textContent)&&!/1 min/.test(document.getElementById('opnSlimVerder').textContent) }),'onder een minuut: "Nog even", niet "Nog 1 min"');
  ok(await p.evaluate(()=>{ sessionStorage.setItem('opn-slim-tot',String(Date.now()-1)); document.querySelector('#opnSlimVerder button').click(); const k=document.getElementById('opnSlimVerder'); const z=scherm==='uitslag'&&!!k&&!!k.querySelector('a'); sessionStorage.setItem('opn-slim-tot',String(Date.now()+600000)); k.remove(); opnSlimNaRonde(document.querySelector('#app .kaart'),SES); return z }),'na de tijd op Verder oefenen: geen nieuwe ronde, maar door naar het volgende deel');
  ok(r.knop&&/Goed bezig/.test(r.tekst),'daarna gaat het gewoon door tot de tijd om is');
  await p.evaluate(()=>document.querySelector('#opnSlimVerder button').click()); await p.waitForTimeout(200);
  ok(await p.evaluate(()=>['quiz','intro'].includes(scherm)&&SES.ctx.modus==='slim'),'na nieuwe stof: slim oefenen in dit vak');
  await p.evaluate(()=>sessionStorage.setItem('opn-slim-tot',String(Date.now()-1000)));
  r=await ronde('slim');
  ok(r.knop&&/deel 2: Rekenen/.test(r.tekst)&&/verder=1/.test(r.href),'tijd om: grote knop door naar deel 2');
  await p.evaluate(()=>sessionStorage.removeItem('opn-slim-volgend'));
  r=await ronde('slim');
  ok(r.knop&&/klaar/.test(r.tekst)&&/slimklaar=1/.test(r.href)&&!/verder=1/.test(r.href),'laatste deel klaar: terug met slimklaar=1 (weekvinkje)');
  ok(await p.evaluate(()=>{ opnSlimBalk(); const b=document.getElementById('opnSlim'); return !!b&&/slimklaar=1/.test(b.getAttribute('href')||'') }),'ook het knopje bovenaan wijst naar slimklaar=1');
  await p.evaluate(()=>['opn-slim-tot','opn-slim-deel','opn-slim-volgend'].forEach(k=>sessionStorage.removeItem(k)));
  r=await ronde('herhaal');
  ok(!r.knop&&r.anders>0,'zonder Slimme Start: uitslag zoals altijd');
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.slice(0,2).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Slimme Start-blok: doorgaan tot de tijd om is'); process.exit(fouten?1:0);
})();
