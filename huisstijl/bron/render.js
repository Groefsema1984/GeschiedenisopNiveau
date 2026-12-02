const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const K=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage();
const shot=async(html,w,h,out,transp=true)=>{await p.setViewportSize({width:w,height:h});await p.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);await p.waitForTimeout(150);await p.screenshot({path:out,omitBackground:transp,clip:{x:0,y:0,width:w,height:h}});};
const FONT='<style>@font-face{font-family:Montserrat;font-weight:600 800;src:url(data:font/woff2;base64,'+fs.readFileSync(path.join(K,'fonts/montserrat-latin.woff2')).toString('base64')+')}</style>';
const f=n=>'data:image/svg+xml;base64,'+fs.readFileSync(path.join(K,'logo',n)).toString('base64');
for(const s of [16,32,48,192,512]) await shot(`<img src="${f('icoon.svg')}" width=${s} height=${s} style="display:block">`,s,s,`${K}/logo/png/icoon-${s}.png`);
for(const s of [180,1024]) await shot(`<img src="${f('icoon-vierkant.svg')}" width=${s} height=${s} style="display:block">`,s,s,`${K}/logo/png/icoon-vierkant-${s}.png`,false);
for(const s of [192,512]) await shot(`<img src="${f('icoon-maskable.svg')}" width=${s} height=${s} style="display:block">`,s,s,`${K}/logo/png/icoon-maskable-${s}.png`,false);
for(const n of fs.readdirSync(K+'/logo').filter(n=>n.startsWith('woordmerk-'))){const svg=fs.readFileSync(K+'/logo/'+n,'utf8');const W=+svg.match(/width="(\d+)"/)[1];
 await p.setViewportSize({width:W,height:64});await p.setContent(`<html><body style="margin:0;background:transparent"><img src="${f(n)}" style="display:block"></body></html>`);await p.waitForTimeout(100);
 const pg=await b.newPage({deviceScaleFactor:4,viewport:{width:W,height:64}});await pg.setContent(`<html><body style="margin:0;background:transparent"><img src="${f(n)}" style="display:block"></body></html>`);await pg.waitForTimeout(150);await pg.screenshot({path:`${K}/logo/png/${n.replace('.svg','.png')}`,omitBackground:true});await pg.close();}
// og-afbeeldingen 1200x630
const vakken={rekenen:'Rekenen oefenen op het niveau van je kind',taal:'Lezen, spelling en woordenschat op niveau',engels:'Engels oefenen van groep 5 tot de brugklas',topo:'Nederland, Europa en de wereld leren kennen',geschiedenis:'De tijdvakken en de canon van Nederland',woordjes:'Woordjes leren met slim herhalen',algemeen:'Oefenen op het niveau van ieder kind'};
for(const [v,zin] of Object.entries(vakken)){
 await shot(FONT+`<div style="width:1200px;height:630px;position:relative;overflow:hidden;font-family:Montserrat,sans-serif;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(120deg,#0C1D48,#16307A);background-size:60px 60px,60px 60px,auto">
 <img src="${f('golfpijl.svg')}" style="position:absolute;right:-30px;bottom:-20px;width:640px">
 <img src="${f('woordmerk-'+v+'-licht.svg')}" style="position:absolute;left:80px;top:90px;height:120px">
 <div style="position:absolute;left:84px;top:280px;width:560px;color:#fff;font-weight:800;font-size:54px;line-height:1.12">${zin}</div>
 <div style="position:absolute;left:84px;bottom:70px;color:#C9D2EA;font-size:26px;font-weight:700">7 dagen gratis proberen</div></div>`,1200,630,`${K}/logo/png/og-${v}.png`,false);await p.waitForTimeout(300);}
await b.close();})();
