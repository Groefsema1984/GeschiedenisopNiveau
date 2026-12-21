// Vaste regel (Sander 21-12, KWALITEITSNORMEN A5): een vraag met meer dan één goed antwoord noemt het aantal in de vraag,
// het kind kan niet meer keuzes aantikken dan dat aantal, en nakijken kan pas als dat aantal is aangetikt.
// Gebruik: node tools/aantalkiezentest.js [poort=8765]   (server op 127.0.0.1)
const {chromium}=require('playwright');(async()=>{const poort=process.argv[2]||8765;const b=await chromium.launch();const p=await b.newPage();const fouten=[];p.on('pageerror',e=>fouten.push('js: '+e.message));
await p.route(/supabase|google|op-niveau\.nl|unsplash|texttospeech/,r=>r.abort());await p.goto(`http://127.0.0.1:${poort}/index.html`);await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const uit={vragen:0,meer:0,fout:[]};const gez=new Set();
 for(const ld of LDS){for(let i=0;i<12;i++){let it;try{it=maakItem(ld.id,{seed:11+i*7919,trede:3,vorm:'tik'})}catch(e){continue}
  if(!it||it.vorm!=='tik'||!it.tik)continue;const n=it.tik.goed.length;const k=ld.id+'|'+it.tik.vraag+'|'+it.tik.woorden.join('|');if(gez.has(k))continue;gez.add(k);uit.vragen++;
  const d=document.createElement('div');d.id='qbody';document.body.appendChild(d);d.innerHTML=itemHtml(it);Q=Object.assign(Q||{},{it,klaar:false,tik:[]});
  const vraag=(d.querySelector('.vraag')||{}).textContent||'';
  if(n>1){uit.meer++;if(!noemtAantal(vraag,n))uit.fout.push(ld.id+': aantal ('+n+') staat niet in de vraag: '+vraag.slice(0,90))}
  const knoppen=[...d.querySelectorAll('.tikwoord')].map(x=>+x.dataset.i);
  for(const j of knoppen) tikWoord(j);
  if(Q.tik.length>n)uit.fout.push(ld.id+': '+Q.tik.length+' keuzes aangetikt, maar '+n+' goed');
  Q.tik=[];if(n>1){tikWoord(knoppen[0]);if(heeftAntwoord())uit.fout.push(ld.id+': nakijken kan al met 1 van de '+n+' keuzes')}
  Q.tik=it.tik.goed.slice();if(!heeftAntwoord())uit.fout.push(ld.id+': nakijken kan niet met '+n+' keuzes');
  d.remove()}}
 return uit});
await b.close();const alle=fouten.concat(r.fout);
console.log(`aantal kiezen: ${r.vragen} aantikvragen, ${r.meer} met meer goede antwoorden, ${alle.length} fouten`);
alle.slice(0,30).forEach(x=>console.log('  ✗ '+x));
if(alle.length){process.exit(1)}console.log('✓ precies zoveel aantikken als gevraagd, en het aantal staat in de vraag')})();
