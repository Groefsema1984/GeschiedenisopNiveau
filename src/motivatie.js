// Naam van een niveau: een vak kan globaal nivNaam(n) geven (bijv. 'groep 6'); anders 'Niveau n'.
function nivTekst(n){ return (typeof nivNaam==='function' && nivNaam(n)) || 'Niveau '+n; }
function hoofdletter(t){ return t.charAt(0).toUpperCase()+t.slice(1); }
// ===== Motivatie: progressiemeter "niveau omhoog", dagenteller en "dit kun je nu" na een ronde =====
// Geen weekdoel meer (keuze Sander): niets om te missen en niets dat terugvalt naar nul. Wel laten zien dat oefenen werkt.
// Rustig en volwassen: geen vlammetjes of puntenregen.
const OEFENDAG_SEC = 300;                  // een dag telt als oefendag vanaf 5 minuten oefenen
const dagSleutel = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const oefendag = d => ((S.dag||{})[dagSleutel(d)]||0)>=OEFENDAG_SEC;
// Dagenteller: alle dagen waarop je 5 minuten of meer oefende. Telt alleen op en gaat nooit terug naar nul.
const oefendagen = () => Object.values(S.dag||{}).filter(s=>s>=OEFENDAG_SEC).length;
// Progressiemeter: hoe ver je op weg bent in je niveau (gemiddelde van de domeinen, zelfde getal als op het startscherm).
function opWeg(n=S.niv){ if(!n) return 0; const l=DOMEINEN.map(d=>domB(n,d.id)); return Math.round(l.reduce((a,b)=>a+b,0)/l.length) }
const toetsDomeinen = n => typeof domsVan==='function'?domsVan(n):DOMEINEN;   // Engels: niet elk domein op elk niveau
const klaarVoorToets = (n=S.niv) => !!n && toetsDomeinen(n).every(d=>domB(n,d.id)>=DREMPEL);
// "Dit beheers je goed. Nog 4 onderdelen tot de toets." (Sander 28-12): hoeveel domeinen staan nog onder de drempel
const nogOnderdelen = (n=S.niv) => toetsDomeinen(n).filter(d=>domB(n,d.id)<DREMPEL).length;
// keuring 16: zet de leerkracht de toets op slot, dan zegt het dashboard dat ook (zoals toetsOpen)
const toetsOpSlot = () => !!(S.klasinst&&S.klasinst.toetsVrij===false);
const klaarTekst = (n=S.niv) => { const k=nogOnderdelen(n), jong=typeof instapJong==='function'&&instapJong(S.klas), kop=jong?'Dit gaat goed!':'Dit beheers je goed.', nog=k===1?'1 onderdeel':k+' onderdelen';   // Sander 28-12: groep 3-4 "Dit gaat goed!", vanaf groep 5 "Dit beheers je goed."
  if(toetsOpSlot()) return k?(jong?`${kop} Nog ${nog}. Daarna opent je juf of meester de toets.`:`${kop} Nog ${nog}, dan zet je juf of meester de toets open.`):`${kop} Je juf of meester zet de toets open.`;   // groep 3-4: zinnen van hooguit 8 woorden (keuring 16)
  if(k) return `${kop} Nog ${nog} tot de toets.`;
  return (typeof klaarVoorToets!=='function'||klaarVoorToets(n))?`${kop} Je kunt de toets maken.`:kop };
