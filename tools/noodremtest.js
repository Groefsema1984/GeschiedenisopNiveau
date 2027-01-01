// Geschiedenis op Niveau © 2026 Op Niveau. Browsertest frustratie-noodrem: is na hint en uitleg ook de spiegelvraag fout,
// dan wordt het leerdoel 2 dagen geparkeerd (niet nog eens in deze ronde) en volgt eerst een opgave die de leerling al kan.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/noodremtest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; localStorage.setItem('gesniveau-dev','0'); if(!localStorage.getItem('gesniveau-v1')) localStorage.setItem('gesniveau-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(700);
  const r=await p.evaluate(()=>{
    const lds=LDS.filter(l=>l.niv===4&&!l.oefen&&!l.begin); const doel=lds[0], dom=doel.dom;
    const sterk=lds.filter(l=>l.id!==doel.id&&l.dom===dom).slice(0,3);
    S.ld={}; S.fb={}; sterk.forEach(l=>S.ld[l.id]={b:95,n:20,tr:3,rij:5,frij:0,l:0,u:Date.now()});
    startOefen({modus:'slim'});
    const fout={goed:false,zeker:true,gegeven:'1',juist:'2'};
    // 1. gewone opgave fout -> foutenbank, komt nog in deze ronde terug
    const it=maakItem(doel.id,{trede:3,bron:'oefen'}); toonItem(it); verwerk(it,fout); toonFeedback(it,fout);
    const voor=Object.assign({},S.fb[doel.id]);
    const knop=document.querySelector('#qknoppen').textContent;
    // 2. spiegelvraag ook fout -> noodrem
    const sp=spiegelVan(it); Q={it:sp,keuze:null,klaar:false,vorigeFout:it.key}; go('quiz'); verwerk(sp,fout); toonFeedback(sp,fout);
    const na=S.fb[doel.id]; const tekst=document.querySelector('#qfb').textContent;
    const dagen=(na.dueT-Date.now())/864e5;
    // 3. volgende opgave = iets wat de leerling al kan
    naVraag(); const volg=Q.it; const label=document.querySelector('#app, body').textContent;
    // 4. de geparkeerde opgave komt deze ronde niet meer terug
    let terug=0; for(let i=0;i<40;i++){ const x=volgende(Object.assign({},SES.ctx,{recent:[]})); if(x&&x.ld===doel.id&&x.bron==='herhaal') terug++ }
    // 5. geen beheerst leerdoel: noodrem kiest een leerdoel van het niveau eronder
    S.ld={}; S.fb={}; const laag=succesItem({niv:4},doel.id);
    // 6. niveau 1 zonder iets beheerst: geen succesopgave, gewone keuze gaat door
    const leeg=succesItem({niv:1},LDS.find(l=>l.niv===1).id);
    return {voorDueN:voor.dueN,aantal:S.aantal,knop,park:!!na.geparkeerd,dueN:na.dueN,dagen,tekst,volgBron:volg.bron,volgLd:volg.ld,sterk:sterk.map(l=>l.id),label,terug,
      laagNiv:laag&&LD[laag.ld].niv,laagDom:laag&&LD[laag.ld].dom,dom,leeg};
  });
  ok(r.voorDueN<1e9,'eerste fout: opgave komt nog in deze ronde terug (foutenbank)');
  ok(/spiegelvraag/i.test(r.knop),'eerste fout: knop naar de spiegelvraag');
  ok(r.park&&r.dueN>=1e12,'spiegelvraag ook fout: leerdoel geparkeerd, niet meer in deze ronde');
  ok(r.dagen>1.9&&r.dagen<2.1,'geparkeerd voor 2 dagen ('+r.dagen.toFixed(2)+')');
  ok((/nog even lastig/.test(r.tekst)&&/over 2 dagen/.test(r.tekst)&&/iets makkelijkers/.test(r.tekst))||(/nog lastig\. Dat is normaal\./.test(r.tekst)&&/Over 2 dagen komt hij terug\./.test(r.tekst)&&/iets makkelijkers/.test(r.tekst)),'rustige noodremtekst: '+r.tekst.slice(-150));
  ok(!/extra vaak terug/.test(r.tekst)&&!/nog in deze of de volgende ronde/.test(r.tekst),'geen tegenstrijdige tekst over terugkomen');
  ok(r.volgBron==='succes'&&r.sterk.includes(r.volgLd),'volgende opgave komt uit een beheerst leerdoel ('+r.volgLd+')');
  ok(/Even iets (wat je al goed kunt|makkelijkers)/.test(r.label),'label "Even iets wat je al goed kunt" (beheerst) of "Even iets makkelijkers" in beeld');
  ok(r.terug===0,'geparkeerde opgave komt deze ronde niet terug');
  ok(r.laagNiv===3&&r.laagDom===r.dom,'niets beheerst: leerdoel van een niveau lager in hetzelfde domein');
  ok(r.leeg===null,'niveau 1 zonder beheerst leerdoel: geen succesopgave (gewone keuze)');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close();
  console.log(fouten?`\n${fouten} noodremtest(s) mislukt`:'\nNoodrem werkt'); process.exit(fouten?1:0);
})();
