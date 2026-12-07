import sys
from PIL import Image
fs=sys.argv[2:]; ims=[Image.open(f) for f in fs]; w=300; h=int(w*16/9)
S=Image.new('RGB',(w*len(ims),h))
for i,im in enumerate(ims): S.paste(im.resize((w,h)),(i*w,0))
S.save(sys.argv[1])
