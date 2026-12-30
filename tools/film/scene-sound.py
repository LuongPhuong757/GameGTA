"""The sound of the scenes at the end of chapter 1, as the page is to play it: Vy's line, a quiet end of the music, one
noise of the place. All made here but the voice and the music. 48000, stereo.
usage: python tools/film/scene-sound.py RAW_VOICES MUSIC.wav OUT_DIR   → truck.wav, family.wav, times.json"""
import sys, json, subprocess, numpy as np, soundfile as sf
RAW, MUSIC, OUT = sys.argv[1:4]; R = 48000; rng = np.random.default_rng(5); gain = lambda db: 10**(db/20)
# As tools/voices says it: (take, tempo, pitch in semitones).
SAID = dict(t1=('t1-2',.86,-.9),t2=('t2-1',.84,-1.1),w1=('w1-0',.95,-.2),s1=('s1-2',.93,-.7),s2=('s2-1',.86,-1.),s3=('s3-0',.82,-1.1))
# When each is said, in seconds of the whole; the scenes, from when to when.
PLAN = dict(
  truck=dict(long=13.6,scenes=[('chairs',1.3,12.4)],said=[('t1',5.0),('t2',8.9)],music=[(1.73,3.3,1.2,8.)]),
  family=dict(long=18.3,scenes=[('supper',1.2,5.8),('door',6.15,17.1)],said=[('w1',1.65),('s1',6.55),('s2',10.95),('s3',14.2)],music=[(1.73,1.5,1.2,4.9),(12.37,6.6,.3,9.)],out=15.4))
def band(a, lo=0, hi=R/2):
    f = np.fft.rfftfreq(len(a),1/R)+1e-9; g = (1/(1+(lo/f)**4) if lo else np.ones(len(f)))*(1/(1+(f/hi)**4) if hi < R/2 else 1); return np.fft.irfft(np.fft.rfft(a,axis=0)*(g[:,None] if a.ndim > 1 else g),len(a),axis=0)
