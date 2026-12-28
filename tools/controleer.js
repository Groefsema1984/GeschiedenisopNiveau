// Geschiedenis op Niveau © 2026 Op Niveau. Controleert alle leerdoelen: per leerdoel en per vraagvorm 300 opgaven maken en nagaan
// of alles klopt (geen lege of dubbele opties, precies één goed antwoord, saboteur met echte fout, enzovoort).
// Gebruik: node tools/controleer.js   (stopt met exitcode 1 bij een fout)
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=path.join(__dirname,'..','src');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,isFinite,isNaN,parseFloat,parseInt,setTimeout:()=>{},setInterval:()=>{},clearTimeout:()=>{},
  window:{addEventListener(){}},document:{addEventListener(){},visibilityState:'visible'},localStorage:{getItem(){return null},setItem(){},removeItem(){}},melding(){},navigator:{}};
vm.createContext(ctx);
const files=['core.js','vraag.js','adaptief.js'].map(f=>path.join(src,f)).concat(fs.readdirSync(path.join(src,'inhoud')).filter(f=>/\.js$/.test(f)).sort().map(f=>path.join(src,'inhoud',f)));
vm.runInContext(files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;globalThis.LDS=LDS;globalThis.maakItem=maakItem;globalThis.vormen=vormen;globalThis.SUBDOMEINEN=SUBDOMEINEN;globalThis.LD=LD;globalThis.NIVEAUS=NIVEAUS;globalThis.DOMEINEN=DOMEINEN;globalThis.normTekst=normTekst;globalThis.TEKSTEN=TEKSTEN;globalThis.REGIO_LDS=typeof REGIO_LDS!=="undefined"?REGIO_LDS:[];',ctx,{filename:'alles.js'});
const {LDS,maakItem,vormen,SUBDOMEINEN,LD,NIVEAUS,DOMEINEN,normTekst,TEKSTEN,REGIO_LDS}=ctx; let fouten=0, waarsch=0; const meld=(ld,m)=>{ if(fouten<80) console.log('✗',ld.id,m); fouten++ };
const tekst=s=>String(s).replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/g,'x');
const N=+process.env.N||300; const vormTel={ok:[],een:[]};
for(const ld of LDS.concat(REGIO_LDS)){   // ook Mijn regio (niet in LDS)
  if(!SUBDOMEINEN[ld.dom]||!SUBDOMEINEN[ld.dom].some(s=>s.id===ld.sub)) meld(ld,'onbekend subdomein '+ld.sub);
  if(!(ld.niv>=1&&ld.niv<=12)) meld(ld,'niveau '+ld.niv);
  if(!ld.opties&&!ld.antw) meld(ld,'geen meerkeuze en geen open vorm (instaptoets en toets hebben er één nodig)');
  if(typeof ld.uitleg!=='string'||!ld.uitleg) meld(ld,'geen uitleg (tekst)');
  (ld.verwar||[]).forEach(id=>{ if(!LD[id]) meld(ld,'verwar naar onbekend leerdoel '+id) });
  const vs=[...new Set(vormen(ld).concat(ld.stappen?['faded1','faded2']:[]))];
  let gezien=new Set(); const echteVormen=new Set();
  for(let s=1;s<=N;s++){
    for(const gevraagd of vs){
      let it; try{ it=maakItem(ld.id,{seed:s*7919+13,vorm:gevraagd,trede:gevraagd==='faded1'?1:gevraagd==='faded2'?2:3}) }catch(e){ meld(ld,gevraagd+' seed '+s+': '+e.message); break }
      const vorm=it.vorm; echteVormen.add(vorm);
      const alles=[it.vraag,it.tekst,(it.opties||[]).map(o=>o.t).join(' ')].join(' ');
      if(/undefined|NaN|\[object|null|§/.test(tekst(alles))){ meld(ld,vorm+': tekst bevat undefined/null: '+tekst(it.vraag).slice(0,140)); break }
      if(vorm==='open'){ if(typeof it.antw!=='string'||!it.antw.trim()){ meld(ld,'open: geen antwoord'); break }
        const fl=(ld.fouten?ld.fouten(it.v):[]); if(fl.some(f=>normTekst(f[0],ld)===normTekst(it.antw,ld))){ meld(ld,'een "fout" antwoord is gelijk aan het goede: '+it.antw); break } }
      if(vorm==='mc'){ if(it.opties.length<3){ meld(ld,'mc heeft maar '+it.opties.length+' opties: '+tekst(it.vraag).slice(0,100)); break }
        const t=it.opties.map(o=>tekst(o.t).trim()); // hoofdletters tellen mee (leestekenvragen) if(new Set(t).size!==t.length){ meld(ld,'dubbele mc-opties: '+t.join(' | ')); break }
        if(t.some(x=>!x)){ meld(ld,'lege mc-optie'); break }
        if(t.some(x=>x.includes('§'))){ meld(ld,'§ in een optie (feedback op de verkeerde plek): '+t.join(' | ')); break }
        if(it.opties.filter(o=>o.goed).length!==1){ meld(ld,'mc niet precies 1 goed'); break }
        gezien.add(tekst(it.vraag)+'|'+t.sort().join('|')) }
      if(vorm==='faded1'||vorm==='faded2'){ if(it.stappen.some(x=>/undefined|NaN/.test(tekst(x[0])))){ meld(ld,'staptekst'); break }
        if(vorm==='faded2'&&it.leeg==null){ meld(ld,'geen lege stap'); break }
        if(vorm==='faded1'&&(!it.check||it.check.opties.length<2)){ meld(ld,'geen checkvraag'); break } }
      if(vorm==='sab'){ const sb=it.sab; if(!(sb.fout>=0&&sb.fout<sb.stappen.length)){ meld(ld,'sab zonder fout: '+sb.stappen.join(' / ')); break }
        if(!String(sb.juist).trim()){ meld(ld,'sab zonder verbetering'); break }
        if(sb.stappen.length<3||sb.stappen.length>7){ meld(ld,'sab aantal zinnen '+sb.stappen.length); break } }
      if(vorm==='tik'){ const t=it.tik; if(!t.goed.length||t.goed.some(i=>i<0||i>=t.woorden.length)){ meld(ld,'tik zonder doelwoord: '+t.woorden.join(' ')); break }
        if(t.goed.length===t.woorden.length){ meld(ld,'tik: alle woorden zijn goed'); break } }
      if(vorm==='plaats'){ const o=it.opties; if(o.length<4||o.filter(x=>x.goed).length!==1||o.some(x=>!x.goed&&!x.fb)||/undefined|null/.test(o.map(x=>x.t).join(' '))){ meld(ld,'plaats: tijdvakken kloppen niet'); break } }
      if(vorm==='volgorde'){ if(it.stappen.length<3){ meld(ld,'volgorde met < 3 delen'); break }
        const d=it.stappen.map(x=>tekst(x[0]).trim()); if(new Set(d).size!==d.length){ meld(ld,'volgorde met dubbele delen: '+d.join(' | ')); break } }
      if(vorm==='twee'){ const t=it.twee; if(!t||t.delen.length!==2){ meld(ld,'twee zonder twee delen'); break }
        for(const d of t.delen){ const o=d.opties.map(x=>tekst(x.t).trim()); if(o.length<3||new Set(o).size!==o.length||d.opties.filter(x=>x.goed).length!==1||/undefined|null/.test(o.join(' ')+d.vraag)){ meld(ld,'twee: opties kloppen niet: '+o.join(' | ')); break } } }
      if(vorm==='sab'&&it.sab.stappen.some(x=>/undefined|null/.test(x))){ meld(ld,'sab met undefined'); break }
      if(vorm==='koppel'){ const l=it.paren.map(p=>p[0]),r=it.paren.map(p=>p[1]); if(new Set(l).size!==l.length||new Set(r).size!==r.length){ meld(ld,'koppel niet uniek '+JSON.stringify(it.paren)); break } }
    }
  }
  vormTel[echteVormen.size>=2?'ok':'een'].push(ld.id);
  if(ld.opties&&!ld.plaats&&gezien.size<4){ console.log('⚠',ld.id,'weinig verschillende meerkeuzevragen ('+gezien.size+')'); waarsch++ }
}
// dekking: elk niveau elk domein minstens 3 leerdoelen (anders toets en instaptoets te eentonig)
const tel={}; LDS.forEach(l=>{ const k=l.niv+'.'+l.dom; tel[k]=(tel[k]||0)+1 });
for(let n=1;n<=NIVEAUS.length;n++) for(const d of DOMEINEN.map(x=>x.id)){ const k=tel[n+'.'+d]||0; if(k<1){ console.log('✗ Niveau '+n+' '+d+': geen leerdoelen'); fouten++ } else if(k<3){ console.log('⚠ Niveau '+n+' '+d+': '+k+' leerdoelen'); waarsch++ } }
const perNiv=NIVEAUS.map(x=>LDS.filter(l=>l.niv===x.n).length).join(' · ');
if(vormTel.een.length){ console.log('✗ leerdoelen met maar één vraagvorm: '+vormTel.een.join(', ')); fouten++ }
console.log(LDS.length+' leerdoelen ('+perNiv+') + '+REGIO_LDS.length+' regioleerdoelen, '+TEKSTEN.length+' leesteksten gecontroleerd: '+fouten+' fouten, '+waarsch+' waarschuwingen');
// ronde 28-12: bij een bron met één jaartal moet het tijdvak van de vraag "Uit welk tijdvak komt deze bron?" kloppen met dat jaartal
{ const lijst=vm.runInContext('(typeof PM!=="undefined"?PM:[]).concat(typeof PI!=="undefined"?PI:[])',ctx), TV=vm.runInContext('TIJDVAKKEN',ctx);
  let n=0; for(const q of lijst){ if(!q.tv) continue; const j=[...new Set((String(q.bron||'').match(/\b1[0-9]{3}\b/g)||[]))]; if(j.length!==1) continue; n++;
    const t=TV.find(x=>x.nr===q.tv), y=+j[0]; if(!(y>=t.van&&y<=t.tot)){ console.log(`✗ bron "${String(q.bron).slice(0,50)}" (${y}) staat bij tijdvak ${q.tv} (${t.van}-${t.tot})`); fouten++ } }
  console.log(`bronjaartallen: ${n} bronnen met één jaartal nagekeken tegen hun tijdvak`) }
process.exit(fouten?1:0);
