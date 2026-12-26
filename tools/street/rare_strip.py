# The first step for a rare car (rare.json): a downloaded model of hundreds
# of thousands of triangles, made ready for bake.py. Its parts are told
# apart by what they are, whatever bears a maker's mark is taken off, its
# pictures are left behind (each face keeps one plain colour), and all that
# is never seen from outside goes: the cabin, the engine, the underside.
# Beside <type>.blend it leaves <type>.item.json, which bake.py goes by.
#   blender -b --factory-startup --python tools/street/rare_strip.py -- <rare.json> <type> <folder of models> <out folder>
import bpy, bmesh, json, math, re, sys
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
file, name, models, out = sys.argv[sys.argv.index('--')+1:][:4]
K = json.load(open(file))[name]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'{models}/{name}.glb')
bpy.context.view_layer.update()
scene = bpy.context.scene
parts = [o for o in scene.objects if o.type == 'MESH']
hit = lambda rules, o, m: next((r for r in rules if re.search(r if isinstance(r, str) else r[0], o.name+' / '+(m.name if m else ''))), None)

# At its true size, on the ground, its middle at nought; its nose at -y.
def bounds():
    lo, hi = Vector((1e9,)*3), Vector((-1e9,)*3)
    for o in parts:
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            for i in range(3): lo[i] = min(lo[i], p[i]); hi[i] = max(hi[i], p[i])
    return lo, hi
lo, hi = bounds(); s = K['length']/(hi.y-lo.y)
fit = Matrix.Scale(s, 4) @ Matrix.Translation((-(lo.x+hi.x)/2, -(lo.y+hi.y)/2, -lo.z))

# A face's colour: its material's, times its picture's there and its corners' own.
pictures = {}
def picture(image):
    if image.name not in pictures:
        w, h = image.size; a = np.empty(w*h*4, np.float32); image.pixels.foreach_get(a); a = a.reshape(h, w, 4).copy()
        if image.colorspace_settings.name == 'sRGB': a[..., :3] **= 2.2
        pictures[image.name] = a
    return pictures[image.name]
def source(m):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not b: return (.5, .5, .5), None, False, 0
    c, image, corners, base = b.inputs['Base Color'], None, False, np.ones(3)
    todo = [l.from_node for l in c.links]
    if not todo: base = np.array(c.default_value[:3])
    while todo:
        n = todo.pop()
        if n.type == 'TEX_IMAGE': image = n.image; continue
        if n.type in ('VERTEX_COLOR', 'ATTRIBUTE'): corners = True; continue
        for i in n.inputs:
            if i.links: todo += [l.from_node for l in i.links]
            elif i.type == 'RGBA' and n.type in ('MIX', 'MIX_RGB'): base = base*np.array(i.default_value[:3])
    return base, image, corners, b.inputs['Metallic'].default_value

