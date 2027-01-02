// ===== Perspectief: hoe keken verschillende mensen naar dezelfde gebeurtenis? (adviesrapport 22-12, kerndoel PO 27B / VO 26) =====
// Historisch redeneren heeft zes onderdelen; perspectief is er één (Van Boxtel & Van Drie, 2018). Bronnen van twee kanten
// vergelijken geeft leerwinst (Reisman, 2012, "Reading Like a Historian").
// De uitspraken zijn VERZONNEN voorbeelden van hoe iemand uit die groep erover kon denken. De vraag zegt dat ("Stel dat …"), en de uitleg vooraf ook.
// Het zijn geen citaten van echte personen. Elke kant is in eigen woorden en zonder oordeel van ons beschreven.
// Velden: id, tv (tijdvak), ev (de gebeurtenis, midden in een zin), a/z: [wie, wat die zegt], r (waarom ze het anders zien),
// tijd (true als ze in een andere tijd leefden; dan is "andere tijd" juist geen foute keuze).
const PERSP = [
 {id:'jagers',soort:'leefwijze',tv:1,ev:'de eerste boeren',a:['een jager','Ze kappen het bos waar wij op herten jagen.'],z:['een boer','Op ons eigen land telen we ons eigen eten.'],r:'De een leefde van het bos, de ander van zijn akker'},
 {id:'hunebed',soort:'tijd',tv:1,tijd:true,land:'Drenthe',ev:'de hunebedden',a:['een bouwer van een hunebed','Hier rusten onze doden. Dit is een heilige plek.'],z:['een Drentse boer rond 1700','Die grote stenen zijn handig voor een dijk of weg.'],r:'Ze leefden in een andere tijd en wilden iets anders'},
 {id:'limes',soort:'strijd',tv:2,ev:'de Romeinen aan de Rijn',a:['een Romeinse soldaat','Wij brengen wegen, forten en orde naar dit land.'],z:['een Germaanse boer','Vreemde soldaten nemen ons land en onze jongens.'],r:'De een hoorde bij de veroveraars, de ander woonde er al'},
 {id:'athene',soort:'macht',tv:2,ev:'de volksvergadering in Athene',a:['een vrije burger van Athene','Ik mag meebeslissen over onze stad. Dat is eerlijk.'],z:['een slaaf in Athene','Ik mag nooit meebeslissen. Ik moet alleen werken.'],r:'De een had rechten als burger, de ander niet'},
 {id:'christenen',soort:'geloof',tv:2,ev:'de eerste christenen in het Romeinse Rijk',a:['een christen in Rome','Wij willen alleen onze eigen God aanbidden.'],z:['een Romeinse bestuurder','Wie de keizer niet eert, is een gevaar voor het rijk.'],r:'Ze geloofden iets anders over de goden en de keizer'},
 {id:'friezen',soort:'geloof',tv:3,ev:'de komst van Willibrord',a:['een monnik van Willibrord','Wij brengen het christelijke geloof naar de Friezen.'],z:['een Friese boer','Onze eigen goden en gewoonten zijn goed genoeg.'],r:'Ze hadden elk een ander geloof'},
 {id:'hof',soort:'macht',tv:3,ev:'het hofstelsel',a:['een heer','Ik bescherm mijn boeren. Daarom werken ze voor mij.'],z:['een horige boer','Ik werk dagen voor de heer en mag niet weg.'],r:'De een had de macht, de ander moest gehoorzamen'},
 {id:'vikingen',soort:'strijd',tv:3,ev:'de tochten van de Vikingen',a:['een Viking','Wij halen rijke buit en zijn dappere zeevaarders.'],z:['een monnik in een klooster','De Noormannen roven ons klooster leeg.'],r:'De een won bij de tocht, de ander werd beroofd'},
 {id:'stadsrecht',soort:'macht',tv:4,ev:'de stadsrechten',a:['een burger van een stad','Met stadsrechten besturen wij onze stad voortaan zelf.'],z:['een graaf','De stad betaalt mij voor die rechten. Maar ze willen steeds meer.'],r:'De stad wilde vrijheid, de graaf wilde geld en macht houden'},
 {id:'kruistocht',soort:'strijd',tv:4,ev:'de kruistochten',a:['een kruisvaarder','Wij gaan de heilige stad Jeruzalem veroveren voor ons geloof.'],z:['een inwoner van Jeruzalem','Vreemde ridders vallen onze stad aan.'],r:'Ze stonden aan een andere kant van de strijd'},
 {id:'hanze',soort:'concurrent',tv:4,ev:'de handel op de Oostzee',a:['een koopman van de Hanze','Wij houden de handel op de Oostzee in eigen hand.'],z:['een Hollandse schipper','De Hanze houdt ons buiten de handel op de Oostzee.'],r:'Ze waren concurrenten in dezelfde handel'},
 {id:'columbus',soort:'nieuw',tv:5,ev:'de reis van Columbus',a:['een zeeman van Columbus','Wij hebben een nieuw land gevonden voor onze koning.'],z:['een inwoner van het eiland','Wij wonen hier al heel lang. Voor ons is het niet nieuw.'],r:'Voor de een was het nieuw, voor de ander was het thuis'},
 {id:'beeldenstorm',soort:'geloof',tv:5,ev:'de Beeldenstorm',a:['een protestant','Beelden horen niet in de kerk. God wil dat niet.'],z:['een katholiek','Ze vernielen onze heilige beelden. Wat een schande!'],r:'Ze dachten anders over beelden in de kerk'},
 {id:'opstand',soort:'strijd',tv:5,ev:'de Opstand',a:['een raadsheer van de Spaanse koning','De koning bepaalt. Wie in opstand komt, is een verrader.'],z:['een opstandeling','De koning neemt onze oude rechten af. Daarom vechten wij.'],r:'De een was voor de koning, de ander tegen hem'},
 {id:'banda',soort:'geld',tv:6,ev:'de VOC op de Banda-eilanden',a:['een koopman in Amsterdam','De nootmuskaat van Banda maakt ons rijk.'],z:['een inwoner van Banda','De VOC doodde ons volk of maakte het tot slaaf.'],r:'De een verdiende eraan, de ander werd gedood of verjaagd',oordeel:'In 1621 doodde of verjoeg de VOC bijna alle inwoners van Banda. Dat was een groot onrecht.'},
 {id:'regenten',soort:'macht',tv:6,ev:'het bestuur van de Republiek',a:['een rijke regent','Wij rijke families besturen de stad, en dat gaat goed.'],z:['een arme ambachtsman','Alleen de rijke families hebben iets te zeggen.'],r:'De een had de macht, de ander niet'},
 {id:'plantage',soort:'geld',tv:6,ev:'de plantages in Suriname',a:['een eigenaar van een plantage','Ik heb mensen gekocht voor mijn plantage. Zo maak ik winst.'],z:['een tot slaaf gemaakte vrouw','Wij worden gedwongen te werken en zijn niet vrij.'],r:'De een had er voordeel van, de ander werd gedwongen',oordeel:'Slavernij was een groot onrecht. De regering (2022) en de koning (2023) maakten er excuses voor.'},
 {id:'patriotten',soort:'macht',tv:7,ev:'de strijd tussen patriotten en prinsgezinden',a:['een patriot','Het volk moet meer te zeggen krijgen, niet alleen de stadhouder.'],z:['een prinsgezinde','De stadhouder hoort de baas te zijn, zoals altijd.'],r:'Ze dachten anders over wie de macht moest hebben'},
 {id:'frankrijk',soort:'macht',tv:7,ev:'de Franse Revolutie',a:['een Franse boer','Eindelijk hoeven wij de adel niet meer te betalen.'],z:['een Franse edelman','Wij verliezen onze rechten en ons land.'],r:'De boer won rechten, de edelman verloor ze'},
 {id:'napoleon',soort:'gevolg',tv:7,ev:'de Franse tijd in Nederland',a:['een ambtenaar','Napoleon brengt nieuwe wetten en orde.'],z:['een moeder','Mijn zoon moet vechten in het leger van Napoleon.'],r:'Ze merkten elk een andere kant van zijn bestuur'},
 {id:'fabriek',soort:'geld',tv:8,ev:'de fabrieken rond 1870',a:['een fabriekseigenaar','Mijn fabriek maakt veel en goedkoop dankzij de machines.'],z:['een kind in de fabriek','Ik werk twaalf uur per dag en ben altijd moe.'],r:'De een verdiende eraan, de ander moest zwaar werken'},
 {id:'kinderwet',soort:'geld',tv:8,ev:'het Kinderwetje van 1874',a:['een fabrikant','Zonder kinderen worden mijn producten duurder.'],z:['een voorstander van de wet','Kinderen onder de twaalf horen niet in een fabriek.'],r:'De een dacht aan winst, de ander aan de kinderen'},
 {id:'kiesrecht',soort:'macht',tv:8,ev:'het vrouwenkiesrecht rond 1890',a:['een voorstander','Vrouwen betalen ook belasting, dus ze moeten mogen stemmen.'],z:['een tegenstander','Politiek is voor mannen. Vrouwen horen thuis.'],r:'Ze dachten anders over wat vrouwen mochten'},
 {id:'java',soort:'geld',tv:8,ev:'het cultuurstelsel op Java',a:['een Nederlandse bestuurder','De koffie en suiker van Java maken Nederland rijk.'],z:['een boer op Java','Ik moet koffie telen in plaats van rijst voor mijn gezin.'],r:'Nederland verdiende eraan, de boeren werden uitgebuit',oordeel:'Door dit stelsel leden veel boeren op Java honger.'},
 {id:'vluchteling',soort:'gevolg',tv:9,ev:'de Eerste Wereldoorlog',a:['een Belgische vluchteling','We zijn uit België gevlucht. In Nederland is geen oorlog.'],z:['een Nederlandse boer bij de grens','Er komen zoveel mensen. Is er wel genoeg eten?'],r:'De een zocht veiligheid, de ander maakte zich zorgen'},
 {id:'bezetting',soort:'strijd',tv:9,ev:'de Duitse bezetting',a:['een NSB\'er','Duitsland brengt orde. We moeten met ze samenwerken.'],z:['iemand van het verzet','De bezetter is de vijand. Wij helpen onderduikers.'],r:'Ze kozen een andere kant in de oorlog',oordeel:'De NSB werkte samen met de Duitse bezetter. Die vervolgde en doodde veel mensen.'},
 {id:'indonesie',soort:'strijd',tv:9,ev:'de strijd in Indonesië na 1945',a:['een Nederlandse soldaat','Wij moeten de orde herstellen in deze kolonie.'],z:['een Indonesische strijder','Ons land is vrij. Nederland moet vertrekken.'],r:'Nederland wilde de kolonie houden, de strijder wilde een vrij land'},
 {id:'gastarbeid',soort:'gevolg',tv:10,ev:'de komst van gastarbeiders',a:['een gastarbeider','Ik kom hier werken en stuur geld naar mijn familie.'],z:['een fabrieksdirecteur','Wij hebben arbeiders nodig voor onze fabrieken.'],r:'Ze hadden elk een ander doel met het werk'},
 {id:'watersnood',soort:'gevolg',tv:10,ev:'de watersnood van 1953',a:['een Zeeuwse boer','Ik ben alles kwijt: mijn huis en mijn dieren.'],z:['een ingenieur in Den Haag','We moeten de dijken voor heel Nederland sterker maken.'],r:'De een zag zijn eigen verlies, de ander het hele land'},
 {id:'euro',soort:'gevolg',tv:10,ev:'de komst van de euro',a:['een winkelier','Alle prijzen omrekenen is veel werk.'],z:['iemand op vakantie','In Europa hoef ik geen geld meer te wisselen.'],r:'Ze merkten elk een ander gevolg'},
 {id:'coen',soort:'tijd',tv:10,tijd:true,land:'Nederland',ev:'het standbeeld van J.P. Coen in Hoorn',a:['een bewonderaar in 1893','Coen maakte de VOC groot. Hij verdient een standbeeld.'],z:['een criticus van nu','Een standbeeld voor Coen? Hij liet op Banda duizenden mensen doden.'],r:'Ze leefden in een andere tijd en letten op iets anders'}
];
// Foute verklaringen (ronde 28-12: niet steeds dezelfde drie, anders raad je het goede antwoord).
// Twee komen van andere situaties, uit een soort die hier echt niet past; één is algemeen.
// PERSP_VER: per soort de soorten waarvan de verklaring hier zeker fout is. Nagelopen per paar: geloof past bijvoorbeeld wél bij de
// kruistochten (strijd) en bij het hunebed (tijd), macht past wél bij de fabriek en de Hanze, en "nieuw voor de een" past bij Willibrord en de vluchtelingen.
const PERSP_VER = {macht:['geloof','concurrent','leefwijze','nieuw','tijd'], geloof:['concurrent','leefwijze','tijd','geld'], geld:['geloof','concurrent','nieuw','tijd','leefwijze'],
  strijd:['concurrent','leefwijze','tijd'], gevolg:['geloof','concurrent','leefwijze','tijd'], leefwijze:['geloof','concurrent','tijd','macht'],
  concurrent:['geloof','leefwijze','nieuw','tijd'], nieuw:['geloof','concurrent','leefwijze','tijd'], tijd:['concurrent','leefwijze','nieuw','macht']};
