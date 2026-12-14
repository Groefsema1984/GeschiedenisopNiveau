// ===== Thuis met ouderaccount (ouderabonnement) =====
// De ouder maakt op op-niveau.nl (account) een koppelcode. Op het apparaat van het kind vult het kind (of de ouder) die code in,
// of opent de link …/?koppel=ABCD-EFGH. Daarna slaat de app de voortgang op in de ouderomgeving (Supabase, EU) in plaats
// van in de Google Sheet. Het kind heeft geen e-mailadres of wachtwoord nodig.
// GEZIN.url = de ouderomgeving (Supabase-project Op Niveau, EU). Leeg maken = in de app niets meer van te zien.
const GEZIN = { url:(typeof window!=='undefined'&&window.GEZIN_URL)||'https://pgdnappzbdlukhtjpkhk.supabase.co', portaal:'https://op-niveau.nl/account.html' };
const GEZIN_APP = 'geschiedenis';   // functie app?app=geschiedenis in de ouderomgeving
// Codevelden (data-code="aantal groepen van 4"): hoofdletters vanzelf, het streepje komt vanzelf, plakken van een hele code werkt ook.
if (typeof document !== "undefined") document.addEventListener('input', e => {
  const el = e.target, n = el && el.dataset ? +el.dataset.code : 0; if (!n) return;
  const max = n * 4, schoon = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let ruw = el.value;
  // geplakt met tekst eromheen (bijvoorbeeld "Accountcode: ABCD-EFGH-…")? Pak dan alleen de code.
  if (schoon(ruw).length > max) { const m = ruw.toUpperCase().match(new RegExp('[A-Z0-9]{4}(?:[-\\s]?[A-Z0-9]{4}){' + (n - 1) + '}')); if (m) ruw = m[0]; }
  const pos = el.selectionStart == null ? ruw.length : el.selectionStart, aanEind = pos >= el.value.length;
  const s = schoon(ruw).slice(0, max), voor = Math.min(schoon(el.value.slice(0, pos)).length, s.length);
  let v = (s.match(/.{1,4}/g) || []).join('-');
  if (s.length && s.length % 4 === 0 && s.length < max && !String(e.inputType || '').startsWith('delete')) v += '-';
  if (v === el.value) return;
  el.value = v;
  const p = aanEind ? v.length : voor + Math.floor(Math.max(voor - 1, 0) / 4);
  try { el.setSelectionRange(p, p); } catch (_) {}
});
const gezinUrl = ()=>GEZIN.url?GEZIN.url.replace(/\/$/,'')+'/functions/v1/app?app='+GEZIN_APP:'';
const GEZIN_SCHOON = c=>String(c||'').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,12);
// iPad/iPhone in Safari (niet vanaf het beginscherm)
const GEZIN_IOS_SAFARI = (()=>{ try{ const ua=navigator.userAgent||'', ios=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  return ios&&!OPN_APP&&!(navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)) }catch(e){ return false } })();
const GEZIN_KOPPEL = (()=>{ try{
  const uitLink=GEZIN_SCHOON(new URLSearchParams(location.search).get('koppel'));
  if(uitLink&&GEZIN_IOS_SAFARI){
    // Koppellink geopend in Safari op de iPad: zonder manifest neemt iOS bij "Zet op beginscherm" dit adres (met de code) als startadres.
    // Zo koppelt de app op het beginscherm zichzelf bij de eerste keer openen. Als reserve bewaren we de code ook 7 dagen in een cookie.
    document.querySelectorAll('link[rel="manifest"]').forEach(l=>l.remove());
    document.cookie='opn-koppel='+uitLink+';max-age=604800;path=/;SameSite=Lax;Secure';
  }
  if(uitLink) return uitLink;
  const m=GEZIN_IOS_SAFARI?null:document.cookie.match(/(?:^|;\s*)opn-koppel=([A-Z0-9-]{8,12})/);
  return m?GEZIN_SCHOON(m[1]):'';
}catch(e){ return '' } })();
// Koppelen in één keer: het startscherm op op-niveau.nl geeft de apparaatsleutel van dit vak mee in het #-deel (#opnk=id.sleutel).
// Is dit apparaat nog niet gekoppeld, dan haalt het vak daarmee naam, groep en voortgang op. De sleutel verloopt niet.
let GEZIN_SLEUTEL = (()=>{ try{
  const m=/[#&]opnk=([0-9a-fA-F-]{8,40})\.([A-Za-z0-9_-]{16,100})/.exec(decodeURIComponent(location.hash||''));
  if(!m) return null;
  try{ history.replaceState(null,'',location.pathname+location.search) }catch(e){}
  return {i:m[1],t:m[2]};
}catch(e){ return null } })();
function gezinKoekjeWeg(){ try{ document.cookie='opn-koppel=;max-age=0;path=/;SameSite=Lax;Secure' }catch(e){} }
// opstart met een koppelcode (uit de link of het cookie): al gekoppeld → negeren; anders koppelen (op de iPad in Safari eerst naar het beginscherm)
function gezinOpstart(){
  if(!(GEZIN_KOPPEL||GEZIN_SLEUTEL)||!GEZIN.url) return false;
  // schooldemo: ?opnieuw=1 bij een proefleerling van een democode begint het vak weer leeg (echte leerlingen blijven ongemoeid)
  if(S&&S.gezin&&S.id&&S.demoAcc&&new URLSearchParams(location.search).get('opnieuw')==='1'){ try{ localStorage.removeItem(KEY); localStorage.removeItem(SYNC_KEY); localStorage.removeItem(OUTBOX) }catch(e){} S=nieuweStaat() }
  if(S&&S.gezin&&S.id&&!gezinIsOntkoppeld()){ gezinKoekjeWeg(); if(opnNaKoppelen()) return true; try{ if(location.search) history.replaceState(null,'',location.pathname) }catch(e){} return false }
  go('gezinKoppel');
  if(!gezinEerstBeginscherm()) setTimeout(()=>{ if(scherm==='gezinKoppel'&&$('#gzCode')) gezinStart() },60);
  return true;
}
// Mag dit kind nu oefenen? De server stuurt bij elke opslag mee tot wanneer het abonnement loopt (inclusief coulance).
function gezinToegang(){ if(!S||!S.gezin) return true; const t=S.toegang; if(!t) return true; return t.ok!==false&&(!t.tot||Date.now()<t.tot) }
function gezinBlok(naam){ return S&&S.gezin&&!gezinToegang()&&!['gezinGesloten','account','welkom','inloggen','gezinKoppel','docentLogin'].includes(naam)?'gezinGesloten':naam }
// na elke opslag: de server meldt de stand van het abonnement
// de server kent dit apparaat niet meer: ontkoppeld door de ouder, of het account is verwijderd
function gezinIsOntkoppeld(){ return !!(S&&S.gezin&&S.toegang&&S.toegang.status==='ontkoppeld') }
function gezinOntkoppeld(){ if(!S||!S.gezin) return; S.toegang={ok:false,tot:0,status:'ontkoppeld'}; try{ localStorage.setItem(KEY,JSON.stringify(S)); localStorage.removeItem(OUTBOX) }catch(e){} syncStatus='ok'; syncFout=''; if(scherm!=='quiz') go('gezinGesloten') }
function gezinStand(t){ if(!S||!S.gezin||!t) return; const was=gezinToegang(); S.toegang={ok:!!t.ok,tot:t.tot||0,status:t.status||''}; try{ localStorage.setItem(KEY,JSON.stringify(S)) }catch(e){}
  if(was&&!gezinToegang()&&scherm!=='quiz') go('gezinGesloten'); else if(!was&&gezinToegang()&&scherm==='gezinGesloten') go(S.niv?'home':'instapIntro') }
// iPad/iPhone in de browser: de app op het beginscherm heeft een eigen geheugen, los van Safari.
// Daarom eerst op het beginscherm zetten en dan in die app koppelen, anders moet het twee keer.
function gezinEerstBeginscherm(){ if((typeof OPN_TERUG!=='undefined'&&OPN_TERUG)||(typeof OPN_SCHIL!=='undefined'&&OPN_SCHIL)) return false; try{ const a=apparaat(); return (a==='ios'||a==='ios-ander')&&!alsApp() }catch(e){ return false } }
function gezinBeginschermUitleg(){
  return `<div class="kaart" id="gzIos" style="border:2px solid var(--knop)"><h3 style="margin-top:0">📲 Zet ${esc(INST_APP)} op je beginscherm</h3>
   <ol class="inststappen"><li>Tik op de deelknop ${INST_DEEL} en kies <b>Zet op beginscherm</b> ${INST_PLUS}, daarna <b>Voeg toe</b>.</li>
   <li>Open ${esc(INST_APP)} vanaf het beginscherm. De app koppelt dan vanzelf. Je hoeft niets te typen.</li></ol>
   ${GEZIN_KOPPEL?`<p class="klein zacht">Vraagt de app toch om een code? Typ dan <b style="letter-spacing:1px">${esc(GEZIN_KOPPEL)}</b>. De code werkt 7 dagen, één keer.</p>`:''}</div>`;
}
async function gezinStart(){
  const sl=GEZIN_SLEUTEL, code=sl?'':$('#gzCode').value.trim();
  if(!sl&&code.replace(/[^A-Za-z0-9]/g,'').length!==8){ melding('Een koppelcode heeft 8 tekens, bijvoorbeeld ABCD-EFGH.'); return }
  if(S&&S.id&&!S.gezin&&!S.demo&&!confirm('Op dit apparaat staat al een account van '+S.naam+'. Dat wordt vervangen door het account van je ouder. Doorgaan?')) return;
  const btn=$('#gzStart'); btn.disabled=true; btn.textContent='Bezig…';
  try{ const url=gezinUrl(), j=await api('koppel',sl?{id:sl.i,token:sl.t}:{code},url);
    S=j.staat?Object.assign(nieuweStaat(),migreer(j.staat)):nieuweStaat();
    Object.assign(S,{id:j.id,code:j.code,naam:j.naam,klas:j.klas,srv:url,gezin:true,demoAcc:!!j.demo||/^demo\b/i.test(j.naam||''),toegang:j.toegang?{ok:!!j.toegang.ok,tot:j.toegang.tot||0}:null});
    if(j.demo){ const g=+globalThis.OPN_GROEP; S.klas='groep '+(g>=5&&g<=8?g:g>=3&&g<=4?5:6) }   // schooldemo: proefleerling in de gekozen groep (Geschiedenis begint in groep 5)
    try{ localStorage.removeItem(SYNC_KEY); localStorage.removeItem(OUTBOX) }catch(e){}
    if(j.steun) steunVanServer(j.steun);
    bewaar(false); hulpstandToepassen(); gezinKoekjeWeg(); try{ history.replaceState(null,'',location.pathname) }catch(e){}
    if(opnNaKoppelen()) return;
    melding((j.staat?'Welkom terug, ':'Welkom, ')+esc(j.naam)+'!'); go(S.niv?'home':'instapIntro'); planSync(1500,true);
  }catch(e){ GEZIN_SLEUTEL=null; btn.disabled=false; btn.textContent='Koppelen'; if(navigator.onLine!==false) gezinKoekjeWeg(); melding(esc(e.message),6000) }
}
Object.assign(SCHERMEN,{
gezinKoppel(){
  return `<div class="wrap" style="max-width:600px"><div class="kaart">
   <span class="eyebrow" style="color:var(--knop)">Thuis met ouderaccount</span><h2 style="margin-top:6px">Koppel dit apparaat</h2>
   ${gezinEerstBeginscherm()?gezinBeginschermUitleg():''}
   <p>${gezinEerstBeginscherm()?'Liever gewoon hier in de browser oefenen? Dat kan ook: koppel dan hieronder.':(GEZIN_KOPPEL||GEZIN_SLEUTEL)?'Even geduld, we koppelen dit apparaat…':'Je ouder of verzorger maakt op op-niveau.nl een koppelcode voor jou. Vul die hier in.'}</p>
   <label class="label">Koppelcode</label><input type="text" id="gzCode" data-code="2" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH" maxlength="30" style="font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase" onkeydown="if(event.key==='Enter')gezinStart()" value="${esc(GEZIN_KOPPEL)}">
   <div class="voet"><button class="knop vol${gezinEerstBeginscherm()?' zacht':''}" id="gzStart" onclick="gezinStart()">${gezinEerstBeginscherm()?'Toch hier in de browser koppelen':'Koppelen'}</button></div>
   <p class="klein zacht">Nog geen code? Je ouder maakt die op ${OPN_APP?'op-niveau.nl':`<a href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">op-niveau.nl</a>`}. Een code werkt één keer en 7 dagen lang.</p></div>
   <p class="mid"><a href="#" onclick="go('inloggen');return false">Terug</a></p></div>${VOET()}`;
},
gezinGesloten(){
  const st=(S&&S.toegang&&S.toegang.status)||'';
  if(st==='ontkoppeld') return `<div class="wrap" style="max-width:600px"><div class="kaart mid"><div class="groot">🔌</div>
   <h2 style="margin-top:0">Dit apparaat is niet meer gekoppeld</h2>
   <p>Je ouder of verzorger heeft dit apparaat losgekoppeld of het account gestopt. Wil je weer oefenen? Vraag je ouder om een nieuwe koppellink van op-niveau.nl en open die op dit apparaat.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="go('gezinKoppel')">Ik heb een nieuwe code</button></div></div></div>${VOET()}`;
  return `<div class="wrap" style="max-width:600px"><div class="kaart mid"><div class="groot">⏸️</div>
   <h2 style="margin-top:0">Even pauze</h2>
   <p>${st==='opgezegd'||st==='beeindigd'?'Het abonnement is gestopt.':'Het abonnement loopt op dit moment niet.'} Je voortgang is veilig bewaard. Vraag je ouder of verzorger om in te loggen op op-niveau.nl.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="sync().then(()=>{ if(gezinToegang()) go(S.niv?'home':'instapIntro'); else melding('Het abonnement loopt nog niet weer.') })">Opnieuw proberen</button>
   <a class="knop zacht" href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">Inloggen op op-niveau.nl</a></div></div></div>${VOET()}`;
},
});
