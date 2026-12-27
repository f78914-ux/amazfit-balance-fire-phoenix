#!/usr/bin/env python3
"""
Generate all native 480x480 PNG assets for the Fire Rescue Phoenix watchface
(Amazfit Balance / Zepp OS 3.x).
"""

import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance, ImageChops

PROJECT_DIR = "/home/antigravity/fire-phoenix-balance"
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets", "balance")
PHOENIX_SRC = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/29b27d95-d4aa-499b-a896-61ef6e4aea73/phoenix_emblem_base_1798328905180.jpg"

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_CJK_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"

W, H = 480, 480
CX, CY = 240, 240


def ensure_dirs():
    for sub in ["", "anim", "digits", "aod", "hands", "icons", "editor", "preview"]:
        os.makedirs(os.path.join(ASSETS_DIR, sub), exist_ok=True)


def draw_glow_line(base_img, p0, p1, color_core, color_glow, width=2, glow_radius=3):
    glow = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    dg = ImageDraw.Draw(glow)
    dg.line([p0, p1], fill=color_glow, width=width + 2)
    glow = glow.filter(ImageFilter.GaussianBlur(glow_radius))
    base_img.alpha_composite(glow)
    d = ImageDraw.Draw(base_img)
    d.line([p0, p1], fill=color_core, width=width)


def draw_curved_text(img, text, radius, center_angle_deg, char_step_deg, font, fill, clockwise=True):
    """Draw text along a circular arc around (CX, CY). Angle 0 is 12 o'clock."""
    n = len(text)
    if n == 0:
        return
    total_span = (n - 1) * char_step_deg
    start_angle = center_angle_deg - total_span / 2.0 if clockwise else center_angle_deg + total_span / 2.0

    for i, ch in enumerate(text):
        ang_deg = start_angle + i * char_step_deg if clockwise else start_angle - i * char_step_deg
        rad = math.radians(ang_deg - 90.0)
        x = CX + radius * math.cos(rad)
        y = CY + radius * math.sin(rad)

        # Render single char on a small RGBA patch and rotate
        patch = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
        dp = ImageDraw.Draw(patch)
        dp.text((20, 20), ch, font=font, fill=fill, anchor="mm")
        rot_angle = -ang_deg if clockwise else (180.0 - ang_deg)
        patch = patch.rotate(rot_angle, resample=Image.BICUBIC, expand=True)
        pw, ph = patch.size
        img.alpha_composite(patch, (int(round(x - pw / 2)), int(round(y - ph / 2))))


