"""Cast for ep.3-5: Router, Microwave, Alarm Clock, Snooze Button, Fridge, Broccoli + exhibit props."""
import math
from PIL import Image, ImageDraw, ImageFont
from sprites import canvas, done, S, box, eye, lidded_eye

FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"


def F(sz):
    return ImageFont.truetype(FONT, S(sz))


def face(d, cx, cy, mood, skin, r=36, gap=55, mouth_y=None):
    my = mouth_y or cy + 80
    if mood == "smug":
        lidded_eye(d, cx - gap, cy, r, skin, lid=0.5, look=(-0.5, 0))
        lidded_eye(d, cx + gap, cy, r, skin, lid=0.5, look=(-0.5, 0))
        d.line([S(cx - gap - 40), S(cy - 55), S(cx - gap + 35), S(cy - 45)], fill="black", width=S(8))
        d.line([S(cx + gap - 35), S(cy - 48), S(cx + gap + 40), S(cy - 62)], fill="black", width=S(8))
        d.arc(box(cx - 50, my - 35, cx + 50, my + 25), 15, 165, fill="black", width=S(7))
    elif mood == "shock":
        eye(d, cx - gap, cy, r + 4)
        eye(d, cx + gap, cy, r + 4)
        d.ellipse(box(cx - 25, my - 25, cx + 25, my + 35), fill=(60, 10, 10), outline="black", width=S(5))
    elif mood == "sad":
        eye(d, cx - gap, cy, r, look=(0, 0.6))
        eye(d, cx + gap, cy, r, look=(0, 0.6))
        d.line([S(cx - gap - 35), S(cy - 45), S(cx - gap + 30), S(cy - 60)], fill="black", width=S(8))
        d.line([S(cx + gap - 30), S(cy - 60), S(cx + gap + 35), S(cy - 45)], fill="black", width=S(8))
        d.arc(box(cx - 40, my, cx + 40, my + 50), 200, 340, fill="black", width=S(7))
    elif mood == "gossip":
        eye(d, cx - gap, cy, r, look=(0.6, -0.2))
        eye(d, cx + gap, cy, r, look=(0.6, -0.2))
        d.line([S(cx - gap - 35), S(cy - 55), S(cx - gap + 30), S(cy - 45)], fill="black", width=S(8))
        d.line([S(cx + gap - 30), S(cy - 50), S(cx + gap + 35), S(cy - 62)], fill="black", width=S(8))
        d.ellipse(box(cx - 25, my - 20, cx + 25, my + 30), fill=(60, 10, 10), outline="black", width=S(5))


