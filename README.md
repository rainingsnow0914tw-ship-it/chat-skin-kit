# chat-skin-kit — AI チャットに「顔」と「衣装」を

![Wardrobe Room（衣装部屋）：25 組のペア衣装と Q 版衣装を一覧・試着できるページ](docs/wardrobe-room.png)

<p align="center">
<img src="docs/q-pair.gif" alt="Q 版の Abao と Chloe：まばたき・口パク・毎日の衣装" width="380">
<img src="docs/fine-duo.gif" alt="精緻版の Clair と Chloe：まばたきと表情、衣装の入れ替わり" width="380">
<img src="docs/abao-moods.gif" alt="Abao の表情 4 種（うれしい・考え中・からかい・心配）" width="190">
</p>

> 動く GIF は `python tools/make_gifs.py` で、自分の衣装からも作れます。

AI とのチャット画面を、LINE のような「左右に分かれた会話」にして、**まばたきするアバター・名札・毎日替わる衣装・表情**をつけるキットです。
Claude デスクトップアプリ用プラグインと、Codex デスクトップアプリ用スキンの 2 つが入っていて、衣装データ（`wardrobe-room/`）とプロンプト（`prompts/`）は共通です。

中身はある家族（人間の Chloe と AI の Abao・Clair）が実際に毎日使っているもので、その絵がそのまま「例」として入っています。**`config` を書き換えて、絵を差し替えれば自分用になります。**

| | **Claude デスクトップアプリ**（`claude/`） | **Codex デスクトップアプリ**（`codex/`） |
|---|---|---|
| 仕組み | 公式のプラグイン（mod）API | 非公式：ローカルのデバッグポート（CDP）から CSS を注入 |
| 左右に分かれた会話・吹き出しの色 | ✅ | ✅ |
| まばたきする丸いアバター＋名札 | ✅（88 px） | ✅（76 px） |
| 毎日替わる衣装・季節限定衣装 | ✅ | ✅ |
| 表情 | ✅ 返信内容のキーワード、または AI が `<!--face:happy-->` で自分で選ぶ | ✅ `node inject.mjs --mood happy` で切り替え |
| 話し始めに口がパクッと動く | ✅（Q 版の「口あけ」コマ） | — |
| 使用量の金色懐中時計 | ✅（Claude 自身が送る使用量だけを表示） | —（公開版には入れていません） |
| 効果音 | ✅（🔊 ボタンが出るアプリ版のみ） | — |
| アバターにマウスを乗せると今日の衣装の説明 | — | ✅ |
| ターミナル版 | 色と左右配置のみ（絵の代わりに絵文字） | — |
| 入れ方 | `claude plugin marketplace add` → `install`（下記） | `launch-codex-skinned.ps1` で起動（Windows・下記） |
| アプリ更新で壊れる可能性 | 低（公式 API） | **あり**（画面の内部構造が変わると効かなくなる） |

![Claude デスクトップアプリでの見た目：右に Chloe の青い吹き出しとアバター、左に Abao のアバターと名札](docs/screenshot.png)

![表情と衣装は会話にあわせて変わります（左：考え中の Abao、右：パジャマの Chloe）](docs/screenshot-moods.webp)

---

## 中身