def generate_background():
    """Pre-render static 480x480 AMOLED background with outer tick marks, subtle ember glow, arc tracks, and labels."""
    bg = Image.new("RGBA", (W, H), (0, 0, 0, 255))

    # Subtle radial warm dark ember glow in center (AMOLED-friendly dark charcoal-ember)
    glow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dg = ImageDraw.Draw(glow_layer)
    for r in range(185, 10, -5):
        t = (185 - r) / 175.0
        alpha = int(28 * (t ** 1.6))
        dg.ellipse([CX - r, CY + 25 - r, CX + r, CY + 25 + r], fill=(140, 35, 5, alpha))
    bg.alpha_composite(glow_layer)

    # Outer bezel ring ticks (keep >= 4px margin from 240px edge => r <= 236)
    draw = ImageDraw.Draw(bg)
    # Faint outer circular track ring
    draw.ellipse([CX - 235, CY - 235, CX + 235, CY + 235], outline=(45, 22, 10, 255), width=1)
    draw.ellipse([CX - 216, CY - 216, CX + 216, CY + 216], outline=(38, 18, 8, 255), width=1)

    # 240 sub-ticks (every 1.5 deg)
    for i in range(240):
        ang = math.radians(i * 1.5 - 90.0)
        if i % 4 == 0:
            continue
        r0, r1 = 229, 234
        p0 = (CX + r0 * math.cos(ang), CY + r0 * math.sin(ang))
        p1 = (CX + r1 * math.cos(ang), CY + r1 * math.sin(ang))
        draw.line([p0, p1], fill=(82, 42, 20, 255), width=1)

    # 60 second ticks
    tick_glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dtg = ImageDraw.Draw(tick_glow)
    for s in range(60):
        ang = math.radians(s * 6.0 - 90.0)
        if s % 5 == 0:
            r0, r1 = 220, 235
            p0 = (CX + r0 * math.cos(ang), CY + r0 * math.sin(ang))
            p1 = (CX + r1 * math.cos(ang), CY + r1 * math.sin(ang))
            dtg.line([p0, p1], fill=(255, 110, 20, 210), width=6)
        else:
            r0, r1 = 226, 235
            p0 = (CX + r0 * math.cos(ang), CY + r0 * math.sin(ang))
            p1 = (CX + r1 * math.cos(ang), CY + r1 * math.sin(ang))
            draw.line([p0, p1], fill=(155, 78, 34, 255), width=2)

    tick_glow = tick_glow.filter(ImageFilter.GaussianBlur(3.5))
    bg.alpha_composite(tick_glow)

    draw = ImageDraw.Draw(bg)
    for s in range(0, 60, 5):
        ang = math.radians(s * 6.0 - 90.0)
        r0, r1 = 221, 235
        p0 = (CX + r0 * math.cos(ang), CY + r0 * math.sin(ang))
        p1 = (CX + r1 * math.cos(ang), CY + r1 * math.sin(ang))
        draw.line([p0, p1], fill=(255, 195, 105, 255), width=3)

    # Dark curved background tracks for the 3 progress arcs
    # Zepp OS ARC_PROGRESS uses 0 deg = 12 o'clock, clockwise.
    # PIL pieslice/arc uses 0 deg = 3 o'clock, clockwise => pil_deg = zepp_deg - 90
    arc_r = 204
    arc_box = [CX - arc_r, CY - arc_r, CX + arc_r, CY + arc_r]
    for z_start, z_end in [(14, 62), (108, 152), (208, 252)]:
        draw.arc(arc_box, start=z_start - 90, end=z_end - 90, fill=(46, 22, 10, 255), width=8)

    # Curved subtle labels matching the reference design
    font_small = ImageFont.truetype(FONT_BOLD, 12)
    draw_curved_text(bg, "SWEEP SECONDS", radius=204, center_angle_deg=-42, char_step_deg=3.2,
                     font=font_small, fill=(195, 130, 75, 210), clockwise=True)

    font_footer = ImageFont.truetype(FONT_BOLD, 13)
    draw_curved_text(bg, "FIRE RESCUE • PHOENIX", radius=202, center_angle_deg=180, char_step_deg=3.4,
                     font=font_footer, fill=(235, 165, 95, 230), clockwise=False)

    # Save RGB PNG (opaque pure black)
    bg_rgb = bg.convert("RGB")
    bg_rgb.save(os.path.join(ASSETS_DIR, "bg.png"), optimize=True)
    print("Generated bg.png")
    return bg_rgb


