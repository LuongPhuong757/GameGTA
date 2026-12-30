"""What every picture of the opening film is made with, in Blender (Cycles, headless): the city as it
was taken out of the game (city.mjs), the photographed stuffs it is made of, light, eye and lens.
Metres; the game's y is up, here z: (x, y, z) there is (x, -z, y+19.2) here, so that the street lies at 0."""
import bpy, os, json, math, glob, numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))
PH, CITY = ROOT+'/out/ph', ROOT+'/out/city'
LOW = 19.2
def at(x, y, z): return Vector((x,-z,y+LOW))                 # a place told in the game's numbers
def linear(c): c = np.asarray(c,'f4'); return np.where(c <= .04045,c/12.92,((np.maximum(c,0)+.055)/1.055)**2.4)
def hexed(h): return tuple(float(x) for x in linear([((h>>s)&255)/255 for s in (16,8,0)]))+(1.,)

# ---- the scene -----------------------------------------------------------------
def begin():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    c = s.cycles; c.device = 'GPU'; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 16; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.blur_glossy = .6
    r = s.render; r.fps = 24; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = True; s.view_settings.view_transform = 'Raw' if 'Raw' in [i.name for i in type(s.view_settings).bl_rna.properties['view_transform'].enum_items] else s.view_settings.view_transform
    if os.environ.get('FILM_FAST'):   # the quick drawing, for drafts: Eevee, light bounced on the screen alone
        s.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in type(s.render).bl_rna.properties['engine'].enum_items] or True else s.render.engine; e = s.eevee; e.use_raytracing = True; e.taa_render_samples = int(os.environ['FILM_FAST']); e.use_shadows = True
    s.unit_settings.system = 'METRIC'; return s
def link(ob, home=None): (home or bpy.context.scene.collection).objects.link(ob); return ob
def pick(nodes, kind): return next(n for n in nodes if n.type == kind)

# ---- stuffs --------------------------------------------------------------------
images = {}
def image(path, data=False):
    k = (path,data)
    if k not in images: i = images[k] = bpy.data.images.load(path,check_existing=False); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return images[k]
