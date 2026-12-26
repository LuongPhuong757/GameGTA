# The people of the streets, made in a background Blender from Microsoft
# Rocketbox avatars (MIT): each set in the pose the city's walkers are bound
# in (src/world/sidewalk/pattern.js), or seated on a motorbike, and cut to
# two meshes. Their own sheets are kept; pack.mjs lays them side by side.
#   blender -b --factory-startup --python tools/street/people.py -- <people.json> <folder of avatars> <out folder> <name ...>
import bpy, json, math, os, struct, sys
import numpy as np
from mathutils import Matrix, Vector, Quaternion
args = sys.argv[sys.argv.index('--')+1:]
spec, src, out = json.load(open(args[0])), args[1], args[2]
# The walkers' joints (pattern.js): thigh 3/6, shoulder 9/12, each with the two below it.
HIP, SHOULDER, ELBOW, WRIST, KNEE, ANKLE, HEAD = .981, 1.414, 1.09, .809, .536, .091, 1.544

def joint(bone):
    n = bone.replace('Bip01 ', '')
    side = 0 if n.startswith('L ') else 3 if n.startswith('R ') else None
    if side is not None:
        n = n[2:]
        if n.startswith('Clavicle'): return 1
        if n.startswith('UpperArm'): return 9+side
        if n.startswith('Forearm'): return 10+side
        if n.startswith(('Hand', 'Finger')): return 11+side
        if n.startswith('Thigh'): return 3+side
        if n.startswith('Calf'): return 4+side
        return 5+side
    if n == 'Pelvis': return 0
    if n.startswith(('Spine', 'Neck')): return 1
    return 2

def ik(a, b, l1, l2, pole):
    d = b-a; L = min(d.length, (l1+l2)*.999); u = d.normalized(); b = a+u*L
    x = (l1*l1-l2*l2+L*L)/(2*L); h = math.sqrt(max(0, l1*l1-x*x))
    p = (pole-u*pole.dot(u)).normalized()
    return a+u*x+p*h, b

