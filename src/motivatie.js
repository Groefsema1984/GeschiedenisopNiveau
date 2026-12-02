// ===== Motivatie: weekdoel, oefenreeks over dagen en "dit kun je nu" na een ronde =====
// Rustig en volwassen: geen vlammetjes of puntenregen, wel zichtbaar maken dat regelmatig oefenen werkt.
const WEEKDOELEN = [30,45,60,90];          // minuten per week
const OEFENDAG_SEC = 300;                  // een dag telt als oefendag vanaf 5 minuten oefenen
const weekdoel = () => WEEKDOELEN.includes(+S.weekdoel)?+S.weekdoel:45;
const weekMin = (w=weekId()) => Math.round(((S.week||{})[w]||0)/60);
const dagSleutel = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const oefendag = d => ((S.dag||{})[dagSleutel(d)]||0)>=OEFENDAG_SEC;
// Oefendagen op rij. Zaterdag en zondag breken de reeks niet (tellen wel mee als je dan oefent).
// Vandaag nog niet geoefend? Dan loopt de reeks van gisteren nog door.
function oefenReeks(){
  const d=new Date(); if(!oefendag(d)) d.setDate(d.getDate()-1); let n=0;
  for(let i=0;i<400;i++){ if(oefendag(d)) n++; else if(d.getDay()!==0&&d.getDay()!==6) break; d.setDate(d.getDate()-1) }
  return n;
}
// weken op rij met het weekdoel gehaald (deze week telt mee zodra het doel gehaald is)
function weekReeks(){
  const d=new Date(); let n=0; if(weekMin(weekId(d))>=weekdoel()) n++;
  for(let i=0;i<104;i++){ d.setDate(d.getDate()-7); if(weekMin(weekId(d))>=weekdoel()) n++; else break }
  return n;
}
function zetWeekdoel(v){ S.weekdoel=+v; bewaar(); melding(`Je weekdoel is nu ${v} minuten.`); if(scherm==='home') go('home') }
function weekKaart(){
  const m=weekMin(), doel=weekdoel(), r=oefenReeks(), w=weekReeks();
  const ma=new Date(); ma.setDate(ma.getDate()-((ma.getDay()+6)%7));
  const dagen=['ma','di','wo','do','vr','za','zo'].map((t,i)=>{ const d=new Date(ma); d.setDate(ma.getDate()+i); const vandaagIs=dagSleutel(d)===dagSleutel(new Date());
    return `<span class="wdag ${oefendag(d)?'ja':''} ${vandaagIs?'nu':''}" title="${oefendag(d)?'Geoefend':'Nog niet (of minder dan 5 minuten)'}">${t}</span>` }).join('');
  return `<div class="kaart weekkaart"><h3 class="kaartkop">Deze week</h3>
    <div class="minirij"><span>Weekdoel</span>${balk(100*m/doel,m>=doel?'var(--goed)':'')}<b>${m}</b><small>van ${doel} min</small></div>
    <div class="wdagen">${dagen}</div>
    <p class="klein" style="margin:10px 0 0">${m>=doel?'<b>Weekdoel gehaald.</b> ':''}${r?`${r} oefendag${r===1?'':'en'} op rij`:'Oefen vandaag 5 minuten om een reeks te starten'}${w>1?` · ${w} weken op rij je weekdoel gehaald`:''}.</p>
    <label class="klein zacht" style="display:flex;gap:8px;align-items:center;margin-top:10px">Mijn weekdoel <select onchange="zetWeekdoel(this.value)" style="max-width:150px">${WEEKDOELEN.map(x=>`<option value="${x}" ${x===doel?'selected':''}>${x} minuten</option>`).join('')}</select></label></div>`;
}
// Na een ronde: welke leerdoelen kun je nu (net boven de 80%), en welke gingen flink vooruit.
function onthoudBegin(it){ if(SES&&SES.start&&SES.start.ld&&it&&it.ld&&!(it.ld in SES.start.ld)) SES.start.ld[it.ld]=Math.round(ldS(it.ld).b||0) }
function ditKunJeNuHtml(){
  if(!SES||!SES.start||!SES.start.ld) return '';
  const l=Object.entries(SES.start.ld).map(([k,v])=>({k,v,w:Math.round(ldS(k).b||0)})).filter(x=>LD[x.k]);
  const nu=l.filter(x=>x.v<DREMPEL&&x.w>=DREMPEL), beter=l.filter(x=>x.w<DREMPEL&&x.w-x.v>=10);
  const m=weekMin(), doel=weekdoel();
  const regels=[];
  if(nu.length) regels.push(`<div class="ditkan"><span class="eyebrow">Dit kun je nu</span><ul>${nu.map(x=>`<li><b>${esc(LD[x.k].naam)}</b> <span class="zacht">${x.w}%</span></li>`).join('')}</ul></div>`);
  if(beter.length) regels.push(`<div class="ditkan"><span class="eyebrow">Flink vooruit</span><ul>${beter.slice(0,3).map(x=>`<li>${esc(LD[x.k].naam)} <span class="zacht">${x.v}% → ${x.w}%</span></li>`).join('')}</ul></div>`);
  regels.push(`<p class="klein zacht" style="margin:12px 0 0">Deze week ${m} van ${doel} minuten${m>=doel?' · weekdoel gehaald':''}${oefenReeks()>1?` · ${oefenReeks()} oefendagen op rij`:''}.</p>`);
  return `<div style="text-align:left;margin:16px 0">${regels.join('')}</div>`;
}
