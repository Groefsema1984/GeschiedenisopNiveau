// ===== Kijken naar plaatjes (domein Bronnen, sub 'beeld') =====
// Bij geschiedenis hoort kijken: wie staat op dit schilderij, wat zie je, uit welk tijdvak komt het? De plaatjes staan in
// BEELDEN (g4-beeld-data.js): alleen publiek domein of CC0, op onze eigen site (map beeld/), met bron en licentie.
// Op elk niveau komen de plaatjes uit de tijdvakken die de leerling al gehad heeft; die van de eigen focus vaker.
// De alt-tekst verklapt het antwoord niet: een schermlezer leest "Afbeelding bij de vraag".
// Plaatjes die te veel op elkaar lijken om elkaars foute keuze te zijn (één goed antwoord).
// plaatjes die op elkaar lijken of elkaars antwoord half goed maken: nooit elkaars foute keuze
const BEELD_GROEPEN = [['monnik-schrijft','book-of-kells','utrechts-psalter','gutenberg-bijbel'],['denarius','karolingische-munt'],['nachtwacht','rembrandt']];
const BEELD_NIET_SAMEN = {}; BEELD_GROEPEN.forEach(g=>g.forEach(a=>{ BEELD_NIET_SAMEN[a]=g.filter(x=>x!==a) }));
const beeldMagSamen = (b,x) => !(BEELD_NIET_SAMEN[b.id]||[]).includes(x.id);
const BEELD_SOORT = {persoon:'Wie zie je op deze afbeelding?', plek:'Wat zie je op deze afbeelding?', voorwerp:'Wat zie je op deze afbeelding?', gebeurtenis:'Wat zie je op deze afbeelding?'};
// een naam typen bij een portret alleen bij personen uit de canon (die heeft de leerling geleerd), anders alleen meerkeuze
const typNaam = b => b.soort==='persoon'&&!!b.naam&&CANON.some(c=>c.naam.toLowerCase().includes(b.naam.toLowerCase())||(c.alt||[]).includes(b.naam.toLowerCase()));
// keuring 27-12: bij een getypte naam tellen dezelfde andere namen goed als bij de canonvraag ("Erasmus van Rotterdam", "prins Willem van Oranje")
const beeldAlt = b => { const c=b.naam&&CANON.find(x=>x.soort==='persoon'&&(x.naam.toLowerCase()===b.naam.toLowerCase()||(x.alt||[]).includes(b.naam.toLowerCase())));
  return (b.alt||[]).concat(c?[c.naam].concat(c.alt||[]):[]) };
// keuring 27-12: plaatjes waarin het antwoord als tekst staat (titelpagina "ENCYCLOPEDIE", "Karolus magnus", Engelse kop bij het slavenschip)
// krijgen geen vraag "wie of wat zie je?", wel de tijdvakvraag (als die eenduidig is, anders geenTv: dan doen ze hier niet mee) en de bronvraag
const TEKST_IN_BEELD = ['encyclopedie','karel-de-grote','slavenschip'];
const tekstInBeeld = b => TEKST_IN_BEELD.includes(b.id);
// ronde 28-12: bij de tijdvakvraag staat erbij wat je ziet (zonder naam of jaartal kon een kind het tijdvak niet weten)
const beeldOnder = b => `Je ziet ${b.wat}.`;
const beeldFig = b => `<img class="beeldvraag" src="beeld/${b.id}.jpg" width="${b.w}" height="${b.h}" alt="Afbeelding bij de vraag" loading="lazy" decoding="async">`;
const beeldBron = b => `<span class="zacht klein">Afbeelding: ${b.maker?b.maker+', ':''}${b.bron} (${b.licentie}).</span>`;
const beeldTot = n => Math.max(tvTot(n),3);   // groep 5 kent vanaf het begin ook Romeinen, monniken en ridders
const beeldenVoor = n => { const tot=beeldTot(n), f=FOCUS[n]; const l=BEELDEN.filter(b=>b.tv<=tot);
  return l.concat(l.filter(b=>f.includes(b.tv)), l.filter(b=>f.includes(b.tv))) };   // eigen tijdvakken drie keer zo vaak

