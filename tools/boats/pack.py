# The two boats the soldier can drive, made light: the finished models are
# read, every letter and badge is left out, what is small is drawn with few
# triangles, and all their colours are baked onto one sheet each.
#
#   Blender --background --factory-startup -P tools/boats/pack.py -- \
#     runabout.glb jetski.glb out-folder
#
# Writes boats.bin and boat.png, ski.png (tools/boats/sheets.mjs makes the
# game's sheets of them). boats.bin: a length (uint32), that much JSON, then
# plain arrays; the JSON is {boat:{near,far,glass}, ski:{near,far}}, each
# drawing {pos, nor, uv, kind, index} as [byte, count] into the arrays.
# Metres, the bow to +Z, +X to its left, y 0 at the waterline.
import bpy, bmesh, sys, json, math
import numpy as np
from mathutils import Matrix

runabout, jetski, out = sys.argv[sys.argv.index('--')+1:][:3]
NEAR, FAR = 14000, 1500
IRON, PAINT, CLOTH = 5, 4, 9
# The names on her sides, transom, dash and seats, the flag and its staff,
# and two clips too small to see.
OUT = ('configcars','Extrude_Mat','Extrude_1_Mat','Extrude_2_Mat','Extrude_3_Mat','Extrude_4_Mat','flag_','Cube_2_4_2','Paresoleil_chrome','Paresoleil_1_chrome')

def fresh(path, turn, near = .0006):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    made = []
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        if o.name.startswith(OUT): continue
        o.data = o.data.copy()
        o.data.transform(turn @ o.matrix_world)
        made.append(o)
    for o in made: o.parent = None; o.matrix_world = Matrix()
    for o in list(bpy.data.objects):
        if o not in made: bpy.data.objects.remove(o)
    for o in made:
        for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
        if o.data.has_custom_normals:
            pick(o); bpy.ops.mesh.customdata_custom_splitnormals_clear()
        while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        if not o.data.uv_layers: o.data.uv_layers.new()
        o.data.uv_layers[0].name = 'first'
        # The file splits its points at every hard edge: whole again, or
        # thinning it out would tear it there.
        b = bmesh.new(); b.from_mesh(o.data)
        bmesh.ops.remove_doubles(b,verts=b.verts,dist=near)
        bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=near/6)
        bmesh.ops.triangulate(b,faces=b.faces)
        b.to_mesh(o.data); b.free()
    return made

def pick(*those):
    bpy.ops.object.select_all(action='DESELECT')
    for o in those: o.select_set(True)
    bpy.context.view_layer.objects.active = those[0]

def thin(o, share):
    if share >= 1: return
    pick(o)
    m = o.modifiers.new('thin','DECIMATE'); m.ratio = share
    bpy.ops.object.modifier_apply(modifier=m.name)

def join(those, name):
    pick(*those); bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name
    return o

def smooth(o, angle):
    pick(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))

def plain(name, colour):
    m = bpy.data.materials.new(name); m.use_nodes = True
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (*colour,1)
    return m

# What a texel is, with no light on it.
def flat(m, image):
    t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    e = t.nodes.new('ShaderNodeEmission'); o = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    s = b.inputs['Base Color']
    if s.is_linked: t.links.new(s.links[0].from_socket,e.inputs['Color'])
    else: e.inputs['Color'].default_value = s.default_value
    t.links.new(e.outputs[0],o.inputs['Surface'])
    i = t.nodes.new('ShaderNodeTexImage'); i.image = image
    t.nodes.active = i
    for n in t.nodes: n.select = n == i

def bake(o, size):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24
    sc.render.bake.margin = 8
    made = []
    for kind in ('EMIT','AO'):
        image = bpy.data.images.new(kind,size,size,alpha=False,float_buffer=False)
        if kind == 'AO': image.colorspace_settings.name = 'Non-Color'
        for m in {s.material for s in o.material_slots}:
            if kind == 'EMIT': flat(m,image)
            else: next(n for n in m.node_tree.nodes if n.select and n.type == 'TEX_IMAGE').image = image
        pick(o); bpy.ops.object.bake(type=kind)
        made.append(np.array(image.pixels[:],dtype=np.float32).reshape(size,size,4))
    colour, open_ = made
    colour[...,:3] *= (.42+.58*open_[...,:1])
    return colour

def save(pixels, name):
    n = pixels.shape[0]; image = bpy.data.images.new(name,n,n,alpha=False)
    image.pixels = pixels.ravel(); image.file_format = 'PNG'; image.save(filepath=out+'/'+name+'.png')

chunks, at = [], 0
def lay(a):
    global at
    a = np.ascontiguousarray(a); raw = a.tobytes(); raw += b'\0'*(-len(raw)%4)
    where = [at,int(a.size)]; chunks.append(raw); at += len(raw)
    return where

