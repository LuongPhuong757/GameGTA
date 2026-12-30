"""Noises for the film that are made, not recorded. Each gives a mono or stereo signal at 48000 Hz whose first
sound is at its beginning; how loud, how far and where is said in the cue sheet. The same every time."""
import numpy as np
from dsp import R, frames, cut, bell, ramp, two, gain
rng = None
def begin(name): global rng; rng = np.random.default_rng(sum(ord(c)*(k+1) for k,c in enumerate(name)))
T = lambda s: np.arange(frames(s))/R
hiss = lambda n, *more: rng.standard_normal((n,*more) if more else n)
def put(b, a, at, g=1.):
    i = frames(at); n = min(len(a),len(b)-i)
    if n > 0: b[i:i+n] += a[:n]*g
def ringing_body(modes, long, scatter=.01):  # [hertz, how much, seconds until a third is left]
    t = T(long); return sum(g*np.sin(2*np.pi*f*(1+rng.uniform(-scatter,scatter))*t+rng.uniform(0,.5))*np.exp(-t/d) for f,g,d in modes)
def slow(n, hz, lo=0., hi=1.):  # a value that wanders
    k = int(n/R*hz)+4; p = rng.uniform(lo,hi,k); x = np.arange(n)/R*hz; i = x.astype(int); u = ramp(x-i); return p[i]*(1-u)+p[i+1]*u

def knock(hard=1.):  # one knuckle on a heavy wooden door
    b = np.zeros(frames(.5)); t = T(.5)
    b += ringing_body([(104,.75,.060),(171,1.,.046),(262,.72,.034),(398,.42,.022),(612,.26,.014),(905,.16,.009),(1480,.09,.005)],.5)
    b[:frames(.03)] += cut(hiss(frames(.03)),900,5200)*np.exp(-T(.03)/.0028)*.55*hard
    put(b,ringing_body([(171,.35,.03),(398,.2,.015)],.2),.0045,.6)
    return b*(1-np.exp(-t/.0006))
def chalk(long=.34):  # one stroke of chalk on wood: it sets, drags, is taken away
    n = frames(long); t = T(long); push = ramp(t/.035)*ramp((long-t)/.07)*(.75+.25*slow(n,28)); rate = 210+120*np.sin(np.pi*t/long)
    grain = np.zeros(n); at = 0.
    while at < long-.002: i = frames(at); grain[i:i+3] += rng.uniform(.4,1.); at += rng.exponential(1/rate[min(i,n-1)])
    dry = cut(grain,1500)+.24*cut(hiss(n),2200,9000)
    for f,q,d in ((2700,3,6),(4300,4,7),(6400,3,4)): dry = bell(dry,f,q,d)
    wood = cut(grain,140,900); wood = bell(bell(wood,235,4,9),480,5,7)
    out = np.concatenate([(dry*.55+wood*1.2)*push,np.zeros(frames(.12))]); put(out,ringing_body([(240,.5,.018),(505,.4,.012),(1650,.25,.004)],.1),0,.5); return out
def laid_metal():  # something of steel, heavy for its size, set down on asphalt: side, then grip, then still
    b = np.zeros(frames(.9)); steel = [(742,.55,.030),(1310,.7,.026),(2140,.6,.034),(3080,.45,.022),(4470,.34,.018),(6200,.18,.011)]; low = [(118,.8,.022),(236,.7,.018),(410,.4,.012)]
    for at,g,p in ((0,.62,1.04),(.071,1.,1.),(.104,.34,1.1)):
        put(b,ringing_body([(f*p,q,d) for f,q,d in steel],.3,.004),at,g*.55); put(b,ringing_body(low,.2),at,g*.8); put(b,cut(hiss(frames(.02)),1800,8000)*np.exp(-T(.02)/.003),at,g*.35)
    grit = cut(hiss(frames(.16)),1400,6500)*slow(frames(.16),60)**2*ramp(T(.16)/.05)*ramp((.16-T(.16))/.08); put(b,grit,.085,.16); return b
