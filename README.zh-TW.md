[English](README.md) | [日本語](README.ja.md) | **繁體中文**

# chat-skin-kit — 讓 AI 對話有「臉」和「衣服」

![衣櫥間（Wardrobe Room）：可以瀏覽、試穿 25 組雙人服裝和 Q 版服裝的頁面](docs/wardrobe-room.png)

<p align="center">
<img src="docs/q-pair.gif" alt="Q 版的 Abao 和 Chloe：眨眼、嘴巴開合、每天換衣服" width="380">
<img src="docs/fine-duo.gif" alt="精緻版的 Clair 和 Chloe：眨眼和表情、換衣服" width="380">
<img src="docs/abao-moods.gif" alt="Abao 的 4 種表情（開心、思考中、調皮、擔心）" width="190">
</p>

> 會動的 GIF 也可以用 `python tools/make_gifs.py`，從你自己的服裝做出來。

這是一套把 AI 對話畫面變成像 LINE 那樣「左右分開的對話」，再加上**會眨眼的頭像、名牌、每天換的衣服、表情**的工具包。
裡面有兩個部分：Claude 桌面 App 用的外掛，和 Codex 桌面 App 用的外觀；服裝資料（`wardrobe-room/`）和提示詞（`prompts/`）是共用的。

內容是一個家庭（人類 Chloe 和 AI 的 Abao、Clair）每天真的在用的東西，他們的圖就原封不動當作「範例」放在裡面。**改寫 `config`、把圖換掉，就變成你自己的。**

| | **Claude 桌面 App**（`claude/`） | **Codex 桌面 App**（`codex/`） |
|---|---|---|
| 原理 | 官方外掛（mod）API | 非官方：從本機除錯連接埠（CDP）注入 CSS |
| 左右分開的對話、泡泡顏色 | ✅ | ✅ |
| 會眨眼的圓形頭像＋名牌 | ✅（88 px） | ✅（76 px） |
| 每天換衣服、季節限定服裝 | ✅ | ✅ |
| 表情 | ✅ 依回覆內容的關鍵字，或 AI 自己用 `<!--face:happy-->` 選 | ✅ 用 `node inject.mjs --mood happy` 切換 |
| 開始說話時嘴巴會張一下 | ✅（Q 版的「張嘴」格） | — |
| 用量的金色懷錶 | ✅（只顯示 Claude 自己送出的用量） | —（公開版沒有放） |
| 音效 | ✅（只限會出現 🔊 按鈕的 App 版本） | — |
| 滑鼠移到頭像上會顯示今天服裝的說明 | — | ✅ |
| 終端機版 | 只有顏色和左右排列（用 emoji 代替圖） | — |
| 安裝方式 | `claude plugin marketplace add` → `install`（見下方） | 用 `launch-codex-skinned.ps1` 啟動（Windows，見下方） |
| App 更新後可能壞掉 | 低（官方 API） | **會**（畫面內部結構一改就失效） |

![在 Claude 桌面 App 裡的樣子：右邊是 Chloe 的藍色泡泡和頭像，左邊是 Abao 的頭像和名牌](docs/screenshot.png)

![表情和衣服會跟著對話變（左：思考中的 Abao，右：穿睡衣的 Chloe）](docs/screenshot-moods.webp)

---

## 內容

```
chat-skin-kit/
├── .claude-plugin/marketplace.json   ← Claude 用的本機「市集」
├── claude/                           ← Claude 桌面 App 用的外掛
│   ├── hooks/config.ts               ← ★ 名字、顏色、時區、表情關鍵字都只在這裡
│   ├── hooks/register.tsx            ← 主程式
│   ├── hooks/avatar-ai.ts / avatar-user.ts  ← 圖（由 tools/ 自動產生）
│   ├── hooks/gauge.ts / sound.ts     ← 懷錶、音效
│   └── hooks/register.test.ts        ← 測試 21 項
├── codex/                            ← Codex 桌面 App 用的外觀（Windows）
│   ├── config.json                   ← ★ 名字、顏色、連接埠、使用哪個服裝系列
│   ├── skin.css / wardrobe.mjs / inject.mjs / outfit-story.js
│   ├── launch-codex-skinned.ps1      ← 帶除錯連接埠啟動 Codex
│   └── test-wardrobe.mjs             ← 離線測試 4 項
├── wardrobe-room/                    ← 衣櫥間（雙擊就能打開的頁面）＋所有的圖
│   ├── index.html
│   ├── catalog.js                    ← ★ 服裝清單（在這裡加一行就多一套衣服）
│   ├── fine/  q/abao/  q/chloe/  moods/  booth/
├── prompts/                          ← 生圖提示詞骨架（英文、日文）
│   ├── q-chibi.md  fine-4x2.md  photo-booth.md  add-an-outfit.md
├── tools/build_claude_avatars.py     ← catalog.js → 產生 Claude 外掛用的圖
├── examples/                         ← 生圖 AI 產出的原始圖（格式參考）
└── docs/
```

