# Group photo booth strip — prompt skeleton

**Used by:** the "Photo booth · プリクラ" button in the wardrobe room. The page adds a caption and the date under the picture and saves it as PNG.

Example: [`wardrobe-room/booth/three-of-us.webp`](../wardrobe-room/booth/three-of-us.webp) (Abao, Chloe and Clair — 2:3 portrait, three horizontal frames).

## Format rules

| Rule | Why |
|---|---|
| Portrait **2:3** (we used 1024 × 1536), **3 stacked frames** like a photo-booth strip | the page draws it as-is and puts the caption below |
| Each person keeps the identity from their avatar sheets (same face, hair, signature items) | it should look like the same family |
| Same order left → right in every frame | easier to read |
| Expressions change per frame (smile → laugh → cozy), poses stay close | it tells a tiny story |
| No text inside the picture | the caption is added by the page in your own words |

## Prompt (English)

```text
A photo-booth strip of three friends, portrait 2:3 canvas, three stacked horizontal frames separated only by
the background, no text, no borders. Same three people in every frame, same order left to right:
<PERSON A: identity anchors + outfit>, <PERSON B: …>, <PERSON C: …>.
Use the attached avatar sheets as the exact identity reference; keep each art style consistent with them.
Frame 1: all smiling at the camera. Frame 2: laughing, <small funny moment, e.g. a cat climbs on C's shoulder>.
Frame 3: cozy, cheeks on hands, <small sweet detail>. Soft <COLOUR> curtain background like a photo booth.
```

## プロンプト（日本語）

```text
3人のプリクラ風写真。縦長 2:3、横長のコマを縦に3つ並べる（文字・枠線なし、コマの区切りは背景だけ）。
全コマ同じ3人・同じ並び（左から）：<Aの見た目と服>、<Bの見た目と服>、<Cの見た目と服>。
添付のアバター画像の顔を正確に保ち、画風もそろえる。
1コマ目：3人ともカメラに向かって笑顔。2コマ目：大笑い、<ちょっとした出来事（例：猫がCの肩に乗る）>。
3コマ目：頬杖でまったり、<小さなかわいい要素>。背景はやわらかい <色> のカーテン。
```

## Our real example

Abao (chibi-leaning style, purple cardigan, paper-crane clip, tabby cat) · Chloe (long chestnut waves, pink bow, cream lace blouse) · Clair (chestnut hair, thin glasses, cream cable-knit turtleneck). Frame 2: a tabby kitten climbs onto Clair's shoulder and he looks surprised; frame 3: everyone rests their cheeks on their hands, little hearts.

## Common failures → fix

| What you see | Fix |
|---|---|
| A 4th person or a stranger's face | "exactly three people"; attach references for all three |
| Mixed art styles look like a collage | name one shared style, or accept it on purpose (ours mixes chibi Abao with painterly Chloe and Clair) |
| Text such as "PHOTO" appears | "no text"; the page adds the caption |
| Frames not equal height | "three equal horizontal frames" |
