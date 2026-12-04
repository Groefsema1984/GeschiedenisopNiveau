// ===== Onderwijscanon Zaanstreek: 10 vensters, uitgewerkt met de vensters uit de Canon van de Zaanstreek =====
// Elk venster linkt naar de eigen bron op canonvannederland.nl.
(function(){
const R = REGIO['noord-holland/onderwijscanon-zaanstreek'];
const K = REGIO['noord-holland/zaanstreek'];
const P = '/nl/noord-holland/onderwijscanon-zaanstreek/';
R.vensters = [
 [1,'tot 950','De Zaan, het moeras en de Friezen','de-zaan-het-moeras-en-de-friezen',1],
 [2,'1530–1600','Wederdopers, mennisten en doopsgezinden','wederdopers-mennisten-en-78658892',5],
 [3,'1568–1648','Frontlijn tijdens de Nederlandse Opstand','frontlijn-tijdens-de-ned-30340019',6],
 [4,'1600–1700','De Zaanse scheepsbouw','de-zaanse-scheepsbouw',8],
 [5,'1600–1800','Het eerste industrielandschap','het-eerste-industrielandschap',9],
 [6,'1600–1800','Walvisvaart','walvisvaart',10],
 [7,'1833–1940','Uit de wind in de rook','uit-de-wind-in-de-rook',17],
 [8,'1890–1980','De rode Zaan','-de-rode-zaan-',20],
 [9,'1940–1945','Bezetting en verzet','bezetting-en-verzet',23],
 [10,'1960–1980','Van heinde en ver','van-heinde-en-ver',24]
].map(([nr,periode,titel,u,van])=>({nr,periode,titel,url:P+u,van}));
R.kort = 'Zaanstreek';
R.intro = 'De Zaanstreek ligt langs de Zaan, ten noordwesten van Amsterdam. Deze onderwijscanon vertelt in tien vensters over het moeras en de Friezen, de wederdopers, de oorlog met Spanje, scheepsbouw, molens, walvisvaart, fabrieken, de rode Zaan, de bezetting en nieuwe Zaankanters. Alle tien vensters zijn hier uitgewerkt.';
R.uitgewerkt = R.vensters.map(v=>Object.assign(JSON.parse(JSON.stringify(K.uitgewerkt.find(c=>c.nr===v.van))),{nr:v.nr,titel:v.titel,periode:v.periode}));
R.vensters.forEach(v=>delete v.van);
})();
