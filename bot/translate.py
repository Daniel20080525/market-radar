# 用開源模型 NLLB-200 在 GitHub 的機器上翻譯標題，不需要金鑰；時間不夠就下一輪繼續
import json, os, re, time, unicodedata, urllib.request
SITE = os.environ.get('SITE_URL', ''); BUDGET = float(os.environ.get('TRANSLATE_SECONDS', '100'))
raw = json.load(open('work/raw.json', encoding='utf-8')); items = raw['items']; ids = {x['i'] for x in items}
N = dict(en='eng_Latn', zh='zho_Hans', ja='jpn_Jpan', ko='kor_Hang', es='spa_Latn', pt='por_Latn', fr='fra_Latn', de='deu_Latn', it='ita_Latn', ru='rus_Cyrl', uk='ukr_Cyrl', pl='pol_Latn', nl='nld_Latn', tr='tur_Latn', ar='arb_Arab', fa='pes_Arab', hi='hin_Deva', bn='ben_Beng', ur='urd_Arab', id='ind_Latn', ms='zsm_Latn', vi='vie_Latn', th='tha_Thai', tl='tgl_Latn', sw='swh_Latn', el='ell_Grek', ro='ron_Latn', sv='swe_Latn', cs='ces_Latn', hu='hun_Latn', bg='bul_Cyrl', he='heb_Hebr', da='dan_Latn', no='nob_Latn', fi='fin_Latn')
OUT = ['en', 'zh', 'ja', 'ko', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'uk', 'pl', 'nl', 'tr', 'ar', 'fa', 'hi', 'bn', 'ur', 'id', 'ms', 'vi', 'th', 'tl', 'sw']
VER = 3   # 翻譯方式改版時加 1，舊翻譯會重做
def old(name):
    try:
        with urllib.request.urlopen(f'{SITE}/data/tr/{name}.json?v={int(time.time())}', timeout=20) as r: return json.load(r)
    except Exception as e: print('沒有舊翻譯', name, str(e)[:60]); return {}
# ---- 財經新聞的數字不能錯：翻譯前後的數字對不上就不採用，網站會直接顯示原文
UNIT = {'k': 1e3, 'thousand': 1e3, 'm': 1e6, 'mn': 1e6, 'million': 1e6, 'bn': 1e9, 'b': 1e9, 'billion': 1e9, 'tn': 1e12, 'trillion': 1e12, '千': 1e3, '万': 1e4, '百万': 1e6, '千万': 1e7, '亿': 1e8, '十亿': 1e9, '百亿': 1e10, '千亿': 1e11, '万亿': 1e12, '兆': 1e12, '萬': 1e4, '億': 1e8, '百萬': 1e6, '千萬': 1e7, '十億': 1e9, '百億': 1e10, '千億': 1e11, '萬億': 1e12, '만': 1e4, '억': 1e8, '조': 1e12, '천만': 1e7, '百万': 1e6}
UR = r'(?:\s?(trillion|billion|million|thousand|bn|tn|mn|[kmb](?![a-z])|百万|百萬|千万|千萬|천만|十亿|十億|百亿|百億|千亿|千億|万亿|萬億|千|万|萬|만|亿|億|억|兆|조))?'
def west(t): return ''.join(str(unicodedata.digit(c)) if c.isdigit() and unicodedata.digit(c, None) is not None else c for c in t)
def values(t):
    out = []
    for n, u in re.findall(r'(\d[\d,]*(?:\.\d+)?)' + UR, west(t), re.I):
        try: out.append(float(n.replace(',', '')) * UNIT.get(u.lower(), 1))
        except ValueError: pass
    return out
