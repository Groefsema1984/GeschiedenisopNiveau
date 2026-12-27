// Op Niveau © 2026. Onterecht fout (keuring 16, 25-12): rangtelwoord in cijfers = voluit, Romeins cijfer bij een eeuw.
// Draai: node tools/rangtest.js
const src=require('fs').readFileSync(__dirname+'/../src/vraag.js','utf8');
const stuk=src.slice(src.indexOf('const NORM_QUOTES'),src.indexOf('let VORMEN_SOEPEL'));
eval(stuk.replace(/^const /gm,'var ').replace(/^function (\w+)/gm,'var $1=function'));
let fouten=0; const ok=(x,g,v,ld={})=>{ const r=tekstGelijk(x,g,ld); if(r!==v){ fouten++; console.log(`✗ "${x}" tegen "${g}": ${r}, verwacht ${v}`) } };
[['XVI','16e eeuw'],['xvi eeuw','16e eeuw'],['XVIe eeuw','16e eeuw'],['16de eeuw','16e eeuw'],['16ste eeuw','16e eeuw'],['zestiende eeuw','16e eeuw'],['XII','12e eeuw'],
 ['De 1e Wereldoorlog','De Eerste Wereldoorlog'],['1ste wereldoorlog','De Eerste Wereldoorlog'],['2e wereldoorlog','De Tweede Wereldoorlog'],['de 1de spoorlijn','De eerste spoorlijn']].forEach(([x,g])=>ok(x,g,true));
[['groot','Hugo de Groot'],['groot','De Groot'],['kom','Anton de Kom'],['kom','De Kom'],['ruyter','Michiel de Ruyter'],['ruyter','De Ruyter'],['XV','16e eeuw'],['IX','12e eeuw'],['2de wereldoorlog','De Eerste Wereldoorlog'],['15e eeuw','16e eeuw'],['Willem I','Willem van Oranje']].forEach(([x,g])=>ok(x,g,false));
ok('1e Wereldoorlog','De Eerste Wereldoorlog',false,{streng:true});
console.log(fouten?`✗ rangtest: ${fouten} fout(en)`:'rangtest: 0 fouten'); process.exit(fouten?1:0);
