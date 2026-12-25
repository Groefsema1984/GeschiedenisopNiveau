// Op Niveau © 2026. Controle opdracht tegenover vorm (keuring 16, 25-12): de opdracht moet passen bij wat het kind
// echt kan doen. "Schrijf", "Typ" of "Vul in" boven keuzeknoppen klopt niet, en "Kies" boven een invulvak zonder
// keuzelijst ook niet. De vraagtekst is bij alle vormen van een leerdoel dezelfde, dus een leerdoel met zowel een
// open vorm als keuzes heeft een neutrale opdracht nodig, bijvoorbeeld een vraag ("Hoe schrijf je 3/5 als kommagetal?").
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan:
//   node tools/opdrachtvormcheck.js --max N
// N is de lat: het aantal bekende gevallen dat nog door de vakthread wordt herschreven. Meer gevallen = rood.
// Zijn er minder, verlaag de lat dan in de controle, zodat hij niet meer omhoog kan.
// Andere poort: POORT=8799 node tools/opdrachtvormcheck.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html';
const i=process.argv.indexOf('--max'); const MAX=i>0?+process.argv[i+1]:0;
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{
    const KEUZE=['mc','tik','v3','sab','koppel','volgorde'], TYPEN=['open','faded2'];
    const zinnen=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').split(/(?<=[.?!:])\s+|\n+/).map(z=>z.trim()).filter(Boolean);
    const lds=(typeof LDS!=='undefined'?LDS:Object.values(LD)).map(l=>l.id||l.k).filter(id=>LD[id]&&typeof LD[id].gen==='function');
    const fout=new Map(); let bekeken=0;
    for(const id of lds){
      let vs=[]; try{ vs=vormen(LD[id]) }catch(e){ continue }
      for(const vorm of vs){ if(!KEUZE.includes(vorm)&&!TYPEN.includes(vorm)) continue;
        for(let s=1;s<=4;s++){ let it, html=''; try{ it=maakItem(id,{seed:s*7919+29,trede:3,vorm,bron:'oefen'}); html=itemHtml(it) }catch(e){ continue }
          if(!it||it.vorm!==vorm) continue; bekeken++;
          const zz=zinnen(it.vraag), keuzelijst=/<select\b/.test(html);
          let probleem='';
          if(KEUZE.includes(vorm)&&zz.some(z=>/^(?:Schrijf|Typ|Vul\s+in)\b/i.test(z))) probleem='schrijf/typ bij keuzes';
          else if(TYPEN.includes(vorm)&&!keuzelijst&&zz.some(z=>/^Kies\b/i.test(z))) probleem='kies bij een invulvak';
          if(probleem&&!fout.has(id)) fout.set(id,{id,vorm,probleem,zin:zz.find(z=>probleem.startsWith('kies')?/^Kies\b/i.test(z):/^(?:Schrijf|Typ|Vul\s+in)\b/i.test(z))});
        }
      }
    }
    return {bekeken,fout:[...fout.values()]} });
  console.log('  vragen bekeken: '+r.bekeken+', leerdoelen met een opdracht die niet bij de vorm past: '+r.fout.length+' (lat '+MAX+')');
  r.fout.forEach(f=>console.log('  · '+f.id+' ['+f.vorm+'] '+f.probleem+': '+String(f.zin).slice(0,90)));
  if(errs.length) console.log('✗ paginafouten: '+errs.slice(0,3).join(' | '));
  if(!r.bekeken){ console.log('✗ geen vragen gevonden (draait de server in de map van de repo?)'); process.exit(1) }
  if(r.fout.length>MAX){ console.log('✗ meer opdrachten die niet bij de vorm passen dan de lat ('+r.fout.length+' > '+MAX+')'); process.exit(1) }
  if(r.fout.length<MAX) console.log('  Minder dan de lat: verlaag --max in de controle naar '+r.fout.length+'.');
  console.log('✓ opdracht past bij de vorm (lat '+MAX+')');
  await b.close(); process.exit(errs.length?1:0);
})();
