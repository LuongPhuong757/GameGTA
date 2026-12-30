"""The scenes at the end of a chapter: places somebody has left, one still each, in two lights. The page
lays the second over the first and takes it away again: a lamp that goes out, a car that drives off.
usage: tools/film/n.sh tools/film/scenes.py SCENE OUT_DIR LIGHTS [share] [samples]   LIGHTS: base, both or base,both
x to the right, y away from the eye, z up; metres."""
import sys, os, json, math, random, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from props import *
DRAWN = ROOT+'/out/canh/ve/'; SCENES = {}
def scene(f): SCENES[f.__name__] = f; return f
def said(name, bright=0.): return image(DRAWN+name+'.png')

# ---- rooms --------------------------------------------------------------------------
def slab(size, where, mat, bevel=.0): return box('slab',size,where,mat,bevel=bevel)
def wall(x0, x1, y, mat, holes=(), tall=2.75, thick=.16):
    """Across the picture, its near face at `y`; holes: (x0, x1, z0, z1), from the left."""
    x = x0
    for a,b,c,d in holes:
        slab((a-x,thick,tall),((a+x)/2,y+thick/2,0),mat)
        if c > 0: slab((b-a,thick,c),((a+b)/2,y+thick/2,0),mat)
        slab((b-a,thick,tall-d),((a+b)/2,y+thick/2,d),mat); x = b
    slab((x1-x,thick,tall),((x1+x)/2,y+thick/2,0),mat)
def casing(x0, x1, z0, z1, y, mat, wide=.09, deep=.03, sill=False):
    for x in (x0-wide/2,x1+wide/2): slab((wide,deep,z1-z0+wide),(x,y-deep/2,z0),mat,.004)
    slab((x1-x0+2*wide,deep,wide),((x0+x1)/2,y-deep/2,z1),mat,.004)
    if sill: slab((x1-x0+2*wide+.04,.13,.035),((x0+x1)/2,y-.035,z0-.035),mat,.006)
    for x in (x0+.008,x1-.008): slab((.016,.16,z1-z0),(x,y+.08,z0),mat)
    slab((x1-x0,.16,.016),((x0+x1)/2,y+.08,z1-.016),mat)
def leaf(wide, high, mat, knob, glass=None, thick=.042):
    """A panelled door, its hinge at the origin, going along +x, its near face to -y; → an empty to turn it by."""
    e = link(bpy.data.objects.new('door',None)); rail = .115; out = []
    def put(size, where, m=mat, b=.004): o = slab(size,where,m,b); o.parent = e; out.append(o); return o
    for x in (rail/2,wide-rail/2): put((rail,thick,high),(x,0,0))
    rows = [(0,.21),(.86,.98),(high-.13,high)]
    for a,b in rows: put((wide-2*rail,thick,b-a),(wide/2,0,a))
    put((wide-2*rail,.018,.66),(wide/2,0,.205)); put((wide-2*rail-.10,.030,.55),(wide/2,0,.26),b=.012)
    if glass: put((wide-2*rail,.006,high-1.1),(wide/2,0,.975),glass,0)
    else: put((wide-2*rail,.018,high-1.1),(wide/2,0,.975)); put((wide-2*rail-.10,.030,high-1.22),(wide/2,0,1.035),b=.012)
    for s in (-1,1): k = lathe('knob',[(0,0),(.026,0),(.026,.004),(.010,.008),(.010,.030),(.024,.040),(.027,.052),(.020,.064),(0,.067)],(wide-.06,s*thick/2,.95),knob,32); k.parent = e; k.rotation_euler = (math.pi/2*(1 if s < 0 else -1),0,0)
    return e
def strip(p, q, wide, mat, face=(0,-1,0), lift=.0012, seed=0, ends=True):
    """A strip of tape laid from p to q on a face: not quite straight, a wrinkle here and there."""
    r = random.Random(seed); a, b, n = Vector(p), Vector(q), Vector(face); d = (b-a); long = d.length; d.normalize(); s = n.cross(d); k = max(4,int(long/.03)); V, T = [], []; w = r.uniform(0,6)
    for i in range(k+1):
        t = i/k; ruck = .0016*max(0,math.sin(t*long*23+w)*math.sin(t*long*9+2*w)); c = a+d*long*t+s*(.004*math.sin(t*long*3.1+w))
        for j,o in enumerate((-.5,0,.5)): tear = r.uniform(-.004,.004) if ends and i in (0,k) else 0; V.append(c+s*wide*o+n*(lift+ruck*(1 if j == 1 else .4))+d*tear)
    for i in range(k):
        for j in range(2): m = i*3+j; T += [(m,m+1,m+4),(m,m+4,m+3)]
    o = mesh('tape',[v[:] for v in V],T,mat=mat); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); return o
def cable(pts, r=.004, color=(.02,.02,.02,1)): return tube('cord',pts,r,hard('cord',color,.5))
def cloth(name, wide, deep, where, turn, mat, hang=None, seed=2, high=.02):
    """A cloth lying in folds; → its mesh."""
    r = random.Random(seed); n = 48; V, T = [], []; w = [r.uniform(0,6) for _ in range(6)]
    for i in range(n+1):
        for j in range(n+1):
            u, v = i/n-.5, j/n-.5; z = abs(math.sin(u*17+w[0]+3*math.sin(v*5+w[1])))*.5+abs(math.sin(v*11+w[2]+2*math.sin(u*7+w[3])))*.5; edge = min(1,8*min(.5-abs(u),.5-abs(v))+.25); V.append((u*wide*(1+.06*math.sin(v*9+w[4])),v*deep*(1+.06*math.sin(u*8+w[5])),.002+high*z*edge))
    for i in range(n):
        for j in range(n): a = i*(n+1)+j; T += [(a,a+n+1,a+n+2),(a,a+n+2,a+1)]
    o = mesh(name,V,T,mat=mat); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.location = where; o.rotation_euler = (0,0,math.radians(turn)); m = o.modifiers.new('t','SOLIDIFY'); m.thickness = .003; return o
def pinned(name, img, where, size, turn=0., curl=.004, pin=None):
    """A sheet on a wall that looks to -y."""
    o = paper(name,flat(name,np.asarray(shade(img))) if not hasattr(img,'pixels') else img,where,size,0,curl,tilt=(math.pi/2,0)); o.rotation_euler = (math.pi/2,math.radians(turn),0)
    if pin:
        for k in (-1,1): strip((where[0]+k*size[0]*.42-.03,where[1]-.004,where[2]+size[1]*.47-.012*k),(where[0]+k*size[0]*.42+.03,where[1]-.004,where[2]+size[1]*.47+.012*k),.018,pin,seed=k+5)
    return o
