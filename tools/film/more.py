"""The other shots of the opening, on the sets of shots.py or on their own; told in the same way.
The times of what is heard in them (a crust that breaks, a cup put down) are those of the cue sheet."""
import shots
from shots import *
from shots import shot, key, camera, sway, lids, on_screen
X_, Y_, Z_ = np.eye(3)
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
        nhan.reach('R',m-s*.05+b*-.03,elbow=(-s*.5-up)*(1-has)+(-s*.7-up*.5+fw*.7)*has,hand=-s*.15+b*.75+up*.45,palm=s*.3+up*.9); nhan.reach('L',np.array(place(.62,.72,.80))+up*.05*give,elbow=s*.6-up,hand=-s*.35+b*.75+up*.35,palm=-s); [nhan.curl(q,(24,27,30,34),18) for q in 'LR']; nhan.look((c-up*.05)*(1-give)+g(ken)*give if t > .1 else c,.7,.6,roll=8); nhan.face(1.0+.5*give,.0+.10*L,brows=.10+.12*snap*(1-give),blink=lids(t,.85,2.95)).write(f)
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
    top_ = lambda o: sum(' worn' in o.data.materials[p.material_index].name for p in o.data.polygons); o = max(a.skin,key=top_); m = o.data = o.data.copy(); q = np.zeros(3*len(m.vertices)); m.attributes['rest'].data.foreach_get('vector',q); q = q.reshape(-1,3); w = next(k for k,x in enumerate(m.materials) if ' worn' in x.name); on = q[:,2] > a.eyes[2]-.02; mid = np.array([0,a.eyes[1]+.095,a.eyes[2]+.05]); e = link(bpy.data.objects.new('cap',None)); c = m.copy()
    for d,want in ((m,False),(c,True)):
        g = bmesh.new(); g.from_mesh(d); g.verts.ensure_lookup_table(); bmesh.ops.delete(g,geom=[f for f in g.faces if (f.material_index == w and all(on[v.index] for v in f.verts)) != want],context='FACES')
        if want:
            own = g.verts.layers.float_vector['rest']
            for v in g.verts: v.co = v[own]-Vector(mid)
        g.to_mesh(d); g.free()
    k = link(bpy.data.objects.new('cap',c)); k.parent = e; e['mid'] = mid.tolist(); return e
def capped(e, a, f, extra=np.eye(3), off=(0,0,0)):
    """The cap where his head bears it; `extra`: how else it is turned, as at rest."""
    k = a.at_['Head']; D = a.Q@a.R[k]@a.R0[k].T; mid = np.array(e['mid']); e.scale = (a.size,)*3; turned(e,f,a.world(a.P[k]+a.R[k]@a.R0[k].T@(mid-a.P0[k]+np.array(off))),Matrix((D@extra).tolist()).to_quaternion())
@shot
def mu(players=1):
    """The old man's gloves set a pupil's cap straight. Of him himself no more than that."""
    R = roof(1,(-2.32,-1.55,1.78),(-2.6,.1,1.66),66,2.0,()); place, face, cam, head, s, fw = (getattr(R,k) for k in 'place face cam head s fw'.split()); b = -fw; up = np.array([0,0,1.]); me = Actor('toi0-q',place(-2.6,-.10,.04),face(0),1.); old = Actor('khoi',place(-2.725,.50,.04),face(180),1.02); cap = uncapped(me); [setattr(pick(m_.node_tree.nodes,'BSDF_PRINCIPLED').inputs[n_],'default_value',v_) for o_ in old.skin for m_ in o_.data.materials if ' body' in m_.name for n_,v_ in (('Specular IOR Level',.22),('Coat Weight',0.))]; lamp(place(-4.4,-1.6,2.3),16,1.4,(.62,.74,1.),to=place(-2.6,0,1.6))
    def pose(f):
        t = f/24; come = soft(t,-.6,.75); down = soft(t,2.55,3.25); off = 1-soft(t,1.30,2.14); pat = math.exp(-((t-2.16)/.07)**2)
        me.rest().play('m_idle_neutral_03',4+t).ground(me.where[2]); me.lean(forward=.6*math.sin(t*1.5)-1.5*down); me.look(place(-2.62,9,1.62+.8*down),.9,.2); me.write(f)
        about_ = about(Y_,-9*off)@about(Z_,13*off)@about(X_,-4*off); capped(cap,me,f,about_,(0,0,.010*off)); k = me.at_['Head']; at_rest = lambda p: me.world(me.P[k]+me.R[k]@me.R0[k].T@(np.array(cap['mid'])-me.P0[k]+about_@np.array(p)))
        old.rest().play('m_idle_neutral_03',9+t).ground(old.where[2]); old.lean(forward=3+1.5*come); old.look(np.array(head(me))+up*.04,.8,.3); sh = [np.array(me.spot(f'{q} UpperArm'))+up*.055+fw*.02+s*g_*.045 for q,g_ in (('R',-1),('L',1))]
        for q,x,shoulder in (('L',-1,sh[0]),('R',1,sh[1])):   # his left hand is at the pupil's right
            side = at_rest((x*.098,-.030,-.030)); low = np.array(place(-2.62-x*-.20,.32,1.15)); p = low*(1-come)+side*come; p = p*(1-down)+(shoulder if q == 'L' else np.array(place(-2.28,.42,.95)))*down+up*.05*math.sin(math.pi*down); ahead = b*.72+up*.62*(1-down)-up*.22*down; old.reach(q,p-ahead*.115+s*x*.030*(1-down)+up*.03*down+up*.012*pat,elbow=s*x*.9-up*.6*(1-down)+fw*(.7*down if q == 'R' else 0),hand=ahead,palm=-s*x*(1-down)-up*down); old.curl(q,[a_*(1-.55*down) for a_ in (20,24,28,33)],24)
        old.face(.12+.25*soft(t,2.2,3.0),0,blink=lids(t,1.1,3.6)).write(f)
        camera(f,np.array(place(-2.32-.03*t/5,-1.55,1.78))+sway(t,.0022,6.),place(-2.6,.1,1.655),np.array(head(me,(0,.10,.07))))
    pose(1); return dict(pose=pose,seconds=5,look=dawn_look(cam,R.az))

# ---- 9, 10: the seven, and her smile ----------------------------------------------------------------
def drawn(lines, when, wide, mat_color, z=.0006, name='lead'):
    """Strokes that come as they are drawn; `lines`: each a row of points on the ground of the set, `when`: from when till when each."""
    V, T, W, U, L = [], [], [], [], []
    for p,(a,b) in zip(lines,when):
        p = np.array(p,float); d = np.gradient(p,axis=0); d = d/np.maximum(1e-9,np.linalg.norm(d,axis=1))[:,None]; s = np.stack([-d[:,1],d[:,0]],1); n0 = len(V); u = np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; u = u/u[-1]
        for i,(q,r) in enumerate(zip(p,s)):
            w = wide*(.80+.20*math.sin(i*.7)); [(V.append((q[0]+r[0]*w*k,q[1]+r[1]*w*k,z)),W.append(a+(b-a)*u[i]),U.append(k)) for k in (-.5,.5)]
            if i: j = n0+2*i; T.extend([(j-2,j-1,j+1),(j-2,j+1,j)])
    n = Net(name); n.t.nodes.remove(n.p); w = n.add('Value'); d = w.outputs[0].driver_add('default_value').driver; d.type = 'SCRIPTED'; d.expression = 'frame/24'; g = n.noise(5200.,4.,n.add('TexCoord').outputs['Object'],.7); edge = n.ramp(n.math('ABSOLUTE',n.attr('across').outputs['Fac']),.26,.52,1.,0.); k = n.math('MULTIPLY',n.math('MULTIPLY',n.ramp(g,.30,.52,.62,1.),edge),n.math('LESS_THAN',n.attr('when').outputs['Fac'],w.outputs[0]))
    p = n.add('BsdfPrincipled'); p.inputs['Base Color'].default_value = (*mat_color,1); p.inputs['Roughness'].default_value = .42; t = n.add('BsdfTransparent'); x = n.add('MixShader'); n.put(x.inputs[0],k); n.join(t.outputs[0],x.inputs[1]); n.join(p.outputs[0],x.inputs[2]); n.join(x.outputs[0],n.out.inputs[0])
    return mesh(name,V,T,more={'when':np.array(W,'f4'),'across':np.array(U,'f4')},mat=n.m)
