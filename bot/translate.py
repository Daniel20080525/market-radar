# 用開源模型 NLLB-200 在 GitHub 的機器上翻譯標題，不需要金鑰；時間不夠就下一輪繼續
import json, os, time, urllib.request
SITE = os.environ.get('SITE_URL', ''); BUDGET = float(os.environ.get('TRANSLATE_SECONDS', '100'))
raw = json.load(open('work/raw.json', encoding='utf-8')); items = raw['items']; ids = {x['i'] for x in items}
N = dict(en='eng_Latn', zh='zho_Hans', ja='jpn_Jpan', ko='kor_Hang', es='spa_Latn', pt='por_Latn', fr='fra_Latn', de='deu_Latn', it='ita_Latn', ru='rus_Cyrl', uk='ukr_Cyrl', pl='pol_Latn', nl='nld_Latn', tr='tur_Latn', ar='arb_Arab', fa='pes_Arab', hi='hin_Deva', bn='ben_Beng', ur='urd_Arab', id='ind_Latn', ms='zsm_Latn', vi='vie_Latn', th='tha_Thai', tl='tgl_Latn', sw='swh_Latn', el='ell_Grek', ro='ron_Latn', sv='swe_Latn', cs='ces_Latn', hu='hun_Latn', bg='bul_Cyrl', he='heb_Hebr', da='dan_Latn', no='nob_Latn', fi='fin_Latn')
OUT = ['en', 'zh', 'ja', 'ko', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'uk', 'pl', 'nl', 'tr', 'ar', 'fa', 'hi', 'bn', 'ur', 'id', 'ms', 'vi', 'th', 'tl', 'sw']
T = {}
for l in OUT:
    T[l] = {}
    for tag in (['zh-CN'] if l == 'zh' else [l]):
        try:
            with urllib.request.urlopen(f'{SITE}/data/tr/{tag}.json?v={int(time.time())}', timeout=20) as r:
                T[l] = {k: v for k, v in json.load(r).items() if k in ids}
        except Exception as e: print('沒有舊翻譯', tag, str(e)[:60])
done = 0; t0 = time.time()
try:
    import ctranslate2, sentencepiece as spm
    from huggingface_hub import snapshot_download
    d = snapshot_download('skywood/nllb-200-distilled-600M-ct2-int8', allow_patterns=['model.bin', 'config.json', 'shared_vocabulary.json', 'sentencepiece.bpe.model'])
    sp = spm.SentencePieceProcessor(model_file=d + '/sentencepiece.bpe.model')
    tr = ctranslate2.Translator(d, device='cpu', compute_type='int8', inter_threads=2, intra_threads=max(1, (os.cpu_count() or 4) // 2))
    t0 = time.time()
    def run(batch, tgt):
        src = [[N[x['l']]] + sp.encode(x['t'].replace('台積電', 'TSMC'), out_type=str)[:180] + ['</s>'] for x in batch]
        res = tr.translate_batch(src, target_prefix=[[N[tgt]]] * len(batch), beam_size=2, max_batch_size=1024, batch_type='tokens', max_decoding_length=160, repetition_penalty=1.1, no_repeat_ngram_size=4)
        for x, r in zip(batch, res):
            s = sp.decode([p for p in r.hypotheses[0] if p != N[tgt]]).strip()
            if s and len(s) < 420: T[tgt][x['i']] = s
    ok = [x for x in items if x['l'] in N]
    # 先英文、中文（全部），再依重要度輪流翻其他語言的最新新聞
    for tgt in OUT:
        todo = [x for x in ok if x['l'] != tgt and x['i'] not in T[tgt] and x['k'] != 's'][: (9999 if tgt in ('en', 'zh') else 250)]
        T.setdefault('_todo', {})[tgt] = todo
    todo = T.pop('_todo'); step = 0
    while time.time() - t0 < BUDGET and any(todo.values()):
        for tgt in OUT:
            if tgt not in ('en', 'zh') and (len(todo['en']) > 200 or len(todo['zh']) > 200): continue
            n = 96 if tgt in ('en', 'zh') else 32
            b, todo[tgt] = todo[tgt][:n], todo[tgt][n:]
            if b: run(b, tgt); done += len(b)
            if time.time() - t0 > BUDGET: break
    print(f'翻譯 {done} 則，{time.time()-t0:.0f} 秒；待翻：', {k: len(v) for k, v in todo.items() if v})
except Exception as e:
    print('翻譯略過：', repr(e)[:300])
os.makedirs('dist/data/tr', exist_ok=True)
try:
    from opencc import OpenCC
    tw, cn = OpenCC('s2twp'), OpenCC('t2s')
except Exception as e:
    print('opencc 略過', e); tw = cn = None
zt, zs = {}, {}
for k, v in T['zh'].items(): zs[k] = v; zt[k] = tw.convert(v) if tw else v
for x in items:
    if x['l'] == 'zh' and cn:   # 簡繁互轉不是翻譯，只在字形不同時存
        a, b = cn.convert(x['t']), tw.convert(x['t'])
        if a != x['t']: zs[x['i']] = a
        elif b != x['t']: zt[x['i']] = b
T['zh-CN'], T['zh-TW'] = zs, zt; del T['zh']
for l, m in T.items(): json.dump(m, open(f'dist/data/tr/{l}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
raw['health']['translate'] = f'ok {done}'; json.dump(raw, open('work/raw.json', 'w', encoding='utf-8'), ensure_ascii=False)