def router(mood="smug"):
    im = canvas(640, 620)
    d = ImageDraw.Draw(im)
    for x, a in [(150, -18), (320, 0), (490, 18)]:
        ant = Image.new("RGBA", (S(60), S(320)), (0, 0, 0, 0))
        ad = ImageDraw.Draw(ant)
        ad.rounded_rectangle([0, 0, S(40), S(300)], radius=S(20), fill=(30, 30, 36), outline="black", width=S(5))
        ant = ant.rotate(-a, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(ant, (S(x - 25) - (ant.width - S(60)) // 2, S(20)))
    d.rounded_rectangle(box(40, 290, 600, 560), radius=S(50), fill=(45, 48, 58), outline="black", width=S(7))
    for i, c in enumerate([(80, 230, 120), (80, 230, 120), (240, 70, 70) if mood != "smug" else (80, 230, 120), (250, 200, 60)]):
        d.ellipse(box(150 + i * 100, 510, 175 + i * 100, 535), fill=c)
    face(d, 320, 390, mood, (45, 48, 58), r=34, gap=60, mouth_y=460)
    return done(im)


def microwave():
    im = canvas(680, 480)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(20, 20, 660, 460), radius=S(30), fill=(225, 228, 232), outline="black", width=S(7))
    d.rounded_rectangle(box(50, 60, 470, 420), radius=S(20), fill=(40, 45, 55), outline="black", width=S(5))
    d.rounded_rectangle(box(500, 60, 630, 120), radius=S(10), fill=(20, 30, 20))
    d.text((S(565), S(90)), "12:00", font=F(34), fill=(90, 255, 120), anchor="mm")
    for r_ in range(3):
        for c_ in range(3):
            d.rounded_rectangle(box(510 + c_ * 40, 150 + r_ * 50, 540 + c_ * 40, 185 + r_ * 50), radius=S(6), fill=(190, 195, 200), outline="black", width=S(3))
    face(d, 260, 210, "gossip", (40, 45, 55), r=38, gap=70, mouth_y=310)
    return done(im)


def alarm(mood="smug"):
    im = canvas(620, 680)
    d = ImageDraw.Draw(im)
    for x in (150, 470):  # bells
        d.pieslice(box(x - 110, 30, x + 110, 250), 180, 360, fill=(200, 40, 50), outline="black", width=S(7))
        d.rectangle(box(x - 112, 138, x + 112, 160), fill=(200, 40, 50))
    d.rectangle(box(290, 20, 330, 90), fill=(60, 60, 60))
    d.ellipse(box(70, 110, 550, 590), fill=(220, 50, 60), outline="black", width=S(8))
    d.ellipse(box(110, 150, 510, 550), fill=(250, 248, 240), outline="black", width=S(5))
    for k in range(12):
        a = k * math.pi / 6
        d.line([S(310 + 170 * math.sin(a)), S(350 - 170 * math.cos(a)), S(310 + 185 * math.sin(a)), S(350 - 185 * math.cos(a))], fill="black", width=S(5))
    # hands at 6:30
    d.line([S(310), S(490), S(310), S(535)], fill=(30, 30, 30), width=S(6))
    d.line([S(310), S(490), S(285), S(470)], fill=(30, 30, 30), width=S(9))
    d.ellipse(box(302, 482, 318, 498), fill=(30, 30, 30))
    for x in (160, 460):
        d.line([S(x), S(590), S(x - 40 if x < 300 else x + 40), S(660)], fill="black", width=S(14))
    face(d, 310, 290, mood, (250, 248, 240), r=34, gap=70, mouth_y=390)
    return done(im)


def snooze():
    im = canvas(520, 420)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(30, 160, 490, 400), radius=S(30), fill=(70, 70, 80), outline="black", width=S(7))
    d.rounded_rectangle(box(60, 20, 460, 300), radius=S(40), fill=(250, 200, 60), outline="black", width=S(7))
    d.text((S(260), S(65)), "SNOOZE", font=F(48), fill="black", anchor="mm")
    face(d, 260, 170, "sad", (250, 200, 60), r=30, gap=65, mouth_y=215)
    # bandage
    d.rounded_rectangle(box(340, 230, 440, 270), radius=S(12), fill=(240, 210, 180), outline="black", width=S(3))
    return done(im)


def fridge(mood="smug"):
    im = canvas(520, 820)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(30, 20, 490, 800), radius=S(40), fill=(235, 240, 245), outline="black", width=S(8))
    d.line([S(30), S(300), S(490), S(300)], fill="black", width=S(6))
    for y0, y1 in ((80, 240), (360, 560)):
        d.rounded_rectangle(box(420, y0, 450, y1), radius=S(12), fill=(170, 175, 185), outline="black", width=S(4))
    # magnet + note
    d.rectangle(box(80, 70, 200, 170), fill=(255, 245, 160), outline="black", width=S(3))
    d.ellipse(box(125, 60, 155, 90), fill=(220, 40, 60))
    d.text((S(140), S(130)), "NO", font=F(30), fill="black", anchor="mm")
    face(d, 250, 450, mood, (235, 240, 245), r=40, gap=75, mouth_y=560)
    return done(im)


def broccoli():
    im = canvas(520, 640)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(200, 300, 320, 620), radius=S(40), fill=(150, 200, 90), outline="black", width=S(6))
    for (x, y, r) in [(160, 200, 110), (360, 200, 110), (260, 140, 120), (260, 270, 110), (110, 290, 70), (410, 290, 70)]:
        d.ellipse(box(x - r, y - r, x + r, y + r), fill=(40, 130, 50), outline="black", width=S(6))
    for (x, y, r) in [(160, 200, 100), (360, 200, 100), (260, 140, 110), (260, 270, 100), (110, 290, 60), (410, 290, 60)]:
        d.ellipse(box(x - r, y - r, x + r, y + r), fill=(40, 130, 50))
    face(d, 260, 430, "sad", (150, 200, 90), r=30, gap=48, mouth_y=500)
    return done(im)


# ---------------------------------------------------------- exhibit props
def screen_lost():
    im = canvas(560, 420)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(10, 10, 550, 380), radius=S(20), fill=(20, 20, 28), outline="black", width=S(8))
    d.rectangle(box(230, 380, 330, 410), fill=(50, 50, 50))
    d.text((S(280), S(120)), "CONNECTION", font=F(50), fill=(255, 70, 70), anchor="mm")
    d.text((S(280), S(180)), "LOST", font=F(70), fill=(255, 70, 70), anchor="mm")
    d.rounded_rectangle(box(90, 250, 470, 290), radius=S(10), outline="white", width=S(4))
    d.rectangle(box(96, 256, 140, 284), fill=(255, 70, 70))
    d.text((S(280), S(330)), "HP 1/100", font=F(36), fill="white", anchor="mm")
    return done(im)