def generate_phoenix_animation():
    """Create 12 seamless looping 356x256 frames of the enlarged fiery Phoenix (frame 0 = peak bright pose)."""
    src = Image.open(PHOENIX_SRC).convert("RGBA")
    crop_box = (55, 175, 969, 835)
    cropped = src.crop(crop_box)

    fw, fh = 356, 244
    base = cropped.resize((fw, fh), Image.LANCZOS)

    # Clean near-black background pixels so edges blend seamlessly into #000000
    px = base.load()
    for y in range(fh):
        for x in range(fw):
            r, g, b, a = px[x, y]
            lum = max(r, g, b)
            if lum < 14:
                px[x, y] = (0, 0, 0, 255)

    # Pre-seed 24 deterministic embers for a seamless 12-frame loop
    rng = random.Random(20261227)
    embers = []
    for _ in range(24):
        embers.append({
            "x0": rng.uniform(42, fw - 42),
            "y0": rng.uniform(62, fh - 18),
            "phase": rng.uniform(0.0, 1.0),
            "rise": rng.uniform(32, 66),
            "drift": rng.uniform(-14, 14),
            "size": rng.uniform(1.6, 3.5),
            "color": rng.choice([
                (255, 225, 120),
                (255, 160, 45),
                (255, 105, 20),
                (255, 240, 180),
            ])
        })

    num_frames = 12
    frames = []
    for f in range(num_frames):
        t = f / float(num_frames)  # 0..1 seamless
        # Cosine wave so frame 0 is at peak brightness & widest heroic wing lift
        wave = math.cos(2.0 * math.pi * t)
        wave2 = math.cos(4.0 * math.pi * t)

        # 1) Subtle breathing wing scale & vertical float
        scale_x = 1.0 + 0.016 * wave
        scale_y = 1.0 + 0.024 * wave
        nw = max(1, int(round(fw * scale_x)))
        nh = max(1, int(round(fh * scale_y)))
        scaled = base.resize((nw, nh), Image.BICUBIC)

        frame = Image.new("RGBA", (fw, fh), (0, 0, 0, 255))
        ox = (fw - nw) // 2
        oy = (fh - nh) // 2 - int(round(2.5 * wave))
        frame.paste(scaled, (ox, oy))

        # 2) Subtle fire brightness & color shimmer (brightest at frame 0)
        bright_factor = 1.02 + 0.11 * wave + 0.03 * wave2
        frame_rgb = ImageEnhance.Brightness(frame.convert("RGB")).enhance(bright_factor)
        frame_rgb = ImageEnhance.Color(frame_rgb).enhance(1.02 + 0.08 * wave)
        frame = frame_rgb.convert("RGBA")

        # 3) Radial fiery aura flicker kept well inside frame bounds (no edge clipping)
        aura = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        da = ImageDraw.Draw(aura)
        aura_alpha = int(18 + 14 * (0.5 + 0.5 * wave))
        da.ellipse([90, 62, fw - 90, fh - 56], fill=(255, 90, 12, aura_alpha))
        aura = aura.filter(ImageFilter.GaussianBlur(20))
        frame = ImageChops.screen(frame.convert("RGB"), aura.convert("RGB")).convert("RGBA")

        # 4) Seamless rising fire embers
        ember_layer = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        de = ImageDraw.Draw(ember_layer)
        for e in embers:
            u = (t + e["phase"]) % 1.0
            alpha_env = math.sin(math.pi * u)
            ex = e["x0"] + e["drift"] * math.sin(2.0 * math.pi * u)
            ey = e["y0"] - e["rise"] * u
            if ex < 14 or ex > fw - 14 or ey < 14 or ey > fh - 14:
                continue
            sz = e["size"] * (0.6 + 0.5 * alpha_env)
            a_glow = int(160 * alpha_env)
            a_core = int(245 * alpha_env)
            r, g, b = e["color"]
            de.ellipse([ex - sz * 1.8, ey - sz * 1.8, ex + sz * 1.8, ey + sz * 1.8],
                       fill=(r, int(g * 0.65), 10, a_glow))
            de.ellipse([ex - sz, ey - sz, ex + sz, ey + sz],
                       fill=(255, min(255, g + 45), min(255, b + 60), a_core))

        ember_blur = ember_layer.filter(ImageFilter.GaussianBlur(1.2))
        frame.alpha_composite(ember_blur)
        frame.alpha_composite(ember_layer)

        out_path = os.path.join(ASSETS_DIR, "anim", f"phoenix_{f}.png")
        frame.convert("RGB").save(out_path, optimize=True)
        frames.append(frame.convert("RGB"))

    print(f"Generated {num_frames} enlarged Phoenix frames ({fw}x{fh})")
    return frames


