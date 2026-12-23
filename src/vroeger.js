// ===== Vroeger en nu: groep 3-4 (adviesrapport 22-12, Geschiedenis punt 4) =====
// Geschiedenis begint in groep 5. Groep 3 en 4 krijgen hier een kort spel: vroeger en nu, jong en oud, de seizoenen,
// de dag en de eigen familie. Alles wordt vanzelf voorgelezen. Zinnen hooguit 8 woorden. Alleen tikken: drie grote
// keuzes, of plaatjes op volgorde tikken. Nooit meer dan twee keuzevragen achter elkaar. Er wordt niets bewaard.
// Emoji alleen t/m Unicode 11 (oude iPads). Vorm keuzevraag: [vraag, [emoji, keuze, waarom-als-fout] x3, uitleg, onderwerp]; de eerste keuze is goed.
// Vaste plaatjes voor de seizoenen: lente 🌷, zomer ☀️, herfst 🍄, winter 🧤 (geen plaatje dat het antwoord verklapt).
const VN_KIES = [
 ['Wat was er vroeger nog niet?',['📱','Een mobiele telefoon',''],['🐴','Een paard','Paarden waren er vroeger ook al.'],['🍞','Brood','Brood aten mensen vroeger ook al.'],'Mobiele telefoons zijn nog niet zo oud.','ding'],
 ['Wat had oma als kind nog niet?',['📱','Een tablet',''],['⚽','Een bal','Met een bal speelden kinderen vroeger ook.'],['🚲','Een fiets','Fietsen waren er vroeger ook al.'],'Tablets zijn nog maar kort geleden gekomen.','ding'],
 ['Heel lang geleden was er geen stroom. Wat gaf licht?',['🕯️','Een kaars',''],['📺','Een televisie','Een televisie werkt niet zonder stroom.'],['📱','Een telefoon','Een telefoon werkt niet zonder stroom.'],'Vroeger gaf een kaars licht.','licht'],
 ['Heel lang geleden was er geen auto. Hoe reisde je?',['🐴','Met paard en wagen',''],['✈️','Met het vliegtuig','Vliegtuigen kwamen pas na de auto.'],['🛵','Met de scooter','Een scooter kwam pas na de auto.'],'Een paard trok de wagen.','vervoer'],
 ['Vroeger was er geen wasmachine. Hoe waste je?',['🧺','Met de hand',''],['🤖','Met een robot','Robots zijn heel nieuw.'],['🍽️','In de vaatwasser','Een vaatwasser is nieuw. En die is voor borden.'],'Mensen wasten de kleren met de hand.','was'],
 ['Hoe zien heel oude foto\'s eruit?',['📷','Zwart-wit',''],['🌈','Heel erg kleurig','Heel oude foto\'s hadden nog geen kleur.'],['🎬','Met plaatjes die bewegen','Een foto beweegt niet. Dat is een film.'],'Heel oude foto\'s zijn zwart-wit.','foto'],
 ['Waarmee speelden kinderen heel lang geleden?',['🧸','Met een knuffelbeer',''],['🎮','Met een spelcomputer','Spelcomputers zijn pas later gekomen.'],['📱','Met een tablet','Tablets zijn pas later gekomen.'],'Knuffelberen zijn er al heel lang.','speel'],
 ['Wie is het oudst?',['👴','Opa',''],['👦','Een jongen','Een jongen is nog jong.'],['👶','Een baby','Een baby is net geboren.'],'Opa leeft al heel lang.','leeftijd'],
 ['Wie is het jongst?',['👶','Een baby',''],['👩','Mama','Mama is al groot.'],['👵','Oma','Oma is al oud.'],'Een baby is net geboren.','leeftijd'],
 ['Wie was er eerder: jij of opa?',['👴','Opa',''],['🙋','Ik','Opa was er al voordat jij er was.'],['🕑','We waren er tegelijk','Opa was er al veel eerder.'],'Opa werd lang voor jou geboren.','leeftijd'],
 ['Wie is de mama van je papa?',['👵','Je oma',''],['👩','Je tante','Je tante is niet de mama van papa.'],['👧','Je zus','Je zus heeft dezelfde ouders als jij.'],'De mama van papa is je oma.','familie'],
 ['Wie is de papa van je mama?',['👴','Je opa',''],['👨','Je oom','Je oom is niet de papa van mama.'],['👦','Je broer','Je broer heeft dezelfde ouders als jij.'],'De papa van mama is je opa.','familie'],
 ['Wat gebeurt er op je verjaardag?',['🎂','Je wordt een jaar ouder',''],['👶','Je wordt een jaar jonger','Je wordt nooit jonger.'],['🎈','Je blijft net zo oud','Op je verjaardag word je ouder.'],'Elk jaar word je een jaar ouder.','jarig'],
 ['Wanneer vallen de bladeren van de bomen?',['🍄','In de herfst',''],['☀️','In de zomer','In de zomer zijn de bomen groen.'],['🌷','In de lente','In de lente komen er juist blaadjes.'],'In de herfst vallen de bladeren.','seizoen'],
 ['Wanneer kun je een sneeuwpop maken?',['🧤','In de winter',''],['☀️','In de zomer','In de zomer is het warm.'],['🌷','In de lente','In de lente bloeien de bloemen.'],'Sneeuw valt in de winter.','seizoen'],
 ['Welk seizoen komt na de winter?',['🌷','De lente',''],['🍄','De herfst','De herfst komt voor de winter.'],['☀️','De zomer','De zomer komt na de lente.'],'Na de winter komt de lente.','seizoen'],
 ['Wat was eerst: gisteren of morgen?',['⏪','Gisteren',''],['⏩','Morgen','Morgen moet nog komen.'],['🕑','Ze zijn tegelijk','Gisteren is voorbij. Morgen komt nog.'],'Gisteren is al voorbij.','dag'],
 ['Hoe weet je hoe opa vroeger leefde?',['🗣️','Je vraagt het aan opa',''],['📺','Je kijkt tv','Op tv zie je opa niet als kind.'],['🌦️','Je kijkt naar het weer','Het weer vertelt niets over opa.'],'Opa kan zelf vertellen over vroeger.','vertel']
];
// Volgorde tikken: [vraag, [emoji, stap] in de goede volgorde, uitleg, onderwerp]
const VN_VOLG = [
 ['Tik van jong naar oud.',[['👶','Baby'],['👧','Kind'],['👩','Mama'],['👵','Oma']],'Eerst ben je baby. Dan word je groter.','leeftijd'],
 ['Tik de dag op volgorde.',[['🌅','Ochtend'],['☀️','Middag'],['🌙','Avond']],'Ochtend, middag en dan de avond.','dag'],
 ['Tik de seizoenen. Begin bij de lente.',[['🌷','Lente'],['☀️','Zomer'],['🍄','Herfst'],['🧤','Winter']],'Lente, zomer, herfst en dan winter.','seizoen'],
 ['Tik van vroeger naar nu.',[['🐴','Paard en wagen'],['🚂','Trein'],['🚗','Auto']],'Eerst het paard. Toen de trein. Toen de auto.','vervoer'],
 ['Tik van eerst naar later.',[['⏪','Gisteren'],['📍','Vandaag'],['⏩','Morgen']],'Gisteren, vandaag en dan morgen.','dag']
];
const VN = { rij:[], i:0, goed:0, klaar:false, keuze:null, volg:[] };
function vnSchud(a,r){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor((r?r():Math.random())*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a }
// ronde van 8: keuze, keuze, volgorde, keuze, keuze, volgorde, keuze, keuze (nooit drie keuzevragen achter elkaar).
// Elke vraag heeft een onderwerp (laatste veld). Per ronde hooguit één vraag per onderwerp: zo komt hetzelfde feit
// niet twee keer terug in een andere vorm (geen tweelingen).
function vnRonde(){ const gehad=new Set(), neem=(lijst,n)=>{ const uit=[]; for(const d of vnSchud(lijst)){ const g=d[d.length-1]; if(uit.length<n&&!gehad.has(g)){ gehad.add(g); uit.push(d) } } return uit };
  const v=neem(VN_VOLG,2), k=neem(VN_KIES,6), rij=[];
  for(let p=0;p<8;p++) rij.push(p===2||p===5?{soort:'volg',d:v.pop()}:{soort:'kies',d:k.pop()});
  rij.forEach(x=>{ if(x.soort==='kies') x.opties=vnSchud([0,1,2]); else x.orde=vnSchud(x.d[1].map((s,i)=>i)) });
  return rij }
function vnStart(){ Object.assign(VN,{rij:vnRonde(),i:0,goed:0,klaar:false,keuze:null,volg:[]}); go('vroeger') }
function vnZeg(t){ try{ stopVoorlezen() }catch(e){} setTimeout(()=>{ try{ aoedeLees([{taal:'nl',t}],{tempo:leesTempo(),aoedeTempo:roosTempo()}) }catch(e){} },350) }
function vnLees(){ try{ stopVoorlezen() }catch(e){} setTimeout(()=>{ try{ voorlezen() }catch(e){} },350) }
function vnHtml(){
  if(!VN.rij.length) VN.rij=vnRonde();
  const kop=`<span class="eyebrow nietlezen" style="color:var(--knop)">Vroeger en nu</span>`;
  if(VN.i>=VN.rij.length){ const n=VN.goed, t=VN.rij.length;
    return `<div class="wrap smal"><div class="kaart instapjong vnkaart"><div id="qbody">${kop}<h2 style="margin-top:6px">Klaar! Je hebt er ${n} goed.</h2>
      <p>${n>=t-2?'Wat goed van jou!':'Goed geoefend!'}</p><p>Wil je nog een keer?</p></div>
      <div class="voet vnvoet"><button class="knop zacht" onclick="vnLees()">🔊 Lees voor</button><button class="knop groot" onclick="vnStart()">Nog een keer</button>${typeof opnStartUrl==='function'?`<a class="knop zacht" href="${opnStartUrl()}">Naar alle vakken</a>`:''}</div></div></div>` }
  const x=VN.rij[VN.i]; let h='';
  if(x.soort==='kies'){ const d=x.d;
    h=`<div class="vraag">${esc(d[0])}</div><div class="vnopties">${x.opties.map(o=>{ const [em,t]=d[1+o];
      const st=VN.klaar?(o===0?' goed':VN.keuze===o?' fout':''):'';
      return `<button class="optie vnoptie${st}" data-o="${o}" onclick="vnKies(${o})" ${VN.klaar?'disabled':''}><span class="vnem" aria-hidden="true">${em}</span><span>${esc(t)}</span></button>` }).join('')}</div>`;
    if(VN.klaar){ const ok=VN.keuze===0; h+=`<div class="fb ${ok?'goed':'fout'}" role="status"><b>${ok?'Goed zo!':'Nog niet.'}</b><p>${esc(ok?d[4]:d[1+VN.keuze][2]+' '+d[4])}</p></div>` } }
  else { const d=x.d;
    h=`<div class="vraag">${esc(d[0])}</div><div class="vnopties vnvolg">${x.orde.map(i=>{ const [em,t]=d[1][i], pl=VN.volg.indexOf(i);
      return `<button class="optie vnoptie${pl>=0?' vnaan':''}" data-i="${i}" onclick="vnTik(${i})" ${VN.klaar||pl>=0?'disabled':''}><span class="vnem" aria-hidden="true">${em}</span><span>${esc(t)}</span>${pl>=0?`<span class="vnnr nietlezen">${pl+1}</span>`:''}</button>` }).join('')}</div>`;
    if(VN.klaar){ const ok=VN.volg.every((v,k)=>v===k); h+=`<div class="fb ${ok?'goed':'fout'}" role="status"><b>${ok?'Goed zo!':'Nog niet.'}</b><p>${esc(ok?d[2]:'Zo is het goed: '+d[1].map(s=>s[1]).join(', ')+'.')}</p></div>` }
    else if(VN.volg.length) h+=`<button class="knop zacht klein nietlezen" onclick="vnOpnieuw()">Opnieuw</button>` }
  return `<div class="wrap smal"><div class="kaart instapjong vnkaart"><div class="vnstap nietlezen" aria-hidden="true">${VN.rij.map((r,k)=>`<i class="${k<VN.i?'af':k===VN.i?'nu':''}"></i>`).join('')}</div>
    <div id="qbody">${kop}${h}</div>
    <div class="voet vnvoet"><button class="knop zacht" onclick="vnLees()">🔊 Lees voor</button>${VN.klaar?`<button class="knop groot" onclick="vnVolgende()">Volgende</button>`:''}</div></div></div>` }
function vnKies(o){ if(VN.klaar) return; VN.keuze=o; VN.klaar=true; if(o===0) VN.goed++; go('vroeger') }
function vnTik(i){ if(VN.klaar) return; const x=VN.rij[VN.i]; if(VN.volg.includes(i)) return; VN.volg.push(i);
  if(VN.volg.length===x.d[1].length){ VN.klaar=true; if(VN.volg.every((v,k)=>v===k)) VN.goed++ } go('vroeger') }
function vnOpnieuw(){ if(!VN.klaar){ VN.volg=[]; go('vroeger') } }
function vnVolgende(){ VN.i++; VN.klaar=false; VN.keuze=null; VN.volg=[]; go('vroeger') }
// voorlezen: een nieuwe vraag helemaal; na het antwoord alleen de uitleg; tijdens het tikken van een volgorde niets
SCHERMEN.vroeger=()=>{ setTimeout(()=>{ if(scherm!=='vroeger') return; const fb=document.querySelector('#qbody .fb');
    if(fb) vnZeg(fb.textContent.replace(/\s+/g,' ').trim()); else if(!VN.volg.length) vnLees() },50); return vnHtml() };