def alarm_list():
    im = canvas(480, 560)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(10, 10, 470, 550), radius=S(40), fill=(25, 25, 30), outline="black", width=S(8))
    for i, t in enumerate(["6:30", "6:35", "6:40", "6:45", "6:50"]):
        y = 70 + i * 95
        d.text((S(60), S(y + 30)), t, font=F(64), fill="white", anchor="lm")
        d.rounded_rectangle(box(330, y + 8, 420, y + 52), radius=S(22), fill=(80, 220, 120))
        d.ellipse(box(378, y + 12, 416, y + 48), fill="white")
    return done(im)


def pizza_box():
    im = canvas(600, 420)
    d = ImageDraw.Draw(im)
    d.polygon([(S(40), S(140)), (S(560), S(140)), (S(520), S(20)), (S(80), S(20))], fill=(200, 160, 110), outline="black")
    d.rectangle(box(40, 140, 560, 400), fill=(215, 175, 120), outline="black", width=S(7))
    d.rectangle(box(70, 170, 530, 380), fill=(240, 225, 200))
    for (x, y) in [(150, 230), (380, 300), (250, 340), (450, 210)]:
        d.ellipse(box(x - 18, y - 12, x + 18, y + 12), fill=(220, 120, 60))
    # one sad crust
    d.arc(box(230, 220, 420, 330), 190, 350, fill=(190, 120, 50), width=S(26))
    return done(im)


# ---------------------------------------------------------- ep.6 cast: TV Remote, Couch Cushion, Missing poster
def remote(mood="smug"):
    im = canvas(300, 520)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(30, 20, 270, 500), radius=S(70), fill=(40, 42, 50), outline="black", width=S(8))
    d.ellipse(box(125, 50, 175, 100), fill=(230, 50, 50), outline="black", width=S(4))
    for r in range(2):
        for c in range(3):
            d.rounded_rectangle(box(70 + c * 60, 350 + r * 65, 110 + c * 60, 390 + r * 65), radius=S(10), fill=(120, 125, 140), outline="black", width=S(3))
    face(d, 150, 200, mood, (40, 42, 50), r=30, gap=48, mouth_y=275)
    return done(im)


def cushion():
    im = canvas(640, 460)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(20, 60, 620, 440), radius=S(90), fill=(170, 80, 70), outline="black", width=S(8))
    d.line([S(60), S(250), S(580), S(250)], fill=(130, 55, 50), width=S(6))
    for x in (160, 320, 480):
        d.ellipse(box(x - 12, 238, x + 12, 262), fill=(120, 50, 45))
    face(d, 320, 180, "sad", (170, 80, 70), r=30, gap=60, mouth_y=300)
    return done(im)


def missing_poster():
    im = canvas(460, 600)
    d = ImageDraw.Draw(im)
    d.rectangle(box(10, 10, 450, 590), fill=(250, 246, 225), outline="black", width=S(7))
    d.text((S(230), S(70)), "MISSING", font=F(78), fill=(210, 30, 30), anchor="mm")
    d.rounded_rectangle(box(180, 130, 280, 400), radius=S(30), fill=(40, 42, 50), outline="black", width=S(5))
    d.ellipse(box(215, 150, 245, 180), fill=(230, 50, 50))
    d.text((S(230), S(455)), "3 DAYS", font=F(56), fill="black", anchor="mm")
    d.text((S(230), S(530)), "REWARD: 1 SNACK", font=F(34), fill="black", anchor="mm")
    return done(im)


if __name__ == "__main__":
    import sys
    items = [router("smug"), router("shock"), microwave(), alarm("smug"), alarm("shock"), snooze(), fridge("smug"), fridge("shock"),
             broccoli(), screen_lost(), alarm_list(), pizza_box()]
    sheet = Image.new("RGBA", (2000, 1100), (60, 40, 30, 255))
    x, y = 20, 20
    for it in items:
        it.thumbnail((300, 460))
        if x + it.width > 1980:
            x, y = 20, y + 500
        sheet.alpha_composite(it, (x, y))
        x += it.width + 20
    sheet.convert("RGB").save(sys.argv[1])
