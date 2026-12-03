// ===== Master-ontwikkelaarsinlog van Op Niveau (in alle apps precies hetzelfde bestand) =====
// Eén persoonlijke code die in elke app alles opent: alle niveaus en levels, alles bekijken, het docentscherm.
// - In de app staat alleen een PBKDF2-hash van de code (SHA-256, 310.000 rondes, eigen zout). De code zelf staat nergens.
// - Intypen kan in elk docent-inlogveld. Daarna blijft dit apparaat ontgrendeld (localStorage 'gs-master').
//   Alle apps op groefsema1984.github.io delen die opslag: één keer inloggen opent ze allemaal.
// - Leerlinggegevens blijven op de server beveiligd: daar staat dezelfde code als scripteigenschap MASTER_CODE.
// - Nieuwe code? node tools/masterhash.js "nieuwe code" en vervang GS_MASTER hieronder in elke app.
const GS_MASTER = { zout:'cd0ea45b5a7fc373660cf7e7f7a0a674', rondes:310000, hash:'7edf4482ebf8427da9021ae98b87919051721583c9256b03bd2612738a856c68' };
const GS_MASTER_KEY = 'gs-master';
const gsMasterNorm = c => String(c||'').trim().toLowerCase();
async function gsMasterCheck(code){
  try{
    const c=gsMasterNorm(code); if(!c||!(window.crypto&&crypto.subtle)) return false;
    const zout=new Uint8Array(GS_MASTER.zout.match(/../g).map(h=>parseInt(h,16)));
    const sleutel=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:zout,iterations:GS_MASTER.rondes},sleutel,256);
    return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('')===GS_MASTER.hash;
  }catch(e){ return false }
}
// code op dit apparaat (alleen gezet na een geslaagde controle)
const gsMasterCode = () => { try{ return localStorage.getItem(GS_MASTER_KEY)||'' }catch(e){ return '' } };
const gsMaster = () => !!gsMasterCode();
// controleert de code; klopt hij, dan wordt dit apparaat ontgrendeld en geeft hij true
async function gsMasterIn(code){
  if(!await gsMasterCheck(code)) return false;
  try{ localStorage.setItem(GS_MASTER_KEY,gsMasterNorm(code)) }catch(e){}
  return true;
}
// vergrendelt dit apparaat weer (in alle apps tegelijk)
function gsMasterUit(){ try{ localStorage.removeItem(GS_MASTER_KEY) }catch(e){} }

// Geschiedenis op Niveau © 2026 Op Niveau. Alle rechten voorbehouden. Zie LICENSE.
// ===== Geschiedenis op Niveau · kern: instellingen, hulpfuncties, staat, opslag en synchronisatie =====
// Zusje van Rekenen en Taal op Niveau: dezelfde opbouw (12 niveaus, domeinen, instaptoets, adaptief oefenen, niveautoets),
// maar met eigen opslag-sleutels, zodat de apps naast elkaar op hetzelfde apparaat (en dezelfde website) werken.
const TON_SERVER = "";   // de Google Apps Script web-app van Geschiedenis op Niveau (leeg = testmodus: alles blijft op het apparaat)
const DATA_ENDPOINT_URL = (typeof window!=="undefined"&&"TON_ENDPOINT" in window)?String(window.TON_ENDPOINT||""):TON_SERVER;   // window.TON_ENDPOINT='' geeft testmodus (alleen op dit apparaat)
const BOUW = '1ec2124ff1';
const APP_NAAM = 'Geschiedenis op Niveau';
// Groepen en klassen. Geschiedenis begint in groep 5 (daar beginnen de methodes met de tijdvakken) en loopt tot klas 3
// van het voortgezet onderwijs (de onderbouw, waar de kerndoelen mens en maatschappij gelden).
const GROEPEN = ['groep 5','groep 6','groep 7','groep 8'];
const SCHOOLTYPEN = [{id:'vmbo',jaren:3,start:8,doel:11},{id:'havo',jaren:3,start:8,doel:12},{id:'vwo',jaren:3,start:8,doel:12}];
const KLASSEN = GROEPEN.concat(...SCHOOLTYPEN.map(t=>Array.from({length:t.jaren},(_,i)=>`klas ${i+1} ${t.id}`)));
const VER = 2;                            // versie van de opgeslagen staat (zelfde nummering als de andere apps)
// Ontwikkelaarsmodus (ontgrendeld met de docentcode): eigen opslag, niets naar de server, telt niet mee in statistieken.
const DEV_VLAG='gesniveau-dev', DEV = (()=>{ try{ const v=localStorage.getItem(DEV_VLAG); return v==='1'||(v===null&&gsMaster()) }catch(e){ return false } })();   // master-inlog (master.js): standaard aan
const KEY = DEV ? 'gesniveau-dev-staat' : 'gesniveau-v1';
const OUTBOX = 'gesniveau-outbox';
const IDLE_MS = 90*1000;

// De niveaus volgen de volgorde waarin methodes de tien tijdvakken behandelen: op de basisschool de hele tijdlijn één
// keer op verhaalniveau (Niveau 1–8, met alle vijftig vensters van de Canon van Nederland), in de onderbouw nog een
// keer, dieper en met de kenmerkende aspecten (Niveau 9–12). ref = groep of klas waar het niveau bij hoort.
const NIVEAUS = [
  {n:1,ref:'Groep 5',titel:'De tijd in beeld',            sub:'Eeuwen en jaartallen, de tijdlijn, jagers en boeren'},
  {n:2,ref:'Groep 5',titel:'Romeinen en monniken',        sub:'Grieken en Romeinen, monniken en ridders, Karel de Grote'},
  {n:3,ref:'Groep 6',titel:'Steden en staten',            sub:'Handel, steden en de Hanze, Maria van Bourgondië'},
  {n:4,ref:'Groep 6',titel:'Ontdekkers en hervormers',    sub:'Erasmus, de Opstand en Willem van Oranje'},
  {n:5,ref:'Groep 7',titel:'De Gouden Eeuw',              sub:'Regenten en vorsten, VOC en WIC, de slavernij'},
  {n:6,ref:'Groep 7',titel:'Pruiken, revoluties en stoom', sub:'Patriotten, Napoleon, de Grondwet en de industrie'},
  {n:7,ref:'Groep 8',titel:'De wereldoorlogen',           sub:'Eerste en Tweede Wereldoorlog, Anne Frank, Indonesië'},
  {n:8,ref:'Groep 8',titel:'De hele tijdlijn',            sub:'Televisie en computer, alle vijftig canonvensters: klaar voor de brugklas'},
  {n:9,ref:'Klas 1',titel:'Prehistorie tot middeleeuwen', sub:'Tijdvak 1 tot en met 4 met de kenmerkende aspecten'},
  {n:10,ref:'Klas 2',titel:'De vroegmoderne tijd',        sub:'Tijdvak 5 tot en met 7: renaissance, Republiek, verlichting'},
  {n:11,ref:'Klas 3',titel:'De moderne tijd',             sub:'Tijdvak 8 tot en met 10: industrie, oorlog, dekolonisatie'},
  {n:12,ref:'Klas 3 havo/vwo',titel:'Alle tijdvakken',    sub:'De 49 kenmerkende aspecten door elkaar, periodiseren en redeneren'}
];
// Subdomeinen (onderdelen): het wiel op de domeinpagina heeft per onderdeel een ring per niveau.
// Tijdvakken, Canon en Begrippen zijn per tijdvak ingedeeld; Tijd, Bronnen en Verbanden per vaardigheid.
const TV_SUBS = [['tv1','1 Jagers en boeren'],['tv2','2 Grieken en Romeinen'],['tv3','3 Monniken en ridders'],['tv4','4 Steden en staten'],['tv5','5 Ontdekkers en hervormers'],
  ['tv6','6 Regenten en vorsten'],['tv7','7 Pruiken en revoluties'],['tv8','8 Burgers en stoommachines'],['tv9','9 Wereldoorlogen'],['tv10','10 Televisie en computer']].map(([id,naam])=>({id,naam}));
const SUBDOMEINEN = {
  T:[{id:'eeuwen',naam:'Eeuwen en jaartallen'},{id:'ordenen',naam:'Ordenen op de tijdlijn'},{id:'rekenen',naam:'Rekenen met tijd'},{id:'perioden',naam:'Perioden en indelingen'}],
  P:TV_SUBS, C:TV_SUBS, B:TV_SUBS,
  R:[{id:'inhoud',naam:'Wat vertelt de bron?'},{id:'maker',naam:'Maker en bedoeling'},{id:'betrouwbaar',naam:'Betrouwbaar en bruikbaar'}],
  V:[{id:'oorzaak',naam:'Oorzaak en gevolg'},{id:'verandering',naam:'Verandering en continuïteit'},{id:'nu',naam:'Het verleden in het heden'}]
};
// Startniveau van de instaptoets: groep 5 = Niveau 1, groep 6 = 3, groep 7 = 5, groep 8 = 7; klas 1 = 9, klas 2 = 10, klas 3 = 11.
// Het doelniveau: vmbo Niveau 11, havo en vwo Niveau 12.
function startNiveau(klas){ const k=String(klas||''); const g=k.match(/^groep (\d)/); if(g) return Math.max(1,Math.min(7,2*(+g[1]-5)+1));
  const m=k.match(/^klas (\d) (\w+)/); if(m){ const t=SCHOOLTYPEN.find(x=>x.id===m[2])||SCHOOLTYPEN[2]; return Math.min(t.doel,t.start+ +m[1]) } return 5 }
function doelNiveau(klas){ const m=String(klas||'').match(/^klas \d (\w+)/); return m?(SCHOOLTYPEN.find(x=>x.id===m[1])||{doel:12}).doel:12 }
const STARTNIVEAU_KLAS = Object.fromEntries(KLASSEN.map(k=>[k,startNiveau(k)]));
function migreer(st){ if(st&&typeof st==='object'&&!st.ver) st.ver=VER; return st }
const DOMEINEN = [
  {id:'T',naam:'Tijd',kort:'Tijd',k:'#1b8fb0',ic:'⏳'},
  {id:'P',naam:'Tijdvakken',kort:'Tijdvakken',k:'#f08a09',ic:'🏛️'},
  {id:'C',naam:'Canon van Nederland',kort:'Canon',k:'#d6453d',ic:'🖼️'},
  {id:'B',naam:'Begrippen',kort:'Begrippen',k:'#3f8f3a',ic:'💬'},
  {id:'R',naam:'Bronnen',kort:'Bronnen',k:'#7a5bd6',ic:'📜'},
  {id:'V',naam:'Verbanden',kort:'Verbanden',k:'#b8860b',ic:'🔗'}
];
const DOM = Object.fromEntries(DOMEINEN.map(d=>[d.id,d]));
const DREMPEL = 80;                       // beheersing waarbij een domein "Klaar voor de check" is
const MEDAILLES = [{n:'brons',e:'🥉',min:50},{n:'zilver',e:'🥈',min:80},{n:'goud',e:'🥇',min:95}];

// ---------- hulpfuncties ----------
const $ = (s,el=document)=>el.querySelector(s);
const $$ = (s,el=document)=>[...el.querySelectorAll(s)];
// Maakt alle teksten in een serverantwoord onschadelijk: tekens waarmee HTML of script te maken is, worden gelijkende leestekens.
// Zo kan een leerling via zijn naam, antwoord of opgeslagen voortgang nooit code laten draaien in het docentenscherm.
const ONTSMET={'<':'‹','>':'›','"':'”',"'":'’','`':'ˋ','&':'＆','\\':'∖'};
const ontsmet = x => typeof x==='string'?x.replace(/[<>"'`&\\]/g,c=>ONTSMET[c]):Array.isArray(x)?x.map(ontsmet)
  :x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[ontsmet(k),ontsmet(v)])):x;
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rondaf = (x,d=2)=>{ const f=Math.pow(10,d); return Math.round((x+Number.EPSILON*Math.sign(x||1))*f)/f };
const duiz = s => s.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
// getal in Nederlandse notatie: max d decimalen, geen overbodige nullen; duizendtallen met punt (vanaf 10.000)
function nl(x,d=4){
  if(typeof x!=='number'||!isFinite(x)) return String(x);
  const neg=x<0; let s=String(rondaf(Math.abs(x),d));
  if(/e/.test(s)) s=Math.abs(x).toFixed(d).replace(/0+$/,'').replace(/\.$/,'');
  let [h,dd]=s.split('.'); if(h.length>4) h=duiz(h);
  return (neg?'−':'')+h+(dd?','+dd:'');
}
const eur = (x,altijdCent=false) => { const c=Math.abs(rondaf(x,2)%1)>1e-9||altijdCent; const [h,d]=Math.abs(x).toFixed(2).split('.'); return '€ '+(x<0?'−':'')+(h.length>3?duiz(h):h)+(c?','+d:',-') };
const pct = x => nl(x,2)+'%';
function parseGetal(s){
  if(s==null) return NaN;
  s=String(s).trim().replace(/[−–]/g,'-');
  const gem=s.replace(/[€%]/g,'').trim().match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)\s*[a-zA-Z]*$/); // gemengd getal: 1 1/6
  if(gem) return (gem[1]?-1:1)*(Number(gem[2])+Number(gem[3])/Number(gem[4]));
  s=s.replace(/[€%\s]/g,'').replace(/[a-zA-Z²³\/]+$/,'');
  if(/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,'');
  s=s.replace(',','.');
  if(/^-?\d+\/\d+$/.test(s)){ const [a,b]=s.split('/'); return Number(a)/Number(b) }
  return s===''||!/^-?(\d+\.?\d*|\.\d+)$/.test(s)?NaN:Number(s);
}
const vandaag = ()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function weekId(d=new Date()){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const dn=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-dn);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return t.getUTCFullYear()+'-W'+String(Math.ceil(((t-y)/864e5+1)/7)).padStart(2,'0')}
const datumKort = t => t?new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short'}):'–';
const eid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

// ---------- seeded random (spiegelvragen = zelfde generator, andere seed) ----------
function RNG(seed){
  let a=seed>>>0||1;
  const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const r={ f,
    int:(lo,hi)=>lo+Math.floor(f()*(hi-lo+1)),
    pick:arr=>arr[Math.floor(f()*arr.length)],
    stap:(lo,hi,s)=>lo+s*Math.floor(f()*(Math.floor((hi-lo)/s)+1)),
    shuffle:arr=>shuffle(arr,f),
    naam:()=>r.pick(NAMEN), naam2:()=>{const a=r.pick(NAMEN);let b;do{b=r.pick(NAMEN)}while(b===a);return [a,b]},
    ja:(p=.5)=>f()<p
  };
  return r;
}
const NAMEN=['Sem','Noor','Daan','Aya','Milan','Sara','Mohammed','Lotte','Finn','Yara','Luuk','Emma','Bram','Fenna','Jayden','Zoë','Ravi','Lina','Thijs','Iris','Ilias','Julia','Mees','Nora','Jesse','Hanna','Ayoub','Sophie','Tim','Elif'];
const nieuweSeed = () => (Math.random()*2**31)>>>0;

// ---------- staat ----------
function nieuweStaat(){
  return { id:'', code:'', naam:'', klas:'', upd:0, aangemaakt:Date.now(),
    niv:0, max:0, plaatsing:null,            // niv 0 = nog geen instaptoets gemaakt
    ld:{}, dom:{}, fb:{}, toetsen:[], diplomas:{}, rec:[], recNiv:0,
    tijd:0, week:{}, dag:{}, aantal:0, goed:0, badges:[], th:'', ver:VER };
}
let S = null;

function laad(){
  const lees=k=>{ const r=localStorage.getItem(k); if(!r) return null; const o=JSON.parse(r); if(!o.ver) o.ver=1; return Object.assign(nieuweStaat(),o) };
  try{ S=lees(KEY) }catch(e){ S=null }
  if(!S){ try{ S=lees(KEY+'-reserve') }catch(e){} }
  if(S&&(S.ver||1)<VER){ try{ localStorage.setItem(KEY+'-v1-kopie',JSON.stringify(S)) }catch(e){} S=migreer(S); bewaar(false) }
}
function bewaar(sync=true){
  if(!S) return; S.upd=Date.now();
  try{ const oud=localStorage.getItem(KEY); if(oud) localStorage.setItem(KEY+'-reserve',oud); localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
  if(sync) planSync();
}

// ---------- samenvoegen (zelfde regels als server/Code.gs) ----------
const MAX_VELDEN = new Set(['tijd','aantal','goed','max']);
function merge(a,b,pad=''){
  if(a===undefined||a===null) return b; if(b===undefined||b===null) return a;
  if(Array.isArray(a)&&Array.isArray(b)){
    const ab=a.concat(b);
    if(ab.length&&ab.every(x=>x&&typeof x==='object'&&x.eid)){ const s=new Set(),u=[]; ab.forEach(x=>{if(!s.has(x.eid)){s.add(x.eid);u.push(x)}}); return u.sort((x,y)=>(x.tijd||0)-(y.tijd||0)) }
    if(ab.length&&ab.every(x=>typeof x==='string')){ const u=a.slice(); b.forEach(x=>{if(!u.includes(x))u.push(x)}); return u }
    return b;
  }
  if(typeof a==='object'&&typeof b==='object'){
    if('u' in a||'u' in b) return (a.u||0)>(b.u||0)?a:b;
    const o={}; for(const k of Object.keys(a).concat(Object.keys(b))) if(!(k in o)) o[k]=merge(a[k],b[k],pad+'.'+k); return o;
  }
  if(typeof a==='number'&&typeof b==='number'){ const v=pad.split('.').pop(); if(MAX_VELDEN.has(v)||pad.startsWith('.week.')||pad.startsWith('.dag.')) return Math.max(a,b) }
  return b;
}
function mergeStaat(p,q){ const [o,n]=(p.upd||0)<=(q.upd||0)?[p,q]:[q,p]; const m=merge(o,n); m.upd=Math.max(o.upd||0,n.upd||0); return m }

// ---------- events (fouten, toetsen) voor de Sheet ----------
function outbox(){ try{ return JSON.parse(localStorage.getItem(OUTBOX)||'[]') }catch(e){ return [] } }
function zetOutbox(l){ try{ localStorage.setItem(OUTBOX,JSON.stringify(l.slice(-800))) }catch(e){} }
function event(ev){ if(!S||demoModus||S.demo) return; ev.eid=ev.eid||eid(); ev.tijd=ev.tijd||Date.now(); const l=outbox(); l.push(ev); zetOutbox(l); planSync(4000,ev.t==='toets') }

// ---------- server ----------
const serverModus = ()=>!!DATA_ENDPOINT_URL||!!(S&&S.srv);   // S.srv: thuis met ouderaccount (gezin.js)
let syncStatus='lokaal', syncTimer=null, bezig=false, syncTijd=0, syncFout='', demoModus=DEV, syncPoging=0, syncMislukt=0, serverVersie=0;
// De app vraagt om deze versie van server/Code.gs. Is de server ouder, dan ziet de docent een melding in het docentenscherm.
const SERVER_MIN = 3;
// welke server: docentacties altijd naar de eigen server, leerlingacties naar die van het ouderaccount als dat gekoppeld is
function serverUrl(data){ if(data&&data.docentcode!==undefined) return DATA_ENDPOINT_URL; return (S&&S.srv)||DATA_ENDPOINT_URL }
async function api(actie,data,url){
  let r; try{ r=await fetch(url||serverUrl(data),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({actie},data))}) }
  catch(e){ throw new Error('Geen verbinding met de server ('+(e.message||e)+')') }
  const t=await r.text(); let j;
  try{ j=JSON.parse(t) }catch(e){ throw new Error('De server gaf geen geldig antwoord (HTTP '+r.status+'). Controleer de implementatie van Code.gs: '+t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,140)) }
  serverVersie=j.sv||1; if(!j.ok) throw new Error(j.fout||'Serverfout');
  // docentenscherm: gegevens die (deels) door leerlingen zijn ingevuld, kunnen nooit HTML of script worden
  return data&&data.docentcode!==undefined?ontsmet(j):j;
}
// Opslaan naar de server: hooguit eens per 45 seconden tijdens het oefenen (een hele klas tegelijk blijft zo binnen wat de
// server aankan), direct bij een toets, aan het eind van een ronde, als de app naar de achtergrond gaat of weer online komt.
// Een kleine willekeurige wachttijd voorkomt dat 30 iPads op exact hetzelfde moment versturen.
const SYNC_MIN_MS = 45000;
const SYNC_KEY = KEY+'-sync';
let syncGepland=0, syncNietVoor=0;
function planSync(ms=4000,dringend=false){
  if(!serverModus()||!S||!S.id||demoModus||S.demo) return;
  const nu=Date.now(); let wacht=ms; if(!dringend) wacht=Math.max(ms,SYNC_MIN_MS-(nu-syncPoging));
  wacht=Math.max(wacht,syncNietVoor-nu)+Math.floor(Math.random()*(dringend?800:3000));   // na een fout: eerst even wachten
  if(syncTimer&&syncGepland>nu&&syncGepland<=nu+wacht) return;                           // er staat al een eerdere opslag gepland
  clearTimeout(syncTimer); syncGepland=nu+wacht; syncTimer=setTimeout(()=>{ syncTimer=null; sync() },wacht);
}
function laatstVerstuurd(){ try{ return +localStorage.getItem(SYNC_KEY)||0 }catch(e){ return 0 } }
async function sync(){
  if(!serverModus()||!S||!S.id||bezig||demoModus||S.demo) return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false){ syncStatus='offline'; toonSync(); return }
  bezig=true; syncStatus='bezig'; syncPoging=Date.now(); toonSync();
  const alle=outbox(), evs=alle.slice(0,300); evs.forEach(e=>{ e.n=(e.n||0)+1 }); zetOutbox(alle);   // n > 1: al eens verstuurd
  const upd=S.upd, metStaat=upd!==laatstVerstuurd();
  try{
    // gezin: naam en groep beheert de ouder in het portaal; de stand van het abonnement hoort niet in de staat
    const uit=()=>S.gezin?Object.assign({},S,{naam:'',toegang:undefined}):S;
    let j=await api('sync2',Object.assign({id:S.id,code:S.code,events:evs},metStaat?{staat:uit()}:{}));
    if(j.vraagStaat) j=await api('sync2',{id:S.id,code:S.code,staat:uit(),events:[]});
    if(j.staat){ const bew={code:S.code,naam:S.naam,srv:S.srv,gezin:S.gezin,toegang:S.toegang}; S=mergeStaat(S,migreer(j.staat)); S.code=bew.code; if(bew.gezin) Object.assign(S,bew) }
    if(j.toegang&&typeof gezinStand==='function') gezinStand(j.toegang);
    const nietBewaard=j.toegang&&j.toegang.ok===false;   // gezin zonder lopend abonnement: de server bewaarde niets
    if(j.klasinst) S.klasinst=j.klasinst;
    const klaar=new Set(j.verwerkt||[]); zetOutbox(outbox().filter(e=>!klaar.has(e.eid)));
    // onthouden welke versie van de staat de server heeft; dan hoeft die de volgende keer niet opnieuw mee
    try{ localStorage.setItem(KEY,JSON.stringify(S)); if(!j.staat&&!nietBewaard&&S.upd===upd) localStorage.setItem(SYNC_KEY,String(upd)) }catch(e){}
    syncStatus='ok'; syncTijd=Date.now(); syncFout=''; syncMislukt=0; syncNietVoor=0;
    if(evs.length>=300&&outbox().length) setTimeout(()=>planSync(2000,true),0);   // er staat nog meer klaar
  }catch(e){
    syncStatus=navigator.onLine===false?'offline':'fout'; syncFout=String(e.message||e); syncMislukt++;
    const terug=Math.min(300000,30000*Math.pow(2,Math.min(4,syncMislukt-1)));   // 30 s, 1, 2, 4, 5 minuten
    syncNietVoor=Date.now()+terug; setTimeout(()=>planSync(terug,true),0);
  }
  bezig=false; toonSync();
}
function toonSync(){ const el=$('#syncStatus'); if(el) el.innerHTML=syncLabel() }
// oudste antwoord dat nog niet verstuurd is (voor de waarschuwing na een dag)
function oudsteNietVerstuurd(){ const l=outbox(); return l.length?Math.min(...l.map(e=>e.tijd||Date.now())):0 }
function syncLabel(){
  if(!serverModus()) return '<span class="sync">Testmodus: alleen op dit apparaat</span>';
  const n=outbox().length, oud=oudsteNietVerstuurd(), dag=oud&&Date.now()-oud>864e5;
  if(dag) return `<span class="sync fout" title="Maak verbinding met internet zodat je docent je werk ziet.">⚠ Werk sinds ${datumKort(oud)} nog niet verstuurd</span>`;
  if(syncStatus==='offline'||(typeof navigator!=='undefined'&&navigator.onLine===false)) return `<span class="sync offline" title="Alles wordt op deze iPad bewaard en verstuurd zodra er weer internet is.">Offline · je werk is veilig${n?` (${n} wacht)`:''}</span>`;
  if(syncStatus==='ok') return `<span class="sync ok">✓ Opgeslagen ${new Date(syncTijd).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})}</span>`;
  if(syncStatus==='fout') return `<span class="sync fout" title="${esc(syncFout)}">Niet verstuurd, probeert het straks opnieuw</span>`;
  if(syncStatus==='bezig') return '<span class="sync">Opslaan…</span>';
  return '<span class="sync">Op dit apparaat opgeslagen</span>';
}
window.addEventListener('offline',()=>{ syncStatus='offline'; toonSync(); try{ melding('Je bent offline. Je kunt gewoon doorwerken: alles wordt bewaard en later verstuurd.',5000) }catch(e){} });
window.addEventListener('online',()=>{ syncStatus='lokaal'; syncNietVoor=0; toonSync(); planSync(500,true) });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden'&&S&&S.id){ bewaar(false); clearTimeout(syncTimer); sync() } });

// ---------- oefentijd ----------
let laatsteTik=Date.now(), oefenActief=false;
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,()=>{laatsteTik=Date.now()},{passive:true}));
setInterval(()=>{
  if(!S||!S.id||!oefenActief||document.visibilityState!=='visible'||Date.now()-laatsteTik>IDLE_MS) return;
  S.tijd=(S.tijd||0)+15; const w=weekId(); S.week[w]=(S.week[w]||0)+15; const d=vandaag(); S.dag[d]=(S.dag[d]||0)+15;
  if(S.tijd%120===0) bewaar(); else { try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){} }
},15000);

/* Socialemediaknoppen Op Niveau: in de voettekst van elke site en app, in deze vaste volgorde.
   DIT IS DE ENIGE PLEK MET DE PROFIELLINKS. Dit bestand is in elke Op Niveau-repo precies hetzelfde:
   pas je een link aan, kopieer het bestand dan naar alle repo's (zie de README van op-niveau.nl).
   - TikTok: de gebruikersnaam kan pas na 31-12-2026 worden gewijzigd; pas daarna de link hieronder aan.
   - LinkedIn: er is nog geen bedrijfspagina. Zolang url leeg is, wordt het icoon niet getoond.
   Iconen: Simple Icons (CC0). Ze nemen de tekstkleur over (currentColor), dus de rustige kleur van de voettekst. */
var OP_NIVEAU_SOCIAAL = [
  { naam: 'Instagram', url: 'https://www.instagram.com/op_niveau.nl/',
    pad: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  { naam: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61597145458784',
    pad: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z' },
  { naam: 'TikTok', url: 'https://www.tiktok.com/@taalenrekenenopniveau',
    pad: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  { naam: 'LinkedIn', url: '',
    pad: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' }
];

/* De knoppen als HTML. Elke link opent in een nieuw tabblad; de naam staat in aria-label en title. */
function sociaalKnoppen() {
  var a = OP_NIVEAU_SOCIAAL.filter(function (s) { return s.url; }).map(function (s) {
    return '<a href="' + s.url + '" target="_blank" rel="noopener noreferrer" aria-label="Op Niveau op ' + s.naam + ' (opent in een nieuw tabblad)" title="' + s.naam + '">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + s.pad + '"/></svg></a>';
  }).join('');
  return a ? '<nav class="on-sociaal" aria-label="Op Niveau op sociale media">' + a + '</nav>' : '';
}

/* Statische pagina's: zet de knoppen in elk leeg element met data-sociaal. */
(function () {
  if (typeof document === 'undefined') return;
  function vul() {
    var el = document.querySelectorAll('[data-sociaal]');
    for (var i = 0; i < el.length; i++) if (!el[i].firstChild) el[i].outerHTML = sociaalKnoppen();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vul); else vul();
})();

// ===== Leerdoelen, opgaven maken, tonen en nakijken (taal) =====
// Een leerdoel heeft een generator gen(r) die met een seed een opgave kiest uit een vragenbank (woordenlijst,
// zinnen, teksten) of hem opbouwt met een regel (werkwoordspelling). Elke opgave, spiegelvraag en toetsvraag
// wordt daaruit gemaakt; tools/controleer.js maakt elk leerdoel honderden keren en controleert het resultaat.
//
// Velden van een leerdoel (alle optioneel behalve id, niv, dom, sub, naam, uitleg, gen, vraag):
//   opties(v)  → [[tekst, goed, feedback, denkfout]]       meerkeuze
//   antw(v)    → 'tekst'  (+ alt(v) → andere goede antwoorden, hoofd:true = hoofdletters tellen mee,
//                leesteken:true = leestekens tellen mee) open vraag; fouten(v) → [[fout antwoord, feedback, denkfout]]
//   stappen(v) → [[tekst met {?}, invulwaarde of null]]  uitgewerkt voorbeeld (fase 1) en invulstap (fase 2)
//   waarom     → {vraag, opties:[goed, fout, fout]}       checkvraag bij het uitgewerkte voorbeeld
//   sab(v)     → {intro, stappen:[zinnen], fout, juist, vraag, uitleg}   De Saboteur: zoek de foute zin en verbeter
//   volg(v)    → {vraag, delen:[in goede volgorde], ook:[[andere goede volgorde als indexen]]}
//   tik(v)     → {vraag, woorden:[...], goed:[indexen]}   tik de goede woorden in een zin
//   koppel(v,r)→ {vraag, paren:[[links, rechts]]}
//   v3(v)      → {vraag, goed, bijna, fout, kijkwijzer:[...]}   drie antwoorden vergelijken (schrijven)
//   tekst(v)   → leestekst (html) die boven de vraag staat
//   dictee(v)  → woord of zin die de app voorleest (dictee); de leerling schrijft het op
const LD = {}; const LDS = [];
function L(def){
  def.rm = false;
  def.verwar = def.verwar||[];
  if(LD[def.id]) throw new Error('Dubbel leerdoel '+def.id);
  LD[def.id]=def; LDS.push(def); return def;
}
const ldsVan = (niv,dom,sub) => LDS.filter(l=>l.niv===niv&&(!dom||l.dom===dom)&&(!sub||l.sub===sub));
// in de instaptoets en de niveautoets: geen leerdoelen die alleen voor oefenen zijn (luisteren: niet elke klas heeft koptelefoons)
const toetsLds = (niv,dom) => { const l=ldsVan(niv,dom).filter(x=>!x.oefen); return l.length?l:ldsVan(niv,dom) };
const subVan = (dom,id) => (SUBDOMEINEN[dom]||[]).find(s=>s.id===id)||{id,naam:id};
const eenheidVan = () => '';
const antwTekst = (ld,v,x=ld.antw?ld.antw(v):'') => String(x);
// stap in een uitwerking: [tekst, invulwaarde]
const st = (t,x=null) => [t,x];

// welke vraagvormen kan dit leerdoel op trede 3 (zelf doen)?
function vormen(ld){
  const v=[];
  if(ld.opties){ v.push('mc'); if(!ld.antw) v.push('mc') }
  if(ld.antw) v.push('open','open');
  if(ld.sab) v.push('sab'); if(ld.volg) v.push('volgorde'); if(ld.tik) v.push('tik','tik');
  if(ld.koppel) v.push('koppel','koppel'); if(ld.v3) v.push('v3'); if(ld.twee) v.push('twee','twee');
  return v;
}
// vormen waarvoor je niet hoeft te typen (jonge leerlingen beginnen hiermee)
const TIKVORMEN = ['mc','koppel','volgorde','tik','twee'];
// heeft deze opgave (v) wat de vorm nodig heeft? Bij geschiedenis hangt dat af van het soort vraag dat gen koos.
function vormKan(ld,v,vorm){
  try{
    if(vorm==='open') { const a=ld.antw?ld.antw(v):null; return a!=null&&String(a)!=='' }
    if(vorm==='volgorde') return !!(ld.volg&&ld.volg(v)); if(vorm==='sab') return !!(ld.sab&&ld.sab(v));
    if(vorm==='tik') return !!(ld.tik&&ld.tik(v)); if(vorm==='twee') return !!(ld.twee&&ld.twee(v));
  }catch(e){ return false }
  return true;
}

// ---------- tekst vergelijken ----------
const NORM_QUOTES = s => String(s==null?'':s).replace(/[’‘`´]/g,"'").replace(/[“”„]/g,'"');
function normTekst(s,ld={}){
  let t=NORM_QUOTES(s).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
  if(!ld.hoofd) t=t.toLowerCase();
  if(!ld.leesteken) t=t.replace(/[.!?;:,]+$/,'').trim();
  return t;
}
function tekstGelijk(x,goed,ld){ const a=normTekst(x,ld); return [].concat(goed).some(g=>a===normTekst(g,ld)) }
const zonderHtml = s => String(s==null?'':s).replace(/<[^>]+>/g,'');

// ---------- opgave maken ----------
// opt: {vorm, trede, seed, bron:'oefen'|'spiegel'|'herhaal'|'toets'|'instap'}
function maakItem(ldId,opt={}){
  const ld=LD[ldId]; let seed=opt.seed||nieuweSeed(); let r=RNG(seed); let v=ld.gen(r);
  const trede=opt.trede||3;
  let vorm=opt.vorm;
  if(!vorm){
    const blok=k=>typeof sjGeblokkeerd==='function'&&sjGeblokkeerd(ldId+'|'+k);
    if(trede===1&&ld.stappen&&!blok('faded1')) vorm='faded1';
    else if(trede<=2&&ld.stappen&&heeftInvulstap(ld,v)&&!blok('faded2')) vorm='faded2';
    else { let vs=vormen(ld); if(typeof sjabloonFilter==='function') vs=sjabloonFilter(ld,vs);
      // jonge leerlingen: eerst alleen vormen zonder typen (meerkeuze, koppelen, tijdlijn, aantikken), later ook typen
      if(typeof invoerStap==='function'&&invoerStap(ld)==='tik'){ const t=vs.filter(x=>TIKVORMEN.includes(x)); if(t.length) vs=t }
      vorm=vs[Math.floor(RNG(seed+7).f()*vs.length)] }
  }
  // past de gekozen vorm niet bij deze opgave (bijv. open bij een vraag zonder kort antwoord)? Dan een andere opgave van
  // hetzelfde leerdoel; lukt dat niet, dan meerkeuze.
  if(!['faded1','faded2'].includes(vorm)&&!vormKan(ld,v,vorm)){ let ok=false;
    for(let k=1;k<=12&&!ok;k++){ const s2=seed*31+k*977; const v2=ld.gen(RNG(s2)); if(vormKan(ld,v2,vorm)){ seed=s2; v=v2; ok=true } }
    if(!ok) vorm=ld.opties?'mc':(ld.antw?'open':vorm) }
  // uitleg bij een extra vorm (tijdlijn, wat klopt er niet, aantikken, combinatie) hoort bij die vorm
  if(v&&typeof v==='object'){ const x={volgorde:v.volg,sab:v.sab,tik:v.tik,twee:v.twee}[vorm]; if(x&&x.uitleg) v._u=x.uitleg }
  if(vorm==='faded2'&&!heeftInvulstap(ld,v)) vorm=ld.antw?'open':'mc';
  const it={ key:ldId+'#'+seed, ld:ldId, niv:ld.niv, dom:ld.dom, sub:ld.sub, seed, v, vorm, trede, bron:opt.bron||'oefen', rm:false, r:RNG(seed+99) };
  it.vraag = ld.vraag?ld.vraag(v,vorm):'';
  it.tekst = ld.tekst?ld.tekst(v):'';
  it.fig = ld.fig?ld.fig(v):'';
  it.dictee = ld.dictee?ld.dictee(v):'';
  if(ld.antw) it.antw = ld.antw(v);
  it.eenheid = '';
  if(vorm==='mc'){
    if(ld.opties) it.opties=it.r.shuffle(ld.opties(v).map(o=>({t:o[0],goed:!!o[1],fb:o[2]||'',tag:o[3]||''})));
    else { // meerkeuze uit het goede antwoord en de bekende fouten
      const f=(ld.fouten?ld.fouten(v):[]).filter(x=>!tekstGelijk(x[0],it.antw,ld));
      const uniek=[]; f.forEach(x=>{ if(!uniek.some(u=>normTekst(u[0],ld)===normTekst(x[0],ld))) uniek.push(x) });
      it.opties=it.r.shuffle([{t:esc(it.antw),goed:true}].concat(uniek.slice(0,3).map(x=>({t:esc(x[0]),goed:false,fb:x[1]||'',tag:x[2]||''}))));
    }
  }
  if(vorm==='faded1'||vorm==='faded2'){ it.stappen=ld.stappen(v) }
  if(vorm==='faded1'){ const w=ld.waarom?(typeof ld.waarom==='function'?ld.waarom(v):ld.waarom):foutAnalyseVraag(ld,v,it.r);
    it.check={vraag:w.vraag,opties:it.r.shuffle(w.opties.map((t,i)=>({t,goed:i===0})))} }
  if(vorm==='faded2'){ const kand=it.stappen.map((s,i)=>i).filter(i=>typeof it.stappen[i][1]==='string'&&it.stappen[i][1]!=='');
    const midden=kand.filter(i=>i<it.stappen.length-1);
    it.leeg=(midden.length&&it.r.f()<.6)?it.r.pick(midden):kand[kand.length-1] }
  if(vorm==='volgorde'){ const g=ld.volg(v); it.vvraag=g.vraag; it.stappen=g.delen.map(d=>[d]); it.ook=g.ook||[];
    it.volg=it.r.shuffle(it.stappen.map((s,i)=>i)); if(it.volg.every((x,i)=>x===i)) it.volg.reverse() }
  if(vorm==='sab') it.sab=ld.sab(v);
  if(vorm==='tik') it.tik=ld.tik(v);
  if(vorm==='koppel'){ const k=ld.koppel(v,it.r); it.kvraag=k.vraag; it.paren=k.paren; it.rechts=it.r.shuffle(k.paren.map((p,i)=>i)) }
  if(vorm==='v3'){ const k=ld.v3(v); it.v3=k; it.v3volg=it.r.shuffle([0,1,2]) }
  if(vorm==='twee'){ const t=ld.twee(v); it.twee={intro:t.intro,delen:t.delen.map(d=>({vraag:d.vraag,opties:it.r.shuffle([{t:d.goed,goed:true}].concat(d.fout.map(f=>({t:f,goed:false}))))}))} }
  return it;
}
function heeftInvulstap(ld,v){ try{ return !!ld.stappen&&ld.stappen(v).some(s=>typeof s[1]==='string'&&s[1]!=='') }catch(e){ return false } }
const spiegelVan = (it,bron='spiegel') => maakItem(it.ld,{trede:3,vorm:LD[it.ld].antw?'open':(LD[it.ld].opties?'mc':null),bron});

// ---------- tonen ----------
const TREDE_LABEL={faded1:'Voorbeeld',faded2:'Invuloefening',open:'Vul in',mc:'Kies het goede antwoord',sab:'Wat klopt er niet?',volgorde:'Zet op de tijdlijn',koppel:'Koppel',v3:'Drie antwoorden vergelijken',tik:'Tik de goede zinnen aan',twee:'Twee vragen, één bron'};
// Contrast bij het uitgewerkte voorbeeld: naast de goede vorm ook de meest gemaakte fout laten zien.
function contrastHtml(it){
  try{ const ld=LD[it.ld]; if(!ld.fouten||it.antw==null) return ''; const f=ld.fouten(it.v).find(x=>x&&x[1]&&!tekstGelijk(x[0],it.antw,ld)); if(!f) return '';
    return `<div class="contrast"><span class="eyebrow">Zo gaat het vaak mis</span><p>Iemand anders schrijft <b>${esc(f[0])}</b>. ${f[1]}</p></div>` }catch(e){ return '' }
}
function invoerVak(id,extra=''){
  return `<div class="reken taalin"><input type="text" id="${id}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Jouw antwoord" ${extra}></div>`;
}
const tekstBlok = it => it.tekst?`<div class="leestekst" tabindex="0">${it.tekst}</div>`:'';
const dicteeKnop = it => it.dictee?`<button type="button" class="knop zacht dicteeknop" onclick="spreekDictee()">🔊 ${it.dom==='L'?'Luister (nog een keer)':'Luister nog een keer'}</button>`:'';
function itemHtml(it){
  const ld=LD[it.ld]; let h='';
  const vraag=`${tekstBlok(it)}<div class="vraag">${it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}${dicteeKnop(it)}`;
  switch(it.vorm){
    case 'open': h=vraag+invoerVak('antw'); break;
    case 'mc':
      h=vraag+`<div class="opties">${it.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${'ABCDEF'[i]}</span><span>${o.t}</span></button>`).join('')}</div>`;
      break;
    case 'faded1':
      h=`<div class="uitlegblok"><span class="eyebrow">Zo werkt het</span><p>${ld.uitleg}</p></div>`+vraag+
        `<ol class="stappen">${it.stappen.map(s=>`<li>${vulIn(s)}</li>`).join('')}</ol>`+contrastHtml(it)+
        `<div class="checkvraag"><b>Checkvraag:</b> ${esc(it.check.vraag)}</div><div class="opties">${it.check.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${'ABC'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`;
      break;
    case 'faded2':
      h=vraag+`<ol class="stappen">${it.stappen.map((s,i)=>i===it.leeg?`<li class="leegstap">${s[0].replace(/\{\?\}/,'<b>…</b>')}<div style="margin-top:8px">${invoerVak('antw')}</div></li>`:`<li>${vulIn(s)}</li>`).join('')}</ol><p class="zacht klein">Vul de lege stap in.</p>`;
      break;
    case 'sab':
      h=`${tekstBlok(it)}<div class="vraag">${it.sab.intro||it.vraag}</div><p class="zacht">Eén zin klopt niet. Tik op die zin en typ daarna hoe het wel moet.</p>`+
        `<div class="sabstappen">${it.sab.stappen.map((s,i)=>`<button class="sabstap" data-i="${i}" onclick="kiesSab(${i})"><span class="nr">${i+1}</span><span>${s}</span></button>`).join('')}</div>`+
        `<div id="sabverb" hidden><label class="label">${esc(it.sab.vraag||'Hoe moet het wel?')}</label>${invoerVak('antw')}</div>`;
      break;
    case 'volgorde':
      h=`${tekstBlok(it)}<div class="vraag">${it.vvraag||it.vraag}</div><p class="zacht">Tik ze aan in de goede volgorde: eerst het oudste.</p><div class="volgorde" id="volgBron">${it.volg.map(i=>`<button class="vstap" data-i="${i}" onclick="tikVolg(${i})">${it.stappen[i][0]}</button>`).join('')}</div><div class="tijdlijnvak"><span class="tlvan">oud</span><ol class="stappen tlvolg" id="volgDoel"></ol><span class="tltot">nieuw</span></div><button class="knop zacht klein" onclick="wisVolg()">Opnieuw</button>`;
      break;
    case 'twee':
      h=`<div class="vraag">${it.twee.intro}</div>`+it.twee.delen.map((d,k)=>`<div class="tweedeel"><p class="tweevraag"><span class="tweenr">${k+1}</span>${d.vraag}</p><div class="opties">${d.opties.map((o,i)=>`<button class="optie o2" data-d="${k}" data-i="${i}" onclick="kiesTwee(${k},${i})"><span class="l">${'ABCD'[i]}</span><span>${o.t}</span></button>`).join('')}</div></div>`).join('');
      break;
    case 'tik':
      h=`${tekstBlok(it)}<div class="vraag">${it.tik.vraag}</div><div class="tikzin${it.tik.zinnen?' tikzinnen':''}">${it.tik.woorden.map((w,i)=>`<button type="button" class="tikwoord" data-i="${i}" onclick="tikWoord(${i})">${esc(w)}</button>`).join(' ')}</div><p class="zacht klein">${it.tik.zinnen?'Tik alle zinnen aan die erbij horen. Het kunnen er meer zijn. Nog een keer tikken = weghalen.':it.tik.goed.length>1?'Tik alle woorden aan die erbij horen. Nog een keer tikken = weghalen.':'Tik het woord aan. Nog een keer tikken = weghalen.'}</p>`;
      break;
    case 'koppel':
      h=`${tekstBlok(it)}<div class="vraag">${it.kvraag}</div><p class="zacht">Tik links, dan rechts om een paar te maken.</p><div class="koppelgrid"><div>${it.paren.map((p,i)=>`<button class="kp links" data-i="${i}" onclick="tikKop('l',${i})">${p[0]}</button>`).join('')}</div><div>${it.rechts.map(i=>`<button class="kp rechts" data-i="${i}" onclick="tikKop('r',${i})">${it.paren[i][1]}</button>`).join('')}</div></div>`;
      break;
    case 'v3':
      h=`${tekstBlok(it)}<div class="vraag">${it.v3.vraag}</div><label class="label">Stap 1 · Schrijf eerst zelf je antwoord</label><textarea id="eigen" rows="3" placeholder="Mijn antwoord…" autocapitalize="sentences"></textarea><div id="v3deel2" hidden></div>`;
      break;
  }
  return h;
}
const vulIn = s => String(s[0]).replace(/\{\?\}/,s[1]!=null?`<b>${esc(s[1])}</b>`:'');

// ---------- interactie per vorm (houdt de keuze bij in Q) ----------
let Q=null;
function kiesOptie(i){ if(Q.klaar) return; Q.keuze=i; $$('.optie').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)) }
function kiesSab(i){ if(Q.klaar) return; Q.sabStap=i; $$('.sabstap').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)); const v=$('#sabverb'); v.hidden=false; setTimeout(()=>$('#antw').focus(),50) }
function tikVolg(i){ if(Q.klaar) return; Q.volg=Q.volg||[]; if(Q.volg.includes(i)) return; Q.volg.push(i); $(`.vstap[data-i="${i}"]`).disabled=true; $('#volgDoel').insertAdjacentHTML('beforeend',`<li>${Q.it.stappen[i][0]}</li>`) }
function wisVolg(){ if(Q.klaar) return; Q.volg=[]; $$('.vstap').forEach(b=>b.disabled=false); $('#volgDoel').innerHTML='' }
function kiesTwee(d,i){ if(Q.klaar) return; Q.twee=Q.twee||[]; Q.twee[d]=i; $$(`.o2[data-d="${d}"]`).forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)) }
// Wie ben ik?: de volgende hint laten zien (minder hints nodig = knapper)
function volgendeHint(b){ const l=b.closest('.hintblok'); const v=l.querySelector('li[hidden]'); if(v) v.hidden=false; const n=l.querySelectorAll('li:not([hidden])').length; if(Q) Q.hints=n;
  if(!l.querySelector('li[hidden]')) b.remove(); else b.textContent='Nog een hint ('+n+' van '+l.querySelectorAll('li').length+')' }
function tikWoord(i){ if(Q.klaar) return; Q.tik=Q.tik||[]; const j=Q.tik.indexOf(i);
  if(j>=0) Q.tik.splice(j,1); else { if(Q.it.tik.goed.length===1&&!Q.it.tik.zinnen) Q.tik=[]; Q.tik.push(i) }
  $$('.tikwoord').forEach(b=>b.classList.toggle('kies',Q.tik.includes(+b.dataset.i))) }
function tikKop(kant,i){
  if(Q.klaar) return; Q.paar=Q.paar||{};
  if(kant==='l'){ Q.links=i; $$('.kp.links').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)); return }
  if(Q.links==null) return;
  for(const k in Q.paar) if(Q.paar[k]===i) delete Q.paar[k];
  Q.paar[Q.links]=i; Q.links=null; tekenKoppel();
}
function tekenKoppel(){
  const kl=['#f08a09','#1b8fb0','#3f8f3a','#7a5bd6','#d6453d','#c49a00'];
  $$('.kp').forEach(b=>{b.style.borderColor='';b.classList.remove('kies');b.querySelector('.kb')?.remove()});
  Object.entries(Q.paar).forEach(([l,r])=>{ const c=kl[+l%kl.length]; const bl=$(`.kp.links[data-i="${l}"]`), br=$(`.kp.rechts[data-i="${r}"]`); [bl,br].forEach(b=>{b.style.borderColor=c;b.insertAdjacentHTML('afterbegin',`<i class="kb" style="background:${c}"></i>`)}) });
}

// is er iets ingevuld? (voordat Zeker/Gok werkt)
function heeftAntwoord(){
  const it=Q.it;
  switch(it.vorm){
    case 'mc': case 'faded1': return Q.keuze!=null;
    case 'open': case 'faded2': return $('#antw').value.trim()!=='';
    case 'sab': return Q.sabStap!=null && $('#antw').value.trim()!=='';
    case 'volgorde': return (Q.volg||[]).length===it.stappen.length;
    case 'tik': return (Q.tik||[]).length>0;
    case 'koppel': return Object.keys(Q.paar||{}).length===it.paren.length;
    case 'twee': return (Q.twee||[]).filter(x=>x!=null).length===it.twee.delen.length;
    case 'v3': return true;
  }
  return true;
}
const zelfde = (a,b) => a===b;

// nakijken → {goed, gegeven, juist, fb (html), mis (denkfout)}
function nakijk(){
  const it=Q.it, ld=LD[it.ld]; let goed=false, gegeven='', fb='', mis='', juist='';
  switch(it.vorm){
    case 'open': {
      gegeven=$('#antw').value.trim(); const alle=[it.antw].concat(ld.alt?ld.alt(it.v):[]);
      goed=tekstGelijk(gegeven,alle,ld); juist=it.antw;
      if(!goed&&ld.fouten){ const m=ld.fouten(it.v).find(f=>tekstGelijk(gegeven,f[0],ld)); if(m){ fb=m[1]; mis=m[2]||'misconceptie' } }
      if(!goed&&!fb&&normTekst(gegeven,Object.assign({},ld,{hoofd:false}))===normTekst(it.antw,Object.assign({},ld,{hoofd:false}))) fb='Bijna: let op de hoofdletter.';
      // namen en begrippen (geschiedenis): één tikfout mag, zolang het geen getal is; we laten wel de goede spelling zien
      if(!goed&&ld.tikfout&&!/\d/.test(gegeven)&&normTekst(gegeven).length>=5&&alle.some(a=>bijnaGoed(gegeven,a))){ goed=true; fb=`Goed! Let op de spelling: <b>${esc(it.antw)}</b>.`; Q.spelling=true }
      if(!goed&&!fb&&bijnaGoed(gegeven,it.antw)) fb='Je zit er dichtbij. Kijk letter voor letter.';
      break; }
    case 'mc': case 'faded1': {
      const l=it.vorm==='mc'?it.opties:it.check.opties; const o=l[Q.keuze]; goed=o.goed; gegeven=zonderHtml(o.t);
      if(!goed){ fb=o.fb||''; mis=o.tag||(o.fb?'misconceptie':'') }
      $$('.optie').forEach((b,i)=>{ if(l[i].goed) b.classList.add('goed'); else if(i===Q.keuze) b.classList.add('fout') });
      juist=zonderHtml(l.find(o=>o.goed).t);
      break; }
    case 'faded2': {
      const s=it.stappen[it.leeg]; gegeven=$('#antw').value.trim(); goed=tekstGelijk(gegeven,s[1],ld); juist=s[1];
      if(!goed) fb=`In deze stap hoort <b>${esc(s[1])}</b>.`;
      break; }
    case 'sab': {
      const sb=it.sab; gegeven='zin '+(Q.sabStap+1)+': '+$('#antw').value.trim(); const stapGoed=Q.sabStap===sb.fout;
      const getypt=$('#antw').value, valGoed=tekstGelijk(getypt,[sb.juist].concat(sb.alt||[]),Object.assign({},ld,{hoofd:false}))||(sb.vrij&&getypt.trim().length>2&&normTekst(getypt,{})!==normTekst(sb.fw,{})&&!normTekst(sb.fw,{}).includes(normTekst(getypt,{})));
      goed=stapGoed&&valGoed; juist=sb.juist;
      $$('.sabstap').forEach((b,i)=>{ if(i===sb.fout) b.classList.add('goed'); else if(i===Q.sabStap) b.classList.add('fout') });
      if(!stapGoed) fb=`De fout zit in zin ${sb.fout+1}. ${sb.uitleg}`;
      else if(!valGoed) fb=`Goed gezien: zin ${sb.fout+1} is fout. ${sb.uitleg} Maar je verbetering klopt nog niet.`;
      else fb=sb.uitleg+(sb.vrij?` Een mogelijke verbetering: <b>${esc(sb.juist)}</b>.`:'');
      if(!goed) mis=sb.tag||'';
      break; }
    case 'volgorde': {
      const ok=[it.stappen.map((s,i)=>i)].concat(it.ook||[]); goed=ok.some(o=>o.length===Q.volg.length&&o.every((x,i)=>x===Q.volg[i]));
      gegeven=Q.volg.map(x=>zonderHtml(it.stappen[x][0])).join(' / '); juist=it.stappen.map(s=>zonderHtml(s[0])).join(' / ');
      if(!goed) fb='De goede volgorde staat hieronder.';
      break; }
    case 'tik': {
      const g=it.tik.goed.slice().sort((a,b)=>a-b), k=(Q.tik||[]).slice().sort((a,b)=>a-b);
      goed=g.length===k.length&&g.every((x,i)=>x===k[i]);
      gegeven=k.map(i=>it.tik.woorden[i]).join(' '); juist=g.map(i=>it.tik.woorden[i]).join(' ');
      $$('.tikwoord').forEach(b=>{ const i=+b.dataset.i; if(g.includes(i)) b.classList.add('goed'); else if(k.includes(i)) b.classList.add('fout') });
      if(!goed) fb=it.tik.uitleg||'';
      if(!goed) mis=it.tik.tag||'';
      break; }
    case 'twee': {
      const ok=it.twee.delen.map((d,k)=>d.opties[Q.twee[k]].goed); goed=ok.every(Boolean);
      gegeven=it.twee.delen.map((d,k)=>zonderHtml(d.opties[Q.twee[k]].t)).join(' / '); juist=it.twee.delen.map(d=>zonderHtml(d.opties.find(o=>o.goed).t)).join(' / ');
      $$('.o2').forEach(b=>{ const d=+b.dataset.d,i=+b.dataset.i; if(it.twee.delen[d].opties[i].goed) b.classList.add('goed'); else if(Q.twee[d]===i) b.classList.add('fout') });
      if(!goed) fb=ok[0]&&!ok[1]?'Vraag 1 had je goed, vraag 2 nog niet.':!ok[0]&&ok[1]?'Vraag 2 had je goed, vraag 1 nog niet.':'Allebei nog niet goed.';
      break; }
    case 'koppel': {
      goed=it.paren.every((p,i)=>Q.paar[i]===i); gegeven=Object.entries(Q.paar).map(([l,r])=>zonderHtml(it.paren[l][0])+' = '+zonderHtml(it.paren[r][1])).join('; ');
      $$('.kp.links').forEach(b=>{ const i=+b.dataset.i; b.classList.add(Q.paar[i]===i?'goed':'fout') });
      juist=it.paren.map(p=>zonderHtml(p[0])+' = '+zonderHtml(p[1])).join('; ');
      if(!goed) fb='Goede paren: '+it.paren.map(p=>`${p[0]} ↔ ${p[1]}`).join(' · ');
      break; }
  }
  return {goed,gegeven,juist:zonderHtml(juist),fb,mis,spelling:!!Q.spelling,hints:Q.hints||0};
}
// één letter anders, erbij of eraf (tikfout of klein spellingprobleem)
function bijnaGoed(a,b){ a=normTekst(a); b=normTekst(b); if(!a||!b||Math.abs(a.length-b.length)>1||a===b) return false;
  let i=0; while(i<a.length&&a[i]===b[i]) i++; return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)
    ||(a.length===b.length&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)) }   // twee letters omgedraaid

// uitwerking van een opgave en andere uitleg
function uitwerkingHtml(it){
  const ld=LD[it.ld];
  if(it.vorm==='sab') return it.sab.goed?`<ol class="stappen klein">${it.sab.goed.map(s=>`<li>${s}</li>`).join('')}</ol>`:'';
  if(it.vorm==='volgorde') return `<ol class="stappen klein">${it.stappen.map(s=>`<li>${s[0]}</li>`).join('')}</ol>`;
  if(!ld.stappen) return '';
  return `<ol class="stappen klein">${ld.stappen(it.v).map(s=>`<li>${vulIn(s)}</li>`).join('')}</ol>`;
}
function vormModel(){ return '' }
function modelHtml(){ return '' }
function andersHtml(it){
  const ld=LD[it.ld]; if(!ld.anders) return `<p>${ld.uitleg}</p>`;
  const a=ld.anders(it.v); return `<p>${typeof a==='string'?a:a.tekst}</p>`;
}
// Zelfuitleg bij het uitgewerkte voorbeeld: "Iemand schrijft X. Welke fout is dat?" (uit fouten(v) van het leerdoel)
function foutAnalyseVraag(ld,v,r){
  let f=[]; try{ f=(ld.fouten?ld.fouten(v):[]).filter(x=>x&&zonderHtml(x[1]).trim()) }catch(e){}
  const juist=ld.antw?ld.antw(v):null;
  f=f.filter((x,i)=>!tekstGelijk(x[0],juist,ld)&&f.findIndex(y=>zonderHtml(y[1])===zonderHtml(x[1]))===i);
  if(!f.length) return {vraag:'Wat is het belangrijkste om te onthouden?',opties:[zonderHtml(ld.uitleg).split('. ')[0].slice(0,140)+'.','Je kiest het woord dat het mooist klinkt.','Je schrijft het op zoals je het hoort.']};
  const k=r.pick(f); const andere=f.filter(x=>x!==k).map(x=>zonderHtml(x[1]));
  const vul=['Er gaat niets mis: zo mag het ook.','Het is alleen een tikfout, de regel klopt wel.','Het woord is te lang, daarom is het fout.'];
  return {vraag:`Stel: iemand schrijft "${zonderHtml(k[0])}". Wat gaat er dan mis?`,opties:[zonderHtml(k[1])].concat(andere.slice(0,2)).concat(vul).slice(0,3)};
}
// dictee: het woord of de zin laten horen (zonder het in beeld te zetten)
function spreekDictee(){ try{ if(Q&&Q.it&&Q.it.dictee) spreek(Q.it.dictee) }catch(e){} }

// ===== Adaptieve engine: beheersing, treden, foutenbank (spaced repetition), vraagkeuze en niveau omhoog/omlaag =====
// Gewichten van de beheersing (lopend gemiddelde). Een fout weegt iets minder zwaar dan vroeger (.40/.30), zodat één
// misser een beheerst leerdoel niet meteen van 80% naar 48% gooit (nu 56%). Een goed antwoord bij meerkeuze telt
// voor 60%: daar zit 25% gokkans in. Een goed antwoord na een hint telt als een invulsom.
const GEWICHT = { t3zg:.30, t3zf:.30, t3gg:.20, t3gf:.25, t2g:.15, t2f:.15, t1g:.05, t1f:.08, spg:.15, spf:.25, hint:.10 };
const MC_FACTOR = .6;
// Taal: een goed antwoord bij meerkeuze telt voor 60% als het leerdoel ook een open vorm heeft (zelf schrijven is het doel).
// Leesvragen zijn altijd meerkeuze (zoals in de doorstroomtoets): die tellen volledig.
const AUTO_SEC = 5;                      // binnen 5 seconden goed (incl. tikken of typen op de iPad) = geautomatiseerd
// Leerdoelen met een open vorm gelden pas als beheerst (80%) na minstens één goed open antwoord. Alleen voor
// leerdoelen die na deze versie voor het eerst geoefend worden (og===0), zodat bestaande voortgang niet zakt.
const heeftOpen = ld => !!(ld&&ld.antw&&!ld.opties);
const ldS = id => S.ld[id] || {b:0,n:0,tr:0,rij:0,frij:0,l:0,u:0};
const domKey = (n,d) => n+'.'+d;

// beheersing van een domein op een niveau = gemiddelde van de leerdoelen (niet geoefend = 0)
const telMee = x => !x.sinds || (S&&S.aangemaakt&&S.aangemaakt>=x.sinds) || ldS(x.id).n>0;   // uitbreiding: ongeoefende nieuwe leerdoelen tellen bij oudere accounts nog niet mee
function domB(n,d){ const l=ldsVan(n,d).filter(telMee); if(!l.length) return 0; return Math.round(l.reduce((s,x)=>s+ldS(x.id).b,0)/l.length) }
function subB(n,d,sub){ const l=ldsVan(n,d,sub).filter(telMee); if(!l.length) return null; return Math.round(l.reduce((s,x)=>s+ldS(x.id).b,0)/l.length) }
function nivB(n){ return Math.round(DOMEINEN.reduce((s,d)=>s+domB(n,d.id),0)/4) }
const medaille = b => [...MEDAILLES].reverse().find(m=>b>=m.min)||null;
function domStatus(n,d){
  if(S.diplomas[n]) return 'beheerst';
  const b=domB(n,d); const x=S.dom[domKey(n,d)]||{};
  if(x.herk&&b<DREMPEL) return 'herkansing';
  return b>=DREMPEL?'check':'oefenen';
}
const toetsOpen = n => DOMEINEN.every(d=>domB(n,d.id)>=DREMPEL) && !S.diplomas[n] && (!S.klasinst||S.klasinst.toetsVrij!==false);
// aandachtspunten: zwakste onderdelen van een domein op het huidige niveau
function aandachtspunten(n,d,max=3){
  return (SUBDOMEINEN[d]||[]).map(s=>({s,b:subB(n,d,s.id)})).filter(x=>x.b!==null&&x.b<DREMPEL).sort((a,b)=>a.b-b.b).slice(0,max);
}

// ---------- verwerken van een antwoord ----------
// res: {goed, zeker(bool|null), gegeven, juist, mis, fouttype}
function verwerk(it,res){
  const ld=LD[it.ld]; const x=Object.assign({},ldS(it.ld)); const nu=Date.now();
  const zelfstandig = it.trede===3 && it.bron!=='instap-oefen';
  // 1. beheersing
  let w;
  if(it.bron==='spiegel') w=res.goed?GEWICHT.spg:GEWICHT.spf;
  else if(it.trede===1) w=res.goed?GEWICHT.t1g:GEWICHT.t1f;
  else if(it.trede===2) w=res.goed?GEWICHT.t2g:GEWICHT.t2f;
  else if(res.metHint) w=res.goed?GEWICHT.hint:GEWICHT.t3gf;
  else if(res.zeker===false) w=res.goed?GEWICHT.t3gg:GEWICHT.t3gf;
  else w=res.goed?GEWICHT.t3zg:GEWICHT.t3zf;
  if(it.trede===1&&!res.goed) w=0;                 // checkvraag fout: geen straf, wel extra uitleg
  if(res.goed&&it.vorm==='mc'&&it.trede===3&&ld.antw) w*=MC_FACTOR;   // er bestaat ook een open vorm: meerkeuze telt minder   // gokkans
  if(x.n===0&&x.og===undefined) x.og=0;
  if(res.goed&&!res.metHint&&it.trede===3&&['open','sab','tik','volgorde'].includes(it.vorm)) x.og=(x.og||0)+1;
  x.b = rondaf(x.b + w*((res.goed?100:0)-x.b),1);
  if(x.og===0&&heeftOpen(ld)&&x.b>=DREMPEL) x.b=DREMPEL-1;
  // tempo bij automatiseren (tafels, sommen tot 20): lopend gemiddelde van de tijd bij goede antwoorden, los van de beheersing
  if(ld.auto&&res.goed&&!res.metHint&&it.trede===3&&Q&&Q.t0){ const sec=Math.min(60,(Date.now()-Q.t0)/1000); x.tempo=x.tempo?rondaf(.7*x.tempo+.3*sec,1):rondaf(sec,1); x.snel=(x.snel||0)+(sec<=AUTO_SEC?1:0) }
  if(zelfstandig||it.bron==='spiegel') x.n++;
  // itemanalyse: eerste zelfstandige pogingen (geen herhaling/spiegel) → p-waarde per leerdoel voor de docent
  if(it.trede===3&&!['spiegel','herhaal','instap','onderhoud'].includes(it.bron)){ x.p3=(x.p3||0)+1; if(res.goed) x.g3=(x.g3||0)+1; else if(res.zeker===true) x.zf3=(x.zf3||0)+1 }
  // 2. treden (faded examples)
  if(it.bron==='spiegel'){ if(!res.goed) x.tr=Math.min(x.tr||3,2) }
  else if(x.tr===0){ x.tr = res.goed ? (res.zeker!==false?3:2) : 1 }      // instapvraag van een nieuw leerdoel
  else if(it.trede===1){ x.tr=2 }
  else if(it.trede===2){ if(res.goed){ x.tr=3; x.frij=0 } else { x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=1; x.frij=0 } } }
  else if(res.metHint){ x.rij=0; if(!res.goed){ x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=2; x.frij=0 } } }
  else { if(res.goed){ x.rij=(x.rij||0)+1; x.frij=0 } else { x.rij=0; x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=2; x.frij=0 } } }
  // signaal 'snel klikken': 5 van de laatste 10 zelfstandige antwoorden binnen 3 seconden én fout = waarschijnlijk niet gelezen
  if(it.trede===3&&Q&&Q.t0&&!res.metHint){ const sec=(Date.now()-Q.t0)/1000; S.klik=(S.klik||[]).concat([sec<3&&!res.goed?1:0]).slice(-10);
    if(S.klik.length>=10&&S.klik.reduce((a,b)=>a+b,0)>=5&&S.klikSignaal!==vandaag()){ S.klikSignaal=vandaag(); S.klik=[]; event({t:'signaal',soort:'snel klikken',niveau:S.niv}) } }
  onderhoudBij(it,res,x);
  x.l=nu; x.u=nu; S.ld[it.ld]=x;
  // 3. foutenbank
  if(it.trede===3||it.bron==='spiegel') foutenbank(it,res.metHint&&res.goed?Object.assign({},res,{goed:false,zeker:res.zeker1}):res);
  // 4. tellers, recente resultaten (voor niveau omlaag), domeinstatus
  S.aantal=(S.aantal||0)+1; if(res.goed) S.goed=(S.goed||0)+1;
  if(it.niv===S.niv&&it.trede===3&&it.bron!=='spiegel'){ if(S.recNiv!==S.niv){S.rec=[];S.recNiv=S.niv} S.rec=S.rec.concat([res.goed?1:0]).slice(-24) }
  werkDomBij(it.niv,it.dom);
  // 5. log voor de Sheet
  if(!res.goed&&it.trede!==1) event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:TREDE_LABEL[it.vorm]||it.vorm,trede:it.trede,
    gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,fouttype:res.fouttype||(res.mis?'Misconceptie: '+res.mis:''),misc:misTag(res.fb,res.mis),regelkaart:!!it.rkGebruikt});
  if(it.bron==='spiegel'&&Q&&Q.vorigeFout) event({t:'fout',eid:Q.vorigeFout+'-sp',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Spiegelvraag',trede:3,gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,spiegelGoed:res.goed});
  badgesBijwerken();
  bewaar();
}
function werkDomBij(n,d){
  const k=domKey(n,d); const oud=S.dom[k]||{}; const b=domB(n,d);
  const nieuw=Object.assign({},oud,{b,n:(oud.n||0)+1,l:Date.now(),u:Date.now()});
  if(oud.herk&&b>=DREMPEL) nieuw.herk=false;
  nieuw.st=domStatus(n,d); S.dom[k]=nieuw;
}

// ---------- foutenbank ----------
// één item per leerdoel; komt terug in dezelfde sessie (na 6-10 vragen) en daarna na 1 en 3 dagen.
// opgelost na 2 keer achter elkaar zelfstandig goed (3 keer bij "Zeker én fout").
function foutenbank(it,res){
  const k=it.ld; const f=S.fb[k]; const nu=Date.now();
  if(it.bron==='herhaal'&&f&&!f.opgelost){
    const g=Object.assign({},f,{u:nu});
    if(res.goed){ g.rij=(g.rij||0)+1; if(g.rij>=g.nodig){ g.opgelost=true; g.opgelostOp=nu } else { g.dueN=1e12; g.dueT=nu+[1,1,3][g.rij]*864e5 } }
    else { g.rij=0; g.dueN=S.aantal+6; g.dueT=0; if(res.zeker!==false){ g.zf=true; g.nodig=3 } g.gegeven=res.gegeven; g.juist=res.juist; g.keer=(g.keer||1)+1 }
    S.fb[k]=g; return;
  }
  if(res.goed||it.bron==='spiegel') return;
  const zf=res.zeker!==false;
  const basis=f&&!f.opgelost?f:{keer:0,t0:nu};
  S.fb[k]=Object.assign({},basis,{ld:it.ld,niv:it.niv,dom:it.dom,sub:it.sub,vorm:it.vorm,gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,
    zf:!!(basis.zf||zf), nodig:(basis.zf||zf)?3:2, rij:0, keer:(basis.keer||0)+1, dueN:S.aantal+6+Math.floor(Math.random()*5), dueT:0, opgelost:false, t:nu, u:nu});
}
const fbOpen = () => Object.entries(S.fb).filter(([k,f])=>!f.opgelost&&LD[k]);
const fbDue = () => fbOpen().filter(([k,f])=>(f.dueN<=S.aantal)||(f.dueT&&f.dueT<=Date.now()));

// ---------- welke vraag komt nu? ----------
// ctx: {modus:'slim'|'domein'|'sub'|'ld'|'tijdvak'|'fouten', niv, tv, dom, sub, ld, recent:[ldIds]}
function volgende(ctx){
  const niv=ctx.niv||S.niv; const recent=ctx.recent||[];
  const inScope = id => { const l=LD[id]; if(!l) return false;
    if(ctx.modus==='fouten'||ctx.modus==='herhaal') return true;
    if(ctx.modus==='ld') return id===ctx.ld;
    if(ctx.modus==='tijdvak') return l.tv===ctx.tv&&l.niv<=niv;
    if(ctx.modus==='regio') return l.regio===ctx.regio;
    if(l.regio) return false;   // regiovensters alleen in de modus 'regio', de foutenbank en herhalen
    if(l.niv!==niv && !(ctx.modus==='slim'&&l.niv<niv)) return false;
    if(ctx.dom&&l.dom!==ctx.dom) return false; if(ctx.sub&&l.sub!==ctx.sub) return false; return true };
  // 1. foutenbank (Zeker én fout eerst)
  const due=fbDue().filter(([k])=>inScope(k)).sort((a,b)=>(b[1].zf-a[1].zf)||(a[1].t-b[1].t));
  const kans = ctx.modus==='fouten'||ctx.modus==='herhaal'?1 : due.length&&due[0][1].zf?.6:.35;
  if(due.length&&Math.random()<kans) return maakItem(due[0][0],{trede:3,vorm:LD[due[0][0]].antw?'open':'mc',bron:'herhaal'});
  if(ctx.modus==='fouten'){ const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(a[1].t-b[1].t)); if(open.length) return maakItem(open[0][0],{trede:3,vorm:LD[open[0][0]].antw?'open':'mc',bron:'herhaal'}); return null }
  // 1b. herhaalmomenten (gespreide herhaling van beheerste leerdoelen)
  if(['slim','domein','herhaal'].includes(ctx.modus)){ const od=onderhoudDue().filter(([k])=>ctx.modus==='herhaal'||(LD[k].niv<=niv&&(!ctx.dom||LD[k].dom===ctx.dom)&&!recent.includes(k)));
    if(od.length&&(ctx.modus==='herhaal'||Math.random()<.3)) return maakItem(od[0][0],{trede:3,bron:'onderhoud'}); }
  if(ctx.modus==='herhaal') return null;
  if(ctx.modus==='ld') return itemVoor(ctx.ld);
  // oefenen met de regiocanon (Mijn regio): de vensters van de gekozen regio, zwakste eerst
  if(ctx.modus==='regio'){ const tk=REGIO_LDS.filter(l=>l.regio===ctx.regio); if(!tk.length) return null;
    const sc=l=>{ const x=ldS(l.id); return (100-x.b)+(x.tr===0?12:0)+Math.random()*25-(recent.slice(-2).includes(l.id)?40:0)-(x.b>=95?30:0) };
    tk.sort((a,b)=>sc(b)-sc(a)); return itemVoor(tk[0].id) }
  // oefenen per tijdvak (vanuit de tijdlijn): alle leerdoelen van dat tijdvak tot en met het eigen niveau, zwakste eerst
  if(ctx.modus==='tijdvak'){ const tk=LDS.filter(l=>l.tv===ctx.tv&&l.niv<=niv); if(tk.length){
    const sc=l=>{ const x=ldS(l.id); return (100-x.b)+(x.tr===0?12:0)+Math.random()*25-(recent.slice(-2).includes(l.id)?40:0)-(x.b>=95?30:0) };
    tk.sort((a,b)=>sc(b)-sc(a)); return itemVoor(tk[0].id) } }
  // 2. interleaving: na 3 keer hetzelfde leerdoel een verwarbaar leerdoel
  const laatste=recent.slice(-3);
  if(laatste.length===3&&laatste.every(x=>x===laatste[0])){
    const opties=(LD[laatste[0]].verwar||[]).filter(id=>LD[id]&&LD[id].niv<=niv);
    if(opties.length) return itemVoor(opties[Math.floor(Math.random()*opties.length)]);
  }
  // 3. domein kiezen (slim: zwakste domein krijgt voorrang) en daarbinnen het zwakste leerdoel
  let doms=ctx.dom?[ctx.dom]:DOMEINEN.map(d=>d.id);
  if(doms.length>1){
    const g=doms.map(d=>Math.max(5,105-domB(niv,d))+(recent.length&&LD[recent[recent.length-1]]?.dom===d?-20:0));
    let t=Math.random()*g.reduce((a,b)=>a+Math.max(1,b),0); let i=0; for(;i<g.length;i++){ t-=Math.max(1,g[i]); if(t<=0) break } doms=[doms[Math.min(i,doms.length-1)]];
  }
  let kand=LDS.filter(l=>l.niv===niv&&l.dom===doms[0]&&(!ctx.sub||l.sub===ctx.sub));
  // af en toe onderhoud van lagere niveaus; vaker (35%) in een domein waar de instaptoets een lager niveau aangaf, tot dat lagere niveau op 80% staat
  const prof=S.plaatsing&&S.plaatsing.profiel&&S.plaatsing.profiel[doms[0]]; const zwakDom=ctx.modus==='slim'&&prof&&prof<niv&&domB(prof,doms[0])<DREMPEL;
  if(ctx.modus==='slim'&&Math.random()<(zwakDom?.35:.12)){ const lager=LDS.filter(l=>l.niv<niv&&l.niv>=(zwakDom?prof:niv-2)&&l.dom===doms[0]); if(lager.length) kand=lager }
  if(!kand.length) kand=LDS.filter(l=>l.niv===niv);
  const score=l=>{ const x=ldS(l.id); return (100-x.b) + (x.tr===0?12:0) + Math.random()*25 - (recent.slice(-2).includes(l.id)?40:0) - (x.b>=95?30:0) };
  kand.sort((a,b)=>score(b)-score(a));
  return itemVoor(kand[0].id);
}
// Afwisselregel: nooit meer dan twee keer achter elkaar meerkeuze als het leerdoel ook een andere vorm heeft.
function itemVoor(id){ const x=ldS(id), opt={trede:x.tr===0?3:x.tr,bron:x.tr===0?'nieuw':'oefen'};
  let it=maakItem(id,opt);
  const h=(typeof SES!=='undefined'&&SES&&SES.soort==='oefen')?(SES.vormen=SES.vormen||[]):null;
  if(h&&it.vorm==='mc'&&h.slice(-2).length===2&&h.slice(-2).every(v=>v==='mc')){
    const ld=LD[id]; let vs=[...new Set(vormen(ld))].filter(v=>v!=='mc');
    if(typeof invoerStap==='function'&&invoerStap(ld)==='tik') vs=vs.filter(v=>TIKVORMEN.includes(v));
    for(const vorm of shuffle(vs)){ const n=maakItem(id,Object.assign({},opt,{vorm})); if(n.vorm!=='mc'){ it=n; break } } }
  if(h){ h.push(it.vorm); if(h.length>10) h.shift() }
  return it }

// ---------- niveau omlaag ----------
// als op het huidige niveau 24 zelfstandige vragen gemaakt zijn en minder dan 40% goed is, gaat de leerling een niveau terug
// Eerder ingrijpen: na 10 zelfstandige vragen onder 40% komen bij de zwakste leerdoelen de uitgewerkte voorbeelden
// terug en krijgt de docent een signaal "vastgelopen" (één keer per niveau).
function checkVastgelopen(){
  if(!S.niv||S.recNiv!==S.niv||S.rec.length<10) return false;
  const laatste=S.rec.slice(-10); if(laatste.reduce((a,b)=>a+b,0)/10>=.4) return false;
  S.vast=S.vast||{}; if(S.vast[S.niv]) return false; S.vast=Object.assign({},S.vast,{[S.niv]:Date.now()});
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&l.stappen).sort((a,b)=>ldS(a.id).b-ldS(b.id).b).slice(0,4);
  zwak.forEach(l=>{ const x=ldS(l.id); if(x.tr===3) S.ld[l.id]=Object.assign({},x,{tr:2,frij:0,u:Date.now()}) });
  event({t:'signaal',soort:'vastgelopen',niveau:S.niv,leerdoelen:zwak.map(l=>l.id).join(' '),pGoed:Math.round(100*laatste.reduce((a,b)=>a+b,0)/10)});
  bewaar(); return true;
}
function checkNiveauOmlaag(){
  if(!S.niv||S.niv<=nivMin()||S.recNiv!==S.niv||S.rec.length<24) return false;
  const p=S.rec.reduce((a,b)=>a+b,0)/S.rec.length;
  if(p>=.4) return false;
  const van=S.niv; S.niv=van-1; S.rec=[]; S.recNiv=S.niv;
  event({t:'niveau',van,naar:S.niv,reden:'beheersing te laag'});
  bewaar(); return true;
}

// ---------- badges ----------
const BADGES = [
  {id:'start',e:'🚀',naam:'Gestart',uit:'Instaptoets gemaakt',test:()=>!!S.plaatsing},
  {id:'o100',e:'💯',naam:'100 opgaven',uit:'100 opgaven gemaakt',test:()=>S.aantal>=100},
  {id:'o500',e:'🏋️',naam:'500 opgaven',uit:'500 opgaven gemaakt',test:()=>S.aantal>=500},
  {id:'sab',e:'🕵️',naam:'Saboteur-jager',uit:'10 Saboteurs ontmaskerd (fout in een tekst gevonden en verbeterd)',test:()=>(S.sabGoed||0)>=10},
  {id:'fb10',e:'🧹',naam:'Opruimer',uit:'10 fouten uit je foutenbank opgelost',test:()=>Object.values(S.fb).filter(f=>f.opgelost).length>=10},
  {id:'zilver4',e:'🎯',naam:'Klaar voor de check',uit:'Alle zes domeinen op zilver',test:()=>S.niv&&DOMEINEN.every(d=>domB(S.niv,d.id)>=80)},
  {id:'dip1',e:'🎓',naam:'Eerste diploma',uit:'Een niveautoets gehaald',test:()=>Object.keys(S.diplomas).length>=1},
  {id:'po',e:'🏅',naam:'Klaar voor de brugklas',uit:'Niveautoets van Niveau 8 gehaald: de hele tijdlijn',test:()=>!!S.diplomas[8]},
  {id:'k3',e:'🏅',naam:'Moderne tijd',uit:'Niveautoets van Niveau 11 gehaald',test:()=>!!S.diplomas[11]},
  {id:'alle',e:'🏆',naam:'Alle tijdvakken',uit:'Niveautoets van Niveau 12 gehaald',test:()=>!!S.diplomas[12]}
];
function badgesBijwerken(){ BADGES.forEach(b=>{ if(!S.badges.includes(b.id)&&b.test()){ S.badges=S.badges.concat([b.id]); setTimeout(()=>melding(`${b.e} Badge: ${b.naam}`),600) } }) }

// ===== Voortgangsgrafieken (huisstijlkleuren): ringen, donuts en het onderdelenwiel =====
function boog(cx,cy,r,a0,a1){ // a in graden, 0 = boven, met de klok mee
  const p=a=>[cx+r*Math.sin(a*Math.PI/180), cy-r*Math.cos(a*Math.PI/180)];
  const [x0,y0]=p(a0),[x1,y1]=p(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
// concentrische ringen (totaaloverzicht): vals [{b,k,label}]
function ringenSvg(vals,midden){
  const S0=230,c=S0/2; let o='';
  vals.forEach((v,i)=>{ const r=c-14-i*19;
    o+=`<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--ring)" stroke-width="13"/>`;
    if(v.b>0) o+=`<path d="${boog(c,c,r,0,Math.min(359.9,3.6*v.b))}" fill="none" stroke="${v.k}" stroke-width="13" stroke-linecap="round"/>`;
  });
  o+=`<text x="${c}" y="${c+4}" text-anchor="middle" class="ringgetal">${esc(midden)}</text>`;
  return `<svg class="ringen" viewBox="0 0 ${S0} ${S0}" role="img" aria-label="Totaaloverzicht">${o}</svg>`;
}
function donutSvg(b,k,klein=false){
  const S0=klein?90:130,c=S0/2,r=c-12,sw=klein?11:15;
  return `<svg class="donut" viewBox="0 0 ${S0} ${S0}" role="img" aria-label="${b}%"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--ring)" stroke-width="${sw}"/>${b>0?`<path d="${boog(c,c,r,0,Math.min(359.9,3.6*b))}" fill="none" stroke="${k}" stroke-width="${sw}" stroke-linecap="round"/>`:''}<text x="${c}" y="${c+(klein?6:8)}" text-anchor="middle" class="donutgetal" style="font-size:${klein?19:26}px">${b}%</text></svg>`;
}
// onderdelenwiel: taartpunten = onderdelen, ringen = niveau 1 (binnen) t/m 12 (buiten)
function wielSvg(dom,huidig){
  const subs=SUBDOMEINEN[dom]; const k=DOM[dom].k; const m=subs.length; const W=520,c=W/2, r0=48, dr=Math.floor(196/NIVEAUS.length), gap=3;
  let o='';
  subs.forEach((s,i)=>{
    const a0=i*360/m+gap/2, a1=(i+1)*360/m-gap/2;
    for(let n=1;n<=NIVEAUS.length;n++){
      const ri=r0+(n-1)*dr, ro=ri+dr-2; const b=subB(n,dom,s.id);
      const p=a=>[c+Math.sin(a*Math.PI/180),-Math.cos(a*Math.PI/180)];
      const [sx,sy]=p(a0),[ex,ey]=p(a1); const gr=a1-a0>180?1:0;
      const d=`M${(c+ (sx-c)*ri).toFixed(1)} ${(c+sy*ri).toFixed(1)} A${ri} ${ri} 0 ${gr} 1 ${(c+(ex-c)*ri).toFixed(1)} ${(c+ey*ri).toFixed(1)} L${(c+(ex-c)*ro).toFixed(1)} ${(c+ey*ro).toFixed(1)} A${ro} ${ro} 0 ${gr} 0 ${(c+(sx-c)*ro).toFixed(1)} ${(c+sy*ro).toFixed(1)} Z`;
      const op = b===null?0: b>=DREMPEL?1: b>=50?.62: b>0?.32:.1;
      const fill = b===null?'var(--ring-leeg)':k;
      o+=`<path d="${d}" fill="${fill}" fill-opacity="${b===null?1:Math.max(op,.1)}" stroke="${n===huidig?'var(--ink)':'none'}" stroke-width="${n===huidig?1.5:0}" class="wielcel" data-sub="${s.id}" data-n="${n}" onclick="go('domein',{dom:'${dom}',niv:${n},sub:'${s.id}'})"><title>${esc(s.naam)} · Niveau ${n}${b===null?' (geen opgaven)':': '+b+'%'}</title></path>`;
    }
    const am=(a0+a1)/2, rl=r0+NIVEAUS.length*dr+18, lx=c+rl*Math.sin(am*Math.PI/180), ly=c-rl*Math.cos(am*Math.PI/180);
    const anchor=Math.abs(lx-c)<20?'middle':lx>c?'start':'end';
    o+=`<text x="${lx.toFixed(1)}" y="${(ly+5).toFixed(1)}" text-anchor="${anchor}" class="wiellabel">${esc(s.naam)}</text>`;
  });
  o+=`<circle cx="${c}" cy="${c}" r="${r0-6}" fill="var(--kaart)" stroke="var(--lijn)"/><text x="${c}" y="${c-4}" text-anchor="middle" class="wielmidden">Niveau</text><text x="${c}" y="${c+22}" text-anchor="middle" class="wielmidden groot">${huidig||'–'}</text>`;
  return `<svg class="wiel" viewBox="-130 -10 ${W+260} ${W+20}" role="img" aria-label="Voortgang per onderdeel en niveau">${o}</svg>`;
}

// ===== Geschiedenis op Niveau · basisgegevens: de tien tijdvakken en de vijftig vensters van de Canon van Nederland =====
// Bronnen: Canon van Nederland (herziening 2020, canonvannederland.nl), kerndoelen 51–53 basisonderwijs (tijdvakken met
// kenmerkende aspecten), SLO "Tijdvakken en kenmerkende aspecten onderbouw havo/vwo" en "onderbouw vmbo b/k/t".
// Alle vragen in de vragenbank worden uit deze gegevens en de lijsten in g1–g4 gemaakt.
const TEKSTEN = [];   // (taal-app: leesteksten) hier niet gebruikt, wel verwacht door de controlescripts

// kenmerken = wat een leerling op de basisschool van het tijdvak moet weten (kerndoel 52: kenmerkende aspecten, op verhaalniveau)
const TIJDVAKKEN = [
 {nr:1,naam:'Jagers en boeren',jaren:'tot 3000 v.Chr.',van:-300000,tot:-3000,ic:'🏹',periode:'prehistorie',
  kenmerken:['Mensen trokken rond en leefden van jagen, vissen en verzamelen','Mensen gingen op één plek wonen en werden boer','Boeren hielden vee en verbouwden graan','Mensen maakten werktuigen van steen, bot en hout','Boeren in Drenthe bouwden grafkamers van grote zwerfkeien']},
 {nr:2,naam:'Grieken en Romeinen',jaren:'3000 v.Chr. – 500',van:-3000,tot:500,ic:'🏛️',periode:'oudheid',
  kenmerken:['Grieken bedachten democratie en de Olympische Spelen','Het Romeinse Rijk was zo groot dat de Rijn de grens werd','Romeinen bouwden wegen, forten en badhuizen','Het christendom ontstond en werd later de godsdienst van het Romeinse Rijk','Germanen woonden ten noorden van de Rijn, buiten het Romeinse Rijk']},
 {nr:3,naam:'Monniken en ridders',jaren:'500 – 1000',van:500,tot:1000,ic:'⚔️',periode:'middeleeuwen',
  kenmerken:['Monniken verspreidden het christendom en schreven boeken over met de hand','Karel de Grote regeerde over een groot rijk','Boeren werkten op het land van een heer (het hofstelsel)','Een leenheer gaf land aan een leenman in ruil voor trouw en hulp in de strijd','De islam ontstond en verspreidde zich']},
 {nr:4,naam:'Steden en staten',jaren:'1000 – 1500',van:1000,tot:1500,ic:'🏰',periode:'middeleeuwen',
  kenmerken:['Steden groeiden door handel en ambacht','Steden kregen stadsrechten en bouwden muren','Ambachtslieden zaten samen in een gilde','Ridders trokken op kruistocht naar Jeruzalem','Vorsten zoals de hertogen van Bourgondië maakten hun gebied groter en sterker']},
 {nr:5,naam:'Ontdekkers en hervormers',jaren:'1500 – 1600',van:1500,tot:1600,ic:'🧭',periode:'vroegmoderne tijd',
  kenmerken:['Ontdekkingsreizigers zeilden naar Amerika en Azië','Met de boekdrukkunst konden boeken snel worden gemaakt','Kunstenaars en geleerden keken opnieuw naar de Grieken en Romeinen (renaissance)','Luther en Calvijn wilden de kerk hervormen en de kerk splitste','De Nederlanden kwamen in opstand tegen de Spaanse koning']},
 {nr:6,naam:'Regenten en vorsten',jaren:'1600 – 1700',van:1600,tot:1700,ic:'⛵',periode:'vroegmoderne tijd',
  kenmerken:['De Republiek werd rijk door handel: de Gouden Eeuw','Rijke burgers (regenten) bestuurden de steden','De VOC handelde in Azië en de WIC in Afrika en Amerika','Koningen in Europa wilden alle macht hebben','Geleerden deden proeven en vonden de microscoop en het slingeruurwerk uit']},
 {nr:7,naam:'Pruiken en revoluties',jaren:'1700 – 1800',van:1700,tot:1800,ic:'🎩',periode:'vroegmoderne tijd',
  kenmerken:['Rijke mensen droegen pruiken','Denkers van de verlichting vonden dat je je verstand moest gebruiken','Op plantages in Suriname moesten tot slaaf gemaakte mensen werken','In Frankrijk kwamen burgers in opstand tegen de koning','In de Republiek wilden de patriotten meer invloed voor burgers']},
 {nr:8,naam:'Burgers en stoommachines',jaren:'1800 – 1900',van:1800,tot:1900,ic:'🚂',periode:'moderne tijd',
  kenmerken:['Fabrieken met stoommachines maakten veel producten tegelijk','De eerste treinen gingen rijden','Kinderen werkten in fabrieken tot daar een wet tegen kwam','Nederland kreeg een koning en een grondwet','Arbeiders en vrouwen kwamen op voor hun rechten']},
 {nr:9,naam:'Wereldoorlogen',jaren:'1900 – 1950',van:1900,tot:1950,ic:'✈️',periode:'moderne tijd',
  kenmerken:['Twee wereldoorlogen zorgden voor miljoenen doden','Nederland bleef neutraal in de Eerste Wereldoorlog','Duitsland bezette Nederland van 1940 tot 1945','Joden werden vervolgd en vermoord: de Holocaust','In de jaren dertig was er een grote economische crisis']},
 {nr:10,naam:'Televisie en computer',jaren:'1950 – nu',van:1950,tot:2030,ic:'💻',periode:'moderne tijd',
  kenmerken:['Na de oorlog werd Nederland welvarend en kregen mensen een televisie','Na de watersnood van 1953 werden de Deltawerken gebouwd','Koloniën zoals Indonesië en Suriname werden onafhankelijk','Europese landen gingen steeds nauwer samenwerken','Computers en internet veranderden het dagelijks leven']}
];
const TV = n => TIJDVAKKEN[n-1];
const tvNaam = n => `${n}. ${TV(n).naam}`;
const tvKlein = t => t.nr===2 ? t.naam : t.naam.charAt(0).toLowerCase()+t.naam.slice(1);   // 'de tijd van Grieken en Romeinen'

// De vijftig vensters. Velden:
//   nr, naam, alt (andere goede schrijfwijzen), jaar (zoals de canon het noemt), tv (tijdvak), niv (niveau waarop het
//   venster aan bod komt), soort (persoon/gebeurtenis/voorwerp), kern (wie of wat in één zin, zonder de naam),
//   g + j (één gebeurtenis met één jaartal, voor ordenen en rekenen), geb/sterf (personen), hints (drie aanwijzingen,
//   van moeilijk naar makkelijk), ka (nummer kenmerkend aspect, SLO-lijst), uitleg (kaartje van twee of drie zinnen),
//   vragen (extra meerkeuzevragen: 'vraag|goed|fout|fout|fout').
const CANON = [
 {nr:1,naam:'Trijntje',jaar:'ca. 5500 v.Chr.',tv:1,niv:1,soort:'persoon',kern:'het oudste skelet dat in Nederland is gevonden',
  g:'Trijntje leeft als jager-verzamelaar bij de rivieren',j:-5500,hints:['Ik werd in 1997 gevonden bij het graven van de Betuweroute.','Ik leefde ruim 7000 jaar geleden van jagen, vissen en verzamelen.','Ik ben het oudste skelet van Nederland en kreeg een meisjesnaam.'],ka:1,
  uitleg:'Trijntje is het oudste bijna complete skelet dat in Nederland is gevonden, bij Hardinxveld-Giessendam. Ze leefde rond 5500 v.Chr. als jager-verzamelaar langs de rivieren. Uit haar graf weten we hoe deze mensen leefden.',
  vragen:['Hoe kwam Trijntje aan eten?|Door te jagen, vissen en verzamelen|Door graan te kopen op de markt|Door koeien te houden in een stal|Door groente te kweken in een kas','Waar werd Trijntje gevonden?|Bij de rivieren in Zuid-Holland|In een hunebed in Drenthe|In een Romeins fort|Onder een kerk in Utrecht']},
 {nr:2,naam:'Hunebedden',alt:['hunebed','de hunebedden'],jaar:'ca. 3000 v.Chr.',tv:1,niv:1,soort:'voorwerp',kern:'grafkamers van grote zwerfkeien, gebouwd door de eerste boeren in Drenthe',
  g:'De eerste boeren bouwen hunebedden in Drenthe',j:-3200,hints:['Wij zijn meer dan 5000 jaar oud.','De stenen waarvan wij gemaakt zijn, kwamen in de ijstijd mee met het ijs uit Scandinavië.','Je vindt de meeste van ons in Drenthe.'],ka:2,
  uitleg:'Hunebedden zijn grafkamers van enorme zwerfkeien. Ze werden rond 3000 v.Chr. gebouwd door de eerste boeren, het trechterbekervolk. De keien kwamen in de ijstijd mee met het landijs uit Scandinavië.',
  vragen:['Waarvoor gebruikten de bouwers een hunebed?|Om hun doden te begraven|Om in te wonen|Om graan in te bewaren|Om de zon te aanbidden als tempel','Hoe kwamen de grote stenen in Drenthe?|Het landijs nam ze in de ijstijd mee uit Scandinavië|Romeinen brachten ze per schip|Reuzen gooiden ze daarheen|Boeren hakten ze uit de bergen in Drenthe']},
 {nr:3,naam:'De Romeinse limes',alt:['limes','romeinse limes','de limes'],jaar:'47 – ca. 400',tv:2,niv:2,soort:'gebeurtenis',kern:'de grens van het Romeinse Rijk langs de Rijn, met forten en wachttorens',
  g:'De Romeinen maken de Rijn tot grens van hun rijk',j:47,hints:['Ik was bijna 400 jaar lang een grens.','Langs mij stonden forten, wachttorens en een weg.','Ik liep langs de Rijn, dwars door Nederland.'],ka:7,
  uitleg:'Vanaf het jaar 47 was de Rijn de noordgrens van het Romeinse Rijk: de limes. Langs de rivier stonden forten, zoals in Utrecht en Valkenburg. Ten zuiden ervan leefden mensen als Romeinen, ten noorden leefden Germanen.',
  vragen:['Welke rivier vormde de limes in Nederland?|De Rijn|De Maas|De IJssel|De Schelde','Wie woonden er ten noorden van de limes?|Germaanse stammen zoals de Friezen|Romeinse soldaten|Grieken|Vikingen uit Amerika']},
 {nr:4,naam:'Willibrord',jaar:'658 – 739',tv:3,niv:2,soort:'persoon',kern:'een Engelse monnik die het christendom naar Nederland bracht',
  g:'Willibrord wordt de eerste bisschop van Utrecht',j:695,geb:658,sterf:739,hints:['Ik kwam als monnik over zee uit Engeland.','Ik wilde de Friezen bekeren tot het christendom.','Ik werd de eerste bisschop van Utrecht.'],ka:9,
  uitleg:'Willibrord was een monnik uit Engeland. Rond 690 kwam hij naar ons land om de Friezen te bekeren tot het christendom. Hij werd de eerste bisschop van Utrecht; Utrecht werd zo het centrum van de kerk in de Nederlanden.',
  vragen:['Van welke stad werd Willibrord bisschop?|Utrecht|Amsterdam|Rome|Dorestad','Wat wilde Willibrord?|De Friezen bekeren tot het christendom|De Romeinen verdrijven|Een handelsstad stichten|Koning van Friesland worden']},
 {nr:5,naam:'Karel de Grote',jaar:'742 – 814',tv:3,niv:2,soort:'persoon',kern:'de koning van de Franken die in 800 keizer werd van een groot rijk',
  g:'Karel de Grote wordt tot keizer gekroond',j:800,geb:742,sterf:814,hints:['Ik was koning van de Franken.','Mijn rijk was zo groot dat ik het liet besturen door graven.','In het jaar 800 zette de paus mij een keizerskroon op.'],ka:12,
  uitleg:'Karel de Grote was koning van de Franken. Hij veroverde een groot rijk, van Nederland tot Italië, en liet het besturen door graven die hun gebied in leen kregen. In 800 kroonde de paus hem in Rome tot keizer.',
  vragen:['Wie kroonde Karel de Grote tot keizer?|De paus|De koning van Engeland|De bisschop van Utrecht|Het volk van de Franken','Hoe liet Karel de Grote zijn grote rijk besturen?|Door graven die land in leen kregen|Door een gekozen parlement|Door de gilden in de steden|Door Romeinse soldaten']},
 {nr:6,naam:'Hebban olla vogala',alt:['hebban olla uogala'],jaar:'ca. 1100',tv:4,niv:3,soort:'voorwerp',kern:'een van de oudste geschreven zinnen in het Nederlands',
  g:'Een monnik schrijft de zin "Hebban olla vogala"',j:1100,hints:['Ik werd rond 1100 opgeschreven door een monnik.','Ik sta achter in een boek dat in Engeland werd bewaard.','Mijn betekenis is: alle vogels zijn nesten begonnen, behalve ik en jij.'],ka:13,
  uitleg:'"Hebban olla vogala nestas hagunnan hinase hic enda thu" is een van de oudste zinnen in het Nederlands. Een Vlaamse monnik schreef hem rond 1100 achter in een boek. Hij betekent: alle vogels zijn nesten begonnen, behalve ik en jij.',
  vragen:['Wat betekent "Hebban olla vogala nestas hagunnan"?|Alle vogels zijn nesten begonnen|Alle mensen zijn op reis gegaan|Alle ridders zijn ten strijde getrokken|Alle boeren zijn gaan oogsten','Wie schreef de zin "Hebban olla vogala" op?|Een monnik|Een koning|Een Romeinse soldaat|Een koopman van de Hanze']},
 {nr:7,naam:'De Hanze',alt:['hanze'],jaar:'1356 – ca. 1450',tv:4,niv:3,soort:'gebeurtenis',kern:'een samenwerkingsverband van handelssteden rond de Noordzee en de Oostzee',
  g:'Handelssteden zoals Deventer en Kampen werken samen in de Hanze',j:1356,hints:['Ik was een groep van wel 200 steden.','Kooplieden uit mijn steden handelden in hout, graan en vis rond de Oostzee.','Kampen, Zwolle en Deventer hoorden bij mij.'],ka:13,
  uitleg:'De Hanze was een samenwerking van handelssteden rond de Noordzee en de Oostzee. De kooplieden beschermden elkaar en kregen samen handelsvoordelen. Steden aan de IJssel, zoals Deventer, Kampen en Zwolle, werden er rijk van.',
  vragen:['Welke steden in Nederland hoorden bij de Hanze?|Deventer, Kampen en Zwolle|Amsterdam, Rotterdam en Den Haag|Maastricht, Eindhoven en Breda|Leiden, Delft en Haarlem','Waarom werkten de Hanzesteden samen?|Om elkaar te beschermen en samen beter te handelen|Om samen oorlog te voeren tegen de Romeinen|Om een nieuwe kerk te stichten|Om de stadhouder te kiezen']},
 {nr:8,naam:'Jeroen Bosch',alt:['hieronymus bosch','bosch'],jaar:'ca. 1450 – 1516',tv:4,niv:3,soort:'persoon',kern:'een schilder uit Den Bosch van fantasierijke schilderijen over goed en kwaad',
  g:'Jeroen Bosch schildert De tuin der lusten',j:1500,geb:1450,sterf:1516,hints:['Ik woonde en werkte in \'s-Hertogenbosch.','Op mijn schilderijen zie je vreemde monsters, duivels en mensen die straf krijgen.','Mijn bekendste schilderij heet De tuin der lusten.'],ka:14,
  uitleg:'Jeroen Bosch was een schilder uit \'s-Hertogenbosch. Hij schilderde fantasierijke taferelen met monsters en duivels die mensen waarschuwden voor zonde en de hel. Zijn werk was al in zijn eigen tijd beroemd in heel Europa.',
  vragen:['Waar waarschuwden de schilderijen van Jeroen Bosch voor?|Voor zonde en de straf in de hel|Voor de Spaanse koning|Voor de pest en het water|Voor de Romeinen']},
 {nr:9,naam:'Maria van Bourgondië',alt:['maria van bourgondie'],jaar:'1457 – 1482',tv:4,niv:3,soort:'persoon',kern:'de hertogin die in 1477 het Groot Privilege tekende',
  g:'Maria van Bourgondië tekent het Groot Privilege',j:1477,geb:1457,sterf:1482,hints:['Mijn vader Karel de Stoute sneuvelde in een veldslag.','Ik moest de gewesten en steden meer rechten geven: het Groot Privilege.','Door mijn huwelijk met Maximiliaan kwamen de Nederlanden bij de Habsburgers.'],ka:17,
  uitleg:'Maria van Bourgondië was hertogin over de Nederlanden. In 1477 moest ze de gewesten en steden meer rechten geven in het Groot Privilege. Door haar huwelijk met Maximiliaan van Oostenrijk kwamen de Nederlanden bij de Habsburgers, de familie van Karel V.',
  vragen:['Wat was het Groot Privilege?|Een lijst met rechten voor de gewesten en steden|Een verbod op handel met Spanje|Een bijbel in het Nederlands|Een vredesverdrag met de Romeinen','Met wie trouwde Maria van Bourgondië?|Maximiliaan van Oostenrijk|Willem van Oranje|Karel de Grote|Filips II']},
 {nr:10,naam:'Erasmus',alt:['desiderius erasmus','erasmus van rotterdam'],jaar:'ca. 1469 – 1536',tv:5,niv:4,soort:'persoon',kern:'een geleerde uit Rotterdam die de kerk bekritiseerde met verstand en humor',
  g:'Erasmus schrijft de Lof der Zotheid',j:1509,geb:1469,sterf:1536,hints:['Ik was een geleerde die in heel Europa woonde en schreef, in het Latijn.','Ik vond dat de kerk moest verbeteren, maar ik wilde geen ruzie of geweld.','Een universiteit en een brug in Rotterdam zijn naar mij genoemd.'],ka:19,
  uitleg:'Erasmus was een humanist uit Rotterdam: een geleerde die de klassieke teksten bestudeerde. In de Lof der Zotheid (1509) lachte hij om de fouten van de kerk en de machtigen. Hij wilde verbetering door verstand en verdraagzaamheid, niet door geweld.',
  vragen:['Hoe heet het bekendste boek van Erasmus?|Lof der Zotheid|Max Havelaar|Het Achterhuis|Sara Burgerhart','Wat wilde Erasmus?|De kerk verbeteren met verstand, zonder geweld|De kerk met geweld vernietigen|Koning van de Nederlanden worden|De Spaanse koning helpen']},
 {nr:11,naam:'De Opstand',alt:['opstand','de tachtigjarige oorlog','tachtigjarige oorlog'],jaar:'1568 – 1648',tv:5,niv:4,soort:'gebeurtenis',kern:'de strijd van de Nederlanden tegen de Spaanse koning Filips II',
  g:'De Opstand tegen de Spaanse koning begint',j:1568,hints:['Ik begon na de Beeldenstorm van 1566.','Ik duurde tachtig jaar.','Na mij was de Republiek der Zeven Verenigde Nederlanden een eigen staat.'],ka:22,
  uitleg:'In 1568 kwamen de Nederlanden in opstand tegen de Spaanse koning Filips II. Ze verzetten zich tegen hoge belastingen en tegen de vervolging van protestanten. De strijd duurde tachtig jaar; in 1648 erkende Spanje de Republiek.',
  vragen:['Tegen wie kwamen de Nederlanden in opstand?|De Spaanse koning Filips II|De Franse keizer Napoleon|De paus in Rome|De Duitse bezetter','Wat gebeurde er in 1566, vlak voor de Opstand?|De Beeldenstorm|De watersnood|De eerste treinrit|De oprichting van de VOC','In welk jaar eindigde de Opstand?|1648|1568|1795|1815']},
 {nr:12,naam:'Willem van Oranje',alt:['willem de zwijger','prins willem van oranje'],jaar:'1533 – 1584',tv:5,niv:4,soort:'persoon',kern:'de prins die de leider werd van de Opstand tegen Spanje',
  g:'Willem van Oranje wordt vermoord in Delft',j:1584,geb:1533,sterf:1584,hints:['Ik was eerst een trouwe dienaar van de Spaanse koning.','Ik werd de leider van de Opstand en wordt de Vader des Vaderlands genoemd.','Ik werd in 1584 in Delft doodgeschoten.'],ka:22,
  uitleg:'Willem van Oranje was een rijke edelman die eerst de Spaanse koning diende. Hij werd de leider van de Opstand en betaalde legers uit eigen zak. In 1584 werd hij in Delft vermoord door Balthasar Gerards. Het Wilhelmus gaat over hem.',
  vragen:['Waar werd Willem van Oranje vermoord?|In Delft|In Den Haag|In Brussel|In Madrid','Welk lied gaat over Willem van Oranje?|Het Wilhelmus|Hebban olla vogala|Waar de blanke top der duinen|Het Wien Neêrlands bloed']},
 {nr:13,naam:'Johan van Oldenbarnevelt',alt:['oldenbarnevelt','van oldenbarnevelt'],jaar:'1547 – 1619',tv:6,niv:5,soort:'persoon',kern:'de landsadvocaat van Holland die in 1619 werd onthoofd',
  g:'Johan van Oldenbarnevelt wordt onthoofd in Den Haag',j:1619,geb:1547,sterf:1619,hints:['Ik was de belangrijkste bestuurder van Holland: landsadvocaat.','Ik sloot een bestand van twaalf jaar met Spanje.','Na ruzie met prins Maurits werd ik onthoofd.'],ka:24,
  uitleg:'Johan van Oldenbarnevelt was landsadvocaat van Holland, de machtigste bestuurder van de jonge Republiek. Hij sloot het Twaalfjarig Bestand met Spanje. Na een conflict over geloof en macht met stadhouder Maurits werd hij in 1619 onthoofd.',
  vragen:['Met wie kreeg Van Oldenbarnevelt ruzie?|Met stadhouder Maurits|Met Napoleon|Met Karel de Grote|Met Michiel de Ruyter','Wat was het Twaalfjarig Bestand?|Een wapenstilstand met Spanje van twaalf jaar|Een handelsreis van twaalf jaar|Een school voor twaalfjarigen|Een belasting van twaalf procent']},
 {nr:14,naam:'De VOC en de WIC',alt:['voc','wic','voc en wic','de voc','de wic'],jaar:'1602 – 1799',tv:6,niv:5,soort:'gebeurtenis',kern:'handelscompagnieën die met geweld handel dreven in Azië, Afrika en Amerika',
  g:'De VOC wordt opgericht',j:1602,hints:['Wij waren bedrijven van kooplieden met aandeelhouders.','Wij mochten forten bouwen, verdragen sluiten en oorlog voeren.','De ene handelde in Azië, de andere in Afrika en Amerika.'],ka:25,
  uitleg:'De Verenigde Oost-Indische Compagnie (VOC, 1602) handelde in Azië in specerijen, de West-Indische Compagnie (WIC, 1621) in Afrika en Amerika, ook in tot slaaf gemaakte mensen. Ze maakten de Republiek rijk, maar gebruikten daarbij veel geweld.',
  vragen:['Waar handelde de VOC vooral?|In Azië|In Noord-Amerika|Rond de Oostzee|In Zuid-Europa','Waarin handelde de WIC onder andere?|In tot slaaf gemaakte Afrikanen|In auto\'s|In aardgas|In televisies','Waarom is de VOC een omstreden onderwerp?|Ze maakte veel winst maar gebruikte veel geweld|Ze verloor altijd geld|Ze handelde alleen in tulpen|Ze was een kerk']},
 {nr:15,naam:'De Beemster',alt:['beemster','beemsterpolder','de beemsterpolder'],jaar:'1612',tv:6,niv:5,soort:'gebeurtenis',kern:'een groot meer dat met windmolens werd drooggemalen tot polder',
  g:'De Beemster wordt drooggemalen',j:1612,hints:['Ik was eerst een groot meer.','Rijke kooplieden lieten mij leegpompen met wel 43 windmolens.','Ik ben nu een polder met rechte wegen en sloten in Noord-Holland.'],ka:24,
  uitleg:'De Beemster was een groot meer in Noord-Holland. Rijke Amsterdamse kooplieden lieten het in 1612 droogmalen met windmolens. Zo ontstond een polder met rechte wegen en vruchtbaar land; nu staat hij op de Werelderfgoedlijst.',
  vragen:['Hoe werd de Beemster drooggemalen?|Met windmolens|Met stoomgemalen|Met emmers door soldaten|Met elektrische pompen','Wie betaalden het droogmalen van de Beemster?|Rijke Amsterdamse kooplieden|De Spaanse koning|De Romeinen|Monniken']},
 {nr:16,naam:'Hugo de Groot',alt:['hugo grotius','grotius','de groot'],jaar:'1583 – 1645',tv:6,niv:5,soort:'persoon',kern:'een rechtsgeleerde die schreef over het recht van oorlog en vrede',
  g:'Hugo de Groot ontsnapt in een boekenkist uit Slot Loevestein',j:1621,geb:1583,sterf:1645,hints:['Ik was al als kind een wonderkind en ging op mijn elfde studeren.','Ik werd gevangengezet in Slot Loevestein.','Ik ontsnapte in een boekenkist.'],ka:24,
  uitleg:'Hugo de Groot was een slimme rechtsgeleerde. Hij werd gevangengezet in Slot Loevestein omdat hij Van Oldenbarnevelt steunde, maar ontsnapte in 1621 in een boekenkist. Hij schreef over de vrije zee en over regels voor oorlog en vrede tussen landen.',
  vragen:['Hoe ontsnapte Hugo de Groot uit Slot Loevestein?|In een boekenkist|Via een tunnel|Verkleed als soldaat|Met een luchtballon','Waarover schreef Hugo de Groot?|Over regels voor oorlog en vrede tussen landen|Over de sterren en planeten|Over schilderkunst|Over het droogmalen van meren']},
 {nr:17,naam:'De Statenbijbel',alt:['statenbijbel'],jaar:'1637',tv:6,niv:5,soort:'voorwerp',kern:'de eerste bijbel die uit de oorspronkelijke talen in het Nederlands werd vertaald',
  g:'De Statenbijbel verschijnt',j:1637,hints:['Ik werd betaald door de Staten-Generaal.','Geleerden vertaalden mij uit het Hebreeuws en Grieks.','In bijna elk protestants gezin lag ik op tafel.'],ka:24,
  uitleg:'De Statenbijbel verscheen in 1637. De Staten-Generaal betaalden de vertaling uit het Hebreeuws en Grieks. Hij werd in protestantse gezinnen veel gelezen en had grote invloed op de Nederlandse taal.',
  vragen:['Wie betaalde de Statenbijbel?|De Staten-Generaal|De paus|De VOC|De koning van Spanje','Waarom was de Statenbijbel belangrijk voor de taal?|Veel mensen lazen hem, daardoor werd het Nederlands eenvormiger|Hij was in het Latijn geschreven|Hij verbood het Nederlands|Hij was alleen voor geleerden']},
 {nr:18,naam:'Rembrandt',alt:['rembrandt van rijn'],jaar:'1606 – 1669',tv:6,niv:5,soort:'persoon',kern:'de beroemde schilder van De Nachtwacht',
  g:'Rembrandt schildert De Nachtwacht',j:1642,geb:1606,sterf:1669,hints:['Ik werd geboren in Leiden en werkte in Amsterdam.','Ik was een meester in licht en donker.','Mijn bekendste schilderij toont een schutterij en hangt in het Rijksmuseum.'],ka:24,
  uitleg:'Rembrandt van Rijn is de bekendste schilder van de Gouden Eeuw. Hij was een meester in licht en donker. Zijn grootste schilderij, De Nachtwacht (1642), toont een Amsterdamse schutterij en hangt in het Rijksmuseum.',
  vragen:['Welk schilderij maakte Rembrandt?|De Nachtwacht|De aardappeleters|De tuin der lusten|Het meisje met de parel','Waar hangt De Nachtwacht?|In het Rijksmuseum in Amsterdam|In het Louvre in Parijs|In het Achterhuis|In Slot Loevestein']},
 {nr:19,naam:'De Atlas Maior van Blaeu',alt:['atlas maior','blaeu','de atlas maior'],jaar:'1662',tv:6,niv:5,soort:'voorwerp',kern:'de grootste en duurste atlas van de zeventiende eeuw',
  g:'Joan Blaeu geeft de Atlas Maior uit',j:1662,hints:['Ik besta uit elf grote boeken met kaarten.','Ik was het duurste boek van mijn tijd.','Joan Blaeu maakte mij in Amsterdam.'],ka:25,
  uitleg:'De Atlas Maior van Joan Blaeu (1662) was de grootste atlas van zijn tijd, met zo\'n 600 kaarten in elf delen. Amsterdam was toen het centrum van de kaartenmakers, omdat de handelsschepen er alle kennis over de wereld binnenbrachten.',
  vragen:['Waarom werden in Amsterdam zulke goede kaarten gemaakt?|Handelsschepen brachten er kennis over de hele wereld binnen|Er waren geen schepen|De Romeinen hadden er kaarten achtergelaten|De koning verbood kaarten in andere steden']},
 {nr:20,naam:'Michiel de Ruyter',alt:['de ruyter','michiel adriaenszoon de ruyter'],jaar:'1607 – 1676',tv:6,niv:5,soort:'persoon',kern:'de admiraal die zeeslagen won tegen de Engelsen',
  g:'Michiel de Ruyter vaart met de vloot naar Chatham',j:1667,geb:1607,sterf:1676,hints:['Ik begon als scheepsjongen in Vlissingen.','Ik werd de belangrijkste admiraal van de Republiek.','In 1667 voer ik de rivier op naar Chatham en nam het Engelse vlaggenschip mee.'],ka:24,
  uitleg:'Michiel de Ruyter begon als scheepsjongen en werd admiraal van de vloot van de Republiek. Hij won zeeslagen tegen Engeland, zoals de Tocht naar Chatham in 1667. Hij is een held, maar voer ook mee bij de verovering van slavenforten in West-Afrika.',
  vragen:['Tegen welk land vocht Michiel de Ruyter vooral op zee?|Engeland|Duitsland|Indonesië|België']},
 {nr:21,naam:'Christiaan Huygens',alt:['huygens'],jaar:'1629 – 1695',tv:6,niv:5,soort:'persoon',kern:'een wetenschapper die het slingeruurwerk uitvond',
  g:'Christiaan Huygens vindt het slingeruurwerk uit',j:1656,geb:1629,sterf:1695,hints:['Ik was een wis- en natuurkundige uit Den Haag.','Met mijn zelfgemaakte telescoop zag ik de ring om Saturnus.','Ik vond een klok uit die heel precies de tijd aangaf.'],ka:26,
  uitleg:'Christiaan Huygens was een van de grootste wetenschappers van zijn tijd. Hij ontdekte de ring van Saturnus en vond in 1656 het slingeruurwerk uit, een klok die veel preciezer was dan alle klokken ervoor. Hij deed proeven en rekende ze na: de wetenschappelijke revolutie.',
  vragen:['Wat ontdekte Christiaan Huygens met zijn telescoop?|De ring om Saturnus|Amerika|De Noordpool|Het aardgas in Slochteren']},
 {nr:22,naam:'Spinoza',alt:['baruch de spinoza','baruch spinoza'],jaar:'1632 – 1677',tv:6,niv:5,soort:'persoon',kern:'een filosoof die opkwam voor vrijheid van denken',
  g:'Spinoza pleit in een boek voor vrijheid van denken',j:1670,geb:1632,sterf:1677,hints:['Ik kwam uit een Portugees-joodse familie in Amsterdam.','Ik verdiende mijn geld met het slijpen van lenzen.','Ik vond dat iedereen vrij moest kunnen denken en schrijven.'],ka:26,
  uitleg:'Baruch de Spinoza was een filosoof uit Amsterdam. Hij werd uit de joodse gemeenschap gezet om zijn ideeën over God. In 1670 schreef hij dat de staat vrijheid van denken en meningsuiting moet beschermen. Hij verdiende zijn geld als lenzenslijper.',
  vragen:['Waarvoor kwam Spinoza op?|Vrijheid van denken en meningsuiting|Een sterke koning met alle macht|Meer belasting voor boeren|Oorlog met Engeland']},
 {nr:23,naam:'Slavernij',alt:['de slavernij','het slavernijverleden'],jaar:'ca. 1637 – 1863',tv:6,niv:5,soort:'gebeurtenis',kern:'het onvrij maken, verhandelen en uitbuiten van mensen, onder meer op plantages in Suriname',
  g:'De WIC verovert fort Elmina en gaat handelen in tot slaaf gemaakte mensen',j:1637,hints:['Ik begon voor Nederland rond 1637 aan de kust van West-Afrika.','Mensen werden over de oceaan gebracht en moesten werken op plantages.','Op 1 juli 1863 kwam er een einde aan mij in Suriname: Keti Koti.'],ka:29,
  uitleg:'Nederlanders hebben meer dan 500.000 Afrikanen als slaaf verhandeld. Ze moesten onder dwang werken op plantages in Suriname en op de Antillen. Op 1 juli 1863 werd de slavernij afgeschaft; dat wordt herdacht en gevierd met Keti Koti.',
  vragen:['Waar moesten tot slaaf gemaakte mensen werken?|Op plantages in Suriname en op de Antillen|In de fabrieken van Twente|Op de schepen van de Hanze|In de kerken van Utrecht','Wanneer werd de slavernij in Suriname afgeschaft?|1 juli 1863|5 mei 1945|17 augustus 1945|1 februari 1953','Wat betekent Keti Koti?|De ketenen zijn gebroken|Lang leve de koning|Vrede op aarde|Alle vogels zijn nesten begonnen']},
 {nr:24,naam:'Eise Eisinga',alt:['eisinga'],jaar:'1744 – 1828',tv:7,niv:6,soort:'persoon',kern:'een wolkammer die in zijn huis een planetarium bouwde',
  g:'Eise Eisinga bouwt een planetarium in Franeker',j:1774,geb:1744,sterf:1828,hints:['Ik was wolkammer in Franeker.','Ik wilde mensen laten zien dat ze niet bang hoefden te zijn voor een stand van de planeten.','Mijn planetarium aan het plafond werkt nog steeds.'],ka:27,
  uitleg:'Eise Eisinga was wolkammer in Franeker. Mensen dachten dat de aarde zou vergaan door een bijzondere stand van de planeten. Om te laten zien hoe de planeten echt bewegen, bouwde hij vanaf 1774 een planetarium in zijn huiskamer. Het werkt nog steeds.',
  vragen:['Waarom bouwde Eise Eisinga een planetarium?|Om mensen met kennis gerust te stellen over de planeten|Om geld te verdienen met kaartjes|Omdat de koning dat beval|Om het weer te voorspellen']},
 {nr:25,naam:'Sara Burgerhart',jaar:'1782',tv:7,niv:6,soort:'voorwerp',kern:'een roman in brieven van Betje Wolff en Aagje Deken',
  g:'Betje Wolff en Aagje Deken schrijven de roman Sara Burgerhart',j:1782,hints:['Ik ben een boek dat bestaat uit brieven.','Ik werd geschreven door twee vrouwen.','Ik vertel over een jonge vrouw die zelf wil nadenken en beslissen.'],ka:27,
  uitleg:'Sara Burgerhart (1782) is een roman van Betje Wolff en Aagje Deken. Het boek bestaat uit brieven en gaat over een jonge vrouw die zelfstandig wil zijn. Het wordt gezien als de eerste moderne Nederlandse roman en past bij de verlichting.',
  vragen:['Wie schreven Sara Burgerhart?|Betje Wolff en Aagje Deken|Annie M.G. Schmidt|Multatuli|Erasmus en Spinoza']},
 {nr:26,naam:'De patriotten',alt:['patriotten'],jaar:'1780 – 1787',tv:7,niv:6,soort:'gebeurtenis',kern:'burgers die meer invloed wilden en zich verzetten tegen stadhouder Willem V',
  g:'Pruisische soldaten maken een einde aan de macht van de patriotten',j:1787,hints:['Wij waren burgers die vonden dat het volk meer te zeggen moest krijgen.','Wij oefenden in schuttersgroepen met wapens.','Wij waren tegen stadhouder Willem V.'],ka:30,
  uitleg:'De patriotten waren burgers die vonden dat het volk meer invloed moest krijgen. Ze verzetten zich tegen stadhouder Willem V en vormden gewapende burgerwachten. In 1787 maakte een Pruisisch leger een einde aan hun macht; in 1795 kwamen ze met Franse hulp terug (de Bataafse Republiek).',
  vragen:['Tegen wie verzetten de patriotten zich?|Stadhouder Willem V|Filips II|Napoleon|Karel de Grote','Wat wilden de patriotten?|Meer invloed voor burgers in het bestuur|Een keizer uit Duitsland|Terug naar de tijd van de Romeinen|Meer macht voor de stadhouder']},
 {nr:27,naam:'Napoleon Bonaparte',alt:['napoleon','bonaparte'],jaar:'1769 – 1821',tv:8,niv:6,soort:'persoon',kern:'de Franse keizer die Nederland bij Frankrijk inlijfde',
  g:'Napoleon lijft Nederland in bij Frankrijk',j:1810,geb:1769,sterf:1821,hints:['Ik was generaal in Frankrijk en werd keizer.','Ik maakte mijn broer Lodewijk koning van Holland.','Door mij moest iedereen in Nederland een achternaam hebben.'],ka:30,
  uitleg:'Napoleon Bonaparte werd keizer van Frankrijk. Zijn broer Lodewijk werd in 1806 koning van Holland, en in 1810 lijfde Napoleon Nederland in bij Frankrijk. Hij voerde nieuwe wetten in: de burgerlijke stand, één wetboek en een vaste achternaam voor iedereen.',
  vragen:['Wat moest iedereen in Nederland door Napoleon hebben?|Een vaste achternaam|Een paard|Een eigen schip|Een televisie','Wie maakte Napoleon koning van Holland?|Zijn broer Lodewijk|Willem I|Willem van Oranje|Karel de Grote']},
 {nr:28,naam:'Koning Willem I',alt:['willem i','willem 1','koning willem 1','willem de eerste'],jaar:'1772 – 1843',tv:8,niv:6,soort:'persoon',kern:'de eerste koning van Nederland, die kanalen en wegen liet aanleggen',
  g:'Willem I wordt koning der Nederlanden',j:1815,geb:1772,sterf:1843,hints:['Ik kwam na de Franse tijd terug uit Engeland.','Ik was koning over Nederland en België samen.','Ik liet zoveel kanalen graven dat ik de koopman-koning werd genoemd.'],ka:35,
  uitleg:'Willem I werd in 1815 de eerste koning van het Verenigd Koninkrijk der Nederlanden, met België erbij. Hij liet kanalen, wegen en fabrieken aanleggen en heette daarom de koopman-koning. In 1830 scheidde België zich af.',
  vragen:['Welk land hoorde eerst bij het koninkrijk van Willem I en scheidde zich in 1830 af?|België|Duitsland|Indonesië|Luxemburg en Frankrijk','Waarom heette Willem I de koopman-koning?|Hij liet kanalen, wegen en fabrieken aanleggen voor de economie|Hij verkocht zelf vis op de markt|Hij was eerst koopman bij de VOC|Hij handelde in tulpen']},
 {nr:29,naam:'De eerste spoorlijn',alt:['eerste spoorlijn','de spoorlijn','spoorlijn'],jaar:'1839',tv:8,niv:6,soort:'gebeurtenis',kern:'de eerste trein in Nederland, tussen Amsterdam en Haarlem',
  g:'De eerste trein rijdt tussen Amsterdam en Haarlem',j:1839,hints:['Ik was er in 1839 voor het eerst in Nederland.','Mijn locomotief heette De Arend.','Ik reed tussen Amsterdam en Haarlem.'],ka:31,
  uitleg:'In 1839 reed de eerste trein van Nederland, tussen Amsterdam en Haarlem. De locomotief heette De Arend. Treinen en stoommachines hoorden bij de industriële revolutie: reizen en vervoer werden veel sneller.',
  vragen:['Tussen welke steden reed de eerste trein van Nederland?|Amsterdam en Haarlem|Rotterdam en Den Haag|Utrecht en Arnhem|Groningen en Zwolle','Hoe heette de eerste locomotief in Nederland?|De Arend|De Halve Maen|De Nachtwacht|De Ruyter']},
 {nr:30,naam:'De Grondwet',alt:['grondwet','de grondwet van 1848'],jaar:'1848',tv:8,niv:6,soort:'gebeurtenis',kern:'de grondwet van Thorbecke die de macht van de koning beperkte',
  g:'Thorbecke schrijft een nieuwe grondwet',j:1848,hints:['Ik ben een wet waar alle andere wetten zich aan moeten houden.','Door mij kreeg de koning minder macht en het parlement meer.','Thorbecke schreef mij in 1848.'],ka:35,
  uitleg:'In 1848 schreef Thorbecke een nieuwe grondwet. Daarin staat dat de ministers verantwoordelijk zijn, niet de koning, en dat de Tweede Kamer rechtstreeks wordt gekozen. Zo werd Nederland een parlementaire democratie, al mochten eerst alleen rijke mannen stemmen.',
  vragen:['Wie schreef de grondwet van 1848?|Thorbecke|Willem I|Napoleon|Hugo de Groot','Wat veranderde er door de grondwet van 1848?|De ministers in plaats van de koning werden verantwoordelijk|Iedereen moest een achternaam hebben|De slavernij werd afgeschaft|Nederland kreeg de euro','Wie mochten er na 1848 eerst stemmen?|Alleen rijke mannen|Iedereen vanaf 18 jaar|Alleen vrouwen|Alleen de koning']},
 {nr:31,naam:'Max Havelaar',alt:['multatuli'],jaar:'1860',tv:8,niv:6,soort:'voorwerp',kern:'een boek van Multatuli over het onrecht in Nederlands-Indië',
  g:'Multatuli schrijft Max Havelaar',j:1860,hints:['Ik ben een boek uit 1860.','Mijn schrijver gebruikte de naam Multatuli: ik heb veel gedragen.','Ik vertel over de uitbuiting van boeren op Java.'],ka:33,
  uitleg:'Max Havelaar (1860) is een boek van Multatuli, de schuilnaam van Eduard Douwes Dekker. Hij was ambtenaar op Java en beschreef hoe Javaanse boeren werden uitgebuit voor de Nederlandse winst. Het boek zette mensen aan het denken over de koloniën.',
  vragen:['Wat is de echte naam van Multatuli?|Eduard Douwes Dekker|Johan Thorbecke|Anton de Kom|Vincent van Gogh','Waarover gaat Max Havelaar?|De uitbuiting van boeren op Java|De bouw van de Beemster|Een koffiezaak in Rotterdam|De watersnood in Zeeland']},
 {nr:32,naam:'Het Kinderwetje van Van Houten',alt:['kinderwetje','het kinderwetje','kinderwetje van van houten'],jaar:'1874',tv:8,niv:6,soort:'gebeurtenis',kern:'de wet die fabriekswerk verbood voor kinderen jonger dan twaalf',
  g:'Het Kinderwetje van Van Houten verbiedt fabriekswerk voor jonge kinderen',j:1874,hints:['Ik ben een wet uit 1874.','Ik ben genoemd naar het Kamerlid Samuel van Houten.','Door mij mochten kinderen onder de twaalf niet meer in een fabriek werken.'],ka:32,
  uitleg:'In de negentiende eeuw werkten veel kinderen lange dagen in fabrieken. Het Kinderwetje van Samuel van Houten verbood in 1874 fabriekswerk voor kinderen jonger dan twaalf. Pas in 1901 kwam de leerplicht.',
  vragen:['Wat verbood het Kinderwetje van Van Houten?|Fabriekswerk voor kinderen jonger dan twaalf|Spelen op straat|Naar school gaan|Kinderarbeid op de boerderij','Wat kwam er in 1901 bij, na het Kinderwetje?|De leerplicht|De televisie|De euro|Het vrouwenkiesrecht']},
 {nr:33,naam:'Vincent van Gogh',alt:['van gogh'],jaar:'1853 – 1890',tv:8,niv:6,soort:'persoon',kern:'de schilder van De aardappeleters en de Zonnebloemen',
  g:'Vincent van Gogh schildert De aardappeleters',j:1885,geb:1853,sterf:1890,hints:['Ik was de zoon van een dominee uit Brabant.','In mijn leven verkocht ik bijna niets; nu ben ik wereldberoemd.','Ik schilderde zonnebloemen en sterrennachten met felle kleuren.'],ka:34,
  uitleg:'Vincent van Gogh schilderde eerst donkere doeken zoals De aardappeleters (1885). In Frankrijk ging hij met felle kleuren werken: de Zonnebloemen en De sterrennacht. Tijdens zijn leven verkocht hij bijna niets, nu is hij een van de beroemdste schilders ter wereld.',
  vragen:['Welk schilderij is van Vincent van Gogh?|De aardappeleters|De Nachtwacht|De tuin der lusten|De Atlas Maior']},
 {nr:34,naam:'Aletta Jacobs',alt:['jacobs'],jaar:'1854 – 1929',tv:8,niv:6,soort:'persoon',kern:'de eerste vrouw die in Nederland mocht studeren en arts werd',
  g:'Aletta Jacobs gaat als eerste vrouw naar de universiteit',j:1871,hints:['Ik kreeg als meisje toestemming van de minister om te studeren.','Ik werd de eerste vrouwelijke arts van Nederland.','Ik streed voor het vrouwenkiesrecht, dat er in 1919 kwam.'],ka:34,
  uitleg:'Aletta Jacobs was in 1871 de eerste vrouw die in Nederland aan een universiteit mocht studeren. Ze werd de eerste vrouwelijke arts. Ze streed voor gelijke rechten en voor vrouwenkiesrecht; in 1919 mochten vrouwen stemmen.',
  vragen:['Waarvoor streed Aletta Jacobs?|Vrouwenkiesrecht en gelijke rechten|Meer macht voor de koning|Kinderarbeid in fabrieken|Een oorlog met Engeland','Sinds wanneer mogen vrouwen in Nederland stemmen?|1919|1848|1945|1863']},
 {nr:35,naam:'De Eerste Wereldoorlog',alt:['eerste wereldoorlog','wo1','wo i','de eerste wereldoorlog'],jaar:'1914 – 1918',tv:9,niv:7,soort:'gebeurtenis',kern:'een grote oorlog in Europa waarin Nederland neutraal bleef',
  g:'De Eerste Wereldoorlog begint',j:1914,hints:['Ik duurde van 1914 tot 1918.','Soldaten lagen jarenlang in loopgraven tegenover elkaar.','Nederland deed niet mee, maar ving wel een miljoen Belgische vluchtelingen op.'],ka:40,
  uitleg:'De Eerste Wereldoorlog (1914–1918) was een gruwelijke oorlog in Europa met miljoenen doden in de loopgraven. Nederland bleef neutraal, maar mobiliseerde het leger. Er kwamen een miljoen Belgische vluchtelingen en er was voedseltekort.',
  vragen:['Wat deed Nederland in de Eerste Wereldoorlog?|Het bleef neutraal|Het vocht mee met Duitsland|Het vocht mee met Frankrijk|Het werd bezet','Waar vochten soldaten in de Eerste Wereldoorlog vaak?|In loopgraven|Op hunebedden|Op plantages|In de Beemster']},
 {nr:36,naam:'Anton de Kom',alt:['de kom'],jaar:'1898 – 1945',tv:9,niv:7,soort:'persoon',kern:'een Surinaamse schrijver en verzetsstrijder die streed tegen onrecht',
  g:'Anton de Kom schrijft Wij slaven van Suriname',j:1934,geb:1898,sterf:1945,hints:['Ik werd geboren in Paramaribo, mijn vader was nog als slaaf geboren.','Ik schreef een boek over het onrecht in Suriname.','In de Tweede Wereldoorlog zat ik in het verzet en ik stierf in een Duits kamp.'],ka:43,
  uitleg:'Anton de Kom kwam uit Suriname. In zijn boek Wij slaven van Suriname (1934) schreef hij over slavernij en uitbuiting in de kolonie. In de Tweede Wereldoorlog zat hij in het Nederlandse verzet; hij stierf in 1945 in een Duits concentratiekamp.',
  vragen:['Welk boek schreef Anton de Kom?|Wij slaven van Suriname|Max Havelaar|Het Achterhuis|Jip en Janneke']},
 {nr:37,naam:'De Tweede Wereldoorlog',alt:['tweede wereldoorlog','wo2','wo ii','de tweede wereldoorlog'],jaar:'1940 – 1945',tv:9,niv:7,soort:'gebeurtenis',kern:'de oorlog waarin Duitsland Nederland vijf jaar bezette',
  g:'Duitsland valt Nederland binnen',j:1940,hints:['Ik begon voor Nederland op 10 mei 1940.','Rotterdam werd gebombardeerd en het land werd bezet.','Op 5 mei 1945 kwam er een einde aan mij: de bevrijding.'],ka:42,
  uitleg:'Op 10 mei 1940 viel Duitsland Nederland binnen. Na het bombardement op Rotterdam gaf Nederland zich over. Vijf jaar lang was het land bezet: Joden werden weggevoerd, mensen moesten in Duitsland werken en in de Hongerwinter was er weinig eten. Op 5 mei 1945 was Nederland bevrijd.',
  vragen:['Op welke dag vieren we de bevrijding?|5 mei|4 mei|10 mei|1 juli','Welke stad werd in mei 1940 gebombardeerd?|Rotterdam|Amsterdam|Groningen|Maastricht','Wat herdenken we op 4 mei?|De doden van de oorlog|Het einde van de slavernij|De watersnood|De verjaardag van de koning']},
 {nr:38,naam:'Anne Frank',alt:['frank'],jaar:'1929 – 1945',tv:9,niv:7,soort:'persoon',kern:'een joods meisje dat een dagboek schreef toen ze ondergedoken zat',
  g:'Anne Frank duikt met haar familie onder in het Achterhuis',j:1942,geb:1929,sterf:1945,hints:['Ik kreeg op mijn dertiende verjaardag een dagboek.','Ik zat twee jaar ondergedoken in een huis aan de Prinsengracht.','Mijn dagboek is een van de meest gelezen boeken ter wereld.'],ka:42,
  uitleg:'Anne Frank was een joods meisje. Met haar familie zat ze vanaf 1942 ondergedoken in het Achterhuis in Amsterdam. Daar schreef ze haar dagboek. In 1944 werden ze verraden; Anne stierf in 1945 in kamp Bergen-Belsen. Alleen haar vader overleefde.',
  vragen:['Waar zat Anne Frank ondergedoken?|In het Achterhuis aan de Prinsengracht|In Slot Loevestein|In een hunebed|In Suriname','Wie van de familie Frank overleefde de oorlog?|Haar vader Otto|Anne|Haar zus Margot|Niemand']},
 {nr:39,naam:'Indonesië',alt:['indonesie','de onafhankelijkheid van indonesië'],jaar:'1945 – 1949',tv:9,niv:7,soort:'gebeurtenis',kern:'de oude kolonie Nederlands-Indië die na een oorlog onafhankelijk werd',
  g:'Nederland erkent de onafhankelijkheid van Indonesië',j:1949,hints:['Ik was meer dan 300 jaar een kolonie van Nederland.','Op 17 augustus 1945 riep Soekarno mijn onafhankelijkheid uit.','Na vier jaar oorlog erkende Nederland mij in 1949.'],ka:46,
  uitleg:'Na de Tweede Wereldoorlog riep Soekarno op 17 augustus 1945 de onafhankelijkheid van Indonesië uit. Nederland stuurde soldaten om de kolonie te houden; bij dit geweld vielen veel slachtoffers. In december 1949 erkende Nederland de onafhankelijkheid.',
  vragen:['Wie riep de onafhankelijkheid van Indonesië uit?|Soekarno|Anton de Kom|Multatuli|Willem Drees','Hoe heette Indonesië toen het een kolonie was?|Nederlands-Indië|Suriname|Nieuw-Amsterdam|De Antillen']},
 {nr:40,naam:'De watersnood',alt:['watersnood','watersnoodramp','de watersnoodramp'],jaar:'1953',tv:10,niv:8,soort:'gebeurtenis',kern:'de overstroming van 1953 in Zeeland en Zuid-Holland, waarna de Deltawerken kwamen',
  g:'Bij de watersnood breken de dijken in Zeeland',j:1953,hints:['Ik gebeurde in de nacht van 31 januari op 1 februari.','Een zware storm en springtij lieten de dijken doorbreken.','Na mij werden de Deltawerken gebouwd.'],ka:48,
  uitleg:'In de nacht van 31 januari op 1 februari 1953 braken bij een zware storm de dijken in Zeeland en Zuid-Holland door. Er stierven 1836 mensen. Om zo\'n ramp te voorkomen, werden de Deltawerken gebouwd, met de Oosterscheldekering.',
  vragen:['Wat werd er na de watersnood van 1953 gebouwd?|De Deltawerken|De Afsluitdijk|De Beemster|Het Achterhuis','Welke provincie werd het zwaarst getroffen door de watersnood?|Zeeland|Drenthe|Limburg|Groningen']},
 {nr:41,naam:'De televisie',alt:['televisie','tv'],jaar:'vanaf 1948',tv:10,niv:8,soort:'voorwerp',kern:'het apparaat dat vanaf de jaren vijftig het leven in de huiskamer veranderde',
  g:'De eerste officiële televisie-uitzending in Nederland',j:1951,hints:['Ik kwam na de Tweede Wereldoorlog in de Nederlandse huiskamers.','Eerst was ik zwart-wit en had ik maar één zender.','Het hele land kon tegelijk naar hetzelfde kijken.'],ka:48,
  uitleg:'In 1951 begonnen de officiële televisie-uitzendingen in Nederland. Eerst hadden weinig mensen een toestel, maar in de jaren zestig stond er in bijna elke huiskamer een tv. Iedereen zag hetzelfde nieuws en dezelfde programma\'s; de televisie veranderde hoe mensen leefden.',
  vragen:['Hoe was de televisie in het begin?|Zwart-wit, met één zender|In kleur, met honderd zenders|Alleen op de telefoon|Alleen in de bioscoop']},
 {nr:42,naam:'De haven van Rotterdam',alt:['haven van rotterdam','rotterdamse haven'],jaar:'vanaf ca. 1880',tv:10,niv:8,soort:'gebeurtenis',kern:'een van de grootste havens ter wereld, poort naar Europa',
  g:'De haven van Rotterdam wordt de grootste haven ter wereld',j:1962,hints:['Door de Nieuwe Waterweg kon ik vanaf 1872 groeien.','Ik werd lange tijd de grootste haven ter wereld.','Schepen brengen hier containers en olie voor heel Europa.'],ka:47,
  uitleg:'Door het graven van de Nieuwe Waterweg (1872) groeide de haven van Rotterdam enorm. Van 1962 tot 2004 was het de grootste haven ter wereld. Via Rotterdam gaan containers, olie en grondstoffen naar heel Europa.',
  vragen:['Welk kanaal zorgde ervoor dat de haven van Rotterdam kon groeien?|De Nieuwe Waterweg|De Afsluitdijk|De Limes|Het Noordzeekanaal in Amsterdam']},
 {nr:43,naam:'Marga Klompé',alt:['klompe','marga klompe'],jaar:'1912 – 1986',tv:10,niv:8,soort:'persoon',kern:'de eerste vrouwelijke minister van Nederland, die de bijstandswet maakte',
  g:'Marga Klompé wordt de eerste vrouwelijke minister',j:1956,geb:1912,sterf:1986,hints:['Ik was lerares scheikunde en zat in het verzet.','In 1956 werd ik de eerste vrouwelijke minister.','Ik maakte een wet zodat mensen zonder werk niet meer afhankelijk waren van liefdadigheid.'],ka:48,
  uitleg:'Marga Klompé werd in 1956 de eerste vrouwelijke minister van Nederland. Ze maakte de Algemene Bijstandswet (1965): mensen zonder inkomen kregen recht op geld van de overheid in plaats van liefdadigheid. Dat hoort bij de opbouw van de verzorgingsstaat.',
  vragen:['Welke wet maakte Marga Klompé?|De Algemene Bijstandswet|Het Kinderwetje|De grondwet van 1848|De leerplicht']},
 {nr:44,naam:'Gastarbeiders',alt:['de gastarbeiders','gastarbeider'],jaar:'1960 – 1975',tv:10,niv:8,soort:'gebeurtenis',kern:'arbeiders uit onder meer Turkije en Marokko die in de jaren zestig naar Nederland kwamen om te werken',
  g:'Nederland sluit een akkoord met Turkije om arbeiders te werven',j:1964,hints:['Wij kwamen vooral in de jaren zestig naar Nederland.','De fabrieken hadden ons nodig, omdat er te weinig arbeiders waren.','Wij kwamen onder meer uit Italië, Spanje, Turkije en Marokko.'],ka:48,
  uitleg:'In de jaren zestig was er in Nederland te weinig personeel voor fabrieken en mijnen. Bedrijven haalden arbeiders uit Italië, Spanje, Turkije en Marokko: gastarbeiders. Het idee was dat ze terug zouden gaan, maar veel bleven en haalden hun gezin over.',
  vragen:['Waarom kwamen er gastarbeiders naar Nederland?|Er waren te weinig arbeiders voor fabrieken en mijnen|Er was oorlog in Nederland|Ze kwamen op vakantie|Ze werden gedwongen door de VOC','Waarom heetten ze gastarbeiders?|Men dacht dat ze maar tijdelijk zouden blijven|Ze werkten in hotels|Ze waren te gast bij de koning|Ze kregen geen loon']},
 {nr:45,naam:'Annie M.G. Schmidt',alt:['annie mg schmidt','annie m. g. schmidt','annie schmidt'],jaar:'1911 – 1995',tv:10,niv:8,soort:'persoon',kern:'de schrijfster van Jip en Janneke en Pluk van de Petteflet',
  g:'De eerste verhaaltjes van Jip en Janneke verschijnen',j:1952,geb:1911,sterf:1995,hints:['Ik schreef versjes, liedjes en toneelstukken.','In mijn verhalen hebben kinderen vaak meer verstand dan de grote mensen.','Ik bedacht Jip en Janneke, Pluk en Otje.'],ka:48,
  uitleg:'Annie M.G. Schmidt schreef vanaf de jaren vijftig kinderboeken, liedjes en musicals, zoals Jip en Janneke, Pluk van de Petteflet en Ja zuster, nee zuster. Ze nam het op voor kinderen en eigenwijze mensen, en lachte om stijve regels.',
  vragen:['Welk boek is van Annie M.G. Schmidt?|Pluk van de Petteflet|Het Achterhuis|Max Havelaar|Sara Burgerhart']},
 {nr:46,naam:'Kolen en gas',alt:['kolen en aardgas','aardgas','de gasbel'],jaar:'1959 – nu',tv:10,niv:8,soort:'gebeurtenis',kern:'de mijnen in Limburg en het aardgas uit Groningen, dat Nederland rijk maakte',
  g:'In Slochteren wordt een enorme gasbel ontdekt',j:1959,hints:['In Limburg haalden mijnwerkers mij diep uit de grond.','In 1959 werd onder Groningen een grote voorraad van mij gevonden.','Door mijn winning kwamen er aardbevingen in Groningen.'],ka:47,
  uitleg:'Eerst haalde Nederland steenkool uit mijnen in Limburg. In 1959 werd bij Slochteren een enorme gasbel ontdekt; de mijnen sloten en bijna alle huizen gingen op aardgas. Het gas maakte Nederland rijk, maar de winning veroorzaakte aardbevingen in Groningen.',
  vragen:['Waar werd in 1959 een enorme gasbel ontdekt?|Bij Slochteren in Groningen|In Zuid-Limburg|In de Beemster|In Rotterdam','Wat was een nadeel van de gaswinning in Groningen?|Aardbevingen die huizen beschadigden|Er kwam te weinig gas|Er werd geen geld mee verdiend|De mijnen gingen open']},
 {nr:47,naam:'Het Caribisch gebied',alt:['caribisch gebied','suriname en de antillen','suriname'],jaar:'vanaf 1945',tv:10,niv:8,soort:'gebeurtenis',kern:'Suriname en de eilanden in de Caribische Zee en hun band met Nederland',
  g:'Suriname wordt onafhankelijk',j:1975,hints:['Ik hoor al sinds de zeventiende eeuw bij de geschiedenis van Nederland.','In 1954 kreeg ik zelfbestuur binnen het Koninkrijk.','Suriname werd in 1975 onafhankelijk; Aruba, Curaçao en Sint Maarten horen nog bij het Koninkrijk.'],ka:46,
  uitleg:'Suriname en de eilanden in de Caribische Zee waren lang Nederlandse koloniën met plantages. In 1954 kregen ze zelfbestuur binnen het Koninkrijk. Suriname werd in 1975 onafhankelijk; Aruba, Curaçao en Sint Maarten zijn landen binnen het Koninkrijk.',
  vragen:['Wanneer werd Suriname onafhankelijk?|1975|1863|1949|1815','Welke eilanden horen nog bij het Koninkrijk der Nederlanden?|Aruba, Curaçao en Sint Maarten|Java en Sumatra|Cuba en Jamaica|Ierland en IJsland']},
 {nr:48,naam:'Srebrenica',jaar:'1995',tv:10,niv:8,soort:'gebeurtenis',kern:'de stad in Bosnië waar in 1995 duizenden moslimmannen werden vermoord terwijl Nederlandse VN-soldaten er waren',
  g:'In Srebrenica worden duizenden moslimmannen vermoord',j:1995,hints:['Ik ben een stad in Bosnië.','Nederlandse VN-soldaten (Dutchbat) moesten mij beschermen.','In juli 1995 werden hier ruim 8000 moslimmannen en jongens vermoord.'],ka:44,
  uitleg:'In de oorlog in Joegoslavië moesten Nederlandse VN-soldaten (Dutchbat) de stad Srebrenica beschermen. In juli 1995 veroverde het Bosnisch-Servische leger de stad en vermoordde ruim 8000 moslimmannen en jongens. Het is de grootste massamoord in Europa sinds de Tweede Wereldoorlog.',
  vragen:['Wie moesten Srebrenica beschermen?|Nederlandse VN-soldaten (Dutchbat)|De VOC|Patriotten|Romeinse legioenen']},
 {nr:49,naam:'Europa',alt:['europese unie','de europese unie','de eu','eu'],jaar:'vanaf 1945',tv:10,niv:8,soort:'gebeurtenis',kern:'de samenwerking tussen Europese landen na de Tweede Wereldoorlog, nu de Europese Unie',
  g:'Nederland betaalt voortaan met de euro',j:2002,hints:['Na de Tweede Wereldoorlog wilden landen nooit meer oorlog met elkaar.','Het begon met samenwerken in kolen en staal en later een gemeenschappelijke markt.','Nu heten we de Europese Unie en betalen veel landen met de euro.'],ka:47,
  uitleg:'Na de Tweede Wereldoorlog gingen Europese landen samenwerken, zodat er nooit meer oorlog zou komen. Nederland was er vanaf het begin bij: eerst kolen en staal (1951), later de EEG (1957). Nu is het de Europese Unie, en sinds 2002 betalen we met de euro.',
  vragen:['Waarom begonnen Europese landen na 1945 samen te werken?|Om nooit meer oorlog met elkaar te voeren|Om samen koloniën te veroveren|Om één koning te kiezen|Om de televisie uit te vinden','Sinds wanneer betalen we in Nederland met de euro?|2002|1948|1975|1995']},
 {nr:50,naam:'Het Oranjegevoel',alt:['oranjegevoel','oranje gevoel'],jaar:'1974 – nu',tv:10,niv:8,soort:'gebeurtenis',kern:'het samen supporteren in oranje bij sport en op Koningsdag',
  g:'Het Nederlands elftal speelt de WK-finale in West-Duitsland',j:1974,hints:['Ik ontstond vooral bij het voetbal vanaf 1974.','Dan kleuren straten oranje en hangen er vlaggen.','Op Koningsdag en bij grote toernooien voelen veel mensen mij.'],ka:48,
  uitleg:'Bij het WK voetbal van 1974 trok het Nederlands elftal massa\'s supporters in het oranje. Sindsdien kleuren straten oranje bij grote toernooien en op Koningsdag. Het oranjegevoel laat zien hoe mensen zich samen Nederlander voelen, ook al is Nederland heel divers.',
  vragen:['Waar komt de kleur oranje vandaan?|Van het koningshuis, het Huis van Oranje|Van de vlag van Spanje|Van de kleur van tulpen|Van de VOC-vlag']}
];
CANON.forEach(c=>{ c.id='c'+c.nr; c.alt=c.alt||[] });
const VENSTER = Object.fromEntries(CANON.map(c=>[c.nr,c]));
const vensterNiv = n => CANON.filter(c=>c.niv===n);
const vensterTot = n => CANON.filter(c=>c.niv<=Math.min(8,n));

// Kenmerkende aspecten volgens SLO, onderbouw havo/vwo (nummers van de officiële lijst; vmbo = ook in de vmbo-lijst).
// ka = tekst zoals SLO hem noemt, uitleg = in gewone woorden, vb = een voorbeeld uit de canon of de methode.
const KA = [
 {nr:1,tv:1,vmbo:1,ka:'De levenswijze van jagers en verzamelaars',uitleg:'Mensen trokken rond en leefden van wat de natuur gaf.',vb:'Trijntje at vis, wild en noten.'},
 {nr:2,tv:1,vmbo:1,ka:'Het ontstaan van landbouw en landbouwsamenlevingen',uitleg:'Mensen gingen op één plek wonen, verbouwden gewassen en hielden vee.',vb:'De bouwers van de hunebedden waren boeren.'},
 {nr:4,tv:2,vmbo:0,ka:'Burgerschap en wetenschappelijk denken in de Griekse stadstaat',uitleg:'In Athene bestuurden vrije mannen samen de stad, en denkers zochten verklaringen zonder goden.',vb:'In Athene stemden burgers op de volksvergadering.'},
 {nr:7,tv:2,vmbo:1,ka:'De verspreiding van de Grieks-Romeinse cultuur en de confrontatie met de Germaanse cultuur',uitleg:'Het Romeinse Rijk bracht steden, wegen en Latijn mee en kwam in contact en conflict met Germaanse volken.',vb:'Langs de limes handelden Romeinen en Germanen met elkaar.'},
 {nr:8,tv:2,vmbo:1,ka:'Het christendom in het Romeinse Rijk: van verboden tot enig toegestane godsdienst',uitleg:'Christenen werden eerst vervolgd, maar rond 380 werd het christendom de enige toegestane godsdienst.',vb:'Keizer Theodosius maakte het christendom tot staatsgodsdienst.'},
 {nr:9,tv:3,vmbo:1,ka:'De verspreiding van het christendom in Europa',uitleg:'Monniken trokken rond om volken te bekeren tot het christendom.',vb:'Willibrord bekeerde de Friezen.'},
 {nr:10,tv:3,vmbo:1,ka:'Het ontstaan en de verspreiding van de islam',uitleg:'De profeet Mohammed begon rond 610 de islam, die zich snel verspreidde van Arabië tot Spanje.',vb:'In 711 bereikten moslims Spanje.'},
 {nr:11,tv:3,vmbo:1,ka:'Hofstelsel en horigheid',uitleg:'Boeren woonden op het land van een heer, moesten voor hem werken en mochten niet zomaar weg.',vb:'Een horige boer werkte drie dagen per week op het land van de heer.'},
 {nr:12,tv:3,vmbo:0,ka:'De verhouding tussen heer en vazal',uitleg:'Een heer gaf land in leen aan een vazal; de vazal beloofde trouw en hulp in de strijd.',vb:'Karel de Grote gaf land aan graven die voor hem bestuurden.'},
 {nr:13,tv:4,vmbo:1,ka:'Opkomst van handel en het ontstaan van steden',uitleg:'Boeren produceerden meer dan ze nodig hadden, er kwam handel en markten groeiden uit tot steden.',vb:'Deventer en Kampen werden rijk door de Hanze.'},
 {nr:14,tv:4,vmbo:1,ka:'Opkomst van de stedelijke burgerij en toenemende zelfstandigheid van steden',uitleg:'Kooplieden en ambachtslieden in de steden kregen rechten en bestuurden hun stad zelf.',vb:'Steden kochten stadsrechten van hun heer.'},
 {nr:15,tv:4,vmbo:0,ka:'De strijd tussen kerk en staat',uitleg:'De paus en de keizer streden over de vraag wie de hoogste macht had.',vb:'De investituurstrijd ging over wie bisschoppen mocht benoemen.'},
 {nr:17,tv:4,vmbo:1,ka:'Het begin van staatsvorming en centralisatie',uitleg:'Vorsten bouwden aan één sterk bestuur met eigen ambtenaren, belastingen en een leger.',vb:'De hertogen van Bourgondië voegden gewesten samen.'},
 {nr:18,tv:5,vmbo:1,ka:'Het begin van de Europese overzeese expansie',uitleg:'Europeanen zeilden naar andere werelddelen om te handelen en gebieden te veroveren.',vb:'Columbus bereikte in 1492 Amerika.'},
 {nr:19,tv:5,vmbo:0,ka:'Veranderend mens- en wereldbeeld in de renaissance',uitleg:'Mensen gingen weer naar de klassieke oudheid kijken en zelf onderzoeken, met de mens in het middelpunt.',vb:'Erasmus bestudeerde de oude teksten opnieuw.'},
 {nr:21,tv:5,vmbo:1,ka:'De Reformatie en de splitsing in de christelijke kerk',uitleg:'Luther en Calvijn bekritiseerden de katholieke kerk; er ontstonden protestantse kerken.',vb:'Bij de Beeldenstorm van 1566 vernielden protestanten beelden in kerken.'},
 {nr:22,tv:5,vmbo:1,ka:'De Opstand en het ontstaan van een onafhankelijke Nederlandse staat',uitleg:'De Nederlanden vochten tegen Filips II en zo ontstond de Republiek.',vb:'Willem van Oranje leidde de Opstand.'},
 {nr:23,tv:6,vmbo:1,ka:'Het streven van vorsten naar absolute macht',uitleg:'Koningen wilden alleen regeren, zonder dat iemand hun macht beperkte.',vb:'Lodewijk XIV van Frankrijk zei: de staat, dat ben ik.'},
 {nr:24,tv:6,vmbo:1,ka:'Burgerlijk bestuur en stedelijke cultuur in Nederland',uitleg:'In de Republiek bestuurden rijke burgers (regenten), en kunst en wetenschap bloeiden.',vb:'Rembrandt schilderde de Amsterdamse schutterij.'},
 {nr:25,tv:6,vmbo:1,ka:'Ontstaan van handelskapitalisme en begin van een wereldeconomie',uitleg:'Kooplieden investeerden geld in handel over de hele wereld om winst te maken.',vb:'Aandeelhouders van de VOC deelden in de winst.'},
 {nr:26,tv:6,vmbo:0,ka:'De wetenschappelijke revolutie',uitleg:'Geleerden gingen kennis zoeken door waarnemen, meten en proeven doen.',vb:'Huygens vond het slingeruurwerk uit.'},
 {nr:27,tv:7,vmbo:0,ka:'Het denken over staat en maatschappij in de Verlichting',uitleg:'Denkers vonden dat je met je verstand de samenleving kon verbeteren en dat mensen rechten hebben.',vb:'Montesquieu bedacht de scheiding der machten.'},
 {nr:29,tv:7,vmbo:1,ka:'Slavenarbeid op plantages en de opkomst van het abolitionisme',uitleg:'Op plantages werkten tot slaaf gemaakte mensen onder dwang; abolitionisten wilden de slavernij afschaffen.',vb:'Suiker uit Suriname werd verbouwd door tot slaaf gemaakte mensen.'},
 {nr:30,tv:7,vmbo:1,ka:'Het streven naar grondrechten en naar politieke invloed van de burgerij in de Franse en Bataafse revolutie',uitleg:'Burgers eisten rechten en invloed en verdreven de koning of stadhouder.',vb:'In 1795 werd de Bataafse Republiek uitgeroepen.'},
 {nr:31,tv:8,vmbo:1,ka:'De industriële revolutie en de opkomst van emancipatiebewegingen',uitleg:'Machines en fabrieken veranderden het werk; arbeiders, vrouwen en andere groepen kwamen op voor hun rechten.',vb:'Aletta Jacobs streed voor vrouwenrechten.'},
 {nr:34,tv:8,vmbo:1,ka:'Het moderne imperialisme',uitleg:'Industriële landen veroverden grote gebieden in Afrika en Azië voor grondstoffen en afzetmarkten.',vb:'Nederland breidde zijn gezag uit over heel Nederlands-Indië.'},
 {nr:35,tv:8,vmbo:1,ka:'Het ontstaan van een parlementair stelsel en de toename van volksinvloed',uitleg:'Het parlement kreeg meer macht en steeds meer mensen mochten stemmen.',vb:'De grondwet van 1848 en het algemeen kiesrecht.'},
 {nr:36,tv:8,vmbo:0,ka:'De politiek-maatschappelijke stromingen nationalisme, liberalisme en socialisme',uitleg:'Er ontstonden grote ideeën over hoe de samenleving eruit moest zien, en daaruit politieke partijen.',vb:'Socialisten kwamen op voor de arbeiders.'},
 {nr:38,tv:9,vmbo:0,ka:'Het totalitair karakter van het communistisch politiek systeem',uitleg:'In de Sovjet-Unie had één partij alle macht en controleerde ze het hele leven van de mensen.',vb:'Stalin liet tegenstanders in werkkampen opsluiten.'},
 {nr:39,tv:9,vmbo:1,ka:'De economische wereldcrisis',uitleg:'Na de beurskrach van 1929 raakten miljoenen mensen hun werk kwijt.',vb:'In de jaren dertig stonden werklozen in de rij voor steun.'},
 {nr:41,tv:9,vmbo:1,ka:'Het racistisch en totalitair karakter van het nationaalsocialisme',uitleg:'Hitler en de nazi\'s wilden alle macht en zagen Joden en andere groepen als minderwaardig.',vb:'Joden mochten in Duitsland geen gewone baan meer hebben.'},
 {nr:42,tv:9,vmbo:1,ka:'De Duitse bezetting en de Jodenvervolging',uitleg:'Duitsland bezette Nederland en voerde meer dan 100.000 Nederlandse Joden weg naar vernietigingskampen.',vb:'Anne Frank dook onder in het Achterhuis.'},
 {nr:45,tv:10,vmbo:1,ka:'De blokvorming tussen Oost en West en de Koude Oorlog',uitleg:'De Verenigde Staten en de Sovjet-Unie stonden tegenover elkaar met atoomwapens, zonder rechtstreeks oorlog te voeren.',vb:'De Berlijnse Muur scheidde Oost en West tot 1989.'},
 {nr:46,tv:10,vmbo:1,ka:'Nationalistische bewegingen in de koloniën en het streven naar onafhankelijkheid',uitleg:'Volken in de koloniën wilden zelf over hun land beslissen en werden onafhankelijk.',vb:'Indonesië werd in 1949 erkend als onafhankelijk land.'},
 {nr:47,tv:10,vmbo:0,ka:'De Europese integratie',uitleg:'Europese landen gingen steeds nauwer samenwerken, tot de Europese Unie.',vb:'Sinds 2002 betalen we met de euro.'},
 {nr:48,tv:10,vmbo:1,ka:'Sociaal-culturele veranderingen en toenemende pluriformiteit vanaf de jaren \'60',uitleg:'Jongeren, vrouwen en nieuwe groepen veranderden de samenleving; Nederland werd veelkleuriger.',vb:'Gastarbeiders en hun gezinnen bleven in Nederland wonen.'}
];
const KAN = Object.fromEntries(KA.map(k=>[k.nr,k]));
// de canon-ka's die niet in de SLO-onderbouwlijst staan, worden aan het dichtstbijzijnde aspect gekoppeld
CANON.forEach(c=>{ if(!KAN[c.ka]){ const k=KA.filter(x=>x.tv===c.tv); c.ka=k.length?k[0].nr:null } if(c.ka&&KAN[c.ka].tv!==c.tv){ const k=KA.filter(x=>x.tv===c.tv); if(k.length) c.ka=k.find(x=>x.nr>=c.ka)?k.find(x=>x.nr>=c.ka).nr:k[k.length-1].nr } });

// ===== Hulpfuncties voor de vragenbank en het domein Tijd (eeuwen, ordenen, rekenen met tijd, perioden) =====
// Eeuwen: het jaar 1450 ligt in de 15e eeuw. Jaren die op 00 eindigen laten we weg: methodes rekenen 1600 de ene
// keer tot de 16e en de andere keer tot de 17e eeuw. Zo is elke vraag eenduidig.
const ODD = (a,n,r,uit=[]) => { const s=new Set(uit.map(x=>String(x).toLowerCase())); const o=[]; for(const x of r.shuffle(a)){ const k=String(x).toLowerCase(); if(!s.has(k)){ s.add(k); o.push(x) } if(o.length>=n) break } return o };
// meerkeuze-leerdoel: maak(r) geeft {vraag, goed, fout:[...], uitleg, open?, openVraag?, alt?}
// Extra vraagvormen (allemaal met dezelfde r, zodat een opgave met dezelfde seed altijd gelijk is):
//   volgMaak(r,v) → {vraag, delen:[oud…nieuw], uitleg}            tijdlijn: in de goede volgorde zetten
//   sabMaak(r,v)  → {intro, stappen, fout, vraag, juist, alt, uitleg}  wat klopt er niet? (zin aantikken en verbeteren)
//   tikMaak(r,v)  → {vraag, woorden, goed:[i], uitleg}             alle goede zinnen aantikken
//   tweeMaak(r,v) → {intro, delen:[{vraag,goed,fout}], uitleg}    combinatievraag: twee vragen bij één bron of venster
// Geeft een hook null terug, dan kiest de vraagmotor voor deze opgave een andere vorm.
function MC(def){
  const d=Object.assign({
    gen:r=>{ const v=def.maak(r); v.fout=ODD(v.fout,3,r,[v.goed]);
      if(def.volgMaak) v.volg=def.volgMaak(r,v); if(def.sabMaak) v.sab=def.sabMaak(r,v); if(def.tikMaak) v.tik=def.tikMaak(r,v);
      if(def.tweeMaak){ const t=def.tweeMaak(r,v); if(t) t.delen.forEach(x=>{ x.fout=ODD(x.fout,3,r,[x.goed]) }); v.twee=t }
      return v },
    vraag:(v,vorm)=>vorm==='open'&&v.openVraag?v.openVraag:v.vraag,
    opties:v=>[[v.goed,true]].concat(v.fout.map(f=>[f,false,v.fb||'',def.tag||''])),
    goedUitleg:v=>v._u||v.uitleg||''
  },def);
  if(def.open){ d.antw=v=>v.open; d.alt=v=>v.alt||[]; d.tikfout=true }
  if(def.volgMaak) d.volg=v=>v.volg; if(def.sabMaak) d.sab=v=>v.sab; if(def.tikMaak) d.tik=v=>v.tik; if(def.tweeMaak) d.twee=v=>v.twee;
  return L(d);
}
// meerkeuze uit een lijst met regels 'vraag|goed|fout|fout|fout|uitleg:...'
function lijstMC(regel){ const d=regel.split('|').map(x=>x.trim()); let uitleg=''; if(/^uitleg:/.test(d[d.length-1])) uitleg=d.pop().slice(7).trim(); const [vraag,goed,...fout]=d; return {vraag,goed,fout,uitleg} }
const Cap = s => s.charAt(0).toUpperCase()+s.slice(1);
const mid = s => s.replace(/^(De|Het) (?=[A-Z])/, m=>m.toLowerCase()); // canontitel midden in een zin: "de Hanze"
const eeuwVan = j => j>0 ? Math.floor((j-1)/100)+1 : Math.floor((-j-1)/100)+1;
const jTekst = j => j<0 ? `${-j} v.Chr.` : String(j);
const eeuwTekst = j => j<0 ? `${eeuwVan(j)}e eeuw v.Chr.` : `${eeuwVan(j)}e eeuw`;
const TELW = ['','eerste','tweede','derde','vierde','vijfde','zesde','zevende','achtste','negende','tiende','elfde','twaalfde','dertiende','veertiende','vijftiende','zestiende','zeventiende','achttiende','negentiende','twintigste','eenentwintigste'];
const tvVanJaar = j => TIJDVAKKEN.find(t=>j>=t.van&&j<t.tot)||TIJDVAKKEN[9];
// focus: welke tijdvakken horen bij een niveau
const FOCUS = {1:[1],2:[2,3],3:[4],4:[5],5:[6],6:[7,8],7:[9],8:[10],9:[1,2,3,4],10:[5,6,7],11:[8,9,10],12:[1,2,3,4,5,6,7,8,9,10]};
const tvTot = n => n>=9 ? 10 : Math.max(...FOCUS[n]);   // tijdvakken die een leerling op niveau n al heeft gehad
const band = n => n<=4?1:n<=8?2:3;

for(let n=1;n<=12;n++){
  // ---- eeuw van een jaartal (open en meerkeuze) ----
  MC({id:`T${n}.eeuw`,niv:n,dom:'T',sub:'eeuwen',naam:'In welke eeuw ligt dit jaar?',open:true,flits:true,
    uitleg:'De eeuw vind je zo: kijk naar de honderdtallen en tel er één bij op. Het jaar 1450 ligt in de 15e eeuw, want 14 + 1 = 15. De eerste eeuw liep van het jaar 1 tot en met 100.',
    maak:r=>{ let j; do{ j = n<=2 ? r.int(1000,2025) : r.int(101,2025) }while(j%100===0);
      const e=eeuwVan(j); const vb=Math.floor(j/100);
      return {vraag:`In welke eeuw ligt het jaar <b>${j}</b>?`,goed:`${e}e eeuw`,fout:[`${e-1}e eeuw`,`${e+1}e eeuw`,`${e+2}e eeuw`].filter(x=>!/^0|^-/.test(x)),
        open:String(e),alt:[`${e}e`,`${e}de`,`${e}e eeuw`,`${e}de eeuw`,TELW[e]||'',(TELW[e]||'')+' eeuw'].filter(Boolean),
        uitleg:`${j} begint met ${vb}. Tel er één bij op: ${vb} + 1 = ${e}. Het jaar ${j} ligt dus in de ${e}e eeuw.`} },
    koppel:(v,r)=>{ const es=r.shuffle(Array.from({length:n<=2?10:20},(x,i)=>i+(n<=2?11:2))).slice(0,4);
      return {vraag:'Koppel elk jaartal aan de goede eeuw.',paren:es.map(e=>{ let j; do{ j=(e-1)*100+r.int(1,e===21?25:99) }while(j%100===0); return [String(j),`${e}e eeuw`] })} } });
  // ---- jaren van een eeuw ----
  MC({id:`T${n}.jaren`,niv:n,dom:'T',sub:'eeuwen',naam:'Welke jaren horen bij een eeuw?',open:true,
    uitleg:'De 15e eeuw zijn de jaren 1401 tot en met 1500, ongeveer de jaren veertienhonderd. De eeuw is altijd één hoger dan de honderdtallen.',
    maak:r=>{ const e=r.int(n<=2?11:2,21); const a=(e-1)*100;
      return {vraag:`Welke jaren horen bij de <b>${e}e eeuw</b>?`,openVraag:`Met welk jaar <b>begint</b> de ${e}e eeuw? Typ het jaartal.`,open:String(a+1),goed:`De jaren ${a+1} tot en met ${a+100}`,fout:[`De jaren ${a+101} tot en met ${a+200}`,`De jaren ${a-99} tot en met ${a}`,`De jaren ${e*10} tot en met ${e*10+9}`,`De jaren ${e}01 tot en met ${e+1}00`],
        uitleg:`De ${e}e eeuw zijn de jaren ${a+1} tot en met ${a+100}, ongeveer de jaren ${a}–${a+99}.`} },
    koppel:(v,r)=>{ const es=r.shuffle(Array.from({length:21-(n<=2?11:2)+1},(x,i)=>i+(n<=2?11:2))).slice(0,4);
      return {vraag:'Koppel elke eeuw aan de goede jaren.',paren:es.map(e=>[`${e}e eeuw`,`${(e-1)*100+1} – ${e*100}`])} } });
  // ---- ordenen ----
  if(n===1){
    L({id:`T1.orden`,niv:1,dom:'T',sub:'ordenen',naam:'Tijdvakken in de goede volgorde',uitleg:'Er zijn tien tijdvakken. Het eerste is de tijd van jagers en boeren, het laatste de tijd van televisie en computer. Wat het langst geleden is, komt eerst.',
      gen:r=>{ const k=r.int(3,4); const s=r.shuffle(TIJDVAKKEN).slice(0,k).sort((a,b)=>a.nr-b.nr); return {s} },
      vraag:v=>'Zet de tijdvakken in de goede volgorde: wat het langst geleden is eerst.',
      volg:v=>({vraag:'Zet de tijdvakken in de goede volgorde: wat het langst geleden is eerst.',delen:v.s.map(t=>`Tijd van ${tvKlein(t)}`)}),
      opties:v=>{ const g=v.s[0]; return [[`Tijd van ${tvKlein(g)}`,true]].concat(v.s.slice(1).map(t=>[`Tijd van ${tvKlein(t)}`,false,'Kijk welk tijdvak het langst geleden is.','volgorde'])) },
      goedUitleg:v=>'De volgorde is: '+v.s.map(t=>`${t.nr}. ${t.naam} (${t.jaren})`).join(', ')+'.'});
    // vraag bij de meerkeuze: welk tijdvak was het eerst?
    LD['T1.orden'].vraag=v=>'Welk van deze tijdvakken was <b>het eerst</b>?';
  } else {
    L({id:`T${n}.orden`,niv:n,dom:'T',sub:'ordenen',naam:'Gebeurtenissen ordenen op de tijdlijn',uitleg:'Bij ordenen zet je gebeurtenissen van lang geleden naar nu. Weet je de jaartallen niet precies? Kijk dan eerst in welk tijdvak iets hoort.',
      gen:r=>{ const k=n<=4?3:n<=8?4:5; const pool=n>=9?CANON:vensterTot(n); let s; do{ s=r.shuffle(pool).slice(0,k) }while(new Set(s.map(c=>c.j)).size<k); s.sort((a,b)=>a.j-b.j); return {s} },
      vraag:v=>'Welke gebeurtenis was <b>het eerst</b>?',
      volg:v=>({vraag:'Zet de gebeurtenissen in de goede volgorde: van lang geleden naar nu.',delen:v.s.map(c=>c.g)}),
      opties:v=>[[v.s[0].g,true]].concat(v.s.slice(1).map(c=>[c.g,false,'Kijk eerst in welk tijdvak elke gebeurtenis hoort.','volgorde'])),
      goedUitleg:v=>v.s.map(c=>`${c.g} (${jTekst(c.j)})`).join(' → ')+'.'});
  }
  // ---- jaartal → tijdvak ----
  if(n>=2) MC({id:`T${n}.tijdvakjaar`,niv:n,dom:'T',sub:'perioden',naam:'In welk tijdvak valt dit jaar?',flits:true,open:true,
    uitleg:'Elk tijdvak heeft vaste jaren. Tijdvak 3 is 500–1000 en tijdvak 4 is 1000–1500. Daarna duurt elk tijdvak een eeuw: 1500–1600 is tijdvak 5, 1600–1700 tijdvak 6, enzovoort. Alleen tijdvak 9 (1900–1950) en tijdvak 10 (1950–nu) zijn anders.',
    maak:r=>{ const max=tvTot(n); let j,t; do{ j = r.ja(.15)&&max>=2 ? -r.int(1,29)*100-r.int(1,99) : r.int(1,2024); t=tvVanJaar(j) }while(t.nr>max||j%50===0);
      return {vraag:`In welk tijdvak valt het jaar <b>${jTekst(j)}</b>?`,openVraag:`In welk tijdvak valt het jaar <b>${jTekst(j)}</b>? <span class="zacht klein">Typ de naam of het nummer van het tijdvak.</span>`,open:t.naam,alt:tvAlt(t.nr),goed:tvNaam(t.nr),fout:TIJDVAKKEN.filter(x=>x.nr!==t.nr&&Math.abs(x.nr-t.nr)<=3).map(x=>tvNaam(x.nr)),
        uitleg:`${jTekst(j)} valt in tijdvak ${t.nr}, de tijd van ${tvKlein(t)} (${t.jaren}).`} },
    koppel:(v,r)=>{ const ts=r.shuffle(TIJDVAKKEN.filter(x=>x.nr<=Math.max(4,tvTot(n))&&x.nr>=2)).slice(0,4);
      return {vraag:'Koppel elk jaartal aan het goede tijdvak.',paren:ts.map(t=>{ const lo=Math.max(t.van,-2900), j=lo+Math.floor((t.tot-lo)*(.2+.6*r.f()))||1; return [jTekst(j),tvNaam(t.nr)] })} } });
  // ---- tijdbegrippen (laag) en perioden (hoog) ----
  if(n<=5) MC({id:`T${n}.begrip`,niv:n,dom:'T',sub:'perioden',naam:'Woorden over tijd',
    uitleg:'Een decennium is 10 jaar, een eeuw 100 jaar en een millennium 1000 jaar. v.Chr. betekent voor Christus: vóór het jaar 1 van onze jaartelling.',
    maak:r=>lijstMC(r.pick(TIJDWOORDEN.filter(x=>x.n<=n)).r),
    koppel:(v,r)=>{ const ks=r.shuffle(TIJDWOORDEN.filter(x=>x.n<=n).map(x=>lijstMC(x.r))).slice(0,4); return {vraag:'Koppel elke vraag aan het goede antwoord.',paren:ks.map(q=>[q.vraag,q.goed])} } });
  if(n>=5){
    MC({id:`T${n}.periode`,niv:n,dom:'T',sub:'perioden',naam:'Prehistorie, oudheid, middeleeuwen, vroegmoderne en moderne tijd',
      uitleg:'Historici delen de tijd ook in grote perioden in: prehistorie (tijdvak 1), oudheid (tijdvak 2), middeleeuwen (tijdvak 3 en 4), vroegmoderne tijd (tijdvak 5 tot en met 7) en moderne tijd (tijdvak 8 tot en met 10).',
      maak:r=>{ const t=r.pick(TIJDVAKKEN.filter(x=>x.nr<=tvTot(n))); const P=['prehistorie','oudheid','middeleeuwen','vroegmoderne tijd','moderne tijd'];
        return r.ja() ? {vraag:`Bij welke grote periode hoort tijdvak ${t.nr}, de tijd van ${tvKlein(t)}?`,goed:Cap(t.periode),fout:P.filter(p=>p!==t.periode).map(Cap),uitleg:`Tijdvak ${t.nr} hoort bij de ${t.periode}.`}
          : (()=>{ const c=r.pick(vensterTot(n).filter(c=>c.tv<=tvTot(n))); const p=TV(c.tv).periode; return {vraag:`In welke grote periode hoort <b>${mid(c.naam)}</b>?`,goed:Cap(p),fout:P.filter(x=>x!==p).map(Cap),uitleg:`${c.naam} hoort bij tijdvak ${c.tv}, de tijd van ${tvKlein(TV(c.tv))}: dat is de ${p}.`} })() },
      volgMaak:r=>{ const P=['prehistorie','oudheid','middeleeuwen','vroegmoderne tijd','moderne tijd']; const k=r.int(3,4), weg=r.shuffle(P).slice(0,5-k); const s=P.filter(p=>!weg.includes(p));
        return {vraag:'Zet deze grote perioden op de tijdlijn: de oudste bovenaan.',delen:s.map(Cap),uitleg:'Prehistorie → oudheid → middeleeuwen → vroegmoderne tijd → moderne tijd.'} } });
  }
  if(n>=3){
    // ---- rekenen met tijd ----
    MC({id:`T${n}.reken`,niv:n,dom:'T',sub:'rekenen',naam:'Rekenen met jaartallen',open:true,
      uitleg:'Hoeveel jaar tussen twee jaartallen? Trek het kleinste jaartal af van het grootste. Van 1568 tot 1648 is 1648 − 1568 = 80 jaar.',
      maak:r=>{ const pool=(n>=9?CANON:vensterTot(n)).filter(c=>c.j>0); let a,b; do{ [a,b]=r.shuffle(pool).slice(0,2) }while(a.j===b.j); if(a.j>b.j)[a,b]=[b,a];
        const d=b.j-a.j; return {vraag:`${a.g} in ${a.j}. ${b.g} in ${b.j}. <b>Hoeveel jaar</b> zit daartussen?`,goed:`${d} jaar`,fout:[`${d+100} jaar`,`${Math.max(1,d-10)} jaar`,`${d+10} jaar`,`${d*2} jaar`],
          open:String(d),alt:[`${d} jaar`],uitleg:`${b.j} − ${a.j} = ${d} jaar.`} },
      koppel:(v,r)=>{ const ds=new Set(), paren=[]; let k=0; while(paren.length<4&&k++<50){ const a=r.int(1,19)*100+r.int(0,9)*10, d=r.int(1,30)*5; if(ds.has(d)) continue; ds.add(d); paren.push([`${a} → ${a+d}`,`${d} jaar`]) }
        return {vraag:'Hoeveel jaar zit ertussen? Koppel elk tweetal jaartallen aan het goede aantal jaren.',paren} } });
  }
  if(n>=5){
    MC({id:`T${n}.leeftijd`,niv:n,dom:'T',sub:'rekenen',naam:'Hoe oud werd iemand?',open:true,
      uitleg:'Hoe oud iemand werd, reken je uit met het sterfjaar min het geboortejaar. Was de persoon nog niet jarig geweest in dat jaar, dan is hij een jaar jonger; daarom tellen beide antwoorden goed.',
      maak:r=>{ const c=r.pick(vensterTot(n).filter(c=>c.geb&&c.sterf)); const d=c.sterf-c.geb;
        return {vraag:`${c.naam} werd geboren in ${c.geb} en stierf in ${c.sterf}. <b>Hoe oud</b> werd ${c.naam} ongeveer?`,goed:`${d} jaar`,fout:[`${d+10} jaar`,`${Math.max(5,d-10)} jaar`,`${d+20} jaar`,`${d+30} jaar`],
          open:String(d),alt:[`${d} jaar`,String(d-1),`${d-1} jaar`,`ongeveer ${d} jaar`,`ongeveer ${d}`],uitleg:`${c.sterf} − ${c.geb} = ${d}. ${c.naam} werd ${d} jaar (of ${d-1}, als de verjaardag in dat jaar nog niet geweest was).`} } });
  }
  if(n>=4){
    MC({id:`T${n}.vchr`,niv:n,dom:'T',sub:'eeuwen',naam:'Jaren voor Christus',
      uitleg:'Voor Christus tel je terug: 500 v.Chr. is langer geleden dan 300 v.Chr. Het jaar 450 v.Chr. ligt in de 5e eeuw v.Chr.',
      maak:r=>{ if(r.ja()){ let j; do{ j=-r.int(101,3000) }while(j%100===0); const e=eeuwVan(j);
          return {vraag:`In welke eeuw ligt het jaar <b>${jTekst(j)}</b>?`,goed:`${e}e eeuw v.Chr.`,fout:[`${e}e eeuw na Chr.`,`${e+1}e eeuw v.Chr.`,`${Math.max(1,e-1)===e?e+2:e-1}e eeuw v.Chr.`],uitleg:`Ook voor Christus tel je één bij de honderdtallen op: ${jTekst(j)} ligt in de ${e}e eeuw v.Chr.`} }
        const a=r.int(2,30)*100, b=a+r.int(1,9)*100; const z=[`${b} v.Chr.`,`${a} v.Chr.`,`${r.int(1,9)*100} n.Chr.`,`${a+50} n.Chr.`];
        return {vraag:'Welk jaartal is <b>het langst geleden</b>?',goed:z[0],fout:z.slice(1),uitleg:`${b} v.Chr. is het langst geleden: bij jaren voor Christus is een groter getal langer geleden.`} },
      volgMaak:r=>{ const a=r.int(3,30)*100, b=a-r.int(1,2)*100, c=r.int(1,9)*100, d=c+r.int(3,9)*100+50;
        const s=[`${a} v.Chr.`,`${b} v.Chr.`,`${c} n.Chr.`,`${d} n.Chr.`];
        return {vraag:'Zet deze jaartallen op de tijdlijn: het langst geleden bovenaan.',delen:s,uitleg:`${s.join(' → ')}. Voor Christus: hoe groter het getal, hoe langer geleden.`} } });
  }
}
// woorden over tijd: n = vanaf welk niveau
const TIJDWOORDEN = [
 {n:1,r:'Hoeveel jaar is een eeuw?|100 jaar|10 jaar|1000 jaar|50 jaar|uitleg:Een eeuw is honderd jaar.'},
 {n:1,r:'Hoeveel jaar is een decennium?|10 jaar|100 jaar|1000 jaar|12 jaar|uitleg:Een decennium is tien jaar, bijvoorbeeld de jaren zestig.'},
 {n:1,r:'Hoeveel jaar is een millennium?|1000 jaar|100 jaar|10 jaar|10.000 jaar|uitleg:Een millennium is duizend jaar.'},
 {n:1,r:'Wat betekent v.Chr.?|Voor Christus: voor het jaar 1|Van Christus: in het jaar 1|Vandaag: dit jaar|Voorgaande eeuw|uitleg:v.Chr. betekent voor Christus: de jaren vóór het begin van onze jaartelling.'},
 {n:1,r:'Wat is een tijdlijn?|Een lijn waarop je gebeurtenissen op volgorde van tijd zet|Een klok die de tijd aangeeft|Een lijst met namen van koningen|Een kaart van een land|uitleg:Op een tijdlijn zet je gebeurtenissen van lang geleden naar nu.'},
 {n:1,r:'Wat is de prehistorie?|De tijd waarin mensen nog niet konden schrijven|De tijd van de Romeinen|De tijd van de ridders|De tijd van de computers|uitleg:Prehistorie is de tijd vóór het schrift. We weten er alleen iets van door wat er in de grond is gevonden.'},
 {n:2,r:'Hoeveel tijdvakken zijn er?|10|5|12|20|uitleg:Er zijn tien tijdvakken, van jagers en boeren tot televisie en computer.'},
 {n:2,r:'Wat is een generatie?|Ongeveer 25 tot 30 jaar: van ouder tot kind|Precies 100 jaar|Eén jaar|Duizend jaar|uitleg:Een generatie is de tijd tussen ouders en hun kinderen, ongeveer 25 tot 30 jaar.'},
 {n:2,r:'Wat is een archeoloog?|Iemand die resten uit het verleden in de grond zoekt en onderzoekt|Iemand die boeken schrijft over de toekomst|Een bouwer van kastelen|Een Romeinse soldaat|uitleg:Archeologen graven voorwerpen en resten van vroeger op en onderzoeken die.'},
 {n:3,r:'Met welk jaar begint onze jaartelling?|Met het jaar 1, de geboorte van Christus zoals men die vroeger berekende|Met het jaar 0|Met de eerste koning van Nederland|Met de bouw van de hunebedden|uitleg:Onze jaartelling begint met het jaar 1. Een jaar 0 bestaat niet.'},
 {n:3,r:'Wat zijn de jaren zestig?|De jaren 1960 tot en met 1969|De 60e eeuw|De jaren 1600 tot en met 1699|60 jaar geleden|uitleg:De jaren zestig zijn de jaren 1960–1969.'},
 {n:4,r:'Is 300 v.Chr. eerder of later dan 200 v.Chr.?|Eerder|Later|Hetzelfde jaar|Dat kun je niet zeggen|uitleg:Voor Christus tel je terug naar het jaar 1. 300 v.Chr. ligt verder weg dan 200 v.Chr., dus eerder.'},
 {n:4,r:'Wat is een tijdgenoot?|Iemand die in dezelfde tijd leefde|Iemand die even oud is als jij|Een klok|Een historicus van nu|uitleg:Tijdgenoten leefden in dezelfde tijd. Rembrandt en Michiel de Ruyter waren tijdgenoten.'},
 {n:5,r:'Wat is een anachronisme?|Iets wat niet in die tijd past, zoals een ridder met een horloge|Een heel oude kaart|Een tijdvak|Een jaartal voor Christus|uitleg:Een anachronisme is iets wat in de verkeerde tijd is geplaatst.'}
];

// ===== Domeinen Tijdvakken (P), Canon van Nederland (C) en Begrippen (B) =====
// Per niveau komen de tijdvakken uit FOCUS aan bod. Op de basisschool (Niveau 1–8) heeft elk canonvenster een eigen
// leerdoel: is dat beheerst, dan licht het venster op de tijdlijn op. In de onderbouw (Niveau 9–12) staan de
// kenmerkende aspecten centraal en worden de vensters daaraan gekoppeld.
const buren = (nr,max=10) => TIJDVAKKEN.filter(x=>x.nr!==nr&&x.nr<=Math.max(max,4)).sort((a,b)=>Math.abs(a.nr-nr)-Math.abs(b.nr-nr));

// ---------- hulp voor de extra vraagvormen ----------
// goede antwoorden bij een getypt tijdvak: naam, nummer, 'tijdvak 3', 'de tijd van monniken en ridders'
const tvAlt = k => { const t=TV(k); return [tvNaam(k),String(k),'tijdvak '+k,'tijdvak '+k+': '+t.naam,'de tijd van '+tvKlein(t),'tijd van '+tvKlein(t)] };
const naamAlt = c => (c.alt||[]).concat([c.naam.replace(/^(De|Het) /,'')]);
const TYP_TV = ' <span class="zacht klein">Typ de naam of het nummer van het tijdvak.</span>';
// tijdlijn: een eigen item plus anderen uit pool, minstens 25 jaar uit elkaar, gesorteerd van oud naar nieuw
function tijdlijnReeks(r,eigen,pool,aantal){ const s=[eigen];
  for(const x of r.shuffle(pool)){ if(s.length>aantal) break; if(s.every(y=>y.nr!==x.nr&&Math.abs(y.j-x.j)>=25)) s.push(x) }
  return s.length>aantal ? s.sort((a,b)=>a.j-b.j) : null }
// "Wie of wat ben ik?": aanwijzingen één voor één (minder hints = meer sterren)
const hintBlok = h => `<div class="hintblok"><ol class="hintlijst">${h.map((x,i)=>`<li${i?' hidden':''}>${x}</li>`).join('')}</ol>${h.length>1?`<button type="button" class="knop zacht klein" onclick="volgendeHint(this)">Nog een hint (1 van ${h.length})</button>`:''}</div>`;

// ---------- Tijdvakken ----------
function tijdvakLD(n,k){
  const t=TV(k), vo=n>=9;
  return MC({id:`P${n}.tv${k}`,niv:n,dom:'P',sub:'tv'+k,tv:k,naam:`Tijdvak ${k}: ${t.naam}${vo?' · kenmerkende aspecten':''}`,open:true,
    uitleg:`Tijdvak ${k} is de tijd van ${tvKlein(t)} (${t.jaren}). Kenmerkend: ${t.kenmerken.slice(0,3).map(x=>/^(Grieken|Romeinen|Karel|Nederland|Duitsland|Europa|Amerika|Willem)\b/.test(x)?x:x.charAt(0).toLowerCase()+x.slice(1)).join('; ')}.`,
    maak:r=>{
      const vormen=['kenmerk','jaren','naam','venster'].concat(vo?['ka','ka','kavb','kauitleg']:[]);
      let soort=r.pick(vormen); const vs=CANON.filter(c=>c.tv===k); if(soort==='venster'&&!vs.length) soort='kenmerk';
      const ka=KA.filter(x=>x.tv===k); if(soort.startsWith('ka')&&!ka.length) soort='kenmerk';
      const ander=buren(k,tvTot(n));
      if(soort==='kenmerk'){ const m=r.pick(t.kenmerken); return {vraag:`Bij welk tijdvak hoort dit?<br><i>${m}.</i>`,openVraag:`Bij welk tijdvak hoort dit?<br><i>${m}.</i>${TYP_TV}`,open:t.naam,alt:tvAlt(k),goed:tvNaam(k),fout:ander.map(x=>tvNaam(x.nr)),uitleg:`Dit hoort bij tijdvak ${k}, de tijd van ${tvKlein(t)} (${t.jaren}).`} }
      if(soort==='jaren') return {vraag:`Welke jaren horen bij tijdvak ${k}, de tijd van ${tvKlein(t)}?`,goed:t.jaren,fout:ander.map(x=>x.jaren),uitleg:`De tijd van ${tvKlein(t)} loopt ${/^tot /.test(t.jaren)?'':'van '}${t.jaren}.`};
      if(soort==='naam') return {vraag:`Welk tijdvak loopt ${/^tot /.test(t.jaren)?'':'van '}<b>${t.jaren}</b>?`,openVraag:`Welk tijdvak loopt ${/^tot /.test(t.jaren)?'':'van '}<b>${t.jaren}</b>?${TYP_TV}`,open:t.naam,alt:tvAlt(k),goed:`De tijd van ${tvKlein(t)}`,fout:ander.map(x=>`De tijd van ${tvKlein(x)}`),uitleg:`${t.jaren} is tijdvak ${k}, de tijd van ${tvKlein(t)}.`};
      if(soort==='venster'){ const c=r.pick(vs); return {vraag:`In welk tijdvak hoort <b>${mid(c.naam)}</b> (${c.jaar})?`,openVraag:`In welk tijdvak hoort <b>${mid(c.naam)}</b> (${c.jaar})?${TYP_TV}`,open:t.naam,alt:tvAlt(k),goed:tvNaam(k),fout:ander.map(x=>tvNaam(x.nr)),uitleg:`${c.naam}: ${c.kern}. Dat hoort bij tijdvak ${k}, de tijd van ${tvKlein(t)}.`} }
      const a=r.pick(ka), anderKa=KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3);
      if(soort==='ka') return {vraag:`Bij welk tijdvak hoort dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:tvNaam(k),fout:ander.map(x=>tvNaam(x.nr)),uitleg:`"${a.ka}" is kenmerkend aspect ${a.nr} van tijdvak ${k}. ${a.uitleg}`};
      if(soort==='kavb') return {vraag:`Bij welk kenmerkend aspect past dit voorbeeld?<br><i>${a.vb}</i>`,goed:a.ka,fout:anderKa.map(x=>x.ka),uitleg:`${a.vb} Dat is een voorbeeld van: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)} (tijdvak ${k}).`};
      return {vraag:`Wat betekent dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:a.uitleg,fout:anderKa.map(x=>x.uitleg),uitleg:`${a.ka}: ${a.uitleg.charAt(0).toLowerCase()+a.uitleg.slice(1)} Voorbeeld: ${a.vb}`};
    },
    volgMaak:r=>{ const pool=TIJDVAKKEN.filter(x=>x.nr!==k&&x.nr<=Math.max(4,tvTot(n)));
      if(r.ja()){ const s=r.shuffle(pool).slice(0,n<=2?2:3).concat([t]).sort((a,b)=>a.nr-b.nr);
        return {vraag:'Zet deze tijdvakken op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>`${x.ic||''} ${x.naam}`),uitleg:s.map(x=>`${x.nr}. ${x.naam} (${x.jaren})`).join(' · ')} }
      const s=r.shuffle(pool).slice(0,2).concat([t]).sort((a,b)=>a.nr-b.nr), m=s.map(x=>r.pick(x.kenmerken));
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:m.map(x=>x+'.'),uitleg:s.map((x,i)=>`${m[i]}: tijdvak ${x.nr}, ${x.naam}`).join(' · ')} },
    sabMaak:r=>{ if(n<3||t.kenmerken.length<3) return null;
      const ver=TIJDVAKKEN.filter(x=>Math.abs(x.nr-k)>=3); if(!ver.length) return null; const w=r.pick(ver);
      const zin=r.pick(w.kenmerken)+'.', z=r.shuffle(t.kenmerken).slice(0,3).map(x=>x+'.'), pos=r.int(0,3); z.splice(pos,0,zin);
      return {intro:`Vier zinnen over tijdvak ${k}, de tijd van ${tvKlein(t)} (${t.jaren}). Eén zin hoort bij een heel ander tijdvak.`,stappen:z,fout:pos,
        vraag:'Bij welk tijdvak hoort die zin wel? Typ de naam of het nummer.',juist:w.naam,alt:tvAlt(w.nr),uitleg:`"${zin}" hoort bij tijdvak ${w.nr}, de tijd van ${tvKlein(w)} (${w.jaren}).`} },
    tweeMaak:r=>{ const alle=CANON.filter(c=>c.tv===k), eerder=alle.filter(c=>c.niv<=n), vs=eerder.length?eerder:alle; if(n<5||!vs.length) return null; const c=r.pick(vs);
      const d1={vraag:'In welk tijdvak hoort dit canonvenster?',goed:tvNaam(k),fout:buren(k,tvTot(n)).map(x=>tvNaam(x.nr))};
      let d2;
      if(n>=9&&c.ka&&KAN[c.ka]) d2={vraag:'Bij welk kenmerkend aspect past het?',goed:KAN[c.ka].ka,fout:KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3).map(x=>x.ka)};
      else d2={vraag:'Welke zin past ook bij dit tijdvak?',goed:r.pick(t.kenmerken)+'.',fout:TIJDVAKKEN.filter(x=>Math.abs(x.nr-k)>=2).map(x=>r.pick(x.kenmerken)+'.')};
      return {intro:`<div class="leestekst bron"><b>${mid(c.naam)}</b>: ${c.kern}.</div>`,delen:[d1,d2],uitleg:`${c.naam} hoort bij tijdvak ${k}, de tijd van ${tvKlein(t)} (${t.jaren}).${d2.goed&&n>=9&&KAN[c.ka]?' Het past bij: '+KAN[c.ka].ka.charAt(0).toLowerCase()+KAN[c.ka].ka.slice(1)+'.':''}`} },
    koppel:(v,r)=>{ const ks=r.shuffle(TIJDVAKKEN.filter(x=>x.nr!==k&&x.nr<=Math.max(4,tvTot(n)))).slice(0,3).concat([t]); return {vraag:'Koppel elk tijdvak aan de goede jaren.',paren:r.shuffle(ks).map(x=>[`${x.nr}. ${x.naam}`,x.jaren])} }
  });
}
for(let n=1;n<=12;n++){
  // herhaling: op de basisschool komen ook de tijdvakken van het niveau ervoor terug
  const ks = n===8 ? [1,2,3,4,5,6,7,8,9,10] : n>=2&&n<=7 ? FOCUS[n].concat(FOCUS[n-1]) : FOCUS[n];
  ks.forEach(k=>tijdvakLD(n,k));
  // Niveau 1: nog maar één tijdvak; daarom ook het grote overzicht (tien tijdvakken met hun pictogram)
  if(n<=2) MC({id:`P${n}.overzicht`,niv:n,dom:'P',sub:'tv'+FOCUS[n][0],tv:FOCUS[n][0],naam:'De tien tijdvakken op een rij',
    uitleg:'De geschiedenis is verdeeld in tien tijdvakken. Elk tijdvak heeft een naam die vertelt wie er toen belangrijk waren, zoals jagers en boeren of monniken en ridders.',
    maak:r=>{ const t=r.pick(TIJDVAKKEN); return r.ja() ? {vraag:`Welk nummer heeft het tijdvak <b>${t.naam}</b>?`,goed:`Tijdvak ${t.nr}`,fout:buren(t.nr).map(x=>`Tijdvak ${x.nr}`),uitleg:`${t.naam} is tijdvak ${t.nr} (${t.jaren}).`}
      : {vraag:`Wat is de naam van tijdvak ${t.nr}?`,goed:t.naam,fout:buren(t.nr).map(x=>x.naam),uitleg:`Tijdvak ${t.nr} is de tijd van ${tvKlein(t)} (${t.jaren}).`} },
    volgMaak:r=>{ const s=r.shuffle(TIJDVAKKEN).slice(0,4).sort((a,b)=>a.nr-b.nr);
      return {vraag:'Zet deze tijdvakken op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>`${x.ic||''} ${x.naam}`),uitleg:s.map(x=>`${x.nr}. ${x.naam}`).join(' · ')} }});
}

// ---------- Canon: één leerdoel per venster (Niveau 1–8) ----------
function vensterLD(c){
  const t=TV(c.tv), extra=c.vragen.map(lijstMC);
  const anderen=()=>CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.niv-c.niv)<=2&&x.niv<=Math.max(c.niv,2));
  return MC({id:'C.'+c.nr,niv:c.niv,dom:'C',sub:'tv'+c.tv,tv:c.tv,venster:c.nr,naam:`Canonvenster ${c.nr}: ${c.naam}`,open:true,
    uitleg:c.uitleg,
    anders:()=>c.uitleg,
    maak:r=>{
      const soorten=['hints','kern','wat','tijdvak','jaar'].concat(extra.length?['extra','extra','extra']:[]);
      const s=r.pick(soorten), a=anderen();
      if(s==='hints'){ const zelfde=a.filter(x=>x.soort===c.soort); return {vraag:`<b>Wie of wat ben ik?</b>${hintBlok(c.hints)}`,openVraag:`<b>Wie of wat ben ik?</b> Typ de naam.${hintBlok(c.hints)}`,open:c.naam,alt:naamAlt(c),goed:c.naam,fout:(zelfde.length>=3?zelfde:a).map(x=>x.naam),uitleg:`Het gaat over ${c.naam} (${c.jaar}): ${c.kern}.`} }
      if(s==='kern') return {vraag:`Welk canonvenster is dit?<br><i>${Cap(c.kern)}.</i>`,openVraag:`Welk canonvenster is dit? Typ de naam.<br><i>${Cap(c.kern)}.</i>`,open:c.naam,alt:naamAlt(c),goed:c.naam,fout:a.map(x=>x.naam),uitleg:`${c.naam} (${c.jaar}): ${c.kern}.`};
      if(s==='wat') return {vraag:`Wie of wat was <b>${mid(c.naam)}</b>?`,goed:Cap(c.kern),fout:a.map(x=>Cap(x.kern)),uitleg:`${c.naam} (${c.jaar}): ${c.kern}.`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort <b>${mid(c.naam)}</b>?`,openVraag:`In welk tijdvak hoort <b>${mid(c.naam)}</b>?${TYP_TV}`,open:t.naam,alt:tvAlt(c.tv),goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr)),uitleg:`${c.naam} (${c.jaar}) hoort bij tijdvak ${c.tv}, de tijd van ${tvKlein(t)}.`};
      if(s==='jaar') return {vraag:`Welke jaartallen horen bij <b>${mid(c.naam)}</b>?`,goed:c.jaar,fout:a.filter(x=>x.jaar!==c.jaar).map(x=>x.jaar),uitleg:`${c.naam}: ${c.jaar}. ${c.g} in ${jTekst(c.j)}.`};
      const q=r.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||c.uitleg});
    },
    volgMaak:r=>{ const s=tijdlijnReeks(r,c,CANON.filter(x=>x.niv<=Math.max(c.niv,2)),c.niv<=4?2:3); if(!s) return null;
      return {vraag:'Zet deze canonvensters op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>x.naam),uitleg:s.map(x=>`${x.naam}: ${jTekst(x.j)}`).join(' · ')} },
    sabMaak:r=>{ if(c.niv<3) return null;
      const z=[`${c.naam} hoort bij tijdvak ${c.tv}, de tijd van ${tvKlein(t)}.`,`${Cap(c.g)} (${jTekst(c.j)}).`,`${c.naam}: ${c.kern}.`];
      if(r.ja()){ const ver=TIJDVAKKEN.filter(x=>Math.abs(x.nr-c.tv)>=2); const w=r.pick(ver);
        z[0]=`${c.naam} hoort bij tijdvak ${w.nr}, de tijd van ${tvKlein(w)}.`;
        return {intro:`Drie zinnen over <b>${mid(c.naam)}</b>. Eén zin klopt niet.`,stappen:z,fout:0,vraag:'Bij welk tijdvak hoort het wel? Typ de naam of het nummer.',juist:t.naam,alt:tvAlt(c.tv),uitleg:`${c.naam} (${c.jaar}) hoort bij tijdvak ${c.tv}, de tijd van ${tvKlein(t)}.`} }
      const o=r.pick(anderen().filter(x=>x.soort===c.soort).concat(anderen()).slice(0,8)); if(!o) return null;
      z[2]=`${c.naam}: ${o.kern}.`;
      return {intro:`Drie zinnen over <b>${mid(c.naam)}</b>. Eén zin klopt niet.`,stappen:z,fout:2,vraag:'Over welk canonvenster gaat die beschrijving wel? Typ de naam.',juist:o.naam,alt:naamAlt(o),uitleg:`"${Cap(o.kern)}" is ${o.naam}. ${c.naam} is: ${c.kern}.`} },
    tweeMaak:r=>{ if(c.niv<5) return null; const a=anderen();
      return {intro:`<div class="leestekst bron">${c.hints.slice(0,2).join(' ')}</div>`,delen:[
        {vraag:'Welk canonvenster is dit?',goed:c.naam,fout:a.map(x=>x.naam)},
        {vraag:'In welk tijdvak hoort het?',goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr))}],
        uitleg:`Het gaat over ${c.naam} (${c.jaar}), tijdvak ${c.tv}: de tijd van ${tvKlein(t)}.`} },
    koppel:(v,r)=>{ const ks=r.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk canonvenster aan de goede beschrijving.',paren:r.shuffle(ks).map(x=>[x.naam,Cap(x.kern)])} }
  });
}
CANON.forEach(vensterLD);
// Niveau 1 heeft maar twee vensters: daar ook een leerdoel over wat de canon is
MC({id:'C1.canon',niv:1,dom:'C',sub:'tv1',tv:1,naam:'Wat is de Canon van Nederland?',uitleg:'De Canon van Nederland is een lijst van vijftig vensters: personen, gebeurtenissen en voorwerpen die samen het verhaal van Nederland vertellen. Elk venster hoort bij een tijdvak.',
  maak:r=>lijstMC(r.pick(['Wat is de Canon van Nederland?|Een lijst van vijftig belangrijke onderwerpen uit de geschiedenis van Nederland|Een groot kanon uit de Gouden Eeuw|Een boek met alle koningen|Een museum in Amsterdam|uitleg:De canon heeft vijftig vensters, van Trijntje tot het Oranjegevoel.',
    'Hoeveel vensters heeft de Canon van Nederland?|50|10|12|100|uitleg:De canon heeft vijftig vensters.',
    'Wat is het oudste venster van de canon?|Trijntje|De hunebedden|Karel de Grote|De Romeinse limes|uitleg:Trijntje leefde rond 5500 v.Chr. en is het oudste venster.',
    'Waarom heet een onderwerp in de canon een venster?|Je kijkt erdoor naar een stukje van het verleden|Het hangt in een museum achter glas|Het is gemaakt van glas|Je mag het alleen van buiten bekijken|uitleg:Een venster is als een raam: je kijkt erdoorheen naar een stukje geschiedenis.',
    'Welk venster gaat over de eerste boeren in Nederland?|De hunebedden|Trijntje|De Hanze|Anne Frank|uitleg:De hunebedden werden gebouwd door de eerste boeren.'])),
  volgMaak:r=>{ const s=r.shuffle(CANON.filter(x=>x.niv<=2)).slice(0,3).sort((a,b)=>a.j-b.j);
    return {vraag:'Zet deze canonvensters op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>x.naam),uitleg:s.map(x=>`${x.naam}: ${jTekst(x.j)}`).join(' · ')} }});

// ---------- Canon verdiept (Niveau 9–12): vensters en kenmerkende aspecten ----------
for(let n=9;n<=12;n++) FOCUS[n].forEach(k=>{
  const vs=CANON.filter(c=>c.tv===k); if(!vs.length) return;
  MC({id:`C${n}.tv${k}`,niv:n,dom:'C',sub:'tv'+k,tv:k,naam:`Canon verdiept: tijdvak ${k}`,
    uitleg:`De vensters uit tijdvak ${k} zijn voorbeelden van de kenmerkende aspecten van de tijd van ${tvKlein(TV(k))}. Met een venster kun je een kenmerkend aspect uitleggen.`,
    maak:r=>{ const c=r.pick(vs), a=KAN[c.ka], s=r.pick(['ka','ka','venster','extra','hints']);
      const kaFout=KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3).map(x=>x.ka), vFout=CANON.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3).map(x=>x.naam);
      if(s==='ka'&&a) return {vraag:`Bij welk kenmerkend aspect past het canonvenster <b>${mid(c.naam)}</b>?`,goed:a.ka,fout:kaFout,uitleg:`${c.naam}: ${c.kern}. Dat past bij: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)} (tijdvak ${k}).`};
      if(s==='venster'&&a) return {vraag:`Welk canonvenster is een voorbeeld van dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:c.naam,fout:vFout,uitleg:`${c.naam} (${c.jaar}) is een voorbeeld: ${c.kern}.`};
      if(s==='hints') return {vraag:`Over welk canonvenster gaat dit?<br><i>${c.hints[0]} ${c.hints[1]}</i>`,goed:c.naam,fout:CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.tv-k)<=2).map(x=>x.naam),uitleg:`Het gaat over ${c.naam}: ${c.kern}.`};
      const q=lijstMC(r.pick(c.vragen)); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||c.uitleg}); },
    volgMaak:r=>{ const s=tijdlijnReeks(r,r.pick(vs),CANON,3); if(!s) return null;
      return {vraag:'Zet deze canonvensters op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>x.naam),uitleg:s.map(x=>`${x.naam}: ${jTekst(x.j)}`).join(' · ')} },
    tweeMaak:r=>{ const c=r.pick(vs), a=KAN[c.ka]; if(!a) return null;
      return {intro:`<div class="leestekst bron">${Cap(c.kern)}.</div>`,delen:[
        {vraag:'Welk canonvenster is dit?',goed:c.naam,fout:CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.tv-k)<=2).map(x=>x.naam)},
        {vraag:'Bij welk kenmerkend aspect past het?',goed:a.ka,fout:KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3).map(x=>x.ka)}],
        uitleg:`${c.naam} (${c.jaar}) past bij: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)} (tijdvak ${k}).`} },
    anders:()=>vs.map(c=>`<b>${mid(c.naam)}</b>: ${c.kern}.`).join(' ')
  });
});

// ---------- Begrippen ----------
// 'begrip|betekenis' (po = basisschool, vo = onderbouw)
const BEGRIPPEN = {
 1:{po:['jager-verzamelaar|iemand die rondtrekt en leeft van jagen, vissen en verzamelen','nomade|iemand die geen vaste woonplaats heeft en rondtrekt','landbouw|het verbouwen van gewassen zoals graan','veeteelt|het houden van dieren zoals koeien, schapen en geiten','hunebed|een grafkamer van grote zwerfkeien','prehistorie|de tijd waarin mensen nog niet konden schrijven','archeoloog|iemand die resten uit het verleden opgraaft en onderzoekt','steentijd|de lange periode waarin mensen hun werktuigen vooral van steen maakten','grafgift|een voorwerp dat bij een dode in het graf werd gelegd','zwerfkei|een grote steen die in de ijstijd met het ijs naar Nederland is meegekomen'],
    vo:['landbouwsamenleving|een samenleving waarin de meeste mensen leven van het verbouwen van gewassen en het houden van vee','vuursteen|harde steen waarvan werktuigen zoals bijlen en messen werden gemaakt','landbouwrevolutie|de overgang van jagen en verzamelen naar landbouw en een vaste woonplaats','bronstijd|de periode waarin mensen werktuigen gingen maken van brons']},
 2:{po:['Romeinen|het volk uit Rome dat een groot rijk veroverde','limes|de grens van het Romeinse Rijk, in Nederland langs de Rijn','castellum|een Romeins fort langs de grens','Germanen|volken die ten noorden van de Rijn woonden','democratie|een bestuur waarbij het volk meebeslist','tempel|een gebouw waarin goden werden vereerd','keizer|de hoogste heerser van het Romeinse Rijk','gladiator|een man die in een arena vocht om het publiek te vermaken','aquaduct|een waterleiding waarmee de Romeinen water naar hun steden brachten'],
    vo:['stadstaat|een stad die met het land eromheen een eigen staat vormt, zoals Athene','burgerschap|de rechten en plichten die je hebt als lid van een staat','romanisering|het overnemen van de Romeinse manier van leven door andere volken','monotheïsme|het geloof in één god','polytheïsme|het geloof in meerdere goden','filosoof|iemand die nadenkt over de wereld en zoekt naar verklaringen']},
 3:{po:['monnik|een man die in een klooster leeft voor zijn geloof','klooster|een gebouw waar monniken of nonnen samenwonen en bidden','ridder|een soldaat te paard die zijn heer diende','bekeren|iemand overhalen een ander geloof aan te nemen','hofstelsel|een systeem waarbij boeren op het land van een heer werken','horige|een boer die op het land van een heer moest werken en niet zomaar weg mocht','leenstelsel|een heer geeft land in leen aan een leenman in ruil voor trouw en hulp','abt|het hoofd van een klooster','non|een vrouw die in een klooster leeft voor haar geloof','Vikingen|zeevaarders uit Scandinavië die rond het jaar 800 kusten plunderden en handel dreven'],
    vo:['vazal|iemand die land in leen kreeg van een heer en hem trouw beloofde','feodaal|georganiseerd volgens het leenstelsel, met heren en vazallen','zelfvoorzienend|alles wat je nodig hebt zelf maken en verbouwen, zonder handel','islam|het geloof dat in de zevende eeuw door de profeet Mohammed werd verkondigd','domein|het landgoed van een heer met een hof en akkers','missionaris|iemand die andere volken bekeert tot zijn geloof']},
 4:{po:['stadsrechten|rechten die een stad kreeg van de heer, zoals een eigen bestuur en markt','gilde|een vereniging van ambachtslieden met hetzelfde beroep','ambacht|een beroep waarbij je met je handen iets maakt','kruistocht|een tocht van christelijke ridders om Jeruzalem te veroveren','Hanze|een samenwerking van handelssteden rond de Noordzee en Oostzee','kasteel|een versterkt huis van een edelman','stadsmuur|een muur rond een stad om die te beschermen tegen aanvallen','pelgrim|iemand die een reis maakt naar een heilige plaats','edelman|iemand van adel die land en macht had'],
    vo:['burgerij|de inwoners van een stad met burgerrecht, zoals kooplieden en ambachtslieden','centralisatie|het bundelen van de macht bij één centraal bestuur','investituurstrijd|de strijd tussen paus en keizer over wie bisschoppen mocht benoemen','staatsvorming|het ontstaan van een staat met één bestuur, één wet en één leger','agrarisch-urbane samenleving|een samenleving met zowel boeren op het platteland als steden met handel']},
 5:{po:['ontdekkingsreis|een reis naar onbekende gebieden over zee','boekdrukkunst|het drukken van boeken met losse letters, uitgevonden rond 1450','renaissance|de tijd waarin men opnieuw keek naar de kunst en kennis van de Grieken en Romeinen','beeldenstorm|het vernielen van beelden in katholieke kerken in 1566','protestant|een christen die zich afkeerde van de katholieke kerk','Opstand|de strijd van de Nederlanden tegen de Spaanse koning','geus|een opstandeling die tegen de Spaanse koning vocht','ketter|iemand die iets anders gelooft dan de kerk leert','kompas|een instrument met een naald die naar het noorden wijst'],
    vo:['reformatie|de hervorming van de kerk waardoor protestantse kerken ontstonden','humanisme|een beweging van geleerden die de klassieke teksten bestudeerden en de mens centraal zetten','expansie|uitbreiding van macht of gebied','aflaat|een bewijs van de kerk dat je minder straf kreeg voor je zonden','inquisitie|een rechtbank van de katholieke kerk die ketters vervolgde']},
 6:{po:['regent|een rijke burger die de stad of het land bestuurde','Republiek|een land zonder koning, zoals de Zeven Verenigde Nederlanden','stadhouder|de legeraanvoerder en belangrijkste bestuurder van een gewest in de Republiek','Gouden Eeuw|de zeventiende eeuw, toen de Republiek rijk werd door handel','kolonie|een gebied in een ander werelddeel dat bestuurd wordt door een ander land','plantage|een grote boerderij in de koloniën waar tot slaaf gemaakte mensen moesten werken','VOC|de Verenigde Oost-Indische Compagnie, een handelsbedrijf dat handel dreef in Azië','WIC|de West-Indische Compagnie, een handelsbedrijf dat handel dreef met Afrika en Amerika','specerijen|kruiden zoals peper, kruidnagel en nootmuskaat uit Azië'],
    vo:['absolutisme|een bestuursvorm waarbij een vorst alle macht heeft','handelskapitalisme|een economie waarin kooplieden geld investeren in handel om winst te maken','aandeelhouder|iemand die een deel van een bedrijf bezit en meedeelt in de winst','wetenschappelijke revolutie|de verandering waarbij kennis werd gezocht met waarnemingen en proeven','monopolie|het recht om als enige te handelen in een product of gebied']},
 7:{po:['pruik|kunstmatig haar dat rijke mensen droegen','verlichting|een stroming die vond dat mensen hun verstand moesten gebruiken','revolutie|een snelle, grote verandering, vaak met geweld tegen het bestuur','patriot|iemand die in de achttiende eeuw meer invloed voor burgers wilde','slavernij|het bezitten en verhandelen van mensen alsof ze eigendom zijn','Keti Koti|het feest en de herdenking van het einde van de slavernij op 1 juli','guillotine|een valbijl waarmee tijdens de Franse Revolutie veel mensen werden onthoofd','Franse tijd|de periode van 1795 tot 1813 waarin Nederland onder invloed of bestuur van Frankrijk stond'],
    vo:['abolitionisme|de beweging die de slavernij wilde afschaffen','grondrechten|rechten die voor iedereen gelden, zoals vrijheid van meningsuiting','scheiding der machten|het verdelen van de macht over wetgevende, uitvoerende en rechtsprekende organen','ancien régime|de oude orde voor de Franse Revolutie, met een vorst, adel en geestelijkheid','verlicht absolutisme|een vorst met alle macht die wel regeerde volgens de ideeën van de verlichting']},
 8:{po:['industrialisatie|het ontstaan van fabrieken waar machines producten maken','stoommachine|een machine die werkt op stoom van verwarmd water','fabriek|een gebouw waar met machines veel producten tegelijk worden gemaakt','grondwet|de belangrijkste wet van een land, waar andere wetten zich aan moeten houden','kinderarbeid|werk dat kinderen moeten doen in plaats van naar school te gaan','kiesrecht|het recht om te stemmen bij verkiezingen','arbeider|iemand die voor loon werkt, bijvoorbeeld in een fabriek','vakbond|een vereniging van werknemers die opkomt voor betere lonen en werktijden','leerplicht|de regel dat kinderen naar school moeten; in Nederland sinds 1901'],
    vo:['sociale kwestie|de vraag hoe de slechte leef- en werkomstandigheden van arbeiders konden verbeteren','imperialisme|het streven van landen om gebieden in andere werelddelen te veroveren','emancipatie|het streven van een groep naar gelijke rechten','liberalisme|een stroming die vindt dat de overheid de vrijheid van mensen zo min mogelijk moet beperken','socialisme|een stroming die opkomt voor de arbeiders en gelijkheid wil','ministeriële verantwoordelijkheid|ministers zijn verantwoordelijk voor wat de regering doet, niet de koning']},
 9:{po:['wereldoorlog|een oorlog waarin landen uit de hele wereld meevechten','neutraal|niet meedoen aan een oorlog en geen partij kiezen','bezetting|een land is door een vijandelijk leger ingenomen','verzet|mensen die in het geheim tegen de bezetter vechten','onderduiken|je verstoppen zodat de vijand je niet kan vinden','Holocaust|de moord op ongeveer zes miljoen Joden door de nazi\'s','Jodenster|een gele ster die Joden in de oorlog verplicht op hun kleding moesten dragen','Hongerwinter|de winter van 1944-1945 waarin in het westen van Nederland veel mensen honger leden','bevrijding|het einde van de bezetting; heel Nederland was op 5 mei 1945 vrij'],
    vo:['totalitarisme|een staat waarin één partij alle macht heeft en het hele leven van mensen controleert','nationaalsocialisme|de racistische ideologie van Hitler en de nazi\'s','propaganda|eenzijdige informatie om mensen te beïnvloeden','genocide|het opzettelijk vermoorden van een heel volk of een hele groep','crisis|een tijd waarin het economisch slecht gaat en veel mensen werkloos zijn','collaboratie|samenwerken met de vijand of de bezetter','dekolonisatie|het onafhankelijk worden van koloniën']},
 10:{po:['Deltawerken|dammen en stormvloedkeringen die Zeeland en Zuid-Holland beschermen tegen de zee','welvaart|de mate waarin mensen genoeg geld en spullen hebben','gastarbeider|iemand die uit een ander land kwam om hier tijdelijk te werken','Europese Unie|een samenwerking van Europese landen','onafhankelijk|een land bestuurt zichzelf en is geen kolonie meer','internet|een wereldwijd netwerk van computers','watersnoodramp|de overstroming van februari 1953 in Zeeland en Zuid-Holland','euro|de munt die Nederland sinds 2002 samen met andere landen van de Europese Unie gebruikt'],
    vo:['Koude Oorlog|de spanning tussen de Verenigde Staten en de Sovjet-Unie na 1945, zonder rechtstreekse oorlog','verzorgingsstaat|een staat die zorgt voor inkomen en zorg als je ziek, oud of werkloos bent','pluriforme samenleving|een samenleving met veel verschillende groepen, geloven en meningen','Europese integratie|het steeds nauwer samenwerken van Europese landen','IJzeren Gordijn|de grens die Europa na 1945 verdeelde in een oostelijk en een westelijk deel','ontzuiling|het verdwijnen van de scheiding van de samenleving in zuilen']}
};
const begr = (k,lv) => (BEGRIPPEN[k][lv]||[]).map(x=>{ const [b,u]=x.split('|'); return {b,u} });
function begripLD(n,k,lv){
  const eigen=begr(k,lv).concat(lv==='vo'?begr(k,'po'):[]);
  const anderen=()=>eigen.concat(begr(k===1?2:k-1,lv),begr(k===10?9:k+1,lv));
  return MC({id:`B${n}.tv${k}`,niv:n,dom:'B',sub:'tv'+k,tv:k,naam:`Begrippen bij tijdvak ${k}: ${TV(k).naam}`,open:true,
    uitleg:`Bij de tijd van ${tvKlein(TV(k))} horen begrippen als ${eigen.slice(0,3).map(x=>x.b).join(', ')}. Ken je de betekenis, dan begrijp je de verhalen en de toetsvragen beter.`,
    maak:r=>{ const x=r.pick(eigen), vraagB=`Welk begrip hoort bij deze uitleg?<br><i>${Cap(x.u)}.</i>`, basis={open:x.b,alt:[x.b.toLowerCase(),'de '+x.b,'het '+x.b,'een '+x.b],uitleg:`${Cap(x.b)}: ${x.u}.`};
      // om en om: van uitleg naar begrip, of van begrip naar uitleg (typen vraagt altijd het begrip)
      if(r.ja()) return Object.assign({vraag:`Wat betekent <b>${x.b}</b>?`,openVraag:vraagB,goed:Cap(x.u),fout:anderen().filter(y=>y.b!==x.b).map(y=>Cap(y.u))},basis);
      return Object.assign({vraag:vraagB,goed:x.b,fout:anderen().filter(y=>y.b!==x.b).map(y=>y.b)},basis) },
    koppel:(v,r)=>{ const ks=r.shuffle(eigen).slice(0,4); return {vraag:'Koppel elk begrip aan de goede betekenis.',paren:ks.map(x=>[x.b,Cap(x.u)])} }
  });
}
for(let n=1;n<=12;n++){
  const ks = n===8 ? [10,1,2,3,4,5,6,7,8,9] : n>=2&&n<=7 ? FOCUS[n].concat(FOCUS[n-1]) : FOCUS[n];
  ks.forEach(k=>begripLD(n,k,n>=9?'vo':'po'));
}

// ===== Domeinen Bronnen (R) en Verbanden (V): historisch denken =====
// Conceptkerndoelen mens en maatschappij, domein Mens en tijd: met bronnen werken (wat vertelt de bron, wie maakte
// hem, is hij betrouwbaar en bruikbaar) en verbanden leggen (oorzaak en gevolg, verandering en continuïteit, en hoe
// het verleden doorwerkt in het heden). b = band: 1 = Niveau 1–4, 2 = Niveau 5–8, 3 = Niveau 9–12.
const BRON = s => `<div class="leestekst bron">${s}</div>`;
// ---------- Wat vertelt de bron? 'b|bron|vraag|goed|fout|fout|fout|uitleg' ----------
const BRON_INHOUD = [
 '1|Een archeoloog vindt in een graf bij het skelet van een vrouw stenen messen, botten van herten en visgraten.|Wat vertelt deze vondst over de manier van leven?|Deze mensen leefden van jagen en vissen|Deze mensen kochten hun eten in een winkel|Deze mensen waren rijke kooplieden|Deze mensen woonden in een kasteel|De botten van herten en de visgraten laten zien dat ze jaagden en visten.',
 '1|Op een Romeinse grafsteen bij Nijmegen staat een soldaat afgebeeld met een helm, schild en zwaard.|Wie werd hier begraven?|Een Romeinse soldaat|Een monnik|Een boer uit de prehistorie|Een koopman van de VOC|De helm, het schild en het zwaard laten zien dat het een soldaat was.',
 '1|Een tekening uit een middeleeuws boek: een boer ploegt een akker, op de achtergrond staat een groot kasteel.|Wat laat deze tekening zien?|Boeren werkten op het land van een heer die in een kasteel woonde|Boeren woonden zelf in het kasteel|Er waren geen boeren in de middeleeuwen|Ridders ploegden zelf de akkers|De boer werkt op het land, de heer woont in het kasteel: dat is het hofstelsel.',
 '1|In een oude stadsrekening staat: "Betaald aan de metselaars voor het repareren van de stadsmuur: 40 gulden."|Wat weten we door deze bron?|De stad had een stadsmuur die werd onderhouden|De stad had geen geld|De stad werd door de Romeinen gebouwd|De metselaars werkten gratis|In de rekening staat dat er betaald is voor het repareren van de stadsmuur.',
 '1|Een schilderij uit 1650 laat een haven zien met heel veel grote zeilschepen en kooplieden met balen goederen.|Wat kun je uit dit schilderij afleiden?|Er werd veel handel gedreven|Er was oorlog in de haven|Er waren nog geen schepen|De mensen waren arm|De vele schepen en goederen laten zien dat er veel handel was.',
 '1|Uit een brief van een monnik, rond 700: "Wij hebben vandaag weer twintig Friezen gedoopt."|Wat deed deze monnik?|Hij bekeerde Friezen tot het christendom|Hij leerde Friezen zwemmen|Hij vocht tegen de Romeinen|Hij bouwde een hunebed|Dopen betekent dat iemand christen wordt.',
 '2|Dagboek, 1942: "Joden moeten hun fietsen inleveren. Joden mogen niet met de tram. Joden mogen niet in hun eigen auto rijden."|Wat vertelt deze bron?|Joden kregen tijdens de bezetting steeds meer verboden|Joden kregen een gratis fiets|De tram reed niet meer|Iedereen moest de fiets inleveren|De schrijver somt verboden op die alleen voor Joden golden.',
 '2|Een foto uit 1890 toont kinderen van ongeveer tien jaar aan het werk bij een machine in een textielfabriek.|Wat laat deze foto zien?|Kinderen werkten in fabrieken|Kinderen speelden in de fabriek|Er waren geen machines|Kinderen gingen elke dag naar school|De foto toont kinderen die bij een machine werken: kinderarbeid.',
 '2|Uit een advertentie van 1760: "Te koop op de plantage Rust en Werk: twaalf slaven, sterk en gezond."|Wat vertelt deze bron over de slavernij?|Mensen werden verkocht alsof ze spullen waren|Slaven waren vrij om te gaan|Plantages verkochten groente|Slavernij bestond niet in Suriname|Er worden mensen te koop aangeboden: dat is slavernij.',
 '2|Een affiche uit 1919: een vrouw stopt een stembiljet in een stembus. Erboven staat: "Eindelijk!"|Wat viert dit affiche?|Dat vrouwen mochten stemmen|Het einde van de oorlog|De eerste trein|De komst van de televisie|In 1919 kregen vrouwen in Nederland kiesrecht.',
 '2|Krantenbericht, 2 februari 1953: "Dijken bezweken. Honderden doden in Zeeland. Hulp onderweg."|Over welke gebeurtenis gaat dit bericht?|De watersnood|De Tweede Wereldoorlog|De Opstand|De aanleg van de Beemster|Dijken die bezwijken in Zeeland in 1953: de watersnood.',
 '2|Een spotprent uit 1860 toont een dikke Nederlandse ambtenaar die op de rug van een Javaanse boer zit.|Wat bedoelt de tekenaar?|Dat Nederland Javaanse boeren uitbuitte|Dat Javanen sterk waren|Dat ambtenaren graag reisden|Dat Java een rijk land was|De ambtenaar laat zich dragen door de boer: de boer moet het werk doen en de ambtenaar profiteert.',
 '3|Uit een toespraak van Hitler, 1933: "Er is maar één volk dat recht heeft op deze grond: het Duitse volk."|Welk kenmerk van het nationaalsocialisme zie je in deze bron?|Racisme: alleen het eigen volk zou rechten hebben|Democratie: iedereen mag meebeslissen|Liberalisme: zo min mogelijk overheid|Socialisme: gelijkheid voor arbeiders|Hitler zegt dat alleen het Duitse volk rechten heeft: dat is racistisch denken.',
 '3|Uit de Verklaring van de rechten van de mens en de burger, Frankrijk 1789: "De mensen worden vrij en gelijk in rechten geboren."|Bij welk kenmerkend aspect past deze bron?|Het streven naar grondrechten in de Franse revolutie|Het streven van vorsten naar absolute macht|De opkomst van handel en steden|De Koude Oorlog|Vrijheid en gelijke rechten voor iedereen: de grondrechten van de Franse revolutie.',
 '3|Uit een brief van Jan Pieterszoon Coen aan de Heren Zeventien, 1614: "Er kan geen handel zijn zonder oorlog, noch oorlog zonder handel."|Wat zegt Coen over de handel van de VOC?|Geweld hoorde voor hem bij de handel|De VOC wilde vreedzaam handelen|De VOC moest stoppen met handelen|Oorlog was slecht voor de handel|Coen vindt dat handel en oorlog samengaan.',
 '3|Een Sovjet-affiche uit 1935 toont een glimlachende Stalin tussen blije arbeiders voor een nieuwe fabriek.|Met welk doel werd dit affiche gemaakt?|Propaganda: mensen moesten positief denken over Stalin|Om een fabriek te verkopen|Om kritiek op Stalin te geven|Om te laten zien hoe arm de arbeiders waren|Een vrolijk beeld van de leider om mensen te beïnvloeden is propaganda.',
 '3|Statistiek: in 1960 woonden in Nederland ongeveer 1.000 mensen uit Turkije en Marokko, in 1980 ruim 200.000.|Welke ontwikkeling laat deze bron zien?|De komst van gastarbeiders en hun gezinnen|De dekolonisatie van Indonesië|De Europese eenwording|De watersnood|Het aantal steeg sterk door de komst van gastarbeiders en later hun gezinnen.',
 '3|Uit een rede van Churchill, 1946: "Van Stettin aan de Oostzee tot Triëst aan de Adriatische Zee is een IJzeren Gordijn over Europa neergedaald."|Wat bedoelt Churchill?|Europa was verdeeld in een Oost- en een West-blok|Er werd een muur van ijzer gebouwd door heel Europa|De Oostzee was bevroren|Europa ging samenwerken|Het IJzeren Gordijn staat voor de scheiding tussen het communistische Oosten en het Westen.'
];
// ---------- primaire of secundaire bron: 'beschrijving|p of s' ----------
const BRON_SOORT = [
 'Een Romeinse munt die bij Nijmegen is opgegraven|p','Een stenen bijl van 5000 jaar oud|p','Het dagboek van Anne Frank|p','Een foto van de bevrijding in mei 1945|p','De Nachtwacht van Rembrandt|p',
 'Een brief van Willem van Oranje uit 1572|p','Een krant van 2 februari 1953|p','Het reisverslag van een VOC-schipper uit 1620|p','Een affiche uit de verkiezingen van 1919|p','Een kaart uit de Atlas Maior van 1662|p',
 'Een tekening van een ridder in een middeleeuws boek|p','Een filmpje van de eerste televisie-uitzending|p',
 'Je geschiedenisboek over de Romeinen|s','Een documentaire uit 2020 over de Tweede Wereldoorlog|s','Een tekening in een kinderboek uit 2015 van hoe de hunebedden werden gebouwd|s',
 'Een website over de Gouden Eeuw, geschreven in 2022|s','Een spreekbeurt van een leerling over Karel de Grote|s','Een film uit 2019 over Michiel de Ruyter|s','Een nagebouwd Romeins fort in een museumpark|s','Een strip uit 1990 over de Opstand|s'
];
const BRON_MAKER = [
 '1|Op een muurschildering in een kerk uit 1400 staat een heilige die een draak verslaat.|Waarom liet de kerk dit schilderen?|Om de gelovigen een les te leren over goed en kwaad|Om te laten zien hoe draken eruitzagen|Om de schilder beroemd te maken|Om de kerk te verkopen|Kerken gebruikten schilderingen om verhalen uit het geloof te vertellen.',
 '1|Een portret van een rijke koopman in een mooie zwarte jas met een witte kraag, geschilderd in 1640.|Waarom liet de koopman dit portret maken?|Om te laten zien hoe rijk en belangrijk hij was|Om zijn jas te verkopen|Omdat de stadhouder dat verplicht stelde|Om een opstand te beginnen|Een duur portret liet zien dat je rijk en belangrijk was.',
 '1|Een prent uit 1584 laat zien hoe Willem van Oranje wordt vermoord, met een engel die hem naar de hemel brengt.|Wat vond de maker van Willem van Oranje?|Hij zag Willem als een held|Hij was blij dat Willem dood was|Hij vond Willem een verrader|Hij kende Willem niet|De engel laat zien dat de maker Willem een goed mens vond.',
 '1|Een Romeinse munt met het hoofd van keizer Augustus en de tekst "Augustus, zoon van een god".|Waarom liet de keizer dit op zijn munten zetten?|Iedereen die met de munt betaalde, moest zien hoe machtig hij was|Omdat er anders geen plaats was|Om de munt zwaarder te maken|Omdat hij de munt zelf maakte|Munten gingen door veel handen: een handige manier om je macht te laten zien.',
 '1|Een monnik schrijft rond 800 in een kroniek: "Onze goede keizer Karel overwon de heidense Saksen, God zij dank."|Wat vond de monnik van Karel de Grote?|Hij vond Karel een goede, christelijke keizer|Hij vond Karel een slechte keizer|Hij was zelf een Saks|Hij had geen mening|Woorden als "onze goede keizer" en "God zij dank" laten zien dat hij aan Karels kant stond.',
 '1|Een reclameplaat van de spoorwegen uit 1900 toont een snelle trein en blije reizigers: "Reis snel en veilig!"|Waarom moet je oppassen met deze bron?|Het is reclame: de maker wil dat je met de trein gaat|De trein bestond toen nog niet|Reizigers waren nooit blij|De plaat is te oud om te lezen|Reclame laat alleen de goede kanten zien.',
 '2|Een Duitse krant in bezet Nederland, 1942: "De Duitse troepen beschermen Nederland tegen de vijand."|Waarom is deze bron eenzijdig?|De krant moest schrijven wat de Duitse bezetter wilde|De journalist was er niet bij|Het is een heel oude krant|De krant was voor kinderen|In bezet Nederland werden kranten gecontroleerd door de bezetter.',
 '2|Een schilderij van een plantage in Suriname, gemaakt in opdracht van de plantage-eigenaar, met vrolijk dansende tot slaaf gemaakte mensen.|Waarom geeft dit schilderij geen eerlijk beeld?|De eigenaar wilde laten zien dat het goed ging op zijn plantage|De schilder kon niet goed schilderen|Er waren geen mensen op de plantage|Het schilderij is te klein|De opdrachtgever had er belang bij om de slavernij mooier voor te stellen dan hij was.',
 '2|Een verkiezingsaffiche uit 1918 van een arbeiderspartij: "Stem op ons voor de achturige werkdag!"|Wat wilde de maker bereiken?|Dat mensen op de arbeiderspartij gingen stemmen|Dat mensen langer gingen werken|Dat de koning meer macht kreeg|Dat er minder fabrieken kwamen|Een verkiezingsaffiche is gemaakt om stemmen te winnen.',
 '3|Een geschiedenisboek uit 1910 noemt de VOC "de trots van ons land" en zegt niets over geweld.|Hoe verklaar je deze kijk op de VOC?|De schrijver keek met de ideeën van zijn eigen tijd, waarin men trots was op de koloniën|De schrijver had alle bronnen gelezen|In 1910 wist niemand iets van de VOC|Het boek gaat over een andere VOC|Elke tijd kijkt anders naar het verleden; dat heet standplaatsgebondenheid.',
 '3|Een Amerikaanse en een Russische krant schrijven in 1962 allebei over de Cubacrisis. Elk land geeft de ander de schuld.|Wat leer je hiervan over bronnen?|Je moet bronnen van beide kanten vergelijken|Kranten liegen altijd|Alleen de Amerikaanse krant is betrouwbaar|Kranten zijn geen bronnen|Door bronnen van verschillende kanten te vergelijken, krijg je een vollediger beeld.'
];
// ---------- feit of mening ----------
const FEIT_MENING = [
 'Willem van Oranje werd in 1584 vermoord.|f','De Nachtwacht is het mooiste schilderij ooit gemaakt.|m','De VOC werd in 1602 opgericht.|f','Karel de Grote was de beste koning die er ooit was.|m','In 1953 braken in Zeeland de dijken door.|f',
 'De Romeinen waren slimmer dan de Germanen.|m','Op 1 juli 1863 werd de slavernij in Suriname afgeschaft.|f','Het was vroeger veel gezelliger dan nu.|m','Napoleon lijfde Nederland in 1810 in bij Frankrijk.|f','Ridders waren de dapperste mensen van de middeleeuwen.|m',
 'Anne Frank schreef een dagboek in het Achterhuis.|f','De Gouden Eeuw was de beste tijd voor iedereen in Nederland.|m','De eerste trein in Nederland reed tussen Amsterdam en Haarlem.|f','Hunebedden zijn saai om te bekijken.|m','In 1919 kregen vrouwen in Nederland kiesrecht.|f',
 'Thorbecke had gelijk dat de koning minder macht moest krijgen.|m','De Hanze was een samenwerking van handelssteden.|f','Erasmus was de wijste man van zijn tijd.|m'
];
const BRON_BETROUW = [
 '2|Een leerling wil weten hoe kinderen in 1880 in fabrieken werkten. Welke bron is het meest bruikbaar?|Een verslag van een fabrieksinspecteur uit 1880|Een sprookjesboek uit 1880|Een foto van een moderne fabriek|Een folder van een pretpark|Het verslag is gemaakt in die tijd door iemand die het met eigen ogen zag.',
 '2|Over de watersnood van 1953 zijn twee bronnen: een krantenbericht van 2 februari 1953 en een strip uit 2020. Welke is betrouwbaarder over wat er gebeurde?|Het krantenbericht van 1953|De strip uit 2020|Ze zijn even betrouwbaar|Geen van beide|Het krantenbericht is uit de tijd zelf, gemaakt door verslaggevers die erbij waren.',
 '2|Een soldaat schrijft in 1916 een brief naar huis: "Het gaat prima hier, maak je geen zorgen." Waarom is dit misschien niet de hele waarheid?|Hij wilde zijn familie niet ongerust maken en brieven werden gecontroleerd|Soldaten konden niet schrijven|Het was echt heel gezellig in de loopgraven|Brieven kwamen nooit aan|Een maker kan redenen hebben om iets mooier te maken dan het was.',
 '2|Iemand vertelt in 2020 aan zijn kleinkind over de bevrijding van 1945, toen hij zes jaar was. Waar moet je op letten?|Hij was toen jong en het is lang geleden, dus hij kan dingen vergeten of door elkaar halen|Ouderen vertellen altijd de waarheid|Hij was er niet bij|Het is een secundaire bron van een historicus|Herinneringen zijn waardevol, maar na 75 jaar kunnen ze veranderen.',
 '2|Je wilt weten hoe een Romeins fort eruitzag. Welke bron helpt het meest?|De opgegraven fundering van een fort met een tekening van archeologen|Een tekenfilm over Romeinen|Een foto van een kasteel uit de middeleeuwen|Een Romeins kookboek|De resten van het fort zelf vertellen hoe het gebouwd was.',
 '2|Twee kronieken beschrijven dezelfde veldslag. De ene zegt dat er 1000 vijanden waren, de andere 10.000. Wat doe je?|Andere bronnen zoeken en kijken wie de kronieken schreef|De hoogste aantal kiezen omdat dat spannender is|Allebei weggooien|De oudste altijd geloven|Bij tegenstrijdige bronnen zoek je meer bronnen en kijk je naar de makers.',
 '3|Een historicus onderzoekt hoe Nederlanders in 1945 over de bevrijding dachten. Welke bron is het meest representatief?|Honderden dagboeken en brieven van gewone mensen uit 1945|Eén dagboek van een burgemeester|Een film uit 2015|Een interview met een kind van nu|Veel bronnen van verschillende mensen geven een representatief beeld.',
 '3|Een bron is betrouwbaar als ... Welke aanvulling klopt?|de maker het zelf meemaakte en geen belang had om te overdrijven|hij heel oud is|hij in een museum ligt|hij mooi is gemaakt|Betrouwbaarheid hangt af van de maker, zijn kennis en zijn bedoeling.',
 '3|Waarom is propaganda geen betrouwbare bron over hoe het echt was, maar wel een bruikbare bron?|Ze laat zien wat de makers wilden dat mensen dachten|Ze is altijd waar|Ze is gemaakt door historici|Ze is nooit bruikbaar|Propaganda vertelt niet hoe het echt was, maar wel wat de machthebbers wilden: dat kun je onderzoeken.'
];
// wat maakt een bron betrouwbaarder? 'zin|j' = ja, 'zin|n' = nee
const BETROUW_TIK = ['De maker was er zelf bij|j','De bron is gemaakt in de tijd zelf|j','De maker had geen reden om te overdrijven|j','Andere bronnen zeggen hetzelfde|j','De maker had verstand van het onderwerp|j',
 'De bron is heel mooi gemaakt|n','Het is reclame of propaganda|n','De maker hoorde het jaren later van iemand anders|n','De bron is spannend geschreven|n','De maker wilde iets verkopen|n','De bron ligt in een groot museum|n'];
const parseB = x => { const d=x.split('|'); return {b:+d[0],bron:d[1],vraag:d[2],goed:d[3],fout:d.slice(4,7),uitleg:d[7]} };
const PI = BRON_INHOUD.map(parseB), PM = BRON_MAKER.map(parseB), PB = BRON_BETROUW.map(x=>{ const d=x.split('|'); return {b:+d[0],vraag:d[1],goed:d[2],fout:d.slice(3,6),uitleg:d[6]} });
// uit welk tijdvak komt de bron? (null = niet eenduidig; dan geen combinatievraag)
[1,2,null,null,6,3,9,8,7,9,10,8,9,7,6,9,10,9].forEach((t,i)=>{ PI[i].tv=t });
[4,6,5,2,3,null,9,null,9,null,10].forEach((t,i)=>{ PM[i].tv=t });
// combinatievraag (vanaf Niveau 5): wat zegt de bron, en uit welk tijdvak komt hij?
// Op de basisschool alleen bij bronnen uit tijdvakken die de leerling al heeft gehad.
const bronTwee = (v,n) => { const q=v._q, max=n>=5?10:Math.max(4,tvTot(n)); if(!q||!q.tv||q.tv>max) return null;
  return {intro:BRON(q.bron),delen:[{vraag:q.vraag,goed:q.goed,fout:q.fout},{vraag:'Uit welk tijdvak komt deze bron?',goed:tvNaam(q.tv),fout:buren(q.tv,max).map(x=>tvNaam(x.nr))}],
    uitleg:`${q.uitleg} De bron komt uit tijdvak ${q.tv}, de tijd van ${tvKlein(TV(q.tv))}.`} };
// aantikken: vier zinnen, minstens één van elke soort
function tikVier(r,lijst,soortGoed){ const sp=lijst.map(x=>x.split('|')); const g=r.shuffle(sp.filter(x=>x[1]===soortGoed)), f=r.shuffle(sp.filter(x=>x[1]!==soortGoed));
  const ng=r.int(1,3), z=r.shuffle(g.slice(0,ng).concat(f.slice(0,4-ng))); return {woorden:z.map(x=>x[0]),goed:z.map((x,i)=>x[1]===soortGoed?i:-1).filter(i=>i>=0)} }
const binnenBand = (lijst,n) => { const b=band(n); const l=lijst.filter(x=>x.b===b); return l.length?l.concat(lijst.filter(x=>x.b===b-1)):lijst.filter(x=>x.b<b) };

for(let n=1;n<=12;n++){
  MC({id:`R${n}.inhoud`,niv:n,dom:'R',sub:'inhoud',naam:'Wat vertelt deze bron?',
    uitleg:'Een bron is alles wat uit het verleden overgebleven is: voorwerpen, teksten, afbeeldingen. Lees of bekijk de bron goed en kijk alleen naar wat er echt staat of te zien is.',
    maak:r=>{ const q=r.pick(binnenBand(PI,n)); return {vraag:`${BRON(q.bron)}${q.vraag}`,goed:q.goed,fout:q.fout,uitleg:q.uitleg,_q:q} },
    tweeMaak:(r,v)=>bronTwee(v,n) });
  MC({id:`R${n}.soort`,niv:n,dom:'R',sub:'maker',naam:n<=4?'Uit die tijd of later gemaakt?':'Primaire en secundaire bronnen',flits:true,
    uitleg:'Een bron uit de tijd zelf heet een primaire bron (een munt, een brief, een foto van toen). Iets wat later over het verleden is gemaakt, zoals je geschiedenisboek of een film van nu, is een secundaire bron.',
    maak:r=>{ const [b,s]=r.pick(BRON_SOORT).split('|'); const p=s==='p';
      return n<=4 ? {vraag:`<b>${b}</b>. Is deze bron gemaakt in de tijd zelf, of later?`,goed:p?'In de tijd zelf':'Later, over het verleden',fout:p?['Later, over het verleden','Dat kun je nooit weten']:['In de tijd zelf','Dat kun je nooit weten'],uitleg:p?'Deze bron is gemaakt in de tijd zelf.':'Deze bron is later gemaakt, over het verleden.'}
        : {vraag:`<b>${b}</b>. Wat voor bron is dit?`,goed:p?'Een primaire bron':'Een secundaire bron',fout:p?['Een secundaire bron','Geen bron']:['Een primaire bron','Geen bron'],uitleg:p?'Gemaakt in de tijd zelf: een primaire bron.':'Later gemaakt over het verleden: een secundaire bron.'} },
    tikMaak:r=>Object.assign(tikVier(r,BRON_SOORT,'p'),{vraag:n<=4?'Tik alle bronnen aan die gemaakt zijn <b>in de tijd zelf</b>.':'Tik alle <b>primaire</b> bronnen aan.',zinnen:true,
      uitleg:'Primair (uit de tijd zelf): voorwerpen, brieven, foto\'s en kranten van toen. Secundair: alles wat later over het verleden is gemaakt, zoals boeken, films en websites van nu.'}) });
  if(n>=2) MC({id:`R${n}.maker`,niv:n,dom:'R',sub:'maker',naam:'Wie maakte de bron, en waarom?',
    uitleg:'Elke bron is door iemand gemaakt, met een bedoeling. Vraag je af: wie maakte dit, wanneer, en wat wilde de maker bereiken?',
    maak:r=>{ const q=r.pick(binnenBand(PM,n)); return {vraag:`${BRON(q.bron)}${q.vraag}`,goed:q.goed,fout:q.fout,uitleg:q.uitleg,_q:q} },
    tweeMaak:(r,v)=>bronTwee(v,n) });
  MC({id:`R${n}.feit`,niv:n,dom:'R',sub:'betrouwbaar',naam:'Feit of mening?',flits:true,
    uitleg:'Een feit kun je controleren: het is waar of niet waar. Een mening is wat iemand ervan vindt; daar kun je het mee oneens zijn. Woorden als mooiste, beste en saai wijzen vaak op een mening.',
    maak:r=>{ const [z,s]=r.pick(FEIT_MENING).split('|'); const f=s==='f'; return {vraag:`<i>${z}</i><br>Is dit een feit of een mening?`,goed:f?'Een feit':'Een mening',fout:f?['Een mening','Allebei niet']:['Een feit','Allebei niet'],uitleg:f?'Dit kun je controleren in bronnen: een feit.':'Dit is wat iemand ervan vindt: een mening.'} },
    tikMaak:r=>Object.assign(tikVier(r,FEIT_MENING,'m'),{vraag:'Tik alle <b>meningen</b> aan.',zinnen:true,
      uitleg:'Een mening herken je aan woorden als mooiste, beste, saai of gezellig: daar kun je het mee oneens zijn. Een feit kun je controleren.'}) });
  if(n>=5) MC({id:`R${n}.betrouwbaar`,niv:n,dom:'R',sub:'betrouwbaar',naam:'Betrouwbaar en bruikbaar',
    uitleg:'Betrouwbaar: kun je erop aan dat het klopt? Kijk naar de maker, of die erbij was en of die een reden had om te overdrijven. Bruikbaar: helpt de bron jou bij je vraag?',
    maak:r=>{ const q=r.pick(binnenBand(PB,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,uitleg:q.uitleg} },
    tikMaak:r=>Object.assign(tikVier(r,BETROUW_TIK,'j'),{vraag:'Tik alles aan wat een bron <b>betrouwbaarder</b> maakt.',zinnen:true,
      uitleg:'Een bron is betrouwbaarder als de maker erbij was of er verstand van had, als hij geen reden had om te overdrijven en als andere bronnen hetzelfde zeggen.'}) });
}

// ---------- Verbanden ----------
// oorzaak en gevolg: 'b|oorzaak|gevolg'
const OORZAAK = [
 '1|Mensen gingen landbouw bedrijven|ze gingen op één vaste plek wonen','1|De Romeinen wilden hun rijk beschermen|ze bouwden forten langs de Rijn','1|Monniken schreven boeken met de hand over|boeken waren zeldzaam en duur',
 '1|Er kwam meer handel|steden groeiden','1|De boekdrukkunst werd uitgevonden|boeken werden goedkoper en meer mensen konden lezen','1|De Spaanse koning vervolgde protestanten en hief hoge belastingen|de Nederlanden kwamen in opstand',
 '2|De VOC handelde in specerijen uit Azië|de Republiek werd rijk','2|Er werden fabrieken met stoommachines gebouwd|veel mensen trokken van het platteland naar de stad','2|Kinderen werkten lange dagen in fabrieken|Van Houten maakte een wet tegen kinderarbeid',
 '2|Het Duitse leger bombardeerde Rotterdam in mei 1940|Nederland gaf zich over','2|De dijken waren te zwak bij een zware storm in 1953|de Deltawerken werden gebouwd','2|Fabrieken hadden in de jaren zestig te weinig arbeiders|er kwamen gastarbeiders naar Nederland',
 '2|In 1959 werd bij Slochteren een enorme gasbel gevonden|bijna alle huizen gingen koken en stoken op aardgas','2|Napoleon lijfde Nederland in bij Frankrijk|iedereen moest een vaste achternaam hebben','2|Thorbecke schreef de grondwet van 1848|de koning kreeg minder macht',
 '3|De beurskrach van 1929|miljoenen mensen werden werkloos in de economische wereldcrisis','3|Na de Tweede Wereldoorlog wilden Europese landen nooit meer oorlog|ze gingen economisch samenwerken','3|Japan bezette Nederlands-Indië in de Tweede Wereldoorlog|de onafhankelijkheidsbeweging werd sterker',
 '3|De industrialisatie zorgde voor slechte omstandigheden voor arbeiders|er ontstonden vakbonden en socialistische partijen','3|Luther verspreidde zijn kritiek op de kerk met gedrukte pamfletten|zijn ideeën verspreidden zich snel door Europa','3|Vorsten wilden alle macht hebben|ze bouwden een eigen leger en bestuur op met ambtenaren',
 '3|Europeanen zochten een zeeroute naar de specerijen in Azië|de Europese overzeese expansie begon'
];
const VERANDER = [
 '1|Wat veranderde er toen jagers boeren werden?|Ze gingen op één plek wonen|Ze gingen in steden wonen|Ze gingen op reis naar Amerika|Er veranderde niets|Boeren moesten bij hun akkers en dieren blijven.',
 '1|Wat bleef hetzelfde tussen de tijd van monniken en ridders en de tijd van steden en staten?|De meeste mensen bleven boer|Iedereen ging in de stad wonen|Er kwamen fabrieken|Iedereen kon lezen|Ook toen steden groeiden, woonden de meeste mensen nog op het platteland.',
 '1|Hoe veranderde het reizen door de eerste trein in 1839?|Reizen ging veel sneller|Reizen werd langzamer|Mensen gingen niet meer reizen|Er kwamen meer paarden|De trein was veel sneller dan de trekschuit of de koets.',
 '1|Wat veranderde er toen de Romeinen in Nederland kwamen?|Er kwamen stenen gebouwen, wegen en forten|Er kwamen fabrieken|Iedereen werd christen|Er kwam televisie|De Romeinen bouwden in steen; daarvoor woonden mensen in houten boerderijen.',
 '1|Wat veranderde er door de boekdrukkunst?|Boeken werden goedkoper en sneller gemaakt|Monniken gingen meer boeken overschrijven|Niemand las nog boeken|Boeken werden alleen nog van perkament|Met losse letters kon je in korte tijd veel boeken drukken.',
 '1|Wat bleef in Nederland al eeuwenlang hetzelfde?|Mensen moesten zich beschermen tegen het water|Mensen woonden in hunebedden|Iedereen was ridder|Er was altijd een keizer|Van terpen en dijken tot de Deltawerken: de strijd tegen het water loopt door de hele geschiedenis.',
 '2|Wat veranderde er door de grondwet van 1848?|Het parlement kreeg meer macht en de koning minder|De koning kreeg alle macht|Iedereen mocht stemmen|Nederland werd een republiek|De ministers werden verantwoordelijk, niet meer de koning.',
 '2|Wat veranderde er in de jaren zestig in de huiskamer?|Bijna iedereen kreeg een televisie|Iedereen kreeg een computer|Er kwamen open haarden|Mensen gingen in hunebedden wonen|In de jaren zestig stond in bijna elke huiskamer een tv.',
 '2|Wat veranderde er voor vrouwen in 1919?|Ze mochten stemmen|Ze mochten voor het eerst werken|Ze mochten voor het eerst trouwen|Er veranderde niets|In 1919 kregen vrouwen kiesrecht.',
 '2|Na 1863 was de slavernij in Suriname afgeschaft. Wat bleef nog tien jaar hetzelfde?|De vrijgemaakte mensen moesten nog tien jaar op de plantages werken (Staatstoezicht)|Ze mochten meteen gaan waar ze wilden|Ze kregen land van de regering|Ze gingen allemaal naar Nederland|Tot 1873 moesten zij onder Staatstoezicht verplicht doorwerken.',
 '3|Welke verandering hoort bij de industriële revolutie?|Van handwerk thuis naar machines in fabrieken|Van fabrieken naar handwerk|Van steden naar jagen en verzamelen|Van democratie naar absolutisme|Machines namen het werk over en de productie verhuisde naar fabrieken.',
 '3|Wat is een voorbeeld van continuïteit (iets wat bleef) in de Republiek na de Opstand?|De gewesten en steden hielden hun eigen rechten en bestuur|Er kwam een absolute koning|Iedereen werd katholiek|De handel stopte|De steden en gewesten behielden hun oude rechten, ook zonder koning.',
 '3|Hoe veranderde de positie van Nederland in de wereld na de dekolonisatie?|Nederland verloor zijn grote koloniën en richtte zich meer op Europa|Nederland kreeg meer koloniën|Nederland werd een wereldmacht|Er veranderde niets|Na Indonesië (1949) en Suriname (1975) richtte Nederland zich meer op Europa.'
];
const HEDEN = [
 '1|In veel steden staat nog een stadsmuur of een stadspoort. Uit welke tijd komen die meestal?|De tijd van steden en staten|De tijd van jagers en boeren|De tijd van televisie en computer|De tijd van de wereldoorlogen|Steden bouwden muren in de middeleeuwen, vooral in de tijd van steden en staten.',
 '1|Waarom heten veel plaatsen in Nederland bijvoorbeeld "Utrecht" of "Nijmegen"?|Die namen komen van Romeinse forten en nederzettingen|Die namen zijn in 2000 bedacht|Ze zijn genoemd naar voetballers|Ze komen van de VOC|Utrecht (Traiectum) en Nijmegen (Noviomagus) waren Romeinse plaatsen.',
 '1|Welk lied herinnert nog steeds aan Willem van Oranje?|Het Wilhelmus|Hebban olla vogala|Lang zal ze leven|Sinterklaasliedjes|Het Wilhelmus is ons volkslied en gaat over Willem van Oranje.',
 '1|Waarom zijn de Deltawerken nu nog belangrijk?|Ze beschermen Zeeland en Zuid-Holland tegen de zee|Ze maken stroom voor heel Europa|Ze zijn gebouwd door de Romeinen|Er rijden treinen over|Sinds de watersnood van 1953 beschermen ze het land tegen overstromingen.',
 '2|Wat herdenken we op 4 mei?|De mensen die zijn omgekomen in oorlogen sinds de Tweede Wereldoorlog|Het einde van de slavernij|De verjaardag van de koning|De watersnood van 1953|Op 4 mei is de Nationale Dodenherdenking.',
 '2|Waarom wordt Keti Koti op 1 juli gevierd?|Het herdenkt en viert het einde van de slavernij in 1863|Het is de verjaardag van de koning|Het viert de komst van de televisie|Het herdenkt de watersnood|Op 1 juli 1863 werd de slavernij in Suriname en op de Antillen afgeschaft.',
 '2|Waarom heet een vliegveld bij Amsterdam Schiphol en ligt het onder zeeniveau?|Het ligt in de drooggemalen Haarlemmermeer|Het is gebouwd door de Romeinen|Er stond vroeger een kasteel|Het ligt op een berg|Net als de Beemster werd de Haarlemmermeer drooggemalen; daar ligt nu Schiphol.',
 '2|Waarom spreken veel mensen in Suriname Nederlands?|Suriname was lang een Nederlandse kolonie|Het is een Europees land|Ze leerden het via de televisie|Het is toeval|Door de koloniale geschiedenis is Nederlands de officiële taal van Suriname.',
 '3|Waarom wordt er nu gediscussieerd over standbeelden van bijvoorbeeld J.P. Coen?|Hij wordt geëerd, maar was verantwoordelijk voor veel geweld in Azië|Hij was een voetballer|Het standbeeld is te klein|Hij heeft nooit bestaan|Mensen geven verschillende betekenissen aan het verleden; daarover gaat de discussie.',
 '3|Waarom heeft Nederland nu nog een koning, maar beslist het parlement?|Sinds 1848 is Nederland een constitutionele monarchie met parlementaire democratie|De koning heeft alle macht|Het parlement is in 2000 bedacht|Er is geen koning meer|De grondwet van 1848 legde de basis: de koning is onschendbaar, de ministers zijn verantwoordelijk.',
 '3|Welke ontwikkeling uit het verleden verklaart dat Nederland nu een veelkleurige samenleving is?|Migratie uit de koloniën en van gastarbeiders na 1945|De komst van de Romeinen|Het hofstelsel|De boekdrukkunst|Mensen uit Indonesië, Suriname, de Antillen en gastarbeiders en hun gezinnen vestigden zich in Nederland.'
];
// verandering (v) of continuïteit (c)
const VERANDER_TIK = ['Na 1848 kreeg het parlement meer macht en de koning minder|v','Door de trein ging reizen veel sneller|v','Vanaf 1919 mochten vrouwen stemmen|v','Door de boekdrukkunst werden boeken goedkoper|v',
 'In de jaren zestig kreeg bijna iedereen een televisie|v','De eerste boeren gingen op één vaste plek wonen|v','Op 1 juli 1863 werd de slavernij in Suriname afgeschaft|v',
 'Ook toen de steden groeiden, woonden de meeste mensen nog op het platteland|c','Eeuwenlang moesten Nederlanders zich beschermen tegen het water|c','Het Wilhelmus wordt al eeuwenlang gezongen|c',
 'Amsterdam is al eeuwenlang een belangrijke handelsstad|c','Na de Opstand hielden de steden en gewesten hun eigen rechten|c','Al sinds 1815 is Nederland een koninkrijk|c'];
// het verleden in het heden: wat je nu ziet ↔ waar het vandaan komt
const HEDEN_KOPPEL = [['Het Wilhelmus','Willem van Oranje'],['Keti Koti op 1 juli','het einde van de slavernij in 1863'],['Dodenherdenking op 4 mei','de Tweede Wereldoorlog'],['De Deltawerken','de watersnood van 1953'],
 ['De naam Utrecht','een Romeins fort'],['Stadsmuren en stadspoorten','de middeleeuwen'],['Schiphol onder zeeniveau','de drooggemalen Haarlemmermeer'],['Nederlands in Suriname','de koloniale tijd'],
 ['Een parlement dat beslist, niet de koning','de grondwet van 1848'],['Hunebedden in Drenthe','de eerste boeren'],['De grachten van Amsterdam','de Gouden Eeuw'],['Betalen met de euro','de Europese samenwerking']];
const PO = OORZAAK.map(x=>{ const [b,o,g]=x.split('|'); return {b:+b,o,g} });
const PV = VERANDER.map(x=>{ const d=x.split('|'); return {b:+d[0],vraag:d[1],goed:d[2],fout:d.slice(3,6),uitleg:d[6]} });
const PH = HEDEN.map(x=>{ const d=x.split('|'); return {b:+d[0],vraag:d[1],goed:d[2],fout:d.slice(3,6),uitleg:d[6]} });
for(let n=1;n<=12;n++){
  const po=binnenBand(PO,n);
  MC({id:`V${n}.oorzaak`,niv:n,dom:'V',sub:'oorzaak',naam:'Oorzaak en gevolg',
    uitleg:'Een oorzaak is de reden waarom iets gebeurt. Een gevolg is wat er daardoor gebeurt. Test het met het woord "daardoor": oorzaak, daardoor gevolg.',
    maak:r=>{ const q=r.pick(po), ander=PO.filter(x=>x!==q); return r.ja() ? {vraag:`<i>${q.o}.</i><br>Wat was daarvan een <b>gevolg</b>?`,goed:Cap(q.g),fout:ander.map(x=>Cap(x.g)),uitleg:`${q.o}. Daardoor ${q.g}.`}
      : {vraag:`<i>${Cap(q.g)}.</i><br>Wat was daarvan de <b>oorzaak</b>?`,goed:q.o,fout:ander.map(x=>x.o),uitleg:`${q.o}. Daardoor ${q.g}.`} },
    koppel:(v,r)=>{ const ks=r.shuffle(po).slice(0,4); return {vraag:'Koppel elke oorzaak aan het gevolg.',paren:ks.map(x=>[x.o,Cap(x.g)])} } });
  MC({id:`V${n}.verandering`,niv:n,dom:'V',sub:'verandering',naam:'Wat veranderde er en wat bleef hetzelfde?',
    uitleg:'Geschiedenis gaat over verandering: wat was anders dan ervoor? Maar ook over continuïteit: wat bleef hetzelfde? Vergelijk steeds het "voor" en het "na".',
    maak:r=>{ const q=r.pick(binnenBand(PV,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,uitleg:q.uitleg} },
    tikMaak:r=>Object.assign(tikVier(r,VERANDER_TIK,'v'),{vraag:'Tik alle zinnen aan die over een <b>verandering</b> gaan. De andere zinnen gaan over iets wat hetzelfde bleef.',zinnen:true,
      uitleg:'Een verandering: na een bepaald moment was het anders dan ervoor. Continuïteit: iets bleef lange tijd hetzelfde.'}) });
  MC({id:`V${n}.heden`,niv:n,dom:'V',sub:'nu',naam:'Het verleden in het heden',
    uitleg:'Het verleden zie je overal terug: in plaatsnamen, gebouwen, feestdagen, onze taal en onze wetten. En mensen kijken soms verschillend naar hetzelfde verleden.',
    maak:r=>{ const q=r.pick(binnenBand(PH,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,uitleg:q.uitleg} },
    koppel:(v,r)=>({vraag:'Koppel wat je nu ziet aan waar het vandaan komt.',paren:r.shuffle(HEDEN_KOPPEL).slice(0,4)}) });
}

// ===== Mijn regio: de regiocanons van canonvannederland.nl =====
// Naast de landelijke Canon van Nederland hebben provincies, streken en steden een eigen canon (canonvannederland.nl/nl/regiocanons).
// Een school kiest één regiocanon (instelling van de school of klas, nooit van een leerling). Thuis kiest de ouder er een.
// Auteursrecht: de teksten en beelden op canonvannederland.nl zijn van de makers van elke regiocanon. Wij nemen niets over:
// lessen, vragen en opdrachten zijn eigen teksten op basis van de feiten, met een link naar het venster als bron.
// Velden van een regiocanon: id, naam, pad (achter canonvannederland.nl), vensters (lijst van de canon zelf: nr, titel, periode),
// uitgewerkt (de vensters met les, vragen, werkblad en uitje; zie g6-…).
const CANON_SITE = 'https://www.canonvannederland.nl';
const PROVINCIES = [
 ['drenthe','Drenthe',[['Onderwijscanon van Drenthe (po)','drenthe-po'],['Onderwijscanon van Drenthe (vo)','drenthe-vo'],['Canon van Borger-Odoorn (groep 5 en 6)','borger-odoorn-groep-5-6'],['Canon van Borger-Odoorn (groep 7 en 8)','borger-odoorn-groep-7-8'],['Canon van Coevorden','coevorden'],['Canon van Hoogeveen','hoogeveen'],['Canon van Meppel','meppel'],['Canon van Noordenveld','noordenveld'],['Canon van Tynaarlo','tynaarlo'],['Canon van Zuidwolde','zuidwolde']]],
 ['flevoland','Flevoland',[['Canon van Flevoland','flevoland']]],
 ['fryslan','Friesland',[['Fryske Kanon','fryslan'],['Canon van Ameland','ameland'],['Canon van Leeuwarden','leeuwarden']]],
 ['gelderland','Gelderland',[['De Gelderse canon','gelderland'],['Canon van Arnhem','arnhem'],['Canon van Barneveld','barneveld'],['Canon van Buren','buren'],['Canon van Culemborg','culemborg'],['Canon van Doetinchem','doetinchem'],['Canon van Ede','ede'],['Canon van Ermelo','ermelo'],['Canon van Groesbeek','groesbeek'],['Canon van Harderwijk','harderwijk'],['Canon van Hattem','hattem'],['Canon van Lingewaard','lingewaard'],['Canon van Lochem','lochem'],['Verhaal tussen Maas en Waal','maas-en-waal'],['Canon van Nijkerk','nijkerk'],['Canon van Nijmegen','nijmegen'],['Canon van Putten','putten'],['Canon van Rheden','rheden'],['Canon van Ruurlo','ruurlo'],['Canon van Tiel','tiel'],['Canon van West Betuwe','west-betuwe']]],
 ['groningen','Groningen',[['Onderwijscanon van Groningen','groningen-onderwijs'],['Canon van Groningen','groningen'],['Canon van het Oldambt','oldambt'],['Canon van het Westerkwartier','westerkwartier'],['Onderwijscanon van het Westerkwartier','onderwijs-westerkwartier'],['Canon van Westerwolde','westerwolde'],['Onderwijscanon van Westerwolde','ter-apel']]],
 ['limburg','Limburg',[['De Nieuwe Canon van Limburg','limburg-nieuw'],['Canon van Gennep','gennep']]],
 ['noord-brabant','Noord-Brabant',[['Blikken op Brabant','blikken-op-brabant'],['De Canon van Lammers','de-canon-van-lammers'],['Canon van Altena','altena'],['Canon van Oost-, West- en Middelbeers','oost-west-middelbeers'],['Canon van Best','best'],['Canon van Eindhoven','eindhoven'],['Canon van Gemert-Bakel','gemert-bakel'],['Canon van Gilze en Rijen','gilze-rijen'],['Canon van Grave','grave'],['Canon van ’s-Hertogenbosch','s-hertogenbosch'],['Canon van het Bossche water','bossche-water'],['Canon van Hilvarenbeek','hilvarenbeek'],['Canon van Hoeven','hoeven'],['Canon van De Kempen','kempen'],['Canon van Meierijstad','meierijstad'],['Tachtigjarige Oorlog en boerenverdriet in de Meierij','80-jaar-oorlog-en-boerenverdriet-meierij'],['Canon van Moerdijk','moerdijk'],['Canon van Nuenen, Gerwen en Nederwetten','nuenen-gerwen-nederwetten'],['Canon van Oirschot','oirschot'],['Canon van Rosmalen','rosmalen'],['Canon van Waalre','waalre'],['Canon van Waalwijk','waalwijk']]],
 ['noord-holland','Noord-Holland',[['Canon van Alkmaar','alkmaar'],['Canon van Amstelland en de Meerlanden','amstelland-en-meerlanden'],['Onderwijscanon Amstelland en de Meerlanden','onderwijscanon-amstelland-en-de-meerlanden'],['Onderwijscanon van Amsterdam','amsterdam'],['Canon van Diemen','diemen'],['Onderwijscanon van Diemen','onderwijscanon-van-diemen'],['Onderwijscanon van Gooi en Vechtstreek','onderwijscanon-gooi'],['Canon van Haarlem','haarlem'],['Canon van Heemstede en Bennebroek','heemstede-en-bennebroek'],['Canon van Hollands Kroon','hollands-kroon'],['Canon van Huizen','huizen'],['Canon van Kennemerland','kennemerland'],['Onderwijscanon van Kennemerland','onderwijscanon-kennemerland'],['Canon van de Noordkop','noordkop'],['Onderwijscanon van de Noordkop','onderwijscanon-noordkop'],['Canon van Velsen','velsen'],['Onderwijscanon Velsen','onderwijscanon-velsen'],['Canon van Waterland','waterland'],['Onderwijscanon Waterland','onderwijscanon-waterland'],['Canon van West-Friesland','west-friesland'],['Onderwijscanon West-Friesland','onderwijscanon-west-friesland'],['Canon van de Zaanstreek','zaanstreek'],['Onderwijscanon Zaanstreek','onderwijscanon-zaanstreek'],['Canon van de Zijpe','zijpe'],['Canon van de Noord-Hollandse archeologie','noord-holland-archeologie']]],
 ['overijssel','Overijssel',[['Canon van Overijssel','overijssel'],['Canon van Overijssel in de klas','overijssel-in-de-klas'],['Land van Vollenhove','land-van-vollenhove'],['Salland','salland'],['Twente','twente']]],
 ['utrecht','Utrecht',[['Regio Noordwest','regio-noordwest'],['Regio Eemland','regio-eemland'],['Canon van de stad Utrecht','stad'],['Utrechtse canon in de klas','onderwijscanon'],['Regenboogcanon van Utrecht','regenboogcanon'],['Canon van Leidsche Rijn','leidsche-rijn'],['Regio Zuidwest','regio-zuidwest'],['Regio Zuidoost','regio-zuidoost']]],
 ['zeeland','Zeeland',[['De Zeeuwse Canon','zeeland'],['Vensters op Zeeuws erfgoed','vensters-op-zeeuws-erfgoed'],['Canon van Vlissingen','vlissingen']]],
 ['zuid-holland','Zuid-Holland',[['Canon van Zuid-Holland','zuid-holland'],['Archeologie in Zuid-Holland','zuid-holland-archeologie'],['Water en wegen in Zuid-Holland','zuid-holland-water-en-wegen'],['Canon van de Oude Hollandse Waterlinie','oude-hollandse-waterlinie-zh'],['Canon van Alblasserwaard en Vijfheerenlanden','alblasserwaard-vijfheerenlanden'],['Canon van Alphen aan den Rijn','alphen-aan-den-rijn'],['Canon van Benthuizen, Hazerswoude en Koudekerk aan den Rijn','benthuizen-hazerswoude-koudekerk'],['Canon van Boskoop','boskoop'],['Canon van Capelle aan den IJssel','capelle-aan-den-ijssel'],['Canon van Delft','delft'],['Canon van Dordrecht','dordrecht'],['Canon van Gouda','gouda'],['Molukkers in Krimpen aan den IJssel','molukkers-in-krimpen-aan-den-ijssel'],['Canon van Leidschendam-Voorburg','leidschendam-voorburg'],['Canon van Leiderdorp','leiderdorp'],['Canon van Maassluis','maassluis'],['Canon van Rijnland','rijnland'],['Canon van Rotterdam','rotterdam'],['Canon van Schiedam','schiedam'],['Canon van Vlaardingen','vlaardingen'],['Canon van Voorne-Putten en Rozenburg','voorne-putten-en-rozenburg'],['Canon van Voorschoten','voorschoten'],['Canon van Wateringen-Kwintsheul','wateringen-kwintsheul'],['Canon van Zoetermeer','zoetermeer'],['Canon van de Zwijndrechtse Waard','zwijndrechtse-waard'],['De Goudse Sint-Jan','goudse-sint-jan'],['Buitenmuseum Den Haag','den-haag-buitenmuseum'],['Dwarsdrijverscanon Voorhout','voorhout-dwarsdrijvers'],['Canon van FC Dordrecht','fc-dordrecht'],['Canon van Museum Engelandvaarders','museum-engelandvaarders'],['Canon van de Vereniging De Binnenvaart','vereniging-de-binnenvaart'],['Canon Historische Vereniging De Motte','goeree-overflakkee-de-motte'],['Delft: Sint Joris Gasthuis','delft-sint-joris-gasthuis'],['Erfgoed in Bibliotheek Rotterdam','rotterdam-bibliotheek-erfgoed'],['Canon van de Rotterdamsche Tramweg Maatschappij','rotterdamsche-tramweg-maatschappij'],['Streekmuseum Goeree-Overflakkee in 71 voorwerpen','goeree-overflakkee-streekmuseum'],['Muntschat Goeree-Overflakkee','goeree-overflakkee-muntschat']]],
 ['caribisch-gebied','Caribisch gebied',[['Canon van Curaçao','curacao']]]
];
// REGIOS: alle regiocanons als lijst; REGIO[id] zoekt er een op (id = 'provincie/canon', bijvoorbeeld 'noord-holland/alkmaar')
const REGIOS = [], REGIO = {};
PROVINCIES.forEach(([pid,pnaam,lijst])=>lijst.forEach(([naam,slug])=>{ const r={id:pid+'/'+slug,provincie:pnaam,naam,pad:`/nl/${pid}/${slug}`,vensters:[],uitgewerkt:[]}; REGIOS.push(r); REGIO[r.id]=r }));
// Een venster heeft meestal het adres …/venster-<nr>; sommige canons gebruiken /nl/page/<nummer>/<naam>, dat staat dan in venster.url
const regioUrl = (r,nr) => { if(!nr) return CANON_SITE+r.pad; const v=(r.vensters||[]).find(v=>v.nr===nr); return CANON_SITE+(v&&v.url?v.url:r.pad+'/venster-'+nr) };
// Leeftijdsgroepen voor de stadsopdrachten (ouders kiezen alleen een leeftijd, nooit een naam) en voor de klas (groep of klas)
const LEEFTIJDEN = [
 {id:'a',naam:'6 tot 8 jaar',kort:'6–8 jaar',groep:'groep 3 en 4'},
 {id:'b',naam:'8 tot 10 jaar',kort:'8–10 jaar',groep:'groep 5 en 6'},
 {id:'c',naam:'10 tot 12 jaar',kort:'10–12 jaar',groep:'groep 7 en 8'},
 {id:'d',naam:'12 tot 15 jaar',kort:'12–15 jaar',groep:'klas 1 tot en met 3'},
 {id:'e',naam:'15 tot 18 jaar',kort:'15–18 jaar',groep:'klas 4 tot en met 6'}
];
// leeftijdsgroep bij een groep of klas (voor de leerling in de app)
const leeftijdVanKlas = k => { const g=String(k||'').match(/^groep (\d)/); if(g) return +g[1]<=4?'a':+g[1]<=6?'b':'c'; return /^klas [1-3]/.test(String(k||''))?'d':'c' };

// ===== Regiocanon uitgewerkt: Canon van Alkmaar (canonvannederland.nl/nl/noord-holland/alkmaar) =====
// Eigen teksten op basis van de feiten in de vensters (gecontroleerd 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
// Velden van een uitgewerkt venster:
//   nr, titel (titel van het venster op de canonsite), periode, j (jaartal voor de tijdlijn), g (gebeurtenis bij dat jaar), tv (tijdvak)
//   kern (wat het is, in één zin zonder de titel), hints (drie aanwijzingen voor "Wat ben ik?", moeilijk naar makkelijk)
//   les.jong (6 tot 10 jaar), les.oud (vanaf 10 jaar): uitleg in eigen woorden
//   vragen: 'vraag|goed|fout|fout|fout' (meerkeuze, ook op het werkblad), open: [vraag, antwoord, ...andere goede antwoorden]
//   plek: {naam, waar, let} de plek die je in het echt kunt bezoeken (let = waar je op moet letten: open, rustig zijn)
//   doe: [[leeftijden, opdracht]] opdrachten op de plek; leeftijden = letters uit LEEFTIJDEN (a 6–8 … e 15–18)
//   klas: {voor, na} voor de leerkracht: voorbereiden in de klas en verwerken na het bezoek
(function(){
const R = REGIO['noord-holland/alkmaar'];
// alle veertig vensters van de Canon van Alkmaar, in de volgorde van de canon (titel en periode zoals op de canonsite)
R.vensters = [[1,'900–1200','Van villa tot forum'],[2,'1100–1400','Kasteel Torenburg'],[3,'1200–1300','Alkmaar wordt stad'],[4,'1200–1600','Dichter bij God'],
 [5,'1350–1550','De commotie van het kaas- en broodvolk'],[6,'1400–1600','Het sieraad van onze stad: de Grote Kerk'],[7,'1500–1600','Kunst in de kerk'],[8,'1513–1517','De school van Murmellius'],
 [9,'1550–1600','Tweemaal omwald'],[10,'1550–1600','Dijken, molens en droogmakerijen'],[11,'1550–1600','Jan Arentsz. en Cornelis Cooltuyn'],[12,'1500–1600','Van Alkmaar de victorie!'],
 [14,'1550–1600','Bakermat van de industriewindmolen'],[13,'1650–1700','Alkmaar hofjesstad'],[15,'1600–1650','Alkmaar pakt nieuw land'],[16,'1600–1650','Schutterij bestormt stadhuis'],
 [17,'1650–1700','Alkmaars Gouden Eeuw'],[18,'1600–1650','Kennis met praktisch nut'],[20,'1650–1700','Waar de kaas ter markt komt'],[19,'1700–1800','De Alkmaarder Hout'],
 [21,'1750–1800','Physica en het Nut'],[22,'1780–1800','Revolutie in Alkmaar'],[23,'1813–1838','Alkmaar onder Fontein Verschuir'],[24,'1800–1850','Een kanaal door de stad'],
 [25,'1800–1850','De trein komt!'],[26,'1850–1900','Cornelis Bosman'],[27,'1850–1900','Het rijke roomse leven'],[28,'1850–1900','De dame van het borstbeeld'],
 [29,'1850–1900','Alkmaar is mij de liefste plek op aarde'],[30,'1900–1910','Alkmaar winkelstad'],[31,'1890–1910','Harde koppen zijn dat hier!'],[33,'1900–nu','Van Gasthuis tot MCA'],
 [34,'1940–1945','Vijf donkere jaren'],[32,'1950–nu','Say cheese, say Alkmaar'],[35,'1958–nu','Stadshart hing aan zijden draad'],[36,'1960–nu','Welkom in Alkmaar'],
 [37,'1960–1969','De roerige jaren zestig'],[38,'1972–nu','Groeikern Alkmaar'],[39,'1563–1992','Het Gulden Vlies'],[40,'1954–nu','We make history, AZ']].map(([nr,periode,titel])=>({nr,periode,titel}));
R.kort = 'Alkmaar';
R.intro = 'Alkmaar is een van de oudste steden van Noord-Holland. De stad groeide op een strook zand tussen veen en water, werd beroemd door het beleg van 1573 en door de kaasmarkt, en ligt midden in een land van molens en droogmakerijen.';
R.uitgewerkt = [
 {nr:1,titel:'Van villa tot forum',periode:'900–1200',j:1132,g:'Alkmaar wordt in een oude tekst een marktplaats genoemd',tv:4,
  kern:'hoe Alkmaar ontstond: van een paar boerderijen bij het water tot een marktplaats',
  hints:['In oude teksten heette ik Allecmere.','Rond het jaar 925 had de abdij van Egmond hier al boerderijen.','In 1132 werd ik al een marktplaats genoemd.'],
  les:{jong:'Lang geleden was Alkmaar nog geen stad. Er stonden een paar boerderijen op een strook zand, met veel water en moeras eromheen. Het water kwam vaak over het land. Daarom bouwden de mensen een dijk. Later kwamen er een kerk en een markt. Zo werd het dorp steeds groter.',
       oud:'Rond 925 had de abdij van Egmond al twee boerderijen in Allecmere, de oude naam van Alkmaar. De plek lag op een zandrug tussen veen en water, en dat was gevaarlijk: in de middeleeuwen liep het land vaak onder. Rond 1200 kwam er een dijk. De Langestraat en de Houttil liggen nog steeds hoger, omdat ze op die oude dijk liggen. In 1132 werd Alkmaar in een oude tekst een forum genoemd: een marktplaats. Waar de naam Alkmaar vandaan komt, weten we niet zeker. Het tweede deel, mere, betekent water.'},
  vragen:['Hoe heette Alkmaar in oude teksten?|Allecmere|Alcmaria Victrix|Allemaal Meer|Alkenburg',
          'Waarom liggen de Langestraat en de Houttil hoger dan de straten eromheen?|Ze liggen op een oude dijk|Er lag vroeger een berg|Ze zijn later opgehoogd voor de auto’s|Er ligt een kasteel onder',
          'Wat betekent het woord forum in een tekst uit 1132?|Marktplaats|Kasteel|Kerk|Haven',
          'Welke abdij had rond 925 al boerderijen in Alkmaar?|De abdij van Egmond|De abdij van Rome|De abdij van Utrecht|De abdij van Haarlem'],
  open:['Op welke oude dijk liggen de Langestraat en de Houttil? Typ het woord dat ontbreekt: een oude …','dijk','dijken','de dijk'],
  plek:{naam:'Langestraat en Houttil',waar:'In het centrum van Alkmaar, tussen de Grote Kerk en de Waag',let:'Een winkelstraat: blijf bij elkaar en let op fietsers.'},
  doe:[['ab','Loop over de Langestraat. Kijk naar de zijstraten. Gaan die omhoog of omlaag?'],['abc','Zoek de laagste en de hoogste plek die je kunt vinden. Waar zou het water vroeger het eerst komen?'],
       ['cde','Een dijk is lang en smal. Kijk op een plattegrond: welke lange straat in het centrum zou op de oude dijk liggen?'],['de','Waarom zou een handelsplaats juist hier, tussen zand en water, ontstaan? Noem twee redenen.'],['e','Op de canonsite staat dat de herkomst van de naam niet zeker is. Hoe zou een historicus kunnen uitzoeken wat een plaatsnaam betekent?']],
  klas:{voor:'Laat een oude en een nieuwe plattegrond van Alkmaar zien. Waar is water, waar is land?',na:'Teken samen een tijdlijn: boerderijen, dijk, markt, stad.'}},
 {nr:2,titel:'Kasteel Torenburg',periode:'1100–1400',j:1289,g:'De West-Friezen onderwerpen zich bij kasteel Torenburg aan graaf Floris V',tv:4,
  kern:'het kasteel van de graven van Holland bij Alkmaar, van waaruit ze tegen de West-Friezen vochten',
  hints:['Ik stond net buiten Alkmaar, aan de oostkant.','Graaf Willem II bouwde mij rond 1254 of maakte mij groter.','In 1289 kwamen de West-Friezen bij mij om zich over te geven aan Floris V.'],
  les:{jong:'Bij Alkmaar stonden vroeger drie kastelen van de graaf van Holland. De graaf wilde het land van de West-Friezen hebben. Vanuit zijn kastelen vocht hij tegen hen. De kastelen zijn er nu niet meer. Van twee kastelen kun je nog zien waar de muren stonden.',
       oud:'De graven van Holland voerden lange tijd oorlog tegen de West-Friezen, die ten noorden van Alkmaar woonden. Rond 1254 bouwde graaf Willem II kasteel Torenburg, of hij maakte een ouder kasteel groter. In 1289 onderwierpen de West-Friezen zich daar aan graaf Floris V. In de veertiende eeuw werd Torenburg afgebroken. Waar het stond, loopt nu het Noordhollandsch Kanaal. Er stonden nog twee kastelen: de Middelburg en de Nieuwburg. Die werden in 1525 verwoest. Hun fundamenten zijn in de Oudorperpolder met metselwerk zichtbaar gemaakt.'},
  vragen:['Tegen wie vochten de graven van Holland vanuit kasteel Torenburg?|De West-Friezen|De Romeinen|De Spanjaarden|De Vikingen',
          'Wat loopt er nu over de plek waar Torenburg stond?|Het Noordhollandsch Kanaal|De snelweg A9|De spoorlijn naar Amsterdam|De Langestraat',
          'Van welke twee kastelen kun je in de Oudorperpolder nog de fundamenten zien?|De Middelburg en de Nieuwburg|Het Muiderslot en Slot Loevestein|Torenburg en de Waag|De Burcht van Leiden en het Binnenhof',
          'Welke graaf ontving in 1289 bij Torenburg de overgave van de West-Friezen?|Floris V|Karel de Grote|Willem van Oranje|Napoleon'],
  open:['Hoe heet het kasteel bij Alkmaar waar de West-Friezen zich in 1289 overgaven?','Torenburg','kasteel Torenburg','de Torenburg'],
  plek:{naam:'De resten van de Middelburg en de Nieuwburg',waar:'Oudorperpolder, te zien vanaf de Munnikenweg (Alkmaar-Oudorp)',let:'Het is een wandel- of fietstocht door de polder. Neem een kaart mee.'},
  doe:[['abc','Zoek de plek waar de muren van een kasteel stonden. Loop eromheen. Is het kasteel groot of klein?'],['ab','Teken hoe het kasteel er volgens jou uitzag, met torens en een gracht.'],
       ['cd','Waarom bouwde de graaf zijn kastelen juist hier, aan de rand van het land van de West-Friezen?'],['de','Kijk over de polder. Wat zie je nu, en wat zou je in 1300 hebben gezien?'],['e','Een kasteel is een machtssymbool. Leg uit hoe een graaf met kastelen een gebied in handen kon houden.']],
  klas:{voor:'Bespreek wat een graaf was en wie de West-Friezen waren. Laat zien waar West-Friesland ligt.',na:'Maak een strip van vier plaatjes: bouw, strijd, overgave, sloop.'}},
 {nr:3,titel:'Alkmaar wordt stad',periode:'1200–1300',j:1254,g:'Alkmaar krijgt stadsrechten van graaf Willem II',tv:4,
  kern:'het moment in 1254 dat Alkmaar stadsrechten kreeg van graaf Willem II',
  hints:['Het gebeurde in juni 1254.','Een graaf zette er zijn zegel onder, in Leiden.','Sindsdien mag Alkmaar zich een stad noemen.'],
  les:{jong:'In 1254 kreeg Alkmaar stadsrechten van de graaf. Dat waren regels en voordelen voor de stad. De mensen mochten bijvoorbeeld zonder tol te betalen handelen. Alkmaar kreeg ook een eigen wapen: een zilveren burcht op een rode achtergrond. Dat wapen zie je nog steeds in de stad.',
       oud:'In mei 1254 versloeg graaf Willem II de West-Friezen. Kort daarna, op 11 juni 1254, gaf hij Alkmaar stadsrechten. Dat waren afspraken over bestuur, rechtspraak en handel. Een belangrijk voordeel: inwoners hoefden in Holland en Zeeland geen tol te betalen. Het originele stuk is verloren gegaan. Er bestaat wel een officiële kopie uit 1325, die in het Regionaal Archief Alkmaar ligt. Het stadswapen, een zilveren burcht op rood, gebruikt Alkmaar nog altijd.'},
  vragen:['In welk jaar kreeg Alkmaar stadsrechten?|1254|1573|1132|1824',
          'Wie gaf Alkmaar stadsrechten?|Graaf Willem II|Koning Willem I|Karel de Grote|Willem van Oranje',
          'Welk voordeel kregen de inwoners door de stadsrechten?|Ze hoefden in Holland en Zeeland geen tol te betalen|Ze hoefden nooit meer belasting te betalen|Ze kregen allemaal een eigen huis|Ze mochten de graaf kiezen',
          'Wat staat er op het wapen van Alkmaar?|Een zilveren burcht op rood|Een gouden leeuw op blauw|Een kaas op geel|Drie kruisjes op zwart'],
  open:['In welk jaar kreeg Alkmaar stadsrechten?','1254'],
  plek:{naam:'Het stadswapen in de stad',waar:'Overal in het centrum: op gebouwen, bruggen, paaltjes en bij het stadhuis aan de Langestraat',let:'Een speurtocht door de binnenstad.'},
  doe:[['abcde','Zoek het wapen van Alkmaar: een burcht op een rode achtergrond. Hoeveel keer vind je het?'],['ab','Teken het wapen na. Welke kleuren gebruik je?'],
       ['bc','Kijk bij het stadhuis aan de Langestraat. Wie bestuurt de stad nu, en wie deed dat in 1254?'],['cd','Bedenk drie regels die jij in een stadsrecht zou zetten. Waarom juist die?'],['de','Waarom was vrijstelling van tol zo belangrijk voor een stad van handelaren?'],['e','Het originele stuk is weg. Hoe weten we dan wat erin stond? Leg uit wat een officiële kopie is.']],
  klas:{voor:'Bespreek: wat is het verschil tussen een dorp en een stad in de middeleeuwen?',na:'Ontwerp in groepjes een eigen stadswapen voor de klas en schrijf er drie stadsrechten bij.'}},
 {nr:6,titel:'Het sieraad van onze stad: de Grote Kerk',periode:'1400–1600',j:1520,g:'De Grote Kerk van Alkmaar is af',tv:5,
  kern:'de Grote of Sint-Laurenskerk, rond 1520 af na ongeveer vijftig jaar bouwen',
  hints:['Na een ingestorte toren in 1468 werd ik helemaal opnieuw gebouwd.','Ik ben vernoemd naar Laurentius, die op een rooster werd gemarteld.','Binnen staan twee beroemde orgels, één met enorme beschilderde luiken.'],
  les:{jong:'De Grote Kerk is het grootste gebouw in de oude stad. Het bouwen duurde ongeveer vijftig jaar. De kerk is genoemd naar Laurentius, een heilige. In de kerk staan twee orgels. Het grote orgel heeft deuren die zijn beschilderd. Vroeger was het een katholieke kerk, later een protestantse. Nu zijn er ook concerten en feesten.',
       oud:'In 1468 stortte de nieuwe toren van de oude kerk in. Daarna besloot de stad een veel grotere kerk te bouwen. Het werk duurde ongeveer vijftig jaar; rond 1520 was de kerk af. Bouwmeesters uit Mechelen hadden het ontwerp gemaakt. De kerk is gewijd aan Laurentius. Na de Beeldenstorm en de Opstand werd ze in 1572 protestants, en de beelden verdwenen. In de kerk staan twee bijzondere orgels: een klein orgel uit het begin van de zestiende eeuw, een van de oudste orgels in Nederland dat nog speelt, en een groot orgel met reusachtige beschilderde luiken. Tegenwoordig is de kerk vooral een plek voor concerten en evenementen.'},
  vragen:['Naar welke heilige is de Grote Kerk van Alkmaar genoemd?|Laurentius|Nicolaas|Willibrord|Bonifatius',
          'Hoelang duurde het ongeveer om de Grote Kerk te bouwen?|Vijftig jaar|Vijf jaar|Een jaar|Vijfhonderd jaar',
          'Waarom werd er een nieuwe kerk gebouwd?|De nieuwe toren van de oude kerk was in 1468 ingestort|De oude kerk was verbrand door de Spanjaarden|De oude kerk was te klein voor de kaasmarkt|De graaf wilde er een kasteel van maken',
          'Wat gebeurde er in 1572 met de kerk?|Ze werd protestants en de beelden verdwenen|Ze werd afgebroken|Ze werd een kaaspakhuis|Ze kreeg een nieuwe toren'],
  open:['Naar welke heilige is de Grote Kerk genoemd?','Laurentius','Sint-Laurentius','Sint Laurens','Laurens'],
  plek:{naam:'De Grote of Sint-Laurenskerk',waar:'Kerkplein, aan het einde van de Langestraat',let:'De kerk is niet elke dag open. Kijk vooraf op de website van de kerk wanneer je naar binnen kunt.'},
  doe:[['abc','Loop een keer helemaal om de kerk heen. Tel je stappen. Hoeveel stappen zijn het?'],['abcde','Zoek aan de buitenkant Laurentius met het rooster. Waar zit hij?'],
       ['ab','Binnen: zoek het orgel met de grote beschilderde deuren. Wat zie je op de schilderingen?'],['bcd','Kijk naar de ramen en de pilaren. Waaraan zie je dat dit een gotische kerk is?'],
       ['de','In 1572 verdwenen de beelden uit de kerk. Zoek een plek waar vroeger iets gestaan moet hebben.'],['e','Een kerk vertelt over geloof, maar ook over rijkdom en macht in de stad. Leg dat uit met wat je hier ziet.']],
  klas:{voor:'Bespreek wat de Beeldenstorm was. Laat een plaatje zien van een gotische kerk: spitsbogen, steunberen, grote ramen.',na:'Laat de kinderen een raam ontwerpen in gotische stijl.'}},
 {nr:9,titel:'Tweemaal omwald',periode:'1550–1600',j:1551,g:'De nieuwe stadsmuur van Alkmaar is klaar',tv:5,
  kern:'hoe Alkmaar twee keer muren en wallen kreeg: de vesting van keizer Karel V en de bolwerken uit de tijd van het beleg',
  hints:['In 1492 moest de stad haar muren afbreken als straf.','Na een overval in 1517 liet keizer Karel V nieuwe muren bouwen.','Je ziet mijn vorm nog in de singels rond de oude stad.'],
  les:{jong:'Vroeger had Alkmaar een muur om de stad, met poorten en torens. Zo bleven vijanden buiten. Om de muur lag water: de gracht. De muren zijn bijna allemaal weg. Maar het water ligt er nog. Dat noemen we nu de singel.',
       oud:'Na een opstand in 1492 moest Alkmaar als straf zijn middeleeuwse muren afbreken. Daardoor kon een leger van Grote Pier in 1517 de stad makkelijk overvallen en een deel in brand steken. Keizer Karel V liet daarna een nieuwe vesting bouwen, met zes poorten en elf torens. In 1551 was die klaar. Tijdens de Opstand werden er aarden wallen met bolwerken bij gemaakt. Die hielpen in 1573 tijdens het beleg. De muren zijn later afgebroken, maar de singels rond de binnenstad hebben nog de vorm van de vesting.'},
  vragen:['Waarom moest Alkmaar in 1492 zijn muren afbreken?|Als straf na een opstand|Omdat de stad te klein werd|Omdat de muren waren ingestort door de zee|Omdat de graaf er een kasteel van wilde maken',
          'Wie liet na de overval van 1517 een nieuwe vesting bouwen?|Keizer Karel V|Koning Lodewijk Napoleon|Graaf Floris V|Willem van Oranje',
          'Hoeveel poorten had de vesting van Karel V?|Zes|Twee|Twaalf|Twintig',
          'Wat zie je nog van de oude vesting?|De vorm van de singels rond de binnenstad|De hele stadsmuur|Alle zes de poorten|Het kasteel van Karel V'],
  open:['Hoe heet het water rond de binnenstad dat nog de vorm van de oude vesting heeft?','singel','de singel','singels','de singels'],
  plek:{naam:'De singels en bolwerken',waar:'Rondom de binnenstad, bijvoorbeeld bij het Canadaplein en langs de Kennemersingel',let:'Een wandeling langs het water: blijf van de kant af met jonge kinderen.'},
  doe:[['ab','Loop een stukje langs de singel. Zoek een punt die in het water steekt: een bolwerk.'],['abc','Bekijk een plattegrond van de binnenstad. Welke vorm heeft de singel? Teken hem na.'],
       ['cd','Waarom maakten bouwers punten (bolwerken) en geen rechte muur? Denk aan kanonnen.'],['de','Zoek een straatnaam die aan de oude vesting doet denken, zoals een naam met bolwerk, poort of wal.'],['e','Vergelijk de vesting van 1551 met de wallen uit 1573. Wat veranderde er door de komst van kanonnen?']],
  klas:{voor:'Bekijk samen een luchtfoto van Alkmaar. Laat de kinderen de stervorm van de singels zoeken.',na:'Bouw in groepjes een vesting van karton of klei met bolwerken.'}},
 {nr:10,titel:'Dijken, molens en droogmakerijen',periode:'1550–1600',j:1612,g:'De Beemster is drooggemalen',tv:6,
  kern:'hoe de meren rond Alkmaar met windmolens werden drooggemalen tot polders',
  hints:['Rond 1408 stond bij Alkmaar al de oudste bekende watermolen van Holland.','In 1533 werd hier het Achtermeer drooggemaakt.','Daarna volgden de Beemster en de Schermer.'],
  les:{jong:'Rond Alkmaar lag vroeger veel water: grote meren. Mensen wilden daar land van maken. Ze bouwden een dijk om het meer. Daarna pompten windmolens het water eruit. Zo ontstond een polder, met land om op te boeren.',
       oud:'Al rond 1408 stond bij Alkmaar de oudste bekende windmolen van Holland die water wegmaalde. In 1533 werd het Achtermeer drooggemaakt: de eerste droogmakerij waarvan we het zeker weten. Daarna volgden steeds grotere meren, zoals de Beemster in 1612 en later de Schermer. Je bouwde eerst een dijk om het meer. Daarna maalden molens het water over de dijk naar een vaart. Zo kreeg Noord-Holland veel nieuw land voor boeren. Daar kwam veel melk en kaas vandaan.'},
  vragen:['Wat is een droogmakerij?|Een meer dat is drooggemaakt en nu land is|Een fabriek waar kleren drogen|Een molen die graan maalt|Een dijk langs de zee',
          'Wat deden de windmolens bij een droogmakerij?|Ze maalden het water uit het meer|Ze maakten meel van graan|Ze zaagden hout|Ze maakten wind voor de schepen',
          'Welk meer werd in 1612 drooggemalen?|De Beemster|Het IJsselmeer|De Waddenzee|Het Haarlemmermeer',
          'Wat bouwde je eerst als je een meer wilde droogmaken?|Een dijk om het meer|Een kerk in het midden|Een brug over het meer|Een stad op het water'],
  open:['Hoe heet land dat vroeger een meer was en nu droog is gemaakt? Typ het woord.','polder','een polder','droogmakerij','een droogmakerij'],
  plek:{naam:'Een poldermolen in de Schermer',waar:'Bijvoorbeeld de Museummolen in Schermerhorn, ongeveer tien kilometer van Alkmaar',let:'Kijk vooraf op de website van de molen wanneer hij open is.'},
  doe:[['ab','Kijk naar de wieken. Draaien ze? Waar komt de wind vandaan?'],['abc','Ga op de dijk staan. Kijk naar de polder en naar het water ernaast. Wat ligt hoger?'],
       ['bcd','Vraag of kijk hoe de molen het water omhoog brengt. Teken het in drie stappen.'],['cde','Waarom was een droogmakerij een goede investering voor rijke kooplieden? Wat leverde het land op?'],['e','Wat zijn de risico’s van wonen onder zeeniveau, toen en nu? Noem er twee.']],
  klas:{voor:'Proef in de klas: een bak met water, een dijk van klei en een bekertje als molen.',na:'Teken een polder van bovenaf: dijk, molen, vaart, sloten en boerderijen.'}},
 {nr:12,titel:'Van Alkmaar de victorie!',periode:'1500–1600',j:1573,g:'Het Spaanse leger stopt het beleg van Alkmaar',tv:5,
  kern:'het beleg van Alkmaar in 1573: de stad hield stand tegen het Spaanse leger',
  hints:['Het begon op 21 augustus 1573.','Op 18 september werd de stad bestormd, maar de verdedigers hielden stand.','Op 8 oktober trok het leger weg. Dat wordt nog elk jaar gevierd.'],
  les:{jong:'In 1573 lag er een groot Spaans leger rond Alkmaar. De Spanjaarden wilden de stad veroveren. De mensen in de stad vochten terug, ook vrouwen en kinderen. Op 8 oktober trokken de Spanjaarden weg. Alkmaar had gewonnen! Daarom is er elk jaar op 8 oktober feest in Alkmaar.',
       oud:'In 1572 koos Alkmaar de kant van de Opstand tegen de Spaanse koning. In juli 1573 viel Haarlem na zeven maanden beleg. Daarna was Alkmaar aan de beurt: op 21 augustus 1573 sloot het Spaanse leger de stad in. Op 18 september volgde een grote aanval op de noordkant van de stad. De verdedigers, ook vrouwen en kinderen, sloegen die af. Er werd ook gedreigd de dijken door te steken, zodat het land rond de stad onder water zou lopen. Op 8 oktober 1573 trok het Spaanse leger weg. Het was een van de eerste overwinningen van de Opstand. Op 8 oktober is er in Alkmaar nog altijd feest, met vlaggen, klokken en vuurwerk.'},
  vragen:['Welke dag vieren ze in Alkmaar het einde van het beleg?|8 oktober|5 mei|27 april|11 juni',
          'Tegen welk leger verdedigde Alkmaar zich in 1573?|Het Spaanse leger|Het Franse leger|Het Duitse leger|Het Engelse leger',
          'Welke stad was in juli 1573 na een lang beleg gevallen?|Haarlem|Leiden|Amsterdam|Den Helder',
          'Wie hielpen er mee met de verdediging van de stad?|Ook vrouwen en kinderen|Alleen soldaten uit Engeland|Alleen de graaf en zijn ridders|Niemand, de poorten bleven dicht'],
  open:['In welk jaar was het beleg van Alkmaar?','1573'],
  plek:{naam:'Stedelijk Museum Alkmaar en de noordkant van de stad',waar:'Stedelijk Museum aan het Canadaplein; de aanval van 18 september was op de noordkant van de binnenstad',let:'Kijk vooraf op de website van het museum naar de openingstijden en de lessen voor scholen.'},
  doe:[['ab','Zoek in het museum een schilderij of voorwerp over het beleg. Wat zie je?'],['abc','Welke wapens hadden de verdedigers? Teken er één.'],
       ['bcd','Loop naar de noordkant van de binnenstad. Waarom zou het leger juist hier hebben aangevallen?'],['cde','Waarom was het voor de Opstand zo belangrijk dat Alkmaar het volhield, juist na de val van Haarlem?'],
       ['de','Verhalen over Trijn Rembrands en andere helden zijn pas veel later opgeschreven. Kun je die verhalen vertrouwen? Leg uit.']],
  klas:{voor:'Bespreek de Opstand: wie was Willem van Oranje, wie was de Spaanse koning?',na:'Schrijf een brief alsof je in 1573 in de belegerde stad woont.'}},
 {nr:13,titel:'Alkmaar hofjesstad',periode:'1650–1700',j:1650,g:'Rijke Alkmaarders stichten steeds meer hofjes',tv:6,
  kern:'de hofjes: huisjes rond een binnentuin, door rijke mensen gesticht voor arme ouderen',
  hints:['Ik ben een groepje huisjes rond een tuin.','Rijke mensen stichtten mij voor arme ouderen, vaak vrouwen.','Het oudste van ons in Alkmaar is het Huis van Zessen uit 1510.'],
  les:{jong:'Een hofje is een groepje kleine huizen rond een tuin. Rijke mensen lieten hofjes bouwen voor oude mensen die weinig geld hadden. Daar konden ze gratis wonen. In Alkmaar zijn nog veel hofjes. Er wonen nog steeds mensen. Daarom moet je er stil zijn.',
       oud:'Rijke Alkmaarders stichtten vroeger hofjes: huisjes rond een binnentuin, voor arme ouderen, vaak voor familie of voor mensen met hetzelfde geloof. Het oudste hofje is het Huis van Zessen uit 1510 in de Schoutenstraat. In de zeventiende eeuw kwamen er veel bij. Een groep regenten bestuurde zo’n hofje en hield de regels in de gaten. Bekende hofjes zijn het Hof van Sonoy, het Wildemanshofje en het Hofje van Splinter. Er wonen nog steeds mensen.'},
  vragen:['Wat is een hofje?|Huisjes rond een binnentuin voor arme ouderen|Een kleine boerderij in de polder|Een tuin bij een kasteel|Een markt voor kaas',
          'Wie lieten de hofjes bouwen?|Rijke inwoners van de stad|De Spaanse koning|De kaasdragers|Kinderen van de stad',
          'Wat is het oudste hofje van Alkmaar?|Het Huis van Zessen|De Waag|Het Hof van Sonoy|De Grote Kerk',
          'Waarom moet je stil zijn in een hofje?|Er wonen nog steeds mensen|Het is een kerk|Er slapen vleermuizen|Er wordt kaas gemaakt'],
  open:['Hoe heet een groepje huisjes rond een binnentuin, gesticht voor arme ouderen?','hofje','een hofje','hofjes'],
  plek:{naam:'De hofjes van Alkmaar',waar:'Bijvoorbeeld het Hof van Sonoy (ingang aan de Nieuwesloot) en het Wildemanshofje',let:'Er wonen mensen: ga met een klein groepje naar binnen, wees stil en volg de regels bij de ingang.'},
  doe:[['ab','Tel de huisjes rond de tuin. Hoeveel zijn het?'],['abc','Zoek de poort of de ingang. Staat er een jaartal of een naam bij? Schrijf het op.'],
       ['bc','Teken de plattegrond van het hofje: de huisjes, de tuin en de poort.'],['cde','Waarom zou een rijk persoon een hofje stichten? Bedenk twee redenen.'],['de','Wie zorgt er nu voor arme ouderen? Vergelijk dat met de tijd van de hofjes.']],
  klas:{voor:'Bespreek: hoe zorg je voor elkaar zonder pensioen of zorgverzekering?',na:'Ontwerp een eigen hofje: wie mag er wonen en welke regels gelden er?'}},
 {nr:20,titel:'Waar de kaas ter markt komt',periode:'1650–1700',j:1582,g:'De bouw van de Waag in Alkmaar begint',tv:5,
  kern:'de Waag en de kaasmarkt, die Alkmaar groot maakten in de handel in kaas',
  hints:['In 1582 begon de bouw van mij, in een oud gasthuis.','Ik kreeg mijn inkomsten als beloning voor het beleg van 1573.','Op het plein voor mij wordt kaas gewogen.'],
  les:{jong:'In de polders rond Alkmaar liepen veel koeien. Van hun melk maakten boeren kaas. Die kaas brachten ze naar de markt in Alkmaar. In de Waag werd de kaas gewogen. Kaasdragers droegen de kazen op een berrie. Dat kun je nog steeds zien op de kaasmarkt.',
       oud:'Door de droogmakerijen kwam er rond Alkmaar veel land voor koeien. Alkmaar werd de belangrijkste markt voor kaas in Noord-Holland. In 1581 kreeg de stad als beloning voor het beleg de inkomsten van de Waag. Een jaar later begon de bouw van de Waag die er nog staat. Kaas werd daar gewogen, en de stad verdiende aan elke weging. In 1679 werd in twee dagen een half miljoen kilo kaas gewogen. Kaas uit Alkmaar ging tot ver in het buitenland, vooral naar Frankrijk. In de Waag zit nu het Hollands Kaasmuseum.'},
  vragen:['Wat gebeurde er in de Waag?|De kaas werd gewogen|De kaas werd gemaakt|De koeien werden gemolken|Er werd brood gebakken',
          'Waarom kreeg Alkmaar de inkomsten van de Waag?|Als beloning voor het beleg van 1573|Omdat de stad de meeste koeien had|Omdat de graaf dat in 1254 beloofde|Omdat Napoleon het wilde',
          'Waarom was er rond Alkmaar zoveel melk?|Door de droogmakerijen kwam er veel weiland voor koeien|Omdat er veel bergen waren|Omdat de melk uit Frankrijk kwam|Omdat er een melkfabriek in de kerk zat',
          'Wat zit er nu in de Waag van Alkmaar?|Het Hollands Kaasmuseum|Het stadhuis|Een zwembad|Het station'],
  open:['Hoe heet het gebouw waar de kaas gewogen werd?','Waag','de Waag','waaggebouw','het waaggebouw'],
  plek:{naam:'De Waag en het Waagplein',waar:'Waagplein in het centrum; in de Waag zit het Hollands Kaasmuseum',let:'Kaasmarkt is er in het voorjaar en de zomer op vrijdagochtend. Kijk vooraf naar de data.'},
  doe:[['ab','Zoek de klok en het torentje van de Waag. Wat gebeurt er als de klok slaat?'],['abc','Kijk naar de kaasdragers en hun hoeden. Welke kleuren zie je?'],
       ['bcd','Hoeveel kazen liggen er op één berrie? Schat hoeveel kilo dat samen is.'],['cde','Waarom verdiende de stad geld aan het wegen van kaas? Leg uit hoe dat werkte.'],['e','Zoek in het museum hoe kaas werd vervoerd. Welke rol speelde het water rond Alkmaar daarbij?']],
  klas:{voor:'Proef verschillende soorten kaas en bespreek: van melk tot kaas.',na:'Speel de kaasmarkt na: wegen, prijs bepalen, handjeklap.'}},
 {nr:24,titel:'Een kanaal door de stad',periode:'1800–1850',j:1824,g:'Het Noordhollandsch Kanaal bij Alkmaar is klaar',tv:8,
  kern:'het Noordhollandsch Kanaal van Amsterdam naar Den Helder, dwars door Alkmaar',
  hints:['Met mijn graven begon men in 1821 in Alkmaar.','Ik liep van Amsterdam naar Den Helder.','Ik was toen een van de grootste kanalen ter wereld.'],
  les:{jong:'Grote schepen konden vroeger moeilijk van Amsterdam naar zee varen. Daarom groeven mensen een kanaal: een gegraven rivier. Het kanaal ging van Amsterdam naar Den Helder, dwars door Alkmaar. Er waren nog geen grote machines. Veel werk werd met de hand gedaan.',
       oud:'Grote zeeschepen konden Amsterdam via de Zuiderzee steeds moeilijker bereiken. Daarom werd het Noordhollandsch Kanaal gegraven, van Amsterdam naar Den Helder. In 1821 begon het werk bij Alkmaar en in december 1824 passeerden daar twee grote zeeschepen elkaar. Het kanaal was voor die tijd enorm breed en diep. Het sneed wel een stuk van de stad af, en er verdwenen een poort en een brug. Voor de handel in Alkmaar viel het tegen: veel schepen voeren gewoon door. Na 1876 nam het Noordzeekanaal de rol van het kanaal over. Nu varen er vooral plezierboten en vrachtschepen met zand.'},
  vragen:['Waar liep het Noordhollandsch Kanaal naartoe?|Van Amsterdam naar Den Helder|Van Alkmaar naar Haarlem|Van Den Helder naar Texel|Van Amsterdam naar Rotterdam',
          'Waarom werd het kanaal gegraven?|Zeeschepen konden Amsterdam moeilijk bereiken|Om de polders droog te maken|Om kaas te koelen|Om de Spanjaarden tegen te houden',
          'Welk kanaal nam na 1876 de rol van het Noordhollandsch Kanaal over?|Het Noordzeekanaal|Het Amsterdam-Rijnkanaal|Het Kanaal van Suez|Het Twentekanaal',
          'Wat was een nadeel van het kanaal voor Alkmaar?|Het sneed een stuk van de stad af|Alle huizen kwamen onder water|De kaasmarkt moest sluiten|De Grote Kerk werd afgebroken'],
  open:['Hoe heet het kanaal dat van Amsterdam naar Den Helder door Alkmaar loopt?','Noordhollandsch Kanaal','Noord-Hollands Kanaal','Noordhollands Kanaal','het Noordhollandsch Kanaal'],
  plek:{naam:'Het Noordhollandsch Kanaal',waar:'Aan de oostkant van de binnenstad, bijvoorbeeld bij de Friesebrug',let:'Blijf van de kant af. Er varen grote schepen.'},
  doe:[['abc','Hoe breed is het kanaal? Tel je stappen op een brug om het te schatten.'],['ab','Welke boten zie je? Teken er één.'],
       ['bcd','Kijk of er een brug open moet voor een schip. Wat gebeurt er dan met het verkeer?'],['cde','Waarom was dit kanaal geen succes voor de handel in Alkmaar zelf?'],['e','Het kanaal kwam er in de tijd van koning Willem I. Waarom vond hij kanalen zo belangrijk voor het land?']],
  klas:{voor:'Bekijk de kaart van Noord-Holland: waar ligt Amsterdam, waar Den Helder, waar de Zuiderzee?',na:'Bereken: hoelang doe je over de route met een schip van 5 km per uur?'}},
 {nr:25,titel:'De trein komt!',periode:'1800–1850',j:1865,g:'De eerste trein rijdt van Den Helder naar Alkmaar',tv:8,
  kern:'de komst van de trein naar Alkmaar in 1865',
  hints:['Mijn eerste rit naar Alkmaar was in december 1865.','Ik reed eerst tussen Den Helder en Alkmaar.','Het station werd een stuk buiten het centrum gebouwd en staat er nog.'],
  les:{jong:'In 1865 kwam de eerste trein naar Alkmaar. Het was een stoomtrein, met een grote schoorsteen en veel rook. Eerst reed hij van Den Helder naar Alkmaar. Later kon je ook met de trein naar Haarlem en Amsterdam. Het station staat er nog steeds.',
       oud:'In 1865 reed de eerste trein van Den Helder naar Alkmaar. De spoorlijn was aangelegd door de staat. Het station kwam ongeveer vijfhonderd meter buiten het oude centrum te staan, en dat gebouw staat er nog. In 1867 werd de lijn naar Haarlem geopend, via Castricum en Uitgeest, en in 1898 kwam er een lijn naar Hoorn. Over het kanaal kwam een brug die open kon. Eerst reden er stoomtreinen. Vanaf 1931 reden er elektrische treinen tussen Amsterdam en Alkmaar.'},
  vragen:['In welk jaar reed de eerste trein naar Alkmaar?|1865|1573|1954|1824',
          'Van waar reed de eerste trein naar Alkmaar?|Den Helder|Groningen|Maastricht|Utrecht',
          'Waarop reden de eerste treinen?|Op stoom|Op elektriciteit|Op benzine|Op paarden',
          'Waar kwam het station van Alkmaar te staan?|Een stuk buiten het oude centrum|Midden op het Waagplein|In de Grote Kerk|Op een eiland in het kanaal'],
  open:['In welk jaar reed de eerste trein naar Alkmaar?','1865'],
  plek:{naam:'Station Alkmaar',waar:'Stationsplein, ten westen van de binnenstad',let:'Een druk station: blijf bij elkaar en achter de lijnen op het perron.'},
  doe:[['ab','Kijk naar het oude stationsgebouw. Wat is er oud en wat is er nieuw?'],['abc','Zoek op het bord naar welke plaatsen je vanaf hier kunt reizen. Noem er drie.'],
       ['bcd','Loop van het station naar de Waag. Hoelang duurt het? Waarom bouwde men het station zo ver van het centrum?'],['cde','Wat veranderde de trein voor kaashandelaren, boeren en dagjesmensen?'],['e','Vergelijk de reistijd naar Amsterdam met de trekschuit vroeger en de trein nu.']],
  klas:{voor:'Bespreek de stoommachine: hoe werkt het en wat veranderde er in de negentiende eeuw?',na:'Maak een reisplan voor een uitstapje met de trein vanuit Alkmaar.'}},
 {nr:34,titel:'Vijf donkere jaren',periode:'1940–1945',j:1942,g:'Alle Joodse inwoners moeten Alkmaar verlaten',tv:9,
  kern:'Alkmaar in de Tweede Wereldoorlog: bezetting, vervolging, verzet en bevrijding',
  hints:['Het begon in mei 1940 met een bombardement op het vliegveld bij Bergen.','In maart 1942 moesten alle Joodse inwoners de stad verlaten.','In mei 1945 kwamen Britse en Canadese soldaten de stad bevrijden.'],
  les:{jong:'Van 1940 tot 1945 was het oorlog. Duitse soldaten waren de baas in Nederland, ook in Alkmaar. Er was weinig eten. Joodse mensen werden weggehaald. Sommige mensen hielpen anderen om zich te verstoppen. In mei 1945 werd Alkmaar bevrijd. Elk jaar herdenken we de oorlog op 4 mei en vieren we de vrijheid op 5 mei.',
       oud:'Op 10 mei 1940 bombardeerden Duitse vliegtuigen het vliegveld bij Bergen. Vier dagen later gaf Nederland zich over. In 1941 werden vijftig Alkmaarders met linkse ideeën opgesloten in kamp Schoorl; de helft kwam nooit terug. Op 5 maart 1942 moesten alle Joodse inwoners de stad verlaten. Meer dan tweehonderd van hen werden weggevoerd en ruim honderdveertig werden vermoord in Auschwitz of Sobibor. In Alkmaar was ook verzet: mensen hielpen onderduikers aan een adres en aan bonnen voor eten. Begin mei 1945 werden bij Bergen voedselpakketten uit vliegtuigen gegooid. Op 8 mei kwamen Britse en Canadese soldaten de stad binnen.'},
  vragen:['Wat gebeurde er op 10 mei 1940 bij Bergen?|Duitse vliegtuigen bombardeerden het vliegveld|De kaasmarkt begon|Er kwam een nieuwe trein|De Spanjaarden vielen aan',
          'Wat moesten de Joodse inwoners van Alkmaar in maart 1942?|De stad verlaten|Een nieuwe kerk bouwen|In het leger gaan|Kaas inleveren',
          'Wat deden verzetsmensen in Alkmaar?|Ze hielpen onderduikers aan een adres en eten|Ze verkochten kaas aan Duitse soldaten|Ze bouwden een nieuwe Waag|Ze trokken naar Spanje',
          'Wie bevrijdden Alkmaar in mei 1945?|Britse en Canadese soldaten|Spaanse soldaten|Franse soldaten|Romeinse soldaten'],
  open:['Op welke datum herdenken we in Nederland de oorlog? Typ de datum, bijvoorbeeld 1 januari.','4 mei','vier mei'],
  plek:{naam:'Een oorlogsmonument in Alkmaar',waar:'Zoek een monument in de buurt via de lijst van oorlogsmonumenten op 4en5mei.nl',let:'Een monument is een plek om te herdenken: wees rustig en respectvol.'},
  doe:[['ab','Wat zie je bij het monument: een beeld, een steen, namen? Vertel wat je ziet.'],['abc','Staan er namen of een jaartal op? Schrijf er één op.'],
       ['cd','Voor wie is dit monument gemaakt? Zoek het op en vertel het aan een ander.'],['de','Waarom vinden we het belangrijk om ieder jaar op 4 mei te herdenken?'],['e','Wat kun je over een gebeurtenis leren uit een monument, en wat juist niet? Vergelijk met een archiefstuk.']],
  klas:{voor:'Bereid het bezoek rustig voor. Bespreek met jonge kinderen vooral de bevrijding en wat vrijheid betekent.',na:'Schrijf een kort gedicht of een gedachte voor 4 mei.'}},
 {nr:32,titel:'Say cheese, say Alkmaar',periode:'1950–nu',j:1965,g:'Een recordaantal toeristen bezoekt de kaasmarkt',tv:10,
  kern:'hoe de kaasmarkt na de Tweede Wereldoorlog een toeristische trekpleister werd',
  hints:['Na de oorlog was ik eigenlijk niet meer nodig voor de handel.','In 1946 begon ik weer, vooral voor bezoekers.','In 1965 kwamen er bijna 238.000 mensen naar mij kijken.'],
  les:{jong:'Vroeger werd op de kaasmarkt echt kaas verkocht. Nu gaat dat anders. Toch is er nog kaasmarkt. Mensen uit de hele wereld komen kijken naar de kaasdragers en de kazen. Zo leren ze over de geschiedenis van Alkmaar.',
       oud:'Al in de negentiende eeuw kwamen er bezoekers naar de kaasmarkt kijken. In 1896 werd een vereniging opgericht om meer toeristen naar Alkmaar te halen. Na de Tweede Wereldoorlog was de markt niet meer nodig voor de handel: kaas werd anders verkocht. Toch begon de kaasmarkt in 1946 weer, nu als voorstelling voor bezoekers. In 1965 kwamen er bijna 238.000 mensen kijken. Nu zijn het er ieder jaar ongeveer honderdduizend. De markt is een stukje levende geschiedenis geworden.'},
  vragen:['Waarom is er nu nog kaasmarkt in Alkmaar?|Om bezoekers te laten zien hoe het vroeger ging|Omdat alle kaas van Nederland daar verkocht moet worden|Omdat er geen winkels zijn|Omdat de koning dat wil',
          'In welk jaar begon de kaasmarkt na de Tweede Wereldoorlog weer?|1946|1573|1865|2009',
          'Hoeveel bezoekers komen er nu ongeveer per jaar naar de kaasmarkt?|Ongeveer honderdduizend|Ongeveer honderd|Ongeveer tien miljoen|Ongeveer duizend',
          'Wat betekent toerisme?|Mensen reizen naar een plek om die te bekijken|Mensen maken kaas|Mensen werken in een fabriek|Mensen gaan naar school'],
  open:['Hoe noem je mensen die op vakantie of een dagje uit een plek bekijken?','toeristen','toerist','bezoekers','dagjesmensen'],
  plek:{naam:'De kaasmarkt op het Waagplein',waar:'Waagplein, op vrijdagochtend in het voorjaar en de zomer',let:'Het is druk. Spreek een vaste plek af om elkaar terug te vinden.'},
  doe:[['ab','Zoek een kaasdrager. Wat heeft hij aan? Teken zijn hoed.'],['abc','Hoor je andere talen om je heen? Welke herken je?'],
       ['bcd','Tel in vijf minuten hoeveel mensen foto’s maken. Wat zegt dat over de kaasmarkt nu?'],['cde','Is de kaasmarkt van nu echte geschiedenis of een toneelstuk? Bedenk argumenten voor allebei.'],['e','Wat levert het toerisme de stad op, en wat kost het? Denk aan winkels, bewoners en drukte.']],
  klas:{voor:'Bespreek: wat is erfgoed? Waarom bewaren we oude gewoontes?',na:'Maak een poster die toeristen uitnodigt, met een feit uit de geschiedenis van Alkmaar.'}},
 {nr:40,titel:'We make history, AZ',periode:'1954–nu',j:1954,g:'Alkmaar ’54 speelt de eerste profwedstrijd van Nederland',tv:10,
  kern:'de voetbalclub AZ, die begon als Alkmaar ’54 en twee keer landskampioen werd',
  hints:['Op 14 augustus 1954 speelde ik de eerste profwedstrijd van Nederland.','In 1967 ging ik samen met een club uit de Zaanstreek.','Ik werd landskampioen in 1981 en in 2009.'],
  les:{jong:'AZ is de voetbalclub van Alkmaar. De club begon in 1954. AZ is twee keer kampioen van Nederland geworden: in 1981 en in 2009. Duizenden mensen gaan naar de wedstrijden kijken.',
       oud:'In 1954 werd in Nederland betaald voetbal toegestaan. Alkmaar ’54 speelde op 14 augustus 1954 de allereerste profwedstrijd van Nederland en won met 3-0 van Venlo. In 1967 ging de club samen met FC Zaanstreek: zo ontstond AZ’67. Een rijke familie van ondernemers zorgde daarna voor geld en goede spelers. In 1981 werd AZ landskampioen, als eerste club in jaren die niet Ajax, Feyenoord of PSV heette. In 2006 verhuisde AZ van het oude stadion in de Alkmaarderhout naar een nieuw stadion. In 2009 werd AZ voor de tweede keer kampioen.'},
  vragen:['In welke jaren werd AZ landskampioen?|1981 en 2009|1954 en 1967|1573 en 1865|2000 en 2020',
          'Wat was er bijzonder aan de wedstrijd van Alkmaar ’54 op 14 augustus 1954?|Het was de eerste profwedstrijd van Nederland|Het was de eerste wedstrijd op televisie|Het was de eerste wedstrijd in de Grote Kerk|Het was de eerste wedstrijd met vrouwen',
          'Hoe ontstond AZ’67?|Alkmaar ’54 ging samen met FC Zaanstreek|De kaasdragers richtten een club op|De gemeente kocht Ajax|Spelers uit Venlo verhuisden naar Alkmaar',
          'Waar speelde AZ tot 2006?|In het stadion in de Alkmaarderhout|Op het Waagplein|In Den Helder|In Amsterdam'],
  open:['Hoe heet de voetbalclub van Alkmaar? Typ de afkorting.','AZ','A.Z.','AZ’67','AZ 67'],
  plek:{naam:'Het stadion van AZ en de Alkmaarderhout',waar:'Het stadion ligt aan de zuidkant van Alkmaar; het oude veld lag in het park de Alkmaarderhout',let:'Op wedstrijddagen is het erg druk. Een rondleiding moet je vooraf boeken.'},
  doe:[['ab','Zoek het logo en de kleuren van AZ. Welke kleuren zijn het?'],['abc','Hoeveel mensen passen er in het stadion, denk je? Zoek het daarna op.'],
       ['bcd','Loop door de Alkmaarderhout. Kun je zien waar vroeger het oude stadion lag?'],['cde','Waarom was het in 1954 nieuw dat voetballers betaald kregen?'],['e','Hoe kan een sportclub de identiteit van een stad mee bepalen? Geef een voorbeeld uit Alkmaar.']],
  klas:{voor:'Bespreek: wat is een amateur en wat is een prof?',na:'Maak een tijdlijn van AZ van 1954 tot nu.'}}
];
})();

// ===== Regiocanon uitgewerkt: Canon van 's-Hertogenbosch (canonvannederland.nl/nl/noord-brabant/s-hertogenbosch) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
// Vensters hebben een eigen adres (/nl/page/<nummer>/<naam>); dat staat in url. Velden: zie g6-regio-alkmaar.js.
// Vensters 1 tot en met 12 staan hier, de rest in g6b- en g6c-regio-den-bosch.
(function(){
const R = REGIO['noord-brabant/s-hertogenbosch'];
const P = '/nl/page/';
// alle 37 vensters van de Canon van 's-Hertogenbosch, in de volgorde van de canonsite (nummer = plaats in die volgorde)
R.vensters = [
 [1,'ca. 60.000 v.Chr.','Mammoetjagers','348559/mammoetjagers'],[2,'2000 v.Chr.','Boeren langs de Maas','356616/boeren-langs-de-maas'],
 [3,'100','De tempel van Empel','356617/de-tempel-van-empel'],[4,'840','Munten in het moeras','348567/munten-in-het-moeras'],
 [5,'1185','Bossche stadsrechten','356618/bossche-stadsrechten'],[6,'1222','De Sint-Jan','356619/de-sint-jan'],
 [7,'1281','Het Geefhuis','356620/het-geefhuis'],[8,'1356','Kasteel Bokhoven','356621/kasteel-bokhoven'],
 [9,'ca. 1450–1516','Jeroen Bosch','356623/jeroen-bosch'],[10,'1482–1568','Barbara Disquis','356624/barbara-disquis'],
 [11,'1511','Het Stuerghewalt','356625/het-stuerghewalt'],[12,'1525','De Lakenmarkt','356622/de-lakenmarkt'],
 [13,'1566','De Beeldenstorm','356626/de-beeldenstorm'],[14,'1629','Het beleg van ’s-Hertogenbosch','356627/het-beleg-van-%E2%80%99s-hertogenbosch'],
 [15,'1670','Het stadhuis','356628/het-stadhuis'],[16,'1671','De Bossche haven','356629/de-bossche-haven'],
 [17,'1711–1789','Cornelis van Lanschot','356630/cornelis-van-lanschot'],[18,'1787','De muiterij van het garnizoen','356631/de-muiterij-van-het-garnizoen'],
 [19,'1798','Hoofdstad van Brabant','356632/hoofdstad-van-brabant'],[20,'1822','De Zuid-Willemsvaart','356633/de-zuid-willemsvaart'],
 [21,'1853','De terugkeer van de Zoete Moeder','356634/de-terugkeer-van-de-zoete-moeder'],[22,'1868','Station ’s-Hertogenbosch','356635/station-%E2%80%99s-hertogenbosch'],
 [23,'1882','Oeteldonk','356636/oeteldonk'],[24,'1885','De Watertoren','356637/de-watertoren'],
 [25,'1898','Sigarenmakers','356638/sigarenmakers'],[26,'1903','De Drakenfontein','356639/de-drakenfontein'],
 [27,'1914','Belgische vluchtelingen','356640/belgische-vluchtelingen'],[28,'1923–1944','Fanny Philips','356641/fanny-philips'],
 [29,'1931','De veemarkt','356642/de-veemarkt'],[30,'1944','De bevrijding van ’s-Hertogenbosch','356643/de-bevrijding-van-%E2%80%99s-hertogenbosch'],
 [31,'1946','Empel verplaatst','356644/empel-verplaatst'],[32,'1949','Snoepje van de week','356645/snoepje-van-de-week'],
 [33,'1951','Stadion De Vliert','356646/stadion-de-vliert'],[34,'1975','De eerste moskee','356648/de-eerste-moskee'],
 [35,'1984','Bolwoningen','356649/bolwoningen'],[36,'1985','De Binnendieze','356647/de-binnendieze'],
 [37,'1995','De overstroming van de A2','356650/de-overstroming-van-de-a2']
].map(([nr,periode,titel,u])=>({nr,periode,titel,url:P+u}));
R.kort = 'Den Bosch';
R.intro = 'Den Bosch kreeg rond 1185 stadsrechten van de hertog van Brabant. Het werd een rijke handelsstad met de Sint-Jan, de schilder Jeroen Bosch en water dat onder de huizen door stroomt. Later werd het de hoofdstad van Noord-Brabant, met carnaval in Oeteldonk.';
R.uitgewerkt = [
 {nr:1,titel:'Mammoetjagers',periode:'ca. 60.000 v.Chr.',j:-40000,g:'Neanderthalers jagen op mammoeten waar nu Den Bosch ligt',tv:1,
  kern:'de neanderthalers die tienduizenden jaren geleden jaagden op de plek van het huidige Den Bosch',
  hints:['Ik leefde hier lang voordat er een stad was.','Ik jaagde op mammoeten.','Mijn stenen werktuigen werden in 2013 gevonden bij de bouw van een parkeergarage.'],
  les:{jong:'Heel, heel lang geleden was het hier koud. Er liepen mammoeten rond: grote olifanten met lang haar. Neanderthalers jaagden op ze. In 2013 vonden mensen hun stenen gereedschap, onder de grond in het centrum van Den Bosch.',
       oud:'Lang voordat er een stad was, leefden hier neanderthalers. Ze jaagden op dieren als de mammoet. Begin 2013 vonden archeologen bij de bouw van een parkeergarage in het centrum werktuigen van vuursteen van meer dan 40.000 jaar oud, en een slagtand van een mammoet. Waarschijnlijk lag hier een klein jachtkamp. Ongeveer 45.000 jaar geleden kwamen ook moderne mensen in deze streek. De neanderthalers stierven zo’n 35.000 jaar geleden uit. Waarom precies, weten we niet zeker.'},
  vragen:['Op welk groot dier jaagden de neanderthalers?|De mammoet|De olifant uit Afrika|De dinosaurus|De walvis',
          'Waar werden in 2013 de oude werktuigen gevonden?|Bij de bouw van een parkeergarage|In een kerk|Op een schip|In een school',
          'Waarvan waren de werktuigen gemaakt?|Van vuursteen|Van ijzer|Van plastic|Van goud',
          'Wat gebeurde er ongeveer 35.000 jaar geleden met de neanderthalers?|Ze stierven uit|Ze bouwden de Sint-Jan|Ze gingen boeren|Ze leerden schrijven'],
  open:['Hoe heet de harige olifant uit de ijstijd?','mammoet','de mammoet','een mammoet'],
  plek:{naam:'Het Groot Tuighuis',waar:'Erfgoed ’s-Hertogenbosch, in de binnenstad',let:'Kijk vooraf of er vondsten uit de prehistorie te zien zijn.'},
  doe:[['ab','Teken een mammoet en een neanderthaler naast elkaar. Wie is groter?'],['abc','Zoek een steen en bedenk waarvoor je hem kunt gebruiken.'],
       ['cd','Hoe kun je met een stenen werktuig een dier villen of vlees snijden?'],['de','Waarom vinden archeologen vaak iets bij bouwwerkzaamheden?'],['e','Waarom zijn de neanderthalers uitgestorven? Bespreek wat wetenschappers denken.']],
  klas:{voor:'Laat een plaatje van een mammoet zien. Wie weet waar die leefde?',na:'Maak een tijdlijn van 60.000 jaar geleden tot nu, op de gang.'}},
 {nr:2,titel:'Boeren langs de Maas',periode:'2000 v.Chr.',j:-2000,g:'De eerste boeren vestigen zich langs de Maas',tv:2,
  kern:'de eerste boeren die zich ongeveer vierduizend jaar geleden langs de Maas vestigden',
  hints:['Ik bleef op één plek wonen.','Ik verbouwde graan en hield vee.','Mijn boerderij werd gevonden bij Engelen.'],
  les:{jong:'Ongeveer vierduizend jaar geleden kwamen er boeren wonen langs de Maas. Ze bleven op één plek. Ze verbouwden graan en hielden koeien. Bij Engelen hebben archeologen hun boerderijen gevonden.',
       oud:'Rond vierduizend jaar geleden vestigden de eerste boeren zich bij de Maas. Ze teelden graan, hielden vee en bleven op één plek wonen. De oudste sporen, zoals bijlen en scherven van potten, zijn bijna vierduizend jaar oud. Bij Engelen zijn boerderijen gevonden van zo’n 3500 jaar geleden. Rond 2000 voor Christus kwam brons in gebruik, vanaf 800 voor Christus ijzer. Bij Empel lag later een heilige plek waar mensen offers brachten.'},
  vragen:['Wat deden de eerste boeren langs de Maas?|Graan verbouwen en vee houden|Op mammoeten jagen|In fabrieken werken|Vissen op zee',
          'Waar zijn oude boerderijen gevonden?|Bij Engelen|Bij Amsterdam|In de Sint-Jan|In Parijs',
          'Welk metaal kwam later dan brons in gebruik?|IJzer|Goud|Aluminium|Plastic',
          'Wat is het verschil tussen een boer en een jager?|Een boer blijft op één plek wonen|Een boer jaagt op mammoeten|Een jager verbouwt graan|Er is geen verschil'],
  open:['Welk metaal is gemaakt van koper en tin?','brons','het brons'],
  plek:{naam:'De Maas bij Engelen',waar:'Engelen, aan de noordkant van Den Bosch',let:'Blijf ver van de waterkant.'},
  doe:[['ab','Kijk naar het land bij de rivier. Waarom woonden boeren hier graag?'],['abc','Teken een boerderij van vierduizend jaar geleden, met mensen en dieren.'],
       ['cd','Waarom bleven boeren op één plek wonen, en jagers niet?'],['de','Waarom vinden archeologen vooral scherven en bijlen, en geen houten spullen?'],['e','Wat veranderde er voor mensen toen ze metaal leerden gebruiken?']],
  klas:{voor:'Laat een stuk aardewerk of een foto ervan zien.',na:'Maak met klei een potje zoals de eerste boeren deden.'}},
 {nr:3,titel:'De tempel van Empel',periode:'100',j:100,g:'Bij Empel staat een tempel voor de god van de Bataven',tv:2,
  kern:'de stenen tempel bij Empel, gewijd aan Hercules Magusanus, de belangrijkste god van de Bataven',
  hints:['Ik was een tempel bij de Maas.','Ik was gewijd aan de belangrijkste god van de Bataven.','Ik was het enige stenen gebouw in de wijde omtrek.'],
  les:{jong:'In de tijd van de Romeinen stond bij Empel een tempel. Het was een gebouw van steen. Dat was bijzonder, want alle andere huizen waren van hout. In de tempel vereerden de mensen een god. Ze brachten hem cadeaus.',
       oud:'Tussen het jaar 50 en 100 werd bij Empel een tempel van natuursteen gebouwd. In de wijde omtrek was dit het enige stenen gebouw. De tempel was gewijd aan Hercules Magusanus, de belangrijkste god van de Bataven. Veel Bataven dienden in het Romeinse leger. Oud-soldaten brachten hier offers, zoals wapens en munten. De tempel werd tot ongeveer 250 gebruikt. Nu is er niets meer van over, maar langs de Maas staan reconstructies en borden.'},
  vragen:['Aan welke god was de tempel gewijd?|Hercules Magusanus|Jupiter|Thor|Zeus',
          'Wat was bijzonder aan de tempel?|Hij was van steen|Hij was van goud|Hij dreef op het water|Hij was heel klein',
          'Wie brachten vaak offers in de tempel?|Oud-soldaten|Kinderen|Monniken|Vikingen',
          'Bij welk volk hoorde de god van de tempel?|De Bataven|De Vikingen|De Franken|De Spanjaarden'],
  open:['Hoe heet een gebouw waar mensen een god vereren, zoals bij Empel?','tempel','een tempel'],
  plek:{naam:'De fietsroute Tempels langs de Maas',waar:'Langs de Maas bij Empel',let:'Volg de borden en blijf op het fietspad.'},
  doe:[['ab','Zoek een bord of reconstructie van de tempel. Hoe groot was hij?'],['abc','Teken een offer dat jij aan een god zou geven.'],
       ['cd','Waarom bouwden mensen hun tempel van steen en hun huizen van hout?'],['de','Waarom offerden soldaten juist wapens?'],['e','Wat zegt de tempel over de band tussen de Bataven en de Romeinen?']],
  klas:{voor:'Laat een kaart van de Romeinse tijd in Nederland zien.',na:'Bouw een tempel van karton met zuilen.'}},
 {nr:4,titel:'Munten in het moeras',periode:'840',j:840,g:'Een handelaar verliest zilveren munten bij de Dommel',tv:3,
  kern:'de vroegmiddeleeuwse dorpen bij Den Bosch en de zilveren munten die een handelaar bij de Dommel verloor',
  hints:['Ik ben een schat van zilver.','Een handelaar verloor mij rond 840.','Ik werd gevonden bij de Dommel.'],
  les:{jong:'Lang geleden lagen er al dorpjes bij de Maas: Empel, Engelen, Orthen en Rosmalen. Een handelaar liep rond het jaar 840 langs het riviertje de Dommel. Hij verloor 22 zilveren munten. Eeuwen later werden ze gevonden.',
       oud:'Al in de vroege middeleeuwen lagen er dorpen op de zandruggen bij de Maas en de Dieze: Empel, Engelen, Orthen en Rosmalen. Rond 815 schonk een rijke man, Alfger, zijn bezittingen daar aan een Duits klooster. Het document daarover noemt deze dorpen. Rond 840 verloor een handelaar 22 zilveren munten bij de Dommel. Ze kwamen uit Frankrijk, Friesland en Dorestad. Dat laat zien dat hier handel werd gedreven. Ook Vikingen kwamen in deze streek: in Engelen is een munt van de Vikingen gevonden.'},
  vragen:['Hoeveel zilveren munten verloor de handelaar?|22|2|200|2.000',
          'Bij welk riviertje werden de munten verloren?|De Dommel|De Amstel|De Rijn|De Theems',
          'Wat laten de munten uit verschillende plaatsen zien?|Dat hier handel werd gedreven|Dat iedereen rijk was|Dat er een bank stond|Dat de munten nep waren',
          'Waar lagen de vroegmiddeleeuwse dorpen?|Op zandruggen bij de Maas en de Dieze|Op hoge bergen|In de zee|In het bos van de hertog'],
  open:['Welk volk uit het noorden liet een munt achter in Engelen?','Vikingen','de Vikingen','Noormannen'],
  plek:{naam:'Het Bossche Broek',waar:'Het natuurgebied aan de zuidkant van de binnenstad, waar de Dommel stroomt',let:'Blijf op de paden: het is een nat gebied.'},
  doe:[['ab','Zoek het riviertje. Stel je voor dat je hier munten verliest. Hoe vind je ze terug?'],['abc','Ontwerp een eigen munt met een plaatje van Den Bosch.'],
       ['cd','Waarom waren munten handig voor handelaren?'],['de','Wat kun je uit één schat van munten afleiden over vroeger?'],['e','Hoe zouden archeologen over duizend jaar onze tijd onderzoeken, nu we bijna geen munten meer gebruiken?']],
  klas:{voor:'Laat een oude munt of een foto ervan zien.',na:'Maak een kaart met de handelswegen van de munten.'}},
 {nr:5,titel:'Bossche stadsrechten',periode:'1185',j:1185,g:'De hertog van Brabant geeft Den Bosch stadsrechten',tv:4,
  kern:'de stadsrechten die hertog Hendrik I van Brabant rond 1185 gaf aan de kooplieden bij zijn bos',
  hints:['Ik ben een lijst met rechten voor een stad.','Een hertog van Brabant gaf mij rond 1185.','Door mij kreeg de stad een eigen bestuur en markten.'],
  les:{jong:'Lang geleden had de hertog van Brabant een bos bij de Maas. Daar woonden kooplieden. De hertog gaf hun speciale rechten. Zo werd het een stad: het bos van de hertog, ’s-Hertogenbosch.',
       oud:'Hertog Hendrik I van Brabant gaf rond 1185 stadsrechten aan de kooplieden die bij zijn bos woonden. De stad houdt 1185 als geboortejaar aan; in 1985 werd het 800-jarig bestaan gevierd. Historici denken dat het tussen 1184 en 1196 was. Er waren meer dan veertig afspraken. De burgers, poorters genoemd, mochten hun eigen bestuurders kiezen, markten houden en hoefden sommige belastingen niet te betalen. Het stadszegel laat bomen zien: het bos waar de stad naar heet.'},
  vragen:['Wie gaf Den Bosch stadsrechten?|Hertog Hendrik I van Brabant|Karel de Grote|Willem van Oranje|Napoleon',
          'Waar komt de naam ’s-Hertogenbosch vandaan?|Het bos van de hertog|Een rivier|Een heilige|Een kasteel',
          'Hoe noemde men de burgers van een stad?|Poorters|Ridders|Boeren|Monniken',
          'Wat staat er op het stadszegel?|Bomen|Een schip|Een leeuw met een kroon|Een molen'],
  open:['Wanneer vierde Den Bosch dat de stad 800 jaar bestond?','1985'],
  plek:{naam:'Het Noordbrabants Museum',waar:'Verwersstraat, in de binnenstad',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in de stad een plek waar het wapen of de bomen van Den Bosch op staan.'],['abc','Bedenk drie regels voor een nieuwe stad.'],
       ['cd','Waarom gaf een hertog rechten aan kooplieden?'],['de','Wat hadden poorters wel, en mensen buiten de stad niet?'],['e','Waarom weet men niet precies in welk jaar de stadsrechten kwamen?']],
  klas:{voor:'Laat het stadszegel van Den Bosch zien.',na:'Schrijf met de klas stadsrechten voor een eigen fantasiestad.'}},
 {nr:6,titel:'De Sint-Jan',periode:'1222',j:1350,g:'De bouw van de gotische Sint-Jan begint',tv:4,
  kern:'de grote gotische kerk van Den Bosch, waar het beeld van de Zoete Moeder pelgrims trok',
  hints:['Ik ben de grootste kerk van Den Bosch.','Ik werd in gotische stijl gebouwd, en dat duurde 150 jaar.','In mij staat de Zoete Moeder.'],
  les:{jong:'In het midden van Den Bosch staat een enorme kerk: de Sint-Jan. Het bouwen duurde heel lang, wel 150 jaar. In de kerk staat een houten beeld van Maria: de Zoete Moeder. Vroeger kwamen mensen van ver om het te zien.',
       oud:'Rond 1220 stond er een kerk in romaanse stijl. In 1350 begon de bouw van de gotische Sint-Jan. Dat duurde zo’n 150 jaar. Rond 1380 werd een houten Mariabeeld gevonden: de Zoete Moeder. Er gingen verhalen rond over wonderen, en veel pelgrims kwamen naar de stad. In 1584 brandde de kerk na een blikseminslag. De Zwanenbroeders, een broederschap uit 1318, gaven opdrachten aan kunstenaars, onder wie Jeroen Bosch. De Zoete Moeder heeft nu een eigen kapel in de kerk.'},
  vragen:['Hoe lang duurde de bouw van de gotische Sint-Jan?|Ongeveer 150 jaar|Eén jaar|Tien jaar|Duizend jaar',
          'Wat is de Zoete Moeder?|Een houten Mariabeeld|Een snoepwinkel|Een kloosterzuster|Een klok',
          'Wat gebeurde er in 1584?|De kerk brandde na een blikseminslag|De kerk werd gebouwd|De kerk werd een museum|De kerk werd verplaatst',
          'Waarom kwamen er veel pelgrims naar Den Bosch?|Vanwege de verhalen over wonderen bij de Zoete Moeder|Voor de markt|Voor het carnaval|Voor de trein'],
  open:['Hoe noemen we iemand die een reis maakt naar een heilige plek?','pelgrim','een pelgrim','pelgrims'],
  plek:{naam:'De Sint-Jan',waar:'Aan de Parade en het Sint-Janskerkhof, in het centrum',let:'Kijk vooraf of de toren open is. Wees stil tijdens een dienst.'},
  doe:[['ab','Zoek de beeldjes op de kerk. Zie je een figuur die rare dingen doet?'],['abc','Tel de torens en spitsen die je ziet.'],
       ['cd','Waarom duurde het bouwen van een kathedraal zo lang?'],['de','Waarom waren pelgrims goed voor de stad?'],['e','Wat is het verschil tussen romaans en gotisch? Zoek voorbeelden.']],
  klas:{voor:'Laat een foto van de Sint-Jan zien. Welke stijl is het?',na:'Ontwerp een gotisch raam met kleurig papier.'}},
 {nr:7,titel:'Het Geefhuis',periode:'1281',j:1281,g:'Rijke burgers beginnen een huis waar arme mensen eten krijgen',tv:4,
  kern:'het Geefhuis in de Hinthamerstraat, waar arme mensen al in de middeleeuwen eten en kleren kregen',
  hints:['Ik was een soort voedselbank in de middeleeuwen.','Ik had een eigen bakkerij.','Waar ik stond, staat nu de bibliotheek.'],
  les:{jong:'Rond 1280 begonnen rijke mensen in Den Bosch een huis om arme mensen te helpen. Daar kregen ze elke week gratis brood en kleren. Er was zelfs een bakkerij. Waar het huis stond, staat nu de bibliotheek.',
       oud:'Rond 1280 richtten rijke burgers de Tafel van de Heilige Geest op, met een gebouw in de Hinthamerstraat: het Geefhuis. Het werkte als een soort voedselbank. Arme mensen kregen elke week gratis eten en kleding. Er was een eigen bakkerij. Hulp ging vooral naar alleenstaande moeders, ouderen die niet meer konden werken en mensen met een handicap. Vanaf 1442 liet Reinier van Arkel een huis bouwen voor mensen met ernstige psychische problemen. Op de plek van het Geefhuis staat nu de bibliotheek.'},
  vragen:['Wat kregen arme mensen in het Geefhuis?|Eten en kleding|Geld en goud|Een huis|Een paard',
          'Waar stond het Geefhuis?|In de Hinthamerstraat|Op de Markt|Bij het station|In Empel',
          'Wat staat er nu op de plek van het Geefhuis?|De bibliotheek|Een kerk|Een station|Een stadion',
          'Wie hielp het Geefhuis vooral?|Alleenstaande moeders, ouderen en mensen met een handicap|Ridders|Kooplieden uit Frankrijk|Soldaten'],
  open:['Hoe noemen we nu een plek waar mensen met weinig geld gratis eten krijgen?','voedselbank','de voedselbank','een voedselbank'],
  plek:{naam:'De bibliotheek in de Hinthamerstraat',waar:'Hinthamerstraat, in de binnenstad',let:'Vraag of er iets over het Geefhuis te zien is.'},
  doe:[['ab','Wat zou jij geven aan iemand die het moeilijk heeft?'],['abc','Maak een lijst van wat een gezin in een week nodig heeft.'],
       ['cd','Waarom hielpen rijke burgers in de middeleeuwen arme mensen?'],['de','Wie helpt nu mensen met weinig geld? Vergelijk met vroeger.'],['e','Moet hulp aan arme mensen van de overheid komen of van burgers? Geef argumenten.']],
  klas:{voor:'Bespreek: wat is armoede?',na:'Houd een inzamelactie voor de voedselbank.'}},
 {nr:8,titel:'Kasteel Bokhoven',periode:'1356',j:1365,g:'Jan van Arkel laat een kasteel bouwen in Bokhoven',tv:4,
  kern:'de kastelen die edelen op het platteland rond Den Bosch bouwden, zoals Kasteel Bokhoven',
  hints:['Ik was een kasteel bij de Maas.','Een edelman van Arkel liet mij bouwen.','De hertog van Gelre beschoot mij met kanonnen.'],
  les:{jong:'Rond Den Bosch woonden edelen. Ze bouwden kastelen op het platteland. In Bokhoven stond ook zo’n kasteel. Toen er kanonnen kwamen, werd het kasteel kapotgeschoten. Kastelen werden daarna vooral mooie huizen.',
       oud:'In 1365 kocht de edelman Jan van Arkel grond in Bokhoven en liet er een kasteel bouwen. Edelen bezaten veel land in de Meierij, het gebied rond Den Bosch, en bouwden kastelen op het platteland. In de vijftiende eeuw viel de hertog van Gelre het kasteel aan met kanonnen. Het raakte zwaar beschadigd. Kanonnen maakten dikke muren minder nuttig. Daarom werden kastelen daarna vooral deftige woonhuizen. Een paar zijn bewaard gebleven, zoals Kasteel Maurick bij Vught.'},
  vragen:['Wie liet het kasteel in Bokhoven bouwen?|Jan van Arkel|Jeroen Bosch|Hertog Hendrik I|Napoleon',
          'Hoe heet het gebied rond Den Bosch?|De Meierij|De Betuwe|De Veluwe|Het Gooi',
          'Waarom werden kastelen na de komst van kanonnen minder nuttig?|Kanonnen konden de muren kapotschieten|Kanonnen waren te zwaar|Kastelen werden te klein|Er waren geen edelen meer',
          'Welk kasteel bij Vught is bewaard gebleven?|Kasteel Maurick|Kasteel Muiderslot|Kasteel De Haar|Kasteel Ruurlo'],
  open:['Hoe heet het gebied rond Den Bosch? (De …)','Meierij','de Meierij','meierij'],
  plek:{naam:'Kasteel Maurick',waar:'Vught, vlak bij Den Bosch',let:'Bekijk het kasteel en de gracht van buiten.'},
  doe:[['ab','Loop om het kasteel. Hoe hielden de bewoners vijanden buiten?'],['abc','Teken een kasteel met een gracht, een ophaalbrug en torens.'],
       ['cd','Waarom bouwden edelen een kasteel op het platteland?'],['de','Hoe veranderden kanonnen de oorlog?'],['e','Waarom worden oude kastelen nu vaak een restaurant, museum of trouwlocatie?']],
  klas:{voor:'Laat foto’s zien van kastelen in de buurt.',na:'Bouw met de klas een kasteel van dozen.'}},
 {nr:9,titel:'Jeroen Bosch',periode:'ca. 1450–1516',j:1490,g:'Jeroen Bosch schildert in zijn atelier aan de Markt',tv:4,
  kern:'de schilder Jeroen Bosch, die zijn hele leven in Den Bosch woonde en beroemd werd om zijn duivels en monsters',
  hints:['Ik was een schilder.','Ik schilderde de hel, met duivels en vreemde monsters.','Mijn atelier stond aan de Markt van Den Bosch.'],
  les:{jong:'Jeroen Bosch was een beroemde schilder. Hij woonde zijn hele leven in Den Bosch. Hij schilderde gekke monsters en duivels. Daarmee wilde hij mensen waarschuwen om goed te leven. Zijn schilderijen hangen nu over de hele wereld.',
       oud:'Jeroen Bosch woonde en werkte zijn hele leven in Den Bosch, met een atelier aan de Markt. Op zijn schilderijen zie je vreemde wezens, duivels en monsters. Hij waarschuwde mensen voor de hel en wilde dat ze een goed leven leidden. Zijn bekendste werk is De tuin der lusten. Hij was lid van de Zwanenbroeders, een broederschap met duizenden leden in Europa. Er zijn ongeveer 25 schilderijen van hem bewaard. De meeste hangen in Madrid; in Nederland vind je er onder andere in Rotterdam.'},
  vragen:['Wat schilderde Jeroen Bosch vaak?|Duivels en monsters|Landschappen met molens|Portretten van koningen|Bloemen in een vaas',
          'Waar hangen de meeste schilderijen van Jeroen Bosch?|In Madrid|In Den Bosch|In New York|In Parijs',
          'Wat wilde Bosch met zijn schilderijen?|Mensen waarschuwen om goed te leven|Mensen laten lachen|Reclame maken|Geld verdienen met strips',
          'Van welke broederschap was Jeroen Bosch lid?|De Zwanenbroeders|De Tempeliers|De Vrijmetselaars|De Schutters'],
  open:['Wat is het bekendste schilderij van Jeroen Bosch? (De tuin der …)','De tuin der lusten','tuin der lusten','lusten'],
  plek:{naam:'Het Jheronimus Bosch Art Center',waar:'In de oude Sint-Jacobskerk, Jeroen Boschplein',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Bedenk je eigen monster met een vogelkop en mensenbenen. Teken het.'],['abc','Zoek het beeld van Jeroen Bosch op de Markt.'],
       ['cd','Waarom schilderde Bosch zulke enge dingen?'],['de','Waarom hangen zijn schilderijen nu vooral in Spanje?'],['e','Jeroen Bosch wordt soms de eerste surrealist genoemd. Zoek op wat dat betekent en of je het eens bent.']],
  klas:{voor:'Laat een detail uit een schilderij van Bosch zien. Wat zie je?',na:'Maak met de klas een groot Bosch-schilderij vol eigen monsters.'}},
 {nr:10,titel:'Barbara Disquis',periode:'1482–1568',j:1497,g:'De dochter van de keizer wordt non in Den Bosch',tv:4,
  kern:'Barbara, de dochter van keizer Maximiliaan, die non werd in Den Bosch, de stad met zo veel kerken en kloosters',
  hints:['Mijn vader was keizer.','Ik werd op mijn vijftiende non in Den Bosch.','In mijn tijd noemde men de stad Jong Rome.'],
  les:{jong:'Barbara was de dochter van een keizer. Haar ouders waren niet getrouwd. Toen ze vijftien was, ging ze in een klooster in Den Bosch. Haar vader kwam haar soms opzoeken. Den Bosch had zo veel kerken en kloosters dat het Jong Rome werd genoemd.',
       oud:'Barbara Disquis was een buitenechtelijke dochter van keizer Maximiliaan I. In 1497, toen ze vijftien was, werd ze non in het Sint-Geertruiklooster in Den Bosch. Haar vader kwam haar bezoeken en maakte ook een bedevaart naar de Zoete Moeder. Den Bosch had zo veel kerken en kloosters dat het Jong Rome werd genoemd. Later kwam er kritiek op de rijke kloosters. Die speelde mee bij de Beeldenstorm van 1566. Het klooster verdween. De naam Barbaraplaats herinnert nog aan haar.'},
  vragen:['Wie was de vader van Barbara?|Keizer Maximiliaan I|Jeroen Bosch|Hertog Hendrik I|Willem van Oranje',
          'Hoe oud was Barbara toen ze in het klooster ging?|Vijftien|Vijf|Dertig|Vijftig',
          'Waarom werd Den Bosch Jong Rome genoemd?|Er waren heel veel kerken en kloosters|Er woonde een paus|Er waren Romeinse ruïnes|Er werd Italiaans gesproken',
          'Wat herinnert nog aan Barbara?|De Barbaraplaats|Een station|Een snoepfabriek|Een stadion'],
  open:['Hoe noemde men Den Bosch vanwege de vele kerken en kloosters?','Jong Rome','jong Rome','Jong-Rome'],
  plek:{naam:'De kerken van het oude centrum',waar:'Een wandeling door de binnenstad, langs de oude kerken en kloosters',let:'Tel onderweg de torens.'},
  doe:[['ab','Tel hoeveel kerktorens je ziet tijdens de wandeling.'],['abc','Teken een kloosterzuster in haar kleding.'],
       ['cd','Waarom gingen meisjes uit rijke families vaak in een klooster?'],['de','Waarom kwam er kritiek op de rijke kloosters?'],['e','Wat zegt de bijnaam Jong Rome over hoe belangrijk geloof was in de stad?']],
  klas:{voor:'Bespreek: wat is een klooster?',na:'Schrijf een brief van Barbara aan haar vader, de keizer.'}},
 {nr:11,titel:'Het Stuerghewalt',periode:'1511',j:1511,g:'Een smid maakt een reuzenkanon voor de stad',tv:5,
  kern:'het enorme ijzeren kanon dat Den Bosch liet maken tegen Gelre, maar dat nooit goed werkte',
  hints:['Ik ben een enorm kanon.','Ik heb een drakenkop.','Toen ik werd getest, braken mijn kogels.'],
  les:{jong:'Den Bosch was lang geleden in oorlog met Gelre. De stad liet een reuzenkanon maken. Het was zes meter lang en had een drakenkop. Maar toen ze het probeerden, ging het mis. De kogels braken. Het kanon is nooit gebruikt in een oorlog.',
       oud:'In de zestiende eeuw voerde Den Bosch oorlog met het hertogdom Gelre. In 1511 maakte de smid Jan Fick uit Keulen een enorm ijzeren kanon voor de stad: het Stuerghewalt. Het was meer dan zes meter lang en had een drakenkop. Bij het testen ging het mis: de kogels braken. De smid vertrok, en de stad betaalde hem pas in 1532. Het kanon is nooit in een oorlog gebruikt. In 1543 kwam er vrede met Gelre. Het kanon is nog steeds te zien.'},
  vragen:['Wat is het Stuerghewalt?|Een groot ijzeren kanon|Een kasteel|Een schip|Een kerkklok',
          'Wat zat er op de voorkant van het kanon?|Een drakenkop|Een leeuwenkop|Een kroon|Een bloem',
          'Wat ging er mis bij het testen?|De kogels braken|Het kanon smolt|Het kanon vloog weg|Er gebeurde niets',
          'Tegen wie voerde Den Bosch oorlog?|Tegen Gelre|Tegen Spanje|Tegen de Romeinen|Tegen Frankrijk'],
  open:['Hoe heet het reuzenkanon van Den Bosch?','Stuerghewalt','het Stuerghewalt','stuerghewalt'],
  plek:{naam:'Bastion Oranje',waar:'Aan de rand van de binnenstad, bij de oude stadswal',let:'Zoek het kanon met de drakenkop.'},
  doe:[['ab','Zoek het kanon. Hoe lang is het? Meet het met je stappen.'],['abc','Teken het kanon met de drakenkop.'],
       ['cd','Waarom wilde de stad zo’n groot kanon?'],['de','Waarom betaalde de stad de smid pas veel later?'],['e','Het kanon werkte nooit, maar is nu trots van de stad. Waarom?']],
  klas:{voor:'Laat een tekening van het Stuerghewalt zien.',na:'Ontwerp een eigen symbool voor de stad, zoals het kanon met de drakenkop.'}},
 {nr:12,titel:'De Lakenmarkt',periode:'1525',j:1525,g:'Een schilder maakt een schilderij van de markt in Den Bosch',tv:5,
  kern:'het schilderij van de Bossche markt uit 1525, een van de oudste stadsgezichten van Nederland',
  hints:['Ik ben een schilderij van een markt.','Ik ben gemaakt in 1525.','Op mij zie je kooplieden die stoffen verkopen.'],
  les:{jong:'Er is een heel oud schilderij van de markt in Den Bosch. Het is bijna vijfhonderd jaar oud. Je ziet kooplieden die stoffen verkopen. Er worden ook eieren, boter en messen verkocht. De huizen op de Markt kun je nu nog herkennen.',
       oud:'In 1525 werd een schilderij gemaakt van de markt in Den Bosch. Het is een van de oudste bewaarde stadsgezichten van Nederland. Het gilde van de lakenverkopers gaf de opdracht. Daarom staat de handel in laken, een dikke wollen stof, in het midden. Je ziet ook eieren, boter, messen en leren spullen. In 1463 verwoestte een grote brand ongeveer een kwart van de huizen. Daarna waren rieten daken verboden. Op de Markt herken je nog de rij huizen en de waterput, het Puthuis, die opnieuw is gebouwd.'},
  vragen:['Wat werd er vooral verkocht op de Lakenmarkt?|Laken, een wollen stof|Auto’s|Telefoons|Aardappelen',
          'Wie gaf opdracht voor het schilderij?|Het gilde van de lakenverkopers|De koning|Jeroen Bosch|De paus',
          'Wat werd na de brand van 1463 verboden?|Rieten daken|Markten|Kaarsen|Paarden',
          'Wat kun je nu nog op de Markt herkennen?|De rij huizen en de waterput|Een Romeinse tempel|Een kasteel|Een vliegveld'],
  open:['Hoe heet een vereniging van mensen met hetzelfde beroep in de middeleeuwen?','gilde','een gilde','het gilde'],
  plek:{naam:'De Markt met het Puthuis',waar:'De Markt, in het hart van de binnenstad',let:'Op marktdagen is het druk.'},
  doe:[['ab','Zoek de waterput. Waarvoor gebruikten mensen hem vroeger?'],['abc','Teken de huizen aan de Markt en vergelijk ze met het oude schilderij.'],
       ['cd','Waarom liet een gilde een schilderij maken?'],['de','Waarom waren rieten daken in een stad gevaarlijk?'],['e','Wat kan een oud schilderij ons vertellen dat een geschreven bron niet kan?']],
  klas:{voor:'Laat het schilderij van de Lakenmarkt zien. Wat zie je?',na:'Speel een middeleeuwse markt na in de klas.'}}
];
})();

// ===== Regiocanon uitgewerkt: De Gelderse canon (canonvannederland.nl/nl/gelderland/gelderland) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
// Vensters hebben een eigen adres (/nl/gelderland/gelderland/<naam>, venster 1 wijkt af); dat staat in url. Velden: zie g6-regio-alkmaar.js.
// Vensters 1 tot en met 13 staan hier, de rest in g6b- en g6c-regio-gelderland.
(function(){
const R = REGIO['gelderland/gelderland'];
const S = '/nl/gelderland/gelderland/';
// alle 50 vensters van De Gelderse canon, in de volgorde van de canonsite (nummer = plaats in die volgorde)
R.vensters = [
 [1,'ca. 3000 v.Chr.','Grafheuvels','/nl/gelderland/grafheuvels'],[2,'19 v.Chr. – ca. 400','De Limes','de-limes-'],
 [3,'ca. 750–850','Werenfried en Ludger','werenfried-en-ludger'],[4,'768–814','Karel de Grote','karel-de-grote'],
 [5,'ca. 1000–1800','Scholtengoederen','scholtengoederen'],[6,'ca. 1000–1200','De eerste graven','de-eerste-graven'],
 [7,'ca. 1200–1500','Gelderse steden','gelderse-steden'],[8,'1250–1400','Van graafschap tot hertogdom','van-graafschap-tot-hertogdom'],
 [9,'ca. 1400','Bloei van de kunsten','bloei-van-de-kunsten'],[10,'1502–1543','De Gelderse Oorlogen','de-gelderse-oorlogen'],
 [11,'ca. 1515–1550','Een nieuwe bouwstijl','een-nieuwe-bouwstijl'],[12,'1565–1648','De Tachtigjarige Oorlog','de-tachtigjarige-oorlog'],
 [13,'ca. 1570–1670','Protestanten en katholieken','protestanten-en-katholieken'],[14,'1578–1795','Stadhouders van Gelre','stadhouders-van-gelre'],
 [15,'ca. 1600–1800','Arnhem als drukkerscentrum','arnhem-als-drukkerscentrum'],[16,'ca. 1600–1700','Van Riebeeck en Van Rensselaer','van-riebeeck-en-van-renselaer'],
 [17,'ca. 1600–1900','Veluwse papiermolens','veluwse-papiermolens'],[18,'ca. 1600–1700','Kronieken en historiën','kronieken-en-historin'],
 [19,'1648–1811','De Harderwijkse academie','de-harderwijkse-academie'],[20,'ca. 1650–1900','Gelders Arcadië','gelders-arcadi'],
 [21,'1671–1771','Het Pannerdensch Kanaal','het-pannerdensch-kanaal'],[22,'1672–1678','De Vrede van Nijmegen','de-vrede-van-nijmegen'],
 [23,'ca. 1750–1850','Sociëteiten en genootschappen','sociteiten-en-genootschappen'],[24,'1786–1794','Patriotten','patriotten'],
 [25,'1794–1813','De Bataafs-Franse tijd','de-bataafs-franse-tijd'],[26,'ca. 1795–1900','De Gelderse adel','de-gelderse-adel'],
 [27,'ca. 1800–1900','Ontginningen','ontginningen'],[28,'1816–1817','De Kleefse enclaves','de-kleefse-enclaves'],
 [29,'vanaf 1816','De Bible Belt','de-bible-belt'],[30,'1829–1868','Het Apeldoorns Kanaal','het-apeldoorns-kanaal'],
 [31,'ca. 1830–1900','Steenfabrieken','steenfabrieken'],[32,'1830–1930','Klein Zwitserland','klein-zwitserland'],
 [33,'1840–1870','De Oosterbeekse School','de-oosterbeekse-school'],[34,'vanaf 1848','Katholieke herleving','katholieke-herleving'],
 [35,'vanaf 1909','De Vierdaagse','de-vierdaagse'],[36,'1914–1918','Vluchtelingen op de hei','vluchtelingen-op-de-hei'],
 [37,'1900–1940','Natuurbescherming en natuurbeleving','natuurbescherming-en-natuurbeleving'],[38,'vanaf 1932','Afsluiting Zuiderzee','afsluiting-zuiderzee'],
 [39,'vanaf 1918','Gelderse universiteiten','gelderse-universiteiten'],[40,'1930–1980','Noord en Zuid verbonden','noord-en-zuid-verbonden'],
 [41,'1941–1971','Ruilverkaveling','ruilverkaveling'],[42,'1940–1945','Onderduiken in de Achterhoek','onderduiken-in-de-achterhoek'],
 [43,'1944–1945','Market Garden','market-garden'],[44,'vanaf 1951','Molukkers','molukkers'],
 [45,'1951–1963','De IJssellinie','de-ijssellinie'],[46,'vanaf 1962','Het Dorp','open-het-dorp'],
 [47,'1969–1997','Kerncentrale Dodewaard','kerncentrale-dodewaard'],[48,'vanaf 1974','Normaal','normaal'],
 [49,'vanaf 1986','Grenzen van Gelderland','grenzen-van-gelderland'],[50,'1993–2008','Doorbraak in dijkverbetering','doorbraak-in-dijkverbetering']
].map(([nr,periode,titel,u])=>({nr,periode,titel,url:u[0]==='/'?u:S+u}));
R.kort = 'Gelderland';
R.intro = 'Gelderland is de provincie van de Veluwe, de grote rivieren en de Achterhoek. Romeinen bouwden hier forten, Karel de Grote vierde Pasen in Nijmegen en de hertogen van Gelre vochten lang voor hun zelfstandigheid. Later kwamen paleizen, papiermolens, de Vierdaagse en de Slag om Arnhem.';
R.uitgewerkt = [
 {nr:1,titel:'Grafheuvels',periode:'ca. 3000 v.Chr.',j:-3000,g:'Boeren op de Veluwe werpen grafheuvels op',tv:1,
  kern:'de heuvels van aarde die boeren in de prehistorie op de Veluwe opwierpen als graf',
  hints:['Ik ben een bult van aarde op de hei.','Onder mij ligt iemand begraven.','Boeren maakten mij ongeveer vijfduizend jaar geleden.'],
  les:{jong:'Op de Veluwe zie je soms ronde bulten op de hei. Dat zijn grafheuvels. Heel lang geleden begroeven boeren daar hun doden. Ze gooiden er een berg aarde overheen. Zo kon iedereen van ver zien waar het graf was.',
       oud:'De Veluwe is een stuwwal: een heuvelrug die het ijs in de voorlaatste ijstijd, zo’n 150.000 jaar geleden, opschoof. Het is de grootste stuwwal van Europa. Rond 3000 voor Christus begonnen boeren hier grafheuvels op te werpen. Je kon ze van ver zien. In Nederland kennen we zo’n drieduizend grafheuvels, de meeste in Gelderland. Begin twintigste eeuw groeven schatzoekers veel heuvels leeg. Nu zijn veel grafheuvels beschermd als rijksmonument. Archeologen ontdekten dat ook het landschap eromheen met opzet was ingericht.'},
  vragen:['Wat is een grafheuvel?|Een heuvel van aarde over een graf|Een berg voor skiërs|Een Romeins fort|Een dijk tegen het water',
          'Waar liggen de meeste grafheuvels van Nederland?|In Gelderland|In Zeeland|In Flevoland|In Noord-Holland',
          'Waardoor ontstond de heuvelrug van de Veluwe?|Het ijs schoof de grond op|Mensen bouwden hem|Een vulkaan|De zee spoelde hem aan',
          'Wat deden schatzoekers begin twintigste eeuw?|Ze groeven veel heuvels leeg|Ze bouwden nieuwe heuvels|Ze plantten bomen op de heuvels|Ze maakten er wegen van'],
  open:['Hoe heet een heuvelrug die door het ijs is opgeschoven, zoals de Veluwe?','stuwwal','een stuwwal'],
  plek:{naam:'De grafheuvels op de Ginkelse Heide',waar:'Ginkelse Heide, bij Ede',let:'Blijf op de paden en klim niet op de heuvels: ze zijn beschermd.'},
  doe:[['ab','Zoek een grafheuvel. Hoe hoog is hij? Hoe breed?'],['abc','Teken de hei met de grafheuvels erop.'],
       ['cd','Waarom maakten boeren hun graven zo groot dat je ze van ver zag?'],['de','Wat kunnen archeologen te weten komen uit een grafheuvel?'],['e','Waarom is het belangrijk dat grafheuvels beschermd zijn? Wat ging er mis door schatzoekers?']],
  klas:{voor:'Laat een foto van de Veluwe zien en vraag wat de bulten op de hei zijn.',na:'Maak een tijdlijn van de prehistorie: ijstijd, jagers, boeren, grafheuvels.'}},
 {nr:2,titel:'De Limes',periode:'19 v.Chr. – ca. 400',j:70,g:'De Bataven komen in opstand tegen de Romeinen',tv:2,
  kern:'de grens van het Romeinse Rijk langs de Rijn, met het grote legerkamp bij Nijmegen',
  hints:['Ik was de grens van het Romeinse Rijk.','Ik liep langs de Rijn.','Bij Nijmegen lag mijn grootste legerkamp.'],
  les:{jong:'Lang geleden kwamen de Romeinen naar ons land. De Rijn werd de grens van hun rijk. Langs de rivier bouwden ze forten en torens. Bij Nijmegen woonden heel veel soldaten. Daar ontstond een van de oudste steden van Nederland.',
       oud:'Rond het begin van onze jaartelling liep de grens van het Romeinse Rijk langs de Rijn: de limes. Ten zuiden van de rivier lagen forten en wachttorens, verbonden door een weg. In Gelderland kennen we negen plekken waar een fort stond. Veel resten zijn verdwenen, omdat de rivier overstroomde en van loop veranderde. Bij Nijmegen lag de grootste Romeinse legerplaats, op de heuvels bij de Waal. Daar groeide een stad. In de opstand van de Bataven onder Julius Civilis, in 69 en 70, werden stad en forten verwoest.'},
  vragen:['Wat is de limes?|De grens van het Romeinse Rijk langs de Rijn|Een Romeinse munt|Een soort boot|Een Romeinse god',
          'Waar lag de grootste Romeinse legerplaats van Gelderland?|Bij Nijmegen|Bij Harderwijk|Bij Winterswijk|Bij Apeldoorn',
          'Wie leidde de opstand van de Bataven?|Julius Civilis|Julius Caesar|Karel de Grote|Willibrord',
          'Waarom zijn veel resten van forten verdwenen?|De rivier overstroomde en veranderde van loop|De Romeinen namen ze mee|Ze waren van papier|Ze zijn verkocht'],
  open:['Welk volk woonde in de Betuwe en kwam in opstand tegen de Romeinen?','Bataven','de Bataven','Batavieren'],
  plek:{naam:'Museum Het Valkhof',waar:'Kelfkensbos 59, Nijmegen',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in het museum een Romeinse helm of een munt. Teken hem na.'],['abc','Wat had een Romeinse soldaat allemaal bij zich?'],
       ['cd','Waarom bouwden de Romeinen hun grens juist langs een rivier?'],['de','Waarom kwamen de Bataven in opstand?'],['e','Nijmegen noemt zich de oudste stad van Nederland. Zoek uit waarom.']],
  klas:{voor:'Laat de limes zien op een kaart van Europa.',na:'Speel na: een Romeinse wachtpost langs de Rijn.'}},
 {nr:3,titel:'Werenfried en Ludger',periode:'ca. 750–850',j:726,g:'Willibrord krijgt land bij Elst; monniken brengen het christendom',tv:3,
  kern:'de monniken Werenfried en Ludger, die het christendom naar de Betuwe en de Achterhoek brachten',
  hints:['Wij waren twee monniken.','De een werkte bij Elst, de ander in de Achterhoek.','Wij wilden de mensen christen maken.'],
  les:{jong:'Lang geleden geloofden de mensen hier in andere goden. Toen kwamen er monniken. Werenfried woonde bij Elst. Ludger trok door de Achterhoek. Ze vertelden over het christendom en bouwden kerkjes.',
       oud:'In 726 schonk Karel Martel, een machtige Frankische leider, land rond Elst aan bisschop Willibrord. De Franken kregen zo grip op het rivierengebied. De Ierse prediker Werenfried leidde een kleine kloostergemeenschap bij Elst en probeerde de bevolking te bekeren. Later kreeg Ludger, die bij Utrecht was geboren, van Karel de Grote de opdracht om het gebied van de Saksen te bekeren. Daar hoorde ook de latere Achterhoek bij. In 805 werd Ludger bisschop van Münster. Een groot deel van de Achterhoek viel daarna eeuwenlang onder dat bisdom.'},
  vragen:['Waar leidde Werenfried een kloostergemeenschap?|Bij Elst|Bij Harderwijk|In Amsterdam|In Rome',
          'Waar werd Ludger in 805 bisschop?|In Münster|In Parijs|In Londen|In Nijmegen',
          'Wat wilden Werenfried en Ludger?|De mensen christen maken|Een kasteel bouwen|Handel drijven|Oorlog voeren',
          'Uit welk land kwam Werenfried?|Ierland|Spanje|Italië|Denemarken'],
  open:['Welke Duitse stad werd het bisdom van Ludger, waar ook de Achterhoek onder viel?','Münster','Munster','munster'],
  plek:{naam:'De Grote Kerk van Elst',waar:'In het centrum van Elst (gemeente Overbetuwe)',let:'Kijk vooraf wanneer het kerkmuseum open is.'},
  doe:[['ab','Kijk in de kerk naar de oudste stenen. Zien ze er anders uit?'],['abc','Teken een monnik in zijn pij.'],
       ['cd','Waarom kregen monniken land van machtige leiders?'],['de','Hoe kon een kleine groep monniken een hele streek bekeren?'],['e','Waarom hoort een stuk Achterhoek eeuwenlang bij een Duits bisdom? Wat zegt dat over grenzen?']],
  klas:{voor:'Vraag: welke kerken ken je in de buurt, en hoe oud zijn ze?',na:'Maak een kaart met de tochten van Willibrord, Werenfried en Ludger.'}},
 {nr:4,titel:'Karel de Grote',periode:'768–814',j:785,g:'Karel de Grote verovert de Saksen, deels vanuit Nijmegen',tv:3,
  kern:'de Frankische keizer die in Nijmegen een paleis had en van daaruit de Saksen veroverde',
  hints:['Ik was de machtigste vorst van West-Europa.','In Nijmegen had ik een paleis.','Ik veroverde de Saksen en maakte hen christen.'],
  les:{jong:'Karel de Grote was een machtige koning en later keizer. Hij had een groot rijk. In Nijmegen liet hij een paleis bouwen. Daar vierde hij een paar keer Pasen. Hij voerde oorlog tegen de Saksen in het oosten.',
       oud:'In de achtste eeuw hoorde het latere Gelderland bij het rijk van de Franken. Karel de Grote regeerde van 768 tot 814. Zijn grote doel was de verovering en bekering van de Saksen, die ten oosten van zijn rijk woonden. Dat lukte in drie fasen, deels vanuit Nijmegen. Nijmegen was toen een belangrijk bestuurscentrum. Karel liet er een paleis bouwen, waarschijnlijk op de plek van het Valkhof, en vierde er vier keer Pasen. In 785 bekeerde de Saksische leider Widukind zich. Na de dood van Karel vochten zijn opvolgers om het rijk.'},
  vragen:['Wie wilde Karel de Grote veroveren en bekeren?|De Saksen|De Romeinen|De Vikingen|De Spanjaarden',
          'Waar had Karel de Grote een paleis in Gelderland?|In Nijmegen|In Apeldoorn|In Zutphen|In Ede',
          'Welke Saksische leider bekeerde zich in 785?|Widukind|Radboud|Julius Civilis|Ludger',
          'Wat gebeurde er na de dood van Karel de Grote?|Zijn opvolgers vochten om het rijk|Het rijk werd nog groter|De Romeinen kwamen terug|Iedereen werd koning'],
  open:['Welk feest vierde Karel de Grote vier keer in Nijmegen?','Pasen','pasen'],
  plek:{naam:'De Sint-Nicolaaskapel in het Valkhofpark',waar:'Valkhofpark, aan de Waal in Nijmegen',let:'Het park is vrij toegankelijk; kijk vooraf of de kapel open is.'},
  doe:[['ab','Kijk vanaf het Valkhofpark over de Waal. Waarom was dit een goede plek voor een paleis?'],['abc','Teken een kroon voor Karel de Grote.'],
       ['cd','Waarom reisde een keizer steeds van paleis naar paleis?'],['de','Waarom vond Karel het belangrijk dat de Saksen christen werden?'],['e','Karel wordt soms de vader van Europa genoemd. Klopt dat volgens jou?']],
  klas:{voor:'Laat het rijk van Karel de Grote zien op een kaart.',na:'Schrijf een verslag van een paasfeest aan het hof in Nijmegen.'}},
 {nr:5,titel:'Scholtengoederen',periode:'ca. 1000–1800',j:1300,g:'Scholten besturen grote boerenhoven voor hun heer',tv:4,
  kern:'de grote boerderijen in Oost-Gelderland waar een scholte namens de landheer de baas was',
  hints:['Ik was een grote boerderij in de Achterhoek.','Mijn boer heette een scholte.','Hij werkte voor een landheer en hield de andere boeren in de gaten.'],
  les:{jong:'In de Achterhoek woonden vroeger boeren op grote boerderijen. De grond was niet van hen, maar van een heer. De belangrijkste boer heette de scholte. Hij hield in de gaten of iedereen goed werkte.',
       oud:'Vanaf de middeleeuwen was de grond in Gelderland vaak van graven, hertogen, adel, kerken en kloosters. Zij lieten de grond door boeren bewerken. In Oost-Gelderland ontstond vanaf de tiende eeuw het hofstelsel. Veel boeren waren horig: ze mochten niet zomaar weg van hun grond. Een hof was het centrum van een groep boerderijen. De baas was de scholte, die namens de landheer toezicht hield. Scholten waren eerst zelf ook horig, maar kregen in de loop van de eeuwen een betere positie en werden rijke boeren.'},
  vragen:['Wat was een scholte?|Een boer die namens de landheer de baas was|Een soldaat|Een priester|Een koopman',
          'Wat betekende het dat een boer horig was?|Hij mocht niet zomaar weg van zijn grond|Hij hoorde slecht|Hij was heel rijk|Hij had een eigen kasteel',
          'Van wie was de grond vaak?|Van adel, kerken en kloosters|Van de boeren zelf|Van niemand|Van de Romeinen',
          'Hoe veranderde de positie van scholten in de loop der eeuwen?|Die werd beter|Die werd slechter|Er veranderde niets|Ze werden allemaal ridder'],
  open:['Hoe heet het stelsel waarbij een hof het centrum is van een groep boerderijen?','hofstelsel','het hofstelsel'],
  plek:{naam:'Scholtenboerderij Tenkink',waar:'Ratum, bij Winterswijk',let:'Bekijk de boerderij van buiten, tenzij hij open is.'},
  doe:[['ab','Kijk naar de boerderij. Waar woonden de mensen en waar de dieren?'],['abc','Teken een hof met de grote boerderij en de kleine boerderijen eromheen.'],
       ['cd','Waarom wilde een landheer een scholte op zijn hof?'],['de','Vergelijk horige boeren met pachters. Wat is het verschil?'],['e','In de Achterhoek zijn nog veel scholtenboerderijen. Wat zegt dat over de geschiedenis van de streek?']],
  klas:{voor:'Bespreek: van wie is de grond waarop jouw huis staat?',na:'Speel een gesprek na tussen een landheer, een scholte en een horige boer.'}},
 {nr:6,titel:'De eerste graven',periode:'ca. 1000–1200',j:1100,g:'Gerard de Lange noemt zich als eerste graaf van Gelre',tv:4,
  kern:'de eerste graven van Gelre, die stukje bij beetje een groot gebied bij elkaar brachten',
  hints:['Ik was de eerste die zich graaf van Gelre noemde.','Mijn bijnaam was De Lange.','Ik overleed in 1129.'],
  les:{jong:'Lang geleden was er nog geen Gelderland. Er was een graaf: Gerard de Lange. Hij noemde zich graaf van Gelre. Hij en zijn familie kregen steeds meer land. Zo ontstond langzaam het graafschap Gelre.',
       oud:'De eerste graaf die zich ‘van Gelre’ noemde, was Gerard de Lange. Hij overleed in 1129. Volgens een oude kroniek kwam zijn familie uit Vlaanderen. In de twaalfde en dertiende eeuw kregen Gerard en zijn opvolgers steeds meer gebied: Zutphen, de Veluwe en Nijmegen. De graven verdienden geld met tol op de Rijn, de Maas en de IJssel. Ze gaven plaatsen stadsrechten, zoals Zutphen en Roermond. Door het huwelijk van een graaf met Ermgard van Zutphen kwam ook het land ten oosten van de IJssel bij Gelre.'},
  vragen:['Wie was de eerste graaf van Gelre?|Gerard de Lange|Karel de Grote|Maarten van Rossum|Willem van Oranje',
          'Hoe verdienden de graven veel geld?|Met tol op de rivieren|Met de verkoop van auto’s|Met toerisme|Met goudmijnen',
          'Hoe kwam het land ten oosten van de IJssel bij Gelre?|Door een huwelijk|Door een loterij|Door een overstroming|Door een ruil met de Romeinen',
          'Welke stad kreeg stadsrechten van de graven van Gelre?|Zutphen|Amsterdam|Alkmaar|Rotterdam'],
  open:['Hoe heet het geld dat je moet betalen om met je schip over een rivier langs een burcht te varen?','tol','de tol'],
  plek:{naam:'Het Stedelijk Museum Zutphen',waar:'In de binnenstad van Zutphen',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in Zutphen een oude stadsmuur of toren. Teken hem.'],['abc','Bedenk een wapen voor een nieuwe graaf. Wat zet je erop?'],
       ['cd','Waarom was tol heffen op rivieren zo lonend?'],['de','Waarom trouwden adellijke families vaak om meer land te krijgen?'],['e','Vergelijk hoe een graaf zijn gebied groter maakte met hoe landen dat nu doen.']],
  klas:{voor:'Laat een kaart zien van de rivieren door Gelderland.',na:'Maak een stamboom van de eerste graven van Gelre.'}},
 {nr:7,titel:'Gelderse steden',periode:'ca. 1200–1500',j:1233,g:'Arnhem krijgt stadsrechten',tv:4,
  kern:'het ontstaan van de Gelderse steden aan de rivieren, met eigen rechten en handel',
  hints:['Ik ontstond waar wegen en rivieren elkaar kruisten.','Ik kreeg stadsrechten.','Kooplieden verdienden goed aan de handel over de rivieren.'],
  les:{jong:'In de middeleeuwen groeiden dorpen uit tot steden. Ze lagen vaak aan een rivier. Daar kwamen schepen met spullen langs. Een stad kreeg stadsrechten. Dan mocht de stad zelf regels maken.',
       oud:'Tussen de elfde en de veertiende eeuw ontstonden de eerste steden. De boeren konden meer voedsel verbouwen, er kwamen meer mensen en de handel groeide weer. Steden ontstonden vaak waar wegen en rivieren elkaar kruisten. Met stadsrechten werd een plaats een eigen rechtsgebied, met een eigen bestuur en eigen regels. Vanaf de twaalfde eeuw bloeide de handel over de Rijn, de Waal, de IJssel en de Maas. Gelderse kooplieden verdienden aan goederen die door hun steden werden vervoerd. Arnhem kreeg in 1233 stadsrechten.'},
  vragen:['Waar ontstonden steden vaak?|Waar wegen en rivieren elkaar kruisten|Midden in het bos|Op een berg|Op een eiland in zee',
          'Wat kreeg een stad met stadsrechten?|Een eigen bestuur en eigen regels|Een eigen koning|Een vliegveld|Gratis eten',
          'Over welke rivier ging veel Gelderse handel?|De Waal|De Theems|De Seine|De Donau',
          'Waarom groeiden de steden in de middeleeuwen?|Er kwamen meer mensen en meer handel|Er kwamen meer ridders|De Romeinen kwamen terug|Het werd kouder'],
  open:['Hoe heten de rechten die een plaats een eigen bestuur en eigen regels gaven?','stadsrechten','stadsrecht'],
  plek:{naam:'De Waalkade in Nijmegen',waar:'Waalkade, langs de Waal in Nijmegen',let:'Blijf uit de buurt van de waterkant en let op fietsers.'},
  doe:[['ab','Tel hoeveel schepen er voorbijvaren in vijf minuten.'],['abc','Wat vervoeren de schepen nu? Wat zouden ze vroeger vervoerd hebben?'],
       ['cd','Waarom was een stad aan een rivier rijker dan een dorp in het bos?'],['de','Welke voordelen hadden inwoners van een stad met stadsrechten?'],['e','Zoek uit in welk jaar jouw eigen woonplaats of een stad vlakbij stadsrechten kreeg.']],
  klas:{voor:'Laat op een kaart de Gelderse steden langs de rivieren zien.',na:'Ontwerp een stadszegel voor een nieuwe stad.'}},
 {nr:8,titel:'Van graafschap tot hertogdom',periode:'1250–1400',j:1339,g:'Gelre wordt een hertogdom',tv:4,
  kern:'hoe Gelre van graafschap een hertogdom werd, met vier delen en vier hoofdsteden',
  hints:['Eerst was ik een graafschap.','In 1339 werd ik een hertogdom.','Ik had vier delen, elk met een eigen hoofdstad.'],
  les:{jong:'Gelre werd steeds belangrijker. In 1339 kreeg de graaf een hogere titel: hij werd hertog. Gelre werd een hertogdom. Het bestond uit vier delen, met vier hoofdsteden: Nijmegen, Zutphen, Roermond en Arnhem.',
       oud:'Gelre was in de middeleeuwen een van de belangrijkste vorstendommen in de Lage Landen. Graaf Reinald I maakte het gebied hechter en werd een vorst van het Duitse Rijk. In 1339 maakte de keizer Gelre een hertogdom. Vanaf de tweede helft van de veertiende eeuw bestond Gelre uit vier kwartieren, elk met een hoofdstad: Nijmegen, Zutphen, Roermond en Arnhem. In de vijftiende eeuw werd Arnhem de belangrijkste plek van de hertog. Toen werd Holland rijker en machtiger, en nam de invloed van Gelre af.'},
  vragen:['Wat werd Gelre in 1339?|Een hertogdom|Een koninkrijk|Een republiek|Een provincie',
          'In hoeveel delen was Gelre verdeeld?|Vier|Twee|Zeven|Twaalf',
          'Welke stad was een hoofdstad van een Gelders kwartier?|Roermond|Utrecht|Deventer|Alkmaar',
          'Welk gewest werd in de vijftiende eeuw machtiger dan Gelre?|Holland|Friesland|Drenthe|Zeeland'],
  open:['Hoe heette een van de vier delen van het hertogdom Gelre?','kwartier','een kwartier','kwartieren'],
  plek:{naam:'De Eusebiuskerk in Arnhem',waar:'Kerkplein, in het centrum van Arnhem',let:'Kijk vooraf of de kerk en de toren open zijn.'},
  doe:[['ab','Zoek in de kerk het graf van een hertog. Hoe zie je dat hij belangrijk was?'],['abc','Teken de vier kwartieren van Gelre met hun hoofdsteden.'],
       ['cd','Wat is het verschil tussen een graaf en een hertog?'],['de','Waarom hoort Roermond nu bij Limburg, terwijl het een hoofdstad van Gelre was?'],['e','Waarom werd Holland in de vijftiende eeuw machtiger dan Gelre?']],
  klas:{voor:'Laat het wapen van Gelderland zien. Wat zie je erop?',na:'Maak een kaart van Gelre in 1400 en vergelijk die met Gelderland nu.'}},
 {nr:9,titel:'Bloei van de kunsten',periode:'ca. 1400',j:1410,g:'De gebroeders Van Limburg uit Nijmegen schilderen voor een Franse hertog',tv:4,
  kern:'de mooie kunst die ambachtslieden rond 1400 maakten voor de hertog, de kerk en rijke burgers',
  hints:['Ik ben de tijd waarin in Gelre prachtige kunst werd gemaakt.','Drie broers uit Nijmegen schilderden voor een Franse hertog.','Er werden ook prachtige gebedenboeken met de hand gemaakt.'],
  les:{jong:'Rond 1400 lieten de hertog en rijke mensen mooie dingen maken. Prachtige kleren, gouden bekers en boeken met kleurige plaatjes. Drie broers uit Nijmegen werden heel beroemd. Ze schilderden kleine plaatjes in boeken voor een Franse hertog.',
       oud:'De hertog en zijn hof waren rond 1400 de belangrijkste opdrachtgevers. Ze lieten dure kleding en kostbare voorwerpen maken om hun rijkdom te laten zien. Ook rijke burgers, gilden en broederschappen lieten kerken en huizen versieren. De makers zagen zichzelf als ambachtslieden, niet als kunstenaars. De gebroeders Van Limburg uit Nijmegen werden hofschilders van de Franse hertog van Berry. In Gelre werden veel handschriften gemaakt, zoals gebedenboeken met versierde letters en kleine schilderingen.'},
  vragen:['Wie waren de belangrijkste opdrachtgevers rond 1400?|De hertog en zijn hof|De boeren|De Romeinen|De kinderen',
          'Voor wie werkten de gebroeders Van Limburg?|Voor de Franse hertog van Berry|Voor Karel de Grote|Voor de paus|Voor Napoleon',
          'Hoe zagen de makers van kunst zichzelf?|Als ambachtslieden|Als beroemde sterren|Als soldaten|Als priesters',
          'Hoe werden boeken rond 1400 gemaakt?|Met de hand geschreven|Met een drukpers|Op een computer|Met een kopieerapparaat'],
  open:['Hoe heet een boek dat met de hand is geschreven?','handschrift','een handschrift','manuscript'],
  plek:{naam:'De Librije van de Walburgiskerk',waar:'Walburgiskerk, in de binnenstad van Zutphen',let:'Kijk vooraf wanneer de Librije open is.'},
  doe:[['ab','Kijk naar de oude boeken. Waarom zitten ze vast aan een ketting?'],['abc','Maak een versierde beginletter van je eigen naam, zoals in een oud handschrift.'],
       ['cd','Waarom lieten rijke mensen dure dingen maken?'],['de','Waarom waren boeken voor de boekdrukkunst zo kostbaar?'],['e','Waarom zagen makers zichzelf vroeger als ambachtslieden en niet als kunstenaars?']],
  klas:{voor:'Laat een versierde bladzijde uit een middeleeuws handschrift zien.',na:'Maak met de klas een eigen getijdenboek met een plaatje per maand.'}},
 {nr:10,titel:'De Gelderse Oorlogen',periode:'1502–1543',j:1520,g:'Hertog Karel van Gelre vecht tegen de Habsburgers',tv:5,
  kern:'de lange strijd van hertog Karel van Gelre en zijn veldheer Maarten van Rossum om Gelre zelfstandig te houden',
  hints:['Ik was een oorlog die meer dan veertig jaar duurde.','Hertog Karel van Gelre wilde niet onder de Habsburgers vallen.','Zijn veldheer Maarten van Rossum was berucht.'],
  les:{jong:'Hertog Karel van Gelre wilde de baas blijven in zijn eigen land. Maar een machtige familie, de Habsburgers, wilde Gelre ook hebben. Daarom was er heel lang oorlog. De soldaten van Karel waren berucht. Zijn bekendste veldheer heette Maarten van Rossum.',
       oud:'Hertog Karel van Gelre werd in 1467 geboren in Grave. Tientallen jaren voerde hij oorlog tegen de Habsburgers, die steeds meer gewesten in de Nederlanden onder één bestuur brachten. Karel wilde dat Gelre zelfstandig bleef. Samen met zijn veldheer Maarten van Rossum huurde hij soldaten. Die betaalden zichzelf met buit: goederen, gijzelaars en geld dat ze dorpen afpersten. Kloosters werden geplunderd. Karel zorgde ook voor dijken en sloten. Hij overleed in 1538 in Arnhem. In 1543 moest Gelre zich overgeven aan keizer Karel V.'},
  vragen:['Tegen wie vocht hertog Karel van Gelre?|Tegen de Habsburgers|Tegen de Romeinen|Tegen de Vikingen|Tegen de Fransen van Napoleon',
          'Hoe heette de beruchte veldheer van hertog Karel?|Maarten van Rossum|Michiel de Ruyter|Jan van Riebeeck|Piet Hein',
          'Hoe betaalden de soldaten zichzelf?|Met buit|Met een maandloon van de staat|Met suiker|Ze werkten gratis',
          'Wat gebeurde er in 1543?|Gelre moest zich overgeven aan keizer Karel V|Gelre werd een koninkrijk|De Romeinen kwamen terug|Hertog Karel werd geboren'],
  open:['Welke keizer kreeg Gelre in 1543 in handen?','Karel V','Karel de Vijfde','keizer Karel V'],
  plek:{naam:'Het Stadskasteel in Zaltbommel',waar:'Het voormalige huis van Maarten van Rossum, in de binnenstad van Zaltbommel',let:'Kijk vooraf naar de openingstijden van het museum.'},
  doe:[['ab','Zoek de torentjes en beelden op de gevel. Wat zie je?'],['abc','Teken een vlag voor het leger van hertog Karel.'],
       ['cd','Waarom wilde hertog Karel niet onder de Habsburgers vallen?'],['de','Waarom was het voor gewone mensen erg als soldaten zich met buit betaalden?'],['e','Was Maarten van Rossum een held of een schurk? Het hangt ervan af wie je het vraagt. Leg uit.']],
  klas:{voor:'Laat een kaart van de Nederlanden rond 1500 zien.',na:'Houd een rechtszaak over Maarten van Rossum: schuldig of niet?'}},
 {nr:11,titel:'Een nieuwe bouwstijl',periode:'ca. 1515–1550',j:1546,g:'Maarten van Rossum laat in Arnhem een huis in renaissancestijl bouwen',tv:5,
  kern:'de renaissance, de nieuwe bouwstijl met zuilen en versieringen naar Romeins voorbeeld',
  hints:['Ik ben een bouwstijl.','Ik kijk terug naar de Romeinen, met zuilen en bogen.','Het Duivelshuis in Arnhem is in mijn stijl gebouwd.'],
  les:{jong:'Rond 1500 kwam er een nieuwe manier van bouwen. Men keek naar de oude Romeinen. Huizen kregen zuilen, bogen en beelden. Dat heet de renaissance. In Arnhem staat zo’n huis: het Duivelshuis.',
       oud:'Keizer Karel V zag zichzelf als opvolger van de Romeinse keizers. Daardoor raakte de renaissance, een stijl naar het voorbeeld van de oudheid, in de mode, met zuilen, triomfbogen en grote beelden. In Gelre brachten hertog Karel van Gelre en Maarten van Rossum de stijl naar het gewest. Vaak werden gotische bouw en renaissanceversieringen gemengd. Het huis van Maarten van Rossum in Arnhem, het Duivelshuis, kreeg rond 1550 een regelmatige renaissancegevel. Ook zijn huis in Zaltbommel en het praalgraf van hertog Karel in de Eusebiuskerk laten de nieuwe stijl zien.'},
  vragen:['Naar welk voorbeeld keek de renaissance?|Naar de oude Romeinen|Naar de Vikingen|Naar de Chinezen|Naar de toekomst',
          'Welk huis in Arnhem heeft een renaissancegevel?|Het Duivelshuis|Paleis Het Loo|De Eusebiustoren|Het Openluchtmuseum',
          'Wat hoort bij de renaissancestijl?|Zuilen en triomfbogen|Glazen wolkenkrabbers|Strodaken|Betonnen flats',
          'Wie liet het Duivelshuis bouwen?|Maarten van Rossum|Karel de Grote|Gerrit Rietveld|Jan van Riebeeck'],
  open:['Hoe heet de bouwstijl met zuilen en bogen naar Romeins voorbeeld, die rond 1500 opkwam?','renaissance','de renaissance'],
  plek:{naam:'Het Duivelshuis',waar:'Bij de Eusebiuskerk, in het centrum van Arnhem',let:'Bekijk het huis van buiten.'},
  doe:[['ab','Zoek de beelden op de gevel. Wat voor figuren zie je?'],['abc','Teken een zuil met een versierde bovenkant.'],
       ['cd','Waarom wilde een keizer op de Romeinse keizers lijken?'],['de','Zoek een gotisch en een renaissancegebouw. Wat is het verschil?'],['e','Waarom heet het huis het Duivelshuis? Zoek het verhaal op en vertel of je het gelooft.']],
  klas:{voor:'Laat foto’s zien van gotiek en renaissance. Laat de klas de verschillen zoeken.',na:'Ontwerp een gevel in renaissancestijl voor de school.'}},
 {nr:12,titel:'De Tachtigjarige Oorlog',periode:'1565–1648',j:1591,g:'Prins Maurits verovert Zutphen en Nijmegen',tv:5,
  kern:'de Tachtigjarige Oorlog in Gelderland, dat lang een frontgebied was tussen de Republiek en Spanje',
  hints:['Ik duurde tachtig jaar.','Gelderland lag in mijn frontgebied.','Prins Maurits en Frederik Hendrik veroverden hier steden.'],
  les:{jong:'In de Tachtigjarige Oorlog vochten de Nederlanden tegen Spanje. Gelderland lag midden in het strijdgebied. Soldaten trokken door het land en namen spullen mee. Prins Maurits veroverde de steden Zutphen en Nijmegen.',
       oud:'In 1581 verklaarden de noordelijke gewesten zich onafhankelijk van Spanje. Gelre deed mee met de nieuwe Republiek. Het gewest was lang frontgebied. Spaanse soldaten plunderden vanuit Zutphen en Deventer het platteland. In 1591 veroverde prins Maurits Zutphen, Deventer en Nijmegen. Na het Twaalfjarig Bestand veroverde Frederik Hendrik in 1627 Groenlo. Gelderland werd volgebouwd met verdedigingswerken: tien steden kregen zware vestingwerken, en er kwamen tientallen schansen.'},
  vragen:['Tegen welk land vochten de Nederlanden in de Tachtigjarige Oorlog?|Spanje|Frankrijk|Engeland|Duitsland',
          'Wie veroverde in 1591 Zutphen en Nijmegen?|Prins Maurits|Karel de Grote|Napoleon|Willem III',
          'Welke stad veroverde Frederik Hendrik in 1627?|Groenlo|Arnhem|Amsterdam|Harderwijk',
          'Wat is een schans?|Een verdedigingswerk van aarde|Een soort boot|Een kerk|Een markt'],
  open:['Hoe heet de periode van 1609 tot 1621 waarin even niet werd gevochten?','Twaalfjarig Bestand','het Twaalfjarig Bestand','twaalfjarig bestand'],
  plek:{naam:'De vestingstad Groenlo',waar:'Groenlo, in de Achterhoek',let:'Loop over de wallen. Kijk of er een herdenking van het beleg is.'},
  doe:[['ab','Loop over de wal. Waarom ligt de stad hoger dan het land eromheen?'],['abc','Teken de vorm van de vesting van bovenaf.'],
       ['cd','Waarom was het erg om in een frontgebied te wonen?'],['de','Waarom bouwde men vestingen met punten (bastions)?'],['e','Hoe merk je in Gelderland nu nog dat het lang frontgebied was?']],
  klas:{voor:'Laat een kaart zien van het front in Gelderland rond 1600.',na:'Bouw met de klas een vesting van karton of zand.'}},
 {nr:13,titel:'Protestanten en katholieken',periode:'ca. 1570–1670',j:1579,g:'Jan van Nassau tekent als eerste de Unie van Utrecht',tv:5,
  kern:'de overgang van Gelderland naar het protestantse geloof en de katholieken die stiekem hun geloof bleven houden',
  hints:['Ik vertel over twee groepen christenen.','In de Republiek kreeg de protestantse kerk de macht.','Katholieke edelen hielden stiekem missen in hun huiskapel.'],
  les:{jong:'Vroeger waren bijna alle mensen hier katholiek. Daarna kwam een nieuw geloof: het protestantse. In Gelderland kregen de protestanten de macht. Katholieken mochten hun geloof niet meer openlijk vieren. Sommige rijke families hielden stiekem kerkdiensten in hun eigen huis.',
       oud:'De stadhouder van Gelre, Jan van Nassau, was een strenge calvinist. In 1579 zette hij als eerste zijn handtekening onder de Unie van Utrecht, het verbond tegen Spanje. In de jaren 1570 gingen de eerste Gelderse steden over op het nieuwe geloof. Later verboden de Staten van Gelre katholieke gebruiken. Katholieke bestuurders werden vervangen door protestanten. Veel adellijke families bleven wel katholiek. Zij hadden een kapel in huis, waar katholieken uit de buurt de mis konden bijwonen.'},
  vragen:['Welke stadhouder tekende als eerste de Unie van Utrecht?|Jan van Nassau|Willem III|Karel van Gelre|Maarten van Rossum',
          'Welk geloof kreeg in Gelderland de macht?|Het protestantse|Het katholieke|Het islamitische|Het joodse',
          'Waar konden katholieken de mis bijwonen?|In een huiskapel van een adellijke familie|In het stadhuis|Op de markt|In de kazerne',
          'Wat gebeurde er met katholieke bestuurders?|Ze werden vervangen door protestanten|Ze werden koning|Ze kregen meer macht|Er veranderde niets'],
  open:['Hoe heette het verbond uit 1579 dat Jan van Nassau als eerste tekende?','Unie van Utrecht','de Unie van Utrecht','unie van utrecht'],
  plek:{naam:'De Stevenskerk in Nijmegen',waar:'Sint Stevenskerkhof, in de binnenstad van Nijmegen',let:'Kijk vooraf of de kerk open is.'},
  doe:[['ab','Kijk rond in de kerk. Zie je beelden of is de kerk vrij leeg?'],['abc','Zoek een katholieke en een protestantse kerk in je buurt. Wat is het verschil?'],
       ['cd','Waarom mochten katholieken hun geloof niet meer openlijk vieren?'],['de','Waarom konden juist adellijke families een huiskapel houden?'],['e','Vrijheid van godsdienst staat nu in de Grondwet. Hoe was dat rond 1600?']],
  klas:{voor:'Bespreek wat de Reformatie was.',na:'Schrijf een dagboekfragment van een katholiek kind dat stiekem naar de mis gaat.'}}
];
})();

// ===== Regiocanon uitgewerkt: Canon van Rotterdam (canonvannederland.nl/nl/zuid-holland/rotterdam) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
// De vensters van deze canon hebben een eigen adres (/nl/page/<nummer>/<naam>); dat staat in url. Velden: zie g6-regio-alkmaar.js.
// Vensters 1 tot en met 26 staan hier, 27 tot en met 52 in g6b-regio-rotterdam-2.js.
(function(){
const R = REGIO['zuid-holland/rotterdam'];
const P = '/nl/page/';
// alle 52 vensters van de Canon van Rotterdam, in de volgorde van de canonsite (nummer = plaats in die volgorde)
R.vensters = [
 [1,'9700–5500 v.Chr.','Benen pijlpunten','295240/benen-pijlpunten'],[2,'ca. 5300 v.Chr.','Prehistorische boeren','295237/prehistorische-boeren'],
 [3,'ca. 150','Crematiegraf Hoogstraat','295234/crematiegraf-hoogstraat'],[4,'900–1150','Rotta','295231/rotta'],
 [5,'ca. 1250','Strijd tegen het water','295228/strijd-tegen-het-water'],[6,'13e eeuw','Weena','295198/weena'],
 [7,'ca. 1270','Punter','295195/punter'],[8,'1449','Laurenskerk','295188/laurenskerk'],
 [9,'1465–1490','Jonker Frans van Brederode','295181/jonker-frans-van-brederode'],[10,'ca. 1466–1536','Erasmus','295176/erasmus'],
 [11,'1511–1539','Anneke Jans','295173/anneke-jans'],[12,'ca. 1594','Verborgen muntschat','295170/verborgen-muntschat'],
 [13,'1549–1616','Johan van der Veeken','294550/johan-van-der-veeken'],[14,'1556–1626','Jan II van Waesberghe','294523/jan-ii-van-waesberghe'],
 [15,'1660–1665','Schielandshuis','294537/schielandshuis'],[16,'1583–1645','Hugo de Groot','294526/hugo-de-groot'],
 [17,'1577–1629','Piet Hein','294475/piet-hein'],[18,'1659–1722','Adriaen van der Werff','294505/adriaen-van-der-werff'],
 [19,'1694','Stadsplattegrond van De Vou en Romeyn de Hooghe','294488/stadsplattegrond-van-de-vou-en-romeyn-de-hooghe'],[20,'1670','De Leidse Sphaera','294472/de-leidse-sphaera'],
 [21,'1647–1706','Pierre Bayle','294463/pierre-bayle'],[22,'1754','De Willem en Carolina','294460/de-willem-en-carolina'],
 [23,'1763–1791','Stoomgemaal Blijdorpsche polder','293290/stoomgemaal-blijdorpsche-polder'],[24,'1800','Kraspoekol of de slavernij','293287/kraspoekol-of-de-slavernij'],
 [25,'1723–1798','Kaat Mossel','293280/kaat-mossel'],[26,'1811','Stadssleutels aangeboden bij bezoek Napoleon','293277/stadssleutels-aangeboden-bij-bezoek-napoleon'],
 [27,'1762–1834','Gijsbert Karel van Hogendorp','293271/gijsbert-karel-van-hoogendorp'],[28,'1823','Etablissement Fijenoord','293265/etablissement-fijenoord'],
 [29,'1806–1902','Goose van der Voo','293262/goose-van-der-voo'],[30,'1840–1853','Rotterdam Ladies Antislavery Committee','293257/rotterdam-ladies-antislavery-committee'],
 [31,'1853','Haveloze School','293247/haveloze-school'],[32,'1891–1913','Kunsthandel Oldenzeel','293244/kunsthandel-oldenzeel'],
 [33,'1847–1934','Maria Rutgers-Hoitsema','293241/maria-rutgers-hoitsema'],[34,'1914','Vluchten voor de grote oorlog','293238/vluchten-voor-de-grote-oorlog'],
 [35,'1931','Van Nellefabriek','293235/van-nellefabriek'],[36,'vanaf 1918','Chinatown Katendrecht','292812/chinatown-katendrecht'],
 [37,'1902–1980','Mohammad Hatta','292809/mohammad-hatta'],[38,'14 mei 1940','Bombardement','292806/bombardement'],
 [39,'1926–2019','Carry Ulreich','292803/carry-ulreich'],[40,'1903–1988','Lotte Stam-Beese','292799/lotte-stam-beese'],
 [41,'1945–1951','Lloydkade','292796/lloydkade'],[42,'1953','In den Rustwat','292793/in-den-rustwat'],
 [43,'1960','Euromast','292790/euromast'],[44,'1903–1986','Nancy Zeelenberg','292787/nancy-zeelenberg'],
 [45,'1972','Rellen in de Afrikaanderwijk','292784/rellen-in-de-afrikaanderwijk'],[46,'1944–2019','Jules Deelder','292781/jules-deelder'],
 [47,'1976','Het zwarte goud','292778/het-zwarte-goud'],[48,'vanaf 1984','Zomercarnaval','292775/zomercarnaval'],
 [49,'vanaf 1944','Riek Bakker','292771/riek-bakker'],[50,'1989','Gabber','292759/gabber'],
 [51,'1948–2002','Pim Fortuyn','292763/pim-fortuyn'],[52,'vanaf 1270','Rotterdamgevoel','292756/rotterdamgevoel']
].map(([nr,periode,titel,u])=>({nr,periode,titel,url:P+u}));
R.kort = 'Rotterdam';
R.intro = 'Rotterdam begon als een dorp bij een dam in de Rotte en groeide uit tot een van de grootste havens van de wereld. De stad werd in 1940 bijna helemaal verwoest en daarna opnieuw opgebouwd. Het is een stad van nieuwkomers, van handel en van moderne gebouwen. Alle tweeënvijftig vensters van de canon zijn hier uitgewerkt.';
R.uitgewerkt = [
 {nr:1,titel:'Benen pijlpunten',periode:'9700–5500 v.Chr.',j:-8000,g:'Jagers trekken door Doggerland, het land waar nu de Noordzee is',tv:1,
  kern:'de jagers en verzamelaars uit de middensteentijd, van wie op de Maasvlakte pijlpunten van been zijn gevonden',
  hints:['Ik ben gemaakt van bot of gewei, met weerhaken.','Zand van de bodem van de Noordzee bracht mij naar de Maasvlakte.','Jagers schoten mij af op herten en ander wild.'],
  les:{jong:'Heel lang geleden lag er nog geen Noordzee. Je kon van Rotterdam naar Engeland lopen. Mensen trokken rond en jaagden op dieren. Hun pijlen maakten ze van bot of gewei. Zulke pijlpunten zijn gevonden op de Maasvlakte, in zand dat van de bodem van de zee kwam.',
       oud:'Na de laatste ijstijd lag tussen Nederland en Engeland een groot laagland: Doggerland. Jagers en verzamelaars trokken er rond. Ze jaagden met pijlen en speren met punten van bot of gewei, soms met weerhaken. Tussen ongeveer 9000 en 6000 voor Christus liep Doggerland langzaam onder water en ontstond de Noordzee. Bij de aanleg van de Maasvlakte werd zand van de zeebodem opgespoten. Daarin zaten werktuigen en botten van dieren uit die tijd. In de Beverwaard vonden archeologen drie kuilen met resten van verbrande doden, ongeveer negenduizend jaar oud.'},
  vragen:['Hoe heet het land dat vroeger lag waar nu de Noordzee is?|Doggerland|Batavia|Holland|Zeeland',
          'Waarvan maakten de jagers deze pijlpunten?|Van bot of gewei|Van ijzer|Van brons|Van plastic',
          'Hoe kwamen de pijlpunten op de Maasvlakte terecht?|Met zand dat van de zeebodem werd opgespoten|Ze vielen uit een vliegtuig|Een museum heeft ze daar begraven|Romeinse soldaten lieten ze liggen',
          'Hoe leefden de mensen in deze tijd?|Ze trokken rond als jagers en verzamelaars|Ze woonden in grote steden|Ze werkten in fabrieken|Ze waren boeren met koeien'],
  open:['Hoe heet het land waar nu de Noordzee ligt? Het begint met Dogger…','Doggerland','dogger land'],
  plek:{naam:'Natuurhistorisch Museum Rotterdam',waar:'Westzeedijk 345, in Het Park bij de Euromast',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in het museum botten van dieren die vroeger hier leefden. Welk dier is het grootst?'],['abc','Stel je voor: je moet een pijl maken zonder metaal. Wat zou je gebruiken?'],
       ['cd','Waarom vind je deze oude spullen juist op de Maasvlakte?'],['de','Doggerland liep onder water. Wat zegt dat over het klimaat toen? Vergelijk het met nu.'],['e','Hoe kunnen archeologen weten hoe oud een pijlpunt van bot is? Zoek uit hoe dateren met koolstof werkt.']],
  klas:{voor:'Laat een kaart zien van Doggerland en van de Noordzee nu.',na:'Maak een tijdlijn van de prehistorie: jagers, boeren, metaal.'}},
 {nr:2,titel:'Prehistorische boeren',periode:'ca. 5300 v.Chr.',j:-5300,g:'De eerste boeren komen naar het zuiden van Nederland',tv:1,
  kern:'de eerste boeren in de streek, die huizen bouwden, potten bakten en vee hielden',
  hints:['Ik kwam rond 5300 voor Christus naar het zuiden van Nederland.','Ik bouwde lange huizen waar ook mijn koeien in stonden.','Bij Terbregge vond men later een kano van negen meter.'],
  les:{jong:'Na de jagers kwamen de eerste boeren. Zij bleven op één plek wonen. Ze bouwden lange huizen van hout. De koeien woonden onder hetzelfde dak. Ze maakten potten van klei. Bij de Rotte is een lange kano gevonden, uit één boom.',
       oud:'Rond 5300 voor Christus kwamen de eerste boeren naar het zuiden van Nederland. Ze brachten landbouw, aardewerk en vaste huizen mee. De jagers en verzamelaars namen die manier van leven langzaam over. In de bronstijd werd het land natter en woonden er minder mensen. In de ijzertijd kwamen er weer meer boerderijen. Boeren woonden met hun vee in lange houten huizen en wonnen zout uit zeewater om te ruilen. Bij Terbregge, aan de Rotte, is een eikenhouten kano van negen meter gevonden.'},
  vragen:['Wat was er nieuw aan de eerste boeren?|Ze bleven op één plek wonen en verbouwden voedsel|Ze trokken steeds rond|Ze bouwden kastelen|Ze reden in karren met paarden',
          'Waar stonden de koeien in de ijzertijd?|In hetzelfde lange huis als de boer|In een stenen stal in de stad|Buiten in de sneeuw|Op een schip',
          'Wat werd er bij Terbregge aan de Rotte gevonden?|Een kano van negen meter|Een Romeins zwaard|Een ridderhelm|Een stoommachine',
          'Wat haalden boeren in de ijzertijd uit zeewater?|Zout|Olie|Goud|Suiker'],
  open:['Welk vervoermiddel van negen meter werd bij Terbregge gevonden?','kano','een kano','boomstamkano'],
  plek:{naam:'De Rotte bij Terbregge',waar:'Terbregge, aan de noordoostkant van Rotterdam, langs het fietspad aan de Rotte',let:'Blijf van de waterkant af en let op fietsers.'},
  doe:[['ab','Kijk naar het water van de Rotte. Hoe zou jij hier met een kano varen?'],['abc','Zoek een boom die dik genoeg is voor een kano. Hoeveel kinderen passen eromheen?'],
       ['cd','Waarom woonden boeren graag dicht bij een rivier?'],['de','Noem drie dingen die veranderden toen mensen boer werden in plaats van jager.'],['e','Boeren maakten het land natter of droger. Hoe veranderden mensen het landschap hier al in de prehistorie?']],
  klas:{voor:'Bespreek het verschil tussen jagers en boeren.',na:'Bouw met de klas een maquette van een boerderij uit de ijzertijd.'}},
 {nr:3,titel:'Crematiegraf Hoogstraat',periode:'ca. 150',j:150,g:'Een familie wordt begraven op de plek waar nu de Hoogstraat ligt',tv:2,
  kern:'een graf uit de Romeinse tijd onder de Hoogstraat, met de as van een man, een vrouw en twee kinderen',
  hints:['Ik lag ongeveer negen meter diep.','In mij zat de as van vier mensen: een man, een vrouw en twee kinderen.','Er lagen ook potten, een bronzen speld en schoenen bij.'],
  les:{jong:'Onder de Hoogstraat in Rotterdam is een heel oud graf gevonden. Het is bijna tweeduizend jaar oud. Er lag de as van een vader, een moeder en twee kinderen in. Er lagen ook potten en schoenen bij. Die spullen lijken op spullen van de Romeinen.',
       oud:'Rond het begin van onze jaartelling veroverden de Romeinen het zuiden van Nederland. De Rijn werd de grens van hun rijk. Rond het jaar 150 werd op de plek van de huidige Hoogstraat een familie begraven: een man, een vrouw en twee kinderen. Ze waren gecremeerd. In het graf, zo’n negen meter diep, lagen potten in Romeinse stijl, een bronzen mantelspeld en schoenen. Dat laat zien dat deze mensen onder Romeinse invloed leefden. In de derde eeuw werd het land natter en verlieten de mensen hun boerderijen.'},
  vragen:['Wie lagen er in het graf onder de Hoogstraat?|Een man, een vrouw en twee kinderen|Een Romeinse keizer|Een ridder met zijn paard|Een groep vissers',
          'Welke rivier was de grens van het Romeinse Rijk in Nederland?|De Rijn|De Rotte|De Schie|De Amstel',
          'Wat laat dit graf zien?|Dat deze mensen onder Romeinse invloed leefden|Dat Rotterdam al een grote stad was|Dat er toen al een haven was|Dat de Vikingen hier woonden',
          'Waarom verlieten mensen in de derde eeuw hun boerderijen?|Het land werd natter|Er kwam een vulkaan|Ze gingen in fabrieken werken|Er kwam een snelweg'],
  open:['Wat lag er in het graf, naast de potten en de speld? Iemand droeg ze aan zijn voeten.','schoenen','sandalen','schoen'],
  plek:{naam:'De Tijdtrap in de Markthal',waar:'Markthal, Dominee Jan Scharpstraat, bij station Blaak',let:'Het is druk in de Markthal: spreek een plek af om elkaar te vinden.'},
  doe:[['ab','Zoek de oudste spullen op de Tijdtrap. Wat herken je?'],['abc','Tel hoeveel treden er zijn. Hoe ouder, hoe dieper. Waarom?'],
       ['cd','Waarom liggen heel oude dingen meestal dieper in de grond?'],['de','Wat kun je uit grafgiften leren over hoe mensen leefden?'],['e','Hoe gaan archeologen netjes om met een graf? Bespreek wat respect voor de doden betekent bij opgravingen.']],
  klas:{voor:'Laat een kaart zien van het Romeinse Rijk met de Rijn als grens.',na:'Maak een doorsnede van de grond onder de Hoogstraat: wat ligt waar?'}},
 {nr:4,titel:'Rotta',periode:'900–1150',j:1028,g:'Een kerk in het dorp Rotta wordt in een oorkonde genoemd',tv:4,
  kern:'het dorp Rotta aan de monding van de Rotte, dat rond 1150 onder water liep',
  hints:['Ik was een dorp met boerderijen op terpen.','In 1028 wordt mijn kerk al genoemd.','Rond 1150 liep ik onder water en vertrokken de mensen.'],
  les:{jong:'Lang geleden lag er een dorpje bij de Rotte. Het heette Rotta. De boerderijen stonden op hoge bulten, zodat ze droog bleven. De mensen groeven sloten om het land droog te maken. Maar de grond zakte. Toen liep het dorp onder water en gingen de mensen weg.',
       oud:'Rond het jaar 900 vestigden mensen zich bij de monding van de Rotte in de Maas. Het dorp heette Rotta. De boerderijen stonden op terpen. In een oorkonde van 1028 wordt een kerk in Rotta genoemd. De boeren groeven lange sloten in het veen om het droog te maken. Daardoor klonk de grond in en werd het land lager en natter. Rond 1150 overstroomde het dorp en vertrokken de bewoners. Er werd ook handel gedreven: archeologen vonden spullen uit Keulen en de Eifel.'},
  vragen:['Hoe heette het dorp bij de monding van de Rotte?|Rotta|Rotterdam|Rozenburg|Ridderkerk',
          'Waarom stonden de boerderijen op terpen?|Om droog te blijven bij hoog water|Om de vijand beter te zien|Omdat het mooier was|Om dichter bij de zon te zijn',
          'Wat gebeurde er met de grond toen boeren sloten groeven?|De grond zakte en werd natter|De grond werd harder|Er kwam goud boven|Er groeiden bossen',
          'Wat gebeurde er rond 1150 met Rotta?|Het dorp overstroomde en de mensen vertrokken|Het werd een grote stad|Het kreeg een kasteel|Het werd verkocht aan Keulen'],
  open:['Hoe heten de hoge bulten waarop de boerderijen van Rotta stonden?','terpen','terp','woonheuvels'],
  plek:{naam:'De Rottekade',waar:'Langs de Rotte, tussen de Noordsingel en de Crooswijksebrug',let:'Een kade zonder hek: blijf bij elkaar en loop niet langs de rand.'},
  doe:[['ab','Kijk naar het water van de Rotte. Waar komt het vandaan, en waar gaat het heen?'],['abc','Teken een boerderij op een terp, met het water eromheen.'],
       ['cd','Rotterdam is genoemd naar de Rotte. Zoek nog een stad die naar een rivier heet.'],['de','Leg uit waarom het droogmaken van veen het land juist natter maakte.'],['e','Dit probleem bestaat nog steeds: veengrond zakt. Zoek uit wat Nederland er nu tegen doet.']],
  klas:{voor:'Laat zien wat een terp is, met een foto uit Friesland of Groningen.',na:'Doe een proef: zet een spons in een bak water en druk hem in. Wat gebeurt er met de hoogte?'}},
 {nr:5,titel:'Strijd tegen het water',periode:'ca. 1250',j:1273,g:'Het Hoogheemraadschap van Schieland wordt opgericht',tv:4,
  kern:'hoe dijken, een dam en sluizen het land beschermden en Rotterdam lieten ontstaan',
  hints:['Ik werd rond 1250 langs de Maas aangelegd.','Bij de Rotte zat in mij nog een gat.','Mijn naam is de Schielands Hoge Zeedijk.'],
  les:{jong:'Na de overstroming wilden de mensen het water tegenhouden. Ze bouwden een dijk langs de rivier. In de Rotte maakten ze een dam. In de dam zaten deuren voor het water: sluizen. Op de dam bouwden mensen huizen. Zo begon Rotterdam.',
       oud:'Na de overstroming van Rotta bouwden boeren dijken en polders. Rond 1250 was de Schielands Hoge Zeedijk langs de Maas klaar. Bij de monding van de Rotte zat nog een opening. Die werd gedicht met een dam van ongeveer vierhonderd meter, die onder de huidige Hoogstraat ligt. In de dam zaten sluizen: bij eb gingen ze open, zodat het polderwater weg kon, bij vloed bleven ze dicht. Op de dam verrezen huizen. Zo ontstond het dorp Rotterdam. In 1273 werd het Hoogheemraadschap van Schieland opgericht om het water te beheren.'},
  vragen:['Waar komt de naam Rotterdam vandaan?|Van de dam in de Rotte|Van een rotte appel|Van een graaf die Rotter heette|Van de rotsen langs de Maas',
          'Wanneer gingen de sluizen in de dam open?|Bij eb, als het water in de rivier laag stond|Bij vloed, als het water hoog stond|Alleen op zondag|Nooit',
          'Welke straat ligt op de oude dam?|De Hoogstraat|De Lijnbaan|De Coolsingel|Het Weena',
          'Wat doet een hoogheemraadschap?|Het zorgt voor het water, de dijken en de polders|Het bouwt kerken|Het regelt de markt|Het leidt soldaten op'],
  open:['Hoe heten de deuren in een dam die het water doorlaten of tegenhouden?','sluizen','sluis','sluisdeuren'],
  plek:{naam:'De Hoogstraat',waar:'In het centrum, tussen de Binnenrotte en het Schielandshuis',let:'Een winkelstraat: blijf bij elkaar.'},
  doe:[['ab','Loop over de Hoogstraat. Hier lag vroeger een dam in het water. Kun je dat nog zien?'],['abc','Zoek een bordje of een straatnaam met het woord dam of dijk erin.'],
       ['cd','Teken hoe een sluis werkt bij eb en bij vloed.'],['de','Waarom groeide er juist op een dam een dorp?'],['e','Waterschappen zijn de oudste bestuurders van Nederland. Waarom waren ze zo belangrijk, en zijn ze dat nog?']],
  klas:{voor:'Leg eb en vloed uit met een tekening van de rivier.',na:'Bouw met zand en water in een bak een dam met een sluis.'}},
 {nr:6,titel:'Weena',periode:'13e eeuw',j:1333,g:'Dirk de Visser bouwt kasteel Bulgersteijn',tv:4,
  kern:'de kastelen rond Rotterdam in de middeleeuwen, zoals de Hof van Weena, waar de straat het Weena naar heet',
  hints:['Ik was een stenen toren op de dijk.','De familie Bokel bouwde mij in de dertiende eeuw.','Een drukke straat bij Rotterdam Centraal draagt nu mijn naam.'],
  les:{jong:'Rond Rotterdam stonden vroeger veel kastelen. Er woonden heren in die het land beheerden voor de graaf. Een van die kastelen heette de Hof van Weena. Nu staat het er niet meer. Maar een straat bij het station heet nog steeds het Weena.',
       oud:'In de middeleeuwen stonden er in de streek rond de Maasmond ongeveer vierenveertig kastelen. De eerste waren van hout, vanaf ongeveer 1200 bouwde men stenen torens. De heren hielden hun land in leen van de graaf van Holland en inden pacht van boeren en vissers. De familie Bokel bouwde in de dertiende eeuw de Hof van Weena, een toren op de dijk. De straat het Weena is ernaar genoemd. In 1333 bouwde Dirk de Visser kasteel Bulgersteijn. Bijna alle kastelen verdwenen voor 1500 door overstromingen, oorlog of verval. In Hillegersberg staat nog een ruïne: Huis ten Bergh.'},
  vragen:['Naar welk kasteel is de straat het Weena genoemd?|De Hof van Weena|Slot Loevestein|Het Muiderslot|Kasteel Torenburg',
          'Van wie hielden de heren hun land in leen?|Van de graaf van Holland|Van de paus|Van de Romeinen|Van de VOC',
          'Waarom verdwenen bijna alle kastelen?|Door overstromingen, oorlog en verval|Ze werden naar Engeland verhuisd|Ze zijn nooit gebouwd|Ze werden museum',
          'Van welk kasteel kun je in Hillegersberg nog een ruïne zien?|Huis ten Bergh|Kasteel Bulgersteijn|De Hof van Weena|De Burcht van Leiden'],
  open:['Welke straat bij Rotterdam Centraal is genoemd naar de Hof van …?','Weena','het Weena'],
  plek:{naam:'Ruïne Huis ten Bergh',waar:'Kerkstraat in Hillegersberg, bij de Bergse Dorpsstraat',let:'Een rustige plek: blijf op de paden.'},
  doe:[['ab','Loop om de ruïne heen. Hoe hoog was de toren volgens jou?'],['abc','Teken de toren zoals hij er vroeger uitzag.'],
       ['cd','Waarom bouwden heren hun kasteel graag op een dijk of een heuvel?'],['de','Hoe kon een heer met een toren de boeren in de omgeving laten betalen?'],['e','Welke resten van middeleeuwse kastelen zijn er in jouw buurt? Zoek op wat ervan over is en waarom.']],
  klas:{voor:'Bespreek wat leenheren en horigen waren.',na:'Zoek op de kaart drie straatnamen die naar een kasteel verwijzen.'}},
 {nr:7,titel:'Punter',periode:'ca. 1270',j:1270,g:'In de Rotte wordt een dam gelegd',tv:4,
  kern:'een houten bootje uit de dam in de Rotte, dat laat zien wanneer Rotterdam ontstond',
  hints:['Ik ben een plat bootje van zes meter.','Ik zat diep in de oude dam en werd in 1991 gevonden.','Aan de jaarringen van mijn hout kun je zien hoe oud ik ben.'],
  les:{jong:'In 1991 werd er een tunnel gebouwd onder Rotterdam. Diep in de grond vonden de bouwers een oud bootje. Het was een punter: een plat houten bootje. Het zat in de oude dam in de Rotte. Zo weten we hoe oud de dam is.',
       oud:'Bij de bouw van de Willemsspoortunnel in 1991 vonden bouwvakkers op ongeveer tien meter diepte een houten punter van zes meter: een bootje met een platte bodem. Het was gebruikt als vulling van de dam in de Rotte. Aan de jaarringen van het hout zagen onderzoekers dat de bomen tussen 1261 en 1277 waren gekapt. Zo weten we dat de dam rond 1270 is gelegd. Daarom is de punter het symbool van het ontstaan van Rotterdam. Je kunt hem zien in het Maritiem Museum.'},
  vragen:['Wat is een punter?|Een houten bootje met een platte bodem|Een soort vis|Een kanon|Een munt',
          'Hoe werd de punter gevonden?|Bij de bouw van een spoortunnel in 1991|Door een visser in de Maas|Op zolder in een oud huis|Bij het graven van een zwembad',
          'Hoe weten we hoe oud het hout van de punter is?|Aan de jaarringen|Aan de kleur van de verf|Er stond een datum op|Aan de geur',
          'Waarom is de punter het symbool van het ontstaan van Rotterdam?|Hij laat zien wanneer de dam in de Rotte werd gelegd|Hij was van de eerste burgemeester|Hij won een wedstrijd|Hij staat op het stadswapen'],
  open:['Waaraan kun je in hout zien hoe oud een boom was? Aan de …','jaarringen','jaarring','de jaarringen'],
  plek:{naam:'Maritiem Museum Rotterdam',waar:'Leuvehaven 1',let:'Kijk vooraf op de site van het museum of de punter te zien is.'},
  doe:[['ab','Zoek de punter. Hoeveel kinderen passen erin, denk je?'],['abc','Zoek in het museum andere oude boten. Welke lijkt het meest op de punter?'],
       ['cd','Waarom gebruikten de bouwers van de dam een oude boot als vulling?'],['de','Leg uit hoe onderzoekers met jaarringen een jaartal vinden.'],['e','Is één houten boot genoeg bewijs voor het jaar waarin een stad ontstaat? Welke andere bronnen zou je willen hebben?']],
  klas:{voor:'Laat een doorgezaagde boomstam zien en tel de jaarringen.',na:'Maak een tijdlijn van 1261 tot 1277 en zet de dam erop.'}},
 {nr:8,titel:'Laurenskerk',periode:'1449',j:1449,g:'De eerste steen van de Laurenskerk wordt gelegd',tv:4,
  kern:'de grote kerk van Rotterdam, waarvan de eerste steen in 1449 werd gelegd en die in 1940 zwaar beschadigd raakte',
  hints:['Mijn eerste steen werd gelegd in 1449.','In 1604 stond in een hoek van mij de eerste openbare bibliotheek van de stad.','In mei 1940 brandde ik uit, maar ik bleef staan.'],
  les:{jong:'De Laurenskerk is de oudste grote kerk van Rotterdam. Het bouwen duurde heel lang. In de oorlog brandde de kerk bijna helemaal uit. Daarna is hij weer opgeknapt. Hij is een van de weinige oude gebouwen in het centrum.',
       oud:'Rond 1300 stond er al een houten kerk. In 1449 werd de eerste steen gelegd van de grote stenen Sint-Laurenskerk. De bouw duurde bijna tweehonderd jaar. In 1604 kwam in een nis van de kerk de eerste openbare bibliotheek van Rotterdam. De boeken lagen aan kettingen, zodat niemand ze kon stelen. Bij het bombardement van 14 mei 1940 brandde de kerk uit. De muren en de toren bleven staan. Na de oorlog is de kerk hersteld; in 1968 was dat klaar. Het is een van de weinige middeleeuwse gebouwen in het centrum.'},
  vragen:['In welk jaar werd de eerste steen van de Laurenskerk gelegd?|1449|1940|1270|1872',
          'Waarom lagen de boeken in de bibliotheek van de kerk aan kettingen?|Zodat niemand ze kon stelen|Omdat ze te zwaar waren|Om ze droog te houden|Omdat ze van de koning waren',
          'Wat gebeurde er met de kerk op 14 mei 1940?|Hij brandde uit bij het bombardement|Hij werd verkocht|Hij werd naar Delft verplaatst|Hij kreeg een nieuwe toren',
          'Waarom is de Laurenskerk bijzonder in het centrum van Rotterdam?|Het is een van de weinige middeleeuwse gebouwen die er nog staan|Het is het hoogste gebouw|Het is het nieuwste gebouw|Er woont de burgemeester'],
  open:['Naar welke heilige is de grote kerk van Rotterdam genoemd?','Laurens','Sint Laurens','Sint-Laurens','Laurentius'],
  plek:{naam:'De Laurenskerk',waar:'Grotekerkplein 27',let:'Een kerk: rustig zijn. Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Kijk omhoog in de kerk. Hoe hoog is het plafond? Fluister en luister naar de echo.'],['abc','Zoek een foto van de kerk na het bombardement. Wat is er nu anders?'],
       ['cd','Zoek de nieuwe en de oude stenen. Waar zie je dat de kerk is hersteld?'],['de','Waarom besloot de stad na de oorlog deze kerk te herstellen, terwijl veel andere gebouwen werden afgebroken?'],['e','Een kerk als bibliotheek: wat zegt dat over de rol van de kerk in de stad rond 1600?']],
  klas:{voor:'Laat foto’s zien van de Laurenskerk in 1940 en nu.',na:'Schrijf een kort verhaal: de kerk vertelt wat hij in bijna zeshonderd jaar heeft gezien.'}},
 {nr:9,titel:'Jonker Frans van Brederode',periode:'1465–1490',j:1488,g:'Jonker Frans van Brederode verovert Rotterdam',tv:4,
  kern:'de jonge edelman die in 1488 Rotterdam veroverde in de strijd tussen de Hoeken en de Kabeljauwen',
  hints:['Ik was de leider van de Hoeken.','Op een koude novembernacht in 1488 trok ik met mijn soldaten over de bevroren grachten.','Ik hield Rotterdam ongeveer zeven maanden bezet.'],
  les:{jong:'Lang geleden was er ruzie in Holland. Twee groepen vochten om de macht: de Hoeken en de Kabeljauwen. Jonker Frans van Brederode was de baas van de Hoeken. In de winter liepen zijn soldaten over het ijs van de grachten de stad in. Ze bleven maanden in Rotterdam.',
       oud:'In de vijftiende eeuw vochten in Holland twee partijen om de macht: de Hoeken en de Kabeljauwen. Rotterdam was een Kabeljauwse stad. De jonge edelman Frans van Brederode leidde de Hoeken. Op 19 november 1488 trok hij met ongeveer 850 man over de bevroren grachten en via de Schiedamse Poort de stad in. Hij hield Rotterdam ongeveer zeven maanden bezet. Er ontstond voedseltekort. Daarna gaf hij de stad terug en mocht hij vertrekken. In 1490 raakte hij zwaargewond bij Brouwershaven en stierf hij in gevangenschap.'},
  vragen:['Welke twee partijen vochten in Holland om de macht?|De Hoeken en de Kabeljauwen|De Romeinen en de Bataven|De patriotten en de prinsgezinden|De geuzen en de Spanjaarden',
          'Hoe kwamen de soldaten van Brederode de stad in?|Over de bevroren grachten|Met een tunnel onder de Maas|Met een vliegtuig|Met de trein',
          'Hoe lang hield Brederode Rotterdam bezet?|Ongeveer zeven maanden|Eén dag|Tien jaar|Honderd jaar',
          'Welke partij leidde Frans van Brederode?|De Hoeken|De Kabeljauwen|De patriotten|De Oranjegezinden'],
  open:['Rotterdam was een stad van de Kabeljauwen. Hoe heette de andere partij?','Hoeken','de Hoeken','hoekse'],
  plek:{naam:'De Coolsingel',waar:'Van het Hofplein tot de Blaak, langs het stadhuis',let:'Een drukke straat met trams: steek alleen over bij een oversteekplaats.'},
  doe:[['ab','De Coolsingel was vroeger een gracht om de stad. Zie je nog water? Waar zou het gebleven zijn?'],['abc','Teken hoe soldaten over het ijs van een gracht lopen.'],
       ['cd','Waarom was een bevroren gracht gevaarlijk voor een stad?'],['de','Waarom ontstond er voedseltekort toen de stad bezet was?'],['e','De Hoekse en Kabeljauwse twisten duurden ruim honderd jaar. Waar ging de strijd eigenlijk om?']],
  klas:{voor:'Laat een kaart zien van Rotterdam rond 1500 met de grachten.',na:'Schrijf een dagboek van een Rotterdammer in de winter van 1488.'}},
 {nr:10,titel:'Erasmus',periode:'ca. 1466–1536',j:1509,g:'Erasmus schrijft zijn beroemde boek Lof der zotheid',tv:5,
  kern:'de beroemde geleerde die in Rotterdam werd geboren en zijn naam gaf aan een universiteit, een brug en een ziekenhuis',
  hints:['Ik werd tussen 1466 en 1469 geboren, vlak bij de Laurenskerk.','Ik schreef Lof der zotheid.','Mijn bronzen beeld bij de Laurenskerk is het oudste bronzen standbeeld van Nederland.'],
  les:{jong:'Erasmus werd lang geleden in Rotterdam geboren. Hij werd een heel slimme man en schreef veel boeken. Hij reisde door heel Europa. Hij vond dat mensen goed na moesten denken. Rotterdam is trots op hem: een brug, een universiteit en een ziekenhuis heten naar hem.',
       oud:'Erasmus werd tussen 1466 en 1469 in Rotterdam geboren, als zoon van een priester. Hij ging naar school in onder andere Deventer en studeerde theologie in Parijs. Hij woonde maar een paar jaar in Rotterdam, maar werd beroemd in heel Europa. In 1509 schreef hij Lof der zotheid, een grappig boek waarin hij de fouten van de kerk en de machtigen bespotte. Hij wilde dat mensen zelf goed nadachten. In 1622 kreeg hij een bronzen beeld, gemaakt door Hendrick de Keyser. Het staat nu bij de Laurenskerk. De Erasmusbrug, de Erasmus Universiteit en het Erasmus MC zijn naar hem genoemd.'},
  vragen:['Welk beroemd boek schreef Erasmus?|Lof der zotheid|Het Achterhuis|Max Havelaar|Pietje Bell',
          'Wat bespotte Erasmus in zijn boek?|De fouten van de kerk en de machtigen|Het voetbal|De Romeinen|De stoommachine',
          'Welke van deze vier is niet naar Erasmus genoemd?|De Euromast|Een brug over de Maas|Een universiteit|Een ziekenhuis',
          'Wie maakte het bronzen beeld van Erasmus?|Hendrick de Keyser|Rembrandt|Vincent van Gogh|Ossip Zadkine'],
  open:['Welke beroemde geleerde werd in Rotterdam geboren en schreef Lof der zotheid?','Erasmus','Desiderius Erasmus','Erasmus van Rotterdam'],
  plek:{naam:'Het beeld van Erasmus',waar:'Grotekerkplein, naast de Laurenskerk',let:'Een open plein: blijf bij elkaar.'},
  doe:[['ab','Zoek het beeld. Wat heeft Erasmus in zijn handen?'],['abc','Tel hoeveel dingen je in Rotterdam ziet die naar Erasmus zijn genoemd.'],
       ['cd','Waarom zou een stad een brug naar een geleerde noemen, en niet naar een koning?'],['de','Erasmus woonde maar kort in Rotterdam. Waarom is de stad toch zo trots op hem?'],['e','Erasmus wilde dat mensen zelf nadachten. Waarom was dat rond 1500 een gevaarlijk idee?']],
  klas:{voor:'Laat zien waar Erasmus in Europa woonde en reisde.',na:'Schrijf een grappige tekst waarin je, net als Erasmus, iets van nu op de hak neemt.'}},
 {nr:11,titel:'Anneke Jans',periode:'1511–1539',j:1539,g:'Anneke Jans wordt om haar geloof ter dood gebracht',tv:5,
  kern:'een jonge vrouw die als wederdoper om haar geloof werd gedood en haar zoontje aan een bakkersknecht gaf',
  hints:['Ik was wederdoper, en dat geloof was verboden.','Ik werd gearresteerd toen ik op een boot naar Delft wilde stappen.','Vlak voor mijn dood gaf ik mijn zoontje aan een bakkersknecht.'],
  les:{jong:'Anneke Jans had een ander geloof dan de meeste mensen. Dat mocht toen niet. Ze werd opgepakt en gestraft. Ze had een zoontje van één jaar. Ze vroeg een bakker om voor hem te zorgen. Dat deed hij. Het jongetje groeide later op tot een belangrijke man in de stad.',
       oud:'In de zestiende eeuw volgden sommige Rotterdammers een nieuw geloof: dat van de wederdopers. Zij doopten alleen volwassenen. Het geloof was verboden en vanaf 1535 stond er de doodstraf op. Anneke Jans was een van hen. Op 27 december 1538 werd ze gearresteerd toen ze naar Delft wilde varen. Een maand later werd ze bij de Delftse Poort ter dood gebracht. Vlak daarvoor gaf ze haar zoontje van één jaar aan een bakkersknecht. Die zorgde voor hem. De jongen, Esaias, werd later een bestuurder van de stad. Rond 1570 was ongeveer een op de tien Rotterdammers doopsgezind.'},
  vragen:['Waarom werd Anneke Jans gestraft?|Om haar geloof, dat toen verboden was|Omdat ze had gestolen|Omdat ze de dijk had beschadigd|Omdat ze geen belasting betaalde',
          'Aan wie gaf Anneke Jans haar zoontje?|Aan een bakkersknecht|Aan de burgemeester|Aan de koning|Aan een visser uit Delft',
          'Wat was bijzonder aan de doop bij de wederdopers?|Ze doopten alleen volwassenen|Ze doopten alleen honden|Ze doopten in de zee|Ze doopten niemand',
          'Wat werd haar zoon Esaias later?|Een bestuurder van de stad|Een zeerover|Een schilder in Parijs|Een Spaanse soldaat'],
  open:['Anneke Jans hoorde bij een verboden geloofsgroep die alleen volwassenen doopte. Hoe noemen we die mensen?','wederdopers','wederdoper','doopsgezinden','anabaptisten'],
  plek:{naam:'Het Hofplein',waar:'Hofplein, waar vroeger de Delftse Poort stond',let:'Een druk verkeersplein: blijf op de stoep en steek over bij de lichten.'},
  doe:[['ab','Kijk rond op het plein. Hier stond vroeger een grote stadspoort. Waar zou die gestaan hebben?'],['abc','Bedenk wat jij aan een bakker zou vragen als je een klein kind moest achterlaten.'],
       ['cd','Waarom mocht je vroeger niet zelf kiezen wat je geloofde?'],['de','Rond 1570 was een op de tien Rotterdammers doopsgezind. Wat was er in dertig jaar veranderd?'],['e','Godsdienstvrijheid staat nu in de Grondwet. Zoek het artikel op en leg uit wat het betekent.']],
  klas:{voor:'Bespreek wat godsdienstvrijheid is en waarom die er vroeger niet was.',na:'Maak een poster over vrijheid van godsdienst toen en nu.'}},
 {nr:12,titel:'Verborgen muntschat',periode:'ca. 1594',j:1594,g:'Iemand verstopt een schoen met zilveren munten',tv:5,
  kern:'een leren schoen vol zilveren munten uit de tijd van de Tachtigjarige Oorlog, gevonden in 2013',
  hints:['Ik ben een leren schoen.','In mij zaten 482 zilveren munten.','Archeologen vonden mij in 2013 bij het Timmerhuis.'],
  les:{jong:'In 2013 vonden archeologen een oude leren schoen in de grond. In de schoen zaten bijna vijfhonderd zilveren munten! Iemand had ze lang geleden verstopt. Waarom? Dat weten we niet. Misschien was het oorlog en was de eigenaar bang.',
       oud:'In 2013 vonden archeologen op de bouwplaats van het Timmerhuis een leren schoen met 482 zilveren munten. De munten waren geslagen tussen 1472 en 1592. De schat moet dus in 1594 of kort daarna zijn verstopt. Het was samen zo’n vijftig gulden waard: ongeveer twee maanden loon van een vakman. Het was de tijd van de Tachtigjarige Oorlog. In 1572 hadden Spaanse soldaten in Rotterdam ongeveer veertig mensen gedood. Een verhaal zegt dat mensen zich toen verstopten in een huis aan de Grotemarkt, maar dat is een legende. Wie de schoen verstopte, weten we niet.'},
  vragen:['Waarin zaten de zilveren munten verstopt?|In een leren schoen|In een ijzeren kist|In een pot met honing|In een boek',
          'Hoe weten we dat de schat na 1592 is verstopt?|De jongste munt is uit 1592|Er zat een briefje bij|Het stond in de krant|De schoen had een datum',
          'Hoeveel was de schat ongeveer waard?|Ongeveer twee maanden loon van een vakman|Een heel schip|Eén brood|Een kasteel',
          'In welke oorlog werd de schat verstopt?|De Tachtigjarige Oorlog|De Tweede Wereldoorlog|De Honderdjarige Oorlog|De Koude Oorlog'],
  open:['Van welk metaal waren de munten in de schoen?','zilver','van zilver','zilveren'],
  plek:{naam:'Het Timmerhuis',waar:'Halvemaanpassage, tussen het stadhuis en het Haagseveer',let:'Een kantoor- en woongebouw: kijk van buiten en in de openbare passage.'},
  doe:[['ab','Als jij iets kostbaars moest verstoppen, waar zou je het dan doen?'],['abc','Tel tot 482. Hoe lang duurt dat? Zo veel munten zaten in de schoen.'],
       ['cd','Waarom haalde de eigenaar de schat nooit meer op? Bedenk twee redenen.'],['de','Hoe kun je met de jaartallen op munten bepalen wanneer een schat is verstopt?'],['e','Een legende of een feit: hoe zoek je uit of het verhaal over het huis aan de Grotemarkt klopt?']],
  klas:{voor:'Laat oude munten of foto’s ervan zien. Wat staat erop?',na:'Schrijf het verhaal van de persoon die de schoen verstopte.'}},
 {nr:13,titel:'Johan van der Veeken',periode:'1549–1616',j:1602,g:'Rotterdam krijgt een eigen kamer van de VOC',tv:6,
  kern:'de rijke koopman uit Antwerpen die Rotterdam een kamer van de VOC bezorgde, maar ook meedeed aan slavenhandel',
  hints:['Ik kwam in 1583 uit Antwerpen naar Rotterdam.','Ik handelde in hout, graan, wijn en haring.','Ik zorgde dat Rotterdam in 1602 een eigen kamer van de VOC kreeg.'],
  les:{jong:'Johan van der Veeken kwam uit Antwerpen. Hij werd in Rotterdam een heel rijke koopman. Hij had veel schepen. Hij hielp de stad groot te worden. Maar sommige van zijn schepen vervoerden ook mensen die als slaaf werden verkocht. Daarom denken we nu anders over hem.',
       oud:'In 1583 vluchtte Johan van der Veeken uit Antwerpen naar Rotterdam, net als veel andere Vlamingen. Hij werd een rijke koopman, reder en bankier. Hij handelde in hout, graan, wijn en haring en zorgde ervoor dat Rotterdam in 1602 een eigen kamer van de VOC kreeg. In 1609 liet hij een hofje bouwen voor weduwen van zeelieden. Lang werd hij geëerd: zijn portret kwam op de gevel van het stadhuis. Later ontdekten onderzoekers dat enkele van zijn schepen tot slaaf gemaakte Afrikanen naar Brazilië vervoerden. Daarom schafte de stad een prijs met zijn naam af.'},
  vragen:['Waar kwam Johan van der Veeken vandaan?|Uit Antwerpen|Uit Parijs|Uit Amsterdam|Uit Londen',
          'Wat kreeg Rotterdam in 1602 dankzij hem?|Een eigen kamer van de VOC|Een universiteit|Een spoorlijn|Een voetbalclub',
          'Voor wie liet hij een hofje bouwen?|Voor weduwen van zeelieden|Voor soldaten|Voor studenten|Voor schilders',
          'Waarom schafte de stad de prijs met zijn naam af?|Er kwam aan het licht dat hij meedeed aan slavenhandel|Niemand wilde de prijs hebben|De prijs was te duur|Hij had de stad verlaten'],
  open:['Welke handelscompagnie kreeg in 1602 een kamer in Rotterdam? Gebruik de afkorting.','VOC','de VOC','V.O.C.'],
  plek:{naam:'De gevel van het stadhuis',waar:'Coolsingel 40',let:'Kijk van buiten; op de Coolsingel rijden trams.'},
  doe:[['ab','Kijk naar de gevel van het stadhuis. Hoeveel beelden en gezichten zie je?'],['abc','Zoek een portret van een man uit de zestiende eeuw. Wat draagt hij?'],
       ['cd','Waarom kwamen er rond 1585 zo veel mensen uit Antwerpen naar Holland?'],['de','Iemand deed goede en slechte dingen. Hoe herdenk je zo iemand eerlijk?'],['e','Discussieer: moet een portret op een gebouw blijven als we nu meer weten over iemands daden?']],
  klas:{voor:'Bespreek wat de VOC was en wat een reder doet.',na:'Houd een klassengesprek over hoe we omgaan met helden van vroeger.'}},
 {nr:14,titel:'Jan II van Waesberghe',periode:'1556–1626',j:1585,g:'De drukkersfamilie Van Waesberghe komt naar Rotterdam',tv:5,
  kern:'de drukkers uit Antwerpen die stadsdrukker van Rotterdam werden en een familiebedrijf van eeuwen begonnen',
  hints:['Mijn familie drukte boeken, eerst in Antwerpen.','Na 1585 werd ik stadsdrukker van Rotterdam.','Ons bedrijf bestaat nog steeds.'],
  les:{jong:'Vroeger werden boeken met de hand overgeschreven. Later kwam de drukpers. De familie Van Waesberghe had een drukkerij. Ze kwamen uit Antwerpen naar Rotterdam. Ze drukten boeken voor de stad. Hun bedrijf bestaat nog steeds.',
       oud:'In de zestiende eeuw verboden katholieke en protestantse bestuurders elkaars boeken. Drukker Jan van Waesberghe kwam in Antwerpen in de problemen omdat hij protestantse psalmboeken drukte. Nadat Antwerpen in 1585 door de Spanjaarden was ingenomen, vestigde de familie zich in Rotterdam. Er waren toen maar een paar drukkers in de stad. Jan II van Waesberghe werd stadsdrukker en drukker van de Admiraliteit. De familie drukte onder andere werk van Erasmus en Jacob Cats. Het bedrijf bleef eeuwenlang in de familie en bestaat nog steeds.'},
  vragen:['Wat was het beroep van de familie Van Waesberghe?|Drukker|Visser|Molenaar|Kapitein',
          'Waarom kwam de familie uit Antwerpen naar Rotterdam?|Antwerpen werd in 1585 door de Spanjaarden ingenomen|Ze wonnen een prijs|Ze zochten een strand|Rotterdam had een universiteit',
          'Wat drukte de vader in Antwerpen, waardoor hij in de problemen kwam?|Protestantse psalmboeken|Kranten over voetbal|Stripboeken|Treinkaartjes',
          'Wat werd Jan II van Waesberghe in Rotterdam?|Stadsdrukker|Burgemeester|Admiraal|Schoolmeester'],
  open:['Hoe heet de machine waarmee de familie Van Waesberghe boeken maakte? De druk…','drukpers','pers','drukpersen'],
  plek:{naam:'De Centrale Bibliotheek',waar:'Hoogstraat 110, bij de Markthal',let:'Een bibliotheek: rustig zijn.'},
  doe:[['ab','Zoek in de bibliotheek het oudste boek dat je kunt vinden. Hoe oud is het?'],['abc','Stempel je naam met letters of maak een afdruk van een blad. Zo werkt drukken.'],
       ['cd','Waarom was de drukpers zo belangrijk voor het verspreiden van nieuwe ideeën?'],['de','Waarom verboden machthebbers vroeger boeken? Gebeurt dat nu nog?'],['e','Vergelijk de drukpers met internet: wat veranderde er in beide gevallen voor wie iets mocht zeggen?']],
  klas:{voor:'Laat zien hoe een drukpers werkt met een filmpje.',na:'Maak met de klas een eigen krantje of boekje over Rotterdam.'}},
 {nr:15,titel:'Schielandshuis',periode:'1660–1665',j:1665,g:'Het Schielandshuis, het gebouw van het waterschap, is klaar',tv:6,
  kern:'het zeventiende-eeuwse paleis van het waterschap Schieland, dat het bombardement van 1940 overleefde',
  hints:['Ik ben gebouwd tussen 1660 en 1665.','Het waterschap Schieland vergaderde en sprak recht in mij.','In 1940 bleef ik staan, tussen de puinhopen.'],
  les:{jong:'Het Schielandshuis is een oud, deftig gebouw in het centrum. Het werd gebouwd voor de mensen die voor de dijken zorgden. Er hebben ook een museum en Napoleon in gezeten. In de oorlog brandde bijna alles om het huis heen af. Het Schielandshuis bleef staan.',
       oud:'Het Hoogheemraadschap van Schieland zorgde voor de dijken, polders en molens. Het oude kantoor aan de Hoogstraat was te klein. Daarom liet dijkgraaf Daniël van Hogendorp tussen 1660 en 1665 een nieuw gebouw neerzetten, waarschijnlijk ontworpen door Pieter Post. In het Schielandshuis werd recht gesproken over ruzies om dijken en molens. In 1811 logeerde Napoleon er. Vanaf 1849 zat Museum Boymans erin. In 1864 brandde het gebouw voor een deel af. Het overleefde het bombardement van 1940 en staat nu tussen moderne torens.'},
  vragen:['Voor wie werd het Schielandshuis gebouwd?|Voor het waterschap Schieland|Voor de koning|Voor de VOC|Voor een voetbalclub',
          'Welk beroemd museum zat vanaf 1849 in het Schielandshuis?|Museum Boymans|Het Rijksmuseum|Het Van Gogh Museum|Het Maritiem Museum',
          'Wie logeerde in 1811 in het Schielandshuis?|Napoleon|Erasmus|Piet Hein|Willem van Oranje',
          'Wat gebeurde er met het Schielandshuis bij het bombardement van 1940?|Het bleef staan|Het werd helemaal verwoest|Het werd verhuisd|Het werd een kerk'],
  open:['Welk waterschap liet het Schielandshuis bouwen? Het Hoogheemraadschap van …','Schieland','schieland'],
  plek:{naam:'Het Schielandshuis',waar:'Korte Hoogstraat 31',let:'Kijk van buiten naar de gevel en de poort.'},
  doe:[['ab','Kijk naar het gebouw en naar de torens eromheen. Wat is oud en wat is nieuw?'],['abc','Zoek de versieringen op de gevel. Teken er één na.'],
       ['cd','Waarom had een waterschap zo’n deftig gebouw nodig?'],['de','Het gebouw is vaak bijna gesloopt en toch gebleven. Waarom bewaar je zo’n gebouw?'],['e','Rotterdam koos na 1940 voor moderne bouw. Wat vertelt het Schielandshuis tussen de torens over die keuze?']],
  klas:{voor:'Laat een foto zien van het Schielandshuis tussen de hoge gebouwen.',na:'Schrijf een tekst: het Schielandshuis vertelt over de tijd van de Gouden Eeuw tot nu.'}},
 {nr:16,titel:'Hugo de Groot',periode:'1583–1645',j:1621,g:'Hugo de Groot ontsnapt in een boekenkist uit Slot Loevestein',tv:6,
  kern:'de geleerde en bestuurder van Rotterdam die gevangen werd gezet en in een boekenkist ontsnapte',
  hints:['Ik was een slimme geleerde en bestuurde mee in Rotterdam.','Ik schreef dat de zee van niemand is.','Ik ontsnapte in een boekenkist.'],
  les:{jong:'Hugo de Groot was heel slim. Hij werkte voor de stad Rotterdam. Hij kreeg ruzie met de machtige prins Maurits. Hij moest voor altijd in de gevangenis, in een kasteel. Maar zijn vrouw bedacht een plan. Hij ontsnapte in een kist vol boeken!',
       oud:'Hugo de Groot was een wonderkind en werd een beroemd rechtsgeleerde. Hij was een belangrijk bestuurder van Rotterdam. In 1609 schreef hij dat de zee van niemand is, zodat iedereen er mag varen. In zijn boek over oorlog en vrede legde hij de basis voor het internationaal recht. Prins Maurits en raadpensionaris Van Oldenbarnevelt kregen ruzie over geloof en macht. In 1619 liet Maurits beiden oppakken. Van Oldenbarnevelt werd onthoofd, De Groot kreeg levenslang op Slot Loevestein. In 1621 ontsnapte hij in een boekenkist, een plan van zijn vrouw Maria van Reigersberch.'},
  vragen:['Hoe ontsnapte Hugo de Groot uit Slot Loevestein?|In een boekenkist|Door een tunnel|Met een luchtballon|Over een touwladder in de nacht',
          'Wat schreef Hugo de Groot over de zee?|Dat de zee van niemand is|Dat alleen Spanje er mocht varen|Dat de zee moest worden drooggelegd|Dat er geen schepen meer mochten varen',
          'Met wie kreeg Hugo de Groot ruzie?|Met prins Maurits|Met Napoleon|Met Erasmus|Met koning Willem I',
          'Wie bedacht het ontsnappingsplan?|Zijn vrouw Maria|Zijn hond|Een Spaanse spion|De bewaker'],
  open:['In welk kasteel zat Hugo de Groot gevangen? Slot …','Loevestein','slot Loevestein'],
  plek:{naam:'Slot Loevestein',waar:'Bij Poederoijen, waar de Maas en de Waal samenkomen (uitje buiten Rotterdam)',let:'Kijk vooraf naar de openingstijden en de pont.'},
  doe:[['ab','Zoek de boekenkist. Zou jij erin passen?'],['abc','Bedenk een eigen plan om uit het kasteel te ontsnappen. Teken het.'],
       ['cd','Waarom werd De Groot opgepakt? Leg uit in twee zinnen.'],['de','Wat betekent het idee dat de zee van niemand is voor landen die handel drijven?'],['e','Hugo de Groot wordt de vader van het internationaal recht genoemd. Zoek uit wat het Internationaal Gerechtshof in Den Haag doet.']],
  klas:{voor:'Lees het verhaal van de boekenkist voor.',na:'Speel de ontsnapping na als toneelstuk.'}},
 {nr:17,titel:'Piet Hein',periode:'1577–1629',j:1628,g:'Piet Hein verovert de Spaanse zilvervloot',tv:6,
  kern:'de zeeheld uit Delfshaven die in 1628 de Spaanse zilvervloot veroverde, en over wie we nu ook kritisch zijn',
  hints:['Ik werd geboren in Delfshaven.','Als jongen moest ik als gevangene roeien op een Spaanse galei.','In 1628 veroverde ik een vloot vol zilver bij Cuba.'],
  les:{jong:'Piet Hein werd geboren in Delfshaven. Hij werd zeeman. In 1628 veroverde hij Spaanse schepen vol zilver. Hij werd een held. Er staat een beeld van hem in Delfshaven. Nu weten we ook dat het geld werd gebruikt voor handel in tot slaaf gemaakte mensen.',
       oud:'Piet Hein werd in 1577 geboren in Delfshaven. Als jongen werd hij door de Spanjaarden gevangengenomen en moest hij jarenlang op een galei roeien. Later werkte hij voor de VOC en de West-Indische Compagnie (WIC). In 1628 veroverde hij bij Cuba de Spaanse zilvervloot: ongeveer negentigduizend kilo zilver, samen ruim elf miljoen gulden. Hij werd als held binnengehaald. In 1629 sneuvelde hij bij een zeegevecht. De WIC gebruikte het geld onder andere voor kaapvaart en slavenhandel. In Delfshaven staat sinds 1870 zijn standbeeld. In 2020 werd het beklad; de gemeente wil er uitleg bij plaatsen.'},
  vragen:['Wat veroverde Piet Hein in 1628?|De Spaanse zilvervloot|Het kasteel van Loevestein|De stad Antwerpen|Een Engelse kaasboot',
          'Waar werd Piet Hein geboren?|In Delfshaven|In Amsterdam|In Madrid|In Alkmaar',
          'Voor welke compagnie voer Piet Hein in 1628?|De West-Indische Compagnie|De Rotterdamsche Lloyd|De Nederlandsche Spoorwegen|De KLM',
          'Waarom zijn mensen nu kritisch over Piet Hein?|Het geld werd ook gebruikt voor kaapvaart en slavenhandel|Hij kon niet zwemmen|Hij verloor alle zeeslagen|Hij kwam uit Spanje'],
  open:['Welk kostbaar metaal zat er in de vloot die Piet Hein veroverde?','zilver','het zilver'],
  plek:{naam:'Het Piet Heynsplein in Delfshaven',waar:'Piet Heynsplein, Delfshaven',let:'Delfshaven heeft smalle kades: blijf van de rand.'},
  doe:[['ab','Zoek het beeld van Piet Hein. Hoe staat hij erbij?'],['abc','Zoek in Delfshaven oude schepen en pakhuizen. Wat werd er opgeslagen, denk je?'],
       ['cd','Hoe zou het voelen om jarenlang gevangen te roeien op een galei?'],['de','Een held of een kaper? Schrijf twee kanten van het verhaal op.'],['e','Ontwerp de tekst voor een bordje bij het standbeeld dat het hele verhaal vertelt in vijftig woorden.']],
  klas:{voor:'Zing of lees het lied over Piet Hein en bespreek de tekst.',na:'Houd een debat: moet een standbeeld uitleg krijgen?'}},
 {nr:18,titel:'Adriaen van der Werff',periode:'1659–1722',j:1696,g:'Adriaen van der Werff wordt hofschilder in Düsseldorf',tv:6,
  kern:'de molenaarszoon uit Kralingen die rond 1700 een van de beroemdste schilders van Europa was',
  hints:['Ik ben de zoon van een molenaar uit Kralingen.','Rond 1700 was ik beroemder dan Rembrandt.','Een keurvorst maakte mij hofschilder in Düsseldorf.'],
  les:{jong:'Adriaen van der Werff was de zoon van een molenaar uit Kralingen. Hij kon heel goed schilderen. Rond het jaar 1700 was hij een van de beroemdste schilders. Een Duitse vorst vroeg hem om voor hem te werken. Hij schilderde heel glad en netjes.',
       oud:'Adriaen van der Werff werd in 1659 geboren in Kralingen, toen nog een dorp bij Rotterdam. Zijn vader was molenaar. Op zijn twaalfde ging hij in de leer bij een schilder en op zijn zeventiende begon hij voor zichzelf. Rond 1700 was hij een van de beroemdste schilders van Europa, beroemder dan Rembrandt. In 1696 maakte de keurvorst van de Palts hem hofschilder in Düsseldorf. Hij schilderde glad en klassiek, met verhalen uit de Bijbel en de oudheid. Hij ontwierp ook gevels, maar die gingen verloren bij het bombardement van 1940. In de negentiende eeuw vonden critici zijn stijl ouderwets.'},
  vragen:['Wat was het beroep van de vader van Adriaen van der Werff?|Molenaar|Visser|Drukker|Soldaat',
          'In welk dorp, nu een deel van Rotterdam, werd hij geboren?|Kralingen|Delfshaven|Charlois|Hillegersberg',
          'Voor wie ging hij in 1696 werken?|Voor de keurvorst van de Palts in Düsseldorf|Voor de VOC|Voor de koning van Spanje|Voor de paus',
          'Waarom vergaten mensen hem later bijna?|In de negentiende eeuw vonden critici zijn gladde stijl ouderwets|Hij hield op met schilderen|Al zijn schilderijen verbrandden|Hij signeerde nooit'],
  open:['Welk beroep had de vader van Adriaen van der Werff?','molenaar','een molenaar','mulder'],
  plek:{naam:'De Kralingse Plas',waar:'Kralingse Bos, met de molens De Lelie en De Ster aan de Plaszoom',let:'Een groot park bij het water: spreek een verzamelplek af.'},
  doe:[['ab','Zoek een molen bij de plas. Hier ergens groeide een beroemde schilder op.'],['abc','Maak een tekening van de molen, zo netjes en glad als je kunt.'],
       ['cd','Waarom kan een kunstenaar eerst beroemd zijn en later vergeten?'],['de','Wat is het verschil tussen de gladde stijl van Van der Werff en de stijl van Rembrandt? Zoek twee schilderijen op.'],['e','Smaak verandert. Wie bepaalt eigenlijk wat goede kunst is?']],
  klas:{voor:'Laat een schilderij van Van der Werff en een van Rembrandt naast elkaar zien.',na:'Stem in de klas: welk schilderij vind je mooier, en waarom?'}},
 {nr:19,titel:'Stadsplattegrond van De Vou en Romeyn de Hooghe',periode:'1694',j:1694,g:'De grote kaart van Rotterdam van De Vou en Romeyn de Hooghe is af',tv:6,
  kern:'een enorme en prachtige kaart van Rotterdam uit de Gouden Eeuw, die liet zien hoe rijk en trots de stad was',
  hints:['Ik ben bijna twee meter hoog en meer dan twee meter breed.','Een schilder en een etser maakten mij samen.','Onderaan zie je Rotterdam vanaf de rivier, met de datum 1694.'],
  les:{jong:'Lang geleden lieten de bestuurders van Rotterdam een heel grote kaart maken. Hij is groter dan een volwassen mens. Je ziet alle straten, havens en kerken. Er staan ook tekeningen van de stad op. De kaart moest laten zien hoe mooi en rijk Rotterdam was.',
       oud:'De bestuurders van Rotterdam wilden een kaart die net zo mooi was als die van Amsterdam en Den Haag. In 1690 gaven ze de opdracht. Schilder Johannes de Vou tekende de stadsgezichten. De Amsterdamse etser Romeyn de Hooghe maakte het geheel. De kaart is ongeveer 175 bij 225 centimeter en werd in zeshonderd exemplaren gedrukt. Elke bestuurder betaalde om zijn familiewapen erop te krijgen. Onderaan bieden figuren die Afrika en Amerika voorstellen kostbare spullen aan de stedenmaagd van Rotterdam. Dat laat zien dat een deel van de rijkdom uit de koloniën en de slavernij kwam.'},
  vragen:['Hoe groot is de kaart ongeveer?|Bijna twee bij ruim twee meter|Zo groot als een ansichtkaart|Zo groot als een voetbalveld|Zo groot als een boek',
          'Waarom betaalden bestuurders mee aan de kaart?|Om hun familiewapen erop te krijgen|Om korting te krijgen in de haven|Om de kaart geheim te houden|Omdat het moest van de koning',
          'Wat laten de figuren van Afrika en Amerika onderaan zien?|Dat een deel van de rijkdom uit de koloniën en slavernij kwam|Dat Rotterdam in Afrika lag|Dat de makers op reis waren geweest|Dat er een dierentuin was',
          'Met welke steden wilde Rotterdam zich meten?|Amsterdam en Den Haag|Parijs en Londen|Rome en Athene|Tokio en New York'],
  open:['Hoe heet de Amsterdamse kunstenaar die de kaart etste? Romeyn de …','Hooghe','de Hooghe','Romeyn de Hooghe'],
  plek:{naam:'De Oudehaven',waar:'Bij het Witte Huis en de Kubuswoningen, station Blaak',let:'Een haven met kades: blijf van de rand.'},
  doe:[['ab','Kijk naar de oude schepen in de haven. Zoek de mast die het hoogst is.'],['abc','Zoek de oude kaart op de computer. Kun je deze haven erop vinden?'],
       ['cd','Vergelijk de oude kaart met een kaart van nu. Noem twee dingen die zijn gebleven.'],['de','Waarom liet een stad zo’n dure, mooie kaart maken? Wie moest hem zien?'],['e','Een kaart is ook propaganda. Wat laat deze kaart zien en wat laat hij weg?']],
  klas:{voor:'Laat de kaart groot zien op het bord en zoek samen de Laurenskerk.',na:'Maak een kaart van de buurt van de school met tekeningen erbij.'}},
 {nr:20,titel:'De Leidse Sphaera',periode:'1670',j:1670,g:'In Rotterdam wordt een bewegend model van het zonnestelsel gebouwd',tv:6,
  kern:'een bewegend model van het zonnestelsel, rond 1670 in Rotterdam gebouwd en nu in een museum in Leiden',
  hints:['Ik ben een bewegend model van het zonnestelsel, ongeveer zo groot als een mens.','Een burgemeester van Rotterdam liet mij maken.','Ik sta nu in Rijksmuseum Boerhaave in Leiden.'],
  les:{jong:'Rond 1670 liet een burgemeester van Rotterdam iets bijzonders maken. Het was een model van de zon en de planeten, en het bewoog echt! Een klok liet de planeten draaien. Het model staat nu in een museum in Leiden.',
       oud:'Rond 1670 liet de Rotterdamse burgemeester Adriaen Vroesen een bewegend model van het zonnestelsel maken, ongeveer zo groot als een mens. Wiskundige Nicolaas Stampioen rekende uit hoe groot de tandwielen moesten zijn. Klokkenmaker Steven Tracy maakte de onderdelen. Een slingeruurwerk liet het geheel bewegen. In 1672 verloor Vroesen zijn baan door een politieke ruzie. Zijn erfgenamen gaven het model in 1710 aan de Universiteit Leiden. Het laat zien hoe nieuwsgierig mensen in die tijd naar de wetenschap waren. Het staat nu in Rijksmuseum Boerhaave.'},
  vragen:['Wat is de Leidse Sphaera?|Een bewegend model van het zonnestelsel|Een oude kaart van Leiden|Een kanon|Een kerkorgel',
          'Waar staat de Sphaera nu?|In Rijksmuseum Boerhaave in Leiden|In de Laurenskerk|In het Maritiem Museum|Op de Euromast',
          'Wat liet het model bewegen?|Een slingeruurwerk|Een stoommachine|Een elektromotor|Een windmolen',
          'Waarom heet het de Leidse Sphaera, terwijl hij in Rotterdam is gemaakt?|Hij werd geschonken aan de Universiteit Leiden|Hij was van een Leidse burgemeester|Hij werd in Leiden uitgevonden|Iedereen in Rotterdam vond hem lelijk'],
  open:['Om welke ster draaien de planeten in het model?','de zon','zon'],
  plek:{naam:'Rijksmuseum Boerhaave in Leiden',waar:'Lange Sint Agnietenstraat 10, Leiden (uitje buiten Rotterdam)',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek de Sphaera. Welke planeet is het dichtst bij de zon?'],['abc','Tel hoeveel tandwielen je kunt zien.'],
       ['cd','Waarom wilden mensen in de zeventiende eeuw een model van het heelal hebben?'],['de','Zoek nog een uitvinding in het museum uit de zeventiende eeuw. Wat was er nieuw aan?'],['e','Bij een reparatie kwamen de tekens van de dierenriem in de verkeerde volgorde. Hoe voorkom je zulke fouten bij restauratie?']],
  klas:{voor:'Laat een filmpje zien van een planetarium met tandwielen.',na:'Maak met de klas een levend zonnestelsel op het schoolplein.'}},
 {nr:21,titel:'Pierre Bayle',periode:'1647–1706',j:1697,g:'Pierre Bayle geeft zijn beroemde woordenboek uit',tv:6,
  kern:'de Franse vluchteling die in Rotterdam schreef over verdraagzaamheid en een beroemd woordenboek maakte',
  hints:['Ik vluchtte als protestant uit Frankrijk.','Ik werd hoogleraar aan de Illustre School van Rotterdam.','Ik schreef dat ook mensen met een ander geloof, of zonder geloof, vrij moeten zijn.'],
  les:{jong:'Pierre Bayle kwam uit Frankrijk. Daar mocht hij zijn geloof niet houden. Hij vluchtte naar Rotterdam. Hier werd hij leraar. Hij schreef dat iedereen mag geloven wat hij wil. Dat vonden veel mensen toen een raar idee.',
       oud:'Pierre Bayle was protestant in het katholieke Frankrijk. In 1681 sloot koning Lodewijk XIV de protestantse school waar hij werkte. De Rotterdamse bestuurder Adriaen Paets haalde hem naar Rotterdam. Hij werd hoogleraar aan de Illustre School. Bayle pleitte voor verdraagzaamheid, ook voor katholieken, moslims en mensen zonder geloof. In 1693 werd hij ontslagen, omdat een collega hem beschuldigde van ongeloof. In 1697 verscheen zijn grote woordenboek. Latere denkers van de Verlichting, zoals Voltaire, zagen hem als voorloper. Op de campus van de Erasmus Universiteit staat een monument voor hem.'},
  vragen:['Waarom vluchtte Pierre Bayle uit Frankrijk?|Hij was protestant en zijn school werd gesloten|Hij had een misdaad gepleegd|Hij wilde in de haven werken|Hij zocht een warmer land',
          'Waarvoor pleitte Bayle?|Voor verdraagzaamheid tegenover elk geloof|Voor oorlog met Frankrijk|Voor één verplicht geloof|Voor het afschaffen van scholen',
          'Welke Franse denker zag Bayle als voorloper?|Voltaire|Napoleon|Lodewijk XIV|Julius Caesar',
          'Waar staat een monument voor Pierre Bayle?|Op de campus van de Erasmus Universiteit|Op de Euromast|In de Kuip|Op het Piet Heynsplein'],
  open:['Uit welk land vluchtte Pierre Bayle naar Rotterdam?','Frankrijk','frankrijk'],
  plek:{naam:'Het Bayle-monument',waar:'Campus Woudestein van de Erasmus Universiteit, Burgemeester Oudlaan 50',let:'Een universiteitsterrein: blijf op de paden.'},
  doe:[['ab','Zoek het monument. Ga op een bank zitten. Waar zou jij hier over willen praten?'],['abc','Zoek de tekst op het monument. Wat betekent philosophe?'],
       ['cd','Wat betekent verdraagzaamheid? Geef een voorbeeld uit de klas.'],['de','Waarom was Rotterdam rond 1680 een goede plek voor vluchtelingen met nieuwe ideeën?'],['e','Bayle verdedigde ook de vrijheid van mensen zonder geloof. Waarom was dat in 1700 een radicaal idee?']],
  klas:{voor:'Bespreek wat een vluchteling is, toen en nu.',na:'Schrijf in groepjes drie regels voor een verdraagzame klas.'}},
 {nr:22,titel:'De Willem en Carolina',periode:'1754',j:1754,g:'Het slavenschip de Willem en Carolina vaart uit',tv:7,
  kern:'een Rotterdams slavenschip waarvan de boekhouding bewaard is, zodat we weten hoe de slavenhandel werkte',
  hints:['Ik ben een fregat, genoemd naar twee kinderen van stadhouder Willem IV.','Mijn kapitein heette Leijndie Smit.','Ik vervoerde tot slaaf gemaakte Afrikanen over de oceaan.'],
  les:{jong:'Vroeger voeren er ook vanuit Rotterdam slavenschepen. Ze haalden mensen in Afrika weg. Die mensen werden als slaaf verkocht in Amerika. Op het schip was het heel krap en zwaar. Veel mensen werden ziek. Het was een groot onrecht.',
       oud:'Nederlandse schepen vervoerden ongeveer zeshonderdduizend Afrikanen over de Atlantische Oceaan. Ongeveer 34.500 van hen zaten op Rotterdamse schepen. De Rotterdamse firma Coopstad & Rochussen deed tussen 1747 en 1779 mee aan deze handel. Hun boekhouding is bewaard. Daardoor weten we veel over het schip de Willem en Carolina. Een reis duurde ongeveer anderhalf jaar. Tussendeks zaten soms vijfhonderd gevangen mensen dicht op elkaar. Er was verzet, en kapiteins gebruikten geweld. Kapitein Leijndie Smit maakte negen reizen met in totaal 3089 mensen. Ongeveer een op de tien overleefde de reis niet.'},
  vragen:['Wat vervoerde de Willem en Carolina?|Tot slaaf gemaakte Afrikanen|Kaas en boter|Toeristen|Post',
          'Waarom weten we zo veel over dit schip?|De boekhouding van de firma is bewaard|Er is een film over gemaakt|Het schip ligt in een museum|De kapitein schreef een boek',
          'Ongeveer hoeveel mensen overleefden de reizen van kapitein Smit niet?|Ongeveer een op de tien|Niemand|Iedereen|Precies de helft',
          'Waarnaar is het schip genoemd?|Naar twee kinderen van stadhouder Willem IV|Naar de kapitein en zijn vrouw|Naar twee Afrikaanse steden|Naar twee rivieren'],
  open:['Hoe noemen we de handel in mensen die als bezit werden verkocht? De slaven…','slavenhandel','slavenhandel','de slavenhandel'],
  plek:{naam:'De Boompjes',waar:'De kade langs de Maas, tussen de Willemsbrug en de Erasmusbrug',let:'Een kade aan de rivier: blijf van de rand.'},
  doe:[['ab','Kijk naar de rivier. Vanaf hier vertrokken vroeger grote zeilschepen. Hoe voelt het om weg te moeten varen zonder dat je dat wilt?'],['abc','Op het slavenschip was weinig ruimte. Teken op de stoep met krijt hoeveel ruimte één persoon kreeg: ongeveer zo groot als een bed.'],
       ['cd','Waarom deden rijke Rotterdammers mee aan deze handel? En waarom was dat fout?'],['de','Zoek uit wat Keti Koti is en waarom het op 1 juli wordt gevierd.'],['e','De stad Rotterdam heeft excuses aangeboden voor het slavernijverleden. Wat vind jij dat excuses moeten betekenen?']],
  klas:{voor:'Bespreek rustig wat slavernij is. Laat leerlingen vragen stellen en geef ruimte aan gevoelens.',na:'Schrijf een gedicht of brief over vrijheid.'}},
 {nr:23,titel:'Stoomgemaal Blijdorpsche polder',periode:'1763–1791',j:1787,g:'In de Blijdorpse polder wordt een stoomgemaal gebouwd',tv:7,
  kern:'een van de eerste stoomgemalen ter wereld, gebouwd in 1787 in de polder Blijdorp',
  hints:['Ik pompte water met stoom in plaats van wind.','Ik werd in 1787 in Blijdorp gebouwd.','Boeren waren bang dat mijn vonken en lawaai hun dieren bang zouden maken.'],
  les:{jong:'Vroeger pompten molens het water uit de polder. Maar als het niet waaide, deden de molens niets. In 1787 bouwden mensen in Blijdorp een pomp die werkte op stoom. Dat was heel nieuw. De boeren waren eerst bang voor de nieuwe machine.',
       oud:'Windmolens pompten het water uit de polders, maar zonder wind stonden ze stil. De Rotterdamse uurwerkmaker Steven Hoogendijk was gefascineerd door stoommachines. In 1769 richtte hij met vrienden het Bataafsch Genootschap op, een club voor proefondervindelijk onderzoek. Hij betaalde zelf een Engelse stoommachine. In 1787 werd in de Blijdorpse polder een stoomgemaal gebouwd, een van de eerste ter wereld. Boeren waren bang voor vonken en lawaai. Tijdens een zware regenbui redde het gemaal toch hun land. In 1791 werd het afgebroken. Sinds 1972 bestaat er een Steven Hoogendijkprijs voor techniek.'},
  vragen:['Waarmee werkte het gemaal in Blijdorp?|Met stoom|Met wind|Met paarden|Met elektriciteit',
          'Wat was het nadeel van windmolens?|Zonder wind stonden ze stil|Ze waren te snel|Ze maakten te veel rook|Ze waren te klein',
          'Waarom waren boeren bang voor het stoomgemaal?|Voor vonken en lawaai bij hun dieren|Omdat het te weinig water pompte|Omdat het van de Fransen was|Omdat het te duur was voor de koeien',
          'Wie zette zich in voor het stoomgemaal?|Uurwerkmaker Steven Hoogendijk|Prins Maurits|Erasmus|Piet Hein'],
  open:['Welke machine pompte in 1787 water in Blijdorp? Een stoom…','stoomgemaal','gemaal','stoommachine'],
  plek:{naam:'De wijk Blijdorp',waar:'Blijdorp, ten noorden van Rotterdam Centraal, bij de Statenweg en het Vroesenpark',let:'Een woonwijk: blijf op de stoep.'},
  doe:[['ab','Blijdorp was vroeger een polder. Zie je nog water of sloten?'],['abc','Zoek in de buurt een gemaal of een pomp. Hoor je hem werken?'],
       ['cd','Waarom was een pomp op stoom zo’n grote verandering?'],['de','Mensen zijn vaak bang voor nieuwe techniek. Noem een voorbeeld van nu.'],['e','Waarom werd het stoomgemaal na een paar jaar weer afgebroken, terwijl het werkte?']],
  klas:{voor:'Laat zien hoe een windmolen water uit een polder haalt.',na:'Doe een proef: blaas met een rietje water omhoog. Wat heb je nodig om te pompen?'}},
 {nr:24,titel:'Kraspoekol of de slavernij',periode:'1800',j:1780,g:'Willem van Hogendorp schrijft het verhaal Kraspoekol',tv:7,
  kern:'een verhaal en toneelstuk over de wreedheid van slavernij, geschreven door een vader en zoon Van Hogendorp',
  hints:['Ik ben een verhaal over een wrede vrouw en haar slaven.','Mijn naam betekent harde zweep.','Een zoon maakte van mij in 1800 een toneelstuk tegen de slavernij.'],
  les:{jong:'Kraspoekol is een oud verhaal. Het gaat over een vrouw die heel gemeen is tegen de mensen die voor haar moeten werken. Die mensen zijn slaven. Een vader schreef het verhaal. Zijn zoon maakte er een toneelstuk van. Hij wilde dat de slavernij zou stoppen.',
       oud:'In 1780 schreef Willem van Hogendorp, die voor de VOC in Batavia werkte, het verhaal Kraspoekol. Het gaat over een rijke vrouw die haar tot slaaf gemaakte bedienden wreed behandelt. Willem vond de wreedheid fout, maar was niet tegen slavernij zelf. Zijn zoon Dirk ging verder. Hij wilde de slavernij afschaffen en maakte in 1800 een toneelstuk van het verhaal. Bij de eerste opvoering verstoorden tegenstanders de voorstelling. Het stuk werd daarna niet meer gespeeld. De Centrale Bibliotheek van Rotterdam heeft een van de weinige bewaarde exemplaren.'},
  vragen:['Waarover gaat het verhaal Kraspoekol?|Over een wrede vrouw en de mensen die zij als slaaf hield|Over een zeeheld|Over een molenaar|Over een prinses in een kasteel',
          'Wat wilde zoon Dirk van Hogendorp?|Dat de slavernij werd afgeschaft|Dat er meer slaven kwamen|Dat de VOC groter werd|Dat het toneel verboden werd',
          'Wat gebeurde er bij de eerste opvoering van het toneelstuk?|Tegenstanders verstoorden de voorstelling|Het publiek stond op en klapte een uur|De koning kwam kijken|Het theater brandde af',
          'Wat vond vader Willem van Hogendorp?|Hij vond wreedheid fout, maar was niet tegen slavernij zelf|Hij wilde alle slaven vrijlaten|Hij vond alles prima|Hij had nooit van slavernij gehoord'],
  open:['Wat betekent de naam Kraspoekol? Harde …','zweep','harde zweep'],
  plek:{naam:'Het Wereldmuseum Rotterdam',waar:'Willemskade 25',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in het museum een voorwerp uit een ver land. Wie maakte het, denk je?'],['abc','Bedenk een titel voor een verhaal over vrijheid.'],
       ['cd','Kan een verhaal of toneelstuk mensen van mening laten veranderen? Geef een voorbeeld.'],['de','Waarom was het verschil tussen vader en zoon Van Hogendorp belangrijk?'],['e','Hoe vertelt een museum nu over koloniale voorwerpen? Zoek een bordje en beoordeel of het eerlijk is.']],
  klas:{voor:'Bespreek wat een toneelstuk met een boodschap is.',na:'Speel een kort stuk waarin iemand opkomt voor een ander.'}},
 {nr:25,titel:'Kaat Mossel',periode:'1723–1798',j:1784,g:'Kaat Mossel wordt gearresteerd na rellen in Rotterdam',tv:7,
  kern:'een Rotterdamse mosselkeurster en fanatieke aanhanger van de prins van Oranje, die werd opgepakt na rellen',
  hints:['Mijn echte naam was Catharina Mulder.','Ik keurde mosselen en was dol op de prins van Oranje.','In 1784 werd ik gearresteerd na rellen tegen de patriotten.'],
  les:{jong:'Kaat Mossel werkte op de markt. Ze keurde mosselen. Ze was dol op de prins van Oranje. Andere mensen, de patriotten, wilden juist minder macht voor de prins. Er kwamen ruzies en vechtpartijen. Kaat werd opgepakt. Later kreeg ze toch vrijspraak.',
       oud:'Na 1750 ging het slecht met Rotterdam: veel mensen waren arm. Er kwamen twee kampen. De Oranjegezinden steunden stadhouder Willem V. De patriotten wilden meer inspraak voor burgers en minder macht voor de prins. Catharina Mulder, bekend als Kaat Mossel, was een vrouw die mosselen keurde en een fanatieke aanhanger van Oranje. Op 8 maart 1783, de verjaardag van de prins, liep een optocht uit op geweld. In april 1784 vielen er doden bij botsingen met de patriottische schutterij. Kaat werd gearresteerd en zwaar gestraft. Toen de Oranjegezinden in 1787 weer de macht kregen, kreeg ze gratie.'},
  vragen:['Welk werk deed Kaat Mossel?|Ze keurde mosselen|Ze was burgemeester|Ze was kapitein|Ze drukte boeken',
          'Wie steunde Kaat Mossel?|De prins van Oranje|De patriotten|De Spaanse koning|Napoleon',
          'Wat wilden de patriotten?|Meer inspraak voor burgers en minder macht voor de prins|Een koning uit Spanje|Meer slavenhandel|Dat de mosselmarkt dichtging',
          'Wat gebeurde er met Kaat Mossel in 1787?|Ze kreeg gratie|Ze werd burgemeester|Ze vertrok naar Amerika|Ze opende een restaurant'],
  open:['Wat was de echte achternaam van Kaat Mossel? Catharina …','Mulder','mulder'],
  plek:{naam:'De markt op de Binnenrotte',waar:'Binnenrotte, bij de Markthal (markt op dinsdag en zaterdag)',let:'Een drukke markt: spreek een plek af om elkaar terug te vinden.'},
  doe:[['ab','Zoek een vis- of mosselkraam op de markt. Wat wordt er verkocht?'],['abc','Luister naar hoe marktkooplui roepen. Bedenk een roep voor Kaat Mossel.'],
       ['cd','Waarom koos een arme vrouw de kant van de prins, en een rijke burger de kant van de patriotten?'],['de','Kaat werd in tekeningen belachelijk gemaakt. Waarom gebruik je spotprenten in de politiek?'],['e','Vergelijk de ruzie tussen Oranjegezinden en patriotten met een tegenstelling in de politiek van nu.']],
  klas:{voor:'Leg het verschil uit tussen patriotten en Oranjegezinden.',na:'Maak een spotprent over een onderwerp van nu.'}},
 {nr:26,titel:'Stadssleutels aangeboden bij bezoek Napoleon',periode:'1811',j:1811,g:'Napoleon bezoekt Rotterdam en krijgt de sleutels van de stad',tv:8,
  kern:'het bezoek van keizer Napoleon aan Rotterdam in 1811, toen Nederland bij Frankrijk hoorde',
  hints:['Ik kwam in oktober 1811 naar Rotterdam.','De burgemeester gaf mij de sleutels van de stad op een fluwelen kussen.','Ik logeerde in het Schielandshuis.'],
  les:{jong:'In 1811 hoorde Nederland bij Frankrijk. De keizer van Frankrijk was Napoleon. Hij kwam op bezoek in Rotterdam. De burgemeester gaf hem de sleutels van de stad op een kussen. Niet iedereen was blij met de Franse keizer.',
       oud:'In 1810 maakte keizer Napoleon Nederland een deel van Frankrijk. Van 25 tot 27 oktober 1811 bezocht hij Rotterdam, samen met zijn vrouw Marie-Louise. De stad maakte van het Schielandshuis een hotel. De kleur oranje was verboden en tegenstanders werden kort opgesloten. Burgemeester Suermondt bood de keizer de sleutels van de stad aan op een fluwelen kussen. Veel Rotterdammers kwamen kijken, maar velen waren ook tegen de buitenlandse heerser. Twee jaar later werden dezelfde sleutels aangeboden aan de nieuwe koning, Willem I.'},
  vragen:['Wie bezocht Rotterdam in oktober 1811?|Keizer Napoleon|Koning Willem I|Erasmus|Prins Maurits',
          'Wat kreeg Napoleon van de burgemeester?|De sleutels van de stad|Een kaas|Een schip|Een schilderij van Rembrandt',
          'Waar logeerde Napoleon in Rotterdam?|In het Schielandshuis|In de Euromast|In een tent op de markt|In de Laurenskerk',
          'Welke kleur was verboden tijdens het bezoek?|Oranje|Blauw|Groen|Paars'],
  open:['Van welk land was Nederland in 1811 een deel?','Frankrijk','frankrijk','het Franse keizerrijk'],
  plek:{naam:'Het Stadsarchief Rotterdam',waar:'Hofdijk 651',let:'Kijk vooraf naar de openingstijden. Veel oude prenten staan ook online in de beeldbank.'},
  doe:[['ab','Bedenk: wat zou jij aan een keizer geven als hij jouw stad bezocht?'],['abc','Zoek in de beeldbank een prent van Rotterdam rond 1800. Wat zie je?'],
       ['cd','Waarom was oranje verboden toen Napoleon kwam?'],['de','Dezelfde sleutels gingen naar Napoleon en twee jaar later naar Willem I. Wat zegt dat over het stadsbestuur?'],['e','Zoek in het archief een bron over de Franse tijd en beschrijf wat die vertelt en wat niet.']],
  klas:{voor:'Laat een kaart zien van het Franse keizerrijk rond 1811.',na:'Maak een krantenvoorpagina over het bezoek van Napoleon.'}}
];
})();

// ===== Regiocanon uitgewerkt: Canon van de stad Utrecht (canonvannederland.nl/nl/utrecht/stad) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
// Vensters hebben een eigen adres (/nl/utrecht/stad/<naam>); dat staat in url. Velden: zie g6-regio-alkmaar.js.
// Vensters 1 tot en met 25 staan hier, 26 tot en met 50 in g6b-regio-utrecht-2.js.
(function(){
const R = REGIO['utrecht/stad'];
const S = '/nl/utrecht/stad/';
// alle 50 vensters van de Canon van de stad Utrecht, in de volgorde van de canonsite
R.vensters = [
 [1,'8000 v.Chr. – 10 n.Chr.','Utrecht in de prehistorie','utrecht-in-de-prehistorie'],[2,'10–275','De Romeinse limes','de-romeinse-limes'],
 [3,'690–739','Willibrord','willibrord'],[4,'ca. 1000','Het Utrechtse schip','het-utrechtse-schip'],
 [5,'1050','Het kerkenkruis','het-kerkenkruis'],[6,'1050–1580','Middeleeuwse kloosters','middeleeuwse-kloosters'],
 [7,'1122','Stadsrecht','stadsrecht'],[8,'1150–1500','De werven aan de Oudegracht','de-werven-aan-de-oudegracht'],
 [9,'1254','De gotische Domkerk','de-gotische-domkerk'],[10,'1200–1300','Huizen als kastelen','huizen-als-kastelen'],
 [11,'1273–1528','Gildendemocratie','gildendemocratie'],[12,'1375','Stichtse Landbrief','stichtse-landbrief'],
 [13,'1378–1817','Bartholomeusgasthuis','bartholomeusgasthuis'],[14,'1426–1514','Suster Bertken, kluizenares','suster-bertken-kluizenares'],
 [15,'1522','Paus Adrianus VI','paus-adrianus-vi'],[16,'1529–1577','Vredenburg','vredenburg'],
 [17,'1546','Stadhuis','stadhuis'],[18,'1566–1580','De Reformatie','de-reformatie'],
 [19,'1579','Unie van Utrecht','/nl/page/249564/unie-van-utrecht'],[20,'1636','Universiteit','universiteit'],
 [21,'1645','Gertrudiskapel','gertrudiskapel'],[22,'1661','Janskerkhof 16','janskerkhof-16'],
 [23,'1672–1674','Het rampjaar en de storm','het-rampjaar-en-de-storm-'],[24,'1640–1850','Buitenhuizen','buitenhuizen'],
 [25,'1712–1715','Vrede van Utrecht','vrede-van-utrecht'],[26,'1730','Sodomietenvervolging','sodomietenvervolging'],
 [27,'1713','Runderpest','runderpest'],[28,'1756','Fundatie van Renswoude','fundatie-van-renswoude'],
 [29,'1780–1787','P.P.J. Quint Ondaatje, Utrechtse revolutieleider','een-utrechtse-revolutieleider-ppj-quint-ondaatje'],[30,'1806–1810','Lodewijk Napoleon','lodewijk-napoleon'],
 [31,'1815–1940','Utrechtse Vestinggordel','utrechtse-vestinggordel'],[32,'1829','De Singels','de-singels'],
 [33,'1843','De Inktpot','de-inktpot'],[34,'1853','Herstel van de bisschoppelijke hiërarchie','herstel-van-de-bisschoppelijke-hirarchie'],
 [35,'2e helft 19e eeuw','Ooglijdersgasthuis','ooglijdersgasthuis'],[36,'19e en 20e eeuw','Industrie langs de Vaartse Rijn','industrie-langs-de-vaartse-rijn'],
 [37,'1885','Utrecht Fietsstad','het-eerste-fietspad-van-nederland-'],[38,'1914–1983','Demka','demka'],
 [39,'1914–1933','J.P. Fockema Andreae','jp-fockema-andreae'],[40,'1917','De Jaarbeurs','de-jaarbeurs'],
 [41,'1888–1964','Gerrit Rietveld','gerrit-rietveld'],[42,'1940–1945','Stad in oorlogstijd','stad-in-oorlogstijd'],
 [43,'1936','Stadion Galgenwaard','stadion-galgenwaard'],[44,'1954','Nieuwe wijken','nieuwe-wijken'],
 [45,'1982','De slag om Amelisweerd','de-slag-om-amelisweerd'],[46,'1961','De Uithof – Utrecht Science Park','de-uithof--utrecht-science-park'],
 [47,'1956','Kleurrijk Utrecht','kleurrijk-utrecht'],[48,'1973','Hoog-Catharijne','hoog-catharijne'],
 [49,'1927–2017','Dick Bruna, de schepper van nijntje','dick-bruna-de-schepper-van-nijntje'],[50,'1998','Leidsche Rijn','leidsche-rijn']
].map(([nr,periode,titel,u])=>({nr,periode,titel,url:u[0]==='/'?u:S+u}));
R.naam = 'Canon van de stad Utrecht';
R.pad = '/nl/utrecht/stad';
R.kort = 'Utrecht';
R.intro = 'Utrecht begon als een Romeins fort aan de Rijn en werd de stad van de bisschoppen, met de Domtoren als hoogste kerktoren van Nederland. Hier werd de Unie van Utrecht gesloten en de Vrede van Utrecht. Later werd het een spoorstad, een fietsstad en de stad van nijntje. Alle vijftig vensters van de canon zijn hier uitgewerkt.';
R.uitgewerkt = [
 {nr:1,titel:'Utrecht in de prehistorie',periode:'8000 v.Chr. – 10 n.Chr.',j:-8000,g:'Jagers en verzamelaars trekken door het rivierenland bij Utrecht',tv:1,
  kern:'de jagers en later de boeren die lang voor de Romeinen langs de rivieren bij Utrecht woonden',
  hints:['Ik woonde hier lang voordat de Romeinen kwamen.','Eerst jaagde ik, later werd ik boer met een langhuis.','Als de rivier overstroomde, bouwde ik mijn huis ergens anders.'],
  les:{jong:'Heel lang geleden was er nog geen stad Utrecht. Er stroomden rivieren door het land. Eerst woonden hier jagers. Later kwamen er boeren. Ze woonden in lange huizen, samen met hun koeien. Als het water te hoog kwam, verhuisden ze.',
       oud:'Al zo’n tienduizend jaar geleden trokken jagers en verzamelaars door het rivierenland waar nu Utrecht ligt. Later kwamen er boeren. Ze woonden in langhuizen en hielden vee. Bij een opgraving in 2006 vonden archeologen in een oude rivierbedding afval van een ambachtsman die gewei bewerkte. In Utrecht is weinig brons gevonden: het was hier zeldzaam en duur. In de ijzertijd stonden boerderijen meestal niet langer dan zo’n dertig jaar op één plek, omdat de rivieren vaak overstroomden. Met de komst van de Romeinen, rond het begin van onze jaartelling, eindigt de prehistorie.'},
  vragen:['Waarom verhuisden boeren in de ijzertijd vaak met hun huis?|De rivieren overstroomden vaak|Ze verveelden zich|De Romeinen stuurden hen weg|Ze zochten een mooier uitzicht',
          'Wat werd er in 2006 in een oude rivierbedding gevonden?|Afval van iemand die gewei bewerkte|Een gouden kroon|Een Romeinse munt|Een fiets',
          'Waarom is er in Utrecht weinig brons gevonden?|Brons was hier zeldzaam en duur|Brons bestond nog niet|Alles is verroest tot ijzer|De Romeinen namen alles mee',
          'Waarmee eindigt de prehistorie in Utrecht?|Met de komst van de Romeinen|Met de bouw van de Domtoren|Met de eerste trein|Met de komst van de Franken'],
  open:['Hoe heet het lange huis waarin boeren samen met hun vee woonden?','langhuis','langhuizen','een langhuis'],
  plek:{naam:'Het Centraal Museum',waar:'Agnietenstraat 1, in het Museumkwartier',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in het museum het oudste voorwerp dat je kunt vinden. Waarvan is het gemaakt?'],['abc','Teken een langhuis met de mensen aan de ene kant en de koeien aan de andere kant.'],
       ['cd','Waarom woonden mensen graag bij een rivier, ook al overstroomde die?'],['de','Hoe weten archeologen uit een hoopje afval wat een ambachtsman maakte?'],['e','De prehistorie eindigt als er geschreven bronnen komen. Waarom is dat een logische grens en wat is het nadeel ervan?']],
  klas:{voor:'Laat een kaart zien van de rivieren rond Utrecht, toen en nu.',na:'Maak een tijdlijn van jagers, boeren en Romeinen.'}},
 {nr:2,titel:'De Romeinse limes',periode:'10–275',j:40,g:'De Romeinen bouwen een fort op de plek van het Domplein',tv:2,
  kern:'de grens van het Romeinse Rijk langs de Rijn, met forten bij het Domplein en in De Meern',
  hints:['Ik was de grens van het Romeinse Rijk.','Ik liep langs de Rijn.','Op het Domplein en in De Meern stonden forten van mij.'],
  les:{jong:'Lang geleden kwamen de Romeinen. De Rijn werd de grens van hun rijk. Langs de rivier bouwden ze forten met soldaten. Een van die forten stond waar nu het Domplein is. Zo begon Utrecht.',
       oud:'Rond het jaar 40 bouwden de Romeinen hun eerste forten langs de Rijn bij Utrecht: bij de Hoge Woerd in De Meern en op de plek van het huidige Domplein. Dat laatste fort heette Traiectum, een woord dat oversteekplaats betekent. Daar komt de naam Utrecht vandaan. De grens langs de Rijn heet de limes. De forten en wachttorens hielpen ook bij de verovering van Brittannië in 43. Later werd de limes een gesloten verdedigingslinie. Het water gaf veel problemen: oevers moesten steeds hersteld worden. In de loop van de derde eeuw vertrokken de Romeinse soldaten. De limes staat sinds 2021 op de Werelderfgoedlijst.'},
  vragen:['Wat is de limes?|De grens van het Romeinse Rijk langs de Rijn|Een soort citroen|Een Romeinse god|Een kerk in Utrecht',
          'Hoe heette het Romeinse fort op de plek van het Domplein?|Traiectum|Rotta|Allecmere|Batavia',
          'Wat betekent het woord traiectum?|Oversteekplaats|Kasteel|Kerk|Markt',
          'Welk land wilden de Romeinen in het jaar 43 veroveren?|Brittannië|Spanje|Egypte|Griekenland'],
  open:['Hoe heet de grens van het Romeinse Rijk langs de Rijn?','limes','de limes'],
  plek:{naam:'Castellum Hoge Woerd',waar:'Hoge Woerdplein 1, De Meern (Leidsche Rijn)',let:'Kijk vooraf naar de openingstijden van het museum.'},
  doe:[['ab','Loop rond het fort. Hoe zou het zijn om hier soldaat te zijn?'],['abc','Zoek in het museum het Romeinse schip. Waarvoor gebruikten de soldaten het?'],
       ['cd','Waarom bouwden de Romeinen hun forten juist langs een rivier?'],['de','Utrecht komt van Traiectum. Zoek nog een Nederlandse plaats met een Romeinse naam.'],['e','De limes is werelderfgoed. Waarom is een grens van tweeduizend jaar geleden zo belangrijk voor Europa?']],
  klas:{voor:'Laat de limes zien op een kaart van Europa.',na:'Bouw met de klas een Romeins fort van karton.'}},
 {nr:3,titel:'Willibrord',periode:'690–739',j:695,g:'Willibrord wordt aartsbisschop van de Friezen',tv:3,
  kern:'de Engelse monnik die vanuit Utrecht het christendom bracht en de eerste aartsbisschop van de Friezen werd',
  hints:['Ik kwam als monnik uit Engeland.','Ik werd in Rome aartsbisschop van de Friezen.','De Friese koning Radbod verwoestte mijn kerk.'],
  les:{jong:'Willibrord was een monnik uit Engeland. Hij kwam met een boot naar ons land. Hij wilde de mensen over het christelijke geloof vertellen. In Utrecht bouwde hij een kerk. Hij was de eerste bisschop van Utrecht.',
       oud:'Willibrord werd in 658 in Northumbria in Engeland geboren en groeide op in een klooster. In 690 kwam hij naar het land van de Franken en de Friezen om het christendom te verspreiden. Met steun van de Frankische leider Pepijn werd hij in Rome tot aartsbisschop van de Friezen gewijd. In Utrecht stichtte hij de Salvatorkerk en een klooster. De Friese koning Radbod, die geen christen was, verwoestte ze. Nadat Karel Martel de Friezen had verslagen, kon Willibrord verder bouwen. Hij stierf in 739 in Echternach, in het huidige Luxemburg.'},
  vragen:['Waar kwam Willibrord vandaan?|Uit Engeland|Uit Italië|Uit Friesland|Uit Spanje',
          'Wat kwam Willibrord doen?|Het christendom verspreiden|Handel drijven in kaas|Een fort bouwen voor de Romeinen|Fietsen verkopen',
          'Wie verwoestte de kerk van Willibrord in Utrecht?|De Friese koning Radbod|Karel de Grote|De Romeinen|De Vikingen',
          'Wat werd Willibrord in Rome?|Aartsbisschop van de Friezen|Keizer|Paus|Ridder'],
  open:['Uit welk land kwam de monnik Willibrord?','Engeland','engeland','Groot-Brittannië'],
  plek:{naam:'Het ruiterbeeld van Willibrord',waar:'Janskerkhof, bij de Janskerk',let:'Op het Janskerkhof rijden fietsers en bussen: blijf op de stoep.'},
  doe:[['ab','Zoek het beeld. Op welk dier zit Willibrord?'],['abc','Wat heeft hij in zijn hand? Wat zou dat betekenen?'],
       ['cd','Waarom had Willibrord de steun van de Frankische leiders nodig?'],['de','Waarom vonden de Frankische vorsten het belangrijk dat de Friezen christen werden?'],['e','Hoe weten we iets over Willibrord? Zoek uit welke bronnen er zijn en wie ze schreef.']],
  klas:{voor:'Laat zien waar Northumbria, Utrecht en Echternach liggen.',na:'Schrijf een dagboek van Willibrord tijdens zijn bootreis.'}},
 {nr:4,titel:'Het Utrechtse schip',periode:'ca. 1000',j:1930,g:'In Zuilen wordt een middeleeuws schip opgegraven',tv:9,
  kern:'een middeleeuws vrachtschip dat in 1930 in Zuilen werd gevonden en laat zien dat Utrecht een havenstad was',
  hints:['Ik ben een oud houten schip.','Ik werd in 1930 in Zuilen uit de grond gehaald.','Je kunt mij bekijken in het Centraal Museum.'],
  les:{jong:'In 1930 vonden mensen in Zuilen een heel oud schip in de grond. Het was van hout. Met zulke schepen brachten handelaars spullen naar Utrecht. Nu ligt het schip in het Centraal Museum.',
       oud:'In december 1930 vonden arbeiders in Zuilen het wrak van een groot houten schip uit de middeleeuwen. Om het hout te bewaren, werd het behandeld met olie. Sinds 1936 staat het in het Centraal Museum. Hoe oud het schip precies is, daarover zijn onderzoekers het niet helemaal eens; meestal wordt rond het jaar 1000 genoemd. Het schip laat zien dat Utrecht een havenstad was aan de Rijn en de Vecht. Handelaars voeren naar steden als Keulen en Mainz. Later werd de Oudegracht de belangrijkste waterweg van de stad.'},
  vragen:['Waar werd het Utrechtse schip gevonden?|In Zuilen|In de Domtoren|In de Noordzee|In Amsterdam',
          'Waar kun je het schip nu bekijken?|In het Centraal Museum|In de Jaarbeurs|Op de Oudegracht|In Rome',
          'Wat laat het schip zien?|Dat Utrecht een havenstad aan de rivieren was|Dat de Vikingen Utrecht bouwden|Dat er een zee bij Utrecht lag|Dat Utrecht geen handel had',
          'Naar welke Duitse stad voeren Utrechtse handelaars?|Keulen|Berlijn|München|Hamburg'],
  open:['In welk Utrechts museum staat het Utrechtse schip?','Centraal Museum','het Centraal Museum','centraal museum'],
  plek:{naam:'De Vecht bij Zuilen',waar:'Langs de Vecht, bij de Zuilense Ring en Slot Zuylen',let:'Blijf van de waterkant af.'},
  doe:[['ab','Kijk naar de boten op de Vecht. Hoe zouden boten er duizend jaar geleden uitzien?'],['abc','Bedenk wat er in een vrachtschip naar Utrecht zou kunnen zitten.'],
       ['cd','Waarom was een rivier vroeger zo belangrijk voor een stad?'],['de','Onderzoekers zijn het niet eens over de ouderdom van het schip. Hoe kun je de leeftijd van hout bepalen?'],['e','Een wrak bewaren is moeilijk. Waarom gebruikte men in 1930 olie, en hoe zou men het nu doen?']],
  klas:{voor:'Laat zien waar de Vecht en de Rijn lopen.',na:'Maak een vrachtbrief voor een schip uit het jaar 1000.'}},
 {nr:5,titel:'Het kerkenkruis',periode:'1050',j:1050,g:'De kerken van het kerkenkruis worden ingewijd',tv:4,
  kern:'vier kerken die samen met de Dom een groot kruis over de stad vormden',
  hints:['Wij zijn kerken die samen een kruis vormen.','In het midden staat de Dom.','De Pieterskerk en de Janskerk horen bij ons.'],
  les:{jong:'Lang geleden bouwde de bisschop van Utrecht nieuwe kerken. Ze stonden zo, dat ze samen met de Dom een groot kruis maakten. Als je het op een kaart tekent, zie je het kruis. Een paar van die kerken staan er nog.',
       oud:'In 1039 stierf keizer Koenraad II in Utrecht. Zijn ingewanden werden in de Dom begraven. Zijn zoon, keizer Hendrik III, gaf de Utrechtse kerk daarna veel land. Met dat geld bouwde bisschop Bernold nieuwe kerken: de Pieterskerk, de Janskerk en de Paulusabdij. In 1050 werden ze ingewijd. Later kwam de Mariakerk erbij. Samen met de Dom vormden ze een kruis over de stad. Veel historici denken dat het kruis de stad moest beschermen, maar in geen enkele bron uit die tijd staat dat zo. De Pieterskerk en de Janskerk staan er nog.'},
  vragen:['Welke vorm maakten de kerken samen met de Dom?|Een kruis|Een cirkel|Een ster|Een vierkant',
          'Welke bisschop liet de kerken bouwen?|Bernold|Willibrord|Adrianus|Godebald',
          'Welke kerk van het kerkenkruis staat er nog?|De Pieterskerk|De Salvatorkerk|De Mariakerk|De Paulusabdij',
          'Waarom weten we niet zeker of het kruis bescherming moest bieden?|Geen enkele bron uit die tijd zegt dat|Niemand heeft het ooit gevraagd|Het kruis is pas in 1950 ontdekt|De kerken stonden niet echt in een kruis'],
  open:['Hoe heet de kerk aan het Pieterskerkhof die bij het kerkenkruis hoort?','Pieterskerk','de Pieterskerk','pieterskerk'],
  plek:{naam:'De Pieterskerk',waar:'Pieterskerkhof 5',let:'Kijk vooraf of de kerk open is.'},
  doe:[['ab','Zoek op een plattegrond de Dom, de Pieterskerk en de Janskerk. Teken het kruis.'],['abc','Loop van de Dom naar de Pieterskerk. Hoeveel stappen is het?'],
       ['cd','Waarom zou een bisschop zijn kerken in een kruis bouwen?'],['de','Historici denken iets, maar er staat het nergens. Hoe ga je om met zo’n idee?'],['e','Zoek in de Pieterskerk de oudste delen. Hoe herken je romaanse bouw?']],
  klas:{voor:'Teken de kerken op de kaart van Utrecht.',na:'Maak een kaart van het kerkenkruis met plaatjes van elke kerk.'}},
 {nr:6,titel:'Middeleeuwse kloosters',periode:'1050–1580',j:1580,g:'Katholieke kerkdiensten worden verboden en de kloosters gaan dicht',tv:5,
  kern:'de vele kloosters in middeleeuws Utrecht, waar monniken en nonnen woonden, baden en werkten',
  hints:['In mij woonden monniken of nonnen.','In de middeleeuwen waren er in Utrecht heel veel van mij.','Na de Reformatie ging ik dicht; een van mij is nu een museum.'],
  les:{jong:'Vroeger waren er in Utrecht veel kloosters. Daar woonden monniken en nonnen. Ze baden, werkten en zorgden voor zieken. Later werden de kloosters gesloten. Eén klooster is nu een museum: Museum Catharijneconvent.',
       oud:'In 1050 verhuisde de Paulusabdij naar Utrecht. Daarna kwamen er steeds meer kloosters, zoals het klooster van Sint-Catharina en het nonnenklooster Oudwijk. Vanaf de dertiende eeuw kwamen er ook bedelorden en gemeenschappen van vrome vrouwen. Kloosters waren belangrijk: ze gaven onderwijs, zorgden voor armen en zieken en schreven boeken over. Na de Reformatie gingen de kloosters dicht. In 1580 werden katholieke kerkdiensten verboden. Sommige kloostergebouwen kregen een nieuwe functie, als weeshuis of school. In het Catharijneklooster zit nu Museum Catharijneconvent.'},
  vragen:['Wie woonden er in een klooster?|Monniken of nonnen|Soldaten|Koningen|Handelaars',
          'Wat deden kloosters behalve bidden?|Onderwijs geven en zorgen voor armen en zieken|Oorlog voeren|Treinen bouwen|Voetballen',
          'Wat gebeurde er in 1580?|Katholieke kerkdiensten werden verboden|De Dom werd gebouwd|De eerste trein reed|Willibrord kwam naar Utrecht',
          'Welk museum zit in een oud klooster?|Museum Catharijneconvent|Het Spoorwegmuseum|Het Rijksmuseum|Het Centraal Station'],
  open:['Hoe noemen we een man die in een klooster leeft?','monnik','een monnik','kloosterling'],
  plek:{naam:'Museum Catharijneconvent',waar:'Lange Nieuwstraat 38',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in het museum een boek dat met de hand is geschreven. Hoe lang zou dat duren?'],['abc','Schrijf je naam met mooie letters, zoals monniken deden.'],
       ['cd','Waarom waren kloosters belangrijk voor arme en zieke mensen?'],['de','Wat gebeurde er met de kloostergebouwen na de Reformatie?'],['e','Kloosters bewaarden kennis. Wat zou er verloren zijn gegaan zonder kloosters?']],
  klas:{voor:'Bespreek hoe een dag in een klooster eruitzag.',na:'Maak een eigen versierde beginletter, zoals in oude boeken.'}},
 {nr:7,titel:'Stadsrecht',periode:'1122',j:1122,g:'Keizer Hendrik V geeft Utrecht stadsrecht',tv:4,
  kern:'het jaar 1122, toen keizer Hendrik V de burgers van Utrecht stadsrecht gaf',
  hints:['Ik werd in 1122 gegeven door een keizer.','Burgers kregen tolvrijheid en een eigen rechtbank.','Het begon met ruzie over het afdammen van de Kromme Rijn.'],
  les:{jong:'In 1122 kreeg Utrecht stadsrechten van de keizer. Dat betekende dat de mensen meer vrijheid kregen. Ze mochten een muur om de stad bouwen. Ze hoefden ook minder geld te betalen als ze handel dreven.',
       oud:'Bisschop Godebald wilde de Kromme Rijn afdammen. De kooplieden waren boos, want die rivier was hun handelsroute. Daarom liet de bisschop een nieuw kanaal graven: de Vaartsche Rijn. Met Pinksteren 1122 kwam het tot een gevecht tussen mannen van de bisschop en het hof van keizer Hendrik V. De keizer koos de kant van de burgers. Op 2 juni 1122 gaf hij Utrecht stadsrecht. De burgers kregen tolvrijheid en een eigen rechtbank, en ze bouwden mee aan een stadsmuur. Utrecht is daarmee een van de oudste steden van Nederland.'},
  vragen:['Wie gaf Utrecht in 1122 stadsrecht?|Keizer Hendrik V|Bisschop Godebald|Willibrord|Karel V',
          'Waarom waren de kooplieden boos op de bisschop?|Hij wilde de Kromme Rijn afdammen|Hij wilde de Dom slopen|Hij verbood fietsen|Hij wilde naar Rome verhuizen',
          'Welk kanaal werd gegraven voor de handel?|De Vaartsche Rijn|Het Noordzeekanaal|Het Merwedekanaal|De Oudegracht',
          'Wat kregen de burgers met het stadsrecht?|Tolvrijheid en een eigen rechtbank|Een eigen koning|Gratis brood|Een eigen leger van Romeinen'],
  open:['In welk jaar kreeg Utrecht stadsrecht?','1122','in 1122'],
  plek:{naam:'Het Utrechts Archief',waar:'Hamburgerstraat 28',let:'Kijk vooraf naar de openingstijden; veel staat ook online.'},
  doe:[['ab','Vraag in het archief of je een heel oud document mag zien. Waarop is het geschreven?'],['abc','Bedenk drie regels die jij in jouw stad zou willen hebben.'],
       ['cd','Waarom koos de keizer de kant van de burgers en niet die van de bisschop?'],['de','Waarom was tolvrijheid zo belangrijk voor kooplieden?'],['e','Het originele stadsrecht is bewaard gebleven. Wat kan een historicus uit zo’n oorkonde halen, en wat niet?']],
  klas:{voor:'Leg uit wat stadsrecht is.',na:'Schrijf in de klas een eigen oorkonde met regels en een zegel.'}},
 {nr:8,titel:'De werven aan de Oudegracht',periode:'1150–1500',j:1350,g:'Werfkelders onder de straten langs de Oudegracht zijn heel gewoon',tv:4,
  kern:'de lage kades met kelders langs de Oudegracht, die samen een lange haven vormden',
  hints:['Ik lig lager dan de straat, vlak bij het water.','Onder de straat zitten mijn kelders.','Vroeger werden hier schepen geladen, nu zitten er terrassen.'],
  les:{jong:'De Oudegracht is bijzonder. Langs het water liggen lage kades: werven. Onder de straat zitten kelders. Vroeger brachten schepen hier hun spullen. Die gingen de kelders in. Nu zitten er restaurants en terrassen.',
       oud:'Kooplieden aan de Oudegracht groeven kelders onder de straat, met een deur naar het water. Op de lage kade, de werf, konden schepen hun lading lossen. In de veertiende eeuw waren zulke werfkelders heel gewoon. Rond 1500 vormden de werven en kelders samen een haven van bijna twee kilometer lang. Er stonden hijskranen en marktkramen. Toen in de twintigste eeuw de vrachtwagen kwam, werden de werven niet meer gebruikt. Nu zijn veel kelders opgeknapt en zitten er restaurants, kantoren en woningen in. Zulke werven vind je bijna nergens anders ter wereld.'},
  vragen:['Wat is een werf aan de Oudegracht?|Een lage kade langs het water|Een hoge toren|Een kerk|Een brug',
          'Waar zitten de werfkelders?|Onder de straat|Op het dak|In de Domtoren|Onder water',
          'Hoe lang was de haven met werven rond 1500 ongeveer?|Bijna twee kilometer|Tien meter|Honderd kilometer|Eén meter',
          'Waarom werden de werven later niet meer als haven gebruikt?|Vrachtwagens namen het vervoer over|De gracht bevroor voor altijd|Er kwamen te veel vissen|Het mocht niet meer van de paus'],
  open:['Hoe heet de beroemde gracht in Utrecht met werven en werfkelders?','Oudegracht','de Oudegracht','oude gracht'],
  plek:{naam:'De werven aan de Oudegracht',waar:'Oudegracht, bijvoorbeeld bij de Bakkerbrug en de Stadhuisbrug',let:'De werven hebben geen hek: blijf van de waterkant en houd kleine kinderen vast.'},
  doe:[['ab','Loop over de werf. Hoeveel deuren naar kelders tel je?'],['abc','Kijk omhoog naar de straat. Hoeveel trappen zijn er naar beneden?'],
       ['cd','Waarom was het slim om kelders direct aan het water te hebben?'],['de','Vergelijk de werf toen en nu. Wat is er hetzelfde gebleven?'],['e','Utrecht is uniek met zijn werven. Waarom zijn ze juist hier ontstaan? Denk aan het verschil tussen het water en de straat.']],
  klas:{voor:'Laat een doorsnede zien van straat, kelder en werf.',na:'Bouw een doorsnede van een werfkelder in een schoenendoos.'}},
 {nr:9,titel:'De gotische Domkerk',periode:'1254',j:1254,g:'De eerste steen van de gotische Domkerk wordt gelegd',tv:4,
  kern:'de grote gotische kerk van Utrecht en de Domtoren, de hoogste kerktoren van Nederland',
  hints:['Mijn eerste steen werd in 1254 gelegd.','Mijn toren is de hoogste kerktoren van Nederland.','In 1674 blies een storm het middelste deel van mij weg.'],
  les:{jong:'De Dom is de grote kerk van Utrecht. Het bouwen duurde heel lang. De toren is de hoogste kerktoren van Nederland. In 1674 was er een zware storm. Toen viel een deel van de kerk in. Daarom staat de toren nu los van de kerk.',
       oud:'In 1254 werd de eerste steen gelegd van een nieuwe Dom in gotische stijl, met hoge spitse bogen en grote ramen. Het geld kwam onder andere van aflaten. Aan de Domtoren werd van 1321 tot 1382 gebouwd. Met ongeveer 112 meter is het de hoogste kerktoren van Nederland. Het schip van de kerk werd nooit helemaal af: toen Luther kritiek gaf op aflaten, raakte het geld op. In 1674 blies een zware storm het schip weg. Sindsdien staan de toren en de rest van de kerk los van elkaar. Waar het schip stond, ligt nu het Domplein.'},
  vragen:['In welk jaar werd de eerste steen van de gotische Dom gelegd?|1254|1674|1122|1843',
          'Wat is bijzonder aan de Domtoren?|Het is de hoogste kerktoren van Nederland|Hij is van hout|Hij staat scheef|Hij is pas tien jaar oud',
          'Wat gebeurde er in 1674?|Een storm blies het schip van de kerk weg|De toren werd gebouwd|De kerk werd verkocht|De Romeinen kwamen terug',
          'Wat ligt er nu waar vroeger het schip van de Dom stond?|Het Domplein|Een parkeergarage|Het station|Een zwembad'],
  open:['Hoe heet het plein dat ligt waar vroeger het schip van de Dom stond?','Domplein','het Domplein','domplein'],
  plek:{naam:'De Domtoren',waar:'Domplein 9',let:'Beklimmen kan alleen met een rondleiding: kijk vooraf naar de tijden. Het zijn 465 treden.'},
  doe:[['ab','Kijk omhoog naar de Domtoren. Tel de verdiepingen die je ziet.'],['abc','Zoek op het Domplein de lijnen in de grond die laten zien waar het schip stond.'],
       ['cd','Waarom staat de Domtoren los van de kerk?'],['de','Gotische kerken hebben hoge ramen en spitse bogen. Zoek die kenmerken aan de Dom.'],['e','De bouw stopte toen de aflaathandel stopte. Wat zegt dat over hoe de kerk zijn bouwwerken betaalde?']],
  klas:{voor:'Laat het verschil zien tussen romaanse en gotische kerken.',na:'Maak een tekening van de Dom voor en na de storm van 1674.'}},
 {nr:10,titel:'Huizen als kastelen',periode:'1200–1300',j:1300,g:'Er staan tientallen stenen stadskastelen langs de Oudegracht',tv:4,
  kern:'de stenen huizen met kantelen die rijke families in de middeleeuwen langs de Oudegracht bouwden',
  hints:['Ik ben een stenen huis dat eruitziet als een kasteel.','Rijke families bouwden mij langs de Oudegracht.','Een van mij heet Oudaen en staat er nog.'],
  les:{jong:'Vroeger waren bijna alle huizen van hout. Rijke families in Utrecht bouwden huizen van steen. Ze zagen eruit als kleine kastelen, met kantelen bovenop. Een van die huizen heet Oudaen. Het staat nog steeds aan de Oudegracht.',
       oud:'Tot in de twaalfde eeuw waren de meeste huizen in Utrecht van hout. Aan het eind van die eeuw werd baksteen betaalbaarder. Rijke families bouwden toen stenen huizen langs de Oudegracht die op kastelen leken, met torens en kantelen. Zo lieten ze zien hoe machtig ze waren. Eind dertiende eeuw stonden er tientallen. Ze hadden namen als Oudaen, Fresenburg en Drakenburg. Huis Oudaen staat nog steeds aan de Oudegracht. Later bouwden ook gewone kooplieden stenen huizen, maar die waren smaller.'},
  vragen:['Waarom bouwden rijke families stenen huizen die op kastelen leken?|Om te laten zien hoe machtig ze waren|Omdat het moest van de bisschop|Omdat hout verboden was|Voor de toeristen',
          'Welk stadskasteel staat nog aan de Oudegracht?|Oudaen|Torenburg|Loevestein|Muiderslot',
          'Waarvan waren de meeste huizen tot de twaalfde eeuw gemaakt?|Van hout|Van steen|Van glas|Van ijzer',
          'Wat zijn kantelen?|De uitsparingen bovenop een muur, zoals bij een kasteel|Een soort ramen|Kelders onder de straat|Bruggen over de gracht'],
  open:['Hoe heet het middeleeuwse stadskasteel dat nog aan de Oudegracht staat?','Oudaen','huis Oudaen','Oudaan'],
  plek:{naam:'Huis Oudaen',waar:'Oudegracht 99',let:'Een restaurant en woonhuis: kijk van buiten.'},
  doe:[['ab','Kijk naar Oudaen. Waaraan zie je dat het op een kasteel lijkt?'],['abc','Zoek langs de Oudegracht nog een huis met een eigen naam op de gevel.'],
       ['cd','Waarom was steen veiliger dan hout in een stad?'],['de','Een huis als kasteel is ook een statussymbool. Welke statussymbolen zie je nu in een stad?'],['e','Vergelijk de stadskastelen met de huizen van kooplieden. Wat zegt het verschil over de verhoudingen in de stad?']],
  klas:{voor:'Laat foto’s zien van Oudaen en van een kasteel.',na:'Ontwerp een eigen stadskasteel met een naam.'}},
 {nr:11,titel:'Gildendemocratie',periode:'1273–1528',j:1304,g:'De gilden krijgen een grote stem in het bestuur van Utrecht',tv:4,
  kern:'de tijd waarin de gilden van ambachtslieden in Utrecht een grote stem hadden in het stadsbestuur',
  hints:['Wij waren clubs van ambachtslieden, zoals bakkers en smeden.','In 1341 waren er 21 van ons in Utrecht.','Keizer Karel V maakte een einde aan onze macht.'],
  les:{jong:'Vroeger hadden ambachtslieden een club: een gilde. Er was een gilde voor bakkers, voor smeden en voor schoenmakers. De gilden maakten regels over het werk. In Utrecht mochten de gilden ook meebeslissen over de stad. Dat was bijzonder.',
       oud:'Ambachtslieden in Utrecht waren georganiseerd in gilden. Een gilde regelde wie het vak mocht uitoefenen, hoe leerlingen werden opgeleid en wat de prijzen waren. In 1341 telde de stad 21 gilden. Na opstanden kregen de gilden vanaf 1304 een grote stem in het stadsbestuur. Dat noemen historici een gildendemocratie, al mochten lang niet alle inwoners meepraten. In de zestiende eeuw raakte de stad betrokken bij oorlogen. In 1528 nam keizer Karel V de macht over en was het gedaan met de invloed van de gilden.'},
  vragen:['Wat was een gilde?|Een vereniging van mensen met hetzelfde beroep|Een soort munt|Een kerkgebouw|Een schip',
          'Hoeveel gilden had Utrecht in 1341?|21|2|100|1000',
          'Wie maakte in 1528 een einde aan de macht van de gilden?|Keizer Karel V|Willibrord|Napoleon|Lodewijk Napoleon',
          'Waarom was het geen echte democratie zoals nu?|Lang niet alle inwoners mochten meepraten|Er waren geen gilden|Iedereen mocht stemmen|De paus besliste alles'],
  open:['Hoe noemen we een vereniging van ambachtslieden met hetzelfde beroep in de middeleeuwen?','gilde','een gilde','gilden'],
  plek:{naam:'De Bakkerbrug',waar:'Oudegracht, tussen de Bakkerstraat en de Lijnmarkt',let:'Drukke brug: let op fietsers.'},
  doe:[['ab','Zoek in de buurt straatnamen met een beroep erin, zoals de Bakkerstraat.'],['abc','Bedenk een wapen voor een gilde van jouw lievelingsberoep.'],
       ['cd','Waarom wilden ambachtslieden een eigen gilde?'],['de','Wat is het verschil tussen een gilde en een vakbond van nu?'],['e','Historici noemen het een gildendemocratie. Is dat woord terecht? Geef argumenten voor en tegen.']],
  klas:{voor:'Laat gildewapens zien van verschillende beroepen.',na:'Speel een vergadering van gilden die beslissen over een nieuwe regel.'}},
 {nr:12,titel:'Stichtse Landbrief',periode:'1375',j:1375,g:'Bisschop en Staten sluiten de Stichtse Landbrief',tv:4,
  kern:'een afspraak uit 1375 waarin de bisschop beloofde geen belasting te heffen of oorlog te voeren zonder toestemming van de Staten',
  hints:['Ik ben een belangrijke brief uit 1375.','In mij beloofde de bisschop geen belasting te heffen zonder toestemming.','Er zijn nog zeven exemplaren van mij bewaard.'],
  les:{jong:'In 1375 maakte de bisschop van Utrecht een afspraak met de belangrijke mensen van zijn land. Hij beloofde dat hij niet zomaar belasting zou vragen. Hij mocht ook niet zomaar oorlog voeren. Als hij zich niet aan de afspraak hield, hoefden ze niet meer naar hem te luisteren.',
       oud:'De bisschop van Utrecht was niet alleen geestelijk leider, maar ook landsheer van het Sticht Utrecht. Op 17 mei 1375 beloofde bisschop Arnold van Hoorn in de Stichtse Landbrief dat hij alleen belasting zou heffen met toestemming van de Staten: de vertegenwoordigers van de geestelijkheid, de adel en de steden. Hij zou geen buitenlanders benoemen, geen kastelen aan buitenstaanders geven en geen oorlog voeren zonder toestemming. Hield hij zich er niet aan, dan mochten de Staten hun gehoorzaamheid opzeggen. Er zijn zeven exemplaren bewaard. Het is een vroeg voorbeeld van macht die aan regels gebonden is.'},
  vragen:['Wat beloofde de bisschop in de Stichtse Landbrief?|Geen belasting heffen zonder toestemming van de Staten|Elke dag een feest te geven|De Dom af te breken|Naar Rome te verhuizen',
          'Wie zaten er in de Staten?|Vertegenwoordigers van geestelijkheid, adel en steden|Alleen kinderen|Alleen Romeinen|Alleen boeren',
          'Wat mochten de Staten doen als de bisschop zich niet aan de afspraak hield?|Hun gehoorzaamheid opzeggen|Hem naar de maan sturen|Niets|Een nieuwe paus kiezen',
          'Hoeveel exemplaren van de Landbrief zijn bewaard?|Zeven|Geen|Eén miljoen|Honderd'],
  open:['Hoe heette het gebied waar de bisschop van Utrecht landsheer was? Het … Utrecht','Sticht','het Sticht','sticht'],
  plek:{naam:'De Pandhof van de Dom',waar:'Achter de Domkerk, ingang aan het Domplein',let:'Een stille tuin: wees er rustig.'},
  doe:[['ab','Loop door de kloostergang. Hier liepen vroeger de geestelijken van de Dom.'],['abc','Schrijf een afspraak met je ouders of de klas, met wat er gebeurt als iemand zich er niet aan houdt.'],
       ['cd','Waarom wilden de Staten dat de bisschop toestemming vroeg voor belasting?'],['de','Vergelijk de Landbrief met de rol van de Tweede Kamer nu bij belastingen.'],['e','Is de Stichtse Landbrief een begin van democratie? Geef argumenten.']],
  klas:{voor:'Leg uit wat het Sticht Utrecht was.',na:'Maak een klassenlandbrief met afspraken tussen leerkracht en leerlingen.'}},
 {nr:13,titel:'Bartholomeusgasthuis',periode:'1378–1817',j:1378,g:'Het Bartholomeusgasthuis gaat voor zieken zorgen',tv:4,
  kern:'het oudste gasthuis van Utrecht dat nog bestaat, waar al eeuwen voor zieken en ouderen wordt gezorgd',
  hints:['Ik werd in de veertiende eeuw gesticht.','Ik zorgde eerst voor zieken, later voor ouderen.','Ik sta aan de Lange Smeestraat en besta nog steeds.'],
  les:{jong:'In het Bartholomeusgasthuis zorgden mensen al heel lang geleden voor zieken. Het is het oudste gasthuis van Utrecht dat er nog is. Nu wonen er oudere mensen. Het gebouw staat aan de Lange Smeestraat.',
       oud:'Het Bartholomeusgasthuis werd in 1367 gesticht en zorgde vanaf 1378 vooral voor zieken. In de middeleeuwen had Utrecht meer gasthuizen: voor mensen met de pest, met geslachtsziekten of met psychische ziekten. Na de Reformatie nam de stad de zorg over. In 1817 werden de Utrechtse gasthuizen samengevoegd. Het Bartholomeusgasthuis is het enige dat overbleef en is nog steeds in gebruik als woonplek voor ouderen. Het is een van de oudste zorginstellingen van Nederland.'},
  vragen:['Voor wie zorgde het gasthuis vanaf 1378 vooral?|Voor zieken|Voor soldaten|Voor kooplieden|Voor dieren',
          'Wie wonen er nu in het Bartholomeusgasthuis?|Oudere mensen|Studenten|Monniken|Paarden',
          'Wat gebeurde er in 1817 met de Utrechtse gasthuizen?|Ze werden samengevoegd|Ze brandden af|Ze werden scholen|Ze verhuisden naar Amsterdam',
          'In welke straat staat het Bartholomeusgasthuis?|Lange Smeestraat|Oudegracht|Maliebaan|Domplein'],
  open:['Hoe noemde men in de middeleeuwen een huis waar zieken en armen werden verzorgd?','gasthuis','een gasthuis','gasthuizen'],
  plek:{naam:'Het Bartholomeusgasthuis',waar:'Lange Smeestraat 40',let:'Er wonen mensen: kijk van buiten en wees rustig.'},
  doe:[['ab','Kijk naar de poort. Hoe oud zou het gebouw zijn?'],['abc','Bedenk wat zieke mensen nodig hebben om beter te worden.'],
       ['cd','Waarom waren er in de middeleeuwen aparte gasthuizen voor verschillende ziekten?'],['de','Vergelijk de zorg in een middeleeuws gasthuis met een ziekenhuis nu.'],['e','Wie betaalde de zorg vroeger, en wie betaalt die nu? Zoek het verschil uit.']],
  klas:{voor:'Bespreek hoe zieken vroeger werden verzorgd.',na:'Maak een poster: zorg toen en nu.'}},
 {nr:14,titel:'Suster Bertken, kluizenares',periode:'1426–1514',j:1457,g:'Suster Bertken laat zich insluiten in een cel bij de Buurkerk',tv:4,
  kern:'een vrouw die 57 jaar ingesloten leefde in een cel bij de Buurkerk en boeken schreef die gedrukt werden',
  hints:['Ik leefde 57 jaar in een kleine cel bij een kerk.','Ik schreef gedichten en gebeden.','Ik was de eerste Nederlandse vrouw van wie tekst gedrukt werd.'],
  les:{jong:'Suster Bertken woonde 57 jaar in een heel klein kamertje vast aan een kerk. Ze ging er nooit uit. Ze bad en schreef gedichten. Door een raampje kreeg ze eten. Haar gedichten werden later gedrukt in een boekje.',
       oud:'Bertken werd rond 1426 geboren als buitenechtelijke dochter van een hoge geestelijke. Ze kreeg een goede opleiding, wat bijzonder was voor een meisje. Rond 1457 liet ze zich insluiten in een cel bij de Buurkerk. Daar leefde ze als kluizenares, 57 jaar lang, tot haar dood in 1514. Ze bad, mediteerde en schreef. Haar gedichten en gebeden werden kort na haar dood gedrukt. Zo was zij de eerste Nederlandse vrouw van wie teksten in druk verschenen. In de Buurkerk zit nu Museum Speelklok.'},
  vragen:['Hoe lang leefde Suster Bertken in haar cel?|57 jaar|Eén week|Tien dagen|Drie jaar',
          'Wat is een kluizenares?|Een vrouw die alleen en afgezonderd leeft om te bidden|Een vrouw die kluizen maakt|Een koningin|Een zeevaarder',
          'Waarom is Suster Bertken bijzonder voor de Nederlandse literatuur?|Zij was de eerste Nederlandse vrouw van wie tekst gedrukt werd|Ze schreef het eerste stripboek|Ze vond de drukpers uit|Ze schreef Lof der zotheid',
          'Wat zit er nu in de Buurkerk?|Museum Speelklok|Het stadhuis|Een zwembad|Het Centraal Station'],
  open:['Bij welke kerk zat de cel van Suster Bertken?','Buurkerk','de Buurkerk','buurkerk'],
  plek:{naam:'Museum Speelklok in de Buurkerk',waar:'Steenweg 6',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Meet met stappen hoe groot een klein kamertje is. Zou jij daar kunnen wonen?'],['abc','Schrijf een kort gedicht van vier regels, zoals Bertken deed.'],
       ['cd','Waarom zou iemand ervoor kiezen om ingesloten te leven?'],['de','Waarom was het bijzonder dat een meisje rond 1430 een goede opleiding kreeg?'],['e','Bertken koos voor afzondering. Hoe kijken mensen nu naar rust en alleen zijn?']],
  klas:{voor:'Lees een gedicht van Suster Bertken voor in modern Nederlands.',na:'Houd vijf minuten stilte en schrijf op wat je dacht.'}},
 {nr:15,titel:'Paus Adrianus VI',periode:'1522',j:1522,g:'De Utrechter Adriaan Florisz wordt paus',tv:5,
  kern:'de timmermanszoon uit Utrecht die leraar van Karel V werd en de enige Nederlandse paus',
  hints:['Ik was de zoon van een timmerman uit Utrecht.','Ik was de leraar van de jonge keizer Karel V.','Ik ben de enige Nederlandse paus.'],
  les:{jong:'Adriaan was de zoon van een timmerman uit Utrecht. Hij was heel slim. Hij werd de leraar van de jonge Karel V, die later keizer werd. In 1522 werd Adriaan paus. Hij is de enige paus uit Nederland ooit.',
       oud:'Adriaan Florisz werd in 1459 in Utrecht geboren als zoon van een timmerman. Hij studeerde en werd hoogleraar in Leuven. Vanaf 1507 was hij de leraar van de jonge Karel, de latere keizer Karel V. Op 22 januari 1522 werd hij tot paus gekozen, terwijl hij in Spanje was. Hij noemde zich Adrianus VI. Hij gaf toe dat er veel mis was in de kerk, maar kon de Reformatie van Luther niet tegenhouden. Hij stierf in 1523 in Rome. In Utrecht liet hij een huis bouwen, het Paushuize, maar hij heeft het nooit gezien.'},
  vragen:['Wat maakt Adrianus VI bijzonder?|Hij is de enige Nederlandse paus|Hij bouwde de Domtoren|Hij was een Romeinse keizer|Hij was de eerste burgemeester',
          'Wiens leraar was Adriaan?|Van de jonge Karel V|Van Willibrord|Van Napoleon|Van Dick Bruna',
          'Wat was het beroep van zijn vader?|Timmerman|Bisschop|Koning|Visser',
          'Wat is het Paushuize?|Het huis dat Adrianus in Utrecht liet bouwen|Het huis van alle pausen in Rome|Een kerk in Spanje|Een museum over treinen'],
  open:['Hoe heet het huis in Utrecht dat paus Adrianus VI liet bouwen?','Paushuize','het Paushuize','paushuis'],
  plek:{naam:'Het Paushuize',waar:'Kromme Nieuwegracht 49',let:'Kijk van buiten; het gebouw is soms open voor bezoek.'},
  doe:[['ab','Zoek het beeld van de paus op de gevel. Wat heeft hij op zijn hoofd?'],['abc','Een timmermanszoon werd paus. Wat zou jij later willen worden?'],
       ['cd','Waarom was het bijzonder dat iemand met een gewone vader paus werd?'],['de','Adrianus gaf toe dat er veel mis was in de kerk. Waarom hielp dat niet tegen de Reformatie?'],['e','Adrianus zag zijn eigen huis nooit. Wat zegt dat over het leven van een machtig man in die tijd?']],
  klas:{voor:'Laat zien waar Utrecht, Leuven, Spanje en Rome liggen.',na:'Schrijf een brief van paus Adrianus aan zijn vrienden in Utrecht.'}}
];
})();

// ===== Canon van Alkmaar, deel 2: de overige 26 vensters =====
// Zelfde velden als g6-regio-alkmaar.js. Eigen teksten op basis van de feiten in de vensters (gecontroleerd 3-12-2026).
(function(){
const R = REGIO['noord-holland/alkmaar'];
R.uitgewerkt.push(
 {nr:4,titel:'Dichter bij God',periode:'1200–1600',j:1448,g:'Er komt een klooster van franciscaner monniken in Alkmaar',tv:4,
  kern:'de kloosters van Alkmaar in de middeleeuwen en wat er in 1572 mee gebeurde',
  hints:['Tussen 1394 en 1445 kwamen er vier kloosters voor vrouwen bij.','Vanaf 1448 woonden er ook franciscaner monniken.','In 1572 werden de kloosters gesloten en de stenen gebruikt voor de stadsmuur.'],
  les:{jong:'In de middeleeuwen stonden er in Alkmaar kloosters. Daar woonden monniken en zusters. Ze baden veel en zorgden voor zieken en armen. In 1572 kwam de stad in opstand tegen de Spaanse koning. Toen moesten de kloosters dicht.',
       oud:'In de middeleeuwen was het geloof overal in het leven aanwezig. Tussen 1394 en 1445 kwamen er in Alkmaar vier kloosters voor vrouwen, zoals de Oude Hof en de Witte Hof. Vanaf 1448 woonden er franciscaner monniken. In 1572 koos Alkmaar de kant van de Opstand. De geuzen namen het klooster van de franciscanen in en vijf monniken werden opgehangen. De zusters van het Clarissenklooster moesten weg; de stenen van hun klooster gingen naar de nieuwe stadsmuur. Op de plek van de Witte Hof staat nu ongeveer het Hof van Sonoy.'},
  vragen:['Wie woonden er in een klooster?|Monniken of zusters|Soldaten|Kaasdragers|De graaf en zijn familie',
          'Wat gebeurde er in 1572 met de kloosters in Alkmaar?|Ze werden gesloten|Ze werden groter gemaakt|Ze werden kaaspakhuizen|Er kwamen tien nieuwe bij',
          'Waarvoor werden de stenen van het Clarissenklooster gebruikt?|Voor de nieuwe stadsmuur|Voor de Waag|Voor het station|Voor de Grote Kerk',
          'Welk hofje staat ongeveer op de plek van de Witte Hof?|Het Hof van Sonoy|Het Huis van Zessen|Het Wildemanshofje|Het Hofje van Splinter'],
  open:['Hoe heet een gebouw waar monniken of zusters samen wonen en bidden?','klooster','een klooster','kloosters'],
  plek:{naam:'De Bagijnenstraat en het Hof van Sonoy',waar:'In de binnenstad, ten westen en noorden van de Grote Kerk',let:'Er wonen mensen in het hofje: wees stil.'},
  doe:[['ab','Zoek een straatnaam die aan een klooster doet denken. Welke vind je?'],['abc','Kijk naar het Hof van Sonoy. Waar zou de kapel van het klooster gestaan hebben?'],['bcd','Teken hoe het leven van een zuster in een klooster eruitzag: bidden, werken en eten.'],['cde','Waarom vonden de geuzen in 1572 dat de kloosters dicht moesten?'],['e','Wat zegt het geweld van 1572 over hoe fel de strijd om het geloof was? Vergelijk met nu.']],
  klas:{voor:'Bespreek: wat is een klooster, en wat deden monniken en zusters?',na:'Maak een dagrooster van een zuster in 1450.'}},
 {nr:5,titel:'De commotie van het kaas- en broodvolk',periode:'1350–1550',j:1492,g:'Het kaas- en broodvolk komt in opstand tegen een nieuwe belasting',tv:4,
  kern:'de opstand van boeren en burgers in 1491 en 1492 tegen hoge belastingen',
  hints:['Wij kwamen in opstand tegen een nieuwe belasting.','Op onze vlag stonden een kaas en een brood.','Als straf moest Alkmaar daarna zijn muren afbreken.'],
  les:{jong:'Lang geleden moesten de mensen steeds meer belasting betalen aan de graaf. Veel mensen waren arm en hadden honger. Ze werden boos en kwamen in opstand. Ze noemden zich het kaas- en broodvolk. Ze verloren de strijd. Alkmaar kreeg een zware straf.',
       oud:'Rond 1490 moesten de mensen in Holland een nieuwe belasting betalen. Veel boeren en burgers waren arm en werden woedend. In 1491 kwamen ze in Alkmaar bij elkaar om de belastingontvanger aan te pakken. Hij was al gevlucht, maar zijn huis aan de Langestraat werd geplunderd. In 1492 werd de opstand groot: het kaas- en broodvolk nam kastelen bij Alkmaar en zelfs Haarlem in. Bij Heemskerk versloeg een leger van de landsheer hen. Ongeveer 230 Alkmaarders kwamen om. Alkmaar verloor zijn stadsrechten en moest zijn muren en poorten afbreken.'},
  vragen:['Waarom kwam het kaas- en broodvolk in opstand?|Tegen een nieuwe belasting|Omdat ze een nieuwe kerk wilden|Omdat de kaasmarkt dichtging|Omdat ze naar zee wilden',
          'Wat stond er op hun vlag?|Een kaas en een brood|Een leeuw en een kroon|Een molen en een koe|Een schip en een anker',
          'Wat was de straf voor Alkmaar na de opstand?|De stad moest zijn muren en poorten afbreken|De stad kreeg een nieuwe kerk|De stad moest naar Haarlem verhuizen|De stad mocht geen kaas meer maken',
          'Waar werd het kaas- en broodvolk in 1492 verslagen?|Bij Heemskerk|Bij Den Helder|In Leiden|In Amsterdam'],
  open:['Hoe noemden de opstandelingen van 1492 zich? Het … en broodvolk','kaas','kaas- en broodvolk','het kaas- en broodvolk'],
  plek:{naam:'De Langestraat, waar de opstand begon',waar:'In het centrum, tussen het stadhuis en de Grote Kerk',let:'Een drukke winkelstraat: blijf bij elkaar.'},
  doe:[['ab','Stel je voor dat hier een boze menigte loopt. Wat zou je horen en zien?'],['abc','Ontwerp je eigen vlag voor een opstand. Wat zet je erop en waarom?'],['bcd','Waarom zouden mensen juist in deze straat bij elkaar komen?'],['cde','Was de straf voor Alkmaar eerlijk? Geef een argument voor en tegen.'],['e','Belastingen leiden vaker tot opstand. Noem een ander voorbeeld uit de geschiedenis.']],
  klas:{voor:'Bespreek: wat is belasting, en waarom betalen we die?',na:'Houd een klassengesprek: mag je in opstand komen als je het oneerlijk vindt?'}},
 {nr:7,titel:'Kunst in de kerk',periode:'1500–1600',j:1504,g:'De Meester van Alkmaar schildert de zeven werken van barmhartigheid',tv:5,
  kern:'de schilderijen in de Grote Kerk, zoals de zeven werken van barmhartigheid en het geschilderde gewelf',
  hints:['Ik ben een schilderij van zeven panelen uit 1504.','De maker kennen we niet: hij heet de Meester van Alkmaar.','Ik hang nu in het Rijksmuseum in Amsterdam.'],
  les:{jong:'In de Grote Kerk hingen vroeger veel schilderijen. Op één schilderij zie je zeven manieren om andere mensen te helpen, zoals eten geven aan wie honger heeft. Het plafond in het koor van de kerk is ook beschilderd. Daar kun je nog steeds naar kijken.',
       oud:'In 1504 maakte een schilder van wie we de naam niet kennen, de Meester van Alkmaar, zeven panelen over de werken van barmhartigheid: hongerigen eten geven, zieken bezoeken en meer. Na de Opstand werd de kerk protestants en verdween veel kunst. In 1918 werden de panelen verkocht aan het Rijksmuseum om de kerk te kunnen herstellen. Een groot altaarstuk van Maarten van Heemskerck ging al in 1581 naar Zweden. Het gewelf van het koor heeft nog een schildering van het Laatste Oordeel uit 1518–1519, die bij een restauratie weer goed zichtbaar werd.'},
  vragen:['Wat zie je op de zeven panelen uit 1504?|Zeven manieren om andere mensen te helpen|Zeven koningen van Holland|Zeven schepen van de VOC|Zeven kazen op een rij',
          'Waar hangen die panelen nu?|In het Rijksmuseum in Amsterdam|In de Waag|In het stadhuis van Alkmaar|In Zweden',
          'Waarom werden de panelen in 1918 verkocht?|Om de kerk te kunnen herstellen|Omdat niemand ze mooi vond|Omdat ze kapot waren|Omdat de oorlog begon',
          'Wat is er geschilderd op het gewelf van het koor?|Het Laatste Oordeel|De kaasmarkt|Het beleg van 1573|Een kaart van Alkmaar'],
  open:['Hoe noemen we de onbekende schilder van de zeven panelen? De Meester van …','Alkmaar','de Meester van Alkmaar','Meester van Alkmaar'],
  plek:{naam:'Het beschilderde gewelf in de Grote Kerk',waar:'Grote Kerk, Kerkplein; de zeven panelen hangen in het Rijksmuseum in Amsterdam',let:'Neem een verrekijker mee: het gewelf is hoog.'},
  doe:[['ab','Kijk omhoog naar het gewelf. Wat zie je allemaal?'],['abc','Bedenk zelf een achtste manier om iemand te helpen. Teken hem.'],['bcd','Zoek een plek in de kerk waar vroeger kunst hing of stond. Hoe zie je dat?'],['cde','Waarom verdween er na de Opstand zo veel kunst uit de kerk?'],['de','Mag een kerk kunst verkopen om het gebouw te redden? Wat vind jij?']],
  klas:{voor:'Bekijk de zeven panelen samen op de website van het Rijksmuseum.',na:'Maak met de klas een eigen paneel over helpen in je eigen buurt.'}},
 {nr:8,titel:'De school van Murmellius',periode:'1513–1517',j:1513,g:'De geleerde Murmellius wordt rector van de Latijnse school in Alkmaar',tv:5,
  kern:'de Latijnse school van Alkmaar, die beroemd werd onder de geleerde Johannes Murmellius',
  hints:['Ik kwam in 1513 uit Münster naar Alkmaar.','Ik was de baas van de Latijnse school en schreef schoolboeken.','Een school in Alkmaar is nu naar mij genoemd.'],
  les:{jong:'Vijfhonderd jaar geleden gingen sommige jongens in Alkmaar naar de Latijnse school. Daar leerden ze Latijn, de taal van de geleerden. De beroemdste meester was Murmellius. Er kwamen kinderen van heel ver naar zijn school.',
       oud:'In 1513 kwam de geleerde Johannes Murmellius uit Münster naar Alkmaar om rector te worden van de Latijnse school. Hij was een humanist: hij vond dat leerlingen de oude Griekse en Romeinse schrijvers moesten lezen. Hij schreef zelf schoolboeken. Onder hem had de school misschien wel 900 leerlingen, in een stad van ongeveer 7000 inwoners. In 1517 plunderde het leger van Grote Pier de stad en vertrok Murmellius. De school bestaat nog steeds als gymnasium en heet sinds 1933 naar hem.'},
  vragen:['Welke taal leerden de leerlingen op de Latijnse school?|Latijn|Engels|Frans|Fries',
          'Wie was de beroemde rector van de Latijnse school in Alkmaar?|Johannes Murmellius|Pieter van Foreest|Jan Arentsz|Cornelis Drebbel',
          'Waarom vertrok Murmellius in 1517?|Het leger van Grote Pier plunderde de stad|Hij werd koning|De school ging failliet|Hij ging naar Amerika',
          'Wat is een humanist?|Iemand die de oude Griekse en Romeinse schrijvers belangrijk vindt|Iemand die kaas maakt|Iemand die kastelen bouwt|Iemand die schepen bestuurt'],
  open:['Welke taal leerden de leerlingen op de Latijnse school?','Latijn','latijns','het Latijn'],
  plek:{naam:'De Schoutenstraat en het Murmellius Gymnasium',waar:'De oude Latijnse school stond bij het stadhuis aan de Schoutenstraat; het gymnasium staat nu elders in Alkmaar',let:'Vraag vooraf bij de school of je mag komen kijken.'},
  doe:[['ab','Leer drie Latijnse woorden die we nog gebruiken, zoals bus of video. Welke ken je?'],['abc','Vergelijk je eigen school met een school van vijfhonderd jaar geleden. Noem drie verschillen.'],['bcd','Waarom kwamen leerlingen van ver naar Alkmaar voor deze school?'],['cde','Waarom vonden humanisten de oude schrijvers zo belangrijk?'],['e','Een school met 900 leerlingen in een stad van 7000 inwoners: wat zegt dat over de school?']],
  klas:{voor:'Bespreek: welke vakken heb jij, en welke zouden er in 1513 zijn geweest?',na:'Schrijf een korte zin in het Latijn met hulp van een woordenlijst.'}},
 {nr:11,titel:'Jan Arentsz. en Cornelis Cooltuyn',periode:'1550–1600',j:1573,g:'Jan Arentsz roept in Alkmaar een synode bijeen om de kerk in Holland te hervormen',tv:5,
  kern:'twee Alkmaarders die de protestantse kerk in Holland mee vormgaven',
  hints:['Ik was mandenmaker en preekte buiten in de open lucht.','Ik werd de eerste dominee van de protestantse Grote Kerk.','Ik stierf in 1573, kort voor het einde van het beleg.'],
  les:{jong:'Jan Arentsz was mandenmaker. Hij preekte ook over het geloof, buiten in het veld, omdat dat in de kerk niet mocht. Toen Alkmaar protestants werd, werd hij de eerste dominee van de Grote Kerk.',
       oud:'In de zestiende eeuw wilden steeds meer mensen de kerk hervormen. Cornelis Cooltuyn was een priester die kritiek had op de kerk van Rome. Hij moest vluchten en schreef in Emden een boek over het geloof. Jan Arentsz was mandenmaker en preekte in de open lucht bij Alkmaar en Hoorn: hagenpreken. Na 1572 werd hij de eerste dominee van de protestantse Grote Kerk. In 1573 riep hij in Alkmaar een vergadering bijeen om de kerk in Holland te hervormen. Hij stierf in augustus 1573, tijdens het beleg.'},
  vragen:['Wat was het beroep van Jan Arentsz?|Mandenmaker|Kaasdrager|Molenaar|Ridder',
          'Wat is een hagenpreek?|Een preek buiten in de open lucht|Een preek in de Waag|Een preek op een schip|Een preek op de radio',
          'Wat werd Jan Arentsz na 1572?|De eerste dominee van de protestantse Grote Kerk|Burgemeester van Alkmaar|Graaf van Holland|Kapitein van de schutterij',
          'Waar schreef Cornelis Cooltuyn zijn boek over het geloof?|In Emden|In Rome|In Alkmaar|In Madrid'],
  open:['Hoe heet een preek buiten in de open lucht?','hagenpreek','een hagenpreek','hagepreek','hagenpreken'],
  plek:{naam:'De kerkzaal van de Grote Kerk',waar:'Grote Kerk, Kerkplein',let:'Kijk vooraf wanneer de kerk open is.'},
  doe:[['ab','Ga in de kerk zitten en luister. Waarom was het fijn om hier te preken in plaats van buiten?'],['abc','Zoek de preekstoel. Waarom staat die zo hoog?'],['bcd','Waarom was het gevaarlijk om in de jaren 1560 een hagenpreek te houden?'],['cde','Wat veranderde er in de kerk toen die protestants werd? Kijk om je heen.'],['e','Godsdienstvrijheid: wat betekent het nu, en wat betekende het in 1573?']],
  klas:{voor:'Bespreek het verschil tussen katholiek en protestant.',na:'Schrijf een krantenbericht over een hagenpreek bij Alkmaar.'}},
 {nr:14,titel:'Bakermat van de industriewindmolen',periode:'1550–1600',j:1586,g:'In Alkmaar komt de eerste papiermolen op windkracht ter wereld',tv:5,
  kern:'hoe in Alkmaar de eerste windmolens voor de industrie kwamen, zoals voor olie en papier',
  hints:['In 1582 kwam er op een bolwerk van Alkmaar een oliemolen.','In 1586 kwam hier de eerste papiermolen op windkracht ter wereld.','Ik werkte niet met water of paarden, maar met de wind.'],
  les:{jong:'Molens kunnen meer dan water wegmalen. In Alkmaar bouwden mensen al heel vroeg molens die werk deden. De ene molen maakte olie van zaadjes. Een andere maakte papier. De wind deed het zware werk.',
       oud:'Molens werden eerst gebruikt om graan te malen of water weg te pompen. In Alkmaar kwamen tussen 1582 en 1596 molens die de wind gebruikten voor de industrie. In 1582 kwam er een oliemolen op een bolwerk van de stad: de eerste industriële windmolen van Holland. In 1586 kreeg een papiermaker toestemming voor de eerste papiermolen op windkracht ter wereld. Er kwamen ook molens voor hennep en voor het bewerken van stof. Later werd de Zaanstreek het grote molengebied, maar Alkmaar was er eerder.'},
  vragen:['Wat maakte de molen uit 1586 in Alkmaar?|Papier|Kaas|Schoenen|Bier',
          'Waar stond de eerste industriële windmolen van Holland in 1582?|Op een bolwerk van Alkmaar|Op het Waagplein|In de Beemster|Op Texel',
          'Wat leverde de kracht voor deze molens?|De wind|Stoom|Elektriciteit|Paarden',
          'Wat maakte een oliemolen?|Olie uit zaadjes|Benzine|Kaas uit melk|Brood uit meel'],
  open:['Wat leverde de kracht voor de industriemolens in Alkmaar?','wind','de wind','windkracht'],
  plek:{naam:'Molen van Piet op de oude stadswal',waar:'Aan de singel in Alkmaar, op een oud bolwerk',let:'De molen is niet elke dag open; kijk vooraf naar de openingstijden.'},
  doe:[['ab','Waarom staat de molen hoog op de wal?'],['abc','Tel de wieken. Uit welke richting komt de wind?'],['bcd','Bedenk drie dingen die je met een windmolen kunt maken.'],['cde','Waarom was het slim om molens op de bolwerken te zetten?'],['e','Windmolens toen en windturbines nu: wat is hetzelfde en wat is anders?']],
  klas:{voor:'Maak in de klas een papieren molentje en kijk wanneer het het hardst draait.',na:'Maak een poster: van zaadje tot olie, of van lompen tot papier.'}},
 {nr:15,titel:'Alkmaar pakt nieuw land',periode:'1600–1650',j:1635,g:'De Schermer is drooggemalen',tv:6,
  kern:'hoe Alkmaarders geld staken in het droogmaken van de Heerhugowaard en de Schermer',
  hints:['Ik was eerst een groot meer bij Alkmaar.','Rijke Alkmaarders betaalden mee om mij droog te maken.','In 1635 was ik droog: nu ben ik een polder.'],
  les:{jong:'Rijke mensen uit Alkmaar betaalden mee om grote meren droog te maken. Zo kwam er nieuw land bij. Ze hoopten er geld mee te verdienen met boerderijen. Zo ontstonden de Heerhugowaard en de Schermer.',
       oud:'Na 1600 investeerden rijke Alkmaarders in droogmakerijen: de Zijpe, de Wieringerwaard en de Beemster. Daarna volgden de Heerhugowaard (1631) en de Schermer (1635). Alkmaar zelf kocht honderden hectaren grond. Het werk was erg duur: de Schermer kostte zo’n 2,5 miljoen gulden. De stad leende veel geld en kwam in de problemen. Alkmaar eiste wel dat er een vaart door de Schermer kwam, de Noordervaart, van Alkmaar naar Schermerhorn.'},
  vragen:['Welk meer bij Alkmaar was in 1635 drooggemalen?|De Schermer|De Zuiderzee|Het Haarlemmermeer|Het Markermeer',
          'Waarom staken rijke Alkmaarders geld in droogmakerijen?|Ze hoopten te verdienen aan het nieuwe land|Ze wilden een meer om in te zwemmen|Ze wilden de Spanjaarden tegenhouden|Ze moesten van de koning',
          'Welk probleem kreeg de stad Alkmaar door de droogmakerijen?|Ze had veel geld geleend|Ze kwam onder water te staan|Ze had te veel koeien|Ze verloor de kaasmarkt',
          'Welke vaart moest er door de Schermer komen?|De Noordervaart|Het Noordzeekanaal|De Amstel|De Zaan'],
  open:['Welke vaart loopt door de Schermer van Alkmaar naar Schermerhorn?','Noordervaart','de Noordervaart'],
  plek:{naam:'De Noordervaart naar Schermerhorn',waar:'Van Alkmaar door de Schermer naar Schermerhorn: een mooie fietsroute',let:'Fiets op het fietspad en houd afstand van het water.'},
  doe:[['ab','Kijk naar het land. Hoe zie je dat hier vroeger water was?'],['abc','Tel tijdens de tocht de molens die je ziet.'],['bcd','Waarom zijn de wegen en sloten in de Schermer zo recht?'],['cde','Wie werd er rijk van een droogmakerij, en wie niet?'],['e','Was het droogmaken een goede investering voor de stad Alkmaar? Weeg voor- en nadelen.']],
  klas:{voor:'Bekijk een kaart van de Schermer: zoek de rechte lijnen.',na:'Reken uit: hoeveel voetbalvelden is 630 hectare? (Een veld is ongeveer 0,7 hectare.)'}},
 {nr:16,titel:'Schutterij bestormt stadhuis',periode:'1600–1650',j:1609,g:'De schutterij bezet het stadhuis van Alkmaar',tv:6,
  kern:'de ruzie over het geloof in 1609, toen de schutterij het stadhuis bezette',
  hints:['Ik was de gewapende burgerwacht van de stad.','Eind 1609 bezette ik het stadhuis.','Ik bleef er ongeveer acht weken.'],
  les:{jong:'Ruim vierhonderd jaar geleden hadden de mensen in Alkmaar ruzie over het geloof. De schutterij was een groep gewapende burgers. Zij waren het niet eens met het stadsbestuur. Ze gingen in het stadhuis zitten en bleven daar weken.',
       oud:'Na 1600 ontstond in de protestantse kerk een ruzie tussen strenge en ruimdenkende gelovigen. In Alkmaar botsten twee dominees. Eind 1609 won een groep rond burgemeester Schagen de verkiezing van het stadsbestuur. De schutterij, de gewapende burgerwacht, was het daar niet mee eens en bezette ongeveer acht weken het stadhuis. Begin 1610 grepen de Staten van Holland in. In 1618 kwam prins Maurits naar Alkmaar en zette een nieuw stadsbestuur neer.'},
  vragen:['Wat was de schutterij?|De gewapende burgerwacht van de stad|Een groep kaasdragers|Het leger van Spanje|Een schietvereniging voor kinderen',
          'Waarover ging de ruzie in Alkmaar rond 1609?|Over het geloof en het stadsbestuur|Over de prijs van kaas|Over voetbal|Over de trein',
          'Hoelang bezette de schutterij het stadhuis?|Ongeveer acht weken|Eén uur|Tien jaar|Een dag',
          'Wie zette in 1618 een nieuw stadsbestuur neer?|Prins Maurits|Karel V|Napoleon|Graaf Floris V'],
  open:['Hoe heette de gewapende burgerwacht van een stad?','schutterij','de schutterij','schutters'],
  plek:{naam:'Het stadhuis aan de Langestraat',waar:'Langestraat in het centrum',let:'Het stadhuis is een werkplek. Kijk van buiten, of vraag een rondleiding aan.'},
  doe:[['ab','Kijk naar de voorkant van het stadhuis. Wat zie je bovenaan?'],['abc','Tel de ramen en deuren. Hoe zou je het stadhuis bezetten, en hoe verdedigen?'],['bcd','Wie zitten er nu in het stadhuis, en hoe worden zij gekozen?'],['cde','Waarom was een ruzie over het geloof toen ook een ruzie over de macht?'],['e','Vergelijk de bezetting van 1609 met een demonstratie nu. Wat is er anders?']],
  klas:{voor:'Bespreek: hoe kiezen we nu een gemeentebestuur?',na:'Speel een gemeenteraadsvergadering na over een onderwerp uit de klas.'}},
 {nr:17,titel:'Alkmaars Gouden Eeuw',periode:'1650–1700',j:1646,g:'Het grote orgel van de Grote Kerk is af',tv:6,
  kern:'kunst en cultuur in Alkmaar in de zeventiende eeuw, zoals het grote orgel en de schilder Caesar van Everdingen',
  hints:['Aan mij werd van 1639 tot 1646 gewerkt.','Caesar van Everdingen beschilderde mijn grote luiken.','Je vindt mij achter in de Grote Kerk.'],
  les:{jong:'In de Gouden Eeuw was Alkmaar een rijke stad. Er woonden schilders en dichters. In de Grote Kerk kwam een enorm orgel. De luiken van het orgel zijn beschilderd door een schilder uit Alkmaar.',
       oud:'In de zeventiende eeuw bloeide de kunst in Alkmaar. In 1631 richtten schilders een eigen gilde op. Tussen 1639 en 1646 kwam in de Grote Kerk een groot orgel. De architect Jacob van Campen ontwierp de kast en de Alkmaarse schilder Caesar van Everdingen beschilderde de luiken. In het Stedelijk Museum hangt een schilderij van Pieter Saenredam van de kerk van binnen. Ook de dichteres Tesselschade Roemers Visscher woonde jarenlang in Alkmaar.'},
  vragen:['Wie beschilderde de luiken van het grote orgel?|Caesar van Everdingen|Rembrandt|Vincent van Gogh|Pieter Saenredam',
          'Wanneer was het grote orgel af?|1646|1254|1824|1954',
          'Wat richtten schilders in Alkmaar in 1631 op?|Een eigen gilde|Een voetbalclub|Een krant|Een school',
          'Wat schilderde Pieter Saenredam van Alkmaar?|De Grote Kerk van binnen|De kaasmarkt|Het station|Het beleg'],
  open:['Welk muziekinstrument kwam er tussen 1639 en 1646 in de Grote Kerk?','orgel','een orgel','het orgel'],
  plek:{naam:'Het grote orgel en het Stedelijk Museum',waar:'Grote Kerk aan het Kerkplein; Stedelijk Museum aan het Canadaplein',let:'Soms is er een orgelconcert: een mooie kans om het orgel te horen.'},
  doe:[['ab','Kijk naar de luiken van het orgel. Wat zie je erop?'],['abc','Hoeveel pijpen denk je dat het orgel heeft? Schat en vraag het daarna na.'],['bcd','Zoek in het museum het schilderij van Saenredam. Wat is hetzelfde als nu in de kerk?'],['cde','Waarom gaven rijke steden in de Gouden Eeuw zo veel geld uit aan kunst?'],['e','Een schilderij van een kerkinterieur: is dat een betrouwbare bron? Wat kun je ermee?']],
  klas:{voor:'Luister naar een opname van een kerkorgel.',na:'Ontwerp zelf luiken voor een orgel met een verhaal uit de geschiedenis van Alkmaar.'}},
 {nr:18,titel:'Kennis met praktisch nut',periode:'1600–1650',j:1572,g:'De uitvinder Cornelis Drebbel wordt in Alkmaar geboren',tv:5,
  kern:'geleerden uit Alkmaar, zoals de arts Pieter van Foreest en de uitvinder Cornelis Drebbel',
  hints:['Ik werd in 1572 in Alkmaar geboren.','Ik maakte een kaart van Alkmaar en bedacht allerlei uitvindingen.','In Londen voer ik met een duikboot onder de Theems.'],
  les:{jong:'Uit Alkmaar kwamen slimme mensen. Pieter van Foreest was een beroemde dokter. Cornelis Drebbel was een uitvinder. Hij bouwde zelfs een boot die onder water kon varen.',
       oud:'Pieter van Foreest werd in 1521 in Alkmaar geboren en werd een beroemde arts. Zijn medische boeken werden bijna tweehonderd jaar gebruikt. Hij ligt begraven in de Grote Kerk. Cornelis Drebbel werd in 1572 in Alkmaar geboren. Hij maakte in 1597 een kaart van Alkmaar en bedacht veel uitvindingen. Hij werkte in Engeland en Praag en bouwde in Londen een duikboot die onder de Theems voer. Hij stierf in 1633 in Londen.'},
  vragen:['Wat bouwde Cornelis Drebbel in Londen?|Een duikboot|Een windmolen|Een kasteel|Een trein',
          'Wat was het beroep van Pieter van Foreest?|Arts|Schilder|Molenaar|Kaashandelaar',
          'Waar ligt Pieter van Foreest begraven?|In de Grote Kerk van Alkmaar|In Londen|In Praag|In de Waag',
          'Wat maakte Drebbel in 1597 van Alkmaar?|Een kaart|Een orgel|Een schilderij van de kaasmarkt|Een standbeeld'],
  open:['Wat bouwde Cornelis Drebbel die onder de Theems kon varen?','duikboot','een duikboot','onderzeeboot','een onderzeeboot'],
  plek:{naam:'Het graf van Pieter van Foreest in de Grote Kerk',waar:'Grote Kerk, Kerkplein',let:'Kijk vooraf wanneer de kerk open is.'},
  doe:[['ab','Zoek een grafsteen in de vloer van de kerk. Wat staat erop?'],['abc','Bedenk zelf een uitvinding die Alkmaar nodig heeft. Teken hem.'],['bcd','Zoek de grafsteen van Van Foreest. Met welke beroemde Griekse arts wordt hij vergeleken?'],['cde','Waarom gingen uitvinders zoals Drebbel naar het buitenland?'],['e','Hoe kon een uitvinder in 1600 geld verdienen met een idee? Denk aan octrooien.']],
  klas:{voor:'Bespreek: wat is een uitvinding? Noem er samen tien.',na:'Houd een uitvindersbeurs in de klas.'}},
 {nr:19,titel:'De Alkmaarder Hout',periode:'1700–1800',j:1607,g:'Alkmaar begint met het planten van de Hout',tv:6,
  kern:'het stadspark de Alkmaarderhout, aangelegd vanaf 1607 buiten de stadsmuren',
  hints:['Ik ben een park dat al in 1607 werd aangelegd.','In 1902 kreeg ik een nieuw ontwerp, met slingerende paden.','Je kunt bij mij naar de herten kijken.'],
  les:{jong:'De Alkmaarderhout is een groot park in Alkmaar. Het is al meer dan vierhonderd jaar oud. Vroeger wandelden rijke mensen er en speelden ze er spelletjes. Nu kun je er de herten bekijken.',
       oud:'Vanaf 1607 plantte Alkmaar bomen buiten de zuidelijke stadsmuur: de Hout. Mensen gingen er wandelen en speelden er kolf, een soort golf. In oorlogstijd in 1672 werden veel bomen gekapt en later weer geplant. In 1902 werd het park opnieuw ontworpen in Engelse landschapsstijl, met slingerende paden en een hertenkamp. Er waren paardenrennen en vanaf 1920 een sportpark, waar later AZ speelde.'},
  vragen:['Wanneer begon Alkmaar met het planten van de Hout?|1607|1954|1824|1254',
          'Welk spel speelden mensen vroeger in de Hout?|Kolf|Voetbal|Tennis|Hockey',
          'Welke dieren kun je in de Alkmaarderhout bekijken?|Herten|Leeuwen|Olifanten|Pinguïns',
          'Hoe noem je de stijl van het park uit 1902, met slingerende paden?|Engelse landschapsstijl|Franse barokstijl|Romeinse stijl|Gotische stijl'],
  open:['Naar welke dieren kun je kijken in de Alkmaarderhout?','herten','hert','de herten'],
  plek:{naam:'De Alkmaarderhout en het hertenkamp',waar:'Stadspark aan de zuidkant van de binnenstad',let:'Voer de dieren niet zelf.'},
  doe:[['ab','Tel de herten. Hoeveel zie je er?'],['abc','Zoek de oudste en dikste boom die je kunt vinden. Hoeveel kinderen passen er om de stam?'],['bcd','Lopen de paden recht of krom? Waarom koos de ontwerper daarvoor?'],['cde','Waarom wilde een stad in 1607 een park buiten de muren?'],['e','Wat zegt een stadspark over hoe een stad over gezondheid en vrije tijd denkt? Toen en nu.']],
  klas:{voor:'Bekijk een plattegrond van de Hout uit vroeger en nu.',na:'Ontwerp je eigen park voor Alkmaar.'}},
 {nr:21,titel:'Physica en het Nut',periode:'1750–1800',j:1782,g:'Twaalf Alkmaarders richten het genootschap Physica op',tv:7,
  kern:'de verlichting in Alkmaar: burgers die samen proeven deden en onderwijs voor iedereen wilden',
  hints:['Ik werd in 1782 opgericht door twaalf burgers.','Op het dak van mijn huis aan het Verdronkenoord stond een sterrenwacht.','Ik liet in 1785 ballonnen op om te zien hoever ze kwamen.'],
  les:{jong:'In de achttiende eeuw wilden mensen veel leren over de natuur. In Alkmaar kwamen burgers bij elkaar om proeven te doen. Ze keken naar de sterren en lieten ballonnen op. Ze wilden ook dat meer kinderen naar school konden.',
       oud:'In de verlichting vonden mensen dat je met je verstand en met proeven de wereld kon begrijpen. In 1782 richtten twaalf Alkmaarders het genootschap Physica op. Ze kochten een huis aan het Verdronkenoord, met een sterrenwacht op het dak en een botanische tuin. In 1785 lieten ze ballonnen op om te meten hoever die vlogen. De Maatschappij tot Nut van ’t Algemeen, opgericht in 1784, kreeg ook een afdeling in Alkmaar. Die zette een bibliotheek en een spaarbank op en hielp met het opleiden van onderwijzers.'},
  vragen:['Wat deden de leden van Physica?|Ze deden samen proeven over de natuur|Ze maakten kaas|Ze speelden toneel|Ze bouwden schepen',
          'Wat stond er op het dak van het huis van Physica?|Een sterrenwacht|Een windmolen|Een klokkentoren|Een zwembad',
          'Wat zette het Nut in Alkmaar op?|Een bibliotheek en een spaarbank|Een voetbalclub|Een ziekenhuis|Een treinstation',
          'Wat vonden denkers van de verlichting?|Dat je met je verstand de wereld kunt begrijpen|Dat je nooit vragen mag stellen|Dat alleen de koning mag leren|Dat boeken gevaarlijk zijn'],
  open:['Hoe noemen we de tijd waarin mensen vonden dat je je verstand moest gebruiken? De …','verlichting','de verlichting','Verlichting'],
  plek:{naam:'Het Verdronkenoord',waar:'Gracht aan de oostkant van de binnenstad, bij de Vismarkt',let:'Langs het water: blijf van de kant.'},
  doe:[['ab','Kijk omhoog naar de daken. Op welk dak zou jij een sterrenwacht zetten?'],['abc','Laat in de klas of thuis een ballon met een kaartje op (met toestemming). Hoever komt hij?'],['bcd','Waarom zouden burgers zelf een bibliotheek en een spaarbank oprichten?'],['cde','Wat heeft de verlichting met school voor iedereen te maken?'],['e','Burgers die samen kennis delen: welke vormen daarvan bestaan er nu?']],
  klas:{voor:'Doe een eenvoudige natuurproef in de klas.',na:'Schrijf op wat jij zou willen onderzoeken als je lid was van Physica.'}},
 {nr:22,titel:'Revolutie in Alkmaar',periode:'1780–1800',j:1795,g:'In Alkmaar wordt een vrijheidsboom geplant voor het stadhuis',tv:7,
  kern:'de patriotten en de Franse tijd in Alkmaar, van vrijheidsboom tot de terugkeer van de Oranjes',
  hints:['In januari 1795 werd ik voor het stadhuis geplant.','Ik stond voor vrijheid, gelijkheid en broederschap.','Ik was een symbool van de revolutie.'],
  les:{jong:'Rond 1795 wilden veel mensen meer te zeggen hebben over het land. Ze heetten patriotten. Toen de stadhouder vluchtte, plantten ze in Alkmaar een vrijheidsboom. Later kwam Nederland bij Frankrijk. In 1813 kwam er weer een Oranje aan de macht.',
       oud:'Patriotten wilden meer invloed voor burgers en minder macht voor de stadhouder. In 1787 werden ze verslagen met hulp van Pruisische soldaten. In januari 1795 vluchtte stadhouder Willem V naar Engeland, en in Alkmaar nam een revolutionair comité de macht over. Voor het stadhuis werd een vrijheidsboom geplant. In maart 1795 kwam er een gekozen stadsbestuur. In 1810 werd Nederland een deel van het Franse keizerrijk. In november 1813 hing een Alkmaarder de prinsenvlag aan de Waagtoren: de Franse tijd was voorbij.'},
  vragen:['Wat werd er in 1795 voor het stadhuis van Alkmaar geplant?|Een vrijheidsboom|Een appelboom|Een kerstboom|Een eik voor de koning',
          'Wat wilden de patriotten?|Meer invloed voor burgers|Meer macht voor de stadhouder|Een Spaanse koning|Geen kaasmarkt meer',
          'Wat gebeurde er in 1810 met Nederland?|Het werd deel van het Franse keizerrijk|Het kreeg een nieuwe kaasmarkt|Het werd onafhankelijk van Spanje|Het kreeg de eerste trein',
          'Waar werd in november 1813 de prinsenvlag gehesen?|Aan de Waagtoren|Op het station|Op het stadion|Aan een molen'],
  open:['Wat werd er in 1795 als symbool van de revolutie geplant? Een …','vrijheidsboom','een vrijheidsboom'],
  plek:{naam:'De Waagtoren en het stadhuis',waar:'Waagplein en Langestraat in het centrum',let:'Op vrijdag in het seizoen is het Waagplein druk door de kaasmarkt.'},
  doe:[['ab','Waar zou de vrijheidsboom gestaan hebben? Zoek een goede plek.'],['abc','Kijk naar de Waagtoren. Waarom hing je juist daar een vlag op?'],['bcd','Vrijheid, gelijkheid en broederschap: wat betekenen die drie woorden?'],['cde','Waarom waren niet alle Alkmaarders blij met de patriotten?'],['e','Was 1795 een echte revolutie of vooral een machtswissel? Leg uit.']],
  klas:{voor:'Bespreek: wat is een revolutie?',na:'Maak een vlag of poster met een eigen motto voor de klas.'}},
 {nr:23,titel:'Alkmaar onder Fontein Verschuir',periode:'1813–1838',j:1815,g:'Gijsbert Fontein Verschuir wordt burgemeester van Alkmaar',tv:8,
  kern:'burgemeester Fontein Verschuir, die Alkmaar na de Franse tijd met harde hand bestuurde',
  hints:['Ik werd in 1815 burgemeester van Alkmaar.','Ik zorgde dat het Noordhollandsch Kanaal door de stad kwam.','Ik gaf mijn eigen familie graag een goede baan.'],
  les:{jong:'Na de Franse tijd had Alkmaar een strenge burgemeester: Fontein Verschuir. Hij liet veel bouwen, zoals een weeshuis en een waterpomp bij de Grote Kerk. Hij zorgde ook dat het grote kanaal door de stad kwam.',
       oud:'Gijsbert Fontein Verschuir werd in 1815 een van de burgemeesters van Alkmaar en vanaf 1824 de enige. Hij was streng en gaf familieleden graag een goede baan: zijn zoon werd op zijn tweeëntwintigste stadssecretaris. Zijn grootste wapenfeit was dat het Noordhollandsch Kanaal door Alkmaar kwam. Hij liet ook een weeshuis, een vleeshal en een waterpomp bij de Grote Kerk bouwen. Na de grondwet van 1848 mochten burgers hun bestuur rechtstreeks kiezen, al waren dat in Alkmaar slechts ongeveer 216 mannen.'},
  vragen:['Welk groot werk kwam er dankzij Fontein Verschuir door Alkmaar?|Het Noordhollandsch Kanaal|De eerste spoorlijn|De Waag|Het stadion',
          'Hoe bestuurde Fontein Verschuir de stad?|Streng en met harde hand|Samen met alle inwoners|Vanuit Amsterdam|Hij deed bijna niets',
          'Wat betekent het als je familie een baan geeft omdat het familie is?|Vriendjespolitiek|Democratie|Verlichting|Belasting',
          'Hoeveel kiezers had Alkmaar ongeveer na 1848?|Ongeveer 216|Ongeveer 50.000|Iedereen boven de 18|Niemand'],
  open:['In welk jaar werd Fontein Verschuir burgemeester van Alkmaar?','1815'],
  plek:{naam:'De Accijnstoren aan de Bierkade',waar:'Waar de Bierkade en de Mient samenkomen, aan het water',let:'Langs het water: blijf van de kant.'},
  doe:[['ab','Kijk naar de toren. Waarvoor zou je zo’n torentje aan het water gebruiken?'],['abc','Accijns is belasting op goederen. Welke goederen kwamen hier per schip binnen?'],['bcd','Zoek een gebouw dat in de tijd van Fontein Verschuir is gebouwd.'],['cde','Is het goed als een burgemeester zijn familie aan banen helpt? Leg uit.'],['e','Hoe veranderde de grondwet van 1848 wie de stad mocht besturen?']],
  klas:{voor:'Bespreek: wat doet een burgemeester?',na:'Schrijf een brief aan de burgemeester van nu met één idee voor de stad.'}},
 {nr:26,titel:'Cornelis Bosman',periode:'1850–1900',j:1864,g:'Cornelis Bosman begint een stoombootdienst vanuit Alkmaar',tv:8,
  kern:'de ondernemer Cornelis Bosman, met zoutziederij, stoomboten en een scheepswerf',
  hints:['Ik werd in 1830 in Akersloot geboren.','In 1864 begon ik een stoombootdienst van Alkmaar naar Zaandam.','Later kocht ik een scheepswerf.'],
  les:{jong:'Cornelis Bosman was een ondernemer. Dat is iemand die een eigen bedrijf begint. Hij liet stoomboten varen van Alkmaar naar andere steden. Hij had ook een scheepswerf, waar boten werden gebouwd.',
       oud:'Cornelis Bosman werd in 1830 geboren in Akersloot. Zijn familie had in Alkmaar een zoutziederij, waar zout werd gemaakt. In 1864 begon hij een stoombootdienst, eerst van Alkmaar naar Zaandam. Toen in 1865 de trein naar Den Helder kwam, vervoerde hij reizigers per boot van Alkmaar naar Amsterdam. In 1870 kocht hij een scheepswerf. Zo hielp hij Alkmaar met de industrie in de negentiende eeuw. Hij overleed in 1911.'},
  vragen:['Wat is een ondernemer?|Iemand die een eigen bedrijf begint|Iemand die in een kerk preekt|Iemand die de stad bestuurt|Iemand die kaas draagt',
          'Waarmee vervoerde Bosman reizigers?|Met stoomboten|Met vliegtuigen|Met bussen|Met paard en wagen',
          'Wat werd er gemaakt in een zoutziederij?|Zout|Kaas|Papier|Olie',
          'Wat kocht Bosman in 1870?|Een scheepswerf|Een kasteel|Een voetbalclub|Een krant'],
  open:['Waarmee voeren de boten van Bosman? Typ het woord.','stoom','stoomkracht','met stoom'],
  plek:{naam:'Het Hondsbosch en de Zeglis',waar:'Aan de overkant van het Noordhollandsch Kanaal, aan de oostkant van de binnenstad',let:'Langs het water: blijf van de kant.'},
  doe:[['ab','Welke boten zie je nu op het water?'],['abc','Waar zou je een scheepswerf bouwen? Zoek een goede plek.'],['bcd','Waarom was vervoer over water vroeger zo belangrijk voor Alkmaar?'],['cde','Wat veranderde de stoommachine voor de schepen?'],['e','Hoe kon één ondernemer een hele stad veranderen? Geef een voorbeeld van nu.']],
  klas:{voor:'Bespreek: hoe werkt een stoommachine?',na:'Bedenk een eigen bedrijf voor Alkmaar en maak er een reclame voor.'}},
 {nr:27,titel:'Het rijke roomse leven',periode:'1850–1900',j:1863,g:'De bouw van de katholieke Dominicuskerk in Alkmaar begint',tv:8,
  kern:'hoe katholieken in Alkmaar in de negentiende eeuw weer eigen grote kerken mochten bouwen',
  hints:['Na 1853 mochten katholieken weer volop eigen kerken hebben.','In Alkmaar ontwierp Pierre Cuypers twee katholieke kerken.','Van de Dominicuskerk staat nu alleen nog een toren.'],
  les:{jong:'Lang mochten katholieken hun geloof niet openlijk vieren. In de negentiende eeuw mocht dat weer. Toen bouwden ze in Alkmaar grote, mooie kerken. Van één kerk staat nu alleen nog een toren.',
       oud:'Na de Opstand mochten katholieken hun geloof lang niet openlijk vieren. In de negentiende eeuw veranderde dat. Rond 1850 was ongeveer 41 procent van de Alkmaarders katholiek. De architect Pierre Cuypers, die ook het Rijksmuseum ontwierp, bouwde in Alkmaar de Dominicuskerk aan het Laat (1863–1865) en de Sint-Laurentiuskerk aan het Verdronkenoord. Later kwamen er meer kerken bij. Omdat steeds minder mensen naar de kerk gingen, werd de Dominicuskerk in 1985 afgebroken. Er staat nog een toren van.'},
  vragen:['Welke bekende architect ontwierp katholieke kerken in Alkmaar?|Pierre Cuypers|Jacob van Campen|Caesar van Everdingen|Murmellius',
          'Wat gebeurde er in 1985 met de Dominicuskerk?|Ze werd afgebroken|Ze werd een museum|Ze kreeg een nieuw orgel|Ze werd protestants',
          'Welk deel van de Alkmaarders was rond 1850 katholiek?|Ongeveer 41 procent|Bijna niemand|Iedereen|Ongeveer 1 procent',
          'Welk ander bekend gebouw ontwierp Pierre Cuypers?|Het Rijksmuseum|De Waag van Alkmaar|Het Binnenhof|De Grote Kerk van Alkmaar'],
  open:['Hoe heet de architect van de Dominicuskerk, die ook het Rijksmuseum ontwierp?','Cuypers','Pierre Cuypers','P.J.H. Cuypers'],
  plek:{naam:'De toren bij winkelcentrum De Domus',waar:'Aan het Laat in het centrum; de Sint-Laurentiuskerk staat aan het Verdronkenoord',let:'Een druk winkelgebied: blijf bij elkaar.'},
  doe:[['ab','Zoek de oude kerktoren tussen de winkels. Wat valt je op?'],['abc','Hoe zou de kerk eruit hebben gezien? Teken hem erbij.'],['bcd','Vergelijk de Sint-Laurentiuskerk met de Grote Kerk. Wat lijkt erop, wat is anders?'],['cde','Waarom bouwden katholieken na 1853 juist zulke grote en opvallende kerken?'],['e','Een kerk wordt afgebroken voor winkels: wat zegt dat over de veranderde samenleving?']],
  klas:{voor:'Bespreek: wat is de verzuiling?',na:'Maak een tijdlijn van de Dominicuskerk: bouw, gebruik, sloop.'}},
 {nr:28,titel:'De dame van het borstbeeld',periode:'1850–1900',j:1840,g:'Truitje Bosboom-Toussaint schrijft Het Huis Lauernesse',tv:8,
  kern:'de Alkmaarse schrijfster Truitje Bosboom-Toussaint, die beroemd werd met historische romans',
  hints:['Ik werd in 1812 in Alkmaar geboren als dochter van een apotheker.','Ik schreef historische romans, zoals Het Huis Lauernesse.','In 1912 kreeg ik een borstbeeld aan de Kennemerstraatweg.'],
  les:{jong:'Truitje Bosboom-Toussaint was een schrijfster uit Alkmaar. Ze schreef spannende boeken over de geschiedenis. Ze werd zo beroemd dat Alkmaar een beeld van haar hoofd en schouders maakte: een borstbeeld.',
       oud:'Anna Louisa Geertruida Toussaint, Truitje genoemd, werd in 1812 in Alkmaar geboren als dochter van een apotheker. Ze schreef historische romans. Het Huis Lauernesse (1840) gaat over de tijd van de Reformatie. Ze schreef ook een verhaal over de Alkmaarse uitvinder Drebbel. In 1851 trouwde ze met de schilder Johannes Bosboom en verhuisde ze naar Den Haag. In 1870 werd ze als eerste vrouw lid van de Maatschappij der Nederlandse Letterkunde. Voor haar honderdste verjaardag kreeg ze in 1912 een borstbeeld in Alkmaar.'},
  vragen:['Wat schreef Truitje Bosboom-Toussaint?|Historische romans|Kookboeken|Wetten|Krantenberichten over voetbal',
          'Wat is een borstbeeld?|Een beeld van iemands hoofd en schouders|Een beeld van een paard|Een schilderij|Een grafsteen',
          'Waarom kreeg ze in 1912 een borstbeeld?|Voor haar honderdste verjaardag|Omdat ze burgemeester werd|Omdat ze een kasteel bouwde|Omdat ze het beleg won',
          'Wat was bijzonder aan 1870 voor haar?|Ze werd als eerste vrouw lid van een belangrijke schrijversvereniging|Ze werd koningin|Ze bouwde een school|Ze vond de duikboot uit'],
  open:['Hoe heet een beeld van iemands hoofd en schouders?','borstbeeld','een borstbeeld','buste'],
  plek:{naam:'Het borstbeeld aan de Kennemerstraatweg',waar:'Aan het begin van de Kennemerstraatweg, aan de zuidkant van de binnenstad',let:'Let op het verkeer.'},
  doe:[['ab','Kijk naar het borstbeeld. Hoe ziet de schrijfster eruit?'],['abc','Staat er een tekst bij het beeld? Schrijf hem op.'],['bcd','Bedenk een titel voor een spannend boek over Alkmaar.'],['cde','Waarom was het in 1870 bijzonder dat een vrouw lid werd van een schrijversvereniging?'],['e','Een historische roman: is dat geschiedenis of fantasie? Wat kun je er als historicus mee?']],
  klas:{voor:'Lees samen het begin van een historisch kinderboek.',na:'Schrijf een eigen kort historisch verhaal dat in Alkmaar speelt.'}},
 {nr:29,titel:'Alkmaar is mij de liefste plek op aarde',periode:'1850–1900',j:1875,g:'Het museum van Alkmaar gaat open',tv:8,
  kern:'Cornelis Willem Bruinvis, die de geschiedenis van Alkmaar verzamelde en beschermde',
  hints:['Ik was apotheker en daarna hoofdredacteur van de krant.','Ik schreef meer dan driehonderd artikelen over de geschiedenis van Alkmaar.','Dankzij mij werd de toren van het Hof van Sonoy niet afgebroken.'],
  les:{jong:'Cornelis Willem Bruinvis hield heel veel van Alkmaar. Hij schreef over de geschiedenis van de stad en maakte tekeningen van oude gebouwen. Hij zorgde ervoor dat een oude toren niet werd afgebroken.',
       oud:'Cornelis Willem Bruinvis (1829–1922) was apotheker en werd in 1874 hoofdredacteur van de Alkmaarsche Courant. Hij schreef meer dan driehonderd artikelen en boekjes over de geschiedenis van Alkmaar en maakte veel tekeningen. In 1875 hielp hij de toren van het Hof van Sonoy te redden van de sloop. In datzelfde jaar ging het stedelijk museum open. Hij hielp ook de vereniging op te richten die elk jaar het Alkmaars Ontzet viert. Hij liet zijn bezit na aan de stad.'},
  vragen:['Wat deed Bruinvis voor de geschiedenis van Alkmaar?|Hij schreef erover en beschermde oude gebouwen|Hij brak oude gebouwen af|Hij verhuisde naar Amsterdam|Hij bouwde het station',
          'Welke toren hielp Bruinvis in 1875 redden?|De toren van het Hof van Sonoy|De toren van de Waag|De toren van kasteel Torenburg|De Accijnstoren',
          'Wat was Bruinvis vanaf 1874?|Hoofdredacteur van de Alkmaarsche Courant|Burgemeester|Dominee|Voetballer',
          'Wat ging er in 1875 open in Alkmaar?|Het stedelijk museum|Het station|De kaasmarkt|Het stadion'],
  open:['Welke toren werd in 1875 van de sloop gered? De toren van het Hof van …','Sonoy','Hof van Sonoy','het Hof van Sonoy'],
  plek:{naam:'De toren van het Hof van Sonoy',waar:'Hof van Sonoy, ingang aan de Nieuwesloot',let:'Er wonen mensen in het hofje: wees stil.'},
  doe:[['ab','Kijk naar de toren. Wat zou er gebeurd zijn als hij was afgebroken?'],['abc','Maak een tekening van de toren, net als Bruinvis deed.'],['bcd','Zoek een ander oud gebouw in de buurt. Zou jij het bewaren? Waarom?'],['cde','Waarom vinden we het belangrijk om oude gebouwen te bewaren?'],['e','Wie beslist wat erfgoed is? Bedenk wie daar nu over meepraten.']],
  klas:{voor:'Bespreek: wat is een monument?',na:'Kies een gebouw in de schoolbuurt en schrijf er een kort artikel over.'}},
 {nr:30,titel:'Alkmaar winkelstad',periode:'1900–1910',j:1904,g:'In de Langestraat opent een nieuwe kledingwinkel die nog steeds bestaat',tv:9,
  kern:'hoe Alkmaar in de twintigste eeuw een winkelstad werd, met het Laat en de Langestraat',
  hints:['In de twintigste eeuw schoof het winkelhart van oost naar west.','Rond 1904 begonnen er winkels die later heel groot werden.','Je loopt door mij als je in Alkmaar gaat winkelen.'],
  les:{jong:'In Alkmaar kun je goed winkelen. Al meer dan honderd jaar zijn er winkels in de Langestraat en op het Laat. Sommige winkels bestaan al heel lang. Vroeger waren de winkels klein en werden ze gerund door één familie.',
       oud:'In de twintigste eeuw verschoof het winkelhart van Alkmaar van de oostkant naar de westkant van de stad. Rond 1904 begonnen er familiebedrijven die later groot werden, zoals een kledingzaak aan het begin van de Langestraat en een meubelzaak die uitgroeide tot een groot bedrijf aan de Noorderkade. Veel kleine winkels zijn later opgegaan in winkelketens. Toch heeft Alkmaar nog winkels die al meer dan honderd jaar bestaan.'},
  vragen:['Welke straten zijn bekende winkelstraten in Alkmaar?|Het Laat en de Langestraat|De Munnikenweg en de Westerweg|De Noordervaart en de Zeglis|De Kennemerstraatweg en de Bergerweg',
          'Wat gebeurde er met veel kleine familiewinkels?|Ze gingen op in winkelketens|Ze werden kerken|Ze werden molens|Ze werden allemaal groter',
          'Naar welke kant van de stad verschoof het winkelhart?|Naar de westkant|Naar de oostkant|Naar het station|Naar de polder',
          'Wat is een winkelketen?|Veel winkels met dezelfde naam en eigenaar|Een ketting die je in een winkel koopt|Een markt op het plein|Een winkel in een molen'],
  open:['Hoe noem je een groep winkels met dezelfde naam in veel steden? Een winkel…','keten','winkelketen','een winkelketen'],
  plek:{naam:'Het Laat en de Langestraat',waar:'De winkelstraten in het centrum',let:'Druk: spreek een vaste plek af.'},
  doe:[['ab','Tel in één straat hoeveel winkels er zijn.'],['abc','Zoek een winkel die er al heel lang zit. Hoe zie je dat?'],['bcd','Kijk boven de etalages. Zie je oude gevels of jaartallen?'],['cde','Wat zijn de voor- en nadelen van winkelketens voor een stad?'],['e','Online winkelen verandert de stad. Wat betekent dat voor het Laat en de Langestraat?']],
  klas:{voor:'Bekijk oude foto’s van winkelstraten op de website van het Regionaal Archief.',na:'Maak een foto-vergelijking: vroeger en nu.'}},
 {nr:31,titel:'Harde koppen zijn dat hier!',periode:'1890–1910',j:1902,g:'Sigarenmakers in Alkmaar gaan in staking',tv:9,
  kern:'hoe arbeiders in Alkmaar zich organiseerden voor betere lonen en meer rechten',
  hints:['In 1890 richtten sigarenmakers de eerste vakbond van Alkmaar op.','In 1902 legden tien sigarenmakers hun werk neer.','Na vier dagen kregen ze hun zin.'],
  les:{jong:'Rond 1900 werkten veel mensen lang en verdienden ze weinig. Arbeiders gingen samenwerken om betere afspraken te maken. Soms legden ze hun werk neer. Dat heet staken.',
       oud:'Rond 1900 werkten arbeiders lange dagen voor weinig loon. In Alkmaar richtten sigarenmakers in 1890 de eerste vakbond op. In 1902 staakten tien sigarenmakers in de Kraanbuurt; na vier dagen kregen ze een vergoeding. In 1900 kwam de Vlaamse priester Daens spreken in een volle zaal. Arbeiders richtten een kiesvereniging op, en in 1901 kwam er een arbeider in de gemeenteraad. Zo kregen arbeiders langzaam meer invloed.'},
  vragen:['Wat is een vakbond?|Een groep werknemers die samen opkomt voor betere afspraken|Een winkel voor gereedschap|Een sportclub|Een bank',
          'Wat betekent staken?|Je werk neerleggen om iets af te dwingen|Een stok in de grond zetten|Extra hard werken|Op vakantie gaan',
          'Welke arbeiders richtten in 1890 de eerste vakbond van Alkmaar op?|Sigarenmakers|Kaasdragers|Molenaars|Schutters',
          'Wat bereikten de stakers van 1902?|Een vergoeding na vier dagen|Ze werden allemaal ontslagen|Ze kregen een eigen fabriek|Niets'],
  open:['Hoe noem je het als werknemers hun werk neerleggen om iets af te dwingen?','staking','staken','een staking'],
  plek:{naam:'De Kraanbuurt',waar:'In de binnenstad van Alkmaar',let:'Een woonbuurt: wees rustig.'},
  doe:[['ab','Kijk naar de huizen. Hoe groot waren de huizen van arbeiders?'],['abc','Hoe lang zou een werkdag in 1900 duren? Vergelijk met de werkdag van een volwassene nu.'],['bcd','Waarom werkten arbeiders samen in een vakbond?'],['cde','Waarom vonden fabriekseigenaren stakingen gevaarlijk?'],['e','Welke rechten van werknemers van nu zijn er dankzij vakbonden gekomen?']],
  klas:{voor:'Bespreek: wat is een eerlijk loon?',na:'Houd een debat: mag je staken?'}},
 {nr:33,titel:'Van Gasthuis tot MCA',periode:'1900–nu',j:1974,g:'Twee ziekenhuizen in Alkmaar gaan samen verder',tv:10,
  kern:'de geschiedenis van de zorg in Alkmaar, van middeleeuws gasthuis tot groot ziekenhuis',
  hints:['Ik begon in 1341 als gasthuis aan de Langestraat.','Later kwamen er een protestants en een katholiek ziekenhuis.','In 1974 gingen die twee samen verder.'],
  les:{jong:'Vroeger werden zieke mensen verzorgd in een gasthuis, vaak door zusters. Later kwamen er ziekenhuizen met dokters en verpleegkundigen. Nu heeft Alkmaar een groot ziekenhuis.',
       oud:'In 1341 begon aan de Langestraat het Onze Lieve Vrouwegasthuis, waar nu het stadhuis staat. Een ander gasthuis werd na 1573 de Waag. Later kwamen er een stadsziekenhuis en een katholiek ziekenhuis. Het stadsziekenhuis verhuisde in 1930 naar de Wilhelminalaan. In 1974 gingen de twee ziekenhuizen samen verder als het Medisch Centrum Alkmaar. Zo werd de zorg steeds groter en moderner.'},
  vragen:['Wat was een gasthuis in de middeleeuwen?|Een huis waar zieken en armen werden verzorgd|Een hotel voor rijke reizigers|Een café|Een school',
          'Wat werd er van een gasthuis na 1573?|De Waag|Het station|De Grote Kerk|Het stadion',
          'Wat gebeurde er in 1974 met de twee ziekenhuizen?|Ze gingen samen verder|Ze werden gesloten|Ze verhuisden naar Amsterdam|Ze werden kerken',
          'Waar staat nu het stadhuis?|Op de plek van een middeleeuws gasthuis|Op de plek van kasteel Torenburg|In de Alkmaarderhout|In de Schermer'],
  open:['Hoe heette een huis in de middeleeuwen waar zieken werden verzorgd?','gasthuis','een gasthuis','gasthuizen'],
  plek:{naam:'Het ziekenhuis aan de Wilhelminalaan',waar:'Wilhelminalaan, ten westen van de binnenstad',let:'Een ziekenhuis is geen uitje: kijk alleen van buiten en wees rustig.'},
  doe:[['ab','Welke mensen werken er in een ziekenhuis? Noem er vijf.'],['abc','Loop van het stadhuis naar de Waag: twee plekken waar vroeger zieken lagen.'],['bcd','Hoe zag de zorg eruit zonder medicijnen zoals we die nu hebben?'],['cde','Waarom gingen een katholiek en een protestants ziekenhuis in 1974 samen?'],['e','Wie betaalde vroeger de zorg, en wie nu? Vergelijk.']],
  klas:{voor:'Bespreek: wat doe je als je ziek bent, en wat deed je in 1400?',na:'Maak een tijdlijn van de zorg in Alkmaar.'}},
 {nr:35,titel:'Stadshart hing aan zijden draad',periode:'1958–nu',j:1958,g:'Een plan om de grachten van Alkmaar te dempen leidt tot veel protest',tv:10,
  kern:'het plan uit 1958 om de grachten te dempen, dat na veel protest niet doorging',
  hints:['In 1958 lag er een plan om mij te dempen voor het verkeer.','Veel inwoners kwamen in actie om mij te redden.','In 1967 werd besloten dat ik mocht blijven.'],
  les:{jong:'Rond 1958 kwamen er steeds meer auto’s. Iemand bedacht een plan: de grachten van Alkmaar dichtgooien en er wegen van maken. Veel mensen waren daar boos over. Ze kwamen in actie. Daarom heeft Alkmaar nu nog zijn mooie grachten.',
       oud:'Na de oorlog kwamen er steeds meer auto’s. In 1958 lag er een plan van de stadsontwerper om grachten in de binnenstad te dempen en een ringweg aan te leggen. Grachten als de Mient en het Verdronkenoord zouden verdwijnen. Er kwam veel protest, ook van de vereniging Oud Alkmaar en zelfs van het ministerie. In 1967 werd besloten dat alle grachten bleven. Dat de binnenstad er nu zo uitziet, komt door die inwoners.'},
  vragen:['Wat was het plan van 1958?|De grachten dempen voor het verkeer|Een nieuwe kaasmarkt bouwen|Een kasteel herbouwen|De Grote Kerk afbreken',
          'Waarom kwam dat plan er?|Er kwamen steeds meer auto’s|De grachten stonken naar kaas|De Spanjaarden kwamen terug|Er was te veel water',
          'Hoe liep het af?|In 1967 werd besloten dat de grachten bleven|Alle grachten werden gedempt|De stad verhuisde|Er kwam een snelweg door de kerk',
          'Wie protesteerde tegen het plan?|Veel inwoners en de vereniging Oud Alkmaar|Niemand|Alleen de burgemeester|De kaasdragers van Gouda'],
  open:['Hoe noem je het als je een gracht dichtgooit met zand?','dempen','demping','een gracht dempen'],
  plek:{naam:'Het Luttik Oudorp en de Mient',waar:'Grachten in het oosten van de binnenstad',let:'Langs het water: blijf van de kant.'},
  doe:[['ab','Stel je voor dat hier een drukke weg loopt. Wat zou je missen?'],['abc','Tel de bruggen die je ziet.'],['bcd','Zoek een straat met Gedempte in de naam. Wat was daar vroeger?'],['cde','Waarom was het protest zo succesvol?'],['e','Verkeer of erfgoed: hoe zou je dat nu afwegen? Noem een actueel voorbeeld.']],
  klas:{voor:'Bekijk een oude plattegrond met alle grachten.',na:'Schrijf een protestbrief uit 1958 tegen het plan.'}},
 {nr:36,titel:'Welkom in Alkmaar',periode:'1960–nu',j:1604,g:'Alkmaar is de eerste stad in Holland die Joden officieel toestaat',tv:6,
  kern:'mensen die door de eeuwen heen naar Alkmaar kwamen om er te wonen en te werken',
  hints:['Al in 1604 mochten Joden zich officieel in Alkmaar vestigen.','Later kwamen er handelaren uit Duitsland en werkers uit Italië.','Vanaf de jaren zestig kwamen er ook mensen uit Turkije en Marokko.'],
  les:{jong:'Door alle eeuwen heen kwamen er mensen van ver weg in Alkmaar wonen. Ze kwamen om te werken of om een veilige plek te vinden. Ze namen hun eigen gewoontes en eten mee. Zo werd Alkmaar een stad met veel verschillende mensen.',
       oud:'Alkmaar is altijd een stad van nieuwkomers geweest. In 1604 was Alkmaar de eerste stad in Holland die Joden officieel toestond. Later kwamen er handelaren uit Duitsland, die winkels begonnen. In de twintigste eeuw kwamen er werkers uit Italië en Spanje, en vanaf 1964 uit Turkije en Marokko. In 1953 opende er een Chinees restaurant. Van ongeveer 8000 inwoners in 1560 groeide de stad tot meer dan 90.000 in 2000.'},
  vragen:['Welke stad stond als eerste in Holland Joden officieel toe?|Alkmaar|Amsterdam|Haarlem|Leiden',
          'Waarom kwamen mensen naar Alkmaar?|Om te werken of een veilige plek te vinden|Omdat het verplicht was|Alleen voor de kaasmarkt|Omdat er geen andere steden waren',
          'Vanaf wanneer kwamen er werkers uit Turkije en Marokko?|Vanaf 1964|Vanaf 1254|Vanaf 1573|Vanaf 1865',
          'Hoeveel inwoners had Alkmaar ongeveer in 2000?|Meer dan 90.000|Ongeveer 800|Ongeveer 8000|Meer dan een miljoen'],
  open:['Hoe noem je iemand die in een nieuw land of een nieuwe stad komt wonen?','nieuwkomer','immigrant','migrant','een nieuwkomer'],
  plek:{naam:'Een wandeling door je eigen buurt',waar:'In de buurt van je school of je huis',let:'Vraag niemand naar persoonlijke dingen. Kijk alleen naar winkels, gebouwen en namen.'},
  doe:[['ab','Zoek winkels of restaurants met eten uit een ander land. Welke landen vind je?'],['abc','Zoek een gebouw van een geloof dat niet christelijk is.'],['bcd','Welke straatnamen of winkelnamen komen uit een andere taal?'],['cde','Waarom kwamen mensen in verschillende tijden naar Alkmaar? Noem drie redenen.'],['e','Wat betekent het voor een stad om altijd nieuwkomers te hebben? Geef voorbeelden uit de geschiedenis van Alkmaar.']],
  klas:{voor:'Bespreek met de klas: welke woorden in het Nederlands komen uit een andere taal?',na:'Maak een kaart van de wereld met de landen waar je tijdens de wandeling iets van hebt gezien.'}},
 {nr:37,titel:'De roerige jaren zestig',periode:'1960–1969',j:1964,g:'De Beatles spelen in de veilinghal van Blokker, niet ver van Alkmaar',tv:10,
  kern:'de jaren zestig in Alkmaar: beatmuziek, jongeren met eigen ideeën en acties',
  hints:['In 1964 speelden de Beatles niet ver van Alkmaar.','Jongeren gingen naar bandjes luisteren in jazzclubs en zalen.','Jongeren kwamen in actie om een oude buurt te redden.'],
  les:{jong:'In de jaren zestig veranderde er veel. Jongeren luisterden naar nieuwe muziek, zoals die van de Beatles. Ze droegen andere kleren en hadden hun eigen ideeën. Ze wilden meer te zeggen hebben.',
       oud:'In de jaren zestig kregen jongeren meer vrije tijd en geld. Ze luisterden naar beatmuziek: in 1964 speelden de Beatles in de veilinghal van Blokker. In Alkmaar traden beatbands op, bijvoorbeeld in het Gulden Vlies. Jongeren hadden eigen ontmoetingsplekken op het Laat en de Houttil. Er kwamen acties, zoals voor het behoud van de Spoorbuurt. De jaren zestig waren een tijd van protest en vernieuwing.'},
  vragen:['Welke beroemde band speelde in 1964 niet ver van Alkmaar?|De Beatles|De Rolling Stones|Queen|ABBA',
          'Wat veranderde er in de jaren zestig voor jongeren?|Ze kregen meer vrije tijd en eigen ideeën|Ze moesten allemaal in het leger|Ze mochten niet meer naar school|Ze moesten in de fabriek werken',
          'Waarvoor kwamen jongeren in actie?|Voor het behoud van de Spoorbuurt|Voor een nieuw kasteel|Tegen de kaasmarkt|Voor meer belasting',
          'Hoe heet de muziek van bands als de Beatles?|Beatmuziek|Klassieke muziek|Middeleeuwse muziek|Kerkmuziek'],
  open:['Hoe heet de Engelse band die in 1964 in de veilinghal van Blokker speelde?','Beatles','de Beatles','The Beatles'],
  plek:{naam:'Het Laat en de Houttil van de jaren zestig',waar:'In het centrum',let:'Blijf bij elkaar.'},
  doe:[['ab','Vraag thuis welke muziek opa en oma vroeger luisterden.'],['abc','Zoek een plek waar jongeren nu samenkomen. Wat is anders dan in 1965?'],['bcd','Luister een liedje van de Beatles. Waarom vonden ouders dat toen wild?'],['cde','Waarom kwamen jongeren in de jaren zestig in actie?'],['e','Vergelijk jongerenprotest in de jaren zestig met nu.']],
  klas:{voor:'Luister naar beatmuziek uit 1964.',na:'Maak een poster voor een beatconcert in Alkmaar in 1965.'}},
 {nr:38,titel:'Groeikern Alkmaar',periode:'1972–nu',j:1972,g:'Alkmaar wordt een groeikern en krijgt veel nieuwe wijken',tv:10,
  kern:'hoe Alkmaar na 1972 groeide van ongeveer 50.000 naar 94.000 inwoners',
  hints:['In 1972 werd ik aangewezen om snel te groeien.','Daardoor kwamen er wijken als Huiswaard en Daalmeer bij.','Oudorp en Koedijk hoorden daarna bij mij.'],
  les:{jong:'Rond 1972 waren er te weinig huizen in de grote steden. Daarom moest Alkmaar groeien. Er kwamen nieuwe wijken met veel huizen, zoals in Alkmaar-Noord. Een oude buurt bij het station bleef gelukkig bewaard.',
       oud:'In 1972 werd Alkmaar een groeikern: de stad moest woningen bouwen voor mensen uit de drukke Randstad. Oudorp en Koedijk werden bij Alkmaar gevoegd. Er kwamen nieuwe wijken, zoals Huiswaard en het Daalmeer in Alkmaar-Noord. De stad groeide van ongeveer 50.000 naar 94.000 inwoners. De oude Spoorbuurt zou eerst worden afgebroken, maar werd na protest juist opgeknapt.'},
  vragen:['Wat is een groeikern?|Een stad die is aangewezen om snel te groeien|Een stad zonder huizen|Een dorp met een kasteel|Een stad met een kaasmarkt',
          'Welke dorpen werden in 1972 bij Alkmaar gevoegd?|Oudorp en Koedijk|Haarlem en Leiden|Texel en Vlieland|Bergen en Egmond',
          'Welke wijken kwamen er in Alkmaar-Noord?|Huiswaard en het Daalmeer|De Jordaan en de Pijp|Het Gooi|Het Westland',
          'Wat gebeurde er met de Spoorbuurt?|Die werd na protest opgeknapt in plaats van afgebroken|Die werd een polder|Die werd een stadion|Die verdween onder water'],
  open:['Hoe noemen we een stad die is aangewezen om snel te groeien? Een …','groeikern','een groeikern'],
  plek:{naam:'De Spoorbuurt',waar:'Tussen het station en de binnenstad',let:'Een woonbuurt: wees rustig.'},
  doe:[['ab','Kijk naar de huizen. Zijn ze oud of nieuw? Hoe zie je dat?'],['abc','Vergelijk de Spoorbuurt met een nieuwe wijk. Noem drie verschillen.'],['bcd','Waarom wilden mensen deze oude buurt bewaren?'],['cde','Waarom moest Alkmaar in de jaren zeventig zo veel huizen bouwen?'],['e','Woningnood toen en nu: wat zijn de overeenkomsten?']],
  klas:{voor:'Zoek op de kaart wanneer de wijk van de school is gebouwd.',na:'Ontwerp een wijk voor de toekomst.'}},
 {nr:39,titel:'Het Gulden Vlies',periode:'1563–1992',j:1563,g:'Het Gulden Vlies wordt voor het eerst genoemd als herberg',tv:5,
  kern:'de herberg en het theater Het Gulden Vlies, al eeuwen een plek voor gezelligheid en vermaak',
  hints:['Al in 1563 was ik een herberg.','Later werd ik ook een theater.','Op de plek van mijn zaal staat nu een beeld van Rudi Carrell.'],
  les:{jong:'Het Gulden Vlies is een heel oud café in Alkmaar. Al bijna vijfhonderd jaar komen mensen er samen. Vroeger was er ook een theater. Een beroemde tv-presentator uit Alkmaar, Rudi Carrell, begon daar.',
       oud:'Het Gulden Vlies wordt al in 1563 genoemd als herberg. Tijdens het beleg van 1573 logeerden er belangrijke gasten van de Opstand. Rond 1900 werd het gebouw groter en kwam er een zaal. Na een brand in een ander theater in 1912 werd het Gulden Vlies het theater van Alkmaar. In 1992 was de laatste voorstelling en werd de zaal gesloopt. Op die plek staat nu een beeld van Rudi Carrell, die in Alkmaar werd geboren en hier begon.'},
  vragen:['Wat was het Gulden Vlies in 1563?|Een herberg|Een kasteel|Een klooster|Een molen',
          'Wat werd het Gulden Vlies na 1912 ook?|Een theater|Een ziekenhuis|Een station|Een school',
          'Wie staat er als beeld op de plek van de oude zaal?|Rudi Carrell|Willem van Oranje|Murmellius|Napoleon',
          'Wanneer was de laatste voorstelling in de zaal?|1992|1563|1912|1254'],
  open:['Hoe heet de beroemde tv-presentator uit Alkmaar van wie er een beeld staat?','Rudi Carrell','Carrell','Rudi'],
  plek:{naam:'Het Gulden Vlies en het beeld van Rudi Carrell',waar:'Koorstraat en de Rudi Carrellplaats in het centrum',let:'Het is een café: kijk van buiten.'},
  doe:[['ab','Zoek het beeld van Rudi Carrell. Wat doet hij?'],['abc','Kijk naar de gevel van het Gulden Vlies. Zie je een gouden vacht?'],['bcd','Waarom zou een herberg bij een stadspoort een goed idee zijn?'],['cde','Wat zegt een plek die bijna vijfhonderd jaar een café is over een stad?'],['e','Hoe veranderde vermaak van herberg via theater naar televisie en internet?']],
  klas:{voor:'Bekijk een fragment van een tv-programma van Rudi Carrell.',na:'Maak een eigen theatervoorstelling van vijf minuten over Alkmaar.'}}
);
R.intro = 'Alkmaar is een van de oudste steden van Noord-Holland. De stad groeide op een strook zand tussen veen en water, werd beroemd door het beleg van 1573 en door de kaasmarkt, en ligt midden in een land van molens en droogmakerijen. Alle veertig vensters van de canon zijn hier uitgewerkt.';
})();

// ===== De Gelderse canon, vensters 14 tot en met 25 (vervolg op g6-regio-gelderland.js) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
(function(){
const R = REGIO['gelderland/gelderland'];
R.uitgewerkt.push(
 {nr:14,titel:'Stadhouders van Gelre',periode:'1578–1795',j:1685,g:'Stadhouder Willem III laat Paleis Het Loo bouwen',tv:6,
  kern:'de Oranjes, die eeuwenlang stadhouder van Gelderland waren en er land, jachtgebieden en paleizen hadden',
  hints:['Wij waren de Oranjes in Gelderland.','Ons eerste Gelderse bezit was Buren.','Wij jaagden graag op de Veluwe en bouwden daar een paleis.'],
  les:{jong:'De familie van Oranje was lang de baas in Gelderland. Ze waren stadhouder. Ze hadden veel land. Op de Veluwe gingen ze graag op jacht. Daarom bouwden ze bij Apeldoorn een prachtig paleis: Het Loo.',
       oud:'Het eerste Gelderse bezit van de Oranjes was het graafschap Buren. Dat kreeg Willem van Oranje in 1551 door zijn huwelijk met Anna van Egmond. Later kochten de Oranjes meer gebieden, die geld en macht opleverden. Ze kochten ook jachtgebieden, zoals het Hof te Dieren en Het Loo, en bouwden daar jachtkastelen. Stadhouder Willem III liet Paleis Het Loo bouwen. Van het eind van de zestiende tot het eind van de achttiende eeuw waren zeven Oranjes stadhouder van Gelderland.'},
  vragen:['Wat was het eerste Gelderse bezit van de Oranjes?|Het graafschap Buren|De stad Nijmegen|De Achterhoek|Het eiland Texel',
          'Waarom kochten de Oranjes land op de Veluwe?|Om te jagen|Om goud te zoeken|Om rijst te verbouwen|Om een haven te bouwen',
          'Bij welke stad staat Paleis Het Loo?|Apeldoorn|Arnhem|Zutphen|Ede',
          'Hoe kreeg Willem van Oranje het graafschap Buren?|Door zijn huwelijk met Anna van Egmond|Door een oorlog|Door een loterij|Hij kocht het van Karel de Grote'],
  open:['Welke stadhouder liet Paleis Het Loo bouwen?','Willem III','Willem de Derde','koning-stadhouder Willem III'],
  plek:{naam:'Paleis Het Loo',waar:'Koninklijk Park, Apeldoorn',let:'Koop kaartjes vooraf. De tuinen zijn een bezoek op zich waard.'},
  doe:[['ab','Loop door de tuin. Welke vormen zie je in de perken?'],['abc','Zoek in het paleis een jachttafereel. Welke dieren zie je?'],
       ['cd','Waarom was jagen zo belangrijk voor de Oranjes?'],['de','Wat is het verschil tussen een stadhouder en een koning?'],['e','Waarom hebben Oranjes eeuwenlang zo veel macht gehad in Gelderland?']],
  klas:{voor:'Laat een kaart van de Veluwe zien met de jachtgebieden.',na:'Ontwerp in groepjes een barokke paleistuin.'}},
 {nr:15,titel:'Arnhem als drukkerscentrum',periode:'ca. 1600–1800',j:1620,g:'In Arnhem verschijnt een van de eerste weekkranten',tv:6,
  kern:'de drukkersfamilie in Arnhem die meer dan honderd jaar boeken, regels van de Staten en een van de eerste kranten drukte',
  hints:['Ik was een drukkerij in Arnhem.','Ik drukte de regels van de Staten van Gelre.','Rond 1620 drukte ik een van de eerste kranten.'],
  les:{jong:'In Arnhem was vroeger een belangrijke drukkerij. Daar maakten ze boeken en papieren met regels voor het land. Rond 1620 drukten ze ook een van de eerste kranten. Dat was één vel papier met nieuws.',
       oud:'In 1599 werd Jan Jansz in Arnhem drukker van de Staten van Gelre. Hij begon een familie van drukkers die meer dan honderd jaar in Arnhem werkte. Rond 1620 drukte hij een van de eerste wekelijkse kranten van de Noordelijke Nederlanden: één los vel. Later nam zijn schoonzoon de drukkerij over. In 1653 verscheen er een groot boek over de geschiedenis van Gelderland, met kaarten en plattegronden. Na 1718 leidde een dochter, Elisabeth, de drukkerij.'},
  vragen:['Wat drukte Jan Jansz rond 1620?|Een van de eerste weekkranten|Een stripboek|Bankbiljetten|Postzegels',
          'Hoe zag die eerste krant eruit?|Eén los vel papier|Een dik tijdschrift|Een scherm|Een boek van honderd bladzijden',
          'Wie leidde de drukkerij na 1718?|Een dochter, Elisabeth|De hertog|De bisschop|Een Franse koning',
          'Voor wie drukte Jan Jansz de regels?|De Staten van Gelre|De paus|De keizer van China|De VOC'],
  open:['Hoe heet een krant die één keer per week verschijnt?','weekkrant','een weekkrant','weekblad'],
  plek:{naam:'Het Gelders Archief',waar:'Arnhem',let:'Kijk vooraf of er een tentoonstelling of open dag is.'},
  doe:[['ab','Maak je eigen krant van één vel met nieuws uit je klas.'],['abc','Stempel je naam met letters van aardappel of gum. Let op: spiegelbeeld!'],
       ['cd','Waarom was de drukpers zo belangrijk voor het verspreiden van nieuws?'],['de','Waarom bleef een drukkerij vaak in één familie?'],['e','Vergelijk een krant van rond 1620 met nieuws op je telefoon nu.']],
  klas:{voor:'Laat een foto van een oude drukpers zien.',na:'Maak een klassenkrant in de stijl van 1620.'}},
 {nr:16,titel:'Van Riebeeck en Van Rensselaer',periode:'ca. 1600–1700',j:1652,g:'Jan van Riebeeck uit Culemborg sticht een post aan de Kaap',tv:6,
  kern:'twee Gelderse pioniers overzee: Jan van Riebeeck aan de Kaap en Kiliaen van Rensselaer in Noord-Amerika',
  hints:['Wij kwamen allebei uit Gelderland.','De een begon een post in Zuid-Afrika.','De ander had een kolonie aan de rivier de Hudson.'],
  les:{jong:'Jan van Riebeeck kwam uit Culemborg. Hij voer met drie schepen naar het zuiden van Afrika. Daar begon hij een post waar schepen vers eten konden halen. Kiliaen van Rensselaer had een stuk land in Amerika, maar hij is er zelf nooit geweest.',
       oud:'De handel overzee ging vooral vanuit Holland en Zeeland, maar ook Gelderland had pioniers. Jan van Riebeeck werd in 1619 in Culemborg geboren. De VOC stuurde hem met drie schepen naar Kaap de Goede Hoop om een verversingspost te bouwen, waar schepen op weg naar Azië vers voedsel en water konden halen. Daaruit groeide de Kaapkolonie. Kiliaen van Rensselaer kwam uit een familie uit Nijkerk. Hij was een van de grote geldschieters van de WIC. Hij stichtte een kolonie aan de rivier de Hudson, Rensselaerswijck, maar bestuurde die vanuit Amsterdam en ging er zelf nooit heen.'},
  vragen:['Waar werd Jan van Riebeeck geboren?|In Culemborg|In Kaapstad|In Amsterdam|In Batavia',
          'Wat moest Van Riebeeck aan de Kaap bouwen?|Een post waar schepen vers voedsel konden halen|Een universiteit|Een kerk voor de koning|Een goudmijn',
          'Waar lag de kolonie van Kiliaen van Rensselaer?|Aan de rivier de Hudson in Noord-Amerika|In Indonesië|In Brazilië|Op Texel',
          'Hoe bestuurde Van Rensselaer zijn kolonie?|Vanuit Amsterdam|Hij woonde er zelf|Vanuit een schip|Hij bestuurde haar niet'],
  open:['Welke handelscompagnie stuurde Jan van Riebeeck naar de Kaap? (drie letters)','VOC','de VOC','voc'],
  plek:{naam:'De binnenstad van Culemborg',waar:'Culemborg, aan de Lek',let:'Zoek iets wat herinnert aan Jan van Riebeeck.'},
  doe:[['ab','Zoek op een wereldkaart Culemborg en Kaapstad. Hoe ver is dat?'],['abc','Wat zou jij aan boord meenemen voor een reis van maanden?'],
       ['cd','Waarom hadden schepen op weg naar Azië een stopplaats nodig?'],['de','Wat betekende de komst van de Nederlanders voor de mensen die al aan de Kaap woonden?'],['e','Van Riebeeck wordt in Zuid-Afrika heel verschillend herdacht. Waarom?']],
  klas:{voor:'Laat de route van de VOC-schepen naar Azië zien.',na:'Maak een tentoonstelling over de VOC: wie won, wie verloor?'}},
 {nr:17,titel:'Veluwse papiermolens',periode:'ca. 1600–1900',j:1740,g:'Op de Veluwe draaien 171 papiermolens',tv:7,
  kern:'de watermolens op de oostelijke Veluwe waar van lompen papier werd gemaakt',
  hints:['Ik ben een watermolen op de Veluwe.','Snel stromend water liet mij draaien.','Van oude lappen maakte ik papier.'],
  les:{jong:'Op de Veluwe stonden vroeger heel veel papiermolens. Het water van de beekjes liet de molen draaien. In de molen werden oude lappen fijngestampt tot pap. Daarvan maakten de werkers vellen papier.',
       oud:'Van de zeventiende tot ver in de negentiende eeuw was papier maken belangrijk in veel Veluwse dorpen. Op de oostelijke Veluwe stroomde het water snel van de heuvels naar het dal van de IJssel. Via gegraven beken, sprengen, ging het water naar de molens. Het water was ook schoon genoeg voor wit papier. Oude lappen, lompen, werden met hamers tot een brij van vezels geslagen. De papierschepper schepte de vezels met een zeef uit een bak. Daarna werden de vellen geperst en gedroogd. In 1740 draaiden er 171 papiermolens op de Veluwe.'},
  vragen:['Waarvan werd papier gemaakt in de papiermolens?|Van oude lappen|Van plastic|Van zand|Van ijzer',
          'Wat liet de papiermolen draaien?|Stromend water|De wind|Een motor|Paarden',
          'Hoeveel papiermolens draaiden er in 1740 op de Veluwe?|171|17|1.710|7',
          'Waarom was het water op de oostelijke Veluwe zo geschikt?|Het stroomde snel en was schoon|Het was zout|Het was warm|Het stond stil'],
  open:['Hoe heten de gegraven beken die het water naar de Veluwse molens brachten?','sprengen','sprengbeken','spreng'],
  plek:{naam:'De Middelste Molen',waar:'Loenen, op de oostelijke Veluwe',let:'Kijk vooraf wanneer de molen draait en open is.'},
  doe:[['ab','Kijk naar het waterrad. Hoe snel draait het?'],['abc','Maak thuis zelf papier van oude krantensnippers, water en een zeefje.'],
       ['cd','Waarom ging de papiermolen juist op de Veluwe zo goed?'],['de','Waarom verdwenen de meeste papiermolens in de negentiende eeuw?'],['e','Hoe wordt papier nu gemaakt, en wat is beter voor het milieu?']],
  klas:{voor:'Laat een vel geschept papier zien en vraag hoe het gemaakt is.',na:'Schep met de klas papier en schrijf er een brief op.'}},
 {nr:18,titel:'Kronieken en historiën',periode:'ca. 1600–1700',j:1597,g:'Paulus Merula wordt de eerste officiële geschiedschrijver van Gelderland',tv:5,
  kern:'de geleerden die de geschiedenis van Gelderland opschreven, eerst in het Latijn en later in het Nederlands',
  hints:['Ik ben een boek over het verleden.','Eerst schreef men mij in het Latijn.','Arend van Slichtenhorst schreef mij voor het eerst in het Nederlands.'],
  les:{jong:'Een paar slimme mannen schreven vroeger de geschiedenis van Gelderland op. Eerst deden ze dat in het Latijn, de taal van geleerden. Later schreef iemand uit Nijkerk het in het Nederlands. Toen konden meer mensen het lezen.',
       oud:'Al in de vijftiende eeuw schreven geschiedschrijvers in Nijmegen over het Gelderse verleden. Het hoogtepunt kwam na de aansluiting bij de Republiek. In 1597 werd Paulus Merula de eerste officiële geschiedschrijver van Gelderland. Johannes Pontanus gebruikte zijn aantekeningen en schreef in het Latijn de eerste gedrukte geschiedenis van Gelderland. Arend van Slichtenhorst uit Nijkerk schreef als eerste een Gelderse geschiedenis in het Nederlands. Waar de bronnen ontbraken, gebruikten ze soms legendes.'},
  vragen:['In welke taal schreef Pontanus zijn geschiedenis van Gelderland?|Latijn|Engels|Frans|Chinees',
          'Wat deed Arend van Slichtenhorst als eerste?|Hij schreef de Gelderse geschiedenis in het Nederlands|Hij vond de drukpers uit|Hij werd koning|Hij voer naar Amerika',
          'Wat gebruikten de schrijvers als er geen bronnen waren?|Soms legendes|Foto’s|Filmpjes|Interviews',
          'Wat was Paulus Merula in 1597?|De eerste officiële geschiedschrijver van Gelderland|De hertog van Gelre|Een papiermaker|Een stadhouder'],
  open:['Hoe noemen we een verhaal over vroeger dat misschien niet echt gebeurd is?','legende','een legende','sage','mythe'],
  plek:{naam:'De bibliotheek bij jou in de buurt',waar:'De openbare bibliotheek in je eigen plaats',let:'Vraag naar boeken over de geschiedenis van je eigen plaats.'},
  doe:[['ab','Zoek een boek over vroeger in je eigen plaats. Wat is het oudste plaatje?'],['abc','Schrijf een korte kroniek van je eigen school: wat gebeurde er wanneer?'],
       ['cd','Waarom kozen geleerden eerst voor het Latijn?'],['de','Hoe weet je of een verhaal over vroeger echt waar is?'],['e','Geschiedschrijvers werkten vaak in opdracht. Wat betekent dat voor wat ze schreven?']],
  klas:{voor:'Laat een oud boek of een kopie van een kroniek zien.',na:'Schrijf in groepjes een kroniek van het afgelopen schooljaar.'}},
 {nr:19,titel:'De Harderwijkse academie',periode:'1648–1811',j:1648,g:'In Harderwijk opent een universiteit',tv:6,
  kern:'de kleine universiteit in Harderwijk, waar beroemde geleerden als Linnaeus hun doctorstitel haalden',
  hints:['Ik was een kleine universiteit aan de Zuiderzee.','Ik werd in 1648 geopend.','De beroemde Zweedse plantenkenner Linnaeus promoveerde bij mij.'],
  les:{jong:'In Harderwijk was vroeger een universiteit. Er studeerden niet zo veel mensen. Veel studenten kwamen alleen om hun examen te doen, omdat dat daar goedkoop was. Een beroemde student was Linnaeus. Hij gaf planten en dieren hun namen.',
       oud:'Al in 1580 waren er plannen voor een universiteit in Gelderland, maar door oorlog, geldgebrek en ruzie tussen de Gelderse kwartieren duurde het tot 1648 voordat de universiteit in Harderwijk openging. Vanaf het eind van de zeventiende eeuw kwamen veel studenten er alleen om te promoveren, omdat dat er goedkoper was. Bekende promovendi waren de arts Herman Boerhaave en de Zweedse plantenkenner Carolus Linnaeus. Er schreven nooit meer dan zestig studenten per jaar in. In 1811 sloot de universiteit.'},
  vragen:['In welk jaar opende de universiteit van Harderwijk?|1648|1348|1848|1948',
          'Waarom kwamen veel studenten naar Harderwijk om te promoveren?|Het was er goedkoper|Er was een strand|Het was verplicht|Er waren geen andere universiteiten',
          'Welke beroemde Zweedse geleerde promoveerde in Harderwijk?|Carolus Linnaeus|Albert Einstein|Isaac Newton|Galileo Galilei',
          'Waarom duurde het zo lang voordat de universiteit openging?|Oorlog, geldgebrek en ruzie|Er waren geen leraren|Er was geen grond|De paus verbood het'],
  open:['Welke Zweedse geleerde, die planten en dieren een naam gaf, promoveerde in Harderwijk?','Linnaeus','Carolus Linnaeus','Linnaeüs','Linné'],
  plek:{naam:'Het Linnaeustorentje',waar:'In de binnenstad van Harderwijk',let:'Loop ook even naar de oude haven en de stadsmuur.'},
  doe:[['ab','Zoek een plant en bedenk er een naam voor, net als Linnaeus.'],['abc','Maak een klein herbarium: pluk drie blaadjes en schrijf erbij wat het is.'],
       ['cd','Waarom wilde Gelderland graag een eigen universiteit?'],['de','Wat is promoveren, en waarom deed men dat in Harderwijk?'],['e','Linnaeus bedacht een manier om planten en dieren te ordenen. Waarom is dat zo handig?']],
  klas:{voor:'Vraag wie weet wat een universiteit is.',na:'Orden met de klas twintig voorwerpen in groepen, zoals Linnaeus deed.'}},
 {nr:20,titel:'Gelders Arcadië',periode:'ca. 1650–1900',j:1680,g:'Kastelen op de Veluwezoom worden buitenplaatsen',tv:6,
  kern:'de kastelen en landgoederen aan de rand van de Veluwe die rijke families tot prachtige buitenplaatsen maakten',
  hints:['Ik ben een mooi landgoed aan de rand van de Veluwe.','Vroeger was ik een kasteel om te verdedigen.','Later kreeg ik een tuin met paden, beelden en een theehuis.'],
  les:{jong:'Aan de rand van de Veluwe staan veel kastelen en grote huizen. Vroeger waren dat burchten tegen vijanden. Later werden het mooie zomerhuizen voor rijke mensen. Ze legden grote tuinen aan met lanen, vijvers en theehuisjes.',
       oud:'In de zeventiende eeuw werden middeleeuwse kastelen op de Veluwezoom verbouwd tot luxe buitenplaatsen. Ze hoefden geen vijand meer tegen te houden. De stadhouders Willem II en Willem III gingen voorop. Op land van opgeheven kloosters stichtten rijke bestuurders uit de stad nieuwe buitenplaatsen, zoals Warnsborn bij Arnhem. Ze kregen koetshuizen, oranjerieën, strakke tuinen en theehuizen. In de achttiende eeuw werden er veel bossen aangeplant. Zo ontstond het Gelders Arcadië: een landschap vol landgoederen.'},
  vragen:['Wat gebeurde er met veel kastelen op de Veluwezoom?|Ze werden luxe buitenplaatsen|Ze werden fabrieken|Ze werden afgebroken|Ze werden scholen',
          'Wat is een oranjerie?|Een gebouw waar planten de winter doorkomen|Een sinaasappelboom|Een oranje vlag|Een soort taart',
          'Op welk land werden nieuwe buitenplaatsen vaak gebouwd?|Op land van opgeheven kloosters|Op de zeebodem|Op de hei van de Romeinen|In de stad',
          'Wat werd er in de achttiende eeuw veel aangeplant?|Bossen|Rijst|Katoen|Suikerriet'],
  open:['Hoe heet een groot huis met tuin buiten de stad, waar rijke mensen in de zomer woonden?','buitenplaats','een buitenplaats','landgoed','buitenhuis'],
  plek:{naam:'Kasteel Middachten',waar:'De Steeg, aan de rand van de Veluwe',let:'Kijk vooraf wanneer de tuin of het kasteel open is.'},
  doe:[['ab','Loop door de tuin. Zoek rechte lijnen en vormen.'],['abc','Teken een theehuisje voor je eigen tuin.'],
       ['cd','Waarom hadden kastelen in de zeventiende eeuw geen verdediging meer nodig?'],['de','Waarom heet dit gebied het Gelders Arcadië? Zoek op wat Arcadië betekent.'],['e','Moeten oude landgoederen open zijn voor iedereen, ook als ze van een familie zijn? Geef argumenten.']],
  klas:{voor:'Laat een kaart zien van de landgoederen op de Veluwezoom.',na:'Ontwerp in groepjes een buitenplaats met tuin.'}},
 {nr:21,titel:'Het Pannerdensch Kanaal',periode:'1671–1771',j:1707,g:'Het Pannerdensch Kanaal wordt gegraven',tv:7,
  kern:'het kanaal dat gegraven werd zodat meer Rijnwater naar de Nederrijn en de IJssel stroomde',
  hints:['Ik ben gegraven.','Door mij stroomt Rijnwater naar de Nederrijn en de IJssel.','Ik werd in 1707 breed gemaakt.'],
  les:{jong:'De Rijn splitst zich in twee rivieren. Vroeger ging bijna al het water naar de Waal. De andere rivieren werden te ondiep. Schepen liepen vast en vijanden konden zo oversteken. Daarom groef men een nieuw kanaal: het Pannerdensch Kanaal.',
       oud:'In de zeventiende eeuw splitste de Rijn zich bij het grensfort Schenkenschans. Het meeste water stroomde de Waal in. De Nederrijn en de IJssel verzandden. Dat was slecht voor de scheepvaart en gevaarlijk: bij laag water kon een vijand de rivier oversteken. Dat gebeurde in 1672, toen het Franse leger bij Lobith de Rijn overstak. De vestingbouwer Menno van Coehoorn kwam in 1701 met een plan voor een smal kanaal. In 1707 werd het verbreed tot het Pannerdensch Kanaal. Niet iedereen was blij: steden aan de Waal, zoals Nijmegen en Tiel, verdienden aan de oude situatie.'},
  vragen:['Waarom werd het Pannerdensch Kanaal gegraven?|Zodat meer water naar de Nederrijn en de IJssel stroomde|Om te zwemmen|Om vis te kweken|Voor een haven voor cruiseschepen',
          'Wat gebeurde er in 1672 bij Lobith?|Het Franse leger stak de Rijn over|Er werd een kasteel gebouwd|De Romeinen kwamen aan|Er werd goud gevonden',
          'Wie bedacht het plan voor het kanaal?|Menno van Coehoorn|Maarten van Rossum|Karel de Grote|Jan van Riebeeck',
          'Waarom waren steden aan de Waal niet blij?|Ze verdienden aan de oude situatie|Ze wilden minder water|Ze hadden een hekel aan schepen|Ze lagen te ver weg'],
  open:['Welke rivier kreeg vroeger het meeste water van de Rijn?','Waal','de Waal'],
  plek:{naam:'Fort Pannerden',waar:'Bij Doornenburg, waar de Waal en het Pannerdensch Kanaal uit elkaar gaan',let:'Kijk vooraf wanneer het fort open is.'},
  doe:[['ab','Kijk naar het water. Welke kant stroomt het op?'],['abc','Teken de splitsing van de Rijn met de drie rivieren.'],
       ['cd','Waarom was een ondiepe rivier gevaarlijk in een oorlog?'],['de','Waarom liggen veel forten precies bij een splitsing van rivieren?'],['e','Mensen verdelen nog steeds het water van de Rijn. Waarom is dat nu belangrijk?']],
  klas:{voor:'Laat op een kaart zien waar de Rijn Nederland binnenkomt.',na:'Bouw in een zandbak een rivier die zich splitst en verander de verdeling.'}},
 {nr:22,titel:'De Vrede van Nijmegen',periode:'1672–1678',j:1678,g:'In Nijmegen wordt vrede getekend',tv:6,
  kern:'de vrede die in 1678 in Nijmegen werd gesloten, na de Franse bezetting van Gelderland',
  hints:['Ik ben een vredesverdrag.','Ik werd in 1678 getekend.','De stad waar ik gesloten werd, is de oudste stad van Nederland.'],
  les:{jong:'In 1672 vielen Franse soldaten Gelderland binnen. Binnen tien dagen was het hele gewest veroverd. De mensen moesten soldaten in huis nemen en veel geld betalen. Later trokken de Fransen weg. In 1678 sloten de landen vrede in Nijmegen.',
       oud:'Begin juni 1672 veroverden de legers van de Franse koning Lodewijk XIV de vestingen langs de Rijn. De Achterhoek viel in handen van de bisschop van Münster. Binnen tien dagen was Gelderland veroverd. Burgers moesten zware belastingen betalen en soldaten in huis nemen. Met hulp van Spanje en het Duitse Rijk dreef de Republiek de Fransen terug. Gelderland was in 1674 arm geworden. In Nijmegen werd onderhandeld over vrede, en op 11 augustus 1678 werd die getekend. Voor Gelderland pakte het slecht uit: stadhouder Willem III mocht voortaan alle bestuurders benoemen.'},
  vragen:['In welk jaar werd de Vrede van Nijmegen getekend?|1678|1578|1778|1878',
          'Wie veroverde Gelderland in 1672?|Het leger van de Franse koning|Het leger van de Romeinen|Het leger van Spanje|Het leger van Napoleon',
          'Wat moesten burgers tijdens de bezetting doen?|Soldaten in huis nemen en veel geld betalen|Naar Amerika verhuizen|Een fort bouwen|Frans leren',
          'Wat mocht stadhouder Willem III na de vrede?|Alle bestuurders in Gelderland benoemen|Koning van Frankrijk worden|Nijmegen verkopen|Niets meer'],
  open:['Welke Franse koning viel in 1672 de Republiek binnen?','Lodewijk XIV','Lodewijk de Veertiende','Lodewijk 14'],
  plek:{naam:'De binnenstad van Nijmegen',waar:'Rond de Grote Markt in Nijmegen',let:'Zoek oude gebouwen die er in 1678 al stonden.'},
  doe:[['ab','Zoek op de Grote Markt het oudste gebouw dat je kunt vinden.'],['abc','Teken een vredesduif en schrijf erbij wat jij een goede vrede vindt.'],
       ['cd','Waarom koos men een stad als Nijmegen om te onderhandelen?'],['de','Waarom was de vrede slecht voor het zelfbestuur van Gelderland?'],['e','Vergelijk de Vrede van Nijmegen met de Vrede van Münster. Wat is het verschil?']],
  klas:{voor:'Bespreek: wat is een vredesverdrag?',na:'Speel een vredesonderhandeling na tussen drie landen.'}},
 {nr:23,titel:'Sociëteiten en genootschappen',periode:'ca. 1750–1850',j:1763,g:'In Zutphen ontstaat een sociëteit',tv:7,
  kern:'de clubs waar rijke burgers in de achttiende eeuw samenkwamen om te praten, te lezen en te leren',
  hints:['Ik ben een club voor burgers.','Je kwam bij mij om over politiek te praten of samen te lezen.','Ik paste bij de Verlichting.'],
  les:{jong:'In de tijd van pruiken en rijtuigen gingen rijke mannen naar een club. Daar praatten ze over het nieuws. Bij andere clubs lazen ze samen boeken of luisterden ze naar een lezing. Ze wilden graag nieuwe dingen leren.',
       oud:'In de achttiende eeuw ontstonden in Gelderse steden veel clubs. Sociëteiten waren vooral plekken om elkaar te ontmoeten en over politiek te praten. Rond 1763 kreeg Zutphen een grote sociëteit, en een jaar later volgde Tiel. Genootschappen en leesgezelschappen hielden zich bezig met wetenschap en boeken. Ze organiseerden lezingen, schreven prijsvragen uit en gaven boekjes uit. Dit paste bij de Verlichting: de beweging waarin kennis en nadenken centraal stonden. Men vond dat mensen zich het best ontwikkelen samen met anderen.'},
  vragen:['Wat deden leden van een leesgezelschap?|Samen boeken lezen en bespreken|Samen voetballen|Samen koken|Samen vissen',
          'Bij welke beweging pasten de genootschappen?|De Verlichting|De Reformatie|De Romantiek|De Renaissance',
          'Wat organiseerden genootschappen?|Lezingen en prijsvragen|Oorlogen|Kermissen|Popconcerten',
          'Welke stad kreeg rond 1763 een grote sociëteit?|Zutphen|Rotterdam|Den Haag|Groningen'],
  open:['Hoe heet de beweging uit de achttiende eeuw waarin kennis en nadenken centraal stonden?','Verlichting','de Verlichting','verlichting'],
  plek:{naam:'Een vereniging bij jou in de buurt',waar:'Een club, vereniging of leesclub in je eigen plaats',let:'Vraag of je een keer mag komen kijken.'},
  doe:[['ab','Bij welke club zit jij? Vertel wat je daar doet.'],['abc','Richt in de klas een leesclub op en kies samen een boek.'],
       ['cd','Waarom wilden mensen in de achttiende eeuw samen leren?'],['de','Wie mocht er lid worden van een sociëteit, en wie niet?'],['e','Bedenk een prijsvraag zoals een genootschap die uitschreef, over een probleem van nu.']],
  klas:{voor:'Bespreek: wat is een vereniging?',na:'Houd een klassengenootschap met korte lezingen door leerlingen.'}},
 {nr:24,titel:'Patriotten',periode:'1786–1794',j:1786,g:'Patriotten in Elburg en Hattem komen in opstand',tv:7,
  kern:'de patriotten, die meer inspraak wilden en in opstand kwamen tegen stadhouder Willem V',
  hints:['Wij wilden meer inspraak voor het volk.','Wij waren tegen de macht van stadhouder Willem V.','In Elburg en Hattem kwamen wij in opstand.'],
  les:{jong:'Stadhouder Willem V gaf goede banen aan zijn vrienden. Sommige mensen vonden dat oneerlijk. Ze wilden dat het volk meer te zeggen kreeg. Ze heetten patriotten. In Hattem en Elburg kwamen ze in opstand. Maar er kwamen soldaten en de patriotten moesten vluchten.',
       oud:'Stadhouder Willem V benoemde vrienden in het bestuur van de Gelderse steden. De patriotten vonden dat in strijd met de oude rechten van de steden. Ze wilden meer macht voor het volk en de burgers. Ze stuurden verzoekschriften en schreven pamfletten. De Gelderse edelman Joan Derk van der Capellen tot den Poll schreef anoniem het beroemde pamflet ‘Aan het volk van Nederland’. In mei 1786 verboden de Staten van Gelre verzoekschriften. In Elburg en Hattem kwamen patriotten in opstand. In september stuurde de overheid soldaten en vluchtten de patriotten naar Overijssel.'},
  vragen:['Wat wilden de patriotten?|Meer inspraak voor het volk|Een sterkere stadhouder|Een nieuwe keizer|Minder scholen',
          'Tegen welke stadhouder waren de patriotten?|Willem V|Willem III|Willem van Oranje|Maurits',
          'In welke Gelderse steden kwamen patriotten in opstand?|Elburg en Hattem|Arnhem en Nijmegen|Zutphen en Tiel|Ede en Apeldoorn',
          'Wat deden de patriotten toen er soldaten kwamen?|Ze vluchtten naar Overijssel|Ze wonnen|Ze werden stadhouder|Ze bleven gewoon thuis'],
  open:['Welk pamflet schreef Van der Capellen tot den Poll? (Aan het volk van …)','Aan het volk van Nederland','Nederland','aan het volk van nederland'],
  plek:{naam:'De vestingstad Elburg',waar:'Elburg, aan het Veluwemeer',let:'Loop over de wallen en door de rechte straatjes.'},
  doe:[['ab','Loop door Elburg. Waarom zijn de straten zo recht?'],['abc','Maak een pamflet: waar zou jij voor opkomen?'],
       ['cd','Waarom schreef Van der Capellen zijn pamflet zonder zijn naam erop?'],['de','Wat is het verschil tussen een verzoekschrift en een opstand?'],['e','De patriotten wilden meer democratie. Hoe kun je nu invloed hebben op het bestuur?']],
  klas:{voor:'Bespreek: wat is democratie?',na:'Houd een debat tussen patriotten en aanhangers van de stadhouder.'}},
 {nr:25,titel:'De Bataafs-Franse tijd',periode:'1794–1813',j:1795,g:'Franse en Bataafse troepen trekken over de bevroren rivieren',tv:7,
  kern:'de komst van de Franse en Bataafse troepen in de strenge winter van 1794 en 1795 en het vertrek van de stadhouder',
  hints:['Ik begon in een strenge winter.','Franse soldaten trokken over de bevroren rivieren.','De stadhouder vluchtte naar Engeland.'],
  les:{jong:'In de winter van 1794 vroor het heel hard. De rivieren werden ijs. Franse soldaten liepen er zo overheen. De stadhouder vluchtte naar Engeland. Veel mensen waren blij. Ze dansten om een vrijheidsboom.',
       oud:'Sinds 1793 was de Republiek in oorlog met Frankrijk. In oktober 1794 veroverden de Fransen Den Bosch, geholpen door de patriot Herman Willem Daendels uit Hattem. Bij de verovering van Nijmegen raakte de oude Valkhofburcht zwaar beschadigd. Op 27 december 1794 trokken Franse en Bataafse soldaten over de bevroren Maas. In januari 1795 vluchtte de stadhouder naar Engeland. Er kwam een nieuwe staat: de Bataafse Republiek. De meeste Geldersen waren blij met de omwenteling en dansten om vrijheidsbomen.'},
  vragen:['Hoe kwamen de Franse soldaten in de winter over de rivieren?|Over het ijs|Met een vliegtuig|Door een tunnel|Ze zwommen',
          'Waar vluchtte de stadhouder in 1795 naartoe?|Engeland|Spanje|Amerika|Rusland',
          'Wat deden veel Geldersen om de vrijheid te vieren?|Dansen om een vrijheidsboom|Een kerk bouwen|Een oorlog beginnen|Naar zee gaan',
          'Welke patriot uit Hattem hielp de Fransen?|Herman Willem Daendels|Maarten van Rossum|Jan van Riebeeck|Willem V'],
  open:['Hoe heette de nieuwe staat die in 1795 de Republiek verving?','Bataafse Republiek','de Bataafse Republiek','bataafse republiek'],
  plek:{naam:'De Barbarossa-ruïne in het Valkhofpark',waar:'Valkhofpark, Nijmegen',let:'Het park is vrij toegankelijk.'},
  doe:[['ab','Kijk naar de ruïne. Hoe groot zou de burcht vroeger geweest zijn?'],['abc','Teken een vrijheidsboom met linten en een hoed erop.'],
       ['cd','Waarom was een strenge winter handig voor een leger?'],['de','Waarom waren veel Geldersen blij met de Fransen?'],['e','Na een paar jaar waren veel mensen minder blij met de Franse tijd. Zoek uit waarom.']],
  klas:{voor:'Laat een afbeelding zien van soldaten op het ijs.',na:'Maak een vrijheidsboom voor de klas met wensen voor vrijheid.'}}
);
R.uitgewerkt.sort((a,b)=>a.nr-b.nr);
})();

// ===== Canon van Rotterdam, vensters 27 tot en met 52 (vervolg op g6-regio-rotterdam.js) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
(function(){
const R = REGIO['zuid-holland/rotterdam'];
R.uitgewerkt.push(
 {nr:27,titel:'Gijsbert Karel van Hogendorp',periode:'1762–1834',j:1813,g:'Van Hogendorp en twee anderen nemen het bestuur over en roepen de prins terug',tv:8,
  kern:'de Rotterdamse staatsman die in 1813 hielp het Koninkrijk der Nederlanden te stichten en de eerste grondwet schreef',
  hints:['Als jonge man reisde ik door de Verenigde Staten.','In 1813 vormde ik met twee anderen een tijdelijk bestuur.','Ik schreef mee aan de grondwet van het nieuwe koninkrijk.'],
  les:{jong:'In 1813 waren de Fransen weg uit Nederland. Er moest een nieuw bestuur komen. Gijsbert Karel van Hogendorp hielp daarbij. Hij vroeg de prins van Oranje om koning te worden. Hij schreef ook mee aan de regels voor het land: de grondwet. Er staat een beeld van hem bij de Beurs.',
       oud:'Gijsbert Karel van Hogendorp kwam uit een Rotterdamse familie. Als jonge man reisde hij door de Verenigde Staten. Hij bewonderde hun bestuur, maar was tegen de slavernij die daar de economie droeg. Hij adviseerde het stadsbestuur van Rotterdam. Toen de Fransen in november 1813 vertrokken, vormde hij met twee anderen een tijdelijk bestuur. Ze vroegen de prins van Oranje terug te komen als koning Willem I. Van Hogendorp schreef mee aan de grondwet van 1814. Hij wilde dat burgers meer inspraak kregen, en daardoor zette de koning hem later aan de kant. Bij het gebouw van de Beurs staat zijn bronzen standbeeld uit 1867.'},
  vragen:['Wat deed Van Hogendorp in 1813?|Hij vormde een tijdelijk bestuur en riep de prins terug|Hij werd keizer|Hij veroverde de zilvervloot|Hij bouwde de Euromast',
          'Waaraan schreef Van Hogendorp mee?|De grondwet|Het Wilhelmus|De Bijbel|Een kookboek',
          'Wat vond hij van de slavernij in de Verenigde Staten?|Hij was ertegen|Hij vond het goed|Hij had er nooit van gehoord|Hij wilde het in Rotterdam invoeren',
          'Wie werd in 1813 de nieuwe vorst van Nederland?|Willem I|Napoleon|Willem van Oranje|Lodewijk Napoleon'],
  open:['Hoe heet het belangrijkste wetboek van een land, waaraan Van Hogendorp meeschreef?','grondwet','de grondwet','constitutie'],
  plek:{naam:'Het standbeeld van Van Hogendorp',waar:'Bij het gebouw van de Beurs (World Trade Center), Coolsingel',let:'Op de Coolsingel rijden trams: steek over bij de lichten.'},
  doe:[['ab','Zoek het beeld. Wat heeft Van Hogendorp in zijn hand?'],['abc','Bedenk een regel die volgens jou in de grondwet moet staan.'],
       ['cd','Waarom was er in 1813 een nieuw bestuur nodig?'],['de','Van Hogendorp wilde meer inspraak, de koning niet. Waarom botste dat?'],['e','Zoek artikel 1 van de Grondwet op. Hoe verschilt het denken van nu met dat van 1814?']],
  klas:{voor:'Leg uit wat een grondwet is.',na:'Schrijf met de klas een eigen klassengrondwet van vijf regels.'}},
 {nr:28,titel:'Etablissement Fijenoord',periode:'1823',j:1823,g:'De Nederlandsche Stoomboot Maatschappij wordt opgericht',tv:8,
  kern:'de scheepswerf op het eiland Feijenoord, waar de eerste Nederlandse stoomschepen werden gebouwd',
  hints:['Ik was een werf op een eiland in de Maas.','Een Duitse marineofficier, Roentgen, richtte mij op.','Rond 1843 werkten er honderden mannen.'],
  les:{jong:'Vroeger voeren schepen alleen op de wind. Toen kwam de stoommachine. In Rotterdam werd een werf gebouwd waar stoomboten werden gemaakt. Die werf lag op het eiland Feijenoord. Honderden mannen werkten er.',
       oud:'Koning Willem I wilde dat Nederland stoomschepen kreeg. De Duitse marineofficier Gerhard Moritz Roentgen richtte in 1823 met anderen de Nederlandsche Stoomboot Maatschappij op. Op het eiland Feijenoord in de Maas begon hij een werkplaats, die uitgroeide tot het Etablissement Fijenoord. Hier werden de eerste Nederlandse stoomschepen gebouwd. Rond 1843 werkten er honderden arbeiders, ongeveer zevenhonderd tot elfhonderd. Het was een van de grootste bedrijven van het land. De werf hoort bij de overgang van zeilschepen naar ijzeren stoomschepen.'},
  vragen:['Wat werd er bij Etablissement Fijenoord gebouwd?|Stoomschepen|Windmolens|Kerken|Vliegtuigen',
          'Welke koning wilde dat Nederland stoomschepen kreeg?|Willem I|Willem-Alexander|Lodewijk XIV|Karel V',
          'Waar lag de werf?|Op het eiland Feijenoord in de Maas|In het centrum van Amsterdam|In de Alpen|Op de Veluwe',
          'Wat veranderde er door stoomschepen?|Schepen werden minder afhankelijk van de wind|Schepen gingen vliegen|Er kwamen meer zeilen|Schepen werden van papier'],
  open:['Welke machine dreef de schepen van Fijenoord aan? De stoom…','stoommachine','stoom','stoommachines'],
  plek:{naam:'De Maas bij Feijenoord',waar:'Kade langs de Maas bij de Piekstraat en de Maashaven, Feijenoord',let:'Een kade aan de rivier: blijf van de rand.'},
  doe:[['ab','Kijk naar de boten op de Maas. Zie je een boot met rook of een motor?'],['abc','Tel hoeveel schepen er in vijf minuten voorbijvaren.'],
       ['cd','Waarom was een stoomschip handig voor een havenstad?'],['de','De wijk en de voetbalclub heten Feijenoord. Hoe kan een werf een hele buurt een naam geven?'],['e','Van zeil naar stoom, van stoom naar elektrisch. Welke verandering zie je nu in de scheepvaart?']],
  klas:{voor:'Laat zien hoe een stoommachine werkt.',na:'Maak een tijdlijn van schepen: kano, zeilschip, stoomschip, containerschip.'}},
 {nr:29,titel:'Goose van der Voo',periode:'1806–1902',j:1868,g:'Goose van der Voo begint een blad voor algemeen kiesrecht',tv:8,
  kern:'een Rotterdamse schoolmeester die al vroeg opkwam voor kiesrecht voor alle mannen én vrouwen',
  hints:['Ik was schoolmeester in Rotterdam.','Ik vond dat alle mannen en vrouwen mochten stemmen.','Ik begon in 1868 een eigen blad: De Rotterdamsche Lantaren.'],
  les:{jong:'Vroeger mochten alleen rijke mannen stemmen. Goose van der Voo was een meester in Rotterdam. Hij vond dat oneerlijk. Hij vond dat iedereen mocht stemmen, ook vrouwen. Daar zette hij zich zijn hele leven voor in.',
       oud:'Volgens de grondwet van 1848 mochten alleen mannen stemmen die genoeg belasting betaalden. Schoolmeester Goose van der Voo vond dat alle mannen en vrouwen moesten mogen stemmen. In 1838 richtte hij een vereniging tegen drankmisbruik op, met mannen en vrouwen in het bestuur. In 1850 deed hij mee aan de verkiezing voor de Tweede Kamer, maar hij verloor. Later richtte hij een vereniging voor algemeen kiesrecht op en begon hij in 1868 het blad De Rotterdamsche Lantaren. Hij had toen nog geen succes. Pas in 1917 kregen alle mannen stemrecht en in 1919 ook alle vrouwen.'},
  vragen:['Wie mochten volgens de grondwet van 1848 stemmen?|Alleen mannen die genoeg belasting betaalden|Iedereen vanaf achttien jaar|Alleen vrouwen|Alleen de koning',
          'Waarvoor kwam Goose van der Voo op?|Kiesrecht voor alle mannen en vrouwen|Meer macht voor de koning|Het verbieden van scholen|Een nieuwe haven',
          'Wat was het beroep van Goose van der Voo?|Schoolmeester|Kapitein|Bakker|Burgemeester',
          'In welk jaar kregen alle vrouwen in Nederland stemrecht?|1919|1848|1813|1968'],
  open:['Hoe heet het recht om te mogen stemmen?','kiesrecht','stemrecht','het kiesrecht'],
  plek:{naam:'Een stembureau in je buurt',waar:'Op een verkiezingsdag, bijvoorbeeld in een school of buurthuis (kijk op de stempas welk adres)',let:'Kinderen mogen mee naar binnen met een volwassene die stemt, maar niet in het stemhokje helpen.'},
  doe:[['ab','Ga mee met een volwassene die gaat stemmen. Wat zie je in het stembureau?'],['abc','Houd thuis of in de klas een stemming. Hoe zorg je dat het eerlijk gaat?'],
       ['cd','Waarom vonden mensen in 1848 dat alleen rijke mannen mochten stemmen?'],['de','Goose van der Voo kreeg in zijn leven geen gelijk. Waarom zijn zulke mensen toch belangrijk?'],['e','Wie mogen in Nederland nu niet stemmen? Vind jij dat terecht?']],
  klas:{voor:'Bespreek wat stemmen is en wie er vroeger mocht stemmen.',na:'Houd een klassenverkiezing met een stembus en stembiljetten.'}},
 {nr:30,titel:'Rotterdam Ladies Antislavery Committee',periode:'1840–1853',j:1842,g:'Rotterdamse vrouwen sturen de koning een verzoek om de slavernij af te schaffen',tv:8,
  kern:'een groep Rotterdamse vrouwen die de koning vroeg om de slavernij in de koloniën af te schaffen',
  hints:['Wij waren een groep vrouwen in Rotterdam.','Ons verzoek aan de koning werd door vrouwen ondertekend.','Wij wilden dat de slavernij in de koloniën werd afgeschaft.'],
  les:{jong:'Rond 1840 waren er nog slaven in de Nederlandse koloniën. Een groep vrouwen in Rotterdam vond dat heel fout. Ze schreven een brief aan de koning. Ze vroegen of de slavernij kon stoppen. Dat was heel moedig, want vrouwen mochten toen weinig.',
       oud:'In 1840 richtten vrouwen in Rotterdam het Ladies Antislavery Committee op. Een deel van hen had Britse wortels: in Engeland was de slavernij al afgeschaft. Ze stuurden koning Willem II een verzoekschrift om ook in de Nederlandse koloniën de slavernij af te schaffen. In 1842 was er een verzoek dat door vrouwen was ondertekend. Dat was bijzonder, want vrouwen deden toen nauwelijks mee aan de politiek. De Rotterdamse advocaat Willem Cornelis Mees zette zich ook in tegen de slavernij. Pas in 1862 besloot het parlement tot afschaffing. Op 1 juli 1863 werd de slavernij in Suriname en op de Antillen afgeschaft. Daar herinnert Keti Koti aan.'},
  vragen:['Wat vroegen de Rotterdamse vrouwen aan de koning?|Om de slavernij in de koloniën af te schaffen|Om een nieuwe haven|Om stemrecht voor kinderen|Om een nieuwe kerk',
          'Waarom was het bijzonder dat vrouwen dit deden?|Vrouwen deden toen nauwelijks mee aan de politiek|Vrouwen konden toen niet schrijven|Het was in het Engels|De koning was een vrouw',
          'Wanneer werd de slavernij in Suriname en op de Antillen afgeschaft?|1 juli 1863|14 mei 1940|5 mei 1945|1 januari 1800',
          'Hoe heet het feest op 1 juli dat aan de afschaffing van de slavernij herinnert?|Keti Koti|Koningsdag|Sinterklaas|Bevrijdingsdag'],
  open:['Hoe heet het feest van 1 juli waarop de afschaffing van de slavernij wordt herdacht en gevierd?','Keti Koti','keti koti','ketikoti'],
  plek:{naam:'Het slavernijmonument Clave',waar:'Lloydkwartier, aan de Maas in Rotterdam-Delfshaven',let:'Een herdenkingsplek: wees er rustig.'},
  doe:[['ab','Kijk naar het monument. Welke vormen zie je? Wat zou de kunstenaar willen zeggen?'],['abc','Schrijf een brief aan de koning over iets wat jij oneerlijk vindt.'],
       ['cd','Waarom duurde het nog meer dan twintig jaar voordat de slavernij werd afgeschaft?'],['de','Na 1863 moesten de vrijgemaakte mensen nog tien jaar verplicht werken. Was dat vrijheid?'],['e','Wie kregen bij de afschaffing geld: de vrijgemaakte mensen of de eigenaren? Zoek het op en bespreek het.']],
  klas:{voor:'Bespreek Keti Koti en wat het betekent.',na:'Maak met de klas een petitie over een onderwerp dat jullie belangrijk vinden.'}},
 {nr:31,titel:'Haveloze School',periode:'1853',j:1853,g:'In Rotterdam opent de Haveloze School voor arme straatkinderen',tv:8,
  kern:'een school voor arme straatkinderen, die ook kleren en schoenen uitdeelde',
  hints:['Ik was een school voor kinderen in versleten kleren.','Twee vrouwen zagen jongens vechten om gevallen fruit op de Boompjes.','Ik bestond van 1853 tot 1963.'],
  les:{jong:'Vroeger gingen veel kinderen in Rotterdam niet naar school. Ze waren arm en zwierven op straat. In 1853 kwam er een school speciaal voor hen: de Haveloze School. Haveloos betekent: met versleten kleren. De kinderen kregen er les, maar ook kleren en schoenen.',
       oud:'Rond 1850 zwierven in Rotterdam veel arme kinderen op straat. Er was nog geen leerplicht. Pietronella Kruijff en Catharina Suermond zagen op de Boompjes straatjongens vechten om fruit dat van een kar was gevallen. Samen met hun mannen en andere echtparen richtten ze in 1853 de Haveloze School op. De school was christelijk, maar stond open voor kinderen van elk geloof. Er was een wasruimte en er werden kleren en schoenen uitgedeeld. In 1903 had de school ongeveer 350 leerlingen. Schrijvers schreven over zulke straatkinderen, zoals in Boefje en Pietje Bell. De school sloot in 1963.'},
  vragen:['Voor wie was de Haveloze School?|Voor arme straatkinderen|Voor kinderen van rijke kooplieden|Voor volwassen zeelieden|Voor kinderen van de koning',
          'Wat betekent haveloos?|Met versleten, kapotte kleren|Zonder huis|Zonder ouders|Heel slim',
          'Wat kregen de kinderen behalve les?|Kleren en schoenen|Een fiets|Een eigen paard|Geld voor de kermis',
          'Welk boek gaat over een Rotterdamse straatjongen?|Boefje|Het Achterhuis|Lof der zotheid|Max Havelaar'],
  open:['Welke straatjongen uit Rotterdam is de hoofdpersoon van een boek uit 1903? Het begint met Boef…','Boefje','boefje'],
  plek:{naam:'Het beeld van Boefje',waar:'Warande, bij de Oppert in het centrum',let:'Kijk vooraf op de kaart waar het beeld staat.'},
  doe:[['ab','Zoek het beeld van Boefje. Wat doet hij?'],['abc','Wat heb jij nodig om goed te kunnen leren? Maak een lijstje.'],
       ['cd','Waarom gaf de school ook kleren en een wasruimte, en niet alleen les?'],['de','In 1901 kwam de leerplicht. Wat veranderde dat voor kinderen zoals Boefje?'],['e','Gaan alle kinderen in de wereld nu naar school? Zoek een cijfer op en bespreek het.']],
  klas:{voor:'Lees een stukje voor uit Pietje Bell of Boefje.',na:'Vergelijk een schooldag in 1853 met een schooldag nu in een tabel.'}},
 {nr:32,titel:'Kunsthandel Oldenzeel',periode:'1891–1913',j:1892,g:'Kunsthandel Oldenzeel toont schilderijen van Vincent van Gogh',tv:8,
  kern:'een Rotterdamse kunsthandel die als een van de eersten werk van Vincent van Gogh liet zien',
  hints:['Ik was een kunsthandel aan de Zuidblaak.','Ik liet in 1891 werk van Jan Toorop zien.','In 1892 hing hier werk van Vincent van Gogh, en mensen lachten erom.'],
  les:{jong:'Johan Oldenzeel had een winkel met schilderijen in Rotterdam. Hij liet nieuwe, vreemde kunst zien. Ook schilderijen van Vincent van Gogh. Veel mensen lachten erom. Nu is Van Gogh een van de beroemdste schilders van de wereld.',
       oud:'Johan Vlaanderen Oldenzeel begon met een boekwinkel en verkocht vanaf 1875 ook kunst. Zijn kunsthandel aan de Zuidblaak toonde nieuwe, omstreden kunst. In 1891 hing er werk van Jan Toorop. In 1892 en 1896 liet hij werk van de overleden Vincent van Gogh zien. Veel bezoekers en critici lachten erom. Later veranderde het oordeel en werd Van Gogh wereldberoemd. Oldenzeel gaf jonge kunstenaars een kans. Na zijn dood in 1896 zette zijn weduwe de zaak nog jaren voort.'},
  vragen:['Van welke beroemde schilder liet Oldenzeel werk zien?|Vincent van Gogh|Rembrandt|Adriaen van der Werff|Piet Mondriaan',
          'Hoe reageerden veel mensen eerst op de schilderijen van Van Gogh?|Ze lachten erom|Ze kochten ze allemaal|Ze huilden van geluk|Ze vonden ze te ouderwets',
          'Waar zat Kunsthandel Oldenzeel?|Aan de Zuidblaak|In de Euromast|Op Katendrecht|In Delfshaven',
          'Wie zette de zaak voort na de dood van Oldenzeel?|Zijn weduwe|Vincent van Gogh|De burgemeester|Een museum'],
  open:['Welke schilder van de Zonnebloemen hing in 1892 bij Oldenzeel? Vincent van …','Gogh','van Gogh','Van Gogh'],
  plek:{naam:'De Kunsthal',waar:'Westzeedijk 341, bij Het Park en het Museumpark',let:'Kijk vooraf welke tentoonstelling er is en of die geschikt is voor kinderen.'},
  doe:[['ab','Zoek een kunstwerk dat je raar vindt. Wat zie je erin?'],['abc','Maak een tekening in de stijl van Van Gogh: met dikke strepen en felle kleuren.'],
       ['cd','Waarom vinden mensen nieuwe kunst vaak eerst lelijk?'],['de','Kies een kunstwerk in de Kunsthal. Zou het over honderd jaar beroemd zijn? Waarom wel of niet?'],['e','Een galerie maakt kunstenaars beroemd. Wie bepaalt nu welke kunst we te zien krijgen?']],
  klas:{voor:'Laat een paar schilderijen van Van Gogh zien.',na:'Houd een klassententoonstelling met eigen werk en een uitnodiging.'}},
 {nr:33,titel:'Maria Rutgers-Hoitsema',periode:'1847–1934',j:1894,g:'In Rotterdam komt een afdeling van de Vereeniging voor Vrouwenkiesrecht',tv:8,
  kern:'een onderwijzeres die in Rotterdam de strijd voor vrouwenkiesrecht leidde',
  hints:['Ik kwam uit Friesland en werd onderwijzeres.','In 1894 begon ik in Rotterdam een afdeling voor vrouwenkiesrecht.','In 1919 mochten vrouwen eindelijk stemmen.'],
  les:{jong:'Vroeger mochten vrouwen niet stemmen. Mietje Rutgers-Hoitsema vond dat oneerlijk. Ze was juf en woonde in Rotterdam. Samen met andere vrouwen voerde ze actie. Ze hielden een grote optocht, in de regen. In 1919 mochten vrouwen eindelijk stemmen.',
       oud:'Maria (Mietje) Rutgers-Hoitsema kwam uit Friesland en werd onderwijzeres. In 1873 verhuisde ze naar Rotterdam. Ze werd een leider van de vrouwenbeweging in de stad. In 1894 richtte ze in Rotterdam een afdeling op van de Vereeniging voor Vrouwenkiesrecht. Ze zette zich ook in voor ongetrouwde moeders. In 1903 kwamen zo’n tienduizend mensen in de regen bijeen voor een demonstratie. In 1917 mochten vrouwen gekozen worden, in 1918 kwam Suze Groeneweg als eerste vrouw in de Tweede Kamer en in 1919 kregen vrouwen stemrecht.'},
  vragen:['Waarvoor streed Mietje Rutgers-Hoitsema?|Voor kiesrecht voor vrouwen|Voor een nieuwe haven|Voor de terugkeer van Napoleon|Voor meer kastelen',
          'Welk beroep had ze?|Onderwijzeres|Kapitein|Burgemeester|Schilder',
          'Wie was de eerste vrouw in de Tweede Kamer?|Suze Groeneweg|Aletta Jacobs|Anne Frank|Kaat Mossel',
          'In welk jaar kregen vrouwen in Nederland stemrecht?|1919|1848|1794|1945'],
  open:['Wat kregen vrouwen in Nederland in 1919? Vrouwen…','vrouwenkiesrecht','kiesrecht','stemrecht'],
  plek:{naam:'ProDemos in Den Haag',waar:'Hofweg 1, Den Haag, bij het Binnenhof (uitje buiten Rotterdam)',let:'Reserveer vooraf een rondleiding.'},
  doe:[['ab','Zoek op een foto van de Tweede Kamer. Hoeveel vrouwen zie je?'],['abc','Maak een spandoek voor een demonstratie over iets wat jij belangrijk vindt.'],
       ['cd','Waarom duurde het zo lang voordat vrouwen mochten stemmen?'],['de','Hoeveel vrouwen zitten er nu in de Tweede Kamer? Zoek het op en vergelijk het met 1918.'],['e','Stemrecht kwam er door actie van gewone mensen. Welke middelen gebruikten ze, en welke werkten het best?']],
  klas:{voor:'Bespreek wat kiesrecht is en wie er vroeger niet mocht stemmen.',na:'Houd een kleine demonstratie op het schoolplein voor een goed doel.'}},
 {nr:34,titel:'Vluchten voor de grote oorlog',periode:'1914',j:1914,g:'Duizenden Belgische vluchtelingen komen naar Rotterdam',tv:9,
  kern:'de Belgische vluchtelingen die in 1914 naar Rotterdam kwamen toen de Eerste Wereldoorlog begon',
  hints:['Ik kwam in oktober 1914 met de trein uit België.','Mijn stad Antwerpen werd belegerd.','Als dank gaven wij twee gedenkramen aan het stadhuis.'],
  les:{jong:'In 1914 begon er een grote oorlog. Duitsland viel België binnen. Veel Belgen vluchtten naar Nederland. Nederland deed niet mee aan de oorlog. In Rotterdam kwamen duizenden vluchtelingen aan. Gezinnen gaven hun een plek om te slapen.',
       oud:'Op 4 augustus 1914 viel Duitsland België binnen. Ongeveer een miljoen Belgen vluchtten, veel van hen naar het neutrale Nederland. Na het beleg van Antwerpen kwamen in oktober 1914 ongeveer 23.000 Belgen per trein naar Rotterdam. Vrijwilligers vingen de meesten op bij gezinnen thuis; anderen sliepen op schepen of in openbare gebouwen. Later ontstonden er spanningen over werk en steun. In 1918 woonden er nog ongeveer negenduizend Belgen in Rotterdam. De meesten gingen na de oorlog terug. Als dank schonken ze twee gedenkramen aan het stadhuis.'},
  vragen:['Waarom vluchtten de Belgen in 1914?|Duitsland viel België binnen|Er was een overstroming|Ze zochten werk in de haven|Er was een vulkaanuitbarsting',
          'Hoe kwamen de meeste vluchtelingen naar Rotterdam?|Met de trein|Met het vliegtuig|Lopend over de Noordzee|Met de metro',
          'Waar sliepen de meeste vluchtelingen?|Bij gezinnen thuis|In de Euromast|In de Kuip|In hotels in Parijs',
          'Wat gaven de Belgen als dank aan Rotterdam?|Twee gedenkramen voor het stadhuis|Een standbeeld van Napoleon|Een brug|Een voetbalclub'],
  open:['Uit welk land kwamen de vluchtelingen in 1914?','België','belgie','Belgie'],
  plek:{naam:'Rotterdam Centraal',waar:'Stationsplein, vroeger station Delftsche Poort',let:'Een druk station: blijf bij elkaar.'},
  doe:[['ab','Kijk naar de mensen met koffers. Stel je voor dat je moet vluchten. Wat neem je mee?'],['abc','Maak een lijst: tien dingen die je nodig hebt als je ergens nieuw aankomt.'],
       ['cd','Waarom kwamen de vluchtelingen juist naar Nederland?'],['de','Waarom ontstonden er na een tijd spanningen tussen Rotterdammers en Belgen?'],['e','Vergelijk de opvang van Belgen in 1914 met de opvang van vluchtelingen nu. Wat is hetzelfde, wat anders?']],
  klas:{voor:'Laat een kaart zien van België en Nederland in 1914.',na:'Schrijf een brief van een Belgisch kind aan een vriend in Antwerpen.'}},
 {nr:35,titel:'Van Nellefabriek',periode:'1931',j:1931,g:'De nieuwe Van Nellefabriek opent',tv:9,
  kern:'de moderne fabriek van koffie, thee en tabak uit 1931, met veel glas en licht, nu werelderfgoed',
  hints:['Ik ben een fabriek met muren van glas.','In mij werden koffie, thee en tabak verwerkt.','Sinds 2014 sta ik op de Werelderfgoedlijst van UNESCO.'],
  les:{jong:'De Van Nellefabriek is een fabriek van glas. Er werden koffie, thee en tabak gemaakt. Binnen was het licht en schoon. De mensen konden er ook sporten en douchen. Nu is het een bijzonder gebouw dat de hele wereld wil bewaren.',
       oud:'Van Nelle handelde al sinds 1782 in koffie, thee en tabak. De oude fabriek aan de Schiedamsedijk was donker en ongezond. Daarom liet het bedrijf een nieuwe fabriek bouwen in de Spaanse Polder, aan de Schie. De architecten Brinkman en Van der Vlugt ontwierpen hem in de stijl van het Nieuwe Bouwen: eerst het nut, dan de vorm. Er kwamen grote glazen wanden, zodat alles licht was. Arbeiders konden sporten en douchen. In 1931 was de fabriek klaar. Later sloot de fabriek. Sinds 2002 zitten er bedrijven in. In 2014 kwam de Van Nellefabriek op de Werelderfgoedlijst van UNESCO.'},
  vragen:['Wat werd er in de Van Nellefabriek verwerkt?|Koffie, thee en tabak|Kaas en boter|Staal en ijzer|Schoenen',
          'Wat is bijzonder aan het gebouw?|Het heeft grote glazen wanden en is heel licht|Het is helemaal van hout|Het heeft geen ramen|Het ligt onder water',
          'Op welke lijst staat de fabriek sinds 2014?|De Werelderfgoedlijst van UNESCO|De lijst van hoogste gebouwen|De Top 2000|De lijst van oudste kerken',
          'Hoe heet de bouwstijl van de Van Nellefabriek?|Het Nieuwe Bouwen|Gotiek|Barok|Romaans'],
  open:['Welk materiaal zie je overal in de gevel van de Van Nellefabriek?','glas','het glas'],
  plek:{naam:'De Van Nellefabriek',waar:'Van Nelleweg 1, Spaanse Polder',let:'Een bedrijventerrein: let op vrachtverkeer. Kijk vooraf of er een rondleiding is.'},
  doe:[['ab','Kijk naar de fabriek. Tel de ramen op één verdieping.'],['abc','Zoek de grote letters op het dak. Wat staat er?'],
       ['cd','Waarom bouwde Van Nelle een fabriek met zo veel licht?'],['de','Waarom is een fabriek werelderfgoed, net als een kathedraal of piramide?'],['e','Eerst het nut, dan de vorm. Ontwerp in die stijl een school.']],
  klas:{voor:'Laat foto’s zien van de oude en de nieuwe fabriek.',na:'Bouw met de klas een maquette van de fabriek van karton en plastic.'}},
 {nr:36,titel:'Chinatown Katendrecht',periode:'vanaf 1918',j:1911,g:'Chinese zeelieden komen naar de Rotterdamse haven',tv:9,
  kern:'de eerste Chinese wijk van Nederland op Katendrecht, waar ook het eerste Chinese restaurant opende',
  hints:['Ik ben een schiereiland in de Maas met de bijnaam de Kaap.','In 1911 kwamen hier Chinese zeelieden wonen.','Rond 1920 opende hier het eerste Chinese restaurant van Nederland.'],
  les:{jong:'In 1911 kwamen er Chinese zeelieden naar Rotterdam. Ze kwamen te wonen op Katendrecht. Zo ontstond de eerste Chinese wijk van Nederland. Daar opende ook het eerste Chinese restaurant. Veel Nederlanders kwamen er eten.',
       oud:'In juni 1911 staakten zeelieden in Rotterdam. Rederijen haalden Chinese zeelieden om het werk over te nemen. Velen gingen wonen op Katendrecht, de Kaap. In 1931 woonden er ongeveer dertienhonderd Chinezen. Rond 1920 opende er het eerste Chinese restaurant van Nederland. Na de crisis van 1929 verloren veel Chinese arbeiders hun werk. Bijna duizend van hen werden teruggestuurd naar China. In 1938 woonden er nog maar zo’n honderdvijftig. De Chinezen kregen ook te maken met vooroordelen en strenge politie. Katendrecht is nu een levendige woonwijk.'},
  vragen:['Waar ontstond de eerste Chinese wijk van Nederland?|Op Katendrecht in Rotterdam|In Delft|In Alkmaar|In Maastricht',
          'Waarom kwamen de Chinese zeelieden in 1911?|Rederijen haalden hen tijdens een staking|Ze waren op vakantie|Ze kwamen voor de Floriade|Ze wilden studeren',
          'Wat opende er rond 1920 op Katendrecht als eerste in Nederland?|Een Chinees restaurant|Een metrostation|Een bioscoop|Een dierentuin',
          'Wat gebeurde er na de crisis van 1929?|Veel Chinese arbeiders verloren hun werk en moesten terug|Er kwamen veel meer Chinezen|Katendrecht werd een eiland|De haven sloot voor altijd'],
  open:['Wat is de bijnaam van Katendrecht? De …','Kaap','de Kaap','kaap'],
  plek:{naam:'Het Deliplein op Katendrecht',waar:'Deliplein, Katendrecht (bij de Rijnhavenbrug)',let:'Een plein met terrassen: blijf bij elkaar.'},
  doe:[['ab','Zoek op Katendrecht een restaurant met eten uit een ander land. Welk land?'],['abc','Kijk naar het water rondom. Waarom woonden hier vroeger veel zeelieden?'],
       ['cd','Waarom werden de Chinese arbeiders na 1929 teruggestuurd? Was dat eerlijk?'],['de','Het eerste Chinese restaurant: hoe veranderde eten van migranten de Nederlandse keuken?'],['e','De Chinezen werden ingezet als stakingsbrekers. Hoe kijk je naar die rol vanuit de stakers en vanuit de Chinezen?']],
  klas:{voor:'Laat Katendrecht op de kaart zien.',na:'Maak een menukaart van gerechten die door migranten in Nederland bekend werden.'}},
 {nr:37,titel:'Mohammad Hatta',periode:'1902–1980',j:1945,g:'Hatta en Soekarno roepen de onafhankelijkheid van Indonesië uit',tv:9,
  kern:'de Indonesische student in Rotterdam die later met Soekarno de onafhankelijkheid van Indonesië uitriep',
  hints:['Ik studeerde in Rotterdam aan de Handels-Hoogeschool.','In 1927 werd ik opgepakt omdat ik opkwam voor een vrij Indonesië.','Op 17 augustus 1945 riep ik met Soekarno de onafhankelijkheid uit.'],
  les:{jong:'Mohammad Hatta kwam uit Indonesië. Dat was toen een kolonie van Nederland. Hij ging studeren in Rotterdam. Hij vond dat Indonesië vrij moest zijn. Daarvoor werd hij opgepakt. In 1945 riep hij samen met Soekarno de vrijheid van Indonesië uit.',
       oud:'Mohammad Hatta werd in 1902 geboren in Nederlands-Indië. Hij kwam naar Rotterdam om te studeren aan de Nederlandsche Handels-Hoogeschool, de voorloper van de Erasmus Universiteit. Hij werd een leider van de Indonesische studenten die vochten voor onafhankelijkheid. In 1927 werd hij gearresteerd, maar de rechter sprak hem vrij. Zijn verdediging verscheen als Indonesia Merdeka: Indonesië vrij. Terug in Indië zat hij jarenlang in ballingschap. Op 17 augustus 1945 riep hij met Soekarno de onafhankelijkheid uit. Nederland erkende die pas in december 1949. Hatta werd vicepresident.'},
  vragen:['Waar studeerde Hatta in Rotterdam?|Aan de Handels-Hoogeschool, de voorloper van de Erasmus Universiteit|Aan de zeevaartschool in Delfshaven|Aan de Haveloze School|Aan de kunstacademie',
          'Wat betekent Indonesia Merdeka?|Indonesië vrij|Indonesië is mooi|Lang leve de koningin|Welkom in Rotterdam',
          'Wat gebeurde er op 17 augustus 1945?|Hatta en Soekarno riepen de onafhankelijkheid van Indonesië uit|Rotterdam werd gebombardeerd|De Euromast opende|De slavernij werd afgeschaft',
          'Wanneer erkende Nederland de onafhankelijkheid van Indonesië?|In december 1949|In 1945|In 1813|In 2002'],
  open:['Met welke leider riep Hatta in 1945 de onafhankelijkheid uit?','Soekarno','Sukarno','soekarno'],
  plek:{naam:'Campus Woudestein van de Erasmus Universiteit',waar:'Burgemeester Oudlaan 50, Kralingen',let:'Een universiteitsterrein: blijf op de paden.'},
  doe:[['ab','Kijk rond op de universiteit. Wat zou jij hier willen leren?'],['abc','Zoek Indonesië op de wereldkaart. Hoe ver is het van Rotterdam?'],
       ['cd','Waarom wilde Hatta dat Indonesië vrij werd?'],['de','Waarom duurde het van 1945 tot 1949 voordat Nederland de onafhankelijkheid erkende?'],['e','Hatta studeerde in het land dat zijn land bestuurde. Wat leerde hij daar dat hij kon gebruiken in zijn strijd?']],
  klas:{voor:'Laat zien wat Nederlands-Indië was op de kaart.',na:'Schrijf een toespraak van één minuut over vrijheid.'}},
 {nr:38,titel:'Bombardement',periode:'14 mei 1940',j:1940,g:'Duitse vliegtuigen bombarderen het centrum van Rotterdam',tv:9,
  kern:'het Duitse bombardement van 14 mei 1940, dat het centrum van Rotterdam verwoestte',
  hints:['Het gebeurde op 14 mei 1940.','Het duurde maar een kwartier, maar de branden duurden dagen.','Het beeld De Verwoeste Stad herinnert eraan.'],
  les:{jong:'Op 10 mei 1940 viel Duitsland Nederland aan. Vier dagen later gooiden Duitse vliegtuigen bommen op Rotterdam. Het centrum brandde af. Veel mensen kwamen om en tienduizenden mensen hadden geen huis meer. Het beeld De Verwoeste Stad laat het verdriet zien.',
       oud:'Op 10 mei 1940 viel Duitsland Nederland aan. In Rotterdam werd vijf dagen gevochten om de bruggen over de Maas. De Duitse bevelhebber dreigde de stad te verwoesten als die zich niet overgaf. Terwijl er werd onderhandeld, waren de bommenwerpers al onderweg. Op 14 mei 1940 vielen ongeveer dertienhonderd bommen op het centrum. Daarna ontstond een enorme brand. Ruim achthonderd mensen kwamen om en bijna tachtigduizend mensen raakten hun huis kwijt. Nederland gaf zich daarna over. In 1953 kwam het beeld De Verwoeste Stad van Ossip Zadkine. Lichtjes in de grond geven aan waar de brandgrens liep.'},
  vragen:['Op welke dag werd Rotterdam gebombardeerd?|14 mei 1940|5 mei 1945|10 mei 1940|1 juli 1863',
          'Wat gebeurde er na het bombardement?|Nederland gaf zich over|Duitsland gaf zich over|De oorlog was voorbij|De koning kwam terug',
          'Wie maakte het beeld De Verwoeste Stad?|Ossip Zadkine|Hendrick de Keyser|Vincent van Gogh|Rembrandt',
          'Wat geven de lichtjes in de grond aan?|Waar de brandgrens van 1940 liep|Waar de metro rijdt|Waar de fietspaden zijn|Waar vroeger de zee was'],
  open:['Hoe heet het beeld van Zadkine dat aan het bombardement herinnert? De Verwoeste …','Stad','De Verwoeste Stad','stad'],
  plek:{naam:'Het beeld De Verwoeste Stad',waar:'Plein 1940, aan de Leuvehaven bij het Maritiem Museum',let:'Een plek om te herdenken: wees er rustig.'},
  doe:[['ab','Kijk naar het beeld. Wat doet de figuur? Hoe voelt hij zich, denk je?'],['abc','Het beeld heeft een gat in zijn borst. Wat zou dat betekenen?'],
       ['cd','Zoek in de grond een lichtje van de brandgrens. Kijk om je heen: alles binnen de grens is na 1940 gebouwd.'],['de','Waarom koos Rotterdam na de oorlog voor moderne gebouwen in plaats van het oude centrum na te bouwen?'],['e','Het bombardement gebeurde tijdens onderhandelingen. Zoek uit welke verklaringen historici daarvoor geven.']],
  klas:{voor:'Laat een foto zien van Rotterdam voor en na 14 mei 1940. Geef ruimte voor gevoelens.',na:'Doe mee aan of bespreek de herdenking op 14 mei.'}},
 {nr:39,titel:'Carry Ulreich',periode:'1926–2019',j:1942,g:'Carry Ulreich duikt met haar familie onder',tv:9,
  kern:'een Joods meisje uit Rotterdam dat tijdens de onderduik een dagboek schreef',
  hints:['Ik begon een dagboek toen ik twaalf was.','In 1942 dook ik met mijn familie onder bij de familie Zijlmans.','Mijn dagboek verscheen pas in 2016.'],
  les:{jong:'Carry Ulreich was een Joods meisje uit Rotterdam. In de oorlog werden Joden opgepakt. Carry en haar familie verstopten zich bij een andere familie. Daar schreef ze een dagboek. Haar hele familie heeft de oorlog overleefd. Veel later werd haar dagboek een boek.',
       oud:'Aan het begin van de oorlog woonden er ongeveer dertienduizend Joden in Rotterdam. Carry Ulreich begon op haar twaalfde een dagboek. In 1942 dook haar Joodse familie onder bij de katholieke familie Zijlmans aan de Mathenesserweg. Dat was gevaarlijk voor beide gezinnen. Carry schreef over angst, verveling, de bombardementen en haar dromen. Haar familie overleefde de oorlog. In 1946 vertrok ze naar Palestina, waar ze de oprichting van Israël meemaakte. Haar dagboek verscheen in 2016 als ’s Nachts droom ik van vrede.'},
  vragen:['Wat schreef Carry Ulreich tijdens de oorlog?|Een dagboek|Een kookboek|Een krant|Een liedjesboek',
          'Bij wie dook de familie Ulreich onder?|Bij de katholieke familie Zijlmans|Bij de burgemeester|Bij Duitse soldaten|In een kasteel',
          'Waarom was onderduiken gevaarlijk voor de familie Zijlmans?|Wie Joden hielp, kon zwaar gestraft worden|Ze hadden te weinig ruimte voor fietsen|Ze woonden in een museum|Ze waren zelf op reis',
          'Wat is de titel van het dagboek van Carry?|’s Nachts droom ik van vrede|Het Achterhuis|Lof der zotheid|Boefje'],
  open:['In welke straat in Rotterdam zat de familie Ulreich ondergedoken? De Mathenesser…','Mathenesserweg','mathenesserweg','de Mathenesserweg'],
  plek:{naam:'De Mathenesserweg',waar:'Mathenesserweg, Rotterdam-West',let:'Een woonstraat: wees rustig en blijf op de stoep.'},
  doe:[['ab','Loop door de straat. Achter een van deze ramen zat een meisje verstopt. Hoe zou dat zijn?'],['abc','Schrijf een dag in je eigen dagboek. Waar droom jij van?'],
       ['cd','Waarom hielp de familie Zijlmans, terwijl het gevaarlijk was?'],['de','Vergelijk het dagboek van Carry met dat van Anne Frank. Wat is hetzelfde, wat is anders?'],['e','Waarom zijn dagboeken zulke belangrijke bronnen voor historici? Wat zijn de beperkingen?']],
  klas:{voor:'Bespreek wat onderduiken is. Geef ruimte voor vragen.',na:'Lees een stukje voor uit het dagboek en praat erover.'}},
 {nr:40,titel:'Lotte Stam-Beese',periode:'1903–1988',j:1946,g:'Lotte Stam-Beese gaat werken aan de wederopbouw van Rotterdam',tv:9,
  kern:'de architect die na de oorlog nieuwe, groene wijken ontwierp, zoals Pendrecht',
  hints:['Ik kwam uit Duitsland en leerde bij de Bauhaus.','Na de oorlog ontwierp ik nieuwe wijken voor Rotterdam.','Mijn bekendste wijk is Pendrecht.'],
  les:{jong:'Na de oorlog moesten er in Rotterdam veel nieuwe huizen komen. Lotte Stam-Beese tekende hele nieuwe wijken. Ze wilde dat mensen licht, groen en ruimte hadden. Er moesten ook winkels en scholen dichtbij zijn. Een van haar wijken heet Pendrecht.',
       oud:'Lotte Stam-Beese kwam uit Duitsland en leerde het vak bij de beroemde kunstschool Bauhaus. Na de oorlog ging ze werken bij de dienst die Rotterdam opnieuw opbouwde. Ze was lange tijd de enige vrouwelijke stedenbouwkundige daar. Ze ontwierp hele wijken, zoals Kleinpolder, Pendrecht en delen van Ommoord. Ze werkte in de stijl van het Nieuwe Bouwen: licht, groen en ruimte. Elke wijk moest eigen voorzieningen hebben, zoals winkels en scholen. Pendrecht werd een voorbeeld voor andere steden.'},
  vragen:['Wat ontwierp Lotte Stam-Beese?|Nieuwe woonwijken|Schilderijen|Schepen|Kleding',
          'Wat is haar bekendste wijk?|Pendrecht|Delfshaven|Katendrecht|Het centrum',
          'Wat vond zij belangrijk in een wijk?|Licht, groen, ruimte en voorzieningen dichtbij|Zo veel mogelijk fabrieken|Smalle donkere straatjes|Geen bomen',
          'Bij welke kunstschool leerde zij het vak?|Bauhaus|De Haveloze School|De Illustre School|De Handels-Hoogeschool'],
  open:['Hoe heet de wijk in Rotterdam-Zuid die Lotte Stam-Beese ontwierp en die een voorbeeld werd?','Pendrecht','pendrecht'],
  plek:{naam:'De wijk Pendrecht',waar:'Rotterdam-Zuid, rond het Plein 1953 en de Slinge',let:'Een woonwijk: blijf op de stoep.'},
  doe:[['ab','Loop door de wijk. Zie je veel groen? Waar spelen kinderen?'],['abc','Teken een plattegrond van een droomwijk met huizen, school, winkels en groen.'],
       ['cd','Waarom moesten er na 1945 zo snel zo veel huizen komen?'],['de','Waarom zette Stam-Beese winkels en scholen midden in de wijk?'],['e','Is Pendrecht nog steeds een goede wijk om te wonen? Wat zou je nu anders doen?']],
  klas:{voor:'Laat een luchtfoto zien van Pendrecht.',na:'Ontwerp in groepjes een wijk op een groot vel papier.'}},
 {nr:41,titel:'Lloydkade',periode:'1945–1951',j:1951,g:'De eerste Molukse KNIL-soldaten komen met hun gezinnen aan in Rotterdam',tv:10,
  kern:'de kade van de Rotterdamsche Lloyd, waar na 1945 duizenden mensen uit Indonesië en de Molukken aankwamen',
  hints:['Ik ben een kade waar grote passagiersschepen aanlegden.','Na 1945 kwamen hier duizenden mensen uit Indonesië aan.','In 1951 kwam het schip Kota Inten aan met Molukse soldaten en hun gezinnen.'],
  les:{jong:'Lang voeren er grote schepen van Rotterdam naar Indonesië. Een reis duurde weken. Na de oorlog werd Indonesië een vrij land. Veel mensen kwamen toen naar Nederland. Ze kwamen aan bij de Lloydkade. In 1951 kwamen er ook Molukse soldaten met hun gezinnen.',
       oud:'De Rotterdamsche Lloyd voer vanaf 1883 met passagiersschepen naar Nederlands-Indië; een reis duurde ongeveer zes weken. Na de onafhankelijkheidsverklaring van Indonesië in 1945 volgde een oorlog. Daarna kwamen tussen 1945 en 1968 ruim driehonderdduizend mensen uit Indië naar Nederland, veel via Rotterdam. In 1951 legde de Kota Inten aan met de eerste Molukse soldaten van het KNIL en hun gezinnen. Ze werden bij aankomst ontslagen en dachten dat ze tijdelijk in Nederland zouden blijven. Veel van hen voelden zich niet erkend. Bij de Lloydkade moet een nationaal Moluks monument komen.'},
  vragen:['Waar voeren de schepen van de Rotterdamsche Lloyd naartoe?|Naar Nederlands-Indië|Naar Amerika|Naar Noorwegen|Naar Spanje',
          'Wie kwamen er in 1951 met de Kota Inten aan?|Molukse soldaten en hun gezinnen|Belgische vluchtelingen|Chinese zeelieden|Toeristen uit Engeland',
          'Hoe lang duurde een reis naar Indië ongeveer?|Zes weken|Eén dag|Een jaar|Drie uur',
          'Wat dachten veel Molukkers toen ze aankwamen?|Dat ze maar tijdelijk in Nederland zouden blijven|Dat ze op vakantie waren|Dat ze in Amerika waren|Dat ze terug zouden varen naar Rotterdam'],
  open:['Hoe heette het schip waarmee de eerste Molukse soldaten in 1951 aankwamen? De Kota …','Inten','Kota Inten','kota inten'],
  plek:{naam:'De Lloydkade',waar:'Lloydkwartier, bij de Schiehaven in Rotterdam-Delfshaven',let:'Een kade aan het water: blijf van de rand.'},
  doe:[['ab','Kijk naar het water. Hier legden grote schepen aan. Stel je voor dat je hier na zes weken varen aankomt.'],['abc','Vraag thuis of in de klas of iemand familie heeft uit Indonesië of de Molukken.'],
       ['cd','Waarom kwamen er na 1945 zo veel mensen uit Indonesië naar Nederland?'],['de','Waarom voelden veel Molukkers zich niet erkend door Nederland?'],['e','Een monument kan erkenning geven. Wat zou er volgens jou op een Moluks monument moeten staan?']],
  klas:{voor:'Laat Indonesië en de Molukken op de kaart zien.',na:'Interview iemand met een Indische of Molukse achtergrond, of luister naar een interview.'}},
 {nr:42,titel:'In den Rustwat',periode:'1953',j:1953,g:'Bij de watersnood staat het water hoog in herberg In den Rustwat',tv:10,
  kern:'een eeuwenoude herberg die steen voor steen werd verplaatst om hem te redden',
  hints:['Ik ben een herberg uit de zestiende eeuw.','Bij de watersnood van 1953 stond het water binnen hoger dan een volwassene.','In 1960 werd ik steen voor steen op een nieuwe plek opgebouwd.'],
  les:{jong:'In den Rustwat is een heel oud huisje met een rieten dak. Vroeger was het een herberg waar reizigers konden uitrusten. Het stond vaak in het water. In 1953 kwam het water tot hoger dan een volwassene. Toen hebben mensen het huis steen voor steen verhuisd!',
       oud:'In den Rustwat werd rond 1597 gebouwd als herberg aan de Honingerdijk, buiten de stad, aan de weg naar Dordrecht. Het gebouw had vaak last van water. In 1896 kocht de gemeente het. Na het ophogen van de dijken lag de herberg in een kuil. Bij de watersnood van 1953 stond er binnen ongeveer 1,65 meter water. Twee historische verenigingen voorkwamen dat de herberg werd gesloopt. In 1959 werd het gebouw afgebroken en in 1960 steen voor steen opnieuw opgebouwd bij het arboretum Trompenburg. Nu zit er een restaurant in.'},
  vragen:['Wat was In den Rustwat vroeger?|Een herberg|Een kasteel|Een fabriek|Een school',
          'Hoe hoog stond het water binnen in 1953?|Ongeveer 1,65 meter|Een paar centimeter|Tien meter|Er kwam geen water binnen',
          'Hoe werd de herberg gered?|Hij werd steen voor steen verplaatst|Hij werd op palen gezet|Hij kreeg een dak van glas|Hij werd naar Amsterdam gevaren',
          'Wat zit er nu in In den Rustwat?|Een restaurant|Een museum over schepen|Een politiebureau|Een kerk'],
  open:['In welk jaar was de grote watersnood waarbij In den Rustwat onder water stond?','1953','in 1953'],
  plek:{naam:'Restaurant In den Rustwat',waar:'Honingerdijk, bij Arboretum Trompenburg in Kralingen',let:'Een restaurant: kijk van buiten of reserveer vooraf.'},
  doe:[['ab','Kijk naar het rieten dak. Hoe zou het binnen zijn?'],['abc','Hoe hoog is 1,65 meter? Meet het af aan een muur of een volwassene.'],
       ['cd','Waarom zou je een oud huis steen voor steen verplaatsen in plaats van slopen?'],['de','Wat vertelt dit gebouw over de strijd tegen het water in Rotterdam?'],['e','Is een verplaatst gebouw nog echt? Bespreek of de plek ook bij het erfgoed hoort.']],
  klas:{voor:'Laat foto’s zien van de watersnood van 1953.',na:'Maak een stripverhaal over de verhuizing van de herberg.'}},
 {nr:43,titel:'Euromast',periode:'1960',j:1960,g:'De Euromast wordt geopend voor de eerste Floriade',tv:10,
  kern:'de uitkijktoren die in 1960 werd gebouwd voor de eerste Floriade en een symbool van de nieuwe stad werd',
  hints:['Ik werd gebouwd voor een grote tuinbouwtentoonstelling in 1960.','Architect Huig Maaskant ontwierp mij.','Vanaf mijn platform op honderd meter hoogte zie je de hele haven.'],
  les:{jong:'De Euromast is een hoge toren in Rotterdam. Hij werd gebouwd in 1960 voor een groot bloemenfeest: de Floriade. Bovenin kun je over de hele stad kijken. Later kwam er nog een stuk bovenop. Je kunt er ook vanaf abseilen!',
       oud:'In 1960 werd in Rotterdam de eerste Floriade gehouden, een grote tentoonstelling van tuinen en bloemen. Er kwamen ongeveer vier miljoen bezoekers. Voor de Floriade werd de Euromast gebouwd, ontworpen door architect Huig Maaskant. Het uitkijkplatform ligt op ongeveer honderd meter hoogte. In 1970 kwam er de Space Tower bovenop. Bedrijven en Rotterdammers betaalden samen mee. De Euromast werd een symbool van het nieuwe, moderne Rotterdam na de oorlog. Na 1970 werd Rotterdam steeds meer een stad van festivals.'},
  vragen:['Waarvoor werd de Euromast gebouwd?|Voor de eerste Floriade in 1960|Voor de Olympische Spelen|Als vuurtoren|Als kerktoren',
          'Wie ontwierp de Euromast?|Huig Maaskant|Lotte Stam-Beese|Erasmus|Riek Bakker',
          'Wat is de Floriade?|Een grote tentoonstelling van tuinen en bloemen|Een voetbaltoernooi|Een muziekfestival|Een zeilwedstrijd',
          'Wat kwam er in 1970 bovenop de Euromast?|De Space Tower|Een vlag|Een windmolen|Een zwembad'],
  open:['Hoe heet de grote tuin- en bloemententoonstelling waarvoor de Euromast werd gebouwd?','Floriade','de Floriade','floriade'],
  plek:{naam:'De Euromast',waar:'Parkhaven 20, bij Het Park',let:'Kijk vooraf naar de prijzen en openingstijden.'},
  doe:[['ab','Kijk vanaf de Euromast naar beneden. Wat is het grootst dat je ziet?'],['abc','Zoek vanaf boven drie vensters uit deze canon: de Laurenskerk, de Erasmusbrug en de haven.'],
       ['cd','Waarom bouwde Rotterdam na de oorlog graag hoge, moderne gebouwen?'],['de','Een toren als symbool: wat wilde Rotterdam met de Euromast laten zien?'],['e','Vergelijk de Euromast met de Laurenskerk: twee hoogtepunten uit verschillende tijden. Wat zeggen ze over hun tijd?']],
  klas:{voor:'Laat een foto zien van de Floriade in 1960.',na:'Bouw een zo hoog mogelijke toren van papier. Wat maakt hem stevig?'}},
 {nr:44,titel:'Nancy Zeelenberg',periode:'1903–1986',j:1956,g:'Nancy Zeelenberg wordt de eerste vrouwelijke wethouder van Rotterdam',tv:10,
  kern:'de eerste vrouwelijke wethouder van Rotterdam, die de metro en De Doelen mogelijk maakte',
  hints:['Ik was advocaat en zette me in voor kinderen.','In 1956 werd ik de eerste vrouwelijke wethouder van Rotterdam.','Ik mocht de haven niet doen, omdat ik geen touwladders op zou kunnen.'],
  les:{jong:'Nancy Zeelenberg was de eerste vrouw die wethouder werd in Rotterdam. Een wethouder helpt de burgemeester de stad te besturen. Ze regelde het geld voor de metro. Ze zorgde ook voor een groot gebouw voor concerten: De Doelen.',
       oud:'Nancy Zeelenberg was advocaat en zette zich in voor kinderbescherming. Ze werd lid van de PvdA en zat onder meer in de gemeenteraad en in de Eerste en Tweede Kamer. In 1956 werd ze de eerste vrouwelijke wethouder van Rotterdam. Ze kreeg Financiën en niet de haven: de mannen vonden dat een vrouw geen touwladders op kon klimmen naar een schip. Ze regelde het geld voor grote projecten, zoals de metro en de uitbreiding van de haven. Later werd ze ook wethouder van kunst. Ze was trots op de concertzaal De Doelen. Ze werd de ongekroonde koningin van Rotterdam genoemd.'},
  vragen:['Wat werd Nancy Zeelenberg in 1956?|De eerste vrouwelijke wethouder van Rotterdam|De eerste vrouwelijke burgemeester van Nederland|Koningin|Kapitein van een schip',
          'Waarom kreeg ze de haven niet in haar portefeuille?|De mannen vonden dat een vrouw geen touwladders op kon klimmen|Ze kon niet zwemmen|Ze was bang voor water|Ze wilde het zelf niet',
          'Voor welk vervoer regelde ze het geld?|De metro|De zeppelin|De paardentram|Het vliegveld van Schiphol',
          'Op welk gebouw was ze het meest trots?|Concertzaal De Doelen|De Euromast|De Kuip|Het Schielandshuis'],
  open:['Hoe heet een bestuurder die samen met de burgemeester een stad bestuurt?','wethouder','een wethouder','wethouders'],
  plek:{naam:'De Doelen',waar:'Schouwburgplein 50',let:'Kijk vooraf of er een concert voor kinderen of families is.'},
  doe:[['ab','Kijk naar het gebouw. Hoeveel mensen passen erin, denk je?'],['abc','Bedenk een gebouw dat jij zou bouwen als je wethouder was.'],
       ['cd','Waarom was het argument over de touwladders oneerlijk?'],['de','Hoeveel vrouwelijke wethouders heeft Rotterdam nu? Zoek het op.'],['e','Kunst of haven: hoe kies je als stad waar je geld aan uitgeeft?']],
  klas:{voor:'Leg uit wat een wethouder doet.',na:'Speel een gemeenteraadsvergadering na over een nieuw plan voor de buurt.'}},
 {nr:45,titel:'Rellen in de Afrikaanderwijk',periode:'1972',j:1972,g:'In de Afrikaanderwijk zijn zes dagen rellen',tv:10,
  kern:'de rellen van 1972 tegen Turkse arbeiders in de Afrikaanderwijk, en wat de stad daarna deed',
  hints:['Ik ben een wijk op Rotterdam-Zuid.','In de zomer van 1972 waren hier zes dagen rellen.','Het begon met een uitzetting door een huisbaas.'],
  les:{jong:'In 1972 kwamen veel mannen uit Turkije in Rotterdam werken. In de Afrikaanderwijk was er ruzie tussen buurtbewoners en Turkse arbeiders. Er werden ruiten ingegooid. Later kozen veel bewoners de kant van hun buren. Toen werd het weer rustig.',
       oud:'Rond 1970 woonden in de Afrikaanderwijk veel mensen in oude, slechte huizen. Er kwamen ook gastarbeiders uit Turkije, vaak mannen zonder gezin, die in pensions woonden. In de zomer van 1972 wilde een Turkse huisbaas een Nederlandse vrouw met drie kinderen uit haar huis zetten. Daarna vielen buurtbewoners Turkse arbeiders en hun pensions aan. Zes dagen lang waren er rellen; de politie greep in. Later kozen veel bewoners de kant van hun Turkse buren. De stad probeerde daarna mensen te spreiden over wijken, maar dat lukte niet goed. In 2009 werd Ahmed Aboutaleb burgemeester, de eerste in Marokko geboren burgemeester.'},
  vragen:['Waar waren de rellen in 1972?|In de Afrikaanderwijk|In Delfshaven|In Alkmaar|In Kralingen',
          'Waarmee begon de onrust?|Een Turkse huisbaas wilde een vrouw uit haar huis zetten|Er was een voetbalwedstrijd|Er was een overstroming|Een winkel ging dicht',
          'Wie waren gastarbeiders?|Mensen uit andere landen die hier kwamen werken|Toeristen|Soldaten|Leraren uit Rotterdam',
          'Hoe kwam er een einde aan de onrust?|De politie greep in en veel bewoners kozen de kant van hun buren|De wijk werd afgebroken|Iedereen verhuisde|Er kwam sneeuw'],
  open:['Hoe noemde men de mensen die rond 1970 uit Turkije en Marokko kwamen werken? Gast…','gastarbeiders','gastarbeider','arbeidsmigranten'],
  plek:{naam:'Het Afrikaanderplein',waar:'Afrikaanderwijk, Rotterdam-Zuid (markt op woensdag en zaterdag)',let:'Een drukke markt: spreek een plek af om elkaar te vinden.'},
  doe:[['ab','Kijk rond op de markt. Uit hoeveel landen komen de dingen die je ziet?'],['abc','Hoe zeg je hallo in drie talen die je op de markt hoort?'],
       ['cd','Wat kan een buurt doen om ruzie tussen groepen te voorkomen?'],['de','Waarom ontstond de onrust juist in een wijk met slechte huizen?'],['e','Spreiden van nieuwkomers over wijken: zoek uit waarom de stad dat wilde en waarom het mislukte.']],
  klas:{voor:'Bespreek wat gastarbeiders waren en waarom ze kwamen.',na:'Maak een klassenkaart: waar komen onze families vandaan?'}},
 {nr:46,titel:'Jules Deelder',periode:'1944–2019',j:1988,g:'Op Rotterdamse vuilniswagens komen gedichten, de eerste is van Jules Deelder',tv:10,
  kern:'de Rotterdamse dichter en nachtburgemeester in zijn zwarte pak, van wie gedichten op vuilniswagens staan',
  hints:['Ik was dichter en droeg altijd een zwart pak.','Ik was de nachtburgemeester van Rotterdam.','Mijn gedicht stond als eerste op een Rotterdamse vuilniswagen.'],
  les:{jong:'Jules Deelder was een dichter uit Rotterdam. Hij droeg altijd een zwart pak en praatte heel snel. Hij noemde zichzelf de nachtburgemeester. Op vuilniswagens in Rotterdam staan gedichten. Het eerste gedicht was van hem.',
       oud:'Jules Deelder was een Rotterdamse dichter, voordrachtskunstenaar en jazzdrummer. Hij was altijd in het zwart gekleed en droeg zijn gedichten snel en droog voor. Hij werd de nachtburgemeester van Rotterdam genoemd. Hij was een grote fan van Sparta. Hij schreef over de stad, de haven en het leven van gewone Rotterdammers. Vanaf 1988 staan er gedichten op Rotterdamse vuilniswagens; het eerste was van Deelder. Een bekende zin van hem is: Rotterdam is niet te filmen.'},
  vragen:['Wat was Jules Deelder?|Dichter|Burgemeester van Amsterdam|Kapitein|Bakker',
          'Hoe noemde men Jules Deelder?|De nachtburgemeester|De zeeheld|De boekdrukker|De dokter van de stad',
          'Waar staan gedichten in Rotterdam, de eerste van Deelder?|Op vuilniswagens|Op de maan|Op koeien|In de Euromast',
          'Van welke voetbalclub was hij fan?|Sparta|Ajax|PSV|Real Madrid'],
  open:['Welke kleur had het pak dat Jules Deelder altijd droeg?','zwart','zwarte','een zwart pak'],
  plek:{naam:'De vuilniswagens met gedichten',waar:'Overal in de stad, op de vuilniswagens van de gemeente',let:'Kijk van een afstand: een vuilniswagen rijdt achteruit en is gevaarlijk.'},
  doe:[['ab','Zoek een vuilniswagen met een gedicht. Lees het voor.'],['abc','Schrijf een gedicht van vier regels over je straat.'],
       ['cd','Waarom zet een stad gedichten op vuilniswagens?'],['de','Rotterdam is niet te filmen. Wat bedoelde Deelder daarmee, denk je?'],['e','Kies een gedicht van Deelder en draag het voor op zijn manier: snel en droog.']],
  klas:{voor:'Laat een filmpje zien waarin Deelder een gedicht voordraagt.',na:'Houd een gedichtenmiddag in de klas.'}},
 {nr:47,titel:'Het zwarte goud',periode:'1976',j:1962,g:'Rotterdam wordt de grootste haven ter wereld',tv:10,
  kern:'hoe olie de Rotterdamse haven groot maakte, met raffinaderijen in Pernis en het Shellgebouw in de stad',
  hints:['Mijn bijnaam is het zwarte goud.','In 1862 werd ik voor het eerst in Rotterdam opgeslagen, bij de Boompjes.','Voor mij kwamen er raffinaderijen in Pernis en de Botlek.'],
  les:{jong:'Olie noemen ze ook wel het zwarte goud. Er werd veel olie naar Rotterdam gebracht. Daarvoor kwamen er grote havens en fabrieken. Daardoor werd Rotterdam een van de grootste havens van de wereld. Nu proberen we minder olie te gebruiken, voor het klimaat.',
       oud:'In 1862 werd voor het eerst olie opgeslagen bij de Boompjes. Omdat olie snel brandt, verhuisde de opslag naar Charlois, en later naar Pernis, dat in 1934 bij Rotterdam kwam. Na de oorlog groeide de haven met de Botlek, Europoort en de Maasvlakte. Shell bouwde in Pernis een grote raffinaderij, waar olie wordt verwerkt tot benzine en andere producten. In 1962 werd Rotterdam de grootste haven ter wereld. Shell kreeg in 1960 een kantoor aan het Hofplein. Nu staat de olie onder druk: de raffinaderijen stoten veel CO₂ uit en de wereld wil af van fossiele brandstoffen.'},
  vragen:['Wat wordt het zwarte goud genoemd?|Olie|Steenkool|Chocolade|Drop',
          'Waarom verhuisde de olieopslag uit het centrum?|Olie brandt snel en dat was gevaarlijk|Het stonk naar vis|Het was te koud|Het mocht niet van de koning',
          'Wat gebeurt er in een raffinaderij?|Olie wordt verwerkt tot benzine en andere producten|Er wordt kaas gemaakt|Er worden schepen gebouwd|Er worden bloemen gekweekt',
          'Waarom staat de olie nu onder druk?|De wereld wil minder CO₂ uitstoten|Er is te veel olie op de wereld|Olie is te goedkoop|Schepen kunnen geen olie meer vervoeren'],
  open:['In welke wijk staat de grote raffinaderij van Shell? P…','Pernis','pernis'],
  plek:{naam:'Een havenrondvaart',waar:'Vertrek bij de Willemsplein, onder de Erasmusbrug (bijvoorbeeld met Spido)',let:'Kijk vooraf naar de vertrektijden en neem een jas mee.'},
  doe:[['ab','Zoek tijdens de rondvaart een tanker. Hoe groot is hij vergeleken met jouw huis?'],['abc','Tel hoeveel grote opslagtanks je ziet.'],
       ['cd','Waarom ligt de olie-industrie niet in het centrum, maar ver weg in de haven?'],['de','Olie maakte Rotterdam rijk. Wat gebeurt er met de haven als we stoppen met olie?'],['e','Zoek uit hoe de haven werkt aan nieuwe energie, zoals waterstof. Is dat genoeg?']],
  klas:{voor:'Laat zien hoe olie wordt gemaakt en waarvoor we het gebruiken.',na:'Maak een poster: zo leven we met minder olie.'}},
 {nr:48,titel:'Zomercarnaval',periode:'vanaf 1984',j:1984,g:'In Rotterdam wordt voor het eerst het Zomercarnaval gehouden',tv:10,
  kern:'het grote Caribische feest met een kleurrijke optocht door Rotterdam, elk jaar eind juli',
  hints:['Ik ben elk jaar in het laatste weekend van juli.','Ik heb een optocht met duizenden dansers in kleurrijke kostuums.','Ik werd begonnen door mensen uit de Antillen en Aruba.'],
  les:{jong:'Elk jaar is er in de zomer een groot feest in Rotterdam: het Zomercarnaval. Er is een optocht met muziek en dansers in prachtige, kleurrijke kostuums. Het feest komt uit het Caribisch gebied. Bijna een miljoen mensen komen kijken.',
       oud:'Het Zomercarnaval begon in de jaren tachtig, opgericht door onder anderen Marlon Brown uit Aruba. Het feest heeft zijn wortels in het carnaval van de Antillen en andere Caribische landen. Elk jaar in het laatste weekend van juli trekt er een straatparade van kilometers door de stad, met duizenden dansers, praalwagens en bands. Er komen bijna een miljoen bezoekers. Het Zomercarnaval staat op de lijst van immaterieel erfgoed in Nederland. Sommige mensen vinden dat er meer aandacht moet zijn voor de geschiedenis van slavernij en kolonialisme die bij het Caribische carnaval hoort.'},
  vragen:['Wanneer is het Zomercarnaval?|In het laatste weekend van juli|Op 5 december|Met kerst|Op Koningsdag',
          'Waar komt het Zomercarnaval vandaan?|Uit het Caribisch gebied|Uit Duitsland|Uit China|Uit Frankrijk',
          'Wat is het hoogtepunt van het Zomercarnaval?|Een straatparade met dansers en praalwagens|Een voetbalwedstrijd|Een schaaktoernooi|Een zeilrace',
          'Op welke lijst staat het Zomercarnaval?|De lijst van immaterieel erfgoed|De lijst van gebouwen|De lijst van rivieren|De lijst van kastelen'],
  open:['Uit welk eiland kwam Marlon Brown, een van de oprichters? A…','Aruba','aruba'],
  plek:{naam:'De parade van het Zomercarnaval',waar:'Langs de route door het centrum, eind juli (kijk vooraf naar de route)',let:'Erg druk: spreek een plek af om elkaar te vinden en houd kleine kinderen bij de hand.'},
  doe:[['ab','Tel de kleuren in één kostuum. Welke kleur zie je het meest?'],['abc','Ontwerp je eigen carnavalskostuum op papier.'],
       ['cd','Waarom is een feest zo belangrijk voor een groep mensen die ver van hun eiland wonen?'],['de','Wat is immaterieel erfgoed? Noem nog twee voorbeelden in Nederland.'],['e','Moet een feest ook herinneren aan een pijnlijk verleden? Bespreek de kritiek op het carnaval.']],
  klas:{voor:'Laat beelden zien van het Zomercarnaval en van carnaval op Curaçao.',na:'Maak met de klas een eigen optocht met muziek.'}},
 {nr:49,titel:'Riek Bakker',periode:'vanaf 1944',j:1996,g:'De Erasmusbrug wordt geopend',tv:10,
  kern:'de stedenbouwer die de Kop van Zuid plande en koos voor de Erasmusbrug',
  hints:['Ik ben een stedenbouwer met de bijnaam dokter van de stad.','Ik maakte één groot plan voor het oude havengebied op Zuid.','Ik koos voor de brug die de Zwaan wordt genoemd.'],
  les:{jong:'Riek Bakker bedacht hoe de stad eruit moest zien. Op Zuid lag een oude, lege haven. Zij maakte een plan om daar huizen en kantoren te bouwen. Er kwam ook een nieuwe witte brug: de Erasmusbrug. De mensen noemen hem de Zwaan.',
       oud:'Riek Bakker werd in 1986 directeur stadsontwikkeling in Rotterdam. Ze zag kansen in het oude, verlaten havengebied op de zuidoever: de Kop van Zuid. Ze maakte één plan voor het hele gebied, in plaats van losse projecten. Ze praatte direct met bewoners en wist de gemeenteraad te overtuigen. Ze koos voor de Erasmusbrug van architect Ben van Berkel, ook al was die duurder dan een ander ontwerp. In 1996 werd de brug geopend. Ook de Beurstraverse, de Koopgoot, hoort bij haar werk. Ze kreeg de bijnaam dokter van de stad.'},
  vragen:['Welk gebied plande Riek Bakker?|De Kop van Zuid|Pendrecht|Delfshaven|Katendrecht in 1911',
          'Welke brug koos zij?|De Erasmusbrug|De Willemsbrug|De Van Brienenoordbrug|De Brooklyn Bridge',
          'Hoe noemen Rotterdammers de Erasmusbrug?|De Zwaan|De Giraf|De Walvis|De Reus',
          'In welk jaar werd de Erasmusbrug geopend?|1996|1940|1960|1872'],
  open:['Hoe heet het oude havengebied op Zuid dat Riek Bakker plande? De Kop van …','Zuid','Kop van Zuid','zuid'],
  plek:{naam:'De Erasmusbrug',waar:'Tussen het centrum (Boompjes) en de Kop van Zuid',let:'Loop op het voetpad aan de kant en let op fietsers.'},
  doe:[['ab','Loop over de brug. Hoeveel stappen zijn het?'],['abc','Kijk naar de vorm van de brug. Waarom heet hij de Zwaan?'],
       ['cd','Waarom was een brug nodig om de Kop van Zuid te laten groeien?'],['de','De brug was duurder dan een ander ontwerp. Was het de extra kosten waard? Geef je mening.'],['e','Wat betekent het als Noord en Zuid van een stad beter verbonden worden? Zoek uit wat er op Zuid veranderde.']],
  klas:{voor:'Laat foto’s zien van de Kop van Zuid voor en na 1996.',na:'Bouw in groepjes een brug van spaghetti en tape. Welke houdt het meeste gewicht?'}},
 {nr:50,titel:'Gabber',periode:'1989',j:1989,g:'In Rotterdam ontstaat de snelle dansmuziek gabber',tv:10,
  kern:'de snelle, harde dansmuziek en jongerencultuur die rond 1990 in Rotterdam ontstond',
  hints:['Ik ben heel snelle, harde dansmuziek.','Ik ontstond rond 1990 in Rotterdam.','Mijn fans hadden vaak kaalgeschoren hoofden en trainingspakken.'],
  les:{jong:'Gabber is heel snelle, harde dansmuziek. Het ontstond in Rotterdam. Jongeren dansten erop op grote feesten. Ze droegen trainingspakken en sportschoenen. Gabber werd bekend in heel Europa.',
       oud:'Rond 1990 ontstond in Rotterdam gabber, een heel snelle en harde vorm van housemuziek. Het tempo lag vaak tussen 150 en 200 slagen per minuut. Dj’s draaiden het in clubs, zoals Parkzicht bij Het Park. Fans hadden een eigen stijl: kaalgeschoren hoofden, trainingspakken, bomberjacks en sportschoenen. Gabber wordt wel de enige muziek- en jongerencultuur genoemd die in Nederland zelf is ontstaan. Grote feesten trokken duizenden bezoekers. Gabber was een manier voor jongeren om zich te onderscheiden en samen te zijn.'},
  vragen:['Wat is gabber?|Snelle, harde dansmuziek|Een soort kaas|Een sport op het water|Een oud schip',
          'Waar ontstond gabber?|In Rotterdam|In New York|In Londen|In Parijs',
          'Wat droegen gabbers vaak?|Trainingspakken en sportschoenen|Harnassen|Klompen en klederdracht|Kostuums met een hoge hoed',
          'Hoe snel is gabbermuziek ongeveer?|Tussen 150 en 200 slagen per minuut|Tien slagen per minuut|Eén slag per uur|Duizend slagen per seconde'],
  open:['Hoe heet de snelle, harde dansmuziek die rond 1990 in Rotterdam ontstond?','gabber','gabbers','hardcore'],
  plek:{naam:'Het Park bij de Euromast',waar:'Het Park, bij de Parkhaven en de Westzeedijk',let:'Een groot park: spreek een verzamelplek af.'},
  doe:[['ab','Klap zo snel als je kunt. Gabber is nog sneller!'],['abc','Tel je hartslag in een minuut. Hoe verhoudt die zich tot de beat van gabber?'],
       ['cd','Waarom maken jongeren vaak hun eigen muziek en kledingstijl?'],['de','Noem een jongerencultuur van nu. Wat heeft die gemeen met gabber?'],['e','Gabber wordt de enige echt Nederlandse jongerencultuur genoemd. Ben je het daarmee eens? Waarom wel of niet?']],
  klas:{voor:'Laat het verschil horen tussen langzame en snelle muziek.',na:'Maak een tijdlijn van muziek in Nederland: van jazz tot nu.'}},
 {nr:51,titel:'Pim Fortuyn',periode:'1948–2002',j:2002,g:'Leefbaar Rotterdam van Pim Fortuyn wordt de grootste partij',tv:10,
  kern:'de opvallende politicus die met Leefbaar Rotterdam de verkiezingen won en in 2002 werd vermoord',
  hints:['Ik was hoogleraar en werd politicus.','In maart 2002 werd mijn partij Leefbaar Rotterdam de grootste in de stad.','Mijn borstbeeld staat aan de Korte Hoogstraat.'],
  les:{jong:'Pim Fortuyn was een politicus. Hij praatte duidelijk en viel op. In 2002 won zijn partij de verkiezingen in Rotterdam. Hij wilde ook landelijk de baas worden. Maar in mei 2002 werd hij vermoord. Veel mensen waren erg geschrokken en verdrietig.',
       oud:'Pim Fortuyn was socioloog en hoogleraar en werd een bekende columnist. Hij was opvallend, open homo en kritisch over immigratie en de islam. In 2001 werd hij lijsttrekker van Leefbaar Rotterdam. In maart 2002 werd die partij in één keer de grootste in Rotterdam. Daarna richtte hij de Lijst Pim Fortuyn op voor de landelijke verkiezingen. Op 6 mei 2002, vlak voor die verkiezingen, werd hij doodgeschoten door een dierenrechtenactivist. Sinds 2003 staat zijn borstbeeld aan de Korte Hoogstraat.'},
  vragen:['Welke partij won in 2002 de gemeenteraadsverkiezingen in Rotterdam?|Leefbaar Rotterdam|De Rotterdamsche Lloyd|Sparta|De patriotten',
          'Wat gebeurde er op 6 mei 2002?|Pim Fortuyn werd vermoord|De Erasmusbrug werd geopend|Rotterdam werd gebombardeerd|Het Zomercarnaval begon',
          'Wat was Pim Fortuyn voordat hij politicus werd?|Hoogleraar|Kapitein|Bakker|Voetballer',
          'Waar staat het borstbeeld van Pim Fortuyn?|Aan de Korte Hoogstraat|Op de Euromast|In Delfshaven|Op Katendrecht'],
  open:['Hoe heette de Rotterdamse partij waarmee Fortuyn in 2002 won? Leefbaar …','Rotterdam','Leefbaar Rotterdam','rotterdam'],
  plek:{naam:'Het borstbeeld van Pim Fortuyn',waar:'Korte Hoogstraat, tegenover het Schielandshuis',let:'Een herdenkingsplek: wees er rustig.'},
  doe:[['ab','Kijk naar het beeld. Waarom maken mensen een beeld van iemand?'],['abc','Bedenk wat jij zou doen als je de baas van de stad was.'],
       ['cd','Waarom is geweld nooit een goede manier om het oneens te zijn?'],['de','Waarom kregen nieuwe partijen in 2002 ineens zo veel stemmen?'],['e','Hoe kun je in een debat stevig je mening geven en toch respect houden? Oefen het met een stelling.']],
  klas:{voor:'Bespreek wat een politieke partij is en wat verkiezingen zijn.',na:'Houd een debat met regels voor respect.'}},
 {nr:52,titel:'Rotterdamgevoel',periode:'vanaf 1270',j:1908,g:'Voetbalclub Feyenoord wordt opgericht',tv:9,
  kern:'het gevoel dat Rotterdammers verbindt, in een stad die altijd door nieuwkomers is gebouwd',
  hints:['Ik ben geen gebouw of persoon, maar een gevoel.','Ik zit in Feyenoord, Sparta en Excelsior, en in de haven.','Ik groeide door alle nieuwkomers, van Zeeuwen tot Kaapverdianen.'],
  les:{jong:'In Rotterdam wonen mensen uit heel veel landen. Ze zijn er trots op dat ze Rotterdammer zijn. Ze houden van hun voetbalclub, de haven en de stad. Dat noemen we het Rotterdamgevoel. Er is zelfs een gerecht in Rotterdam bedacht: de kapsalon.',
       oud:'Rotterdam is altijd gebouwd door nieuwkomers. Rond 1900 kwamen veel mensen uit Zeeland en Brabant in de haven werken. Ze woonden op Zuid. Later kwamen er Kaapverdianen, Surinamers, Antillianen en gastarbeiders uit Turkije en Marokko. In de jaren zeventig en tachtig ging het slecht met de haven en was er veel werkloosheid. Nu heeft meer dan de helft van de Rotterdammers ouders of grootouders uit een ander land. Wat hen verbindt, is het Rotterdamgevoel: geen woorden maar daden, trots op de stad en de clubs Feyenoord, Sparta en Excelsior. Feyenoord werd in 1908 opgericht. De kapsalon, een gerecht met patat, vlees, kaas en sla, werd in Rotterdam bedacht.'},
  vragen:['Door wie is Rotterdam volgens dit venster altijd gebouwd?|Door nieuwkomers|Door Romeinen|Door de koning|Door één familie',
          'Welk gerecht werd in Rotterdam bedacht?|De kapsalon|De stamppot|De pizza|De haring',
          'Welke voetbalclub werd in 1908 opgericht?|Feyenoord|Ajax|PSV|AZ',
          'Waar kwamen rond 1900 veel nieuwe Rotterdammers vandaan?|Uit Zeeland en Brabant|Uit Japan|Uit Australië|Uit Groenland'],
  open:['Welke Rotterdamse voetbalclub speelt in de Kuip?','Feyenoord','feyenoord'],
  plek:{naam:'De Kuip',waar:'Van Zandvlietplein 1, stadion van Feyenoord',let:'Op een wedstrijddag is het erg druk. Kijk of er een stadiontour is.'},
  doe:[['ab','Zoek in de Kuip de kleuren van de club. Welke zijn het?'],['abc','Vraag drie mensen waar ze trots op zijn in Rotterdam.'],
       ['cd','Wat maakt jou een inwoner van jouw stad of dorp?'],['de','Rotterdam is een stad van nieuwkomers. Zoek drie vensters uit deze canon die dat laten zien.'],['e','Kan een stadsgevoel mensen uit heel verschillende groepen verbinden? Geef voorbeelden voor en tegen.']],
  klas:{voor:'Vraag leerlingen wat ze typisch Rotterdams vinden.',na:'Maak een collage: dit is ons Rotterdamgevoel.'}}
);
})();

// ===== Canon van de stad Utrecht, vensters 16 tot en met 21 en 26 tot en met 44 (vervolg op g6-regio-utrecht.js) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
(function(){
const R = REGIO['utrecht/stad'];
R.uitgewerkt.push(
 {nr:16,titel:'Vredenburg',periode:'1529–1577',j:1529,g:'Keizer Karel V laat kasteel Vredenburg bouwen',tv:5,
  kern:'de dwangburcht die keizer Karel V in Utrecht liet bouwen en die de burgers in 1577 veroverden en afbraken',
  hints:['Ik was een kasteel dat de stad in bedwang moest houden.','Keizer Karel V liet mij in 1529 bouwen.','In 1577 vertrokken de Spaanse soldaten en braken de burgers mij af.'],
  les:{jong:'Keizer Karel V liet in Utrecht een groot kasteel bouwen: Vredenburg. Daar woonden soldaten. Ze moesten ervoor zorgen dat de mensen in de stad deden wat de keizer wilde. De Utrechters vonden dat niet leuk. Later braken ze het kasteel af. Nu staat er een muziekgebouw.',
       oud:'In 1528 kreeg keizer Karel V de macht over Utrecht. Een jaar later begon hij aan kasteel Vredenburg, ontworpen door Rombout Keldermans. Het was een dwangburcht: met soldaten erin kon de keizer de stad in bedwang houden. Later legerde zijn zoon Filips II er Spaanse troepen. In december 1576 beschoten de Spanjaarden de stad vanuit het kasteel. De burgers belegerden het kasteel en op 11 februari 1577 vertrokken de soldaten. Daarna werd Vredenburg afgebroken. Volgens een verhaal leidde Trijn van Leemput de sloop, maar of dat echt zo was, weten we niet. Op de plek staat nu het muziekcentrum TivoliVredenburg.'},
  vragen:['Wie liet kasteel Vredenburg bouwen?|Keizer Karel V|Willibrord|Napoleon|Gerrit Rietveld',
          'Wat is een dwangburcht?|Een kasteel om een stad in bedwang te houden|Een kasteel voor feesten|Een gevangenis voor dieren|Een kerk met torens',
          'Wat gebeurde er in 1577 met het kasteel?|De Spaanse soldaten vertrokken en het werd afgebroken|Het werd een museum|Het werd groter gemaakt|Het werd verkocht aan Frankrijk',
          'Wat staat er nu op de plek van Vredenburg?|Muziekcentrum TivoliVredenburg|De Domtoren|Het Rietveld Schröderhuis|Stadion Galgenwaard'],
  open:['Wie leidde volgens het verhaal de sloop van Vredenburg? Trijn van …','Leemput','van Leemput','Trijn van Leemput'],
  plek:{naam:'Het Vredenburgplein',waar:'Vredenburg, bij muziekcentrum TivoliVredenburg en Hoog Catharijne',let:'Druk plein met fietsers en bussen: blijf bij elkaar.'},
  doe:[['ab','Kijk om je heen. Hier stond vroeger een groot kasteel. Hoe groot zou het zijn?'],['abc','Teken een kasteel met kanonnen die op de stad gericht zijn.'],
       ['cd','Waarom bouwde de keizer een kasteel midden in de stad en niet erbuiten?'],['de','Waarom braken de burgers het kasteel meteen af toen de soldaten weg waren?'],['e','Het verhaal van Trijn van Leemput is een legende. Waarom vertellen mensen zulke verhalen, ook als ze niet zeker zijn?']],
  klas:{voor:'Bespreek wie Karel V was en waarom hij Utrecht wilde beheersen.',na:'Maak een stripverhaal over de belegering van 1577.'}},
 {nr:17,titel:'Stadhuis',periode:'1546',j:1546,g:'Het stadhuis krijgt een nieuwe gevel in renaissancestijl',tv:5,
  kern:'het stadhuis aan de Oudegracht, waar Utrecht al eeuwen wordt bestuurd',
  hints:['Ik sta aan de Oudegracht, bij een brug die naar mij is genoemd.','Ik ben ontstaan uit een paar oude huizen, zoals huis Hasenberg.','De gemeenteraad vergadert nog steeds in mij.'],
  les:{jong:'In het stadhuis wordt de stad bestuurd. Het stadhuis van Utrecht staat aan de Oudegracht. Vroeger waren het een paar losse huizen. Die werden samen één stadhuis. De gemeenteraad vergadert er nog steeds.',
       oud:'Kort na 1122 kreeg het stadsbestuur van Utrecht een eigen gebouw. In 1343 verhuisden de schepenen naar huis Hasenberg, aan de Oudegracht. Later werden er twee buurhuizen bij gekocht. In 1546 kreeg Hasenberg een gevel in renaissancestijl. In de Franse tijd werden rechtspraak en bestuur gescheiden, en er kwamen een college van burgemeester en wethouders en een gemeenteraad. In 1830 was het huidige stadhuis met zijn klassieke gevel af. Rond 2000 werd het verbouwd door de Spaanse architect Enric Miralles. De ambtenaren werken nu bij het station, maar de gemeenteraad vergadert nog in het oude stadhuis.'},
  vragen:['Aan welke gracht staat het stadhuis van Utrecht?|De Oudegracht|De Herengracht|De Singel|De Vecht',
          'Hoe heette een van de oude huizen waaruit het stadhuis ontstond?|Hasenberg|Oudaen|Vredenburg|Paushuize',
          'Wie vergadert er nog steeds in het oude stadhuis?|De gemeenteraad|De paus|De Tweede Kamer|De voetbalclub',
          'Wat werd er in de Franse tijd gescheiden?|Rechtspraak en bestuur|Kerk en klooster|Stad en dorp|Water en land'],
  open:['Hoe heet de brug bij het stadhuis van Utrecht?','Stadhuisbrug','de Stadhuisbrug','stadhuisbrug'],
  plek:{naam:'Het stadhuis aan de Stadhuisbrug',waar:'Stadhuisbrug 1, ingang Korte Minrebroederstraat',let:'Druk punt aan de Oudegracht: let op fietsers.'},
  doe:[['ab','Kijk naar de voorkant van het stadhuis. Tel de zuilen.'],['abc','Zoek aan de achterkant het moderne deel. Wat is het verschil met de voorkant?'],
       ['cd','Wat doet een gemeenteraad? Noem iets wat de raad over jouw buurt kan beslissen.'],['de','Waarom is het belangrijk dat rechters en bestuurders verschillende mensen zijn?'],['e','Een stadhuis met oude en nieuwe delen: wat vind je van zo’n verbouwing van een monument?']],
  klas:{voor:'Leg uit wat een gemeenteraad en een burgemeester doen.',na:'Schrijf een brief aan de gemeenteraad over iets in jullie wijk.'}},
 {nr:18,titel:'De Reformatie',periode:'1566–1580',j:1566,g:'In Utrecht slaan mensen beelden in kerken kapot: de Beeldenstorm',tv:5,
  kern:'de tijd van de Beeldenstorm en de nieuwe protestantse kerk, waarna katholieke diensten verboden werden',
  hints:['In mijn tijd sloegen mensen beelden in kerken kapot.','Dat gebeurde in Utrecht in drie golven: in 1566, 1579 en 1580.','Daarna werden katholieke kerkdiensten verboden.'],
  les:{jong:'Vroeger was bijna iedereen katholiek. Toen kwamen er mensen met nieuwe ideeën over het geloof: de protestanten. Sommigen sloegen beelden in kerken kapot. Dat heet de Beeldenstorm. Daarna mochten katholieken niet meer openlijk naar de kerk.',
       oud:'In de zestiende eeuw kwamen er protestantse ideeën. Op 15 augustus 1566 werd bij Utrecht de eerste hagenpreek gehouden, een preek in de open lucht. Op 23 en 25 augustus 1566 sloegen mensen in Utrechtse kerken beelden kapot: de Beeldenstorm. Als straf liet de hertog van Alva in 1568 ruim tweehonderd mensen veroordelen, van wie 65 werden terechtgesteld. Dat maakte de Spaanse regering nog minder populair. In 1579 en 1580 volgden nieuwe golven, ook in de Dom. Op 18 juni 1580 werden katholieke kerkdiensten verboden. In de Dom zie je nog beelden die toen zijn beschadigd.'},
  vragen:['Wat gebeurde er tijdens de Beeldenstorm?|Mensen sloegen beelden in kerken kapot|Er was een zware storm|De Domtoren viel om|Er werd een nieuwe kerk gebouwd',
          'Wat is een hagenpreek?|Een preek in de open lucht|Een preek in een kasteel|Een lied over heggen|Een verbod op preken',
          'Wie liet in 1568 mensen straffen voor de Beeldenstorm?|De hertog van Alva|Willibrord|Lodewijk Napoleon|Erasmus',
          'Wat gebeurde er op 18 juni 1580?|Katholieke kerkdiensten werden verboden|De Unie van Utrecht werd getekend|De universiteit begon|De Dom werd gebouwd'],
  open:['Hoe heet de gebeurtenis in 1566 waarbij beelden in kerken werden kapotgeslagen?','Beeldenstorm','de Beeldenstorm','beeldenstorm'],
  plek:{naam:'De Domkerk',waar:'Achter de Domtoren, Achter de Dom 1',let:'Een kerk: wees er rustig. Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in de Dom een beeld waar een stuk vanaf is. Wat mist er?'],['abc','Tel de beelden zonder hoofd. Wat denk je dat er gebeurd is?'],
       ['cd','Waarom sloegen mensen beelden kapot? Wat vonden ze ervan?'],['de','Waarom liet de kerk na de Beeldenstorm de beschadigde beelden staan?'],['e','Kapotte beelden zijn ook een bron. Wat vertellen ze over de Reformatie dat een boek niet vertelt?']],
  klas:{voor:'Leg het verschil uit tussen katholiek en protestant in de zestiende eeuw.',na:'Houd een klassengesprek: mag je spullen van een ander geloof vernielen? Waarom niet?'}},
 {nr:19,titel:'Unie van Utrecht',periode:'1579',j:1579,g:'De noordelijke gewesten sluiten de Unie van Utrecht',tv:5,
  kern:'het verbond van 1579 waarin de noordelijke gewesten afspraken samen te vechten tegen de Spaanse koning',
  hints:['Ik ben een verbond uit 1579.','Ik werd besproken in de kapittelzaal van de Dom, nu de aula van de universiteit.','Ik was eigenlijk een grondwet tot 1795.'],
  les:{jong:'In 1579 spraken een paar gewesten af om samen te vechten tegen de koning van Spanje. Dat heet de Unie van Utrecht. Ze beloofden elkaar te helpen. Uit dit verbond groeide later Nederland.',
       oud:'In januari 1579 sloten Holland, Zeeland, Utrecht en andere noordelijke gewesten de Unie van Utrecht. Het was een militair bondgenootschap tegen de Spaanse koning Filips II. De afspraken werden besproken in de grote kapittelzaal van de Dom, die nu de aula van de universiteit is. De gewesten beloofden elkaar te verdedigen, samen belasting te heffen en mannen tussen 18 en 60 op te roepen als soldaat. Over het geloof mocht elk gewest zelf beslissen. In 1581 zegden de gewesten de koning af met het Plakkaat van Verlatinghe. De Unie werkte tot 1795 als een soort grondwet van de Republiek.'},
  vragen:['Wat was de Unie van Utrecht?|Een verbond van gewesten tegen de Spaanse koning|Een voetbalclub|Een universiteit|Een kerk',
          'Waar werd de Unie besproken?|In de kapittelzaal van de Dom|In de Jaarbeurs|In een tent op de Neude|In Madrid',
          'Wat mocht elk gewest zelf beslissen?|Hoe het met het geloof omging|Wie koning van Spanje werd|Welke taal iedereen sprak|Niets',
          'Hoe lang werkte de Unie als een soort grondwet?|Tot 1795|Tot 1580|Tot nu|Eén week'],
  open:['Tegen welk land vochten de gewesten van de Unie van Utrecht?','Spanje','spanje'],
  plek:{naam:'De Aula van het Academiegebouw',waar:'Domplein 29',let:'De aula is niet altijd open: kijk vooraf naar rondleidingen.'},
  doe:[['ab','Zoek op het Academiegebouw het jaartal 1579.'],['abc','Maak met je klas of gezin een verbond: wat beloven jullie elkaar?'],
       ['cd','Waarom sloten de gewesten een verbond? Waarom konden ze het niet alleen?'],['de','Waarom liet de Unie het geloof aan elk gewest over?'],['e','Was de Unie van Utrecht het begin van Nederland? Bespreek argumenten voor en tegen.']],
  klas:{voor:'Laat een kaart zien van de Nederlanden in 1579.',na:'Schrijf in groepjes een eigen unie met vijf afspraken.'}},
 {nr:20,titel:'Universiteit',periode:'1636',j:1636,g:'De Universiteit Utrecht wordt opgericht',tv:6,
  kern:'de universiteit die Utrecht in 1636 kreeg, met de eerste vrouwelijke student van Nederland',
  hints:['Ik werd in 1636 opgericht.','De eerste lessen werden gegeven in de oude kapittelzaal van de Dom.','Anna Maria van Schurman volgde bij mij lessen achter een gordijn.'],
  les:{jong:'In 1636 kreeg Utrecht een universiteit. Daar kunnen mensen studeren na de middelbare school. De eerste lessen waren in een oude zaal bij de Dom. Anna Maria van Schurman was de eerste vrouw die er lessen mocht volgen. Ze zat achter een gordijn.',
       oud:'In 1634 richtte het stadsbestuur een Illustre School op. In 1636 werd die een universiteit. De lessen werden gegeven in de oude kapittelzaal van de Dom. De stad benoemde de hoogleraren. De eerste rector magnificus was de strenge theoloog Gisbertus Voetius. Anna Maria van Schurman mocht als eerste vrouw in Nederland colleges volgen, al zat ze achter een gordijn. In 1639 kwam er een hortus botanicus, een tuin met planten voor onderzoek, en in 1642 een sterrenwacht in een oude stadstoren. Nu is de Universiteit Utrecht een van de grootste universiteiten van Nederland.'},
  vragen:['In welk jaar werd de Universiteit Utrecht opgericht?|1636|1122|1843|1961',
          'Wat was bijzonder aan Anna Maria van Schurman?|Ze was de eerste vrouw die colleges mocht volgen|Ze was de eerste paus|Ze bouwde de Domtoren|Ze bedacht nijntje',
          'Waar zat Anna Maria van Schurman tijdens de colleges?|Achter een gordijn|Op het dak|Buiten op het plein|In de kelder',
          'Wat is een hortus botanicus?|Een tuin met planten voor onderzoek|Een soort sterrenwacht|Een studentenhuis|Een rivier'],
  open:['Hoe heette de eerste vrouw in Nederland die colleges mocht volgen? Anna Maria van …','Schurman','van Schurman','Anna Maria van Schurman'],
  plek:{naam:'Het Universiteitsmuseum en de Oude Hortus',waar:'Lange Nieuwstraat 106',let:'Kijk vooraf naar de openingstijden.'},
  doe:[['ab','Zoek in de Oude Hortus de grootste boom. Hoeveel kinderen zijn nodig om hem te omarmen?'],['abc','Zoek in het museum iets wat vroeger werd gebruikt om onderzoek te doen.'],
       ['cd','Waarom wilde een stad graag een eigen universiteit?'],['de','Waarom mocht een vrouw in 1636 alleen achter een gordijn studeren?'],['e','Een tuin als laboratorium: waarom was een hortus zo belangrijk voor de geneeskunde?']],
  klas:{voor:'Bespreek wat je aan een universiteit kunt studeren.',na:'Schrijf een brief van Anna Maria van Schurman over haar eerste college.'}},
 {nr:21,titel:'Gertrudiskapel',periode:'1645',j:1645,g:'Katholieken komen samen in de verborgen Gertrudiskapel',tv:6,
  kern:'een schuilkerk waar katholieken na het verbod van 1580 in het geheim hun diensten hielden',
  hints:['Ik ben een kerk die je vanaf de straat niet als kerk herkent.','Katholieken kwamen hier samen toen hun diensten verboden waren.','Ik ben genoemd naar een oude parochie, die van Sint-Gertrudis.'],
  les:{jong:'Na 1580 mochten katholieken niet meer naar hun eigen kerken. Ze bleven toch samenkomen, in het geheim. Ze bouwden kerken in gewone huizen. Die heten schuilkerken. De Gertrudiskapel is zo’n schuilkerk.',
       oud:'Na het verbod van 1580 namen de protestanten de kerken over. Veel Utrechters bleven katholiek, ongeveer een derde van de stad. Eerst kwamen ze in het geheim samen in huizen en oude kloosterkapellen. Wie werd betrapt, kreeg een boete. Later bouwden ze schuilkerken in gewone huizen, genoemd naar de oude parochies. Een daarvan was Sint-Gertrudis in de Mariahoek. De overheid gedoogde de schuilkerken, zolang ze vanaf de straat niet als kerk te herkennen waren. De Gertrudiskapel is nu een oudkatholieke kerk.'},
  vragen:['Wat is een schuilkerk?|Een kerk in een gewoon huis, die je van buiten niet herkent|Een kerk onder water|Een kerk zonder dak|Een kerk alleen voor schuilen bij regen',
          'Waarom hielden katholieken hun diensten in het geheim?|Katholieke diensten waren sinds 1580 verboden|Ze waren verlegen|De kerken waren te koud|Het was mode',
          'Welk deel van Utrecht bleef ongeveer katholiek?|Ongeveer een derde|Niemand|Iedereen|Precies de helft',
          'Wanneer mochten schuilkerken blijven bestaan?|Als ze vanaf de straat niet als kerk te herkennen waren|Als ze een hoge toren hadden|Als ze op zondag dicht waren|Nooit'],
  open:['Hoe noemen we een verborgen kerk in een gewoon huis?','schuilkerk','een schuilkerk','schuilkerken'],
  plek:{naam:'De Gertrudiskapel',waar:'Mariahoek, bij de Mariaplaats',let:'Kijk vooraf of de kapel open is.'},
  doe:[['ab','Kijk naar het huis. Zou jij zien dat hier een kerk zit?'],['abc','Ontwerp een geheim teken waarmee je anderen vertelt waar de schuilkerk is.'],
       ['cd','Waarom gedoogde de overheid de schuilkerken, terwijl katholieke diensten verboden waren?'],['de','Zoek in de stad nog een plek waar vroeger in het geheim werd gebeden.'],['e','Gedogen is typisch Nederlands. Noem een voorbeeld van gedogen nu en vergelijk het.']],
  klas:{voor:'Bespreek wat gedogen betekent.',na:'Maak een plattegrond van een huis met een verborgen kerk erin.'}},
 {nr:26,titel:'Sodomietenvervolging',periode:'1730',j:1730,g:'In Utrecht begint de grote vervolging van homoseksuele mannen',tv:7,
  kern:'de grootste vervolging van homoseksuele mannen in de Nederlandse geschiedenis, die in 1730 in Utrecht begon',
  hints:['Het begon in 1730 bij de Domtoren.','Honderden mannen werden vervolgd omdat ze van mannen hielden.','Het was de grootste vervolging van homoseksuele mannen in Nederland.'],
  les:{jong:'Vroeger was het verboden als twee mannen verliefd op elkaar waren. In 1730 begon er in Utrecht een grote jacht op zulke mannen. Veel mannen werden zwaar gestraft. Nu weten we dat dat heel oneerlijk was. Iedereen mag houden van wie hij of zij wil.',
       oud:'In januari 1730 vertelde de koster van de Domtoren dat hij twee mannen samen had betrapt in de Michaëlskapel van de toren. Het werd het begin van de grootste vervolging van homoseksuele mannen in de Nederlandse geschiedenis. Seks tussen mannen heette toen sodomie en gold als een zware misdaad. In ongeveer twee jaar werden in het hele land zo’n driehonderd mannen vervolgd. Ongeveer tachtig van hen kregen de doodstraf, onder wie minstens vijf Utrechters. Pas in 1811 verdween de strafbaarheid. Nu staat in de Grondwet dat discriminatie verboden is.'},
  vragen:['Waar begon de vervolging in 1730?|Bij de Domtoren in Utrecht|In Rotterdam|In Amsterdam|In Rome',
          'Waarom werden de mannen vervolgd?|Omdat ze van mannen hielden|Omdat ze hadden gestolen|Omdat ze geen belasting betaalden|Omdat ze Frans spraken',
          'Hoeveel mannen werden in het hele land ongeveer vervolgd?|Ongeveer driehonderd|Twee|Een miljoen|Tien',
          'Wat staat er nu in de Grondwet?|Dat discriminatie verboden is|Dat alleen mannen mogen trouwen|Dat de Domtoren verboden terrein is|Niets over gelijke behandeling'],
  open:['In welke kapel van de Domtoren begon de zaak in 1730? De …kapel','Michaëlskapel','Michaelskapel','Michaëls'],
  plek:{naam:'De Michaëlskapel in de Domtoren',waar:'Domplein 9, alleen te zien met een rondleiding door de toren',let:'Een rondleiding door de toren: kijk vooraf naar de tijden en de leeftijdsgrens.'},
  doe:[['ab','Bespreek: mag je houden van wie je wilt? Waarom is dat belangrijk?'],['abc','Maak een tekening over gelijke rechten voor iedereen.'],
       ['cd','Waarom werden mensen vroeger gestraft om wie ze liefhadden?'],['de','Zoek uit wanneer mannen en vrouwen van hetzelfde geslacht in Nederland mochten trouwen.'],['e','Waarom is het belangrijk om ook pijnlijke gebeurtenissen in een canon op te nemen?']],
  klas:{voor:'Bespreek rustig wat discriminatie is. Zorg voor een veilige sfeer.',na:'Lees artikel 1 van de Grondwet en maak er een poster van.'}},
 {nr:27,titel:'Runderpest',periode:'1713',j:1713,g:'De runderpest breekt uit rond Utrecht',tv:7,
  kern:'de besmettelijke veeziekte die vanaf 1713 veel koeien doodde en leidde tot de eerste veeartsenschool',
  hints:['Ik ben een ziekte die koeien doodt.','In 1713 brak ik uit rond Utrecht.','Door mij kwam er in Utrecht een school voor veeartsen.'],
  les:{jong:'Vroeger werden koeien soms heel ziek. In 1713 kwam er een besmettelijke koeienziekte: de runderpest. Heel veel koeien gingen dood. Er was minder melk, kaas en vlees. Later kwam er in Utrecht een school voor dierenartsen.',
       oud:'In de zomer van 1713 brak rond Utrecht de runderpest uit, een besmettelijke ziekte bij koeien. Veel boeren verloren hun vee. Er kwam een tekort aan melk, boter, kaas en vlees, en de prijzen stegen. Ook leerlooiers en schoenmakers hadden minder werk. De stad liet vee nog maar via twee poorten binnen. De ziekte kwam steeds terug, tot in de negentiende eeuw. In 1821 werd in Utrecht de Rijksveeartsenijschool opgericht, de eerste opleiding voor veeartsen in Nederland. Daaruit groeide de faculteit Diergeneeskunde.'},
  vragen:['Wat is runderpest?|Een besmettelijke ziekte bij koeien|Een soort kaas|Een storm|Een ziekte bij planten',
          'Wat werd er schaars door de runderpest?|Melk, kaas en vlees|Brood en appels|Hout en steen|Fietsen',
          'Welke school kwam er in 1821 in Utrecht?|Een school voor veeartsen|Een zeevaartschool|Een balletschool|Een rijschool',
          'Hoe probeerde de stad de ziekte buiten te houden?|Vee mocht alleen via twee poorten binnen|Alle koeien moesten zwemmen|Ze bouwden een nieuwe Dom|Ze verboden kaas'],
  open:['Hoe heet de besmettelijke ziekte die vanaf 1713 veel koeien doodde?','runderpest','de runderpest','veepest'],
  plek:{naam:'De Paardenkathedraal',waar:'Biltstraat, het oude gebouw van de veeartsenijschool (nu een hotel)',let:'Kijk van buiten naar het gebouw.'},
  doe:[['ab','Zoek op het gebouw een paardenhoofd of ander dier.'],['abc','Bedenk drie dingen die een dierenarts doet.'],
       ['cd','Waarom raakte niet alleen de boer, maar de hele stad in de problemen door de runderpest?'],['de','Vergelijk de runderpest met een dierziekte van nu, zoals vogelgriep. Wat doet men nu?'],['e','Waarom is onderzoek naar dierziekten ook belangrijk voor de gezondheid van mensen?']],
  klas:{voor:'Bespreek wat besmetting is.',na:'Maak een folder voor boeren in 1713 met tips tegen de ziekte.'}},
 {nr:28,titel:'Fundatie van Renswoude',periode:'1756',j:1754,g:'Vrouwe van Renswoude laat geld na voor slimme weesjongens',tv:7,
  kern:'een stichting uit 1754 die slimme weesjongens een goede opleiding gaf',
  hints:['Ik werd gesticht met het geld van een rijke weduwe.','Ik gaf slimme weesjongens een opleiding.','Mijn gebouw staat aan het eind van de Lange Nieuwstraat.'],
  les:{jong:'Een rijke vrouw liet na haar dood geld na voor weesjongens. Dat zijn jongens zonder ouders. De slimste jongens mochten leren in een mooi gebouw. Ze werden bijvoorbeeld landmeter, ingenieur of zeevaarder.',
       oud:'Maria Duijst van Voorhout, vrouwe van Renswoude, liet in 1754 haar vermogen na aan de weeshuizen van Utrecht, Delft en Den Haag. Met het geld moesten slimme weesjongens een goede opleiding krijgen. In Utrecht kwam er een eigen gebouw, naast het weeshuis in het oude Agnietenklooster, waar nu het Centraal Museum zit. De jongens leerden wiskunde, landmeten en zeevaartkunde, onder andere van leraar Laurens Praalder. Veel van hen kregen een goede baan. De stichting bestaat nog steeds en geeft beurzen aan jongeren.'},
  vragen:['Voor wie was de Fundatie van Renswoude?|Voor slimme weesjongens|Voor rijke meisjes|Voor soldaten|Voor oude mannen',
          'Van wie kwam het geld?|Van de vrouwe van Renswoude|Van de koning|Van de paus|Van de VOC',
          'Wat leerden de jongens onder andere?|Wiskunde, landmeten en zeevaartkunde|Koken en naaien|Paardrijden|Toneelspelen',
          'Welk museum zit nu naast het gebouw?|Het Centraal Museum|Het Rijksmuseum|Het Spoorwegmuseum|Het Van Gogh Museum'],
  open:['Hoe noemen we een kind waarvan de ouders overleden zijn?','wees','weeskind','een wees'],
  plek:{naam:'Het gebouw van de Fundatie van Renswoude',waar:'Agnietenstraat, aan het eind van de Lange Nieuwstraat bij het Centraal Museum',let:'Kijk van buiten naar de gevel.'},
  doe:[['ab','Zoek het wapen op de gevel. Welke kleuren en dieren zie je?'],['abc','Wat zou jij willen leren als je een beurs kreeg?'],
       ['cd','Waarom wilde de vrouwe van Renswoude juist slimme weesjongens helpen?'],['de','Waarom kregen meisjes deze kans toen niet?'],['e','Kansen voor kinderen uit arme gezinnen: wat bestaat er nu, en is het genoeg?']],
  klas:{voor:'Bespreek wat een weeshuis was.',na:'Ontwerp een eigen stichting: wie help je, en hoe?'}},
 {nr:29,titel:'P.P.J. Quint Ondaatje, Utrechtse revolutieleider',periode:'1780–1787',j:1786,g:'Gewapende burgers zetten het stadsbestuur van Utrecht af',tv:7,
  kern:'de patriottenleider uit Ceylon die in 1786 met Utrechtse burgers het stadsbestuur afzette',
  hints:['Ik kwam uit Ceylon, het huidige Sri Lanka, en studeerde rechten in Utrecht.','Ik was leider van de patriotten.','In 1786 zetten burgers het stadsbestuur af, drie jaar voor de Franse Revolutie.'],
  les:{jong:'Quint Ondaatje kwam uit Sri Lanka en studeerde in Utrecht. Hij vond dat gewone burgers meer te zeggen moesten hebben. Hij werd een leider van de patriotten. In 1786 zetten de burgers het stadsbestuur af. Later kwam er een leger dat een einde maakte aan hun plannen.',
       oud:'Pieter Philip Jurriaan Quint Ondaatje werd in 1758 geboren in Ceylon, het huidige Sri Lanka, en studeerde rechten in Utrecht. Hij werd de leider van de Utrechtse patriotten, die meer invloed wilden voor burgers en minder voor de stadhouder en zijn vrienden. Hij gebruikte toespraken, kranten en blokkades van het stadhuis. Op 2 augustus 1786 zetten gewapende burgers het oude stadsbestuur af en kwamen er nieuwe verkiezingen. Dat was drie jaar voor de Franse Revolutie. In 1787 maakte een Pruisisch leger een einde aan de patriottenbeweging. Quint Ondaatje vluchtte naar het buitenland.'},
  vragen:['Waar kwam Quint Ondaatje vandaan?|Uit Ceylon, het huidige Sri Lanka|Uit Spanje|Uit Friesland|Uit Rusland',
          'Wat wilden de patriotten?|Meer invloed voor burgers|Meer macht voor de stadhouder|Een koning uit Pruisen|Minder scholen',
          'Wat gebeurde er op 2 augustus 1786 in Utrecht?|Burgers zetten het stadsbestuur af|De Dom stortte in|De eerste trein reed|De universiteit ging dicht',
          'Wie maakte in 1787 een einde aan de patriottenbeweging?|Een Pruisisch leger|De Romeinen|Napoleon|De paus'],
  open:['Hoe heetten de mensen die rond 1786 meer inspraak voor burgers wilden?','patriotten','de patriotten','patriot'],
  plek:{naam:'De Neude',waar:'De Neude, een plein in het centrum bij het oude postkantoor',let:'Een druk plein met terrassen: blijf bij elkaar.'},
  doe:[['ab','Op een plein komen mensen samen. Waarover zou jij hier een toespraak houden?'],['abc','Maak een spandoek voor meer inspraak van kinderen.'],
       ['cd','Waarom wilden de patriotten minder macht voor de stadhouder?'],['de','Waarom is het bijzonder dat een student uit Ceylon de leider werd?'],['e','De Utrechtse revolutie was drie jaar eerder dan de Franse. Waarom kennen we de Franse beter?']],
  klas:{voor:'Leg uit wie de patriotten en de prinsgezinden waren.',na:'Houd een verkiezing in de klas met twee partijen.'}},
 {nr:30,titel:'Lodewijk Napoleon',periode:'1806–1810',j:1807,g:'Koning Lodewijk Napoleon verhuist zijn hof naar Utrecht',tv:8,
  kern:'de broer van Napoleon die koning van Holland werd en Utrecht een tijdje hoofdstad maakte',
  hints:['Ik was de broer van Napoleon.','Ik werd in 1806 koning van Holland.','Ik maakte Utrecht in 1807 even mijn hoofdstad.'],
  les:{jong:'Lodewijk Napoleon was de broer van de Franse keizer Napoleon. Hij werd koning van ons land. Hij woonde een tijdje in Utrecht. Toen was Utrecht de hoofdstad. Hij liet er een paleis maken. Nu zit er een bibliotheek in.',
       oud:'In 1806 maakte keizer Napoleon zijn broer Lodewijk koning van Holland. In 1807 verhuisde Lodewijk Napoleon zijn hof van Den Haag naar Utrecht. Hij kocht huizen aan de Drift en de Wittevrouwenstraat en liet er een paleis van maken. Utrecht was een tijdje de hoofdstad. Al snel verhuisde de koning naar Amsterdam. In 1810 werd Holland bij Frankrijk ingelijfd en vertrok Lodewijk. In het paleis aan de Drift zit nu de Universiteitsbibliotheek.'},
  vragen:['Wie was Lodewijk Napoleon?|De broer van keizer Napoleon|De zoon van Willem van Oranje|Een Utrechtse bisschop|Een Romeinse generaal',
          'Wat werd Utrecht in 1807 voor korte tijd?|De hoofdstad|Een eiland|Een deel van Duitsland|Een dorp',
          'Wat zit er nu in het paleis aan de Drift?|De Universiteitsbibliotheek|Een station|Een zwembad|Het stadhuis',
          'Wat gebeurde er in 1810?|Holland werd bij Frankrijk ingelijfd|Lodewijk werd paus|Utrecht kreeg stadsrecht|De Dom werd gebouwd'],
  open:['Van welk land werd Lodewijk Napoleon in 1806 koning?','Holland','het Koninkrijk Holland','koninkrijk holland'],
  plek:{naam:'De Universiteitsbibliotheek aan de Drift',waar:'Drift 27',let:'Een bibliotheek voor studenten: wees rustig.'},
  doe:[['ab','Kijk naar het gebouw. Zou je zien dat hier een koning woonde?'],['abc','Bedenk wat een koning allemaal nodig heeft in zijn paleis.'],
       ['cd','Waarom koos Lodewijk Napoleon voor Utrecht, en waarom vertrok hij snel?'],['de','Wat veranderde er in de Franse tijd? Noem twee dingen die we nu nog hebben.'],['e','Lodewijk wilde een goede koning voor Holland zijn, niet alleen de broer van Napoleon. Lukte dat? Zoek het op.']],
  klas:{voor:'Laat een stamboom zien van de familie Bonaparte.',na:'Maak een krantenbericht: de koning komt naar Utrecht!'}},
 {nr:31,titel:'Utrechtse Vestinggordel',periode:'1815–1940',j:1815,g:'Koning Willem I laat de Nieuwe Hollandse Waterlinie aanleggen',tv:8,
  kern:'de ring van forten rond Utrecht die bij de Nieuwe Hollandse Waterlinie hoorde',
  hints:['Ik ben een ring van forten rond Utrecht.','Ik hoorde bij de Nieuwe Hollandse Waterlinie.','Rond mij mocht lang niet gebouwd worden.'],
  les:{jong:'Rond Utrecht liggen forten. Dat zijn kleine vestingen met wallen en water. Ze hoorden bij de Waterlinie. Als er een vijand kwam, zette men het land onder water. Dan kon de vijand er niet door. Nu kun je er wandelen en spelen.',
       oud:'Na 1815 liet koning Willem I de Nieuwe Hollandse Waterlinie aanleggen. Bij gevaar kon een strook land onder water worden gezet, te diep om te lopen en te ondiep om te varen. Rond Utrecht kwamen forten, zoals De Klop, Blauwkapel en de Lunetten. Rond 1870 kwamen er meer forten bij, zoals Fort Rhijnauwen. Rond de forten mocht niet gebouwd worden, zodat de soldaten vrij zicht hadden. Door nieuwe, sterkere granaten raakten de forten al snel verouderd. In 1951 stopte men met de waterlinie. De Nieuwe Hollandse Waterlinie is nu werelderfgoed.'},
  vragen:['Hoe werkte de Nieuwe Hollandse Waterlinie?|Land onder water zetten zodat de vijand er niet door kon|Een hoge muur van steen|Een rij kanonnen op de Domtoren|Een tunnel onder de stad',
          'Welke koning liet de waterlinie aanleggen?|Willem I|Lodewijk Napoleon|Karel V|Willem-Alexander',
          'Waarom mocht er rond de forten niet gebouwd worden?|De soldaten moesten vrij zicht hebben|Er woonden wilde dieren|Het was te nat|Het mocht niet van de paus',
          'Welk fort hoort bij de vestinggordel rond Utrecht?|Fort Rhijnauwen|Fort Knox|Slot Loevestein|Fort Boyard'],
  open:['Hoe heet de verdedigingslinie waarbij land onder water werd gezet? De Nieuwe Hollandse …','Waterlinie','waterlinie','Nieuwe Hollandse Waterlinie'],
  plek:{naam:'Fort Rhijnauwen',waar:'Rhijnauwenselaan, tussen Utrecht en Bunnik',let:'Het fort is niet altijd open: kijk vooraf. Er zijn vleermuizen; wees rustig in de gangen.'},
  doe:[['ab','Loop om het fort. Zie je water en wallen?'],['abc','Hoe diep is te diep om te lopen en te ondiep om te varen? Meet het met je lichaam.'],
       ['cd','Waarom was water een goed wapen voor Nederland?'],['de','Waarom werden de forten al snel ouderwets?'],['e','De waterlinie is werelderfgoed. Wat vertelt ze over hoe Nederland met water omgaat?']],
  klas:{voor:'Laat een kaart zien van de Nieuwe Hollandse Waterlinie.',na:'Maak in een bak met zand een waterlinie en laat het land onderlopen.'}},
 {nr:32,titel:'De Singels',periode:'1829',j:1830,g:'De oude stadswallen van Utrecht worden afgebroken en er komt een park',tv:8,
  kern:'de groene singels die ontstonden toen de oude stadsmuren werden afgebroken',
  hints:['Ik lig om de oude binnenstad heen.','Vroeger stonden hier muren en bastions.','Zocher ontwierp een park langs mij.'],
  les:{jong:'Vroeger stond er een muur om Utrecht. Die was niet meer nodig. De muren werden afgebroken. Langs het water van de stadsgracht kwam een mooi park. Dat heet het Zocherpark. Je kunt er nu wandelen.',
       oud:'Na de aanleg van de waterlinie waren de middeleeuwse muren en bastions van Utrecht niet meer nodig. Burgemeester Van Asch van Wijk wilde de stad vernieuwen. Landschapsarchitect Jan David Zocher maakte een plan. Tussen 1830 en 1872 werd het grootste deel van de muur gesloopt, ook de stadspoorten zoals de Catharijnepoort. Langs de oostkant van de singel kwam een park in Engelse landschapsstijl, met slingerende paden en groepen bomen: het Zocherpark. Buiten de singels bouwde men later nieuwe wijken.'},
  vragen:['Wat stond er vroeger op de plek van de singels?|Muren en bastions van de stad|Een bos|Een zee|Een vliegveld',
          'Wie ontwierp het park langs de singels?|Jan David Zocher|Gerrit Rietveld|Dick Bruna|Willibrord',
          'Waarom waren de muren niet meer nodig?|De waterlinie beschermde de stad|Er waren geen vijanden meer op de wereld|De muren waren te laag|De Romeinen kwamen terug',
          'Hoe heet de stijl van het Zocherpark?|Engelse landschapsstijl|Franse barok|Gotiek|De Stijl'],
  open:['Hoe heet het park dat Zocher langs de singel in Utrecht ontwierp?','Zocherpark','het Zocherpark','zocherpark'],
  plek:{naam:'Het Zocherpark',waar:'Langs de Maliesingel en de Tolsteegsingel',let:'Een park langs het water: blijf van de rand.'},
  doe:[['ab','Loop een stuk langs de singel. Zie je nog resten van de oude muur?'],['abc','Zoek de mooiste boom in het park en teken hem.'],
       ['cd','Waarom maakte men van de oude muren een park en geen straten?'],['de','Waaraan herken je een park in Engelse stijl?'],['e','Steden veranderden in de negentiende eeuw van vesting naar open stad. Wat betekende dat voor de inwoners?']],
  klas:{voor:'Laat een oude en een nieuwe kaart van de singels zien.',na:'Ontwerp een park voor de buurt van de school.'}},
 {nr:33,titel:'De Inktpot',periode:'1843',j:1843,g:'De eerste trein rijdt van Amsterdam naar Utrecht',tv:8,
  kern:'hoe Utrecht een spoorstad werd, met De Inktpot als hoofdkantoor van de spoorwegen',
  hints:['Ik ben een groot bakstenen gebouw bij het station.','Mijn bijnaam komt van mijn donkere kleur.','In mij zat het hoofdkantoor van de spoorwegen.'],
  les:{jong:'In 1843 reed de eerste trein van Amsterdam naar Utrecht. Later kwamen er nog veel meer spoorlijnen. Utrecht lag in het midden van het land. Daarom werd het een spoorstad. Het hoofdkantoor van de spoorwegen is een groot donker gebouw: De Inktpot.',
       oud:'In december 1843 reed de eerste trein van Amsterdam naar Utrecht. Daarna volgden lijnen naar Rotterdam, Den Bosch en Zwolle. Utrecht lag midden in het land en werd het knooppunt van het spoor. De spoorwegmaatschappijen bouwden hun hoofdkantoren in Utrecht. Het grootste werd De Inktpot, rond 1920 gebouwd bij het Moreelsepark. Het is een van de grootste bakstenen gebouwen van Nederland. De bijnaam komt van de donkere kleur en de vorm. Veel Utrechters werkten bij het spoor. Het Spoorwegmuseum zit in het oude Maliebaanstation.'},
  vragen:['Wanneer reed de eerste trein van Amsterdam naar Utrecht?|In 1843|In 1636|In 1954|In 1122',
          'Waarom werd Utrecht een spoorstad?|De stad lag midden in het land|Er was geen rivier|De koning woonde er|Er lag een haven',
          'Wat zat er in De Inktpot?|Het hoofdkantoor van de spoorwegen|Een inktfabriek|Een school|Een kerk',
          'Waar komt de bijnaam De Inktpot vandaan?|Van de donkere kleur en de vorm|Van een schrijver|Van een inktvis|Van de eerste trein'],
  open:['Wat is de bijnaam van het grote hoofdkantoor van de spoorwegen in Utrecht? De …','Inktpot','De Inktpot','inktpot'],
  plek:{naam:'De Inktpot',waar:'Moreelsepark, naast Utrecht Centraal',let:'Een kantoor: kijk van buiten. Let op fietsers rond het station.'},
  doe:[['ab','Kijk naar De Inktpot. Waarom zou het zo heten?'],['abc','Tel hoeveel treinen er in tien minuten op het station aankomen.'],
       ['cd','Waarom is het handig als een land een spoorknooppunt in het midden heeft?'],['de','Hoe veranderde de trein het leven van mensen in de negentiende eeuw?'],['e','Een trein in 1843 deed er ongeveer een uur over. Hoe lang nu? Wat zegt dat over vooruitgang?']],
  klas:{voor:'Laat een spoorkaart van Nederland zien.',na:'Bezoek of bespreek het Spoorwegmuseum en maak een tijdlijn van treinen.'}},
 {nr:34,titel:'Herstel van de bisschoppelijke hiërarchie',periode:'1853',j:1853,g:'De paus benoemt weer een aartsbisschop in Utrecht',tv:8,
  kern:'het moment in 1853 dat katholieken weer bisschoppen kregen, met Utrecht als zetel van de aartsbisschop',
  hints:['Ik gebeurde in 1853.','Voor het eerst sinds 1580 kreeg Utrecht weer een katholieke aartsbisschop.','Veel protestanten protesteerden tegen mij.'],
  les:{jong:'Lang mochten katholieken hun geloof niet openlijk vieren. Vanaf 1848 mocht dat weer. In 1853 kreeg Utrecht weer een katholieke aartsbisschop. Daar waren niet alle mensen blij mee. De katholieke kerken mochten weer gewone kerken zijn.',
       oud:'Na 1580 had Utrecht geen katholieke bisschop meer. Door de grondwet van 1848 kwam er vrijheid van godsdienst en mochten katholieken hun kerk weer organiseren. In 1853 benoemde paus Pius IX Joannes Zwijsen tot aartsbisschop van Utrecht. Veel protestanten waren boos en protesteerden: de Aprilbeweging. Toch ging het door. De schuilkerken werden gewone parochies. De Sint-Catharinakerk aan de Lange Nieuwstraat werd de kathedraal, de hoofdkerk van de aartsbisschop.'},
  vragen:['Wat gebeurde er in 1853?|Utrecht kreeg weer een katholieke aartsbisschop|De Dom werd gebouwd|De eerste trein reed|De Unie werd getekend',
          'Welke grondwet maakte dit mogelijk?|Die van 1848|Die van 1122|Die van 1954|Die van 1579',
          'Hoe heette het protest van protestanten tegen de nieuwe bisschoppen?|De Aprilbeweging|De Beeldenstorm|Het Rampjaar|De Unie',
          'Welke kerk werd de kathedraal?|De Sint-Catharinakerk|De Domkerk|De Pieterskerk|De Buurkerk'],
  open:['Naar welke heilige is de kathedraal aan de Lange Nieuwstraat genoemd?','Catharina','Sint-Catharina','Sint Catharina','de heilige Catharina'],
  plek:{naam:'De Sint-Catharinakathedraal',waar:'Lange Nieuwstraat 36, naast Museum Catharijneconvent',let:'Een kerk: wees rustig. Kijk vooraf of hij open is.'},
  doe:[['ab','Kijk in de kerk naar de ramen. Welke kleuren zie je?'],['abc','Zoek het verschil tussen deze kerk en een schuilkerk.'],
       ['cd','Waarom waren veel protestanten tegen nieuwe katholieke bisschoppen?'],['de','Wat betekent vrijheid van godsdienst? Wat veranderde er in 1848?'],['e','Katholieken kregen in 1853 hun kerk terug. Hoe veranderde dat hun plaats in de samenleving?']],
  klas:{voor:'Herhaal wat er in 1580 gebeurde met de katholieken.',na:'Maak een tijdlijn van 1580 tot 1853 voor de katholieken in Utrecht.'}},
 {nr:35,titel:'Ooglijdersgasthuis',periode:'2e helft 19e eeuw',j:1858,g:'In Utrecht opent een gasthuis voor arme mensen met oogziekten',tv:8,
  kern:'het ziekenhuis voor arme oogpatiënten, waar de beroemde oogarts Donders werkte',
  hints:['Ik was een ziekenhuis voor mensen met oogziekten.','Ik opende in 1858.','De beroemde oogarts Donders werkte in mij.'],
  les:{jong:'In 1858 kwam er in Utrecht een ziekenhuis voor mensen met zieke ogen. Arme mensen konden er ook terecht. Professor Donders was een heel beroemde oogarts. Mensen kwamen van heinde en verre naar hem toe.',
       oud:'In 1858 opende in Utrecht een gasthuis voor arme mensen met oogziekten. Professor Franciscus Cornelis Donders werkte er. Hij was wereldberoemd door zijn onderzoek naar het oog en naar brillen. Patiënten kwamen van ver om door hem behandeld te worden. In de tweede helft van de negentiende eeuw groeide de medische faculteit van Utrecht snel. Er kwamen meer ziekenhuizen, zoals het Wilhelmina Kinderziekenhuis in 1888. Het oude gebouw van het Ooglijdersgasthuis bestaat nog.'},
  vragen:['Voor wie was het Ooglijdersgasthuis?|Voor arme mensen met oogziekten|Voor zieke koeien|Voor soldaten|Voor studenten met hoofdpijn',
          'Welke beroemde oogarts werkte er?|Professor Donders|Professor Voetius|Dick Bruna|Rietveld',
          'In welk jaar opende het gasthuis?|1858|1636|1954|1122',
          'Welk ziekenhuis voor kinderen kwam er in 1888?|Het Wilhelmina Kinderziekenhuis|Het Erasmus MC|Het Paushuize|Het Bartholomeusgasthuis'],
  open:['Hoe heette de beroemde oogarts die in het Ooglijdersgasthuis werkte?','Donders','Franciscus Donders','F.C. Donders'],
  plek:{naam:'Het Ooglijdersgasthuis',waar:'Wijde Begijnestraat, bij de F.C. Dondersstraat',let:'Er wonen en werken mensen: kijk van buiten.'},
  doe:[['ab','Doe een oogtest: lees letters op afstand. Tot hoe ver kun je lezen?'],['abc','Kijk door een vergrootglas. Hoe helpt een bril?'],
       ['cd','Waarom was een ziekenhuis voor arme mensen belangrijk?'],['de','Hoe kan onderzoek van één arts de zorg voor miljoenen mensen veranderen?'],['e','Zoek uit wat Donders ontdekte over brillen. Gebruiken we dat nu nog?']],
  klas:{voor:'Bespreek hoe ogen werken.',na:'Maak een oogtestkaart voor de klas.'}},
 {nr:36,titel:'Industrie langs de Vaartse Rijn',periode:'19e en 20e eeuw',j:1892,g:'Het Merwedekanaal opent',tv:8,
  kern:'het industriegebied langs de Vaartsche Rijn, met scheepswerven, steenbakkerijen en fabrieken',
  hints:['Ik ben een kanaal dat al in 1122 werd gegraven.','Langs mij stonden scheepswerven en steenbakkerijen.','In 1892 nam het Merwedekanaal een deel van mijn werk over.'],
  les:{jong:'De Vaartsche Rijn is een oud kanaal ten zuiden van de binnenstad. Langs het water stonden fabrieken. Daar maakten mensen stenen, tegels en schepen. Later kwamen er ook meubelfabrieken. Veel fabrieken zijn nu weg.',
       oud:'De Vaartsche Rijn werd rond 1122 gegraven. Ten zuiden van de stad werd het een gebied met bedrijven die het water gebruikten. Er waren scheepswerven, en in de negentiende eeuw veel steenbakkerijen en tegelfabrieken. Rond 1865 kwamen er stoommachines. In 1892 werd het Merwedekanaal geopend, waardoor de Vaartsche Rijn minder belangrijk werd. Later kwamen er andere fabrieken, zoals een chemische fabriek en meubelmaker Pastoe. Nu wonen er veel mensen en zijn oude fabrieken omgebouwd tot woningen en bedrijfsruimtes.'},
  vragen:['Wanneer werd de Vaartsche Rijn gegraven?|Rond 1122|In 1892|In 1954|In 2000',
          'Wat werd er langs de Vaartsche Rijn gemaakt?|Stenen, tegels en schepen|Kaas en boter|Auto’s|Computers',
          'Welk kanaal opende in 1892?|Het Merwedekanaal|Het Noordzeekanaal|Het Suezkanaal|De Oudegracht',
          'Waarom stonden fabrieken graag aan het water?|Ze konden spullen per schip vervoeren|Het water was warm|Ze wilden vissen|Het mocht nergens anders'],
  open:['Hoe heet het kanaal dat in 1892 het werk van de Vaartsche Rijn overnam? Het …kanaal','Merwedekanaal','Merwede','merwedekanaal'],
  plek:{naam:'De Vaartsche Rijn',waar:'Langs de kades ten zuiden van de binnenstad, bij de Ravellijn en Tolsteeg',let:'Kades langs het water: blijf van de rand.'},
  doe:[['ab','Zoek een oud fabrieksgebouw langs het water. Wat zou er gemaakt zijn?'],['abc','Tel hoeveel bruggen je ziet.'],
       ['cd','Waarom verdwenen de fabrieken uit de stad?'],['de','Wat gebeurt er nu met oude fabrieksgebouwen? Geef een voorbeeld.'],['e','Industrie, wonen of natuur: wat zou jij met dit gebied doen?']],
  klas:{voor:'Laat een oude foto van de Vaartsche Rijn zien.',na:'Maak een poster: fabriek toen, woning nu.'}},
 {nr:37,titel:'Utrecht Fietsstad',periode:'1885',j:1885,g:'Op de Maliebaan komt het eerste fietspad van Nederland',tv:8,
  kern:'het eerste fietspad van Nederland op de Maliebaan, en hoe Utrecht een fietsstad werd',
  hints:['Ik lig op de Maliebaan.','In 1885 werd ik aangelegd na een verzoek van 45 fietsers.','Men noemt mij het eerste fietspad van Nederland.'],
  les:{jong:'In 1885 kreeg Utrecht het eerste fietspad van Nederland. Het lag op de Maliebaan. Fietsers vroegen erom, want de straten waren hobbelig. Nu is Utrecht een echte fietsstad met heel veel fietsen.',
       oud:'In 1885 vroegen 45 fietsers aan het stadsbestuur of ze een van de wandelpaden op de Maliebaan mochten gebruiken. De stad stemde in. Het pad kreeg grind, zodat fietsers niet over de hobbelige keien hoefden. Het wordt het eerste fietspad van Nederland genoemd. De ANWB, in 1883 opgericht als fietsersbond, zat ook aan de Maliebaan. Rond 1920 waren er in Nederland al ongeveer twee miljoen fietsen. Nu is Utrecht een van de grootste fietssteden ter wereld, met een enorme fietsenstalling bij het station.'},
  vragen:['Waar lag het eerste fietspad van Nederland?|Op de Maliebaan in Utrecht|Op de Dam in Amsterdam|Op de Afsluitdijk|In Rotterdam',
          'Hoeveel fietsers vroegen om het fietspad?|45|Eén|Duizend|Geen',
          'Waarom legde men grind op het pad?|Zodat fietsers niet over hobbelige keien hoefden|Omdat het mooi was|Voor de paarden|Omdat asfalt duur was',
          'Welke bond, opgericht voor fietsers, zat ook aan de Maliebaan?|De ANWB|De KNVB|De VOC|De NS'],
  open:['Op welke straat in Utrecht kwam in 1885 het eerste fietspad?','Maliebaan','de Maliebaan','maliebaan'],
  plek:{naam:'De Maliebaan',waar:'Maliebaan, tussen de Maliesingel en de Burgemeester Reigerstraat',let:'Let op: hier fietsen veel mensen. Blijf op het voetpad.'},
  doe:[['ab','Fiets of loop over de Maliebaan. Hoeveel rijen bomen staan er?'],['abc','Tel fietsers en auto’s in vijf minuten. Wat zijn er meer?'],
       ['cd','Waarom wilden fietsers in 1885 een eigen pad?'],['de','Waarom is Nederland een fietsland geworden? Noem drie redenen.'],['e','Ontwerp een kruispunt dat veilig is voor fietsers. Wat heb je nodig?']],
  klas:{voor:'Laat foto’s zien van oude fietsen, zoals de hoge bi.',na:'Maak een verkeersplan voor een veilige fietsroute naar school.'}},
 {nr:38,titel:'Demka',periode:'1914–1983',j:1914,g:'Staalfabriek Demka komt naar Zuilen',tv:9,
  kern:'de staalfabriek in Zuilen die van een dorp een arbeidersstad maakte en gastarbeiders aantrok',
  hints:['Ik was een staalfabriek in Zuilen.','Ik kwam in 1914 uit Groningen.','Later werkten bij mij veel gastarbeiders uit Italië, Spanje, Turkije en Marokko.'],
  les:{jong:'Demka was een grote fabriek in Zuilen. Er werd staal gemaakt. Veel mensen kwamen er werken. Later kwamen er ook arbeiders uit andere landen. De fabriek is nu dicht. Op de plek staan nu huizen.',
       oud:'In 1914 verhuisde staalgieterij Demka van Groningen naar Zuilen, waar de spoorlijn en het Merwedekanaal elkaar kruisten. De naam komt van de eigenaar, De Muinck Keizer. Ook Werkspoor kwam naar Zuilen. Het dorp groeide snel: van ongeveer elfhonderd inwoners in 1909 naar zo’n vierduizend in 1920. Vanaf de jaren vijftig haalde Demka gastarbeiders uit Italië, Griekenland, Spanje en Turkije, en later uit Marokko. In 1983 ging de fabriek dicht. Zuilen hoort sinds 1954 bij Utrecht.'},
  vragen:['Wat maakte Demka?|Staal|Kaas|Fietsen|Kleren',
          'Waar komt de naam Demka vandaan?|Van de eigenaar De Muinck Keizer|Van een rivier|Van een Romeinse god|Van een gerecht',
          'Waarom koos Demka voor Zuilen?|Daar kruisten spoorlijn en kanaal|Daar woonde de koning|Daar lag een goudmijn|Daar was een strand',
          'Uit welke landen kwamen er gastarbeiders naar Demka?|Italië, Spanje, Turkije en Marokko|Japan en China|Canada en Australië|IJsland en Noorwegen'],
  open:['Wat werd er gemaakt in de fabriek van Demka?','staal','ijzer','gietstaal'],
  plek:{naam:'Het Merwedekanaal in Zuilen',waar:'Langs het Merwedekanaal bij de spoorlijn naar Amsterdam',let:'Blijf van de waterkant af en let op fietsers.'},
  doe:[['ab','Kijk naar het kanaal en het spoor. Waarom is dit een handige plek voor een fabriek?'],['abc','Vraag in de buurt of iemand familie heeft die bij Demka werkte.'],
       ['cd','Waarom kwamen er gastarbeiders naar Nederland?'],['de','Hoe veranderde een dorp als Zuilen door één grote fabriek?'],['e','Wat gebeurt er met een buurt als de grote fabriek sluit? Zoek een voorbeeld.']],
  klas:{voor:'Laat zien hoe staal wordt gemaakt.',na:'Interview iemand van wie de familie als gastarbeider kwam, of luister naar een interview.'}},
 {nr:39,titel:'J.P. Fockema Andreae',periode:'1914–1933',j:1917,g:'Burgemeester Fockema Andreae helpt bij de oprichting van de Jaarbeurs',tv:9,
  kern:'de burgemeester die Utrecht van 1914 tot 1933 liet groeien met nieuwe wijken, de Jaarbeurs en zorg voor monumenten',
  hints:['Ik was burgemeester van Utrecht van 1914 tot 1933.','Ik vroeg Berlage om een plan voor de uitbreiding van de stad.','Ik hielp de Jaarbeurs op te richten.'],
  les:{jong:'Fockema Andreae was burgemeester van Utrecht. In zijn tijd groeide de stad snel. Er kwamen nieuwe wijken met huizen. Hij zorgde ook voor de oude gebouwen. En hij hielp met de eerste Jaarbeurs.',
       oud:'Johan Pieter Fockema Andreae was van 1914 tot 1933 burgemeester van Utrecht. De stad groeide in die tijd van ongeveer 124.000 naar bijna 160.000 inwoners. Er kwamen nieuwe wijken, zoals Ondiep, de Rivierenwijk en Tuinwijk. Hij vroeg architect Berlage om een uitbreidingsplan. Hij zette zich in voor oude gebouwen en richtte mee de vereniging Oud-Utrecht op. Onder zijn bestuur werden onder het Domplein Romeinse resten opgegraven en werd de Domtoren gerestaureerd. In 1917 hielp hij de eerste Jaarbeurs op te richten.'},
  vragen:['Wat was Fockema Andreae?|Burgemeester van Utrecht|Een schilder|Een treinmachinist|Een voetballer',
          'Welke architect vroeg hij om een uitbreidingsplan?|Berlage|Rietveld|Zocher|Keldermans',
          'Wat hielp hij in 1917 op te richten?|De Jaarbeurs|De universiteit|De Domtoren|De ANWB',
          'Welke wijk kwam er in zijn tijd bij?|De Rivierenwijk|Leidsche Rijn|De Uithof|Overvecht'],
  open:['Welke architect maakte op verzoek van Fockema Andreae een uitbreidingsplan? Hendrik Petrus …','Berlage','berlage','H.P. Berlage'],
  plek:{naam:'De Rivierenwijk',waar:'Ten zuiden van de binnenstad, rond de Rijnlaan en de Vechtstraat',let:'Een woonwijk: blijf op de stoep.'},
  doe:[['ab','Zoek in de wijk straatnamen die naar een rivier zijn genoemd. Hoeveel vind je?'],['abc','Kijk naar de huizen. Zijn ze allemaal hetzelfde of verschillend?'],
       ['cd','Waarom moest Utrecht na 1914 nieuwe wijken bouwen?'],['de','Een burgemeester die oude gebouwen beschermt én nieuwe wijken bouwt: hoe combineer je dat?'],['e','Wat is de rol van een burgemeester in Nederland? Vergelijk die met een burgemeester in een ander land.']],
  klas:{voor:'Leg uit wat een burgemeester doet.',na:'Schrijf een plan voor je eigen stad of dorp als jij burgemeester was.'}},
 {nr:40,titel:'De Jaarbeurs',periode:'1917',j:1917,g:'In Utrecht wordt de eerste Nederlandse Jaarbeurs gehouden',tv:9,
  kern:'de beurs waar bedrijven sinds 1917 hun producten laten zien, nu een groot beursgebouw bij het station',
  hints:['Ik begon in 1917, tijdens de Eerste Wereldoorlog.','Bedrijven lieten bij mij hun Nederlandse producten zien.','Nu sta ik naast het Centraal Station.'],
  les:{jong:'In 1917 was er oorlog in Europa. Nederland deed niet mee. Er kwamen weinig spullen uit het buitenland. Daarom lieten Nederlandse bedrijven in Utrecht zien wat ze zelf maakten. Dat was de eerste Jaarbeurs. Nu zijn er nog steeds beurzen.',
       oud:'Tijdens de Eerste Wereldoorlog kwam er weinig handel uit het buitenland. Daarom werd in 1917 in Utrecht de eerste Nederlandse Jaarbeurs gehouden, van 26 februari tot 10 maart. Bedrijven lieten er hun Nederlandse producten zien. Eerst stonden er tijdelijke paviljoens, onder andere op het Vredenburg. In 1920 kwam er een vast gebouw. Na de Tweede Wereldoorlog verhuisde de Jaarbeurs naar de andere kant van het station, aan de Croeselaan. In 1970 opende het Beatrixgebouw, met een brug naar Hoog Catharijne en het station.'},
  vragen:['Waarom werd de eerste Jaarbeurs gehouden?|Om Nederlandse producten te laten zien tijdens de Eerste Wereldoorlog|Om de Domtoren te verkopen|Voor een voetbaltoernooi|Om de koning te kiezen',
          'In welk jaar was de eerste Jaarbeurs?|1917|1843|1636|1973',
          'Waar staat de Jaarbeurs nu?|Naast Utrecht Centraal|In Zuilen|Op het Domplein|In Amsterdam',
          'Wat is een beurs?|Een grote markt waar bedrijven hun producten laten zien|Een portemonnee|Een kerk|Een rivier'],
  open:['Hoe heet de grote handelsbeurs die in 1917 in Utrecht begon?','Jaarbeurs','de Jaarbeurs','jaarbeurs'],
  plek:{naam:'De Jaarbeurs',waar:'Jaarbeursplein, aan de westkant van Utrecht Centraal',let:'Kijk vooraf welke beurs er is en of die geschikt is voor kinderen.'},
  doe:[['ab','Bedenk een product dat jij op een beurs zou laten zien.'],['abc','Ontwerp een kraam voor jouw product.'],
       ['cd','Waarom was het in de oorlog belangrijk om eigen producten te maken?'],['de','Waarom koos men Utrecht voor de Jaarbeurs?'],['e','Beurzen in een tijd van internet: waarom gaan mensen nog naar een beurs?']],
  klas:{voor:'Bespreek wat neutraal zijn in een oorlog betekent.',na:'Houd een klassenbeurs met zelfgemaakte producten.'}},
 {nr:41,titel:'Gerrit Rietveld',periode:'1888–1964',j:1924,g:'Rietveld en Truus Schröder bouwen het Rietveld Schröderhuis',tv:9,
  kern:'de Utrechtse meubelmaker en architect van de rood-blauwe stoel en het Rietveld Schröderhuis',
  hints:['Ik was meubelmaker en architect uit Utrecht.','Ik ontwierp een beroemde rood-blauwe stoel.','Mijn huis uit 1924 is werelderfgoed.'],
  les:{jong:'Gerrit Rietveld was een meubelmaker uit Utrecht. Hij maakte een stoel van latten, in rood, blauw, geel en zwart. Later ontwierp hij een bijzonder huis, samen met Truus Schröder. Binnen kun je muren schuiven. Het huis is werelderfgoed.',
       oud:'Gerrit Rietveld werd in 1888 in Utrecht geboren en leerde het vak in de meubelmakerij van zijn vader. In 1918 ontwierp hij een leunstoel van latten, die hij later rood, blauw, geel en zwart schilderde. Hij hoorde bij De Stijl, een groep kunstenaars die werkte met rechte lijnen en primaire kleuren. In 1924 ontwierp hij met Truus Schröder het Rietveld Schröderhuis. Binnen kun je met schuifwanden de ruimte veranderen. Het huis staat sinds 2000 op de Werelderfgoedlijst van UNESCO. Rietveld ontwierp ook woningen en de Julianahal van de Jaarbeurs.'},
  vragen:['Wat ontwierp Rietveld in 1918?|Een leunstoel van latten|De Domtoren|Een fiets|Een trein',
          'Met wie ontwierp Rietveld zijn beroemde huis?|Met Truus Schröder|Met Dick Bruna|Met Willibrord|Met Zocher',
          'Wat is bijzonder aan het Rietveld Schröderhuis?|Je kunt binnen muren schuiven|Het is helemaal rond|Het drijft op het water|Het heeft geen ramen',
          'Bij welke kunstbeweging hoorde Rietveld?|De Stijl|De gotiek|De barok|De romantiek'],
  open:['Welke kunstbeweging werkte met rechte lijnen en rood, blauw en geel? De …','Stijl','De Stijl','stijl'],
  plek:{naam:'Het Rietveld Schröderhuis',waar:'Prins Hendriklaan 50',let:'Alleen te bezoeken met een rondleiding: reserveer vooraf via het Centraal Museum.'},
  doe:[['ab','Zoek de kleuren rood, geel en blauw aan het huis.'],['abc','Teken een stoel met alleen rechte lijnen en drie kleuren.'],
       ['cd','Waarom zijn schuifwanden handig in een klein huis?'],['de','Wat is er anders aan dit huis dan aan de huizen ernaast?'],['e','Waarom is een woonhuis uit 1924 werelderfgoed? Wat maakt het zo vernieuwend?']],
  klas:{voor:'Laat schilderijen van Mondriaan en de stoel van Rietveld zien.',na:'Bouw een stoel van karton in de stijl van Rietveld.'}},
 {nr:42,titel:'Stad in oorlogstijd',periode:'1940–1945',j:1945,g:'Canadese soldaten bevrijden Utrecht',tv:9,
  kern:'Utrecht tijdens de Duitse bezetting, met de NSB aan de Maliebaan, verzet voor Joodse kinderen en de bevrijding in 1945',
  hints:['Ik ben de tijd van 1940 tot 1945.','De NSB had haar hoofdkwartier aan de Maliebaan.','In mei 1945 kwamen Canadese soldaten de stad binnen.'],
  les:{jong:'Van 1940 tot 1945 was Nederland bezet door Duitsland. Ook in Utrecht was het oorlog. Joodse mensen werden opgepakt. Sommige mensen hielpen Joodse kinderen onderduiken. De laatste winter was er weinig eten. In mei 1945 werd Utrecht bevrijd door Canadese soldaten.',
       oud:'In mei 1940 bleef Utrecht een bombardement zoals in Rotterdam bespaard, omdat Nederland zich overgaf. De Duitsers bezetten de stad. De NSB, de partij die met de bezetter samenwerkte, had haar hoofdkwartier aan de Maliebaan. Joodse inwoners werden weggevoerd en vermoord. Jonge mannen moesten in Duitsland werken. Er was ook verzet: een groep studenten hielp Joodse kinderen aan een onderduikadres. In de hongerwinter van 1944 en 1945 stierven veel mensen. Begin mei 1945 trokken Canadese soldaten via de Biltstraat de stad binnen.'},
  vragen:['Waar had de NSB in Utrecht haar hoofdkwartier?|Aan de Maliebaan|In de Domtoren|In de Jaarbeurs|Op de Oudegracht',
          'Wie bevrijdden Utrecht in mei 1945?|Canadese soldaten|Romeinse soldaten|Franse soldaten|Spaanse soldaten',
          'Wat deden verzetsmensen in Utrecht?|Ze hielpen Joodse kinderen onderduiken|Ze bouwden forten|Ze organiseerden de Jaarbeurs|Ze fietsten naar Parijs',
          'Wat was de hongerwinter?|De laatste oorlogswinter met heel weinig eten|Een feest in de winter|Een koude zomer|Een wedstrijd in schaatsen'],
  open:['Via welke straat trokken de Canadese bevrijders Utrecht binnen? De …straat','Biltstraat','de Biltstraat','biltstraat'],
  plek:{naam:'De Biltstraat',waar:'Biltstraat, van het Wilhelminapark naar de binnenstad',let:'Een drukke straat: blijf op de stoep en let op fietsers.'},
  doe:[['ab','Stel je voor dat hier soldaten op tanks binnenreden en iedereen juichte. Hoe zou dat klinken?'],['abc','Zoek in de stad een gedenksteen of struikelsteen. Lees de naam.'],
       ['cd','Waarom hielpen mensen Joodse kinderen, ook al was het gevaarlijk?'],['de','Waarom is het belangrijk om elk jaar op 4 mei de doden te herdenken?'],['e','Utrecht had een fout imago in de oorlog. Volgens historici klopt dat niet. Hoe onderzoek je zo’n beeld?']],
  klas:{voor:'Bespreek wat bezetting, verzet en bevrijding betekenen.',na:'Schrijf een gedicht voor 4 of 5 mei.'}},
 {nr:43,titel:'Stadion Galgenwaard',periode:'1936',j:1936,g:'Stadion Galgenwaard wordt geopend',tv:9,
  kern:'het voetbalstadion van Utrecht, gebouwd in 1936 als werkverschaffing en nu het thuis van FC Utrecht',
  hints:['Ik werd in 1936 geopend.','Ik ben gebouwd om werklozen werk te geven.','FC Utrecht speelt in mij.'],
  les:{jong:'Stadion Galgenwaard is het voetbalstadion van Utrecht. Het werd gebouwd in 1936. Er waren toen veel mensen zonder werk. Zij mochten helpen bouwen. Nu speelt FC Utrecht er.',
       oud:'In de jaren dertig was er een economische crisis en waren veel mensen werkloos. Om hen werk te geven, werd Stadion Galgenwaard gebouwd: werkverschaffing. Op 21 mei 1936 werd het geopend. De club DOS werd er in 1958 landskampioen. In 1970 gingen DOS, Elinkwijk en Velox samen verder als FC Utrecht. In 1982 werd het stadion vernieuwd en rond 2000 verbouwd tot ruim 24.000 plaatsen. FC Utrecht won de KNVB-beker in 1985, 2003 en 2004.'},
  vragen:['Waarom werd het stadion gebouwd?|Om werklozen werk te geven|Voor de Olympische Spelen|Als kerk|Voor de koning',
          'Welke club speelt nu in Galgenwaard?|FC Utrecht|Ajax|Feyenoord|AZ',
          'Welke drie clubs gingen in 1970 samen als FC Utrecht?|DOS, Elinkwijk en Velox|Ajax, PSV en Feyenoord|Sparta, Excelsior en Feyenoord|AZ, Telstar en HFC',
          'In welk jaar werd het stadion geopend?|1936|1917|1982|2004'],
  open:['Welke voetbalclub speelt in Stadion Galgenwaard?','FC Utrecht','fc utrecht','Utrecht'],
  plek:{naam:'Stadion Galgenwaard',waar:'Herculesplein, Utrecht-Oost',let:'Op een wedstrijddag is het erg druk.'},
  doe:[['ab','Kijk naar het stadion. Hoeveel mensen passen erin?'],['abc','Ontwerp een sjaal voor je eigen club.'],
       ['cd','Wat is werkverschaffing? Waarom deed de overheid dat in de jaren dertig?'],['de','Waarom gaan clubs soms samen, zoals DOS, Elinkwijk en Velox?'],['e','Wat betekent een voetbalclub voor de identiteit van een stad?']],
  klas:{voor:'Bespreek de crisis van de jaren dertig.',na:'Houd een klassenvoetbaltoernooi en maak er een verslag van.'}},
 {nr:44,titel:'Nieuwe wijken',periode:'1954',j:1954,g:'Utrecht wordt veel groter en krijgt land van buurgemeenten',tv:10,
  kern:'de grote uitbreiding van Utrecht vanaf 1954, met nieuwe wijken als Kanaleneiland en Overvecht',
  hints:['Ik ben de tijd waarin Utrecht ineens veel groter werd.','In 1954 kreeg de stad land van Zuilen en andere gemeenten.','Kanaleneiland en Overvecht horen bij mij.'],
  les:{jong:'Na de oorlog waren er te weinig huizen. Utrecht kreeg in 1954 meer grond. Daar werden snel nieuwe wijken gebouwd, met flats en groen. Kanaleneiland en Overvecht zijn zulke wijken.',
       oud:'Eeuwenlang was Utrecht nauwelijks gegroeid in oppervlakte. Na lang overleg kreeg de stad op 1 januari 1954 grond van buurgemeenten, waaronder Zuilen. Utrecht werd meer dan twee keer zo groot. Er was een groot tekort aan woningen. Volgens plan moesten er tienduizenden huizen bijkomen. Er kwamen nieuwe wijken: Hoograven, Kanaleneiland, Tuindorp-Oost, Overvecht en later Lunetten. Om snel te kunnen bouwen, gebruikte men betonnen onderdelen uit de fabriek. In Overvecht kwam een groot winkelcentrum.'},
  vragen:['Wat gebeurde er op 1 januari 1954?|Utrecht kreeg grond van buurgemeenten|De Dom werd gebouwd|De eerste fiets kwam|De Jaarbeurs opende',
          'Waarom moesten er snel nieuwe wijken komen?|Er was een groot tekort aan woningen|Iedereen wilde een kasteel|Het centrum was te leeg|De koning vroeg erom',
          'Welke wijk is na 1954 gebouwd?|Overvecht|De binnenstad|Wijk C|De Oudegracht',
          'Hoe bouwde men snel?|Met betonnen onderdelen uit de fabriek|Met stro en leem|Met alleen hout|Met Lego'],
  open:['Welke gemeente met de staalfabriek Demka hoort sinds 1954 bij Utrecht?','Zuilen','zuilen'],
  plek:{naam:'De wijk Overvecht',waar:'Overvecht, in het noorden van Utrecht, rond het winkelcentrum',let:'Een woonwijk: blijf op de stoep.'},
  doe:[['ab','Tel de verdiepingen van een flat. Hoeveel gezinnen wonen erin?'],['abc','Zoek groen in de wijk: parken, speelplekken, water.'],
       ['cd','Waarom bouwde men na de oorlog zo veel flats?'],['de','Vergelijk een wijk uit de jaren zestig met de binnenstad. Wat is het grootste verschil?'],['e','Moeten oude naoorlogse flats gesloopt of vernieuwd worden? Geef argumenten.']],
  klas:{voor:'Laat een kaart zien van Utrecht voor en na 1954.',na:'Ontwerp in groepjes een nieuwe wijk met alles wat bewoners nodig hebben.'}}
);
})();

// ===== De Gelderse canon, vensters 26 tot en met 37 (vervolg op g6b-regio-gelderland-2.js) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
(function(){
const R = REGIO['gelderland/gelderland'];
R.uitgewerkt.push(
 {nr:26,titel:'De Gelderse adel',periode:'ca. 1795–1900',j:1814,g:'Koning Willem I herstelt de rechten van de adel',tv:8,
  kern:'de adellijke families met kastelen en landgoederen, die in de negentiende eeuw nog veel macht hadden in Gelderland',
  hints:['Wij woonden in kastelen en op landgoederen.','In 1795 werden wij afgeschaft.','Koning Willem I gaf ons in 1814 veel rechten terug.'],
  les:{jong:'In Gelderland staan veel kastelen. Daar woonden adellijke families: jonkheren, baronnen en graven. Ze hadden veel land. Soms betaalden ze met hun eigen geld voor een school of kerk in het dorp.',
       oud:'De adel speelde in Gelderland altijd een grote rol. Adellijke families hadden kastelen, landgoederen en speciale rechten, zoals het recht om te jagen, te vissen of een veerpont te laten varen. In 1795 werd de adel afgeschaft en verdwenen die rechten. Maar in 1814 gaf koning Willem I de adel veel rechten terug. Daarna was meer dan de helft van de Gelderse Provinciale Staten van adel. Veel families zorgden met hun eigen geld voor het dorpsleven, bijvoorbeeld voor een school, een kerk of werk.'},
  vragen:['Wat gebeurde er in 1795 met de adel?|Die werd afgeschaft|Die werd machtiger|Die verhuisde naar Frankrijk|Er veranderde niets',
          'Wie gaf de adel in 1814 veel rechten terug?|Koning Willem I|Napoleon|Karel de Grote|Maarten van Rossum',
          'Welk recht had de adel vaak?|Het recht om te jagen|Het recht om niet naar school te gaan|Het recht om koning te worden|Het recht om geld te drukken',
          'Hoe zorgden adellijke families voor het dorp?|Ze betaalden mee aan een school, kerk of werk|Ze bouwden pretparken|Ze verkochten het dorp|Ze deden niets'],
  open:['Hoe heet een groot stuk grond met bos en een kasteel of groot huis?','landgoed','een landgoed'],
  plek:{naam:'Kasteel Ruurlo',waar:'Ruurlo, in de Achterhoek',let:'In het kasteel zit een museum: kijk vooraf naar de openingstijden.'},
  doe:[['ab','Loop om het kasteel. Hoe kom je binnen als de brug omhoog is?'],['abc','Ontwerp een familiewapen voor je eigen familie.'],
       ['cd','Waarom had de adel juist in Gelderland zo veel macht?'],['de','Wat is het verschil tussen een jonkheer, een baron en een graaf?'],['e','Hoort adel in een democratie? Geef argumenten.']],
  klas:{voor:'Laat een kaart zien met de kastelen in Gelderland.',na:'Maak een tijdlijn van één kasteel: van burcht tot museum.'}},
 {nr:27,titel:'Ontginningen',periode:'ca. 1800–1900',j:1848,g:'Op de hei bij Putten begint een bosbouwbedrijf',tv:8,
  kern:'het omzetten van woeste heide in bos en landbouwgrond in de negentiende eeuw',
  hints:['Van kale hei maakte ik bos en akkers.','Bij Putten begon een advocaat met mij in 1848.','Nieuwe bomen, zoals de douglasspar, groeiden goed.'],
  les:{jong:'Vroeger was de Veluwe op veel plekken kale hei. Er groeide bijna niets. Mensen gingen de hei omspitten. Ze plantten bomen en maakten akkers. Zo kwamen er bossen op de Veluwe.',
       oud:'In de negentiende eeuw wilde men de woeste heide nuttig maken. In 1848 kocht een advocaat uit Utrecht, J.H. Schober, tachtig hectare heide bij Putten. Hij begon er een land- en bosbouwbedrijf: Schovenhorst. Met mensen uit de buurt plantte hij bomen. Vooral de grove den en de douglasspar groeiden goed. Ook landbouwverenigingen en geleerden zochten naar betere manieren van boeren. Het duurde lang voordat gewone boeren de nieuwe methodes gingen gebruiken: pas rond 1880 tot 1890.'},
  vragen:['Wat is ontginnen?|Woeste grond geschikt maken voor landbouw of bos|Een kasteel bouwen|Vis vangen|Een kanaal graven',
          'Waar begon Schober zijn bosbouwbedrijf?|Bij Putten|Bij Nijmegen|Bij Winterswijk|Bij Tiel',
          'Welke boom groeide goed op de ontgonnen grond?|De douglasspar|De palmboom|De bananenboom|De olijfboom',
          'Wanneer gingen gewone boeren de nieuwe methodes gebruiken?|Pas rond 1880 tot 1890|Meteen in 1848|Nooit|In de middeleeuwen'],
  open:['Hoe noemen we kale, onbebouwde grond met vooral heide?','woeste grond','woeste gronden','heide','de heide'],
  plek:{naam:'Landgoed Schovenhorst',waar:'Putten, op de Veluwe',let:'Blijf op de wandelpaden.'},
  doe:[['ab','Zoek een heel hoge boom. Hoeveel kinderen heb je nodig om hem te omarmen?'],['abc','Verzamel drie soorten dennenappels en vergelijk ze.'],
       ['cd','Waarom wilde men in de negentiende eeuw de hei kwijt?'],['de','Waarom duurde het zo lang voordat boeren nieuwe methodes gebruikten?'],['e','Nu maakt men soms bos weer tot hei. Waarom? Wat vind jij?']],
  klas:{voor:'Laat foto’s zien van de Veluwe rond 1850 en nu.',na:'Plant met de klas een boompje en houd bij hoe het groeit.'}},
 {nr:28,titel:'De Kleefse enclaves',periode:'1816–1817',j:1816,g:'De Liemers en dorpen langs de Rijn worden Gelders',tv:8,
  kern:'de gebieden rond Zevenaar en Lobith die eeuwenlang Duits waren en in 1816 en 1817 bij Gelderland kwamen',
  hints:['Wij waren eeuwenlang Duits gebied.','Eerst waren wij van de hertog van Kleef, later van Pruisen.','In 1816 en 1817 werden wij Gelders.'],
  les:{jong:'Rond Zevenaar en Lobith lagen vroeger stukjes land die bij Duitsland hoorden. Ze lagen vlak bij Arnhem en Nijmegen. Dat gaf veel gedoe. In 1816 en 1817 werden ze Nederlands. Nederland gaf Duitsland er wel iets voor terug.',
       oud:'De Liemers, met plaatsen als Zevenaar, Duiven, Huissen en Wehl, en dorpen als Lobith en Kekerdom, hoorden eeuwenlang bij het hertogdom Kleef en later bij Pruisen. Ze lagen als losse stukjes tussen Gelders gebied, vlak bij Arnhem en Nijmegen. Dat gaf veel wrijving, want er golden andere regels. In 1816 en 1817 kwamen deze gebieden bij de provincie Gelderland. In ruil gaf Nederland de vesting Schenkenschans en een stuk land tussen ’s-Heerenberg en Emmerik aan Pruisen.'},
  vragen:['Bij welk land hoorden de Kleefse enclaves eerst?|Bij Kleef en later Pruisen|Bij Frankrijk|Bij België|Bij Engeland',
          'Welke plaats hoorde bij de Kleefse enclaves?|Zevenaar|Apeldoorn|Harderwijk|Zutphen',
          'Wat gaf Nederland in ruil aan Pruisen?|De vesting Schenkenschans en een stuk land|Een kasteel in Arnhem|Geld en kaas|Het eiland Texel',
          'Waarom gaf de oude situatie veel wrijving?|Er golden andere regels vlak bij Gelderse steden|Er woonde niemand|Het lag op zee|Iedereen sprak Engels'],
  open:['Hoe heet een stuk land van een land dat helemaal door een ander land wordt omringd?','enclave','een enclave','enclaves'],
  plek:{naam:'De Rijn bij Lobith',waar:'Lobith, waar de Rijn Nederland binnenstroomt',let:'Blijf ver van de waterkant.'},
  doe:[['ab','Kijk naar de rivier. Waar komt het water vandaan?'],['abc','Teken de grens tussen Nederland en Duitsland op een kaartje.'],
       ['cd','Waarom ruilden landen stukken grond?'],['de','Hoe merk je in de Liemers nog dat het vroeger Duits was?'],['e','Grenzen veranderen soms. Zoek een ander voorbeeld uit de geschiedenis van Nederland.']],
  klas:{voor:'Laat een kaart van Gelderland rond 1800 zien met de Kleefse stukjes.',na:'Speel een onderhandeling na over het ruilen van grond.'}},
 {nr:29,titel:'De Bible Belt',periode:'vanaf 1816',j:1834,g:'Gelovigen scheiden zich af van de Hervormde Kerk',tv:8,
  kern:'het ontstaan van de streken met veel strenge protestantse kerken, van de Veluwe tot het rivierengebied',
  hints:['Ik ben een strook land met veel strenggelovige protestanten.','Ik loop over de noordelijke Veluwe en door de Gelderse Vallei.','Mijn bijnaam is Engels.'],
  les:{jong:'Op sommige plekken in Gelderland gaan veel mensen trouw naar de kerk. Ze houden zich streng aan de regels uit de Bijbel. Zo’n strook land heet de Bijbelgordel. Op zondag is het daar vaak extra rustig.',
       oud:'Na de Franse tijd verloor de Hervormde Kerk haar voorrang. De nieuwe kerkregels van 1816 vonden sommige gelovigen te slap. Zij gingen weg uit de kerk: de Afscheiding. Een van de leiders was Anthony Brummelkamp, dominee in Hattem. Hij werd afgezet en ging later lesgeven aan de school voor dominees in Kampen. Vanaf 1867 mochten mannelijke kerkleden meebeslissen over het bestuur van hun kerk. Daardoor werden strenge kerken sterker. Zo ontstond de Bijbelgordel: een strook van de noordelijke Veluwe en de Gelderse Vallei tot het westelijke rivierengebied.'},
  vragen:['Wat is de Bijbelgordel?|Een strook land met veel strenggelovige protestanten|Een riem van leer|Een weg langs de kerken|Een rivier',
          'Hoe heet het vertrek van gelovigen uit de Hervormde Kerk?|De Afscheiding|De Reformatie|De Verlichting|De Opstand',
          'Waar was Anthony Brummelkamp dominee?|In Hattem|In Rome|In Amsterdam|In Groningen',
          'Waar ligt de Bijbelgordel in Gelderland?|Op de noordelijke Veluwe en in de Gelderse Vallei|In de Achterhoek bij Winterswijk|Alleen in Nijmegen|Nergens'],
  open:['Hoe heet de Bible Belt in het Nederlands?','Bijbelgordel','de Bijbelgordel','bijbelgordel'],
  plek:{naam:'De Grote Kerk van Hattem',waar:'In de binnenstad van Hattem',let:'Kijk vooraf of de kerk open is. Op zondag zijn er diensten.'},
  doe:[['ab','Tel in je eigen dorp of stad hoeveel kerken je ziet.'],['abc','Zoek op een kaart de dorpen van de Bijbelgordel.'],
       ['cd','Waarom gingen sommige gelovigen weg uit de Hervormde Kerk?'],['de','Hoe kun je zien dat je in de Bijbelgordel bent? Denk aan de zondag.'],['e','Vrijheid van godsdienst betekent dat iedereen mag geloven wat hij wil. Hoe zie je dat in Nederland?']],
  klas:{voor:'Laat een kaart van de Bijbelgordel zien.',na:'Maak een overzicht van de verschillende kerken en geloven in de klas, met respect voor iedereen.'}},
 {nr:30,titel:'Het Apeldoorns Kanaal',periode:'1829–1868',j:1829,g:'Het Apeldoorns Kanaal van Hattem tot Apeldoorn is klaar',tv:8,
  kern:'het kanaal dat koning Willem I liet graven van Hattem via Apeldoorn naar Dieren',
  hints:['Ik ben gegraven op bevel van koning Willem I.','Ik loop van Hattem via Apeldoorn naar Dieren.','Toen ik helemaal klaar was, was de trein er al.'],
  les:{jong:'Koning Willem I wilde dat schepen overal konden komen. Daarom liet hij kanalen graven. Een daarvan is het Apeldoorns Kanaal. Honderden mannen groeven het met de schop. Het duurde heel lang voor het helemaal klaar was.',
       oud:'Koning Willem I wilde Nederland moderniseren en liet overal kanalen graven. In 1825 begon het graven van het Apeldoorns Kanaal. Ongeveer tweehonderd man werkten aan een kanaal van 32 kilometer, met vijf sluizen en twintig bruggen. In 1829 was het deel van Hattem tot Apeldoorn klaar. Later werd het doorgetrokken naar Dieren. Door watertekort en ruzie tussen bestuurders duurde dat lang. In 1868 was het kanaal helemaal open, maar toen was het eigenlijk al te laat: de trein was sneller.'},
  vragen:['Welke koning liet het Apeldoorns Kanaal graven?|Willem I|Willem III|Lodewijk Napoleon|Karel V',
          'Hoe lang was het eerste deel van het kanaal?|32 kilometer|3 kilometer|320 kilometer|1 kilometer',
          'Waarom was het kanaal in 1868 eigenlijk te laat?|De trein was er al|Het water was op|Er waren geen schepen meer|De koning was boos',
          'Wat zit er in een kanaal om het waterpeil te regelen?|Sluizen|Molens|Tunnels|Liften voor auto’s'],
  open:['Hoe heet een bouwwerk waarmee schepen van hoog naar laag water kunnen?','sluis','een sluis','sluizen'],
  plek:{naam:'Het Apeldoorns Kanaal in Apeldoorn',waar:'Langs het kanaal aan de oostkant van Apeldoorn',let:'Blijf van de waterkant af en let op fietsers.'},
  doe:[['ab','Zoek een brug of sluis. Teken hem.'],['abc','Tel hoeveel bruggen je ziet als je een stukje langs het kanaal loopt.'],
       ['cd','Waarom wilde Willem I zo graag kanalen?'],['de','Waarom won de trein het van het kanaal?'],['e','Waarvoor wordt het kanaal nu gebruikt? Is graven toch nuttig geweest?']],
  klas:{voor:'Laat op een kaart de kanalen van Willem I zien.',na:'Bouw een sluis van melkpakken en test hem met water.'}},
 {nr:31,titel:'Steenfabrieken',periode:'ca. 1830–1900',j:1865,g:'Gelderland telt 160 steenfabrieken',tv:8,
  kern:'de fabrieken langs de rivieren en in de Achterhoek, waar met nieuwe machines stenen en ijzer werden gemaakt',
  hints:['Ik maakte bakstenen van klei.','Ik stond vaak langs de rivier.','Door de nieuwe wegen had men mij veel nodig.'],
  les:{jong:'Langs de rivieren ligt veel klei. Daarvan maakten fabrieken bakstenen. Er waren steeds meer stenen nodig voor huizen en wegen. Daarom kwamen er heel veel steenfabrieken bij. In de Achterhoek waren ook ijzerfabrieken.',
       oud:'In 1834 zette J.R. Krepel in Klarenbeek bij Voorst als een van de eersten in Gelderland een stoommachine in zijn fabriek. Er kwamen meer fabrieken. In 1824 had de provincie 39 steenfabrieken, in 1865 al 160. Dat kwam onder andere doordat de overheid verharde wegen aanlegde, waarvoor veel stenen nodig waren. De meeste steenfabrieken lagen in het rivierengebied, waar klei is. Rond 1900 waren er grote ijzergieterijen in de Achterhoek, in Terborg, Winterswijk en Ulft.'},
  vragen:['Waarvan maakte een steenfabriek bakstenen?|Van klei|Van zand|Van hout|Van glas',
          'Hoeveel steenfabrieken had Gelderland in 1865?|160|16|1.600|6',
          'Waarom waren er zo veel stenen nodig?|Voor huizen en verharde wegen|Voor schepen|Voor kleding|Voor speelgoed',
          'Waar lagen de meeste steenfabrieken?|In het rivierengebied|Op de hei|In de duinen|In de bergen'],
  open:['Welke machine zette Krepel in 1834 als een van de eersten in zijn fabriek?','stoommachine','een stoommachine'],
  plek:{naam:'Het DRU Industriepark',waar:'Ulft, in de Achterhoek',let:'Het oude fabrieksterrein is nu een plek voor cultuur. Kijk wat er open is.'},
  doe:[['ab','Zoek een muur van bakstenen. Hoeveel stenen tel je in één rij?'],['abc','Bak zelf een steentje van klei en laat het drogen.'],
       ['cd','Waarom liggen steenfabrieken bij de rivier?'],['de','Wat veranderde er voor werkers toen er stoommachines kwamen?'],['e','Oude fabrieken worden nu vaak cultuurplekken. Is dat een goed idee?']],
  klas:{voor:'Laat een baksteen zien en vraag hoe hij gemaakt is.',na:'Maak een tijdlijn van ambacht naar fabriek.'}}
);
R.uitgewerkt.push(
 {nr:33,titel:'De Oosterbeekse School',periode:'1840–1870',j:1850,g:'Schilders trekken naar Oosterbeek om het landschap te schilderen',tv:8,
  kern:'de schilders die in de natuur rond Oosterbeek het licht en de sfeer van het landschap schilderden',
  hints:['Wij waren schilders.','Wij schilderden buiten, in de bossen bij Oosterbeek.','Wij waren de eerste schildersgroep van die soort in Nederland.'],
  les:{jong:'Rond Oosterbeek is het heel mooi. Er zijn bossen, beken en heuvels. Lang geleden kwamen schilders hier wonen. Ze schilderden buiten, in de natuur. Ze wilden het licht en de sfeer laten zien.',
       oud:'Oosterbeek, Renkum en Wolfheze vormden samen de oudste schilderskolonie van Nederland: een plek waar veel schilders samen werkten. Het landschap van de Veluwezoom, met bossen, beken, vennen en heuvels, trok hen aan. Ze wilden sfeer, licht en lucht vastleggen. Een van de belangrijkste schilders was Johannes Warnardus Bilders. Later noemde men deze groep de Oosterbeekse School. Ze waren voorlopers van de bekende Haagse School.'},
  vragen:['Wat is een schilderskolonie?|Een plek waar veel schilders samen werken|Een verfwinkel|Een school voor kinderen|Een museum',
          'Wat wilden de schilders van de Oosterbeekse School laten zien?|Sfeer, licht en lucht van het landschap|Moderne fabrieken|Portretten van koningen|Strips',
          'Wie was een van de belangrijkste schilders?|Johannes Warnardus Bilders|Rembrandt|Van Gogh|Mondriaan',
          'Wat trok de schilders naar Oosterbeek?|Het mooie landschap|De grote stad|De haven|De fabrieken'],
  open:['Hoe noemen we een plek waar veel schilders samen wonen en werken?','schilderskolonie','een schilderskolonie','kunstenaarskolonie'],
  plek:{naam:'De natuur rond Oosterbeek',waar:'De Veluwezoom bij Oosterbeek en Wolfheze',let:'Neem papier en potloden mee.'},
  doe:[['ab','Schilder of teken buiten een boom of een beek.'],['abc','Maak twee tekeningen van dezelfde plek: een bij zon en een bij bewolking.'],
       ['cd','Waarom gingen schilders buiten schilderen?'],['de','Wat is het verschil tussen een foto en een schilderij van een landschap?'],['e','Zoek een schilderij van de Oosterbeekse School en ga naar de plek. Wat is er veranderd?']],
  klas:{voor:'Laat een landschapsschilderij zien en vraag wat de schilder wilde laten voelen.',na:'Houd een buitenschilderles op het schoolplein.'}},
 {nr:34,titel:'Katholieke herleving',periode:'vanaf 1848',j:1843,g:'In Nijmegen verschijnt het eerste katholieke blad van Gelderland',tv:8,
  kern:'de katholieken die in de negentiende eeuw opkwamen voor gelijke rechten, met eigen kranten en organisaties',
  hints:['Wij waren lang tweederangs burgers.','In de negentiende eeuw kwamen wij op voor gelijke rechten.','Wij begonnen eigen kranten in Nijmegen.'],
  les:{jong:'Katholieken mochten lang hun geloof niet vrij vieren. Na 1795 mocht het wel, maar ze werden nog steeds niet gelijk behandeld. Rond 1850 kwamen ze daarvoor op. Ze begonnen eigen kranten en clubs.',
       oud:'Sinds 1795 mochten katholieken vrij hun geloof belijden. Toch werden ze nog lang als tweederangs burgers behandeld. Rond 1850 kwamen ze daar openlijk tegen in verzet. In 1843 begon Christiaan Verwayen in Nijmegen het eerste katholieke blad van Gelderland. In 1848 volgde De Gelderlander. Katholieke leiders richtten eigen verenigingen op om armoede en ongeletterdheid te bestrijden. Er werden veel nieuwe katholieke kerken gebouwd.'},
  vragen:['Sinds wanneer mochten katholieken vrij hun geloof belijden?|Sinds 1795|Sinds 1500|Sinds 1950|Sinds 2000',
          'Welke krant verscheen in 1848?|De Gelderlander|De Telegraaf|Het Parool|De Volkskrant',
          'Waartegen wilden katholieke organisaties vechten?|Tegen armoede en ongeletterdheid|Tegen de Romeinen|Tegen de zee|Tegen de trein',
          'In welke stad begon het eerste katholieke blad van Gelderland?|Nijmegen|Apeldoorn|Harderwijk|Zutphen'],
  open:['Welke Gelderse krant verscheen voor het eerst in 1848?','De Gelderlander','Gelderlander','de gelderlander'],
  plek:{naam:'Een negentiende-eeuwse katholieke kerk',waar:'Een katholieke kerk uit de negentiende eeuw bij jou in de buurt',let:'Kijk vooraf of de kerk open is.'},
  doe:[['ab','Zoek in de kerk naar beelden en gekleurde ramen. Wat zie je?'],['abc','Zoek uit in welk jaar de kerk gebouwd is.'],
       ['cd','Waarom bouwden katholieken na 1850 zo veel nieuwe kerken?'],['de','Waarom waren eigen kranten belangrijk om voor je rechten op te komen?'],['e','Vergelijk de strijd van de katholieken met een groep die nu opkomt voor gelijke rechten.']],
  klas:{voor:'Bespreek: wat betekent tweederangs burger?',na:'Maak een krantenvoorpagina uit 1848.'}},
 {nr:35,titel:'De Vierdaagse',periode:'vanaf 1909',j:1909,g:'De eerste Vierdaagse wordt gelopen',tv:9,
  kern:'de wandeltocht van vier dagen die in 1909 begon en sinds 1925 vanuit Nijmegen wordt gelopen',
  hints:['Ik ben een wandeltocht.','Ik duur vier dagen.','Sinds 1925 begin en eindig ik in Nijmegen.'],
  les:{jong:'Elk jaar in juli lopen heel veel mensen de Vierdaagse in Nijmegen. Ze wandelen vier dagen lang. Langs de kant staan mensen te juichen. Aan het eind krijgen de lopers bloemen: gladiolen.',
       oud:'In 1909 organiseerde een sportbond een wandeltocht van vier dagen, naar een idee van luitenant C.D. Viehoff. Lopers moesten fit zijn, net als soldaten. In Gelderland waren Zutphen en Arnhem start- en eindplaats. Koningin Wilhelmina was geïnteresseerd. In 1916 werd een vaste plek uitgeprobeerd: een legerkamp. Sinds 1925 wordt de Vierdaagse vanuit Nijmegen gelopen. Nu is het de grootste meerdaagse wandeltocht ter wereld.'},
  vragen:['Hoeveel dagen duurt de Vierdaagse?|Vier|Twee|Zeven|Tien',
          'Vanuit welke stad wordt de Vierdaagse sinds 1925 gelopen?|Nijmegen|Arnhem|Zutphen|Apeldoorn',
          'Wie bedacht de Vierdaagse?|Luitenant C.D. Viehoff|Koningin Wilhelmina|Karel de Grote|Dick Bruna',
          'Welke bloem krijgen de lopers aan het eind?|De gladiool|De tulp|De roos|De zonnebloem'],
  open:['In welk jaar werd de eerste Vierdaagse gelopen?','1909'],
  plek:{naam:'De Via Gladiola',waar:'Sint Annastraat in Nijmegen, waar de lopers binnenkomen',let:'In de Vierdaagseweek in juli is het hier heel druk.'},
  doe:[['ab','Loop zelf een stuk van de route. Hoeveel stappen zet je?'],['abc','Maak een kaartje van een wandeling van vijf kilometer rond je school.'],
       ['cd','Waarom begon de Vierdaagse als een tocht om fit te worden?'],['de','Waarom komen er nu lopers uit de hele wereld?'],['e','Wat betekent de Vierdaagse voor de stad Nijmegen?']],
  klas:{voor:'Vraag wie wel eens een wandeltocht heeft gelopen.',na:'Organiseer een klassenvierdaagse: elke dag een stukje.'}},
 {nr:36,titel:'Vluchtelingen op de hei',periode:'1914–1918',j:1914,g:'Belgische vluchtelingen komen naar de Veluwe',tv:9,
  kern:'de Belgische vluchtelingen die in de Eerste Wereldoorlog op de Veluwe werden opgevangen',
  hints:['Wij vluchtten in 1914 uit België.','Op de Veluwe kwamen kampen voor ons.','De meesten van ons woonden bij gewone mensen thuis.'],
  les:{jong:'In 1914 brak er oorlog uit. Duitse soldaten vielen België binnen. Heel veel Belgen vluchtten naar Nederland. Op de Veluwe kwamen kampen met houten barakken. Maar de meeste Belgen woonden bij Nederlandse gezinnen.',
       oud:'Tijdens de Eerste Wereldoorlog bleef Nederland neutraal. Toen Duitsland België binnenviel, vluchtten heel veel Belgen naar Nederland. Op de Veluwe werden er zo’n honderdduizend opgevangen. De eersten kwamen in een leeg legerkamp in Oldebroek. In december 1914 ging in Nunspeet een kamp met barakken open. Bij Ede, op de Ginkelse Heide, kwam een vluchtoord. Ongeveer tachtig procent van de vluchtelingen woonde niet in een kamp, maar bij gewone mensen of in hotels. Belgische soldaten werden in aparte kampen opgesloten.'},
  vragen:['Waarom vluchtten de Belgen in 1914?|Duitsland viel België binnen|Er was een overstroming|Ze gingen op vakantie|Er was een aardbeving',
          'Waar woonden de meeste Belgische vluchtelingen?|Bij gewone mensen of in hotels|Allemaal in kampen|Op schepen|In kastelen',
          'Hoe bleef Nederland in de Eerste Wereldoorlog?|Neutraal|Het vocht mee met Duitsland|Het vocht mee met Frankrijk|Het werd bezet',
          'Waar ging in december 1914 een barakkenkamp open?|In Nunspeet|In Amsterdam|In Brussel|In Maastricht'],
  open:['Hoe noem je een land dat in een oorlog geen partij kiest?','neutraal'],
  plek:{naam:'De Ginkelse Heide bij Ede',waar:'Ginkelse Heide, Ede',let:'Hier stond in 1914–1918 een vluchtoord. Blijf op de paden.'},
  doe:[['ab','Wat zou jij meenemen als je snel moest vluchten?'],['abc','Bouw een barak van karton en zet er bedjes in.'],
       ['cd','Waarom ving Nederland zo veel vluchtelingen op?'],['de','Waarom woonden de meeste vluchtelingen bij gewone mensen?'],['e','Vergelijk de opvang van vluchtelingen in 1914 met de opvang van nu.']],
  klas:{voor:'Laat een kaart zien van België en Nederland in 1914.',na:'Schrijf een brief van een Belgisch kind op de Veluwe aan een vriend thuis.'}},
 {nr:37,titel:'Natuurbescherming en natuurbeleving',periode:'1900–1940',j:1908,g:'Het Kootwijkerzand wordt een natuurreservaat',tv:9,
  kern:'het begin van de natuurbescherming in Gelderland, met de eerste reservaten en het Nationaal Park Veluwezoom',
  hints:['Ik wil de natuur beschermen.','In 1908 werd een zandvlakte bij Kootwijk mijn eerste reservaat.','Natuurmonumenten en Geldersch Landschap horen bij mij.'],
  les:{jong:'Rond 1900 verdween er veel natuur. Er kwamen fabrieken en akkers. Sommige mensen vonden dat jammer. Ze kochten stukken natuur om die te beschermen. Zo ontstonden de eerste natuurgebieden op de Veluwe.',
       oud:'Rond 1900 werd natuur bedreigd door fabrieken en ontginningen. Geleerden, jagers, kunstenaars en edelen zochten samen naar manieren om natuur te bewaren. In 1908 werd het Kootwijkerzand, een grote zandvlakte, het eerste natuurreservaat dat de overheid in Gelderland aanwees. In 1911 kocht de vereniging Natuurmonumenten het landgoed Hagenau bij Dieren. Daaruit groeide later het Nationaal Park Veluwezoom. In 1929 richtte een baron de stichting Het Geldersch Landschap op.'},
  vragen:['Wat werd in 1908 het eerste natuurreservaat van de overheid in Gelderland?|Het Kootwijkerzand|Het Vondelpark|De Waddenzee|De Biesbosch',
          'Waarom wilde men rond 1900 de natuur beschermen?|Er verdween veel natuur door fabrieken en ontginningen|Er was te veel natuur|De koning wilde jagen|Er waren te veel toeristen',
          'Wat kocht Natuurmonumenten in 1911 bij Dieren?|Het landgoed Hagenau|Een fabriek|Een kasteel in Arnhem|Een kerk',
          'Welk nationaal park groeide uit het landgoed Hagenau?|Nationaal Park Veluwezoom|De Hoge Veluwe|De Biesbosch|Schiermonnikoog'],
  open:['Hoe heet een gebied waar de natuur beschermd wordt?','natuurreservaat','een natuurreservaat','natuurgebied','reservaat'],
  plek:{naam:'Het Kootwijkerzand',waar:'Bij Kootwijk, midden op de Veluwe',let:'Het is een grote zandvlakte: blijf bij elkaar en neem water mee.'},
  doe:[['ab','Loop over het zand. Lijkt het een woestijn? Waarom wel of niet?'],['abc','Zoek sporen van dieren in het zand en teken ze.'],
       ['cd','Waarom is een zandvlakte ook bijzondere natuur?'],['de','Waarom kochten verenigingen natuur om die te beschermen?'],['e','Wie moet natuur betalen en beschermen: de overheid, verenigingen of iedereen?']],
  klas:{voor:'Vraag: welk natuurgebied ken je in de buurt?',na:'Ontwerp met de klas een poster om een stukje natuur te beschermen.'}}
);
R.uitgewerkt.sort((a,b)=>a.nr-b.nr);
})();

// ===== Canon van de stad Utrecht, vensters 22 tot en met 25 en 45 tot en met 50 (vervolg op g6b-regio-utrecht-2.js) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
(function(){
const R = REGIO['utrecht/stad'];
R.uitgewerkt.push(
 {nr:22,titel:'Janskerkhof 16',periode:'1661',j:1661,g:'Het deftige huis Janskerkhof 16 komt in handen van de familie Martens',tv:6,
  kern:'het deftige stadshuis aan het Janskerkhof waar meer dan driehonderd jaar dezelfde bestuurdersfamilie woonde',
  hints:['Ik ben een deftig huis tegenover de Janskerk.','Meer dan driehonderd jaar woonde hier dezelfde familie.','Veel mannen uit die familie zaten in het stadsbestuur.'],
  les:{jong:'Aan het Janskerkhof staat een groot en deftig huis. Er woonde heel lang één rijke familie: de familie Martens. Opa, vader, zoon: steeds woonde er weer iemand van de familie. Veel van hen hielpen de stad besturen.',
       oud:'In 1663 trouwde Aletta Pater, van wie het huis was, met de jurist Jacob Martens. Zo kwam Janskerkhof 16 in handen van de familie Martens. Vanaf 1670 zaten er bijna altijd leden van deze familie in de vroedschap, het stadsbestuur. Dat duurde tot 1885. Het huis lag handig: de Statenkamer was aan de overkant en het stadhuis vlakbij. Een van de Martensen werd door koning Willem I in de adelstand verheven en liet het huis prachtig verbouwen. De laatste Martens overleed in 1972 en schonk het huis aan een vereniging die oude gebouwen beschermt.'},
  vragen:['Welke familie woonde meer dan driehonderd jaar in dit huis?|De familie Martens|De familie Bruna|De familie Rietveld|De familie Oranje',
          'Wat is de vroedschap?|Het stadsbestuur|Een school voor vroedvrouwen|Een kerk|Een markt',
          'Wat gebeurde er met het huis toen de laatste Martens in 1972 overleed?|Het ging naar een vereniging die oude gebouwen beschermt|Het werd afgebroken|Het werd een zwembad|Het werd een station',
          'Waarom lag het huis handig voor bestuurders?|Het stadhuis en de Statenkamer waren vlakbij|Er was een eigen haven|Het lag naast het station|Er stond een kanon voor de deur'],
  open:['Hoe noemde men het stadsbestuur van Utrecht vroeger?','vroedschap','de vroedschap'],
  plek:{naam:'Het huis Janskerkhof 16',waar:'Janskerkhof 16, tegenover de Janskerk',let:'Er zit een bedrijf in: bekijk het huis van buiten. Soms is het open op Open Monumentendag.'},
  doe:[['ab','Tel de ramen aan de voorkant. Was dit een huis van rijke of arme mensen?'],['abc','Teken de voordeur en zoek versieringen boven de deur.'],
       ['cd','Waarom zaten er zo vaak mensen uit dezelfde familie in het stadsbestuur?'],['de','Vergelijk het stadsbestuur van toen met de gemeenteraad van nu. Wie kiest de bestuurders?'],['e','Is het erg als machtige families eeuwenlang een stad besturen? Geef argumenten voor en tegen.']],
  klas:{voor:'Bespreek wie vroeger de stad bestuurde en wie nu.',na:'Maak een stamboom van een denkbeeldige bestuurdersfamilie over drie eeuwen.'}},
 {nr:23,titel:'Het rampjaar en de storm',periode:'1672–1674',j:1672,g:'Franse soldaten bezetten Utrecht; twee jaar later blaast een storm het schip van de Dom omver',tv:6,
  kern:'de Franse bezetting van Utrecht in het rampjaar 1672 en de zware storm van 1674 die het middenstuk van de Domkerk liet instorten',
  hints:['In 1672 kwamen Franse soldaten de stad in.','Twee jaar later raasde ik als storm over Utrecht.','Door mij staat de Domtoren los van de kerk.'],
  les:{jong:'In 1672 kwamen soldaten van de Franse koning naar Utrecht. De stad gaf zich over. Ruim een jaar later gingen ze weer weg. In 1674 kwam er een hevige storm. Het middelste stuk van de Domkerk stortte in. Daarom staat de Domtoren nu los van de kerk.',
       oud:'In 1672, het rampjaar, viel het leger van de Franse koning Lodewijk XIV de Republiek binnen. Op 23 juni gaf Utrecht zich zonder strijd over. De bezetters eisten veel geld en de Domkerk werd weer een katholieke kerk. In november 1673 vertrokken de Fransen, met gijzelaars. Op 1 augustus 1674 trok een zware storm over de stad. Het schip van de Dom, het middenstuk tussen toren en koor, stortte in. Ook andere kerken raakten zwaar beschadigd. Er was geen geld voor herstel. Het puin bleef meer dan honderdvijftig jaar liggen.'},
  vragen:['Welk leger bezette Utrecht in 1672?|Het Franse leger|Het Romeinse leger|Het Duitse leger|Het Engelse leger',
          'Wat stortte in tijdens de storm van 1674?|Het middenstuk van de Domkerk|De hele Domtoren|Het stadhuis|De Jaarbeurs',
          'Waarom staat de Domtoren nu los van de kerk?|Het stuk ertussen is ingestort en nooit herbouwd|De toren is verplaatst|Hij is zo gebouwd|De kerk is weggevaren',
          'Wat gebeurde er na de storm met het puin?|Het bleef heel lang liggen|Het werd meteen weggehaald|Men bouwde er een kasteel van|Het werd in de gracht gegooid'],
  open:['Hoe noemen we het jaar 1672, toen de Republiek door vier landen werd aangevallen?','rampjaar','het rampjaar'],
  plek:{naam:'De open plek op het Domplein',waar:'Domplein, tussen de Domtoren en de Domkerk',let:'Kijk naar de stenen in de grond: daar zie je waar de kerk vroeger stond.'},
  doe:[['ab','Ga tussen de toren en de kerk staan. Hier stond vroeger een kerk. Hoe groot was die?'],['abc','Zoek in de bestrating de lijnen van de oude pilaren. Hoeveel vind je er?'],
       ['cd','Waarom gaf Utrecht zich in 1672 over zonder te vechten?'],['de','Waarom werd de kerk na de storm niet herbouwd?'],['e','Het rampjaar wordt wel genoemd: "redeloos, radeloos en reddeloos". Leg uit wat dat betekent.']],
  klas:{voor:'Laat een tekening zien van de Dom voor 1674.',na:'Schrijf een krantenbericht over de storm van 1674.'}},
 {nr:24,titel:'Buitenhuizen',periode:'1640–1850',j:1660,g:'Rijke Utrechters bouwen zomerhuizen buiten de stad',tv:6,
  kern:'de buitenhuizen waar rijke Utrechters de zomer doorbrachten, langs de Vecht, de Kromme Rijn en de Maliebaan',
  hints:['In de zomer woonden rijke mensen in mij.','Ik lag buiten de stad, vaak aan het water.','Je ging met een schuit naar mij toe.'],
  les:{jong:'Rijke mensen uit de stad hadden vroeger een tweede huis buiten de stad. Daar gingen ze in de zomer wonen. Er was een grote tuin en water. Ze gingen er met een boot naartoe. Zo’n huis heet een buitenhuis.',
       oud:'In de zeventiende eeuw werd het buiten de stadsmuren veiliger. Rijke Utrechters bouwden toen zomerhuizen en buitenplaatsen. Elk half jaar verhuisden ze met een schuit tussen stad en platteland. Er lagen buitenhuizen langs de Vecht, de Kromme Rijn, de Maliebaan en de Singel. Het beroemdste was Zijdebalen aan de Vecht, met een tuin vol beelden. Zelfs de Russische tsaar Peter de Grote kwam er kijken. Veel buitenhuizen zijn gesloopt, maar sommige bestaan nog, zoals Oud- en Nieuw-Amelisweerd en Rhijnauwen. Hun namen leven ook voort in straatnamen.'},
  vragen:['Wat is een buitenhuis?|Een zomerhuis van rijke mensen buiten de stad|Een huis zonder dak|Een tent op de camping|Een huis voor soldaten',
          'Hoe reisden de bewoners tussen stad en buitenhuis?|Met een schuit|Met de trein|Met een vliegtuig|Met de tram',
          'Welke beroemde bezoeker kwam kijken bij Zijdebalen?|Tsaar Peter de Grote|Napoleon Bonaparte|Julius Caesar|Karel de Grote',
          'Waarom konden mensen in de zeventiende eeuw buiten de stad gaan wonen?|Het werd daar veiliger|Er was geen water meer|De stad was afgebrand|Het was verplicht'],
  open:['Welke rivier stroomt van Utrecht naar het noorden, langs veel buitenhuizen?','Vecht','de Vecht'],
  plek:{naam:'Landgoed Oud-Amelisweerd',waar:'Aan de Kromme Rijn, aan de oostkant van Utrecht',let:'Het park kun je altijd in. Kijk vooraf of het huis open is.'},
  doe:[['ab','Loop door het park. Wat zou een rijk kind hier vroeger in de zomer doen?'],['abc','Teken het huis en de tuin van bovenaf.'],
       ['cd','Zoek een straatnaam in Utrecht die naar een verdwenen buitenhuis verwijst.'],['de','Waarom wilden rijke mensen in de zomer niet in de stad blijven?'],['e','Veel buitenhuizen zijn gesloopt. Moet je oude landgoederen altijd bewaren? Geef argumenten.']],
  klas:{voor:'Laat een kaart zien van de Vecht met de buitenplaatsen.',na:'Ontwerp in groepjes een eigen buitenplaats met tuin.'}},
 {nr:25,titel:'Vrede van Utrecht',periode:'1712–1715',j:1713,g:'In Utrecht wordt de vrede gesloten die de Spaanse Successieoorlog beëindigt',tv:7,
  kern:'de vredesonderhandelingen in Utrecht die in 1713 een einde maakten aan een grote oorlog in Europa',
  hints:['Diplomaten uit heel Europa kwamen voor mij naar Utrecht.','In de nacht van 11 op 12 april 1713 werd ik getekend.','Ik maakte een einde aan de Spaanse Successieoorlog.'],
  les:{jong:'Lang geleden waren veel landen in Europa met elkaar in oorlog. Ze wilden stoppen. Daarom kwamen mannen uit al die landen naar Utrecht. Ze praatten meer dan een jaar in het stadhuis. Toen tekenden ze een verdrag: de Vrede van Utrecht.',
       oud:'Na de dood van de Spaanse koning vochten veel Europese landen om de troon van Spanje: de Spaanse Successieoorlog. In januari 1712 begonnen in het stadhuis van Utrecht vredesonderhandelingen. Meer dan vijftig diplomaten woonden maandenlang in de stad. In de nacht van 11 op 12 april 1713 tekenden de belangrijkste gezanten. De vrede bestond uit meerdere verdragen; een paar werden later op andere plaatsen getekend. Daarna bleef het machtsevenwicht in Europa lang bestaan. In Nederland raakte de vrede wat vergeten, maar in 2013 werd het driehonderdjarig bestaan groots gevierd.'},
  vragen:['Welke oorlog eindigde met de Vrede van Utrecht?|De Spaanse Successieoorlog|De Tachtigjarige Oorlog|De Tweede Wereldoorlog|De Honderdjarige Oorlog',
          'Waar onderhandelden de diplomaten?|In het stadhuis van Utrecht|In de Domtoren|In een tent op de Neude|Op een schip',
          'Waarover ging de oorlog?|Wie koning van Spanje mocht worden|Wie de Domtoren mocht hebben|Wie de beste kaas maakte|Wie de zee mocht leegvissen',
          'Wanneer werd groot gevierd dat de vrede driehonderd jaar oud was?|In 2013|In 1813|In 1913|In 2023'],
  open:['Hoe heet een geschreven afspraak tussen landen, zoals bij de Vrede van Utrecht?','verdrag','een verdrag','vredesverdrag'],
  plek:{naam:'Een vredeswandeling vanaf het stadhuis',waar:'Start bij het stadhuis aan de Stadhuisbrug en loop langs de Oudegracht',let:'Kies samen een korte route door de binnenstad.'},
  doe:[['ab','Speel samen onderhandelen: verdeel een zak snoep zodat iedereen tevreden is.'],['abc','Bedenk welke grote huizen langs de gracht de diplomaten konden huren.'],
       ['cd','Waarom koos men een neutrale stad als Utrecht om te onderhandelen?'],['de','Waarom duurt het soms zo lang voordat landen vrede sluiten?'],['e','Vergelijk de Vrede van Utrecht met een vredesoverleg van nu. Wat is hetzelfde, wat is anders?']],
  klas:{voor:'Laat een kaart van Europa in 1700 zien.',na:'Houd een klassenvredesconferentie over een verzonnen ruzie tussen twee landen.'}},
 {nr:45,titel:'De slag om Amelisweerd',periode:'1982',j:1982,g:'Actievoerders proberen het bos van Amelisweerd te redden van de A27',tv:10,
  kern:'het jarenlange verzet tegen de aanleg van de snelweg A27 door het bos van Amelisweerd',
  hints:['Ik ben een strijd om een bos.','Actievoerders bouwden boomhutten in mij.','In 1982 werd een deel van mijn bomen toch gekapt voor een snelweg.'],
  les:{jong:'Bij Utrecht ligt een mooi bos: Amelisweerd. Er moest een snelweg dwars door het bos komen. Veel mensen vonden dat erg. Ze bouwden hutten in de bomen om het bos te redden. In 1982 haalde de politie hen weg en werden er toch bomen gekapt.',
       oud:'Al in 1971 vroeg een gemeenteraadslid om een andere route voor de snelweg A27, zodat het bos van Amelisweerd gespaard zou blijven. Een werkgroep verzamelde 38.000 handtekeningen. Rijkswaterstaat hield vast aan het plan. Actievoerders bouwden een dorp van boomhutten. In september 1982 ruimde de ME het dorp en werd een deel van het bos gekapt. Die avond kwam het in de stad tot rellen. De weg ging in 1986 open, wel verdiept, zodat hij minder opvalt. De strijd ging over een vraag die nog steeds speelt: wat is belangrijker, ruimte voor auto’s of voor natuur?'},
  vragen:['Waarom protesteerden mensen in Amelisweerd?|Er werd een snelweg door het bos aangelegd|Het bos werd een pretpark|Er kwam een vliegveld|Het bos werd verkocht',
          'Wat bouwden de actievoerders in het bos?|Een dorp van boomhutten|Een kasteel|Een stuw|Een stadion',
          'Welke snelweg werd door Amelisweerd aangelegd?|De A27|De A2|De A1|De A4',
          'Hoeveel handtekeningen verzamelde de werkgroep?|38.000|380|3.800|380.000'],
  open:['Welke snelweg loopt door het bos van Amelisweerd? Schrijf het nummer, bijvoorbeeld A1.','A27','a27','de A27'],
  plek:{naam:'Het bos van Amelisweerd bij de A27',waar:'Amelisweerd, aan de Kromme Rijn, waar de A27 verdiept door het bos loopt',let:'Blijf van de snelweg af en blijf op de paden.'},
  doe:[['ab','Luister in het bos: hoor je de snelweg? Wat hoor je nog meer?'],['abc','Zoek de plek waar de weg onder het bos door loopt. Hoe breed is de strook zonder bomen?'],
       ['cd','Waarom wilde Rijkswaterstaat de weg juist hier?'],['de','Is het goed dat mensen een bos bezetten om het te beschermen? Geef je mening.'],['e','Natuur of bereikbaarheid: zoek een plan van nu waarbij dezelfde keuze speelt.']],
  klas:{voor:'Bespreek: wat doe je als je het oneens bent met een besluit?',na:'Houd een debat: komt er een weg door het bos, ja of nee?'}},
 {nr:46,titel:'De Uithof – Utrecht Science Park',periode:'1961',j:1961,g:'De universiteit begint met bouwen in De Uithof',tv:10,
  kern:'de nieuwe plek voor de universiteit buiten de binnenstad, die uitgroeide tot het Utrecht Science Park',
  hints:['Ik was eerst een polder met boerderijen.','Ik ben vernoemd naar een oude boerderij.','Nu studeren en werken hier tienduizenden mensen.'],
  les:{jong:'De universiteit van Utrecht had te weinig ruimte in de oude stad. Daarom bouwde ze een nieuwe plek in de weilanden. Die plek heette De Uithof, naar een oude boerderij. Nu staan er grote gebouwen en een ziekenhuis.',
       oud:'Halverwege de jaren vijftig was de universiteit verspreid over veel gebouwen in de binnenstad. Er was te weinig ruimte. In de Johannapolder kwam een nieuw terrein, genoemd naar een oude boerderij: De Uithof. Het plan scheidde wonen, werken en ontspannen. In 1963 was het eerste gebouw klaar. Later kwamen er een cultureel centrum en het academisch ziekenhuis. Bekende architecten bedachten nieuwe plannen. Sinds 2007 heet het terrein Utrecht Science Park.'},
  vragen:['Waarom verhuisde de universiteit naar De Uithof?|Er was te weinig ruimte in de binnenstad|De binnenstad stond onder water|De studenten wilden een strand|Het was er goedkoper om te eten',
          'Waarnaar is De Uithof vernoemd?|Een oude boerderij|Een koning|Een rivier|Een professor',
          'Hoe heet De Uithof sinds 2007?|Utrecht Science Park|Leidsche Rijn|Hoog Catharijne|Kanaleneiland',
          'Welk groot gebouw kwam er in de jaren tachtig bij?|Het academisch ziekenhuis|Een kerncentrale|Een kathedraal|Een stadion'],
  open:['Hoe heette het terrein van de universiteit voordat het Utrecht Science Park ging heten?','De Uithof','Uithof','de uithof'],
  plek:{naam:'Het Utrecht Science Park',waar:'De Uithof, aan de oostkant van Utrecht',let:'Je kunt hier ook de Botanische Tuinen bezoeken. Let op de vele bussen en fietsers.'},
  doe:[['ab','Kijk naar de gebouwen. Welk gebouw vind je het mooist?'],['abc','Zoek iets wat erop wijst dat hier vroeger weiland was.'],
       ['cd','Waarom bouwde men in de jaren zestig wonen, werken en ontspannen op aparte plekken?'],['de','Welke voordelen heeft het als universiteit en ziekenhuis dicht bij elkaar zitten?'],['e','Zoek uit wat voor onderzoek hier gebeurt en kies er één om aan de klas uit te leggen.']],
  klas:{voor:'Vraag wie wel eens bij een universiteit is geweest.',na:'Maak een tijdlijn van polder tot Science Park.'}},
 {nr:47,titel:'Kleurrijk Utrecht',periode:'1956',j:1956,g:'Utrechtse fabrieken halen arbeiders uit het buitenland',tv:10,
  kern:'de mensen die vanaf de jaren vijftig uit andere landen naar Utrecht kwamen om te werken en te wonen',
  hints:['Ik vertel over mensen die van ver naar Utrecht kwamen.','Fabrieken als Demka en Werkspoor zochten werknemers in het buitenland.','Door mij wonen er in Utrecht mensen met wortels in veel landen.'],
  les:{jong:'Na de oorlog hadden fabrieken in Utrecht veel werkers nodig. Ze haalden mensen uit andere landen. Later kwamen hun gezinnen ook. Zo wonen er nu in Utrecht mensen met familie uit heel veel landen.',
       oud:'Steden trekken altijd nieuwkomers aan. Na de oorlog kwamen er mensen uit Indonesië, de Molukken en Suriname. Vanaf de jaren vijftig haalden fabrieken als Demka en Werkspoor arbeiders uit het buitenland. Vanaf 1960 maakte Nederland afspraken met andere landen om werknemers te werven: eerst uit Spanje, Italië en Griekenland, later uit Turkije en Marokko. Na 1970 lieten veel van hen hun gezin overkomen. Ze gingen vaak wonen in wijken als Kanaleneiland, Overvecht en Zuilen. Er kwamen moskeeën en winkels uit allerlei landen.'},
  vragen:['Waarom haalden fabrieken arbeiders uit het buitenland?|Ze hadden veel meer werkers nodig|Ze wilden een andere taal leren|Het was verplicht van de koning|De fabrieken gingen dicht',
          'Uit welke landen werden na 1960 werknemers geworven?|Onder andere Turkije en Marokko|Alleen Amerika|Alleen Australië|Alleen Japan',
          'Wat gebeurde er vaak na 1970?|De gezinnen kwamen ook naar Nederland|Alle arbeiders gingen terug|De fabrieken verhuisden naar zee|Niemand mocht meer verhuizen',
          'Welke Utrechtse fabriek haalde arbeiders uit het buitenland?|Demka|Philips|Heineken|Douwe Egberts'],
  open:['Hoe noemde men de arbeiders die uit het buitenland werden gehaald om hier te werken? (gast…)','gastarbeiders','gastarbeider'],
  plek:{naam:'De wijk Kanaleneiland',waar:'Kanaleneiland, in het zuidwesten van Utrecht',let:'Een woonwijk: blijf op de stoep en groet vriendelijk.'},
  doe:[['ab','Zoek winkels met eten uit andere landen. Uit welke landen komt het?'],['abc','Vraag thuis: komt jouw familie altijd al uit deze plaats? Vertel het als je wilt.'],
       ['cd','Waarom bleven veel arbeiders hier wonen, terwijl het eerst tijdelijk was?'],['de','Wat neem je mee als je naar een ander land verhuist?'],['e','Hoe heeft migratie Utrecht veranderd? Noem eten, taal, geloof en sport.']],
  klas:{voor:'Laat een wereldkaart zien en zet een speld bij de landen uit de les.',na:'Maak een klassenkookboek met gerechten uit verschillende landen.'}},
 {nr:48,titel:'Hoog-Catharijne',periode:'1973',j:1973,g:'Het overdekte winkelcentrum Hoog Catharijne gaat open',tv:10,
  kern:'het grote overdekte winkelcentrum naast het station, waarvoor een oude wijk en een deel van de singel verdwenen',
  hints:['Ik ben een groot overdekt winkelcentrum.','Prinses Beatrix opende mij in 1973.','Voor mij werd een stuk van de singel gedempt.'],
  les:{jong:'Naast het station van Utrecht ligt een heel groot winkelcentrum met een dak erover. Het heet Hoog Catharijne. Het opende in 1973. Er moest wel een oude buurt voor weg. Ook werd een stuk gracht dichtgegooid.',
       oud:'In 1962 kwam een bouwbedrijf met een plan voor een supermodern winkelcentrum bij het station. Voetgangers, bus en auto kregen elk een eigen verdieping. In 1973 opende prinses Beatrix Hoog Catharijne, toen het modernste overdekte winkelcentrum van Europa. Er verdwenen wel een oude wijk en een deel van de singel. Een minister kwam op voor de rest van de singels, en in 1975 werd de binnenstad een beschermd stadsgezicht. Later kreeg het winkelcentrum problemen met donkere, onveilige tunnels. Inmiddels is het vernieuwd en stroomt er weer water in de Catharijnesingel.'},
  vragen:['Wie opende Hoog Catharijne in 1973?|Prinses Beatrix|Koning Willem I|Dick Bruna|Napoleon',
          'Wat verdween er voor de bouw van Hoog Catharijne?|Een oude wijk en een deel van de singel|De Domtoren|De Oudegracht|De Jaarbeurs',
          'Wat was nieuw aan het plan?|Voetgangers, bus en auto kregen elk een eigen verdieping|Er waren geen winkels|Het was helemaal buiten|Je moest er met een boot komen',
          'Wat gebeurde er in 1975 met de binnenstad?|Die werd een beschermd stadsgezicht|Die werd afgebroken|Die werd een snelweg|Die werd overdekt'],
  open:['Welke gracht werd voor Hoog Catharijne voor een deel gedempt en later weer opengegraven? (Catharijne…)','Catharijnesingel','catharijnesingel','de Catharijnesingel'],
  plek:{naam:'Hoog Catharijne en de Catharijnesingel',waar:'Tussen Utrecht Centraal en de binnenstad',let:'Het is er erg druk: blijf bij elkaar.'},
  doe:[['ab','Loop door het winkelcentrum. Kun je zien dat het buiten regent of niet?'],['abc','Zoek de plek waar je over het water van de singel kijkt.'],
       ['cd','Waarom vonden mensen in 1973 een overdekt winkelcentrum zo modern?'],['de','Waarom heeft men de singel weer opengegraven?'],['e','Wat is belangrijker in een stad: nieuw bouwen of oud bewaren? Gebruik Hoog Catharijne als voorbeeld.']],
  klas:{voor:'Laat een foto zien van de singel voor 1970 en nu.',na:'Ontwerp in groepjes een stationsplein waar je graag zou komen.'}},
 {nr:49,titel:'Dick Bruna, de schepper van nijntje',periode:'1927–2017',j:1955,g:'De eerste boekjes over nijntje verschijnen',tv:10,
  kern:'de Utrechtse tekenaar en ontwerper die nijntje bedacht en daarmee over de hele wereld bekend werd',
  hints:['Ik ben geboren in Utrecht in 1927.','Ik ontwierp boekomslagen voor de uitgeverij van mijn vader.','Ik bedacht een klein wit konijn.'],
  les:{jong:'Dick Bruna woonde en werkte in Utrecht. Hij vertelde zijn kinderen een verhaaltje over een klein konijn. Zo ontstond nijntje. In 1955 kwamen de eerste boekjes. Nu kennen kinderen over de hele wereld nijntje.',
       oud:'Dick Bruna werd in 1927 in Utrecht geboren. Zijn vader had een uitgeverij. Na de oorlog werkte Dick in Londen en Parijs en besloot hij ontwerper te worden. Vanaf 1951 tekende hij omslagen voor de uitgeverij van zijn vader, met heldere kleuren en simpele vormen. Een verhaaltje voor zijn eigen kinderen over een konijn werd in 1955 een boekje. Dat was het begin van nijntje. Nijntje werd wereldberoemd en maakte Utrecht internationaal bekend. Bruna stopte in 2011 met werken en overleed in 2017 in Utrecht.'},
  vragen:['Welk figuurtje bedacht Dick Bruna?|Nijntje|Dikkie Dik|Kikker|Pluk van de Petteflet',
          'In welk jaar verschenen de eerste boekjes over nijntje?|1955|1927|1973|2017',
          'Wat voor bedrijf had de vader van Dick Bruna?|Een uitgeverij|Een bakkerij|Een fietsenfabriek|Een boerderij',
          'Waar kwam het eerste verhaal over nijntje vandaan?|Hij vertelde het aan zijn eigen kinderen|Hij vond het in een oud boek|Een leerling schreef het|Het kwam uit een film'],
  open:['Wie bedacht nijntje? Schrijf de voor- en achternaam.','Dick Bruna','dick bruna','Bruna'],
  plek:{naam:'Het Nijntje Museum',waar:'Agnietenstraat 2, tegenover het Centraal Museum',let:'Vooral leuk voor jonge kinderen. Koop kaartjes vooraf.'},
  doe:[['ab','Teken nijntje met zo weinig mogelijk lijnen.'],['abc','Welke kleuren gebruikte Dick Bruna steeds? Noem ze.'],
       ['cd','Waarom zijn eenvoudige tekeningen voor kleine kinderen zo goed te begrijpen?'],['de','Hoe kan één figuurtje een hele stad bekend maken?'],['e','Ontwerp een boekomslag in de stijl van Dick Bruna: weinig vormen, felle kleuren.']],
  klas:{voor:'Lees een nijntje-boekje voor, ook in de hogere groepen.',na:'Maak een prentenboek voor een kleuterklas in de stijl van Bruna.'}},
 {nr:50,titel:'Leidsche Rijn',periode:'1998',j:1998,g:'De eerste woning in de nieuwe wijk Leidsche Rijn wordt opgeleverd',tv:10,
  kern:'de enorme nieuwe wijk aan de westkant van Utrecht, zo groot als een hele stad',
  hints:['Ik ben een nieuwe wijk, zo groot als een stad.','Mijn eerste huis was in 1998 klaar.','Er loopt een snelweg onder een dak door mij heen.'],
  les:{jong:'Aan de westkant van Utrecht waren vroeger weilanden. Nu staat daar een heel grote nieuwe wijk: Leidsche Rijn. Het eerste huis was klaar in 1998. In het midden ligt een groot park.',
       oud:'In de jaren negentig werd besloten dat er bij Vleuten en De Meern een enorme nieuwe wijk moest komen: Leidsche Rijn. Het plan was ongeveer 30.000 woningen voor 100.000 mensen, zo groot als Leeuwarden. Op 14 oktober 1998 werd in Langerak de eerste woning opgeleverd. In 2001 werd Vleuten-De Meern bij Utrecht gevoegd. Midden in de wijk ligt het Máximapark. Om de wijk goed bereikbaar te maken, werd een stuk van de A2 overdekt en kwamen er nieuwe bruggen en stations. In 2014 woonden er al ruim 75.000 mensen.'},
  vragen:['Hoe groot moest Leidsche Rijn worden?|Zo groot als de stad Leeuwarden|Zo groot als één straat|Zo groot als een dorp|Zo groot als Amsterdam',
          'Welk park ligt midden in Leidsche Rijn?|Het Máximapark|Het Vondelpark|Het Zocherpark|Het Wilhelminapark',
          'Wat deed men met een stuk van de A2?|Er kwam een dak over|Het werd een fietspad|Het werd een kanaal|Het werd weggehaald',
          'Welke gemeente hoort sinds 2001 bij Utrecht?|Vleuten-De Meern|Zuilen|Amersfoort|Nieuwegein'],
  open:['In welk jaar werd de eerste woning in Leidsche Rijn opgeleverd?','1998'],
  plek:{naam:'Het Máximapark',waar:'Midden in Leidsche Rijn, tussen Vleuten-De Meern en de rest van Utrecht',let:'Het park is groot: spreek een vaste plek af.'},
  doe:[['ab','Zoek in het park de lange muur. Hoe ver kun je erlangs lopen?'],['abc','Teken een kaart van het park met speelplekken en water.'],
       ['cd','Waarom bouwt men een wijk rond een groot park?'],['de','Wat heeft een nieuwe wijk allemaal nodig, behalve huizen?'],['e','Vergelijk Leidsche Rijn met een middeleeuwse wijk uit deze canon. Wat is het grootste verschil?']],
  klas:{voor:'Laat een luchtfoto zien van Leidsche Rijn in 1995 en nu.',na:'Maak een plattegrond van een droomwijk voor 100.000 mensen.'}}
);
R.uitgewerkt.sort((a,b)=>a.nr-b.nr);
})();

// ===== De Gelderse canon, vensters 32 en 38 tot en met 50 (vervolg op g6c-regio-gelderland-3.js) =====
// Eigen teksten op basis van de feiten in de vensters (gelezen 3-12-2026). Niets overgenomen: elk venster linkt naar de bron.
(function(){
const R = REGIO['gelderland/gelderland'];
R.uitgewerkt.push(
 {nr:32,titel:'Klein Zwitserland',periode:'1830–1930',j:1899,g:'Arnhem koopt park Sonsbeek',tv:8,
  kern:'de heuvelachtige parken rond Arnhem waar mensen al vroeg gingen wandelen, alsof ze in Zwitserland waren',
  hints:['Ik ben een heuvelachtig park bij Arnhem.','Mensen noemden mij Klein Zwitserland.','Ik heb een grote waterval.'],
  les:{jong:'Rond Arnhem is het heuvelachtig, met beken en bossen. Vroeger gingen mensen daar graag wandelen. Ze vonden het net Zwitserland, met bergen en watervallen. Het park Sonsbeek heeft zelfs een grote waterval.',
       oud:'Eind negentiende eeuw verdwenen veel landgoederen rond Arnhem voor nieuwe wijken. Park Sonsbeek bleef bewaard. In 1899 kocht de gemeente het voor 850.000 gulden. Het werd een toeristische trekpleister, met gidsen die rondleidingen gaven. Bij de Grote Waterval voelden bezoekers zich in de Alpen. Ook het landgoed De Oorsprong, met beken en watervalletjes, was geliefd: al in 1832 kon je er iets drinken. Zo begon het toerisme in Gelderland, vaak op oude landgoederen.'},
  vragen:['Waarom werd de omgeving van Arnhem Klein Zwitserland genoemd?|Het was heuvelachtig met beken en watervallen|Er lag sneeuw|Er woonden Zwitsers|Er werd kaas gemaakt',
          'Wie kocht park Sonsbeek in 1899?|De gemeente Arnhem|De koning|Een fabriek|De kerk',
          'Wat is er bijzonder in park Sonsbeek?|Een grote waterval|Een vulkaan|Een strand|Een skibaan',
          'Wat gebeurde er met veel landgoederen rond Arnhem?|Ze maakten plaats voor nieuwe wijken|Ze werden bergen|Ze werden zee|Ze werden kastelen'],
  open:['Welk park in Arnhem werd in 1899 door de gemeente gekocht?','Sonsbeek','park Sonsbeek','Park Sonsbeek'],
  plek:{naam:'Park Sonsbeek',waar:'Aan de noordkant van het centrum van Arnhem',let:'Het park is gratis. Zoek de Grote Waterval.'},
  doe:[['ab','Zoek de waterval. Hoe hoog is hij?'],['abc','Volg een beek in het park. Waar komt het water vandaan?'],
       ['cd','Waarom vonden mensen in de stad wandelen in de natuur zo fijn?'],['de','Waarom kocht de gemeente het park, in plaats van er huizen te bouwen?'],['e','Hoe is toerisme in Gelderland veranderd sinds 1900?']],
  klas:{voor:'Laat een foto van de Alpen en van Sonsbeek zien.',na:'Maak een reisfolder voor Klein Zwitserland uit 1900.'}},
 {nr:38,titel:'Afsluiting Zuiderzee',periode:'vanaf 1932',j:1932,g:'De Afsluitdijk is klaar; de Zuiderzee wordt het IJsselmeer',tv:9,
  kern:'de gevolgen van de Afsluitdijk voor de vissers van Harderwijk en Elburg',
  hints:['Door mij werd zout water zoet.','Ik werd in 1932 dichtgemaakt.','De vissers van Harderwijk en Elburg verloren veel werk door mij.'],
  les:{jong:'Vroeger lag Harderwijk aan de Zuiderzee. Er waren veel vissers. In 1932 kwam er een grote dijk: de Afsluitdijk. Het zoute water werd zoet. Veel vissen verdwenen. De vissers moesten ander werk zoeken.',
       oud:'Op 28 mei 1932 werd de Afsluitdijk gesloten. De Zuiderzee werd het IJsselmeer, met zoet water. Veel zeevis verdween. Midden in de crisis van de jaren dertig verloren zo’n tweehonderd vissers uit Harderwijk en Elburg hun inkomen. Een visverkoper uit Harderwijk voerde actie tegen de afsluiting. Er was een wet die vissers hielp met ander werk. Toch bleven veel vissers vissen, vooral op paling, die het goed deed. Twaalf vissers uit Harderwijk begonnen samen een eendenfokkerij.'},
  vragen:['Wat gebeurde er in 1932?|De Afsluitdijk werd gesloten|De Zuiderzee werd gegraven|Harderwijk werd gebouwd|De eerste trein reed',
          'Wat veranderde er aan het water?|Het werd zoet|Het werd warm|Het werd rood|Het verdween',
          'Welke vis deed het goed in het IJsselmeer?|Paling|Haring|Kabeljauw|Tonijn',
          'Wat begonnen twaalf vissers uit Harderwijk?|Een eendenfokkerij|Een bioscoop|Een voetbalclub|Een fabriek voor auto’s'],
  open:['Hoe heette het IJsselmeer voordat de Afsluitdijk werd gebouwd?','Zuiderzee','de Zuiderzee'],
  plek:{naam:'Het Stadsmuseum Harderwijk',waar:'In de binnenstad van Harderwijk',let:'Kijk vooraf naar de openingstijden. Loop daarna naar de oude haven.'},
  doe:[['ab','Kijk naar het water bij Harderwijk. Is het nu een zee of een meer?'],['abc','Teken een vissersboot uit de tijd van de Zuiderzee.'],
       ['cd','Waarom was de Afsluitdijk goed voor het land, maar slecht voor de vissers?'],['de','Hoe hielp de overheid de vissers?'],['e','Een groot plan heeft winnaars en verliezers. Noem er een paar bij de Afsluitdijk.']],
  klas:{voor:'Laat een kaart van de Zuiderzee voor en na 1932 zien.',na:'Houd een debat: Afsluitdijk, ja of nee?'}},
 {nr:39,titel:'Gelderse universiteiten',periode:'vanaf 1918',j:1918,g:'In Wageningen opent de Landbouwhogeschool',tv:9,
  kern:'de twee Gelderse universiteiten: de landbouwuniversiteit in Wageningen en de katholieke universiteit in Nijmegen',
  hints:['Wij zijn twee universiteiten in Gelderland.','De een begon in 1918 met landbouw.','De ander werd in 1923 in Nijmegen geopend.'],
  les:{jong:'In Gelderland zijn twee grote universiteiten. In Wageningen leer je alles over landbouw, voedsel en natuur. In Nijmegen kun je veel verschillende dingen studeren. Ze begonnen allebei klein.',
       oud:'In Wageningen stond sinds 1876 een landbouwschool. Rond 1911 was er behoefte aan landbouwkundigen met een wetenschappelijke opleiding, ook voor de koloniën. Wageningen won het van Utrecht, en op 9 maart 1918 opende de Landbouwhogeschool. Katholieken wilden een eigen universiteit. Nijmegen won het van Maastricht, Tilburg en Den Bosch, en in 1923 ging de Katholieke Universiteit open. Beide begonnen klein. Nu heten ze Wageningen University en Radboud Universiteit.'},
  vragen:['Waarover leer je vooral in Wageningen?|Landbouw, voedsel en natuur|Schepen bouwen|Toneelspelen|Mijnbouw',
          'Wanneer opende de Landbouwhogeschool in Wageningen?|In 1918|In 1648|In 1818|In 1978',
          'Welke universiteit opende in 1923 in Nijmegen?|De Katholieke Universiteit|De Landbouwhogeschool|De Harderwijkse academie|De Universiteit van Utrecht',
          'Hoe heet de universiteit in Nijmegen nu?|Radboud Universiteit|Erasmus Universiteit|Universiteit Leiden|Vrije Universiteit'],
  open:['In welke Gelderse stad staat de landbouwuniversiteit?','Wageningen','wageningen'],
  plek:{naam:'De campus in Wageningen',waar:'Wageningen Campus, aan de rand van Wageningen',let:'Kijk of er een open dag of tentoonstelling is.'},
  doe:[['ab','Zoek op de campus planten of proefveldjes. Wat wordt er onderzocht?'],['abc','Bedenk een onderzoeksvraag over eten of planten.'],
       ['cd','Waarom was een landbouwuniversiteit belangrijk voor Nederland?'],['de','Waarom wilden katholieken een eigen universiteit?'],['e','Wat is het verschil tussen een universiteit en een hogeschool?']],
  klas:{voor:'Vraag wie wil gaan studeren, en wat.',na:'Doe met de klas een klein onderzoek naar zaadjes die ontkiemen.'}},
 {nr:40,titel:'Noord en Zuid verbonden',periode:'1930–1980',j:1936,g:'De Waalbrug in Nijmegen gaat open',tv:9,
  kern:'de bruggen over de grote rivieren, die noord en zuid voor het autoverkeer met elkaar verbonden',
  hints:['Ik ben een grote stalen brug.','Ik verbind noord en zuid.','Vroeger moest je met een pont over de rivier.'],
  les:{jong:'In Gelderland stromen grote rivieren van oost naar west. Vroeger moest je met een boot of pont naar de overkant. Toen er steeds meer auto’s kwamen, bouwde men grote bruggen. Zo werden noord en zuid verbonden.',
       oud:'Begin twintigste eeuw reden er in de Bommelerwaard maar vier auto’s. De meeste mensen gingen te voet, op de fiets, met paard en wagen of per boot. Na de Eerste Wereldoorlog kwamen er steeds meer auto’s. Het verkeer wilde van noord naar zuid, maar de rivieren liepen van oost naar west. In het Rijkswegenplan van 1927 stonden twaalf bruggen. Tussen 1933 en 1952 kwamen er vier grote stalen bruggen over de Waal, de Rijn en de Maas. De belangrijkste weg werd de huidige A2.'},
  vragen:['Hoeveel auto’s reden er begin twintigste eeuw in de Bommelerwaard?|Vier|Vierhonderd|Vierduizend|Geen enkele',
          'Waarom waren bruggen nodig?|Het verkeer ging noord-zuid en de rivieren liepen oost-west|Voor de treinen naar zee|Om te vissen|Voor de koning',
          'Hoe kwam je vroeger vaak over de rivier?|Met een pont|Met een vliegtuig|Door een tunnel|Zwemmend',
          'Welke snelweg is de belangrijkste noord-zuidweg geworden?|De A2|De A1|De A4|De A7'],
  open:['Hoe heet een platte boot die auto’s en mensen naar de overkant van een rivier brengt?','pont','een pont','veerpont','veer'],
  plek:{naam:'De Waalbrug in Nijmegen',waar:'Over de Waal bij het centrum van Nijmegen',let:'Loop of fiets alleen op het fietspad of de stoep.'},
  doe:[['ab','Loop een stukje over de brug. Hoe breed is de rivier?'],['abc','Bouw een brug van papier die een stuk speelgoed kan dragen.'],
       ['cd','Waarom waren grote bruggen zo belangrijk voor de economie?'],['de','Wat veranderde er voor dorpen die vroeger alleen met een pont bereikbaar waren?'],['e','In 1944 waren deze bruggen heel belangrijk in de oorlog. Zoek uit waarom.']],
  klas:{voor:'Laat een kaart zien met de rivieren en de bruggen in Gelderland.',na:'Houd een bruggenbouwwedstrijd met de klas.'}},
 {nr:41,titel:'Ruilverkaveling',periode:'1941–1971',j:1955,g:'Het platteland wordt opnieuw ingedeeld',tv:10,
  kern:'het ruilen en opnieuw indelen van landbouwgrond, zodat boeren grotere en handigere stukken land kregen',
  hints:['Ik verdeelde het land opnieuw.','Boeren kregen grotere stukken land, dichter bij huis.','Soms werd een hele boerderij verplaatst.'],
  les:{jong:'Vroeger hadden boeren hun land in veel kleine stukjes, soms ver uit elkaar. Dat was onhandig. Daarom ruilden ze grond met elkaar. Zo kreeg elke boer grote stukken land bij zijn boerderij. Er kwamen ook nieuwe wegen en sloten.',
       oud:'Al begin twintigste eeuw zag men dat boeren beter konden werken als hun land anders werd verdeeld. Bij de ruilverkaveling werden kleine, verspreide stukjes grond geruild tot grote kavels. Boerderijen werden verplaatst, oude huisjes werden afgebroken, en er kwamen waterleiding en elektriciteit. Na de oorlog wilde de overheid moderne landbouw met machines en grotere bedrijven. Tussen 1941 en 1971 waren er in Gelderland vijftien ruilverkavelingen. Het aantal stukken land halveerde.'},
  vragen:['Wat is ruilverkaveling?|Het ruilen en opnieuw indelen van landbouwgrond|Het verkopen van koeien|Het bouwen van steden|Het graven van kanalen',
          'Waarom was de oude indeling onhandig?|Boeren hadden veel kleine stukjes, ver uit elkaar|Er was te veel grond|Er waren geen boeren|Het land lag onder water',
          'Wat kwam er bij de ruilverkaveling bij?|Waterleiding en elektriciteit|Kastelen|Vliegvelden|Pretparken',
          'Wat gebeurde er met het aantal stukken land?|Het halveerde|Het verdubbelde|Het bleef gelijk|Het werd tien keer zo groot'],
  open:['Hoe noemen we een afgemeten stuk grond van een boer?','kavel','een kavel','perceel'],
  plek:{naam:'Het land van Maas en Waal',waar:'Het gebied tussen de Maas en de Waal, ten westen van Nijmegen',let:'Kijk vanaf de dijk naar de vorm van de akkers.'},
  doe:[['ab','Kijk naar de akkers. Zijn ze klein of groot? Recht of krom?'],['abc','Verdeel een vel papier in kleine stukjes en ruil ze tot grote stukken.'],
       ['cd','Waarom wilde de overheid na de oorlog grotere boerderijen?'],['de','Wat verdween er uit het landschap door de ruilverkaveling?'],['e','Was de ruilverkaveling goed voor de natuur? Geef argumenten.']],
  klas:{voor:'Laat een kaart van een dorp voor en na ruilverkaveling zien.',na:'Speel het ruilspel: wie heeft na het ruilen de beste kavel?'}},
 {nr:42,titel:'Onderduiken in de Achterhoek',periode:'1940–1945',j:1943,g:'Veel onderduikers vinden een plek in de Achterhoek',tv:9,
  kern:'de vele onderduikers die in de Tweede Wereldoorlog in de Achterhoek werden verborgen',
  hints:['Ik vertel over mensen die zich verborgen in de oorlog.','In de Achterhoek kregen er veel een schuilplaats.','In Winterswijk begon een grote hulporganisatie.'],
  les:{jong:'In de Tweede Wereldoorlog moesten jonge mannen in Duitsland gaan werken. Veel wilden dat niet. Ze verstopten zich. Dat heet onderduiken. In de Achterhoek hielpen veel boeren de onderduikers. Ook Joodse mensen moesten zich verbergen.',
       oud:'In 1942 bepaalden de Duitsers dat mannen van 18 tot 35 jaar in Duitsland moesten gaan werken. Veel van hen doken onder. In de Achterhoek werden meer onderduikers opgevangen dan in de meeste andere streken. Dat kwam door de saamhorigheid, de kerken en het landschap met verspreide boerderijen. In Winterswijk ontstond de Landelijke Organisatie voor Hulp aan Onderduikers. Honderdduizenden mensen hielpen met eten, papieren en een schuilplaats. Voor Joodse mensen ging het om leven en dood: in 1943 werden de patiënten van de Joodse psychiatrische inrichting in Apeldoorn weggevoerd naar Auschwitz.'},
  vragen:['Wat is onderduiken?|Je verbergen voor de bezetter|Leren zwemmen|Een soort sport|Op reis gaan',
          'Waarom doken veel jonge mannen onder?|Ze wilden niet in Duitsland werken|Ze waren op vakantie|Ze waren ziek|Ze wilden soldaat worden',
          'Waar ontstond de landelijke hulporganisatie voor onderduikers?|In Winterswijk|In Amsterdam|In Berlijn|In Londen',
          'Waarom was de Achterhoek geschikt om onder te duiken?|Saamhorigheid en verspreide boerderijen|Er waren hoge bergen|Er waren grote steden|Er woonde niemand'],
  open:['Hoe noemen we iemand die zich in de oorlog verborg voor de bezetter?','onderduiker','een onderduiker','onderduikers'],
  plek:{naam:'Het Verscholen Dorp',waar:'In de bossen bij Vierhouten, op de Veluwe',let:'Een stille plek om te herdenken. Blijf op de paden.'},
  doe:[['ab','Kijk naar de hutten. Hoe zou het zijn om hier te slapen?'],['abc','Bedenk wat een onderduiker elke dag nodig had.'],
       ['cd','Waarom was helpen van onderduikers gevaarlijk?'],['de','Waarom hielpen zo veel mensen in de Achterhoek?'],['e','Wat zou jij gedaan hebben? Waarom is die vraag zo moeilijk?']],
  klas:{voor:'Lees een stukje voor uit een dagboek van een onderduiker.',na:'Maak een herdenkingsbord met de namen van helpers uit je eigen streek.'}},
 {nr:43,titel:'Market Garden',periode:'1944–1945',j:1944,g:'De Slag om Arnhem',tv:9,
  kern:'de grote luchtlandingsoperatie van september 1944, die Nijmegen bevrijdde maar bij Arnhem mislukte',
  hints:['Ik was een grote militaire operatie.','Duizenden parachutisten landden in september 1944.','Bij Arnhem kwam ik een brug te ver.'],
  les:{jong:'In september 1944 sprongen duizenden soldaten met parachutes uit vliegtuigen. Ze wilden de bruggen over de rivieren veroveren. In Nijmegen lukte dat. Bij Arnhem niet. Arnhem werd daarna helemaal leeg gemaakt. Pas in april 1945 kwam de bevrijding.',
       oud:'Op 17 september 1944 begon Operatie Market Garden: geallieerde parachutisten landden bij de grote rivieren, en tegelijk trokken tanks vanuit België naar het noorden. Het plan was om de bruggen te veroveren en zo Duitsland binnen te trekken. Nijmegen werd veroverd, maar bij Arnhem mislukte het. Er vielen veel doden, ook honderden burgers. Op 23 september moesten de inwoners van Arnhem en omgeving hun huizen verlaten. In december zetten de Duitsers de Betuwe onder water. Pas eind maart 1945 trokken de geallieerden de Rijn over en werden Arnhem en de Veluwe bevrijd.'},
  vragen:['Wanneer begon Operatie Market Garden?|17 september 1944|5 mei 1945|10 mei 1940|1 januari 1944',
          'Wat wilden de geallieerden veroveren?|De bruggen over de rivieren|Kastelen|Fabrieken|Kerken',
          'Waar mislukte de operatie?|Bij Arnhem|Bij Nijmegen|Bij Eindhoven|Bij Maastricht',
          'Wat moesten de inwoners van Arnhem na de slag doen?|Hun huizen verlaten|Feestvieren|Een brug bouwen|Vechten'],
  open:['In welke stad mislukte Market Garden bij de brug over de Rijn?','Arnhem','arnhem'],
  plek:{naam:'De John Frostbrug',waar:'De Rijnbrug in het centrum van Arnhem',let:'Loop over de stoep. Kijk ook naar het informatiepunt bij de brug.'},
  doe:[['ab','Kijk naar de brug. Waarom wilden de soldaten hem zo graag hebben?'],['abc','Teken een parachute en schrijf erbij wat een soldaat meenam.'],
       ['cd','Waarom was het veroveren van bruggen zo belangrijk?'],['de','Waarom moesten de Arnhemmers hun stad verlaten?'],['e','De brug heet nu naar een Britse officier. Waarom vernoemt een stad een brug naar een buitenlandse soldaat?']],
  klas:{voor:'Laat op een kaart de route van Market Garden zien.',na:'Schrijf een brief aan een soldaat van toen.'}},
 {nr:44,titel:'Molukkers',periode:'vanaf 1951',j:1951,g:'Molukse militairen en hun gezinnen komen naar Nederland',tv:10,
  kern:'de Molukse militairen en hun gezinnen die in 1951 tijdelijk naar Nederland kwamen en bleven',
  hints:['Wij kwamen in 1951 uit Indonesië naar Nederland.','Wij dachten dat het maar voor even was.','In Gelderland woonden wij eerst in barakkenkampen.'],
  les:{jong:'In 1951 kwamen Molukse soldaten met hun gezinnen naar Nederland. Ze hadden voor het Nederlandse leger gewerkt. Ze dachten dat ze snel terug zouden gaan. Maar dat gebeurde niet. Ze woonden eerst in houten barakken. Later kregen ze stenen huizen in eigen wijken.',
       oud:'In 1951 kwamen ongeveer twaalfduizend Molukkers naar Nederland: militairen van het Nederlands-Indische leger met hun gezinnen. Ze dachten dat het tijdelijk was. Meer dan twintig procent van hen kreeg onderdak in Gelderland, in achttien woonoorden. Er was veel werkloosheid en teleurstelling, omdat de beloofde terugkeer er niet kwam. Vooral de tweede generatie werd boos. In Vaassen lag een van de grootste woonoorden. Toen de barakken plaats moesten maken voor stenen huizen, verzetten bewoners zich, en de politie sloopte de barakken met veel agenten.'},
  vragen:['Wanneer kwamen de eerste Molukkers naar Nederland?|In 1951|In 1851|In 1991|In 1931',
          'Waar woonden de Molukkers eerst?|In tijdelijke woonoorden met barakken|In kastelen|Op schepen|In hotels',
          'Waarom waren veel Molukkers teleurgesteld?|De beloofde terugkeer kwam er niet|Het eten was lekker|Ze kregen te veel werk|Het was te warm',
          'Voor welk leger hadden de Molukse militairen gewerkt?|Het Nederlands-Indische leger|Het Duitse leger|Het Romeinse leger|Het Franse leger'],
  open:['Uit welke eilandengroep komen de Molukkers? (De …)','Molukken','de Molukken'],
  plek:{naam:'Een Molukse wijk in Gelderland',waar:'Er zijn Molukse wijken in onder andere Culemborg, Tiel en Vaassen',let:'Een woonwijk: wees beleefd en blijf op straat.'},
  doe:[['ab','Zoek de Molukken op een wereldkaart. Hoe ver is dat?'],['abc','Vraag iemand naar een gerecht of feest uit een ander land.'],
       ['cd','Waarom dachten de Molukkers dat ze maar even zouden blijven?'],['de','Waarom werd vooral de tweede generatie boos?'],['e','Hoe zou je je voelen als een belofte aan je ouders niet werd nagekomen?']],
  klas:{voor:'Laat Indonesië en de Molukken op de kaart zien.',na:'Maak een tijdlijn van de Molukse geschiedenis in Nederland.'}},
 {nr:45,titel:'De IJssellinie',periode:'1951–1963',j:1953,g:'Nederland bouwt in het geheim een verdediging langs de IJssel',tv:10,
  kern:'de geheime verdedigingslinie uit de Koude Oorlog, waarbij het land langs de IJssel onder water kon worden gezet',
  hints:['Ik was een geheim plan uit de Koude Oorlog.','Ik kon het land langs een rivier onder water zetten.','Na een paar jaar was ik al niet meer nodig.'],
  les:{jong:'Na de Tweede Wereldoorlog was men bang voor een nieuwe oorlog. Nederland maakte in het geheim een plan. Als de vijand kwam, kon het land langs de IJssel onder water worden gezet. Dan konden tanks er niet door. Gelukkig was het nooit nodig.',
       oud:'Na de Tweede Wereldoorlog begon de Koude Oorlog tussen Oost en West. Nederland wilde dat de NAVO ook de IJssel zou verdedigen. Vanaf 1951 werd in het geheim een plan gemaakt: met stuwen in de rivieren kon het land langs de IJssel onder water worden gezet. Rijkswaterstaat ontwierp de stuwen. Ze waren later een voorbeeld voor de Deltawerken. In 1961 schoof de verdediging van de NAVO op naar het oosten, tot aan de Elbe. De IJssellinie was niet meer nodig en werd opgeruimd.'},
  vragen:['Uit welke periode komt de IJssellinie?|De Koude Oorlog|De Tachtigjarige Oorlog|De middeleeuwen|De Romeinse tijd',
          'Wat kon men met de IJssellinie doen?|Het land onder water zetten|Een tunnel graven|Raketten lanceren|Een muur bouwen',
          'Waarom was de IJssellinie na 1961 niet meer nodig?|De verdediging schoof op naar het oosten|De oorlog was gewonnen|De IJssel was droog|Niemand wist ervan',
          'Waarvoor waren de stuwen later een voorbeeld?|Voor de Deltawerken|Voor de Eiffeltoren|Voor de Afsluitdijk|Voor de Domtoren'],
  open:['Hoe heet het verbond van westerse landen, waar Nederland bij hoort? (vier letters)','NAVO','de NAVO','navo'],
  plek:{naam:'De IJssel bij Zutphen',waar:'De IJsselkade in Zutphen',let:'Blijf van de waterkant af.'},
  doe:[['ab','Kijk naar de rivier en het land eromheen. Hoe hoog zou het water komen?'],['abc','Maak in een bak met zand een rivier en zet het land onder water.'],
       ['cd','Waarom gebruikte Nederland water als verdediging?'],['de','Waarom was de IJssellinie geheim?'],['e','Vergelijk de IJssellinie met de Hollandse Waterlinie. Wat is hetzelfde?']],
  klas:{voor:'Bespreek: wat was de Koude Oorlog?',na:'Maak een kaart van alle waterlinies in Nederland.'}},
 {nr:46,titel:'Het Dorp',periode:'vanaf 1962',j:1962,g:'Met de tv-actie Open Het Dorp wordt geld opgehaald',tv:10,
  kern:'het dorp in Arnhem waar mensen met een lichamelijke beperking zelfstandig konden wonen, gebouwd met geld van een tv-actie',
  hints:['Ik ben een dorp in Arnhem.','Ik ben gebouwd voor mensen met een lichamelijke beperking.','Een tv-actie van 23 uur bracht het geld voor mij op.'],
  les:{jong:'Mensen met een lichamelijke beperking woonden vroeger vaak in een tehuis. Ze konden weinig zelf doen. Iemand bedacht een dorp waar ze zelfstandig konden wonen. In 1962 was er een tv-actie. Heel Nederland gaf geld. Zo kwam Het Dorp in Arnhem.',
       oud:'Al in 1900 opende in Arnhem het eerste tehuis in Nederland voor kinderen met een lichamelijke beperking. Toch leefden mensen met een beperking lang apart van anderen. Arie Klapwijk, directeur van de Johanna Stichting, wilde een dorp waar ze zelfstandig konden wonen. In 1962 hield hij met de omroep AVRO de tv-actie Open Het Dorp. De uitzending duurde 23 uur en bracht 22 miljoen gulden op. Het was een van de eerste grote inzamelacties op televisie.'},
  vragen:['Voor wie werd Het Dorp gebouwd?|Mensen met een lichamelijke beperking|Soldaten|Kunstenaars|Toeristen',
          'Hoe werd het geld opgehaald?|Met een tv-actie|Met een loterij van de koning|Met belastingen|Met een voetbalwedstrijd',
          'Hoe lang duurde de tv-uitzending?|23 uur|23 minuten|23 dagen|2 uur',
          'Wie bedacht Het Dorp?|Arie Klapwijk|Dick Bruna|Mies Bouman|Ben Jolink'],
  open:['In welke stad staat Het Dorp?','Arnhem','arnhem'],
  plek:{naam:'Het Dorp in Arnhem',waar:'Arnhem-Noord',let:'Hier wonen mensen: groet vriendelijk en loop niet zomaar tuinen in.'},
  doe:[['ab','Kijk hoe de huizen en paden zijn gebouwd. Wat is handig voor iemand in een rolstoel?'],['abc','Zoek in je eigen school drempels en trappen. Wat kan beter?'],
       ['cd','Waarom was het belangrijk dat mensen met een beperking zelfstandig konden wonen?'],['de','Waarom was een tv-actie zo succesvol in 1962?'],['e','Nu willen we dat iedereen gewoon in een gewone wijk kan wonen. Wat vind jij van een apart dorp?']],
  klas:{voor:'Bespreek: wat is een lichamelijke beperking?',na:'Ontwerp een speeltuin waar alle kinderen kunnen spelen.'}},
 {nr:47,titel:'Kerncentrale Dodewaard',periode:'1969–1997',j:1969,g:'De kerncentrale bij Dodewaard gaat open',tv:10,
  kern:'de eerste kerncentrale van Nederland, aan de Waal bij Dodewaard, en het protest ertegen',
  hints:['Ik maakte stroom met kernenergie.','Ik stond aan de Waal.','Veel mensen voerden actie tegen mij.'],
  les:{jong:'Bij Dodewaard stond een kerncentrale. Die maakte stroom met kernenergie. Het water van de Waal hield de centrale koel. Veel mensen vonden kernenergie gevaarlijk. Ze voerden actie. In 1997 ging de centrale dicht.',
       oud:'Na de oorlog onderzocht Nederland kernenergie. De overheid wilde dat een groot deel van de stroom uiteindelijk uit kerncentrales zou komen. Dodewaard werd gekozen: het lag landelijk, dicht bij het stroomnet, en de Waal leverde koelwater. Koningin Juliana opende de centrale. Eind jaren zeventig groeide het verzet: actievoerders blokkeerden de wegen naar de centrale en er kwamen rechtszaken. Op 26 maart 1997 stopte de centrale met stroom maken.'},
  vragen:['Waarmee maakte de centrale in Dodewaard stroom?|Met kernenergie|Met wind|Met kolen|Met zonlicht',
          'Waarom werd Dodewaard gekozen?|Landelijke ligging en koelwater uit de Waal|Er woonden veel mensen|Er lag een berg|Er was een haven',
          'Wat deden actievoerders eind jaren zeventig?|Ze blokkeerden de wegen|Ze bouwden een nieuwe centrale|Ze gaven een feest|Ze gingen zwemmen',
          'Wanneer stopte de centrale?|In 1997|In 1969|In 2017|In 1977'],
  open:['Uit welke rivier kwam het koelwater voor de kerncentrale bij Dodewaard?','Waal','de Waal'],
  plek:{naam:'Het terrein van de oude kerncentrale',waar:'Aan de Waal bij Dodewaard',let:'Het terrein is afgesloten: kijk vanaf de dijk.'},
  doe:[['ab','Kijk vanaf de dijk. Wat zie je nog van de centrale?'],['abc','Maak een lijst van manieren om stroom te maken.'],
       ['cd','Waarom vonden sommige mensen kernenergie een goed idee, en anderen niet?'],['de','Wat gebeurt er met afval van een kerncentrale?'],['e','Moet Nederland nieuwe kerncentrales bouwen? Geef argumenten voor en tegen.']],
  klas:{voor:'Vraag: waar komt de stroom uit het stopcontact vandaan?',na:'Houd een debat over kernenergie.'}},
 {nr:48,titel:'Normaal',periode:'vanaf 1974',j:1974,g:'De band Normaal zingt rock in het Achterhoeks',tv:10,
  kern:'de Achterhoekse rockband die vanaf 1974 in de streektaal zong en daarmee de Achterhoek trots maakte',
  hints:['Wij zijn een rockband uit de Achterhoek.','Wij zongen in het Achterhoeks.','Wij begonnen in 1974.'],
  les:{jong:'Normaal is een rockband uit de Achterhoek. Ze zingen niet in het Engels of Nederlands, maar in het Achterhoeks. Dat had nog niemand gedaan. De mensen vonden het geweldig. Zo werden ze trots op hun eigen streek en taal.',
       oud:'In 1974 begon de Achterhoekse band Normaal. Midden jaren zeventig was het nieuw om popmuziek in dialect te zingen. Het publiek was meteen enthousiast. De band zong over het leven op het platteland en over het wantrouwen tegen de stad en de mensen die het voor het zeggen hadden. Zo werd Normaal een symbool van regionale trots. De streektaal werd een manier om een boodschap te brengen.'},
  vragen:['In welke taal zong Normaal?|In het Achterhoeks|In het Engels|In het Frans|In het Latijn',
          'Wanneer begon Normaal?|In 1974|In 1954|In 1994|In 2004',
          'Waarom was Normaal bijzonder?|Popmuziek in dialect was nieuw|Ze speelden alleen klassieke muziek|Ze zongen niet|Ze kwamen uit Amerika',
          'Waar werd Normaal een symbool van?|Trots op de eigen streek|De grote stad|De Romeinen|De koningin'],
  open:['Hoe noemen we de taal die in een bepaalde streek wordt gesproken, zoals het Achterhoeks?','dialect','streektaal','een dialect','een streektaal'],
  plek:{naam:'Een dorp in de Achterhoek',waar:'Een dorp naar keuze in de Achterhoek',let:'Luister of je mensen Achterhoeks hoort praten.'},
  doe:[['ab','Leer drie woorden in het Achterhoeks of een ander dialect.'],['abc','Vraag thuis of iemand een dialect spreekt. Schrijf een zin op.'],
       ['cd','Waarom maakte zingen in dialect mensen trots?'],['de','Waarom verdwijnen veel dialecten langzaam?'],['e','Schrijf een kort liedje in je eigen dialect of in een dialect dat je kent.']],
  klas:{voor:'Laat een stukje streektaal horen. Wie verstaat het?',na:'Maak een klassenwoordenboek met dialectwoorden.'}},
 {nr:49,titel:'Grenzen van Gelderland',periode:'vanaf 1986',j:1978,g:'Grote delen van Gelderland gaan samenwerken met Duitse buren',tv:10,
  kern:'de grenzen van Gelderland, die door de eeuwen heen verschoven en nu over de landsgrens heen worden overbrugd',
  hints:['Ik ben een lijn op de kaart.','Ik ben in de loop van de geschiedenis vaak verschoven.','Nu werken mensen aan beide kanten van mij samen.'],
  les:{jong:'Gelderland grenst aan Duitsland. Vroeger was die grens heel belangrijk. Nu gaan veel mensen gewoon over de grens om te werken of boodschappen te doen. Gelderse en Duitse gemeenten werken samen.',
       oud:'De grens van Gelderland is geen vaste lijn: hij is in de loop van de tijd steeds anders getrokken. Gelre had ooit gebieden die nu bij Limburg horen, en de Liemers waren lang Duits. Nu staat de grens onder druk van verschillende kanten: de regering in Den Haag, verschillen binnen de provincie zelf en de samenwerking met Duitsland. In 1958 gingen Zutphen en de Achterhoek samenwerken met Duitse gemeenten in een Euregio. In 1978 kwam de Euregio Rijn-Waal erbij. Veel mensen werken of winkelen over de grens.'},
  vragen:['Aan welk land grenst Gelderland?|Duitsland|België|Frankrijk|Engeland',
          'Wat is een Euregio?|Een samenwerking van gemeenten aan beide kanten van de grens|Een Europese munt|Een treinlijn|Een voetbalclub',
          'Bleef de grens van Gelderland altijd hetzelfde?|Nee, hij is vaak verschoven|Ja, altijd precies hetzelfde|Hij bestaat niet|Hij is pas in 2000 getrokken',
          'Wat doen veel mensen nu over de grens?|Werken en winkelen|Oorlog voeren|Tol betalen|Smokkelen'],
  open:['Hoe heet een samenwerking van gemeenten aan beide kanten van een landsgrens?','Euregio','euregio','een Euregio'],
  plek:{naam:'De grens tussen de Achterhoek en Duitsland',waar:'Bijvoorbeeld bij ’s-Heerenberg of Winterswijk',let:'Neem een identiteitsbewijs mee als je de grens over gaat.'},
  doe:[['ab','Zoek een grenspaal. Sta met één voet in Nederland en één in Duitsland.'],['abc','Vergelijk een straat aan de Nederlandse en de Duitse kant. Wat is anders?'],
       ['cd','Waarom werken gemeenten aan beide kanten van de grens samen?'],['de','Waarom is een provinciegrens anders dan een landsgrens?'],['e','Zijn grenzen nog belangrijk in Europa? Geef argumenten.']],
  klas:{voor:'Laat een kaart van Gelderland zien met de grens met Duitsland.',na:'Maak een kaart van alle grensveranderingen van Gelderland uit deze canon.'}},
 {nr:50,titel:'Doorbraak in dijkverbetering',periode:'1993–2008',j:1995,g:'Hoogwater: honderdduizenden mensen in het rivierengebied worden geëvacueerd',tv:10,
  kern:'het hoogwater van 1995 en de snelle versterking van de rivierdijken daarna',
  hints:['Ik ben een verhaal over hoog water en dijken.','In januari 1995 moesten honderdduizenden mensen weg.','Daarna werden de dijken veel sneller versterkt.'],
  les:{jong:'In januari 1995 stond het water in de rivieren heel hoog. De dijken konden het bijna niet houden. Honderdduizenden mensen moesten met hun dieren hun huis uit. Gelukkig hielden de dijken het. Daarna maakte men de dijken snel sterker.',
       oud:'Het rivierengebied leeft al eeuwen met het water. Dijken braken vaak door in de winter, zoals in 1855 en 1861. In 1926 brak de dijk bij Overasselt door. Na de watersnood van 1953 in Zeeland besloot men ook de rivierdijken te versterken. In 1956 stond vast dat 565 kilometer Gelderse rivierdijk beter moest. In 1994 was nog maar 240 kilometer klaar. In januari 1995 stond het water zo hoog dat honderdduizenden mensen werden geëvacueerd. Daarna kwam er een speciale wet en werden de dijken in hoog tempo versterkt.'},
  vragen:['Wat gebeurde er in januari 1995?|Honderdduizenden mensen werden geëvacueerd door hoog water|Er was een aardbeving|Het sneeuwde een maand|De Waal droogde op',
          'Wat gebeurde er na 1995?|De dijken werden veel sneller versterkt|De dijken werden afgebroken|Iedereen verhuisde naar de stad|Er gebeurde niets',
          'Wanneer braken dijken vroeger vaak door?|In de winter|In de zomer|Alleen op zondag|Nooit',
          'Hoeveel kilometer Gelderse dijk moest volgens het plan van 1956 beter?|565|56|5.650|5'],
  open:['Hoe noemen we het wegbrengen van mensen uit een gevaarlijk gebied?','evacuatie','evacueren','een evacuatie'],
  plek:{naam:'De dijk bij Opijnen',waar:'De Waaldijk bij Opijnen',let:'Blijf op de dijk en let op verkeer.'},
  doe:[['ab','Sta op de dijk. Kijk naar de rivier en naar het land. Wat ligt lager?'],['abc','Zoek een paal of bord met een hoogwatermerk. Hoe hoog kwam het water?'],
       ['cd','Waarom duurde het zo lang voordat de dijken versterkt werden?'],['de','Wat neem je mee als je moet evacueren?'],['e','Rivieren krijgen nu ook meer ruimte in plaats van alleen hogere dijken. Waarom?']],
  klas:{voor:'Laat foto’s van het hoogwater van 1995 zien.',na:'Bouw een dijk van zand en test hem met water.'}}
);
R.uitgewerkt.sort((a,b)=>a.nr-b.nr);
})();

// ===== Mijn regio: leerdoelen bij de uitgewerkte vensters van een regiocanon =====
// Eén leerdoel per uitgewerkt venster (id G.<canon>.<nr>). Deze leerdoelen staan in LD (zodat oefenen, foutenbank en
// herhalen werken), maar NIET in LDS: ze tellen niet mee voor de domeinen, de niveautoets en de instaptoets, want niet
// elke school heeft dezelfde regio. Oefenen gaat via de modus 'regio' (adaptief.js).
const REGIO_LDS = [];
DOM.G = {id:'G',naam:'Mijn regio',kort:'Regio',k:'#0f8a7e',ic:'📍'};
SUBDOMEINEN.G = REGIOS.filter(r=>r.uitgewerkt.length).map(r=>({id:r.id,naam:r.naam}));
const regioLdId = (r,nr) => `G.${r.id.split('/')[1]}.${nr}`;
// jaartal als tekst: negatieve jaren zijn jaren voor Christus (prehistorie)
const jaarTekst = j => j<0?`${-j} voor Christus`:String(j);
const regioVan = id => REGIOS.find(r=>r.uitgewerkt.length&&r.id.split('/')[1]===String(id).split('.')[1]);
function regioVensterLD(r,c){
  const extra=c.vragen.map(lijstMC), t=TV(c.tv);
  const anderen=()=>r.uitgewerkt.filter(x=>x.nr!==c.nr);
  const ld=MC({id:regioLdId(r,c.nr),niv:5,dom:'G',sub:r.id,tv:c.tv,regio:r.id,venster:c.nr,naam:`${r.naam}: ${c.titel}`,open:true,
    uitleg:c.les.oud,
    maak:rr=>{
      const soorten=['hints','kern',...(c.j>0?['jaar']:[]),'tijdvak','open','extra','extra','extra','extra'];
      const s=rr.pick(soorten), a=anderen();
      if(s==='hints') return {vraag:`<b>Over welk venster uit de ${esc(r.naam)} gaat dit?</b>${hintBlok(c.hints)}`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`Het gaat over het venster ${c.titel} (${c.periode}): ${c.kern}.`};
      if(s==='kern') return {vraag:`Welk venster uit de ${esc(r.naam)} gaat hierover?<br><i>${Cap(c.kern)}.</i>`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`${c.titel}: ${c.kern}.`};
      if(s==='jaar') return {vraag:`In welk jaar gebeurde dit?<br><i>${c.g}.</i>`,openVraag:`In welk jaar gebeurde dit? Typ het jaartal.<br><i>${c.g}.</i>`,open:String(c.j),alt:[],goed:String(c.j),fout:a.filter(x=>x.j>0).map(x=>String(x.j)).filter(x=>x!==String(c.j)),uitleg:`${c.g} in ${c.j}.`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>`,openVraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>${TYP_TV}`,open:t.naam,alt:tvAlt(c.tv),goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr)),uitleg:`${Cap(jaarTekst(c.j))} valt in tijdvak ${c.tv}, de tijd van ${tvKlein(t)} (${t.jaren}).`};
      if(s==='open'){ const [vraag,goed,...alt]=c.open; return {vraag,openVraag:vraag,open:goed,alt,goed,fout:a.map(x=>x.open[1]).filter(x=>x.toLowerCase()!==goed.toLowerCase()),uitleg:`Het goede antwoord is: ${goed}. ${c.titel}: ${c.kern}.`} }
      const q=rr.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||`${c.titel}: ${c.kern}.`});
    },
    volgMaak:rr=>{ const s=rr.shuffle(anderen().filter(x=>Math.abs(x.j-c.j)>=25)).slice(0,2).concat([c]).sort((a,b)=>a.j-b.j); if(s.length<3) return null;
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:s.map(x=>x.g+'.'),uitleg:s.map(x=>`${jaarTekst(x.j)}: ${x.g}`).join(' · ')} },
    sabMaak:rr=>{ if(c.j<=0) return null; const o=rr.pick(anderen().filter(x=>x.j>0&&Math.abs(x.j-c.j)>=50)); if(!o) return null;
      const goedZ=[`${c.titel}: ${c.kern}.`,`Je kunt het zien bij: ${c.plek.naam}.`], pos=rr.int(0,2), z=goedZ.slice(); z.splice(pos,0,`${c.g} in ${o.j}.`);
      return {intro:`Drie zinnen over het venster <b>${esc(c.titel)}</b>. Eén zin klopt niet.`,stappen:z,fout:pos,vraag:'Welk jaartal moet het zijn? Typ het jaartal.',juist:String(c.j),alt:[],uitleg:`${c.g} in ${c.j}, niet in ${o.j}.`} },
    koppel:(v,rr)=>{ const ks=rr.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk venster aan de plek waar je het in het echt kunt zien.',paren:rr.shuffle(ks).map(x=>[x.titel,x.plek.naam])} }
  });
  const i=LDS.indexOf(ld); if(i>=0) LDS.splice(i,1);   // niet in LDS: telt niet mee voor domeinen en toetsen
  REGIO_LDS.push(ld); return ld;
}
REGIOS.forEach(r=>r.uitgewerkt.forEach(c=>regioVensterLD(r,c)));

// ===== Taaldidactiek: regel terug bij een fout, regelkaart als hulpmiddel, extra informatie voor de docent =====
// Bij rekenen zakt een leerling na een fout terug naar het model (strook, getallenlijn). Bij taal is dat de regel of de
// strategie: na een fout op trede 3 staat bij de volgende opgave van dat leerdoel de regel er meteen bij
// (expliciete instructie + direct toepassen). Alleen bij oefenen, niet in toetsen.
function modelSteun(it){
  try{
    if(!SES||SES.soort!=='oefen'||it.trede!==3||it.bron==='spiegel') return '';
    const x=ldS(it.ld); if(!(x.frij>=1)) return '';
    return `<div class="uitlegblok modelsteun"><span class="eyebrow">Vorige keer ging het mis · denk aan de regel</span><p>${LD[it.ld].uitleg}</p></div>`;
  }catch(e){ return '' }
}
// Leerdoelen waarbij snelheid ertoe doet (automatiseren): woorden vlot lezen en veelvoorkomende werkwoordvormen.
const AUTOMATISEREN = [];
function didactiekLabels(){ LDS.forEach(ld=>{ if(AUTOMATISEREN.includes(ld.id)||ld.auto) ld.auto=true }) }
// ----- regelkaart (Protocol Leesproblemen en Dyslexie: spellingregels als hulpmiddel). Aan te zetten bij Account. -----
// Alleen bij oefenen; in toetsen niet. Gebruik wordt bij de opgave bewaard.
const REGELKAART = {
  klanken:['Korte klank: a e i o u (kat, pen, vis, bos, bus). Lange klank: aa ee oo uu (maan, been, boom, muur).','Tweetekenklanken: ie, oe, eu, ui, ei/ij, au/ou. Eén klank, twee letters.','Aan het eind van een woord hoor je /t/ of /p/, maar soms schrijf je d of b: hond (honden), krab (krabben). Maak het woord langer.'],
  regels:['Klinkt de klank lang aan het eind van een klankgroep? Dan één letter: ma-nen, bo-men.','Korte klank in een gesloten klankgroep: medeklinker dubbel als er een klinker volgt: bak-ken, pet-ten.','ei of ij, au of ou: dat moet je onthouden (de ij is de "lange ij"). Twijfel? Zoek het op.','-ig klinkt als /ug/ (aardig), -lijk klinkt als /luk/ (eerlijk).'],
  werkwoorden:['Tegenwoordige tijd: ik → stam (ik loop, ik word). Jij/je, hij, zij, het, u → stam + t (jij loopt, hij wordt). Staat jij/je achter de persoonsvorm? Dan géén t (loop jij, word je).','Verleden tijd van zwakke werkwoorden: zit de laatste letter van de stam in \'t kofschip (t k f s ch p)? Dan -te(n), anders -de(n): fietste, woonde.','Voltooid deelwoord: ge + stam + t of d (zelfde kofschip-regel): gefietst, gewoond. Verleng het woord als bijvoeglijk naamwoord: de gefietste route, het verhuisde gezin.','Stam die al op t eindigt (zetten): geen extra t (hij zet). Stam op d: wel een t erachter (hij wordt, hij vindt).'],
  leestekens:['Hoofdletter: aan het begin van een zin, bij namen van mensen, plaatsen, landen, dagen? Nee: dagen en maanden met kleine letter.','Punt aan het eind van een mededeling, vraagteken bij een vraag, uitroepteken bij een uitroep of bevel.','Komma tussen twee hoofdzinnen of tussen een bijzin en een hoofdzin; bij een opsomming tussen de delen (niet voor "en").','Aanhalingstekens om wat iemand letterlijk zegt: Ze zei: "Ik kom morgen."'],
  leenwoorden:['Meervoud op -s na een lange klinker aan het eind: auto\'s, pyjama\'s (met apostrof). Na een stomme e geen apostrof: tafels.','Trema als twee klinkers apart klinken: ruïne, geïnteresseerd.','Tussen-n: schrijf -en- als het eerste deel alleen een meervoud op -en heeft: pannenkoek (pannen), boekenkast (boeken). Uitzonderingen: als er maar één van is (zonnebril, Koninginnedag) of als er geen meervoud is (rijstebrij). Twijfel? Kijk op woordenlijst.org.'],
  letterlijk:['Lees eerst de vraag. Zoek in de tekst het stuk waar het over gaat. Lees dat stuk nog eens precies.'],
  afleiden:['Het staat er niet letterlijk. Zoek aanwijzingen in de tekst en combineer ze met wat je al weet.'],
  hoofdzaak:['Onderwerp = waar gaat de tekst over (een paar woorden). Hoofdgedachte = wat is het belangrijkste dat de schrijver erover zegt (een hele zin).','Kijk naar titel, eerste en laatste alinea en de kernzinnen (vaak de eerste zin van een alinea).'],
  verbanden:['Verwijswoorden (hij, die, dat, dit, daar, deze) verwijzen naar iets wat eerder genoemd is. Zoek terug.','Signaalwoorden: opsomming (ook, bovendien), tegenstelling (maar, echter), oorzaak-gevolg (daardoor, doordat), reden (want, omdat), conclusie (dus, kortom), voorbeeld (bijvoorbeeld).'],
  kritisch:['Feit = te controleren. Mening = wat iemand vindt (vaak met: vind, denk, mooi, beter, moeten).','Standpunt = de mening die de schrijver verdedigt. Argument = de reden waarom.','Tekstdoel: informeren, overtuigen, amuseren of aanzetten tot handelen (instrueren).'],
  fictie:['Personage, plaats en tijd: wie, waar, wanneer? Verhaalopbouw: begin, probleem, hoogtepunt, afloop.','Verteller: ik-verteller (weet alleen wat de ik weet), hij/zij-verteller, alwetend. De verteller is niet de schrijver.','Thema = abstract (rouw, vriendschap). Motief = terugkerend element. Stijlmiddelen: vergelijking (als), metafoor (zonder als), personificatie.'],
  zinsbouw:['Een zin begint met een hoofdletter en eindigt met een punt, vraagteken of uitroepteken.','Hoofdzin: kan alleen staan. Bijzin: begint vaak met een voegwoord (omdat, als, dat, die) en de persoonsvorm staat achteraan.'],
  woordsoorten:['Zelfstandig naamwoord: de/het ervoor. Werkwoord: wat je doet of wat er gebeurt. Bijvoeglijk naamwoord: zegt iets over een zelfstandig naamwoord (het rode huis).','Lidwoorden: de, het, een. Voornaamwoorden: ik, jij, mijn, die, dat, deze.'],
  zinsdelen:['Persoonsvorm: verander de tijd (de pv verandert mee) of maak er een vraag van (de pv komt vooraan).','Onderwerp: wie of wat + persoonsvorm? Lijdend voorwerp: wie of wat + gezegde + onderwerp? Meewerkend voorwerp: aan/voor wie?'],
  formuleren:['Dubbelop: twee keer hetzelfde zeggen (oude grijsaard, samen met elkaar). Schrap het dubbele.','Verwijzing: "die" bij de-woorden en meervoud, "dat" bij het-woorden. "Hun" alleen als bezit of meewerkend voorwerp, nooit als onderwerp.'],
  schrijven:['Plan: voor wie schrijf je (publiek), waarom (doel), wat (inhoud), in welke volgorde (opbouw)?','Een alinea = één deelonderwerp. Vaak begint hij met een kernzin.'],
};
function regelkaartKnop(it){
  if(!S.regelkaart||!SES||SES.soort!=='oefen'||!REGELKAART[it.sub]) return '';
  return `<button class="rmknop" onclick="toonRegelkaart()" title="Regelkaart">📋 Regelkaart</button>`;
}
function toonRegelkaart(){
  const el=$('#rekenmachine'); if(!el) return; if(!el.hidden&&el.dataset.soort==='rk'){ el.hidden=true; return }
  const it=Q&&Q.it; if(!it) return; it.rkGebruikt=true;
  el.dataset.soort='rk'; el.hidden=false;
  el.innerHTML=`<div class="kaart tafelkaart regelkaart"><div class="mkop"><b>Regelkaart · ${esc(subVan(it.dom,it.sub).naam)}</b><button class="mdicht" onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div><ul>${REGELKAART[it.sub].map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>`;
}
function zetRegelkaart(aan){ S.regelkaart=aan; bewaar(); melding(aan?'De regelkaart staat aan bij het oefenen.':'De regelkaart staat uit.'); if(scherm==='account') go('account') }
// ----- docent: vastgelopen, opdrachten, hulpmiddelen -----
function docentExtraHtml(){
  const op=Object.entries(S.opdr||{}); const opd=op.length?`<p class="klein"><b>Opdrachten:</b> ${op.map(([k,v])=>`${v.g} van ${v.n} goed (${datumKort(v.u)})`).join(' · ')}</p>`:'';
  const vast=S.vast&&Object.keys(S.vast).length?`<p class="klein"><b>Vastgelopen op:</b> ${Object.entries(S.vast).map(([n,t])=>`Niveau ${n} (${datumKort(t)})`).join(', ')}</p>`:'';
  const hulp=(S.regelkaart||S.rustig)?`<p class="klein"><b>Hulpmiddelen aan:</b> ${[S.regelkaart?'regelkaart':'',S.rustig?'rustige modus (50% extra tijd bij oefentoetsen)':''].filter(x=>x).join(', ')}</p>`:'';
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&ldS(l.id).b<50);
  const per={}; zwak.forEach(l=>{ per[l.dom]=(per[l.dom]||0)+1 });
  const tip=zwak.length?`<p class="klein"><b>Lastige leerdoelen op dit niveau:</b> ${Object.entries(per).map(([k,v])=>`${DOM[k].kort} ${v}`).join(' · ')}.${per.L>=2?' Tip: modelleer hardop hoe je een leesvraag aanpakt (vraag lezen, terugzoeken, aanwijzingen combineren).':''}${per.S>=2?' Tip: herhaal kort de regel of het stappenplan en laat 5 woorden direct toepassen.':''}</p>`:'';
  return tip+opd+vast+hulp;
}
didactiekLabels();

// ===== Opdracht van de docent: een leerdoel, domein of niveau klaarzetten voor de klas, met einddatum =====
// De opdracht komt via de klasinstelling van de server mee (S.klasinst.opdracht). De leerling ziet hem bovenaan
// het dashboard tot en met de einddatum; de voortgang staat in S.opdr (zichtbaar in het leerlingdetail van de docent).
function opdrachtNu(){
  const o=S&&S.klasinst&&S.klasinst.opdracht; if(!o||!o.niv) return null;
  if(o.tot&&vandaag()>o.tot) return null;
  if(o.ld&&!LD[o.ld]) return null;
  return o;
}
const opdrachtSleutel = o => String(o.gemaakt||o.titel);
function opdrachtVoortgang(o){ return (S.opdr||{})[opdrachtSleutel(o)]||{n:0,g:0} }
function opdrachtKaart(){
  const o=opdrachtNu(); if(!o) return '';
  const v=opdrachtVoortgang(o); const klaar=v.n>=o.n;
  return `<div class="kaart opdracht"><span class="eyebrow" style="color:var(--knop)">Opdracht van je docent${o.tot?' · tot en met '+new Date(o.tot+'T12:00').toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}):''}</span>
    <h3 style="margin:6px 0">${esc(o.titel)}</h3><p class="zacht klein">${klaar?`Klaar: ${v.g} van de ${v.n} goed.`:`${Math.min(v.n,o.n)} van de ${o.n} opgaven gemaakt.`}</p>
    <button class="knop ${klaar?'zacht':''}" onclick="startOpdracht()">${klaar?'Nog een keer oefenen':v.n?'Verder met de opdracht':'Start de opdracht'}</button></div>`;
}
function startOpdracht(){
  const o=opdrachtNu(); if(!o) return go('home');
  const modus=o.ld?'ld':o.dom?'domein':'slim';
  startOefen({modus,niv:o.niv,dom:o.dom,ld:o.ld,opdracht:opdrachtSleutel(o),n:o.n});
}
// na elke oefensessie: telt de sessie mee voor de opdracht?
function opdrachtBijwerken(){
  if(!SES||!SES.ctx||!SES.ctx.opdracht) return;
  const k=SES.ctx.opdracht; const oud=(S.opdr||{})[k]||{n:0,g:0};
  S.opdr=Object.assign({},S.opdr||{},{[k]:{n:oud.n+SES.res.length,g:oud.g+SES.res.filter(x=>x).length,u:Date.now()}});
  bewaar();
}

// ===== Schermen voor de leerling =====
// Paginakoppen: geen foto's meer (huisstijl Op Niveau: nachtblauwe banner, geen externe verbinding met een fotodienst).
// foto(k) bestaat nog zodat oude aanroepen blijven werken; de kleur komt uit .foto in huisstijl-app.css.
const foto=()=>'';
const VOET=()=>`<footer class="voettekst"><div class="in"><b>Geschiedenis op <span class="o">Niveau</span></b><span>De tien tijdvakken en de Canon van Nederland, adaptief geoefend van groep 5 tot en met klas 3.</span><a href="#opstap" onclick="go('opstap');return false">Op stap in de stad</a><a href="#" onclick="go('contact');return false">Contact</a><span style="margin-left:auto">© 2026 Op Niveau · Alle rechten voorbehouden${typeof STEM!=='undefined'&&STEM.actief?' · Voorleesstem: ElevenLabs':''}</span>${voetSociaal()}</div></footer>`;
// socialemediaknoppen (src/sociaal.js), niet in de schoolomgeving: daar alleen de app zelf
const voetSociaal=()=>((typeof SCHOOL!=='undefined'&&SCHOOL)||(typeof S!=='undefined'&&S&&S.pilot)||(typeof schoolthema==='function'&&schoolthema()))?'':sociaalKnoppen();

let scherm='welkom', param={};
function go(naam,p={}){
  if(typeof gezinBlok==='function') naam=gezinBlok(naam);   // ouderabonnement verlopen: alleen het pauzescherm
  if(naam!=='quiz') oefenActief=false;
  try{ if(typeof stopVoorlezen==='function') stopVoorlezen() }catch(e){}
  scherm=naam; param=p; document.body.dataset.scherm=naam;
  { const n=(naam==='quiz'&&typeof Q!=='undefined'&&Q&&Q.it)?Q.it.niv:(S&&S.niv)||0; document.body.dataset.fase=!n?'':n<=2?'jong':n<=4?'midden':n<=6?'po':'vo' }   // vormgeving past zich aan het niveau aan
  const f=SCHERMEN[naam]||SCHERMEN.home; $('#app').innerHTML=f(p); menu(); profiel(); window.scrollTo(0,0);
  if(naam==='quiz') naRender();
  try{ toegankelijk($('#app')) }catch(e){}
}
// Toegankelijkheid na elke render: figuren krijgen een tekstalternatief (de teksten en getallen uit de figuur),
// feedback wordt voorgelezen door schermlezers (aria-live), invoervakken en icoonknoppen krijgen een naam.
function figuurLabel(svg){
  if(svg.getAttribute('aria-label')||svg.getAttribute('aria-hidden')==='true') return;
  const t=[...svg.querySelectorAll('text')].map(x=>x.textContent.trim()).filter(Boolean);
  svg.setAttribute('role','img'); svg.setAttribute('aria-label',t.length?'Figuur met de teksten: '+t.slice(0,30).join(', '):'Figuur bij de opgave');
}
function toegankelijk(root){
  if(!root) return;
  $$('.figuur svg, .model svg',root).forEach(figuurLabel);
  const fb=$('#qfb',root); if(fb){ fb.setAttribute('aria-live','polite'); fb.setAttribute('role','status') }
  $$('input:not([aria-label]):not([id^="r"]), select:not([aria-label]), textarea:not([aria-label])',root).forEach(x=>{ if(!x.labels||!x.labels.length) x.setAttribute('aria-label',x.id==='antw'?'Jouw antwoord':x.id==='eenh'?'Eenheid':x.placeholder||'Invulvak') });
  $$('button',root).forEach(b=>{ if(!b.getAttribute('aria-label')&&b.title&&!/[A-Za-z]{3}/.test(b.textContent)) b.setAttribute('aria-label',b.title) });
}
function menu(){
  const m=$('#menu'); if(!m) return;
  if(!S||!S.naam||!S.niv){ m.innerHTML=''; return }
  const items=[['home','Dashboard'],['niveaus','Niveaus'],['regio','Mijn regio'],['planning','Planning'],['fouten','Foutenbank'],['oefentoets','Oefentoets'],['ouders','Ouders'],['account','Account']];
  if(DEV) items.push(['dev','🛠 Ontwikkelaar']);
  m.innerHTML=items.map(([k,t])=>`<button class="${scherm===k||(k==='home'&&scherm==='domein')?'aan':''}" onclick="go('${k}')">${t}</button>`).join('')+
    `<button onclick="go('docentLogin')" style="margin-left:auto">Docent</button>`;
}
function profiel(){
  const p=$('#profiel'); if(!p) return;
  if(!S||!S.naam){ p.innerHTML=`<a class="vpnavlink" href="https://taalenrekenenopniveau.nl/">Voor ouders</a>${['inloggen','docentLogin','gezinKoppel'].includes(scherm)?'':`<a class="knop klein vpinlogknop" href="#inloggen" onclick="vpNaarInloggen();return false">Inloggen</a>`}`; return }
  p.innerHTML=`<span id="syncStatus">${syncLabel()}</span><button class="profiel" onclick="go('account')"><span class="avatar">${esc(S.naam.trim()[0]||'?').toUpperCase()}</span><span>${esc(S.naam.split(' ')[0])}${S.niv?' · Niveau '+S.niv:''}</span></button>`;
}
function melding(t,ms=3500){ const d=document.createElement('div'); d.className='melding'; d.innerHTML=t; document.body.appendChild(d); setTimeout(()=>d.remove(),ms) }
const balk=(b,k)=>`<div class="balk"><i style="width:${Math.max(0,Math.min(100,b))}%;${k?`background:${k}`:''}"></i></div>`;

// ---------- account ----------
function klasSelect(id,gekozen=''){ const opt=k=>`<option ${k===gekozen?'selected':''}>${esc(k)}</option>`;
  return `<select id="${id}"><option value="" disabled ${gekozen?'':'selected'}>Kies…</option><optgroup label="Basisschool">${GROEPEN.map(opt).join('')}</optgroup>${SCHOOLTYPEN.map(t=>`<optgroup label="${t.id}">${KLASSEN.filter(k=>k.endsWith(' '+t.id)).map(opt).join('')}</optgroup>`).join('')}</select>` }
async function nieuwAccount(){
  const naam=$('#wNaam').value.trim().replace(/\s+/g,' '), klas=$('#wKlas').value;
  if(!KLASSEN.includes(klas)){ melding('Kies je groep of klas.'); return }
  if(naam.length<3||!naam.includes(' ')){ melding('Vul je voor- én achternaam in.'); return }
  const inschrijfcode=($('#wCode')&&$('#wCode').value||'').trim();
  if(serverModus()&&inschrijfcode.length<6){ melding('Vul de inschrijfcode in. Die krijg je van je leerkracht of via Contact onderaan de pagina.'); return }
  const btn=$('#wMaak'); btn.disabled=true; btn.textContent='Bezig…';
  S=nieuweStaat(); S.naam=naam; S.klas=klas;
  if(serverModus()){
    try{ const j=await api('nieuw2',{naam,klas,inschrijfcode}); S.id=j.id; S.code=j.code; S.klasinst=j.klasinst; bewaar(false); go('code'); return }
    catch(e){ btn.disabled=false; btn.textContent='Account maken'; melding('Account maken lukte niet: '+esc(e.message)+'. Controleer je internet.'); S=null; return }
  }
  S.id='LOKAAL-'+Math.random().toString(36).slice(2,6).toUpperCase(); bewaar(false); go('instapIntro');
}
// demo: proberen zonder account, er gaat niets naar de server
function demoStart(){ S=nieuweStaat(); Object.assign(S,{id:'DEMO-'+Math.random().toString(36).slice(2,6).toUpperCase(),code:'DEMO',naam:'Demo',klas:'groep 7',demo:true}); bewaar(false); melding('Demo: er gaat niets naar de server. Log als docent in met de code DEMO voor een voorbeeld van het docentendashboard.',7000); go('instapIntro');
}
async function herstelAccount(){
  const id=$('#hId').value.trim().toUpperCase(), code=$('#hCode').value.trim();
  if(!id||code.length!==6){ melding('Vul je leerling-ID en je herstelcode van 6 cijfers in.'); return }
  try{ const j=await api('herstel2',{id,code}); S=Object.assign(nieuweStaat(),migreer(j.staat)); S.id=id; S.code=code; S.klasinst=j.klasinst; bewaar(false); melding('Welkom terug, '+esc(S.naam.split(' ')[0])+'!'); go(S.niv?'home':'instapIntro') }
  catch(e){ melding(esc(e.message)) }
}
function kiesKlas(){ const k=$('#kKlas').value; if(!KLASSEN.includes(k)){ melding('Kies je groep of klas.'); return } S.klas=k; S.klasU=Date.now(); bewaar(); go(S.niv?'home':'instapIntro') }
function uitloggen(){ if(!confirm(S&&S.gezin?'Weet je zeker dat je dit apparaat wilt ontkoppelen? Je voortgang blijft bewaard; met een nieuwe koppelcode van je ouder ga je verder.':'Weet je zeker dat je wilt uitloggen? Schrijf eerst je leerling-ID en herstelcode op.')) return; sync().finally(()=>{ try{localStorage.removeItem(KEY);localStorage.removeItem(KEY+'-reserve');localStorage.removeItem(OUTBOX);localStorage.removeItem(SYNC_KEY)}catch(e){} S=null; go('welkom') }) }

const SCHERMEN = {
// welkom (voorpagina) en inloggen staan in voorpagina.js
code(){
  return `<div class="wrap" style="max-width:560px"><div class="kaart mid"><div class="groot">🔐</div>
   <h2 style="margin-top:0">Bewaar deze gegevens goed</h2><p>Hiermee haal je je voortgang terug op een andere iPad of als de app gewist is. <b>Maak nu een screenshot.</b></p>
   <p class="zacht" style="margin-bottom:2px">Leerling-ID</p><div class="code">${esc(S.id)}</div>
   <p class="zacht" style="margin-bottom:2px">Herstelcode</p><div class="code">${esc(S.code)}</div>
   <p class="zacht" style="font-size:14px">Je vindt ze later ook onder Account. Je docent kan ze ook opzoeken.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="go(S.niv?'home':'instapIntro')">Ik heb een screenshot gemaakt</button></div></div></div>`;
},
instapIntro(){
  const opnieuw=!!S.plaatsing;
  return `<section class="foto paginakop" style="${foto('instap')};border-radius:0;min-height:260px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Instaptoets</span><h1>${opnieuw?'Instaptoets opnieuw maken':'Eerst kijken wat je al kunt'}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Deze toets bepaalt op welk niveau je begint. Je krijgt ${INSTAP_N} opgaven uit de zes domeinen: <b>Tijd</b>, <b>Tijdvakken</b>, <b>Canon</b>, <b>Begrippen</b>, <b>Bronnen</b> en <b>Verbanden</b>. Je begint op het niveau van je klas. Na elke fout krijg je een opgave van een niveau lager, na twee goede antwoorden achter elkaar een niveau hoger. Zo vinden we precies jouw niveau.</p>
   <ul class="lijst"><li>Het duurt ongeveer 20 minuten.</li><li>Je krijgt tijdens de toets nog geen uitleg. Dat komt daarna, bij het oefenen.</li><li>Kies bij elk antwoord <b>Zeker (!)</b> of <b>Gok (?)</b>. Wees eerlijk: een goed gegokt antwoord telt maar half, zo kom je niet te hoog uit.</li><li>Lees elke vraag en elke tekst rustig. Bij een dictee hoor je het woord met 🔊.</li></ul>
   ${opnieuw?'<p class="zacht">Je huidige niveau wordt vervangen door de uitslag van deze toets. Je oefenvoortgang blijft bewaard.</p>':''}
   <div class="voet"><button class="knop groot" onclick="startInstap()">Start de instaptoets</button></div></div></div>`;
},
home(){
  if(!S.niv) return SCHERMEN.instapIntro();
  const n=S.niv, N=NIVEAUS[n-1]; const totaal=nivB(n);
  const due=fbDue().length, open=fbOpen().length, zf=fbOpen().filter(([k,f])=>f.zf).length;
  const omlaagNu = S.omlaagMelding; if(omlaagNu){ S.omlaagMelding=false; bewaar(false) }
  const domKaart=d=>{ const b=domB(n,d.id), st=domStatus(n,d.id), med=medaille(b), ap=aandachtspunten(n,d.id);
    return `<div class="domkaart" style="--k:${d.k}"><div class="dkkop"><h3>${esc(d.naam)} <span>${b}%</span></h3>${med?`<span class="med" title="${med.n}">${med.e}</span>`:''}</div>
      <div class="dkbody">${donutSvg(b,d.k)}<div><small class="ap">Aandachtspunten</small>${ap.length?`<ul class="aplijst">${ap.map(x=>`<li><button onclick="startOefen({modus:'sub',dom:'${d.id}',sub:'${x.s.id}'})">${esc(x.s.naam)}</button></li>`).join('')}</ul>`:`<p class="zacht klein">${st==='beheerst'?'Dit domein is beheerst.':'Geen: alles staat op zilver.'}</p>`}
      ${st==='check'?'<span class="status check">Klaar voor de check</span>':st==='herkansing'?'<span class="status herk">Terug naar oefenen</span>':''}</div></div>
      <div class="dkvoet"><button class="knop klein" style="background:color-mix(in srgb,${d.k} 70%,#000)" onclick="go('domein',{dom:'${d.id}'})">Bekijk je voortgang</button><button class="knop zacht klein" onclick="startOefen({modus:'domein',dom:'${d.id}'})">Oefen</button></div></div>` };
  const toets = S.diplomas[n] ? `<p>Je hebt de niveautoets van Niveau ${n} gehaald. 🎓</p>` :
    toetsOpen(n) ? `<p>Alle domeinen staan op 80% of hoger. Je mag de niveautoets van Niveau ${n} maken.</p><button class="knop vol" onclick="go('toetsIntro',{niv:${n}})">Start de niveautoets</button>` :
    `<p class="zacht klein">De niveautoets van Niveau ${n} gaat open als alle zes domeinen op 80% staan.</p>${DOMEINEN.map(d=>`<div class="minirij"><span>${d.kort}</span>${balk(domB(n,d.id),d.k)}<b>${domB(n,d.id)}%</b></div>`).join('')}`;
  return `<section class="foto niveaukop" style="${foto('start',1800)}"><div class="in">
     <div><span class="eyebrow">Niveau ${n} · ${esc(N.ref)}</span><h1>${esc(N.titel)}</h1><p>${esc(N.sub)}</p>
     <div class="ladder">${NIVEAUS.map(x=>`<span class="${x.n<n||S.diplomas[x.n]?'af':x.n===n?'nu':''}" title="Niveau ${x.n}">${S.diplomas[x.n]?'✓':x.n}</span>`).join('')}</div></div>
     <button class="knop groot" onclick="startOefen({modus:'slim'})">Verder oefenen</button></div></section>
   <div class="wrap">
   ${omlaagNu?`<div class="kaart melden"><b>We zijn een niveau teruggegaan.</b> De laatste opgaven op Niveau ${n+1} gingen nog lastig. Op Niveau ${n} maak je de basis eerst sterker. Haal de niveautoets van Niveau ${n} en je gaat weer omhoog.</div>`:''}
   ${opdrachtKaart()}
   ${tijdlijnKaart()}
   ${typeof regioKaart==='function'?regioKaart():''}
   <div class="gotdash">
    <aside class="kaart totaal"><h3 class="kaartkop">Totaaloverzicht</h3>
      ${ringenSvg(DOMEINEN.map(d=>({b:domB(n,d.id),k:d.k})),totaal+'%')}
      <div class="legenda">${DOMEINEN.map(d=>`<span><i style="background:${d.k}"></i>${d.kort} ${domB(n,d.id)}%</span>`).join('')}</div>
      <div class="cijfers"><div><span class="getal">${S.aantal||0}</span><small>opgaven</small></div><div><span class="getal">${Object.keys(S.diplomas).length}</span><small>toetsen gehaald</small></div><div><span class="getal">${Math.round((S.tijd||0)/60)}</span><small>minuten</small></div></div>
    </aside>
    <div class="domgrid">${DOMEINEN.map(domKaart).join('')}</div>
    <aside class="rechterkol">
      ${weekKaart()}
      <div class="kaart"><h3 class="kaartkop">Verder werken</h3>
        <button class="verder" onclick="startOefen({modus:'slim'})"><b>Slim oefenen</b><small>10 opgaven, precies op wat je nodig hebt</small><span>›</span></button>
        <button class="verder" onclick="startFit()"><b>Tijdflits · 2 minuten</b><small>Eeuwen, tijdvakken en bronnen, vlot en foutloos${S.fit?` · record ${S.fit.best}`:''}</small><span>›</span></button>
        ${due?`<button class="verder rood" onclick="startOefen({modus:'fouten'})"><b>Herhaal je fouten (${due})</b><small>${zf?zf+' keer "Zeker én fout": die eerst':'Ze komen terug tot je ze 2× goed hebt'}</small><span>›</span></button>`:''}
      </div>
      ${planningKaart()}
      <div class="kaart"><h3 class="kaartkop">Jouw niveautoets</h3>${toets}</div>
      <div class="kaart"><h3 class="kaartkop">Foutenbank</h3><p class="klein" style="margin:0 0 10px">${open?`${open} onderdelen staan nog open${zf?`, waarvan ${zf} "Zeker én fout"`:''}.`:'Je foutenbank is leeg. Netjes!'}</p><button class="knop zacht klein vol" onclick="go('fouten')">Bekijk foutenbank</button></div>
      <div class="kaart"><h3 class="kaartkop">Badges</h3><div class="badges">${BADGES.map(b=>`<span class="${S.badges.includes(b.id)?'':'nee'}" title="${esc(b.naam+': '+b.uit)}">${b.e}</span>`).join('')}</div></div>
    </aside></div></div>${VOET()}`;
},
domein(p){
  const d=DOM[p.dom]; const n=p.niv||S.niv; const subs=SUBDOMEINEN[p.dom]; const b=domB(n,p.dom);
  const todo=subs.map(s=>{ const lds=ldsVan(n,p.dom,s.id); if(!lds.length) return '';
    return `<div class="todo ${p.sub===s.id?'uit':''}"><h4>${esc(s.naam)} <span>${subB(n,p.dom,s.id)}%</span></h4>${lds.map(l=>{ const x=ldS(l.id); const fase=x.tr===0?'Nog niet gestart':x.b>=DREMPEL?'Beheerst':['','Fase 1 · voorbeeld','Fase 2 · invulsom','Fase 3 · zelf doen'][x.tr];
      return `<button class="todoitem" onclick="startOefen({modus:'ld',ld:'${l.id}',niv:${n}})"><span class="vink ${x.b>=DREMPEL?'ja':x.n?'half':''}">${x.b>=DREMPEL?'✓':''}</span><span><b>${esc(l.naam)}</b><small>${fase}${x.n?` · ${Math.round(x.b)}%`:''}${x.hd?` · 📅 herhalen ${wanneerTekst(x.hd)}`:''}</small></span>${S.fb[l.id]&&!S.fb[l.id].opgelost?'<em title="In je foutenbank">!</em>':''}</button>` }).join('')}</div>` }).join('');
  const nivKeuze=`<div class="nivkeuze">${NIVEAUS.map(x=>`<button class="${x.n===n?'aan':''}" ${x.n>S.niv?'disabled':''} onclick="go('domein',{dom:'${p.dom}',niv:${x.n}})">${x.n}</button>`).join('')}</div>`;
  return `<section class="foto paginakop" style="${foto(p.dom)};border-radius:0;min-height:230px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="color:${d.k};display:block;margin-top:10px">Niveau ${n} · ${b}%</span><h1>${esc(d.naam)}</h1></div></section>
   <div class="wrap"><div class="domlayout">
    <div class="kaart wielkaart"><div class="wielkop"><h3 class="kaartkop">Jouw voortgang per onderdeel</h3>${nivKeuze}</div>${wielSvg(p.dom,n)}
      <div class="wiellegenda"><span><i style="background:${d.k}"></i>beheerst (80%+)</span><span><i style="background:${d.k};opacity:.62"></i>op weg (50%+)</span><span><i style="background:${d.k};opacity:.32"></i>gestart</span><span><i style="background:var(--ring-leeg)"></i>nog niet gestart</span></div>
      <p class="zacht klein mid">Binnen is Niveau 1, buiten Niveau 12. Tik op een vakje om dat onderdeel en niveau te bekijken.</p>
      <div class="voet" style="justify-content:center"><button class="knop" style="background:color-mix(in srgb,${d.k} 70%,#000)" onclick="startOefen({modus:'domein',dom:'${p.dom}',niv:${n}})">Oefen ${esc(d.naam.toLowerCase())}${n!==S.niv?' (Niveau '+n+')':''}</button></div></div>
    <aside class="kaart todokaart"><h3 class="kaartkop">To do · Niveau ${n}</h3>${todo||'<p class="zacht">Geen onderdelen op dit niveau.</p>'}</aside>
   </div></div>${VOET()}`;
},
niveaus(){
  return `<section class="foto paginakop" style="${foto('niveaus')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Jouw route</span><h1>Niveau 1 tot en met 12</h1></div></section>
   <div class="wrap"><div class="levels">${NIVEAUS.map(x=>{ const dicht=x.n>S.niv; const b=dicht?0:nivB(x.n); const dip=S.diplomas[x.n];
    return `<div class="levelkaart ${dicht?'dicht':''}"><div class="boven"><span>Niveau ${x.n} · ${esc(x.ref)}</span><span>${dip?'🎓':x.n===S.niv?'📍':dicht?'🔒':''}</span></div><h3>${esc(x.titel)}</h3><p>${esc(x.sub)}</p>
     ${dicht?'':`${DOMEINEN.map(d=>`<div class="minirij"><span>${d.kort}</span>${balk(domB(x.n,d.id),d.k)}<b>${domB(x.n,d.id)}%</b></div>`).join('')}`}
     <div class="onder">${dicht?'<span class="zacht">Haal eerst de toets van het niveau ervoor</span>':`<button class="knop zacht klein" onclick="startOefen({modus:'slim',niv:${x.n}})">Oefen dit niveau</button>`}${dip?`<span class="zacht">${dip.score}%</span>`:''}</div></div>` }).join('')}</div>
   <p class="zacht" style="margin-top:20px">Niveau 1 tot en met 8 horen bij groep 5 tot en met 8: daar leer je de hele tijdlijn met de vijftig canonvensters. Niveau 9 tot en met 12 horen bij klas 1 tot en met 3, met de kenmerkende aspecten. Jouw doel: Niveau ${doelNiveau(S.klas)}.</p></div>${VOET()}`;
},
fouten(){
  const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(b[1].t-a[1].t));
  const opgelost=Object.entries(S.fb).filter(([k,f])=>f.opgelost&&LD[k]).length;
  return `<section class="foto paginakop" style="${foto('fouten')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Foutenbank</span><h1>Fouten zijn er om van te leren</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Elke fout komt hier terug, met een andere opgave van dezelfde soort. Na <b>2 keer achter elkaar goed</b> is hij opgelost. Bij <b>Zeker én fout</b> (je dacht dat je het wist) moet het 3 keer goed. ${opgelost?`Je hebt al ${opgelost} fouten opgelost.`:''}</p>
   ${open.length?`<div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefen({modus:'fouten'})">Herhaal nu (${Math.min(10,open.length)})</button></div>`:''}
   ${open.map(([k,f])=>{ const l=LD[k]; return `<div class="rij"><span class="fbicoon ${f.zf?'zf':''}">${f.zf?'!':'?'}</span><div style="flex:1"><b>${esc(l.naam)}</b><br><small class="zacht">Niveau ${l.niv} · ${DOM[l.dom].naam} · jouw antwoord: ${esc(f.gegeven||'–')} · goed: ${esc(f.juist||'–')} · ${f.rij||0}/${f.nodig} keer goed · terug ${wanneerTekst(f.dueT||Date.now())}</small></div><button class="knop zacht klein" onclick="startOefen({modus:'ld',ld:'${k}',niv:${l.niv}})">Oefen</button></div>` }).join('')||'<p class="zacht">Er staan geen open fouten in je foutenbank.</p>'}
   </div></div>${VOET()}`;
},
klasKiezen(){
  return `<div class="wrap" style="max-width:560px"><div class="kaart"><span class="eyebrow" style="color:var(--knop)">Nieuw in Geschiedenis op Niveau</span><h2 style="margin-top:6px">In welke groep of klas zit je?</h2>
   <p>Geschiedenis op Niveau loopt van groep 5 tot en met klas 3. Kies je groep of klas. Je voortgang blijft gewoon bewaard.</p>${klasSelect('kKlas',S.klas)}
   <div class="voet"><button class="knop vol" onclick="kiesKlas()">Opslaan</button></div></div></div>`;
},
account(){
  return `<div class="wrap smal"><h1>Account</h1><div class="kaart">
   ${S.gezin?`<p><b>${esc(S.naam)}</b> · ${esc(S.klas)} · thuis met ouderaccount</p>
   <p class="klein zacht">Naam en groep past je ouder aan in <a href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">het ouderportaal</a>.${S.toegang&&S.toegang.tot?' Abonnement loopt tot '+datumKort(S.toegang.tot)+'.':''}</p>`:
   `<p><b>${esc(S.naam)}</b> · ${esc(S.klas)} · <a href="#" onclick="go('klasKiezen');return false">groep of klas wijzigen</a></p>
   <p class="zacht" style="margin-bottom:2px">Leerling-ID</p><div class="code">${esc(S.id||'–')}</div>
   <p class="zacht" style="margin-bottom:2px">Herstelcode</p><div class="code">${esc(S.code||'–')}</div>`}
   <p>${syncLabel()}</p>${syncStatus==='fout'&&syncFout?`<p class="klein zacht">Reden: ${esc(syncFout)}</p>`:''}
   <div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="sync().then(()=>{ go('account'); if(syncStatus==='fout') melding('Opslaan lukte niet: '+esc(syncFout),9000) })">Nu opslaan</button><button class="knop zacht" onclick="zetRustig(!S.rustig)">${S.rustig?'Rustige modus uitzetten':'Rustige modus aanzetten'}</button><button class="knop zacht" onclick="zetRegelkaart(!S.regelkaart)">${S.regelkaart?'Regelkaart uitzetten':'Regelkaart als hulpmiddel'}</button><button class="knop zacht" onclick="go('instapIntro')">Instaptoets opnieuw</button><button class="knop zacht" onclick="document.body.classList.toggle('th-nacht');S.th=document.body.classList.contains('th-nacht')?'nacht':'';bewaar(false)">Donker thema</button><button class="knop rand" onclick="uitloggen()">Uitloggen</button></div></div>${installLink()}</div>`;
},
quiz(){ return quizHtml() },
uitslag(p){ return p.html },
};

// ===================================================================
// Oefensessies, instaptoets en taaltoets (één quizscherm)
// ===================================================================
let SES=null;
function startOefen(ctx){
  ctx=Object.assign({niv:ctx.niv||S.niv},ctx);
  const titel = ctx.opdracht?'Opdracht van je docent': ctx.modus==='fouten'?'Herhaal je fouten': ctx.modus==='herhaal'?'Herhaalmomenten': ctx.modus==='ld'?LD[ctx.ld].naam : ctx.modus==='tijdvak'?'Tijdvak '+ctx.tv+': '+TV(ctx.tv).naam : ctx.modus==='regio'?REGIO[ctx.regio].naam : ctx.modus==='sub'?subVan(ctx.dom,ctx.sub).naam : ctx.modus==='domein'?DOM[ctx.dom].naam : 'Slim oefenen';
  SES={soort:'oefen',ctx,titel,n:ctx.modus==='fouten'?Math.min(10,Math.max(1,fbOpen().length)):ctx.modus==='herhaal'?Math.min(10,Math.max(1,herhaalNu())):ctx.n||10,i:0,res:[],recent:[],start:{b:DOMEINEN.map(d=>domB(ctx.niv,d.id)),ld:{}}};
  volgendeItem();
}
function volgendeItem(){
  if(SES.i>=SES.n) return eindeSessie();
  let it;
  if(SES.soort==='oefen'){ it=volgende(Object.assign({},SES.ctx,{recent:SES.recent})); if(!it) return eindeSessie() }
  else if(SES.soort==='instap') it=SES.blok[SES.bi];
  else it=SES.items[SES.i];
  toonItem(it);
}
function toonItem(it){ Q={it,keuze:null,klaar:false,start:Date.now()}; oefenActief=true; go('quiz') }
function quizHtml(){
  const it=Q.it, ld=LD[it.ld], d=DOM[it.dom];
  const dots = `<div class="voortgang">${Array.from({length:SES.n},(_,i)=>`<i class="${i<SES.res.length?(SES.res[i]?'g':'f'):i===SES.i?'nu':''}"></i>`).join('')}</div>`;
  const label = it.bron==='spiegel'?'Spiegelvraag · zelfde regel, andere opgave':it.bron==='herhaal'?'Uit je foutenbank':it.bron==='onderhoud'?'Herhaalmoment · haal op wat je al kon':TREDE_LABEL[it.vorm];
  const fase = SES.soort==='oefen'&&it.bron!=='spiegel'&&it.bron!=='herhaal'&&it.bron!=='onderhoud'?(it.trede===1?'Fase 1':it.trede===2?'Fase 2':'Fase 3'):'';
  const tk = regelkaartKnop(it);
  const knoppen = (it.vorm==='faded1'||it.vorm==='v3') ? `<button class="knop" id="kCheck" onclick="indienen(null)">Controleer</button>`
     : `<button class="knop zekerknop" onclick="indienen(true)" title="Ik weet het zeker"><b>!</b> Zeker</button><button class="knop gokknop" onclick="indienen(false)" title="Ik gok"><b>?</b> Gok</button>`;
  return `<div class="wrap" id="qz"><div class="top"><button class="terug" onclick="stopSessie()">← Stoppen</button><h1>${esc(SES.titel)}</h1>${SES.soort==='instap'?`<span class="chip">Niveau ${it.niv}</span>`:''}${SES.soort==='toets'?`<span class="chip">Vraag ${SES.i+1} van ${SES.n}</span>`:''}</div>${dots}
   <div class="kaart" style="--k:${d.k}"><div class="qkop"><span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(subVan(it.dom,it.sub).naam)}</span><span class="zacht klein">${esc(label)}${fase?' · '+fase:''}</span><button class="rmknop" onclick="voorlezen()" title="Lees de opgave voor">🔊 Lees voor</button>${tk}</div>
   <div id="qbody">${modelSteun(it)}${itemHtml(it)}</div>
   <div id="modelpaneel" class="modelpaneel" hidden></div>
   <div id="qfb"></div>
   <div class="voet" id="qknoppen">${knoppen}</div></div></div><div id="rekenmachine" hidden></div>`;
}
function naRender(){
  if(Q&&!Q.t0) Q.t0=Date.now();
  try{ woordenMarkeren($('#qbody')) }catch(e){}
  if(Q.it.dictee&&!Q.dicteeGehad){ Q.dicteeGehad=true; setTimeout(spreekDictee,400) }
  const a=$('#antw'); if(a&&!('ontouchstart' in window)) a.focus();
  $$('#qbody input').forEach(x=>x.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); enterGedrukt() } }));
  if(Q.it.vorm==='v3') $('#kCheck').textContent='Verder';
  if(!rendertGoed()) return opgaveOverslaan(); _overslaan=0;
}
// Vangnet: rendert een opgave niet goed (lege kolom, onzichtbare knoppen, NaN in de tekst),
// dan krijgt de leerling een vervangende opgave in plaats van vast te lopen.
let _overslaan=0;
function rendertGoed(){
  try{ const it=Q.it, b=$('#qbody'); if(!b) return false;
    const zicht=e=>!!e&&e.getClientRects().length>0&&e.offsetWidth>0&&e.offsetHeight>0;
    if(/undefined|NaN|\[object Object\]/.test(b.textContent)) return false;
    if(it.vorm==='tik'){ const k=$$('#qbody .tikwoord'); return k.length===it.tik.woorden.length&&k.every(zicht) }
    if(it.vorm==='koppel'){ const k=$$('#qbody .kp'); return k.length===2*it.paren.length&&k.every(zicht) }
    if(it.vorm==='mc'||it.vorm==='faded1'){ const o=$$('#qbody .optie'); return o.length>=2&&o.every(zicht) }
    if(it.vorm==='open'||it.vorm==='faded2'){ const i=$$('#qbody input'); return !i.length||i.some(zicht) }
    return true }catch(e){ return true }
}
function opgaveOverslaan(){
  const it=Q.it; _overslaan++;
  try{ if(typeof SJ!=='undefined'&&SJ.blok&&!SJ.blok.includes(it.ld+'|'+it.vorm)) SJ.blok.push(it.ld+'|'+it.vorm) }catch(e){}
  try{ event({t:'item',sj:it.ld+'|'+it.vorm,ld:it.ld,vorm:it.vorm,niv:it.niv,skip:true,render:false}) }catch(e){}
  if(_overslaan>5){ _overslaan=0; melding('Deze opgave kon niet worden getoond. Probeer het zo nog eens.'); return go('home') }
  if(SES.soort==='oefen') return setTimeout(volgendeItem,0);
  // instap of toets: vervang door een opgave van hetzelfde niveau (liefst hetzelfde domein), open of meerkeuze
  const zelfde=LDS.filter(l=>l.niv===it.niv&&l.id!==it.ld&&l.dom===it.dom), kand=zelfde.length?zelfde:LDS.filter(l=>l.niv===it.niv&&l.id!==it.ld);
  let nieuw=null; for(const l of shuffle(kand)){ try{ nieuw=maakItem(l.id,{trede:3,vorm:l.antw?'open':'mc',bron:it.bron}); break }catch(e){} }
  if(!nieuw){ melding('Deze opgave kon niet worden getoond.'); return go('home') }
  if(SES.soort==='instap') SES.blok[SES.bi]=nieuw; else if(SES.items) SES.items[SES.i]=nieuw;
  setTimeout(()=>toonItem(nieuw),0);
}
// Enter is geen keuze: de leerling kiest zelf Zeker of Gok (anders klopt "Zeker én fout" niet)
function enterGedrukt(){
  if(!Q||Q.klaar) return; if(Q.it.vorm==='faded1'||Q.it.vorm==='v3') return indienen(null);
  const k=$$('.zekerknop,.gokknop'); k.forEach(b=>{ b.classList.toggle('pols',false); void b.offsetWidth; b.classList.add('pols') }); if(k[0]) k[0].focus();
  melding('Kies <b>! Zeker</b> of <b>? Gok</b>.',2500);
}
function stopSessie(){
  if(SES&&SES.soort==='toets'&&!confirm('Wil je stoppen met de toets? Je antwoorden tellen dan niet.')) return;
  if(SES&&SES.soort==='instap'&&!confirm('Wil je stoppen met de instaptoets? Je kunt hem later opnieuw starten.')) return;
  try{ if(Q&&!Q.klaar&&Q.it&&Q.t0&&Date.now()-Q.t0>15000) itemEvent(Q.it,{},true) }catch(e){}   // gestopt midden in een opgave = overgeslagen
  bewaar(); go(S.niv?'home':'instapIntro');
}

function indienen(zeker){
  if(!Q||Q.klaar) return;
  const it=Q.it;
  if(it.vorm==='v3') return v3Stap();
  if(!heeftAntwoord()){ melding('Vul eerst je antwoord in.'); return }
  Q.klaar=true; const res=nakijk(); res.zeker=zeker; Q.res=res;
  if(Q.hint){ res.metHint=true; res.zeker1=Q.hint.zeker }
  // Hintladder (oefenen, open vraag): bij de eerste fout eerst een hint en nog één poging, pas daarna de uitwerking.
  if(!res.goed&&!Q.hint&&hintMogelijk(it)) return toonHint(it,res);
  $$('#qbody input,#qbody select,#qbody textarea').forEach(x=>x.disabled=true);
  if(it.vorm==='sab'&&res.goed) S.sabGoed=(S.sabGoed||0)+1;
  if(!Q.hint) try{ itemEvent(it,res) }catch(e){}
  if(SES.soort==='instap') return instapAntwoord(res);
  if(SES.soort==='toets'){ SES.res.push(res.goed); SES.antw.push({it,res}); SES.i++; return volgendeItem() }
  // oefenen: verwerken + feedback
  onthoudBegin(it); verwerk(it,res);
  if(it.bron!=='spiegel'){ SES.res.push(res.goed); SES.recent.push(it.ld) }
  toonFeedback(it,res);
}
// ---------- hintladder ----------
// Stap 1: een hint (de denkfout die bij het antwoord past, of de eerste stap van de uitwerking zonder uitkomst) en nog één
// poging. Stap 2 (weer fout): de gewone feedback met model en uitwerking. Goed na een hint telt als invulsom en de
// opgave komt terug in de foutenbank. De itemanalyse gebruikt alleen de eerste poging.
function hintMogelijk(it){ const ld=LD[it.ld]; return SES&&SES.soort==='oefen'&&it.vorm==='open'&&it.trede===3&&it.bron!=='spiegel'&&!!ld.stappen }
function hintTekst(it,res){
  const ld=LD[it.ld];
  if(res.fb&&res.mis&&res.mis!=='eenheid') return `<p><b>Je antwoord past bij een bekende denkfout.</b> ${res.fb}</p>`;
  if(res.fb) return `<p>${res.fb}</p>`;
  let st=[]; try{ st=ld.stappen(it.v) }catch(e){}
  const eerste=st.find(x=>x&&x[0]); if(!eerste) return '';
  return `<p><b>Hint · begin zo:</b> ${String(eerste[0]).replace(/\{\?\}/,'…')}</p>`;
}
function toonHint(it,res){
  try{ itemEvent(it,res) }catch(e){}
  Q.hint={zeker:res.zeker,gegeven:res.gegeven}; Q.klaar=false;
  const h=hintTekst(it,res)||'<p>Lees de vraag nog eens rustig. Welke regel hoort hierbij?</p>';
  $('#qfb').innerHTML=`<div class="fb hint" role="status"><b>Nog niet goed. Probeer het nog één keer.</b>${h}</div>`;
  const a=$('#antw'); if(a){ a.value=''; a.focus() }
  try{ woordenMarkeren($('#qfb')) }catch(e){}
}
function toonFeedback(it,res){
  const fb=$('#qfb'), kn=$('#qknoppen');
  if(res.goed){
    const extra = res.metHint?'Goed! Met de hint lukte het. Deze opgave komt later nog eens terug, dan zonder hint.': it.bron==='spiegel'?'Het kwartje is gevallen. 👍': it.vorm==='faded1'?'Precies. Nu ga je het zelf proberen.': res.zeker===false?'Goed! Je gokte, maar het klopte. Volgende keer durf je vast "Zeker".':it.niv<=4?['Goed zo! ⭐','Knap gedaan! 🌟','Top, helemaal goed! ⭐'][Math.floor(Math.random()*3)]:'Goed!';
    fb.innerHTML=`<div class="fb goed"><b>${extra}</b>${res.fb&&(it.vorm==='sab'||res.spelling)?`<p>${res.fb}</p>`:''}${res.hints?`<p>${res.hints===1?'⭐⭐⭐ Geraden met maar één hint!':res.hints===2?'⭐⭐ Geraden met twee hints.':'⭐ Geraden met alle hints.'}</p>`:''}${LD[it.ld].goedUitleg&&it.vorm!=='sab'?`<p class="klein">${LD[it.ld].goedUitleg(it.v)}</p>`:''}${herhaalInfo(it,res)}${uitwerkingHtml(it)?`<details><summary>Bekijk de uitwerking</summary>${uitwerkingHtml(it)}</details>`:''}</div>`;
    kn.innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`;
  } else {
    const zf=res.zeker===true?`<p class="zf">Je was zeker, maar het was fout. Juist deze vraag komt extra vaak terug.</p>`:'';
    fb.innerHTML=`<div class="fb fout"><b>Nog niet goed.</b>${res.fb?`<p>${res.fb}</p>`:''}${!['sab','faded1','koppel','volgorde'].includes(it.vorm)&&res.juist?`<p>Het goede antwoord is <b>${esc(res.juist)}</b>.</p>`:''}${LD[it.ld].goedUitleg&&it.vorm!=='sab'?`<p>${LD[it.ld].goedUitleg(it.v)}</p>`:''}${zf}${herhaalInfo(it,res)}</div>
      <div class="anders"><span class="eyebrow" style="color:var(--knop)">Andere uitleg</span>${andersHtml(it)}${uitwerkingHtml(it)?`<details ${it.vorm==='faded1'?'':'open'}><summary>Uitwerking stap voor stap</summary>${uitwerkingHtml(it)}</details>`:''}</div>`;
    const spiegel = it.bron!=='spiegel' && it.vorm!=='faded1';
    kn.innerHTML = spiegel?`<button class="knop" onclick="naarSpiegel()">Probeer een spiegelvraag →</button>`:`<button class="knop" onclick="naVraag()">Volgende →</button>`;
    if(it.bron==='spiegel') fb.insertAdjacentHTML('beforeend','<p class="zacht klein">Geen zorgen: je oefent dit onderdeel straks nog eens met tussenstappen.</p>');
  }
  try{ meldKnop(it,res) }catch(e){}
  try{ woordenMarkeren(fb) }catch(e){}
  fb.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function naarSpiegel(){ const vorig=Q.it; const sp=spiegelVan(vorig); Q={it:sp,keuze:null,klaar:false,vorigeFout:vorig.key}; go('quiz') }
function naVraag(){
  SES.i=SES.res.length;
  if(checkVastgelopen()) melding('Dit gaat nog lastig. Bij een paar onderdelen krijg je weer eerst een uitgewerkt voorbeeld.',5000);
  if(checkNiveauOmlaag()){ S.omlaagMelding=true; bewaar(); melding('We gaan een niveau terug om de basis sterker te maken.',5000); return go('home') }
  volgendeItem();
}
function eindeSessie(){
  oefenActief=false; planSync(800,true); try{ opdrachtBijwerken() }catch(e){} const g=SES.res.filter(x=>x).length, n=SES.res.length; const niv=SES.ctx.niv;
  const nu=DOMEINEN.map(d=>domB(niv,d.id));
  const rijen=DOMEINEN.map((d,i)=>{ const v=SES.start.b[i], w=nu[i]; return w!==v?`<div class="minirij"><span>${d.kort}</span>${balk(w,d.k)}<b>${w}%</b><small class="${w>v?'plus':'min'}">${w>v?'+':''}${w-v}</small></div>`:'' }).join('');
  const open=toetsOpen(S.niv);
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><div class="groot">${g/n>=.8?'🚀':g/n>=.5?'💪':'🧠'}</div><h2 style="margin-top:0">${g} van de ${n} goed</h2>
    <p class="zacht">${g/n>=.8?'Sterk gewerkt!':g/n>=.5?'Goed bezig. De fouten komen later terug in je foutenbank.':'Lastige ronde. Juist hiervan leer je het meest: je fouten komen terug met uitleg.'}</p>
    ${rijen?`<div style="text-align:left;margin:18px 0">${rijen}</div>`:''}
    ${ditKunJeNuHtml()}
    ${open?`<div class="kaart melden"><b>Alle domeinen staan op 80% of meer.</b> Je mag de niveautoets van Niveau ${S.niv} maken.</div>`:''}
    <div class="voet" style="justify-content:center"><button class="knop zacht" onclick="go('home')">Naar dashboard</button>${open?`<button class="knop" onclick="go('toetsIntro',{niv:${S.niv}})">Naar de niveautoets</button>`:`<button class="knop" onclick="startOefen(SES.ctx)">Nog een ronde</button>`}</div></div></div>`});
}

// ---------- drie antwoorden vergelijken ----------
function v3Stap(){
  const it=Q.it; Q.v3fase=(Q.v3fase||0)+1;
  if(Q.v3fase===1){
    if(($('#eigen').value||'').trim().length<5){ Q.v3fase=0; melding('Schrijf eerst kort je eigen aanpak op.'); return }
    $('#eigen').disabled=true; const a=[it.v3.goed,it.v3.bijna,it.v3.fout];
    $('#v3deel2').hidden=false; $('#v3deel2').innerHTML=`<label class="label">Stap 2 · Beoordeel deze drie antwoorden</label>${it.v3volg.map((k,j)=>`<div class="v3ant"><p>${a[k]}</p><div class="segment" data-j="${j}">${['Goed','Bijna goed','Fout'].map((t,x)=>`<button onclick="kiesV3(${j},${x})" data-x="${x}">${t}</button>`).join('')}</div></div>`).join('')}`;
    $('#kCheck').textContent='Controleer'; return;
  }
  if(Q.v3fase===2){
    Q.v3k=Q.v3k||{}; if(Object.keys(Q.v3k).length<3){ Q.v3fase=1; melding('Beoordeel alle drie de antwoorden.'); return }
    const goed=it.v3volg.every((k,j)=>Q.v3k[j]===k);
    $$('.segment').forEach(s=>{ const j=+s.dataset.j; $$('button',s).forEach(b=>{ const x=+b.dataset.x; if(x===it.v3volg[j]) b.classList.add('goed'); else if(x===Q.v3k[j]) b.classList.add('fout'); b.disabled=true }) });
    Q.v3goed=goed;
    $('#qfb').innerHTML=`<div class="fb ${goed?'goed':'fout'}"><b>${goed?'Je hebt alle drie goed beoordeeld.':'Niet alle beoordelingen kloppen. Kijk naar de groene vakjes.'}</b><p><b>Kijkwijzer</b></p><ul>${it.v3.kijkwijzer.map(k=>`<li>${k}</li>`).join('')}</ul></div>
      <label class="label">Stap 3 · Vergelijk met jouw aanpak. Hoe was die?</label><div class="segment" id="zelf">${['Goed','Bijna goed','Nog niet goed'].map((t,x)=>`<button onclick="Q.zelf=${x};$$('#zelf button').forEach((b,i)=>b.classList.toggle('kies',i===${x}))">${t}</button>`).join('')}</div>`;
    $('#kCheck').textContent='Afronden'; return;
  }
  if(Q.zelf==null){ Q.v3fase=2; melding('Kies hoe jouw eigen aanpak was.'); return }
  Q.klaar=true; const res={goed:Q.v3goed,zeker:null,gegeven:'Eigen aanpak: '+['goed','bijna','nog niet'][Q.zelf]+' · '+($('#eigen').value||'').slice(0,120),juist:'',mis:''};
  try{ itemEvent(it,res) }catch(e){}
  if(SES.soort==='toets'){ SES.res.push(res.goed); SES.antw.push({it,res}); SES.i++; return volgendeItem() }
  onthoudBegin(it); verwerk(it,res); SES.res.push(res.goed); SES.recent.push(it.ld);
  $('#qknoppen').innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`;
}
function kiesV3(j,x){ Q.v3k=Q.v3k||{}; Q.v3k[j]=x; $$(`.segment[data-j="${j}"] button`).forEach(b=>b.classList.toggle('kies',+b.dataset.x===x)) }

// ---------- opstart ----------
function start(){
  laad();
  if(S&&S.th==='nacht') document.body.classList.add('th-nacht');
  if(S&&S.rustig) document.body.classList.add('rustig');
  if(location.hash==='#docent') return go('docentLogin');
  if(GEZIN_KOPPEL&&GEZIN.url) return go('gezinKoppel');
  if(location.hash==='#installeren') return go('installeren');
  if(location.hash==='#opstap') return go('opstap');   // Op stap: stadsopdrachten voor ouders, zonder account
  if(!S||!S.naam) return go(location.hash==='#inloggen'?'inloggen':'welkom');
  if(!KLASSEN.includes(S.klas)) return go('klasKiezen');
  if(!S.niv) return go('instapIntro');
  go('home'); planSync(1500); setTimeout(()=>{ try{ haalSjablonen() }catch(e){} },2500);
}

// Rustige modus (dyslexie, prikkelgevoelig): meer ruimte, rustiger beeld, geen bewegingen, 50% extra tijd bij oefentoetsen.
function zetRustig(aan){ S.rustig=aan; bewaar(false); document.body.classList.toggle('rustig',aan); melding(aan?'Rustige modus staat aan.':'Rustige modus staat uit.'); if(scherm==='account') go('account') }

// ===== Thuis met ouderaccount (ouderabonnement) =====
// De ouder maakt in het ouderportaal een koppelcode. Op het apparaat van het kind vult het kind (of de ouder) die code in,
// of opent de link …/?koppel=ABCD-EFGH. Daarna slaat de app de voortgang op in de ouderomgeving (Supabase, EU) in plaats
// van in de Google Sheet. Het kind heeft geen e-mailadres of wachtwoord nodig.
// GEZIN.url = de ouderomgeving (Supabase-project Op Niveau, EU). Leeg maken = in de app niets meer van te zien.
const GEZIN = { url:(typeof window!=='undefined'&&window.GEZIN_URL)||'https://pgdnappzbdlukhtjpkhk.supabase.co', portaal:'https://taalenrekenenopniveau.nl/account.html' };
const GEZIN_APP = 'geschiedenis';   // functie app?app=geschiedenis in de ouderomgeving (geen eigen Google-server nodig)
const gezinUrl = ()=>GEZIN.url?GEZIN.url.replace(/\/$/,'')+'/functions/v1/app?app='+GEZIN_APP:'';
const GEZIN_KOPPEL = (()=>{ try{ return (new URLSearchParams(location.search).get('koppel')||'').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,12) }catch(e){ return '' } })();
// Mag dit kind nu oefenen? De server stuurt bij elke opslag mee tot wanneer het abonnement loopt (inclusief coulance).
function gezinToegang(){ if(!S||!S.gezin) return true; const t=S.toegang; if(!t) return true; return t.ok!==false&&(!t.tot||Date.now()<t.tot) }
function gezinBlok(naam){ return S&&S.gezin&&!gezinToegang()&&!['gezinGesloten','account','welkom','inloggen','gezinKoppel','docentLogin'].includes(naam)?'gezinGesloten':naam }
// na elke opslag: de server meldt de stand van het abonnement
function gezinStand(t){ if(!S||!S.gezin||!t) return; const was=gezinToegang(); S.toegang={ok:!!t.ok,tot:t.tot||0,status:t.status||''}; try{ localStorage.setItem(KEY,JSON.stringify(S)) }catch(e){}
  if(was&&!gezinToegang()&&scherm!=='quiz') go('gezinGesloten'); else if(!was&&gezinToegang()&&scherm==='gezinGesloten') go(S.niv?'home':'instapIntro') }
async function gezinStart(){
  const code=$('#gzCode').value.trim();
  if(code.replace(/[^A-Za-z0-9]/g,'').length!==8){ melding('Een koppelcode heeft 8 tekens, bijvoorbeeld ABCD-EFGH.'); return }
  if(S&&S.id&&!S.gezin&&!S.demo&&!confirm('Op dit apparaat staat al een account van '+S.naam+'. Dat wordt vervangen door het account van je ouder. Doorgaan?')) return;
  const btn=$('#gzStart'); btn.disabled=true; btn.textContent='Bezig…';
  try{ const url=gezinUrl(), j=await api('koppel',{code},url);
    S=j.staat?Object.assign(nieuweStaat(),migreer(j.staat)):nieuweStaat();
    Object.assign(S,{id:j.id,code:j.code,naam:j.naam,klas:j.klas,srv:url,gezin:true,toegang:j.toegang?{ok:!!j.toegang.ok,tot:j.toegang.tot||0}:null});
    try{ localStorage.removeItem(SYNC_KEY); localStorage.removeItem(OUTBOX) }catch(e){}
    bewaar(false); try{ history.replaceState(null,'',location.pathname) }catch(e){}
    melding((j.staat?'Welkom terug, ':'Welkom, ')+esc(j.naam)+'!'); go(S.niv?'home':'instapIntro'); planSync(1500,true);
  }catch(e){ btn.disabled=false; btn.textContent='Koppelen'; melding(esc(e.message),6000) }
}
Object.assign(SCHERMEN,{
gezinKoppel(){
  return `<div class="wrap" style="max-width:600px"><div class="kaart">
   <span class="eyebrow" style="color:var(--knop)">Thuis met ouderaccount</span><h2 style="margin-top:6px">Koppel dit apparaat</h2>
   <p>Je ouder of verzorger maakt in het ouderportaal een koppelcode voor jou. Vul die hier in.</p>
   <label class="label">Koppelcode</label><input type="text" id="gzCode" autocapitalize="characters" autocomplete="off" placeholder="ABCD-EFGH" maxlength="12" value="${esc(GEZIN_KOPPEL)}">
   <div class="voet"><button class="knop vol" id="gzStart" onclick="gezinStart()">Koppelen</button></div>
   <p class="klein zacht">Nog geen code? Je ouder maakt die op <a href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">het ouderportaal</a>. Een code werkt één keer en 15 minuten lang.</p></div>
   <p class="mid"><a href="#" onclick="go('inloggen');return false">Terug</a></p></div>${VOET()}`;
},
gezinGesloten(){
  const st=(S&&S.toegang&&S.toegang.status)||'';
  return `<div class="wrap" style="max-width:600px"><div class="kaart mid"><div class="groot">⏸️</div>
   <h2 style="margin-top:0">Even pauze</h2>
   <p>${st==='opgezegd'||st==='beeindigd'?'Het abonnement is gestopt.':'Het abonnement loopt op dit moment niet.'} Je voortgang is veilig bewaard. Vraag je ouder of verzorger om in het ouderportaal te kijken.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="sync().then(()=>{ if(gezinToegang()) go(S.niv?'home':'instapIntro'); else melding('Het abonnement loopt nog niet weer.') })">Opnieuw proberen</button>
   <a class="knop zacht" href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">Ouderportaal</a></div></div></div>${VOET()}`;
},
});

// © 2026 Op Niveau · De app installeren: op de iPad (Safari: Zet op beginscherm), Chromebook, Android en computer.
// Zelfde bestand in Rekenen op Niveau en Taal op Niveau. Geen tracking: alleen een vlag op het apparaat.
const INST={prompt:null,klaar:false};
const INST_APP=(document.querySelector('meta[name="apple-mobile-web-app-title"]')||{}).content||document.title;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); INST.prompt=e; if(typeof scherm!=='undefined'&&scherm==='installeren') go('installeren') });
window.addEventListener('appinstalled',()=>{ INST.prompt=null; INST.klaar=true; if(typeof scherm!=='undefined'&&scherm==='installeren') go('installeren') });
// Geopend vanuit de Google Play-app (Trusted Web Activity start met ?bron=play): onthouden op dit apparaat,
// zodat de app daar geen betaalscherm toont (Google Play staat betalen buiten Play om niet toe).
(function(){ try{ const b=new URLSearchParams(location.search).get('bron'); if(b==='play') localStorage.setItem('opniveau-bron','play'); if(b==='web') localStorage.removeItem('opniveau-bron') }catch(e){} })();
function inStoreApp(){ try{ return localStorage.getItem('opniveau-bron')==='play'||/^android-app:\/\//.test(document.referrer) }catch(e){ return false } }
function alsApp(){ return INST.klaar||inStoreApp()||navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches) }
function apparaat(){
  const ua=navigator.userAgent||'';
  const ios=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);   // iPadOS doet zich voor als Mac
  if(ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)?'ios-ander':'ios';
  if(/CrOS/.test(ua)) return 'chromebook';
  if(/Android/.test(ua)) return 'android';
  return 'computer';
}
async function installeerNu(){
  if(!INST.prompt) return go('installeren');
  INST.prompt.prompt(); const k=await INST.prompt.userChoice.catch(()=>({})); INST.prompt=null;
  if(k&&k.outcome==='accepted'){ INST.klaar=true; melding(INST_APP+' staat nu bij je apps.') }
  go('installeren');
}
// korte link voor het welkomstscherm, het pilotscherm en Account (niet tonen als de app al geïnstalleerd is)
function installLink(){
  if(alsApp()) return '';
  const a=apparaat(), w=a==='ios'||a==='ios-ander'?'op je iPad of iPhone':a==='chromebook'?'op je Chromebook':a==='android'?'op je tablet of telefoon':'op je apparaat';
  return `<p class="zacht mid klein" style="margin-top:22px">📲 <a href="#" onclick="go('installeren');return false">Zet ${esc(INST_APP)} als app ${w}</a></p>`;
}
const INST_DEEL=`<svg viewBox="0 0 24 24" width="22" height="22" aria-label="deel-icoon" style="vertical-align:-5px"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H6v9h12v-9h-2" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linejoin="round"/></svg>`;
const INST_PLUS=`<svg viewBox="0 0 24 24" width="22" height="22" aria-label="plus-icoon" style="vertical-align:-5px"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const INST_STAPPEN={
  ios:['iPad of iPhone (Safari)',[
    `Open deze pagina in <b>Safari</b>.`,
    `Tik op het deel-icoon ${INST_DEEL} (op de iPad rechtsboven, op de iPhone onderin). Zie je het niet? Tik dan eerst op de drie puntjes ⋯ naast het adres.`,
    `Scroll omlaag en kies <b>Zet op beginscherm</b> ${INST_PLUS}.`,
    `Laat de naam staan en tik op <b>Voeg toe</b>. Het icoon van ${'{APP}'} staat nu tussen je apps en opent zonder adresbalk.`]],
  'ios-ander':['iPad of iPhone (Chrome, Edge of Firefox)',[
    `Tik op het deel-icoon ${INST_DEEL} in de adresbalk of in het menu.`,
    `Kies <b>Zet op beginscherm</b> ${INST_PLUS}. Staat het er niet tussen? Open de pagina dan in <b>Safari</b> en volg de stappen voor Safari.`,
    `Tik op <b>Voeg toe</b>.`]],
  chromebook:['Chromebook',[
    `Klik rechts in de adresbalk op het installeer-icoon (een scherm met een pijltje), of open het menu ⋮ en kies <b>Casten, opslaan en delen › Pagina installeren</b> (soms heet het <b>App installeren</b>).`,
    `Klik op <b>Installeren</b>. ${'{APP}'} staat nu in je lijst met apps en kun je vastzetten op de plank.`,
    `Lukt het niet? Op een Chromebook van school kan de beheerder installeren hebben uitgezet. Je kunt de app gewoon in Chrome gebruiken.`]],
  android:['Android-tablet of telefoon',[
    `Open deze pagina in <b>Chrome</b>.`,
    `Tik op het menu ⋮ rechtsboven en kies <b>App installeren</b> of <b>Toevoegen aan startscherm</b>.`,
    `Tik op <b>Installeren</b>. ${'{APP}'} staat nu tussen je apps.`]],
  computer:['Computer (Chrome of Edge)',[
    `Klik rechts in de adresbalk op het installeer-icoon, of open het menu en kies <b>App installeren</b> (Edge: <b>Apps › Deze site als app installeren</b>).`,
    `Klik op <b>Installeren</b>. Op een Mac met Safari: kies <b>Archief › Voeg toe aan Dock</b>.`]],
};
function instKaart(k,open){
  const [titel,stappen]=INST_STAPPEN[k];
  const lijst=`<ol class="inststappen">${stappen.map(s=>`<li>${s.split('{APP}').join(esc(INST_APP))}</li>`).join('')}</ol>`;
  return open?`<div class="kaart"><h2 style="margin-top:0">${titel}</h2>${lijst}</div>`:`<details class="kaart"><summary><b>${titel}</b></summary>${lijst}</details>`;
}
SCHERMEN.installeren=function(){
  const a=apparaat(), terug=S&&S.naam?'account':(typeof SCHOOL!=='undefined'&&SCHOOL?'pilotWelkom':'welkom');
  const kop=alsApp()?`<div class="kaart"><h2 style="margin-top:0">✓ ${esc(INST_APP)} staat als app op dit apparaat</h2><p style="margin:0">Je kunt hem openen via het icoon tussen je apps. Je voortgang blijft gewoon bewaard.</p></div>`
    :INST.prompt?`<div class="kaart mid"><h2 style="margin-top:0">Installeren met één klik</h2><p>Dit apparaat kan ${esc(INST_APP)} direct installeren.</p><div class="voet" style="justify-content:center"><button class="knop" onclick="installeerNu()">Installeer ${esc(INST_APP)}</button></div></div>`
    :instKaart(a,true);
  const rest=Object.keys(INST_STAPPEN).filter(k=>k!==a||alsApp()||INST.prompt);
  return `<div class="wrap smal"><div class="top"><button class="terug" onclick="go('${terug}')">← Terug</button><h1>Als app gebruiken</h1></div>
   <p class="zacht">Je hebt geen App Store of Play Store nodig. Zet ${esc(INST_APP)} op je beginscherm: dan opent hij met één tik, zonder adresbalk, en werkt hij ook als het internet even weg is.</p>
   ${kop}<h3 style="margin:22px 0 8px">Ander apparaat?</h3>${rest.map(k=>instKaart(k,false)).join('')}
   <p class="zacht klein" style="margin-top:18px"><b>Let op bij de iPad:</b> de app op je beginscherm heeft een eigen geheugen, los van Safari. Open de app na het installeren en log één keer in met je inlogcode van school, of met je leerling-ID en herstelcode. Je voortgang staat op de server en komt dan terug.</p></div>${VOET()}`;
};

// ===== Groep 3 t/m 6 (niveau 1–4): eerst tikken, dan zelf schrijven; voorlezen op niveau 1–2 =====
// Opbouw per leerdoel:  'tik'   – de eerste opgaven zijn meerkeuze (grote tegels om op te tikken), als het leerdoel dat heeft
//                       'typen' – daarna zelf schrijven (open vraag)
// Op niveau 1–2 wordt de opdracht vanzelf voorgelezen (uit te zetten). Bij leesopgaven (domein Lezen) niet: daar is het lezen
// zelf de oefening. Bij een dictee hoort de leerling het woord, en ziet hij het niet.
function invoerStap(ld){
  if(!ld||ld.niv>4||typeof S==='undefined'||!S||!S.ld) return 'typen';
  const x=S.ld[ld.id]||{n:0,b:0};
  if(x.n<3) return 'tik';
  return 'typen';
}
const autoLezen = () => !!(S&&S.autoLees!==false);
function zetAutoLezen(aan){ S.autoLees=aan; bewaar(false); const b=$('#autoLeesKnop'); if(b){ b.textContent=aan?'🔊 Voorlezen: aan':'🔈 Voorlezen: uit'; b.classList.toggle('aan',aan) } if(!aan) try{ stopVoorlezen() }catch(e){} }

const _naRenderJong=naRender;
naRender=function(){
  _naRenderJong();
  try{
    const it=Q&&Q.it; if(!it||it.niv>4) return;
    { const k=$('.qkop'); if(k&&!$('#tempoKnop')) k.insertAdjacentHTML('beforeend',`<button class="rmknop ${leesLangzaam()?'aan':''}" id="tempoKnop" onclick="zetLeesLangzaam(!leesLangzaam())" title="Voorlezen nog langzamer of gewoon">${leesLangzaam()?'🐢 Langzaam':'🐇 Gewoon tempo'}</button>`); }
    const kop=$('.qkop'); if(kop&&!$('#autoLeesKnop')&&it.niv<=2) kop.insertAdjacentHTML('beforeend',`<button class="rmknop ${autoLezen()?'aan':''}" id="autoLeesKnop" onclick="zetAutoLezen(!autoLezen())">${autoLezen()?'🔊 Voorlezen: aan':'🔈 Voorlezen: uit'}</button>`);
    // niveau 1–2: de opdracht wordt vanzelf voorgelezen, behalve bij lezen (dan leest het kind zelf) en bij een dictee
    if(it.niv<=2&&autoLezen()&&it.dom!=='L'&&!it.dictee){ stopVoorlezen(); setTimeout(()=>{ try{ if(!bezigMetVoorlezen()) voorlezen() }catch(e){} },350) }
  }catch(e){ console.warn(e) }
};

// ===== Automatische kwaliteitscontrole van opgaven (itemanalyse per opgavesjabloon) =====
// Een opgavesjabloon = leerdoel + vraagvorm (bv. "V4.terugrekenen|mc"). Na elke opgave stuurt de app
// een klein event naar de Sheet: goed/fout, Zeker/Gok, tijd, overgeslagen, en of de leerling sterk is.
// Code.gs telt alles op en zet sjablonen die slecht werken op "Geblokkeerd" (bv. bijna iedereen fout,
// vaak overgeslagen, of sterke leerlingen maken hem vaker fout dan zwakke). De app haalt die lijst op
// en biedt geblokkeerde sjablonen niet meer aan; sjablonen die goed werken krijgen vaker een beurt.
const SJ_KEY='gesniveau-sjablonen';
let SJ=(()=>{ try{ const x=JSON.parse(localStorage.getItem(SJ_KEY)||'null'); if(x&&x.blok) return x }catch(e){} return {blok:[],sterk:[],t:0} })();
const sjKey = (ld,vorm) => ld+'|'+vorm;
const sjGeblokkeerd = k => (SJ.blok.includes(k)&&!VRIJGEGEVEN.includes(k))||UITGEZET.includes(k);
// welke vormen mag maakItem kiezen? geblokkeerde eruit (behalve als er dan niets overblijft), sterke dubbel
function sjabloonFilter(ld,vs){
  const ok=vs.filter(v=>!sjGeblokkeerd(sjKey(ld.id,v))); const l=ok.length?ok:vs;
  return l.concat(l.filter(v=>SJ.sterk.includes(sjKey(ld.id,v))));
}
async function haalSjablonen(){
  if(!serverModus()||demoModus) return;
  if(Date.now()-(SJ.t||0)<6*36e5) return;          // hooguit eens per 6 uur
  try{ const j=await api('sjablonen',S&&S.gezin?{id:S.id,code:S.code}:{}); SJ={blok:j.blok||[],sterk:j.sterk||[],t:Date.now()}; localStorage.setItem(SJ_KEY,JSON.stringify(SJ)) }catch(e){ /* offline: laatste lijst blijft gelden */ }
}
// is de leerling sterk op dit onderdeel? (voor de discriminatie: maken sterke leerlingen hem vaker goed?)
const leerlingSterk = it => !!S&&(it.niv<(S.niv||1)||domB(it.niv,it.dom)>=DREMPEL);
function itemEvent(it,res,skip=false){
  if(!it||!S||['spiegel','herhaal'].includes(it.bron)) return;   // die zijn gekozen op zwakte: geen eerlijke meting
  const sec=Math.round((Date.now()-(Q&&Q.t0||Date.now()))/1000);
  event({t:'item',sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,soort:SES?SES.soort:'',goed:skip?null:!!res.goed,zeker:skip?null:res.zeker,skip:!!skip,sec:Math.min(sec,1800),sterk:leerlingSterk(it)});
}

// ===== Twijfelvragen: melden, uitzetten en vervangen (zie KWALITEIT.md, punt 5) =====
// 1. Onder de feedback staat "Klopt deze vraag niet?". Een melding gaat als event mee met de gewone opslag.
// 2. De server zet een vraag automatisch uit als twee of meer kinderen hem melden, en een opgavesjabloon als de
//    cijfers slecht zijn (bijna iedereen fout, vaak overgeslagen, sterke leerlingen fout). De app haalt die lijst op.
// 3. Elke maand komt er een rapport (kwaliteit/rapporten/ in de repo rekentrainer). Claude kijkt elke twijfelvraag na,
//    vervangt hem door een betere en zet hem tot die tijd hieronder vast uit.
// Sleutels: 'leerdoel|vorm' (een hele opgavesjabloon) of 'vq:…' (één vraag, zie vraagCode).
const UITGEZET = [
];
// door de maandcontrole nagekeken en in orde bevonden: niet meer automatisch uitzetten
const VRIJGEGEVEN = [
];
// vaste code per vraag: vraagtekst + goed antwoord (de vraagtekst alleen is vaak gelijk, bv. "Welke zin is goed?")
function vraagCode(it){
  const goed=it&&it.opties?((it.opties.find(o=>o.goed)||{}).t||''):(it&&it.antw!=null?it.antw:'');
  const t=String((it&&it.vraag||'')+'|'+goed).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  let h=2166136261; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619) }
  return 'vq:'+(h>>>0).toString(36);
}
const GEMELD_KEY=SJ_KEY+'-gemeld';
let GEMELD=(()=>{ try{ return JSON.parse(localStorage.getItem(GEMELD_KEY)||'[]') }catch(e){ return [] } })();
function vraagUit(it){ const c=vraagCode(it); return !VRIJGEGEVEN.includes(c)&&(UITGEZET.includes(c)||SJ.blok.includes(c)||GEMELD.includes(c)) }
// maakItem: een uitgezette vraag niet tonen, maar een andere uit hetzelfde leerdoel
if(typeof maakItem==='function'){
  const maakItemOrigineel=maakItem;
  maakItem=function(ldId,opt={}){
    let it=maakItemOrigineel(ldId,opt);
    for(let i=1;i<=12&&vraagUit(it);i++) it=maakItemOrigineel(ldId,Object.assign({},opt,{seed:(opt.seed||it.seed||1)+i*7919}));
    return it;
  };
}
let MELD=null;
const MELD_REDENEN=[['antwoord','Het goede antwoord klopt niet'],['meer','Er zijn meer goede antwoorden'],['onduidelijk','De vraag is onduidelijk'],['taal','Er staat een taalfout in']];
function meldKnop(it,res){
  MELD=null; const fb=$('#qfb');
  if(!fb||!it||!S||!S.id||S.demo||demoModus||!serverModus()) return;
  MELD={it,res};
  fb.insertAdjacentHTML('beforeend',`<div id="meldVak" style="margin-top:10px"><button type="button" class="knop zacht klein" onclick="meldOpen()">Klopt deze vraag niet?</button></div>`);
}
function meldOpen(){
  const vak=$('#meldVak'); if(!vak||!MELD) return;
  vak.innerHTML=`<div class="kaart" style="padding:14px"><b>Wat klopt er niet?</b>
    ${MELD_REDENEN.map(([k,t],i)=>`<label style="display:block;margin-top:8px"><input type="radio" name="meldReden" value="${k}"${i?'':' checked'}> ${t}</label>`).join('')}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein" onclick="meldStuur()">Versturen</button><button type="button" class="knop zacht klein" onclick="meldDicht()">Annuleren</button></div></div>`;
}
function meldDicht(){ const vak=$('#meldVak'); if(vak) vak.innerHTML=`<button type="button" class="knop zacht klein" onclick="meldOpen()">Klopt deze vraag niet?</button>` }
const meldTekst=(s,n)=>String(s==null?'':s).replace(/<svg[\s\S]*?<\/svg>/g,'[figuur]').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
function meldStuur(){
  if(!MELD) return; const {it,res}=MELD; const r=document.querySelector('input[name="meldReden"]:checked');
  const vc=vraagCode(it);
  event({t:'melding',vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,reden:r?r.value:'antwoord',
    vraag:meldTekst(it.vraag,400),opties:it.opties?it.opties.map(o=>meldTekst(o.t,80)).join(' | ').slice(0,400):'',
    juist:meldTekst(res&&res.juist,120),gegeven:meldTekst(res&&res.gegeven,120),goed:!!(res&&res.goed)});
  if(!GEMELD.includes(vc)){ GEMELD.push(vc); try{ localStorage.setItem(GEMELD_KEY,JSON.stringify(GEMELD.slice(-200))) }catch(e){} }
  MELD=null; const vak=$('#meldVak'); if(vak) vak.innerHTML=`<p class="zacht klein">Dank je! We kijken deze vraag na. Jij krijgt hem niet meer.</p>`;
}

// ===== Gespreide herhaling, zichtbaar voor de leerling =====
// Een beheerst leerdoel komt terug na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden (uitbreidende intervallen).
// Goed bij een herhaalmoment: de volgende herhaling schuift verder op. Fout: terug naar 2 dagen (en de foutenbank in).
// De leerling ziet in een planning wat er vandaag, morgen en later terugkomt, en waarom.
const HERHAAL_DAGEN = [2,7,14,30,60];
const DAG = 864e5;
function onderhoudBij(it,res,x){
  if(it.trede!==3||it.bron==='spiegel'||it.bron==='instap') return;
  const nu=Date.now();
  if(it.bron==='onderhoud'){ x.h=res.goed?Math.min((x.h||0)+1,HERHAAL_DAGEN.length-1):0; x.hd=nu+HERHAAL_DAGEN[x.h]*DAG; x.hk=(x.hk||0)+1; return }
  if(x.b>=DREMPEL&&!x.hd){ x.h=0; x.hd=nu+HERHAAL_DAGEN[0]*DAG }
}
const onderhoudDue = () => Object.entries(S.ld).filter(([k,x])=>LD[k]&&x.hd&&x.hd<=Date.now()&&!(S.fb[k]&&!S.fb[k].opgelost)).sort((a,b)=>a[1].hd-b[1].hd);
const herhaalNu = () => fbDue().length+onderhoudDue().length;
// alle geplande herhalingen: foutenbank + onderhoud
function herhaalPlanning(){
  const nu=Date.now(), p=[];
  fbOpen().forEach(([k,f])=>p.push({k,soort:'fout',t:f.dueT||nu,f}));
  Object.entries(S.ld).forEach(([k,x])=>{ if(LD[k]&&x.hd&&!(S.fb[k]&&!S.fb[k].opgelost)) p.push({k,soort:'onderhoud',t:x.hd,x}) });
  return p.sort((a,b)=>a.t-b.t);
}
const dagStart = t => { const d=new Date(t); d.setHours(0,0,0,0); return d.getTime() };
const dagenTot = t => Math.round((dagStart(t)-dagStart(Date.now()))/DAG);
function wanneerTekst(t){
  const d=dagenTot(t);
  if(d<=0) return 'vandaag'; if(d===1) return 'morgen';
  if(d<7) return 'op '+new Date(t).toLocaleDateString('nl-NL',{weekday:'long'});
  return 'over '+d+' dagen ('+new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+')';
}
function intervalLadder(h){ return `<span class="hladder" title="Herhaalstap ${h+1} van ${HERHAAL_DAGEN.length}">${HERHAAL_DAGEN.map((d,i)=>`<i class="${i<h?'af':i===h?'nu':''}">${d<7?d+'d':d<30?(d/7)+'w':(d/30)+'m'}</i>`).join('')}</span>` }
// regel onder de feedback: wanneer komt dit terug?
function herhaalInfo(it,res){
  if(SES&&SES.soort!=='oefen') return '';
  if(it.bron==='onderhoud'){ const x=ldS(it.ld);
    return `<p class="hinfo">📅 ${res.goed?`Goed onthouden! Volgende herhaling ${wanneerTekst(x.hd)}.`:`Weggezakt. Dat is normaal. Hij staat in je foutenbank en komt ${wanneerTekst(x.hd)} weer als herhaalmoment.`} ${intervalLadder(x.h||0)}</p>` }
  const f=S.fb[it.ld]; if(!f) return '';
  if(it.bron==='herhaal'&&f.opgelost) return `<p class="hinfo">🎉 Opgelost uit je foutenbank. ${ldS(it.ld).hd?`Hij komt ${wanneerTekst(ldS(it.ld).hd)} nog terug als herhaalmoment.`:''}</p>`;
  if(!f.opgelost&&!res.goed) return `<p class="hinfo">📅 Deze komt terug in je foutenbank: nog in deze of de volgende ronde, daarna na 1 en 3 dagen.</p>`;
  if(it.bron==='herhaal'&&res.goed) return `<p class="hinfo">📅 ${f.rij}/${f.nodig} keer goed. Volgende keer: ${wanneerTekst(f.dueT)}.</p>`;
  return '';
}
function planningKaart(){
  const p=herhaalPlanning(); const v=p.filter(x=>dagenTot(x.t)<=0).length, m=p.filter(x=>dagenTot(x.t)===1).length, w=p.filter(x=>dagenTot(x.t)>1&&dagenTot(x.t)<7).length;
  return `<div class="kaart"><h3 class="kaartkop">Herhaalplanning</h3>
    <div class="hteller"><div><b>${v}</b><small>vandaag</small></div><div><b>${m}</b><small>morgen</small></div><div><b>${w}</b><small>deze week</small></div></div>
    ${p.length?'':'<p class="klein zacht">Nog niets gepland. Beheers je een onderdeel (80%), dan komt het na 2 dagen terug.</p>'}
    <div class="voet" style="margin-top:8px">${v?`<button class="knop klein" onclick="startOefen({modus:'herhaal'})">Herhaal nu (${Math.min(10,v)})</button>`:''}<button class="knop zacht klein" onclick="go('planning')">Bekijk planning</button></div></div>`;
}
SCHERMEN.planning=()=>{
  const p=herhaalPlanning(); const v=p.filter(x=>dagenTot(x.t)<=0).length;
  const dagen=Array.from({length:14},(_,i)=>{ const t=dagStart(Date.now())+i*DAG; const n=p.filter(x=>Math.max(0,dagenTot(x.t))===i).length;
    return `<div class="hdag ${i===0?'nu':''}"><small>${i===0?'vandaag':new Date(t).toLocaleDateString('nl-NL',{weekday:'short'})}</small><b>${new Date(t).getDate()}</b><span style="height:${n?Math.min(48,10+n*7):0}px" title="${n} herhalingen">${n||''}</span></div>` }).join('');
  const groep=(titel,f)=>{ const l=p.filter(x=>f(dagenTot(x.t))); if(!l.length) return '';
    return `<h3 class="kaartkop" style="margin-top:18px">${titel} <span class="zacht">(${l.length})</span></h3>${l.map(x=>{ const ld=LD[x.k];
      const info=x.soort==='fout'?`<span class="hsoort fout">Foutenbank</span> nog ${x.f.nodig-(x.f.rij||0)}× goed nodig`:`<span class="hsoort">Onderhoud</span> ${intervalLadder(x.x.h||0)}`;
      return `<div class="rij"><span class="hbol" style="background:${DOM[ld.dom].k}"></span><div style="flex:1"><b>${esc(ld.naam)}</b><br><small class="zacht">Niveau ${ld.niv} · ${esc(DOM[ld.dom].naam)} · ${wanneerTekst(x.t)}</small><div class="klein">${info}</div></div></div>` }).join('')}` };
  return `<section class="foto paginakop" style="${foto('fouten')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Herhaalplanning</span><h1>Op tijd herhalen = langer onthouden</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Wat je net geleerd hebt, zak je na een paar dagen weer weg. Daarom komt elk onderdeel dat je beheerst <b>op vaste momenten terug</b>. Heb je het goed, dan duurt het steeds langer tot de volgende keer:</p>
   <p class="mid">${intervalLadder(-1).replace('hladder','hladder groot')}</p>
   <p class="klein zacht">2 dagen → 1 week → 2 weken → 1 maand → 2 maanden. Is het weggezakt, dan begin je weer bij 2 dagen. Fouten uit je foutenbank komen sneller terug: dezelfde of volgende ronde, dan na 1 en 3 dagen.</p>
   <div class="hstrip">${dagen}</div>
   ${v?`<div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefen({modus:'herhaal'})">Herhaal nu (${Math.min(10,v)})</button></div>`:''}
   ${groep('Vandaag',d=>d<=0)}${groep('Morgen',d=>d===1)}${groep('Deze week',d=>d>1&&d<7)}${groep('Later',d=>d>=7)}
   ${p.length?'':'<p class="zacht">Er staat nog niets gepland. Oefen een onderdeel tot je het beheerst: dan verschijnt het hier.</p>'}
   </div></div>${VOET()}`;
};

// ===== Motivatie: weekdoel, oefenreeks over dagen en "dit kun je nu" na een ronde =====
// Rustig en volwassen: geen vlammetjes of puntenregen, wel zichtbaar maken dat regelmatig oefenen werkt.
const WEEKDOELEN = [30,45,60,90];          // minuten per week
const OEFENDAG_SEC = 300;                  // een dag telt als oefendag vanaf 5 minuten oefenen
const weekdoel = () => WEEKDOELEN.includes(+S.weekdoel)?+S.weekdoel:45;
const weekMin = (w=weekId()) => Math.round(((S.week||{})[w]||0)/60);
const dagSleutel = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const oefendag = d => ((S.dag||{})[dagSleutel(d)]||0)>=OEFENDAG_SEC;
// Oefendagen op rij. Zaterdag en zondag breken de reeks niet (tellen wel mee als je dan oefent).
// Vandaag nog niet geoefend? Dan loopt de reeks van gisteren nog door.
function oefenReeks(){
  const d=new Date(); if(!oefendag(d)) d.setDate(d.getDate()-1); let n=0;
  for(let i=0;i<400;i++){ if(oefendag(d)) n++; else if(d.getDay()!==0&&d.getDay()!==6) break; d.setDate(d.getDate()-1) }
  return n;
}
// weken op rij met het weekdoel gehaald (deze week telt mee zodra het doel gehaald is)
function weekReeks(){
  const d=new Date(); let n=0; if(weekMin(weekId(d))>=weekdoel()) n++;
  for(let i=0;i<104;i++){ d.setDate(d.getDate()-7); if(weekMin(weekId(d))>=weekdoel()) n++; else break }
  return n;
}
function zetWeekdoel(v){ S.weekdoel=+v; bewaar(); melding(`Je weekdoel is nu ${v} minuten.`); if(scherm==='home') go('home') }
function weekKaart(){
  const m=weekMin(), doel=weekdoel(), r=oefenReeks(), w=weekReeks();
  const ma=new Date(); ma.setDate(ma.getDate()-((ma.getDay()+6)%7));
  const dagen=['ma','di','wo','do','vr','za','zo'].map((t,i)=>{ const d=new Date(ma); d.setDate(ma.getDate()+i); const vandaagIs=dagSleutel(d)===dagSleutel(new Date());
    return `<span class="wdag ${oefendag(d)?'ja':''} ${vandaagIs?'nu':''}" title="${oefendag(d)?'Geoefend':'Nog niet (of minder dan 5 minuten)'}">${t}</span>` }).join('');
  return `<div class="kaart weekkaart"><h3 class="kaartkop">Deze week</h3>
    <div class="minirij"><span>Weekdoel</span>${balk(100*m/doel,m>=doel?'var(--goed)':'')}<b>${m}</b><small>van ${doel} min</small></div>
    <div class="wdagen">${dagen}</div>
    <p class="klein" style="margin:10px 0 0">${m>=doel?'<b>Weekdoel gehaald.</b> ':''}${r?`${r} oefendag${r===1?'':'en'} op rij`:'Oefen vandaag 5 minuten om een reeks te starten'}${w>1?` · ${w} weken op rij je weekdoel gehaald`:''}.</p>
    <label class="klein zacht" style="display:flex;gap:8px;align-items:center;margin-top:10px">Mijn weekdoel <select onchange="zetWeekdoel(this.value)" style="max-width:150px">${WEEKDOELEN.map(x=>`<option value="${x}" ${x===doel?'selected':''}>${x} minuten</option>`).join('')}</select></label></div>`;
}
// Na een ronde: welke leerdoelen kun je nu (net boven de 80%), en welke gingen flink vooruit.
function onthoudBegin(it){ if(SES&&SES.start&&SES.start.ld&&it&&it.ld&&!(it.ld in SES.start.ld)) SES.start.ld[it.ld]=Math.round(ldS(it.ld).b||0) }
function ditKunJeNuHtml(){
  if(!SES||!SES.start||!SES.start.ld) return '';
  const l=Object.entries(SES.start.ld).map(([k,v])=>({k,v,w:Math.round(ldS(k).b||0)})).filter(x=>LD[x.k]);
  const nu=l.filter(x=>x.v<DREMPEL&&x.w>=DREMPEL), beter=l.filter(x=>x.w<DREMPEL&&x.w-x.v>=10);
  const m=weekMin(), doel=weekdoel();
  const regels=[];
  if(nu.length) regels.push(`<div class="ditkan"><span class="eyebrow">Dit kun je nu</span><ul>${nu.map(x=>`<li><b>${esc(LD[x.k].naam)}</b> <span class="zacht">${x.w}%</span></li>`).join('')}</ul></div>`);
  if(beter.length) regels.push(`<div class="ditkan"><span class="eyebrow">Flink vooruit</span><ul>${beter.slice(0,3).map(x=>`<li>${esc(LD[x.k].naam)} <span class="zacht">${x.v}% → ${x.w}%</span></li>`).join('')}</ul></div>`);
  regels.push(`<p class="klein zacht" style="margin:12px 0 0">Deze week ${m} van ${doel} minuten${m>=doel?' · weekdoel gehaald':''}${oefenReeks()>1?` · ${oefenReeks()} oefendagen op rij`:''}.</p>`);
  return `<div style="text-align:left;margin:16px 0">${regels.join('')}</div>`;
}

// ===== Instaptoets (plaatsing) en formatieve taaltoets per niveau =====
const VAST = it => { const l=LD[it.ld]; if(!l.antw) return 'mc'; return !l.opties||Math.random()<.65?'open':'mc' };

const nivMax=()=>Math.max(...LDS.map(l=>l.niv));
const nivMin=()=>Math.min(...LDS.map(l=>l.niv));
// ---------- instaptoets: blokken van 6 (één per domein), trapsgewijs omhoog of omlaag ----------
function instapBlok(k){
  return DOMEINEN.map(d=>{ const l=toetsLds(k,d.id); const ld=l[Math.floor(Math.random()*l.length)]; const it=maakItem(ld.id,{trede:3,bron:'instap'}); if(!['open','mc'].includes(it.vorm)) return maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'instap'}); return it });
}
// Per vraag adaptief (trap): start op het niveau van de klas. Fout → volgende vraag één niveau lager.
// Twee keer achter elkaar goed op hetzelfde niveau → één niveau hoger. Zo komt de leerling uit op het
// niveau waar hij ongeveer 70% goed heeft. Domeinen wisselen elke vraag (T, P, C, B, R, V), 20 vragen (3 à 4 per domein).
// Plaatsing is voorzichtig: een niveau telt pas met minstens 3 vragen op dat niveau en 60% goed; een goed
// antwoord met "Gok" telt half (de gokkans bij meerkeuze is 25%). Bij twijfel het lagere niveau: omhoog gaat vanzelf.
const INSTAP_N = 20;
// open vraag waar het kan (geen gokkans); jonge leerlingen (tikken) en leerdoelen zonder open vorm: meerkeuze
function instapVorm(ld){ if(!ld.antw) return 'mc'; if(ld.opties&&typeof invoerStap==='function'&&invoerStap(ld)==='tik') return 'mc'; return 'open' }
function instapVraag(){
  const d=DOMEINEN[SES.log.length%DOMEINEN.length].id; let l=toetsLds(SES.k,d).filter(x=>!SES.gebruikt.includes(x.id)); if(!l.length) l=toetsLds(SES.k,d);
  const ld=l[Math.floor(Math.random()*l.length)]; SES.gebruikt.push(ld.id);
  const vorm=instapVorm(ld); let it=maakItem(ld.id,{trede:3,bron:'instap',vorm:vorm||undefined}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'instap'});
  SES.blok=[it]; SES.bi=0;
}
function startInstap(){
  const k=Math.max(nivMin(),Math.min(STARTNIVEAU_KLAS[S.klas]||5,nivMax()));
  SES={soort:'instap',titel:'Instaptoets',k,startK:k,reeks:0,gebruikt:[],log:[],res:[],i:0,n:INSTAP_N,start:Date.now()};
  instapVraag(); volgendeItem();
}
const instapPunt = x => x.goed ? (x.zeker===false?.5:1) : 0;
function instapNiveau(log){
  const st={}; log.forEach(x=>{ st[x.niv]=st[x.niv]||[0,0]; st[x.niv][1]++; st[x.niv][0]+=instapPunt(x) });
  const ok=Object.keys(st).map(Number).filter(n=>st[n][1]>=3&&st[n][0]/st[n][1]>=.6);
  if(ok.length) return Math.max(...ok);
  // geen niveau met genoeg bewijs: het laagste niveau van de laatste 6 vragen (daar kwam de trap op uit)
  return Math.max(nivMin(),Math.min(...log.slice(-6).map(x=>x.niv)));
}
// Profiel per domein: op welk niveau zit de leerling in dit domein ongeveer? Hoogste niveau waarop dit domein
// een (zeker) goed antwoord had, maar nooit hoger dan het plaatsingsniveau; een fout op of onder het plaatsingsniveau
// zonder goed antwoord daarboven = één niveau lager. Met 3 à 4 vragen per domein is dit een indicatie, geen oordeel.
function instapProfiel(log,niv){
  const p={}; DOMEINEN.forEach(d=>{ const l=log.filter(x=>x.dom===d.id); if(!l.length){ p[d.id]=niv; return }
    const goedOp=l.filter(x=>x.goed&&x.zeker!==false).map(x=>x.niv); const foutOnder=l.filter(x=>!x.goed&&x.niv<=niv).map(x=>x.niv);
    let e=goedOp.length?Math.min(niv,Math.max(...goedOp)):niv-1;
    if(foutOnder.length&&!goedOp.some(g=>g>=Math.min(...foutOnder))) e=Math.min(e,Math.min(...foutOnder)-1);
    p[d.id]=Math.max(nivMin(),Math.min(niv,e)) });
  return p;
}
function instapAntwoord(res){
  const it=Q.it; SES.log.push({niv:it.niv,dom:it.dom,ld:it.ld,goed:res.goed,zeker:res.zeker}); SES.res.push(res.goed); SES.i++;
  if(res.goed){ SES.reeks++; if(SES.reeks>=2&&SES.k<nivMax()){ SES.k++; SES.reeks=0 } }
  else { SES.reeks=0; if(SES.k>nivMin()) SES.k--; }
  if(SES.log.length>=INSTAP_N) return instapKlaar(instapNiveau(SES.log));
  instapVraag(); volgendeItem();
}
function instapKlaar(niv){
  oefenActief=false;
  // goed beantwoorde leerdoelen hoeven niet met het uitgewerkte voorbeeld te beginnen
  SES.log.forEach(x=>{ const s=ldS(x.ld); if(x.goed&&s.tr===0) S.ld[x.ld]=Object.assign({},s,{b:Math.max(s.b,x.zeker===false?20:35),n:1,tr:x.zeker===false?2:3,l:Date.now(),u:Date.now()}) });
  const vorige=S.niv;
  S.niv=niv; S.max=Math.max(S.max||0,niv); S.rec=[]; S.recNiv=niv;
  S.plaatsing={niv,tijd:Date.now(),vragen:SES.log.length,goed:SES.log.filter(x=>x.goed).length,profiel:instapProfiel(SES.log,niv)};
  DOMEINEN.forEach(d=>werkDomBij(niv,d.id));
  const perNiv={}; SES.log.forEach(x=>{ perNiv[x.niv]=perNiv[x.niv]||[0,0]; perNiv[x.niv][1]++; if(x.goed) perNiv[x.niv][0]++ });
  const perDom={}; DOMEINEN.forEach(d=>{ const l=SES.log.filter(x=>x.dom===d.id); perDom[d.id]=l.length?Math.round(100*l.filter(x=>x.goed).length/l.length):'' });
  event({t:'toets',soort:'Instaptoets',niveau:niv,profiel:S.plaatsing.profiel,poging:1,totaal:Math.round(100*S.plaatsing.goed/S.plaatsing.vragen),perDomein:perDom,geslaagd:true,duurMin:Math.round((Date.now()-SES.start)/60000)});
  badgesBijwerken(); bewaar();
  const N=NIVEAUS[niv-1];
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Uitslag instaptoets</span><div class="nivbadge">${niv}</div>
   <h2 style="margin:6px 0">Je start op Niveau ${niv}</h2><p class="zacht">${esc(N.titel)} · ${esc(N.ref)}</p>
   <p>Je maakte ${S.plaatsing.vragen} opgaven en had er ${S.plaatsing.goed} goed. ${vorige&&vorige!==niv?`Je stond eerst op Niveau ${vorige}.`:''}</p>
   <div style="text-align:left;margin:16px auto;max-width:380px">${Object.keys(perNiv).sort().map(n=>`<div class="minirij"><span>Niveau ${n}</span>${balk(100*perNiv[n][0]/perNiv[n][1])}<b>${perNiv[n][0]}/${perNiv[n][1]}</b></div>`).join('')}</div>
   ${DOMEINEN.some(d=>S.plaatsing.profiel[d.id]<niv)?`<div class="kaart melden" style="text-align:left"><b>Extra aandacht:</b> in ${DOMEINEN.filter(d=>S.plaatsing.profiel[d.id]<niv).map(d=>`${d.naam} (rond Niveau ${S.plaatsing.profiel[d.id]})`).join(', ')} ging het nog wat lastiger. Daar krijg je in het begin vaker opgaven van een lager niveau om de basis stevig te maken.</div>`:''}
   <p>Vanaf nu oefen je op jouw niveau. Elk onderdeel begint met een uitgelegd voorbeeld, daarna doe je het steeds meer zelf. Staan alle zes domeinen op 80%, dan maak je de niveautoets en ga je naar het volgende niveau.</p>
   <div class="voet" style="justify-content:center"><button class="knop groot" onclick="go('home')">Naar mijn dashboard</button></div></div></div>`});
}

// ---------- taaltoets ----------
function toetsHerkDoms(n){ // domeinen die na een niet-gehaalde toets nog moeten
  const laatste=[...S.toetsen].reverse().find(t=>t.niveau===n&&t.soort==='Niveautoets'); if(!laatste||laatste.geslaagd) return null;
  return laatste.terug&&laatste.terug.length?laatste.terug:null;
}
SCHERMEN.toetsIntro=function(p){
  const n=p.niv, herk=toetsHerkDoms(n); const doms=herk||DOMEINEN.map(d=>d.id); const per=herk?8:6;
  return `<section class="foto paginakop" style="${foto('toets')};border-radius:0;min-height:240px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="color:var(--acc);display:block;margin-top:10px">Niveautoets</span><h1>${herk?'Herkansing ':''}Niveau ${n}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>${herk?`Je maakt alleen opgaven uit de domeinen die de vorige keer onder 80% bleven: <b>${doms.map(d=>DOM[d].naam).join(', ')}</b>.`:'Een gemengde toets over alle zes domeinen: tijd, tijdvakken, canon, begrippen, bronnen en verbanden, met open en gesloten vragen en minstens één Saboteur.'}</p>
   <ul class="lijst"><li>${doms.length*per} opgaven. Je krijgt pas na de toets te zien wat goed en fout was.</li><li>Gehaald als je per domein minstens 80% goed hebt. Zit je in een domein net onder die grens, dan krijg je daar 4 extra vragen. Met 70% van alle vragen in dat domein goed haal je het dan alsnog.${n<nivMax()?` Dan ga je door naar Niveau ${n+1}.`:''}</li><li>Lees rustig. Bij leesvragen mag je de tekst zo vaak teruglezen als je wilt.</li></ul>
   <div class="voet"><button class="knop groot" onclick="startToets(${n})">Start de toets</button></div></div></div>`;
};
function startToets(n){
  const herk=toetsHerkDoms(n); const doms=herk||DOMEINEN.map(d=>d.id); const per=herk?8:6; const items=[];
  doms.forEach(d=>{ const lds=shuffle(toetsLds(n,d)); for(let i=0;i<per;i++){ const ld=lds[i%lds.length]; let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(it.vorm==='volgorde'||it.vorm==='v3') it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); items.push(it) } });
  // minstens 3 toetsopgaven in de stijl van de doorstroomtoets (als het niveau ze heeft)
  const ctxLds=shuffle(LDS.filter(l=>l.niv===n&&l.ctx&&doms.includes(l.dom)));
  for(const ld of ctxLds){ if(items.filter(x=>LD[x.ld].ctx).length>=3) break; if(items.some(x=>x.ld===ld.id)) continue; const j=items.findIndex(x=>x.dom===ld.dom&&!LD[x.ld].ctx); if(j>=0){ let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); items[j]=it } }
  if(!items.some(x=>x.vorm==='sab')){ const kan=items.map((x,i)=>i).filter(i=>LD[items[i].ld].sab); if(kan.length){ const i=kan[Math.floor(Math.random()*kan.length)]; items[i]=maakItem(items[i].ld,{trede:3,vorm:'sab',bron:'toets'}) } }
  SES={soort:'toets',titel:'Niveautoets Niveau '+n,niv:n,herk,items:shuffle(items),antw:[],res:[],i:0,n:items.length,start:Date.now()};
  volgendeItem();
}
// Slaagregel met doortoetsen. Met 6 vragen per domein en 80% in álle domeinen zakte een leerling die 85% echt
// beheerst in ongeveer 2 van de 3 keer, puur door toeval. Nu: per domein 80% of meer = gehaald; tussen 60% en 80%
// (bij 6 vragen: 4 goed) = twijfel, dan 4 extra vragen in dat domein en gehaald bij 70% over alle vragen van dat domein.
// Kans om te slagen (alle 4 domeinen): echte beheersing 70% ≈ 16%, 85% ≈ 76%, 90% ≈ 92% (was 36% en 62%).
const TOETS_EXTRA = 4, TOETS_TWIJFEL = .6, TOETS_NA_EXTRA = .7;
function toetsDomeinUitslag(d){
  const l=SES.antw.filter(a=>a.it.dom===d); const g=l.filter(a=>a.res.goed).length; const p=g/Math.max(1,l.length);
  const verlengd=(SES.verlengd||[]).includes(d);
  return {n:l.length,g,p,verlengd,gehaald: verlengd ? p>=TOETS_NA_EXTRA-1e-9 : p>=DREMPEL/100-1e-9, twijfel:!verlengd&&p<DREMPEL/100-1e-9&&p>=TOETS_TWIJFEL-1e-9};
}
function toetsVerlengen(){
  const doms=SES.herk||DOMEINEN.map(d=>d.id); if(SES.verlengd) return false;
  const twijfel=doms.filter(d=>toetsDomeinUitslag(d).twijfel); SES.verlengd=twijfel; if(!twijfel.length) return false;
  const extra=[]; twijfel.forEach(d=>{ const gehad=SES.antw.filter(a=>a.it.dom===d).map(a=>a.it.ld); const lds=shuffle(toetsLds(SES.niv,d)).sort((a,b)=>gehad.filter(x=>x===a.id).length-gehad.filter(x=>x===b.id).length);
    for(let i=0;i<TOETS_EXTRA;i++){ const ld=lds[i%lds.length]; let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc','sab','tabel'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); extra.push(it) } });
  SES.items=SES.items.concat(shuffle(extra)); SES.n=SES.items.length;
  melding(`Bijna! In ${twijfel.map(d=>DOM[d].naam).join(' en ')} zit je net onder de grens. Je krijgt nog ${extra.length} vragen om het zeker te weten.`,6000);
  return true;
}
function eindeToets(){
  if(toetsVerlengen()) return _volgendeItem();
  oefenActief=false; const n=SES.niv; const per={}; const doms=SES.herk||DOMEINEN.map(d=>d.id);
  const uit={}; doms.forEach(d=>{ uit[d]=toetsDomeinUitslag(d); per[d]=Math.round(100*uit[d].p) });
  const totaal=Math.round(100*SES.antw.filter(a=>a.res.goed).length/SES.antw.length);
  const terug=doms.filter(d=>!uit[d].gehaald); const geslaagd=!terug.length;
  const poging=S.toetsen.filter(t=>t.niveau===n&&t.soort==='Niveautoets').length+1;
  const t={eid:eid(),tijd:Date.now(),soort:'Niveautoets',niveau:n,poging,totaal,perDomein:per,verlengd:SES.verlengd||[],geslaagd,terug:geslaagd?[]:(terug.length?terug:doms),duurMin:Math.round((Date.now()-SES.start)/60000)};
  S.toetsen=S.toetsen.concat([t]);
  // foute toetsvragen gaan de foutenbank in; ook de leerdoelen worden bijgewerkt
  SES.antw.forEach(a=>verwerkStil(a.it,a.res));
  if(geslaagd){
    S.diplomas[n]={tijd:Date.now(),score:totaal,poging};
    doms.forEach(d=>{ const k=domKey(n,d); S.dom[k]=Object.assign({},S.dom[k]||{},{herk:false,st:'beheerst',u:Date.now()}) });
    if(S.niv===n&&n<nivMax()){ S.niv=n+1; S.max=Math.max(S.max||0,n+1); S.rec=[]; S.recNiv=n+1 }
  } else {
    t.terug.forEach(d=>{ ldsVan(n,d).forEach(l=>{ const x=ldS(l.id); if(x.b>75) S.ld[l.id]=Object.assign({},x,{b:75,u:Date.now()}) }); const k=domKey(n,d); S.dom[k]=Object.assign({},S.dom[k]||{},{herk:true,u:Date.now()}); werkDomBij(n,d) });
  }
  event(Object.assign({t:'toets'},t));
  badgesBijwerken(); bewaar();
  SES.uitslag=t; toonToetsUitslag();
}
function verwerkStil(it,res){ // toetsvraag: beheersing en foutenbank bijwerken zonder feedbackscherm
  const x=Object.assign({},ldS(it.ld)); x.b=rondaf(x.b+(res.goed?.15:.25)*((res.goed?100:0)-x.b),1); x.n++; x.u=Date.now(); if(x.tr===0) x.tr=res.goed?3:1; S.ld[it.ld]=x;
  if(!res.goed){ foutenbank(it,res); event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Toets: '+(TREDE_LABEL[it.vorm]||it.vorm),trede:3,gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,misc:misTag(res.fb,res.mis)}) }
  S.aantal=(S.aantal||0)+1; if(res.goed) S.goed=(S.goed||0)+1;
}
function toonToetsUitslag(){
  const t=SES.uitslag, n=t.niveau; const fout=SES.antw.filter(a=>!a.res.goed).length;
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Niveautoets Niveau ${n}</span>
   <div class="cijfer ${t.geslaagd?'vold':''}">${t.totaal}%</div>
   <h2>${t.geslaagd?(n<nivMax()?`Gehaald! Je gaat door naar Niveau ${n+1}.`:'Gehaald! Je hebt het hoogste niveau van de app gehaald (4F-niveau).'):'Nog niet gehaald'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(t.perDomein).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(t.perDomein[d],DOM[d].k)}<b>${t.perDomein[d]}%</b></div>`).join('')}</div>
   ${(t.verlengd||[]).length?`<p class="zacht klein">Extra vragen gehad in ${t.verlengd.map(d=>DOM[d].naam).join(', ')}. Daar telde 70% over alle vragen van dat domein.</p>`:''}
   ${t.geslaagd?'':`<p>Je gaat terug naar <b>${t.terug.map(d=>DOM[d].naam).join(', ')}</b>. Staat dat weer op 80%, dan maak je een herkansing met alleen die domeinen.</p>`}
   ${fout?`<p>Je had ${fout} vragen fout. Bekijk ze nu: per vraag zie je de uitwerking en kies je zelf wat er misging.</p>`:''}
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:`<button class="knop" onclick="go('home')">Naar dashboard</button>`}</div></div></div>`});
}
// na de toets: per foute vraag de uitwerking, zelf het fouttype kiezen, daarna 2 spiegelopgaven uit het zwakste onderdeel
function toonReview(){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; if(!a) return naReview();
  const it=a.it; const d=DOM[it.dom];
  go('uitslag',{html:`<div class="wrap" id="qz"><div class="top"><h1>Fout ${SES.ri+1} van ${fout.length}</h1></div><div class="kaart" style="--k:${d.k}">
   <span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(LD[it.ld].naam)}</span>
   ${it.tekst?`<details><summary>Bekijk de tekst</summary><div class="leestekst">${it.tekst}</div></details>`:''}<div class="vraag">${it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vorm==='tik'?it.tik.vraag:it.vorm==='volgorde'?it.vvraag:it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b>${esc(a.res.gegeven)}</b>${a.res.zeker===true?' (zeker)':a.res.zeker===false?' (gok)':''}</p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Uitwerking (kijkwijzer)</span>${uitwerkingHtml(it)||andersHtml(it)}</div>
   <label class="label">Wat ging er mis? Kies zelf.</label><div class="segment breed">${['Niet geweten','Tijdvakken door elkaar','Niet goed gelezen','Te snel gewerkt'].map(f=>`<button onclick="kiesFouttype('${f}')">${f}</button>`).join('')}</div></div></div>`});
}
function kiesFouttype(f){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; a.fouttype=f;
  event({t:'fout',eid:a.it.key+'-ft',niveau:a.it.niv,domein:a.it.dom,leerdoel:a.it.ld,opgave:a.it.key,type:'Fouttypering na toets',trede:3,gegeven:a.res.gegeven,juist:a.res.juist,zeker:a.res.zeker,fouttype:f});
  SES.ri++; toonReview();
}
function naReview(){
  // zwakste onderdeel: domein met laagste toetsscore, daarbinnen leerdoel met laagste beheersing
  const t=SES.uitslag; const d=Object.keys(t.perDomein).sort((a,b)=>t.perDomein[a]-t.perDomein[b])[0];
  const ld=ldsVan(t.niveau,d).sort((a,b)=>ldS(a.id).b-ldS(b.id).b)[0];
  const ctx={modus:'ld',ld:ld.id,niv:t.niveau};
  SES={soort:'oefen',ctx,titel:'Gericht oefenen: '+ld.naam,n:2,i:0,res:[],recent:[],start:{b:DOMEINEN.map(x=>domB(t.niveau,x.id))}};
  melding('Nu 2 gerichte opgaven uit je zwakste onderdeel.');
  toonItem(maakItem(ld.id,{trede:3,vorm:LD[ld.id].antw?'open':'mc',bron:'oefen'}));
}
// toets: na de laatste vraag naar de uitslag
const _volgendeItem=volgendeItem;
volgendeItem=function(){ if(SES&&SES.soort==='toets'&&SES.i>=SES.n) return eindeToets(); return _volgendeItem() };

// ===== Tijdflits: ronde van 2 minuten (eeuwen, jaartallen, tijdvakken, feit of mening: snel en foutloos) =====
// Wie eeuwen en tijdvakken vlot herkent, heeft een stevig kader om nieuwe kennis aan op te hangen.
// De flits gebruikt korte leerdoelen (vlag flits:true) van het eigen niveau en de twee niveaus eronder.
const FIT_TIJD = 120;
let FIT=null;
function flitsLeerdoelen(niv){ const l=LDS.filter(x=>x.flits&&x.opties&&x.niv<=niv&&x.niv>=niv-2); return l.length?l:LDS.filter(x=>x.flits&&x.opties&&x.niv<=Math.max(niv,3)) }
function startFit(){
  const niv=Math.max(1,S.niv||1);
  FIT={lds:flitsLeerdoelen(niv),start:Date.now(),goed:0,fout:[],n:0,it:null}; oefenActief=true;
  go('fit'); fitVolgende(); FIT.tik=setInterval(fitTik,250);
}
function fitVolgende(){
  const ld=FIT.lds[Math.floor(Math.random()*FIT.lds.length)]; let it; try{ it=maakItem(ld.id,{trede:3,vorm:'mc',bron:'flits'}) }catch(e){ return fitVolgende() }
  FIT.it=it; $('#fitSom').innerHTML=it.vraag;
  $('#fitOpties').innerHTML=it.opties.map((o,i)=>`<button class="optie" onclick="fitAntw(${i})"><span class="l">${'ABCD'[i]}</span><span>${o.t}</span></button>`).join('');
}
function fitTik(){ const over=Math.max(0,FIT_TIJD-(Date.now()-FIT.start)/1000); const b=$('#fitBalk'); if(!b){ clearInterval(FIT.tik); return } b.style.width=(100*over/FIT_TIJD)+'%'; $('#fitTijd').textContent=Math.ceil(over)+' s'; if(over<=0) fitKlaar() }
function fitAntw(i){
  const it=FIT.it; if(!it) return; FIT.n++; laatsteTik=Date.now(); const o=it.opties[i]; const ok=o.goed; const juist=it.opties.find(x=>x.goed).t;
  if(ok) FIT.goed++; else FIT.fout.push({vraag:zonderHtml(it.vraag),juist:zonderHtml(juist),type:LD[it.ld].naam});
  const f=$('#fitFb'); f.className='fitfb '+(ok?'g':'f'); f.innerHTML=ok?'Goed!':`Net niet: <b>${juist}</b>`;
  $('#fitScore').textContent=FIT.goed; fitVolgende();
}
function fitKlaar(){
  clearInterval(FIT.tik); oefenActief=false;
  const f=S.fit||{best:0,keer:0,hist:[]}; const nieuwRecord=FIT.goed>f.best;
  S.fit={best:Math.max(f.best,FIT.goed),keer:(f.keer||0)+1,hist:(f.hist||[]).concat([{t:Date.now(),g:FIT.goed,n:FIT.n}]).slice(-30),u:Date.now()};
  bewaar();
  const pct=FIT.n?Math.round(100*FIT.goed/FIT.n):0; const types={}; FIT.fout.forEach(x=>types[x.type]=(types[x.type]||0)+1);
  $('#app').innerHTML=`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Tijdflits</span>
    <div class="nivbadge">${FIT.goed}</div><h2 style="margin:6px 0">${nieuwRecord?'Nieuw record!':'goed in 2 minuten'}</h2>
    <p class="zacht">${FIT.n} geprobeerd · ${pct}% goed · jouw record: ${S.fit.best}</p>
    ${FIT.fout.length?`<div style="text-align:left;max-width:460px;margin:14px auto"><b>Kijk hier nog even naar:</b><ul class="lijst">${FIT.fout.slice(0,8).map(x=>`<li>${esc(x.vraag)} <b>${esc(x.juist)}</b></li>`).join('')}</ul>${Object.keys(types).length?`<p class="klein zacht">Meeste fouten bij: ${esc(Object.entries(types).sort((a,b)=>b[1]-a[1])[0][0])}</p>`:''}</div>`:'<p>Geen enkele fout. Knap!</p>'}
    <p class="klein">Tip: doe de Tijdflits aan het begin van de les. Een tijdlijn in je hoofd helpt je bij elk nieuw onderwerp.</p>
    <div class="voet" style="justify-content:center"><button class="knop zacht" onclick="go('home')">Naar dashboard</button><button class="knop" onclick="startFit()">Nog een ronde</button></div></div></div>`;
}
SCHERMEN.fit=()=>`<div class="wrap smal" id="fitScherm"><div class="top"><button class="terug" onclick="clearInterval(FIT&&FIT.tik);go('home')">← Stoppen</button><h1>Tijdflits</h1><span class="chip">Goed: <b id="fitScore">0</b></span><span class="chip" id="fitTijd">120 s</span></div>
  <div class="fitbalk"><i id="fitBalk"></i></div>
  <div class="kaart mid fitkaart"><div class="fitsom fitvraag" id="fitSom"></div>
  <div class="opties" id="fitOpties"></div>
  <div id="fitFb" class="fitfb"></div></div>
  <p class="klein zacht mid">Kies zo snel mogelijk het goede antwoord. Een fout kost geen punten, maar je ziet hem wel terug aan het eind.</p></div>`;

// ===== Denkfouten: elke fout krijgt een categorie (over leerdoelen heen) =====
// Een leerdoel kan de categorie zelf meegeven (derde element van een fout of optie: 'dt', 'kofschip', ...).
// Anders wordt de feedbacktekst herkend. De docent ziet per klas welke denkfouten het vaakst voorkomen, met een tip
// voor een korte instructie aan de instructietafel.
const MISCONCEPTIES = [
  {id:'dt',naam:'Werkwoord tegenwoordige tijd: t vergeten of te veel',re:/stam \+ t|stam plus t|geen t|zonder t|achter de persoonsvorm|t erachter|-dt|dt-|word je|vind je|jij\/je achter/,
   tip:'Laat de leerling hardop de vaste stappen doorlopen: zoek de persoonsvorm, zoek het onderwerp, kies ik → stam, hij/zij/het → stam + t, jij achter de pv → stam. Oefen met een werkwoord waarbij je de t hoort (lopen) als controle.'},
  {id:'kofschip',naam:'Verleden tijd en voltooid deelwoord (\'t kofschip)',re:/kofschip|verleden tijd|voltooid deelwoord|-te\b|-de\b|gefietst|ge\+stam|verleng/,
   tip:'Laat de stam opschrijven en de laatste letter checken in \'t kofschip (t, k, f, s, ch, p). Let op v en z: kijk naar het hele werkwoord (verhuizen: z, dus verhuisde; leven: v, dus leefde). Verleng het voltooid deelwoord om d of t te horen (verhuisd → de verhuisde kast).'},
  {id:'klankgroep',naam:'Verdubbelen en verenkelen (klankgroepen)',re:/klankgroep|lettergreep|dubbel|één letter|een letter|verdubbel|verenkel|open|gesloten/,
   tip:'Klap het woord in klankgroepen. Eindigt de klankgroep op een korte klank, dan komt er een medeklinker bij (bak-ken). Eindigt hij op een lange klank, dan één klinker (ma-nen).'},
  {id:'klank',naam:'Klank-tekenkoppeling (ei/ij, au/ou, g/ch, d/t aan het eind)',re:/ei of ij|ei\/ij|au\/ou|au of ou|lange ij|korte ei|langer maken|verlengen|hond|honden|g of ch|klinkt als/,
   tip:'Bespreek de "weetwoorden": die moet je onthouden. Gebruik een woordkaart met de bekende ei- en au-woorden. Bij d/t of b/p aan het eind: maak het woord langer.'},
  {id:'hoofdletter',naam:'Hoofdletters en leestekens',re:/hoofdletter|leesteken|komma|punt|vraagteken|uitroepteken|aanhalingsteken|apostrof|trema|koppelteken/,
   tip:'Kies één afspraak per week (bijvoorbeeld hoofdletter bij namen) en laat leerlingen hun eigen tekst daar gericht op nakijken.'},
  {id:'tussenn',naam:'Tussen-n, samenstellingen en meervoud',re:/tussen-n|samenstelling|aan elkaar|los schrijven|meervoud|-en-|-e-/,
   tip:'Laat het eerste deel in het meervoud zetten: pannen → pannenkoek. Bespreek de uitzonderingen (zonnebril) apart.'},
  {id:'letterlijk',naam:'Leesvraag: antwoord niet in de tekst teruggezocht',re:/staat niet in de tekst|lees nog eens|zoek terug|staat er|letterlijk|niet gezegd/,
   tip:'Modelleer hardop: lees de vraag, onderstreep het kernwoord, zoek dat woord in de tekst en lees twee zinnen ervoor en erna.'},
  {id:'afleiden',naam:'Leesvraag: niet goed afgeleid of te ver doorgedacht',re:/afleid|aanwijzing|tussen de regels|eigen mening|te ver|niet zeker|kun je niet weten/,
   tip:'Laat leerlingen bij elk antwoord een bewijs uit de tekst aanwijzen ("Hoe weet je dat?"). Wat je niet kunt aanwijzen, is gegokt.'},
  {id:'hoofdzaak',naam:'Hoofdzaak en bijzaak verwarren',re:/bijzaak|detail|hoofdgedachte|onderwerp van|te breed|te smal|alleen over|één alinea|deel van de tekst/,
   tip:'Laat per alinea in een paar woorden opschrijven waar die over gaat. De hoofdgedachte omvat alle alinea\'s; een detail past maar bij één.'},
  {id:'verband',naam:'Verwijs- en signaalwoorden',re:/verwijs|signaalwoord|tegenstelling|oorzaak|gevolg|reden|conclusie|opsomming|verwijst/,
   tip:'Maak een kaart met signaalwoorden per soort verband. Laat bij elk signaalwoord de twee delen aanwijzen die het verbindt.'},
  {id:'mening',naam:'Feit, mening en argumentatie',re:/feit|mening|standpunt|argument|drogreden|overtuig|tekstdoel/,
   tip:'Feit: kun je controleren. Mening: iemand vindt iets. Laat leerlingen bij een argument altijd de vraag "waarom?" stellen bij het standpunt.'},
  {id:'woord',naam:'Woordbetekenis niet gekend of uit de context gemist',re:/betekent|betekenis|woord|synoniem|tegengesteld|uitdrukking|figuurlijk|context/,
   tip:'Viertakt (Verhallen): voorbewerken, betekenis uitleggen met voorbeeld, consolideren (het woord vaak laten gebruiken), controleren. Laat het woord in een eigen zin gebruiken.'},
  {id:'zinsdeel',naam:'Persoonsvorm, onderwerp en andere zinsdelen',re:/persoonsvorm|onderwerp|lijdend|meewerkend|gezegde|bepaling|zinsdeel|ontleed/,
   tip:'Gebruik steeds dezelfde proeven: tijdproef en vraagproef voor de persoonsvorm, "wie of wat + pv?" voor het onderwerp.'},
  {id:'woordsoort',naam:'Woordsoorten',re:/woordsoort|zelfstandig naamwoord|bijvoeglijk|lidwoord|voornaamwoord|bijwoord|voorzetsel|voegwoord|telwoord/,
   tip:'Laat leerlingen de proef doen (kun je er de/het voor zetten? kun je het vervoegen?) in plaats van te raden op gevoel.'},
  {id:'stijl',naam:'Formuleren: dubbelop, verkeerde verwijzing of zinsbouw',re:/dubbelop|pleonasme|tautologie|contaminatie|congruentie|enkelvoud|hun|hen|die of dat|samentrekking|zinsbouw|loopt niet|onduidelijk/,
   tip:'Laat de zin hardop lezen en vragen: kan het korter? Waar verwijst dit woord naar? Klopt enkelvoud of meervoud met het onderwerp?'},
];
function misTag(fb,tag){
  if(tag){ const m=MISCONCEPTIES.find(x=>x.id===tag); if(m) return m.naam }
  const t=String(fb||'').replace(/<[^>]+>/g,' ').toLowerCase(); if(!t.trim()) return '';
  const m=MISCONCEPTIES.find(x=>x.re.test(t)); return m?m.naam:'Overige denkfout';
}
const misTip = naam => (MISCONCEPTIES.find(m=>m.naam===naam||ontsmet(m.naam)===naam)||{}).tip||'';

// ===== Taalsteun: voorlezen, dictee en een woordenlijst met taalbegrippen =====
// Voorlezen (stem Roos via de server, of de Nederlandse stem van het apparaat) helpt leerlingen met dyslexie en NT2-leerlingen.
// Bij leesopgaven op niveau 1-2 leest de app de leestekst niet voor: daar is het zelf lezen de oefening.
// Taalbegrippen (persoonsvorm, signaalwoord, ...) zijn aan te tikken voor een korte uitleg (begrippenlijst referentiekader).
const WOORDEN = {
  'persoonsvorm':'Het werkwoord dat verandert als je de zin in een andere tijd zet. In een vraagzin staat hij vooraan.',
  'onderwerp':'Wie of wat iets doet (of is) in de zin. Vraag: wie of wat + persoonsvorm?',
  'lijdend voorwerp':'Wie of wat ondergaat de handeling. Vraag: wie of wat + gezegde + onderwerp?',
  'meewerkend voorwerp':'Aan wie of voor wie iets gedaan wordt. Vaak kun je er "aan" of "voor" voor zetten.',
  'gezegde':'Alle werkwoorden in de zin samen (werkwoordelijk gezegde). Bij een koppelwerkwoord (zijn, worden, blijven, lijken) het naamwoordelijk gezegde.',
  'bijwoordelijke bepaling':'Een zinsdeel dat zegt waar, wanneer, hoe of waarom iets gebeurt.',
  'zelfstandig naamwoord':'Een woord voor een mens, dier, ding of begrip. Je kunt er de, het of een voor zetten.',
  'bijvoeglijk naamwoord':'Een woord dat iets zegt over een zelfstandig naamwoord: de grote hond.',
  'stam':'Het hele werkwoord min -en: lopen → loop, fietsen → fiets, verhuizen → verhuis.',
  'voltooid deelwoord':'De vorm van het werkwoord na hebben of zijn: ik heb gefietst, het is gebeurd.',
  'hoofdzin':'Een zin die alleen kan staan.',
  'bijzin':'Een zin die niet alleen kan staan. Begint vaak met een voegwoord (omdat, als, dat) en de persoonsvorm staat achteraan.',
  'voegwoord':'Een woord dat zinnen of zinsdelen verbindt: en, maar, want, omdat, als, dat.',
  'verwijswoord':'Een woord dat verwijst naar iets wat al eerder genoemd is: hij, die, dat, dit, daar, deze.',
  'signaalwoord':'Een woord dat het verband tussen zinnen aangeeft: maar (tegenstelling), want (reden), daardoor (gevolg), dus (conclusie).',
  'hoofdgedachte':'Het belangrijkste dat de schrijver in de tekst wil zeggen, in één zin.',
  'kernzin':'De zin in een alinea met de belangrijkste informatie. Vaak de eerste zin.',
  'alinea':'Een stukje tekst over één deelonderwerp. Tussen alinea\'s staat een witregel of een inspringing.',
  'standpunt':'De mening die de schrijver verdedigt.',
  'tegenargument':'Een argument tegen het standpunt van de schrijver.',
  'drogreden':'Een argument dat overtuigend lijkt, maar niet deugt.',
  'synoniem':'Een woord met (bijna) dezelfde betekenis: blij en vrolijk.',
  'figuurlijk':'Niet echt bedoeld, maar als beeld: "Hij heeft een hart van goud."',
  'tekstdoel':'Waarom iemand de tekst schreef: informeren, overtuigen, amuseren of instrueren.',
  'tekstsoort':'Het soort tekst: verhaal, nieuwsbericht, betoog, uitleg, instructie, brief.',
  'verkleinwoord':'Een woord voor iets kleins: huisje, boompje, bloemetje.',
  'samenstelling':'Een woord dat uit twee (of meer) woorden bestaat: voetbal + veld = voetbalveld.',
  'voorvoegsel':'Een stukje voor een woord dat de betekenis verandert: on- (oneerlijk), ver- (verkopen).',
  'achtervoegsel':'Een stukje achter een woord: -heid (vrijheid), -baar (leesbaar), -lijk (eerlijk).',
  'klankgroep':'Een stukje van een woord dat je in één keer zegt: ba-naan, bak-ker.',
};
const WOORD_RE = new RegExp('\\b('+Object.keys(WOORDEN).sort((a,b)=>b.length-a.length).map(w=>w.replace(/ /g,'\\s')).join('|')+')\\b','i');
function woordenMarkeren(root){
  if(!root) return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest('button,abbr,.term,svg,input,select,textarea,script')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
  const gehad=new Set();
  nodes.forEach(n=>{ const m=n.nodeValue.match(WOORD_RE); if(!m) return; const k=m[1].toLowerCase().replace(/\s+/g,' '); if(gehad.has(k)||!WOORDEN[k]) return; gehad.add(k);
    const r=document.createRange(); r.setStart(n,m.index); r.setEnd(n,m.index+m[1].length);
    const s=document.createElement('button'); s.type='button'; s.className='term'; s.textContent=m[1]; s.title=WOORDEN[k]; s.onclick=e=>{ e.preventDefault(); toonWoord(k) }; r.deleteContents(); r.insertNode(s) });
}
function toonWoord(k){ melding(`<b>${esc(k)}</b>: ${esc(WOORDEN[k])}`) }
// voorlezen: met de stem "Roos" (ElevenLabs, via de server) als die aan staat, anders met de Nederlandse stem van het apparaat.
// Alleen de opgavetekst gaat naar de server, nooit gegevens van de leerling. Elke zin wordt op het apparaat bewaard, zodat hij maar één keer tekens kost.
let STEM={uit:false,audio:null,bezig:false,actief:(()=>{ try{ return localStorage.getItem('gon-stem-actief')==='1' }catch(e){ return false } })()};
function voorleesTekst(){
  const el=document.querySelector('#qbody'); if(!el) return '';
  const kloon=el.cloneNode(true); kloon.querySelectorAll('svg,input,select,.dicteeknop,#padTerug,.l').forEach(x=>x.remove());
  if(Q&&Q.it&&Q.it.dom==='L'&&Q.it.niv<=2) kloon.querySelectorAll('.leestekst').forEach(x=>x.remove());   // zelf lezen is hier de oefening
  kloon.querySelectorAll('.optie,.sabstap,li').forEach(o=>{ o.textContent=' '+o.textContent.trim().replace(/[.?!]?$/,'. ') }); kloon.querySelectorAll('p,div,h2,h3').forEach(e=>e.append(' '));
  return kloon.textContent.replace(/…+|_{2,}/g,' puntje puntje puntje ').replace(/\s+/g,' ').trim();
}
function stopVoorlezen(){ try{ if(STEM.audio){ STEM.audio.pause(); STEM.audio=null } }catch(e){} try{ speechSynthesis.cancel() }catch(e){} STEM.bezig=false }
const bezigMetVoorlezen=()=>STEM.bezig||!!(window.speechSynthesis&&speechSynthesis.speaking);
// dictee: één woord of zin uitspreken (rustig tempo)
function spreek(t){ stopVoorlezen(); STEM.bezig=true; stemRoos(t).then(ok=>{ if(!ok){ STEM.bezig=false; apparaatStem(t,Math.min(t.length>120?.9:.8,leesTempo())) } }) }
function voorlezen(){
  if(bezigMetVoorlezen()){ stopVoorlezen(); return }
  const t=voorleesTekst(); if(!t) return;
  STEM.bezig=true;
  stemRoos(t).then(ok=>{ if(!ok){ STEM.bezig=false; apparaatStem(t) } });
}
const STEM_SLEUTEL='gon-stem';
// ----- stem van het apparaat: altijd een Nederlandse (nl-NL) stem, rustig tempo -----
// Veel apparaten hebben ook een Vlaamse stem (nl-BE, bv. "Ellen" op iPad/Mac, "Arnaud"/"Dena" in Edge). Die kwam vaak als eerste
// uit de lijst. We geven daarom elke stem punten en kiezen de beste uit Nederland. Chrome laadt de stemmen pas na een moment in.
const STEM_VL=/belg|vlaams|flemish|ellen|arnaud|dena\b/i;
function stemScore(v){
  const lang=String(v.lang||'').replace('_','-').toLowerCase(), naam=String(v.name||'');
  if(!/^nl/.test(lang)&&!/dutch|nederlands/i.test(naam)) return -1;
  let p=10;
  if(lang==='nl-nl') p+=100; else if(lang!=='nl-be') p+=40;
  if(lang==='nl-be'||STEM_VL.test(naam)) p-=8;     // Vlaams: alleen als er niets anders is
  if(/natural|online|neural|premium|enhanced|verbeterd/i.test(naam)) p+=25;     // Edge/Safari: de mooiere stemmen
  if(/google/i.test(naam)) p+=20;                                               // Chrome en Chromebook: "Google Nederlands"
  if(/xander|claire|fenna|colette|maarten|laura|frank|hanna|ruben/i.test(naam)) p+=8;
  return p;
}
let _stem=null, _stemGezocht=false;
function besteStem(){
  if(!('speechSynthesis' in window)) return null;
  const lijst=speechSynthesis.getVoices()||[]; if(!lijst.length) return null;
  let beste=null, top=-1; lijst.forEach(v=>{ const p=stemScore(v); if(p>top){ top=p; beste=v } });
  _stemGezocht=true; _stem=top>=0?beste:null; return _stem;
}
function stemmenKlaar(){
  return new Promise(ok=>{
    if(!('speechSynthesis' in window)) return ok(null);
    if(speechSynthesis.getVoices().length) return ok(besteStem());
    let klaar=false; const af=()=>{ if(klaar) return; klaar=true; ok(besteStem()) };
    try{ speechSynthesis.addEventListener('voiceschanged',af,{once:true}) }catch(e){}
    setTimeout(af,1200);
  });
}
try{ if('speechSynthesis' in window){ speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged',()=>{ _stem=null; besteStem() }) } }catch(e){}
// tempo: groep 3–4 (niveau 1–2) het rustigst, daarna iets sneller. Met de knop 🐢 kan het nog langzamer.
const leesLangzaam=()=>{ try{ if(typeof S!=='undefined'&&S&&S.leesLangzaam!==undefined) return !!S.leesLangzaam; return localStorage.getItem(STEM_SLEUTEL+'-langzaam')==='1' }catch(e){ return false } };
function zetLeesLangzaam(aan){
  try{ if(typeof S!=='undefined'&&S){ S.leesLangzaam=aan; bewaar(false) } }catch(e){}
  try{ localStorage.setItem(STEM_SLEUTEL+'-langzaam',aan?'1':'0') }catch(e){}
  const b=document.getElementById('tempoKnop'); if(b){ b.textContent=aan?'🐢 Langzaam':'🐇 Gewoon tempo'; b.classList.toggle('aan',aan) }
  if(bezigMetVoorlezen()){ stopVoorlezen(); setTimeout(()=>{ try{ voorlezen() }catch(e){} },150) }
}
function leesNiveau(){ try{ if(typeof Q!=='undefined'&&Q&&Q.it&&Q.it.niv) return Q.it.niv; if(typeof S!=='undefined'&&S&&S.niv) return S.niv }catch(e){} return 6 }
function leesTempo(){ const n=leesNiveau(); const t=n<=2?.75:n<=4?.85:.95; return leesLangzaam()?Math.round(t*.8*100)/100:t }
// ElevenLabs-stem: dezelfde verhouding, maar die stem praat van zichzelf al rustiger
const roosTempo=()=>Math.max(.7,Math.min(1,leesTempo()+.1));
function zinnen(t){ return String(t).replace(/([.!?])\s+/g,'$1\n').split('\n').map(z=>z.trim()).filter(Boolean) }   // alleen bij punt + spatie: 1.000 blijft heel
function apparaatStem(t,tempo){
  if(!('speechSynthesis' in window)){ melding('Voorlezen werkt niet in deze browser.'); return }
  const s=window.speechSynthesis; s.cancel();
  const r=tempo||leesTempo();
  STEM.bezig=true;
  stemmenKlaar().then(stem=>{
    if(!STEM.bezig) return;   // intussen gestopt
    STEM.bezig=false;
    // zin voor zin: geeft een korte rustpauze en voorkomt dat Chrome lange teksten halverwege afbreekt
    zinnen(t).forEach(z=>{ const u=new SpeechSynthesisUtterance(z); u.lang=stem?stem.lang:'nl-NL'; if(stem) try{ u.voice=stem }catch(e){} u.rate=r; u.pitch=1; s.speak(u) });
  });
}
async function stemSleutel(t){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('roos|'+t)); return [...new Uint8Array(b)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('') }
async function stemRoos(t){
  if(STEM.uit||!serverModus()||t.length>400||!window.crypto||!crypto.subtle) return false;
  try{
    const k=await stemSleutel(t), url='https://stem.geschiedenisopniveau.local/'+k; let blob=null, cache=null;
    try{ cache=await caches.open('gon-stem'); const hit=await cache.match(url); if(hit) blob=await hit.blob() }catch(e){}
    if(!blob){
      const j=await fetch(DATA_ENDPOINT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({actie:'tts',tekst:t})}).then(r=>r.json());
      if(!j.ok||!j.audio){ if(j.uit||j.op||/Onbekende actie/i.test(j.fout||'')){ STEM.uit=true; if(j.uit){ STEM.actief=false; try{ localStorage.removeItem('gon-stem-actief') }catch(e){} } } return false }
      const bin=atob(j.audio), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
      blob=new Blob([u8],{type:j.mime||'audio/mpeg'});
      try{ if(cache) await cache.put(url,new Response(blob.slice(0),{headers:{'Content-Type':blob.type}})) }catch(e){}
    }
    if(!STEM.bezig) return true;   // intussen gestopt
    const a=new Audio(URL.createObjectURL(blob)); STEM.audio=a; try{ a.preservesPitch=true; a.playbackRate=roosTempo() }catch(e){} a.onended=()=>{ STEM.bezig=false; STEM.audio=null };
    await a.play(); if(!STEM.actief){ STEM.actief=true; try{ localStorage.setItem('gon-stem-actief','1') }catch(e){} } return true;
  }catch(e){ return false }
}
// ----- docent: voorleesstem aan/uit en verbruik -----
async function docStem(aan){
  if(DOC.data&&DOC.data.lokaal){ melding('Dit werkt alleen met de server.'); return }
  try{ DOC.stem=await api('steminstelling',Object.assign({docentcode:DOC.code},aan===undefined?{}:{aan})); if(aan!==undefined){ STEM.uit=!aan } go('docentStem') }
  catch(e){ melding(/Onbekende actie/i.test(e.message)?'Implementeer eerst de nieuwe versie van Code.gs.':esc(e.message)) }
}
SCHERMEN.docentStem=function(){
  const s=DOC.stem||{}; const pct=s.max?Math.round(100*s.gebruikt/s.max):0;
  return `<div class="wrap smal"><div class="top"><h1>Voorleesstem</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button></div><div class="kaart">
   <p style="margin-top:0">Status: <b>${!s.ingesteld?'nog niet ingesteld':s.aan?'aan (stem van ElevenLabs)':'uit (stem van het apparaat)'}</b></p>
   ${s.ingesteld?`<p>Verbruik deze maand: <b>${s.gebruikt} van ${s.max}</b> tekens (${pct}%).</p>${balk(pct,'var(--knop)')}<p class="zacht klein">Is het maximum bereikt, dan leest de app voor met de stem van het apparaat. Een zin die al eens is voorgelezen, kost op hetzelfde apparaat geen tekens meer.</p>`:
   `<p class="zacht">Vul in Apps Script bij Projectinstellingen › Scripteigenschappen <b>ELEVENLABS_KEY</b> en <b>ELEVENLABS_VOICE</b> in en implementeer opnieuw.</p>`}
   ${s.fout?`<p class="zacht klein">Laatste melding van ElevenLabs: ${esc(s.fout)}</p>`:''}
   <div class="voet" style="justify-content:flex-start">${s.ingesteld?(s.aan?`<button class="knop zacht" onclick="docStem(false)">Stem uitzetten</button>`:`<button class="knop" onclick="docStem(true)">Stem aanzetten</button>`):''}<button class="knop zacht" onclick="docStem()">Vernieuwen</button></div></div></div>`;
};

// ===== Docentendashboard: klassenoverzicht, leerlingdetail, hardnekkige fouten, klasinstellingen en export =====
let DOC={code:'',data:null,klas:''};
function metStaat(st,f){ const oud=S; S=Object.assign(nieuweStaat(),st); try{ return f() } finally { S=oud } }

SCHERMEN.docentLogin=function(){
  if(gsMaster()&&serverModus()&&!DOC.data&&!DOC.masterBezig){ DOC.masterBezig=true; setTimeout(()=>masterIn(gsMasterCode(),true),0) }
  return `<div class="wrap" style="max-width:520px"><div class="kaart"><span class="eyebrow" style="color:var(--knop)">Docent</span><h2 style="margin:6px 0 10px">Docentendashboard</h2>
   ${serverModus()?`<label class="label">Docentcode</label><input type="password" id="dCode" autocomplete="off" autocapitalize="off" onkeydown="if(event.key==='Enter')docentIn()"><div class="voet"><button class="knop vol" onclick="docentIn()">Inloggen</button></div>`:
   `<p class="zacht">Testmodus: er is nog geen server ingesteld. Je ziet alleen de leerling op dit apparaat.</p><div class="voet"><button class="knop vol" onclick="docentLokaal()">Bekijk leerling op dit apparaat</button></div>
   <label class="label">Ontwikkelaarscode</label><input type="password" id="dCode" autocomplete="off" autocapitalize="off" onkeydown="if(event.key==='Enter')docentIn()"><div class="voet"><button class="knop zacht" onclick="docentIn()">Ontgrendel</button></div>`}
   <div class="voet" style="justify-content:flex-start"><button class="terug" onclick="go(S&&S.naam?'home':'inloggen')">← Terug</button></div></div></div>`;
};
async function docentIn(){
  const code=$('#dCode')?$('#dCode').value.trim():''; if(!code) return;
  if(/^demo$/i.test(code)) return docentDemo();
  if(await gsMasterIn(code)) return masterIn(gsMasterCode(),false);
  try{ const j=await api('overzicht',{docentcode:code}); DOC.code=code; DOC.data=j; go('docent') }catch(e){ melding(esc(e.message)) }
}
// master-ontwikkelaarscode (master.js): ontwikkelaarsmodus aan en, als de server de code kent, het docentendashboard
// auto = vanzelf ingelogd met de opgeslagen code: dan de ontwikkelaarsmodus niet opnieuw aanzetten
async function masterIn(code,auto){
  if(!DEV&&!auto){ if(!devZetAan()){ melding('Opslaan lukt niet op dit apparaat.'); return } location.hash=serverModus()?'#docent':''; location.reload(); return }
  if(!serverModus()) return go(DEV?'dev':'docentLogin');
  try{ const j=await api('overzicht',{docentcode:code}); DOC.code=code; DOC.data=j; go('docent') }
  catch(e){ go(DEV?'dev':'docentLogin'); melding((DEV?'Ontwikkelaarsmodus staat aan. ':'')+'Docentendashboard: '+esc(e.message)+' (zet MASTER_CODE in de scripteigenschappen van de server).') }
}
// demo voor een presentatie: verzonnen leerlingen (alleen nummers), niets naar een server
function docentDemo(){
  let z=17; const rnd=()=>(z=(z*9301+49297)%233280)/233280; const kl=['groep 6','groep 7']; const L=[];
  kl.forEach(k=>{ const g=+k.split(' ')[1]; for(let i=1;i<=26;i++){ const nr=String(i).padStart(2,'0'), niv=Math.max(1,Math.min(8,g-2+Math.round((rnd()-.45)*3))), pc=()=>Math.round(25+rnd()*72);
    const r={'Leerling-ID':`G${g}-${nr}`,'Naam':`Groep ${g} nr ${nr}`,'Klas':k,'Herstelcode':'demo','Laatst gezien':Date.now()-Math.floor(rnd()*6)*864e5,'Huidig niveau':niv,'Hoogst ontgrendeld':niv,
      'Oefentijd totaal (min)':Math.round(60+rnd()*400),'Oefentijd deze week (min)':Math.round(rnd()*75),'Opgaven gemaakt':Math.round(40+rnd()*600),'Open fouten':Math.round(rnd()*12),'Zeker én fout (open)':Math.round(rnd()*4),'Toetsen geslaagd':Math.round(rnd()*2),Signalen:[]};
    KOLOM.forEach(c=>r[c]=pc()); L.push(r) } });
  DOC.code='DEMO'; DOC.klas=''; DOC.data={klassen:kl,leerlingen:L,topfouten:[],klasinst:{},lokaal:true,demo:true}; go('docent');
}
function docentLokaal(){
  if(!S||!S.naam){ melding('Er staat geen leerling op dit apparaat.'); return }
  const r={'Leerling-ID':S.id,'Naam':S.naam,'Klas':S.klas,'Herstelcode':S.code,'Laatst gezien':S.upd,'Huidig niveau':S.niv,'Hoogst ontgrendeld':S.max,'Oefentijd totaal (min)':Math.round(S.tijd/60),'Oefentijd deze week (min)':Math.round((S.week[weekId()]||0)/60),'Opgaven gemaakt':S.aantal,
    ...Object.fromEntries(DOMEINEN.map(d=>[d.naam+' %',domB(S.niv,d.id)])),'Open fouten':fbOpen().length,'Zeker én fout (open)':fbOpen().filter(([k,f])=>f.zf).length,'Toetsen geslaagd':Object.keys(S.diplomas).length};
  DOC.data={klassen:KLASSEN,leerlingen:[r],topfouten:[],klasinst:{},lokaal:true}; go('docent');
}
async function docentVernieuw(){ if(DOC.data&&DOC.data.lokaal) return docentLokaal(); try{ DOC.data=await api('overzicht',{docentcode:DOC.code}); go('docent') }catch(e){ melding(esc(e.message)) } }

const KOLOM=['Lezen %','Woordenschat %','Spelling %','Grammatica en schrijven %'];
SCHERMEN.docent=function(){
  if(!DOC.data) return SCHERMEN.docentLogin();
  const d=DOC.data; const ll=d.leerlingen.filter(l=>!DOC.klas||l.Klas===DOC.klas).sort((a,b)=>String(a.Klas).localeCompare(String(b.Klas))||String(a.Naam).localeCompare(String(b.Naam)));
  const pc=v=>v===''||v==null?'<td class="zacht">–</td>':`<td><span class="pctcel ${v>=80?'hoog':v<50?'laag':''}">${v}%</span></td>`;
  const perNiv={}; ll.forEach(l=>{ const n=l['Huidig niveau']||0; perNiv[n]=(perNiv[n]||0)+1 });
  const inst=DOC.klas&&d.klasinst?d.klasinst[DOC.klas]:null;
  return `<div class="wrap"><div class="top"><h1>Docentendashboard</h1><button class="knop zacht klein" onclick="docentVernieuw()">↻ Vernieuwen</button><button class="knop zacht klein" onclick="docAnalyse()">Analyse van de vragen</button><button class="knop zacht klein" onclick="docEffect()">Effectmeting</button><button class="knop zacht klein" onclick="docStem()">Voorleesstem</button><button class="knop zacht klein" onclick="exportCsv()">CSV</button><button class="knop zacht klein" onclick="exportJson()">JSON</button>${d.lokaal?'':(DEV?'<button class="knop zacht klein" onclick="go(\'dev\')">🛠 Ontwikkelaar</button>':'<button class="knop zacht klein" onclick="devAan()">🛠 Ontwikkelaarsmodus</button>')}</div>
   <div class="nivkeuze klassen"><button class="${!DOC.klas?'aan':''}" onclick="DOC.klas='';go('docent')">Alle klassen</button>${d.klassen.map(k=>`<button class="${DOC.klas===k?'aan':''}" onclick="DOC.klas='${esc(k)}';go('docent')">${esc(k)}</button>`).join('')}</div>
   <div class="statstrook" style="margin:16px 0 22px"><div><small>Leerlingen</small><span class="getal">${ll.length}</span></div><div><small>Gemiddeld niveau</small><span class="getal">${ll.length?nl(ll.reduce((s,l)=>s+(+l['Huidig niveau']||0),0)/ll.length,1):'–'}</span></div><div><small>Opgaven deze selectie</small><span class="getal">${ll.reduce((s,l)=>s+(+l['Opgaven gemaakt']||0),0)}</span></div><div><small>Verdeling niveaus</small><span class="klein">${Object.keys(perNiv).sort().map(n=>`N${n}: ${perNiv[n]}`).join(' · ')||'–'}</span></div></div>
   ${inst?`<div class="kaart" style="margin-bottom:18px"><b>Instellingen ${esc(DOC.klas)}</b> <label style="margin-left:16px"><input type="checkbox" ${inst.toetsVrij?'checked':''} onchange="klasInst('${esc(DOC.klas)}',this.checked)"> Niveautoets mag automatisch open</label>${opdrachtDocentHtml(DOC.klas,inst)}${klasRegioHtml(DOC.klas,inst)}</div>`:''}
   ${serverMeldingHtml()}
   ${terugblikHtml(d)}
   ${signaalSamenvatting(ll)}
   <div class="kaart tabelwrap"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th>${KOLOM.map(k=>`<th>${k.replace(' %','').replace('Grammatica en schrijven','Zinnen')}</th>`).join('')}<th>Open fouten</th><th>Zeker&nbsp;én&nbsp;fout</th><th>Toetsen</th><th>Min. week</th><th>Laatst</th><th>Signalen</th><th>ID / code</th></tr></thead><tbody>
   ${ll.map(l=>`<tr class="klik" onclick="docentLeerling('${esc(l['Leerling-ID'])}')"><td><b>${esc(l.Naam)}</b></td><td>${esc(l.Klas)}</td><td><b>${l['Huidig niveau']||'–'}</b></td>${KOLOM.map(k=>pc(l[k])).join('')}<td>${l['Open fouten']||0}</td><td>${l['Zeker én fout (open)']?`<b style="color:var(--fout)">${l['Zeker én fout (open)']}</b>`:0}</td><td>${l['Toetsen geslaagd']||0}</td><td>${l['Oefentijd deze week (min)']||0}</td><td>${datumKort(l['Laatst gezien'])}</td><td class="klein">${signalenHtml(l)}</td><td class="zacht klein">${esc(l['Leerling-ID'])}<br>${esc(l.Herstelcode||'')}</td></tr>`).join('')||'<tr><td colspan="13" class="zacht">Nog geen leerlingen.</td></tr>'}
   </tbody></table></div>
   ${d.topmisc&&d.topmisc.length?`<h2 class="sectie">Denkfouten${DOC.klas?' in '+esc(DOC.klas):''}</h2><p class="zacht klein">Fouten gegroepeerd per misconceptie, over alle leerdoelen heen. Begin bij de bovenste: die komt bij de meeste leerlingen voor.</p><div class="kaart tabelwrap"><table><thead><tr><th>Denkfout</th><th>Leerlingen</th><th>Keer</th><th>Waarvan zeker</th><th>Komt voor bij</th><th>Tip voor een mini-instructie</th></tr></thead><tbody>${d.topmisc.map(t=>`<tr><td><b>${esc(t.naam)}</b></td><td>${t.leerlingen}</td><td>${t.keer}</td><td>${t.zeker}</td><td class="klein">${t.leerdoelen.map(x=>esc(LD[x]?LD[x].naam:x)).join('<br>')}</td><td class="klein">${esc(misTip(t.naam))}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${instructieGroepjesHtml(d)}
   ${d.topfouten&&d.topfouten.length?`<h2 class="sectie">Hardnekkigste fouten${DOC.klas?' in '+esc(DOC.klas):''}</h2><div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Niveau</th><th>Domein</th><th>Keer fout</th><th>Waarvan zeker</th><th>Leerlingen</th></tr></thead><tbody>${d.topfouten.map(t=>`<tr><td>${esc(LD[t.leerdoel]?LD[t.leerdoel].naam:t.leerdoel)}</td><td>${t.niveau}</td><td>${esc(t.domein)}</td><td>${t.keer}</td><td>${t.zeker}</td><td>${t.leerlingen}</td></tr>`).join('')}</tbody></table></div>`:''}
   </div>`;
};
// ---------- signalen: wie oefent niet, wie zit vast, wie klikt zonder te lezen ----------
function signalenVan(l){ const s=[]; const laatst=+l['Laatst gezien']||0;
  if(laatst&&Date.now()-laatst>7*DAG) s.push({k:'stil',t:`${Math.floor((Date.now()-laatst)/DAG)} dagen niet geoefend`});
  (l.Signalen||[]).forEach(x=>{ const t=String(x.tekst||''); s.push({k:/^vastgelopen/.test(t)?'vast':/^snel/.test(t)?'snel':'overig',t:(/^vastgelopen/.test(t)?'Vastgelopen':/^snel/.test(t)?'Klikt snel zonder te lezen':t.split(' · ')[0])+' ('+datumKort(x.tijd)+')'}) });
  return s }
function signalenHtml(l){ const s=signalenVan(l); return s.length?s.map(x=>`<span class="chip ${x.k==='stil'?'zacht':'rood'}" title="${esc(x.t)}">${esc(x.t)}</span>`).join(' '):'' }
function signaalSamenvatting(ll){ const tel=k=>ll.filter(l=>signalenVan(l).some(x=>x.k===k)).length; const a=tel('stil'),b=tel('vast'),c=tel('snel'); if(!a&&!b&&!c) return '';
  return `<div class="kaart melden" style="margin-bottom:18px"><b>Signalen:</b> ${[b?`${b} leerling(en) vastgelopen (minder dan 40% goed in de laatste 10 opgaven)`:'',c?`${c} leerling(en) klikken snel zonder te lezen`:'',a?`${a} leerling(en) al een week niet geoefend`:''].filter(x=>x).join(' · ')}. Zie de kolom Signalen.</div>` }

// ---------- opdracht klaarzetten voor een klas ----------
function opdrachtDocentHtml(klas,inst){ const o=inst.opdracht; const nivs=NIVEAUS.map(x=>`<option value="${x.n}">Niveau ${x.n} · ${esc(x.ref)}</option>`).join('');
  return `<div style="margin-top:12px"><b>Opdracht voor de klas</b> ${o?`<span class="chip">${esc(o.titel)}${o.tot?' · tot '+esc(o.tot):''}</span> <button class="knop zacht klein" onclick="opdrachtOpslaan('${esc(klas)}',null)">Opdracht weghalen</button>`:'<span class="zacht klein">geen</span>'}
   <div class="opdrachtform" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select id="oNiv" onchange="opdrachtLeerdoelen()" aria-label="Niveau">${nivs}</select><select id="oDom" onchange="opdrachtLeerdoelen()" aria-label="Domein"><option value="">Alle domeinen</option>${DOMEINEN.map(d=>`<option value="${d.id}">${d.naam}</option>`).join('')}</select><select id="oLd" aria-label="Leerdoel"><option value="">Alle leerdoelen</option></select><input type="number" id="oN" value="10" min="5" max="40" style="width:80px" aria-label="Aantal opgaven"><input type="date" id="oTot" aria-label="Tot en met"><button class="knop klein" onclick="opdrachtOpslaan('${esc(klas)}')">Klaarzetten</button></div>
   <p class="zacht klein">Leerlingen zien de opdracht bovenaan hun dashboard tot en met de datum. Tip: zet een opdracht klaar bij het blok dat de klas nu in de methode heeft.</p></div>` }
function opdrachtLeerdoelen(){ const n=+$('#oNiv').value, d=$('#oDom').value; $('#oLd').innerHTML='<option value="">Alle leerdoelen</option>'+LDS.filter(l=>l.niv===n&&(!d||l.dom===d)).map(l=>`<option value="${l.id}">${esc(l.naam)}</option>`).join('') }
async function opdrachtOpslaan(klas,leeg){
  let opdracht=null;
  if(leeg!==null){ const niv=+$('#oNiv').value, dom=$('#oDom').value, ld=$('#oLd').value; const titel=ld?LD[ld].naam:dom?`${DOM[dom].naam} · Niveau ${niv}`:`Niveau ${niv} gemengd`;
    opdracht={titel,niv,dom:ld?LD[ld].dom:dom||undefined,ld:ld||undefined,n:+$('#oN').value||10,tot:$('#oTot').value||undefined} }
  try{ const j=await api('klasinstelling',{docentcode:DOC.code,klas,opdracht}); DOC.data.klasinst[klas]=j.klasinst; melding(opdracht?'Opdracht klaargezet.':'Opdracht weggehaald.'); go('docent') }catch(e){ melding(esc(e.message)) }
}
async function klasInst(klas,vrij){ try{ const j=await api('klasinstelling',{docentcode:DOC.code,klas,toetsVrij:vrij}); DOC.data.klasinst[klas]=j.klasinst; melding('Opgeslagen') }catch(e){ melding(esc(e.message)) } }
async function docentLeerling(id){
  let j;
  if(DOC.data.demo&&(!S||!S.naam)){ melding('In de demo zijn de leerlingen verzonnen. Kies op de startpagina "Bekijk de demo" om als leerling rond te kijken.',7000); return }
  if(DOC.data.lokaal) j={leerling:{id:S.id,naam:S.naam,klas:S.klas,code:S.code},staat:S,fouten:[],toetsen:S.toetsen.map(t=>({'Datum/tijd':t.tijd,'Niveau':t.niveau,'Poging':t.poging,'Totaal %':t.totaal,'Geslaagd':t.geslaagd?'ja':'nee','Terug naar domeinen':(t.terug||[]).map(d=>DOM[d].naam).join(', ')}))};
  else try{ j=await api('leerling',{docentcode:DOC.code,id}) }catch(e){ melding(esc(e.message)); return }
  DOC.detail=j; go('docentLeerling');
}
SCHERMEN.docentLeerling=function(){
  const j=DOC.detail; const st=j.staat||{};
  return metStaat(st,()=>{
    const n=S.niv||1; const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(b[1].keer-a[1].keer));
    return `<div class="wrap"><div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>${esc(j.leerling.naam)}</h1><span class="chip">${esc(j.leerling.klas)}</span><span class="chip">Niveau ${S.niv||'–'}</span><button class="knop zacht klein" onclick="exportLeerling()">JSON</button></div>
    <p class="zacht">ID ${esc(j.leerling.id)} · herstelcode ${esc(j.leerling.code)} · ${S.aantal||0} opgaven · ${Math.round((S.tijd||0)/60)} minuten · instaptoets: ${S.plaatsing?`Niveau ${S.plaatsing.niv} (${datumKort(S.plaatsing.tijd)})${S.plaatsing.profiel?' · per domein: '+DOMEINEN.map(d=>d.kort+' '+S.plaatsing.profiel[d.id]).join(', '):''}`:'nog niet gemaakt'}</p>
    ${docentExtraHtml()}
    <div class="gotdash docent"><aside class="kaart totaal"><h3 class="kaartkop">Niveau ${n}</h3>${ringenSvg(DOMEINEN.map(d=>({b:domB(n,d.id),k:d.k})),nivB(n)+'%')}
      <div class="legenda">${DOMEINEN.map(d=>`<span><i style="background:${d.k}"></i>${d.kort} ${domB(n,d.id)}%</span>`).join('')}</div></aside>
     <div class="kaart"><h3 class="kaartkop">Voortgang per niveau</h3><div class="tabelwrap"><table><thead><tr><th>Niveau</th>${DOMEINEN.map(d=>`<th>${d.kort}</th>`).join('')}<th>Toets</th></tr></thead><tbody>${NIVEAUS.filter(x=>x.n<=Math.max(n,S.max||0)).map(x=>`<tr><td><b>${x.n}</b> <small class="zacht">${x.ref}</small></td>${DOMEINEN.map(d=>`<td>${domB(x.n,d.id)}%</td>`).join('')}<td>${S.diplomas[x.n]?'🎓 '+S.diplomas[x.n].score+'%':''}</td></tr>`).join('')}</tbody></table></div>
      <h3 class="kaartkop" style="margin-top:18px">Onderdelen op Niveau ${n}</h3>${DOMEINEN.map(d=>`<p class="klein" style="margin:4px 0"><b style="color:${d.k}">${d.kort}:</b> ${SUBDOMEINEN[d.id].map(s=>{const b=subB(n,d.id,s.id);return b===null?'':`${esc(s.naam)} ${b}%`}).filter(x=>x).join(' · ')}</p>`).join('')}</div></div>
    <h2 class="sectie">Foutenbank (open)</h2><div class="kaart tabelwrap"><table><thead><tr><th></th><th>Leerdoel</th><th>Niveau</th><th>Domein</th><th>Keer fout</th><th>Laatste antwoord</th><th>Goed</th><th>Herhaald goed</th></tr></thead><tbody>${open.map(([k,f])=>`<tr><td>${f.zf?'<b style="color:var(--fout)" title="Zeker én fout">!</b>':''}</td><td>${esc(LD[k].naam)}</td><td>${LD[k].niv}</td><td>${DOM[LD[k].dom].kort}</td><td>${f.keer||1}</td><td>${esc(f.gegeven||'')}</td><td>${esc(f.juist||'')}</td><td>${f.rij||0}/${f.nodig}</td></tr>`).join('')||'<tr><td colspan="8" class="zacht">Geen open fouten.</td></tr>'}</tbody></table></div>
    <h2 class="sectie">Toetsen</h2><div class="kaart tabelwrap"><table><thead><tr><th>Datum</th><th>Soort</th><th>Niveau</th><th>Poging</th><th>Totaal</th><th>Geslaagd</th><th>Terug naar</th></tr></thead><tbody>${(j.toetsen||[]).slice().reverse().map(t=>`<tr><td>${datumKort(t['Datum/tijd'])}</td><td>${esc(t.Soort||'Niveautoets')}</td><td>${t.Niveau}</td><td>${t.Poging||''}</td><td>${t['Totaal %']}%</td><td>${t.Geslaagd}</td><td>${esc(t['Terug naar domeinen']||'')}</td></tr>`).join('')||'<tr><td colspan="7" class="zacht">Nog geen toetsen.</td></tr>'}</tbody></table></div>
    ${(j.fouten||[]).length?`<h2 class="sectie">Laatste fouten</h2><div class="kaart tabelwrap"><table><thead><tr><th>Datum</th><th>Niveau</th><th>Leerdoel</th><th>Vraagtype</th><th>Antwoord</th><th>Goed</th><th>Zeker/gok</th><th>Fouttype</th></tr></thead><tbody>${j.fouten.slice(-40).reverse().map(f=>`<tr><td>${datumKort(f['Datum/tijd'])}</td><td>${f.Niveau}</td><td>${esc(LD[f.Leerdoel]?LD[f.Leerdoel].naam:f.Leerdoel)}</td><td>${esc(f.Vraagtype)}</td><td>${esc(f['Gegeven antwoord'])}</td><td>${esc(f['Juiste antwoord'])}</td><td>${esc(f['Zeker/gok'])}</td><td>${esc(f.Fouttype)}</td></tr>`).join('')}</tbody></table></div>`:''}
    </div>`;
  });
};
function download(naam,tekst,type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([tekst],{type})); a.download=naam; document.body.appendChild(a); a.click(); setTimeout(()=>a.remove(),100) }
function exportCsv(){
  const ll=DOC.data.leerlingen.filter(l=>!DOC.klas||l.Klas===DOC.klas); if(!ll.length) return;
  const kop=Object.keys(ll[0]); const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  download('gesniveau-'+(DOC.klas||'alle')+'-'+vandaag()+'.csv','﻿'+[kop.map(q).join(';')].concat(ll.map(l=>kop.map(k=>q(l[k])).join(';'))).join('\n'),'text/csv');
}
function exportJson(){ download('gesniveau-'+vandaag()+'.json',JSON.stringify(DOC.data,null,1),'application/json') }
function exportLeerling(){ download('gesniveau-'+DOC.detail.leerling.id+'.json',JSON.stringify(DOC.detail,null,1),'application/json') }

// ---------- itemanalyse: welke leerdoelen zijn te makkelijk of te moeilijk? ----------
async function docAnalyse(){
  let items;
  if(DOC.data.lokaal){ items=Object.keys(S.ld).filter(k=>S.ld[k].p3).map(k=>({ld:k,pogingen:S.ld[k].p3,goed:S.ld[k].g3||0,zekerFout:S.ld[k].zf3||0,leerlingen:1})) }
  else try{ items=(await api('analyse',{docentcode:DOC.code,klas:DOC.klas})).items }catch(e){ melding(esc(e.message)); return }
  DOC.sj=null; if(!DOC.data.lokaal) try{ const j=await api('itemanalyse',{docentcode:DOC.code}); DOC.sj=j.sjablonen||[]; DOC.sjMin=j.min||30 }catch(e){ DOC.sj=null }
  DOC.analyse=items.filter(x=>LD[x.ld]).map(x=>Object.assign(x,{p:Math.round(100*x.goed/x.pogingen),zf:Math.round(100*x.zekerFout/x.pogingen)})); go('docentAnalyse');
}
const signaal = x => x.pogingen<10?['te weinig data','zacht']:x.p>=90?['erg makkelijk: eerder overslaan of naar een lager niveau','groen']:x.p<40?['erg moeilijk: extra instructie of later aanbieden','rood']:x.zf>=25?['veel zeker-fout: hardnekkige misconceptie','rood']:['passend','groen'];
SCHERMEN.docentAnalyse=function(){
  const a=(DOC.analyse||[]).slice().sort((x,y)=>LD[x.ld].niv-LD[y.ld].niv||x.p-y.p);
  return `<div class="wrap"><div class="top"><button class="terug" onclick="go('docent')">← Dashboard</button><h1>Analyse van de vragen${DOC.klas?' · '+esc(DOC.klas):''}</h1><button class="knop zacht klein" onclick="analyseCsv()">CSV</button></div>
   <p class="zacht">Per leerdoel: het percentage goed bij de <b>eerste zelfstandige poging</b> (p-waarde). Tussen 40% en 90% is een opgave goed op niveau. Gebruik dit om instructie te plannen en om de indeling van leerdoelen over niveaus bij te stellen.</p>
   ${a.length?`<div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Niveau</th><th>Pogingen</th><th>Leerlingen</th><th>% goed</th><th>% zeker-fout</th><th>Signaal</th></tr></thead><tbody>${a.map(x=>{ const [t,k]=signaal(x); return `<tr><td>${esc(LD[x.ld].naam)}</td><td>${LD[x.ld].niv}</td><td>${x.pogingen}</td><td>${x.leerlingen}</td><td>${balk(x.p)} ${x.p}%</td><td>${x.zf}%</td><td><span class="chip ${k}">${t}</span></td></tr>` }).join('')}</tbody></table></div>`:'<div class="kaart"><p>Nog geen gegevens. Zodra leerlingen oefenen, verschijnt hier per leerdoel hoe moeilijk het is.</p></div>'}${sjabloonHtml()}</div>${VOET()}`;
};
function analyseCsv(){ download('itemanalyse-'+vandaag()+'.csv',['leerdoel;niveau;domein;pogingen;leerlingen;% goed;% zeker-fout'].concat((DOC.analyse||[]).map(x=>[x.ld,LD[x.ld].niv,LD[x.ld].dom,x.pogingen,x.leerlingen,x.p,x.zf].join(';'))).join('\n'),'text/csv') }

// ---------- automatische kwaliteitscontrole per opgavesjabloon (leerdoel + vraagvorm) ----------
const VORMNAAM={open:'Zelf schrijven',mc:'Meerkeuze',sab:'Saboteur',tik:'Woorden aantikken',volgorde:'Volgorde',koppel:'Koppel',v3:'Drie antwoorden',faded1:'Voorbeeld (fase 1)',faded2:'Invuloefening (fase 2)'};
function sjabloonHtml(){
  if(DOC.data&&DOC.data.lokaal) return '<div class="kaart"><p class="zacht">De automatische kwaliteitscontrole werkt met de gegevens van alle leerlingen in de Sheet. In de lokale test is die niet beschikbaar.</p></div>';
  if(!DOC.sj) return '<div class="kaart"><p class="zacht">De kwaliteitscontrole kon niet worden geladen. Staat de nieuwste Code.gs in Apps Script (Implementeren › Nieuwe versie)?</p></div>';
  const rang={Verdacht:0,Geblokkeerd:1,'Werkt goed':3,Actief:2,'Te weinig gegevens':4};
  const l=DOC.sj.filter(x=>x.Sjabloon).sort((a,b)=>(rang[a.Status]??4)-(rang[b.Status]??4)||(b.Pogingen||0)-(a.Pogingen||0));
  const tel=st=>l.filter(x=>x.Status===st).length;
  const knop=x=>{ const sj=esc(x.Sjabloon); return x.Docent?`<button class="knop zacht klein" onclick="zetSjabloon('${sj}','')">Automatisch</button>`:x.Status==='Geblokkeerd'?`<button class="knop klein" onclick="zetSjabloon('${sj}','vrijgegeven')">Herstel</button>`:`<button class="knop zacht klein" onclick="zetSjabloon('${sj}','geblokkeerd')">Blokkeer</button>` };
  const chip={Verdacht:'rood',Geblokkeerd:'rood','Werkt goed':'groen',Actief:'groen','Te weinig gegevens':'zacht'};
  return `<h2 style="margin-top:28px">Automatische kwaliteitscontrole</h2>
   <p class="zacht">Per opgavesjabloon (leerdoel + vraagvorm) houdt het systeem bij hoe vaak hij goed gaat, hoe lang het duurt, hoe vaak leerlingen afhaken, en of <b>sterke leerlingen</b> hem vaker goed hebben dan zwakke (discriminatie). Vanaf ${DOC.sjMin} pogingen krijgt een sjabloon dat slecht lijkt te werken de status <b>verdacht</b>. Hij wordt dan nog wel aangeboden: bekijk hem zelf (of laat een vakgenoot kijken) en kies <b>Blokkeer</b> als hij echt niet deugt. Automatisch blokkeren staat uit, omdat de aantallen in een pilot klein zijn. Sjablonen die goed onderscheiden krijgen vaker een beurt. Met <b>Herstel</b> zet je een sjabloon terug.</p>
   <div class="hteller" style="max-width:520px"><div><b>${tel('Verdacht')}</b><small>verdacht</small></div><div><b>${tel('Geblokkeerd')}</b><small>geblokkeerd</small></div><div><b>${tel('Werkt goed')}</b><small>werkt goed</small></div><div><b>${tel('Te weinig gegevens')}</b><small>te weinig gegevens</small></div></div>
   ${l.length?`<div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Vorm</th><th>Pogingen</th><th>% goed</th><th>Discr.</th><th>Afgehaakt</th><th>Tijd</th><th>Status</th><th></th></tr></thead><tbody>${l.map(x=>{ const ld=LD[x.Leerdoel]; const n=+x.Pogingen||0, sk=+x.Overgeslagen||0;
     return `<tr><td>${esc(ld?ld.naam:x.Leerdoel)}<br><small class="zacht">Niveau ${ld?ld.niv:x.Niveau} · ${esc(x.Leerdoel)}</small></td><td>${esc(VORMNAAM[x.Vorm]||x.Vorm)}</td><td>${n}</td><td>${n?Math.round(100*(+x.Goed||0)/n)+'%':'–'}</td><td>${x.Discriminatie===''||x.Discriminatie==null?'–':nl(+x.Discriminatie,2)}</td><td>${n+sk?Math.round(100*sk/(n+sk))+'%':'–'}</td><td>${x['Gem. tijd (s)']?x['Gem. tijd (s)']+' s':'–'}</td><td><span class="chip ${chip[x.Status]||'zacht'}">${esc(x.Status||'')}</span>${x.Reden?`<br><small class="zacht">${esc(x.Reden)}</small>`:''}</td><td>${knop(x)}</td></tr>` }).join('')}</tbody></table></div>`:'<div class="kaart"><p class="zacht">Nog geen gegevens. Na elke gemaakte opgave komt er een regel bij in het tabblad Sjablonen van de Sheet.</p></div>'}`;
}
async function zetSjabloon(sj,status){
  try{ await api('sjabloonstatus',{docentcode:DOC.code,sj,status}); const j=await api('itemanalyse',{docentcode:DOC.code}); DOC.sj=j.sjablonen||[]; SJ.t=0; melding(status==='vrijgegeven'?'Sjabloon hersteld: hij wordt weer aangeboden.':status==='geblokkeerd'?'Sjabloon geblokkeerd.':'Sjabloon staat weer op automatisch.'); go('docentAnalyse') }catch(e){ melding(esc(e.message)) }
}

// Instructiegroepjes: leerlingen met dezelfde denkfout samen, plus per leerling de eigen denkfouten.
function instructieGroepjesHtml(d){
  const m=(d.topmisc||[]).filter(t=>t.wie&&t.wie.length);
  if(!m.length) return d.topmisc&&d.topmisc.length?'<p class="zacht klein">Instructiegroepjes verschijnen zodra Code.gs is bijgewerkt (nieuwe versie implementeren).</p>':'';
  const groepen=m.filter(t=>t.wie.length>=2).slice(0,6);
  const perLl={}; m.forEach(t=>t.wie.forEach(w=>{ (perLl[w.id]=perLl[w.id]||{naam:w.naam,mis:[]}).mis.push({naam:t.naam,keer:w.keer}) }));
  const ll=Object.values(perLl).sort((a,b)=>String(a.naam).localeCompare(String(b.naam)));
  return `<h2 class="sectie">Voorstel instructiegroepjes${DOC.klas?' in '+esc(DOC.klas):''}</h2><p class="zacht klein">Leerlingen met dezelfde denkfout bij elkaar. Een groepje van 3 tot 6 leerlingen, tien minuten aan de instructietafel, werkt het best. Leerlingen kunnen in meer groepjes staan: begin bij de bovenste.</p>
   <div class="groepjes">${groepen.length?groepen.map((t,i)=>`<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Groepje ${i+1} · ${t.wie.length} leerlingen</span><h3 style="margin:6px 0">${esc(t.naam)}</h3><p class="klein">${t.wie.slice(0,8).map(w=>esc(w.naam)+` <span class="zacht">(${w.keer}×)</span>`).join(', ')}${t.wie.length>8?` en nog ${t.wie.length-8}`:''}</p><p class="zacht klein">${esc(misTip(t.naam))}</p></div>`).join(''):'<p class="zacht">Nog geen denkfout die bij twee of meer leerlingen voorkomt.</p>'}</div>
   <details style="margin-top:10px"><summary><b>Denkfouten per leerling</b></summary><div class="kaart tabelwrap"><table><thead><tr><th>Leerling</th><th>Denkfouten (meest voorkomend eerst)</th></tr></thead><tbody>${ll.map(l=>`<tr><td>${esc(l.naam)}</td><td class="klein">${l.mis.sort((a,b)=>b.keer-a.keer).slice(0,4).map(x=>esc(x.naam)+` (${x.keer}×)`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></details>`;
}

// ---------- terugblik van vandaag: de drie meest gemaakte denkfouten, met een uitlegopgave voor op het bord ----------
function serverMeldingHtml(){
  if(!serverModus()||!serverVersie||serverVersie>=SERVER_MIN) return '';
  return `<div class="kaart servermelding"><b>De server is ouder dan de app.</b> Plak de nieuwe <code>server/Code.gs</code> in Apps Script en kies Implementeren › Implementaties beheren › bewerken › Nieuwe versie. Zet daarna bij Projectinstellingen › Scripteigenschappen je docentcode als <code>DOCENT_CODE</code>, dan blijft die bij volgende updates staan. <span class="zacht">(server ${serverVersie}, app vraagt ${SERVER_MIN})</span></div>`;
}
function terugblikHtml(d){
  if(!d.topmiscVandaag) return '';   // oude server
  const t=d.topmiscVandaag.slice(0,3); const waar=DOC.klas?' in '+esc(DOC.klas):'';
  if(!t.length) return `<div class="kaart" style="margin-bottom:18px"><h3 class="kaartkop">Terugblik van vandaag</h3><p class="klein zacht" style="margin:0">Vandaag nog geen denkfouten${waar}. Vernieuw aan het eind van de les.</p></div>`;
  DOC.terug=t;
  return `<div class="kaart" style="margin-bottom:18px"><h3 class="kaartkop">Terugblik van vandaag${waar}</h3>
    <p class="klein zacht" style="margin:0 0 8px">De denkfouten die vandaag het vaakst voorkwamen. Bespreek de bovenste klassikaal: zet een uitlegopgave op het bord, laat leerlingen eerst zelf antwoorden en toon dan de uitleg met de denkfout ernaast.</p>
    ${t.map((x,i)=>{ const ld=(x.leerdoelen||[]).find(k=>LD[k]);
      return `<div class="rij" style="align-items:flex-start;gap:12px"><div style="flex:1"><b>${i+1}. ${esc(x.naam)}</b> <span class="zacht klein">· ${x.leerlingen} leerling${x.leerlingen===1?'':'en'}, ${x.keer} keer${x.zeker?`, ${x.zeker} keer zeker`:''}${ld?` · vooral bij ${esc(LD[ld].naam)}`:''}</span><div class="klein">${esc(misTip(x.naam))}</div></div>${ld?`<button class="knop klein" onclick="bordOpgave('${ld}',${i})">Op het bord</button>`:''}</div>` }).join('')}</div>`;
}
function bordOpgave(ldId,i){
  const ld=LD[ldId]; if(!ld) return;
  const it=maakItem(ldId,{trede:3,vorm:ld.opties?'mc':'open',bron:'bord'});
  const juist=it.vorm==='mc'?((it.opties||[]).find(o=>o.goed)||{}).t:(ld.antw?antwTekst(ld,it.v):'');
  const naam=DOC.terug&&DOC.terug[i]?DOC.terug[i].naam:'';
  const oud=$('#bord'); if(oud) oud.remove();
  const el=document.createElement('div'); el.id='bord'; el.className='bord';
  el.innerHTML=`<div class="wrap"><span class="eyebrow">${esc(naam||'Uitlegopgave')} · Niveau ${ld.niv} · ${esc(ld.naam)}</span>
    ${it.tekst?`<div class="leestekst">${it.tekst}</div>`:''}<div class="vraag" style="margin-top:12px">${it.vraag}${it.dictee?` <span class="zacht">(dictee: ${esc(it.dictee)})</span>`:''}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
    ${it.vorm==='mc'?`<ol type="A" class="vraag" style="font-size:clamp(18px,2vw,26px)">${it.opties.map(o=>`<li>${o.t}</li>`).join('')}</ol>`:''}
    <div id="bordUit" hidden style="margin-top:18px"><div class="fb goed"><b>Antwoord: ${juist||'zie de uitwerking'}</b></div>${uitwerkingHtml(it)||`<p>${ld.uitleg}</p>`}${contrastHtml(it)}</div>
    <div class="bordvoet"><button class="knop" onclick="const u=$('#bordUit');u.hidden=!u.hidden;this.textContent=u.hidden?'Toon de uitwerking':'Verberg de uitwerking'">Toon de uitwerking</button><button class="knop zacht" onclick="bordOpgave('${ldId}',${i})">Andere opgave</button><button class="knop zacht" onclick="$('#bord').remove()">Sluiten</button></div></div>`;
  document.body.appendChild(el); try{ toegankelijk(el) }catch(e){}
}

// ===== Ouderoverzicht: wekelijks rapportje (sterk, moeite, tip voor thuis), te printen of te delen =====
// Gebruikt alleen wat al op het apparaat staat; er worden geen nieuwe persoonsgegevens verzameld.
// Tips: samen lezen en praten over wat je leest is thuis het krachtigst (veel en gevarieerd lezen, woorden in context).
const THUISTIP = {
  woordlezen:['Lees elke dag tien minuten samen hardop: om de beurt een zin of een bladzijde. Wijs mee met je vinger.','Laat korte teksten in huis lezen: boodschappenlijst, verpakkingen, borden op straat.'],
  letterlijk:['Stel na het voorlezen een paar vragen: wie, wat, waar, wanneer? Zoek het antwoord samen terug in de tekst.','Lees samen een nieuwsbericht (bijvoorbeeld het Jeugdjournaal of NOS) en laat vertellen wat er precies gebeurde.'],
  afleiden:['Vraag tijdens het lezen: hoe voelt deze persoon zich? Hoe weet je dat? Het staat er niet letterlijk, maar je kunt het afleiden.','Laat voorspellen: wat gebeurt er hierna, en waarom denk je dat?'],
  hoofdzaak:['Laat na het lezen in één zin vertellen waar de tekst over ging. Kort samenvatten is lastig en heel leerzaam.','Kijk samen naar de titel en de tussenkopjes vóór het lezen: waar gaat dit over, wat weet je er al van?'],
  verbanden:['Let samen op woorden als omdat, daardoor, maar en toch. Vraag: wat is hier de oorzaak en wat het gevolg?','Vraag bij woorden als "hij", "dit" of "daar": naar wie of wat verwijst dat?'],
  kritisch:['Bespreek reclames of filmpjes: wat wil de maker dat je doet of denkt? Is dit een feit of een mening?','Voer samen een kleine discussie aan tafel: wat vind je, en welk argument heb je daarvoor?'],
  fictie:['Lees samen een boek en praat erover: wie vind je het leukste personage, en waarom? Wat had jij gedaan?','Laat je kind een boek kiezen dat het zelf leuk vindt; plezier in lezen is de beste voorspeller van leesvaardigheid.'],
  betekenis:['Leg onbekende woorden uit tijdens het voorlezen of het journaal, met een voorbeeld erbij. Gebruik het woord later die week nog eens.','Speel woordraden: één omschrijft een woord, de ander raadt het.'],
  context:['Vraag bij een onbekend woord in een boek: wat zou het kunnen betekenen, als je naar de rest van de zin kijkt?','Lees gevarieerd: informatieve boeken, strips, tijdschriften. Elke soort tekst heeft eigen woorden.'],
  relaties:['Zoek samen andere woorden voor "leuk", "zeggen" of "lopen". Wie bedenkt er de meeste?','Speel het tegenovergestelde-spel: jij zegt "zwaar", je kind zegt "licht".'],
  vorming:['Hak lange woorden samen in stukjes: voetbal + veld, on + eerlijk. Wat betekent elk stukje?','Maak samen woordfamilies: lezen, lezer, leesboek, voorlezen.'],
  figuurlijk:['Gebruik af en toe een uitdrukking ("de kogel is door de kerk") en vraag wat die betekent.','Zoek uitdrukkingen in strips of liedjes en praat over waar ze vandaan komen.'],
  schooltaal:['Vraag na het huiswerk: wat betekent "vergelijk", "verklaar" of "beschrijf" precies in deze opdracht?','Laat je kind uitleggen wat het leerde, met de woorden uit het schoolboek.'],
  klanken:['Speel "ik zie, ik zie wat jij niet ziet" met klanken: iets dat begint met de /b/.','Hak woorden in klanken: m-aa-n. Laat je kind de klanken weer aan elkaar plakken.'],
  regels:['Laat bij twijfel het woord langer maken: hond → honden (dus met d). Of klappen: bak-ken.','Schrijf samen een boodschappenlijstje en controleer samen de lastige woorden.'],
  werkwoorden:['Gebruik bij dt-twijfel een ander werkwoord dat je wel hoort, zoals "lopen": hij loopt, dus hij wordt.','Laat korte appjes of berichtjes eerst nalezen op werkwoorden.'],
  leestekens:['Lees samen een tekst met dialogen voor: hoe hoor je een vraag of een uitroep?','Laat een kaart of brief schrijven en controleer samen: hoofdletters en punten.'],
  leenwoorden:['Zoek samen woorden uit het Engels of Frans in een krant of op een verpakking en kijk hoe je ze spelt.','Laat lastige woorden opzoeken in het Groene Boekje of op woordenlijst.org.'],
  zinsbouw:['Maak van twee korte zinnen samen één lange met "omdat" of "maar".','Laat een zin hardop zeggen en daarna in een andere volgorde: blijft de betekenis hetzelfde?'],
  woordsoorten:['Speel een woordsoortenspel: noem drie dingen (zelfstandige naamwoorden), drie dingen die je doet (werkwoorden).','Zoek samen in een zin het werkwoord: wat doet iemand?'],
  zinsdelen:['Vraag in een zin: wie of wat doet iets? Dat is het onderwerp.','Maak een zin in de vraagvorm: welk woord springt dan naar voren? Dat is de persoonsvorm.'],
  formuleren:['Lees samen een eigen tekst hardop. Wat klinkt raar of dubbel? Hoe kan het korter?','Laat een appje herschrijven voor een opa of oma: welke woorden kies je dan?'],
  schrijven:['Laat een kort verslag van een uitje schrijven: begin, midden en eind.','Help een tekst plannen: voor wie schrijf je, wat wil je zeggen, in welke volgorde?'],
};
// Wat ouders beter niet doen: één zin per onderdeel, in de taal die scholen ook gebruiken.
const NIET_DOEN = {
  woordlezen:'Neem het lezen niet over als het traag gaat. Geef tijd, en lees de zin daarna samen nog eens.',
  letterlijk:'Overhoor niet alleen met moeilijke vragen; begin met wat er letterlijk staat.',
  afleiden:'Geef niet meteen het antwoord. Vraag: waar in de tekst zie je dat?',
  hoofdzaak:'Laat niet de hele tekst navertellen; vraag naar het belangrijkste.',
  verbanden:'Sla de kleine woorden (omdat, toch, dus) niet over; daar zit de betekenis.',
  kritisch:'Zeg niet wat de goede mening is; vraag naar argumenten.',
  fictie:'Overhoor niet na elk hoofdstuk; praat over het verhaal zoals je met een volwassene over een film praat.',
  betekenis:'Laat geen woordenlijstjes stampen zonder voorbeeldzinnen. Woorden blijven hangen als ze vaak in een zin terugkomen.',
  context:'Pak niet meteen het woordenboek; eerst raden met de zin erbij, dan controleren.',
  relaties:'Verbeter niet elk woord; prijs het als je kind een nieuw woord probeert.',
  vorming:'Leer geen losse regels zonder voorbeelden; werk vanuit woorden die je kind kent.',
  figuurlijk:'Neem uitdrukkingen niet voor lief; vraag of je kind ze echt begrijpt.',
  schooltaal:'Vertaal opdrachten niet meteen naar gewone taal; laat eerst zelf proberen wat er gevraagd wordt.',
  klanken:'Noem letters niet bij hun naam ("bee") maar bij hun klank (/b/), zoals op school.',
  regels:'Zeg niet "schrijf het zoals je het hoort": juist bij d/t, ei/ij en au/ou werkt dat niet.',
  werkwoorden:'Laat niet op gevoel kiezen tussen d, t en dt; gebruik altijd de vaste stappen.',
  leestekens:'Corrigeer niet alles tegelijk; kies één ding, bijvoorbeeld hoofdletters.',
  leenwoorden:'Raad niet; zoek het samen op.',
  zinsbouw:'Maak zinnen niet langer dan nodig; korte, duidelijke zinnen zijn ook goed.',
  woordsoorten:'Leer geen definities uit het hoofd zonder voorbeelden.',
  zinsdelen:'Laat niet gokken; gebruik de vaste vragen (wie of wat?).',
  formuleren:'Herschrijf de tekst niet zelf; wijs één zin aan en vraag hoe het beter kan.',
  schrijven:'Begin niet met spelfouten verbeteren; eerst de inhoud en de opbouw.',
};
// In woorden in plaats van percentages: ouders zien inzet en groei, geen cijfer dat zorgen geeft.
const stand = b => b>=80?'stevig':b>=50?'op weg':b>0?'in opbouw':'nog niet geoefend';
function weekBegin(d=new Date()){ const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()); const dn=t.getDay()||7; t.setDate(t.getDate()-dn+1); return t.getTime() }
function ouderData(){
  const wb=weekBegin(); const n=S.niv;
  const geoefend=Object.entries(S.ld).filter(([id,x])=>LD[id]&&(x.u||x.l||0)>=wb).map(([id,x])=>({ld:LD[id],x}));
  const subs={}; geoefend.forEach(({ld,x})=>{ const k=ld.dom+'|'+ld.sub; (subs[k]=subs[k]||{dom:ld.dom,sub:ld.sub,b:[],n:0}).b.push(x.b); subs[k].n+=x.n||0 });
  const lijst=Object.values(subs).map(s=>Object.assign(s,{gem:Math.round(s.b.reduce((a,b)=>a+b,0)/s.b.length)}));
  const sterk=lijst.filter(s=>s.gem>=70).sort((a,b)=>b.gem-a.gem).slice(0,3);
  let moeite=lijst.filter(s=>s.gem<55).sort((a,b)=>a.gem-b.gem).slice(0,3);
  const fbNieuw=fbOpen().filter(([k,f])=>(f.t||0)>=wb);
  if(!moeite.length){ const m={}; fbOpen().forEach(([k])=>{ const l=LD[k]; const key=l.dom+'|'+l.sub; m[key]=m[key]||{dom:l.dom,sub:l.sub,gem:ldS(k).b,b:[],n:0} }); moeite=Object.values(m).slice(0,2) }
  const min=Math.round((S.week&&S.week[weekId()]||0)/60);
  return {n,min,geoefend:geoefend.length,sterk,moeite,fbNieuw:fbNieuw.length,dom:DOMEINEN.map(d=>({d,b:domB(n,d.id)}))};
}
function ouderTekst(o){
  const naam=S.naam.split(' ')[0];
  const r=[`Geschiedenis op Niveau · weekoverzicht van ${naam} (${S.klas}), week van ${new Date(weekBegin()).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}`,'',
    `Niveau ${o.n}${NIVEAUS[o.n-1]&&NIVEAUS[o.n-1].ref?' ('+NIVEAUS[o.n-1].ref+')':''}. Deze week ${o.min} minuten geoefend aan ${o.geoefend} onderwerpen.`,
    'Per domein: '+o.dom.map(x=>`${x.d.naam}: ${stand(x.b)}`).join(', ')+'.',''];
  r.push('Gaat goed: '+(o.sterk.length?o.sterk.map(s=>subVan(s.dom,s.sub).naam).join(', '):'nog niets duidelijk sterk deze week; meer oefenen helpt.'));
  r.push('Kost nog moeite: '+(o.moeite.length?o.moeite.map(s=>subVan(s.dom,s.sub).naam).join(', '):'niets opvallends.'));
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null; if(tip) r.push('','Tip voor thuis: '+tip[S.niv<=6?0:1]);
  const niet=o.moeite[0]?NIET_DOEN[o.moeite[0].sub]:null; if(niet) r.push('Doe liever niet: '+niet);
  return r.join('\n');
}
SCHERMEN.ouders=function(){
  const o=ouderData(), naam=esc(S.naam.split(' ')[0]);
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null;
  const chip=s=>`<li><b style="color:${DOM[s.dom].k}">${esc(subVan(s.dom,s.sub).naam)}</b> <span class="zacht">${esc(DOM[s.dom].naam)}</span></li>`;
  const niet=o.moeite[0]?NIET_DOEN[o.moeite[0].sub]:null;
  return `<div class="wrap smal ouders"><div class="top"><h1>Voor ouders</h1><span class="chip">Week van ${new Date(weekBegin()).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}</span></div>
   <div class="kaart"><p style="margin-top:0">Dit is het weekoverzicht van <b>${naam}</b> (${esc(S.klas)}), nu op <b>niveau ${o.n}</b>${NIVEAUS[o.n-1]&&NIVEAUS[o.n-1].ref?' · '+esc(NIVEAUS[o.n-1].ref):''}.</p>
    <div class="statstrook"><div><b>${o.min}</b><span>minuten deze week</span></div><div><b>${o.geoefend}</b><span>onderwerpen geoefend</span></div><div><b>${o.fbNieuw}</b><span>nieuwe fouten om te herhalen</span></div></div>
    <div style="margin-top:14px">${o.dom.map(x=>`<div class="minirij"><span>${esc(x.d.kort||x.d.naam)}</span>${balk(x.b,x.d.k)}<b>${stand(x.b)}</b></div>`).join('')}</div></div>
   <div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--goed)">Gaat goed</span>${o.sterk.length?`<ul class="ouderlijst">${o.sterk.map(chip).join('')}</ul>`:`<p class="zacht">Deze week nog niets duidelijk sterk. Een paar korte oefenmomenten helpen al.</p>`}
    <span class="eyebrow" style="color:var(--fout);display:block;margin-top:14px">Kost nog moeite</span>${o.moeite.length?`<ul class="ouderlijst">${o.moeite.map(chip).join('')}</ul>`:`<p class="zacht">Niets opvallends.</p>`}</div>
   ${tip?`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Tip voor thuis</span><p>${esc(tip[S.niv<=6?0:1])}</p>${niet?`<p><b>Doe liever niet:</b> ${esc(niet)}</p>`:''}<p class="zacht klein">Kort en vaak werkt beter dan lang: tien minuten per dag is genoeg. Samen lezen en erover praten helpt het meest. Vraag vooral: "Hoe weet je dat?" Leert uw kind een regel anders dan u gewend bent? Laat het uitleggen; de school gebruikt vaste stappen.</p></div>`:''}
   <p class="zacht klein" style="margin-top:14px">Wat de woorden betekenen: <b>stevig</b> = gaat meestal goed, <b>op weg</b> = gaat steeds beter, <b>in opbouw</b> = net begonnen of nog lastig. Het niveau in de app is een indicatie, geen schooloordeel. Wie ziet wat: de docent ziet de voortgang en fouten van de klas; ouders zien alleen dit overzicht op het apparaat van hun kind.</p>
   <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="window.print()">Printen of als pdf bewaren</button><button class="knop zacht" onclick="ouderKopieer()">Tekst kopiëren</button><button class="knop zacht" onclick="go('home')">Terug</button></div></div>`;
};
function ouderKopieer(){ const t=ouderTekst(ouderData()); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>melding('Gekopieerd. Plak het in een mail of app.')).catch(()=>{ prompt('Kopieer deze tekst:',t) }) }

// ===== Oefentoetsen onder toetsomstandigheden: eindtoets basisschool en toetsen per leerjaar in de onderbouw =====
// Vaste tijd met klok, geen uitleg of hulp tijdens de toets. De verdeling over de domeinen weegt de kennis van
// tijdvakken en canon het zwaarst, daarna tijd, begrippen en historisch denken (bronnen en verbanden).
// Een oefentoets verandert het niveau niet en levert geen diploma op; fouten gaan wel naar de foutenbank.
const EXAMENS=[
  {id:'po',naam:'Eindtoets basisschool · alle tijdvakken',ref:'groep 8',niveaus:[6,7,8],n:30,min:45,voor:'Voor groep 7 en 8',info:'Alle tien tijdvakken en de vijftig canonvensters door elkaar, met vragen over tijd, begrippen, bronnen en verbanden. Zo zie je of je klaar bent voor de brugklas.',
    verdeling:{T:.15,P:.2,C:.3,B:.15,R:.1,V:.1}},
  {id:'k1',naam:'Toets klas 1 · prehistorie tot middeleeuwen',ref:'klas 1',niveaus:[9],n:30,min:45,voor:'Voor klas 1',info:'Tijdvak 1 tot en met 4 met de kenmerkende aspecten, de vensters uit die tijd, begrippen en bronnen.',verdeling:{T:.15,P:.25,C:.2,B:.15,R:.15,V:.1}},
  {id:'k2',naam:'Toets klas 2 · de vroegmoderne tijd',ref:'klas 2',niveaus:[10],n:30,min:45,voor:'Voor klas 2',info:'Tijdvak 5 tot en met 7: renaissance, reformatie, de Opstand, de Republiek, absolutisme, verlichting en revoluties.',verdeling:{T:.15,P:.25,C:.2,B:.15,R:.15,V:.1}},
  {id:'k3',naam:'Toets klas 3 · de moderne tijd en alle tijdvakken',ref:'klas 3',niveaus:[11,12],n:30,min:50,voor:'Voor klas 3',info:'Tijdvak 8 tot en met 10 en alle kenmerkende aspecten door elkaar: een goede voorbereiding op de bovenbouw.',verdeling:{T:.1,P:.3,C:.2,B:.15,R:.15,V:.1}},
];
SCHERMEN.oefentoets=function(){
  const laatste=id=>(S.toetsen||[]).filter(t=>t.soort==='Oefentoets'&&t.examen===id).slice(-1)[0];
  return `<div class="wrap smal"><div class="top"><h1>Oefentoets</h1></div><p class="zacht">Oefen onder toetsomstandigheden: met een vaste tijd en zonder uitleg tussendoor. De klok is verborgen tot je hem zelf aanzet; in de laatste 5 minuten zie je hem altijd. Na afloop zie je je score per domein en bekijk je je fouten.</p>
   ${EXAMENS.map(e=>{ const l=laatste(e.id); return `<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">${esc(e.voor)} · ${e.ref}</span><h2 style="margin:6px 0">${esc(e.naam)}</h2><p>${esc(e.info)}</p><p class="zacht klein">${e.n} opgaven · ${Math.round(e.min*(S.rustig?1.5:1))} minuten${S.rustig?' (met extra tijd)':''}${l?` · vorige keer ${l.totaal}% (${datumKort(l.tijd)})`:''}</p><div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefentoets('${e.id}')">Start oefentoets</button></div></div>` }).join('')}</div>`;
};
// toets volgens de verdeling over de domeinen, met de niveaus door elkaar; liefst toetsopgaven (ld.ctx) en elk leerdoel hooguit één keer
function maakToetsVolgensWijzer(e,bron){
  const per={}; let rest=e.n; DOMEINEN.forEach(d=>{ per[d.id]=Math.round(e.n*e.verdeling[d.id]); rest-=per[d.id] }); per.L+=rest;
  const slots=[]; DOMEINEN.forEach(d=>{ for(let i=0;i<per[d.id];i++) slots.push({dom:d.id,niv:e.niveaus[i%e.niveaus.length]}) });
  const items=[];
  const maak=id=>{ let it=maakItem(id,{trede:3,bron}); if(!['open','mc','tik','sab'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron}); return it };
  slots.forEach(x=>{ const lds=shuffle(LDS.filter(l=>l.niv===x.niv&&l.dom===x.dom&&!l.oefen)).sort((a,b)=>(b.ctx?1:0)-(a.ctx?1:0)); let gekozen=null;
    const vrij=lds.filter(l=>!items.some(y=>y.ld===l.id)); for(const ld of (vrij.length?vrij:lds)){ try{ gekozen=maak(ld.id); break }catch(err){} }
    if(gekozen) items.push(gekozen) });
  return shuffle(items);
}
const maakToetsItems=(niveaus,n,bron)=>maakToetsVolgensWijzer({n,niveaus,verdeling:{L:.4,W:.2,S:.2,Z:.2}},bron);
function startOefentoets(id){
  const e=EXAMENS.find(x=>x.id===id); const items=maakToetsVolgensWijzer(e,'toets');
  SES={soort:'toets',oefentoets:e,titel:'Oefentoets '+e.naam,niv:Math.max(...e.niveaus),herk:null,items,antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+e.min*60000*(S.rustig?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
const REF_GRENS=70;   // eigen indicatiegrens per referentieniveau (geen officiële cesuur)
let toetsKlokTimer=null;
function toetsKlokStart(){ clearInterval(toetsKlokTimer); toetsKlokTimer=setInterval(toetsKlokTik,1000) }
function toetsKlokTik(){
  if(!SES||!SES.eind){ clearInterval(toetsKlokTimer); return }
  const rest=Math.max(0,SES.eind-Date.now()); const el=$('#toetsKlok');
  // De klok staat standaard verborgen (tijdsdruk kan toetsangst versterken); de leerling kan hem zelf tonen.
  // In de laatste 5 minuten is hij altijd zichtbaar.
  if(el){ const m=Math.floor(rest/60000), s=Math.floor(rest/1000)%60; const zien=S.klokZien||rest<5*60000; el.textContent=zien?`⏱ ${m}:${String(s).padStart(2,'0')}`:'⏱ Toon tijd'; el.title=zien?'Tik om de klok te verbergen':'Tik om de resterende tijd te zien'; el.classList.toggle('bijna',rest<5*60000) }
  if(rest<=0&&SES.soort==='toets'){ clearInterval(toetsKlokTimer); melding('De tijd is om.');
    // niet-gemaakte opgaven tellen als fout
    for(let i=SES.antw.length;i<SES.items.length;i++){ SES.antw.push({it:SES.items[i],res:{goed:false,gegeven:'(niet gemaakt)',juist:'',zeker:null}}); SES.res.push(false) }
    SES.i=SES.n; eindeToets() }
}
const _naRenderToets=naRender;
naRender=function(){ _naRenderToets(); try{ if(SES&&SES.eind&&SES.soort==='toets'){ const top=$('#qz .top'); if(top&&!$('#toetsKlok')) top.insertAdjacentHTML('beforeend','<button type="button" class="chip toetsklok" id="toetsKlok" onclick="S.klokZien=!S.klokZien;bewaar(false);toetsKlokTik()"></button>'); toetsKlokTik() } }catch(e){} };
const _eindeToetsGewoon=eindeToets;
eindeToets=function(){
  if(!SES||!SES.oefentoets&&!SES.meting) return _eindeToetsGewoon();
  clearInterval(toetsKlokTimer); oefenActief=false;
  const e=SES.oefentoets||SES.meting, per={};
  DOMEINEN.forEach(d=>{ const l=SES.antw.filter(a=>a.it.dom===d.id); if(l.length) per[d.id]=Math.round(100*l.filter(a=>a.res.goed).length/l.length) });
  const totaal=Math.round(100*SES.antw.filter(a=>a.res.goed).length/Math.max(1,SES.antw.length));
  const perRef={}; if(e.refNiv) Object.entries(e.refNiv).forEach(([n,ref])=>{ const l=SES.antw.filter(a=>a.it.niv===+n); if(l.length) perRef[ref]=Math.round(100*l.filter(a=>a.res.goed).length/l.length) });
  const soort=SES.meting?SES.meting.soort:'Oefentoets';
  const t={eid:eid(),tijd:Date.now(),soort,examen:e.id,niveau:SES.niv,totaal,perDomein:per,geslaagd:totaal>=DREMPEL,duurMin:Math.round((Date.now()-SES.start)/60000),terug:[]}; if(Object.keys(perRef).length) t.perRef=perRef;
  S.toetsen=S.toetsen.concat([t]); SES.antw.forEach(a=>{ if(a.it&&a.res.gegeven!=='(niet gemaakt)') verwerkStil(a.it,a.res) });
  event(Object.assign({t:'toets'},t)); bewaar();
  SES.uitslag=Object.assign({},t,{perDomein:per});
  const fout=SES.antw.filter(a=>!a.res.goed).length;
  if(SES.meting) return metingKlaar(t);
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Oefentoets ${esc(e.naam)}</span>
   <div class="cijfer ${totaal>=DREMPEL?'vold':''}">${totaal}%</div>
   <h2>${totaal>=80?'Sterk! Op dit niveau ben je klaar voor de echte toets.':totaal>=60?'Bijna. Oefen nog gericht op je zwakste domein.':'Hier valt nog veel te winnen. Begin bij je zwakste domein.'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(per).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(per[d],DOM[d].k)}<b>${per[d]}%</b></div>`).join('')}</div>
   ${Object.keys(perRef).length?`<div style="text-align:left;margin:16px auto;max-width:420px"><span class="eyebrow">Per niveau</span>${Object.entries(perRef).map(([r,x])=>`<div class="minirij"><span>${r}</span>${balk(x,'var(--knop)')}<b>${x}%</b></div>`).join('')}<p class="zacht klein">${perRef['2F']>=REF_GRENS?'Je beheerst 1F en zit op 2F-niveau.':perRef['1F']>=REF_GRENS?'Je beheerst 1F. Voor 2F valt nog wat te winnen.':'Oefen eerst verder op 1F-niveau.'} Dit is een indicatie: de echte doorstroomtoets maakt geen grens bekend, wij rekenen met ${REF_GRENS}% goed.</p></div>`:''}
   <p class="zacht">${SES.antw.length} opgaven in ${t.duurMin} minuten.</p>
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:''}<button class="knop zacht" onclick="go('oefentoets')">Naar oefentoetsen</button></div></div></div>`});
};

// ===== Effectmeting: voormeting en nameting (zelfde opgavesoorten, andere opgaven) met rapportage =====
// De voormeting legt vast welke leerdoelen en welk niveau gemeten zijn; de nameting gebruikt precies dezelfde leerdoelen,
// met nieuwe opgaven. Zo zijn de twee metingen vergelijkbaar. Geen feedback tijdens de meting, wel een tijdslimiet.
const METING = {n:20, min:30, minDagen:28};
const metingStaat = () => S.meting||{};
function startMeting(soort){
  const m=metingStaat(); let niv, lds;
  if(soort==='Voormeting'){ niv=S.niv; lds=[]; DOMEINEN.forEach(d=>{ const l=shuffle(LDS.filter(x=>x.niv===niv&&x.dom===d.id&&!x.oefen&&(x.antw||x.opties))); for(let i=0;i<METING.n/4&&l.length;i++) lds.push(l[i%l.length].id) }) }
  else { if(!m.voor){ melding('Maak eerst de voormeting.'); return } niv=m.voor.niv; lds=m.voor.lds }
  const items=lds.map(id=>{ let it=maakItem(id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron:'toets'}); return it });
  SES={soort:'toets',meting:{id:soort.toLowerCase(),naam:soort,soort,lds},titel:soort+' · niveau '+niv,niv,herk:null,items:shuffle(items),antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+METING.min*60000*(S.rustig?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
function metingKlaar(t){
  const m=Object.assign({},metingStaat()); const reg={tijd:t.tijd,niv:t.niveau,totaal:t.totaal,per:t.perDomein,lds:SES.meting.lds};
  if(t.soort==='Voormeting') m.voor=reg; else m.na=reg; S.meting=m; bewaar();
  go('meting');
}
SCHERMEN.meting=function(){
  const m=metingStaat(), dagen=m.voor?Math.floor((Date.now()-m.voor.tijd)/864e5):0;
  const rij=(x,l)=>x?`<div class="minirij"><span>${l}</span>${balk(x.totaal,'var(--knop)')}<b>${x.totaal}%</b></div>`:'';
  return `<div class="wrap smal"><div class="top"><h1>Voor- en nameting</h1></div>
   <div class="kaart"><p style="margin-top:0">Met een voormeting en later een nameting zie je hoeveel je vooruit bent gegaan. Beide metingen hebben ${METING.n} opgaven van dezelfde soort (met andere opgaven) en duren maximaal ${Math.round(METING.min*(S.rustig?1.5:1))} minuten. Tijdens de meting krijg je geen uitleg.</p>
    ${rij(m.voor,'Voormeting')}${rij(m.na,'Nameting')}
    ${m.voor&&m.na?`<p><b>${m.na.totaal-m.voor.totaal>=0?'+':''}${m.na.totaal-m.voor.totaal} procentpunt</b> ${m.na.totaal>m.voor.totaal?'vooruit. Goed gedaan!':m.na.totaal===m.voor.totaal?'gelijk gebleven.':'achteruit. Bespreek dit met je docent.'}</p>`:''}
    <div class="voet" style="justify-content:flex-start">
     ${!m.voor?`<button class="knop" onclick="startMeting('Voormeting')">Start voormeting (niveau ${S.niv})</button>`:
       `<button class="knop ${dagen<METING.minDagen?'zacht':''}" onclick="${dagen<METING.minDagen?`if(confirm('De voormeting is pas ${dagen} dagen geleden. Een nameting zegt meer na minstens ${METING.minDagen} dagen. Toch starten?'))`:''}startMeting('Nameting')">Start nameting (niveau ${m.voor.niv})</button>`}
     <button class="knop zacht" onclick="go('oefentoets')">Terug</button></div>
    ${m.voor?`<p class="zacht klein">Voormeting gemaakt op ${datumKort(m.voor.tijd)} (${dagen} dagen geleden).</p>`:''}</div></div>`;
};
// link vanaf het oefentoetsscherm
const _oefentoetsScherm=SCHERMEN.oefentoets;
SCHERMEN.oefentoets=function(){ return _oefentoetsScherm().replace(/<\/div>$/,`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Effectmeting</span><h2 style="margin:6px 0">Voor- en nameting</h2><p>Meet waar je nu staat, en kijk na een paar weken oefenen hoeveel je vooruit bent gegaan.</p><div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="go('meting')">Naar de voor- en nameting</button></div></div></div>`) };

// ----- docent: rapportage -----
async function docEffect(){
  if(DOC.data&&DOC.data.lokaal){ melding('De rapportage werkt alleen met de server.'); return }
  try{ DOC.effect=await api('effect',{docentcode:DOC.code,klas:DOC.klas}); go('docentEffect') }catch(e){ melding(/Onbekende actie/i.test(e.message)?'Implementeer eerst de nieuwe versie van Code.gs.':esc(e.message)) }
}
SCHERMEN.docentEffect=function(){
  const e=DOC.effect||{leerlingen:[]}, s=e.stat; const f=x=>x==null?"–":nl(Math.round(x*10)/10);
  const oordeel=d=>d==null?'':d>=.8?'groot effect':d>=.5?'middelgroot effect':d>=.2?'klein effect':'geen aantoonbaar effect';
  return `<div class="wrap"><div class="top"><h1>Effectmeting${DOC.klas?' · '+esc(DOC.klas):''}</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button><button class="knop zacht klein" onclick="exportEffect()">CSV</button></div>
   <div class="kaart">${s?`<div class="statstrook"><div><span>Leerlingen met voor- én nameting</span><b>${s.n}</b></div><div><span>Gemiddeld bij voormeting</span><b>${f(s.voor)}%</b></div><div><span>Gemiddelde winst</span><b>${s.winst>=0?'+':''}${f(s.winst)} pp</b></div><div><span>Effectgrootte (d)</span><b>${s.d==null?'–':nl(Math.round(s.d*100)/100)}</b></div></div>
    <p>${s.beter} van de ${s.n} leerlingen gingen vooruit. ${s.d!=null?`Effectgrootte d = ${nl(Math.round(s.d*100)/100)}: <b>${oordeel(s.d)}</b> (gemiddelde winst gedeeld door de spreiding van de voormeting; vanaf 0,2 klein, 0,5 middelgroot, 0,8 groot). Ter vergelijking: een jaar gewoon onderwijs levert vaak al een effect van rond de 0,4 op, dus een groei is pas bijzonder als hij daar duidelijk boven ligt.`:''}</p>
    <p class="zacht klein">Let op: zonder vergelijkingsgroep laat dit de groei zien, niet alleen het effect van de app. Ook het opnieuw maken van dezelfde soort opgaven geeft al wat winst. Voor een pilot: laat een andere klas dezelfde metingen maken zonder de app, of vergelijk met de groei van vorig jaar.</p>`:'<p class="zacht">Nog geen leerlingen met zowel een voor- als een nameting.</p>'}</div>
   <div class="kaart tabelwrap" style="margin-top:14px"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th><th>Voormeting</th><th>Nameting</th><th>Verschil</th></tr></thead><tbody>${e.leerlingen.map(l=>`<tr><td>${esc(l.naam)}</td><td>${esc(l.klas)}</td><td>${l.voor?l.voor.niveau:'–'}</td><td>${l.voor?l.voor.totaal+'% <span class="zacht klein">'+datumKort(l.voor.tijd)+'</span>':'–'}</td><td>${l.na?l.na.totaal+'% <span class="zacht klein">'+datumKort(l.na.tijd)+'</span>':'–'}</td><td>${l.voor&&l.na?`<b>${l.na.totaal-l.voor.totaal>=0?'+':''}${l.na.totaal-l.voor.totaal}</b>`:'–'}</td></tr>`).join('')||'<tr><td colspan="6" class="zacht">Nog geen metingen.</td></tr>'}</tbody></table></div></div>`;
};
function exportEffect(){
  const e=DOC.effect||{leerlingen:[]}; const r=[['Naam','Klas','Niveau','Voormeting %','Datum voor','Nameting %','Datum na','Verschil']].concat(e.leerlingen.map(l=>[l.naam,l.klas,l.voor?l.voor.niveau:'',l.voor?l.voor.totaal:'',l.voor?new Date(l.voor.tijd).toLocaleDateString('nl-NL'):'',l.na?l.na.totaal:'',l.na?new Date(l.na.tijd).toLocaleDateString('nl-NL'):'',l.voor&&l.na?l.na.totaal-l.voor.totaal:'']));
  const csv=r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download='effectmeting.csv'; a.click();
}

// ===== Ontwikkelaarsmodus: alle niveaus open, elke opgave en elk vraagtype direct bekijken =====
// Ontgrendelen: Docent › inloggen met de docentcode (de server controleert die) › Ontwikkelaarsmodus,
// of met de master-ontwikkelaarscode (master.js): dan staat deze modus op dit apparaat meteen aan.
// Het ontwikkelaarsprofiel staat apart opgeslagen; het gewone leerlingaccount op dit apparaat blijft onaangeroerd.
// In deze modus gaat er niets naar de server: geen synchronisatie, geen foutenlog, niet in de vraagcontrole.
function devStaat(niv){ return Object.assign(nieuweStaat(),{naam:'Ontwikkelaar',klas:'klas 6 vwo',niv:niv||12,max:NIVEAUS.length,plaatsing:{niv:niv||12},ver:VER,dev:true}) }
function devAan(){
  if(!gsMaster()&&(!DOC.data||DOC.data.lokaal||!DOC.code)){ melding('Log eerst in met de docentcode.'); return }
  if(!devZetAan()){ melding('Opslaan lukt niet op dit apparaat.'); return }
  location.hash=''; location.reload();
}
function devZetAan(){ try{ localStorage.setItem(DEV_VLAG,'1'); if(!localStorage.getItem(DEV_VLAG+'-staat')) localStorage.setItem(DEV_VLAG+'-staat',JSON.stringify(devStaat(12))); return true }catch(e){ return false } }
// '0' = bewust uit; met de master-inlog gaat de modus dan niet vanzelf weer aan
function devUit(){ try{ localStorage.setItem(DEV_VLAG,'0') }catch(e){} location.hash=''; location.reload() }
function devVergrendel(){ if(!confirm('Master-inlog op dit apparaat uitzetten? Dat geldt voor al je apps op dit apparaat.')) return; gsMasterUit(); try{ localStorage.removeItem(DEV_VLAG) }catch(e){} location.hash=''; location.reload() }
// via de master-inlog aan, maar nog geen ontwikkelaarsprofiel: maak het aan
if(DEV){ try{ if(!localStorage.getItem(DEV_VLAG+'-staat')) devZetAan() }catch(e){} }
function devReset(){ if(!confirm('Voortgang van het ontwikkelaarsprofiel wissen?')) return; S=devStaat(S.niv||12); bewaar(false); melding('Voortgang gewist.'); go('dev') }
function devNiveau(n){ S.niv=n; S.max=NIVEAUS.length; bewaar(false); go('dev') }
function devKlas(k){ S.klas=k; bewaar(false); go('dev') }
const devVormen=ld=>[...new Set(vormen(ld).concat(ld.stappen?['faded1','faded2']:[]))];
function devItem(id,vorm){
  const ld=LD[id];
  SES={soort:'oefen',ctx:{modus:'ld',ld:id,niv:ld.niv},titel:'Ontwikkelaar · '+ld.naam,n:1,i:0,res:[],recent:[],start:{b:DOMEINEN.map(d=>domB(ld.niv,d.id))}};
  try{ toonItem(maakItem(id,{vorm,trede:vorm==='faded1'?1:vorm==='faded2'?2:3,bron:'oefen'})) }catch(e){ melding('Fout bij maken van '+id+'|'+vorm+': '+esc(e.message)) }
}
function devToets(){ startToets(S.niv) }
function devInstap(){ go('instapIntro'); startInstap() }
SCHERMEN.dev=function(){
  if(!DEV) return SCHERMEN.home();
  const n=S.niv, N=NIVEAUS[n-1];
  const lds=d=>LDS.filter(l=>l.niv===n&&l.dom===d.id);
  return `<div class="wrap"><div class="top"><h1>🛠 Ontwikkelaar</h1><span class="chip">Niets gaat naar de server</span></div>
   <div class="kaart"><span class="eyebrow" style="color:var(--knop)">Niveau kiezen</span>
    <div class="devniv">${NIVEAUS.map((x,i)=>`<button class="${i+1===n?'aan':''}" onclick="devNiveau(${i+1})">${i+1}</button>`).join('')}</div>
    <p class="zacht" style="margin:8px 0 0">Niveau ${n}${N&&N.ref?' · '+esc(N.ref):''}${N&&N.titel?' · '+esc(N.titel):''}</p>
    <div class="voet" style="justify-content:flex-start;flex-wrap:wrap">
     <button class="knop" onclick="go('home')">Dashboard van niveau ${n}</button>
     <button class="knop zacht" onclick="devToets()">Niveautoets niveau ${n} starten</button>
     <button class="knop zacht" onclick="devInstap()">Instaptoets starten</button>
     <button class="knop zacht" onclick="startFit()">Tijdflits</button>
    </div>
    <label class="label">Groep of klas (bepaalt waar de instaptoets begint)</label>${klasSelect('devKlasSel',S.klas)}
    <div class="voet" style="justify-content:flex-start"><button class="knop zacht klein" onclick="devKlas($('#devKlasSel').value)">Klas opslaan</button><button class="knop zacht klein" onclick="devReset()">Voortgang wissen</button><button class="knop zacht klein" onclick="devUit()">Ontwikkelaarsmodus verlaten</button>${gsMaster()?'<button class="knop zacht klein" onclick="devVergrendel()">Master-inlog uitzetten op dit apparaat</button>':''}</div></div>
   ${DOMEINEN.map(d=>`<div class="kaart" style="--k:${d.k};margin-top:14px"><span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · niveau ${n} · ${lds(d).length} leerdoelen</span>
    <table class="devtab">${lds(d).map(l=>`<tr><td><b>${esc(l.naam)}</b><br><small class="zacht">${esc(l.id)} · ${esc(subVan(l.dom,l.sub).naam)}</small></td><td>${devVormen(l).map(v=>`<button class="knop zacht klein" onclick="devItem('${l.id}','${v}')">${esc(TREDE_LABEL[v]||v)}</button>`).join(' ')}</td></tr>`).join('')}</table></div>`).join('')}
  </div>`;
};
// zichtbaar label en waarschuwing bij het vangnet
if(DEV){
  document.body.classList.add('devmodus');
  const _profiel=profiel; profiel=function(){ _profiel(); const p=$('#profiel'); if(p&&!p.querySelector('.devlabel')) p.insertAdjacentHTML('afterbegin','<button class="devlabel" onclick="go(\'dev\')">🛠 Ontwikkelaar</button>') };
  const _over=opgaveOverslaan; opgaveOverslaan=function(){ try{ melding('Vangnet: '+Q.it.ld+'|'+Q.it.vorm+' rendert niet goed en is overgeslagen.') }catch(e){} return _over() };
}

// Geschiedenis op Niveau © 2026 Op Niveau. Contactformulier en demofilmpje.
// Contact: het bericht gaat naar de eigen server (Code.gs, actie 'contact', tabblad Contact). Geen server of een oude
// server: dan opent het mailprogramma met het bericht al ingevuld (CONTACT_MAIL).
// Demofilm: een kort filmpje (demo/demo.mp4) in een venster boven de pagina, met ondertiteling (demo/ondertitels.vtt).
const CONTACT_APP = 'taal';
const CONTACT_MAIL = 'info@rekenenopniveau.nl';
const DEMOFILM = null;   // nog geen demofilmpje voor Geschiedenis op Niveau: zet hier {src,poster,vtt,duur} zoals in Rekenen op Niveau
let contactStart = 0;

SCHERMEN.contact = function(){
  contactStart = Date.now();
  const rol = (S&&S.naam)?'leerling':'';
  const opt = (w,t)=>`<option value="${w}" ${w===rol?'selected':''}>${t}</option>`;
  return `<section class="foto held klein"><div class="in"><div><span class="eyebrow">Contact</span><h1>Stel je vraag</h1>
     <p>Een vraag over de app, een idee, of wilt u met uw school meedoen? Laat een bericht achter. U krijgt binnen een paar werkdagen antwoord per e-mail.</p></div></div></section>
   <div class="wrap" style="max-width:680px"><div class="kaart" id="contactKaart">
    <form id="contactForm" onsubmit="contactVerstuur(event)" novalidate>
     <label class="label" for="cRol">Ik ben</label>
     <select id="cRol">${opt('','Kies…')}${opt('ouder','Ouder of verzorger')}${opt('leerkracht','Leerkracht of docent')}${opt('schoolleiding','Schoolleiding of bestuur')}${opt('leerling','Leerling')}${opt('anders','Iets anders')}</select>
     <label class="label" for="cNaam">Naam</label><input type="text" id="cNaam" autocomplete="name" maxlength="60" value="${S&&S.naam?esc(S.naam):''}">
     <label class="label" for="cMail">E-mailadres <span class="zacht">(om u te antwoorden)</span></label><input type="email" id="cMail" autocomplete="email" maxlength="120" inputmode="email">
     <label class="label" for="cOnderwerp">Onderwerp</label><input type="text" id="cOnderwerp" maxlength="120">
     <label class="label" for="cBericht">Bericht</label><textarea id="cBericht" rows="6" maxlength="3000"></textarea>
     <div aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><label>Laat dit leeg <input type="text" id="cWebsite" tabindex="-1" autocomplete="off"></label></div>
     <p class="zacht klein" style="margin:12px 0 0">We gebruiken uw naam en e-mailadres alleen om dit bericht te beantwoorden. Na afhandeling worden ze binnen twaalf maanden gewist. Leerlingen: vraag het eerst aan je ouder of leerkracht.</p>
     <div class="voet"><button class="knop vol" id="cKnop" type="submit">Verstuur bericht</button></div>
    </form></div>
    <p class="mid zacht klein" style="margin-top:16px">Liever mailen? <a href="mailto:${CONTACT_MAIL}">${CONTACT_MAIL}</a></p>
    <p class="mid"><a href="#" onclick="go(S&&S.niv?'home':'welkom');return false">← Terug</a></p></div>${VOET()}`;
};

function contactMailto(v){
  const tekst = `${v.bericht}\n\n${v.naam}${v.rol?' ('+v.rol+')':''}`;
  return `mailto:${CONTACT_MAIL}?subject=${encodeURIComponent(v.onderwerp||'Vraag over Geschiedenis op Niveau')}&body=${encodeURIComponent(tekst)}`;
}
async function contactVerstuur(e){
  if(e) e.preventDefault();
  const v = { rol:$('#cRol').value, naam:$('#cNaam').value.trim(), email:$('#cMail').value.trim(), onderwerp:$('#cOnderwerp').value.trim(), bericht:$('#cBericht').value.trim() };
  if(!v.rol){ melding('Kies wie u bent.'); return }
  if(v.naam.length<2){ melding('Vul uw naam in.'); return }
  if(!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(v.email)){ melding('Vul een geldig e-mailadres in, dan kunnen we u antwoorden.'); return }
  if(v.bericht.length<5){ melding('Vul uw bericht in.'); return }
  const knop=$('#cKnop'); knop.disabled=true; knop.textContent='Bezig met versturen…';
  try{
    if(!DATA_ENDPOINT_URL) throw new Error('geen server');
    await api('contact', Object.assign({app:CONTACT_APP, website:$('#cWebsite').value, ms:Date.now()-contactStart}, v), DATA_ENDPOINT_URL);
    $('#contactKaart').innerHTML=`<div class="mid"><div class="groot">✉️</div><h2 style="margin-top:0">Bedankt voor uw bericht</h2>
      <p>We hebben het goed ontvangen en antwoorden zo snel mogelijk op <b>${esc(v.email)}</b>.</p>
      <div class="voet" style="justify-content:center"><button class="knop" onclick="go(S&&S.niv?'home':'welkom')">Terug naar de app</button></div></div>`;
  }catch(err){
    knop.disabled=false; knop.textContent='Verstuur bericht';
    if(/te veel/i.test(err.message||'')){ melding(esc(err.message),6000); return }
    if(/naam|e-mail|bericht/i.test(err.message||'')&&!/server|verbinding/i.test(err.message)){ melding(esc(err.message)); return }
    // geen verbinding of de server kent het contactformulier nog niet: via het mailprogramma
    $('#contactKaart').insertAdjacentHTML('beforeend',`<div class="fb hint" style="margin-top:16px"><b>Versturen lukte nu niet.</b><p>Stuur uw bericht dan per e-mail. Uw tekst staat er al in: <a href="${esc(contactMailto(v))}">open uw mailprogramma</a>, of mail naar ${CONTACT_MAIL}.</p></div>`);
  }
}

// ---------- demofilmpje ----------
function demoFilm(){
  if(!DEMOFILM||document.getElementById('filmVenster')) return;
  const d=document.createElement('div'); d.id='filmVenster'; d.className='filmvenster'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','Demofilmpje: zo werkt het');
  d.innerHTML=`<div class="filmkader"><button class="filmsluit" onclick="demoFilmSluit()" aria-label="Sluiten">✕</button>
    <video id="demoVideo" controls playsinline preload="metadata" poster="${DEMOFILM.poster}"><source src="${DEMOFILM.src}" type="video/mp4"><track kind="captions" srclang="nl" label="Nederlands" src="${DEMOFILM.vtt}" default></video>
    <p class="filmonder">Noor uit groep 6 laat zien hoe ze oefent. Ondertiteling staat aan; zet hem uit met de knop in de speler.</p></div>`;
  d.addEventListener('click',e=>{ if(e.target===d) demoFilmSluit() });
  document.body.appendChild(d); document.addEventListener('keydown',demoFilmToets);
  const v=$('#demoVideo'); try{ v.play().catch(()=>{}) }catch(e){} v.focus();
}
function demoFilmToets(e){ if(e.key==='Escape') demoFilmSluit() }
function demoFilmSluit(){ const d=document.getElementById('filmVenster'); if(!d) return; try{ $('#demoVideo').pause() }catch(e){} d.remove(); document.removeEventListener('keydown',demoFilmToets) }
const demoFilmKnop=(licht)=>!DEMOFILM?'':`<button class="knop groot ${licht?'':'filmknop'}" onclick="demoFilm()" type="button">▶ Bekijk hoe het werkt <span style="opacity:.75;font-weight:600">(${DEMOFILM.duur})</span></button>`;

// ===== De tijdlijn die volloopt (dashboard) =====
// Zoals de kaart bij Topo op Niveau: tien balken (één per tijdvak) die vollopen met wat de leerling beheerst,
// met per tijdvak een bolletje voor elk canonvenster. Een bolletje kleurt vol als het venster beheerst is
// (80% of meer), half als er al aan gewerkt is, en is gestippeld als het venster op een hoger niveau pas komt.
// Een tijdvak is "beheerst" bij 80% (gemiddelde van alle leerdoelen van dat tijdvak tot en met het eigen niveau).
const tvLds = (k,niv=S.niv) => LDS.filter(l=>l.tv===k&&l.niv<=niv);
function tvB(k,niv=S.niv){ const l=tvLds(k,niv); if(!l.length) return 0; return Math.round(l.reduce((a,x)=>a+ldS(x.id).b,0)/l.length) }
const vensterStand = c => { const x=ldS('C.'+c.nr); return c.niv>S.niv?'later':x.b>=DREMPEL?'af':x.n?'bezig':'nog' };
function tijdlijnKaart(){
  const n=S.niv; const af=CANON.filter(c=>vensterStand(c)==='af').length; const tvAf=TIJDVAKKEN.filter(t=>tvB(t.nr)>=DREMPEL).length;
  const rij=t=>{ const b=tvB(t.nr), vs=CANON.filter(c=>c.tv===t.nr), focus=(FOCUS[n]||[]).includes(t.nr);
    return `<button class="tlrij${b>=DREMPEL?' af':''}${focus?' focus':''}" onclick="go('tijdvak',{tv:${t.nr}})" title="Tijdvak ${t.nr}: ${esc(t.naam)} (${esc(t.jaren)})">
      <span class="tlnr">${t.nr}</span><span class="tlnaam"><b>${esc(t.naam)}</b><small>${esc(t.jaren)}${focus?' · nu aan de beurt':''}</small></span>
      <span class="tlbalk"><i style="width:${b}%"></i></span><span class="tlpct">${b>=DREMPEL?'✓':b+'%'}</span>
      <span class="tlvensters">${vs.map(c=>`<i class="${vensterStand(c)}" title="${c.nr}. ${esc(c.naam)}"></i>`).join('')}</span></button>` };
  return `<div class="kaart tijdlijn"><div class="tlkop"><h3 class="kaartkop">Jouw tijdlijn</h3><span class="zacht klein">${tvAf} van 10 tijdvakken beheerst · ${af} van 50 canonvensters</span></div>
    <div class="tlrijen">${TIJDVAKKEN.map(rij).join('')}</div>
    <p class="tllegenda zacht klein"><span><i class="af"></i>venster beheerst</span><span><i class="bezig"></i>mee bezig</span><span><i class="nog"></i>nog niet geoefend</span><span><i class="later"></i>komt op een hoger niveau</span></p></div>`;
}
SCHERMEN.tijdvak=function(p){
  const k=+p.tv||1, t=TV(k), b=tvB(k), vs=CANON.filter(c=>c.tv===k), n=S.niv;
  const kas=(typeof KA!=='undefined'?KA:[]).filter(a=>a.tv===k);
  const venster=c=>{ const st=vensterStand(c), x=ldS('C.'+c.nr);
    return `<div class="tlvenster ${st}"><span class="vnr">${c.nr}</span><div><b>${esc(c.naam)}</b><small>${esc(String(c.jaar))}${st==='later'?` · komt op niveau ${c.niv}`:x.n?` · ${Math.round(x.b)}%`:''}</small><p>${esc(Cap(c.kern||''))}</p></div>
      ${st==='later'?'<span class="zacht klein">🔒</span>':`<button class="knop zacht klein" onclick="startOefen({modus:'ld',ld:'C.${c.nr}',niv:${Math.min(n,c.niv)}})">${st==='af'?'Herhaal':'Oefen'}</button>`}</div>` };
  return `<section class="foto paginakop tvkop" style="border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button>
     <span class="eyebrow" style="display:block;margin-top:10px">Tijdvak ${k} · ${esc(t.jaren)} · ${b}%</span><h1>${t.ic||''} ${esc(t.naam)}</h1></div></section>
   <div class="wrap smal">
    <div class="kaart"><div class="tlbalk groot"><i style="width:${b}%"></i></div>
     <p class="klein zacht" style="margin:10px 0 14px">${b>=DREMPEL?'Dit tijdvak heb je beheerst. Herhaal af en toe, dan blijft het zitten.':'Bij 80% heb je dit tijdvak beheerst.'}</p>
     <button class="knop vol" onclick="startOefen({modus:'tijdvak',tv:${k}})">Oefen dit tijdvak</button></div>
    <h2 class="sectie">Wat je van dit tijdvak weet</h2>
    <div class="kaart"><ul class="tlkenmerk">${(t.kenmerken||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
    ${n>=9&&kas.length?`<h2 class="sectie">Kenmerkende aspecten</h2><div class="kaart"><ol class="tlkenmerk">${kas.map(a=>`<li value="${a.nr}"><b>${esc(a.ka)}</b>${a.uitleg?`<br><span class="zacht klein">${esc(a.uitleg)}</span>`:''}</li>`).join('')}</ol></div>`:''}
    <h2 class="sectie">Canonvensters (${vs.length})</h2>
    <div class="tlvensterlijst">${vs.map(venster).join('')||'<p class="zacht">Bij dit tijdvak hoort geen canonvenster.</p>'}</div>
    ${typeof regioBijTijdvak==='function'?regioBijTijdvak(k):''}
    <div class="voet" style="justify-content:center;margin-top:24px">${k>1?`<button class="knop rand" onclick="go('tijdvak',{tv:${k-1}})">← Tijdvak ${k-1}</button>`:''}${k<10?`<button class="knop rand" onclick="go('tijdvak',{tv:${k+1}})">Tijdvak ${k+1} →</button>`:''}</div>
   </div>${VOET()}`;
};

// ===== Mijn regio en Op stap: de regiocanon in de klas, op papier en in het echt =====
// - Leerling: menu "Mijn regio" met de vensters van de regiocanon van de school, een les per venster, oefenen en een werkblad.
// - Docent: kiest per klas de regiocanon (klasinstelling, nooit per leerling) en print werkbladen en een lesbrief voor het uitje.
// - Ouders: "Op stap" (#opstap) werkt zonder account. Kies een stad en een leeftijd; les, vragen, opdrachten en werkblad
//   passen zich aan. Er wordt niets verstuurd en niets over het kind bewaard: alleen de gekozen stad, leeftijd en afgevinkte
//   opdrachten blijven op dit apparaat (localStorage), zonder naam.
const OPSTAP_KEY = 'gesniveau-opstap';
function opstapStaat(){ try{ return JSON.parse(localStorage.getItem(OPSTAP_KEY)||'{}')||{} }catch(e){ return {} } }
function opstapBewaar(x){ try{ localStorage.setItem(OPSTAP_KEY,JSON.stringify(Object.assign(opstapStaat(),x))) }catch(e){} }
// welke regiocanon geldt? De keuze van de school (klasinstelling) gaat voor; anders de eigen keuze op dit apparaat.
const regioSchool = () => (S&&S.klasinst&&S.klasinst.regio&&REGIO[S.klasinst.regio])?S.klasinst.regio:'';
const regioNu = () => regioSchool()||(S&&S.regio&&REGIO[S.regio]?S.regio:'');
const leeftijdNu = () => (S&&S.klas)?leeftijdVanKlas(S.klas):(opstapStaat().lt||'c');
const lesVoor = (c,lt) => ['a','b'].includes(lt)?c.les.jong:c.les.oud;
const doeVoor = (c,lt) => c.doe.filter(([l])=>l.includes(lt)).map(x=>x[1]);
const vensterVan = (rid,nr) => (REGIO[rid]?REGIO[rid].uitgewerkt:[]).find(c=>c.nr===+nr);
const regioLink = (r,nr,tekst) => `<a href="${esc(regioUrl(r,nr))}" target="_blank" rel="noopener">${esc(tekst||'Lees dit venster op canonvannederland.nl')}</a>`;
const bronRegel = (r,c) => `<p class="klein zacht bronregel">Bron: ${esc(r.naam)}, venster ${c.nr} “${esc(c.titel)}”, ${regioLink(r,c.nr,'canonvannederland.nl')}. Les, vragen en opdrachten zijn eigen teksten van Op Niveau.</p>`;
const leeftijdKeuze = (lt,fn) => `<div class="nivkeuze lkeuze" role="group" aria-label="Leeftijd">${LEEFTIJDEN.map(x=>`<button class="${x.id===lt?'aan':''}" onclick="${fn}('${x.id}')">${esc(x.kort)}</button>`).join('')}</div>`;

// ---------- regio kiezen (provincie, dan canon) ----------
function regioKiezerHtml(doel,gekozen){
  const prov=[...new Set(REGIOS.map(r=>r.provincie))];
  return `<label class="klein" for="rgProv">Provincie</label><select id="rgProv" onchange="regioProvGekozen('${doel}')"><option value="">Kies een provincie</option>${prov.map(p=>`<option ${gekozen&&REGIO[gekozen].provincie===p?'selected':''}>${esc(p)}</option>`).join('')}</select>
    <div id="rgCanons">${gekozen?regioCanonsHtml(REGIO[gekozen].provincie,doel,gekozen):''}</div>`;
}
function regioCanonsHtml(p,doel,gekozen){
  const rs=REGIOS.filter(r=>r.provincie===p).sort((a,b)=>(b.uitgewerkt.length-a.uitgewerkt.length)||a.naam.localeCompare(b.naam,'nl'));
  return `<label class="klein" for="rgCanon">Regiocanon</label><select id="rgCanon">${rs.map(r=>`<option value="${esc(r.id)}" ${r.id===gekozen?'selected':''}>${esc(r.naam)}${r.uitgewerkt.length?' ✓ met lessen':''}</option>`).join('')}</select>
    <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="regioOpslaan('${doel}')">Kiezen</button></div>`;
}
function regioProvGekozen(doel){ const p=$('#rgProv').value; $('#rgCanons').innerHTML=p?regioCanonsHtml(p,doel,''):'' }
function regioOpslaan(doel){
  const id=$('#rgCanon')&&$('#rgCanon').value; if(!REGIO[id]) return melding('Kies een regiocanon.');
  if(doel==='docent') return klasRegio(DOC.klas,id);
  S.regio=id; bewaar(); go('regio');
}

// ---------- leerling: Mijn regio ----------
SCHERMEN.regio=function(p={}){
  const rid=regioNu(), r=REGIO[rid], school=!!regioSchool();
  const kop=`<section class="foto paginakop regiokop" style="border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="display:block;margin-top:10px">Mijn regio${r?' · '+esc(r.provincie):''}</span><h1>📍 ${r?esc(r.naam):'Kies je regio'}</h1></div></section>`;
  if(!r||p.kies) return `${kop}<div class="wrap smal"><div class="kaart"><p>Naast de Canon van Nederland heeft bijna elke streek een eigen canon: de geschiedenis van jouw eigen omgeving. Kies de regio waar je woont of naar school gaat.</p>${regioKiezerHtml('leerling',rid)}</div></div>${VOET()}`;
  const st=c=>{ const x=ldS(regioLdId(r,c.nr)); return x.b>=DREMPEL?'af':x.n?'bezig':'nog' };
  const kaart=c=>{ const x=ldS(regioLdId(r,c.nr)); return `<div class="tlvenster ${st(c)}"><span class="vnr">${c.nr}</span><div><b>${esc(c.titel)}</b><small>${esc(c.periode)} · tijdvak ${c.tv}${x.n?` · ${Math.round(x.b)}%`:''}</small><p>${esc(Cap(c.kern))}</p></div>
      <button class="knop zacht klein" onclick="go('regioVenster',{regio:'${r.id}',nr:${c.nr}})">Bekijk</button></div>` };
  const af=r.uitgewerkt.filter(c=>st(c)==='af').length, uitNrs=new Set(r.uitgewerkt.map(c=>c.nr));
  const overig=r.vensters.filter(v=>!uitNrs.has(v.nr));
  return `${kop}<div class="wrap smal">
    <div class="kaart">${r.intro?`<p>${esc(r.intro)}</p>`:''}
     ${r.uitgewerkt.length?`<p class="klein zacht">${af} van ${r.uitgewerkt.length} vensters beheerst.</p><button class="knop vol" onclick="startOefen({modus:'regio',regio:'${r.id}'})">Oefen mijn regio</button>`:`<p>Voor deze regio maken we de lessen nog. Je kunt de vensters wel al lezen op ${regioLink(r,0,'canonvannederland.nl')}.</p>`}
     <p class="klein zacht" style="margin-top:12px">${school?'Je school heeft deze regio gekozen.':`<a href="#" onclick="go('regio',{kies:1});return false">Andere regio kiezen</a>`}</p></div>
    ${r.uitgewerkt.length?`<h2 class="sectie">Vensters met les en opdrachten (${r.uitgewerkt.length})</h2><div class="tlvensterlijst">${r.uitgewerkt.slice().sort((a,b)=>a.j-b.j).map(kaart).join('')}</div>`:''}
    ${overig.length?`<h2 class="sectie">Meer vensters uit deze canon</h2><div class="kaart"><ul class="regiolijst">${overig.map(v=>`<li><span class="zacht klein">${esc(v.periode)}</span> ${regioLink(r,v.nr,v.titel)}</li>`).join('')}</ul><p class="klein zacht">Deze vensters staan op canonvannederland.nl. Lessen en opdrachten volgen.</p></div>`:''}
  </div>${VOET()}`;
};
SCHERMEN.regioVenster=function(p){
  const r=REGIO[p.regio], c=vensterVan(p.regio,p.nr); if(!c) return SCHERMEN.regio();
  const lt=p.lt||leeftijdNu(), doe=doeVoor(c,lt), t=TV(c.tv);
  return `<section class="foto paginakop regiokop" style="border-radius:0;min-height:200px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('regio')">← ${esc(r.naam)}</button>
     <span class="eyebrow" style="display:block;margin-top:10px">Venster ${c.nr} · ${esc(c.periode)} · tijdvak ${c.tv}: ${esc(t.naam)}</span><h1>${esc(c.titel)}</h1></div></section>
   <div class="wrap smal">
    <div class="kaart"><h3 class="kaartkop">De les</h3><p class="regioles">${esc(lesVoor(c,lt))}</p>
     <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefen({modus:'ld',ld:'${regioLdId(r,c.nr)}'})">Oefen dit venster</button><button class="knop zacht" onclick="go('werkblad',{regio:'${r.id}',nr:${c.nr},lt:'${lt}'})">Werkblad (papier)</button></div></div>
    <div class="kaart"><h3 class="kaartkop">In het echt: ${esc(c.plek.naam)}</h3><p class="klein"><b>Waar:</b> ${esc(c.plek.waar)}</p><p class="klein zacht">${esc(c.plek.let)}</p>
     <ol class="doelijst">${doe.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>
    ${bronRegel(r,c)}
   </div>${VOET()}`;
};

// ---------- werkblad op papier (leerling, ouder of leerkracht) ----------
// wie: 'leerling' (zonder antwoorden), 'ouder' (antwoorden onderaan), 'docent' (lesbrief: voorbereiden, uitje, verwerken en antwoorden)
SCHERMEN.werkblad=function(p){
  const r=REGIO[p.regio], c=vensterVan(p.regio,p.nr); if(!c) return SCHERMEN.regio();
  const lt=p.lt||'c', L=LEEFTIJDEN.find(x=>x.id===lt), wie=p.wie||'leerling', jong=['a','b'].includes(lt);
  const vragen=c.vragen.map(lijstMC).slice(0,jong?2:3);
  const terug=wie==='leerling'?`go('regioVenster',{regio:'${r.id}',nr:${c.nr}})`:wie==='docent'?`go('regioDocent')`:`go('opstapVenster',{regio:'${r.id}',nr:${c.nr}})`;
  const r2=RNG(c.nr*31+lt.charCodeAt(0)), opties=q=>r2.shuffle([q.goed].concat(q.fout));
  const lijnen=n=>`<div class="wblijnen">${'<i></i>'.repeat(n)}</div>`;
  const antwoorden=`<div class="wbantw"><h3>Antwoorden</h3><ol>${vragen.map(q=>`<li>${esc(q.goed)}</li>`).join('')}<li>${esc(c.open[1])}</li></ol></div>`;
  return `<div class="wrap smal werkblad"><div class="noprint top"><button class="terug" onclick="${terug}">← Terug</button><button class="knop" onclick="window.print()">🖨 Printen</button></div>
   <div class="wbkop"><span>Geschiedenis op Niveau · ${esc(r.naam)}</span><span>${esc(L.kort)} (${esc(L.groep)})</span></div>
   <h1>${esc(c.titel)}</h1><p class="klein zacht">Venster ${c.nr} · ${esc(c.periode)} · tijdvak ${c.tv}: ${esc(TV(c.tv).naam)}</p>
   ${wie==='docent'?`<div class="wbblok"><h3>Voor de leerkracht</h3><p><b>Voorbereiden in de klas:</b> ${esc(c.klas.voor)}</p><p><b>Het uitje:</b> ${esc(c.plek.naam)}. ${esc(c.plek.waar)}. ${esc(c.plek.let)}</p><p><b>Terug in de klas:</b> ${esc(c.klas.na)}</p></div>`:''}
   <div class="wbblok"><h3>Lees</h3><p>${esc(lesVoor(c,lt))}</p></div>
   <div class="wbblok"><h3>Kruis het goede antwoord aan</h3><ol>${vragen.map(q=>`<li><p>${q.vraag}</p><ul class="wbkeuze">${opties(q).map(o=>`<li>☐ ${esc(o)}</li>`).join('')}</ul></li>`).join('')}
     <li><p>${c.open[0]}</p>${lijnen(1)}</li></ol></div>
   <div class="wbblok"><h3>Op pad: ${esc(c.plek.naam)}</h3><p class="klein">${esc(c.plek.waar)}</p><ol>${doeVoor(c,lt).map(x=>`<li><p>${esc(x)}</p>${lijnen(jong?1:2)}</li>`).join('')}</ol></div>
   <div class="wbblok"><h3>${jong?'Teken wat je hebt gezien':'Wat wist je nog niet? Schrijf of teken het op'}</h3><div class="wbteken"></div></div>
   ${wie!=='leerling'?antwoorden:''}
   ${bronRegel(r,c)}</div>`;
};

// ---------- docent: regio per klas, werkbladen en uitjes ----------
const klasRegioHtml = (klas,inst) => `<div style="margin-top:12px"><b>Regiocanon van ${esc(klas)}:</b> ${inst.regio&&REGIO[inst.regio]?esc(REGIO[inst.regio].naam):'<span class="zacht">nog niet gekozen</span>'}
  <button class="knop zacht klein" onclick="go('regioDocent')">${inst.regio?'Lessen, werkbladen en uitjes':'Regio kiezen'}</button></div>`;
async function klasRegio(klas,regio){
  if(DOC.data&&DOC.data.lokaal){ DOC.data.klasinst[klas]=Object.assign({},DOC.data.klasinst[klas]||{},{regio}); melding('Opgeslagen'); return go('regioDocent') }
  try{ const j=await api('klasinstelling',{docentcode:DOC.code,klas,regio}); DOC.data.klasinst[klas]=j.klasinst; melding('Regio opgeslagen'); go('regioDocent') }catch(e){ melding(esc(e.message)) }
}
SCHERMEN.regioDocent=function(p={}){
  if(!DOC.data) return SCHERMEN.docentLogin();
  const klas=DOC.klas, inst=(klas&&DOC.data.klasinst&&DOC.data.klasinst[klas])||{}, r=REGIO[inst.regio];
  const lt=leeftijdVanKlas(klas);
  const kop=`<div class="wrap smal"><div class="top"><button class="terug" onclick="go('docent')">← Docentendashboard</button><h1>Mijn regio${klas?' · '+esc(klas):''}</h1></div>`;
  if(!klas) return kop+`<div class="kaart"><p>Kies eerst een klas in het dashboard voor docenten. De regio stel je per klas in.</p></div></div>`;
  if(!r||p.kies) return kop+`<div class="kaart"><p>Kies de regiocanon die bij uw school past. Al uw leerlingen in ${esc(klas)} zien dan dezelfde regio. Er wordt niets over leerlingen opgeslagen.</p>${regioKiezerHtml('docent',inst.regio)}</div></div>`;
  return kop+`<div class="kaart"><p><b>${esc(r.naam)}</b> (${esc(r.provincie)}) · <a href="#" onclick="go('regioDocent',{kies:1});return false">andere regio</a></p>
    ${r.uitgewerkt.length?`<p class="klein zacht">Per venster: een werkblad voor de leerlingen (niveau van ${esc(klas)}) en een lesbrief met het uitje en de antwoorden. De leerlingen oefenen in de app onder Mijn regio.</p>`:`<p>Voor deze regio maken we de lessen nog. De vensters staan op ${regioLink(r,0,'canonvannederland.nl')}.</p>`}</div>
    ${r.uitgewerkt.slice().sort((a,b)=>a.j-b.j).map(c=>`<div class="kaart rij"><div style="flex:1"><b>${esc(c.titel)}</b><br><small class="zacht">${esc(c.periode)} · uitje: ${esc(c.plek.naam)}</small></div>
      <button class="knop zacht klein" onclick="go('werkblad',{regio:'${r.id}',nr:${c.nr},lt:'${lt}',wie:'leerling'})">Werkblad</button><button class="knop zacht klein" onclick="go('werkblad',{regio:'${r.id}',nr:${c.nr},lt:'${lt}',wie:'docent'})">Lesbrief en uitje</button></div>`).join('')}</div>${VOET()}`;
};

// ---------- ouders: Op stap in de stad (zonder account) ----------
const opstapRegios = () => REGIOS.filter(r=>r.uitgewerkt.length);
function opstapLeeftijd(lt){ opstapBewaar({lt}); go(scherm,Object.assign({},param,{lt})) }
function opstapStad(id){ opstapBewaar({regio:id}); go('opstap') }
SCHERMEN.opstap=function(){
  const o=opstapStaat(), rs=opstapRegios(), r=REGIO[o.regio]&&REGIO[o.regio].uitgewerkt.length?REGIO[o.regio]:null, lt=o.lt||'c';
  const terug=S&&S.naam?`<button class="terug" onclick="go('home')">← Dashboard</button>`:`<button class="terug" onclick="vpNaarVoorpagina()">← Geschiedenis op Niveau</button>`;
  return `<section class="foto paginakop regiokop" style="border-radius:0;min-height:220px"><div class="wrap" style="width:100%;padding-bottom:0">${terug}<span class="eyebrow" style="display:block;margin-top:10px">Op stap · voor ouders en kinderen</span><h1>📍 Beleef de geschiedenis van de stad</h1></div></section>
   <div class="wrap smal">
    <div class="kaart"><p>Kies een stad en de leeftijd van uw kind. Bij elke plek krijgt u een korte uitleg en vragen om samen te beantwoorden. Er zijn ook opdrachten om op de plek zelf te doen en een werkblad om te printen. U hebt geen account nodig en we bewaren niets over uw kind.</p>
     <h3 class="kaartkop">Stad</h3><div class="nivkeuze">${rs.map(x=>`<button class="${r&&x.id===r.id?'aan':''}" onclick="opstapStad('${x.id}')">${esc(x.kort||x.naam)}</button>`).join('')}</div>
     <p class="klein zacht">Meer steden volgen. De regiocanons van heel Nederland staan op ${regioLink({pad:'/nl/regiocanons'},0,'canonvannederland.nl')}.</p>
     <h3 class="kaartkop">Leeftijd</h3>${leeftijdKeuze(lt,'opstapLeeftijd')}</div>
    ${r?`<h2 class="sectie">${esc(r.kort||r.naam)}: ${r.uitgewerkt.length} plekken</h2><p class="klein zacht">Van oud naar nieuw. Kies er een paar uit voor een middag.</p><div class="tlvensterlijst">${r.uitgewerkt.slice().sort((a,b)=>a.j-b.j).map(c=>{ const k=(o.af||{})[r.id+'.'+c.nr]||0, n=doeVoor(c,lt).length;
      return `<div class="tlvenster ${k>=n?'af':k?'bezig':'nog'}"><span class="vnr">${c.nr}</span><div><b>${esc(c.plek.naam)}</b><small>${esc(c.titel)} · ${esc(c.periode)}${k?` · ${Math.min(k,n)} van ${n} opdrachten`:''}</small><p>${esc(c.plek.waar)}</p></div><button class="knop zacht klein" onclick="go('opstapVenster',{regio:'${r.id}',nr:${c.nr}})">Open</button></div>` }).join('')}</div>`:''}
   </div>${VOET()}`;
};
SCHERMEN.opstapVenster=function(p){
  const r=REGIO[p.regio], c=vensterVan(p.regio,p.nr); if(!c) return SCHERMEN.opstap();
  const o=opstapStaat(), lt=p.lt||o.lt||'c', doe=doeVoor(c,lt), sleutel=r.id+'.'+c.nr, gedaan=(o.vink||{})[sleutel]||[];
  const vragen=c.vragen.map(lijstMC).slice(0,['a','b'].includes(lt)?2:4), r2=RNG(c.nr*17+lt.charCodeAt(0));
  return `<section class="foto paginakop regiokop" style="border-radius:0;min-height:200px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('opstap')">← Alle plekken</button>
     <span class="eyebrow" style="display:block;margin-top:10px">${esc(c.titel)} · ${esc(c.periode)}</span><h1>${esc(c.plek.naam)}</h1></div></section>
   <div class="wrap smal">
    <div class="kaart">${leeftijdKeuze(lt,'opstapLeeftijd')}<p class="klein"><b>Waar:</b> ${esc(c.plek.waar)}</p><p class="klein zacht">${esc(c.plek.let)}</p></div>
    <div class="kaart"><h3 class="kaartkop">Lees samen</h3><p class="regioles">${esc(lesVoor(c,lt))}</p><button class="rmknop" onclick="opstapVoorlezen(this)">🔊 Lees voor</button></div>
    <div class="kaart"><h3 class="kaartkop">Weet je het?</h3>${vragen.map((q,i)=>`<div class="osvraag" data-i="${i}"><p><b>${i+1}.</b> ${q.vraag}</p><div class="osopties">${r2.shuffle([q.goed].concat(q.fout)).map(x=>`<button class="optie" data-goed="${x===q.goed?1:0}" onclick="opstapAntwoord(this)">${esc(x)}</button>`).join('')}</div><p class="osuitleg klein" hidden>${esc(q.uitleg||Cap(c.kern)+".")}</p></div>`).join('')}</div>
    <div class="kaart"><h3 class="kaartkop">Doe het op de plek zelf</h3><ul class="vinklijst">${doe.map((x,i)=>`<li><label><input type="checkbox" ${gedaan.includes(i)?'checked':''} onchange="opstapVink('${sleutel}',${i},this.checked)"> ${esc(x)}</label></li>`).join('')}</ul></div>
    <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="go('werkblad',{regio:'${r.id}',nr:${c.nr},lt:'${lt}',wie:'ouder'})">Werkblad printen</button></div>
    ${bronRegel(r,c)}
   </div>${VOET()}`;
};
function opstapAntwoord(b){
  const blok=b.closest('.osvraag'); if(blok.dataset.klaar) return; blok.dataset.klaar='1';
  const goed=b.dataset.goed==='1'; b.classList.add(goed?'goed':'fout');
  $$('.optie',blok).forEach(x=>{ x.disabled=true; if(x.dataset.goed==='1') x.classList.add('goed') });
  const u=$('.osuitleg',blok); u.hidden=false; u.insertAdjacentHTML('afterbegin',goed?'<b>Goed zo!</b> ':'<b>Bijna.</b> ');
}
function opstapVink(sleutel,i,aan){
  const o=opstapStaat(), v=Object.assign({},o.vink||{}), l=new Set(v[sleutel]||[]); aan?l.add(i):l.delete(i); v[sleutel]=[...l];
  const af=Object.assign({},o.af||{}); af[sleutel]=l.size; opstapBewaar({vink:v,af});
}
function opstapVoorlezen(b){
  const t=$('.regioles',b.closest('.kaart')); if(!t||!('speechSynthesis' in window)) return melding('Voorlezen werkt niet in deze browser.');
  try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t.textContent); u.lang='nl-NL'; u.rate=.9; speechSynthesis.speak(u) }catch(e){}
}

// ---------- de regio in het scherm van een tijdvak ----------
function regioBijTijdvak(k){
  const r=REGIO[regioNu()]; if(!r) return '';
  const vs=r.uitgewerkt.filter(c=>c.tv===k); if(!vs.length) return '';
  return `<h2 class="sectie">In ${esc(r.kort||r.naam)}</h2><div class="tlvensterlijst">${vs.map(c=>`<div class="tlvenster"><span class="vnr">📍</span><div><b>${esc(c.titel)}</b><small>${esc(c.periode)}</small><p>${esc(Cap(c.kern))}</p></div><button class="knop zacht klein" onclick="go('regioVenster',{regio:'${r.id}',nr:${c.nr}})">Bekijk</button></div>`).join('')}</div>`;
}
// ---------- kaart op het dashboard ----------
function regioKaart(){
  const r=REGIO[regioNu()];
  if(!r) return `<div class="kaart regiokaart"><h3 class="kaartkop">📍 Mijn regio</h3><p class="klein">Leer ook de geschiedenis van je eigen omgeving: kies je regiocanon.</p><button class="knop zacht klein" onclick="go('regio')">Kies je regio</button></div>`;
  const af=r.uitgewerkt.filter(c=>ldS(regioLdId(r,c.nr)).b>=DREMPEL).length;
  return `<div class="kaart regiokaart"><h3 class="kaartkop">📍 ${esc(r.naam)}</h3><p class="klein zacht">${r.uitgewerkt.length?`${af} van ${r.uitgewerkt.length} vensters beheerst`:'Lessen volgen nog'}</p><div class="voet" style="justify-content:flex-start"><button class="knop zacht klein" onclick="go('regio')">Bekijk mijn regio</button>${r.uitgewerkt.length?`<button class="knop zacht klein" onclick="startOefen({modus:'regio',regio:'${r.id}'})">Oefen</button>`:''}</div></div>`;
}

// ===== Voorpagina en inlogpagina =====
// Geschiedenis op Niveau opent met een gewone voorpagina: wat is het, voor wie, hoe ziet het eruit.
// Rechtsboven staat de knop Inloggen. Die opent de inlogpagina (#inloggen) met alle manieren om in te loggen.
// Leerlingen die al ingelogd zijn gaan meteen naar hun dashboard.
const VP = {
  app: 'Geschiedenis op Niveau', ander: 'Taal op Niveau', anderUrl: 'https://taal-op-niveau.nl/',
  anderTekst: 'Lezen, woordenschat, spelling en grammatica. Dezelfde aanpak: op het eigen niveau, met uitleg bij elke fout.',
  basis: 'https://taalenrekenenopniveau.nl/',
  kop: 'Geschiedenis die blijft hangen',
  intro: 'Geschiedenis op Niveau is een online oefenprogramma voor groep 5 tot en met klas 3. Leerlingen leren de tien tijdvakken, de vijftig vensters van de Canon van Nederland en historisch denken, precies op hun eigen niveau, met uitleg bij elke fout. Hun tijdlijn loopt zichtbaar vol.',
  usp: ['Op jouw niveau', 'Alle 50 canonvensters', 'Een tijdlijn die volloopt'],
  domeinen: 'Tijd · Tijdvakken · Canon · Begrippen · Bronnen · Verbanden',
  niveaus: 'Twaalf niveaus: in groep 5 tot en met 8 de hele tijdlijn met alle canonvensters, in klas 1 tot en met 3 nog eens, dieper en met de kenmerkende aspecten.',
  kenmerken: [
    ['🎯', 'Op het eigen niveau', 'Een korte instaptoets bepaalt waar je begint. Gaat het goed, dan worden de vragen moeilijker. Gaat het mis, dan makkelijker. Zo oefen je niet te makkelijk en niet te moeilijk.'],
    ['🗺️', 'Een tijdlijn die volloopt', 'Elk tijdvak kleurt in zodra je het beheerst, en elk canonvenster licht op als je het kent. Zo zie je je kennis van de prehistorie tot nu groeien.'],
    ['💡', 'Uitleg bij elke fout', 'Bij een fout krijg je het verhaal erachter. De vraag komt later in een andere vorm terug, tot je het echt weet.'],
    ['🧭', 'Historisch denken', 'Niet alleen jaartallen: ook bronnen lezen, feit en mening, oorzaak en gevolg, en wat het verleden met nu te maken heeft.']
  ],
  schermen: [
    ['dashboard', 'Je eigen tijdlijn', 'Tien tijdvakken die inkleuren en vijftig canonvensters die oplichten.'],
    ['vraag', 'Vragen één voor één', 'Met aanwijzingen, bronnen, ordenen op de tijdlijn en koppelen. Elke vraag kan worden voorgelezen.'],
    ['uitleg', 'Uitleg bij een fout', 'Je ziet waarom het fout was en leest het verhaal van het venster. De fout komt later terug.'],
    ['domein', 'Elk tijdvak apart', 'Wat je van het tijdvak moet weten, de canonvensters erbij en oefenen per tijdvak. Zes domeinen: tijd, tijdvakken, canon, begrippen, bronnen en verbanden.']
  ],
  scholenKop: 'Geschiedenis op Niveau in de klas',
  startKop: 'Al een account?',
  scholen: 'Scholen kunnen Geschiedenis op Niveau naast hun methode gebruiken. De leerkracht ziet in een dashboard hoe de groep ervoor staat en welke tijdvakken nog wankel zijn. Een proefperiode is gratis. Neem contact op voor de mogelijkheden.'
};

const vpSchool = () => typeof SCHOOL !== 'undefined' && !!SCHOOL;
const vpNaarInloggen = () => { try { if (location.hash !== '#inloggen') history.pushState(null, '', '#inloggen') } catch (e) {} go('inloggen') };
const vpNaarVoorpagina = () => { try { if (location.hash) history.replaceState(null, '', location.pathname + location.search) } catch (e) {} go('welkom') };
// terugknop van de browser: van de inlogpagina terug naar de voorpagina (en weer vooruit)
window.addEventListener('popstate', () => {
  if (S && S.naam) return;
  if (location.hash === '#inloggen' && scherm !== 'inloggen') go('inloggen');
  else if (location.hash !== '#inloggen' && scherm === 'inloggen') go('welkom');
});

SCHERMEN.welkom = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  const ladder = NIVEAUS.map(x => `<li><b>${x.n}</b><span>${esc(x.ref)}</span></li>`).join('');
  return `<section class="foto held vpheld" style="${foto('start', 1800)}"><div class="in"><div>
    <span class="eyebrow">${esc(VP.app)} · groep 5 tot en met klas 3</span>
    <h1>${esc(VP.kop)}</h1>
    <p>${esc(VP.intro)}</p>
    <div class="heldknoppen"><button class="knop groot" onclick="vpNaarInloggen()">Inloggen</button>${typeof DEMOFILM !== 'undefined' && DEMOFILM ? demoFilmKnop() : typeof demoStart === 'function' ? '<button class="knop groot filmknop" type="button" onclick="demoStart()">Probeer de demo</button>' : ''}</div>
    <ul class="usp">${VP.usp.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div></div></section>
   <main class="vp">
   <section class="vpblok"><div class="vpin">
    <span class="eyebrow vpey">Wat is ${esc(VP.app)}?</span>
    <h2>Eén leerlijn zonder klasgrenzen</h2>
    <p class="vplead">Niet het niveau van de klas telt, maar dat van de leerling. Wie verder is, gaat door. Wie iets nog lastig vindt, krijgt extra oefening en uitleg. Het werkt in de browser op Chromebook, iPad, laptop en telefoon.</p>
    <div class="vpkenmerken">${VP.kenmerken.map(([i, t, x]) => `<div class="kaart vpkenmerk"><span class="vpicoon" aria-hidden="true">${i}</span><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div>
   </div></section>
   <section class="vpblok vpgrijs"><div class="vpin">
    <span class="eyebrow vpey">Voor wie?</span>
    <h2>Van groep 5 tot en met klas 3</h2>
    <p class="vplead">${esc(VP.niveaus)} Iedere leerling begint op het niveau dat bij hem of haar past. Onderdelen: ${esc(VP.domeinen)}.</p>
    <ol class="vpladder" aria-label="De twaalf niveaus">${ladder}</ol>
   </div></section>
   <section class="vpblok" id="zo-ziet-het-eruit"><div class="vpin">
    <span class="eyebrow vpey">Zo ziet het eruit</span>
    <h2>Een kijkje in de app</h2>
    <div class="vpschermen">${VP.schermen.map(([f, t, x]) => `<figure class="kaart"><img src="voorpagina/${f}.jpg" alt="${esc(t)}" loading="lazy" width="960" height="640"><figcaption><b>${esc(t)}</b>${esc(x)}</figcaption></figure>`).join('')}</div>
    ${typeof DEMOFILM !== 'undefined' && DEMOFILM ? `<div class="kaart vpfilm"><div><h3>Liever een filmpje?</h3><p class="zacht">${esc(VP.film||'')}</p></div><button class="knop" onclick="demoFilm()" type="button">▶ Speel het filmpje af</button></div>` : ''}
   </div></section>
   <section class="vpblok vpgrijs"><div class="vpin"><div class="vptwee">
    <div class="kaart vpdoel"><span class="eyebrow vpey">Voor ouders</span><h3>Thuis oefenen</h3>
     <p>Met een ouderaccount oefent uw kind thuis op het eigen niveau. U ziet wat goed gaat en wat nog aandacht nodig heeft. Uw kind heeft geen e-mailadres of wachtwoord nodig: u koppelt het apparaat met een code.</p>
     <div class="vprij"><a class="knop" href="${VP.basis}account.html?aanmelden=1">Aanmelden</a><a class="knop zacht" href="${VP.basis}prijzen.html">Prijzen</a><a class="vplink" href="${VP.basis}">Meer voor ouders →</a></div></div>
    <div class="kaart vpdoel"><span class="eyebrow vpey">Voor scholen</span><h3>${esc(VP.scholenKop)}</h3>
     <p>${esc(VP.scholen)}</p>
     <div class="vprij"><button class="knop zacht" onclick="go('contact')">Neem contact op</button></div></div>
   </div></div></section>
   <section class="vpblok"><div class="vpin">
    <div class="kaart vpprivacy"><h3>Veilig en zonder reclame</h3><ul>
     <li>Geen reclame, geen tracking-cookies en geen verkoop van gegevens.</li>
     <li>Van een leerling bewaren we zo weinig mogelijk: geen foto's, geen adres, geen geboortedatum.</li>
     ${VP.privacy ? `<li>${esc(VP.privacy)}</li>` : ''}</ul></div>
    <div class="kaart vpstart"><div><h3>${esc(VP.startKop)}</h3><p class="zacht">Log in en ga verder waar je gebleven was.</p></div><button class="knop" onclick="vpNaarInloggen()">Inloggen</button></div>
    <div class="kaart zusje vpzus"><div style="flex:1;min-width:220px"><span class="eyebrow vpey">Ook op niveau oefenen</span><h3 style="margin:6px 0 4px">${esc(VP.ander)}</h3><p class="zacht" style="margin:0">${esc(VP.anderTekst)}</p></div><a class="knop zacht" href="${VP.anderUrl}" rel="noopener">Naar ${esc(VP.ander)} →</a></div>
    ${installLink()}
   </div></section></main>${VOET()}`;
};

// Inlogpagina: alle manieren om binnen te komen op één plek.
SCHERMEN.inloggen = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  const tegel = (ey, t, x, knop, actie) => `<div class="kaart vptegel"><span class="eyebrow vpey">${ey}</span><h3>${t}</h3><p class="zacht">${x}</p><button class="knop vol" onclick="${actie}">${knop}</button></div>`;
  const tegels = [
    typeof PILOTS !== 'undefined' ? tegel('School', 'Ik heb een kaartje van school', 'Log in met de code op je kaartje.', 'Inloggen met kaartje', "go('pilotWelkom')") : '',
    typeof GEZIN !== 'undefined' && GEZIN.url ? tegel('Thuis', 'Thuis met een ouderaccount', 'Je ouder maakt een koppelcode in het ouderportaal.', 'Koppel dit apparaat', "go('gezinKoppel')") : '',
    typeof demoStart === 'function' ? tegel('Demo', 'Eerst rondkijken', 'Probeer de app zonder account. Er wordt niets bewaard.', 'Bekijk de demo', 'demoStart()') : ''
  ].filter(Boolean);
  return `<div class="wrap vpinlog" style="max-width:1000px">
   <p class="vpterug"><a href="#" onclick="vpNaarVoorpagina();return false">← Terug naar de voorpagina</a></p>
   <h1>Inloggen</h1><p class="zacht vplead">Kies hoe je wilt inloggen.</p>
   ${tegels.length ? `<div class="vptegels">${tegels.join('')}</div>` : ''}
   ${!serverModus() ? `<div class="kaart" id="aanmelden" style="margin-top:22px"><h3 style="margin-top:0">Geen kaartje of code?</h3><p class="zacht" style="margin:0">Geschiedenis op Niveau oefen je thuis met een ouderaccount: je ouder of verzorger meldt je aan op <a href="${VP.basis}">de site van Op Niveau</a> en maakt daar een koppelcode. Ben je leerkracht en wil je het in de klas gebruiken? <a href="#" onclick="go('contact');return false">Neem contact op</a>.</p></div>` : `
   <div class="welkom-grid" id="aanmelden" style="margin-top:22px">
   ${serverModus() ? `<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Terugkomen</span><h3 style="margin:6px 0 0">Ik heb al een account</h3>
    <p class="zacht" style="margin:6px 0 0;font-size:15px">Nieuw apparaat, of de app opnieuw geopend? Vul je leerling-ID en herstelcode in. Je voortgang komt terug.</p>
    <label class="label" for="hId">Leerling-ID</label><input type="text" id="hId" autocapitalize="characters" placeholder="bijv. K1-K7QM">
    <label class="label" for="hCode">Herstelcode (6 cijfers)</label><input type="text" id="hCode" inputmode="numeric" maxlength="6" onkeydown="if(event.key==='Enter')herstelAccount()">
    <div class="voet"><button class="knop vol" onclick="herstelAccount()">Herstel mijn voortgang</button></div></div>` :
    `<div class="kaart"><h3 style="margin-top:0">Testmodus</h3><p class="zacht" style="margin:0">Er is nog geen server ingesteld. De voortgang staat alleen op dit apparaat.</p></div>`}
   <div class="kaart"><span class="eyebrow" style="color:var(--knop)">Eerste keer</span><h3 style="margin:6px 0 0">Ik ben nieuw</h3>
    <label class="label" for="wNaam">Je voor- en achternaam</label><input type="text" id="wNaam" autocomplete="name">
    <label class="label" for="wKlas">Je groep of klas</label>${klasSelect('wKlas')}
    ${serverModus() ? `<label class="label" for="wCode">Inschrijfcode</label><input type="text" id="wCode" autocomplete="off" autocapitalize="characters">
    <p class="zacht" style="margin:6px 0 0;font-size:14px">Een nieuw account maken kan alleen met een inschrijfcode. Die krijg je van je leerkracht. Thuis oefenen? Dan maakt je ouder een <a href="${VP.basis}">ouderaccount</a>.</p>` : ''}
    <div class="voet"><button class="knop zacht vol" id="wMaak" onclick="nieuwAccount()">Account maken</button></div></div></div>
   <p class="mid zacht" style="margin-top:22px">Ben je leerkracht? <a href="#" onclick="go('docentLogin');return false">Log hier in als docent</a>.</p>`}
   ${installLink()}</div>${VOET()}`;
};
