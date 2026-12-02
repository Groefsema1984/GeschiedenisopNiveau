// ===== Domeinen Tijdvakken (P), Canon van Nederland (C) en Begrippen (B) =====
// Per niveau komen de tijdvakken uit FOCUS aan bod. Op de basisschool (Niveau 1–8) heeft elk canonvenster een eigen
// leerdoel: is dat beheerst, dan licht het venster op de tijdlijn op. In de onderbouw (Niveau 9–12) staan de
// kenmerkende aspecten centraal en worden de vensters daaraan gekoppeld.
const buren = (nr,max=10) => TIJDVAKKEN.filter(x=>x.nr!==nr&&x.nr<=Math.max(max,4)).sort((a,b)=>Math.abs(a.nr-nr)-Math.abs(b.nr-nr));

// ---------- Tijdvakken ----------
function tijdvakLD(n,k){
  const t=TV(k), vo=n>=9;
  return MC({id:`P${n}.tv${k}`,niv:n,dom:'P',sub:'tv'+k,tv:k,naam:`Tijdvak ${k}: ${t.naam}${vo?' · kenmerkende aspecten':''}`,
    uitleg:`Tijdvak ${k} is de tijd van ${tvKlein(t)} (${t.jaren}). Kenmerkend: ${t.kenmerken.slice(0,3).map(x=>x.charAt(0).toLowerCase()+x.slice(1)).join('; ')}.`,
    maak:r=>{
      const vormen=['kenmerk','jaren','naam','venster'].concat(vo?['ka','ka','kavb','kauitleg']:[]);
      let soort=r.pick(vormen); const vs=CANON.filter(c=>c.tv===k); if(soort==='venster'&&!vs.length) soort='kenmerk';
      const ka=KA.filter(x=>x.tv===k); if(soort.startsWith('ka')&&!ka.length) soort='kenmerk';
      const ander=buren(k,tvTot(n));
      if(soort==='kenmerk'){ const m=r.pick(t.kenmerken); return {vraag:`Bij welk tijdvak hoort dit?<br><i>${m}.</i>`,goed:tvNaam(k),fout:ander.map(x=>tvNaam(x.nr)),uitleg:`Dit hoort bij tijdvak ${k}, de tijd van ${tvKlein(t)} (${t.jaren}).`} }
      if(soort==='jaren') return {vraag:`Welke jaren horen bij tijdvak ${k}, de tijd van ${tvKlein(t)}?`,goed:t.jaren,fout:ander.map(x=>x.jaren),uitleg:`De tijd van ${tvKlein(t)} loopt van ${t.jaren}.`};
      if(soort==='naam') return {vraag:`Welk tijdvak loopt van <b>${t.jaren}</b>?`,goed:`De tijd van ${tvKlein(t)}`,fout:ander.map(x=>`De tijd van ${tvKlein(x)}`),uitleg:`${t.jaren} is tijdvak ${k}, de tijd van ${tvKlein(t)}.`};
      if(soort==='venster'){ const c=r.pick(vs); return {vraag:`In welk tijdvak hoort <b>${c.naam}</b> (${c.jaar})?`,goed:tvNaam(k),fout:ander.map(x=>tvNaam(x.nr)),uitleg:`${c.naam}: ${c.kern}. Dat hoort bij tijdvak ${k}, de tijd van ${tvKlein(t)}.`} }
      const a=r.pick(ka), anderKa=KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3);
      if(soort==='ka') return {vraag:`Bij welk tijdvak hoort dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:tvNaam(k),fout:ander.map(x=>tvNaam(x.nr)),uitleg:`"${a.ka}" is kenmerkend aspect ${a.nr} van tijdvak ${k}. ${a.uitleg}`};
      if(soort==='kavb') return {vraag:`Bij welk kenmerkend aspect past dit voorbeeld?<br><i>${a.vb}</i>`,goed:a.ka,fout:anderKa.map(x=>x.ka),uitleg:`${a.vb} Dat is een voorbeeld van: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)} (tijdvak ${k}).`};
      return {vraag:`Wat betekent dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:a.uitleg,fout:anderKa.map(x=>x.uitleg),uitleg:`${a.ka}: ${a.uitleg.charAt(0).toLowerCase()+a.uitleg.slice(1)} Voorbeeld: ${a.vb}`};
    },
    koppel:(v,r)=>{ const ks=r.shuffle(TIJDVAKKEN.filter(x=>x.nr!==k&&x.nr<=Math.max(4,tvTot(n)))).slice(0,3).concat([t]); return {vraag:'Koppel elk tijdvak aan de goede jaren.',paren:r.shuffle(ks).map(x=>[`${x.nr}. ${x.naam}`,x.jaren])} }
  });
}
for(let n=1;n<=12;n++){
  // herhaling: op de basisschool komen ook de tijdvakken van het niveau ervoor terug
  const ks = n===8 ? [1,2,3,4,5,6,7,8,9,10] : n>=2&&n<=7 ? FOCUS[n].concat(FOCUS[n-1]) : FOCUS[n];
  ks.forEach(k=>tijdvakLD(n,k));
  // Niveau 1: nog maar één tijdvak; daarom ook het grote overzicht (tien tijdvakken met hun pictogram)
  if(n<=2) MC({id:`P${n}.overzicht`,niv:n,dom:'P',sub:'tv'+FOCUS[n][0],tv:FOCUS[n][0],naam:'De tien tijdvakken op een rij',
    uitleg:'De geschiedenis is verdeeld in tien tijdvakken. Elk tijdvak heeft een naam die vertelt wie er toen belangrijk waren, zoals jagers en boeren of monniken en ridders.',
    maak:r=>{ const t=r.pick(TIJDVAKKEN); return r.ja() ? {vraag:`Welk nummer heeft het tijdvak <b>${t.naam}</b>?`,goed:`Tijdvak ${t.nr}`,fout:buren(t.nr).map(x=>`Tijdvak ${x.nr}`),uitleg:`${t.naam} is tijdvak ${t.nr} (${t.jaren}).`}
      : {vraag:`Wat is de naam van tijdvak ${t.nr}?`,goed:t.naam,fout:buren(t.nr).map(x=>x.naam),uitleg:`Tijdvak ${t.nr} is de tijd van ${tvKlein(t)} (${t.jaren}).`} }});
}

