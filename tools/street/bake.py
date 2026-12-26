# One detailed vehicle or prop for the streets, made in a background Blender
# from a downloaded model: parts sorted by what they are made of, cut to two
# meshes, unwrapped once, and its colour baked with the shade of its seams.
#   blender -b --factory-startup --python tools/street/bake.py -- <item.json> <folder of models> <out folder>
import bpy, bmesh, json, math, os, struct, sys
from mathutils import Matrix, Vector
item_file, models, out = sys.argv[sys.argv.index('--')+1:][:3]
K = json.load(open(item_file))
KIND = dict(paint=3, iron=4, zinc=5, wood=6, tar=7, glass=8, cloth=9, ceramic=14, light=15)
name, SIZE = K['name'], K.get('texture', 1024)
bpy.ops.wm.read_factory_settings(use_empty=True)
(bpy.ops.wm.open_mainfile if K['file'].endswith('.blend') else bpy.ops.import_scene.gltf)(filepath=os.path.join(models, K['file']))
scene = bpy.context.scene

# The parts wanted: all, or those under one parent (a pack of cars).
root = bpy.data.objects.get(K['root']) if K.get('root') else None
bpy.context.view_layer.update()
if root:
    # A pack keeps the wheels of a car beside it: those that stand under it are its own.
    parts = [o for o in root.children_recursive if o.type == 'MESH']
    back = root.matrix_world.inverted()
    box = [back @ o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
    lo, hi = [min(p[i] for p in box) for i in range(3)], [max(p[i] for p in box) for i in range(3)]
    for o in scene.objects:
        if o.type != 'MESH' or o in parts or not any(m and K['gather'] in m.name for m in o.data.materials): continue
        c = back @ o.matrix_world @ (sum((Vector(v) for v in o.bound_box), Vector())/8)
        if all(lo[i] <= c[i] <= hi[i] for i in (0, 2)): parts.append(o)
    stand = Matrix.Rotation(math.radians(K.get('stand', 0)), 4, 'X') @ back
else:
    stand = Matrix.Identity(4)
if not root: parts = [o for o in scene.objects if o.type == 'MESH']
bpy.context.view_layer.update()
# One thing out of several laid side by side: those whose middles stand in
# region [x0, x1, y0, y1], from the corner of the lot.
if K.get('region'):
    mid = {o: sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector())/8 for o in parts}
    corner = [min((o.matrix_world @ Vector(c))[i] for o in parts for c in o.bound_box) for i in (0, 1)]
    a = K['region']; parts = [o for o in parts if a[0] <= mid[o].x-corner[0] <= a[1] and a[2] <= mid[o].y-corner[1] <= a[3]]
drop = K.get('drop', [])
parts = [o for o in parts if not any(d in o.name or any(m and d in m.name for m in o.data.materials) for d in drop)]
for o in parts:
    M = stand @ o.matrix_world; o.data = o.data.copy(); o.parent = None
    o.data.transform(M); o.matrix_world = Matrix.Identity(4)
    if M.determinant() < 0: o.data.flip_normals()
for o in [o for o in scene.objects if o not in parts]: bpy.data.objects.remove(o)

# Turned to face -y (the game's +z), stood on the ground, at its true length.
turn = Matrix.Rotation(math.radians(K.get('turn', 0)), 4, 'Z')
for o in parts: o.data.transform(turn)
def bounds(objects):
    lo, hi = Vector((1e9,)*3), Vector((-1e9,)*3)
    for o in objects:
        for v in o.data.vertices:
            for i in range(3): lo[i] = min(lo[i], v.co[i]); hi[i] = max(hi[i], v.co[i])
    return lo, hi
lo, hi = bounds(parts); s = K['height']/(hi.z-lo.z) if K.get('height') else K['length']/(hi.y-lo.y)
fit = Matrix.Scale(s, 4) @ Matrix.Translation((-(lo.x+hi.x)/2, -(lo.y+hi.y)/2, -lo.z))
for o in parts: o.data.transform(fit)

# What each part is: [kind, tinted, glow] by a piece of its material's or object's name.
def role(o, m):
    for key, r in K['roles'].items():
        if key in (m.name if m else '') or key == o.name: return r
    return K.get('other', ['iron', 0, 0])
