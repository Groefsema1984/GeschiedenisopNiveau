// ===== Hulpfuncties voor de vragenbank en het domein Tijd (eeuwen, ordenen, rekenen met tijd, perioden) =====
// Eeuwen: het jaar 1450 ligt in de 15e eeuw. Jaren die op 00 eindigen laten we weg: methodes rekenen 1600 de ene
// keer tot de 16e en de andere keer tot de 17e eeuw. Zo is elke vraag eenduidig.
const ODD = (a,n,r,uit=[]) => { const s=new Set(uit.map(x=>String(x).toLowerCase())); const o=[]; for(const x of r.shuffle(a)){ const k=String(x).toLowerCase(); if(!s.has(k)){ s.add(k); o.push(x) } if(o.length>=n) break } return o };
// meerkeuze-leerdoel: maak(r) geeft {vraag, goed, fout:[...], uitleg, open?, openVraag?, alt?}
// Extra vraagvormen (allemaal met dezelfde r, zodat een opgave met dezelfde seed altijd gelijk is):
//   volgMaak(r,v) → {vraag, delen:[oud…nieuw], uitleg}            tijdlijn: in de goede volgorde zetten
//   sabMaak(r,v)  → {intro, stappen, fout, vraag, juist, alt, uitleg}  wat klopt er niet? (zin aantikken en verbeteren)
//   tikMaak(r,v)  → {vraag, woorden, goed:[i], uitleg}             alle goede zinnen aantikken
//   tweeMaak(r,v) → {intro, delen:[{vraag,goed,fout}], uitleg}    combinatievraag: twee vragen bij één bron of venster
// Geeft een hook null terug, dan kiest de vraagmotor voor deze opgave een andere vorm.
function MC(def){
  const d=Object.assign({
    gen:r=>{ const v=def.maak(r); v.fout=ODD(v.fout,3,r,[v.goed]);
      if(def.volgMaak) v.volg=def.volgMaak(r,v); if(def.sabMaak) v.sab=def.sabMaak(r,v); if(def.tikMaak) v.tik=def.tikMaak(r,v);
      if(def.tweeMaak){ const t=def.tweeMaak(r,v); if(t) t.delen.forEach(x=>{ x.fout=ODD(x.fout,3,r,[x.goed]) }); v.twee=t }
      return v },
    vraag:(v,vorm)=>vorm==='open'&&v.openVraag?v.openVraag:v.vraag,
    opties:v=>[[v.goed,true]].concat(v.fout.map(f=>[f,false,v.fb||'',def.tag||''])),
    goedUitleg:v=>v._u||v.uitleg||''
  },def);
  if(def.open){ d.antw=v=>v.open; d.alt=v=>v.alt||[]; d.tikfout=true }
  if(def.volgMaak) d.volg=v=>v.volg; if(def.sabMaak) d.sab=v=>v.sab; if(def.tikMaak) d.tik=v=>v.tik; if(def.tweeMaak) d.twee=v=>v.twee;
  return L(d);
}
// meerkeuze uit een lijst met regels 'vraag|goed|fout|fout|fout|uitleg:...'
function lijstMC(regel){ const d=regel.split('|').map(x=>x.trim()); let uitleg=''; if(/^uitleg:/.test(d[d.length-1])) uitleg=d.pop().slice(7).trim(); const [vraag,goed,...fout]=d; return {vraag,goed,fout,uitleg} }
const Cap = s => s.charAt(0).toUpperCase()+s.slice(1);
const mid = s => s.replace(/^(De|Het) (?=[A-Z])/, m=>m.toLowerCase()); // canontitel midden in een zin: "de Hanze"
const eeuwVan = j => j>0 ? Math.floor((j-1)/100)+1 : Math.floor((-j-1)/100)+1;
const jTekst = j => j<0 ? `${-j} v.Chr.` : String(j);
const eeuwTekst = j => j<0 ? `${eeuwVan(j)}e eeuw v.Chr.` : `${eeuwVan(j)}e eeuw`;
const TELW = ['','eerste','tweede','derde','vierde','vijfde','zesde','zevende','achtste','negende','tiende','elfde','twaalfde','dertiende','veertiende','vijftiende','zestiende','zeventiende','achttiende','negentiende','twintigste','eenentwintigste'];
const tvVanJaar = j => TIJDVAKKEN.find(t=>j>=t.van&&j<t.tot)||TIJDVAKKEN[9];
// focus: welke tijdvakken horen bij een niveau
const FOCUS = {1:[1],2:[2,3],3:[4],4:[5],5:[6],6:[7,8],7:[9],8:[10],9:[1,2,3,4],10:[5,6,7],11:[8,9,10],12:[1,2,3,4,5,6,7,8,9,10]};
const tvTot = n => n>=9 ? 10 : Math.max(...FOCUS[n]);   // tijdvakken die een leerling op niveau n al heeft gehad
const band = n => n<=4?1:n<=8?2:3;

