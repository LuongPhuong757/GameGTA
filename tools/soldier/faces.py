"""Pictures of the characters from their .bin and raw sheets (cast.py, heroes.py): the portraits
beside what they say (src/soldier/faces.js), or, with `look`, front, side and back to judge them by.
usage: Blender -b -P tools/soldier/faces.py -- DIR OUT.png ID [face|look|SIDE] [turn] [size]"""
import bpy, sys, json, struct, math, numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--')+1:]; DIR, OUT, ID = A[:3]; HOW = A[3] if len(A) > 3 else 'face'; TURN = float(A[4]) if len(A) > 4 else 18; SIZE = int(A[5]) if len(A) > 5 else 448
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
b = open(f'{DIR}/cast-{ID}.bin','rb').read(); n = struct.unpack('<I',b[:4])[0]; full = json.loads(b[4:4+n]); meta = full['body']; blob = b[4+n:]
get = lambda k, t: np.frombuffer(blob,t,meta[k][1],meta[k][0])
pos = get('pos','<f4').reshape(-1,3); nor = get('nor','i1').reshape(-1,4)[:,:3]/127; uv = get('uv','<u2').reshape(-1,2)/65535; tri = get('index','<u2').reshape(-1,3); tri = tri[:full['mask']//3] if HOW == 'face' and 'mask' in full else tri  # her face, without the mask
flip = lambda a: np.stack([a[:,0],-a[:,2],a[:,1]],1)  # y up to z up, the front to -y
me = bpy.data.meshes.new(ID); me.from_pydata(flip(pos).tolist(),[],tri.tolist()); lay = me.uv_layers.new(); lay.data.foreach_set('uv',np.c_[uv[tri.ravel(),0],1-uv[tri.ravel(),1]].astype('f4').ravel())
me.polygons.foreach_set('use_smooth',np.ones(len(tri),bool)); me.normals_split_custom_set_from_vertices(flip(nor).tolist()); ob = bpy.data.objects.new(ID,me); scene.collection.objects.link(ob)
def sheet(name, data):
    raw = np.fromfile(f'{DIR}/cast-{ID[:2] if ID == "ut-s" else ID}{name}.raw','u1'); w = 4096 if raw.size == 4096*2048*4 else 3072; a = raw.reshape(2048,w,4)[::-1].astype('f4')/255
    im = bpy.data.images.new('s'+name,w,2048,alpha=True,float_buffer=False); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; im.pixels.foreach_set(a.ravel()); im.update(); return im, w
col, w = sheet('',0); det, _ = sheet('-n',1); m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; P = next(x for x in N if x.type == 'BSDF_PRINCIPLED')
c = N.new('ShaderNodeTexImage'); c.image = col; d = N.new('ShaderNodeTexImage'); d.image = det; s = N.new('ShaderNodeSeparateColor'); L.new(d.outputs[0],s.inputs[0]); L.new(s.outputs[2],P.inputs['Roughness']); L.new(c.outputs[0],P.inputs['Base Color'])
# The third of a turn is what the other two leave.
j = N.new('ShaderNodeCombineColor'); L.new(s.outputs[0],j.inputs[0]); L.new(s.outputs[1],j.inputs[1]); j.inputs[2].default_value = .95; q = N.new('ShaderNodeNormalMap'); q.inputs[0].default_value = .9; L.new(j.outputs[0],q.inputs[1]); L.new(q.outputs[0],P.inputs['Normal'])
if w == 4096: L.new(d.outputs[1],P.inputs['Metallic']); L.new(c.outputs[1],P.inputs['Alpha'])
# Hair has less of a shine than skin: by how rough it is.
k = N.new('ShaderNodeMapRange'); L.new(s.outputs[2],k.inputs['Value']); k.inputs['From Min'].default_value = .60; k.inputs['From Max'].default_value = .84; k.inputs['To Min'].default_value = .5; k.inputs['To Max'].default_value = .05; L.new(k.outputs[0],P.inputs['Specular IOR Level'])
# And skin lets a little light through.
g = N.new('ShaderNodeMapRange'); L.new(s.outputs[2],g.inputs['Value']); g.inputs['From Min'].default_value = .56; g.inputs['From Max'].default_value = .64; g.inputs['To Min'].default_value = .20; g.inputs['To Max'].default_value = 0; L.new(g.outputs[0],P.inputs['Subsurface Weight']); P.inputs['Subsurface Radius'].default_value = (1,.35,.2); P.inputs['Subsurface Scale'].default_value = .004; me.materials.append(m); m2 = m.copy(); q = next(x for x in m2.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Specular IOR Level']; m2.node_tree.links.remove(q.links[0]); q.default_value = .5; q = next(x for x in m2.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Subsurface Weight']; m2.node_tree.links.remove(q.links[0]); q.default_value = 0; me.materials.append(m2); me.polygons.foreach_set('material_index',(get('kind','u1')[tri[:,0]] != 4).astype('i4')); scene.view_settings.view_transform = 'AgX'
try: scene.view_settings.look = 'AgX - Medium High Contrast'
except TypeError: pass
head = pos[get('kind','u1') == 4 if ID != 'soldier' else pos[:,1] > 1.62]; top = head[:,1].max(); ey = top-dict(khoi=.155,vy=.125,vyb=.125,soldier=.17).get('vy' if ID[0] == 'v' else ID,.135); mid = Vector((0,-head[:,2].mean(),0))
def light(kind, at, to, power, size, tint):
    l = bpy.data.lights.new('l','AREA'); l.energy = power; l.size = size; l.color = tint; o = bpy.data.objects.new('l',l); o.location = at; o.rotation_euler = (Vector(to)-Vector(at)).to_track_quat('-Z','Y').to_euler(); scene.collection.objects.link(o)
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True; bg = next(x for x in world.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (.055,.075,.10,1); bg.inputs[1].default_value = 1.25 if HOW == 'face' else 3
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c',cam); scene.collection.objects.link(co); scene.camera = co; scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.cycles.transparent_max_bounces = 16
scene.render.resolution_x = scene.render.resolution_y = SIZE; scene.render.image_settings.file_format = 'PNG'; scene.render.film_transparent = HOW == 'face'
def shoot(turn, y, far, tall, out):
    a = math.radians(turn); to = Vector((0,mid.y,y)); co.location = to+Vector((math.sin(a)*far,-math.cos(a)*far,0)); co.rotation_euler = (to-co.location).to_track_quat('-Z','Y').to_euler(); cam.angle = 2*math.atan(tall/2/far); scene.render.filepath = out; bpy.ops.render.render(write_still=True)
f = (0,mid.y,ey); light('key',(-1.15,-1.35,ey+.62),f,46,1.1,(1,.94,.87)); light('fill',(1.4,-1.2,ey+.05),f,7.5,1.6,(.82,.89,1)); light('rim',(1.0,1.3,ey+.7),f,36,.6,(.62,.80,1)); light('rim',(-1.2,1.1,ey+.5),f,26,.5,(1,.78,.55))
if HOW == 'face': shoot(TURN,ey-(.04 if ID in ('khoi','vy','vyb','lam','soldier') or ID[0] == 'v' else .055),1.5,.50 if ID in ('khoi','soldier') else .46 if ID in ('vy','vyb','lam') or ID[0] == 'v' else .44,OUT)
else:
    light('all',(-1.5,-3,2.4),(0,0,1),120,1.5,(1,1,1))
    for k,(t_,y,tall) in enumerate(((0,.92,1.95),(90,.92,1.95),(180,.92,1.95),(25,ey-.03,.46),(75,ey-.03,.46),(200,ey-.03,.46))): shoot(t_,y,3 if tall > 1 else 1.5,tall,OUT.replace('.png',f'-{k}.png'))
