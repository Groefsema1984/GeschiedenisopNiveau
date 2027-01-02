// ===== Leerdoelen, opgaven maken, tonen en nakijken (taal) =====
// Een leerdoel heeft een generator gen(r) die met een seed een opgave kiest uit een vragenbank (woordenlijst,
// zinnen, teksten) of hem opbouwt met een regel (werkwoordspelling). Elke opgave, spiegelvraag en toetsvraag
// wordt daaruit gemaakt; tools/controleer.js maakt elk leerdoel honderden keren en controleert het resultaat.
//
// Velden van een leerdoel (alle optioneel behalve id, niv, dom, sub, naam, uitleg, gen, vraag):
//   opties(v)  → [[tekst, goed, feedback, denkfout]]       meerkeuze
//   antw(v)    → 'tekst'  (+ alt(v) → andere goede antwoorden, hoofd:true = hoofdletters tellen mee,
//                leesteken:true = leestekens tellen mee) open vraag; fouten(v) → [[fout antwoord, feedback, denkfout]]
//   stappen(v) → [[tekst met {?}, invulwaarde of null]]  uitgewerkt voorbeeld (fase 1) en invulstap (fase 2)
//   waarom     → {vraag, opties:[goed, fout, fout]}       checkvraag bij het uitgewerkte voorbeeld
//   sab(v)     → {intro, stappen:[zinnen], fout, juist, vraag, uitleg}   De Saboteur: zoek de foute zin en verbeter
//   volg(v)    → {vraag, delen:[in goede volgorde], ook:[[andere goede volgorde als indexen]]}
//   tik(v)     → {vraag, woorden:[...], goed:[indexen]}   tik de goede woorden in een zin
//   koppel(v,r)→ {vraag, paren:[[links, rechts]]}
//   v3(v)      → {vraag, goed, bijna, fout, kijkwijzer:[...]}   drie antwoorden vergelijken (schrijven)
//   tekst(v)   → leestekst (html) die boven de vraag staat
//   dictee(v)  → woord of zin die de app voorleest (dictee); de leerling schrijft het op
const LD = {}; const LDS = [];
function L(def){
  def.rm = false;
  def.verwar = def.verwar||[];
  if(LD[def.id]) throw new Error('Dubbel leerdoel '+def.id);
  LD[def.id]=def; LDS.push(def); return def;
}
const ldsVan = (niv,dom,sub) => LDS.filter(l=>l.niv===niv&&(!dom||l.dom===dom)&&(!sub||l.sub===sub));
// in de instaptoets en de niveautoets: geen leerdoelen die alleen voor oefenen zijn (luisteren: niet elke klas heeft koptelefoons)
const toetsLds = (niv,dom) => { const l=ldsVan(niv,dom).filter(x=>!x.oefen); return l.length?l:ldsVan(niv,dom) };
const subVan = (dom,id) => (SUBDOMEINEN[dom]||[]).find(s=>s.id===id)||{id,naam:id};
const eenheidVan = () => '';
const antwTekst = (ld,v,x=ld.antw?ld.antw(v):'') => String(x);
// stap in een uitwerking: [tekst, invulwaarde]
const st = (t,x=null) => [t,x];

// welke vraagvormen kan dit leerdoel op trede 3 (zelf doen)?
function vormen(ld){
  // plaatje op de tijdlijn (advies 25-12): werkvormen meten per kind en per leerdoel (proefGroep, ld.proef='plaats').
  // Groep o krijgt hetzelfde plaatje als gewone meerkeuze, groep n meestal slepen of tikken. School, pilot en demo: de gewone stof (met slepen).
  if(ld.plaats) return typeof proefGroep==='function'&&ld.proef&&proefGroep(ld.id,ld.proef)==='o'?['mc']:['plaats','plaats','mc'];
  const v=[];
  if(ld.opties){ v.push('mc'); if(!ld.antw) v.push('mc') }
  if(ld.antw) v.push('open','open');
  if(ld.sab) v.push('sab'); if(ld.volg) v.push('volgorde'); if(ld.tik) v.push('tik','tik');
  if(ld.koppel) v.push('koppel','koppel'); if(ld.v3) v.push('v3'); if(ld.twee) v.push('twee','twee');
  return v;
}
// vormen waarvoor je niet hoeft te typen (jonge leerlingen beginnen hiermee)
const TIKVORMEN = ['mc','koppel','volgorde','tik','twee','plaats'];
// heeft deze opgave (v) wat de vorm nodig heeft? Bij geschiedenis is dat afhankelijk van het soort vraag dat gen koos.
function vormKan(ld,v,vorm){
  try{
    if(vorm==='open') { const a=ld.antw?ld.antw(v):null; return a!=null&&String(a)!=='' }
    if(vorm==='volgorde') return !!(ld.volg&&ld.volg(v)); if(vorm==='sab') return !!(ld.sab&&ld.sab(v));
    if(vorm==='plaats') return !!(ld.plaats&&ld.plaats(v));
    if(vorm==='tik') return !!(ld.tik&&ld.tik(v)); if(vorm==='twee') return !!(ld.twee&&ld.twee(v));
  }catch(e){ return false }
  return true;
}