def render_glow_glyph(char, font_path, font_size, box_w, box_h, top_color, bot_color, glow_color, glow_radius=4):
    """Render a single glowing gradient glyph onto a transparent RGBA image."""
    # Draw crisp white mask first
    mask = Image.new("L", (box_w, box_h), 0)
    dm = ImageDraw.Draw(mask)
    font = ImageFont.truetype(font_path, font_size)
    dm.text((box_w / 2, box_h / 2), char, font=font, fill=255, anchor="mm")

    # Vertical gradient fill
    grad = Image.new("RGBA", (box_w, box_h), (0, 0, 0, 0))
    gp = grad.load()
    for y in range(box_h):
        t = y / max(1, box_h - 1)
        r = int(top_color[0] + (bot_color[0] - top_color[0]) * t)
        g = int(top_color[1] + (bot_color[1] - top_color[1]) * t)
        b = int(top_color[2] + (bot_color[2] - top_color[2]) * t)
        for x in range(box_w):
            a = mask.getpixel((x, y))
            if a > 0:
                gp[x, y] = (r, g, b, a)

    # Outer warm fire glow
    glow = Image.new("RGBA", (box_w, box_h), (0, 0, 0, 0))
    glow_fill = Image.new("RGBA", (box_w, box_h), (*glow_color, 255))
    glow.paste(glow_fill, (0, 0), mask)
    glow = glow.filter(ImageFilter.GaussianBlur(glow_radius))

    out = Image.new("RGBA", (box_w, box_h), (0, 0, 0, 0))
    out.alpha_composite(glow)
    out.alpha_composite(grad)
    return out


def generate_digits():
    """Generate large HH:MM digits, smaller :SS digits, and minimal AOD digits."""
    # Big HH:MM digits (44x72) — bright creamy gold top to warm amber bottom
    for d in "0123456789":
        im = render_glow_glyph(
            d, FONT_BOLD, 58, 44, 72,
            top_color=(255, 246, 210),
            bot_color=(255, 170, 58),
            glow_color=(255, 95, 15),
            glow_radius=4.0,
        )
        im.save(os.path.join(ASSETS_DIR, "digits", f"big_{d}.png"), optimize=True)

    colon = render_glow_glyph(
        ":", FONT_BOLD, 54, 18, 72,
        top_color=(255, 230, 170),
        bot_color=(255, 145, 40),
        glow_color=(255, 85, 15),
        glow_radius=3.5,
    )
    colon.save(os.path.join(ASSETS_DIR, "digits", "big_colon.png"), optimize=True)

    # Seconds :SS digits (23x38) — vibrant fiery orange
    for d in "0123456789":
        im = render_glow_glyph(
            d, FONT_BOLD, 30, 23, 38,
            top_color=(255, 205, 125),
            bot_color=(255, 105, 28),
            glow_color=(255, 70, 10),
            glow_radius=2.5,
        )
        im.save(os.path.join(ASSETS_DIR, "digits", f"sec_{d}.png"), optimize=True)

    sec_colon = render_glow_glyph(
        ":", FONT_BOLD, 28, 12, 38,
        top_color=(255, 195, 110),
        bot_color=(255, 100, 25),
        glow_color=(255, 70, 10),
        glow_radius=2.0,
    )
    sec_colon.save(os.path.join(ASSETS_DIR, "digits", "sec_colon.png"), optimize=True)

    # AOD digits (44x72) — low-OPR warm amber outline/dimmed solid for AMOLED burn-in safety
    for d in "0123456789":
        im = Image.new("RGBA", (44, 72), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        font = ImageFont.truetype(FONT_BOLD, 56)
        dr.text((22, 36), d, font=font, fill=(0, 0, 0, 0), stroke_width=2, stroke_fill=(215, 130, 55, 255), anchor="mm")
        im.save(os.path.join(ASSETS_DIR, "aod", f"aod_{d}.png"), optimize=True)

    aod_colon = Image.new("RGBA", (18, 72), (0, 0, 0, 0))
    dr = ImageDraw.Draw(aod_colon)
    font = ImageFont.truetype(FONT_BOLD, 52)
    dr.text((9, 36), ":", font=font, fill=(215, 130, 55, 255), anchor="mm")
    aod_colon.save(os.path.join(ASSETS_DIR, "aod", "aod_colon.png"), optimize=True)
    print("Generated big, seconds, and AOD digit sprites")


def generate_sweep_second_hand():
    """
    Generate the outer-ring fiery comet sweep second hand for TIME_POINTER.
    Canvas: 140x240, pivot at (110, 240) so the comet head sits at 12 o'clock (angle 0, r=217)
    and the glowing fire tail trails ~26 degrees counter-clockwise (to the left).
    """
    hw, hh = 140, 240
    px_piv, py_piv = 110, 240
    r_orbit = 217

    glow = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))
    core = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))
    dg = ImageDraw.Draw(glow)
    dc = ImageDraw.Draw(core)

    # Draw tapered comet tail from -26 deg to 0 deg
    steps = 90
    for i in range(steps):
        u = i / float(steps - 1)  # 0 = tail end, 1 = bright comet head
        ang_deg = -26.0 * (1.0 - u)
        rad = math.radians(ang_deg - 90.0)
        x = px_piv + r_orbit * math.cos(rad)
        y = py_piv + r_orbit * math.sin(rad)

        # Glow radius & opacity increase toward head
        gr = 1.5 + 5.0 * (u ** 1.6)
        ga = int(215 * (u ** 1.8))
        dg.ellipse([x - gr, y - gr, x + gr, y + gr], fill=(255, int(90 + 95 * u), 15, ga))

        cr = 0.8 + 2.8 * (u ** 1.8)
        ca = int(255 * (u ** 1.4))
        dc.ellipse([x - cr, y - cr, x + cr, y + cr], fill=(255, int(195 + 60 * u), int(90 + 145 * u), ca))

    # Bright incandescent comet head star at 0 deg
    hx = px_piv
    hy = py_piv - r_orbit
    dg.ellipse([hx - 9, hy - 9, hx + 9, hy + 9], fill=(255, 165, 45, 245))
    dc.ellipse([hx - 4.5, hy - 4.5, hx + 4.5, hy + 4.5], fill=(255, 252, 230, 255))

    glow = glow.filter(ImageFilter.GaussianBlur(3.2))
    hand = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))
    hand.alpha_composite(glow)
    hand.alpha_composite(core)

    hand.save(os.path.join(ASSETS_DIR, "hands", "sweep_sec.png"), optimize=True)
    print("Generated hands/sweep_sec.png (140x240, pivot 110,240)")


