"""From light to picture: the air between, a soft bloom, one look for the whole film (warm lights, cool
shadows), a gentle vignette, a little grain, and the black bars. The same numbers always give the same picture.
usage: Blender -b -P tools/film/grade.py -- IN.exr OUT.jpg|.png [{"more":"numbers"}] [frame]"""
import sys, json, math, numpy as np
import OpenImageIO as oiio
def read(path):
    """→ colour, and how far each point is (metres; 4000 where there is only sky)."""
    i = oiio.ImageInput.open(path); out = {}; k = 0
    while i.seek_subimage(k,0):
        s = i.spec(); a = i.read_image(k,0,0,s.nchannels,'float')
        for c,n in enumerate(s.channelnames): out[n.split('ViewLayer.')[-1]] = a[...,c]
        k += 1
    i.close(); g = lambda *w: next((out[n] for n in out if any(n.endswith(x) for x in w)),None)
    rgb = np.stack([g('Combined.'+c) for c in 'RGB'],-1); m = g('Mist.Z','Mist.X','Mist.V'); m = (m if m is not None else np.zeros(rgb.shape[:2],'f4'))*4000; z = g('Depth.Z','Depth.V')
    if z is not None:
        # Through hair and steam the mist is told too roughly: it stays between the nearest and the farthest seen about it.
        h, w = z.shape; q = np.pad(np.minimum(z,4000),2,'edge'); q = np.stack([q[i:i+h,j:j+w] for i in range(5) for j in range(5)]); lo, hi = q.min(0), q.max(0); rough = (m < lo*.93)|(m > hi*1.07); m = np.where(rough,np.median(q,0),m)
        near = np.pad(rough,1); near = sum(near[i:i+h,j:j+w].astype(int) for i in range(3) for j in range(3)) >= 2; p = np.pad(m,2,'edge'); y, x = np.nonzero(near); m[y,x] = np.median(np.stack([p[y+i,x+j] for i in range(5) for j in range(5)]),0) if len(y) else 0
    return rgb.astype('f4'), m