// ---------- tekst vergelijken ----------
const NORM_QUOTES = s => String(s==null?'':s).replace(/[’‘`´]/g,"'").replace(/[“”„]/g,'"');
function normTekst(s,ld={}){
  let t=NORM_QUOTES(s).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
  if(!ld.hoofd) t=t.toLowerCase();
  if(!ld.leesteken) t=t.replace(/[.!?;:,]+$/,'').trim();
  return t;
}
// checkronde 17-12: een open antwoord telt ook goed met of zonder lidwoord ervoor ("de Noordzee" = "Noordzee"),
// zonder trema of accent (hindoeïsme zonder trema) en met spatie in plaats van koppelteken ("wij zij denken"). Kennisvak: de inhoud telt, niet de spelling.
// ld.streng: precies zo nakijken (bijvoorbeeld als het lidwoord zelf het antwoord is).
const soepelTekst = t => t.normalize('NFD').replace(/\p{M}/gu,'').replace(/([\p{L}\p{N}])\s*-+\s*(?=\p{L})/gu,'$1 ').replace(/\s+/g,' ').trim();
const zonderLidwoord = t => t.replace(/^(?:de|het|een|'t)\s+(?=\S)/,'');   // alleen van de invoer: "de Ruyter" mag niet als "Ruyter" goed tellen
// 25-12 (keuring 16, onterecht fout): een rangtelwoord in cijfers is hetzelfde als voluit ("1e Wereldoorlog" = "Eerste Wereldoorlog",
// "1ste" en "1de" ook), en bij een eeuw mag een Romeins cijfer ("XVI" of "XVIe eeuw" = "16e eeuw"). Niet bij ld.streng.
const RANG_WOORD = ['eerste','tweede','derde','vierde','vijfde','zesde','zevende','achtste','negende','tiende','elfde','twaalfde','dertiende','veertiende','vijftiende','zestiende','zeventiende','achttiende','negentiende','twintigste','eenentwintigste'];
const romeinsGetal = r => { const w={i:1,v:5,x:10,l:50,c:100}; let n=0; for(let k=0;k<r.length;k++){ const a=w[r[k]], b=w[r[k+1]]||0; n+= a<b?-a:a } return n };
function rangNorm(t){
  t=t.replace(/\b(\d+)\s*(?:ste|de|e)\b/g,'$1e').replace(/\p{L}+/gu,w=>{ const i=RANG_WOORD.indexOf(w); return i<0?w:(i+1)+'e' });
  const m=t.match(/^(de )?([ivxlc]+)(e)?( eeuw)?$/); if(m&&(m[4]||m[3]||t===m[2])){ const n=romeinsGetal(m[2]); if(n>0&&n<=21) t=(m[1]||'')+n+'e'+(m[4]||'') }
  return t }
// alleen als het goede antwoord zelf een rangtelwoord of eeuw bevat; anders geldt de gewone naamregel (keuring 16: 'groot' mocht niet goed zijn bij Hugo de Groot)
function rangGelijk(a,b){ const ra=rangNorm(a), rb=rangNorm(b); if(!/\b\d+e\b/.test(rb)) return false; return ra===rb||ra+' eeuw'===rb||ra===rb+' eeuw'||('de '+ra)===rb||ra===('de '+rb) }
function tekstGelijk(x,goed,ld){ const a=normTekst(x,ld), soepel=!(ld&&ld.streng), alle=[].concat(goed);
  // bij een gewoon zelfstandig naamwoord ("het huishouden", "het Franse leger") mag het lidwoord ook in het antwoord wegvallen,
  // bij een naam niet ("de Ruyter", "De Gelderlander", "De Nachtwacht van Rembrandt"). Naam = een van de goede antwoorden
  // eindigt op een woord met hoofdletter (keuring 16: over álle goede antwoorden samen, zodat een alt 'de ruyter' niet telt als gewoon woord)
  const kaal=g=>NORM_QUOTES(g).replace(/<[^>]+>/g,'').trim();
  const naam=alle.some(g=>/\p{Lu}[\p{L}\p{N}'’.-]*$/u.test(kaal(g)));
  return alle.some(g=>{ const b=normTekst(g,ld); if(a===b) return true; if(!soepel||!a) return false; const sa=soepelTekst(a), sz=soepelTekst(zonderLidwoord(a)), sb=soepelTekst(b);
    return sa===sb||sz===sb||(!naam&&(sa===soepelTekst(zonderLidwoord(b))||sz===soepelTekst(zonderLidwoord(b))))||rangGelijk(sa,sb)||rangGelijk(sz,soepelTekst(zonderLidwoord(b))) }) }
// 25-12 (Sander: "lampje" bij licht; voorstel en keuring 16): bij een gewoon woord tellen enkelvoud, meervoud, verkleinwoord
// en de vorm met -e als hetzelfde woord (lamp, lampen, lampje, lampjes), en mag er "je" voor of "aan" achter staan ("je lampjes aan").
// Niet bij ld.streng, niet bij vakbegrippen uit BEGRIP (daar alleen de lijst), niet bij namen en niet bij getallen.
let VORMEN_SOEPEL=true;
const BEGRIP=new Set([]);   // vakbegrippen waar een andere vorm een ander begrip is (keuring 16, 25-12)
const isBegrip=(goed,ld)=>!!(ld&&ld.streng)||[].concat(goed).some(g=>BEGRIP.has(soepelTekst(normTekst(g,{}))));
// ---------- Nederlandse woordvormen (soepel nakijken, keuring 16 r2, 25-12) ----------
// Twee woorden zijn "hetzelfde woord" als ze allebei een vorm zijn van één grondwoord: het woord zelf, het meervoud,
// het verkleinwoord (ook meervoud) of de vorm met -e (rode, witte). De vormen worden met de echte spellingregels gemaakt,
// dus lamp/lampen/lampje/lampjes en boom/bomen/boompje tellen gelijk, maar mol/molen, kok/koken en bom/bomen niet.
const nlOnbeklemtoond = w => /[^aeiou]e[lnrm]$/.test(w) && (w.match(/[aeiouy]+/g) || []).length >= 2;   // tafel, vader, bezem, wagen
const NL_KORT_RE = /^(.*[^aeiou])?([aeiou])([bdfgklmnprst])$/;
// Latijnse woorden op -tor/-sor/-nor/-mor (sector, motor, sensor, donor): meervoud op -en en -s, geen korte klinker
// (sectoren/sectors, niet sectorren). Niet bij andere -or (bevror, gebor: stammen van werkwoorden; keuring K1, 25-12)
const nlOpOr = w => /[tsnm]or$/.test(w) && (w.match(/[aeiouy]+/g) || []).length >= 2;
const NL_KORT = { test: w => NL_KORT_RE.test(w) && !nlOnbeklemtoond(w) && !nlOpOr(w), exec: w => nlOnbeklemtoond(w) || nlOpOr(w) ? null : w.match(NL_KORT_RE) };   // korte klinker + één medeklinker: bal, mol, kat
// meervoud met een lange klinker na een korte (vat/vaten, dag/dagen) en andere uitzonderingen
const NL_ONREGELMATIG = { dag: ['dagen'], vat: ['vaten'], glas: ['glazen'], pad: ['paden'], gat: ['gaten'], slot: ['sloten'], schip: ['schepen'], lid: ['leden'], weg: ['wegen'], bad: ['baden'], blad: ['bladen', 'bladeren'], dak: ['daken'], hof: ['hoven'], god: ['goden'], staf: ['staven'], spel: ['spellen', 'spelen'], schildpad: ['schildpadden'], verbod: ['verboden'], gebod: ['geboden'], gebed: ['gebeden'], oorlog: ['oorlogen'], slag: ['slagen'], gebrek: ['gebreken'], bevel: ['bevelen'], kind: ['kinderen'], ei: ['eieren'], kalf: ['kalveren'], lam: ['lammeren'], rund: ['runderen'], volk: ['volken', 'volkeren'], stad: ['steden'], smid: ['smeden'], koe: ['koeien'], vlo: ['vlooien'], stoel: ['stoelen'] };
// geen samenstelling, al lijkt het einde op een woord uit de lijst hierboven (over+dag, is+lam; keuring K2/K3)
const NL_GEEN_SAMEN = new Set(['overdag', 'onderweg', 'islam', 'bevat', 'omvat']);
// kleuren zijn bijvoeglijke naamwoorden: alleen de vorm met -e (rode), geen meervoud of verkleinwoord (witten, blauws)
const NL_KLEUR = new Set(['rood', 'wit', 'geel', 'groen', 'blauw', 'zwart', 'oranje', 'paars', 'roze', 'grijs', 'bruin']);
const NL_LANG = /^(.*[^aeiou])?(aa|ee|oo|uu)([^aeiouyj])$/;          // lange klinker + één medeklinker: boom, maag, been
const nlZv = x => x.replace(/s$/, 'z').replace(/f$/, 'v');
// Kwaliteitsronde 27-12 (16, A3): korte Engelse leenwoorden krijgen een meervoud op -s (bots, robots, prompts, bugs).
// Een vaste lijst, zodat gewone Nederlandse woorden (bom/bommen, pot/potten) niet ook op -s goed tellen.
const NL_LEEN_S = new Set('robot chatbot prompt bug account app chip game link website blog vlog laptop hacker tablet gamer influencer like post tweet selfie meme cookie update download upload chat podcast trend hashtag'.split(' '));
function nlMeervouden(w) {
  const r = [];
  if (NL_ONREGELMATIG[w]) return NL_ONREGELMATIG[w];
  if (NL_LEEN_S.has(w)) return [w + 's'];
  // 16 A3: -aar na een onbeklemtoonde lettergreep krijgt -s en -en (verzamelaars, leraren/leraars, jagers-verzamelaars)
  if (/[^aeiou]aar$/.test(w) && !/(jaar|haar|baar)$/.test(w) && (w.match(/[aeiouy]+/g) || []).length >= 3) return [w + 's', w.slice(0, -3) + 'aren'];   // niet bij -jaar, -haar, -baar (keuring 16: schrikkeljaren, isobaren)
  // samenstelling: het laatste deel bepaalt het meervoud (toeslag/toeslagen, werkdag/werkdagen, fietspad/fietspaden).
  // Voorstuk minstens 3 letters en niet op ge-/be- (geslot, beweg, opgeslag zijn werkwoordstammen; keuring K2)
  if (!NL_GEEN_SAMEN.has(w)) for (let i = 3; i <= w.length - 3; i++) { const st = w.slice(i), vs = w.slice(0, i);
    if (NL_ONREGELMATIG[st] && !/(?:ge|be)$/.test(vs)) return NL_ONREGELMATIG[st].map(x => vs + x); }
  if (nlOpOr(w)) return [w + 'en', w + 's'];
  if (/heid$/.test(w)) return [w.slice(0, -4) + 'heden'];
  if (nlOnbeklemtoond(w) || /(?:je)$/.test(w)) return [w + 's'];   // tafels, vaders, bezems, lampjes
  if (/[aiouy]$/.test(w)) return [w + 's'];                                          // auto's (zonder apostrof)
  if (/e$/.test(w)) return [w + 's', w + 'n'];                                       // ziektes, ziekten, bacterie(e)n
  let m = w.match(NL_LANG); if (m) return [(m[1] || '') + m[2][0] + nlZv(m[3]) + 'en'];  // bomen, magen, benen
  m = NL_KORT.exec(w); if (m) return [w + m[3] + 'en'];                              // ballen, mollen, katten
  r.push(w + 'en'); const z = nlZv(w); if (z !== w) r.push(z + 'en');                // lampen, huizen, brieven
  return r;
}
function nlVerkleinwoorden(w) {
  const r = [];
  if (NL_KORT.test(w) && /[lnrm]$/.test(w) || /[aeiou]ng$/.test(w)) r.push((/ng$/.test(w) ? w : w + w.slice(-1)) + 'etje');   // balletje, kammetje, ringetje
  if (/m$/.test(w) && !NL_KORT.test(w)) r.push(w + 'pje', w + 'etje');                // boompje, bloempje, bloemetje (niet lampje van lam)
  if (/(?:[aeiouy]|[aeiou][lnrw]|[lnr]w|e[lnr])$/.test(w) && !NL_KORT.test(w)) r.push(w + 'tje');   // stoeltje, deurtje, tafeltje, beentje
  if (/(?:[aiouy])$/.test(w)) r.push(w + w.slice(-1) + 'tje');                        // autootje
  if (/[bcdfgkpstxz]$/.test(w)) r.push(w + 'je');                                     // lampje, hartje, lichtje
  return r.concat(r.map(x => x + 's'));
}
function nlEvorm(w) {                                                                 // rode, witte, groene
  let m = w.match(NL_LANG); if (m) return (m[1] || '') + m[2][0] + nlZv(m[3]) + 'e';
  m = NL_KORT.exec(w); if (m) return w + m[3] + 'e';
  return /[^aeiouy]$/.test(w) ? nlZv(w) + 'e' : w;
}
function nlVormen(b) { if (b.length < 3) return new Set([b]); if (NL_KLEUR.has(b)) return new Set([b, nlEvorm(b)]); return new Set([b, ...nlMeervouden(b), ...nlVerkleinwoorden(b), nlEvorm(b)]); }
function nlGrondwoorden(x) {                                                          // mogelijke grondwoorden van een vorm
  const s = new Set([x]), voeg = y => { if (y && y.length >= 3) { s.add(y); s.add(y.replace(/z$/, 's').replace(/v$/, 'f')); } };
  const kaal = x.replace(/s$/, '');
  [/etje$/, /pje$/, /tje$/, /je$/].forEach(re => { if (re.test(kaal)) { const y = kaal.replace(re, ''); voeg(y); if (/(.)\1$/.test(y)) voeg(y.slice(0, -1)); if (/(.)\1$/.test(y.slice(0, -1) + 'x')) { } } });
  if (/heden$/.test(x)) voeg(x.slice(0, -5) + 'heid');
  if (/en$/.test(x)) { const y = x.slice(0, -2); voeg(y); if (/(.)\1$/.test(y)) voeg(y.slice(0, -1)); const m = y.match(/^(.*[^aeiou])?([aeiou])([^aeiou])$/); if (m) voeg((m[1] || '') + m[2] + m[2] + m[3]); }
  if (/n$/.test(x)) voeg(x.slice(0, -1));
  if (/s$/.test(x)) voeg(x.slice(0, -1));
  if (/e$/.test(x)) { const y = x.slice(0, -1); voeg(y); if (/(.)\1$/.test(y)) voeg(y.slice(0, -1)); const m = y.match(/^(.*[^aeiou])?([aeiou])([^aeiou])$/); if (m) voeg((m[1] || '') + m[2] + m[2] + m[3]); }
  return s;
}
// getallen in woorden altijd precies (zeven is ook het meervoud van zeef)
const NL_GETAL = /^(?:nul|een|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien|twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig|honderd|duizend|miljoen|miljard|eerste|tweede|derde|vierde|vijfde|zesde|zevende|achtste|negende|tiende|helft|kwart)$/;
function nlZelfdeWoord(t, g) {
  if (t === g) return true; if (t.length < 3 || g.length < 3 || NL_GETAL.test(t) || NL_GETAL.test(g)) return false;
  for (const b of new Set([...nlGrondwoorden(t), ...nlGrondwoorden(g)])) { const v = nlVormen(b); if (v.has(t) && v.has(g)) return true; }
  return false;
}
function vormGelijk(x,goed,ld){ if(!VORMEN_SOEPEL||isBegrip(goed,ld)) return false;
  const alle=[].concat(goed), naam=alle.some(g=>/\p{Lu}[\p{L}\p{N}'’.-]*$/u.test(NORM_QUOTES(g).replace(/<[^>]+>/g,'').trim())); if(naam) return false;
  const kaal=t=>soepelTekst(zonderLidwoord(normTekst(t,Object.assign({},ld,{hoofd:false})))).replace(/'/g,''), woorden=t=>t.split(/[\s/]+/).filter(Boolean);
  const a=kaal(x); if(!a||/\d/.test(a)) return false;
  return alle.some(g=>{ const b=kaal(g); if(!b||/\d/.test(b)) return false; let wa=woorden(a); const wb=woorden(b);
    if(wa[0]==='je'&&wb[0]!=='je') wa=woorden(zonderLidwoord(wa.slice(1).join(' ')));
    if(wa.length>1&&wa[wa.length-1]==='aan'&&wb[wb.length-1]!=='aan') wa=wa.slice(0,-1);
    if(wa.join(' ')===b) return true; if(!wa.length||wa.length!==wb.length) return false;
    return wa.every((w,k)=>w===wb[k]||nlZelfdeWoord(w,wb[k])) }) }
const zonderHtml = s => String(s==null?'':s).replace(/<[^>]+>/g,'');
// Kwaliteitsronde 27-12 (16, A4): een korte inleiding vooraan telt niet mee ("het is bezetting", "dat is filtreren",
// "ik denk de Unie van Utrecht"). Alleen van de invoer, en niet als een goed antwoord zelf zo begint.
const INLEIDING=/^(?:(?:het|mijn) (?:goede |juiste )?antwoord is:?|antwoord:|ik denk(?: dat)?(?: het)?|het is|dat is|dit is|het zijn|dat zijn|dit zijn|dat heet|het heet|dat heten|dat noem je|in het jaar|het jaar|in)\s+(?=\S)/i;
// Kwaliteitscontrole 1-1-2027 (speel-nt.tsv:2, extra vraag b): een voorzetsel dat de vraag al noemt, telt niet mee
// ("met je longen" bij "Waarmee adem je?", "in tijdvak 9" bij "In welk tijdvak ...?"). Niet als een goed antwoord zelf zo begint.
function zonderVoorzetsel(x,goed,vraag){ const q=zonderHtml(vraag).replace(/\s+/g,' ').toLowerCase(), t=String(x==null?'':x).replace(/\s+/g,' ').trim();
  const m=t.match(/^(met|in|uit|van|door|op|aan|bij)\s+(?:(?:de|het|een|je|jouw|zijn|haar|hun|mijn)\s+)?(?=\S)/i); if(!m) return null;
  const vz=m[1].toLowerCase(); const zin=q.replace(/([.!?])\s+/g,"$1\n").split("\n").filter(z=>/\?/.test(z)).pop()||q;
  if(!new RegExp('(?:^|[^a-z])(?:'+(vz==='met'?'waarmee|':'waar'+vz+'|')+vz+' (?:welke?|wat|wie)'+(vz==='in'||vz==='op'||vz==='bij'||vz==='aan'?'|waar(?= )':'')+')','i').test(zin)) return null;
  if([].concat(goed).some(g=>new RegExp('^'+vz+'\\s','i').test(zonderHtml(g).trim()))) return null;
  return t.slice(m[0].length) }
// kwaliteitscontrole 1-1: INLEIDING haalt ook 'Het antwoord is 1601', 'in 1401' en 'in tijdvak 9: ...' weg
// kwaliteitscontrole 1-1: 'tijdvak 8: burgers en stoommachunes' (goed nummer, naam met één tikfout) telt goed, net als zonder nummer
function tvNaamGetypt(x,alle){ const n=alle.map(a=>String(a).match(/^tijdvak (\d+): (.+)$/i)).find(Boolean); if(!n) return false;
  const t=normTekst(zonderInleiding(x,alle)||x,{}), m=t.match(/^(?:tijdvak\s*)?(\d+)\s*[:.,-]?\s*(\D.*)$/); if(!m||m[1]!==n[1]) return false;
  const naam=m[2].trim(); return naam.length>=4&&!/\d/.test(naam)&&(tekstGelijk(naam,[n[2]],{})||tikfoutGoed(naam,n[2],[n[2]])) }
function zonderInleiding(x,goed){ const t=String(x==null?'':x).replace(/\s+/g,' ').trim();
  if(!INLEIDING.test(t)||[].concat(goed).some(g=>INLEIDING.test(zonderHtml(g).replace(/\s+/g,' ').trim()))) return null;
  let rest=t.replace(INLEIDING,''); if(/^ik denk dat/i.test(t)) rest=rest.replace(/\s+(?:is|zijn|was|waren)[.!]?$/i,'');   // "ik denk dat het X is" (kwaliteitscontrole 1-1-2027)
  return /\S/.test(rest)?rest:null }
// Kwaliteitsronde 27-12 (16, A3): volksnamen tellen in enkelvoud en meervoud, met of zonder hoofdletter (Germaan = Germanen).
// Alleen voor een vaste lijst volken (16: persoonsnamen blijven streng, dus "Karels" telt niet bij Karel).
// geen ['frank','franken']: de Franken telde dan goed bij Anne Frank (keuring 16, 27-12)
const VOLKEN=[['romein','romeinen'],['germaan','germanen'],['bataaf','bataven'],['batavier','batavieren'],['kelt','kelten'],['fries','friezen'],
  ['saks','saksen'],['viking','vikingen'],['noorman','noormannen'],['griek','grieken'],['egyptenaar','egyptenaren'],
  ['geus','geuzen'],['hugenoot','hugenoten'],['patriot','patriotten'],['prinsgezinde','prinsgezinden'],['kanunnefaat','kanunnefaten'],
  ['hun','hunnen'],['moor','moren'],['spanjaard','spanjaarden'],['indiaan','indianen'],['azteek','azteken'],['mongool','mongolen']];
function volkGelijk(x,goed,ld){ if(ld&&ld.streng) return false;
  const k=t=>soepelTekst(zonderLidwoord(normTekst(t,Object.assign({},ld,{hoofd:false})))).replace(/['’]/g,"'");
  const paar=w=>VOLKEN.find(p=>p.includes(w)); const pa=paar(k(x)); if(!pa) return false;
  return [].concat(goed).some(g=>{ const pb=paar(k(g)); return !!pb&&pb===pa }) }

// Vrije verbetering (~), keuring 16 ronde 6: nakijken op de goede voorbeelden (juist + alt). Goed als bij één voorbeeld:
// alle inhoudswoorden erin staan (volgorde vrij, tikfout mag bij woorden van 5+ letters), de ontkenningen van het voorbeeld erin
// staan en er geen extra ontkenning bij komt ("niet vanwege de veiligheid" is fout), en er hooguit 2 onbekende woorden bij staan.
const KORT_WOORD=/^(de|het|een|je|ik|we|wij|ze|zij|hij|is|in|op|en|of|te|om|bij|als|dat|die|dan|nu|er|al|zo|met|van|voor|naar|kan|kun|mag|wel|ook|wordt|worden|heeft|hebben|zijn|omdat|want|maar)$/u;
/* Getallen bij een vrije verbetering (melding Economie 26-12; keuring 16 r4: klein en voorspelbaar). Gedeeld door Burgerschap,
   Geschiedenis, N&T, Economie en Digitaal (kopie: project-files platform/verbetering/getalregel.js). Gebruikt getalNl uit core.js als die er is.
   Wat telt als getal: cijfers (1.000 = 1 000 = 1000; 2,5 = 2,50 = 2.50; 9:30 = 9.30; 1/2; 2 euro 50; 18 miljoen; -5, min vijf, 5 graden onder nul;
   eenheid of uitgang erachter valt weg: 5km, 17e, 3x, 50%), Nederlandse getalwoorden (twee, twintig, tweeduizend, eenentwintig),
   rangtelwoorden (eerste, zeventiende, twintigste), half tien, helft/half/halve, kwart, anderhalf, dozijn, tiental, een Romeins
   cijfer na een naam (Willem V), en vage woorden (paar, enkele) die precies zo terug moeten komen.
   Nooit een getal: "een"/"één" als lidwoord, "ten", "in acht", cijfers vast aan letters (CO2, H2O). Vast geval: "een euro" = 1 euro.
   Regel: de nieuwe getallen uit het goede antwoord moeten erin staan, en elk getypt getal staat in het goede antwoord of elders in de
   opgave, maar is nooit het foute getal in het [stuk]. De regel maakt een
   antwoord nooit goed, alleen fout; de gewone woordcontrole beslist de rest. Zonder [stuk] is er geen verbod op getallen uit de foute zin.
   "een of" en "een paar" tellen als vaag: bij een exact getal fout. */
const SAB_GW={nul:0,twee:2,drie:3,vier:4,vijf:5,zes:6,zeven:7,acht:8,negen:9,tien:10,elf:11,twaalf:12,dertien:13,veertien:14,vijftien:15,zestien:16,zeventien:17,achttien:18,negentien:19,twintig:20,dertig:30,veertig:40,vijftig:50,zestig:60,zeventig:70,tachtig:80,negentig:90,honderd:100,duizend:1000};
const SAB_RANG={eerste:1,derde:3,achtste:8};
const SAB_DEEL={half:0.5,halve:0.5,helft:0.5,kwart:0.25,anderhalf:1.5,anderhalve:1.5,dozijn:12,tiental:10};
const SAB_VAAG=new Set(['paar','enkele','tientallen','honderden','duizenden','miljoenen','talloze']);
function sabWoordGetal(w){ if(w==='een'||w==='één'||w==='ten') return null;
  const n=typeof getalNl==='function'?getalNl(w):(w in SAB_GW?SAB_GW[w]:null); return n==null||w===''?null:n }
function sabRang(w){ if(w in SAB_RANG) return SAB_RANG[w]; const m=/^(\p{L}+?)(?:ste|de)$/u.exec(w); return m?sabWoordGetal(m[1]):null }
/* gelijk: ook 18 = 18 miljoen (het kind of het goede antwoord laat "miljoen" weg), maar 1 is nooit 1 miljoen */
function sabZelfde(a,b){ if(a===b) return true; if(typeof a!=='number'||typeof b!=='number') return false; const z=(x,y)=>Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(y));
  return z(a,b)||a!==1&&b!==1&&(z(a,b*1e6)||z(b,a*1e6)||z(a,b*1e9)||z(b,a*1e9)) }
function sabGetallen(t,opgave){ const s0=String(t||'').normalize('NFC'), tal=[], zelfde=sabZelfde;
  let s=' '+s0.toLowerCase().replace(/eén/g,'één')+' ';
  /* Romeins cijfer direct na een naam: Willem V, Lodewijk XIV */
  const ro=s0.split(/[^\p{L}\d]+/u); for(let i=1;i<ro.length;i++) if(/^\p{Lu}\p{Ll}+$/u.test(ro[i-1])&&/^(?=[IVX])X{0,3}(?:IX|IV|V?I{0,3})$/.test(ro[i])){
    let v=0,p=0; for(const c of ro[i].split('').reverse()){ const x={I:1,V:5,X:10}[c]; v+=x<p?-x:x; p=Math.max(p,x) } tal.push(v) }
  const neem=(v,voor,na)=>{ if(/(?:^|[^\d\s])\s*min\s+$/u.test(voor)) v=-v;
    if(/^\s*(?:graden\s+|°c?\s*)?onder (?:nul|het vriespunt)/.test(na)) v=-Math.abs(v); tal.push(v); return ' ' };
  const getal=x=>/^\d{1,3}(?:[. \u00a0]\d{3})+(?:,\d+)?$/.test(x)?+x.replace(/[. \u00a0]/g,'').replace(',','.'):+x.replace(',','.');
  const NUM='\\d{1,3}(?:[. \\u00a0]\\d{3})+(?:,\\d+)?(?!\\d)|\\d+(?:[.,:]\\d+)?';
  s=s.replace(new RegExp('([^\\p{L}\\d])(-?)('+NUM+')(?:\\s*/\\s*(\\d+))?(?:\\s*euro\\s+(\\d{2})(?!\\d))?(?:\\s*(miljoen|miljard))?','gu'),(m,voor,min,a,b,c,mil,off,str)=>{
    let v=/^\d{1,2}:\d{2}$/.test(a)?+a.split(':')[0]+a.split(':')[1]/100:getal(a);
    if(b) v=v/+b; if(c) v=v+c/100; if(mil) v*=mil==='miljoen'?1e6:1e9; if(min) v=-v;
    return voor+neem(v,str.slice(0,off+voor.length),str.slice(off+m.length)) });
  const w=s.split(/[^\p{L}]+/u).filter(Boolean);
  for(let i=0;i<w.length;i++){ const x=w[i], volg=w[i+1]||'', vorig=w[i-1]||'';
    if((x==='een'||x==='één')&&volg==='of'){ tal.push('vaag:een-of'); continue }   /* een of twee: geen exact getal (een paar: via paar) */
    if(x==='een'||x==='één'){ if(volg==='euro'||opgave&&!SAB_DEEL[volg]&&!SAB_VAAG.has(volg)&&volg!=='miljoen'&&volg!=='miljard') tal.push(1); continue }
    if(x==='acht'&&vorig==='in'||x==='nul'&&vorig==='onder') continue;
    if(x==='half'&&sabWoordGetal(volg)!=null){ tal.push(sabWoordGetal(volg)-1+0.3); i++; continue }
    if(x==='miljoen'||x==='miljard'){ const f=x==='miljoen'?1e6:1e9; if(sabWoordGetal(vorig)!=null) tal[tal.length-1]*=f; else tal.push(f); continue }
    if(x in SAB_DEEL){ tal.push(SAB_DEEL[x]); continue }
    if(SAB_VAAG.has(x)){ tal.push('vaag:'+x); continue }
    let v=sabWoordGetal(x); if(v==null) v=sabRang(x); if(v==null) continue;
    if(vorig==='min'&&!/\d/.test(w[i-2]||'')) v=-v; if(/^(?:graden )?onder (?:nul|het vriespunt)/.test(w.slice(i+1,i+4).join(' '))) v=-Math.abs(v);
    tal.push(v) }
  tal.heeft=x=>tal.some(y=>zelfde(x,y)); return tal }
function sabIsGetalWoord(x){ x=String(x).toLowerCase(); return /^\d/.test(x)||sabWoordGetal(x)!=null||sabRang(x)!=null||x in SAB_DEEL||SAB_VAAG.has(x)||x==='miljoen'||x==='miljard' }
function sabGetallenKloppen(getypt,goed,sb){ sb=sb||{};
  const T=sabGetallen(getypt), G=sabGetallen(goed), O=sabGetallen([sb.fw].concat(Array.isArray(sb.stappen)?sb.stappen:[],sb.vraag||'').join(' . '),true);
  const F=sb.stuk&&sb.stuk.fout!=null?sabGetallen(sb.stuk.fout):[];   /* zonder [ ] geen verbod: dan geldt alleen de lijst (keuring 16 r4) */
  const nieuw=G.filter(x=>!O.heeft(x));
  if(nieuw.length?!nieuw.every(x=>T.heeft(x)):G.length&&!G.some(x=>T.heeft(x))) return false;   /* het goede getal moet erin */
  return T.every(x=>G.heeft(x)||(O.heeft(x)&&!F.some(y=>sabZelfde(x,y)))) }   /* geen ander getal, nooit het foute */
function vrijeVerbetering(getypt,sb){ const w=s=>soepelTekst(normTekst(s,{})).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const tw=w(getypt); if(!tw.length) return false; const fw=new Set(w([sb.fw].concat(Array.isArray(sb.stappen)?sb.stappen:[]).join(' '))), ontk=x=>/^(niet|geen|nooit)$/.test(x), neg=a=>a.filter(ontk).length;
  const inhoud=x=>!KORT_WOORD.test(x)&&!ontk(x)&&!sabIsGetalWoord(x), lijkt=(x,y)=>x===y||(y.length>=5&&bijnaGoed(x,y));
  return [sb.juist].concat(sb.alt||[]).some(v=>{ const k=w(v), ki=k.filter(inhoud); if((!ki.length&&!k.some(sabIsGetalWoord))||neg(tw)>neg(k)||!k.filter(ontk).every(n=>tw.includes(n))) return false;
    if(!sabGetallenKloppen(getypt,v,sb)) return false;
    if(!ki.every(y=>tw.some(x=>lijkt(x,y)))) return false;
    // extra woorden: uit de foute zin mag (het kind schrijft de hele zin goed); anders hooguit 2, en alleen echte woorden uit dit vak (geen "abc")
    const extra=tw.filter(x=>inhoud(x)&&!/^\d+$/.test(x)&&!fw.has(x)&&!ki.some(y=>lijkt(x,y)));
    return extra.length<=2&&extra.every(x=>VAKWOORDEN.has(x)) }) }
// alle woorden (4+ letters) uit de vakteksten; build.py vult de lijst bij het bouwen
const VAKWOORDEN=new Set('/*VAKWOORDEN*/'.split(' '));
const ECHTPLUS=new Set('/*ECHTPLUS*/'.split(' '));   // bestaande woorden met een letter erbij of eraf, geen buiging (build.py, keuring 16 T2)
const ECHTWOORDEN=new Set('/*ECHTWOORDEN*/'.split(' '));   // bestaande woorden buiten de app, één letter van een vakwoord (build.py)
const NAAMWOORDEN=new Set('/*NAAMWOORDEN*/'.split(' '));   // woorden die in de app midden in een zin met een hoofdletter staan (namen; build.py)
// ---------- opgave maken ----------
// opt: {vorm, trede, seed, bron:'oefen'|'spiegel'|'herhaal'|'toets'|'instap'}
/* Verbetervraag (sab): het foute stuk van de foute zin mag tussen [ ] staan, bijv. "*Het idee met de [minste] stemmen won."
   Dan telt naast de lijst met goede antwoorden ook een goede woordgroep of de hele verbeterde zin goed: elk stuk van de
   verbeterde zin waar het goede antwoord helemaal in staat ("de meeste stemmen", "Het idee met de meeste stemmen won.").
   Zonder [ ] blijft alleen de lijst gelden: de plek van de fout raden is niet betrouwbaar genoeg (keuring 16, 25-12). */
function sabMetStuk(sb){
  if(!sb||typeof sb.fw!=='string') return sb;
  /* [stuk]{alt1/alt2}: alleen die antwoorden passen op de plek van het stuk (keuring 16 batch J). Zonder {…} past
     alleen sb.juist in de zin; de andere alts tellen dan alleen als los antwoord. */
  const m=/\[([^\]]+)\](?:\{([^}]*)\})?/.exec(sb.fw); const weg=x=>typeof x==='string'?x.replace(/\[([^\]]+)\](?:\{[^}]*\})?/g,'$1'):x;
  const uit=Object.assign({},sb,{fw:weg(sb.fw)});
  if(Array.isArray(sb.stappen)) uit.stappen=sb.stappen.map(weg);
  if(m){ const voor=weg(sb.fw.slice(0,m.index)); uit.stuk={voor,fout:m[1],inZin:m[2]!=null?m[2].split('/').map(x=>x.trim()).filter(Boolean):[sb.juist]} }
  return uit }
function sabWoorden(s){ return (typeof soepelTekst==='function'?soepelTekst:x=>x)(normTekst(String(s||'').replace(/<[^>]+>/g,' '),{})).split(/[^\p{L}\p{N}]+/u).filter(Boolean) }
/* elk goed antwoord past ook op de plek van het foute stuk, behalve een antwoord dat zelf al met de zin begint */
function sabPast(sb){const s=sb.stuk,w=t=>normTekst(t,{}).split(' ').slice(0,2).join(' '),b=w(sb.fw),z=s.inZin||[];if(z.length) return z;return [...new Set([sb.juist].concat(sb.alt||[]))].filter(a=>a&&!(s.voor&&w(a)===b))}   // staat er [stuk]{a/b}, dan passen alleen a en b in de zin (verbetertest); anders juist en alt, en pas overslaan als de eerste twee woorden gelijk zijn ('de gemeente' na 'De lamp ...' blijft; Economie 2-1-2027)
function sabMiddenGoed(getypt,sb,los){const s=sb&&sb.stuk;if(!s)return false;const W=sabWoorden,T=W(getypt),F=W(sb.fw),a=W(s.voor).length,k=W(s.fout).length,pre=F.slice(0,a),post=F.slice(a+k);if(T.length<=pre.length+post.length||!pre.every((x,i)=>x===T[i])||!post.every((x,i)=>x===T[T.length-post.length+i])||!(pre.length+post.length))return false;return los(T.slice(pre.length,T.length-post.length).join(' '))}
function sabZinGoed(getypt,sb){
  if(!sb||!sb.stuk) return false;
  const T=sabWoorden(getypt), F=sabWoorden(sb.fw), s=sabWoorden(sb.stuk.voor).length, k=sabWoorden(sb.stuk.fout).length;
  if(!T.length||!k) return false;
  return sabPast(sb).map(sabWoorden).filter(a=>a.length).some(a=>{
    /* de rest van de zin blijft gelijk aan de foute zin: staat een woord van het goede antwoord al voor of na het
       gemarkeerde stuk ('de meeste' na 'de'), dan telt dat woord maar één keer (keuring 16: geen 'de de meeste') */
    let pre=F.slice(0,s), post=F.slice(s+k);
    /* alleen als het antwoord meer is dan de overlap: 'Ik weet [wat] dat waar is.' met 'dat' blijft 'dat dat' */
    for(let n=Math.min(a.length-1,pre.length);n>0;n--) if(a.slice(0,n).join(' ')===pre.slice(pre.length-n).join(' ')){ pre=pre.slice(0,pre.length-n); break }
    for(let n=Math.min(a.length-1,post.length);n>0;n--) if(a.slice(a.length-n).join(' ')===post.slice(0,n).join(' ')){ post=post.slice(n); break }
    const C=pre.concat(a,post), b=pre.length, e=b+a.length;
    for(let i=0;i<=b;i++){ const j=i+T.length; if(j<e||j>C.length) continue; if(T.every((x,n)=>C[i+n]===x)) return true }
    return false }) }
// Eigen vraag (bijv. Geschiedenis: "Bij welk tijdvak hoort die zin wel?"): geen verbetering van de zin zelf. Burgerschap vraagt
// "Hoe moet het wel?": dat is wel een verbetering (keuring 16 B1, 27-12).
const sabEigen = sb => !!(sb&&sb.vraag&&!/^(hoe moet\b[^?]*\bwel\?|herschrijf\b)/i.test(String(sb.vraag).trim()));   // ook 'Hoe moet "snuffeld" wel?' (Taal, Engels)
const SAB_ONTKEN=new Set(['niet','geen','nooit','nergens','niemand','alleen','maar','behalve','zonder','uitgezonderd','soms','weinig']);
const SAB_NIET_NA=new Set(['altijd','alleen','alle','allemaal','iedereen','overal','elke','ieder','nooit']);
/* Ruimer nakijken van een verbetering (keuring 16, 27-12). Alleen in de feitenvakken, alleen als het foute stuk [ ] bekend is,
   niet bij een eigen vraag en niet als de foute zin een getal heeft (ook als woord: "vijf procent").
   Een ontkenning telt NIET via een regel (keuring 16 r2: een plaatsregel gaf vaak geen goed Nederlands): goede ontkenningen staan per
   vraag met de hand in {…} achter het foute stuk ("niet door de inwoners gekozen").
   Wel: het goede stuk met ervoor (een deel van) het begin van de zin en erachter (een deel van) wat in de zin op het foute stuk volgt,
   of een zin die precies eindigt zoals een zin uit de uitleg ("voor alle kinderen in de wereld"). Geen vrije extra woorden. */
function sabRuim(getypt,sb){
  if(!sb||sabEigen(sb)||!sb.stuk) return false;
  const F=sabWoorden(sb.fw), T=sabWoorden(getypt); if(!T.length||!F.length||F.some(sabIsGetalWoord)) return false;
  const s=sabWoorden(sb.stuk.voor).length, k=sabWoorden(sb.stuk.fout).length, pre=F.slice(0,s), post=F.slice(s+k);
  const A=sabPast(sb).map(sabWoorden).filter(a=>a.length);
  // zinnen uit de uitleg, elk apart (een stuk mag niet over een zinsgrens lopen)
  const Z=String(sb.uitleg||'').replace(/<[^>]+>/g,' ').split(/[.!?:;]+(?:\s|$)/).map(sabWoorden).filter(z=>z.length);
  const eindVanZin=x=>Z.some(z=>z.length>=x.length&&x.every((w,n)=>z[z.length-x.length+n]===w));
  return A.some(a=>{ for(let i=0;i+a.length<=T.length;i++){ if(!a.every((x,n)=>T[i+n]===x)) continue;
    const voor=T.slice(0,i), na=T.slice(i+a.length);
    if(voor.length&&voor.join(' ')!==pre.slice(pre.length-voor.length).join(' ')) continue;   // ervoor: (een deel van) het begin van de zin
    if(!na.length) continue;                                                                   // zonder extra woorden is het sabZinGoed
    if(T.length<=12&&eindVanZin(T)) return true;                                               // het einde van een zin uit de uitleg
    if(na.length<=post.length&&na.every((w,n)=>w===post[n])) return true }                    // erachter: wat in de zin op het foute stuk volgt
    return false }) }
function maakItem(ldId,opt={}){
  const ld=LD[ldId]; let seed=opt.seed||nieuweSeed(); let r=RNG(seed); let v=ld.gen(r);
  const trede=opt.trede||3;
  let vorm=opt.vorm;
  if(!vorm){
    const blok=k=>typeof sjGeblokkeerd==='function'&&sjGeblokkeerd(ldId+'|'+k);
    if(trede===1&&ld.stappen&&!blok('faded1')) vorm='faded1';
    else if(trede<=2&&ld.stappen&&heeftInvulstap(ld,v)&&!blok('faded2')) vorm='faded2';
    else { let vs=vormen(ld); if(typeof sjabloonFilter==='function') vs=sjabloonFilter(ld,vs);
      // jonge leerlingen: eerst alleen vormen zonder typen (meerkeuze, koppelen, tijdlijn, aantikken), later ook typen
      if(typeof invoerStap==='function'&&invoerStap(ld)==='tik'){ const t=vs.filter(x=>TIKVORMEN.includes(x)); if(t.length) vs=t }
      vorm=vs[Math.floor(RNG(seed+7).f()*vs.length)] }
  }
  // past de gekozen vorm niet bij deze opgave (bijv. open bij een vraag zonder kort antwoord)? Dan een andere opgave van
  // hetzelfde leerdoel; lukt dat niet, dan meerkeuze.
  if(!['faded1','faded2'].includes(vorm)&&!vormKan(ld,v,vorm)){ let ok=false;
    for(let k=1;k<=12&&!ok;k++){ const s2=seed*31+k*977; const v2=ld.gen(RNG(s2)); if(vormKan(ld,v2,vorm)){ seed=s2; v=v2; ok=true } }
    if(!ok) vorm=ld.opties?'mc':(ld.antw?'open':vorm) }
  // uitleg bij een extra vorm (tijdlijn, wat klopt er niet, aantikken, combinatie) hoort bij die vorm
  if(v&&typeof v==='object'){ const x={volgorde:v.volg,sab:v.sab,tik:v.tik,twee:v.twee}[vorm]; if(x&&x.uitleg) v._u=x.uitleg }
  if(vorm==='faded2'&&!heeftInvulstap(ld,v)) vorm=ld.antw?'open':'mc';
  const it={ key:ldId+'#'+seed, ld:ldId, niv:ld.niv, dom:ld.dom, sub:ld.sub, seed, v, vorm, trede, bron:opt.bron||'oefen', rm:false, r:RNG(seed+99) };
  if(ld.proef&&typeof proefGroep==='function'){ const a=proefGroep(ldId,ld.proef); if(a){ it.proef={[ld.proef]:a}; it.pi=v&&v.proefItem&&vorm!=='volgorde'&&vorm!=='koppel'?1:0 } }   /* werkvormen meten; bij volgorde of koppel geen plaatje */
  it.vraag = ld.vraag?ld.vraag(v,vorm):'';
  it.tekst = ld.tekst?ld.tekst(v):'';
  it.fig = ld.fig&&vorm!=='volgorde'&&vorm!=='koppel'?ld.fig(v):'';   // het plaatje hoort bij de vraag zelf, niet bij een tijdlijn of koppelvraag (25-12)
  it.dictee = ld.dictee?ld.dictee(v):'';
  if(ld.antw) it.antw = ld.antw(v);
  it.eenheid = '';
  if(vorm==='mc'){
    if(ld.opties) it.opties=it.r.shuffle(ld.opties(v).map((o,n)=>({n,t:o[0],goed:!!o[1],fb:o[2]||'',tag:o[3]||''})));
    else { // meerkeuze uit het goede antwoord en de bekende fouten
      const f=(ld.fouten?ld.fouten(v):[]).filter(x=>!tekstGelijk(x[0],it.antw,ld));
      const uniek=[]; f.forEach(x=>{ if(!uniek.some(u=>normTekst(u[0],ld)===normTekst(x[0],ld))) uniek.push(x) });
      it.opties=it.r.shuffle([{n:0,t:esc(it.antw),goed:true}].concat(uniek.slice(0,3).map((x,j)=>({n:j+1,t:esc(x[0]),goed:false,fb:x[1]||'',tag:x[2]||''}))));
    }
    if(ld.optiesOpVolgorde&&it.opties) it.opties.sort((a,b)=>a.t.localeCompare(b.t,'nl',{numeric:true}));   // kaartvragen: Plek 1, 2, 3, 4 in volgorde
  }
  if(vorm==='plaats'){ it.plaats=ld.plaats(v); it.opties=it.plaats.rijen.map((x,n)=>({n,t:x.t,sub:x.sub,goed:x.goed,fb:x.fb||'',tag:''})) ; if(it.proef) it.pi=1 }   // dit was de proefvorm   // tijdvakken in volgorde, niet geschud
  if(vorm==='faded1'||vorm==='faded2'){ it.stappen=ld.stappen(v) }
  if(vorm==='faded1'){ const w=ld.waarom?(typeof ld.waarom==='function'?ld.waarom(v):ld.waarom):foutAnalyseVraag(ld,v,it.r);
    it.check={vraag:w.vraag,opties:it.r.shuffle(w.opties.map((t,i)=>({t,goed:i===0})))} }
  if(vorm==='faded2'){ const kand=it.stappen.map((s,i)=>i).filter(i=>typeof it.stappen[i][1]==='string'&&it.stappen[i][1]!=='');
    const midden=kand.filter(i=>i<it.stappen.length-1);
    it.leeg=(midden.length&&it.r.f()<.6)?it.r.pick(midden):kand[kand.length-1] }
  if(vorm==='volgorde'){ const g=ld.volg(v); it.vvraag=g.vraag; it.stappen=g.delen.map(d=>[d]); it.ook=g.ook||[]; it.kring=!!g.kring;
    it.volg=it.r.shuffle(it.stappen.map((s,i)=>i)); if(it.volg.every((x,i)=>x===i)) it.volg.reverse() }
  if(vorm==='sab') it.sab=sabMetStuk(ld.sab(v));
  if(vorm==='tik') it.tik=schudTik(ld.tik(v),it.r);
  if(vorm==='koppel'){ const k=ld.koppel(v,it.r); it.kvraag=k.vraag; it.paren=k.paren; it.rechts=it.r.shuffle(k.paren.map((p,i)=>i)) }
  if(vorm==='v3'){ const k=ld.v3(v); it.v3=k; it.v3volg=it.r.shuffle([0,1,2]) }
  if(vorm==='twee'){ const t=ld.twee(v); it.twee={intro:t.intro,delen:t.delen.map(d=>({vraag:d.vraag,opties:it.r.shuffle([{t:d.goed,goed:true}].concat(d.fout.map(f=>({t:f,goed:false,fb:(d.fbs&&d.fbs[f])||d.fb||''}))))}))} }
  return it;
}
function heeftInvulstap(ld,v){ try{ return !!ld.stappen&&ld.stappen(v).some(s=>typeof s[1]==='string'&&s[1]!=='') }catch(e){ return false } }
const spiegelVan = (it,bron='spiegel') => maakItem(it.ld,{trede:3,vorm:LD[it.ld].antw?'open':(LD[it.ld].opties?'mc':null),bron});

// ---------- tonen ----------
const TREDE_LABEL={faded1:'Voorbeeld',faded2:'Invuloefening',open:'Vul in',mc:'Kies het goede antwoord',sab:'Wat klopt er niet?',volgorde:'Zet op de tijdlijn',koppel:'Koppel',v3:'Drie antwoorden vergelijken',tik:'Tik de goede zinnen aan',twee:'Twee vragen, één bron'};
/* Kopje boven de vraag. Bij een tikvraag volgt het kopje de keuzes: hele zinnen geven 'zinnen', losse woorden 'woorden', woordgroepen 'antwoorden' (keuring 16, 25-12). */
function tikLosseWoorden(t){ return ((t&&t.woorden)||[]).every(x=>!/\s/.test(String(x).replace(/<[^>]+>/g,' ').trim())) }   /* woordgroepen ('je schoolfoto') geven 'antwoorden' */
/* een keuze is een zin als hij met een hoofdletter begint en op een leesteken eindigt (keuring 16): 'op je telefoon kijken' is geen zin */
function tikKeuzeIsZin(x){ const s=String(x).replace(/<[^>]+>/g,' ').trim().replace(/^["'‘“(]+/,''); const c=s.charAt(0);
  return s.split(/\s+/).length>=2&&c!==c.toLowerCase()&&/[.!?]["'’”)]*$/.test(s) }
function tikZijnZinnen(t){ if(t&&t.kopZinnen===true) return true;   /* kopZinnen = kopje 'zinnen' vastleggen; los van zin (= niet schudden, tikIsZin) */ const w=((t&&t.woorden)||[]).map(x=>String(x).replace(/<[^>]+>/g,' ').trim()).filter(Boolean);
  return w.length>0&&w.filter(tikKeuzeIsZin).length*2>w.length }
function vormLabel(it){ if(it&&it.vorm==='tik'&&it.tik&&!it.tik.alineas) return tikZijnZinnen(it.tik)?'Tik de goede zinnen aan':tikLosseWoorden(it.tik)?'Tik de goede woorden aan':'Tik de goede antwoorden aan';
  return TREDE_LABEL[it.vorm] }

// Contrast bij het uitgewerkte voorbeeld: naast de goede vorm ook de meest gemaakte fout laten zien.
function contrastHtml(it){
  try{ const ld=LD[it.ld]; if(!ld.fouten||it.antw==null) return ''; const f=ld.fouten(it.v).find(x=>x&&x[1]&&!tekstGelijk(x[0],it.antw,ld)); if(!f) return '';
    return `<div class="contrast"><span class="eyebrow">Zo gaat het vaak mis</span><p>Iemand anders schrijft <b>${esc(f[0])}</b>. ${f[1]}</p></div>` }catch(e){ return '' }
}
function invoerVak(id,extra=''){
  return `<div class="reken taalin"><input type="text" id="${id}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Jouw antwoord" ${extra}></div>`;
}
const tekstBlok = it => it.tekst?`<div class="leestekst" tabindex="0">${it.tekst}</div>`:'';
const dicteeKnop = it => it.dictee?`<button type="button" class="knop zacht dicteeknop" onclick="spreekDictee()">🔊 ${it.dom==='L'?'Luister (nog een keer)':'Luister nog een keer'}</button>`:'';
// Korte uitleg vooraf bij een nieuw leerdoel (één keer per leerdoel), daarna zelf proberen.
function leeropdrachtHtml(it){
  if(!it.leeropdracht) return ''; const ld=LD[it.ld]; if(!ld||!ld.uitleg) return '';
  return `<div class="uitlegblok leeropdracht"><span class="eyebrow">Nieuw! Dit ga je leren</span><p>${ld.uitleg}</p>${typeof filmBijNieuw==='function'?filmBijNieuw(it.ld):''}</div><p class="eyebrow">Nu jij!</p>`;
}
function itemHtml(it){
  const ld=LD[it.ld]; let h='';
  const vraag=`${tekstBlok(it)}<div class="vraag">${it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}${dicteeKnop(it)}`;
  switch(it.vorm){
    case 'open': h=vraag+invoerVak('antw'); break;
    case 'mc':
      h=vraag+`<div class="opties">${it.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${keuzeLabels(vraag,it.opties)[i]}</span><span>${o.t}</span></button>`).join('')}</div>`;
      break;
    case 'plaats':
      h=`${tekstBlok(it)}<div class="vraag">${it.vraag}</div><div class="figuur plaatssleep" id="plaatsSleep" title="Sleep mij naar de tijdlijn">${it.fig}</div>`+
        `<ol class="plaatslijn" id="plaatsLijn" aria-label="Tijdlijn met tijdvakken">${it.opties.map((o,i)=>`<li><button class="optie plaatsrij" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${(o.t.match(/^\d+/)||[i+1])[0]}</span><span>${o.t.replace(/^\d+\. /,'')}<small> ${o.sub||''}</small></span></button></li>`).join('')}</ol>`+
        `<p id="plaatsMelding" class="sr-only nietlezen" role="status" aria-live="polite"></p>`;
      break;
    case 'faded1':
      h=`<div class="uitlegblok"><span class="eyebrow">Zo werkt het</span><p>${ld.uitleg}</p></div>`+vraag+
        `<ol class="stappen">${it.stappen.map(s=>`<li>${vulIn(s)}</li>`).join('')}</ol>`+contrastHtml(it)+
        `<div class="checkvraag"><b>Checkvraag:</b> ${esc(it.check.vraag)}</div><div class="opties">${it.check.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${'ABC'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`;
      break;
    case 'faded2':
      h=vraag+`<ol class="stappen">${it.stappen.map((s,i)=>i===it.leeg?`<li class="leegstap">${s[0].replace(/\{\?\}/,'<b>…</b>')}<div style="margin-top:8px">${invoerVak('antw')}</div></li>`:`<li>${vulIn(s)}</li>`).join('')}</ol><p class="zacht klein">Vul de lege stap in.</p>`;
      break;
    case 'sab':
      h=`${tekstBlok(it)}<div class="vraag">${it.sab.intro||it.vraag}</div><p class="zacht">Eén zin klopt niet. Tik op die zin. Beantwoord daarna de vraag.</p>`+
        `<div class="sabstappen">${it.sab.stappen.map((s,i)=>`<button class="sabstap" data-i="${i}" onclick="kiesSab(${i})"><span class="nr">${i+1}</span><span>${s}</span></button>`).join('')}</div>`+
        `<div id="sabverb" hidden><label class="label">${esc(it.sab.vraag||'Hoe moet het wel?')}</label>${invoerVak('antw')}</div>`;
      break;
    case 'volgorde':
      h=`${tekstBlok(it)}<div class="vraag">${it.vvraag||it.vraag}</div><p class="zacht">Sleep ze naar de tijdlijn, of tik ze aan: eerst het oudste.</p><div class="volgorde" id="volgBron">${it.volg.map(i=>`<button class="vstap" data-i="${i}" onclick="tikVolg(${i})">${it.stappen[i][0]}</button>`).join('')}</div><div class="tijdlijnvak"><span class="tlvan">oud</span><ol class="stappen tlvolg" id="volgDoel"></ol><span class="tltot">nieuw</span></div><button class="knop zacht klein nietlezen" onclick="wisVolg()">Opnieuw</button><p id="volgMelding" class="sr-only nietlezen" role="status" aria-live="polite"></p>`;
      break;
    case 'twee':
      h=`<div class="vraag">${it.twee.intro}</div>`+it.twee.delen.map((d,k)=>`<div class="tweedeel"><p class="tweevraag"><span class="tweenr">${k+1}</span>${d.vraag}</p><div class="opties">${d.opties.map((o,i)=>`<button class="optie o2" data-d="${k}" data-i="${i}" onclick="kiesTwee(${k},${i})"><span class="l">${'ABCD'[i]}</span><span>${o.t}</span></button>`).join('')}</div></div>`).join('');
      break;
    case 'tik':
      h=`${tekstBlok(it)}<div class="vraag">${tikVraagMetAantal(it.tik)}</div><div class="tikzin${it.tik.zinnen?' tikzinnen':''}">${it.tik.woorden.map((w,i)=>`<button type="button" class="tikwoord" data-i="${i}" onclick="tikWoord(${i})">${esc(w)}</button>`).join(' ')}</div><p class="zacht klein">${it.tik.zinnen?'Tik nog een keer om iets weg te halen.':it.tik.goed.length>1?'Tik nog een keer om iets weg te halen.':'Tik het woord aan. Tik nog een keer om iets weg te halen.'}</p>`;
      break;
    case 'koppel':
      h=`${tekstBlok(it)}<div class="vraag">${it.kvraag}</div><p class="zacht">${koppelUitleg(koppelKoppen(it))}</p><div class="koppelgrid"><div><div class="kopkop">${koppelKoppen(it)[0]}</div>${it.paren.map((p,i)=>`<button class="kp links" data-i="${i}" onclick="tikKop('l',${i})">${p[0]}</button>`).join('')}</div><div><div class="kopkop">${koppelKoppen(it)[1]}</div>${it.rechts.map(i=>`<button class="kp rechts" data-i="${i}" onclick="tikKop('r',${i})">${it.paren[i][1]}</button>`).join('')}</div></div>`;
      break;
    case 'v3':
      h=`${tekstBlok(it)}<div class="vraag">${it.v3.vraag}</div><label class="label">Stap 1 · Schrijf eerst zelf je antwoord</label><textarea id="eigen" rows="3" placeholder="Mijn antwoord…" autocapitalize="sentences"></textarea><div id="v3deel2" hidden></div>`;
      break;
  }
  return h;
}
const vulIn = s => String(s[0]).replace(/\{\?\}/,s[1]!=null?`<b>${esc(s[1])}</b>`:'');
// ---------- Tikwoorden schudden (keuring 16, 24-12) ----------
// Een lijst met keuzes komt elke keer in een andere volgorde, zodat de goede woorden niet steeds vooraan staan
// en een kind niet kan raden. Een echte zin (alleen losse woorden, met een leesteken aan het eind of een
// hoofdletter vooraan) blijft in de volgorde van de zin, en de zinnen van een tekst in de volgorde van de tekst.
// Bron kan het vastleggen met zin:true of schud:false (nooit schudden) of zin:false of schud:true (altijd schudden).
function tikIsZin(t){
  if(t.zin===true||t.schud===false) return true;
  if(t.zin===false||t.schud===true) return false;
  const w=(t.woorden||[]).map(x=>String(x).trim());
  // een zin in losse woorden: leesteken aan het eind, of een hoofdletter vooraan en verder vooral kleine letters (geen lijst als "AOW | WW | WIA")
  if(w.length>0&&w.every(x=>x&&!/\s/.test(x))&&(/[.?!…]$/.test(w[w.length-1])||(/^\p{Lu}/u.test(w[0])&&w.slice(1).filter(x=>/^\p{Ll}/u.test(x)).length*2>=w.length-1))) return true;
  // de zinnen van een tekst ("Tik op de zin met het antwoord", "Zoek het bewijs in de tekst") blijven in de volgorde van de tekst
  const vr=String(t.vraag||'').replace(/<[^>]+>/g,' ');
  return /\b(?:op|naar) de zin\b|\bde zin(?:nen)? (?:met|waarin|waarmee|waaruit|die|dat|uit)\b|\b(?:in|uit|van) de tekst\b|\bde (?:eerste|laatste|volgende) zin\b/i.test(vr) }
function schudTik(t,r){
  if(!t||!Array.isArray(t.woorden)||t.woorden.length<2||tikIsZin(t)) return t;
  const goed=new Set([].concat(t.goed==null?[]:t.goed)), idx=t.woorden.map((_,i)=>i);
  const volg=r&&typeof r.shuffle==='function'?r.shuffle(idx):shuffle(idx);
  return Object.assign({},t,{woorden:volg.map(i=>t.woorden[i]),goed:volg.map((i,j)=>goed.has(i)?j:-1).filter(j=>j>=0)}) }


// ---------- interactie per vorm (houdt de keuze bij in Q) ----------
let Q=null;
function kiesOptie(i){ if(Q.klaar) return; Q.keuze=i; $$('.optie').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)) }
function kiesSab(i){ if(Q.klaar) return; Q.sabStap=i; $$('.sabstap').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)); const v=$('#sabverb'); v.hidden=false; setTimeout(()=>$('#antw').focus(),50) }
function tekenVolg(){ const d=$('#volgDoel'); if(!d) return; Q.volg=Q.volg||[];
  d.innerHTML=Q.volg.map(i=>`<li class="vgeplaatst" data-i="${i}">${Q.it.stappen[i][0]}</li>`).join('');
  $$('.vstap').forEach(b=>{ b.disabled=Q.volg.includes(+b.dataset.i); b.classList.remove('vsleep') }) }
