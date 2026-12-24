// Uitspraaktest (alle vakken gelijk): wat de voorleesstem hoort bij eenheden, CO₂, Romeinse cijfers en rekentekens.
// Bron: luistermoment Sander 22-12 (ronde 1 en 2). De zinnen die Sander GOED vond, moeten zo blijven; de zinnen die FOUT waren, moeten zo klinken.
// Draai: node tools/uitspraaktest.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'); const bron=fs.existsSync(path.join(root,'src/uitspraak.js'))?path.join(root,'src/uitspraak.js'):path.join(root,'begrijpend-lezen/uitspraak.js');
const {aoedeUitspraak:u}=require(bron);
// de stem moet de regels ook echt gebruiken
const aoede=['src/aoede.js','begrijpend-lezen/aoede.js','src/steun.js'].map(f=>path.join(root,f)).filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n');
if(!/aoedeUitspraak\(/.test(aoede)){ console.log('✗ de voorleesstem gebruikt aoedeUitspraak niet'); process.exit(1) }
const T=[
// fout bij Sander -> moet
['In 1795 vluchtte stadhouder Willem V.','In 1795 vluchtte stadhouder Willem de Vijfde.'],
['Fietsen stoot geen CO₂ uit.','Fietsen stoot geen CO2 uit.'],
['Hoe meer CO₂ er in de lucht zit, hoe meer warmte er wordt vastgehouden.','Hoe meer CO2 er in de lucht zit, hoe meer warmte er wordt vastgehouden.'],
['Met massa in gram en volume in cm³ krijg je g/cm³.','Met massa in gram en volume in kubieke centimeter krijg je gram per kubieke centimeter.'],
['Met kilowatt en uur krijg je kilowattuur (kWh).','Met kilowatt en uur krijg je kilowattuur.'],
['Van km/h naar m/s deel je door 3,6.','Van kilometer per uur naar meter per seconde deel je door 3 komma 6.'],
['90 : 1,5 = 60 km/h.','90 gedeeld door anderhalf is 60 kilometer per uur.'],
['Zwaartekracht is massa keer 10 N/kg.','Zwaartekracht is massa keer 10 newton per kilogram.'],
['Met newton en m² krijg je pascal (Pa); met N en cm² krijg je N/cm².','Met newton en vierkante meter krijg je pascal; met N en vierkante centimeter krijg je newton per vierkante centimeter.'],
['Is de dichtheid kleiner dan die van water (1,0 g/cm³), dan drijft de stof.','Is de dichtheid kleiner dan die van water, 1 gram per kubieke centimeter, dan drijft de stof.'],
['Water hoger na smelten (mm)','Water hoger na smelten, in millimeter'],
// goed bij Sander -> blijft goed
['Ga terug met Backspace en verbeter ze.','='],['Met Shift maak je hoofdletters en leestekens.','='],['Naar het overzicht (Enter)','='],['Caps Lock','='],
['Na de Franse tijd werd Willem I koning.','='],['Koning Willem II richtte de school op.','='],['Graaf Willem III','='],['Willem IV','='],
['Karel V liet protestanten vervolgen.','='],['Filips II','='],['Hendrik I','='],
['gas zoals CO2 dat warmte vasthoudt in de atmosfeer','='],['Echt of gemaakt met AI?','='],['Ik verwacht dat het met AI net zo gaat.','='],
['Om te bewijzen dat AI-kunst verboden is','='],['AI neemt ook werk van hoogopgeleiden over','='],
['Snijd drie reepjes aardappel van precies 50 mm lang.','Snijd drie reepjes aardappel van precies 50 millimeter lang.'],
['Ze hebben een pH hoger dan 7.','='],['Dichtheid is de massa per cm³','Dichtheid is de massa per kubieke centimeter'],
['2 kW × 3 h = 6 kWh.','2 kilowatt keer 3 uur is 6 kilowattuur.'],['Het DNA ligt in de celkern.','='],
// luisterronde 2 (Sander 22-12, 20 van 21 goed): zo goedgekeurd
['Stadhouder Willem III.','Stadhouder Willem de Derde.'],['In 1650 stierf Willem II.','In 1650 stierf Willem de Tweede.'],['Water heet ook H₂O.','Water heet ook H twee O.'],
['De auto rijdt 30 m/s.','De auto rijdt 30 meter per seconde.'],['Een liter is 1000 cm³.','Een liter is 1000 kubieke centimeter.'],['Het pak weegt 2,0 kg.','Het pak weegt 2 kilogram.'],
['De lamp gebruikt 60 W.','De lamp gebruikt 60 watt.'],['Het is buiten 20 °C.','Het is buiten 20 graden Celsius.'],['Snelheid meet je in kilometer per uur (km/h).','Snelheid meet je in kilometer per uur.'],
['12 : 4 = 3','12 gedeeld door 4 is 3'],['Nederland is ongeveer 41.500 km² groot.','Nederland is ongeveer 41.500 vierkante kilometer groot.'],
// geld blijft geld
['Het kost € 2,50.','='],['Een ijsje kost 1,50 euro.','='],['Je krijgt 2,5 kilo.','Je krijgt 2 komma 5 kilo.'],
// vergelijkbare gevallen
['Daarna kwam Willem III.','Daarna kwam Willem de Derde.'],['Water is H₂O.','Water is H twee O.'],['Een fiets rijdt 5 m/s.','Een fiets rijdt 5 meter per seconde.'],
['Nederland is 41.543 km² groot.','Nederland is 41.543 vierkante kilometer groot.'],['De zak weegt 2,0 kg.','De zak weegt 2 kilogram.'],['Meet de lengte (cm).','Meet de lengte, in centimeter.'],
['Het duurt 10 s.','Het duurt 10 seconden.'],['Na 1 min stop je.','Na 1 minuut stop je.'],['Het is 20 °C.','Het is 20 graden Celsius.'],
// mag niet veranderen
['Om 12:30 begint de les.','='],['De schaal is 1:100.','='],['Lauren zit in groep 8A.','='],['Pa en ma gaan op reis.','='],['tafel (v)','='],['boom (m)','='],
['Hij zei het 3 keer.','='],['Rond 3,0 af.','Rond 3 komma 0 af.'],['Reken uit: 12 : 3 = …','Reken uit: 12 gedeeld door 3 is …'],['3 x 4 = 12','3 keer 4 is 12'],['Mijn 2 minuten.','='],
['Hoe schrijf je de afkorting van "kilometer"? km. km Km','='],['Eenheden en symbolen nooit een punt: km, kg, cm.','='],['Oefentijd (min)','Oefentijd, in minuten'],['Reken uit: 10 min 7.','='],['Je hebt nog 30 min.','Je hebt nog 30 minuten.'],['In the 1960s, under-18s pay less.','='],['<path d="M8 11H6v9h12v-9h-2"/>','='],['Verbanden (V)','='],['Nieuws en media (N)','='],['Wat is 1,05 m?','Wat is 1 komma 0 5 meter?'],['Zie je de m van meter?','='],['Bij 100 Pa','Bij 100 pascal'],['In 1830 werd België een land.','='],
// keuring 16 (22-12): schaal en verhouding, anderhalf alleen bij tijd/maat of na "door"
['Schaal 1 : 100','Schaal 1 op 100'],['Een schaalmodel van 1 : 100.','Een schaalmodel van 1 op 100.'],['Bij schaal 1 : 25 000 is 1 cm op de kaart 250 m.','Bij schaal 1 op 25 000 is 1 centimeter op de kaart 250 meter.'],
['In de verhouding 2 : 3 : 5','In de verhouding 2 staat tot 3 staat tot 5'],['Is 1,5 groter dan 1,25?','Is 1 komma 5 groter dan 1 komma 25?'],['Lees het getal 1,5 hardop.','Lees het getal 1 komma 5 hardop.'],
['Rond 1,5 af op een heel getal.','Rond 1 komma 5 af op een heel getal.'],['Het duurt 1,5 uur.','Het duurt anderhalf uur.'],['Loop 1,5 km.','Loop anderhalve kilometer.'],['Het is 1,5 graad warmer.','Het is 1 komma 5 graad warmer.'],
['Niet keer 1,5','Niet keer 1 komma 5'],['1,5 + 1,5 = 3','1 komma 5 + 1 komma 5 is 3'],
];
let f=0; for(const [i,o] of T){ const w=o==='='?i:o, g=u(i); if(g!==w){ f++; console.log('✗ '+i+'\n   kreeg: '+g+'\n   moet:  '+w) } }
console.log(f?f+' fout(en)':'✓ uitspraak: alle '+T.length+' zinnen goed'); process.exit(f?1:0);
