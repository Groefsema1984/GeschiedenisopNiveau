// ===== Regiocanon uitgewerkt: Onderwijscanon Velsen (canonvannederland.nl/nl/noord-holland/onderwijscanon-velsen) =====
// De zeven vensters van deze onderwijscanon gaan over hetzelfde als zeven vensters van de Canon van Velsen
// (g6-regio-velsen.js en g6b-regio-velsen-2.js; gecontroleerd 4-12-2026). We nemen die lessen over,
// met nummer, titel en adres van deze canon.
(function(){
const R = REGIO['noord-holland/onderwijscanon-velsen'];
const K = REGIO['noord-holland/velsen'];
const P = '/nl/noord-holland/onderwijscanon-velsen/';
R.vensters = [
 [1,'3000 v.Chr.','Velsen is eeuwenoud','velsen-in-de-prehistorie',2],[2,'5000 v.Chr.–2017','Geschiedenis van Velsen','inleiding',1],
 [3,'1400 v.Chr.','Gegraveerde bijl en gouden sieraden','gegraveerde-bijl-en-gouden-sieraden',3],[4,'0–70','Romeinen in Nederland','romeinen-in-velsen',4],
 [5,'1200–1679','Achttien Heeren van Brederode','18-heeren-van-brederode',8],[6,'1940–1945','Sloop voor het vrije schootsveld','ijmuiden-deels-gesloopt',22],
 [7,'1800','Noordzeekanaal met de hand gegraven','noordzeekanaal',12]
].map(([nr,periode,titel,u,van])=>({nr,periode,titel,url:P+u,van}));
R.kort = 'Velsen';
R.intro = 'Velsen ligt aan de monding van het Noordzeekanaal. Deze onderwijscanon vertelt in zeven vensters over de eerste boeren, goud uit een grafheuvel, Romeinse forten, kasteel Brederode, het graven van het kanaal en de oorlog. Alle zeven vensters zijn hier uitgewerkt.';
R.uitgewerkt = R.vensters.map(v=>Object.assign(JSON.parse(JSON.stringify(K.uitgewerkt.find(c=>c.nr===v.van))),{nr:v.nr,titel:v.titel,periode:v.periode}));
R.vensters.forEach(v=>delete v.van);
})();
