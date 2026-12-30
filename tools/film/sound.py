"""The sound of the draft: the music cut to the pictures, the lines whose voices exist already, and a few plain noises made here.
Music and all the rest are also written apart, so that another music can be laid under the same pictures.
usage: BLENDER_PYTHON tools/film/sound.py UPRISING.wav VOICES_DIR OUT_DIR    (all wav, 48000)"""
import sys, wave, numpy as np
R = 48000; music, voices, out = sys.argv[1:4]
CUTS = dict(san=0.,vy=7.,lam=11.5,don=16.,cua=22.,toi=28.); END = 33.; LONG = 34.   # a second of black, for the last note
# Line, when, and how it is heard: by him who tells, on a telephone, from the loudspeakers of a city.
LINES = [('ten',1.2,'near'),('viec',5.0,'near'),('so',10.3,'phone'),('chua',13.0,'phone'),('dung',17.7,'square'),('sau',24.0,'near'),('khong',29.4,'dark')]
KNOCKS = [(22.97,.8),(23.20,1.),(23.43,.9),(23.63,1.)]
def load(p): w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768; return a.reshape(-1,w.getnchannels())
def save(p, a): w = wave.open(p,'w'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes()); w.close()
def band(a, lo=0, hi=R/2, soft=.35):
    f = np.fft.rfftfreq(len(a),1/R)+1e-9; g = np.ones(len(f)); g = g*(1/(1+(lo/f)**4) if lo else 1)*(1/(1+(f/hi)**4) if hi < R/2 else 1); return np.fft.irfft(np.fft.rfft(a,axis=0)*(g[:,None] if a.ndim > 1 else g),len(a),axis=0)
def loud(a): b = band(a,80); b = b if b.ndim > 1 else b[:,None]; h = R//10; q = (b[:len(b)//h*h].reshape(-1,h,b.shape[1])**2).mean(1).sum(1); q = q[q > q.max()*.01]; return -.69+10*np.log10(q.mean()+1e-12)   # near enough to LUFS
gain = lambda db: 10**(db/20); T = np.arange(int(LONG*R))/R; rng = np.random.default_rng(7)
def lay(bus, a, at_, g=1.):
    a = a if a.ndim > 1 else np.repeat(a[:,None],2,1); i = int(at_*R); n = min(len(a),len(bus)-i); bus[i:i+n] += a[:n]*g
def room(a, long=1.6, much=.25, hi=3500, late=.03):  # what a place gives back
    n = int(long*R); r = rng.standard_normal((n,2))*np.exp(-np.arange(n)/R*6.9/long)[:,None]; r = band(r,150,hi); r = r/np.sqrt((r**2).sum(0)); L = len(a)+n+int(late*R); d = np.fft.rfft(np.concatenate([a,np.zeros(L-len(a))])); o = np.zeros((L,2)); o[:len(a)] += a[:,None]
    w = np.fft.irfft(d[:,None]*np.fft.rfft(np.concatenate([r,np.zeros((L-n,2))]),axis=0),L,axis=0); o += np.roll(w,int(late*R),axis=0)*much; return o
# ---- the lines
say = np.zeros((len(T),2)); busy = np.zeros(len(T))
for name,at_,how in LINES:
    a = load(f'{voices}/{name}.wav').mean(1)
    if how == 'phone': a = np.tanh(band(a,420,3100)*4)/4
    a = room(a,2.2,.55,2600,.09) if how == 'square' else room(a,1.2,.22,2500) if how == 'dark' else room(a,.5,.07) if how == 'near' else np.repeat(a[:,None],2,1); a = a*gain((-17.5 if how == 'phone' else -16.)-loud(a[:int(len(load(f'{voices}/{name}.wav')))])); lay(say,a,at_); i = int((at_-.25)*R); busy[i:i+int((len(load(f'{voices}/{name}.wav'))/R+.45)*R)] = 1
# ---- the noises
noise = np.zeros((len(T),2)); air = band(rng.standard_normal((len(T),2)),120,520); air /= air.std(); gust = .6+.4*np.sin(T*.9+1)*np.sin(T*.37); within = lambda a, b, s=.4: np.clip((T-a)/s,0,1)*np.clip((b-T)/s,0,1)
noise += air*(gust*(within(-1,7,.3)*.007+within(21.9,28,.3)*.012))[:,None]
def knock(): n = int(.35*R); t = np.arange(n)/R; j = lambda f: f*rng.uniform(.97,1.03); b = sum(q*np.sin(2*np.pi*j(f)*t)*np.exp(-t/d) for f,q,d in ((118,.9,.050),(205,1.,.038),(338,.6,.026),(560,.35,.016),(910,.18,.009))); return b+band(rng.standard_normal(n),600,3800)*np.exp(-t/.004)*.7
for at_,v in KNOCKS: lay(noise,room(knock(),1.8,.35,2200,.04),at_,.20*v)
hum = np.sin(2*np.pi*100*T)*.5+np.sin(2*np.pi*200*T)*.3; noise += (hum*within(7,11.5,.15)*.0035)[:,None]
idle = band(rng.standard_normal((len(T),2)),32,140); idle /= idle.std(); noise += idle*((.75+.25*np.sin(2*np.pi*12.5*T))*within(28,33.1,.12)*.022)[:,None]
# ---- the music: its quiet beginning; its held breath, and what breaks out of it on the cut to the streets; almost nothing at the door; its end
m = load(music); score = np.zeros((len(T),2)); smooth = lambda x: np.clip(x,0,1)**.5
def piece(a, b, start, into=.5, outof=.5, db=0.): t = T; w = smooth((t-a)/into)*smooth((b-t)/outof)*(t >= a)*(t <= b)*gain(db); i = np.clip(((t-a+start)*R).astype(int),0,len(m)-1); score[:] += m[i]*w[:,None]
HIT = float(sys.argv[4]) if len(sys.argv) > 4 else 127.0; LAST = float(sys.argv[5]) if len(sys.argv) > 5 else 192.0
piece(0,10.9,.7,.4,1.0,5.); piece(10.0,22.9,HIT-6.0,.9,.9,1.); piece(21.9,28.05,21.5,1.0,.10,0.); piece(28.0,LONG,LAST,.02,1.2,0.)
k = np.ones(R//5)/(R//5); duck = np.convolve(busy,k,'same'); room_ = np.where(T < 16,-25.,np.where(T < 22,-26.,np.where(T < 28,-26.5,-26.)))   # under a voice; free of one it may rise
free = np.interp(T,[0,10,16,16.1,21.8,22.4,28,28.05,34],[-23,-24,-24,-17.5,-17.5,-28,-28,-17,-17])
h = R//10; env = np.sqrt(np.convolve((score**2).sum(1),np.ones(R)/R,'same'))+1e-5; now = 20*np.log10(env); want = free*(1-duck)+room_*duck; score *= gain(np.clip(want-now,-24,9))[:,None]
all_ = say+noise+score; top = np.abs(all_).max(); all_ = np.where(np.abs(all_) > .7,np.sign(all_)*(.7+.19*np.tanh((np.abs(all_)-.7)/.19)),all_)
save(out+'/nhac.wav',score); save(out+'/loi-va-tieng.wav',say+noise); save(out+'/ca.wav',all_)
for n,a,_ in LINES: i, j = int(a*R), int(a*R)+len(load(f'{voices}/{n}.wav')); print(n,'at %.1f'%a,'voice %.1f'%loud(say[i:j]),'music under it %.1f'%loud(score[i:j]))
print('top before the limit %.2f, after %.2f'%(top,np.abs(all_).max()))