@shot
def bay(players=1):
    """Nothing but a seven being written, and the two bars he always gives it."""
    top = .745; W, H = .20,.14; px = 14000; cam = eye((-.012,-.118,top+.150),(.0,.004,top),64,stop=13); wood = stuff('table','wood_table_001',1.5,(.20,.125,.075,1),bump=.002,keep=.3,coat=.08); box('table',(1.9,.95,.04),(.2,0,.705),wood,bevel=.006); r = random.Random(12); lead = (.105,.105,.115)
    im = sheet(int(W*px),int(H*px),False,(.93,.91,.85),seed=7); h, w = im.shape[:2]; g = np.random.default_rng(3).standard_normal((h,w,1)); g = (g+np.roll(g,1,1)+np.roll(g,2,1)+np.roll(g,1,0))/2; im *= 1+.016*g; rule = int(.0070*px)
    for y in range(rule//2,h,rule): im[y:y+int(.00025*px)] *= np.array([.74,.83,.93])
    size = .0128*px; col = lambda x,y: (int((x+W/2)*px),int((H/2-y)*px)); ink(im,['47   7,72'],size,col(-.040,.0205),r,lead,wide=.00024*px); ink(im,['57   7,7'],size,col(-.040,.0205-.0198),r,lead,wide=.00024*px); ink(im,['37   7,57'],size,col(-.040,.0205+.0198),r,lead,wide=.00024*px); im = np.clip(im,0,1).astype('f4'); page = paper('page',flat('page',im),(0,0,top+.0004),(W,H),0,0.,seed=2,rough=.85)
    # The last figure, as his hand draws it, and when: down on the paper at .2.
    s = size/px; ox, oy = .0222,.0005; at_ = lambda p: (ox+(p[0]+.10*p[1])*s*.95,oy+p[1]*s)
    def bent(p, n=60, sag=.0): t = np.linspace(0,len(p)-1,n); i = np.minimum(t.astype(int),len(p)-2); f_ = (t-i)[:,None]; p = np.array([at_(q) for q in p]); q = p[i]*(1-f_)+p[i+1]*f_; u = np.linspace(0,1,n); q[:,1] += sag*np.sin(math.pi*u); q[:,0] += .00004*np.sin(u*19); return q
    R = [bent([(.05,.93),(.62,.95)],sag=.0003),bent([(.60,.95),(.44,.45),(.27,-.02)],sag=.0),bent([(.17,.60),(.57,.63)],30),bent([(.11,.41),(.51,.45)],30)]; when = [(.20,.48),(.58,1.00),(1.14,1.20),(1.38,1.52)]; drawn(R,when,.00088,(.075,.075,.085),top+.00112)
    ways = [(-1.,(.030,-.010,.010)),(.05,(*R[0][0],.003)),(.20,(*R[0][0],0.)),*[(a+(b-a)*k/6,(*p[int(k/6*(len(p)-1))],0.)) for (a,b),p in zip(when,R) for k in range(7)],(1.66,(*(R[3][-1]+[.004,.001]),.004)),(2.3,(.040,-.014,.014))]
    lift = [(.53,(*((R[0][-1]+R[1][0])/2),.0006)),(1.07,(*((R[1][-1]+R[2][0])/2),.0030)),(1.29,(*((R[2][-1]+R[3][0])/2),.0026))]; ways = sorted(ways+lift); TT, PP = np.array([q[0] for q in ways]), np.array([q[1] for q in ways]); tip = lambda t: np.array([np.interp(t,TT,PP[:,k]) for k in range(3)])+[0,0,top+.0012]
    # The pencil, six-sided, sharpened with a knife.
    paint = hard('pencil paint',(.45,.10,.03,1),.3,.5); raw = stuff('raw wood','wood_table_001',.05,(.62,.40,.20,1),bump=.0002); core = hard('core',(.05,.05,.055,1),.35); pen = link(bpy.data.objects.new('pencil',None))
    for o in (lathe('core',[(0,0),(.00025,.0002),(.0010,.0042)],(0,0,0),core,18),lathe('cone',[(.0010,.0041),(.0034,.0190)],(0,0,0),raw,18),lathe('stem',[(.0034,.0188),(.0037,.0200),(.0037,.150),(0,.150)],(0,0,0),paint,6)): o.parent = pen
    v = Actor('lam',(.13,-.60,0),186,1.); lamp((.7,.5,1.5),9,.35,(1.,.70,.42),to=(0,0,top)); lamp((-.9,.2,1.6),5,1.0,(.55,.70,1.),to=(0,0,top)); sun(38,24,2.2,(1.,.62,.32),1.0); sky('qwantani_sunrise_puresky',bright=.10); axis = np.array([.42,-.50,.76]); axis = axis/np.linalg.norm(axis); q0 = upright(axis,(1,0,0))
    def pose(f):
        t = f/24; p = tip(t); turned(pen,f,p,q0); v.rest().play('m_sit_table_idle_relaxed_01',3+t); v.sit(.46); v.lean(forward=16); v.look((.02,0,top),.9,.3)
        held = p+axis*.034; w = held+np.array([.030,-.082,.012]); hand_ = np.array([-.42,.80,-.38]); pal = np.array([-.62,-.05,-.75]); v.reach('R',w,elbow=(1.,-.2,-.5),hand=hand_,palm=pal); v.curl('R',(30,38,46,52),30); m = (np.array(v.spot('R Finger12'))+np.array(v.spot('R Finger02')))/2; v.reach('R',w+(held-m)*[1,1,.6],elbow=(1.,-.2,-.5),hand=hand_,palm=pal); v.curl('R',(30,38,46,52),30); v.write(f)
        k = t/2; camera(f,np.array([-.012+.004*k,-.118+.003*k,top+.150-.004*k])+sway(t,.0004,2.),(.004,.004,top),(ox+.004,oy+.006,top))
    pose(1); return dict(pose=pose,seconds=2,look=dict(ev=.15,bloom=.10))
@shot
def cuoi(players=1):
    """She laughs in the middle of her answer. For three seconds nothing is wrong in the world."""
    S = studio((-.62,-1.42,1.24),(.05,0,1.155),85,1.8); v = S.v; e = S.e; lamp((-.9,-1.2,1.5),1.6,.8,(.62,.74,1.),to=(0,0,1.15))
    aim = []
    def pose(f):
        t = f/24; say = saying('thu',t-.35); L = ease((t-.10)/.35)*(1-.75*ease((t-.75)/.5)); peak = ease((t-1.25)/1.25)*(1-.2*ease((t-2.55)/.5)); shy = ease((t-.85)/.6)*(1-ease((t-1.35)/1.0)); air_ = ease((t-.02)/.25)*(1-ease((t-.33)/.3))
        v.rest().play('f_sit_table_idle_relaxed_01',3.6+.45*t); v.lean(forward=6-3*L-2*air_+1.2*math.sin(t*1.6)-3.5*peak,side=-1-2.5*peak,twist=-4-3*peak); v.sit(.47); v.look(np.array([.10,-.62,1.03])*(1-peak)*(1-shy)+np.array([.18,-.55,.90])*shy+np.array([-.75,-1.3,1.20])*peak,.9,.5,roll=3+6*peak); S.headset(t,.25*peak)
        v.face(.60+.40*L+1.5*peak,.04+.05*air_+.50*say+.20*peak,blink=lids(t,1.12,2.62),brows=.15+.30*L+.20*peak,squint=.35*peak,round=.8*say*shaping(t+.7)*(1-.6*peak)).write(f); drifting(S.mote,f)
        aim[:] = aim or (np.array(v.spot('Head',e))+[-.075,0,-.022]).tolist(); k = ease(t/3); camera(f,np.array([-.62+.04*k,-1.42+.05*k,1.24-.01*k])+sway(t,.0018,5.),np.array(aim)+[.01*k,0,0],v.spot('Head',e))
    pose(24); return dict(pose=pose,seconds=3,look=dict(ev=.35,bloom=.14))
# ---- 15b: he listens -------------------------------------------------------------------------------------
@shot
def nghe(players=1):
    """His ear to the wood. Nothing. He listens on; one stroke of chalk by the number, and he goes."""
    X, Y = DOOR; D = doorstep((X-1.20,Y-1.62,2.02),(X+.02,Y+.05,2.0),52,2.4); v = D.v; z = D.z+.16; v.where = np.array([X-.29,Y+.02,z]); e = np.array(v.eyes)-v.P0[v.at_['Head']]; white = D.white
    for o in list(D.stick.children):
        if o.type == 'CURVE': bpy.data.objects.remove(o)
    cord = link(bpy.data.objects.new('hanging',None)); c = tube('cord',[(0,0,0),(.004,.002,-.10),(-.01,.02,-.30),(-.03,.05,-.60)],.0011,D.cord); c.parent = cord; mark = np.array([X+.0765,Y-.150,D.z+2.005]); tall = .115
    s = drawn([[(0,-tall*k/40) for k in range(41)]],[(3.98,4.17)],.0125,(.80,.79,.74),0,'chalk'); s.rotation_euler = (math.pi/2,0,-math.pi/2); s.location = mark; s.location.x -= .0012
    def pose(f):
        t = f/24; near = ease((t-.05)/.75); gone = ease((t-4.18)/.55); take = ease((t-2.85)/.65); write = ease((t-3.30)/.58); low = ease((t-4.17)/.50); poised = write*(1-low); bow = near*(1-.55*write)*(1-gone); still = 1-.65*there(t,.9,1.2,2.6,2.9)
        def body(lean_, t=t, bow=bow, write=write, gone=gone, low=low): v.rest().play('m_idle_neutral_06',12+t); v.ground(z); v.lean(forward=lean_+.5*still*math.sin(t*1.7),side=2*bow,twist=8*write*(1-low)-14*gone); v.look(np.array([X+.2-.9*bow,Y+.25+2.2*bow,z+1.52-.02*bow])*(1-write)+np.array([X+.09,Y-.12,D.z+1.97])*write*(1-gone)+np.array([X-3.,Y+4,z+1.4])*write*gone,.95,.3,roll=4*bow,level=.8-1.5*max(bow,gone))
        if not hasattr(pose,'full'):   # how far he must lean until his ear is at the wood: the same for every picture
            lo, hi = 2.,34.
            for _ in range(12):
                m = (lo+hi)/2; body(m,2.,1.,0.,0.,0.)
                if v.spot('Head',e+[-.078,.095,-.030])[0] > X+.090: hi = m
                else: lo = m
            pose.full = lo; print('LEAN',round(lo,1))
        body(2+(pose.full-2)*bow); v.reach('L',(X+.060-.25*gone,Y+.34,z+1.30-.5*gone),elbow=(-.4,.9,-.7),hand=(.35*(1-gone),-.15,.9-1.8*gone),palm=(1.,0,-.1)); v.curl('L',(10,12,14,18),6)
        belt = np.array(v.spot('Pelvis',(-.20,-.09,.03))); ny = mark+np.array([-.012,0,-tall*min(1,max(0,(t-3.98)/.19))]); hang_ = np.array(v.spot('R Hand')); tip = belt*(1-write)+ny*write+np.array([-.10,-.10,0])*math.sin(math.pi*write); tip = tip*(1-low)+np.array([X-.12,Y-.44,z+1.05])*low; way = np.array([.55,-.10,.62]); way = way/np.linalg.norm(way)
        dir_ = np.array([.72,-.10,.42])*write+np.array([.2,.1,-.7])*(1-write); dir_ = dir_/np.linalg.norm(dir_)
        if take > 0:
            hold_ = lambda w: (v.reach('R',w,much=min(1.,take*2),elbow=np.array([-.3,-1.,-.7])*poised+np.array([-.5,-1.,.0])*(1-poised),hand=np.array([.72,.05,.62])*write+np.array([.25,.1,-.95])*(1-write),palm=(.55,.55,-.5)),v.curl('R',(34,42,48,52),28)); w = tip-dir_*.15; near_ = lambda: mean_of(v.spot('R Finger12'),v.spot('R Finger02'))
            for _ in range(3): hold_(w); m = near_(); w = w+(tip-dir_*.040-m)
            hold_(hang_*(1-take)+w*take)
        if take > .95: q = near_(); turned(D.stick,f,q+dir_*.040,upright(dir_,(0,1,0))); key(cord,f,location=(q-dir_*.02).tolist())
        else: D.hang(f,t); key(cord,f,location=(belt+[0,0,-3.]).tolist())
        v.write(f); D.fly(f); D.sling(f,(.10,.17,.0)); k = t/4.5; camera(f,np.array([X-1.20+.05*k,Y-1.62+.05*k,2.02])+sway(t,.003,6.),(X-.06,Y+.02,1.985),np.array(v.spot('Head'))*(1-write)+mark*write)
    pose(1); return dict(pose=pose,seconds=4.5,look=D.look())
# ---- 5: the farewell -----------------------------------------------------------------------------------
def rain(lo, hi, count, free=lambda x, y: False, fast=7.2, long=.24, wide=.0011, seed=6, slant=.05, strength=.34):
    """Drops as streaks in a box of air; none where `free(x, y)` says so. → to be moved picture by picture."""
    r = random.Random(seed); V, T = [], []; tall = hi[2]-lo[2]; n = 0; cam = bpy.context.scene.camera.location
    while n < count:
        x, y = r.uniform(lo[0],hi[0]), r.uniform(lo[1],hi[1])
        if free(x,y): n += 1; continue
        z = r.uniform(0,tall); d = Vector((x-cam.x,y-cam.y,0)); q = Vector((-d.y,d.x,0)).normalized()*wide*r.uniform(.6,1.4)*(1+.10*d.length)/2; l = long*r.uniform(.6,1.3); k = len(V); n += 1; s = slant*l
        V += [(x-q.x,y-q.y,z),(x+q.x,y+q.y,z),(x+q.x+s,y+q.y,z+l),(x-q.x+s,y-q.y,z+l)]; T += [(k,k+1,k+2),(k,k+2,k+3)]
    m = Net('rain'); m.t.nodes.remove(m.p); a, b, x = m.add('BsdfTransparent'), m.add('BsdfTranslucent'), m.add('MixShader'); b.inputs[0].default_value = (.85,.90,1.,1); x.inputs[0].default_value = strength; m.join(a.outputs[0],x.inputs[1]); m.join(b.outputs[0],x.inputs[2]); m.join(x.outputs[0],m.out.inputs[0]); O = []
    for k in (0,1): o = mesh('rain',V,T,mat=m.m) if not k else link(bpy.data.objects.new('rain',O[0].data)); o.visible_shadow = False; o.cycles.use_motion_blur = False; O.append(o)
    def fall(f):
        d = (fast*(f/24+3))%tall
        for k,o in enumerate(O): key(o,f,location=(-slant*d,0,lo[2]+k*tall-d))
    return fall
def splashes(points, seed=2, size=.022):
    """Where drops strike: a small crown of water, there for two pictures, then again elsewhen."""
    r = random.Random(seed); V, T, P, U = [], [], [], []
    for x,y,z in points:
        h = size*r.uniform(.6,1.3); p = r.random()
        for a in (r.uniform(0,3),r.uniform(0,3)+1.5): k = len(V); c, s = math.cos(a)*h, math.sin(a)*h; V += [(x-c,y-s,z),(x+c,y+s,z),(x+c,y+s,z+h),(x-c,y-s,z+h)]; T += [(k,k+1,k+2),(k,k+2,k+3)]; P += [p]*4; U += [(0,0),(1,0),(1,1),(0,1)]
    n = Net('splash'); n.t.nodes.remove(n.p); w = n.add('Value'); d = w.outputs[0].driver_add('default_value').driver; d.type = 'SCRIPTED'; d.expression = 'frame/24'; u = n.math('FRACT',n.math('ADD',n.math('MULTIPLY',w.outputs[0],1.9),n.attr('when').outputs['Fac'])); s = n.add('SeparateXYZ'); n.join(n.add('TexCoord').outputs['UV'],s.inputs[0]); x = n.math('ABSOLUTE',n.math('SUBTRACT',s.outputs[0],.5)); g = n.math('MULTIPLY',u,5.5); arch = n.math('ABSOLUTE',n.math('SUBTRACT',n.math('SUBTRACT',s.outputs[1],n.math('MULTIPLY',n.math('MULTIPLY',x,x),2.2)),n.math('MULTIPLY',g,.4))); k = n.math('MULTIPLY',n.math('MULTIPLY',n.ramp(arch,.02,.16,1.,0.),n.math('LESS_THAN',g,1.)),.5)
    a, b, m = n.add('BsdfTransparent'), n.add('BsdfTranslucent'), n.add('MixShader'); n.put(m.inputs[0],k); n.join(a.outputs[0],m.inputs[1]); n.join(b.outputs[0],m.inputs[2]); n.join(m.outputs[0],n.out.inputs[0]); o = mesh('splash',V,T,uv=U,more={'when':np.array(P,'f4')},mat=n.m); o.visible_shadow = False; o.cycles.use_motion_blur = False; return o
def draped(wide, deep, high, where, turn, mat, seed=3):
    """A table under a cloth that hangs to the ground in folds."""
    n = 160; q = np.linspace(0,1,n,endpoint=False); per = []
    for u in q: s = u*2*(wide+deep); per.append((-wide/2+s,-deep/2) if s < wide else (wide/2,-deep/2+s-wide) if s < wide+deep else (wide/2-(s-wide-deep),deep/2) if s < 2*wide+deep else (-wide/2,deep/2-(s-2*wide-deep)))
    per = np.array(per); out = per/np.linalg.norm(per/[wide,deep],axis=1)[:,None]/np.array([wide,deep]); out = out/np.linalg.norm(out,axis=1)[:,None]; r = random.Random(seed); w = np.array([math.sin(38*u+3*math.sin(9*u))+.5*math.sin(71*u+1) for u in q*2*math.pi/2]); V, T = [(0,0,high+.004)], []; rows = [(0.,.0,.0),(.004,.006,.0),(.03,.014,.15),(.15,.030,.5),(.45,.050,.9),(1.,.075,1.)]
    for d,o_,k in rows:
        for i in range(n): p = per[i]+out[i]*(o_+.022*k*w[i]); V.append((p[0],p[1],high+.004-d*high))
    for i in range(n): T.append((0,1+i,1+(i+1)%n))
    for j in range(len(rows)-1):
        for i in range(n): a, b = 1+j*n+i, 1+j*n+(i+1)%n; T += [(a,a+n,b+n),(a,b+n,b)]
    o = mesh('cloth',V,T,mat=mat); o.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); e = o.modifiers.new('e','EDGE_SPLIT'); e.split_angle = math.radians(50); o.location = where; o.rotation_euler = (0,0,math.radians(turn)); return o
