// Op Niveau © 2026. Test vraagCode (30-12): tik-, koppel- en volgordevragen krijgen per variant een eigen code,
// los van de geschudde volgorde; meerkeuze en open houden hun oude code.
const fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','kwaliteit.js'),'utf8');
const a=src.indexOf('function vraagCode(it){'), b=src.indexOf("return 'vq:'",a); const e=src.indexOf('\n}',b)+2;
const vraagCode=new Function(src.slice(a,e)+'\nreturn vraagCode;')();
function oud(it){ const goed=it&&it.opties?((it.opties.find(o=>o.goed)||{}).t||''):(it&&it.antw!=null?it.antw:'');
  const t=String((it&&it.vraag||'')+'|'+goed).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  let h=2166136261; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619) } return 'vq:'+(h>>>0).toString(36) }
let fout=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fout++ };
const mc={vorm:'mc',vraag:'Hoeveel is 3 + 4?',opties:[{t:'6'},{t:'7',goed:true},{t:'8'}]}, open={vorm:'open',vraag:'Schrijf het meervoud van kat.',antw:'katten'};
ok(vraagCode(mc)===oud(mc),'meerkeuze houdt de oude code');
ok(vraagCode(open)===oud(open),'open vraag houdt de oude code');
const t1={vorm:'tik',tik:{vraag:'🎧 Tik de woorden aan die je hoort.',audio:'I like pears.',woorden:['pears','apples','like','dog'],goed:[0,2]}};
const t1geschud={vorm:'tik',tik:{vraag:'🎧 Tik de woorden aan die je hoort.',audio:'I like pears.',woorden:['dog','like','apples','pears'],goed:[1,3]}};
const t2={vorm:'tik',tik:{vraag:'🎧 Tik de woorden aan die je hoort.',audio:'I like apples.',woorden:['pears','apples','like','dog'],goed:[1,2]}};
const t3={vorm:'tik',tik:{vraag:'🎧 Tik de woorden aan die je hoort.',audio:'I like pears.',woorden:['pears','apples','like','dog'],goed:[0]}};
ok(vraagCode(t1)===vraagCode(t1geschud),'tik: geschudde woorden = zelfde code');
ok(vraagCode(t1)!==vraagCode(t2),'tik: ander geluid = andere code');
ok(vraagCode(t1)!==vraagCode(t3),'tik: ander goed antwoord = andere code');
ok(vraagCode(t1)!==oud(t1),'tik: niet meer de lege code van het leerdoel');
const k1={vorm:'koppel',kvraag:'Koppel het woord aan de betekenis.',paren:[['dog','hond'],['cat','kat']]};
const k1b={vorm:'koppel',kvraag:'Koppel het woord aan de betekenis.',paren:[['cat','kat'],['dog','hond']]};
const k2={vorm:'koppel',kvraag:'Koppel het woord aan de betekenis.',paren:[['dog','hond'],['cow','koe']]};
ok(vraagCode(k1)===vraagCode(k1b),'koppel: andere volgorde = zelfde code');
ok(vraagCode(k1)!==vraagCode(k2),'koppel: andere paren = andere code');
const v1={vorm:'volgorde',vvraag:'Zet in de goede volgorde.',stappen:[['een'],['twee'],['drie']]};
const v2={vorm:'volgorde',vvraag:'Zet in de goede volgorde.',stappen:[['een'],['drie'],['twee']]};
ok(vraagCode(v1)!==vraagCode(v2),'volgorde: andere goede volgorde = andere code');
ok(/^vq:[0-9a-z]+$/.test(vraagCode(t1))&&/^vq:/.test(vraagCode(null)),'vorm van de code blijft vq:...');
console.log(fout?`${fout} fout`:'alles goed'); process.exit(fout?1:0);
