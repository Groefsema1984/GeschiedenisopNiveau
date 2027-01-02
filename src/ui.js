// ===== Schermen voor de leerling =====
// Paginakoppen: geen foto's meer (huisstijl Op Niveau: nachtblauwe banner, geen externe verbinding met een fotodienst).
// foto(k) bestaat nog zodat oude aanroepen blijven werken; de kleur komt uit .foto in huisstijl-app.css.
const foto=()=>'';
const VOET=()=>`<footer class="voettekst"><div class="in"><b>Geschiedenis op <span class="o">Niveau</span></b><span>De tien tijdvakken en de Canon van Nederland, adaptief geoefend van groep 5 tot en met klas 3.</span><a href="#opstap" onclick="go('opstap');return false">Op stap in de stad</a><a href="#" onclick="go('contact');return false">Contact</a><span style="margin-left:auto">© 2026 Op Niveau · Alle rechten voorbehouden${typeof STEM!=='undefined'&&STEM.actief?' · Voorleesstem: ElevenLabs':''}</span>${voetSociaal()}</div></footer>`;
// socialemediaknoppen (src/sociaal.js), niet in de schoolomgeving: daar alleen de app zelf
const voetSociaal=()=>((typeof SCHOOL!=='undefined'&&SCHOOL)||(typeof S!=='undefined'&&S&&S.pilot)||(typeof schoolthema==='function'&&schoolthema()))?'':sociaalKnoppen();

let scherm='welkom', param={};
const TOETS_STOP={toets:'Wil je stoppen met de toets? Je antwoorden tellen dan niet.',instap:'Wil je stoppen met de instaptoets? Je kunt hem later opnieuw starten.'};
let goGevraagd=false;
function go(naam,p={}){
  // tijdens een toets eerst vragen, ook via het menu of de terugknop (tegencontrole 31, tegen-3:75); de toets zelf gaat naar 'uitslag'
  if(naam!=='quiz'&&naam!=='uitslag'&&!goGevraagd&&scherm==='quiz'&&typeof SES!=='undefined'&&SES&&TOETS_STOP[SES.soort]&&!SES.meting&&!confirm(TOETS_STOP[SES.soort])) return;
  goGevraagd=false;
  if(naam!=='quiz'){ if(!TOETS_HERVAT.gevraagd){ TOETS_HERVAT.gevraagd=true; if(typeof toetsHervat==='function'&&toetsHervat()) return } toetsWis() }   // toets hervatten na herladen (toets.js)
  if(typeof gezinBlok==='function') naam=gezinBlok(naam);   // ouderabonnement verlopen: alleen het pauzescherm
  if(naam!=='quiz') oefenActief=false;
  try{ if(typeof stopVoorlezen==='function') stopVoorlezen() }catch(e){}
  try{ if(typeof volgAfbreek==='function'&&volgSleep.el) volgAfbreek() }catch(e){}   // slepen op de tijdlijn stoppen
  scherm=naam; param=p; document.body.dataset.scherm=naam;
  try{ if(S&&typeof regioLaadEigen==='function') regioLaadEigen() }catch(e){}   // regiobestand alvast laden (herhalen, foutenbank)
  { const n=(naam==='quiz'&&typeof Q!=='undefined'&&Q&&Q.it)?Q.it.niv:(S&&S.niv)||0; document.body.dataset.fase=!n?'':n<=2?'jong':n<=4?'midden':n<=6?'po':'vo' }   // vormgeving past zich aan het niveau aan
  const f=SCHERMEN[naam]||SCHERMEN.home; $('#app').innerHTML=f(p); menu(); profiel(); window.scrollTo(0,0);
  if(naam==='quiz') naRender();
  try{ toegankelijk($('#app')) }catch(e){}
  try{ geschiedenis(naam,p) }catch(e){}   // terugknop van de browser (terug.js)
  if(typeof opnKnop==='function') opnKnop(naam, naam==='welkom');   // winkel-app (opnapp.js)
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
  opnMenuVul();
  const m=$('#menu'); if(!m) return;
  if(!S||!S.naam||!S.niv){ m.innerHTML=''; return }
  const items=[['home','Dashboard'],['niveaus','Niveaus'],['regio','Mijn regio'],['planning','Planning'],['fouten','Foutenbank'],['oefentoets','Oefentoets'],['ouders','Ouders'],['account','Account']];
  if(DEV) items.push(['dev','🛠 Ontwikkelaar']);
  m.innerHTML=items.map(([k,t])=>`<button class="${scherm===k||(k==='home'&&scherm==='domein')?'aan':''}" onclick="go('${k}')">${t}</button>`).join('')+
    `<button onclick="go('docentLogin')" style="margin-left:auto">Docent</button>`;
}
function profiel(){
  const p=$('#profiel'); if(!p) return;
  if(!S||!S.naam){ p.innerHTML=`<a class="vpnavlink" href="https://op-niveau.nl/">Voor ouders</a>${['inloggen','docentLogin','gezinKoppel'].includes(scherm)?'':`<a class="knop klein vpinlogknop" href="#inloggen" onclick="vpNaarInloggen();return false">Inloggen</a>`}`; return }
  p.innerHTML=`<span id="syncStatus">${syncLabel()}</span><button class="profiel" onclick="go('account')"><span class="avatar">${esc(S.naam.trim()[0]||'?').toUpperCase()}</span><span>${esc(S.naam.split(' ')[0])}${S.niv?' · Niveau '+S.niv:''}</span></button>`;
}
function melding(t,ms=3500){ const d=document.createElement('div'); d.className='melding'; d.innerHTML=t; document.body.appendChild(d); setTimeout(()=>d.remove(),ms) }
const balk=(b,k)=>`<div class="balk"><i style="width:${Math.max(0,Math.min(100,b))}%;${k?`background:${k}`:''}"></i></div>`;

// ---------- account ----------
// Groep 3 en 4 staan wel in de keuzelijst, maar Geschiedenis begint in groep 5: dan leggen we dat uit.
const TE_JONG = ['groep 3','groep 4'];
const TE_JONG_TEKST = 'Geschiedenis op Niveau begint in groep 5. Zit je in groep 3 of 4? Oefen dan eerst met Rekenen, Taal en Begrijpend Lezen. Vanaf groep 5 ben je hier welkom!';
function teJong(k){ if(!TE_JONG.includes(k)) return false; const m=$('#teJong'); if(m){ m.hidden=false; m.textContent=TE_JONG_TEKST } else melding(TE_JONG_TEKST); return true }
function klasSelect(id,gekozen=''){ if(!gekozen&&globalThis.OPN_GROEP&&KLASSEN.includes('groep '+OPN_GROEP)) gekozen='groep '+OPN_GROEP; const opt=k=>`<option ${k===gekozen?'selected':''}>${esc(k)}</option>`;
  return `<select id="${id}" onchange="teJong(this.value)"><option value="" disabled ${gekozen?'':'selected'}>Kies…</option><optgroup label="Basisschool">${TE_JONG.concat(GROEPEN).map(opt).join('')}</optgroup>${SCHOOLTYPEN.map(t=>`<optgroup label="${t.id}">${KLASSEN.filter(k=>k.endsWith(' '+t.id)).map(opt).join('')}</optgroup>`).join('')}</select>` }
