// ===== Adaptieve engine: beheersing, treden, foutenbank (spaced repetition), vraagkeuze en niveau omhoog/omlaag =====
// Gewichten van de beheersing (lopend gemiddelde). Een fout weegt iets minder zwaar dan vroeger (.40/.30), zodat één
// misser een beheerst leerdoel niet meteen van 80% naar 48% gooit (nu 56%). Een goed antwoord bij meerkeuze telt
// voor 60%: daar zit 25% gokkans in. Een goed antwoord na een hint telt als een invulsom.
const GEWICHT = { t3zg:.30, t3zf:.30, t3gg:.20, t3gf:.25, t2g:.15, t2f:.15, t1g:.05, t1f:.08, spg:.15, spf:.25, hint:.10 };
const MC_FACTOR = .6;
// Taal: een goed antwoord bij meerkeuze telt voor 60% als het leerdoel ook een open vorm heeft (zelf schrijven is het doel).
// Leesvragen zijn altijd meerkeuze (zoals in de doorstroomtoets): die tellen volledig.
const AUTO_SEC = 5;                      // binnen 5 seconden goed (incl. tikken of typen op de iPad) = geautomatiseerd
// Leerdoelen met een open vorm gelden pas als beheerst (80%) na minstens één goed open antwoord. Alleen voor
// leerdoelen die na deze versie voor het eerst geoefend worden (og===0), zodat bestaande voortgang niet zakt.
const heeftOpen = ld => !!(ld&&ld.antw&&!ld.opties);
const ldS = id => S.ld[id] || {b:0,n:0,tr:0,rij:0,frij:0,l:0,u:0};
const domKey = (n,d) => n+'.'+d;

// beheersing van een domein op een niveau = gemiddelde van de leerdoelen (niet geoefend = 0)
const telMee = x => !x.sinds || (S&&S.aangemaakt&&S.aangemaakt>=x.sinds) || ldS(x.id).n>0;   // uitbreiding: ongeoefende nieuwe leerdoelen tellen bij oudere accounts nog niet mee
function domB(n,d){ const l=ldsVan(n,d).filter(telMee); if(!l.length) return 0; return Math.round(l.reduce((s,x)=>s+ldS(x.id).b,0)/l.length) }
function subB(n,d,sub){ const l=ldsVan(n,d,sub).filter(telMee); if(!l.length) return null; return Math.round(l.reduce((s,x)=>s+ldS(x.id).b,0)/l.length) }
function nivB(n){ return Math.round(DOMEINEN.reduce((s,d)=>s+domB(n,d.id),0)/DOMEINEN.length) }
const medaille = b => [...MEDAILLES].reverse().find(m=>b>=m.min)||null;
function domStatus(n,d){
  if(S.diplomas[n]) return 'beheerst';
  const b=domB(n,d); const x=S.dom[domKey(n,d)]||{};
  if(x.herk&&b<DREMPEL) return 'herkansing';
  return b>=DREMPEL?'check':'oefenen';
}
const toetsOpen = n => DOMEINEN.every(d=>domB(n,d.id)>=DREMPEL) && !S.diplomas[n] && (!S.klasinst||S.klasinst.toetsVrij!==false);
// aandachtspunten: zwakste onderdelen van een domein op het huidige niveau
function aandachtspunten(n,d,max=3){
  return (SUBDOMEINEN[d]||[]).map(s=>({s,b:subB(n,d,s.id)})).filter(x=>x.b!==null&&x.b<DREMPEL).sort((a,b)=>a.b-b.b).slice(0,max);
}

