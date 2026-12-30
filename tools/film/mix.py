"""Lays the sound of a film under its pictures, from a cue sheet (opening.py): when a cut moves, a number changes there.

usage: PYTHON tools/film/mix.py opening [--shots 1,7,8] [--seconds 13=5] [--sheet] [--still]
           [--voices DIR] [--music DIR] [--out DIR]
  --shots    only these, one after the other, as they are cut in a draft; what belongs to the others falls out
  --seconds  try another length for a shot without writing it down
  --sheet    only print the sheet, in seconds of the film
  --still    make no sound files, only measure
Out: ca-phim.wav, ca-phim.mp3 (AAC is not heard in the editor's player), and by themselves nhac.wav, loi.wav, tieng.wav (their sum is the film before the last limiter).
PYTHON has numpy and scipy; ffmpeg reads and writes. One core, under a minute."""
import sys, re, argparse, importlib, subprocess
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0,str(HERE))
import numpy as np
from scipy.ndimage import uniform_filter1d
import dsp, noises
from dsp import R, gain, frames, two, one, load, cut, bell, fade, spun, faster, loudness, moments, true_peak, in_place, limit, ramp
ROOT = HERE.parents[1]; HOME = ROOT.parents[1]

def arguments():
    p = argparse.ArgumentParser(); p.add_argument('film'); p.add_argument('--shots'); p.add_argument('--seconds',action='append',default=[]); p.add_argument('--sheet',action='store_true'); p.add_argument('--still',action='store_true')
    p.add_argument('--voices',default=str(ROOT/'out/voice')); p.add_argument('--music',default=str(HOME/'nhac-mau/goc')); p.add_argument('--out',default=str(ROOT/'out/film')); return p.parse_args()

class Reel:
    """Where each shot begins and ends. '4+2.2' is 2.2 s into shot 4, '4-.8' that long before it, '4$-.5' before its end."""
    def __init__(self, shots, only=None, lengths={}):
        self.shots = []; t = 0.; self.begin = {}; self.end = {}
        for name, long, what in shots:
            long = lengths.get(name,long) if only is None or name in only else 0.
            self.shots.append((name,t,long,what)); self.begin[name] = t; t += long; self.end[name] = t
        self.long = t
    def at(self, where):
        name, end, off = re.fullmatch(r'(\w+)(\$?)([+-][\d.]+)?',where).groups(); return (self.end if end else self.begin)[name]+float(off or 0)
    def here(self, where): name = re.match(r'\w+',where)[0]; return self.end[name] > self.begin[name]

