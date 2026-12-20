import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw

BRAIN = r"C:\Users\Pc\.gemini\antigravity\brain\80729282-c13c-46d8-9625-24993e543a7c"
OUT = r"c:\Users\Pc\Desktop\유틸\UtilBox-Site\clutch-above-the-clouds\assets"
QA_DIR = os.path.join(BRAIN, "scratch")
os.makedirs(OUT, exist_ok=True)
os.makedirs(QA_DIR, exist_ok=True)


def clean_alpha_cut(im: Image.Image, bg_tol: int = 16, feather_tol: int = 38) -> Image.Image:
    """
    Border flood-fill matte cutter from pure #FFFFFF background:
    - Uses max-channel distance from white: dist = max(255-R, 255-G, 255-B)
      so pastel cyan/emerald rings (where R is < 225 even if G=252) are NEVER eaten!
    - Flood-fills strictly from outer borders where dist <= bg_tol.
    - De-contaminates white matte fringe on 1-2px boundary pixels.
    - Keeps only the main connected foreground object(s) >= 120 px area (zero stray edge debris!).
    """
    rgba = im.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    dist = np.max(255 - rgb, axis=2)  # 0 for pure white, >20 for colored/outlined pixels

    can_bg = dist <= bg_tol
    bg = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if can_bg[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if can_bg[h - 1, x] and not bg[h - 1, x]:
            bg[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if can_bg[y, 0] and not bg[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if can_bg[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and can_bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(bg, 0, 255).astype(np.float32)

    # Smooth 2px anti-aliased white-fringe decontamination adjacent to exterior background
    padded = np.pad(bg, 1, mode="constant", constant_values=True)
    adj1 = (
        padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
        | padded[:-2, :-2] | padded[:-2, 2:] | padded[2:, :-2] | padded[2:, 2:]
    ) & (~bg)

    fringe = adj1 & (dist < feather_tol)
    if np.any(fringe):
        ramp = np.clip((dist[fringe].astype(np.float32) - bg_tol) / max(1.0, (feather_tol - bg_tol)), 0.0, 1.0)
        alpha[fringe] = ramp * 255.0
        # Unmix white background contribution on semi-transparent edge pixels
        a_norm = np.clip(ramp, 0.08, 1.0)[:, None]
        raw_rgb = rgb[fringe].astype(np.float32)
        unmixed = np.clip((raw_rgb - (1.0 - a_norm) * 255.0) / a_norm, 0.0, 255.0)
        arr[fringe, :3] = unmixed.astype(np.uint8)

    arr[:, :, 3] = np.clip(alpha, 0, 255).astype(np.uint8)

    # Remove tiny disconnected corner/neighbor specks (< 150 pixels)
    fg = arr[:, :, 3] > 12
    visited = np.zeros((h, w), dtype=bool)
    for sy in range(h):
        for sx in range(w):
            if fg[sy, sx] and not visited[sy, sx]:
                comp = []
                cq = deque([(sy, sx)])
                visited[sy, sx] = True
                while cq:
                    cy, cx = cq.popleft()
                    comp.append((cy, cx))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            cq.append((ny, nx))
                if len(comp) < 150:
                    for cy, cx in comp:
                        arr[cy, cx, 3] = 0

    out = Image.fromarray(arr, mode="RGBA")
    bbox = out.getbbox()
    if bbox:
        # Pad 4px transparent margin around tight bbox so canvas bilinear scaling never clips 1px edges
        cropped = out.crop(bbox)
        cw, ch = cropped.size
        padded_im = Image.new("RGBA", (cw + 8, ch + 8), (0, 0, 0, 0))
        padded_im.paste(cropped, (4, 4))
        return padded_im
    return out


def cut_grid(sheet_path: str, cols: int, rows: int, names: list[str], max_dim: int, bg_tol: int = 16):
    sheet = Image.open(sheet_path).convert("RGB")
    sw, sh = sheet.size
    cw, ch = sw / cols, sh / rows
    saved = []
    idx = 0
    for r in range(rows):
        for c in range(cols):
            # Inset cell by 1.5% so adjacent cell margins never touch
            pad_x = int(cw * 0.015)
            pad_y = int(ch * 0.015)
            box = (
                int(c * cw) + pad_x,
                int(r * ch) + pad_y,
                int((c + 1) * cw) - pad_x,
                int((r + 1) * ch) - pad_y,
            )
            sp = clean_alpha_cut(sheet.crop(box), bg_tol=bg_tol)
            sp.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
            out_file = os.path.join(OUT, names[idx])
            sp.save(out_file, "PNG", optimize=True)
            print(f"SAVED {names[idx]} -> {sp.size}")
            saved.append((names[idx], sp))
            idx += 1
    return saved


def main():
    # 1. 3 Sector Arena Backgrounds (1280x720)
    arenas = {
        "sector_a.jpg": "sector_a_hangar_1797775104952.jpg",
        "sector_mid.jpg": "sector_mid_plaza_1797775106593.jpg",
        "sector_b.jpg": "sector_b_relay_1797775105077.jpg",
    }
    for dst, src in arenas.items():
        im = Image.open(os.path.join(BRAIN, src)).convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
        im.save(os.path.join(OUT, dst), "JPEG", quality=90, optimize=True)
        print(f"SAVED {dst} -> {im.size}")

    # 2. Tactical Minimap Blueprint (crop excess outer dark margin slightly & save 660x320 crisp HUD blueprint)
    mm = Image.open(os.path.join(BRAIN, "tactical_minimap_1797775210555.jpg")).convert("RGB")
    mw, mh = mm.size
    mm_crop = mm.crop((int(mw * 0.02), int(mh * 0.11), int(mw * 0.98), int(mh * 0.89)))
    mm_crop = mm_crop.resize((660, 300), Image.Resampling.LANCZOS)
    mm_crop.save(os.path.join(OUT, "tactical_minimap.jpg"), "JPEG", quality=92, optimize=True)
    print("SAVED tactical_minimap.jpg ->", mm_crop.size)

    all_sprites = []

    # 3. 4 Combat Targets (2x2)
    all_sprites.extend(
        cut_grid(
            os.path.join(BRAIN, "combat_targets_2x2_1797775258478.jpg"),
            2,
            2,
            ["target_striker.png", "target_flick.png", "target_flanker.png", "target_friendly.png"],
            max_dim=220,
            bg_tol=14,
        )
    )

    # 4. 6 Esports Rank Tier Emblems (3x2)
    all_sprites.extend(
        cut_grid(
            os.path.join(BRAIN, "tier_emblems_3x2_1797775245094.jpg"),
            3,
            2,
            [
                "rank_bronze.png",
                "rank_silver.png",
                "rank_gold.png",
                "rank_diamond.png",
                "rank_apex.png",
                "rank_radiant.png",
            ],
            max_dim=220,
            bg_tol=15,
        )
    )

    # 5. Optional 4 HUD Icons (2x2) if already generated
    hud_candidates = [f for f in os.listdir(BRAIN) if f.startswith("hud_icons_2x2") and f.endswith(".jpg")]
    if hud_candidates:
        hud_candidates.sort()
        all_sprites.extend(
            cut_grid(
                os.path.join(BRAIN, hud_candidates[-1]),
                2,
                2,
                ["icon_crest.png", "icon_radar_alert.png", "icon_overdrive.png", "icon_trophy.png"],
                max_dim=180,
                bg_tol=15,
            )
        )

    # Build Dark-Slate + Checkerboard Visual QA Contact Sheet
    cols = 5
    rows = (len(all_sprites) + cols - 1) // cols
    cell_w, cell_h = 250, 260
    sheet_qa = Image.new("RGB", (cols * cell_w, rows * cell_h), (11, 25, 44))
    draw = ImageDraw.Draw(sheet_qa)
    for idx, (name, sp) in enumerate(all_sprites):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell_w, r * cell_h
        draw.rectangle([x0 + 6, y0 + 6, x0 + cell_w - 6, y0 + cell_h - 6], outline=(27, 61, 95), width=2)
        px = x0 + (cell_w - sp.width) // 2
        py = y0 + (cell_h - 28 - sp.height) // 2 + 6
        sheet_qa.paste(sp, (px, py), sp)
        draw.text((x0 + 14, y0 + cell_h - 24), f"{name} ({sp.width}x{sp.height})", fill=(125, 211, 252))

    qa_path = os.path.join(QA_DIR, "skyline_sprites_qa.png")
    sheet_qa.save(qa_path, "PNG")
    print("QA CONTACT SHEET:", qa_path)


if __name__ == "__main__":
    main()