// ---------- verwerken van een antwoord ----------
// ---------- Getypte tekst naar de server (24-12, privacy; keuring 16 GV2/GV3, ronde 5) ----------
// Een kind kan in een open vraag iets persoonlijks typen. Naar de server (fout-event, melding, toets en de foutenbank in de
// staat) gaat daarom alleen een waarde die op één strikte witte lijst staat:
//   een getal of som met hooguit 6 cijfers, eventueel met een gewone eenheid (geen datum); "zin N" of "stap N" (saboteur)
//   met daarachter zo'n waarde; één letter A-F (keuze); een rijtje korte tekens (koppel, volgorde: "A-2, B-1", "1 → 3 → 2";
//   hooguit 8 cijfers en geen voorloopnul); ja, nee, waar, niet waar, goed, fout; het eigen oordeel bij v3
//   ("Eigen aanpak: goed|bijna|nog niet");
//   precies één woord (hooguit 20 letters, alleen letters, hooguit één koppelteken, geen hoofdletter midden in het woord),
//   en dan alleen als het op het goede antwoord ('juist') lijkt: op het hele goede antwoord of een woord daaruit van minstens
//   3 letters, met een lengteverschil van hoogstens 1 (2 bij 8 letters of meer) en Levenshtein 0 (3 letters), ≤ 1 (4), ≤ 2 (5-7)
//   of ≤ 3 (8+). Zonder 'juist' gaat een woord nooit door (een losse naam valt zo weg); een woord van de stoplijst nooit.
// Al het andere wordt "[eigen antwoord, N tekens]". Een zin gaat er nooit door. De server (regels.js) en de database
// (prive.gegeven_veilig) doen precies hetzelfde. Op het scherm ziet het kind zijn eigen antwoord gewoon (dat blijft op het apparaat).
const GEGEVEN_MAX = 40;
const GEGEVEN_EENHEDEN = ['millimeter', 'centimeter', 'kilometer', 'milliliter', 'kilogram', 'seconden', 'procent', 'minuten', 'seconde', 'graden', 'meter', 'liter', 'gram', 'kilo', 'euro', 'cent', 'minuut', 'dagen', 'weken', 'jaar', 'keer', 'stuks', 'g/cm³', 'km/u', 'km/h', 'm/s', 'mm²', 'cm²', 'dm²', 'km²', 'mm³', 'cm³', 'dm³', 'kWh', 'ton', 'sec', 'min', 'uur', 'dag', '°C', 'm²', 'm³', 'mm', 'cm', 'dm', 'km', 'ha', 'ml', 'cl', 'dl', 'mg', 'kg', 'kW', 'kN', 'Pa', 'Hz', 'dB', 'm', 'l', 'g', 's', 'u', 'h', 'N', 'W', 'V', 'J', '€', '%'];
const GEGEVEN_DEEL = "[A-Za-zÀ-ÖØ-öø-ÿĀ-ž][a-zß-öø-ÿĀ-ž]*";
const GEGEVEN_WOORD = new RegExp('^' + GEGEVEN_DEEL + '(-' + GEGEVEN_DEEL + ')?$');
const GEGEVEN_TOKEN = '([A-Ha-h]|[1-9]\\d?|0)';
const GEGEVEN_RIJTJE = new RegExp('^' + GEGEVEN_TOKEN + '(\\s*[,;→>–-]\\s*' + GEGEVEN_TOKEN + ')+$');
const GEGEVEN_HOOG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞ', GEGEVEN_KLEIN = 'abcdefghijklmnopqrstuvwxyzàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþ';
const GEGEVEN_STOP = ['gepest', 'geslagen', 'mishandeld', 'misbruikt', 'geschopt', 'bedreigd'];
function gegevenLengte(t) { return [...String(t)].length; }
function gegevenPlek(t) { return '[eigen antwoord, ' + gegevenLengte(t) + ' tekens]'; }
function gegevenKlein(t) { return [...String(t)].map(c => { const i = GEGEVEN_HOOG.indexOf(c); return i < 0 ? c : GEGEVEN_KLEIN[i]; }).join(''); }
// 'juist' als tekst: een rijtje wordt met spaties aan elkaar gezet, een object telt niet.
function gegevenJuist(j) { return j == null ? '' : Array.isArray(j) ? j.map(x => x == null || typeof x === 'object' ? '' : String(x)).join(' ') : typeof j === 'object' ? '' : String(j); }
function gegevenAfstand(a, b) {
  a = [...a]; b = [...b]; let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const w = [i]; for (let j = 1; j <= b.length; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = w; }
  return v[b.length];
}
// Lijkt één woord op het goede antwoord (of op een woord daaruit)?
function gegevenLijkt(w, juist) {
  const j = gegevenKlein(gegevenJuist(juist).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); if (!j) return false;
  const x = gegevenKlein(w), n = gegevenLengte(w), tol = n <= 3 ? 0 : n <= 4 ? 1 : n <= 7 ? 2 : 3, lv = n >= 8 ? 2 : 1;
  if (GEGEVEN_STOP.includes(x)) return false;
  return [j].concat(j.split(/[^a-zß-öø-ÿĀ-ž-]+/)).some(c => gegevenLengte(c) >= 3 && Math.abs(gegevenLengte(c) - n) <= lv && gegevenAfstand(x, c) <= tol);
}
// De bewaarde vorm van een waarde op de witte lijst, of null als de waarde er niet op staat.
function gegevenOpLijst(t, juist) {
  if (/\d{1,2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{2,4}/.test(t)) return null;   // een datum (1-1-2015, 3.3.15) nooit
  if (/^[A-Fa-f]$/.test(t)) return t.toUpperCase();
  if (/^(ja|nee|waar|niet waar|goed|fout)$/i.test(t)) return t.toLowerCase();
  const v3 = /^Eigen aanpak: (goed|bijna|nog niet)( · .*)?$/.exec(t); if (v3) return 'Eigen aanpak: ' + v3[1];
  let k = t, e = '';
  for (const u of GEGEVEN_EENHEDEN) {
    if (k.endsWith(' ' + u)) { e = ' ' + u; k = k.slice(0, -e.length); break; }
    if (k.length > u.length && k.endsWith(u) && /\d$/.test(k.slice(0, -u.length))) { e = u; k = k.slice(0, -u.length); break; }
  }
  k = k.trim(); const cijfers = (k.match(/\d/g) || []).length;
  if (k && /^[-+]?[\d\s.,:/%€()=x×·-]+$/.test(k) && cijfers >= 1 && cijfers <= 6) return (k + e).slice(0, GEGEVEN_MAX);
  if (GEGEVEN_RIJTJE.test(t) && (t.match(/\d/g) || []).length <= 8) return t.slice(0, GEGEVEN_MAX);   // geen telefoonnummer als rijtje
  if (gegevenLengte(t) <= 20 && GEGEVEN_WOORD.test(t) && gegevenLijkt(t, juist)) return t;
  return null;
}
function gegevenSchoon(v, juist) {
  if (v == null || typeof v === 'number' || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.every(x => typeof x === 'number' || (typeof x === 'string' && /^([A-Ha-h]|[1-9]\d?|0)$/.test(x))) ? v : gegevenPlek(v.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(', '));
  if (typeof v === 'object') return '[eigen antwoord]';
  const g = String(v).replace(/\s+/g, ' ').trim(); if (!g) return '';
  if (/^((zin|stap) \d{1,2}: )?(\[eigen antwoord(, \d+ tekens)?\]|\[weggelaten\])$/.test(g) || g === '(niet gemaakt)') return g;   // al schoon
  const z = /^(zin|stap) (\d{1,2}):? ?(.*)$/.exec(g);
  if (z) { const r = z[3].trim(), kop = z[1] + ' ' + z[2]; if (!r) return kop; const w = gegevenOpLijst(r, juist); return kop + ': ' + (w === null ? gegevenPlek(r) : w); }
  const w = gegevenOpLijst(g, juist); return w === null ? gegevenPlek(g) : w;
}
// In de app: een keuze uit onze eigen lijst gaat als letter (A-F) mee, in de vaste volgorde van de opties vóór het schudden
// (o.n), zodat de letter overal hetzelfde betekent. Bij v3 alleen het eigen oordeel. De rest via gegevenSchoon, met 'juist'.
function gegevenVeilig(it, res) {
  const g = String(res && res.gegeven != null ? res.gegeven : '').replace(/\s+/g, ' ').trim(); if (!g) return '';
  if (it && it.vorm === 'v3') { const o = g.split(' · ')[0]; return /^Eigen aanpak: (goed|bijna|nog niet)$/.test(o) ? o : gegevenPlek(g); }
  if (it && Array.isArray(it.opties)) { const z = t => gegevenKaal(t).toLowerCase().replace(/\s+/g, ''); const i = it.opties.findIndex(o => z(o && o.t) === z(g)); if (i >= 0) { const n = typeof it.opties[i].n === 'number' ? it.opties[i].n : i; return n < 6 ? 'ABCDEF'[n] : gegevenPlek(g); } }
  return gegevenSchoon(g, res && res.juist);
}
function gegevenKaal(t) { return String(t == null ? '' : t).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }
// Zo staat een bewaard antwoord op het scherm (foutenbank, docentenscherm): een keuze heet "keuze B".
function gegevenTekst(v) { return /^[A-F]$/.test(String(v || '')) ? 'keuze ' + v : (v == null ? '' : String(v)); }
// De gekozen optie als onze eigen tekst ('kz'), of '' als het geen keuze uit onze lijst was. Gaat mee in het fout-event en
// staat in de foutenbank, zodat kind en docent zien wat er gekozen is. Het is altijd onze eigen tekst, nooit iets getypts.
function gegevenKeuze(it, res) {
  if (!it || !Array.isArray(it.opties) || !res || res.goed) return '';
  const g = gegevenKaal(res.gegeven).toLowerCase().replace(/\s+/g, ''); if (!g) return '';
  const o = it.opties.find(x => gegevenKaal(x && x.t).toLowerCase().replace(/\s+/g, '') === g); return o ? gegevenKaal(o.t).slice(0, 80) : '';
}
// Alles wat 'gegeven' heet, in de staat en in de wachtrij naar de server, opnieuw door de witte lijst (ook genest).
function gegevenDiep(o, d) {
  if (!o || typeof o !== 'object' || d > 12) return;
  if (Array.isArray(o)) { o.forEach(x => gegevenDiep(x, d + 1)); return; }
  for (const k of Object.keys(o)) { if (k === 'gegeven') o[k] = gegevenSchoon(o[k], o.juist); else if (o[k] && typeof o[k] === 'object') gegevenDiep(o[k], d + 1); }
}
// Bij het laden (één keer per regelversie) en na elke sync met de server.
function gegevenOpschonen(st) {
  if (!st || typeof st !== 'object') return st;
  gegevenDiep(st, 0);
  try { if (typeof outbox === 'function') { const l = outbox(); if (Array.isArray(l) && JSON.stringify(l).indexOf('"gegeven"') >= 0) { gegevenDiep(l, 0); zetOutbox(l); } } } catch (e) {}
  st.gv = 3; try { localStorage.removeItem(KEY + '-keuzes'); } catch (e) {} return st;
}
// res: {goed, zeker(bool|null), gegeven, juist, mis, fouttype}
function verwerk(it,res){
  const ld=LD[it.ld]; const x=Object.assign({},ldS(it.ld)); const nu=Date.now();
  const zelfstandig = it.trede===3 && it.bron!=='instap-oefen';
  // 1. beheersing
  let w;
  if(it.bron==='spiegel') w=res.goed?GEWICHT.spg:GEWICHT.spf;
  else if(it.trede===1) w=res.goed?GEWICHT.t1g:GEWICHT.t1f;
  else if(it.trede===2) w=res.goed?GEWICHT.t2g:GEWICHT.t2f;
  else if(res.metHint) w=res.goed?GEWICHT.hint:GEWICHT.t3gf;
  else if(res.zeker===false) w=res.goed?GEWICHT.t3gg:GEWICHT.t3gf;
  else w=res.goed?GEWICHT.t3zg:GEWICHT.t3zf;
  if(it.trede===1&&!res.goed) w=0;                 // checkvraag fout: geen straf, wel extra uitleg
  if(res.goed&&it.vorm==='mc'&&it.trede===3&&ld.antw) w*=MC_FACTOR;   // er bestaat ook een open vorm: meerkeuze telt minder   // gokkans
  if(x.n===0&&x.og===undefined) x.og=0;
  if(res.goed&&!res.metHint&&it.trede===3&&['open','sab','tik','volgorde'].includes(it.vorm)) x.og=(x.og||0)+1;
  x.b = rondaf(x.b + w*((res.goed?100:0)-x.b),1);
  if(x.og===0&&heeftOpen(ld)&&x.b>=DREMPEL) x.b=DREMPEL-1;
  // tempo bij automatiseren (tafels, sommen tot 20): lopend gemiddelde van de tijd bij goede antwoorden, los van de beheersing
  if(ld.auto&&res.goed&&!res.metHint&&it.trede===3&&Q&&Q.t0){ const sec=Math.min(60,(Date.now()-Q.t0)/1000); x.tempo=x.tempo?rondaf(.7*x.tempo+.3*sec,1):rondaf(sec,1); x.snel=(x.snel||0)+(sec<=AUTO_SEC?1:0) }
  if(zelfstandig||it.bron==='spiegel') x.n++;
  // itemanalyse: eerste zelfstandige pogingen (geen herhaling/spiegel) → p-waarde per leerdoel voor de docent
  if(it.trede===3&&!['spiegel','herhaal','instap','onderhoud','succes'].includes(it.bron)){ x.p3=(x.p3||0)+1; if(res.goed) x.g3=(x.g3||0)+1; else if(res.zeker===true) x.zf3=(x.zf3||0)+1 }
  // 2. treden (faded examples)
  if(it.bron==='spiegel'){ if(!res.goed) x.tr=Math.min(x.tr||3,2) }
  else if(x.tr===0&&it.trede!==1){ x.tr = res.goed ? (res.zeker!==false?3:2) : 1 }      // instapvraag van een nieuw leerdoel
  // groep 3-4 (niveau 1-2): twee voorbeeldbeurten (trede 1) voordat het kind zelf ophaalt (rapport 22-12 punt 4.2, Káldi e.a. 2025)
  else if(it.trede===1){ if(jongVoorbeeld(it.ld)&&!x.t1r&&!(res.goed&&res.zeker===true)&&!(res.goed&&(S.rec||[]).slice(-2).join('')==='11')){   /* goed, en de vorige twee zelfstandige antwoorden op het eigen niveau (S.rec) ook goed: meteen zelf doen, geen tweede voorbeeldbeurt (leerroute 28-12, Kalyuga 2007) */ x.t1r=1 } else { x.tr=2; delete x.t1r } }
  else if(it.trede===2){ if(res.goed){ x.tr=3; x.frij=0 } else { x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=1; x.frij=0 } } }
  else if(res.metHint){ x.rij=0; if(!res.goed){ x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=2; x.frij=0 } } }
  else { if(res.goed){ x.rij=(x.rij||0)+1; x.frij=0 } else { x.rij=0; x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=2; x.frij=0 } } }
  // signaal 'snel klikken': 5 van de laatste 10 zelfstandige antwoorden binnen 3 seconden én fout = waarschijnlijk niet gelezen
  if(it.trede===3&&Q&&Q.t0&&!res.metHint){ const sec=(Date.now()-Q.t0)/1000; S.klik=(S.klik||[]).concat([sec<3&&!res.goed?1:0]).slice(-10);
    if(S.klik.length>=10&&S.klik.reduce((a,b)=>a+b,0)>=5&&S.klikSignaal!==vandaag()){ S.klikSignaal=vandaag(); S.klik=[]; event({t:'signaal',soort:'snel klikken',niveau:S.niv}) } }
  onderhoudBij(it,res,x);
  x.l=nu; x.u=nu; S.ld[it.ld]=x;
  // 3. foutenbank
  if(it.trede===3||it.bron==='spiegel') foutenbank(it,(res.metHint||res.spelling)&&res.goed&&!res.woordvorm?Object.assign({},res,{goed:false,zeker:res.metHint?res.zeker1:false}):res);   // met hint of met een spelfout goed: komt later nog eens terug (27-12)
  // 4. tellers, recente resultaten (voor niveau omlaag), domeinstatus
  S.aantal=(S.aantal||0)+1; if(res.goed) S.goed=(S.goed||0)+1;
  if(it.niv===S.niv&&it.trede===3&&it.bron!=='spiegel'){ if(S.recNiv!==S.niv){S.rec=[];S.recNiv=S.niv} S.rec=S.rec.concat([res.goed?1:0]).slice(-24) }
  // plaatsingscontrole na de instaptoets (leerroute 28-12): de eerste 20 opgaven. 90% of meer goed = voorstel een niveau omhoog.
  // alleen zelfstandige opgaven op het eigen niveau: geen lager niveau, geen Vooruit, geen spiegel-, succes- of instapvraag (keuring 16)
  if(S.plaatsCheck&&S.plaatsCheck.niv===S.niv&&it.niv===S.niv&&it.trede===3&&!it.vooruit&&!['spiegel','instap','succes'].includes(it.bron)){ const P=S.plaatsCheck; P.n++; if(res.goed) P.g++;
    if(P.n>=20){ if(P.g/P.n>=.9&&S.niv<nivMax()) S.plaatsVoorstel=S.niv+1; delete S.plaatsCheck } }
  werkDomBij(it.niv,it.dom);
  // 5. log voor de Sheet
  if(!res.goed&&it.trede!==1) event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:TREDE_LABEL[it.vorm]||it.vorm,trede:it.trede,
    gegeven:gegevenVeilig(it,res),kz:gegevenKeuze(it,res),juist:res.juist,zeker:res.zeker,fouttype:res.fouttype||(res.mis?'Misconceptie: '+res.mis:''),misc:misTag(res.fb,res.mis,it.ld),regelkaart:!!it.rkGebruikt});
  if(it.bron==='spiegel'&&Q&&Q.vorigeFout) event({t:'fout',eid:Q.vorigeFout+'-sp',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Spiegelvraag',trede:3,gegeven:gegevenVeilig(it,res),kz:gegevenKeuze(it,res),juist:res.juist,zeker:res.zeker,spiegelGoed:res.goed});
  badgesBijwerken();
  bewaar();
}
function werkDomBij(n,d){
  const k=domKey(n,d); const oud=S.dom[k]||{}; const b=domB(n,d);
  const nieuw=Object.assign({},oud,{b,n:(oud.n||0)+1,l:Date.now(),u:Date.now()});
  if(oud.herk&&b>=DREMPEL) nieuw.herk=false;
  nieuw.st=domStatus(n,d); S.dom[k]=nieuw;
}

// ---------- foutenbank ----------
// één item per leerdoel; komt terug in dezelfde sessie (na 6-10 vragen) en daarna na 1 en 3 dagen.
// opgelost na 2 keer achter elkaar zelfstandig goed (3 keer bij "Zeker én fout").
function foutenbank(it,res){
  const k=it.ld; const f=S.fb[k]; const nu=Date.now();
  // Zeker-fout opgelost: na een week komt hij nog één keer terug (hypercorrectie, rapport 22-12 punt 4.10). Goed = klaar; fout = weer in de foutenbank.
  if(it.bron==='herhaal'&&f&&f.opgelost&&f.na){ if(res.goed){ S.fb[k]=Object.assign({},f,{na:0,naGoed:nu,u:nu}); return } }
  if(it.bron==='herhaal'&&f&&!f.opgelost){
    const g=Object.assign({},f,{u:nu});
    if(res.goed&&(g.rij||0)>0&&g.dueT>nu){ S.fb[k]=g; return }   // nog niet aan de beurt (morgen): telt niet als extra keer goed (kwaliteitscontrole 1-1-2027)
    if(res.goed){ g.rij=(g.rij||0)+1; if(g.rij>=g.nodig){ g.opgelost=true; g.opgelostOp=nu; if(g.zf) g.na=nu+ZF_NA_DAGEN*864e5; else if(S.ld){ const x=ldS(k), t=nu+3*864e5; if(!x.hd){ x.h=0; x.hd=t } else if(x.hd>t) x.hd=t } } else { g.dueN=1e12; g.dueT=nu+[1,1,3][g.rij]*864e5 } }
    else { g.rij=0; g.dueN=S.aantal+6; g.dueT=0; if(res.zeker===true){ g.zf=true; g.nodig=3 } g.gegeven=gegevenVeilig(it,res); g.kz=gegevenKeuze(it,res); g.juist=res.juist; g.keer=(g.keer||1)+1 }
    g.geparkeerd=false; S.fb[k]=g; return;
  }
  // Frustratie-noodrem: is na hint en uitleg ook de spiegelvraag fout, dan komt dit leerdoel niet nog eens in deze
  // ronde terug. We parkeren het voor 2 dagen; de leerling krijgt eerst een opgave die hij al beheerst (succesItem).
  if(it.bron==='spiegel'&&!res.goed&&f&&!f.opgelost){ S.fb[k]=Object.assign({},f,{dueN:1e12,dueT:nu+NOODREM_DAGEN*864e5,geparkeerd:true,u:nu}); return }
  if(res.goed||it.bron==='spiegel') return;
  const zf=res.zeker===true;   // alleen als het kind echt Zeker koos (niet bij zeker=null: uitgewerkt voorbeeld, opdracht)
  const basis=f&&(!f.opgelost||f.na)?f:{keer:0,t0:nu};   // fout bij de week-terugkomst: verder op het oude item (keer, zf)
  S.fb[k]=Object.assign({},basis,{ld:it.ld,niv:it.niv,dom:it.dom,sub:it.sub,vorm:it.vorm,gegeven:gegevenVeilig(it,res),kz:gegevenKeuze(it,res),juist:res.juist,zeker:res.zeker,
    zf:!!(basis.zf||zf), nodig:(basis.zf||zf)?3:(res.vormWeer&&!basis.keer?1:2), vormWeer:!!res.vormWeer, rij:0, na:0, keer:(basis.keer||0)+1, dueN:S.aantal+6+Math.floor(Math.random()*5), dueT:0, opgelost:false, t:nu, u:nu});
}
const NOODREM_DAGEN = 2;
// Na de noodrem: een opgave uit een leerdoel dat de leerling al beheerst (liefst hetzelfde domein), zodat de ronde
// verdergaat met een succeservaring. Geen beheerst leerdoel? Dan een leerdoel van het niveau eronder. Anders null.
function succesItem(ctx,nietLd){
  const niv=ctx.niv||S.niv, dom=LD[nietLd]?LD[nietLd].dom:ctx.dom;
  const vrij=l=>l.id!==nietLd&&!(S.fb[l.id]&&!S.fb[l.id].opgelost)&&!l.oefen;
  const kan=l=>vrij(l)&&ldS(l.id).b>=DREMPEL&&ldS(l.id).tr===3;
  const lijsten=[LDS.filter(l=>l.niv<=niv&&l.dom===dom&&kan(l)), LDS.filter(l=>l.niv<=niv&&kan(l)), LDS.filter(l=>l.niv===niv-1&&l.dom===dom&&vrij(l))];
  const kand=lijsten.find(x=>x.length); if(!kand) return null;
  kand.sort((a,b)=>ldS(b.id).b-ldS(a.id).b);
  const it=itemVoor(kand[Math.floor(Math.random()*Math.min(3,kand.length))].id); if(!it) return null; it.bron='succes'; return it;
}
const fbOpen = () => Object.entries(S.fb).filter(([k,f])=>!f.opgelost&&LD[k]);
const ZF_NA_DAGEN = 7;
const fbNa = (grens=Date.now()) => Object.entries(S.fb).filter(([k,f])=>f.opgelost&&f.na&&f.na<=grens&&LD[k]);   // opgeloste Zeker-fouten waarvan de week om is
const fbDue = (grens=Date.now()) => fbOpen().filter(([k,f])=>(f.dueN<=S.aantal)||(f.dueT&&f.dueT<=grens)||(grens>Date.now()&&!f.dueT)).concat(fbNa(grens));   // met een grens later vandaag (Herhaal nu) telt een verse fout ook mee, net als in herhaalPlanning

// ---------- welke vraag komt nu? ----------
// ctx: {modus:'slim'|'domein'|'sub'|'ld'|'tijdvak'|'fouten', niv, tv, dom, sub, ld, recent:[ldIds]}
// Zwakke plekken groep 8 (referentiesets CvTE, advies Onderwijskwaliteit, Sander 1-1-2027): in groep 7-8 komen in de Slimme Start
// de onderdelen uit FOCUS_G8 (per vak in core.js, bijv. {sub:['procent']}) iets vaker terug, zolang het kind ze nog niet beheerst
// (onder DREMPEL). Kleine weging bovenop het bijsturen per kind: het domein +10 bij de domeinkeuze, het leerdoel +15 in de score.
// Vakken zonder FOCUS_G8, andere groepen, gewoon oefenen buiten de Slimme Start en een beheerst onderdeel merken niets.
const FOCUS_DOM = 10, FOCUS_LD = 15;
function focusG8Aan(ctx){ try{ return ctx.modus==='slim'&&typeof FOCUS_G8!=='undefined'&&!!FOCUS_G8&&/^groep [78]$/.test(String(S.klas||''))&&+sessionStorage.getItem('opn-slim-tot')>Date.now() }catch(e){ return false } }
const focusLd = l => !!l&&typeof FOCUS_G8!=='undefined'&&!!FOCUS_G8&&(FOCUS_G8.sub||[]).includes(l.sub);
const focusOpen = (niv,d) => LDS.some(l=>l.niv===niv&&l.dom===d&&focusLd(l)&&ldS(l.id).b<DREMPEL);
function volgende(ctx){
  const niv=ctx.niv||S.niv; const recent=ctx.recent||[];
  const inScope = id => { const l=LD[id]; if(!l) return false;
    if(ctx.modus==='fouten'||ctx.modus==='herhaal') return true;
    if(ctx.modus==='ld') return id===ctx.ld;
    if(ctx.modus==='tijdvak') return l.tv===ctx.tv&&l.niv<=niv;
    if(ctx.modus==='regio') return l.regio===ctx.regio&&(!ctx.kant||(l.kanten||[]).includes(ctx.kant));
    if(l.regio) return false;   // regiovensters alleen in de modus 'regio', de foutenbank en herhalen
    if(l.niv!==niv && !(ctx.modus==='slim'&&l.niv<niv)) return false;
    if(ctx.dom&&l.dom!==ctx.dom) return false; if(ctx.sub&&l.sub!==ctx.sub) return false; return true };
  // 1. foutenbank (Zeker én fout eerst)
  const grens=ctx.modus==='herhaal'&&typeof dagEinde==='function'?dagEinde():Date.now();   // Herhaal nu: alles van vandaag, net als de knop
  const due=fbDue(grens).filter(([k])=>inScope(k)).sort((a,b)=>(b[1].zf-a[1].zf)||(a[1].t-b[1].t));
  const kans = ctx.modus==='fouten'||ctx.modus==='herhaal'?1 : due.length&&due[0][1].zf?.6:.35;
  // herhaalvraag uit de foutenbank: geen tweeling van een vraag die net in de ronde was (keuring 16 R1, 24-12); anders het volgende leerdoel
  const fbItem=lijst=>{ for(const [k] of lijst.slice(0,4)) for(let p=0;p<3;p++){ const x=maakItem(k,{trede:3,vorm:LD[k].antw?'open':'mc',bron:'herhaal'}); if(!rondeTweeling(x)) return x } return null };
  if(due.length&&Math.random()<kans){ const x=fbItem(due); if(x) return x }
  if(ctx.modus==='fouten'){ const open=fbOpen().filter(([k,f])=>!(f.rij>0&&f.dueT>Date.now()&&recent.includes(k))).sort((a,b)=>(b[1].zf-a[1].zf)||(a[1].t-b[1].t)); if(open.length) return fbItem(open)||maakItem(open[0][0],{trede:3,vorm:LD[open[0][0]].antw?'open':'mc',bron:'herhaal'}); return null }
  // 1b. herhaalmomenten (gespreide herhaling van beheerste leerdoelen)
  if(['slim','domein','herhaal'].includes(ctx.modus)){ const od=onderhoudDue(grens).filter(([k])=>ctx.modus==='herhaal'||(LD[k].niv<=niv&&(!ctx.dom||LD[k].dom===ctx.dom)&&!recent.includes(k)));
    if(od.length&&(ctx.modus==='herhaal'||Math.random()<.3)) return maakItem(od[0][0],{trede:3,bron:'onderhoud'}); }
  if(ctx.modus==='herhaal') return null;
  if(ctx.modus==='ld') return itemVoor(ctx.ld);
  // oefenen met de regiocanon (Mijn regio): de vensters van de gekozen regio, zwakste eerst
  if(ctx.modus==='regio'){ const tk=REGIO_LDS.filter(l=>l.regio===ctx.regio&&(!ctx.kant||(l.kanten||[]).includes(ctx.kant))); if(!tk.length) return null;
    const sc=l=>{ const x=ldS(l.id); return (100-x.b)+(x.tr===0?12:0)+Math.random()*25-(recent.slice(-2).includes(l.id)?40:0)-(x.b>=95?30:0) };
    tk.sort((a,b)=>sc(b)-sc(a)); return itemVoor(tk[0].id) }
  // oefenen per tijdvak (vanuit de tijdlijn): alle leerdoelen van dat tijdvak tot en met het eigen niveau, zwakste eerst
  if(ctx.modus==='tijdvak'){ const tk=LDS.filter(l=>l.tv===ctx.tv&&l.niv<=niv); if(tk.length){
    const sc=l=>{ const x=ldS(l.id); return (100-x.b)+(x.tr===0?12:0)+Math.random()*25-(recent.slice(-2).includes(l.id)?40:0)-(x.b>=95?30:0) };
    tk.sort((a,b)=>sc(b)-sc(a)); return itemVoor(tk[0].id) } }
  // 2. interleaving: na 3 keer hetzelfde leerdoel een verwarbaar leerdoel
  const laatste=recent.slice(-3);
  if(laatste.length===3&&laatste.every(x=>x===laatste[0])){
    const opties=(LD[laatste[0]].verwar||[]).filter(id=>LD[id]&&LD[id].niv<=niv);
    if(opties.length) return itemVoor(opties[Math.floor(Math.random()*opties.length)]);
  }
  // 2b. plaatjesregel (geschiedenis): bij slim oefenen is minstens één op de drie vragen een vraag met een afbeelding
  if(ctx.modus==='slim'&&typeof SES!=='undefined'&&SES&&SES.soort==='oefen'){ const f=SES.figs||[];
    const film=LD['R'+niv+'.film'], vs=SES.films||[];   // en ongeveer één op de zes een kijkvraag bij een eigen filmpje
    const mc2=(SES.vormen||[]).length>=2&&SES.vormen.slice(-2).every(v=>v==='mc');   // een filmvraag is meerkeuze: nooit als derde meerkeuze op rij
    if(film&&!mc2&&vs.length>=5&&!vs.slice(-5).some(Boolean)) return itemVoor(film.id);
    if(f.length>=2&&!f.slice(-2).some(Boolean)){ const b=LD['R'+niv+'.beeld']; if(b) return itemVoor(b.id) } }
  // 2c. ronde 28-12 (panel): perspectief en kaartlezen zijn gebouwd, maar kwamen in slim oefenen bijna niet voor (2% en 1%).
  // Daarom ongeveer één perspectiefvraag per tien vragen, en vanaf niveau 5 (groep 7) ongeveer één kaartvraag per tien.
  if(ctx.modus==='slim'&&recent.length>=3){ const sub=id=>LD[id]&&LD[id].sub;
    const pv=LD['V'+niv+'.perspectief'], kv=LD['R'+niv+'.kaart'];
    if(pv&&!recent.slice(-9).some(id=>sub(id)==='perspectief')) return itemVoor(pv.id);
    if(kv&&niv>=5&&recent.length>=6&&!recent.slice(-9).some(id=>/\.kaart$/.test(id))) return itemVoor(kv.id); }
  // 2c. plaatjes (N&T 28-12, advies 16: minstens 2 vragen met een plaatje per ronde). Heeft de ronde halverwege nog geen 2 vragen
  // met een plaatje, dan eerst een leerdoel met plaatjes:true, als meerkeuze (daar staat het plaatje). Nooit een leerdoel waarvoor
  // het kind in proefgroep 'o' (zonder plaatjes) zit: dan blijft de meting zuiver. De afwisselregel gaat voor. Vakken zonder de vlag merken niets.
  const pl=plaatjesVraag(ctx,niv,recent,inScope); if(pl) return pl;
  // 3. domein kiezen (slim: zwakste domein krijgt voorrang) en daarbinnen het zwakste leerdoel
  let doms=ctx.dom?[ctx.dom]:DOMEINEN.map(d=>d.id);
  const fg=focusG8Aan(ctx);
  if(doms.length>1){
    const g=doms.map(d=>Math.max(5,105-domB(niv,d))+(fg&&focusOpen(niv,d)?FOCUS_DOM:0)+(recent.length&&LD[recent[recent.length-1]]?.dom===d?-20:0));
    let t=Math.random()*g.reduce((a,b)=>a+Math.max(1,b),0); let i=0; for(;i<g.length;i++){ t-=Math.max(1,g[i]); if(t<=0) break } doms=[doms[Math.min(i,doms.length-1)]];
  }
  let kand=LDS.filter(l=>l.niv===niv&&l.dom===doms[0]&&(!ctx.sub||l.sub===ctx.sub));
  // af en toe onderhoud van lagere niveaus; vaker (35%) in een domein waar de instaptoets een lager niveau aangaf, tot dat lagere niveau op 80% staat
  const prof=S.plaatsing&&S.plaatsing.profiel&&S.plaatsing.profiel[doms[0]]; const zwakDom=ctx.modus==='slim'&&prof&&prof<niv&&domB(prof,doms[0])<DREMPEL;
  if(ctx.modus==='slim'&&Math.random()<((zwakDom||zwakNu())?.35:.12)){ const lager=LDS.filter(l=>l.niv<niv&&l.niv>=(zwakDom?prof:niv-2)&&l.dom===doms[0]); if(lager.length) kand=lager }
  if(!kand.length) kand=LDS.filter(l=>l.niv===niv);
  // Vooruit (leerroute 28-12): staat dit domein op 80% of meer, dan 30% kans op een leerdoel van het volgende niveau in dat domein.
  // Telt niet mee voor toets, diploma, ouder of school: alleen het leerdoel zelf groeit.
  let vooruit=false;
  if(ctx.modus==='slim'&&!ctx.sub&&niv===S.niv&&niv<nivMax()&&domB(niv,doms[0])>=DREMPEL&&Math.random()<.3){ const v=LDS.filter(l=>l.niv===niv+1&&l.dom===doms[0]&&!l.regio); if(v.length){ kand=v; vooruit=true } }
  // sterk kind (85% of meer goed): eerst de leerdoelen afmaken die al begonnen zijn, pas daarna nieuwe (het kind ziet iets af)
  // Proef (keuze Sander 1-1-2027, kwaliteitscontrole expert-leren.tsv:4): ook een kind onder 75% goed maakt eerst begonnen leerdoelen af.
  // Alleen voor de helft van de thuiskinderen (groep n); de andere helft (o) houdt de oude regel, zodat we het verschil meten.
  const bezig=(sterkNu()||(bezigProef()==='n'&&recP()!==null&&recP()<BEZIG_GRENS))?kand.filter(l=>{ const x=ldS(l.id); return x.n>0&&x.b<DREMPEL }).length:0;
  const score=l=>{ const x=ldS(l.id); return (100-x.b) + (fg&&focusLd(l)&&x.b<DREMPEL?FOCUS_LD:0) + (x.tr===0?12:0) + Math.random()*25 - (recent.slice(-2).includes(l.id)?40:0) - (x.b>=95?30:0) + (bezig>=3?(x.n>0&&x.b<DREMPEL?40:x.n===0?-40:0):0) };
  kand.sort((a,b)=>score(b)-score(a));
  const it=itemVoor(kand[0].id); if(vooruit&&it) it.vooruit=true;
  { const g=bezigProef(); if(g&&it) it.proef=Object.assign({},it.proef,{bezig75:g}) }   // proef minder nieuwe stof: groep mee in het leer-event
  return it;
}
// Afwisselregel: nooit meer dan twee keer achter elkaar meerkeuze als het leerdoel ook een andere vorm heeft.
// groep 3-4: een nieuw leerdoel met een uitgewerkt voorbeeld (stappen) begint met 2 voorbeeldbeurten. Alleen voor een kind dat zelf op
// niveau 1-2 zit (bij een ouder kind werken voorbeelden minder goed: expertise-reversal) en alleen als er echt een voorbeeld is.
const jongVoorbeeld = id => !!(LD[id] && LD[id].niv <= 2 && LD[id].stappen && S && (S.niv || 1) <= 2);
function plaatjesVraag(ctx,niv,recent,inScope){
  if(!['slim','domein'].includes(ctx.modus)||typeof SES==='undefined'||!SES||SES.soort!=='oefen'||!SES.n) return null;
  if((SES.i||0)<Math.floor(SES.n/2)||(SES.figN||0)>=2||(SES.plN||0)>=2||tweeKeerMc()) return null;   /* hoogstens 2 gestuurde vragen per ronde (16) */
  // keuring 16: beide proefgroepen krijgen evenveel van deze leerdoelen; groep 'o' krijgt de vraag zonder plaatje, zodat alleen het plaatje verschilt
  const zonder=l=>l.proef&&typeof proefGroep==='function'&&proefGroep(l.id,l.proef)==='o';
  const kand=LDS.filter(l=>l.plaatjes&&l.opties&&l.niv<=niv&&inScope(l.id)&&!recent.slice(-2).includes(l.id));
  if(!kand.length) return null;
  const nieuwFig=x=>x.fig&&!(SES.figZien||[]).includes(x.fig);
  // willekeurige volgorde; per leerdoel een paar pogingen, maar nooit een plaatje dat het kind deze ronde al zag
  // (N&T: soms maar 1-2 schema's per leerdoel). Groep 'o' krijgt meteen de vraag zonder plaatje. Geen nieuw plaatje te vinden: niet sturen.
  for(const l of kand.sort(()=>Math.random()-0.5)){
    const x=ldS(l.id), opt={trede:x.tr||3,vorm:'mc',bron:x.tr===0?'nieuw':'oefen'};
    if(zonder(l)){   // groep 'o': alleen sturen als groep 'n' hier ook een nieuw plaatje zou krijgen (keuring 16), zodat beide groepen even vaak gestuurd worden
      const pg=proefGroep; let kan=false; try{ proefGroep=()=>'n'; for(let p=0;p<8&&!kan;p++) kan=!!nieuwFig(maakItem(l.id,opt)) } finally{ proefGroep=pg }
      if(!kan) continue; const it=maakItem(l.id,opt); it.plaatjesBeurt=true; return it }
    for(let p=0;p<8;p++){ const it=maakItem(l.id,opt); if(nieuwFig(it)){ it.plaatjesBeurt=true; return it } }
  }
  return null;
}
// ---------- Afwisselregel voor het hele oefenen (24-12) ----------
// Nooit drie meerkeuzevragen achter elkaar. Elke getoonde oefenvraag telt mee (ook spiegel-, herhaal-, onderhoud-, succes- en
// wachtrijvragen): vormGetoond() zet hem in SES.vormen. Na twee keer meerkeuze krijgt de volgende vraag eerst een andere vorm
// van hetzelfde leerdoel (afgewisseld); kan dat leerdoel alleen meerkeuze, dan kiest volgendeItem een ander leerdoel.
const oefenVormen = () => (typeof SES!=='undefined'&&SES&&SES.soort==='oefen')?(SES.vormen=SES.vormen||[]):null;
const tweeKeerMc = () => { const h=oefenVormen(); return !!h&&h.length>=2&&h.slice(-2).every(v=>v==='mc') };
function nietMcVormen(ld){ let vs=[...new Set(vormen(ld))].filter(v=>v!=='mc');
  if(typeof sjabloonFilter==='function'&&vs.length) vs=[...new Set(sjabloonFilter(ld,vs))];
  if(typeof invoerStap==='function'&&invoerStap(ld)==='tik') vs=vs.filter(v=>['koppel','volgorde','tik','twee'].concat(TIKVORMEN).includes(v));
  return vs }
// tweelingvragen: de hele ronde telt mee, spiegelvragen ook (keuring 16)
const RONDE_TW = 60;
function rondeTweeling(x){ if(!x||typeof SES==='undefined'||!SES||!SES.tw) return false; const gehad=[].concat(...SES.tw); return tweelingSleutels(x).some(k=>gehad.includes(k)) }
function andereVorm(it){
  const ld=LD[it.ld]; if(!ld) return null; const vs=nietMcVormen(ld);
  const gehad=(typeof SES!=='undefined'&&SES&&SES.tw)?[].concat(...SES.tw):[];   // geen tweelingvraag van wat net geweest is
  for(const vorm of shuffle(vs)) for(let k=0;k<30;k++){   // sommige opgaven kunnen een vorm niet (dan wordt het meerkeuze): andere seed proberen
    try{ const n=maakItem(it.ld,{trede:it.trede,bron:it.bron,vorm}); if(n.vorm!=='mc'&&!tweelingSleutels(n).some(x=>gehad.includes(x))){ if(it.leeropdracht) n.leeropdracht=it.leeropdracht; return it.lang?taalladder(n):n } }catch(e){} }
  return null }
function afgewisseld(it){ if(!it||it.vorm!=='mc'||!tweeKeerMc()) return it;
  if(typeof SES!=='undefined'&&SES&&SES.ctx&&SES.ctx.modus==='denkfout') return it;   // oefen je denkfout: bewust meerkeuze met die denkfout als keuze
  return andereVorm(it)||it }
// laatste redmiddel na twee keer meerkeuze: een leerdoel van dit niveau (of één lager) dat echt een andere vorm kan
function nietMcItem(ctx,gehad){ const niv=ctx.niv||S.niv, recent=ctx.recent||[];
  const kan=l=>{ const t=ldS(l.id).tr; return t===1||t===2||nietMcVormen(l).length>0 };
  const kand=shuffle(LDS.filter(l=>l.niv<=niv&&l.niv>=niv-1&&(!ctx.dom||l.dom===ctx.dom)&&(!ctx.sub||l.sub===ctx.sub)&&!l.oefen&&!recent.slice(-2).includes(l.id)&&kan(l)));
  for(const l of kand.slice(0,8)){ let x=null; try{ x=afgewisseld(itemVoor(l.id)) }catch(e){}
    if(x&&x.vorm!=='mc'&&!tweelingSleutels(x).some(k=>(gehad||[]).includes(k))) return x }
  return null }
function vormGetoond(it){ const h=oefenVormen(); if(h&&it){ h.push(it.vorm); if(h.length>10) h.shift(); if(it.fig||it.plaatjesBeurt) SES.figN=(SES.figN||0)+1; if(it.fig) (SES.figZien=SES.figZien||[]).push(it.fig); if(it.plaatjesBeurt) SES.plN=(SES.plN||0)+1;   /* plaatjes in deze ronde tellen (N&T 28-12); een gestuurde beurt telt ook voor proefgroep 'o' (keuring 16) */
  // één leerdoel oefenen: een getoonde vraag uit een ander leerdoel is een tussenvraag (label, telt niet mee); tel hoeveel vragen sindsdien
  if(SES.ctx&&SES.ctx.modus==='ld'&&SES.ctx.ld){ if(it.ld!==SES.ctx.ld) it.tussen=true; SES.sindsTussen=it.tussen?0:(SES.sindsTussen==null?99:SES.sindsTussen)+1 } } }
function itemVoor(id){ const x=ldS(id), opt={trede:x.tr===0?(jongVoorbeeld(id)?1:3):x.tr,bron:x.tr===0?'nieuw':'oefen'};
  let it=maakItem(id,opt);
  it=afgewisseld(it);
  const h=(typeof SES!=='undefined'&&SES&&SES.soort==='oefen')?(SES.vormen=SES.vormen||[]):null;
  if(h){ const f=SES.figs=SES.figs||[]; f.push(!!it.fig); if(f.length>10) f.shift(); const g=SES.films=SES.films||[]; g.push(/<video/.test(it.fig||'')); if(g.length>10) g.shift() }
  // nieuw leerdoel: eerst een korte uitleg, één keer per leerdoel (Rosenshine; zoals Rekenen, Taal en Engels)
  if(x.tr===0&&opt.bron==='nieuw'&&LD[id].uitleg&&!(S.lo&&S.lo[id])){ it.leeropdracht=true; S.lo=Object.assign({},S.lo,{[id]:1}) }
  return it }

// ---------- niveau omlaag ----------
// als op het huidige niveau 24 zelfstandige vragen gemaakt zijn en minder dan 40% goed is, gaat de leerling een niveau terug
// Eerder ingrijpen: na 10 zelfstandige vragen onder 40% komen bij de zwakste leerdoelen de uitgewerkte voorbeelden
// terug en krijgt de docent een signaal "vastgelopen" (één keer per niveau).
function checkVastgelopen(){
  if(!S.niv||S.recNiv!==S.niv||S.rec.length<10) return false;
  const laatste=S.rec.slice(-10); if(laatste.reduce((a,b)=>a+b,0)/10>=.4) return false;
  S.vast=S.vast||{}; if(S.vast[S.niv]) return false; S.vast=Object.assign({},S.vast,{[S.niv]:Date.now()});
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&l.stappen).sort((a,b)=>ldS(a.id).b-ldS(b.id).b).slice(0,4);
  zwak.forEach(l=>{ const x=ldS(l.id); if(x.tr===3) S.ld[l.id]=Object.assign({},x,{tr:2,frij:0,u:Date.now()}) });
  event({t:'signaal',soort:'vastgelopen',niveau:S.niv,leerdoelen:zwak.map(l=>l.id).join(' '),pGoed:Math.round(100*laatste.reduce((a,b)=>a+b,0)/10)});
  bewaar(); return true;
}
// Voorstel na de plaatsingscontrole: het kind kiest zelf of het een niveau omhoog gaat.
function plaatsOmhoog(){ if(S.plaatsVoorstel!==S.niv+1||S.niv>=nivMax()) return go('home'); const van=S.niv; S.niv=van+1; S.max=Math.max(S.max||0,S.niv); S.rec=[]; S.recNiv=S.niv; delete S.plaatsVoorstel;
  DOMEINEN.forEach(d=>werkDomBij(S.niv,d.id)); event({t:'niveau',van,naar:S.niv,reden:'plaatsingscontrole omhoog'}); bewaar(); go('home') }
