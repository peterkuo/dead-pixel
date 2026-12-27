# dead-pixel 接手紀錄

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**（嚴守新 App 首發 GH 單線解耦規範，本開發對話未執行 `gh repo create`、未推送遠端、未修改公開 `webApps` 目錄）。

## 目標與使用情境

- 產品名稱：**螢幕壞點與烙印檢測器 Dead Pixel**（9 人陪審團公投榜 #034｜工具程式與開發隱私）。
- 專案資料夾／未來儲存庫／Pages 路徑：`dead-pixel`（`C:\projects\webApp\dead-pixel` → 預期 `https://peterkuo.github.io/dead-pixel/`）。
- 版號：**`v001 · Beta`**（`version.js` 為 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta by TaiOne`）。
- 80/20 核心：即時螢幕規格（實測 Hz、幀時間、解析度／DPR、色域／位元深）＋ 6 大全螢幕檢測模式（純色壞點、灰階漸層與色階斷層、漏光與均勻度、烙印與殘影柔和緩解、動態鬼影與跳幀格、即時 Hz 波形與 1px 清晰度）＋ 本機檢測清單、座標標記與 JSON 備份／匯入。

## 施工前查核與適用條件

- 查核日期：2026-12-26。已閱讀 `C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`。
- 裝置優先順序：全裝置通用工具（桌面 `1280×800` 與手機 `390×844`／橫向 `844×390`）。iOS Safari 無原生非影片全螢幕 API，已以 CSS 滿版覆蓋層平滑降級。
- R042（署名）：頁首純文字 `v001 · Beta by TaiOne` 不可點擊；「？」底部含 `otherApps` 連結指向 `https://peterkuo.github.io/webApps/`。
- R053（分享二分）：純個人即時檢測工具 → 分享鈕置於「？」頂端。
- R098 / R099：Top Layer `popover="manual"` Toast 與 4.5 秒清空 Undo。
- R100（頂列減肥）：頂列僅保留標題、版號署名與 `?` 鈕，語系選單 `#language` 收進「？」頂端（`min-width: max(7.4rem, 128px)`）。
- 意見與許願箱：「？」底部保留 `https://peterkuo.github.io/webApps/feedback/?app=dead-pixel&v=v001&lang=<lang>`，離線單檔保留並列入 `tools/verify.mjs` 白名單。
- 紀錄型備份引導：已附一鍵匯出／匯入 JSON 備份及「？」內 iOS Safari / Android Chrome 加入主畫面教學。
- 語系：`en` 與 `zh-TW` 雙語完整翻譯；其餘 16 語系保留外殼譯文、核心按鈕簡短譯文與完整鍵名；`tools/directory-names.json` 已填妥全 18 語系名稱。

## 檔案分工、資料保存、版本與快取機制

- `index.html` / `style.css` / `app.js` / `locales.js`：主介面、6 模式全螢幕檢測舞台、Canvas 動畫（鬼影軌道／跳幀格／Hz 波形／1px 棋盤／柔和緩解）、本機清單與 JSON 備份。
- `version.js` / `versions.js` / `history/index.json`：首版 `v001`，歷史清單為 `[]`。
- `site.js` / `sw.js` / `download.js`：雙快取隔離（瀏覽器自動更新／主畫面手動更新）、GoatCounter 統計限定 `https://peterkuo.github.io/dead-pixel/`、`Ctrl+S`/`⌘S` 離線單檔下載。
- `tools/icons.mjs` + `icons/app-{180,192,512}.png`：自製霧面螢幕＋RGB 子像素極簡 PNG 圖示。
- `localStorage` 鍵：`dead-pixel.language`、`dead-pixel.report.v1`（`schemaVersion: 1`，全部以 `try/catch` 包裝）。
- `offline.html`：由 `node tools/prepare-preview.mjs` 產生，內含完整 MIT LICENSE，無外部執行期依賴（僅保留 R042 `otherApps` 與 `feedback` 連結）。

## 預覽編號與歷史版本

- 預覽版號：`v001`（畫面顯示 `v001 · Beta`）。尚無遠端提交，首版 `history/index.json` 為 `[]`。

## 正式站瀏覽統計

- 採用 `https://taione.goatcounter.com/count`，固定路徑 `/dead-pixel/`、標題 `dead-pixel`，僅於正式站頂層連線可見時統計一次，排除本機預覽、離線與下載單檔。尚未上線，後台收件待 GH 發布員上線後核對。

## 共用測試清單與 GH 發布員待辦

- Local 測試清單（`webApps.html`）：已登記 `dead-pixel` 並刷新。
- GitHub 公開目錄與 Pages：**待 GH 發布員單線建倉與發布**（目標倉庫：`peterkuo/dead-pixel`，分支 `main`，Pages 來源 `main` 根目錄，建議標記公開清單 `Beta` 標籤，同步投遞 `directory-queue`）。
- 本機 `tools/directory-names.json` 18 語系名稱已填妥並通過 `verify.mjs` 驗證。

## 本機預覽、測試與驗收指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果／待實機項目

- **本機自動化驗收結果（2026-12-26）**：
  - `node tools/prepare-preview.mjs`：PASS（產出 `v001` 與 `offline.html`）
  - `node --check *.js`：PASS（全 JS 語法零錯）
  - `node --test tools/verify.mjs`：**18 / 18 PASS**（含 18 語系完整度、離線單檔一致性與 R042／意見箱白名單、SW 預快取與雙快取隔離、GoatCounter `/dead-pixel/` 隔離、18 語目錄名稱驗證、靜態孤兒控件檢查、`history.mjs` 封存安全驗證）
  - `node ../webapp-kit/tools/stability-lint.mjs dead-pixel --strict`：**PASS（0 error, 0 warn）**
  - `node ../webapp-kit/tools/stability-smoke.mjs dead-pixel`：**PASS（5 / 5 gates）**
  - 無頭 Chromium E2E 腳本（測完已刪）：**7 / 7 PASS**（桌面 `1280×800` 與手機 `390×844` 無溢位／無裁切／全可見控件 Hit-Test 通過且主按鈕與 6 卡落在首屏；全 6 模式互動、光敏感確認閘門、標記座標、4.5s Undo 復原、`localStorage` 重整保留、`zh-TW` / `de` / `ar` RTL 不破版、`file://` 直開 `offline.html` 互動正常、0 `console.error` / `pageerror` / HTTP 4xx）
- **待實機驗證**：iPhone Safari 實機加入主畫面與 CSS 滿版安全區、120Hz ProMotion 實測 Hz、Android Chrome 安裝與全螢幕切換、真實低光漏光觀察與 1/10s 快門拍跳幀格。
- **轉正（移除 `Beta`）前待辦**：補齊其餘 16 語系完整長文說明（`helpIntro`／`helpGestures`／`helpSafety`／`helpPrivacy` 與模式副標），並通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T12:20:46.937Z
- **GitHub 儲存庫**：https://github.com/peterkuo/dead-pixel（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/dead-pixel/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs dead-pixel --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
