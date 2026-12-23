// Op Niveau © 2026. Emojicheck (rapport grote ronde 22-12, ICT 3.7): emoji uit Unicode-emojiversie 12.0 en nieuwer
// verschijnen op oudere iPads (iOS lager dan 13.2; keuring 16: 12.0 pas vanaf iOS 13.2) en op Windows 10 als een leeg vakje of als twee losse plaatjes.
// Is zo'n emoji het plaatje van een vraag, dan kan het kind de vraag niet beantwoorden. Dit script zoekt ze in src/ en
// in de html-bestanden. Vervang ze door een oudere emoji of door een eigen SVG.
// Lijst afgeleid van unicode-emoji-json 0.9.0 (MIT), emoji_version >= 12.0 (dus alleen emoji t/m versie 11 mag). In alle vakken hetzelfde.
// Draai: node tools/emojicheck.js [--max N] [--lijst]   (--max: zoveel vondsten mag nog, de lat mag alleen omlaag)
const fs = require('fs'), path = require('path');
const NIEUW = {
  '12.0': '🥱 🤎 🤍 🤏 🦾 🦿 🦻 🧏 🧏‍♂️ 🧏‍♀️ 🧍 🧍‍♂️ 🧍‍♀️ 🧎 🧎‍♂️ 🧎‍♀️ 👨‍🦯 👩‍🦯 👨‍🦼 👩‍🦼 👨‍🦽 👩‍🦽 🧑‍🤝‍🧑 🦧 🦮 🐕‍🦺 🦥 🦦 🦨 🦩 🦪 🧄 🧅 🧇 🧆 🧈 🧃 🧉 🧊 🛕 🦽 🦼 🛺 🪂 🪐 🤿 🪀 🪁 🦺 🥻 🩱 🩲 🩳 🩰 🪕 🪔 🪓 🦯 🩸 🩹 🩺 🪑 🪒 🟠 🟡 🟢 🟣 🟤 🟥 🟧 🟨 🟩 🟦 🟪 🟫 🧏‍♂ 🧏‍♀ 🧍‍♂ 🧍‍♀ 🧎‍♂ 🧎‍♀',
  '12.1': '🧑‍🦰 🧑‍🦱 🧑‍🦳 🧑‍🦲 🧑‍⚕️ 🧑‍🎓 🧑‍🏫 🧑‍⚖️ 🧑‍🌾 🧑‍🍳 🧑‍🔧 🧑‍🏭 🧑‍💼 🧑‍🔬 🧑‍💻 🧑‍🎤 🧑‍🎨 🧑‍✈️ 🧑‍🚀 🧑‍🚒 🧑‍🦯 🧑‍🦼 🧑‍🦽 🧑‍⚕ 🧑‍⚖ 🧑‍✈',
  '13.0': '🏳️‍⚧️ 🤵‍♂️ 🤵‍♀️ 👰‍♂️ 👰‍♀️ 👩‍🍼 👨‍🍼 🧑‍🍼 🧑‍🎄 🐻‍❄️ 🤵‍♂ 🤵‍♀ 👰‍♂ 👰‍♀ 🐈‍⬛ 🐻‍❄ 🏳‍⚧ 🥲 🥸 🤌 🫀 🫁 🥷 🫂 🦬 🦣 🦫 🦤 🪶 🦭 🪲 🪳 🪰 🪱 🪴 🫐 🫒 🫑 🫓 🫔 🫕 🫖 🧋 🪨 🪵 🛖 🛻 🛼 🪄 🪅 🪆 🪡 🪢 🩴 🪖 🪗 🪘 🪙 🪃 🪚 🪛 🪝 🪜 🛗 🪞 🪟 🪠 🪤 🪣 🪥 🪦 🪧 ⚧️ ⚧',
  '13.1': '😶‍🌫️ 😶‍🌫 😮‍💨 😵‍💫 ❤️‍🔥 ❤️‍🩹 🧔‍♂️ 🧔‍♀️ ❤‍🔥 ❤‍🩹 🧔‍♂ 🧔‍♀',
  '14.0': '🫠 🫢 🫣 🫡 🫥 🫤 🥹 🫱 🫲 🫳 🫴 🫰 🫵 🫶 🫦 🫅 🫃 🫄 🧌 🪸 🪷 🪹 🪺 🫘 🫗 🫙 🛝 🛞 🛟 🪩 🪫 🩼 🩻 🫧 🪬 🪪 🟰',
  '15.0': '🐦‍⬛ 🫨 🩷 🩵 🩶 🫷 🫸 🫎 🫏 🪽 🪿 🪼 🪻 🫚 🫛 🪭 🪮 🪇 🪈 🪯 🛜',
  '15.1': '🧑‍🧑‍🧒‍🧒 🚶‍♀️‍➡️ 🚶‍♂️‍➡️ 🧎‍♀️‍➡️ 🧎‍♂️‍➡️ 🧑‍🦯‍➡️ 👨‍🦯‍➡️ 👩‍🦯‍➡️ 🧑‍🦼‍➡️ 👨‍🦼‍➡️ 👩‍🦼‍➡️ 🧑‍🦽‍➡️ 👨‍🦽‍➡️ 👩‍🦽‍➡️ 🏃‍♀️‍➡️ 🏃‍♂️‍➡️ 🧑‍🧑‍🧒 🧑‍🧒‍🧒 🧑‍🦯‍➡ 👨‍🦯‍➡ 👩‍🦯‍➡ 🧑‍🦼‍➡ 👨‍🦼‍➡ 👩‍🦼‍➡ 🧑‍🦽‍➡ 👨‍🦽‍➡ 👩‍🦽‍➡ 🚶‍♀‍➡ 🚶‍♂‍➡ 🧎‍♀‍➡ 🧎‍♂‍➡ 🏃‍♀‍➡ 🏃‍♂‍➡ 🙂‍↔️ 🙂‍↕️ 🚶‍➡️ 🧎‍➡️ 🏃‍➡️ 🧑‍🧒 🐦‍🔥 🍋‍🟩 🍄‍🟫 ⛓️‍💥 🙂‍↔ 🙂‍↕ 🚶‍➡ 🧎‍➡ 🏃‍➡ ⛓‍💥',
  '16.0': '🇨🇶 🫩 🫆 🪾 🫜 🪉 🪏 🫟',
  '17.0': '🧑‍🩰 🫪 🫯 🫈 🫍 🛘 🪊 🪎',
};
const emoji = Object.entries(NIEUW).flatMap(([v, l]) => l.split(' ').filter(Boolean).map(e => [e, v])).sort((a, b) => b[0].length - a[0].length);
const root = path.join(__dirname, '..'), args = process.argv.slice(2);
const OVERSLAAN = /node_modules|\.git|vendor|tools[\\/]taalcheck|(^|[\\/])app\.[0-9a-f]{10}\.js$|\.min\.js$/;
const bestanden = [];
(function loop(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name), rel = path.relative(root, p);
  if (OVERSLAAN.test(rel)) continue; if (f.isDirectory()) { if (rel === 'src' || rel.startsWith('src') || !rel.includes(path.sep)) loop(p) }
  else if ((rel.startsWith('src') && /\.(js|json)$/.test(f.name)) || /\.html$/.test(f.name)) bestanden.push(p) } })(root);
