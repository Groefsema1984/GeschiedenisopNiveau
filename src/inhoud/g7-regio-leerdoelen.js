// ===== Mijn regio: leerdoelen bij de uitgewerkte vensters van een regiocanon =====
// Eén leerdoel per uitgewerkt venster (id G.<canon>.<nr>). Deze leerdoelen staan in LD (zodat oefenen, foutenbank en
// herhalen werken), maar NIET in LDS: ze tellen niet mee voor de domeinen, de niveautoets en de instaptoets, want niet
// elke school heeft dezelfde regio. Oefenen gaat via de modus 'regio' (adaptief.js).
const REGIO_LDS = [];
DOM.G = {id:'G',naam:'Mijn regio',kort:'Regio',k:'#0f8a7e',ic:'📍'};
SUBDOMEINEN.G = REGIOS.filter(r=>r.uitgewerkt.length).map(r=>({id:r.id,naam:r.naam}));
const regioLdId = (r,nr) => `G.${r.id.split('/')[1]}.${nr}`;
// jaartal als tekst: negatieve jaren zijn jaren voor Christus (prehistorie)
const jaarTekst = j => j<0?`${-j} voor Christus`:String(j);
const uitDe = naam => /^De /.test(naam) ? esc(naam) : `de ${esc(naam)}`;
const regioVan = id => REGIOS.find(r=>r.uitgewerkt.length&&r.id.split('/')[1]===String(id).split('.')[1]);
// Is het jaartal van een venster een echt jaartal, of een jaar dat voor een hele periode staat (bijvoorbeeld 1600 voor
// "rond 1600" of 100 voor de Romeinse tijd)? Alleen bij een echt jaartal vragen we "In welk jaar gebeurde dit?".
function regioJaarExact(c){ if(!(c.j>0)) return false; const p=String(c.periode||'').trim();
  if(/ca\.|circa|eeuw|rond|ongeveer|v\.\s?Chr/i.test(p)) return false;
  const m=p.match(/^(?:in |sinds |vanaf |na )?(\d{3,4})(?:\s*[–—-]\s*(?:\d{2,4}|nu|heden))?$/i);
  if(m&&+m[1]===c.j) return c.j%50!==0;
  // periode noemt een ander jaar: alleen een jaartalvraag als het jaartal ook echt in de les staat
  // en het jaartal moet binnen de periode vallen (bij één los jaar in de periode: dat jaar zelf)
  const pj=(p.match(/\d{3,4}/g)||[]).map(Number), open=/nu|heden|vanaf|sinds|na /i.test(p);
  if(pj.length===1&&!open) return false;
  if(pj.length&&(c.j<Math.min(...pj)||(!open&&c.j>Math.max(...pj)))) return false;
  return c.j%10!==0 && !!regioJaarZin(c) }
// Valt het jaartal niet samen met het begin van de periode, dan vragen we naar de zin uit de les waarin het jaartal staat.
// De kop (c.g) gaat dan vaak over de hele periode en niet over dat ene jaar.
function regioJaarZin(c){ const p=String(c.periode||'').match(/\d{3,4}/); if(p&&+p[0]===c.j) return null;
  const re=new RegExp('(^|[^0-9])'+c.j+'([^0-9]|$)');
  for(const t of [c.les&&c.les.jong,c.les&&c.les.oud]){ const z=String(t||'').split(/(?<=[.!?])\s+/).find(x=>re.test(x)); if(z) return z }
  return null }
// foute jaartallen: jaartallen van andere vensters die niet te ver weg liggen, aangevuld met jaren in de buurt
function regioJaarFout(c,a,z,rr){ const mag=x=>x>0&&x<=2025&&Math.abs(x-c.j)>=5&&!(z&&z.includes(String(x)));
  const f=[...new Set(a.map(x=>x.j).filter(x=>mag(x)&&Math.abs(x-c.j)<=300))];
  for(const d of rr.shuffle([-62,-41,-27,-14,-8,9,16,23,38,55])){ if(f.length>=6) break; const x=c.j+d; if(mag(x)&&!f.includes(x)) f.push(x) }
  return f.map(String) }
