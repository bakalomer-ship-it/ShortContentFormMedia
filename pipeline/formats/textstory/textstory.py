"""Text-message story Short (original chat UI, not a copy of any app). python textstory.py spec.json out.mp4
Spec: {contact, avatar, them_voice, me_voice, speed, theme:{bg,them,me,text}, msgs:[{who:'them'|'me', t, vo?, emoji?}], end:{text, emoji}}
Optional hook/hook_secs: big banner over the chat for the first ~1.4s. Frame 0 = first message already on screen + buzz + bass hit. Each message pops in on its VO line; chat scrolls up."""
import sys, os, json, numpy as np, soundfile as sf
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'common'))
from kit import polish, backdrop, ensure_punct, sfx, mix_report, W, H, FPS, SR, tts, tone, mix_place, encode, loudnorm, font, emoji, wrap, text_block
TOP, BOT_Y = 300, 1560  # chat area (keeps clear of Shorts UI at bottom)

def bubble_img(m, th):
    f = font(54); d0 = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    if m.get('emoji'):
        em = emoji(m['emoji'], 130); bw, bh = em.width + 60, em.height + 50
        im = Image.new('RGBA', (bw, bh), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.rounded_rectangle([0, 0, bw - 1, bh - 1], 44, fill=th['them' if m['who'] == 'them' else 'me']); im.alpha_composite(em, (30, 25)); return im
    lines = wrap(d0, m['t'], f, 640); tw = max(d0.textlength(l, font=f) for l in lines)
    bw, bh = int(tw + 70), int(len(lines) * 66 + 44)
    im = Image.new('RGBA', (bw, bh), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, bw - 1, bh - 1], 44, fill=th['them' if m['who'] == 'them' else 'me'])
    for i, l in enumerate(lines): d.text((35, 22 + i * 66), l, font=f, fill=th['text'])
    return im