function plaatsNee(){ delete S.plaatsVoorstel; bewaar(); go('home') }
// Hoe het nu gaat over de laatste 10 zelfstandige antwoorden op het eigen niveau (leerroute 28-12)
let BEZIG_GRENS=.75;   // proef: onder deze score eerst begonnen leerdoelen afmaken
const bezigProef = () => typeof proefGroep==='function'?proefGroep('alle','bezig75'):'';   // proef minder nieuwe stof onder 75% (1-1-2027)
const recP = () => { const r=(S.rec||[]).slice(-10); return r.length>=10?r.reduce((a,b)=>a+b,0)/r.length:null };
const zwakNu = () => { const p=recP(); return p!==null&&p<.5 };
const sterkNu = () => { const p=recP(); return p!==null&&p>=.85 };
// Korte vaste zinnen voor groep 3-6 (melding Engels 28-12)
const kortZin = () => /^groep [3-6]$/.test(String(S.klas||'')) || (!S.klas&&(S.niv||1)<=4);
function checkNiveauOmlaag(){
  // plaatsingscontrole: onder 40% goed na 10 opgaven gaat het niveau eerder terug (leerroute 28-12)
  const P=S.plaatsCheck; if(P&&P.niv===S.niv&&S.niv>nivMin()&&P.n>=10&&P.g/P.n<.4){ const van=S.niv; S.niv=van-1; S.rec=[]; S.recNiv=S.niv; delete S.plaatsCheck; delete S.plaatsVoorstel;
    event({t:'niveau',van,naar:S.niv,reden:'plaatsingscontrole'}); bewaar(); return true }
  // na 14 zelfstandige antwoorden in plaats van 24 (leerroute 28-12: een zwak kind zit anders te lang te laag te scoren)
  if(!S.niv||S.niv<=nivMin()||S.recNiv!==S.niv||S.rec.length<14) return false;
  const p=S.rec.reduce((a,b)=>a+b,0)/S.rec.length;
  if(p>=.4) return false;
  const van=S.niv; S.niv=van-1; S.rec=[]; S.recNiv=S.niv;
  event({t:'niveau',van,naar:S.niv,reden:'beheersing te laag'});
  bewaar(); return true;
}

