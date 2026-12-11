// ===== Voor ouders: oefentijd per dag (deze week of deze maand) en de groeilijn van het niveau =====
// Alles komt uit wat al op het apparaat staat (S.dag, S.plaatsing, S.diplomas, S.gr); er wordt niets nieuws verzameld.
let OG_MODUS = 'week';
const ogGroeiNu = () => typeof groeiNu === 'function' ? groeiNu() : (S && S.niv ? Math.round((S.niv - 1 + nivB(S.niv) / 100) * 100) / 100 : 0);
const ogSleutel = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function ogDagen(n) {
  const nu = new Date(), l = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - i); l.push({ d, m: Math.round(((S.dag || {})[ogSleutel(d)] || 0) / 60) }); }
  return l;
}
function ogStaafjes(modus) {
  const n = modus === 'maand' ? 30 : 7, l = ogDagen(n), max = Math.max(15, ...l.map(x => x.m));
  const B = n > 7 ? 10 : 34, G = n > 7 ? 3 : 12, H = 90, W = n * (B + G) - G;
  const label = (x, i) => n === 7 ? x.d.toLocaleDateString('nl-NL', { weekday: 'short' }).replace('.', '') : (x.d.getDay() === 1 || i === n - 1 ? String(x.d.getDate()) : '');
  const o = l.map((x, i) => { const h = x.m ? Math.max(3, Math.round(H * x.m / max)) : 0, X = i * (B + G);
    return `<g><title>${x.d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}: ${x.m} min</title>`
      + `<rect x="${X}" y="${H - h + 14}" width="${B}" height="${Math.max(h, 1)}" rx="${n > 7 ? 2 : 4}" fill="${x.m ? (i === n - 1 ? 'var(--knop)' : 'var(--acc)') : 'var(--lijn)'}"></rect>`
      + (x.m && n === 7 ? `<text x="${X + B / 2}" y="${H - h + 10}" text-anchor="middle" class="og-as">${x.m}</text>` : '')
      + `<text x="${X + B / 2}" y="${H + 30}" text-anchor="middle" class="og-as">${label(x, i)}</text></g>`; }).join('');
  const tot = l.reduce((t, x) => t + x.m, 0), dagen = l.filter(x => x.m).length;
  return `<svg class="og-staaf" viewBox="0 0 ${W} ${H + 36}" role="img" aria-label="Minuten geoefend per dag">${o}</svg>
   <p class="klein" style="margin:4px 0 0"><b>${tot} minuten</b> geoefend, op ${dagen} van de ${n} dagen.${n === 30 ? ' Onder de staafjes staan de maandagen.' : ''}</p>`;
}
function ogGroeiPunten() {
  if (typeof groeiPunten === 'function') return groeiPunten();
  const p = [];
  if (S.plaatsing && S.plaatsing.tijd) p.push({ t: S.plaatsing.tijd, y: S.plaatsing.niv - 1, s: 'Instaptoets: start op Niveau ' + S.plaatsing.niv });
  Object.entries(S.diplomas || {}).forEach(([n, d]) => { if (d && d.tijd) p.push({ t: d.tijd, y: +n, s: 'Toets Niveau ' + n + ' gehaald' }); });
  Object.entries(S.gr || {}).forEach(([w, g]) => { if (g && g.u && typeof g.y === 'number') p.push({ t: g.u, y: g.y, s: 'Week ' + (w.split('-W')[1] || w) }); });
  if (S.niv) p.push({ t: Math.max(Date.now(), ...p.map(x => x.t)), y: ogGroeiNu(), s: 'Nu: Niveau ' + S.niv + ', ' + nivB(S.niv) + '% af' });
  return p.sort((a, b) => a.t - b.t);
}
function ogGroei(naam) {
  const p = ogGroeiPunten(), DAG_MS = 864e5;
  if (p.length < 2 || p[p.length - 1].t - p[0].t < 3 * DAG_MS) return `<p class="zacht">Na een paar dagen oefenen ziet u hier hoe ${esc(naam)} groeit.</p>`;
  const W = 360, H = 190, L = 58, R = 8, T = 8, Bm = 26;
  const t0 = p[0].t, t1 = Math.max(Date.now(), p[p.length - 1].t);
  const y0 = Math.max(0, Math.floor(Math.min(...p.map(q => q.y)))), y1 = Math.max(y0 + 1, Math.ceil(Math.max(...p.map(q => q.y)) + .001));
  const X = t => L + (W - L - R) * (t - t0) / (t1 - t0), Y = y => T + (H - T - Bm) * (1 - (y - y0) / (y1 - y0));
  let o = '';
  for (let k = y0; k < y1; k++) o += `<rect x="${L}" y="${Y(k + 1).toFixed(1)}" width="${W - L - R}" height="${(Y(k) - Y(k + 1)).toFixed(1)}" fill="${k % 2 ? 'var(--lijn)' : 'transparent'}" opacity=".45"></rect><text x="${L - 8}" y="${((Y(k) + Y(k + 1)) / 2 + 4).toFixed(1)}" text-anchor="end" class="og-as">Niveau ${k + 1}</text>`;
  const fmt = t => new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  o += `<text x="${L}" y="${H - 8}" class="og-as">${fmt(t0)}</text><text x="${W - R}" y="${H - 8}" text-anchor="end" class="og-as">vandaag</text>`;
  o += `<polyline points="${p.map(q => X(q.t).toFixed(1) + ',' + Y(q.y).toFixed(1)).join(' ')}" fill="none" stroke="var(--knop)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
  o += p.map(q => `<circle cx="${X(q.t).toFixed(1)}" cy="${Y(q.y).toFixed(1)}" r="4" fill="var(--knop)"><title>${esc(fmt(q.t))}: ${esc(q.s)}</title></circle>`).join('');
  return `<svg class="og-groei" viewBox="0 0 ${W} ${H}" role="img" aria-label="Groeilijn: het niveau van ${esc(naam)} over de tijd">${o}</svg>
   <p class="klein zacht" style="margin:4px 0 0">Een stap omhoog is een niveau verder. Binnen een niveau stijgt de lijn naarmate ${esc(naam)} meer onderwerpen beheerst.</p>`;
}
function ogModus(m) {
  OG_MODUS = m; const el = document.getElementById('ogStaaf'); if (el) el.innerHTML = ogStaafjes(m);
  document.querySelectorAll('.og-knop').forEach(b => b.classList.toggle('aan', b.dataset.m === m));
}
function ogKaart(naam) {
  return `<div class="kaart" style="margin-top:14px"><div class="og-kop"><span class="eyebrow" style="color:var(--knop)">Zo oefende ${esc(naam)}</span>
    <span class="og-wissel"><button class="og-knop${OG_MODUS === 'week' ? ' aan' : ''}" data-m="week" onclick="ogModus('week')">Week</button><button class="og-knop${OG_MODUS === 'maand' ? ' aan' : ''}" data-m="maand" onclick="ogModus('maand')">Maand</button></span></div>
    <div id="ogStaaf">${ogStaafjes(OG_MODUS)}</div></div>
   <div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Zo groeit ${esc(naam)}</span>${ogGroei(naam)}</div>`;
}