const PERSP_ALGEMEEN = p => [
  p.tijd ? ['Ze woonden in een heel ander land dan de ander',`Nee, ze woonden allebei in ${p.land}. Ze leefden wel in een andere tijd.`] : ['Ze leefden in een heel andere tijd dan de ander',`Nee, ze maakten ${p.ev} allebei mee. Ze stonden op een andere plek.`],
  ['Een van de twee liegt over wat er gebeurde',p.oordeel?'Allebei vertellen ze wat zij zagen. Dat betekent niet dat het goed was.':'Ze kunnen allebei eerlijk zijn. Ze kijken vanuit hun eigen plek.'],
  ['Ze hebben het over twee verschillende gebeurtenissen',`Nee, ze praten allebei over ${p.ev}.`] ];
const PERSP_FOUT = (p,r) => { const alg=r.pick(PERSP_ALGEMEEN(p)), metTijd=/andere tijd/.test(alg[0]);   // niet twee keer "andere tijd"
  const ver=(PERSP_VER[p.soort]||[]).filter(x=>!(metTijd&&x==='tijd')), andere=r.shuffle(PERSP.filter(x=>x!==p&&ver.includes(x.soort)&&x.r!==p.r));
  const twee=[]; andere.forEach(x=>{ if(twee.length<2&&!twee.some(t=>t.soort===x.soort)) twee.push(x) });
  return twee.map(x=>[x.r,"Nee, daar gaan deze uitspraken niet over."]).concat([alg]) };
