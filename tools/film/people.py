"""The people of the film, from the same tools as the game's (tools/soldier: heroes.py, flock.py), but kept
whole: in their own build, with every finger and every bone of the face, their heads on sheets twice as wide.
Each becomes one .blend: a mesh, its stuffs, an armature named as the avatars' own (Rocketbox, MIT), so that
their recorded movements (pose.py) fit without a change.
usage: Blender -b -P tools/film/people.py -- ID...      into out/actors/ID/ID.blend
env SOLDIER: where heroes.py and flock.py lie, if not in tools/soldier"""
import bpy, os, sys, json, math, struct, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')); WANT = sys.argv[sys.argv.index('--')+1:]; OUT = ROOT+'/out/actors'; SRC = ROOT+'/out/rbsrc'
sys.argv = ['x','--',SRC,ROOT+'/data/street/soldier.bin',OUT]; sys.path.insert(0,os.environ.get('SOLDIER') or ROOT+'/tools/soldier'); sys.path.insert(1,os.path.dirname(os.path.abspath(__file__))); os.environ['FINE'] = '1'
import cast, heroes, beauty
plain = list(heroes.STUFF)   # flock.py names some of these squares anew
import flock
those = list(flock.STUFF)
unit = cast.unit; TURN = np.array([[1,0,0],[0,0,1],[0,-1,0]],float)   # their up, z, to the tools' up, y
own_load = cast.load; laid = {}
def load(name, part, mien=None): m = own_load(name,part,mien) if mien else own_load(name,part); m['who'] = (name,part); return m
for q in (cast,heroes,beauty,flock): q.load = load
# They stand as they came: only made one size, their eyes where the tools look for them.
def hang(m, eyes):
    J, own = m['joints'], (m['joints']['REye']+m['joints']['LEye'])/2; k = 1.79/(own[1]+.115); mid = (J['L UpperArm']+J['R UpperArm'])/2*k; t = np.array([0,heroes.SHOULDER-mid[1],-mid[2]]) if eyes is None else eyes-own*k
    laid[m['who']] = (k,t); w = np.zeros((len(m['w']),16))
    for n,b in cast.BONES.items(): w[:,heroes.joint(n)] += m['w'][:,b]
    m['w'] = w; m['eyes'] = own*k+t; return m['pos']*k+t, m['nor'].copy()
def refit(m, scale=1., slim=1.):
    J, own = m['joints'], (m['joints']['REye']+m['joints']['LEye'])/2; k = 1.79/(own[1]+.115)*(1 if m['who'][1] == 'body' else scale); t = cast.EYES-own*k; laid[m['who']] = (k,t)
    if m['who'][1] == 'body' and m['who'] == (now.get('body'),'body'):
        for n,p in J.items():
            q = cast.named(n); 
            if q in cast.P and (q != 'head' or n == 'Head'): cast.P[q] = p*k+t
    return m['pos']*k+t, m['nor'].copy()
heroes.hang = hang; heroes.refit = flock.refit = refit; now = {}
own_limbs = beauty.limbs
def limbs(o, body, col):
    if body['w'].shape[1] == 16: return own_limbs(o,body,col)
    w = np.zeros((len(body['w']),16)); [np.add(w[:,heroes.joint(n)],body['w'][:,b],out=w[:,heroes.joint(n)]) for n,b in cast.BONES.items()]; return own_limbs(o,dict(body,w=w),col)
beauty.limbs = limbs
own_dyed = heroes.dyed
def dyed(o, body, head):
    r = own_dyed(o,body,head); hd, hn, hr = r[3:]; b = lambda a: (np.clip(a,0,1)*255+.5).astype('u1'); np.savez(f"{OUT}/head-{o['id']}.npz",col=b(hd),nor=b(hn),rough=b(hr)); return r
heroes.dyed = dyed