## 衣櫥間（wardrobe-room）

只要雙擊 `wardrobe-room/index.html` 就能打開。

- 依系列分頁：全部／Clair & Chloe 精緻版（25 組）／Abao Q 版（10）／Chloe Q 版（14）
- 可以搜尋、依種類（每日輪換／期間限定／候補）篩選
- **試衣鏡**：自由搭配兩個人的服裝和表情
- **大頭貼**：在三個人的合照加上一句話和日期，存成 PNG
  - 直接用檔案打開時，因為瀏覽器的限制，只有存檔不能用。請在 `chat-skin-kit` 資料夾執行 `python -m http.server`，再打開 `http://localhost:8000/wardrobe-room/`。

---

## 裝進 Claude 桌面 App

需要：Claude 桌面 App（可以使用 Claude Code 的版本）。

```text
claude plugin marketplace add <chat-skin-kit 資料夾的路徑>
claude plugin install chat-skin-kit@chat-skin-kit
```

- 從新的對話開始生效。要套用到已經開著的對話，請在對話框**用鍵盤打 `/reload-plugins`** 再送出（用語音輸入的話 `/` 有時會不見）。出現「re-read from its folder」就代表已套用。
- **沒有重新載入的畫面，截圖還是舊的樣子。**不要誤以為是失敗。
- 因為是直接從資料夾讀取，改了 `config.ts` 之後只要 `/reload-plugins` 就會生效（不用重裝）。
- 移除：`claude plugin disable chat-skin-kit@chat-skin-kit`（或 `uninstall`）。
- 如果放到 GitHub 上，也可以用 `claude plugin marketplace add <使用者名稱>/<儲存庫名稱>` 加入。

> 關於 `claude` 指令：如果 PATH 裡的單機版 CLI 比 App 舊，它可能不認得新的 API（例如音效的 `sound`），`plugin validate` 會報出錯誤的錯誤。這時請改用 App 內附的 `claude.exe`（Windows：`%APPDATA%\Claude\claude-code\<版本>\<雜湊>\claude.exe`）。

### 改成自己的

1. **名字、顏色**：編輯 `claude/hooks/config.ts`（`user` 是你，`ai` 是 AI）。泡泡的文字顏色和背景顏色，建議對比度至少 4.5:1。
2. **時區**：`utcOffsetHours`（東京是 `9`）。用在換日的時間和懷錶的顯示。
3. **語言**：懷錶的文字是 `locale: 'ja'`／`'en'`／`'zh-TW'`。
4. **圖**：用 `prompts/` 的提示詞做圖，放進 `wardrobe-room/`，再登記到 `catalog.js`（步驟見 [`prompts/add-an-outfit.md`](prompts/add-an-outfit.md)）。AI／你各用哪個系列，寫在 `catalog.js` 的 `"plugin"` 欄位：

   ```json
   "plugin": { "ai": {"collection": "q-abao"}, "user": {"collection": "q-chloe"}, "aiMoods": "abao-diary" }
   ```

   要用 4×2 的雙人表時，寫 `{"collection": "fine-duo", "row": 0}`（上排）／`"row": 1`（下排）。
5. 換了圖之後：

   ```text
   pip install pillow
   python tools/build_claude_avatars.py
   claude plugin test claude
   ```

   然後 `/reload-plugins`。如果快要超過單檔 1 MiB 的限制，會自動降低畫質。

### 表情

依回覆內容的關鍵字來選（`config.ts` 的 `moodKeywords`，順序是 care → tease → happy → think，都沒有的話就用今天服裝的一般表情）。
想讓 AI 自己選的話，請 AI 在回覆的**最開頭**寫 `<!--face:care-->`（`neutral`／`happy`／`think`／`tease`／`care`）。這個記號會在顯示前被拿掉。

### 已確認的注意事項

- **不要使用 `Svg` 的 `isInteractive`。**開啟後 data: 圖片不會顯示，頭像變成空的圓圈。這個工具包用的是一般圖片模式，也確認過眨眼（SVG 動畫）可以正常動。
- 從桌面 App 送出的訊息，來源不一定是 `composer`（也可能是 `human`／`sdk` 等）。所以這裡採用的方式是把「不是你」的來源（背景通知、從別的對話傳來的訊息等）列在 `notUserOrigins`。
- `Box` 的 `gap`／`padding` 只能寫數字。寫 `'sm'` 之類的話，那一整塊會整個變回原本的樣子（測試可以抓到）。
- **音效**：設定雖然會被接受，但在我們的 App 版本裡，對話標題列沒有出現 🔊 按鈕，也沒有聲音（原因未確認）。有出現按鈕的版本，按下去就會有聲音。不需要的話設 `sound.enabled: false`。
- 終端機版：不顯示頭像圖片，改顯示表情符號（`emoji`）。

