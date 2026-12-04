// ===== Onderwijscanon Amstelland en de Meerlanden: 10 vensters, uitgewerkt met de vensters uit de Canon van Amstelland en de Meerlanden =====
// Elk venster linkt naar de eigen bron op canonvannederland.nl.
(function(){
const R = REGIO['noord-holland/onderwijscanon-amstelland-en-de-meerlanden'];
const K = REGIO['noord-holland/amstelland-en-meerlanden'];
const P = '/nl/noord-holland/onderwijscanon-amstelland-en-de-meerlanden/';
R.vensters = [
 [1,'1204','Kasteel van Van Aemstel gaat in vlammen op','kasteel-116042870',3],
 [2,'1525','Jan Benningh stapt naar de keizer','jan-ben-39438760',5],
 [3,'1600–1700','Veenpolders gaan in rook op','veenpol-54583264',8],
 [4,'1665','De stinkende stad ontvluchten','de-stin-107984706',10],
 [5,'1787','Amstelland ligt in de frontlinie','amstell-125780627',11],
 [6,'1840','Waterwolf na eeuwen definitief bedwongen','waterwo-80679092',12],
 [7,'1874','Amsterdam kruipt veilig achter de Stelling','amsterd-90426543',18],
 [8,'1908','Aalsmeer groeit over zijn grenzen heen','aalsmee-55668738',20],
 [9,'1912','Vrolijk fluitend tuffen door de polder','vrolijk-80827866',21],
 [10,'1916','Afgelegen weilandje wordt speerpunt van de economie','afgeleg-133830426',22]
].map(([nr,periode,titel,u,van])=>({nr,periode,titel,url:P+u,van}));
R.kort = 'Amstelland en de Meerlanden';
R.intro = 'Amstelland en de Meerlanden ligt ten zuiden van Amsterdam. Deze onderwijscanon vertelt in tien vensters over de heren van Aemstel, de strijd om het water, turf, buitenplaatsen, oorlog, het droogmalen van het Haarlemmermeer, de Stelling, bloemen uit Aalsmeer, de polderspoorlijn en Schiphol. Alle tien vensters zijn hier uitgewerkt.';
R.uitgewerkt = R.vensters.map(v=>Object.assign(JSON.parse(JSON.stringify(K.uitgewerkt.find(c=>c.nr===v.van))),{nr:v.nr,titel:v.titel,periode:v.periode}));
R.vensters.forEach(v=>delete v.van);
})();
