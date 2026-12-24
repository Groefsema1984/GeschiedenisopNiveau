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
  werk:/(\w*fabriek\w*|\w*winning\b|kooplieden|kooplui|koopman|werkverschaffing|werklozen|werkloosheid|\bwerkplaats\w*|\bwerkers?\b|\bwerkgelegenheid|\bhandel\w*|\bkoopm\w*|\bindustrie\w*|\bmarkt\w*|\bhaven\w*|\bboerderij\w*|\bboerenbedrijf\w*|\blandbouw\w*|\bvisserij|\bscheepvaart|\bschipper\w*|\bvissers?\b|\bwalvis\w*|\bharing\w*|\bmolens?\b|\bmijn(en|bouw|werker\w*)?\b|\bsteenkool|\bturf\w*|\bvervening|\btextiel\w*|\bweverij\w*|\bwevers?\b|\bscheepsbouw|\bscheepswerf\w*|\bwinkel\w*|\bbedrijf\w*|\bambacht\w*|\bbrouwerij\w*|\bbier\b|\bkaas\w*|\bgraan\w*|\btol\b|\btollen\b|\bnijverheid|\beconomi\w*|\bverdien\w*|\barbeiders?\b|\bloon\b|\blonen\b|\bsteenbakkerij\w*|\bsuiker\w*|\btabak\w*|\bsigaren\w*|\bzuivel\w*|\bveiling\w*|\btoerisme|\btoeristen|\bbadgasten|\bmunten?\b|\bgeld\b|\brijk werd|\bwelvaart|\bvervoer\w*|\btrekschuit\w*|\bstoomtram\w*|\bspoorlijn\w*|\bspoorweg\w*|\btreinen\b|\btrein\b)/i,
  samen:/(\w*voetbal\w*|\b(dorps|schuil|dom|stads|parochie|hoofd)kerk\w*|\bjeugd\w*|\bjongeren|\bvrije tijd|\bzorg\b|\bkerk\w*|\bklooster\w*|\bmonniken|\bnonnen|\bschool\w*|\bonderwijs|\bleerlingen|\barmen\b|\barmoede|\barmenzorg|\bweeshuis\w*|\bwezen\b|\bgasthuis\w*|\bziekenhuis\w*|\bvereniging\w*|\bjoden\b|\bjoods\w*|\bmigrant\w*|\bgastarbeider\w*|\bvluchteling\w*|\bfeest\w*|\bkermis\w*|\bcarnaval|\bsport\w*|\bstaking\w*|\bvrouwen\b|\bkiesrecht|\bverzuiling|\bbevolking|\bbewoners\b|\bburgers\b|\bgilde\w*|\bwoningen\b|\bwoningnood|\bgemeenschap\w*|\bdialect\w*|\btaal\b|\bkrant\w*|\bmuseum\b|\bvrijheid\w*|\brechten\b|\bstadsrechten|\bgemeente\w*|\bbestuur\w*|\bgeloof\w*|\bkatholie\w*|\bprotestant\w*|\bmoskee\w*|\bsynagoge\w*|\bslavernij|\btot slaaf)/i,
  land:/(\bdijk\w*|\bpolder\w*|\bwater(s|snood|staat|schap\w*|kering\w*|linie\w*|overlast|wegen|stand|molens?)?\b|\brivier\w*|\bzee(ën|dijk\w*|wering\w*|gat\w*|arm\w*|weg\w*)?\b|\bduin\w*|\boverstroming\w*|\bstormvloed\w*|\bdroogmak\w*|\bdrooggelegd|\binpoldering|\bingepolderd|\bkanaal\b|\bkanalen\b|\bvaart\b|\bterp\w*|\bwierde\w*|\bveen(gebied\w*|grond\w*|moeras\w*|kolonie\w*|koloniën|lijk\w*|derij\w*|en)?\b|\bvenen\b|\bheide\w*|\bbossen\b|\bijstijd\w*|\blandschap\w*|\bzandgrond\w*|\bzandverstuiving\w*|\bkleigrond\w*|\bmeren\b|\bruilverkaveling|\bstuwwal\w*|\bgletsjer\w*|\bnatuur\w*|\beiland\b|\beilanden\b|\bkust\w*|\bdelta\w*|\buiterwaard\w*|\bbeek\b|\bbeken\b|\besdorp\w*|\bessen\b|\bboekweit)/i
};
const KANTEN = [
  {id:'tijd',ic:'🕰️',naam:'Geschiedenis',vraag:'Hoe was het vroeger?',
   uitleg:'Alle vensters van je regiocanon op een rij, van oud naar nieuw.',
   jong:['Welk gebouw bij jouw school is heel oud?','Vraag opa of oma: hoe was het vroeger?','Wat is er nu anders dan vroeger?'],
   oud:['Zoek het oudste gebouw bij je school. Hoe oud is het?','Welk venster uit je regiocanon zie je nog terug in je buurt?','Wat is de laatste vijftig jaar veranderd in je dorp of stad?']},
  {id:'werk',ic:'💼',naam:'Economie',vraag:'Waar verdienden mensen hier hun geld mee?',
   uitleg:'Werk, handel, boeren, fabrieken en vervoer in je regio.',
   jong:['Welk werk doen mensen bij jouw school?','Welke winkels zijn er bij jouw school?','Welk werk deden mensen hier vroeger?'],
   oud:['Waar verdienden mensen hier vroeger hun geld mee? En nu?','Welke bedrijven en winkels zijn er dicht bij je school?','Waarom zit dat werk juist hier? Denk aan grond, water en wegen.']},
  {id:'samen',ic:'🤝',naam:'Samenleving',vraag:'Hoe leefden mensen hier samen?',
   uitleg:'Geloof, school, zorg, feesten, verenigingen en wie er kwamen wonen.',
   jong:['Waar komen mensen bij jouw school samen?','Welk feest viert jouw dorp of stad?','Wie zorgt er voor mensen in de buurt?'],
   oud:['Waar komen mensen samen: een kerk, sportclub, buurthuis of markt?','Wie kwamen hier vroeger wonen, en waarom?','Hoe zorgden mensen hier vroeger voor elkaar? En nu?']},
  {id:'land',ic:'🌳',naam:'Aardrijkskunde',vraag:'Hoe ziet het land eruit?',
   uitleg:'Water, dijken, veen, zand en natuur: hoe het land je regio heeft gevormd.',
   jong:['Zie je water, bos of heide bij school?','Waar spelen kinderen bij jouw school buiten?','Is het land bij school hoog of laag?'],
   oud:['Is het land bij je school hoog of laag, nat of droog?','Welke dijk, rivier, kanaal of heuvel ligt dicht bij je school?','Hoe hebben mensen het landschap hier veranderd?']}
];
const KANT = id => KANTEN.find(k=>k.id===id);
// tijd: elk venster; de andere kanten volgens de woordenlijsten
const regioKanten = c => { const t=c.titel+' '+c.kern; return ['tijd'].concat(['werk','samen','land'].filter(k=>KANT_WOORDEN[k].test(t))) };
// Topo op Niveau maakt per provincie "Landschap, wonen en werken" (thread 3). De link tonen we pas als die live staat.
const TOPO_OMGEVING_LIVE = false;
const TOPO_PROVINCIE = {groningen:'groningen',fryslan:'friesland',drenthe:'drenthe',overijssel:'overijssel',flevoland:'flevoland',gelderland:'gelderland',utrecht:'utrecht','noord-holland':'noord-holland','zuid-holland':'zuid-holland',zeeland:'zeeland','noord-brabant':'noord-brabant',limburg:'limburg'};
const topoOmgevingUrl = r => { const p=TOPO_PROVINCIE[r.id.split('/')[0]]; return p?`https://topoopniveau.nl/?omgeving=${p}`:'' };
// jaartal als tekst: negatieve jaren zijn jaren voor Christus (prehistorie)
const jaarTekst = j => j<0?`${-j} voor Christus`:String(j);
const uitDe = naam => /^De /.test(naam) ? esc(naam) : `de ${esc(naam)}`;
const regioVan = id => REGIOS.find(r=>r.uitgewerkt.length&&r.id.split('/')[1]===String(id).split('.')[1]);
function regioVensterLD(r,c){
  const extra=c.vragen.map(lijstMC), t=TV(c.tv);
  const anderen=()=>r.uitgewerkt.filter(x=>x.nr!==c.nr);
  const ld=MC({id:regioLdId(r,c.nr),niv:5,dom:'G',sub:r.id,tv:c.tv,regio:r.id,venster:c.nr,naam:`${r.naam}: ${c.titel}`,open:true,kanten:regioKanten(c),
    uitleg:c.les.oud,
    maak:rr=>{
      const soorten=['hints','kern',...(c.j>0?['jaar']:[]),'tijdvak','open','extra','extra','extra','extra'];
      const s=rr.pick(soorten), a=anderen();
      if(s==='hints') return {vraag:`<b>Over welk venster uit ${uitDe(r.naam)} gaat dit?</b>${hintBlok(c.hints)}`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`Het gaat over het venster ${c.titel} (${c.periode}): ${c.kern}.`};
      if(s==='kern') return {vraag:`Welk venster uit ${uitDe(r.naam)} gaat hierover?<br><i>${Cap(c.kern)}.</i>`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`${c.titel}: ${c.kern}.`};
      if(s==='jaar') return {vraag:`In welk jaar gebeurde dit?<br><i>${c.g}.</i>`,openVraag:`In welk jaar gebeurde dit? Typ het jaartal.<br><i>${c.g}.</i>`,open:String(c.j),alt:[],goed:String(c.j),fout:a.filter(x=>x.j>0).map(x=>String(x.j)).filter(x=>x!==String(c.j)),uitleg:`${c.g} in ${c.j}.`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>`,openVraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>${TYP_TV}`,open:t.naam,alt:tvAlt(c.tv),goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr)),uitleg:`${Cap(jaarTekst(c.j))} valt in tijdvak ${c.tv}, de tijd van ${tvKlein(t)} (${t.jaren}).`};
      if(s==='open'){ const [vraag,goed,...alt]=c.open; return {vraag,openVraag:vraag,open:goed,alt,goed,fout:a.map(x=>x.open[1]).filter(x=>x.toLowerCase()!==goed.toLowerCase()),uitleg:`Het goede antwoord is: ${goed}. ${c.titel}: ${c.kern}.`} }
      const q=rr.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||`${c.titel}: ${c.kern}.`});
    },
    volgMaak:rr=>{ const s=rr.shuffle(anderen().filter(x=>Math.abs(x.j-c.j)>=25)).slice(0,2).concat([c]).sort((a,b)=>a.j-b.j); if(s.length<3) return null;
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:s.map(x=>x.g+'.'),uitleg:s.map(x=>`${jaarTekst(x.j)}: ${x.g}`).join(' · ')} },
    sabMaak:rr=>{ if(c.j<=0) return null; const o=rr.pick(anderen().filter(x=>x.j>0&&Math.abs(x.j-c.j)>=50)); if(!o) return null;
      const goedZ=[`${c.titel}: ${c.kern}.`,`Je kunt het zien bij: ${c.plek.naam}.`], pos=rr.int(0,2), z=goedZ.slice(); z.splice(pos,0,`${c.g} in ${o.j}.`);
      return {intro:`Drie zinnen over het venster <b>${esc(c.titel)}</b>.`,stappen:z,fout:pos,vraag:'Welk jaartal moet het zijn? Typ het jaartal.',juist:String(c.j),alt:[],uitleg:`${c.g} in ${c.j}, niet in ${o.j}.`} },
    koppel:(v,rr)=>{ const ks=rr.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk venster aan de plek waar je het in het echt kunt zien.',paren:rr.shuffle(ks).map(x=>[x.titel,x.plek.naam])} }
  });
  const i=LDS.indexOf(ld); if(i>=0) LDS.splice(i,1);   // niet in LDS: telt niet mee voor domeinen en toetsen
  REGIO_LDS.push(ld); return ld;
}
REGIOS.forEach(r=>r.uitgewerkt.forEach(c=>regioVensterLD(r,c)));