function tikVolg(i){ if(Q.klaar||volgSleep.net) return; Q.volg=Q.volg||[]; if(Q.volg.includes(i)) return; Q.volg.push(i); tekenVolg(); volgMeld(i) }
function wisVolg(){ if(Q.klaar) return; Q.volg=[]; tekenVolg() }
// Slepen op de tijdlijn (adviesrapport 22-12): sleep een kaartje naar de tijdlijn, of schuif het daar naar een andere plek.
// Tikken blijft werken (ook op oude iPads zonder pointer events). Een kaartje buiten de tijdlijn loslaten = terug naar boven.
const volgSleep={};
function volgPlek(x,y){ const li=$$('#volgDoel li:not(.vsleep)'); for(let k=0;k<li.length;k++){ const r=li[k].getBoundingClientRect();
    if(y<r.top+r.height/2) return k } return li.length }
function volgOpLijn(y){ const v=$('#volgDoel'), r=v&&v.closest('.tijdlijnvak').getBoundingClientRect(); return !!r&&y>=r.top-30&&y<=r.bottom+30 }
// melding voor schermlezers na het neerzetten: "X staat nu tussen A en B"
function volgMeld(i){ const m=$('#volgMelding'); if(!m||!Q||!Q.it) return; const t=k=>zonderHtml(Q.it.stappen[k][0]), p=(Q.volg||[]).indexOf(i);
  m.textContent=p<0?`${t(i)} staat niet meer op de tijdlijn.`:Q.volg.length===1?`${t(i)} staat op de tijdlijn.`:p===0?`${t(i)} staat nu bovenaan, voor ${t(Q.volg[1])}.`:
    p===Q.volg.length-1?`${t(i)} staat nu onderaan, na ${t(Q.volg[p-1])}.`:`${t(i)} staat nu tussen ${t(Q.volg[p-1])} en ${t(Q.volg[p+1])}.` }
