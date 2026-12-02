// ===== Taaldidactiek: regel terug bij een fout, regelkaart als hulpmiddel, extra informatie voor de docent =====
// Bij rekenen zakt een leerling na een fout terug naar het model (strook, getallenlijn). Bij taal is dat de regel of de
// strategie: na een fout op trede 3 staat bij de volgende opgave van dat leerdoel de regel er meteen bij
// (expliciete instructie + direct toepassen). Alleen bij oefenen, niet in toetsen.
function modelSteun(it){
  try{
    if(!SES||SES.soort!=='oefen'||it.trede!==3||it.bron==='spiegel') return '';
    const x=ldS(it.ld); if(!(x.frij>=1)) return '';
    return `<div class="uitlegblok modelsteun"><span class="eyebrow">Vorige keer ging het mis · denk aan de regel</span><p>${LD[it.ld].uitleg}</p></div>`;
  }catch(e){ return '' }
}
// Leerdoelen waarbij snelheid ertoe doet (automatiseren): woorden vlot lezen en veelvoorkomende werkwoordvormen.
const AUTOMATISEREN = [];
function didactiekLabels(){ LDS.forEach(ld=>{ if(AUTOMATISEREN.includes(ld.id)||ld.auto) ld.auto=true }) }
// ----- regelkaart (Protocol Leesproblemen en Dyslexie: spellingregels als hulpmiddel). Aan te zetten bij Account. -----
// Alleen bij oefenen; in toetsen niet. Gebruik wordt bij de opgave bewaard.
const REGELKAART = {
  klanken:['Korte klank: a e i o u (kat, pen, vis, bos, bus). Lange klank: aa ee oo uu (maan, been, boom, muur).','Tweetekenklanken: ie, oe, eu, ui, ei/ij, au/ou. Eén klank, twee letters.','Aan het eind van een woord hoor je /t/ of /p/, maar soms schrijf je d of b: hond (honden), krab (krabben). Maak het woord langer.'],
  regels:['Klinkt de klank lang aan het eind van een klankgroep? Dan één letter: ma-nen, bo-men.','Korte klank in een gesloten klankgroep: medeklinker dubbel als er een klinker volgt: bak-ken, pet-ten.','ei of ij, au of ou: dat moet je onthouden (de ij is de "lange ij"). Twijfel? Zoek het op.','-ig klinkt als /ug/ (aardig), -lijk klinkt als /luk/ (eerlijk).'],
  werkwoorden:['Tegenwoordige tijd: ik → stam (ik loop, ik word). Jij/je, hij, zij, het, u → stam + t (jij loopt, hij wordt). Staat jij/je achter de persoonsvorm? Dan géén t (loop jij, word je).','Verleden tijd van zwakke werkwoorden: zit de laatste letter van de stam in \'t kofschip (t k f s ch p)? Dan -te(n), anders -de(n): fietste, woonde.','Voltooid deelwoord: ge + stam + t of d (zelfde kofschip-regel): gefietst, gewoond. Verleng het woord als bijvoeglijk naamwoord: de gefietste route, het verhuisde gezin.','Stam die al op t eindigt (zetten): geen extra t (hij zet). Stam op d: wel een t erachter (hij wordt, hij vindt).'],
  leestekens:['Hoofdletter: aan het begin van een zin, bij namen van mensen, plaatsen, landen, dagen? Nee: dagen en maanden met kleine letter.','Punt aan het eind van een mededeling, vraagteken bij een vraag, uitroepteken bij een uitroep of bevel.','Komma tussen twee hoofdzinnen of tussen een bijzin en een hoofdzin; bij een opsomming tussen de delen (niet voor "en").','Aanhalingstekens om wat iemand letterlijk zegt: Ze zei: "Ik kom morgen."'],
  leenwoorden:['Meervoud op -s na een lange klinker aan het eind: auto\'s, pyjama\'s (met apostrof). Na een stomme e geen apostrof: tafels.','Trema als twee klinkers apart klinken: ruïne, geïnteresseerd.','Tussen-n: schrijf -en- als het eerste deel alleen een meervoud op -en heeft: pannenkoek (pannen), boekenkast (boeken). Uitzonderingen: als er maar één van is (zonnebril, koninginnedag) of als er geen meervoud is (rijstebrij). Twijfel? Kijk op woordenlijst.org.'],
  letterlijk:['Lees eerst de vraag. Zoek in de tekst het stuk waar het over gaat. Lees dat stuk nog eens precies.'],
  afleiden:['Het staat er niet letterlijk. Zoek aanwijzingen in de tekst en combineer ze met wat je al weet.'],
  hoofdzaak:['Onderwerp = waar gaat de tekst over (een paar woorden). Hoofdgedachte = wat is het belangrijkste dat de schrijver erover zegt (een hele zin).','Kijk naar titel, eerste en laatste alinea en de kernzinnen (vaak de eerste zin van een alinea).'],
  verbanden:['Verwijswoorden (hij, die, dat, dit, daar, deze) verwijzen naar iets wat eerder genoemd is. Zoek terug.','Signaalwoorden: opsomming (ook, bovendien), tegenstelling (maar, echter), oorzaak-gevolg (daardoor, doordat), reden (want, omdat), conclusie (dus, kortom), voorbeeld (bijvoorbeeld).'],
  kritisch:['Feit = te controleren. Mening = wat iemand vindt (vaak met: vind, denk, mooi, beter, moeten).','Standpunt = de mening die de schrijver verdedigt. Argument = de reden waarom.','Tekstdoel: informeren, overtuigen, amuseren of aanzetten tot handelen (instrueren).'],
  fictie:['Personage, plaats en tijd: wie, waar, wanneer? Verhaalopbouw: begin, probleem, hoogtepunt, afloop.','Verteller: ik-verteller (weet alleen wat de ik weet), hij/zij-verteller, alwetend. De verteller is niet de schrijver.','Thema = abstract (rouw, vriendschap). Motief = terugkerend element. Stijlmiddelen: vergelijking (als), metafoor (zonder als), personificatie.'],
  zinsbouw:['Een zin begint met een hoofdletter en eindigt met een punt, vraagteken of uitroepteken.','Hoofdzin: kan alleen staan. Bijzin: begint vaak met een voegwoord (omdat, als, dat, die) en de persoonsvorm staat achteraan.'],
  woordsoorten:['Zelfstandig naamwoord: de/het ervoor. Werkwoord: wat je doet of wat er gebeurt. Bijvoeglijk naamwoord: zegt iets over een zelfstandig naamwoord (het rode huis).','Lidwoorden: de, het, een. Voornaamwoorden: ik, jij, mijn, die, dat, deze.'],
  zinsdelen:['Persoonsvorm: verander de tijd (de pv verandert mee) of maak er een vraag van (de pv komt vooraan).','Onderwerp: wie of wat + persoonsvorm? Lijdend voorwerp: wie of wat + gezegde + onderwerp? Meewerkend voorwerp: aan/voor wie?'],
  formuleren:['Dubbelop: twee keer hetzelfde zeggen (oude grijsaard, samen met elkaar). Schrap het dubbele.','Verwijzing: "die" bij de-woorden en meervoud, "dat" bij het-woorden. "Hun" alleen als bezit of meewerkend voorwerp, nooit als onderwerp.'],
  schrijven:['Plan: voor wie schrijf je (publiek), waarom (doel), wat (inhoud), in welke volgorde (opbouw)?','Een alinea = één deelonderwerp. Vaak begint hij met een kernzin.'],
};
function regelkaartKnop(it){
  if(!S.regelkaart||!SES||SES.soort!=='oefen'||!REGELKAART[it.sub]) return '';
  return `<button class="rmknop" onclick="toonRegelkaart()" title="Regelkaart">📋 Regelkaart</button>`;
}
function toonRegelkaart(){
  const el=$('#rekenmachine'); if(!el) return; if(!el.hidden&&el.dataset.soort==='rk'){ el.hidden=true; return }
  const it=Q&&Q.it; if(!it) return; it.rkGebruikt=true;
  el.dataset.soort='rk'; el.hidden=false;
  el.innerHTML=`<div class="kaart tafelkaart regelkaart"><div class="mkop"><b>Regelkaart · ${esc(subVan(it.dom,it.sub).naam)}</b><button class="mdicht" onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div><ul>${REGELKAART[it.sub].map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>`;
}
function zetRegelkaart(aan){ S.regelkaart=aan; bewaar(); melding(aan?'De regelkaart staat aan bij het oefenen.':'De regelkaart staat uit.'); if(scherm==='account') go('account') }
// ----- docent: vastgelopen, opdrachten, hulpmiddelen -----
function docentExtraHtml(){
  const op=Object.entries(S.opdr||{}); const opd=op.length?`<p class="klein"><b>Opdrachten:</b> ${op.map(([k,v])=>`${v.g} van ${v.n} goed (${datumKort(v.u)})`).join(' · ')}</p>`:'';
  const vast=S.vast&&Object.keys(S.vast).length?`<p class="klein"><b>Vastgelopen op:</b> ${Object.entries(S.vast).map(([n,t])=>`Niveau ${n} (${datumKort(t)})`).join(', ')}</p>`:'';
  const hulp=(S.regelkaart||S.rustig)?`<p class="klein"><b>Hulpmiddelen aan:</b> ${[S.regelkaart?'regelkaart':'',S.rustig?'rustige modus (50% extra tijd bij oefentoetsen)':''].filter(x=>x).join(', ')}</p>`:'';
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&ldS(l.id).b<50);
  const per={}; zwak.forEach(l=>{ per[l.dom]=(per[l.dom]||0)+1 });
  const tip=zwak.length?`<p class="klein"><b>Lastige leerdoelen op dit niveau:</b> ${Object.entries(per).map(([k,v])=>`${DOM[k].kort} ${v}`).join(' · ')}.${per.L>=2?' Tip: modelleer hardop hoe je een leesvraag aanpakt (vraag lezen, terugzoeken, aanwijzingen combineren).':''}${per.S>=2?' Tip: herhaal kort de regel of het stappenplan en laat 5 woorden direct toepassen.':''}</p>`:'';
  return tip+opd+vast+hulp;
}
didactiekLabels();
