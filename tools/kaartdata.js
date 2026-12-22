// Maakt src/inhoud/g4-kaart-data.js: een eenvoudige kaart van Nederland voor de kaartvragen.
// Bron: de kaart van Topo op Niveau (Natural Earth, publiek domein), afgerond op hele punten en vereenvoudigd.
// Gebruik: node tools/kaartdata.js ../topoopniveau/data/nl.js
const fs=require('fs'), path=require('path');
let D; global.TOPO_DATA=d=>{D=d}; require(path.resolve(process.argv[2]));
const TOL=+process.env.TOL||1.6;
// Douglas-Peucker op één ring of lijn
function dp(pts,tol){ if(pts.length<=2) return pts; let m=0,k=0; const [a,b]=[pts[0],pts[pts.length-1]];
  for(let i=1;i<pts.length-1;i++){ const p=pts[i], dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy)||1, d=Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/l; if(d>m){m=d;k=i} }
  return m>tol? dp(pts.slice(0,k+1),tol).slice(0,-1).concat(dp(pts.slice(k),tol)) : [a,b] }
function pad(d,dicht){ return d.split(/(?=M)/).map(s=>{ const pts=s.replace(/^M/,'').replace(/Z$/,'').split('L').map(x=>x.split(',').map(Number));
    const q=dp(pts,TOL).map(p=>p.map(Math.round)); const u=q.filter((p,i)=>!i||p[0]!==q[i-1][0]||p[1]!==q[i-1][1]);
    if(u.length<(dicht?3:2)) return ''; return 'M'+u.map(p=>p.join(',')).join('L')+(dicht?'Z':'') }).join('') }
const basis=D.basis.filter(b=>['buur','land','water','rivier','grens'].includes(b.k)).map(b=>({k:b.k,d:pad(b.d,!['rivier','grens'].includes(b.k))})).filter(b=>b.d);
const plek={};
for(const it of Object.values(D.items)){ if(it.v==='punt') plek[it.n]=it.p.map(Math.round);
  else if(it.v==='poly'&&it.c==='land'){ let sx=0,sy=0,n=0; for(const r of it.g) for(let i=0;i<r.length;i+=2){ sx+=r[i]; sy+=r[i+1]; n++ } plek[it.n]=[Math.round(sx/n),Math.round(sy/n)] } }
const uit=`// Kaart van Nederland voor de kaartvragen (gemaakt met tools/kaartdata.js; niet met de hand aanpassen).
// Bron: Natural Earth (publiek domein), via de kaart van Topo op Niveau. Dit is de kaart van nu.
const KAART_NL = ${JSON.stringify({vb:D.vb,basis,plek})};
`;
fs.writeFileSync(path.join(__dirname,'..','src','inhoud','g4-kaart-data.js'),uit);
console.log('g4-kaart-data.js',uit.length,'tekens,',Object.keys(plek).length,'plekken');
