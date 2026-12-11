// Geschiedenis op Niveau © 2026 Op Niveau. Test van server/Code.gs zonder Google (nagebootste Sheet, zie gs-mock.js).
// Draai: node tools/servertest.js
const path=require('path');
const {maakServer}=require('./gs-mock.js');
const {ctx,bladen,props,cache,post}=maakServer(path.join(__dirname,'..','server','Code.gs'));
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };

props.DOCENT_CODE='geheim';
ctx.setup();
props.INSCHRIJFCODE='welkom-2026, KORT';
ok(!post({actie:'nieuw2',naam:'Zonder Code',klas:'klas 1 vwo'}).ok,'geen account zonder inschrijfcode');
ok(!post({actie:'nieuw2',inschrijfcode:'FOUT-1234',naam:'Foute Code',klas:'klas 1 vwo'}).ok,'geen account met verkeerde inschrijfcode');
ok(!post({actie:'nieuw2',inschrijfcode:'KORT',naam:'Korte Code',klas:'klas 1 vwo'}).ok,'te korte code telt niet');
const a=post({actie:'nieuw2',inschrijfcode:'WELKOM-2026',naam:'Anna Test',klas:'klas 1 vwo'}); ok(a.ok&&a.id&&a.sv>=3,'nieuw account + serverversie');
const b=post({actie:'nieuw2',inschrijfcode:'WELKOM-2026',naam:'Bram Test',klas:'klas 1 vwo'});
const nu=Date.now();
const st={ver:2,upd:nu,niv:7,max:7,tijd:60,aantal:3,goed:2,dom:{'7.P':{b:40,st:'oefenen',n:3,l:nu,u:nu}},fb:{},toetsen:[],dag:{},week:{}};
const ev=[{t:'fout',eid:'e1',niveau:7,domein:'S',leerdoel:'S7.x',opgave:'o1',type:'open',trede:3,gegeven:'1',juist:'2',zeker:true,misc:'Jaartal en eeuw door elkaar (1450 ligt in de 15e eeuw)'},
  {t:'item',eid:'i1',sj:'S7.x|open',ld:'S7.x',vorm:'open',niv:7,goed:false,sec:20},{t:'signaal',eid:'s1',soort:'vastgelopen',niveau:7}];