verts, faces, cols, kinds, whose, tags, names, told = [], [], [], [], [], [], [], {}
base = 0
for o in parts:
    mats = list(o.data.materials) or [None]
    keep = [not hit(K['drop'], o, m) for m in mats]
    if not any(keep): continue
    me = o.data.copy(); M = fit @ o.matrix_world
    if len(me.polygons) > K.get('heavy', 1e9)/4 and K.get('pre'):
        # Far finer than will ever be seen: thinned first, piece by piece.
        o.data = me; mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = K['pre']; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.transform(M)
    if M.determinant() < 0: me.flip_normals()
    me.calc_loop_triangles(); T = len(me.loop_triangles)
    if not T: continue
    co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co)
    tv = np.empty(T*3, np.int32); me.loop_triangles.foreach_get('vertices', tv); tl = np.empty(T*3, np.int32); me.loop_triangles.foreach_get('loops', tl)
    mi = np.empty(T, np.int32); me.loop_triangles.foreach_get('material_index', mi); mi = np.minimum(mi, len(mats)-1)
    c = np.zeros((T, 3), np.float32); k = np.zeros(T, np.int32); on = np.ones(T, bool)
    for i, m in enumerate(mats):
        at = mi == i; on &= ~at | keep[i]
        if not at.any() or not keep[i]: continue
        colour, image, corners, metal = source(m) if m else ((.5, .5, .5), None, False, 0)
        col = np.tile(np.array(colour, np.float32), (at.sum(), 1))
        if corners and me.color_attributes:
            a = me.color_attributes[0]; v = np.empty(len(a.data)*4, np.float32); a.data.foreach_get('color', v); v = v.reshape(-1, 4)[:, :3]
            col = col*v[(tl if a.domain == 'CORNER' else tv).reshape(-1, 3)[at]].mean(1)
        if image and image.size[0] and me.uv_layers.active:
            uv = np.empty(len(me.loops)*2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[tl.reshape(-1, 3)[at]].mean(1) % 1
            p = picture(image); col = col*p[(uv[:, 1]*p.shape[0]).astype(int) % p.shape[0], (uv[:, 0]*p.shape[1]).astype(int) % p.shape[1], :3]
        r = hit(K['roles'], o, m); role = r[1] if r else 'metal' if metal > .5 and np.mean(colour) > .25 else 'trim'
        if r and len(r) > 2: col[:] = r[2]
        if role not in names: names.append(role)
        k[at] = names.index(role); c[at] = col
        told[(m.name if m else '-')] = role
    whose.append((mi+len(tags))[on]); tags += [o.name+' / '+(m.name if m else '-') for m in mats]
    verts.append(co.reshape(-1, 3)); faces.append(tv.reshape(-1, 3)[on]+base); cols.append(c[on]); kinds.append(k[on]); base += len(co)//3
W = np.concatenate(whose)
V, F, C, R = np.concatenate(verts), np.concatenate(faces), np.concatenate(cols), np.concatenate(kinds)
# Asked for: what stands in each box, to find a badge by name.
for box in json.loads(sys.argv[-1]) if sys.argv[-1].startswith('[') else []:
    a = np.array(box).reshape(3, 2); n = np.bincount(W[np.logical_and(V[F] >= a[:, 0], V[F] <= a[:, 1]).all((1, 2))], minlength=len(tags))
    print('IN', box, [(tags[i], int(n[i])) for i in np.argsort(-n)[:9] if n[i]])
code = lambda role: names.index(role) if role in names else names.append(role) or len(names)-1
def lies(box):
    a = np.array(box[:6]).reshape(3, 2); return np.logical_and(V[F] >= a[:, 0], V[F] <= a[:, 1]).all((1, 2))
# The loose pieces it is made of: a number a face.
def pieces():
    _, w = np.unique(np.round(V*2000).astype(np.int64), axis=0, return_inverse=True); w = w.ravel()[F]; l = np.arange(w.max()+1)
    while True:
        m = l[w].min(1); was = l.copy(); np.minimum.at(l, w.ravel(), np.repeat(m, 3)); l = l[l]; l = l[l]
        if (l == was).all(): break
    p = np.unique(l[w[:, 0]], return_inverse=True)[1].ravel(); n = p.max()+1
    lo, hi = np.full((n, 3), 1e9), np.full((n, 3), -1e9); np.minimum.at(lo, p, V[F].min(1)); np.maximum.at(hi, p, V[F].max(1))
    return p, lo, hi
def only(on):
    global F, C, R, W
    F, C, R, W = F[on], C[on], R[on], W[on]
# Marks: whatever loose piece stands wholly in a box, [x0, x1, y0, y1, z0, z1]
# and the roles meant; `both` sides of the car alike.
p, lo, hi = pieces(); gone = np.zeros(len(F), bool)
for box in K.get('marks', []):
    for x in ([box[:2], [-box[1], -box[0]]] if box[0] > 0 else [box[:2]]):
        a = np.array(x+box[2:6]).reshape(3, 2); g = ((lo >= a[:, 0]) & (hi <= a[:, 1])).all(1)[p] & np.isin(R, [code(r) for r in box[6:]]); gone |= g; print('MARK', x+box[2:], g.sum())
# And crumbs: pieces too small to be worth a triangle.
size = np.linalg.norm(hi-lo, axis=1)[p]
for role, d in K.get('crumbs', {}).items(): gone |= (R == code(role)) & (size < d)
only(~gone); p, lo, hi = pieces()
# Faces cut out one by one.
for box in K.get('cut', []): g = lies(box) & np.isin(R, [code(r) for r in box[6:]]); print('CUT', box, g.sum()); only(~g)
p, lo, hi = pieces()
# Copied along x: the faces of a role in a box, for a row a badge stood in.
for box, role, shifts in K.get('copy', []):
    g = lies(box) & (R == code(role)); used, flat = np.unique(F[g], return_inverse=True); flat = flat.ravel(); was = C[g]; print('COPY', g.sum())
    for d in shifts: F = np.concatenate([F, flat.reshape(-1, 3)+len(V)]); V = np.concatenate([V, V[used]+np.array([d, 0, 0], np.float32)]); C = np.concatenate([C, was]); R = np.concatenate([R, np.full(len(flat)//3, code(role))]); W = np.concatenate([W, np.zeros(len(flat)//3, W.dtype)])
p, lo, hi = pieces()
# A smooth surface through a role's points round a box, looked at along one
# way (0 1 2). Pressed marks have their points moved to it, and a hole
# where a badge sat is patched with a sheet of it, a hair outside. `crease`:
# the nose has a ridge down its middle.
def smooth(box):
    a, k, role = np.array(box[:6]).reshape(3, 2), box[6], code(box[7]); mine = np.unique(F[R == role]); q = V[mine]; u, v = [i for i in range(3) if i != k]
    inside = ((q >= a[:, 0]) & (q <= a[:, 1])).all(1); wide = a.copy(); m = box[9] if len(box) > 9 else .05; wide[u] += (-m, m); wide[v] += (-m, m); wide[k] += (-.03, .03)
    ring = ((q >= wide[:, 0]) & (q <= wide[:, 1])).all(1) & ~inside; c = a.mean(1)
    form = lambda t: np.stack([np.ones(len(t)), t[:, u]-c[u], t[:, v]-c[v], (t[:, u]-c[u])**2, (t[:, v]-c[v])**2, (t[:, u]-c[u])*(t[:, v]-c[v]), np.abs(t[:, u]-c[u])*K.get('crease', 0)], 1)
    fit_ = np.linalg.lstsq(form(q[ring]), q[ring][:, k], rcond=None)[0]; print('SMOOTH', box, inside.sum(), ring.sum()); return mine[inside], (lambda t: form(t) @ fit_), a, u, v
for box in K.get('press', []): i, at, *_ = smooth(box); V[i, box[6]] = at(V[i])
sheets = []
for box in K.get('patch', []):
    _, at, a, u, v = smooth(box); n = 6; q = np.zeros((n*n, 3), np.float32); g = np.linspace(0, 1, n)
    q[:, u] = np.repeat(a[u, 0]+g*(a[u, 1]-a[u, 0]), n); q[:, v] = np.tile(a[v, 0]+g*(a[v, 1]-a[v, 0]), n); q[:, box[6]] = at(q)+box[8]
    f = [t for i in range(n-1) for j in range(n-1) for t in ((i*n+j, i*n+n+j, i*n+n+j+1), (i*n+j, i*n+n+j+1, i*n+j+1))]
    t = q[list(f[0])]; f = f if np.cross(t[1]-t[0], t[2]-t[0])[box[6]]*box[8] > 0 else [(x, z, y) for x, y, z in f]
    sheets.append((q, f, box[7]))
# Tail lamps are red, whatever the model has.
if 'red' in K: g = (R == code('lamp')) & (V[F][:, :, 1].mean(1) > K['red']); C[g] = np.array([.6, .012, .02])*(.25+.75*np.clip(C[g].mean(1), 0, 1))[:, None]

# The wheels: where each stands, from its tyre.
tyre = code('tyre' if 'tyre' in names else 'rim'); T = V[F[R == tyre]].reshape(-1, 3); wheels = []
for sx in (1, -1):
    for sy in (1, -1):
        q = T[(T[:, 0]*sx > 0) & (T[:, 1]*sy > 0)]; rad = (q[:, 2].max()-q[:, 2].min())/2; y = (q[:, 1].min()+q[:, 1].max())/2; z = q[:, 2].min()+rad
        x = np.abs(q[:, 0]); d = np.hypot(q[:, 1]-y, q[:, 2]-z); wheels.append((sx, y, z, rad, x.min(), x.max(), d.min()))
print('WHEELS', [[round(float(v), 3) for v in w] for w in wheels])
new = [[], [], []]
def add(points, faces, role, colour):
    n = len(V)+sum(len(a) for a in new[0]); new[0].append(np.array(points, np.float32)); new[1].append(np.array(faces)+n); new[2].append((code(role), colour, len(faces)))
def lathe(w, line, n, role, colour, a0=0, a1=2*math.pi, flip=False):
    sx, y, z = w[:3]; m = len(line); pts = [(sx*x, y+r*math.cos(a0+(a1-a0)*i/n), z+r*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1) for x, r in line]; f = []
    for i in range(n):
        for j in range(m-1): a, b, c, d = i*m+j, i*m+j+1, i*m+m+j+1, i*m+m+j; f += [(a, b, c), (a, c, d)] if (sx > 0) != flip else [(a, c, b), (a, d, c)]
    add(pts, f, role, colour)
black, hub = (.012, .012, .013), K.get('hub')
centre = V[F].mean(1)
for w in wheels:
    sx, y, z, rad, x0, x1, r0 = w; far = np.hypot(V[F][:, :, 1]-y, V[F][:, :, 2]-z).max(1); side = centre[:, 0]*sx > x0
    # Whatever else lies within the tyre turns with it, bar the brakes.
    q = [code(r) for r in ('metal', 'trim', 'rim')]; pf = np.zeros(p.max()+1); np.maximum.at(pf, p, far); pn = np.full(p.max()+1, 9.); np.minimum.at(pn, p, V[F][:, :, 0].min(1)*sx if sx > 0 else (-V[F][:, :, 0]).min(1))
    if K.get('tyres', True): R[(pf[p] < rad*.93) & (pn[p] > x0-.02) & np.isin(R, q)] = code('rim')
    if hub:
        near = side & (far < hub) & np.isin(R, q); top = np.abs(V[F[near]][:, :, 0]).max() if near.any() else x1-.03; R[near] = -1
        lathe(w, [(top+.004, .0001), (top+.004, hub*.8), (top-.004, hub), (top-.03, hub*1.02)], 20, 'rim', K.get('cap', black), flip=True)
    if 'spokes' in K:
        # Its own wheel is too fine to be thinned: a plain one of as many
        # spokes stands in, two and two, with a lip and a dark dish behind.
        n, r1, tone = K['spokes'], rad*.72, K.get('tone', (.5, .5, .52)); R[side & (R == code('rim'))] = -1; a = hub*.9
        lathe(w, [(x1-.05, r1-.03), (x1-.022, r1-.022), (x1-.012, r1-.008), (x1-.016, r1+.012)], 40, 'rim', tone, flip=True)
        lathe(w, [(x0+.09, .0001), (x0+.09, r1-.03), (x1-.05, r1-.03)], 24, 'rim', black, flip=True)
        for i in range(n):
            t = 2*math.pi*(i+(.17 if i % 2 else -.17))/n; e, q = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)); pts = []
            for r, h, x in ((a, .0065, x1-.034), ((a+r1)/2, .006, x1-.045), (r1-.012, .008, x1-.024)):
                for d, back in ((-h, .03), (-h*.7, 0), (h*.7, 0), (h, .03)): pts.append((sx*(x-back), y+e[0]*r+q[0]*d, z+e[1]*r+q[1]*d))
            f = [c for i0 in (0, 4) for j in range(3) for c in ((i0+j, i0+j+1, i0+j+5), (i0+j, i0+j+5, i0+j+4))]
            add(pts, [(p0, p2, p1) if sx < 0 else (p0, p1, p2) for p0, p1, p2 in f], 'rim', tone)
    if K.get('tyres', True) and tyre == code('tyre'):
        R[side & (R == tyre)] = -1; r0 = K.get('bead', max(r0, rad*.66)); lathe(w, [(x1-.03, r0-.004), (x1-.008, r0+.006), (x1, (r0+rad)/2), (x1-.008, rad-.022), (x1-.03, rad-.003), (x1-.07, rad), (x0+.07, rad), (x0+.03, rad-.003), (x0, rad-.03)], 36, 'tyre', black, flip=True)
    if K.get('calipers') and 'caliper' in names:
        # Lettered brakes give way to plain ones, where they were.
        g = (R == code('caliper')) & (centre[:, 0]*sx > 0) & (np.abs(centre[:, 1]-y) < rad); q = V[F[g]].reshape(-1, 3); R[g] = -1
        d = np.hypot(q[:, 1]-y, q[:, 2]-z); t = np.arctan2(q[:, 2]-z, q[:, 1]-y); m = np.arctan2(np.sin(t).mean(), np.cos(t).mean()); t = np.angle(np.exp(1j*(t-m)))
        (a0, a1), (d0, d1), out_ = m+np.percentile(t, [4, 96]), np.percentile(d, [8, 97]), (q[:, 0]*sx).max()+.003
        lathe(w, [(out_-.05, d0), (out_-.006, d0+.004), (out_, d0+.014), (out_, d1-.014), (out_-.006, d1-.004), (out_-.05, d1)], 9, 'caliper', K['calipers'], a0, a1, flip=True)
    # A dark well behind and over it: no looking through to the far side.
    lathe(w, [(x0-.015, .0001), (x0-.015, rad*1.03)], 20, 'well', black, flip=True)
    lathe(w, [(x0-.015, rad*K.get('well', 1.05)), (x1-.05, rad*K.get('well', 1.05))], 12, 'well', black, -.15, math.pi+.15)
only(R >= 0)
# Dark blocks inside the body, for what its openings would show.
for x0, x1, y0, y1, z0, z1 in K.get('core', []):
    q = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)]
    add(q, [t for a, b, c, d in f for t in ((a, b, c), (a, c, d))], 'well', black)
