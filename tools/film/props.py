"""Things built for the film: boxes, turned and drawn shapes, sheets of paper with what is written on them,
steam, dust in the light, a microphone, a telephone."""
import math, random, numpy as np
from lib import *
def box(name, size, where, mat, turn=0., bevel=.004, home=None, tilt=(0,0)):
    """`where`: the middle of its foot."""
    x, y, z = (v/2 for v in size); V = [(a*x,b*y,c*z+z) for a in (-1,1) for b in (-1,1) for c in (-1,1)]; F = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]; me = bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.materials.append(mat); o = link(bpy.data.objects.new(name,me),home); o.location = where; o.rotation_euler = (tilt[0],tilt[1],math.radians(turn))
    if bevel: m = o.modifiers.new('b','BEVEL'); m.width = bevel; m.segments = 2; m.harden_normals = False
    me.polygons.foreach_set('use_smooth',np.zeros(6,bool)); return o
def lathe(name, outline, where, mat, n=48, home=None, turn=None, closed=False):
    """`outline`: (radius, height) from below upwards, turned about the upright."""
    P = np.array(outline,float); q = np.linspace(0,2*np.pi,n,endpoint=False); V = np.stack([P[:,0,None]*np.cos(q),P[:,0,None]*np.sin(q),np.repeat(P[:,1,None],n,1)],-1).reshape(-1,3); r = len(P); F = [(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(r-1) for j in range(n)]; me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],F); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.materials.append(mat); o = link(bpy.data.objects.new(name,me),home); o.location = where
    m = o.modifiers.new('e','EDGE_SPLIT'); m.split_angle = math.radians(38)
    if turn is not None: o.rotation_euler = turn
    return o