def voice(k):
    take, tempo, pitch = SAID[k]; q = 2**(pitch/12); b = subprocess.run(['ffmpeg','-v','error','-i',f'{RAW}/{take}.flac','-af',f'asetrate={round(R*q)},aresample={R},atempo={tempo/q:.4f},highpass=f=75','-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout; return np.frombuffer(b,'<f4').astype(float)
def room(a, long=.45, much=.09, hi=3200):
    n = int(long*R); r = band(rng.standard_normal((n,2))*np.exp(-np.arange(n)/R*6.9/long)[:,None],180,hi); r /= np.sqrt((r**2).sum(0)); L = len(a)+n; d = np.fft.rfft(np.r_[a,np.zeros(n)]); w = np.fft.irfft(d[:,None]*np.fft.rfft(np.r_[r,np.zeros((len(a),2))],axis=0),L,axis=0); w[:len(a)] = w[:len(a)]*much+a[:,None]; w[len(a):] *= much; return w
def lay(bus, a, at, g=1.): a = a if a.ndim > 1 else np.repeat(a[:,None],2,1); i = int(at*R); n = min(len(a),len(bus)-i); bus[i:i+n] += a[:n]*g
def rms(a): return np.sqrt((a**2).mean())
def tick(k):  # an old wall clock, to and fro
    n = int(.09*R); t = np.arange(n)/R; f = 1 if k%2 else .84; return (np.sin(2*np.pi*2350*f*t)*np.exp(-t/.006)+.6*np.sin(2*np.pi*940*f*t)*np.exp(-t/.014)+.5*band(rng.standard_normal(n),1500,7000)*np.exp(-t/.0018))
def clink(f):  # china
    n = int(.5*R); t = np.arange(n)/R; return sum(g*np.sin(2*np.pi*f*m*t+p)*np.exp(-t/d) for m,g,d,p in ((1,1,.085,0),(2.32,.5,.05,1),(3.87,.35,.03,2),(5.9,.2,.015,0)))
def thud(): n = int(.5*R); t = np.arange(n)/R; return np.sin(2*np.pi*(58+30*np.exp(-t/.03))*t)*np.exp(-t/.09)+.8*band(rng.standard_normal(n),120,900)*np.exp(-t/.035)
m, _ = sf.read(MUSIC); times = {}
for name,p in PLAN.items():
    N = int(p['long']*R); T = np.arange(N)/R; say, noise, score = np.zeros((N,2)), np.zeros((N,2)), np.zeros((N,2)); ease = lambda a, b: np.clip((T-a)/(b-a),0,1); told = []
    for k,at in p['said']: v = voice(k); a = room(v); lay(say,a*gain(-17.2)/(rms(v[np.abs(v) > .02])*1.0),at); told.append([k,at,round(at+len(v)/R,2)])
    busy = np.convolve(np.clip(sum(((T > a-.2)&(T < b+.25))*1. for _,a,b in told),0,1),np.ones(R//4)/(R//4),'same')
    for start,at,into,keep in p['music']:   # one phrase of it, dying away by itself
        i = int((at-1.)*R); a = m[int((start-1.)*R):int((start+keep)*R)].copy(); n = len(a); t = np.arange(n)/R; a *= (np.clip(t/into,0,1)*np.clip((n/R-t)/2.2,0,1))[:,None]; lay(score,a,(at-1.))
    score *= (gain(-9.5)*(1-busy)+gain(-14.5)*busy)[:,None]
    if name == 'truck':
        # The car: its doors, and it drives off.
        lay(noise,room(thud(),.7,.5,1800),.75,.16); lay(noise,room(thud(),.7,.5,1800),1.15,.11); go = ease(1.7,5.2); f0 = 27*(1+.9*np.sin(np.pi*np.clip((T-1.9)/2.6,0,1))**1.2+.25*go); ph = 2*np.pi*np.cumsum(f0)/R; e = sum(np.sin(ph*h+h)/h**.75 for h in range(1,9))*(1+.25*np.sin(ph/2)); r = band(rng.standard_normal(N),60,700); mix = e*.55+r/r.std()*.5; near = band(mix,30,1500); far = band(mix,30,190); g = np.clip(T/.5,0,1)*(1-ease(2.4,6.2))**1.7; noise += ((near*(1-go)+far*go)*g*.030)[:,None]*np.stack([1-.3*go,1+.0*go],1)
        clock = [(4.4+.5*k,.0095*min(1,(k+1)/4)) for k in range(int((12.3-4.4)/.5)+1)]
    else:
        for at,f,g in ((1.32,2280,.020),(1.62,2950,.012),(3.05,2510,.016),(4.42,2230,.018),(4.60,3100,.010),(5.35,2650,.014)): lay(noise,room(clink(f),.4,.35,6000),at,g)
        clock = [(6.4+.5*k,.0105) for k in range(60) if 6.4+.5*k < p['out']]   # it stops with the lamp
        a = band(rng.standard_normal(int(.5*R)),250,2600)*np.exp(-np.arange(int(.5*R))/R/.07)*np.clip(np.arange(int(.5*R))/R/.03,0,1); lay(noise,a,p['out']-.03,.022)
    for k,(at,g) in enumerate(clock): lay(noise,room(tick(k),.35,.30,5000),at,g*4.2)
    air = band(rng.standard_normal((N,2)),90,380); air /= air.std(); inside = sum(np.clip((T-a)/.6,0,1)*np.clip((b-T)/.8,0,1) for _,a,b in p['scenes']); noise += air*(inside*(.0026+.0012*np.sin(T*.8)))[:,None]
    all_ = say+score+noise; over = np.abs(all_) > .7; all_[over] = np.sign(all_[over])*(.7+.18*np.tanh((np.abs(all_[over])-.7)/.18)); all_ *= (np.clip((p['long']-T)/.5,0,1))[:,None]; sf.write(f'{OUT}/{name}.wav',all_,R,subtype='PCM_16'); sf.write(f'{OUT}/{name}-loi.wav',say,R); sf.write(f'{OUT}/{name}-nhac.wav',score,R); sf.write(f'{OUT}/{name}-tieng.wav',noise,R); times[name] = dict(p,said=told)
json.dump(times,open(f'{OUT}/times.json','w')); print(json.dumps(times))