// ---------- badges ----------
const BADGES = [
  {id:'start',e:'🚀',naam:'Gestart',uit:'Instaptoets gemaakt',test:()=>!!S.plaatsing},
  // badges voor leergedrag, niet voor het aantal vragen (rapport 22-12 punt 4.9, Li, Ma & Shi 2023)
  // al verdiend blijft verdiend: 100 en 500 opgaven worden niet meer uitgedeeld, maar wie ze heeft, ziet ze nog
  {id:'o100',e:'💯',naam:'100 opgaven',uit:'100 opgaven gemaakt',oud:true,test:()=>false},
  {id:'o500',e:'🏋️',naam:'500 opgaven',uit:'500 opgaven gemaakt',oud:true,test:()=>false},
  {id:'h10',e:'🔁',naam:'Herhaler',uit:'10 keer goed onthouden bij het herhalen',test:()=>Object.values(S.ld||{}).reduce((t,x)=>t+(x.hg||0),0)>=10},
  {id:'h50',e:'🧠',naam:'Sterk geheugen',uit:'50 keer goed onthouden bij het herhalen',test:()=>Object.values(S.ld||{}).reduce((t,x)=>t+(x.hg||0),0)>=50},
  {id:'zf5',e:'💡',naam:'Denkfout gevonden',uit:'5 fouten opgelost waarbij je eerst zeker was',test:()=>Object.values(S.fb||{}).filter(f=>f.opgelost&&f.zf).length>=5},
  {id:'sab',e:'🕵️',naam:'Saboteur-jager',uit:'10 Saboteurs ontmaskerd (fout in een tekst gevonden en verbeterd)',test:()=>(S.sabGoed||0)>=10},
  {id:'fb10',e:'🧹',naam:'Opruimer',uit:'10 fouten uit je foutenbank opgelost',test:()=>Object.values(S.fb).filter(f=>f.opgelost).length>=10},
  {id:'zilver4',e:'🎯',naam:'Klaar voor de toets',uit:'Alle zes domeinen op zilver',test:()=>S.niv&&DOMEINEN.every(d=>domB(S.niv,d.id)>=80)},
  {id:'dip1',e:'🎓',naam:'Eerste diploma',uit:'Een niveautoets gehaald',test:()=>Object.keys(S.diplomas).length>=1},
  {id:'po',e:'🏅',naam:'Klaar voor de brugklas',uit:'Niveautoets van Niveau 8 gehaald: de hele tijdlijn',test:()=>!!S.diplomas[8]},
  {id:'k3',e:'🏅',naam:'Moderne tijd',uit:'Niveautoets van Niveau 11 gehaald',test:()=>!!S.diplomas[11]},
  {id:'alle',e:'🏆',naam:'Alle tijdvakken',uit:'Niveautoets van Niveau 12 gehaald',test:()=>!!S.diplomas[12]}
];
function badgesBijwerken(){ BADGES.forEach(b=>{ if(!S.badges.includes(b.id)&&b.test()){ S.badges=S.badges.concat([b.id]); setTimeout(()=>melding(`${b.e} Badge: ${b.naam}`),600) } }) }