def tube(name, pts, r, mat, home=None, smooth=True, res=6):
    c = bpy.data.curves.new(name,'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.resolution_u = res; c.use_fill_caps = True; s = c.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co = (*q,1)
    if smooth: s.use_endpoint_u = True; s.order_u = 4
    c.materials.append(mat); o = link(bpy.data.objects.new(name,c),home); return o
def flat(name, v, data=False):
    """An image out of an array (rows from the top)."""
    h, w = v.shape[:2]; i = bpy.data.images.new(name,w,h,float_buffer=False); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; a = np.ones((h,w,4),'f4'); a[...,:v.shape[2]] = v[::-1]; i.pixels.foreach_set(a.ravel()); i.update(); i.pack(); return i

# ---- writing -------------------------------------------------------------------------
# Figures as a hand draws them: strokes in a box one high; the seven has two bars.
HAND = {'0':[[(.32,.95),(.10,.75),(.06,.35),(.25,.03),(.50,.12),(.60,.50),(.52,.85),(.32,.96)]],'1':[[(.12,.72),(.34,.97),(.30,.02)]],'2':[[(.08,.75),(.25,.97),(.50,.88),(.48,.60),(.08,.05),(.60,.06)]],'3':[[(.10,.92),(.50,.93),(.26,.58),(.55,.42),(.48,.08),(.08,.06)]],'4':[[(.36,.98),(.06,.38),(.62,.40)],[(.46,.66),(.42,-.02)]],'5':[[(.54,.95),(.18,.94),(.13,.55),(.46,.56),(.54,.25),(.32,.02),(.07,.10)]],'6':[[(.48,.97),(.16,.60),(.10,.22),(.32,.02),(.54,.22),(.42,.48),(.13,.32)]],
  '7':[[(.05,.93),(.60,.95),(.26,-.02)],[(.18,.60),(.56,.63)],[(.12,.42),(.50,.45)]],'8':[[(.48,.80),(.28,.97),(.12,.78),(.48,.35),(.34,.02),(.08,.22),(.46,.66),(.48,.80)]],'9':[[(.50,.72),(.26,.52),(.10,.75),(.32,.97),(.52,.75),(.44,.02)]],',':[[(.14,.06),(.08,-.14)]],'.':[[(.10,.03),(.13,.05)]],':':[[(.12,.62),(.14,.64)],[(.12,.16),(.14,.18)]],'m':[[(.04,.50),(.06,.02)],[(.05,.36),(.22,.52),(.28,.02)],[(.27,.36),(.46,.52),(.52,.02)]],'/':[[(.45,1.),(.02,-.05)]],'-':[[(.06,.45),(.46,.47)]],'+':[[(.04,.45),(.52,.47)],[(.28,.72),(.28,.20)]],'h':[[(.08,.98),(.07,.02)],[(.07,.32),(.28,.52),(.36,.02)]],'k':[[(.08,.98),(.07,.02)],[(.40,.52),(.08,.26),(.42,.02)]],'=':[[(.05,.58),(.48,.60)],[(.05,.34),(.48,.36)]]}
def ink(a, lines, size, at_, rnd, color=(.05,.07,.22), wide=1.3, slope=.10, aim=0.):
    """Writes onto the picture `a`: `size` how high a figure is, `at_` where the first line stands (from the left, from the top)."""
    H, W = a.shape[:2]; y0 = at_[1]
    for line in lines:
        x = at_[0]+rnd.uniform(-.1,.1)*size
        for ch in line:
            if ch == ' ': x += .45*size; continue
            jx, jy, k = rnd.uniform(-.03,.03), rnd.uniform(-.05,.05), rnd.uniform(.93,1.08)
            for s in HAND[ch]:
                p = np.array(s)+np.array([[rnd.uniform(-.02,.02),rnd.uniform(-.02,.02)] for _ in s]); t = np.linspace(0,len(p)-1,18*len(p)); i = np.minimum(t.astype(int),len(p)-2); f = (t-i)[:,None]; q = lambda j: p[np.clip(j,0,len(p)-1)]; c = .5*((2*q(i))+(-q(i-1)+q(i+1))*f+(2*q(i-1)-5*q(i)+4*q(i+1)-q(i+2))*f*f+(-q(i-1)+3*q(i)-3*q(i+1)+q(i+2))*f**3)
                X = x+(c[:,0]*k+jx+slope*c[:,1])*size*.95; Y = y0-(c[:,1]*k+jy)*size+aim*(x-at_[0])
                for u,v,z in zip(np.interp(np.linspace(0,1,len(X)*5),np.linspace(0,1,len(X)),X),np.interp(np.linspace(0,1,len(X)*5),np.linspace(0,1,len(X)),Y),range(9999)):
                    r = wide*(1+.25*math.sin(z*.11+x)); lo = (max(0,int(u-r-2)),max(0,int(v-r-2))); g = np.mgrid[lo[1]:min(H,int(v+r+3)),lo[0]:min(W,int(u+r+3))]
                    if g.size == 0: continue
                    d = np.clip(r+.5-np.hypot(g[1]-u,g[0]-v),0,1)[...,None]*.85; b = a[g[0].min():g[0].max()+1,g[1].min():g[1].max()+1,:3]; b[:] = np.minimum(b,b*(1-d)+np.array(color)*d)
            x += (.80 if ch not in ',.1:' else .42 if ch != '1' else .58)*size
        y0 += size*1.55
    return a
def sheet(w=700, h=990, lines=True, tint=(.93,.91,.85), seed=1):
    r = np.random.default_rng(seed); a = np.ones((h,w,3),'f4')*np.array(tint); a *= 1+.012*r.standard_normal((h,w,1)); y, x = np.mgrid[0:h,0:w]
    if lines: a[(y%33 == 0)&(y > 90)] *= np.array([.72,.82,.93]); a[(x == 78)] *= np.array([.95,.6,.6])
    return np.clip(a,0,1).astype('f4')
def paper(name, img, where, size=(.21,.297), turn=0., curl=.006, home=None, seed=0, tilt=(0,0), rough=.75):
    """A sheet lying, a little bent; `where`: its middle."""
    n = 15; r = random.Random(seed); a, b, c = r.uniform(-1,1), r.uniform(-1,1), r.uniform(0,6); X, Y = np.meshgrid(np.linspace(-.5,.5,n),np.linspace(-.5,.5,n)); Z = curl*(1.2*(X*a+Y*b)**2*4+.35*np.sin(3*X+c)*np.cos(2.4*Y+c)+.35)+.0006; V = np.stack([X*size[0],Y*size[1],Z],-1).reshape(-1,3); i = np.arange(n*n).reshape(n,n); q = np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); T = np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); UV = np.stack([X+.5,Y+.5],-1).reshape(-1,2)
    m = Net('paper '+name); t = m.add('TexImage',image=img); m.tell(color=t.outputs[0],rough=rough,spec=.3); d = m.add('BsdfTranslucent'); m.join(t.outputs[0],d.inputs[0]); s = m.add('MixShader'); s.inputs[0].default_value = .5 if name.startswith('blown') else .18; m.join(m.p.outputs[0],s.inputs[1]); m.join(d.outputs[0],s.inputs[2]); m.join(s.outputs[0],m.out.inputs[0]); o = mesh(name,V,T,uv=UV,mat=m.m,home=home); o.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); o.location = where; o.rotation_euler = (tilt[0],tilt[1],math.radians(turn)); return o

