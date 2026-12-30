# 初聽

上傳 Spotify、YouTube Music 和 Apple Music 的匯出檔，查詢第一次聽到每首歌的時間，附往年今日、封面牆、年度回顧和分享圖。

純靜態網頁，沒有伺服器、沒有建置步驟、沒有第三方套件。檔案只在使用者的瀏覽器裡處理。對外連線只有下載專輯封面，以及點開歌曲時載入 YouTube 或 Spotify 的播放器。

## 執行

直接打開 `public/index.html` 就能用，或：

```sh
npm run dev      # 本機預覽，會套用 _headers
npm test         # 解析與合併的測試（Node 22 以上）
npm run deploy   # 部署到 Cloudflare Pages，第一次會要求登入
```

用自己的檔案檢查合併結果：`node tests/real.mjs 檔案1.zip 檔案2.zip`

## 檔案

| 檔案 | 用途 |
|---|---|
| `public/core.js` | 解析匯出檔、去重複、合併同一首歌、統計 |
| `public/engine.js` | 讀 ZIP、選用的裝置保存（IndexedDB） |
| `public/worker.js` | 在背景執行，避免畫面卡住 |
| `public/app.js` | 畫面 |
| `public/guide.js` | 匯出教學的步驟、示意畫面與轉場，改文字在 `GUIDES` |
| `public/guide-data.js` | Google 匯出頁的產品、格式與內容選項清單 |
| `public/covers.js` | 專輯封面 |
| `public/art.js` | 沒有封面時的佔位圖 |
| `public/card.js` | 分享圖，9:16（1080×1920） |
| `public/sample.js` | 虛構的範例資料 |
| `public/t2s.js` | 繁簡對照，只用於比對（OpenCC，Apache-2.0） |
| `public/_headers` | 安全標頭。頁面只能連到封面來源、只能嵌入兩家的播放器，讀檔的 Worker 完全不能連網 |

## 支援的檔案

- Spotify 長期串流播放記錄（新版、舊版 `endsong`）和帳戶資料（只有過去一年）
- Google Takeout 的觀看記錄或「我的活動」，JSON 和 HTML 都可以
- Apple 媒體服務資訊裡的 `Apple Music - Play History Daily Tracks.csv`（ZIP 裡的 ZIP 會自動打開）。欄位依開源解析器整理，尚未用真實匯出檔驗證
- 可以分次上傳，重疊的紀錄不會重複計算

## 計算規則

- Spotify 只算播放滿 30 秒的歌。YouTube 沒有播放長度，跳過的也會算進去。Apple Music 依每日紀錄的次數計算、平均每次滿 30 秒才算，時間只到小時。
- 一般 YouTube 影片只收看起來是音樂的：在 YouTube Music 播過、對得上已知歌曲，或標題有 MV、歌詞等字樣。
- 同一首歌用歌名和歌手比對，忽略繁簡、大小寫和標點。現場、翻唱、伴奏、管樂改編等版本分開計算。
- 合併規則在 `core.js` 的 `groupSongs` 和 `VARIANTS`。

## 專輯封面

只在歌曲捲到畫面上時下載，只送出歌曲或影片 ID，不需要 API 金鑰。範例資料不會連線。依序嘗試：

1. YouTube 官方音源（Topic 頻道）的縮圖，正中央就是封面
2. Spotify 公開的 oEmbed 端點
3. 一般 YouTube 影片的縮圖

都拿不到時顯示依歌名固定挑選的佔位圖（`art.js`，人像、風景、物件、動物、抽象）。Spotify 基本版匯出沒有歌曲 ID，只能靠 YouTube 的紀錄補。

## 聆聽時段

年度回顧取「平均每小時播放次數」最高的時段：清晨（5–11 點）、午後（11–17 點）、傍晚（17–22 點）、深夜（22–5 點）。設定在 `app.js` 的 `RIDES`。
