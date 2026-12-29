// ===== Filmpjes terug in de apps (Sander 29-12, "Ja, alle drie"; gedeeld in de zes motorvakken, zie tools/motortest.js) =====
// films.js van het vak laadt de filmlijst (FILMS, in Geschiedenis UFILMS) en tekent het filmpje. Dit bestand voegt toe:
// 1. Kijkvraag: is een filmpje met vragen (films.json, veld vragen: 'vraag|goed|fout[|fout[|fout]]|seconde|uitleg') uitgekeken,
//    dan volgt één vraag over wat er te zien was. Bij een fout: een knop om terug te kijken vanaf die seconde.
//    Vragen tijdens of vlak na een filmpje helpen beter onthouden en minder wegdromen (Szpunar, Khan en Schacter 2013).
// 2. Herhaling: in een herhaalvraag komt het leerdoel terug zonder filmpje (zelf ophalen werkt beter dan opnieuw kijken,
//    Roediger en Karpicke 2006). Gaat die fout, dan staat het filmpje erbij als hulp (hoogstens 1x per dag per leerdoel).
// 3. Meting, zoals werkvormen meten (proefGroep in kwaliteit.js): thuis krijgt bij het filmmoment (2 fouten op een leerdoel)
//    de helft het filmpje met kijkvraag (groep n) en de andere helft alleen de uitleg (groep o). Beide groepen krijgen daarna
//    dezelfde makkelijkere vraag. Vanaf dat moment dragen de vragen van dat leerdoel proef.film mee; de server vergelijkt de
//    eerste herhaling na 2 en 7 dagen (kwaliteit.js op de server, PROEVEN). Er gaat niets nieuws naar de server: alleen
//    de groepsletter in het bestaande veld proef. Wat het kind bij de kijkvraag antwoordt, blijft op dit apparaat.
function kvFilms(){
  try{ if(typeof UFILMS!=='undefined'&&UFILMS&&UFILMS.perId) return UFILMS }catch(e){}
  try{ if(typeof FILMS!=='undefined'&&FILMS&&FILMS.perId) return FILMS }catch(e){}
  return null;
}
// 'vraag|goed|fout[|fout[|fout]]|seconde|uitleg' -> {vraag,goed,fout,sec,uitleg}; 1 tot 3 foute antwoorden
function kvLees(s){
  const p=String(s==null?'':s).split('|').map(x=>x.trim()), n=p.length;
  if(n<5||n>7||!p[0]||!p[1]) return null;
  const sec=Number(p[n-2]), fout=p.slice(2,n-2).filter(Boolean);
  if(!fout.length||fout.length!==n-4||!(sec>=0)||fout.includes(p[1])) return null;
  return {vraag:p[0],goed:p[1],fout,sec:Math.floor(sec),uitleg:p[n-1]};
}
function kvVragen(f){ return (f&&Array.isArray(f.vragen)?f.vragen:[]).map(kvLees).filter(Boolean) }
const kvTijd=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
// welke vraag: om de beurt (lokaal geteld per filmpje), zodat een kind bij opnieuw kijken een andere vraag krijgt
function kvKies(f){
  const l=kvVragen(f); if(!l.length) return null;
  const d=filmLocal(), k=(d.k&&d.k[f.id])||0; filmLocalZet(x=>{ x.k=Object.assign({},x.k,{[f.id]:k+1}) });
  return l[k%l.length];
}
function kvHtml(q){
  const opts=[q.goed,...q.fout].map((t,i)=>({t,goed:i===0})), mix=opts.map(o=>[Math.random(),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const lab=typeof keuzeLabels==='function'?keuzeLabels(mix.length):mix.map((_,i)=>'ABCD'[i]);
  return {mix,html:`<span class="eyebrow">Kijkvraag</span><p class="kvvraag">${esc(q.vraag)}</p><div class="kvopties">${mix.map((o,i)=>`<button class="knop zacht klein kvoptie" type="button" data-kv="${i}"><b>${esc(lab[i]||'')}</b> ${esc(o.t)}</button>`).join('')}</div><div class="kvfb" aria-live="polite"></div>`};
}
// na het uitkijken: de kijkvraag onder het filmpje, boven "Probeer er nu zelf een" (die knop blijft altijd te kiezen)
document.addEventListener('ended',e=>{
  const v=e.target; if(!v||!v.dataset||!v.dataset.film||!v.parentNode) return;
  const F=kvFilms(), f=F&&F.perId[v.dataset.film]; if(!f||v.parentNode.querySelector('.kijkvraag')) return;
  const q=kvKies(f); if(!q) return;
  const blok=document.createElement('div'); blok.className='kijkvraag'; blok.setAttribute('role','group'); blok.setAttribute('aria-label','Kijkvraag');
  const k=kvHtml(q); blok.innerHTML=k.html; blok._kv={q,mix:k.mix,v};
  const na=v.parentNode.querySelector('.filmna'); if(na) v.parentNode.insertBefore(blok,na); else v.parentNode.appendChild(blok);
  try{ if(typeof oefenVormen==='function'){ const h=oefenVormen(); if(h){ h.push('mc'); if(h.length>10) h.shift() } } }catch(x){}   /* telt als meerkeuze: nooit 3x achter elkaar */
  try{ blok.querySelector('.kvoptie').focus({preventScroll:true}) }catch(x){}
},true);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('.kvoptie'); if(!b) return;
  const blok=b.closest('.kijkvraag'), x=blok&&blok._kv; if(!x||blok.dataset.klaar) return; blok.dataset.klaar='1';
  const o=x.mix[+b.dataset.kv]; if(!o) return;
  blok.querySelectorAll('.kvoptie').forEach((k,i)=>{ k.disabled=true; if(x.mix[i].goed) k.classList.add('kvgoed'); else if(k===b) k.classList.add('kvfout') });
  const fb=blok.querySelector('.kvfb');
  fb.innerHTML=o.goed?`<p><b>Goed gezien!</b> ${esc(x.q.uitleg)}</p>`:`<p><b>Het goede antwoord is: ${esc(x.q.goed)}.</b> ${esc(x.q.uitleg)}</p><p><button class="knop zacht klein kvterug" type="button">Kijk terug vanaf ${kvTijd(x.q.sec)}</button></p>`;
  const t=fb.querySelector('.kvterug'); if(t) t.onclick=()=>{ try{ x.v.currentTime=x.q.sec; x.v.play() }catch(y){} };
  const na=blok.parentNode&&blok.parentNode.querySelector('.filmna'); if(na) na.hidden=false;
});
(function(){ if(typeof document==='undefined'||document.getElementById('kvStijl')) return; const s=document.createElement('style'); s.id='kvStijl';
  s.textContent='.kijkvraag{margin-top:12px}.kijkvraag .kvvraag{font-weight:600;margin:4px 0 8px}.kvopties{display:flex;flex-direction:column;gap:6px}.kvoptie{text-align:left;justify-content:flex-start}.kvoptie.kvgoed{outline:2px solid var(--goed)}.kvoptie.kvfout{outline:2px solid var(--fout)}.kvfb p{margin:8px 0 0}.filmhulp summary{list-style:none;cursor:pointer;display:inline-block}.filmhulp summary::-webkit-details-marker{display:none}.filmhulp[open] summary{margin-bottom:8px}';
  (document.head||document.documentElement).appendChild(s) })();