def generate_icons():
    """Generate crisp 26x26 glowing icons for every customizable metric."""
    size = 26

    def make_icon(draw_fn, glow_col=(255, 110, 25)):
        fg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(fg)
        draw_fn(d)
        glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        alpha = fg.split()[3]
        glow.paste(Image.new("RGBA", (size, size), (*glow_col, 200)), (0, 0), alpha)
        glow = glow.filter(ImageFilter.GaussianBlur(2.0))
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.alpha_composite(glow)
        out.alpha_composite(fg)
        return out

    # 1. Battery / Lightning
    def draw_bat(d):
        d.polygon([(14, 2), (6, 14), (12, 14), (10, 24), (20, 11), (14, 11)], fill=(255, 205, 85, 255))

    # 2. Steps (Shoe / Footprint)
    def draw_step(d):
        d.rounded_rectangle([4, 14, 21, 20], radius=3, fill=(255, 175, 75, 255))
        d.polygon([(7, 14), (10, 7), (15, 9), (19, 14)], fill=(255, 195, 100, 255))
        d.line([(6, 21), (20, 21)], fill=(255, 120, 35, 255), width=2)

    # 3. Heart Rate
    def draw_heart(d):
        d.ellipse([3, 5, 13, 15], fill=(255, 85, 65, 255))
        d.ellipse([13, 5, 23, 15], fill=(255, 85, 65, 255))
        d.polygon([(4, 12), (22, 12), (13, 23)], fill=(255, 85, 65, 255))
        d.line([(6, 13), (10, 13), (12, 9), (14, 16), (16, 13), (20, 13)], fill=(255, 235, 210, 255), width=2)

    # 4. SpO2 (Blood drop + pulse)
    def draw_spo2(d):
        d.polygon([(13, 2), (5, 14), (21, 14)], fill=(255, 95, 70, 255))
        d.ellipse([5, 10, 21, 24], fill=(255, 95, 70, 255))
        d.line([(10, 17), (16, 17)], fill=(255, 240, 220, 255), width=2)
        d.line([(13, 14), (13, 20)], fill=(255, 240, 220, 255), width=2)

    # 5. Calories (Flame)
    def draw_cal(d):
        d.polygon([(13, 2), (6, 14), (20, 14)], fill=(255, 135, 35, 255))
        d.ellipse([6, 11, 20, 24], fill=(255, 120, 25, 255))
        d.ellipse([9, 15, 17, 23], fill=(255, 225, 110, 255))

    # 6. Distance (Route pin)
    def draw_dist(d):
        d.ellipse([6, 3, 20, 17], fill=(255, 175, 70, 255))
        d.polygon([(7, 13), (19, 13), (13, 24)], fill=(255, 155, 50, 255))
        d.ellipse([10, 7, 16, 13], fill=(35, 15, 5, 255))

    # 7. Stress (Wave / Gauge)
    def draw_stress(d):
        d.arc([3, 5, 23, 25], start=180, end=360, fill=(255, 165, 65, 255), width=3)
        d.line([(13, 16), (19, 9)], fill=(255, 225, 140, 255), width=2)
        d.ellipse([10, 13, 16, 19], fill=(255, 195, 95, 255))

    # 8. PAI (Star / Spark)
    def draw_pai(d):
        pts = []
        for i in range(10):
            r = 10 if i % 2 == 0 else 4.5
            a = math.radians(i * 36 - 90)
            pts.append((13 + r * math.cos(a), 13 + r * math.sin(a)))
        d.polygon(pts, fill=(255, 195, 80, 255))

    # 9. Stand (Person standing)
    def draw_stand(d):
        d.ellipse([10, 2, 16, 8], fill=(255, 190, 90, 255))
        d.rounded_rectangle([9, 9, 17, 17], radius=2, fill=(255, 160, 60, 255))
        d.line([(11, 17), (11, 24)], fill=(255, 160, 60, 255), width=2)
        d.line([(15, 17), (15, 24)], fill=(255, 160, 60, 255), width=2)

    # 10. Weather / Temperature (Sun + Cloud)
    def draw_weather(d):
        # Warm golden sun
        d.ellipse([3, 3, 15, 15], fill=(255, 200, 70, 255))
        # Soft amber-white cloud in front
        d.ellipse([9, 10, 19, 20], fill=(255, 232, 195, 255))
        d.ellipse([15, 12, 23, 20], fill=(255, 232, 195, 255))
        d.ellipse([6, 13, 14, 20], fill=(255, 232, 195, 255))
        d.rectangle([9, 15, 20, 20], fill=(255, 232, 195, 255))

    icons = {
        "battery": (draw_bat, (255, 180, 40)),
        "step": (draw_step, (255, 130, 30)),
        "heart": (draw_heart, (255, 65, 45)),
        "spo2": (draw_spo2, (255, 70, 50)),
        "weather": (draw_weather, (255, 175, 50)),
        "cal": (draw_cal, (255, 110, 20)),
        "dist": (draw_dist, (255, 140, 40)),
        "stress": (draw_stress, (255, 145, 45)),
        "pai": (draw_pai, (255, 180, 50)),
        "stand": (draw_stand, (255, 150, 50)),
    }
    for name, (fn, gc) in icons.items():
        im = make_icon(fn, gc)
        im.save(os.path.join(ASSETS_DIR, "icons", f"{name}.png"), optimize=True)

    # Also generate a tiny top-center battery badge icon (28x14) matching reference
    bat_top = Image.new("RGBA", (28, 14), (0, 0, 0, 0))
    db = ImageDraw.Draw(bat_top)
    db.rounded_rectangle([1, 2, 23, 12], radius=2, outline=(255, 185, 85, 255), width=2)
    db.rectangle([4, 5, 19, 9], fill=(255, 165, 55, 255))
    db.rectangle([24, 5, 27, 9], fill=(255, 185, 85, 255))
    bat_top.save(os.path.join(ASSETS_DIR, "icons", "bat_top.png"), optimize=True)

    print(f"Generated {len(icons) + 1} icons")