class Net:
    """A material's nodes, told shortly."""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.t.nodes.clear(); self.out = self.add('OutputMaterial'); self.p = self.add('BsdfPrincipled'); self.join(self.p.outputs[0],self.out.inputs[0])
    def add(self, kind, **k):
        n = self.t.nodes.new('ShaderNode'+kind)
        for a,v in k.items(): setattr(n,a,v)
        return n
    def join(self, a, b): self.t.links.new(a,b)
    def put(self, sock, v):
        if hasattr(v,'is_output') or hasattr(v,'links') and hasattr(v,'node'): self.join(v,sock)
        else: sock.default_value = v
    def math(self, op, a, b=0., c=None, clamp=False):
        n = self.add('Math',operation=op,use_clamp=clamp); self.put(n.inputs[0],a); self.put(n.inputs[1],b)
        if c is not None: self.put(n.inputs[2],c)
        return n.outputs[0]
    def mix(self, f, a, b, how='MIX'):
        n = self.add('Mix',data_type='RGBA',blend_type=how); s = [i for i in n.inputs if i.enabled]; self.put(s[0],f); self.put(s[1],a); self.put(s[2],b); return next(o for o in n.outputs if o.enabled)
    def fmix(self, f, a, b): return self.math('ADD',self.math('MULTIPLY',a,self.math('SUBTRACT',1.,f)),self.math('MULTIPLY',b,f))
    def ramp(self, v, a, b, x=0., y=1.):
        n = self.add('MapRange',clamp=True,interpolation_type='SMOOTHSTEP'); self.put(n.inputs[0],v)
        for i,q in enumerate((a,b,x,y)): self.put(n.inputs[1+i],q)
        return n.outputs[0]
    def attr(self, name): return self.add('Attribute',attribute_name=name)
    def noise(self, scale, detail=4., where=None, rough=.55):
        n = self.add('TexNoise'); self.put(n.inputs['Scale'],scale); self.put(n.inputs['Detail'],detail); self.put(n.inputs['Roughness'],rough)
        self.join(where or self.add('NewGeometry').outputs['Position'],n.inputs['Vector']); return n.outputs[0]
    def photo(self, name, size, part='color', where=None, turn=0.):
        """A photographed stuff laid from six sides, `size` metres across."""
        n = self.add('TexImage',image=image(f'{PH}/{name}/{part}.jpg',part != 'color'),projection='BOX',projection_blend=.25); m = self.add('Mapping'); m.inputs['Scale'].default_value = (1/size,)*3; m.inputs['Rotation'].default_value = (0,0,turn)
        self.join(where or self.add('NewGeometry').outputs['Position'],m.inputs['Vector']); self.join(m.outputs[0],n.inputs['Vector']); return n.outputs[0]
    def grey(self, c): n = self.add('RGBToBW'); self.join(c,n.inputs[0]); return n.outputs[0]
    def bump(self, h, far=.01, strength=1., under=None):
        n = self.add('Bump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = far; self.join(h,n.inputs['Height'])
        if under: self.join(under,n.inputs['Normal'])
        self.join(n.outputs[0],self.p.inputs['Normal']); return n.outputs[0]
    def tell(self, **k):
        for a,v in k.items(): self.put(self.p.inputs[{'color':'Base Color','rough':'Roughness','metal':'Metallic','spec':'Specular IOR Level','alpha':'Alpha','glow':'Emission Color','bright':'Emission Strength','sheen':'Sheen Weight','coat':'Coat Weight','through':'Transmission Weight','sub':'Subsurface Weight','ior':'IOR'}[a]],v)
        return self
means = {}
def mean(name):  # how light a photograph is in all, that another colour may be laid through it
    if name not in means: i = image(f'{PH}/{name}/color.jpg'); a = np.empty(len(i.pixels),'f4'); i.pixels.foreach_get(a); means[name] = float((linear(a.reshape(-1,4)[::97,:3])@np.array([.3,.59,.11])).mean())
    return means[name]
def stuff(name, photo=None, size=2., color=None, rough=None, metal=0., bump=.004, keep=.35, strength=1., where=None, stain=.25, **more):
    """A material: a photograph's light and dark under a colour of one's own (`keep`: how much of its own hue stays)."""
    n = Net(name); col = color if color is not None else (.5,.5,.5,1)
    if isinstance(col,int): col = hexed(col)
    if photo:
        c = n.photo(photo,size,where=where); k = n.math('DIVIDE',n.grey(c),mean(photo)); own = c
        if color is not None: own = n.mix(keep,n.mix(1.,col,grey3(n,k),'MULTIPLY'),n.mix(1.,c,grey3(n,float(np.array(col[:3])@np.array([.3,.59,.11]))/mean(photo)),'MULTIPLY'))
        d = n.noise(.35,5.,where); own = n.mix(1.,own,grey3(n,n.ramp(d,.3,.7,1-stain,1+stain*.4)),'MULTIPLY')
        r = n.grey(n.photo(photo,size,'rough',where)) if rough is None else rough
        h = f'{PH}/{photo}/height.jpg'; n.bump(n.grey(n.photo(photo,size,'height' if os.path.exists(h) else 'color',where)),bump,strength); n.tell(color=own,rough=r)
    else: n.tell(color=col,rough=.6 if rough is None else rough)
    n.tell(metal=metal,**more); return n.m
def grey3(n, v): c = n.add('CombineColor'); [n.put(c.inputs[i],v) for i in range(3)]; return c.outputs[0]

# ---- the city --------------------------------------------------------------------
SOLID = {0:('plastered_wall_03',4,.006),1:('brick_wall_001',3,.012),2:('concrete_wall_008',2.7,.008),3:('painted_plaster_wall',2,.004),4:('concrete_wall_008',1.5,.002),5:('rusty_metal_02',1.5,.001),6:('wood_planks',1.5,.005),7:('plastered_wall_03',2,.004),9:('large_sandstone_blocks_01',2.4,.003),11:('plastered_wall_03',2,.003),12:('asphalt_02',4,.010),13:('concrete_wall_008',2,.006),14:('metal_plate',1,.001),17:('concrete_pavement',2.6,.006)}
def field(f, k, w): return np.fromfile(f'{CITY}/{f}.{k}.bin','<f4').reshape(-1,w)
def muted(t, k):
    """The game's colours were mixed for a painted sunset: brought back to brick and stone (render/wash.frag, MUTED)."""
    t = t.copy(); top, low = t.max(1), t.min(1); most = np.select([k == 0,(k == 1)|(k == 2)|(k == 7),(k == 3)|(k == 11),(k == 5)|(k == 9)|(k == 12)|(k == 13),(k == 4)|(k == 14),k == 8,k == 10,k == 15],[.42,.36,.42,.14,.5,.3,.72,.7],.6)
    keep = np.minimum(1,most/np.maximum((top-low)/np.maximum(top,.001),.001))[:,None]; g = (t@np.array([.3,.55,.15]))[:,None]; t = g+(t-g)*keep
    hard = (k != 8)&(k != 10)&(k != 15)&(t[:,2] > t[:,1]); t[hard] = t[hard]*.25+(t[hard]@np.array([.3,.55,.15]))[:,None]*np.array([1.03,1,.95])*.75
    return np.clip(t,0,1)
def mesh(name, pos, tri, nor=None, uv=None, tint=None, more={}, mat=None, home=None):
    tri = np.asarray(tri).reshape(-1,3); flat = (tri[:,0] == tri[:,1])|(tri[:,1] == tri[:,2])|(tri[:,0] == tri[:,2])
    if flat.any(): tri = tri[~flat]   # with one of these Blender falls over
    me = bpy.data.meshes.new(name); n = len(pos); f = len(tri); me.vertices.add(n); me.vertices.foreach_set('co',np.asarray(pos,'f4').ravel()); me.loops.add(3*f); me.loops.foreach_set('vertex_index',np.asarray(tri,'i4').ravel()); me.polygons.add(f); me.polygons.foreach_set('loop_start',np.arange(0,3*f,3,'i4')); me.polygons.foreach_set('loop_total',np.full(f,3,'i4'))
    me.update(calc_edges=True)
    if uv is not None: l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv',np.asarray(uv,'f4')[np.asarray(tri).ravel()].ravel())
    if tint is not None: a = me.attributes.new('tint','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[tint,np.ones(n)].astype('f4').ravel())
    for k,v in more.items():
        v = np.asarray(v,'f4'); a = me.attributes.new(k,'FLOAT' if v.ndim == 1 else 'FLOAT_COLOR' if v.shape[1] == 4 else 'FLOAT_VECTOR','POINT'); a.data.foreach_set('value' if v.ndim == 1 else 'color' if v.shape[1] == 4 else 'vector',v.ravel())
    if nor is not None: me.polygons.foreach_set('use_smooth',np.ones(f,bool)); me.normals_split_custom_set_from_vertices(np.asarray(nor,'f4').tolist())
    ob = bpy.data.objects.new(name,me)
    if mat: me.materials.append(mat)
    return link(ob,home)
def turnup(v): return np.stack([v[:,0],-v[:,2],v[:,1]],1)

def solid(k, wet=0., dark=1.):
    name, size, deep = SOLID.get(k,SOLID[0]); n = Net(f'city {k}'); t = n.attr('tint').outputs['Color']; c = n.photo(name,size); g = n.math('DIVIDE',n.grey(c),mean(name))
    own = n.mix(1.,t,grey3(n,n.math('POWER',g,1.15)),'MULTIPLY'); own = n.mix(.28 if k in (1,12,17) else .12,own,n.mix(1.,c,grey3(n,n.math('DIVIDE',n.grey(t),mean(name))),'MULTIPLY'))
    # Rain has run down it, and the street has dirtied its foot.
    geo = n.add('NewGeometry'); sep = n.add('SeparateXYZ'); n.join(geo.outputs['Position'],sep.inputs[0]); m = n.add('Mapping'); m.inputs['Scale'].default_value = (.9,.9,.10); n.join(geo.outputs['Position'],m.inputs['Vector'])
    run = n.ramp(n.noise(1.,6.,m.outputs[0],.65),.35,.72,.62,1.12); broad = n.ramp(n.noise(.13,4.),.3,.7,.80,1.12); foot = n.ramp(sep.outputs[2],0.,2.4,.70,1.) if k not in (12,17) else 1.
    own = n.mix(1.,own,grey3(n,n.math('MULTIPLY',n.math('MULTIPLY',run if k not in (12,17) else 1.,broad),n.math('MULTIPLY',foot,dark))),'MULTIPLY')
    rough = {5:.45,14:.35,9:.45,4:.5}.get(k); r = n.grey(n.photo(name,size,'rough')) if rough is None else rough
    if wet and k in (12,17):
        w = n.ramp(n.noise(.45,5.),.44,.60,0.,wet); r = n.fmix(w,r,.06); own = n.mix(w,own,n.mix(1.,own,(.42,.42,.45,1),'MULTIPLY')); n.tell(spec=.6)
    h = f'{PH}/{name}/height.jpg'; n.bump(n.grey(n.photo(name,size,'height' if os.path.exists(h) else 'color')),deep,.8); n.tell(color=own,rough=r,metal=.0 if k not in (14,) else .6)
    return n.m
def glass(lit=0.):
    """Panes that stand alone. They mirror, a little unevenly; behind those that are lit there is a room, its things
    shifting as one passes; and high up, where one pane is a whole tower, it is parted into storeys and bays."""
    n = Net('city glass'); t = n.attr('tint').outputs['Color']; g = n.attr('glowing').outputs['Fac']; geo = n.add('NewGeometry')
    def vec(op, a, b): v = n.add('VectorMath',operation=op); n.join(a,v.inputs[0]); n.put(v.inputs[3] if op == 'SCALE' else v.inputs[1],b); return v.outputs[0]
    def behind(deep, size, high):   # what stands `deep` metres behind the pane, out of focus: light and dark
        m = n.add('Mapping'); m.inputs['Scale'].default_value = (1/size,1/size,high/size); n.join(vec('SUBTRACT',geo.outputs['Position'],vec('SCALE',geo.outputs['Incoming'],deep)),m.inputs['Vector']); return n.noise(1.,1.,m.outputs[0])
    hue = n.ramp(behind(6.,5.,.3),.3,.7); room = n.math('MULTIPLY',n.ramp(behind(1.4,.8,.6),.25,.75,.45,1.),n.ramp(behind(4.,3.,.8),.28,.72,.35,1.15))
    sep = n.add('SeparateXYZ'); n.join(geo.outputs['Position'],sep.inputs[0]); z = sep.outputs[2]; room = n.math('MULTIPLY',room,n.fmix(n.ramp(z,.3,3.2),.35,1.25))
    warm = n.mix(hue,(1.,.50,.20,1),(1.,.80,.55,1)); q = n.noise(.55,1.)
    # The towers.
    tall = n.math('GREATER_THAN',z,24.); along = n.math('ADD',sep.outputs[0],sep.outputs[1]); up, by = n.math('DIVIDE',z,3.7), n.math('DIVIDE',along,1.7); fu, fb = n.math('FRACT',up), n.math('FRACT',by); bar = n.math('MAXIMUM',n.math('LESS_THAN',fu,.26),n.math('LESS_THAN',fb,.10)); cell = n.add('CombineXYZ'); n.join(n.math('FLOOR',up),cell.inputs[0]); n.join(n.math('FLOOR',n.math('DIVIDE',along,5.1)),cell.inputs[1]); W = n.add('TexWhiteNoise',noise_dimensions='2D'); n.join(cell.outputs[0],W.inputs[0]); on = n.math('MULTIPLY',n.math('GREATER_THAN',W.outputs[0],.80),n.math('SUBTRACT',1.,bar))
    own = n.mix(n.math('MULTIPLY',tall,bar),n.mix(1.,t,(.10,.11,.12,1),'MULTIPLY'),(.10,.105,.11,1)); n.bump(q,.012,.25)
    n.tell(color=own,rough=n.fmix(n.math('MULTIPLY',tall,bar),.05,.6),spec=.9,glow=warm,bright=n.fmix(tall,n.math('MULTIPLY',n.math('MULTIPLY',g,lit),room),n.math('MULTIPLY',on,.9*lit))); return n.m
def walls(lit=0.):
    """The houses' fronts further off: stone or brick, and a window in each cell of their grid."""
    n = Net('city walls'); uv = n.add('UVMap',uv_map='uv').outputs[0]; bay = n.attr('bay'); house = n.attr('house'); B = n.add('SeparateColor'); n.join(bay.outputs['Color'],B.inputs[0]); H = n.add('SeparateColor'); n.join(house.outputs['Color'],H.inputs[0]); U = n.add('SeparateXYZ'); n.join(uv,U.inputs[0])
    gx, gy = n.math('MULTIPLY',U.outputs[0],B.outputs[0]), n.math('MULTIPLY',U.outputs[1],B.outputs[1]); cx, cy = n.math('FLOOR',gx), n.math('FLOOR',gy); lx, ly = (n.math('ABSOLUTE',n.math('SUBTRACT',n.math('SUBTRACT',a,b),.5)) for a,b in ((gx,cx),(gy,cy)))
    fw, fh = bay.outputs['Alpha'], B.outputs[2]; fw, fh = fh, fw                    # bay is (across, up, wide, high)
    wide, high = n.math('DIVIDE',H.outputs[2],n.math('MAXIMUM',B.outputs[0],1.)), n.math('DIVIDE',house.outputs['Alpha'],n.math('MAXIMUM',B.outputs[1],1.))
    ex = n.math('MULTIPLY',n.math('SUBTRACT',n.math('MULTIPLY',fw,.5),lx),wide); ey = n.math('MULTIPLY',n.math('SUBTRACT',n.math('MULTIPLY',fh,.5),ly),high); inside = n.math('MINIMUM',ex,ey)   # metres in from the pane's edge
    real = n.math('GREATER_THAN',H.outputs[0],-.5); hole = n.math('MULTIPLY',n.math('GREATER_THAN',inside,0.),real); bar = n.math('LESS_THAN',n.math('MULTIPLY',lx,wide),.035); rail = n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('MULTIPLY',ly,high),0.)),.035)
    frame = n.math('MAXIMUM',n.math('LESS_THAN',inside,.07),n.math('MAXIMUM',bar,rail)); pane = n.math('MULTIPLY',hole,n.math('SUBTRACT',1.,frame))
    cell = n.add('CombineXYZ'); n.join(cx,cell.inputs[0]); n.join(cy,cell.inputs[1]); n.join(H.outputs[1],cell.inputs[2]); W = n.add('TexWhiteNoise',noise_dimensions='3D'); n.join(cell.outputs[0],W.inputs[0]); R = n.add('SeparateColor'); n.join(W.outputs['Color'],R.inputs[0])
    t = n.attr('tint').outputs['Color']; red = n.attr('red').outputs['Fac']; br, st = n.photo('brick_wall_001',3), n.photo('concrete_wall_008',2.7); g = n.fmix(red,n.math('DIVIDE',n.grey(st),mean('concrete_wall_008')),n.math('DIVIDE',n.grey(br),mean('brick_wall_001')))
    geo = n.add('NewGeometry'); m = n.add('Mapping'); m.inputs['Scale'].default_value = (.6,.6,.06); n.join(geo.outputs['Position'],m.inputs['Vector']); run = n.ramp(n.noise(1.,6.,m.outputs[0],.65),.33,.72,.55,1.15)
    # A sill under each window, and the rain's track beneath it.
    wall = n.mix(1.,t,grey3(n,n.math('MULTIPLY',g,run)),'MULTIPLY'); blind = n.math('MULTIPLY',n.math('GREATER_THAN',R.outputs[0],.62),n.math('GREATER_THAN',n.math('SUBTRACT',n.math('SUBTRACT',gy,cy),.5),n.math('MULTIPLY',n.math('SUBTRACT',R.outputs[1],.6),.6)))
    room = n.mix(blind,(.012,.014,.017,1),(.30,.28,.24,1)); own = n.mix(hole,wall,n.mix(frame,room,n.mix(1.,t,(.45,.45,.45,1),'MULTIPLY')))
    n.tell(color=own,rough=n.fmix(pane,.85,n.fmix(blind,.04,.12)),spec=n.fmix(pane,.35,.9)); warm = n.mix(R.outputs[1],(1.,.52,.20,1),(1.,.80,.52,1)); n.tell(glow=warm,bright=n.math('MULTIPLY',pane,n.math('MULTIPLY',n.math('GREATER_THAN',R.outputs[2],.80),n.math('MULTIPLY',n.math('ADD',R.outputs[0],.3),lit))))
    # The panes lie deeper, each a little askew.
    tilt = n.math('ADD',n.math('MULTIPLY',n.math('SUBTRACT',R.outputs[0],.5),n.math('MULTIPLY',gx,.035)),n.math('MULTIPLY',n.math('SUBTRACT',R.outputs[1],.5),n.math('MULTIPLY',gy,.035)))
    n.bump(n.math('ADD',n.math('MULTIPLY',n.math('SUBTRACT',1.,n.ramp(inside,-.02,.05)),1.),n.math('MULTIPLY',pane,tilt)),.12,1.); return n.m