# ---- air ------------------------------------------------------------------------------
def steam(where, tall=.22, wide=.07, strength=.5, color=(1,.93,.85), home=None, seed=0., speed=1.):
    """What rises from a hot cup: a veil that always turns to the eye, its wisps climbing with the time."""
    n = Net('steam'); n.t.nodes.remove(n.p); c = n.add('TexCoord'); s = n.add('SeparateXYZ'); n.join(c.outputs['UV'],s.inputs[0]); u, v = s.outputs[0], s.outputs[1]; w = n.add('Value'); d = w.outputs[0].driver_add('default_value').driver; d.type = 'SCRIPTED'; d.expression = f'frame/24*{speed}+{seed}'
    f = n.add('CombineXYZ'); n.put(f.inputs[0],n.math('MULTIPLY',n.math('SUBTRACT',u,.5),n.fmix(v,2.6,1.3))); n.put(f.inputs[1],n.math('SUBTRACT',n.math('MULTIPLY',v,1.25),n.math('MULTIPLY',w.outputs[0],.55))); n.put(f.inputs[2],n.math('MULTIPLY',w.outputs[0],.16)); a = n.add('TexNoise',normalize=True); a.inputs['Scale'].default_value = 1.; a.inputs['Detail'].default_value = 3.; a.inputs['Distortion'].default_value = 1.6; n.join(f.outputs[0],a.inputs['Vector']); wisp = n.math('POWER',n.ramp(a.outputs[0],.36,.90),1.3); mid = n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',u,.5)),.0,.46,1.,0.); up = n.math('MULTIPLY',n.ramp(v,0.,.22),n.ramp(v,.25,1.,1.,0.)); k = n.math('MULTIPLY',n.math('MULTIPLY',wisp,mid),n.math('MULTIPLY',up,strength),clamp=True)
    e = n.add('BsdfTranslucent'); e.inputs[0].default_value = (*color,1); t = n.add('BsdfTransparent'); x = n.add('MixShader'); n.put(x.inputs[0],k); n.join(t.outputs[0],x.inputs[1]); n.join(e.outputs[0],x.inputs[2]); n.join(x.outputs[0],n.out.inputs[0])
    o = mesh('steam',[(-wide,0,0),(wide,0,0),(wide*1.5,0,tall),(-wide*1.5,0,tall)],[(0,1,2),(0,2,3)],uv=[(0,0),(1,0),(1,1),(0,1)],mat=n.m,home=home); o.location = where; q = o.constraints.new('LOCKED_TRACK'); q.target = bpy.context.scene.camera; q.track_axis = 'TRACK_NEGATIVE_Y'; q.lock_axis = 'LOCK_Z'; o.visible_shadow = False; o['steam'] = 1; return o