let r=post({actie:'sync2',id:a.id,code:a.code,staat:st,events:ev});
ok(r.ok&&r.verwerkt.length===3,'sync verwerkt 3 events');
ok(r.staat===null,'staat niet teruggestuurd als de server niets nieuws heeft');
ok(bladen.Foutenlog.getLastRow()===2&&bladen.Wachtrij.getLastRow()+bladen.Sjablonen.getLastRow()===3,'fout in Foutenlog, item in Wachtrij of Sjablonen');
r=post({actie:'sync2',id:a.id,code:a.code,staat:st,events:ev.map(e=>Object.assign({n:2},e))});
ok(r.ok&&r.verwerkt.length===3&&bladen.Foutenlog.getLastRow()===2,'opnieuw gestuurde events niet dubbel');
for(const k in cache) if(k.startsWith('ev')) delete cache[k];
r=post({actie:'sync2',id:a.id,code:a.code,staat:st,events:ev.map(e=>Object.assign({n:2},e))});
ok(bladen.Foutenlog.getLastRow()===2,'ook zonder cache niet dubbel (zoekt dan in het blad)');
// tweede iPad met andere voortgang: de server stuurt de samengevoegde staat terug
const st2=JSON.parse(JSON.stringify(st)); st2.upd=nu+5000; st2.dom['7.T']={b:55,st:'oefenen',n:4,l:nu,u:nu+5000}; delete st2.dom['7.P'];
r=post({actie:'sync2',id:a.id,code:a.code,staat:st2,events:[]});
ok(r.staat&&r.staat.dom['7.P']&&r.staat.dom['7.T']&&r.staat.code===a.code,'andere iPad: samengevoegde staat terug, met code');
ok(!JSON.parse(bladen.Data.rijen.slice(1).find(x=>x[0]===a.id).slice(2).join('')).code,'herstelcode niet in Data');
r=post({actie:'sync2',id:a.id,code:a.code,events:[]}); ok(r.ok&&r.staat===null,'sync zonder staat (alleen events)');
r=post({actie:'sync2',id:b.id,code:b.code,events:[]}); ok(r.vraagStaat,'zonder staat en zonder serverstaat: vraag om de staat');
r=post({actie:'sync2',id:b.id,code:b.code,staat:Object.assign({},st,{upd:nu}),events:[]});
ok(bladen.Data.getLastRow()===3,'tweede leerling eigen Data-rij');
ok(bladen.Voortgang.getLastRow()===4,'voortgang: 3 rijen (2 voor Anna, 1 voor Bram)');
r=post({actie:'sync2',id:a.id,code:'000000',staat:st,events:[]}); ok(!r.ok&&/herstelcode/.test(r.fout),'foute code geweigerd');
// rijcache blijft kloppen als er rijen verschuiven
bladen.Data.rijen.splice(1,0,['XX-0000',new Date(),'{}','','','']);
r=post({actie:'sync2',id:b.id,code:b.code,staat:Object.assign({},st,{upd:nu+9000,aantal:9}),events:[]});
ok(r.ok&&JSON.parse(bladen.Data.rijen.find(x=>x[0]===b.id).slice(2).join('')).aantal===9,'rijcache herstelt zich na verschoven rijen');
ok(JSON.parse(bladen.Data.rijen.find(x=>x[0]==='XX-0000').slice(2).join('')).aantal===undefined,'andere rij niet overschreven');
// docent
r=post({actie:'overzicht',docentcode:'fout'}); ok(!r.ok,'foute docentcode geweigerd');
r=post({actie:'overzicht',docentcode:'geheim',klas:'klas 1 vwo'}); if(process.env.DBG) console.log(JSON.stringify(r.topmiscVandaag),JSON.stringify(r.leerlingen.map(l=>l.Signalen)),JSON.stringify(bladen.Logboek.rijen));
ok(r.ok&&r.leerlingen.length===2&&r.topmiscVandaag&&r.topmiscVandaag.length===1&&r.leerlingen.find(l=>l['Leerling-ID']===a.id).Signalen.length>=1,'overzicht met terugblik van vandaag en signalen');
r=post({actie:'itemanalyse',docentcode:'geheim'}); ok(r.ok&&r.sjablonen.length===1&&r.sjablonen[0].Pogingen>=1&&bladen.Wachtrij.getLastRow()<=1,'wachtrij verwerkt in Sjablonen');
delete props.DOCENT_CODE; r=post({actie:'overzicht',docentcode:'VERANDER-MIJ'}); ok(!r.ok&&/docentcode/.test(r.fout),'zonder ingestelde docentcode geen toegang');
props.DOCENT_CODE='geheim';
// master-ontwikkelaarscode (scripteigenschap MASTER_CODE) opent het docentscherm ook, hoofdletters maken niet uit
r=post({actie:'overzicht',docentcode:'kompas-tulp-molen-1234'}); ok(!r.ok,'master-code zonder MASTER_CODE geeft geen toegang');
props.MASTER_CODE='kompas-tulp-molen-1234'; r=post({actie:'overzicht',docentcode:' Kompas-Tulp-Molen-1234 '}); ok(r.ok,'master-code opent het docentscherm');
props.MASTER_CODE='kort'; r=post({actie:'overzicht',docentcode:'kort'}); ok(!r.ok,'te korte MASTER_CODE wordt genegeerd'); delete props.MASTER_CODE;
ctx.belastingTest(); ctx.ruimTestOp();
ok(!bladen.Leerlingen.rijen.some(x=>x[1]==='Belasting Test')&&!bladen.Sjablonen.rijen.some(x=>/^TEST/.test(x[0])),'belastingtest opgeruimd');
// contactformulier
{ const goed={actie:'contact',app:'website',rol:'ouder',naam:'Petra de Vries',email:'petra@voorbeeld.nl',onderwerp:'Vraag',bericht:'Hoe meld ik mijn kind aan?',ms:9000,website:''};
  let c=post(goed); ok(c.ok&&bladen.Contact&&bladen.Contact.getLastRow()===2&&bladen.Contact.rijen[1][3]==='Petra de Vries','contactbericht komt in het tabblad Contact');
  ok(!post(Object.assign({},goed,{email:'geen-adres'})).ok,'contact: ongeldig e-mailadres geweigerd');
  ok(!post(Object.assign({},goed,{bericht:''})).ok,'contact: leeg bericht geweigerd');
  const n=bladen.Contact.getLastRow();
  ok(post(Object.assign({},goed,{website:'http://spam.example'})).ok&&bladen.Contact.getLastRow()===n,'contact: robot (verborgen veld) wordt stil genegeerd');
  ok(post(Object.assign({},goed,{ms:500})).ok&&bladen.Contact.getLastRow()===n,'contact: te snel ingevuld wordt stil genegeerd');
  post(Object.assign({},goed,{naam:'=HYPERLINK("x")',bericht:'=1+1 <script>alert(1)</script>',rol:'hacker'}));
  const r=bladen.Contact.rijen[bladen.Contact.getLastRow()-1]; ok(!/^[=+\-@]/.test(r[3])&&!/^[=+\-@]/.test(r[6])&&r[2]==='anders'&&!/</.test(r[3]),'contact: geen formules of HTML in de Sheet');
  for(let i=0;i<25;i++) post(goed); ok(!post(goed).ok,'contact: hooguit 20 berichten per 10 minuten');
}
console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle servertests geslaagd'); process.exit(fouten?1:0);
