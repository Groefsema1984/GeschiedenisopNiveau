// ===== Domeinen Tijdvakken (P), Canon van Nederland (C) en Begrippen (B) =====
// Per niveau komen de tijdvakken uit FOCUS aan bod. Op de basisschool (Niveau 1–8) heeft elk canonvenster een eigen
// leerdoel: is dat beheerst, dan licht het venster op de tijdlijn op. In de onderbouw (Niveau 9–12) staan de
// kenmerkende aspecten centraal en worden de vensters daaraan gekoppeld.
// kenmerkende aspecten die te veel op elkaar lijken om elkaars foute keuze te zijn (één goed antwoord):
// Verlichting en wetenschappelijke revolutie (Eise Eisinga), Franse/Bataafse revolutie en parlementair stelsel (patriotten)
const KA_NIET_SAMEN = {27:[26],26:[27],30:[35],35:[30]};
const kaMag = (a,x) => !(a&&(KA_NIET_SAMEN[a.nr]||[]).includes(x.nr));
// kwaliteitscontrole 1-1: kenmerkzinnen en kenmerkende aspecten die ook in een ander tijdvak waar zijn. Nooit als foute keuze bij dat tijdvak,
// en niet in vragen met één goed tijdvak of een volgorde.
const KENMERK_OOK = {
  'Mensen maakten werktuigen van steen, bot en hout':[2],
  'Monniken verspreidden het christendom en schreven boeken over met de hand':[4],
  'Boeren werkten op het land van een heer (het hofstelsel)':[4],
  'Steden groeiden door handel en ambacht':[5,6,8],
  'Ambachtslieden zaten samen in een gilde':[5,6,7],
  'Ontdekkingsreizigers zeilden naar Amerika en Azië':[6,7],
  'Rijke burgers (regenten) bestuurden de steden':[7],
  'Koningen in Europa wilden alle macht hebben':[7],
  'Rijke mensen droegen pruiken':[6],
  'In Frankrijk kwamen burgers in opstand tegen de koning':[8],
  'Arbeiders en vrouwen kwamen op voor hun rechten':[9,10] };
const kmEen = t => t.kenmerken.filter(z=>!KENMERK_OOK[z]);                                  // zinnen die alleen bij dit tijdvak horen
const kmNiet = (x,k) => x.kenmerken.filter(z=>!(KENMERK_OOK[z]||[]).includes(k));           // zinnen van tijdvak x die bij tijdvak k zeker fout zijn
const KA_OOK_TV = {29:[8]};                                                                  // slavernij en abolitionisme: de afschaffing was in 1863
const kaOok = (x,k) => !(KA_OOK_TV[x.nr]||[]).includes(k);
const buren = (nr,max=10) => TIJDVAKKEN.filter(x=>x.nr!==nr&&x.nr<=Math.max(max,4)).sort((a,b)=>Math.abs(a.nr-nr)-Math.abs(b.nr-nr));
// Een venster dat over de grens van een tijdvak loopt (de Opstand 1568-1648, slavernij 1637-1863, hunebedden ca. 3000 v.Chr.):
// tijdvakken die de jaren van het venster raken, zijn geen foute keuze, en bij typen ook goed.
const jaarSpan = c => { const d=String(c.jaar).split('–'), vc=/v\.\s?Chr/.test(d[d.length-1]);
  const g=d.map((x,i)=>{ if(/\bnu\b/.test(x)) return 2026; const m=x.match(/\d+/); if(!m) return null; return (/v\.\s?Chr/.test(x)||(vc&&i<d.length-1)?-1:1)*+m[0] });
  if(g.some(x=>x===null)) return [c.j,c.j];
  return /^vanaf/.test(c.jaar) ? [g[0],2026] : [g[0],g[g.length-1]] };
const overlapTv = c => { const [lo,hi]=jaarSpan(c); return TIJDVAKKEN.filter(x=>x.nr!==c.tv&&(lo===hi?x.van<=lo&&lo<=x.tot:lo<x.tot&&hi>x.van)).map(x=>x.nr) };
// keuring 16 (25-12): loopt een venster over in een ander tijdvak, dan telt dat tijdvak ook goed; zeg dat dan ook in de uitleg
const ookTv = c => { const o=overlapTv(c); if(!o.length) return ''; const [lo,hi]=jaarSpan(c);
  return ' '+o.map(n=>{ const x=TV(n), a=Math.max(lo,x.van), b=Math.min(hi,x.tot);   // alleen de jaren van het venster die in dat tijdvak vallen
    return `Ook tijdvak ${n} (${x.naam}) telt goed. `+(lo===hi?`Het jaar ${c.jaar} valt op de grens.`:a===b?`Het jaar ${jTekst(a)} valt daar ook in.`:`De jaren ${jTekst(a)} – ${jTekst(b)} vallen daar ook in.`) }).join(' ') };
const zonderOverlap = (lijst,c) => { const o=overlapTv(c); return lijst.filter(x=>!o.includes(x.nr)) };
const tvAltC = c => tvAlt(c.tv).concat(...overlapTv(c).map(tvAlt));
// venster midden in een zin, met het goede werkwoord: "In welk tijdvak horen de hunebedden?"
const inZin = c => c.zin||mid(c.naam);
const hoort = c => c.mv ? 'horen' : 'hoort';

// waarom-uitleg bij een fout tijdvak, een foute periode van jaren en een fout canonvenster
const fbTv = x => `Tijdvak ${x.nr} is de tijd van ${tvKlein(x)} (${x.jaren}).`;
// een kern als losse, korte zin: 'Dat is een Engelse monnik ...' of 'Dat zijn grafkamers ...'
const kernZin = c => `${c.mv||!/^(de|het|een) /.test(c.kern)?'Dat zijn':'Dat is'} ${c.kern}.`;
const fbVenster = x => `${x.naam} (${x.jaar}) ${x.mv?'gaan':'gaat'} over iets anders. ${kernZin(x)}`;
const fbKa = x => `Dat kenmerkend aspect hoort bij tijdvak ${x.tv} (${tvKlein(TV(x.tv))}).`;
// ---------- hulp voor de extra vraagvormen ----------
// goede antwoorden bij een getypt tijdvak: naam, nummer, 'tijdvak 3', 'de tijd van monniken en ridders'
// tvToon: zo laten we het goede antwoord zien als je naam of nummer mag typen (Sander 25-12: nummer én naam in de uitleg)
const tvToon = k => `tijdvak ${k}: ${TV(k).naam}`;
// ronde 28-12: nummer en naam samen mogen met of zonder leesteken ertussen ("tijdvak 2 Grieken en Romeinen", "Grieken en Romeinen (2)"), en "tijdvak twee"
const TV_WOORD = ['','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien'];
const tvAlt = k => { const t=TV(k); return [t.naam,tvNaam(k),String(k),'tijdvak '+k,'tijdvak '+k+': '+t.naam,'tijdvak '+k+' '+t.naam,k+' '+t.naam,t.naam+' ('+k+')',t.naam+' '+k,
  'tijdvak '+TV_WOORD[k],'tijdvak '+TV_WOORD[k]+' '+t.naam,'de tijd van '+tvKlein(t),'tijd van '+tvKlein(t)] };
