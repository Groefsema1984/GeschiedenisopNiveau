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
// foute keuzes kiezen zonder lengte-cue: is het goede antwoord duidelijk het langst (≥ 25% langer dan de langste foute keuze),
// dan wisselen we een foute keuze om voor een even lange uit dezelfde lijst (als die er is). Zo kun je niet raden op lengte.
const tLen = s => String(s).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().length;
function kiesFout(goed,fout,r,n=3){ const alle=ODD(fout,99,r,[goed]), o=alle.slice(0,n), gl=tLen(goed);
  if(gl>=12&&o.length&&gl>=1.25*Math.max(...o.map(tLen))){ const lang=alle.slice(n).filter(f=>1.25*tLen(f)>gl);
    if(lang.length){ let k=0; o.forEach((f,i)=>{ if(tLen(f)<tLen(o[k])) k=i }); o[k]=lang[0] } }
  return o }
function MC(def){
  const d=Object.assign({
    gen:r=>{ const v=def.maak(r); v.fout=kiesFout(v.goed,v.fout,r);
      if(def.volgMaak) v.volg=def.volgMaak(r,v); if(def.sabMaak) v.sab=def.sabMaak(r,v); if(def.tikMaak) v.tik=def.tikMaak(r,v);
      if(def.tweeMaak){ const t=def.tweeMaak(r,v); if(t) t.delen.forEach(x=>{ x.fout=kiesFout(x.goed,x.fout,r) }); v.twee=t }
      return v },
    vraag:(v,vorm)=>vorm==='open'&&v.openVraag?v.openVraag:v.vraag,
    opties:v=>[[v.goed,true]].concat(v.fout.map(f=>[f,false,(v.fbs&&v.fbs[f])||v.fb||(typeof def.waarom==='function'?def.waarom(v,f):def.waarom)||'',def.tag||''])),
    goedUitleg:v=>v._u||v.uitleg||''
  },def);
  if(def.open){ d.antw=v=>v.open; d.alt=v=>v.alt||[]; d.tikfout=true; if(!def.fouten) d.fouten=v=>v.foutOpen||[] }   // foutOpen: bekende denkfout bij typen [antwoord, uitleg, soort]
  if(def.volgMaak) d.volg=v=>v.volg; if(def.sabMaak) d.sab=v=>v.sab; if(def.tikMaak) d.tik=v=>v.tik; if(def.tweeMaak) d.twee=v=>v.twee;
  return L(d);
}
// waarom-uitleg per foute keuze: van een lijst andere dingen maak je de foute opties, met bij elke optie waarom die niet klopt
const FB = (lijst,tekst,waarom) => { const fout=[], fbs={}; lijst.forEach(x=>{ const t=tekst(x); if(t&&!(t in fbs)){ fout.push(t); fbs[t]=waarom(x) } }); return {fout,fbs} };
// meerkeuze uit een lijst met regels 'vraag|goed|fout§waarom|fout§waarom|fout|uitleg:...' (het stuk na § is de waarom-uitleg bij die foute keuze)
function lijstMC(regel){ const d=regel.split('|').map(x=>x.trim()); let uitleg=''; if(/^uitleg:/.test(d[d.length-1])) uitleg=d.pop().slice(7).trim(); const [vraag,goed,...ruw]=d;
  const fbs={}, fout=ruw.map(f=>{ const [t,w]=f.split('§').map(x=>x.trim()); if(w) fbs[t]=w; return t }); return {vraag,goed,fout,uitleg,fbs} }
const Cap = s => s.charAt(0).toUpperCase()+s.slice(1);
const mid = s => s.replace(/^(De|Het) /, m=>m.toLowerCase()); // canontitel midden in een zin: "de Hanze"
const eeuwVan = j => j>0 ? Math.floor((j-1)/100)+1 : Math.floor((-j-1)/100)+1;
const jTekst = j => j<0 ? `${-j} v.Chr.` : String(j);
const eeuwTekst = j => j<0 ? `${eeuwVan(j)}e eeuw v.Chr.` : `${eeuwVan(j)}e eeuw`;
const TELW = ['','eerste','tweede','derde','vierde','vijfde','zesde','zevende','achtste','negende','tiende','elfde','twaalfde','dertiende','veertiende','vijftiende','zestiende','zeventiende','achttiende','negentiende','twintigste','eenentwintigste'];
const PER_TV = {prehistorie:'tijdvak 1 (tot 3000 v.Chr.)',oudheid:'tijdvak 2 (3000 v.Chr. tot 500)',middeleeuwen:'tijdvak 3 en 4 (500 tot 1500)','vroegmoderne tijd':'tijdvak 5 tot en met 7 (1500 tot 1800)','moderne tijd':'tijdvak 8 tot en met 10 (vanaf 1800)'};
const tvVanJaar = j => TIJDVAKKEN.find(t=>j>=t.van&&j<t.tot)||TIJDVAKKEN[9];
// focus: welke tijdvakken horen bij een niveau
const FOCUS = {1:[1],2:[2,3],3:[4],4:[5],5:[6],6:[7,8],7:[9],8:[10],9:[1,2,3,4],10:[5,6,7],11:[8,9,10],12:[1,2,3,4,5,6,7,8,9,10]};
const tvTot = n => n>=9 ? 10 : Math.max(...FOCUS[n]);   // tijdvakken die een leerling op niveau n al heeft gehad
const band = n => n<=4?1:n<=8?2:3;