roles, wheels = [], K.get('wheels')
def faces(o):
    return o.data.polygons
for o in parts:
    me = o.data
    for a in ('kind', 'spin'): me.attributes.new(a, 'INT', 'FACE')
    col = [role(o, m) for m in me.materials] or [role(o, None)]
    for p in me.polygons:
        r = col[min(p.material_index, len(col)-1)]
        if r not in roles: roles.append(r)
        me.attributes['kind'].data[p.index].value = roles.index(r)
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active; me = ob.data

# Wheels: whatever of the listed materials lies within the tyre of an axle.
names = K.get('wheel_parts', [])
axles = K.get('axles', [])
if names and not axles:
    for side in (-1, 1):
        pts = [me.vertices[v].co for p in me.polygons if any(n in me.materials[p.material_index].name for n in names) and p.center.y*side > 0 for v in p.vertices]
        ys = [p.y for p in pts]; axles.append(((min(ys)+max(ys))/2, max(p.z for p in pts)/2))
if axles:
    for p in me.polygons:
        m = me.materials[p.material_index].name if me.materials else ''
        for i, (y, r) in enumerate(axles):
            if (m in names if K.get('exact') else any(n in m for n in names)) and (p.center.y-y)**2+(p.center.z-r)**2 < (r*1.06)**2:
                me.attributes['spin'].data[p.index].value = i+1

def modify(kind, **k):
    m = ob.modifiers.new('m', kind)
    for a, v in k.items(): setattr(m, a, v)
    bpy.ops.object.modifier_apply(modifier=m.name)
tris = lambda: sum(len(p.vertices)-2 for p in me.polygons)
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0006)
bmesh.ops.dissolve_degenerate(bm, dist=.0004, edges=bm.edges) if K.get('gap') else None
bmesh.ops.triangulate(bm, faces=bm.faces)
bm.to_mesh(me); bm.free()
start = tris()
def cut(to):
    if tris() > to: modify('DECIMATE', ratio=to/tris(), use_collapse_triangulate=True)
def smooth():
    bpy.ops.object.shade_smooth()
    bpy.ops.object.shade_auto_smooth(angle=math.radians(K.get('crease', 38))) if hasattr(bpy.ops.object, 'shade_auto_smooth') else None
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
cut(K['tris'][0])
smooth()
old = me.uv_layers.active.name if me.uv_layers.active else None
new = me.uv_layers.new(name='kit'); me.uv_layers.active = new
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0025, area_weight=.3)
if K.get('even', True):
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0025)
bpy.ops.object.mode_set(mode='OBJECT')
if not K.get('even', True):
    # A model of thousands of loose pieces defeats the packer: its islands
    # are laid here on shelves, each at its true size, the slivers kept small.
    b2 = bmesh.new(); b2.from_mesh(me); layer = b2.loops.layers.uv['kit']; b2.faces.ensure_lookup_table(); seen, isles = set(), []
    for f0 in b2.faces:
        if f0.index in seen: continue
        seen.add(f0.index); todo, isle = [f0], []
        while todo:
            f = todo.pop(); isle.append(f)
            for l in f.loops:
                for l2 in l.edge.link_loops:
                    if l2.face.index not in seen and (l2[layer].uv-l.link_loop_next[layer].uv).length < 1e-5 and (l2.link_loop_next[layer].uv-l[layer].uv).length < 1e-5: seen.add(l2.face.index); todo.append(l2.face)
        # Laid flat across the piece's own mean normal.
        n = sum((f.normal*f.calc_area() for f in isle), Vector()); n = n.normalized() if n.length > 1e-9 else Vector((0, 0, 1))
        side = max((e.verts[1].co-e.verts[0].co for f in isle for e in f.edges), key=lambda d: (d-n*d.dot(n)).length); side = side-n*side.dot(n); side = side.normalized() if side.length > 1e-9 else n.orthogonal().normalized()
        up = n.cross(side); pts = [(l, l.vert.co.dot(side), l.vert.co.dot(up)) for f in isle for l in f.loops]
        x0, y0 = min(p[1] for p in pts), min(p[2] for p in pts); w, h = max(p[1] for p in pts)-x0, max(p[2] for p in pts)-y0
        isles.append((h, w, [(l, u-x0, v-y0) for l, u, v in pts]) if w >= h else (w, h, [(l, v-y0, u-x0) for l, u, v in pts]))
    isles.sort(key=lambda i: -i[0])
    def shelves(scale, put=False):
        g = 2/SIZE; x = y = g; row = 0
        for h, w, pts in isles:
            if x+w*scale+g > 1: x = g; y += row+g; row = 0
            if w*scale+2*g > 1: return False
            if put:
                for l, u, v in pts: l[layer].uv = (x+u*scale, y+v*scale)
            row = max(row, h*scale); x += w*scale+g
        return y+row+g <= 1
    low, high = 0, 1
    for _ in range(24):
        half = (low+high)/2
        if shelves(half): low = half
        else: high = half
    shelves(low, True); b2.to_mesh(me); b2.free(); print('SHELVES', len(isles), 'texels a metre', low*SIZE)