def generate_editor_assets():
    """Generate WATCHFACE_EDIT_GROUP masks, selection boxes, light tips_BG pill, and preview thumbnails."""
    # 1. Fullscreen edit masks (480x480)
    mask100 = Image.new("RGBA", (W, H), (0, 0, 0, 140))
    mask100.save(os.path.join(ASSETS_DIR, "editor", "mask100.png"), optimize=True)

    mask70 = Image.new("RGBA", (W, H), (0, 0, 0, 75))
    mask70.save(os.path.join(ASSETS_DIR, "editor", "mask70.png"), optimize=True)

    # 2. High-contrast LIGHT tips_BG pill (mandatory because Zepp OS draws tooltip text in #000000!)
    tips = Image.new("RGBA", (156, 32), (0, 0, 0, 0))
    dt = ImageDraw.Draw(tips)
    dt.rounded_rectangle([1, 1, 154, 30], radius=14, fill=(240, 240, 240, 248), outline=(255, 140, 40, 255), width=2)
    tips.save(os.path.join(ASSETS_DIR, "editor", "tips_bg.png"), optimize=True)

    # 3. Selection / Unselection box frames for the 4 editable slot sizes
    slot_sizes = {
        "slot_top": (124, 62),
        "slot_side": (118, 76),
        "slot_bot": (166, 44),
    }
    for name, (sw, sh) in slot_sizes.items():
        sel = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        ds = ImageDraw.Draw(sel)
        ds.rounded_rectangle([2, 2, sw - 3, sh - 3], radius=12, fill=(255, 140, 30, 38),
                             outline=(255, 185, 65, 255), width=3)
        sel.save(os.path.join(ASSETS_DIR, "editor", f"{name}_sel.png"), optimize=True)

        unsel = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        du = ImageDraw.Draw(unsel)
        du.rounded_rectangle([2, 2, sw - 3, sh - 3], radius=12, fill=(255, 255, 255, 18),
                             outline=(175, 175, 175, 180), width=2)
        unsel.save(os.path.join(ASSETS_DIR, "editor", f"{name}_unsel.png"), optimize=True)

    # 4. Option preview icons (110x44 pill showing icon + label in Traditional Chinese for edit picker)
    font_tc = ImageFont.truetype(FONT_CJK_BOLD, 16)
    previews = [
        ("battery", "電量"),
        ("step", "步數"),
        ("heart", "心率"),
        ("spo2", "血氧"),
        ("weather", "天氣"),
        ("cal", "卡路里"),
        ("dist", "距離"),
        ("stress", "壓力"),
        ("pai", "PAI"),
        ("stand", "站立"),
    ]
    for key, label in previews:
        pv = Image.new("RGBA", (110, 44), (0, 0, 0, 0))
        dp = ImageDraw.Draw(pv)
        dp.rounded_rectangle([2, 2, 107, 41], radius=10, fill=(28, 14, 6, 220),
                             outline=(255, 140, 45, 200), width=1)
        ic = Image.open(os.path.join(ASSETS_DIR, "icons", f"{key}.png")).convert("RGBA")
        pv.alpha_composite(ic, (10, 9))
        dp.text((68, 22), label, font=font_tc, fill=(255, 225, 175, 255), anchor="mm")
        pv.save(os.path.join(ASSETS_DIR, "preview", f"{key}.png"), optimize=True)

    print("Generated editor masks, tips_bg, slot frames, and 9 option previews")