def sheeted(name, lit=1., png=None):
    n = Net('city '+name); uv = n.add('UVMap',uv_map='uv').outputs[0]; i = n.add('TexImage',image=image(png or f'{CITY}/{name}.png')); n.join(uv,i.inputs[0]); t = n.attr('tint').outputs['Color']; c = n.mix(1.,i.outputs[0],t,'MULTIPLY'); g = n.attr('glowing').outputs['Fac']; k = n.attr('pane').outputs['Fac']
    n.tell(color=c,rough=n.fmix(k,.7,.08),alpha=n.math('GREATER_THAN',i.outputs[1],.42),glow=c,bright=n.math('MULTIPLY',g,lit)); return n.m

def city(night=0., wet=0., reach=None, about=None, far=True, less=(), dark=1.):
    """The city as meshes, by what it is made of. `night`: how bright its windows and signs burn."""
    home = bpy.data.collections.new('City'); bpy.context.scene.collection.children.link(home); told = json.load(open(CITY+'/city.json')); mats = {}
    def mat(k):
        if k not in mats: mats[k] = glass(night) if k == 8 else solid(k,wet,dark)
        return mats[k]
    for name,v in told['names'].items():
        if any(w in name for w in ('· 3','· 2','Detailed vehicles','Foot contacts','Island summit','House signs',*less)): continue
        if not far and 'far' in name: continue
        f = v['file']; pos = turnup(field(f,'pos',3)); pos[:,2] += LOW; nor = turnup(field(f,'nor',3)); tint, surf, uv = field(f,'tint',3), field(f,'surf',3), field(f,'uv',2); tri = np.fromfile(f'{CITY}/{f}.index.bin','<u4').reshape(-1,3)
        if reach: c = at(about[0],0,about[1]); q = pos[tri].mean(1); tri = tri[np.hypot(q[:,0]-c.x,q[:,1]-c.y) < reach]
        if not len(tri): continue
        k = np.clip(surf[:,0].round(),0,15).astype(int); k = np.where((k == 2)&(nor[:,2] > .9)&(pos[:,2] < .4),17,k); tint = muted(tint,k)
        def part(label, tri, m, more={}):
            if not len(tri): return
            u, inv = np.unique(tri,return_inverse=True); return mesh(f'{name} {label}',pos[u],inv.reshape(-1,3),nor[u],uv[u],linear(tint[u]),{a:b[u] for a,b in more.items()},m,home)
        if 'walls' in name:
            w = field(f,'wall',14); h = w[:,4:8]; own = (h[:,1]*.6180+.31)%1; g = (tint@np.array([.3,.55,.15]))[:,None]; red = np.clip(((tint[:,0]-tint[:,1])/np.maximum(tint[:,0],.01)-.10)/.18,0,1)[:,None]
            sm = np.select([(own < .34)[:,None],(own < .56)[:,None],(own < .8)[:,None]],[np.array([1.03,.99,.92]),np.array([.95,.97,.99]),np.array([1.05,.97,.87])],np.array([.86,.87,.88])); bm = np.select([(own < .3)[:,None],(own < .52)[:,None],(own < .72)[:,None],(own < .86)[:,None]],[np.array([1.32,.94,.8])*1.1,np.array([1.16,.97,.88])*.98,np.array([1.1,1.01,.88])*1.3,np.array([1.03,1,.96])*1.25],np.array([1.36,.88,.72]))
            tint = np.clip(tint*.35+g*(sm*(1-red)+bm*red)*.65,0,1); part('',tri,mats.setdefault('walls',walls(night)),{'bay':w[:,0:4],'house':h,'red':red[:,0]}); continue
        glow = np.abs(surf[:,1]); more = {'glowing':np.where(k == 15,np.maximum(glow,1),glow)}
        if os.path.exists(f'{CITY}/{f}.png') and name != 'Asphalt': part('',tri,mats.setdefault(name,sheeted(f,night)),{**more,'pane':(k == 8)*1.}); continue
        for q in np.unique(k[tri[:,0]]):
            t = tri[k[tri[:,0]] == q]
            if q == 15: part('lamps',t,lamp_stuff(mats,night),more)
            elif q == 10: part('leaves',t,leaves(mats),more)
            else: part(str(q),t,mat(int(q)),more)
    return home
