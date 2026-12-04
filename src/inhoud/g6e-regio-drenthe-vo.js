// ===== Regiocanon uitgewerkt: Onderwijscanon van Drenthe (vo) (canonvannederland.nl/nl/drenthe/drenthe-vo) =====
// De vo-canon heeft dezelfde vijftig vensters, in dezelfde volgorde, als de Onderwijscanon van Drenthe (po)
// (g6- t/m g6d-regio-drenthe). We nemen die lessen over, met titel en adres van deze canon. Elk venster linkt naar de vo-bron.
(function(){
const R = REGIO['drenthe/drenthe-vo'];
const D = REGIO['drenthe/drenthe-po'];
const P = '/nl/drenthe/drenthe-vo/';
const titel = {12:'Havezate'};
R.vensters = D.vensters.map(v=>({nr:v.nr, periode:v.periode, titel:titel[v.nr]||v.titel, url:P+v.url.split('/').pop()}));
R.kort = 'Drenthe';
R.intro = D.intro;
R.uitgewerkt = D.uitgewerkt.map(c=>Object.assign(JSON.parse(JSON.stringify(c)),{titel:titel[c.nr]||c.titel}));
})();