// ===== Tweelingvragen (regel 12-12): dezelfde vraag in een andere vorm (open, meerkeuze) of met andere keuzes is hetzelfde item =====
// Twee sleutels: (1) leerdoel + de gegenereerde opgave (it.v), los van vorm en extra tips; (2) leestekst + vraagtekst + goed antwoord,
// voor dezelfde vraag in een ander leerdoel. Een spiegelvraag heeft een andere opgave en blijft een ander item.
function tweelingSleutels(it){ if(!it) return [];
  const schoon=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').toLowerCase().replace(/\s+/g,' ').trim(), uit=[];
  if(it.ld&&it.v!==undefined){ let v; try{ v=JSON.stringify(it.v) }catch(e){} if(v&&v!=='{}'&&v!=='null') uit.push(it.ld+'#'+v) }
  const vr=schoon(it.vorm==='sab'?it.sab&&it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vorm==='tik'?it.tik&&it.tik.vraag:it.vorm==='volgorde'?it.vvraag:it.vraag);
  const goed=(it.opties||[]).filter(o=>o.goed).map(o=>o.t)[0], antw=schoon(it.antw!=null&&it.antw!==''&&typeof it.antw!=='object'?it.antw:goed);
  if(vr&&antw&&!['koppel','volgorde','tik','sab'].includes(it.vorm)) uit.push(schoon(it.tekst).slice(0,80)+'|'+vr+'|'+antw);   // bij koppel, volgorde, tik en sab zegt de opdrachtzin alleen niet genoeg
  if(it.vorm==='tik'&&it.tik&&vr){ const w=(it.tik.woorden||[]).map(String), g=[].concat(it.tik.goed==null?[]:it.tik.goed);   // zelfde tikvraag = zelfde opdracht, zelfde woorden en dezelfde goede woorden (24-12). Op de woorden zelf en niet op hun plek: een geschudde luistervraag blijft dezelfde, twee zinnen met de goede op plek 0 zijn verschillend
    uit.push('tik|'+vr+'|'+w.slice().sort().join(' ')+'|'+g.map(i=>w[i]==null?String(i):w[i]).sort().join(' ')) }
  // koppel en volgorde (melding Sander 28-12: dezelfde koppel- of volgordevraag kwam twee of drie keer in één toets): wat het kind ziet,
  // los van de volgorde waarin het op het scherm staat
  if(it.vorm==='koppel'&&Array.isArray(it.paren)) uit.push('koppel|'+it.paren.map(x=>schoon(Array.isArray(x)?x.join(' = '):JSON.stringify(x))).sort().join('|'));
  if(it.vorm==='volgorde'&&Array.isArray(it.stappen)) uit.push('volg|'+vr+'|'+it.stappen.map(x=>schoon(Array.isArray(x)?x[0]:x)).sort().join('|'));
  // zelfde vraagtekst en zelfde goede antwoord in hetzelfde leerdoel = zelfde vraag, welke vorm of keuzes er ook bij staan
  const nrm=t=>(t!=null&&typeof t==='object'?JSON.stringify(t):String(t==null?'':t)).replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim();
  const q=it.sab?nrm('sab '+(it.sab.intro||'')+' '+(it.sab.fw||'')):nrm(it.vraag||it.v), gd=nrm(it.antw!=null?it.antw:(it.opties||[]).filter(o=>o.goed).map(o=>o.t).join(' '));
  if(it.ld&&q.length>=6&&gd) uit.push('q:'+it.ld+'|'+q+'|'+gd);
  if(it.v&&it.v.kern) uit.push('kern|'+it.v.kern);   // vak kan zelf zeggen waar de vraag over gaat (bijv. begrip in twee richtingen)
  return uit }