// ---------- Canon: één leerdoel per venster (Niveau 1–8) ----------
function vensterLD(c){
  const t=TV(c.tv), extra=c.vragen.map(lijstMC);
  const anderen=()=>CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.niv-c.niv)<=2&&x.niv<=Math.max(c.niv,2));
  return MC({id:'C.'+c.nr,niv:c.niv,dom:'C',sub:'tv'+c.tv,tv:c.tv,venster:c.nr,naam:`Canonvenster ${c.nr}: ${c.naam}`,
    uitleg:c.uitleg,
    anders:()=>c.uitleg,
    maak:r=>{
      const soorten=['hints','kern','wat','tijdvak','jaar'].concat(extra.length?['extra','extra','extra']:[]);
      const s=r.pick(soorten), a=anderen();
      if(s==='hints'){ const zelfde=a.filter(x=>x.soort===c.soort); return {vraag:`Over welk canonvenster gaan deze aanwijzingen?<ul class="lijst">${c.hints.map(h=>`<li>${h}</li>`).join('')}</ul>`,goed:c.naam,fout:(zelfde.length>=3?zelfde:a).map(x=>x.naam),uitleg:`De aanwijzingen gaan over ${c.naam}: ${c.kern}.`} }
      if(s==='kern') return {vraag:`Welk canonvenster is dit?<br><i>${Cap(c.kern)}.</i>`,goed:c.naam,fout:a.map(x=>x.naam),uitleg:`${c.naam} (${c.jaar}): ${c.kern}.`};
      if(s==='wat') return {vraag:`Wie of wat was <b>${c.naam}</b>?`,goed:Cap(c.kern),fout:a.map(x=>Cap(x.kern)),uitleg:`${c.naam} (${c.jaar}): ${c.kern}.`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort <b>${c.naam}</b>?`,goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr)),uitleg:`${c.naam} (${c.jaar}) hoort bij tijdvak ${c.tv}, de tijd van ${tvKlein(t)}.`};
      if(s==='jaar') return {vraag:`Welke jaartallen horen bij <b>${c.naam}</b>?`,goed:c.jaar,fout:a.filter(x=>x.jaar!==c.jaar).map(x=>x.jaar),uitleg:`${c.naam}: ${c.jaar}. ${c.g} in ${jTekst(c.j)}.`};
      const q=r.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||c.uitleg});
    },
    koppel:(v,r)=>{ const ks=r.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk canonvenster aan de goede beschrijving.',paren:r.shuffle(ks).map(x=>[x.naam,Cap(x.kern)])} }
  });
}
CANON.forEach(vensterLD);
// Niveau 1 heeft maar twee vensters: daar ook een leerdoel over wat de canon is
MC({id:'C1.canon',niv:1,dom:'C',sub:'tv1',tv:1,naam:'Wat is de Canon van Nederland?',uitleg:'De Canon van Nederland is een lijst van vijftig vensters: personen, gebeurtenissen en voorwerpen die samen het verhaal van Nederland vertellen. Elk venster hoort bij een tijdvak.',
  maak:r=>lijstMC(r.pick(['Wat is de Canon van Nederland?|Een lijst van vijftig belangrijke onderwerpen uit de geschiedenis van Nederland|Een groot kanon uit de Gouden Eeuw|Een boek met alle koningen|Een museum in Amsterdam|uitleg:De canon heeft vijftig vensters, van Trijntje tot het Oranjegevoel.',
    'Hoeveel vensters heeft de Canon van Nederland?|50|10|12|100|uitleg:De canon heeft vijftig vensters.',
    'Wat is het oudste venster van de canon?|Trijntje|De hunebedden|Karel de Grote|De Romeinse limes|uitleg:Trijntje leefde rond 5500 v.Chr. en is het oudste venster.',
    'Waarom heet een onderwerp in de canon een venster?|Je kijkt erdoor naar een stukje van het verleden|Het hangt in een museum achter glas|Het is gemaakt van glas|Je mag het alleen van buiten bekijken|uitleg:Een venster is als een raam: je kijkt erdoorheen naar een stukje geschiedenis.',
    'Welk venster gaat over de eerste boeren in Nederland?|De hunebedden|Trijntje|De Hanze|Anne Frank|uitleg:De hunebedden werden gebouwd door de eerste boeren.']))});

// ---------- Canon verdiept (Niveau 9–12): vensters en kenmerkende aspecten ----------
for(let n=9;n<=12;n++) FOCUS[n].forEach(k=>{
  const vs=CANON.filter(c=>c.tv===k); if(!vs.length) return;
  MC({id:`C${n}.tv${k}`,niv:n,dom:'C',sub:'tv'+k,tv:k,naam:`Canon verdiept: tijdvak ${k}`,
    uitleg:`De vensters uit tijdvak ${k} zijn voorbeelden van de kenmerkende aspecten van de tijd van ${tvKlein(TV(k))}. Met een venster kun je een kenmerkend aspect uitleggen.`,
    maak:r=>{ const c=r.pick(vs), a=KAN[c.ka], s=r.pick(['ka','ka','venster','extra','hints']);
      const kaFout=KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3).map(x=>x.ka), vFout=CANON.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3).map(x=>x.naam);
      if(s==='ka'&&a) return {vraag:`Bij welk kenmerkend aspect past het canonvenster <b>${c.naam}</b>?`,goed:a.ka,fout:kaFout,uitleg:`${c.naam}: ${c.kern}. Dat past bij: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)} (tijdvak ${k}).`};
      if(s==='venster'&&a) return {vraag:`Welk canonvenster is een voorbeeld van dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:c.naam,fout:vFout,uitleg:`${c.naam} (${c.jaar}) is een voorbeeld: ${c.kern}.`};
      if(s==='hints') return {vraag:`Over welk canonvenster gaat dit?<br><i>${c.hints[0]} ${c.hints[1]}</i>`,goed:c.naam,fout:CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.tv-k)<=2).map(x=>x.naam),uitleg:`Het gaat over ${c.naam}: ${c.kern}.`};
      const q=lijstMC(r.pick(c.vragen)); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||c.uitleg}); },
    anders:()=>vs.map(c=>`<b>${c.naam}</b>: ${c.kern}.`).join(' ')
  });
});