const naamAlt = c => (c.alt||[]).concat([c.naam.replace(/^(De|Het) /,'')]);
const TYP_TV = ' <span class="zacht klein">Typ de naam of het nummer van het tijdvak.</span>';
// tijdlijn: een eigen item plus anderen uit pool, minstens 25 jaar uit elkaar, gesorteerd van oud naar nieuw
// wat klopt er niet: de foute zin op een willekeurige plek, zodat de plek niets verraadt
const schud3 = (r,z,fout) => { const v=r.shuffle(z.map((_,i)=>i)); return {stappen:v.map(i=>z[i]),fout:v.indexOf(fout)} };
// Het Caribisch gebied (47) is een lange periode zonder één moment: niet in volgordevragen
// kwaliteitscontrole 1-1: begin en jaartal in dezelfde volgorde (De Ruyter en slavernij niet samen)
function tijdlijnReeks(r,eigen,pool,aantal){ if(eigen.nr===47) return null; const s=[eigen];
  for(const x of r.shuffle(pool)){ if(s.length>aantal) break; if(x.nr!==47&&s.every(y=>y.nr!==x.nr&&Math.abs(y.j-x.j)>=25&&(y.j-x.j)*(jaarSpan(y)[0]-jaarSpan(x)[0])>=0)) s.push(x) }
  return s.length>aantal ? s.sort((a,b)=>a.j-b.j) : null }
// "Wie of wat ben ik?": aanwijzingen één voor één (minder hints = meer sterren)
const hintBlok = h => `<div class="hintblok"><ol class="hintlijst">${h.map((x,i)=>`<li${i?' hidden':''}>${x}</li>`).join('')}</ol>${h.length>1?`<button type="button" class="knop zacht klein nietlezen" onclick="volgendeHint(this)">Nog een hint (1 van ${h.length})</button>`:''}</div>`;

