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
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.KANTEN=KANTEN;globalThis.regioKanten=regioKanten;globalThis.REGIOS=REGIOS;globalThis.topoOmgevingUrl=topoOmgevingUrl;globalThis.topoProvincieNaam=topoProvincieNaam;globalThis.TOPO_OMGEVING_LIVE=TOPO_OMGEVING_LIVE;globalThis.REGIO=REGIO;',ctx,{filename:'alles.js'});
const fout=[]; const ok=(c,m)=>{ if(!c) fout.push(m) };
ok(ctx.KANTEN.map(k=>k.id).join()==='tijd,werk,samen,land','vier kanten in de goede volgorde');
const zinnen=t=>t.split(/[.?!:]\s+/).map(z=>z.split(/\s+/).filter(Boolean).length);
for(const k of ctx.KANTEN){ ok(k.jong.length===3&&k.oud.length===3,k.id+': drie kijkvragen jong en oud');
  k.jong.forEach(v=>ok(Math.max(...zinnen(v))<=8,k.id+' jong te lang: '+v)); k.oud.forEach(v=>ok(Math.max(...zinnen(v))<=12,k.id+' oud te lang: '+v));
  k.jong.concat(k.oud).forEach(v=>ok(!/\b(woon|adres|straat|buurt|thuis|opa|oma)\w*|dorp of stad/i.test(v),k.id+': vraag over de omgeving van de school, niet over het kind: '+v)) }
const kant=(titel,kern,rid,nr)=>ctx.regioKanten({titel,kern,nr},rid);
// plaatsnamen en samenstellingen die eerder verkeerd vielen
[['Een grote stadsbrand','hoe in 1540 bijna heel Nijkerk afbrandde','samen'],['Nieuwe wegen in het geloof','scholen en boeken in Waterland','land'],
 ['De Zeeuwse schuur','de grote houten Zeeuwse schuren','land'],['Kinderkolonie Veenhuizen','Veenhuizen, waar weeskinderen moesten wonen','land'],
 ['De roerige jaren zestig','de jaren zestig in Alkmaar: beatmuziek','werk'],['De Friese vrijheid','hoe de Friezen na de overwinning vrij bleven','werk'],
 ['Frontlijn tijdens de Nederlandse Opstand','de overwinning op de Spanjaarden','werk'],['De Oosterbeekse School','schilders die in Oosterbeek het landschap schilderden','samen'],['Het stadhuis','het stadhuis aan de Markt, met een strakke gevel','werk'],['Lochem verlicht','hoe gas, water, stroom en telefoon langzaam kwamen','land'],['Richterambt','hoe een richter kleine rechtszaken behandelde','werk'],['Reuzenstenen','de hunebedden, die de eerste boeren bouwden','werk'],['Landbouw','boeren op de arme zandgrond','samen'],['Op voetbal bij Caesar (Beek)','de opkomst van het voetbal','land'],['Aanleg ondergronds spoor','de tunnel zorgde ervoor dat treinen onder de stad reden','samen'],['NEC','hoe arbeiders een voetbalclub oprichtten','werk'],['Rellen in de Afrikaanderwijk','hoe er rellen kwamen tegen Turkse arbeiders','werk'],['De eerste jagers en boeren','hoe de eerste jagers en boeren hier leefden in de steentijd','werk'],['Op voetbal bij Caesar (Beek)','de opkomst van het voetbal in Beek','land'],['Vikingen trekken langs','hoe Vikingen plunderden en mensen hun munten begroeven','werk'],['Keije Pomp','hoe de stenen pomp op de markt drinkwater gaf','werk'],['Zwarte Ruiters','hoe ruiters boerderijen in brand staken','werk'],['Catharina de Boer','het leven van Catharina de Boer','werk'],['Loon','de buurtschap Loon bij Waalre','werk'],['Hendrik Willem Heuvel','hoe schoolmeester Heuvel het oude leven beschreef','land'],['Dierenpark',"hoe Burgers' Zoo begon",'samen'],['Het Bieroproer','hoe ruzie over verboden bier uitliep op een gevecht','werk'],['Kanaalgravers','de munten die kanaalgravers vonden','land'],['De Bronstijd','de boeren uit de bronstijd, die op kreekruggen woonden','werk'],['De eerste boerderijen','hoe de eerste boeren op een vaste plek gingen wonen','werk']].forEach(([t,k,niet])=>ok(!kant(t,k).includes(niet),`${t}: hoort niet bij ${niet}`));
[['Visserij en havens','de visserij in IJmuiden','werk'],['Rijnverlegging','hoe de Rijn bij Arnhem werd verlegd','land'],['Weesjongens','de weesjongens van Utrecht','samen'],['Boerenleven','hoe boeren kaas maakten en verkochten','werk'],['Sodomieprocessen','de vervolging van mannen die van mannen hielden','samen'],['Rellen in de Afrikaanderwijk','hoe er rellen kwamen tegen Turkse arbeiders','samen'],['Leuvenumse beek','hoe de beek ontstond','land'],['De maandagmarkt','de maandagmarkt van Nijkerk','werk'],['Zuid-Willemsvaart','de aanleg van de Zuid-Willemsvaart','land'],['Radboud en Bonifatius','hoe de Friezen christen werden','samen'],['De gotische Domkerk','de grote gotische kerk van Utrecht','samen'],['Watersnood','hoe de watersnood van 1953 Brabant trof','land'],['Nieuwkomers','Indische Nederlanders en Molukse gezinnen in Tiel','samen'],
 ['Drentse Taol','het Drents, de streektaal','samen'],['Bloemenveiling','de bloemenveiling in Leidsche Rijn','werk'],['Zwart goud in Schoonebeek','olie uit de grond bij Schoonebeek','werk']].forEach(([t,k,wel])=>ok(kant(t,k).includes(wel),`${t}: hoort bij ${wel}`));
ok(kant('Zoutzieden','zout maken met veen als brandstof','zeeland/zeeland',8).join()==='tijd,werk','handmatig: Zoutzieden alleen economie');
let n=0; for(const r of ctx.REGIOS) for(const c of r.uitgewerkt){ n++; ok(ctx.regioKanten(c,r.id)[0]==='tijd',r.id+' '+c.nr+': geen kant geschiedenis') }
ok(ctx.topoOmgevingUrl(ctx.REGIO['fryslan/fryslan'])==='https://topoopniveau.nl/?omgeving=friesland','Topo-link Friesland');
ok(ctx.topoOmgevingUrl(ctx.REGIO['caribisch-gebied/curacao'])==='','geen Topo-link buiten de provincies');
ok(ctx.TOPO_OMGEVING_LIVE===true,'Topo-link staat aan');
ok(ctx.topoProvincieNaam(ctx.REGIO['fryslan/fryslan'])==='Friesland'&&ctx.topoProvincieNaam(ctx.REGIOS.find(r=>r.id.startsWith('noord-holland/')))==='Noord-Holland','provincienaam');
const TOPO_SLEUTELS=['groningen','friesland','drenthe','overijssel','flevoland','gelderland','utrecht','noord-holland','zuid-holland','zeeland','noord-brabant','limburg'];
ctx.REGIOS.forEach(r=>{const u=ctx.topoOmgevingUrl(r); if(u) ok(TOPO_SLEUTELS.includes(u.split('=')[1]),'Topo-sleutel '+r.id)});
fout.slice(0,30).forEach(f=>console.log('✗',f));
console.log(`kantentest: ${n} regiovensters, ${fout.length} fouten`);
process.exit(fout.length?1:0);