V = np.concatenate([V]+new[0]); F = np.concatenate([F]+new[1]); R = np.concatenate([R]+[np.full(n, r) for r, c, n in new[2]]); C = np.concatenate([C]+[np.tile(np.array(c, np.float32), (n, 1)) for r, c, n in new[2]])
mid = V[F].mean(1); mine = np.zeros(len(F), bool); mine[len(F)-sum(n for _, _, n in new[2]):] = True
print('ROLES', told)

# Seen from outside: some straight way out of the face's middle, level or up.
tree = BVHTree.FromPolygons(V.tolist(), F.tolist())
ways = []
for i in range(40):
    z = -.12+1.12*(i+.5)/40; a = i*2.39996; r = math.sqrt(max(0, 1-z*z)); ways.append(Vector((r*math.cos(a), r*math.sin(a), z)))
ways = [ways[(i*17) % 40] for i in range(40)]
seen = mine.copy()
for i, p in enumerate(mid.tolist()):
    if seen[i]: continue
    p = Vector(p); n = 0
    for w in ways:
        if tree.ray_cast(p+w*.004, w)[0] is None:
            n += 1
            if n >= K.get('open', 2): seen[i] = True; break
print('SEEN', seen.sum(), 'of', len(seen))
F, C, R = F[seen], C[seen], R[seen]
# The patches last, or what lies half behind one would be taken as hidden.
for q, f, role in sheets: F = np.concatenate([F, np.array(f)+len(V)]); V = np.concatenate([V, q]); R = np.concatenate([R, np.full(len(f), code(role))]); C = np.concatenate([C, np.full((len(f), 3), .8, np.float32)])

