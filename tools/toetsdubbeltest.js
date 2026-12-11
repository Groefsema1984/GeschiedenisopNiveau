// Geschiedenis op Niveau © 2026 Op Niveau. Vaste regel: nooit twee keer dezelfde vraag in één toets of meting.
// Maakt voor elk niveau 40 niveautoetsen en 20 oefentoetsen per examen en telt dubbele vragen.
// Gebruik: python3 -m http.server 8765 &  node tools/toetsdubbeltest.js
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{ window.TON_ENDPOINT=''; localStorage.setItem('gesniveau-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 7',niv:6,max:6,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await p.route(/unsplash|script\.google/,r=>r.abort());
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{ const uit={toetsen:0,dubbel:[]}; const tel=(items,naam)=>{ uit.toetsen++; const z=new Set();
      items.forEach(it=>{ const k=itemSleutel(it); if(z.has(k)) uit.dubbel.push(naam+': '+k.slice(0,80)); z.add(k) }) };
    const oudVolg=window.volgendeItem; window.volgendeItem=()=>{};
    const max=Math.max(...LDS.map(l=>l.niv)), min=Math.min(...LDS.map(l=>l.niv));
    for(let n=min;n<=max;n++) for(let i=0;i<40;i++){ startToets(n); tel(SES.items,'niveautoets '+n) }
    if(typeof EXAMENS!=='undefined') EXAMENS.forEach(e=>{ for(let i=0;i<20;i++) tel(maakToetsVolgensWijzer(e,'toets'),'oefentoets '+e.id) });
    window.volgendeItem=oudVolg; return uit });
  console.log((r.dubbel.length?'✗':'✓')+' '+r.toetsen+' toetsen gemaakt, '+r.dubbel.length+' keer een dubbele vraag');
  const per={}; r.dubbel.forEach(x=>{const k=x.split(':')[0]; per[k]=(per[k]||0)+1}); if(r.dubbel.length) console.log('   per toets: '+JSON.stringify(per)); r.dubbel.slice(0,5).forEach(x=>console.log('   '+x));
  if(errs.length) console.log('✗ paginafouten: '+errs.slice(0,3).join(' | '));
  await b.close(); process.exit(r.dubbel.length||errs.length?1:0) })();
