// ===== Mijn regio: leerdoelen bij de uitgewerkte vensters van een regiocanon =====
// Eén leerdoel per uitgewerkt venster (id G.<canon>.<nr>). Deze leerdoelen staan in LD (zodat oefenen, foutenbank en
// herhalen werken), maar NIET in LDS: ze tellen niet mee voor de domeinen, de niveautoets en de instaptoets, want niet
// elke school heeft dezelfde regio. Oefenen gaat via de modus 'regio' (adaptief.js).
const REGIO_LDS = [];
DOM.G = {id:'G',naam:'Mijn regio',kort:'Regio',k:'#0f8a7e',ic:'📍'};
// aantal uitgewerkte vensters, ook als het regiobestand nog niet geladen is (REGIO_LAAD komt uit src/build.py)
// de korte naam staat al in de bundel, zodat knoppen kloppen voordat het regiobestand er is
if(typeof REGIO_LAAD!=='undefined') Object.keys(REGIO_LAAD).forEach(id=>{ if(REGIO[id]&&!REGIO[id].kort&&REGIO_LAAD[id][2]) REGIO[id].kort=REGIO_LAAD[id][2] });
const regioN = r => r.uitgewerkt.length||((typeof REGIO_LAAD!=='undefined'&&REGIO_LAAD[r.id])||[])[1]||0;
SUBDOMEINEN.G = REGIOS.filter(r=>regioN(r)).map(r=>({id:r.id,naam:r.naam}));
const regioLdId = (r,nr) => `G.${r.id.split('/')[1]}.${nr}`;
// jaartal als tekst: negatieve jaren zijn jaren voor Christus (prehistorie)
const jaarTekst = j => j<0?`${-j} voor Christus`:String(j);
const uitDe = naam => /^De /.test(naam) ? esc(naam) : `de ${esc(naam)}`;
const regioVan = id => REGIOS.find(r=>r.uitgewerkt.length&&r.id.split('/')[1]===String(id).split('.')[1]);
function regioVensterLD(r,c){
  const extra=c.vragen.map(lijstMC), t=TV(c.tv);
  const anderen=()=>r.uitgewerkt.filter(x=>x.nr!==c.nr);
  const ld=MC({id:regioLdId(r,c.nr),niv:5,dom:'G',sub:r.id,tv:c.tv,regio:r.id,venster:c.nr,naam:`${r.naam}: ${c.titel}`,open:true,
    uitleg:c.les.oud,
    maak:rr=>{
      const soorten=['hints','kern',...(c.j>0?['jaar']:[]),'tijdvak','open','extra','extra','extra','extra'];
      const s=rr.pick(soorten), a=anderen();
      if(s==='hints') return {vraag:`<b>Over welk venster uit ${uitDe(r.naam)} gaat dit?</b>${hintBlok(c.hints)}`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`Het gaat over het venster ${c.titel} (${c.periode}): ${c.kern}.`};
      if(s==='kern') return {vraag:`Welk venster uit ${uitDe(r.naam)} gaat hierover?<br><i>${Cap(c.kern)}.</i>`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`${c.titel}: ${c.kern}.`};
      if(s==='jaar') return {vraag:`In welk jaar gebeurde dit?<br><i>${c.g}.</i>`,openVraag:`In welk jaar gebeurde dit? Typ het jaartal.<br><i>${c.g}.</i>`,open:String(c.j),alt:[],goed:String(c.j),fout:a.filter(x=>x.j>0).map(x=>String(x.j)).filter(x=>x!==String(c.j)),uitleg:`${c.g} in ${c.j}.`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>`,openVraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${jaarTekst(c.j)}).</i>${TYP_TV}`,open:t.naam,alt:tvAlt(c.tv),goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr)),uitleg:`${Cap(jaarTekst(c.j))} valt in tijdvak ${c.tv}, de tijd van ${tvKlein(t)} (${t.jaren}).`};
      if(s==='open'){ const [vraag,goed,...alt]=c.open; return {vraag,openVraag:vraag,open:goed,alt,goed,fout:a.map(x=>x.open[1]).filter(x=>x.toLowerCase()!==goed.toLowerCase()),uitleg:`Het goede antwoord is: ${goed}. ${c.titel}: ${c.kern}.`} }
      const q=rr.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||`${c.titel}: ${c.kern}.`});
    },
    volgMaak:rr=>{ const s=rr.shuffle(anderen().filter(x=>Math.abs(x.j-c.j)>=25)).slice(0,2).concat([c]).sort((a,b)=>a.j-b.j); if(s.length<3) return null;
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:s.map(x=>x.g+'.'),uitleg:s.map(x=>`${jaarTekst(x.j)}: ${x.g}`).join(' · ')} },
    sabMaak:rr=>{ if(c.j<=0) return null; const o=rr.pick(anderen().filter(x=>x.j>0&&Math.abs(x.j-c.j)>=50)); if(!o) return null;
      const goedZ=[`${c.titel}: ${c.kern}.`,`Je kunt het zien bij: ${c.plek.naam}.`], pos=rr.int(0,2), z=goedZ.slice(); z.splice(pos,0,`${c.g} in ${o.j}.`);
      return {intro:`Drie zinnen over het venster <b>${esc(c.titel)}</b>.`,stappen:z,fout:pos,vraag:'Welk jaartal moet het zijn? Typ het jaartal.',juist:String(c.j),alt:[],uitleg:`${c.g} in ${c.j}, niet in ${o.j}.`} },
    koppel:(v,rr)=>{ const ks=rr.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk venster aan de plek waar je het in het echt kunt zien.',paren:rr.shuffle(ks).map(x=>[x.titel,x.plek.naam])} }
  });
  const i=LDS.indexOf(ld); if(i>=0) LDS.splice(i,1);   // niet in LDS: telt niet mee voor domeinen en toetsen
  REGIO_LDS.push(ld); return ld;
}
REGIOS.forEach(r=>r.uitgewerkt.forEach(c=>regioVensterLD(r,c)));