def framed(w, h, where, img, wood, turn=0.):
    x, y, z = where
    for a,b in (((w,.022,.025),(0,0,-h/2)),((w,.022,.025),(0,0,h/2-.025)),((.025,.022,h),(-w/2+.0125,0,-h/2)),((.025,.022,h),(w/2-.0125,0,-h/2))): slab(a,(x+b[0],y,z+b[2]),wood,.004)
    n = Net('picture'); t = n.add('TexImage',image=img); n.tell(color=t.outputs[0],rough=.12,coat=.5); u, v = w/2-.02, h/2-.02; mesh('photograph',[(x-u,y,z-v),(x+u,y,z-v),(x+u,y,z+v),(x-u,y,z+v)],[(0,1,2),(0,2,3)],uv=[(0,0),(1,0),(1,1),(0,1)],mat=n.m)

def turned(make, where, turn):
    """What `make` puts about the origin, turned as one and set down elsewhere."""
    had = set(bpy.data.objects); make(); e = link(bpy.data.objects.new('turned',None))
    for o in set(bpy.data.objects)-had-{e}:
        if not o.parent: o.parent = e
    e.location = where; e.rotation_euler = (0,0,math.radians(turn)); return e

# ---- a meal --------------------------------------------------------------------------
def china(name='china', tint=(.74,.74,.70,1), band=(.05,.10,.30,1)):
    """White, a blue line or two about it; it stands about its own middle."""
    n = Net(name); c = n.add('TexCoord'); s = n.add('SeparateXYZ'); n.join(c.outputs['Object'],s.inputs[0]); z = s.outputs[2]; k = n.math('MAXIMUM',n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',z,.050)),.0018),n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',z,.0445)),.0008)); n.tell(color=n.mix(k,tint,band),rough=.14,coat=.5); return n.m
def bowl(where, mat, r=.058, h=.056, tilt=(0,0)):
    P = [(0,.006),(.020,.006),(.022,0),(.026,0),(.027,.008)]+[(.027+(r-.027)*math.sin(t*math.pi/2)**.85,.008+(h-.008)*(1-math.cos(t*math.pi/2))**.92) for t in np.linspace(.12,1,12)]; Q = [(a-.0028,b+.0012) for a,b in P[5:]][::-1]+[(.018,.011),(0,.0105)]
    o = lathe('bowl',P+Q,where,mat,64); o.rotation_euler = (*tilt,0); return o
def grains(where, r, high, count, seed=1, size=.0030, color=(.80,.77,.68,1), spill=0):
    """Rice, heaped: grain by grain over a mound."""
    rnd = random.Random(seed); m = bpy.data.materials.get('rice')
    if not m: n = Net('rice'); n.tell(color=color,rough=.38,sub=.35); n.p.inputs['Subsurface Radius'].default_value = (1,.8,.5); n.p.inputs['Subsurface Scale'].default_value = .004; m = n.m
    d = lathe('mound',[(r,-.004)]+[(r*math.cos(t),high*math.sin(t)) for t in np.linspace(0,math.pi/2,14)],where,m,40)
    a = np.array([(0,0,1),(.9,0,.3),(.28,.86,.3),(-.73,.53,.3),(-.73,-.53,.3),(.28,-.86,.3),(.73,.53,-.3),(-.28,.86,-.3),(-.9,0,-.3),(-.28,-.86,-.3),(.73,-.53,-.3),(0,0,-1)]); a = a/np.linalg.norm(a,axis=1)[:,None]*np.array([.42,.42,1.]); F = np.array([(0,1,2),(0,2,3),(0,3,4),(0,4,5),(0,5,1),(1,6,2),(2,7,3),(3,8,4),(4,9,5),(5,10,1),(6,7,2),(7,8,3),(8,9,4),(9,10,5),(10,6,1),(11,7,6),(11,8,7),(11,9,8),(11,10,9),(11,6,10)]); V, T = [], []
    for i in range(count+spill):
        if i < count: u = rnd.random(); t = math.acos(1-u*.98); q = rnd.uniform(0,2*math.pi); p = Vector((r*math.sin(t)*math.cos(q),r*math.sin(t)*math.sin(q),high*math.cos(t)+rnd.uniform(-.001,.0016)))
        else: q = rnd.uniform(-.6,1.2); l = r*rnd.uniform(1.25,2.6); p = Vector((l*math.cos(q),l*math.sin(q),-where[2]+spillz(where)))
        e = np.array(Euler((rnd.uniform(0,3.1),rnd.uniform(0,3.1),rnd.uniform(0,6.2))).to_matrix()); s = size*rnd.uniform(.8,1.15); b = len(V)*12; V.append(a*s@e.T+np.array(p)); T.append(F+b)
    o = mesh('grains',np.concatenate(V),np.concatenate(T),mat=m); o.location = where; o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); return o
SPILL = {}
def spillz(where): return SPILL.get('z',0.)+.0012
def sticks(p, q, mat, apart=.012, r=.0030):
    """A pair of chopsticks from p to q."""
    a, b = Vector(p), Vector(q); d = (b-a).normalized(); s = d.cross(Vector((0,0,1))).normalized()*apart/2
    for k in (-1,1):
        c = tube('stick',[a+s*k*.8,b+s*k*1.5],r,mat,None,False); c.data.splines[0].points[0].radius = .55
def greens(where, r, seed=2, count=70):
    """Morning glory, boiled, on a plate."""
    rnd = random.Random(seed); ms = [hard('stalk %d'%k,c,.32,.3) for k,c in enumerate(((.050,.115,.022,1),(.030,.080,.016,1),(.085,.150,.040,1)))]
    for i in range(count):
        q = rnd.uniform(0,6.28); a = Vector(where)+Vector((r*rnd.uniform(-.8,.8),r*rnd.uniform(-.55,.55),.006+.022*rnd.random())); d = Vector((math.cos(q)*.4+.8,math.sin(q)*.5,0))*r*rnd.uniform(.35,.8); k = Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),rnd.uniform(0,1.2)))*r*.18
        tube('stalk',[a-d*.5,a-d*.2+k,a+d*.2-k*.6+Vector((0,0,.008)),a+d*.5],rnd.uniform(.0014,.0026),rnd.choice(ms),res=4)