def lamp_stuff(mats, night):
    if 'lamp' not in mats: n = Net('city lamps'); t = n.attr('tint').outputs['Color']; n.tell(color=t,rough=.4,glow=t,bright=.6+6*night); mats['lamp'] = n.m
    return mats['lamp']
def leaves(mats):
    if 'leaf' not in mats: n = Net('city leaves'); t = n.attr('tint').outputs['Color']; n.tell(color=n.mix(1.,t,(.55,.6,.4,1),'MULTIPLY'),rough=.7); mats['leaf'] = n.m
    return mats['leaf']

# ---- things of Poly Haven's --------------------------------------------------------
kept = {}
def thing(name, where=(0,0,0), turn=0., size=1., tilt=(0,0), home=None, tall=None, only=None):
    """One of their models, standing on its foot; the second of a kind shares the first's mesh."""
    if name not in kept:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/{name}/{name}.gltf'); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update(); kept[name] = [(o.name,o.data,o.matrix_world.copy()) for o in new if o.type == 'MESH']
        for o in new: bpy.data.objects.remove(o)
    parts = [p for p in kept[name] if only is None or (only(p[0]) if callable(only) else only in p[0])]; pts = np.concatenate([np.array([(m@v.co)[:] for v in d.vertices]) for _,d,m in parts]); lo, hi = pts.min(0), pts.max(0)
    if tall: size = tall/(hi[2]-lo[2])
    e = bpy.data.objects.new(name,None); link(e,home); e.location = where; e.rotation_euler = (tilt[0],tilt[1],turn); e.scale = (size,)*3; mid = Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2]))
    for _,d,m in parts: o = bpy.data.objects.new(name,d); link(o,home); o.parent = e; o.matrix_parent_inverse = Matrix(); o.matrix_local = mid@m
    e['size'] = [float(x) for x in (hi-lo)*size]; return e