def build(who):
    S = spec[who]; avatar = S['avatar']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f'{src}/{avatar}__{avatar}.fbx')
    arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    ob = max((o for o in bpy.context.scene.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
    # Game axes: x to the person's left, y up, z the way they face.
    G = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    at = {b.name.replace('Bip01 ', ''): G @ arm.matrix_world @ b.head_local for b in arm.data.bones}
    W = G @ ob.matrix_world
    me = ob.data
    P = np.array([W @ v.co for v in me.vertices])
    k = 1.79/P[:, 1].max()
    P *= k; at = {n: v*k for n, v in at.items()}
    names = [g.name for g in ob.vertex_groups]
    T = {}
    def rigid(bones, R, p, q, scale=None):
        # p goes to q, turned by R (and stretched first along `scale`: axis, amount).
        M = R.to_matrix().to_4x4()
        if scale:
            M = M @ Matrix.Scale(scale[1], 4, scale[0])
        T_ = Matrix.Translation(q) @ M @ Matrix.Translation(-p)
        for b in bones: T[b] = T_
    side = lambda s, *l: [f'{s} {x}' for x in l]
    fingers = lambda s: [n[6:] for n in names if n.startswith(f'Bip01 {s} Finger')]
    torso = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'L Clavicle', 'R Clavicle']
    skull = [n[6:] for n in names if joint(n) == 2]
    down = Vector((0, -1, 0))
    mid = (at['L UpperArm']+at['R UpperArm'])/2
    turn = lambda a, b: a.normalized().rotation_difference(b.normalized())
    sit = S.get('sit')
    shoulder = abs(at['L UpperArm'].x)
    if not sit:
        lift = Vector((0, SHOULDER-mid.y, -mid.z))
        rigid(torso+skull, Quaternion(), Vector(), lift)
        for s, sign in (('L', 1), ('R', -1)):
            a, e, w = at[s+' UpperArm'], at[s+' Forearm'], at[s+' Hand']
            q1 = turn(e-a, down); rigid(side(s, 'UpperArm'), q1, a, Vector((a.x, SHOULDER, 0)), ((e-a).normalized(), (SHOULDER-ELBOW)/(e-a).length))
            # The forearm hangs from the upper arm's turn, so its sleeve does not twist.
            q2 = turn(q1 @ (w-e), down) @ q1; rigid(side(s, 'Forearm'), q2, e, Vector((a.x, ELBOW, 0)), ((w-e).normalized(), (ELBOW-WRIST)/(w-e).length))
            rigid(side(s, 'Hand')+fingers(s), q2, w, Vector((a.x, WRIST, 0)))
            h, n, f = at[s+' Thigh'], at[s+' Calf'], at[s+' Foot']
            top = h.y+lift.y; x = h.x
            q = turn(n-h, down); rigid(side(s, 'Thigh'), q, h, Vector((x, top, 0)), ((n-h).normalized(), (top-KNEE)/(n-h).length))
            q = turn(f-n, down); rigid(side(s, 'Calf'), q, n, Vector((x, KNEE, 0)), ((f-n).normalized(), (KNEE-ANKLE)/(f-n).length))
            rigid(side(s, 'Foot', 'Toe0'), Quaternion(), f, Vector((x, ANKLE, 0)))
    else:
        # Seated: hips, a lean of the back, hands to the grips, feet to the boards.
        hip = (at['L Thigh']+at['R Thigh'])/2; seat = Vector(sit['hip'])
        lean = Quaternion((1, 0, 0), math.radians(sit.get('lean', 8)))
        rigid(torso, lean, hip, seat)
        base = seat+lean @ (at['Head']-hip)
        look = Quaternion((0, 1, 0), math.radians(sit.get('look', 0))) @ Quaternion((1, 0, 0), math.radians(sit.get('nod', 2)))
        rigid(skull, look, at['Head'], base)
        rigid(['Neck'], look.slerp(lean, .5), at['Neck'], seat+lean @ (at['Neck']-hip))
        for s, sign in (('L', 1), ('R', -1)):
            a, e, w = at[s+' UpperArm'], at[s+' Forearm'], at[s+' Hand']
            A = seat+lean @ (a-hip); g = sit['hand']; H = Vector((g[0]*sign, g[1], g[2]))
            E, H = ik(A, H, (e-a).length, (w-e).length, Vector((sign*.75, -1, -.35)))
            q1 = turn(lean @ (e-a), E-A) @ lean; rigid(side(s, 'UpperArm'), q1, a, A)
            q2 = turn(q1 @ (w-e), H-E) @ q1; rigid(side(s, 'Forearm'), q2, e, E)
            rigid(side(s, 'Hand'), q2, w, H)
            # The palm turned down over the grip, fingers closed round it.
            m = at[s+' Finger2']; q3 = turn(q2 @ (m-w), Vector((-sign*.12, -.28, 1)).normalized()) @ q2
            rigid(side(s, 'Hand'), q3, w, H)
            up = at[s+' Finger1']-at[s+' Finger4']; axis = (q3 @ up).normalized()
            for f in ('1', '2', '3', '4'):
                p = at[f'{s} Finger{f}']; P0 = H+q3 @ (p-w); q = q3; prev = p
                for j, bend in (('', 48), ('1', 70), ('2', 45)):
                    b = f'{s} Finger{f}{j}'
                    if b not in at: continue
                    P0 = P0+q @ (at[b]-prev); prev = at[b]
                    cand = [Quaternion(axis, math.radians(bend*z)) @ q for z in (1, -1)]
                    # Whichever way closes downward.
                    tip = (at[b]-w).normalized()
                    q = min(cand, key=lambda c: (c @ tip).y+.35*(c @ tip).z)
                    rigid([b], q, at[b], P0)
            for j in ('0', '01', '02'):
                b = f'{s} Finger{j}'
                if b in at: rigid([b], q3, w, H)
            h, n, f = at[s+' Thigh'], at[s+' Calf'], at[s+' Foot']
            A = seat+Vector((h.x, 0, 0)); F = Vector((sit['foot'][0]*sign, sit['foot'][1]+f.y, sit['foot'][2]))
            N, F = ik(A, F, (n-h).length, (f-n).length, Vector((sign*sit.get('knee', .28), .5, 1)))
            rigid(side(s, 'Thigh'), turn(n-h, N-A), h, A); rigid(side(s, 'Calf'), turn(f-n, F-N), n, N)
            rigid(side(s, 'Foot', 'Toe0'), Quaternion((0, 1, 0), math.radians(sign*8)), f, F)
    M = {b: np.array(m) for b, m in T.items()}
    new, H4 = np.zeros_like(P), np.c_[P, np.ones(len(P))]
    for i, v in enumerate(me.vertices):
        total = 0
        for g in v.groups:
            m = M.get(names[g.group][6:])
            if m is None or g.weight <= 0: continue
            new[i] += g.weight*(m @ H4[i])[:3]; total += g.weight
        new[i] = new[i]/total if total else P[i]
    skull_at = np.array(T['Head']) @ np.append(np.array(at['Head'])+(0, .098, .022), 1)
    if sit:
        # Hair is pressed down under the half helmet every rider wears.
        for i, v in enumerate(me.vertices):
            if not v.groups or joint(names[max(v.groups, key=lambda g: g.weight).group]) != 2: continue
            r = new[i]-skull_at[:3]
            if r[1] > -.02:
                far = math.sqrt((r[0]/.093)**2+(r[1]/.118)**2+(r[2]/.112)**2)
                if far > 1 and r[2] < .07: new[i] = skull_at[:3]+r/far
            elif r[2] < -.12: new[i][2] = skull_at[2]-.12
    ob.modifiers.clear(); ob.parent = None; ob.matrix_world = Matrix.Identity(4)
    for v, p in zip(me.vertices, new): v.co = (p[0], -p[2], p[1])
    if me.shape_keys: ob.shape_key_clear()
    me.update()
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    if hasattr(me, 'has_custom_normals') and me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth()
    sheet = {}
    for i, m in enumerate(me.materials): sheet[i] = 0 if '_body' in m.name else 1 if '_head' in m.name else 2
    tris = lambda: sum(len(p.vertices)-2 for p in me.polygons)
    counts = []
    for lod, want in enumerate(S.get('tris', [5200, 1500, 450])):
        if tris() > want:
            m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = want/tris(); m.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=m.name)
        me.calc_loop_triangles(); uv = me.uv_layers.active.data; nn = me.corner_normals
        seen, verts, index = {}, [], []
        for t in me.loop_triangles:
            for l in t.loops:
                vi = me.loops[l].vertex_index; v = me.vertices[vi]; n = nn[l].vector; u = uv[l].uv
                w = {}
                for g in v.groups:
                    name_ = names[g.group]; j = joint(name_)
                    if name_ == 'Bip01 Spine': w[0] = w.get(0, 0)+g.weight*.5; w[1] = w.get(1, 0)+g.weight*.5
                    else: w[j] = w.get(j, 0)+g.weight
                pair = sorted(w.items(), key=lambda x: -x[1])[:2] or [(0, 1)]
                if len(pair) < 2: pair.append((pair[0][0], 0))
                b = pair[1][1]/max(1e-6, pair[0][1]+pair[1][1])
                key = (round(v.co.x*2000), round(v.co.z*2000), round(-v.co.y*2000), round(n.x*63)*2, round(n.z*63)*2, round(-n.y*63)*2, round((u.x%1)*16383), round((u.y%1)*16383), sheet[t.material_index], pair[0][0], pair[1][0], round(b*255))
                i = seen.get(key)
                if i is None: i = seen[key] = len(verts); verts.append(key)
                index.append(i)
        with open(f'{out}/{who}.{lod}.raw', 'wb') as f:
            f.write(struct.pack('<II', len(verts), len(index)))
            for v in verts: f.write(struct.pack('<3h3b2H4B', *v))
            f.write(struct.pack(f'<{len(index)}I', *index))
        counts.append((len(verts), len(index)//3))
    json.dump(dict(name=who, avatar=avatar, shoulder=shoulder, sit=bool(sit), skull=[round(float(x), 4) for x in skull_at[:3]]), open(f'{out}/{who}.json', 'w'))
    print('MAN', who, counts, 'shoulder', round(shoulder, 3))
for who in args[3:] or spec: build(who)
