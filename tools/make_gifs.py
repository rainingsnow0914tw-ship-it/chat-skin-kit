"""Make animated preview GIFs (blink / talk / mood / outfit carousel) from the wardrobe sprites.

Usage:  python tools/make_gifs.py            -> writes docs/*.gif
Reads wardrobe-room/catalog.js (same data the preview room uses). Needs Pillow.
"""
import json, re, pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
ROOM = ROOT / "wardrobe-room"
OUT = ROOT / "docs"
SIZE = 160          # avatar diameter in the GIF
RING = 6
COLORS = {"ai": (155, 107, 214), "user": (236, 64, 122), "clair": (217, 141, 63)}
BG = (29, 23, 18)


def load_catalog():
    text = (ROOM / "catalog.js").read_text(encoding="utf-8")
    return json.loads(text[text.index("{"): text.rindex("}") + 1])


def cells(path, cols, rows):
    im = Image.open(path).convert("RGB")
    w, h = im.size[0] // cols, im.size[1] // rows
    return [[im.crop((c * w, r * h, (c + 1) * w, (r + 1) * h)) for c in range(cols)] for r in range(rows)]


def circle(img, color):
    img = img.resize((SIZE, SIZE), Image.LANCZOS)
    tile = Image.new("RGB", (SIZE + RING * 2, SIZE + RING * 2), BG)
    d = ImageDraw.Draw(tile)
    d.ellipse((0, 0, tile.width - 1, tile.height - 1), fill=color)
    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, SIZE - 1, SIZE - 1), fill=255)
    tile.paste(img, (RING, RING), mask)
    return tile


def row(tiles, gap=24):
    w = sum(t.width for t in tiles) + gap * (len(tiles) + 1)
    h = max(t.height for t in tiles) + gap * 2
    canvas = Image.new("RGB", (w, h), BG)
    x = gap
    for t in tiles:
        canvas.paste(t, (x, gap))
        x += t.width + gap
    return canvas


def save(frames, name):
    OUT.mkdir(exist_ok=True)
    imgs = [f for f, _ in frames]
    durs = [d for _, d in frames]
    pal = [im.convert("P", palette=Image.ADAPTIVE, colors=128) for im in imgs]
    pal[0].save(OUT / name, save_all=True, append_images=pal[1:], duration=durs, loop=0, optimize=True, disposal=2)
    print(name, round((OUT / name).stat().st_size / 1024), "KB")


def q_strip(coll, set_):
    return cells(ROOM / set_["file"], 3, 1)[0]  # natural, talk, closed


def blink_talk(nat, talk, closed):
    """one ~2.6s cycle: idle, chat a bit, blink"""
    return [(nat, 900), (talk, 160), (nat, 140), (talk, 160), (nat, 140), (talk, 160), (nat, 700), (closed, 140)]


def main():
    cat = load_catalog()
    colls = {c["id"]: c for c in cat["collections"]}

    # 1) Q pair: Abao + Chloe, outfit carousel with talk + blink
    qa, qc = colls["q-abao"]["sets"], colls["q-chloe"]["sets"]
    frames = []
    for i in range(min(6, len(qa), len(qc))):
        a = [circle(x, COLORS["ai"]) for x in q_strip(None, qa[i])]
        c = [circle(x, COLORS["user"]) for x in q_strip(None, qc[i])]
        # Abao talks first, then Chloe; each blinks
        frames += [(row([a[0], c[0]]), 700), (row([a[1], c[0]]), 160), (row([a[0], c[0]]), 140), (row([a[1], c[0]]), 160),
                   (row([a[0], c[0]]), 500), (row([a[0], c[1]]), 160), (row([a[0], c[0]]), 140), (row([a[0], c[1]]), 160),
                   (row([a[2], c[0]]), 140), (row([a[0], c[0]]), 500), (row([a[0], c[2]]), 140), (row([a[0], c[0]]), 300)]
    save(frames, "q-pair.gif")

    # 2) Fine duo: Clair + Chloe, outfit carousel with blink
    fine = [s for s in colls["fine-duo"]["sets"] if s.get("kind") != "candidate"]
    frames = []
    for s in fine[:8]:
        g = cells(ROOM / s["file"], 4, 2)
        cl = [circle(x, COLORS["clair"]) for x in g[0]]
        ch = [circle(x, COLORS["user"]) for x in g[1]]
        frames += [(row([cl[0], ch[0]]), 900), (row([cl[3], ch[0]]), 140), (row([cl[0], ch[0]]), 500),
                   (row([cl[1], ch[1]]), 900), (row([cl[0], ch[3]]), 140), (row([cl[0], ch[0]]), 400)]
    save(frames, "fine-duo.gif")

    # 3) Abao moods: happy / think / tease / care, each blinks
    m = cells(ROOM / "moods" / "abao-diary.webp", 4, 2)
    frames = []
    for i in range(4):
        o, c = circle(m[0][i], COLORS["ai"]), circle(m[1][i], COLORS["ai"])
        frames += [(row([o]), 1100), (row([c]), 150), (row([o]), 600)]
    save(frames, "abao-moods.gif")


if __name__ == "__main__":
    main()
