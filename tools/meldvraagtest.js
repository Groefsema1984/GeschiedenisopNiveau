// Kwaliteitsronde 27-12: een melding bewaart de vraag zoals het kind hem zag (node, geen browser)
const fs=require('fs'), path=require('path');
const s=fs.readFileSync(path.join(__dirname,'..','src','kwaliteit.js'),'utf8');
const m=s.match(/function meldVraagTekst\(it\)\{[\s\S]*?\n\}?[^\n]*return v\|\|'' \}/); if(!m){ console.log('✗ meldVraagTekst niet gevonden'); process.exit(1) }
const f=new Function('function tikVraagMetAantal(t){ return t.vraag+" Tik er "+t.goed.length+" aan." }\n'+m[0]+'; return meldVraagTekst;')(); let fout=0;
const t=(it,v,w)=>{ const r=f(it); const ok=r===v; if(!ok) fout++; console.log((ok?'✓ ':'✗ ')+w+' -> '+JSON.stringify(r)) };
t({vorm:'open',vraag:'Wat is een gemeente?'},'Wat is een gemeente?','gewone vraag');
t({vorm:'koppel',vraag:'',kvraag:'Koppel elk begrip aan de uitleg.'},'Koppel elk begrip aan de uitleg.','koppelvraag');
t({vorm:'volgorde',vraag:'x',vvraag:'Zet in de goede volgorde.'},'Zet in de goede volgorde.','volgordevraag');
t({vorm:'tik',vraag:'',tik:{vraag:'Tik de rechten aan.',goed:[0,2],woorden:['stemmen','fietsen','onderwijs']}},'Tik de rechten aan. Tik er 2 aan. stemmen | fietsen | onderwijs','tikvraag: zoals op het scherm (met aantal) en met de woorden');
t({vorm:'tik',vraag:'',tik:{vraag:'Tik het werkwoord aan.',goed:[1],woorden:['Ik','loop','naar','school.'],zin:true}},'Tik het werkwoord aan. Tik er 1 aan. Ik loop naar school.','tikvraag in een zin');
t({vorm:'twee',vraag:'',twee:{intro:'Bekijk de bron.',delen:[{vraag:'Uit welke eeuw?'},{vraag:'Wie maakte hem?'}]}},'Bekijk de bron. 1. Uit welke eeuw? 2. Wie maakte hem?','vraag in twee delen');
t({vorm:'opdracht',vraag:'Kies het beste antwoord.',opdr:{taak:'Schrijf een brief aan de gemeente.'}},'Schrijf een brief aan de gemeente.','schrijfopdracht: de taak');
t({vorm:'sab',vraag:'x',sab:{intro:'Lees de zinnen over de gemeente.'}},'Lees de zinnen over de gemeente.','verbetervraag');
t({vorm:'v3',vraag:'',v3:{vraag:'Stap 1: wat weet je?'}},'Stap 1: wat weet je?','stappenvraag');
t({vorm:'koppel',vraag:'Reserve'},'Reserve','zonder eigen veld: it.vraag'); t(null,'','geen vraag');
if(fout){ console.log(fout+' fout(en)'); process.exit(1) } console.log('Melding bewaart de getoonde vraag');
