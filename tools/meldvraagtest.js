// Kwaliteitsronde 27-12: een melding bewaart de vraag zoals het kind hem zag (node, geen browser)
const fs=require('fs'), path=require('path');
const s=fs.readFileSync(path.join(__dirname,'..','src','kwaliteit.js'),'utf8');
const m=s.match(/function meldVraagTekst\(it\)\{[\s\S]*?\n\}?[^\n]*return v\|\|'' \}/); if(!m){ console.log('✗ meldVraagTekst niet gevonden'); process.exit(1) }
const f=new Function(m[0]+'; return meldVraagTekst;')(); let fout=0;
const t=(it,v,w)=>{ const r=f(it); const ok=r===v; if(!ok) fout++; console.log((ok?'✓ ':'✗ ')+w+' -> '+JSON.stringify(r)) };
t({vorm:'open',vraag:'Wat is een gemeente?'},'Wat is een gemeente?','gewone vraag');
t({vorm:'koppel',vraag:'',kvraag:'Koppel elk begrip aan de uitleg.'},'Koppel elk begrip aan de uitleg.','koppelvraag');
t({vorm:'volgorde',vraag:'x',vvraag:'Zet in de goede volgorde.'},'Zet in de goede volgorde.','volgordevraag');
t({vorm:'tik',vraag:'',tik:{vraag:'Tik de twee rechten aan.'}},'Tik de twee rechten aan.','tikvraag');
t({vorm:'sab',vraag:'x',sab:{intro:'Lees de zinnen over de gemeente.'}},'Lees de zinnen over de gemeente.','verbetervraag');
t({vorm:'v3',vraag:'',v3:{vraag:'Stap 1: wat weet je?'}},'Stap 1: wat weet je?','stappenvraag');
t({vorm:'koppel',vraag:'Reserve'},'Reserve','zonder eigen veld: it.vraag'); t(null,'','geen vraag');
if(fout){ console.log(fout+' fout(en)'); process.exit(1) } console.log('Melding bewaart de getoonde vraag');
