// ===== Regiocanon uitgewerkt: Onderwijscanon van de Noordkop (canonvannederland.nl/nl/noord-holland/onderwijscanon-noordkop) =====
// De tien vensters van deze onderwijscanon gaan over hetzelfde als tien vensters van de Canon van de Noordkop
// (g6-regio-noordkop.js en g6b-regio-noordkop-2.js). We nemen die lessen over, met nummer, titel en adres van deze canon.
(function(){
const R = REGIO['noord-holland/onderwijscanon-noordkop'];
const N = REGIO['noord-holland/noordkop'];
const P = '/nl/noord-holland/onderwijscanon-noordkop/';
const van = [1,2,5,6,9,10,16,19,25,28];
R.vensters = van.map((n,i)=>{
  const v = N.vensters.find(x=>x.nr===n);
  const slug = n===19 ? 'het-noord-hollands-kanaal' : v.url.split('/').pop();
  return {nr:i+1, periode:v.periode, titel: n===19 ? 'Het Noord-Hollands Kanaal' : v.titel, url:P+slug};
});
R.kort = 'Noordkop';
R.intro = 'De Noordkop is de punt van Noord-Holland, met Den Helder, Texel, Wieringen, de Zijpe en Petten. Deze onderwijscanon vertelt in tien vensters hoe de mensen hier altijd met de zee leefden: van de oudste stenen uit de ijstijd tot het onderzoek in de duinen van Petten. Alle tien vensters zijn hier uitgewerkt.';
R.uitgewerkt = van.map((n,i)=>{
  const v = R.vensters[i];
  return Object.assign(JSON.parse(JSON.stringify(N.uitgewerkt.find(c=>c.nr===n))),{nr:v.nr,titel:v.titel,periode:v.periode});
});
})();