def generate_composite_preview(bg_img, phoenix_frame0):
    """Compose a realistic 480x480 watchface preview & save as icon.png (324x324) + preview_full.png."""
    comp = bg_img.convert("RGBA")
    # Paste enlarged Phoenix frame 0 (356x244)
    comp.paste(phoenix_frame0, (62, 156))

    # Top battery badge
    bat_top = Image.open(os.path.join(ASSETS_DIR, "icons", "bat_top.png")).convert("RGBA")
    comp.alpha_composite(bat_top, (226, 40))

    # Active progress arcs
    draw = ImageDraw.Draw(comp)
    arc_r = 204
    arc_box = [CX - arc_r, CY - arc_r, CX + arc_r, CY + arc_r]
    # Battery 85% (top-right 14..55)
    draw.arc(arc_box, start=14 - 90, end=55 - 90, fill=(255, 150, 40, 255), width=8)
    # Steps 75% (bottom-left 219..252)
    draw.arc(arc_box, start=219 - 90, end=252 - 90, fill=(255, 125, 30, 255), width=8)
    # HR 65% (bottom-right 108..137)
    draw.arc(arc_box, start=108 - 90, end=137 - 90, fill=(255, 95, 35, 255), width=8)

    # Date: 12月27日 週日
    font_date = ImageFont.truetype(FONT_CJK_BOLD, 22)
    draw.text((240, 82), "12月27日 週日", font=font_date, fill=(255, 214, 150, 255), anchor="mm")

    # Big time 10:08 + :45
    x = 112
    for ch in ["1", "0", "colon", "0", "8"]:
        sp = Image.open(os.path.join(ASSETS_DIR, "digits", f"big_{ch}.png")).convert("RGBA")
        comp.alpha_composite(sp, (x, 102))
        x += sp.width
    x += 2
    for ch in ["colon", "4", "5"]:
        sp = Image.open(os.path.join(ASSETS_DIR, "digits", f"sec_{ch}.png")).convert("RGBA")
        comp.alpha_composite(sp, (x, 132))
        x += sp.width

    # Sweep second comet rotated to 45s (270 deg)
    hand = Image.open(os.path.join(ASSETS_DIR, "hands", "sweep_sec.png")).convert("RGBA")
    # Place hand on 480x480 canvas at pivot (240, 240)
    hand_canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hand_canvas.alpha_composite(hand, (240 - 110, 240 - 240))
    hand_rot = hand_canvas.rotate(-270, resample=Image.BICUBIC, center=(240, 240))
    comp.alpha_composite(hand_rot)

    # Slot 1 (Top-Right): Battery 85% — cleanly inside the top-right arc
    ic_bat = Image.open(os.path.join(ASSETS_DIR, "icons", "battery.png")).convert("RGBA")
    comp.alpha_composite(ic_bat, (316, 76))
    font_val = ImageFont.truetype(FONT_BOLD, 20)
    font_sm = ImageFont.truetype(FONT_BOLD, 16)
    draw.text((344, 89), "85%", font=font_sm, fill=(255, 220, 155, 255), anchor="lm")

    # Slot 2 (Bottom-Left): Steps 12,480
    ic_step = Image.open(os.path.join(ASSETS_DIR, "icons", "step.png")).convert("RGBA")
    comp.alpha_composite(ic_step, (108, 286))
    draw.text((121, 326), "12,480", font=font_val, fill=(255, 220, 165, 255), anchor="mm")

    # Slot 3 (Bottom-Right): HR 78 BPM
    ic_hr = Image.open(os.path.join(ASSETS_DIR, "icons", "heart.png")).convert("RGBA")
    comp.alpha_composite(ic_hr, (346, 286))
    draw.text((359, 326), "78 BPM", font=font_val, fill=(255, 205, 155, 255), anchor="mm")

    # Slot 4 (Bottom-Center): SpO2 98%
    ic_spo2 = Image.open(os.path.join(ASSETS_DIR, "icons", "spo2.png")).convert("RGBA")
    comp.alpha_composite(ic_spo2, (160, 384))
    draw.text((248, 397), "SpO2 98%", font=font_val, fill=(255, 195, 145, 255), anchor="mm")

    # Save circular-masked 324x324 icon.png for Zepp OS watchface picker (high quality)
    icon_full = comp.convert("RGB")
    icon_full.save(os.path.join(PROJECT_DIR, "preview_full.png"), optimize=True)

    icon_324 = comp.resize((324, 324), Image.LANCZOS)
    circ_mask = Image.new("L", (324, 324), 0)
    ImageDraw.Draw(circ_mask).ellipse([0, 0, 323, 323], fill=255)
    icon_out = Image.new("RGBA", (324, 324), (0, 0, 0, 0))
    icon_out.paste(icon_324, (0, 0), circ_mask)
    icon_out.save(os.path.join(ASSETS_DIR, "icon.png"), optimize=True)
    print("Generated assets/balance/icon.png (324x324) and preview_full.png (480x480)")


if __name__ == "__main__":
    ensure_dirs()
    bg = generate_background()
    frames = generate_phoenix_animation()
    generate_digits()
    generate_sweep_second_hand()
    generate_icons()
    generate_editor_assets()
    generate_composite_preview(bg, frames[0])
    print("ALL ASSETS GENERATED SUCCESSFULLY!")
