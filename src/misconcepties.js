// ===== Denkfouten: elke fout krijgt een categorie (over leerdoelen heen) =====
// Een leerdoel kan de categorie zelf meegeven (vierde element van een optie: 'volgorde', 'eeuw', ...).
// Anders wordt de feedbacktekst herkend. De docent ziet per klas welke denkfouten het vaakst voorkomen, met een tip
// voor een korte instructie aan de instructietafel.
const MISCONCEPTIES = [
  {id:'eeuw',naam:'Jaartal en eeuw door elkaar (1450 ligt in de 15e eeuw)',re:/eeuw|honderdtal|jaren (twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)|decennium|millennium/,
   tip:'Laat de leerling het jaartal afdekken tot de honderdtallen en er 1 bij tellen: 14|50 → 14 + 1 = 15e eeuw. Oefen een paar keer hardop, ook met een jaartal vóór Christus.'},
  {id:'volgorde',naam:'Volgorde in de tijd: wat was eerst? (ook voor en na Christus)',re:/eerder|later|volgorde|v\.?\s?chr|voor christus|langst geleden|tijdlijn/,
   tip:'Teken samen een tijdlijn met het jaar 1 in het midden. Vóór Christus tel je terug: 300 v.Chr. ligt verder weg dan 200 v.Chr. Laat de leerling elke gebeurtenis eerst een plekje geven voordat hij ordent.'},
  {id:'tijdvak',naam:'Gebeurtenis of verschijnsel in het verkeerde tijdvak geplaatst',re:/tijdvak|tijd van|periode|prehistorie|oudheid|middeleeuwen|vroegmoderne|moderne tijd/,
   tip:'Werk met de tien tijdvakken als kapstok: laat de leerling eerst het tijdvak noemen en dan pas het jaartal. Een plaatje per tijdvak (hunebed, Romeinse helm, ridder, ontdekkingsschip …) helpt om het te onthouden.'},
  {id:'anachronisme',naam:'Anachronisme: het verleden bekijken met de ogen van nu',re:/anachron|in die tijd (nog )?niet|bestond (toen )?nog niet|met de ogen van nu|standplaats/,
   tip:'Vraag steeds: wisten of hadden mensen dat toen al? Laat de leerling een plaatje zoeken met iets wat er niet in hoort (een ridder met een horloge) en uitleggen waarom het niet past.'},
  {id:'canon',naam:'Canonvenster, persoon of gebeurtenis met een ander verward',re:/venster|canon|wie (was|ben)|persoon/,
   tip:'Koppel elk venster aan één beeld en één kernzin ("Karel de Grote: keizer die zijn rijk bestuurde met graven"). Laat leerlingen twee vensters uit hetzelfde tijdvak vergelijken: wat is het verschil?'},
  {id:'begrip',naam:'Historisch begrip niet gekend of verward met een ander begrip',re:/betekent|begrip|woord|heet|noem je/,
   tip:'Viertakt (Verhallen): voorbewerken, betekenis uitleggen met een voorbeeld uit het tijdvak, het woord vaak laten gebruiken en dan controleren. Laat het begrip in een eigen zin over het tijdvak gebruiken.'},
  {id:'maker',naam:'Bron: niet gelet op de maker en zijn bedoeling',re:/maker|bedoeling|reclame|propaganda|opdrachtgever|wilde (laten zien|bereiken)/,
   tip:'Laat bij elke bron drie vragen stellen: wie maakte dit, wanneer, en wat wilde de maker bereiken? Een affiche of reclameplaat is een goed startpunt: daar is de bedoeling goed te zien.'},
  {id:'bronwaarheid',naam:'Bron = waarheid: betrouwbaarheid niet afgewogen',re:/betrouwba|bruikba|feit|mening|erbij was|overdrijv|vergelijk/,
   tip:'Zet twee bronnen over hetzelfde naast elkaar die elkaar tegenspreken. Laat de leerling uitzoeken welke betrouwbaarder is en waarom: was de maker erbij, had hij een reden om te overdrijven?'},
  {id:'oorzaak',naam:'Oorzaak en gevolg verwisseld of maar één oorzaak gezien',re:/oorzaak|gevolg|daardoor|omdat|reden/,
   tip:'Gebruik de vraag "Wat gebeurde er eerst?": een oorzaak komt altijd vóór het gevolg. Laat de leerling daarna nog een tweede oorzaak zoeken: in de geschiedenis is er bijna nooit maar één.'},
  {id:'continuiteit',naam:'Verandering en continuïteit (wat bleef hetzelfde) verward',re:/verander|continu|bleef|hetzelfde/,
   tip:'Laat de leerling een tabel met voor en na maken: wat was er vóór de gebeurtenis, wat erna? Wat in beide kolommen staat, is continuïteit.'},
  {id:'heden',naam:'Verleden en heden niet met elkaar verbonden',re:/heden|nu nog|vandaag|herdenk|herinnert/,
   tip:'Zoek samen sporen van het verleden in de eigen omgeving (straatnaam, monument, feestdag) en laat de leerling uitleggen uit welk tijdvak ze komen en waarom ze er nog zijn.'},
];
// Een fout zonder eigen denkfout-label krijgt een categorie op grond van het leerdoel (domein en onderdeel).
const MIS_VAN_LD = ld => { if(!ld) return ''; const s=ld.sub||'', d=ld.dom;
  if(d==='T') return s==='eeuwen'||s==='rekenen'?'eeuw':s==='ordenen'?'volgorde':'tijdvak';
  if(d==='P') return 'tijdvak'; if(d==='C') return 'canon'; if(d==='B') return 'begrip';
  if(d==='R') return s==='maker'?'maker':s==='betrouwbaar'?'bronwaarheid':'maker';
  if(d==='V') return s==='perspectief'?'maker':s==='oorzaak'?'oorzaak':s==='verandering'?'continuiteit':'heden';
  return '' };
function misTag(fb,tag,ldId){
  if(tag==='woordvorm') return 'Woordvorm (betekenis goed)';   // geen spelling: het woord klopt, de vorm niet
  if(tag&&tag!=='misconceptie'){ const m=MISCONCEPTIES.find(x=>x.id===tag); if(m) return m.naam }
  const t=String(fb||'').replace(/<[^>]+>/g,' ').toLowerCase();
  if(t.trim()){ const m=MISCONCEPTIES.find(x=>x.re.test(t)); if(m) return m.naam }
  const l=typeof LD!=='undefined'&&ldId?LD[ldId]:null; const v=l&&!l.regio?MISCONCEPTIES.find(x=>x.id===MIS_VAN_LD(l)):null;
  return v?v.naam:(t.trim()?'Overige denkfout':'');
}
const misTip = naam => (MISCONCEPTIES.find(m=>m.naam===naam||ontsmet(m.naam)===naam)||{}).tip||'';
