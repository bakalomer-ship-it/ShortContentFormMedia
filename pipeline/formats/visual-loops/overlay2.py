import sys; sys.path.insert(0,'..')
src=open('../overlay.py').read().split("make('ov_fractal.png'")[0]
src=src.replace("f1=ImageFont.truetype(BL,84); f2=ImageFont.truetype(B,46)",
 "sz1=84\n    while sum(d.textlength(p,font=ImageFont.truetype(BL,sz1)) for p in line1.split('*'))>960: sz1-=2\n    sz2=46\n    while d.textlength(line2,font=ImageFont.truetype(B,sz2))>960: sz2-=2\n    f1=ImageFont.truetype(BL,sz1); f2=ImageFont.truetype(B,sz2)")
exec(src)
make('ov_ocean.png','An ocean of *260,000* lights.','No water. No camera. Just math.',(120,235,255,255))
make('ov_galaxy.png','This galaxy *never* ends.','Watch it twice. It loops forever.',(255,200,120,255))
make('ov_aurora.png','Northern lights made of *code*.','Nobody filmed this. Every glow is math.',(110,255,170,255))
