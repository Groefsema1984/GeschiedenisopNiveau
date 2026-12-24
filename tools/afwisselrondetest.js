// Afwisselregel in een echte oefenronde (24-12): nooit drie meerkeuzevragen achter elkaar, ook niet met spiegel-, herhaal-,
// onderhoud- en succesvragen ertussen. Alle motorvakken gelijk. Draai: node tools/afwisselrondetest.js [poort]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const poort = +process.argv[2] || 8797;
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
(async () => {
  const srv = process.argv[2] ? null : spawn('python3', ['-m', 'http.server', String(poort), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  if (srv) await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', x => errs.push(x.message));
  await p.route(/supabase|googleapis|texttospeech|unsplash|script\.google/, r => r.abort());
  await p.addInitScript(seed=>{ let t=seed>>>0; Math.random=function(){ t=(t+0x6D2B79F5)>>>0; let r=Math.imul(t^(t>>>15),1|t); r^=r+Math.imul(r^(r>>>7),61|r); return ((r^(r>>>14))>>>0)/4294967296 } },+(process.env.SEED||2412));   // vaste seed (keuring 16 R1): elke run dezelfde ronde, SEED=n voor een andere
  await p.goto(`http://127.0.0.1:${poort}/index.html`); await p.waitForTimeout(1500);
  await p.evaluate(() => { if (!S) { try { laad() } catch (e) { } } if (!S) S = Object.assign(nieuweStaat(), { id: 'T1', code: 'X', naam: 'Test', klas: 'groep 7', niv: 1, max: 1 }); if (!S.klas) S.klas = 'groep 7'; });
  // echte oefenronde (24-12): elke getoonde vraag telt, ook spiegel-, herhaal-, onderhoud- en succesvragen
  const ronde=await p.evaluate(()=>{ const kopie=JSON.parse(JSON.stringify(S)); const fout=[]; let totaal=0, spiegels=0, bronnen={}; const tussen={n:0,eigen:0,zonderLabel:0,teVaak:0,meegeteld:0}, tweeling=[];
    const nivs=[...new Set(LDS.map(l=>l.niv))];
    const mcAlleen=niv=>LDS.filter(l=>l.niv===niv&&!l.oefen&&!l.film&&nietMcVormen(l).length===0); let ldRondes=0;
    for(const niv of nivs) for(let r=0;r<7;r++){   // r 0-3: slimme ronde; r 4-6: één leerdoel oefenen dat alleen meerkeuze kan (keuring 16)
      const ldR=r>=4?mcAlleen(niv)[r-4]:null; if(r>=4&&!ldR) continue; if(ldR) ldRondes++;
      S.niv=niv; S.max=Math.max(S.max||niv,niv); S.ld={}; S.fb={};
      // wat voorgeschiedenis: beheerste leerdoelen (voor succes en onderhoud) en open fouten (voor herhaal)
      LDS.filter(l=>l.niv<=niv).forEach((l,i)=>{ if(i%3===0) S.ld[l.id]={n:20,b:90,tr:3,u:Date.now()-20*864e5,l:Date.now()-20*864e5}; else if(i%3===1) S.ld[l.id]={n:6,b:50,tr:3,u:Date.now()} });
      // uitleg vooraf (intro) overslaan: die is geen vraag
      const intro=()=>{ try{ if(typeof INTRO_IT!=='undefined'&&INTRO_IT&&!(Q&&Q.klaar===false&&Q.it)){ const x=INTRO_IT; INTRO_IT=null; (typeof _toonItemIntro==='function'?_toonItemIntro:toonItem)(x) } }catch(e){} };
      Q=null; startOefen(ldR?{modus:'ld',ld:ldR.id,niv}:{modus:'slim',n:30}); intro(); const v=[]; let stap=0; const ronde=[]; let sinds=99;
      while(SES&&SES.soort==='oefen'&&Q&&Q.it&&stap<80){ stap++; const it=Q.it; v.push(it.vorm); (window._bv=window._bv||[]).push(it.vorm+':'+it.bron+':'+it.ld+':'+(SES.vormen||[]).slice(-3).join('/')); bronnen[it.bron||'?']=(bronnen[it.bron||'?']||0)+1; if(it.bron==='spiegel') spiegels++;
        { const k=tweelingSleutels(it); if(it.bron!=='spiegel'&&k.some(x=>ronde.includes(x))) tweeling.push(it.bron+':'+it.ld+':'+k[0]); ronde.push(...k); }
        if(ldR){ if(it.tussen){ tussen.n++; if(sinds<2) tussen.teVaak++; sinds=0; if(it.bron!=='succes'&&!/Even iets anders/.test(quizHtml())) tussen.zonderLabel++ } else { tussen.eigen++; sinds++ } }
        if(it.vorm==='faded1'&&typeof voorbeeldVerder==='function'){ voorbeeldVerder(); intro(); if(Q.it===it) break; continue }
        Q.klaar=true; const goed=Math.random()<.55, res={goed,zeker:Math.random()<.5,gegeven:'',juist:''};
        try{ verwerk(it,res) }catch(e){} if(it.bron!=='spiegel'){ if(!it.tussen) SES.res.push(goed); SES.recent.push(it.ld) }
        toonFeedback(it,res);
        if(document.querySelector('button[onclick="naarSpiegel()"]')) naarSpiegel(); else naVraag(); intro();
        if(document.querySelector('#scherm .eind, .eindscherm')||!Q||Q.it===it) break }
      totaal+=v.length; const s=v.join(','); if(/(^|,)mc,mc,mc(,|$)/.test(s)) fout.push('niveau '+niv+': '+window._bv.slice(-v.length).join(',').replace(/^.*?((?:[^,]*,){3}mc:[^,]*,mc:[^,]*,mc:[^,]*).*$/,'$1')) }
    S=kopie; bewaar(false); try{ go('home') }catch(e){} return {fout,totaal,spiegels,bronnen,ldRondes,tussen,tweeling} });
  ok(ronde.totaal>200,'echte oefenrondes gespeeld: '+ronde.totaal+' vragen, '+ronde.spiegels+' spiegelvragen, '+ronde.ldRondes+' rondes één leerdoel (alleen meerkeuze), bronnen '+JSON.stringify(ronde.bronnen));
  ok(!ronde.fout.length,'echte oefenronde (ook spiegel, herhaal, onderhoud, succes): nooit drie keer meerkeuze '+ronde.fout.slice(0,2).join(' | ').slice(0,400));
  const t=ronde.tussen; ok(t.n<=Math.ceil(t.eigen/2)+ronde.ldRondes&&!t.teVaak&&!t.zonderLabel,'één leerdoel: tussenvragen hoogstens 1 op 3, met het label "Even iets anders" ('+JSON.stringify(t)+')');
  ok(!ronde.tweeling.length,'geen tweelingvraag in een ronde, ook niet als succesvraag na de noodrem '+ronde.tweeling.slice(0,3).join(' | '));
  ok(!errs.length, 'geen JavaScript-fouten ' + errs.slice(0, 3).join(' | '));
  await b.close(); if (srv) srv.kill();
  console.log(fouten ? '\n' + fouten + ' afwisselrondetest(s) mislukt' : '\nAfwisselregel in een echte ronde werkt'); process.exit(fouten ? 1 : 0);
})();
