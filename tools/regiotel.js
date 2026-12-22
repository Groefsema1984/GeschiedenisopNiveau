// Hulp voor src/build.py: geeft per regiocanon het aantal uitgewerkte vensters en de korte naam (g5-regio.js + de g6-bestanden).
const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);
vm.runInContext(process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8')).join('\n')+';globalThis.T=Object.fromEntries(REGIOS.filter(r=>r.uitgewerkt.length).map(r=>[r.id,[r.uitgewerkt.length,r.kort||""]]))',c);
process.stdout.write(JSON.stringify(c.T));
