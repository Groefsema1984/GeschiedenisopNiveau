// ===== Ouderoverzicht: wekelijks rapportje (sterk, moeite, tip voor thuis), te printen of te delen =====
// Gebruikt alleen wat al op het apparaat staat; er worden geen nieuwe persoonsgegevens verzameld.
// Tips: praten over vroeger, samen kijken naar sporen in de buurt en vragen stellen bij bronnen werken thuis het best.
// Per onderdeel: een tip voor groep 5-8 en een tip voor klas 1-3.
const THUISTIP = {
  eeuwen:['Oefen samen eeuwen met jaartallen die uw kind kent: in welke eeuw ben jij geboren? En opa?','Speel om de beurt: de een noemt een jaartal, de ander zegt de eeuw.'],
  ordenen:['Maak samen een tijdlijn van jullie eigen familie: geboortes, verhuizingen, vakanties.','Leg kaartjes met gebeurtenissen in de juiste volgorde op tafel.'],
  rekenen:['Reken samen: hoe lang geleden is jouw geboortejaar? En het jaar dat opa geboren werd?','Kijk op een gevelsteen of monument naar het jaartal en reken uit hoe oud het is.'],
  perioden:['Zet de tien tijdvakken op een strook papier op de koelkast en plak er plaatjes bij.','Vraag bij een film of boek: in welk tijdvak speelt dit?'],
  inhoud:['Bekijk samen een oude foto of brief: wat zie je precies, voordat je gaat uitleggen?','Vraag bij een bron: wat staat er letterlijk, en wat denk je erbij?'],
  maker:['Vraag bij een reclame of filmpje: wie heeft dit gemaakt en wat wil die maker dat jij denkt?','Vergelijk een foto van vroeger met een schilderij: wie maakte het en waarom?'],
  betrouwbaar:['Vergelijk samen twee berichten over hetzelfde nieuws. Waar zijn ze het over eens?','Vraag: was de maker erbij, en had die een reden om te overdrijven?'],
  kaart:['Zoek samen op een kaart waar jullie wonen. Wat gebeurde daar vroeger?','Kijk bij een verhaal over vroeger op de kaart: lag het aan zee, aan een rivier of op hoge grond?'],
  beeld:['Bekijk samen een oud schilderij of een oude foto (in een museum, boek of op internet). Vraag: wat zie je, en uit welke tijd komt het?','Laat uw kind uitleggen waaraan het de tijd herkent: kleding, gebouwen, vervoer of spullen.'],
  film:['Kijk samen een kort filmpje over het verleden en vraag daarna: wat is je het meest bijgebleven?','Laat uw kind in eigen woorden vertellen wat er in het filmpje gebeurde, in de goede volgorde.'],
  oorzaak:['Vraag bij een gebeurtenis in het nieuws: waardoor kwam dit, en wat zijn de gevolgen?','Zoek samen meer dan één oorzaak: bijna niets in de geschiedenis heeft maar één reden.'],
  verandering:['Vergelijk samen jullie straat of woonplaats met een oude foto: wat is veranderd, wat is gebleven?','Praat over iets wat al heel lang hetzelfde is, zoals een feestdag of een gebouw.'],
  wereld:['Zoek samen op de wereldkaart waar Japan, India, Zuid-Afrika en de Molukken liggen.','Vraag een opa of oma wat zij nog weten van de Koude Oorlog of de val van de Muur.'],
  kunst:['Kijk samen naar één schilderij, in een museum of op rijksmuseum.nl. Vraag eerst: wat zie je allemaal?','Vraag daarna: waarom zou de maker dit zo gemaakt hebben?'],
  herdenken:['Kijk samen op 4 mei om acht uur naar de twee minuten stilte, en praat erover.','Zoek samen een monument of struikelsteen in jullie buurt. Voor wie is die?'],
  perspectief:['Kies samen een gebeurtenis uit het nieuws. Hoe zou de ene kant erover praten, en hoe de andere kant?','Vraag bij een verhaal over vroeger: wie vertelt dit, en hoe zou de andere kant het vertellen?'],
  nu:['Zoek samen straatnamen in jullie buurt die naar het verleden verwijzen.','Vraag bij een feestdag of monument: waar komt dit vandaan?'],
  tv1:['Bezoek samen een hunebed of een museum met vondsten uit de prehistorie. Vraag: hoe weten we dit, als er nog niets werd opgeschreven?','Praat over het verschil tussen jagen en verzamelen en boeren. Wat veranderde er toen mensen op één plek gingen wonen?'],
  tv2:['Zoek samen op de kaart waar de Romeinen in Nederland woonden, langs de Rijn. Is er bij jullie in de buurt iets Romeins gevonden?','Vergelijk samen een Romeinse stad met jullie eigen woonplaats: wat is hetzelfde, wat is anders?'],
  tv3:['Bekijk samen een kasteel of een oude kerk. Wie woonde of bad daar, en wie werkte ervoor?','Praat over het leenstelsel: wie beschermde wie, en wat kreeg de heer ervoor terug?'],
  tv4:['Wandel door een oude binnenstad. Zie je nog een stadsmuur, poort of waag? Waarom bouwden steden die?','Praat over de opkomst van steden: waarom trokken mensen van het platteland naar de stad?'],
  tv5:['Zoek samen op een wereldkaart de ontdekkingsreizen van toen. Wat zochten de reizigers, en wat vonden ze?','Praat over de Opstand: waarom kwamen de Nederlanden in verzet tegen de Spaanse koning?'],
  tv6:['Bekijk samen een schilderij uit de Gouden Eeuw (online of in een museum). Wat zie je over het leven toen?','Praat over de VOC en de WIC: wie werd er rijk van, en wie betaalde de prijs? Denk ook aan de slavernij.'],
  tv7:['Vraag: wat betekenen vrijheid en gelijkheid voor jou? Zo dachten mensen in de tijd van de Franse Revolutie ook na.','Zoek samen uit wat Napoleon in Nederland veranderde, zoals achternamen en het kadaster.'],
  tv8:['Kijk samen naar oude foto\'s van fabrieken of de eerste trein. Hoe veranderde het werk van mensen?','Praat over kinderarbeid toen en nu: wat veranderde er en waarom?'],
  tv9:['Zoek samen een oorlogsmonument in de buurt en lees wat erop staat. Herdenken jullie op 4 mei?','Praat over de Tweede Wereldoorlog met een boek of film voor de leeftijd van uw kind. Vraag: wat zou jij gedaan hebben?'],
  tv10:['Vraag opa en oma hoe hun jeugd was: televisie, telefoon, school. Wat is er veranderd?','Praat over iets uit het nieuws en zoek samen uit wat er vroeger gebeurde dat ermee te maken heeft.'],
};
// Wat ouders beter niet doen: één zin per onderdeel.
const NIET_DOEN = {
  eeuwen:'Laat geen trucje gebruiken zonder te rekenen: 1600 hoort bij de 16e eeuw, 1601 bij de 17e eeuw.',
  ordenen:'Laat niet gokken; vraag eerst in welk tijdvak iets hoort.',
  rekenen:'Vergeet niet dat er geen jaar 0 is als je over het jaar 1 heen rekent.',
  perioden:'Laat de namen van de tijdvakken niet stampen zonder voorbeeld; koppel elk tijdvak aan één bekend verhaal.',
  inhoud:'Vertel niet meteen wat de bron betekent; laat eerst goed kijken.',
  maker:'Neem een bron niet zomaar aan als waarheid; vraag altijd wie de maker was.',
  betrouwbaar:'Zeg niet dat een bron "fout" is; vraag of hij betrouwbaar en bruikbaar is voor deze vraag.',
  kaart:'Wijs de plek niet meteen aan; vraag eerst waar uw kind denkt dat het ligt.',
  beeld:'Noem het antwoord niet meteen; vraag eerst wat uw kind zelf op het plaatje ziet.',
  film:'Zet het filmpje niet stil om het antwoord voor te zeggen; laat uw kind het stukje zelf nog eens kijken.',
  oorzaak:'Verwar niet "eerder gebeurd" met "de oorzaak"; vraag of het echt iets veroorzaakte.',
  verandering:'Kijk niet alleen naar wat veranderde; wat hetzelfde bleef is ook belangrijk.',
  wereld:'Laat uw kind eerst zelf vertellen wat het al weet; vul daarna aan met één voorbeeld.',
  kunst:'Zeg niet meteen wat het kunstwerk betekent; laat uw kind eerst zelf kijken en vertellen.',
  herdenken:'Maak herdenken niet te zwaar; vraag eerst wat uw kind al weet en wil weten.',
  perspectief:'Vraag eerst waarom iemand het zo zag. Bij slavernij of oorlog mag u daarna zeggen dat het onrecht was.',
  nu:'Leg niet alles zelf uit; laat uw kind eerst bedenken waarom iets er nog is.',
  tv1:'Laat de prehistorie niet als één korte periode voelen; het was verreweg de langste tijd van allemaal.',
  tv2:'Gooi Grieken en Romeinen niet op één hoop; vraag samen wat het verschil was.',
  tv3:'Laat de middeleeuwen niet alleen over ridders gaan; de meeste mensen waren boeren.',
  tv4:'Leer jaartallen niet los uit het hoofd; koppel ze aan een verhaal of plek.',
  tv5:'Maak ontdekkers niet alleen tot helden; vraag ook wat het betekende voor de mensen die al in die landen woonden.',
  tv6:'Noem de Gouden Eeuw niet alleen goud; bespreek ook de schaduwkanten.',
  tv7:'Laat revoluties niet als één dag voelen; het waren lange periodes met veel gebeurtenissen.',
  tv8:'Vergelijk het verleden niet alleen met nu ("wat dom"); vraag waarom mensen toen zo leefden.',
  tv9:'Laat geen beelden zien die te heftig zijn voor de leeftijd; begin met verhalen over gewone mensen.',
  tv10:'Zie de recente geschiedenis niet als "gewoon nu"; ook dit is geschiedenis, met oorzaken en gevolgen.',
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
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null; if(tip) r.push('','Tip voor thuis: '+tip[S.niv<=8?0:1]);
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
   ${ogKaart(naam)}
   <div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--goed)">Gaat goed</span>${o.sterk.length?`<ul class="ouderlijst">${o.sterk.map(chip).join('')}</ul>`:`<p class="zacht">Deze week nog niets duidelijk sterk. Een paar korte oefenmomenten helpen al.</p>`}
    <span class="eyebrow" style="color:var(--fout);display:block;margin-top:14px">Kost nog moeite</span>${o.moeite.length?`<ul class="ouderlijst">${o.moeite.map(chip).join('')}</ul>`:`<p class="zacht">Niets opvallends.</p>`}</div>
   ${tip?`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Tip voor thuis</span><p>${esc(tip[S.niv<=8?0:1])}</p>${niet?`<p><b>Doe liever niet:</b> ${esc(niet)}</p>`:''}<p class="zacht klein">Kort en vaak werkt beter dan lang: tien minuten per dag is genoeg. Samen praten over vroeger en samen op pad gaan helpt het meest. Vraag vooral: "Hoe weet je dat?" Leert uw kind een regel anders dan u gewend bent? Laat het uitleggen; de school gebruikt vaste stappen.</p></div>`:''}
   <p class="zacht klein" style="margin-top:14px">Wat de woorden betekenen: <b>stevig</b> = gaat meestal goed, <b>op weg</b> = gaat steeds beter, <b>in opbouw</b> = net begonnen of nog lastig. Het niveau in de app is een indicatie, geen schooloordeel. Wie ziet wat: de docent ziet de voortgang en fouten van de klas; ouders zien alleen dit overzicht op het apparaat van hun kind.</p>
   <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="window.print()">Printen of als pdf bewaren</button><button class="knop zacht" onclick="ouderKopieer()">Tekst kopiëren</button><button class="knop zacht" onclick="go('home')">Terug</button></div></div>`;
};
function ouderKopieer(){ const t=ouderTekst(ouderData()); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>melding('Gekopieerd. Plak het in een mail of app.')).catch(()=>{ prompt('Kopieer deze tekst:',t) }) }