def digits(t): return {d for d in (re.sub(r'[.,\s\u00a0\u202f\u066b\u066c]', '', x) for x in re.findall(r'\d[\d.,\u00a0\u202f\u066b\u066c]*', west(t))) if d and int(d) > 12}
USD = re.compile(r'\$|dollar|usd|美元|美金|달러|ドル|d[óo]lar|доллар|долар|دولار|डॉलर|ডলার|ดอลลาร์|đô la', re.I); BIG = re.compile(r'million|billion|trillion|[万萬만亿億억兆조]|\d\s?(bn|mn|tn)\b|mill|mrd|milliard|млн|млрд|milyar|milyon|juta|miliar|tỷ|triệu', re.I)
CJ = ('en', 'zh', 'ja', 'ko')
def good(src, out, sl, tl):
    if not out or '\u2047' in out or '<unk>' in out or len(out) > 420: return False
    if len(out) > 12 and len(set(out)) < 6 or re.search(r'(.{3,}?)\1{3,}', out): return False
    if USD.search(out) and not USD.search(src): return False      # 憑空多出「美元」
    if sl in CJ and tl in CJ:
        a, b = values(src), values(out); near = lambda v, L: any(abs(v - w) <= .011 * max(abs(v), abs(w), 1e-9) for w in L)
        return all(v <= 12 or near(v, b) for v in a) and all(v <= 12 or near(v, a) for v in b)
    x, y = digits(src), digits(out)
    if x == y: return not (sl in CJ and sl != 'en' and BIG.search(src))
    z = lambda S: {d.rstrip('0') for d in S}
    return bool(BIG.search(src) or BIG.search(out)) and sl == 'en' and z(x) == z(y)
def pre(t):   # $47K → $47,000，1.5bn → 1.5 billion，模型比較不會看錯
    t = re.sub(r'(\d+(?:\.\d+)?)\s?[Kk]\b', lambda m: f"{float(m[1]) * 1000:,.0f}", t)
    t = re.sub(r'(\d)\s?(bn|B)\b', r'\1 billion', t); t = re.sub(r'(\d)\s?(tn|T)\b', r'\1 trillion', t); return re.sub(r'(\d)\s?(mn|m|M)\b', r'\1 million', t)
same = old('_v').get('v') == VER; T = {}; BAD = {l: set(v) & ids for l, v in old('_bad').items()} if same else {}; by = {x['i']: x for x in items}
for l in OUT:
    BAD.setdefault(l, set()); raw_t = old('zh-CN' if l == 'zh' else l) if same or l != 'zh' else {}
    T[l] = {k: v for k, v in raw_t.items() if k in ids and by[k]['l'] != l and (l == 'zh' or good(pre(by[k]['t']), v, by[k]['l'], l) or l != 'en' and by[k]['l'] != 'en' and k in T['en'] and good(T['en'][k], v, 'en', l))}
