// Volume & Backtest tab for the Gold signal bot.
// Data: vol-data.json (backtest built 2026-12-21 from Twelve Data: XAU/USD 1H and 15m, GLD 1H and 15m volume).
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f2 = x => isFinite(x) ? Number(x).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—';
const f0 = x => isFinite(x) ? Math.round(x).toLocaleString('en-US') : '—';
const pk = sec => { const d = new Date(sec * 1000 + 5 * 3600e3); return d.toISOString().slice(0, 16).replace('T', ' ') };
let D = null, tf = '1h', strat = 'bo_hi', view = {n: innerWidth < 600 ? 70 : 130, off: 0};

// ---------- tabs ----------
function showTab(name) {
  $('tabSig').hidden = name !== 'sig'; $('tabVol').hidden = name !== 'vol';
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  try { localStorage.setItem('gs_tab', name) } catch (e) {}
  if (name === 'vol') { load(); requestAnimationFrame(draw) }
}
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

// ---------- layout ----------
$('tabVol').innerHTML = `
<style>
#vsum{margin:12px 0;padding:14px 16px;border-radius:10px;background:var(--yel);color:#111}
#vsum b{font-size:20px;display:block;line-height:1.2;margin-bottom:4px}
#vsum ul{margin:6px 0 0;padding-left:20px}
#vlive{margin:12px 0;padding:14px 16px;border-radius:10px;background:var(--pan)}
#vlive b{display:block;font-size:17px}
.vrow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}
.vrow select{font:inherit;font-size:16px;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);max-width:100%}
.vrow .tb[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
#vwrap{border:1px solid var(--line);border-radius:10px;overflow:hidden;touch-action:pan-y}
#vcv{display:block;width:100%;height:min(60vh,520px);min-height:340px;cursor:grab}
.vd{display:inline-block;font-size:13px;font-weight:700;padding:1px 8px;border-radius:99px;white-space:nowrap}
.vd-a{background:var(--buy);color:#fff}.vd-b{background:var(--yel);color:#111}.vd-c{background:var(--pan);color:var(--ink)}.vd-x{background:var(--sell);color:#fff}
.vgrp td{background:var(--pan);font-weight:700;font-size:13px}
.win{color:var(--buy);font-weight:700}.loss{color:var(--sell);font-weight:700}
#vtbl td:nth-child(n+3),#vtbl th:nth-child(n+3){text-align:right}
</style>
<div id="vsum"><b>Loading test results…</b></div>
<div id="vlive"><b>Volume check now</b><span class="mute" id="vlivetxt">Connecting…</span></div>

<h2>Test trades on the chart (1H)</h2>
<div class="vrow"><label for="vstrat" class="mute">Strategy</label><select id="vstrat"></select>
<span style="flex:1"></span><button id="vzin" aria-label="Zoom in">+</button><button id="vzout" aria-label="Zoom out">−</button><button id="vlast">Latest</button></div>
<div id="vwrap"><canvas id="vcv" aria-label="Gold 1H chart with test trades, trend lines and GLD volume"></canvas></div>
<div class="key"><span>▲▼ test entry · green line = win, red = loss · dashed = stop and target</span><span>TL = trend line</span><span><i style="background:var(--yel)"></i>Volume ≥1.5× normal</span><span><i style="background:var(--line)"></i>Volume below 0.8× normal</span></div>
<div class="mute" id="vstratnote" style="margin-top:4px"></div>

<h2>Results for every tool</h2>
<div class="vrow"><button class="tb" data-tf="1h">1H · 1 year</button><button class="tb" data-tf="15m">15m · 6 months</button></div>
<div class="mute" id="vperiod"></div>
<div class="scroll"><table id="vtbl"><thead><tr><th>Tool</th><th>Verdict</th><th>Trades</th><th>Win %</th><th>Avg R</th><th>Profit factor</th><th>Total R</th><th>Worst losing run</th></tr></thead><tbody id="vbody"></tbody></table></div>
<p class="mute">Break-even is about 40% wins here (target 1.5× the risk). Profit factor above 1 makes money, below 1 loses. "Works on one timeframe only" means it made money on 1H or 15m but not both, so it is likely luck.</p>

<h2 id="vtrh">Trades</h2>
<table class="stack"><thead><tr><th>Entry (PKT)</th><th>Side</th><th>Entry</th><th>Stop</th><th>Target</th><th>Exit</th><th>Result</th></tr></thead><tbody id="vtrades"></tbody></table>
<div class="vrow"><button id="vmore">Show all trades</button></div>

<h2>How the test worked</h2>
<table class="stack"><thead><tr><th>Item</th><th>Rule</th></tr></thead><tbody>
<tr><td>Data</td><td>XAU/USD from Twelve Data. Spot gold has no volume, so volume comes from the GLD gold ETF (real shares traded), only in US hours ≈19:30–02:00 PKT.</td></tr>
<tr><td>Normal volume</td><td>Each GLD bar is compared with the median of the same time of day over the last 20 days. 1.5× = spike, below 0.8× = quiet.</td></tr>
<tr><td>Video's 4 rules</td><td>Price change and volume trend over the last 3 GLD bars vs the 3 before. Volume up = 20% more, down = 20% less.</td></tr>
<tr><td>Gold version</td><td>Breakout = close past the 20-bar high/low. Sweep = wick past it, close back inside. Both in US hours, with or without the volume filter.</td></tr>
<tr><td>Every trade</td><td>Entry at the next bar's open. Stop 1 ATR(14), target 1.5 ATR. Closed after 24 bars (1H) or 32 bars (15m) if neither hit. If stop and target are in the same bar, counted as a loss. $0.30 spread taken off each trade. One trade at a time.</td></tr>
<tr><td>Not tested</td><td>Elliott waves (no exact rules a computer can check). Your sweep + MSS swing setup and the 50-pip scalp were already tested and are on the Signals tab.</td></tr>
</tbody></table>
<p class="mute">Past results do not promise future results. This is analysis, not financial advice.</p>`;

