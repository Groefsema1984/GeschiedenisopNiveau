// Voorlezen als stem.op-niveau.nl of stem2.op-niveau.nl niet laadt (keuring 16, 1-1-2027): dan dezelfde opname van Supabase
// (veld reserve van de server). Lukt ook dat niet, dan stil met een melding. Nooit de computerstem (vaste regel Sander).
// Gebruik: POORT=8765 node tools/stemreservetest.js (met de app op http://127.0.0.1:POORT/)
const { chromium } = require('playwright');
let fouten = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fouten++; };
function wav(ms = 200) { const n = Math.round(8000 * ms / 1000), b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); b.fill(128, 44); return b; }
const GELUID = wav(), RES = 'https://pgdnappzbdlukhtjpkhk.supabase.co/storage/v1/object/public/stem/nl/';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  async function proef(naam, { reserveWerkt, vluchtig }) {
    const p = await b.newPage(), gevraagd = [], verstuurd = [];
    await p.route('**/functions/v1/stem', async r => { const d = JSON.parse(r.request().postData() || '{}'); verstuurd.push(d);
      if (d.actie) return r.fulfill({ json: { ok: true } });
      if (d.vluchtig) return r.fulfill({ json: { ok: true, audio: 'data:audio/wav;base64,' + GELUID.toString('base64') } });
      if (d.gh !== 1) return r.fulfill({ json: { ok: true, url: RES + 'zonder-gh.mp3' } });   // zonder gh:1 nooit de stemsite
      const k = (d.t.length % 2 ? '1' : '9') + 'a'.repeat(31);
      r.fulfill({ json: { ok: true, url: 'https://stem' + (k[0] === '1' ? '' : '2') + '.op-niveau.nl/nl/' + k + '.mp3', reserve: RES + k + '.mp3' } }); });
    await p.route(/https:\/\/stem2?\.op-niveau\.nl\//, r => { gevraagd.push('stem'); r.abort('connectionrefused'); });
    await p.route(RES + '**', r => { gevraagd.push('reserve'); reserveWerkt ? r.fulfill({ body: GELUID, contentType: 'audio/wav' }) : r.fulfill({ status: 404, body: '' }); });
    await p.addInitScript(() => { window.__computerstem = 0; try { const s = window.speechSynthesis; if (s) s.speak = () => { window.__computerstem++; }; } catch (e) { } });
    await p.goto(`http://127.0.0.1:${process.env.POORT || 8765}/`, { waitUntil: 'load' });
    const r = await p.evaluate(async v => {
      const zin = 'Dit is een zin om voor te lezen.';
      if (v) { if (typeof spreekVluchtig !== 'function') return { geen: true }; spreekVluchtig('my own school word'); }
      else if (typeof aoedeLees === 'function') aoedeLees([{ taal: 'nl', t: zin }], {}); else speelStukken([{ taal: 'nl', t: zin }]);
      const bezig = () => (typeof AOEDE !== 'undefined' && AOEDE.bezig) || (typeof STEM !== 'undefined' && STEM.bezig);
      const t0 = Date.now(); await new Promise(k => setTimeout(k, 300)); while (bezig() && Date.now() - t0 < 20000) await new Promise(k => setTimeout(k, 100));
      return { klaar: !bezig(), melding: [...document.querySelectorAll('.melding')].map(x => x.textContent).join(' '), computerstem: window.__computerstem };
    }, !!vluchtig);
    await p.close();
    return Object.assign(r, { gevraagd, verstuurd });
  }
  const a = await proef('reserve', { reserveWerkt: true });
  ok(a.verstuurd.some(x => x.gh === 1), 'de app zegt de server dat hij de reserve aankan (gh: 1)');
  ok(a.klaar && a.gevraagd.includes('stem') && a.gevraagd.includes('reserve') && !a.melding && a.computerstem === 0, 'stemsite laadt niet: dezelfde opname van Supabase (reserve), geen computerstem');
  const c = await proef('niets', { reserveWerkt: false });
  ok(c.klaar && c.gevraagd.includes('reserve') && /lukt nu even niet/.test(c.melding) && c.computerstem === 0, 'stemsite en reserve laden niet: stil met een melding, geen computerstem');
  const v = await proef('vluchtig', { reserveWerkt: true, vluchtig: true });
  if (v.geen) console.log('- geen zelf ingevulde tekst in dit vak (spreekVluchtig bestaat niet)');
  else ok(v.klaar && v.verstuurd.some(x => x.vluchtig === true) && !v.gevraagd.length && v.computerstem === 0, 'eigen woordjes: vluchtig naar de server, opname als data-url, niets van stem of Supabase');
  await b.close();
  console.log(fouten ? fouten + ' fout(en)' : 'Stem-reserve: goed');
  process.exit(fouten ? 1 : 0);
})();
