# Packs what bake.py and people.py made into what the game loads:
# data/street/kit.bin (every mesh), kit.webp (the vehicles' sheets, the
# paint they take told in alpha) and people.webp (clothes, heads and hair).
#   python -I tools/street/pack.py <vehicles folder> <people folder> <avatars folder> <out folder>
# kit.bin: uint32 length of the JSON that follows, the JSON (padded to 4),
# then each mesh: vertices of 24 bytes (int16 x y z at 1/2000 m, uint16
# sheet u v, int8 normal, uint8 a b c d e, two spare) and uint16 indices.
#   vehicles: a = kind, b = glow, c = wheel (0, or its axle + 1)
#   people: a = 0 clothes, 1 head, 2 hair; b c = joints, d = how much of c
import glob, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
cars, folk, avatars, out = sys.argv[1:5]
CELL, ACROSS = 1024, 4
SCALE = {'cub': 1.08}
# Head and tail lamps of the bikes: height and radius.
LAMPS = {'cub': (.80, .052, .62, .03), 'vino': (.80, .075, .56, .03), 'vespa': (1.10, .06, .69, .035)}
vehicles = ['sedan', 'hatch', 'suv', 'mpv', 'cub', 'vino', 'vespa']
blob, meshes = bytearray(), {}

def add(P, UV, N, E, I):
    v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('uv', '<u2', 2), ('n', 'i1', 3), ('e', 'u1', 5), ('_', 'u1', 6)])
    v['p'], v['uv'], v['n'], v['e'] = P, UV, N, E
    assert v.itemsize == 24 and len(P) < 65536
    at = len(blob); blob.extend(v.tobytes()); ix = len(blob); blob.extend(np.asarray(I, '<u2').tobytes()); blob.extend(b'\0'*(-len(blob) % 4))
    return [at, len(P), ix, len(I)]
def corner(k): return k % ACROSS*CELL, k//ACROSS*CELL
def place(uv, box, size):
    x, y, w, h = box
    return np.stack([(x+2+uv[:, 0]*(w-4))/size[0], (y+2+(1-uv[:, 1])*(h-4))/size[1]], 1).clip(0, 1)*65535

# Vehicles: eight cells, the last for plain colours: white, and white that takes the paint.
size = (CELL*ACROSS, CELL*2); sheet = np.zeros((size[1], size[0], 4), 'u1'); sheet[..., 3] = 255
wx, wy = corner(7); sheet[wy:wy+128, wx:wx+256] = 255; sheet[wy:wy+128, wx+128:wx+256, 3] = 128
white = [(wx+64)/size[0]*65535, (wy+64)/size[1]*65535]
for k, name in enumerate(vehicles):
    x, y = corner(k)
    sheet[y:y+CELL, x:x+CELL, :3] = np.asarray(Image.open(f'{cars}/{name}.png').convert('RGB').resize((CELL, CELL)))
    mask = np.asarray(Image.open(f'{cars}/{name}.mask.png').convert('L').resize((CELL, CELL))).astype(float)
    sheet[y:y+CELL, x:x+CELL, 3] = 255-mask*(127/255)
    if name == 'cub':
        # Its red saddle in black, as most are here; the tail lamp keeps its red.
        c = sheet[y:y+CELL, x:x+CELL, :3]; red = (c[..., 0] > 120) & (c[..., 1] < 60) & (c[..., 2] < 60); c[red] = c[red, :1]*.2+(8, 8, 10)
    J = json.load(open(f'{cars}/{name}.json')); s = SCALE.get(name, 1); lods = []
    for lod in range(2):
        f = open(f'{cars}/{name}.{lod}.raw', 'rb').read(); nv, ni = struct.unpack_from('<II', f)
        a = np.frombuffer(f, dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('_', 'u1'), ('uv', '<u2', 2), ('r', 'u1'), ('w', 'u1')] if (len(f)-8-4*ni)//nv == 16 else [('p', '<i2', 3), ('n', 'i1', 3), ('uv', '<u2', 2), ('r', 'u1'), ('w', 'u1')], count=nv, offset=8)
        I = np.frombuffer(f, '<u4', ni, 8+a.itemsize*nv)
        P = a['p']*s; N = a['n'].astype(float); N = N/np.maximum(1, np.linalg.norm(N, axis=1, keepdims=True))*127
        roles = np.array([[r[0], round(r[2]*100)] for r in J['roles']])
        E = np.zeros((nv, 5)); E[:, 0] = roles[a['r'], 0]; E[:, 1] = roles[a['r'], 1]; E[:, 2] = a['w']
        UV = place(a['uv']/16383, (x, y, CELL, CELL), size)
        if name in LAMPS:
            hy, hr, ty, tr = LAMPS[name]; H = P/2000
            for yy, r, d in ((hy*s, hr, 1), (ty*s, tr, -1)):
                near = (abs(H[:, 0]) < .05) & (abs(H[:, 1]-yy) < .05); z = (H[near, 2]*d).max()*d+d*.006
                n = 10; base = len(P); ang = np.arange(n)*2*np.pi/n
                ring = np.stack([np.cos(ang)*r*d, yy+np.sin(ang)*r, np.full(n, z)], 1)*2000
                P = np.vstack([P, ring]); N = np.vstack([N, np.tile([0, 0, 127*d], (n, 1))]); UV = np.vstack([UV, np.tile(white, (n, 1))])
                E = np.vstack([E, np.tile([15, 100, 0, 0, 0], (n, 1))]); I = np.concatenate([I, [i for t in range(1, n-1) for i in (base, base+t, base+t+1)]])
        lods.append(add(np.round(P), UV, np.round(N), E, I))
    meshes[name] = dict(lods=lods, axles=[[round(z*s, 4), round(r*s, 4)] for z, r in J['axles']], size=[round(q*s, 3) for q in J['size']])
