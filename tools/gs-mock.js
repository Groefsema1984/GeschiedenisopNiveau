// Geschiedenis op Niveau © 2026 Op Niveau. Nagebootste Google Sheet + Apps Script in het geheugen, om server/Code.gs zonder Google te testen.
// Gebruikt door tools/servertest.js.
const fs=require('fs'), vm=require('vm'), path=require('path');
function blad(naam){ const rijen=[]; let verborgen=false;
  const cel=(r,c)=>{ while(rijen.length<r) rijen.push([]); const x=rijen[r-1]; return x[c-1]===undefined?'':x[c-1] };
  const zet=(r,c,v)=>{ while(rijen.length<r) rijen.push([]); rijen[r-1][c-1]=v };
  const b={ naam, rijen,
    getName:()=>naam, getLastRow:()=>{ for(let i=rijen.length;i>0;i--) if(rijen[i-1].some(v=>v!==''&&v!==undefined)) return i; return 0 },
    getLastColumn:()=>Math.max(0,...rijen.map(r=>r.length)),
    getRange:(r,c,nr=1,nc=1)=>{ if(typeof r==='string') return {setFontColor(){return this},setBackground(){return this}};
      const R={ getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>cel(r+i,c+j))),
        getValue:()=>cel(r,c), setValue:v=>{zet(r,c,v);return R},
        setValues:v=>{ if(v.length!==nr||v[0].length!==nc) throw new Error('setValues: verkeerde afmeting in '+naam); v.forEach((x,i)=>x.forEach((y,j)=>zet(r+i,c+j,y))); return R },
        clearContent:()=>{ for(let i=0;i<nr;i++) for(let j=0;j<nc;j++) zet(r+i,c+j,''); return R },
        setFontWeight:()=>R, setBackground:()=>R, setFontColor:()=>R };
      return R },
    appendRow:x=>{ const n=b.getLastRow(); rijen.length=n; rijen.push(x.slice()) },
    deleteRow:r=>rijen.splice(r-1,1), deleteRows:(r,n)=>rijen.splice(r-1,n),
    setFrozenRows(){}, hideSheet(){verborgen=true}, protect:()=>({setDescription(){return this},removeEditors(){},getEditors:()=>[],canDomainEdit:()=>false}),
    setConditionalFormatRules(){} };
  return b }
function maakServer(bestand=path.join(__dirname,'..','server','Code.gs')){   // bestand: ook bruikbaar voor server/Code.gs
const bladen={};
const ss={ getSheetByName:n=>bladen[n]||null, insertSheet:n=>(bladen[n]=blad(n)), getSheets:()=>Object.values(bladen), deleteSheet(){} };
const props={}; const cache={};
const ctx={ console, JSON, Math, Date, Number, String, Object, Array, isFinite,
  SpreadsheetApp:{ getActiveSpreadsheet:()=>ss, newConditionalFormatRule:()=>{ const o={whenNumberGreaterThanOrEqualTo:()=>o,whenNumberLessThan:()=>o,setBackground:()=>o,setRanges:()=>o,build:()=>({})}; return o } },
  PropertiesService:{ getScriptProperties:()=>({ getProperty:k=>props[k]===undefined?null:props[k], setProperty:(k,v)=>{props[k]=String(v)} }) },
  CacheService:{ getScriptCache:()=>({ get:k=>cache[k]||null, put:(k,v)=>{cache[k]=v}, getAll:ks=>{const o={};ks.forEach(k=>{if(cache[k])o[k]=cache[k]});return o}, putAll:o=>Object.assign(cache,o), removeAll(){} }) },
  LockService:{ getScriptLock:()=>({tryLock:()=>true,waitLock(){},releaseLock(){}}), getDocumentLock:()=>({tryLock:()=>true,releaseLock(){}}) },
  Utilities:{ sleep(){}, getUuid:()=>require('crypto').randomUUID() }, Logger:{ log:m=>console.log('  log:',m) },
  ContentService:{ createTextOutput:t=>({ t, setMimeType(){ return JSON.parse(t) } }), MimeType:{JSON:1} }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(bestand,'utf8'),ctx);
return {ctx,bladen,props,cache,post:o=>ctx.doPost({postData:{contents:JSON.stringify(o)}})};
}
module.exports={maakServer};
