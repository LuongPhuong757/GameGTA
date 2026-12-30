"""The other shots of the opening, on the sets of shots.py or on their own; told in the same way.
The times of what is heard in them (a crust that breaks, a cup put down) are those of the cue sheet."""
import shots
from shots import *
from shots import shot, key, camera, sway, lids, on_screen
ALL = {}
def soft(t, a, b): return ease((t-a)/(b-a))          # 0 before a, 1 after b
def there(t, a, b, c, d): return soft(t,a,b)*(1-soft(t,c,d))
def mean_of(*p): return sum(np.array(q,float) for q in p)/len(p)
def grip(a, side): return mean_of(a.spot(f'{side} Finger1'),a.spot(f'{side} Finger2'),a.spot(f'{side} Finger3'))
def upright(z, x):  # a turning that lays a thing's own z along `z`, its x as near `x` as can be
    z = np.array(z,float)/np.linalg.norm(z); y = np.cross(z,x); y = y/np.linalg.norm(y); return Matrix(np.stack([np.cross(y,z),y,z],1).tolist()).to_quaternion()
def turned(o, f, where, q): o.rotation_mode = 'QUATERNION'; key(o,f,location=list(map(float,where)),rotation_quaternion=q)

def rifle(name='bolt_action_rifle_7_62', only=lambda n: 'bullet' not in n and 'wrap' not in n):
    """A rifle to be held by its barrel; → its empty, and how to lay it: at which point of the world is the spot `back` metres behind the muzzle, which way it points, which way its sights look."""
    e = thing(name,(0,0,0),only=only); bpy.context.view_layer.update(); V = np.concatenate([np.array([(o.matrix_local@v.co)[:] for v in o.data.vertices]) for o in e.children if o.type == 'MESH']); A, B = (V[V[:,0] < V[:,0].min()+.02],V[V[:,0] > V[:,0].max()-.02]); end, d = (A,-1) if np.ptp(A[:,2]) < np.ptp(B[:,2]) else (B,1); tip = np.array([end[:,0].mean(),end[:,1].mean(),end[:,2].mean()]); e['tip'], e['d'] = tip.tolist(), d
    def lay(f, point, way, over=(0,0,1), back=.2):
        x = np.array(way,float)/np.linalg.norm(way)*d; z = np.array(over,float); z = z-x*(z@x); z = z/np.linalg.norm(z); M = np.stack([x,np.cross(z,x),z],1); turned(e,f,np.array(point)-M@(tip-np.array([d*back,0,0])),Matrix(M.tolist()).to_quaternion())
    return e, lay
# ---- 2, 3, 4: near to them, on the same roof --------------------------------------------------
def halves(name='croissant'):
    """A thing broken in two across its length, with crumb in the break; → two empties, each at its half's outer end."""
    import bmesh
    e = thing(name,(0,0,0)); src = next(o for o in e.children if o.type == 'MESH'); crumb = stuff('crumb',None,color=(.86,.66,.38,1),rough=.9); n = Net('crumb'); k = n.noise(140.,6.,n.add('TexCoord').outputs['Object']); n.tell(color=n.mix(n.ramp(k,.35,.7),(.55,.33,.13,1),(.95,.78,.50,1)),rough=.95); n.bump(k,.004,1.); crumb = n.m; out = []
    for side in (-1,1):
        m = src.data.copy(); m.transform(src.matrix_local); m.materials.append(crumb); b = bmesh.new(); b.from_mesh(m); r = bmesh.ops.bisect_plane(b,geom=[*b.verts,*b.edges,*b.faces],plane_co=(0,0,0),plane_no=(-side,.18,.10),clear_outer=True); rim = [x for x in r['geom_cut'] if isinstance(x,bmesh.types.BMEdge)]; c = sum((v.co for x in rim for v in x.verts),Vector())/(2*len(rim)); mid = b.verts.new(c-Vector((side*.010,0,0)))
        for x in rim:
            try: q = b.faces.new((*x.verts,mid)); q.material_index = len(m.materials)-1; q.smooth = True
            except ValueError: pass
        bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(m); b.free(); h = link(bpy.data.objects.new('half',None)); o = link(bpy.data.objects.new('half',m)); o.parent = h; o.location = (-side*.055,0,-.022); h['side'] = side; out.append(h)
    for o in (*e.children,e): bpy.data.objects.remove(o)
    return out
