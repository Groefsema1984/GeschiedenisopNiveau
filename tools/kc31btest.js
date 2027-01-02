// Geschiedenis op Niveau © 2026 Op Niveau. Test voor het herstel na de tweede kwaliteitscontrole van 2-1-2027 (kc31b):
// goede antwoorden die fout telden, plaatjes met twee tijdvakken, "gemaakt null", regio (jaartallen, grensjaren, koppel,
// tijdlijn, geen "Wat klopt er niet?", jonge kinderen alleen vragen uit hun eigen les) en de lege afdruk.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/kc31btest.js [poort]
const {chromium}=require('playwright');
const fs=require('fs'), path=require('path');
const poort=+process.argv[2]||8765, URL=`http://127.0.0.1:${poort}/index.html?test=1`;
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|supabase|googleapis|texttospeech/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1200);
  const kijk=(antw,alt,typ)=>p.evaluate(([antw,alt,typ])=>{ S=nieuweStaat();
    let inp=document.querySelector('#antw'); if(!inp){ inp=document.createElement('input'); inp.id='antw'; document.body.appendChild(inp) } inp.value=typ;
    Q={it:{ld:'B8.tv9',vorm:'open',antw,v:{alt},vraag:'Typ het begrip.'}}; const r=nakijk(); return !!r.goed },[antw,alt,typ]);
  const BA=await p.evaluate(()=>BEGRIP_ALT);
  const goed=[['verzet','verzetsstrijders'],['verzet','de ondergrondse'],['landbouw','akkerbouw'],['arbeider','werknemer'],['arbeider','fabrieksarbeiders'],
    ['geus','watergeuzen'],['reformatie','kerkhervorming'],['verlicht absolutisme','verlicht despotisme'],['totalitarisme','totalitaire staat'],
    ['VOC','v.o.c.'],['VOC','verenigde oostindische compagnie'],['jager-verzamelaar','jagers en verzamelaars']];
  for(const [a,t] of goed) ok(await kijk(a,BA[a]||[],t),`begrip ${a}: "${t}" telt goed`);
  const fout=[['arbeider','medewerker'],['totalitarisme','dictatuur'],['verlicht absolutisme','verlicht despoot'],['verzet','bezetter'],['landbouw','veeteelt']];
  for(const [a,t] of fout) ok(!await kijk(a,BA[a]||[],t),`begrip ${a}: "${t}" telt nog steeds fout`);
  // canon: titel vóór een goede naam, andere schrijfwijzen
  const C=await p.evaluate(()=>Object.fromEntries(CANON.map(c=>[c.nr,[c.naam,c.alt]])));
  for(const [nr,t] of [[5,'keizer karel de grote'],[27,'keizer napoleon'],[13,'johan oldenbarnevelt'],[12,'willem van oranje-nassau'],[37,'wereldoorlog 2'],[35,'wereldoorlog 1'],[49,'eeg'],[20,'admiraal michiel de ruyter']])
    ok(await kijk(C[nr][0],C[nr][1],t),`canon ${nr}: "${t}" telt goed`);
  for(const [nr,t] of [[5,'karel'],[5,'keizer karel'],[28,'willem van oranje'],[12,'koning willem i'],[37,'wereldoorlog 1'],[12,'koning willem van oranje'],[12,'keizer willem van oranje'],[10,'paus erasmus'],[18,'koningin rembrandt'],[38,'admiraal anne frank']])
    ok(!await kijk(C[nr][0],C[nr][1],t),`canon ${nr}: "${t}" telt fout`);
  // geen naam van de ene persoon als goed antwoord bij een andere
  ok(await p.evaluate(()=>{ const P=CANON.filter(c=>c.soort==='persoon'); return P.every(a=>P.every(b=>a===b||![a.naam.toLowerCase()].concat(a.alt).some(x=>x===b.naam.toLowerCase()||b.alt.includes(x)))) }),'titels: geen botsing tussen personen uit de canon');
  // plaatjes: geen "gemaakt null", het tweede tijdvak telt goed en staat niet als foute keuze
  ok(await p.evaluate(()=>{ for(let n=5;n<=12;n++) for(let s=1;s<300;s++){ let it; try{ it=maakItem(`R${n}.beeldbron`,{seed:s,vorm:'tik'}) }catch(e){ continue } if(JSON.stringify(it).includes('gemaakt null')) return false } return true }),'plaatje als bron: nooit "gemaakt null"');
  ok(await p.evaluate(()=>BEELDEN.find(b=>b.id==='monnik-schrijft').geenTv===true),'monnik die een boek overschrijft: geen tijdvakvraag');
  ok(await p.evaluate(()=>['aletta-jacobs','erasmus','hugo-de-groot','columbus'].every(id=>{ const b=BEELDEN.find(x=>x.id===id); const o=beeldOokTv(b); return o.length&&o.every(k=>beeldTvAlt(b).includes(String(k))&&!beeldAnder(b,12).some(x=>x.nr===k)) })),'plaatjes van personen in twee tijdvakken: allebei goed, het andere is geen foute keuze');
  // regio: een paar regio's laden en de vensters nalopen
  const rs=['gelderland/nijmegen','drenthe/noordenveld','gelderland/ede','drenthe/drenthe-po','gelderland/nijkerk','groningen/ter-apel'];
  await p.evaluate(rs=>Promise.all(rs.filter(r=>REGIO[r]).map(r=>regioLaad(r))),rs); await p.waitForTimeout(500);
  const V=await p.evaluate(()=>{ const v=id=>{ const [r,n]=id.split('#'); const x=REGIO[r]&&REGIO[r].uitgewerkt.find(c=>c.nr===+n); return x?{j:x.j,tv:x.tv,g:x.g}:null };
    return {nijmegen:v('gelderland/nijmegen#18'),noordenveld:v('drenthe/noordenveld#18'),ede:v('gelderland/ede#15'),nijkerk:v('gelderland/nijkerk#32')} });
  ok(V.nijmegen&&V.nijmegen.j===1678,'Vrede van Nijmegen: 1678');
  ok(V.noordenveld&&V.noordenveld.j===1998&&V.noordenveld.tv===10,'gemeente Noordenveld: 1998, tijdvak 10');
  ok(V.ede&&V.ede.j===1938,'Kröller-Müller Museum: 1938');
  ok(V.nijkerk&&/geboren/.test(V.nijkerk.g),'geboortejaar: de kop zegt "wordt geboren"');
  const R=await p.evaluate(()=>{ const l=REGIO_LDS.filter(x=>x.regio); let sab=0, grensFout=0, koppelBotst=0, volgDicht=0, jongBuiten=0, n=0;
    for(const ld of l){ if(ld.sabMaak) sab++; }
    for(const ld of l.slice(0,400)){ const r=REGIO[ld.regio], c=r.uitgewerkt.find(x=>x.nr===ld.venster); if(!c) continue; n++;
      for(let s=1;s<6;s++){ const rr=RNG(s*101+c.nr);
        if(ld.koppel){ const k=ld.koppel(null,rr); const pl=k.paren.map(x=>x[1].toLowerCase().replace(/^(de|het|'t) /,'')); if(new Set(pl).size<pl.length) koppelBotst++ }
        if(ld.volgMaak){ const v=ld.volgMaak(RNG(s*7+c.nr)); if(v){ const js=r.uitgewerkt.filter(x=>v.delen.includes(x.g+'.')).map(x=>x.j).sort((a,b)=>a-b); for(let i=1;i<js.length;i++) if(js[i]-js[i-1]<25) volgDicht++ } } }
      const gt=grensTv(c); if(gt.length){ for(let s=1;s<40;s++){ const it=ld.maak(RNG(s)); if(/tijdvak hoort dit/.test(it.vraag)&&it.fout.some(f=>gt.some(k=>f===tvNaam(k)))) grensFout++ } } }
    // jong: alleen vragen waarvan het antwoord in de makkelijke les staat
    S=nieuweStaat(); S.klas='groep 5'; if(typeof leeftijdNu==='function'&&['a','b'].includes(leeftijdNu())) for(const ld of l.slice(0,300)){ const c=REGIO[ld.regio].uitgewerkt.find(x=>x.nr===ld.venster);
      for(let s=1;s<15;s++){ const it=ld.maak(RNG(s)); if(it.vraag&&!/venster|jaar|tijdvak/.test(it.vraag)&&!antwInLes(it,c.les.jong)) jongBuiten++ } }
    return {n,sab,grensFout,koppelBotst,volgDicht,jongBuiten,jongGetest:typeof leeftijdNu==='function'&&['a','b'].includes(leeftijdNu())} });
  ok(R.n>100,`regio: ${R.n} vensters nagelopen`);
  ok(R.sab===0,'regio: "Wat klopt er niet?" staat uit');
  ok(R.grensFout===0,'regio: bij een grensjaar is het andere tijdvak geen foute keuze');
  ok(R.koppelBotst===0,'regio: koppelvraag zonder dubbele plek');
  ok(R.volgDicht===0,'regio: tijdlijn zonder jaren dichter dan 25 jaar bij elkaar');
  ok(R.jongGetest&&R.jongBuiten===0,'regio groep 3-6: alleen vragen waarvan het antwoord in de eigen les staat');
  // afdrukken: de certificaatregel verbergt de pagina alleen als er een certificaat is
  const css=fs.readFileSync(path.join(__dirname,'..','src','app.css'),'utf8');
  ok(!/@media print\{body>\*:not\(#printcert\)/.test(css),'afdrukken: Ouders, Mijn regio en werkblad zijn niet leeg');
  ok(errs.length===0,'geen fouten op de pagina'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?`${fouten} fout(en)`:'kc31b: alles goed'); process.exit(fouten?1:0);
})();
