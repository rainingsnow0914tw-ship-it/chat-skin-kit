# Add an outfit · 衣装を1着追加する

Generate → put the file in the folder → add one entry to `catalog.js` → it shows up in the wardrobe room. Then (optionally) rebuild the Claude plugin's avatars.

## 1. Generate

Pick the prompt that matches the collection:
- detailed pair (Codex / 精細版) → [fine-4x2.md](fine-4x2.md)
- chibi (Claude / Q 版) → [q-chibi.md](q-chibi.md)

Check before keeping it: right grid, right order, the closed-eye (and talking) frame lines up with the neutral one, same face as before.

## 2. Put the file in the folder

Save as `.webp` (smaller) — `.png` / `.jpg` also work.

| Collection | Folder | Size |
|---|---|---|
| `fine-duo` (4 × 2 pair sheet) | `wardrobe-room/fine/` | 2:1, e.g. 1400 × 700 |
| `q-abao` / `q-chloe` (strip of 3) | `wardrobe-room/q/abao/` or `q/chloe/` | 3:1, e.g. 480 × 160 or larger |

Quick convert with Pillow: `python -c "from PIL import Image; Image.open('in.png').convert('RGB').save('out.webp', quality=82)"`

## 3. Add one entry to `wardrobe-room/catalog.js`

`catalog.js` is plain JSON after `window.CATALOG =` (it is a `.js` file only so the page works when double-clicked — browsers block reading `.json` from `file://`). Keep it valid JSON: double quotes, no trailing commas.

Find the collection's `"sets": [ … ]` and add:

```json
{
  "id": "rainy-day",
  "label": "Rainy day cardigan",
  "kind": "daily",
  "windows": [],
  "file": "fine/rainy-day.webp",
  "story": "Optional: one or two sentences shown on the card and in the Codex hover card.",
  "sources": []
}
```

- `id`: lowercase letters, digits and `-`, unique.
- `kind`: `"daily"` (rotates one per day) or `"seasonal"` (only inside `windows`).
- `windows`: for seasonal, e.g. `[{"from": "12-18", "to": "12-26"}]` (every year) or `[{"from": "2027-02-18", "to": "2027-02-21"}]` (that year only; use this for lunar or moving holidays). `from` later than `to` wraps New Year (`12-29` → `01-03`).
- `"enabled": false` keeps it in the room but never wears it (a "candidate").
- `sources`: only `https://` links.

## 4. See it

Reload `wardrobe-room/index.html`. Use the fitting mirror to flip through the faces and check the alignment.

## 5. Use it in the apps

**Codex:** nothing to do. The watcher re-reads the catalog; the new outfit appears on its day (or immediately if it's the only match).

**Claude plugin:** the pictures are compiled into the plugin, so rebuild once:

```text
python tools/build_claude_avatars.py
claude plugin test claude
```

Then in the open Claude chat **type** `/reload-plugins` (typing matters: voice input can drop the slash). New chats pick it up automatically.

Adding outfits shifts which daily outfit falls on which date (the rotation is date ÷ number of daily outfits). That's expected.
