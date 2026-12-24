// 收集全球新聞標題與連結（不複製內文），合併進既有資料
import { writeFileSync, mkdirSync } from 'node:fs';
import { FEEDS, GDELT, MASTODON, DOMAINS } from './sources.mjs';
import { hid, normUrl, impact, tagSyms } from './lib.mjs';
const SITE = process.env.SITE_URL || '', UA = `MarketRadarBot/1.0 (+${SITE || 'https://github.com'}; Daniel20080525@users.noreply.github.com)`, SEC_UA = 'market-radar Daniel20080525@users.noreply.github.com';
const now = Math.floor(Date.now() / 1000), KEEP = 72 * 3600, MAX = 3500, health = {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', eacute: 'é', euro: '€', pound: '£' };
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m);
const clean = s => dec(dec(s)).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
async function get(url, ms = 15000) {
  const r = await fetch(url, { headers: { 'user-agent': url.includes('sec.gov') ? SEC_UA : UA, accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml, */*;q=0.5' }, signal: AbortSignal.timeout(ms), redirect: 'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = new Uint8Array(await r.arrayBuffer()), head = new TextDecoder('latin1').decode(buf.slice(0, 200));
  const cs = (head.match(/encoding=["']([\w-]+)/i) || (r.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1] || 'utf-8';
  let td; try { td = new TextDecoder(cs); } catch { td = new TextDecoder('utf-8'); }
  return td.decode(buf);
}
const tag = (x, ...n) => { for (const k of n) { const m = x.match(new RegExp(`<${k}(?:\\s[^>]*)?>([\\s\\S]*?)</${k}>`, 'i')); if (m) return m[1]; } return ''; };
export function parse(xml) {
  return (xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || []).map(x => {
    let link = clean(tag(x, 'link'));
    if (!/^https?:/.test(link)) { const a = [...x.matchAll(/<link\b([^>]*)>/gi)].map(m => m[1]); const p = a.find(v => /rel=["']alternate/i.test(v)) || a.find(v => !/rel=/i.test(v)) || a[0] || ''; link = dec((p.match(/href=["']([^"']+)/i) || [])[1] || ''); }
    if (!/^https?:/.test(link)) link = clean(tag(x, 'guid'));
    const d = Date.parse(clean(tag(x, 'pubDate', 'published', 'updated', 'dc:date', 'date')).replace(/\bZ\b$/, 'GMT').replace(/([+-]\d\d):?(\d\d)$/, '$1$2'));
    return { t: clean(tag(x, 'title')), u: link, p: isNaN(d) ? 0 : Math.floor(d / 1000) };
  }).filter(x => x.t && /^https?:/.test(x.u));
}
const out = [];
const push = (o, src) => {
  const u = normUrl(o.u); if (!u) return; const p = o.p && o.p <= now + 300 ? Math.min(o.p, now) : now;
  if (now - p > KEEP) return;
  const t = o.t.length > 260 ? o.t.slice(0, 257) + '…' : o.t; if (t.length < 8 && !/[\u3040-\u9fff\uac00-\ud7af]/.test(t)) return;
  out.push({ i: hid(u), t, l: src.lang, u, s: src.name, d: new URL(u).hostname.replace(/^www\./, ''), p, f: now, k: src.kind, b0: src.base });
};
async function feed(f) {
  const list = parse(await get(f.url)); let n = 0;
  for (const o of list.slice(0, 60)) {
    if (f.flag === 'g' && !impact(o.t).s && !tagSyms(o.t).length) continue;
    if (f.flag === 'k') { const m = o.t.match(/^8-K(?:\/A)? - (.+?) \((\d+)\)/); if (!m) continue; o.t = `${m[1]}: 8-K filing (material event)`; }
    push(o, f); n++;
  }
  if (!list.length) throw new Error('empty'); return n;
}
const GL = { English: 'en', Chinese: 'zh', ChineseT: 'zh', Japanese: 'ja', Korean: 'ko', Spanish: 'es', Portuguese: 'pt', French: 'fr', German: 'de', Italian: 'it', Russian: 'ru', Ukrainian: 'uk', Polish: 'pl', Dutch: 'nl', Turkish: 'tr', Arabic: 'ar', Persian: 'fa', Hindi: 'hi', Bengali: 'bn', Urdu: 'ur', Indonesian: 'id', Malay: 'ms', Vietnamese: 'vi', Thai: 'th', Greek: 'el', Romanian: 'ro', Swedish: 'sv', Czech: 'cs', Hungarian: 'hu', Bulgarian: 'bg', Hebrew: 'he', Danish: 'da', Norwegian: 'no', Finnish: 'fi' };
async function gdelt() {
  let n = 0; const r = Math.floor(now / 300);   // 每輪只查兩組，避免打擾對方伺服器
  for (const q of [GDELT[r % 5], GDELT[(r + 2) % 5]]) {
    try {
      const go = u => get(u, 25000), U = 'https://api.gdeltproject.org/api/v2/doc/doc?mode=artlist&format=json&maxrecords=120&timespan=2h&sort=datedesc&query=' + encodeURIComponent(q);
      const j = JSON.parse(await go(U).catch(async () => { await sleep(12000); return go(U); }));
      for (const a of j.articles || []) {
        const lang = GL[a.language]; if (!lang) continue; const t = clean(a.title || '').replace(/\s+([,.:;!?%])/g, '$1').replace(/(\d) ([.,]) (\d)/g, '$1$2$3');
        const im = impact(t); if (im.s < 14 && !tagSyms(t).length) continue;
        const m = (a.seendate || '').match(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/); const dm = (a.domain || '').replace(/^www\./, '');
        const root = Object.keys(DOMAINS).find(k => dm === k || dm.endsWith('.' + k));
        push({ t, u: a.url, p: m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) / 1000 : 0 }, { lang, name: dm, kind: 'g', base: root ? DOMAINS[root] : 45 }); n++;
      }
    } catch (e) { health['gdelt:' + q.slice(1, 14)] = String(e.message || e).slice(0, 80); }
    await sleep(8000);
  }
  return n;
}
async function mastodon() {
  let n = 0;
  for (const h of MASTODON) for (const a of JSON.parse(await get(`https://mastodon.social/api/v1/timelines/tag/${h}?limit=30`))) {
    const t = clean((a.content || '').replace(/<\/p>|<br\s*\/?>/gi, ' ')).replace(/https?:\/\/\S+/g, '').replace(/(#\S+\s*){3,}$/g, '').trim();
    if (a.sensitive || t.length < 30 || !a.url || a.account?.bot && t.length < 40) continue;
    const im = impact(t); if (im.s < 28) continue;
    push({ t: t.slice(0, 220), u: a.url, p: Date.parse(a.created_at) / 1000 | 0 }, { lang: (a.language || 'en').slice(0, 2), name: 'Mastodon @' + (a.account?.acct || '').slice(0, 40), kind: 's', base: (a.account?.followers_count || 0) > 5000 ? 32 : 22 }); n++;
  }
  return n;
}
async function twse() {   // 台灣證交所：上市公司每日重大訊息（官方）
  const j = JSON.parse(await get('https://openapi.twse.com.tw/v1/opendata/t187ap04_L', 20000)); let n = 0;
  for (const a of j) {
    const v = k => String(Object.entries(a).find(([q]) => q.trim() === k)?.[1] ?? '').trim(), d = v('發言日期'), h = v('發言時間').padStart(6, '0'), code = v('公司代號');
    if (d.length < 7) continue; const y = +d.slice(0, -4) + 1911;
    push({ t: `${v('公司名稱')}(${code})：${v('主旨').replace(/\s+/g, ' ')}`, u: `https://mops.twse.com.tw/mops/#/web/t05st02?co=${code}&d=${d}&t=${h}`, p: Date.UTC(y, +d.slice(-4, -2) - 1, +d.slice(-2), +h.slice(0, 2) - 8, +h.slice(2, 4)) / 1000 }, { lang: 'zh', name: '台灣證交所 重大訊息', kind: 'o', base: 97 }); n++;
  }
  return n;
}
async function lists() {   // 可搜尋的股票名單（美股、台股），台股附官方收盤價
  mkdirSync('dist/data', { recursive: true });
  try {   // 那斯達克官方代號表，涵蓋美國所有交易所
    const L = [], [n, o] = await Promise.all(['nasdaqlisted', 'otherlisted'].map(f => get(`https://www.nasdaqtrader.com/dynamic/SymDir/${f}.txt`, 30000)));
    const nm = s => s.replace(/ - (Class [A-Z] )?(Common|Ordinary|American Depositary).*$/i, '').replace(/ (Common Stock|Ordinary Shares?|Common Shares).*$/i, '').slice(0, 60);
    for (const l of n.split('\n').slice(1)) { const r = l.split('|'); if (r[1] && r[3] === 'N' && !/warrant|right|unit/i.test(r[1])) L.push([r[0], nm(r[1]), 'NASDAQ']); }
    const X = { N: 'NYSE', A: 'AMEX', P: 'AMEX', Z: 'CBOE', V: '' }; for (const l of o.split('\n').slice(1)) { const r = l.split('|'); if (r[1] && r[6] === 'N' && !/warrant|right|unit|preferred|depositary shares? each/i.test(r[1])) L.push([r[0], nm(r[1]), X[r[2]] ?? '']); }
    if (L.length < 3000) throw new Error('too short ' + L.length); writeFileSync('dist/data/us.json', JSON.stringify(L)); health.us = 'ok ' + L.length;
  } catch (e) { health.us = String(e.message); }
  const tw = [];
  try { const raw = await get('https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL', 30000), rows = raw.trim()[0] === '[' ? JSON.parse(raw) : raw.trim().split('\n').slice(1).map(l => { const c = l.trim().replace(/^"|"$/g, '').split(/","/); return { Date: c[0], Code: c[1], Name: c[2], ClosingPrice: (c[8] || '').replace(/,/g, ''), Change: c[9] }; }); for (const r of rows) if (/^\d{4,6}[A-Z]?$/.test(r.Code)) tw.push([r.Code, r.Name, 'TWSE', r.ClosingPrice, r.Change, r.Date]); health.twse_list = 'ok ' + tw.length; } catch (e) { health.twse_list = String(e.message); }
  try { let n = 0; for (const r of JSON.parse(await get('https://www.tpex.org.tw/openapi/v1/tpex_mainboard_daily_close_quotes', 30000))) if (/^\d{4}$/.test(r.SecuritiesCompanyCode)) { tw.push([r.SecuritiesCompanyCode, r.CompanyName, 'TPEX', r.Close, (r.Change || '').trim(), r.Date]); n++; } health.tpex_list = 'ok ' + n; } catch (e) { health.tpex_list = String(e.message); }
  if (tw.length) writeFileSync('dist/data/tw.json', JSON.stringify(tw));
  for (const f of ['us', 'tw']) if (!String(health[f === 'us' ? 'us' : 'twse_list']).startsWith('ok') && SITE) try { writeFileSync(`dist/data/${f}.json`, JSON.stringify(JSON.parse(await get(`${SITE}/data/${f}.json`)))); } catch { }
}
async function metals() {   // 黃金、白銀現貨報價，留 48 小時走勢給網站和手機小工具
  let h = {}; if (SITE) try { h = JSON.parse(await get(`${SITE}/data/px.json?v=${now}`)); } catch { }
  for (const s of ['XAU', 'XAG']) { const d = JSON.parse(await get('https://api.gold-api.com/price/' + s)); if (d.price > 0) h[s] = [...(h[s] || []).filter(p => now - p[0] < 172800), [now, +d.price.toFixed(3)]]; }
  mkdirSync('dist/data', { recursive: true }); writeFileSync('dist/data/px.json', JSON.stringify(h)); return h.XAU.length;
}
async function main() {
  let old = { items: [] };
  if (SITE) { const r = await fetch(`${SITE}/data/news.json?v=${now}`, { signal: AbortSignal.timeout(30000) }).catch(e => { throw new Error('讀不到上一版資料，先不更新：' + e.message); }); if (r.ok) old = await r.json(); else if (r.status !== 404) throw new Error('上一版資料 HTTP ' + r.status); }
  const q = [...FEEDS]; await Promise.all([gdelt().then(n => health.gdelt = 'ok ' + n), mastodon().then(n => health.mastodon = 'ok ' + n).catch(e => health.mastodon = String(e.message)), twse().then(n => health.twse = 'ok ' + n).catch(e => health.twse = String(e.message)), lists(), metals().then(n => health.metals = 'ok ' + n).catch(e => health.metals = String(e.message)),
  ...Array.from({ length: 10 }, async () => { let f; while ((f = q.shift())) try { health[f.key] = 'ok ' + await feed(f); } catch (e) { health[f.key] = String(e.cause?.code || e.message || e).slice(0, 80); } })]);
  const M = new Map(old.items.filter(x => now - x.p <= KEEP).map(x => [x.i, x])), seen = new Set([...M.values()].map(x => x.d + '|' + x.t)); let fresh = 0;
  for (const x of out) { const k = x.d + '|' + x.t; if (M.has(x.i) || seen.has(k)) continue; seen.add(k); M.set(x.i, x); fresh++; }
  let items = [...M.values()].sort((a, b) => b.p - a.p); const soc = items.filter(x => x.k === 's').slice(400), cut = new Set(soc); items = items.filter(x => !cut.has(x)).slice(0, MAX);
  mkdirSync('work', { recursive: true }); writeFileSync('work/raw.json', JSON.stringify({ items, health, fresh }));
  const bad = Object.entries(health).filter(([, v]) => !String(v).startsWith('ok')); console.log(`新增 ${fresh}，共 ${items.length}；來源正常 ${Object.keys(health).length - bad.length}，失敗 ${bad.length}`); for (const [k, v] of bad) console.log('  ✗', k, v);
  for (const [k, v] of Object.entries(health)) if (String(v).startsWith('ok')) process.stdout.write(`${k}:${String(v).slice(3)} `); console.log();
  if (!items.length) process.exit(1);
}
if (process.argv[1]?.endsWith('collect.mjs')) await main();
