// Kerndoeltest: elk leerdoel van de basis-app heeft een kerndoel in kerndoelen/koppeling.json,
// en de schoolsoort klopt (niveau 1-8 = groep 5-8 = po-kerndoel 27, niveau 9-12 = klas 1-3 = vo-kerndoel 26).
// Nieuwe leerdoelen? Draai het koppelscript van thread 16 (onderwijskwaliteit/kerndoelen/maak-koppeling-burg-gesch.js).
// Gebruik: node tools/kerndoeltest.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console:{log(){},warn(){},error(){}},Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS;',ctx,{filename:'alles.js'});
const k=JSON.parse(fs.readFileSync(path.join(__dirname,'..','kerndoelen','koppeling.json'),'utf8'));
const fout=[]; const lds=ctx.LDS.filter(l=>!l.regio);
for(const l of lds){ const m=k.leerdoelen[l.id];
  if(!m||!m.kd||!m.kd.length){ fout.push(l.id+': geen kerndoel'); continue }
  const soort=l.niv<=8?'PO':'VO';
  if(m.kd.some(c=>!c.includes('-'+soort+'-'))) fout.push(l.id+' (niveau '+l.niv+'): '+m.kd.join(',')+' moet '+soort+' zijn');
  if(m.kd.some(c=>!k.codes[c])) fout.push(l.id+': onbekende code '+m.kd.join(',')) }
const weg=Object.keys(k.leerdoelen).filter(id=>!lds.some(l=>l.id===id));
if(weg.length) fout.push('in de koppeling maar niet in de app: '+weg.slice(0,10).join(', '));
fout.slice(0,30).forEach(f=>console.log('✗',f));
console.log(`kerndoeltest: ${lds.length} leerdoelen, ${fout.length} fouten`);
process.exit(fout.length?1:0);