// ---------- data ----------
let loading = null;
function load() {
  if (D || loading) return;
  loading = fetch('vol-data.json').then(r => { if (!r.ok) throw 0; return r.json() }).then(j => { D = j; init() })
    .catch(() => { $('vsum').innerHTML = '<b>Test results could not load</b>This tab needs the online copy of the page. Open it in Claude or use “Check for update” in Settings.'; loading = null });
}
function init() {
  const S = D.stats, o = D.order;
  const grp = [...new Set(o.map(k => S[k].group))];
  $('vstrat').innerHTML = grp.map(g => `<optgroup label="${esc(g)}">${o.filter(k => S[k].group === g).map(k => `<option value="${k}"${k === strat ? ' selected' : ''}>${esc(S[k].name)}</option>`).join('')}</optgroup>`).join('');
  const good = o.filter(k => S[k].vc === 'a');
  const r = k => `${esc(S[k].name)}: ${S[k].h1.win}% wins on 1H, ${S[k].m15.win}% on 15m`;
  $('vsum').innerHTML = `<b>${good.length ? 'Some tools held up on both timeframes' : 'No tool made reliable money on gold'}</b>
  Tested on ${D.meta.h1[0]} → ${D.meta.h1[1]} (1H) and ${D.meta.m15[0]} → ${D.meta.m15[1]} (15m), same stop and target for all.
  <ul><li>The video's 4 volume rules: no edge on gold. ${r('r2')}.</li>
  <li>High volume did help 1H breakouts (profit factor ${S.bo_hi.h1.pf} vs ${S.bo_all.h1.pf} without it), but not 15m (${S.bo_hi.m15.pf}). Not proven.</li>
  <li>Sweep + volume spike did worse than sweeps without the filter on both timeframes.</li>
  <li>${good.length ? 'Held up: ' + good.map(k => esc(S[k].name)).join(', ') : 'Best on 1H: Supertrend, Bollinger and RSI, but each lost or broke even on 15m.'}</li></ul>
  <div style="margin-top:6px">Use volume only as a small extra check, not as a signal.</div>`;
  setTF(tf); table(); trades(); draw(); if (lastRows) liveCheck(lastRows);
}
$('vstrat').addEventListener('change', e => { strat = e.target.value; view.off = 0; trades(); draw() });
document.querySelectorAll('#tabVol .tb').forEach(b => b.addEventListener('click', () => { setTF(b.dataset.tf); table(); trades() }));
function setTF(t) { tf = t; document.querySelectorAll('#tabVol .tb').forEach(b => b.setAttribute('aria-pressed', b.dataset.tf === t));
  if (D) $('vperiod').textContent = t === '1h' ? `1H, ${D.meta.h1[0]} to ${D.meta.h1[1]}` : `15m, ${D.meta.m15[0]} to ${D.meta.m15[1]}` }
