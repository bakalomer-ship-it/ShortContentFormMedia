"""New cast for ep.2: The Charger, Phone, Cereal Box witness."""
import math
from PIL import Image, ImageDraw
from sprites import canvas, done, S, box, eye, lidded_eye


def charger(mood="smug"):
    W, H = 600, 760
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    # coiled cable below the plug
    for i in range(5):
        y = 560 + i * 34
        d.arc(box(140 - i * 10, y - 40, 460 + i * 10, y + 40), 0, 360, fill=(20, 20, 20), width=S(30))
        d.arc(box(140 - i * 10, y - 40, 460 + i * 10, y + 40), 0, 360, fill=(245, 245, 245), width=S(20))
    d.rectangle(box(280, 440, 320, 560), fill=(245, 245, 245), outline=(20, 20, 20), width=S(5))
    # frayed neck
    for k in range(-3, 4):
        d.line([S(300), S(470), S(300 + k * 14), S(500)], fill=(200, 120, 40), width=S(4))
    # plug block (the face)
    d.rounded_rectangle(box(150, 120, 450, 460), radius=S(40), fill=(250, 250, 250), outline=(20, 20, 20), width=S(7))
    d.rounded_rectangle(box(165, 135, 435, 175), radius=S(16), fill=(230, 232, 236))
    # prongs
    for x in (230, 340):
        d.rectangle(box(x, 40, x + 34, 125), fill=(200, 200, 205), outline=(20, 20, 20), width=S(5))
    sk = (250, 250, 250)
    if mood == "smug":
        lidded_eye(d, 245, 280, 36, sk, lid=0.5, look=(-0.5, 0))
        lidded_eye(d, 355, 280, 36, sk, lid=0.5, look=(-0.5, 0))
        d.line([S(205), S(225), S(280), S(235)], fill="black", width=S(8))
        d.line([S(320), S(232), S(395), S(215)], fill="black", width=S(8))
        d.arc(box(250, 320, 350, 390), 15, 165, fill="black", width=S(7))
    else:  # shocked
        eye(d, 245, 275, 40)
        eye(d, 355, 275, 40)
        d.ellipse(box(275, 335, 325, 400), fill=(60, 10, 10), outline="black", width=S(5))
    return done(im)


def phone(pct=1):
    W, H = 380, 700
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box(20, 20, 360, 680), radius=S(50), fill=(25, 25, 30), outline="black", width=S(6))
    d.rounded_rectangle(box(40, 60, 340, 640), radius=S(30), fill=(30, 36, 60))
    d.rounded_rectangle(box(140, 34, 240, 50), radius=S(8), fill=(10, 10, 12))
    # battery icon
    col = (230, 50, 50) if pct < 20 else (60, 210, 110)
    d.rounded_rectangle(box(90, 250, 270, 350), radius=S(14), outline="white", width=S(8))
    d.rectangle(box(270, 280, 288, 320), fill="white")
    d.rectangle(box(102, 262, 102 + max(6, 156 * pct / 100), 338), fill=col)
    return done(im)


def cereal(mood="gossip"):
    W, H = 460, 700
    im = canvas(W, H)
    d = ImageDraw.Draw(im)
    d.polygon([(S(60), S(70)), (S(360), S(70)), (S(410), S(40)), (S(110), S(40))], fill=(230, 150, 30), outline="black")
    d.polygon([(S(360), S(70)), (S(410), S(40)), (S(410), S(640)), (S(360), S(670))], fill=(200, 110, 20), outline="black")
    d.rectangle(box(60, 70, 360, 670), fill=(250, 190, 50), outline="black", width=S(6))
    d.rectangle(box(80, 90, 340, 170), fill=(220, 40, 60))
    d.text((S(210), S(130)), "CRUNCH", fill="white", anchor="mm",
           font=__import__("PIL.ImageFont", fromlist=["x"]).truetype("/usr/share/fonts/opentype/inter/InterDisplay-Black.otf", S(56)))
    # cereal bits
    for (x, y) in [(110, 560), (170, 600), (250, 580), (310, 615), (140, 630)]:
        d.ellipse(box(x - 22, y - 16, x + 22, y + 16), fill=(200, 120, 40), outline="black", width=S(3))
        d.ellipse(box(x - 7, y - 5, x + 7, y + 5), fill=(250, 190, 50))
    eye(d, 160, 300, 40, look=(0.6, -0.2))
    eye(d, 260, 300, 40, look=(0.6, -0.2))
    d.line([S(120), S(240), S(190), S(250)], fill="black", width=S(8))
    d.line([S(230), S(245), S(300), S(232)], fill="black", width=S(8))
    if mood == "gossip":
        d.ellipse(box(185, 380, 245, 440), fill=(60, 10, 10), outline="black", width=S(5))
        # hand covering mouth side
        d.ellipse(box(240, 370, 300, 430), fill=(250, 190, 50), outline="black", width=S(5))
    return done(im)


if __name__ == "__main__":
    import sys
    sheet = Image.new("RGBA", (1700, 800), (60, 40, 30, 255))
    x = 20
    for it in [charger("smug"), charger("shock"), phone(1), phone(12), cereal()]:
        it.thumbnail((320, 520))
        sheet.alpha_composite(it, (x, 40))
        x += it.width + 20
    sheet.convert("RGB").save(sys.argv[1])