# The bake: colour, times the shade of corners, times the turn of its normal map.
image = bpy.data.images.new('bake', SIZE, SIZE, alpha=False); image.generated_color = (.5, .5, .5, 1)
mask = bpy.data.images.new('mask', SIZE, SIZE, alpha=False); mask.generated_color = (0, 0, 0, 1)
masks = []
import numpy as np
# A painted part's own colour is taken out, so each one on the street can be
# given its own: what is left is how light it is beside the most of it. With
# "hue", only what has a colour is paint; the rest keeps its own.
def bleach(img):
    a = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4); rgb = a[:, :3]
    if img.colorspace_settings.name == 'sRGB' and img.is_float: rgb = np.clip(rgb, 0, 1)**(1/2.2)
    l = rgb @ np.array([.3, .59, .11], dtype=np.float32); top, low = rgb.max(1), rgb.min(1)
    sat = (top-low)/np.maximum(top, .02)
    on = (sat > .28).astype(np.float32) if K.get('hue') else np.ones(len(l), np.float32)
    full = np.percentile(l[on > 0], K.get('full', 80)); v = np.clip(l/max(full, .01), 0, 1.04)**K.get('lift', .8)
    for name_, data in (('b', np.where(on[:, None] > 0, v[:, None], rgb)), ('m', np.repeat(on[:, None], 3, 1))):
        o = bpy.data.images.new(img.name+name_, img.size[0], img.size[1]); a[:, :3] = data; a[:, 3] = 1; o.pixels = a.ravel(); o.pack(); yield o