async function nieuwAccount(){
  const naam=$('#wNaam').value.trim().replace(/\s+/g,' '), klas=$('#wKlas').value;
  if(teJong(klas)) return;
  if(!KLASSEN.includes(klas)){ melding('Kies je groep of klas.'); return }
  if(naam.length<2){ melding('Vul een bijnaam in.'); return }  // anoniem door ontwerp: nooit om een echte naam vragen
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
// Eén instap: het kind kiest zijn groep één keer in de app (OPN_GROEP 3-8, zie opnapp.js). Het vak neemt die over
// zonder het opnieuw te vragen. Alleen een klas op de middelbare school (welk schooltype?) of een groep waarvoor het vak
// nog niets heeft (TE_JONG) is een twijfelgeval: dan toont het vak het keuzescherm.
function klasVanApp(){ const g=+globalThis.OPN_GROEP, k='groep '+g; return g>=3&&g<=8&&KLASSEN.includes(k)&&!(typeof TE_JONG!=='undefined'&&TE_JONG.includes(k))?k:'' }
function kiesKlas(gekozen){ const k=gekozen||$('#kKlas').value; if(teJong(k)) return; if(!KLASSEN.includes(k)){ melding('Kies je groep of klas.'); return } S.klas=k; S.klasU=Date.now(); bewaar(); go(S.niv?'home':'instapIntro') }
function uitloggen(){ if(!confirm(S&&S.school?'Weet je zeker dat je wilt uitloggen? Met de inlogcode van je kaartje kom je later weer binnen.':S&&S.gezin?'Weet je zeker dat je dit apparaat wilt ontkoppelen? Je voortgang blijft bewaard; met een nieuwe koppelcode van je ouder ga je verder.':'Weet je zeker dat je wilt uitloggen? Schrijf eerst je leerling-ID en herstelcode op.')) return; sync().finally(()=>{ try{localStorage.removeItem(KEY);localStorage.removeItem(KEY+'-reserve');localStorage.removeItem(OUTBOX);localStorage.removeItem(SYNC_KEY)}catch(e){} S=null; go('welkom') }) }

const SCHERMEN = {
// welkom (voorpagina) en inloggen staan in voorpagina.js
code(){
  return `<div class="wrap" style="max-width:560px"><div class="kaart mid"><div class="groot">🔐</div>
   <h2 style="margin-top:0">Bewaar deze gegevens goed</h2><p>Hiermee haal je je voortgang terug op een andere iPad of als de app gewist is. <b>Maak nu een screenshot.</b></p>
   <p class="zacht" style="margin-bottom:2px">Leerling-ID</p><div class="code">${esc(S.id)}</div>
   <p class="zacht" style="margin-bottom:2px">Herstelcode</p><div class="code">${esc(S.code)}</div>
   <p class="zacht" style="font-size:14px">Je vindt ze later ook onder Account. Je docent kan ze ook opzoeken.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="go(S.niv?'home':'instapIntro')">Ik heb een schermafbeelding gemaakt</button></div></div></div>`;
},
instapIntro(){
  { const m=instapMag(); if(!m.mag) return `<div class="wrap smal"><div class="kaart"><h1>Instaptoets opnieuw</h1><p>Je kunt de instaptoets één keer per maand opnieuw maken. Dat kan weer vanaf <b>${instapVanafTekst(m)}</b>.</p><p class="zacht">Ging je niveau de vorige keer omhoog, dan mag het meteen weer. Je ouder kan het ook eerder toestaan.</p><div class="voet"><button class="knop" onclick="go('home')">Verder oefenen</button></div></div></div>` }
  if(instapJong(S.klas)) return instapIntroJong();   // groep 3-4: korte zinnen, korte toets
  const opnieuw=!!S.plaatsing;
  return `<section class="foto paginakop" style="${foto('instap')};border-radius:0;min-height:260px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Instaptoets</span><h1>${opnieuw?'Instaptoets opnieuw maken':'Eerst kijken wat je al kunt'}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Deze toets bepaalt op welk niveau je begint. Je krijgt ${INSTAP_N} opgaven uit de zes domeinen: <b>Tijd</b>, <b>Tijdvakken</b>, <b>Canon</b>, <b>Begrippen</b>, <b>Bronnen</b> en <b>Verbanden</b>. Gaat het goed? Dan worden de vragen moeilijker. Gaat het fout? Dan worden ze makkelijker. Weet je iets niet? Dat is niet erg. Wil je stoppen? Dat mag. Je begint dan later opnieuw.</p>
   <ul class="lijst"><li>Het duurt ongeveer 20 minuten.</li><li>Je krijgt tijdens de toets nog geen uitleg. Dat komt daarna, bij het oefenen.</li><li>Kies bij elk antwoord <b>Zeker (!)</b> of <b>Twijfel (?)</b>. Twijfel je? Zeg het gerust. Dan oefenen we het later nog een keer.</li><li>Lees elke vraag en elke tekst rustig.</li></ul>
   ${opnieuw?`<p class="zacht">${(S.gezin||S.pilot)?'Je niveau gaat hierdoor nooit omlaag. Kom je hoger uit? Dan ga je omhoog. Je mag de toets dan meteen nog eens doen. Anders kan het weer over een maand.':'Je huidige niveau wordt vervangen door de uitslag van deze toets.'} Wat je al geoefend hebt, blijft bewaard.</p>`:''}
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
      ${st==='check'?`<span class="status check">${klaarTekst(n)}</span>`:st==='herkansing'?'<span class="status herk">Terug naar oefenen</span>':''}</div></div>
      <div class="dkvoet"><button class="knop klein" style="background:color-mix(in srgb,${d.k} 70%,#000)" onclick="go('domein',{dom:'${d.id}'})">Bekijk je voortgang</button><button class="knop zacht klein" onclick="startOefen({modus:'domein',dom:'${d.id}'})">Oefen</button></div></div>` };
  const toets = S.diplomas[n] ? `<p>Je hebt de niveautoets van Niveau ${n} gehaald. 🎓</p>` :
    (klaarVoorToets(n)&&toetsOpSlot()) ? `<p>Alle onderdelen staan op 80% of hoger.</p>` :
    toetsOpen(n) ? `<p>Alle onderdelen staan op 80% of hoger. Je mag de niveautoets van Niveau ${n} maken.</p><button class="knop vol" onclick="go('toetsIntro',{niv:${n}})">Start de niveautoets</button>` :
    `<p class="zacht klein">De niveautoets van Niveau ${n} gaat open als alle zes onderdelen op 80% staan.${toetsOpSlot()?' Daarna zet je juf of meester hem open.':''}</p>${DOMEINEN.map(d=>`<div class="minirij"><span>${d.kort}</span>${balk(domB(n,d.id),d.k)}<b>${domB(n,d.id)}%</b></div>`).join('')}`;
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
      <div class="cijfers"><div><span class="getal">${S.aantal||0}</span><small>opgaven</small></div><div><span class="getal">${Object.keys(S.diplomas).length}</span><small>${Object.keys(S.diplomas).length===1?'toets':'toetsen'} gehaald</small></div><div><span class="getal">${Math.round((S.tijd||0)/60)}</span><small>minuten</small></div></div>
    </aside>
    <div class="domgrid">${DOMEINEN.map(domKaart).join('')}</div>
    <aside class="rechterkol">
      ${weekKaart(`<h4 class="groeitoetskop">Jouw niveautoets</h4>${toets}`)}
      <div class="kaart"><h3 class="kaartkop">Verder werken</h3>
        <button class="verder" onclick="startOefen({modus:'slim'})"><b>Slim oefenen</b><small>10 opgaven, precies op wat je nodig hebt</small><span>›</span></button>
        <button class="verder" onclick="startFit()"><b>Tijdflits · 2 minuten</b><small>Eeuwen, tijdvakken en bronnen, vlot en foutloos${S.fit?` · record ${S.fit.best}`:''}</small><span>›</span></button>
        ${due?`<button class="verder rood" onclick="startOefen({modus:'fouten'})"><b>Herhaal je fouten (${due})</b><small>${zf?zf+' keer "Zeker én fout": die eerst':'Ze komen terug tot je ze 2× goed hebt'}</small><span>›</span></button>`:''}
      </div>
      ${planningKaart()}
      <div id="filmKaart">${typeof filmKaartHtml==='function'?filmKaartHtml():''}</div>
      <div class="kaart"><h3 class="kaartkop">Foutenbank</h3><p class="klein" style="margin:0 0 10px">${open?`${open} onderdelen staan nog open${zf?`, waarvan ${zf} "Zeker én fout"`:''}.`:'Je foutenbank is leeg. Netjes!'}</p><button class="knop zacht klein vol" onclick="go('fouten')">Bekijk foutenbank</button></div>
      <div class="kaart"><h3 class="kaartkop">Badges</h3><div class="badges">${BADGES.filter(b=>!b.oud||S.badges.includes(b.id)).map(b=>`<span class="${S.badges.includes(b.id)?'':'nee'}" title="${esc(b.naam+': '+b.uit)}">${b.e}</span>`).join('')}</div></div>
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
    <aside class="kaart todokaart"><h3 class="kaartkop">Nog te doen · Niveau ${n}</h3>${todo||'<p class="zacht">Geen onderdelen op dit niveau.</p>'}</aside>
   </div></div>${VOET()}`;
},
niveaus(){
  return `<section class="foto paginakop" style="${foto('niveaus')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Jouw route</span><h1>Niveau 1 tot en met 12</h1></div></section>
   <div class="wrap">${instapNivKaart()}<div class="levels">${NIVEAUS.map(x=>{ const dicht=x.n>S.niv; const b=dicht?0:nivB(x.n); const dip=S.diplomas[x.n];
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
   <p>Elke fout komt hier terug, met een andere opgave van dezelfde soort. Na <b>2 keer achter elkaar goed</b> is hij opgelost. Koos je <b>Zeker</b>, maar was het fout? Dan moet je het 3 keer goed doen. ${opgelost?`Je hebt al ${opgelost} fouten opgelost.`:''}</p>
   ${open.length?`<div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefen({modus:'fouten'})">Herhaal nu (${Math.min(10,open.length)})</button></div>`:''}
   ${open.map(([k,f])=>{ const l=LD[k]; return `<div class="rij"><span class="fbicoon ${f.zf?'zf':''}">${f.zf?'!':'?'}</span><div style="flex:1"><b>${esc(l.naam)}</b><br><small class="zacht">Niveau ${l.niv} · ${DOM[l.dom].naam} · jouw antwoord: ${esc(f.kz||gegevenTekst(f.gegeven)||'–')} · goed: ${esc(f.juist||'–')} · ${f.rij||0}/${f.nodig} keer goed · terug ${wanneerTekst(f.dueT||Date.now())}</small></div><button class="knop zacht klein" onclick="startOefen({modus:'ld',ld:'${k}',niv:${l.niv}})">Oefen</button></div>` }).join('')||'<p class="zacht">Er staan geen open fouten in je foutenbank.</p>'}
   </div></div>${VOET()}`;
},
klasKiezen(){
  if(!S.klas&&klasVanApp()){ const k=klasVanApp(); setTimeout(()=>kiesKlas(k),0); return '<div class="wrap"></div>' }   // groep al gekozen in de app
  // groep 3-4 uit de app: meteen een korte uitleg, zonder keuzelijst (keuring 16, 22-12)
  if(!S.klas&&TE_JONG.includes('groep '+(+globalThis.OPN_GROEP))) return `<div class="wrap smal"><div class="kaart instapjong"><div id="qbody"><span class="eyebrow" style="color:var(--knop)">Geschiedenis</span><h2 style="margin-top:6px">Dit vak begint in groep 5.</h2>
   <ul class="lijst"><li>Jij zit nog in groep ${+globalThis.OPN_GROEP}.</li><li>Speel alvast het spel Vroeger en nu.</li><li>Of oefen met Rekenen of Taal.</li><li>In groep 5 ben je hier welkom!</li></ul></div>
   <div class="voet"><button class="knop zacht" onclick="voorlezen()">🔊 Lees voor</button><button class="knop groot" onclick="vnStart()">Vroeger en nu</button>${typeof opnStartUrl==='function'?`<a class="knop zacht" href="${opnStartUrl()}">Naar alle vakken</a>`:''}</div></div></div>`;
  return `<div class="wrap" style="max-width:560px"><div class="kaart"><span class="eyebrow" style="color:var(--knop)">${S.niv?'Nieuw in Geschiedenis op Niveau':'Jouw groep'}</span><h2 style="margin-top:6px">In welke groep of klas zit je?</h2>
   <p>Geschiedenis op Niveau loopt van groep 5 tot en met klas 3. Kies je groep of klas. ${S.niv?'Je voortgang blijft gewoon bewaard.':''}</p>${klasSelect('kKlas',S.klas)}
   <p id="teJong" class="uitlegblok" role="status" hidden></p>
   <div class="voet"><button class="knop vol" onclick="kiesKlas()">Opslaan</button></div></div></div>`;
},
account(){
  return `<div class="wrap smal"><h1>Account</h1>${typeof schoolAccountHtml==='function'?schoolAccountHtml():''}<div class="kaart">
   ${S.gezin?`<p><b>${esc(S.naam)}</b> · ${esc(S.klas)} · thuis met ouderaccount</p>
   <p class="klein zacht">Naam en groep past je ouder aan op <a href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">op-niveau.nl</a>.${S.toegang&&S.toegang.tot?' Abonnement loopt tot '+datumKort(S.toegang.tot)+'.':''}</p>`:
   `<p><b>${esc(S.naam)}</b> · ${esc(S.klas)} · <a href="#" onclick="go('klasKiezen');return false">groep of klas wijzigen</a></p>
   <p class="zacht" style="margin-bottom:2px">Leerling-ID</p><div class="code">${esc(S.id||'–')}</div>
   <p class="zacht" style="margin-bottom:2px">Herstelcode</p><div class="code">${esc(S.code||'–')}</div>`}
   <p>${syncLabel()}</p>${syncStatus==='fout'&&syncFout?`<p class="klein zacht">Reden: ${esc(syncFout)}</p>`:''}
   <div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="sync().then(()=>{ go('account'); if(syncStatus==='fout') melding('Opslaan lukte niet: '+esc(syncFout),9000) })">Nu opslaan</button><button class="knop zacht" onclick="zetRustig(!S.rustig)">${S.rustig?'Rustige modus uitzetten':'Rustige modus aanzetten'}</button><button class="knop zacht" onclick="zetRegelkaart(!S.regelkaart)">${S.regelkaart?'Regelkaart uitzetten':'Regelkaart als hulpmiddel'}</button>${instapMag().mag?`<button class="knop zacht" onclick="go('instapIntro')">Instaptoets opnieuw</button>`:''}<button class="knop rand" onclick="uitloggen()">Uitloggen</button></div></div>${instapMag().mag?'':`<p class="klein zacht">De instaptoets kun je weer opnieuw maken vanaf ${instapVanafTekst(instapMag())}. Je ouder kan het eerder toestaan.</p>`}${steunKaart()}${installLink()}</div>`;
},
quiz(){ return quizHtml() },
uitslag(p){ return p.html },
};

// ===================================================================
// Oefensessies, instaptoets en taaltoets (één quizscherm)
// ===================================================================
let SES=null;
// Over de rondegrens (melding Engels 28-12): na "Nog een ronde" of na de instaptoets tellen de laatste vormen en de tweelingvragen door.
function vorigeVormen(){ if(typeof SES==='undefined'||!SES) return []; if(SES.vormen&&SES.soort==='oefen') return SES.vormen;
  if(SES.soort==='instap'&&SES.log) return SES.log.map(x=>x.it&&x.it.vorm).filter(Boolean); return [] }
function vorigeTw(){ return (typeof SES!=='undefined'&&SES&&SES.soort==='oefen'&&SES.tw)?SES.tw.slice(-RONDE_TW):[] }
function startOefen(ctx,vormenVan){   // vormenVan: de laatste vormen van de vorige ronde (Slimme Start: nooit 3x meerkeuze over de rondegrens)
  ctx=Object.assign({niv:ctx.niv||S.niv},ctx);
  const titel = ctx.opdracht?'Opdracht van je docent': ctx.modus==='fouten'?'Herhaal je fouten': ctx.modus==='herhaal'?'Herhaalmomenten': ctx.modus==='ld'?LD[ctx.ld].naam : ctx.modus==='tijdvak'?'Tijdvak '+ctx.tv+': '+TV(ctx.tv).naam : ctx.modus==='regio'?REGIO[ctx.regio].naam+(ctx.kant&&KANT(ctx.kant)?': '+KANT(ctx.kant).naam.toLowerCase():'') : ctx.modus==='sub'?subVan(ctx.dom,ctx.sub).naam : ctx.modus==='domein'?DOM[ctx.dom].naam : 'Slim oefenen';
  const titelNiv = ctx.niv&&S&&ctx.niv<S.niv&&!ctx.opdracht&&!['herhaal','fouten'].includes(ctx.modus) ? titel+' · Niveau '+ctx.niv : titel;   // zelf gekozen lager niveau
  SES={soort:'oefen',ctx,titel:titelNiv,n:ctx.modus==='fouten'?Math.min(10,Math.max(1,fbOpen().length)):ctx.modus==='herhaal'?Math.min(10,Math.max(1,herhaalNu())):ctx.n||10,i:0,res:[],recent:[],vormen:(vormenVan||vorigeVormen()).slice(-2),tw:vorigeTw(),start:{b:DOMEINEN.map(d=>domB(ctx.niv,d.id)),ld:{}}};
  volgendeItem();
}
function volgendeItem(){
  if(SES.i>=SES.n) return eindeSessie();
  toetsBewaar();   // toets hervatten na herladen (toets.js)
  if(SES.soort==='oefen'&&typeof opnSlimVoorbij==='function'&&opnSlimVoorbij(SES)) return eindeSessie();   /* Slimme Start: tijd om, de ronde stopt na de vraag van nu */
  let it;
  if(SES.soort==='oefen'){ if(SES.noodrem&&(SES.ctx.modus!=='ld'||(SES.sindsTussen==null?99:SES.sindsTussen)>=2)){ const ld=SES.noodrem; SES.noodrem=null; for(let p=0;p<4&&!it;p++){ let x=succesItem(SES.ctx,ld); if(x&&SES.ctx.modus==='ld'&&x.vorm==='mc') x=andereVorm(x); if(x&&!rondeTweeling(x)) it=x } }   /* bij één leerdoel is de succesvraag een tussenvraag: dan geen meerkeuze */   // ook de succesvraag niet als tweeling (keuring 16 C4)
    if(!it){ const gehad=[].concat(...(SES.tw||[])), tw=x=>x&&tweelingSleutels(x).some(k=>gehad.includes(k));   // tweelingvragen: dezelfde vraag niet twee keer in een ronde
      for(let p=0;p<6;p++){ it=geenTweeling(volgende(Object.assign({},SES.ctx,{recent:SES.recent})),gehad); if(!tw(it)) break }
      if(tw(it)&&SES.ctx.modus!=='ld'){ for(let p=0;p<6;p++){ const x=geenTweeling(volgende(Object.assign({},SES.ctx,{recent:SES.recent.concat([it.ld,it.ld,it.ld])})),gehad); if(!tw(x)){ it=x; break } } }   /* nog steeds een tweeling: een ander leerdoel */
      if(tw(it)&&SES.ctx.modus!=='ld'){ const x=nietMcItem(Object.assign({},SES.ctx,{recent:SES.recent.concat([it.ld])}),gehad); if(x&&!tw(x)) it=x }   /* ook dan nog een tweeling (bijv. een herhaalvraag die net al was): een leerdoel dat nog wel een nieuwe vraag heeft (24-12) */
      if(tw(it)&&SES.ctx.modus==='ld'){ it=null; SES.alGehad=true } }   // één leerdoel en alle vragen al gehad: de ronde is klaar
    // afwisselregel: na twee keer meerkeuze een andere vorm, en kan dit leerdoel alleen meerkeuze, dan een ander leerdoel
    it=afgewisseld(it);
    if(it&&it.vorm==='mc'&&tweeKeerMc()&&SES.ctx.modus!=='denkfout'){ const gehad=[].concat(...(SES.tw||[]));
      for(let p=0;p<6;p++){ let x=null; try{ x=afgewisseld(geenTweeling(volgende(Object.assign({},SES.ctx,{recent:SES.recent})),gehad)) }catch(e){}
        if(x&&x.vorm!=='mc'&&!tweelingSleutels(x).some(k=>gehad.includes(k))){ it=x; break } }
      if(it.vorm==='mc'&&(SES.ctx.modus!=='ld'||(SES.sindsTussen==null?99:SES.sindsTussen)>=2)){ const l0=SES.ctx.modus==='ld'&&LD[SES.ctx.ld], c=Object.assign({},SES.ctx,{recent:SES.recent});
        const x=(l0&&(nietMcItem(Object.assign({},c,{dom:l0.dom,sub:l0.sub}),gehad)||nietMcItem(Object.assign({},c,{dom:l0.dom}),gehad)))||nietMcItem(c,gehad); if(x) it=x } }
    if(!it) return eindeSessie() }
  else if(SES.soort==='instap') it=SES.blok[SES.bi];
  else it=SES.items[SES.i];
  if(SES.soort==='oefen'){ (SES.tw=SES.tw||[]).push(tweelingSleutels(it)); if(SES.tw.length>RONDE_TW) SES.tw.shift() }   // tweelingvragen: onthoud wat net geweest is
  toonItem(it);
}
function toonItem(it){ if(SES&&SES.soort==='oefen') vormGetoond(it);   /* wisselen gebeurt in volgendeItem en bij de spiegel; een vraag die hier expliciet komt (dev, na de toets) blijft zoals hij is */ Q={it,keuze:null,klaar:false,start:Date.now()}; oefenActief=true; go('quiz') }
// Oefent het kind op een lager niveau dan het eigen niveau? Dan gaat de knop na de ronde naar dat niveau, niet naar de toets.
function lagerNiv(){ return !!(SES&&SES.ctx&&SES.ctx.niv&&S&&SES.ctx.niv<S.niv&&!SES.ctx.opdracht) }
function quizHtml(){
  const it=Q.it, ld=LD[it.ld], d=DOM[it.dom];
  const herst = i => !!(SES.herst&&SES.herst.includes(i));   // gestreept groen: fout, daarna de spiegelvraag goed (strepen, dus ook zonder kleur te zien)
  const dicht = SES.soort!=='oefen';   // toets, instaptoets, meting: pas bij de uitslag goed of fout (Sander 28-12: blauwe streepjes)
  const dots = `<div class="voortgang${dicht?' dicht':''}">${Array.from({length:SES.n},(_,i)=>`<i class="${i<SES.res.length?(dicht?'b':SES.res[i]?'g':herst(i)?'h':'f'):i===SES.i?'nu':''}"${i<SES.res.length?` title="${dicht?'gemaakt':SES.res[i]?'goed':herst(i)?'hersteld':'nog fout'}"`:''}></i>`).join('')}</div>`
    + (SES.soort==='oefen'&&SES.res.some(x=>!x)?`<div class="voortgang-uitleg" aria-hidden="true"><span><i class="g"></i>goed</span><span><i class="h"></i>hersteld</span><span><i class="f"></i>nog fout</span></div>`:'');
  const label = it.vooruit&&it.bron!=='spiegel'?'Vooruit · alvast een stapje verder':it.tussen&&it.bron!=='spiegel'&&it.bron!=='succes'?'Even iets anders, daarna weer verder met je onderdeel':it.bron==='spiegel'?'Spiegelvraag · zelfde regel, andere opgave':it.bron==='succes'?(ldS(it.ld).b>=DREMPEL?'Even iets wat je al goed kunt':'Even iets makkelijkers'):it.bron==='film'?'Na het filmpje · probeer het zelf':it.bron==='herhaal'?'Uit je foutenbank':it.bron==='onderhoud'?'Herhaalmoment · haal op wat je al kon':vormLabel(it);
  const fase = SES.soort==='oefen'&&it.bron!=='spiegel'&&it.bron!=='succes'&&it.bron!=='herhaal'&&it.bron!=='onderhoud'?(it.trede===1?'Fase 1':it.trede===2?'Fase 2':'Fase 3'):'';
  const tk = regelkaartKnop(it);
  const knoppen = (it.vorm==='faded1'||it.vorm==='v3') ? `<button class="knop" id="kCheck" onclick="indienen(null)">Controleer</button>`
     : `<button class="knop zekerknop" onclick="indienen(true)" title="Ik weet het zeker"><b>!</b> Zeker</button><button class="knop gokknop" onclick="indienen(false)" title="Ik twijfel"><b>?</b> Twijfel</button>`;
  return `<div class="wrap" id="qz"><div class="top"><button class="terug" onclick="stopSessie()">← Stoppen</button><h1>${esc(SES.titel)}</h1>${SES.soort==='instap'?`<span class="chip">Niveau ${it.niv}</span>`:''}${SES.soort==='toets'?`<span class="chip">Vraag ${SES.i+1} van ${SES.n}</span>`:''}</div>${dots}
   <div class="kaart" style="--k:${d.k}"><div class="qkop"><span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(subVan(it.dom,it.sub).naam)}</span><span class="zacht klein">${esc(label)}${fase?' · '+fase:''}</span><button class="rmknop" onclick="voorlezen()" title="Lees de opgave voor">🔊 Lees voor</button>${tk}</div>
   <div id="qbody">${leeropdrachtHtml(it)}${modelSteun(it)}${itemHtml(it)}</div>${twijfelUitleg(it)}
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
  steunNaRender();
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
  if(SES.soort==='oefen'){ if(SES.vormen&&SES.vormen.length) SES.vormen.pop(); if(SES.tw&&SES.tw.length) SES.tw.pop(); return setTimeout(volgendeItem,0) }   // niet getoond: telt niet mee
  // instap of toets: vervang door een opgave van hetzelfde niveau (liefst hetzelfde domein), open of meerkeuze
  const zelfde=LDS.filter(l=>l.niv===it.niv&&l.id!==it.ld&&l.dom===it.dom), kand=zelfde.length?zelfde:LDS.filter(l=>l.niv===it.niv&&l.id!==it.ld);
  let nieuw=null; for(const l of shuffle(kand)){ try{ nieuw=maakItem(l.id,{trede:3,vorm:l.antw?'open':'mc',bron:it.bron}); break }catch(e){} }
  if(!nieuw){ melding('Deze opgave kon niet worden getoond.'); return go('home') }
  if(SES.soort==='instap') SES.blok[SES.bi]=nieuw; else if(SES.items) SES.items[SES.i]=nieuw;
  setTimeout(()=>toonItem(nieuw),0);
}
// Enter is geen keuze: de leerling kiest zelf Zeker of Twijfel (anders klopt "Zeker én fout" niet)
function enterGedrukt(){
  if(!Q||Q.klaar) return; if(Q.it.vorm==='faded1'||Q.it.vorm==='v3') return indienen(null);
  const k=$$('.zekerknop,.gokknop'); k.forEach(b=>{ b.classList.toggle('pols',false); void b.offsetWidth; b.classList.add('pols') }); if(k[0]) k[0].focus();
  melding('Kies <b>! Zeker</b> of <b>? Twijfel</b>.',2500);
}
function stopSessie(){
  if(SES&&TOETS_STOP[SES.soort]&&!confirm(TOETS_STOP[SES.soort])) return;
  goGevraagd=true;   // al gevraagd: go() vraagt niet nog een keer
  try{ if(Q&&!Q.klaar&&Q.it&&Q.t0&&Date.now()-Q.t0>15000) itemEvent(Q.it,{},true) }catch(e){}   // gestopt midden in een opgave = overgeslagen
  bewaar(); go(S.niv?'home':'instapIntro');
}

function indienen(zeker){
  if(!Q||Q.klaar) return;
  const it=Q.it;
  if(it.vorm==='v3') return v3Stap();
  if(!heeftAntwoord()){ melding(leegMelding()); return }
  Q.klaar=true; const res=nakijk(); res.zeker=zeker; Q.res=res;
  if(Q.hint){ res.metHint=true; res.zeker1=Q.hint.zeker; if(Q.hint.vorm) res.woordvorm=true }   // woordvorm: betekenis was al goed
  if(Q.hint&&Q.hint.vorm&&!res.goed&&res.mis==='woordvorm'){ res.zeker=null; res.vormWeer=true }   // weer een woordvorm: het woord kent het kind, dus geen zekere fout; de vorm komt nog één keer terug (melding Engels 28-12, keuring 16)
  if(Q.it&&Q.it.vooruit&&!res.goed) res.zeker=null;   // Vooruit: stof van het volgende niveau, een fout is nooit een zekere fout (keuring 16)
  // Hintladder (oefenen, open vraag): bij de eerste fout eerst een hint en nog één poging, pas daarna de uitwerking.
  if(!res.goed&&!Q.hint&&(hintMogelijk(it)||bijnaVorm(it,res))){ if(bijnaVorm(it,res)) res.zeker=null; return toonHint(it,res) }   // andere woordvorm: telt niet als zekere fout
  // verbetervraag: na een tweede foute verbetering kiest het kind uit drie verbeteringen (de eerste poging telt; 27-12)
  if(!res.goed&&it.vorm==='sab'&&Q.hint&&Q.sabStapGoed&&!Q.sabKeuze&&SES&&SES.soort==='oefen'&&it.sab) return sabKiesDrie(it,res);
  indienenRest(it,res);
}
function indienenRest(it,res){
  $$('#qbody input,#qbody select,#qbody textarea').forEach(x=>x.disabled=true);
  if(it.vorm==='sab'&&res.goed) S.sabGoed=(S.sabGoed||0)+1;
  try{ if(!Q.hint) itemEvent(it,res) }catch(e){}   // na een hint geen tweede event: de eerste poging ging al als item mee (toonHint)
  if(SES.soort==='instap') return instapAntwoord(res);
  if(SES.soort==='toets'){ SES.res.push(res.goed); SES.antw.push({it,res}); SES.i++; return volgendeItem() }
  // oefenen: verwerken + feedback
  onthoudBegin(it); verwerk(it,res);
  // hersteld-balkje (27-12): onthoud waar een fout in het balkje staat; een goede spiegelvraag maakt dat streepje 'hersteld'.
  // De eerste poging blijft tellen (SES.res, uitslag, leereffect); alleen de kleur van het streepje verandert.
  if(it.bron!=='spiegel'){ if(!it.tussen){ SES.res.push(res.goed); if(!res.goed) (SES.foutI=SES.foutI||{})[it.key]=SES.res.length-1 } SES.recent.push(it.ld) }
  else if(res.goed&&SES.foutI&&Q.vorigeFout!=null&&SES.foutI[Q.vorigeFout]!=null) (SES.herst=SES.herst||[]).push(SES.foutI[Q.vorigeFout]);
  if(!it.tussen) SES.foutRij=res.goed?0:(SES.foutRij||0)+(it.bron==='spiegel'?0:1);   // fouten op rij: een goede spiegelvraag telt als goed (tegencontrole 31, expert-gedrag:4)
  toonFeedback(it,res);
}
// ---------- hintladder ----------
// Stap 1: een hint (de denkfout die bij het antwoord past, of de eerste stap van de uitwerking zonder uitkomst) en nog één
// poging. Stap 2 (weer fout): de gewone feedback met model en uitwerking. Goed na een hint telt als invulsom en de
// opgave komt terug in de foutenbank. De itemanalyse gebruikt alleen de eerste poging.
function hintMogelijk(it){ if(it.vorm==='sab') return !!(SES&&SES.soort==='oefen'&&Q&&Q.sabStapGoed&&it.bron!=='spiegel');   // verbetervraag: goede zin gekozen, verbetering nog niet goed: nog één poging (27-12)
  const ld=LD[it.ld]; return SES&&SES.soort==='oefen'&&it.vorm==='open'&&it.trede===3&&it.bron!=='spiegel'&&!!ld.stappen }
// Bijna goed: het goede woord in een andere vorm (fouten-regel met tag 'woordvorm', bijv. Engels winning/win). Nog één poging,
// zonder 'bekende denkfout' en niet als zekere fout (melding Engels 27-12).
function bijnaVorm(it,res){ return !!(res&&res.mis==='woordvorm'&&res.fb&&SES&&SES.soort==='oefen'&&it.vorm==='open'&&it.bron!=='spiegel') }
// verbetering die alleen 'niet' of 'geen' toevoegt aan het foute stuk ('CO2 maakt de aarde niet kouder'): klopt, maar is niet precies (keuring 16 r4)
function sabAlleenNiet(sb,res){   // keuring 16 r5/r6: hint alleen bij precies één niet/geen direct vóór het foute stuk (niet na een lidwoord), of bij alleen 'niet <stuk>'
  if(!sb||!sb.stuk||sb.stuk.fout==null||typeof sabWoorden!=='function') return false;
  const lc=w=>w.toLowerCase(), g=String(res&&res.gegeven||'').replace(/^\s*zin\s+\d+\s*:\s*/i,'');   // in de app staat er 'zin 2: ' voor
  const T=sabWoorden(g).map(lc), F=sabWoorden(sb.fw).map(lc), S=sabWoorden(sb.stuk.fout).map(lc), s=sabWoorden(sb.stuk.voor).length, k=S.length;
  if(!k) return false; const niet=w=>w==='niet'||w==='geen';
  if(T.length===k+1&&niet(T[0])&&T.slice(1).join(' ')===S.join(' ')) return true;   // alleen het zinsdeel: 'niet kouder'
  if(T.length!==F.length+1||!niet(T[s])||['de','het','een',"'n",'the','a','an'].includes(F[s-1])) return false;
  return T.slice(0,s).join(' ')===F.slice(0,s).join(' ')&&T.slice(s+1).join(' ')===F.slice(s).join(' ') }
function hintTekst(it,res){
  if(it.vorm==='sab'){ const sb=it.sab;   // keuring 16 K3/K4: in Taal en Engels gaat het om de vorm van het woord; groep 3-4 kort
    if((it.niv||9)<=2) return `<p>Goed gezien. Lees de zin nog eens.</p>`;
    // eigen vraag over een tijdvak: aan de zin is niets onwaar, hij hoort bij een andere tijd (kwaliteitscontrole 1-1)
    if(sabEigen(sb)&&/tijdvak/i.test(String(sb.vraag||''))){ const bijna=typeof bijnaGoed==='function'&&[sb.juist].concat(sb.alt||[]).some(a=>bijnaGoed(String(res.gegeven||'').replace(/^zin \d+: /,''),a));
      return `<p>Goed gezien: zin ${sb.fout+1} hoort niet bij dit tijdvak. ${bijna?'Kijk naar je spelling.':'In welke tijd gebeurde dit? Denk aan de tijdlijn.'}</p>` }
    return `<p>Goed gezien: zin ${sb.fout+1} is fout. Maar je ${sabEigen(sb)?'antwoord':'verbetering'} klopt nog niet. ${typeof sabRuim==='function'||sabEigen(sb)?(sabAlleenNiet(sb,res)?'Je zin klopt, maar maak hem precies: wat is er wél zo?':'Lees de zin nog eens: wat is er niet waar?'):/^herschrijf\b/i.test(String(sb.vraag||''))?'Lees de zin nog eens: wat kan er beter?':'Kijk nog eens goed naar de spelling of de vorm van het woord.'}</p>` }
  const ld=LD[it.ld];
  if(res.fb&&res.mis&&res.mis!=='eenheid'&&res.mis!=='woordvorm') return `<p><b>Je antwoord past bij een bekende denkfout.</b> ${res.fb}</p>`;
  if(res.fb) return `<p>${res.fb}</p>`;
  let st=[]; try{ st=ld.stappen(it.v) }catch(e){}
  const eerste=st.find(x=>x&&x[0]); if(!eerste) return '';
  return `<p><b>Hint · begin zo:</b> ${String(eerste[0]).replace(/\{\?\}/,'…')}</p>`;
}
function toonHint(it,res){
  try{ itemEvent(it,res) }catch(e){}
  Q.hint={zeker:res.zeker,gegeven:res.gegeven,vorm:res.mis==='woordvorm'}; Q.klaar=false;
  const h=hintTekst(it,res)||'<p>Lees de vraag nog eens rustig. Welke regel hoort hierbij?</p>';
  $('#qfb').innerHTML=`<div class="fb hint" role="status"><b>${Q.hint.vorm?'Bijna! Probeer het nog één keer.':'Nog niet goed. Probeer het nog één keer.'}</b>${h}</div>`;
  const a=$('#antw'); if(a){ a.value=''; a.focus() }
  try{ woordenMarkeren($('#qfb')) }catch(e){}
}
// uitleg na het antwoord: één keer. Staat dezelfde tekst al in de terugkoppeling, dan niet nog eens (kwaliteitscontrole 1-1)
function guTekst(it,res){ const ld=LD[it.ld]; if(!ld||!ld.goedUitleg||['sab','koppel'].includes(it.vorm)) return ''; let g=''; try{ g=ld.goedUitleg(it.v)||'' }catch(e){ return '' }
  const kaal=x=>String(x||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().toLowerCase(); const k=kaal(g); if(!k) return '';
  if(res&&res.fb&&kaal(res.fb).includes(k)) return ''; if(res&&res.juist&&kaal(res.juist)===k) return ''; return g }
function toonFeedback(it,res){
  const fb=$('#qfb'), kn=$('#qknoppen');
  if(res.goed){
    const extra = res.woordvorm&&res.goed?'Goed! Nu klopt de vorm ook.':res.metHint?'Goed! Met de hint lukte het. Deze opgave komt later nog eens terug, dan zonder hint.': it.bron==='spiegel'?'Het kwartje is gevallen. 👍': it.vorm==='faded1'?(jongVoorbeeld(it.ld)&&ldS(it.ld).t1r?'Goed zo. Nog één voorbeeld, dan jij.':'Precies. Nu ga je het zelf proberen.'): res.zeker===false?'Goed! Je twijfelde, maar het klopte. Volgende keer durf je vast "Zeker".':it.niv<=4?['Goed zo! ⭐','Knap gedaan! 🌟','Top, helemaal goed! ⭐'][Math.floor(Math.random()*3)]:'Goed!';
    const ot=res.spelling&&it.vorm==='open'&&!!it.antw&&SES&&SES.soort==='oefen'&&typeof overtikToon==='function';   // spelfout bij een begrip: eerst overtikken (27-12)
    if(ot) res.fb='';
    fb.innerHTML=`<div class="fb goed"><b>${ot?'Goed!':extra}</b>${res.fb&&(it.vorm==='sab'||res.spelling)?`<p>${res.fb}</p>`:''}${res.hints?`<p>${res.hints===1?'⭐⭐⭐ Geraden met maar één hint!':res.hints===2?'⭐⭐ Geraden met twee hints.':'⭐ Geraden met alle hints.'}</p>`:''}${guTekst(it,res)?`<p class="klein">${guTekst(it,res)}</p>`:''}${res.na||''}${herhaalInfo(it,res)}${uitwerkingHtml(it)?`<details><summary>Bekijk de uitwerking</summary>${uitwerkingHtml(it)}</details>`:''}</div>`;
    kn.innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`;
    if(ot){ kn.innerHTML=''; overtikToon(fb.querySelector('.fb.goed')||fb,it,res,()=>{ kn.innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`; const v=kn.querySelector('button'); if(v) v.focus() }) }
  } else {
    const zf=res.zeker===true&&it.bron!=='spiegel'&&!(Q&&Q.sabKozenGoed)?`<p class="zf">${kortZin()?'Je was zeker, maar het was fout. Deze komt vaker terug.':'Je was zeker, maar het was fout. Juist deze vraag komt extra vaak terug.'}</p>`:'';
    fb.innerHTML=`<div class="fb fout"><b>${Q&&Q.sabKozenGoed?'Goed gekozen.':'Nog niet goed.'}</b>${res.fb?`<p>${res.fb}</p>`:''}${!['sab','faded1','koppel','volgorde'].includes(it.vorm)&&res.juist?`<p>Het goede antwoord is <b>${esc(String(res.juist).replace(/[.!?]$/,''))}</b>.</p>`:''}${guTekst(it,res)?`<p>${guTekst(it,res)}</p>`:''}${zf}${herhaalInfo(it,res)}</div>
      ${andersHtml(it)||uitwerkingHtml(it)?`<div class="anders"><span class="eyebrow" style="color:var(--knop)">Andere uitleg</span>${andersHtml(it)}${uitwerkingHtml(it)?`<details ${it.vorm==='faded1'?'':'open'}><summary>Uitwerking stap voor stap</summary>${uitwerkingHtml(it)}</details>`:''}</div>`:''}${typeof filmNaFout==='function'?filmNaFout(it):''}`;
    // spiegelvraag alvast maken: zou het de derde meerkeuzevraag op rij worden en kan dit leerdoel niets anders, dan geen spiegelvraag maar Volgende
    let sp=null; if(it.bron!=='spiegel'&&it.vorm!=='faded1'&&!it.tussen){ for(let p=0;p<5;p++){ let x=null; try{ x=afgewisseld(spiegelVan(it)); if(x&&it.vooruit) x.vooruit=true }catch(e){} if(x&&!rondeTweeling(x)){ sp=x; break } } } Q.spiegel=sp; Q.spiegelVan=null;   // ook een spiegelvraag is geen tweeling van wat al geweest is
    const spiegel = it.bron!=='spiegel' && it.vorm!=='faded1' && !!sp && !(sp.vorm==='mc'&&tweeKeerMc());
    if(!spiegel&&sp&&SES&&SES.soort==='oefen') SES.spiegelLater=it;   // zou het de derde meerkeuzevraag op rij worden: na de volgende vraag met een andere vorm alsnog aanbieden
    kn.innerHTML = spiegel?`<button class="knop" onclick="naarSpiegel()">Probeer een spiegelvraag →</button>`:`<button class="knop" onclick="naVraag()">Volgende →</button>`;
    if(it.bron==='spiegel'&&!it.vooruit){   // Vooruit is stof van het volgende niveau: geen noodrem (keuring 16). frustratie-noodrem: niet nog een keer dezelfde stap, eerst weer succes
      const f=S.fb[it.ld]; if(SES.soort==='oefen') SES.noodrem=it.ld; const mk=SES.soort!=='oefen'||!!succesItem(SES.ctx,it.ld);   // alleen "iets makkelijkers" beloven als het er is (2e controle 1-1-2027)
      fb.insertAdjacentHTML('beforeend',(kortZin()?`<p class="noodrem">Deze is nog lastig. Dat is normaal. ${f&&f.geparkeerd?'Over 2 dagen komt hij terug.':'Je oefent hem later nog eens.'} ${mk?'Nu eerst iets makkelijkers.':''}</p>`:`<p class="noodrem">Deze is nog even lastig, en dat is helemaal normaal. ${f&&f.geparkeerd?'We parkeren hem: over 2 dagen komt hij terug in je foutenbank.':'Je oefent dit onderdeel later nog eens.'} ${mk?'Nu eerst iets wat makkelijker is.':''}</p>`)) }
    else if(SES.soort==='oefen'&&!it.vooruit&&!it.tussen&&(SES.foutRij||0)>=3&&SES.nood3!==SES.res.length){   // noodrem ook na drie fouten op rij (kwaliteitscontrole 31, expert-gedrag)
      SES.nood3=SES.res.length; SES.foutRij=0; SES.noodrem=it.ld; const mk=!!succesItem(SES.ctx,it.ld);
      if(Q.spiegel&&!SES.spiegelLater) SES.spiegelLater=it; Q.spiegel=null; SES.spiegelNa=SES.res.length+3;   // na drie fouten geen spiegelvraag (even moeilijk), die komt later; eerst echt iets makkelijkers (2e controle 1-1-2027)
      fb.insertAdjacentHTML('beforeend',`<p class="noodrem">Drie keer fout op rij. Dat is niet erg.${mk?' Nu eerst iets makkelijkers.':' Lees de uitleg nog eens rustig.'}</p>`);
      kn.innerHTML=`<button class="knop" onclick="naVraag()">${mk?'Verder met iets makkelijkers →':'Volgende →'}</button> <button class="knop zacht" onclick="SES.klaarVoorNu=true;eindeSessie()">Klaar voor nu</button>` }
  }
  // uitgestelde spiegelvraag: na een vraag met een andere vorm alsnog aanbieden (keuring 16)
  if(SES&&SES.soort==='oefen'&&SES.spiegelLater&&SES.spiegelLater!==it&&!(SES.spiegelNa&&SES.res.length<SES.spiegelNa)&&it.vorm!=='mc'&&!kn.querySelector('.spiegelknop')&&!/naarSpiegel/.test(kn.innerHTML)){ const oud=SES.spiegelLater; SES.spiegelLater=null;
    let sp2=null; for(let p=0;p<5&&!sp2;p++){ let x=null; try{ x=spiegelVan(oud) }catch(e){} if(x&&!rondeTweeling(x)) sp2=x }
    if(sp2){ Q.spiegel=sp2; Q.spiegelVan=oud; kn.insertAdjacentHTML('afterbegin',`<button class="knop zacht spiegelknop" onclick="naarSpiegel()">Spiegelvraag van daarnet →</button> `) } }
  try{ meldKnop(it,res) }catch(e){}
  try{ woordenMarkeren(fb) }catch(e){}
  fb.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function naarSpiegel(){ const vorig=Q.spiegelVan||Q.it; const sp=Q.spiegel||afgewisseld(spiegelVan(vorig)); vormGetoond(sp); if(SES&&SES.soort==='oefen'){ (SES.tw=SES.tw||[]).push(tweelingSleutels(sp)); if(SES.tw.length>RONDE_TW) SES.tw.shift() } Q={it:sp,keuze:null,klaar:false,vorigeFout:vorig.key}; go('quiz') }
function naVraag(){
  SES.i=SES.res.length;
  if(checkVastgelopen()) melding('Dit gaat nog lastig. Bij een paar onderdelen krijg je weer eerst een uitgewerkt voorbeeld.',5000);
  if(checkNiveauOmlaag()){ S.omlaagMelding=true; bewaar(); melding('We gaan een niveau terug om de basis sterker te maken.',5000); return go('home') }
  volgendeItem();
}
function eindeSessie(){
  if(SES&&SES.soort==='oefen'&&!SES.res.length&&!SES.slimTot&&SES.ctx&&['herhaal','fouten'].includes(SES.ctx.modus)){ oefenActief=false; melding('Er is nu niets om te herhalen. Goed bezig!',4000); return go('home') }   // Herhaal nu met niets te herhalen: nooit "0 van de 0 goed" (2e controle 1-1-2027)
  oefenActief=false; planSync(800,true); try{ opdrachtBijwerken() }catch(e){}
  if(SES.klaarVoorNu) return go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><div class="groot">🌱</div><h2 style="margin-top:0">Goed dat je het probeerde</h2><p class="zacht">Je fouten komen later terug, met uitleg. Dan lukt het vaak beter.</p><div class="voet" style="justify-content:center"><button class="knop" onclick="go('home')">Klaar</button></div></div></div>`});   // stoppen via de rem: rust, geen cijfer en geen nieuwe ronde (tegencontrole 31, expert-gedrag:2)
  const g=SES.res.filter(x=>x).length, n=SES.res.length; const niv=SES.ctx.niv;
  const nu=DOMEINEN.map(d=>domB(niv,d.id));
  const rijen=DOMEINEN.map((d,i)=>{ const v=SES.start.b[i], w=nu[i]; return w!==v?`<div class="minirij"><span>${d.kort}</span>${balk(w,d.k)}<b>${w}%</b><small class="${w>v?'plus':'min'}">${w>v?'+':''}${w-v}</small></div>`:'' }).join('');
  const open=toetsOpen(S.niv);
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><div class="groot">${g/n>=.8?'🚀':g/n>=.5?'💪':'🧠'}</div><h2 style="margin-top:0">${g} van de ${n} goed</h2>
    <p class="zacht">${g/n>=.8?'Sterk gewerkt!':g/n>=.5?'Goed bezig. De fouten komen later terug in je foutenbank.':'Lastige ronde. Juist hiervan leer je het meest: je fouten komen terug met uitleg.'}</p>
    ${SES.alGehad?'<p class="zacht">Je hebt alle vragen van dit onderdeel gehad. Kies een ander onderdeel of oefen later nog eens.</p>':''}
    ${rijen?`<div style="text-align:left;margin:18px 0">${rijen}</div>`:''}
    ${ditKunJeNuHtml()}
    ${(()=>{ const t=new Date(); t.setHours(0,0,0,0); const h=Object.values(S.fb||{}).filter(f=>f.opgelost&&f.opgelostOp>=+t).length; return h?`<p class="zacht">🌱 Vandaag ${h===1?'1 fout':h+' fouten'} hersteld.</p>`:'' })()}
    ${S.plaatsVoorstel===S.niv+1&&!open&&!lagerNiv()&&S.niv<nivMax()?`<div class="kaart melden"><b>Dit gaat heel goed!</b> Je had bijna alles goed. Wil je naar Niveau ${S.niv+1}?<div class="voet" style="justify-content:center"><button class="knop zacht" onclick="plaatsNee()">Nee, hier blijven</button><button class="knop" onclick="plaatsOmhoog()">Ja, naar Niveau ${S.niv+1}</button></div></div>`:''}
    ${open&&!lagerNiv()?`<div class="kaart melden"><b>Alle domeinen staan op 80% of meer.</b> Je mag de niveautoets van Niveau ${S.niv} maken.</div>`:''}
    <div class="voet" style="justify-content:center"><button class="knop zacht" onclick="go('home')">Naar dashboard</button>${open&&!lagerNiv()?`<button class="knop" onclick="go('toetsIntro',{niv:${S.niv}})">Naar de niveautoets</button>`:`<button class="knop" onclick="startOefen(SES.ctx)">Nog een ronde${lagerNiv()?' op Niveau '+SES.ctx.niv:''}</button>`}</div></div></div>`});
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
  onthoudBegin(it); verwerk(it,res); if(!it.tussen){ SES.res.push(res.goed); SES.foutRij=res.goed?0:(SES.foutRij||0)+1 } SES.recent.push(it.ld);
  $('#qknoppen').innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`;
}
function kiesV3(j,x){ Q.v3k=Q.v3k||{}; Q.v3k[j]=x; $$(`.segment[data-j="${j}"] button`).forEach(b=>b.classList.toggle('kies',+b.dataset.x===x)) }

// ---------- opstart ----------
function start(){
  laad();
  // gratis instaptoets (opnapp.js): een Gast-toestand op dit apparaat mag de gewone site niet overnemen
  try { const metTest=/[?&]test=1/.test(location.search);
    if(S&&S.opnTest&&!metTest){ OPN_TEST=false; try{ sessionStorage.removeItem('opn-test') }catch(e){} S=null; return go(location.hash==='#inloggen'?'inloggen':'welkom') }   // Uitleg: de voorpagina
    if(S&&S.opnTest&&metTest&&!S.niv){ S=null; try{ localStorage.removeItem(KEY); localStorage.removeItem(KEY+'-reserve') }catch(e){} }   // opnieuw: weer groep of klas kiezen
  }catch(e){}
  hulpstandToepassen();
  if(location.hash==='#docent') return go('docentLogin');
  if(gezinOpstart()) return;
  if(location.hash==='#installeren') return go('installeren');
  if(location.hash==='#opstap') return go('opstap');   // Op stap: stadsopdrachten voor ouders, zonder account
  if(location.hash==='#school') window.VP_SCHOOLINLOG=true;
  if(!S||!S.naam) return go(location.hash==='#inloggen'||location.hash==='#school'?'inloggen':'welkom');
  // één keer kiezen in de app: de groep uit de app wint van een oude groep in dit vak (alleen de groep, nooit het niveau).
  // Bij een gekoppeld account (ouder, school of pilot) blijft de groep van de server leidend.
  if(S&&S.klas&&!S.gezin&&!S.school&&!S.pilot&&!S.srv&&klasVanApp()&&S.klas!==klasVanApp()){ S.klas=klasVanApp(); bewaar() }
  if(!KLASSEN.includes(S.klas)) return go('klasKiezen');
  if(!S.niv) return go('instapIntro');
  go('home'); planSync(1500); setTimeout(()=>{ try{ haalSjablonen() }catch(e){} },2500); setTimeout(()=>{ try{ filmsLaden() }catch(e){} },1200);
}

// Rustige modus (dyslexie, prikkelgevoelig): meer ruimte, rustiger beeld, geen bewegingen, 50% extra tijd bij oefentoetsen.
function zetRustig(aan){ S.rustig=aan; bewaar(false); hulpstandToepassen(); melding(aan?'Rustige modus staat aan.':'Rustige modus staat uit.'); if(scherm==='account') go('account') }
// ---------- verbetervraag: kiezen uit drie (27-12) ----------
// Na twee foute verbeteringen kiest het kind uit drie: de goede verbetering, het foute stuk zelf en een goede verbetering uit een andere
// vraag van hetzelfde leerdoel (die hier niet past). Zo blijft het een denkvraag, zonder dat het kind op de formulering vastloopt.
// Het telt als fout (de eerste poging telt); daarna de gewone feedback met het goede antwoord en een spiegelvraag.
function sabKiesDrie(it,res){
  Q.sabKeuze=true; const sb=it.sab, kaal=t=>zonderHtml(String(t||'')).trim(), juist=kaal(sb.juist), fout=kaal(sb.stuk?sb.stuk.fout:sb.fw);
  /* keuring 16 K1 (27-12): een derde keuze ook uit andere leerdoelen met een verbetervraag, eerst uit hetzelfde onderwerp.
     Verschillen het goede en het foute antwoord alleen in hoofdletters (saturday/Saturday), dan hoofdlettergevoelig vergelijken. */
  const sleutel=normTekst(juist,{})===normTekst(fout,{})?(x=>String(x).trim()):(x=>normTekst(x,{})), alts=new Set((sb.alt||[]).map(x=>normTekst(kaal(x),{}))), eigen=sabEigen(sb), soort=x=>/^tijdvak\s*\d/i.test(x), kan=j=>j&&j.split(' ').length<=6&&soort(j)===soort(juist)&&sleutel(j)!==sleutel(juist)&&sleutel(j)!==sleutel(fout)&&normTekst(j,{})!==normTekst(juist,{})&&!alts.has(normTekst(j,{}));
  // bij een eigen vraag (bijv. tijdvak) is de foute zin zelf geen keuze: dan twee andere antwoorden (keuring 16 r2, Gesch K1)
  const andere=[]; let ander=''; const romp=String(it.ld).replace(/[.\-_]?[^.\-_]*$/,''), lds=[it.ld].concat(Object.keys(LD).filter(k=>k!==it.ld&&LD[k].sab).sort((a,b)=>b.startsWith(romp)-a.startsWith(romp)));
  for(const ld of lds.slice(0,25)){ for(let n=1;n<(ld===it.ld?12:3)&&!ander;n++){ try{ const x=maakItem(ld,{vorm:'sab',trede:3,seed:it.seed+n*7919}); const j=x.sab&&kaal(x.sab.juist); if(kan(j)&&!andere.some(y=>sleutel(y)===sleutel(j))){ andere.push(j); if(andere.length>=(eigen?2:1)) ander=j } }catch(e){} } if(ander) break }
  const opties=it.r.shuffle((eigen?[juist].concat(andere):[juist,fout,andere[0]]).filter((x,i,l)=>x&&l.findIndex(y=>sleutel(y)===sleutel(x))===i));
  $$('#qbody input,#qbody select,#qbody textarea').forEach(x=>x.disabled=true);
  $('#qfb').innerHTML=`<div class="fb hint" role="status"><b>Nog niet goed. Kies ${sabEigen(sb)?'het goede antwoord':'de goede verbetering'} voor zin ${sb.fout+1}:</b><div class="sabkies">${opties.map((o,i)=>`<button type="button" class="optie" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>`;
  $('#qknoppen').innerHTML='';
  $$('.sabkies>.optie').forEach(b=>b.addEventListener('click',()=>{ if(Q.sabGekozen) return; Q.sabGekozen=true; const o=opties[+b.dataset.i], goed=o===juist;
    $$('.sabkies>.optie').forEach((x,i)=>{ x.disabled=true; if(opties[i]===juist) x.classList.add('goed'); else if(x===b) x.classList.add('fout') });
    Q.sabKozenGoed=goed;   // keuring 16 K2: na een goede keuze geen 'Nog niet goed' of 'klopt nog niet'
    res.fb=goed?`Deze vraag komt later terug. ${sb.uitleg||''}`:`Dat is niet ${sabEigen(sb)?'het goede antwoord':'de goede verbetering'}. ${sabEigen(sb)?'Het goede antwoord':'De goede verbetering'} is <b>${esc(juist)}</b>. ${sb.uitleg||''}`;
    setTimeout(()=>indienenRest(it,res),goed?700:1100) })) }
// Zeker en Twijfel (Sander 28-12): bij de allereerste vraag met deze knoppen staat één keer de uitleg erbij. Daarna hoort het kind hem bij voorlezen.
function twijfelUitleg(it){ if(it.vorm==='faded1'||it.vorm==='v3'||S.twijfelUitleg) return '';
  // pas onthouden als de knoppen echt in beeld staan; anders de uitleg weer weghalen (keuring 16)
  setTimeout(()=>{ const g=document.querySelector('.gokknop'); if(g&&g.offsetParent!==null){ S.twijfelUitleg=1; try{ bewaar() }catch(e){} } else { const p=document.querySelector('.twijfeluitleg'); if(p) p.remove() } },60);
  return '<p class="zacht klein nietlezen nietvoorlezen twijfeluitleg" style="margin-top:12px">Weet je het niet zeker? Kies dan <b>? Twijfel</b>.</p>' }
// alleen bij de eerste 3 vragen van een ronde, anders wordt het voorlezen lang en saai (keuring 16)
function twijfelVoorlees(){ return document.querySelector('.gokknop:not([disabled])')&&typeof SES!=='undefined'&&SES&&(SES.i||0)<3?' Weet je het niet zeker? Kies dan Twijfel.':'' }
// Invulvak in beeld houden als het schermtoetsenbord opent (melding Engels 28-12)
document.addEventListener('focusin',e=>{ const t=e.target; if(!t||!t.matches||!t.matches('#qbody input, #qbody textarea')) return;
  setTimeout(()=>{ try{ t.scrollIntoView({block:'center',behavior:'smooth'}) }catch(x){} },350) });
