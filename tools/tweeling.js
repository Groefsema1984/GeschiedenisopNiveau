// Tweelingvragen: komt dezelfde vraag (zelfde inhoud) voor in meer dan één vorm of met andere keuzes? (thread 16, 12-12)
// Regel Sander 12-12: dezelfde vraag mag in één oefening/toets/instaptoets maar één keer voorkomen, ook niet in een andere vorm.
// Hier (Geschiedenis, CI): dezelfde vraag = zelfde vraagtekst + plaatje + goed antwoord, zoals de afgesproken sleutel
// (een algemene vraag als "Welke gebeurtenis was het eerst?" met andere gebeurtenissen is een andere vraag).
// Gebruik: repo serveren, dan node tweeling.js http://127.0.0.1:PORT/ [trekkingen=30]
// Meet per leerdoel: vraagteksten die in 2+ vormen voorkomen (open/mc/...) of met verschillende keuzesets.
// En: als de app een globale itemSleutel(it) heeft, of die sleutel zulke tweelingen als gelijk ziet.
const {chromium}=require('playwright');
(async()=>{const url=process.argv[2],N=+(process.argv[3]||30);const b=await chromium.launch();const p=await b.newPage();
 await p.route(u=>!u.href.startsWith(new URL(url).origin),r=>r.abort());await p.goto(url);await p.waitForTimeout(1500);
 const r=await p.evaluate(N=>{
  const norm=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim();
  const L=typeof LD!=='undefined'?LD:Object.fromEntries(LDS.map(l=>[l.id,l]));
  const vormen=['open','mc','tik','koppel','volgorde',null];
  const heeftSleutel=typeof itemSleutel==='function';
  let lds=0,ldsMet=0,paren=0,nietGezien=0;const voorbeeld=[];
  for(const id of Object.keys(L)){lds++;const m={};
   for(const v of vormen){for(let i=0;i<N;i++){let it;try{it=maakItem(id,v?{vorm:v,trede:3}:{trede:3})}catch(e){continue}
     if(!it)continue;const q=norm(it.vraag||it.v);if(q.length<6)continue;
     const goed=norm(it.antw!=null?it.antw:(it.opties||[]).filter(o=>o.goed).map(o=>o.t).join(' '));
     const keuzes=(it.opties||[]).map(o=>norm(o.t)).sort().join('|');
     const fig=String(it.fig||'').match(/src="([^"]+)"/);const k=q+' | '+(fig?fig[1]:'')+' | '+goed;(m[k]=m[k]||{vormen:new Set(),keuzes:new Set(),sleutels:new Set(),goed:new Set()});
     m[k].vormen.add(it.vorm||'?');m[k].keuzes.add(keuzes);m[k].goed.add(goed);if(heeftSleutel)try{m[k].sleutels.add(itemSleutel(it))}catch(e){}}}
   let hier=0;for(const [q,x] of Object.entries(m)){if(x.vormen.size>1||x.keuzes.size>1){hier++;paren++;if(heeftSleutel&&x.sleutels.size>1)nietGezien++;
     if(voorbeeld.length<8&&x.vormen.size>1)voorbeeld.push(id+': "'+q.slice(0,70)+'" in '+[...x.vormen].join('+'))}}
   if(hier)ldsMet++}
  return {lds,ldsMet,paren,heeftSleutel,nietGezien,voorbeeld}},N);
 console.log(`tweeling: ${r.lds} leerdoelen, ${r.ldsMet} met dezelfde vraag in 2+ vormen of keuzesets (${r.paren} vragen)`+(r.heeftSleutel?`; itemSleutel ziet ${r.nietGezien} daarvan als VERSCHILLEND (fout)`:'; geen globale itemSleutel'));
 r.voorbeeld.forEach(v=>console.log('  '+v));await b.close();if(r.heeftSleutel&&r.nietGezien>0)process.exit(1)})();