// Groei deze week: de stand bij het eerste bezoek van de week onthouden. Alleen vooruitgang wordt getoond, nooit een min.
function groeiWeek(){
  const w=weekId(), p=opWeg();
  if(!S.groei||S.groei.w!==w||S.groei.n!==S.niv) S.groei={w,n:S.niv,p};
  return Math.max(0,p-S.groei.p);
}
function groeiTekst(n,p,g){
  if(S.diplomas&&S.diplomas[n]&&n>=12) return 'Je hebt het hoogste niveau gehaald. Knap gedaan!';
  if(klaarVoorToets(n)&&toetsOpSlot()) return `<b>Je bent klaar voor de toets van ${nivTekst(n)}.</b> Je juf of meester zet de toets open.`;
  if(klaarVoorToets(n)) return `<b>Klaar voor de toets van ${nivTekst(n)}.</b> Haal je hem, dan ga je naar ${nivTekst(n+1)}.`;
  if(g>0) return `Deze week ben je <b>${g}% verder</b> gekomen.`;
  return 'Elke ronde brengt je een stukje verder.';
}
function weekKaart(toets=''){   // toets: het blok van de niveautoets, bovenaan bij Jouw groei (Sander 27-12)
  const n=S.niv, p=opWeg(n), g=groeiWeek(), od=oefendagen(), top=n>=12;
  const ma=new Date(); ma.setDate(ma.getDate()-((ma.getDay()+6)%7));
  const dagen=['ma','di','wo','do','vr','za','zo'].map((t,i)=>{ const d=new Date(ma); d.setDate(ma.getDate()+i); const vandaagIs=dagSleutel(d)===dagSleutel(new Date());
    return `<span class="wdag ${oefendag(d)?'ja':''} ${vandaagIs?'nu':''}" title="${oefendag(d)?'Geoefend':'Nog niet (of minder dan 5 minuten)'}">${t}</span>` }).join('');
  return `<div class="kaart weekkaart groeikaart"><h3 class="kaartkop">Jouw groei</h3>
    <p class="klein" style="margin:0 0 6px">${top?hoofdletter(nivTekst(n)):`Op weg naar <b>${nivTekst(n+1)}</b>`}</p>
    <div class="groeimeter">${balk(p,klaarVoorToets(n)?'var(--goed)':'')}<b>${p}%</b></div>
    <p class="klein" style="margin:8px 0 0">${groeiTekst(n,p,g)}</p>
    ${toets?`<div class="groeitoets">${toets}</div>`:''}
    <div class="wdagen">${dagen}</div>
    <p class="klein" style="margin:10px 0 0">${od?`Je hebt al <b>${od} oefendag${od===1?'':'en'}</b>.`:'Oefen 5 minuten en je eerste oefendag staat erop.'} Elke dag dat je 5 minuten oefent, telt erbij.</p></div>`;
}
// Na een ronde: welke leerdoelen kun je nu (net boven de 80%), en welke gingen flink vooruit.
function onthoudBegin(it){ if(SES&&SES.start&&SES.start.ld&&it&&it.ld&&!(it.ld in SES.start.ld)) SES.start.ld[it.ld]=Math.round(ldS(it.ld).b||0) }
function ditKunJeNuHtml(){
  if(!SES||!SES.start||!SES.start.ld) return '';
  const l=Object.entries(SES.start.ld).map(([k,v])=>({k,v,w:Math.round(ldS(k).b||0)})).filter(x=>LD[x.k]);
  const nu=l.filter(x=>x.v<DREMPEL&&x.w>=DREMPEL), beter=l.filter(x=>x.w<DREMPEL&&x.w-x.v>=10);
  const n=S.niv, p=opWeg(n), g=groeiWeek(), od=oefendagen();
  const regels=[];
  if(nu.length) regels.push(`<div class="ditkan"><span class="eyebrow">Dit kun je nu</span><ul>${nu.map(x=>`<li><b>${esc(LD[x.k].naam)}</b> <span class="zacht">${x.w}%</span></li>`).join('')}</ul></div>`);
  if(beter.length) regels.push(`<div class="ditkan"><span class="eyebrow">Flink vooruit</span><ul>${beter.slice(0,3).map(x=>`<li>${esc(LD[x.k].naam)} <span class="zacht">${x.v}% → ${x.w}%</span></li>`).join('')}</ul></div>`);
  regels.push(`<p class="klein zacht" style="margin:12px 0 0">${n<12?`Op weg naar ${nivTekst(n+1)}: ${p}%`:`${hoofdletter(nivTekst(n))}: ${p}%`}${g>0?` (deze week +${g}%)`:''}${od?` · ${od} oefendag${od===1?'':'en'}`:''}.</p>`);
  return `<div style="text-align:left;margin:16px 0">${regels.join('')}</div>`;
}