def soft(a, r):
    """A round blur, by the Fourier way, its edges carried on."""
    p = int(min(3*r,max(a.shape[:2])//2))+1; b = np.pad(a,((p,p),(p,p),(0,0)),'edge'); h, w = b.shape[:2]; y, x = np.fft.fftfreq(h)[:,None], np.fft.rfftfreq(w)[None]; k = np.exp(-2*(np.pi*r)**2*(x*x+y*y))[...,None]
    return np.fft.irfft2(np.fft.rfft2(b,axes=(0,1))*k,s=(h,w),axes=(0,1))[p:h-p,p:w-p].astype('f4')
IN = np.array([[.842479062253094,.0784335999999992,.0792237451477643],[.0423282422610123,.878468636469772,.0791661274605434],[.0423756549057051,.0784336,.879142973793104]],'f4')
BACK = np.array([[1.19687900512017,-.0980208811401368,-.0990297440797205],[-.0528968517574562,1.15190312990417,-.0989611768448433],[-.0529716355144438,-.0980434501171241,1.15107367264116]],'f4')
def film(c):
    """The stock: AgX (Troy Sobotka's, by its polynomial)."""
    v = np.clip((np.log2(np.maximum(c@IN.T,1e-10))+12.47393)/(4.026069+12.47393),0,1); q = v*v; f = q*q
    return np.clip(15.5*f*q-40.14*f*v+31.96*f-6.868*q*v+.4298*q+.1191*v-.00232,0,1)
LOOK = dict(ev=0.,warm=0.,fog=0.,air=(.55,.60,.68),glow=(1.,.62,.36),lift=0.,to=None,start=0.,high=1e9,bloom=.10,hot=1.2,contrast=1.18,sat=1.12,cool=(.96,1.0,1.06),light=(1.05,1.0,.93),vignette=.30,grain=.0055,seed=0)
def grade(rgb, far, o={}, frame=0):
    o = {**LOOK,**o}; c = np.nan_to_num(rgb); h, w = far.shape
    if o['fog']:
        # The air: `fog` metres till two thirds of a thing are lost in it; brighter towards `to`, a point of the picture (0 to 1).
        # Where a thing stands against the sky, a point of the picture is some of each: as much as its distance is short of the sky's.
        p = np.pad(far,1,'edge'); near = np.min([p[i:i+h,j:j+w] for i in range(3) for j in range(3)],0); part = np.clip((4000-far)/np.maximum(4000-near,1),0,1); part = np.where(np.max([p[i:i+h,j:j+w] for i in range(3) for j in range(3)],0) > 3999.5,part,1); d = np.where(part < 1,near,far); t = 1-np.exp(-np.maximum(d-o['start'],0)/o['fog']); t = (t*part+np.minimum(t if 0 else 1.,o.get('skyfog',.0))*(1-part))*o.get('most',1.); a = np.array(o['air'],'f4')*np.ones((h,w,1),'f4')
        if o['to'] is not None: y, x = np.mgrid[0:h,0:w]; d = np.hypot((x/w-o['to'][0])*w/h,y/h-o['to'][1]); a = a+np.array(o['glow'],'f4')*np.exp(-(d/o.get('wide',.45))**2)[...,None]
        c = c*(1-t[...,None])+a*t[...,None]
    c = c*2**o['ev']*np.array([1+.12*o['warm'],1,1-.14*o['warm']],'f4')
    if o['bloom']: s = h/804; b = np.minimum(np.maximum(c-o['hot'],0),24); c = c+o['bloom']*(.5*soft(b,4*s)+.35*soft(b,18*s)*np.array([1.1,1,.85],'f4')+.25*soft(b,70*s)*np.array([1.2,.95,.7],'f4'))
    y, x = np.mgrid[0:h,0:w]; d = np.hypot((x/w-.5)*1.05,(y/h-.5)*.72)/.66; c = c*(1-o['vignette']*np.clip(d,0,1.2)**2.6)[...,None]
    v = film(c); l = (v@np.array([.3,.59,.11],'f4'))[...,None]; v = v*(np.array(o['cool'],'f4')*(1-l)+np.array(o['light'],'f4')*l); v = np.clip(v,0,1); v = np.where(v < .42,.42*(v/.42)**o['contrast'],1-.58*((1-v)/.58)**(1+(o['contrast']-1)*.6)); l = (v@np.array([.3,.59,.11],'f4'))[...,None]; v = l+(v-l)*o['sat']
    v = np.clip(v@BACK.T if o.get('back') else v,0,1)+o['lift']
    r = np.random.default_rng(1000+int(frame)); g = soft(r.standard_normal((h,w,1)).astype('f4'),.62*h/804); g = g/g.std(); v = v+g*o['grain']*(.35+.65*np.sqrt(np.clip(4*l*(1-l),0,1))); return np.clip(v,0,1)
def save(v, path, bars=True):
    h, w = v.shape[:2]
    if bars and h < w*9/16-1: H = round(w*9/16); q = np.zeros((H,w,3),'f4'); t = (H-h)//2; q[t:t+h] = v; v = q
    b = oiio.ImageBuf(oiio.ImageSpec(v.shape[1],v.shape[0],3,'uint8')); b.set_pixels(oiio.ROI(),(v*255+.5).astype('u1')); b.specmod().attribute('CompressionQuality',94) if hasattr(b,'specmod') else None; assert b.write(path), b.geterror()
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--')+1:]; c, z = read(a[0]); o = json.loads(a[2]) if len(a) > 2 else {}; save(grade(c,z,o,a[3] if len(a) > 3 else 0),a[1]); print('GRADED',c.shape,'light',np.percentile(c,(1,25,50,75,99)).round(3),'far',np.percentile(z,(1,50,99)).round())
