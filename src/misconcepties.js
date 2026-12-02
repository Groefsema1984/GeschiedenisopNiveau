// ===== Denkfouten: elke fout krijgt een categorie (over leerdoelen heen) =====
// Een leerdoel kan de categorie zelf meegeven (derde element van een fout of optie: 'dt', 'kofschip', ...).
// Anders wordt de feedbacktekst herkend. De docent ziet per klas welke denkfouten het vaakst voorkomen, met een tip
// voor een korte instructie aan de instructietafel.
const MISCONCEPTIES = [
  {id:'dt',naam:'Werkwoord tegenwoordige tijd: t vergeten of te veel',re:/stam \+ t|stam plus t|geen t|zonder t|achter de persoonsvorm|t erachter|-dt|dt-|word je|vind je|jij\/je achter/,
   tip:'Laat de leerling hardop de vaste stappen doorlopen: zoek de persoonsvorm, zoek het onderwerp, kies ik → stam, hij/zij/het → stam + t, jij achter de pv → stam. Oefen met een werkwoord waarbij je de t hoort (lopen) als controle.'},
  {id:'kofschip',naam:'Verleden tijd en voltooid deelwoord (\'t kofschip)',re:/kofschip|verleden tijd|voltooid deelwoord|-te\b|-de\b|gefietst|ge\+stam|verleng/,
   tip:'Laat de stam opschrijven en de laatste letter checken in \'t kofschip (t, k, f, s, ch, p). Let op v en z: kijk naar het hele werkwoord (verhuizen: z, dus verhuisde; leven: v, dus leefde). Verleng het voltooid deelwoord om d of t te horen (verhuisd → de verhuisde kast).'},
  {id:'klankgroep',naam:'Verdubbelen en verenkelen (klankgroepen)',re:/klankgroep|lettergreep|dubbel|één letter|een letter|verdubbel|verenkel|open|gesloten/,
   tip:'Klap het woord in klankgroepen. Eindigt de klankgroep op een korte klank, dan komt er een medeklinker bij (bak-ken). Eindigt hij op een lange klank, dan één klinker (ma-nen).'},
  {id:'klank',naam:'Klank-tekenkoppeling (ei/ij, au/ou, g/ch, d/t aan het eind)',re:/ei of ij|ei\/ij|au\/ou|au of ou|lange ij|korte ei|langer maken|verlengen|hond|honden|g of ch|klinkt als/,
   tip:'Bespreek de "weetwoorden": die moet je onthouden. Gebruik een woordkaart met de bekende ei- en au-woorden. Bij d/t of b/p aan het eind: maak het woord langer.'},
  {id:'hoofdletter',naam:'Hoofdletters en leestekens',re:/hoofdletter|leesteken|komma|punt|vraagteken|uitroepteken|aanhalingsteken|apostrof|trema|koppelteken/,
   tip:'Kies één afspraak per week (bijvoorbeeld hoofdletter bij namen) en laat leerlingen hun eigen tekst daar gericht op nakijken.'},
  {id:'tussenn',naam:'Tussen-n, samenstellingen en meervoud',re:/tussen-n|samenstelling|aan elkaar|los schrijven|meervoud|-en-|-e-/,
   tip:'Laat het eerste deel in het meervoud zetten: pannen → pannenkoek. Bespreek de uitzonderingen (zonnebril) apart.'},
  {id:'letterlijk',naam:'Leesvraag: antwoord niet in de tekst teruggezocht',re:/staat niet in de tekst|lees nog eens|zoek terug|staat er|letterlijk|niet gezegd/,
   tip:'Modelleer hardop: lees de vraag, onderstreep het kernwoord, zoek dat woord in de tekst en lees twee zinnen ervoor en erna.'},
  {id:'afleiden',naam:'Leesvraag: niet goed afgeleid of te ver doorgedacht',re:/afleid|aanwijzing|tussen de regels|eigen mening|te ver|niet zeker|kun je niet weten/,
   tip:'Laat leerlingen bij elk antwoord een bewijs uit de tekst aanwijzen ("Hoe weet je dat?"). Wat je niet kunt aanwijzen, is gegokt.'},
  {id:'hoofdzaak',naam:'Hoofdzaak en bijzaak verwarren',re:/bijzaak|detail|hoofdgedachte|onderwerp van|te breed|te smal|alleen over|één alinea|deel van de tekst/,
   tip:'Laat per alinea in een paar woorden opschrijven waar die over gaat. De hoofdgedachte omvat alle alinea\'s; een detail past maar bij één.'},
  {id:'verband',naam:'Verwijs- en signaalwoorden',re:/verwijs|signaalwoord|tegenstelling|oorzaak|gevolg|reden|conclusie|opsomming|verwijst/,
   tip:'Maak een kaart met signaalwoorden per soort verband. Laat bij elk signaalwoord de twee delen aanwijzen die het verbindt.'},
  {id:'mening',naam:'Feit, mening en argumentatie',re:/feit|mening|standpunt|argument|drogreden|overtuig|tekstdoel/,
   tip:'Feit: kun je controleren. Mening: iemand vindt iets. Laat leerlingen bij een argument altijd de vraag "waarom?" stellen bij het standpunt.'},
  {id:'woord',naam:'Woordbetekenis niet gekend of uit de context gemist',re:/betekent|betekenis|woord|synoniem|tegengesteld|uitdrukking|figuurlijk|context/,
   tip:'Viertakt (Verhallen): voorbewerken, betekenis uitleggen met voorbeeld, consolideren (het woord vaak laten gebruiken), controleren. Laat het woord in een eigen zin gebruiken.'},
  {id:'zinsdeel',naam:'Persoonsvorm, onderwerp en andere zinsdelen',re:/persoonsvorm|onderwerp|lijdend|meewerkend|gezegde|bepaling|zinsdeel|ontleed/,
   tip:'Gebruik steeds dezelfde proeven: tijdproef en vraagproef voor de persoonsvorm, "wie of wat + pv?" voor het onderwerp.'},
  {id:'woordsoort',naam:'Woordsoorten',re:/woordsoort|zelfstandig naamwoord|bijvoeglijk|lidwoord|voornaamwoord|bijwoord|voorzetsel|voegwoord|telwoord/,
   tip:'Laat leerlingen de proef doen (kun je er de/het voor zetten? kun je het vervoegen?) in plaats van te raden op gevoel.'},
  {id:'stijl',naam:'Formuleren: dubbelop, verkeerde verwijzing of zinsbouw',re:/dubbelop|pleonasme|tautologie|contaminatie|congruentie|enkelvoud|hun|hen|die of dat|samentrekking|zinsbouw|loopt niet|onduidelijk/,
   tip:'Laat de zin hardop lezen en vragen: kan het korter? Waar verwijst dit woord naar? Klopt enkelvoud of meervoud met het onderwerp?'},
];
function misTag(fb,tag){
  if(tag){ const m=MISCONCEPTIES.find(x=>x.id===tag); if(m) return m.naam }
  const t=String(fb||'').replace(/<[^>]+>/g,' ').toLowerCase(); if(!t.trim()) return '';
  const m=MISCONCEPTIES.find(x=>x.re.test(t)); return m?m.naam:'Overige denkfout';
}
const misTip = naam => (MISCONCEPTIES.find(m=>m.naam===naam||ontsmet(m.naam)===naam)||{}).tip||'';
