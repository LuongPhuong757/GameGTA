"""Several pictures on one sheet. usage: python3? no numpy there: Blender -b -P tools/film/sheet.py -- OUT.jpg COLUMNS WIDTH IN..."""
import sys, numpy as np
import OpenImageIO as oiio
o, c, w, *f = sys.argv[sys.argv.index('--')+1:]; c, w = int(c), int(w); q = []
for p in f:
    b = oiio.ImageBuf(p); s = b.spec(); h = round(w*s.height/s.width); r = oiio.ImageBufAlgo.resize(b,roi=oiio.ROI(0,w,0,h)); q.append(r.get_pixels()[...,:3])
H = max(a.shape[0] for a in q); g = 8; n = (len(q)+c-1)//c; S = np.zeros((n*(H+g)-g,c*(w+g)-g,3),'f4')
for i,a in enumerate(q): y, x = i//c*(H+g), i%c*(w+g); S[y:y+a.shape[0],x:x+w] = a
b = oiio.ImageBuf(oiio.ImageSpec(S.shape[1],S.shape[0],3,'uint8')); b.set_pixels(oiio.ROI(),(np.clip(S,0,1)*255+.5).astype('u1')); b.specmod().attribute('CompressionQuality',93); b.write(o)