def fish(where, long, turn, mat):
    """A small one, fried, its side up."""
    n = 26; m = 14; V, T = [], []
    for i in range(n+1):
        t = i/n; w = (math.sin(min(1,t*1.18)**.72*math.pi)**.8*.150+.012)*long if t < .82 else (.020+.55*(t-.82))*long*.8; h = (math.sin(min(1,t*1.15)**.7*math.pi)*.062+.006)*long if t < .82 else .010*long
        for j in range(m): q = 2*math.pi*j/m; V.append(((t-.5)*long,w*math.cos(q)+.02*long*math.sin(t*3),max(0,h*(1+math.sin(q)))))
    for i in range(n):
        for j in range(m): a = i*m+j; b = i*m+(j+1)%m; T += [(a,a+m,b+m),(a,b+m,b)]
    o = mesh('fish',V,T,mat=mat); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool)); o.location = where; o.rotation_euler = (0,0,math.radians(turn)); return o
def dish(where, r, mat, deep=.016): lathe('dish',[(0,.004),(r*.55,.004),(r*.56,0),(r*.6,0),(r*.62,.005),(r*.86,deep*.6),(r,deep),(r-.002,deep+.0018),(r*.84,deep*.75),(r*.6,.0075),(0,.0065)],where,mat,72)
def pot(where, r=.115, h=.115, turn=0.):
    """An aluminium one with a lid, for rice."""
    m = stuff('aluminium','painted_plaster_wall',.9,(.58,.57,.54,1),rough=.30,metal=1.,bump=.0003,keep=0,stain=.12); lathe('pot',[(0,.002),(r*.90,0),(r*.97,.008),(r,.025),(r,h-.004),(r+.008,h),(r+.008,h+.003),(r-.002,h+.003)],where,m,72); lathe('lid',[(r+.004,h+.004),(r+.005,h+.009),(r*.93,h+.013),(r*.86,h+.020),(r*.45,h+.029),(0,h+.031)],where,m,72); k = hard('knob black',(.02,.02,.02,1),.35); lathe('lid knob',[(.008,h+.029),(.009,h+.038),(.019,h+.043),(.020,h+.053),(.012,h+.058),(0,h+.059)],where,k,32); a = math.radians(turn); d = Vector((math.cos(a),math.sin(a),0)); q = Vector((-d.y,d.x,0)); b = Vector(where)+Vector((0,0,h*.78))
    for s in (-1,1): tube('ear',[b+d*s*(r-.002)+q*.032,b+d*s*(r+.026)+q*.030,b+d*s*(r+.034),b+d*s*(r+.026)-q*.030,b+d*s*(r-.002)-q*.032],.0045,m)
def bulb(where, bright, color=(1.,.62,.30), shade=None):
    """A lamp on its cord, a tin shade over it."""
    x, y, z = where; tin = shade or hard('tin',(.05,.11,.09,1),.35,.3); inside = hard('tin inside',(.55,.53,.46,1),.4); lathe('shade',[(.020,.115),(.032,.110),(.040,.085),(.160,.006),(.166,0)],where,tin,64); lathe('shade in',[(.022,.111),(.038,.083),(.157,.005),(.165,.0005)],where,inside,64); g = Net('bulb'); g.tell(color=(.8,.8,.75,1),rough=.1,glow=(*color,1),bright=bright); lathe('bulb',[(0,-.012),(.018,-.006),(.029,.014),(.026,.034),(.014,.055),(.013,.072)],where,g.m,40); cable([(x,y,z+.11),(x+.002,y,z+.6),(x,y,2.74)],.0035); return g
def shoes(where, turn, long, mat, sole, apart=.10, askew=(0,0)):
    """A pair of house slippers side by side, their toes along +y before they are turned."""
    e = link(bpy.data.objects.new('pair',None))
    for k in (-1,1):
        n = 28; w = lambda t: long*(.165+.055*math.sin((t*1.25-.2)*math.pi))*min(1,(math.sin(max(0,min(1,t))*math.pi)*3.2)**.55+.02); V, T = [], []
        rim = [(t*long,w(t)) for t in np.linspace(.004,.996,n)]; ring = [(x*1.-.0,y) for y,x in rim]+[(-x,y) for y,x in rim[::-1]]
        for z,q in ((0,.97),(.016,1.),(.020,.96)): V += [(x*q,long/2+(y-long/2)*q,z) for x,y in ring]
        c = len(V); V.append((0,long/2,.018)); m = len(ring)
        for a in range(2):
            for i in range(m): j = (i+1)%m; T += [(a*m+i,a*m+j,(a+1)*m+j),(a*m+i,(a+1)*m+j,(a+1)*m+i)]
        T += [(2*m+i,2*m+(i+1)%m,c) for i in range(m)]; o = mesh('sole',V,T,mat=sole); U, S = [], []; a_, b_ = 14, 16
        for i in range(a_+1):
            t = .52+.44*i/a_; x = w(t)*1.02; h = long*(.255*(1-((t-.50)/.50)**2.2)+.02)
            for j in range(b_+1): q = math.pi*j/b_; U.append((x*math.cos(q),t*long,.014+h*math.sin(q)**.75))
        for i in range(a_):
            for j in range(b_): v = i*(b_+1)+j; S += [(v,v+1,v+b_+2),(v,v+b_+2,v+b_+1)]
        u = mesh('upper',U,S,mat=mat); u.modifiers.new('t','SOLIDIFY').thickness = .004
        for p in (o,u): p.data.polygons.foreach_set('use_smooth',np.ones(len(p.data.polygons),bool)); p.parent = e; p.location = (k*apart/2,askew[0] if k > 0 else 0,0); p.rotation_euler = (0,0,math.radians(k*-4+(askew[1] if k > 0 else 0)))
    e.location = where; e.rotation_euler = (0,0,math.radians(turn)); return e
def dusty(lo, hi, thick=.03):
    """The air of a room, in which a beam is seen."""
    n = Net('steam air'); n.t.nodes.remove(n.p); v = n.add('VolumeScatter'); v.inputs['Density'].default_value = thick; v.inputs['Anisotropy'].default_value = .45; n.join(v.outputs[0],n.out.inputs[1]); box('air',tuple(b-a for a,b in zip(lo,hi)),((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]),n.m,bevel=0)
def street(y, lit=(1.,.62,.30)):
    """What lies before a door on the street side: pavement, a wet road, the houses over the way."""
    slab((30,3,.10),(0,y+1.5,-.12),stuff('pavement','concrete_pavement',2.6,(.20,.20,.20,1),bump=.004)); n = Net('road'); c = n.photo('asphalt_02',3.); w = n.ramp(n.noise(.6,4.),.40,.62,.35,.05); n.tell(color=n.mix(1.,c,(.35,.36,.38,1),'MULTIPLY'),rough=w,spec=.6); n.bump(n.grey(n.photo('asphalt_02',3.,'height')),.006,.5); slab((60,14,.10),(0,y+10,-.22),n.m)
    slab((60,.4,16),(0,y+17,-.1),stuff('over the way','brick_wall_001',3.,(.13,.085,.07,1),bump=.01)); dark = hard('pane',(.02,.025,.03,1),.1)
    for k in range(-6,7):
        for z in (1.2,5.,8.8): slab((1.1,.1,1.9),(k*2.6+.4,y+16.78,z),dark); slab((1.3,.14,.1),(k*2.6+.4,y+16.76,z-.12),hard('stone',(.25,.24,.22,1),.7))