def main():
    s = json.load(open(sys.argv[1])); out = sys.argv[2]; tmp = out + '_vo'; os.makedirs(tmp, exist_ok=True)
    th = {k: tuple(v) for k, v in s['theme'].items()}; M = s['msgs']; t = 0.0
    for i, m in enumerate(M):
        p = f'{tmp}/{i}.wav'; v = s['them_voice'] if m['who'] == 'them' else s['me_voice']
        if m.get('sfx'):  # sound-word message ('Squawk!'): real SFX, no TTS reading it
            sf.write(p, sfx(m['sfx']), SR); m['dur'] = len(sf.read(p)[0]) / SR
        else: m['dur'] = tts(ensure_punct(m.get('vo', m['t'])), p, v, s.get('speed', 1.2))
        m['t0'] = t; t += m['dur'] + s.get('gap', .08)
    end_t = t + .1; total = end_t + max(.6, s.get('end_hold', 2.0)); N = int(total * FPS)
    A = np.zeros(int(total * SR) + SR, np.float32)
    for i, m in enumerate(M):
        if not m.get('sfx'): mix_place(A, sf.read(f'{tmp}/{i}.wav')[0].astype(np.float32), m['t0'])
    vo = A.copy()
    for i, m in enumerate(M):
        if m.get('sfx'): mix_place(A, sf.read(f'{tmp}/{i}.wav')[0].astype(np.float32), m['t0'])
    mix_place(A, tone(52, .7, .6, 5) + tone(104, .7, .2, 7), 0)
    buzz = (np.sign(np.sin(2 * np.pi * 170 * np.arange(int(.25 * SR)) / SR)) * .07).astype(np.float32); mix_place(A, buzz, 0)
    for m in M[1:]: mix_place(A, tone(1250 if m['who'] == 'me' else 900, .08, .12, 30), m['t0'])
    mix_place(A, tone(660, .3, .2, 6), end_t); mix_place(A, tone(990, .3, .15, 6), end_t + .08)
    imgs = [bubble_img(m, th) for m in M]
    ys, y = [], 0
    for im in imgs: ys.append(y); y += im.height + 22
    hf = font(52); sf_ = font(34)
    def frame(f):
        tt = f / FPS; img = Image.new('RGB', (W, H), th['bg']); d = ImageDraw.Draw(img)
        vis = [i for i, m in enumerate(M) if tt >= m['t0'] or i == 0]; last = vis[-1]
        bottom = ys[last] + imgs[last].height; target = max(0, bottom - (BOT_Y - TOP))
        # smooth scroll toward target
        prev = max(0, (ys[last - 1] + imgs[last - 1].height if last else 0) - (BOT_Y - TOP)); k = min(1, (tt - M[last]['t0']) / .18) if last else 1
        off = prev + (target - prev) * k
        for i in vis:
            im = imgs[i]; age = tt - M[i]['t0']; sc = 1 if i == 0 or age > .15 else .6 + .4 * age / .15
            bi = im if sc == 1 else im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))))
            yy = int(TOP + ys[i] - off)
            if yy + bi.height < TOP - 40: continue
            x = 60 if M[i]['who'] == 'them' else W - 150 - bi.width
            img.paste(bi, (x, yy), bi)
        # header (drawn over scrolled chat)
        d.rectangle([0, 0, W, TOP - 30], fill=th['head']); av = emoji(s['avatar'], 110); img.paste(av, (60, 120), av)
        d.text((200, 150), s['contact'], font=hf, fill=th['text']); d.text((200, 212), 'typing...' if last + 1 < len(M) and M[last + 1]['who'] == 'them' and tt > M[last]['t0'] + M[last]['dur'] - .2 else 'online', font=sf_, fill=th['sub'])
        if s.get('hook') and tt < s.get('hook_secs', 1.4):  # frame-0 hook banner
            a = 1 if tt < s.get('hook_secs', 1.4) - .2 else (s.get('hook_secs', 1.4) - tt) / .2
            pul = 1 + .07 * abs(np.sin(tt * 7))  # pulsing banner keeps the first second moving
            ban = Image.new('RGBA', (W, 400), (0, 0, 0, 0)); bd = ImageDraw.Draw(ban)
            bd.rectangle([0, 35, W, 365], fill=(230, 40, 60, 235)); text_block(bd, W // 2, 200, s['hook'], 104, fill=(255, 235, 90), stroke=7, maxw=960)
            ban = ban.rotate(np.sin(tt * 9) * 2.5, resample=Image.BICUBIC).resize((int(W * pul), int(400 * pul)))
            if a < 1: ban.putalpha(ban.getchannel('A').point(lambda v: int(v * a)))
            backdrop(img, (0, 1245 - ban.height // 2, W, 1245 + ban.height // 2), radius=0)
            img.paste(ban, ((W - ban.width) // 2, 1245 - ban.height // 2), ban); d = ImageDraw.Draw(img)
        if tt >= end_t:
            a = min(1, (tt - end_t) / .2); from PIL import ImageFilter  # CTA on its own blurred, darkened layer, never over readable bubbles
            img = Image.blend(img, Image.eval(img.filter(ImageFilter.GaussianBlur(22)), lambda v: int(v * .35)), a)
            d = ImageDraw.Draw(img); text_block(d, W // 2, 800, s['end']['text'], 96, fill=(255, 225, 90), stroke=6, maxw=880)
            em = emoji(s['end']['emoji'], 150); img.paste(em, (W // 2 - em.width // 2, 1010), em)
        if tt < .3 and f > 0:  # phone shake
            dx = int(np.sin(tt * 120) * 14 * (1 - tt / .3)); img = img.transform(img.size, Image.AFFINE, (1, 0, dx, 0, 1, 0))
        return img
    k = int(total * SR); _v, _r, A[:k] = polish(vo[:k], A[:k] - vo[:k]); print('mix', mix_report(out, _v, _r, ' '.join(m.get('vo', m['t']) for m in M if not m.get('sfx'))))
    encode(frame, N, A[:k], out); print('LUFS before', loudnorm(out), 'dur', round(total, 2))

if __name__ == '__main__': main()