def motes(lo, hi, count, size=.0012, color=(1,.85,.65), seed=4, drift=.02, bright=0.):
    """Dust that hangs in the light, each grain on a slow way of its own."""
    r = random.Random(seed); m = Net('mote'); m.tell(color=(*color,1),rough=.8,glow=(*color,1),bright=bright); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1); q = bpy.context.object; q.data.materials.append(m.m); me = q.data; bpy.data.objects.remove(q); out = []
    for i in range(count):
        o = link(bpy.data.objects.new('mote',me)); p = [r.uniform(a,b) for a,b in zip(lo,hi)]; o.scale = (size*r.uniform(.4,1.3),)*3; w = [r.uniform(-drift,drift) for _ in range(3)]; o['from'], o['way'] = p, w; o.location = p; out.append(o)
    return out
def drifting(things, frame):
    t = frame/24
    for o in things: p, w = o['from'], o['way']; o.location = [p[k]+w[k]*t+.004*math.sin(t*1.3+p[0]*50+k*2) for k in range(3)]; o.keyframe_insert('location',frame=frame)

# ---- a microphone, a telephone ------------------------------------------------------------
def metal(name='steel', color=(.55,.55,.56,1), rough=.28): return stuff(name,'metal_plate',.6,color,rough=rough,metal=1.,bump=.0004,keep=0,stain=.1)
def hard(name, color, rough=.4, coat=0.): n = Net(name); s = n.noise(60.,3.,n.add('TexCoord').outputs['Object']); n.tell(color=color,rough=n.math('ADD',rough-.08,n.math('MULTIPLY',s,.16)),coat=coat); return n.m
def microphone(head, foot, elbow, way=(0,-1,0), home=None):
    """A broadcaster's one, on a jointed arm; `head`: the middle of its basket, `way`: which way it is spoken into from."""
    steel, black = metal('mic steel',(.62,.60,.57,1),.25), hard('mic black',(.012,.012,.013,1),.42); q = Vector(way).to_track_quat('Z','Y'); h = Vector(head); e = q.to_euler()
    g = Net('grille'); c = g.add('TexCoord'); w = g.add('TexBrick',offset=.5); g.join(c.outputs['UV'],w.inputs['Vector']); mesh_ = lathe('mic basket',[(0,.052),(.012,.0515),(.021,.047),(.0255,.038),(.0265,.028),(.0265,0)],h,g.m,64,home,e); ob = g.add('TexCoord').outputs['Object']; s = g.add('SeparateXYZ'); g.join(ob,s.inputs[0]); an = g.math('ARCTAN2',s.outputs[1],s.outputs[0]); a = g.math('ABSOLUTE',g.math('SINE',g.math('ADD',g.math('MULTIPLY',an,20.),g.math('MULTIPLY',s.outputs[2],760.)))); b = g.math('ABSOLUTE',g.math('SINE',g.math('SUBTRACT',g.math('MULTIPLY',an,20.),g.math('MULTIPLY',s.outputs[2],760.)))); k = g.ramp(g.math('MINIMUM',a,b),.18,.42,1.,0.); g.tell(color=g.mix(k,(.006,.006,.006,1),(.55,.54,.52,1)),rough=.3,metal=k); g.bump(k,.0009,1.)
    lathe('mic ring',[(.0268,-.004),(.0285,-.003),(.0285,.003),(.0268,.004)],h,steel,64,home,e); lathe('mic body',[(0,-.135),(.016,-.135),(.0225,-.128),(.0255,-.05),(.0268,0)],h,black,64,home,e); lathe('mic band',[(.0262,-.030),(.0268,-.029),(.0268,-.022),(.0264,-.021)],h,steel,64,home,e)
    back = h+q@Vector((0,0,-.09)); ring = [back+q@Vector((.043*math.cos(a),.043*math.sin(a),0)) for a in np.linspace(0,2*math.pi,24)]; tube('mic cradle',ring,.0028,steel,home); el, ft = Vector(elbow), Vector(foot); up = back+Vector((0,0,.043))
    for a,b in ((up,el),(el,ft)):
        d = (b-a).normalized(); s = d.cross(Vector((0,0,1))).normalized()*.011
        for k in (-1,1): tube('mic arm',[a+s*k*.6,b+s*k],.0045,black,home,False)
        c = [a+d*(.10+.0032*i)+Vector((math.cos(i*1.25),0,math.sin(i*1.25)))*.0062+Vector((0,0,.014)) for i in range(60)]; tube('mic spring',c,.0009,steel,home,False)
    for p in (up,el): lathe('mic joint',[(0,-.012),(.011,-.012),(.011,.012),(0,.012)],p,steel,24,home,(math.pi/2,0,0))
    lathe('mic foot',[(0,0),(.034,0),(.034,.012),(.014,.018),(.014,.05),(0,.05)],(ft.x,ft.y,ft.z-.03),black,40,home); tube('mic lead',[back+q@Vector((0,0,-.05)),back+Vector((.02,.02,.02)),(up+el)/2+Vector((.01,.02,-.05)),el+Vector((0,.02,-.02)),(el+ft)/2+Vector((0,.03,-.05)),ft+Vector((.02,.03,0))],.0028,black,home); return h