def ringing(long=4.):  # what the ears do after it
    n = frames(long); t = T(long); a = np.stack([sum(g*np.sin(2*np.pi*f*t+p) for f,g,p in ((3420,1.,0),(3427,.55,1.+k),(5130,.28,2.),(6815,.12,k))) for k in (0,1)],1); wave = .86+.14*np.sin(2*np.pi*.7*t)
    shut = cut(hiss(n,2),40,210)*3.*np.exp(-t/1.6)[:,None]; return (a*.5*wave[:,None]*ramp(t/.05)[:,None]+shut*.35)
def rifle():  # one shot, out of doors, at night, from the side where he is not looking
    n = frames(2.6); b = np.zeros((n,2)); t = T(2.6)
    crack = cut(hiss(frames(.05)),1500)*np.exp(-T(.05)/.0045); body = cut(hiss(frames(.5)),50,3200)*np.exp(-T(.5)/.085); low = np.sin(2*np.pi*(46*t[:frames(.5)]+22*(1-np.exp(-t[:frames(.5)]/.03))*.35))*np.exp(-T(.5)/.10)
    for k in (0,1): put(b[:,k],crack,0,1.1); put(b[:,k],np.tanh(body*1.4),.001,.95); put(b[:,k],low,.002,1.25)
    for at,g,s,hi in ((.082,.30,-.7,2600),(.171,.26,.8,2200),(.305,.20,-.9,1700),(.52,.13,.5,1300)):
        e = cut(np.tanh(cut(hiss(frames(.4)),70,hi)*np.exp(-T(.4)/.05)*1.4),60,hi); put(b[:,0],e,at,g*(1-max(0,s))); put(b[:,1],e,at,g*(1+min(0,s)))
    tail = cut(hiss(n,2),80,900)*(np.exp(-t/.62)*ramp(t/.05))[:,None]; return np.tanh((b+tail*.16)*2.6)
def siren(long=20., rise=5.5):  # an old motor siren on a roof: it winds up, howls, sinks a little, howls again
    n = frames(long); t = T(long); speed = 1-np.exp(-np.maximum(0,t)/rise*2.2); speed = speed*(.93+.07*np.cos(2*np.pi*(t-rise)/7.5)); f = 415*speed+4
    a = np.zeros(n)
    for ratio,g in ((1.,1.),(1.2,.85)):
        ph = 2*np.pi*np.cumsum(f*ratio)/R; a += g*sum(np.sin(ph*k+k*.4)/k**1.25 for k in range(1,9))
    a = np.tanh(a*.6)+.05*cut(hiss(n),300,2400)*speed; return cut(a,180,2600)*ramp(speed*1.6)*(.78+.22*slow(n,.5))
def duck():  # a rubber toy let go of underfoot of the wind: half a squeak, and air
    long = .42; t = T(long); f = 760+330*np.sin(np.pi*np.minimum(1,t/.30))**1.5; ph = 2*np.pi*np.cumsum(f)/R
    a = np.tanh(sum(np.sin(ph*k)/k for k in range(1,7))*1.2)*ramp(t/.03)*ramp((.30-t)/.12); a = bell(cut(a,500,6500),2300,2,8); return a+cut(hiss(len(t)),1800,7000)*ramp(t/.05)*ramp((long-t)/.2)*.13
def wheels(long=8., joints=.42):  # small hard wheels over paving stones
    n = frames(long); b = cut(hiss(n),90,1400)*(.35+.4*slow(n,9)); b += cut(hiss(n),1500,5200)*.12*slow(n,16)
    at = .1
    while at < long-.2:
        for d,g in ((0,1.),(.052,.8)): put(b,cut(hiss(frames(.05)),220,3400)*np.exp(-T(.05)/.007)+ringing_body([(310,.8,.012),(840,.5,.008)],.05),at+d,g*rng.uniform(1.1,1.9))
        at += joints*rng.uniform(.93,1.07)
    return b
def line_hum(long=6.):  # a telephone line that is open
    n = frames(long); t = T(long); b = .5*np.sin(2*np.pi*100*t)+.35*np.sin(2*np.pi*300*t+1)+.2*np.sin(2*np.pi*500*t); b = b*.25+cut(hiss(n),400,3200)*.5
    for _ in range(int(long*7)): put(b,cut(hiss(96),900,3400),rng.uniform(0,long-.01),rng.uniform(.6,2.4))
    return b
