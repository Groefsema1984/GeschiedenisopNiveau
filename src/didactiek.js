// ===== Didactiek: regel terug bij een fout, regelkaart als hulpmiddel, extra informatie voor de docent =====
// Bij rekenen zakt een leerling na een fout terug naar het model (strook, getallenlijn). Bij geschiedenis is dat de uitleg
// of de vaste stappen (eeuw berekenen, bron bevragen): na een fout op trede 3 staat bij de volgende opgave van dat leerdoel de regel er meteen bij
// (expliciete instructie + direct toepassen). Alleen bij oefenen, niet in toetsen.
function modelSteun(it){
  try{
    if(!SES||SES.soort!=='oefen'||it.trede!==3||it.bron==='spiegel') return '';
    const x=ldS(it.ld); if(!(x.frij>=1)) return '';
    return `<div class="uitlegblok modelsteun"><span class="eyebrow">Vorige keer ging het mis · denk aan de regel</span><p>${LD[it.ld].uitleg}</p></div>`;
  }catch(e){ return '' }
}
// Leerdoelen waarbij snelheid ertoe doet (automatiseren). Bij geschiedenis (nog) geen: begrip gaat hier vóór snelheid.
const AUTOMATISEREN = [];
function didactiekLabels(){ LDS.forEach(ld=>{ if(AUTOMATISEREN.includes(ld.id)||ld.auto) ld.auto=true }) }
// ----- geheugenkaart: de vaste regels en stappen van het vak als hulpmiddel (zoals de regelkaart bij Taal). Aan te zetten bij Account. -----
// Alleen bij oefenen; in toetsen niet. Gebruik wordt bij de opgave bewaard.
const REGELKAART = {
  eeuwen:['Eeuw = jaartal zonder de laatste twee cijfers, plus 1: 1450 → 14 + 1 = 15e eeuw. 812 → 8 + 1 = 9e eeuw.','Eindigt het jaartal op 00? Dan komt er niets bij: 1600 → 16e eeuw.','Vóór Christus werkt het net zo: 250 v.Chr. ligt in de 3e eeuw v.Chr.','Een decennium is 10 jaar, een eeuw 100 jaar, een millennium 1000 jaar.'],
  rekenen:['Hoe lang geleden? Trek het oude jaar af van het nieuwe: 2025 − 1648 = 377 jaar.','Over het jaar 1 heen (van v.Chr. naar n.Chr.)? Tel de twee jaartallen op en haal er 1 af: van 50 v.Chr. tot 50 n.Chr. is 99 jaar (er is geen jaar 0).'],
  ordenen:['Zet elk jaartal eerst op een tijdlijn. Links is lang geleden, rechts is dichter bij nu.','Vóór Christus tel je terug: 300 v.Chr. is eerder dan 200 v.Chr.','Weet je het jaar niet? Kijk dan in welk tijdvak het hoort: een lager tijdvak is eerder.'],
  perioden:['Prehistorie = tijdvak 1, oudheid = tijdvak 2, middeleeuwen = tijdvak 3 en 4, vroegmoderne tijd = tijdvak 5 tot en met 7, moderne tijd = tijdvak 8 tot en met 10.','De tien tijdvakken: jagers en boeren · Grieken en Romeinen · monniken en ridders · steden en staten · ontdekkers en hervormers · regenten en vorsten · pruiken en revoluties · burgers en stoommachines · wereldoorlogen · televisie en computer.'],
  maker:['Stel bij elke bron drie vragen: wie maakte dit, wanneer, en wat wilde de maker bereiken?','Primaire bron = uit de tijd zelf. Secundaire bron = later gemaakt, door iemand die er niet bij was.','Reclame en propaganda laten vooral zien wat de maker wil dat jij denkt.'],
  betrouwbaar:['Betrouwbaar: was de maker erbij, had hij verstand van zaken en had hij geen reden om te overdrijven? Zeggen andere bronnen hetzelfde?','Bruikbaar: helpt de bron bij jouw vraag? Ook een onbetrouwbare bron kan bruikbaar zijn (propaganda laat zien wat de machthebbers wilden).','Feit = te controleren. Mening = wat iemand vindt.'],
  inhoud:['Lees eerst de vraag, dan de bron. Kijk naar het jaartal en wie de bron maakte.','Zoek in de bron het woord of het stukje waar de vraag over gaat.'],
  oorzaak:['Een oorzaak komt altijd vóór het gevolg. Vraag: wat gebeurde er eerst?','Signaalwoorden: omdat, doordat, daardoor, dus, het gevolg was.','In de geschiedenis is er bijna nooit maar één oorzaak. Zoek er nog een.'],
  verandering:['Verandering: na een gebeurtenis was het anders dan ervoor. Continuïteit: iets bleef hetzelfde.','Maak een tabel met voor en na: wat staat in beide kolommen, is hetzelfde gebleven.'],
  wereld:['Kijk bij een gebeurtenis in Nederland ook naar de wereld: wat gebeurde er tegelijk elders?','Koude Oorlog: Oost tegen West, zonder rechtstreekse oorlog. Dekolonisatie: koloniën worden vrije landen.'],
  kunst:['Kijk in vier stappen: wat zie je, hoe is het gemaakt, wat wil de maker zeggen, en waarom bewaren we het?','Wie betaalde het kunstwerk? De opdrachtgever bepaalde vaak hoe het eruitzag.'],
  herdenken:['4 mei: herdenken (twee minuten stilte). 5 mei: bevrijding vieren. 1 juli: Keti Koti, einde van de slavernij.','Erfgoed is wat we van vroeger bewaren: gebouwen, spullen en gewoontes.'],
  perspectief:['Mensen kijken vanuit hun eigen plek. Vraag: wie zegt dit, en wat heeft die persoon te winnen of te verliezen?','Twee mensen kunnen allebei eerlijk zijn en het toch anders zien.','De uitspraken in deze vragen zijn verzonnen voorbeelden, geen echte citaten.'],
  nu:['Sporen van het verleden zie je nu nog: in straatnamen, monumenten, feestdagen en gebouwen.','Vraag: uit welk tijdvak komt dit, en waarom bestaat het nog?'],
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
  const hulp=(S.regelkaart||S.rustig||S.leessteun)?`<p class="klein"><b>Hulpmiddelen aan:</b> ${[S.leessteun?'dyslexiemodus':'',S.regelkaart?'regelkaart':'',S.rustig?'rustige modus':'',extraTijd()?'50% extra tijd bij toetsen':''].filter(x=>x).join(', ')}</p>`:'';
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&ldS(l.id).b<50);
  const per={}; zwak.forEach(l=>{ per[l.dom]=(per[l.dom]||0)+1 });
  const tip=zwak.length?`<p class="klein"><b>Lastige leerdoelen op dit niveau:</b> ${Object.entries(per).map(([k,v])=>`${DOM[k].kort} ${v}`).join(' · ')}.${per.L>=2?' Tip: modelleer hardop hoe je een leesvraag aanpakt (vraag lezen, terugzoeken, aanwijzingen combineren).':''}${per.S>=2?' Tip: herhaal kort de regel of het stappenplan en laat 5 woorden direct toepassen.':''}</p>`:'';
  return tip+opd+vast+hulp;
}
didactiekLabels();