# ---- light and eye --------------------------------------------------------------------
# Where in each photographed sky the sun is: degrees from +x towards +y.
SUN = dict(belfast_sunset_puresky=-30.6,industrial_sunset_puresky=-36.9,kloppenheim_07_puresky=-36.2,qwantani_dawn_puresky=-34.8,qwantani_dusk_2_puresky=-36.2,qwantani_night_puresky=-84.7,qwantani_sunrise_puresky=-36.2,the_sky_is_on_fire=140.3)
def sky(name, turn=0., bright=1., tint=(1,1,1), seen=None, sun=None):
    """A photographed sky; `turn` in degrees about the upright; `seen`: how bright it is to the eye alone;
    `sun`: where its sun is to stand, degrees from +x towards +y."""
    if sun is not None: turn = SUN[name]-sun
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new
    o, b, i, m, c = N('ShaderNodeOutputWorld'), N('ShaderNodeBackground'), N('ShaderNodeTexEnvironment'), N('ShaderNodeMapping'), N('ShaderNodeTexCoord'); i.image = image(f'{PH}/{name}/{name}.hdr',False); i.image.colorspace_settings.name = 'Linear Rec.709'; m.inputs['Rotation'].default_value = (0,0,math.radians(turn))
    L(c.outputs['Generated'],m.inputs[0]); L(m.outputs[0],i.inputs[0]); x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; s = [q for q in x.inputs if q.enabled]; s[0].default_value = 1.; L(i.outputs[0],s[1]); s[2].default_value = (*tint,1); L(next(q for q in x.outputs if q.enabled),b.inputs[0]); b.inputs[1].default_value = bright
    if seen is not None: p, k = N('ShaderNodeLightPath'), N('ShaderNodeMath'); k.operation = 'MULTIPLY_ADD'; L(p.outputs[0],k.inputs[0]); k.inputs[1].default_value = seen-bright; k.inputs[2].default_value = bright; L(k.outputs[0],b.inputs[1])
    L(b.outputs[0],o.inputs[0]); return w
