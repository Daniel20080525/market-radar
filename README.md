# 市場雷達 Market Radar

https://daniel20080525.github.io/market-radar/

每隔幾分鐘自動收集全球官方機構、媒體與 GDELT 的市場新聞標題，標上信任度、影響程度與相關商品。只存標題和連結，不複製內文。

- `bot/sources.mjs`：新聞來源與基礎信任度（要加來源改這裡）
- `bot/lib.mjs`：影響關鍵字與信任度算法
- `bot/translate.py`：標題翻譯（NLLB-200，CC-BY-NC；OPUS-MT）。數字、單位、幣別對不上就顯示原文
- `site/`：網站；`site/symbols.txt` 是商品清單；`site/i18n.js` 是 26 種語言

NLLB-200 模型授權僅限非商業用途。信任度是程式估算，不是事實查核；內容不是投資建議。
