"""The scenes at the end of chapters 3, 5, 6 and 7 (scenes.py has those of 1, what they are for, and how to run them)."""
from scenes import *
from scenes import scene, SCENES, said
from cars import Car
from lib import turnup
def named(name):
    def put(f): SCENES[name] = f; return f
    return put
def off(o): o.visible_glossy = False; return o
def river(where, size, color=(.010,.020,.022,1), wave=.02, fine=.004, rough=.06, scale=1.6):
    """Water that hardly moves."""
    n = Net('river'); p = n.add('NewGeometry').outputs['Position']; m = n.add('Mapping'); m.inputs['Scale'].default_value = (1.,.45,1.); n.join(p,m.inputs[0]); q = m.outputs[0]; h = n.math('ADD',n.math('MULTIPLY',n.noise(scale,3.,q),wave),n.math('MULTIPLY',n.noise(scale*7,3.,q),fine)); n.tell(color=color,rough=rough,spec=.5,ior=1.33); n.bump(h,1.,1.); w, d = size; o = mesh('river',[(-w/2,-d/2,0),(w/2,-d/2,0),(w/2,d/2,0),(-w/2,d/2,0)],[(0,1,2),(0,2,3)],mat=n.m); o.location = where; return o
def skiff(long=4.2, wide=1.16, high=.44, wood=None, inside=None, holes=()):
    """A flat wooden boat to scull, her bow to +x, her floor at 0; → an empty to lay her by. `holes`: [(x, side, z)] through her planks."""
    e = link(bpy.data.objects.new('skiff',None)); n = 40; half = lambda t: wide/2*(1-abs(t)**2.7)**.8+(.0675-.0325*math.tanh(4*t))*(1-abs(t)**9); top = lambda t: high+.24*abs(t)**2.6; low = lambda t: .30*max(0,abs(t)-.55)**1.7*(1.25 if t > 0 else 1.); parts = []
    def shell(inset, mat, name):
        V, T = [], []
        for i in range(n+1):
            t = -1+2*i/n; w = max(.012,half(t)-inset); b, h = low(t)+inset*.8, top(t); x = t*(long/2-inset)
            V += [(x,-w,h),(x,-w*.93,b+(h-b)*.5),(x,-w*.80,b),(x,0,b-.004),(x,w*.80,b),(x,w*.93,b+(h-b)*.5),(x,w,h)]
        for i in range(n):
            for j in range(6): a = i*7+j; q = [(a,a+1,a+8),(a,a+8,a+7)]; T += q if inset else [k[::-1] for k in q]
        for a in (0,n*7): T += [(a,a+j,a+j+1) for j in range(1,6)]
        o = mesh(name,V,T,mat=mat); o.parent = e; parts.append(o)
    shell(0,wood,'hull'); shell(.028,inside or wood,'hull in')
    for s in (-1,1): c = tube('rail',[((-1+2*i/n)*long/2,s*half(-1+2*i/n),top(-1+2*i/n)) for i in range(n+1)],.024,wood); c.parent = e
    for t in (-.62,-.05,.52): w = half(t)-.02; slab((.24,2*w,.026),(t*long/2,0,high*.72),inside or wood,.004).parent = e
    for t in np.linspace(-.8,.8,9): w = half(t)-.035; c = tube('rib',[(t*long/2,-w,top(t)-.03),(t*long/2,-w*.86,low(t)+.06),(t*long/2,0,low(t)+.035),(t*long/2,w*.86,low(t)+.06),(t*long/2,w,top(t)-.03)],.014,inside or wood); c.parent = e
    for k in range(7):   # boards laid in her, above the water outside
        y = (k-3)*.128; L = [t for t in np.linspace(-.80,.80,81) if half(t)*.86-.04 > abs(y)+.06]
        if L: slab(((L[-1]-L[0])*long/2,.118,.018),((L[-1]+L[0])/2*long/2,y,.135),inside or wood,.004).parent = e
    for t in (-1,1): slab((.05,.10 if t > 0 else .24,.16),(t*(long/2-.01),0,top(1)-.13),wood,.01).parent = e
    if holes:   # rounds that went through both planks: a dark hole, pale splinters about it
        dark = hard('hole',(.002,.002,.002,1),.9); pale = hard('split wood',(.36,.23,.12,1),.8); r = random.Random(4)
        for x,s,z in holes:
            t = 2*x/long; y = s*(half(t)*(.93+.07*(z-high*.5)/(high*.5)) if z > high*.5 else half(t)*.9); d = lathe('hole',[(.0,.0),(.013,.0),(.015,-.001)],(x,y+s*.006,z),dark,20); d.rotation_euler = (math.radians(90)*(-s),0,0); d.parent = e
            for _ in range(7): a = r.uniform(0,6.28); l = r.uniform(.022,.055); c = tube('splinter',[(x+.012*math.cos(a),y+s*.005,z+.012*math.sin(a)),(x+l*math.cos(a)*1.6,y+s*.007,z+l*math.sin(a)*.5)],.0028,pale,res=2); c.data.splines[0].points[-1].radius = .2; c.parent = e
    return e
def oar(p, q, wood, turn=0.):
    """From its grip at p to the end of its blade at q."""
    a, b = Vector(p), Vector(q); d = (b-a); l = d.length; e = link(bpy.data.objects.new('oar',None)); c = tube('loom',[(0,0,0),(0,0,l*.4),(0,0,l*.72)],.019,wood); c.parent = e; k = [(0,.68),(.028,.72),(.062,.78),(.074,.88),(.070,.985),(.040,1.)]; V = [(x,s*.007*(1.2-z*.4),z*l) for s in (-1,1) for x,z in k]+[(-x,s*.007*(1.2-z*.4),z*l) for s in (-1,1) for x,z in k]; m = len(k); T = []
    for i in range(m-1): f, g = i, i+m; a1, b1 = i+2*m, i+3*m; T += [(f,f+1,a1+1),(f,a1+1,a1),(g,b1,b1+1),(g,b1+1,g+1),(f,g+1,f+1),(f,g,g+1),(a1,a1+1,b1+1),(a1,b1+1,b1)]
    T += [(m-1,2*m-1,4*m-1),(m-1,4*m-1,3*m-1)]; o = mesh('blade',V,T,mat=wood); o.parent = e; tube('grip',[(-.05,0,0),(.05,0,0)],.016,wood).parent = e; e.location = a; e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = d.to_track_quat('Z','Y')@Quaternion((0,0,1),math.radians(turn)); return e
def rope(pts, r=.009, color=(.36,.27,.15,1)): n = Net('rope'); g = n.add('TexCoord'); w = n.add('TexWave',wave_type='BANDS',bands_direction='DIAGONAL'); w.inputs['Scale'].default_value = 60.; n.join(g.outputs['Object'],w.inputs[0]); n.tell(color=color,rough=.9); n.bump(w.outputs[0],.003,1.); return tube('rope',pts,r,n.m)
def flame_at(where, bright=60., power=11., tall=.030, color=(1.,.60,.26)): flame(Vector(where),bright,tall); lamp(Vector(where)+Vector((0,0,tall*.5)),power,.018,color,kind='POINT')
def lantern(where, turn=0., size=1., lit=True, power=14., hook=None):
    """A wooden lantern; lit, its panes glow as old glass does."""
    e = thing('wooden_lantern_01',where,turn,size); n = Net('lantern pane'); n.t.nodes.remove(n.p); f = n.add('LayerWeight'); f.inputs[0].default_value = .3; t = n.add('BsdfTransparent'); g = n.add('BsdfGlossy'); g.inputs['Roughness'].default_value = .06; x = n.add('MixShader'); n.put(x.inputs[0],n.math('ADD',n.math('MULTIPLY',f.outputs['Facing'],.30),.05)); n.join(t.outputs[0],x.inputs[1]); n.join(g.outputs[0],x.inputs[2]); a = n.add('AddShader'); w = n.add('Emission'); w.inputs[0].default_value = (1.,.50,.18,1); n.put(w.inputs[1],n.math('MULTIPLY',n.noise(9.,3.),1.1 if lit else 0.)); n.join(x.outputs[0],a.inputs[0]); n.join(w.outputs[0],a.inputs[1]); n.join(a.outputs[0],n.out.inputs[0]); m = n.m
    for o in e.children:
        for k,q in enumerate(o.material_slots):
            if 'glass' in q.material.name: o.data = o.data.copy(); o.data.materials[k] = m
    p = Vector(where)+Vector((0,0,.075*size)); wax = Net('wax'); wax.tell(color=(.80,.72,.56,1),rough=.35,sub=.6); lathe('candle',[(.024*size,0),(.024*size,.045*size),(0,.045*size)],p,wax.m,28)
    if lit: flame_at(p+Vector((0,0,.050*size)),170.,power,.052*size)
    return e
def mist(lo, hi, thick, ani=.3):
    n = Net('mist'); n.t.nodes.remove(n.p); v = n.add('VolumeScatter'); v.inputs['Density'].default_value = thick; v.inputs['Anisotropy'].default_value = ani; n.join(v.outputs[0],n.out.inputs[1]); return box('mist',tuple(b-a for a,b in zip(lo,hi)),((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]-.05),n.m,bevel=0)   # its underside not in the plane of the water
def reeds(spots, seed=3, tall=(1.2,2.2), color=((.10,.105,.040,1),(.16,.135,.060,1),(.060,.080,.030,1))):
    """Clumps of reed, blade by blade: [(x, y, how many, how wide)]."""
    r = random.Random(seed); ms = [hard('reed %d'%k,c,.6) for k,c in enumerate(color)]; B = [([],[]) for _ in ms]
    for x,y,count,wide in spots:
        for _ in range(count):
            V, T = B[r.randrange(len(ms))]; a, l = r.uniform(0,6.28), r.uniform(*tall); px, py = x+r.gauss(0,wide), y+r.gauss(0,wide*.6); lean = r.uniform(.06,.42)*l; w = r.uniform(.006,.013); b = len(V); s = (-math.sin(a)*w,math.cos(a)*w)
            for i in range(8): t = i/7; q = 1-t**2.2; X, Y, Z = px+math.cos(a)*lean*t**2.2, py+math.sin(a)*lean*t**2.2, l*(t-.22*lean/l*t**3)-.08; V += [(X-s[0]*q,Y-s[1]*q,Z),(X+s[0]*q,Y+s[1]*q,Z)]
            for i in range(7): m = b+2*i; T += [(m,m+1,m+3),(m,m+3,m+2)]
    for (V,T),m in zip(B,ms): mesh('reeds',V,T,mat=m)
