// Op Niveau © 2026. Eén instap (grote ronde 22-12): het kind kiest zijn groep één keer in de app, het vak vraagt het niet
// opnieuw. En de instaptoets van groep 3-4: kort, begint op het laagste niveau, blijft bij de eigen groep en gaat pas na
// drie keer zeker goed omhoog. Groep 3 krijgt alleen groep-3-stof; groep 4 begint bij de stof van groep 3 en mag pas na vier keer zeker goed op rij naar groep 5. Gelijk in alle motorvakken.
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
  // 3. instaptoets groep 3-4 (keuring 16, 22-12): groep 3 alleen groep-3-stof; groep 4 pas naar groep 5 na 4x zeker goed op rij
  const PATRONEN={goed:'ZZZZZZZZZZ',fout:'FFFFFFFFFF',gok:'GGGGGGGGGG',gemengd:'FFZZZZFZGZ',gokbreekt:'ZZGZZGZZGZ',foutboven:'ZZZZZZZFZZ'};
  for(const k of groepen.filter(k=>/groep [34]$/.test(k))){
    for(const [soort,patroon] of Object.entries(PATRONEN)){
      const {c,p,errs:e}=await pagina(b,`?schil=1&groep=${k.slice(-1)}&test=1`); errs.push(...e);
      if(soort==='goed'){
        const tekst=await p.locator('#app').innerText();
        ok(/We kijken wat je al kunt/.test(tekst)&&/Kies eerst een antwoord/.test(tekst)&&/Lees voor/.test(tekst),`${k}: korte intro met "Kies eerst een antwoord" en een voorleesknop`);
        const zinnen=await p.evaluate(()=>document.querySelector('.instapjong').innerText.replace(/🔊/g,'').split(/[.!?\n]+/).map(z=>z.trim().split(/\s+/).filter(Boolean).length));
        ok(Math.max(...zinnen)<=8,`${k}: intro hooguit 8 woorden per zin (${Math.max(...zinnen)})`) }
      const r=await p.evaluate(async(patroon)=>{ startInstap(); const lo=SES.k, eigen=SES.jong&&SES.jong.eigen, laagste=instapLaagste(), max=nivMax(); const nivs=[];
        for(let i=0;i<40&&scherm!=='uitslag';i++){ nivs.push(SES.k); const a=patroon[i]||'Z'; instapAntwoord({goed:a!=='F',zeker:a==='Z',gegeven:'x',juist:'x'}); await new Promise(r=>setTimeout(r,5)) }
        return {lo,eigen,laagste,max,nivs,n:nivs.length,niv:S.niv,klaar:scherm,uitslag:document.querySelector('#app').innerText} },patroon);
      const nv=r.nivs.join(','), g3=k==='groep 3', top=g3?r.eigen:Math.min(r.max,r.eigen+1);
      ok(r.n===10&&r.klaar==='uitslag',`${k} ${soort}: 10 vragen, dan de uitslag (${r.n}, ${r.klaar})`);
      ok(Math.max(...r.nivs)<=top,`${k} ${soort}: ${g3?'alleen groep-3-stof':'hooguit groep 5'} (${nv})`);
      ok(r.lo<=r.eigen&&r.lo>=r.eigen-1,`${k} ${soort}: begint op of net onder de eigen groep (${r.lo}, eigen ${r.eigen})`);
      if(soort==='goed'){
        ok(r.nivs[0]===r.lo&&r.nivs[2]===r.lo&&r.nivs[3]===Math.min(r.lo+1,top),`${k}: gaat pas na 3x zeker goed omhoog (${nv})`);
        if(!g3&&top>r.eigen) ok(r.nivs.indexOf(r.eigen+1)-r.nivs.indexOf(r.eigen)===4,`${k}: naar groep-5-stof pas na 4x zeker goed op rij op groep-4-stof (${nv})`);
        ok(g3?r.niv<=r.eigen:r.niv<=top,`${k}: plaatsing ${g3?'hooguit de eigen groep':'hooguit groep 5'} (niveau ${r.niv})`) }
      else ok(r.niv<=r.eigen||(r.niv<1&&r.eigen>=1),`${k} ${soort}: plaatsing hooguit de eigen groep (niveau ${r.niv}, eigen ${r.eigen})`);
      if(soort==='fout'||soort==='gok') ok(r.nivs.every(n=>n<=r.lo),`${k} ${soort}: gaat niet omhoog (${nv})`);
      if(soort==='fout') ok(r.nivs[r.nivs.length-1]===r.laagste,`${k} fout: valt terug naar het laagste niveau (${nv})`);
      if(soort==='gokbreekt') ok(r.nivs.every(n=>n===r.lo),`${k}: gok-goed breekt de reeks, dus niet omhoog (${nv})`);
      const uz=r.uitslag.replace(/🔊/g,'').split(/[.!?\n]+/).map(z=>z.trim().split(/\s+/).filter(Boolean).length);
      ok(Math.max(...uz)<=8,`${k} ${soort}: uitslag in korte zinnen (max ${Math.max(...uz)} woorden)`);
      await c.close() } }
  // 4. de groep uit de app wint van een oude groep in dit vak; het niveau blijft staan
  { const k=groepen.find(x=>x!=='groep 3'&&x!=='groep 4')||groepen[groepen.length-1], g=+k.slice(-1), nieuw=g>5?g-1:g+1;
    const {c,p,errs:e}=await pagina(b,`?schil=1&groep=${g}&test=1`); errs.push(...e);
    const st=await p.evaluate(nieuw=>{ S.niv=Math.max(2,nivMin()); S.max=S.niv; S.naam=S.naam||'Test'; delete S.opnTest; delete S.demo; bewaar(); const niv=S.niv; globalThis.OPN_GROEP=nieuw; start(); return {klas:S&&S.klas,niv:S&&S.niv,was:niv} },nieuw);
    ok(st.klas==='groep '+nieuw&&st.niv===st.was,`nieuwe groep in de app (${g} → ${nieuw}): vak neemt die over, niveau blijft (${st.klas}, ${st.niv})`);
    // gekoppeld account (ouder, school, pilot of server): de groep van de server blijft
    for(const soort of ['gezin','school','pilot','srv']){
      const r=await p.evaluate(([soort,g,nieuw])=>{ laad(); S.klas='groep '+g; S.naam=S.naam||'Test'; S[soort]=soort==='srv'?'https://voorbeeld.test/':{id:'x'}; bewaar(false); globalThis.OPN_GROEP=nieuw;
        try{ start() }catch(e){} laad(); const k=S&&S.klas; if(S){ delete S[soort]; bewaar(false) } return k },[soort,g,nieuw]);
      ok(r==='groep '+g,`gekoppeld account (${soort}): de groep van de server blijft (${r})`) }
    await c.close() }
  // 5. nooit drie meerkeuzevragen achter elkaar in de instaptoets van groep 3-4 (norm A6)
  for(const k of groepen.filter(k=>/groep [34]$/.test(k))){
    const {c,p,errs:e}=await pagina(b,`?schil=1&groep=${k.slice(-1)}&test=1`); errs.push(...e);
    const r=await p.evaluate(async()=>{ let slechtst='', max=0;
      for(let run=0;run<10;run++){ startInstap(); const v=[];
        for(let i=0;i<20&&scherm!=='uitslag';i++){ v.push(Q.it.vorm); instapAntwoord({goed:i%3!==2,zeker:true,gegeven:'x',juist:'x'}); await new Promise(r=>setTimeout(r,2)) }
        let rij=0; for(const x of v){ rij=x==='mc'?rij+1:0; if(rij>max){ max=rij; slechtst=v.join(',') } } }
      return {max,slechtst} });
    ok(r.max<=2,`${k}: nooit meer dan 2 meerkeuzevragen achter elkaar in 10 instaptoetsen (max ${r.max}${r.max>2?': '+r.slechtst:''})`);
    await c.close() }
  // 6. groep waarvoor het vak nog niets heeft (TE_JONG): meteen een korte uitleg, geen keuzelijst
  if(await (async()=>{ const {c,p}=await pagina(b,''); const t=await p.evaluate(()=>typeof TE_JONG!=='undefined'&&TE_JONG.length>0); await c.close(); return t })()){
    for(const g of [3,4]){ const {c,p,errs:e}=await pagina(b,`?schil=1&groep=${g}&test=1`); errs.push(...e);
      const r=await p.evaluate(()=>({select:!!document.querySelector('#kKlas'),tekst:(document.querySelector('.instapjong')||{}).innerText||''}));
      const zin=r.tekst.replace(/🔊/g,'').split(/[.!?\n]+/).map(z=>z.trim().split(/\s+/).filter(Boolean).length);
      ok(!r.select&&/begint in groep 5/.test(r.tekst)&&Math.max(...zin)<=8,`groep ${g} uit de app: korte uitleg dat het vak in groep 5 begint, geen keuzelijst (max ${Math.max(...zin)} woorden)`);
      await c.close() } }
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Eén instap en de instaptoets voor groep 3-4 werken'); process.exit(fouten?1:0);
})();