# One object a role, each cut to its share.
for o in list(scene.objects): bpy.data.objects.remove(o)
def material(role):
    m = bpy.data.materials.new('r_'+role); m.use_nodes = True; n = m.node_tree.nodes; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    if role != 'paint': a = n.new('ShaderNodeAttribute'); a.attribute_name = 'col'; m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (.8, .8, .8, 1)
    return m
for i, role in enumerate(names):
    f = F[R == i]
    if not len(f): continue
    used, flat = np.unique(f, return_inverse=True)
    me = bpy.data.meshes.new(role); me.from_pydata(V[used].tolist(), [], flat.reshape(-1, 3).tolist())
    a = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.repeat(np.hstack([C[R == i], np.ones((len(f), 1), np.float32)]), 3, 0).ravel().astype(np.float32))
    o = bpy.data.objects.new(role, me); scene.collection.objects.link(o); me.materials.append(material(role))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=K.get('weld', {}).get(role, .0008)); bmesh.ops.dissolve_degenerate(bm, dist=.0003, edges=bm.edges)
    loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    n = len(me.polygons); most = K['share'].get(role, K['share'].get('*', 2000))
    if n > most:
        bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = most/n; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    print('ROLE', role, n, 'to', len(me.polygons))
bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{name}.blend')
kinds = dict(paint='paint', glass='glass', lamp='light', metal='zinc', rim='zinc', disc='zinc', tyre='tar', well='tar')
json.dump(dict(name=name, file=name+'.blend', length=K['length'], texture=1024, tris=K.get('tris', [26000, 6000]), wheel_parts=['r_rim', 'r_tyre'],
    roles={'r_'+r: [kinds.get(r, 'iron'), int(r == 'paint'), int(r == 'lamp')] for r in names}), open(f'{out}/{name}.item.json', 'w'))