def pencils(where, seed=1):
    x, y, z = where; r = random.Random(seed); thing('stationery_supplies',where,0,1.,only='pencilcup')
    for k,(q,l) in enumerate((('pencil_new_a',.19),('pencil_new_b',.17),('pencil_old',.09),('pen_blue',.16),('pen_red',.14))): a = k*1.26+r.uniform(-.2,.2); t = math.radians(r.uniform(72,80)); e = thing('stationery_supplies',(0,0,0),0,1.,only=q); e.rotation_euler = (0,-t if k%2 else -t,a); e.location = (x+math.cos(a)*.006,y+math.sin(a)*.006,z+.006+l*.5*math.sin(t))
def glasses(where, turn=0., size=1., what='round_spectacles'):
    e = thing(what,where,turn,size); n = Net('lens'); n.t.nodes.remove(n.p); t = n.add('BsdfTransparent'); g = n.add('BsdfGlossy'); g.inputs['Roughness'].default_value = .02; f = n.add('LayerWeight'); f.inputs[0].default_value = .35; x = n.add('MixShader'); n.put(x.inputs[0],n.math('ADD',n.math('MULTIPLY',f.outputs['Facing'],.5),.06)); n.join(t.outputs[0],x.inputs[1]); n.join(g.outputs[0],x.inputs[2]); n.join(x.outputs[0],n.out.inputs[0])
    for o in e.children:
        for k,q in enumerate(o.material_slots):
            if any(w in q.material.name.lower() for w in ('glass','lens')): o.data.materials[k] = n.m
    return e
def rounded(o, r=.03, n=5): o.modifiers['b'].width = r; o.modifiers['b'].segments = n; o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); return o
def folded(where, turn, mats, wide=.52, deep=.38, high=.062):
    """Blankets folded, one on another."""
    x, y, z = where; r = random.Random(3)
    for k,m in enumerate(mats):
        for h in range(2): o = rounded(box('blanket',(wide+r.uniform(-.02,.02),deep+r.uniform(-.02,.02),high/2+.004),(x+r.uniform(-.012,.012),y+r.uniform(-.012,.012),z+k*high+h*high/2),m,turn+r.uniform(-3,3),.012),.013,4)
        a = math.radians(turn); q = tube('fold',[(x+math.cos(a)*t*wide*.49+math.sin(a)*deep*.5,y+math.sin(a)*t*wide*.49-math.cos(a)*deep*.5,z+k*high+high/2) for t in (-1,0,1)],high*.46,m)
def blankets(): return [stuff('blanket %d'%k,'wool_boucle',.30,c,bump=.004,keep=.1,rough=.95) for k,c in enumerate(((.22,.055,.045,1),(.060,.095,.15,1),(.30,.24,.14,1),(.075,.12,.075,1),(.26,.15,.06,1)))]
def laid(name, img, where, size, turn=0., tilt=0., curl=.004): return paper(name,said(img) if isinstance(img,str) else img,where,size,turn,curl,tilt=(math.radians(tilt),0))

# ---- chapter 3: those who steer on the river --------------------------------------------
def night_river(y, far=60, lights=9, seed=2, glow=(1.,.62,.30)):
    """The other bank: black, a few windows, their light on the water."""
    r = random.Random(seed); dark = hard('far bank',(.006,.008,.010,1),.9)
    for k in range(26): w = r.uniform(4,10); slab((w,2,r.uniform(1.5,6)),(-90+k*7.2+r.uniform(-2,2),y+far,-.2),dark)
    g = Net('far light'); g.tell(color=(0,0,0,1),glow=(*glow,1),bright=26.)
    for _ in range(lights): slab((r.uniform(.25,.5),.05,r.uniform(.4,.7)),(r.uniform(-30,30),y+far-1.2,r.uniform(.8,3.4)),g.m)
@scene
def mooring():
    """Their boat is home: made fast under a roof, the lamp on her bow lit, two bowls, the oars side by side."""
    cam = eye((-1.62,-2.28,1.72),(.10,.30,.52),29,focus=(.0,-.10,.55),stop=4.5); wood = stuff('hull','weathered_planks',1.1,(.115,.150,.115,1),bump=.004,keep=.35,stain=.4,rough=.55); inn = stuff('hull in','weathered_planks',1.0,(.25,.165,.090,1),bump=.004,keep=.45,rough=.55); post = stuff('post','weathered_planks',1.3,(.13,.095,.065,1),bump=.006,keep=.5)
    river((0,20,-.02),(160,70),wave=.030,fine=.0035); night_river(6,38,16,2); e = skiff(4.3,1.24,.44,wood,inn); e.location = (.35,.30,-.10); e.rotation_euler = (math.radians(1.5),0,math.radians(9))
    # The jetty before her, posts, the roof's edge.
    for k in range(9): slab((3.9,.155,.045),(-.9+.02*(k%3),-1.02-.165*k,.40),post,.006).rotation_euler = (0,0,math.radians([.3,-.4,.2][k%3]))
    for x,y in ((-1.98,-.86),(2.55,1.70),(-1.7,1.95),(2.3,-.95)): lathe('post',[(.075,-1.5),(.075,3.2)],(x,y,0),post,20)
    slab((8,.12,.16),(0,1.85,2.02),post,.01); [slab((.09,4.4,.10),(x,0,2.20),post,.01) for x in (-2.6,-1.3,0,1.3,2.6)]; slab((8,5,.03),(0,0,2.32),stuff('tin roof','rusty_painted_metal',1.6,(.10,.13,.12,1),bump=.004,keep=.3))
    lay = lambda *p: tuple(e.matrix_world@Vector(p)); bpy.context.view_layer.update()
    # What is in her: a board across with two bowls, still warm, a thermos; the oars; a coat over the thwart.
    b = lay(-.10,-.02,.345); top = b[2]; SPILL['z'] = 0.; c = china(); st = hard('bamboo',(.26,.14,.055,1),.45)
    for (x,y),k in (((-.17,-.21),1),((.12,.00),2)): p = lay(-.10+x*.55,y*1.6,.345); bowl((p[0],p[1],top-.004),c,.066,.062); l = Net('porridge'); l.tell(color=(.70,.62,.46,1),rough=.22,sub=.3); lathe('porridge',[(.058,.046),(.03,.048),(0,.048)][::1],(p[0],p[1],top-.004),l.m,48); sticks((p[0]-.06,p[1]-.05,top+.058),(p[0]+.13,p[1]+.045,top+.064),st)
    ow = stuff('oar wood','weathered_planks',.8,(.33,.22,.12,1),bump=.002,keep=.4,rough=.5)
    for s in (0,1): oar(lay(-1.62,.16+.13*s,.47),lay(1.12,.10+.13*s,.40),ow,84)
    p = lay(1.62,0,.54); lantern((p[0],p[1],p[2]-.03),30,1.05,power=17.); q = lay(2.12,0,.62); rope([q,(q[0]+.10,q[1]-.35,.50),(q[0]+.06,q[1]-.80,.52),(2.30,-.90,.62)],.011)
    for k in range(3): lathe('turn',[(.082+.011*math.cos(a),.62+.024*k+.011*math.sin(a)) for a in np.linspace(0,6.28,10)],(2.30,-.95,0),bpy.data.materials['rope'],28)
    f = blankets()[1]; cloth('coat',.46,.52,lay(-1.30,0,.35),20,f,high=.05)
    lamp((-1.2,-1.0,2.1),16.,.10,(1.,.66,.34),to=(-.2,.1,.4),spread=150); lamp((-3,-3,3),18.,2.,(.40,.56,.95),to=(0,0,.4)); off(lamp((3,4,3.4),60.,1.2,(.42,.60,1.),to=(.4,.3,.3))); sky('qwantani_night_puresky',bright=.05,tint=(.7,.85,1.2)); mist((-30,3,-.02),(30,60,5),.006)
    return dict(second=lambda: None,look=dict(ev=1.15,warm=.12,bloom=.22,vignette=.38,sat=1.06))
