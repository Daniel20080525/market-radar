import { I18N, NAMES, RTL } from './i18n.js';
const $ = i => document.getElementById(i), store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('mr_' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('mr_' + k, JSON.stringify(v)); } catch { } } };
// ---- 語言
function guess() { for (const l of navigator.languages || ['en']) { if (/^zh/i.test(l)) return /hans|cn|sg/i.test(l) ? 'zh-CN' : 'zh-TW'; const b = l.slice(0, 2).toLowerCase(); if (b === 'fi') continue; if (I18N[b]) return b; if (/^fil/i.test(l)) return 'tl'; } return 'en'; }
const P = new URLSearchParams(location.search); let lang = I18N[P.get('lang')] ? P.get('lang') : store.get('lang', guess()); if (!I18N[lang]) lang = 'en';
let T = I18N[lang], TR = {}, EN = {}, items = [], upd = 0, syms = [], us = null, tw = null, dom = {}, extra = [];
let tab = 'all', sort = store.get('sort', 'newest'), min = store.get('min', 40), soc = store.get('soc', false), watch = store.get('watch', ['BTC', 'XAU', 'NVDA', '2330']), cur = null, text = '', shown = 40, seen = new Set(), open = new Set(), sock = null, tick = 0;
const LOC = { 'zh-TW': 'zh_TW', 'zh-CN': 'zh_CN', ja: 'ja', ko: 'kr', es: 'es', pt: 'br', fr: 'fr', de: 'de_DE', it: 'it', ru: 'ru', pl: 'pl', tr: 'tr', ar: 'ar', id: 'id', ms: 'ms_MY', vi: 'vi_VN', th: 'th_TH' }, tvLoc = () => LOC[lang] || 'en';
const dark = () => matchMedia('(prefers-color-scheme: dark)').matches, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const J = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error(r.status); return r.json(); };
const safe = u => /^https?:\/\//i.test(u) ? u : '#';
const ago = s => { const d = Math.max(0, Date.now() / 1000 - s), f = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'short' }); return d < 60 ? f.format(-Math.round(d), 'second') : d < 3600 ? f.format(-Math.round(d / 60), 'minute') : d < 86400 ? f.format(-Math.round(d / 3600), 'hour') : f.format(-Math.round(d / 86400), 'day'); };
const lv = r => r >= 85 ? 4 : r >= 65 ? 3 : r >= 40 ? 2 : 1;
const title = x => { const m = TR[x.i]; return m && m !== x.t ? [m, !(lang.startsWith('zh') && x.l === 'zh')] : [x.t, false]; };
// ---- TradingView 內嵌（官方嵌入元件，放在隔離的框架裡）
const tv = (w, o) => `https://www.tradingview-widget.com/embed-widget/${w}/?locale=${tvLoc()}${o.symbol ? '&symbol=' + encodeURIComponent(o.symbol) : ''}#${encodeURIComponent(JSON.stringify({ colorTheme: dark() ? 'dark' : 'light', isTransparent: false, width: '100%', height: o.symbol ? 205 : 46, utm_source: location.hostname, utm_medium: 'widget', utm_campaign: w, 'page-uri': location.hostname + location.pathname, ...o }))}`;
const setSrc = (f, u) => { if (f.dataset.u !== u) { f.dataset.u = u; const n = f.cloneNode(); n.dataset.u = u; n.src = u; f.replaceWith(n); } };
function chrome() {
  document.documentElement.lang = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' }[lang] || lang; document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr'; document.documentElement.dataset.ud = /^(zh|ja|ko)/.test(lang) ? 'east' : 'west';
  document.title = T.name; $('name').textContent = T.name; $('q').placeholder = T.ph; $('q').setAttribute('aria-label', T.ph); $('ll').textContent = T.lang; $('ml').textContent = T.min; $('so').textContent = T.social; $('more').textContent = T.more; $('disc').textContent = T.disc; $('onx').textContent = T.onx + ' ↗';
  $('tabs').replaceChildren(...['all', 'watch', 's', 'c', 'x', 'm', 'e'].map(k => { const b = el('button', '', T[k]); b.type = 'button'; b.setAttribute('aria-pressed', tab === k); b.onclick = () => { tab = k; shown = 40; chrome(); draw(); }; return b; }));
  $('sort').replaceChildren(...['newest', 'impact'].map(k => { const b = el('button', '', T[k]); b.type = 'button'; b.setAttribute('aria-pressed', sort === k); b.onclick = () => { sort = k; store.set('sort', k); chrome(); draw(); }; return b; }));
  $('min').value = min; $('mo').textContent = min + '%'; $('soc').checked = soc; fresh();
  $('tabs').hidden = !!cur; setSrc($('tape'), tv('ticker-tape', { symbols: [['OANDA:XAUUSD', 'XAU'], ['BINANCE:BTCUSDT', 'BTC'], ['BINANCE:ETHUSDT', 'ETH'], ['FOREXCOM:NSXUSD', 'NASDAQ 100'], ['FOREXCOM:SPXUSD', 'S&P 500'], ['NASDAQ:NVDA', 'NVDA'], ['FX_IDC:USDTWD', 'USD/TWD'], ['OANDA:USDJPY', 'USD/JPY'], ['OANDA:EURUSD', 'EUR/USD'], ['TVC:USOIL', 'WTI']].map(([a, b]) => ({ proName: a, title: b })), displayMode: 'compact', showSymbolLogo: false }));
}
const fresh = () => { if (upd) $('fresh').textContent = `${T.upd} ${ago(upd)}`; };
async function setLang(l) { lang = l; T = I18N[l]; store.set('lang', l); chrome(); TR = await J(`data/tr/${l}.json`, { cache: 'no-cache' }).catch(() => ({})); draw(); if (cur) panel(); }
// ---- 新聞
async function load(first) {
  const d = await J('data/news.json', { cache: 'no-cache' }); if (d.u === upd) return; TR = await J(`data/tr/${lang}.json`, { cache: 'no-cache' }).catch(() => TR); if (lang !== 'en') EN = await J('data/tr/en.json', { cache: 'no-cache' }).catch(() => EN);
  const add = first ? [] : d.items.filter(x => !seen.has(x.i)); upd = d.u; d.items.forEach(x => seen.add(x.i)); items = d.items; fresh();
  add.forEach(x => x.n = 1); const vis = add.filter(match).length;
  if (first || scrollY < 500 || !vis) { draw(); } else { $('new').hidden = false; $('new').textContent = `${vis} ${T.fresh}`; }
}
$('new').onclick = () => { $('new').hidden = true; draw(); $('tabs').scrollIntoView({ behavior: 'smooth' }); };
const low = s => s.toLowerCase();
function hit(x, words) { const h = low(x.t + ' ' + (TR[x.i] || '') + ' ' + (EN[x.i] || '') + ' ' + x.s); return words.every(w => /^[a-z0-9.&-]{1,4}$/.test(w) ? new RegExp('(^|[^a-z0-9])' + w.replace(/[.&]/g, '\\$&') + '($|[^a-z0-9])').test(h) : h.includes(w)); }
function match(x) {
  if (x.r < min && !(soc && x.k === 's')) return false; if (x.k === 's' && !soc) return false;
  if (cur) { if (cur.known) { if (!x.y.includes(cur.id)) return false; } else if (!cur.words.some(w => hit(x, [w]))) return false; }
  if (text && !hit(x, low(text).split(/\s+/).filter(Boolean))) return false;
  if (!cur && tab === 'watch') return x.y.some(s => watch.includes(s)); if (!cur && tab !== 'all') return x.a.includes(tab); return true;
}
function row(x) {
  const li = el('li', x.n ? 'n' : ''); delete x.n; const [t, mt] = title(x), L = lv(x.r);
  const b = el('button', 'tr r' + L, x.r + '%'); b.type = 'button'; b.append(el('small', '', x.k === 'o' ? T.o : T['r' + L])); b.setAttribute('aria-expanded', open.has(x.i)); b.title = T.why;
  const a = el('a', 'ti', t); a.href = safe(x.u); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.dir = 'auto';
  const m = el('div', 'me'); if (x.m >= 50) m.append(el('span', 'hi', T.high)); m.append(el('span', '', x.s), el('time', '', ago(x.p))); if (mt) m.append(el('span', '', T.mt));
  for (const s of (x.y || []).slice(0, 4)) { const o = syms.find(q => q.id === s); if (!o || cur?.id === s) continue; const c = el('button', '', lang.startsWith('zh') ? o.zh : o.id); c.type = 'button'; c.onclick = () => go(s); m.append(c); }
  if (mt) a.append(Object.assign(el('span', 'og', x.t), { dir: 'auto' })); li.append(b, a, m); const tog = () => { open.has(x.i) ? open.delete(x.i) : open.add(x.i); li.replaceWith(row(x)); }; b.onclick = tog;
  if (open.has(x.i)) {
    const e = el('div', 'ex'); e.append(Object.assign(el('p', '', x.t), { dir: 'auto' })); const u = el('ul'); e.append(el('p', '', T.why)); for (const [k, v, n] of x.b) { const r = el('li'); r.append(el('span', '', T[k] + (n ? ` ×${n}` : '')), el('b', '', (k !== 'base' && v > 0 ? '+' : '') + v)); u.append(r); } e.append(u);
    for (const c of x.c || []) { const y = items.find(q => q.i === c); if (y) { const l = el('a', '', `${y.s}: ${title(y)[0]}`); l.href = safe(y.u); l.target = '_blank'; l.rel = 'noopener noreferrer'; const p = el('p'); p.append(l); e.append(p); } } li.append(e);
  } return li;
}
function draw() {
  let L = [...items, ...extra].filter(match); const n = Date.now() / 1000; L.sort(sort === 'impact' ? (a, b) => (b.m * 1 - (n - b.p) / 2400) - (a.m * 1 - (n - a.p) / 2400) : (a, b) => b.p - a.p);
  $('list').replaceChildren(...L.slice(0, shown).map(row)); $('more').hidden = L.length <= shown; $('msg').textContent = L.length || !items.length ? '' : T.none; $('new').hidden = true;
}
$('more').onclick = () => { shown += 40; draw(); };
$('min').oninput = e => { min = +e.target.value; $('mo').textContent = min + '%'; store.set('min', min); draw(); }; $('soc').onchange = e => { soc = e.target.checked; store.set('soc', soc); draw(); };
// ---- 搜尋：股票、加密貨幣、外匯、任何關鍵字
const FX = { USD: '美元 美金 dollar', TWD: '台幣 新台幣 臺幣', JPY: '日圓 日幣 日元 yen', EUR: '歐元 欧元 euro', GBP: '英鎊 英镑 pound', CNY: '人民幣 人民币 yuan rmb', HKD: '港幣 港币 港元', KRW: '韓元 韩元 韓幣 won', AUD: '澳幣 澳元', CAD: '加幣 加元', CHF: '瑞郎 法郎 franc', NZD: '紐幣 纽元', SGD: '新加坡幣 新幣 坡幣', THB: '泰銖 泰铢 baht', VND: '越南盾 dong', IDR: '印尼盾 rupiah', PHP: '菲律賓披索', MYR: '馬來幣 令吉 ringgit', INR: '印度盧比 rupee', RUB: '盧布 卢布 ruble', TRY: '里拉 lira', BRL: '雷亞爾 real', MXN: '墨西哥披索 peso', ZAR: '南非幣 rand', SEK: '瑞典克朗', NOK: '挪威克朗', PLN: '波蘭茲羅提 zloty', SAR: '沙烏地里亞爾', AED: '阿聯迪拉姆 dirham' };
function fx(q) { const s = q.toUpperCase().replace(/[\s/\-兌对對換换]/g, ''); let m = s.match(/^([A-Z]{3})([A-Z]{3})$/); if (m && FX[m[1]] && FX[m[2]]) return [m[1], m[2]]; const f = []; let r = low(q); for (const [c, n] of Object.entries(FX)) for (const w of [low(c), ...n.split(' ')]) { const i = r.indexOf(w); if (i >= 0 && !f.some(z => z[1] === c)) { f.push([i, c]); } } f.sort((a, b) => a[0] - b[0]); return f.length >= 2 ? [f[0][1], f[1][1]] : f.length === 1 && r.trim().length <= 5 ? (f[0][1] === 'USD' ? null : ['USD', f[0][1]]) : null; }
const mk = (id, name, sub, tvs, words, x = {}) => ({ id, name, sub, tv: tvs, words: words.map(low), ...x });
const known = s => mk(s.id, lang === 'zh-TW' || lang === 'zh-CN' ? s.zh : s.en, s.tv, s.tv, [], { known: true, type: s.type, en: s.en });
async function lists() { if (!us) us = J('data/us.json').catch(() => []); if (!tw) tw = J('data/tw.json').catch(() => []); return [await us, await tw]; }
const short = n => n.replace(/[,.]?\s+(inc|corp(oration)?|co|company|ltd|plc|holdings?|group|n\.?v|s\.?a|adr|the|limited|trust|class [a-c]|common stock)\b\.?.*$/i, '').trim();
async function find(q) {
  const s = low(q.trim()); if (!s) return []; const R = [], put = (o, p) => { if (!R.some(z => z[1].tv === o.tv)) R.push([p, o]); };
  for (const y of syms) { const n = [y.id, y.zh, y.en, ...y.al].map(low); if (n.includes(s)) put(known(y), 0); else if (n.some(v => v.startsWith(s))) put(known(y), 2); else if (s.length > 1 && n.some(v => v.includes(s))) put(known(y), 4); }
  const f = fx(q); if (f) { const id = f.join(''), k = syms.find(z => z.id === id); put(k ? known(k) : mk(id, f.join('/'), 'FX', 'FX_IDC:' + id, [f.join('/'), id]), 1); }
  const [A, B] = await lists();
  for (const r of B) { if (r[0] === s) put(syms.some(z => z.id === r[0]) ? known(syms.find(z => z.id === r[0])) : mk(r[0], r[1], r[2], `${r[2]}:${r[0]}`, [r[1], r[0]], { type: 't' }), 0.5); else if (r[1].includes(q.trim())) put(mk(r[0], r[1], r[2], `${r[2]}:${r[0]}`, [r[1]], { type: 't' }), r[1] === q.trim() ? 0.6 : 3); if (R.length > 60) break; }
  let c = 0; for (const r of A) { const n = low(r[1]); const e = low(r[0]) === s; if (e || (s.length > 2 && n.startsWith(s)) || (s.length > 3 && n.includes(' ' + s))) { if (syms.some(z => z.id === r[0] && z.type === 's')) continue; put(mk(r[0], r[1], r[2] || 'US', (r[2] ? r[2] + ':' : '') + r[0], [short(r[1]), '$' + r[0]].filter(w => w.length > 2), { type: 's' }), e ? 0.7 : 3.5); if (!e && ++c > 12) break; } }
  if (/^[a-z0-9_]+:[a-z0-9.!_-]+$/i.test(q.trim())) { const v = q.trim().toUpperCase(); put(mk(v.split(':')[1], v, v.split(':')[0], v, [v.split(':')[1]]), 0); }
  else if (/^\d{4,6}$/.test(s)) for (const [e, w] of [['HKEX', 4], ['TSE', 4], ['KRX', 6], ['SSE', 6], ['SZSE', 6]]) if (s.length === w || (e === 'HKEX' && s.length === 5)) put(mk(s, `${e} ${s}`, e, `${e}:${e === 'HKEX' ? +s : s}`, [s]), 5);
  if (/^[a-z0-9]{2,10}$/.test(s) && !R.some(r => r[0] < 1)) { const p = s.toUpperCase().replace(/USDT?$/, '') + 'USDT'; const k = await J('https://data-api.binance.vision/api/v3/ticker/price?symbol=' + p).catch(() => null); if (k) put(mk(p.replace(/USDT$/, ''), p.replace(/USDT$/, ''), 'BINANCE', 'BINANCE:' + p, [p.replace(/USDT$/, '') + ' ', '$' + p.replace(/USDT$/, '')], { type: 'c' }), 1.5); }
  return R.sort((a, b) => a[0] - b[0]).map(r => r[1]).slice(0, 12);
}
let sugs = [], sel = -1, sq = 0; const closeS = () => { $('sug').hidden = true; sel = -1; };
$('q').onfocus = () => lists(); $('q').oninput = async () => { const n = ++sq, v = $('q').value; if (!v.trim()) { closeS(); return; } const r = await find(v); if (n !== sq || document.activeElement !== $('q')) return; sugs = r; sel = -1; $('sug').replaceChildren(...r.map((o, i) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'option'); b.append(el('b', '', o.id), el('span', '', o.name), el('small', '', o.sub.split(':')[0])); b.onpointerdown = e => { e.preventDefault(); pick(o); }; return b; })); $('sug').hidden = !r.length; };
$('q').onkeydown = e => { if (e.key === 'Escape') closeS(); if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !$('sug').hidden) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + sugs.length) % sugs.length;[...$('sug').children].forEach((c, i) => c.classList.toggle('on', i === sel)); } }; $('q').onblur = () => setTimeout(closeS, 150);
$('sf').onsubmit = async e => { e.preventDefault(); const v = $('q').value.trim(); ++sq; if (sel >= 0) return pick(sugs[sel]); if (!v) return reset(); const s = low(v), r = await find(v), o = r[0]; $('q').blur(); closeS(); const ex = o && ([low(o.id), low(o.name), low(o.tv)].includes(s) || (o.known && [low(syms.find(z => z.id === o.id).zh), low(syms.find(z => z.id === o.id).en), ...syms.find(z => z.id === o.id).al.map(low)].includes(s)) || fx(v)); if (ex) pick(o); else words(v); };
const hash = h => { history.pushState(null, '', h ? '#' + encodeURIComponent(h) : location.pathname + location.search); };
function pick(o, quiet) { cur = o; text = ''; extra = []; shown = 40; closeS(); $('q').value = o.name; $('q').blur(); if (!quiet) hash(o.known ? o.id : o.tv); panel(); draw(); scrollTo(0, 0); world(o.known ? o.en : o.words[0]?.trim() || o.id); }
function words(v, quiet) { cur = null; text = v; tab = 'all'; extra = []; shown = 40; $('sym').hidden = true; stop(); if (!quiet) hash('q:' + v); chrome(); draw(); world(v); }
function reset(quiet) { cur = null; text = ''; extra = []; shown = 40; $('q').value = ''; $('sym').hidden = true; $('tabs').hidden = false; stop(); if (!quiet) hash(''); draw(); }
const go = id => { const s = syms.find(z => z.id === id); if (s) pick(known(s)); };
async function route() { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch { } if (!h) return reset(true); if (h.startsWith('q:')) { $('q').value = h.slice(2); return words(h.slice(2), true); } const s = syms.find(z => z.id === h.toUpperCase()); if (s) return pick(known(s), true); const r = await find(h.includes(':') ? h.split(':')[1] : h); const o = r.find(z => z.tv === h.toUpperCase()) || (h.includes(':') ? (await find(h))[0] : r[0]); if (o) pick(o, true); }
$('home').onclick = e => { e.preventDefault(); tab = 'all'; reset(); chrome(); scrollTo(0, 0); }; addEventListener('popstate', route);
// ---- 即時搜尋全球新聞（GDELT）
let wq = 0, last = 0;
async function world(q) {
  const n = ++wq; if (!q || q.length < 2) return; $('msg').textContent = T.global + '…'; const w = Math.max(0, 5200 - (Date.now() - last)); if (w) await new Promise(r => setTimeout(r, w)); if (n !== wq) return; last = Date.now();
  try {
    const cj = /[\u3040-\u9fff\uac00-\ud7af]/.test(q), s = q.replace(/["()]/g, ' ').trim(), d = await J('https://api.gdeltproject.org/api/v2/doc/doc?mode=artlist&format=json&maxrecords=60&timespan=3d&sort=datedesc&query=' + encodeURIComponent((/\s/.test(s) || cj ? `"${s}"` : s) + (cj ? '' : ' (stock OR shares OR market OR price OR economy)')), { signal: AbortSignal.timeout(20000) }); if (n !== wq) return;
    const have = new Set(items.map(x => x.d + '|' + low(x.t))); extra = (d.articles || []).map((a, i) => { const m = (a.seendate || '').match(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/), D = (a.domain || '').replace(/^www\./, ''), k = Object.keys(dom).find(z => D === z || D.endsWith('.' + z)), r = k ? dom[k] : 45; return { i: 'w' + i + low(a.title).slice(0, 20), t: a.title.replace(/\s+([,.:;!?%])/g, '$1'), l: '', u: a.url, s: D, d: D, p: m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]) / 1000 : 0, k: 'g', r, b: [['base', r]], m: 0, y: cur?.known ? [cur.id] : [], a: '', w: 1 }; }).filter(x => x.t && !have.has(x.d + '|' + low(x.t))).filter((x, i, A) => A.findIndex(z => low(z.t) === low(x.t)) === i);
    if (cur && !cur.known) extra.forEach(x => x.t += ''); if (text) { const f = low(text).split(/\s+/); extra = extra.filter(x => cjk(text) || f.some(z => low(x.t).includes(z))); }
  } catch { } if (n === wq) { $('msg').textContent = ''; const o = match; draw(); }
}
const cjk = s => /[\u3040-\u9fff\uac00-\ud7af]/.test(s);
// ---- 報價
function stop() { if (sock) { sock.onclose = null; sock.close(); sock = null; } clearInterval(tick); }
const num = (v, d) => new Intl.NumberFormat(lang, { maximumFractionDigits: d ?? (v >= 1000 ? 2 : v >= 1 ? 4 : 8), minimumFractionDigits: v >= 1 ? 2 : 0 }).format(v);
function price(v, chg, note, unit = 'USD') { $('px').hidden = false; $('pv').textContent = num(v) + ' ' + unit; $('pc').textContent = chg == null || isNaN(chg) ? '' : (chg >= 0 ? '▲ +' : '▼ ') + chg.toFixed(2) + '%'; $('pc').className = chg >= 0 ? 'up' : 'down'; $('pt').textContent = note; }
function panel() {
  const o = cur; stop(); $('sym').hidden = false; $('tabs').hidden = true; $('px').hidden = true; $('sn').textContent = o.name; $('sc').textContent = o.tv; $('star').hidden = !o.known; star();
  $('onx').href = 'https://x.com/search?f=live&q=' + encodeURIComponent(o.type === 's' || o.type === 'c' ? '$' + o.id.replace(/\D*:/, '') : o.known ? `"${lang.startsWith('zh') ? o.name.replace('/', ' ') : o.en}"` : o.name);
  setSrc($('si'), tv('symbol-info', { symbol: o.tv, width: '100%' }));
  setSrc($('ch'), `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(o.tv)}&interval=60&theme=${dark() ? 'dark' : 'light'}&style=1&locale=${tvLoc()}&hidesidetoolbar=1&symboledit=0&saveimage=0&timezone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Etc/UTC')}`);
  const now = () => `${T.price} · ${new Date().toLocaleTimeString(lang)}`, mine = () => cur === o;
  if (o.tv.startsWith('BINANCE:')) {
    const p = o.tv.slice(8); $('si').hidden = true; J('https://data-api.binance.vision/api/v3/ticker/24hr?symbol=' + p).then(d => mine() && price(+d.lastPrice, +d.priceChangePercent, 'Binance 24h · ' + now(), 'USDT')).catch(() => { $('si').hidden = false; });
    const c = () => { sock = new WebSocket('wss://data-stream.binance.vision/ws/' + p.toLowerCase() + '@ticker'); sock.onmessage = e => { const d = JSON.parse(e.data); if (mine() && d.c) price(+d.c, +d.P, 'Binance 24h · ' + now(), 'USDT'); }; sock.onclose = () => setTimeout(() => mine() && c(), 5000); }; try { c(); } catch { }
  } else if (o.id === 'XAU' || o.id === 'XAG') { $('si').hidden = false; let h0 = 0; J('data/px.json').then(h => { const a = h[o.id] || [], s = Date.now() / 1000, q = a.find(p => s - p[0] < 86400); if (q && s - q[0] > 79200) h0 = q[1]; }).catch(() => { }); const f = () => J('https://api.gold-api.com/price/' + o.id).then(d => mine() && price(d.price, h0 ? (d.price / h0 - 1) * 100 : null, 'gold-api.com' + (h0 ? ' 24h' : '') + ' · ' + now(), 'USD/oz')).catch(() => { }); f(); tick = setInterval(f, 15000); }
  else { $('si').hidden = false; if (o.type === 't') lists().then(([, B]) => { const r = B.find(z => z[0] === o.id); if (r && mine() && +r[3]) { const c = +r[3], g = parseFloat(r[4]); const y = String(r[5]); price(c, g / (c - g) * 100, `${T.close} · ${r[2]} · ${+y.slice(0, -4) + 1911}/${y.slice(-4, -2)}/${y.slice(-2)}`, 'TWD'); } }); }
}
const star = () => { const on = cur && watch.includes(cur.id); $('star').setAttribute('aria-pressed', on); $('star').textContent = on ? '★' : '☆'; $('star').setAttribute('aria-label', T.watch); };
$('star').onclick = () => { watch = watch.includes(cur.id) ? watch.filter(x => x !== cur.id) : [...watch, cur.id]; store.set('watch', watch); star(); };
// ---- 啟動
$('lang').replaceChildren(...Object.entries(NAMES).map(([k, v]) => { const o = el('option', '', v); o.value = k; return o; })); $('lang').value = lang; $('lang').onchange = e => setLang(e.target.value);
syms = (await (await fetch('symbols.txt')).text()).trim().split('\n').map(l => { const [id, type, t, en, zh, al] = l.split('|'); return { id, type, tv: t, en, zh, al: (al || '').split(',').filter(Boolean) }; });
chrome(); J('data/domains.json').then(d => dom = d).catch(() => { }); await load(true).catch(() => { $('msg').textContent = T.none; }); if (location.hash) route();
setInterval(() => { if (!document.hidden) load().catch(() => { }); }, 45000); setInterval(fresh, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) load().catch(() => { }); }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { chrome(); if (cur) panel(); });