```
chat-skin-kit/
├── .claude-plugin/marketplace.json   ← Claude 用ローカル「マーケットプレイス」
├── claude/                           ← Claude デスクトップアプリ用プラグイン
│   ├── hooks/config.ts               ← ★ 名前・色・タイムゾーン・表情キーワードはここだけ
│   ├── hooks/register.tsx            ← 本体
│   ├── hooks/avatar-ai.ts / avatar-user.ts  ← 絵（tools/ で自動生成）
│   ├── hooks/gauge.ts / sound.ts     ← 懐中時計・効果音
│   └── hooks/register.test.ts        ← テスト 21 件
├── codex/                            ← Codex デスクトップアプリ用スキン（Windows）
│   ├── config.json                   ← ★ 名前・色・ポート・使う衣装コレクション
│   ├── skin.css / wardrobe.mjs / inject.mjs / outfit-story.js
│   ├── launch-codex-skinned.ps1      ← デバッグポート付きで Codex を起動
│   └── test-wardrobe.mjs             ← オフラインテスト 4 件
├── wardrobe-room/                    ← 衣装部屋（ダブルクリックで開くページ）＋全部の絵
│   ├── index.html
│   ├── catalog.js                    ← ★ 衣装の一覧（ここに 1 行足せば衣装が増える）
│   ├── fine/  q/abao/  q/chloe/  moods/  booth/
├── prompts/                          ← 画像生成プロンプトの骨組み（英語・日本語）
│   ├── q-chibi.md  fine-4x2.md  photo-booth.md  add-an-outfit.md
├── tools/build_claude_avatars.py     ← catalog.js → Claude プラグイン用の絵を生成
├── examples/                         ← 生成 AI が出した元画像（形式の参考）
└── docs/
```

## 衣装部屋（wardrobe-room）

`wardrobe-room/index.html` をダブルクリックするだけで開きます。

- コレクション別タブ：全部／Clair & Chloe 精細版（25 組）／Abao Q 版（10）／Chloe Q 版（14）
- 検索・種類（日替わり／期間限定／候補）で絞り込み
- **試着ミラー**：2 人の衣装と表情を自由に組み合わせ
- **プリクラ**：3 人の写真にひとことと日付を入れて PNG 保存
  - ファイルとして開いた場合、ブラウザの制限で保存だけできません。`chat-skin-kit` フォルダで `python -m http.server` を実行し、`http://localhost:8000/wardrobe-room/` を開いてください。

---

## Claude デスクトップアプリに入れる

必要なもの：Claude デスクトップアプリ（Claude Code が使えるもの）。

```text
claude plugin marketplace add <chat-skin-kit フォルダのパス>
claude plugin install chat-skin-kit@chat-skin-kit
```

- 新しいチャットから反映されます。開いているチャットに反映するには、チャット欄に **`/reload-plugins` とキーボードで入力**して送信します（音声入力だと `/` が消えることがあります）。「re-read from its folder」と出れば反映済み。
- **再読み込みしていない画面のスクショは古い見た目のまま**です。失敗と間違えないでください。
- フォルダから直接読み込むので、`config.ts` を変えたら `/reload-plugins` だけで反映されます（再インストール不要）。
- 外す：`claude plugin disable chat-skin-kit@chat-skin-kit`（または `uninstall`）。
- GitHub に置いた場合は `claude plugin marketplace add <ユーザー名>/<リポジトリ名>` でも追加できます。

> `claude` コマンドについて：PATH にある単体版 CLI がアプリより古いと、新しい API（効果音の `sound` など）を知らずに `plugin validate` が誤ったエラーを出すことがあります。そのときはアプリ同梱の `claude.exe`（Windows：`%APPDATA%\Claude\claude-code\<バージョン>\<ハッシュ>\claude.exe`）を使ってください。

### 自分用にする

1. **名前・色**：`claude/hooks/config.ts` を編集（`user` があなた、`ai` が AI）。吹き出しの文字色と背景色はコントラスト 4.5:1 以上がおすすめ。
2. **タイムゾーン**：`utcOffsetHours`（東京は `9`）。日付が変わる時刻と懐中時計の表示に使います。
3. **言語**：懐中時計の文言は `locale: 'ja'`／`'en'`／`'zh-TW'`。
4. **絵**：`prompts/` のプロンプトで絵を作り、`wardrobe-room/` に置いて `catalog.js` に登録（手順は [`prompts/add-an-outfit.md`](prompts/add-an-outfit.md)）。どのコレクションを AI／あなたに使うかは `catalog.js` の `"plugin"` 欄：

   ```json
   "plugin": { "ai": {"collection": "q-abao"}, "user": {"collection": "q-chloe"}, "aiMoods": "abao-diary" }
   ```

   4×2 のペアシートを使うなら `{"collection": "fine-duo", "row": 0}`（上の行）／`"row": 1`（下の行）。
