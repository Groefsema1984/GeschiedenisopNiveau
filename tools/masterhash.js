// Maakt het GS_MASTER-blok voor src/master.js bij een nieuwe master-ontwikkelaarscode.
// Gebruik: node tools/masterhash.js "nieuwe code"   (zet daarna dezelfde code als MASTER_CODE in elke Apps Script)
const crypto=require('crypto');
const code=String(process.argv[2]||'').trim().toLowerCase();
if(code.length<12){ console.error('Geef een code van minstens 12 tekens, bijvoorbeeld vier woorden en een getal.'); process.exit(1) }
const zout=crypto.randomBytes(16).toString('hex'), rondes=310000;
const hash=crypto.pbkdf2Sync(code,Buffer.from(zout,'hex'),rondes,32,'sha256').toString('hex');
console.log(`const GS_MASTER = { zout:'${zout}', rondes:${rondes}, hash:'${hash}' };`);
