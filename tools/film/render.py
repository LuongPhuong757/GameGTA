"""Renders pictures of one shot, each kept as light (.exr) and passed over if it is there already, so that a
long rendering can be broken off and taken up again.
usage: tools/film/n.sh tools/film/render.py SHOT FRAMES OUT_DIR [share] [samples] [players]
FRAMES: 48, or 0-119, or 0-119/2 (every second)"""
import sys, os, json, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import shots
a = sys.argv[sys.argv.index('--')+1:]; name, which, out = a[:3]; share = float(a[3]) if len(a) > 3 else 1.; samples = int(a[4]) if len(a) > 4 else 64; players = int(a[5]) if len(a) > 5 else 1
span, _, by = which.partition('/'); lo, _, hi = span.partition('-'); frames = list(range(int(lo),int(hi or lo)+1,int(by or 1))); tag = f'{name}{players if name in shots.SQUAD else ""}'; os.makedirs(out,exist_ok=True); path = lambda f: os.path.abspath(f'{out}/{tag}-{f:04d}.exr'); left = [f for f in frames if not os.path.exists(path(f))]
t = time.time(); s = begin(); told = shots.SHOTS[name](players); air(told['look']); print('BUILT',name,'%.1f s'%(time.time()-t),flush=True); json.dump(dict(told['look'],seconds=told['seconds']),open(f'{out}/{tag}.json','w'))
for f in sorted({g for f in left for g in (f-1,f,f+1)}): told['pose'](f)
for f in left: s.frame_set(f); shoot(path(f),samples=samples,share=share)
if name in shots.SQUAD and 'heads' in told: p = f'{out}/{tag}-heads.json'; had = json.load(open(p)) if os.path.exists(p) else {}; had.update({str(f):told['heads'](f) for f in frames}); json.dump(dict(sorted(had.items(),key=lambda k: int(k[0]))),open(p,'w'))