// ---------- Begrippen ----------
// 'begrip|betekenis' (po = basisschool, vo = onderbouw)
const BEGRIPPEN = {
 1:{po:['jager-verzamelaar|iemand die rondtrekt en leeft van jagen, vissen en verzamelen','nomade|iemand die geen vaste woonplaats heeft en rondtrekt','landbouw|het verbouwen van gewassen zoals graan','veeteelt|het houden van dieren zoals koeien, schapen en geiten','hunebed|een grafkamer van grote zwerfkeien','prehistorie|de tijd waarin mensen nog niet konden schrijven','archeoloog|iemand die resten uit het verleden opgraaft en onderzoekt'],
    vo:['landbouwsamenleving|een samenleving waarin de meeste mensen leven van het verbouwen van gewassen en het houden van vee','vuursteen|harde steen waarvan werktuigen zoals bijlen en messen werden gemaakt','landbouwrevolutie|de overgang van jagen en verzamelen naar landbouw en een vaste woonplaats','bronstijd|de periode waarin mensen werktuigen gingen maken van brons']},
 2:{po:['Romeinen|het volk uit Rome dat een groot rijk veroverde','limes|de grens van het Romeinse Rijk, in Nederland langs de Rijn','castellum|een Romeins fort langs de grens','Germanen|volken die ten noorden van de Rijn woonden','democratie|een bestuur waarbij het volk meebeslist','tempel|een gebouw waarin goden werden vereerd'],
    vo:['stadstaat|een stad die met het land eromheen een eigen staat vormt, zoals Athene','burgerschap|de rechten en plichten die je hebt als lid van een staat','romanisering|het overnemen van de Romeinse manier van leven door andere volken','monotheïsme|het geloof in één god','polytheïsme|het geloof in meerdere goden','filosoof|iemand die nadenkt over de wereld en zoekt naar verklaringen']},
 3:{po:['monnik|een man die in een klooster leeft voor zijn geloof','klooster|een gebouw waar monniken of nonnen samenwonen en bidden','ridder|een soldaat te paard die zijn heer diende','bekeren|iemand overhalen een ander geloof aan te nemen','hofstelsel|een systeem waarbij boeren op het land van een heer werken','horige|een boer die op het land van een heer moest werken en niet zomaar weg mocht','leenstelsel|een heer geeft land in leen aan een leenman in ruil voor trouw en hulp'],
    vo:['vazal|iemand die land in leen kreeg van een heer en hem trouw beloofde','feodaal|georganiseerd volgens het leenstelsel, met heren en vazallen','zelfvoorzienend|alles wat je nodig hebt zelf maken en verbouwen, zonder handel','islam|het geloof dat in de zevende eeuw door de profeet Mohammed werd verkondigd','domein|het landgoed van een heer met een hof en akkers','missionaris|iemand die andere volken bekeert tot zijn geloof']},
 4:{po:['stadsrechten|rechten die een stad kreeg van de heer, zoals een eigen bestuur en markt','gilde|een vereniging van ambachtslieden met hetzelfde beroep','ambacht|een beroep waarbij je met je handen iets maakt','kruistocht|een tocht van christelijke ridders om Jeruzalem te veroveren','Hanze|een samenwerking van handelssteden rond de Noordzee en Oostzee','kasteel|een versterkt huis van een edelman'],
    vo:['burgerij|de inwoners van een stad met burgerrecht, zoals kooplieden en ambachtslieden','centralisatie|het bundelen van de macht bij één centraal bestuur','investituurstrijd|de strijd tussen paus en keizer over wie bisschoppen mocht benoemen','staatsvorming|het ontstaan van een staat met één bestuur, één wet en één leger','agrarisch-urbane samenleving|een samenleving met zowel boeren op het platteland als steden met handel']},
 5:{po:['ontdekkingsreis|een reis naar onbekende gebieden over zee','boekdrukkunst|het drukken van boeken met losse letters, uitgevonden rond 1450','renaissance|de tijd waarin men opnieuw keek naar de kunst en kennis van de Grieken en Romeinen','beeldenstorm|het vernielen van beelden in katholieke kerken in 1566','protestant|een christen die zich afkeerde van de katholieke kerk','Opstand|de strijd van de Nederlanden tegen de Spaanse koning'],
    vo:['reformatie|de hervorming van de kerk waardoor protestantse kerken ontstonden','humanisme|een beweging van geleerden die de klassieke teksten bestudeerden en de mens centraal zetten','expansie|uitbreiding van macht of gebied','aflaat|een bewijs van de kerk dat je minder straf kreeg voor je zonden','inquisitie|een rechtbank van de katholieke kerk die ketters vervolgde']},
 6:{po:['regent|een rijke burger die de stad of het land bestuurde','Republiek|een land zonder koning, zoals de Zeven Verenigde Nederlanden','stadhouder|de legeraanvoerder en belangrijkste bestuurder van een gewest in de Republiek','Gouden Eeuw|de zeventiende eeuw, toen de Republiek rijk werd door handel','kolonie|een gebied in een ander werelddeel dat bestuurd wordt door een ander land','plantage|een grote boerderij in de koloniën waar tot slaaf gemaakte mensen moesten werken'],
    vo:['absolutisme|een bestuursvorm waarbij een vorst alle macht heeft','handelskapitalisme|een economie waarin kooplieden geld investeren in handel om winst te maken','aandeelhouder|iemand die een deel van een bedrijf bezit en meedeelt in de winst','wetenschappelijke revolutie|de verandering waarbij kennis werd gezocht met waarnemingen en proeven','monopolie|het recht om als enige te handelen in een product of gebied']},
 7:{po:['pruik|kunstmatig haar dat rijke mensen droegen','verlichting|een stroming die vond dat mensen hun verstand moesten gebruiken','revolutie|een snelle, grote verandering, vaak met geweld tegen het bestuur','patriot|iemand die in de achttiende eeuw meer invloed voor burgers wilde','slavernij|het bezitten en verhandelen van mensen alsof ze eigendom zijn','Keti Koti|het feest en de herdenking van het einde van de slavernij op 1 juli'],
    vo:['abolitionisme|de beweging die de slavernij wilde afschaffen','grondrechten|rechten die voor iedereen gelden, zoals vrijheid van meningsuiting','scheiding der machten|het verdelen van de macht over wetgevende, uitvoerende en rechtsprekende organen','ancien régime|de oude orde voor de Franse Revolutie, met een vorst, adel en geestelijkheid','verlicht absolutisme|een vorst met alle macht die wel regeerde volgens de ideeën van de verlichting']},
 8:{po:['industrialisatie|het ontstaan van fabrieken waar machines producten maken','stoommachine|een machine die werkt op stoom van verwarmd water','fabriek|een gebouw waar met machines veel producten tegelijk worden gemaakt','grondwet|de belangrijkste wet van een land, waar andere wetten zich aan moeten houden','kinderarbeid|werk dat kinderen moeten doen in plaats van naar school te gaan','kiesrecht|het recht om te stemmen bij verkiezingen'],
    vo:['sociale kwestie|de vraag hoe de slechte leef- en werkomstandigheden van arbeiders konden verbeteren','imperialisme|het streven van landen om gebieden in andere werelddelen te veroveren','emancipatie|het streven van een groep naar gelijke rechten','liberalisme|een stroming die vindt dat de overheid de vrijheid van mensen zo min mogelijk moet beperken','socialisme|een stroming die opkomt voor de arbeiders en gelijkheid wil','ministeriële verantwoordelijkheid|ministers zijn verantwoordelijk voor wat de regering doet, niet de koning']},
 9:{po:['wereldoorlog|een oorlog waarin landen uit de hele wereld meevechten','neutraal|niet meedoen aan een oorlog en geen partij kiezen','bezetting|een land is door een vijandelijk leger ingenomen','verzet|mensen die in het geheim tegen de bezetter vechten','onderduiken|je verstoppen zodat de vijand je niet kan vinden','Holocaust|de moord op ongeveer zes miljoen Joden door de nazi\'s'],
    vo:['totalitarisme|een staat waarin één partij alle macht heeft en het hele leven van mensen controleert','nationaalsocialisme|de racistische ideologie van Hitler en de nazi\'s','propaganda|eenzijdige informatie om mensen te beïnvloeden','genocide|het opzettelijk vermoorden van een heel volk of een hele groep','crisis|een tijd waarin het economisch slecht gaat en veel mensen werkloos zijn','collaboratie|samenwerken met de vijand of de bezetter','dekolonisatie|het onafhankelijk worden van koloniën']},
 10:{po:['Deltawerken|dammen en stormvloedkeringen die Zeeland en Zuid-Holland beschermen tegen de zee','welvaart|de mate waarin mensen genoeg geld en spullen hebben','gastarbeider|iemand die uit een ander land kwam om hier tijdelijk te werken','Europese Unie|een samenwerking van Europese landen','onafhankelijk|een land bestuurt zichzelf en is geen kolonie meer','internet|een wereldwijd netwerk van computers'],
    vo:['Koude Oorlog|de spanning tussen de Verenigde Staten en de Sovjet-Unie na 1945, zonder rechtstreekse oorlog','verzorgingsstaat|een staat die zorgt voor inkomen en zorg als je ziek, oud of werkloos bent','pluriforme samenleving|een samenleving met veel verschillende groepen, geloven en meningen','Europese integratie|het steeds nauwer samenwerken van Europese landen','IJzeren Gordijn|de grens die Europa na 1945 verdeelde in een Oost- en een West-blok','ontzuiling|het verdwijnen van de scheiding van de samenleving in zuilen']}
};
const begr = (k,lv) => (BEGRIPPEN[k][lv]||[]).map(x=>{ const [b,u]=x.split('|'); return {b,u} });
function begripLD(n,k,lv){
  const eigen=begr(k,lv).concat(lv==='vo'?begr(k,'po'):[]);
  const anderen=()=>eigen.concat(begr(k===1?2:k-1,lv),begr(k===10?9:k+1,lv));
  return MC({id:`B${n}.tv${k}`,niv:n,dom:'B',sub:'tv'+k,tv:k,naam:`Begrippen bij tijdvak ${k}: ${TV(k).naam}`,open:true,
    uitleg:`Bij de tijd van ${tvKlein(TV(k))} horen begrippen als ${eigen.slice(0,3).map(x=>x.b).join(', ')}. Ken je de betekenis, dan begrijp je de verhalen en de toetsvragen beter.`,
    maak:r=>{ const x=r.pick(eigen); return {vraag:`Welk begrip hoort bij deze uitleg?<br><i>${Cap(x.u)}.</i>`,goed:x.b,fout:anderen().filter(y=>y.b!==x.b).map(y=>y.b),open:x.b,alt:[x.b.toLowerCase(),'de '+x.b,'het '+x.b,'een '+x.b],uitleg:`${Cap(x.b)}: ${x.u}.`} },
    koppel:(v,r)=>{ const ks=r.shuffle(eigen).slice(0,4); return {vraag:'Koppel elk begrip aan de goede betekenis.',paren:ks.map(x=>[x.b,Cap(x.u)])} }
  });
}
for(let n=1;n<=12;n++){
  const ks = n===8 ? [10,1,2,3,4,5,6,7,8,9] : n>=2&&n<=7 ? FOCUS[n].concat(FOCUS[n-1]) : FOCUS[n];
  ks.forEach(k=>begripLD(n,k,n>=9?'vo':'po'));
}
