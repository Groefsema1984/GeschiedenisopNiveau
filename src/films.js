// ===== Uitlegfilmpjes =====
// De filmpjes staan op op-niveau.nl/uitleg/films (één plek voor alle vakken). films.json geeft {id,vak,groep,titel},
// koppeling.json per vak: film-id -> lijst leerdoel-id's. Lukt het laden niet (offline, nog niet live), dan is er
// gewoon geen filmknop. Wat het kind bekeken heeft, blijft alleen op dit apparaat (localStorage, nooit naar de server).
// Adaptief: na 2 fouten op hetzelfde leerdoel in één sessie een kaartje met één zin uitleg en "Bekijk de uitleg"
// (nooit verplicht, hoogstens 1x per dag per leerdoel). Na het filmpje: een makkelijkere vraag van hetzelfde leerdoel.
// testlink (raw.githack.com): films van een testtak van doorsturen-op-niveau, kies met ?filmref=<tak of commit>
const FILM_TEST=location.hostname==='raw.githack.com'?(new URLSearchParams(location.search).get('filmref')||'claude/project-thread-n6mjf8').replace(/[^\w./-]/g,''):'';
const FILM_BASIS=FILM_TEST?'https://raw.githack.com/Groefsema1984/doorsturen-op-niveau/'+FILM_TEST+'/uitleg/films/':'https://op-niveau.nl/uitleg/films/', FILM_VAK='geschiedenis', FILM_SLEUTEL='opn-films-'+FILM_VAK, FILM_FOUTEN=2;
let UFILMS=null;   // (FILMS is in dit vak al de lijst eigen kijkfilms met kijkvragen, g4-beeld-film.js)   // null = nog niet geladen, false = niet beschikbaar, anders {lijst,perLd,perId}
function filmsLaden(){
  if(UFILMS!==null||filmsLaden.bezig||typeof fetch!=='function') return; filmsLaden.bezig=true;
  const haal=f=>fetch(FILM_BASIS+f,{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status));
  Promise.all([haal('films.json'),haal('koppeling.json')]).then(([lijst,kop])=>{
    const k=(kop&&kop[FILM_VAK])||{}, perLd={}, perId={};
    const eigen=(Array.isArray(lijst)?lijst:[]).filter(f=>f&&f.vak===FILM_VAK&&/^[a-z0-9-]+$/.test(f.id||'')&&f.titel);
    eigen.forEach(f=>{ perId[f.id]=f; (Array.isArray(k[f.id])?k[f.id]:[]).forEach(ld=>{ if(LD[ld]) (perLd[ld]=perLd[ld]||[]).push(f) }) });
    UFILMS=eigen.length?{lijst:eigen,perLd,perId}:false;
  }).catch(()=>{ UFILMS=false }).finally(()=>{ filmsLaden.bezig=false; filmKaartVullen(); if(scherm==='films') go('films') });
}
const filmLocal=()=>{ try{ return JSON.parse(localStorage.getItem(FILM_SLEUTEL))||{} }catch(e){ return {} } };
function filmLocalZet(f){ const d=filmLocal(); f(d); try{ localStorage.setItem(FILM_SLEUTEL,JSON.stringify(d)) }catch(e){} }
const filmDag=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const filmUrl=(f,ext)=>FILM_BASIS+FILM_VAK+'/'+f.id+ext;
const filmGroep=niv=>{ niv=niv||1; return niv<=8?5+Math.floor((niv-1)/2):niv };   // niveau 1-2 = groep 5, 3-4 = groep 6 … 9 = klas 1
// bij meer films voor één leerdoel: de film waarvan de groep het dichtst bij het niveau van het leerdoel ligt
function filmVoorLd(ld){
  const l=UFILMS&&UFILMS.perLd[ld]; if(!l||!l.length||!LD[ld]) return null; const g=filmGroep(LD[ld].niv);
  return l.slice().sort((a,b)=>Math.abs(a.groep-g)-Math.abs(b.groep-g)||a.groep-b.groep)[0];
}
// één zin uitleg: de eerste zin van de uitleg van het leerdoel, zonder opmaak
function filmZin(ld){
  const t=String((LD[ld]&&LD[ld].uitleg)||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const m=t.match(/^.{10,160}?[.!?](\s|$)/); return m?m[0].trim():t.length<=160?t:'';
}
// kaartje in de feedback bij een fout antwoord (ui.js toonFeedback)
function filmNaFout(it){
  if(!it||!UFILMS||typeof SES==='undefined'||!SES||it.bron==='voorbeeld') return '';
  SES.ldFout=SES.ldFout||{}; const n=SES.ldFout[it.ld]=(SES.ldFout[it.ld]||0)+1;
  if(n<FILM_FOUTEN) return ''; const f=filmVoorLd(it.ld); if(!f) return '';
  const d=filmLocal(); if(d.a&&d.a[it.ld]===filmDag()) return '';
  filmLocalZet(x=>{ x.a=Object.assign({},x.a,{[it.ld]:filmDag()}) });
  const zin=filmZin(it.ld);
  return `<div class="filmkaart"><span class="eyebrow">Uitlegfilmpje</span>${zin?`<p>${zin}</p>`:''}<p class="klein zacht">In het filmpje "${esc(f.titel)}" zie je hoe het werkt.</p>${filmBeeld(f,it.ld)}</div>`;
}
// knop bij de leeropdracht van een nieuw leerdoel (vraag.js leeropdrachtHtml)
function filmBijNieuw(ld){
  const f=filmVoorLd(ld); if(!f) return '';
  return `${filmBeeld(f)}`;
}
// Het filmpje staat meteen als beeld (poster) in de vraag of de feedback: één tik en het speelt af (wens Sander 25-12).
// Geen knop en geen los venster meer. Bij afspelen: voorlezen stopt, andere filmpjes pauzeren, "bekeken" lokaal.
function filmVideo(f){
  const ot=typeof filmOndertitel!=='function'||filmOndertitel();
  return `<video class="filmvideo" controls playsinline preload="none" crossorigin="anonymous" data-film="${f.id}" aria-label="Uitlegfilmpje: ${esc(f.titel)}" poster="${filmUrl(f,'-poster.jpg')}"><source src="${filmUrl(f,'.mp4')}" type="video/mp4"><track kind="captions" srclang="nl" label="Nederlands" src="${filmUrl(f,'.vtt')}"${ot?' default':''}></video>`;
}
function filmBeeld(f,ld){
  const probeer=ld&&LD[ld]&&scherm==='quiz'&&typeof SES!=='undefined'&&SES&&SES.soort==='oefen';
  return `<div class="filmbeeld">${filmVideo(f)}${probeer?`<p class="filmna" hidden><button class="knop klein" type="button" onclick="filmProbeer('${ld}')">Probeer er nu zelf een →</button></p>`:''}</div>`;
}
document.addEventListener('play',e=>{
  const v=e.target; if(!v||!v.dataset||!v.dataset.film) return;
  try{ if(typeof stopVoorlezen==='function') stopVoorlezen() }catch(x){}
  document.querySelectorAll('video').forEach(w=>{ if(w!==v) try{ w.pause() }catch(x){} });
  const id=v.dataset.film; filmLocalZet(x=>{ x.b=Object.assign({},x.b,{[id]:1}) });
  const na=v.parentNode&&v.parentNode.querySelector('.filmna'); if(na) na.hidden=false;
},true);
function filmOpen(id,ld){
  const f=UFILMS&&UFILMS.perId[id]; if(!f) return;
  try{ if(typeof stopVoorlezen==='function') stopVoorlezen() }catch(e){}
  filmSluit(); const terug=document.activeElement;
  const probeer=ld&&LD[ld]&&scherm==='quiz'&&typeof SES!=='undefined'&&SES&&SES.soort==='oefen';
  const laag=document.createElement('div'); laag.className='filmlaag'; laag.id='filmLaag';
  laag.setAttribute('role','dialog'); laag.setAttribute('aria-modal','true'); laag.setAttribute('aria-label',f.titel);
  laag.innerHTML=`<div class="filmvak"><h2>${esc(f.titel)}</h2>
    <video controls playsinline preload="metadata" crossorigin="anonymous" poster="${filmUrl(f,'-poster.jpg')}"><source src="${filmUrl(f,'.mp4')}" type="video/mp4"><track kind="captions" srclang="nl" label="Nederlands" src="${filmUrl(f,'.vtt')}" default></video>
    <div class="knoppen">${probeer?`<button class="knop" type="button" onclick="filmProbeer('${ld}')">Probeer er nu zelf een →</button>`:''}<button class="knop zacht" type="button" onclick="filmSluit()">Sluiten</button></div></div>`;
  laag.addEventListener('click',e=>{ if(e.target===laag) filmSluit() });
  laag._terug=terug; document.body.appendChild(laag); document.body.classList.add('filmopen');
  const v=laag.querySelector('video'); v.addEventListener('play',()=>filmLocalZet(x=>{ x.b=Object.assign({},x.b,{[id]:1}) }),{once:true});
  try{ v.focus() }catch(e){}
}
function filmSluit(){
  const l=document.getElementById('filmLaag'); if(!l) return;
  try{ l.querySelector('video').pause() }catch(e){}
  l.remove(); document.body.classList.remove('filmopen'); try{ l._terug&&l._terug.focus() }catch(e){}
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&document.getElementById('filmLaag')) filmSluit() });
// na het filmpje: een makkelijkere vraag van hetzelfde leerdoel (invulsom met de stappen, als het leerdoel die heeft)
function filmProbeer(ld){
  filmSluit(); let it; try{ it=maakItem(ld,{trede:2,bron:'film'}) }catch(e){ return }
  Q={it,keuze:null,klaar:false}; go('quiz');
}
// kaart op het beginscherm (gevuld zodra de lijst geladen is)
function filmKaartHtml(){
  if(!UFILMS) return '';
  const g=filmGroep(S&&S.niv), n=UFILMS.lijst.filter(f=>f.groep===g).length;
  return `<div class="kaart"><h3 class="kaartkop">Uitlegfilmpjes</h3><p class="klein" style="margin:0 0 10px">${n?`${n} filmpjes bij jouw niveau.`:'Korte filmpjes die stap voor stap uitleggen hoe het werkt.'}</p><button class="knop zacht klein vol" onclick="go('films')">Bekijk de uitlegfilmpjes</button></div>`;
}
function filmKaartVullen(){ const el=document.getElementById('filmKaart'); if(el) el.innerHTML=filmKaartHtml() }
// de uitlegbibliotheek: filmpjes van het eigen niveau bovenaan, de rest per groep om door te bladeren
SCHERMEN.films=function(){
  const kop=`<section class="foto paginakop" style="${foto('fouten')};border-radius:0;min-height:180px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Uitlegfilmpjes</span><h1>Kijk hoe het werkt</h1></div></section>`;
  if(UFILMS===null){ filmsLaden(); return kop+`<div class="wrap smal"><div class="kaart"><p>Even laden…</p></div></div>` }
  if(!UFILMS) return kop+`<div class="wrap smal"><div class="kaart"><p>De filmpjes zijn nu niet te laden. Probeer het later nog eens.</p><button class="knop zacht" onclick="go('home')">Terug</button></div></div>`;
  const b=filmLocal().b||{}, g=filmGroep(S&&S.niv);
  const tegel=f=>`<div class=\"filmtegel\">${filmVideo(f)}<span><b>${esc(f.titel)}</b>${b[f.id]?'<small>✓ bekeken</small>':''}</span></div>`;
  const groepen=[...new Set(UFILMS.lijst.map(f=>f.groep))].sort((x,y)=>Math.abs(x-g)-Math.abs(y-g)||x-y);
  const naam=x=>x<=8?'groep '+x:'klas '+(x-8);
  const blok=x=>{ const l=UFILMS.lijst.filter(f=>f.groep===x); return `<div class="filmrij">${l.map(tegel).join('')}</div>` };
  const eigen=groepen[0];
  return kop+`<div class="wrap smal"><div class="kaart"><h3 class="kaartkop">${eigen===g?'Bij jouw niveau':'Het dichtst bij jouw niveau'} <span class="zacht">(${naam(eigen)})</span></h3>${blok(eigen)}</div>
    ${groepen.slice(1).map(x=>`<details class="kaart"><summary class="kaartkop">${naam(x)}</summary>${blok(x)}</details>`).join('')}
    <p><button class="knop zacht" onclick="go('home')">Terug</button></p></div>${VOET()}`;
};