// ---------- Tijdvakken ----------
function tijdvakLD(n,k){
  const t=TV(k), vo=n>=9;
  return MC({id:`P${n}.tv${k}`,niv:n,dom:'P',sub:'tv'+k,tv:k,naam:`Tijdvak ${k}: ${t.naam}${vo?' · kenmerkende aspecten':''}`,open:true,
    uitleg:`Tijdvak ${k} is de tijd van ${tvKlein(t)} (${t.jaren}). Wat past bij deze tijd? ${t.kenmerken.slice(0,3).join('. ')}.`,
    maak:r=>{
      // klas 2-3: meer kenmerkende aspecten, minder basisschoolvragen (kwaliteitscontrole 1-1)
      const vormen=n>=10?['kenmerk','jaren','venster','ka','ka','ka','kavb','kauitleg']:['kenmerk','jaren','naam','venster'].concat(vo?['ka','ka','kavb','kauitleg']:[]);
      let soort=r.pick(vormen); const vs=CANON.filter(c=>c.tv===k); if(soort==='venster'&&!vs.length) soort='kenmerk';
      const ka=KA.filter(x=>x.tv===k); if(soort.startsWith('ka')&&!ka.length) soort='kenmerk';
      // vanaf klas 1: foute keuzes uit de tijdvakken ernaast, niet uit heel andere tijden
      const ander=buren(k,tvTot(n)).slice(0,vo?4:99);
      if(soort==='kenmerk'){ const m=r.pick(kmEen(t).length?kmEen(t):t.kenmerken); return {vraag:`Bij welk tijdvak hoort dit?<br><i>${m}.</i>`,openVraag:`Bij welk tijdvak hoort dit?<br><i>${m}.</i>${TYP_TV}`,open:tvToon(k),alt:tvAlt(k),goed:tvNaam(k),...FB(ander,x=>tvNaam(x.nr),fbTv),uitleg:`Dit hoort bij tijdvak ${k} (${t.jaren}). Dat is de tijd van ${tvKlein(t)}.`} }
      if(soort==='jaren') return {vraag:`Welke jaren horen bij tijdvak ${k}, de tijd van ${tvKlein(t)}?`,goed:t.jaren,...FB(ander,x=>x.jaren,x=>`${x.jaren} zijn de jaren van tijdvak ${x.nr}.`),uitleg:`De tijd van ${tvKlein(t)} loopt ${/^tot /.test(t.jaren)?t.jaren:'van '+t.jaren.replace(' – ',' tot ')}`.replace(/\.?$/,'.')};
      const jl=/^tot /.test(t.jaren)?t.jaren:'van '+t.jaren.replace(' – ',' tot ');
      if(soort==='naam') return {vraag:`Welk tijdvak loopt <b>${jl}</b>?`,openVraag:`Welk tijdvak loopt <b>${jl}</b>?${TYP_TV}`,open:tvToon(k),alt:tvAlt(k),goed:`De tijd van ${tvKlein(t)}`,...FB(ander,x=>`De tijd van ${tvKlein(x)}`,fbTv),uitleg:`${t.jaren} is tijdvak ${k}, de tijd van ${tvKlein(t)}.`};
      if(soort==='venster'){ const c=r.pick(vs); return {vraag:`In welk tijdvak ${hoort(c)} <b>${inZin(c)}</b> (${c.jaar})?`,openVraag:`In welk tijdvak ${hoort(c)} <b>${inZin(c)}</b> (${c.jaar})?${TYP_TV}`,open:tvToon(k),alt:tvAltC(c),goed:tvNaam(k),...FB(zonderOverlap(ander,c),x=>tvNaam(x.nr),fbTv),uitleg:`${c.naam}: ${c.kern}. Dat hoort bij tijdvak ${k} (${tvKlein(t)}).${ookTv(c)}`} }
      const a=r.pick(ka), anderKa=KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3&&kaMag(a,x)&&kaOok(x,k));
      if(soort==='ka') return {vraag:`Bij welk tijdvak hoort dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:tvNaam(k),...FB(ander,x=>tvNaam(x.nr),fbTv),uitleg:`"${a.ka}" is kenmerkend aspect ${a.nr} van tijdvak ${k}. ${a.uitleg}`};
      if(soort==='kavb') return {vraag:`Bij welk kenmerkend aspect past dit voorbeeld?<br><i>${a.vb}</i>`,goed:a.ka,...FB(anderKa,x=>x.ka,fbKa),uitleg:`${a.vb} Het hoort bij tijdvak ${k}. Het is een voorbeeld van dit kenmerkend aspect: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)}.`};
      return {vraag:`Wat betekent dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:a.uitleg,...FB(anderKa,x=>x.uitleg,x=>`Dat is de uitleg van een ander kenmerkend aspect, uit tijdvak ${x.tv}. Dat aspect heet: ${x.ka.charAt(0).toLowerCase()+x.ka.slice(1)}.`),uitleg:`${a.ka}. ${a.uitleg} Voorbeeld: ${a.vb}`};
    },
    volgMaak:r=>{ const pool=TIJDVAKKEN.filter(x=>x.nr!==k&&x.nr<=Math.max(4,tvTot(n)));
      if(r.ja()){ const s=r.shuffle(pool).slice(0,n<=2?2:3).concat([t]).sort((a,b)=>a.nr-b.nr);
        return {vraag:'Zet deze tijdvakken op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>`${x.ic||''} ${x.naam}`),uitleg:s.map(x=>`${x.nr}. ${x.naam} (${x.jaren})`).join(' · ')} }
      const s=r.shuffle(pool).slice(0,2).concat([t]).sort((a,b)=>a.nr-b.nr), m=s.map(x=>r.pick(kmEen(x).length?kmEen(x):x.kenmerken));
      return {vraag:'Zet deze gebeurtenissen op de tijdlijn: de oudste bovenaan.',delen:m.map(x=>x+'.'),uitleg:s.map((x,i)=>`${m[i]}. Dat is tijdvak ${x.nr}: ${x.naam}`).join(' · ')} },
    sabMaak:r=>{ if(n<3||t.kenmerken.length<3) return null;
      const ver=TIJDVAKKEN.filter(x=>Math.abs(x.nr-k)>=3&&kmNiet(x,k).length); if(!ver.length) return null; const w=r.pick(ver);
      const zin=r.pick(kmNiet(w,k))+'.', z=r.shuffle(t.kenmerken).slice(0,3).map(x=>x+'.'), pos=r.int(0,3); z.splice(pos,0,zin);
      return {intro:`Vier zinnen over tijdvak ${k} (${t.jaren}).`,stappen:z,fout:pos,
        vraag:'Bij welk tijdvak hoort die zin wel? Typ de naam of het nummer.',juist:tvToon(w.nr),alt:tvAlt(w.nr),uitleg:`"${zin}" hoort bij tijdvak ${w.nr} (${w.jaren}). Dat is de tijd van ${tvKlein(w)}.`} },
    tweeMaak:r=>{ const alle=CANON.filter(c=>c.tv===k), eerder=alle.filter(c=>c.niv<=n), vs=eerder.length?eerder:alle; if(n<5||!vs.length) return null; const c=r.pick(vs);
      const d1={vraag:'In welk tijdvak hoort dit canonvenster?',goed:tvNaam(k),...FB(zonderOverlap(buren(k,tvTot(n)),c),x=>tvNaam(x.nr),fbTv)};
      let d2;
      if(n>=9&&c.ka&&KAN[c.ka]) d2={vraag:'Bij welk kenmerkend aspect past het?',goed:KAN[c.ka].ka,...FB(KA.filter(x=>x.tv!==k&&Math.abs(x.tv-k)<=3&&kaMag(KAN[c.ka],x)&&kaOok(x,k)),x=>x.ka,fbKa)};
      else{ const sl=c.naam.toLowerCase().split(/\W+/).filter(w=>w.length>=5), km=t.kenmerken.filter(x=>!sl.some(w=>x.toLowerCase().includes(w)));   // geen zin die het venster zelf herhaalt
        d2={vraag:'Welke zin past ook bij dit tijdvak?',goed:r.pick(km.length?km:t.kenmerken)+'.',...FB(TIJDVAKKEN.filter(x=>Math.abs(x.nr-k)>=2&&kmNiet(x,k).length),x=>r.pick(kmNiet(x,k))+'.',x=>`Dat past bij tijdvak ${x.nr}, de tijd van ${tvKlein(x)} (${x.jaren}).`)} }
      return {intro:`<div class="leestekst bron"><b>${c.naam}</b>: ${c.kern}.</div>`,delen:[d1,d2],uitleg:`${c.naam} ${hoort(c)} bij tijdvak ${k} (${t.jaren}).${d2.goed&&n>=9&&KAN[c.ka]?' Het past bij: '+KAN[c.ka].ka.charAt(0).toLowerCase()+KAN[c.ka].ka.slice(1)+'.':''}`} },
    koppel:(v,r)=>{ const ks=r.shuffle(TIJDVAKKEN.filter(x=>x.nr!==k&&x.nr<=Math.max(4,tvTot(n)))).slice(0,3).concat([t]); return {vraag:'Koppel elk tijdvak aan de goede jaren.',paren:r.shuffle(ks).map(x=>[`${x.nr}. ${x.naam}`,x.jaren])} }
  });
}
for(let n=1;n<=12;n++){
  // herhaling: op de basisschool komen ook de tijdvakken van het niveau ervoor terug
  const ks = n===8 ? [1,2,3,4,5,6,7,8,9,10] : n>=2&&n<=7 ? FOCUS[n].concat(FOCUS[n-1]) : FOCUS[n];
  ks.forEach(k=>tijdvakLD(n,k));
  // Niveau 1: nog maar één tijdvak; daarom ook het grote overzicht (tien tijdvakken met hun pictogram)
  if(n<=2) MC({id:`P${n}.overzicht`,niv:n,dom:'P',sub:'tv'+FOCUS[n][0],tv:FOCUS[n][0],naam:'De tien tijdvakken op een rij',
    uitleg:'De geschiedenis is verdeeld in tien tijdvakken. Elk tijdvak heeft een naam. Die vertelt wie er toen belangrijk waren. Denk aan jagers en boeren, of monniken en ridders.',
    maak:r=>{ const t=r.pick(TIJDVAKKEN); return r.ja() ? {vraag:`Welk nummer heeft het tijdvak <b>${t.naam}</b>?`,goed:`Tijdvak ${t.nr}`,...FB(buren(t.nr),x=>`Tijdvak ${x.nr}`,x=>`Tijdvak ${x.nr} is ${x.naam} (${x.jaren}).`),uitleg:`${t.naam} is tijdvak ${t.nr} (${t.jaren}).`}
      : {vraag:`Wat is de naam van tijdvak ${t.nr}?`,goed:t.naam,...FB(buren(t.nr),x=>x.naam,x=>`${x.naam} is tijdvak ${x.nr}.`),uitleg:`Tijdvak ${t.nr} is de tijd van ${tvKlein(t)} (${t.jaren}).`} },
    volgMaak:r=>{ const s=r.shuffle(TIJDVAKKEN).slice(0,4).sort((a,b)=>a.nr-b.nr);
      return {vraag:'Zet deze tijdvakken op de tijdlijn: het oudste bovenaan.',delen:s.map(x=>`${x.ic||''} ${x.naam}`),uitleg:s.map(x=>`${x.nr}. ${x.naam}`).join(' · ')} }});
}

