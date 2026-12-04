// © 2026 Op Niveau. Test van 'Als app gebruiken': manifest, iconen en de installatie-uitleg per apparaat.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/installtest.js
const {chromium}=require('playwright'); const fs=require('fs');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const m=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
ok(m.id&&m.start_url&&m.display==='standalone','manifest: id, start_url en standalone');
for(const i of [...m.icons,...(m.screenshots||[])]) ok(fs.existsSync(i.src),'bestand bestaat: '+i.src);
ok(m.icons.some(i=>i.purpose==='maskable'&&i.sizes==='512x512')&&m.icons.some(i=>i.purpose==='any'&&i.sizes==='512x512'),'manifest: los icoon voor any en maskable (512)');
const sw=fs.readFileSync('sw.js','utf8'); ok(m.icons.every(i=>sw.includes("'./"+i.src+"'")),'service worker bewaart alle iconen offline');
const IPAD='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const CB='Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
(async()=>{
  const b=await chromium.launch(); const errs=[];
  const open=async(ua,touch,hash='#installeren',init)=>{ const c=await b.newContext({viewport:{width:820,height:1180},userAgent:ua}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
    await c.route(/script\.google\.com|unsplash/,r=>r.abort()); if(touch) await p.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})); if(init) await p.addInitScript(init);
    await p.goto(URL+hash); await p.waitForTimeout(700); return [c,p] };
  let [c,p]=await open(IPAD,true); let t=await p.locator('#app').innerText();
  ok(/Als app gebruiken/.test(t)&&/iPad of iPhone \(Safari\)/.test(t.split('Ander apparaat')[0])&&/Zet op beginscherm/.test(t),'iPad (Safari) krijgt eerst de stappen voor Zet op beginscherm');
  ok(/eigen geheugen/.test(t),'iPad: uitleg dat je in de app opnieuw inlogt'); await c.close();
  [c,p]=await open(CB,false); t=await p.locator('#app').innerText();
  ok(/^[\s\S]*Chromebook[\s\S]*Ander apparaat/.test(t)&&/Pagina installeren|App installeren/.test(t),'Chromebook krijgt eerst de Chromebook-stappen'); await c.close();
  [c,p]=await open(IPAD,true,''); ok(await p.locator('text=als app').count()===1,'welkomstscherm heeft de link naar de uitleg'); await c.close();
  [c,p]=await open(IPAD,true,'',()=>Object.defineProperty(navigator,'standalone',{get:()=>true})); ok(await p.locator('text=als app').count()===0,'al geïnstalleerd: geen link'); await c.close();
  const pl=await b.newContext(); const pp=await pl.newPage(); await pl.route(/script\.google\.com|unsplash/,r=>r.abort());
  await pp.goto(URL+'?bron=play'); await pp.waitForTimeout(500); ok(await pp.evaluate(()=>inStoreApp()),'gestart vanuit Google Play (?bron=play): inStoreApp() is waar');
  await pp.goto(URL+'?bron=web'); await pp.waitForTimeout(500); ok(!(await pp.evaluate(()=>inStoreApp())),'?bron=web zet het terug');
  // snelheid en offline: app-code in een los bestand met de bouwcode in de naam, door de service worker bewaard
  const html=fs.readFileSync('index.html','utf8'); const js=(html.match(/src="(app\.[0-9a-f]{10}\.js)"/)||[])[1];
  ok(js&&fs.existsSync(js)&&html.length<120000,'index.html is klein ('+Math.round(html.length/1000)+' kB) en laadt '+js);
  ok(fs.readdirSync('.').filter(x=>/^app\.[0-9a-f]{10}\.js$/.test(x)).length===1,'precies één app-bestand in de map (oude versies opgeruimd)');
  const oc=await b.newContext(); const op=await oc.newPage(); op.on('pageerror',e=>errs.push('offline: '+e.message)); await oc.route(/script\.google\.com|unsplash/,r=>r.abort());
  await op.goto(URL); // Zelf peilen met evaluate: waitForFunction draait in Playwright 1.49 (CI) globalThis.eval in de pagina, en onze CSP verbiedt eval.
  for(let t=0;t<50&&!(await op.evaluate(()=>!!(navigator.serviceWorker&&navigator.serviceWorker.controller)));t++) await op.waitForTimeout(200);
  await op.waitForTimeout(1500); await oc.setOffline(true); await op.reload(); await op.waitForTimeout(800);
  ok((await op.locator('#app').innerText()).length>50&&await op.evaluate(()=>typeof BOUW==='string'&&BOUW.length===10),'zonder internet start de app uit de bewaarde versie');
  await oc.close();
  ok(errs.length===0,'geen fouten in de pagina '+errs.join(' | '));
  await b.close(); console.log(fouten?fouten+' fout(en)':'alles goed'); process.exit(fouten?1:0);
})();