function table() {
  if (!D) return; const S = D.stats, key = tf === '1h' ? 'h1' : 'm15'; let g = '', html = '';
  for (const k of D.order) { const s = S[k], t = s[key];
    if (s.group !== g) { g = s.group; html += `<tr class="vgrp"><td colspan="8">${esc(g)}</td></tr>` }
    html += `<tr><td><button style="min-height:32px;padding:0 8px;text-align:left" data-k="${k}">${esc(s.name)}</button></td><td><span class="vd vd-${s.vc}">${esc(s.verdict)}</span></td><td>${t.n || 0}</td><td>${t.n ? t.win : '—'}</td><td class="${t.avgR > 0 ? 'win' : 'loss'}">${t.n ? t.avgR.toFixed(2) : '—'}</td><td>${t.pf ?? '—'}</td><td class="${t.totR > 0 ? 'win' : 'loss'}">${t.n ? t.totR : '—'}</td><td>${t.n ? t.streak : '—'}</td></tr>` }
  $('vbody').innerHTML = html;
  $('vbody').querySelectorAll('button').forEach(b => b.onclick = () => { strat = b.dataset.k; $('vstrat').value = strat; trades(); draw(); $('vwrap').scrollIntoView({behavior: 'smooth', block: 'center'}) });
}
let showAll = false;
$('vmore').onclick = () => { showAll = !showAll; trades() };
function trades() {
  if (!D) return; const list = D.trades[tf][strat] || [], s = D.stats[strat];
  $('vtrh').textContent = `Trades: ${s.name} (${tf === '1h' ? '1H' : '15m'})`;
  const rows = showAll || tf === '15m' ? list.slice().reverse() : list.slice(-30).reverse();
  $('vmore').hidden = tf === '15m' || list.length <= 30; $('vmore').textContent = showAll ? 'Show last 30' : `Show all ${list.length} trades`;
  $('vtrades').innerHTML = rows.length ? rows.map(z => { const [t, d, e, sl, tp, x, xt, R, p, how] = z;
    return `<tr><td>${pk(t)}</td><td class="${d > 0 ? 'buy' : 'sell'}">${d > 0 ? 'BUY' : 'SELL'}</td><td>${f2(e)}</td><td>${f2(sl)}</td><td>${f2(tp)}</td><td>${f2(x)} · ${how === 'T' ? 'target' : how === 'S' ? 'stop' : 'time'} · ${pk(xt).slice(5)}</td><td class="${R > 0 ? 'win' : 'loss'}">${R > 0 ? '+' : ''}${R.toFixed(2)}R (${p > 0 ? '+' : ''}${f0(p)} pips)</td></tr>` }).join('')
    : '<tr><td colspan="7" class="mute">No trades.</td></tr>';
  if (tf === '15m') $('vtrh').textContent += ', last 40';
  const st = s.h1; $('vstratnote').textContent = `${s.name}, 1H: ${st.n} trades, ${st.win}% wins, profit factor ${st.pf ?? '—'}. Chart shows trades from July 2026.`;
}

