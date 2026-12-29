"""Writes down what it hears in every take not listened to yet:
out/voices/raw/<id>-<take>.txt. Offline; may be stopped at any time. Run by
make.sh with a Python that has mlx_whisper; without one the takes go unheard,
and only their lengths are checked."""
import glob,os,sys,time
from pathlib import Path
import mlx_whisper,numpy as np,soundfile as sf
raw=Path(sys.argv[1])/'raw'; limit=float(sys.argv[2]) if len(sys.argv)>2 else 1e9
model=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--mlx-community--whisper-large-v3-turbo/snapshots/*'))[0]
todo=[f for f in sorted(raw.glob('[!.]*.flac')) if not f.with_suffix('.txt').exists()]
began=time.time()
for n,f in enumerate(todo):
    if time.time()-began>limit: print('stopped for now:',len(todo)-n,'left'); break
    a,rate=sf.read(f,dtype='float32')
    # 16 kHz by taking the mean of every three.
    a=a[:len(a)//3*3].reshape(-1,3).mean(1); a=np.concatenate([np.zeros(4800,np.float32),a,np.zeros(8000,np.float32)])
    f.with_suffix('.txt').write_text(mlx_whisper.transcribe(a,path_or_hf_repo=model,language='vi',temperature=0,condition_on_previous_text=False)['text'].strip())
    if n%50==49 or n==len(todo)-1: print(f'{n+1}/{len(todo)} heard in {time.time()-began:.0f} s',flush=True)
