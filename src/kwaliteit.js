// ===== Automatische kwaliteitscontrole van opgaven (itemanalyse per opgavesjabloon) =====
// Een opgavesjabloon = leerdoel + vraagvorm (bv. "V4.terugrekenen|mc"). Na elke opgave stuurt de app
// een klein event naar de Sheet: goed/fout, Zeker/Gok, tijd, overgeslagen, en of de leerling sterk is.
// Code.gs telt alles op en zet sjablonen die slecht werken op "Geblokkeerd" (bv. bijna iedereen fout,
// vaak overgeslagen, of sterke leerlingen maken hem vaker fout dan zwakke). De app haalt die lijst op
// en biedt geblokkeerde sjablonen niet meer aan; sjablonen die goed werken krijgen vaker een beurt.
const SJ_KEY='gesniveau-sjablonen';
let SJ=(()=>{ try{ const x=JSON.parse(localStorage.getItem(SJ_KEY)||'null'); if(x&&x.blok) return x }catch(e){} return {blok:[],sterk:[],kans:{},t:0} })();
const sjKey = (ld,vorm) => ld+'|'+vorm;
const sjGeblokkeerd = k => (SJ.blok.includes(k)&&!VRIJGEGEVEN.includes(k))||UITGEZET.includes(k);
// welke vormen mag maakItem kiezen? geblokkeerde eruit (behalve als er dan niets overblijft), sterke dubbel
function sjabloonFilter(ld,vs){
  const ok=vs.filter(v=>!sjGeblokkeerd(sjKey(ld.id,v))); const l=ok.length?ok:vs;
  return l.concat(l.filter(v=>SJ.sterk.includes(sjKey(ld.id,v)))).concat(l.filter(v=>kansGoed(ld,v)));
}
// Vuistregel (rapport 22-12 punt 4.1): oefenen werkt goed bij ongeveer 80% kans goed (richtwaarde, heuristiek; band 75-85%). De server geeft per sjabloon
// de p-waarde voor sterke en voor zwakke leerlingen (alleen groepsgetallen). Ligt de verwachte kans voor dit kind in die band,
// dan krijgt die vorm een extra beurt. Geen gegevens: alles blijft zoals het was.
const KANS_BAND = [75,85];
function kansGoed(ld,v){ const k=SJ.kans&&SJ.kans[sjKey(ld.id,v)]; if(!k) return false;
  const p=leerlingSterk({niv:ld.niv,dom:ld.dom})?k.s:k.z; return typeof p==='number'&&p>=KANS_BAND[0]&&p<=KANS_BAND[1] }