// ---------- chart ----------
const cv = $('vcv'), ctx = cv.getContext('2d');
const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
const col = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color };
function swings(h, l, n) { const H = [], L = []; for (let i = n; i < h.length - n; i++) { let a = true, b = true; for (let j = i - n; j <= i + n; j++) { if (h[j] > h[i]) a = false; if (l[j] < l[i]) b = false } if (a) H.push(i); if (b) L.push(i) } return {H, L} }
function draw() {
  if (!D || $('tabVol').hidden) return;
  const B = D.bars, N = B.t.length, W = cv.clientWidth, Ht = cv.clientHeight, dpr = devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = Ht * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Ht);
  const ink = col('--ink'), mute = col('--mute'), line = col('--line'), buy = col('--buy'), sell = col('--sell');
  const n = Math.min(view.n, N), end = Math.max(n, N - view.off), st = end - n;
  const R = 64, cw = (W - R) / n, VH = (Ht - 18) * 0.2, MB = Ht - 18 - VH, pad = 12;
  let hi = -Infinity, lo = Infinity; for (let i = st; i < end; i++) { hi = Math.max(hi, B.h[i]); lo = Math.min(lo, B.l[i]) }
  const pr = hi - lo || 1; hi += pr * .05; lo -= pr * .05;
  const y = v => pad + (hi - v) / (hi - lo) * (MB - 2 * pad), x = i => (i - st + .5) * cw;
  ctx.font = '12px Hanken Grotesk,system-ui'; ctx.strokeStyle = line; ctx.fillStyle = mute; ctx.lineWidth = 1;
  const step = Math.pow(10, Math.floor(Math.log10(pr / 4))), stp = [1, 2, 5, 10].map(m => m * step).find(s => pr / s <= 6);
  for (let v = Math.ceil(lo / stp) * stp; v < hi; v += stp) { ctx.globalAlpha = .5; ctx.beginPath(); ctx.moveTo(0, y(v)); ctx.lineTo(W - R, y(v)); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillText(f0(v), W - R + 6, y(v) + 4) }
  const every = Math.ceil(n / (W < 600 ? 3 : 5)); ctx.textAlign = 'center';
  for (let i = st; i < end; i++) if (!(i % every)) ctx.fillText(pk(B.t[i] * 60).slice(5, 13) + 'h', x(i), Ht - 4);
  ctx.textAlign = 'left';
  // trend lines from swings in view
  const sw = swings(B.h.slice(st, end), B.l.slice(st, end), 3);
  // resistance: last pair of falling swing highs; support: last pair of rising swing lows
  const tl = (arr, key, c, want) => { for (let k = arr.length - 1; k >= 1; k--) { const i1 = arr[k - 1] + st, i2 = arr[k] + st, v1 = B[key][i1], v2 = B[key][i2];
    if (Math.sign(v2 - v1) !== want) continue; const s = (v2 - v1) / (i2 - i1), xe = end - 1, ve = v2 + s * (xe - i2);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W - R, MB); ctx.clip(); ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x(i1), y(v1)); ctx.lineTo(x(xe), y(ve)); ctx.stroke(); ctx.restore();
    ctx.fillStyle = c; ctx.fillText('TL', x(i2) + 4, y(v2) + (key === 'h' ? -6 : 14)); return } };
  tl(sw.H, 'h', sell, -1); tl(sw.L, 'l', buy, 1);
  // candles
  for (let i = st; i < end; i++) { const up = B.c[i] >= B.o[i], cx = x(i), bw = Math.max(1, cw * .66); ctx.strokeStyle = ctx.fillStyle = up ? buy : sell;
    ctx.beginPath(); ctx.moveTo(cx, y(B.h[i])); ctx.lineTo(cx, y(B.l[i])); ctx.stroke(); ctx.fillRect(cx - bw / 2, y(Math.max(B.o[i], B.c[i])), bw, Math.max(1, Math.abs(y(B.o[i]) - y(B.c[i])))) }
  // trades
  const tmin = B.t[st], tmax = B.t[end - 1], idx = m => { let a = 0, b = N - 1; while (a < b) { const md = (a + b) >> 1; if (B.t[md] < m) a = md + 1; else b = md } return a };
  for (const z of D.trades['1h'][strat] || []) { const [t, d, e, sl, tp, xp, xt, Rr] = z, tm = t / 60, xm = xt / 60;
    if (xm < tmin || tm > tmax) continue; const i = idx(tm), j = idx(xm), c = Rr > 0 ? buy : sell;
    ctx.setLineDash([4, 3]); ctx.lineWidth = 1; for (const [v, cc] of [[sl, sell], [tp, buy]]) { ctx.strokeStyle = cc; ctx.beginPath(); ctx.moveTo(x(i) - cw / 2, y(v)); ctx.lineTo(x(j) + cw / 2, y(v)); ctx.stroke() }
    ctx.setLineDash([]); ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x(i), y(e)); ctx.lineTo(x(j), y(xp)); ctx.stroke();
    ctx.fillStyle = d > 0 ? buy : sell; ctx.beginPath(); const yy = y(e), s = 7;
    if (d > 0) { ctx.moveTo(x(i), yy + 2); ctx.lineTo(x(i) - s, yy + 2 + s * 1.4); ctx.lineTo(x(i) + s, yy + 2 + s * 1.4) } else { ctx.moveTo(x(i), yy - 2); ctx.lineTo(x(i) - s, yy - 2 - s * 1.4); ctx.lineTo(x(i) + s, yy - 2 - s * 1.4) }
    ctx.fill(); ctx.fillStyle = c; ctx.font = '700 11px Hanken Grotesk,system-ui'; ctx.fillText((Rr > 0 ? '+' : '') + Rr.toFixed(1) + 'R', x(j) + 4, y(xp) + 4); ctx.font = '12px Hanken Grotesk,system-ui' }
  // volume panel
  const top = MB + 4, vh = VH - 8; ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(0, top - 2); ctx.lineTo(W, top - 2); ctx.stroke();
  const vmax = 3, yb = v => top + vh - Math.min(v, vmax) / vmax * vh, yel = '#e6c200';
  for (let i = st; i < end; i++) { const v = B.rv[i]; if (v == null) continue; ctx.fillStyle = v >= 1.5 ? yel : v < 0.8 ? line : mute; ctx.globalAlpha = v >= 1.5 ? 1 : .7; ctx.fillRect(x(i) - cw * .33, yb(v), Math.max(1, cw * .66), top + vh - yb(v)) }
  ctx.globalAlpha = 1; ctx.setLineDash([3, 3]); ctx.strokeStyle = mute; ctx.beginPath(); ctx.moveTo(0, yb(1)); ctx.lineTo(W - R, yb(1)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = mute; ctx.font = '11px Hanken Grotesk,system-ui'; ctx.fillText('GLD volume vs normal (US hours only) · dashed = 1×', 4, top + 11);
  const lp = B.c[N - 1]; if (end === N) { ctx.fillStyle = ink; ctx.fillRect(W - R, y(lp) - 9, R, 18); ctx.fillStyle = col('--bg'); ctx.font = '12px Hanken Grotesk,system-ui'; ctx.fillText(f2(lp), W - R + 3, y(lp) + 4) }
}
$('vzin').onclick = () => { view.n = Math.max(40, Math.round(view.n * .75)); draw() };
$('vzout').onclick = () => { view.n = Math.min(400, Math.round(view.n * 1.33)); draw() };
$('vlast').onclick = () => { view.off = 0; draw() };
let drag = null;
cv.addEventListener('pointerdown', e => { drag = {x: e.clientX, off: view.off}; cv.setPointerCapture(e.pointerId) });
cv.addEventListener('pointermove', e => { if (!drag || !D) return; const cw = (cv.clientWidth - 64) / view.n; view.off = Math.max(0, Math.min(D.bars.t.length - view.n, Math.round(drag.off + (e.clientX - drag.x) / cw))); draw() });
cv.addEventListener('pointerup', () => drag = null); cv.addEventListener('pointercancel', () => drag = null);
const vro = new ResizeObserver(draw); vro.observe(cv);

