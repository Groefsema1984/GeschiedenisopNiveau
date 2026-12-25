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
// Getypt antwoord bij een melding "Er zijn meer goede antwoorden" (Sander 25-12-2026; keuring 16 MG-01 t/m MG-14 en
// privacy 19): een WITTE LIJST. Mee gaat alleen een antwoord van hooguit 3 woorden met alleen letters (na NFKC), waarvan
// elk woord in kleine letters in de woordenlijst staat (OpenTaal, alleen de kleine-letterwoorden; bij Engels ook de
// Engelse lijst) of in de vraag of de opties. Een woord van de blokkeerlijst (voornamen, woonplaatsen, straatnamen,
// contact, social, school, familie, 'ik', 'mijn') of een telwoord mag alleen als het in de vraag of de opties staat.
// Al het andere wordt null. De lijst: tools/meldwoorden/meldwoorden.txt (app: /meldwoorden.txt). Opgeslagen in kleine
// letters. Letterlijk dezelfde regel in de app (src/kwaliteit.js) en op de server (_shared/regels.js).
const MELD_GEGEVEN_MAX=30;
const MELD_TEL=/^(nul|één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien|twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig|zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)$|(een|twee|drie|vier|vijf|zes|zeven|acht|negen)[eë]n(twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)$|honderd|duizend|miljoen|miljard|hundred|thousand|million/;
function meldLijstUitTekst(t){
  const w={blok:new Set(),nl:new Set(),en:new Set()};let deel=null;
  for(const r of String(t).split('\n')){ if(r==='#blok'||r==='#nl'||r==='#en'){deel=w[r.slice(1)];continue} if(deel&&r&&r[0]!=='#') deel.add(r) }
  return w;
}
function meldGegeven(g,vraag,opties,w,engels){
  if(typeof g!=='string'||!w||!w.nl||!w.nl.size) return null;
  const n=g.normalize('NFKC');
  if(/[\p{C}\p{N}<>&@]/u.test(n)) return null;
  const s=n.toLowerCase().replace(/\s+/g,' ').trim();
  if(s.length<2||s.length>MELD_GEGEVEN_MAX||!/^[a-zà-öø-ÿ' -]+$/.test(s)) return null;
  const woorden=s.split(' ');
  if(woorden.length>3) return null;
  const bekend=new Set(String((vraag==null?'':vraag)+' '+(opties==null?'':opties)).normalize('NFKC').toLowerCase().split(/[^a-zà-öø-ÿ'-]+/));
  for(const x of woorden){
    const k=x.replace(/^['-]+|['-]+$/g,'');
    if(k.length<2) return null;
    if(bekend.has(k)) continue;
    if(w.blok.has(k)||MELD_TEL.test(k)) return null;
    if(!w.nl.has(k)&&!(engels&&w.en.has(k))) return null;
  }
  return s;
}
// De woordenlijst (/meldwoorden.txt, ruim 7 MB, gecomprimeerd 2 MB) laden we pas bij een melding met een getypt
// antwoord. Lukt dat niet (offline, oude browser), dan gaat het getypte antwoord niet mee.
let MELD_LIJST=null;
function meldLijst(){
  if(!MELD_LIJST) MELD_LIJST=fetch('/meldwoorden.txt').then(r=>r.ok?r.text():Promise.reject(r.status)).then(meldLijstUitTekst).catch(()=>{MELD_LIJST=null;return null});
  return MELD_LIJST;
}
const meldTekst=(s,n)=>String(s==null?'':s).replace(/<svg[\s\S]*?<\/svg>/g,'[figuur]').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
function meldStuur(){
  if(!MELD) return; const {it,res}=MELD; const r=document.querySelector('input[name="meldReden"]:checked');
  const vc=vraagCode(it), reden=r?r.value:'antwoord', vraag=meldTekst(it.vraag,400), opties=it.opties?it.opties.map(o=>meldTekst(o.t,80)).join(' | ').slice(0,400):'';
  const basis={vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,niv:it.niv,reden,vraag,opties};
  const anoniem=!S||!S.id||S.demo||demoModus||!serverModus();
  const gewoon=()=>{ if(anoniem) meldAnoniem(basis); else event({t:'melding',vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,reden,vraag,opties,
    juist:meldTekst(res&&res.juist,120),gegeven:meldTekst(gegevenVeilig(it,res),GEGEVEN_MAX),goed:!!(res&&res.goed)}) };
  // getypt antwoord alleen bij "meer goede antwoorden" en een typvraag, door de witte lijst (Sander 25-12-2026, keuring 16 + 19).
  // Gaat het mee, dan alleen in een losse melding zonder koppeling; een gekoppeld meldevent slaan we dan over (MG-07).
  const getypt=reden==='meer'&&!it.opties&&res&&!res.goed&&typeof res.gegeven==='string'&&res.gegeven.trim()?res.gegeven:null;
  if(!getypt) gewoon();
  else meldLijst().then(w=>{ const g=meldGegeven(getypt,vraag,opties,w,typeof GEZIN_APP!=='undefined'&&GEZIN_APP==='engels');
    if(g) meldAnoniem(Object.assign({},basis,{gegeven:g})); else gewoon() });
  if(!GEMELD.includes(vc)){ GEMELD.push(vc); try{ localStorage.setItem(GEMELD_KEY,JSON.stringify(GEMELD.slice(-200))) }catch(e){} }
  MELD=null; const vak=$('#meldVak'); if(vak) vak.innerHTML=`<p class="zacht klein">Dank je! We kijken deze vraag na. Jij krijgt hem niet meer.</p>`;
}