// autoscroll pas als het kaartje echt naar de rand is gesleept (minstens 40 px van waar je het pakte), niet meteen bij het pakken
function volgRol(s){ clearInterval(s.rol); s.rol=null; const y=s.y, h=window.innerHeight, rand=70, ver=Math.abs(y-s.y0)>=40;
  const v=!ver?0:y<rand&&y<s.y0?-12:y>h-rand&&y>s.y0?12:0; if(v) s.rol=setInterval(()=>{ window.scrollBy(0,v) },16) }
// slepen stoppen zonder iets te veranderen (tweede vinger, pointercancel, touchcancel, ander scherm)
function volgAfbreek(){ const s=volgSleep; clearInterval(s.rol); s.rol=null;
  document.querySelectorAll('.vspook').forEach(g=>g.parentNode.removeChild(g));
  const d=$('#volgDoel'); if(d) d.classList.remove('vdoelactief','vboven'); if(s.el) s.el.classList.remove('vsleep');
  if(s.bezig&&d) tekenVolg(); s.el=null; s.bezig=false; s.id=null }
function volgStart(e){ const s=volgSleep;
  if(s.el){ volgAfbreek(); return }   // een tweede vinger: niet slepen
  if(!Q||Q.klaar||!Q.it||Q.it.vorm!=='volgorde'||e.isPrimary===false) return; const el=e.target.closest('.vstap:not(:disabled),#volgDoel li'); if(!el) return;
  Object.assign(s,{el,i:+el.dataset.i,x0:e.clientX,y0:e.clientY,y:e.clientY,bezig:false,id:e.pointerId}) }
