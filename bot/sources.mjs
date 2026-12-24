// 代碼|名稱|網址|種類(o官方 m主流媒體 f財經媒體 c加密媒體 w企業新聞稿 s社群)|基礎信任度|語言|g=綜合新聞(只收跟市場有關的)
export const FEEDS = `
fed|Federal Reserve|https://www.federalreserve.gov/feeds/press_all.xml|o|97|en|
ecb|European Central Bank|https://www.ecb.europa.eu/rss/press.html|o|97|en|
boe|Bank of England|https://www.bankofengland.co.uk/rss/news|o|97|en|
boj|Bank of Japan|https://www.boj.or.jp/en/rss/whatsnew.xml|o|97|en|
rba|Reserve Bank of Australia|https://www.rba.gov.au/rss/rss-cb-media-releases.xml|o|97|en|
boc|Bank of Canada|https://www.bankofcanada.ca/content_type/press-releases/feed/|o|97|en|
snb|Swiss National Bank|https://www.snb.ch/public/en/rss/pressrel|o|97|en|
rbi|Reserve Bank of India|https://rbi.org.in/pressreleases_rss.xml|o|97|en|
bis|BIS|https://www.bis.org/doclist/all_pressrels.rss|o|96|en|
sec|U.S. SEC|https://www.sec.gov/news/pressreleases.rss|o|97|en|
sec8k|SEC EDGAR 8-K|https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&company=&dateb=&owner=include&count=100&output=atom|o|97|en|k
cftc|U.S. CFTC|https://www.cftc.gov/RSS/RSSGP/rssgp.xml|o|97|en|
eia|U.S. EIA|https://www.eia.gov/rss/press_rss.xml|o|97|en|
bls|U.S. BLS|https://www.bls.gov/feed/bls_latest.rss|o|97|en|
un|UN News|https://news.un.org/feed/subscribe/en/news/all/rss.xml|o|92|en|g
bbc|BBC Business|https://feeds.bbci.co.uk/news/business/rss.xml|m|88|en|
bbcw|BBC World|https://feeds.bbci.co.uk/news/world/rss.xml|m|88|en|g
cnbc|CNBC|https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114|m|86|en|
cnbcf|CNBC Finance|https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664|m|86|en|
mw|MarketWatch|https://feeds.content.dowjones.io/public/rss/mw_realtimeheadlines|m|84|en|
wsj|WSJ Markets|https://feeds.content.dowjones.io/public/rss/RSSMarketsMain|m|88|en|
nyt|NYT Business|https://rss.nytimes.com/services/xml/rss/nyt/Business.xml|m|87|en|
gua|The Guardian Business|https://www.theguardian.com/uk/business/rss|m|85|en|
ft|Financial Times|https://www.ft.com/markets?format=rss|m|89|en|
yf|Yahoo Finance|https://finance.yahoo.com/news/rssindex|f|76|en|
inv|Investing.com|https://www.investing.com/rss/news.rss|f|75|en|
fxs|FXStreet|https://www.fxstreet.com/rss/news|f|74|en|
ivl|investingLive|https://investinglive.com/feed|f|75|en|
aj|Al Jazeera|https://www.aljazeera.com/xml/rss/all.xml|m|80|en|g
scmp|South China Morning Post|https://www.scmp.com/rss/92/feed|m|80|en|
nikkei|Nikkei Asia|https://asia.nikkei.com/rss/feed/nar|m|87|en|g
cnasg|CNA Business|https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6936|m|84|en|
st|The Straits Times|https://www.straitstimes.com/news/business/rss.xml|m|84|en|
et|Economic Times|https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms|f|76|en|
mint|Mint|https://www.livemint.com/rss/markets|f|76|en|
dw|Deutsche Welle|https://rss.dw.com/rdf/rss-en-bus|m|86|en|
f24|France 24|https://www.france24.com/en/business-tech/rss|m|84|en|
arab|Arab News|https://www.arabnews.com/cat/2/rss.xml|m|74|en|
bkk|Bangkok Post|https://www.bangkokpost.com/rss/data/business.xml|m|76|en|
bday|BusinessDay Nigeria|https://businessday.ng/feed/|f|70|en|g
n24|News24|https://feeds.24.com/articles/business/top/rss|m|74|en|
abc|ABC Australia|https://www.abc.net.au/news/feed/51892/rss.xml|m|85|en|
hb|Handelsblatt|https://www.handelsblatt.com/contentexport/feed/finanzen|m|84|de|
ts|Tagesschau Wirtschaft|https://www.tagesschau.de/wirtschaft/index~rss2.xml|m|87|de|
lm|Le Monde Économie|https://www.lemonde.fr/economie/rss_full.xml|m|85|fr|
sole|Il Sole 24 Ore|https://www.ilsole24ore.com/rss/finanza.xml|m|83|it|
exp|Expansión|https://e00-expansion.uecdn.es/rss/mercados.xml|m|80|es|
elp|El País Economía|https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada|m|84|es|
info|InfoMoney|https://www.infomoney.com.br/feed/|f|74|pt|g
g1|G1 Economia|https://g1.globo.com/rss/g1/economia/|m|80|pt|
rbc|RBC|https://rssexport.rbc.ru/rbcnews/news/30/full.rss|m|64|ru|g
bht|Bloomberg HT|https://www.bloomberght.com/rss|f|76|tr|
antara|ANTARA|https://www.antaranews.com/rss/ekonomi.xml|m|72|id|
vnx|VnExpress|https://vnexpress.net/rss/kinh-doanh.rss|m|74|vi|
nhk|NHK|https://www3.nhk.or.jp/rss/news/cat5.xml|m|88|ja|
yna|Yonhap|https://www.yna.co.kr/rss/economy.xml|m|85|ko|
cnat|中央社財經|https://feeds.feedburner.com/rsscna/finance|m|85|zh|
ltn|自由財經|https://news.ltn.com.tw/rss/business.xml|m|76|zh|
udn|經濟日報|https://money.udn.com/rssfeed/news/1001/5590?ch=money|f|80|zh|
udni|經濟日報國際|https://money.udn.com/rssfeed/news/1001/5588?ch=money|f|80|zh|
ytw|Yahoo 股市|https://tw.stock.yahoo.com/rss?category=news|f|74|zh|
tn|科技新報|https://finance.technews.tw/feed/|f|75|zh|
rthk|香港電台財經|https://rthk.hk/rthk/news/rss/c_expressnews_cfinance.xml|m|80|zh|
cns|中新網財經|https://www.chinanews.com.cn/rss/finance.xml|m|68|zh|
k36|36氪|https://36kr.com/feed|f|68|zh|g
cd|CoinDesk|https://www.coindesk.com/arc/outboundfeeds/rss/|c|76|en|
ctg|Cointelegraph|https://cointelegraph.com/rss|c|70|en|
dec|Decrypt|https://decrypt.co/feed|c|72|en|
tb|The Block|https://www.theblock.co/rss.xml|c|75|en|
bm|Bitcoin Magazine|https://bitcoinmagazine.com/feed|c|64|en|
bt|動區動趨|https://www.blocktempo.com/feed/|c|68|zh|
cp|CoinPost|https://coinpost.jp/?feed=rss2|c|68|ja|
prn|PR Newswire|https://www.prnewswire.com/rss/financial-services-latest-news/financial-services-latest-news-list.rss|w|70|en|
gnw|GlobeNewswire|https://www.globenewswire.com/RssFeed/orgclass/1/feedTitle/GlobeNewswire%20-%20News%20about%20Public%20Companies|w|70|en|
`.trim().split('\n').map(l => { const [key, name, url, kind, base, lang, flag] = l.split('|'); return { key, name, url, kind, base: +base, lang, flag }; });