def relay():  # the switch that puts her on the air, and the lamp's small hum of coming on
    b = np.zeros(frames(.35))
    for at,g in ((0,1.),(.021,.45)): put(b,ringing_body([(1180,.6,.004),(2460,.7,.005),(4200,.4,.003)],.08),at,g); put(b,cut(hiss(frames(.012)),1500,9000)*np.exp(-T(.012)/.0018),at,g*.8); put(b,ringing_body([(150,.8,.012)],.1),at,g*.5)
    t = T(.35); return b+.035*np.sin(2*np.pi*100*t)*ramp(t/.1)*ramp((.35-t)/.15)
def pencil(strokes=((0,.30,.9),(.37,.44,1.),(.93,.16,.8),(1.19,.15,.85))):  # one numeral: across, down, and two short bars
    long = max(a+d for a,d,_ in strokes)+.12; b = np.zeros(frames(long))
    for at,d,g in strokes:
        n = frames(d); t = T(d); v = np.sin(np.pi*np.minimum(1,t/d))**.45; s = cut(hiss(n),1300,8200)*(.55+.45*slow(n,55))*v; s = bell(bell(s,3100,1.5,6),650,2,5); put(b,s,at,g*.6); put(b,ringing_body([(330,.5,.012),(870,.35,.007)],.06),at,g*.5)
    return b
def ribbon(long=8.):  # a strip of silk in the wind
    n = frames(long); b = np.zeros(n); at = 0.; w = slow(n,1.1,.25,1.)
    while at < long-.12:
        k = w[frames(at)]; m = frames(rng.uniform(.018,.05)); u = np.arange(m)/m; put(b,cut(hiss(m),500+500*k,6500)*np.sin(np.pi*u)**.7*(1-u*.4),at,k**1.6); at += rng.uniform(.045,.115)/(.45+k)
    return b
def papers(long=8.):  # sheets that skate and turn over in an empty street
    n = frames(long); b = np.zeros((n,2)); at = .1
    while at < long-.7:
        d = rng.uniform(.12,.55); m = frames(d); s = cut(hiss(m),900,8000)*slow(m,38)**2.2*np.sin(np.pi*np.arange(m)/m)**.6; s = bell(s,2400,1.2,5); p = rng.uniform(.1,.9); g = rng.uniform(.4,1.); put(b[:,0],s,at,g*(1-p)); put(b[:,1],s,at,g*p); at += rng.uniform(.25,1.2)
    return b
def idling(long=8., turns=690, deep=1., diesel=0.):  # an engine that stands and waits
    n = frames(long); t = T(long); fire = turns/60*2; ph = np.cumsum(fire*(1+.012*(slow(n,3)-.5)))/R; pulse = np.exp(-((ph%1))*7)*(1+.22*np.sin(np.pi*ph)+.12*slow(n,11)); b = cut(pulse-pulse.mean(),28,420)*1.4
    b = bell(bell(b,58*deep,3,8),118*deep,3,6); b += cut(hiss(n),60,300)*.10*(.5+pulse); b += cut(hiss(n),900,4200)*.018*(1+pulse*(1+6*diesel)); return b
def cars(long=8., many=9):  # a column of them, near and far, from side to side
    b = np.zeros((frames(long),2))
    for k in range(many):
        far = rng.uniform(.15,1.); a = idling(long,rng.uniform(610,860),rng.uniform(.8,1.3),float(k%4 == 0)); a = cut(a,0,3800*(1-far)+380); p = rng.uniform(.05,.95); g = (1-far*.8)*rng.uniform(.6,1.); b[:,0] += a*g*np.sqrt(1-p); b[:,1] += a*g*np.sqrt(p)
    return b
def pull_up(long=3.2):  # engines that come round the corner and stand
    n = frames(long); t = T(long); near = ramp(t/2.3); turns = 1500-780*ramp((t-1.2)/1.6); ph = np.cumsum(turns/60*2)/R; p = np.exp(-(ph%1)*5)-.2; b = cut(p,35,900)*near; b += cut(hiss(n),120,1500)*near*ramp((2.7-t)/1.)*.5; put(b,cut(hiss(frames(.5)),300,2600)*ramp(T(.5)/.1)*ramp((.5-T(.5))/.3),2.05,.35); return b