function volgBeweeg(e){ const s=volgSleep; if(!s.el||e.pointerId!==s.id) return;
  if(!s.bezig){ if(Math.abs(e.clientX-s.x0)+Math.abs(e.clientY-s.y0)<10) return; s.bezig=true;
    const g=document.createElement('div'); g.className='vspook'; g.setAttribute('aria-hidden','true'); g.innerHTML=s.el.innerHTML;
    const rb=s.el.getBoundingClientRect(); s.dx=s.x0-rb.left; s.dy=s.y0-rb.top; g.style.width=rb.width+'px'; document.body.appendChild(g); s.g=g;
    s.el.classList.add('vsleep'); $('#volgDoel').classList.add('vdoelactief') }
  e.preventDefault(); s.y=e.clientY; s.g.style.left=(e.clientX-s.dx)+'px'; s.g.style.top=(e.clientY-s.dy)+'px';
  $('#volgDoel').classList.toggle('vboven',volgOpLijn(e.clientY)); volgRol(s) }
function volgEind(e){ const s=volgSleep; if(!s.el||e.pointerId!==s.id) return;
  if(s.bezig){ clearInterval(s.rol); s.rol=null; const op=volgOpLijn(e.clientY), i=s.i;
    Q.volg=(Q.volg||[]).filter(x=>x!==i); if(op) Q.volg.splice(volgPlek(e.clientX,e.clientY),0,i);
    s.g.parentNode.removeChild(s.g); $('#volgDoel').classList.remove('vdoelactief','vboven'); tekenVolg(); volgMeld(i); s.net=true; setTimeout(()=>{ s.net=false },60) }
  s.el=null; s.bezig=false; s.id=null }