def crumbs(n, seed=3, size=.0016):
    """Bits that fall; → to be moved: from where, since when."""
    r = random.Random(seed); m = hard('bits',(.80,.52,.24,1),.9); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1); q = bpy.context.object; q.data.materials.append(m); me = q.data; bpy.data.objects.remove(q); O = [link(bpy.data.objects.new('bit',me)) for _ in range(n)]
    for o in O: o.scale = [size*r.uniform(.5,1.8) for _ in range(3)]; o['v'] = [r.uniform(-.22,.22),r.uniform(-.22,.22),r.uniform(-.05,.45)]; o['w'] = r.uniform(0,.05)
    def fall(f, at_, since):
        t = f/24-since
        for o in O: u = max(0,t-o['w']); v = o['v']; key(o,f,location=(at_[0]+v[0]*u,at_[1]+v[1]*u,at_[2]+v[2]*u-4.9*u*u if u > 0 else at_[2]-30.))
    return fall
@shot
def ken(players=1):
    """He breaks his own bread, and she has half of that too."""
    R = roof(1,(.80,-1.42,1.30),(.13,.92,1.10),56,2.8,('ken','nhan','vac')); place, face, cam, ken, nhan, vac, head, s, fw, top = (getattr(R,k) for k in 'place face cam ken nhan vac head s fw top'.split()); b = -fw; up = np.array([0,0,1.]); one, two = halves(); bits, more = crumbs(16), crumbs(10,8); gun = thing('bolt_action_rifle_7_62',(0,0,0),only=lambda n: 'bullet' not in n and 'wrap' not in n); lay = ribbon(.66,.045); r_ = lamp(place(-1.2,-.9,1.9),16,.9,(1.,.80,.60),to=place(.2,.95,1.05))
    def pose(f):
        t = f/24; pull = soft(t,.30,.72); snap = soft(t,.72,.80); again = soft(t,2.04,2.14); give = soft(t,2.45,3.15); L, shake = laughing(t,3.0,4.4); g = lambda a: np.array(head(a))
        ken.rest().play('m_sit_chair_idle_relaxed_01',5.2+t); ken.lean(forward=11-5*L+1.6*shake,side=-3+2*give); ken.sit(ken.where[2]+.47); c = np.array(place(-.02,.56,.95))+up*(.03*pull-.02*snap+.004*math.sin(t*2)); gap = .055+.004*pull+.036*snap+.018*again; back = soft(t,3.32,3.85); way = s*.94+b*.30
        hl = (c+way*gap)*(1-give)+np.array(place(.17,.44,.93))*give+up*.03*math.sin(math.pi*give); hr = (c-way*gap)*(1-give)+(c-way*.09-up*.10)*give; tilt = 16*pull-26*snap
        hh = hl*(1-back)+np.array(place(.04,.46,.80))*back; ken.reach('L',hh+s*.070-up*.045+b*-.02,elbow=s*.7-up*.9,hand=-s*.55+b*.45+up*.62,palm=-s*.35+up*.1+fw*.75); ken.curl('L',(30,33,36,40),30); ken.reach('R',hr-s*.070-up*.045+b*-.02,elbow=-s*.7-up*.9,hand=s*.55+b*.45+up*.62,palm=s*.35+up*.1+fw*.75); ken.curl('R',(30,33,36,40),30)
        look_ = soft(t,1.0,1.5); ken.look((c-up*.05)*(1-look_)+(g(nhan) if nhan.keyed else place(.5,.9,1.15))*look_,.8,.45); ken.face(.45+.55*look_+.3*L,.03+.30*L*(.65+.35*math.sin(t*27)),brows=.15+.25*look_,squint=.25+.4*L,blink=lids(t,1.12,2.75)).write(f)
        pl, pr = hl, hr; taken = soft(t,3.12,3.30)
        nhan.rest().play('f_sit_chair_idle_relaxed_01',6+t); nhan.lean(forward=8+3*give-2*L+1.*shake,side=2+.8*math.sin(t*1.3)); nhan.sit(nhan.where[2]+.42); lap = np.array(place(.55,.72,.78)); m = lap*(1-give)+np.array(place(.24,.46,.89))*give; has = soft(t,3.34,3.9); m = m*(1-has)+np.array(place(.42,.62,.90))*has
        nhan.reach('R',m-s*.05+b*-.03,elbow=-s*.5-up,hand=-s*.15+b*.75+up*.45,palm=s*.3+up*.9); nhan.reach('L',np.array(place(.62,.72,.80))+up*.05*give,elbow=s*.6-up,hand=-s*.35+b*.75+up*.35,palm=-s); [nhan.curl(q,(24,27,30,34),18) for q in 'LR']; nhan.look((c-up*.05)*(1-give)+g(ken)*give if t > .1 else c,.7,.6,roll=8); nhan.face(.95+.45*give,.02+.12*L,brows=.25+.15*snap*(1-give),blink=lids(t,.85,2.95)).write(f)
        q2 = grip(nhan,'R')*.6+np.array(nhan.spot('R Finger01'))*.4; pl = pl*(1-taken)+(q2+up*.018)*taken; rot = lambda e: upright(up*math.cos(math.radians(e))+way*math.sin(math.radians(e)),way); turned(one,f,pr+up*.012,rot(tilt)); turned(two,f,pl+up*.012,rot(-tilt)); bits(f,(pl+pr)/2,.74); more(f,pl-way*.03,2.08)
        vac.rest().play('m_idle_neutral_06',3+7+t).ground(vac.where[2]); h = np.array(place(1.12,1.74,1.16)); vac.reach('L',h,elbow=s*.7+b*.5-up*.8,hand=-s*.9+up*.35,palm=fw); vac.fist('L',1.); vac.look(place(-14,30,2.6),.8,.3).write(f); h = np.array(vac.spot('L Finger2'))+fw*.030+s*.030; key(gun,f,location=(h-up*.40).tolist(),rotation_euler=(0,-math.pi/2,math.radians(face(90)))); lay(f,h+up*.13,np.array(place(-.95,.12))-np.array(place(0,0)))
        k = ease(t/4); camera(f,np.array(place(.80-.12*k,-1.42+.10*k,1.30-.02*k))+sway(t,.003,1.),place(.13,.92,1.10),head(ken) if t < 2.2 else mean_of(head(ken),head(nhan)))
    pose(1); return dict(pose=pose,seconds=4,look=dawn_look(cam,R.az))