def sun(azimuth, height, power, color=(1,.86,.7), size=1.2):
    """`azimuth`: from where it comes, degrees from +x towards +y."""
    l = bpy.data.lights.new('sun','SUN'); l.energy = power; l.color = color; l.angle = math.radians(size); o = link(bpy.data.objects.new('sun',l)); a, h = math.radians(azimuth), math.radians(height); d = Vector((math.cos(a)*math.cos(h),math.sin(a)*math.cos(h),math.sin(h))); o.rotation_euler = d.to_track_quat('Z','Y').to_euler(); o['from'] = d[:]; return o
def lamp(where, power, size=.2, color=(1,.72,.45), to=None, kind='AREA', spread=None, seen=False, angle=60, soft=.5, air=1.):
    l = bpy.data.lights.new('lamp',kind); l.volume_factor = air; dim = air == 0; l.energy = power; l.color = color; o = link(bpy.data.objects.new('lamp',l)); o.location = where
    if kind == 'AREA': l.shape = 'DISK'; l.size = size; l.spread = math.radians(spread or 180)
    elif kind == 'SPOT': l.spot_size = math.radians(angle); l.spot_blend = soft; l.shadow_soft_size = size
    else: l.shadow_soft_size = size
    if to is not None: o.rotation_euler = (Vector(to)-Vector(where)).to_track_quat('-Z','Y').to_euler()
    o.visible_camera = seen; o.visible_volume_scatter = not dim; return o