// ---------- live volume check (GLD 15m, inside Claude) ----------
function parseV(res) {
  const rows = [], add = (t, o, h, l, c, v) => { if (isFinite(+c) && isFinite(+v)) rows.push({t: String(t), c: +c, v: +v}) };
  let p = res && res.payload;
  if (p && Array.isArray(p.values)) p.values.forEach(z => add(z.datetime, z.open, z.high, z.low, z.close, z.volume));
  else { const txt = typeof p === 'string' ? p : p && typeof p.text === 'string' ? p.text : res && Array.isArray(res.content) ? res.content.filter(c => c.type === 'text').map(c => c.text).join('\n') : '';
    for (const l of String(txt).trim().split(/\r?\n/)) { const a = l.split(/[;,]/); if (a.length >= 6 && !isNaN(+a[1])) add(a[0].trim(), a[1], a[2], a[3], a[4], a[5]) } }
  return rows.sort((a, b) => a.t < b.t ? -1 : 1);
}
const nyNow = () => { const p = {}; for (const x of new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'}).formatToParts(new Date())) p[x.type] = x.value; return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}` };
let lastRows = null;
function liveCheck(rows) {
  lastRows = rows; if (rows.length < 40) return;
  const now = nyNow(), addMin = (t, m) => { const d = new Date(t.replace(' ', 'T') + 'Z'); d.setUTCMinutes(d.getUTCMinutes() + m); return d.toISOString().slice(0, 16).replace('T', ' ') };
  let b = rows.slice(); if (addMin(b[b.length - 1].t, 15) > now) b = b.slice(0, -1);
  const slot = t => t.slice(11, 16), day = t => t.slice(0, 10);
  const rv = i => { const s = slot(b[i].t), d = day(b[i].t), past = []; for (let k = i - 1; k >= 0 && past.length < 20; k--) if (slot(b[k].t) === s && day(b[k].t) !== d) past.push(b[k].v);
    if (past.length < 5) return null; past.sort((a, c) => a - c); const m = past[past.length >> 1]; return m ? b[i].v / m : null };
  const L = b.length - 1, last = b[L], r0 = rv(L), today = day(last.t) === now.slice(0, 10);
  const nyOff = Math.round((Date.parse(now.replace(' ', 'T') + 'Z') - Date.now()) / 60000 / 15) * 15, pkT = addMin(last.t, 15 + 300 - nyOff).slice(11, 16);
  let txt = `Last closed GLD 15m bar ended ${pkT} PKT${today ? '' : ' (last US session)'}. Volume ${r0 ? r0.toFixed(1) + '× normal' : 'n/a'}: ${r0 == null ? '' : r0 >= 1.5 ? 'SPIKE. Big players active: a breakout or sweep here matters more.' : r0 < 0.8 ? 'QUIET. Moves now have little interest behind them.' : 'normal.'}`;
  if (L >= 5 && day(b[L - 5].t) === day(last.t)) { const rs = [L - 5, L - 4, L - 3, L - 2, L - 1, L].map(rv);
    if (rs.every(v => v)) { const ra = (rs[3] + rs[4] + rs[5]) / (rs[0] + rs[1] + rs[2]), p = last.c - b[L - 3].c, vu = ra > 1.2, vd = ra < 0.8;
      const rule = p < 0 && vd ? 'r1' : p > 0 && vu ? 'r2' : p < 0 && vu ? 'r3' : p > 0 && vd ? 'r4' : null;
      txt += ` Last 3 bars: price ${p > 0 ? 'up' : 'down'}, volume ${vu ? 'up' : vd ? 'down' : 'flat'}.`;
      if (rule && D) { const s = D.stats[rule]; txt += ` Matches “${s.name}”. In the test it won ${s.h1.win}% on 1H and ${s.m15.win}% on 15m (${s.verdict.toLowerCase()}), so don't trade it alone.` }
      else if (!rule) txt += ' No volume rule active.' } }
  $('vlivetxt').textContent = ' ' + txt;
}
(async () => {
  if (window.Android) { $('vlivetxt').textContent = ' The live volume check works when this page is opened inside Claude (it needs GLD volume). Test results below work everywhere.'; return }
  let mcp = null; try { mcp = window.claude ? await window.claude.use('mcp') : null } catch (e) {}
  if (!mcp) { $('vlivetxt').textContent = ' Open this page in Claude with the Twelve Data connector for the live volume check.'; return }
  mcp.watchTool('Twelve Data', 'get_time_series', {symbol: 'GLD', interval: '15min', outputsize: 800}, ev => {
    if (ev.type === 'data') { const rows = parseV(ev.result); if (rows.length) { liveCheck(rows); if (!D) load() } else $('vlivetxt').textContent = ' No GLD data yet.' }
    else if (ev.type === 'error') $('vlivetxt').textContent = ' Could not load GLD volume right now. It will retry.';
  }, {refetchInterval: 900000});
})();

let start = 'sig'; try { start = localStorage.getItem('gs_tab') || 'sig' } catch (e) {}
showTab(start === 'vol' ? 'vol' : 'sig');
}
