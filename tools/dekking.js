// Geschiedenis op Niveau © 2026 Op Niveau. Maakt DEKKING.md: alle leerdoelen per niveau en domein, en de dekking van
// de tien tijdvakken, de 50 vensters van de Canon van Nederland en de kenmerkende aspecten (SLO onderbouw).
// Gebruik: node tools/dekking.js
const fs=require('fs'),path=require('path'),vm=require('vm'); const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.X={LDS,NIVEAUS,DOMEINEN,SUBDOMEINEN,TIJDVAKKEN,CANON,KA};',ctx);
const {LDS,NIVEAUS,DOMEINEN,SUBDOMEINEN,TIJDVAKKEN,CANON,KA}=ctx.X;
const naamSub=(d,s)=>(SUBDOMEINEN[d].find(x=>x.id===s)||{naam:s}).naam;
let o=`# Dekking: tijdvakken, Canon van Nederland en kenmerkende aspecten\n\nAutomatisch gemaakt met \`node tools/dekking.js\`. **${LDS.length} leerdoelen**.\n\n`;
o+=`## Leerdoelen per niveau en domein\n\n| Niveau | Doelgroep | ${DOMEINEN.map(d=>d.naam).join(' | ')} | Totaal |\n|---|---|${DOMEINEN.map(()=>'---|').join('')}---|\n`;
for(const N of NIVEAUS) o+=`| ${N.n} | ${N.ref} | ${DOMEINEN.map(d=>LDS.filter(l=>l.niv===N.n&&l.dom===d.id).length).join(' | ')} | ${LDS.filter(l=>l.niv===N.n).length} |\n`;
o+=`\n## Tijdvakken\n\nAantal leerdoelen per tijdvak en niveau (alle domeinen met een tijdvak).\n\n| Tijdvak | ${NIVEAUS.map(n=>n.n).join(' | ')} | Totaal |\n|---|${NIVEAUS.map(()=>'---|').join('')}---|\n`;
for(const t of TIJDVAKKEN) o+=`| ${t.nr}. ${t.naam} | ${NIVEAUS.map(N=>LDS.filter(l=>l.tv===t.nr&&l.niv===N.n).length||'').join(' | ')} | ${LDS.filter(l=>l.tv===t.nr).length} |\n`;
const gaten=[];
o+=`\n## Canon van Nederland (50 vensters)\n\n| Venster | Tijdvak | Niveau | Leerdoel |\n|---|---|---|---|\n`;
for(const c of CANON){ const l=LDS.find(x=>x.venster===c.nr); if(!l) gaten.push('venster '+c.nr); o+=`| ${c.nr}. ${c.naam} | ${c.tv} | ${c.niv} | ${l?l.id:'–'} |\n` }
o+=`\n## Kenmerkende aspecten (SLO onderbouw)\n\n| KA | Tijdvak | vmbo | Kenmerkend aspect | In leerdoel |\n|---|---|---|---|---|\n`;
for(const a of KA){ const l=LDS.filter(x=>x.dom==='P'&&x.niv>=9&&x.tv===a.tv).map(x=>x.id); if(!l.length) gaten.push('KA '+a.nr); o+=`| ${a.nr} | ${a.tv} | ${a.vmbo?'ja':''} | ${a.ka} | ${l.join(', ')||'–'} |\n` }
o+=`\nGaten: ${gaten.length}${gaten.length?' ('+gaten.join(', ')+')':''}.\n`;
for(const N of NIVEAUS){ o+=`\n## Niveau ${N.n} · ${N.ref} · ${N.titel}\n`;
  for(const d of DOMEINEN){ const l=LDS.filter(x=>x.niv===N.n&&x.dom===d.id); o+=`\n**${d.naam}**\n\n${l.map(x=>`- ${x.naam} _(${naamSub(d.id,x.sub)})_`).join('\n')}\n` } }
fs.writeFileSync(path.join(__dirname,'..','DEKKING.md'),o); console.log('DEKKING.md:',LDS.length,'leerdoelen,',gaten.length,'gaten'); if(gaten.length) console.log(gaten.join('\n'));
