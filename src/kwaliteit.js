// ===== Automatische kwaliteitscontrole van opgaven (itemanalyse per opgavesjabloon) =====
// Een opgavesjabloon = leerdoel + vraagvorm (bv. "V4.terugrekenen|mc"). Na elke opgave stuurt de app
// een klein event naar de Sheet: goed/fout, Zeker/Twijfel, tijd, overgeslagen, en of de leerling sterk is.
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
  if(it.proef&&typeof it.proef==='object'){ x.proef=it.proef; x.pi=it.pi?1:0 }   /* werkvormen meten: {vorm:'n'|'o'} en of dit de proefvorm was */
  return x;
}
// Werkvormen meten (besluit 25-12, keuring 16 en 19; r2 26-12): bij een leerdoel met een proef (ld.proef = vorm) komt een
// thuiskind in groep n (met de nieuwe vorm) of o (zonder). De groep komt uit de pseudoniem-id van het kind (S.id), dus op elk
// apparaat dezelfde en niets nieuws op het apparaat of de server. Per leerdoel en vorm onafhankelijk (murmur3-menging).
// School, pilot en demo doen niet mee: die krijgen altijd de gewone stof. Beide groepen krijgen volwaardige lesstof.
function proefGroep(ldId,vorm){
  if(!S||!S.id||!S.gezin||S.pilot||S.school||S.demo||S.demoAcc||(typeof demoModus!=='undefined'&&demoModus)) return '';
  let h=2166136261; for(const c of String(S.id)+'|'+vorm+'|'+ldId){ h^=c.charCodeAt(0); h=Math.imul(h,16777619)>>>0 }
  h^=h>>>16; h=Math.imul(h,0x85ebca6b)>>>0; h^=h>>>13; h=Math.imul(h,0xc2b2ae35)>>>0; h^=h>>>16;
  return (h>>>31)?'o':'n';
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
  const schoon=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  let t;
  // tik, koppel en volgorde hebben geen opties of antw: zonder hun inhoud kregen alle varianten van een leerdoel dezelfde code
  // (melding 30-12, Engels K3.woorden: 399 varianten onder één code). Nu: opdracht + wat het kind ziet of hoort + wat goed is,
  // los van de geschudde volgorde op het scherm. Meerkeuze en open houden hun oude code.
  if(it&&it.vorm==='tik'&&it.tik){ const w=(it.tik.woorden||[]).map(x=>schoon(x)), g=[].concat(it.tik.goed==null?[]:it.tik.goed);
    t='tik|'+schoon(it.tik.vraag)+'|'+schoon(it.tik.audio)+'|'+w.slice().sort().join(' ')+'|'+g.map(i=>w[i]==null?String(i):w[i]).sort().join(' ') }
  else if(it&&it.vorm==='koppel'&&Array.isArray(it.paren)) t='koppel|'+schoon(it.kvraag)+'|'+it.paren.map(x=>schoon(Array.isArray(x)?x.join(' = '):JSON.stringify(x))).sort().join('|');
  else if(it&&it.vorm==='volgorde'&&Array.isArray(it.stappen)) t='volg|'+schoon(it.vvraag)+'|'+it.stappen.map(x=>schoon(Array.isArray(x)?x[0]:x)).join('|');
  else { const goed=it&&it.opties?((it.opties.find(o=>o.goed)||{}).t||''):(it&&it.antw!=null?it.antw:'');
    t=String((it&&it.vraag||'')+'|'+goed).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase() }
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
// Getypt antwoord bij een melding "Er zijn meer goede antwoorden" (Sander 25-12-2026; keuring 16 en privacy 19, ronde 3):
// een WITTE LIJST met alleen de woordenschat van DIT vak. Mee gaat alleen een antwoord van hooguit 2 woorden met alleen
// letters (na NFKC), waarvan elk woord in de lesstof van het vak staat, of een gewone vorm daarvan is (lampjes, katten,
// bomen, verdampt), of uit twee woorden van de lesstof bestaat (fietslampje). Woorden uit de vraag of de opties mogen
// ook. Een woord van de stoplijst (contact, social, school, familie, 'ik', 'mijn') of een telwoord mag alleen als het in
// de vraag of de opties staat. Een voornaam alleen als hij zelf in de lesstof staat (roos, merel), nooit via een
// vorm of samenstelling. Al het andere wordt null. De lijst per vak: meldwoorden.txt (gemaakt door
// tools/meldwoorden/maak.py in Rekenen). Opgeslagen in kleine letters. Letterlijk dezelfde regel in de app
// (src/kwaliteit.js) en op de server (_shared/regels.js). In beheer is een getypt antwoord pas te zien als het minstens
// 3 keer los gemeld is.
const MELD_GEGEVEN_MAX=30;
const MELD_TEL=/^(nul|één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien|twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig|honderd|duizend|miljoen|zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)(de|ste|e|en|s)?$/;
function meldLijstUitTekst(t){
  const w={blok:new Set(),naam:new Set(),nl:new Set(),en:new Set(),groep:new Set()};let deel=null;
  for(const r of String(t).split('\n')){ if(r==='#blok'||r==='#naam'||r==='#nl'||r==='#en'||r==='#groep'){deel=w[r.slice(1)];continue} if(deel&&r&&r[0]!=='#') deel.add(r) }
  return w;
}
// de vormen van een getypt woord terug naar het woord uit de lesstof: lampjes -> lamp, katten -> kat, bomen -> boom,
// verdampt -> verdampen. Alleen gewone uitgangen; een meervoud op -s alleen na -el, -er, -en, -em of -je (tafels).
const MELD_AF=['etjes','etje','tjes','pjes','jes','tje','pje','je','en','e'], MELD_WW=['ten','den','te','de','t','d'], MELD_EN=['ies','es','ed','ing','s'];
function meldStammen(k,engels){
  const uit=new Set([k]);
  const stam=b=>{ uit.add(b);
    if(b.length>=4&&b[b.length-1]===b[b.length-2]) uit.add(b.slice(0,-1));
    const l=/[^aeiou][aeiou][^aeiou]$/.test(b)?b.slice(0,-2)+b[b.length-2]+b.slice(-2):null;
    for(const x of l?[b,l]:[b]){ uit.add(x); if(x.endsWith('v')) uit.add(x.slice(0,-1)+'f'); if(x.endsWith('z')) uit.add(x.slice(0,-1)+'s') } };
  for(const s of MELD_AF) if(k.endsWith(s)&&k.length-s.length>=3) stam(k.slice(0,-s.length));
  if(/(el|er|en|em|je)s$/.test(k)) uit.add(k.slice(0,-1));
  for(const s of MELD_WW) if(k.endsWith(s)&&k.length-s.length>=3){ const b=k.slice(0,-s.length); uit.add(b+'en'); if(b.endsWith('v')) uit.add(b.slice(0,-1)+'ven'); if(b.endsWith('z')) uit.add(b.slice(0,-1)+'zen') }
  if(k.length>=6&&k.startsWith('ge')) for(const s of ['t','d']) if(k.endsWith(s)) uit.add(k.slice(2,-1)+'en');
  if(engels) for(const s of MELD_EN) if(k.endsWith(s)&&k.length-s.length>=3){ const b=k.slice(0,-s.length); uit.add(b); if(s==='ies'||s==='ied') uit.add(b+'y'); if(s==='ed'||s==='ing') uit.add(b+'e') }
  return uit;
}
function meldGegeven(g,vraag,opties,w,engels){
  if(typeof g!=='string'||!w||!w.nl||!w.nl.size) return null;
  const n=g.normalize('NFKC');
  if(/[\p{C}\p{N}<>&@:\/]/u.test(n)) return null;
  const s=n.toLowerCase().replace(/\s+/g,' ').trim();
  if(s.length<2||s.length>MELD_GEGEVEN_MAX||!/^[a-zà-öø-ÿ' -]+$/.test(s)) return null;
  // ronde 5 (keuring 16, 25-12): één woord, eventueel met een lidwoord ervoor. Meer woorden alleen als die hele woordgroep
  // letterlijk zo een antwoord van dit vak is (tweede kamer, rode loper): een lijst van woordgroepen, niet per woord.
  // Zo kan een voornaam + achternaam of een naam + woonplaats er nooit door. Geen samenstellingen buiten de lijst.
  const kern=s.replace(/^(?:de|het|een|'t|the|an|a) /,'');
  if(kern.indexOf(' ')>-1||kern.indexOf('-')>-1) return w.groep&&w.groep.has(kern)?s:null;
  const k=kern.replace(/^'+|'+$/g,'');
  if(k.length<2) return null;
  for(const y of meldStammen(k,engels)) if(w.blok.has(y)) return null;   // ook mailtje, appjes: de stoplijst geldt voor elke vorm
  const bekend=new Set(String((vraag==null?'':vraag)+' '+(opties==null?'':opties)).normalize('NFKC').toLowerCase().split(/[^a-zà-öø-ÿ'-]+/));
  if(k.length>2&&bekend.has(k)) return s;   // staat in de vraag of de opties van deze melding
  if(MELD_TEL.test(k)||/^(een|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf)(jarig|jarige|jaar)/.test(k)) return null;
  if(w.nl.has(k)) return s;   // precies een antwoordwoord van dit vak (ook roos de bloem)
  if(w.naam&&w.naam.has(k)) return null;
  // een gewone vorm van een antwoordwoord (lampjes -> lamp), maar nooit van een voornaam of plaats (roosje, merels: keuring R4-09)
  const st=[...meldStammen(k,engels)];
  if(w.naam&&st.some(y=>w.naam.has(y))) return null;
  for(const y of st) if(y.length>=2&&w.nl.has(y)) return s;
  return null;
}
// De woordenlijst van dit vak (meldwoorden.txt, rond 100 kB) laden we pas bij een melding met een getypt antwoord.
// Lukt dat niet (offline, oude browser), dan gaat het getypte antwoord niet mee. Relatief pad: werkt ook als het vak
// later onder op-niveau.nl/<vak>/ staat (privacy 19, R2-11).
let MELD_LIJST=null;
function meldLijst(){
  if(!MELD_LIJST) MELD_LIJST=fetch('meldwoorden.txt').then(r=>r.ok?r.text():Promise.reject(r.status)).then(meldLijstUitTekst).catch(()=>{MELD_LIJST=null;return null});
  return MELD_LIJST;
}
const meldTekst=(s,n)=>String(s==null?'':s).replace(/<svg[\s\S]*?<\/svg>/g,'[figuur]').replace(/(<\/(?:b|i|em|strong|u|span|mark|small)>)(?=<(?:b|i|em|strong|u|span|mark|small)[\s>])/gi,'$1 ').replace(/<\/?(?:b|i|em|strong|u|span|sub|sup|mark|small)(?:\s[^>]*)?>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
// Kwaliteitsronde 27-12 (16): de melding bewaart de vraag zoals het kind hem zag. Bij een koppel-, volgorde-, tik-,
// verbeter- of stappenvraag staat die niet in it.vraag maar in een eigen veld.
function meldVraagTekst(it){ if(!it) return '';
  /* de vraag zoals het kind hem op het scherm zag (keuring 16 punt 7): bij een tikvraag met het aantal (tikVraagMetAantal) en de
     woorden om aan te tikken, bij 'twee' de inleiding met beide deelvragen, bij een schrijfopdracht de taak */
  if(it.vorm==='tik'&&it.tik){ const t=it.tik, q=typeof tikVraagMetAantal==='function'&&Array.isArray(t.goed)?tikVraagMetAantal(t):t.vraag;
    const w=(t.woorden||[]).map(String), g=Array.isArray(t.goed)?t.goed:[];
    /* hele zinnen om aan te tikken (bewijszinnen): eerst de goede, anders valt die bij 400 tekens weg (keuring 16 punt 7 r2) */
    if(!t.zin&&w.join(' | ').length+String(q||'').length>300&&g.length) return [q,'Goed: '+g.map(i=>w[i]).filter(Boolean).join(' | '),'Andere: '+w.filter((x,i)=>!g.includes(i)).join(' | ')].filter(x=>typeof x==='string'&&x.trim()).join(' ');
    return [q,w.join(t.zin?' ':' | ')].filter(x=>typeof x==='string'&&x.trim()).join(' ') }
  if(it.vorm==='twee'&&it.twee) return [it.twee.intro].concat((it.twee.delen||[]).map((d,k)=>(k+1)+'. '+d.vraag)).filter(x=>typeof x==='string'&&x.trim()).join(' ');
  if(it.vorm==='opdracht'&&it.opdr&&typeof it.opdr.taak==='string') return it.opdr.taak;
  const v=[it.sab&&it.sab.intro, it.vorm==='volgorde'&&it.vvraag, it.vorm==='koppel'&&it.kvraag,
  it.v3&&it.v3.vraag, it.vraag].find(x=>typeof x==='string'&&x.trim()); return meldVraagVoor(v||'') }
/* een lange vraag met eerst een tekst (Taal schrijfopdracht, Engels L11): de vraagzin zelf vooraan, anders valt hij bij 400 tekens weg */
function meldVraagVoor(t){ const plat=String(t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); if(plat.length<=400) return t;
  const m=/([^.!?:]{3,}\?)[^?]*$/.exec(plat); return m?m[1].trim()+' · '+plat:t }
function meldStuur(){
  if(!MELD) return; const {it,res}=MELD; const r=document.querySelector('input[name="meldReden"]:checked');
  const vc=vraagCode(it), reden=r?r.value:'antwoord', vraag=meldTekst(meldVraagTekst(it),400), opties=it.opties?it.opties.map(o=>meldTekst(o.t,80)).join(' | ').slice(0,400):'';
  const basis={vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,niv:it.niv,reden,vraag,opties};
  const anoniem=!S||!S.id||S.demo||demoModus||!serverModus();
  const gewoon=()=>{ if(anoniem) meldAnoniem(basis); else event({t:'melding',vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,reden,vraag,opties,
    juist:meldTekst(res&&res.juist,120),gegeven:meldTekst(gegevenVeilig(it,res),GEGEVEN_MAX),goed:!!(res&&res.goed)}) };
  // getypt antwoord alleen bij "meer goede antwoorden" en een typvraag, door de witte lijst (Sander 25-12-2026, keuring 16 + 19).
  // Rekenen stuurt nooit een getypt antwoord mee: daar zijn het bijna altijd getallen (keuring R4-11).
  // Gaat het mee, dan alleen in een losse melding zonder koppeling; een gekoppeld meldevent slaan we dan over (MG-07).
  const getypt=reden==='meer'&&!it.opties&&!(typeof GEZIN_APP!=='undefined'&&GEZIN_APP==='rekenen')&&res&&!res.goed&&typeof res.gegeven==='string'&&res.gegeven.trim()?res.gegeven:null;
  if(!getypt) gewoon();
  else meldLijst().then(w=>{ const g=meldGegeven(getypt,vraag,opties,w,typeof GEZIN_APP!=='undefined'&&GEZIN_APP==='engels');
    if(g) meldAnoniem(Object.assign({},basis,{gegeven:g})); else gewoon() });   /* geen vlag kg: die koppelde meldingen aan elkaar (R5-01) */
  if(!GEMELD.includes(vc)){ GEMELD.push(vc); try{ localStorage.setItem(GEMELD_KEY,JSON.stringify(GEMELD.slice(-200))) }catch(e){} }
  MELD=null; const vak=$('#meldVak'); if(vak) vak.innerHTML=`<p class="zacht klein">Dank je! We kijken deze vraag na. Jij krijgt hem niet meer.</p>`;
}
