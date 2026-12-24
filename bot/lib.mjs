import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export const LANGS = ['zh-TW', 'zh-CN', 'en', 'ja', 'ko', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'uk', 'pl', 'nl', 'tr', 'ar', 'fa', 'hi', 'bn', 'ur', 'id', 'ms', 'vi', 'th', 'tl', 'sw'];
export const SYMS = readFileSync(new URL('../site/symbols.txt', import.meta.url), 'utf8').trim().split('\n').map(l => {
  const [id, type, tv, en, zh, al] = l.split('|');
  return { id, type, tv, en, zh, al: (al || '').split(',').filter(Boolean) };
});
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
for (const s of SYMS) {
  const lat = s.al.filter(a => !cjk.test(a)), cj = s.al.filter(a => cjk.test(a));
  if (cjk.test(s.zh) && s.zh.length > 1 && !s.zh.includes('/')) cj.push(s.zh);
  const p = [];
  if (lat.length) p.push('(?<![\\p{L}\\p{N}])(?:' + lat.map(esc).join('|') + ')(?![\\p{L}\\p{N}])');
  if (cj.length) p.push(cj.map(esc).join('|'));
  s.re = p.length ? new RegExp(p.join('|'), 'iu') : null;
  // 股票代號只認「$NVDA」或「(NASDAQ: NVDA)」這種明確寫法
  s.tk = /^[A-Z]{2,5}$/.test(s.id) ? new RegExp('\\$' + s.id + '\\b|[(:]\\s?' + s.id + '\\)') : /^\d{4,6}$/.test(s.id) ? new RegExp('[(（]' + s.id + '[)）\\-.]') : null;
}
export const tagSyms = t => SYMS.filter(s => (s.re && s.re.test(t)) || (s.tk && s.tk.test(t))).map(s => s.id).slice(0, 8);
export const hid = u => createHash('sha1').update(u).digest('base64url').slice(0, 10);
export const normUrl = u => { try { const x = new URL(u); x.hash = ''; for (const k of [...x.searchParams.keys()]) if (/^(utm_|at_|cmpid|ref$|src$|source$|mod$|ftcamp|fbclid|gclid|xtor|traffic_source|cid$)/i.test(k)) x.searchParams.delete(k); return x.href; } catch { return ''; } };