// ---------- Canon: één leerdoel per venster (Niveau 1–8) ----------
function vensterLD(c){
  const t=TV(c.tv), extra=c.vragen.map(lijstMC);
  const anderen=()=>CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.niv-c.niv)<=2&&x.niv<=Math.max(c.niv,2));
  return MC({id:'C.'+c.nr,niv:c.niv,dom:'C',sub:'tv'+c.tv,tv:c.tv,venster:c.nr,naam:`Canonvenster ${c.nr}: ${c.naam}`,open:true,
    uitleg:c.uitleg,
    anders:()=>c.uitleg,
    maak:r=>{
      const soorten=['hints','kern','wat','tijdvak','jaar'].concat(extra.length?['extra','extra','extra']:[]);
      const s=r.pick(soorten), a=anderen();
      if(s==='hints'){ const zelfde=a.filter(x=>x.soort===c.soort); const wie=c.wij?'Wie of wat zijn wij?':'Wie of wat ben ik?'; return {vraag:`<b>${wie}</b>${hintBlok(c.hints)}`,openVraag:`<b>${wie}</b> Typ de naam.${hintBlok(c.hints)}`,open:c.naam,alt:naamAlt(c),goed:c.naam,...FB(zelfde.length>=3?zelfde:a,x=>x.naam,fbVenster),uitleg:`Het gaat over ${inZin(c)} (${c.jaar}). ${kernZin(c)}`} }
      if(s==='kern') return {vraag:`Welk canonvenster is dit?<br><i>${Cap(c.kern)}.</i>`,openVraag:`Welk canonvenster is dit? Typ de naam.<br><i>${Cap(c.kern)}.</i>`,open:c.naam,alt:naamAlt(c),goed:c.naam,...FB(a,x=>x.naam,fbVenster),uitleg:`Het gaat over ${inZin(c)} (${c.jaar}). ${kernZin(c)}`};
      if(s==='wat') return {vraag:`Wie of wat ${c.mv?'waren':'was'} <b>${inZin(c)}</b>?`,goed:Cap(c.kern),...FB(a,x=>Cap(x.kern),x=>`Dat is ${mid(x.naam)} (${x.jaar}).`),uitleg:`Het gaat over ${inZin(c)} (${c.jaar}). ${kernZin(c)}`};
      if(s==='tijdvak') return {vraag:`In welk tijdvak ${hoort(c)} <b>${inZin(c)}</b>?`,openVraag:`In welk tijdvak ${hoort(c)} <b>${inZin(c)}</b>?${TYP_TV}`,open:tvToon(c.tv),alt:tvAltC(c),goed:tvNaam(c.tv),...FB(zonderOverlap(buren(c.tv),c),x=>tvNaam(x.nr),fbTv),uitleg:`${c.naam} (${c.jaar}) ${hoort(c)} bij tijdvak ${c.tv}. Dat is de tijd van ${tvKlein(t)}.${ookTv(c)}`};
      if(s==='jaar') return {vraag:`Welke jaartallen horen bij <b>${inZin(c)}</b>?`,goed:c.jaar,...FB((l=>l.length>=3?l:a.filter(x=>x.jaar!==c.jaar))(a.filter(x=>x.jaar!==c.jaar&&/–/.test(x.jaar)===/–/.test(c.jaar))),x=>x.jaar,x=>`Bij ${mid(x.naam)} horen de jaartallen ${x.jaar}.`),uitleg:`${c.naam}: ${c.jaar}. ${c.g} in ${jTekst(c.j)}.`};
      const q=r.pick(extra); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||c.uitleg,fb:`Dat past niet bij ${inZin(c)} (${c.jaar}). ${kernZin(c)}`});
    },
    volgMaak:r=>{ const s=tijdlijnReeks(r,c,CANON.filter(x=>x.niv<=Math.max(c.niv,2)),c.niv<=4?2:3); if(!s) return null;
      return {vraag:'Zet deze canonvensters op de tijdlijn. Wat begon het eerst? Zet dat bovenaan.',delen:s.map(x=>x.naam),uitleg:s.map(x=>`${x.naam}: ${jTekst(x.j)}`).join(' · ')} },
    sabMaak:r=>{ if(c.niv<3) return null;
      const z=[`${c.naam} ${hoort(c)} bij tijdvak ${c.tv} (${tvKlein(t)}).`,`${Cap(c.g)} (${jTekst(c.j)}).`,`${c.naam}: ${c.kern}.`];
      if(r.ja()){ const ver=zonderOverlap(TIJDVAKKEN.filter(x=>Math.abs(x.nr-c.tv)>=2),c); const w=r.pick(ver);
        z[0]=`${c.naam} ${hoort(c)} bij tijdvak ${w.nr} (${tvKlein(w)}).`;
        return {intro:`Drie zinnen over <b>${inZin(c)}</b>.`,...schud3(r,z,0),vraag:'Bij welk tijdvak hoort het wel? Typ de naam of het nummer.',juist:tvToon(c.tv),alt:tvAltC(c),uitleg:`${c.naam} (${c.jaar}) ${hoort(c)} bij tijdvak ${c.tv}. Dat is de tijd van ${tvKlein(t)}.${ookTv(c)}`} }
      const o=r.pick(anderen().filter(x=>x.soort===c.soort).concat(anderen()).slice(0,8)); if(!o) return null;
      z[2]=`${c.naam}: ${o.kern}.`;
      return {intro:`Drie zinnen over <b>${inZin(c)}</b>.`,...schud3(r,z,2),vraag:'Over welk canonvenster gaat die beschrijving wel? Typ de naam.',juist:o.naam,alt:naamAlt(o),uitleg:`"${Cap(o.kern)}" is ${o.naam}. ${c.naam}: ${c.kern}.`} },
    tweeMaak:r=>{ if(c.niv<5) return null; const a=anderen();
      return {intro:`<div class="leestekst bron">${c.hints.slice(0,2).join(' ')}</div>`,delen:[
        {vraag:'Welk canonvenster is dit?',goed:c.naam,...FB(a,x=>x.naam,fbVenster)},
        {vraag:'In welk tijdvak hoort het?',goed:tvNaam(c.tv),...FB(zonderOverlap(buren(c.tv),c),x=>tvNaam(x.nr),fbTv)}],
        uitleg:`Het gaat over ${inZin(c)} (${c.jaar}). Dat hoort bij tijdvak ${c.tv} (${tvKlein(t)}).`} },
    koppel:(v,r)=>{ const ks=r.shuffle(anderen()).slice(0,3).concat([c]); return {vraag:'Koppel elk canonvenster aan de goede beschrijving.',paren:r.shuffle(ks).map(x=>[x.naam,Cap(x.kern)])} }
  });
}
CANON.forEach(vensterLD);
// Niveau 1 heeft maar twee vensters: daar ook een leerdoel over wat de canon is
MC({id:'C1.canon',niv:1,dom:'C',sub:'tv1',tv:1,naam:'Wat is de Canon van Nederland?',uitleg:'De Canon van Nederland is een lijst van vijftig vensters. Het zijn personen, gebeurtenissen en voorwerpen. Samen vertellen ze het verhaal van Nederland. Elk venster hoort bij een tijdvak.',
  maak:r=>lijstMC(r.pick(['Wat is de Canon van Nederland?|Een lijst van vijftig onderwerpen uit onze geschiedenis|Een groot kanon dat schoot in de Gouden Eeuw§Een kanon is een wapen. De canon is een lijst met vijftig onderwerpen.|Een boek met alle koningen van Nederland§In de canon staan ook gewone mensen, gebeurtenissen en voorwerpen.|Een museum in Amsterdam vol oude spullen§De canon is geen gebouw, maar een lijst met vijftig vensters.|uitleg:De canon heeft vijftig vensters, van Trijntje tot het Oranjegevoel.',
    'Hoeveel vensters heeft de Canon van Nederland?|50|10§Tien is het aantal tijdvakken, niet het aantal vensters.|12§De canon heeft veel meer vensters: vijftig.|100§Zoveel zijn het er niet: de canon heeft vijftig vensters.|uitleg:De canon heeft vijftig vensters.',
    'Wat is het oudste venster van de canon?|Trijntje|De hunebedden§De hunebedden zijn jonger. De eerste boeren bouwden ze, na de tijd van Trijntje.|Karel de Grote§Karel de Grote leefde rond 800, veel later.|De Romeinse limes§De limes is van de Romeinen, rond het begin van onze jaartelling.|uitleg:Trijntje leefde rond 5500 v.Chr. en is het oudste venster.',
    'Waarom heet een onderwerp in de canon een venster?|Je kijkt erdoor naar een stukje van het verleden|Het staat in een museum veilig achter glas§Een venster in de canon is geen echt raam. Het is een manier van kijken naar een stukje van het verleden.|Elk onderwerp is gemaakt van gekleurd glas§De vensters zijn onderwerpen, geen ramen van glas.|Je mag het alleen van buitenaf bekijken§Juist niet: je kijkt door het venster naar een stukje verleden.|uitleg:Een venster is een raam: je kijkt naar een stukje geschiedenis.',
    'Welk venster gaat over de eerste boeren in Nederland?|De hunebedden|Trijntje§Trijntje was nog een jager-verzamelaar, geen boer.|De Romeinse limes§De limes is de Romeinse grens, veel later dan de eerste boeren.|Karel de Grote§Karel de Grote was keizer rond 800, geen boer uit de prehistorie.|uitleg:De hunebedden werden gebouwd door de eerste boeren. Trijntje was nog een jager-verzamelaar.'])),
  volgMaak:r=>{ const s=r.shuffle(CANON.filter(x=>x.niv<=2)).slice(0,3).sort((a,b)=>a.j-b.j);
    return {vraag:'Zet deze canonvensters op de tijdlijn. Wat begon het eerst? Zet dat bovenaan.',delen:s.map(x=>x.naam),uitleg:s.map(x=>`${x.naam}: ${jTekst(x.j)}`).join(' · ')} }});

