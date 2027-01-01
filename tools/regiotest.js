// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest van Mijn regio en Op stap (regiocanons van canonvannederland.nl):
// regio kiezen, les per venster, oefenen met alle vraagvormen, werkblad, de regio per klas bij de docent, en Op stap voor
// ouders zonder account (stad en leeftijd kiezen, vragen, afvinken, werkblad met antwoorden). Controleert ook dat er bij
// Op stap niets naar een server gaat en dat de regioleerdoelen niet meetellen voor de domeinen.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/regiotest.js
// Met FOTO=map maakt de test schermafbeeldingen.
const {chromium}=require('playwright'); const fs=require('fs');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const leerling={id:'T1',code:'X',naam:'Test',klas:'groep 7',niv:6,max:6,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()};
(async()=>{
  const b=await chromium.launch(); const foto=async(p,n)=>{ if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/regio-'+n+'.png',fullPage:true}) };
  // ---------- 1. Op stap: ouders, zonder account ----------
  { const c=await b.newContext({viewport:{width:430,height:900}}); await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
    let verzoeken=0; await c.route(/script\.google|supabase/,r=>{ verzoeken++; r.abort() }); await c.route(/unsplash/,r=>r.abort());
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto(URL+'#opstap'); await p.waitForTimeout(600);
    ok(await p.locator('h1',{hasText:'Beleef de geschiedenis'}).isVisible(),'op stap: opent zonder account via #opstap');
    await p.click('button:has-text("Alkmaar")'); await p.waitForTimeout(150);
    ok(await p.locator('.tlvenster').count()===40,'op stap: Alkmaar toont 40 plekken');
    await p.click('.lkeuze button:has-text("6–8 jaar")'); await p.waitForTimeout(150);
    await p.click('.tlvenster:has-text("De Waag en het Waagplein") button'); await p.waitForTimeout(150);
    const jong=await p.locator('.regioles').innerText();
    ok(/koeien/.test(jong)&&!/1679/.test(jong),'op stap: 6–8 jaar krijgt de korte les');
    ok(await p.locator('.osvraag').count()===2,'op stap: 6–8 jaar krijgt 2 vragen');
    await p.click('.lkeuze button:has-text("12–15 jaar")'); await p.waitForTimeout(150);
    ok(/1679/.test(await p.locator('.regioles').innerText()),'op stap: 12–15 jaar krijgt de uitgebreide les');
    ok(await p.locator('.osvraag').count()===3&&await p.locator('.osopen').count()===1,'op stap: 12–15 jaar krijgt 3 vragen en een bespreekvraag');
    ok(await p.locator('.ostijd').count()===1,'op stap: er is een tijdvraag (wat gebeurde eerder?)');
    const soorten=await p.locator('.kaart:has(.osvraag) > div').evaluateAll(d=>d.map(x=>x.classList.contains('ostijd')||x.classList.contains('osopen')?'x':'mc').join(''));
    ok(!/mcmcmc/.test(soorten),'op stap: nooit meer dan twee meerkeuzevragen op rij ('+soorten+')');
    await p.locator('.ostijd .optie[data-goed="1"]').click();
    ok(/:/.test(await p.locator('.ostijd .osuitleg').innerText()),'op stap: tijdvraag legt uit met de jaartallen');
    await p.locator('.osvraag').first().locator('.optie[data-goed="1"]').click();
    ok(await p.locator('.osvraag').first().locator('.osuitleg').isVisible(),'op stap: na een antwoord volgt uitleg');
    await p.locator('.vinklijst input').first().check();
    const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('gesniveau-opstap')));
    ok(st.regio==='noord-holland/alkmaar'&&st.lt==='d'&&st.vink['noord-holland/alkmaar.20'].includes(0),'op stap: stad, leeftijd en vinkjes blijven op dit apparaat');
    ok(!/naam|mail|tel/i.test(Object.keys(st).join(',')),'op stap: geen naam of andere persoonsgegevens bewaard');
    await foto(p,'opstap-venster');
    await p.click('button:has-text("Werkblad printen")'); await p.waitForTimeout(150);
    ok(await p.locator('.wbantw').isVisible(),'op stap: werkblad voor de ouder heeft de antwoorden');
    ok(await p.locator('.wbvolgorde li').count()===3&&await p.locator('.wbkeuze:not(.wbvolgorde)').count()===2,'op stap: werkblad 12–15 jaar: 2 meerkeuze, dan volgorde, dan open vraag');
    ok(await p.locator('.bronregel a[href*="canonvannederland.nl/nl/noord-holland/alkmaar/venster-20"]').count()===1,'op stap: werkblad linkt naar het venster als bron');
    await foto(p,'opstap-werkblad');
    ok(verzoeken===0,'op stap: er gaat niets naar een server');
    ok(!errs.length,'op stap: geen JavaScript-fouten '+errs.join(' | '));
    await c.close() }
  // ---------- 2. leerling: Mijn regio ----------
  { const c=await b.newContext({viewport:{width:1100,height:900}});
    await c.addInitScript(l=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',JSON.stringify(l)) },leerling);
    await c.route(/unsplash/,r=>r.abort());
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto(URL); await p.waitForTimeout(700);
    ok(await p.locator('.regiokaart').isVisible(),'leerling: kaart Mijn regio op het dashboard');
    await p.click('#menu button:has-text("Mijn regio")'); await p.waitForTimeout(150);
    await p.selectOption('#rgProv','Noord-Holland'); await p.waitForTimeout(100);
    ok(await p.locator('#rgCanon option').count()===25,'leerling: Noord-Holland heeft 25 regiocanons');
    await p.selectOption('#rgCanon','noord-holland/alkmaar'); await p.click('button:has-text("Kiezen")'); await p.waitForTimeout(150);
    ok(await p.locator('.tlvenster').count()===40,'leerling: alle 40 vensters met les');
    ok(await p.locator('.regiolijst a').count()===0,'leerling: geen losse links meer: alle vensters uitgewerkt');
    await foto(p,'leerling-regio');
    await p.click('.tlvenster:has-text("Van Alkmaar de victorie") button'); await p.waitForTimeout(150);
    ok(/21 augustus 1573/.test(await p.locator('.regioles').innerText()),'leerling: groep 7 krijgt de uitgebreide les');
    await foto(p,'leerling-venster');
    // alle vraagvormen van een regioleerdoel in beeld
    const vormen=await p.evaluate(()=>[...new Set(vormen(LD['G.alkmaar.12']))]);
    for(const vorm of vormen){
      const gelukt=await p.evaluate(vorm=>{ startOefen({modus:'ld',ld:'G.alkmaar.12'}); for(let s=1;s<300;s++){ const it=maakItem('G.alkmaar.12',{vorm,seed:s*7919+5,trede:3}); if(it.vorm===vorm){ toonItem(it); return true } } return false },vorm);
      await p.waitForTimeout(80); ok(gelukt&&await p.evaluate(()=>scherm==='quiz'&&!!document.querySelector('#qbody')),'leerling: vraagvorm '+vorm+' in beeld');
    }
    await p.evaluate(()=>{ go('regio'); startOefen({modus:'regio',regio:'noord-holland/alkmaar'}) }); await p.waitForTimeout(150);
    ok(await p.evaluate(()=>/^G\.alkmaar\./.test(Q.it.ld)),'leerling: Oefen mijn regio geeft regiovragen');
    ok(/Mijn regio/i.test(await p.locator('.qkop .eyebrow').innerText()),'leerling: vraag staat onder Mijn regio');
    await foto(p,'leerling-vraag');
    // regio's apart laden (src/build.py): in de bundel zit alleen de gekozen regio; de rest komt pas als hij nodig is
    ok(await p.evaluate(()=>{ const g=REGIOS.filter(r=>r.uitgewerkt.length).map(r=>r.id); return g.length>=1&&g.length<10&&g.includes('noord-holland/alkmaar') }),'regio apart: alleen de gekozen regio is geladen');
    ok(await p.evaluate(()=>REGIOS.filter(r=>regioN(r)).length>=100),'regio apart: de lijst kent alle regio\'s met lessen (REGIO_LAAD)');
    ok(fs.statSync(require('path').join(__dirname,'..',fs.readdirSync(require('path').join(__dirname,'..')).find(f=>/^app\.[0-9a-f]{10}\.js$/.test(f)))).size<2500000,'regio apart: app-bundel kleiner dan 2,5 MB');
    ok(await p.evaluate(()=>REGIO['drenthe/borger-odoorn-groep-5-6'].uitgewerkt.length===0&&REGIO['drenthe/borger-odoorn-groep-5-6'].kort==='Borger-Odoorn'),'regio apart: korte naam staat er al voordat het regiobestand geladen is');
    // eigen regio laadt niet: geen eindeloze lus van scriptverzoeken
    { let n=0; const tel=r=>{ if(/\/regio\/bestaat-ook-niet/.test(r.url())) n++ }; p.on('request',tel);
      await p.evaluate(()=>{ REGIO_LAAD['drenthe/borger-odoorn-groep-7-8'][0]='regio/bestaat-ook-niet.0000000000.js'; zetRegioEigen('drenthe/borger-odoorn-groep-7-8'); go('home') });
      await p.waitForTimeout(2000); p.off('request',tel);
      ok(n>=1&&n<=2,'regio apart: eigen regio laadt niet, dan geen lus ('+n+' verzoeken)');
      await p.evaluate(()=>{ REGIO_LAAD['drenthe/borger-odoorn-groep-7-8'][0]=REGIO_LAAD['drenthe/borger-odoorn-groep-5-6'][0]; Object.keys(REGIO_MISLUKT).forEach(b=>delete REGIO_MISLUKT[b]); S.regio='noord-holland/alkmaar' }) }
    // laden mislukt (offline): melding met "Probeer opnieuw" in plaats van eeuwig "Even laden…"
    await p.evaluate(()=>{ REGIO_LAAD['drenthe/borger-odoorn-groep-5-6'][0]='regio/bestaat-niet.0000000000.js'; go('regio',{id:'drenthe/borger-odoorn-groep-5-6'}); go('regioVenster',{regio:'drenthe/borger-odoorn-groep-5-6',nr:1}) });
    await p.waitForTimeout(600);
    ok(await p.locator('button:has-text("Probeer opnieuw")').count()===1,'regio apart: mislukt laden geeft een knop Probeer opnieuw');
    await p.evaluate(()=>{ const z=REGIO_LAAD['drenthe/borger-odoorn-groep-7-8'][0]; REGIO_LAAD['drenthe/borger-odoorn-groep-5-6'][0]=z });
    await p.click('button:has-text("Probeer opnieuw")'); await p.waitForTimeout(600);
    ok(await p.locator('button:has-text("Probeer opnieuw")').count()===0&&(n=>n>0)(await p.evaluate(()=>REGIO['drenthe/borger-odoorn-groep-5-6'].uitgewerkt.length)),'regio apart: na Probeer opnieuw is de regio er wel');
    await p.evaluate(async()=>{ for(const id of Object.keys(REGIO_LAAD)) await regioLaad(id) });
    ok(await p.evaluate(()=>Object.keys(REGIO_LAAD).every(id=>REGIO[id].uitgewerkt.length===REGIO_LAAD[id][1])),'regio apart: na laden klopt het aantal vensters per regio');
    ok(await p.evaluate(()=>LDS.every(l=>!l.regio)&&REGIO_LDS.length===REGIOS.reduce((n,r)=>n+r.uitgewerkt.length,0)),'leerling: regioleerdoelen tellen niet mee voor domeinen en toetsen');
    // elke uitgewerkte canon: alle vensters uitgewerkt, unieke plekken, elk venster een bronlink
    for(const id of await p.evaluate(()=>REGIOS.filter(r=>r.uitgewerkt.length).map(r=>r.id))){
      const f=await p.evaluate(id=>{ const r=REGIO[id], u=r.uitgewerkt, fout=[];
        if(u.length!==r.vensters.length) fout.push(u.length+' van '+r.vensters.length+' uitgewerkt');
        if(new Set(u.map(c=>c.plek.naam)).size!==u.length) fout.push('plekken niet uniek');
        r.vensters.forEach(v=>{ if(!u.find(c=>c.nr===v.nr)) fout.push('venster '+v.nr+' mist'); if(!/^https:\/\/(www\.(canonvannederland\.nl\/nl|zeeuwseankers\.nl|canonvanoirschot\.nl|zijpermuseum\.nl|verhaaltussenmaasenwaal\.nl|mijngelderland\.nl)|canoncuracao\.cw|canonvanmoerdijk\.nl|huisvanhilde\.nl)\//.test(regioUrl(r,v.nr))) fout.push('link '+v.nr) });
        u.forEach(c=>{ if(c.vragen.length<4||!c.open||c.hints.length!==3||!c.les.jong||!c.les.oud||!c.doe.length||!c.klas) fout.push('velden '+c.nr); if(!LD[regioLdId(r,c.nr)]) fout.push('leerdoel '+c.nr) });
        return fout },id);
      ok(!f.length,'canon '+id+': compleet uitgewerkt '+f.join(', '));
    }
    ok(await p.evaluate(()=>regioUrl(REGIO['zuid-holland/rotterdam'],1).endsWith('/nl/page/295240/benen-pijlpunten')&&regioUrl(REGIO['noord-holland/alkmaar'],20).endsWith('/alkmaar/venster-20')),'bronlinks: eigen adres per venster (Rotterdam) en venster-nummer (Alkmaar)');
    ok(await p.evaluate(()=>regioSite(REGIO['zeeland/zeeland'],1)==='zeeuwseankers.nl'&&regioSite(REGIO['noord-holland/alkmaar'],20)==='canonvannederland.nl'&&regioSite(REGIO['caribisch-gebied/curacao'],1)==='canoncuracao.cw'),'bronlinks: Zeeuwse vensters noemen zeeuwseankers.nl, Curaçao canoncuracao.cw als bron');
    ok(await p.evaluate(()=>{ for(let s=1;s<200;s++){ const it=maakItem('G.rotterdam.1',{seed:s*7919+3,trede:3}); if(/-\d{3,}/.test(JSON.stringify(it))) return false } return true }),'prehistorie: jaren voor Christus nooit als min-getal in een vraag');
    await p.evaluate(()=>go('tijdvak',{tv:5})); await p.waitForTimeout(100);
    ok(await p.locator('h2:has-text("In Alkmaar")').isVisible(),'leerling: tijdvak 5 toont de vensters uit Alkmaar');
    await p.evaluate(()=>go('werkblad',{regio:'noord-holland/alkmaar',nr:3,lt:'c'})); await p.waitForTimeout(100);
    ok(await p.locator('.wbantw').count()===0,'leerling: werkblad zonder antwoorden');
    // de school kiest: de leerling kan dan niet zelf wisselen
    await p.evaluate(()=>{ S.klasinst={regio:'zuid-holland/delft'}; go('regio') }); await p.waitForTimeout(100);
    ok(/Canon van Delft/.test(await p.locator('h1').innerText())&&/school heeft deze regio gekozen/.test(await p.locator('#app').innerText()),'leerling: regio van de school gaat voor; nog geen lessen, wel bronlink');
    ok(!errs.length,'leerling: geen JavaScript-fouten '+errs.join(' | '));
    await c.close() }
  // ---------- 3. docent: regio per klas, werkblad en lesbrief ----------
  { const c=await b.newContext({viewport:{width:1100,height:900}}); await c.addInitScript(()=>{ window.TON_ENDPOINT='' }); await c.route(/unsplash/,r=>r.abort());
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto(URL); await p.waitForTimeout(600);
    await p.evaluate(()=>{ docentDemo(); DOC.klas=DOC.data.klassen.find(k=>/groep 6/.test(k))||DOC.data.klassen[0]; go('regioDocent') }); await p.waitForTimeout(150);
    await p.selectOption('#rgProv','Noord-Holland'); await p.waitForTimeout(80); await p.selectOption('#rgCanon','noord-holland/alkmaar'); await p.click('button:has-text("Kiezen")'); await p.waitForTimeout(150);
    // de regio-inhoud laadt los (PR 174): wacht tot de knoppen er zijn in plaats van een vaste tijd (in CI soms te kort)
    await p.waitForFunction(()=>document.querySelectorAll('button').length&&[...document.querySelectorAll('button')].filter(x=>/Lesbrief en uitje/.test(x.textContent)).length>=40,null,{timeout:8000}).catch(()=>{});
    ok(await p.locator('button:has-text("Lesbrief en uitje")').count()===40,'docent: per venster een werkblad en een lesbrief');
    await foto(p,'docent-regio');
    await p.locator('button:has-text("Lesbrief en uitje")').first().click(); await p.waitForTimeout(150);
    ok(await p.locator('.wbblok h3:has-text("Voor de leerkracht")').isVisible()&&await p.locator('.wbantw').isVisible(),'docent: lesbrief met uitje en antwoorden');
    await foto(p,'docent-lesbrief');
    ok(!errs.length,'docent: geen JavaScript-fouten '+errs.join(' | '));
    await c.close() }
  await b.close();
  if(fouten){ console.log(fouten+' regiotests mislukt'); process.exit(1) } console.log('Alle regiotests geslaagd');
})().catch(e=>{ console.error(e); process.exit(1) });
