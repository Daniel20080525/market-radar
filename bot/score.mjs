import { createHash } from 'node:crypto';
// 計算信任度、影響程度、相關商品，輸出網站資料
import { readFileSync, writeFileSync, cpSync, mkdirSync, existsSync } from 'node:fs';
import { DOMAINS } from './sources.mjs';
import { impact, tagSyms, trust, SYMS } from './lib.mjs';
const { items, health } = JSON.parse(readFileSync('work/raw.json', 'utf8'));
const tr = l => existsSync(`dist/data/tr/${l}.json`) ? JSON.parse(readFileSync(`dist/data/tr/${l}.json`, 'utf8')) : {};
const EN = tr('en'), ZH = tr('zh-TW'), STOP = new Set('the a an of to in on for and or as at by with from is are was were be its it that this after over amid says said new will has have'.split(' '));
const tok = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}%.\s]/gu, ' ').split(/\s+/).map(w => w.replace(/\.$/, '').replace(/(ing|ed|es|s)$/, '')).filter(w => w.length > 2 && !STOP.has(w)));
for (const x of items) { x._e = x.l === 'en' ? x.t : EN[x.i] || ''; x._k = tok(x._e || x.t); }
// 佐證：36 小時內、不同網域、標題夠像（跨語言用英文翻譯比）
const inv = new Map(); items.forEach((x, n) => { if (x.k !== 's') for (const w of x._k) (inv.get(w) || inv.set(w, []).get(w)).push(n); });
items.forEach((x, n) => {
  const c = new Map(); for (const w of x._k) { const L = inv.get(w); if (!L) continue; if (L.length < 260 || L.length < items.length * .04) for (const m of L) if (m !== n) c.set(m, (c.get(m) || 0) + 1); }
  const ds = new Map(); for (const [m, k] of c) { const y = items[m]; if (k < 4 || y.d === x.d || y.s === x.s || Math.abs(y.p - x.p) > 129600) continue; const j = k / (x._k.size + y._k.size - k); if (j >= .42) ds.set(y.d, m); }
  x._o = ds.size; x._c = [...ds.values()].map(m => items[m].i).slice(0, 5);
});
const TYPE = Object.fromEntries(SYMS.map(s => [s.id, s.type]));
const res = items.map(x => {
  const txt = x.t + ' ' + x._e + ' ' + (ZH[x.i] || ''), im = impact(x.t + ' ' + x._e), y = tagSyms(txt), { r, b } = trust(x, x.t + ' ' + x._e, x._o);
  let m = im.s * .8 + Math.min(12, y.length * 4) + (x.k === 'o' ? 10 : 0) + Math.min(16, x._o * 5); if (/8-K filing/.test(x.t)) m = Math.max(m, 34); if (x.k === 's') m *= .6;
  const a = new Set(y.map(s => ({ c: 'c', s: 's', t: 's', i: 's', x: 'x', m: 'm', b: 'e' })[TYPE[s]]));
  if (im.c.some(c => ['rate', 'infl', 'jobs', 'macro', 'trade', 'geo', 'dis'].includes(c))) a.add('e'); if (im.c.includes('energy')) a.add('m'); if (im.c.some(c => ['earn', 'corp'].includes(c)) || x.s === '台灣證交所 重大訊息') a.add('s');
  if (/crypto|bitcoin|blockchain|stablecoin|defi|加密|虛擬貨幣|区块链|區塊鏈/i.test(txt)) a.add('c'); if (/forex|currency|exchange rate|外匯|外汇|匯率|汇率/i.test(txt)) a.add('x');
  return { i: x.i, t: x.t, l: x.l, u: x.u, s: x.s, d: x.d, p: x.p, f: x.f, k: x.k, b0: x.b0, r, b, m: Math.round(Math.min(100, m)), y, g: im.c.slice(0, 4), a: [...a].join(''), ...(x._c.length ? { c: x._c } : {}) };
});
mkdirSync('dist/data', { recursive: true });
const u = Math.floor(Date.now() / 1000);
writeFileSync('dist/data/news.json', JSON.stringify({ u, items: res }));
// 給手機小工具用的精簡版：每個商品最新 12 則 + 全市場最重要 30 則
const lite = x => ({ i: x.i, t: ZH[x.i] || x.t, o: x.t, e: x._e || x.t, u: x.u, s: x.s, p: x.p, r: x.r, m: x.m }), by = { ALL: [] }, E2 = new Map(items.map(x => [x.i, x]));
const L = res.filter(x => x.k !== 's' && x.r >= 40).map(x => ({ ...x, _e: E2.get(x.i)._e }));
by.ALL = L.filter(x => u - x.p < 43200).sort((a, b) => (b.m - (u - b.p) / 900) - (a.m - (u - a.p) / 900)).slice(0, 30).map(lite);
for (const s of SYMS) by[s.id] = L.filter(x => x.y.includes(s.id)).slice(0, 12).map(lite);
const PX = existsSync('dist/data/px.json') ? JSON.parse(readFileSync('dist/data/px.json', 'utf8')) : {};
mkdirSync('dist/data/w', { recursive: true }); for (const [k, v] of Object.entries(by)) { const h = PX[k]?.filter(p => u - p[0] < 86400), st = h && Math.max(1, Math.ceil(h.length / 48)); writeFileSync(`dist/data/w/${k}.json`, JSON.stringify({ u, ...(h?.length ? { h: h.filter((_, i) => (h.length - 1 - i) % st === 0) } : {}), n: v })); }
writeFileSync('dist/data/domains.json', JSON.stringify(DOMAINS));
writeFileSync('dist/data/status.json', JSON.stringify({ u, count: res.length, health }));
cpSync('site', 'dist', { recursive: true });
// 檔名加版本號，更新後訪客不會拿到新舊混用的快取
const V = createHash('sha1').update(['app.js', 'i18n.js', 'style.css', 'symbols.txt', 'index.html'].map(f => readFileSync('site/' + f)).join('')).digest('hex').slice(0, 8);
writeFileSync('dist/index.html', readFileSync('site/index.html', 'utf8').replace('"app.js"', `"app.js?v=${V}"`).replace('"style.css"', `"style.css?v=${V}"`));
writeFileSync('dist/app.js', readFileSync('site/app.js', 'utf8').replace("'./i18n.js'", `'./i18n.js?v=${V}'`).replace("'symbols.txt'", `'symbols.txt?v=${V}'`));
const q = res.filter(x => u - x.f < 900).length, hi = res.filter(x => x.m >= 50).length; console.log(`輸出 ${res.length} 則，高影響 ${hi}，有佐證 ${res.filter(x => x.c).length}，本輪新 ${q}`);
for (const x of [...res].sort((a, b) => b.m - a.m).slice(0, 14)) console.log(x.m, x.r + '%', x.s, '|', (ZH[x.i] || x.t).slice(0, 80), x.y.join(','));