class Mix:
    def __init__(self, sheet, a):
        self.sheet, self.a = sheet, a; only = a.shots.split(',') if a.shots else None
        self.reel = Reel(sheet.SHOTS,only,{k:float(v) for k,v in (q.split('=') for q in a.seconds)}); self.long = self.reel.long+sheet.TAIL; self.n = frames(self.long); self.kept = {}; self.told = []; self.found = []
    # ---- where a cue lies in this cut of the film
    def span(self, c):
        r = self.reel; at = r.at(c['at'])
        if 'to' not in c: return (at,None) if r.here(c['at']) else None
        to = r.at(c['to']); order = [q[0] for q in r.shots]; i, j = (order.index(re.match(r'\w+',c[k])[0]) for k in ('at','to'))
        return (at,to) if to-at >= .5 and any(q[2] for q in r.shots[i:j+1]) and any(l and b < to-.3 and b+l > at+.3 for _,b,l,_ in r.shots) else None
    # ---- what is heard
    def sound(self, name, long):
        """'made:knock', or a file of sounds/ (see sounds/CREDITS.md)."""
        kind, _, what = name.partition(':')
        if kind == 'made':
            f, _, more = what.partition(' '); noises.begin(what); args = {k:float(v) for k,v in (q.split('=') for q in more.split())}
            if 'long' in getattr(noises,f).__code__.co_varnames[:getattr(noises,f).__code__.co_argcount] and long and 'long' not in args: args['long'] = long+.1
            if 'men' in args: args['men'] = int(args['men'])
            if 'many' in args: args['many'] = int(args['many'])
            return getattr(noises,f)(**args)
        if name not in self.kept: self.kept[name] = load(next((HERE/'sounds').glob(name+'.*')))
        return self.kept[name]
    def lay(self, bus, a, at):
        i = frames(at); a = two(a)
        if i < 0: a = a[-i:]; i = 0
        m = min(len(a),self.n-i)
        if m > 0: bus[i:i+m] += a[:m]
    def seat(self, a, c, long):
        """How far off, on which side, in what place."""
        far = c.get('far',0.); a = cut(a,c.get('lo',30 if far < .5 else 60),c.get('hi',0) or (0 if far <= .05 else 16000*(1-far)**1.7+900))
        side = c.get('side',0.); x = np.linspace(*side,len(a)) if isinstance(side,tuple) else side; x = (np.asarray(x)+1)/2; l, r = np.cos(x*np.pi/2)*2**.5, np.sin(x*np.pi/2)*2**.5
        a = two(a) if a.ndim == 1 else np.array(a); narrow = c.get('narrow',far*.5); mid = a.mean(1,keepdims=True); a = mid+(a-mid)*(1-narrow)
        a = np.stack([a[:,0]*l,a[:,1]*r],1); much = c.get('room',.10+.75*far)
        if c.get('in_') and much: w = in_place(a,c['in_'])*much; w[:len(a)] += a*(1-far*.55); a = w
        return a
    def noise(self, c, bus):
        s = self.span(c)
        if not s: return
        at, to = s; long = to-at if to else None
        if ':' not in c['of'] and not list((HERE/'sounds').glob(c['of']+'.*')): self.told.append((at,to or at+1,c['is_'],'THIẾU TIẾNG: '+c['what'],0,0,c)); return
        a = self.sound(c['of'],long); start = frames(c.get('from_',0)); a = a[start:]
        if c.get('long'): a = a[:frames(c['long'])]
        a = faster(a,c.get('rate',1)); 
        if to: a = spun(a,long,c.get('join',.8))
        into, out = c.get('fade',(.004,.03) if not to else (.6,.6)); a = fade(a,into,out)
        if 'swell' in c:  # [(second of the cue, decibels)], from point to point
            t, db = zip(*c['swell']); a = a*gain(np.interp(np.arange(len(a))/R,t,db))[(slice(None),None) if a.ndim > 1 else slice(None)]
        a = self.seat(a,c,long); body = a[:frames(long)] if to else a
        a = a*gain(c['lufs']-loudness(body)) if 'lufs' in c else a*gain(c['peak'])/np.abs(a).max()
        self.lay(bus,a,at); on = np.flatnonzero(np.abs(a).max(1) > np.abs(a).max()*.12)[0]/R; self.told.append((at,to or at+len(body)/R,c.get('is_','tieng'),c['what'],on,a.max(),c))
    def through(self, a, how):
        """A voice as it comes to us. What it leaves behind in the room is longer than itself."""
        def with_room(b, name, much): w = in_place(b,name)*much; w[:len(b)] += two(b); return w
        if how == 'dark': return with_room(cut(a,75),'dark',.16)
        if how == 'booth': return with_room(bell(cut(a,85),190,.9,2),'booth',.20)
        if how == 'room': return with_room(cut(a,95),'room',.30)
        if how == 'phone': b = np.tanh(cut(a,380,3300,3)*4/np.abs(a).max())/4; return np.stack([b*1.15,b*.85],1)
        if how == 'horns':  # loudspeakers of a city: narrow, and more than one, not quite together
            b = np.tanh(cut(a,330,3600,3)*2.5/np.abs(a).max()); b = bell(b,1500,1.,4); p = np.zeros((len(b)+frames(.4),2))
            for d,g,x in ((0,1.,0.),(.093,.34,-.8),(.171,.26,.85),(.287,.14,-.4)): i = frames(d); p[i:i+len(b)] += np.outer(cut(b,0,3600-6500*d),[g*(1-max(0,x)),g*(1+min(0,x))])
            return with_room(p,'town',.30)
        return two(cut(a,75))
    def voice(self, name): return next((q for q in (Path(self.a.voices)/(name+e) for e in ('.flac','.wav','.mp3')) if q.exists()),None)
    def speak(self, c, bus):
        s, how = self.span(c), c.get('how','near'); path = self.voice(c['file']); old = not path and 'meanwhile' in c; path = self.voice(c['meanwhile']) if old else path
        if not s and 'alone' in c and self.reel.here(c['alone'][0]): s, how = (self.reel.at(c['alone'][0]),None), c['alone'][1]
        if not s: return
        at = s[0]
        if not path: self.told.append((at,at+c.get('slot',2.),'loi','THIẾU GIỌNG: '+c['text'],0,0,c)); return
        a = one(load(path)); k = np.flatnonzero(np.abs(a) > np.abs(a).max()*.03); a = fade(a[max(0,k[0]-480):k[-1]+2400],.004,.03); dry = len(a); want = c.get('lufs',self.sheet.VOICE); level = lambda b: b*gain(want-loudness(b[:dry]))
        b = level(self.through(a,how))
        if 'then' in c and self.reel.here(c['then'][0]) and 'alone' not in c:  # on the cut to him we are in the room with him
            i = frames(self.reel.at(c['then'][0])-at); d = level(self.through(a,c['then'][1])); m = max(len(b),len(d)); b, d = (np.pad(x,((0,m-len(x)),(0,0))) for x in (b,d))
            g = ramp((np.arange(m)-i)/frames(.012)+.5)[:,None]; b = b*(1-g)+d*g
        self.lay(bus,b,at); self.words.append((at,at+dry/R,c)); self.told.append((at,at+dry/R,'loi',('GIỌNG TẠM (bản cũ): ' if old else '')+c['text'],0,0,c))
    def play(self, c, bus):
        if not self.reel.here(c['on']):  # the turn of the picture it is there for is not in this cut
            if 'alone' not in c: return
            c = {**c,**c['alone']}
        s = self.span(c)
        if not s: return
        at, to = s; on = self.reel.at(c['on']); start = c['turn']-(on-at)   # the recording's own turn falls on the picture's
        if start < 0: at -= start; start = 0.
        ring = c.get('ring',0.); a = two(load(Path(self.a.music)/(c['piece']+'.mp3'),start,to-at+ring)); a = a*gain(c['lufs']-loudness(a[:frames(to-at)]))
        into, out = c.get('fade',(.02,1.)); a = fade(a[:frames(to-at)] if not ring else a,into,0 if ring else out)
        if ring:  # cut off as with a hand on the strings, the hall still sounding
            i = frames(to-at); t = np.arange(len(a)-i)/R; a[i:] *= np.exp(-t/(ring/5))[:,None]; w = in_place(a[:i]*ramp((np.arange(i)/R-(to-at)+.5)/.5)[:,None],'dark')*.22; b = np.zeros((max(len(a),len(w)),2)); b[:len(a)] += a; b[:len(w)] += w; a = b
        if 'swell' in c: t, db = zip(*c['swell']); a = a*gain(np.interp(np.arange(len(a))/R,t,db))[:,None]
        self.lay(bus,a,at); self.told.append((at,to,'nhac','%s, từ giây %.1f của bản; %s'%(c['piece'],start,c['what']),0,0,c)); self.found.append((c['piece'],on,c['what']))
    # ---- together
    def make(self):
        s = self.sheet; self.words = []; say, noise, music, bells = (np.zeros((self.n,2)) for _ in range(4))
        for c in s.VOICES: self.speak(c,say)
        for c in s.NOISES: self.noise(c,bells if c.get('over') else noise)
        for c in s.MUSIC: self.play(c,music)
        t = np.arange(self.n)/R; under = np.zeros(self.n)
        for a,b,_ in self.words: under = np.maximum(under,ramp((t-a+s.SOONER+s.FALL)/s.FALL)*ramp((b+s.STAYS+s.RISE-t)/s.RISE))
        # Music goes down under words only as far as it must: so much below the voice, and out of the middle, where words are.
        m = np.interp(t,np.arange(len(moments(music)))*.1+.2,moments(music)); must = np.minimum(0,s.VOICE-s.UNDER-m); must = uniform_filter1d(must,frames(.6),mode='nearest')
        dipped = bell(bell(music,1800,.6,-5),700,.7,-2); music = (music*(1-under)[:,None]+dipped*under[:,None])*gain(must*under)[:,None]
        noise = noise*gain(-s.BEDS*under)[:,None]+bells
        for a,b,db in s.STILL:  # where all else holds its breath
            if self.reel.here(a) or self.reel.here(b): x, y = self.reel.at(a), self.reel.at(b); g = 1-ramp((t-x)/.12)*(t < y); music *= g[:,None]; noise -= (noise-bells)*(1-np.maximum(g,gain(db)))[:,None]
        # Where nobody speaks; put on after the whole is levelled, so that the words stay as loud as they were. What is loud already stays: the limiter would only flatten it.
        m = np.interp(t,np.arange(len(moments(music+noise)))*.1+.2,moments(music+noise)); self.apart = gain(s.APART*(1-under)*uniform_filter1d(np.clip((-9-m)/4,0,1),frames(.5),mode='nearest'))[:,None]
        end = ramp((self.long-t)/s.TAIL)[:,None] if s.TAIL else 1.
        return [x*end for x in (say,noise,music)]