# ---- who is made here and not there --------------------------------------------------
CROWD = ['Male_Adult_02','Female_Adult_02','Male_Adult_07','Female_Adult_05','Male_Adult_13','Female_Adult_11','Male_Adult_17','Business_Female_03','Business_Male_03','Female_Adult_03','Male_Adult_12','Female_Adult_09','Business_Male_02','Female_Adult_12','Male_Adult_14','Business_Female_02','Male_Adult_18','Business_Female_01','Male_Adult_20','Female_Adult_14']
heroes.HEROES += [dict(id=f'd{i:02d}',body=n,head=n,street=True,plain=True) for i,n in enumerate(CROWD)]
heroes.HEROES += [dict(id=f'v{i}',body=n,head=n,street=True,plain=True) for i,n in enumerate(('Military_Male_04','Police_Male_03','Military_Male_02'))]   # men with guns, dark against the light
# (out/rbsrc: her hair dyed black, her top ochre, and in the .fbx 'Bip02' written 'Bip01', as with the others.)
# Those near the eye in the evacuation: black-haired, dark-eyed, each in clothes nobody else there wears; an old man, a child.
NEAR = [('Female_Child_01','Female_Child_01',None),
  ('Male_Adult_14','Male_Adult_14',dict(mould=[('scale',(0,-60,10),14,40,(.95,1.,.98)),('neck',.10)],tone=(.70,.545,.430),even=-1.1,grey=1.,dye=(1.55,1.55,1.55),brows=-.9,rested=-.8,flush=0.,lips=[.86,.86,.88],relief=1.5,matt=.6)),
  ('Female_Adult_02','Female_Adult_03',dict(tone=(.775,.590,.465),flush=.2)),
  ('Wood_Male_01','Business_Male_02',dict(mould=[('wide',.05),('jaw',-.05,-.03),('scale',(0,-40,28),11,30,(1.06,.97,.98))],tone=(.700,.525,.400))),
  ('Female_Adult_12','Female_Adult_05',dict(tone=(.745,.560,.435),flush=.2)),
  ('Male_Adult_05','Business_Male_02',dict(mould=[('jaw',.06,.03),('scale',(0,-48,5),28,80,(.94,1.04,1.))],tone=(.660,.490,.365))),
  ('Female_Adult_11','Business_Female_01',dict(tone=(.760,.575,.450),flush=.15)),
  ('Business_Female_01','Female_Adult_02',dict(tone=(.780,.595,.470),dye=(.42,.40,.42),flush=.2))]
for i,(b,h,l) in enumerate(NEAR):
    heroes.HEROES.append(dict(id=f'e{i}',body=b,head=h,street=True,plain=True))
    if l: beauty.LOOKS[f'e{i}'] = beauty.natural(**{'mould':[],'toned':1.,'iris':(.17,.09,.05),'even':.2,**l})
for o in flock.WHO:
    if o['id'] in ('vac-q','ken-q','nhan-q'): o['extra'] = []   # bareheaded, that their faces are seen; the caps are for those who play
# One who plays: the squad's green and its cap, five men of one country, black-haired and dark-eyed, no two the same.
# All of one head, whose hair is short and lies under the cap; moulded and coloured apart.
PLAY = [('Business_Male_02',.98,(.750,.560,.430),[('scale',(0,-48,5),28,80,(.965,1.02,1.))]),
  ('Business_Male_02',1.02,(.690,.510,.385),[('wide',.045),('jaw',-.08,-.05),('scale',(0,-40,28),11,30,(1.08,.97,.97))]),
  ('Business_Male_02',.95,(.790,.600,.470),[('jaw',.07,.04),('scale',(0,-48,5),28,80,(.93,1.03,1.))]),
  ('Business_Male_02',1.,(.720,.535,.405),[('wide',.02),('jaw',-.03,-.02),('scale',(0,-36,32),9,30,(1.05,1.08,1.05)),('push',(42,-46,6),8,28,(-2.2,0,-1.5))]),
  ('Business_Male_02',1.04,(.700,.525,.400),[('wide',.06),('scale',(33,-1,-2),17,40,(.97,.93,1.))])]
for i,(h,g,tone,mould) in enumerate(PLAY):
    beauty.LOOKS[f'toi{i}'] = beauty.natural(mould,tone=tone,toned=1.,iris=(.17,.09,.05),even=.2,flush=.2,rested=.3,brows=.9,lips=[.95,.86,.85],matt=.5)
    flock.WHO.append(dict(id=f'toi{i}-q',body='Military_Male_05',head=h,girth=dict(trunk=g,arm=g,leg=g),extra=[('Military_Male_02','cap')]))
    beauty.LOOKS[f'toi{i}b'] = beauty.LOOKS[f'toi{i}']
    flock.WHO.append(dict(flock.WHO[-1],id=f'toi{i}b-q',extra=[]))   # his cap in his hand

