// ===== Master-ontwikkelaarsinlog van Op Niveau (in alle apps precies hetzelfde bestand; de code zelf wordt niet bewaard) =====
// Eén persoonlijke code die in elke app alles opent: alle niveaus en levels, alles bekijken, het docentscherm.
// - In de app staat alleen een PBKDF2-hash van de code (SHA-256, 310.000 rondes, eigen zout). De code zelf staat nergens.
// - Intypen kan in elk docent-inlogveld. Daarna blijft dit apparaat ontgrendeld.
// - De code staat NIET leesbaar in localStorage (keuring 16 P09, 24-12-2026; eerst gebouwd in Digitaal, 64eb26d).
//   Bewaard wordt een sleutel (CryptoKey, extractable:false) in IndexedDB: de browser kan ermee rekenen, maar niemand kan hem uitlezen.
//   In localStorage 'opn-master-sleutel' staat alleen 'aan'. Bij ELKE keer laden rekent de app de sleutel na. Klopt hij niet of is hij er niet,
//   dan gaat alles meteen weer op slot. De vlag in sessionStorage voorkomt alleen dat een goed apparaat steeds twee keer laadt.
// - Nieuwe code? node tools/masterhash.js "nieuwe code" en vervang GS_MASTER hieronder in elke app (ook Digitaal): apps op hetzelfde adres
//   met dezelfde opslagnaam moeten dezelfde GS_MASTER hebben, anders vergrendelt de ene app de andere.
const GS_MASTER = { zout:'53f9cf2edac16f4de9305d71fdc2f092', rondes:310000, hash:'41f70387e1bb11cb9e56b02b26b86c39e4dff6f9023a4f742132232142dabbea' };
const GS_MASTER_KEY = 'opn-master-sleutel', GS_MASTER_OUD = 'gs-master';   // gedeelde naam in alle vakken (en Digitaal); 'gs-master' was de oude, leesbare code
const gsMasterNorm = c => String(c||'').trim().toLowerCase();
const gsMasterSleutel = code => crypto.subtle.importKey('raw',new TextEncoder().encode(gsMasterNorm(code)),'PBKDF2',false,['deriveBits']);
async function gsMasterCheck(code){ try{ return !!gsMasterNorm(code)&&!!(window.crypto&&crypto.subtle)&&await gsSleutelKlopt(await gsMasterSleutel(code)) }catch(e){ return false } }
async function gsSleutelKlopt(sleutel){
  try{
    const zout=new Uint8Array(GS_MASTER.zout.match(/../g).map(h=>parseInt(h,16)));
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:zout,iterations:GS_MASTER.rondes},sleutel,256);
    return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('')===GS_MASTER.hash;
  }catch(e){ return false }
}
// de sleutel in IndexedDB; lukt dat niet (bijvoorbeeld in een privévenster), dan geldt de inlog alleen voor dit tabblad
function gsOpslag(doe){ return new Promise((ok,mis)=>{ const r=indexedDB.open('opn-master',1); r.onupgradeneeded=()=>r.result.createObjectStore('s'); r.onerror=()=>mis(r.error);
  r.onblocked=()=>mis(new Error('bezet')); r.onsuccess=()=>{ const db=r.result; try{ const t=db.transaction('s','readwrite'), q=doe(t.objectStore('s')); t.oncomplete=()=>{ db.close(); ok(q&&q.result) }; t.onerror=()=>{ db.close(); mis(t.error) } }catch(e){ db.close(); mis(e) } } }) }
const GS_MASTER_OK = 'opn-master-ok';
const gsLees = (o,k) => { try{ return o().getItem(k)||'' }catch(e){ return '' } };
const gsMaster = () => gsLees(()=>localStorage,GS_MASTER_KEY)==='aan'&&gsLees(()=>sessionStorage,GS_MASTER_OK)==='1';
// controleert de code; klopt hij, dan wordt dit apparaat ontgrendeld en geeft hij true. De code staat daarna alleen nog in het geheugen van deze pagina.
let _gsCode='';
const gsMasterCode = () => _gsCode;
async function gsMasterIn(code){
  if(!await gsMasterCheck(code)) return false;
  _gsCode=gsMasterNorm(code);
  try{ const s=await gsMasterSleutel(code); await gsOpslag(o=>o.put(s,'m')) }catch(e){}
  try{ localStorage.setItem(GS_MASTER_KEY,'aan'); sessionStorage.setItem(GS_MASTER_OK,'1') }catch(e){}
  return true;
}
// vergrendelt dit apparaat weer
function gsMasterUit(){ _gsCode=''; try{ localStorage.removeItem(GS_MASTER_KEY); sessionStorage.removeItem(GS_MASTER_OK) }catch(e){} try{ gsOpslag(o=>o.delete('m')).catch(()=>{}) }catch(e){} }
// Elke keer laden: de sleutel narekenen. Zelf een vlag in de opslag zetten helpt dus niet: zonder geldige sleutel gaat het apparaat op slot.
// Geen antwoord binnen 5 seconden telt als fout: dan ook op slot.
const gsNarekenen = () => Promise.race([gsOpslag(o=>o.get('m')).then(s=>!!s&&gsSleutelKlopt(s)).catch(()=>false),new Promise(ok=>setTimeout(()=>ok(false),5000))]);
{ const oud=gsLees(()=>localStorage,GS_MASTER_OUD);   // een eerdere versie bewaarde de code leesbaar: die verdwijnt
  if(oud){ try{ localStorage.removeItem(GS_MASTER_OUD) }catch(e){} } }
if(gsMaster()) gsNarekenen().then(goed=>{ if(!goed){ gsMasterUit(); location.reload() } });
else if(gsLees(()=>localStorage,GS_MASTER_KEY)){   // nieuw tabblad op een ontgrendeld apparaat: eerst narekenen, dan pas de app starten
  gsNarekenen().then(goed=>{ if(goed){ try{ sessionStorage.setItem(GS_MASTER_OK,'1') }catch(e){} } else gsMasterUit(); location.reload() });
  throw new Error('De inlog wordt gecontroleerd');
}
// Makerstoegang vanaf het startscherm van de Op Niveau-app: het startscherm opent het vak met #gsm=<code>.
// De code gaat meteen uit het adres. Is dit tabblad nog niet ontgrendeld, dan stopt de app even (de rest van dit script
// draait niet, zodat het vak niet doorstuurt), wordt de code gecontroleerd tegen GS_MASTER en laadt de pagina opnieuw.
if(/^#gsm=/.test(location.hash)){
  const c=gsMasterNorm(decodeURIComponent(location.hash.slice(5)));
  history.replaceState(null,'',location.pathname+location.search);
  if(!gsMaster()){ gsMasterIn(c).then(()=>location.reload()); throw new Error('De code wordt gecontroleerd'); }
}