// Plaatje op de tijdlijn (Sander 25-12): sleep de afbeelding naar een tijdvak, of tik op het tijdvak. Loslaten op een tijdvak = dat tijdvak
// kiezen (zoals tikken); daarna Zeker of Gok. Alleen de eerste poging telt: het is gewoon nakijken zoals bij meerkeuze.
const plaatsSl={};
function plaatsRij(x,y){ const l=$$('#plaatsLijn .plaatsrij'); for(const b of l){ const r=b.getBoundingClientRect(); if(y>=r.top&&y<=r.bottom&&x>=r.left-40&&x<=r.right+40) return b } return null }
function plaatsStart(e){ const s=plaatsSl; if(s.el){ plaatsAfbreek(); return }
  if(!Q||Q.klaar||!Q.it||Q.it.vorm!=='plaats'||e.isPrimary===false) return; const el=e.target.closest('#plaatsSleep'); if(!el) return;
  Object.assign(s,{el,x0:e.clientX,y0:e.clientY,y:e.clientY,bezig:false,id:e.pointerId}) }
function plaatsBeweeg(e){ const s=plaatsSl; if(!s.el||e.pointerId!==s.id) return;
  if(!s.bezig){ if(Math.abs(e.clientX-s.x0)+Math.abs(e.clientY-s.y0)<10) return; s.bezig=true;
    const g=document.createElement('div'); g.className='vspook pspook'; g.setAttribute('aria-hidden','true'); const im=s.el.querySelector('img'); if(im) g.appendChild(im.cloneNode(false));
    document.body.appendChild(g); s.g=g; s.el.classList.add('psleep'); $('#plaatsLijn').classList.add('vdoelactief') }
  e.preventDefault(); s.y=e.clientY; s.g.style.left=(e.clientX-50)+'px'; s.g.style.top=(e.clientY-40)+'px';
  const b=plaatsRij(e.clientX,e.clientY); $$('#plaatsLijn .plaatsrij').forEach(x=>x.classList.toggle('pboven',x===b)); volgRol(s) }
function plaatsAfbreek(){ const s=plaatsSl; clearInterval(s.rol); s.rol=null; document.querySelectorAll('.pspook').forEach(g=>g.parentNode.removeChild(g));
  const l=$('#plaatsLijn'); if(l) l.classList.remove('vdoelactief'); $$('#plaatsLijn .plaatsrij').forEach(x=>x.classList.remove('pboven'));
  if(s.el) s.el.classList.remove('psleep'); s.el=null; s.bezig=false; s.id=null }
function plaatsEind(e){ const s=plaatsSl; if(!s.el||e.pointerId!==s.id) return; const b=s.bezig?plaatsRij(e.clientX,e.clientY):null; plaatsAfbreek();
  if(b){ kiesOptie(+b.dataset.i); const m=$('#plaatsMelding'); if(m) m.textContent=`Het plaatje staat bij ${zonderHtml(Q.it.opties[+b.dataset.i].t)}.` } }
// "Waaraan zag je het?" na een goede plaatsing (vanaf niveau 5, af en toe): zelf uitleggen, telt niet mee voor de score
function waaromHtml(w){ return `<div class="waarom" id="waaromVak"><p><b>Waaraan zag je het?</b></p>${w.keuzes.map((k,i)=>`<button class="optie klein" data-k="${i}" onclick="kiesWaarom(${i})"><span>${esc(k)}</span></button>`).join('')}<p id="waaromFb" aria-live="polite"></p></div>` }
function kiesWaarom(i){ const w=Q&&Q.it&&Q.it.plaats&&Q.it.plaats.waarom, f=$('#waaromFb'); if(!w||!f||f.textContent) return;
  $$('#waaromVak .optie').forEach(b=>{ const k=w.keuzes[+b.dataset.k]; b.disabled=true; if(k===w.goed) b.classList.add('goed'); else if(+b.dataset.k===i) b.classList.add('fout') });
  f.textContent=w.keuzes[i]===w.goed?'Ja, precies. Daaraan herken je het tijdvak.':`Dat zie je niet op dit plaatje. Kijk nog eens: zie je ${w.kijk}?` }
if(typeof document!=='undefined'&&typeof window!=='undefined'&&window.PointerEvent){ document.addEventListener('pointerdown',plaatsStart); document.addEventListener('pointermove',plaatsBeweeg,{passive:false});
  document.addEventListener('pointerup',plaatsEind); document.addEventListener('pointercancel',plaatsAfbreek); document.addEventListener('touchcancel',plaatsAfbreek);
  window.addEventListener('blur',()=>{ if(plaatsSl.el) plaatsAfbreek() }) }
if(typeof document!=='undefined'&&typeof window!=='undefined'&&window.PointerEvent){ document.addEventListener('pointerdown',volgStart); document.addEventListener('pointermove',volgBeweeg,{passive:false});
  document.addEventListener('pointerup',volgEind); document.addEventListener('pointercancel',volgAfbreek); document.addEventListener('touchcancel',volgAfbreek);
  window.addEventListener('blur',()=>{ if(volgSleep.el) volgAfbreek() }) }
function kiesTwee(d,i){ if(Q.klaar) return; Q.twee=Q.twee||[]; Q.twee[d]=i; $$(`.o2[data-d="${d}"]`).forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)) }
// Wie ben ik?: de volgende hint laten zien (minder hints nodig = knapper)
function volgendeHint(b){ const l=b.closest('.hintblok'); const v=l.querySelector('li[hidden]'); if(v) v.hidden=false; const n=l.querySelectorAll('li:not([hidden])').length; if(Q) Q.hints=n;
  if(!l.querySelector('li[hidden]')) b.remove(); else b.textContent='Nog een hint ('+n+' van '+l.querySelectorAll('li').length+')' }
function tikWoord(i){ if(Q.klaar) return; Q.tik=Q.tik||[]; const j=Q.tik.indexOf(i);
  if(j>=0) Q.tik.splice(j,1); else { if(Q.tik.length>=Q.it.tik.goed.length) Q.tik.shift(); Q.tik.push(i) }
  $$('.tikwoord').forEach(b=>b.classList.toggle('kies',Q.tik.includes(+b.dataset.i))) }
// Vaste regel Sander (21-12): vraagt een vraag om 2 of 3 goede antwoorden, dan staat dat aantal in de vraag en kan het kind
// precies zoveel aantikken, niet meer (een nieuwe tik haalt de eerste keuze weg). Nakijken kan pas als dat aantal is aangetikt.
const AANTAL_WOORD=['nul','één','twee','drie','vier','vijf','zes','zeven','acht','negen','tien'];
// het aantal staat in de opdracht zelf ("Tik de twee plaatjes aan", "Kies 3 zinnen"), niet alleen ergens anders ("Je hoort twee zinnen")
function noemtAantal(v,n){ const t=String(v).replace(/<[^>]+>/g,' ').toLowerCase(); return new RegExp('(tik|kies|klik)[^.?!]*?(^|[^0-9a-zà-ÿ])('+n+'|'+AANTAL_WOORD[n]+')([^0-9a-zà-ÿ]|$)').test(t) }
function tikVraagMetAantal(t){ const n=t.goed.length; if(n<2||noemtAantal(t.vraag,n)) return t.vraag;
  const N=AANTAL_WOORD[n];
  // "alle"/"allemaal"/"het woord of de woorden" botst met een vast aantal: zeg dan meteen hoeveel
  let v=String(t.vraag).replace(/het woord of de woorden/,'de '+N+' woorden').replace(/Tik ze allemaal aan\./,'Tik er '+N+' aan.')
    .replace(/Tik alle (\p{L}+) aan\b/u,'Tik de '+N+' $1 aan').replace(/Tik alle (\p{L}+) (die|met|waar|dat)\b/u,'Tik de '+N+' $1 aan $2');
  if(noemtAantal(v,n)) return v;
  const k=v.search(/(<br>\s*)?<button/), los=t.woorden.every(w=>{ const x=String(w).trim(); return x.length>1&&!/\s/.test(x)&&!/\p{Extended_Pictographic}/u.test(x) }), z=` Tik er ${N}${los?' woorden':''} aan.`;   // vóór een luisterknop in de vraag
  return k>=0?v.slice(0,k).replace(/\s+$/,'')+z+v.slice(k):v+z }
