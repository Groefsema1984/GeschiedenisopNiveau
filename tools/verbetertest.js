// Op Niveau © 2026. Test verbetervraag (sab), keuring 16 (25-12):
// - na een foute verbetering staat het goede antwoord in de uitleg;
// - staat het foute stuk tussen [ ] in de foute zin, dan telt ook een goede woordgroep of de hele verbeterde zin goed,
//   en de foute zin zelf of een stuk zonder het goede antwoord niet; de [ ] zie je nooit in de vraag.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/verbetertest.js
// Andere poort: POORT=8799 node tools/verbetertest.js
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path');
const TOON=process.argv.includes('--toon');   /* --toon: elke zin met elk antwoord dat in de zin past, om met de hand te lezen */
const URL='http://127.0.0.1:'+(process.env.POORT||8765)+'/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const bron=fs.readFileSync(path.join(__dirname,'..','src','vraag.js'),'utf8');
ok(/Maar je \$\{sb\.vraag\?'antwoord':'verbetering'\} klopt nog niet\. \$\{goedTxt\}: <b>\$\{esc\(sb\.juist\)\}<\/b>\./.test(bron)&&/goedTxt=sb\.vraag\?'Het goede antwoord':'Een goede verbetering'/.test(bron),'na een foute verbetering staat het goede antwoord erbij (bij een eigen vraag: Het goede antwoord)');
/* keuring 16 batch J: het nakijken zelf moet sabZinGoed gebruiken, anders telt een goede woordgroep of hele zin in de app fout */
{ const blok=(bron.split("case 'sab': {").pop()||'').split('break;')[0];
  ok(/valGoed=[^;]*\|\|\s*sabZinGoed\(getypt,\s*sb\)/.test(blok)&&/goed=stapGoed&&valGoed/.test(blok),'het nakijken van de verbetervraag gebruikt sabZinGoed (woordgroep of hele zin telt goed in de app)') }
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1500);
  const r=await p.evaluate(TOON=>{
    const sb=sabMetStuk({fw:'Het idee met de [minste] stemmen won.',stappen:['We kozen samen.','Het idee met de [minste] stemmen won.'],fout:1,juist:'meeste',alt:['de meeste']});
    const vast={
      haakjesWeg:sb.fw==='Het idee met de minste stemmen won.'&&sb.stappen[1]==='Het idee met de minste stemmen won.',
      goed:['de meeste stemmen','meeste stemmen','Het idee met de meeste stemmen won.','idee met de meeste'].every(x=>sabZinGoed(x,sb)),
      fout:['de minste stemmen','Het idee met de minste stemmen won.','met de stemmen','idee met de','de meeste stemmen won niet','minste meeste'].every(x=>!sabZinGoed(x,sb)),
      zonder:!sabZinGoed('Het idee met de meeste stemmen won.',sabMetStuk({fw:'Het idee met de minste stemmen won.',juist:'meeste'})),
      dubbel:!sabZinGoed('de de meeste stemmen',sb)&&!sabZinGoed('Het idee met de de meeste stemmen won.',sb)&&
        (x=>sabZinGoed('De club heeft 150 leden.',x)&&sabZinGoed('150 leden',x)&&!sabZinGoed('150 leden leden',x)&&!sabZinGoed('De club heeft 150 leden leden.',x))(sabMetStuk({fw:'De club heeft [100] leden.',juist:'150',alt:['150 leden']})),
      /* keuring 16 batch J: {…} legt vast welke antwoorden in de zin passen; andere alts niet in de zin */
      inZin:(x=>x.fw==='De Kamer telt 100 leden.'&&sabZinGoed('De Kamer telt 150 leden.',x)&&sabZinGoed('De Kamer telt honderdvijftig leden.',x)&&!sabZinGoed('De Kamer telt 150 zetels leden.',x))(sabMetStuk({fw:'De Kamer telt [100]{150/honderdvijftig} leden.',juist:'150',alt:['150 zetels']}))&&
        (x=>!sabZinGoed('De Kamer telt 150 zetels leden.',x)&&sabZinGoed('De Kamer telt 150 leden.',x))(sabMetStuk({fw:'De Kamer telt [100] leden.',juist:'150',alt:['150 zetels']})),
      /* melding Economie 26-12: bij een vrije verbetering telt een ander getal niet goed */
      vrijGetal:(x=>vrijeVerbetering('een euro',x)&&vrijeVerbetering('1 euro',x)&&!vrijeVerbetering('2 euro',x)&&!vrijeVerbetering('twee euro',x)&&!vrijeVerbetering('een euro 2',x))({fw:'Het kost vijf euro.',juist:'een euro',vrij:true})&&
        (x=>vrijeVerbetering('in 1945 kwam de bevrijding',x)&&!vrijeVerbetering('in 1944 kwam de bevrijding',x))({fw:'In 1944 kwam de bevrijding.',juist:'in 1945',vrij:true}),
      /* keuring 16 (Digitaal): vals goed en vals fout bij getallen */
      getalRegel:(()=>{ const k=(g,j,sb)=>sabGetallenKloppen(g,j,sb), e={fw:'Het kost vijf euro.'};
        const goed=[k('1.000 euro','duizend euro',{fw:'Het kost 100 euro.'}),k('1000 euro','1.000 euro',{fw:'Het kost 100 euro.'}),k('2,5 euro','2,50 euro',{fw:'Het kost 3 euro.'}),
          k('1e klas','eerste klas',{fw:'Hij zat in de 2e klas.'}),k('In 1945 kwam de bevrijding na 5 jaar','in 1945',{fw:'In 1944 kwam de bevrijding na 5 jaar.'}),
          k('Er wonen 18 miljoen mensen','18',{fw:'Er wonen 17 miljoen mensen.',stuk:{fout:'17'}}),k('een euro','een euro',e),k('1 euro','een euro',e)];
        const fout=[k('een paar euro','een euro',e),k('een halve euro','een euro',e),k('een miljoen euro','een euro',e),k('2 euro','een euro',e),
          k('In 1945 kwam de bevrijding na 6 jaar','in 1945',{fw:'In 1944 kwam de bevrijding na 5 jaar.'}),k('Er wonen 17 miljoen mensen','18',{fw:'Er wonen 17 miljoen mensen.',stuk:{fout:'17'}})];
        /* Economie (thread 29): los "euro" bij "een euro" fout; 1.000 bij duizend ook via vrijeVerbetering; getallen uit de stappen mogen */
        const v=(g,sb)=>vrijeVerbetering(g,Object.assign({vrij:true},sb));
        goed.push(v('1.000 euro',{fw:'Het kost 100 euro.',juist:'duizend euro'}),v('4 min 3 is 1 euro',{fw:'Dat is 2 euro.',stappen:['Hij rekende 4 min 3.','Dat is 2 euro.'],juist:'1 euro'}),v('een euro',{fw:'Dat kost veel.',juist:'een euro'}));
        fout.push(v('euro',{fw:'Dat kost veel.',juist:'een euro'}),v('4 min 3 is 2 euro',{fw:'Dat is 2 euro.',stappen:['Hij rekende 4 min 3.','Dat is 2 euro.'],juist:'1 euro'}));
        return goed.every(Boolean)&&!fout.some(Boolean) })(),
      echtDubbel:(x=>sabZinGoed('Ik weet dat dat waar is.',x)&&!sabZinGoed('Ik weet dat waar is.',x))(sabMetStuk({fw:'Ik weet [wat] dat waar is.',juist:'dat'}))
    };
    const lds=(typeof LDS!=='undefined'?LDS:Object.values(LD)).map(l=>l.id||l.k).filter(id=>LD[id]&&typeof LD[id].sab==='function');
    const uit={vast,toon:[],n:0,metStuk:0,haakjes:[],zinNiet:[],fwGoed:[],dubbel:[]}; const gezien=new Set();
    for(const id of lds) for(let s=1;s<=30;s++){ let it; try{ it=maakItem(id,{seed:s*7919+3,trede:3,vorm:'sab'}) }catch(e){ continue }
      if(!it||!it.sab||typeof it.sab.fw!=='string'||gezien.has(it.sab.fw)) continue; gezien.add(it.sab.fw); uit.n++;
      const x=it.sab; if([x.fw].concat(x.stappen||[]).some(t=>/\[[^\]]+\]/.test(String(t)))) uit.haakjes.push(id);
      if(!x.stuk) continue; uit.metStuk++;
      const heel=x.fw.slice(0,x.stuk.voor.length)+x.juist+x.fw.slice(x.stuk.voor.length+x.stuk.fout.length);
      if(!sabZinGoed(heel,x)) uit.zinNiet.push(id+': '+heel);
      if(sabZinGoed(x.fw,x)) uit.fwGoed.push(id+': '+x.fw);
      /* een goed antwoord dat een woord van de zin herhaalt, mag niet met dat woord dubbel goed tellen */
      if(TOON) uit.toon.push(id+': '+x.stuk.inZin.map(g=>x.stuk.voor+g+x.fw.slice(x.stuk.voor.length+x.stuk.fout.length)).join(' | '));
      for(const g of x.stuk.inZin){ const w=sabWoorden(x.stuk.voor+' '+g+' '+x.fw.slice(x.stuk.voor.length+x.stuk.fout.length));
        const fwW=sabWoorden(x.fw), gW=sabWoorden(g), al=(L,y)=>L.some((z,m)=>m&&z===y&&L[m-1]===y); if(w.some((y,n)=>n&&y===w[n-1]&&!al(fwW,y)&&!al(gW,y))&&sabZinGoed(w.join(' '),x)) uit.dubbel.push(id+': '+w.join(' ')) } }
    return uit },TOON);
  ok(r.vast.haakjesWeg,'de [ ] verdwijnen uit de foute zin en uit de zinnen die het kind ziet');
  ok(r.vast.goed,'een goede woordgroep of de hele verbeterde zin telt goed');
  ok(r.vast.fout,'de foute zin, een stuk zonder het goede antwoord of iets erbij telt fout');
  ok(r.vast.zonder,'zonder [ ] alleen de lijst met goede antwoorden');
  if(TOON) r.toon.forEach(z=>console.log('  '+z));
  ok(r.vast.inZin,'met [stuk]{a/b} tellen alleen a en b in de zin; zonder {…} alleen het goede antwoord, andere alts alleen los');
  ok(r.vast.vrijGetal,'vrije verbetering: een ander getal telt fout (2 euro bij een euro), een euro / 1 euro / 1945 goed');
  ok(r.vast.getalRegel,'getallen: 1.000 = duizend, 2,5 = 2,50, 1e = eerste, getallen uit de rest van de opgave goed; een paar/halve/miljoen euro en los euro fout');
  ok(r.vast.echtDubbel,'een echt dubbel woord in de goede zin telt goed (Ik weet dat dat waar is.)');
  ok(r.vast.dubbel,'een woord dat al in de zin staat, telt niet dubbel goed (de de meeste, 150 leden leden)');
  console.log('  verbetervragen in dit vak: '+r.n+', met het foute stuk gemarkeerd: '+r.metStuk);
  ok(!r.haakjes.length,'geen [ ] zichtbaar in een verbetervraag'+(r.haakjes.length?' ('+r.haakjes.slice(0,3).join(', ')+')':''));
  ok(!r.zinNiet.length,'de hele verbeterde zin telt goed'+(r.zinNiet.length?' ('+r.zinNiet.slice(0,3).join(' | ')+')':''));
  ok(!r.dubbel.length,'geen vals goed door een dubbel woord'+(r.dubbel.length?' ('+r.dubbel.slice(0,3).join(' | ')+')':''));
  ok(!r.fwGoed.length,'de foute zin zelf telt nooit goed'+(r.fwGoed.length?' ('+r.fwGoed.slice(0,3).join(' | ')+')':''));
  ok(!errs.length,'geen paginafouten'+(errs.length?': '+errs[0]:''));
  await b.close(); process.exit(fouten?1:0);
})();