# ---- chapter 1 ----------------------------------------------------------------------
def home_stuffs():
    return SimpleNamespace(wall=stuff('home wall','plastered_wall_03',2.4,(.235,.265,.215,1),bump=.003,stain=.35,keep=.2),wood=stuff('home wood','wood_table_worn',1.1,(.17,.085,.040,1),bump=.0015,keep=.45,coat=.10),paint=stuff('home paint','painted_plaster_wall',1.4,(.40,.375,.30,1),bump=.0012,keep=.1,stain=.3,rough=.45),floor=stuff('home floor','wood_floor_worn',2.0,(.20,.115,.060,1),bump=.003,keep=.5,rough=.34),brass=hard('brass',(.42,.27,.09,1),.28),stick=hard('bamboo',(.26,.14,.055,1),.45),china=china())
from types import SimpleNamespace
@scene
def chairs():
    """Three were at table when they were fetched: the rice is untouched, the small chair lies on its side, the door
    stands open to the street. The second light is the car that takes them away."""
    H = home_stuffs(); cam = eye((-.98,-1.66,1.35),(.30,.75,.765),25.5,focus=(-.36,-.30,.80),stop=4.)
    # The room, its door to the street, and what is out there.
    D = (.62,1.50,0,2.08); wall(-3.2,3.0,2.10,H.wall,[D]); casing(*D,2.10,H.paint); slab((.16,6,2.75),(-2.95,-.4,0),H.wall); slab((.16,6,2.75),(2.60,-.4,0),H.wall); slab((7,7,.04),(0,-.9,-.04),H.floor); slab((7,7,.05),(0,-.9,2.75),stuff('ceiling','plastered_wall_03',2.4,(.30,.29,.26,1),bump=.002))
    for a,b in ((-3.0,D[0]-.09),(D[1]+.09,2.6)): slab((b-a,.018,.13),((a+b)/2,2.091,0),H.paint,.003)
    door = leaf(.86,2.05,H.paint,H.brass); door.location = (D[1]-.01,2.10,.01); door.rotation_euler = (0,0,math.radians(180+80)); street(2.26)
    # The chain they had put on, torn out of the post.
    steel = hard('chain',(.5,.48,.44,1),.3); tube('chain',[(D[0]+.02,2.075,1.28),(D[0]+.025,2.07,1.20),(D[0]+.018,2.07,1.12),(D[0]+.03,2.06,1.05)],.0045,steel); slab((.03,.012,.05),(D[0]-.03,2.066,1.27),steel,.002)
    # The table.
    T = (-.42,-.10); top = .745; cl = stuff('oilcloth','gingham_check',.42,(.40,.36,.28,1),bump=.0008,keep=.6,rough=.42,stain=.12); slab((1.30,.86,.032),(*T,top-.036),H.wood,.006); slab((1.335,.895,.003),(*T,top-.003),cl,.001)
    for a in (-.58,.58):
        for b in (-.36,.36): slab((.055,.055,top-.03),(T[0]+a,T[1]+b,0),H.wood,.004)
    for a,b in (((1.342,.0025,.16),(T[0],T[1]-.449,top-.158)),((1.342,.0025,.16),(T[0],T[1]+.449,top-.158)),((.0025,.90,.16),(T[0]-.669,T[1],top-.158)),((.0025,.90,.16),(T[0]+.669,T[1],top-.158))): slab(a,b,cl)
    SPILL['z'] = 0.; child = china('china child',(.78,.70,.42,1),(.55,.12,.05,1))
    for k,(x,y,m,r) in enumerate(((-.80,-.20,H.china,.058),(-.36,.18,H.china,.058),(-.14,-.30,child,.050))): b = bowl((T[0]+x+.42,T[1]+y,top),m,r,.056*r/.058); grains((T[0]+x+.42,T[1]+y,top+.046*r/.058),r*.93,.034,2600,seed=k+3)
    x0 = T[0]+.42; dish((x0-.52,T[1]+.03,top),.112,H.china); greens((x0-.52,T[1]+.03,top+.008),.10); dish((x0-.18,T[1]-.04,top),.105,H.china); f = stuff('fried',None,1.,(.21,.095,.028,1),rough=.33); fish((x0-.19,T[1]-.045,top+.010),.165,28,f); fish((x0-.165,T[1]-.02,top+.024),.150,14,f)
    s = china('sauce',(.66,.66,.62,1)); lathe('small dish',[(0,.003),(.022,.003),(.024,0),(.027,0),(.040,.020),(.038,.021),(.024,.006),(0,.005)],(x0-.36,T[1]-.14,top),s,48); l = Net('fish sauce'); l.tell(color=(.14,.045,.008,1),rough=.04); lathe('sauce',[(.034,.0135),(0,.0135)][::-1],(x0-.36,T[1]-.14,top),l.m,40)
    sticks((x0-.90,T[1]-.33,top+.004),(x0-.72,T[1]-.20,top+.058),H.stick); sticks((x0-.23,T[1]+.30,top+.004),(x0-.44,T[1]+.27,top+.004),H.stick); sticks((x0+.02,T[1]-.20,top+.004),(x0+.12,T[1]-.385,top+.004),H.stick,.05)
    # A glass thrown over, and its water.
    g = Net('glass'); g.tell(color=(1,1,1,1),rough=.02,through=1.,ior=1.45); q = lathe('glass',[(0,0),(.028,0),(.033,.10),(.031,.10),(.0265,.006),(0,.006)],(x0-.02,T[1]+.13,top+.032),g.m,48); q.rotation_euler = (math.radians(92),0,math.radians(118)); w = Net('water'); w.tell(color=(1,1,1,1),rough=.0,through=1.,ior=1.33); r = random.Random(4); P = [(math.cos(a)*(.075+.03*math.sin(a*3+1)+.012*math.sin(a*5)),math.sin(a)*(.05+.018*math.sin(a*2+2)),0.) for a in np.linspace(0,2*math.pi,60,endpoint=False)]; o = mesh('spilt',[(0,0,.0022)]+[(x*.93,y*.93,.0020) for x,y,_ in P]+[(x,y,0) for x,y,_ in P],[(0,1+i,1+(i+1)%60) for i in range(60)]+[t for i in range(60) for t in ((1+i,61+i,61+(i+1)%60),(1+i,61+(i+1)%60,1+(i+1)%60))],mat=w.m); o.location = (x0+.09,T[1]+.10,top+.0004); o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool))
    # Three chairs: his pushed back, hers still at the table, the child's on its side.
    thing('painted_wooden_chair_02',(-1.42,-.34,0),-112,tall=.90); thing('painted_wooden_chair_02',(-.72,.78,0),-8,tall=.90); c = thing('painted_wooden_chair_02',(1.60,.80,.15),0,tall=.66); c.rotation_mode = 'ZYX'; c.rotation_euler = (0,math.radians(90),math.radians(120)); c.location = (1.62,.66,.168)
    thing('rubber_duck_toy',(1.50,.22,.0),225,tall=.10); shoes((1.02,1.50,0),160,.150,stuff('felt','knitted_fleece',.10,(.36,.05,.04,1),bump=.002,keep=.1,rough=.9),hard('sole',(.05,.04,.035,1),.7),.26,(.12,70))
    # On the wall: what the child has drawn, and a calendar.
    tape = hard('sticky',(.62,.56,.40,1),.35,.2); pinned('ba',said('ve-ba-nguoi'),(-.22,2.090,1.30),(.60,.43),-1.5,.004,tape); thing('wall_clock',(-1.04,2.075,1.25),0,tall=.27); thing('potted_plant_02',(2.22,1.66,0),20,tall=.95); bulb((T[0],T[1],1.72),0.); turned(lambda: framed(.30,.40,(0,0,0),said('ca-nha'),stuff('frame','wood_table_worn',.8,(.30,.20,.11,1),keep=.3)),(2.505,.95,1.05),-90); pot((T[0]+.50,T[1]+.24,top),turn=25)
    dusty((-2.8,-1.9,.01),(2.5,9.,2.7),.0048)
    # Night: the street's blue through the door, a little of it back from the walls.
    sky('qwantani_night_puresky',bright=.02,tint=(.7,.85,1.2)); lamp((1.2,3.9,2.7),150,1.6,(.42,.60,1.),to=(.3,.4,.2),spread=120); lamp((5.5,9,5.2),260,.5,(1.,.60,.28),to=(2,12,0)); lamp((-2.2,-2.2,2.3),26,2.0,(.40,.56,.95),to=(-.3,.6,.7)); lamp((1.9,-1.6,2.2),11.0,1.5,(.45,.60,.95),to=(-.2,.6,1.2))
    def second():   # its headlights, low, from the road, on the way past
        for k in (-1,1): lamp((3.55+k*.62,8.2,1.10),7000,.085,(1.,.80,.52),to=(.10+k*.3,.1,.80),kind='SPOT',angle=36,soft=.8)
        lamp((.9,-1.4,1.9),9,1.4,(1.,.78,.52),to=(.3,1.6,1.0))   # what the walls behind us give back
    return dict(second=second,look=dict(ev=.95,bloom=.16,vignette=.42,sat=1.05))

