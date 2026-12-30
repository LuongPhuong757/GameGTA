"""The sample of a scene as a film: what the page is to do with the stills (a slow push in, one light laid over the other,
steam, dust), with the words under it. Everything here is what a page can do with transforms and opacity alone.
usage: PYTHON tools/film/scene-cut.py truck|family STILLS SOUND_DIR OUT.mp4 [from-to]   STILLS: chairs-a.webp, chairs-b.webp ..."""
import sys, json, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
name, STILLS, SOUND, OUT = sys.argv[1:5]; W, H, h, F = 1920, 1080, 804, 24; P = json.load(open(SOUND+'/times.json'))[name]; only = sys.argv[5] if len(sys.argv) > 5 else None
FONT = 'node_modules/@fontsource/'; ease = lambda x: (lambda t: t*t*(3-2*t))(min(1.,max(0.,x)))
TEXT = dict(t1='Lúc ta giữ xe thùng, chúng chở ba người nhà này đi.',t2='Không ai tìm thấy họ nữa.',w1='Ba người anh cứu đã tới chỗ an toàn. Họ gói phần anh nắm cơm.',s1='Xe thùng chạy thoát. Chúng bày thùng khí giả trước nhà hai ông bà già.',s2='Ông bà tin thật, dán kín cửa từ bên trong.',s3='Cả hai mất rồi.')
class Type:  # the page's own letters lie in several files: each letter from the first that has it
    def __init__(self, base, size): self.f = [ImageFont.truetype(f'{FONT}{base[0]}/files/{base[0]}-{s}-{base[1]}.woff2',size) for s in ('latin','latin-ext','vietnamese')]; from fontTools.ttLib import TTFont; self.has = [set(TTFont(f'{FONT}{base[0]}/files/{base[0]}-{s}-{base[1]}.woff2').getBestCmap()) for s in ('latin','latin-ext','vietnamese')]
    def of(self, c): return next((f for f,q in zip(self.f,self.has) if ord(c) in q),self.f[0])
    def long(self, s): return sum(self.of(c).getlength(c) for c in s)
    def draw(self, d, x, y, s, fill): 
        for c in s: f = self.of(c); d.text((x,y),c,fill,f,'ls'); x += f.getlength(c)
SAY, WHO = Type(('barlow','500-normal'),30), Type(('barlow-condensed','800-italic'),22)
def words(text):
    a = Image.new('RGBA',(W,H)); d = ImageDraw.Draw(a); y = H-124-26; x = (W-SAY.long(text))/2; g = Image.new('L',(W,H)); q = ImageDraw.Draw(g)
    for dr,c in ((q,255),): SAY.draw(dr,x,y,text,c); WHO.draw(dr,(W-WHO.long('VY'))/2,y-36,'VY',c)
    s = np.asarray(g.filter(ImageFilter.GaussianBlur(7)),'f4')*1.6+np.asarray(g.filter(ImageFilter.GaussianBlur(2)),'f4')*1.4; b = Image.fromarray(np.clip(s*.85,0,235).astype('u1')); a.paste((0,0,0,255),mask=b); d = ImageDraw.Draw(a); SAY.draw(d,x,y,text,(244,243,238,255)); WHO.draw(d,(W-WHO.long('VY'))/2,y-36,'VY',(217,196,143,255)); return np.asarray(a,'f4')
def noise(w, hh, cell, seed):  # soft, and it joins up with itself from top to bottom
    r = np.random.default_rng(seed); o = np.zeros((hh,w)); amp = 1.
    for k in range(4):
        n, m = max(2,round(hh/cell)), max(2,round(w/cell)); g = r.random((n,m+2)); g = np.vstack([g,g[:3]]); y, x = np.linspace(0,n,hh,endpoint=False), np.linspace(0,m,w,endpoint=False); i, j = y.astype(int), x.astype(int); u, v = (lambda t: t*t*(3-2*t))(y-i)[:,None], (lambda t: t*t*(3-2*t))(x-j)[None]; o += amp*((g[i][:,j]*(1-v)+g[i][:,j+1]*v)*(1-u)+(g[i+1][:,j]*(1-v)+g[i+1][:,j+1]*v)*u); amp *= .55; cell /= 2
    o = (o-o.min())/(o.max()-o.min()); return o.astype('f4')
def soft(w, hh, x, y, rx, ry, p=2.): Y, X = np.mgrid[0:hh,0:w]; return np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)**(p/2)).astype('f4')
load = lambda n: Image.open(f'{STILLS}/{n}.webp').convert('RGB'); SET = json.load(open(STILLS+'/places.json'))
def pushed(img, k, at, mode=Image.BICUBIC):  # as transform: scale(k) about a point does it
    x, y = at; return np.asarray(img.transform((W,h),Image.AFFINE,(1/k,0,x-x/k,0,1/k,y-y/k),mode),'f4')
