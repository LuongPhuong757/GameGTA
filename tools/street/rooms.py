# The rooms behind Saigon's shopfronts, built and lit in a background
# Blender. Each is a box 4 m wide, 2.5 m high and 5 m deep, seen from 4 m
# straight in front of its open side, which fills the picture: the page
# (src/island/saigon/fronts.js) puts the picture back on the box's walls,
# floor and ceiling, so it has depth as one goes by. After them the flat
# things of a front: an air conditioner, a shutter, a folding gate, a door.
#   blender -b --factory-startup --python tools/street/rooms.py -- <people folder> <avatars> <vehicles folder> <air conditioner .glb> <out> <number ...>
import bpy, colorsys, glob, json, math, random, struct, sys
from mathutils import Matrix, Vector
folk, avatars, bikes, unit, out = sys.argv[sys.argv.index('--')+1:][:5]
want = [int(a) for a in sys.argv[sys.argv.index('--')+1:][5:]]
W, H, D, FAR = 4., 2.5, 5., 4.
mats = {}
def mat(c, rough=.5, metal=0., glow=0., glass=False, tex=None):
    key = (c, rough, metal, glow, glass, tex)
    if key in mats: return mats[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    r = [((c >> s & 255)/255)**2.2 for s in (16, 8, 0)]+[1]
    b.inputs['Base Color'].default_value = r; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = r; b.inputs['Emission Strength'].default_value = glow
    if glass: b.inputs['Alpha'].default_value = .14; b.inputs['Roughness'].default_value = .04
    if tex:
        t = nt.nodes.new('ShaderNodeTexBrick' if tex[0] == 'tile' else 'ShaderNodeTexChecker'); co = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(co.outputs['Object'], t.inputs['Vector'])
        c2 = [((tex[1] >> s & 255)/255)**2.2 for s in (16, 8, 0)]+[1]; t.inputs['Color1'].default_value = r; t.inputs['Color2'].default_value = r if tex[0] == 'tile' else c2; t.inputs['Scale'].default_value = tex[2]
        if tex[0] == 'tile': t.offset = 0; t.inputs['Mortar'].default_value = c2; t.inputs['Mortar Size'].default_value = .012; t.inputs['Brick Width'].default_value = .5; t.inputs['Row Height'].default_value = .5
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    mats[key] = m; return m
def mesh(v, f, m, smooth=False):
    me = bpy.data.meshes.new('x'); me.from_pydata(v, [], f); me.materials.append(m); me.update()
    if smooth: [setattr(p, 'use_smooth', True) for p in me.polygons]
    o = bpy.data.objects.new('x', me); bpy.context.scene.collection.objects.link(o); return o
# x across, y up, z into the room (Blender: x, depth = +y, up = z).
def box(x, y, z, w, h, d, m, turn=0):
    v = [(sx*w/2, sz*d/2, sy*h/2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    o = mesh(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m); o.location = (x, z, y); o.rotation_euler.z = turn; return o
def cyl(x, y, z, r, h, m, r2=None, n=16, tilt=(0, 0)):
    r2 = r if r2 is None else r2; v = []
    for k in range(n): a = k*2*math.pi/n; v += [(math.cos(a)*r, math.sin(a)*r, -h/2), (math.cos(a)*r2, math.sin(a)*r2, h/2)]
    f = [(2*k, 2*((k+1) % n), 2*((k+1) % n)+1, 2*k+1) for k in range(n)]+[tuple(2*k for k in range(n))[::-1], tuple(2*k+1 for k in range(n))]
    o = mesh(v, f, m, False); o.location = (x, z, y); o.rotation_euler = (tilt[0], tilt[1], 0); return o
def ball(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=14, ring_count=8, location=(x, z, y)); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def any_colour(s=(.35, .95), v=(.35, .95)):
    # Printed packets: mostly reds, yellows, blues and greens.
    c = colorsys.hsv_to_rgb(random.choice([0., .01, .03, .08, .12, .14, .33, .38, .55, .58, .61, .95])+random.uniform(-.015, .015) % 1, random.uniform(*s), random.uniform(*v)); return sum(int(q*255) << k for q, k in zip(c, (16, 8, 0)))
hues = []
def goods(): return mat(random.choice(hues), .45)
def pack(x0, x1, y, z, tall, deep=.18, side=0, wide=(.05, .16)):
    # Things side by side on a shelf. side: 0 along the back, else along a side wall at x = z.
    u = x0
    while u < x1-.05:
        w = random.uniform(*wide); h = tall*random.uniform(.5, .95); m = goods(); n = random.randint(1, 3)
        for _ in range(n):
            if u+w > x1: break
            if side: box(z, y+h/2, u+w/2, deep, h, w*.94, m)
            elif random.random() < .3: cyl(u+w/2, y+h/2, z, min(w, .12)/2*.95, h, m)
            else: box(u+w/2, y+h/2, z, w*.94, h, deep, m)
            u += w
        u += random.uniform(0, .02)
def shelves(x0, x1, z, rows, m, y0=.1, y1=2.2, side=0, full=True, wide=(.05, .16)):
    step = (y1-y0)/rows
    for k in range(rows+1):
        if side: box(z, y0+k*step, (x0+x1)/2, .34, .03, x1-x0, m)
        else: box((x0+x1)/2, y0+k*step, z, x1-x0, .03, .34, m)
        if k < rows and full: pack(x0+.02, x1-.02, y0+k*step+.015, z, step-.05, .22, side, wide)
    for u in [x0+(x1-x0)*q/3 for q in range(4)]:
        if side: box(z, (y0+y1)/2, u, .34, y1-y0, .025, m)
        else: box(u, (y0+y1)/2, z, .025, y1-y0, .34, m)
def counter(x, z, w, m, top, d=.5, h=.95, goods_in=True):
    box(x, h*.25, z, w, h*.5, d, m); box(x, h*.72, z, w, h*.44, d, mat(0xdfeef2, glass=True)); box(x, h, z, w+.04, .04, d+.04, top)
    if goods_in: pack(x-w/2+.05, x+w/2-.05, h*.52, z-d*.1, h*.3, .16)
def raw(path, folder, tex, turn, at, scale=1):
    f = open(path, 'rb').read(); nv, ni = struct.unpack_from('<II', f); q = '<3h3b2H4B' if tex else '<3h3b2H2B'; st = struct.calcsize(q)
    V = [struct.unpack_from(q, f, 8+i*st) for i in range(nv)]; I = struct.unpack_from(f'<{ni}I', f, 8+nv*st)
    me = bpy.data.meshes.new('b'); me.from_pydata([(v[0]/2000, -v[2]/2000, v[1]/2000) for v in V], [], [I[i:i+3] for i in range(0, ni, 3)]); uv = me.uv_layers.new()
    for l in me.loops: uv.data[l.index].uv = (V[l.vertex_index][6]/16383, V[l.vertex_index][7]/16383)
    for name in (('body', 'head', 'opacity') if tex else (folder,)):
        m = bpy.data.materials.new('t'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        g = [p for p in glob.glob(f'{avatars}/{tex}__*_{name}_color.tga') if 'glasses' not in p] if tex else [name]
        if g:
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(g[0]); nt.links.new(t.outputs[0], b.inputs['Base Color'])
            if name == 'opacity': nt.links.new(t.outputs[1], b.inputs['Alpha'])
        b.inputs['Roughness'].default_value = .6; me.materials.append(m)
    if tex:
        for p in me.polygons: p.material_index = V[p.vertices[0]][8]
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); o.location = (at[0], at[2], at[1]); o.rotation_euler.z = turn; o.scale = (scale,)*3; return o
def person(name, x, z, turn=0):
    J = json.load(open(f'{folk}/w-{name}.json')); raw(f'{folk}/w-{name}.0.raw', None, J['avatar'], turn, (x, 0, z), .93)
def bike(name, x, z, turn): raw(f'{bikes}/{name}.0.raw', f'{bikes}/{name}.png', None, turn, (x, 0, z))
def stool(x, z, c):
    m = mat(c, .35); box(x, .43, z, .3, .03, .3, m)
    for a in (-.11, .11):
        for b in (-.11, .11): cyl(x+a, .21, z+b, .02, .42, m, n=8)
def table(x, z, m, w=.9, d=.6, h=.72):
    box(x, h, z, w, .03, d, m)
    for a in (-1, 1):
        for b in (-1, 1): cyl(x+a*(w/2-.05), h/2, z+b*(d/2-.05), .018, h, mat(0xa9adb2, .3, 1.), n=8)
def tube(x, z, long=1.2, c=0xf4fbff, power=1.): box(x, H-.06, z, long, .035, .06, mat(c, glow=22*power))
def shell(wall, floor, ceil=0xf1efe8, half=None, tile=('tile', 0x8a8a88, 1.7)):
    m = mat(wall, .7)
    box(-W/2-.05, H/2, D/2, .1, H, D, m); box(W/2+.05, H/2, D/2, .1, H, D, m); box(0, H/2, D+.05, W+.2, H, .1, m)
    if half:
        h = mat(half, .25, tex=('tile', 0xd8d8d2, 3.3))
        box(-W/2+.005, .6, D/2, .012, 1.2, D, h); box(W/2-.005, .6, D/2, .012, 1.2, D, h); box(0, .6, D-.005, W, 1.2, .012, h)
    box(0, -.05, D/2, W+.2, .1, D, mat(floor, .18, tex=tile)); box(0, H+.05, D/2, W+.2, .1, D, mat(ceil, .8))

def pharmacy():
    shell(0xf2f6f5, 0xe4e2dc); w = mat(0xf5f7f7, .4); hues[:] = [0xf4f6f8]*5+[any_colour((.3, .8), (.7, 1)) for _ in range(12)]
    shelves(-1.9, 1.9, D-.2, 6, w); shelves(1.6, D-.4, -W/2+.18, 6, w, side=1); shelves(1.6, D-.4, W/2-.18, 6, w, side=1)
    counter(-.2, 1.7, 2.9, w, mat(0x2f8f6a, .3)); person('f02', .3, 2.4, .1); tube(-.8, 1.4); tube(.8, 3.2); box(0, 2.32, D-.42, 1.6, .28, .04, mat(0x1d9a5e, glow=1.2))
def grocery():
    shell(0xe9e2cf, 0xc9c0ae); m = mat(0x9aa3a8, .4, .6); hues[:] = [any_colour((.55, 1), (.5, 1)) for _ in range(40)]
    shelves(-1.9, 1.9, D-.2, 6, m, y1=2.35); shelves(.5, D-.4, -W/2+.18, 6, m, side=1, y1=2.35); shelves(.5, D-.4, W/2-.18, 6, m, side=1, y1=2.35)
    for r in range(3):
        for k in range(2): box(-1.05+k*.42, .14+r*.27, .75, .4, .25, .3, mat(random.choice([0xc8281e, 0x1f6fc0, 0xe0a81c]), .5))
    counter(.6, 1.5, 1.5, m, mat(0x8a5a34, .4)); person('f13', .7, 2.2)
    for k in range(9): box(-1.6+k*.4, 2.15, .5, .2, .32, .05, goods(), random.uniform(-.2, .2))
    tube(0, 1.2); tube(0, 3.3)
def pho():
    shell(0xd9ecdf, 0xb5533a, half=0x9fd0c0, tile=('tile', 0x5a3a30, 1.7)); s = mat(0xcfd3d6, .22, 1.); r = 0xd02a24; b = 0x1f63b8
    for z in (1., 2.3, 3.6):
        for x in (-1.05, 1.05):
            table(x, z, s); [stool(x+a, z+q, random.choice([r, r, b])) for a in (-.25, .25) for q in (-.5, .5)]
            cyl(x-.2, .8, z, .045, .14, mat(0xc8a020, .3)); cyl(x-.05, .79, z, .04, .12, mat(0xb52a1c, .3)); cyl(x+.2, .775, z, .1, .07, mat(0xf2f0ea, .2), .06)
    person('m20', -.1, 4.2, .2); box(1.1, 1.55, D-.04, 1.3, .8, .03, mat(0xc02418, .5)); [box(.75+k*.24, 1.75-.18*j, D-.07, .18, .05, .02, mat(0xf7e08a, .5)) for k in range(4) for j in range(3)]
    cyl(-1.4, .95, D-.5, .26, .55, s); box(-1.35, .35, D-.5, 1.1, .7, .6, s); tube(0, 1.3); tube(0, 3.4)
def cafe():
    shell(0x3d5a4a, 0x8a5e3c, ceil=0x2c2a28, tile=('tile', 0x4a2e1c, 1.2)); w = mat(0x7a4a2a, .4); hues[:] = [0xd8c8a8, 0x6a3a22, 0x3a2a22, 0xb08a50, 0xe8e2d4, 0x4f7a52]
    box(.7, .5, 3.4, 2.2, 1., .5, w); box(.7, 1.02, 3.4, 2.3, .04, .6, mat(0xd9c7a8, .2)); shelves(-.3, 1.9, D-.2, 3, w, y0=1.2, y1=2.2); person('m02', .8, 4.); box(.2, 1.2, 3.4, .5, .34, .36, mat(0xb8bcc0, .2, 1.))
    for x, z in ((-1.2, 1.1), (1.1, 1.2), (-1.3, 2.8)):
        cyl(x, .7, z, .33, .03, w); cyl(x, .35, z, .03, .7, mat(0x222222)); [(box(x+a, .45, z, .38, .04, .38, w), box(x+a*1.36, .72, z, .03, .5, .36, w)) for a in (-.6, .6)]; cyl(x+.08, .77, z, .035, .12, mat(0x4a2a18, .2))
    for k, x in enumerate((-1.2, 0, 1.2)): cyl(x, 2.0, 1.8+.5*(k % 2), .16, .16, mat(0x1c1c1c), .05); ball(x, 1.92, 1.8+.5*(k % 2), .07, mat(0xffc070, glow=60))
    for k in range(5): ball(-1.7, .55+.13*k, 4.3+random.uniform(-.2, .2), .22-.02*k, mat(0x3f7a3a, .8))
def salon():
    shell(0xf2d6da, 0xe8e6e4); hues[:] = [any_colour((.2, .6), (.7, 1)) for _ in range(14)]
    for z in (1.1, 2.4, 3.7):
        box(-W/2+.02, 1.5, z, .02, 1.2, .8, mat(0xe8f0f4, .02, 1.)); box(-W/2+.15, .85, z, .3, .04, .9, mat(0xffffff, .3)); pack(z-.35, z+.35, .87, -W/2+.12, .2, .08, 1); box(-W/2+.03, 2.14, z, .03, .04, .8, mat(0xfff4e8, glow=16))
        box(-.95, .5, z, .55, .12, .5, mat(0x201c22, .3)); box(-.68, .85, z, .1, .6, .48, mat(0x201c22, .3)); cyl(-.95, .22, z, .05, .44, mat(0xc8ccd0, .2, 1.))
    shelves(3., D-.3, W/2-.18, 4, mat(0xffffff, .4), side=1); person('f05', .1, 2.5, -1.2); box(1.6, .4, 1.3, .7, .3, 1.5, mat(0xc85a7a, .6)); tube(.6, 1.4); tube(.6, 3.4); box(0, 1.5, D-.03, 1.5, 1.1, .02, mat(0xf07a9a, .5))
def clothes():
    shell(0xf6f1e8, 0xb98a5c, tile=('tile', 0x7a5230, 1.1)); rail = mat(0xb0b4b8, .2, 1.)
    for sx in (-1, 1):
        for y in (1.05, 2.1):
            c = cyl(sx*1.6, y, 2.7, .015, 3.8, rail, tilt=(math.pi/2, 0)); z = .9
            while z < 4.5: box(sx*1.6, y-.42, z, .42, .72, .035, mat(any_colour((.1, .85), (.25, .98)), .85), random.uniform(-.12, .12)); z += random.uniform(.06, .11)
    for k in range(9): box(-1.1+k*.28, 1.5, D-.12, .24, .75, .05, mat(any_colour((.1, .8), (.3, .98)), .85))
    person('f17', -.75, 1., .3); person('b06', .75, 1.2, -.35); box(0, .45, 3.3, 1.2, .9, .5, mat(0xffffff, .4)); tube(-.6, 1.5, c=0xfff2dc); tube(.6, 3.3, c=0xfff2dc)
def phones():
    shell(0xf4f7fa, 0xdfe2e6); w = mat(0xf8fafc, .3); hues[:] = [0x15171c, 0x23262e, 0xd8dce2, 0x2a4a8a, 0xb89a70, 0x8a2a3a]
    counter(-1.2, 2.2, 1.1, w, w, d=2.6); counter(1.2, 2.2, 1.1, w, w, d=2.6); box(0, 1.6, D-.05, 3.4, 1., .04, mat(0x1468c8, glow=1.6)); box(0, 1.6, D-.08, 1.7, .4, .03, mat(0xffffff, glow=2.4))
    for sx in (-1, 1):
        for k in range(6): box(sx*(W/2-.03), 1.65, .8+k*.7, .03, .62, .42, mat(random.choice([0x1a7ad0, 0xf0a020, 0xd8304a, 0x20a878, 0x7a40c0]), glow=.8)); [box(sx*1.2+random.uniform(-.4, .4), 1.0, 1.1+k*.4, .08, .02, .15, mat(0x101216, .1)) for _ in range(2)]
    person('m08', 0, 3.8); tube(-.9, 1.3); tube(.9, 1.3); tube(0, 3.2)
def repair():
    shell(0xb9b2a4, 0x77736c, tile=('tile', 0x5a5650, .6)); hues[:] = [0x2a2a2e, 0xc02a20, 0x1f5fa8, 0xe0b020, 0x8a8e94, 0xd8d4cc]
    shelves(-1.9, .4, D-.2, 4, mat(0x4a5660, .5, .5)); [cyl(W/2-.12, .35+.32*(k//4), 1.2+.62*(k % 4), .29, .1, mat(0x18181a, .8), tilt=(0, math.pi/2), n=24) for k in range(12)]
    box(-W/2+.02, 1.5, 2.6, .02, 1.1, 2.4, mat(0x35506a, .7)); [box(-W/2+.05, 1.2+.28*(k % 3), 1.6+.24*(k//3), .02, .2, .04, mat(0xb8bcc0, .3, .9)) for k in range(27)]
    bike('cub', -.6, 1.7, math.radians(35)); bike('vino', .75, 2.9, math.radians(-20)); person('m09', -.2, 3.4, .3); box(1.3, .4, 4.4, .7, .8, .5, mat(0xb02a22, .4)); tube(0, 1.5); tube(0, 3.4)
def home():
    shell(0xc9dfd6, 0xd9b48a, half=0xe8dcc0, tile=('tile', 0x9a7a54, 1.7)); w = mat(0x5a2e1a, .3); bike('vespa', -1.05, 1.5, math.radians(12)); box(.0, .9, D-.35, 1.9, 1.8, .5, w)
    box(0, 2.0, D-.35, 1.7, .05, .45, mat(0x7a1c14, .3)); [cyl(x, 2.12, D-.4, .04, .2, mat(0xd8a830, .2, .8)) for x in (-.6, .6)]; [ball(x, 2.1, D-.45, .035, mat(0xff4020, glow=30)) for x in (-.4, .4)]; box(0, 2.22, D-.2, .5, .4, .03, mat(0xc89a40, .4))
    box(0, 1.15, D-.62, 1.0, .58, .05, mat(0x5a8ab8, glow=1.5)); box(1.35, .3, 2.7, .7, .35, 1.9, w); box(1.72, .65, 2.7, .1, .7, 1.9, w); box(.45, .38, 2.7, .55, .05, 1., w); cyl(.45, .47, 2.7, .08, .12, mat(0xf4f4f0, .2)); tube(.4, 1.8); cyl(1.5, 2.2, 1., .2, .02, mat(0x3a7ab0), n=20)
def gold():
    shell(0x9a1a1c, 0xe8dcc4); g = mat(0xe0b040, .22, 1.); r = mat(0x8a1216, .4); hues[:] = [0xf0c050, 0xe8b440, 0xf4e8d0, 0xd8a030]
    counter(0, 1.8, 3.4, r, mat(0xf4e8d8, .1)); counter(-1.45, 3.2, .6, r, mat(0xf4e8d8, .1), d=2.2); box(0, 1.55, D-.05, 3.2, 1.2, .05, g); box(0, 1.55, D-.09, 2.9, .95, .04, mat(0xb01c1c, glow=.5)); box(0, 1.6, D-.12, 1.6, .32, .03, mat(0xffd860, glow=2.2))
    [box(-1.4+k*.35, 1.03, 1.75, .22, .03, .24, mat(0xf6f0e4, .5)) for k in range(9)]; person('f01', .5, 2.9); person('f05', -.6, 2.8, .2); tube(-.7, 1.4, c=0xffe8c0, power=1.3); tube(.7, 3., c=0xffe8c0)
def fruit():
    shell(0xdfe8cf, 0xa8a298); crate = mat(0x9a6a3a, .7); cols = [0xe8501c, 0xf0b020, 0x5fa030, 0xc01c28, 0x8a2a5a, 0xf4d840, 0x3f8a3a, 0xf08a30]
    for row in range(3):
        for k in range(5):
            x = -1.6+k*.8; y = .35+row*.33; z = .8+row*.55; box(x, y, z, .74, .16, .5, crate); c = mat(cols[(k*3+row) % 8], .45)
            for a in range(6):
                for b in range(4): ball(x-.29+a*.115, y+.12+random.uniform(0, .03), z-.17+b*.115, .062, c)
    hues[:] = [any_colour((.5, 1), (.5, .95)) for _ in range(20)]; shelves(-1.9, 1.9, D-.2, 4, mat(0xc8ccd0, .4)); person('f13', .6, 3.2)
    for k in range(6): [ball(-1.7+k*.68+random.uniform(-.09, .09), 1.95-.07*j, .7, .045, mat(cols[(k*2+1) % 8], .4)) for j in range(6)]
    tube(-.6, 1.6); tube(.7, 3.2)
def books():
    shell(0xeef0ea, 0xcfcac0); w = mat(0xb88a58, .5); hues[:] = [any_colour((.3, .95), (.35, .95)) for _ in range(40)]+[0xf4f2ea]*6
    shelves(-1.9, 1.9, D-.2, 6, w, wide=(.02, .05)); shelves(1.4, D-.4, -W/2+.18, 6, w, side=1, wide=(.02, .05)); shelves(1.4, D-.4, W/2-.18, 6, w, side=1, wide=(.02, .05))
    box(-1.05, .55, 1.6, .9, 1.1, .65, mat(0xdfe2e4, .4)); box(-1.05, 1.13, 1.6, .95, .08, .7, mat(0x3a4048, .3)); box(.8, .45, 2., 1.5, .9, .6, w); [box(.3+k*.25, .95, 2., .2, .1+.02*k, .28, goods()) for k in range(5)]; person('m01', .6, 2.8, .2); tube(-.7, 1.5); tube(.7, 3.2)

# The flat things, drawn straight on. Their pictures fill w by h metres.
def cooler():
    bpy.ops.import_scene.gltf(filepath=unit); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
    s = Matrix.Diagonal((.86/(hi.x-lo.x), .86/(hi.x-lo.x), .56/(hi.z-lo.z), 1)) @ Matrix.Translation((-(lo.x+hi.x)/2, -lo.y, -lo.z))
    for o in obs: o.matrix_world = s @ o.matrix_world
    return .85, .555
def shutter():
    m = mat(0xc9ced2, .45, .35)
    for k in range(34): cyl(0, .04+k*.075, .05, .042, 4.2, m, n=12, tilt=(0, math.pi/2))
    box(0, .03, 0, 4.2, .07, .06, mat(0x6a7076, .5, .5)); box(.3, .35, -.01, .22, .1, .05, mat(0x50565c, .5, .8)); return 4., 2.5
def gate():
    box(0, 1.25, 1.2, 5, 3, .05, mat(0x15161a, .9)); m = mat(0x5f8f86, .4, .3)
    for k in range(27): box(-1.98+k*.152, 1.25, .03, .035, 2.5, .03, m)
    for k in range(26):
        for y in range(6): box(-1.9+k*.152, .2+y*.42, 0, .022, .44, .012, m).rotation_euler.y = (.36 if (k+y) % 2 else -.36)
    for y in (.02, 1.25, 2.48): box(0, y, 0, 4.1, .05, .06, m)
    return 4., 2.5
def door():
    box(0, 1.1, .12, 1.5, 2.3, .03, mat(0xefe6d2, .8)); m = mat(0x3f7a68, .45)
    for sx in (-1, 1):
        for x in (.045, .60): box(sx*x, 1.1, .02, .075, 2.2, .06, m)
        for y in (.05, .75, 2.15): box(sx*.32, y, .02, .5, .1, .06, m)
        box(sx*.32, .4, .05, .5, .6, .02, m)
        for k in range(21): box(sx*.32, .83+k*.063, .03, .48, .055, .012, m).rotation_euler.x = .7
    return 1.3, 2.2
rooms = [pharmacy, grocery, pho, cafe, salon, clothes, phones, repair, home, gold, fruit, books, cooler, shutter, gate, door]

prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'; prefs.get_devices(); [setattr(d, 'use', True) for d in prefs.devices]; gpu = True
except Exception: gpu = False
for k in want or range(len(rooms)):
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.clear(); random.seed(77+k); sc = bpy.context.scene; made = rooms[k](); flat = made is not None
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 32 if flat else 96; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.device = 'GPU' if gpu else 'CPU'
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.82, .9, 1, 1); bg.inputs[1].default_value = .9 if flat else .55
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_euler = (math.pi/2, 0, 0)
    w, h = made if flat else (W, H)
    if flat:
        cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h); cam.location = (0, -3, h/2)
        sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 1.6; sun.rotation_euler = (.9, 0, .4); sc.collection.objects.link(sun)
    else: cam.data.angle = 2*math.atan(W/2/FAR); cam.location = (0, -FAR, H/2); cam.data.clip_start = FAR-.02
    sc.render.resolution_x = 768; sc.render.resolution_y = round(768*h/w); sc.view_settings.view_transform = 'Standard' if flat else 'AgX'; sc.view_settings.exposure = 0 if flat else (1.3 if k == 3 else .45)
    sc.render.filepath = f'{out}/{k:02d}.png'; bpy.ops.render.render(write_still=True); print('ROOM', k, rooms[k].__name__)
