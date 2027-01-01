// ===== Domeinen Bronnen (R) en Verbanden (V): historisch denken =====
// Conceptkerndoelen mens en maatschappij, domein Mens en tijd: met bronnen werken (wat vertelt de bron, wie maakte
// hem, is hij betrouwbaar en bruikbaar) en verbanden leggen (oorzaak en gevolg, verandering en continuïteit, en hoe
// het verleden doorwerkt in het heden). b = band: 1 = Niveau 1–4, 2 = Niveau 5–8, 3 = Niveau 9–12.
const BRON = s => `<div class="leestekst bron">${s}</div>`;
// ---------- Wat vertelt de bron? 'b|bron|vraag|goed|fout|fout|fout|uitleg' ----------
const BRON_INHOUD = [
 '1|Een archeoloog vindt een graf met het skelet van een vrouw. Erbij liggen stenen messen, hertenbotten en visgraten.|Wat vertelt deze vondst over de manier van leven?|Deze mensen leefden van jagen en vissen|Deze mensen kochten hun eten in een winkel§Er waren nog geen winkels. In het graf liggen stenen messen en botten van wilde dieren.|Deze mensen waren rijke kooplieden§Kooplieden herken je aan handel en geld, niet aan visgraten.|Deze mensen woonden in een kasteel§Kastelen kwamen pas duizenden jaren later, in de middeleeuwen.|De hertenbotten en visgraten laten zien dat ze jaagden en visten.',
 '1|Dit is een Romeinse grafsteen uit Nijmegen. Er staat een soldaat op met helm, schild en zwaard.|Wie werd hier begraven?|Een Romeinse soldaat|Een monnik§Een monnik draagt geen helm, schild en zwaard.|Een boer uit de prehistorie§Boeren uit de prehistorie kenden geen Romeinse grafstenen. De Romeinen kwamen veel later.|Een koopman van de VOC§De VOC bestond pas vanaf 1602, ruim 1500 jaar later.|Helm, schild en zwaard laten zien dat het een soldaat was.',
 '1|Een tekening uit een middeleeuws boek. Een boer ploegt een akker. Achter hem staat een groot kasteel.|Wat laat deze tekening zien?|Boeren werkten voor de heer van het kasteel|Boeren woonden zelf in het kasteel§De boer staat op de akker. Het kasteel op de achtergrond is van de heer.|In de middeleeuwen waren er geen boeren§Op de tekening ploegt juist een boer de akker.|Ridders ploegden zelf de akkers§Ridders vochten voor hun heer. Het land bewerken deden de boeren.|De boer werkt op het land, de heer woont in het kasteel. Dat is het hofstelsel.',
 '1|Zo kon een oude stadsrekening eruitzien: "Betaald aan de metselaars voor het repareren van de stadsmuur: 40 gulden."|Wat weten we door deze bron?|De stad had een stadsmuur die werd onderhouden|De stad had geen geld§De stad betaalde 40 gulden, dus er was wel geld.|De stad werd door de Romeinen gebouwd§In de rekening staat niets over Romeinen.|De metselaars werkten gratis§In de rekening staat dat de metselaars betaald werden.|In de rekening staat een betaling voor het repareren van de stadsmuur.',
 '1|Een schilderij uit 1650 toont een haven vol zeilschepen. Je ziet ook kooplieden met balen goederen.|Wat kun je uit dit schilderij afleiden?|Er werd veel handel gedreven|Er was oorlog in de haven§Je ziet kooplieden en goederen, geen gevechten.|Er waren nog geen schepen§Op het schilderij staan juist heel veel schepen.|De mensen waren arm§Grote schepen en balen goederen wijzen op rijkdom, niet op armoede.|De vele schepen en goederen laten zien dat er veel handel was.',
 '1|Zo kon een brief van een monnik rond 700 klinken: "Wij hebben vandaag weer twintig Friezen gedoopt."|Wat deed deze monnik?|Hij bekeerde Friezen tot het christendom|Hij leerde Friezen zwemmen§Dopen betekent iemand christen maken. Met zwemles heeft het niets te maken.|Hij vocht samen met Friezen tegen de Romeinen§De Romeinen waren rond 700 al lang weg uit Nederland.|Hij bouwde een hunebed§Hunebedden werden duizenden jaren eerder gebouwd door de eerste boeren.|Dopen betekent dat iemand christen wordt.',
 '2|Zo kon een dagboek uit 1942 klinken: "Joden moeten hun fietsen inleveren. Joden mogen niet met de tram. Joden mogen niet in hun eigen auto rijden."|Wat vertelt deze bron?|Joden kregen tijdens de bezetting steeds meer verboden|Joden kregen een gratis fiets§Er staat dat Joden hun fietsen moesten inleveren.|De tram reed niet meer§De tram reed wel, maar Joden mochten er niet meer in.|Iedereen in Nederland moest zijn fiets inleveren§Het verbod gold alleen voor Joden, niet voor iedereen.|De schrijver somt verboden op die alleen voor Joden golden.',
 '2|Een foto uit 1890 toont kinderen van ongeveer tien jaar in een textielfabriek. Ze werken bij een machine.|Wat laat deze foto zien?|Kinderen werkten in fabrieken|Kinderen speelden in de fabriek§De kinderen staan aan een machine te werken, niet te spelen.|Er waren geen machines§Op de foto staat juist een machine.|Kinderen gingen elke dag naar school§De kinderen zijn op de foto aan het werk in de fabriek, niet op school.|De foto toont kinderen die bij een machine werken: kinderarbeid.',
 '2|Zo kon een advertentie uit 1760 eruitzien: "Te koop op de plantage Rust en Werk: twaalf slaven, sterk en gezond."|Wat vertelt deze bron over de slavernij?|Mensen werden verkocht alsof ze spullen waren|Slaven waren vrij om te gaan§Wie te koop wordt aangeboden, is niet vrij.|Plantages verkochten groente§Er worden mensen verkocht, geen groente.|Slavernij bestond in die tijd niet in Suriname§De advertentie laat zien dat slavernij er wel bestond.|Er worden mensen te koop aangeboden: dat is slavernij.',
 '2|Een affiche uit 1919: een vrouw stopt een stembiljet in een stembus. Erboven staat: "Eindelijk!"|Wat viert dit affiche?|Dat vrouwen mochten stemmen|Het einde van de oorlog§Er staat een vrouw met een stembiljet, niets over oorlog.|De eerste trein§Op het affiche staat geen trein, maar een stembus.|De komst van de televisie§Televisie kwam pas veel later, na 1950.|In 1919 kregen vrouwen in Nederland kiesrecht.',
 '2|Zo kon een krantenbericht van 2 februari 1953 eruitzien: "Dijken bezweken. Honderden doden in Zeeland. Hulp onderweg."|Over welke gebeurtenis gaat dit bericht?|De watersnood|De Tweede Wereldoorlog§In 1953 was de oorlog al acht jaar voorbij. Het bericht gaat over dijken die doorbraken.|De Opstand§De Opstand was in de zestiende eeuw, niet in 1953.|De aanleg van de Beemster§De Beemster werd in 1612 drooggemalen. Het bericht gaat over dijken die bezweken.|Dijken die bezwijken in Zeeland in 1953: de watersnood.',
 '2|Een spotprent uit 1860 toont een dikke Nederlandse ambtenaar. Hij zit op de rug van een Javaanse boer.|Wat bedoelt de tekenaar?|Dat Nederland Javaanse boeren uitbuitte|Dat Javanen sterk waren§De boer draagt de ambtenaar: dat zegt iets over wie het zware werk moest doen.|Dat Nederlandse ambtenaren graag reisden§De tekenaar laat de verhouding tussen ambtenaar en boer zien, niet een reis.|Dat Java een rijk land was§De tekening gaat over wie er rijk werd: de ambtenaar, niet de boer.|De ambtenaar laat zich dragen door de boer. De boer doet het werk en de ambtenaar profiteert.',
 '3|Uit het partijprogramma van de NSDAP, de partij van Hitler, 1920 (punt 4): "Staatsburger kan alleen zijn wie volksgenoot is. Volksgenoot kan alleen zijn wie van Duits bloed is. Daarom kan geen Jood volksgenoot zijn."|Welk kenmerk van het nationaalsocialisme zie je in deze bron?|Racisme: alleen het eigen volk zou rechten hebben|Democratie: iedereen mag meebeslissen over het land§Het programma zegt juist dat alleen mensen van één volk burger mogen zijn. Dat is het tegenovergestelde van democratie.|Liberalisme: zo min mogelijk overheid§De bron gaat over welk volk rechten heeft, niet over de rol van de overheid.|Socialisme: gelijkheid voor arbeiders§De bron gaat over één volk boven alle anderen, niet over gelijkheid voor arbeiders.|Het programma zegt dat alleen wie van Duits bloed is burger mag zijn. Joden werden buitengesloten: dat is racistisch denken.',
 '3|Uit de Verklaring van de rechten van de mens en de burger, Frankrijk 1789: "De mensen worden vrij en gelijk in rechten geboren."|Bij welk kenmerkend aspect past deze bron?|Het streven naar grondrechten in de Franse revolutie|Het streven van vorsten naar absolute macht§Vrij en gelijk geboren is het tegenovergestelde van een vorst met alle macht.|De opkomst van handel en steden§De bron gaat over rechten van mensen, niet over handel.|De Koude Oorlog§De Koude Oorlog begon pas na 1945.|Vrijheid en gelijke rechten voor iedereen: de grondrechten van de Franse revolutie.',
 '3|Uit een brief van Jan Pieterszoon Coen aan de Heren Zeventien, 1614: "Er kan geen handel zijn zonder oorlog, noch oorlog zonder handel."|Wat zegt Coen over de handel van de VOC?|Geweld hoorde voor hem bij de handel|De VOC wilde vreedzaam handelen§Coen zegt juist dat handel niet zonder oorlog kan.|De VOC moest stoppen met handelen§Coen wil doorgaan met handelen, met geweld.|Oorlog was slecht voor de handel§Coen vindt juist dat oorlog bij de handel hoort.|Coen vindt dat handel en oorlog samengaan.',
 '3|Een Sovjet-affiche uit 1935 toont een glimlachende Stalin tussen blije arbeiders voor een nieuwe fabriek.|Met welk doel werd dit affiche gemaakt?|Propaganda: mensen moesten positief denken over Stalin|Om een fabriek te verkopen§Op het affiche staat Stalin, niet een fabriek die te koop is.|Kritiek: mensen moesten negatief denken over Stalin§Stalin glimlacht tussen blije arbeiders: dat is lof, geen kritiek.|Om te laten zien hoe arm de arbeiders waren§De arbeiders zijn blij afgebeeld, niet arm.|Een vrolijk beeld van de leider om mensen te beïnvloeden is propaganda.',
 '3|Statistiek: in 1960 woonden in Nederland ongeveer 1.000 mensen uit Turkije en Marokko, in 1980 ruim 200.000.|Welke ontwikkeling laat deze bron zien?|De komst van gastarbeiders en hun gezinnen|De dekolonisatie van Indonesië§Indonesië werd onafhankelijk rond 1949. De bron gaat over mensen uit Turkije en Marokko.|De samenwerking tussen landen in Europa§De bron gaat over mensen die naar Nederland kwamen, niet over samenwerking tussen landen.|De watersnood§De watersnood was in 1953 en had niets met Turkije of Marokko te maken.|Het aantal steeg sterk door de komst van gastarbeiders en later hun gezinnen.',
 '3|Uit een rede van Churchill, 1946: "Van Stettin aan de Oostzee tot Triëst aan de Adriatische Zee is een IJzeren Gordijn over Europa neergedaald."|Wat bedoelt Churchill?|Europa was verdeeld in een Oost- en een West-blok|Er werd een muur van ijzer gebouwd door heel Europa§Een ijzeren gordijn is beeldspraak. Er werd geen ijzeren muur door heel Europa gebouwd.|De Oostzee was bevroren§Churchill heeft het over een grens die Europa verdeelt, niet over het weer.|Europa ging samenwerken§Churchill zegt juist dat Europa verdeeld raakte.|Het IJzeren Gordijn staat voor de scheiding tussen het communistische Oosten en het Westen.'
];
// ---------- primaire of secundaire bron: 'beschrijving|p of s' ----------
const BRON_SOORT_TV = [ // 'tijdvak|bron|p of s'
 '1|Een stenen bijl van 5000 jaar oud|p',
 '1|Een pijlpunt van vuursteen, gevonden op een plek waar vroeger jagers woonden|p',
 '1|Een pot van klei van de eerste boeren, gevonden in een hunebed|p',
 '1|Een tekening uit 2015 in een kinderboek: zo werden hunebedden gebouwd|s',
 '1|Een tekening van een jagerskamp op een informatiebord uit 2018|s',
 '2|Een Romeinse munt die bij Nijmegen is opgegraven|p',
 '2|Een Romeinse helm die bij de Rijn in de grond is gevonden|p',
 '2|Een Romeinse grafsteen van een soldaat uit Nijmegen|p',
 '2|Je geschiedenisboek over de Romeinen|s',
 '2|Een nagebouwd Romeins fort in een museumpark|s',
 '3|Een munt uit de tijd van Karel de Grote|p',
 '3|Een bijbel die rond 800 door monniken met de hand is overgeschreven|p',
 '3|Een zwaard van een Viking, gevonden in een rivier|p',
 '3|Een spreekbeurt van een leerling over Karel de Grote|s',
 '3|Een tekenfilm uit 2010 over de Vikingen|s',
 '4|Een tekening van een ridder in een middeleeuws boek|p',
 '4|De oorkonde waarmee een stad in 1300 stadsrechten kreeg|p',
 '4|Een stuk van de oude stadsmuur van een middeleeuwse stad|p',
 '4|Een poster uit 2021 over het leven in een middeleeuwse stad|s',
 '4|Een historische roman uit 2005 over een ridder|s',
 '5|Een brief van Willem van Oranje uit 1572|p',
 '5|Een spotprent uit 1570 over de hertog van Alva|p',
 '5|Een pamflet tegen de Spaanse koning, gedrukt in 1581|p',
 '5|Een strip uit 1990 over de Opstand|s',
 '5|Een toneelstuk uit 2019 over Willem van Oranje|s',
 '6|De Nachtwacht van Rembrandt|p',
 '6|Het reisverslag van een VOC-schipper uit 1620|p',
 '6|Een kaart uit de Atlas Maior van 1662|p',
 '6|Een website over de Gouden Eeuw, geschreven in 2022|s',
 '6|Een film uit 2019 over Michiel de Ruyter|s',
 '7|Een pamflet van de patriotten uit 1785|p',
 '7|Een kaart van een plantage in Suriname uit 1750|p',
 '7|Het planetarium dat Eise Eisinga tussen 1774 en 1781 bouwde|p',
 '7|Een boek uit 2020 over de slavernij in Suriname|s',
 '7|Een les op YouTube uit 2021 over de pruikentijd|s',
 '8|Een foto van kinderen in een textielfabriek uit 1890|p',
 '8|Een treinkaartje van Amsterdam naar Haarlem uit 1839|p',
 '8|Het boek met de grondwet van 1848, gedrukt in dat jaar|p',
 '8|Een schoolplaat uit 1960 over Napoleon in Nederland|s',
 '8|Een museumfilm uit 2015 over stoommachines|s',
 '9|Het dagboek van Anne Frank|p',
 '9|Een foto van de bevrijding in mei 1945|p',
 '9|Een affiche uit de verkiezingen van 1919|p',
 '9|Een documentaire uit 2020 over de Tweede Wereldoorlog|s',
 '9|Een stripboek uit 2010 over het verzet|s',
 '10|Een krant van 2 februari 1953|p',
 '10|Een opname van de eerste televisie-uitzending in 1951|p',
 '10|Een krant uit 1969 met een foto van de eerste mens op de maan|p',
 '10|Een documentaire uit 2023 over de watersnood van 1953|s',
 '10|Een website uit 2022 over de eerste gastarbeiders|s'
];
const BRON_SOORT = BRON_SOORT_TV.map(x=>x.slice(x.indexOf('|')+1));
const BRON_MAKER = [
 '1|Een kerkschildering uit 1400 toont een heilige die een draak verslaat.|Waarom liet de kerk dit schilderen?|Om de gelovigen een les te leren over goed en kwaad|Om te laten zien hoe draken er echt uitzagen§Draken bestaan niet: de draak staat voor het kwaad.|Om de schilder van de kerk beroemd te maken§Kerken wilden gelovigen iets leren. Ze wilden de schilder niet beroemd maken.|Om de kerkmuur te beschermen tegen vocht§Een schildering beschermt de muur niet tegen vocht.|Kerken gebruikten schilderingen om verhalen uit het geloof te vertellen.',
 '1|Een portret uit 1640 van een rijke koopman. Hij draagt een zwarte jas met een witte kraag.|Waarom liet de koopman dit portret maken?|Om te laten zien hoe rijk en belangrijk hij was|Omdat de stadhouder dat van elke koopman eiste§De stadhouder bepaalde niet welke portretten kooplieden lieten maken.|Om reclame te maken voor de stof van zijn jas§Het portret gaat over de koopman zelf, niet over de stof.|Om het portret later met winst te verkopen§Met een portret van jezelf laat je zien wie je bent. Je verkoopt het niet.|Een duur portret liet zien dat je rijk en belangrijk was.',
 '1|Een prent uit 1584 toont de moord op Willem van Oranje. Een engel brengt hem naar de hemel.|Wat vond de maker van Willem van Oranje?|Hij zag Willem als een held|Hij was blij dat Willem dood was§De engel laat zien dat de maker Willem een goed mens vond.|Hij vond Willem een verrader§Een verrader breng je niet met een engel naar de hemel.|Hij kende Willem niet§De maker tekent Willem als een held. Hij wist dus wie Willem was.|De engel laat zien dat de maker Willem een goed mens vond.',
 '1|Een Romeinse munt van keizer Augustus met de tekst "Augustus, zoon van een god".|Waarom liet de keizer dit op zijn munten zetten?|Zo zag iedereen die ermee betaalde hoe machtig hij was|Omdat er op de munt anders geen ruimte meer was§Er was genoeg ruimte op de munt. De keizer koos zelf deze tekst.|Om de munt zwaarder en dus meer waard te maken§De tekst maakt de munt niet zwaarder.|Omdat hij zelf in de muntwerkplaats werkte§Een keizer werkte niet zelf in de muntwerkplaats.|Munten gingen door veel handen. Zo kon een vorst goed zijn macht laten zien.',
 '1|Zo kon een monnik rond 800 in een kroniek schrijven: "Onze goede keizer Karel overwon de heidense Saksen, God zij dank."|Wat vond de monnik van Karel de Grote?|Hij vond Karel een goede, christelijke keizer|Hij vond Karel een slechte en wrede keizer§De monnik noemt Karel "onze goede keizer".|Hij was zelf een Saks en koos hun kant§Een Saks noemt de Saksen geen heidenen. Hij dankt God niet voor hun nederlaag.|Hij schreef alleen feiten op, zonder mening§"Onze goede keizer" en "God zij dank" zijn meningen, geen feiten.|Woorden als "onze goede keizer" en "God zij dank" tonen dat hij voor Karel was.',
 '1|Een reclameplaat uit 1900 toont een trein en blije reizigers. Erop staat: "Reis snel en veilig!"|Waarom moet je oppassen met deze bron?|Het is reclame: de maker wil dat je met de trein gaat|De trein bestond in 1900 nog helemaal niet§In 1900 reden er al ruim zestig jaar treinen in Nederland.|De maker van de plaat reisde zelf nooit met de trein§Of de maker zelf reisde, maakt niet uit. Het gaat erom dat het reclame is.|De plaat is te oud om nog goed te kunnen lezen§Je kunt de plaat goed lezen. Het probleem is dat reclame alleen de mooie kant laat zien.|Reclame laat alleen de goede kanten zien.',
 '2|Zo kon een Duitse krant in bezet Nederland in 1942 schrijven: "De Duitse troepen beschermen Nederland tegen de vijand."|Waarom is deze bron eenzijdig?|De krant moest schrijven wat de Duitse bezetter wilde|De journalist was zelf niet bij de troepen§Ook een journalist die erbij is, moest in bezet Nederland schrijven wat de Duitsers wilden.|Het is een oude krant, dus hij klopt niet meer§Een oude krant kan wel kloppen. Deze krant is eenzijdig omdat de bezetter bepaalde wat erin stond.|De krant was alleen bedoeld voor kinderen§De krant was voor iedereen bedoeld.|In bezet Nederland werden kranten gecontroleerd door de bezetter.',
 '2|Een schilderij van een plantage in Suriname, gemaakt in opdracht van de eigenaar. Je ziet vrolijk dansende tot slaaf gemaakte mensen.|Waarom geeft dit schilderij geen eerlijk beeld?|De eigenaar wilde zijn plantage mooier laten lijken|De schilder kon mensen nog niet goed schilderen§Schilders konden toen heel goed mensen schilderen. Het gaat om wat de eigenaar wilde laten zien.|Er werkten in die tijd geen mensen op de plantage§Op plantages moesten juist tot slaaf gemaakte mensen werken.|Het schilderij is te klein om alles te laten zien§Het gaat niet om de grootte, maar om wie het schilderij liet maken en waarom.|De opdrachtgever wilde de slavernij mooier laten lijken dan hij was.',
 '2|Een verkiezingsaffiche uit 1918 van een arbeiderspartij: "Stem op ons voor de achturige werkdag!"|Wat wilde de maker bereiken?|Dat mensen op de arbeiderspartij gingen stemmen|Dat mensen langer en harder gingen werken§Een arbeiderspartij wilde juist kortere werkdagen: acht uur.|Dat de koning weer meer macht kreeg§Het affiche gaat over werktijden, niet over de koning.|Dat er minder fabrieken in Nederland kwamen§Het affiche gaat over betere werktijden in fabrieken, niet over minder fabrieken.|Een verkiezingsaffiche is gemaakt om stemmen te winnen.',
 '3|Een geschiedenisboek uit 1910 noemt de VOC "de trots van ons land" en zegt niets over geweld.|Hoe verklaar je deze kijk op de VOC?|Hij keek met de ideeën van 1910, toen men trots was op de koloniën|De schrijver had alle bronnen over de VOC zorgvuldig gelezen§Juist omdat hij niets zegt over geweld, heeft de schrijver niet alle kanten bekeken.|In 1910 was er nog niets over de VOC bekend uit bronnen§Er waren in 1910 al veel bronnen over de VOC.|Het boek gaat over een andere handelscompagnie dan de VOC§Het boek noemt de VOC zelf.|Elke tijd kijkt anders naar het verleden; dat heet standplaatsgebondenheid.',
 '3|Een Amerikaanse en een Russische krant schrijven in 1962 allebei over de Cubacrisis. Elk land geeft de ander de schuld.|Wat leer je hiervan over bronnen?|Je moet bronnen van beide kanten vergelijken|Kranten liegen altijd over andere landen§Niet altijd. Elke krant kiest wel een kant, daarom vergelijk je ze.|Alleen de Amerikaanse krant is betrouwbaar§Ook de Amerikaanse krant gaf de ander de schuld en koos een kant.|Kranten zijn geen bruikbare bronnen§Kranten zijn wel bruikbaar, als je bronnen van beide kanten vergelijkt.|Door bronnen van verschillende kanten te vergelijken, krijg je een vollediger beeld.'
];
// ---------- feit of mening ----------
const FEIT_MENING_TV = [ // 'tijdvak|zin|f of m'
 '1|Hunebedden zijn saai om te bekijken.|m',
 '1|Hunebedden zijn gebouwd met zwerfstenen uit de ijstijd.|f',
 '1|De eerste boeren hielden koeien, schapen en geiten.|f',
 '1|Jagers maakten pijlpunten van vuursteen.|f',
 '1|Jagen was een leuker leven dan boer zijn.|m',
 '1|Een hunebed is het indrukwekkendste bouwwerk van Drenthe.|m',
 '2|De Romeinen waren slimmer dan de Germanen.|m',
 '2|De Romeinen bouwden forten langs de Rijn.|f',
 '2|De Romeinen spraken Latijn.|f',
 '2|De Rijn was in Nederland de grens van het Romeinse Rijk.|f',
 '2|Romeinse badhuizen waren fijner dan onze zwembaden.|m',
 '2|Julius Caesar was de belangrijkste Romein ooit.|m',
 '3|Karel de Grote was de beste koning die er ooit was.|m',
 '3|Willibrord werd bisschop van Utrecht.|f',
 '3|Karel de Grote werd in het jaar 800 tot keizer gekroond.|f',
 '3|Vikingen vielen Dorestad meerdere keren aan.|f',
 '3|Monniken hadden het saaiste leven van iedereen.|m',
 '3|De Vikingen waren de stoerste mensen van hun tijd.|m',
 '4|De Hanze was een samenwerking van handelssteden.|f',
 '4|Ridders waren de dapperste mensen van de middeleeuwen.|m',
 '4|In de middeleeuwen kregen veel steden stadsrechten.|f',
 '4|Ridders vochten te paard met een zwaard en een lans.|f',
 '4|Wonen in een kasteel was veel leuker dan wonen in een stad.|m',
 '4|De middeleeuwen waren een donkere en domme tijd.|m',
 '5|Willem van Oranje werd in 1584 vermoord.|f',
 '5|Erasmus was de wijste man van zijn tijd.|m',
 '5|In 1566 was de Beeldenstorm.|f',
 '5|De Opstand begon in 1568.|f',
 '5|Filips II was een slechte koning.|m',
 '5|De Beeldenstorm was een goed idee.|m',
 '6|De Nachtwacht is het mooiste schilderij ooit gemaakt.|m',
 '6|De VOC werd in 1602 opgericht.|f',
 '6|De Gouden Eeuw was de beste tijd voor iedereen in Nederland.|m',
 '6|Rembrandt schilderde De Nachtwacht.|f',
 '6|De Beemster werd in 1612 drooggemalen.|f',
 '6|Michiel de Ruyter was de grootste held van Nederland.|m',
 '7|Eise Eisinga bouwde een planetarium in Franeker.|f',
 '7|De patriotten verzetten zich tegen stadhouder Willem V.|f',
 '7|In Suriname moesten tot slaaf gemaakte mensen op plantages werken.|f',
 '7|De pruikentijd had de mooiste kleren.|m',
 '7|De patriotten hadden gelijk.|m',
 '7|Eise Eisinga was de slimste man van Friesland.|m',
 '8|Op 1 juli 1863 werd de slavernij in Suriname afgeschaft.|f',
 '8|Napoleon lijfde Nederland in 1810 in bij Frankrijk.|f',
 '8|De eerste trein in Nederland reed tussen Amsterdam en Haarlem.|f',
 '8|Thorbecke had gelijk dat de koning minder macht moest krijgen.|m',
 '8|De trein was de beste uitvinding van de negentiende eeuw.|m',
 '8|Het Kinderwetje kwam veel te laat.|m',
 '9|Anne Frank schreef een dagboek in het Achterhuis.|f',
 '9|In 1919 kregen vrouwen in Nederland kiesrecht.|f',
 '9|Rotterdam werd op 14 mei 1940 gebombardeerd.|f',
 '9|Het verzet was het dapperste wat iemand kon doen.|m',
 '9|De jaren twintig waren de leukste jaren van de eeuw.|m',
 '9|Anne Frank schreef het mooiste dagboek ooit.|m',
 '10|In 1953 braken in Zeeland de dijken door.|f',
 '10|Het was vroeger veel gezelliger dan nu.|m',
 '10|Suriname werd in 1975 onafhankelijk.|f',
 '10|Sinds 2002 betalen we in Nederland met de euro.|f',
 '10|Televisie was vroeger leuker dan nu.|m',
 '10|De euro is beter dan de gulden.|m'
];
const FEIT_MENING = FEIT_MENING_TV.map(x=>x.slice(x.indexOf('|')+1));
const BRON_BETROUW = [
 '2|Een leerling wil weten hoe kinderen in 1880 in fabrieken werkten. Welke bron is het meest bruikbaar?|Een verslag van een fabrieksinspecteur uit 1880|Een sprookjesboek over een fabriek uit 1880§Een sprookje is verzonnen, ook al speelt het zich af in 1880.|Een foto van een moderne fabriek van nu§Een fabriek van nu laat niet zien hoe het in 1880 was.|Een folder van een museum over fabrieken§Een folder van nu is later gemaakt. De inspecteur was er zelf bij, in 1880.|Het verslag is gemaakt in die tijd door iemand die het met eigen ogen zag.',
 '2|Over de watersnood van 1953 zijn twee bronnen. Bron 1: een krantenbericht van 2 februari 1953. Bron 2: een strip uit 2020. Welke is betrouwbaarder over wat er gebeurde?|Het krantenbericht van 1953|De strip uit 2020§Een strip uit 2020 is veel later gemaakt en kan dingen verzinnen.|Ze zijn allebei even betrouwbaar§De krant was er in 1953 zelf bij, de strip niet.|Geen van beide is betrouwbaar§Het krantenbericht is uit de tijd zelf en gemaakt door mensen die het meemaakten.|Het krantenbericht is uit de tijd zelf, gemaakt door verslaggevers die erbij waren.',
 '2|Een soldaat schrijft in 1916 een brief naar huis: "Het gaat prima hier, maak je geen zorgen." Waarom is dit misschien niet de hele waarheid?|Hij wilde thuis niemand ongerust maken|Het was echt heel gezellig in de loopgraven§In de loopgraven was het vies, koud en gevaarlijk.|Soldaten konden in 1916 nog niet schrijven§Soldaten schreven in 1916 juist veel brieven naar huis.|Brieven van soldaten kwamen nooit aan§Er zijn duizenden brieven van soldaten bewaard gebleven.|Een maker kan redenen hebben om iets mooier te maken dan het was.',
 '2|In 2020 vertelt een opa zijn kleinkind over de bevrijding van 1945. Hij was toen zes jaar. Waar moet je op letten?|Hij was jong en kan na zo lang dingen vergeten|Ouderen vertellen altijd precies de waarheid§Niemand onthoudt alles precies, ook ouderen niet.|Hij was er zelf helemaal niet bij geweest§Hij was er wel bij: hij was toen zes jaar.|Het is een secundaire bron van een historicus§Hij vertelt over wat hij zelf meemaakte. Dan is het geen bron van een historicus.|Herinneringen zijn waardevol, maar na 75 jaar kunnen ze veranderen.',
 '2|Je wilt weten hoe een Romeins fort eruitzag. Welke bron helpt het meest?|De opgegraven resten van een Romeins fort|Een tekenfilm over het leven van de Romeinen§Een tekenfilm is veel later gemaakt en kan dingen verzinnen.|Een foto van een kasteel uit de middeleeuwen§Een middeleeuws kasteel is iets anders dan een Romeins fort.|Een Romeins kookboek met recepten§Een kookboek vertelt over eten, niet over hoe een fort eruitzag.|De resten van het fort zelf vertellen hoe het gebouwd was.',
 '2|Twee kronieken beschrijven dezelfde veldslag. De ene zegt dat er 1000 vijanden waren, de andere 10.000. Wat doe je?|Meer bronnen zoeken en kijken wie ze schreef|Het hoogste aantal kiezen, want dat is spannender§Spannend is niet hetzelfde als waar.|Allebei de kronieken als onbruikbaar weggooien§Je gooit ze niet weg: je zoekt uit welke betrouwbaarder is.|Altijd de oudste van de twee kronieken geloven§Oud is niet altijd betrouwbaar. Kijk wie de kroniek schreef en of die erbij was.|Bij tegenstrijdige bronnen zoek je meer bronnen en kijk je naar de makers.',
 '3|Een historicus onderzoekt hoe Nederlanders in 1945 over de bevrijding dachten. Welke bron is het meest representatief?|Honderden dagboeken en brieven uit 1945|Eén dagboek van een burgemeester uit 1945§Eén dagboek laat zien wat één persoon dacht, niet wat veel Nederlanders dachten.|Een speelfilm over de bevrijding uit 2015§Een speelfilm uit 2015 is veel later gemaakt.|Een interview met een kind van nu§Een kind van nu was er in 1945 niet bij.|Veel bronnen van verschillende mensen geven een representatief beeld.',
 '3|Een bron is betrouwbaar als ... Welke aanvulling klopt?|de maker erbij was en niets wilde overdrijven|hij heel oud is en in een archief bewaard is§Oud zijn maakt een bron niet betrouwbaar. Kijk naar de maker.|hij in een groot en bekend museum ligt§Ook in een museum liggen bronnen die overdrijven.|hij mooi en duidelijk is gemaakt§Mooi gemaakt is niet hetzelfde als waar.|Betrouwbaarheid is afhankelijk van de maker, zijn kennis en zijn bedoeling.',
 '3|Waarom is propaganda geen betrouwbare bron over hoe het echt was, maar wel een bruikbare bron?|Ze laat zien wat de makers wilden dat je dacht|Ze laat altijd precies zien hoe het echt was§Propaganda laat juist een mooie of eenzijdige kant zien.|Ze is gemaakt door eerlijke historici§Propaganda wordt gemaakt door een regering of partij die iets wil bereiken.|Ze is nooit bruikbaar voor een historicus§Propaganda is wel bruikbaar: ze laat zien wat de makers wilden dat mensen dachten.|Propaganda vertelt niet hoe het echt was, maar wel wat de machthebbers wilden: dat kun je onderzoeken.'
];
// wat maakt een bron betrouwbaarder? 'zin|j' = ja, 'zin|n' = nee
const BETROUW_TIK = ['De maker was er zelf bij|j','De maker schreef het meteen op, toen hij het nog goed wist|j','De maker had geen reden om te overdrijven|j','Andere bronnen zeggen hetzelfde|j','De maker had verstand van het onderwerp|j',
 'De bron is heel mooi gemaakt|n','Het is reclame of propaganda|n','De maker hoorde het jaren later van iemand anders|n','De bron is spannend geschreven|n','De maker wilde iets verkopen|n','De bron ligt in een groot museum|n'];
