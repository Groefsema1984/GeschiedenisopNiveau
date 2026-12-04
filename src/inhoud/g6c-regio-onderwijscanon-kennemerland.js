// ===== Regiocanon uitgewerkt: Onderwijscanon van Kennemerland (canonvannederland.nl/nl/noord-holland/onderwijscanon-kennemerland) =====
// De tien vensters van deze onderwijscanon gaan over hetzelfde als tien vensters van de Canon van Kennemerland
// (g6-regio-kennemerland.js en g6b-regio-kennemerland-2.js; gecontroleerd 4-12-2026). We nemen die lessen over,
// met nummer, titel en adres van deze canon.
(function(){
const R = REGIO['noord-holland/onderwijscanon-kennemerland'];
const K = REGIO['noord-holland/kennemerland'];
const P = '/nl/noord-holland/onderwijscanon-kennemerland/';
R.vensters = [
 [1,'0–400','Romeinen in Velsen','romeinen-in-velsen',2],[2,'700–800','Willibrord en Adalbert brengen het christendom','christendom',3],
 [3,'1200–1500','Ridderkastelen en dwangburchten','ridderkastelen',6],[4,'1500–1700','Kaas, bier en linnen','kaas-bier-en-linnen',8],
 [5,'1600–1800','Welvaart','welvaart',10],[6,'1799','De Engels-Russische invasie','de-engels-russische-invasie',13],
 [7,'1820–1900','Nieuwe wegen','nieuwe-wegen',14],[8,'1880–1930','Zee en kust','zee-en-kust',20],
 [9,'1880–1945','Verdediging van de kust','verdediging-van-de-kust',21],[10,'1920–1950','Industrialisatie in het IJmondgebied','industrialisatie-ijmondgebied',19]
].map(([nr,periode,titel,u,van])=>({nr,periode,titel,url:P+u,van}));
R.kort = 'Kennemerland';
R.intro = 'Kennemerland is de streek tussen Haarlem, Velsen en Castricum, tussen de duinen en het IJ. Deze onderwijscanon vertelt in tien vensters over Romeinse forten, ridderkastelen, bier en linnen, badgasten aan de kust en de fabrieken van IJmuiden. Alle tien vensters zijn hier uitgewerkt.';
R.uitgewerkt = R.vensters.map(v=>Object.assign(JSON.parse(JSON.stringify(K.uitgewerkt.find(c=>c.nr===v.van))),{nr:v.nr,titel:v.titel,periode:v.periode}));
R.vensters.forEach(v=>delete v.van);
})();
