"""Pack transparent source sheets. Arguments: buildings, props, traveler, villagers, gardens."""
import json
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/assets/village"
OUT.mkdir(parents=True, exist_ok=True)
frames = {}
atlas = Image.new("RGBA", (1024, 1024))
cursor_x = cursor_y = row_height = 0


def cut(sheet, bounds, height):
    tile = sheet.crop(bounds)
    alpha = tile.getchannel("A").point(lambda a: 255 if a >= 155 else 0)
    tile.putalpha(alpha)
    tile = tile.crop(alpha.getbbox())
    width = round(tile.width * height / tile.height)
    tile = tile.resize((width, height), Image.Resampling.LANCZOS)
    tile.putalpha(tile.getchannel("A").point(lambda a: 255 if a >= 135 else 0))
    return tile


def pack(name, tile):
    global cursor_x, cursor_y, row_height
    if cursor_x + tile.width + 2 > atlas.width:
        cursor_y += row_height + 2
        cursor_x = row_height = 0
    if cursor_y + tile.height > atlas.height:
        raise ValueError("Increase atlas height")
    atlas.paste(tile, (cursor_x, cursor_y))
    frames[name] = {"frame": {"x": cursor_x, "y": cursor_y, "w": tile.width, "h": tile.height},
                    "trimmed": False, "rotated": False,
                    "sourceSize": {"w": tile.width, "h": tile.height},
                    "spriteSourceSize": {"x": 0, "y": 0, "w": tile.width, "h": tile.height}}
    cursor_x += tile.width + 2
    row_height = max(row_height, tile.height)


buildings, props, traveler, villagers, gardens = [Image.open(p).convert("RGBA") for p in sys.argv[1:]]
names = ["home", "about", "projects", "skills", "experience", "contact", "chai", "banyan", "temple"]
for i, name in enumerate(names):
    x, y = i % 3, i // 3
    columns = [0, 417, 849, 1254] if y == 2 else [0, 419, 835, 1254]
    rows = [0, 404, 806, 1254]
    pack(name, cut(buildings, (columns[x], rows[y], columns[x+1], rows[y+1]), 142 if name == "banyan" else 126))
names = ["pond", "mango", "bench", "flowers", "lamp", "fence", "github", "cat", "dog"]
for i, (name, height) in enumerate(zip(names, [99, 122, 32, 26, 47, 23, 36, 11, 23])):
    x, y = i % 3, i // 3
    columns, rows = [0, 425, 857, 1293], [0, 402, 811, 1217]
    pack(name, cut(props, (columns[x], rows[y], columns[x+1], rows[y+1]), height))
for i in range(16):
    x, y = i % 4, i // 4
    tile = cut(traveler, (round(x*traveler.width/4), round(y*traveler.height/4),
                          round((x+1)*traveler.width/4), round((y+1)*traveler.height/4)), 35)
    pack(f"walk-{i}", tile)
    if i == 0:
        face = tile.crop((0, 0, tile.width, 18))
        face.resize((face.width*4, 72), Image.Resampling.NEAREST).save(OUT/"visitor.png")
for i, name in enumerate(["chaiwala", "linkedin", "twitter", "photographer", "aaji", "artisan", "gardener", "neighbor"]):
    x, y = i % 4, i // 4
    pack(name, cut(villagers, (round(x*villagers.width/4), round(y*villagers.height/2),
                               round((x+1)*villagers.width/4), round((y+1)*villagers.height/2)), 35))
for i, (name, height) in enumerate(zip(["flowerbed","shrub","stones","cart","grasses","wall","pots","lantern"],[24,25,22,40,14,22,18,49])):
    x,y=i%4,i//4
    pack(name,cut(gardens,(round(x*gardens.width/4),round(y*gardens.height/2),
                           round((x+1)*gardens.width/4),round((y+1)*gardens.height/2)),height))
atlas = atlas.crop((0, 0, atlas.width, cursor_y + row_height))
atlas.save(OUT/"sprites.png", optimize=True)
(OUT/"sprites.json").write_text(json.dumps({"frames": frames, "meta": {"size": {"w": atlas.width, "h": atlas.height}}}, separators=(",", ":")))