// ---------- Canon verdiept (Niveau 9–12): vensters en kenmerkende aspecten ----------
for(let n=9;n<=12;n++) FOCUS[n].forEach(k=>{
  const vs=CANON.filter(c=>c.tv===k); if(!vs.length) return;
  MC({id:`C${n}.tv${k}`,niv:n,dom:'C',sub:'tv'+k,tv:k,naam:`Canon verdiept: tijdvak ${k}`,
    uitleg:`De vensters uit tijdvak ${k} zijn voorbeelden van de kenmerkende aspecten van de tijd van ${tvKlein(TV(k))}. Met een venster kun je een kenmerkend aspect uitleggen.`,
    // kern: een kenmerkend aspect komt maar één keer per ronde terug (ook niet andersom gevraagd)
    maak:r=>{ const c=r.pick(vs), a=KAN[c.ka], s=r.pick(['ka','ka','venster','extra','hints']);
      const ov=overlapTv(c);   // keuring 16: loopt het venster over in een ander tijdvak, dan geen afleiders uit dat tijdvak (anders twee goede antwoorden)
      const kaFout=FB(KA.filter(x=>x.tv!==k&&!ov.includes(x.tv)&&Math.abs(x.tv-k)<=3&&kaMag(a,x)),x=>x.ka,fbKa), vFout=FB(CANON.filter(x=>x.tv!==k&&!overlapTv(x).includes(k)&&Math.abs(x.tv-k)<=3),x=>x.naam,x=>`${x.naam} ${hoort(x)} bij tijdvak ${x.tv}. ${kernZin(x)}`);
      if(s==='ka'&&a) return {kern:'ka '+a.nr,vraag:`Bij welk kenmerkend aspect past het canonvenster <b>${mid(c.naam)}</b>?`,goed:a.ka,...kaFout,uitleg:`${c.naam}: ${c.kern}. Dat past bij dit kenmerkend aspect van tijdvak ${k}: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)}.`};
      if(s==='venster'&&a) return {kern:'ka '+a.nr,vraag:`Welk canonvenster is een voorbeeld van dit kenmerkend aspect?<br><i>${a.ka}.</i>`,goed:c.naam,...vFout,uitleg:`${c.naam} (${c.jaar}) ${c.mv?'zijn':'is'} een voorbeeld. ${kernZin(c)}`};
      if(s==='hints') return {vraag:`Over welk canonvenster gaat dit?<br><i>${c.hints[0]} ${c.hints[1]}</i>`,goed:c.naam,...FB(CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.tv-k)<=2),x=>x.naam,fbVenster),uitleg:`Het gaat over ${mid(c.naam)}: ${c.kern}.`};
      const q=lijstMC(r.pick(c.vragen)); return Object.assign({},q,{fout:q.fout.slice(),uitleg:q.uitleg||c.uitleg,fb:`Dat past niet bij ${mid(c.naam)} (${c.jaar}). ${kernZin(c)}`}); },
    volgMaak:r=>{ const s=tijdlijnReeks(r,r.pick(vs),CANON,3); if(!s) return null;
      return {vraag:'Zet deze canonvensters op de tijdlijn. Wat begon het eerst? Zet dat bovenaan.',delen:s.map(x=>x.naam),uitleg:s.map(x=>`${x.naam}: ${jTekst(x.j)}`).join(' · ')} },
    tweeMaak:r=>{ const c=r.pick(vs), a=KAN[c.ka]; if(!a) return null;
      return {intro:`<div class="leestekst bron">${Cap(c.kern)}.</div>`,delen:[
        {vraag:'Welk canonvenster is dit?',goed:c.naam,...FB(CANON.filter(x=>x.nr!==c.nr&&Math.abs(x.tv-k)<=2),x=>x.naam,fbVenster)},
        {vraag:'Bij welk kenmerkend aspect past het?',goed:a.ka,...FB(KA.filter(x=>x.tv!==k&&!overlapTv(c).includes(x.tv)&&Math.abs(x.tv-k)<=3&&kaMag(a,x)&&kaOok(x,k)),x=>x.ka,fbKa)}],
        uitleg:`${c.naam} (${c.jaar}) ${hoort(c)} bij tijdvak ${k}. Het past bij dit kenmerkend aspect: ${a.ka.charAt(0).toLowerCase()+a.ka.slice(1)}.`} },
    anders:()=>vs.map(c=>`<b>${mid(c.naam)}</b>: ${c.kern}.`).join(' ')
  });
});

