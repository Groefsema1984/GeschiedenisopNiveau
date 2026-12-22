// Op Niveau © 2026. Eén instap (grote ronde 22-12): het kind kiest zijn groep één keer in de app, het vak vraagt het niet
// opnieuw. En de instaptoets van groep 3-4: kort, begint op het laagste niveau, blijft bij de eigen groep en gaat pas na
// drie keer zeker goed omhoog. Groep 3 begint bij de beginstof, groep 4 bij de stof van groep 3 (hooguit één niveau boven de eigen groep). Gelijk in alle motorvakken.
// Start eerst een webserver in de map van de repo: python3 -m http.server 8765, draai dan: node tools/eeninstaptest.js [poort]
const {chromium}=require('playwright');
const URL='http://127.0.0.1:'+(process.argv[2]||8765)+'/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
async function pagina(b,q){ const c=await b.newContext({viewport:{width:1000,height:900}}); await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|supabase|script\.google\.com|googleapis/,r=>r.abort()); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+q); await p.waitForTimeout(1200); return {c,p,errs} }
(async()=>{
  const b=await chromium.launch(); const errs=[];
  // 1. groep uit de app: geen keuzescherm, meteen de instaptoets
  const groepen=await (async()=>{ const {c,p}=await pagina(b,''); const g=await p.evaluate(()=>KLASSEN.filter(k=>/^groep [3-8]$/.test(k)&&!(typeof TE_JONG!=='undefined'&&TE_JONG.includes(k)))); await c.close(); return g })();
  for(const k of [groepen[0],groepen[groepen.length-1]]){ const g=+k.slice(-1);
    const {c,p,errs:e}=await pagina(b,`?schil=1&groep=${g}&test=1`); errs.push(...e);
    const st=await p.evaluate(()=>({scherm,klas:S&&S.klas}));
    ok(st.scherm==='instapIntro'&&st.klas===k,`groep ${g} uit de app: meteen de instaptoets, zonder keuzescherm (${st.scherm}, ${st.klas})`);
    await c.close() }
  // 2. klas op de middelbare school (schooltype onbekend): wel het keuzescherm, zonder "Nieuw in" voor een nieuw kind
  { const {c,p,errs:e}=await pagina(b,'?schil=1&groep=11&test=1'); errs.push(...e);
    ok(await p.evaluate(()=>scherm)==='klasKiezen','klas 3 uit de app: keuzescherm (schooltype kiezen)');
    ok(!/Nieuw in|voortgang blijft gewoon bewaard/.test(await p.locator('#app').innerText()),'nieuw kind ziet geen "Nieuw in…" of "voortgang blijft bewaard"');
    await c.close() }
  // 3. instaptoets groep 3-4
  for(const k of groepen.filter(k=>/groep [34]$/.test(k))){
    for(const soort of ['goed','fout','gok']){
      const {c,p,errs:e}=await pagina(b,`?schil=1&groep=${k.slice(-1)}&test=1`); errs.push(...e);
      ok(/We kijken wat je al kunt/.test(await p.locator('#app').innerText()),`${k}: korte intro`);
      const zinnen=await p.evaluate(()=>document.querySelector('.instapjong').innerText.split(/[.!?\n]+/).map(z=>z.trim().split(/\s+/).filter(Boolean).length));
      if(soort==='goed') ok(Math.max(...zinnen)<=8,`${k}: intro hooguit 8 woorden per zin (${Math.max(...zinnen)})`);
      const r=await p.evaluate(async(soort)=>{ startInstap(); const lo=SES.k, eigen=SES.jong&&SES.jong.eigen; const nivs=[];
        for(let i=0;i<40&&scherm!=='uitslag';i++){ nivs.push(SES.k); instapAntwoord({goed:soort!=='fout',zeker:soort==='goed',gegeven:'x',juist:'x'}); await new Promise(r=>setTimeout(r,5)) }
        return {lo,eigen,nivs,n:nivs.length,niv:S.niv,klaar:scherm} },soort);
      ok(r.n===10&&r.klaar==='uitslag',`${k} ${soort}: 10 vragen, dan de uitslag (${r.n}, ${r.klaar})`);
      ok(Math.max(...r.nivs)<=r.eigen+1,`${k} ${soort}: hooguit één niveau boven de eigen groep (${r.nivs.join(',')})`);
      if(soort==='goed') ok(r.nivs[0]===r.lo&&r.nivs[3]===r.lo+1&&Math.max(...r.nivs)===r.eigen+1,`${k}: begint op het laagste niveau en gaat na 3x zeker goed omhoog (${r.nivs.join(',')})`);
      if(soort!=='goed') ok(r.nivs.every(n=>n<=r.lo),`${k} ${soort}: gaat niet omhoog (${r.nivs.join(',')})`);
      ok(r.lo<=r.eigen&&r.lo>=r.eigen-1,`${k} ${soort}: begint op of net onder de eigen groep (${r.lo}, eigen ${r.eigen})`);
      await c.close() } }
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Eén instap en de instaptoets voor groep 3-4 werken'); process.exit(fouten?1:0);
})();
