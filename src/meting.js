// ===== Effectmeting: voormeting en nameting (zelfde opgavesoorten, andere opgaven) met rapportage =====
// De voormeting legt vast welke leerdoelen en welk niveau gemeten zijn; de nameting gebruikt precies dezelfde leerdoelen,
// met nieuwe opgaven. Zo zijn de twee metingen vergelijkbaar. Geen feedback tijdens de meting, wel een tijdslimiet.
const METING = {n:20, min:30, minDagen:28};
const metingStaat = () => S.meting||{};
// kwaliteitscontrole 1-1 en keuring 16: nooit drie meerkeuzevragen op rij, maar wel precies dezelfde vragen en leerdoelen
// (geenDrieMc kan een vraag vervangen door een ander leerdoel; dan zijn voor- en nameting niet meer vergelijkbaar). Alleen de volgorde wisselt.
function metingVolgorde(items){ const mc=items.filter(x=>x.vorm==='mc'), ander=items.filter(x=>x.vorm!=='mc'), uit=[];
  while(mc.length||ander.length){ const twee=uit.length>=2&&uit[uit.length-1].vorm==='mc'&&uit[uit.length-2].vorm==='mc';
    if(ander.length&&(twee||!mc.length||ander.length*2>=mc.length)) uit.push(ander.shift()); else uit.push(mc.shift()) }
  return uit }
// Items van de meting: per leerdoel open of mc (vaste vorm). Te veel mc voor de grens van 2 op rij (mc > 2 x (niet-mc + 1)),
// dan wordt een mc-vraag een andere vorm van hetzelfde leerdoel (zoals Economie): op niveau 1-2 eerst een tik-, sleep- of
// volgordevorm, anders de open vorm. De nameting krijgt per leerdoel dezelfde vorm als de voormeting (vormen), zodat
// de twee metingen te vergelijken zijn. Leerdoelen blijven precies gelijk (keuring 16, 1-1-2027).
const METING_TIK = ['koppel','volgorde','tik','twee','plaats'];
function metingAnder(ld){ const l=LD[ld]; if(l.niv<=2){ const v=nietMcVormen(l).find(x=>METING_TIK.includes(x)); if(v) return v } return l.antw?'open':null }
function metingItems(lds,vormen){
  const gezien=new Set();
  const items=lds.map((id,k)=>uniekItem(()=>{ if(vormen&&vormen[k]) for(let t=0;t<10;t++){ const x=maakItem(id,{trede:3,vorm:vormen[k],bron:'toets'}); if(x&&x.vorm===vormen[k]) return x }
    let it=maakItem(id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron:'toets'}); return it },gezien));
  // groep 3-4: een typvraag is veel zwaarder; waar het leerdoel een tik-, sleep- of volgordevorm heeft, die gebruiken
  if(!vormen) items.forEach((x,i)=>{ if(x.vorm!=='open'||LD[x.ld].niv>2) return; const v=nietMcVormen(LD[x.ld]).find(y=>METING_TIK.includes(y)); if(!v) return;
    const o=maakItem(x.ld,{trede:3,vorm:v,bron:'toets'}); if(o&&o.vorm===v) items[i]=o });
  if(!vormen){ const telMc=()=>items.filter(x=>x.vorm==='mc').length;
    for(let i=0;i<items.length&&telMc()>2*(items.length-telMc()+1);i++){ const x=items[i]; if(x.vorm!=='mc') continue; const v=metingAnder(x.ld); if(!v) continue;
      const o=maakItem(x.ld,{trede:3,vorm:v,bron:'toets'}); if(o&&o.vorm===v) items[i]=o } }
  return items }
