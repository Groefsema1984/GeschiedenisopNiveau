// Overzicht: welke regiocanons zijn uitgewerkt (node tools/stand-regio.js)
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.REGIOS=REGIOS;globalThis.LDS=LDS;',ctx);
const per={};let af=0,v=0;
for(const r of ctx.REGIOS){const u=r.uitgewerkt.length;per[r.provincie]=per[r.provincie]||{tot:0,af:0,open:[]};per[r.provincie].tot++;if(u){af++;v+=u;per[r.provincie].af++; if(r.vensters.length&&u<r.vensters.length) console.log('deels:',r.id,u+'/'+r.vensters.length)} else per[r.provincie].open.push(r.id.split('/')[1])}
console.log('canons',ctx.REGIOS.length,'uitgewerkt',af,'vensters',v,'kernleerdoelen',ctx.LDS.length);
for(const [p,x] of Object.entries(per)) console.log(p,x.af+'/'+x.tot,x.open.length<12?x.open.join(', '):x.open.length+' open');
