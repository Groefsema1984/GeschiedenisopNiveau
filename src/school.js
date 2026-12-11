// ===== Op school: leerlingen loggen in met de inlogcode van hun kaartje (scholenplatform van Op Niveau) =====
// Zelfde kaartje als bij Rekenen op Niveau: één code per leerling, voor elk vak dat de school gebruikt.
// Op de server staat van een leerling alleen een nummer in de groep; een voornaam die de leerling hier intypt, blijft op dit apparaat.
// Wat de leerkracht ziet (niveau, procent, oefendagen per vak) komt in het docentendashboard van Rekenen, bij "Alle vakken".
// Aan zodra het adres een school noemt (?school=KU). De server weigert netjes als de school Geschiedenis (nog) niet gebruikt.
const SCHOOL = (()=>{ try{ const s=new URLSearchParams(location.search).get('school')||(/\/dekerkuil\//.test(location.pathname)?'KU':''); return /^[A-Za-z]{2}$/.test(s||'')?s.toUpperCase():'' }catch(e){ return '' } })();
const PILOTS = { KU: { school:'Kindcentrum De Kerkuil' } };
const SCHOOL_AAN = !!SCHOOL || ((typeof window!=='undefined'&&'SCHOOL_AAN' in window)?!!window.SCHOOL_AAN:false);
const schoolUrl = ()=>SCHOOL_AAN&&GEZIN.url?GEZIN.url.replace(/\/$/,'')+'/functions/v1/school?app='+GEZIN_APP:'';

async function schoolInloggen(){
  const code=$('#sCode').value.trim();
  if(code.replace(/[^A-Za-z0-9]/g,'').length<10){ melding('Een inlogcode heeft 10 tekens, bijvoorbeeld ABCDE-FGHJK.'); return }
  if(S&&S.id&&!S.school&&!S.demo&&!confirm('Op dit apparaat staat al een account van '+S.naam+'. Dat wordt vervangen door je schoolaccount. Doorgaan?')) return;
  const btn=$('#sStart'); btn.disabled=true; btn.textContent='Bezig…';
  try{ const url=schoolUrl(), j=await api('activeer',{code},url);
    const eigenNaam=S&&S.school&&S.id===j.id&&S.eigenNaam?S.eigenNaam:'';
    S=j.staat?Object.assign(nieuweStaat(),migreer(j.staat)):nieuweStaat();
    Object.assign(S,{id:j.id,code:j.code,naam:eigenNaam||j.naam,eigenNaam,klas:j.klas,srv:url,klasinst:j.klasinst,school:{naam:String(j.school||''),klas:String(j.klasnaam||''),nr:String(j.naam||'')}});
    try{ localStorage.removeItem(SYNC_KEY); localStorage.removeItem(OUTBOX) }catch(e){}
    bewaar(false); melding('Welkom, '+esc(S.naam)+'!'); go(S.niv?'home':'instapIntro'); planSync(1500,true);
  }catch(e){ btn.disabled=false; btn.textContent='Inloggen'; melding(esc(e.message),6000) }
}
function schoolKaartHtml(){
  return `<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Op school</span><h3 style="margin:6px 0 0">Ik heb een kaartje van school</h3>
   <p class="zacht" style="margin:6px 0 0;font-size:15px">Gebruik dezelfde inlogcode als bij Rekenen op Niveau. Daarmee kom je op elk apparaat terug bij je eigen voortgang.</p>
   <label class="label" for="sCode">Inlogcode</label><input type="text" id="sCode" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCDE-FGHJK" maxlength="15" onkeydown="if(event.key==='Enter')schoolInloggen()">
   <div class="voet"><button class="knop vol" id="sStart" onclick="schoolInloggen()">Inloggen</button></div></div>`;
}
SCHERMEN.pilotWelkom=function(){
  const p=PILOTS[SCHOOL]||{};
  return `<div class="wrap smal"><h1>${esc(p.school||'Op school')}</h1><p class="zacht">Log in met de code op je kaartje.</p>${schoolKaartHtml()}</div>`;
};
// de leerling mag een voornaam kiezen; die blijft op dit apparaat en gaat nooit naar de server
function schoolEigenNaam(){
  const n=($('#sNaam')?$('#sNaam').value:'').trim().replace(/[<>"&'`\\]/g,'').replace(/\s+/g,' ').slice(0,20);
  S.eigenNaam=n; S.naam=n||S.school.nr; bewaar(false); melding(n?'Opgeslagen op dit apparaat.':'Je naam staat weer op je nummer.'); go('account');
}
function schoolAccountHtml(){
  if(!S||!S.school) return '';
  return `<div class="kaart" style="margin-bottom:16px"><span class="eyebrow" style="color:var(--knop)">Schoolaccount</span>
   <p style="margin:6px 0">${esc(S.school.naam)} · ${esc(S.school.klas)} · ${esc(S.school.nr)}</p>
   <label class="label" for="sNaam">Hoe wil je heten in de app? (blijft op dit apparaat)</label><input type="text" id="sNaam" maxlength="20" value="${esc(S.eigenNaam||'')}" placeholder="${esc(S.school.nr)}">
   <div class="voet" style="justify-content:flex-start"><button class="knop zacht klein" onclick="schoolEigenNaam()">Opslaan</button></div>
   <p class="klein zacht">Inloggen op een ander apparaat? Gebruik de inlogcode van je kaartje. Kwijt? Vraag je leerkracht om een nieuwe.</p></div>`;
}
