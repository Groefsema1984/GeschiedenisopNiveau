// Geschiedenis op Niveau © 2026 Op Niveau. Alle rechten voorbehouden. Zie LICENSE.
// ===== Geschiedenis op Niveau · kern: instellingen, hulpfuncties, staat, opslag en synchronisatie =====
// Zusje van Rekenen en Taal op Niveau: dezelfde opbouw (12 niveaus, domeinen, instaptoets, adaptief oefenen, niveautoets),
// maar met eigen opslag-sleutels, zodat de apps naast elkaar op hetzelfde apparaat (en dezelfde website) werken.
const TON_SERVER = "";   // de Google Apps Script web-app van Geschiedenis op Niveau (leeg = testmodus: alles blijft op het apparaat)
const DATA_ENDPOINT_URL = (typeof window!=="undefined"&&"TON_ENDPOINT" in window)?String(window.TON_ENDPOINT||""):TON_SERVER;   // window.TON_ENDPOINT='' geeft testmodus (alleen op dit apparaat)
const BOUW = '/*BOUW*/';
const APP_NAAM = 'Geschiedenis op Niveau';
// Groepen en klassen. Geschiedenis begint in groep 5 (daar beginnen de methodes met de tijdvakken) en loopt tot klas 3
// van het voortgezet onderwijs (de onderbouw, waar de kerndoelen mens en maatschappij gelden).
const GROEPEN = ['groep 5','groep 6','groep 7','groep 8'];
const SCHOOLTYPEN = [{id:'vmbo',jaren:3,start:8,doel:11},{id:'havo',jaren:3,start:8,doel:12},{id:'vwo',jaren:3,start:8,doel:12}];
const KLASSEN = GROEPEN.concat(...SCHOOLTYPEN.map(t=>Array.from({length:t.jaren},(_,i)=>`klas ${i+1} ${t.id}`)));
const VER = 2;                            // versie van de opgeslagen staat (zelfde nummering als de andere apps)
// Ontwikkelaarsmodus (ontgrendeld met de docentcode): eigen opslag, niets naar de server, telt niet mee in statistieken.
const DEV_VLAG='gesniveau-dev', DEV = (()=>{ try{ const v=localStorage.getItem(DEV_VLAG); return gsMaster()&&v!=='0' }catch(e){ return false } })();   // master-inlog (master.js): standaard aan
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
  R:[{id:'inhoud',naam:'Wat vertelt de bron?'},{id:'maker',naam:'Maker en bedoeling'},{id:'betrouwbaar',naam:'Betrouwbaar en bruikbaar'},{id:'beeld',naam:'Kijken naar plaatjes'},{id:'kunst',naam:'Kijken naar kunst en erfgoed'},{id:'film',naam:'Kijken naar een filmpje'},{id:'kaart',naam:'Tik op de kaart'}],
  V:[{id:'oorzaak',naam:'Oorzaak en gevolg'},{id:'verandering',naam:'Verandering en continuïteit'},{id:'nu',naam:'Het verleden in het heden'},{id:'perspectief',naam:'Twee kanten: perspectief'},{id:'herdenken',naam:'Herdenken en erfgoed'},{id:'wereld',naam:'Nederland en de wereld'}]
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
const DREMPEL = 80;                       // beheersing waarbij een domein "Klaar voor de toets" is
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
  if(S&&(S.gv||0)<3){ try{ gegevenOpschonen(S); bewaar(false); localStorage.setItem(KEY+'-reserve',JSON.stringify(S)); const vk=lees(KEY+'-v1-kopie'); if(vk){ gegevenDiep(vk,0); localStorage.setItem(KEY+'-v1-kopie',JSON.stringify(vk)) } }catch(e){} }   // getypte tekst volgens de witte lijst van 24-12 (privacy), ook de reservekopieën
}
function bewaar(sync=true){
  if(!S) return; S.upd=Date.now();
  try{ const oud=localStorage.getItem(KEY); if(oud) localStorage.setItem(KEY+'-reserve',oud); localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
  if(sync) planSync();
}

// ---------- samenvoegen (zelfde regels als server/Code.gs) ----------
const MAX_VELDEN = new Set(['tijd','aantal','goed','max','instapVrij']);   // instapVrij: de nieuwste toestemming van de ouder wint (Economie 28-12)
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
  if(typeof a==='number'&&typeof b==='number'){ const v=pad.split('.').pop(); if(MAX_VELDEN.has(v)||pad.startsWith('.week.')||pad.startsWith('.dag.')||pad.startsWith('.tpa.')) return Math.max(a,b) }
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
let syncNaSamen=false;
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
    let j=await api('sync2',Object.assign({id:S.id,code:S.code,events:evs},metStaat?{staat:uit()}:{},typeof opnDossierVak==='function'&&opnDossierVak()?{vak:opnDossierVak()}:{}));
    if(j.vraagStaat) j=await api('sync2',{id:S.id,code:S.code,staat:uit(),events:[]});
    if(j.staat){ const bew={code:S.code,naam:S.naam,srv:S.srv,gezin:S.gezin,toegang:S.toegang}; S=tpaNaSync(gegevenOpschonen(mergeStaat(S,migreer(j.staat)))); S.code=bew.code; if(bew.gezin) Object.assign(S,bew) }
    if(j.toegang&&typeof gezinStand==='function') gezinStand(j.toegang);
    if(j.steun&&S&&S.gezin&&typeof steunVanServer==='function') steunVanServer(j.steun);
    const nietBewaard=j.toegang&&j.toegang.ok===false;   // gezin zonder lopend abonnement: de server bewaarde niets
    if(j.klasinst) S.klasinst=j.klasinst;
    // na samenvoegen met de server: meteen nog één keer sturen, zodat de klassamenvatting de samengevoegde stand heeft
    if(j.staat&&S.pilot&&!syncNaSamen){ syncNaSamen=true; setTimeout(()=>planSync(1000,true),0) } else if(!j.staat) syncNaSamen=false;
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
// Oefentijd per apparaat per dag (23-12-2026). S.dag neemt bij samenvoegen het hoogste getal van twee apparaten; hier
// telt elk apparaat zijn eigen seconden, zodat school + thuis op dezelfde dag samen optellen (server en ouderportaal).
// Het apparaatnummer is willekeurig en blijft op dit apparaat; het zegt niets over wie er oefent.
// apparaatnummer per account (privacy, 26-12): op één apparaat krijgen een schoolaccount en een thuisaccount elk een eigen
// willekeurig nummer ('p' + 8 tekens), zodat de server ze niet via S.tpa aan elkaar kan koppelen. De sleutel op het apparaat
// bevat alleen een hash van het account. Het oude gedeelde nummer van vóór 26-12 schrijft de app niet meer bij; de server zet
// het per account om naar 'o' + 8 tekens (hash van nummer en account), zonder tijd weg te gooien (keuring 16 r3: oefentijd mag
// niet zakken). Na een sync met zo'n omgezet nummer haalt de app de oude nummers weg (tpaNaSync), want die staan dan op de server.
function apparaatNr(){ try{ const acc=(S&&S.id)?((S.pilot||S.school?'s':S.gezin?'g':'a')+':'+S.id):'los'; let h=2166136261; for(const c of acc){ h^=c.charCodeAt(0); h=Math.imul(h,16777619)>>>0 } const k='opn-apparaat:'+h.toString(16).padStart(8,'0'); let a=localStorage.getItem(k);
  if(!a){ a='p'+(Math.random().toString(36)+'00000000').slice(2,10); localStorage.setItem(k,a) } return a }catch(e){ return 'x' } }
const TPA_NR=/^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$/;   /* p: nummer per account, o: oud nummer door de server omgezet, x: zonder localStorage */
function tpaNaSync(st){ const t=st&&st.tpa; if(!t||typeof t!=='object') return st; const ks=Object.keys(t); if(ks.some(k=>/^o[0-9a-f]{8}$/.test(k))) ks.forEach(k=>{ if(!TPA_NR.test(k)) delete t[k] }); return st }
function tijdPerApparaat(d,sec){
  S.tpa=S.tpa||{}; const a=apparaatNr(), t=S.tpa[a]=S.tpa[a]||{}; t[d]=(t[d]||0)+sec;
  try{ localStorage.removeItem('opn-apparaat') }catch(e){}   /* oud gedeeld nummer: niet meer bijschrijven; de server zet de tijd ervan om */   /* oud gedeeld nummer omzetten (max: zo telt niets dubbel als de server het nog eens terugstuurt) */
  // niet langer bewaren dan 62 dagen (afspraak privacy 23-12-2026): oudere datums en lege apparaten gaan eruit
  const g=new Date(); g.setDate(g.getDate()-62); const grens=g.getFullYear()+'-'+String(g.getMonth()+1).padStart(2,'0')+'-'+String(g.getDate()).padStart(2,'0');
  for(const [x,m] of Object.entries(S.tpa)){ for(const k of Object.keys(m||{})) if(k<grens) delete m[k]; if(!m||!Object.keys(m).length) delete S.tpa[x] }
  if(!S.tpa[a]) S.tpa[a]=t;
  const as=Object.keys(S.tpa); if(as.length>8) as.sort((x,y)=>Math.max(0,...Object.keys(S.tpa[x]).map(Date.parse))-Math.max(0,...Object.keys(S.tpa[y]).map(Date.parse))).slice(0,as.length-8).forEach(k=>delete S.tpa[k]);
}
// Oefenseconden op één dag ('JJJJ-MM-DD'): de som over de apparaten, of S.dag als dat meer is (staat van vóór 23-12-2026).
function tijdOpDag(d){ let som=0; for(const t of Object.values((S&&S.tpa)||{})) som+=(t&&t[d])||0; return Math.max(som,((S&&S.dag)||{})[d]||0) }
// Oefenseconden van dag van t/m dag tot (beide 'JJJJ-MM-DD', tot telt mee). Voor het docentdashboard en het ouderdeel.
function secTussen(van,tot){
  const dagen=new Set(Object.keys((S&&S.dag)||{})); for(const t of Object.values((S&&S.tpa)||{})) Object.keys(t||{}).forEach(d=>dagen.add(d));
  let s=0; for(const d of dagen) if(d>=van&&d<=tot) s+=tijdOpDag(d); return s;
}
let laatsteTik=Date.now(), oefenActief=false;
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,()=>{laatsteTik=Date.now()},{passive:true}));
setInterval(()=>{
  if(!S||!S.id||!oefenActief||document.visibilityState!=='visible'||Date.now()-laatsteTik>IDLE_MS) return;
  S.tijd=(S.tijd||0)+15; const w=weekId(); S.week[w]=(S.week[w]||0)+15; const d=vandaag(); S.dag[d]=(S.dag[d]||0)+15; tijdPerApparaat(d,15);
  // groeilijn voor 'Voor ouders': eens per minuut het niveau met de beheersing erbij, per week
  if(S.niv&&S.tijd%60===0&&typeof ogGroeiNu==='function'){ S.gr=S.gr||{}; S.gr[w]={y:ogGroeiNu(),u:Date.now()} }
  if(S.tijd%120===0) bewaar(); else { try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){} }
},15000);

