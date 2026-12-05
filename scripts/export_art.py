"""Export standalone portraits, the social preview, and the runtime asset manifest."""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / "public/assets/village"
atlas = Image.open(root / "sprites.png")
frames = json.loads((root / "sprites.json").read_text())["frames"]


def sprite(name):
    frame = frames[name]["frame"]
    x, y, w, h = (frame[key] for key in ("x", "y", "w", "h"))
    return atlas.crop((x, y, x + w, y + h))


portraits = root / "portraits"
portraits.mkdir(exist_ok=True)
people = ["chaiwala", "github", "linkedin", "twitter", "photographer", "aaji", "artisan", "gardener", "neighbor"]
for name in people:
    sprite(name).save(portraits / (name + ".png"))

world = json.loads((root / "mohalla.tmj").read_text())
terrain = Image.open(root / "terrain.png")
size, columns = world["tilewidth"], world["tilesets"][0]["columns"]
scene = Image.new("RGBA", (world["width"] * size, world["height"] * size))
for i, gid in enumerate(world["layers"][0]["data"]):
    x, y = (gid - 1) % columns * size, (gid - 1) // columns * size
    tile = terrain.crop((x, y, x + size, y + size))
    scene.paste(tile, (i % world["width"] * size, i // world["width"] * size))

layers = {"Buildings", "Decoration", "Villagers"}
items = [obj for layer in world["layers"] if layer["name"] in layers for obj in layer["objects"]]
for obj in sorted(items, key=lambda item: item["y"]):
    tile = sprite(obj["name"])
    width = int(next((prop["value"] for prop in obj["properties"] if prop["name"] == "displayWidth"), tile.width))
    tile = tile.resize((width, round(width * tile.height / tile.width)), Image.Resampling.NEAREST)
    scene.alpha_composite(tile, (round(obj["x"] - width / 2), round(obj["y"] - tile.height)))

preview = scene.crop((263, 160, 863, 475)).resize((1200, 630), Image.Resampling.NEAREST)
preview.convert("RGB").save(root / "social.png", optimize=True)
manifest = {
    "art": "Original sprite artwork generated for Bhargav Thakar using OpenAI ImageGen.",
    "licensing": {
        "village": "Original generated and authored project assets. No third-party sprite pack is included.",
        "fonts": "DM Sans and Press Start 2P are licensed under SIL OFL 1.1. Copies in /licenses/.",
        "profile": "The GitHub account avatar and owner-supplied résumé are personal portfolio assets.",
    },
    "atlas": {"image": "sprites.png", "frames": "sprites.json", "size": list(atlas.size), "origin": [0.5, 1]},
    "ground": {"path": "terrain.png", "dimensions": list(terrain.size), "tileSize": [size, size]},
    "world": {
        "path": "mohalla.tmj", "dimensions": list(scene.size), "collisionLayer": "Collision",
        "interactionLayer": "Entrances", "units": "World pixels, bottom-center sprite origin",
    },
    "animations": {
        "walk": {"south": [0, 1, 2, 3], "west": [4, 5, 6, 7], "east": [8, 9, 10, 11],
                 "north": [12, 13, 14, 15], "framePrefix": "walk-", "fps": 8},
        "idle": "First directional frame with breathing",
        "environment": "Steam, ripples, birds, butterflies, foliage, signs, sleeping cat, lamplight and fireflies",
    },
    "portraits": {name: {"path": "portraits/" + name + ".png", "dimensions": list(sprite(name).size)} for name in people},
    "ui": {
        "visitor": {"path": "visitor.png", "dimensions": list(Image.open(root / "visitor.png").size)},
        "preview": {"path": "social.png", "dimensions": list(preview.size)},
    },
}
(root / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
