// ===== Instaptoets (plaatsing) en formatieve taaltoets per niveau =====
const VAST = it => { const l=LD[it.ld]; if(!l.antw) return 'mc'; return !l.opties||Math.random()<.65?'open':'mc' };

// Vaste regel: nooit twee keer dezelfde vraag in één toets of meting. Dezelfde kenmerkende-aspectzin kan op twee niveaus
// voorkomen (bewuste herhaling); dan trekt de toets bij een herhaling een andere vraag (hooguit 15 pogingen).
// Een sjabloonvraag (zelfde vraagzin, andere opties of ander jaartal) telt niet als dubbel: de opties en het antwoord horen bij de sleutel.
// Elke vorm heeft zijn eigen vraagzin (24-12, melding thread 10): bij tik staat de echte vraag in it.tik, bij koppel en volgorde
// in kvraag en vvraag; it.vraag is daar de meerkeuzevraag van het leerdoel. De vorm hoort bij de sleutel, zodat een tikvraag
// niet met een meerkeuzevraag botst die er niets mee te maken heeft.
const vormVraag = it => it.vorm==='tik'?(it.tik?(w=>[it.tik.vraag,w.slice().sort().join(' '),[].concat(it.tik.goed||[]).map(i=>w[i]==null?String(i):w[i]).sort().join(' ')].join('|'))((it.tik.woorden||[]).map(String)):''):it.vorm==='koppel'?it.kvraag:it.vorm==='volgorde'?it.vvraag:it.vraag;
const itemSleutel = it => [['tik','koppel','volgorde'].includes(it.vorm)?it.vorm:'',vormVraag(it),it.tekst,it.sab&&it.sab.intro,it.vo&&it.vo.vraag,it.antw,(it.opties||[]).map(o=>o.t).sort().join('|')].map(x=>String(x||'').replace(/<[^>]+>/g,' ')).join(' ').toLowerCase().replace(/[^a-zà-ÿ0-9]+/g,' ').trim();
// tweelingvragen (12-12): ook dezelfde vraag in een andere vorm of met andere keuzes telt als dubbel (tweelingSleutel in adaptief.js)
const sleutelsVan = it => [itemSleutel(it)].concat(tweelingSleutels(it)).filter(Boolean);
// reserve: makers voor andere leerdoelen (zelfde domein en niveau). Een leerdoel met weinig eigen vragen (zoals beeldvragen
// op niveau 1) gaf na 15 pogingen soms toch een dubbele vraag; dan probeert de toets eerst een ander leerdoel.
function uniekItem(maak,gezien,reserve){ const nieuw=x=>!sleutelsVan(x).some(k=>gezien.has(k)); let it;
  for(let i=0;i<15;i++){ it=maak(); if(nieuw(it)) break }
  if(!nieuw(it)&&reserve) zoek: for(const m of reserve) for(let i=0;i<5;i++){ const x=m(); if(nieuw(x)){ it=x; break zoek } }
  sleutelsVan(it).forEach(k=>gezien.add(k)); return it }

// Zoals uniekItem, maar geeft null als er geen nieuwe vraag meer is (dan liever een extra vraag minder dan een tweeling; keuring 16 G1).
function uniekOfNiets(maak,gezien,reserve){ const voor=new Set(gezien); const it=uniekItem(maak,gezien,reserve); return sleutelsVan(it).some(k=>voor.has(k))?null:it }
// Vaste regel (norm A6): nooit drie meerkeuzevragen achter elkaar, ook niet in de niveautoets en bij doortoetsen (24-12).
// De derde wordt een andere vorm (zelfde leerdoel, anders een ander leerdoel van hetzelfde domein en niveau), anders wisselen
// vragen van plek; nooit een ander domein of niveau. vanaf = de eerste vraag die nog niet getoond is.
function toetsNietMc(ld,bron){ if(!ld) return null; const vs=(typeof nietMcVormen==='function'?nietMcVormen(ld):[]).filter(v=>v!=='mc'&&v!=='v3'&&v!=='volgorde'&&!(typeof DENKVORMEN!=='undefined'&&DENKVORMEN.includes(v)));
  for(const vorm of shuffle(vs)){ try{ const it=maakItem(ld.id,{trede:3,vorm,bron}); if(it&&it.vorm!=='mc') return it }catch(e){} } return null }