@scene
def boat():
    """Bà Sáu's porridge boat, adrift in the reeds at first light: the pot, the bowls, a row of holes, the oar trailing. The second light is the last of her stove."""
    cam = eye((-1.05,-3.35,1.30),(.12,.35,.42),31,focus=(-.05,-.35,.45),stop=5.6); wood = stuff('hull','weathered_planks',1.2,(.17,.115,.075,1),bump=.005,keep=.5,stain=.45,rough=.6); inn = stuff('hull in','weathered_planks',1.,(.20,.145,.095,1),bump=.004,keep=.5,rough=.65)
    river((0,20,-.02),(160,80),(.018,.026,.026,1),wave=.020,fine=.0022,rough=.05); e = skiff(4.0,1.16,.46,wood,inn,[(-1.22+.36*k,-1,.33+.035*((k*5)%3-1)) for k in range(7)]); e.location = (.15,.30,-.13); e.rotation_euler = (math.radians(4.5),math.radians(-1.2),math.radians(-13)); bpy.context.view_layer.update(); lay = lambda *p: tuple(e.matrix_world@Vector(p)); upright = e.matrix_world.to_euler()
    # Her stove, the pot on it, the ladle; bowls in their basket, one on the floor; her hat.
    iron = stuff('stove','rusty_metal_02',.5,(.10,.075,.060,1),bump=.004,keep=.5,rough=.75); p = lay(-.42,.02,.10); s_ = lathe('stove',[(.15,0),(.17,.02),(.165,.24),(.185,.27),(.18,.285),(.15,.27),(.145,.05),(0,.05)],p,iron,48); s_.rotation_euler = upright
    m = stuff('pot tin','painted_plaster_wall',.9,(.42,.41,.39,1),rough=.38,metal=1.,bump=.0006,keep=0,stain=.35); q = lay(-.42,.02,.385); k = lathe('pot',[(0,.0),(.155,0),(.172,.02),(.175,.20),(.185,.21),(.178,.212),(.166,.20),(.163,.02)],q,m,64); k.rotation_euler = upright; l = Net('porridge'); l.tell(color=(.60,.54,.42,1),rough=.30,sub=.2); o = lathe('porridge',[(.165,.150),(.08,.153),(0,.153)],q,l.m,48); o.rotation_euler = upright; w = lay(-.42,.02,.53); lad = hard('ladle',(.38,.37,.35,1),.35); tube('ladle',[(w[0]+.02,w[1],w[2]),(w[0]+.13,w[1]+.05,w[2]+.11),(w[0]+.25,w[1]+.10,w[2]+.25),(w[0]+.27,w[1]+.10,w[2]+.24)],.006,lad)
    c = china()
    for (x,y),t in (((.10,-.16),0),((.13,.04),0),((.08,.22),0),((.30,-.08),0)): v = lay(x,y,.345); [bowl((v[0],v[1],v[2]+.016*j),c,.062,.058).__setattr__('rotation_euler',upright) for j in range(3 if x < .2 else 1)]
    v = lay(.78,-.18,.16); bowl(v,c,.062,.058,(math.radians(118),.3)); hat = Net('straw'); g = hat.add('TexCoord'); wv = hat.add('TexWave',wave_type='RINGS',rings_direction='Z'); wv.inputs['Scale'].default_value = 26.; hat.join(g.outputs['Object'],wv.inputs[0]); hat.tell(color=hat.mix(wv.outputs[1],(.34,.25,.13,1),(.52,.41,.24,1)),rough=.8); hat.bump(wv.outputs[1],.003,1.); h = lathe('hat',[(.21,0),(.20,.012),(.10,.092),(.012,.165),(0,.168)],lay(1.02,.05,.36),hat.m,72); h.rotation_euler = (math.radians(14),math.radians(-12),.4)
    ow = stuff('oar wood','weathered_planks',.8,(.24,.17,.10,1),bump=.002,keep=.4,rough=.55); oar(lay(-1.25,-.10,.62),(-3.4,-.95,-.10),ow,20)
    R = random.Random(8); reeds([(R.uniform(-5,6),R.uniform(1.5,4.2),90,.34) for _ in range(34)]+[(2.75,-.35,70,.26),(3.2,-1.0,60,.24),(-3.6,1.1,80,.3),(2.35,.55,50,.2)],5,(1.0,2.0)); reeds([(R.uniform(-16,16),R.uniform(7,14),150,.9) for _ in range(40)],6,(1.4,2.6))
    sky('qwantani_dawn_puresky',bright=.42,tint=(.86,.95,1.1),sun=62); mist((-40,-1.6,-.02),(40,50,2.4),.055,.5); lamp((-3,-4,3.4),40,3.,(.70,.82,1.),to=(0,0,.4)).visible_glossy = False
    def second():
        n = Net('ember'); n.tell(color=(.02,.01,.01,1),glow=(1.,.25,.05,1),bright=14.); v = lay(-.42,.02,.34); o = lathe('ember',[(.145,.0),(0,.004)],v,n.m,32); o.rotation_euler = upright; lamp((v[0],v[1]-.24,v[2]+.02),3.2,.05,(1.,.40,.12),kind='POINT'); lamp((v[0]+.24,v[1],v[2]+.05),3.0,.05,(1.,.42,.13),kind='POINT')
    return dict(second=second,look=dict(ev=.10,bloom=.10,vignette=.44,sat=.95))
@scene
def oars():
    """The boathouse: two oars on their hooks, two chairs, cut ropes. The water's light plays on the wall; the second light is the same, a little later."""
    cam = eye((-.62,-2.95,1.40),(.10,.95,.80),23,focus=(.0,1.1,.7),stop=5.); Y = 2.0; plank = stuff('boathouse','weathered_plank_siding' if os.path.exists(PH+'/weathered_plank_siding') else 'weathered_planks',2.0,(.070,.115,.090,1),bump=.008,keep=.25,stain=.4,rough=.7); beam = stuff('beam','weathered_planks',1.4,(.12,.085,.055,1),bump=.006,keep=.5); D = (1.10,2.45,0,2.05)
    wall(-3.4,3.6,Y,plank,[D],3.0); casing(*D,Y,beam,wide=.12); slab((.16,6.5,3),(-2.75,-.9,0),plank); slab((.16,6.5,3),(3.35,-.9,0),plank); slab((9,9,.05),(0,-1,3.0),plank); [slab((.12,8,.18),(x,-1,2.80),beam,.01) for x in (-2.0,-.6,.8,2.2)]
    for k in range(34): slab((.20,8,.05),(-3.4+.206*k,-1.6,-.05),beam,.006)
    # Out of the door: the slip, the water, the other bank in the first light.
    slab((2.2,1.4,.04),(1.78,Y+.9,-.06),beam,.006); river((0,40,-.35),(200,74),(.02,.03,.035,1),wave=.03,fine=.005); night_river(10,60,0)
    ow = stuff('oar wood','weathered_planks',.8,(.40,.27,.15,1),bump=.002,keep=.4,rough=.5); hook = hard('hook',(.03,.03,.03,1),.4)
    for k,z in enumerate((1.62,1.38)):
        oar((-1.95,Y-.10,z),(.72,Y-.10,z+.01),ow,90)
        for x in (-1.40,.02): tube('hook',[(x,Y,z+.04),(x,Y-.05,z-.03),(x,Y-.12,z-.035),(x,Y-.14,z+.02)],.008,hook)
    # Two chairs side by side, a little apart; what they were tied with, cut through.
    for x,y,t,s in ((-.85,1.02,196,1),(.18,1.10,166,2)):
        thing('painted_wooden_chair_01',(x,y,0),t,tall=.92); r = random.Random(s)
        for k in (-1,1): a = x+k*.20; rope([(a,y+.12,.48),(a+k*.03,y+.02,.42),(a+k*.035,y-.05,.20),(a+k*.10,y-.16,.012),(a+k*(.24+.05*r.random()),y-.26-.1*r.random(),.012)],.010)
        rope([(x-.20,y+.24,.66),(x,y+.29,.655),(x+.20,y+.24,.66),(x+.26,y+.10,.60),(x+.27,y+.04,.36)],.010); rope([(x-.32+r.random()*.1,y-.42,.012),(x-.05,y-.50,.012),(x+.10,y-.40,.012),(x+.26,y-.48,.012)],.010)
    thing('wooden_bucket_02',(-2.0,1.45,0),20,.62); c = coil = [((.20+.013*k%.05)*math.cos(k*.5),(.20+.013*k%.05)*math.sin(k*.5),.012+.0032*k) for k in range(60)]; rope([(-2.15+a,.35+b,z) for a,b,z in c],.012); thing('fishermans_hat',(.18,1.08,.462),30,1.)
    dusty((-2.6,-3,.01),(3.3,Y-.02,2.9),.010); sky('qwantani_dawn_puresky',bright=.30,tint=(.80,.92,1.12),sun=70); lamp((1.8,Y+2.2,2.4),120,1.6,(.62,.78,1.),to=(-.2,.3,.4),spread=130); off(lamp((-1.6,-2.6,2.5),20,2.2,(.48,.62,.95),to=(-.2,.8,.7)))
    # Light thrown up by the water through the door and the gaps of the floor: bright veins on wall and beams.
    def play(z, power):
        l = lamp((-.5,-.2,-3.6),power,.02,(.75,.92,1.),to=(-.35,Y,1.7),kind='SPOT',angle=62,soft=.6); d = l.data; d.use_nodes = True; t = d.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new; g, m, v, n_, a, r, e, o = [N(k) for k in ('ShaderNodeTexCoord','ShaderNodeMapping','ShaderNodeTexVoronoi','ShaderNodeTexNoise','ShaderNodeVectorMath','ShaderNodeMapRange','ShaderNodeEmission','ShaderNodeOutputLight')]
        n_.inputs['Scale'].default_value = 3.; L(g.outputs['Normal'],m.inputs[0]); m.inputs['Location'].default_value = (z,z*.6,z*1.7); L(m.outputs[0],n_.inputs['Vector']); a.operation = 'MULTIPLY_ADD'; L(n_.outputs[1],a.inputs[0]); a.inputs[1].default_value = (.16,)*3; L(m.outputs[0],a.inputs[2]); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 13.; L(a.outputs[0],v.inputs['Vector']); r.inputs[1].default_value = .0; r.inputs[2].default_value = .11; r.inputs[3].default_value = 1.; r.inputs[4].default_value = 0.; r.interpolation_type = 'SMOOTHERSTEP'; L(v.outputs[0],r.inputs[0]); L(r.outputs[0],e.inputs[1]); L(e.outputs[0],o.inputs[0]); l.visible_volume_scatter = False; return l
    for o in bpy.data.objects:   # the floor lets it by
        if o.name.startswith('slab') and o.dimensions.y > 7.5 and o.location.z < .1: o.visible_shadow = False
    P = [play(0.,1900.)]
    def second(): bpy.data.objects.remove(P[0]); play(.55,1900.)
    return dict(second=second,look=dict(ev=.62,bloom=.14,vignette=.44,sat=1.))

