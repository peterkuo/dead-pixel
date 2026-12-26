# dead-pixel 專案規則

此為獨立的 GitHub Pages 靜態 Web App（**螢幕壞點與烙印檢測器 Dead Pixel**，Top 100 #034）。共用規範見相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。溝通一律使用繁體中文（台灣）。

## 專案定位與交付原則

- **核心價值**：100% 純前端、零後端、零廣告、3 秒即開的全螢幕螢幕檢測工具（壞點純色、灰階漸層與色階斷層、暗室漏光與均勻度、OLED 烙印與殘影柔和緩解、動態鬼影與跳幀、即時 Hz 刷新率波形與 1px 清晰度）。
- **目前階段**：`v001 · Beta`（`version.js` 維持 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta by TaiOne`，不可點擊）。
- **裝置與相容性**：全裝置 RWD（桌面 `1280×800` 與手機 `390×844`／橫向 `844×390`）。iOS Safari 無原生非影片全螢幕 API 時自動降級為 CSS 滿版覆蓋層，且 Canvas DPR 上限鎖定為 `2` 以防行動裝置記憶體膨脹。
- **隱私與備份**：零外部 CDN、零上傳、所有勾選與座標標記只存於本機 `localStorage`（`schemaVersion: 1`、`try/catch` 安全包裝），支援一鍵匯出／匯入 JSON 備份與 4.5 秒 Undo 復原。
- **光敏感安全**：柔和殘影緩解模式（Gentle Pixel Wash）採低對比慢速色條，絕不自動強閃，並強制經由手動安全提醒確認才可啟動。
- **意見與署名**：R042 純文字 `by TaiOne`＋「？」底部 `otherApps` 連結，R053 分享鈕置於「？」頂端，R098 Top Layer Toast／Undo，R099 清空復原，「？」底部保留統一意見與許願箱連結。
- **統計**：GoatCounter 固定端點 `https://taione.goatcounter.com/count`，僅在正式站 `https://peterkuo.github.io/dead-pixel/`（及 `index.html`）連線頂層可見時送出一次，不含私人參數。

## 開發、預覽與發布指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

- 每次交付內容修改前執行 `node tools/prepare-preview.mjs` 準備版號並重建 `offline.html`。
- 首發建倉遵守「新 App 首發 GH 單線解耦」規範：個別開發對話不執行 `gh repo create` 或推送 GitHub，統一交由常駐窗口「GH 發布員」單線排隊處理。
- 發布轉正（移除 `Beta` 標記）前須先完成 5 角色黑盒假人驗貨（Persona QA）並補齊其餘 16 語系完整長文翻譯。
