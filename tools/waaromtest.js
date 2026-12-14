// Geschiedenis op Niveau © 2026 Op Niveau. Waarom-uitleg: elke foute keuze bij meerkeuze zegt waarom die niet klopt.
// Meet per leerdoel (zonder regio) hoeveel foute opties een eigen uitleg hebben. Norm: minstens 95% van alle foute opties
// en geen enkel leerdoel onder 80%. Ook de combinatievraag (twee vragen bij één bron) telt mee. Start eerst een webserver in de map van de repo (python3 -m http.server 8765).
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{ let fo=0,met=0; const laag=[];
    for(const ld of LDS){ if(ld.regio) continue; let a=0,m=0;
      for(let s=0;s<25;s++){ let it; try{ it=maakItem(ld.id,{seed:s*13+5,trede:3,vorm:'mc'}) }catch(e){ continue }
        if(!it||!it.opties) continue; for(const o of it.opties) if(!o.goed){ a++; if(String(o.fb||'').trim()) m++ } }
      for(let s=0;s<15;s++){ let it; try{ it=maakItem(ld.id,{seed:s*17+3,trede:3,vorm:'twee'}) }catch(e){ continue }
        if(!it||it.vorm!=='twee'||!it.twee) continue; for(const d of it.twee.delen) for(const o of d.opties) if(!o.goed){ a++; if(String(o.fb||'').trim()) m++ } }
      fo+=a; met+=m; if(a&&m/a<.8) laag.push(ld.id+' '+Math.round(100*m/a)+'%') }
    return {fo,met,laag} });
  await b.close();
  const pct=Math.round(1000*r.met/r.fo)/10; let fout=0;
  console.log(`waarom-uitleg: ${r.met} van ${r.fo} foute opties (${pct}%)`);
  if(pct<95){ fout++; console.log('✗ minder dan 95% van de foute opties heeft een waarom-uitleg') }
  if(r.laag.length){ fout++; console.log('✗ leerdoelen onder 80%: '+r.laag.join(', ')) }
  if(errs.length){ fout++; console.log('✗ JavaScript-fouten: '+errs.join(' | ')) }
  if(fout) process.exit(1); console.log('✓ elke foute keuze zegt waarom');
})();
