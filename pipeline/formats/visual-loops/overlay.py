from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=1080,1920
B='/usr/share/fonts/opentype/inter/Inter-Bold.otf'
import glob
blk=[f for f in glob.glob('/usr/share/fonts/opentype/inter/Inter-Black.otf')+glob.glob('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf')]
BL=blk[0] if blk else B
def make(out, line1, line2, accent, y=250):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    f1=ImageFont.truetype(BL,84); f2=ImageFont.truetype(B,46)
    # line1 may contain *word* highlight
    parts=[]; hl=False
    for i,seg in enumerate(line1.split('*')): parts.append((seg, i%2==1))
    tw=sum(d.textlength(s,font=f1) for s,_ in parts); x=(W-tw)/2
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); sd=ImageDraw.Draw(sh)
    xx=x
    for s,h in parts: sd.text((xx,y),s,font=f1,fill=(0,0,0,210)); xx+=d.textlength(s,font=f1)
    w2=d.textlength(line2,font=f2); sd.text(((W-w2)/2,y+110),line2,font=f2,fill=(0,0,0,210))
    sh=sh.filter(ImageFilter.GaussianBlur(10)); im=Image.alpha_composite(im,sh); d=ImageDraw.Draw(im)
    xx=x
    for s,h in parts: d.text((xx,y),s,font=f1,fill=accent if h else (255,255,255,255)); xx+=d.textlength(s,font=f1)
    d.text(((W-w2)/2,y+110),line2,font=f2,fill=(235,235,245,235))
    im.save(out)
make('ov_fractal.png','This is *ONE* equation.','Zooming into the Mandelbulb fractal',(255,200,110,255))
make('ov_particles.png','*90,000* particles.','One invisible current. Zero cameras.',(90,230,255,255))
make('ov_pend.png','*16* pendulums.','Different lengths. Watch them sync.',(255,90,200,255))
