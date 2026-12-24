// Kantentest: "Je regio van vier kanten" (src/inhoud/g7-regio-leerdoelen.js, kerndoel M&M po 25C, vo 24C).
// - vier kanten met elk drie kijkvragen; jong (groep 3-6) max 8 woorden per zin, oud max 12
// - elk regiovenster hoort bij geschiedenis; plaatsnamen zetten geen venster bij de verkeerde kant
// Gebruik: node tools/kantentest.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console:{log(){},warn(){},error(){}},Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.KANTEN=KANTEN;globalThis.regioKanten=regioKanten;globalThis.REGIOS=REGIOS;globalThis.topoOmgevingUrl=topoOmgevingUrl;globalThis.REGIO=REGIO;',ctx,{filename:'alles.js'});
const fout=[]; const ok=(c,m)=>{ if(!c) fout.push(m) };
ok(ctx.KANTEN.map(k=>k.id).join()==='tijd,werk,samen,land','vier kanten in de goede volgorde');
const zinnen=t=>t.split(/[.?!:]\s+/).map(z=>z.split(/\s+/).filter(Boolean).length);
for(const k of ctx.KANTEN){ ok(k.jong.length===3&&k.oud.length===3,k.id+': drie kijkvragen jong en oud');
  k.jong.forEach(v=>ok(Math.max(...zinnen(v))<=8,k.id+' jong te lang: '+v)); k.oud.forEach(v=>ok(Math.max(...zinnen(v))<=12,k.id+' oud te lang: '+v));
  k.jong.concat(k.oud).forEach(v=>ok(!/\b(woon|adres|straat)\w*/i.test(v),k.id+': vraag niet naar waar een kind woont: '+v)) }
const kant=(titel,kern)=>ctx.regioKanten({titel,kern});
// plaatsnamen en samenstellingen die eerder verkeerd vielen
[['Een grote stadsbrand','hoe in 1540 bijna heel Nijkerk afbrandde','samen'],['Nieuwe wegen in het geloof','scholen en boeken in Waterland','land'],
 ['De Zeeuwse schuur','de grote houten Zeeuwse schuren','land'],['Kinderkolonie Veenhuizen','Veenhuizen, waar weeskinderen moesten wonen','land'],
 ['De roerige jaren zestig','de jaren zestig in Alkmaar: beatmuziek','werk']].forEach(([t,k,niet])=>ok(!kant(t,k).includes(niet),`${t}: hoort niet bij ${niet}`));
[['Visserij en havens','de visserij in IJmuiden','werk'],['De gotische Domkerk','de grote gotische kerk van Utrecht','samen'],['Watersnood','hoe de watersnood van 1953 Brabant trof','land']].forEach(([t,k,wel])=>ok(kant(t,k).includes(wel),`${t}: hoort bij ${wel}`));
let n=0; for(const r of ctx.REGIOS) for(const c of r.uitgewerkt){ n++; ok(ctx.regioKanten(c)[0]==='tijd',r.id+' '+c.nr+': geen kant geschiedenis') }
ok(ctx.topoOmgevingUrl(ctx.REGIO['fryslan/fryslan'])==='https://topoopniveau.nl/?omgeving=friesland','Topo-link Friesland');
ok(ctx.topoOmgevingUrl(ctx.REGIO['caribisch-gebied/curacao'])==='','geen Topo-link buiten de provincies');
fout.slice(0,30).forEach(f=>console.log('✗',f));
console.log(`kantentest: ${n} regiovensters, ${fout.length} fouten`);
process.exit(fout.length?1:0);
