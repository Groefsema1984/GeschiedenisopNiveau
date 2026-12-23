// Geschiedenis op Niveau © 2026 Op Niveau. Test van het spel Vroeger en nu (groep 3-4, src/vroeger.js):
// zinnen hooguit 8 woorden, drie verschillende keuzes met een waarom bij elke foute keuze, volgordes zonder dubbele stap,
// een ronde van 8 zonder drie keuzevragen achter elkaar, en elke vraag hooguit één keer per ronde. Draai: node tools/vroegertest.js
const fs=require('fs'), vm=require('vm');
const ctx={SCHERMEN:{},Math,console}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../src/vroeger.js','utf8')+';this.VN_KIES=VN_KIES;this.VN_VOLG=VN_VOLG;this.vnRonde=vnRonde;',ctx);
let fout=0; const f=t=>{ fout++; console.log('✗ '+t) };
const zinnen=t=>String(t).replace(/([.?!:])\s+/g,'$1\n').split('\n').filter(Boolean);
const lang=t=>zinnen(t).forEach(z=>{ const n=z.replace(/[.?!:,]/g,' ').trim().split(/\s+/).length; if(n>8) f(`te lang (${n} woorden): ${z}`) });
for(const q of ctx.VN_KIES){ lang(q[0]); lang(q[4]); if(q.length!==6) f('keuzevraag zonder onderwerp: '+q[0]);
  const k=q.slice(1,4); if(new Set(k.map(x=>x[1])).size!==3) f('dubbele keuze: '+q[0]);
  k.forEach((x,i)=>{ lang(x[1]); if(i>0&&!x[2]) f('geen waarom: '+q[0]+' / '+x[1]); if(i>0) lang(x[2]); if(!x[0]) f('geen plaatje: '+x[1]) }) }
for(const q of ctx.VN_VOLG){ lang(q[0]); lang(q[2]); if(q.length!==4) f('volgorde zonder onderwerp: '+q[0]); if(new Set(q[1].map(x=>x[1])).size!==q[1].length) f('dubbele stap: '+q[0]);
  lang('Zo is het goed: '+q[1].map(s=>s[1]).join(', ')+'.') }
for(let r=0;r<200;r++){ const rij=ctx.vnRonde(); if(rij.length!==8) f('ronde niet 8 lang');
  for(let i=2;i<rij.length;i++) if(rij[i].soort==='kies'&&rij[i-1].soort==='kies'&&rij[i-2].soort==='kies') f('drie keuzevragen achter elkaar');
  if(new Set(rij.map(x=>x.d[0])).size!==rij.length) f('dezelfde vraag twee keer in een ronde');
  if(new Set(rij.map(x=>x.d[x.d.length-1])).size!==rij.length) f('twee vragen over hetzelfde onderwerp in een ronde (tweeling)') }
for(const q of ctx.VN_KIES.concat(ctx.VN_VOLG)) if(typeof q[q.length-1]!=='string'||/\s/.test(q[q.length-1])) f('geen onderwerp: '+q[0]);
console.log(`vroegertest: ${ctx.VN_KIES.length} keuzevragen, ${ctx.VN_VOLG.length} volgordes, ${fout} fouten`);
process.exit(fout?1:0);