// ---------- Begrippen ----------
// 'begrip|betekenis' (po = basisschool, vo = onderbouw)
// andere woorden die ook goed zijn bij een getypt begrip
// keuring 27-12: zelfde begrip als ander woord of andere woordsoort telt ook goed (zelfde lijst als de canonvragen)
const BEGRIP_ALT = {stadstaat:['polis','een polis','griekse stadstaat','de polis'],edelman:['edele','edelen','edelvrouw','heer','leenheer','adel','edellieden','edelman'],
 neutraal:['neutraliteit','de neutraliteit','neutraal blijven'], onafhankelijk:['onafhankelijkheid','de onafhankelijkheid'],
 collaboratie:['collaboreren'], bezetting:['bezet','bezetten'], bevrijding:['bevrijden','bevrijd'],
 bekeren:['bekering','de bekering'], centralisatie:['centraliseren'], emancipatie:['emanciperen'], dekolonisatie:['dekoloniseren'],
 industrialisatie:['industrialiseren'], ontzuiling:['ontzuilen'],
 VOC:['verenigde oost-indische compagnie','de verenigde oost-indische compagnie','verenigde oostindische compagnie','de verenigde oostindische compagnie','v.o.c.','v.o.c','oost-indische compagnie','oostindische compagnie','de oost-indische compagnie'], WIC:['west-indische compagnie','de west-indische compagnie','geoctrooieerde west-indische compagnie','westindische compagnie','de westindische compagnie','w.i.c.','w.i.c'],
 Opstand:['tachtigjarige oorlog','de tachtigjarige oorlog','80-jarige oorlog','de 80-jarige oorlog'],
 'scheiding der machten':['trias politica','de trias politica','machtenscheiding','scheiding van de machten','scheiding van machten'],
 kiesrecht:['stemrecht','het stemrecht'], watersnoodramp:['watersnood','de watersnood','watersnoodramp van 1953','de watersnoodramp van 1953','watersnood van 1953','stormvloed','de stormvloed'], 'Europese Unie':['eu','de eu'],
 Jodenster:['davidster','de davidster','jodensterren'], Holocaust:['shoah','de shoah'], Vikingen:['noormannen','de noormannen','viking','de viking'],
 vazal:['leenman','de leenman'], leenstelsel:['feodalisme','het feodalisme','feodaal stelsel','het feodaal stelsel','feodale stelsel','het feodale stelsel'],
 nationaalsocialisme:['nazisme','het nazisme'], veeteelt:['veehouderij','de veehouderij'], Hanze:['hanzeverbond','het hanzeverbond','hanzesteden','de hanzesteden','het verbond van hanzesteden'],
 'jager-verzamelaar':['jagers-verzamelaars','jagers verzamelaars','de jagers-verzamelaars','jagers en verzamelaars','jager en verzamelaar','jager verzamelaar'], Germanen:['germaan','de germaan'], Romeinen:['romein','de romein'],
 Deltawerken:['deltawerk','het deltawerk'], grafgift:['grafgeschenk','grafgiften','grafgeschenken'], kasteel:['burcht','de burcht'],
 pelgrim:['bedevaartganger','pelgrims','bedevaartgangers'], boekdrukkunst:['boekdrukken','het boekdrukken','drukkunst','de drukkunst'],
 'Franse tijd':['franse overheersing','de franse overheersing'], stoommachine:['stoommotor','de stoommotor'], horige:['lijfeigene','horigen','lijfeigenen'],
 'polytheïsme':['veelgodendom','het veelgodendom','polytheisme'], 'monotheïsme':['monotheisme'], missionaris:['zendeling','de zendeling','missionarissen','zendelingen'],
 crisis:['economische crisis','de economische crisis','crisistijd'],
 // kc31b (2-1-2027): goede antwoorden die fout telden (tegen-1.tsv)
 verzet:['verzetsstrijder','verzetsstrijders','verzetsmensen','verzetsman','verzetsvrouw','verzetsgroep','ondergrondse','de ondergrondse','het verzet'],
 landbouw:['akkerbouw','de akkerbouw'], arbeider:['werknemer','werknemers','fabrieksarbeider','fabrieksarbeiders','loonarbeider','loonarbeiders','werkman','arbeiders'],
 geus:['geuzen','watergeus','watergeuzen','de geuzen','de watergeuzen'], reformatie:['hervorming','de hervorming','kerkhervorming','de kerkhervorming','de reformatie'],
 'verlicht absolutisme':['verlicht despotisme','het verlicht despotisme','het verlicht absolutisme'], totalitarisme:['totalitaire staat','een totalitaire staat','totalitair systeem','totalitair','een totalitair systeem']};