Image.fromarray(sheet).save(out+'/kit.webp', quality=82, method=6, alpha_quality=80, exact=True)

# People: a cell each, clothes above, the head and the hair below them.
people = sorted({json.load(open(f))['avatar'] for f in glob.glob(folk+'/*.json')})
rows = -(-len(people)//ACROSS); psize = (CELL*ACROSS, CELL*rows); page = Image.new('RGBA', psize)
BOX = {0: (0, 0, 1024, 640), 1: (0, 640, 640, 384), 2: (640, 640, 384, 384)}
# Fair hair is dyed near black, for this city.
FAIR = {'Female_Adult_01', 'Female_Adult_13', 'Female_Adult_17', 'Male_Adult_06', 'Male_Adult_20', 'Male_Adult_01'}
FACE = [(0, .425), (.2, .425), (.2, .30), (.27, .28), (.31, .26), (.335, .15), (.41, .105), (.59, .105), (.665, .15), (.69, .26), (.73, .28), (.8, .30), (.8, .425), (1, .425), (1, .62), (.70, .62), (.62, .74), (.53, .88), (.36, .90), (.36, 1), (0, 1)]
# Shirts that take the colour each wearer is given: which pixels, by their own colour.
SHIRT = {'Female_Adult_17': lambda h, s, v: (h > .30) & (h < .50) & (s > .15), 'Male_Adult_06': lambda h, s, v: ((h > .955) | (h < .015)) & (s > .62),
         'Male_Adult_08': lambda h, s, v: (h > .52) & (h < .64) & (v > .55) & (s < .6), 'Business_Male_06': lambda h, s, v: (s < .12) & (v > .55)}
def dye(im, mask):
    a = np.asarray(im).astype(float); g = a[..., :3] @ (.3, .59, .11); m = np.asarray(mask).astype(float)[..., None]/255
    b = a.copy(); b[..., :3] = a[..., :3]*(1-m)+m*(np.stack([g*.30+9, g*.24+7, g*.22+7], -1))
    return Image.fromarray(b.clip(0, 255).astype('u1'))
shirts = {}
for k, who in enumerate(people):
    x, y = corner(k); got = {}
    for part, name in enumerate(('body', 'head', 'opacity')):
        g = [f for f in glob.glob(f'{avatars}/{who}__*_{name}_color.tga') if 'glasses' not in f]
        got[part] = Image.open(g[0]).convert('RGBA') if g else None
    if who == 'Male_Adult_09':
        # The print on the shirt goes, under the plain cloth above it.
        b = got[0]; w = b.width; q = [int(c*w) for c in (.43, .50, .60, .74)]
        plain = b.crop((q[0], q[1]-int(.40*w), q[2], q[3]-int(.40*w))); m = Image.new('L', plain.size, 0); ImageDraw.Draw(m).rectangle((30, 30, m.width-30, m.height-30), fill=255)
        b.paste(plain, (q[0], q[1]), m.filter(ImageFilter.GaussianBlur(14)))
    if who in FAIR:
        h = got[1]; m = Image.new('L', h.size, 255); d = ImageDraw.Draw(m); w = h.width
        d.polygon([(a*w, b*w) for a, b in FACE], fill=0)
        got[1] = dye(h, m.filter(ImageFilter.GaussianBlur(w/70)))
        if got[2]: got[2] = dye(got[2], Image.new('L', got[2].size, 255))
    for part, im in got.items():
        if not im: continue
        bx, by, bw, bh = BOX[part]; im = im.resize((bw, bh), Image.LANCZOS)
        if part == 2:
            # Colour runs on under the clear parts, so strands keep theirs at their edges.
            a = np.asarray(im).copy(); solid = a[..., 3] > 100
            if solid.any(): a[~solid, :3] = a[solid, :3].mean(0)
            im = Image.fromarray(a)
        else:
            a = np.asarray(im).copy(); a[..., 3] = 255
            if part == 0:
                hsv = np.asarray(im.convert('RGB').convert('HSV')).astype(float)/255; yy, xx = np.mgrid[0:bh, 0:bw]
                torso = (xx > .36*bw) & (xx < .64*bw) & (yy > .58*bh) & (yy < .74*bh)
                if who in SHIRT:
                    on = SHIRT[who](hsv[..., 0], hsv[..., 1], hsv[..., 2]) & (yy > .02*bh)
                    m = np.asarray(Image.fromarray((on*255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1))).astype(float)/255
                    grey = a[..., :3].astype(float).max(-1); grey = (grey/np.percentile(grey[torso & on], 80)*238).clip(0, 255)
                    a[..., :3] = (a[..., :3]*(1-m[..., None])+grey[..., None]*m[..., None]).astype('u1'); a[..., 3] = 255-m*127
                else: shirts[who] = [int(c) for c in np.median(a[torso][:, :3], 0)]
            im = Image.fromarray(a)
        page.paste(im, (x+bx, y+by))
page.save(out+'/people.webp', quality=82, method=6, alpha_quality=85, exact=True)
for f in sorted(glob.glob(folk+'/*.json')):
    J = json.load(open(f)); name = J['name']; x, y = corner(people.index(J['avatar'])); lods = []
    for lod in range(3):
        d = open(f'{folk}/{name}.{lod}.raw', 'rb').read(); nv, ni = struct.unpack_from('<II', d)
        a = np.frombuffer(d, dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('uv', '<u2', 2), ('e', 'u1', 4)], count=nv, offset=8)
        UV = np.zeros((nv, 2))
        for part, (bx, by, bw, bh) in BOX.items():
            m = a['e'][:, 0] == part; UV[m] = place(a['uv'][m]/16383, (x+bx, y+by, bw, bh), psize)
        N = a['n'].astype(float); N = N/np.maximum(1, np.linalg.norm(N, axis=1, keepdims=True))*127
        lods.append(add(a['p'], UV, np.round(N), np.c_[a['e'], np.zeros(nv)], np.frombuffer(d, '<u4', ni, 8+a.itemsize*nv)))
    meshes[name] = dict(lods=lods, skull=J['skull'], shirt=shirts.get(J['avatar']), woman='Female' in J['avatar'])
head = json.dumps(dict(white=[round(c) for c in white], meshes=meshes), separators=(',', ':')).encode(); head += b' '*(-len(head) % 4)
open(out+'/kit.bin', 'wb').write(struct.pack('<I', len(head))+head+blob)
print('KIT', len(blob), people, shirts)
