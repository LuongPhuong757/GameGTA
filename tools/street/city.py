# Packs one city's own vehicles and street props, made by bake.py, beside
# the shared kit: <city>.bin (the meshes, as pack.py tells), <city>.webp (its
# vehicles) and <city>-props.webp.
#   python -I tools/street/city.py <city> <vehicles folder> <this city's folder> <out folder>
import json, struct, sys
import numpy as np
from PIL import Image
city, cars, own, out = sys.argv[1:5]
W, H = 4096, 2048
# Each vehicle's square on the sheet: corner and side. The corner past
# (.75, .5) holds the plain colours, where kit.js looks for them.
SHEETS = {
    city: ((W, H), {'bus': (0, 0, 1024), 'taxi': (1024, 0, 1024), 'sedan': (2048, 0, 1024), 'suv': (3072, 0, 1024),
        'truck': (0, 1024, 1024), 'van': (1024, 1024, 1024), 'police': (2048, 1024, 512), 'ambulance': (2560, 1024, 512), 'hatch': (2048, 1536, 512), 'mpv': (2560, 1536, 512)}),
    city+'-props': ((2048, 1024), {'hotdog': (0, 0, 1024), 'hydrant': (1024, 0, 512), 'mailbox': (1536, 0, 512), 'newsbox': (1024, 512, 512), 'bags': (1536, 512, 256),
        'bench': (1792, 512, 256), 'shelter': (1536, 768, 256), 'basket': (1792, 768, 256)})}
SHARED = ('sedan', 'suv', 'hatch', 'mpv')
blob, meshes = bytearray(), {}
white = [(3072+64)/W*65535, (1024+64)/H*65535]
for sheet, (size, cells) in SHEETS.items():
    page = np.zeros((size[1], size[0], 4), 'u1'); page[..., 3] = 255
    if sheet == city: page[1024:1152, 3072:3328] = 255; page[1024:1152, 3200:3328, 3] = 128
    for name, (x, y, c) in cells.items():
        at = f"{cars if name in SHARED else own}/{name}"
        page[y:y+c, x:x+c, :3] = np.asarray(Image.open(at+'.png').convert('RGB').resize((c, c), Image.LANCZOS))
        page[y:y+c, x:x+c, 3] = 255-np.asarray(Image.open(at+'.mask.png').convert('L').resize((c, c))).astype(float)*(127/255)
        J = json.load(open(at+'.json')); lods = []
        roles = np.array([[r[0], round(r[2]*100)] for r in J['roles']])
        for lod in (0, 1):
            f = open(f'{at}.{lod}.raw', 'rb').read(); nv, ni = struct.unpack_from('<II', f)
            a = np.frombuffer(f, [('p', '<i2', 3), ('n', 'i1', 3), ('uv', '<u2', 2), ('r', 'u1'), ('w', 'u1')], nv, 8); I = np.frombuffer(f, '<u4', ni, 8+a.itemsize*nv)
            N = a['n'].astype(float); N = N/np.maximum(1, np.linalg.norm(N, axis=1, keepdims=True))*127
            uv = a['uv']/16383; v = np.zeros(nv, [('p', '<i2', 3), ('uv', '<u2', 2), ('n', 'i1', 3), ('e', 'u1', 5), ('_', 'u1', 6)])
            v['p'], v['n'] = a['p'], np.round(N)
            v['uv'] = np.stack([(x+1+uv[:, 0]*(c-2))/size[0], (y+1+(1-uv[:, 1])*(c-2))/size[1]], 1).clip(0, 1)*65535
            v['e'][:, 0], v['e'][:, 1], v['e'][:, 2] = roles[a['r'], 0], roles[a['r'], 1], a['w']
            assert v.itemsize == 24 and nv < 65536
            at0 = len(blob); blob.extend(v.tobytes()); ix = len(blob); blob.extend(I.astype('<u2').tobytes()); blob.extend(b'\0'*(-len(blob) % 4))
            lods.append([at0, nv, ix, ni])
        meshes[name] = dict(lods=lods, axles=[[round(z, 4), round(r, 4)] for z, r in J['axles']], size=[round(q, 3) for q in J['size']])
    Image.fromarray(page).save(f'{out}/{sheet}.webp', quality=82, method=6, alpha_quality=80, exact=True)
head = json.dumps(dict(white=[round(c) for c in white], meshes=meshes), separators=(',', ':')).encode(); head += b' '*(-len(head) % 4)
open(f'{out}/{city}.bin', 'wb').write(struct.pack('<I', len(head))+head+blob)
print('CITY', city, len(blob), {k: v['size'] for k, v in meshes.items()})
