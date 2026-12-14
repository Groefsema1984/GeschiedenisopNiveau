// Drie vaste lanceerchecks (thread 20, 14-12-2026, na drie fouten die Sander zelf vond en geen test zag).
// Gebruik: repo serveren (python3 -m http.server 8765), dan: node lanceercheck.js [poort] [pad]
//   pad = map van de app op de server, standaard '/' (Begrijpend Lezen: '/begrijpend-lezen/').
// 1. Donkere telefoon: met colorScheme 'dark' blijft de achtergrond licht en de tekst donker (geen onleesbare vakken).
// 2. Nieuw kind: bij het openen vraagt de app nooit om een naam (anoniem door ontwerp). Ook niet bij ?test=1.
// 3. Koppellink twee keer openen: de app toont een nette melding en loopt niet vast (server zegt "al gebruikt").
//    De server zelf (geen rem bij een gebruikte code) wordt getest in RekenenopNiveau platform/tests/democodetest.mjs.
const { chromium } = require('playwright');
const poort = process.argv[2] || 8765, pad = process.argv[3] || '/';
const URL = `http://127.0.0.1:${poort}${pad}`;
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++ };
const lum = rgb => { const m = String(rgb).match(/\d+(\.\d+)?/g); if (!m) return 1; const [r, g, b, a] = m.map(Number); if (a === 0) return null; return (0.299 * r + 0.587 * g + 0.114 * b) / 255 };
(async () => {
  const b = await chromium.launch(); const fouten = [];
  const ctx = async o => { const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, o || {}));
    await c.route(u => !u.href.startsWith(`http://127.0.0.1:${poort}`), r => r.abort()); return c };
  // 1. donkere telefoon
  { const c = await ctx({ colorScheme: 'dark' }); const p = await c.newPage(); p.on('pageerror', e => fouten.push(e.message));
    for (const q of ['?schil=0', '?schil=0#inloggen']) {
      await p.goto(URL + q); await p.waitForTimeout(1200);
      const r = await p.evaluate(lumSrc => { const lum = eval(lumSrc); const bg = el => { for (let e = el; e; e = e.parentElement) { const st = getComputedStyle(e); if (st.backgroundImage && st.backgroundImage !== 'none') return null; const c = st.backgroundColor; const l = lum(c); if (l !== null && !/rgba\(0, 0, 0, 0\)/.test(c)) return l } return 1 };
        const slecht = []; for (const e of document.querySelectorAll('main *, #app *, body > div *')) { if (!e.offsetParent || !e.childNodes.length) continue; const tekst = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 2 && /[A-Za-zÀ-ÿ]/.test(n.textContent)); if (!tekst) continue;
          const kleur = lum(getComputedStyle(e).color), achter = bg(e); if (kleur !== null && achter !== null && Math.abs(kleur - achter) < 0.25) slecht.push((e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 30)) }
        return { body: bg(document.body) ?? 1, slecht: slecht.slice(0, 3), n: slecht.length } }, lum.toString());
      ok(r.body > 0.6, `donkere telefoon ${q}: achtergrond blijft licht (${r.body.toFixed(2)})`);
      ok(r.n === 0, `donkere telefoon ${q}: alle tekst leesbaar` + (r.n ? ` (${r.n} slecht, bijv. ${r.slecht.join(' | ')})` : ''));
    } await c.close() }
  // 2. nieuw kind: nooit een naamvraag
  for (const q of ['?schil=0', '?test=1', '?schil=1']) { const c = await ctx(); const p = await c.newPage(); p.on('pageerror', e => fouten.push(e.message));
    await p.goto(URL + q); await p.waitForTimeout(1200);
    for (const knop of ['Probeer', 'Start', 'Begin', 'Instaptoets']) { const k = p.locator(`button:has-text("${knop}")`).first(); if (await k.isVisible().catch(() => false)) { await k.click().catch(() => {}); await p.waitForTimeout(500); break } }
    const naam = await p.evaluate(() => { const zicht = e => !!e.offsetParent;
      const velden = [...document.querySelectorAll('input[type=text],input:not([type])')].filter(zicht);
      return velden.some(v => /naam|heet/i.test((v.id || '') + (v.name || '') + (v.placeholder || '') + (v.getAttribute('aria-label') || '') + ((v.labels && v.labels[0] && v.labels[0].textContent) || '') + (v.previousElementSibling ? v.previousElementSibling.textContent : ''))) || /Hoe heet (je|jij)/i.test(document.body.innerText) });
    ok(!naam, `nieuw kind ${q}: geen naamvraag`); await c.close() }
  // 3. koppellink twee keer: server meldt "al gebruikt"; de app toont dat netjes
  { const c = await ctx(); await c.unroute(u => true).catch(() => {});
    await c.route(u => !u.href.startsWith(`http://127.0.0.1:${poort}`), r => /supabase|functions\/v1/.test(r.request().url()) ? r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, fout: 'Deze koppelcode is al gebruikt. Maak in het ouderportaal een nieuwe koppellink.' }) }) : r.abort());
    const p = await c.newPage(); p.on('pageerror', e => fouten.push(e.message));
    await p.goto(URL + '?koppel=ABCD-EFGH'); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => document.body.innerText);
    ok(/al gebruikt|nieuwe koppel|klopt niet|verlopen|koppelcode/i.test(t) && !/Te veel pogingen/.test(t), 'koppellink al gebruikt: nette melding, geen rem');
    await c.close() }
  ok(!fouten.length, 'geen JavaScript-fouten' + (fouten.length ? ': ' + fouten[0] : ''));
  console.log(f ? f + ' fout(en)' : 'Alle lanceerchecks geslaagd'); await b.close(); process.exit(f ? 1 : 0);
})();