// kc31b (2-1-2027): een persoon uit de canon die in twee tijdvakken leefde (Erasmus, Hugo de Groot, Aletta Jacobs) telt bij het plaatje
// net zo goed als bij het canonvenster; Columbus (1492) staat bij tijdvak 5, maar 4 is ook goed. Dat andere tijdvak is dan geen foute keuze.
const BEELD_OOK_TV = {columbus:[4]};
const beeldOokTv = b => { const c=CANON.find(c=>b.naam&&(c.naam===b.naam||c.naam===b.wat)); return (BEELD_OOK_TV[b.id]||[]).concat(c?overlapTv(c):[]).filter(x=>x!==b.tv) };
const beeldTvAlt = b => tvAlt(b.tv).concat(...beeldOokTv(b).map(tvAlt));
const beeldAnder = (b,n) => buren(b.tv,beeldTot(n)).filter(x=>!beeldOokTv(b).includes(x.nr)).slice(0,5);
const beeldOokUitleg = b => { const o=beeldOokTv(b); return o.length?` Tijdvak ${o.join(' en ')} is ook goed: ${b.soort==='persoon'?'deze persoon leefde ook in die tijd':'het ligt op de grens'}.`:'' };
for(let n=1;n<=12;n++){
  if(!BEELDEN.some(b=>b.tv<=beeldTot(n))) continue;
  MC({id:`R${n}.beeld`,niv:n,dom:'R',sub:'beeld',naam:'Kijken naar plaatjes uit het verleden',open:true,beeld:true,
    uitleg:'Een schilderij, foto of voorwerp is ook een bron. Kijk goed: wie of wat zie je, welke kleding, gebouwen of spullen? Daaraan herken je uit welk tijdvak het komt.',
    maak:r=>{ const pool=beeldenVoor(n).filter(x=>!tekstInBeeld(x)||(n>=2&&!x.geenTv)), b=r.pick(pool);   // tekst in beeld: alleen de tijdvakvraag
      const soortgenoten=BEELDEN.filter(x=>x.id!==b.id&&beeldMagSamen(b,x)&&x.soort===b.soort&&x.tv<=Math.max(beeldTot(n),b.tv+2));
      const anders=BEELDEN.filter(x=>x.id!==b.id&&beeldMagSamen(b,x)&&x.soort!=='persoon'&&b.soort!=='persoon'&&x.tv<=Math.max(beeldTot(n),b.tv+2));
      const uitleg=`${b.uitleg} ${beeldBron(b)}`;
      // jonge leerlingen (niveau 1-2) alleen 'wie of wat'; daarna ook 'uit welk tijdvak'
      const tijdvakVraag = n>=2 && !b.geenTv && (tekstInBeeld(b)||r.f()<.35);   // geenTv: jaartal en tijdvak van het onderwerp lopen uiteen
      if(tijdvakVraag){ const ander=beeldAnder(b,n);
        return {fig:beeldFig(b),vraag:`${beeldOnder(b)} Uit welk tijdvak komt wat je ziet?`,goed:tvNaam(b.tv),...FB(ander,x=>tvNaam(x.nr),fbTv),
          openVraag:`${beeldOnder(b)} Uit welk tijdvak komt wat je ziet?${TYP_TV}`,open:tvToon(b.tv),alt:beeldTvAlt(b),uitleg:uitleg+beeldOokUitleg(b),kern:'beeldbron '+b.id} }
      const fout=(b.soort==='persoon'?soortgenoten:soortgenoten.concat(anders)).map(x=>x.wat);
      const fbs=Object.fromEntries(BEELDEN.filter(x=>fout.includes(x.wat)).map(x=>[Cap(x.wat),x.soort==='persoon'?`${x.tv!==b.tv?`Die hoort bij tijdvak ${x.tv}. Wat je ziet, hoort bij tijdvak ${b.tv}.`:`Die hoort ook bij tijdvak ${x.tv}, maar dit is iemand anders.`} Let op kleding, houding en wat er om de persoon heen staat.`:`Dat ziet er anders uit.${x.tv!==b.tv?` Het hoort bij tijdvak ${x.tv}.`:''} Kijk nog eens goed naar de afbeelding.`]));
      return {fig:beeldFig(b),vraag:BEELD_SOORT[b.soort],goed:Cap(b.wat),fout:fout.map(Cap),fbs,
        openVraag:typNaam(b)?`${BEELD_SOORT.persoon} <span class="zacht klein">Typ de naam.</span>`:null,
        open:typNaam(b)?b.naam:null,alt:beeldAlt(b),uitleg,b,kern:'beeldbron '+b.id} },   // zelfde kern als de redeneervraag: niet samen in één ronde (de kop noemt de naam, keuring 16 1-1)
    // combinatievraag: twee vragen bij één plaatje (wie of wat, en uit welk tijdvak)
    tweeMaak:(r,v)=>{ const b=v.b; if(!b||b.geenTv||tekstInBeeld(b)) return null; const ander=beeldAnder(b,n);
      const zelfde=FB(BEELDEN.filter(x=>x.id!==b.id&&beeldMagSamen(b,x)&&(b.soort==='persoon')===(x.soort==='persoon')),x=>Cap(x.wat),x=>x.soort==='persoon'?`${x.tv!==b.tv?`Die hoort bij tijdvak ${x.tv}: de tijd van ${tvKlein(TV(x.tv))}.`:`Die hoort ook bij tijdvak ${x.tv}, maar dit is iemand anders.`} Let op kleding, houding en wat er om de persoon heen staat.`:`Dat ziet er anders uit. Kijk nog eens goed naar de afbeelding.`);
      return {intro:`<div class="figuur">${beeldFig(b)}</div>Bekijk de afbeelding en beantwoord twee vragen.`,uitleg:v.uitleg,
        delen:[{vraag:b.soort==='persoon'?'Wie zie je?':'Wat zie je?',goed:Cap(b.wat),...zelfde},{vraag:'Uit welk tijdvak komt het?',goed:tvNaam(b.tv),...FB(ander,x=>tvNaam(x.nr),fbTv)}]} },
    fig:v=>v.fig });
}

