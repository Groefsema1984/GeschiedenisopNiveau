// ===== Oefentoetsen onder toetsomstandigheden: eindtoets basisschool en toetsen per leerjaar in de onderbouw =====
// Vaste tijd met klok, geen uitleg of hulp tijdens de toets. De verdeling over de domeinen weegt de kennis van
// tijdvakken en canon het zwaarst, daarna tijd, begrippen en historisch denken (bronnen en verbanden).
// Een oefentoets verandert het niveau niet en levert geen diploma op; fouten gaan wel naar de foutenbank.
const EXAMENS=[
  {id:'po',naam:'Eindtoets basisschool · alle tijdvakken',ref:'groep 8',niveaus:[6,7,8],n:30,min:45,voor:'Voor groep 7 en 8',info:'Alle tien tijdvakken en de vijftig canonvensters door elkaar, met vragen over tijd, begrippen, bronnen en verbanden. Zo zie je of je klaar bent voor de brugklas.',
    verdeling:{T:.15,P:.2,C:.3,B:.15,R:.1,V:.1}},
  {id:'k1',naam:'Toets klas 1 · prehistorie tot middeleeuwen',ref:'klas 1',niveaus:[9],n:30,min:45,voor:'Voor klas 1',info:'Tijdvak 1 tot en met 4 met de kenmerkende aspecten, de vensters uit die tijd, begrippen en bronnen.',verdeling:{T:.15,P:.25,C:.2,B:.15,R:.15,V:.1}},
  {id:'k2',naam:'Toets klas 2 · de vroegmoderne tijd',ref:'klas 2',niveaus:[10],n:30,min:45,voor:'Voor klas 2',info:'Tijdvak 5 tot en met 7: renaissance, reformatie, de Opstand, de Republiek, absolutisme, verlichting en revoluties.',verdeling:{T:.15,P:.25,C:.2,B:.15,R:.15,V:.1}},
  {id:'k3',naam:'Toets klas 3 · de moderne tijd en alle tijdvakken',ref:'klas 3',niveaus:[11,12],n:30,min:50,voor:'Voor klas 3',info:'Tijdvak 8 tot en met 10 en alle kenmerkende aspecten door elkaar: een goede voorbereiding op de bovenbouw.',verdeling:{T:.1,P:.3,C:.2,B:.15,R:.15,V:.1}},
];
SCHERMEN.oefentoets=function(){
  const laatste=id=>(S.toetsen||[]).filter(t=>t.soort==='Oefentoets'&&t.examen===id).slice(-1)[0];
  return `<div class="wrap smal"><div class="top"><h1>Oefentoets</h1></div><p class="zacht">Oefen onder toetsomstandigheden: met een vaste tijd en zonder uitleg tussendoor. De klok is verborgen tot je hem zelf aanzet; in de laatste 5 minuten zie je hem altijd. Na afloop zie je je score per domein en bekijk je je fouten.</p>
   ${EXAMENS.map(e=>{ const l=laatste(e.id); return `<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">${esc(e.voor)} · ${e.ref}</span><h2 style="margin:6px 0">${esc(e.naam)}</h2><p>${esc(e.info)}</p><p class="zacht klein">${e.n} opgaven · ${Math.round(e.min*(extraTijd()?1.5:1))} minuten${extraTijd()?' (met extra tijd)':''}${l?` · vorige keer ${l.totaal}% (${datumKort(l.tijd)})`:''}</p><div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefentoets('${e.id}')">Start oefentoets</button></div></div>` }).join('')}</div>`;
};
// toets volgens de verdeling over de domeinen, met de niveaus door elkaar; liefst toetsopgaven (ld.ctx) en elk leerdoel hooguit één keer
function maakToetsVolgensWijzer(e,bron){
  const per={}; let rest=e.n; DOMEINEN.forEach(d=>{ per[d.id]=Math.round(e.n*e.verdeling[d.id]); rest-=per[d.id] });
  // afronding verrekenen met het grootste domein van dit vak (kwaliteitscontrole 1-1: er bestaat geen domein L, dus 31 of 32 vragen)
  { const gr=DOMEINEN.map(d=>d.id).sort((a,b)=>(e.verdeling[b]||0)-(e.verdeling[a]||0))[0]; per[gr]=Math.max(0,(per[gr]||0)+rest) }
  const slots=[]; DOMEINEN.forEach(d=>{ for(let i=0;i<per[d.id];i++) slots.push({dom:d.id,niv:e.niveaus[i%e.niveaus.length]}) });
  const items=[];
  const gezien=new Set();   // nooit twee keer dezelfde vraag (zie uniekItem in toets.js)
  const maak=id=>uniekItem(()=>{ let it=maakItem(id,{trede:3,bron}); if(!['open','mc','tik','sab'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron}); return it },gezien);
  slots.forEach(x=>{ const lds=shuffle(LDS.filter(l=>l.niv===x.niv&&l.dom===x.dom&&!l.oefen)).sort((a,b)=>(b.ctx?1:0)-(a.ctx?1:0)); let gekozen=null;
    const vrij=lds.filter(l=>!items.some(y=>y.ld===l.id)); for(const ld of (vrij.length?vrij:lds)){ try{ gekozen=maak(ld.id); break }catch(err){} }
    if(gekozen) items.push(gekozen) });
  return shuffle(items);
}
const maakToetsItems=(niveaus,n,bron)=>maakToetsVolgensWijzer({n,niveaus,verdeling:Object.fromEntries(DOMEINEN.map(d=>[d.id,1/DOMEINEN.length]))},bron);
function startOefentoets(id){
  const e=EXAMENS.find(x=>x.id===id); const items=maakToetsVolgensWijzer(e,'toets');
  SES={soort:'toets',oefentoets:e,titel:'Oefentoets '+e.naam,niv:Math.max(...e.niveaus),herk:null,items:geenDrieMc(zonderTweelingen(items),'toets'),antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+e.min*60000*(extraTijd()?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
const REF_GRENS=70;   // eigen indicatiegrens per referentieniveau (geen officiële cesuur)
let toetsKlokTimer=null;
function toetsKlokStart(){ clearInterval(toetsKlokTimer); toetsKlokTimer=setInterval(toetsKlokTik,1000) }
function toetsKlokTik(){
  if(!SES||!SES.eind||scherm!=='quiz'){ clearInterval(toetsKlokTimer); return }   // gestopt of ander scherm: de klok stopt, er wordt niets bewaard (kwaliteitscontrole 1-1-2027)
  const rest=Math.max(0,SES.eind-Date.now()); const el=$('#toetsKlok');
  // De klok staat standaard verborgen (tijdsdruk kan toetsangst versterken); de leerling kan hem zelf tonen.
  // In de laatste 5 minuten is hij altijd zichtbaar.
  if(el){ const m=Math.floor(rest/60000), s=Math.floor(rest/1000)%60; const zien=S.klokZien||rest<5*60000; el.textContent=zien?`⏱ ${m}:${String(s).padStart(2,'0')}`:'⏱ Toon tijd'; el.title=zien?'Tik om de klok te verbergen':'Tik om de resterende tijd te zien'; el.classList.toggle('bijna',rest<5*60000) }
  if(rest<=0&&SES.soort==='toets'){ clearInterval(toetsKlokTimer); melding('De tijd is om.');
    // niet-gemaakte opgaven tellen als fout
    for(let i=SES.antw.length;i<SES.items.length;i++){ SES.antw.push({it:SES.items[i],res:{goed:false,gegeven:'(niet gemaakt)',juist:'',zeker:null}}); SES.res.push(false) }
    SES.i=SES.n; eindeToets() }
}
const _naRenderToets=naRender;
naRender=function(){ _naRenderToets(); try{ if(SES&&SES.eind&&SES.soort==='toets'){ const top=$('#qz .top'); if(top&&!$('#toetsKlok')) top.insertAdjacentHTML('beforeend','<button type="button" class="chip toetsklok" id="toetsKlok" onclick="S.klokZien=!S.klokZien;bewaar(false);toetsKlokTik()"></button>'); toetsKlokTik() } }catch(e){} };
const _eindeToetsGewoon=eindeToets;
eindeToets=function(){
  if(!SES||!SES.oefentoets&&!SES.meting) return _eindeToetsGewoon();
  clearInterval(toetsKlokTimer); oefenActief=false;
  const e=SES.oefentoets||SES.meting, per={};
  DOMEINEN.forEach(d=>{ const l=SES.antw.filter(a=>a.it.dom===d.id); if(l.length) per[d.id]=Math.round(100*l.filter(a=>a.res.goed).length/l.length) });
  const totaal=Math.round(100*SES.antw.filter(a=>a.res.goed).length/Math.max(1,SES.antw.length));
  const perRef={}; if(e.refNiv) Object.entries(e.refNiv).forEach(([n,ref])=>{ const l=SES.antw.filter(a=>a.it.niv===+n); if(l.length) perRef[ref]=Math.round(100*l.filter(a=>a.res.goed).length/l.length) });
  const soort=SES.meting?SES.meting.soort:'Oefentoets';
  const t={eid:eid(),tijd:Date.now(),soort,examen:e.id,niveau:SES.niv,totaal,perDomein:per,geslaagd:totaal>=DREMPEL,duurMin:Math.round((Date.now()-SES.start)/60000),terug:[]}; if(Object.keys(perRef).length) t.perRef=perRef;
  S.toetsen=S.toetsen.concat([t]); SES.antw.forEach(a=>{ if(a.it&&a.res.gegeven!=='(niet gemaakt)') verwerkStil(a.it,a.res) });
  event(Object.assign({t:'toets'},t)); bewaar();
  SES.uitslag=Object.assign({},t,{perDomein:per});
  const fout=SES.antw.filter(a=>!a.res.goed).length;
  if(SES.meting) return metingKlaar(t);
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Oefentoets ${esc(e.naam)}</span>
   <div class="cijfer ${totaal>=DREMPEL?'vold':''}">${totaal}%</div>
   <h2>${totaal>=80?'Sterk! Op dit niveau ben je klaar voor de echte toets.':totaal>=60?'Bijna. Oefen nog het onderdeel dat je lastig vindt.':'Nog even oefenen. Begin bij het onderdeel dat nog lastig is.'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(per).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(per[d],DOM[d].k)}<b>${per[d]}%</b></div>`).join('')}</div>
   ${Object.keys(perRef).length?`<div style="text-align:left;margin:16px auto;max-width:420px"><span class="eyebrow">Per niveau</span>${Object.entries(perRef).map(([r,x])=>`<div class="minirij"><span>${r}</span>${balk(x,'var(--knop)')}<b>${x}%</b></div>`).join('')}<p class="zacht klein">${perRef['2F']>=REF_GRENS?'Je beheerst 1F en zit op 2F-niveau.':perRef['1F']>=REF_GRENS?'Je beheerst 1F. Voor 2F valt nog wat te winnen.':'Oefen eerst verder op 1F-niveau.'} Dit is een indicatie: de echte doorstroomtoets maakt geen grens bekend, wij rekenen met ${REF_GRENS}% goed.</p></div>`:''}
   <p class="zacht">${SES.antw.length} opgaven in ${t.duurMin} minuten.</p>
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:''}<button class="knop zacht" onclick="go('oefentoets')">Naar oefentoetsen</button></div></div></div>`});
};