def umbrella(r=.64, high=.20, ribs=8):
    """Open and black; → an empty at its hub, its rod hanging down along -z."""
    e = link(bpy.data.objects.new('umbrella',None)); n = Net('umbrella'); c = (.012,.012,.015,1); n.tell(color=c,rough=.55,coat=.25); d = n.add('BsdfTranslucent'); d.inputs[0].default_value = (.05,.05,.06,1); x = n.add('MixShader'); x.inputs[0].default_value = .25; n.join(n.p.outputs[0],x.inputs[1]); n.join(d.outputs[0],x.inputs[2]); n.join(x.outputs[0],n.out.inputs[0]); V, T = [(0,0,0)], []; m = 8
    for j in range(1,11):
        u = j/10
        for i in range(ribs*m): a = 2*math.pi*i/(ribs*m); f = (i%m)/m; sag = math.sin(math.pi*f); q = r*u*(1-.10*sag*u); V.append((q*math.cos(a),q*math.sin(a),-high*u**1.9-.020*sag*u))
    N = ribs*m
    for i in range(N): T.append((0,1+i,1+(i+1)%N))
    for j in range(9):
        for i in range(N): a, b = 1+j*N+i, 1+j*N+(i+1)%N; T += [(a,a+N,b+N),(a,b+N,b)]
    o = mesh('umbrella',V,T,mat=n.m); o.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); o.parent = e; steel = metal('rib',(.35,.35,.36,1),.35); wood = hard('crook',(.10,.045,.02,1),.35,.4)
    for i in range(ribs):
        a = 2*math.pi*i/ribs; c, s = math.cos(a), math.sin(a); o = tube('rib',[(r*u*c,r*u*s,-high*u**1.9-.004) for u in np.linspace(0,1,7)],.0016,steel); o.parent = e; o = tube('strut',[(0,0,-.30),(r*.5*c,r*.5*s,-high*.5**1.9-.006)],.0014,steel,smooth=False); o.parent = e
    o = tube('rod',[(0,0,.05),(0,0,-.70)],.0055,steel,smooth=False); o.parent = e; o = tube('crook',[(0,0,-.66),(0,0,-.80),(0,.0,-.84),(.0,.02,-.875),(0,.06,-.875),(0,.075,-.84)],.011,wood); o.parent = e; return e
