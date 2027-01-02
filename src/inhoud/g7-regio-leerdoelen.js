// ===== Mijn regio: leerdoelen bij de uitgewerkte vensters van een regiocanon =====
// Eén leerdoel per uitgewerkt venster (id G.<canon>.<nr>). Deze leerdoelen staan in LD (zodat oefenen, foutenbank en
// herhalen werken), maar NIET in LDS: ze tellen niet mee voor de domeinen, de niveautoets en de instaptoets, want niet
// elke school heeft dezelfde regio. Oefenen gaat via de modus 'regio' (adaptief.js).
const REGIO_LDS = [];
DOM.G = {id:'G',naam:'Mijn regio',kort:'Regio',k:'#0f8a7e',ic:'📍'};
// aantal uitgewerkte vensters, ook als het regiobestand nog niet geladen is (REGIO_LAAD komt uit src/build.py)
// de korte naam staat al in de bundel, zodat knoppen kloppen voordat het regiobestand er is
if(typeof REGIO_LAAD!=='undefined') Object.keys(REGIO_LAAD).forEach(id=>{ if(REGIO[id]&&!REGIO[id].kort&&REGIO_LAAD[id][2]) REGIO[id].kort=REGIO_LAAD[id][2] });
const regioN = r => r.uitgewerkt.length||((typeof REGIO_LAAD!=='undefined'&&REGIO_LAAD[r.id])||[])[1]||0;
SUBDOMEINEN.G = REGIOS.filter(r=>regioN(r)).map(r=>({id:r.id,naam:r.naam}));
const regioLdId = (r,nr) => `G.${r.id.split('/')[1]}.${nr}`;
// ---------- je regio van vier kanten (kerndoel M&M po 25C, vo 24C; kerndoelen-advies 24-12, punt 6) ----------
// Geschiedenis (alle vensters op volgorde van tijd), economie, samenleving en aardrijkskunde. Een venster hoort bij een kant
// als de titel of de kern erover gaat (woordenlijsten hieronder; alleen deze twee velden, niet de hele les,
// zodat een woord als "meer" of "werkte" geen venster in de verkeerde groep zet). Aardrijkskunde per provincie: Topo op Niveau.
// De kijkvragen gaan over de omgeving van de school. Ze worden niet ingevuld of bewaard en vragen nooit waar een kind woont.
const KANT_WOORDEN = {
  werk:/(\w*fabriek\w*|\b(gas|zout|turf|zand|klei|ijzer|olie|grind|steenkool|veen)winning\b|\bzoutzied\w*|\bolie\b|\baardolie|\baardgas\w*|\bjaknikker\w*|\bcompagnie\w*|\bvoc\b|\bwic\b|\bbaksteenfabriek\w*|\bsteenbakker\w*|\bhotel\w*|kooplieden|kooplui|koopman|werkverschaffing|werklozen|werkloosheid|\bwerkplaats\w*|\bwerkers?\b|\bwerkgelegenheid|\w*handel\w*|\bverkocht\w*|\bverkopen\b|\benergie\b|\bgas\b|\bstapelrecht\w*|\bwerken\b|\b(voor|om) (te )?werk(en)?\b|\w*bollen\b|\bbollen\w*|\w*teelt\b|\bkoopm\w*|\w*industrie\w*|\bpottenbakker\w*|\brecreatie\w*|\b(papier|graan|olie|zaag|koren|snuif|run)molens?\b|\w*markt\w*|\bhaven(s|stad|steden|werk\w*|arbeid\w*|bedrijf\w*|gebied\w*)?\b|\w+haven\b|\w+havens\b|\w*investeerder\w*|\bkaarsen\b|\bvakantie\w*|\bvvv\b|\btoerist\w*|\btram\w*|\bgeld (staken|stak)\b|\baandel\w*|\w*bedrijven\b|\btuinder\w*|\bkassen\b|\bvee\b|\bveeteelt\w*|\bmelk\b|\bvlees\b|\bschapen\b|\bschaap\b|\w*leenbank\w*|\brabobank|\bbank(en)?\b|\bwerk (gaf|geven|kregen|vonden)\b|\w*warenhuis\w*|\bbazaar\b|\btrekvaart\w*|\bspoorstad\w*|\w*fabrikant\w*|\bboerenbedrijf\w*|\blandbouw\w*|\bvisserij|\bscheepvaart|\bschipper\w*|\bvissers?\b|\bwalvis\w*|\bharing\w*|\bmijn(en|bouw|werker\w*)?\b|\bsteenkool|\bturf\w*|\bvervening|\btextiel\w*|\bweverij\w*|\bwevers?\b|\bscheepsbouw|\bscheepswerf\w*|\bwinkel\w*|\w*bedrijf\w*|\bambacht\w*|\bbrouwerij\w*|\bbierbrouw\w*|\bbrouwer\w*|\bkaas\w*|\bgraan\w*|\btol\b|\btollen\b|\bnijverheid|\beconomi\w*|\bverdien\w*|\b(fabrieks|haven|land)?arbeiders? (die )?(werkten|staakten|verdienden|kregen loon)\w*|\b\w*arbeidersloon\w*|\b(fabrieks|haven|land|textiel)arbeiders?\b|\blonen\b|\bsteenbakkerij\w*|\bsuiker\w*|\btabak\w*|\bsigaren\w*|\bzuivel\w*|\w*veiling\w*|\w*toerisme\b|\btoeristen|\bbadgasten|\bmunt(slag|huis|meester|recht)\w*|\bmunten (sloeg|slaan|geslagen)\b|\brijk werd|\bwelvaart|\bvervoer\w*|\btrekschuit\w*|\bstoomtram\w*|\bspoorlijn\w*|\bspoorweg\w*|\btreinen\b|\btrein\b)/i,
  samen:/(\w*voetbal\w*|\b(dorps|schuil|dom|stads|hoofd)kerk\w*|\bjeugd\w*|\bjongeren|\bvrije tijd|\bzorg\b|\bkerk\w*|\bklooster\w*|\bmonniken|\bnonnen|\bschool(en|tje|tjes|kinderen|plicht|strijd|gebouw\w*)?\b|\bleerplicht|\bonderwijs|\bleerlingen|\barmen\b|\barmoede|\barmenzorg|\bweeshuis\w*|\bwezen\b|\bgeloven\b|\bgodsdienst\w*|\bvan elders\b|\w*sterfte\b|\bheks\w*|\bwees\w*|\bculturen\b|\bstadion\w*|\bopgevangen\b|\bvluchtelingen\b|\bbedelaars?\b|\bchristen\w*|\bkerstening\w*|\bvan mannen hielden\b|\bvervolg(d|de|den|ing|ingen)\b|\b(kwamen|komen) (hier )?wonen\b|\b(turkse|marokkaanse|italiaanse|spaanse) arbeiders?\b|\brellen\b|\w+school\b|\bscholen\w*|\bgasthuis\w*|\bziekenhuis\w*|\bvereniging\w*|\bjoden\b|\bjoods\w*|\bmigrant\w*|\bgastarbeider\w*|\bvluchteling\w*|\bfeest(en|dag\w*|je|elijk\w*)?\b|\w+feest\b|\barme (gezinnen|mensen|kinderen|inwoners|bewoners|vrouwen|mannen|oogpatiënten)\b|\bparochie\w*|\bvrouwelijk\w*|\braadslid\b|\braadsvrouw\w*|\w*kiesrecht\b|\bhbs\b|\bgymnasium\b|\buniversiteit\w*|\w+vereniging\w*|\bvrijwillig\w*|\bzorginstelling\w*|\w+zorg\b|\w*festival\w*|\bforensen\b|\bgezinnen\b|\bimmigrant\w*|\bmarokkan\w*|\bwoningwet\b|\bbetaalbare huizen\b|\bbedevaart\w*|\bhagenpre\w*|\bpre(ek|ken|diker\w*|dikant\w*)\b|\bprocessie\w*|\btraditie\w*|\bkermis\w*|\bcarnaval|\bsport\w*|\bstaking\w*|\bvrouwen\b|\bverzuiling|\bbevolking|\bbewoners\b|\bburgers\b|\bgilde\w*|\w*woningen\b|\w*bewoners\b|\bemigr\w*|\bnaar amerika\b|\bgronings\b|\bdrents\b|\btwents\b|\blimburgs\b|\bnedersaksisch\b|\bfries\b|\bzorg(de|den|en)? voor (arme|zieke|oude|wezen|kinderen|mensen|elkaar)\w*|\bbeperking\w*|\bwederdoper\w*|\bdoper\w*|\bmennist\w*|\bdoopsgezind\w*|\broze zaterdag|\bemancipatie\w*|\bdiaspora\b|\bwoningnood|\bgemeenschap\w*|\bdialect\w*|\w*taal\b|\btaol\b|\bnieuwkomers|\bmoluk\w*|\bindische\b|\bpriester\w*|\bpastoor\w*|\bdominee\w*|\babdij\w*|\bprotest\w*|\bhomo\w*|\blesbi\w*|\baids\b|\bpsv\b|\binwoners\b|\bkrant\w*|\bmuseum\b|\bvrijheid\w*|\brechten\b|\bstadsrechten|\bherindeling\w*|\bbestuur\w*|\bgeloof\w*|\bkatholie\w*|\bprotestant\w*|\bmoskee\w*|\bsynagoge\w*|\bslavernij|\btot slaaf)/i,
  land:/(\bdijk\w*|\b(maas|rijn|zee|lek|waal|ijssel|rivier|ring|winter|zomer|slaper|zuiderzee|band)dijk\w*|\bdrinkwater\b|\bdrooglegging|\w*gemalen\b|\bwaterwolf|\bverkaveling\b|\bzandrug\w*|\bopstuwde\b|\bplas\b|\w*plassen\b|\bpolder\w*|\bwater(s|snood\w*|staat|schap\w*|kering\w*|linie\w*|overlast|wegen|stand|molens?)?\b|\brivier\w*|\bzee(ën|dijk\w*|wering\w*|gat\w*|arm\w*|weg\w*)?\b|\bduin\w*|\boverstroming\w*|\bstormvloed\w*|\bdroogmak\w*|\bdrooggelegd|\binpoldering|\bingepolderd|\w*kanaal\b|\w*kanalen\b|\bvaart\b|\b(trek|willems|dieze|hoofd|zij|binnen|turf|veen|kolonie)vaart\b|\bkanaal\w*|\bhondsrug\w*|\b(rijn|maas|waal|ijssel|vecht|lek|schelde|eem|dommel|dinkel|regge|berkel)\b|\bbos\b|\bbossen\b|\bheuvel(rug)?s?\b|\bhoogste punt\b|\bbeek\b|\bbeken\b|\bterp\w*|\bwierde\w*|\bveen(gebied\w*|grond\w*|moeras\w*|kolonie\w*|koloniën|lijk\w*|derij\w*|en)?\b|\bvenen\b|\bheide\w*|\bbossen\b|\bijstijd\w*|\blandschap\w*|\bzandgrond\w*|\bzandverstuiving\w*|\bkleigrond\w*|\bmeren\b|\bplassen\b|\bwateren\b|\bhoogve(en|nen)\w*|\binpolder\w*|\bzuiderzee\w*|\b(stoom)?gemaal\b|\bgemalen\b|\bingedijkt\w*|\bindijk\w*|\bnationaal park\b|\blandgoed\w*|\bruilverkaveling|\bstuwwal\w*|\bgletsjer\w*|\bnatuur\w*|\beiland\b|\beilanden\b|\bkust\w*|\bdelta\w*|\buiterwaard\w*|\bbeken\b|\bbedijk\w*|\w*zeedijk\w*|\bmoeras\w*|\bontgonnen\b|\bontginn\w*|\w+svloed\b|\bkerstvloed|\bmidwintervloed|\bweiland\w*|\besdorp\w*|\bessen\b|\bboekweit)/i
};
const KANTEN = [
  {id:'tijd',ic:'🕰️',naam:'Geschiedenis',vraag:'Hoe was het vroeger?',
   uitleg:'Alle vensters van je regiocanon op een rij, van oud naar nieuw.',
   jong:['Welk gebouw bij school is heel oud?','Wie weet hoe het hier vroeger was?','Wat is bij school anders dan vroeger?'],
   oud:['Zoek het oudste gebouw bij je school. Hoe oud is het?','Welk venster uit je regiocanon zie je terug bij je school?','Wat is er rond je school veranderd in vijftig jaar?']},
  {id:'werk',ic:'💼',naam:'Economie',vraag:'Waar verdienden mensen hier hun geld mee?',
   uitleg:'Werk, handel, boeren, fabrieken en vervoer in je regio.',
   jong:['Welk werk doen mensen bij school?','Welke winkels zijn er bij school?','Welk werk deden mensen hier vroeger?'],
   oud:['Waar verdienden mensen hier vroeger hun geld mee? En nu?','Welke bedrijven en winkels zijn er dicht bij je school?','Waarom zit dat werk juist hier? Denk aan grond, water en wegen.']},
  {id:'samen',ic:'🤝',naam:'Samenleving',vraag:'Hoe leefden mensen hier samen?',
   uitleg:'Geloof, school, zorg, feesten, verenigingen en wie er kwamen wonen.',
   jong:['Waar komen mensen bij school samen?','Welk feest viert de plaats van je school?','Wie helpt mensen rond de school?'],
   oud:['Waar komen mensen bij je school samen: een kerk, sportclub of markt?','Wie kwamen hier vroeger wonen, en waarom?','Hoe zorgden mensen hier vroeger voor elkaar? En nu?']},
  {id:'land',ic:'🌳',naam:'Aardrijkskunde',vraag:'Hoe ziet het land eruit?',
   uitleg:'Water, dijken, veen, zand en natuur: hoe het land je regio heeft gevormd.',
   jong:['Welke natuur zie je bij school?','Waar spelen kinderen bij school buiten?','Waar is het bij school hoog of laag?'],
   oud:['Waaraan zie je of het land bij school hoog of laag ligt?','Welke dijk, rivier, kanaal of heuvel ligt dicht bij je school?','Hoe hebben mensen het landschap hier veranderd?']}
];
const KANT = id => KANTEN.find(k=>k.id===id);
// tijd: elk venster; de andere kanten volgens de woordenlijsten
// Een schildersschool is geen school: die woorden halen we eruit voordat we zoeken.
const KANT_GEEN_SCHOOL = /\b(haagse|bergense|oosterbeekse|larense|amsterdamse|utrechtse|groninger) school\b|\b(schilders|kunstenaars)school\b/gi;
// Met de hand nagekeken vensters (keuring 16, 24-12): + zet een kant erbij, - haalt hem weg. Sleutel: regio-id#venster.
const KANT_HANDMATIG = {
  'zeeland/zeeland#8':'+werk -land',          // Zoutzieden: zout maken (veen was alleen de brandstof)
  'zeeland/vlissingen#24':'-werk +samen',      // Havendorp: noodwoningen na de oorlog
  'noord-brabant/grave#45':'-werk +samen'      // rode en blauwe Dorp: wijk, genoemd naar de dakpannen
};
// Woorden die op iets anders lijken: 'de eerste boeren' (prehistorie, geen economie), het plein de Markt, 'behandelen', en gas, water en licht in huis (dat is geen landschap).
const KANT_SCHIJN = /\bmishandel\w*|\bburgers' zoo\b|\bkanaalgravers?\b|\bheuvels? van aarde\b|\bonder een heuvel\b|\bschoon water\b|\blangs het water\b|\blandschap vol kerken\b|\beerste boerderijen\b|\bop de markt\b|\bjagers (werden )?boeren( werden)?\b|\b(de )?eerste (jagers en )?(boeren|landbouwers)\b|\bprehistorische (boeren|landbouwers)\b|\bjagers en (boeren|landbouwers)\b|\b(in|bij) beek\b|\(beek\)|\bgrafheuvels?\b|\beerste (vaste )?bewoners\b|\baan de markt\b|\bbehandel\w*|\b(gas|stroom|licht|elektriciteit)(,| en) water\b|\bwater(,| en) (gas|stroom|licht|elektriciteit)\b|\bwaterleiding\w*|\bwatertoren\w*/gi;
// In de prehistorie gaan boeren over hoe mensen leefden, niet over economie.
const KANT_PREHISTORIE = /\b(steentijd|bronstijd|ijzertijd|ijstijd|prehistor\w*|hunebed\w*|vuistbijl\w*|neanderthal\w*|jagers|vlaardingencultuur|\d000 jaar geleden)/i;
// Boer, geld of loon telt alleen bij economie met een economisch woord erbij (keuring 16 r3: oorlog en plundering op boerderijen).
const KANT_BOER_LOS = /\b(boer|boeren|boerin\w*|boerderij\w*|geld|loon|lonen)\b/i;
const KANT_ECON = /\b(verdien\w*|handel\w*|bedrijf\w*|werk|werkten|akker\w*|vee|melk\w*|kaas|boter|graan|oogst\w*|\w*teelt|zuivel\w*|koeien|schapen|bewerk\w*|gewas\w*|mest|ploeg\w*|pacht\w*|verkoch\w*|verkopen|kopen|prijs|prijzen|armoede|rijk|welvaart)\b/i;
const KANT_BOER = /\b(\w*boer\w*|landbouw\w*)/gi;
const regioKanten = (c,rid) => { let t=(c.titel+' '+c.kern).replace(KANT_GEEN_SCHOOL,' ').replace(KANT_SCHIJN,' ');
  if(KANT_PREHISTORIE.test(t)) t=t.replace(KANT_BOER,' ');
  const naam=/\b(Willem|\w*meester|de) Heuvel\b|\bde Boer\b|\bLoon\b/g; t=t.replace(naam,' ');
  const ks=new Set(['werk','samen','land'].filter(k=>KANT_WOORDEN[k].test(t)));
  if(!ks.has('werk') && KANT_BOER_LOS.test(t) && KANT_ECON.test(t)) ks.add('werk');
  const h=rid&&KANT_HANDMATIG[rid+'#'+c.nr]; if(h) h.split(' ').forEach(x=>{ if(x[0]==='+') ks.add(x.slice(1)); if(x[0]==='-') ks.delete(x.slice(1)) });
  return ['tijd'].concat(['werk','samen','land'].filter(k=>ks.has(k))) };