def drawing(o, kinds, layer = 'sheet'):
    me = o.data; me.calc_loop_triangles()
    n = len(me.loops); v = np.empty(n,np.int32); me.loops.foreach_get('vertex_index',v)
    co = np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co = co.reshape(-1,3)[v]
    nor = np.array([c.vector[:] for c in me.corner_normals],np.float32)
    uv = np.zeros(n*2,np.float32)
    if layer: me.uv_layers[layer].data.foreach_get('uv',uv)
    uv = uv.reshape(-1,2)
    kind = np.zeros(n,np.uint8)
    for p in me.polygons: kind[p.loop_start:p.loop_start+p.loop_total] = kinds[p.material_index]
    tri = np.array([t.loops[:] for t in me.loop_triangles],np.int32)
    q = np.zeros((n,4),np.int8); q[:,:3] = np.round(nor*127)
    # Sheets are read from the top.
    w = np.round(np.stack([uv[:,0],1-uv[:,1]],1).clip(0,1)*65535).astype(np.uint16)
    key = np.concatenate([np.round(co*4000).astype(np.int32),q[:,:3].astype(np.int32)//3,w.astype(np.int32),kind[:,None].astype(np.int32)],1)
    _, first, back = np.unique(key,axis=0,return_index=True,return_inverse=True)
    back = back.ravel(); assert len(first) < 65536
    print('LINE',o.name,'points',len(first),'triangles',len(tri))
    return {'pos':lay(co[first]),'nor':lay(q[first]),'uv':lay(w[first]),'kind':lay(kind[first]),'index':lay(back[tri].astype(np.uint16).ravel())}

def far(o, count, kinds):
    f = o.copy(); f.data = o.data.copy(); bpy.context.collection.objects.link(f)
    f.name = o.name+' far'
    f.data.calc_loop_triangles(); thin(f,count/len(f.data.loop_triangles)); smooth(f,50)
    return drawing(f,kinds)

meta = {}
# ---- the runabout: 8.5 m, bow to -Y in the file ----------------------------
k = 8.5/10.5537
turn = Matrix(((k,0,0,0),(0,0,k,.62),(0,-k,0,-.3707*k),(0,0,0,1)))
parts = fresh(runabout,turn)
panes = [o for o in parts if o.data.materials[0].name in ('Mat.1_2','Mat.5')]
body = [o for o in parts if o not in panes]
size = {}
for o in body+panes:
    o.data.calc_loop_triangles(); size[o] = (len(o.data.loop_triangles),sum(t.area for t in o.data.loop_triangles))
lo, hi = 0, 1e5
want = lambda o,c: min(size[o][0],max(12,c*size[o][1]**.5))
for _ in range(50):
    c = (lo+hi)/2
    if sum(want(o,c) for o in body) > NEAR: hi = c
    else: lo = c
for o in body: thin(o,want(o,lo)/size[o][0])
for o in panes: thin(o,(60 if 'Paresoleil' in o.name else 160)/size[o][0])
panes.sort(key=lambda o:'Paresoleil' in o.name)
glass = join(panes,'glass'); smooth(glass,40)
boat = join(body,'boat'); smooth(boat,38)
CHROME = ('Mat.3','CHROME','chrome','chrome_0')
kinds = []
for s in boat.material_slots:
    n = s.material.name
    if n in CHROME: s.material = plain('bright',(.55,.57,.60)); kinds.append(IRON)
    elif n == 'Mat.8': s.material = plain('dial',(.62,.60,.54)); kinds.append(PAINT)
    else: kinds.append(CLOTH if n in ('material','blanc','jonction','Mat.1_0') else PAINT)
boat.data.uv_layers.new(name='sheet'); boat.data.uv_layers['sheet'].active = True; boat.data.uv_layers['first'].active_render = True
pick(boat); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0015,area_weight=.3)
bpy.ops.object.mode_set(mode='OBJECT')
save(bake(boat,2048),'boat')
meta['boat'] = {'near':drawing(boat,kinds),'far':far(boat,FAR,kinds),'glass':drawing(glass,[1 if s.material.name == 'Mat.5' else 0 for s in glass.material_slots],None)}

# ---- the jet ski: 3.4 m, bow to +X in the file, on the sheet it came with --
parts = fresh(jetski,Matrix(),.00002)
ski = join(parts,'ski') if len(parts) > 1 else parts[0]
ski.name = 'ski'
p = np.array([v.co[:] for v in ski.data.vertices]); a, b = p.min(0), p.max(0); k = 3.4/(b[0]-a[0])
ski.data.transform(Matrix(((0,k,0,-k*(a[1]+b[1])/2),(0,0,k,-a[2]*k-.27),(k,0,0,-k*(a[0]+b[0])/2),(0,0,0,1))))
smooth(ski,42)
ski.data.uv_layers['first'].name = 'sheet'
meta['ski'] = {'near':drawing(ski,[PAINT]*8),'far':far(ski,1100,[PAINT]*8)}

head = json.dumps(meta,separators=(',',':')).encode(); head += b' '*(-len(head)%4)
with open(out+'/boats.bin','wb') as f:
    f.write(len(head).to_bytes(4,'little')); f.write(head)
    for c in chunks: f.write(c)