for m in me.materials:
    nt = m.node_tree; n = nt.nodes
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); outn = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
    for x in n:
        if x.type == 'TEX_IMAGE' and old and not x.inputs['Vector'].links:
            uv = n.new('ShaderNodeUVMap'); uv.uv_map = old; nt.links.new(uv.outputs[0], x.inputs['Vector'])
        if x.type == 'UVMAP' and x.uv_map == '' and old: x.uv_map = old
    c, e = b.inputs['Base Color'], n.new('ShaderNodeEmission')
    r = K['roles'].get(next((k for k in K['roles'] if k in m.name), ''), K.get('other', ['iron', 0, 0]))
    ao = n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = K.get('ao', .35); ao.samples = 12
    ramp = n.new('ShaderNodeMapRange'); ramp.inputs['To Min'].default_value = .38
    nt.links.new(ao.outputs['AO'], ramp.inputs['Value'])
    mul = n.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'
    nt.links.new(ramp.outputs['Result'], mul.inputs['Scale'])
    tint = r[1]
    flat = n.new('ShaderNodeEmission'); flat.inputs['Color'].default_value = (tint, tint, tint, 1); masks.append((nt, flat, e, outn))
    if tint:
        src = c.links[0].from_node if c.links else None
        if src and src.type == 'TEX_IMAGE':
            grey, on = bleach(src.image); src.image = grey
            t2 = n.new('ShaderNodeTexImage'); t2.image = on; on.colorspace_settings.name = 'Non-Color'
            uv2 = n.new('ShaderNodeUVMap'); uv2.uv_map = old; nt.links.new(uv2.outputs[0], t2.inputs['Vector']); nt.links.new(t2.outputs[0], flat.inputs['Color'])
        elif not c.links: c.default_value = (1, 1, 1, 1)
    if K.get('repaint', {}).get(m.name): mul.inputs[0].default_value = K['repaint'][m.name]
    elif c.links: nt.links.new(c.links[0].from_socket, mul.inputs[0])
    else: mul.inputs[0].default_value = tuple(c.default_value)[:3]
    last = mul.outputs[0]
    nm = b.inputs['Normal'].links[0].from_socket if b.inputs['Normal'].links else None
    if nm:
        if nm.node.type == 'NORMAL_MAP' and old: nm.node.uv_map = old
        geo, dot, pw, mm = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeVectorMath'), n.new('ShaderNodeMath'), n.new('ShaderNodeVectorMath')
        dot.operation, pw.operation, mm.operation = 'DOT_PRODUCT', 'POWER', 'SCALE'; pw.inputs[1].default_value = 3
        nt.links.new(nm, dot.inputs[0]); nt.links.new(geo.outputs['Normal'], dot.inputs[1]); nt.links.new(dot.outputs['Value'], pw.inputs[0])
        nt.links.new(last, mm.inputs[0]); nt.links.new(pw.outputs[0], mm.inputs['Scale']); last = mm.outputs[0]
    nt.links.new(last, e.inputs['Color']); nt.links.new(e.outputs[0], outn.inputs['Surface'])
    t = n.new('ShaderNodeTexImage'); t.image = image; n.active = t
    if hasattr(m, 'blend_method'): m.blend_method = 'OPAQUE'
scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.cycles.device = 'CPU'
scene.view_settings.view_transform = 'Standard'
ob.select_set(True)
bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
image.filepath_raw = f'{out}/{name}.png'; image.file_format = 'PNG'; image.save()
for nt, flat, e, outn in masks:
    nt.links.new(flat.outputs[0], outn.inputs['Surface'])
    nt.nodes.active.image = mask
scene.cycles.samples = 2
bpy.ops.object.bake(type='EMIT', margin=6, use_clear=True)
mask.filepath_raw = f'{out}/{name}.mask.png'; mask.file_format = 'PNG'; mask.save()

# Two meshes, the second cut from the first over the same sheet.
def dump(lod):
    me.calc_loop_triangles()
    uv = me.uv_layers['kit'].data; kind = me.attributes['kind'].data; spin = me.attributes['spin'].data
    seen, verts, index = {}, [], []
    normals = me.corner_normals
    for t in me.loop_triangles:
        k, w = kind[t.polygon_index].value, spin[t.polygon_index].value
        for l in t.loops:
            v = me.vertices[me.loops[l].vertex_index].co; n = normals[l].vector; u = uv[l].uv
            key = (round(v.x*2000), round(v.z*2000), round(-v.y*2000), round(n.x*50)*2, round(n.z*50)*2, round(-n.y*50)*2, round(u.x*16383), round(u.y*16383), k, w)
            i = seen.get(key)
            if i is None: i = seen[key] = len(verts); verts.append(key)
            index.append(i)
    with open(f'{out}/{name}.{lod}.raw', 'wb') as f:
        f.write(struct.pack('<II', len(verts), len(index)))
        for v in verts: f.write(struct.pack('<3h3b2H2B', *(max(-32767, min(32767, c)) for c in v[:3]), *v[3:6], *(max(0, min(65535, c)) for c in v[6:8]), v[8], v[9]))
        f.write(struct.pack(f'<{len(index)}I', *index))
    return len(verts), len(index)//3
a = dump(0)
cut(K['tris'][1]); smooth()
b = dump(1)
lo, hi = bounds([ob])
json.dump(dict(name=name, roles=[[KIND[r[0]], r[1], r[2]] for r in roles], axles=[[-y, r] for y, r in axles], size=[hi.x-lo.x, hi.z, hi.y-lo.y]), open(f'{out}/{name}.json', 'w'))
print('KIT', name, 'from', start, 'to', a, b, 'size', [round(x, 2) for x in hi-lo])
