// ===== Domeinen Bronnen (R) en Verbanden (V): historisch denken =====
// Conceptkerndoelen mens en maatschappij, domein Mens en tijd: met bronnen werken (wat vertelt de bron, wie maakte
// hem, is hij betrouwbaar en bruikbaar) en verbanden leggen (oorzaak en gevolg, verandering en continuïteit, en hoe
// het verleden doorwerkt in het heden). b = band: 1 = Niveau 1–4, 2 = Niveau 5–8, 3 = Niveau 9–12.
const BRON = s => `<div class="leestekst bron">${s}</div>`;
// ---------- Wat vertelt de bron? 'b|bron|vraag|goed|fout|fout|fout|uitleg' ----------
const BRON_INHOUD = [
 '1|Een archeoloog vindt in een graf bij het skelet van een vrouw stenen messen, botten van herten en visgraten.|Wat vertelt deze vondst over de manier van leven?|Deze mensen leefden van jagen en vissen|Deze mensen kochten hun eten in een winkel|Deze mensen waren rijke kooplieden|Deze mensen woonden in een kasteel|De botten van herten en de visgraten laten zien dat ze jaagden en visten.',
 '1|Op een Romeinse grafsteen bij Nijmegen staat een soldaat afgebeeld met een helm, schild en zwaard.|Wie werd hier begraven?|Een Romeinse soldaat|Een monnik|Een boer uit de prehistorie|Een koopman van de VOC|De helm, het schild en het zwaard laten zien dat het een soldaat was.',
 '1|Een tekening uit een middeleeuws boek: een boer ploegt een akker, op de achtergrond staat een groot kasteel.|Wat laat deze tekening zien?|Boeren werkten op het land van een heer die in een kasteel woonde|Boeren woonden zelf in het kasteel|Er waren geen boeren in de middeleeuwen|Ridders ploegden zelf de akkers|De boer werkt op het land, de heer woont in het kasteel: dat is het hofstelsel.',
 '1|In een oude stadsrekening staat: "Betaald aan de metselaars voor het repareren van de stadsmuur: 40 gulden."|Wat weten we door deze bron?|De stad had een stadsmuur die werd onderhouden|De stad had geen geld|De stad werd door de Romeinen gebouwd|De metselaars werkten gratis|In de rekening staat dat er betaald is voor het repareren van de stadsmuur.',
 '1|Een schilderij uit 1650 laat een haven zien met heel veel grote zeilschepen en kooplieden met balen goederen.|Wat kun je uit dit schilderij afleiden?|Er werd veel handel gedreven|Er was oorlog in de haven|Er waren nog geen schepen|De mensen waren arm|De vele schepen en goederen laten zien dat er veel handel was.',
 '1|Uit een brief van een monnik, rond 700: "Wij hebben vandaag weer twintig Friezen gedoopt."|Wat deed deze monnik?|Hij bekeerde Friezen tot het christendom|Hij leerde Friezen zwemmen|Hij vocht tegen de Romeinen|Hij bouwde een hunebed|Dopen betekent dat iemand christen wordt.',
 '2|Dagboek, 1942: "Joden moeten hun fietsen inleveren. Joden mogen niet met de tram. Joden mogen niet in hun eigen auto rijden."|Wat vertelt deze bron?|Joden kregen tijdens de bezetting steeds meer verboden|Joden kregen een gratis fiets|De tram reed niet meer|Iedereen moest de fiets inleveren|De schrijver somt verboden op die alleen voor Joden golden.',
 '2|Een foto uit 1890 toont kinderen van ongeveer tien jaar aan het werk bij een machine in een textielfabriek.|Wat laat deze foto zien?|Kinderen werkten in fabrieken|Kinderen speelden in de fabriek|Er waren geen machines|Kinderen gingen elke dag naar school|De foto toont kinderen die bij een machine werken: kinderarbeid.',
 '2|Uit een advertentie van 1760: "Te koop op de plantage Rust en Werk: twaalf slaven, sterk en gezond."|Wat vertelt deze bron over de slavernij?|Mensen werden verkocht alsof ze spullen waren|Slaven waren vrij om te gaan|Plantages verkochten groente|Slavernij bestond niet in Suriname|Er worden mensen te koop aangeboden: dat is slavernij.',
 '2|Een affiche uit 1919: een vrouw stopt een stembiljet in een stembus. Erboven staat: "Eindelijk!"|Wat viert dit affiche?|Dat vrouwen mochten stemmen|Het einde van de oorlog|De eerste trein|De komst van de televisie|In 1919 kregen vrouwen in Nederland kiesrecht.',
 '2|Krantenbericht, 2 februari 1953: "Dijken bezweken. Honderden doden in Zeeland. Hulp onderweg."|Over welke gebeurtenis gaat dit bericht?|De watersnood|De Tweede Wereldoorlog|De Opstand|De aanleg van de Beemster|Dijken die bezwijken in Zeeland in 1953: de watersnood.',
 '2|Een spotprent uit 1860 toont een dikke Nederlandse ambtenaar die op de rug van een Javaanse boer zit.|Wat bedoelt de tekenaar?|Dat Nederland Javaanse boeren uitbuitte|Dat Javanen sterk waren|Dat ambtenaren graag reisden|Dat Java een rijk land was|De ambtenaar laat zich dragen door de boer: de boer moet het werk doen en de ambtenaar profiteert.',
 '3|Uit een toespraak van Hitler, 1933: "Er is maar één volk dat recht heeft op deze grond: het Duitse volk."|Welk kenmerk van het nationaalsocialisme zie je in deze bron?|Racisme: alleen het eigen volk zou rechten hebben|Democratie: iedereen mag meebeslissen|Liberalisme: zo min mogelijk overheid|Socialisme: gelijkheid voor arbeiders|Hitler zegt dat alleen het Duitse volk rechten heeft: dat is racistisch denken.',
 '3|Uit de Verklaring van de rechten van de mens en de burger, Frankrijk 1789: "De mensen worden vrij en gelijk in rechten geboren."|Bij welk kenmerkend aspect past deze bron?|Het streven naar grondrechten in de Franse revolutie|Het streven van vorsten naar absolute macht|De opkomst van handel en steden|De Koude Oorlog|Vrijheid en gelijke rechten voor iedereen: de grondrechten van de Franse revolutie.',
 '3|Uit een brief van Jan Pieterszoon Coen aan de Heren Zeventien, 1614: "Er kan geen handel zijn zonder oorlog, noch oorlog zonder handel."|Wat zegt Coen over de handel van de VOC?|Geweld hoorde voor hem bij de handel|De VOC wilde vreedzaam handelen|De VOC moest stoppen met handelen|Oorlog was slecht voor de handel|Coen vindt dat handel en oorlog samengaan.',
 '3|Een Sovjet-affiche uit 1935 toont een glimlachende Stalin tussen blije arbeiders voor een nieuwe fabriek.|Met welk doel werd dit affiche gemaakt?|Propaganda: mensen moesten positief denken over Stalin|Om een fabriek te verkopen|Om kritiek op Stalin te geven|Om te laten zien hoe arm de arbeiders waren|Een vrolijk beeld van de leider om mensen te beïnvloeden is propaganda.',
 '3|Statistiek: in 1960 woonden in Nederland ongeveer 1.000 mensen uit Turkije en Marokko, in 1980 ruim 200.000.|Welke ontwikkeling laat deze bron zien?|De komst van gastarbeiders en hun gezinnen|De dekolonisatie van Indonesië|De Europese eenwording|De watersnood|Het aantal steeg sterk door de komst van gastarbeiders en later hun gezinnen.',
 '3|Uit een rede van Churchill, 1946: "Van Stettin aan de Oostzee tot Triëst aan de Adriatische Zee is een IJzeren Gordijn over Europa neergedaald."|Wat bedoelt Churchill?|Europa was verdeeld in een Oost- en een West-blok|Er werd een muur van ijzer gebouwd door heel Europa|De Oostzee was bevroren|Europa ging samenwerken|Het IJzeren Gordijn staat voor de scheiding tussen het communistische Oosten en het Westen.'
];
// ---------- primaire of secundaire bron: 'beschrijving|p of s' ----------
const BRON_SOORT = [
 'Een Romeinse munt die bij Nijmegen is opgegraven|p','Een stenen bijl van 5000 jaar oud|p','Het dagboek van Anne Frank|p','Een foto van de bevrijding in mei 1945|p','De Nachtwacht van Rembrandt|p',
 'Een brief van Willem van Oranje uit 1572|p','Een krant van 2 februari 1953|p','Het reisverslag van een VOC-schipper uit 1620|p','Een affiche uit de verkiezingen van 1919|p','Een kaart uit de Atlas Maior van 1662|p',
 'Een tekening van een ridder in een middeleeuws boek|p','Een filmpje van de eerste televisie-uitzending|p',
 'Je geschiedenisboek over de Romeinen|s','Een documentaire uit 2020 over de Tweede Wereldoorlog|s','Een tekening in een kinderboek uit 2015 van hoe de hunebedden werden gebouwd|s',
 'Een website over de Gouden Eeuw, geschreven in 2022|s','Een spreekbeurt van een leerling over Karel de Grote|s','Een film uit 2019 over Michiel de Ruyter|s','Een nagebouwd Romeins fort in een museumpark|s','Een strip uit 1990 over de Opstand|s'
];
const BRON_MAKER = [
 '1|Op een muurschildering in een kerk uit 1400 staat een heilige die een draak verslaat.|Waarom liet de kerk dit schilderen?|Om de gelovigen een les te leren over goed en kwaad|Om te laten zien hoe draken er echt uitzagen|Om de schilder van de kerk beroemd te maken|Om de kerkmuur te beschermen tegen vocht|Kerken gebruikten schilderingen om verhalen uit het geloof te vertellen.',
 '1|Een portret van een rijke koopman in een mooie zwarte jas met een witte kraag, geschilderd in 1640.|Waarom liet de koopman dit portret maken?|Om te laten zien hoe rijk en belangrijk hij was|Omdat de stadhouder dat van elke koopman eiste|Om reclame te maken voor de stof van zijn jas|Om het portret later met winst te verkopen|Een duur portret liet zien dat je rijk en belangrijk was.',
 '1|Een prent uit 1584 laat zien hoe Willem van Oranje wordt vermoord, met een engel die hem naar de hemel brengt.|Wat vond de maker van Willem van Oranje?|Hij zag Willem als een held|Hij was blij dat Willem dood was|Hij vond Willem een verrader|Hij kende Willem niet|De engel laat zien dat de maker Willem een goed mens vond.',
 '1|Een Romeinse munt met het hoofd van keizer Augustus en de tekst "Augustus, zoon van een god".|Waarom liet de keizer dit op zijn munten zetten?|Zo zag iedereen die ermee betaalde hoe machtig hij was|Omdat er op de munt anders geen ruimte meer was|Om de munt zwaarder en dus meer waard te maken|Omdat hij zelf in de muntwerkplaats werkte|Munten gingen door veel handen: een handige manier om je macht te laten zien.',
 '1|Een monnik schrijft rond 800 in een kroniek: "Onze goede keizer Karel overwon de heidense Saksen, God zij dank."|Wat vond de monnik van Karel de Grote?|Hij vond Karel een goede, christelijke keizer|Hij vond Karel een slechte en wrede keizer|Hij was zelf een Saks en koos hun kant|Hij schreef alleen feiten op, zonder mening|Woorden als "onze goede keizer" en "God zij dank" laten zien dat hij aan Karels kant stond.',
 '1|Een reclameplaat van de spoorwegen uit 1900 toont een snelle trein en blije reizigers: "Reis snel en veilig!"|Waarom moet je oppassen met deze bron?|Het is reclame: de maker wil dat je met de trein gaat|De trein bestond in 1900 nog helemaal niet|De maker van de plaat reisde zelf nooit met de trein|De plaat is te oud om nog goed te kunnen lezen|Reclame laat alleen de goede kanten zien.',
 '2|Een Duitse krant in bezet Nederland, 1942: "De Duitse troepen beschermen Nederland tegen de vijand."|Waarom is deze bron eenzijdig?|De krant moest schrijven wat de Duitse bezetter wilde|De journalist was zelf niet bij de troepen|Het is een oude krant, dus hij klopt niet meer|De krant was alleen bedoeld voor kinderen|In bezet Nederland werden kranten gecontroleerd door de bezetter.',
 '2|Een schilderij van een plantage in Suriname, gemaakt in opdracht van de plantage-eigenaar, met vrolijk dansende tot slaaf gemaakte mensen.|Waarom geeft dit schilderij geen eerlijk beeld?|De eigenaar wilde zijn plantage mooier laten lijken|De schilder kon mensen nog niet goed schilderen|Er werkten in die tijd geen mensen op de plantage|Het schilderij is te klein om alles te laten zien|De opdrachtgever had er belang bij om de slavernij mooier voor te stellen dan hij was.',
 '2|Een verkiezingsaffiche uit 1918 van een arbeiderspartij: "Stem op ons voor de achturige werkdag!"|Wat wilde de maker bereiken?|Dat mensen op de arbeiderspartij gingen stemmen|Dat mensen langer en harder gingen werken|Dat de koning weer meer macht kreeg|Dat er minder fabrieken in Nederland kwamen|Een verkiezingsaffiche is gemaakt om stemmen te winnen.',
 '3|Een geschiedenisboek uit 1910 noemt de VOC "de trots van ons land" en zegt niets over geweld.|Hoe verklaar je deze kijk op de VOC?|Hij keek met de ideeën van 1910, toen men trots was op de koloniën|De schrijver had alle bronnen over de VOC zorgvuldig gelezen|In 1910 was er nog niets over de VOC bekend uit bronnen|Het boek gaat over een andere handelscompagnie dan de VOC|Elke tijd kijkt anders naar het verleden; dat heet standplaatsgebondenheid.',
 '3|Een Amerikaanse en een Russische krant schrijven in 1962 allebei over de Cubacrisis. Elk land geeft de ander de schuld.|Wat leer je hiervan over bronnen?|Je moet bronnen van beide kanten vergelijken|Kranten liegen altijd over andere landen|Alleen de Amerikaanse krant is betrouwbaar|Kranten zijn geen bruikbare bronnen|Door bronnen van verschillende kanten te vergelijken, krijg je een vollediger beeld.'
];
// ---------- feit of mening ----------
const FEIT_MENING = [
 'Willem van Oranje werd in 1584 vermoord.|f','De Nachtwacht is het mooiste schilderij ooit gemaakt.|m','De VOC werd in 1602 opgericht.|f','Karel de Grote was de beste koning die er ooit was.|m','In 1953 braken in Zeeland de dijken door.|f',
 'De Romeinen waren slimmer dan de Germanen.|m','Op 1 juli 1863 werd de slavernij in Suriname afgeschaft.|f','Het was vroeger veel gezelliger dan nu.|m','Napoleon lijfde Nederland in 1810 in bij Frankrijk.|f','Ridders waren de dapperste mensen van de middeleeuwen.|m',
 'Anne Frank schreef een dagboek in het Achterhuis.|f','De Gouden Eeuw was de beste tijd voor iedereen in Nederland.|m','De eerste trein in Nederland reed tussen Amsterdam en Haarlem.|f','Hunebedden zijn saai om te bekijken.|m','In 1919 kregen vrouwen in Nederland kiesrecht.|f',
 'Thorbecke had gelijk dat de koning minder macht moest krijgen.|m','De Hanze was een samenwerking van handelssteden.|f','Erasmus was de wijste man van zijn tijd.|m'
];
const BRON_BETROUW = [
 '2|Een leerling wil weten hoe kinderen in 1880 in fabrieken werkten. Welke bron is het meest bruikbaar?|Een verslag van een fabrieksinspecteur uit 1880|Een sprookjesboek over een fabriek uit 1880|Een foto van een moderne fabriek van nu|Een folder van een museum over fabrieken|Het verslag is gemaakt in die tijd door iemand die het met eigen ogen zag.',
 '2|Over de watersnood van 1953 zijn twee bronnen: een krantenbericht van 2 februari 1953 en een strip uit 2020. Welke is betrouwbaarder over wat er gebeurde?|Het krantenbericht van 1953|De strip uit 2020|Ze zijn allebei even betrouwbaar|Geen van beide is betrouwbaar|Het krantenbericht is uit de tijd zelf, gemaakt door verslaggevers die erbij waren.',
 '2|Een soldaat schrijft in 1916 een brief naar huis: "Het gaat prima hier, maak je geen zorgen." Waarom is dit misschien niet de hele waarheid?|Hij wilde thuis niemand ongerust maken|Het was echt heel gezellig in de loopgraven|Soldaten konden in 1916 nog niet schrijven|Brieven van soldaten kwamen nooit aan|Een maker kan redenen hebben om iets mooier te maken dan het was.',
 '2|Iemand vertelt in 2020 aan zijn kleinkind over de bevrijding van 1945, toen hij zes jaar was. Waar moet je op letten?|Hij was jong en kan na zo lang dingen vergeten|Ouderen vertellen altijd precies de waarheid|Hij was er zelf helemaal niet bij geweest|Het is een secundaire bron van een historicus|Herinneringen zijn waardevol, maar na 75 jaar kunnen ze veranderen.',
 '2|Je wilt weten hoe een Romeins fort eruitzag. Welke bron helpt het meest?|De opgegraven resten van een Romeins fort|Een tekenfilm over het leven van de Romeinen|Een foto van een kasteel uit de middeleeuwen|Een Romeins kookboek met recepten|De resten van het fort zelf vertellen hoe het gebouwd was.',
 '2|Twee kronieken beschrijven dezelfde veldslag. De ene zegt dat er 1000 vijanden waren, de andere 10.000. Wat doe je?|Meer bronnen zoeken en kijken wie ze schreef|Het hoogste aantal kiezen, want dat is spannender|Allebei de kronieken als onbruikbaar weggooien|Altijd de oudste van de twee kronieken geloven|Bij tegenstrijdige bronnen zoek je meer bronnen en kijk je naar de makers.',
 '3|Een historicus onderzoekt hoe Nederlanders in 1945 over de bevrijding dachten. Welke bron is het meest representatief?|Honderden dagboeken en brieven uit 1945|Eén dagboek van een burgemeester uit 1945|Een speelfilm over de bevrijding uit 2015|Een interview met een kind van nu|Veel bronnen van verschillende mensen geven een representatief beeld.',
 '3|Een bron is betrouwbaar als ... Welke aanvulling klopt?|de maker erbij was en niets wilde overdrijven|hij heel oud is en in een archief bewaard is|hij in een groot en bekend museum ligt|hij mooi en duidelijk is gemaakt|Betrouwbaarheid hangt af van de maker, zijn kennis en zijn bedoeling.',
 '3|Waarom is propaganda geen betrouwbare bron over hoe het echt was, maar wel een bruikbare bron?|Ze laat zien wat de makers wilden dat je dacht|Ze laat altijd precies zien hoe het echt was|Ze is gemaakt door eerlijke historici|Ze is nooit bruikbaar voor een historicus|Propaganda vertelt niet hoe het echt was, maar wel wat de machthebbers wilden: dat kun je onderzoeken.'
];
// wat maakt een bron betrouwbaarder? 'zin|j' = ja, 'zin|n' = nee
const BETROUW_TIK = ['De maker was er zelf bij|j','De bron is gemaakt in de tijd zelf|j','De maker had geen reden om te overdrijven|j','Andere bronnen zeggen hetzelfde|j','De maker had verstand van het onderwerp|j',
 'De bron is heel mooi gemaakt|n','Het is reclame of propaganda|n','De maker hoorde het jaren later van iemand anders|n','De bron is spannend geschreven|n','De maker wilde iets verkopen|n','De bron ligt in een groot museum|n'];