// meting: de groep van dit kind voor het filmpje bij dit leerdoel ('' = doet niet mee: school, pilot, demo of zonder account)
function filmMeetGroep(ld){ return typeof proefGroep==='function'?proefGroep(ld,'film'):'' }
// het filmmoment begint: groep onthouden, zodat de vragen van dit leerdoel voortaan proef.film meedragen
function filmMeetStart(ld){ const g=filmMeetGroep(ld); if(g) filmLocalZet(x=>{ x.p=Object.assign({},x.p,{[ld]:g}) }); return g }
function filmMeetTag(ld){ const g=filmMeetGroep(ld), p=filmLocal().p; return g&&p&&p[ld]===g?g:'' }
if(typeof maakItem==='function'){
  const maakItemZonderFilm=maakItem;
  maakItem=function(ldId,opt){
    const it=maakItemZonderFilm(ldId,opt);
    try{ const g=it&&filmMeetTag(ldId); if(g){ it.proef=Object.assign({},it.proef||{},{film:g}); if(it.pi==null) it.pi=0 } }catch(e){}
    return it;
  };
}
// groep o: alleen de uitleg (de eerste zin van de uitleg van het leerdoel) en dezelfde makkelijkere vraag als groep n
function filmZonderKaart(ld){
  const zin=filmZin(ld), probeer=LD[ld]&&scherm==='quiz'&&SES&&SES.soort==='oefen';
  if(!zin&&!probeer) return '';
  return `<div class="filmkaart"><span class="eyebrow">Uitleg</span>${zin?`<p>${zin}</p>`:''}${probeer?`<p><button class="knop klein" type="button" onclick="filmProbeer('${ld}')">Probeer er nu zelf een →</button></p>`:''}</div>`;
}
// herhaling: bij een fout het filmpje achter een hulpknop (niet als dit leerdoel in de meting in groep o zit). De dag telt zodra de knop er staat,
// ook als het kind niet kijkt: hoogstens 1x per dag per leerdoel. De meting kijkt naar het eerste antwoord op de herhaalvraag, dus vóór deze hulp.
function filmHulp(it){
  const f=filmVoorLd(it.ld); if(!f||filmMeetTag(it.ld)==='o') return '';
  const d=filmLocal(); if(d.a&&d.a[it.ld]===filmDag()) return '';
  filmLocalZet(x=>{ x.a=Object.assign({},x.a,{[it.ld]:filmDag()}) });
  return `<details class="filmkaart filmhulp"><summary class="knop zacht klein">Hulp: bekijk het filmpje "${esc(f.titel)}"</summary>${filmBeeld(f,it.ld)}</details>`;   /* een hulpknop: het kind kiest zelf (expertise-omkering, Kalyuga 2007) */
}
// kaartje in de feedback bij een fout antwoord (ui.js toonFeedback)
function filmNaFout(it){
  if(!it||!kvFilms()||typeof SES==='undefined'||!SES||['voorbeeld','succes','spiegel'].includes(it.bron)) return '';
  if(it.bron==='onderhoud'||it.bron==='herhaal') return filmHulp(it);
  if(typeof ldS==='function'&&ldS(it.ld).hd) return '';   // leerdoel was al eens beheerst: geen uitgewerkt voorbeeld meer (expertise-omkering, Kalyuga 2007); de motor stapt zelf terug
  SES.ldFout=SES.ldFout||{}; const n=SES.ldFout[it.ld]=(SES.ldFout[it.ld]||0)+1;
  if(n<FILM_FOUTEN) return ''; const f=filmVoorLd(it.ld); if(!f) return '';
  const d=filmLocal(); if(d.a&&d.a[it.ld]===filmDag()) return '';
  filmLocalZet(x=>{ x.a=Object.assign({},x.a,{[it.ld]:filmDag()}) });
  if(filmMeetStart(it.ld)==='o') return filmZonderKaart(it.ld);
  const zin=filmZin(it.ld);
  /* "Probeer er nu zelf een" meteen zichtbaar, net als in groep o: ook wie het filmpje niet (uit)kijkt, krijgt de makkelijkere vraag (keuring 16) */
  return `<div class="filmkaart"><span class="eyebrow">Uitlegfilmpje</span>${zin?`<p>${zin}</p>`:''}<p class="klein zacht">In het filmpje "${esc(f.titel)}" zie je hoe het werkt.</p>${filmBeeld(f,it.ld).replace('<p class="filmna" hidden>','<p class="filmna">')}</div>`;
}