function geenDrieMc(items,bron,vanaf=0,gezien=null){
  const drie=k=>k>=2&&k<items.length&&items[k].vorm==='mc'&&items[k-1].vorm==='mc'&&items[k-2].vorm==='mc';
  for(let i=Math.max(2,vanaf);i<items.length;i++){ if(!drie(i)) continue;
    const bezet=new Set(items.filter((x,k)=>k!==i).flatMap(sleutelsVan)); if(gezien) gezien.forEach(k=>bezet.add(k));
    const eigen=new Set(sleutelsVan(items[i])); const vrij=x=>!!x&&!sleutelsVan(x).some(k=>bezet.has(k)&&!eigen.has(k));
    const poging=ld=>{ for(let t=0;t<8;t++){ const x=toetsNietMc(ld,bron); if(vrij(x)) return x } return null };   // een paar seeds proberen: één botsing betekent niet dat het leerdoel op is (keuring 16 B2)
    const it0=items[i]; let n=poging(LD[it0.ld]);
    if(!n) for(const ld of shuffle(LDS.filter(l=>l.dom===it0.dom&&l.niv===it0.niv&&l.id!==it0.ld&&!l.kort))){ const x=poging(ld); if(x){ n=x; break } }
    if(n){ items[i]=n; if(gezien) sleutelsVan(n).forEach(k=>gezien.add(k)); continue }
    // geen andere vorm binnen dit leerdoel of domein: vragen van plek wisselen (de verdeling over domeinen blijft gelijk)
    const j=items.findIndex((x,k)=>k>i&&x.vorm!=='mc'); if(j>0){ items[i]=items[j]; items[j]=it0; continue }
    // aan het eind: een eerdere vraag in een andere vorm (nog niet getoond) naar voren halen, als dat daar geen drie op rij maakt
    if(i-1>=vanaf) for(let k=i-3;k>=vanaf;k--){ if(items[k].vorm==='mc') continue; const t=items[k]; items[k]=items[i-1]; items[i-1]=t;
      if(![k,k+1,k+2,i-1,i,i+1].some(drie)) break; items[i-1]=items[k]; items[k]=t } }
  return items }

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
// antwoord met "Twijfel" telt half (de gokkans bij meerkeuze is 25%). Bij twijfel het lagere niveau: omhoog gaat vanzelf.
const INSTAP_N = 20;
// Groep 3-4 (22-12): succes ervaren gaat voor. De toets is korter, begint op het laagste niveau en blijft bij de stof
// van de eigen groep: groep 3 krijgt groep-3-vragen, groep 4 een mix van groep 3 en 4. Pas na drie keer zeker goed achter
// elkaar gaat de toets één niveau omhoog, hooguit één niveau boven de eigen groep. Pas na twee fouten achter elkaar omlaag.
const INSTAP_JONG_N = 10;
const instapJong = klas => /^groep [34]$/.test(String(klas||''));
const instapLaagste = () => typeof instapMin==='function' ? instapMin() : nivMin();
function instapIntroJong(){
  return `<div class="wrap smal"><div class="kaart instapjong"><span class="eyebrow" style="color:var(--knop)">Instaptoets</span><h1 style="margin-top:6px">We kijken wat je al kunt.</h1>
   <ul class="lijst"><li>Je krijgt ${INSTAP_JONG_N} korte vragen.</li><li>Weet je het zeker? Tik dan op <b>Zeker</b>.</li><li>Weet je het niet zeker? Tik dan op <b>Twijfel</b>.</li><li>Fout is niet erg. Zo leer je.</li></ul>
   <div class="voet"><button class="knop groot" onclick="startInstap()">Begin</button></div></div></div>`;
}
// open vraag waar het kan (geen gokkans); jonge leerlingen (tikken) en leerdoelen zonder open vorm: meerkeuze
function instapVorm(ld){ if(!ld.antw) return 'mc'; if(ld.opties&&typeof invoerStap==='function'&&invoerStap(ld)==='tik') return 'mc'; return 'open' }
function instapVraag(){
  const d=DOMEINEN[SES.log.length%DOMEINEN.length].id; let l=toetsLds(SES.k,d).filter(x=>!SES.gebruikt.includes(x.id)); if(!l.length) l=toetsLds(SES.k,d);
  const ld=l[Math.floor(Math.random()*l.length)]; SES.gebruikt.push(ld.id);
  const vorm=instapVorm(ld); SES.gezien=SES.gezien||new Set();
  let it=uniekItem(()=>{ let it=maakItem(ld.id,{trede:3,bron:'instap',vorm:vorm||undefined}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'instap'}); return it },SES.gezien);
  // vaste regel (norm A6, 24-12): nooit drie meerkeuzevragen achter elkaar, ook niet in de instaptoets. Na twee keer meerkeuze
  // wordt de derde een andere vorm (zelfde leerdoel, anders een ander leerdoel op dit niveau; nooit een ander niveau).
  const vormen=SES.vormen=SES.vormen||[];
  if(it.vorm==='mc'&&vormen.length>=2&&vormen.slice(-2).every(v=>v==='mc')){
    const vrij=x=>!!x&&!sleutelsVan(x).some(k=>SES.gezien.has(k)); let n=toetsNietMc(ld,'instap'); if(!vrij(n)) n=null;
    if(!n){ const alle=shuffle([...new Set(DOMEINEN.flatMap(dd=>toetsLds(SES.k,dd.id)))]); for(const x of alle.filter(x=>!SES.gebruikt.includes(x.id)).concat(alle)){ const y=toetsNietMc(x,'instap'); if(vrij(y)){ n=y; SES.gebruikt.push(x.id); break } } }
    if(n){ sleutelsVan(n).forEach(k=>SES.gezien.add(k)); it=n } }
  vormen.push(it.vorm);
  SES.blok=[it]; SES.bi=0;
}
function startInstap(){
  const k=Math.max(nivMin(),Math.min(STARTNIVEAU_KLAS[S.klas]||5,nivMax()));
  SES={soort:'instap',titel:'Instaptoets',k,startK:k,reeks:0,gebruikt:[],log:[],res:[],i:0,n:INSTAP_N,start:Date.now()};
  if(instapJong(S.klas)){ const eigen=Math.max(nivMin(),Math.min(nivMax(),typeof startNiveau==='function'?startNiveau(S.klas):nivMin()));
    SES.jong={eigen,fout:0}; SES.n=INSTAP_JONG_N; SES.k=SES.startK=Math.max(instapLaagste(),eigen-1) }   // groep 3: de beginstof, groep 4: de stof van groep 3
  instapVraag(); volgendeItem();
}
const instapPunt = x => x.goed ? (x.zeker===false?.5:1) : 0;
function instapNiveau(log){
  // Leerroute 28-12 (keuring 16, Levitt 1971): het niveau waar de trap op uitkomt (gemiddelde van de laatste 6 vragen),
  // maar nooit boven een niveau waar de helft of meer fout was (minstens 2 vragen op dat niveau).
  const st={}; log.forEach(x=>{ st[x.niv]=st[x.niv]||[0,0]; st[x.niv][1]++; st[x.niv][0]+=x.goed?(x.zeker===false&&(x.vorm||(x.it&&x.it.vorm))==='mc'?.5:1):0 });   // goed met Twijfel telt als goed, behalve bij meerkeuze (daar is Twijfel vaak een gok; keuring 16, kwaliteitscontrole 1-1-2027)
  const laatste=log.slice(-6); let niv=Math.round(laatste.reduce((a,x)=>a+x.niv,0)/Math.max(1,laatste.length));
  const slecht=Object.keys(st).map(Number).filter(n=>st[n][1]>=2&&st[n][0]/st[n][1]<=.5&&log.some(x=>x.niv===n&&!x.goed));   // alleen Twijfel, geen fout: niet slecht (tegencontrole 31, expert-leren:2)
  if(slecht.length) niv=Math.min(niv,Math.min(...slecht));
  if(log.length&&log.every(x=>x.goed)&&typeof SES!=='undefined'&&SES&&SES.startK) niv=Math.max(niv,SES.startK);   // alles goed: nooit onder het startniveau (tegencontrole 31, tegen-3:25)
  return Math.max(nivMin(),niv);
}
// Profiel per domein: op welk niveau zit de leerling in dit domein ongeveer? Hoogste niveau waarop dit domein
// een (zeker) goed antwoord had, maar nooit hoger dan het plaatsingsniveau; een fout op of onder het plaatsingsniveau
// zonder goed antwoord daarboven = één niveau lager. Met 3 à 4 vragen per domein is dit een indicatie, geen oordeel.
function instapProfiel(log,niv){
  const p={}; DOMEINEN.forEach(d=>{ const l=log.filter(x=>x.dom===d.id); if(!l.length||l.every(x=>x.goed)){ p[d.id]=niv; return }
    const goedOp=l.filter(x=>x.goed&&(x.zeker!==false||!l.some(y=>!y.goed&&y.niv<=x.niv))).map(x=>x.niv); const foutOnder=l.filter(x=>!x.goed&&x.niv<=niv).map(x=>x.niv);
    let e=goedOp.length?Math.min(niv,Math.max(...goedOp)):niv-1;
    if(foutOnder.length&&!goedOp.some(g=>g>=Math.min(...foutOnder))) e=Math.min(e,Math.min(...foutOnder)-1);
    p[d.id]=Math.max(nivMin(),Math.min(niv,e)) });
  return p;
}
function instapAntwoord(res){
  const it=Q.it; SES.log.push({niv:it.niv,dom:it.dom,ld:it.ld,goed:res.goed,zeker:res.zeker,it,res}); SES.res.push(res.goed); SES.i++;
  if(SES.jong){ const J=SES.jong;
    if(res.goed&&res.zeker!==false){ J.fout=0; SES.reeks++; if(SES.reeks>=3&&SES.k<Math.min(nivMax(),J.eigen+1)){ SES.k++; SES.reeks=0 } }
    else if(!res.goed){ SES.reeks=0; J.fout++; if(J.fout>=2&&SES.k>instapLaagste()){ SES.k--; J.fout=0 } } }
  else if(res.goed){ SES.reeks++; if(SES.reeks>=2&&SES.k<nivMax()){ SES.k++; SES.reeks=0 } }
  else { SES.reeks=0; if(SES.k>nivMin()) SES.k--; }
  if(SES.log.length>=(SES.n||INSTAP_N)) return instapKlaar(instapNiveau(SES.log));
  instapVraag(); volgendeItem();
}
// Leer van je fouten: na de instaptoets kun je elke foute vraag openklikken (zo werkt het in alle vakken van Op Niveau).
function vraagTekstVan(it){ return it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vorm==='tik'?(typeof tikVraagMetAantal==='function'?tikVraagMetAantal(it.tik):it.tik.vraag):it.vorm==='volgorde'?it.vvraag:it.vraag }
function foutenLijstHtml(fout,jong){   // jong: groep 3-4, korte zinnen (hooguit 8 woorden)
  if(!fout.length) return '';
  return `<div class="foutenlijst">${jong?'<h3>Kijk nog eens</h3><p class="zacht klein">Tik op een vraag. Dan zie je het goede antwoord.</p>':'<h3>Leer van je fouten</h3><p class="zacht klein">Tik op een vraag. Je ziet dan het goede antwoord en waarom het zo is.</p>'}${fout.map((a,n)=>{ const it=a.it, d=DOM[it.dom]; return `<details class="kaart fout-open" style="--k:${d.k}"><summary><span class="foutnr">${n+1}</span>${esc(d.naam)} · ${esc(LD[it.ld].naam)}</summary>
   ${it.tekst?`<details><summary>Bekijk de tekst</summary><div class="leestekst">${it.tekst}</div></details>`:''}<div class="vraag">${vraagTekstVan(it)}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b class="vrij">${esc(a.res.gegeven||'')}</b></p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Zo zit het</span>${uitwerkingHtml(it)||andersHtml(it)}</div></details>` }).join('')}</div>`;
}
// Instaptoets opnieuw (Sander 28-12, gelijk in alle vakken): met een account één keer per maand. Ging het niveau
// bij de vorige keer omhoog, dan mag het meteen weer; een ouder kan het eerder toestaan (S.instapVrij, tijd van het
// toestaan, uit het ouderportaal). Zonder account (alleen dit apparaat) en in de ontwikkelaarsmodus altijd.
const INSTAP_WACHT=30*864e5;
function instapMag(){
  const p=S.plaatsing;
  if(!p||!(S.gezin||S.pilot)||(typeof DEV!=='undefined'&&DEV)) return {mag:true};
  if(S.instapVrij&&S.instapVrij>(p.tijd||0)) return {mag:true,ouder:true};
  if(p.omhoog) return {mag:true};
  const vanaf=(p.tijd||0)+INSTAP_WACHT; return {mag:Date.now()>=vanaf,vanaf};
}
const instapVanafTekst=m=>new Date(m.vanaf).toLocaleDateString('nl-NL',{day:'numeric',month:'long'});
function instapKlaar(niv){
  oefenActief=false;
  // goed beantwoorde leerdoelen hoeven niet met het uitgewerkte voorbeeld te beginnen
  SES.log.forEach(x=>{ const s=ldS(x.ld); if(x.goed&&s.tr===0) S.ld[x.ld]=Object.assign({},s,{b:Math.max(s.b,x.zeker===false?20:35),n:1,tr:x.zeker===false?2:3,l:Date.now(),u:Date.now()}) });
  const vorige=S.niv, eerder=!!S.plaatsing;
  S.niv=(S.gezin||S.pilot)&&vorige>niv?vorige:niv; S.max=Math.max(S.max||0,niv);   /* met een account zakt het niveau nooit door een instaptoets (keuring 16, IP-5) */ S.rec=[]; S.recNiv=niv;
  S.plaatsCheck={niv:S.niv,n:0,g:0}; delete S.plaatsVoorstel;   // plaatsingscontrole in de eerste 20 opgaven (leerroute 28-12)
  S.plaatsing={niv,omhoog:eerder&&S.niv>vorige,tijd:Date.now(),vragen:SES.log.length,goed:SES.log.filter(x=>x.goed).length,profiel:instapProfiel(SES.log,niv)};
  DOMEINEN.forEach(d=>werkDomBij(niv,d.id));
  const perNiv={}; SES.log.forEach(x=>{ perNiv[x.niv]=perNiv[x.niv]||[0,0]; perNiv[x.niv][1]++; if(x.goed) perNiv[x.niv][0]++ });
  const perDom={}; DOMEINEN.forEach(d=>{ const l=SES.log.filter(x=>x.dom===d.id); perDom[d.id]=l.length?Math.round(100*l.filter(x=>x.goed).length/l.length):'' });
  event({t:'toets',soort:'Instaptoets',niveau:niv,profiel:S.plaatsing.profiel,poging:1,totaal:Math.round(100*S.plaatsing.goed/S.plaatsing.vragen),perDomein:perDom,geslaagd:true,duurMin:Math.round((Date.now()-SES.start)/60000)});
  badgesBijwerken(); bewaar();
  const N=NIVEAUS[niv-1];
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Uitslag instaptoets</span><div class="nivbadge">${niv}</div>
   <h2 style="margin:6px 0">Je start op Niveau ${niv}</h2><p class="zacht">${esc(N.titel)} · ${esc(N.ref)}</p>
   <p>Je maakte ${S.plaatsing.vragen} opgaven en had er ${S.plaatsing.goed} goed. ${vorige&&vorige!==niv?`Je stond eerst op Niveau ${vorige}.`:''}</p>
   <div style="text-align:left;margin:16px auto;max-width:380px">${Object.keys(perNiv).sort((a,b)=>a-b).map(n=>`<div class="minirij"><span>Niveau ${n}</span>${balk(100*perNiv[n][0]/perNiv[n][1])}<b>${perNiv[n][0]}/${perNiv[n][1]}</b></div>`).join('')}</div>
   ${DOMEINEN.some(d=>S.plaatsing.profiel[d.id]<niv)?`<div class="kaart melden" style="text-align:left"><b>Extra aandacht:</b> in ${DOMEINEN.filter(d=>S.plaatsing.profiel[d.id]<niv).map(d=>`${d.naam} (rond Niveau ${S.plaatsing.profiel[d.id]})`).join(', ')} ging het nog wat lastiger. Daar krijg je in het begin vaker opgaven van een lager niveau om de basis stevig te maken.</div>`:''}
   ${foutenLijstHtml(SES.log.filter(x=>!x.goed&&x.it))}
   <p>Vanaf nu oefen je op jouw niveau. Elk onderdeel begint met een uitgelegd voorbeeld, daarna doe je het steeds meer zelf. Staan alle zes domeinen op 80%, dan maak je de niveautoets en ga je naar het volgende niveau.</p>
   <div class="voet" style="justify-content:center"><button class="knop groot" onclick="go('home')">Naar mijn dashboard</button></div></div></div>`});
}

// ---------- taaltoets ----------
function toetsHerkDoms(n){ // domeinen die na een niet-gehaalde toets nog moeten
  const laatste=[...S.toetsen].reverse().find(t=>t.niveau===n&&t.soort==='Niveautoets'); if(!laatste||laatste.geslaagd) return null;
  return laatste.terug&&laatste.terug.length?laatste.terug:null;
}
SCHERMEN.toetsIntro=function(p){
  const n=p.niv, herk=toetsHerkDoms(n); const doms=herk||DOMEINEN.map(d=>d.id); const per=herk?Math.min(8,Math.floor(36/doms.length)):6;
  return `<section class="foto paginakop" style="${foto('toets')};border-radius:0;min-height:240px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="color:var(--acc);display:block;margin-top:10px">Niveautoets</span><h1>${herk?'Herkansing ':''}Niveau ${n}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>${herk?`Je maakt alleen opgaven uit de domeinen die de vorige keer onder 80% bleven: <b>${doms.map(d=>DOM[d].naam).join(', ')}</b>.`:(n<=2?'Een gemengde toets over alle zes domeinen: tijd, tijdvakken, canon, begrippen, bronnen en verbanden.':'Een gemengde toets over alle zes domeinen: tijd, tijdvakken, canon, begrippen, bronnen en verbanden, met open en gesloten vragen.')}</p>
   <ul class="lijst"><li>${doms.length*per} opgaven. Je krijgt pas na de toets te zien wat goed en fout was.</li><li>Gehaald als je per domein minstens 80% goed hebt. Zit je in een domein net onder die grens, dan krijg je daar 4 extra vragen. Met 70% van alle vragen in dat domein goed haal je het dan alsnog.${n<nivMax()?` Dan ga je door naar Niveau ${n+1}.`:''}</li><li>Lees rustig. Bij leesvragen mag je de tekst zo vaak teruglezen als je wilt.</li></ul>
   <div class="voet"><button class="knop groot" onclick="startToets(${n})">Start de toets</button></div></div></div>`;
};
// Jonge leerlingen (invoer met tikken) krijgen bij trede 3 standaard meerkeuze. Heeft het leerdoel ook tikken of koppelen,
// dan komt in de niveautoets ongeveer 4 op 10 keer die vorm (bij de extra vragen na doortoetsen 7 op 10), zodat ook de lage niveaus afwisselen (24-12, melding Burgerschap).
function jongVorm(it,ld,kans=0.4){ if(!it||it.vorm!=='mc'||typeof invoerStap!=='function'||invoerStap(ld)!=='tik'||Math.random()>=kans) return it;
  const vs=(typeof nietMcVormen==='function'?nietMcVormen(ld):[]).filter(v=>v==='tik'||v==='koppel');
  for(const vorm of shuffle(vs)){ try{ const n=maakItem(ld.id,{trede:3,vorm,bron:it.bron}); if(n&&n.vorm===vorm) return n }catch(e){} } return it }
function startToets(n){
  const herk=toetsHerkDoms(n); const doms=herk||DOMEINEN.map(d=>d.id); const per=herk?Math.min(8,Math.floor(36/doms.length)):6; const items=[]; const gezien=new Set();
  const toetsMaker = ld => ()=>{ let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(it.vorm==='volgorde'||it.vorm==='v3') it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); it=jongVorm(it,ld); return it };
  doms.forEach(d=>{ const lds=shuffle(toetsLds(n,d)); for(let i=0;i<per;i++){ const ld=lds[i%lds.length]; items.push(uniekItem(toetsMaker(ld),gezien,shuffle(lds.filter(x=>x!==ld)).map(toetsMaker))) } });
  // minstens 3 toetsopgaven in de stijl van de doorstroomtoets (als het niveau ze heeft)
  const ctxLds=shuffle(LDS.filter(l=>l.niv===n&&l.ctx&&doms.includes(l.dom)));
  for(const ld of ctxLds){ if(items.filter(x=>LD[x.ld].ctx).length>=3) break; if(items.some(x=>x.ld===ld.id)) continue; const j=items.findIndex(x=>x.dom===ld.dom&&!LD[x.ld].ctx); if(j>=0){ items[j]=uniekItem(()=>{ let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); return it },gezien) } }
  if(!items.some(x=>x.vorm==='sab')){ const kan=items.map((x,i)=>i).filter(i=>LD[items[i].ld].sab); if(kan.length){ const i=kan[Math.floor(Math.random()*kan.length)]; items[i]=uniekItem(()=>maakItem(items[i].ld,{trede:3,vorm:'sab',bron:'toets'}),gezien) } }
  SES={soort:'toets',titel:'Niveautoets Niveau '+n,niv:n,herk,gezien,items:geenDrieMc(shuffle(items),'toets',0,gezien),antw:[],res:[],i:0,n:items.length,start:Date.now()};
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
    const gezien=SES.gezien||new Set(SES.items.flatMap(sleutelsVan));
    const maak=ld=>()=>{ let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc','sab','tabel'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); it=jongVorm(it,ld,0.7); return it }; for(let i=0;i<TOETS_EXTRA;i++){ const ld=lds[i%lds.length]; { const x=uniekOfNiets(maak(ld),gezien,shuffle(lds.filter(x=>x!==ld)).map(maak)); if(x) extra.push(x) } } });
  SES.items=geenDrieMc(SES.items.concat(shuffle(extra)),'toets',SES.i,SES.gezien||null); SES.n=SES.items.length;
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
  if(!res.goed){ foutenbank(it,res); event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Toets: '+(TREDE_LABEL[it.vorm]||it.vorm),trede:3,gegeven:gegevenVeilig(it,res),kz:gegevenKeuze(it,res),juist:res.juist,zeker:res.zeker,misc:misTag(res.fb,res.mis,it.ld)}) }
  S.aantal=(S.aantal||0)+1; if(res.goed) S.goed=(S.goed||0)+1;
}
function toonToetsUitslag(){
  const t=SES.uitslag, n=t.niveau; const fout=SES.antw.filter(a=>!a.res.goed).length;
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Niveautoets Niveau ${n}</span>
   <div class="cijfer ${t.geslaagd?'vold':''}">${t.totaal}%</div>
   <h2>${t.geslaagd?(n<nivMax()?`Gehaald! Je gaat door naar Niveau ${n+1}.`:'Gehaald! Je hebt het hoogste niveau van de app gehaald.'):'Nog niet gehaald'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(t.perDomein).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(t.perDomein[d],DOM[d].k)}<b>${t.perDomein[d]}%</b></div>`).join('')}</div>
   ${(t.verlengd||[]).length?`<p class="zacht klein">Extra vragen gehad in ${t.verlengd.map(d=>DOM[d].naam).join(', ')}. Daar telde 70% over alle vragen van dat domein.</p>`:''}
   ${t.geslaagd?'':`<p>Je gaat terug naar <b>${t.terug.map(d=>DOM[d].naam).join(', ')}</b>. Staat dat weer op 80%, dan maak je een herkansing met alleen die domeinen.</p>`}
   ${fout?`<p>Je had ${fout} ${fout===1?'vraag':'vragen'} fout. Bekijk ze nu: per vraag zie je de uitwerking en kies je zelf wat er misging.</p>`:''}
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:`<button class="knop" onclick="go('home')">Naar dashboard</button>`}</div></div></div>`});
}
// na de toets: per foute vraag de uitwerking, zelf het fouttype kiezen, daarna 2 spiegelopgaven uit het zwakste onderdeel
function toonReview(){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; if(!a) return naReview();
  const it=a.it; const d=DOM[it.dom];
  go('uitslag',{html:`<div class="wrap" id="qz"><div class="top"><h1>Fout ${SES.ri+1} van ${fout.length}</h1></div><div class="kaart" style="--k:${d.k}">
   <span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(LD[it.ld].naam)}</span>
   ${it.tekst?`<details><summary>Bekijk de tekst</summary><div class="leestekst">${it.tekst}</div></details>`:''}<div class="vraag">${it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vorm==='tik'?(typeof tikVraagMetAantal==='function'?tikVraagMetAantal(it.tik):it.tik.vraag):it.vorm==='volgorde'?it.vvraag:it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b class="vrij">${esc(a.res.gegeven)}</b>${a.res.zeker===true?' (zeker)':a.res.zeker===false?' (twijfel)':''}</p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Uitwerking (kijkwijzer)</span>${uitwerkingHtml(it)||andersHtml(it)}</div>
   <label class="label">Wat ging er mis? Kies zelf.</label><div class="segment breed">${['Niet geweten','Tijdvakken door elkaar','Niet goed gelezen','Te snel gewerkt'].map(f=>`<button onclick="kiesFouttype('${f}')">${f}</button>`).join('')}</div></div></div>`});
}
function kiesFouttype(f){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; a.fouttype=f;
  event({t:'fout',eid:a.it.key+'-ft',niveau:a.it.niv,domein:a.it.dom,leerdoel:a.it.ld,opgave:a.it.key,type:'Fouttypering na toets',trede:3,gegeven:gegevenVeilig(a.it,a.res),kz:gegevenKeuze(a.it,a.res),juist:a.res.juist,zeker:a.res.zeker,fouttype:f});
  SES.ri++; toonReview();
}
function naReview(){
  // zwakste onderdeel: domein met laagste toetsscore, daarbinnen leerdoel met laagste beheersing
  const t=SES.uitslag; const d=Object.keys(t.perDomein).sort((a,b)=>t.perDomein[a]-t.perDomein[b])[0];
  const ld=ldsVan(t.niveau,d).sort((a,b)=>ldS(a.id).b-ldS(b.id).b)[0];
  const ctx={modus:'ld',ld:ld.id,niv:t.niveau};
  SES={soort:'oefen',ctx,titel:'Gericht oefenen: '+ld.naam,n:2,i:0,res:[],recent:[],start:{b:DOMEINEN.map(x=>domB(t.niveau,x.id))}};
  melding('Nu 2 opgaven uit het onderdeel dat nog lastig is.');
  toonItem(maakItem(ld.id,{trede:3,vorm:LD[ld.id].antw?'open':'mc',bron:'oefen'}));
}
// toets: na de laatste vraag naar de uitslag
const _volgendeItem=volgendeItem;
volgendeItem=function(){ if(SES&&SES.soort==='toets'&&SES.i>=SES.n) return eindeToets(); return _volgendeItem() };
// Instaptoets op een vaste plek: de eerste kaart onder Niveaus, in alle vakken (Sander 25-12). Korte zinnen, ook voor groep 3-4.
function instapNivNaam(n){ return typeof nivNaam==='function'?nivNaam(n):'Niveau '+n }
function instapNivKaart(){
  const p=S.plaatsing, acc=!!(S.gezin||S.pilot);
  /* met een account en al een niveau (van de ouder, de school of van vroeger) geen instaptoets: die zou het niveau kunnen laten zakken (keuring 16, IP-2) */
  if((!p||!p.tijd)&&acc&&S.niv>0) return `<div class="kaart instapniv" style="margin-bottom:18px"><span class="eyebrow" style="color:var(--knop)">Instaptoets</span><h3 style="margin:6px 0">Je zit op ${esc(instapNivNaam(S.niv))}</h3><p class="zacht">Je niveau past je ouder of school aan. Omhoog? Haal de toets van je niveau.</p></div>`;
  if(!p||!p.tijd) return `<div class="kaart instapniv" style="margin-bottom:18px"><span class="eyebrow" style="color:var(--knop)">Instaptoets</span><h3 style="margin:6px 0">Vind je niveau</h3><p class="zacht">Met de instaptoets zie je waar je begint.</p><div class="voet" style="justify-content:flex-start"><button class="knop" onclick="go('instapIntro')">Start de instaptoets</button></div></div>`;
  const d=new Date(p.tijd), dat=d.getDate()+'-'+(d.getMonth()+1)+'-'+d.getFullYear();
  return `<div class="kaart instapniv" style="margin-bottom:18px"><span class="eyebrow" style="color:var(--knop)">Instaptoets ✓</span><h3 style="margin:6px 0">Je startte op ${esc(instapNivNaam(p.niv))}</h3><p class="zacht">Gemaakt op ${dat}. Je had ${p.goed} van de ${p.vragen} goed. Omhoog? Haal de toets van je niveau.</p></div>`;
}
// ---------- Toets hervatten na herladen (kwaliteitscontrole 1-1-2027, keuze Sander) ----------
// Een niveautoets, oefentoets of instaptoets wordt na elke vraag op dit toestel bewaard (localStorage, sleutel opn-toets-<vak>),
// hoogstens één dag, zonder naam of getypte tekst buiten de toets zelf. Na herladen vraagt de app één keer of het kind verder wil.
// Weg bij de uitslag, bij Stoppen of bij elk ander scherm. De tijd van een oefentoets loopt niet door terwijl de app dicht is.
const TOETS_HERVAT={gevraagd:false};
const toetsSleutel=()=>'opn-toets-'+((typeof OPN_VAK!=='undefined'&&OPN_VAK.id)||'vak');
function toetsWis(){ try{ localStorage.removeItem(toetsSleutel()) }catch(e){} }
function toetsBewaar(){ if(!SES||!['toets','instap'].includes(SES.soort)||SES.meting||!S) return;
  try{ localStorage.setItem(toetsSleutel(),JSON.stringify({v:1,t:Date.now(),id:S.id||'',niv:S.niv||0,nT:(S.toetsen||[]).length,rest:SES.eind?Math.max(0,SES.eind-Date.now()):0,ses:SES})) }catch(e){} }
// Na herladen de vragen opnieuw opbouwen uit leerdoel, seed en vorm: JSON bewaart geen functies (zoals v.toon bij "samen 100") en
// geen RNG, dan liep de toets vast bij een fout antwoord (2e controle 1-1-2027). Velden die de toets later toevoegde blijven staan.
function toetsHerbouw(ses){ if(typeof maakItem!=='function') return;
  const bouw=o=>{ if(!o||typeof o!=='object') return o; if(Array.isArray(o)) return o.map(bouw);
    if(o.ld&&o.seed!=null&&o.vorm&&typeof LD!=='undefined'&&LD[o.ld]){ try{ const n=maakItem(o.ld,{seed:o.seed,vorm:o.vorm,trede:o.trede,bron:o.bron,beeldStap:o.beeldStap});
        if(n&&n.ld===o.ld&&n.vorm===o.vorm){ Object.keys(o).forEach(k=>{ if(!(k in n)) n[k]=o[k] }); return n } }catch(e){} return o }
    Object.keys(o).forEach(k=>{ const w=o[k]; if(w&&typeof w==='object') o[k]=bouw(w) }); return o };
  Object.keys(ses).forEach(k=>{ if(k!=='gezien'&&ses[k]&&typeof ses[k]==='object') ses[k]=bouw(ses[k]) }) }
function toetsHervat(){ let x=null; try{ x=JSON.parse(localStorage.getItem(toetsSleutel())||'null') }catch(e){}
  if(!x) return false;
  const geldig=x.v===1&&x.ses&&S&&Date.now()-x.t<864e5&&(x.id||'')===(S.id||'')&&(x.niv||0)===(S.niv||0)&&x.nT===(S.toetsen||[]).length&&['toets','instap'].includes(x.ses.soort)&&x.ses.i<x.ses.n;
  if(!geldig||!confirm('Je was bezig met de '+String(x.ses.titel||'toets').replace(/^./,c=>c.toLowerCase())+'. Wil je verder gaan waar je was?')){ toetsWis(); return false }
  SES=x.ses; toetsHerbouw(SES);
  // JSON maakt van een Set een leeg object: zet SES.gezien terug uit de vragen die al geweest zijn (2e controle 1-1-2027: anders liep de toets vast)
  if(SES.gezien&&!(SES.gezien instanceof Set)) SES.gezien=new Set((SES.items||(SES.log||[]).map(a=>a&&a.it)).concat(SES.blok||[]).filter(Boolean).flatMap(it=>typeof sleutelsVan==='function'?sleutelsVan(it):[]));
  if(SES.eind) SES.eind=Date.now()+Math.max(60000,x.rest||0);
  volgendeItem(); if(SES.eind&&typeof toetsKlokStart==='function') toetsKlokStart(); return true }