function startMeting(soort){
  const m=metingStaat(); let niv, lds;
  if(soort==='Voormeting'){ niv=S.niv; lds=[]; DOMEINEN.forEach(d=>{ const l=shuffle(LDS.filter(x=>x.niv===niv&&x.dom===d.id&&!x.oefen&&(x.antw||x.opties))); for(let i=0;i<METING.n/4&&l.length;i++) lds.push(l[i%l.length].id) }) }
  else { if(!m.voor){ melding('Maak eerst de startmeting.'); return } niv=m.voor.niv; lds=m.voor.lds }
  const items=metingItems(lds,soort==='Voormeting'?null:m.voor.vormen);
  SES={soort:'toets',meting:{id:soort.toLowerCase(),naam:soort,soort,lds,vormen:items.map(x=>x.vorm)},titel:soort+' · niveau '+niv,niv,herk:null,items:metingVolgorde(shuffle(items)),antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+METING.min*60000*(extraTijd()?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
function metingKlaar(t){
  const m=Object.assign({},metingStaat()); const reg={tijd:t.tijd,niv:t.niveau,totaal:t.totaal,per:t.perDomein,lds:SES.meting.lds,vormen:SES.meting.vormen};
  // per leerdoel: aantal opgaven en aantal goed, en hoe vaak het kind dat leerdoel al zelf oefende (controle binnen het kind)
  try{ reg.perLd={}; (SES.antw||[]).forEach(a=>{ if(a&&a.it&&a.it.ld){ const p=reg.perLd[a.it.ld]||[0,0]; p[0]++; if(a.res&&a.res.goed) p[1]++; reg.perLd[a.it.ld]=p } });
    reg.oef=Object.fromEntries(reg.lds.map(id=>[id,(S.ld&&S.ld[id]&&S.ld[id].p3)||0])) }catch(e){}
  if(t.soort==='Voormeting') m.voor=reg; else { m.na=reg; try{ const e=metingEffect(m.voor,reg); if(e) event(e) }catch(e){} }
  S.meting=m; bewaar();
  go('meting');
}
// Leereffect binnen hetzelfde kind (rapport 22-12 §5.2, keuring 16 LE-4): groei per leerdoel uit de meting, ingedeeld naar hoe vaak
// het kind dat leerdoel tussen start- en eindmeting zelf oefende (0, 1-2, 3-5, 6 of meer keer). Leerdoelen die bij de start al
// helemaal goed waren, tellen niet mee (die kunnen niet groeien). Dit is een samenhang, geen bewijs van effect: een kind oefent vooral
// wat het nog niet kon. Alleen getallen naar de server (gepseudonimiseerd bij het kind, alleen als groepsgetal gerapporteerd).
const METING_DOSIS = [[0,0,'0'],[1,2,'12'],[3,5,'35'],[6,1e9,'6']];
function metingEffect(voor,na){
  if(!voor||!voor.perLd||!voor.oef||!na||!na.perLd||!na.oef) return null;
  const gr={};
  for(const id of Object.keys(na.perLd)){ const pv=voor.perLd[id], pn=na.perLd[id]; if(!pv||!pv[0]||!pn[0]||pv[1]>=pv[0]) continue;
    const k=Math.max(0,(na.oef[id]||0)-(voor.oef[id]||0)), d=METING_DOSIS.find(([a,b])=>k>=a&&k<=b)[2];
    const x=gr[d]||(gr[d]={n:0,v:0,a:0}); x.n++; x.v+=pv[1]/pv[0]; x.a+=pn[1]/pn[0] }
  const groepen={}; for(const [d,x] of Object.entries(gr)) groepen[d]={n:x.n,voor:Math.round(100*x.v/x.n),na:Math.round(100*x.a/x.n)};
  if(!Object.keys(groepen).length) return null;
  return {t:'metingeffect',niv:na.niv,dagen:Math.round((na.tijd-voor.tijd)/864e5),groepen};
}
SCHERMEN.meting=function(){
  const m=metingStaat(), dagen=m.voor?Math.floor((Date.now()-m.voor.tijd)/864e5):0;
  const rij=(x,l)=>x?`<div class="minirij"><span>${l}</span>${balk(x.totaal,'var(--knop)')}<b>${x.totaal}%</b></div>`:'';
  return `<div class="wrap smal"><div class="top"><h1>Start- en eindmeting</h1></div>
   <div class="kaart"><p style="margin-top:0">Met een startmeting en later een eindmeting zie je hoeveel je vooruit bent gegaan. Beide metingen hebben ${METING.n} opgaven van dezelfde soort (met andere opgaven) en duren maximaal ${Math.round(METING.min*(extraTijd()?1.5:1))} minuten. Tijdens de meting krijg je geen uitleg.</p>
    ${rij(m.voor,'Startmeting')}${rij(m.na,'Eindmeting')}
    ${m.voor&&m.na?`<p><b>${m.na.totaal-m.voor.totaal>=0?'+':''}${m.na.totaal-m.voor.totaal} procentpunt</b> ${m.na.totaal>m.voor.totaal?'vooruit. Goed gedaan!':m.na.totaal===m.voor.totaal?'gelijk gebleven.':'achteruit. Bespreek dit met je docent.'}</p>`:''}
    <div class="voet" style="justify-content:flex-start">
     ${!m.voor?`<button class="knop" onclick="startMeting('Voormeting')">Start startmeting (niveau ${S.niv})</button>`:
       `<button class="knop ${dagen<METING.minDagen?'zacht':''}" onclick="${dagen<METING.minDagen?`if(confirm('De startmeting is pas ${dagen} dagen geleden. Een eindmeting zegt meer na minstens ${METING.minDagen} dagen. Toch starten?'))`:''}startMeting('Nameting')">Start eindmeting (niveau ${m.voor.niv})</button>`}
     <button class="knop zacht" onclick="go('oefentoets')">Terug</button></div>
    ${m.voor?`<p class="zacht klein">Startmeting gemaakt op ${datumKort(m.voor.tijd)} (${dagen} dagen geleden).</p>`:''}</div></div>`;
};
// link vanaf het oefentoetsscherm
const _oefentoetsScherm=SCHERMEN.oefentoets;
SCHERMEN.oefentoets=function(){ return _oefentoetsScherm().replace(/<\/div>$/,`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Effectmeting</span><h2 style="margin:6px 0">Voor- en nameting</h2><p>Meet waar je nu staat, en kijk na een paar weken oefenen hoeveel je vooruit bent gegaan.</p><div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="go('meting')">Naar de voor- en nameting</button></div></div></div>`) };

// ----- docent: rapportage -----
async function docEffect(){
  if(DOC.data&&DOC.data.lokaal){ melding('De rapportage werkt alleen met de server.'); return }
  try{ DOC.effect=await api('effect',{docentcode:DOC.code,klas:DOC.klas}); go('docentEffect') }catch(e){ melding(/Onbekende actie/i.test(e.message)?'Implementeer eerst de nieuwe versie van Code.gs.':esc(e.message)) }
}
SCHERMEN.docentEffect=function(){
  const e=DOC.effect||{leerlingen:[]}, s=e.stat; const f=x=>x==null?"–":nl(Math.round(x*10)/10);
  const oordeel=d=>d==null?'':d>=.8?'groot effect':d>=.5?'middelgroot effect':d>=.2?'klein effect':'geen aantoonbaar effect';
  return `<div class="wrap"><div class="top"><h1>Effectmeting${DOC.klas?' · '+esc(DOC.klas):''}</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button><button class="knop zacht klein" onclick="exportEffect()">CSV</button></div>
   <div class="kaart">${s?`<div class="statstrook"><div><span>Leerlingen met voor- én nameting</span><b>${s.n}</b></div><div><span>Gemiddeld bij voormeting</span><b>${f(s.voor)}%</b></div><div><span>Gemiddelde winst</span><b>${s.winst>=0?'+':''}${f(s.winst)} pp</b></div><div><span>Effectgrootte (d)</span><b>${s.d==null?'–':nl(Math.round(s.d*100)/100)}</b></div></div>
    <p>${s.beter} van de ${s.n} leerlingen gingen vooruit. ${s.d!=null?`Effectgrootte d = ${nl(Math.round(s.d*100)/100)}: <b>${oordeel(s.d)}</b> (gemiddelde winst gedeeld door de spreiding van de voormeting; vanaf 0,2 klein, 0,5 middelgroot, 0,8 groot). Ter vergelijking: een jaar gewoon onderwijs levert vaak al een effect van rond de 0,4 op, dus een groei is pas bijzonder als hij daar duidelijk boven ligt.`:''}</p>
    <p class="zacht klein">Let op: zonder vergelijkingsgroep laat dit de groei zien, niet alleen het effect van de app. Ook het opnieuw maken van dezelfde soort opgaven geeft al wat winst. Voor een pilot: laat een andere klas dezelfde metingen maken zonder de app, of vergelijk met de groei van vorig jaar.</p>`:'<p class="zacht">Nog geen leerlingen met zowel een voor- als een nameting.</p>'}</div>
   <div class="kaart tabelwrap" style="margin-top:14px"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th><th>Voormeting</th><th>Nameting</th><th>Verschil</th></tr></thead><tbody>${e.leerlingen.map(l=>`<tr><td>${esc(l.naam)}</td><td>${esc(l.klas)}</td><td>${l.voor?l.voor.niveau:'–'}</td><td>${l.voor?l.voor.totaal+'% <span class="zacht klein">'+datumKort(l.voor.tijd)+'</span>':'–'}</td><td>${l.na?l.na.totaal+'% <span class="zacht klein">'+datumKort(l.na.tijd)+'</span>':'–'}</td><td>${l.voor&&l.na?`<b>${l.na.totaal-l.voor.totaal>=0?'+':''}${l.na.totaal-l.voor.totaal}</b>`:'–'}</td></tr>`).join('')||'<tr><td colspan="6" class="zacht">Nog geen metingen.</td></tr>'}</tbody></table></div></div>`;
};
function exportEffect(){
  const e=DOC.effect||{leerlingen:[]}; const r=[['Naam','Klas','Niveau','Voormeting %','Datum voor','Nameting %','Datum na','Verschil']].concat(e.leerlingen.map(l=>[l.naam,l.klas,l.voor?l.voor.niveau:'',l.voor?l.voor.totaal:'',l.voor?new Date(l.voor.tijd).toLocaleDateString('nl-NL'):'',l.na?l.na.totaal:'',l.na?new Date(l.na.tijd).toLocaleDateString('nl-NL'):'',l.voor&&l.na?l.na.totaal-l.voor.totaal:'']));
  const csv=r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download='effectmeting.csv'; a.click();
}
