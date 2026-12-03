// Vormmeting (standaardroutine Op Niveau): hoe gevarieerd zijn de vraagvormen?
// Telt per leerdoel welke vormen de app op trede 3 (zelf doen) kan kiezen en faalt als te veel leerdoelen alleen meerkeuze hebben.
// Bij deze app telt elk domein mee (bij Taal en Engels tellen lezen en luisteren niet mee).
// Normen (zie advies "Meer afwisseling in vraagvormen", 3-12-2026):
//   - hooguit 25% van de leerdoelen alleen meerkeuze
//   - gemiddeld hooguit 70% van de vragen meerkeuze
// Gebruik: node tools/vormmeting.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const UITGEZONDERD=(process.env.VRIJ||'').split(',').filter(Boolean);   // domeinen zonder norm (bij deze app geen)
const MAX_ALLEEN_MC=.25, MAX_MC=.70;
const src=path.join(__dirname,'..','src');
const ctx={console:{log(){},warn(){},error(){}},Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const dir=fs.existsSync(path.join(src,'inhoud'))?'inhoud':'niveaus';
const pre=['core.js','svg.js','vraag.js','adaptief.js'].filter(f=>fs.existsSync(path.join(src,f)));
const files=pre.map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,dir)).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,dir,f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS.concat(typeof REGIO_LDS!=="undefined"?REGIO_LDS:[]);globalThis.vormen=vormen;',ctx,{filename:'alles.js'});
const {LDS,vormen}=ctx;
const tel={}, mee=LDS.filter(l=>!UITGEZONDERD.includes(l.dom));
let alleen=[], mcAandeel=0;
for(const ld of mee){ const v=vormen(ld); const mc=v.filter(x=>x==='mc').length/v.length; mcAandeel+=mc; if(mc===1) alleen.push(ld.id);
  new Set(v).forEach(x=>tel[x]=(tel[x]||0)+1) }
const pA=alleen.length/mee.length, pM=mcAandeel/mee.length, pct=x=>Math.round(100*x)+'%';
console.log(`${LDS.length} leerdoelen, ${mee.length} met norm${UITGEZONDERD.filter(Boolean).length?' (zonder '+UITGEZONDERD.join(', ')+')':''}`);
console.log(`alleen meerkeuze: ${alleen.length} (${pct(pA)}, norm ≤ ${pct(MAX_ALLEEN_MC)})`);
console.log(`gemiddeld aandeel meerkeuze: ${pct(pM)} (norm ≤ ${pct(MAX_MC)})`);
console.log('leerdoelen per vorm: '+Object.entries(tel).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n).join(', '));
if(pA>MAX_ALLEEN_MC||pM>MAX_MC){ console.log('✗ te weinig afwisseling. Alleen meerkeuze: '+alleen.join(' ')); process.exit(1) }
console.log('✓ genoeg afwisseling in vraagvormen');
