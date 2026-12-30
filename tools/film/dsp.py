"""Small things the film's sound is made with: loudness, filters, places. All 48000 Hz, float, (samples, channels)."""
import subprocess, numpy as np
from functools import lru_cache
from scipy.signal import butter, sosfilt, sosfiltfilt, lfilter, oaconvolve, resample_poly
R = 48000
gain = lambda db: 10**(np.asarray(db)/20)
frames = lambda s: int(round(s*R))
two = lambda a: a if a.ndim > 1 else np.repeat(a[:,None],2,1)
one = lambda a: a if a.ndim == 1 else a.mean(1)

def load(path, start=0., length=None):
    cut = ['-ss',str(start)] if start else []
    cut += ['-t',str(length)] if length else []
    meta = subprocess.run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=channels','-of','csv=p=0',str(path)],capture_output=True,text=True).stdout.strip().strip(',')
    n = 1 if meta == '1' else 2
    raw = subprocess.run(['ffmpeg','-v','error',*cut,'-i',str(path),'-vn','-ac',str(n),'-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout
    a = np.frombuffer(raw,'<f4').astype(float).reshape(-1,n)
    return a[:,0] if n == 1 else a
def save(path, a, codec=None):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*(codec or ['-c:a','pcm_s24le']),str(path)],input=two(a).astype('<f4').tobytes(),check=True)

def cut(a, lo=0, hi=0, order=2):
    if lo: a = sosfilt(butter(order,lo,'high',fs=R,output='sos'),a,axis=0)
    if hi and hi < R*.49: a = sosfilt(butter(order,hi,'low',fs=R,output='sos'),a,axis=0)
    return a
def bell(a, hz, q, db):  # one band up or down
    A, w = 10**(db/40), 2*np.pi*hz/R; al = np.sin(w)/2/q
    return lfilter([1+al*A,-2*np.cos(w),1-al*A],[1+al/A,-2*np.cos(w),1-al/A],a,axis=0)*1.

# BS.1770: the weighting, the momentary loudness each tenth of a second, and the gated whole.
def weigh(a):
    a = lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],two(a) if a.ndim > 1 else a[:,None],axis=0)
    return lfilter([1.,-2.,1.],[1,-1.99004745483398,.99007225036621],a,axis=0)
def moments(a, window=.4, step=.1):
    p = (weigh(a)**2).sum(1)*(2 if a.ndim == 1 else 1); c = np.concatenate([[0],np.cumsum(p)]); w, h = frames(window), frames(step)
    if len(p) < w: c = np.concatenate([c,np.full(w-len(p),c[-1])])
    i = np.arange(0,len(c)-w,h); i = i if len(i) else np.array([0])
    return -.691+10*np.log10((c[np.minimum(i+w,len(c)-1)]-c[i])/w+1e-12)
def loudness(a):
    m = moments(a); p = 10**(m/10); on = m > -70
    if not on.any(): return -99.
    on &= m > 10*np.log10(p[on].mean())-10
    return float(10*np.log10(p[on].mean()))
def true_peak(a):
    a = two(a); top = 0.
    for i in range(0,len(a),R*10): top = max(top,np.abs(resample_poly(a[i:i+R*10+64],4,1,axis=0)).max())
    return float(20*np.log10(top+1e-9))

ramp = lambda x: (lambda c: c*c*(3-2*c))(np.clip(x,0,1))
def fade(a, into=.01, out=.01):
    a = np.array(a); n, m = min(frames(into),len(a)), min(frames(out),len(a)); s = (slice(None),None) if a.ndim > 1 else slice(None)
    if n: a[:n] *= ramp(np.arange(n)/n)[s]
    if m: a[-m:] *= ramp(np.arange(m)/m)[::-1][s]
    return a
def spun(a, length, join=.8):  # as long as wanted, its end run into its start
    n, j = frames(length), min(frames(join),len(a)//3)
    if len(a) >= n: return a[:n]
    up = np.sqrt(ramp(np.arange(j)/j)); up = up[:,None] if a.ndim > 1 else up; out = np.array(a)
    while len(out) < n: out = np.concatenate([out[:-j],out[-j:]*up[::-1]+a[:j]*up,a[j:]])
    return out[:n]
def faster(a, rate):  # like a tape: higher and shorter, or lower and longer
    if rate == 1: return a
    x = np.arange(0,len(a)-1,rate)
    return np.interp(x,np.arange(len(a)),a) if a.ndim == 1 else np.stack([np.interp(x,np.arange(len(a)),a[:,k]) for k in range(a.shape[1])],1)

# What a place gives back: (seconds until it is gone, first and last pitch let through, first answers [when, how much, side]).
PLACES = dict(
    booth=(.16,250,4200,[(.004,.25,-.5),(.007,.2,.6)]),
    room=(.45,160,5200,[(.007,.35,-.6),(.013,.3,.5),(.021,.2,-.2)]),
    porch=(.9,140,4200,[(.006,.5,.5),(.011,.35,-.3),(.062,.22,-.8),(.105,.14,.7)]),
    roof=(.9,200,2600,[(.021,.10,-.7),(.33,.05,.8)]),
    street=(1.9,150,3200,[(.035,.3,-.8),(.058,.28,.8),(.121,.2,-.5),(.19,.16,.6),(.31,.1,-.9)]),
    town=(3.2,130,1900,[(.12,.3,-.8),(.23,.3,.8),(.41,.25,-.4),(.66,.18,.6),(.98,.12,-.8)]),
    car=(.07,120,3000,[(.002,.4,-.4),(.004,.35,.5)]),
    dark=(3.6,110,2400,[(.05,.12,-.5),(.09,.1,.5)]))
@lru_cache(None)
def place(name):
    long, lo, hi, first = PLACES[name]; rng = np.random.default_rng(sum(map(ord,name))); n = frames(long*1.15); t = np.arange(n)/R
    r = cut(rng.standard_normal((n,2))*np.exp(-6.91*t/long)[:,None],lo,hi)
    # the high end dies sooner
    d = cut(rng.standard_normal((n,2))*np.exp(-6.91*t/long*1.9)[:,None],hi*.5,hi*2); r += d*.7
    r *= (1-np.exp(-t/max(.004,first[0][0])))[:,None]; r /= np.sqrt((r**2).sum(0))
    for at, much, side in first:
        i = frames(at)
        if i < n: r[i] += much*np.array([1-max(0,side),1+min(0,side)])
    return cut(r,lo*.7)
def in_place(a, name): return oaconvolve(two(a),place(name),axes=0)

def limit(a, top=-1.5, hold=.006, back=.09, step=32):
    """No sample, nor what lies between two of them, over `top` dB: the gain goes down just before, and slowly back."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    n = len(a); m = n//step+1; most = np.zeros(m); ceiling = gain(top)
    for i in range(0,n,R*10):  # the greatest of each small step, looked at four times as finely
        up = np.abs(resample_poly(a[i:i+R*10],4,1,axis=0)).max(1); k = np.arange(len(up))//(4*step); np.maximum.at(most,i//step+k,up)
    need = np.minimum(1,ceiling/np.maximum(most,1e-9))
    if need.min() >= 1: return a, 0.
    w = max(1,int(hold*R/step)); g = minimum_filter1d(need,2*w+1); k = np.exp(-step/(back*R)); last = 1.
    for j in range(m): last = min(g[j],1-(1-last)*k); g[j] = last
    g = uniform_filter1d(g,w); return a*np.interp(np.arange(n),(np.arange(m)+.5)*step,g)[:,None], float(20*np.log10(need.min()))