// ---- 影響程度：關鍵字 → 分數與分類（同時看原文和英文翻譯）
const K = [
  [34, 'rate', /\b(fed|(cuts?|hikes?|raises?|holds?|slash(es)?) (interest )?rates|rate (hike|cut|decision)s?|interest rates?|fomc|federal reserve|the fed\b|central bank|monetary policy|quantitative (easing|tightening)|powell|lagarde)|升息|降息|利率決議|利率决议|聯準會|美联储|央行|利上げ|利下げ|日銀|기준금리/i],
  [32, 'infl', /\b(cpi|ppi|pce|inflation|consumer prices?)\b|通膨|通胀|物價|物价|物価|물가/i],
  [28, 'jobs', /\b(nonfarm|payrolls?|jobless claims|unemployment|jobs report)\b|非農|非农|失業率|失业率/i],
  [32, 'trade', /\b(tariffs?|trade (war|deal|talks)|export (controls?|ban|curbs)|sanctions?|embargo)\b|關稅|关税|貿易戰|贸易战|制裁|出口管制/i],
  [34, 'geo', /\b(war|invasion|missile|airstrikes?|air strikes?|ceasefire|military strike|strait of hormuz|nuclear|coup|martial law)\b|戰爭|战争|開戰|空襲|空袭|飛彈|导弹|停火|政變/i],
  [26, 'energy', /\b(opec\+?|crude|oil prices?|oil output|natural gas|lng)\b|原油|油價|油价|天然氣|天然气/i],
  [34, 'hack', /\b(hack(ed|ers?)?|exploit(ed)?|breach|stolen|drained|rug pull|withdrawals? (halted|suspended|paused))\b|駭客|黑客|被盜|被盗|漏洞攻擊|ハッキング|해킹/i],
  [30, 'reg', /\b(sec (sues|charges|approves|files)|lawsuit|antitrust|indict(ed|ment)|fraud|ban(s|ned)?|crackdown|regulat(or|ion)s?|etf)\b|監管|监管|起訴|起诉|反壟斷|反垄断|詐騙|規制/i],
  [28, 'earn', /\b(earnings|quarterly (results|profit|loss)|guidance|revenue|profit warning|dividends?|8-k)\b|財報|财报|營收|营收|獲利|盈利|決算|実적|실적/i],
  [32, 'corp', /\b(bankrupt(cy)?|insolven(t|cy)|default(s|ed)?|merger|acquir(e|es|ed|ition)|takeover|buyout|layoffs?|recall|ipo|delist(ed|ing)?|stock split|resigns?|steps down)\b|破產|破产|併購|并购|收購|收购|裁員|裁员|違約|违约|下市|退市|上市/i],
  [30, 'move', /\b(plunge[sd]?|crash(es|ed)?|soar(s|ed)?|surge[sd]?|tumble[sd]?|slump(s|ed)?|sell-?off|rall(y|ies|ied)|record (high|low)|circuit breaker|trading halt(ed)?|all-time high)\b|暴跌|崩盤|崩盘|暴漲|暴涨|大跌|大漲|大涨|熔斷|熔断|歷史新高|历史新高|急落|急騰|급락|급등/i],
  [22, 'macro', /\b(gdp|recession|pmi|retail sales|trade (deficit|surplus|balance)|debt ceiling|government shutdown|stimulus|bond yields?|treasury yields?)\b|衰退|景氣|经济增长|經濟成長|殖利率|收益率/i],
  [26, 'dis', /\b(earthquake|tsunami|hurricane|typhoon|eruption|pandemic|outbreak|state of emergency|blackout)\b|地震|海嘯|海啸|颱風|台风|疫情|停電/i],
  [14, 'mkt', /\b(stocks?|shares?|markets?|investors?|traders?|wall street|futures|currency|currencies|forex|crypto(currency|currencies)?|stablecoins?|bitcoin|economy|economic|imf|world bank|semiconductors?|chips?|ai)\b|股市|股票|股價|股价|外匯|外汇|匯率|汇率|加密貨幣|加密货币|虛擬貨幣|經濟|经济|市場|市场|投資|投资|半導體|半导体|株式|株価|為替|증시|환율|주가/i],
];
export function impact(text) { let s = 0; const c = []; for (const [w, k, re] of K) if (re.test(text)) { s += w; if (k !== 'mkt') c.push(k); } return { s, c }; }
const HEDGE = /\b(rumou?rs?|reportedly|allegedly|unconfirmed|sources? (say|said|familiar)|people familiar|might|could|considering|weighs?|mulls?|speculation)\b|傳出|据传|據傳|傳聞|传闻|疑似|恐將|恐将|或將|或将|可能|消息人士|據悉|据悉|網傳|网传|匿名|検討|か$|검토|소문/i;
const OPIN = /\b(opinion|analysis|predict(s|ion|ions)?|forecasts?|price target|here'?s why|should you|top \d+|best .{0,20}stocks?|could (hit|reach)|to the moon|buy now|will .{0,30}\?)|觀點|观点|預測|预测|分析|目標價|目标价|怎麼看|該買|專欄|予想|전망/i;
// 信任度：來源基礎分 + 其他獨立媒體佐證 − 不確定字眼；每一項都存起來給人看
export function trust(it, text, others) {
  const b = [['base', it.b0]]; let r = it.b0;
  if (others > 0 && it.k !== 'o') { const a = Math.min(12, others * 4); b.push(['conf', a, others]); r += a; }
  if (it.k !== 'o') {
    if (HEDGE.test(text) || /\bmay\b(?! \d)/.test(text)) { b.push(['hedge', -15]); r -= 15; }
    if (OPIN.test(text)) { b.push(['opin', -8]); r -= 8; }
  }
  const cap = it.k === 'o' ? 99 : it.k === 's' ? 45 : it.k === 'g' && it.b0 <= 45 ? 72 : 96;
  return { r: Math.max(5, Math.min(cap, r)), b };
}