// GDELT 全球新聞資料庫（上百國、65 種語言）
export const GDELT = [
  '("stock market" OR "central bank" OR "interest rate" OR inflation OR tariffs OR recession)',
  '(bitcoin OR ethereum OR cryptocurrency OR stablecoin OR "crypto exchange")',
  '("oil price" OR OPEC OR "gold price" OR sanctions OR "trade deal" OR "export controls")',
  '(earnings OR bankruptcy OR merger OR acquisition OR "profit warning") (shares OR stock)',
  '("foreign exchange" OR "currency intervention" OR devaluation OR "exchange rate" OR yen OR yuan)',
];
export const MASTODON = ['bitcoin', 'crypto', 'stocks', 'economy', 'forex', 'investing'];

// GDELT 網域 → 信任度（不在表上的一律 45）
export const DOMAINS = { 'reuters.com': 92, 'apnews.com': 92, 'bloomberg.com': 90, 'ft.com': 89, 'wsj.com': 88, 'bbc.com': 88, 'bbc.co.uk': 88, 'nytimes.com': 87, 'cnbc.com': 86, 'theguardian.com': 85, 'washingtonpost.com': 85, 'economist.com': 88, 'npr.org': 86, 'cnn.com': 80, 'marketwatch.com': 84, 'barrons.com': 84, 'axios.com': 82, 'politico.com': 82, 'businessinsider.com': 72, 'forbes.com': 70, 'fortune.com': 78, 'finance.yahoo.com': 76, 'yahoo.com': 72, 'investing.com': 75, 'seekingalpha.com': 60, 'fool.com': 58, 'benzinga.com': 66, 'zerohedge.com': 35, 'coindesk.com': 76, 'cointelegraph.com': 70, 'theblock.co': 75, 'decrypt.co': 72, 'nikkei.com': 88, 'asahi.com': 84, 'yna.co.kr': 85, 'koreaherald.com': 78, 'scmp.com': 80, 'straitstimes.com': 84, 'channelnewsasia.com': 84, 'cna.com.tw': 85, 'udn.com': 78, 'ltn.com.tw': 76, 'chinatimes.com': 70, 'cnyes.com': 78, 'caixin.com': 82, 'xinhuanet.com': 66, 'chinadaily.com.cn': 65, 'globaltimes.cn': 55, 'thehindu.com': 82, 'economictimes.indiatimes.com': 76, 'livemint.com': 76, 'dw.com': 86, 'spiegel.de': 84, 'handelsblatt.com': 84, 'faz.net': 85, 'lemonde.fr': 85, 'lesechos.fr': 84, 'elpais.com': 84, 'expansion.com': 80, 'ilsole24ore.com': 83, 'corriere.it': 80, 'globo.com': 80, 'folha.uol.com.br': 82, 'aljazeera.com': 80, 'abc.net.au': 85, 'afr.com': 85, 'cbc.ca': 85, 'theglobeandmail.com': 84, 'rt.com': 30, 'sputniknews.com': 28, 'tass.com': 50, 'dailymail.co.uk': 52, 'thesun.co.uk': 45, 'nypost.com': 58 };