// foute opties met waarom-uitleg: 'fout§waarom'
const foutFb = l => { const fbs={}, fout=l.map(f=>{ const [t,w]=f.split('§'); if(w) fbs[t]=w; return t }); return {fout,fbs} };
const parseB = x => { const d=x.split('|'); return Object.assign({b:+d[0],bron:d[1],vraag:d[2],goed:d[3],uitleg:d[7]},foutFb(d.slice(4,7))) };
const PI = BRON_INHOUD.map(parseB), PM = BRON_MAKER.map(parseB), PB = BRON_BETROUW.map(x=>{ const d=x.split('|'); return Object.assign({b:+d[0],vraag:d[1],goed:d[2],uitleg:d[6]},foutFb(d.slice(3,6))) });
// uit welk tijdvak komt de bron? (null = niet eenduidig; dan geen combinatievraag)
[1,2,null,null,6,3,9,8,7,9,10,8,9,7,6,9,10,9].forEach((t,i)=>{ PI[i].tv=t });
[4,6,5,2,3,null,9,null,9,null,10].forEach((t,i)=>{ PM[i].tv=t });
// combinatievraag (vanaf Niveau 5): wat zegt de bron, en uit welk tijdvak komt hij?
// Op de basisschool alleen bij bronnen uit tijdvakken die de leerling al heeft gehad.
const bronTwee = (v,n) => { const q=v._q, max=n>=5?10:Math.max(4,tvTot(n)); if(!q||!q.tv||q.tv>max) return null;
  return {intro:BRON(q.bron),delen:[{vraag:q.vraag,goed:q.goed,fout:q.fout,fbs:q.fbs},{vraag:'Uit welk tijdvak komt deze bron?',goed:tvNaam(q.tv),...FB(buren(q.tv,max),x=>tvNaam(x.nr),fbTv)}],
    uitleg:`${q.uitleg} De bron komt uit tijdvak ${q.tv}, de tijd van ${tvKlein(TV(q.tv))}.`} };
