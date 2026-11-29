#!/usr/bin/env python3
"""
TRAXELIA Desktop & Installer Icon Generator
Builds official multi-resolution Tauri/Windows/Linux/Web icons from public/pwa-maskable-512.png
with the official TRAXELIA squircle container and Cyan -> Blue -> Violet -> Magenta gradient border.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC_PNG = ROOT / "public" / "pwa-maskable-512.png"
TAURI_ICONS = ROOT / "src-tauri" / "icons"
PUBLIC_DIR = ROOT / "public"

TAURI_ICONS.mkdir(parents=True, exist_ok=True)


def lerp_color(c1, c2, t):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))


def traxelia_gradient_rgb(t: float):
    # Official TRAXELIA palette: #00D6E6 -> #3B82FF -> #A855F7 -> #FF3EC7
    stops = [
        (0.00, (0, 214, 230)),
        (0.35, (59, 130, 255)),
        (0.70, (168, 85, 247)),
        (1.00, (255, 62, 199)),
    ]
    t = max(0.0, min(1.0, t))
    for i in range(len(stops) - 1):
        t0, c0 = stops[i]
        t1, c1 = stops[i + 1]
        if t0 <= t <= t1:
            local = (t - t0) / max(1e-6, (t1 - t0))
            return lerp_color(c0, c1, local)
    return stops[-1][1]


def build_master_squircle(size: int = 512) -> Image.Image:
    # Supersample 2x for razor-sharp anti-aliasing
    ss = size * 2
    src = Image.open(SRC_PNG).convert("RGBA")

    # Tighter crop (10% margin) so the T glyph is bold and crisp at 16px/32px taskbar sizes
    w, h = src.size
    pad = int(w * 0.09)
    cropped = src.crop((pad, pad, w - pad, h - pad)).resize((ss, ss), Image.Resampling.LANCZOS)

    # Rounded squircle mask
    radius = int(ss * 0.22)
    mask = Image.new("L", (ss, ss), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle((0, 0, ss - 1, ss - 1), radius=radius, fill=255)

    base = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    base.paste(cropped, (0, 0), mask)

    # Build diagonal TRAXELIA gradient ring border
    grad_img = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    px = grad_img.load()
    denom = float(2 * (ss - 1))
    for y in range(ss):
        for x in range(ss):
            r, g, b = traxelia_gradient_rgb((x + y) / denom)
            px[x, y] = (r, g, b, 235)

    border_w = max(8, int(ss * 0.022))
    ring_mask = Image.new("L", (ss, ss), 0)
    rdraw = ImageDraw.Draw(ring_mask)
    rdraw.rounded_rectangle((0, 0, ss - 1, ss - 1), radius=radius, fill=255)
    rdraw.rounded_rectangle(
        (border_w, border_w, ss - 1 - border_w, ss - 1 - border_w),
        radius=max(1, radius - border_w),
        fill=0,
    )

    ring = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    ring.paste(grad_img, (0, 0), ring_mask)

    combined = Image.alpha_composite(base, ring)
    return combined.resize((size, size), Image.Resampling.LANCZOS)


def main():
    master = build_master_squircle(512)

    # Tauri desktop icons
    master.save(TAURI_ICONS / "icon.png", "PNG")
    master.resize((256, 256), Image.Resampling.LANCZOS).save(TAURI_ICONS / "128x128@2x.png", "PNG")
    master.resize((128, 128), Image.Resampling.LANCZOS).save(TAURI_ICONS / "128x128.png", "PNG")
    master.resize((32, 32), Image.Resampling.LANCZOS).save(TAURI_ICONS / "32x32.png", "PNG")

    # Multi-resolution Windows ICO (16..256)
    master.save(
        TAURI_ICONS / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # Web favicons aligned with official icon
    master.save(
        PUBLIC_DIR / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )
    master.resize((32, 32), Image.Resampling.LANCZOS).save(PUBLIC_DIR / "favicon-32x32.png", "PNG")
    master.resize((16, 16), Image.Resampling.LANCZOS).save(PUBLIC_DIR / "favicon-16x16.png", "PNG")

    print("TRAXELIA desktop & favicon icons regenerated successfully.")


if __name__ == "__main__":
    main()