// Is het item een tweeling van een vraag die net geweest is (gehad = lijst sleutels)? Dan opnieuw maken: zelfde leerdoel en vorm, andere opgave.
function geenTweeling(it,gehad,n){ if(!it||it.bron==='spiegel'||!gehad||!gehad.length) return it;
  const tw=x=>tweelingSleutels(x).some(k=>gehad.includes(k));
  for(let i=0;i<(n||20)&&tw(it);i++){
    try{ const x=maakItem(it.ld,{trede:it.trede,vorm:it.vorm,bron:it.bron}); if(it.leeropdracht) x.leeropdracht=it.leeropdracht; it=x }catch(e){ break } }
  return it }
// Een lijst (toets, oefentoets, meting) zonder tweelingen: een tweeling wordt een nieuw item van hetzelfde leerdoel en dezelfde vorm
function zonderTweelingen(items,gehad){ const g=(gehad||[]).slice();
  return items.map(it=>{ if(!it) return it; let x=it;
    for(let i=0;i<40&&tweelingSleutels(x).some(k=>g.includes(k));i++){ try{ const n=maakItem(it.ld,{trede:it.trede||3,vorm:it.vorm,bron:it.bron}); if(n.vorm===it.vorm) x=n }catch(e){ break } }
    for(let i=0;i<40&&tweelingSleutels(x).some(k=>g.includes(k));i++){ try{ x=maakItem(it.ld,{trede:it.trede||3,bron:it.bron}) }catch(e){ break } }
    g.push(...tweelingSleutels(x)); return x }) }