async function haalSjablonen(){
  if(!serverModus()||demoModus) return;
  if(Date.now()-(SJ.t||0)<6*36e5) return;          // hooguit eens per 6 uur
  try{ const j=await api('sjablonen',S&&S.gezin?{id:S.id,code:S.code}:{}); SJ={blok:j.blok||[],sterk:j.sterk||[],kans:j.kans&&typeof j.kans==='object'?j.kans:{},t:Date.now()}; localStorage.setItem(SJ_KEY,JSON.stringify(SJ)) }catch(e){ /* offline: laatste lijst blijft gelden */ }
}
// is de leerling sterk op dit onderdeel? (voor de discriminatie: maken sterke leerlingen hem vaker goed?)
const leerlingSterk = it => !!S&&(it.niv<(S.niv||1)||domB(it.niv,it.dom)>=DREMPEL);
function itemEvent(it,res,skip=false){
  if(!it||!S) return;
  const sec=Math.round((Date.now()-(Q&&Q.t0||Date.now()))/1000);
  if(['spiegel','herhaal','succes'].includes(it.bron)){ if(!skip) oefenTel(res); return }   // gekozen op zwakte of sterkte: geen eerlijke meting, wel meetellen voor de ouder
  event({t:'item',sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,soort:SES?SES.soort:'',goed:skip?null:!!res.goed,zeker:skip?null:res.zeker,skip:!!skip,sec:Math.min(sec,1800),sterk:leerlingSterk(it),bron:it.bron||'',...herhaalVelden(it),...itemExtra(it,res,skip)});
}
// Onthouden meten (rapport 22-12 §5.1): bij een herhalingsmoment ook de stap in het schema (h, 0-4) en het aantal dagen
// sinds de vorige keer (dg). Herhalingsmomenten komen omdat ze aan de beurt zijn, dus ze meten eerlijk hoeveel een kind onthoudt
// na 2, 7, 14, 30 en 60 dagen. Alleen getallen; opgeslagen bij het kind (gepseudonimiseerd), alleen als groepsgetal gerapporteerd.
function herhaalVelden(it){
  const x=it.bron==='onderhoud'&&S.ld&&S.ld[it.ld]; if(!x||!x.hd) return {};
  const h=x.h||0, vorige=x.hd-HERHAAL_DAGEN[h]*DAG; return {h,dg:Math.max(0,Math.round((Date.now()-vorige)/DAG))};
}
// Telsignaal voor het weekoverzicht van de ouder (23-12-2026): een beantwoorde vraag die NIET als t:'item' meegaat
// (herhaling, spiegel, succes) telt zo toch mee. Een tweede poging na een hint stuurt niets: de eerste ging al als item. Precies één van de twee per vraag, dus nooit dubbel.
// Los van de kwaliteitsmeting: zonder leerdoel, sjabloon of vraagcode.
function oefenTel(res){
  if(!S||!res) return;
  const sec=Math.round((Date.now()-(Q&&Q.t0||Date.now()))/1000);
  event({t:'oefen',goed:!!res.goed,sec:Math.max(0,Math.min(sec,1800))});
}
// Per losse vraag (sinds 11-12-2026): vraagcode, korte vraagtekst en bij een fout meerkeuze-antwoord de gekozen keuze.
// Zo ziet de maandcontrole welke losse vraag of afleider niet werkt. Alleen tekst uit de app zelf: wat een kind intypt gaat nooit mee.
function itemExtra(it,res,skip){
  const kaal=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const x={vc:vraagCode(it)}, vt=kaal(it.vraag); if(vt) x.vt=vt.slice(0,120);
  if(!skip&&res&&!res.goed&&Array.isArray(it.opties)&&it.opties.some(o=>kaal(o.t)===kaal(res.gegeven))) x.kz=kaal(res.gegeven).slice(0,80);
  return x;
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
// Meldknop zonder koppeling (Sander 14-12-2026): voor elk kind en elke ouder, ook in de demo. Anoniem: geen account,
// geen tekstveld, niets wat het kind intypt. Alleen de vraag zoals de app hem toonde en de gekozen reden.
function meldAnoniem(m){
  const basis=(typeof GEZIN!=='undefined'&&GEZIN.url)?GEZIN.url.replace(/\/$/,''):'https://pgdnappzbdlukhtjpkhk.supabase.co';
  const app=typeof GEZIN_APP!=='undefined'?GEZIN_APP:'onbekend';
  try{ fetch(basis+'/functions/v1/teller',{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({actie:'melding',app},m)),keepalive:true}).catch(()=>{}) }catch(e){}
}
const MELD_REDENEN=[['antwoord','Het goede antwoord klopt niet'],['meer','Er zijn meer goede antwoorden'],['onduidelijk','De vraag is onduidelijk'],['taal','Er staat een taalfout in']];
function meldKnop(it,res){
  MELD=null; const fb=$('#qfb');
  if(!fb||!it) return;   // sinds 14-12 voor iedereen: zonder koppeling gaat de melding anoniem naar de server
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
// Getypt antwoord bij een melding: letterlijk dezelfde regel als meldGegeven op de server (_shared/regels.js).
// Weg bij meer dan 30 tekens, een cijfer, @, url of schuine streep, woorden als heet/naam/woon/adres/mail/telefoon,
// of een woord met een hoofdletter dat niet in de vraag of de opties staat (waarschijnlijk een naam).
const MELD_GEGEVEN_MAX=30;
function meldGegeven(g,vraag,opties){
  const s=String(g==null?'':g).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  if(!s||s.length>MELD_GEGEVEN_MAX) return null;
  if(/[0-9@\/\\]/.test(s)||/https?:|www\.|\.(nl|com|be|org|net|eu|io)\b/i.test(s)) return null;
  if(/(^|[^\p{L}])(heet|heten|naam|woon|woont|adres|mail|email|telefoon|mobiel)([^\p{L}]|$)/iu.test(s)) return null;
  const bekend=new Set(String((vraag==null?'':vraag)+' '+(opties==null?'':opties)).replace(/<[^>]+>/g,' ').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean));
  for(const w of s.split(/[^\p{L}]+/u).filter(Boolean)) if(/\p{Lu}/u.test(w)&&!bekend.has(w.toLowerCase())) return null;
  return s;
}
const meldTekst=(s,n)=>String(s==null?'':s).replace(/<svg[\s\S]*?<\/svg>/g,'[figuur]').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
function meldStuur(){
  if(!MELD) return; const {it,res}=MELD; const r=document.querySelector('input[name="meldReden"]:checked');
  const vc=vraagCode(it), reden=r?r.value:'antwoord', vraag=meldTekst(it.vraag,400), opties=it.opties?it.opties.map(o=>meldTekst(o.t,80)).join(' | ').slice(0,400):'';
  // getypt antwoord alleen bij "meer goede antwoorden" en een typvraag, kort en gefilterd (Sander 25-12-2026)
  const getypt=reden==='meer'&&!it.opties&&res&&!res.goed?meldGegeven(res.gegeven,vraag,opties):null;
  if(!S||!S.id||S.demo||demoModus||!serverModus()) meldAnoniem(Object.assign({vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,niv:it.niv,reden,vraag,opties},getypt?{gegeven:getypt}:{}));
  else { event({t:'melding',vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,reden,vraag,opties,
    juist:meldTekst(res&&res.juist,120),gegeven:meldTekst(gegevenVeilig(it,res),GEGEVEN_MAX),goed:!!(res&&res.goed)});
    // het getypte antwoord gaat NIET mee in het event (dat is aan het account gekoppeld), maar los en zonder koppeling
    if(getypt) meldAnoniem({vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,niv:it.niv,reden,vraag,opties,gegeven:getypt,bij:1}); }
  if(!GEMELD.includes(vc)){ GEMELD.push(vc); try{ localStorage.setItem(GEMELD_KEY,JSON.stringify(GEMELD.slice(-200))) }catch(e){} }
  MELD=null; const vak=$('#meldVak'); if(vak) vak.innerHTML=`<p class="zacht klein">Dank je! We kijken deze vraag na. Jij krijgt hem niet meer.</p>`;
}
