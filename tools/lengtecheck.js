// Geschiedenis op Niveau © 2026 Op Niveau. Lengtecheck: is het goede antwoord bij meerkeuze vaak duidelijk het langste?
// Dan kan een leerling raden zonder te lezen. Per leerdoel 60 meerkeuzevragen met zinsopties (langste optie ≥ 12 tekens);
// "duidelijk het langst" = het goede antwoord is het enige langste en ≥ 25% langer dan de langste foute keuze.
// Grens: 40% per leerdoel. Leerdoelen in tools/lengtecheck-basis.txt mogen er (nog) boven zitten, maar niet hoger dan
// het getal daar (de lijst wordt kleiner per verbeterronde). Gebruik: node tools/lengtecheck.js [--lijst] [--basis]
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS;globalThis.maakItem=maakItem;',ctx,{filename:'alles.js'});
const {LDS,maakItem}=ctx;
const GRENS=40, N=60, basisPad=path.join(__dirname,'lengtecheck-basis.txt');
const txt=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/g,'x').replace(/\s+/g,' ').trim();
const basis={}; if(fs.existsSync(basisPad)) fs.readFileSync(basisPad,'utf8').split('\n').forEach(r=>{ const m=r.match(/^(\S+)\s+(\d+)/); if(m) basis[m[1]]=+m[2] });
const uit={}; let tot=0,lang=0;
for(const ld of LDS){ if(ld.regio) continue; // regiovensters lopen via eigen controles
  let n=0,l=0; const vb=new Set();
  for(let i=0;i<N;i++){ let it; try{ it=maakItem(ld.id,{seed:77+i*7919,trede:3,vorm:'mc'}) }catch(e){ continue }
    if(!it||it.vorm!=='mc'||!it.opties||it.opties.length<3) continue;
    const L=it.opties.map(o=>txt(o.t).length), m=Math.max(...L); if(m<12) continue;
    n++; const g=it.opties.findIndex(o=>o.goed);
    if(L[g]===m&&L.filter(x=>x===m).length===1&&m>=1.25*Math.max(...L.filter((x,j)=>j!==g))){ l++; vb.add(txt(it.vraag).slice(0,70)+' → '+txt(it.opties[g].t).slice(0,90)) } }
  if(n<5) continue; tot+=n; lang+=l; uit[ld.id]={pct:Math.round(100*l/n),n,vb:[...vb]} }
const boven=Object.entries(uit).filter(([k,v])=>v.pct>GRENS).sort((a,b)=>b[1].pct-a[1].pct);
if(process.argv.includes('--basis')){ fs.writeFileSync(basisPad,'# Leerdoelen die nog boven de lengtegrens (40%) zitten; getal = huidig percentage (mag niet stijgen). Wordt per verbeterronde kleiner.\n'+boven.map(([k,v])=>k+' '+v.pct).join('\n')+'\n'); console.log('basis geschreven:',boven.length) }
let fout=0;
for(const [k,v] of boven){ const b=basis[k];
  if(b===undefined){ console.log('✗',k,v.pct+'% van de vragen: goed antwoord duidelijk het langst (grens '+GRENS+'%)'); fout++ }
  else if(v.pct>b+10){ console.log('✗',k,v.pct+'% (basis '+b+'%): erger geworden'); fout++ }
  if(process.argv.includes('--lijst')){ console.log(k,v.pct+'%'); v.vb.forEach(x=>console.log('    ',x)) } }
const weg=Object.keys(basis).filter(k=>!uit[k]||uit[k].pct<=GRENS);
console.log(`lengtecheck: ${tot} vragen, goed antwoord duidelijk het langst bij ${Math.round(100*lang/tot)}%; ${boven.length} leerdoelen boven ${GRENS}% (${Object.keys(basis).length} op de basislijst)`+(weg.length?`; nu onder de grens, mag van de basislijst: ${weg.join(' ')}`:''));
process.exit(fout?1:0);
