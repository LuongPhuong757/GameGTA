"""The name of the film over the empty city, dark now; and the black before it. Drawn flat, from one graded picture.
usage: ~/.local/venvs/f5tts/bin/python tools/film/title.py BACK.jpg OUT_DIR SECONDS [FRAMES as in 10,60]
writes ten-0000.jpg ... and den.jpg (black) of the size of BACK."""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
back, out, long = sys.argv[1], sys.argv[2], float(sys.argv[3]); which = [int(f) for f in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(round(long*24)); os.makedirs(out,exist_ok=True)
B = Image.open(back).convert('RGB'); W, H = B.size; k = W/1920; ease = lambda x: (lambda t: t*t*(3-2*t))(min(1,max(0,x)))
a = np.asarray(B,'f4')/255; bars = a.mean((1,2)) < .004; l = a.mean(-1,keepdims=True); a = (l+(a-l)*.35)*np.array([.62,.80,1.05])*.42; y, x = np.mgrid[0:H,0:W]; a *= (1-.55*np.clip(np.hypot((x/W-.5)*1.1,(y/H-.5)*.8)/.6,0,1.1)**2)[...,None]; dark = Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(2.2*k))
def font(size, style):
    for i in range(12):
        f = ImageFont.truetype('/System/Library/Fonts/Avenir Next Condensed.ttc',size,index=i)
        if f.getname()[1] == style: return f
    raise SystemExit('no such letters: '+style)
def words(d, s, y, f, space, fill):   # letters set apart, in the middle
    w = [f.getlength(c) for c in s]; x = (d.im.size[0]-sum(w)-space*(len(s)-1))/2
    for c,q in zip(s,w): d.text((x,y),c,font=f,fill=fill,anchor='ls'); x += q+space
def layer(s, y, size, style, space): i = Image.new('L',(W*2,H*2),0); words(ImageDraw.Draw(i),s,y*H*2,font(round(size*k*2),style),space*k*2,255); return i
name, small = layer('THÀNH PHỐ TRỐNG',.575,158,'Demi Bold',15), layer('CHIM CẮT',.300,36,'Demi Bold',24)
def near(im, z, size, dx=0.): w, h = im.size; W2, H2 = size; s = w/W2/z; return im.transform(size,Image.AFFINE,(s,0,w/2-s*W2/2-dx*s,0,s,h/2-s*H2/2),Image.BICUBIC)
for f in which:
    t = f/24; u = t/long; c = np.asarray(near(dark,1.02+.045*u,(W,H)),'f4')/255*(.30+.70*ease(t/.5))*(1-ease((t-long+.55)/.5)); on = ease((t-.08)/.14)*(1-ease((t-long+.75)/.5)); flash = np.exp(-max(0,t-.15)/.22)*(t > .1)
    n = np.asarray(near(name,1.+.020*u,(W,H)),'f4')[...,None]/255; q = np.asarray(near(small,1.+.012*u,(W,H)),'f4')[...,None]/255*ease((t-.75)/.7)*(1-ease((t-long+.75)/.5)); glow = np.asarray(near(name,1.+.020*u,(W,H)).filter(ImageFilter.GaussianBlur(16*k)),'f4')[...,None]/255
    c = c+glow*np.array([1.,.74,.46])*(.16+.75*flash)*on; ink = np.array([.93,.90,.84])*(1-.10*(np.mgrid[0:H,0:W][0]/H)[...,None]); c = c*(1-n*on)+ink*n*on; c = c*(1-q*.85)+np.array([.86,.66,.42])*q*.85
    g = np.random.default_rng(1000+f).standard_normal((H,W)); g = (g+np.roll(g,1,0)+np.roll(g,1,1))/1.73; c = np.clip(c+.0055*g[...,None],0,1); c[bars] = 0; Image.fromarray((c*255+.5).astype('u1')).save(f'{out}/ten-{f:04d}.jpg',quality=95,subsampling=0)
Image.new('RGB',(W,H)).save(f'{out}/den.jpg',quality=95); print('TITLE',len(list(which)))
