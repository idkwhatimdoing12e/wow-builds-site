"""Portraits for the raid bosses.

    python scripts/raid-portraits.py

The addon names each raid boss's NPC (Systems/Raids.lua RAID_NPCS, exported by
lua-to-json.py as RAIDS.npcs) and shows its 3D model in game. The site needs
the model's display ID, which only the game knows: the addon saves it in
ForeverDungeonJournalDB.displayIDs (npcID -> displayID) once a boss has been
shown in the journal. So: open each raid in the addon's journal in game, type
/reload, then run this.

It collects the display IDs into data/raid-display-ids.json (kept between
runs) and, for each one without a stored portrait, crops Wowhead's model
preview onto the journal's dark portrait backing and saves it as
public/journal/portraits/<displayID>.webp (96 px), the same as the dungeon
bosses' stored portraits. A crop in data/npc-portraits.json "crops"
([side, left, top] of the 300 px preview) wins over the automatic one.
"""
import glob
import io
import json
import math
import os
import re
import urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FOREVER = r"C:\Program Files (x86)\World of Warcraft\_forever_"
OUT_JSON = os.path.join(ROOT, "data", "raid-display-ids.json")
PORTRAITS = os.path.join(ROOT, "public", "journal", "portraits")
SIZE = 96


def saved_display_ids():
    """npcID -> displayID from every account's ForeverDungeonJournal saved data."""
    out = {}
    for path in glob.glob(os.path.join(FOREVER, "WTF", "Account", "*", "SavedVariables", "ForeverDungeonJournal.lua")):
        src = open(path, encoding="utf-8", errors="replace").read()
        m = re.search(r'\["displayIDs"\] = \{(.*?)\n\}', src, re.S)
        if not m:
            continue
        for npc, disp in re.findall(r"\[(\d+)\] = (\d+)", m.group(1)):
            if int(disp) > 0:
                out[npc] = int(disp)
    return out


def backing():
    """The stored portraits' backing: warm brown in the middle, darker at the rim."""
    im = Image.new("RGB", (SIZE, SIZE))
    inner, outer = (62, 43, 24), (26, 20, 13)
    c = (SIZE - 1) / 2
    for y in range(SIZE):
        for x in range(SIZE):
            t = min(1.0, math.hypot(x - c, y - c) / 60)
            im.putpixel((x, y), tuple(round(inner[i] + (outer[i] - inner[i]) * t) for i in range(3)))
    return im


def auto_crop(render):
    """The face of an upright model, the whole creature otherwise (as the game's portraits)."""
    x0, y0, x1, y1 = render.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    w, h = x1 - x0, y1 - y0
    if h > w * 1.4:  # upright: a square on the head
        side = max(64, round(w * 0.6))
        top_rows = render.crop((x0, y0, x1, y0 + max(8, h // 6))).getchannel("A")
        xs = [x for x in range(top_rows.width) for y in range(top_rows.height) if top_rows.getpixel((x, y)) > 24]
        cx = x0 + (sum(xs) / len(xs) if xs else w / 2)
        return side, round(cx - side / 2), max(0, y0 - round(side * 0.08))
    side = round(max(w, h) * 1.04)
    return side, round(x0 + w / 2 - side / 2), round(y0 + h / 2 - side / 2)


def make_portrait(display_id, crop=None):
    url = f"https://wow.zamimg.com/modelviewer/classicplus/webthumbs/npc/{display_id & 255}/{display_id}.webp"
    req = urllib.request.Request(url, headers={"User-Agent": "dungeon-journal-site/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        render = Image.open(io.BytesIO(r.read())).convert("RGBA")
    side, left, top = crop or auto_crop(render)
    face = render.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
    out = backing()
    out.paste(face, (0, 0), face)
    out.save(os.path.join(PORTRAITS, f"{display_id}.webp"), "WEBP", quality=86, method=6)
    return side, left, top


def main():
    journal = json.load(open(os.path.join(ROOT, "data", "journal.json"), encoding="utf-8"))
    npcs = (journal.get("RAIDS") or {}).get("npcs") or {}
    static = journal.get("STATIC_DISPLAY_IDS") or {}
    known = json.load(open(OUT_JSON, encoding="utf-8")) if os.path.exists(OUT_JSON) else {}
    saved = saved_display_ids()
    crops = (json.load(open(os.path.join(ROOT, "data", "npc-portraits.json"), encoding="utf-8")).get("crops") or {})
    baked = set(json.load(open(os.path.join(ROOT, "data", "baked-portraits.json"), encoding="utf-8")))

    out, missing = {}, []
    for name, npc in sorted(npcs.items(), key=lambda kv: kv[0]):
        npc = str(npc)
        disp = saved.get(npc) or static.get(npc) or (known.get(npc) or {}).get("displayId")
        if not disp:
            missing.append(name)
            continue
        out[npc] = {"name": name, "displayId": int(disp)}
        have = int(disp) in baked or os.path.exists(os.path.join(PORTRAITS, f"{disp}.webp"))
        if not have:
            crop = make_portrait(int(disp), crops.get(str(disp)))
            print(f"  {name}: display {disp}, portrait made (crop {list(crop)})")
    with open(OUT_JSON, "w", encoding="utf-8", newline="\n") as f:
        json.dump(dict(sorted(out.items(), key=lambda kv: int(kv[0]))), f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{len(out)} of {len(npcs)} raid bosses have a portrait -> {OUT_JSON}")
    if missing:
        print("no display ID yet (open their raid in the addon's journal in game, /reload, run this again):")
        print("  " + ", ".join(missing))


if __name__ == "__main__":
    main()