// ===== Een plaatje als bron: wanneer is het gemaakt, door wie en waarom? (vanaf niveau 5) =====
// Alleen plaatjes met 'gemaakt' (tijd = in de tijd zelf, later = later gemaakt) en 'wanneer'; sommige hebben ook een
// eigen redeneervraag over maker en bedoeling ('redeneer', zelfde vorm als lijstMC; sinds 1-1-2027 bij elk plaatje, zie g4-beeld-redeneer.js).
// Foto's van gebouwen van nu doen alleen met hun redeneervraag mee, niet bij 'in de tijd zelf of later'.
const BRONBEELD = BEELDEN.filter(b=>(b.gemaakt&&b.wanneer)||b.redeneer);
const bbGemaakt = b => b.wanneer?` Gemaakt: ${b.wanneer}.`:'';
// in de vraag alleen het moment ('rond 1474'), niet de redenering erachter ('lang na de kruistochten'): die moet het kind zelf maken
const wnr = b => b.stam||String(b.wanneer).split(',')[0];
// keuring 27-12: in de kijkvraag staat alleen wanneer het plaatje gemaakt is, niet wie of wat erop staat en niet de levensjaren.
// Het kind moet dus zelf op het plaatje zien wie of wat het is en uit welke tijd dat komt. Zonder echt jaartal of eeuw ('in de prehistorie',
// '200 jaar na de dood van Alexander') of als het verschil maar een paar jaar is (Columbus, Maria van Bourgondië) doet een plaatje hier niet mee.
const BB_ALLEEN_MET_NAAM = ['columbus','maria-van-bourgondie','kruistocht','kogge'];   // kruistocht: ridders bestonden in 1474 ook nog; kogge: zeilschepen voeren rond 1900 ook nog
const bbDatum = b => String(b.stam||b.wanneer).split(/,| \(/)[0].trim();
const bbKijk = b => !BB_ALLEEN_MET_NAAM.includes(b.id) && /\d|eeuw/.test(bbDatum(b)) && !/ na | dood /.test(bbDatum(b));
const BB_TIJD='In de tijd zelf: een primaire bron', BB_LATER='Later: een secundaire bron', BB_NOOIT='Dat kun je aan een plaatje nooit weten';
for(let n=5;n<=12;n++){
  const pool=BRONBEELD.filter(b=>b.tv<=beeldTot(n)); if(pool.length<6) continue;
  MC({id:`R${n}.beeldbron`,niv:n,dom:'R',sub:'beeld',naam:'Een plaatje als bron: wie maakte het, wanneer en waarom?',beeld:true,
    uitleg:'Ook een schilderij of foto is door iemand gemaakt. Dat gebeurde op een bepaald moment, met een bedoeling. Is het gemaakt in de tijd zelf, dan is het een primaire bron. Is het later gemaakt, dan heeft de maker het zich voorgesteld: een secundaire bron.',
    maak:r=>{ let b=r.pick(pool.concat(pool.filter(x=>x.redeneer)));
      if(b.redeneer&&r.f()<.6){ const q=lijstMC(b.redeneer); return {fig:beeldFig(b),vraag:`<b>${Cap(b.wat)}</b>. ${q.vraag}`,goed:q.goed,fout:q.fout,fbs:q.fbs,uitleg:`${b.uitleg}${bbGemaakt(b)} ${beeldBron(b)}`,kern:'beeldbron '+b.id} }
      // later gemaakte plaatjes zijn er weinig: kies er zo'n derde van de keren een, anders is 'in de tijd zelf' bijna altijd goed
      const kijk=pool.filter(x=>x.gemaakt&&bbKijk(x)), lat=kijk.filter(x=>x.gemaakt==='later');
      if(!b.gemaakt||!bbKijk(b)||(lat.length&&r.f()<.2)) b=r.pick(lat.length&&r.f()<.5?lat:kijk);   // nog weinig later gemaakte plaatjes: niet te vaak dezelfde
      const tijd=b.gemaakt==='tijd';
      return {fig:beeldFig(b),vraag:`Dit plaatje is gemaakt ${bbDatum(b)}. Kijk wie of wat je ziet. Is het plaatje gemaakt in de tijd zelf, of later?`,goed:tijd?BB_TIJD:BB_LATER,fout:[tijd?BB_LATER:BB_TIJD,BB_NOOIT],
        fbs:{[BB_LATER]:'Het plaatje is gemaakt toen het gebeurde of toen de persoon leefde. Dan is het een primaire bron.',[BB_TIJD]:'De maker was er zelf niet bij: het plaatje is pas later gemaakt. Dan is het een secundaire bron.',[BB_NOOIT]:'Dat kun je vaak wel weten. Kijk wanneer het plaatje gemaakt is en wanneer het gebeurde.'},
        uitleg:`${b.uitleg} Gemaakt: ${b.wanneer}. ${beeldBron(b)}`,kern:'beeldbron '+b.id} },
    // aantikken: welke plaatjes zijn later gemaakt? (minstens één van elke soort)
    tikMaak:r=>{ const l=r.shuffle(pool), g=l.filter(b=>b.gemaakt==='later'&&b.wanneer&&!/ na |dood/.test(wnr(b))),   // Alexander: '200 jaar na zijn dood' verklapt het
        t=l.filter(b=>b.gemaakt==='tijd'&&b.wanneer); if(!g.length||t.length<3) return null;
      const ng=Math.min(g.length,r.int(1,2)), z=r.shuffle(g.slice(0,ng).concat(t.slice(0,4-ng)));
      return {vraag:ng===1?'Tik de bron aan die <b>later</b> gemaakt is. De maker was er zelf niet bij.':'Tik de <b>twee</b> bronnen aan die <b>later</b> gemaakt zijn. De maker was er zelf niet bij.',woorden:z.map(b=>`${Cap(b.wat)}, gemaakt ${wnr(b)}`),goed:z.map((b,i)=>b.gemaakt==='later'?i:-1).filter(i=>i>=0),zinnen:true,
        uitleg:'Later gemaakt: '+z.filter(b=>b.gemaakt==='later').map(b=>b.wat).join(', ')+'. De makers waren er zelf niet bij: het zijn secundaire bronnen.'} },
    fig:v=>v.fig });
}

// ===== Kijkvragen bij een filmpje (sub 'film'): ongeveer één op de zes vragen bij slim oefenen =====
const filmFig = f => `<video class="filmvraag" src="film/${f.bestand}" controls playsinline preload="metadata" width="640" height="360"></video>`;
const FILMV = FILMS.flatMap(f=>f.vragen.map(x=>{ const d=x.split('|'); return {f,vraag:d[0],goed:d[1],fout:d.slice(2,5),sec:+d[5]||0,uitleg:d[6]||''} }));
for(let n=1;n<=12;n++){
  const pool=FILMV.filter(x=>x.f.tv<=tvTot(n)); if(!pool.length) continue;
  MC({id:`R${n}.film`,niv:n,dom:'R',sub:'film',naam:'Kijken en luisteren: een filmpje over het verleden',oefen:true,film:true,
    uitleg:'Kijk eerst het hele filmpje. Lees dan de vraag. Kijk zo nodig het stukje nog een keer.',
    maak:r=>{ const f=FILMS.filter(x=>x.tv<=tvTot(n)), foc=f.filter(x=>FOCUS[n].includes(x.tv)); const kies=r.pick(foc.length&&r.f()<.6?foc:f);
      const q=r.pick(FILMV.filter(x=>x.f===kies));
      return {fig:filmFig(kies),vraag:`Bekijk het filmpje. ${q.vraag}`,goed:q.goed,fout:q.fout,fb:`Kijk het stukje rond seconde ${q.sec} nog een keer en luister goed.`,uitleg:q.uitleg,_f:kies} },
    // combinatievraag: twee kijkvragen bij hetzelfde filmpje
    tweeMaak:(r,v)=>{ const qs=FILMV.filter(x=>x.f===v._f); if(qs.length<2) return null;
      return {intro:`<div class="figuur">${filmFig(v._f)}</div>Bekijk het filmpje en beantwoord twee vragen.`,uitleg:qs.slice(0,2).map(q=>q.uitleg).join(' '),
        delen:qs.slice(0,2).map(q=>({vraag:q.vraag,goed:q.goed,fout:q.fout,fb:`Kijk het stukje rond seconde ${q.sec} nog een keer. ${q.uitleg}`}))} },
    fig:v=>v.fig });
}
