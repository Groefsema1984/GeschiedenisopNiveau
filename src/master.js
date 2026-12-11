// ===== Master-ontwikkelaarsinlog van Op Niveau (in alle apps precies hetzelfde bestand) =====
// Eén persoonlijke code die in elke app alles opent: alle niveaus en levels, alles bekijken, het docentscherm.
// - In de app staat alleen een PBKDF2-hash van de code (SHA-256, 310.000 rondes, eigen zout). De code zelf staat nergens.
// - Intypen kan in elk docent-inlogveld. Daarna blijft dit apparaat ontgrendeld (localStorage 'gs-master').
//   Alle apps op groefsema1984.github.io delen die opslag: één keer inloggen opent ze allemaal.
// - Leerlinggegevens blijven op de server beveiligd: daar staat dezelfde code als scripteigenschap MASTER_CODE.
// - Nieuwe code? node tools/masterhash.js "nieuwe code" en vervang GS_MASTER hieronder in elke app.
const GS_MASTER = { zout:'53f9cf2edac16f4de9305d71fdc2f092', rondes:310000, hash:'41f70387e1bb11cb9e56b02b26b86c39e4dff6f9023a4f742132232142dabbea' };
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
// Makerstoegang vanaf het startscherm van de Op Niveau-app: het startscherm opent het vak met #gsm=<code>.
// De code gaat meteen uit het adres. Is hij nieuw op dit apparaat, dan stopt de app even (de rest van dit script
// draait niet, zodat het vak niet doorstuurt), wordt de code gecontroleerd tegen GS_MASTER en laadt de pagina opnieuw.
if(/^#gsm=/.test(location.hash)){
  const c=gsMasterNorm(decodeURIComponent(location.hash.slice(5)));
  history.replaceState(null,'',location.pathname+location.search);
  if(c!==gsMasterCode()){ gsMasterIn(c).then(()=>location.reload()); throw new Error('Makerscode wordt gecontroleerd'); }
}