// voortgezet onderwijs (niveau 9-12): begrippen en werkwijze van de historicus
const PERSP_VO = [
 'Wat betekent "perspectief" in geschiedenis?|Hoe iemand vanuit de eigen plek naar iets kijkt|Het jaartal waarin een gebeurtenis plaatsvond§Dat is de datering. Perspectief gaat over hoe iemand kijkt.|De plek op de kaart waar iets gebeurde§Het gaat om hoe iemand kijkt, niet om waar het gebeurde.|Of een bron waar of niet waar is§Dat is betrouwbaarheid. Perspectief gaat over de blik van de maker.',
 'Wat bedoelen historici met standplaatsgebondenheid?|Dat tijd, plek en positie iemands blik kleuren|Dat iemand altijd op dezelfde plek woont§Het gaat om hoe tijd, plek en positie iemands blik kleuren.|Dat een bron altijd gelogen is§Een gekleurde bron is niet hetzelfde als een leugen.|Dat oude bronnen niet bewaard zijn§Het gaat om de blik van de maker, niet om het bewaren.',
 'Twee bronnen over de Opstand spreken elkaar tegen. Wat doe je als historicus?|Je zoekt uit wie de makers waren en waarom|Je kiest de bron die je het mooist vindt§Een historicus onderzoekt de makers.|Je gooit allebei de bronnen weg§Juist de tegenspraak vertelt iets over de twee kanten.|Je gelooft altijd de oudste bron§Ook een oude bron heeft een eigen blik. Onderzoek de maker.',
 'Een Spaanse en een Nederlandse schrijver beschrijven Willem van Oranje heel anders. Wat is de beste verklaring?|Ze stonden in de oorlog aan een andere kant|Een van de twee kon niet goed schrijven§Het verschil komt door hun kant in de oorlog, niet door schrijfkunst.|Ze hadden het over twee verschillende mensen§Ze hadden het allebei over dezelfde Willem van Oranje.|Een van de twee leefde in de oudheid§Allebei schreven ze in de tijd van de Opstand of later.',
 'Een bron is gekleurd door de mening van de maker. Is de bron dan nutteloos?|Nee, hij laat zien hoe die groep erover dacht|Ja, een gekleurde bron is altijd waardeloos§Ook een gekleurde bron vertelt veel, namelijk over de blik van de maker.|Ja, alleen foto\'s zijn bruikbaar§Ook een foto is gemaakt door iemand die koos wat erop kwam.|Nee, want gekleurde bronnen bestaan niet§Elke maker kijkt vanuit een eigen plek.',
 'Een historicus schreef in 2020 over de slavernij. Een plantage-eigenaar schreef er in 1800 over. Waarom verschillen hun teksten?|Ze leefden in een andere tijd met andere belangen|De historicus was er in 1800 zelf bij§De historicus leefde later en was er niet bij.|In 1800 bestond er nog geen slavernij§In 1800 bestond de slavernij nog. In Suriname werd die pas in 1863 afgeschaft.|De plantage-eigenaar kende de plantage niet§Hij kende de plantage goed, maar keek vanuit zijn eigen belang.',
 'Waarom is het nuttig om bronnen van twee kanten te lezen?|Zo krijg je een vollediger beeld van wat er gebeurde|Dan weet je zeker welke kant gelijk had§Twee kanten geven een vollediger beeld, maar geen zekere winnaar.|Dan hoef je de makers niet meer te onderzoeken§Juist dan onderzoek je wie de makers waren.|Omdat één van de bronnen altijd vals is§Een bron is niet vals omdat hij één kant laat zien.',
 'Over de VOC denken mensen nu verschillend. Wat laat dat zien?|Dat ook mensen nu vanuit een eigen perspectief kijken|Dat de feiten over de VOC nog helemaal onbekend zijn§Veel feiten zijn bekend. Het verschil zit in hoe mensen ze beoordelen.|Dat de VOC eigenlijk nooit heeft bestaan§De VOC bestond echt, van 1602 tot 1799.|Dat geschiedenis alleen over jaartallen gaat§Geschiedenis gaat ook over hoe je de feiten uitlegt.',
 'Een affiche uit 1942 prijst de Duitse bezetter. Wat vraag je je als eerste af?|Wie heeft het gemaakt, en met welk doel?|Hoeveel kostte het affiche in 1942?§De prijs zegt weinig. Vraag naar de maker en zijn doel.|Welke kleuren papier en inkt zijn er gebruikt?§De kleur zegt weinig. Vraag naar de maker en zijn doel.|Was het in 1942 op die dag mooi weer?§Het weer zegt niets over de boodschap. Vraag naar de maker.',
 'Een dagboek en een krant uit 1940 vertellen elk iets anders over de bezetting. Wat klopt?|Elke maker koos wat hij belangrijk vond om op te schrijven|De krant heeft altijd gelijk, want die is gedrukt§Ook een krant kiest wat erin komt. In 1940 werden kranten gecontroleerd door de bezetter.|Het dagboek is waardeloos, want het is maar van één persoon§Een dagboek laat juist zien hoe één persoon het beleefde.|Ze gaan over twee verschillende oorlogen§Ze gaan allebei over de bezetting in 1940.'
].map(lijstMC);
// Foute keuzes bij "Wie zou dit zeggen?": de andere kant, plus twee mensen met hun tijd erbij uit een tijdvak ver weg.
// De vraag noemt de gebeurtenis en "in die tijd", dus zo iemand kan het niet gezegd hebben. Geen rollen uit andere situaties:
// die passen soms ook, zoals een slaaf in Athene bij de plantage (keuring 16, 22-12).
const PERSP_ANDERS = [['een jager uit de steentijd',1],['een pottenbakker uit de steentijd',1],['een Romeinse soldaat uit de oudheid',2],['een Griekse wiskundige uit de oudheid',2],
  ['een monnik uit de vroege middeleeuwen',3],['een Vikingvrouw rond 900',3],['een ridder uit de late middeleeuwen',4],['een bouwer van een kathedraal rond 1300',4],
  ['een ontdekkingsreiziger rond 1500',5],['een boekdrukker rond 1520',5],['een VOC-matroos rond 1650',6],['een schilder in de Gouden Eeuw',6],
  ['een soldaat van Napoleon rond 1810',7],['een pruikenmaker rond 1780',7],['een fabrieksarbeider rond 1880',8],['een spoorwegarbeider rond 1860',8],
  ['een soldaat in de Tweede Wereldoorlog',9],['een radiomaker rond 1930',9],['een astronaut rond 1970',10],['een computermaker rond 1990',10]];
