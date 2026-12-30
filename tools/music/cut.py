"""Makes the game's music out of the pieces as their composer gives them away:
data/music/<name>-<hash>.bin and src/soldier/score-table.js.

  python -I tools/music/cut.py <folder with <name>.mp3> <repository> [seconds]

Each piece: a beginning, heard once, and a loop, [from, a, b]: it is played
from `from` to `b` and then on from `a`. Where the loop is joined the music of
before `a` is mixed into the last of it, so that nobody hears the join. Loud
and quiet are brought nearer to each other, slowly, for it is to lie low under
a game; and all are made equally loud, LOUD. Then it is cut into parts of some
seconds, each an MP3 of its own with a little of its neighbours at either end
(PAD): the game keeps two of them decoded, never the piece.

The file: a length, a list as JSON, {parts: [[first byte, bytes, seconds]],
loop: the part to go on from after the last}, and the parts.
data/music/CREDITS.md says whose the pieces are and where they are from.

To put another piece in a mood's place: its name in PLAYS (src/soldier/score.js),
one line for each mood, this tool again, and its line in CREDITS.md. Only what
PLAYS names is cut, and files it names no more are taken away. All of them
together are to stay under 20 MB."""
import sys,json,hashlib,subprocess,re,os
from pathlib import Path
import numpy as np
RATE=44100; PART=8.0; PAD=.15; LOUD=-20.0
# name: [from, a, b, seconds of mixing at the join, whether its beat has to go on over it]
PIECES={
 'the-long-dark':[1.0,41.26,154.81,3,0],'undertow':[2.0,68.15,176.17,3,0],
 'intervention':[12.0,36.77,152.27,1.5,1],
 'juggernaut':[40.0,79.75,156.56,.5,1],'emergent':[20.0,44.28,118.54,.5,1],
 'goliath':[131.08,131.08,275.74,.5,1],
 'time-and-space':[4.0,45.28,115.45,1,1],
 'in-this-moment':[0,48.96,146.29,1.5,0],
 'she-moved-mountains':[0,82.87,187.83,3,0],
 'resolutions':[168.0,206.46,256.85,1,1],
 'uprising':[15.0,21.97,123.99,.6,1],
 # The second choices, not in use: tense, boss, riddle, tender, sorrow, rise, film.
 'signal-to-noise':[40.0,62.37,135.28,1,1],'the-endurance':[98.0,113.23,179.73,.6,1],
 'horizons':[20.0,57.61,138.55,1,1],'moonlight':[0,35.33,186.45,3,0],
 'penumbra':[30.0,84.93,199.59,3,0],'a-kind-of-hope':[20.0,54.90,142.12,1,1],
 'nightfall':[125.0,132.04,229.52,1,1]}

def ff(*a,data=None): return subprocess.run(['ffmpeg','-v','error',*a],input=data,capture_output=True,check=True).stdout
def raw(a): return a.astype('<f4').tobytes()
def lufs(a):
    e=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(RATE),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=raw(a),capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',e)[-1]),float(re.findall(r'LRA:\s+(-?[\d.]+) LU',e)[-1])
def smooth(v,n):
    w=np.hanning(n+2)[1:-1]; w/=w.sum(); p=np.pad(v,(n,n),mode='edge'); return np.convolve(p,w,'same')[n:-n]
def ride(y,lo,hi):
    """Slowly up where it is quiet, down where it is loud: by half of the difference."""
    hop=RATE//4; m=y.mean(1); m=m-np.convolve(m,np.ones(220)/220,'same'); n=len(m)//hop
    e=10*np.log10((m[:n*hop].reshape(n,hop)**2).mean(1)+1e-7); e=smooth(e,13)
    mid=np.median(e[int(lo*4):int(hi*4)]); g=smooth(np.clip((mid-e)*.55,-6,8),49)
    return y*(10**(np.interp(np.arange(len(y))/hop,np.arange(n)+.5,g)/20))[:,None]
