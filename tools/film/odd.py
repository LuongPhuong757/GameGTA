"""Finds pictures that went wrong in the drawing: where it jumps from one to the next.
(Blender now and then draws a picture without some of its textures: they are black.)  usage: tools/film/n.sh tools/film/odd.py JPG_DIR"""
import sys, re, glob, os, numpy as np
import OpenImageIO as oiio
d = sys.argv[sys.argv.index('--')+1]; F = {}
for p in sorted(glob.glob(d+'/*.jpg')): t, f = re.match(r'(.+)-(\d+)\.jpg',os.path.basename(p)).groups(); F.setdefault(t,{})[int(f)] = p
def small(p): a = oiio.ImageBuf(p).get_pixels(oiio.FLOAT)[...,:3]; h, w = a.shape[0]//12*12, a.shape[1]//12*12; return a[:h,:w].reshape(h//12,12,w//12,12,3).mean((1,3))
for t,of in F.items():
    S = {f:small(p) for f,p in of.items()}; far = lambda a, b: np.sort(np.abs(S[a]-S[b]).max(-1).ravel())[-40:].mean(); step = np.median([far(f,f+1) for f in S if f+1 in S]); n = 0
    # A jump is an edge of something wrong; between two edges the pictures may all be wrong alike.
    for f in S:
        if f+1 in S and far(f,f+1) > max(.12,4*step): print(f'JUMP {t} between {f} and {f+1}: {far(f,f+1):.2f} (usual {step:.3f})'); n += 1
    print(f'LOOKED {t} {len(S)} pictures, {n} jumps')
