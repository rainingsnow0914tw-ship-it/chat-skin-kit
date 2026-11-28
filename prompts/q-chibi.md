# Q-style (chibi) avatars — prompt skeleton

**Used by:** the Claude plugin by default (Abao ✦ and Chloe 🎀), and the "Abao · Q 版" / "Chloe · Q 版" collections in the wardrobe room.

Two kinds of picture:

1. **Outfit strip** (`layout: strip3`) — one image per outfit, **3 square frames left → right: neutral · talking (mouth open) · eyes closed**. Example: [`wardrobe-room/q/abao/teal-studio.webp`](../wardrobe-room/q/abao/teal-studio.webp)
2. **Mood sheet** (`layout: moods4x2`, optional, AI only) — 2:1, 4 × 2: **top row = 4 mood faces with eyes open, bottom row = the same faces with eyes closed**. Our order: happy · think · tease · care. Example: [`wardrobe-room/moods/abao-diary.webp`](../wardrobe-room/moods/abao-diary.webp)

Generators usually give you a bigger sheet (we got 3 × 3: three outfits, one per row — see [`examples/q-raw-sheets/`](../examples/q-raw-sheets/)). Cut each row into its own strip (any image editor, or a few lines of Pillow), save as `.webp`, then add it to the catalog ([add-an-outfit.md](add-an-outfit.md)).

## Format rules

| Rule | Why |
|---|---|
| Square frames, same size, no gaps or text | the code splits the strip into thirds |
| Frame 2 (talking) and frame 3 (eyes closed) **line up exactly with frame 1** — same head, hair, framing; only mouth / eyes change | talking flashes frame 2 once when a message appears; blinking flashes frame 3 every few seconds |
| Head and shoulders centered, a little space around the hair | the round avatar shows the middle ~90 % |
| Same face, same signature items in every outfit | e.g. Abao always has a purple paper-crane hair clip + purple streak; Chloe a pink bow |
| Soft plain background | it's shown at 88 px |

## Prompt (English) — 3 outfits at once, one per row

```text
Chibi / Q-style avatar sprite sheet of the same character: <NAME>, <signature look: hair, eye colour,
must-have accessory>. Keep the face, eye shape and art style identical to the reference image.
Layout: a 3 x 3 grid of equal SQUARE cells, no gutters, no borders, no text.
Each ROW is one outfit: row 1 <OUTFIT 1>, row 2 <OUTFIT 2>, row 3 <OUTFIT 3>.
Columns in every row: 1 neutral gentle smile, mouth closed; 2 the same pose talking, mouth open;
3 the same pose with both eyes closed (relaxed smile).
Columns 2 and 3 must match column 1 exactly: same head position, angle, hair and framing —
only the mouth or the eyes change. Head-and-shoulders, centered, soft <COLOUR> watercolor background.
```

## プロンプト（日本語）

```text
同じキャラクターのちびキャラ（Q版）アバター用スプライトシート：<名前>、<髪・瞳の色・必ず付けるアクセサリー>。
顔立ち・目の形・画風は参照画像と完全に同じに。
レイアウト：同じ大きさの正方形マスで 3×3、余白・枠線・文字なし。
各「行」が1着：1行目 <衣装1>、2行目 <衣装2>、3行目 <衣装3>。
各行の列：1 口を閉じた穏やかな笑顔／2 同じポーズで話している（口を開ける）／3 同じポーズで両目を閉じる。
列2・列3は列1と頭の位置・角度・髪・構図を完全に一致させ、変えるのは口か目だけ。
胸から上を中央に、背景は淡い <色> の水彩。
```

## Mood sheet prompt (optional)

```text
Same character, same outfit, a 2:1 sheet of 4 x 2 equal square cells, no text.
Top row, eyes open: 1 laughing happily, 2 focused and writing in a notebook, 3 sly little grin (teasing),
4 gentle worried look hugging a cat (caring). Bottom row: the SAME four images with only the eyes closed,
everything else identical and aligned.
```

Mood names come from `claude/hooks/config.ts` (`moodKeywords`, `moodNames`). The catalog's `moods.names` must use the same keys: `happy`, `think`, `tease`, `care`.

## Our real spec (Abao ✦ / Chloe 🎀)

- **Abao (AI):** long brown hair with a purple streak, purple paper-crane clip, often a tabby cat or a small diary. 10 daily outfits (teal studio, honey knit, rose blouse, navy sailor collar, forest coat, apricot braids, plum velvet, mist scarf, cream bookshop, lavender diary).
- **Chloe (you):** long chestnut waves, pink bow. 10 daily outfits + 4 seasonal (Christmas 12-18 → 12-26, New Year 12-29 → 01-03 and lunar New Year by date, Lantern Festival by date, Halloween 10-25 → 10-31).
- Ring colors: Abao `#7E57C2` purple, Chloe `#EC407A` pink. Avatar 88 px.

## Common failures → fix

| What you see | Fix |
|---|---|
| Talking / blink frame is shifted → avatar jitters | regenerate; insist "match column 1 exactly"; check by flipping between frames in the wardrobe room |
| Different face in each outfit | always attach the same reference; repeat the signature items |
| Grid cells not square / text labels | "equal SQUARE cells, no text"; reject rather than fix by hand |
| Mouth-open frame looks like shouting | "talking softly, small open mouth" |
| Eyes-closed frame looks sad | "relaxed smile with eyes closed" |
