"""Says what is still to be said: out/voices/todo.json, a list of
{id, take, voice, text, heat}, each into out/voices/raw/<id>-<take>.flac.
Offline; what is there already is left alone, so it may be stopped at any time.
Run by make.sh with the Python that has VieNeu-TTS."""
import json,os,sys,time
from pathlib import Path
import numpy as np,soundfile as sf
RATE=48000; LEVEL=10**(-20/20); TOP=10**(-1.5/20)

def frames(a,n=480):
    k=len(a)//n
    return np.sqrt((a[:k*n].reshape(k,n)**2).mean(1)+1e-12) if k else np.zeros(1)
def high(a):
    """How high the voice goes, in Hz: nine tenths of it is lower."""
    out=[]
    for i in range(0,len(a)-2400,1200):
        w=a[i:i+2400]-a[i:i+2400].mean()
        if np.sqrt((w*w).mean())<.03: continue
        c=np.fft.irfft(np.abs(np.fft.rfft(w*np.hanning(2400),8192))**2); lo,hi=RATE//420,RATE//75; k=lo+int(np.argmax(c[lo:hi]))
        if c[k]>.4*c[0]: out.append(RATE/k)
    return (round(float(np.percentile(out,90))),round(float(np.median(out)))) if out else (0,0)
def clean(a):
    """Without the silence round it, and as loud as all the others."""
    a=a-a.mean(); e=frames(a); loud=np.percentile(e,95); on=np.flatnonzero(e>loud*.035)
    if not len(on): return a,{'bad':'silent'}
    # Consonants begin and end softly: a little is left on either side.
    a=a[max(0,on[0]*480-1440):min(len(a),(on[-1]+1)*480+2880)].copy(); e=frames(a); on=e>loud*.06
    flat=float((np.abs(a)>=.999*np.abs(a).max()).mean())
    gaps=0; run=0
    for v in on: run=0 if v else run+1; gaps=max(gaps,run)
    a*=LEVEL/np.sqrt((a[:len(on)*480][np.repeat(on,480)].astype(np.float64)**2).mean())
    # Peaks are bent, not cut.
    over=np.abs(a)>TOP*.7
    a[over]=np.sign(a[over])*(TOP*.7+TOP*.3*np.tanh((np.abs(a[over])-TOP*.7)/(TOP*.3)))
    a[:240]*=np.linspace(0,1,240); a[-1200:]*=np.linspace(1,0,1200)
    top,mid=high(a)
    return a.astype(np.float32),{'top':top,'mid':mid,'long':round(len(a)/RATE,3),'voiced':round(float(on.sum()*.01),2),'gap':round(gaps*.01,2),'flat':round(flat,4)}

if __name__=='__main__':
    root=Path(sys.argv[1]); raw=root/'raw'; raw.mkdir(parents=True,exist_ok=True); limit=float(sys.argv[2]) if len(sys.argv)>2 else 1e9
    todo=[t for t in json.loads((root/'todo.json').read_text()) if not (raw/f"{t['id']}-{t['take']}.flac").exists()]
    if not todo: print('Nothing left to say'); sys.exit()
    from vieneu import Vieneu
    tts=Vieneu(); began=time.time(); said=0
    for n,t in enumerate(todo):
        if time.time()-began>limit: print('stopped for now:',len(todo)-n,'left'); break
        np.random.seed((int(t['id'][:7],36)+7919*t['take'])%2**32)
        a,facts=clean(np.asarray(tts.infer(t['text'],temperature=t['heat'],voice=t['voice']),dtype=np.float32).reshape(-1))
        name=raw/f"{t['id']}-{t['take']}"; part=raw/f".{t['id']}.flac"
        sf.write(part,a,RATE,subtype='PCM_16'); name.with_suffix('.json').write_text(json.dumps(facts)); os.replace(part,name.with_suffix('.flac'))
        said+=len(a)/RATE
        if n%20==19 or n==len(todo)-1: print(f'{n+1}/{len(todo)} said, {said:.0f} s of speech in {time.time()-began:.0f} s',flush=True)