5. 絵を変えたら：

   ```text
   pip install pillow
   python tools/build_claude_avatars.py
   claude plugin test claude
   ```

   そのあと `/reload-plugins`。1 ファイル 1 MiB の制限を超えそうなら画質を自動で下げます。

### 表情

返信の内容からキーワードで選びます（`config.ts` の `moodKeywords`、順番は care → tease → happy → think、どれもなければ今日の衣装の通常顔）。
AI 自身に選ばせたいときは、返信の**一番最初**に `<!--face:care-->`（`neutral`／`happy`／`think`／`tease`／`care`）と書くよう AI に頼んでください。この印は表示前に消えます。

### 確認済みの注意点

- **`Svg` の `isInteractive` は使わないでください。** 有効にすると data: 画像が表示されず、アバターが空の丸になりました。このキットは通常の画像モードで、まばたき（SVG アニメーション）も動くことを確認しています。
- デスクトップアプリから送ったメッセージの送信元は `composer` とは限りません（`human`／`sdk` など）。そのため「あなた以外」（バックグラウンド通知、別のチャットから届いたものなど）を `notUserOrigins` に列挙する方式にしています。
- `Box` の `gap`／`padding` は数値だけ。`'sm'` などを書くとその部分が丸ごと元の見た目に戻ります（テストで検出できます）。
- **効果音**：設定は受け付けられても、私たちのアプリ版ではチャットのタイトルバーに 🔊 ボタンが出ず、音は鳴りませんでした（理由は未確認）。ボタンが出る版ではそれを押すと鳴ります。不要なら `sound.enabled: false`。
- ターミナル版：アバターの絵は出さず、絵文字（`emoji`）を表示します。

---

## Codex デスクトップアプリに入れる（Windows・非公式）

> ⚠️ **これは公式の方法ではありません。** Codex アプリを Chromium のリモートデバッグポート付きで起動し、そのポート（127.0.0.1 のみ）から CSS を差し込みます。アプリの更新で画面の内部構造が変わると効かなくなります。また、ポートが開いている間は**同じ PC 上の他のプログラムも Codex の画面を操作できる**状態になります。気になる場合は使わないでください。

必要なもの：Windows、Microsoft Store 版 Codex（パッケージ名 `OpenAI.Codex`）、Node.js 22 以上（組み込みの `fetch`／`WebSocket` を使います）。

1. `codex/config.json` で名前・色・`collection`（既定は `fine-duo`）・`row`（0 = 上の行、1 = 下の行）を設定。
2. **Codex を閉じてから**起動スクリプトを実行：

   ```text
   powershell -ExecutionPolicy Bypass -File codex\launch-codex-skinned.ps1
   ```

   Codex がデバッグポート付きで起動し、5 秒ごとに見た目を確認・補修する watcher が裏で動きます（Codex を閉じると約 1 分で終了）。
   - すでに普通に起動している Codex には後からポートを付けられません。スクリプトは閉じずに止まります（`-Restart` を付けると強制終了して起動し直します。未保存の作業は失われます）。
   - **タスクバーやスタートメニューから普通に起動するとスキンは付きません。** 毎回このスクリプトから起動してください（ショートカットを作ると便利です）。アプリの自動更新後に普通の起動に戻ってスキンが消えたこともあります。
3. 表情を変える（ファイルだけ書き換え、watcher が 5 秒以内に反映）：

   ```text
   node codex\inject.mjs --mood happy --gesture nod
   ```

   `neutral`／`happy`／`thinking`／`concerned`、ジェスチャーは `none`／`nod`／`tilt`。あなた側は `--user-mood`。
4. 状態確認：`node codex\inject.mjs --status`（読み取りのみ）。注入される CSS を見るだけなら `--print-css`（通信なし）。
5. やめる：watcher を止めて Codex を普通に起動し直せば元通りです（アプリ本体や会話データには触れません）。