// Topo op Niveau maakt per provincie "Landschap, wonen en werken" (thread 3). De link tonen we pas als die live staat.
const TOPO_OMGEVING_LIVE = true;   // live sinds 25-12 (Topo PR 98)
const TOPO_PROVINCIE = {groningen:'groningen',fryslan:'friesland',drenthe:'drenthe',overijssel:'overijssel',flevoland:'flevoland',gelderland:'gelderland',utrecht:'utrecht','noord-holland':'noord-holland','zuid-holland':'zuid-holland',zeeland:'zeeland','noord-brabant':'noord-brabant',limburg:'limburg'};
const topoProvincieNaam = r => { const p=TOPO_PROVINCIE[r.id.split('/')[0]]; return p?p.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join('-'):'' };
const topoOmgevingUrl = r => { const p=TOPO_PROVINCIE[r.id.split('/')[0]]; return p?`https://topoopniveau.nl/?omgeving=${p}`:'' };
// jaartal als tekst: negatieve jaren zijn jaren voor Christus (prehistorie)
const jaarTekst = j => j<0?`${-j} voor Christus`:String(j);
const uitDe = naam => /^De /.test(naam) ? esc(naam) : `de ${esc(naam)}`;
const regioVan = id => REGIOS.find(r=>r.uitgewerkt.length&&r.id.split('/')[1]===String(id).split('.')[1]);
// een vraag naar het precieze jaartal alleen als dat jaartal in de les staat (kwaliteitscontrole 1-1)
// kc31b (2-1-2027): groep 3 t/m 6 lezen de makkelijke les; dan alleen een jaarvraag als het jaartal in die les staat
const regioJong = () => typeof leeftijdNu==='function'&&['a','b'].includes(leeftijdNu());
const jaarVraagOk = (c,jong) => c.j>0&&(jong?[c.les&&c.les.jong]:[c.les&&c.les.jong,c.les&&c.les.oud]).some(t=>String(t||'').includes(String(c.j)));
// staat het antwoord (een woord of getal ervan) in de les? Voor jonge kinderen alleen vragen die ze uit hun eigen les kunnen halen
const antwInLes = (q,t) => { const T=String(t||'').toLowerCase(), g=String(q.goed).toLowerCase(), w=(g.match(/[a-z\u00e0-\u00ff0-9]+/g)||[]).filter(x=>x.length>=4||/\d/.test(x));
  return w.length?w.some(x=>T.includes(x)):T.includes(g) };
