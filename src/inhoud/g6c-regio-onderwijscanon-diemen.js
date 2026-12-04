// ===== Onderwijscanon van Diemen: 10 vensters, uitgewerkt met de vensters uit de Canon van Diemen =====
// De inleiding, de kaarten en de lijst met monumenten zijn geen vensters met een verhaal en staan hier niet bij.
// Elk venster linkt naar de eigen bron op canonvannederland.nl.
(function(){
const R = REGIO['noord-holland/onderwijscanon-van-diemen'];
const K = REGIO['noord-holland/diemen'];
const P = '/nl/page/';
R.vensters = [
 [1,'1000–1228','De eerste Diemenaren','158520/de-eerste-diemenaren',2],
 [2,'1300–1500','Ridders en Graven','158522/ridders-en-graven',5],
 [3,'1300–2000','Diemerzeedijk','158526/diemerzeedijk',11],
 [4,'1500–2000','De kerk in het midden','158529/de-kerk-in-het-midden',4],
 [5,'1500–1600','Geuzen op de dijk','161733/geuzen-op-de-dijk',6],
 [6,'1660–2010','Op de boerderij','161735/op-de-boerderij',9],
 [7,'1813–2020','Gemeenteraad = democratie','161737/gemeenteraad-democratie',17],
 [8,'1838–2020','Trekschuiten, stoomlocs en wegverkeer','161741/trekschuiten-stoomlocs-en-wegverkeer',8],
 [9,'1940–1945','Tweede Wereldoorlog','161743/tweede-wereldoorlog',23],
 [10,'1945–2020','Diemen, een stedelijk werelddorp','161746/diemen-een-stedelijk-werelddorp',26]
].map(([nr,periode,titel,u,van])=>({nr,periode,titel,url:P+u,van}));
R.kort = 'Diemen';
R.intro = 'Diemen ligt tussen Amsterdam en Weesp. Deze onderwijscanon vertelt in tien vensters over de eerste bewoners, graven en ridders, de zeedijk, de kerk, de geuzen, de boeren, de gemeenteraad, het vervoer, de oorlog en Diemen als werelddorp. Alle tien vensters zijn hier uitgewerkt.';
R.uitgewerkt = R.vensters.map(v=>Object.assign(JSON.parse(JSON.stringify(K.uitgewerkt.find(c=>c.nr===v.van))),{nr:v.nr,titel:v.titel,periode:v.periode}));
R.vensters.forEach(v=>delete v.van);
})();
