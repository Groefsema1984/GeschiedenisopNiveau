#!/usr/bin/env node
// Documentatie (.md) hoort niet op de site: oude teksten (bijv. over een Google Sheet met namen) botsen met "anoniem door ontwerp".
// _config.yml sluit alle .md uit voor GitHub Pages. Deze controle bewaakt dat, en dat geen .md op de site komt via een andere weg.
const fs=require('fs'), path=require('path'); const w=path.resolve(__dirname,'..');
const cfg=fs.existsSync(path.join(w,'_config.yml'))?fs.readFileSync(path.join(w,'_config.yml'),'utf8'):'';
const fout=[];
if(!/^exclude:/m.test(cfg)||!cfg.includes('"*.md"')||!cfg.includes('"**/*.md"')) fout.push('_config.yml moet "*.md" en "**/*.md" uitsluiten (exclude)');
if(fs.existsSync(path.join(w,'.nojekyll'))) fout.push('.nojekyll staat er: dan geldt _config.yml niet en komen alle .md-bestanden online');
if(fout.length){ console.log('✗ '+fout.join('\n✗ ')); process.exit(1) }
console.log('✓ mdcheck: .md-bestanden staan niet op de site');