// ---------- Getallen in woorden (verzoek 25-12) ----------
// Bij een getalvraag telt "vijf", "de vijf" of "five" net zo goed als 5 (tot ver boven de 100), ook met dezelfde eenheid
// erachter ("vijf jaar" = "5 jaar"). Niet andersom: is het goede antwoord een woord (Engels five), dan telt 5 niet. Niet bij ld.streng en niet als de vraag om het getal in letters vraagt.
const GW_NL={nul:0,een:1,'één':1,twee:2,drie:3,vier:4,vijf:5,zes:6,zeven:7,acht:8,negen:9,tien:10,elf:11,twaalf:12,dertien:13,veertien:14,vijftien:15,zestien:16,zeventien:17,achttien:18,negentien:19};
const GW_NL10={twintig:20,dertig:30,veertig:40,vijftig:50,zestig:60,zeventig:70,tachtig:80,negentig:90};
const GW_EN={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function getalNl(s){ if(s==='') return 0;
  let m=/^(.*?)duizend(.*)$/.exec(s); if(m){ const a=m[1]===''?1:getalNl(m[1]), b=getalNl(m[2]); return a==null||b==null||a<1?null:a*1000+b }
  m=/^(.*?)honderd(.*)$/.exec(s); if(m){ const a=m[1]===''?1:getalNl(m[1]), b=getalNl(m[2]); return a==null||b==null||a<1||a>99||b>99?null:a*100+b }   /* ook twaalfhonderd */
  if(s in GW_NL) return GW_NL[s]; if(s in GW_NL10) return GW_NL10[s];
  m=/^(een|één|twee|drie|vier|vijf|zes|zeven|acht|negen)(?:en|ën)(twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)$/.exec(s);
  return m?GW_NL[m[1]]+GW_NL10[m[2]]:null }
function getalEn(w){ let tot=0, nu=0, ok=false;
  for(const x of w){ if(x==='and') continue; if(x==='a'&&!ok){ nu=1; ok=true; continue }
    if(x in GW_EN){ const v=GW_EN[x], l=nu%100; if(ok&&l!==0&&!(l>=20&&l%10===0&&v<10)) return null; nu+=v; ok=true }   /* twenty one wel, one one niet */ else if(x==='hundred'&&ok){ nu*=100 } else if(x==='thousand'&&ok){ tot+=nu*1000; nu=0 } else return null }
  return ok?tot+nu:null }
// de waarde van een getal in woorden (Nederlands of Engels), of null
function getalUitWoord(t){ const s=String(t||'').toLowerCase().normalize('NFC').replace(/[‐-]/g,'-').trim(); if(!s||/\d/.test(s)) return null;
  const nl=getalNl(s.replace(/[\s-]+/g,'')); if(nl!=null) return nl;
  return getalEn(s.split(/[\s-]+/).filter(Boolean)) }
const GETAL_IN_LETTERS=/\b(?:in letters|in woorden|in words|voluit|uitschrijven|uit in letters|spell|spelling|schrijf je het getal|hoe schrijf je|in cijfers|in digits)\b/i;
function getalGelijk(x,goed,ld,vraag){ if(ld&&ld.streng||GETAL_IN_LETTERS.test(String(vraag||'').replace(/<[^>]+>/g,' '))) return false;
  const kaal=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').toLowerCase().replace(/\s+/g,' ').trim().replace(/[.!?]+$/,'').replace(/^(?:de|het|the)\s+/,'');
  const delen=t=>{ const w=kaal(t).split(' ');   // [waarde, rest]: het langste begin dat een getal is (5, 5,5 of vijf / twenty one)
    for(let k=w.length;k>=1;k--){ const kop=w.slice(0,k).join(' '), rest=w.slice(k).join(' ');
      if(/^-?\d+(?:[.,]\d+)?$/.test(kop)) return [Number(kop.replace(',','.')),rest];
      const n=getalUitWoord(kop); if(n!=null) return [n,rest] } return null };
  const a=delen(x); if(!a) return false;
  // Kwaliteitscontrole 1-1-2027: "160 kilometer" bij "Hoeveel kilometer ...?" telt goed als het goede antwoord het kale getal is.
  // De eenheid loopt tot de spatie (niet tot een schuine streep), dus "50 km" bij km/h blijft fout; een andere eenheid ook.
  const eh=String(vraag||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').match(/\bhoeveel\s+([^\s?]+(?:\s+per\s+[^\s?]+)?)/i);
  if(eh&&a[1]===eh[1].toLowerCase()&&[].concat(goed).some(g=>{ const b=delen(g); return !!b&&b[0]===a[0]&&b[1]==='' })) return true;
  return [].concat(goed).some(g=>{ const b=delen(g); return !!b&&b[0]===a[0]&&b[1]===a[1]&&!/\d/.test(kaal(x).split(' ')[0])&&/\d/.test(kaal(g).split(' ')[0]) }) }   // alleen: goed antwoord is een getal, ingetypt in woorden
// ---------- Kringloop (verzoek 25-12) ----------
// volgorde met kring:true (waterkringloop, levenscyclus) zonder begin in de vraag: elke draaiing van de goede volgorde telt
const kringRotaties = n => Array.from({length:n},(_,k)=>Array.from({length:n},(_,i)=>(i+k)%n));
