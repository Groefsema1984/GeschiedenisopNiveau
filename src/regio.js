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
// eigen keuze alleen op dit apparaat, in een eigen sleutel buiten de voortgang (die gaat bij een thuisaccount naar de server)
// (kwaliteitscontrole 1-1, expert-ict). Een oude keuze in S.regio wordt één keer verhuisd.
const REGIO_SLEUTEL='gesniveau-regio';
function regioEigen(){ try{ if(S&&S.regio){ if(REGIO[S.regio]) localStorage.setItem(REGIO_SLEUTEL,S.regio); delete S.regio; try{ bewaar(false) }catch(e){} } return localStorage.getItem(REGIO_SLEUTEL)||'' }catch(e){ return '' } }
function zetRegioEigen(id){ try{ localStorage.setItem(REGIO_SLEUTEL,id) }catch(e){} if(S&&S.regio) delete S.regio }
const regioNu = () => regioSchool()||((r=>r&&REGIO[r]?r:'')(regioEigen()));
const leeftijdNu = () => (S&&S.klas)?leeftijdVanKlas(S.klas):(opstapStaat().lt||'c');
const lesVoor = (c,lt) => ['a','b'].includes(lt)?c.les.jong:c.les.oud;
const doeVoor = (c,lt) => c.doe.filter(([l])=>l.includes(lt)).map(x=>x[1]);
// ---------- regiobestanden pas laden als ze nodig zijn ----------
// De regiocanons staan niet in de app-bundel maar in regio/<naam>.<hash>.js (zie src/build.py). regioKlaar(rid) zegt of de
// vensters van die regio er zijn; zo niet, dan start het laden en tekent het scherm zich opnieuw zodra ze er zijn.
const REGIO_GELADEN = {}, REGIO_BEZIG = {};
const REGIO_MISLUKT = {};
// na het laden: regiobestanden ook in de cache van de service worker zetten (die is bij het eerste bezoek nog niet actief)
function regioCacheNa(){
  if(!('serviceWorker' in navigator)) return;
  const f=()=>Object.keys(REGIO_GELADEN).forEach(b=>fetch(b).catch(()=>{}));
  if(navigator.serviceWorker.controller) f(); else navigator.serviceWorker.addEventListener('controllerchange',f,{once:true});
}
function regioLaad(rid){
  if(!rid||!REGIO[rid]||typeof REGIO_LAAD==='undefined'||!REGIO_LAAD[rid]) return Promise.resolve(false);
  const best=REGIO_LAAD[rid][0]; if(REGIO_GELADEN[best]||REGIO_MISLUKT[best]) return Promise.resolve(false);   // mislukt: pas opnieuw na "Probeer opnieuw" (anders een eindeloze lus)
  if(REGIO_BEZIG[best]) return REGIO_BEZIG[best];
  return REGIO_BEZIG[best]=new Promise(ok=>{ const s=document.createElement('script'); s.src=best; s.async=true;
    s.onload=()=>{ REGIO_GELADEN[best]=true; delete REGIO_BEZIG[best]; delete REGIO_MISLUKT[best];
      Object.keys(REGIO_LAAD).filter(id=>REGIO_LAAD[id][0]===best&&REGIO[id]).forEach(id=>REGIO[id].uitgewerkt.forEach(c=>{ if(!LD[regioLdId(REGIO[id],c.nr)]) regioVensterLD(REGIO[id],c) }));
      regioCacheNa();
      if(typeof scherm!=='undefined'&&REGIO_NA_LADEN.includes(scherm)) go(scherm,param);   // tellingen (herhalen, foutenbank) bijwerken
      ok(true) };
    s.onerror=()=>{ delete REGIO_BEZIG[best]; REGIO_MISLUKT[best]=true; s.remove();
      if(typeof scherm!=='undefined'&&REGIO_SCHERMEN.includes(scherm)) go(scherm,param);   // toon de melding met "Probeer opnieuw"
      ok(false) };
    document.head.appendChild(s) });
}
// regio's die het kind nodig heeft: de eigen regio, plus regio's uit de foutenbank en uit herhalen
function regioLaadEigen(){
  const ids=new Set(), nu=regioNu(); if(nu) ids.add(nu);
  [S.fb||{},S.ld||{}].forEach(o=>Object.keys(o).forEach(k=>{ if(!k.startsWith('G.')) return; const d=k.split('.')[1], r=REGIOS.find(x=>x.id.split('/')[1]===d); if(r) ids.add(r.id) }));
  ids.forEach(id=>regioLaad(id));
}
const REGIO_SCHERMEN = ['home','regio','regioVenster','regioKant','werkblad','regioDocent','opstap','opstapVenster','tijdvak'];
const REGIO_NA_LADEN = ['home','planning'];
let REGIO_FOUT = false;
function regioKlaar(rid){
  if(!rid||!REGIO[rid]||typeof REGIO_LAAD==='undefined'||!REGIO_LAAD[rid]||REGIO_GELADEN[REGIO_LAAD[rid][0]]) return true;
  REGIO_FOUT=!!REGIO_MISLUKT[REGIO_LAAD[rid][0]];
  if(REGIO_FOUT) return false;   // niet steeds opnieuw proberen: het kind kiest zelf "Probeer opnieuw"
  const was=scherm; regioLaad(rid).then(n=>{ if(n&&scherm===was&&REGIO_SCHERMEN.includes(scherm)) go(scherm,param) });
  return false;
}
function regioOpnieuw(){ Object.keys(REGIO_MISLUKT).forEach(b=>delete REGIO_MISLUKT[b]); REGIO_FOUT=false; go(scherm,param) }
const regioLaadHtml = () => REGIO_FOUT
  ? `<div class="kaart"><p>Dit deel van de app kon niet laden. Misschien is er geen internet.</p><button class="knop" onclick="regioOpnieuw()">Probeer opnieuw</button></div>`
  : `<div class="kaart"><p class="zacht">Even laden…</p></div>`;