done = 0; t0 = time.time()
try:
    import ctranslate2, sentencepiece as spm
    from huggingface_hub import snapshot_download
    cpu = os.cpu_count() or 4
    d = snapshot_download('skywood/nllb-200-distilled-600M-ct2-int8', allow_patterns=['model.bin', 'config.json', 'shared_vocabulary.json', 'sentencepiece.bpe.model'])
    sp = spm.SentencePieceProcessor(model_file=d + '/sentencepiece.bpe.model'); tr = ctranslate2.Translator(d, device='cpu', compute_type='int8', inter_threads=2, intra_threads=max(1, cpu // 2))
    z = snapshot_download('gaudi/opus-mt-en-zh-ctranslate2', allow_patterns=['*.bin', '*.json', '*.spm'])
    zs1, zs2 = spm.SentencePieceProcessor(model_file=z + '/source.spm'), spm.SentencePieceProcessor(model_file=z + '/target.spm'); zt1 = ctranslate2.Translator(z, device='cpu', compute_type='int8', inter_threads=2, intra_threads=max(1, cpu // 2))
    t0 = time.time()
    def put(x, src, out, tgt):
        out = re.sub(r'^[-–—\s]+', '', out).strip()
        if good(src, out, 'en' if tgt == 'zh' or x['l'] == 'en' or src == T['en'].get(x['i']) else x['l'], tgt): T[tgt][x['i']] = out
        else: BAD[tgt].add(x['i'])
    def run(batch, tgt):
        if tgt == 'zh':   # 中文：專門的英翻中模型（其他語言先經過英文）
            S = [pre(x['t'] if x['l'] == 'en' else T['en'][x['i']]) for x in batch]
            res = zt1.translate_batch([['>>cmn_Hans<<'] + zs1.encode(s, out_type=str)[:180] + ['</s>'] for s in S], beam_size=4, max_batch_size=1024, batch_type='tokens', max_decoding_length=160, repetition_penalty=1.1, no_repeat_ngram_size=5)
            for x, s, r in zip(batch, S, res): put(x, s, zs2.decode([p for p in r.hypotheses[0] if not p.startswith('>>') and p != '</s>']), 'zh')
            return
        via = [tgt != 'en' and x['l'] != 'en' and x['i'] in T['en'] for x in batch]
        S = [T['en'][x['i']] if v else pre(x['t'].replace('台積電', 'TSMC')) for x, v in zip(batch, via)]
        res = tr.translate_batch([[N['en' if v else x['l']]] + sp.encode(s, out_type=str)[:180] + ['</s>'] for x, s, v in zip(batch, S, via)], target_prefix=[[N[tgt]]] * len(batch), beam_size=2, max_batch_size=1024, batch_type='tokens', max_decoding_length=160, repetition_penalty=1.1, no_repeat_ngram_size=4)
        for x, s, r in zip(batch, S, res): put(x, s, sp.decode([p for p in r.hypotheses[0] if p != N[tgt]]), tgt)
    ok = [x for x in items if x['l'] in N and x['k'] != 's']
    todo = {t: [x for x in ok if x['l'] != t and x['i'] not in T[t] and x['i'] not in BAD[t]][: (9999 if t in ('en', 'zh') else 250)] for t in OUT}
    def zh_ready(): return [x for x in todo['zh'] if x['l'] == 'en' or x['i'] in T['en']]
    while time.time() - t0 < BUDGET:
        b, todo['en'] = todo['en'][:96], todo['en'][96:]
        if b: run(b, 'en'); done += len(b)
        b = zh_ready()[:256]; k = {x['i'] for x in b}; todo['zh'] = [x for x in todo['zh'] if x['i'] not in k]
        if b: run(b, 'zh'); done += len(b)
        if todo['en'] or zh_ready(): continue
        rest = [t for t in OUT if t not in ('en', 'zh') and todo[t]]
        if not rest: break
        for t in rest:
            b, todo[t] = todo[t][:32], todo[t][32:]; run(b, t); done += len(b)
            if time.time() - t0 > BUDGET: break
    print(f'翻譯 {done} 則，{time.time()-t0:.0f} 秒；數字或字元對不上而不採用：', {k: len(v) for k, v in BAD.items() if v}, '待翻：', {k: len(v) for k, v in todo.items() if v})
except Exception as e:
    print('翻譯略過：', repr(e)[:300])
os.makedirs('dist/data/tr', exist_ok=True)
try:
    from opencc import OpenCC
    tw, cn = OpenCC('s2twp'), OpenCC('t2s')
except Exception as e:
    print('opencc 略過', e); tw = cn = None
TW = {'特朗普': '川普', '美聯儲': '聯準會', '英偉達': '輝達', '通貨膨脹': '通膨', '加息': '升息', '減息': '降息', '特斯拉汽車': '特斯拉', '歐佩克': 'OPEC', '以太坊': '以太幣', '位元幣': '比特幣', '華盛頓郵報': '華盛頓郵報', '聯邦儲備局': '聯準會', '聯邦儲備委員會': '聯準會', '標準普爾': '標普', '納斯達克': '那斯達克', '迪拜': '杜拜', '沙特': '沙烏地'}
def taiwan(v):
    v = tw.convert(v) if tw else v
    for a, b in TW.items(): v = v.replace(a, b)
    return v
zt, zs = {}, {}
for k, v in T['zh'].items(): zs[k] = v; zt[k] = taiwan(v)
for x in items:
    if x['l'] == 'zh' and cn:   # 簡繁互轉不是翻譯，只在字形不同時存
        a, b = cn.convert(x['t']), tw.convert(x['t'])
        if a != x['t']: zs[x['i']] = a
        elif b != x['t']: zt[x['i']] = b
T['zh-CN'], T['zh-TW'] = zs, zt; del T['zh']
json.dump({'v': VER}, open('dist/data/tr/_v.json', 'w')); json.dump({k: sorted(v) for k, v in BAD.items()}, open('dist/data/tr/_bad.json', 'w'))
for l, m in T.items(): json.dump(m, open(f'dist/data/tr/{l}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
raw['health']['translate'] = f'ok {done}'; json.dump(raw, open('work/raw.json', 'w', encoding='utf-8'), ensure_ascii=False)
