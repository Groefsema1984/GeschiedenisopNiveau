// Melding altijd anoniem (2-1-2027, kwaliteitscontrole 31 expert-ict:4, privacy 19): ook een gekoppeld kind meldt
// "Klopt deze vraag niet?" via het anonieme pad (teller), nooit als event bij de voortgang van het kind.
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../src/kwaliteit.js', 'utf8');
let fout = 0; const ok = (v, t) => { if (v) console.log('✓ ' + t); else { fout++; console.error('✗ ' + t); } };
ok(!/t\s*:\s*'melding'/.test(src), "kwaliteit.js stuurt geen event t:'melding' meer");
const gestuurd = [], events = [];
const c = { console, JSON, Object, Array, String, Math, Date, Promise, Set, Map, RegExp,
  localStorage: { getItem: () => null, setItem() {} },
  document: { querySelector: s => s === 'input[name="meldReden"]:checked' ? { value: 'antwoord' } : null, getElementById: () => null },
  $: () => null, fetch: () => Promise.resolve({ ok: true, json: () => ({}) }),
  GEZIN: { url: 'https://x.supabase.co' }, GEZIN_APP: 'rekenen',
  S: { id: 'kind-1', demo: false }, demoModus: false, serverModus: () => true,
  vraagCode: () => 'vq:abc', sjKey: (l, v) => l + '|' + v, event: e => events.push(e) };
vm.createContext(c);
vm.runInContext(src + '\n;this.meldStuur=meldStuur;this.zetMeld=x=>{MELD=x};meldAnoniem=m=>__gestuurd.push(m);', Object.assign(c, { __gestuurd: gestuurd }));
c.zetMeld({ it: { ld: 'V4.x', vorm: 'mc', niv: 4, vraag: '7 x 8 =', opties: [{ t: '54' }, { t: '56' }] }, res: { goed: false, juist: '56', gegeven: '54' } });
c.meldStuur();
ok(gestuurd.length === 1 && gestuurd[0].reden === 'antwoord' && gestuurd[0].juist === '56', 'gekoppeld kind: melding gaat anoniem, met het goede antwoord');
ok(!('gegeven' in gestuurd[0]) && !('goed' in gestuurd[0]) && !('id' in gestuurd[0]), 'geen gegeven antwoord, goed/fout of kindnummer in de melding');
ok(!events.some(e => e && e.t === 'melding'), 'niets bij de voortgang van het kind');
console.log(fout ? `Melding anoniem: ${fout} fout` : 'Melding altijd anoniem: goed');
process.exit(fout ? 1 : 0);
