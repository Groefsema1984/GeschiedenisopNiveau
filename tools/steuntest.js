// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest dyslexiemodus (src/hulpstand.js).
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/steuntest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})); window.__gelezen=0; });
  await c.route(/unsplash|script\.google|elevenlabs|supabase/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(700);
  let r=await p.evaluate(()=>({lees:leesSteun(),tijd:extraTijd()}));
  ok(!r.lees&&!r.tijd,'standaard staat de dyslexiemodus uit');
  r=await p.evaluate(()=>{ go('account'); const t=document.querySelector('.steunkaart'); return {t:t?t.textContent:'',n:document.querySelectorAll('.steunkaart input[type=checkbox]').length} });
  ok(r.n===1&&/Dyslexiemodus/.test(r.t)&&/namen en begrippen/.test(r.t)&&/landelijke richtlijnen/.test(r.t),'accountscherm: vinkje dyslexiemodus met uitleg (geen dyscalculie in Taal)');
  await p.click('.steunkaart input[onchange*="leessteun"]');
  r=await p.evaluate(()=>({lees:S.leessteun,body:document.body.className,tijd:extraTijd()}));
  ok(r.lees&&/leessteun/.test(r.body)&&/rustig/.test(r.body)&&r.tijd,'dyslexiemodus aan: ruimere tekst, rustig scherm, extra tijd');
  r=await p.evaluate(async()=>{ window.voorlezen=()=>{ window.__gelezen++ }; startOefen({modus:'slim'}); await new Promise(z=>setTimeout(z,600)); return window.__gelezen });
  ok(r>=1,'opgave wordt vanzelf voorgelezen');
  // kleine spelfout bij een getypte naam of begrip: met dyslexiemodus goed (met de goede spelling erbij), zonder niet
  r=await p.evaluate(()=>{
    for(const l of LDS.filter(l=>!l.regio)){ const tf=l.tikfout; l.tikfout=false; for(let k=0;k<6;k++){ let it; try{ it=maakItem(l.id,{trede:3,bron:'oefen',vorm:'open',seed:k+1}) }catch(e){ continue }
      if(!it||it.vorm!=='open'||!it.antw||String(it.antw).length<6||/[\s\d]/.test(it.antw)) continue;
      const a=String(it.antw), fout=a.slice(0,2)+(a[2]==='e'?'a':'e')+a.slice(3);
      toonItem(it); document.querySelector('#antw').value=fout; const met=nakijk();
      S.leessteun=false; const st=l.streng; l.streng=true; toonItem(it); document.querySelector('#antw').value=fout; const zonder=nakijk(); l.streng=st;
      toonItem(it); document.querySelector('#antw').value=fout; const soepel=nakijk(); S.leessteun=true;
      l.tikfout=tf; return {met:met.goed,zonder:zonder.goed,soepel:soepel.goed,ld:l.id} } l.tikfout=tf; } return null });
  // 25-12 soepel nakijken: zonder dyslexiemodus telt één tikfout (woord vanaf 5 letters) nu ook goed, behalve bij een strenge vraag (definitie, vakbegrip)
  ok(r&&r.met&&!r.zonder&&r.soepel,'dyslexiemodus: kleine spelfout telt niet mee; zonder dyslexiemodus ook goed, behalve bij een strenge vraag'+(r?' ('+r.ld+')':' (geen open vraag gevonden)'));
  r=await p.evaluate(()=>{ S.gezin=true; zetSteun('leessteun',false); steunVanServer({lezen:true,rekenen:false}); return S.leessteun });
  ok(r,'stand uit het ouderportaal wordt overgenomen');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fouten?`\n${fouten} fout`:'\nDyslexiemodus Geschiedenis: alles goed'); process.exit(fouten?1:0);
})();