beauty.LOOKS['vac']['skull'] = 'Business_Male_04'   # long hair tied back lay on it; ours is short (cropped, below)
# The squad's green, near the eye: braces over both shoulders, two pouches on the belt.
own_green = flock.green
def green(o, k, body, trunk, T):
    own_green(o,k,body,trunk,T); chest = k.near(trunk); L = T['body']
    for side in (1,-1):
        rows = []; F = np.radians(np.linspace(-56,249,46)); C = np.array([0,1.26,.02])
        for e in (-1,-.84,.84,1):
            r = []
            for f in F: d = np.array([0,np.sin(f),np.cos(f)]); x = side*(.098+.030*max(0,np.sin(f)))+e*.019; h = L.ray_cast((np.array([x,C[1],C[2]])+d*.5).tolist(),(-d).tolist(),.5); r.append(.5-h[3] if h[0] else np.nan)
            r = np.array(r); r = np.where(np.isnan(r),np.nanmedian(r),r); r = np.maximum(r,np.convolve(np.pad(r,2,mode='edge'),np.ones(5)/5,'valid')); r = np.convolve(np.pad(r,1,mode='edge'),np.ones(3)/3,'valid')+(.006 if abs(e) < 1 else 0); rows.append(np.stack([side*(.098+.030*np.maximum(0,np.sin(F)))+e*.019,C[1]+np.sin(F)*r,C[2]+np.cos(F)*r],-1))
        k.grid(np.array(rows),'leather',chest); m = k.parts[-1]; t = m['tri']; f = m['fit'][t]
        if (np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])*(f.mean(1)-C)*[0,1,1]).sum() < 0: m['tri'] = t[:,[0,2,1]]; m['turned'] = -m['turned']
        c = flock.front(T['trunk'],side*.118,1.005)+np.array([0,0,.016]); k.slab(c,[0,-1,0],[1,0,-side*.35],(.046,.034,.019),'leather',chest)
flock.green = green

# ---- as they came: every bone, every weight ---------------------------------------------
def raw(name, part, mien=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f'{SRC}/{name}/{name}{"_facial" if mien else ""}.fbx'); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); o = next(o for o in bpy.data.objects if o.type == 'MESH'); me = o.data
    v = np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',v); v = v.reshape(-1,3)
    if mien: v = cast.moved(me,v.ravel(),mien).reshape(-1,3)
    v = (np.c_[v,np.ones(len(v))]@np.array(o.matrix_world).T)[:,:3]; uv = np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv = uv.reshape(-1,2); lv = np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',lv)
    slot = next(k for k,m in enumerate(me.materials) if m.name.split('.')[0].endswith('_'+part)); L = np.concatenate([list(p.loop_indices) for p in me.polygons if p.material_index == slot]); names = [g.name.replace('Bip01 ','').replace('Bip01','Root') for g in o.vertex_groups]; w = np.zeros((len(v),len(names)),'f4')
    for q in me.vertices:
        for g in q.groups: w[q.index,g.group] += g.weight
    A = np.array(arm.matrix_world); bones = {}
    for b in arm.data.bones: M = A@np.array(b.matrix_local); R = M[:3,:3]/np.linalg.norm(M[:3,:3],axis=0); bones[b.name.replace('Bip01 ','').replace('Bip01','Root')] = dict(at=M[:3,3],turn=R,up=b.parent and b.parent.name.replace('Bip01 ','').replace('Bip01','Root'))
    return dict(pos=v[lv[L]],uv=np.c_[uv[L][:,0],1-uv[L][:,1]],w=w[lv[L]],names=names,bones=bones)
def near(p, q, k=1):
    out = np.zeros(len(p),int)
    for i in range(0,len(p),400): out[i:i+400] = ((p[i:i+400,None]-q[None])**2).sum(2).argmin(1)
    return out
flip = lambda a: np.stack([a[:,0],-a[:,2],a[:,1]],1)

