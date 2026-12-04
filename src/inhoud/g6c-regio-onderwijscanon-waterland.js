// ===== Onderwijscanon Waterland: 10 vensters, uitgewerkt met de vensters uit de Canon van Waterland =====
// Elk venster linkt naar de eigen bron op canonvannederland.nl.
(function(){
const R = REGIO['noord-holland/onderwijscanon-waterland'];
const K = REGIO['noord-holland/waterland'];
const P = '/nl/noord-holland/onderwijscanon-waterland/';
R.vensters = [
 [1,'0–1300','Het ontstaan van Waterland','het-ontstaan-van-waterland',2],
 [2,'1000–1600','Kerken en kloosters','kerken-en-kloosters',6],
 [3,'1400–1700','Houten huizen','houten-huizen',8],
 [4,'1600–1700','Gouden Eeuw','gouden-eeuw',11],
 [5,'1600–1700','De Beemster','de-beemster',12],
 [6,'1650–2000','Amsterdam en Waterland','amsterdam-en-waterland',13],
 [7,'1700–1800','Vrijheid van denken','vrijheid-van-denken',14],
 [8,'1900–1960','Nieuwe Kunst','nieuwe-kunst',20],
 [9,'1916','Watersnood','watersnood-',21],
 [10,'1940–1945','De Tweede Wereldoorlog','de-tweede-wereldoorlog',22]
].map(([nr,periode,titel,u,van])=>({nr,periode,titel,url:P+u,van}));
R.kort = 'Waterland';
R.intro = 'Waterland is een oud veenland ten noorden van Amsterdam. Deze onderwijscanon vertelt in tien vensters over het ontstaan van het land, kerken en houten huizen, de Gouden Eeuw, de Beemster, de watersnood van 1916 en de oorlog. Alle tien vensters zijn hier uitgewerkt.';
R.uitgewerkt = R.vensters.map(v=>Object.assign(JSON.parse(JSON.stringify(K.uitgewerkt.find(c=>c.nr===v.van))),{nr:v.nr,titel:v.titel,periode:v.periode}));
R.vensters.forEach(v=>delete v.van);
})();