@shot
def vac(players=1):
    """The tall one reads the wind: first the ribbon is sharp, then his eyes."""
    R = roof(1,(-.12,2.70,1.66),(1.42,1.98,1.69),58,1.8,('vac',)); place, face, cam, vac, head, s, fw = (getattr(R,k) for k in 'place face cam vac head s fw'.split()); b = -fw; up = np.array([0,0,1.]); gun, set_ = rifle(); lay = ribbon(.50,.034); lamp(place(-1.5,.6,2.2),14,1.2,(.62,.74,1.),to=place(1.4,1.95,1.6))
    def pose(f):
        t = f/24; lift = soft(t,-.3,.55)*.06; e = soft(t,1.25,2.0); vac.rest().play('m_idle_neutral_06',3+11+t).ground(vac.where[2]); vac.lean(forward=2+.8*math.sin(t*1.5),twist=8)
        h = np.array(place(.98,2.38,1.42+lift+.004*math.sin(t*1.9))); vac.reach('L',h,elbow=s*.3-up*1.+b*.2,hand=-s*.75+fw*.4+up*.25,palm=fw*.5+up*.2+s*.3); vac.fist('L',.95); vac.reach('R',np.array(place(1.02,2.30,1.0+lift)),elbow=-fw*.6-up*.7,hand=-s*.9+fw*.2-up*.2,palm=fw*.6+up*.4); vac.fist('R',.9)
        vac.look(np.array(place(.55,2.45,1.62))*(1-e)+np.array(place(-14,24,3.2))*e,1.,.35); vac.face(.10+.10*e,0,squint=.55+.45*e,brows=-.1,blink=lids(t,.62,1.55)).write(f); h = grip(vac,'L')+vac.Q@vac.palm('L')*.028; set_(f,h,up+s*.10+b*.04,s,.17); tie = h+up*.09; lay(f,tie,np.array(place(-.42,-.85))-np.array(place(0,0)),.22)
        k = ease(t/3); w = np.array(place(-.12+.04*k,2.70-.05*k,1.66))+sway(t,.0025,4.); camera(f,w,place(1.40,1.96,1.685),tie*(1-e)+np.array(head(vac))*e)
    pose(1); return dict(pose=pose,seconds=3,look=dawn_look(cam,R.az))
