// ===== Plaatje op de tijdlijn (Sander 25-12: "plaatjes slepen naar het goede tijdvak") =====
// Het kind sleept een afbeelding uit de beeldbank naar het goede tijdvak op de tijdlijn, of tikt de afbeelding en dan het tijdvak.
// Onderbouwing (afgestemd met de keuring, 25-12):
// - de handeling betekent iets voor de leerstof: tijd ruimtelijk ordenen op een tijdlijn (embodied learning werkt alleen als de beweging bij het begrip past);
// - beeld en woord samen (dual coding, Paivio; multimedia-principe, Mayer 2009);
// - chronologisch redeneren aan de hand van kenmerken van de tijdvakken (tijdsbewustzijn, Van Boxtel & Van Drie);
// - directe feedback die naar het kenmerk in het plaatje wijst (Hattie & Timperley 2007);
// - vanaf niveau 5 soms "Waaraan zag je het?" na een goede plaatsing: zelfuitleg als generatieve strategie (Fiorella & Mayer 2016).
// Keuring 16 (25-12): eruit omdat ze bij twee tijdvakken passen (ENIAC 9/10, Bayeux 3/4), niet bij een kenmerk van het tijdvak horen
// (piramides bij tijdvak 2), of omdat de licentie op Commons niet zeker PD/CC0 is (Lascaux, bevrijding: de beeldbank zegt publiek domein,
// de keuring zag CC BY-SA en 'no known restrictions'; nog na te gaan). Herkeuring: ook de kruistocht (ridders lijken tijdvak 3) en de
// handschriften (monniken schreven ook in tijdvak 4) eruit. Tijdvak 3, 4 en 8 hebben nog geen plaatje dat maar bij één tijdvak past.
// Alleen plaatjes waarop je het kenmerk echt ziet (geen 'seductive details'): geen portretten, geen titelpagina, geen feestfoto,
// niet het Parthenon (in de steigers, met hijskraan). Elk plaatje is met de hand bekeken (25-12). Alleen de eerste poging telt (gewone mc-nakijk).
// PLAATS[id] = [wat je ziet (na "Zie je ..."), korte kenmerkzin voor "Waaraan zag je het?"]
const PLAATS = {
  'hunebed':['de grote zwerfstenen van een graf','Een graf van grote zwerfstenen'],
  'vuistbijl':['het werktuig van steen','Een werktuig van steen'],
  'colosseum':['de grote ronde arena met bogen','Een Romeinse arena met bogen'],
  'griekse-vaas':['de beschilderde Griekse vaas','Een vaas met Griekse figuren'],
  'denarius':['de zilveren munt met het hoofd van een keizer','Een munt met het hoofd van een keizer'],
  'beeldenstorm':['de mensen die beelden uit een kerk halen','Mensen vernielen beelden in een kerk'],
  'mercator-kaart':['de wereldkaart voor zeelieden, met Amerika erop','Een wereldkaart met Amerika erop'],
  'grachtenpand':['de grote huizen van kooplieden aan de gracht','Grote koopmanshuizen aan een gracht'],
  'versailles':['het enorme paleis van een koning','Een enorm paleis met tuinen'],
  'bastille':['de mensen die een gevangenis bestormen','Mensen bestormen een gevangenis'],
  'loopgraven':['de soldaten in een loopgraaf','Soldaten in een loopgraaf'],
  'rotterdam-1940':['de binnenstad die plat is gebombardeerd','Een stad in puin na een bombardement'],
  'maanlanding':['de astronaut op de maan','Een astronaut op de maan']
};
// kenmerken die ook op andere plaatjes te zien zijn (handgemaakte letters en tekeningen staan ook op prenten en kaarten): nooit als foute keuze bij "Waaraan zag je het?"
const PLAATS_NIET_ALS_AFLEIDER = [];
// bronnen: beeldbank (g4-beeld-data.js, alle PD of CC0, nagekeken 22-12); kenmerken van de tijdvakken uit TIJDVAKKEN (g0-data.js)
// keuring 16 (25-12): een tijdvak zonder eigen plaatje is nooit het goede antwoord; dan komt het ook niet als foute keuze op de tijdlijn
// (anders leert een kind dat tijdvak 3, 4 en 8 nooit kloppen). De rijen houden hun echte nummer.
const plaatsTv = () => new Set(BEELDEN.filter(b=>PLAATS[b.id]&&!b.geenTv).map(b=>b.tv));
const plaatsBeelden = n => BEELDEN.filter(b=>PLAATS[b.id]&&!b.geenTv&&b.tv<=Math.max(beeldTot(n),4));
// Niveau 1 (groep 5, begin) nog niet: daar is de tijdlijn nog nieuw. Vanaf niveau 2 alle tijdvakken die het kind al kent, minstens 1 t/m 4.
for(let n=2;n<=12;n++){
  if(plaatsBeelden(n).length<4) continue;
  MC({id:`T${n}.plaats`,niv:n,dom:'T',sub:'perioden',naam:'Plaatje op de tijdlijn',optiesOpVolgorde:true,beeld:true,proef:'plaats',
    uitleg:'Kijk goed naar de afbeelding. Wat zie je: gebouwen, kleding, spullen of een gebeurtenis? Zoek het tijdvak dat erbij past. Zet het plaatje daar op de tijdlijn.',
    plaats:v=>v.plaats, fig:v=>v.fig,
    // alleen bij de sleepvorm de sleepuitleg; bij meerkeuze en de spiegelvraag kun je niet slepen (keuring 16)
    vraag:(v,vorm)=>vorm==='plaats'?`${v.vraag} Sleep het plaatje naar dat tijdvak. Of tik op het tijdvak.`:v.vraag,
    maak:r=>{ const b=r.pick(plaatsBeelden(n)), [kijk,kenmerk]=PLAATS[b.id], tot=n>=9?10:Math.max(beeldTot(n),4,b.tv);
      const kand=TIJDVAKKEN.filter(x=>plaatsTv().has(x.nr)), tijd=kand.filter(x=>x.nr<=tot); kand.forEach(x=>{ if(tijd.length<4&&!tijd.includes(x)) tijd.push(x) });   // minstens 4 tijdvakken op de lijn
      const rijen=tijd.sort((a,c)=>a.nr-c.nr).map(x=>({nr:x.nr,t:tvNaam(x.nr),sub:x.jaren,goed:x.nr===b.tv,fb:x.nr===b.tv?'':`Zie je ${kijk}? Dat hoort bij tijdvak ${b.tv}.`}));
      // vanaf klas 1 bij meerkeuze: foute keuzes uit de tijdvakken ernaast (kwaliteitscontrole 1-1); de tijdlijn zelf blijft heel
      const ander=rijen.filter(x=>!x.goed), fout=(n>=9?ander.slice().sort((a,c)=>Math.abs(a.nr-b.tv)-Math.abs(c.nr-b.tv)).slice(0,4):ander).map(x=>x.t), fbs=Object.fromEntries(ander.map(x=>[x.t,x.fb]));
      // "Waaraan zag je het?" (zelfuitleg): het eigen kenmerk en twee kenmerken van plaatjes uit een ander tijdvak
      const anderK=r.shuffle(Object.keys(PLAATS).filter(id=>{ const x=BEELDEN.find(y=>y.id===id); return x&&x.tv!==b.tv&&!PLAATS_NIET_ALS_AFLEIDER.includes(id) })).slice(0,2).map(id=>PLAATS[id][1]);
      const waarom=n>=5&&r.f()<.5?{goed:kenmerk,kijk,keuzes:r.shuffle([kenmerk].concat(anderK))}:null;
      return {fig:beeldFig(b),vraag:'Uit welk tijdvak komt wat je ziet?',goed:tvNaam(b.tv),fout,fbs,
        plaats:{tv:b.tv,rijen,waarom},uitleg:`${b.uitleg} ${beeldBron(b)}`,kern:'beeldbron '+b.id} }});
}