function leegMelding(){ const it=Q&&Q.it; if(it&&it.vorm==='tik'){ const n=it.tik.goed.length, k=(Q.tik||[]).length; if(n>1) return `Tik er ${AANTAL_WOORD[n]} aan. Je hebt er nu ${k}.` } return 'Vul eerst je antwoord in.' }
function tikKop(kant,i){
  if(Q.klaar) return; Q.paar=Q.paar||{};
  if(kant==='l'){ Q.links=i; $$('.kp.links').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)); return }
  if(Q.links==null) return;
  for(const k in Q.paar) if(Q.paar[k]===i) delete Q.paar[k];
  Q.paar[Q.links]=i; Q.links=null; tekenKoppel();
}
// Koppelvragen (Sander 25-12): op een telefoon staan de twee rijtjes onder elkaar, dus elk rijtje krijgt een kopje
// ("Oorzaak" / "Gevolg"), gehaald uit de vraag "Koppel elke oorzaak aan het gevolg." Lukt dat niet, dan algemene kopjes.
function kopUitVraag(v){ const s=String(v||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  /* de laatste zin die met Koppel begint, ook midden in de vraag (keuring 16 SR31) */
  const m=[...s.matchAll(/(?:^|[.!?] )Koppel (?:elke?|iedere?|het|de|alle) (.+?) aan (?:het |de |een |haar |zijn |hun )?(.+?)(?=[.(?]|$)/gi)].pop(); if(!m) return null;
  const kort=x=>{ x=x.replace(/^(?:goede|juiste|bijbehorende) /i,'').split(/ (?:die|dat|waar|waarin|over|op|in|van|met|bij|voor|om|en) /)[0].trim();
    return x&&x.split(' ').length<=3&&!/^(?:wat|wie|hoe|waar|welke?)\b/i.test(x)?x[0].toUpperCase()+x.slice(1):null };
  const l=kort(m[1]), r=kort(m[2]); return l?[l,r||'Hoort erbij']:null }
function koppelKoppen(it){ if(it.kop) return it.kop; return (typeof kopTitels==='function'?kopTitels(it):null)||kopUitVraag(it.kvraag)||['Kies eerst','Hoort erbij'] }
function koppelUitleg(k){ return k[0]==='Kies eerst'?'Tik eerst iets aan. Tik dan wat erbij hoort.':`Tik eerst iets aan bij <b>${k[0]}</b>. Tik dan wat erbij hoort.` }
// elk paar: eigen kleur én hetzelfde cijfer in beide vakjes (ook voor wie kleuren slecht ziet); geen groen of rood, dat is goed/fout
const KOPPEL_KLEUR=['#B35F00','#1B6FB0','#6F4FC9','#B0287A','#7A4E22','#0C1D48'];
function zonderHtmlKp(b){ const c=b.cloneNode(true); c.querySelectorAll('.kb').forEach(x=>x.remove()); return c.textContent.trim() }   /* alleen het paarcijfer weg, niet de getallen van het antwoord (keuring 16 SR30) */
function tekenKoppel(){
  const kl=KOPPEL_KLEUR;
  $$('.kp').forEach(b=>{b.style.borderColor='';b.classList.remove('kies');b.querySelector('.kb')?.remove();b.removeAttribute('aria-label')});
  Object.entries(Q.paar).forEach(([l,r])=>{ const c=kl[+l%kl.length]; const bl=$(`.kp.links[data-i="${l}"]`), br=$(`.kp.rechts[data-i="${r}"]`); [bl,br].forEach(b=>{b.style.borderColor=c;b.insertAdjacentHTML('afterbegin',`<i class="kb" style="background:${c}" aria-hidden="true">${+l+1}</i>`)}); bl.setAttribute('aria-label',zonderHtmlKp(bl)+', paar '+(+l+1)); br.setAttribute('aria-label',zonderHtmlKp(br)+', paar '+(+l+1)) });
}

// is er iets ingevuld? (voordat Zeker/Twijfel werkt)
function heeftAntwoord(){
  const it=Q.it;
  switch(it.vorm){
    case 'mc': case 'faded1': case 'plaats': return Q.keuze!=null;
    case 'open': case 'faded2': return $('#antw').value.trim()!=='';
    case 'sab': return Q.sabStap!=null && $('#antw').value.trim()!=='';
    case 'volgorde': return (Q.volg||[]).length===it.stappen.length;
    case 'tik': return (Q.tik||[]).length===it.tik.goed.length;
    case 'koppel': return Object.keys(Q.paar||{}).length===it.paren.length;
    case 'twee': return (Q.twee||[]).filter(x=>x!=null).length===it.twee.delen.length;
    case 'v3': return true;
  }
  return true;
}
const zelfde = (a,b) => a===b;

// nakijken → {goed, gegeven, juist, fb (html), mis (denkfout)}
function nakijk(){
  const it=Q.it, ld=LD[it.ld]; let goed=false, gegeven='', fb='', mis='', juist='';
  switch(it.vorm){
    case 'open': {
      gegeven=$('#antw').value.trim(); const alle=[it.antw].concat(ld.alt?ld.alt(it.v):[]);
      goed=tekstGelijk(gegeven,alle,ld)||vormGelijk(gegeven,alle,ld)||getalGelijk(gegeven,alle,ld,it.vraag)||volkGelijk(gegeven,alle,ld)||(z=>!!z&&(tekstGelijk(z,alle,ld)||vormGelijk(z,alle,ld)||volkGelijk(z,alle,ld)))(zonderInleiding(gegeven,alle)||zonderVoorzetsel(gegeven,alle,it.vraag)); juist=it.antw;
      if(!goed&&ld.fouten){ const m=ld.fouten(it.v).find(f=>tekstGelijk(gegeven,f[0],ld)); if(m){ fb=m[1]; mis=m[2]||'misconceptie' } }
      if(!goed&&!fb&&normTekst(gegeven,Object.assign({},ld,{hoofd:false}))===normTekst(it.antw,Object.assign({},ld,{hoofd:false}))) fb='Bijna: let op de hoofdletter.';
      // namen en begrippen (geschiedenis): één tikfout mag, zolang het geen getal is; we laten wel de goede spelling zien
      if(!goed&&!fb&&(ld.tikfout||leesSteun()||(VORMEN_SOEPEL&&!isBegrip(alle,ld)&&soepelTekst(normTekst(gegeven)).replace(/^(?:de|het|een) /,'').length>=5))&&!/\d/.test(gegeven)&&normTekst(gegeven).length>=4&&alle.some(a=>tikfoutGoed(gegeven,a,alle))){ goed=true; fb=`Goed! Let op de spelling: <b>${esc(it.antw)}</b>.`; Q.spelling=true }
      if(!goed&&!fb&&tvNaamGetypt(gegeven,alle)){ goed=true; fb=`Goed! Let op de spelling: <b>${esc(it.antw)}</b>.`; Q.spelling=true }
      // deel van een samengesteld begrip ('kapitalisme' bij 'handelskapitalisme'): bijna, er hoort nog iets voor (kwaliteitscontrole 1-1)
      if(!goed&&!fb){ const g=normTekst(gegeven,{}).replace(/^(?:de|het|een) /,''), a=normTekst(String(it.antw||''),{}).replace(/^(?:de|het|een) /,''); if(g.length>=6&&!/\s/.test(a)&&a.length>g.length+2&&a.endsWith(g)) fb='Bijna: er hoort nog een stukje voor. Hoe heet het precies?' }
      // bij een getal is het een rekenfout, geen spelfout (kwaliteitscontrole 1-1)
      if(!goed&&!fb&&/^\s*-?\d+([.,]\d+)?\s*$/.test(String(it.antw))&&/^\s*-?\d+([.,]\d+)?\s*$/.test(gegeven)&&/hoeveel|reken|verschil|eeuw/i.test(String(it.openVraag||it.vraag||''))) fb='Reken nog eens na.';
      if(!goed&&!fb&&bijnaGoed(gegeven,it.antw)) fb='Je zit er dichtbij. Kijk letter voor letter.';
      break; }
    case 'mc': case 'faded1': case 'plaats': {
      const l=it.vorm==='faded1'?it.check.opties:it.opties; const o=l[Q.keuze]; goed=o.goed; gegeven=zonderHtml(o.t);
      if(!goed){ fb=o.fb||''; mis=o.tag||(o.fb?'misconceptie':'') }
      $$('.optie').forEach((b,i)=>{ if(l[i].goed) b.classList.add('goed'); else if(i===Q.keuze) b.classList.add('fout') });
      juist=zonderHtml(l.find(o=>o.goed).t);
      break; }
    case 'faded2': {
      const s=it.stappen[it.leeg]; gegeven=$('#antw').value.trim(); goed=tekstGelijk(gegeven,s[1],ld)||getalGelijk(gegeven,s[1],ld,it.vraag); juist=s[1];
      if(!goed) fb=`In deze stap hoort <b>${esc(s[1])}</b>.`;
      break; }
    case 'sab': {
      const sb=it.sab; gegeven='zin '+(Q.sabStap+1)+': '+$('#antw').value.trim(); const stapGoed=Q.sabStap===sb.fout; Q.sabStapGoed=stapGoed;
      const goedTxt=sabEigen(sb)?'Het goede antwoord':'Een goede verbetering';   /* eigen vraag (bijv. tijdvak): geen 'verbetering' (keuring 16 batch J) */
      const getypt=$('#antw').value, valGoed=tekstGelijk(getypt,[sb.juist].concat(sb.alt||[]),Object.assign({},ld,{hoofd:false}))||(sb.vrij&&getypt.trim().length>2&&normTekst(getypt,{})!==normTekst(sb.fw,{})&&!normTekst(sb.fw,{}).includes(normTekst(getypt,{}))&&vrijeVerbetering(getypt,sb))||sabZinGoed(getypt,sb)||sabRuim(getypt,sb)||sabMiddenGoed(getypt,sb,t=>tekstGelijk(t,[sb.juist].concat(sb.alt||[]),Object.assign({},ld,{hoofd:false})));
      // tikfout in het antwoord bij een eigen vraag (bijv. de naam van een tijdvak): goed, met een spellingtip (kwaliteitscontrole 1-1)
      const sabAlle=[sb.juist].concat(sb.alt||[]), sabTik=!valGoed&&stapGoed&&sabEigen(sb)&&typeof tikfoutGoed==='function'&&(sabAlle.some(a=>tikfoutGoed(getypt,a,sabAlle))||tvNaamGetypt(getypt,sabAlle));
      goed=stapGoed&&valGoed||stapGoed&&sabTik; juist=sb.juist; if(sabTik) Q.spelling=true;
      $$('.sabstap').forEach((b,i)=>{ if(i===sb.fout) b.classList.add('goed'); else if(i===Q.sabStap) b.classList.add('fout') });
      if(!stapGoed) fb=`De fout zit in zin ${sb.fout+1}. ${sb.uitleg} ${goedTxt}: <b>${esc(sb.juist)}</b>.`;
      else if(sabTik) fb=`Goed! Let op de spelling: <b>${esc(sb.juist)}</b>. ${sb.uitleg}`;
      else if(!valGoed) fb=`Goed gezien: zin ${sb.fout+1} is fout. ${sb.uitleg} Maar je ${sabEigen(sb)?'antwoord':'verbetering'} klopt nog niet. ${goedTxt}: <b>${esc(sb.juist)}</b>.`;   /* keuring 16, 25-12: altijd het goede antwoord laten zien */
      else fb=sb.uitleg+(sb.vrij?` Een mogelijke verbetering: <b>${esc(sb.juist)}</b>.`:'');
      if(!goed) mis=sb.tag||'';
      break; }
    case 'volgorde': {
      const ok=[it.stappen.map((s,i)=>i)].concat(it.ook||[]).concat(it.kring?kringRotaties(it.stappen.length):[]);   /* kringloop: elke draaiing goed */ goed=ok.some(o=>o.length===Q.volg.length&&o.every((x,i)=>x===Q.volg[i]));
      gegeven=Q.volg.map(x=>zonderHtml(it.stappen[x][0])).join(' / '); juist=it.stappen.map(s=>zonderHtml(s[0])).join(' / ');
      if(!goed) fb='De goede volgorde staat hieronder.';
      break; }
    case 'tik': {
      const g=it.tik.goed.slice().sort((a,b)=>a-b), k=(Q.tik||[]).slice().sort((a,b)=>a-b);
      goed=g.length===k.length&&g.every((x,i)=>x===k[i]);
      gegeven=k.map(i=>it.tik.woorden[i]).join(' '); juist=g.map(i=>it.tik.woorden[i]).join(' ');
      $$('.tikwoord').forEach(b=>{ const i=+b.dataset.i; if(g.includes(i)) b.classList.add('goed'); else if(k.includes(i)) b.classList.add('fout') });
      if(!goed) fb=it.tik.uitleg||'';
      if(!goed) mis=it.tik.tag||'';
      break; }
    case 'twee': {
      const ok=it.twee.delen.map((d,k)=>d.opties[Q.twee[k]].goed); goed=ok.every(Boolean);
      gegeven=it.twee.delen.map((d,k)=>zonderHtml(d.opties[Q.twee[k]].t)).join(' / '); juist=it.twee.delen.map(d=>zonderHtml(d.opties.find(o=>o.goed).t)).join(' / ');
      $$('.o2').forEach(b=>{ const d=+b.dataset.d,i=+b.dataset.i; if(it.twee.delen[d].opties[i].goed) b.classList.add('goed'); else if(Q.twee[d]===i) b.classList.add('fout') });
      if(!goed){ fb=ok[0]&&!ok[1]?'Vraag 1 had je goed, vraag 2 nog niet.':!ok[0]&&ok[1]?'Vraag 2 had je goed, vraag 1 nog niet.':'Allebei nog niet goed.';
        const w=it.twee.delen.map((d,k)=>!ok[k]&&d.opties[Q.twee[k]].fb?`<br><b>Vraag ${k+1}:</b> ${d.opties[Q.twee[k]].fb}`:'').join(''); fb+=w }   // waarom bij elke foute keuze
      break; }
    case 'koppel': {
      goed=it.paren.every((p,i)=>Q.paar[i]===i); gegeven=Object.entries(Q.paar).map(([l,r])=>zonderHtml(it.paren[l][0])+' = '+zonderHtml(it.paren[r][1])).join('; ');
      $$('.kp.links').forEach(b=>{ const i=+b.dataset.i; b.classList.add(Q.paar[i]===i?'goed':'fout') });
      juist=it.paren.map(p=>zonderHtml(p[0])+' = '+zonderHtml(p[1])).join('; ');
      if(!goed) fb='Goede paren: '+it.paren.map(p=>`${p[0]} ↔ ${p[1]}`).join(' · ');
      break; }
  }
  const na=goed&&it.vorm==='plaats'&&it.plaats.waarom?waaromHtml(it.plaats.waarom):'';
  return {goed,gegeven,juist:zonderHtml(juist),fb,mis,na,spelling:!!Q.spelling,hints:Q.hints||0};
}
// keuring 16 (17-12, ronde 6): een tikfout telt alleen goed in het woord waar het verschil zit, en niet als dat woord daardoor
// een ander woord uit dit vak wordt (holle/bolle, orkaan/orgaan, licht/lucht, stoom/stroom: VAKWOORDEN). Niet in een kort
// woord van 1-3 letters (Willem II/III, vitamine A/D) en niet in de eerste letter. Lidwoorden en voorzetsels mogen wel een tikfout hebben.
const FUNCTIEWOORD=/^(de|het|een|van|der|da|di|du|le|la|von|ten|ter|in|op|en|te|om|bij|met|voor|naar|aan|uit)$/;
// tikfout na een lidwoord (lidwoord plus een letter fout bij een antwoord zonder lidwoord): ook vergelijken zonder het lidwoord
// van de invoer, als het goede antwoord zelf geen lidwoord heeft. Niet als een van de goede antwoorden een naam is (zoals tekstGelijk).
const isNaam = g => /(?:^|\s)\p{Lu}[\p{L}\p{N}'’.-]*$/u.test(NORM_QUOTES(g).replace(/<[^>]+>/g,'').trim());
function tikfoutGoed(g,a,alle){ const lijst=[].concat(alle||a), naam=lijst.some(isNaam);
  const ander=new Set(lijst.filter(x=>x!==a).flatMap(x=>soepelTekst(normTekst(x)).split(' ')));   // woorden uit de andere goede antwoorden
  // naamdeel: een woord dat in een van de goede antwoorden met een hoofdletter staat (Willem, Eerste, Gogh). Zo houdt ook een alt
  // in kleine letters ("willem de eerste") de naamsoepelheid, en krijgt "boeren" in "jagers en boeren" de gewone controle.
  const groot=new Set(lijst.filter(isNaam).flatMap(x=>NORM_QUOTES(x).replace(/<[^>]+>/g,'').split(/\s+/)).filter(w=>/^\p{Lu}/u.test(w)).map(w=>soepelTekst(normTekst(w))));
  const naamdeel = w => groot.has(w);
  if(bijnaGoed(g,a)&&tikfoutMag(g,a,naamdeel,ander)) return true;
  const n=normTekst(g), kaal=zonderLidwoord(n), an=normTekst(a);
  return !naam&&kaal!==n&&!/^(?:de|het|een|'t) /.test(an)&&bijnaGoed(kaal,a)&&tikfoutMag(kaal,a,naamdeel,ander) }
// dezelfde naam in een andere vorm: -e, -s of -a erbij of eraf (Groote, Jacob/Jacoba) of een letter dubbel of enkel (Ane, Godden)
function naamStam(x,y){ const [k,l]=x.length<y.length?[x,y]:[y,x];
  if(l.startsWith(k)&&/^[esa]$/.test(l.slice(k.length))) return true;
  for(let i=1;i<l.length;i++) if(l[i]===l[i-1]&&l.slice(0,i)+l.slice(i+1)===k) return true;
  return false }
function tikfoutMag(a,b,naam,ander){ naam=typeof naam==='function'?naam:(()=>!!naam); const zacht=t=>t.normalize('NFD').replace(/\p{M}/gu,'');   // trema's en accenten tellen niet als verschil
  const wa=zacht(normTekst(a)).split(' '), wb=zacht(normTekst(b)).split(' ');
  if(wa.join('')===wb.join('')) return true;   // alleen een spatie vergeten of te veel (schoon water aan elkaar getypt)
  if(wa.length!==wb.length) return false;
  const d=wa.map((x,i)=>x!==wb[i]?i:-1).filter(i=>i>=0); if(d.length!==1) return false;
  const x=wa[d[0]], y=wb[d[0]];
  if(d[0]<wb.length-1&&!FUNCTIEWOORD.test(wb[d[0]+1])&&(x+'e'===y||y+'e'===x)) return true;   // buigings-e vergeten of erbij bij een bijvoeglijk naamwoord vóór een ander woord (vast stof, elektrisch energie); nooit bij het laatste woord (de zon/de zone)
  // lidwoord of voorzetsel mag een tikfout hebben, maar alleen naast andere woorden: "één" of "uit" als heel antwoord niet (even, ruit)
  if(FUNCTIEWOORD.test(y)&&wb.length>=2) return x.length<=4&&!/^(geen|niet|nooit)$/.test(x);   // "een" mag nooit "geen" worden
  if(y.length<4||x[0]!==y[0]) return false;
  // d/t-fout aan het eind van dezelfde stam (verbrand/verbrandt, word/wordt): een spelfout, geen ander woord,
  // tenzij het woord in een ander goed antwoord van deze vraag staat. Niet: een losse d of t erbij of eraf (maan/maand, plan/plant).
  const dt=(p,q)=>p.length>=4&&/[dt]$/.test(p)&&(q===p.slice(0,-1)+'d'||q===p.slice(0,-1)+'t'||(/d$/.test(q)&&p===q+'t'));
  // een d die een t wordt (of andersom) en zo een bestaand woord maakt, is wel een ander woord (hard/hart, keuring 21-12): gewone controle hieronder
  if((dt(x,y)||dt(y,x))&&!(ander&&ander.has(x))&&!(x.length===y.length&&ECHTWOORDEN.has(x))) return true;
  // anders: geen ander woord uit de app (orkaan/orgaan) en, behalve bij namen, geen bestaand woord daarbuiten bij een
  // letter anders of twee omgedraaid (kurk/kruk, vlucht/vrucht, keizer/kiezer). Bij een letter erbij of eraf niet: dat zijn
  // vaak verbuigingen of zeldzame woorden (tiend, zede), en dan zou een gewone tikfout fout tellen.
  // Bij een naam alleen controle tegen andere namen uit de app (Maria/Marga, Hanze/Hunze: NAAMWOORDEN, build.py);
  // gewone woorden tellen niet ("Karel de Grot" of "Willem de Eerst" is een tikfout in de naam).
  // Een meervoud op -en met één letter anders vlak voor de uitgang (staten/staren) is meestal een tikfout.
  // Een naam die hetzelfde woord twee keer heeft (Keti Keti voor Keti Koti) is geen andere naam. Een naamdeel dat met een letter anders
  // een bestaand woord wordt (Tijd/tijk, tijm; geen naam zelf) of met een letter erachter een woord uit de app (Unie/uniek) telt niet; een letter
  // vergeten mag wel (Karel de Grot, Willem de Eerst). Keuring 21-12.
  if(naam(y)){ if(wb.includes(x)) return true;
    if(NAAMWOORDEN.has(x)&&!naamStam(x,y)) return false;
    if(x.length===y.length&&ECHTWOORDEN.has(x)&&!NAAMWOORDEN.has(y)) return false;   // alleen bij een gewoon woord in de naam (Tijd), niet bij Karel/karet of Grieken/grieven
    return !(x.length===y.length+1&&x.startsWith(y)&&!naamStam(x,y)&&VAKWOORDEN.has(x)) }
  let k=0; while(k<x.length&&x[k]===y[k]) k++;
  const enUitgang=/en$/.test(x)&&/en$/.test(y)&&k===y.length-3;
  return !VAKWOORDEN.has(x)&&(x.length!==y.length?!ECHTPLUS.has(x):(enUitgang||!ECHTWOORDEN.has(x))) }
// één letter anders, erbij of eraf (tikfout of klein spellingprobleem)
function bijnaGoed(a,b){ a=soepelTekst(normTekst(a)); b=soepelTekst(normTekst(b));   // trema's tellen niet als tikfout
  if(!a||!b||Math.abs(a.length-b.length)>1||a===b) return false;
  let i=0; while(i<a.length&&a[i]===b[i]) i++; return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||(a.length===b.length&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))   /* twee buurletters verwisseld: affodr (melding Engels 28-12) */
    ||(a.length===b.length&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)) }   // twee letters omgedraaid

// uitwerking van een opgave en andere uitleg
function uitwerkingHtml(it){
  const ld=LD[it.ld];
  if(it.vorm==='sab') return it.sab.goed?`<ol class="stappen klein">${it.sab.goed.map(s=>`<li>${s}</li>`).join('')}</ol>`:'';
  if(it.vorm==='volgorde') return `<ol class="stappen klein">${it.stappen.map(s=>`<li>${s[0]}</li>`).join('')}</ol>`;
  if(!ld.stappen) return '';
  return `<ol class="stappen klein">${ld.stappen(it.v).map(s=>`<li>${vulIn(s)}</li>`).join('')}</ol>`;
}
function vormModel(){ return '' }
function modelHtml(){ return '' }
function andersHtml(it){
  const ld=LD[it.ld], a=ld.anders?ld.anders(it.v):null, t=a==null?'':typeof a==='string'?a:a.tekst;
  if(!ld.anders||t===ld.uitleg) return typeof document!=='undefined'&&document.querySelector('#qbody .modelsteun')?'':`<p>${ld.uitleg}</p>`;   // de regel staat al boven de vraag: niet twee keer dezelfde tekst (melding Engels 27-12; ook als anders = uitleg, keuring 16 r2)
  return `<p>${t}</p>`;
}
// Zelfuitleg bij het uitgewerkte voorbeeld: "Iemand schrijft X. Welke fout is dat?" (uit fouten(v) van het leerdoel)
function foutAnalyseVraag(ld,v,r){
  let f=[]; try{ f=(ld.fouten?ld.fouten(v):[]).filter(x=>x&&zonderHtml(x[1]).trim()) }catch(e){}
  const juist=ld.antw?ld.antw(v):null;
  f=f.filter((x,i)=>!tekstGelijk(x[0],juist,ld)&&f.findIndex(y=>zonderHtml(y[1])===zonderHtml(x[1]))===i);
  if(!f.length) return {vraag:'Wat is het belangrijkste om te onthouden?',opties:[zonderHtml(ld.uitleg).split('. ')[0].slice(0,140)+'.','Je kiest het woord dat het mooist klinkt.','Je schrijft het op zoals je het hoort.']};
  const k=r.pick(f); const andere=f.filter(x=>x!==k).map(x=>zonderHtml(x[1]));
  const vul=['Er gaat niets mis: zo mag het ook.','Het is alleen een tikfout, de regel klopt wel.','Het woord is te lang, daarom is het fout.'];
  return {vraag:`Stel: iemand schrijft "${zonderHtml(k[0])}". Wat gaat er dan mis?`,opties:[zonderHtml(k[1])].concat(andere.slice(0,2)).concat(vul).slice(0,3)};
}
// dictee: het woord of de zin laten horen (zonder het in beeld te zetten)
function spreekDictee(){ try{ if(Q&&Q.it&&Q.it.dictee) spreek(Q.it.dictee) }catch(e){} }

/* Keuzeletters (keuring 16, 27-12; gelijk in de zes motorvakken). Staan er losse letters in het plaatje (svg-tekst), in een
   tabelcel of in de keuzes zelf ("Toren C", "B", "Land A"), dan krijgen de keuzeknoppen cijfers, zodat knop A nooit "Toren C" is. */
function keuzeLabels(html, opties){
  /* Keuzeletters A-F botsen niet met letters die in de vraag of de keuzes al iets betekenen (keuring 16 punt 6, 27-12):
     een letter in de tekening of een tabel, "woord + losse letter" (Standpunt A, Tekst B, Land C, Spreker A, "A:"),
     of een keuze met een losse letter ("B, want", "Alleen A klopt"). Dan cijfers. Het Engelse lidwoord ("A dog") telt niet. */
  const h=String(html||''), kaal=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ');
  const los=/^\s*(?:[A-F]|(?![Vv]itamines?\s)[\p{L}]+\s+[A-F])\s*$/u;
  const naamLetter=/(?:^|[^\p{L}])(?![Vv]itamines?\s)[\p{L}]{3,}\s+[A-F](?![\p{L}\p{N}'’-])/u;
  const losInZin=/^\s*(?:[B-F]|A(?=\s*[,.:;)!?]|\s+(?:en|of|klopt|kloppen|is|zijn|want|heeft|zegt)\b))(?=\s*$|[\s,.:;)!?])/u;   // keuze begint met een losse letter
  const dubbelpunt=/(?:^|\s)[A-F]:/;
  if(/<svg[\s\S]*>\s*[A-F]\s*<\/text>/.test(h)) return '123456';
  if(/<t[dh][^>]*>\s*(?:[\p{L}]+\s+)?[A-F]\s*<\/t[dh]>/u.test(h)) return '123456';
  const tekst=kaal(h); if(naamLetter.test(tekst)||dubbelpunt.test(tekst)) return '123456';
  if(Array.isArray(opties)&&opties.some(o=>{ const t=kaal(o&&o.t!==undefined?o.t:o); return los.test(t)||losInZin.test(t)||naamLetter.test(t)||dubbelpunt.test(t) })) return '123456';
  return 'ABCDEF';
}