def sole(wet=1., weight=1.):  # a boot set down on wet asphalt: heel, sole, water let go
    b = np.zeros(frames(.5)); roll = rng.uniform(.07,.11)
    put(b,ringing_body([(72,.8,.03),(130,.7,.022),(245,.4,.014)],.2,.06),.0,weight); put(b,cut(hiss(frames(.04)),350,3800)*np.exp(-T(.04)/.008),.0,.5); put(b,ringing_body([(95,.4,.022),(190,.4,.014)],.15,.06),roll,.6*weight); put(b,cut(hiss(frames(.07)),500,4600)*np.exp(-T(.07)/.018),roll,.34)
    m = frames(.16); put(b,cut(hiss(m),1700,9000)*slow(m,90)**2*ramp(T(.16)/.02)*ramp((.16-T(.16))/.11),roll+.03,.5*wet); return b
def boots(long=5., men=5, pace=1.04, wet=1.):  # men who walk and are in no hurry; from in front of us, side to side
    b = np.zeros((frames(long),2))
    for k in range(men):
        p = (k+.5)/men; at = rng.uniform(0,pace*.5); beat = pace*.5*rng.uniform(.95,1.06)
        while at < long-.5: s = sole(wet,rng.uniform(.8,1.15)); g = rng.uniform(.7,1.); put(b[:,0],s,at,g*np.sqrt(1-p)); put(b[:,1],s,at,g*np.sqrt(p)); at += beat*rng.uniform(.97,1.03)
    return b
def many_feet(long=8., steps=11.):  # a crowd's soles on asphalt; `steps` each second
    b = np.zeros((frames(long),2)); at = 0.
    while at < long-.5: s = sole(.15,rng.uniform(.4,1.)); far = rng.uniform(0,1)**.7; s = cut(s,0,5200*(1-far)+700); p = rng.uniform(0,1); g = 1-.8*far; put(b[:,0],s,at,g*np.sqrt(1-p)); put(b[:,1],s,at,g*np.sqrt(p)); at += rng.exponential(1/steps)
    return b
def drips(long=8., each=2.2):  # what still falls from ledges after rain
    b = np.zeros((frames(long),2)); at = rng.uniform(0,.4)
    while at < long-.2: f = rng.uniform(900,2600); t = T(.12); s = np.sin(2*np.pi*(f*t+f*2.2*t*t))*np.exp(-t/.012)+cut(hiss(len(t)),2500,9000)*np.exp(-t/.004)*.3; p = rng.uniform(0,1); g = rng.uniform(.15,1.)**2; put(b[:,0],s,at,g*np.sqrt(1-p)); put(b[:,1],s,at,g*np.sqrt(p)); at += rng.exponential(1/each)
    return b
def flame(long=6.):  # a candle that is nearly put out, and not quite
    n = frames(long); b = cut(hiss(n),90,700)*slow(n,7)**3
    for _ in range(int(long*2)): put(b,cut(hiss(200),1500,6000)*np.exp(-np.arange(200)/60),rng.uniform(0,long-.05),rng.uniform(.1,.5))
    return b
def air(long=10., lo=90, hi=520, gust=.35):  # moving air, side from side a little different
    n = frames(long); a = cut(hiss(n,2),lo,hi,1)+cut(hiss(n),lo,hi,1)[:,None]*.6; w = .35+.65*slow(n,gust); return a*w[:,None]+cut(hiss(n,2),hi,hi*3,1)*(w**3)[:,None]*.35
def hush(long=8.):  # a house with nobody in it, heard through a door
    n = frames(long); t = T(long); return two(np.sin(2*np.pi*50*t)*.12+np.sin(2*np.pi*100*t+.6)*.05)+cut(hiss(n,2),40,260,1)*.8
def cup():  # a full mug set down on a wooden crate
    b = np.zeros(frames(.5))
    for at,g in ((0,1.),(.034,.4)): put(b,ringing_body([(188,.9,.020),(420,.6,.014),(1130,.35,.018),(2670,.30,.028),(4350,.16,.018)],.3),at,g); put(b,cut(hiss(frames(.02)),500,5000)*np.exp(-T(.02)/.003),at,.4*g)
    return b
