import os
from collections import deque
import numpy as np
from PIL import Image

BRAIN = r"C:\Users\Pc\.gemini\antigravity\brain\80729282-c13c-46d8-9625-24993e543a7c"
OUT = r"C:\Users\Pc\Desktop\유틸\UtilBox-Site\clutch-above-the-clouds\assets"
os.makedirs(OUT, exist_ok=True)

def flood_cut_white(im, thresh=240):
    rgba = im.convert("RGBA")
    arr = np.array(rgba)
    h, w, _ = arr.shape
    is_white = (arr[:, :, 0] >= thresh) & (arr[:, :, 1] >= thresh) & (arr[:, :, 2] >= thresh)
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_white[0, x]: bg[0, x] = True; q.append((0, x))
        if is_white[h - 1, x]: bg[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_white[y, 0] and not bg[y, 0]: bg[y, 0] = True; q.append((y, 0))
        if is_white[y, w - 1] and not bg[y, w - 1]: bg[y, w - 1] = True; q.append((y, w - 1))
    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_white[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    # Soft 1px fringe feather on pixels touching bg that are very bright
    arr[bg, 3] = 0
    # Slight anti-fringe: pixels adjacent to bg with luminance > 225 become semi-transparent
    padded = np.pad(bg, 1, mode="constant", constant_values=False)
    adj = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    lum = (arr[:, :, 0].astype(np.int32) + arr[:, :, 1] + arr[:, :, 2]) // 3
    fringe = adj & (~bg) & (lum > 220)
    arr[fringe, 3] = 60

    out = Image.fromarray(arr)
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    return out

# 1. Background (resize cleanly to 1280x720 Web-optimized JPG)
bg = Image.open(os.path.join(BRAIN, "bg_sky_arena_1797773548594.jpg")).convert("RGB")
bg = bg.resize((1280, 720), Image.Resampling.LANCZOS)
bg.save(os.path.join(OUT, "bg_sky_arena.jpg"), quality=90)

# 2. Jet sprite
jet_raw = Image.open(os.path.join(BRAIN, "sprite_sky_jet_1797773555663.jpg"))
jet = flood_cut_white(jet_raw, thresh=240)
jet.thumbnail((280, 160), Image.Resampling.LANCZOS)
jet.save(os.path.join(OUT, "jet.png"))

# 3. 2x2 Drone sprites
sheet = Image.open(os.path.join(BRAIN, "sprite_drone_targets_1797773548285.jpg"))
sw, sh = sheet.size
quads = {
    "drone_scout.png": (0, 0, sw // 2, sh // 2),
    "drone_gold.png": (sw // 2, 0, sw, sh // 2),
    "drone_boss.png": (0, sh // 2, sw // 2, sh),
    "drone_emp.png": (sw // 2, sh // 2, sw, sh),
}
for name, box in quads.items():
    sp = flood_cut_white(sheet.crop(box), thresh=240)
    sp.thumbnail((200, 200), Image.Resampling.LANCZOS)
    sp.save(os.path.join(OUT, name))
    print("SAVED:", name, sp.size)

print("ALL SPRITES READY IN:", OUT)