const BEGRIPPEN = {
 1:{po:['jager-verzamelaar|iemand die leeft van jagen, vissen en planten zoeken','nomade|iemand die geen vaste woonplaats heeft en rondtrekt','landbouw|het verbouwen van gewassen zoals graan','veeteelt|het houden van dieren zoals koeien, schapen en geiten','hunebed|een grafkamer van grote zwerfkeien','prehistorie|de tijd waarin mensen nog niet konden schrijven','archeoloog|iemand die resten uit het verleden opgraaft en onderzoekt','steentijd|de lange periode waarin mensen hun werktuigen vooral van steen maakten','grafgift|een voorwerp dat bij een dode in het graf werd gelegd','zwerfkei|een grote steen, in de ijstijd meegevoerd door het ijs'],
    vo:['landbouwsamenleving|een samenleving waarin de meeste mensen leven van het verbouwen van gewassen en het houden van vee','vuursteen|harde steen waarvan werktuigen zoals bijlen en messen werden gemaakt','landbouwrevolutie|de overgang van jagen en verzamelen naar landbouw en een vaste woonplaats']},
 2:{po:['Romeinen|het volk uit Rome dat een groot rijk veroverde','limes|de grens van het Romeinse Rijk, in Nederland langs de Rijn','castellum|een Romeins fort langs de grens','Germanen|volken die ten noorden van de Rijn woonden','democratie|een bestuur waarbij het volk meebeslist','tempel|een gebouw waarin goden werden vereerd','keizer|de hoogste heerser van het Romeinse Rijk','gladiator|een man die in een arena vocht voor het publiek','aquaduct|een waterleiding waarmee de Romeinen water naar hun steden brachten'],
    vo:['bronstijd|de periode waarin mensen werktuigen gingen maken van brons','stadstaat|een stad die met het land eromheen een eigen staat vormt, zoals Athene','burgerschap|de rechten en plichten die je hebt als lid van een staat','romanisering|het overnemen van de Romeinse manier van leven door andere volken','monotheïsme|het geloof in één god','polytheïsme|het geloof in meerdere goden','filosoof|iemand die nadenkt over de wereld en zoekt naar verklaringen']},
 3:{po:['monnik|een man die in een klooster leeft voor zijn geloof','klooster|een gebouw waar monniken of nonnen samenwonen en bidden','ridder|een soldaat te paard die zijn heer diende','bekeren|iemand overhalen een ander geloof aan te nemen','hofstelsel|een systeem waarbij boeren op het land van een heer werken','horige|een boer die voor een heer werkte en niet weg mocht','leenstelsel|een heer geeft land aan een leenman voor trouw en hulp','abt|het hoofd van een klooster','non|een vrouw die in een klooster leeft voor haar geloof','Vikingen|zeevaarders uit Scandinavië die kusten plunderden en handel dreven'],
    vo:['vazal|iemand die land in leen kreeg van een heer en hem trouw beloofde','feodaal|georganiseerd volgens het leenstelsel, met heren en vazallen','zelfvoorzienend|alles wat je nodig hebt zelf maken en verbouwen, zonder handel','islam|het geloof dat in de zevende eeuw door de profeet Mohammed werd verkondigd','domein|het landgoed van een heer met een hof en akkers','missionaris|iemand die andere volken bekeert tot zijn geloof']},
 4:{po:['stadsrechten|rechten die een stad kreeg, zoals een eigen bestuur en markt','gilde|een vereniging van ambachtslieden met hetzelfde beroep','ambacht|een beroep waarbij je met je handen iets maakt','kruistocht|een tocht van christelijke ridders om Jeruzalem te veroveren','Hanze|een samenwerking van handelssteden rond de Noordzee en Oostzee','kasteel|een versterkt huis van een edelman','stadsmuur|een muur rond een stad om die te beschermen tegen aanvallen','pelgrim|iemand die een reis maakt naar een heilige plaats','edelman|iemand van adel die land en macht had'],
    vo:['burgerij|de inwoners van een stad met burgerrecht, zoals kooplieden en ambachtslieden','centralisatie|het bundelen van de macht bij één centraal bestuur','investituurstrijd|de strijd tussen paus en keizer over wie bisschoppen mocht benoemen','staatsvorming|het ontstaan van een staat met één bestuur, één wet en één leger','agrarisch-urbane samenleving|een samenleving met zowel boeren op het platteland als steden met handel']},
 5:{po:['ontdekkingsreis|een reis naar onbekende gebieden over zee','boekdrukkunst|het drukken van boeken met losse letters, uitgevonden rond 1450','renaissance|de tijd waarin men de kunst van Grieken en Romeinen herontdekte','beeldenstorm|het vernielen van beelden in katholieke kerken in 1566','protestant|een christen die zich afkeerde van de katholieke kerk','Opstand|de strijd van de Nederlanden tegen de Spaanse koning','geus|een opstandeling die tegen de Spaanse koning vocht','ketter|iemand die iets anders gelooft dan de kerk leert','kompas|een instrument met een naald die naar het noorden wijst'],
    vo:['reformatie|de beweging die de kerk wilde veranderen, waardoor protestantse kerken ontstonden','humanisme|een beweging van geleerden die de klassieke teksten bestudeerden en de mens centraal zetten','expansie|uitbreiding van macht of gebied','aflaat|een bewijs van de kerk dat je minder straf kreeg voor je zonden','inquisitie|een rechtbank van de katholieke kerk die ketters vervolgde']},
 6:{po:['regent|een rijke burger die de stad of het land bestuurde','Republiek|een land zonder koning, zoals de Zeven Verenigde Nederlanden','stadhouder|de legeraanvoerder en belangrijkste bestuurder van een gewest in de Republiek','Gouden Eeuw|de zeventiende eeuw, toen de Republiek rijk werd door handel','kolonie|een gebied ver weg dat door een ander land wordt bestuurd','plantage|een grote boerderij in de koloniën met tot slaaf gemaakte arbeiders','VOC|het Nederlandse handelsbedrijf voor Azië, vanaf 1602','WIC|het Nederlandse handelsbedrijf voor Afrika en Amerika, vanaf 1621','specerijen|kruiden zoals peper, kruidnagel en nootmuskaat uit Azië'],
    vo:['absolutisme|een bestuursvorm waarbij een vorst alle macht heeft','handelskapitalisme|een economie waarin kooplieden geld investeren in handel om winst te maken','aandeelhouder|iemand die een deel van een bedrijf bezit en meedeelt in de winst','wetenschappelijke revolutie|de verandering waarbij kennis werd gezocht met waarnemingen en proeven','monopolie|het recht om als enige te handelen in een product of gebied']},
 7:{po:['pruik|kunstmatig haar dat rijke mensen droegen','verlichting|een stroming die vond dat mensen hun verstand moesten gebruiken','revolutie|een snelle, grote verandering, vaak met geweld tegen het bestuur','patriot|iemand die in de achttiende eeuw meer invloed voor burgers wilde','slavernij|het bezitten en verhandelen van mensen alsof ze eigendom zijn','guillotine|een valbijl waarmee tijdens de Franse Revolutie veel mensen werden onthoofd','Franse tijd|de periode van 1795 tot 1813, onder Franse invloed of bestuur'],
    vo:['abolitionisme|de beweging die de slavernij wilde afschaffen','grondrechten|rechten die voor iedereen gelden, zoals vrijheid van meningsuiting','scheiding der machten|het verdelen van de macht over wetgevende, uitvoerende en rechtsprekende organen','ancien régime|de oude orde voor de Franse Revolutie, met een vorst, adel en geestelijkheid','verlicht absolutisme|een bestuur waarbij een vorst alle macht heeft, maar regeert volgens de ideeën van de verlichting']},
 8:{po:['Keti Koti|het feest en de herdenking van het einde van de slavernij','industrialisatie|het ontstaan van fabrieken waar machines producten maken','stoommachine|een machine die werkt op stoom van verwarmd water','fabriek|een gebouw waar met machines veel producten tegelijk worden gemaakt','grondwet|de belangrijkste wet van een land, waar andere wetten zich aan moeten houden','kinderarbeid|werk dat kinderen moeten doen in plaats van naar school te gaan','kiesrecht|het recht om te stemmen bij verkiezingen','arbeider|iemand die voor loon werkt, bijvoorbeeld in een fabriek','vakbond|een vereniging van werknemers die opkomt voor betere lonen en werktijden','leerplicht|de regel dat kinderen naar school moeten; in Nederland sinds 1901'],
    vo:['sociale kwestie|de vraag hoe de slechte leef- en werkomstandigheden van arbeiders konden verbeteren','imperialisme|het streven van landen om gebieden in andere werelddelen te veroveren','emancipatie|het streven van een groep naar gelijke rechten','liberalisme|een stroming die vindt dat de overheid de vrijheid van mensen zo min mogelijk moet beperken','socialisme|een stroming die opkomt voor de arbeiders en gelijkheid wil','ministeriële verantwoordelijkheid|ministers zijn verantwoordelijk voor wat de regering doet, niet de koning']},
 9:{po:['wereldoorlog|een oorlog waarin landen uit de hele wereld meevechten','neutraal|niet meedoen aan een oorlog en geen partij kiezen','bezetting|een land is door een vijandelijk leger ingenomen','verzet|mensen die in het geheim tegen de bezetter vechten','onderduiken|je verstoppen zodat de vijand je niet kan vinden','Holocaust|de moord op ongeveer zes miljoen Joden door de nazi\'s','Jodenster|een gele ster die Joden in de oorlog verplicht op hun kleding moesten dragen','Hongerwinter|de winter van 1944-1945 waarin in het westen van Nederland veel mensen honger leden','bevrijding|het einde van de bezetting; op 5 mei vieren we dat Nederland vrij is'],
    vo:['totalitarisme|een systeem waarin één partij alle macht heeft en het hele leven van mensen controleert','nationaalsocialisme|de racistische ideologie van Hitler en de nazi\'s','propaganda|eenzijdige informatie om mensen te beïnvloeden','genocide|het opzettelijk vermoorden van een heel volk of een hele groep','crisis|een tijd waarin het economisch slecht gaat en veel mensen werkloos zijn','collaboratie|samenwerken met de vijand of de bezetter','dekolonisatie|het onafhankelijk worden van koloniën']},
 10:{po:['Deltawerken|dammen en stormvloedkeringen die Zeeland en Zuid-Holland beschermen tegen de zee','welvaart|de mate waarin mensen genoeg geld en spullen hebben','gastarbeider|iemand die uit een ander land kwam om hier tijdelijk te werken','Europese Unie|een samenwerking van Europese landen','onafhankelijk|een land bestuurt zichzelf en is geen kolonie meer','internet|een wereldwijd netwerk van computers','watersnoodramp|de overstroming van februari 1953 in Zeeland en Zuid-Holland','euro|de munt die Nederland sinds 2002 deelt met andere landen van de Europese Unie'],
    vo:['Koude Oorlog|de spanning tussen de Verenigde Staten en de Sovjet-Unie na 1945, zonder rechtstreekse oorlog','verzorgingsstaat|een staat die zorgt voor inkomen en zorg als je ziek, oud of werkloos bent','pluriforme samenleving|een samenleving met veel verschillende groepen, geloven en meningen','Europese integratie|het steeds nauwer samenwerken van Europese landen','IJzeren Gordijn|de grens die Europa na 1945 verdeelde in een oostelijk en een westelijk deel','ontzuiling|het verdwijnen van de scheiding van de samenleving in zuilen']}
};
// Begrippen die te dicht bij elkaar liggen om elkaars foute keuze te zijn (één goed antwoord).
const NIET_SAMEN = {humanisme:['renaissance'],renaissance:['humanisme']};
const magSamen = (x,y) => !(NIET_SAMEN[x.b]||[]).includes(y.b);
const begr = (k,lv) => (BEGRIPPEN[k][lv]||[]).map(x=>{ const [b,u]=x.split('|'); return {b,u} });
function begripLD(n,k,lv){
  const eigen=begr(k,lv).concat(lv==='vo'?begr(k,'po'):[]);
  const anderen=()=>eigen.concat(begr(k===1?2:k-1,lv),begr(k===10?9:k+1,lv));
  // klas 3 (niveau 11-12): de begrippen van het examen; basisschoolwoorden hoogstens 1 op de 5 keer (kwaliteitscontrole 1-1)
  const alleenVo=begr(k,lv), kiesLijst=r=>n>=11&&lv==='vo'&&alleenVo.length>=4&&r.f()>=.2?alleenVo:eigen;
  return MC({id:`B${n}.tv${k}`,niv:n,dom:'B',sub:'tv'+k,tv:k,naam:`Begrippen bij tijdvak ${k}: ${TV(k).naam}`,open:true,
    uitleg:`Bij de tijd van ${tvKlein(TV(k))} horen begrippen. Bijvoorbeeld: ${eigen.slice(0,3).map(x=>x.b).join(', ')}. Ken je ze, dan begrijp je de verhalen beter.`,
    maak:r=>{ const x=r.pick(kiesLijst(r)), vraagB=`Welk begrip hoort bij deze uitleg?<br><i>${Cap(x.u)}.</i>`, basis={kern:'begrip '+x.b,open:x.b,alt:[x.b.toLowerCase(),'de '+x.b,'het '+x.b,'een '+x.b].concat(BEGRIP_ALT[x.b]||[]),uitleg:`${Cap(x.b)}: ${x.u}.`};
      // om en om: van uitleg naar begrip, of van begrip naar uitleg (typen vraagt altijd het begrip)
      if(r.ja()) return Object.assign({vraag:`Wat betekent <b>${x.b}</b>?`,openVraag:vraagB,goed:Cap(x.u),...FB(anderen().filter(y=>y.b!==x.b&&magSamen(x,y)),y=>Cap(y.u),y=>`Dat is de betekenis van ${y.b}.`)},basis);
      return Object.assign({vraag:vraagB,goed:x.b,...FB(anderen().filter(y=>y.b!==x.b&&magSamen(x,y)),y=>y.b,y=>`Dat klopt niet. ${Cap(y.b)}: ${y.u}.`)},basis) },
    koppel:(v,r)=>{ const ks=r.shuffle(kiesLijst(r)).slice(0,4); return {vraag:'Koppel elk begrip aan de goede betekenis.',paren:ks.map(x=>[x.b,Cap(x.u)])} }
  });
}
for(let n=1;n<=12;n++){
  const ks = n===8 ? [10,1,2,3,4,5,6,7,8,9] : n>=2&&n<=7 ? FOCUS[n].concat(FOCUS[n-1]) : FOCUS[n];
  ks.forEach(k=>begripLD(n,k,n>=9?'vo':'po'));
}