OIL = .56   # how large the oil lamp stands
def oil_lamp(where):
    e = thing('vintage_oil_lamp',where,30,OIL,only=lambda n: 'flame' not in n); n = Net('chimney'); n.t.nodes.remove(n.p); f = n.add('LayerWeight'); f.inputs[0].default_value = .30; t = n.add('BsdfTransparent'); g = n.add('BsdfGlossy'); g.inputs['Roughness'].default_value = .04; x = n.add('MixShader'); n.put(x.inputs[0],n.math('ADD',n.math('MULTIPLY',f.outputs['Facing'],.42),.04)); n.join(t.outputs[0],x.inputs[1]); n.join(g.outputs[0],x.inputs[2]); n.join(x.outputs[0],n.out.inputs[0])
    for o in e.children:
        if len(o.data.vertices) and max(v.co.z for v in o.data.vertices)-min(v.co.z for v in o.data.vertices) < .40: o.data.materials.clear(); o.data.materials.append(n.m)
    return Vector(where)+Vector((0,0,.468*OIL))
def flame(foot, bright=60., tall=.030):
    n = Net('flame'); c = n.add('TexCoord'); q = n.add('SeparateXYZ'); n.join(c.outputs['Object'],q.inputs[0]); up = n.ramp(q.outputs[2],0.,tall*.75); n.t.nodes.remove(n.p); e = n.add('Emission'); n.put(e.inputs[0],n.mix(up,(1.,.42,.10,1),(1.,.74,.36,1))); n.put(e.inputs[1],n.fmix(up,bright*.25,bright)); n.join(e.outputs[0],n.out.inputs[0]); w = tall*.21
    lathe('flame',[(0,0),(w*.7,tall*.04),(w,tall*.22),(w*.92,tall*.42),(w*.55,tall*.72),(w*.16,tall*.93),(0,tall)],foot,n.m,32); return Vector(foot)+Vector((0,0,tall*.5))
def leafy(name, wide, deep, where, turn, up, seed=1):
    """A piece of a banana leaf, its two sides turned up."""
    n = Net('banana leaf'); u = n.add('SeparateXYZ'); n.join(n.add('UVMap',uv_map='uv').outputs[0],u.inputs[0]); v = n.math('ABSOLUTE',n.math('SINE',n.math('MULTIPLY',n.math('ADD',u.outputs[1],n.math('MULTIPLY',u.outputs[0],.12)),150.))); k = n.ramp(v,.0,.5,.72,1.); big = n.noise(18.,4.); n.tell(color=n.mix(1.,n.mix(n.ramp(big,.3,.7),(.045,.115,.020,1),(.090,.165,.035,1)),grey3(n,k),'MULTIPLY'),rough=.36,spec=.5,sub=.1); n.bump(v,.0007,.6); r = random.Random(seed); a, b = r.uniform(0,6), r.uniform(0,6); V, T, U = [], [], []; N = 40
    for i in range(N+1):
        for j in range(N+1): x, y = i/N-.5, j/N-.5; e = max(0,abs(x)*2-.38)/.62; V.append((x*wide*(1-.22*e*up),y*deep*(1+.05*math.sin(x*7+a)),.0015+up*.060*e**1.5+.004*math.sin(y*9+a)*math.sin(x*6+b)*(.3+e)+.004)); U.append((x+.5,y+.5))
    for i in range(N):
        for j in range(N): q = i*(N+1)+j; T += [(q,q+N+1,q+N+2),(q,q+N+2,q+1)]
    o = mesh(name,V,T,uv=U,mat=n.m); o.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); o.location = where; o.rotation_euler = (0,0,math.radians(turn)); o.modifiers.new('t','SOLIDIFY').thickness = .0008; return o