const vensterVan = (rid,nr) => (REGIO[rid]?REGIO[rid].uitgewerkt:[]).find(c=>c.nr===+nr);
const regioLink = (r,nr,tekst) => `<a href="${esc(regioUrl(r,nr))}" target="_blank" rel="noopener">${esc(tekst||'Lees dit venster op '+regioSite(r,nr))}</a>`;
const bronRegel = (r,c) => `<p class="klein zacht bronregel">Bron: ${esc(r.naam)}, venster ${c.nr} “${esc(c.titel)}”, ${regioLink(r,c.nr,regioSite(r,c.nr))}. Les, vragen en opdrachten zijn eigen teksten van Op Niveau.</p>`;
const leeftijdKeuze = (lt,fn) => `<div class="nivkeuze lkeuze" role="group" aria-label="Leeftijd">${LEEFTIJDEN.map(x=>`<button class="${x.id===lt?'aan':''}" onclick="${fn}('${x.id}')">${esc(x.kort)}</button>`).join('')}</div>`;

// ---------- regio kiezen (provincie, dan canon) ----------
function regioKiezerHtml(doel,gekozen){
  const prov=[...new Set(REGIOS.map(r=>r.provincie))];
  return `<label class="klein" for="rgProv">Provincie</label><select id="rgProv" onchange="regioProvGekozen('${doel}')"><option value="">Kies een provincie</option>${prov.map(p=>`<option ${gekozen&&REGIO[gekozen].provincie===p?'selected':''}>${esc(p)}</option>`).join('')}</select>
    <div id="rgCanons">${gekozen?regioCanonsHtml(REGIO[gekozen].provincie,doel,gekozen):''}</div>`;
}
function regioCanonsHtml(p,doel,gekozen){
  const rs=REGIOS.filter(r=>r.provincie===p).sort((a,b)=>(regioN(b)-regioN(a))||a.naam.localeCompare(b.naam,'nl'));
  return `<label class="klein" for="rgCanon">Regiocanon</label><select id="rgCanon">${rs.map(r=>`<option value="${esc(r.id)}" ${r.id===gekozen?'selected':''}>${esc(r.naam)}${regioN(r)?' ✓ met lessen':''}</option>`).join('')}</select>
    <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="regioOpslaan('${doel}')">Kiezen</button></div>`;
}
function regioProvGekozen(doel){ const p=$('#rgProv').value; $('#rgCanons').innerHTML=p?regioCanonsHtml(p,doel,''):'' }
function regioOpslaan(doel){
  const id=$('#rgCanon')&&$('#rgCanon').value; if(!REGIO[id]) return melding('Kies een regiocanon.');
  if(doel==='docent') return klasRegio(DOC.klas,id);
  zetRegioEigen(id); bewaar(); go('regio');
}