const vond = [];
for (const b of bestanden) { let t = fs.readFileSync(b, 'utf8'); t.split('\n').forEach((regel, i) => {
  let r = regel; for (const [e, v] of emoji) if (r.includes(e)) { const n = r.split(e).length - 1; for (let k = 0; k < n; k++) vond.push({ b: path.relative(root, b), r: i + 1, e, v }); r = r.split(e).join(' ') } }) }   // per teken tellen, niet per regel
const per = {}; vond.forEach(x => { per[x.e] = (per[x.e] || 0) + 1 });
console.log(`emojicheck: ${vond.length} emoji uit versie 12.0 of nieuwer in ${bestanden.length} bestanden` + (vond.length ? ': ' + Object.entries(per).sort((a, b) => b[1] - a[1]).map(([e, n]) => `${e} ${n}×`).join(', ') : ''));
if (args.includes('--lijst')) vond.forEach(x => console.log(`  ${x.b}:${x.r}  ${x.e} (emoji ${x.v})`));
const i = args.indexOf('--max'), max = i >= 0 ? +args[i + 1] : 0;
if (vond.length > max) { console.log(`✗ ${vond.length} nieuwe emoji, toegestaan ${max}. Vervang ze door een oudere emoji of een eigen SVG (node tools/emojicheck.js --lijst).`); process.exit(1) }
console.log('✓ geen emoji boven de lat');
