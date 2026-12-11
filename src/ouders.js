// ===== Ouderoverzicht: wekelijks rapportje (sterk, moeite, tip voor thuis), te printen of te delen =====
// Gebruikt alleen wat al op het apparaat staat; er worden geen nieuwe persoonsgegevens verzameld.
// Tips: samen lezen en praten over wat je leest is thuis het krachtigst (veel en gevarieerd lezen, woorden in context).
const THUISTIP = {
  woordlezen:['Lees elke dag tien minuten samen hardop: om de beurt een zin of een bladzijde. Wijs mee met je vinger.','Laat korte teksten in huis lezen: boodschappenlijst, verpakkingen, borden op straat.'],
  letterlijk:['Stel na het voorlezen een paar vragen: wie, wat, waar, wanneer? Zoek het antwoord samen terug in de tekst.','Lees samen een nieuwsbericht (bijvoorbeeld het Jeugdjournaal of NOS) en laat vertellen wat er precies gebeurde.'],
  afleiden:['Vraag tijdens het lezen: hoe voelt deze persoon zich? Hoe weet je dat? Het staat er niet letterlijk, maar je kunt het afleiden.','Laat voorspellen: wat gebeurt er hierna, en waarom denk je dat?'],
  hoofdzaak:['Laat na het lezen in één zin vertellen waar de tekst over ging. Kort samenvatten is lastig en heel leerzaam.','Kijk samen naar de titel en de tussenkopjes vóór het lezen: waar gaat dit over, wat weet je er al van?'],
  verbanden:['Let samen op woorden als omdat, daardoor, maar en toch. Vraag: wat is hier de oorzaak en wat het gevolg?','Vraag bij woorden als "hij", "dit" of "daar": naar wie of wat verwijst dat?'],
  kritisch:['Bespreek reclames of filmpjes: wat wil de maker dat je doet of denkt? Is dit een feit of een mening?','Voer samen een kleine discussie aan tafel: wat vind je, en welk argument heb je daarvoor?'],
  fictie:['Lees samen een boek en praat erover: wie vind je het leukste personage, en waarom? Wat had jij gedaan?','Laat je kind een boek kiezen dat het zelf leuk vindt; plezier in lezen is de beste voorspeller van leesvaardigheid.'],
  betekenis:['Leg onbekende woorden uit tijdens het voorlezen of het journaal, met een voorbeeld erbij. Gebruik het woord later die week nog eens.','Speel woordraden: één omschrijft een woord, de ander raadt het.'],
  context:['Vraag bij een onbekend woord in een boek: wat zou het kunnen betekenen, als je naar de rest van de zin kijkt?','Lees gevarieerd: informatieve boeken, strips, tijdschriften. Elke soort tekst heeft eigen woorden.'],
  relaties:['Zoek samen andere woorden voor "leuk", "zeggen" of "lopen". Wie bedenkt er de meeste?','Speel het tegenovergestelde-spel: jij zegt "zwaar", je kind zegt "licht".'],
  vorming:['Hak lange woorden samen in stukjes: voetbal + veld, on + eerlijk. Wat betekent elk stukje?','Maak samen woordfamilies: lezen, lezer, leesboek, voorlezen.'],
  figuurlijk:['Gebruik af en toe een uitdrukking ("de kogel is door de kerk") en vraag wat die betekent.','Zoek uitdrukkingen in strips of liedjes en praat over waar ze vandaan komen.'],
  schooltaal:['Vraag na het huiswerk: wat betekent "vergelijk", "verklaar" of "beschrijf" precies in deze opdracht?','Laat je kind uitleggen wat het leerde, met de woorden uit het schoolboek.'],
  klanken:['Speel "ik zie, ik zie wat jij niet ziet" met klanken: iets dat begint met de /b/.','Hak woorden in klanken: m-aa-n. Laat je kind de klanken weer aan elkaar plakken.'],
  regels:['Laat bij twijfel het woord langer maken: hond → honden (dus met d). Of klappen: bak-ken.','Schrijf samen een boodschappenlijstje en controleer samen de lastige woorden.'],
  werkwoorden:['Gebruik bij dt-twijfel een ander werkwoord dat je wel hoort, zoals "lopen": hij loopt, dus hij wordt.','Laat korte appjes of berichtjes eerst nalezen op werkwoorden.'],
  leestekens:['Lees samen een tekst met dialogen voor: hoe hoor je een vraag of een uitroep?','Laat een kaart of brief schrijven en controleer samen: hoofdletters en punten.'],
  leenwoorden:['Zoek samen woorden uit het Engels of Frans in een krant of op een verpakking en kijk hoe je ze spelt.','Laat lastige woorden opzoeken in het Groene Boekje of op woordenlijst.org.'],
  zinsbouw:['Maak van twee korte zinnen samen één lange met "omdat" of "maar".','Laat een zin hardop zeggen en daarna in een andere volgorde: blijft de betekenis hetzelfde?'],
  woordsoorten:['Speel een woordsoortenspel: noem drie dingen (zelfstandige naamwoorden), drie dingen die je doet (werkwoorden).','Zoek samen in een zin het werkwoord: wat doet iemand?'],
  zinsdelen:['Vraag in een zin: wie of wat doet iets? Dat is het onderwerp.','Maak een zin in de vraagvorm: welk woord springt dan naar voren? Dat is de persoonsvorm.'],
  formuleren:['Lees samen een eigen tekst hardop. Wat klinkt raar of dubbel? Hoe kan het korter?','Laat een appje herschrijven voor een opa of oma: welke woorden kies je dan?'],
  schrijven:['Laat een kort verslag van een uitje schrijven: begin, midden en eind.','Help een tekst plannen: voor wie schrijf je, wat wil je zeggen, in welke volgorde?'],
};
// Wat ouders beter niet doen: één zin per onderdeel, in de taal die scholen ook gebruiken.
const NIET_DOEN = {
  woordlezen:'Neem het lezen niet over als het traag gaat. Geef tijd, en lees de zin daarna samen nog eens.',
  letterlijk:'Overhoor niet alleen met moeilijke vragen; begin met wat er letterlijk staat.',
  afleiden:'Geef niet meteen het antwoord. Vraag: waar in de tekst zie je dat?',
  hoofdzaak:'Laat niet de hele tekst navertellen; vraag naar het belangrijkste.',
  verbanden:'Sla de kleine woorden (omdat, toch, dus) niet over; daar zit de betekenis.',
  kritisch:'Zeg niet wat de goede mening is; vraag naar argumenten.',
  fictie:'Overhoor niet na elk hoofdstuk; praat over het verhaal zoals je met een volwassene over een film praat.',
  betekenis:'Laat geen woordenlijstjes stampen zonder voorbeeldzinnen. Kinderen onthouden woorden beter als die vaak in een zin terugkomen.',
  context:'Pak niet meteen het woordenboek; eerst raden met de zin erbij, dan controleren.',
  relaties:'Verbeter niet elk woord; prijs het als je kind een nieuw woord probeert.',
  vorming:'Leer geen losse regels zonder voorbeelden; werk vanuit woorden die je kind kent.',
  figuurlijk:'Neem uitdrukkingen niet voor lief; vraag of je kind ze echt begrijpt.',
  schooltaal:'Vertaal opdrachten niet meteen naar gewone taal; laat eerst zelf proberen wat er gevraagd wordt.',
  klanken:'Noem letters niet bij hun naam ("bee") maar bij hun klank (/b/), zoals op school.',
  regels:'Zeg niet "schrijf het zoals je het hoort": juist bij d/t, ei/ij en au/ou werkt dat niet.',
  werkwoorden:'Laat niet op gevoel kiezen tussen d, t en dt; gebruik altijd de vaste stappen.',
  leestekens:'Corrigeer niet alles tegelijk; kies één ding, bijvoorbeeld hoofdletters.',
  leenwoorden:'Raad niet; zoek het samen op.',
  zinsbouw:'Maak zinnen niet langer dan nodig; korte, duidelijke zinnen zijn ook goed.',
  woordsoorten:'Leer geen definities uit het hoofd zonder voorbeelden.',
  zinsdelen:'Laat niet gokken; gebruik de vaste vragen (wie of wat?).',
  formuleren:'Herschrijf de tekst niet zelf; wijs één zin aan en vraag hoe het beter kan.',
  schrijven:'Begin niet met spelfouten verbeteren; eerst de inhoud en de opbouw.',
};
// In woorden in plaats van percentages: ouders zien inzet en groei, geen cijfer dat zorgen geeft.
const stand = b => b>=80?'stevig':b>=50?'op weg':b>0?'in opbouw':'nog niet geoefend';
function weekBegin(d=new Date()){ const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()); const dn=t.getDay()||7; t.setDate(t.getDate()-dn+1); return t.getTime() }
function ouderData(){
  const wb=weekBegin(); const n=S.niv;
  const geoefend=Object.entries(S.ld).filter(([id,x])=>LD[id]&&(x.u||x.l||0)>=wb).map(([id,x])=>({ld:LD[id],x}));
  const subs={}; geoefend.forEach(({ld,x})=>{ const k=ld.dom+'|'+ld.sub; (subs[k]=subs[k]||{dom:ld.dom,sub:ld.sub,b:[],n:0}).b.push(x.b); subs[k].n+=x.n||0 });
  const lijst=Object.values(subs).map(s=>Object.assign(s,{gem:Math.round(s.b.reduce((a,b)=>a+b,0)/s.b.length)}));
  const sterk=lijst.filter(s=>s.gem>=70).sort((a,b)=>b.gem-a.gem).slice(0,3);
  let moeite=lijst.filter(s=>s.gem<55).sort((a,b)=>a.gem-b.gem).slice(0,3);
  const fbNieuw=fbOpen().filter(([k,f])=>(f.t||0)>=wb);
  if(!moeite.length){ const m={}; fbOpen().forEach(([k])=>{ const l=LD[k]; const key=l.dom+'|'+l.sub; m[key]=m[key]||{dom:l.dom,sub:l.sub,gem:ldS(k).b,b:[],n:0} }); moeite=Object.values(m).slice(0,2) }
  const min=Math.round((S.week&&S.week[weekId()]||0)/60);
  return {n,min,geoefend:geoefend.length,sterk,moeite,fbNieuw:fbNieuw.length,dom:DOMEINEN.map(d=>({d,b:domB(n,d.id)}))};
}
function ouderTekst(o){
  const naam=S.naam.split(' ')[0];
  const r=[`Geschiedenis op Niveau · weekoverzicht van ${naam} (${S.klas}), week van ${new Date(weekBegin()).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}`,'',
    `Niveau ${o.n}${NIVEAUS[o.n-1]&&NIVEAUS[o.n-1].ref?' ('+NIVEAUS[o.n-1].ref+')':''}. Deze week ${o.min} minuten geoefend aan ${o.geoefend} onderwerpen.`,
    'Per domein: '+o.dom.map(x=>`${x.d.naam}: ${stand(x.b)}`).join(', ')+'.',''];
  r.push('Gaat goed: '+(o.sterk.length?o.sterk.map(s=>subVan(s.dom,s.sub).naam).join(', '):'nog niets duidelijk sterk deze week; meer oefenen helpt.'));
  r.push('Kost nog moeite: '+(o.moeite.length?o.moeite.map(s=>subVan(s.dom,s.sub).naam).join(', '):'niets opvallends.'));
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null; if(tip) r.push('','Tip voor thuis: '+tip[S.niv<=6?0:1]);
  const niet=o.moeite[0]?NIET_DOEN[o.moeite[0].sub]:null; if(niet) r.push('Doe liever niet: '+niet);
  return r.join('\n');
}
SCHERMEN.ouders=function(){
  const o=ouderData(), naam=esc(S.naam.split(' ')[0]);
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null;
  const chip=s=>`<li><b style="color:${DOM[s.dom].k}">${esc(subVan(s.dom,s.sub).naam)}</b> <span class="zacht">${esc(DOM[s.dom].naam)}</span></li>`;
  const niet=o.moeite[0]?NIET_DOEN[o.moeite[0].sub]:null;
  return `<div class="wrap smal ouders"><div class="top"><h1>Voor ouders</h1><span class="chip">Week van ${new Date(weekBegin()).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}</span></div>
   <div class="kaart"><p style="margin-top:0">Dit is het weekoverzicht van <b>${naam}</b> (${esc(S.klas)}), nu op <b>niveau ${o.n}</b>${NIVEAUS[o.n-1]&&NIVEAUS[o.n-1].ref?' · '+esc(NIVEAUS[o.n-1].ref):''}.</p>
    <div class="statstrook"><div><b>${o.min}</b><span>minuten deze week</span></div><div><b>${o.geoefend}</b><span>onderwerpen geoefend</span></div><div><b>${o.fbNieuw}</b><span>nieuwe fouten om te herhalen</span></div></div>
    <div style="margin-top:14px">${o.dom.map(x=>`<div class="minirij"><span>${esc(x.d.kort||x.d.naam)}</span>${balk(x.b,x.d.k)}<b>${stand(x.b)}</b></div>`).join('')}</div></div>
   <div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--goed)">Gaat goed</span>${o.sterk.length?`<ul class="ouderlijst">${o.sterk.map(chip).join('')}</ul>`:`<p class="zacht">Deze week nog niets duidelijk sterk. Een paar korte oefenmomenten helpen al.</p>`}
    <span class="eyebrow" style="color:var(--fout);display:block;margin-top:14px">Kost nog moeite</span>${o.moeite.length?`<ul class="ouderlijst">${o.moeite.map(chip).join('')}</ul>`:`<p class="zacht">Niets opvallends.</p>`}</div>
   ${tip?`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Tip voor thuis</span><p>${esc(tip[S.niv<=6?0:1])}</p>${niet?`<p><b>Doe liever niet:</b> ${esc(niet)}</p>`:''}<p class="zacht klein">Kort en vaak werkt beter dan lang: tien minuten per dag is genoeg. Samen lezen en erover praten helpt het meest. Vraag vooral: "Hoe weet je dat?" Leert uw kind een regel anders dan u gewend bent? Laat het uitleggen; de school gebruikt vaste stappen.</p></div>`:''}
   <p class="zacht klein" style="margin-top:14px">Wat de woorden betekenen: <b>stevig</b> = gaat meestal goed, <b>op weg</b> = gaat steeds beter, <b>in opbouw</b> = net begonnen of nog lastig. Het niveau in de app is een indicatie, geen schooloordeel. Wie ziet wat: de docent ziet de voortgang en fouten van de klas; ouders zien alleen dit overzicht op het apparaat van hun kind.</p>
   <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="window.print()">Printen of als pdf bewaren</button><button class="knop zacht" onclick="ouderKopieer()">Tekst kopiëren</button><button class="knop zacht" onclick="go('home')">Terug</button></div></div>`;
};
function ouderKopieer(){ const t=ouderTekst(ouderData()); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>melding('Gekopieerd. Plak het in een mail of app.')).catch(()=>{ prompt('Kopieer deze tekst:',t) }) }