const parseB = x => { const d=x.split('|'); return {b:+d[0],bron:d[1],vraag:d[2],goed:d[3],fout:d.slice(4,7),uitleg:d[7]} };
const PI = BRON_INHOUD.map(parseB), PM = BRON_MAKER.map(parseB), PB = BRON_BETROUW.map(x=>{ const d=x.split('|'); return {b:+d[0],vraag:d[1],goed:d[2],fout:d.slice(3,6),uitleg:d[6]} });
// uit welk tijdvak komt de bron? (null = niet eenduidig; dan geen combinatievraag)
[1,2,null,null,6,3,9,8,7,9,10,8,9,7,6,9,10,9].forEach((t,i)=>{ PI[i].tv=t });
[4,6,5,2,3,null,9,null,9,null,10].forEach((t,i)=>{ PM[i].tv=t });
// combinatievraag (vanaf Niveau 5): wat zegt de bron, en uit welk tijdvak komt hij?
// Op de basisschool alleen bij bronnen uit tijdvakken die de leerling al heeft gehad.
const bronTwee = (v,n) => { const q=v._q, max=n>=5?10:Math.max(4,tvTot(n)); if(!q||!q.tv||q.tv>max) return null;
  return {intro:BRON(q.bron),delen:[{vraag:q.vraag,goed:q.goed,fout:q.fout},{vraag:'Uit welk tijdvak komt deze bron?',goed:tvNaam(q.tv),fout:buren(q.tv,max).map(x=>tvNaam(x.nr))}],
    uitleg:`${q.uitleg} De bron komt uit tijdvak ${q.tv}, de tijd van ${tvKlein(TV(q.tv))}.`} };