def fit(y,a,b):
    """b, moved by some hundredths of a second to where the beat falls as at a."""
    W=int(3*RATE); R=int(.05*RATE); m=y.mean(1); A=m[a-W:a+W]
    best=(-1,0)
    for k in range(-R,R+1,3):
        B=m[b+k-W:b+k+W]; r=float(A[::7]@B[::7]/np.sqrt((A[::7]@A[::7])*(B[::7]@B[::7])+1e-9))
        if r>best[0]: best=(r,k)
    r,k=max(((float(A@m[b+j-W:b+j+W]/np.sqrt((A@A)*(m[b+j-W:b+j+W]@m[b+j-W:b+j+W]))),j) for j in range(best[1]-3,best[1]+4)))
    if r>.45: return b+k,'wave %.2f, %+.1f ms'%(r,k/44.1)
    # Not the same notes: by when the notes are struck.
    q=44; env=lambda s: np.maximum(0,np.diff(smooth(np.sqrt((s[:len(s)//q*q].reshape(-1,q)**2).mean(1)),9)))
    A=env(A); c=[]
    for j in range(-50,51): B=env(m[b+j*q-W:b+j*q+W]); c.append((float(A@B/np.sqrt((A@A)*(B@B)+1e-12)),j))
    r,j=max(c); return b+j*q,'beat %.2f, %+d ms'%(r,j)
def joined(y,a,b,x):
    out=y.copy(); n=int(x*RATE); p=y[b-n:b]; q=y[a-n:a]; t=np.linspace(0,np.pi/2,n)[:,None]; c,s=np.cos(t),np.sin(t)
    r=max(0,float((p*q).sum()/np.sqrt((p*p).sum()*(q*q).sum()+1e-9)))
    out[b-n:b]=(p*c+q*s)/np.sqrt(1+2*r*c*s); out[b:b+RATE]=y[a:a+RATE]
    return out

def main(src,repo,kbps):
    out=Path(repo)/'data/music'; out.mkdir(parents=True,exist_ok=True); table={}; total=0
    plays=re.search(r'PLAYS = \{(.*?)\}',(Path(repo)/'src/soldier/score.js').read_text(),re.S)[1]; names=dict.fromkeys(re.findall(r"'([\w-]+)'",plays))
    for old in out.glob('*.bin'):
        if old.name[:-15] not in names: old.unlink()
    for name in names:
        start,a,b,x,beat=PIECES[name]
        y=np.frombuffer(ff('-i',f'{src}/{name}.mp3','-f','f32le','-ac','2','-ar',str(RATE),'-'),'<f4').reshape(-1,2).astype(np.float64)
        y=np.vstack([np.zeros((RATE,2)),y,np.zeros((RATE,2))]); s,a,b=[int(round((v+1)*RATE)) for v in (start,a,b)]; how=''
        if beat: b,how=fit(y,a,b)
        y=joined(ride(y,start,b/RATE),a,b,x)
        i,peak,lra=lufs(y[s:b]); y*=10**((LOUD-i)/20); peak+=LOUD-i
        if peak>-1.5: y=np.sign(y)*np.where(abs(y)<.6,abs(y),.6+.24*np.tanh((abs(y)-.6)/.24))
        edges=[]
        for f,t in ((s,a),(a,b)):
            if t>f: n=int(np.ceil((t-f)/RATE/PART)); edges+=[(int(f+(t-f)*k/n),int(f+(t-f)*(k+1)/n)) for k in range(n)]
        loop=next(k for k,(f,_) in enumerate(edges) if f>=a); p=int(PAD*RATE); parts=[]; body=b''
        for f,t in edges:
            c=ff('-f','f32le','-ar',str(RATE),'-ac','2','-i','-','-c:a','libmp3lame','-abr','1','-b:a',f'{kbps}k','-compression_level','0','-map_metadata','-1','-id3v2_version','0','-f','mp3','-',data=raw(y[f-p:t+p]))
            parts.append([len(body),len(c),round((t-f)/RATE,6)]); body+=c
        head=json.dumps({'parts':parts,'loop':loop},separators=(',',':')).encode(); head+=b' '*(-len(head)%4)
        data=len(head).to_bytes(4,'little')+head+body; file=f'{name}-{hashlib.sha256(data).hexdigest()[:10]}.bin'
        for old in out.glob(name+'-??????????.bin'):
            if old.name!=file: old.unlink()
        (out/file).write_bytes(data); total+=len(data)
        table[name]={'file':file,'from':start,'long':round((b-s)/RATE,2),'loop':round((a-s)/RATE,2)}
        print(f'{name:20s} {len(data)/1e6:.2f} MB {(b-s)/RATE:6.1f} s, loop from {(a-s)/RATE:5.1f}, {len(parts)} parts, was {i:.1f} LUFS, peak {peak:.1f}, range {lra:.1f} LU {how}',flush=True)
    print(f'all {total/1e6:.2f} MB')
    rows=',\n'.join(f"  '{k}':{{file:'{v['file']}',from:{v['from']},long:{v['long']},loop:{v['loop']}}}" for k,v in table.items())
    (Path(repo)/'src/soldier/score-table.js').write_text(f"""// Written by tools/music/cut.py; not by hand. The pieces of music in data/music,
// by Scott Buckley, CC BY 4.0 (data/music/CREDITS.md): `from`, where in his own
// recording it begins; `long`, how long it is; `loop`, where it goes on from
// once it is over; all in seconds. Each is as loud as the others, {LOUD:.0f} LUFS.
export const PIECES = {{\n{rows}\n}}\n""")
if __name__=='__main__': main(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 112)