@scene
def supper():
    """Elsewhere, later: the three are at supper by lamplight, and a ball of rice is kept for him."""
    H = home_stuffs(); cam = eye((.04,-1.24,1.135),(.02,.10,.838),28,focus=(.12,-.33,.775),stop=5.0); top = .745
    wall(-2.4,2.4,1.05,stuff('warm wall','painted_plaster_wall',1.8,(.36,.27,.17,1),bump=.003,stain=.4,keep=.2)); slab((.16,4,2.75),(-1.75,-.4,0),H.wall); slab((6,5,.04),(0,-.9,-.04),H.floor); None
    wood = stuff('supper table','wood_table_001',1.2,(.21,.115,.055,1),bump=.0015,keep=.4,coat=.12); slab((1.7,1.0,.04),(0,.05,top-.04),wood,.008)
    # Three bowls about the lamp, eaten from.
    SPILL['z'] = 0.; child = china('china child',(.80,.70,.38,1),(.55,.12,.05,1))
    for k,(x,y,m,f) in enumerate(((-.40,-.02,H.china,1.),(.05,.26,H.china,1.),(.43,.06,child,.88))): bowl((x,y,top),m,.058*f,.056*f); grains((x,y,top+.040*f),.052*f,.024,1500,seed=k+13); 
    sticks((-.50,-.14,top+.004),(-.34,-.01,top+.058),H.stick); sticks((.19,.15,top+.004),(.06,.27,top+.058),H.stick); sticks((.55,-.05,top+.004),(.44,.06,top+.050),H.stick)
    dish((-.13,.08,top),.095,H.china); greens((-.13,.08,top+.008),.085,seed=6,count=60); dish((.21,.22,top),.09,H.china); f = stuff('fried',None,1.,(.24,.11,.032,1),rough=.30); fish((.21,.225,top+.010),.15,-20,f); fish((.215,.20,top+.022),.135,-8,f); thing('rubber_duck_toy',(.60,.16,top),-28,tall=.085)
    base = oil_lamp((-.20,.36,top)); pot((.42,.46,top),turn=15)
    # What is kept for him, in its leaf, with a word on it.
    leafy('leaf',.27,.20,(.175,-.30,top),12,1.,3); leafy('leaf under',.30,.15,(.185,-.285,top-.001),-24,.35,5); g = grains((.175,-.30,top+.010),.047,.062,3600,seed=31); g.scale = (1.15,1.,1.); bpy.data.objects['mound.003' if 'mound.003' in bpy.data.objects else 'mound'].scale = (1.15,1.,1.)
    s = hard('straw',(.42,.30,.12,1),.7); tube('string',[(.27,-.40,top+.004),(.31,-.42,top+.004),(.36,-.40,top+.004),(.34,-.37,top+.006),(.29,-.385,top+.004),(.33,-.43,top+.004)],.0016,s)
    n = paper('note',said('phan-anh-cat'),(-.085,-.300,top+.024),(.170,.083),7,.004,tilt=(math.radians(34),0))
    tape = hard('sticky',(.62,.56,.40,1),.35,.2); pinned('bon',said('ve-bon-nguoi'),(.20,1.040,1.055),(.40,.29),1.5,.004,tape)
    sky('qwantani_night_puresky',bright=.01); lamp((-1.4,-1.6,2.2),5.,1.6,(.45,.56,.9),to=(0,.1,.8)); lamp((1.3,-1.3,1.7),6.5,1.2,(1.,.66,.36),to=(0,0,.85))
    flame(base,45.); lamp(base+Vector((0,0,.02)),11.,.018,(1.,.60,.26),kind='POINT'); lamp((.05,-.75,1.75),5.5,.7,(1.,.66,.34),to=(.15,-.25,.75))
    def second(): pass
    return dict(second=second,look=dict(ev=.60,warm=.25,bloom=.20,vignette=.38,sat=1.08))

def drum(where, turn, yellow, dark, label):
    P = [(0,0),(.285,0),(.292,.012)]; r = .285
    for a,b in ((.012,.29),(.31,.59),(.61,.875)): P += [(r,a+.012),(r,b-.012),(r+.010,b),(r+.010,b+.012)]
    P += [(r,.885),(r+.009,.890),(r+.009,.900),(r-.006,.900),(r-.010,.878),(0,.878)]; lathe('drum',P,where,yellow,72); lathe('bung',[(0,.878),(.035,.878),(.035,.892),(0,.892)],(where[0]+.16,where[1]-.05,where[2]),dark,24)
    n = 24; V, T, U = [], [], []; half = .62
    for i in range(n+1): a = math.radians(turn-90)+half*(i/n*2-1); V += [((r+.0016)*math.cos(a),(r+.0016)*math.sin(a),.325),((r+.0016)*math.cos(a),(r+.0016)*math.sin(a),.575)]; U += [(i/n,0),(i/n,1)]
    for i in range(n): T += [(2*i,2*i+2,2*i+3),(2*i,2*i+3,2*i+1)]
    m = Net('label'); t = m.add('TexImage',image=label); m.tell(color=t.outputs[0],rough=.6); o = mesh('label',V,T,uv=U,mat=m.m); o.location = where; o.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool))
def briquette(where, mat, dark, r=.066, h=.082, tilt=None):
    """Pressed coal with its nineteen holes, burnt out or fresh."""
    o = lathe('briquette',[(0,0),(r-.003,0),(r,.003),(r,h-.004),(r-.004,h),(0,h)],where,mat,56); foot = bpy.data.objects.new('coal',None); link(foot); foot.location = where
    for k,(ring,n) in enumerate(((0.,1),(.022,6),(.045,12))):
        for i in range(n): a = 2*math.pi*(i+.25*k)/n; q = lathe('hole',[(0,h+.0006),(.0058,h+.0006)],(ring*math.cos(a),ring*math.sin(a),0),dark,16); q.parent = foot
    o.location = (0,0,0); o.parent = foot
    if tilt: foot.rotation_euler = tilt