// aantikken: vier zinnen, minstens één van elke soort
// tikvraag: bij één goed antwoord een vraag in het enkelvoud, nooit 'Tik alle ... aan' (kwaliteitscontrole 1-1)
const tikKies = t => { t.vraag=t.goed.length===1?t.een:t.meer; delete t.een; delete t.meer; return t };
function tikVier(r,lijst,soortGoed){ const sp=lijst.map(x=>x.split('|')); const g=r.shuffle(sp.filter(x=>x[1]===soortGoed)), f=r.shuffle(sp.filter(x=>x[1]!==soortGoed));
  const ng=r.int(1,3), z=r.shuffle(g.slice(0,ng).concat(f.slice(0,4-ng))); return {woorden:z.map(x=>x[0]),goed:z.map((x,i)=>x[1]===soortGoed?i:-1).filter(i=>i>=0)} }
const binnenBand = (lijst,n) => { const b=band(n); const l=lijst.filter(x=>x.b===b); return l.length?l.concat(lijst.filter(x=>x.b===b-1)):lijst.filter(x=>x.b<b) };

// zinnen bij de tijdvakken die niveau n nu leert (FOCUS); te weinig, dan alles
const nivZinnen = (L,n) => { const l=L.filter(x=>FOCUS[n].includes(+x.split('|')[0])).map(x=>x.slice(x.indexOf('|')+1)); return l.length>=5?l:L.map(x=>x.slice(x.indexOf('|')+1)) };
for(let n=1;n<=12;n++){
  const bsN=nivZinnen(BRON_SOORT_TV,n), fmN=nivZinnen(FEIT_MENING_TV,n);
  MC({id:`R${n}.inhoud`,niv:n,dom:'R',sub:'inhoud',naam:'Wat vertelt deze bron?',waarom:'Dat staat niet in de bron en is er ook niet aan te zien. Kijk alleen naar wat er echt staat of te zien is.',
    uitleg:'Een bron is alles wat over is uit het verleden. Denk aan voorwerpen, teksten en afbeeldingen. Bekijk de bron goed. Kijk alleen naar wat er echt staat of te zien is.',
    maak:r=>{ const q=r.pick(binnenBand(PI,n)); return {vraag:`${BRON(q.bron)}${q.vraag}`,goed:q.goed,fout:q.fout,fbs:q.fbs,uitleg:q.uitleg,_q:q} },
    tweeMaak:(r,v)=>bronTwee(v,n) });
  MC({id:`R${n}.soort`,niv:n,dom:'R',sub:'maker',naam:n<=4?'Uit die tijd of later gemaakt?':'Primaire en secundaire bronnen',flits:true,
    uitleg:'Een bron uit de tijd zelf heet een primaire bron. Denk aan een munt, een brief of een foto van toen. Iets wat later is gemaakt, heet een secundaire bron. Denk aan je geschiedenisboek of een film van nu.',
    maak:r=>{ const [b,s]=r.pick(bsN).split('|'); const p=s==='p';
      return n<=4 ? {vraag:`<b>${b}</b>. Is deze bron gemaakt in de tijd zelf, of later?`,goed:p?'In de tijd zelf':'Later, over het verleden',fout:p?['Later, over het verleden','Dat kun je nooit weten']:['In de tijd zelf','Dat kun je nooit weten'],fbs:{'Later, over het verleden':'Deze bron komt uit de tijd zelf. Hij is gemaakt toen het gebeurde.','In de tijd zelf':'Deze bron is later gemaakt, door iemand die er niet bij was.','Dat kun je nooit weten':'Dat kun je wel weten: kijk wanneer de bron gemaakt is. Toen het gebeurde, of pas later?'},uitleg:p?'Deze bron is gemaakt in de tijd zelf.':'Deze bron is later gemaakt, over het verleden.'}
        : {vraag:`<b>${b}</b>. Wat voor bron is dit?`,goed:p?'Een primaire bron':'Een secundaire bron',fout:p?['Een secundaire bron','Geen bron']:['Een primaire bron','Geen bron'],fbs:{'Een secundaire bron':'Deze bron komt uit de tijd zelf. Dan is het een primaire bron.','Een primaire bron':'Deze bron is later gemaakt, over het verleden. Dan is het een secundaire bron.','Geen bron':'Alles wat iets vertelt over het verleden is een bron. Denk aan voorwerpen, teksten en beelden, maar ook boeken en films van nu.'},uitleg:p?'Gemaakt in de tijd zelf: een primaire bron.':'Later gemaakt over het verleden: een secundaire bron.'} },
    tikMaak:r=>tikKies(Object.assign(tikVier(r,bsN,'p'),{vraag:'',een:n<=4?'Tik de bron aan die gemaakt is <b>in de tijd zelf</b>. Er is er één.':'Tik de <b>primaire</b> bron aan. Er is er één.',meer:n<=4?'Tik alle bronnen aan die gemaakt zijn <b>in de tijd zelf</b>.':'Tik alle <b>primaire</b> bronnen aan.',zinnen:true,
      uitleg:'Primair (uit de tijd zelf): voorwerpen, brieven, foto\'s en kranten van toen. Secundair: alles wat later over het verleden is gemaakt. Denk aan boeken, films en websites van nu.'})) });
  if(n>=2) MC({id:`R${n}.maker`,niv:n,dom:'R',sub:'maker',naam:'Wie maakte de bron, en waarom?',waarom:'Dat past niet bij deze maker. Vraag je af: wie maakte dit, wanneer, en wat wilde hij of zij bereiken?',
    uitleg:'Elke bron is door iemand gemaakt, met een bedoeling. Vraag je af: wie maakte dit en wanneer? En wat wilde de maker bereiken?',
    maak:r=>{ const q=r.pick(binnenBand(PM,n)); return {vraag:`${BRON(q.bron)}${q.vraag}`,goed:q.goed,fout:q.fout,fbs:q.fbs,uitleg:q.uitleg,_q:q} },
    tweeMaak:(r,v)=>bronTwee(v,n) });
  MC({id:`R${n}.feit`,niv:n,dom:'R',sub:'betrouwbaar',naam:'Feit of mening?',flits:true,
    uitleg:'Een feit kun je controleren: het is waar of niet waar. Een mening is wat iemand ervan vindt. Daar kun je het mee oneens zijn. Woorden als mooiste, beste en saai wijzen vaak op een mening.',
    maak:r=>{ const [z,s]=r.pick(fmN).split('|'); const f=s==='f'; return {vraag:`<i>${z}</i><br>Is dit een feit of een mening?`,goed:f?'Een feit':'Een mening',fout:f?['Een mening','Allebei niet']:['Een feit','Allebei niet'],fbs:{'Een mening':'Dit kun je controleren in bronnen. Dan is het een feit, geen mening.','Een feit':'Dit kun je niet controleren: het is wat iemand ervan vindt. Woorden als mooiste, beste of saai wijzen op een mening.','Allebei niet':'Elke zin is een feit of een mening. Een feit kun je controleren. Een mening is wat iemand ervan vindt.'},uitleg:f?'Dit kun je controleren in bronnen: een feit.':'Dit is wat iemand ervan vindt: een mening.'} },
    tikMaak:r=>tikKies(Object.assign(tikVier(r,fmN,'m'),{vraag:'',een:'Tik de <b>mening</b> aan. Er is er één.',meer:'Tik alle <b>meningen</b> aan.',zinnen:true,
      uitleg:'Een mening herken je aan woorden als mooiste, beste, saai of gezellig. Daar kun je het mee oneens zijn. Een feit kun je controleren.'})) });
  if(n>=5) MC({id:`R${n}.betrouwbaar`,niv:n,dom:'R',sub:'betrouwbaar',naam:'Betrouwbaar en bruikbaar',waarom:'Kijk naar de maker: was die erbij, had die er verstand van, en had die een reden om te overdrijven? En helpt de bron echt bij deze vraag?',
    uitleg:'Betrouwbaar: kun je erop aan dat het klopt? Kijk naar de maker. Was die erbij? Had die een reden om te overdrijven? Bruikbaar: helpt de bron jou bij je vraag?',
    maak:r=>{ const q=r.pick(binnenBand(PB,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,fbs:q.fbs,uitleg:q.uitleg} },
    tikMaak:r=>tikKies(Object.assign(tikVier(r,BETROUW_TIK,'j'),{vraag:'',een:'Tik aan wat een bron <b>betrouwbaarder</b> maakt. Er is er één.',meer:'Tik alles aan wat een bron <b>betrouwbaarder</b> maakt.',zinnen:true,
      uitleg:'Een bron is betrouwbaarder als de maker erbij was of er verstand van had. Het helpt ook als hij geen reden had om te overdrijven. En kijk of andere bronnen hetzelfde zeggen.'})) });
}

// ---------- Verbanden ----------
// oorzaak en gevolg: 'b|oorzaak|gevolg'
// inhoudswoorden van een zin (voor de woord-cue bij oorzaak en gevolg)
const OORZAAK_STOP = ['mensen','werden','kwamen','gingen','wilden','konden','hadden','waren','steeds','meer','minder','daardoor','omdat','tegen','zonder','andere','eigen','nieuwe','grote'];
const oorzaakWoorden = t => String(t).toLowerCase().replace(/<[^>]+>/g,' ').split(/[^a-zà-ÿ]+/).filter(w=>w.length>=5&&!OORZAAK_STOP.includes(w));
const OORZAAK = [ // 'band|tijdvak|oorzaak|gevolg'
 '1|1|Mensen gingen landbouw bedrijven|mensen gingen op één vaste plek wonen',
 '1|1|Jagers trokken achter de kuddes dieren aan|jagers hadden geen vaste woonplaats',
 '1|1|Mensen wilden hun doden eren|mensen bouwden hunebedden als graven',
 '1|1|Mensen leerden vuursteen te bewerken|mensen maakten scherpe bijlen, messen en pijlpunten',
 '1|1|Het werd na de laatste ijstijd warmer|er groeiden meer bossen en er kwamen andere dieren',
 '1|2|De Romeinen wilden hun rijk beschermen|de Romeinen bouwden forten langs de Rijn',
 '1|2|De Romeinen veroverden het zuiden van Nederland|er kwamen wegen, steden en badhuizen',
 '1|2|Romeinse soldaten hadden veel eten nodig|boeren verkochten graan en vee aan het leger',
 '1|3|Monniken schreven boeken met de hand over|boeken waren zeldzaam en duur',
 '1|3|Karel de Grote wilde dat iedereen christen werd|er werden overal kerken en kloosters gebouwd',
 '1|3|Vikingen vielen plaatsen aan de kust en langs rivieren aan|mensen bouwden burgen met wallen om zich te beschermen',
 '1|4|Er kwam meer handel|steden groeiden',
 '1|4|De boekdrukkunst werd uitgevonden|boeken werden goedkoper en meer mensen konden lezen',
 '1|4|Steden kregen stadsrechten|de stad kreeg een eigen rechtbank en een markt',
 '1|4|In de steden woonden mensen dicht op elkaar, zonder riool|de pest kon zich snel verspreiden',
 '2|4|Ambachtslieden wilden hun vak en hun prijzen beschermen|er kwamen gilden: clubs van mensen met hetzelfde vak',
 '1|5|De Spaanse koning vervolgde protestanten en hief hoge belastingen|de Nederlanden kwamen in opstand',
 '1|5|Willem van Oranje leidde de Opstand tegen Spanje|Filips II wilde Willem van Oranje laten doden',
 '1|5|Veel mensen waren boos op de rijke katholieke kerk|in 1566 werden in de Beeldenstorm beelden in kerken vernield',
 '2|5|De watergeuzen veroverden in 1572 Den Briel|veel steden in Holland kozen de kant van de Opstand',
 '2|5|Antwerpen viel in 1585 in Spaanse handen|veel kooplieden vluchtten naar Amsterdam',
 '2|6|De VOC handelde in specerijen uit Azië|de Republiek werd rijk',
 '1|6|Kooplieden wilden geld verdienen met nieuw land|de Beemster werd drooggemalen',
 '1|6|Rijke burgers wilden laten zien hoe rijk ze waren|rijke burgers lieten portretten van zichzelf schilderen',
 '2|6|Engeland wilde de zeehandel niet aan de Republiek laten|er kwamen oorlogen op zee, de Engelse Oorlogen',
 '2|6|Frankrijk, Engeland, Munster en Keulen vielen tegelijk de Republiek aan|het jaar 1672 heet het Rampjaar',
 '2|7|De patriotten wilden meer inspraak voor burgers|de patriotten kregen ruzie met stadhouder Willem V',
 '2|7|Geleerden vertrouwden op hun verstand en deden proeven|er kwamen veel nieuwe ontdekkingen',
 '2|7|Handelaren wilden veel suiker en koffie verkopen|tot slaaf gemaakte Afrikanen moesten op plantages in Suriname werken',
 '2|8|Er werden fabrieken met stoommachines gebouwd|veel mensen trokken van het platteland naar de stad',
 '2|8|Kinderen werkten lange dagen in fabrieken|Van Houten maakte een wet tegen kinderarbeid',
 '2|8|Napoleon lijfde Nederland in bij Frankrijk|iedereen moest een vaste achternaam hebben',
 '2|8|Thorbecke schreef de grondwet van 1848|de koning kreeg minder macht',
 '2|9|Het Duitse leger bombardeerde Rotterdam in mei 1940|Nederland gaf zich over',
 '1|9|Het verzet wilde de bezetter tegenwerken|verzetsmensen maakten verboden kranten',
 '1|9|De bezetter vervolgde Joodse mensen|Anne Frank en haar familie moesten onderduiken',
 '1|9|De Duitsers stopten het vervoer van voedsel naar het westen|in de winter van 1944-1945 was er honger: de Hongerwinter',
 '2|9|Vrouwen streden lang voor kiesrecht|vanaf 1919 mocht iedereen van 25 jaar en ouder stemmen',
 '2|10|De dijken waren te zwak voor de storm van 1953|de Deltawerken werden gebouwd',
 '2|10|Fabrieken hadden in de jaren zestig te weinig arbeiders|er kwamen gastarbeiders naar Nederland',
 '2|10|In 1959 werd bij Slochteren een enorme gasbel gevonden|bijna alle huizen gingen koken en stoken op aardgas',
 '1|10|Na de oorlog was er een groot tekort aan huizen|er werden snel nieuwe wijken met flats gebouwd',
 '1|10|Steeds meer mensen kregen een auto|er werden veel snelwegen aangelegd',
 '3|1|Boeren maakten meer voedsel dan ze zelf nodig hadden|er ontstond ruilhandel en mensen kregen een ambacht',
 '3|2|Rome bouwde in veroverde gebieden wegen, steden en tempels|de Romeinse cultuur verspreidde zich over het rijk (romanisering)',
 '3|3|Het West-Romeinse Rijk viel uiteen|handel en steden namen af; bijna iedereen leefde van landbouw',
 '3|3|Koningen konden hun grote rijk niet alleen besturen|edelen kregen land in leen, voor trouw (leenstelsel)',
 '3|4|Steden werden rijk door handel en ambacht|vorsten zochten steun en belastinggeld bij de steden',
 '3|4|De kruistochten brachten Europeanen in contact met het Midden-Oosten|de handel tussen Europa en Azië groeide',
 '3|5|Luther verspreidde zijn kritiek op de kerk met gedrukte pamfletten|de nieuwe ideeën over het geloof verspreidden zich snel door Europa',
 '3|5|Europeanen zochten een zeeroute naar de specerijen in Azië|de Europese overzeese expansie begon',
 '3|6|De Republiek gaf meer vrijheid van geloof dan andere landen|protestanten uit Antwerpen en Joden uit Portugal vluchtten naar Amsterdam',
 '3|7|Vorsten wilden alle macht hebben|vorsten bouwden een eigen leger en bestuur op met ambtenaren',
 '3|7|Verlichtingsdenkers vonden dat de macht bij het volk hoort|er kwamen revoluties in Amerika en Frankrijk',
 '3|8|De industrialisatie zorgde voor slechte omstandigheden voor arbeiders|er ontstonden vakbonden en socialistische partijen',
 '3|9|De beurskrach van 1929|miljoenen mensen werden werkloos in de economische wereldcrisis',
 '3|9|Japan bezette Nederlands-Indië in de Tweede Wereldoorlog|de onafhankelijkheidsbeweging werd sterker',
 '3|10|Na de Tweede Wereldoorlog wilden Europese landen nooit meer oorlog|Europese landen gingen economisch samenwerken'
];
const VERANDER = [
 '1|Wat veranderde er toen jagers boeren werden?|Ze gingen op één plek wonen|Ze gingen in grote steden wonen§Grote steden kwamen pas duizenden jaren later.|Ze trokken vaker rond§Boeren trokken juist minder rond: ze bleven bij hun akkers.|Er veranderde eigenlijk niets§Er veranderde veel: mensen gingen op één plek wonen.|Boeren moesten bij hun akkers en dieren blijven.',
 '1|Wat bleef hetzelfde? Vergelijk tijdvak 3 (monniken en ridders) met tijdvak 4 (steden en staten).|De meeste mensen bleven boer|Iedereen ging in de stad wonen§Ook in tijdvak 4 woonden de meeste mensen op het platteland.|Er kwamen overal fabrieken§Fabrieken kwamen pas na 1800.|Iedereen leerde lezen en schrijven§De meeste mensen konden toen nog niet lezen en schrijven.|Ook toen steden groeiden, woonden de meeste mensen nog op het platteland.',
 '1|Hoe veranderde het reizen door de eerste trein in 1839?|Reizen ging veel sneller|Reizen werd langzamer§De trein was juist veel sneller dan lopen of de koets.|Mensen gingen niet meer reizen§Mensen gingen juist meer reizen.|Er kwamen meer paarden§Paarden waren juist minder nodig voor het reizen.|De trein was veel sneller dan de trekschuit of de koets.',
 '1|Wat veranderde er toen de Romeinen in Nederland kwamen?|Er kwamen stenen gebouwen, wegen en forten|Er kwamen fabrieken met stoommachines§Stoommachines en fabrieken kwamen pas na 1800.|Iedereen werd meteen christen§Het christendom kwam pas later, en niet meteen voor iedereen.|Er kwamen kastelen met ridders§Kastelen en ridders horen bij de middeleeuwen, na de Romeinen.|De Romeinen bouwden in steen; daarvoor woonden mensen in houten boerderijen.',
 '1|Wat veranderde er door de boekdrukkunst?|Boeken werden goedkoper en sneller gemaakt|Monniken gingen meer boeken overschrijven§Monniken hoefden juist minder over te schrijven.|Mensen lazen veel minder boeken dan eerst§Mensen gingen juist meer lezen, omdat boeken goedkoper werden.|Boeken werden alleen nog van perkament§Gedrukte boeken werden vooral van papier gemaakt.|Met losse letters kon je in korte tijd veel boeken drukken.',
 '1|Wat bleef in Nederland al eeuwenlang hetzelfde?|Mensen moesten zich beschermen tegen het water|Er was altijd een keizer die de baas was§Nederland heeft niet altijd een keizer gehad.|Iedereen werkte als ridder voor een heer§Ridders zijn er al lang niet meer.|Mensen woonden vooral in grote kastelen§De meeste mensen woonden in dorpen en steden, niet in kastelen.|De strijd tegen het water gaat altijd door: van terpen tot Deltawerken.',
 '2|Wat veranderde er door de grondwet van 1848?|De koning kreeg minder macht, het parlement meer|De koning kreeg juist alle macht in handen§Het was juist andersom: de koning kreeg minder macht.|Alle mannen en vrouwen mochten gaan stemmen§Vrouwen mochten pas in 1919 stemmen, en alle mannen vanaf 1917.|Nederland werd een republiek zonder koning§Nederland bleef een koninkrijk.|De ministers werden verantwoordelijk, niet meer de koning.',
 '2|Wat veranderde er in de jaren zestig in de huiskamer?|Bijna iedereen kreeg een televisie|Iedereen kreeg een eigen computer§Een eigen computer kwam pas veel later, rond 1990.|Er kwamen open haarden in huis§Open haarden waren er al veel langer.|Iedereen kreeg een mobiele telefoon§Mobiele telefoons kwamen pas rond het jaar 2000.|In de jaren zestig stond in bijna elke huiskamer een tv.',
 '2|Wat veranderde er voor vrouwen in 1919?|Ze mochten stemmen|Ze mochten voor het eerst werken§Veel vrouwen werkten al lang, bijvoorbeeld op het land of in fabrieken.|Ze mochten voor het eerst trouwen§Trouwen mochten vrouwen al eeuwenlang.|Er veranderde niets§Er veranderde wel iets: vanaf 1919 mochten vrouwen stemmen.|In 1919 kregen vrouwen kiesrecht.',
 '2|Na 1863 was de slavernij in Suriname afgeschaft. Wat bleef nog tien jaar hetzelfde?|Ze moesten nog tien jaar op de plantages werken|Ze mochten meteen gaan en staan waar ze wilden§Ze moesten nog tien jaar op de plantages blijven werken.|Ze kregen allemaal land van de regering§Ze kregen geen land van de regering.|Ze verhuisden allemaal naar Nederland§De meeste mensen bleven in Suriname wonen.|Tot 1873 moesten zij onder Staatstoezicht verplicht doorwerken.',
 '3|Welke verandering hoort bij de industriële revolutie?|Van handwerk thuis naar machines in fabrieken|Van fabrieken terug naar handwerk thuis§Het ging juist van handwerk naar machines.|Van steden terug naar jagen en verzamelen§Steden groeiden juist door de fabrieken.|Van democratie naar een absolute koning§Een absolute koning heeft niets met fabrieken te maken.|Machines namen het werk over en de productie verhuisde naar fabrieken.',
 '3|Wat is een voorbeeld van continuïteit (iets wat bleef) in de Republiek na de Opstand?|De gewesten en steden hielden hun eigen rechten|Er kwam een absolute koning aan de macht§De Republiek had juist geen koning.|Iedereen moest weer katholiek worden§In de Republiek mochten mensen thuis hun eigen geloof hebben.|De handel met andere landen stopte§De handel groeide juist sterk in de Gouden Eeuw.|De steden en gewesten behielden hun oude rechten, ook zonder koning.',
 '3|Hoe veranderde de positie van Nederland in de wereld na de dekolonisatie?|Nederland verloor zijn koloniën en richtte zich op Europa|Nederland kreeg er juist nieuwe koloniën in Azië bij§Nederland verloor juist koloniën, zoals Indonesië.|Nederland werd een wereldmacht met een grote vloot§Na de dekolonisatie werd Nederland juist kleiner in de wereld.|Er veranderde niets aan de plaats van Nederland§Er veranderde veel: Nederland ging meer samenwerken in Europa.|Na Indonesië (1949) en Suriname (1975) richtte Nederland zich meer op Europa.'
];
const HEDEN = [
 '1|In veel steden staat nog een stadsmuur of een stadspoort. Uit welke tijd komen die meestal?|De tijd van steden en staten|De tijd van jagers en boeren§Jagers en boeren bouwden nog geen steden met muren.|De tijd van televisie en computer§In de tijd van televisie en computer bouwde men geen stadsmuren meer.|De tijd van de wereldoorlogen§Stadsmuren zijn veel ouder dan de wereldoorlogen.|Steden bouwden muren in de middeleeuwen, vooral in tijdvak 4.',
 '1|Waarom heten veel plaatsen in Nederland bijvoorbeeld "Utrecht" of "Nijmegen"?|Ze komen van Romeinse forten en nederzettingen|Die namen zijn rond het jaar 2000 bedacht§Die namen zijn al bijna 2000 jaar oud.|Ze zijn genoemd naar ridders uit de middeleeuwen§De namen komen al van de Romeinen, nog voor de ridders.|Ze komen van handelsposten van de VOC§De VOC handelde in Azië, niet in Utrecht of Nijmegen.|Utrecht (Traiectum) en Nijmegen (Noviomagus) waren Romeinse plaatsen.',
 '1|Welk lied herinnert nog steeds aan Willem van Oranje?|Het Wilhelmus|Hebban olla vogala§Hebban olla vogala is een oude zin, geen lied over Willem.|Lang zal ze leven§Lang zal ze leven zing je op een verjaardag.|Sinterklaasliedjes§Sinterklaasliedjes gaan over Sinterklaas.|Het Wilhelmus is ons volkslied en gaat over Willem van Oranje.',
 '1|Waarom zijn de Deltawerken nu nog belangrijk?|Ze beschermen Zeeland en Zuid-Holland tegen de zee|Ze maken met water stroom voor heel Nederland§De Deltawerken houden het water tegen. Ze maken geen stroom.|Ze zijn lang geleden gebouwd door de Romeinen§De Deltawerken zijn gebouwd na de watersnood van 1953.|Ze zijn vooral bedoeld als brug voor treinen§De Deltawerken zijn dammen en keringen tegen de zee.|Sinds de watersnood van 1953 beschermen ze het land tegen overstromingen.',
 '2|Wat herdenken we op 4 mei?|De mensen die omkwamen in oorlogen sinds 1940|Het einde van de slavernij in 1863§Het einde van de slavernij herdenken we op 1 juli met Keti Koti.|De verjaardag van de koning of koningin§De verjaardag van de koning vieren we op Koningsdag, 27 april.|De slachtoffers van de watersnood van 1953§De watersnood herdenken we op 1 februari.|Op 4 mei is de Nationale Dodenherdenking.',
 '2|Waarom wordt Keti Koti op 1 juli gevierd?|Het viert het einde van de slavernij in 1863|Het is de dag van de bevrijding in 1945§De bevrijding vieren we op 5 mei.|Het viert dat Suriname onafhankelijk werd§Suriname werd onafhankelijk op 25 november 1975.|Het herdenkt de watersnood van 1953§De watersnood was op 1 februari 1953.|Op 1 juli 1863 werd de slavernij in Suriname en op de Antillen afgeschaft.',
 '2|Waarom ligt vliegveld Schiphol onder zeeniveau?|Het ligt in de drooggemalen Haarlemmermeer|Het is gebouwd op een oud Romeins fort§Schiphol ligt in de Haarlemmermeer, niet op een Romeins fort.|Er stond vroeger een groot kasteel van een graaf§Er stond geen kasteel: het was een meer dat is drooggemalen.|Het ligt op een oude zandbank in de zee§Het was geen zandbank, maar een meer dat is drooggemalen.|Net als de Beemster werd de Haarlemmermeer drooggemalen; daar ligt nu Schiphol.',
 '2|Waarom spreken veel mensen in Suriname Nederlands?|Suriname was lang een Nederlandse kolonie|Suriname ligt vlak naast Nederland§Suriname ligt in Zuid-Amerika, ver weg van Nederland.|Ze leerden het via de televisie§Ze spreken Nederlands door de tijd dat Suriname een kolonie was.|Nederlands is de taal van heel Zuid-Amerika§In de meeste landen van Zuid-Amerika spreken ze Spaans of Portugees.|Door de koloniale geschiedenis is Nederlands de officiële taal van Suriname.',
 '3|Waarom wordt er nu gediscussieerd over standbeelden van bijvoorbeeld J.P. Coen?|Hij wordt geëerd, maar deed veel geweld in Azië|Hij was de eerste koning van Nederland§Coen was geen koning: hij leidde de VOC in Azië.|Het standbeeld is te klein en te oud§Het gaat niet om het beeld zelf, maar om wat Coen deed.|Hij heeft in werkelijkheid nooit bestaan§Coen heeft echt bestaan: hij leidde de VOC in Azië.|Mensen geven verschillende betekenissen aan het verleden; daarover gaat de discussie.',
 '3|Waarom heeft Nederland nu nog een koning, maar beslist het parlement?|Dat staat sinds 1848 in de grondwet|De koning heeft nog steeds alle macht§Sinds 1848 beslist het parlement, niet de koning.|Het parlement is pas in het jaar 2000 bedacht§Het parlement, de Staten-Generaal, bestaat al eeuwen.|Dat besliste de koning zelf in 1990§Dat staat sinds 1848 in de grondwet.|De grondwet van 1848 legde de basis: de koning is onschendbaar, de ministers zijn verantwoordelijk.',
 '3|Welke ontwikkeling uit het verleden verklaart dat Nederland nu een veelkleurige samenleving is?|Migratie uit de koloniën en van gastarbeiders|De komst van de Romeinen naar Nederland§De Romeinen woonden hier bijna 2000 jaar geleden. Dat verklaart de samenleving van nu niet.|Het hofstelsel in de middeleeuwen§Het hofstelsel gaat over boeren en heren, niet over migratie.|De uitvinding van de boekdrukkunst§De boekdrukkunst gaat over boeken, niet over migratie.|Mensen uit Indonesië, Suriname, de Antillen en gastarbeiders en hun gezinnen vestigden zich in Nederland.',
 '1|Waarom staan er in Nederland nog zoveel oude windmolens?|Vroeger maalden ze graan of pompten ze water weg|De Romeinen bouwden ze om er graan in te bewaren§Windmolens kwamen pas in de middeleeuwen, lang na de Romeinen.|Ze maken stroom voor alle treinen§Oude windmolens maakten geen stroom. Ze maalden graan of pompten water weg.|Ze zijn pas na 2000 gebouwd§De meeste oude molens zijn honderden jaren oud.|Molens maalden graan tot meel. Andere molens pompten water uit de polders.',
 '1|Waarom ligt er om veel oude kastelen een gracht?|Om vijanden buiten te houden|Om er vis te kweken voor de markt§De gracht was er voor de verdediging, niet voor vis.|Om de tuin water te geven§De gracht moest vijanden tegenhouden.|Om er in de zomer in te zwemmen§Een gracht was er om het kasteel te beschermen.|Een gracht maakte het moeilijk om een kasteel aan te vallen.',
 '1|Waar komt de naam "woensdag" vandaan?|Van Wodan, een god van de Germanen|Van een Romeinse keizer§Woensdag komt van Wodan. Dat was een god van de Germanen.|Van Willem van Oranje§De naam is veel ouder dan Willem van Oranje.|Van de markt die vroeger op woensdag was§De naam komt van Wodan, een god van de Germanen.|De Germanen vereerden de god Wodan. Woensdag betekent: de dag van Wodan.',
 '1|Waarom heet ons land Nederland?|Het land ligt laag, vlak bij de zee|Het is genoemd naar een koning Neder§Er was geen koning Neder. "Neder" betekent laag.|Het ligt in het noorden van Europa§"Neder" betekent niet noord, maar laag.|De Romeinen gaven het land die naam§De Romeinen noemden het gebied niet Nederland.|"Neder" betekent laag. Een groot deel van ons land ligt laag.',
 '1|In veel plaatsen lopen kinderen op 11 november met een lampion. Waarom?|Het is het feest van Sint-Maarten, een heilige van lang geleden|Dan is de koning jarig§Koningsdag is op 27 april.|Dan vieren we het einde van de oorlog§Het einde van de oorlog vieren we op 5 mei.|Dan begint de winter§De winter begint later, rond 21 december.|Sint-Maarten was een heilige. Hij deelde zijn mantel met een arme man. Zijn feest is op 11 november.',
 '2|Waarom eten veel Nederlanders saté, nasi en loempia?|Door de koloniale tijd in Indonesië|Ze komen uit de Gouden Eeuw in Amsterdam§Deze gerechten komen uit Indonesië, niet uit Amsterdam.|Ze zijn rond 2000 in Nederland bedacht§Mensen uit Indonesië brachten ze mee, al veel eerder.|Ze komen van de Romeinen§De Romeinen kenden deze gerechten niet.|Indonesië was lang een Nederlandse kolonie. Na 1945 kwamen veel mensen uit Indonesië hierheen. Zij brachten hun eten mee.',
 '2|Waarom krijgen ouderen in Nederland elke maand geld van de staat?|Sinds 1957 krijgen ze AOW|Dat besloot Willem van Oranje§De AOW is van 1957, eeuwen na Willem van Oranje.|Dat geld komt nog van de handel van de VOC§De VOC bestaat al lang niet meer.|Dat is altijd al zo geweest§Vroeger moesten ouderen werken of hulp vragen aan familie of de kerk.|In 1957 kwam de AOW. Sindsdien krijgen ouderen elke maand geld van de staat.',
 '2|Waarom staan er in de duinen aan de kust veel betonnen bunkers?|De Duitsers bouwden ze in de Tweede Wereldoorlog|De Romeinen bouwden ze tegen de Friezen§De Romeinen bouwden geen betonnen bunkers.|Ze zijn gebouwd tegen de watersnood van 1953§Tegen het water bouwde men dijken, geen bunkers.|Het zijn oude huizen van vissers uit de Gouden Eeuw§Vissers woonden in huizen, niet in bunkers.|In de oorlog bouwden de Duitsers een lange verdedigingslinie langs de kust. Die heet de Atlantikwall.',
 '2|Waarom horen Bonaire, Sint-Eustatius en Saba nog bij Nederland?|Ze waren koloniën en bleven bij het koninkrijk|Nederland kocht ze rond het jaar 2000 voor veel geld§Nederland kocht ze niet. Het waren al eeuwen Nederlandse koloniën.|Ze liggen in de Noordzee, vlak voor de kust van Zeeland§Ze liggen ver weg, in de Caribische Zee.|De Romeinen gaven ze aan Nederland§De Romeinen kwamen nooit in Amerika.|De drie eilanden zijn al sinds ongeveer 1640 Nederlands. Sinds 2010 zijn ze bijzondere gemeenten van Nederland.',
 '3|Waarom krijgen openbare én christelijke scholen in Nederland evenveel geld van de staat?|Door de Pacificatie van 1917, na de schoolstrijd|Dat besloot Napoleon in de Franse tijd§Napoleon regelde veel, maar dit kwam pas in 1917.|Dat werd geregeld in de grondwet van 1848, door Thorbecke§In 1848 kreeg het parlement meer macht. Het geld voor bijzondere scholen kwam pas in 1917.|Dat besloot de Europese Unie in 1992§Dit werd al in 1917 geregeld, lang voor de Europese Unie.|Na een lange schoolstrijd besloot de politiek in 1917: bijzondere scholen krijgen evenveel geld als openbare scholen. Tegelijk kwam er algemeen kiesrecht voor mannen.',
 '3|Waarom lijkt het Nederlandse burgerlijk recht, zoals regels over trouwen en erven, op het Franse?|In de Franse tijd kreeg Nederland het wetboek van Napoleon|In de Gouden Eeuw namen kooplieden Franse regels mee naar huis§De Franse regels kwamen later, in de Franse tijd rond 1810.|De Bourgondische hertogen voerden die regels in de middeleeuwen in§De Bourgondiërs maakten geen modern wetboek. Dat deed Napoleon.|Na 1945 namen we de Franse wetten over§De Franse wetten kwamen al rond 1810, onder Napoleon.|Rond 1810 hoorde Nederland bij het Franse keizerrijk. Napoleon voerde zijn wetboek in. Het Nederlandse Burgerlijk Wetboek van 1838 bouwde daarop verder.',
 '3|Waarom kun je meestal zonder paspoortcontrole naar België of Duitsland rijden?|Door Europese afspraken over open grenzen: het Schengenverdrag|Dat is zo sinds de Romeinse limes§De limes was een grens met wachtposten. Open grenzen kwamen pas na 1985.|Dat werd geregeld in de Vrede van Münster in 1648§In 1648 werd de Republiek erkend. Open grenzen kwamen pas na 1985.|Omdat België en Duitsland bij het Koninkrijk der Nederlanden horen§België en Duitsland zijn eigen landen.|In 1985 sloten enkele Europese landen het Schengenverdrag. Sinds 1995 zijn er tussen veel Europese landen geen vaste grenscontroles meer.',
 '3|Waarom heten wijken in New York Harlem en Brooklyn?|Daar lag de kolonie Nieuw-Nederland|Engelse kolonisten noemden ze naar plaatsen in Engeland§Harlem en Brooklyn komen van Haarlem en Breukelen, in Nederland.|Nederlandse migranten bouwden ze na 1945§De namen zijn veel ouder: uit de 17e eeuw.|Het zijn woorden uit de taal van de inheemse bewoners§De namen komen van Haarlem en Breukelen.|In de 17e eeuw was daar de Nederlandse kolonie Nieuw-Nederland, met de stad Nieuw-Amsterdam. Harlem komt van Haarlem, Brooklyn van Breukelen.',
 '3|Waarom heeft de vesting Naarden de vorm van een ster?|Zo kon je elke kant van de muur beschermen|De Romeinen bouwden al hun forten in die vorm§Romeinse forten waren meestal rechthoekig.|In de middeleeuwen hoorde een ster bij een rijke stad§De stervorm had met verdediging te maken, niet met rijkdom.|De stad is na 1945 zo opnieuw gebouwd§De vestingwerken van Naarden zijn uit de 17e eeuw.|De punten van de ster heten bastions. Vanaf daar konden soldaten langs de muren schieten. Zo was er geen plek waar een vijand onzichtbaar bleef.'
];
// verandering (v) of continuïteit (c)
// 'zin|v of c|band': band 1 = groep 5-6, band 2 = groep 7-8, band 3 = klas 1-3 (kwaliteitscontrole 1-1: zinnen passend bij het niveau)
const VERANDER_TIK = ['Na 1848 kreeg het parlement meer macht en de koning minder|v|2','Door de trein ging reizen veel sneller|v|1','Vanaf 1919 mochten vrouwen stemmen|v|1','Door de boekdrukkunst werden boeken goedkoper|v|1',
 'In de jaren zestig kreeg bijna iedereen een televisie|v|1','De eerste boeren gingen op één vaste plek wonen|v|1','Op 1 juli 1863 werd de slavernij in Suriname afgeschaft|v|1',
 'Ook toen steden groeiden, woonden de meeste mensen op het platteland|c|2','Eeuwenlang moesten Nederlanders zich beschermen tegen het water|c|1','Het Wilhelmus wordt al eeuwenlang gezongen|c|1',
 'Amsterdam is al eeuwenlang een belangrijke handelsstad|c|1','Na de Opstand hielden de steden en gewesten hun eigen rechten|c|3','Al sinds 1815 is Nederland een koninkrijk|c|2',
 'Door de industriële revolutie gingen veel mensen in fabrieken werken|v|3','Na 1945 bouwde de overheid een verzorgingsstaat op|v|3','Door de Verlichting gingen mensen kritisch denken over de macht van vorsten|v|3',
 'Na de Vrede van Munster in 1648 was de Republiek een erkend, onafhankelijk land|v|3','De Republiek bleef ruim twee eeuwen een land zonder koning|c|3','Ook na de Franse tijd bleef Nederland één staat met één regering|c|3',
 'In de middeleeuwen bleef de katholieke kerk de machtigste kerk van West-Europa|c|3'];
// het verleden in het heden: wat je nu ziet ↔ waar het vandaan komt [nu, vroeger, band]
const HEDEN_KOPPEL = [['Het Wilhelmus','Willem van Oranje',1],['Keti Koti op 1 juli','het einde van de slavernij in 1863',1],['Dodenherdenking op 4 mei','de Tweede Wereldoorlog',1],['De Deltawerken','de watersnood van 1953',1],
 ['De naam Utrecht','een Romeins fort',2],['Stadsmuren en stadspoorten','de middeleeuwen',1],['Schiphol onder zeeniveau','de drooggemalen Haarlemmermeer',2],['Nederlands in Suriname','de koloniale tijd',2],
 ['Een parlement dat beslist, niet de koning','de grondwet van 1848',3],['Hunebedden in Drenthe','de eerste boeren',1],['De grachten van Amsterdam','de Gouden Eeuw',1],['Betalen met de euro','de Europese samenwerking',2],
 ['Openbare en bijzondere scholen, allebei betaald door de staat','de Pacificatie van 1917',3],['De AOW voor ouderen','de verzorgingsstaat na 1945',3],['Nederland als lid van de NAVO','de Koude Oorlog',3]];
// welke band past bij niveau n voor deze lijsten: groep 5-6 alleen band 1, groep 7-8 band 1-2, klas 1-2 band 2-3, klas 3 band 3
const vtBandOk = (b,n) => n<=4 ? b===1 : n<=8 ? b<=2 : n<=11 ? b>=2 : b===3;
const vtPool = (n,soorten) => { const l=VERANDER_TIK.filter(x=>vtBandOk(+x.split('|')[2],n)); return soorten.every(k=>l.filter(x=>x.split('|')[1]===k).length>=3)?l:VERANDER_TIK };
const hkPoolV = n => { const l=HEDEN_KOPPEL.filter(x=>vtBandOk(x[2],n)); return (l.length>=4?l:HEDEN_KOPPEL).map(x=>[x[0],x[1]]) };
const PO = OORZAAK.map(x=>{ const [b,tv,o,g]=x.split('|'); return {b:+b,tv:+tv,o,g} });
// Elk niveau oefent vooral met de tijdvakken die het nu leert (FOCUS), zodat niveaus niet dezelfde vragen krijgen.
// Groep 5-8 (niveau 1-8): band 1 en 2. Klas 1-2 (9-11): band 2 en 3. Klas 3 (12): band 3. Te weinig? Dan de oude bandkeuze.
const bandOk = (b,n) => n<=8 ? b<=2 : n<=11 ? b>=2 : b===3;
const nivPool = (lijst,n,min=5) => { const l=lijst.filter(x=>FOCUS[n].includes(x.tv)&&bandOk(x.b,n)); return l.length>=min?l:binnenBand(lijst,n) };
const PV = VERANDER.map(x=>{ const d=x.split('|'); return Object.assign({b:+d[0],vraag:d[1],goed:d[2],uitleg:d[6]},foutFb(d.slice(3,6))) });
const PH = HEDEN.map(x=>{ const d=x.split('|'); return Object.assign({b:+d[0],vraag:d[1],goed:d[2],uitleg:d[6]},foutFb(d.slice(3,6))) });
for(let n=1;n<=12;n++){
  const po=nivPool(PO,n);
  MC({id:`V${n}.oorzaak`,niv:n,dom:'V',sub:'oorzaak',naam:'Oorzaak en gevolg',
    uitleg:'Een oorzaak is de reden waarom iets gebeurt. Een gevolg is wat er daardoor gebeurt. Test het met het woord "daardoor": oorzaak, daardoor gevolg.',
    maak:r=>{ const q=r.pick(po), ander=(l=>l.length>=3?l:PO.filter(x=>x.tv!==q.tv))(PO.filter(x=>x.tv!==q.tv&&bandOk(x.b,n)&&x.tv<=Math.max(tvTot(n),4)));   // foute keuzes uit tijdvakken die dit niveau kent (geen beurskrach in groep 5)
      const gev=r.ja(), stam=gev?q.o:q.g, goedT=gev?q.g:q.o, kant=x=>gev?x.g:x.o, ow=oorzaakWoorden(stam), deelt=t=>oorzaakWoorden(t).some(w=>ow.includes(w));
      // deelt het goede antwoord een woord met de vraag, dan ook foute keuzes die dat doen: anders zoek je alleen hetzelfde woord (kwaliteitscontrole 1-1)
      let keus=r.shuffle(ander.slice()); if(deelt(goedT)){ const ja=keus.filter(x=>deelt(kant(x))), nee=keus.filter(x=>!deelt(kant(x))); keus=ja.slice(0,2).concat(nee).concat(ja.slice(2)) } keus=keus.slice(0,3);
      return gev ? {vraag:`<i>${q.o}.</i><br>Wat was daarvan een <b>gevolg</b>?`,goed:Cap(q.g),...FB(keus,x=>Cap(x.g),x=>`Dat is een gevolg van iets anders. De oorzaak: ${x.o}.`),uitleg:`Oorzaak: ${q.o}. Gevolg: ${Cap(q.g)}.`}
      : {vraag:`<i>${Cap(q.g)}.</i><br>Wat was daarvan de <b>oorzaak</b>?`,goed:q.o,...FB(keus,x=>x.o,x=>`Dat is de oorzaak van iets anders. Het gevolg: ${Cap(x.g)}.`),uitleg:`Oorzaak: ${q.o}. Gevolg: ${Cap(q.g)}.`} },
    koppel:(v,r)=>{ const ks=r.shuffle(po).slice(0,4); return {vraag:'Koppel elke oorzaak aan het gevolg.',paren:ks.map(x=>[x.o,Cap(x.g)])} } });
  MC({id:`V${n}.verandering`,niv:n,dom:'V',sub:'verandering',naam:'Wat veranderde er en wat bleef hetzelfde?',waarom:'Vergelijk het voor en het na: wat was er daarna anders dan ervoor, en wat bleef hetzelfde?',
    uitleg:'Geschiedenis gaat over verandering: wat was anders dan ervoor? Maar ook over wat hetzelfde bleef. Dat heet continuïteit. Vergelijk steeds het "voor" en het "na".',
    maak:r=>{ const q=r.pick(binnenBand(PV,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,fbs:q.fbs,uitleg:q.uitleg} },
    tikMaak:r=>tikKies(Object.assign(tikVier(r,vtPool(n,['v','c']),'v'),{vraag:'',een:'Tik de zin aan die over een <b>verandering</b> gaat. De andere zinnen gaan over iets wat hetzelfde bleef.',meer:'Tik alle zinnen aan die over een <b>verandering</b> gaan. De andere zinnen gaan over iets wat hetzelfde bleef.',zinnen:true,
      uitleg:'Een verandering: na een bepaald moment was het anders dan ervoor. Continuïteit: iets bleef lange tijd hetzelfde.'})) });
  MC({id:`V${n}.heden`,niv:n,dom:'V',sub:'nu',naam:'Het verleden in het heden',waarom:'Dat komt niet uit deze geschiedenis. Zoek het spoor: uit welke tijd komt het, en wat herinnert eraan?',
    uitleg:'Het verleden zie je overal terug. Denk aan plaatsnamen, gebouwen, feestdagen, onze taal en wetten. En mensen kijken soms verschillend naar hetzelfde verleden.',
    maak:r=>{ const q=r.pick(binnenBand(PH,n)); return {vraag:q.vraag,goed:q.goed,fout:q.fout,fbs:q.fbs,uitleg:q.uitleg} },
    koppel:(v,r)=>({vraag:'Koppel wat je nu ziet aan waar het vandaan komt.',paren:r.shuffle(hkPoolV(n)).slice(0,4)}) });
}