def stamp(t): return '%d:%04.1f'%(t//60,t%60) if t >= 0 else '-%.1f'%-t
def sheet_of(m):
    out = []
    for name,b,l,what in m.reel.shots:
        if not l: continue
        out.append('\n%-4s %s-%s (%.1f s)  %s'%(name,stamp(b),stamp(b+l),l,what))
        for kind,title in (('noi','nơi'),('tieng','tiếng'),('loi','lời'),('nhac','nhạc')):
            for at,to,k,w,*_ in sorted(m.told,key=lambda q: q[:2]):
                if k == kind and (b-.001 <= at < b+l-.001 or (at < 0 and b == 0)): out.append('      %-9s %s-%s  %s'%(title,stamp(at),stamp(to),w)); title = ''
    return '\n'.join(out)
def measure(m, say, noise, music, film):
    out = ['','ĐO (không ai nghe; chỉ là số)']; ph = lambda a, b, x: loudness(x[frames(max(0,a)):frames(b)])
    out.append('cả phim %.1f LUFS, đỉnh thật %.1f dB; lời %.1f, tiếng %.1f, nhạc %.1f LUFS'%(loudness(film),true_peak(film),loudness(say),loudness(noise),loudness(music)))
    out.append('lời: so với tiếng và nhạc nằm dưới nó, cả dải và trong dải 1-4 kHz (dB)')
    for a,b,c in m.words:
        rest = noise+music; q = lambda x: 10*np.log10((cut(x[frames(a):frames(b)],1000,4000)**2).mean()+1e-12)
        out.append('  %s  lời %.1f  nhạc %+.1f  tiếng %+.1f  | 1-4 kHz %+.1f   "%s"'%(stamp(a),ph(a,b,say),ph(a,b,music)-ph(a,b,say),ph(a,b,noise)-ph(a,b,say),q(rest)-q(say),c['text'][:44]))
    row = sorted(m.words,key=lambda q: q[0]); over = ['%s dài %.2f s, chỗ chỉ có %.2f'%(c['file'],b-a,c['slot']) for a,b,c in row if 'slot' in c and b-a > c['slot']]
    over += ['%s còn đang nói khi %s bắt đầu (%.2f s)'%(p[2]['file'],q[2]['file'],p[1]-q[0]) for p,q in zip(row,row[1:]) if p[1] > q[0]]
    out.append('lời, giây: '+'  '.join('%s %.2f%s'%(c['file'],b-a,'/%.2f'%c['slot'] if 'slot' in c else '') for a,b,c in row)); out.append('lời quá dài: '+('; '.join(over) or 'không'))
    out.append('chỗ nhạc đổi: mạnh lên bao nhiêu trong 0,3 s quanh chỗ hình đổi, và lệch bao nhiêu')
    for piece,on,what in m.found:
        i = frames(on)
        if not frames(.5) < i < len(music)-frames(.5): continue
        x = np.abs(one(music[i-frames(.5):i+frames(.5)])); e = uniform_filter1d(x**2,960)[::48]+1e-12; d = 10*np.log10(e[60:]/e[:-60]); w = d[350-60:650-0] if len(d) > 650 else d; j = int(np.argmax(d[300:640]))+300+30
        out.append('  %s  %+.0f dB, đỉnh dốc ở %+.0f ms  %s (%s)'%(stamp(on),d[max(300,min(j-30,len(d)-1))],j-500,piece,what))
    late = ['%s +%.0f ms %s'%(stamp(at),on*1000,w) for at,to,k,w,on,_,c in sorted(m.told,key=lambda q: q[0]) if 'peak' in c and on > .05]
    out.append('tiếng gõ, va, chạm: %d; chậm hơn chỗ ghi trên 50 ms (cần dời sớm lên nếu phải khớp hình): %s'%(sum('peak' in q[6] for q in m.told),'; '.join(late) or 'không'))
    mm = moments(film); tt = np.arange(len(mm))*.1+.2; low = mm < -52; runs = []; k = 0
    while k < len(low):
        if low[k]:
            j = k
            while j < len(low) and low[j]: j += 1
            if j-k >= 4 and tt[k] < m.reel.long: runs.append('%s-%s (thấp nhất %.0f)'%(stamp(tt[k]),stamp(tt[j-1]),mm[k:j].min()))
            k = j
        else: k += 1
    out.append('chỗ gần như không còn gì (dưới -52 LUFS quá 0,4 s): '+('; '.join(runs) or 'không'))
    out.append('độ lớn từng cảnh (LUFS, lớn nhất trong 0,4 s): '+'  '.join('%s %.0f'%(q,mm[(tt >= b)&(tt < b+l)].max()) for q,b,l,_ in m.reel.shots if l))
    c = np.corrcoef(film[:,0],film[:,1])[0,1]; down = loudness(film.mean(1)); out.append('trái và phải giống nhau %.2f; nghe một loa còn %.1f LUFS; mẫu chạm trần: %d'%(c,down,int((np.abs(film) >= .999).sum())))
    return '\n'.join(out)

def main():
    a = arguments(); sheet = importlib.import_module(a.film); m = Mix(sheet,a); say, noise, music = m.make()
    print('%d cảnh, %.1f s'%(sum(1 for q in m.reel.shots if q[2]),m.reel.long)); print(sheet_of(m))
    if a.sheet: return
    film = say+noise+music; up = gain(sheet.WHOLE-loudness(film)) if sheet.WHOLE is not None else 1.; up = min(up,gain(sheet.MOST)); noise, music = noise*m.apart, music*m.apart; film, by = limit((say+noise+music)*up,sheet.TOP)
    print(measure(m,say*up,noise*up,music*up,film)); print('cả phim nâng %.1f dB; chỗ to nhất bị ghìm %.1f dB'%(20*np.log10(up),by))
    if a.still: return
    o = Path(a.out); o.mkdir(parents=True,exist_ok=True)
    for name,x in (('nhac',music),('loi',say),('tieng',noise)): dsp.save(o/(name+'.wav'),x*up)
    dsp.save(o/'ca-phim.wav',film); dsp.save(o/'ca-phim.mp3',film,['-c:a','libmp3lame','-b:a','320k']); print('->',o)
if __name__ == '__main__': main()