const regioJaarWeg = (z,j,door) => z.replace(new RegExp('(^|[^0-9])'+j+'(?=[^0-9]|$)'),(m,a)=>a+door);
// wanneer: het echte jaartal, of anders de periode zoals de canon die noemt
const regioJaarVast = c => regioJaarExact(c)&&!regioJaarZin(c);
const regioWanneer = c => regioJaarVast(c) ? jaarTekst(c.j) : String(c.periode||jaarTekst(c.j)).replace(/\b(?:na|n\.)\s*Chr\./g,'n.Chr.').replace(/\b(?:voor|v\.)\s*Chr\./g,'v.Chr.');
function regioVensterLD(r,c){
  const extra=c.vragen.map(lijstMC), t=TV(c.tv);
  const anderen=()=>r.uitgewerkt.filter(x=>x.nr!==c.nr);
  const ld=MC({id:regioLdId(r,c.nr),niv:5,dom:'G',sub:r.id,tv:c.tv,regio:r.id,venster:c.nr,naam:`${r.naam}: ${c.titel}`,open:true,
    uitleg:c.les.oud,
    maak:rr=>{
      const exact=regioJaarExact(c), pj=(String(c.periode||'').match(/\d{3,4}/g)||[]).map(Number).filter(x=>!/v\.\s?Chr/i.test(c.periode));
      const tvKlopt=tvVanJaar(c.j).nr===c.tv&&(regioJaarVast(c)||(pj.length>0&&pj.every(x=>tvVanJaar(x).nr===c.tv)));   // jaar op de grens van twee tijdvakken: geen tijdvakvraag
      const soorten=['hints','kern',...(exact?['jaar']:[]),...(tvKlopt?['tijdvak']:[]),'open','extra','extra','extra','extra'];
      const s=rr.pick(soorten), a=anderen();
      if(s==='hints') return {vraag:`<b>Over welk venster uit ${uitDe(r.naam)} gaat dit?</b>${hintBlok(c.hints)}`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`Het gaat over het venster ${c.titel} (${c.periode}): ${c.kern}.`};
      if(s==='kern') return {vraag:`Welk venster uit ${uitDe(r.naam)} gaat hierover?<br><i>${Cap(c.kern)}.</i>`,goed:c.titel,fout:a.map(x=>x.titel),uitleg:`${c.titel}: ${c.kern}.`};
      if(s==='jaar'){ const z=regioJaarZin(c), wat=z?`${c.g}: ${regioJaarWeg(z,c.j,'…')}`:`${c.g}.`, fout=regioJaarFout(c,a,z,rr);
        return {vraag:`In welk jaar gebeurde dit?<br><i>${wat}</i>`,openVraag:`In welk jaar gebeurde dit? Typ het jaartal.<br><i>${wat}</i>`,open:String(c.j),alt:[],goed:String(c.j),fout,uitleg:z?`${c.g}: ${z}`:`${c.g} in ${c.j}.`} }
      if(s==='tijdvak') return {vraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${regioWanneer(c)}).</i>`,openVraag:`In welk tijdvak hoort dit?<br><i>${c.g} (${regioWanneer(c)}).</i>${TYP_TV}`,open:t.naam,alt:tvAlt(c.tv),goed:tvNaam(c.tv),fout:buren(c.tv).map(x=>tvNaam(x.nr)),uitleg:`${Cap(regioWanneer(c))} valt in tijdvak ${c.tv}, de tijd van ${tvKlein(t)} (${t.jaren}).`};
      if(s==='open'){ const [vraag,goed,...alt]=c.open; return {vraag,openVraag:vraag,open:goed,alt,goed,fout:a.map(x=>x.open[1]).filter(x=>x.toLowerCase()!==goed.toLowerCase()),uitleg:`Het goede antwoord is: ${goed}. ${c.titel}: ${c.kern}.`} }
      const q=rr.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||`${c.titel}: ${c.kern}.`});
    },
    volgMaak:rr=>{ const s=rr.shuffle(anderen().filter(x=>Math.abs(x.j-c.j)>=(regioJaarVast(c)&&regioJaarVast(x)?25:100))).slice(0,2).concat([c]).sort((a,b)=>a.j-b.j); if(s.length<3) return null;
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:s.map(x=>x.g+'.'),uitleg:s.map(x=>`${regioWanneer(x)}: ${x.g}`).join(' · ')} },
    sabMaak:rr=>{ if(!regioJaarExact(c)) return null; const o=rr.pick(anderen().filter(x=>x.j>0&&Math.abs(x.j-c.j)>=50)); if(!o) return null;
      const jz=regioJaarZin(c); if(jz&&jz.includes(String(o.j))) return null;
      const goedZ=[`${c.titel}: ${c.kern}.`,`Je kunt het zien bij: ${c.plek.naam}.`], pos=rr.int(0,2), z=goedZ.slice(); z.splice(pos,0,jz?regioJaarWeg(jz,c.j,o.j):`${c.g} in ${o.j}.`);
      return {intro:`Drie zinnen over het venster <b>${esc(c.titel)}</b>. Eén zin klopt niet.`,stappen:z,fout:pos,vraag:'Welk jaartal moet het zijn? Typ het jaartal.',juist:String(c.j),alt:[],uitleg:jz?`Het goede jaartal is ${c.j}: ${jz}`:`${c.g} in ${c.j}, niet in ${o.j}.`} },
    koppel:(v,rr)=>{ const ks=rr.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk venster aan de plek waar je het in het echt kunt zien.',paren:rr.shuffle(ks).map(x=>[x.titel,x.plek.naam])} }
  });
  const i=LDS.indexOf(ld); if(i>=0) LDS.splice(i,1);   // niet in LDS: telt niet mee voor domeinen en toetsen
  REGIO_LDS.push(ld); return ld;
}
REGIOS.forEach(r=>r.uitgewerkt.forEach(c=>regioVensterLD(r,c)));