def coal_stove(where, turn=0.):
    """A Vietnamese one: a pail of sheet iron lined with clay, a mouth for the air low in its side, a wire to carry it by.
    It is out: what lies in it is ash white."""
    x, y, z = where; iron = stuff('stove iron','rusty_metal_02',.5,(.105,.088,.078,1),bump=.0015,keep=.35,stain=.5,rough=.55); clay = stuff('stove clay','plastered_wall_03',.4,(.42,.27,.18,1),bump=.003,keep=.15,stain=.4,rough=.95); dark = hard('stove dark',(.004,.004,.004,1),.9); wire = metal('stove wire',(.30,.28,.26,1),.45)
    lathe('pail',[(.098,0),(.103,.004),(.112,.10),(.114,.104),(.114,.110),(.113,.114),(.124,.250),(.128,.254),(.128,.260),(.123,.262)],where,iron,72); lathe('lining',[(.123,.258),(.119,.268),(.092,.268),(.080,.258),(.074,.10),(0,.10)],where,clay,72)
    for a in (90,210,330): b = math.radians(a+turn); lathe('knob',[(0,.0),(.014,.0),(.012,.020),(.007,.025),(0,.026)],(x+.105*math.cos(b),y+.105*math.sin(b),z+.264),clay,20)
    ash = stuff('coal ash','plastered_wall_03',.25,(.80,.72,.65,1),bump=.004,keep=.1,stain=.35,rough=.98); coal = stuff('coal','plastered_wall_03',.25,(.045,.044,.046,1),bump=.004,keep=.05,rough=.75); briquette((x,y,z+.222),ash,dark)
    q = math.radians(turn-90); d = Vector((math.cos(q),math.sin(q),0)); u = Vector((-d.y,d.x,0)); c = Vector(where)+d*.1075+Vector((0,0,.030)); box('mouth',(.066,.012,.042),c,dark,turn,bevel=.004); box('hatch',(.070,.004,.046),c+u*.062+d*.012,iron,turn+38,bevel=.002); box('ash',(.085,.060,.006),c+d*.040-Vector((0,0,.030)),ash,turn+6,bevel=.003)
    tube('bail',[Vector(where)+u*.128*math.cos(t)+d*(.128*math.sin(t)*.96)+Vector((0,0,.244-.050*math.sin(t))) for t in np.linspace(0,math.pi,14)],.0026,wire)
    briquette((x+.215,y+.03,z),coal,dark); briquette((x+.222,y+.022,z+.083),coal,dark)
