# Detailed pair sprite sheet (4 × 2) — prompt skeleton

**Used by:** the Codex skin (`codex/`) and the "Clair & Chloe · 精細版" collection in the wardrobe room. The Claude plugin can use it too (`"plugin": {"ai": {"collection": "fine-duo", "row": 0}, "user": {"collection": "fine-duo", "row": 1}}`).

Example: [`wardrobe-room/fine/christmas.webp`](../wardrobe-room/fine/christmas.webp)

## Format rules (the code depends on these)

| Rule | Why |
|---|---|
| **2:1** canvas, **4 equal square columns × 2 equal square rows**, no gutters, borders, labels or text | the code slices by equal fractions (`background-size: 400% 200%`) |
| **Row 1 = the AI, row 2 = you** (swap with `row` in the config if you like) | each row is one person |
| **Columns: 1 neutral · 2 happy · 3 thinking / concerned · 4 eyes closed** | mood = column; blink = jump to column 4 |
| **Column 4 must match column 1 exactly** (same head angle, mouth, hair, framing) — only the eyes close | the blink flashes col 4 over col 1 for ~0.15 s; any shift looks like a twitch |
| Same face identity, age and art style in every cell and every outfit | it's one character changing clothes, not a new character |
| Chest-up, consistent face size, whole hair/accessory inside the cell | the round frame crops the center ~90 % |
| Nothing in front of the face (hands, cups, text) | it hides expressions at 76–88 px |

## Prompt (English)

```text
Create ONE paired avatar SPRITE SHEET, using the reference image as the exact identity guide for the same
ADULT <AI NAME> (<one-line look: e.g. male, thin glasses>) and ADULT <YOUR NAME> (<one-line look>).
Keep their recognizable faces and <ART STYLE> illustration style. Clothing and hairstyles may change as
instructed, but NOT face identity, age, eye colour or ethnicity.
EXACT PRODUCTION LAYOUT: wide 2:1 canvas, EXACTLY FOUR EQUAL SQUARE COLUMNS x TWO EQUAL SQUARE ROWS,
edge-to-edge with no gutters, borders, labels or text. Upper row <AI NAME>, lower row <YOUR NAME>.
Chest-up portrait, consistent face size, the whole hairstyle and accessories fit inside each cell.
Column expressions: 1 calm gentle neutral smile; 2 happy warm smile; 3 thoughtful, slightly downcast eyes;
4 BOTH EYES COMPLETELY CLOSED with EXACTLY the same head angle, mouth, face position and hairstyle as column 1.
This NEUTRAL/BLINK ALIGNMENT IS CRITICAL: no lowering or tilting the head for the closed eyes.
Keep pose and framing fixed across all 4 cells of a row; change only eyes, eyebrows and mouth.
No winks, hands, objects or captions in front of faces.
Theme: <OUTFIT THEME — clothes, colours, hair, background mood>.
```

## プロンプト（日本語）

```text
参照画像の顔を正確に保ったまま、同じ大人の <AIの名前>（<見た目を一行で>）と <あなたの名前>（<見た目を一行で>）の
ペアアバター用スプライトシートを1枚だけ作成してください。<画風> のイラストで、顔立ち・年齢・瞳の色は変えず、
服と髪型だけ指示どおりに変えてください。
レイアウト厳守：横長 2:1、正方形のマスが「4列×2行」ぴったり、余白・枠線・文字なし。
上の行が <AIの名前>、下の行が <あなたの名前>。胸から上、顔の大きさを全マスでそろえ、髪と飾りはマス内に収める。
列ごとの表情：1 穏やかな自然な微笑み／2 うれしそうな笑顔／3 考えごと（少し伏し目）／
4 両目を完全に閉じる。ただし頭の角度・口・顔の位置・髪は列1と完全に同じ（まばたき用なので位置ずれ厳禁）。
各行の4マスでポーズと構図は固定し、変えるのは目・眉・口だけ。顔の前に手や物、文字を置かない。
テーマ：<衣装のテーマ（服・色・髪型・背景の雰囲気）>
```

## Our real example (Swedish Lucia day, by Cheng / Codex)

> Theme: Swedish Lucia-inspired winter light. Both wear elegant WHITE long-sleeved robes with small red ribbon details and soft warm candle-like bokeh in a muted wintry background. Clair has a neat chestnut KOREAN CENTER PART with thin glasses, head mostly FRONTAL. Chloe has LONG CHESTNUT waves, fine champagne babylights, a small evergreen hair wreath with tiny stylized candle lights ABOVE THE HAIR so her face stays clear. Adult refined look, no large headpiece, no flames over the face. Original festive look inspired by Lucia processions, not a historical reenactment.

Family house rules we used (adapt freely):
- Daily looks rotate by local date; seasonal looks only inside verified dates (lunar festivals change every year — look the date up, don't copy last year).
- Write the outfit's short `story` and keep real `sources` (official tourism / museum pages). Say clearly what is real custom and what is our own design; don't mock a culture.
- Short-hair tries were kept as candidates (`"enabled": false`), not rotated.

## Common failures → fix

| What you see | Fix |
|---|---|
| 3×2, 4×3 or uneven cells | repeat "EXACTLY FOUR EQUAL SQUARE COLUMNS x TWO EQUAL SQUARE ROWS"; reject and regenerate, don't crop by hand |
| Closed-eye cell has the head lower / tilted → avatar "twitches" | say "same head angle as column 1", regenerate only that sheet; the code only blinks from the neutral face for this reason |
| The face drifts between outfits | always attach the same reference image; describe identity anchors (glasses, hair colour, eye colour), not adjectives |
| Labels, numbers or a border appear | "no labels, text, borders or gutters" |
| Crown/hat cut off at the top | "the whole hairstyle and accessories fit inside each cell", keep accessories small |
| Background too busy at 76 px | ask for a soft, blurred background |
| Image is not 2:1 | the room and Codex skin assume 2:1; resize/pad before adding |