// Iemand uit dezelfde tijd die de uitspraak duidelijk NIET kan doen (kwaliteitscontrole 1-1-2027, blind-2:13): per situatie nagekeken
// tegen allebei de uitspraken. Bij situaties waar iedereen uit die tijd het had kunnen zeggen (kiesrecht, bezetting, euro) staat er niets.
const PERSP_NIET = {
 athene:['de koning van Perzië','Nee, die regeerde zelf in Perzië.'],
 hof:['een koopman in Dorestad','Nee, die handelde en had geen heer.'],
 vikingen:['een koopman in Dorestad','Nee, die was koopman, geen Viking of monnik.'],
 stadsrecht:['een horige boer op het platteland','Nee, die woonde niet in de stad.'],
 kruistocht:['een koopman van de Hanze in Lübeck','Nee, die handelde op de Oostzee.'],
 hanze:['een kruisvaarder op weg naar Jeruzalem','Nee, die trok naar Jeruzalem.'],
 columbus:['een boekdrukker in Antwerpen','Nee, die was niet mee op reis.'],
 beeldenstorm:['een inwoner van Japan','Nee, die woonde ver weg in Azië.'],
 opstand:['een koopman in Venetië','Nee, die woonde in Italië.'],
 banda:['een boer in Friesland','Nee, die had niets met nootmuskaat te maken.'],
 regenten:['een inwoner van Banda','Nee, die woonde niet in de Republiek.'],
 plantage:['een schilder in Amsterdam','Nee, die had geen plantage en was vrij.'],
 patriotten:['een edelman in Parijs','Nee, die woonde in Frankrijk.'],
 frankrijk:['een prinsgezinde in Den Haag','Nee, die woonde in de Republiek.'],
 napoleon:['een boer in Amerika','Nee, die woonde niet in Nederland.'],
 fabriek:['een boer op Java','Nee, die werkte op het land op Java.'],
 kinderwet:['een koffieboer op Java','Nee, die woonde op Java.'],
 java:['een kind in een fabriek in Twente','Nee, dat kind werkte in Nederland.'],
 vluchteling:['een soldaat in een loopgraaf','Nee, die zat midden in de oorlog.'],
 gastarbeid:['een boer in Zeeland','Nee, die had een boerderij, geen fabriek.']
};
// welke situaties bij welk niveau: eerst de tijdvakken die het niveau nu leert, aangevuld tot minstens vier
const perspPool = n => { const f=PERSP.filter(p=>FOCUS[n].includes(p.tv)); return f.length>=8?f:f.concat(PERSP.filter(p=>!f.includes(p)&&p.tv<=Math.max(tvTot(n),3))) };
for(let n=1;n<=12;n++){
  const pool=perspPool(n), vo=n>=9;
  MC({id:`V${n}.perspectief`,niv:n,dom:'V',sub:'perspectief',tv:FOCUS[n][0],naam:'Twee kanten: hoe keken mensen ernaar?',
    uitleg:'Mensen kijken vanuit hun eigen plek naar wat er gebeurt. Wie wint, ziet het anders dan wie verliest. De uitspraken in deze vragen zijn verzonnen. Ze laten zien hoe iemand erover kon denken.',
    maak:r=>{
      if(vo&&r.f()<.4){ const q=r.pick(PERSP_VO); return {vraag:q.vraag,goed:q.goed,fout:q.fout.slice(),fbs:q.fbs,uitleg:q.uitleg||'Vraag bij elke bron: wie is de maker, en vanuit welke plek kijkt die?',kern:'perspvo '+q.goed} }
      const p=r.pick(pool), s=p.tijd?'waarom':r.pick(['wie','wie','waarom']), k=r.ja()?'a':'z', o=k==='a'?'z':'a', na=p.oordeel?' '+p.oordeel:'';
      // foute keuzes uit een tijd vlak ervoor of erna (2 of 3 tijdvakken verder), niet uit een heel andere eeuw (kwaliteitscontrole 1-1).
      // Iemand uit dezelfde tijd kan de uitspraak ook gedaan hebben: dan zijn er twee goede antwoorden.
      // Waar dat kan, is één van de twee iemand uit dezelfde tijd die het duidelijk niet kan zeggen (PERSP_NIET), anders is het met "in die tijd" te raden.
      if(s==='wie'){ const dicht=PERSP_ANDERS.filter(x=>{ const d=Math.abs(x[1]-p.tv); return d>=2&&d<=3 }), ver=r.shuffle(dicht.length>=2?dicht:PERSP_ANDERS.filter(x=>Math.abs(x[1]-p.tv)>=2)),
          nt=PERSP_NIET[p.id], f=nt?[[nt[0],p.tv,nt[1]],ver[0]]:ver.slice(0,2);
        return {pid:p.id,vraag:`${Cap(p.ev)}. Stel dat iemand in die tijd dit zei:<br><i>"${p[k][1]}"</i><br>Wie zou dit zeggen?`,goed:Cap(p[k][0]),
          fout:[Cap(p[o][0])].concat(f.map(x=>Cap(x[0]))),
          fbs:Object.assign({[Cap(p[o][0])]:`Nee, die keek er anders naar: "${p[o][1]}"`},Object.fromEntries(f.map(x=>[Cap(x[0]),x[2]||"Nee, die leefde in een andere tijd."]))),
          uitleg:`Dit zou ${p[k][0]} zeggen. ${p.r}.${na}`,kern:'persp '+p.id} }
      const fo=PERSP_FOUT(p,r);
      return {pid:p.id,vraag:`${Cap(p.ev)}. Stel dat twee mensen dit zeiden:<br>${Cap(p.a[0])}: <i>"${p.a[1]}"</i><br>${Cap(p.z[0])}: <i>"${p.z[1]}"</i><br>Waarom zien ze het anders?`,goed:p.r,
        fout:fo.map(x=>x[0]),fbs:Object.fromEntries(fo),uitleg:`${p.r}. Zo kijkt ieder vanuit de eigen plek.${na}`,kern:'persp '+p.id} },
    // combinatievraag: twee uitspraken zonder naam; wie zei de eerste, en waarom zien ze het anders?
    tweeMaak:(r,v)=>{ const p=PERSP.find(x=>x.id===v.pid); if(!p||p.tijd) return null; const k=r.ja()?'a':'z', o=k==='a'?'z':'a', fo=PERSP_FOUT(p,r), x=r.pick(PERSP_ANDERS.filter(y=>Math.abs(y[1]-p.tv)>=2));
      return {intro:`${Cap(p.ev)}. Stel dat twee mensen in die tijd dit zeiden:<br>Uitspraak 1: <i>"${p[k][1]}"</i><br>Uitspraak 2: <i>"${p[o][1]}"</i>`,
        delen:[{vraag:'Wie zei uitspraak 1?',goed:Cap(p[k][0]),fout:[Cap(p[o][0]),Cap(x[0])],fbs:{[Cap(p[o][0])]:`Nee, dat is ${p[o][0]}. Die zei uitspraak 2.`,[Cap(x[0])]:'Nee, die leefde in een heel andere tijd.'}},
               {vraag:'Waarom zien ze het anders?',goed:p.r,fout:fo.map(x=>x[0]),fbs:Object.fromEntries(fo)}],
        uitleg:`Uitspraak 1 is van ${p[k][0]}. ${p.r}.${p.oordeel?' '+p.oordeel:''}`} } });
}
