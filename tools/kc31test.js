// Geschiedenis op Niveau © 2026 Op Niveau. Test voor het herstel na de kwaliteitscontrole van 1-1-2027 (kc31):
// goede antwoorden die eerst fout telden, koppelvragen zonder losse uitleg, totaaloverzicht niet boven 100%,
// geen drie meerkeuzevragen op rij in de oefentoets, geen open nakijkvraag in Mijn regio, kenmerkzinnen in twee tijdvakken.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/kc31test.js [poort]
const {chromium}=require('playwright');
const poort=+process.argv[2]||8765, URL=`http://127.0.0.1:${poort}/index.html?test=1`;
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|supabase|googleapis|texttospeech/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1200);
  // nakijken van een getypt antwoord, precies zoals de app het doet (nakijk in vraag.js)
  const kijk=(ld,antw,alt,typ)=>p.evaluate(([ld,antw,alt,typ])=>{ S=nieuweStaat();
    let inp=document.querySelector('#antw'); if(!inp){ inp=document.createElement('input'); inp.id='antw'; document.body.appendChild(inp) } inp.value=typ;
    Q={it:{ld,vorm:'open',antw,v:{alt},vraag:'Typ de naam of het nummer van het tijdvak.'}}; const r=nakijk(); return !!r.goed },[ld,antw,alt,typ]);
  const tv8=await p.evaluate(()=>[tvToon(8),tvAlt(8)]);
  for(const x of ['tijdvak 8: burgers en stoommachunes','8 Burgers en stoommachies','in tijdvak 8: Burgers en stoommachines','tijdvak 8 burgers en stoommachines'])
    ok(await kijk('P8.tv8',tv8[0],tv8[1],x),`goed: "${x}"`);
  for(const x of ['tijdvak 7: burgers en stoommachines','tijdvak 8: regenten en vorsten','9','niet 8'])
    ok(!await kijk('P8.tv8',tv8[0],tv8[1],x),`blijft fout: "${x}"`);
  ok(await kijk('T9.jaren','1601',[],'Het antwoord is 1601'),'goed: "Het antwoord is 1601"');
  ok(await kijk('T9.jaren','1401',[],'in 1401')&&await kijk('T9.jaren','1401',[],'het jaar 1401'),'goed: "in 1401" en "het jaar 1401"');
  ok(await kijk('T9.jaren','in de steden',[],'in de steden')&&await p.evaluate(()=>zonderInleiding('in de steden',['in de steden'])===null),'een goed antwoord dat zelf met "in" begint, blijft goed (geen "in" weghalen)');
  // voor- en nameting: geen drie meerkeuzevragen op rij, en precies dezelfde leerdoelen (alleen de volgorde wisselt)
  ok(await p.evaluate(()=>{ for(let i=0;i<40;i++){ const its=shuffle(Array.from({length:20},(x,k)=>({vorm:k<13?'mc':'open',ld:'L'+k}))), o=metingVolgorde(its.slice());
      let n=0,m=0; for(const x of o){ n=x.vorm==='mc'?n+1:0; m=Math.max(m,n) } if(m>2||o.map(x=>x.ld).sort().join()!==its.map(x=>x.ld).sort().join()) return false } return true }),'meting: hooguit 2 meerkeuzevragen op rij, zelfde leerdoelen');
  // echte voormeting per niveau (leerdoelen zoals startMeting ze kiest): de grens van 2 mc op rij wordt overal gehaald
  const perNiv=await p.evaluate(()=>{ const uit={}, openJong=new Set(); for(const niv of [...new Set(LDS.map(x=>x.niv))].sort((a,b)=>a-b)){ let maxMc=0, maxRij=0, gelijk=true;
      for(let r=0;r<15;r++){ const lds=[]; DOMEINEN.forEach(d=>{ const l=shuffle(LDS.filter(x=>x.niv===niv&&x.dom===d.id&&!x.oefen&&(x.antw||x.opties))); for(let i=0;i<METING.n/4&&l.length;i++) lds.push(l[i%l.length].id) });
        if(!lds.length) continue; const its=metingItems(lds), o=metingVolgorde(shuffle(its.slice())), na=metingItems(lds,its.map(x=>x.vorm)); if(na.some((x,k)=>x.vorm!==its[k].vorm||x.ld!==its[k].ld)) gelijk=false; if(niv<=2) its.forEach(x=>{ if(x.vorm==='open') openJong.add(x.ld) }); const mc=its.filter(x=>x.vorm==='mc').length; maxMc=Math.max(maxMc,mc);
        let n=0; for(const x of o){ n=x.vorm==='mc'?n+1:0; maxRij=Math.max(maxRij,n) } if(o.map(x=>x.ld).sort().join()!==lds.slice().sort().join()) gelijk=false; uit[niv]={n:its.length,maxMc,maxRij,gelijk} } }
    uit.openJong=[...openJong].filter(k=>!nietMcVormen(LD[k]).some(v=>METING_TIK.includes(v))); return uit });
  const openJong=perNiv.openJong; delete perNiv.openJong; console.log('  niveau 1-2, leerdoelen met alleen mc en open:',openJong.join(', ')||'geen');
  console.log('  meting per niveau (n, max mc, langste mc-rij):',Object.entries(perNiv).map(([k,v])=>`${k}: ${v.n}/${v.maxMc}/${v.maxRij}`).join(', '));
  ok(Object.values(perNiv).length>=10&&Object.values(perNiv).every(v=>v.maxRij<=2&&v.gelijk),'echte voor- en nameting op elk niveau: hooguit 2 mc op rij, zelfde leerdoelen, nameting dezelfde vorm per leerdoel');
  // canon en begrippen: antwoorden die eerst fout telden
  const alt=await p.evaluate(()=>{ const c=n=>CANON.find(x=>x.nr===n); return {46:naamAlt(c(46)),29:naamAlt(c(29)),40:naamAlt(c(40)),47:naamAlt(c(47)),23:naamAlt(c(23)),32:naamAlt(c(32)),naam:{46:c(46).naam,29:c(29).naam,40:c(40).naam,47:c(47).naam,23:c(23).naam,32:c(32).naam}} });
  for(const [n,x] of [[46,'steenkool'],[46,'kolen'],[29,'de eerste trein'],[29,'stoomtrein'],[40,'de watersnoodramp van 1953'],[40,'stormvloed'],[47,'Nederlandse Antillen'],[23,'slavenhandel'],[32,'kinderwet']])
    ok(await kijk('P8.tv8',alt.naam[n],alt[n],x),`canon ${n}: "${x}" telt goed`);
  ok(await p.evaluate(()=>BEGRIP_ALT.stadstaat.includes('polis')),'begrip stadstaat: "polis" telt goed');
  ok(await p.evaluate(()=>KAARTVRAGEN.find(k=>k.id==='limes').alt.includes('langs de Rijn')),'limes: "langs de Rijn" telt goed');
  // eeuwvraag: 1400 krijgt uitleg over jaar 0, geen spellingtip
  ok(await p.evaluate(()=>{ for(let s=1;s<200;s++){ const it=maakItem('T9.jaren',{seed:s,vorm:'open'}); if(it.vorm==='open'){ const f=LD['T9.jaren'].fouten(it.v); return f.some(x=>x[2]==='eeuw-begin'&&+x[0]===+it.antw-1) } } return false }),'eeuwvraag: een jaar te vroeg krijgt uitleg over het jaar 0');
  // kenmerkzinnen die ook in een ander tijdvak kloppen, zijn daar nooit een foute keuze
  ok(await p.evaluate(()=>{ S=nieuweStaat(); let getest=0; for(const n of [5,6,7,8,10,11,12]) for(let s=1;s<400;s++){ let it; try{ it=maakItem(`P${n}.tv${Math.min(10,n<=8?FOCUS[n][0]:8)}`,{seed:s*31+7,vorm:'twee'}) }catch(e){ continue }
      if(it.vorm!=='twee') continue; const k=+it.ld.split('tv')[1]; for(const d of it.twee.delen) for(const o of d.opties) if(!o.goed){ const z=o.t.replace(/<[^>]+>/g,'').replace(/\.$/,''); if(KENMERK_OOK[z]) getest++; if((KENMERK_OOK[z]||[]).includes(k)) return false } } return getest>20 }),'kenmerkzin die ook bij dit tijdvak klopt, is geen foute keuze');
  // totaaloverzicht: gemiddelde van de zes onderdelen, nooit boven 100%
  ok(await p.evaluate(()=>{ S=nieuweStaat(); for(const l of Object.values(LD).filter(x=>x.niv===5)) ldS(l.id).b=100; return nivB(5)<=100 }),'totaaloverzicht is hooguit 100% (deelt door het aantal onderdelen)');
  // koppelvraag: geen algemene uitleg die niet bij de paren past
  ok(await p.evaluate(()=>{ const s=String(toonFeedback); return !/goedUitleg&&it\.vorm!=='sab'\?/.test(s) }),'koppelvraag krijgt geen losse algemene uitleg');
  // Mijn regio: geen open nakijkvraag
  const regio=require('fs').readFileSync(require('path').join(__dirname,'..','src','inhoud','g7-regio-leerdoelen.js'),'utf8');
  ok(/'tijdvak','extra','extra','extra','extra'\]/.test(regio)&&!/'tijdvak','open'/.test(regio),'Mijn regio: waarom-, menings- en inleefvragen worden niet als open vraag nagekeken');
  // oefentoetsen: nooit drie meerkeuzevragen op rij
  const rij=await p.evaluate(()=>{ let max=0; for(const e of EXAMENS) for(let i=0;i<8;i++){ S=nieuweStaat(); try{ startOefentoets(e.id) }catch(x){ continue } let n=0; for(const it of SES.items){ n=it.vorm==='mc'?n+1:0; max=Math.max(max,n) } stopVoorlezen&&0; SES=null } return max });
  ok(rij<=2,`oefentoets: hooguit 2 meerkeuzevragen op rij (gemeten ${rij})`);
  ok(!errs.length,'geen fouten op de pagina'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Herstel kwaliteitscontrole 1-1 werkt'); process.exit(fouten?1:0);
})();
