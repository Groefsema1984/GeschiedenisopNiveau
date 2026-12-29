// Op Niveau © 2026. Motorcontrole: de gedeelde leermotor (adaptief, herhalen, motivatie, kwaliteit) moet in alle
// motorvakken (Rekenen, Taal, Engels, N&T, Burgerschap, Geschiedenis) hetzelfde werken. Dit script vergelijkt een
// vingerafdruk van elke gedeelde functie met tools/motor-vingerafdruk.json; dat bestand is in alle zes repo's gelijk.
// Wijkt een functie af, dan is de motor hier anders dan in de andere vakken. Twee mogelijkheden:
//  1. per ongeluk: zet de functie terug zoals in de andere vakken;
//  2. bewuste verbetering: breng hem in ALLE zes vakken door, draai daar `node tools/motortest.js --schrijf` en commit
//     het nieuwe tools/motor-vingerafdruk.json overal (afstemmen via thread 20 Platform en leermotor).
// Vakinhoud (verwerk, volgende, itemVoor, BADGES, toetsOpen, nivB, taalladder) valt er bewust buiten.
// Draai: node tools/motortest.js   (geen browser of server nodig)
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const MAP=path.join(__dirname,'..','src'), REF=path.join(__dirname,'motor-vingerafdruk.json');
const GEDEELD={
  'kijkvraag.js':['kvFilms','kvLees','kvVragen','kvTijd','kvKies','kvHtml','filmMeetGroep','filmMeetStart','filmMeetTag','filmZonderKaart','filmHulp','filmNaFout'],   // filmpjes terug in de apps (Sander 29-12): kijkvraag, hulp in de herhaling, filmmeting
  'adaptief.js':['GEWICHT','tweelingSleutels','geenTweeling','zonderTweelingen','MC_FACTOR','AUTO_SEC','heeftOpen','ldS','domKey','telMee','domB','subB','medaille','domStatus','aandachtspunten','werkDomBij','foutenbank','NOODREM_DAGEN','jongVoorbeeld','succesItem','fbOpen','fbDue','checkVastgelopen','checkNiveauOmlaag','badgesBijwerken','GEGEVEN_MAX','GEGEVEN_EENHEDEN','GEGEVEN_WOORD','gegevenLengte','gegevenPlek','gegevenOpLijst','gegevenSchoon','gegevenVeilig','gegevenTekst','gegevenDiep','gegevenOpschonen','GEGEVEN_DEEL','GEGEVEN_TOKEN','GEGEVEN_RIJTJE','GEGEVEN_HOOG','GEGEVEN_KLEIN','gegevenKlein','gegevenJuist','gegevenAfstand','gegevenLijkt','gegevenKaal','gegevenKeuze','GEGEVEN_STOP','oefenVormen','tweeKeerMc','nietMcVormen','andereVorm','afgewisseld','nietMcItem','vormGetoond','RONDE_TW','rondeTweeling'],
  'herhalen.js':['HERHAAL_DAGEN','DAG','onderhoudBij','onderhoudDue','herhaalNu','herhaalPlanning','dagStart','dagenTot','wanneerTekst','intervalLadder','herhaalInfo','planningKaart','zfWeekKlaar'],
  'motivatie.js':['OEFENDAG_SEC','dagSleutel','oefendag','oefendagen','opWeg','klaarVoorToets','groeiWeek','groeiTekst','weekKaart','onthoudBegin','ditKunJeNuHtml'],
  'vraag.js':['keuzeLabels'],   // keuring 16 punt 6: keuzeletters overal gelijk
  'kwaliteit.js':['SJ','sjKey','sjGeblokkeerd','sjabloonFilter','KANS_BAND','kansGoed','haalSjablonen','leerlingSterk','itemEvent','herhaalVelden','oefenTel','apparaatNr','tijdPerApparaat','tpaNaSync','tijdOpDag','secTussen','itemExtra','proefGroep','UITGEZET','VRIJGEGEVEN','vraagCode','GEMELD_KEY','GEMELD','vraagUit','MELD','meldAnoniem','MELD_REDENEN','meldKnop','meldOpen','meldDicht','meldTekst','meldVraagTekst','meldStuur','MELD_GEGEVEN_MAX','MELD_TEL','meldLijstUitTekst','MELD_AF','meldStammen','meldGegeven','meldLijst']
};
// knipt een bestand in top-level stukken: van "function naam" of "const/let naam =" tot het volgende stuk
function stukken(src){ const r={}; let naam=null, buf=[];
  const zet=()=>{ if(naam) r[naam]=(r[naam]||'')+buf.join('\n') };
  for(const l of src.split('\n')){ const m=l.match(/^(?:async\s+)?function\s+([A-Za-z0-9_$]+)|^(?:const|let)\s+([A-Za-z0-9_$]+)\s*=/); if(m){ zet(); naam=m[1]||m[2]; buf=[l] } else if(naam) buf.push(l) }
  zet(); return r }
const norm=s=>s.replace(/\/\/[^\n]*/g,'').replace(/\s+/g,' ').trim();   // commentaar en witruimte tellen niet mee
const vinger=s=>crypto.createHash('sha256').update(norm(s)).digest('hex').slice(0,12);
const nu={};
for(const [b,namen] of Object.entries(GEDEELD)){ const st=stukken(fs.readFileSync(path.join(MAP,b),'utf8'));
  for(const n of namen) nu[b+':'+n]=st[n]?vinger(st[n]):'ontbreekt' }
if(process.argv.includes('--schrijf')){
  fs.writeFileSync(REF,JSON.stringify({uitleg:'Vingerafdruk gedeelde leermotor; in alle zes motorvakken gelijk. Zie tools/motortest.js.',functies:nu},null,1)+'\n');
  console.log('motor-vingerafdruk.json geschreven ('+Object.keys(nu).length+' functies). Zet hetzelfde bestand in alle zes motorvakken.'); process.exit(0) }
const ref=JSON.parse(fs.readFileSync(REF,'utf8')).functies; let fouten=0;
for(const [k,v] of Object.entries(ref)){ if(nu[k]!==v){ fouten++; console.log('✗ '+k+(nu[k]==='ontbreekt'?' ontbreekt':' wijkt af van de andere vakken')) } }
for(const k of Object.keys(nu)) if(!(k in ref)){ fouten++; console.log('✗ '+k+' staat niet in motor-vingerafdruk.json') }
console.log(fouten?`\n${fouten} gedeelde motorfunctie(s) anders dan in de andere vakken. Lees de uitleg bovenin tools/motortest.js.`:`✓ gedeelde motor gelijk aan de andere vakken (${Object.keys(ref).length} functies)`);
process.exit(fouten?1:0);