def uncapped(a):
    """The cap of one who plays, cut off his figure as a thing of its own, told about the middle of his head; → an empty that bears it."""
    import bmesh
    o = next(o for o in a.skin if any(' worn' in m.name for m in o.data.materials)); m = o.data = o.data.copy(); q = np.zeros(3*len(m.vertices)); m.attributes['rest'].data.foreach_get('vector',q); q = q.reshape(-1,3); w = next(k for k,x in enumerate(m.materials) if ' worn' in x.name); on = q[:,2] > a.eyes[2]-.02; mid = np.array([0,a.eyes[1]+.095,a.eyes[2]+.05]); e = link(bpy.data.objects.new('cap',None)); c = m.copy()
    for d,want in ((m,False),(c,True)):
        g = bmesh.new(); g.from_mesh(d); g.verts.ensure_lookup_table(); bmesh.ops.delete(g,geom=[f for f in g.faces if (f.material_index == w and all(on[v.index] for v in f.verts)) != want],context='FACES')
        if want:
            for v in g.verts: v.co = Vector(q[v.index]-mid)
        g.to_mesh(d); g.free()
    k = link(bpy.data.objects.new('cap',c)); k.parent = e; e['mid'] = mid.tolist(); return e
def capped(e, a, f, extra=np.eye(3), off=(0,0,0)):
    """The cap where his head bears it; `extra`: how else it is turned, as at rest."""
    k = a.at_['Head']; D = a.Q@a.R[k]@a.R0[k].T; mid = np.array(e['mid']); e.scale = (a.size,)*3; turned(e,f,a.world(a.P[k]+a.R[k]@a.R0[k].T@(mid-a.P0[k]+np.array(off))),Matrix((D@extra).tolist()).to_quaternion())
@shot
def mu(players=1):
    """The old man's gloves set a pupil's cap straight. Of him himself no more than that."""
    R = roof(1,(-2.32,-1.55,1.78),(-2.6,.1,1.66),66,2.0,()); place, face, cam, head, s, fw = (getattr(R,k) for k in 'place face cam head s fw'.split()); b = -fw; up = np.array([0,0,1.]); me = Actor('toi0-q',place(-2.6,-.10,.04),face(0),1.); old = Actor('khoi',place(-2.725,.50,.04),face(180),1.02); cap = uncapped(me); lamp(place(-4.4,-1.6,2.3),16,1.4,(.62,.74,1.),to=place(-2.6,0,1.6))
    def pose(f):
        t = f/24; come = soft(t,-.6,.75); down = soft(t,2.55,3.25); off = 1-soft(t,1.30,2.14); pat = math.exp(-((t-2.16)/.07)**2)
        me.rest().play('m_idle_neutral_03',4+t).ground(me.where[2]); me.lean(forward=.6*math.sin(t*1.5)-1.5*down); me.look(place(-2.62,9,1.62+.8*down),.9,.2); me.write(f)
        about_ = about(Y_,-9*off)@about(Z_,13*off)@about(X_,-4*off); capped(cap,me,f,about_,(0,0,.010*off)); k = me.at_['Head']; at_rest = lambda p: me.world(me.P[k]+me.R[k]@me.R0[k].T@(np.array(cap['mid'])-me.P0[k]+about_@np.array(p)))
        old.rest().play('m_idle_neutral_03',9+t).ground(old.where[2]); old.lean(forward=3+1.5*come); old.look(np.array(head(me))+up*.04,.8,.3); sh = [np.array(me.spot(f'{q} UpperArm'))+up*.055+fw*.02+s*g_*.045 for q,g_ in (('R',-1),('L',1))]
        for q,x,shoulder in (('L',-1,sh[0]),('R',1,sh[1])):   # his left hand is at the pupil's right
            side = at_rest((x*.098,-.030,-.030)); low = np.array(place(-2.62-x*-.20,.32,1.15)); p = low*(1-come)+side*come; p = p*(1-down)+(shoulder if q == 'L' else np.array(place(-2.28,.42,.95)))*down+up*.05*math.sin(math.pi*down); ahead = b*.72+up*.62*(1-down)-up*.22*down; old.reach(q,p-ahead*.115+s*x*.030*(1-down)+up*.03*down+up*.012*pat,elbow=s*x*.9-up*.6,hand=ahead,palm=-s*x*(1-down)-up*down); old.curl(q,[a_*(1-.55*down) for a_ in (20,24,28,33)],24)
        old.face(.12+.25*soft(t,2.2,3.0),0,blink=lids(t,1.1,3.6)).write(f)
        camera(f,np.array(place(-2.32-.03*t/5,-1.55,1.78))+sway(t,.0022,6.),place(-2.6,.1,1.655),np.array(head(me,(0,.10,.07))))
    pose(1); return dict(pose=pose,seconds=5,look=dawn_look(cam,R.az))
X_, Y_, Z_ = np.eye(3)