def cropped(p, nor, uv, tri, face, eye, n=30000, seed=4):
    """Vạc without the hood the game gives him: his hair cut short and grown anew, each hair a thin blade, forwards on the
    crown and down at the sides, grey here and there. In their up, y. -> points, normals, triangles, how grey; darkens `face` beneath."""
    r = np.random.default_rng(seed); S = face.shape[0]; V, U = (np.mgrid[0:S,0:S]+.5)/S; M = abs(U-.5); l = face.astype(float)@[.3,.59,.11]/255; dark = np.clip((.36-l)/.12,0,1)*(V < .50)*(1-((M < .205)&(V > .185)))
    dark = np.maximum(dark,(V < .115)*np.clip((V-.02+M)*50,0,1)); soft = flock.blur(dark[...,None].astype('f4'),9)[...,0]; soft = np.clip(soft*1.5-.25,0,1); at = lambda q: soft[np.clip((q[:,1]*S).astype(int),0,S-1),np.clip((q[:,0]*S).astype(int),0,S-1)]
    face[:] = (face*(1-.72*soft[...,None])+np.array([30,26,24])*.72*soft[...,None]).astype('u1')
    a, b, c = p[tri[:,0]], p[tri[:,1]], p[tri[:,2]]; area = np.linalg.norm(np.cross(b-a,c-a),axis=1)*(at(uv[tri].mean(1)) > .02); t = r.choice(len(tri),n,p=area/area.sum()); w = r.dirichlet((1,1,1),n)[...,None]; mix = lambda q: (q[tri[t]]*w).sum(1); at_ = mix(p); k = at(mix(uv)); on = r.random(n) < k; at_, k, m = at_[on], k[on], unit(mix(nor))[on]; n = len(at_)
    h = at_-eye; top = np.clip((h[:,1]-.045)/.05,0,1); lay = np.stack([h[:,0]*0,-1+top,.15+.85*top],1)+r.normal(0,.22,(n,3)); lay = unit(lay-m*(lay*m).sum(1,keepdims=True)); long = (.0055+.0105*top)*r.uniform(.7,1.15,n)*(.5+.5*k); rise = .50+.22*top
    d = unit(m*rise[:,None]+lay*(1-rise)[:,None]); e = unit(d*.8+lay*.5); side = unit(np.cross(d,m+r.normal(0,.5,(n,3))))*.00017; a = at_-m*.0008; b = a+d*(long*.55)[:,None]; c = b+e*(long*.45)[:,None]
    P = np.stack([a-side,a+side,b-side*.8,b+side*.8,c],1).reshape(-1,3); T = (np.array([[0,1,3],[0,3,2],[2,3,4]])[None]+5*np.arange(n)[:,None,None]).reshape(-1,3); near_ = np.clip((.02-h[:,1])/.05,0,1); grey = (r.random(n) < .16+.34*near_)*r.uniform(.5,1,n)
    return P, np.repeat(unit(m+d*.35),5,0), T, np.repeat(grey,5)