# ---- chapter 5: the two who kept the measurements ------------------------------------------
def bench(who):
    """A bench by lamplight: he or she has sat down to work at once. No one in the picture; the chair is warm."""
    tin, hers = who == 'tin', who == 'nguyet'; cam = eye((-.40,-1.36,1.40),(.05,-.01,.835),34,focus=(.02,-.12,.80),stop=5.); top = .76; wood = stuff('bench','wood_table_worn',1.2,(.19,.115,.060,1),bump=.003,keep=.55,coat=.06); wl = stuff('workshop','painted_plaster_wall',2.,(.16,.185,.165,1),bump=.004,stain=.4,keep=.2); slab((2.6,1.05,.05),(0,0,top-.05),wood,.008); slab((7,.16,3),(0,.98,0),wl); slab((.16,5,3),(-2.2,-.5,0),wl); slab((7,6,.04),(0,-1,-.04),stuff('floor','wood_floor_worn',2.,(.12,.075,.042,1),bump=.003)); slab((2.3,.20,.03),(.1,.86,.975),wood,.005)
    thing('desk_lamp_arm_01',(-.80,.24,top),-52); L = Vector((-.42,.02,1.21)); r = random.Random(4); steel = hard('steel',(.45,.45,.46,1),.3)
    # On the board on the wall: tins, a coil of wire, jars.
    for k,(x,c) in enumerate(((-.75,(.20,.05,.04,1)),(-.55,(.05,.11,.13,1)),(-.36,(.30,.24,.12,1)),(.62,(.06,.10,.06,1)),(.80,(.25,.18,.08,1)))): lathe('tin',[(0,0),(.048,0),(.050,.004),(.050,.115+.02*(k%3)),(.046,.119+.02*(k%3)),(0,.119+.02*(k%3))],(x,.84,1.005),hard('tin %d'%k,c,.35,.3),36)
    copper = stuff('copper','painted_plaster_wall',.5,(.60,.24,.10,1),rough=.28,metal=1.,bump=.0002,keep=0,stain=.1)
    for x in (.12,.32): lathe('spool',[(.02,0),(.062,0),(.062,.006),(.045,.010),(.045,.075),(.062,.080),(.062,.086),(.02,.086)],(x,.84,1.005),wood,40); [lathe('wire',[(.047+.0018*math.cos(a),.012+.0032*k+.0018*math.sin(a)) for a in np.linspace(0,6.28,7)],(x,.84,1.005),copper,32) for k in range(19)]
    m = mug((.52,-.17,top),(.62,.54,.40,1) if not tin else (.10,.20,.16,1),turn=-20); pencils((.62,.12,top))
    if not tin:
        # A set made of what others have thrown away: a chassis with its valves alight, a coil, wires still loose.
        slab((.46,.27,.055),(.02,.10,top),stuff('chassis','rusty_painted_metal',.6,(.28,.30,.28,1),bump=.001,keep=.2,rough=.45,metal=.7),.004); base = top+.055; g = Net('valve glass'); g.tell(color=(.9,.95,1,1),rough=.02,through=1.,ior=1.35); hot = Net('valve'); hot.tell(color=(.1,.03,.01,1),glow=(1.,.36,.10,1),bright=26.); grey = hard('anode',(.10,.10,.11,1),.4)
        for k,(x,y) in enumerate(((-.15,.14),(-.06,.17),(.03,.14),(.13,.17))):
            lathe('socket',[(0,0),(.021,0),(.021,.012),(0,.012)],(x,y,base),hard('bakelite',(.02,.012,.008,1),.3),28); lathe('valve',[(.018,.012),(.020,.02),(.020,.066),(.014,.080),(.004,.088),(0,.089)],(x,y,base),g.m,32); lathe('anode',[(.011,.026),(.011,.058)],(x,y,base),grey,20); lathe('heater',[(.0045,.018),(.0045,.066)],(x,y,base),hot.m,12)
        lathe('former',[(.034,0),(.034,.12),(.030,.12),(.030,0)],(-.14,.02,base),hard('former',(.40,.30,.18,1),.6),36); [lathe('turn',[(.0365+.002*math.cos(a),.015+.0052*k+.002*math.sin(a)) for a in np.linspace(0,6.28,7)],(-.14,.02,base),copper,36) for k in range(18)]
        for x in (.06,.14): lathe('knob',[(0,.024),(.016,.024),(.019,.018),(.021,0)],(x,-.035,top+.028),hard('knob',(.015,.015,.015,1),.3),28).rotation_euler = (math.pi/2,0,0)
        thing('circuit_board',(-.34,-.12,top),18,.42); thing('retro_multimeter',(.40,.22,top),150,.82)
        for k in range(9):
            a = Vector((r.uniform(-.16,.16),r.uniform(-.02,.20),base+.01)); b = Vector((r.uniform(-.42,.34),r.uniform(-.24,-.06),top+.004)); q = (a+b)/2+Vector((r.uniform(-.06,.06),-.04,r.uniform(.04,.09))); tube('lead',[a,a+Vector((0,-.02,.03)),q,b+Vector((0,.02,.01)),b],.0017,hard('lead %d'%(k%4),((.35,.03,.02,1),(.02,.02,.02,1),(.45,.33,.04,1),(.03,.10,.25,1))[k%4],.35))
        iron = tube('solder iron',[(.10,-.24,top+.030),(.17,-.225,top+.028)],.0035,steel); tube('iron grip',[(.17,-.225,top+.028),(.28,-.20,top+.024)],.0105,hard('cork',(.33,.20,.10,1),.7)); cable([(.28,-.20,top+.022),(.42,-.24,top+.006),(.62,-.32,top+.004),(.9,-.30,top+.004)],.0032); tube('rest',[(.11,-.20,top),(.12,-.235,top+.028),(.13,-.27,top)],.0022,steel)
        if hers: laid('slip','xin-loi-may',(-.115,-.275,top+.002),(.155,.075),6,0,.003)
        else: laid('sheet',flat('s',figures()),(-.10,-.30,top+.001),(.20,.15),9,0,.004)
    else:
        laid('plan','luoi-dien',(.0,-.10,top+.001),(.62,.438),4,0,.006); slab((.30,.028,.0035),(.30,-.29,top+.003),wood,.001).rotation_euler = (0,0,math.radians(24)); thing('stationery_supplies',(.16,-.255,top+.010),-60,1.,only='pencil_used')
        # Three knife switches on a board: he tries them out in small.
        slab((.34,.15,.018),(-.02,.275,top),wood,.004); brass = hard('brass',(.55,.36,.12,1),.25)
        for k in range(3):
            x = -.13+.11*k; [slab((.016,.012,.022),(x,.275+y,top+.018),brass,.002) for y in (-.045,.045)]; tube('blade',[(x,.23,top+.036),(x,.32,top+.036)] if k < 2 else [(x,.23,top+.036),(x,.262,top+.115)],.0045,brass); tube('grip',[(x,.32,top+.036),(x,.352,top+.037)] if k < 2 else [(x,.262,top+.115),(x,.274,top+.146)],.0085,hard('grip',(.02,.02,.02,1),.3))
            q = Net('pilot'); on = k < 2; q.tell(color=(.3,.2,.1,1),glow=(1.,.66,.28,1),bright=30. if on else 0,rough=.2); lathe('pilot',[(0,.030),(.008,.026),(.010,.016),(.008,0)],(x+.045,.31,top+.018),q.m,20)
        thing('retro_multimeter',(-.46,.06,top),208,.82); thing('binder_notebook',(.46,-.02,top),-20,.8,only='closed')
    lamp(L,15.,.055,(1.,.66,.34),to=(.05,-.12,top),spread=150); lamp((.8,-1.3,1.9),6.,1.2,(1.,.70,.42),to=(0,0,.8)); lamp((-1.8,-1.6,2.2),9.,1.6,(.42,.56,.95),to=(0,.2,.9)); sky('qwantani_night_puresky',bright=.01)
    return dict(second=lambda: None,look=dict(ev=.55,warm=.14,bloom=.18,vignette=.40,sat=1.06))
def figures():
    p = sheet(700,520,seed=5); ink(p,['24,6  m','0,85  k','  3 = 1,2'],96,(70,150),random.Random(6),wide=2.6); return p