// jaarvraag: de titel van het venster erbij, behalve als de gebeurtenis die al noemt (geen dubbele kop)
const jaarKop = c => { const w=String(c.titel).toLowerCase().match(/[a-z\u00e0-\u00ff]{5,}/g)||[], g=String(c.g).toLowerCase(); return w.some(x=>g.includes(x))?c.g:`${esc(c.titel)}: ${c.g}` };
const jongVragen = c => c.vragen.map(lijstMC).filter(q=>antwInLes(q,c.les&&c.les.jong));
// grensjaar (500, 1000, 1500 ...): dan is het tijdvak ervoor of erna ook goed
const grensTv = c => TIJDVAKKEN.filter(x=>x.nr!==c.tv&&((x.van===c.j||x.tot===c.j)||(c.tvOok||[]).includes(x.nr))).map(x=>x.nr);
// koppelvraag: geen venster waarvan de plek ook in de titel of les van een ander gekozen venster staat
const plekKaal = c => String(c.plek&&c.plek.naam||'').toLowerCase().replace(/^(de|het|'t) /,'').trim();
const plekBotst = (x,y) => { const p=plekKaal(x), t=(y.titel+' '+(y.les?y.les.jong+' '+y.les.oud:'')).toLowerCase(); return p.length>=3&&t.includes(p) };
const koppelSet = (c,lijst) => { const ks=[c]; for(const x of lijst){ if(ks.length>=4) break; if(ks.every(y=>!plekBotst(x,y)&&!plekBotst(y,x)&&plekKaal(x)!==plekKaal(y))) ks.push(x) } return ks.length>=4?ks:null };
function regioVensterLD(r,c){
  const extra=c.vragen.map(lijstMC), t=TV(c.tv);
  const anderen=()=>r.uitgewerkt.filter(x=>x.nr!==c.nr);
  const ld=MC({id:regioLdId(r,c.nr),niv:5,dom:'G',sub:r.id,tv:c.tv,regio:r.id,venster:c.nr,naam:`${r.naam}: ${c.titel}`,open:true,kanten:regioKanten(c,r.id),
    uitleg:c.les.oud,
    maak:rr=>{
      // kwaliteitscontrole 1-1: geen open vraag meer (waarom-, menings- en inleefvragen niet nakijken; die blijven gespreksvraag)
      const jong=regioJong(), ex=jong?jongVragen(c):extra;
      const soorten=['hints','kern',...(jaarVraagOk(c,jong)?['jaar']:[]),'tijdvak',...(ex.length?['extra','extra','extra','extra']:[])];
      const s=rr.pick(soorten), a=anderen();
      if(s==='hints') return {vraag:`<b>Over welk venster uit ${uitDe(r.naam)} gaat dit?</b>${hintBlok(c.hints)}`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`Het gaat over het venster ${c.titel} (${c.periode}): ${c.kern}.`};
      if(s==='kern') return {vraag:`Welk venster uit ${uitDe(r.naam)} gaat hierover?<br><i>${Cap(c.kern)}.</i>`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`${c.titel}: ${c.kern}.`};
      if(s==='jaar') return {vraag:`In welk jaar gebeurde dit?<br><i>${jaarKop(c)}.</i>`,openVraag:`In welk jaar gebeurde dit? Typ het jaartal.<br><i>${jaarKop(c)}.</i>`,open:String(c.j),alt:[],goed:String(c.j),fout:a.filter(x=>x.j>0).map(x=>String(x.j)).filter(x=>x!==String(c.j)),uitleg:`${c.g} in ${c.j}.`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>`,openVraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>${TYP_TV}`,open:tvToon(c.tv),alt:tvAlt(c.tv).concat(...grensTv(c).map(tvAlt)),goed:tvNaam(c.tv),fout:buren(c.tv).filter(x=>!grensTv(c).includes(x.nr)).map(x=>tvNaam(x.nr)),uitleg:grensTv(c).length?`${Cap(jaarTekst(c.j))} ligt op de grens van tijdvak ${[c.tv].concat(grensTv(c)).sort((x,y)=>x-y).join(' en ')}. Allebei is goed.`:`${Cap(jaarTekst(c.j))} valt in tijdvak ${c.tv}, de tijd van ${tvKlein(t)} (${t.jaren}).`};
      if(s==='open'){ const [vraag,goed,...alt]=c.open; return {vraag,openVraag:vraag,open:goed,alt,goed,fout:a.map(x=>x.open[1]).filter(x=>x.toLowerCase()!==goed.toLowerCase()),uitleg:`${c.titel}: ${c.kern}.`} }
      const q=rr.pick(ex); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||`${c.titel}: ${c.kern}.`});
    },
    volgMaak:rr=>{ const k=anderen().filter(x=>Math.abs(x.j-c.j)>=25), a1=k.length?rr.pick(k):null, a2=a1?rr.pick(k.filter(x=>Math.abs(x.j-a1.j)>=25)):null; if(!a2) return null;
      const s=[a1,a2,c].sort((a,b)=>a.j-b.j);
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:s.map(x=>x.g+'.'),uitleg:s.map(x=>`${jaarTekst(x.j)}: ${x.g}`).join(' · ')} },
    // kc31b: 'Wat klopt er niet?' staat uit in de regio: de foute zin was de enige met een jaartal (te raden), en niet elk venster heeft één vaste gebeurtenis
    sabMaak:true?undefined:rr=>{ const o=rr.pick(anderen().filter(x=>x.j>0&&Math.abs(x.j-c.j)>=50)); if(!o) return null;
      const goedZ=[`${c.titel}: ${c.kern}.`,`Je kunt het zien bij: ${c.plek.naam}.`], pos=rr.int(0,2), z=goedZ.slice(); z.splice(pos,0,`${c.g} in ${o.j}.`);
      return {intro:`Drie zinnen over het venster <b>${esc(c.titel)}</b>.`,stappen:z,fout:pos,vraag:'Welk jaartal moet het zijn? Typ het jaartal.',juist:String(c.j),alt:[],uitleg:`${c.g} in ${c.j}, niet in ${o.j}.`} },
    koppel:!koppelSet(c,anderen())?undefined:(v,rr)=>{ const ks=koppelSet(c,rr.shuffle(anderen()))||koppelSet(c,anderen()); return {vraag:'Koppel elk venster aan de plek waar je het in het echt kunt zien.',paren:rr.shuffle(ks).map(x=>[x.titel,x.plek.naam])} }
  });
  // uitleg bij 'Dit ga je leren' en na een fout: de tekst voor de leeftijd van het kind (groep 5-6 de makkelijke)
  try{ Object.defineProperty(ld,'uitleg',{get:()=>typeof lesVoor==='function'&&typeof leeftijdNu==='function'?lesVoor(c,leeftijdNu()):c.les.oud,configurable:true,enumerable:true}) }catch(e){}
  const i=LDS.indexOf(ld); if(i>=0) LDS.splice(i,1);   // niet in LDS: telt niet mee voor domeinen en toetsen
  REGIO_LDS.push(ld); return ld;
}
REGIOS.forEach(r=>r.uitgewerkt.forEach(c=>regioVensterLD(r,c)));