def crust(long=.7):  # bread with a hard crust, broken: it gives, then many small breaks, then crumb pulled apart
    n = frames(long); b = np.zeros(n); t = T(long)
    for at in np.sort(np.concatenate([rng.normal(.10,.035,34),rng.uniform(.05,long*.62,46)])):
        if .0 < at < long-.05: d = rng.uniform(.0006,.004); m = frames(d*6); put(b,cut(hiss(m),rng.uniform(500,2200),rng.uniform(4500,11000))*np.exp(-np.arange(m)/R/d),at,rng.uniform(.15,1.)*(1.5 if at < .17 else .7))
    put(b,ringing_body([(240,.6,.014),(510,.4,.010)],.1),.085,.8); return b+cut(hiss(n),400,2600)*ramp((t-.12)/.12)*ramp((long*.85-t)/.25)*slow(n,40)**2*.12
def strap(long=1.3):  # leather that takes a weight: short groans, stick and slip
    n = frames(long); b = np.zeros(n); at = .02
    for k in range(3):
        d = rng.uniform(.10,.24); m = frames(d); t = T(d)[:m]; f = rng.uniform(60,105)*(1+.5*np.sin(np.pi*t/d)); ph = np.cumsum(f)/R; tick = np.diff(np.floor(ph),prepend=0) > 0; s = np.convolve(tick*rng.uniform(.5,1.,m),np.exp(-np.arange(300)/45),'full')[:m]
        s = bell(bell(bell(cut(s,260,5200),720,3,9),1480,4,8),2700,4,5)*np.sin(np.pi*t/d)**.6; put(b,s,at,rng.uniform(.5,1.)); put(b,cut(hiss(m),900,5200)*np.sin(np.pi*t/d)*.12,at); at += d+rng.uniform(.12,.30)
        if at > long-.3: break
    return b
def paper(long=.8):  # one sheet taken up and turned
    n = frames(long); b = np.zeros(n); t = T(long); b += cut(hiss(n),1200,9500)*slow(n,45)**2.4*(np.exp(-((t-.16)/.09)**2)+.8*np.exp(-((t-.47)/.11)**2))
    for _ in range(26): m = frames(.006); put(b,cut(hiss(m),1500,10000)*np.exp(-np.arange(m)/70),abs(rng.choice([.16,.47])+rng.normal(0,.07)),rng.uniform(.2,.9))
    return bell(b,1900,1.2,4)
def breath(long=1.5, sharp=.5):  # one breath in, through the mouth, and half of it let go
    n = frames(long); t = T(long); up = long*.42; a = ramp(t/(up*(1-.75*sharp)))*ramp((up-t)/.10); o = ramp((t-up-.12)/.12)*ramp((long-t)/(long*.42)); s = hiss(n)
    inn = bell(bell(cut(s,500,7600),1750,2.2,9),3300,3,7); out = bell(bell(cut(s,240,4200),620,1.6,8),1350,2.4,6); return inn*a+out*o*.45
def creak(long=1.4):  # an old hinge moved by the wind
    n = frames(long); t = T(long); f = 150+70*np.sin(2*np.pi*.55*t)+25*slow(n,6); ph = np.cumsum(f)/R; tick = np.diff(np.floor(ph),prepend=0) > 0; s = np.convolve(tick*(.6+.4*slow(n,30)),np.exp(-np.arange(400)/60),'full')[:n]
    s = bell(bell(bell(cut(s,300,6000),880,6,12),1930,7,10),3150,7,7); return s*np.sin(np.pi*t/long)**1.3
def squeak(long=2.6, every=.92):  # a wheelchair's wheel that wants oil, once each turn
    b = np.zeros(frames(long)); at = 0.
    while at < long-.25: d = .17; t = T(d); f = 1650+260*np.sin(np.pi*t/d); put(b,(np.sin(2*np.pi*np.cumsum(f)/R)+.4*np.sin(4*np.pi*np.cumsum(f)/R))*np.sin(np.pi*t/d)**2,at,rng.uniform(.7,1.)); at += every
    return b