SQUAD.add('tang')
@shot
def tang(players=1):
    """Rain on the same roof. A candle, a folded cloth, a cap without its owner; his pupils bareheaded before it."""
    R = roof(players,(.18,.35,1.20),(.20,1.6,.98),35,2.2,(),dawn=False,wet=True,gather=False); place, face, cam, s, fw, z = (getattr(R,k) for k in 'place face cam s fw z'.split()); b = -fw; up = np.array([0,0,1.]); top = z+.80; sky('kloppenheim_07_puresky',sun=60,bright=.20,tint=(.72,.88,1.12))
    lamp(place(-3.5,5.5,4.5),260,4.,(.60,.74,1.),to=place(0,1.2,1.0)); lamp(place(1.5,-3.6,3.5),36,3.,(.62,.74,1.),to=place(0,.6,1.0))
    dark = stuff('mourning','rough_linen',.6,(.018,.018,.022,1),bump=.001,keep=.2); wool = stuff('green cloth','rough_linen',.5,(.045,.070,.038,1),bump=.0012,keep=.3); draped(.98,.56,.76,place(.20,1.62,z),face(0),dark)
    for k in range(3): box('folded',(.40-.006*k,.28-.004*k,.022),place(.34,1.62,z+.765+.021*k),wool,face(0)+[0,1.,-.7][k],bevel=.009)
    cap = lathe('beret',[(0,-.004),(.092,-.004),(.099,.006),(.100,.018),(.128,.034),(.136,.046),(.120,.060),(.070,.070),(0,.073)],place(.35,1.61,z+.832),stuff('navy','knitted_fleece',.25,(.012,.015,.030,1),bump=.0008,keep=.2),64); cap.scale = (1.,1.12,.82); cap.rotation_euler = (.05,-.07,math.radians(face(20)))
    x_, y_ = .02,1.50; foot = place(x_,y_,z+.766); thing('brass_candleholders',foot,face(10),only=lambda n: n == ONE) if ONE else lathe('stick',[(0,0),(.058,0),(.060,.006),(.030,.014),(.010,.026),(.008,.060),(.014,.072),(.022,.078),(.022,.086),(0,.086)],foot,metal('brass',(.62,.42,.16,1),.32),48); wax = Net('wax'); wax.tell(color=(.80,.74,.60,1),rough=.45,sub=.4,glow=(1.,.52,.20,1),bright=.10); lathe('candle',[(0,0),(.0118,0),(.0116,.13),(.0095,.136),(.004,.133),(0,.133)],place(x_,y_,z+.848),wax.m,32); tip = np.array(place(x_,y_,z+.988)); tube('wick',[tip-up*.010,tip+[.001,0,.002]],.0008,hard('wick',(.02,.02,.02,1)))
    fl = Net('flame'); g = fl.add('SeparateXYZ'); fl.join(fl.add('TexCoord').outputs['Object'],g.inputs[0]); h = fl.ramp(g.outputs[2],.0,.034); fl.t.nodes.remove(fl.p); e = fl.add('Emission'); fl.put(e.inputs[0],fl.mix(h,(1.,.32,.06,1),(1.,.66,.26,1))); fl.put(e.inputs[1],fl.fmix(h,6.,34.)); fl.join(e.outputs[0],fl.out.inputs[0]); flame = lathe('flame',[(0,0),(.0032,.003),(.0050,.009),(.0046,.018),(.0026,.028),(.0008,.036),(0,.040)],tip.tolist(),fl.m,24); flame.visible_shadow = False; glow = lamp(tip+up*.02,3.2,.02,(1.,.58,.26),kind='POINT')
    ken, nhan = Actor('ken-q',place(-.92,.34,z),face(-14),1.045), Actor('nhan-q',place(-.40,.44,z),face(-10),.93); vac = Actor('vac-q',place(.46,2.34,z),face(176),1.03); me = [Actor(f'toi{k}b-q',place(x,y,z),face(t),[1.,.985,1.01,.99,1.02][k]) for k,(x,y,t) in enumerate([(.80,.22,13),(1.36,-.08,20),(-1.50,.02,-20),(1.84,-.42,24),(-2.02,-.38,-24)][:players])]
    brolly = umbrella(); mid = np.array(place(.20,1.66,z+2.16)); p2 = np.array(place(0,0))[:2]; S2, F2 = s[:2], fw[:2]; rel = lambda x,y: ((np.array([x,y])-p2)@S2,(np.array([x,y])-p2)@F2); free = lambda x,y: (lambda a,b_: math.hypot(a-.24,b_-1.56) < .70 or (abs(a-.15) < .42 and b_ < 1.0))(*rel(x,y)); c = np.array(place(.2,2.2)); fall = rain((c[0]-6.5,c[1]-6.5,c[2]),(c[0]+6.5,c[1]+6.5,c[2]+6.),5200,free,strength=.55); r = random.Random(4)
    splashes([(*place(r.uniform(-4,4),4.6+r.uniform(-.17,.17))[:2],c[2]+.722) for _ in range(260)]+[(*place(r.uniform(-4,4),r.uniform(1.,4.4))[:2],c[2]+.041) for _ in range(420)]); bead = hard('drop',(.75,.80,.85,1),.05); drops = []
    for i in range(8): q = lathe('drop',[(0,-.006),(.0028,-.003),(.0030,0),(.0012,.006),(0,.010)],(0,0,0),bead,12); q.cycles.use_motion_blur = False; drops.append((q,2*math.pi*i/8,r.random(),r.uniform(.55,.95)))
    head = R.head; rest_ = np.array(place(.22,1.58,z+.86))
    def pose(f):
        t = f/24; near = ease((t-2.9)/1.3)
        for k,a in enumerate((ken,nhan,*me)):
            a.rest().play(['m_idle_neutral_03','f_idle_neutral_04','m_idle_neutral_06','m_idle_neutral_03','m_idle_neutral_06','m_idle_neutral_03','m_idle_neutral_06'][k],[3,5,1.5,6,9,12,14][k]+t); a.ground(a.where[2])
            sob = .9*math.sin(t*2.2)*(1+.6*max(0,math.sin(t*5.1))) if k == 1 else 0; a.lean(forward=[4,6,3,4,3,2,4][k]+.6*math.sin(t*1.3+k)+sob+(1.5*near if k == 1 else 0),side=[-3*near,3.5*near,0,0,0,0,0][k]); a.look(rest_+[0,0,-.10*(k%3)-.12],.9,.2,roll=8*near if k == 1 else 0)
            if k:   # hands folded before them
                c = np.array(a.spot('Pelvis')); w = c+np.array(a.Q@np.array([0,-.20,.03])); si = a.Q@np.array([1.,0,0]); ah = a.Q@np.array([0,-1.,0]); a.reach('L',w+si*.055-ah*.0,elbow=si*.9-ah*.3-up*.5,hand=-si*.80-up*.5+ah*.15,palm=-ah); a.reach('R',w-si*.055+ah*.028-up*.01,elbow=-si*.9-ah*.3-up*.5,hand=si*.80-up*.5+ah*.15,palm=-ah); [a.curl(q,(24,26,28,30),12) for q in 'LR']
        # His arm about her.
        sh = np.array(nhan.spot('R UpperArm'))+up*.050+b*.060-s*.105; low = np.array(ken.spot('R Hand')); p = low*(1-near)+sh*near+b*.16*math.sin(math.pi*near); ken.reach('R',p,elbow=b*.8-up*.6+s*.2,hand=(s*.85-up*.15+fw*.15)*near+(-up)*(1-near)+b*.2*math.sin(math.pi*near),palm=(fw*.7-up*.6)*near+s*-.8*(1-near)); ken.curl('R',(10,14,18,22),8)
        for a in (ken,nhan,*me): a.face(0,0,blink=1.).write(f)
        dip = .010*math.sin(t*1.1); vac.rest().play('m_idle_neutral_06',4+t).ground(vac.where[2]); vac.lean(forward=2+.5*math.sin(t*1.4)); grip_ = np.array(place(.30,1.98,z+1.46+dip)); vac.reach('R',grip_+fw*.075-up*.03,elbow=-s*.6-up*.9+fw*.2,hand=b*.75+up*.55,palm=s*.8+b*.2); vac.fist('R',.9); vac.look(rest_-[0,0,.1],.85,.3); vac.face(-.12,0,worry=.4,blink=max(.35,lids(t,1.4,4.5))).write(f); hub = mid+[0,0,dip]; h = grip(vac,'R')*.5+np.array(vac.spot('R Finger01'))*.5; turned(brolly,f,h+(hub-h)/np.linalg.norm(hub-h)*.74,upright(hub-h,fw))
        rod = (hub-h)/np.linalg.norm(hub-h); H = h+rod*.74; M = np.array(upright(rod,fw).to_matrix())
        for q,a,p,lag in drops: u = ((t/lag+p)%1)*lag; key(q,f,location=(H+M@np.array([.635*math.cos(a),.635*math.sin(a),-.205])+up*(-4.9*max(0,u-.12)**2)).tolist())
        fall(f); w = 1+.16*math.sin(t*11.3)+.10*math.sin(t*17.9+1)+.08*math.sin(t*5.1); key(flame,f,scale=(1,1,.75+.32*w),rotation_euler=(.10*math.sin(t*6.3),.12*math.sin(t*4.7+1),0)); key(glow.data,f,energy=3.2*w)
        k = ease(t/6.4); camera(f,np.array(place(.17-.07*k,.42-(3.15+.50*(players-1))*k,1.10+.60*k))+sway(t,.004,3.),place(.18-.06*k,1.6,1.00+.22*k),tip*(1-k)+np.array(place(.1,1.2,1.2))*k)
    def heads(f): q = bpy.context.scene; q.frame_set(f); pose(f); return [on_screen(head(a,(0,.09,.16))) for a in me]
    pose(1); return dict(pose=pose,seconds=6,heads=heads,look=dict(ev=.55,fog=420,most=.88,air=(.20,.235,.27),glow=(.24,.27,.30),to=(.5,.2),wide=1.2,start=14,skyfog=.55,bloom=.20,hot=1.6,cool=(.90,1.0,1.12),sat=.96))