for w in ('ha','nguyet','tin'): SCENES['bench-'+w] = (lambda w: lambda: bench(w))(w)
def cell(shut):
    """Where the other one was kept: an iron bed, a blanket thrown back, a pair of glasses. The door open on an empty jetty, a launch's light going away; or shut, with three holes in it, and a lamp that swings."""
    cam = eye((-1.05,-2.05,1.42),(.28,.75,.72),24,focus=(-.35,-.05,.55),stop=5.); Y = 1.75; con = stuff('cell wall','concrete_wall_008',2.4,(.17,.19,.19,1),bump=.006,keep=.3,stain=.5); iron = stuff('iron','rusty_painted_metal',.9,(.075,.105,.105,1),bump=.003,keep=.25,rough=.55,metal=.4); D = (.52,1.44,0,2.02)
    wall(-3,2.6,Y,con,[D],2.7,.28); slab((.2,6,2.7),(-2.35,-.6,0),con); slab((.2,6,2.7),(2.2,-.6,0),con); slab((7,8,.05),(0,-1,-.05),stuff('cell floor','concrete_floor_worn_001',2.2,(.15,.155,.15,1),bump=.004,keep=.3,rough=.42)); slab((7,7,.1),(0,-1,2.7),con); [slab((.05,.10,2.05),(x,Y-.03,0),iron,.004) for x in (D[0]-.02,D[1]+.02)]; slab((1.02,.10,.05),((D[0]+D[1])/2,Y-.03,2.03),iron,.004)
    # The door: plates, rivets, a barred gap in it.
    def door():
        w, h = .90, 2.0; z0, z1, x0, x1 = 1.42, 1.72, .27, .63
        for a,b,c,d in ((0,x0,0,h),(x1,w,0,h),(x0,x1,0,z0),(x0,x1,z1,h)): slab((b-a,.045,d-c),((a+b)/2,0,c),iron,.002)
        for x in np.linspace(x0+.06,x1-.06,4): tube('bar',[(x,0,z0-.01),(x,0,z1+.01)],.010,iron)
        for z in (.12,1.0,1.90): slab((w,.012,.07),(w/2,-.028,z-.035),iron,.002); [lathe('rivet',[(.010,0),(.007,.006),(0,.008)],(x,-.034,z),iron,14).__setattr__('rotation_euler',(math.pi/2,0,0)) for x in np.linspace(.06,w-.06,7)]
        slab((.16,.03,.05),(w-.10,-.045,.93),iron,.004); tube('pull',[(w-.16,-.04,.84),(w-.16,-.10,.86),(w-.16,-.10,1.12),(w-.16,-.04,1.14)],.010,iron)
        if shut:   # what came through it
            hot = Net('hole light'); hot.tell(color=(0,0,0,1),glow=(.75,.88,1.,1),bright=9.); rim = hard('torn iron',(.42,.41,.39,1),.35)
            for x,z in ((.30,1.17),(.47,1.24),(.58,1.10)): lathe('hole',[(.0,.0),(.0105,.0)],(x,-.026,z),hot.m,18).rotation_euler = (math.pi/2,0,0); lathe('rim',[(.010,.001),(.015,.006),(.021,.002),(.024,.0)],(x,-.024,z),rim,18).rotation_euler = (math.pi/2,0,0)
    turned(door,(D[0]+.01,Y-.02 if shut else Y-.05,.01),0 if shut else -164)
    # The bed along the left wall, a mattress, the blanket thrown back and half on the floor; a pillow with a hollow in it.
    bx, by = -1.12, .32; b = thing('old_bed_frame',(bx,by,0),0,1.0); mt = rounded(box('mattress',(.80,1.80,.13),(bx,by,.40),stuff('ticking','rough_linen',.5,(.42,.40,.34,1),bump=.002,keep=.2,rough=.9),0,.03),.05); pl = rounded(box('pillow',(.52,.30,.10),(bx-.02,by+.68,.53),stuff('slip','rough_linen',.4,(.55,.53,.47,1),bump=.002,keep=.1,rough=.9),4,.03),.045); bl = blankets()[1]; cover(bx,by,bl)
    st = thing('wooden_stool_01',(-.30,.62,0),20); top = .44; mm = mug((-.36,.66,top),(.33,.36,.36,1),(.03,.05,.05,1),turn=60); glasses((-.24,.52,top),150,1.0)
    sh = shoes((-.52,-.05,0),12,.26,hard('canvas shoe',(.10,.11,.12,1),.85),hard('sole',(.05,.045,.04,1),.7),.12,(.07,14)); p = sheet(seed=9); ink(p,[''.join(random.Random(k).choice('0123456789') for _ in range(4)) for k in range(14)],30,(110,130),random.Random(2)); laid('note',flat('note',p),(.12,-.35,.004),(.21,.297),-34,0,.012)
    if not shut:
        # Outside: a jetty with nobody on it, the sea, a rope that was let go; first grey light.
        plank = stuff('jetty','weathered_planks',1.4,(.17,.15,.125,1),bump=.006,keep=.5)
        for k in range(40): slab((1.9,.19,.05),(1.02,Y+.4+.2*k,-.10),plank,.006)
        [lathe('bollard',[(0,.52),(.07,.50),(.085,.44),(.07,.38),(.07,-1.4)],(1.02+s*.82,Y+q,0),plank,20) for s in (-1,1) for q in (1.2,4.2,7.6)]; rope([(1.80,Y+4.2,.40),(1.62,Y+3.9,.15),(1.45,Y+3.4,-.04),(1.15,Y+3.2,-.04),(1.0,Y+2.8,-.04),(1.25,Y+2.5,-.04)],.014); river((0,60,-.9),(300,118),(.012,.024,.030,1),wave=.05,fine=.006); sky('qwantani_dawn_puresky',bright=.17,tint=(.72,.90,1.18),sun=80); mist((-60,Y+3,-1),(60,90,6),.010); lamp((1.2,Y+2.6,2.6),70,1.2,(.58,.76,1.),to=(-.1,0,.3),spread=120)
    else: sky('qwantani_night_puresky',bright=.02); lamp((1.0,Y+1.3,2.2),46,.5,(.72,.86,1.),to=(.6,-.4,.6),spread=110)
    off(lamp((-1.7,-2.4,2.4),13 if shut else 20,1.8,(.44,.58,.95),to=(-.4,.6,.5))); dusty((-2.2,-3,.01),(2.1,Y-.02,2.65),.012); H = []
    def hung(tilt):
        a = math.radians(tilt); e = link(bpy.data.objects.new('hung',None)); had = set(bpy.data.objects); tube('flex',[(0,0,0),(0,0,-.55)],.005,hard('flex',(.02,.02,.02,1),.5)); t = hard('enamel',(.045,.10,.085,1),.3,.4); lathe('shade',[(.020,-.55),(.045,-.57),(.15,-.655),(.153,-.66)],(0,0,0),t,48); g = Net('bulb on'); g.tell(color=(1,.9,.7,1),glow=(1.,.74,.42,1),bright=40.); lathe('bulb',[(0,-.70),(.022,-.69),(.028,-.665),(.018,-.63),(.012,-.60)],(0,0,0),g.m,28)
        for o in set(bpy.data.objects)-had: o.parent = e
        e.location = (.12,.95,2.70); e.rotation_euler = (0,a,0); bpy.context.view_layer.update(); p = e.matrix_world@Vector((0,0,-.73)); l = lamp(p,34.,.03,(1.,.76,.46),to=p+(p-Vector((.12,.95,2.70)))*3,kind='SPOT',angle=150,soft=.35); return [e,l,*[o for o in e.children]]
    if shut: H += hung(15)
    def second():
        if shut: [bpy.data.objects.remove(o) for o in H]; hung(-13)
        else: lamp((10.2,9.3,1.35),16000,.22,(1.,.80,.54),to=(-.95,.25,.62),kind='SPOT',angle=16,soft=.7)
    return dict(second=second,look=dict(ev=.95 if shut else 1.15,bloom=.16,vignette=.42,sat=1.))
def cover(bx, by, mat):
    """A blanket thrown back from the bed: heaped on its near half, one corner down to the floor."""
    n = 60; V, T = [], []; f = lambda x, y: .040*math.sin(x*8+3*math.sin(y*4))*math.sin(y*5+1)+.018*math.sin(x*19+y*11+2*math.sin(y*7))+.011*math.sin(y*27+x*9)
    for i in range(n+1):
        for j in range(n+1):
            u, v = i/n, j/n; x = bx-.38+1.28*u; y = by-.92+1.08*v+.18*math.sin(u*4)*v; edge = bx+.41; z = .555+.05*math.sin(v*3.1)
            if x > edge: d = x-edge; z -= d*1.55*(1.1-.35*v); x = edge+.05+d*(.18+.16*v)
            z = max(.012+.02*abs(math.sin(u*31+v*9)),z+f(u*1.3,v*1.2)*(1. if x < edge else .55)); V.append((x+(.03*math.sin(v*19) if x > edge else 0),y,z))
    for i in range(n):
        for j in range(n): a = i*(n+1)+j; T += [(a,a+n+1,a+n+2),(a,a+n+2,a+1)]
    o = mesh('blanket',V,T,mat=mat); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.modifiers.new('t','SOLIDIFY').thickness = .010; return o
SCENES['cell-open'] = lambda: cell(False); SCENES['cell-shut'] = lambda: cell(True)

# ---- chapter 6 -------------------------------------------------------------------------------
def cot(who):
    """On the hospital boat, by night: somebody sleeps under the blanket; what is his or hers lies ready beside."""
    cam = eye((.62,-1.12,.88),(.66,.30,.685),28,focus=(.46,-.14,.62),stop=2.6); wh = stuff('cabin','white_planks_clean',1.3,(.46,.47,.44,1),bump=.003,keep=.3,rough=.45); Y = 1.02; R = .17; cx, cz = .30, 1.00
    # The ship's side with its round window.
    n = 48; V, T = [], []
    for k in range(n): a = 2*math.pi*k/n; c, s = math.cos(a), math.sin(a); q = 1/max(abs(c),abs(s)); V += [(cx+R*c,Y,cz+R*s),(cx+.45*q*c,Y,cz+.45*q*s),(cx+R*c,Y+.12,cz+R*s)]
    for k in range(n): a, b = 3*k, 3*((k+1)%n); T += [(a,b,b+1),(a,b+1,a+1),(a,a+2,b+2),(a,b+2,b)]
    mesh('round',V,T,mat=wh); [slab(z,w,wh) for z,w in (((6,.12,cz-.45),(0,Y+.06,0)),((6,.12,1.2),(0,Y+.06,cz+.45)),((2.4,.12,.9),(cx-.45-1.2,Y+.06,cz-.45)),((2.8,.12,.9),(cx+.45+1.4,Y+.06,cz-.45)))]; brass = hard('brass',(.55,.36,.13,1),.22); lathe('ring',[(R-.012,-.004),(R-.012,.020),(R+.012,.028),(R+.036,.020),(R+.040,0)],(cx,Y-.002,cz),brass,64).rotation_euler = (math.pi/2,0,0); [lathe('bolt',[(.009,0),(.008,.008),(0,.010)],(cx+(R+.022)*math.cos(a),Y-.026,cz+(R+.022)*math.sin(a)),brass,14).__setattr__('rotation_euler',(math.pi/2,0,0)) for a in np.linspace(0,2*math.pi,8,endpoint=False)]
    slab((.10,3,2.6),(-1.95,-.3,0),wh); slab((6,5,.04),(0,-1,-.04),stuff('deck','wood_floor_worn',1.8,(.16,.10,.055,1),bump=.003)); night_river(8,60,7,4); river((0,60,-1.),(300,110),(.008,.016,.024,1),wave=.05,fine=.006)
    # The cot along that side, and who lies in it: a blanket that rises over shoulder and knees. No face.
    f = stuff('sheet','rough_linen',.4,(.62,.61,.56,1),bump=.0015,keep=.1,rough=.9); w = stuff('ward blanket','wool_boucle',.30,(.115,.17,.24,1),bump=.004,keep=.1,rough=.95); slab((3.0,.80,.05),(.40,.58,.36),hard('cot frame',(.35,.36,.35,1),.4),.01); rounded(box('mattress',(2.9,.76,.13),(.40,.58,.41),f,0,.03),.05); V, T = [], []; N, M = 110, 56
    for i in range(N+1):
        for j in range(M+1):
            u, v = i/N, j/M; x = -.95+2.6*u; y = .11+.90*v; s = (y-.60)/.25; long = .17*math.exp(-((x+.02)/.34)**2)+.155*math.exp(-((x-.62)/.42)**2)+.175*math.exp(-((x-1.16)/.26)**2)+.09*math.exp(-((x-1.55)/.12)**2); z = .580+.8*long*max(0,1-s*s)**.62; z += .010*math.sin(x*19+4*math.sin(y*9))*math.sin(y*15+x*4)+.006*math.sin(x*41+y*23)
            if y < .20: z -= (.20-y)*2.6
            V.append((x,max(y,.165+.012*math.sin(x*17)),z))
    for i in range(N):
        for j in range(M): a = i*(M+1)+j; T += [(a,a+M+1,a+M+2),(a,a+M+2,a+1)]
    o = mesh('blanket',V,T,mat=w); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.modifiers.new('t','SOLIDIFY').thickness = .012; pass
    # Beside it, on a stool: a cup that steams, and what he or she never lets out of reach.
    thing('wooden_stool_01',(.46,-.12,0),12,1.30); top = .4445*1.30-.004; mug((.36,-.06,top),(.62,.60,.54,1),turn=150)
    if who == 'lam': glasses((.55,-.17,top),-150,.95); k = thing('pocket_watch',(.42,-.235,top),0,.95); k.rotation_euler = (math.radians(-90),0,math.radians(20)); k.location.z = top+.012; cable([(.42,-.195,top+.006),(.45,-.14,top+.004),(.50,-.08,top+.004),(.56,-.07,top+.004)],.0016,(.50,.36,.14,1))
    else: slate((.565,-.085,top+.105),.245,-10,72); lathe('chalk',[(0,0),(.0055,0),(.0055,.055),(0,.055)],(.40,-.22,top+.0055),hard('chalk',(.8,.8,.77,1),.9),14).rotation_euler = (0,math.pi/2,.4)
    p = (1.02,.70,1.22); lantern((p[0],p[1],p[2]-.45),40,.8,power=13.); tube('hook',[(p[0],p[1],2.4),(p[0],p[1],p[2]-.02)],.004,brass)
    lamp((-.2,-1.1,1.7),9.,.7,(1.,.68,.38),to=(.6,.1,.6)); off(lamp((1.2,-1.4,2.1),6.,1.6,(.44,.58,.95),to=(.4,.4,.6))); lamp((.40,2.4,1.9),24,.4,(.55,.72,1.),to=(.5,.2,.5),spread=70); sky('qwantani_night_puresky',bright=.05,tint=(.7,.85,1.2))
    return dict(second=lambda: None,look=dict(ev=.95,warm=.14,bloom=.20,vignette=.40,sat=1.05))