def handset(home=None):
    """A telephone's, 21 cm, lying along x, its ear end at +x, its mouths towards -z; → an empty to move it by."""
    e = link(bpy.data.objects.new('handset',None),home); m = hard('bakelite',(.010,.010,.011,1),.22,.6); P = [(-.088,0,-.012),(-.075,0,.010),(-.045,0,.026),(0,0,.031),(.045,0,.026),(.075,0,.010),(.088,0,-.012)]
    c = tube('grip',P,.0125,m,home); c.data.taper_object = None; c.parent = e; c.scale = (1,1.25,1)
    for x in (-.086,.086):
        o = lathe('cup',[(0,-.018),(.022,-.018),(.0275,-.012),(.0285,-.002),(.022,.010),(.010,.016),(0,.017)],(x,0,-.014),m,48,home); o.parent = e; o.rotation_euler = (0,math.radians(-12 if x > 0 else 12),0)
    return e
def mug(where, color=(.75,.72,.66,1), fill=(.035,.016,.006,1), r=.041, h=.092, turn=0., home=None):
    n = Net('glaze'); s = n.noise(25.,4.,n.add('TexCoord').outputs['Object']); n.tell(color=n.mix(n.ramp(s,.35,.8),color,tuple(c*.72 for c in color[:3])+(1,)),rough=.16,coat=.6); w = r*.90; lathe('mug',[(0,.004),(r*.80,0),(r*.92,.004),(r,.02),(r,h-.002),(r-.0016,h),(w,h-.002),(w,h*.86)],where,n.m,64,home); l = Net('coffee'); l.tell(color=fill,rough=.05); lathe('coffee',[(w+.0004,h*.80),(0,h*.80)][::-1],where,l.m,48,home)
    a = math.radians(turn); d = Vector((math.cos(a),math.sin(a),0)); b = Vector(where); tube('ear',[b+d*(r-.003)+Vector((0,0,h*.80)),b+d*(r+.020)+Vector((0,0,h*.84)),b+d*(r+.032)+Vector((0,0,h*.55)),b+d*(r+.022)+Vector((0,0,h*.25)),b+d*(r-.003)+Vector((0,0,h*.24))],.0050,n.m,home); return b+Vector((0,0,h*.82))
