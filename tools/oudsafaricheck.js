#!/usr/bin/env node
// Oude Safari (iPad/iPhone onder iOS 16.4, zoals iPad Air 2, iPad mini 4 en school-iPads met iOS 15) kent geen
// lookbehind in regexen. Eén zo'n regex in de bundel geeft al bij het laden een SyntaxError: dan start de hele app niet.
// Deze controle weigert terugkijken ("?<=" en "?<!" na een haakje) in alles wat de site serveert. Named groups mogen wel.
// Herschrijf met knipNa/vervangBij (src/vraag.js), een vangende groep of een controle op de tekst ervóór in een callback.
const fs=require('fs'), path=require('path');
const wortel=path.resolve(__dirname,'..'), SLA_OVER=new Set(['node_modules','.git','.github','tools','tests','test']);
const verboden=new RegExp('\\(\\?<[=!]');
const fout=[];
(function loop(map){ for(const naam of fs.readdirSync(map)){ const p=path.join(map,naam); let st; try{ st=fs.statSync(p) }catch(e){ continue }
  if(st.isDirectory()){ if(!SLA_OVER.has(naam)) loop(p); continue }
  if(!/\.(m?js|html?)$/.test(naam)) continue;
  fs.readFileSync(p,'utf8').split('\n').forEach((r,i)=>{ const m=r.match(verboden); if(m) fout.push(path.relative(wortel,p)+':'+(i+1)+': …'+r.slice(Math.max(0,m.index-30),m.index+50)+'…') }) } })(wortel);
if(fout.length){ console.log('✗ lookbehind gevonden; oude iPads en iPhones (Safari onder 16.4) starten de app dan niet:\n  '+fout.slice(0,30).join('\n  ')); process.exit(1) }
console.log('✓ oudsafaricheck: geen lookbehind in de app, werkt ook op oude iPads');
