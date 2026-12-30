"""The one shot of chapter 4 (src/soldier/story/last-shot.js), laid together from real recordings: the crack of a rifle and
what the woods gave back of it, a heavy report for the blow under it, its roll over water and hills, birds that go up, and
what is left in the ears. Whose they are: shot/CREDITS.md. By itself it stands at -1.3 dB true peak: nothing else is heard
while it is loud, and so nothing can push it over.

usage: PYTHON -I tools/soldier/shot.py [folder for a WAV of it too]
writes data/music/phat-sung-<hash>.bin, a FLAC (nothing is heard before the crack, as there would be with a lossy one), and
prints its name, which last-shot.js has. PYTHON has numpy and scipy; ffmpeg reads and writes."""
import sys, subprocess, hashlib
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
HERE = Path(__file__).resolve().parent; OUT = HERE.parents[1]/'data/music'; R = 48000; LONG = 6.4; PEAK = -1.3
rng = np.random.default_rng(27); gain = lambda db: 10**(db/20)
def load(name): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(HERE/'shot'/(name+'.flac')),'-ac','2','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').reshape(-1,2).astype(float)
def cut(a, lo=0, hi=0, order=2):
    if lo: a = sosfilt(butter(order,lo,'high',fs=R,output='sos'),a,axis=0)
    if hi: a = sosfilt(butter(order,hi,'low',fs=R,output='sos'),a,axis=0)
    return a
def fade(a, into, out): a = a.copy(); i, o = int(into*R)+1, int(out*R)+1; a[:i] *= np.linspace(0,1,i)[:,None]; a[-o:] *= (np.cos(np.linspace(0,np.pi,o))[:,None]+1)/2; return a
def slower(a, k): n = int(len(a)*k); t = np.linspace(0,len(a)-1,n); return np.stack([np.interp(t,np.arange(len(a)),a[:,c]) for c in (0,1)],1)
def beside(a, x): m = a.mean(1); return np.stack([m*np.cos((x+1)*np.pi/4),m*np.sin((x+1)*np.pi/4)],1)*2**.5
def level(a, db): return a*gain(db)/np.abs(a).max()
def true_peak(a): return 20*np.log10(np.abs(resample_poly(a,4,1,axis=0)).max())
film = np.zeros((int(LONG*R),2))
def put(a, at): i = int(at*R); m = min(len(a),len(film)-i); film[i:i+m] += a[:m]

# ---- the shot itself, dense for a third of a second -------------------------------------
crack, boom, echo, roll, wings = map(load,('crack','boom','echo','roll','wings'))
blow = np.zeros((int(.75*R),2)); t = np.arange(len(blow))/R
def on(a, at=0.): i = int(at*R); m = min(len(a),len(blow)-i); blow[i:i+m] += a[:m]
on(level(fade(crack,.0002,.06),4)); on(level(fade(slower(crack,1.7),.0004,.08),-1),.004)             # the crack, and once more lower
on(level(cut(fade(boom,.0005,.30),0,5200),5),.002); on(level(cut(fade(slower(boom,1.9),.002,.35),0,900),3),.006)   # the report under it
sub = np.sin(2*np.pi*np.cumsum(34+58*np.exp(-t/.07))/R)*np.exp(-t/.17)*(1-np.exp(-t/.003)); on(np.outer(sub,[1,1])*gain(1),.004)   # the blow in the chest
blow = np.tanh(blow*3.2)*np.interp(t,[0,.28,.48,.75],[1,.94,.38,0])[:,None]
put(blow,0)
# ---- what comes back: the woods at once, the hills on both sides, and the far shore ------
back = fade(echo,.02,.5); wide = cut(back,120,0)
put(level(wide*[1.,.55],-11),.20); put(level(cut(slower(back,1.12),90,3600)*[.45,1.],-15),.62); put(level(cut(slower(back,1.3),70,1700)*[1.,.5],-20),1.35)
put(level(cut(fade(roll,.05,1.2),45,1500),-13),.16); put(level(cut(slower(fade(roll,.3,1.2),1.35),40,480),-21),.95)
# ---- birds, from the ground and away over him ----------------------------------------------
for at,x,k,db in ((.46,-.55,1.,-21),(.60,.35,1.12,-24),(.83,.75,.92,-25),(1.22,-.8,1.2,-29),(1.55,.1,1.05,-33)): put(level(cut(beside(slower(wings,k),x),260,7000 if db > -26 else 3800),db),at)
# ---- the ears: thin, one a hair higher than the other --------------------------------------
t = np.arange(len(film))/R; hum = np.interp(t,[0,.05,.5,2.4,5.2,LONG],[0,.2,1,.62,.10,0])
film += np.stack([np.sin(2*np.pi*4180*t)+.35*np.sin(2*np.pi*6270*t),np.sin(2*np.pi*4193*t+1)+.35*np.sin(2*np.pi*6262*t)],1)*hum[:,None]*gain(-41)
film = fade(film,.0001,1.2)

film *= gain(PEAK-true_peak(film)); film = np.clip(film,-gain(PEAK),gain(PEAK))
raw = np.round(film*32767+rng.uniform(-.5,.5,film.shape)).astype('<i2').tobytes()
flac = subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(R),'-ac','2','-i','-','-c:a','flac','-compression_level','12','-bitexact','-f','flac','-'],input=raw,capture_output=True,check=True).stdout
name = 'phat-sung-%s.bin'%hashlib.sha256(flac).hexdigest()[:10]
for old in OUT.glob('phat-sung-*.bin'): old.unlink()
(OUT/name).write_bytes(flac)
if len(sys.argv) > 1: subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(R),'-ac','2','-i','-',sys.argv[1]+'/phat-sung.wav'],input=raw,check=True)
# ---- measured: BS.1770, over 0.4 s and over 0.1 s ------------------------------------------
def weigh(a):
    from scipy.signal import lfilter
    a = lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],a,axis=0); return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],a,axis=0)
w = (weigh(film)**2).sum(1); c = np.concatenate([[0],np.cumsum(w)]); lufs = lambda a, b: -.691+10*np.log10((c[int(b*R)]-c[int(a*R)])/((b-a)*R)+1e-12)
print(name,len(flac)//1024,'KB; true peak %.2f dB; LUFS 0-0.1 s %.1f, 0-0.4 s %.1f;'%(true_peak(film),lufs(0,.1),lufs(0,.4)),'then by the half second',' '.join('%.0f'%lufs(k/2,k/2+.5) for k in range(int(LONG*2))))
