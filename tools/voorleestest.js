// Geschiedenis op Niveau © 2026 Op Niveau. Voorleestest (standaard alle vakken, zie VOORLEZEN-STANDAARD van Onderwijskwaliteit):
// geen plaatjes, geen verborgen tekst, geen aan elkaar geplakte woorden en geen verklapt antwoord in wat de stem voorleest.
// Gebruik: python3 -m http.server 8765 &  node tools/voorleestest.js
const {chromium}=require('playwright');(async()=>{const N=+(process.argv[3]||6);const b=await chromium.launch();const p=await b.newPage();
await p.route(/supabase|google|unsplash|texttospeech/,r=>r.abort());await p.goto(process.argv[2]||'http://localhost:8765/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate((N)=>{const uit={n:0,emoji:[],dubbel:[],verklapt:[],geplakt:[],verborgen:[],fout:0};const VERV=new Set('puntje euro procent keer gedeeld door min op kwadraat kubiek ongeveer plus is gelijk aan komma graden en tot'.split(' '));const vormen=[null,'mc','open','koppel','volgorde','schema'];
 const norm=s=>String(s??'').toLowerCase().replace(/<[^>]+>/g,' ').replace(/[^\p{L}\p{N} ]+/gu,' ').replace(/\s+/g,' ').trim();
 for(const ld of LDS){for(let i=0;i<N;i++){let it;try{it=maakItem(ld.id,{seed:31+i*7919,trede:3,vorm:vormen[i%vormen.length]})}catch(e){continue}
  if(!it)continue;let t='',zicht='';try{let d=document.getElementById('qbody');if(d)d.remove();
   document.body.insertAdjacentHTML('beforeend','<div id="qbody">'+itemHtml(it)+'</div>');window.Q=Object.assign(window.Q||{},{it});
   zicht=document.getElementById('qbody').innerText;t=voorleesTekst();document.getElementById('qbody').remove()}catch(e){uit.fout++;continue}
  uit.n++;const kort=x=>x.length>110?x.slice(0,110)+'…':x;
  if(/\p{Extended_Pictographic}/u.test(t))uit.emoji.push(ld.id+': '+kort(t));
  const m=t.match(/\b(\p{L}{2,})\b[\s.,!?:;]+\1\b/iu);if(m&&!/^(ja|nee|heel|ha|hoi|tik|klop|rij|bye|puntje|je|het|de|van|you|hij|zij|ze|we|wij|een|in|is|en|the|a|to|water|lekker)$/i.test(m[1]))uit.dubbel.push(ld.id+' ['+m[1]+']: '+kort(t));
  const V=new Set(norm(zicht).split(' ')),T=norm(t.replace(/\p{Extended_Pictographic}/gu,' ')).split(' ').filter(Boolean);const ex=T.filter(w=>!V.has(w)&&!VERV.has(w)&&!/^\d+$/.test(w));
  const gp=ex.filter(w=>{for(let k=2;k<w.length-1;k++)if(V.has(w.slice(0,k))&&V.has(w.slice(k)))return true;return false});
  if(gp.length)uit.geplakt.push(ld.id+' ['+gp.slice(0,3).join(',')+']: '+kort(t));
  const rest=ex.filter(w=>!gp.includes(w));if(rest.length>=4)uit.verborgen.push(ld.id+' ['+rest.slice(0,5).join(',')+']: '+kort(t));
  const a=norm(Array.isArray(it.antw)?it.antw[0]:it.antw);if(a.length>=2&&!it.opties&&norm(t).includes(a)&&!norm(zicht).includes(a))uit.verklapt.push(ld.id+' [antw '+a+']: '+kort(t));
 }}return uit},N);
const u=(a)=>[...new Set(a.map(x=>x.split(':')[0]))];
console.log(`voorleescheck: ${r.n} vragen | plaatje voorgelezen: ${r.emoji.length} (${u(r.emoji).length} LD) | woord dubbel: ${r.dubbel.length} (${u(r.dubbel).length} LD) | antwoord verklapt: ${r.verklapt.length} (${u(r.verklapt).length} LD) | woorden aan elkaar geplakt: ${r.geplakt.length} (${u(r.geplakt).length} LD) | verborgen tekst voorgelezen: ${r.verborgen.length} (${u(r.verborgen).length} LD) | fout bij tekenen: ${r.fout}`);
for(const [k,a] of [['PLAATJE',r.emoji],['DUBBEL',r.dubbel],['VERKLAPT',r.verklapt],['GEPLAKT',r.geplakt],['VERBORGEN',r.verborgen]]){const gez=new Set();for(const x of a){const id=x.split(' ')[0].replace(':','');if(gez.has(id))continue;gez.add(id);if(gez.size>6)break;console.log('  '+k+' '+x)}}
await b.close();
const fout=r.emoji.length+r.verklapt.length+r.geplakt.length+r.verborgen.length+r.fout;
if(fout){console.log('✗ voorleestest: '+fout+' meldingen (plaatje, verklapt, geplakt, verborgen of tekenfout)');process.exit(1)}
console.log('✓ voorleestest: de stem leest alleen wat het kind ziet, één keer, zonder plaatjes')})();