class Steam:  # one noise picture, running upwards behind a mask that stands still
    def __init__(self, x, y, rx, ry, seed): self.n = noise(int(rx*4),int(ry*3),rx*1.1,seed); self.w, self.hh = self.n.shape[::-1]; self.x, self.y = int(x-self.w/2), int(y-self.hh*.93); Y, X = np.mgrid[0:self.hh,0:self.w]; v = 1-Y/self.hh; self.m = (np.exp(-((X-self.w/2)/(rx*(.55+.7*v)))**2)*np.clip(v/.10,0,1)*np.clip(1-v,0,1)**1.5).astype('f4'); self.v = ry*3*.16
    def on(self, a, t, much):
        n = np.roll(self.n,-int(t*self.v),0); k = np.clip((n-.42)/.4,0,1)*self.m*much; y0, x0 = max(0,self.y), max(0,self.x); s = a[y0:self.y+self.hh,x0:self.x+self.w]; s += (np.array([255,226,190],'f4')-s)*k[y0-self.y:y0-self.y+s.shape[0],x0-self.x:x0-self.x+s.shape[1],None]
class Dust:
    def __init__(self, box, n, seed): r = np.random.default_rng(seed); self.p = r.uniform((box[0],box[1]),(box[2],box[3]),(n,2)); self.v = r.uniform((-5,-3),(5,4),(n,2)); self.s = r.uniform(.7,1.7,n); self.g = r.uniform(.25,1,n); self.f = r.uniform(0,6,n)
    def on(self, a, t, much, color=(255,225,185)):
        for (x,y),v,s,g,f in zip(self.p,self.v,self.s,self.g,self.f):
            x, y = x+v[0]*t+5*math.sin(t*.7+f), y+v[1]*t+4*math.sin(t*.9+f*2); i, j = int(x), int(y)
            if 6 < i < W-7 and 6 < j < h-7: Y, X = np.mgrid[j-5:j+6,i-5:i+6]; a[j-5:j+6,i-5:i+6] += (np.exp(-((X-x)**2+(Y-y)**2)/(2*s*s))*g*much*(.6+.4*math.sin(t*1.7+f)))[...,None]*np.array(color,'f4')
def flick(t, seed=0): return .5+.5*(.5*math.sin(t*7.3+seed)+.3*math.sin(t*12.9+1+seed)+.2*math.sin(t*23.1+2))
class Scene:
    def __init__(self, id): self.id = id; self.a = load(id+'-a'); self.b = load(id+'-b') if id != 'supper' else None; self.set = SET[id]; q = self.set; self.steam = [Steam(*s,seed=k+3) for k,s in enumerate(q.get('steam',[]))]; self.smoke = Steam(*q['smoke'],seed=21) if 'smoke' in q else None; self.dust = Dust(q['dust'],70,3) if 'dust' in q else None; self.glow = soft(W,h,*q['glow'])[...,None]*np.array([255,150,70],'f4') if 'glow' in q else None
    def at(self, t, long, T):
        q = self.set; k = 1.025+.045*(t/long); at = q['about']; a = pushed(self.a,k,at); place = lambda x, y: (at[0]+(x-at[0])*k,at[1]+(y-at[1])*k)
        if self.id == 'chairs':
            f = 1-ease((t-.9)/3.0); a = a+(pushed(self.b,k,at)-a)*f if f > 0 else a; self.dust.on(a,t,.10*f+.018)
        if self.id == 'supper':
            for s in self.steam: s.on(a,t+3,.34)
            a += self.glow*(.030*flick(t))
        if self.id == 'door':
            o = P['out']-T; o = -o; f = .90+.10*flick(t) if o < -.25 else 1.0 if o < 0 else max(0,1-o/.42)**1.5; a = a+(pushed(self.b,k,at)-a)*f if f > 0 else a
            if o > .15: self.smoke.on(a,t,.13*ease((o-.15)/.4)*(1-ease((o-.8)/1.1)))
        return a*min(1,t/.7,max(0,(long-t))/.6)
scenes = [(Scene(i),a,b) for i,a,b in P['scenes']]; lines = [(a,b,words(TEXT[k])) for k,a,b in P['said']]
def frame(n):
    T = n/F; c = np.zeros((H,W,3),'f4')
    for s,a,b in scenes:
        if a <= T < b: c[(H-h)//2:(H-h)//2+h] = s.at(T-a,b-a,T)
    for k,(a,b,w) in enumerate(lines):
        f = min(1,(T-a+.12)/.16,(b+.55-T)/.2, (lines[k+1][0]-.1-T)/.16 if k+1 < len(lines) else 9)
        if f > 0: q = w[...,3:]/255*f; c = c*(1-q)+w[...,:3]*q
    r = np.random.default_rng(n); return np.clip(c+(r.random((H,W,1),'f4')-.5),0,255).astype('u1')   # a little noise, so that the dark does not break into steps
if only:
    for t in only.split(','): Image.fromarray(frame(int(float(t)*F))).save(f'{OUT}-{t}.jpg',quality=92)
    sys.exit()
N = int(P['long']*F); p = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-i',f'{SOUND}/{name}.wav','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','slow','-crf','17','-tune','film','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','libmp3lame','-b:a','192k','-ar','48000','-t',str(P['long']),'-movflags','+faststart',OUT],stdin=subprocess.PIPE)
for n in range(N): p.stdin.write(frame(n).tobytes())
p.stdin.close(); sys.exit(p.wait())