@scene
def door():
    """An old couple's room, from within: before the window stand the firm's drums; every gap of door and window is
    stuck over; two cups, two pairs of slippers, and in the corner the coal stove they lit, gone out; the lamp burns down. The second light is that lamp."""
    H = home_stuffs(); cam = eye((-.10,-1.95,1.36),(.17,1.0,.895),24,focus=(.35,1.35,1.0),stop=5.0); Y = 1.70
    paperw = stuff('old wall','floral_jacquard',.95,(.40,.365,.25,1),bump=.0006,keep=.15,stain=.42,rough=.8); D, W = (.62,1.48,0,2.06), (-1.12,-.02,.92,1.92)
    wall(-2.6,2.5,Y,paperw,[W,D]); oak = stuff('dark paint','painted_plaster_wall',1.4,(.105,.060,.036,1),bump=.0014,keep=.15,stain=.4,rough=.40); casing(*D,Y,oak); casing(*W,Y,oak,sill=True); slab((.16,6,2.75),(-2.35,-.4,0),paperw); slab((.16,6,2.75),(2.25,-.4,0),paperw); slab((7,7,.04),(0,-.9,-.04),H.floor); slab((7,7,.05),(0,-.9,2.75),stuff('ceiling','plastered_wall_03',2.4,(.30,.29,.26,1),bump=.002)); slab((2.2,.018,.13),(-1.2,Y-.009,0),oak,.003); slab((.72,.018,.13),(1.94,Y-.009,0),oak,.003)
    dl = leaf(.852,2.048,stuff('door paint','painted_plaster_wall',1.4,(.185,.115,.070,1),bump=.0014,keep=.15,stain=.4,rough=.42),H.brass,glass=hard('door glass',(.12,.14,.15,1),.12)); dl.location = (D[0]+.004,Y+.028,.008); front = Y+.028-.021
    news = pinned('news',said('to-bao'),(1.05,front+.008,1.44),(.60,.82),1.2,.003); g = Net('window glass'); t_ = g.add('BsdfTransparent'); gl = g.add('BsdfGlossy'); gl.inputs['Roughness'].default_value = .03; x_ = g.add('MixShader'); x_.inputs[0].default_value = .07; g.join(t_.outputs[0],x_.inputs[1]); g.join(gl.outputs[0],x_.inputs[2]); g.join(x_.outputs[0],g.out.inputs[0]); slab((W[1]-W[0],.005,W[3]-W[2]),((W[0]+W[1])/2,Y+.075,W[2]),g.m)
    for a,b in (((.045,.05,W[3]-W[2]),((W[0]+W[1])/2,Y+.075,W[2])),((W[1]-W[0],.05,.045),((W[0]+W[1])/2,Y+.075,W[2])),((W[1]-W[0],.05,.045),((W[0]+W[1])/2,Y+.075,W[3]-.045)),((.045,.05,W[3]-W[2]),(W[0]+.022,Y+.075,W[2])),((.045,.05,W[3]-W[2]),(W[1]-.022,Y+.075,W[2]))): slab(a,b,oak,.003)
    # Tape, once along every gap and in places again.
    T_ = Net('tape'); q = T_.noise(40.,4.); T_.tell(color=T_.mix(T_.ramp(q,.3,.7),(.56,.49,.34,1),(.66,.59,.43,1)),rough=.38,spec=.5); T_ = T_.m; f = Y-.0315; k = 0
    def gap(p, q, wide=.062):
        nonlocal k; k += 1; r = random.Random(k); a, b = Vector(p), Vector(q); long = (b-a).length; at_ = 0.
        while at_ < long-.02: l = min(long-at_,r.uniform(.38,.70)); s_ = Vector((r.uniform(-.006,.006),0,r.uniform(-.006,.006))); e_ = Vector((r.uniform(-.006,.006),0,r.uniform(-.006,.006))); d = (b-a)/long; strip(a+d*max(-.02,at_-.03)+s_,a+d*(at_+l)+e_,wide,T_,lift=.0012+.0008*r.random(),seed=k*7+int(at_*50)); at_ += l
    lip = front-.0005
    gap((D[0]+.004,f,.02),(D[0]+.004,f,D[3])); gap((D[1]-.004,f,.02),(D[1]-.004,f,D[3])); gap((D[0]-.03,f,D[3]+.004),(D[1]+.03,f,D[3]+.004)); gap((D[0]-.02,f,D[3]-.03),(D[1]+.02,f,D[3]-.02)); gap((D[0]+.03,f,.05),(D[0]+.03,f,.9))
    for z in (W[2]+.012,W[3]-.004): gap((W[0]-.04,f+.0,z),(W[1]+.04,f+.0,z))
    for x in (W[0]+.004,W[1]-.004): gap((x,f,W[2]),(x,f,W[3]))
    for (a,b) in (((.76,1.03),(.76,1.85)),((1.34,1.03),(1.34,1.85)),((.74,1.85),(1.36,1.85)),((.74,1.035),(1.36,1.035))): gap((a[0],lip,a[1]),(b[0],lip,b[1]),.05)
    strip((1.395,lip-.02,.93),(1.455,lip-.02,.955),.05,T_,seed=90); mid = (W[0]+W[1])/2; gap((mid,Y+.048,W[2]+.03),(mid,Y+.048,W[3]-.03),.055)
    # Wet cloths along the sill.
    c1 = stuff('towel','terry_cloth',.35,(.34,.42,.44,1),bump=.004,keep=.1,rough=.95); c2 = stuff('towel 2','terry_cloth',.35,(.50,.36,.30,1),bump=.004,keep=.1,rough=.95)
    for x0,x1,m,s_ in ((D[0]-.05,1.10,c1,1),(1.04,D[1]+.06,c2,2)):
        r = random.Random(s_); P = [(x0+(x1-x0)*i/9,Y-.075+r.uniform(-.012,.012),.036+r.uniform(-.004,.006)) for i in range(10)]; o = tube('rolled',P,.038,m); o.scale = (1,1,1)
        for v in range(3): tube('fold',[(p[0],p[1]-.030*math.cos(v*1.1-.6),p[2]+.030*math.sin(v*1.1-.2)+.004*math.sin(i*2+v)) for i,p in enumerate(P)],.012,m)
    # Two of everything.
    A = stuff('felt a','knitted_fleece',.10,(.10,.13,.20,1),bump=.002,keep=.1,rough=.9); B = stuff('felt b','knitted_fleece',.10,(.34,.07,.08,1),bump=.002,keep=.1,rough=.9); sole = hard('sole',(.10,.07,.045,1),.7); shoes((.88,1.20,0),4,.27,A,sole,.115); shoes((1.19,1.215,0),-3,.235,B,sole,.105)
    tx, ty = -.46, .92; tb = thing('small_wooden_table_01',(tx,ty,0),0,1.18); top = .533*1.18; tea = lambda k,x,y,t: thing('tea_set_01',(x,y,top),t,.92,only=lambda n: n.endswith(k)); tea('cup_small_01',tx+.12,ty-.10,200); tea('cup_small_02',tx+.33,ty-.02,150)
    pot = thing('tea_set_01',(tx+.26,ty+.12,top),20,.95,only=lambda n: 'teapot' in n); base = oil_lamp((tx-.06,ty+.06,top)); r_ = thing('medical_tape',(tx+.02,ty-.19,top),0,1.9); strip((tx+.045,ty-.215,top+.002),(tx+.115,ty-.235,top+.002),.030,T_,(0,0,1),seed=77); thing('boombox',(tx-.33,ty+.06,top),12,.52)
    thing('Rockingchair_01',(1.62,.62,0),-128,.92); bl = cloth('blanket',.52,.44,(1.60,.64,.47),40,stuff('blanket','wool_boucle' if os.path.exists(PH+'/wool_boucle') else 'knitted_fleece',.25,(.30,.12,.10,1),bump=.004,keep=.1,rough=.95),high=.03)
    cane = hard('cane',(.10,.045,.018,1),.3,.4); tube('cane',[(1.66,Y-.03,.90),(1.665,Y-.05,.935),(1.69,Y-.065,.955),(1.725,Y-.07,.945),(1.74,Y-.075,.91),(1.745,Y-.09,.80),(1.755,Y-.15,.40),(1.77,Y-.21,.0)],.0105,cane)
    thing('wall_clock',(1.92,Y-.025,1.42),0,tall=.26)
    coal_stove((-1.46,1.20,0),12)
    # Outside: the drums under a street lamp, and what is let out of nothing.
    ye = stuff('drum yellow','painted_plaster_wall',1.6,(.62,.36,.030,1),bump=.001,keep=.05,stain=.4,rough=.42); dk = hard('drum dark',(.03,.03,.03,1),.4); lab = said('nhan-thung'); street(Y+.16)
    for x,y,z,t in ((-.92,2.62,0,8),(-.30,2.55,0,-10),(.36,2.75,0,0),(-.88,2.62,.90,-6),(-.28,2.56,.90,9),(-1.6,2.9,0,15)): drum((x,y,z-.02),t,ye,dk,lab)
    dusty((-6,Y+.17,-.1),(5,12.,5.),.06); sky('qwantani_night_puresky',bright=.03,tint=(.75,.88,1.15)); lamp((.9,3.1,4.0),85,.16,(.72,.86,1.),to=(-.6,2.3,.6),spread=110); lamp((-3.2,7,4.5),110,.4,(.80,.90,1.),to=(-1,3,0)); lamp((-.55,Y-.25,1.55),2.2,.9,(.55,.72,1.),to=(-.2,-.6,.4)); lamp((-.9,-1.6,2.3),20,2.0,(.42,.56,.92),to=(.4,1.4,.9)).visible_glossy = False; lamp((2.0,-1.0,2.2),8,1.4,(.42,.56,.92),to=(1.0,1.6,.7)).visible_glossy = False
    def second():
        flame(base,60.); lamp(base+Vector((0,-.004,.018)),15.,.020,(1.,.56,.22),kind='POINT'); lamp((.1,-.9,1.7),5.,1.2,(1.,.62,.32),to=(.6,1.5,.7)).visible_glossy = False
    return dict(second=second,look=dict(ev=1.05,bloom=.16,vignette=.40,sat=1.05))

if __name__ == '__main__':
    sys.modules['scenes'] = sys.modules['__main__']; import places   # those of the later chapters
    a = sys.argv[sys.argv.index('--')+1:]; name, out, lights = a[:3]; share = float(a[3]) if len(a) > 3 else 1.; samples = int(a[4]) if len(a) > 4 else 96; os.makedirs(out,exist_ok=True); t = time.time(); s = begin(); s.render.use_motion_blur = False; s.cycles.max_bounces = 8; s.cycles.transmission_bounces = 8; s.cycles.adaptive_threshold = .01; told = SCENES[name](); print('BUILT',name,'%.1f s'%(time.time()-t),flush=True); json.dump(told['look'],open(f'{out}/{name}.json','w'))
    if lights == 'both': told['second']()
    else: shoot(os.path.abspath(f'{out}/{name}-base.exr'),samples=samples,share=share)
    if 'base' in lights and 'both' in lights: told['second']()
    if 'both' in lights: shoot(os.path.abspath(f'{out}/{name}-both.exr'),samples=samples,share=share)