// aantikken: vier zinnen, minstens één van elke soort
function tikVier(r,lijst,soortGoed){ const sp=lijst.map(x=>x.split('|')); const g=r.shuffle(sp.filter(x=>x[1]===soortGoed)), f=r.shuffle(sp.filter(x=>x[1]!==soortGoed));
  const ng=r.int(1,3), z=r.shuffle(g.slice(0,ng).concat(f.slice(0,4-ng))); return {woorden:z.map(x=>x[0]),goed:z.map((x,i)=>x[1]===soortGoed?i:-1).filter(i=>i>=0)} }
const binnenBand = (lijst,n) => { const b=band(n); const l=lijst.filter(x=>x.b===b); return l.length?l.concat(lijst.filter(x=>x.b===b-1)):lijst.filter(x=>x.b<b) };

for(let n=1;n<=12;n++){
  MC({id:`R${n}.inhoud`,niv:n,dom:'R',sub:'inhoud',naam:'Wat vertelt deze bron?',
    uitleg:'Een bron is alles wat uit het verleden overgebleven is: voorwerpen, teksten, afbeeldingen. Lees of bekijk de bron goed en kijk alleen naar wat er echt staat of te zien is.',
    maak:r=>{ const q=r.pick(binnenBand(PI,n)); return {vraag:`${BRON(q.bron)}${q.vraag}`,goed:q.goed,fout:q.fout,uitleg:q.uitleg,_q:q} },
    tweeMaak:(r,v)=>bronTwee(v,n) });
  MC({id:`R${n}.soort`,niv:n,dom:'R',sub:'maker',naam:n<=4?'Uit die tijd of later gemaakt?':'Primaire en secundaire bronnen',flits:true,
    uitleg:'Een bron uit de tijd zelf heet een primaire bron (een munt, een brief, een foto van toen). Iets wat later over het verleden is gemaakt, zoals je geschiedenisboek of een film van nu, is een secundaire bron.',
    maak:r=>{ const [b,s]=r.pick(BRON_SOORT).split('|'); const p=s==='p';
      return n<=4 ? {vraag:`<b>${b}</b>. Is deze bron gemaakt in de tijd zelf, of later?`,goed:p?'In de tijd zelf':'Later, over het verleden',fout:p?['Later, over het verleden','Dat kun je nooit weten']:['In de tijd zelf','Dat kun je nooit weten'],uitleg:p?'Deze bron is gemaakt in de tijd zelf.':'Deze bron is later gemaakt, over het verleden.'}
        : {vraag:`<b>${b}</b>. Wat voor bron is dit?`,goed:p?'Een primaire bron':'Een secundaire bron',fout:p?['Een secundaire bron','Geen bron']:['Een primaire bron','Geen bron'],uitleg:p?'Gemaakt in de tijd zelf: een primaire bron.':'Later gemaakt over het verleden: een secundaire bron.'} },
    tikMaak:r=>Object.assign(tikVier(r,BRON_SOORT,'p'),{vraag:n<=4?'Tik alle bronnen aan die gemaakt zijn <b>in de tijd zelf</b>.':'Tik alle <b>primaire</b> bronnen aan.',zinnen:true,
      uitleg:'Primair (uit de tijd zelf): voorwerpen, brieven, foto\'s en kranten van toen. Secundair: alles wat later over het verleden is gemaakt, zoals boeken, films en websites van nu.'}) });
  if(n>=2) MC({id:`R${n}.maker`,niv:n,dom:'R',sub:'maker',naam:'Wie maakte de bron, en waarom?',
    uitleg:'Elke bron is door iemand gemaakt, met een bedoeling. Vraag je af: wie maakte dit, wanneer, en wat wilde de maker bereiken?',
    maak:r=>{ const q=r.pick(binnenBand(PM,n)); return {vraag:`${BRON(q.bron)}${q.vraag}`,goed:q.goed,fout:q.fout,uitleg:q.uitleg,_q:q} },
    tweeMaak:(r,v)=>bronTwee(v,n) });
  MC({id:`R${n}.feit`,niv:n,dom:'R',sub:'betrouwbaar',naam:'Feit of mening?',flits:true,
    uitleg:'Een feit kun je controleren: het is waar of niet waar. Een mening is wat iemand ervan vindt; daar kun je het mee oneens zijn. Woorden als mooiste, beste en saai wijzen vaak op een mening.',
    maak:r=>{ const [z,s]=r.pick(FEIT_MENING).split('|'); const f=s==='f'; return {vraag:`<i>${z}</i><br>Is dit een feit of een mening?`,goed:f?'Een feit':'Een mening',fout:f?['Een mening','Allebei niet']:['Een feit','Allebei niet'],uitleg:f?'Dit kun je controleren in bronnen: een feit.':'Dit is wat iemand ervan vindt: een mening.'} },
    tikMaak:r=>Object.assign(tikVier(r,FEIT_MENING,'m'),{vraag:'Tik alle <b>meningen</b> aan.',zinnen:true,
      uitleg:'Een mening herken je aan woorden als mooiste, beste, saai of gezellig: daar kun je het mee oneens zijn. Een feit kun je controleren.'}) });
  if(n>=5) MC({id:`R${n}.betrouwbaar`,niv:n,dom:'R',sub:'betrouwbaar',naam:'Betrouwbaar en bruikbaar',
    uitleg:'Betrouwbaar: kun je erop aan dat het klopt? Kijk naar de maker, of die erbij was en of die een reden had om te overdrijven. Bruikbaar: helpt de bron jou bij je vraag?',
    maak:r=>{ const q=r.pick(binnenBand(PB,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,uitleg:q.uitleg} },
    tikMaak:r=>Object.assign(tikVier(r,BETROUW_TIK,'j'),{vraag:'Tik alles aan wat een bron <b>betrouwbaarder</b> maakt.',zinnen:true,
      uitleg:'Een bron is betrouwbaarder als de maker erbij was of er verstand van had, als hij geen reden had om te overdrijven en als andere bronnen hetzelfde zeggen.'}) });
}

// ---------- Verbanden ----------
// oorzaak en gevolg: 'b|oorzaak|gevolg'
const OORZAAK = [
 '1|Mensen gingen landbouw bedrijven|ze gingen op één vaste plek wonen','1|De Romeinen wilden hun rijk beschermen|ze bouwden forten langs de Rijn','1|Monniken schreven boeken met de hand over|boeken waren zeldzaam en duur',
 '1|Er kwam meer handel|steden groeiden','1|De boekdrukkunst werd uitgevonden|boeken werden goedkoper en meer mensen konden lezen','1|De Spaanse koning vervolgde protestanten en hief hoge belastingen|de Nederlanden kwamen in opstand',
 '2|De VOC handelde in specerijen uit Azië|de Republiek werd rijk','2|Er werden fabrieken met stoommachines gebouwd|veel mensen trokken van het platteland naar de stad','2|Kinderen werkten lange dagen in fabrieken|Van Houten maakte een wet tegen kinderarbeid',
 '2|Het Duitse leger bombardeerde Rotterdam in mei 1940|Nederland gaf zich over','2|De dijken waren te zwak bij een zware storm in 1953|de Deltawerken werden gebouwd','2|Fabrieken hadden in de jaren zestig te weinig arbeiders|er kwamen gastarbeiders naar Nederland',
 '2|In 1959 werd bij Slochteren een enorme gasbel gevonden|bijna alle huizen gingen koken en stoken op aardgas','2|Napoleon lijfde Nederland in bij Frankrijk|iedereen moest een vaste achternaam hebben','2|Thorbecke schreef de grondwet van 1848|de koning kreeg minder macht',
 '3|De beurskrach van 1929|miljoenen mensen werden werkloos in de economische wereldcrisis','3|Na de Tweede Wereldoorlog wilden Europese landen nooit meer oorlog|ze gingen economisch samenwerken','3|Japan bezette Nederlands-Indië in de Tweede Wereldoorlog|de onafhankelijkheidsbeweging werd sterker',
 '3|De industrialisatie zorgde voor slechte omstandigheden voor arbeiders|er ontstonden vakbonden en socialistische partijen','3|Luther verspreidde zijn kritiek op de kerk met gedrukte pamfletten|zijn ideeën verspreidden zich snel door Europa','3|Vorsten wilden alle macht hebben|ze bouwden een eigen leger en bestuur op met ambtenaren',
 '3|Europeanen zochten een zeeroute naar de specerijen in Azië|de Europese overzeese expansie begon'
];
const VERANDER = [
 '1|Wat veranderde er toen jagers boeren werden?|Ze gingen op één plek wonen|Ze gingen in grote steden wonen|Ze trokken vaker rond|Er veranderde eigenlijk niets|Boeren moesten bij hun akkers en dieren blijven.',
 '1|Wat bleef hetzelfde tussen de tijd van monniken en ridders en de tijd van steden en staten?|De meeste mensen bleven boer|Iedereen ging in de stad wonen|Er kwamen overal fabrieken|Iedereen leerde lezen en schrijven|Ook toen steden groeiden, woonden de meeste mensen nog op het platteland.',
 '1|Hoe veranderde het reizen door de eerste trein in 1839?|Reizen ging veel sneller|Reizen werd langzamer|Mensen gingen niet meer reizen|Er kwamen meer paarden|De trein was veel sneller dan de trekschuit of de koets.',
 '1|Wat veranderde er toen de Romeinen in Nederland kwamen?|Er kwamen stenen gebouwen, wegen en forten|Er kwamen fabrieken met stoommachines|Iedereen werd meteen christen|Er kwamen kastelen met ridders|De Romeinen bouwden in steen; daarvoor woonden mensen in houten boerderijen.',
 '1|Wat veranderde er door de boekdrukkunst?|Boeken werden goedkoper en sneller gemaakt|Monniken gingen meer boeken overschrijven|Mensen lazen veel minder boeken dan eerst|Boeken werden alleen nog van perkament|Met losse letters kon je in korte tijd veel boeken drukken.',
 '1|Wat bleef in Nederland al eeuwenlang hetzelfde?|Mensen moesten zich beschermen tegen het water|Er was altijd een keizer die de baas was|Iedereen werkte als ridder voor een heer|Mensen woonden vooral in grote kastelen|Van terpen en dijken tot de Deltawerken: de strijd tegen het water loopt door de hele geschiedenis.',
 '2|Wat veranderde er door de grondwet van 1848?|De koning kreeg minder macht, het parlement meer|De koning kreeg juist alle macht in handen|Alle mannen en vrouwen mochten gaan stemmen|Nederland werd een republiek zonder koning|De ministers werden verantwoordelijk, niet meer de koning.',
 '2|Wat veranderde er in de jaren zestig in de huiskamer?|Bijna iedereen kreeg een televisie|Iedereen kreeg een eigen computer|Er kwamen open haarden in huis|Iedereen kreeg een mobiele telefoon|In de jaren zestig stond in bijna elke huiskamer een tv.',
 '2|Wat veranderde er voor vrouwen in 1919?|Ze mochten stemmen|Ze mochten voor het eerst werken|Ze mochten voor het eerst trouwen|Er veranderde niets|In 1919 kregen vrouwen kiesrecht.',
 '2|Na 1863 was de slavernij in Suriname afgeschaft. Wat bleef nog tien jaar hetzelfde?|Ze moesten nog tien jaar op de plantages werken|Ze mochten meteen gaan en staan waar ze wilden|Ze kregen allemaal land van de regering|Ze verhuisden allemaal naar Nederland|Tot 1873 moesten zij onder Staatstoezicht verplicht doorwerken.',
 '3|Welke verandering hoort bij de industriële revolutie?|Van handwerk thuis naar machines in fabrieken|Van fabrieken terug naar handwerk thuis|Van steden terug naar jagen en verzamelen|Van democratie naar een absolute koning|Machines namen het werk over en de productie verhuisde naar fabrieken.',
 '3|Wat is een voorbeeld van continuïteit (iets wat bleef) in de Republiek na de Opstand?|De gewesten en steden hielden hun eigen rechten|Er kwam een absolute koning aan de macht|Iedereen moest weer katholiek worden|De handel met andere landen stopte|De steden en gewesten behielden hun oude rechten, ook zonder koning.',
 '3|Hoe veranderde de positie van Nederland in de wereld na de dekolonisatie?|Nederland verloor zijn koloniën en richtte zich op Europa|Nederland kreeg er juist nieuwe koloniën in Azië bij|Nederland werd een wereldmacht met een grote vloot|Er veranderde niets aan de plaats van Nederland|Na Indonesië (1949) en Suriname (1975) richtte Nederland zich meer op Europa.'
];
const HEDEN = [
 '1|In veel steden staat nog een stadsmuur of een stadspoort. Uit welke tijd komen die meestal?|De tijd van steden en staten|De tijd van jagers en boeren|De tijd van televisie en computer|De tijd van de wereldoorlogen|Steden bouwden muren in de middeleeuwen, vooral in de tijd van steden en staten.',
 '1|Waarom heten veel plaatsen in Nederland bijvoorbeeld "Utrecht" of "Nijmegen"?|Ze komen van Romeinse forten en nederzettingen|Die namen zijn rond het jaar 2000 bedacht|Ze zijn genoemd naar ridders uit de middeleeuwen|Ze komen van handelsposten van de VOC|Utrecht (Traiectum) en Nijmegen (Noviomagus) waren Romeinse plaatsen.',
 '1|Welk lied herinnert nog steeds aan Willem van Oranje?|Het Wilhelmus|Hebban olla vogala|Lang zal ze leven|Sinterklaasliedjes|Het Wilhelmus is ons volkslied en gaat over Willem van Oranje.',
 '1|Waarom zijn de Deltawerken nu nog belangrijk?|Ze beschermen Zeeland en Zuid-Holland tegen de zee|Ze maken met water stroom voor heel Nederland|Ze zijn lang geleden gebouwd door de Romeinen|Ze zijn vooral bedoeld als brug voor treinen|Sinds de watersnood van 1953 beschermen ze het land tegen overstromingen.',
 '2|Wat herdenken we op 4 mei?|De mensen die omkwamen in oorlogen sinds 1940|Het einde van de slavernij in 1863|De verjaardag van de koning of koningin|De slachtoffers van de watersnood van 1953|Op 4 mei is de Nationale Dodenherdenking.',
 '2|Waarom wordt Keti Koti op 1 juli gevierd?|Het viert het einde van de slavernij in 1863|Het is de dag van de bevrijding in 1945|Het viert dat Suriname onafhankelijk werd|Het herdenkt de watersnood van 1953|Op 1 juli 1863 werd de slavernij in Suriname en op de Antillen afgeschaft.',
 '2|Waarom heet een vliegveld bij Amsterdam Schiphol en ligt het onder zeeniveau?|Het ligt in de drooggemalen Haarlemmermeer|Het is gebouwd op een oud Romeins fort|Er stond vroeger een groot kasteel|Het ligt op een oude zandbank in de zee|Net als de Beemster werd de Haarlemmermeer drooggemalen; daar ligt nu Schiphol.',
 '2|Waarom spreken veel mensen in Suriname Nederlands?|Suriname was lang een Nederlandse kolonie|Suriname ligt vlak naast Nederland|Ze leerden het via de televisie|Nederlands is de taal van heel Zuid-Amerika|Door de koloniale geschiedenis is Nederlands de officiële taal van Suriname.',
 '3|Waarom wordt er nu gediscussieerd over standbeelden van bijvoorbeeld J.P. Coen?|Hij wordt geëerd, maar deed veel geweld in Azië|Hij was de eerste koning van Nederland|Het standbeeld is te klein en te oud|Hij heeft in werkelijkheid nooit bestaan|Mensen geven verschillende betekenissen aan het verleden; daarover gaat de discussie.',
 '3|Waarom heeft Nederland nu nog een koning, maar beslist het parlement?|Dat staat sinds 1848 in de grondwet|De koning heeft nog steeds alle macht|Het parlement is pas in het jaar 2000 bedacht|Dat besliste de koning zelf in 1990|De grondwet van 1848 legde de basis: de koning is onschendbaar, de ministers zijn verantwoordelijk.',
 '3|Welke ontwikkeling uit het verleden verklaart dat Nederland nu een veelkleurige samenleving is?|Migratie uit de koloniën en van gastarbeiders|De komst van de Romeinen naar Nederland|Het hofstelsel in de middeleeuwen|De uitvinding van de boekdrukkunst|Mensen uit Indonesië, Suriname, de Antillen en gastarbeiders en hun gezinnen vestigden zich in Nederland.'
];
// verandering (v) of continuïteit (c)
const VERANDER_TIK = ['Na 1848 kreeg het parlement meer macht en de koning minder|v','Door de trein ging reizen veel sneller|v','Vanaf 1919 mochten vrouwen stemmen|v','Door de boekdrukkunst werden boeken goedkoper|v',
 'In de jaren zestig kreeg bijna iedereen een televisie|v','De eerste boeren gingen op één vaste plek wonen|v','Op 1 juli 1863 werd de slavernij in Suriname afgeschaft|v',
 'Ook toen de steden groeiden, woonden de meeste mensen nog op het platteland|c','Eeuwenlang moesten Nederlanders zich beschermen tegen het water|c','Het Wilhelmus wordt al eeuwenlang gezongen|c',
 'Amsterdam is al eeuwenlang een belangrijke handelsstad|c','Na de Opstand hielden de steden en gewesten hun eigen rechten|c','Al sinds 1815 is Nederland een koninkrijk|c'];
// het verleden in het heden: wat je nu ziet ↔ waar het vandaan komt
const HEDEN_KOPPEL = [['Het Wilhelmus','Willem van Oranje'],['Keti Koti op 1 juli','het einde van de slavernij in 1863'],['Dodenherdenking op 4 mei','de Tweede Wereldoorlog'],['De Deltawerken','de watersnood van 1953'],
 ['De naam Utrecht','een Romeins fort'],['Stadsmuren en stadspoorten','de middeleeuwen'],['Schiphol onder zeeniveau','de drooggemalen Haarlemmermeer'],['Nederlands in Suriname','de koloniale tijd'],
 ['Een parlement dat beslist, niet de koning','de grondwet van 1848'],['Hunebedden in Drenthe','de eerste boeren'],['De grachten van Amsterdam','de Gouden Eeuw'],['Betalen met de euro','de Europese samenwerking']];
const PO = OORZAAK.map(x=>{ const [b,o,g]=x.split('|'); return {b:+b,o,g} });
const PV = VERANDER.map(x=>{ const d=x.split('|'); return {b:+d[0],vraag:d[1],goed:d[2],fout:d.slice(3,6),uitleg:d[6]} });
const PH = HEDEN.map(x=>{ const d=x.split('|'); return {b:+d[0],vraag:d[1],goed:d[2],fout:d.slice(3,6),uitleg:d[6]} });
for(let n=1;n<=12;n++){
  const po=binnenBand(PO,n);
  MC({id:`V${n}.oorzaak`,niv:n,dom:'V',sub:'oorzaak',naam:'Oorzaak en gevolg',
    uitleg:'Een oorzaak is de reden waarom iets gebeurt. Een gevolg is wat er daardoor gebeurt. Test het met het woord "daardoor": oorzaak, daardoor gevolg.',
    maak:r=>{ const q=r.pick(po), ander=PO.filter(x=>x!==q); return r.ja() ? {vraag:`<i>${q.o}.</i><br>Wat was daarvan een <b>gevolg</b>?`,goed:Cap(q.g),fout:ander.map(x=>Cap(x.g)),uitleg:`${q.o}. Daardoor ${q.g}.`}
      : {vraag:`<i>${Cap(q.g)}.</i><br>Wat was daarvan de <b>oorzaak</b>?`,goed:q.o,fout:ander.map(x=>x.o),uitleg:`${q.o}. Daardoor ${q.g}.`} },
    koppel:(v,r)=>{ const ks=r.shuffle(po).slice(0,4); return {vraag:'Koppel elke oorzaak aan het gevolg.',paren:ks.map(x=>[x.o,Cap(x.g)])} } });
  MC({id:`V${n}.verandering`,niv:n,dom:'V',sub:'verandering',naam:'Wat veranderde er en wat bleef hetzelfde?',
    uitleg:'Geschiedenis gaat over verandering: wat was anders dan ervoor? Maar ook over continuïteit: wat bleef hetzelfde? Vergelijk steeds het "voor" en het "na".',
    maak:r=>{ const q=r.pick(binnenBand(PV,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,uitleg:q.uitleg} },
    tikMaak:r=>Object.assign(tikVier(r,VERANDER_TIK,'v'),{vraag:'Tik alle zinnen aan die over een <b>verandering</b> gaan. De andere zinnen gaan over iets wat hetzelfde bleef.',zinnen:true,
      uitleg:'Een verandering: na een bepaald moment was het anders dan ervoor. Continuïteit: iets bleef lange tijd hetzelfde.'}) });
  MC({id:`V${n}.heden`,niv:n,dom:'V',sub:'nu',naam:'Het verleden in het heden',
    uitleg:'Het verleden zie je overal terug: in plaatsnamen, gebouwen, feestdagen, onze taal en onze wetten. En mensen kijken soms verschillend naar hetzelfde verleden.',
    maak:r=>{ const q=r.pick(binnenBand(PH,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,uitleg:q.uitleg} },
    koppel:(v,r)=>({vraag:'Koppel wat je nu ziet aan waar het vandaan komt.',paren:r.shuffle(HEDEN_KOPPEL).slice(0,4)}) });
}