---

## 裝進 Codex 桌面 App（Windows・非官方）

> ⚠️ **這不是官方的方法。**它是讓 Codex App 帶著 Chromium 遠端除錯連接埠啟動，再從那個連接埠（只限 127.0.0.1）注入 CSS。App 更新後如果畫面內部結構改了，就會失效。另外，連接埠開著的期間，**同一台電腦上的其他程式也能操作 Codex 的畫面**。會在意的話請不要使用。

需要：Windows、Microsoft Store 版 Codex（套件名稱 `OpenAI.Codex`）、Node.js 22 以上（會用到內建的 `fetch`／`WebSocket`）。

1. 在 `codex/config.json` 設定名字、顏色、`collection`（預設是 `fine-duo`）、`row`（0 = 上排，1 = 下排）。
2. **先關掉 Codex**，再執行啟動腳本：

   ```text
   powershell -ExecutionPolicy Bypass -File codex\launch-codex-skinned.ps1
   ```

   Codex 會帶著除錯連接埠啟動，背景會跑一個每 5 秒檢查、修補外觀的 watcher（關掉 Codex 後大約 1 分鐘結束）。
   - 已經用一般方式開著的 Codex，事後沒辦法再加上連接埠。腳本不會把它關掉，會直接停下來（加 `-Restart` 會強制關閉再重新啟動，沒存的工作會不見）。
   - **從工作列或開始功能表一般啟動的話，不會有外觀。**每次都請用這個腳本啟動（做一個捷徑會很方便）。也發生過 App 自動更新後變回一般啟動、外觀消失的情況。
3. 換表情（只改寫檔案，watcher 會在 5 秒內套用）：

   ```text
   node codex\inject.mjs --mood happy --gesture nod
   ```

   `neutral`／`happy`／`thinking`／`concerned`，動作是 `none`／`nod`／`tilt`。你這邊用 `--user-mood`。
4. 查看狀態：`node codex\inject.mjs --status`（只讀取）。只想看要注入的 CSS 的話用 `--print-css`（不連線）。
5. 停用：停掉 watcher，再用一般方式重新啟動 Codex 就恢復原狀（不會碰到 App 本身和對話資料）。

已確認的事：
- 訊息元素是 `[data-user-message-bubble="true"]`（你）和 `[data-conversation-role="assistant"]`（AI）。在 2026 年 11 月的 Windows 版確認。如果變了，就改 `codex/skin.css` 的選擇器。
- 把很大的 data: 圖片放進 CSS 自訂屬性時，只出現背景色。所以服裝的圖放在父元素的 `background-image`，再讓 `::before` 用 `inherit` 接收。
- 眨眼只有「一般表情 → 閉眼格」。從笑臉之類的表情切到閉眼格，頭的位置看起來會偏掉，所以顯示表情時不眨眼。

這個公開版的 Codex 腳本，是把我們每天在用的版本拿掉個人設定、重新整理過的。**離線測試和假畫面上的顯示確認都做過了，但整理後的版本還沒有實際注入到真正的 Codex 畫面確認過。**

---

## 做自己的圖

[`prompts/`](prompts/) 整理了英文、日文的提示詞骨架，還有我們的實例和常見的失敗。

- [`q-chibi.md`](prompts/q-chibi.md) — Q 版（大頭小人）：每套衣服「一般／張嘴／閉眼」3 格，表情表 4×2
- [`fine-4x2.md`](prompts/fine-4x2.md) — 精緻版雙人表：2:1、4 欄 × 2 排，上排是 AI、下排是你，欄位是一般／笑臉／思考中／閉眼
- [`photo-booth.md`](prompts/photo-booth.md) — 三個人的大頭貼
- [`add-an-outfit.md`](prompts/add-an-outfit.md) — 生圖 → 放進資料夾 → 在 `catalog.js` 加一筆 → 在衣櫥間顯示

最重要的規則：**閉眼（和張嘴）的格子，頭的位置、角度、頭髮、構圖都要和一般表情那格完全一樣。**有偏差的話，每次眨眼臉都會抖一下。

---

## 授權

MIT — 見 [LICENSE](LICENSE)。程式碼和範例圖 © 2026 Chloe & Abao。範例圖是用 AI 生圖工具、以我們自己的參考圖做出來的；請做你自己的角色，不要把我們的角色拿去當成你的身分。