def slate(where, wide, turn=0., lean=90.):
    """Hà's: black, in a wooden frame, her figures on it in chalk; `lean` 90: upright, 0: flat."""
    h = wide*.76; had = set(bpy.data.objects); n = Net('slate'); n.tell(color=(.03,.035,.035,1),rough=.6); slab((wide,.008,h),(0,.006,-h/2),n.m); m = Net('chalked'); t = m.add('TexImage',image=said('bang-so')); m.tell(color=t.outputs[0],rough=.75); mesh('face',[(-wide/2,0,-h/2),(wide/2,0,-h/2),(wide/2,0,h/2),(-wide/2,0,h/2)],[(0,1,2),(0,2,3)],uv=[(0,0),(1,0),(1,1),(0,1)],mat=m.m); wd = stuff('slate frame','wood_table_worn',.5,(.34,.21,.10,1),bump=.001,keep=.4)
    for a,b in (((wide+.03,.018,.022),(0,.004,-h/2-.016)),((wide+.03,.018,.022),(0,.004,h/2-.006)),((.022,.018,h+.03),(-wide/2-.004,.004,-h/2-.014)),((.022,.018,h+.03),(wide/2+.004,.004,-h/2-.014))): slab(a,b,wd,.003)
    e = link(bpy.data.objects.new('slate',None))
    for o in set(bpy.data.objects)-had-{e}: o.parent = e
    e.location = where; e.rotation_mode = 'XYZ'; e.rotation_euler = (math.radians(lean-90),0,math.radians(turn)); return e
for w in ('lam','ha'): SCENES['cot-'+w] = (lambda w: lambda: cot(w))(w)
def avenue(wet=.55):
    """A wide street by night, all windows dark: houses on both sides into the haze, trees, lamps that do not burn."""
    n = Net('road'); c = n.photo('asphalt_02',3.); w = n.ramp(n.noise(.5,4.),.38,.64,.42,.06); n.tell(color=n.mix(1.,c,(.33,.34,.36,1),'MULTIPLY'),rough=w,spec=.6); n.bump(n.grey(n.photo('asphalt_02',3.,'height')),.006,.5); slab((13,120,.10),(0,40,-.10),n.m); pv = stuff('pavement','concrete_pavement',2.6,(.21,.21,.21,1),bump=.004); kerb = stuff('kerb','concrete_wall_008',1.4,(.27,.27,.26,1)); [slab((7,120,.14),(s*10.1,40,-.0),pv) for s in (-1,1)]; [slab((.18,120,.15),(s*6.6,40,-.0),kerb,.02) for s in (-1,1)]; line = hard('paint',(.42,.42,.40,1),.7); [slab((.13,2.4,.004),(0,-8+5.4*k,.0),line) for k in range(18)]
    r = random.Random(5); st = [stuff('house %d'%k,q,3.,c,bump=.01,stain=.4) for k,(q,c) in enumerate((('brick_wall_001',(.12,.070,.055,1)),('large_sandstone_blocks_01',(.17,.155,.13,1)),('plastered_wall_03',(.15,.155,.15,1))))]; pane = hard('dark pane',(.008,.010,.013,1),.08); sill = hard('stone',(.24,.23,.21,1),.7)
    for s in (-1,1):
        y = -10
        while y < 95:
            d = r.uniform(7,13); h = r.uniform(12,24); slab((9,d-.05,h),(s*18.2,y+d/2,0),r.choice(st)); k = int(d/2.3)
            for i in range(k):
                for z in np.arange(1.2,h-2.2,3.3): yy = y+(i+.5)*d/k; slab((.10,1.05,1.75),(s*13.70,yy,z),pane); slab((.20,1.25,.10),(s*13.66,yy,z-.12),sill)
            y += d
    for k in range(7):
        for s in (-1,1): thing('tree_small_02',(s*8.4+r.uniform(-.2,.2),6+13*k+(4 if s > 0 else 0),.12),r.uniform(0,360),tall=r.uniform(5.2,6.6)); thing('street_lamp_01',(s*7.2,3+13*k+(4 if s > 0 else 0),.13),90 if s < 0 else -90,tall=4.4)
@scene
def car():
    """The car of one who had turned back to fetch whoever was left: by the kerb, its lamps on, five blankets put ready, the sheet on its window. Then the lamps go out."""
    cam = eye((1.30,-3.55,1.42),(3.95,2.6,.72),30,focus=(4.35,.35,.70),stop=5.6); avenue(); at_, t = (5.35,2.45,-.045), 7.; coat = (.56,.53,.44); dead = Car('hatch',at_,t,coat,'newyork',0.)
    ms = blankets(); slab((.62,.46,.34),(4.02,.42,.0),stuff('crate','weathered_planks',.5,(.30,.20,.11,1),bump=.002,keep=.4),.01); folded((4.02,.42,.34),12,ms)
    w = pinned('sign',said('don-nguoi'),(0,0,0),(.62,.32),2,.003,hard('sticky',(.62,.56,.40,1),.35,.2)); w.location = (4.56,.94,1.10); w.rotation_euler = (math.radians(62),0,math.radians(t+0))
    r = random.Random(9)
    for k in range(16): laid('blown%d'%k,flat('b%d'%k,sheet(300,420,True,seed=k)),(r.uniform(-3,6),r.uniform(-1,16),.006),(.21,.297),r.uniform(0,360),0,.02)
    sky('qwantani_night_puresky',bright=.10,tint=(.72,.86,1.2)); mist((-14,-6,.0),(14,90,14),.010,.55); lamp((-2,-6,6),160,3.,(.46,.62,1.),to=(4.4,2,.4)).visible_glossy = False; lamp((3,30,14),2600,6.,(.44,.60,1.),to=(2,8,0)).visible_glossy = False
    def second():
        for o in [dead.e,*dead.e.children]: bpy.data.objects.remove(o)
        Car('hatch',at_,t,coat,'newyork',1.,beams=170.)
    return dict(second=second,look=dict(ev=1.0,bloom=.20,vignette=.40,sat=1.02))
