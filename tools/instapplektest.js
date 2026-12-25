// Instaptoets op een vaste plek (Sander 25-12): de eerste kaart onder Niveaus, met de uitslag of een startknop.
// Start eerst python3 -m http.server 8765, dan: node tools/instapplektest.js
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844}});
 await c.route(/script\.google\.com|unsplash|supabase|texttospeech/,r=>r.abort());
 const p=await c.newPage(); const e=[]; p.on('pageerror',x=>e.push(x.message));
 await p.goto('http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html'); await p.waitForTimeout(800);
 const r=await p.evaluate(()=>{ if(!S) S=nieuweStaat(); S.naam=S.naam||'Kim'; S.niv=S.niv||3; S.plaatsing={niv:3,tijd:Date.now(),vragen:12,goed:8}; go('niveaus');
   const k=document.querySelector('#app .instapniv'), eerste=k&&k===document.querySelector('#app .wrap .instapniv')&&!!k.nextElementSibling&&k.nextElementSibling.classList.contains('levels');
   const a=k&&k.textContent; S.plaatsing=null; S.niv=0; go('niveaus'); const k2=document.querySelector('#app .instapniv');
   /* gekoppeld kind (gezin) met een niveau maar zonder instaptoets: geen startknop (keuring 16, IP-2) */
   S.gezin=true; S.niv=5; go('niveaus'); const k3=document.querySelector('#app .instapniv'), k3t=k3&&k3.textContent, k3knop=!!(k3&&k3.querySelector('button'));
   /* een zwakke instaptoets laat het niveau met een account niet zakken */
   let zakt=null; if(typeof instapKlaar==='function'&&typeof SES!=='undefined'){ try{ const oudSES=SES; SES={soort:'instap',log:[{goed:false}],start:Date.now()}; const oudNaar=window.go; window.go=()=>{}; try{ instapKlaar(1) }catch(e){} window.go=oudNaar; SES=oudSES; zakt=S.niv<5 }catch(e){} }
   S.gezin=false; return [a, k2&&k2.textContent, eerste, k3t, k3knop, zakt] });
 const ok=!e.length&&/Je startte op /.test(r[0]||'')&&/Start de instaptoets/.test(r[1]||'')&&r[2]&&/past je ouder/.test(r[3]||'')&&!r[4]&&r[5]!==true;
 console.log(ok?'Instaptoets staat als eerste kaart onder Niveaus':'✗ instaptoets onder Niveaus: '+(e[0]||JSON.stringify(r).slice(0,200)));
 await b.close(); process.exit(ok?0:1) })();
