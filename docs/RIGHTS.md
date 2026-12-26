# dead-pixel 素材與授權

起始範本、共用外殼翻譯、Service Worker 與驗證／離線打包工具來自本機 `webapp-kit`（MIT License，TaiOne）。產品核心功能、圖示（`tools/icons.mjs` 程式化繪製）與檢測演算法均為本專案自製，使用系統字型，零外部 CDN 或第三方執行期套件。TaiOne 筆名沿用既有商標查核紀錄，不重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `index.html`, `style.css`, `app.js`, `locales.js`, `icons/*.png` | © 2026 TaiOne · MIT License | 允許修改與再散布，須保留原著作權與授權全文 | `LICENSE`、`offline.html`（2026-12-26） |
| 起始框架與工具（`webapp-kit`） | © 2026 TaiOne · MIT License | 保留原聲明 | `LICENSE`（2026-12-26） |

## 歷史版本

首版 `v001`，`history/index.json` 為 `[]`。後續正式發布前依流程封存乾淨單檔，不載入統計並隔離儲存鍵。

## 瀏覽統計（2026-12-26）

正式站上線後以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線頁面瀏覽。未散布第三方統計程式。固定路徑 `/dead-pixel/` 與標題，排除網址參數、操作與輸入。詳見 [隱私說明](https://www.goatcounter.com/help/privacy) 與 [使用條款](https://www.goatcounter.com/help/terms)。本機預覽與離線下載版不啟用。
