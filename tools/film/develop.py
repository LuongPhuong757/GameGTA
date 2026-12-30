"""Grades every picture of a folder that is not graded yet, each by the look its shot was written with (SHOT.json beside them).
What is left of the noise dances from picture to picture: so each takes a little of the one before and the one after, only
where nothing has moved between them; `steady` in a look: everywhere (for slow dark pictures).
usage: tools/film/n.sh tools/film/develop.py EXR_DIR JPG_DIR [bars|bare] [alone]"""
import sys, os, re, json, glob, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from grade import read, grade, save, soft
a = sys.argv[sys.argv.index('--')+1:]; src, out = a[:2]; bars = 'bare' not in a; alone = 'alone' in a; os.makedirs(out,exist_ok=True); n = 0; looks, held = {}, {}
def light(p):
    if p not in held:
        if len(held) > 4: held.pop(next(iter(held)))
        held[p] = np.nan_to_num(read(p)) if os.path.exists(p) else None
    return held[p]
def still(c, o, everywhere):  # how much of a neighbour is taken
    if everywhere: return .5
    d = np.abs(soft(np.log2(o.mean(-1,keepdims=True)+.02)-np.log2(c.mean(-1,keepdims=True)+.02),2.5*c.shape[0]/402)); e = np.abs(o-c).max(-1,keepdims=True)/(c.max(-1,keepdims=True)+.03); return .5*np.exp(-(d/.10)**2-(e/.45)**2)
for p in sorted(glob.glob(src+'/*.exr')):
    tag, f = re.match(r'(.+)-(\d+)\.exr',os.path.basename(p)).groups(); to = f'{out}/{tag}-{f}.jpg'
    if os.path.exists(to): continue
    if tag not in looks: looks[tag] = json.load(open(f'{src}/{tag}.json'))
    look = dict(looks[tag]); steady = look.pop('steady',0); c = light(p); s, w = c, 1.
    for k in () if alone else (-1,1):
        o = light(f'{src}/{tag}-{int(f)+k:04d}.exr')
        if o is not None: q = still(c,o,steady); s = s+o*q; w = w+q
    save(grade(s/w,look,int(f)),to,bars); n += 1
print('DEVELOPED',n)