for(let n=1;n<=12;n++){
  // ---- eeuw van een jaartal (open en meerkeuze) ----
  MC({id:`T${n}.eeuw`,niv:n,dom:'T',sub:'eeuwen',naam:'In welke eeuw ligt dit jaar?',open:true,flits:true,
    uitleg:'Zo vind je de eeuw. Neem de honderdtallen en tel er één bij op. Het jaar 1450 ligt in de 15e eeuw, want 14 + 1 = 15. Let op: een jaar op 00 hoort bij de eeuw ervoor. Het jaar 1900 ligt nog in de 19e eeuw.',
    maak:r=>{ let j; do{ j = n<=2 ? r.int(1000,2025) : r.int(101,2025) }while(j%100===0);
      const e=eeuwVan(j); const vb=Math.floor(j/100);
      return {vraag:`In welke eeuw ligt het jaar <b>${j}</b>?`,goed:`${e}e eeuw`,fout:[`${e-1}e eeuw`,`${e+1}e eeuw`,`${e+2}e eeuw`].filter(x=>!/^0|^-/.test(x)),
        fbs:{[`${e-1}e eeuw`]:`Je nam alleen de honderdtallen (${vb}). Tel er nog één bij op: ${vb} + 1 = ${e}.`,[`${e+1}e eeuw`]:`Eén te veel: ${j} begint met ${vb}, en ${vb} + 1 = ${e}.`,[`${e+2}e eeuw`]:`Te ver: ${j} begint met ${vb}, en ${vb} + 1 = ${e}.`},
        open:String(e),alt:[`${e}e`,`${e}de`,`${e}e eeuw`,`${e}de eeuw`,`${e} eeuw`,TELW[e]||'',(TELW[e]||'')+' eeuw'].filter(Boolean),
        // ronde 28-12: de eeuw zonder +1 is een denkfout, geen tikfout: dan de regel uitleggen, niet "kijk letter voor letter"
        foutOpen:[vb,e+1].filter(x=>x>0).flatMap(x=>[String(x),`${x}e`,`${x}de`,`${x}e eeuw`,`${x} eeuw`,TELW[x]||'',(TELW[x]||'')+' eeuw'].filter(y=>y&&y!==' eeuw').map(y=>[y,x===vb?`Je nam alleen de honderdtallen (${vb}). Tel er nog één bij op: ${vb} + 1 = ${e}.`:`Eén te veel: ${j} begint met ${vb}, en ${vb} + 1 = ${e}.`,'eeuw-plus-een'])),
        uitleg:`${j} begint met ${vb}. Tel er één bij op: ${vb} + 1 = ${e}. Het jaar ${j} ligt dus in de ${e}e eeuw.`} },
    koppel:(v,r)=>{ const es=r.shuffle(Array.from({length:n<=2?10:20},(x,i)=>i+(n<=2?11:2))).slice(0,4);
      return {vraag:'Koppel elk jaartal aan de goede eeuw.',paren:es.map(e=>{ let j; do{ j=(e-1)*100+r.int(1,e===21?25:99) }while(j%100===0); return [String(j),`${e}e eeuw`] })} } });
  // ---- jaren van een eeuw ----
  MC({id:`T${n}.jaren`,niv:n,dom:'T',sub:'eeuwen',naam:'Welke jaren horen bij een eeuw?',open:true,
    uitleg:'De 15e eeuw loopt van 1401 tot en met 1500. Een eeuw begint altijd met een jaar dat op 01 eindigt. Zo begint de 20e eeuw in 1901, niet in 1900.',
    maak:r=>{ const e=r.int(n<=2?11:2,21); const a=(e-1)*100;
      return {vraag:`Welke jaren horen bij de <b>${e}e eeuw</b>?`,openVraag:`Met welk jaar <b>begint</b> de ${e}e eeuw? Typ het jaartal.`,open:String(a+1),goed:`De jaren ${a+1} tot en met ${a+100}`,fout:[`De jaren ${a+101} tot en met ${a+200}`,`De jaren ${a-99} tot en met ${a}`,`De jaren ${e*10} tot en met ${e*10+9}`,`De jaren ${e}01 tot en met ${e+1}00`],
        foutOpen:[[String(a),`Bijna. Er was geen jaar 0. Daarom begint de ${e}e eeuw in ${a+1}.`,'eeuw-begin']],
        fbs:{[`De jaren ${a-99} tot en met ${a}`]:`Dat is de ${e-1}e eeuw. De ${e}e eeuw begint pas bij ${a+1}.`,[`De jaren ${e*10} tot en met ${e*10+9}`]:`Dat zijn maar tien jaar: een decennium. Een eeuw duurt honderd jaar.`,[`De jaren ${e}01 tot en met ${e+1}00`]:`Dat is de ${e+1}e eeuw. De eeuw is altijd één hoger dan de honderdtallen, dus de ${e}e eeuw zijn de jaren ${a+1} tot en met ${a+100}.`,[`De jaren ${a+101} tot en met ${a+200}`]:`Dat is de ${e+1}e eeuw: één eeuw te laat. De eeuw is altijd één hoger dan de honderdtallen.`},
        uitleg:`De ${e}e eeuw loopt van ${a+1} tot en met ${a+100}. Veel mensen rekenen ook met ${a} tot en met ${a+99}.`} },
    koppel:(v,r)=>{ const es=r.shuffle(Array.from({length:21-(n<=2?11:2)+1},(x,i)=>i+(n<=2?11:2))).slice(0,4);
      return {vraag:'Koppel elke eeuw aan de goede jaren.',paren:es.map(e=>[`${e}e eeuw`,`${(e-1)*100+1} – ${e*100}`])} } });
  // ---- ordenen ----
  if(n===1){
    L({id:`T1.orden`,niv:1,dom:'T',sub:'ordenen',naam:'Tijdvakken in de goede volgorde',uitleg:'Er zijn tien tijdvakken. Het eerste is de tijd van jagers en boeren. Het laatste is de tijd van televisie en computer. Wat het langst geleden is, komt eerst.',
      gen:r=>{ const k=r.int(3,4); const s=r.shuffle(TIJDVAKKEN).slice(0,k).sort((a,b)=>a.nr-b.nr); return {s} },
      vraag:v=>'Zet de tijdvakken in volgorde. Het oudste eerst.',
      volg:v=>({vraag:'Zet de tijdvakken in volgorde. Het oudste eerst.',delen:v.s.map(t=>`Tijd van ${tvKlein(t)}`)}),
      opties:v=>{ const g=v.s[0]; return [[`Tijd van ${tvKlein(g)}`,true]].concat(v.s.slice(1).map(t=>[`Tijd van ${tvKlein(t)}`,false,'Kijk welk tijdvak het langst geleden is.','volgorde'])) },
      goedUitleg:v=>'De volgorde is: '+v.s.map(t=>`${t.nr}. ${t.naam} (${t.jaren})`).join(', ')+'.'});
    // vraag bij de meerkeuze: welk tijdvak was het eerst?
    LD['T1.orden'].vraag=v=>'Welk van deze tijdvakken was <b>het eerst</b>?';
  } else {
    L({id:`T${n}.orden`,niv:n,dom:'T',sub:'ordenen',naam:'Gebeurtenissen ordenen op de tijdlijn',uitleg:'Bij ordenen zet je gebeurtenissen van lang geleden naar nu. Weet je de jaartallen niet precies? Kijk dan eerst in welk tijdvak iets hoort.',
      gen:r=>{ const k=n<=4?3:n<=8?4:5; const laatst=r.ja();
        // weekmonitor 29-12: niveau 2-3 kent nog maar 5 of 9 vensters; daar ook tijdvakken ordenen (die kennen ze vanaf niveau 1)
        if(n<=3&&r.ja(.4)){ const s=r.shuffle(TIJDVAKKEN).slice(0,k).sort((a,b)=>a.nr-b.nr).map(t=>({g:`Tijd van ${tvKlein(t)}`,tv:t.nr,tvak:true})); return {s,laatst,tvs:true} }
        const pool=n>=9?CANON:vensterTot(n); let s, p=0; do{ s=r.shuffle(pool).slice(0,k); p++ }while(new Set(s.map(c=>c.j)).size<k||(p<300&&new Set(s.map(c=>c.tv)).size<k)); s.sort((a,b)=>a.j-b.j); return {s,laatst} },
      vraag:v=>v.tvs?`Welk van deze tijdvakken was <b>${v.laatst?'het laatst':'het eerst'}</b>?`:`Welke gebeurtenis was <b>${v.laatst?'het laatst':'het eerst'}</b>?`,
      volg:v=>v.tvs?{vraag:'Zet de tijdvakken in volgorde. Het oudste eerst.',delen:v.s.map(c=>c.g)}:{vraag:'Zet de gebeurtenissen in de goede volgorde: van lang geleden naar nu.',delen:v.s.map(c=>c.g)},
      opties:v=>{ const gi=v.laatst?v.s.length-1:0; return [[v.s[gi].g,true]].concat(v.s.filter((c,i)=>i!==gi).map(c=>[c.g,false,v.tvs?`Dat is tijdvak ${c.tv}. ${v.laatst?'Er is een tijdvak dat later kwam.':'Er is een tijdvak dat eerder kwam.'}`:`Dat was in ${jTekst(c.j)}, in tijdvak ${c.tv}. Kijk eerst in welk tijdvak elke gebeurtenis hoort.`,'volgorde'])) },
      goedUitleg:v=>v.tvs?'De volgorde is: '+v.s.map(c=>{ const t=TV(c.tv); return `${t.nr}. ${t.naam} (${t.jaren})` }).join(', ')+'.':v.s.map(c=>`${c.g} (${jTekst(c.j)})`).join(' → ')+'.'});
  }
  // ---- jaartal → tijdvak ----
  if(n>=2) MC({id:`T${n}.tijdvakjaar`,niv:n,dom:'T',sub:'perioden',naam:'In welk tijdvak valt dit jaar?',flits:true,open:true,
    uitleg:'Elk tijdvak heeft vaste jaren. Tijdvak 1 loopt tot 3000 v.Chr. Tijdvak 2 loopt van 3000 v.Chr. tot 500. Tijdvak 3 is 500–1000 en tijdvak 4 is 1000–1500. Daarna duurt elk tijdvak een eeuw. Zo is 1500–1600 tijdvak 5 en 1600–1700 tijdvak 6. Alleen tijdvak 9 (1900–1950) en tijdvak 10 (1950–nu) zijn anders.',
    maak:r=>{ const max=tvTot(n); let j,t; do{ j = r.ja(.15)&&max>=2 ? -r.int(1,29)*100-r.int(1,99) : r.int(1,2024); t=tvVanJaar(j) }while(t.nr>max||j%50===0);
      return {vraag:`In welk tijdvak valt het jaar <b>${jTekst(j)}</b>?`,openVraag:`In welk tijdvak valt het jaar <b>${jTekst(j)}</b>? <span class="zacht klein">Typ de naam of het nummer van het tijdvak.</span>`,open:tvToon(t.nr),alt:tvAlt(t.nr),goed:tvNaam(t.nr),...FB(TIJDVAKKEN.filter(x=>x.nr!==t.nr&&Math.abs(x.nr-t.nr)<=3),x=>tvNaam(x.nr),x=>`Tijdvak ${x.nr} loopt ${/^tot /.test(x.jaren)?'':'van '}${x.jaren}. Het jaar ${jTekst(j)} ligt ${x.van>j?'eerder':'later'}.`),
        uitleg:`${jTekst(j)} valt in tijdvak ${t.nr} (${t.jaren}). Dat is de tijd van ${tvKlein(t)}.`} },
    koppel:(v,r)=>{ const ts=r.shuffle(TIJDVAKKEN.filter(x=>x.nr<=Math.max(4,tvTot(n))&&x.nr>=2)).slice(0,4);
      return {vraag:'Koppel elk jaartal aan het goede tijdvak.',paren:ts.map(t=>{ const lo=Math.max(t.van,-2900), j=lo+Math.floor((t.tot-lo)*(.2+.6*r.f()))||1; return [jTekst(j),tvNaam(t.nr)] })} } });
  // ---- tijdbegrippen (laag) en perioden (hoog) ----
  if(n<=5) MC({id:`T${n}.begrip`,niv:n,dom:'T',sub:'perioden',naam:'Woorden over tijd',
    uitleg:n<=1?'Een week heeft 7 dagen. Een jaar heeft 12 maanden. Een eeuw is 100 jaar.':n<=2?'Een decennium is 10 jaar. Een eeuw is 100 jaar. Een millennium is 1000 jaar.':'Een decennium is 10 jaar. Een eeuw is 100 jaar. Een millennium is 1000 jaar. v.Chr. betekent voor Christus: vóór het jaar 1 van onze jaartelling.',
    maak:r=>lijstMC(r.pick(TIJDWOORDEN.filter(x=>x.n<=n)).r),
    koppel:(v,r)=>{ const ks=r.shuffle(TIJDWOORDEN.filter(x=>x.n<=n).map(x=>lijstMC(x.r))).slice(0,4); if(ks.length<4) return null; return {vraag:'Koppel elke vraag aan het goede antwoord.',paren:ks.map(q=>[q.vraag,q.goed])} } });
  if(n>=5){
    MC({id:`T${n}.periode`,niv:n,dom:'T',sub:'perioden',naam:'Prehistorie, oudheid, middeleeuwen, vroegmoderne en moderne tijd',
      uitleg:'Historici gebruiken ook vijf grote perioden. De prehistorie is tijdvak 1. De oudheid is tijdvak 2. De middeleeuwen zijn tijdvak 3 en 4. De vroegmoderne tijd is tijdvak 5 tot en met 7. De moderne tijd is tijdvak 8 tot en met 10.',
      maak:r=>{ const t=r.pick(TIJDVAKKEN.filter(x=>x.nr<=tvTot(n))); const P=['prehistorie','oudheid','middeleeuwen','vroegmoderne tijd','moderne tijd'], fbs=Object.fromEntries(P.map(p=>[Cap(p),`De ${p} ${p==='middeleeuwen'?'zijn':'is'} ${PER_TV[p]}.`]));
        return r.ja() ? {vraag:`Bij welke grote periode hoort tijdvak ${t.nr}, de tijd van ${tvKlein(t)}?`,goed:Cap(t.periode),fout:P.filter(p=>p!==t.periode).map(Cap),fbs,uitleg:`Tijdvak ${t.nr} hoort bij de ${t.periode}.`}
          : (()=>{ const vs=vensterTot(n).filter(c=>c.tv<=tvTot(n)), ps=[...new Set(vs.map(c=>TV(c.tv).periode))], kies=r.pick(ps); // eerst een periode, dan een venster: elke periode even vaak het goede antwoord
            const c=r.pick(vs.filter(x=>TV(x.tv).periode===kies)); const p=TV(c.tv).periode, ook=c.nr===2?[]:overlapTv(c).map(k=>TV(k).periode); return {vraag:`In welke grote periode ${c.mv?'horen':'hoort'} <b>${c.zin||mid(c.naam)}</b>?`,goed:Cap(p),fout:P.filter(x=>x!==p&&!ook.includes(x)).map(Cap),fbs,uitleg:`${c.naam} ${c.mv?'horen':'hoort'} bij tijdvak ${c.tv}. Dat valt in de ${p}.`} })() },
      volgMaak:r=>{ const P=['prehistorie','oudheid','middeleeuwen','vroegmoderne tijd','moderne tijd']; const k=r.int(3,4), weg=r.shuffle(P).slice(0,5-k); const s=P.filter(p=>!weg.includes(p));
        return {vraag:'Zet deze grote perioden op de tijdlijn: de oudste bovenaan.',delen:s.map(Cap),uitleg:'Prehistorie → oudheid → middeleeuwen → vroegmoderne tijd → moderne tijd.'} } });
  }
  if(n>=3){
    // ---- rekenen met tijd ----
    MC({id:`T${n}.reken`,niv:n,dom:'T',sub:'rekenen',naam:'Rekenen met jaartallen',open:true,
      uitleg:'Hoeveel jaar tussen twee jaartallen? Trek het kleinste jaartal af van het grootste. Van 1568 tot 1648 is 1648 − 1568 = 80 jaar.',
      maak:r=>{ const pool=(n>=9?CANON:vensterTot(n)).filter(c=>c.j>0); let a,b; do{ [a,b]=r.shuffle(pool).slice(0,2) }while(a.j===b.j); if(a.j>b.j)[a,b]=[b,a];
        const d=b.j-a.j; return {vraag:`${a.g} in ${a.j}. ${b.g} in ${b.j}. <b>Hoeveel jaar</b> zit daartussen?`,goed:`${d} jaar`,fout:[`${d+100} jaar`,`${Math.max(1,d-10)} jaar`,`${d+10} jaar`,`${a.j+b.j} jaar`],
          fbs:Object.assign({[`${a.j+b.j} jaar`]:'Je hebt opgeteld. Trek het kleinste jaartal af van het grootste.'},{[`${d+100} jaar`]:'Honderd jaar te veel: let bij het aftrekken goed op de honderdtallen.',[`${Math.max(1,d-10)} jaar`]:'Te weinig: kijk bij het aftrekken goed naar de tientallen.',[`${d+10} jaar`]:'Tien jaar te veel: kijk bij het aftrekken goed naar de tientallen.'}),
          open:String(d),alt:[`${d} jaar`],uitleg:`${b.j} − ${a.j} = ${d} jaar.`} },
      koppel:(v,r)=>{ const ds=new Set(), paren=[]; let k=0; while(paren.length<4&&k++<50){ const a=r.int(1,19)*100+r.int(0,9)*10, d=r.int(1,30)*5; if(ds.has(d)) continue; ds.add(d); paren.push([`van ${a} tot ${a+d}`,`${d} jaar`]) }
        return {vraag:'Hoeveel jaar zit ertussen? Koppel elk tweetal jaartallen aan het goede aantal jaren.',paren} } });
  }
  if(n>=5){
    MC({id:`T${n}.leeftijd`,niv:n,dom:'T',sub:'rekenen',naam:'Hoe oud werd iemand?',open:true,
      uitleg:'Hoe oud iemand werd, reken je uit met het sterfjaar min het geboortejaar. Was de persoon in dat jaar nog niet jarig? Dan is hij een jaar jonger. Daarom tellen beide antwoorden goed.',
      maak:r=>{ const c=r.pick(vensterTot(n).filter(c=>c.geb&&c.sterf)); const d=c.sterf-c.geb;
        return {vraag:`${c.naam} werd geboren in ${c.geb} en stierf in ${c.sterf}. <b>Hoe oud</b> werd ${c.naam} ongeveer?`,goed:`${d} jaar`,fout:[`${d+10} jaar`,`${Math.max(5,d-10)} jaar`,`${d+20} jaar`,`${d+30} jaar`],
          fbs:Object.fromEntries([d+10,Math.max(5,d-10),d+20,d+30].map(x=>[`${x} jaar`,`${x>d?'Te oud':'Te jong'}. Reken het sterfjaar min het geboortejaar: ${c.sterf} − ${c.geb}.`])),
          open:String(d),alt:[`${d} jaar`,String(d-1),`${d-1} jaar`,`ongeveer ${d} jaar`,`ongeveer ${d}`],uitleg:`${c.sterf} − ${c.geb} = ${d}. ${c.naam} werd ${d} jaar. Of ${d-1}, als de verjaardag dat jaar nog niet was geweest.`} } });
  }
  if(n>=4){
    MC({id:`T${n}.vchr`,niv:n,dom:'T',sub:'eeuwen',naam:'Jaren voor Christus',
      uitleg:'Voor Christus tel je terug. Zo is 500 v.Chr. langer geleden dan 300 v.Chr. Het jaar 450 v.Chr. ligt in de 5e eeuw v.Chr.',
      maak:r=>{ if(r.ja()){ let j; do{ j=-r.int(101,3000) }while(j%100===0); const e=eeuwVan(j);
          return {vraag:`In welke eeuw ligt het jaar <b>${jTekst(j)}</b>?`,goed:`${e}e eeuw v.Chr.`,fout:[`${e}e eeuw na Chr.`,`${e+1}e eeuw v.Chr.`,`${Math.max(1,e-1)===e?e+2:e-1}e eeuw v.Chr.`],
            fbs:{[`${e}e eeuw na Chr.`]:'Let op v.Chr. Dit jaar ligt vóór het jaar 1. Het hoort dus bij een eeuw v.Chr.',[`${e+1}e eeuw v.Chr.`]:'Eén te veel. Ook voor Christus tel je maar één bij de honderdtallen op.',[`${e-1}e eeuw v.Chr.`]:'Eén te weinig. Ook voor Christus tel je één bij de honderdtallen op.',[`${e+2}e eeuw v.Chr.`]:'Te ver. Ook voor Christus tel je maar één bij de honderdtallen op.'},uitleg:`${jTekst(j)} ligt in de ${e}e eeuw v.Chr. Ook voor Christus tel je één bij de honderdtallen op.`} }
        const a=r.int(2,30)*100, b=a+r.int(1,9)*100; const z=[`${b} v.Chr.`,`${a} v.Chr.`,`${r.int(1,9)*100} n.Chr.`,`${a+50} n.Chr.`];
        return {vraag:'Welk jaartal is <b>het langst geleden</b>?',goed:z[0],fout:z.slice(1),fbs:{[z[1]]:`${a} v.Chr. is minder lang geleden dan ${b} v.Chr. Voor Christus: hoe groter het getal, hoe langer geleden.`,[z[2]]:'Jaren na Christus zijn altijd later dan jaren voor Christus.',[z[3]]:'Jaren na Christus zijn altijd later dan jaren voor Christus.'},uitleg:`${b} v.Chr. is het langst geleden. Voor Christus: hoe groter het getal, hoe langer geleden.`} },
      volgMaak:r=>{ const a=r.int(3,30)*100, b=a-r.int(1,2)*100, c=r.int(1,9)*100, d=c+r.int(3,9)*100+50;
        const s=[`${a} v.Chr.`,`${b} v.Chr.`,`${c} n.Chr.`,`${d} n.Chr.`];
        return {vraag:'Zet deze jaartallen op de tijdlijn: het langst geleden bovenaan.',delen:s,uitleg:`${s.join(' → ')}. Voor Christus: hoe groter het getal, hoe langer geleden.`} } });
  }
}
// woorden over tijd: n = vanaf welk niveau
const TIJDWOORDEN = [
 // groep 3: dag, week, maand, jaar, vroeger en nu (keuring 16, 1-1-2027)
 {n:1,r:'Hoeveel dagen heeft een week?|7 dagen|5 dagen§Vijf dagen ga je naar school. Een week heeft er zeven.|10 dagen§Zoveel zijn het er niet. Een week heeft zeven dagen.|30 dagen§Dat is ongeveer een maand.|uitleg:Een week heeft zeven dagen.'},
 {n:1,r:'Hoeveel maanden heeft een jaar?|12 maanden|7 maanden§Zeven is het aantal dagen in een week.|10 maanden§Het zijn er meer. Een jaar heeft twaalf maanden.|100 maanden§Zoveel zijn het er niet. Een jaar heeft twaalf maanden.|uitleg:Een jaar heeft twaalf maanden.'},
 {n:1,r:'Wat betekent vroeger?|Lang geleden|Morgen, na vandaag§Morgen is later. Vroeger is lang geleden.|Vandaag, op dit moment§Dat is nu. Vroeger is lang geleden.|Volgend jaar§Dat komt nog. Vroeger is al voorbij.|uitleg:Vroeger is lang geleden. Nu is vandaag.'},
 {n:1,r:'Wie is het oudst?|Een opa|Een baby§Een baby is pas net geboren.|Een kleuter§Een kleuter is nog maar vier of vijf jaar.|Een kind uit groep 3§Dat kind is ongeveer zes jaar.|uitleg:Een opa is al lang geleden geboren.'},
 {n:1,r:'Hoeveel jaar is een eeuw?|100 jaar|10 jaar§Tien jaar is veel korter dan een eeuw.|1000 jaar§Dat is heel lang: tien eeuwen.|50 jaar§Dat is een halve eeuw.|uitleg:Een eeuw is honderd jaar.'},
 {n:2,r:'Hoeveel jaar is een decennium?|10 jaar|100 jaar§Honderd jaar is een eeuw.|1000 jaar§Duizend jaar is een millennium.|12 jaar§Een decennium is tien jaar, zoals de jaren zestig (1960–1969).|uitleg:Een decennium is tien jaar, bijvoorbeeld de jaren zestig.'},
 {n:2,r:'Hoeveel jaar is een millennium?|1000 jaar|100 jaar§Honderd jaar is een eeuw.|10 jaar§Tien jaar is een decennium.|10.000 jaar§Te veel: een millennium is tien eeuwen.|uitleg:Een millennium is duizend jaar.'},
 {n:3,r:'Wat betekent v.Chr.?|Voor Christus: voor het jaar 1|Van Christus: in het jaar 1§v.Chr. betekent voor Christus, niet van Christus.|Vandaag: dit jaar§Jaren v.Chr. zijn juist heel lang geleden.|Voorgaande eeuw§v.Chr. gaat over alle jaren vóór het jaar 1.|uitleg:v.Chr. betekent voor Christus: de jaren vóór het begin van onze jaartelling.'},
 {n:1,r:'Wat is een tijdlijn?|Een lijn met gebeurtenissen op volgorde van tijd|Een klok die precies laat zien hoe laat het is§Een klok meet uren en minuten. Een tijdlijn laat jaren en gebeurtenissen zien.|Een lijst met de namen van alle koningen§Op een tijdlijn staan allerlei gebeurtenissen, niet alleen koningen.|Een kaart met de grenzen van een land§Een kaart gaat over plaatsen. Een tijdlijn gaat over tijd.|uitleg:Op een tijdlijn zet je gebeurtenissen van lang geleden naar nu.'},
 {n:2,r:'Wat is de prehistorie?|De tijd waarin mensen nog niet konden schrijven|De tijd waarin de Romeinen hier woonden§De Romeinen konden al schrijven. Dat is de oudheid, na de prehistorie.|De tijd van de ridders en de kastelen§Ridders en kastelen horen bij de middeleeuwen.|De tijd van de eerste computers§Computers horen bij tijdvak 10, het laatste tijdvak.|uitleg:Prehistorie is de tijd vóór het schrift. We weten er alleen iets van door vondsten in de grond.'},
 {n:2,r:'Hoeveel tijdvakken zijn er?|10|5§Vijf is het aantal grote perioden, zoals oudheid en middeleeuwen. Tijdvakken zijn er tien.|12§Er zijn tien tijdvakken. Twaalf is het aantal niveaus in deze app.|20§Zoveel zijn het er niet: er zijn tien tijdvakken.|uitleg:Er zijn tien tijdvakken, van jagers en boeren tot televisie en computer.'},
 {n:2,r:'Wat is een generatie?|Ongeveer 25 tot 30 jaar: van ouder tot kind|Precies 100 jaar: zo lang als een eeuw§In honderd jaar passen ongeveer vier generaties.|Eén jaar: van verjaardag tot verjaardag§Een generatie is veel langer: de tijd van ouder tot kind.|Ongeveer 10 jaar: zo lang als een decennium§Op je tiende heb je nog geen kinderen. Een generatie is zo\'n 25 tot 30 jaar.|uitleg:Een generatie is ongeveer 25 tot 30 jaar: van ouder tot kind.'},
 {n:2,r:'Wat is een archeoloog?|Iemand die resten van vroeger opgraaft en onderzoekt|Iemand die boeken schrijft over de toekomst§Een archeoloog onderzoekt juist het verleden.|Iemand die oude kastelen opnieuw opbouwt§Een archeoloog graaft resten op en onderzoekt ze, maar bouwt niets na.|Iemand die oude munten verzamelt en verkoopt§Een archeoloog verkoopt vondsten niet, maar onderzoekt ze.|uitleg:Archeologen graven voorwerpen en resten van vroeger op en onderzoeken die.'},
 {n:3,r:'Met welk jaar begint onze jaartelling?|Met het jaar 1: de geboorte van Christus, zoals men vroeger rekende|Met het jaar 0: het jaar waarin Christus werd geboren§Een jaar 0 bestaat niet. Na 1 v.Chr. komt meteen het jaar 1.|Met het jaar waarin de eerste koning van Nederland begon§Nederland kreeg pas na 1800 een koning, lang na het jaar 1.|Met het jaar waarin de eerste hunebedden werden gebouwd§De hunebedden zijn ruim 3000 jaar vóór het jaar 1 gebouwd.|uitleg:Onze jaartelling begint met het jaar 1. Een jaar 0 bestaat niet.'},
 {n:3,r:'Wat zijn de jaren zestig?|De jaren 1960 tot en met 1969|De 60e eeuw§Die bestaat nog lang niet: wij leven in de 21e eeuw.|De jaren 1600 tot en met 1699§Dat zijn de jaren zestienhonderd, ongeveer de 17e eeuw.|60 jaar geleden§De jaren zestig zijn een vast decennium: 1960 tot en met 1969.|uitleg:De jaren zestig zijn de jaren 1960–1969.'},
 {n:4,r:'Is 300 v.Chr. eerder of later dan 200 v.Chr.?|Eerder|Later§Voor Christus tel je terug: een groter getal is langer geleden.|Hetzelfde jaar§300 en 200 zijn verschillende jaren.|Dat kun je niet zeggen§Dat kun je wel: voor Christus is een groter getal langer geleden.|uitleg:Voor Christus tel je terug naar het jaar 1. 300 v.Chr. ligt verder weg dan 200 v.Chr., dus eerder.'},
 {n:4,r:'Wat is een tijdgenoot?|Iemand die in dezelfde tijd leefde|Iemand die precies even oud is als jij§Tijdgenoten leefden in dezelfde tijd, maar hoeven niet even oud te zijn.|Een klok die de tijd van vroeger laat zien§Een tijdgenoot is een mens, geen klok.|Een historicus die nu over vroeger schrijft§Een historicus van nu leefde niet in de tijd waarover hij schrijft.|uitleg:Tijdgenoten leefden in dezelfde tijd. Rembrandt en Michiel de Ruyter waren tijdgenoten.'},
 {n:5,r:'Wat is een anachronisme?|Iets wat niet in die tijd past, zoals een ridder met een horloge|Een heel oude kaart waarop een land anders getekend is§Een oude kaart past juist wel bij zijn eigen tijd.|Een tijdvak waarin veel verschillende dingen gebeurden§Een anachronisme is één ding op de verkeerde plek in de tijd, geen tijdvak.|Een jaartal van vóór het begin van onze jaartelling§Dat is een jaartal voor Christus, geen anachronisme.|uitleg:Een anachronisme is iets wat in de verkeerde tijd is geplaatst.'}
];
