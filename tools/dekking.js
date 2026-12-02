// Taal op Niveau © 2026 Op Niveau. Maakt DEKKING.md: alle leerdoelen per niveau en onderdeel, gekoppeld aan het
// Referentiekader taal (1F–4F). Toont ook gaten: onderdelen zonder leerdoel op een niveau waar het referentiekader ze wél vraagt.
// Gebruik: node tools/dekking.js
const fs=require('fs'),path=require('path'),vm=require('vm'); const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.X={LDS,NIVEAUS,DOMEINEN,SUBDOMEINEN,TEKSTEN};',ctx);
const {LDS,NIVEAUS,DOMEINEN,SUBDOMEINEN,TEKSTEN}=ctx.X;
// onderdeel van de app → domein van het referentiekader taal (Expertgroep Doorlopende Leerlijnen, 2009) en vanaf welk niveau het verwacht wordt
const REF={
  'L.woordlezen':['2.1 Lezen: technisch lezen (kerndoelen groep 3–5)',1,3],'L.letterlijk':['2.1 Lezen van zakelijke teksten (vanaf N10 in afleiden en hoofdzaak)',1,9],'L.afleiden':['2.1 Lezen van zakelijke teksten',1],
  'L.hoofdzaak':['2.1 Lezen van zakelijke teksten',2],'L.verbanden':['2.1 Lezen van zakelijke teksten',2],'L.kritisch':['2.1 Lezen van zakelijke teksten',4],
  'L.schema':['2.1 Lezen van zakelijke teksten (schematische teksten)',2],'L.fictie':['2.2 Lezen van fictionele, narratieve en literaire teksten',1],
  'L.luisteren':['1.2 Mondelinge taalvaardigheid: luisteren',1],'Z.mondeling':['1.1/1.3 Mondelinge taalvaardigheid: gesprekken en spreken (om de twee niveaus)',2,12,2],
  'W.betekenis':['Woordenschat (kerndoelen, 4 Begrippenlijst)',1],'W.context':['Woordenschat',1],'W.relaties':['Woordenschat',1],'W.vorming':['Woordenschat: woordvorming',1],
  'W.figuurlijk':['Woordenschat: figuurlijk taalgebruik',3],'W.schooltaal':['Woordenschat: schooltaal en vaktaal (4 Begrippenlijst)',4],
  'S.klanken':['4 Taalverzorging: spelling (klank-tekenkoppeling)',1,4],'S.regels':['4 Taalverzorging: spellingregels',2],'S.werkwoorden':['4 Taalverzorging: werkwoordspelling',3],
  'S.leestekens':['4 Taalverzorging: interpunctie en hoofdletters',1],'S.leenwoorden':['4 Taalverzorging: leenwoorden en lastige woorden',5],
  'Z.zinsbouw':['4 Taalverzorging: zinsbouw',1],'Z.woordsoorten':['4 Begrippenlijst: woordsoorten',1],'Z.zinsdelen':['4 Begrippenlijst: zinsdelen',3],
  'Z.formuleren':['3 Schrijven: formuleren en stijl',3],'Z.schrijven':['3 Schrijfvaardigheid',2]};
const naamSub=(d,s)=>(SUBDOMEINEN[d].find(x=>x.id===s)||{naam:s}).naam;
let o=`# Dekking van het Referentiekader taal\n\nAutomatisch gemaakt met \`node tools/dekking.js\`. **${LDS.length} leerdoelen**, ${TEKSTEN.length} leesteksten. 🎧 = luisteren (alleen oefenen, niet in de toetsen).\n\n`;
o+=`## Leerdoelen per niveau en domein\n\n| Niveau | Referentie | ${DOMEINEN.map(d=>d.naam).join(' | ')} | Totaal |\n|---|---|${DOMEINEN.map(()=>'---|').join('')}---|\n`;
for(const N of NIVEAUS) o+=`| ${N.n} | ${N.ref} | ${DOMEINEN.map(d=>LDS.filter(l=>l.niv===N.n&&l.dom===d.id).length).join(' | ')} | ${LDS.filter(l=>l.niv===N.n).length} |\n`;
o+=`\n## Onderdelen per niveau\n\nAantal leerdoelen per onderdeel en niveau. **–** = geen leerdoel, terwijl het referentiekader het onderdeel vanaf dat niveau wel vraagt.\n\n| Onderdeel | Referentiekader | ${NIVEAUS.map(n=>n.n).join(' | ')} |\n|---|---|${NIVEAUS.map(()=>'---|').join('')}\n`;
const gaten=[];
for(const d of DOMEINEN) for(const s of SUBDOMEINEN[d.id]){ const k=d.id+'.'+s.id; const [ref,vanaf,tot=12,stap=1]=REF[k]||['?',1];
  o+=`| ${d.kort}: ${s.naam} | ${ref} | ${NIVEAUS.map(N=>{ const n=LDS.filter(l=>l.niv===N.n&&l.dom===d.id&&l.sub===s.id).length; if(!n&&N.n>=vanaf&&N.n<=tot&&(N.n-vanaf)%stap===0){ gaten.push(k+' N'+N.n); return '–' } return n||'' }).join(' | ')} |\n` }
o+=`\nAantal gaten: ${gaten.length}. Een gat hoeft geen probleem te zijn: veel onderdelen komen op een hoger niveau terug in een breder leerdoel (bijvoorbeeld zinsdelen in "Zinsdelen benoemen" of klanken in de spellingleerdoelen).\n`;
for(const N of NIVEAUS){ o+=`\n## Niveau ${N.n} · ${N.ref} · ${N.titel}\n`;
  for(const d of DOMEINEN){ const l=LDS.filter(x=>x.niv===N.n&&x.dom===d.id); o+=`\n**${d.naam}**\n\n${l.map(x=>`- ${x.oefen?'🎧 ':''}${x.naam} _(${naamSub(d.id,x.sub)})_`).join('\n')}\n` } }
fs.writeFileSync(path.join(__dirname,'..','DEKKING.md'),o); console.log('DEKKING.md:',LDS.length,'leerdoelen,',gaten.length,'gaten'); if(process.env.GATEN) console.log(gaten.join('\n'));
