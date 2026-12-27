// Kwaliteitsronde 27-12: inleiding, leenwoorden -s, volksnamen (node, zonder browser)
const fs=require('fs'), vm=require('vm'); const dir=process.argv[2]||'.';
const ctx={console,setInterval(){},setTimeout(){},clearInterval(){},window:{addEventListener(){},removeEventListener(){}},addEventListener(){},document:{querySelector:()=>null,addEventListener(){},getElementById:()=>null},localStorage:{getItem:()=>null,setItem(){}},location:{search:''},navigator:{}}; vm.createContext(ctx);
for(const f of ['core.js','vraag.js']) if(fs.existsSync(dir+'/src/'+f)) { try{ vm.runInContext(fs.readFileSync(dir+'/src/'+f,'utf8'),ctx,{filename:f}) }catch(e){ console.log('laadfout',f,e.message.slice(0,120)) } }
const t=(x,g,v)=>{ const r=vm.runInContext(`(tekstGelijk(${JSON.stringify(x)},${JSON.stringify(g)},{})||vormGelijk(${JSON.stringify(x)},${JSON.stringify(g)},{})||volkGelijk(${JSON.stringify(x)},${JSON.stringify(g)},{})||(z=>!!z&&(tekstGelijk(z,${JSON.stringify(g)},{})||vormGelijk(z,${JSON.stringify(g)},{})||volkGelijk(z,${JSON.stringify(g)},{})))(zonderInleiding(${JSON.stringify(x)},${JSON.stringify(g)})))`,ctx);
  console.log((r===v?'✓':'✗')+' '+JSON.stringify(x)+' bij '+JSON.stringify(g)+' -> '+r); if(r!==v) process.exitCode=1 };
t('het is bezetting','bezetting',true); t('dat is filtreren','filtreren',true); t('het is de bezetting','bezetting',true); t('ik denk de Unie van Utrecht','de Unie van Utrecht',true);
t('Het is een afweging','afweging',true); t('dat heet democratie','democratie',true); t('het is','bezetting',false); t('het is niet bezetting','bezetting',false);
t('het is laat','het is laat',true); t('bots','bot',true); t('robots','robot',true); t('prompts','prompt',true); t('bommen','bom',true); t('boms','bom',false); t('pots','pot',false);
t('Germaan','Germanen',true); t('Romein','Romeinen',true); t('viking','Vikingen',true); t('Vikingen','Viking',true); t('Bataaf','Bataven',true); t('Batavier','Batavieren',true);
t('Romeins','Romeinen',false); t('Germ','Germanen',false); t('jagers-verzamelaars','jager-verzamelaar',true); t('Karels','Karel',false); t('Kelt','Kelten',true); t('Friezen','Fries',true); t('Geuzen','geus',true); t('Romeinen','Grieken',false);
