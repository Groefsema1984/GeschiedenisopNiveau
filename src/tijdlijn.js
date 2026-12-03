// ===== De tijdlijn die volloopt (dashboard) =====
// Zoals de kaart bij Topo op Niveau: tien balken (één per tijdvak) die vollopen met wat de leerling beheerst,
// met per tijdvak een bolletje voor elk canonvenster. Een bolletje kleurt vol als het venster beheerst is
// (80% of meer), half als er al aan gewerkt is, en is gestippeld als het venster op een hoger niveau pas komt.
// Een tijdvak is "beheerst" bij 80% (gemiddelde van alle leerdoelen van dat tijdvak tot en met het eigen niveau).
const tvLds = (k,niv=S.niv) => LDS.filter(l=>l.tv===k&&l.niv<=niv);
function tvB(k,niv=S.niv){ const l=tvLds(k,niv); if(!l.length) return 0; return Math.round(l.reduce((a,x)=>a+ldS(x.id).b,0)/l.length) }
const vensterStand = c => { const x=ldS('C.'+c.nr); return c.niv>S.niv?'later':x.b>=DREMPEL?'af':x.n?'bezig':'nog' };
function tijdlijnKaart(){
  const n=S.niv; const af=CANON.filter(c=>vensterStand(c)==='af').length; const tvAf=TIJDVAKKEN.filter(t=>tvB(t.nr)>=DREMPEL).length;
  const rij=t=>{ const b=tvB(t.nr), vs=CANON.filter(c=>c.tv===t.nr), focus=(FOCUS[n]||[]).includes(t.nr);
    return `<button class="tlrij${b>=DREMPEL?' af':''}${focus?' focus':''}" onclick="go('tijdvak',{tv:${t.nr}})" title="Tijdvak ${t.nr}: ${esc(t.naam)} (${esc(t.jaren)})">
      <span class="tlnr">${t.nr}</span><span class="tlnaam"><b>${esc(t.naam)}</b><small>${esc(t.jaren)}${focus?' · nu aan de beurt':''}</small></span>
      <span class="tlbalk"><i style="width:${b}%"></i></span><span class="tlpct">${b>=DREMPEL?'✓':b+'%'}</span>
      <span class="tlvensters">${vs.map(c=>`<i class="${vensterStand(c)}" title="${c.nr}. ${esc(c.naam)}"></i>`).join('')}</span></button>` };
  return `<div class="kaart tijdlijn"><div class="tlkop"><h3 class="kaartkop">Jouw tijdlijn</h3><span class="zacht klein">${tvAf} van 10 tijdvakken beheerst · ${af} van 50 canonvensters</span></div>
    <div class="tlrijen">${TIJDVAKKEN.map(rij).join('')}</div>
    <p class="tllegenda zacht klein"><span><i class="af"></i>venster beheerst</span><span><i class="bezig"></i>mee bezig</span><span><i class="nog"></i>nog niet geoefend</span><span><i class="later"></i>komt op een hoger niveau</span></p></div>`;
}
SCHERMEN.tijdvak=function(p){
  const k=+p.tv||1, t=TV(k), b=tvB(k), vs=CANON.filter(c=>c.tv===k), n=S.niv;
  const kas=(typeof KA!=='undefined'?KA:[]).filter(a=>a.tv===k);
  const venster=c=>{ const st=vensterStand(c), x=ldS('C.'+c.nr);
    return `<div class="tlvenster ${st}"><span class="vnr">${c.nr}</span><div><b>${esc(c.naam)}</b><small>${esc(String(c.jaar))}${st==='later'?` · komt op niveau ${c.niv}`:x.n?` · ${Math.round(x.b)}%`:''}</small><p>${esc(Cap(c.kern||''))}</p></div>
      ${st==='later'?'<span class="zacht klein">🔒</span>':`<button class="knop zacht klein" onclick="startOefen({modus:'ld',ld:'C.${c.nr}',niv:${Math.min(n,c.niv)}})">${st==='af'?'Herhaal':'Oefen'}</button>`}</div>` };
  return `<section class="foto paginakop tvkop" style="border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button>
     <span class="eyebrow" style="display:block;margin-top:10px">Tijdvak ${k} · ${esc(t.jaren)} · ${b}%</span><h1>${t.ic||''} ${esc(t.naam)}</h1></div></section>
   <div class="wrap smal">
    <div class="kaart"><div class="tlbalk groot"><i style="width:${b}%"></i></div>
     <p class="klein zacht" style="margin:10px 0 14px">${b>=DREMPEL?'Dit tijdvak heb je beheerst. Herhaal af en toe, dan blijft het zitten.':'Bij 80% heb je dit tijdvak beheerst.'}</p>
     <button class="knop vol" onclick="startOefen({modus:'tijdvak',tv:${k}})">Oefen dit tijdvak</button></div>
    <h2 class="sectie">Wat je van dit tijdvak weet</h2>
    <div class="kaart"><ul class="tlkenmerk">${(t.kenmerken||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
    ${n>=9&&kas.length?`<h2 class="sectie">Kenmerkende aspecten</h2><div class="kaart"><ol class="tlkenmerk">${kas.map(a=>`<li value="${a.nr}"><b>${esc(a.ka)}</b>${a.uitleg?`<br><span class="zacht klein">${esc(a.uitleg)}</span>`:''}</li>`).join('')}</ol></div>`:''}
    <h2 class="sectie">Canonvensters (${vs.length})</h2>
    <div class="tlvensterlijst">${vs.map(venster).join('')||'<p class="zacht">Bij dit tijdvak hoort geen canonvenster.</p>'}</div>
    ${typeof regioBijTijdvak==='function'?regioBijTijdvak(k):''}
    <div class="voet" style="justify-content:center;margin-top:24px">${k>1?`<button class="knop rand" onclick="go('tijdvak',{tv:${k-1}})">← Tijdvak ${k-1}</button>`:''}${k<10?`<button class="knop rand" onclick="go('tijdvak',{tv:${k+1}})">Tijdvak ${k+1} →</button>`:''}</div>
   </div>${VOET()}`;
};
