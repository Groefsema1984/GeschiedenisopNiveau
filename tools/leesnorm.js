// Geschiedenis op Niveau © 2026 Op Niveau. Leesnorm: geen te lange zinnen in vragen, uitleg, hints en regioteksten.
// Basis: niveau 1-4 max 12 woorden per zin, 5-8 max 15, 9-12 max 20 (uitleg vooraf, vraag, uitleg, waarom-uitleg, tekst).
// Regio: kern max 15, les jong max 12, les oud max 15, hints max 15.
// Een citaat tussen aanhalingstekens (bron, titel) telt als één woord.
// Zinnen in tools/leesnorm-basis.txt mogen blijven (vaste namen, zoals officiële kenmerkende aspecten).
// Gebruik: node tools/leesnorm.js [--lijst] [--basis]   (--basis schrijft de huidige uitzonderingen weg)
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console:{log(){},warn(){},error(){}},Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS;globalThis.maakItem=maakItem;globalThis.REGIO=REGIO;',ctx,{filename:'alles.js'});
const {LDS,maakItem,REGIO}=ctx;
const zinnen=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/g,' ').replace(/\bca\./g,'ca').replace(/\bo\.a\./g,'oa').replace(/\bbijv\./g,'bijv')
  .replace(/([vn])\.Chr\.(?=\s+[A-Z])/g,'$1Chr.').replace(/([vn])\.Chr\./g,'$1Chr').replace(/"([^"]{3,})"|“([^”]{3,})”|„([^”]{3,})”/g,(m,a,b,c)=>/[.!?]$/.test((a||b||c).trim())?'citaat.':'citaat').replace(/\bSt\./g,'St').replace(/\b(?:[A-Z]\.){2,}/g,m=>m.replace(/\./g,'')).replace(/\s+/g,' ')
  .split(/(?<=[.!?])\s+/).map(z=>z.trim()).filter(Boolean);
const wc=z=>z.split(' ').filter(x=>/[A-Za-zÀ-ÿ0-9]/.test(x)).length;
const basisPad=path.join(__dirname,'leesnorm-basis.txt');
const basis=new Set(fs.existsSync(basisPad)?fs.readFileSync(basisPad,'utf8').split('\n').filter(r=>r&&!r.startsWith('#')):[]);
const te=new Map(); // zin -> waar
const chk=(waar,t,n,los)=>{ for(const z of (los?[String(t||'').replace(/<[^>]+>/g,' ').trim()]:zinnen(t))){ if(wc(z)>n&&!te.has(z)) te.set(z,waar+' ('+wc(z)+'/'+n+')') } };
let items=0;
for(const ld of LDS){ if(ld.regio) continue; const n=ld.niv<=4?12:ld.niv<=8?15:20;
  if(typeof ld.uitleg==='string') chk(ld.id+' uitleg vooraf',ld.uitleg,n);
  for(let i=0;i<40;i++){ let it; try{ it=maakItem(ld.id,{seed:11+i*7919,trede:3}) }catch(e){ continue } if(!it) continue; items++;
    const v=it.v||{}; chk(ld.id+' vraag',v.vraag||it.vraag,n); chk(ld.id+' uitleg',v.uitleg,n); chk(ld.id+' tekst',it.tekst,n);
    Object.values(v.fbs||{}).forEach(x=>chk(ld.id+' waarom',x,n)) } }
let vensters=0;
for(const [k,R] of Object.entries(REGIO)){ for(const u of (R.uitgewerkt||[])){ vensters++;
  chk(k+' '+u.nr+' kern',u.kern,15,true); if(u.les){ chk(k+' '+u.nr+' jong',u.les.jong,12); chk(k+' '+u.nr+' oud',u.les.oud,15) }
  (u.hints||[]).forEach(h=>chk(k+' '+u.nr+' hint',h,15)) } }
if(process.argv.includes('--basis')){ fs.writeFileSync(basisPad,'# Zinnen die boven de leesnorm mogen blijven (vaste namen). Eén zin per regel; lijst wordt alleen kleiner.\n'+[...te.keys()].sort().join('\n')+'\n'); console.log('basis geschreven:',te.size) }
const nieuw=[...te].filter(([z])=>!basis.has(z));
for(const [z,w] of nieuw) console.log('✗',w+':',z);
if(process.argv.includes('--lijst')) for(const [z,w] of te) console.log('  ',w+':',z);
console.log(`leesnorm: ${items} vragen en ${vensters} regiovensters bekeken; ${te.size} lange zinnen, ${basis.size} op de basislijst, ${nieuw.length} nieuw`);
process.exit(nieuw.length&&!process.argv.includes('--basis')?1:0);
