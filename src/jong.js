// ===== Groep 3 t/m 6 (niveau 1–4): eerst tikken, dan zelf schrijven; voorlezen op niveau 1–2 =====
// Opbouw per leerdoel:  'tik'   – de eerste opgaven zijn meerkeuze (grote tegels om op te tikken), als het leerdoel dat heeft
//                       'typen' – daarna zelf schrijven (open vraag)
// Op niveau 1–2 wordt de opdracht vanzelf voorgelezen (uit te zetten). Bij leesopgaven (domein Lezen) niet: daar is het lezen
// zelf de oefening. Bij een dictee hoort de leerling het woord, en ziet hij het niet.
function invoerStap(ld){
  if(!ld||ld.niv>4||typeof S==='undefined'||!S||!S.ld) return 'typen';
  const x=S.ld[ld.id]||{n:0,b:0};
  if(x.n<3) return 'tik';
  return 'typen';
}
const autoLezen = () => !!(S&&S.autoLees!==false);
function zetAutoLezen(aan){ S.autoLees=aan; bewaar(false); const b=$('#autoLeesKnop'); if(b){ b.textContent=aan?'🔊 Voorlezen: aan':'🔈 Voorlezen: uit'; b.classList.toggle('aan',aan) } if(!aan) try{ stopVoorlezen() }catch(e){} }

const _naRenderJong=naRender;
naRender=function(){
  _naRenderJong();
  try{
    const it=Q&&Q.it; if(!it||it.niv>4) return;
    { const k=$('.qkop'); if(k&&!$('#tempoKnop')) k.insertAdjacentHTML('beforeend',`<button class="rmknop ${leesLangzaam()?'aan':''}" id="tempoKnop" onclick="zetLeesLangzaam(!leesLangzaam())" title="Voorlezen nog langzamer of gewoon">${leesLangzaam()?'🐢 Langzaam':'🐇 Gewoon tempo'}</button>`); }
    const kop=$('.qkop'); if(kop&&!$('#autoLeesKnop')&&it.niv<=2) kop.insertAdjacentHTML('beforeend',`<button class="rmknop ${autoLezen()?'aan':''}" id="autoLeesKnop" onclick="zetAutoLezen(!autoLezen())">${autoLezen()?'🔊 Voorlezen: aan':'🔈 Voorlezen: uit'}</button>`);
    // niveau 1–2: de opdracht wordt vanzelf voorgelezen, behalve bij lezen (dan leest het kind zelf) en bij een dictee
    if(it.niv<=2&&autoLezen()&&it.dom!=='L'&&!it.dictee){ stopVoorlezen(); setTimeout(()=>{ try{ if(!bezigMetVoorlezen()) voorlezen() }catch(e){} },350) }
  }catch(e){ console.warn(e) }
};
