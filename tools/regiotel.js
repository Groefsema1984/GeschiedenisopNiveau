// Hulp voor src/build.py: telt per regiocanon het aantal uitgewerkte vensters (g5-regio.js + de g6-bestanden).
const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);
vm.runInContext(process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8')).join('\n')+';globalThis.T=Object.fromEntries(REGIOS.filter(r=>r.uitgewerkt.length).map(r=>[r.id,r.uitgewerkt.length]))',c);
process.stdout.write(JSON.stringify(c.T));