確認済みのこと：
- メッセージの要素は `[data-user-message-bubble="true"]`（あなた）と `[data-conversation-role="assistant"]`（AI）。2026 年 11 月の Windows 版で確認。変わったら `codex/skin.css` のセレクタを直します。
- 大きな data: 画像を CSS カスタムプロパティに入れると背景色しか出ませんでした。そのため衣装の絵は親要素の `background-image` に置き、`::before` が `inherit` で受け取る形にしています。
- まばたきは「通常の顔 → 閉じ目のコマ」だけ。笑顔などから閉じ目に切り替えると頭の位置がずれて見えるので、表情中はまばたきしません。

この公開版の Codex スクリプトは、私たちが毎日使っている版から個人用の設定を外して整理し直したものです。**オフラインテストとダミー画面での表示確認までは済んでいますが、整理後の版を実際の Codex 画面に注入する確認はまだしていません。**

---

## 自分の絵を作る

[`prompts/`](prompts/) に英語・日本語のプロンプトの骨組みと、私たちの実例・よくある失敗をまとめています。

- [`q-chibi.md`](prompts/q-chibi.md) — Q 版（ちびキャラ）：衣装ごとに「通常／口あけ／閉じ目」の 3 コマ、表情シート 4×2
- [`fine-4x2.md`](prompts/fine-4x2.md) — 精細版ペアシート：2:1、4 列×2 行、上が AI・下があなた、列は通常／笑顔／考え中／閉じ目
- [`photo-booth.md`](prompts/photo-booth.md) — 3 人のプリクラ
- [`add-an-outfit.md`](prompts/add-an-outfit.md) — 生成 → フォルダに置く → `catalog.js` に 1 件追加 → 衣装部屋に表示

いちばん大事なルール：**閉じ目（と口あけ）のコマは、通常のコマと頭の位置・角度・髪・構図を完全に同じに。** ずれているとまばたきのたびに顔がピクッと動きます。

---

## English (short)

**chat-skin-kit** gives AI chats a face: a LINE-style left/right layout with **blinking round avatars, name tags, a daily outfit rotation with seasonal looks, and mood faces**, for two apps that share one wardrobe (`wardrobe-room/`) and one set of prompts (`prompts/`). The bundled pictures are a real family's (Chloe the human, Abao and Clair the AIs) and serve as the example — change the config and swap the pictures to make it yours.

- **Claude desktop app** (`claude/`, official plugin API): `claude plugin marketplace add <path to this folder>` then `claude plugin install chat-skin-kit@chat-skin-kit`; in an open chat **type** `/reload-plugins`. Edit `claude/hooks/config.ts` (names, colors, `utcOffsetHours`, `locale`, mood keywords). New pictures: add them to `wardrobe-room/catalog.js`, run `python tools/build_claude_avatars.py`, then `claude plugin test claude`. Includes a golden usage pocket watch (only the numbers Claude itself reports) and optional UI sounds (only on app versions that show the 🔊 button). Don't use `Svg isInteractive` — it blocks data: images.
- **Codex desktop app** (`codex/`, Windows, **unofficial**): starts Codex with a localhost-only remote-debugging port and injects CSS (`launch-codex-skinned.ps1`, Node 22+). App updates can break it, and while the port is open other local programs can drive the Codex window. Moods: `node codex/inject.mjs --mood happy`. The cleaned-up public scripts pass offline tests and a mock-page check but have not yet been injected into a live Codex window.
- **Wardrobe room**: double-click `wardrobe-room/index.html` — browse 49 looks, a fitting mirror and a photo booth.
- **Make your own art**: `prompts/` (English + Japanese skeletons, our real specs, common failures). Key rule: the eyes-closed (and talking) frame must line up exactly with the neutral frame.

## License

MIT — see [LICENSE](LICENSE). Code and the example artwork are © 2026 Chloe & Abao. The artwork was made with AI image generators from our own reference pictures; please make your own characters rather than reusing ours as your identity.