// ---------- leerling: Mijn regio ----------
SCHERMEN.regio=function(p={}){
  const rid=regioNu(), r=REGIO[rid], school=!!regioSchool();
  if(r&&!p.kies&&!regioKlaar(rid)) return `<div class="wrap smal">${regioLaadHtml()}</div>`;
  const kop=`<section class="foto paginakop regiokop" style="border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="display:block;margin-top:10px">Mijn regio${r?' · '+esc(r.provincie):''}</span><h1>📍 ${r?esc(r.naam):'Kies je regio'}</h1></div></section>`;
  if(!r||p.kies) return `${kop}<div class="wrap smal"><div class="kaart"><p>Naast de Canon van Nederland heeft bijna elke streek een eigen canon: de geschiedenis van jouw eigen omgeving. Kies de regio waar je woont of naar school gaat.</p>${regioKiezerHtml('leerling',rid)}</div></div>${VOET()}`;
  const st=c=>{ const x=ldS(regioLdId(r,c.nr)); return x.b>=DREMPEL?'af':x.n?'bezig':'nog' };
  const kaart=c=>{ const x=ldS(regioLdId(r,c.nr)); return `<div class="tlvenster ${st(c)}"><span class="vnr">${c.nr}</span><div><b>${esc(c.titel)}</b><small>${esc(c.periode)} · tijdvak ${c.tv}${x.n?` · ${Math.round(x.b)}%`:''}</small><p>${esc(Cap(c.kern))}</p></div>
      <button class="knop zacht klein" onclick="go('regioVenster',{regio:'${r.id}',nr:${c.nr}})">Bekijk</button></div>` };
  const af=r.uitgewerkt.filter(c=>st(c)==='af').length, uitNrs=new Set(r.uitgewerkt.map(c=>c.nr));
  const overig=r.vensters.filter(v=>!uitNrs.has(v.nr));
  return `${kop}<div class="wrap smal">
    <div class="kaart">${r.intro?`<p>${esc(r.intro)}</p>`:''}
     ${r.uitgewerkt.length?`<p class="klein zacht">${af} van ${r.uitgewerkt.length} vensters beheerst.</p><button class="knop vol" onclick="startOefen({modus:'regio',regio:'${r.id}'})">Oefen mijn regio</button>`:`<p>Voor deze regio maken we de lessen nog. Je kunt de vensters wel al lezen op ${regioLink(r,null,'canonvannederland.nl')}.</p>`}
     <p class="klein zacht" style="margin-top:12px">${school?'Je school heeft deze regio gekozen.':`<a href="#" onclick="go('regio',{kies:1});return false">Andere regio kiezen</a>`}</p></div>
    ${r.uitgewerkt.length?kantenRijHtml(r):''}
    ${r.uitgewerkt.length?`<h2 class="sectie">Vensters met les en opdrachten (${r.uitgewerkt.length})</h2><div class="tlvensterlijst">${r.uitgewerkt.slice().sort((a,b)=>a.j-b.j).map(kaart).join('')}</div>`:''}
    ${overig.length?`<h2 class="sectie">Meer vensters uit deze canon</h2><div class="kaart"><ul class="regiolijst">${overig.map(v=>`<li><span class="zacht klein">${esc(v.periode)}</span> ${regioLink(r,v.nr,v.titel)}</li>`).join('')}</ul><p class="klein zacht">Deze vensters staan op ${esc(regioSite(r,overig[0].nr))}. Lessen en opdrachten volgen.</p></div>`:''}
  </div>${VOET()}`;
};
// ---------- je regio van vier kanten (M&M po 25C, vo 24C) ----------
const kantVensters = (r,k) => r.uitgewerkt.filter(c=>regioKanten(c,r.id).includes(k)).sort((a,b)=>a.j-b.j);
const kantenRijHtml = r => `<h2 class="sectie">Je regio van vier kanten</h2><div class="kantenrij">${KANTEN.map(k=>`<button class="kantknop" onclick="go('regioKant',{regio:'${r.id}',kant:'${k.id}'})"><span class="kantic" aria-hidden="true">${k.ic}</span><b>${esc(k.naam)}</b><small>${esc(k.vraag)}</small><small class="zacht">${kantVensters(r,k.id).length} vensters</small></button>`).join('')}</div>`;
SCHERMEN.regioKant=function(p){
  if(!regioKlaar(p.regio)) return `<div class="wrap smal">${regioLaadHtml()}</div>`;
  const r=REGIO[p.regio], k=KANT(p.kant); if(!r||!k) return SCHERMEN.regio();
  const lt=p.lt||leeftijdNu(), jong=['a','b'].includes(lt), vs=kantVensters(r,k.id);
  const topo=k.id==='land'&&TOPO_OMGEVING_LIVE&&topoOmgevingUrl(r);
  const venster=c=>`<div class="tlvenster"><span class="vnr">${c.nr}</span><div><b>${esc(c.titel)}</b><small>${esc(c.periode)}</small><p>${esc(Cap(c.kern))}</p></div><button class="knop zacht klein" onclick="go('regioVenster',{regio:'${r.id}',nr:${c.nr}})">Bekijk</button></div>`;
  return `<section class="foto paginakop regiokop noprint" style="border-radius:0;min-height:200px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('regio')">← ${esc(r.naam)}</button>
     <span class="eyebrow" style="display:block;margin-top:10px">Je regio van vier kanten</span><h1>${k.ic} ${esc(k.naam)}: ${esc(k.vraag)}</h1></div></section>
   <div class="wrap smal">
    <div class="kaart"><p>${esc(k.uitleg)}</p>${leeftijdKeuze(lt,`kantLeeftijd`)}
     <h3 class="kaartkop">Kijk om je heen</h3><ol class="doelijst">${(jong?k.jong:k.oud).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
     <p class="klein zacht">Praat erover in de klas of thuis. Er is geen fout antwoord. Je hoeft niets in te vullen.</p>
     <div class="voet noprint" style="justify-content:flex-start">${vs.length>=3?`<button class="knop" onclick="startOefen({modus:'regio',regio:'${r.id}',kant:'${k.id}'})">Oefen deze kant</button>`:''}<button class="knop zacht" onclick="window.print()">🖨 Print de kijkvragen</button></div>
     ${topo?`<p class="klein noprint">Meer over landschap, wonen en werken in ${esc(topoProvincieNaam(r))}: ${(typeof alsApp==='function'&&alsApp())?'oefen in Topo op Niveau de set over deze provincie':`<a href="${esc(topo)}" target="_blank" rel="noopener">Topo op Niveau</a>`}.</p>`:''}</div>
    ${vs.length?`<h2 class="sectie">Vensters die hierbij passen (${vs.length})</h2><div class="tlvensterlijst">${vs.map(venster).join('')}</div>`
      :`<div class="kaart"><p class="klein zacht">In deze regiocanon gaat geen venster vooral over deze kant. De kijkvragen kun je wel doen.</p></div>`}
    <div class="kaart noprint"><p class="klein"><b>Andere kanten:</b></p><div class="voet" style="justify-content:flex-start;flex-wrap:wrap">${KANTEN.filter(x=>x.id!==k.id).map(x=>`<button class="knop zacht klein" onclick="go('regioKant',{regio:'${r.id}',kant:'${x.id}'})">${x.ic} ${esc(x.naam)}</button>`).join('')}</div></div>
   </div>${VOET()}`;
};
function kantLeeftijd(lt){ go('regioKant',Object.assign({},param,{lt})) }
SCHERMEN.regioVenster=function(p){
  if(!regioKlaar(p.regio)) return `<div class="wrap smal">${regioLaadHtml()}</div>`;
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

// ---------- afwisselen: nooit meer dan twee meerkeuzevragen op rij ----------
// Tijdvraag: welk van twee vensters uit dezelfde canon was eerder? Alleen met een duidelijk verschil in jaar.
const tijdPartners = (r,c,n,seed) => { const rg=RNG(seed), ander=r.uitgewerkt.filter(x=>x.nr!==c.nr&&Math.abs(x.j-c.j)>=25), gekozen=[];
  for(const x of rg.shuffle(ander.slice())){ if(gekozen.every(y=>Math.abs(y.j-x.j)>=25)) gekozen.push(x); if(gekozen.length>=n) break }
  return gekozen.length>=n?gekozen:null };
const tijdVraagHtml = (r,c,i,lt) => { const pr=tijdPartners(r,c,1,c.nr*7+lt.charCodeAt(0)); if(!pr) return '';
  const d=pr[0], eerst=c.j<d.j?c:d, r2=RNG(c.nr*13+d.nr);
  return `<div class="osvraag ostijd" data-i="${i}"><p><b>${i+1}.</b> Wat gebeurde eerder?</p><div class="osopties">${r2.shuffle([c,d]).map(x=>`<button class="optie" data-goed="${x===eerst?1:0}" onclick="opstapAntwoord(this)">${esc(x.titel)}</button>`).join('')}</div><p class="osuitleg klein" hidden>${esc(c.titel)}: ${esc(c.periode)}. ${esc(d.titel)}: ${esc(d.periode)}.</p></div>` };
const openVraagHtml = (c,i) => `<div class="osopen" data-i="${i}"><p><b>${i+1}.</b> ${esc(c.open[0])}</p><p class="klein zacht">Bespreek het samen. Er is geen fout antwoord.</p><button class="knop zacht klein" onclick="this.nextElementSibling.hidden=false;this.remove()">Tip</button><p class="klein" hidden>Denk aan: ${esc(c.open.slice(1).join(', '))}.</p></div>`;

// ---------- werkblad op papier (leerling, ouder of leerkracht) ----------
// wie: 'leerling' (zonder antwoorden), 'ouder' (antwoorden onderaan), 'docent' (lesbrief: voorbereiden, uitje, verwerken en antwoorden)
SCHERMEN.werkblad=function(p){
  if(!regioKlaar(p.regio)) return `<div class="wrap smal">${regioLaadHtml()}</div>`;
  const r=REGIO[p.regio], c=vensterVan(p.regio,p.nr); if(!c) return SCHERMEN.regio();
  const lt=p.lt||'c', L=LEEFTIJDEN.find(x=>x.id===lt), wie=p.wie||'leerling', jong=['a','b'].includes(lt);
  const vragen=(jong?jongVragen(c):c.vragen.map(lijstMC)).slice(0,2);   // kc31b: jong alleen vragen waarvan het antwoord in de makkelijke les staat
  const terug=wie==='leerling'?`go('regioVenster',{regio:'${r.id}',nr:${c.nr}})`:wie==='docent'?`go('regioDocent')`:`go('opstapVenster',{regio:'${r.id}',nr:${c.nr}})`;
  const r2=RNG(c.nr*31+lt.charCodeAt(0)), opties=q=>r2.shuffle([q.goed].concat(q.fout));
  const lijnen=n=>`<div class="wblijnen">${'<i></i>'.repeat(n)}</div>`;
  const volg=jong?null:tijdPartners(r,c,2,c.nr*19+lt.charCodeAt(0)), rij=volg?RNG(c.nr*23).shuffle([c].concat(volg)):[], letters='ABC';
  const volgGoed=rij.slice().sort((a,b)=>a.j-b.j).map(x=>letters[rij.indexOf(x)]).join(' – ');
  const volgHtml=volg?`<li><p>Zet in de goede volgorde. Schrijf de letters op, van vroeg naar laat.</p><ul class="wbkeuze wbvolgorde">${rij.map((x,i)=>`<li>${letters[i]}. ${esc(x.titel)}</li>`).join('')}</ul>${lijnen(1)}</li>`:'';
  const antwoorden=`<div class="wbantw"><h3>Antwoorden</h3><ol>${vragen.map(q=>`<li>${esc(q.goed)}</li>`).join('')}${volg?`<li>${esc(volgGoed)} (${rij.slice().sort((a,b)=>a.j-b.j).map(x=>esc(x.periode)).join(', ')})</li>`:''}<li>${esc(c.open.slice(1).join(', '))}</li></ol></div>`;
  return `<div class="wrap smal werkblad"><div class="noprint top"><button class="terug" onclick="${terug}">← Terug</button><button class="knop" onclick="window.print()">🖨 Printen</button></div>
   <div class="wbkop"><span>Geschiedenis op Niveau · ${esc(r.naam)}</span><span>${esc(L.kort)} (${esc(L.groep)})</span></div>
   <h1>${esc(c.titel)}</h1><p class="klein zacht">Venster ${c.nr} · ${esc(c.periode)} · tijdvak ${c.tv}: ${esc(TV(c.tv).naam)}</p>
   ${wie==='docent'?`<div class="wbblok"><h3>Voor de leerkracht</h3><p><b>Voorbereiden in de klas:</b> ${esc(c.klas.voor)}</p><p><b>Het uitje:</b> ${esc(c.plek.naam)}. ${esc(c.plek.waar)}. ${esc(c.plek.let)}</p><p><b>Terug in de klas:</b> ${esc(c.klas.na)}</p></div>`:''}
   <div class="wbblok"><h3>Lees</h3><p>${esc(lesVoor(c,lt))}</p></div>
   <div class="wbblok"><h3>Vragen</h3><ol>${vragen.map(q=>`<li><p>${q.vraag} <span class="zacht">Kruis het goede antwoord aan.</span></p><ul class="wbkeuze">${opties(q).map(o=>`<li>☐ ${esc(o)}</li>`).join('')}</ul></li>`).join('')}
     ${volgHtml}<li><p>${c.open[0]}</p>${lijnen(1)}</li></ol></div>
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
  if(r&&!p.kies&&!regioKlaar(inst.regio)) return kop+regioLaadHtml()+'</div>';
  if(!r||p.kies) return kop+`<div class="kaart"><p>Kies de regiocanon die bij uw school past. Al uw leerlingen in ${esc(klas)} zien dan dezelfde regio. Er wordt niets over leerlingen opgeslagen.</p>${regioKiezerHtml('docent',inst.regio)}</div></div>`;
  return kop+`<div class="kaart"><p><b>${esc(r.naam)}</b> (${esc(r.provincie)}) · <a href="#" onclick="go('regioDocent',{kies:1});return false">andere regio</a></p>
    ${r.uitgewerkt.length?`<p class="klein zacht">Per venster: een werkblad voor de leerlingen (niveau van ${esc(klas)}) en een lesbrief met het uitje en de antwoorden. De leerlingen oefenen in de app onder Mijn regio.</p>`:`<p>Voor deze regio maken we de lessen nog. De vensters staan op ${regioLink(r,null,'canonvannederland.nl')}.</p>`}</div>
    ${r.uitgewerkt.slice().sort((a,b)=>a.j-b.j).map(c=>`<div class="kaart rij"><div style="flex:1"><b>${esc(c.titel)}</b><br><small class="zacht">${esc(c.periode)} · uitje: ${esc(c.plek.naam)}</small></div>
      <button class="knop zacht klein" onclick="go('werkblad',{regio:'${r.id}',nr:${c.nr},lt:'${lt}',wie:'leerling'})">Werkblad</button><button class="knop zacht klein" onclick="go('werkblad',{regio:'${r.id}',nr:${c.nr},lt:'${lt}',wie:'docent'})">Lesbrief en uitje</button></div>`).join('')}</div>${VOET()}`;
};

// ---------- ouders: Op stap in de stad (zonder account) ----------
const opstapRegios = () => REGIOS.filter(r=>regioN(r));
function opstapLeeftijd(lt){ opstapBewaar({lt}); go(scherm,Object.assign({},param,{lt})) }
function opstapStad(id){ opstapBewaar({regio:id}); go('opstap') }
SCHERMEN.opstap=function(){
  const o=opstapStaat(); regioKlaar(o.regio); const rs=opstapRegios(), r=REGIO[o.regio]&&REGIO[o.regio].uitgewerkt.length?REGIO[o.regio]:null, lt=o.lt||'c';
  const terug=S&&S.naam?`<button class="terug" onclick="go('home')">← Dashboard</button>`:`<button class="terug" onclick="vpNaarVoorpagina()">← Geschiedenis op Niveau</button>`;
  return `<section class="foto paginakop regiokop" style="border-radius:0;min-height:220px"><div class="wrap" style="width:100%;padding-bottom:0">${terug}<span class="eyebrow" style="display:block;margin-top:10px">Op stap · voor ouders en kinderen</span><h1>📍 Beleef de geschiedenis van de stad</h1></div></section>
   <div class="wrap smal">
    <div class="kaart"><p>Kies een stad en de leeftijd van uw kind. Bij elke plek krijgt u een korte uitleg en vragen om samen te beantwoorden. Er zijn ook opdrachten om op de plek zelf te doen en een werkblad om te printen. U hebt geen account nodig en we bewaren niets over uw kind.</p>
     <h3 class="kaartkop">Stad</h3><div class="nivkeuze">${rs.map(x=>`<button class="${r&&x.id===r.id?'aan':''}" onclick="opstapStad('${x.id}')">${esc(x.kort||x.naam)}</button>`).join('')}</div>
     <p class="klein zacht">Meer steden volgen. De regiocanons van heel Nederland staan op ${regioLink({pad:'/nl/regiocanons'},null,'canonvannederland.nl')}.</p>
     <h3 class="kaartkop">Leeftijd</h3>${leeftijdKeuze(lt,'opstapLeeftijd')}</div>
    ${r?`<h2 class="sectie">${esc(r.kort||r.naam)}: ${r.uitgewerkt.length} plekken</h2><p class="klein zacht">Van oud naar nieuw. Kies er een paar uit voor een middag.</p><div class="tlvensterlijst">${r.uitgewerkt.slice().sort((a,b)=>a.j-b.j).map(c=>{ const k=(o.af||{})[r.id+'.'+c.nr]||0, n=doeVoor(c,lt).length;
      return `<div class="tlvenster ${k>=n?'af':k?'bezig':'nog'}"><span class="vnr">${c.nr}</span><div><b>${esc(c.plek.naam)}</b><small>${esc(c.titel)} · ${esc(c.periode)}${k?` · ${Math.min(k,n)} van ${n} opdrachten`:''}</small><p>${esc(c.plek.waar)}</p></div><button class="knop zacht klein" onclick="go('opstapVenster',{regio:'${r.id}',nr:${c.nr}})">Open</button></div>` }).join('')}</div>`:''}
   </div>${VOET()}`;
};
SCHERMEN.opstapVenster=function(p){
  if(!regioKlaar(p.regio)) return `<div class="wrap smal">${regioLaadHtml()}</div>`;
  const r=REGIO[p.regio], c=vensterVan(p.regio,p.nr); if(!c) return SCHERMEN.opstap();
  const o=opstapStaat(), lt=p.lt||o.lt||'c', doe=doeVoor(c,lt), sleutel=r.id+'.'+c.nr, gedaan=(o.vink||{})[sleutel]||[];
  const jong=['a','b'].includes(lt), mc=jong?jongVragen(c):c.vragen.map(lijstMC), r2=RNG(c.nr*17+lt.charCodeAt(0));
  const mcHtml=(q,i)=>`<div class="osvraag" data-i="${i}"><p><b>${i+1}.</b> ${q.vraag}</p><div class="osopties">${r2.shuffle([q.goed].concat(q.fout)).map(x=>`<button class="optie" data-goed="${x===q.goed?1:0}" onclick="opstapAntwoord(this)">${esc(x)}</button>`).join('')}</div><p class="osuitleg klein" hidden>${esc(q.uitleg||Cap(c.kern)+".")}</p></div>`;
  // volgorde: meerkeuze, tijdvraag, meerkeuze, open bespreekvraag (jong: meerkeuze en tijdvraag); nooit meer dan twee meerkeuze op rij
  const tijd=tijdVraagHtml(r,c,1,lt), blokken=jong?[mc[0]?mcHtml(mc[0],0):'',tijd||(mc[1]?mcHtml(mc[1],1):'')].filter(Boolean):(tijd?[mcHtml(mc[0],0),tijd,mcHtml(mc[1],2),openVraagHtml(c,3)]:[mcHtml(mc[0],0),mcHtml(mc[1],1),openVraagHtml(c,2)]);
  return `<section class="foto paginakop regiokop" style="border-radius:0;min-height:200px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('opstap')">← Alle plekken</button>
     <span class="eyebrow" style="display:block;margin-top:10px">${esc(c.titel)} · ${esc(c.periode)}</span><h1>${esc(c.plek.naam)}</h1></div></section>
   <div class="wrap smal">
    <div class="kaart">${leeftijdKeuze(lt,'opstapLeeftijd')}<p class="klein"><b>Waar:</b> ${esc(c.plek.waar)}</p><p class="klein zacht">${esc(c.plek.let)}</p></div>
    <div class="kaart"><h3 class="kaartkop">Lees samen</h3><p class="regioles">${esc(lesVoor(c,lt))}</p><button class="rmknop" onclick="opstapVoorlezen(this)">🔊 Lees voor</button></div>
    ${blokken.length?`<div class="kaart"><h3 class="kaartkop">Weet je het?</h3>${blokken.join('')}</div>`:''}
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
  const t=$('.regioles',b.closest('.kaart')); if(!t) return;
  if(AOEDE.bezig){ aoedeStop(); return }
  aoedeLees([{taal:'nl',t:t.textContent}],{aoedeTempo:.95});   // alleen Aoede, nooit de computerstem
}

// ---------- de regio in het scherm van een tijdvak ----------
function regioBijTijdvak(k){
  const r=REGIO[regioNu()]; if(!r||!regioKlaar(regioNu())) return '';
  const vs=r.uitgewerkt.filter(c=>c.tv===k); if(!vs.length) return '';
  return `<h2 class="sectie">In ${esc(r.kort||r.naam)}</h2><div class="tlvensterlijst">${vs.map(c=>`<div class="tlvenster"><span class="vnr">📍</span><div><b>${esc(c.titel)}</b><small>${esc(c.periode)}</small><p>${esc(Cap(c.kern))}</p></div><button class="knop zacht klein" onclick="go('regioVenster',{regio:'${r.id}',nr:${c.nr}})">Bekijk</button></div>`).join('')}</div>`;
}
// ---------- kaart op het dashboard ----------
function regioKaart(){
  const r=REGIO[regioNu()];
  if(r&&!regioKlaar(regioNu())) return `<div class="kaart regiokaart"><h3 class="kaartkop">📍 ${esc(r.naam)}</h3><p class="klein zacht">Even laden…</p></div>`;
  if(!r) return `<div class="kaart regiokaart"><h3 class="kaartkop">📍 Mijn regio</h3><p class="klein">Leer ook de geschiedenis van je eigen omgeving: kies je regiocanon.</p><button class="knop zacht klein" onclick="go('regio')">Kies je regio</button></div>`;
  const af=r.uitgewerkt.filter(c=>ldS(regioLdId(r,c.nr)).b>=DREMPEL).length;
  return `<div class="kaart regiokaart"><h3 class="kaartkop">📍 ${esc(r.naam)}</h3><p class="klein zacht">${r.uitgewerkt.length?`${af} van ${r.uitgewerkt.length} vensters beheerst`:'Lessen volgen nog'}</p><div class="voet" style="justify-content:flex-start"><button class="knop zacht klein" onclick="go('regio')">Bekijk mijn regio</button>${r.uitgewerkt.length?`<button class="knop zacht klein" onclick="startOefen({modus:'regio',regio:'${r.id}'})">Oefen</button>`:''}</div></div>`;
}
