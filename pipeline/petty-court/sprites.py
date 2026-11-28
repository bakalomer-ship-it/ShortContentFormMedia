"""Original Petty Court character sprites, drawn procedurally with PIL."""
import math
from PIL import Image, ImageDraw, ImageFilter

SS = 2  # supersample


def canvas(w, h):
    return Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0))


def done(im):
    return im.resize((im.width // SS, im.height // SS), Image.LANCZOS)


def S(v):
    return int(v * SS)


def box(x0, y0, x1, y1):
    return [S(x0), S(y0), S(x1), S(y1)]


def eye(d, cx, cy, r, look=(0, 0), lid=0.0, angry=0):
    """Cartoon eye. lid: 0 open .. 1 closed (top lid). angry: brow tilt."""
    d.ellipse(box(cx - r, cy - r * 1.15, cx + r, cy + r * 1.15), fill="white", outline="black", width=S(4))
    pr = r * 0.48
    px, py = cx + look[0] * r * 0.4, cy + look[1] * r * 0.4
    d.ellipse(box(px - pr, py - pr, px + pr, py + pr), fill="black")
    d.ellipse(box(px - pr * 0.25 + pr * 0.35, py - pr * 0.6, px + pr * 0.25 + pr * 0.35, py - pr * 0.1), fill="white")
    if lid > 0:
        top = cy - r * 1.15
        d.chord(box(cx - r - 2, top - 2, cx + r + 2, top + 2 * r * 1.15 * lid + 2), 180, 360, fill=None)
        d.rectangle(box(cx - r - 3, top - 4, cx + r + 3, top + 2 * r * 1.15 * lid), fill=None)


def lidded_eye(d, cx, cy, r, skin, lid=0.5, look=(0, 0)):
    eye(d, cx, cy, r, look)
    top = cy - r * 1.2
    h = 2 * r * 1.2 * lid
    d.rectangle(box(cx - r - 4, top - 6, cx + r + 4, top + h), fill=skin)
    d.line([S(cx - r - 2), S(top + h), S(cx + r + 2), S(top + h)], fill="black", width=S(5))


# ---------------------------------------------------------------- Judge Crumb
def judge(mood="bored"):
    W, H = 620, 700
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    crust = (120, 62, 24)
    bread = (196, 128, 62)
    burnt = (70, 36, 14)
    # toast body: rounded top lobes + square bottom
    cx, top = 310, 150
    d.ellipse(box(110, top, 330, top + 230), fill=crust)
    d.ellipse(box(290, top, 510, top + 230), fill=crust)
    d.rounded_rectangle(box(130, top + 90, 490, 640), radius=S(40), fill=crust)
    d.ellipse(box(132, top + 20, 322, top + 210), fill=bread)
    d.ellipse(box(298, top + 20, 488, top + 210), fill=bread)
    d.rounded_rectangle(box(150, top + 100, 470, 620), radius=S(30), fill=bread)
    # burnt patches
    for (x, y, r) in [(200, 420, 40), (400, 330, 34), (380, 540, 46), (230, 250, 26), (330, 470, 18)]:
        d.ellipse(box(x - r, y - r * 0.8, x + r, y + r * 0.8), fill=burnt)
    # wig: rows of white curls down each side + top
    wig = (246, 244, 236)
    shade = (205, 200, 190)
    for i in range(6):
        for side in (0, 1):
            x = 95 + (i % 2) * 30 if side == 0 else 525 - (i % 2) * 30
            y = 190 + i * 70
            d.ellipse(box(x - 48, y - 40, x + 48, y + 40), fill=shade)
            d.ellipse(box(x - 44, y - 44, x + 44, y + 34), fill=wig, outline=shade, width=S(3))
    for i in range(7):
        x = 130 + i * 60
        d.ellipse(box(x - 48, 95, x + 48, 185), fill=shade)
        d.ellipse(box(x - 45, 88, x + 45, 175), fill=wig, outline=shade, width=S(3))
    # face
    skin = bread
    if mood == "bored":
        lidded_eye(d, 245, 370, 40, (196, 128, 62), lid=0.55, look=(0.2, 0.3))
        lidded_eye(d, 375, 370, 40, (196, 128, 62), lid=0.55, look=(0.2, 0.3))
        d.line([S(270), S(500), S(350), S(495)], fill="black", width=S(8))
    elif mood == "lean":
        lidded_eye(d, 245, 370, 44, (196, 128, 62), lid=0.35, look=(0, 0.5))
        lidded_eye(d, 375, 370, 44, (196, 128, 62), lid=0.35, look=(0, 0.5))
        # one raised brow
        d.line([S(200), S(300), S(285), S(310)], fill="black", width=S(10))
        d.line([S(335), S(285), S(420), S(305)], fill="black", width=S(10))
        d.arc(box(265, 470, 355, 530), 200, 340, fill="black", width=S(8))
    elif mood == "shout":
        eye(d, 245, 365, 44)
        eye(d, 375, 365, 44)
        d.line([S(200), S(300), S(285), S(325)], fill="black", width=S(10))
        d.line([S(335), S(325), S(420), S(300)], fill="black", width=S(10))
        d.ellipse(box(270, 455, 350, 545), fill=(60, 10, 10), outline="black", width=S(6))
    return done(im)


def gavel(angle=0):
    """Butter-knife gavel."""
    im = canvas(360, 120)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(10, 40, 140, 80), radius=S(16), fill=(240, 200, 60), outline="black", width=S(4))
    d.polygon([(S(135), S(45)), (S(330), S(38)), (S(350), S(60)), (S(330), S(82)), (S(135), S(75))],
              fill=(210, 215, 222), outline="black")
    d.line([S(150), S(60), S(320), S(60)], fill=(170, 175, 185), width=S(3))
    out = done(im)
    return out.rotate(angle, resample=Image.BICUBIC, expand=True)


# ------------------------------------------------------------- Counselor Clip
def clip(mood="smug"):
    W, H = 420, 760
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    metal = (178, 186, 198)
    hi = (232, 238, 245)
    w = 34
    # paperclip loops (outer)
    def loop(x0, y0, x1, y1):
        d.rounded_rectangle(box(x0, y0, x1, y1), radius=S((x1 - x0) / 2), outline="black", width=S(w + 8))
        d.rounded_rectangle(box(x0, y0, x1, y1), radius=S((x1 - x0) / 2), outline=metal, width=S(w))
    loop(70, 30, 350, 730)
    loop(130, 110, 300, 620)
    d.rectangle(box(285, 560, 360, 740), fill=(0, 0, 0, 0))
    # highlight
    d.line([S(88), S(200), S(88), S(560)], fill=hi, width=S(8))
    # face area plate
    d.ellipse(box(110, 230, 320, 470), fill=(225, 230, 238), outline="black", width=S(5))
    if mood == "smug":
        lidded_eye(d, 170, 330, 30, (225, 230, 238), lid=0.4, look=(0.6, 0))
        lidded_eye(d, 260, 330, 30, (225, 230, 238), lid=0.4, look=(0.6, 0))
        d.line([S(135), S(282), S(200), S(292)], fill="black", width=S(8))
        d.line([S(230), S(292), S(295), S(275)], fill="black", width=S(8))
        d.arc(box(170, 360, 270, 430), 10, 170, fill="black", width=S(7))
    elif mood == "shout":
        eye(d, 170, 325, 32)
        eye(d, 260, 325, 32)
        d.line([S(135), S(270), S(200), S(295)], fill="black", width=S(9))
        d.line([S(230), S(295), S(295), S(270)], fill="black", width=S(9))
        d.ellipse(box(180, 375, 255, 445), fill=(60, 10, 10), outline="black", width=S(5))
    # tie
    d.polygon([(S(200), S(475)), (S(230), S(475)), (S(240), S(495)), (S(215), S(505)), (S(190), S(495))], fill=(200, 30, 40), outline="black")
    d.polygon([(S(205), S(505)), (S(225), S(505)), (S(245), S(600)), (S(215), S(630)), (S(185), S(600))], fill=(200, 30, 40), outline="black")
    return done(im)


# ------------------------------------------------------------------ The Sock
def sock(mood="nervous", cuffs=True, sweat=False, color_a=(240, 240, 240), color_b=(220, 60, 70)):
    W, H = 560, 760
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    # sock silhouette: leg tube + foot
    mask = Image.new("L", im.size, 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle(box(150, 40, 370, 560), radius=S(40), fill=255)
    md.rounded_rectangle(box(150, 420, 520, 700), radius=S(130), fill=255)
    stripes = Image.new("RGBA", im.size, color_a)
    sd = ImageDraw.Draw(stripes)
    for y in range(40, 720, 90):
        sd.rectangle(box(0, y, W, y + 45), fill=color_b)
    # cuff band and heel/toe
    sd.rectangle(box(0, 30, W, 100), fill=(250, 250, 250))
    for x in range(160, 370, 22):
        sd.line([S(x), S(40), S(x), S(100)], fill=(215, 215, 215), width=S(5))
    sd.ellipse(box(400, 470, 560, 720), fill=(250, 250, 250))
    sd.ellipse(box(110, 520, 250, 720), fill=(250, 250, 250))
    im.paste(stripes, (0, 0), mask)
    # outline
    edge = mask.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(9))
    im.paste((20, 20, 20, 255), (0, 0), edge)
    # face
    if mood == "nervous":
        eye(d, 220, 250, 38, look=(-0.5, -0.4))
        eye(d, 310, 250, 38, look=(-0.5, -0.4))
        d.line([S(180), S(205), S(240), S(188)], fill="black", width=S(8))
        d.line([S(290), S(188), S(350), S(205)], fill="black", width=S(8))
        # wobbly mouth
        pts = [(S(215 + i * 10), S(345 + (6 if i % 2 else -6))) for i in range(11)]
        d.line(pts, fill="black", width=S(7))
    elif mood == "panic":
        eye(d, 220, 245, 44, look=(0, 0))
        eye(d, 310, 245, 44, look=(0, 0))
        d.ellipse(box(235, 320, 295, 400), fill=(60, 10, 10), outline="black", width=S(5))
    if sweat:
        for (x, y, s) in [(380, 170, 1.0), (140, 230, 0.7)]:
            d.polygon([(S(x), S(y - 40 * s)), (S(x - 20 * s), S(y)), (S(x + 20 * s), S(y))], fill=(120, 190, 255))
            d.ellipse(box(x - 20 * s, y - 18 * s, x + 20 * s, y + 22 * s), fill=(120, 190, 255), outline=(40, 100, 200), width=S(3))
    if cuffs:
        # handcuffs across the leg
        for cx in (200, 330):
            d.ellipse(box(cx - 55, 430, cx + 55, 540), outline=(40, 40, 45), width=S(26))
            d.ellipse(box(cx - 55, 430, cx + 55, 540), outline=(170, 175, 185), width=S(16))
        for i in range(4):
            x = 245 + i * 14
            d.ellipse(box(x - 10, 476, x + 10, 494), outline=(150, 150, 160), width=S(5))
    return done(im)


# ---------------------------------------------------------------- Bailiff Bean
def bean(glasses=1.0):
    """glasses: 1.0 = on eyes, 0 = lowered down the nose."""
    W, H = 460, 400
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    red = (150, 30, 36)
    # kidney shape: union of ellipses minus a notch
    d.ellipse(box(40, 70, 260, 340), fill=red)
    d.ellipse(box(200, 70, 420, 340), fill=red)
    d.ellipse(box(150, 40, 310, 220), fill=red)
    d.ellipse(box(170, 260, 290, 400), fill=(0, 0, 0, 0))
    # notch
    notch = Image.new("L", im.size, 0)
    ImageDraw.Draw(notch).ellipse(box(175, 275, 285, 420), fill=255)
    im.paste((0, 0, 0, 0), (0, 0), notch)
    d = ImageDraw.Draw(im)
    d.ellipse(box(90, 100, 160, 150), fill=(200, 80, 80))
    # eyes (visible when glasses lowered)
    ey = 170
    eye(d, 175, ey, 28, look=(0.3, 0.2))
    eye(d, 285, ey, 28, look=(0.3, 0.2))
    d.line([S(145), S(128), S(205), S(122)], fill="black", width=S(7))
    d.line([S(255), S(122), S(315), S(128)], fill="black", width=S(7))
    # sunglasses
    gy = ey + (1 - glasses) * 55
    for cx in (175, 285):
        d.rounded_rectangle(box(cx - 52, gy - 32, cx + 52, gy + 32), radius=S(20), fill=(15, 15, 20), outline=(5, 5, 5), width=S(4))
        d.line([S(cx - 35), S(gy - 18), S(cx - 10), S(gy - 18)], fill=(90, 90, 110), width=S(5))
    d.line([S(227), S(gy - 10), S(233), S(gy - 10)], fill=(5, 5, 5), width=S(10))
    d.line([S(122), S(gy - 15), S(55), S(gy - 30)], fill=(5, 5, 5), width=S(7))
    d.line([S(338), S(gy - 15), S(405), S(gy - 30)], fill=(5, 5, 5), width=S(7))
    # flat mouth
    d.line([S(205), S(250), S(255), S(250)], fill="black", width=S(6))
    return done(im)


# --------------------------------------------------------------------- Dryer
def dryer():
    W, H = 600, 640
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(20, 20, 580, 620), radius=S(40), fill=(236, 238, 242), outline="black", width=S(6))
    d.rectangle(box(20, 20, 580, 120), fill=(210, 214, 220), outline="black", width=S(6))
    d.ellipse(box(420, 45, 480, 105), fill=(120, 125, 135), outline="black", width=S(4))
    for x in (80, 140, 200):
        d.rounded_rectangle(box(x, 60, x + 40, 85), radius=S(8), fill=(90, 200, 120), outline="black", width=S(3))
    d.ellipse(box(120, 170, 480, 530), fill=(150, 155, 165), outline="black", width=S(8))
    d.ellipse(box(155, 205, 445, 495), fill=(40, 44, 54))
    d.arc(box(175, 225, 425, 475), 200, 260, fill=(200, 210, 230), width=S(14))
    return done(im)


# ----------------------------------------------------------------- Navy sock
def navy_sock():
    return sock(mood="nervous", cuffs=False, color_a=(30, 40, 90), color_b=(50, 65, 130))


if __name__ == "__main__":
    import sys
    out = sys.argv[1]
    sheet = Image.new("RGBA", (2400, 1600), (60, 40, 30, 255))
    items = [judge("bored"), judge("lean"), judge("shout"), clip("smug"), clip("shout"),
             sock("nervous"), sock("panic", sweat=True), bean(1.0), bean(0.0), dryer(), navy_sock(), gavel(-20)]
    x = y = 20
    rowh = 0
    for it in items:
        it.thumbnail((380, 520))
        if x + it.width > 2380:
            x = 20
            y += rowh + 20
            rowh = 0
        sheet.alpha_composite(it, (x, y))
        x += it.width + 20
        rowh = max(rowh, it.height)
    sheet.convert("RGB").save(out)
