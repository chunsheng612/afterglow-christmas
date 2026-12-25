# 餘光之城｜冬夜的四盞燈（聖誕番外）

沿用《餘光之城》世界觀、星穹魔法學院學生角色（主角、伊諾、莉亞、洛恩、柚婆）與短腳虎斑白貓 **Bes** 的約 10 分鐘像素風互動小遊戲。

在四幕冬夜場景與三場輕量即時戰鬥中，透過物品互動與角色對話，自然認識聖誕節的歷史起源（冬至常青樹與農神節／耶魯節、12 月 25 日與星光曆法、聖尼古拉與壁爐長襪的匿名送禮、以及冬夜守燈的約定）。

## 遊玩方式

- **本機試玩**：用瀏覽器直接開啟 [index.html](index.html)（或在此目錄執行 `python3 -m http.server 8000` 後開啟 `http://localhost:8000`）。
- **操作方式**：
  - 探索：點擊地面或使用 `WASD`／方向鍵移動，點擊場景物件或同伴互動。
  - 戰鬥：點擊地面或 `WASD` 閃避紅色預警區；點擊敵人或按 `空白鍵` 施放**星葉微擊**；按 `1`／右鍵或點選圖示施放**瞬移**；按 `2`／`E` 或點選圖示施放**引光術**破除寒霧盾與點亮熄滅的燈柱。
  - 支援滑鼠、鍵盤與手機觸控，並提供「輕鬆模式」與即時重試，容許試錯無壓力。

## 部署到 GitHub Pages

本資料夾完全為靜態檔案（無外部 CDN、無建置步驟），可直接作為 GitHub Pages 發布：

### 方法 A：獨立建立一個 GitHub Pages 倉庫（推薦）
1. 在 GitHub 建立新倉庫（例如 `afterglow-christmas`）。
2. 將本資料夾內全部檔案（`index.html`、`story.js`、`game.js`、`assets/`）推送到該倉庫的 `main` 分支根目錄。
3. 到倉庫 **Settings → Pages**，Source 選擇 **Deploy from a branch** → `main` / `/ (root)`，存檔後約 1 分鐘即可透過 `https://<你的帳號>.github.io/afterglow-christmas/` 線上遊玩。

### 方法 B：放進現有公開遊玩倉庫的子資料夾
- 將本資料夾複製到 `afterglow-academy-play/christmas/` 並推送，即可直接透過 `https://<你的帳號>.github.io/afterglow-academy-play/christmas/` 遊玩。