def keep(o):
    """The finished one, out of what the tools wrote."""
    i = o['id']; home = f'{OUT}/{i}'; os.makedirs(home,exist_ok=True); b = open(f'{OUT}/cast-{i}.bin','rb').read(); n = struct.unpack('<I',b[:4])[0]; told = json.loads(b[4:4+n]); meta = told['body']; blob = b[4+n:]; get = lambda k, t: np.frombuffer(blob,t,meta[k][1],meta[k][0])
    pos = get('pos','<f4').reshape(-1,3).astype(float); nor = get('nor','i1').reshape(-1,4)[:,:3]/127; uv = get('uv','<u2').reshape(-1,2)/65535; tri = get('index','<u2').reshape(-1,3).astype(int); kind = get('kind','u1')
    sheet = uv*[4096,2048]; body = sheet[:,0] < 2048; head = (kind == 4)&(~body)&(sheet[:,0] <= 3072.5)&(sheet[:,1] <= 1024.5)&(np.arange(len(uv)) < 1e9); hair = (kind == 4)&(~body)&(~head); worn = ~(body|head|hair)
    # Each point asks its fellow on the avatar what moves it.
    B, H = raw(o['body'],'body'), raw(o['head'],'head',o.get('mien')); S = raw(o['head'],'opacity',o.get('mien')) if hair.any() else None; names = list(B['bones']); face = [x for x in H['bones'] if x not in names]; print('   of the face',len(face)); names += face; W = np.zeros((len(pos),len(names)),'f4'); K = laid
    def ask(on, R, key, local):
        k, t = K[key]; q = np.c_[(R['pos']@TURN.T)*k+t,R['uv']*.5]; j = near(np.c_[pos[on],local*.5],q); at = np.where(on)[0]
        for c,x in enumerate(R['names']):
            if x in names: W[at,names.index(x)] += R['w'][j,c]
    ask(body,B,(o['body'],'body'),sheet[body]/2048); ask(head,H,(o['head'],'head'),(sheet[head]-[2048,0])/1024)
    if S: ask(hair,S,(o['head'],'opacity'),(sheet[hair]-[3072,0])/1024)
    if worn.any():
        # What is worn goes with the cloth it lies on; what sits on the head, with the head alone.
        eye = K[(o['head'],'head')]; e = ((H['bones']['REye']['at']+H['bones']['LEye']['at'])/2@TURN.T)*eye[0]+eye[1]; at = np.where(worn)[0]; up = pos[worn][:,1] > e[1]-.105; j = near(pos[worn],pos[body]); wb = W[body][j]; W[at] = wb
        neck = [names.index(x) for x in names if x in ('Neck','Head') or x in face]; lower = (~up); W[at[up]] = 0; W[at[up],names.index('Head')] = 1
        arms = [k for k,x in enumerate(names) if ('UpperArm' in x or 'Forearm' in x)]; print('   worn',worn.sum(),'on the head',up.sum())
    W[W.sum(1) == 0,names.index('Head')] = 1; W /= W.sum(1,keepdims=True); eyeball = sum((W[:,names.index(x)] for x in ('REye','LEye') if x in names),np.zeros(len(W)))*head
    lids = [x for x in names if 'Blink' in x]; print('   lids',lids)
    # ---- the blend
    bpy.ops.wm.read_factory_settings(use_empty=True); link = bpy.context.scene.collection.objects.link
    def put(name, a, data):
        h, w = a.shape[:2]; im = bpy.data.images.new(name,w,h,alpha=a.shape[2] == 4); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; q = np.ones((h,w,4),'f4'); q[...,:a.shape[2]] = a[::-1].astype('f4')/255; im.pixels.foreach_set(q.ravel()); im.filepath_raw = f'{home}/{name}.png'; im.file_format = 'PNG'; im.save(); return im
    grab = lambda x: np.fromfile(f'{OUT}/cast-{i}{x}.raw','u1').reshape(2048,4096,4); full = [grab('').copy(),grab('-n')]
    if i == 'nhan-q': a = full[0].astype('f4'); y, x = np.mgrid[0:70,0:120]; k = (np.clip(np.minimum.reduce([y,69-y,x,119-x])/8,0,1))[...,None]; a[955:1025,774:894] = a[955:1025,774:894]*(1-k)+a[1028:1098,774:894]*k; full[0] = a.astype('u1')   # a word on her pocket
    fine = dict(np.load(f'{OUT}/head-{i}.npz')); crop = None
    k_, t_ = K[(o['head'],'head')]; eye_ = (H['bones']['REye']['at']+H['bones']['LEye']['at'])/2@TURN.T*k_+t_; h_ = pos-eye_
    if i == 'vac-q':   # the root of the tail laid flat at his nape, and what was drawn from there down to the neck's edge taken off
        root = head&(h_[:,2] < -.155)&(h_[:,1] > -.092)&(h_[:,1] < -.05); low = head&(h_[:,1] < -.12); tri = tri[~(root[tri].any(1)&low[tri].any(1))]; pos = pos.copy(); pos[root] = eye_+[0,-.066,-.151]
    if i == 'ken-q':   # his bare skull without the ridge along its middle
        key = np.unique(np.round(pos*2e4).astype(int),axis=0,return_inverse=True)[1].ravel(); t_h = key[tri[head[tri].all(1)]]; e_ = np.concatenate([t_h[:,[0,1]],t_h[:,[1,2]],t_h[:,[2,0]]]); e_ = np.unique(np.concatenate([e_,e_[:,::-1]]),axis=0); q_ = np.zeros((key.max()+1,3)); q_[key] = pos; high = np.clip((q_[:,1:2]-eye_[1]-.045)/.03,0,1); many = np.maximum(1,np.bincount(e_[:,0],minlength=len(q_)))[:,None]
        turn_ = lambda: np.stack([np.bincount(t_h.ravel(),np.repeat(np.cross(q_[t_h[:,1]]-q_[t_h[:,0]],q_[t_h[:,2]]-q_[t_h[:,0]])[:,c],3),minlength=len(q_)) for c in range(3)],1)
        for _ in range(5):
            for by in (.5,-.52): q_ = q_+(np.stack([np.bincount(e_[:,0],q_[e_[:,1],c],minlength=len(q_)) for c in range(3)],1)/many-q_)*high*by
        n_ = turn_(); n_ = n_/np.maximum(1e-12,np.linalg.norm(n_,axis=1,keepdims=True)); n_ *= np.sign((n_[key]*nor)[head&(h_[:,1] > .06)].sum()); pos, nor = pos.copy(), nor.copy(); pos[head] = q_[key[head]]; k_ = high[key[head]]; nor[head] = unit(nor[head]*(1-k_)+n_[key[head]]*k_)
    if head.any():   # one skull, not two halves: where its points meet they face one way
        at = np.where(head&(h_[:,1] > .03))[0]; key = np.unique(np.round(pos[at]*2e4).astype(int),axis=0,return_inverse=True)[1].ravel(); m_ = np.stack([np.bincount(key,nor[at,c]) for c in range(3)],1); nor = nor.copy(); nor[at] = unit(m_[key])
    if i == 'vac-q': crop = cropped(pos,nor,(sheet-[2048,0])/1024,tri[head[tri].all(1)],fine['col'],eye_)
    im = dict(col=put('col',full[0],0),det=put('det',full[1],1),face=put('face',fine['col'],0),turn=put('turn',np.dstack([fine['nor'][...,:2],fine['rough'].reshape(2048,2048)]),1)); g = put('alpha',np.repeat(full[0][...,3:],3,2),1); im['alpha'] = g
    u = uv.copy(); u[head] = (sheet[head]-[2048,0])/1024; cell = np.floor((sheet-[2048,1024])/256).astype(int); wool = worn&np.isin(cell[:,0]+4*cell[:,1],[0,1,13])&(o['id'] in ('vy','lam')); hand = W[:,[names.index(x) for x in names if 'Hand' in x or 'Finger' in x]].sum(1)
    import stuffs, lib; lib.images.clear(); mats = stuffs.of(i,im,dict(vy=(.42,.022,.018),lam=(.030,.075,.17)).get(i)); which = np.select([body,head,hair,wool],[0,1,2,4],3); things = []
    # Dress and head apart: cloth is drawn together where its points meet and rounded; the face stays as it was moulded.
    for label,on in (('dress',body|(worn&~wool)),('wool',wool),('head',head|hair)):
        if not on.any(): continue
        t = tri[on[tri[:,0]]]; used, inv = np.unique(t,return_inverse=True); t = inv.reshape(-1,3); p, uu, w_, eb, hn_, wh = pos[used], u[used], W[used], eyeball[used], hand[used], which[used]
        if label != 'head':
            key = np.c_[np.round(p*2e4).astype(int),which[used]]; _,first,back = np.unique(key,axis=0,return_index=True,return_inverse=True); back = back.ravel(); f = back[t]; ok = (f[:,0] != f[:,1])&(f[:,1] != f[:,2])&(f[:,0] != f[:,2]); seen = np.unique(np.sort(f,1),axis=0,return_index=True)[1]; dup = np.zeros(len(f),bool); dup[seen] = 1; ok &= dup; t, f = t[ok], f[ok]; put_ = first
        else: f = t; put_ = np.arange(len(p))
        me = bpy.data.meshes.new(f'{i} {label}'); me.from_pydata(flip(p[put_]).tolist(),[],f.tolist()); lay = me.uv_layers.new(name='uv'); lay.data.foreach_set('uv',np.c_[uu[t.ravel(),0],1-uu[t.ravel(),1]].astype('f4').ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
        if label == 'wool':   # its folds run along it: a second sheet, long that way
            q = (sheet[used]-[2048,1024])/256; q = q-np.floor(q); fold = me.uv_layers.new(name='fold'); fold.data.foreach_set('uv',np.stack([q[t.ravel(),0]*(1 if i == 'vy' else .3)+cell[used][t.ravel(),0]*3.1,q[t.ravel(),1]*.42+p[t.ravel(),1]*0],1).astype('f4').ravel())
        for name,v in (('eye',eb[put_]),('hand',hn_[put_])): q = me.attributes.new(name,'FLOAT','POINT'); q.data.foreach_set('value',v.astype('f4'))
        q = me.attributes.new('rest','FLOAT_VECTOR','POINT'); q.data.foreach_set('vector',flip(p[put_]).astype('f4').ravel())
        for m in mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',wh[t[:,0]].astype('i4'))
        if label == 'head': me.normals_split_custom_set_from_vertices(flip(nor[used]).tolist())
        ob = bpy.data.objects.new(f'{i} {label}',me); link(ob); things.append((ob,w_[put_]))
    if crop:
        P_, N_, T_, G_ = crop; me = bpy.data.meshes.new(i+' crop'); me.from_pydata(flip(P_).tolist(),[],T_.tolist()); me.polygons.foreach_set('use_smooth',np.ones(len(T_),bool)); me.materials.append(stuffs.cropped(i)); me.normals_split_custom_set_from_vertices(flip(N_).tolist())
        q = me.attributes.new('grey','FLOAT','POINT'); q.data.foreach_set('value',G_.astype('f4')); q = me.attributes.new('rest','FLOAT_VECTOR','POINT'); q.data.foreach_set('vector',flip(P_).astype('f4').ravel()); ob = bpy.data.objects.new(i+' crop',me); link(ob); w_ = np.zeros((len(P_),len(names)),'f4'); w_[:,names.index('Head')] = 1; things.append((ob,w_)); print('   hairs',len(P_)//5)
    arm = bpy.data.armatures.new(i+' bones'); ao = bpy.data.objects.new(i+' bones',arm); link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); from mathutils import Matrix
    for x in names:
        R, key = (B,(o['body'],'body')) if x in B['bones'] and x not in face else (H,(o['head'],'head')); k, t = K[key]; r = R['bones'][x]; e = arm.edit_bones.new(x); e.head = (0,0,0); e.tail = (0,.04,0); p = r['at']*k+t@TURN; M = np.eye(4); M[:3,:3] = r['turn']; M[:3,3] = p; e.matrix = Matrix(M.tolist())
    # The head may be another's: its eyes and jaw sit where that one has them.
    k, t = K[(o['head'],'head')]
    for x in names:
        up = (B if x in B['bones'] else H)['bones'][x]['up']
        if up in names: arm.edit_bones[x].parent = arm.edit_bones[up]
        if x in H['bones'] and x in B['bones'] and any(q in x for q in ('Eye','Jaw','Mouth','Lip','Brow','Cheek','Nose','Tongue','Lash')): e = arm.edit_bones[x]; r = H['bones'][x]; M = np.eye(4); M[:3,:3] = r['turn']; M[:3,3] = r['at']*k+t@TURN; e.matrix = Matrix(M.tolist())
    bpy.ops.object.mode_set(mode='OBJECT')
    for ob,w_ in things:
        for c,x in enumerate(names):
            on = np.where(w_[:,c] > .002)[0]; v = ob.vertex_groups.new(name=x)
            for q in on: v.add([int(q)],float(w_[q,c]),'REPLACE')
        ob.parent = ao; mod = ob.modifiers.new('bones','ARMATURE'); mod.object = ao; mod.use_deform_preserve_volume = False
        if 'wool' in ob.name and i == 'vy':
            tex = bpy.data.textures.new('folds','CLOUDS'); tex.noise_scale = .13; tex.noise_depth = 3; mod = ob.modifiers.new('round','SUBSURF'); mod.levels = mod.render_levels = 3; mod = ob.modifiers.new('folds','DISPLACE'); mod.texture = tex; mod.texture_coords = 'UV'; mod.uv_layer = 'fold'; mod.strength = .030; mod.mid_level = .62
        elif 'dress' in ob.name or 'wool' in ob.name: mod = ob.modifiers.new('round','SUBSURF'); mod.levels = mod.render_levels = 1; mod.boundary_smooth = 'PRESERVE_CORNERS'
    ao['eyes'] = [float(x) for x in flip(((sum(H['bones'][x]['at'] for x in ('REye','LEye'))/2@TURN.T)*k+t)[None])[0]]; ao['foot'] = float(pos[:,1].min())
    bpy.ops.wm.save_as_mainfile(filepath=f'{home}/{i}.blend'); print('ACTOR',i,len(pos),len(tri),'bones',len(names),flush=True)
for o in [*heroes.HEROES,*flock.WHO]:
    if o['id'] not in WANT: continue
    now.clear(); now.update(o); laid.clear(); tool = flock if o in flock.WHO else heroes; tool.ONLY[:] = [o['id']]; heroes.STUFF[:] = those if tool is flock else plain
    if tool is heroes: cast.ONLY[:] = [o['id']]
    tool.main(); keep(o)
