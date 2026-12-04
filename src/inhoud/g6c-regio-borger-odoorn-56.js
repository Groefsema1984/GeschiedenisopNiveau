// ===== Canon van Borger-Odoorn, groep 5 en 6 (canonvannederland.nl/nl/drenthe/borger-odoorn-groep-5-6) =====
// Dezelfde negentien vensters als de canon voor groep 7 en 8, met eigen adressen. De uitwerking is daarom overgenomen uit g6-regio-borger-odoorn.js.
(function(){
const R = REGIO['drenthe/borger-odoorn-groep-5-6'];
const B = REGIO['drenthe/borger-odoorn-groep-7-8'];
const W = '/nl/page/';
const pad = {1:'326368/jagers-5-6',2:'326386/hunzedal-5-6',3:'326367/hunebedbouwers-5-6',4:'326375/het-veengebied-5-6',
 5:'326385/boeren-in-de-brons--en-ijzertijd-5-6',6:'326376/dorpen-op-het-zand-5-6',7:'326372/drentse-taol-5-6',8:'326364/valtherschans-5-6',
 9:'326371/titia-en-picardt-5-6',10:'326379/dorpen-in-het-veen-5-6',11:'326381/spoor-en-kanaal-5-6',12:'326373/harm-tiesing-5-6',
 13:'326378/keienhandel-5-6',14:'326380/het-armenwerkhuis-5-6',15:'326369/de-glasindustrie-5-6',16:'326384/poolshoogte-en-boomkroonpad-5-6',
 17:'326370/tweede-wereldoorlog-5-6',18:'326365/gemeente-borger-odoorn-5-6',19:'326377/innovatie-in-borger-odoorn-5-6'};
R.vensters = B.vensters.map(v=>({nr:v.nr, periode:v.periode, titel:v.titel, url:W+pad[v.nr]}));
R.kort = B.kort;
R.intro = B.intro;
R.uitgewerkt = B.uitgewerkt.map(c=>JSON.parse(JSON.stringify(c)));
})();
