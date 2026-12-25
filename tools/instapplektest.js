// Instaptoets op een vaste plek (Sander 25-12): de eerste kaart onder Niveaus, met de uitslag of een startknop.
// Start eerst python3 -m http.server 8765, dan: node tools/instapplektest.js
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844}});
 await c.route(/script\.google\.com|unsplash|supabase|texttospeech/,r=>r.abort());
 const p=await c.newPage(); const e=[]; p.on('pageerror',x=>e.push(x.message));
 await p.goto('http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html'); await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{ if(!S) S=nieuweStaat(); S.naam=S.naam||'Kim'; S.niv=S.niv||3; S.plaatsing={niv:3,tijd:Date.now(),vragen:12,goed:8}; go('niveaus');
   const k=document.querySelector('#app .instapniv'), eerste=k&&k===document.querySelector('#app .wrap .instapniv')&&!!k.nextElementSibling&&k.nextElementSibling.classList.contains('levels');
   const a=k&&k.textContent; S.plaatsing=null; go('niveaus'); const k2=document.querySelector('#app .instapniv'); return [a, k2&&k2.textContent, eerste] });
 const ok=!e.length&&/Je startte op Niveau 3/.test(r[0]||'')&&/Start de instaptoets/.test(r[1]||'')&&r[2];
 console.log(ok?'Instaptoets staat als eerste kaart onder Niveaus':'✗ instaptoets onder Niveaus: '+(e[0]||JSON.stringify(r).slice(0,200)));
 await b.close(); process.exit(ok?0:1) })();