ONE = None
# ---- 16a: in the car ---------------------------------------------------------------------------------------
def tick(a, x, y, size, color=(.10,.10,.12), wide=2.4):
    """A tick drawn onto a sheet with the hand."""
    for p,q in (((0,-.30),(.22,0)),((.22,0),(.75,-.85))):
        for u in np.linspace(0,1,int(size*2)):
            X, Y = x+(p[0]+(q[0]-p[0])*u)*size, y+(p[1]+(q[1]-p[1])*u)*size; g = np.mgrid[int(Y-wide-1):int(Y+wide+2),int(X-wide-1):int(X+wide+2)]; d = np.clip(wide+.5-np.hypot(g[1]-X,g[0]-Y),0,1)[...,None]*.85; b = a[g[0].min():g[0].max()+1,g[1].min():g[1].max()+1,:3]; b[:] = np.minimum(b,b*(1-d)+np.array(color)*d)
@shot
def trongxe(players=1):
    """The car sent for him, seen from the seat behind: the list on his knee, wet panes, the empty avenue; then lights ahead."""
    A = np.array([49.3,-66.,0.]); speed = 7.6; cam = eye(A+[-.05,-.40,1.17],A+[.06,1.2,.97],29,stop=2.4); city(night=.32,wet=.9,less=LESS,dark=.8); ground(wet=1.); sky('qwantani_night_puresky',bright=.012,tint=(.55,.72,1.2)); haze(.004,(24,-75,-.2),(70,45,16),(.80,.90,1.))
    E = link(bpy.data.objects.new('car',None)); had = set(bpy.context.scene.objects); hide = stuff('seat','brown_leather',.5,(.030,.026,.024,1),bump=.0012,keep=.4,rough=.42); trim = hard('trim',(.018,.018,.020,1),.55); lining = stuff('lining','rough_linen',.4,(.060,.056,.050,1),bump=.0008,keep=.3); chrome = metal('chrome',(.6,.6,.62,1),.18)
    def soft_box(name, size, where, mat, r, turn=0., tilt=(0,0)): o = box(name,size,where,mat,turn,r,tilt=tilt); o.modifiers['b'].segments = 6; o.data.polygons.foreach_set('use_smooth',np.ones(6,bool)); return o
    # Two seats before him; the rail between; the panel; wheel; pillars; the roof.
    for x in (-.38,.38):
        soft_box('back',(.50,.15,.62),(x,.62,.50),hide,.065,tilt=(.16,0)); soft_box('rest',(.27,.11,.18),(x,.55,1.17),hide,.05,tilt=(.12,0)); [tube('post',[(x+k*.06,.575,1.08),(x+k*.06,.565,1.21)],.006,chrome) for k in (-1,1)]; soft_box('pad',(.50,.52,.18),(x,.88,.30),hide,.06)
        for k in (-.13,.13): tube('seam',[(x+k,.532,.60),(x+k,.505,.80),(x+k,.478,1.04)],.0022,trim)
    soft_box('panel',(1.46,.42,.26),(0,1.62,.62),trim,.05); soft_box('hood',(.42,.26,.08),(-.38,1.56,.86),trim,.03); soft_box('between',(.20,.7,.22),(0,1.05,.28),trim,.03); box('dials',(.30,.01,.075),(-.38,1.44,.765),glowing('dials',(.35,.75,.62),.35),bevel=0)
    ring = [(-.38+.185*math.cos(a),1.33+.185*math.sin(a)*.42,.86+.185*math.sin(a)*.90) for a in np.linspace(0,2*math.pi,33)]; tube('wheel',ring,.0135,trim); tube('spoke',[(-.55,1.33,.86),(-.38,1.36,.85),(-.21,1.33,.86)],.012,trim)
    for x in (-1,1): tube('pillar',[(x*.70,1.98,.80),(x*.66,1.62,1.16),(x*.58,1.20,1.40)],.036,lining); tube('beam',[(x*.58,1.20,1.40),(x*.60,.3,1.43),(x*.60,-.6,1.40)],.045,lining); soft_box('door',(.07,2.6,.62),(x*.80,.5,.22),hide,.02); tube('post2',[(x*.74,.32,.84),(x*.62,.26,1.42)],.035,lining)
    box('roof',(1.24,1.9,.03),(0,.28,1.43),lining,bevel=.01); tube('front',[(-.58,1.20,1.40),(0,1.24,1.415),(.58,1.20,1.40)],.035,lining); soft_box('mirror',(.24,.03,.065),(0,1.20,1.285),trim,.012); box('glass',(.22,.004,.05),(0,1.182,1.292),metal('mirror',(.8,.8,.82,1),.03),bevel=0); tube('stalk',[(0,1.21,1.34),(0,1.22,1.40)],.008,trim); soft_box('bench',(1.3,.60,.20),(0,-.05,.26),hide,.07); soft_box('bench back',(1.3,.2,.7),(0,-.48,.40),hide,.08)
    # The pane before them, and what the rain left on it.
    def pane(name, P, wet=1.):
        n = Net(name); n.t.nodes.remove(n.p); g = n.add('BsdfGlossy'); g.inputs['Roughness'].default_value = .02; g.inputs[0].default_value = (1,1,1,1); t = n.add('BsdfTransparent'); t.inputs[0].default_value = (.86,.90,.92,1); d = n.add('BsdfTranslucent'); d.inputs[0].default_value = (.7,.8,.9,1); x, y = n.add('MixShader'), n.add('MixShader'); x.inputs[0].default_value = .045; n.join(t.outputs[0],x.inputs[1]); n.join(g.outputs[0],x.inputs[2]); n.put(y.inputs[0],n.math('MULTIPLY',n.ramp(n.noise(7.,4.,n.add('TexCoord').outputs['Object']),.35,.8),.035)); n.join(x.outputs[0],y.inputs[1]); n.join(d.outputs[0],y.inputs[2]); n.join(y.outputs[0],n.out.inputs[0]); o = mesh(name,P,[(0,1,2),(0,2,3)],mat=n.m); o.visible_shadow = False; return o
    W = np.array([(-.70,1.98,.80),(.70,1.98,.80),(.58,1.20,1.40),(-.58,1.20,1.40)]); pane('pane',W); r = random.Random(3); bead = Net('bead'); bead.t.nodes.remove(bead.p); q = bead.add('BsdfRefraction'); q.inputs['IOR'].default_value = 1.33; q.inputs['Roughness'].default_value = .0; bead.join(q.outputs[0],bead.out.inputs[0]); bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1); u_ = bpy.context.object; me = u_.data; me.materials.append(bead.m); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); bpy.data.objects.remove(u_); nor = np.cross(W[1]-W[0],W[3]-W[0]); nor = nor/np.linalg.norm(nor); rq = Vector(nor.tolist()).to_track_quat('Z','Y'); wiper = lambda p: abs(math.hypot(p[0]+.30,(1.98-p[1])/.78*.98)-.52)
    for _ in range(620):
        u, w = r.random(), r.random()**.8; p = (W[0]*(1-u)+W[1]*u)*(1-w)+(W[3]*(1-u)+W[2]*u)*w; swept = min(math.hypot(p[0]+.42,w*.98),math.hypot(p[0]-.16,w*.98)) < .66
        if swept and r.random() < .72: continue
        o = link(bpy.data.objects.new('bead',me)); k = r.uniform(.0012,.0052)*(1. if not swept else .55); o.scale = (k,k*r.uniform(1.,1.5),k*.45); o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rq; o.visible_shadow = False
    # The list on its board, on his knee.
    im = sheet(840,1188,True,(.90,.88,.81),seed=21); r2 = random.Random(9); L = ['08','12','14','16','19','21','24','27']; ink(im,L,68,(150,130),r2,(.06,.06,.12),wide=2.6)
    for k in range(len(L)-1): tick(im,330+r2.uniform(-6,6),130+k*68*1.55-4,64)
    board = link(bpy.data.objects.new('board',None)); b_ = box('board',(.235,.330,.004),(0,0,-.005),stuff('board','wood_table_001',.6,(.16,.095,.05,1),keep=.3),bevel=.001); sh = paper('list',flat('list',im),(0,-.008,.0004),(.210,.297),0,.004,seed=4); clip_ = box('clip',(.10,.028,.010),(0,.148,.001),chrome,bevel=.003)
    for o in (b_,sh,clip_): o.parent = board
    lamp((.16,.40,1.39),1.5,.05,(1.,.74,.46),to=(.13,.56,.8),spread=110); lamp((-.2,1.4,.80),.12,.2,(.5,.9,.75),to=(-.3,.6,1.0)); lamp((0,1.9,1.25),3.2,.9,(.50,.66,1.),to=(0,.4,.9)); lamp((-.55,-.3,1.3),.8,.4,(.50,.66,1.),to=(.3,.5,.9))
    for o in set(bpy.context.scene.objects)-had-{E,board}:
        if o.parent is None: o.parent = E
    drv, he = Actor('d08',A+[-.38,.86,0],180,.97), Actor('toi0-q',A+[.42,.02,0],176,1.); front = []
    for x,y,t,n_,k in ((41.6,-14.5,12,'suv','newyork'),(46.4,-12.0,-3,'van','newyork'),(51.6,-14.8,-14,'g','rare')): Car(n_,(x,y,0),t,(.008,.008,.010),k,.0,dirt=.2)
    flare = []
    for x,y in ((40.8,-17.),(42.4,-16.7),(45.5,-14.8),(47.2,-14.8),(51.0,-17.2),(52.7,-16.8)): o = link(bpy.data.objects.new('beam',bpy.data.lights.new('beam','SPOT'))); l = o.data; l.color = (.94,.97,1.); l.spot_size = math.radians(40); l.spot_blend = .7; l.shadow_soft_size = .07; o.location = (x,y,.8); o.rotation_euler = (Vector((49.3,-40,.9))-Vector((x,y,.8))).to_track_quat('-Z','Y').to_euler(); d = lathe('eye',[(0,-.02),(.085,-.02),(.085,0),(0,0)],(x,y-.05,.8),None,24,turn=(math.pi/2,0,0)) if 0 else box('eye',(.17,.03,.13),(x,y-.02,.74),glowing(f'eye {x}',(.92,.96,1.),1.),bevel=.03); flare.append((l,d.data.materials[0].node_tree))
    def pose(f):
        t = f/24; go = speed*t-1.1*max(0,t-3.2)**2; B = A+[0,go,0]; jolt = .004*math.sin(t*23)*math.exp(-((t-1.35)/.18)**2)+.0012*math.sin(t*9.3)+.0009*math.sin(t*14.1); key(E,f,location=B+[0,0,jolt]); up = np.array([0,0,1.])
        for a,o in ((drv,[-.38,.86,0]),(he,[.42,.02,0])): a.where = B+o
        drv.rest().play('m_sit_chair_idle_relaxed_01',2+t); drv.lean(forward=-6); drv.sit(.50); drv.look(B+[-.3,30,1.1],.9,.3); [drv.reach(q,B+[-.38+x*.165,1.26,.90],elbow=(x*.6,-.2,-.8),hand=(-x*.35,.45,.75),palm=(-x*.2,.8,-.5)) for q,x in (('L',-1),('R',1))]; [drv.fist(q,.7) for q in 'LR']; drv.write(f)
        he.rest().play('m_sit_chair_idle_relaxed_01',5+t); he.lean(forward=4); he.sit(.47); see = ease((t-3.0)/.35); mid = B+[.05,.55,.930+jolt]; he.look((np.array(mid)+[0,-.02,0])*(1-see)+(B+[0,20,1.2])*see,.85,.4); thumb = .11*ease((t-.4)/1.5); q0 = (Matrix.Rotation(math.radians(48),3,'X')@Matrix.Rotation(math.radians(5),3,'Z')).to_quaternion(); turned(board,f,mid,q0)
        he.reach('L',np.array(mid)+[-.165,-.165,-.150],elbow=(-.7,-.4,-.8),hand=(.25,.62,.72),palm=(.80,.3,-.1)); he.curl('L',(16,20,26,30),14); he.reach('R',np.array(mid)+[.160,-.120,-.120],elbow=(.7,-.4,-.8),hand=(-.25,.62,.72),palm=(-.80,.3,-.1)); he.curl('R',(16,20,26,30),14); he.write(f)
        on = 0. if t < 2.92 else min(1.,(t-2.92)/.10)
        for k,(l,n_) in enumerate(flare): w = on if k in (2,3) else 0. if t < 3.12+.09*(k//2) else 1.; key(l,f,energy=5200.*w); s_ = pick(n_.nodes,'BSDF_PRINCIPLED').inputs['Emission Strength']; s_.default_value = 70.*w; s_.keyframe_insert('default_value',frame=f)
        c = B+[-.05+.012*math.sin(t*.8),-.40,1.17+jolt*.4]; k = ease(t/4); camera(f,np.array(c)+sway(t,.002,2.),B+[.06-.02*k,1.2,.955+.05*k],(mid if t < 2.9 else mid+(B+[0,1.6,1.1]-mid)*ease((t-2.9)/.4)))
    pose(1); return dict(pose=pose,seconds=4,look=dict(ev=.45,bloom=.30,hot=1.5,vignette=.40,contrast=1.24,cool=(.84,1.0,1.18)))

# ---- 18: he wakes ----------------------------------------------------------------------------------------------
@shot
def day(players=1):
    """White day, the ground, his cheek on it. A cap; a pistol, laid straight. Nobody."""
    G = np.array([48.3,-30.,0.]); cam = eye(G+[0,0,.115],G+[.05,1.,.09],32,stop=2.0); city(night=.0,wet=.6,less=LESS); ground(wet=.9); sky('kloppenheim_07_puresky',sun=70,bright=1.25,tint=(.96,1.,1.05)); sun(70,34,1.1,(1.,.95,.86),9.); up = np.array([0,0,1.])
    me = Actor('toi0-q',G+[0,-30,0],0,1.); cap = uncapped(me); [setattr(o,'hide_render',True) for o in me.skin]; cap.scale = (1,1,1); v = Actor('toi0b-q',G,0,1.); [setattr(o,'hide_render',True) for o in v.skin if ' head' in o.name]
    # The cap lies on its crown's side, its peak to him; at its rim a small hole, burnt round.
    M = Matrix.Translation(Vector((G+[-.17,.60,.070]).tolist()))@Matrix.Rotation(math.radians(52),4,'Z')@Matrix.Rotation(math.radians(7),4,'X')@Matrix.Rotation(math.radians(-6),4,'Y'); cap.matrix_world = M; bpy.context.view_layer.update(); c = cap.children[0]; b_ = c.modifiers.new('s','SUBSURF'); b_.levels = b_.render_levels = 2; P = np.array([(c.matrix_world@v_.co)[:] for v_ in c.data.vertices]); used = np.unique([i for p in c.data.polygons for i in p.vertices]); low = P[used,2].min(); cap.location.z += .004-low; bpy.context.view_layer.update()
    from mathutils.bvhtree import BVHTree
    t_ = BVHTree.FromPolygons([(c.matrix_world@v_.co)[:] for v_ in c.data.vertices],[tuple(p.vertices) for p in c.data.polygons]); o_ = Vector((G+[0.,0.,.115]).tolist()); mid = Vector(cap.location); hits = []
    for a in np.linspace(-.13,.13,53):
        for h in np.linspace(-.09,.10,39):
            q = mid+Vector((a,0,h)); d = (q-o_).normalized(); r_ = t_.ray_cast(o_,d)
            if r_[0] is not None: hits.append((a,h,r_[0],r_[1] if r_[1].dot(d) < 0 else -r_[1],(cap.matrix_world.inverted()@r_[0]).z,-r_[1].normalized().dot(d)))
    rim = min(q[4] for q in hits); aim = min((q for q in hits if q[4] < rim+.055),key=lambda q: abs(q[4]-rim-.032)*3+abs(q[0]+.045)); print('HOLE',round(rim,3),[round(v,3) for v in (aim[0],aim[1],aim[4])]); black = hard('hole',(.002,.002,.002,1),1.); burnt = Net('burnt'); z = burnt.add('TexCoord'); k_ = burnt.add('VectorMath',operation='LENGTH'); burnt.join(z.outputs['Object'],k_.inputs[0]); w = burnt.math('ADD',k_.outputs['Value'],burnt.math('MULTIPLY',burnt.math('SUBTRACT',burnt.noise(260.,4.,z.outputs['Object']),.5),.0032)); k_ = burnt.ramp(w,.0042,.0088,1.,0.); b = burnt.add('BsdfTransparent'); x = burnt.add('MixShader'); burnt.tell(color=(.006,.005,.004,1),rough=1.); burnt.put(x.inputs[0],k_); burnt.join(b.outputs[0],x.inputs[1]); burnt.join(burnt.p.outputs[0],x.inputs[2]); burnt.join(x.outputs[0],burnt.out.inputs[0]); q = aim[3].to_track_quat('Z','Y'); h_ = mesh('hole',[(-.012,-.012,0),(.012,-.012,0),(.012,.012,0),(-.012,.012,0)],[(0,1,2),(0,2,3)],mat=burnt.m); h_.location = aim[2]+aim[3]*.0012; h_.rotation_euler = q.to_euler()
    gun = thing('service_pistol',(0,0,0),only=lambda n: n.endswith('_a') or n.split('_')[-1] in ('magazine','hammer','trigger')); gun.rotation_euler = (math.radians(90),0,0); bpy.context.view_layer.update(); P = np.concatenate([np.array([(o.matrix_world@v_.co)[:] for v_ in o.data.vertices]) for o in gun.children]); lo, hi = P.min(0), P.max(0); long = int(np.argmax(hi-lo)); gun.rotation_mode = 'XYZ'; e = link(bpy.data.objects.new('laid',None)); gun.parent = e; gun.location = (-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2]); e.location = G+[.20,.56,.003]; e.rotation_euler = (0,0,math.radians(0 if long == 0 else 90)); print('PISTOL',(hi-lo).round(3))
    # Beyond: what is left of last night, out of focus; papers, water still falling from somewhere.
    Car('sedan',(49.9,-14.4,0),201,(.012,.016,.024),'newyork',0.,dirt=.5); litter(22,43,55,-29.2,-8); fly = blown(4,(45,-27,.1),(50,-20,.7),(.6,.5,.02),seed=5); thing('cardboard_box_01',(52.6,-20,0),30); lamp(G+[-1.2,-.6,1.6],55,1.6,(.86,.93,1.),to=G+[0,.5,0])
    ring = Net('ring'); a = [bead for bead in ()]
    def pose(f):
        t = f/24; stir = soft(t,1.75,2.5); breath = ease((t-.6)/.5)*(1-ease((t-1.15)/.7)); wake = soft(t,.15,1.5); lift = soft(t,2.6,4.0)
        v.rest().play('m_idle_neutral_03',2); v.Q = about(Z_,180.)@about(X_,90.); v.arm.rotation_euler = Matrix(v.Q.tolist()).to_euler(); v.where = G+[.16,-1.60,.10]; v.drop = 0.   # on his belly, his head this way, out of sight behind the eye
        h = G+[.175+.015*stir,.265+.030*stir,.030]; v.reach('R',h,elbow=(1.,-.2,.15),hand=(-.35,.93,-.10),palm=(0,-.05,-1.)); c_ = 9+14*(1-stir)+9*math.sin(math.pi*soft(t,1.9,2.4)); v.curl('R',(c_*.7,c_*.9,c_,c_*1.1),10); v.write(f); fly(f)
        near = .36+(.62-.36)*wake; cam.data.dof.aperture_fstop = 1.2+1.6*wake; cam.data.dof.keyframe_insert('aperture_fstop',frame=f); w = G+[-.01*lift,-.02*lift,.112+.010*breath+.030*lift]; camera(f,np.array(w)+sway(t,.0016,1.),G+[.05-.01*lift,1.,.028+.012*breath+.045*lift],None,roll=-(24-9*lift+1.5*breath)); cam.data.dof.focus_distance = near; cam.data.dof.keyframe_insert('focus_distance',frame=f)
    pose(1); return dict(pose=pose,seconds=4,look=dict(ev=.55,fog=150,most=.9,air=(.72,.75,.78),glow=(.85,.86,.86),to=(.5,.3),wide=1.4,start=10,skyfog=.7,bloom=.28,hot=1.1,sat=.92,contrast=1.10,vignette=.22))