@scene
def phone():
    """The studio, a little before six in the morning: the telephone, the page on which she ticks who rang, two cups, one of them never touched. It does not ring; it only gets light."""
    cam = eye((-.42,-1.36,1.26),(.12,.02,.86),33,focus=(.0,-.10,.82),stop=4.5); wood = stuff('desk','wood_table_worn',1.3,(.16,.085,.045,1),bump=.002,keep=.6,coat=.12); pl = stuff('studio wall','painted_plaster_wall',2.2,(.090,.120,.118,1),bump=.004,stain=.4); dark = hard('dark paint',(.030,.034,.034,1),.5); Y = 1.55; top = .745; W = (-.95,.55,.92,2.3)
    wall(-3.4,3.2,Y,pl,[W],2.9); [slab((.045,.07,W[3]-W[2]),(x,Y+.05,W[2]),dark,.004) for x in np.linspace(W[0],W[1],4)]; [slab((W[1]-W[0],.07,.045),((W[0]+W[1])/2,Y+.05,z),dark,.004) for z in (W[2],1.6,W[3]-.04)]; slab((1.65,.22,.035),(-.2,Y-.02,.885),dark,.004); slab((8,6,.04),(0,-1,-.04),wood); slab((2.4,.90,.045),(.05,-.02,.70),wood,.006); slab((.12,5,2.9),(-2.6,0,0),pl)
    # The telephone: black, the old kind, its receiver on the hook.
    b = hard('bakelite',(.010,.010,.011,1),.20,.7); P = [(-.105,-.085),(.105,-.085),(.105,.085),(-.105,.085)]; V = [(x*q,y*q+o,z) for q,o,z in ((1,0,0),(1.,0,.018),(.93,.004,.045),(.62,.022,.095),(.52,.026,.104)) for x,y in P]; T = [(4*l+i,4*l+(i+1)%4,4*l+4+(i+1)%4) for l in range(4) for i in range(4)]+[(4*l+i,4*l+4+(i+1)%4,4*l+4+i) for l in range(4) for i in range(4)]+[(16,17,18),(16,18,19)]
    def telephone():
        o = mesh('body',V,T,mat=b); m = o.modifiers.new('b','BEVEL'); m.width = .012; m.segments = 4; o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); d = lathe('dial',[(.046,0),(.046,.005),(.043,.007),(.020,.007),(.018,.010),(0,.010)],(0,-.056,.064),hard('dial',(.30,.29,.26,1),.3,.4),64); d.rotation_euler = (math.radians(39),0,0)
        for k in range(10): a = math.radians(40+k*29); q = lathe('finger',[(.0065,.0005),(0,.0005)],(0,0,0),b,18); q.parent = d; q.location = (.033*math.cos(a),.033*math.sin(a),.0072)
        h = handset(); h.location = (0,.026,.124); [slab((.012,.045,.030),(x,.026,.096),b,.004) for x in (-.040,.040)]; cable([(-.10,.05,.02),(-.17,.07,.008),(-.22,.02,.008),(-.16,-.05,.010),(-.09,-.04,.05),(-.085,.02,.105)],.0042)
    turned(telephone,(-.02,-.04,top),-16); laid('log','sau-gio',(.255,-.175,top+.001),(.195,.253),-8,0,.006); thing('stationery_supplies',(.40,-.155,top),70,1.,only='pencil_used')
    mug((-.40,-.02,top),(.56,.10,.06,1),turn=200); mug((-.29,.12,top),(.30,.38,.40,1),(.030,.014,.006,1),turn=20); laid('saucer lid',flat('l',sheet(300,300,False,seed=3)),(-.29,.12,top+.093),(.085,.085),20,0,.002); thing('vintage_radio_transceiver',(.78,.20,top),-20,.9); thing('desk_lamp_arm_01',(-.92,.20,top),-40)
    lamp((-1.6,-1.6,2.2),7.,1.4,(.42,.56,.92),to=(0,0,.8)).visible_glossy = False; sky('qwantani_dawn_puresky',bright=.018,tint=(.55,.78,1.35),sun=68); lamp((-.2,Y+.9,2.1),16,1.3,(.42,.60,1.),to=(0,-.1,.8),spread=130)
    def second(): lamp((-.5,Y+1.6,2.05),46,.9,(1.,.70,.44),to=(.05,-.1,.8),spread=70); lamp((-.1,Y+1.1,1.7),9,1.2,(1.,.80,.60),to=(0,0,.8),spread=140); [setattr(n.inputs[1],'default_value',.13) for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND']
    dusty((-2.5,-2,.01),(3,Y-.02,2.8),.012); return dict(second=second,look=dict(ev=.95,bloom=.14,vignette=.40,sat=1.))
@named('slate')
def left_slate():
    """The court of the castle, when it is over: Hà's slate on the steps, her chalk broken, the last line without a figure. The lamp by it goes out."""
    cam = eye((-.52,-1.42,.98),(.10,.10,.30),32,focus=(.05,-.12,.30),stop=5.); st = stuff('steps','large_sandstone_blocks_01',1.6,(.20,.20,.195,1),bump=.010,keep=.3,stain=.45,rough=.6); fl = stuff('court','monastery_stone_floor',2.6,(.16,.165,.165,1),bump=.014,keep=.3,stain=.4,rough=.5); wl = stuff('castle wall','castle_wall_slates',2.6,(.15,.15,.145,1),bump=.03,keep=.3,stain=.4); slab((9,7,.1),(0,-2.7,-.10),fl)
    for k in range(3): slab((9,.44,.155),(0,.33+.40*k,.155*k),st,.012)
    slab((9,4,.06),(0,3.4,.44),fl); slab((3.4,1.2,4),(-3.1,1.95,.4),wl); slab((3.4,1.2,4),(3.4,1.95,.4),wl); slate((.10,.16,.158+.120),.33,-9,68); c = hard('chalk',(.8,.8,.77,1),.9)
    for x,y,t,l in ((.34,-.10,.5,.045),(.40,-.065,2.1,.026)): lathe('chalk',[(0,0),(.0055,0),(.0055,l),(0,l)],(x,y,.0065 if y < .11 else .1615),c,14).rotation_euler = (0,math.pi/2,t)
    cloth('scarf',.34,.62,(-.44,.30,.157),34,stuff('scarf','knitted_fleece',.12,(.30,.19,.055,1),bump=.003,keep=.1,rough=.95),high=.035)
    r = random.Random(6); lf = [hard('dry leaf %d'%k,q,.7) for k,q in enumerate(((.20,.075,.020,1),(.26,.14,.03,1),(.13,.05,.02,1)))]
    for _ in range(60): x, y = r.uniform(-1.8,1.8), r.uniform(-1.2,.9); z = .155*max(0,min(3,math.floor((y+.29)/.40))) ; leafy('dry',.035,.055,(x,y,z+.004),r.uniform(0,360),.5,r.randrange(99)).data.materials[0] = r.choice(lf)
    p = (.72,.20,.157); dead = lantern(p,-24,.72,False); river((0,60,-2.),(300,100),(.010,.018,.026,1),wave=.05); night_river(20,60,0); sky('qwantani_night_puresky',bright=.09,tint=(.72,.86,1.2)); lamp((-2.6,-2.2,3.2),44,1.6,(.46,.62,1.),to=(0,.1,.2)).visible_glossy = False; lamp((.4,6,3.6),130,1.6,(.44,.60,1.),to=(0,.2,.2)); mist((-8,-3,0),(8,20,4),.012)
    def second(): dead.location.z = -9; [setattr(o,'hide_render',True) for o in dead.children]; lantern(p,-24,.72,True,10.)
    return dict(second=second,look=dict(ev=1.0,bloom=.18,vignette=.42,sat=1.02))

CASE = lambda n: 'suitcase_01' in n
# ---- chapter 7 -------------------------------------------------------------------------------
@scene
def seven():
    """A cellar: seven cups in a row, a candle, the class register with all of them ticked."""
    cam = eye((-.62,-1.42,1.30),(.04,.02,.80),31,focus=(-.02,-.18,.78),stop=5.); top = .74; wd = stuff('trestle','weathered_planks',1.3,(.21,.13,.070,1),bump=.004,keep=.5,coat=.06); br = stuff('cellar','brick_wall_001',2.,(.17,.105,.075,1),bump=.014,keep=.4,stain=.45); [slab((2.6,.27,.045),(0,-.29+.285*k,top-.045),wd,.006) for k in range(3)]; slab((7,.2,3),(0,1.25,0),br); slab((.2,5,3),(-1.9,-.5,0),br); slab((7,6,.04),(0,-1,-.04),stuff('cellar floor','concrete_floor_worn_001',2.2,(.12,.115,.10,1),bump=.004)); slab((2.4,.24,.035),(.15,1.05,1.22),wd,.005)
    C = ((.56,.10,.06,1),(.62,.58,.48,1),(.10,.22,.24,1),(.55,.36,.10,1),(.60,.60,.56,1),(.14,.24,.13,1),(.30,.36,.46,1)); r = random.Random(2)
    for k,c in enumerate(C): mug((-.60+.192*k,.12+.012*math.sin(k*2.1),top),c,(.075,.030,.008,1),r=.038+.003*(k%3),h=.080+.010*((k*2)%3),turn=r.uniform(-60,50)-60)
    laid('register','diem-danh',(-.055,-.245,top+.001),(.255,.34),-7,0,.008); thing('stationery_supplies',(.16,-.24,top),-50,1.,only='pencil_used'); thing('vintage_electric_kettle' if os.path.exists(PH+'/vintage_electric_kettle') else 'plastic_thermos',(.88,.30,top),30)
    for (x,y,h) in ((.66,-.15,.115),(.765,-.09,.060)):
        w = Net('wax'); w.tell(color=(.80,.72,.56,1),rough=.35,sub=.6); w.p.inputs['Subsurface Scale'].default_value = .02; w.p.inputs['Subsurface Radius'].default_value = (1,.6,.3); lathe('dish',[(0,.004),(.046,.004),(.054,.013),(.056,.012),(.047,0),(0,0)],(x,y,top),hard('tin',(.40,.38,.33,1),.35),40); lathe('candle',[(0,.004),(.019,.004),(.018,h-.004),(.0165,h),(.010,h-.004),(0,h-.005)],(x,y,top),w.m,40); tube('wick',[(x,y,top+h-.006),(x+.001,y,top+h+.007)],.0011,hard('wick',(.02,.015,.01,1),.9)); flame_at((x,y,top+h+.004),75.,6.5,.036)
    ms = blankets(); folded((1.02,1.05,1.255),4,ms[:3]); [thing('plastic_crate_01',(-1.35,.75,z),8*z,1.) for z in (0,.35)]; thing('vintage_suitcase',(-.35,1.02,1.255),0,tall=.30); thing('bananas',(-.92,-.02,top),30)
    lamp((.4,-1.1,1.7),7.,.7,(1.,.66,.34),to=(0,0,.8)); lamp((-1.6,-1.8,2.3),7.,1.5,(.44,.58,.95),to=(0,.1,.8)); sky('qwantani_night_puresky',bright=.008)
    return dict(second=lambda: None,look=dict(ev=.62,warm=.18,bloom=.18,vignette=.40,sat=1.06))
@scene
def shelf():
    """Vy's shelf in the studio: a box for every month, each of them open and empty; on the floor a heap of what they held, run together. The second light is the last of the fire."""
    cam = eye((-.52,-2.42,1.16),(.06,.30,.60),26,focus=(.05,.0,.55),stop=6.3); pl = stuff('studio wall','painted_plaster_wall',2.2,(.085,.110,.108,1),bump=.004,stain=.5); wd = stuff('shelf wood','wood_table_worn',1.2,(.17,.095,.050,1),bump=.002,keep=.5); Y = .72; slab((7,.16,3),(0,Y+.08,0),pl); slab((.16,5,3),(-2.3,-.6,0),pl); slab((7,6,.04),(0,-1,-.04),stuff('floor','wood_floor_worn',2.,(.13,.080,.045,1),bump=.003,keep=.5)); X0, X1 = -1.05, 1.15
    for z in (.42,.80,1.18,1.56): slab((X1-X0,.24,.026),((X0+X1)/2,Y-.12,z),wd,.003)
    for x in (X0,.05,X1): slab((.028,.24,1.62),(x,Y-.12,0),wd,.003)
    # One box for each month: a tray of card with its lid tipped back; what is written on it; nothing in it.
    r = random.Random(7); ca = [hard('card %d'%k,c,.75) for k,c in enumerate(((.20,.050,.035,1),(.050,.080,.115,1),(.24,.19,.11,1),(.060,.10,.065,1)))]; ins = hard('card in',(.34,.29,.21,1),.85); clear = Net('case'); clear.tell(color=(.75,.78,.78,1),rough=.12,through=.85,ior=1.3)
    for j in range(24):   # two years of them: one on the left, one on the right
        k = j%12; x = X0+.14+(k%4)*.27+(1.10 if j > 11 else 0); z = (1.206,.826,.446)[k//4]; m = ca[(j*7+k//4+j//12)%4]; t = r.uniform(-5,5)
        def tray():
            w, d, h, q = .200, .155, .105, .004
            for a,b in (((w,q,h),(0,-d/2,0)),((w,q,h*1.0),(0,d/2,0)),((q,d,h),(-w/2,0,0)),((q,d,h),(w/2,0,0))): slab(a,b,m,.001)
            slab((w-.006,d-.006,q),(0,0,.002),ins); o = slab((w+.006,q,d*.9),(0,d/2+.012,h-.01),m,.001); o.rotation_euler = (math.radians(-13),0,0); pinned('label',said(f'thang-{k+1}'),(0,-d/2-.004,h*.52),(.150,.0465),r.uniform(-2,2),.001)
            for _ in range(2 if k%3 else 1): c = slab((.108,.070,.009),(r.uniform(-.03,.03),r.uniform(-.02,.02),.008+.010*_),clear.m,.002); c.rotation_euler = (r.uniform(-.1,.25),r.uniform(-.2,.2),r.uniform(-.8,.8))
        turned(tray,(x,Y-.150,z),t)
    # The heap: cases and reels run together, ribbon, ash.
    n = 70; V, T = [], []; bump = lambda x, y: .17*math.exp(-((x/.30)**2+(y/.22)**2))+.035*math.sin(x*21+2*math.sin(y*15))*math.exp(-((x/.34)**2+(y/.25)**2))+.022*math.sin(x*47+y*29)*math.exp(-((x/.30)**2+(y/.2)**2))
    for i in range(n+1):
        for j in range(n+1): u, v = (i/n-.5)*1.1, (j/n-.5)*.8; V.append((u,v,max(.001,bump(u,v)-.010)))
    for i in range(n):
        for j in range(n):
            a = i*(n+1)+j; u, v = (i/n-.5)*1.1, (j/n-.5)*.8; w_ = math.atan2(v,u)
            if math.hypot(u/.40,v/.29) < 1+.16*math.sin(3*w_+1)+.10*math.sin(7*w_)+.06*math.sin(13*w_+2): T += [(a,a+n+1,a+n+2),(a,a+n+2,a+1)]
    mt = Net('melted'); q = mt.noise(9.,5.); ash = mt.ramp(mt.noise(4.,5.),.50,.66); mt.tell(color=mt.mix(ash,(.008,.008,.009,1),(.22,.21,.20,1)),rough=mt.fmix(ash,.16,.95)); mt.bump(q,.02,.7); hx, hy = .30, -.02; o = mesh('heap',V,T,mat=mt.m); o.location = (hx,hy,0); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); rb = hard('ribbon',(.045,.022,.012,1),.18,.5)
    for k in range(26): a = r.uniform(0,6.28); p = Vector((hx+.16*math.cos(a),hy+.12*math.sin(a),.10)); d = Vector((math.cos(a),math.sin(a)*.8,0)); l = r.uniform(.25,.62); w_ = r.uniform(0,6); strip(p,p+d*l*.45+Vector((0,0,-.07+.05*math.sin(w_))),.0042,rb,(0,0,1),seed=k); tube('ribbon',[p+d*l*.45+Vector((0,0,-.09)),p+d*l*.6+Vector((.03*math.sin(w_),.03,-.088)),p+d*l*.8+Vector((-.05*math.sin(w_),0,-.092)),p+d*l+Vector((.02,.02,-.094))],.0014,rb,res=3)
    for k in range(9): a = r.uniform(0,6.28); q_ = r.uniform(.22,.62); c = slab((.108,.070,.011),(hx+q_*math.cos(a),hy+q_*.7*math.sin(a),.004+max(0,bump(q_*math.cos(a),q_*.7*math.sin(a))-.01)),hard('scorched case',(.018,.017,.016,1),.35),.002); c.rotation_euler = (0,0,r.uniform(0,3))
    sm = Net('soot'); g = sm.add('TexCoord'); sp = sm.add('SeparateXYZ'); sm.join(g.outputs['Object'],sp.inputs[0]); thing('metal_stool_01',(-.95,-.35,0),20,tall=.47); thing('portable_cassette_player',(-.95,-.35,.47),-24,1.1)
    lamp((-2.0,-1.6,2.3),26,1.4,(.46,.62,.98),to=(0,.5,.8)).visible_glossy = False; lamp((1.7,-1.5,2.1),10,1.2,(.46,.60,.95),to=(.2,.5,.8)).visible_glossy = False; sky('qwantani_night_puresky',bright=.03); dusty((-2.2,-2.6,.01),(2.6,Y-.02,2.8),.020)
    def second():
        e = Net('ember'); g = e.add('TexCoord'); d = e.add('VectorMath',operation='LENGTH'); e.join(g.outputs['Object'],d.inputs[0]); q = e.math('MULTIPLY',e.ramp(e.noise(30.,4.),.54,.66),e.ramp(d.outputs['Value'],.30,.10)); e.tell(color=(.01,.008,.008,1),glow=(1.,.22,.035,1),bright=e.math('MULTIPLY',q,11.),rough=.9); bpy.data.objects['heap'].data.materials[0] = e.m; lamp((hx-.02,hy-.05,.30),7.,.16,(1.,.40,.12),kind='POINT'); lamp((hx-.10,hy-.34,.10),2.4,.10,(1.,.38,.10),kind='POINT')
    return dict(second=second,look=dict(ev=.95,bloom=.18,vignette=.42,sat=1.02))
@scene
def bus():
    """The bus in the morning, burnt out; on the road before it the register, seven names, all ticked."""
    cam = eye((-1.15,-3.10,.80),(.75,4.2,.34),27,focus=(-.70,-.55,.25),stop=8.); avenue(); b = Car('bus',(2.6,7.9,-.05),62,(.2,.2,.2),'newyork',0.)
    n = Net('burnt'); o = n.add('TexCoord').outputs['Object']; k = n.noise(1.3,6.,o); f = n.noise(7.,5.,o); rust = n.mix(n.ramp(f,.35,.7),(.105,.050,.026,1),(.20,.105,.055,1)); n.tell(color=n.mix(n.ramp(k,.42,.60),(.012,.011,.011,1),n.mix(n.ramp(f,.55,.75),rust,(.26,.25,.24,1))),rough=.88,metal=.2); n.bump(f,.012,.8); hole = hard('burnt window',(.0012,.0012,.0014,1),.95)
    for c in b.e.children:
        me = c.data; g = me.attributes['kind'].data; k8 = np.zeros(len(g),'f4'); g.foreach_get('value',k8); me.materials.clear(); me.materials.append(n.m); me.materials.append(hole); v = np.zeros(len(me.polygons)*3,int); me.loops.foreach_get('vertex_index',v); me.polygons.foreach_set('material_index',(np.abs(k8[v.reshape(-1,3)[:,0]]-8) < .4).astype(int))
    a = Net('ash ground'); m = a.ramp(a.noise(1.1,5.),.40,.62); a.tell(color=a.mix(m,(.012,.012,.012,1),(.16,.155,.15,1)),rough=.95); a.bump(a.noise(14.,4.),.01,.6); r = random.Random(3); V = [(0,0,.012)]+[(math.cos(t)*4.9*(1+.12*math.sin(5*t)+.06*math.sin(11*t)),math.sin(t)*4.4*(1+.10*math.sin(4*t+1)),.004) for t in np.linspace(0,2*math.pi,72,endpoint=False)]; s = mesh('ash',V,[(0,1+i,1+(i+1)%72) for i in range(72)],mat=a.m); s.location = (2.6,7.5,0)
    for _ in range(170): x, y = r.gauss(1.6,2.2), r.gauss(5.4,2.2); q = r.uniform(.01,.05); c = slab((q,q*r.uniform(.5,1.6),q*r.uniform(.2,.6)),(x,y,.004),n.m if r.random() < .7 else hard('glass bit',(.10,.13,.13,1),.08)); c.rotation_euler = (r.uniform(-.4,.4),0,r.uniform(0,3))
    thing('vintage_suitcase',(-.80,-.42,0),104,tall=.42,only=CASE); laid('register','diem-danh-chay',(-.80,-.66,.185),(.32,.427),8,62,.008); thing('vintage_suitcase',(-2.6,1.9,0),36,tall=.42)
    sky('qwantani_dawn_puresky',bright=.40,tint=(.95,.97,1.05),sun=112); mist((-14,-5,0),(14,90,9),.018,.5); lamp((-6,-5,6),240,4.,(.66,.80,1.),to=(0,2,.5)).visible_glossy = False
    return dict(second=lambda: None,look=dict(ev=.35,bloom=.10,vignette=.38,sat=.95))