for(let n=1;n<=12;n++){
  // ---- eeuw van een jaartal (open en meerkeuze) ----
  MC({id:`T${n}.eeuw`,niv:n,dom:'T',sub:'eeuwen',naam:'In welke eeuw ligt dit jaar?',open:true,flits:true,
    uitleg:'De eeuw vind je zo: kijk naar de honderdtallen en tel er één bij op. Het jaar 1450 ligt in de 15e eeuw, want 14 + 1 = 15. De eerste eeuw liep van het jaar 1 tot en met 100.',
    maak:r=>{ let j; do{ j = n<=2 ? r.int(1000,2025) : r.int(101,2025) }while(j%100===0);
      const e=eeuwVan(j); const vb=Math.floor(j/100);
      return {vraag:`In welke eeuw ligt het jaar <b>${j}</b>?`,goed:`${e}e eeuw`,fout:[`${e-1}e eeuw`,`${e+1}e eeuw`,`${e+2}e eeuw`].filter(x=>!/^0|^-/.test(x)),
        open:String(e),alt:[`${e}e`,`${e}de`,`${e}e eeuw`,`${e}de eeuw`,TELW[e]||'',(TELW[e]||'')+' eeuw'].filter(Boolean),
        uitleg:`${j} begint met ${vb}. Tel er één bij op: ${vb} + 1 = ${e}. Het jaar ${j} ligt dus in de ${e}e eeuw.`} },
    koppel:(v,r)=>{ const es=r.shuffle(Array.from({length:n<=2?10:20},(x,i)=>i+(n<=2?11:2))).slice(0,4);
      return {vraag:'Koppel elk jaartal aan de goede eeuw.',paren:es.map(e=>{ let j; do{ j=(e-1)*100+r.int(1,e===21?25:99) }while(j%100===0); return [String(j),`${e}e eeuw`] })} } });
  // ---- jaren van een eeuw ----
  MC({id:`T${n}.jaren`,niv:n,dom:'T',sub:'eeuwen',naam:'Welke jaren horen bij een eeuw?',open:true,
    uitleg:'De 15e eeuw zijn de jaren 1401 tot en met 1500, ongeveer de jaren veertienhonderd. De eeuw is altijd één hoger dan de honderdtallen.',
    maak:r=>{ const e=r.int(n<=2?11:2,21); const a=(e-1)*100;
      return {vraag:`Welke jaren horen bij de <b>${e}e eeuw</b>?`,openVraag:`Met welk jaar <b>begint</b> de ${e}e eeuw? Typ het jaartal.`,open:String(a+1),goed:`De jaren ${a+1} tot en met ${a+100}`,fout:[`De jaren ${a+101} tot en met ${a+200}`,`De jaren ${a-99} tot en met ${a}`,`De jaren ${e*10} tot en met ${e*10+9}`,`De jaren ${e}01 tot en met ${e+1}00`],
        uitleg:`De ${e}e eeuw zijn de jaren ${a+1} tot en met ${a+100}, ongeveer de jaren ${a}–${a+99}.`} },
    koppel:(v,r)=>{ const es=r.shuffle(Array.from({length:21-(n<=2?11:2)+1},(x,i)=>i+(n<=2?11:2))).slice(0,4);
      return {vraag:'Koppel elke eeuw aan de goede jaren.',paren:es.map(e=>[`${e}e eeuw`,`${(e-1)*100+1} – ${e*100}`])} } });
  // ---- ordenen ----
  if(n===1){
    L({id:`T1.orden`,niv:1,dom:'T',sub:'ordenen',naam:'Tijdvakken in de goede volgorde',uitleg:'Er zijn tien tijdvakken. Het eerste is de tijd van jagers en boeren, het laatste de tijd van televisie en computer. Wat het langst geleden is, komt eerst.',
      gen:r=>{ const k=r.int(3,4); const s=r.shuffle(TIJDVAKKEN).slice(0,k).sort((a,b)=>a.nr-b.nr); return {s} },
      vraag:v=>'Zet de tijdvakken in de goede volgorde: wat het langst geleden is eerst.',
      volg:v=>({vraag:'Zet de tijdvakken in de goede volgorde: wat het langst geleden is eerst.',delen:v.s.map(t=>`Tijd van ${tvKlein(t)}`)}),
      opties:v=>{ const g=v.s[0]; return [[`Tijd van ${tvKlein(g)}`,true]].concat(v.s.slice(1).map(t=>[`Tijd van ${tvKlein(t)}`,false,'Kijk welk tijdvak het langst geleden is.','volgorde'])) },
      goedUitleg:v=>'De volgorde is: '+v.s.map(t=>`${t.nr}. ${t.naam} (${t.jaren})`).join(', ')+'.'});
    // vraag bij de meerkeuze: welk tijdvak was het eerst?
    LD['T1.orden'].vraag=v=>'Welk van deze tijdvakken was <b>het eerst</b>?';
  } else {
    L({id:`T${n}.orden`,niv:n,dom:'T',sub:'ordenen',naam:'Gebeurtenissen ordenen op de tijdlijn',uitleg:'Bij ordenen zet je gebeurtenissen van lang geleden naar nu. Weet je de jaartallen niet precies? Kijk dan eerst in welk tijdvak iets hoort.',
      gen:r=>{ const k=n<=4?3:n<=8?4:5; const pool=n>=9?CANON:vensterTot(n); let s; do{ s=r.shuffle(pool).slice(0,k) }while(new Set(s.map(c=>c.j)).size<k); s.sort((a,b)=>a.j-b.j); return {s} },
      vraag:v=>'Welke gebeurtenis was <b>het eerst</b>?',
      volg:v=>({vraag:'Zet de gebeurtenissen in de goede volgorde: van lang geleden naar nu.',delen:v.s.map(c=>c.g)}),
      opties:v=>[[v.s[0].g,true]].concat(v.s.slice(1).map(c=>[c.g,false,'Kijk eerst in welk tijdvak elke gebeurtenis hoort.','volgorde'])),
      goedUitleg:v=>v.s.map(c=>`${c.g} (${jTekst(c.j)})`).join(' → ')+'.'});
  }
  // ---- jaartal → tijdvak ----
  if(n>=2) MC({id:`T${n}.tijdvakjaar`,niv:n,dom:'T',sub:'perioden',naam:'In welk tijdvak valt dit jaar?',flits:true,open:true,
    uitleg:'Elk tijdvak heeft vaste jaren. Tijdvak 3 is 500–1000 en tijdvak 4 is 1000–1500. Daarna duurt elk tijdvak een eeuw: 1500–1600 is tijdvak 5, 1600–1700 tijdvak 6, enzovoort. Alleen tijdvak 9 (1900–1950) en tijdvak 10 (1950–nu) zijn anders.',
    maak:r=>{ const max=tvTot(n); let j,t; do{ j = r.ja(.15)&&max>=2 ? -r.int(1,29)*100-r.int(1,99) : r.int(1,2024); t=tvVanJaar(j) }while(t.nr>max||j%50===0);
      return {vraag:`In welk tijdvak valt het jaar <b>${jTekst(j)}</b>?`,openVraag:`In welk tijdvak valt het jaar <b>${jTekst(j)}</b>? <span class="zacht klein">Typ de naam of het nummer van het tijdvak.</span>`,open:t.naam,alt:tvAlt(t.nr),goed:tvNaam(t.nr),fout:TIJDVAKKEN.filter(x=>x.nr!==t.nr&&Math.abs(x.nr-t.nr)<=3).map(x=>tvNaam(x.nr)),
        uitleg:`${jTekst(j)} valt in tijdvak ${t.nr}, de tijd van ${tvKlein(t)} (${t.jaren}).`} },
    koppel:(v,r)=>{ const ts=r.shuffle(TIJDVAKKEN.filter(x=>x.nr<=Math.max(4,tvTot(n))&&x.nr>=2)).slice(0,4);
      return {vraag:'Koppel elk jaartal aan het goede tijdvak.',paren:ts.map(t=>{ const lo=Math.max(t.van,-2900), j=lo+Math.floor((t.tot-lo)*(.2+.6*r.f()))||1; return [jTekst(j),tvNaam(t.nr)] })} } });
  // ---- tijdbegrippen (laag) en perioden (hoog) ----
  if(n<=5) MC({id:`T${n}.begrip`,niv:n,dom:'T',sub:'perioden',naam:'Woorden over tijd',
    uitleg:'Een decennium is 10 jaar, een eeuw 100 jaar en een millennium 1000 jaar. v.Chr. betekent voor Christus: vóór het jaar 1 van onze jaartelling.',
    maak:r=>lijstMC(r.pick(TIJDWOORDEN.filter(x=>x.n<=n)).r),
    koppel:(v,r)=>{ const ks=r.shuffle(TIJDWOORDEN.filter(x=>x.n<=n).map(x=>lijstMC(x.r))).slice(0,4); return {vraag:'Koppel elke vraag aan het goede antwoord.',paren:ks.map(q=>[q.vraag,q.goed])} } });
  if(n>=5){
    MC({id:`T${n}.periode`,niv:n,dom:'T',sub:'perioden',naam:'Prehistorie, oudheid, middeleeuwen, vroegmoderne en moderne tijd',
      uitleg:'Historici delen de tijd ook in grote perioden in: prehistorie (tijdvak 1), oudheid (tijdvak 2), middeleeuwen (tijdvak 3 en 4), vroegmoderne tijd (tijdvak 5 tot en met 7) en moderne tijd (tijdvak 8 tot en met 10).',
      maak:r=>{ const t=r.pick(TIJDVAKKEN.filter(x=>x.nr<=tvTot(n))); const P=['prehistorie','oudheid','middeleeuwen','vroegmoderne tijd','moderne tijd'];
        return r.ja() ? {vraag:`Bij welke grote periode hoort tijdvak ${t.nr}, de tijd van ${tvKlein(t)}?`,goed:Cap(t.periode),fout:P.filter(p=>p!==t.periode).map(Cap),uitleg:`Tijdvak ${t.nr} hoort bij de ${t.periode}.`}
          : (()=>{ const c=r.pick(vensterTot(n).filter(c=>c.tv<=tvTot(n))); const p=TV(c.tv).periode; return {vraag:`In welke grote periode hoort <b>${mid(c.naam)}</b>?`,goed:Cap(p),fout:P.filter(x=>x!==p).map(Cap),uitleg:`${c.naam} hoort bij tijdvak ${c.tv}, de tijd van ${tvKlein(TV(c.tv))}: dat is de ${p}.`} })() },
      volgMaak:r=>{ const P=['prehistorie','oudheid','middeleeuwen','vroegmoderne tijd','moderne tijd']; const k=r.int(3,4), weg=r.shuffle(P).slice(0,5-k); const s=P.filter(p=>!weg.includes(p));
        return {vraag:'Zet deze grote perioden op de tijdlijn: de oudste bovenaan.',delen:s.map(Cap),uitleg:'Prehistorie → oudheid → middeleeuwen → vroegmoderne tijd → moderne tijd.'} } });
  }
  if(n>=3){
    // ---- rekenen met tijd ----
    MC({id:`T${n}.reken`,niv:n,dom:'T',sub:'rekenen',naam:'Rekenen met jaartallen',open:true,
      uitleg:'Hoeveel jaar tussen twee jaartallen? Trek het kleinste jaartal af van het grootste. Van 1568 tot 1648 is 1648 − 1568 = 80 jaar.',
      maak:r=>{ const pool=(n>=9?CANON:vensterTot(n)).filter(c=>c.j>0); let a,b; do{ [a,b]=r.shuffle(pool).slice(0,2) }while(a.j===b.j); if(a.j>b.j)[a,b]=[b,a];
        const d=b.j-a.j; return {vraag:`${a.g} in ${a.j}. ${b.g} in ${b.j}. <b>Hoeveel jaar</b> zit daartussen?`,goed:`${d} jaar`,fout:[`${d+100} jaar`,`${Math.max(1,d-10)} jaar`,`${d+10} jaar`,`${d*2} jaar`],
          open:String(d),alt:[`${d} jaar`],uitleg:`${b.j} − ${a.j} = ${d} jaar.`} },
      koppel:(v,r)=>{ const ds=new Set(), paren=[]; let k=0; while(paren.length<4&&k++<50){ const a=r.int(1,19)*100+r.int(0,9)*10, d=r.int(1,30)*5; if(ds.has(d)) continue; ds.add(d); paren.push([`${a} → ${a+d}`,`${d} jaar`]) }
        return {vraag:'Hoeveel jaar zit ertussen? Koppel elk tweetal jaartallen aan het goede aantal jaren.',paren} } });
  }
  if(n>=5){
    MC({id:`T${n}.leeftijd`,niv:n,dom:'T',sub:'rekenen',naam:'Hoe oud werd iemand?',open:true,
      uitleg:'Hoe oud iemand werd, reken je uit met het sterfjaar min het geboortejaar. Was de persoon nog niet jarig geweest in dat jaar, dan is hij een jaar jonger; daarom tellen beide antwoorden goed.',
      maak:r=>{ const c=r.pick(vensterTot(n).filter(c=>c.geb&&c.sterf)); const d=c.sterf-c.geb;
        return {vraag:`${c.naam} werd geboren in ${c.geb} en stierf in ${c.sterf}. <b>Hoe oud</b> werd ${c.naam} ongeveer?`,goed:`${d} jaar`,fout:[`${d+10} jaar`,`${Math.max(5,d-10)} jaar`,`${d+20} jaar`,`${d+30} jaar`],
          open:String(d),alt:[`${d} jaar`,String(d-1),`${d-1} jaar`,`ongeveer ${d} jaar`,`ongeveer ${d}`],uitleg:`${c.sterf} − ${c.geb} = ${d}. ${c.naam} werd ${d} jaar (of ${d-1}, als de verjaardag in dat jaar nog niet geweest was).`} } });
  }
  if(n>=4){
    MC({id:`T${n}.vchr`,niv:n,dom:'T',sub:'eeuwen',naam:'Jaren voor Christus',
      uitleg:'Voor Christus tel je terug: 500 v.Chr. is langer geleden dan 300 v.Chr. Het jaar 450 v.Chr. ligt in de 5e eeuw v.Chr.',
      maak:r=>{ if(r.ja()){ let j; do{ j=-r.int(101,3000) }while(j%100===0); const e=eeuwVan(j);
          return {vraag:`In welke eeuw ligt het jaar <b>${jTekst(j)}</b>?`,goed:`${e}e eeuw v.Chr.`,fout:[`${e}e eeuw na Chr.`,`${e+1}e eeuw v.Chr.`,`${Math.max(1,e-1)===e?e+2:e-1}e eeuw v.Chr.`],uitleg:`Ook voor Christus tel je één bij de honderdtallen op: ${jTekst(j)} ligt in de ${e}e eeuw v.Chr.`} }
        const a=r.int(2,30)*100, b=a+r.int(1,9)*100; const z=[`${b} v.Chr.`,`${a} v.Chr.`,`${r.int(1,9)*100} n.Chr.`,`${a+50} n.Chr.`];
        return {vraag:'Welk jaartal is <b>het langst geleden</b>?',goed:z[0],fout:z.slice(1),uitleg:`${b} v.Chr. is het langst geleden: bij jaren voor Christus is een groter getal langer geleden.`} },
      volgMaak:r=>{ const a=r.int(3,30)*100, b=a-r.int(1,2)*100, c=r.int(1,9)*100, d=c+r.int(3,9)*100+50;
        const s=[`${a} v.Chr.`,`${b} v.Chr.`,`${c} n.Chr.`,`${d} n.Chr.`];
        return {vraag:'Zet deze jaartallen op de tijdlijn: het langst geleden bovenaan.',delen:s,uitleg:`${s.join(' → ')}. Voor Christus: hoe groter het getal, hoe langer geleden.`} } });
  }
}
// woorden over tijd: n = vanaf welk niveau
const TIJDWOORDEN = [
 {n:1,r:'Hoeveel jaar is een eeuw?|100 jaar|10 jaar|1000 jaar|50 jaar|uitleg:Een eeuw is honderd jaar.'},
 {n:1,r:'Hoeveel jaar is een decennium?|10 jaar|100 jaar|1000 jaar|12 jaar|uitleg:Een decennium is tien jaar, bijvoorbeeld de jaren zestig.'},
 {n:1,r:'Hoeveel jaar is een millennium?|1000 jaar|100 jaar|10 jaar|10.000 jaar|uitleg:Een millennium is duizend jaar.'},
 {n:1,r:'Wat betekent v.Chr.?|Voor Christus: voor het jaar 1|Van Christus: in het jaar 1|Vandaag: dit jaar|Voorgaande eeuw|uitleg:v.Chr. betekent voor Christus: de jaren vóór het begin van onze jaartelling.'},
 {n:1,r:'Wat is een tijdlijn?|Een lijn met gebeurtenissen op volgorde van tijd|Een klok die precies laat zien hoe laat het is|Een lijst met de namen van alle koningen|Een kaart met de grenzen van een land|uitleg:Op een tijdlijn zet je gebeurtenissen van lang geleden naar nu.'},
 {n:1,r:'Wat is de prehistorie?|De tijd waarin mensen nog niet konden schrijven|De tijd waarin de Romeinen hier woonden|De tijd van de ridders en de kastelen|De tijd van de eerste computers|uitleg:Prehistorie is de tijd vóór het schrift. We weten er alleen iets van door wat er in de grond is gevonden.'},
 {n:2,r:'Hoeveel tijdvakken zijn er?|10|5|12|20|uitleg:Er zijn tien tijdvakken, van jagers en boeren tot televisie en computer.'},
 {n:2,r:'Wat is een generatie?|Ongeveer 25 tot 30 jaar: van ouder tot kind|Precies 100 jaar: zo lang als een eeuw|Eén jaar: van verjaardag tot verjaardag|Ongeveer 10 jaar: zo lang als een decennium|uitleg:Een generatie is de tijd tussen ouders en hun kinderen, ongeveer 25 tot 30 jaar.'},
 {n:2,r:'Wat is een archeoloog?|Iemand die resten van vroeger opgraaft en onderzoekt|Iemand die boeken schrijft over de toekomst|Iemand die oude kastelen opnieuw opbouwt|Iemand die oude munten verzamelt en verkoopt|uitleg:Archeologen graven voorwerpen en resten van vroeger op en onderzoeken die.'},
 {n:3,r:'Met welk jaar begint onze jaartelling?|Met het jaar 1: de geboorte van Christus, zoals men vroeger rekende|Met het jaar 0: het jaar waarin Christus werd geboren|Met het jaar waarin de eerste koning van Nederland begon|Met het jaar waarin de eerste hunebedden werden gebouwd|uitleg:Onze jaartelling begint met het jaar 1. Een jaar 0 bestaat niet.'},
 {n:3,r:'Wat zijn de jaren zestig?|De jaren 1960 tot en met 1969|De 60e eeuw|De jaren 1600 tot en met 1699|60 jaar geleden|uitleg:De jaren zestig zijn de jaren 1960–1969.'},
 {n:4,r:'Is 300 v.Chr. eerder of later dan 200 v.Chr.?|Eerder|Later|Hetzelfde jaar|Dat kun je niet zeggen|uitleg:Voor Christus tel je terug naar het jaar 1. 300 v.Chr. ligt verder weg dan 200 v.Chr., dus eerder.'},
 {n:4,r:'Wat is een tijdgenoot?|Iemand die in dezelfde tijd leefde|Iemand die precies even oud is als jij|Een klok die de tijd van vroeger laat zien|Een historicus die nu over vroeger schrijft|uitleg:Tijdgenoten leefden in dezelfde tijd. Rembrandt en Michiel de Ruyter waren tijdgenoten.'},
 {n:5,r:'Wat is een anachronisme?|Iets wat niet in die tijd past, zoals een ridder met een horloge|Een heel oude kaart waarop een land anders getekend is|Een tijdvak waarin veel verschillende dingen gebeurden|Een jaartal van vóór het begin van onze jaartelling|uitleg:Een anachronisme is iets wat in de verkeerde tijd is geplaatst.'}
];