def eye(where, to, lens=50., focus=None, stop=2.8, roll=0.):
    c = bpy.data.cameras.new('eye'); o = link(bpy.data.objects.new('eye',c)); bpy.context.scene.camera = o; c.sensor_width = 36.; c.lens = lens; c.clip_start = .03; c.clip_end = 9000; look(o,where,to,roll)
    c.dof.use_dof = True; c.dof.aperture_fstop = stop; c.dof.aperture_blades = 9; c.dof.focus_distance = (Vector(focus if focus is not None else to)-Vector(where)).length if not isinstance(focus,(int,float)) else focus; return o
def look(o, where, to, roll=0.): o.location = where; q = (Vector(to)-Vector(where)).to_track_quat('-Z','Y'); o.rotation_euler = (q@Quaternion((0,0,1),math.radians(roll))).to_euler()

def air(o):
    """The air between, laid into every stuff so that it is right through hair, glass and blur: `fog` metres till two thirds
    of a thing are lost in it, from `start` on; its colour, and brighter towards `to`, a point of the picture."""
    if not o.get('fog'): return
    s = bpy.context.scene
    def tint(N, L):
        c = o['air']
        if o.get('to') is None: v = N('ShaderNodeRGB'); v.outputs[0].default_value = (*c,1); return v.outputs[0]
        t, m, d, r = N('ShaderNodeTexCoord'), N('ShaderNodeMapping'), N('ShaderNodeVectorMath'), N('ShaderNodeMath'); k = 804/1920; m.inputs['Location'].default_value = (-o['to'][0]/k,-(1-o['to'][1]),0); m.inputs['Scale'].default_value = (1/k,1,0); L(t.outputs['Window'],m.inputs['Vector']); d.operation = 'DOT_PRODUCT'; L(m.outputs[0],d.inputs[0]); L(m.outputs[0],d.inputs[1])
        r.operation = 'MULTIPLY'; L(d.outputs['Value'],r.inputs[0]); r.inputs[1].default_value = -1/o.get('wide',.45)**2; e = N('ShaderNodeMath'); e.operation = 'EXPONENT'; L(r.outputs[0],e.inputs[0]); x = N('ShaderNodeVectorMath'); x.operation = 'MULTIPLY_ADD'; L(e.outputs[0],x.inputs[0]); x.inputs[1].default_value = o['glow']; x.inputs[2].default_value = c; return x.outputs[0]
    def lay(t, kind, much, shade):   # `much`: how much of it is air there
        N = t.nodes.new; L = t.links.new; end = next((n for n in t.nodes if n.type == kind and n.inputs['Surface'].is_linked),None)
        if not end: return
        was = end.inputs['Surface'].links[0].from_socket; p = N('ShaderNodeLightPath'); k = N('ShaderNodeMath'); k.operation = 'MULTIPLY'; L(p.outputs['Is Camera Ray'],k.inputs[0]); f = much(N,L)
        if hasattr(f,'node'): L(f,k.inputs[1])
        else: k.inputs[1].default_value = f
        f = k.outputs[0]; a = next((n.inputs['Alpha'] for n in t.nodes if n.type == 'BSDF_PRINCIPLED' and n.inputs['Alpha'].is_linked),None)
        if a is not None: q = N('ShaderNodeMath'); q.operation = 'MULTIPLY'; L(f,q.inputs[0]); L(a.links[0].from_socket,q.inputs[1]); f = q.outputs[0]
        e = N(shade); L(tint(N,L),e.inputs[0]); x = N('ShaderNodeMixShader'); L(f,x.inputs[0]); L(was,x.inputs[1]); L(e.outputs[0],x.inputs[2]); L(x.outputs[0],end.inputs['Surface'])
    def far(N, L):
        d, a, b, c = N('ShaderNodeCameraData'), N('ShaderNodeMath'), N('ShaderNodeMath'), N('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; L(d.outputs['View Distance'],a.inputs[0]); a.inputs[1].default_value = -1/o['fog']; a.inputs[2].default_value = o.get('start',0.)/o['fog']; b.operation = 'EXPONENT'; n = N('ShaderNodeMath'); n.operation = 'MINIMUM'; L(a.outputs[0],n.inputs[0]); n.inputs[1].default_value = 0.; L(n.outputs[0],b.inputs[0]); c.operation = 'MULTIPLY_ADD'; L(b.outputs[0],c.inputs[0]); c.inputs[1].default_value = -o.get('most',1.); c.inputs[2].default_value = o.get('most',1.); return c.outputs[0]
    for m in bpy.data.materials:
        if m.users and m.use_nodes and m.node_tree and not m.name.startswith('steam'): lay(m.node_tree,'OUTPUT_MATERIAL',far,'ShaderNodeEmission'); p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'),None); own = p is not None and (p.inputs['Emission Strength'].is_linked or p.inputs['Emission Strength'].default_value > 0); m.cycles.emission_sampling = m.cycles.emission_sampling if own else 'NONE'   # the air lights nothing
    lay(s.world.node_tree,'OUTPUT_WORLD',lambda N,L: o.get('skyfog',0.)*o.get('most',1.),'ShaderNodeBackground')

def shoot(path, wide=1920, high=804, samples=64, share=1.):
    """One picture, as light (OpenEXR): graded by grade.py."""
    s = bpy.context.scene; r = s.render; r.resolution_x, r.resolution_y = round(wide*share), round(high*share); r.resolution_percentage = 100; s.cycles.samples = samples; s.cycles.seed = 0 if os.environ.get('FILM_STILL_NOISE') else s.frame_current   # new noise each time: the same one again lies over the picture like a dirty pane
    f = r.image_settings; f.media_type = 'MULTI_LAYER_IMAGE' if hasattr(f,'media_type') else None; f.file_format = 'OPEN_EXR_MULTILAYER'; f.color_depth = '16'; f.exr_codec = 'ZIP'; r.filepath = path; import time; t = time.time(); bpy.ops.render.render(write_still=True); print('SHOT',path,'%.1f s'%(time.time()-t),flush=True)
