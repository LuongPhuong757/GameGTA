"""The other characters a player may choose (src/squad/looks.js, WHO), from Microsoft's
Rocketbox avatars (MIT, data/street/CREDITS.md): a body and a head each, moved bone by
bone from their own rest onto the soldier's (pack.py), so that every pose, cut and grip
made for him fits them; and their sheets: colours with what is cloth in the alpha, the
surface's turn with how rough and how metal it is. The cloth is dyed here, and names,
flags and badges are taken off it.
usage: Blender -b -P tools/soldier/cast.py -- ROCKETBOX_DIR data/street/soldier.bin OUT_DIR [ONLY]
ROCKETBOX_DIR/<avatar>/ holds its .fbx and .tga files. sheets: cast.mjs makes them .webp"""
import bpy, sys, os, glob, json, struct, numpy as np
SRC, KIT, OUT, *ONLY = sys.argv[sys.argv.index('--')+1:]

# Dyes for cloth, dark to light, by how light it was; `camo`: three more, laid over in patches.
GREEN = [(.045,.055,.035),(.20,.235,.13),(.42,.45,.28)]
SAND = [(.10,.075,.05),(.47,.38,.26),(.80,.71,.54)]
NIGHT = [(.012,.016,.024),(.115,.145,.185),(.34,.39,.46)]
OLIVE = [(.030,.030,.022),(.215,.205,.135),(.50,.48,.36)]
CAST = [
  dict(id='en',body='Security_Female_01',head='Security_Female_01',dye=NIGHT,gain=3.0,hair=(.33,.21,.13),skin=(1,1,1),scale=1.0),
  dict(id='yen',body='Security_Female_01',head='Military_Female_02',dye=SAND,gain=4.2,camo=[(.30,.215,.14),(.60,.52,.38),(.19,.15,.105)],skin=(.80,.66,.55),scale=1.0),
  dict(id='ung',body='Military_Male_05',head='Male_Adult_10',dye=GREEN,gain=1.0,camo=[(.085,.105,.055),(.30,.32,.17),(.15,.105,.06)],skin=(.94,.88,.83),scale=1.0),
  dict(id='bang',body='Police_Male_04',head='Male_Adult_05',dye=OLIVE,gain=3.4,skin=(.98,.96,.95),scale=1.0,slim=.80,bare=True),
]
NAMES = {'Pelvis':'hip','Spine':'spine_01','Spine1':'spine_02','Spine2':'spine_03','Neck':'neck','Head':'head'}
LIMB = {'Clavicle':'shoulder','UpperArm':'upperarm','Forearm':'lowerarm','Hand':'hand','Thigh':'upperleg','Calf':'lowerleg','Foot':'foot','Toe0':'ball'}
FINGER = ['thumb','index','middle','ring','pinky']
def named(n):
    n = n.replace('Bip01 ','')
    if n in NAMES: return NAMES[n]
    if n[:2] in ('L ','R '):
        s, r = '_'+n[0].lower(), n[2:]
        if r in LIMB: return LIMB[r]+s
        if r.startswith('Finger'): return FINGER[int(r[6])]+'_0'+str(int(r[7] if len(r) > 7 else 0)+1)+s
    return 'head'
unit = lambda v: v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def align(a, b):
    a, b = unit(a), unit(b); v = np.cross(a,b); c = a@b
    K = np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])
    return np.eye(3)+K+K@K/(1+c)
def frame(x, y):
    x = unit(x); z = unit(np.cross(x,y)); return np.stack([x,np.cross(z,x),z],1)

# ---- the soldier's own rest -------------------------------------------------
b = open(KIT,'rb').read(); n = struct.unpack('<I',b[:4])[0]; kit = json.loads(b[4:4+n]); base = 4+n
def take(f,t,w):
    at,c = kit['body'][f]; return np.frombuffer(b,t,c,base+at).reshape(-1,w)
BONES = {x['name']:i for i,x in enumerate(kit['bones'])}
P = {x['name']:np.array(x['rest'][12:15]) for x in kit['bones']}
swat, skind = take('pos','<f4',3).astype(float), take('kind','u1',1).ravel()
EYES = np.array([-.004,1.7025,.137])

# ---- reading an avatar ------------------------------------------------------
def moved(me, v, mien):
    for name,k in mien.items():
        q = next(q for q in me.shape_keys.key_blocks if q.name.endswith(name)); a = np.zeros(len(v)); b_ = np.zeros(len(v)); q.data.foreach_get('co',a); me.shape_keys.key_blocks[0].data.foreach_get('co',b_); v = v+(a-b_)*k
    return v
def load(name, part, mien=None):
    """`mien`: a turn of the face, by the avatar's own shapes and how much of each (its _facial.fbx)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f'{SRC}/{name}/{name}{"_facial" if mien else ""}.fbx')
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; o = [o for o in bpy.data.objects if o.type == 'MESH'][0]; me = o.data
    turn = np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
    W = np.array(o.matrix_world); A = np.array(arm.matrix_world)
    v = np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',v); v = moved(me,v,mien or {}); v = (np.c_[v.reshape(-1,3),np.ones(len(me.vertices))]@W.T)[:,:3]@turn.T
    no = np.zeros(len(me.loops)*3); me.corner_normals.foreach_get('vector',no); no = unit(no.reshape(-1,3)@np.linalg.inv(W[:3,:3]))@turn.T
    uv = np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv = uv.reshape(-1,2)
    lv = np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',lv)
    me.calc_loop_triangles(); T = np.zeros(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',T); T = T.reshape(-1,3)
    mt = np.zeros(len(me.loop_triangles),int); me.loop_triangles.foreach_get('material_index',mt)
    slot = [k for k,m in enumerate(me.materials) if m.name.split('.')[0].endswith('_'+part)][0]
    T = T[mt == slot]
    joints = {}
    for x in arm.data.bones: joints.setdefault(x.name.replace('Bip01 ',''),(A@np.r_[np.array(x.head_local),1])[:3]@turn.T)
    groups = [named(g.name) for g in o.vertex_groups]; w = np.zeros((len(v),len(BONES)))
    for q in me.vertices:
        for g in q.groups: w[q.index,BONES[groups[g.group]]] += g.weight
    # Corners that share a place, a normal and a spot on the sheet are one.
    used = np.unique(T); key = np.c_[lv[used],np.round(uv[used]*8192),np.round(no[used]*60)].astype(int); _,first,inv = np.unique(key,axis=0,return_index=True,return_inverse=True)
    back = np.zeros(len(lv),int); back[used] = inv.ravel(); c = used[first]
    return dict(pos=v[lv[c]],nor=no[c],uv=np.c_[uv[c][:,0],1-uv[c][:,1]],w=w[lv[c]],tri=back[T],joints=joints)
def picture(name, part, kind):
    f = [f for f in glob.glob(f'{SRC}/{name}/*_{part}_{kind}*.tga') if 'wrinkle' not in f][0]
    i = bpy.data.images.load(os.path.abspath(f)); i.colorspace_settings.name = 'Non-Color'; a = np.zeros(len(i.pixels),'f4'); i.pixels.foreach_get(a)
    return a.reshape(i.size[1],i.size[0],-1)[::-1,:,:3].copy()

# ---- from their rest to his -------------------------------------------------
def middle(pos, w, y):       # how far forward the trunk stands at a height
    q = pos[(abs(pos[:,1]-y) < .03)&(abs(pos[:,0]) < .09)&w]; return (q[:,2].min()+q[:,2].max())/2
def refit(m, scale, slim=1.):   # `slim`: how deep his belly is, that the forearms pass before it
    J = m['joints']; j = lambda s: J[s]
    eyes = (j('REye')+j('LEye'))/2; pos, nor, w = m['pos'], m['nor'], m['w']
    head = lambda p: EYES+(p-eyes)*scale
    side = {'l':'L','r':'R'}
    top = head(j('Head')); trunk = np.isin(w.argmax(1),[BONES[k] for k in ('hip','spine_01','spine_02','spine_03')])
    own = (skind == 0)
    ys = [j('L Thigh')[1],j('Spine1')[1],j('L UpperArm')[1],j('Neck')[1],j('Head')[1]]; yt = [P['upperleg_l'][1],P['spine_02'][1],P['upperarm_l'][1]+.012,P['neck'][1]+.008,top[1]]
    zs = []; zt = []
    # Where the bones run in it: the trunk has them as far in as his has.
    zs = [j('L Thigh')[2],j('Spine1')[2],(j('L UpperArm')[2]+j('Spine2')[2])/2]; zt = [.040,.028,.012]
    zs += [j('Neck')[2],j('Head')[2]]; zt += [P['neck'][2]+.004,top[2]]
    print('  trunk',np.round(ys,3),np.round(yt,3),np.round(zs,3),np.round(zt,3))
    def warp(p):
        y = np.interp(p[:,1],ys,yt); y = np.where(p[:,1] < ys[0],yt[0]+(p[:,1]-ys[0]),y); y = np.where(p[:,1] > ys[-1],yt[-1]+(p[:,1]-ys[-1])*scale,y)
        z = p[:,2]+np.interp(p[:,1],ys,np.array(zt)-np.array(zs)); mid = np.interp(p[:,1],ys,zt); thin = np.interp(y,[.84,1.0,1.32,1.46],[1,slim,slim,1])
        return np.c_[p[:,0]*(1+thin)/2,y,mid+(z-mid)*thin]
    move, spin = {k:warp for k in ('hip','spine_01','spine_02','spine_03','neck')}, {}
    move['head'] = head
    for s,S in side.items():
        sign = 1 if s == 'l' else -1
        # The collar bone: as the trunk, but out as far as his shoulder.
        a, z = abs(j(S+' Clavicle')[0]), abs(j(S+' UpperArm')[0])
        def collar(p, a=a, z=z, sign=sign):
            q = warp(p); x = q[:,0]*sign; q[:,0] = sign*np.where(x > a,a+(x-a)*(abs(P['upperarm_'+s][0])-a)/(z-a),x); return q
        move['shoulder_'+s] = collar
        def bone(name, p0, p1, q0, q1, R0, girth=1.):
            d, t = p1-p0, q1-q0; R = align(R0@d,t)@R0; u = unit(d); k = np.linalg.norm(t)/np.linalg.norm(d); S_ = R@(np.eye(3)*girth+np.outer(u,u)*(k-girth))
            move[name] = lambda p: q0+(p-p0)@S_.T; spin[name] = R; return R
        up, el, wr, kn = j(S+' UpperArm'), j(S+' Forearm'), j(S+' Hand'), j(S+' Finger2')
        U, E, H, K = (P[k+'_'+s] for k in ('upperarm','lowerarm','hand','middle_01'))
        size = .95; W_ = K+unit(H-K)*np.linalg.norm(kn-wr)*size      # his wrist, further down than the bone's own place
        R = bone('upperarm_'+s,up,el,U,E,np.eye(3)); R = bone('lowerarm_'+s,el,wr,E,W_,R)
        F0 = frame(kn-wr,j(S+' Finger1')-j(S+' Finger4')); F1 = frame(K-W_,P['index_01_'+s]-P['pinky_01_'+s]); RH = F1@F0.T
        move['hand_'+s] = lambda p, a=wr, b=W_, R=RH: b+(p-a)@R.T*size
        spin['hand_'+s] = RH
        for f,name in enumerate(FINGER):
            R = RH; at = move['hand_'+s](j(f'{S} Finger{f}')[None])[0]
            for k in range(3):
                p0 = j(f'{S} Finger{f}{k or ""}'); q0 = P[f'{name}_0{k+1}_{s}']; q1 = P[f'{name}_0{k+2}_{s}']
                p1 = j(f'{S} Finger{f}{k+1}') if k < 2 else p0+(p0-j(f'{S} Finger{f}1'))*.9
                # Bent as his are, where their own hand has them, half way to his.
                q = (at+q0)/2; R = bone(f'{name}_0{k+1}_{s}',p0,p1,q,q+(q1-q0),R,size); at = move[f'{name}_0{k+1}_{s}'](p1[None])[0]
        th, ca, fo, to = (j(S+' '+k) for k in ('Thigh','Calf','Foot','Toe0')); T, C, F, B = (P[k+'_'+s] for k in ('upperleg','lowerleg','foot','ball'))
        R = bone('upperleg_'+s,th,ca,T,C,np.eye(3)); bone('lowerleg_'+s,ca,fo,C,F,R)
        yaw = np.arctan2(*(B-F)[[0,2]])-np.arctan2(*(to-fo)[[0,2]]); c, q = np.cos(yaw), np.sin(yaw); Y = np.array([[c,0,q],[0,1,0],[-q,0,c]])
        long = np.linalg.norm((B-F)[[0,2]])/np.linalg.norm((to-fo)[[0,2]])
        foot = lambda p, fo=fo, F=F, Y=Y, long=long: np.array([F[0],0,F[2]])+((p-np.array([fo[0],0,fo[2]]))*[1,F[1]/fo[1],(1+long)/2])@Y.T
        move['foot_'+s] = move['ball_'+s] = foot; spin['foot_'+s] = spin['ball_'+s] = Y
    out = np.zeros_like(pos); nn = np.zeros_like(nor)
    for name,k in BONES.items():
        on = w[:,k] > 0
        if not on.any(): continue
        out[on] += w[on,k:k+1]*move[name](pos[on]); nn[on] += w[on,k:k+1]*(nor[on]@spin.get(name,np.eye(3)).T)
    total = w.sum(1,keepdims=True); return out/total, unit(nn)

# ---- the sheets -------------------------------------------------------------
def spread(uv, tri, values, size):  # values at the corners, over the whole sheet; NaN where nothing lies
    out = np.full((size,size,values.shape[1]),np.nan,'f4'); q = uv*size-.5
    for t in tri:
        a,b_,c = q[t]; lo = np.maximum(np.floor(np.min(q[t],0)).astype(int)-1,0); hi = np.minimum(np.ceil(np.max(q[t],0)).astype(int)+2,size)
        if (hi <= lo).any(): continue
        X,Y = np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); d = (b_[1]-c[1])*(a[0]-c[0])+(c[0]-b_[0])*(a[1]-c[1])
        if abs(d) < 1e-9: continue
        u = ((b_[1]-c[1])*(X-c[0])+(c[0]-b_[0])*(Y-c[1]))/d; v = ((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; w = 1-u-v
        e = .02+1.5/max(4,np.sqrt(abs(d))); on = (u > -e)&(v > -e)&(w > -e)
        out[lo[1]:hi[1],lo[0]:hi[0]][on] = (u[...,None]*values[t[0]]+v[...,None]*values[t[1]]+w[...,None]*values[t[2]])[on]
    return out
def blur(a, r):
    for ax in (0,1):
        for _ in range(3):
            c = np.cumsum(np.concatenate([np.repeat(a.take([0],ax),r+1,ax),a,np.repeat(a.take([-1],ax),r,ax)],ax),ax,dtype='f8'); n = a.shape[ax]
            a = ((c.take(np.arange(2*r+1,2*r+1+n),ax)-c.take(np.arange(0,n),ax))/(2*r+1)).astype('f4')
    return a
rnd = np.random.default_rng(7); G = rnd.random((32,32,32)).astype('f4')
def noise(p):
    i = np.floor(p).astype(int); f = p-i; f = f*f*(3-2*f); r = 0
    for x in (0,1):
        for y in (0,1):
            for z in (0,1): r = r+G[(i[...,0]+x)%32,(i[...,1]+y)%32,(i[...,2]+z)%32]*(f[...,0] if x else 1-f[...,0])*(f[...,1] if y else 1-f[...,1])*(f[...,2] if z else 1-f[...,2])
    return r
light = lambda c: c@np.array([.3,.59,.11],'f4')
step = lambda a, b_, x: np.clip((x-a)/(b_-a),0,1)**2*(3-2*np.clip((x-a)/(b_-a),0,1))
def ramp(l, dye): return np.stack([np.interp(l,[0,.42,1],[d[k] for d in dye]) for k in range(3)],-1)
def is_skin(c):
    l = c.max(-1); return step(.10,.20,c[...,0]-c[...,2])*step(.02,.06,c[...,0]-c[...,1])*step(.26,.38,l)

def sheets(o, body, head, limb):
    col = picture(o['body'],'body','color'); nor = picture(o['body'],'body','normal'); S = col.shape[0]
    at = spread(body['uv'],body['tri'],np.c_[body['fit'],limb],S); on = ~np.isnan(at[...,0]); at = np.nan_to_num(at)
    skin = blur((is_skin(col)*(at[...,3] > .5))[...,None].astype('f4'),1)[...,0]
    l = np.clip(light(col)*o['gain'],0,1)
    if o['gain'] == 1: l = .5+(l-.5)*.55
    # Names, flags and badges lie on the chest, the back and the upper arms: there the picture gives way to its own mean.
    x, y = abs(at[...,0]), at[...,1]; sewn = np.maximum(step(1.17,1.19,y)*(1-step(1.41,1.44,y))*(x < .20),step(1.16,1.19,y)*(1-step(1.47,1.49,y))*(x > .17))
    if o['body'] == 'Military_Male_05': sewn = np.maximum(sewn,.8)
    mean = blur(l[...,None],24)[...,0]/np.maximum(blur(on[...,None].astype('f4'),24)[...,0],.2); fine = l-blur(l[...,None],3)[...,0]
    l = l+(np.clip(mean+np.clip(fine,-.05,.05),0,1)-l)*np.clip(sewn,0,1)*(1-skin)
    l = np.where(at[...,1] > 1.1,np.minimum(l,mean+.13),l)
    # So does what is pressed into it.
    flat = (sewn*(1-skin))[...,None]; nor = nor+(blur(nor,24)-nor)*flat*.75
    cloth = ramp(l,o['dye'])
    if 'camo' in o:
        q = at[...,:3]*np.array([13,10,13])+3
        for k,c in enumerate(o['camo']):
            n = noise(q*(1+.25*k)+k*7.3)+.45*noise(q*2.7+k*3.1)+.2*noise(q*6.1)
            m = step(.0,.03,n-(.98,1.03,1.10)[k])[...,None]; cloth = cloth+(np.array(c,'f4')*(.45+1.2*l[...,None])-cloth)*m*.92
    boots = (at[...,1] < .15)*on; belt = 0
    cloth = np.where(boots[...,None] > 0,np.clip(l[...,None]*.42,0,1)*np.array([1.0,.86,.72],'f4') if o['gain'] == 1 else l[...,None]*np.array([.30,.27,.24],'f4'),cloth)
    out = cloth+(col*np.array(o['skin'],'f4')-cloth)*skin[...,None]
    rough = .84-.30*skin-.22*boots; mark = np.clip(1-skin,0,1)*(1-boots)
    H = picture(o['head'],'head','color'); HN = picture(o['head'],'head','normal')
    if 'hair' in o:
        # Another colour of hair: by how yellow and how high on the head it is.
        ha = np.nan_to_num(spread(head['uv'],head['tri'],head['fit'],H.shape[0])); hl = light(H)
        top_ = np.maximum(step(1.735,1.765,ha[...,1]-.55*np.maximum(0,ha[...,2]-.10)),step(.03,.0,ha[...,2])*step(1.56,1.60,ha[...,1]))
        m = np.clip(top_,0,1)[...,None]; H = H+(np.clip(hl[...,None]*1.25*np.array(o['hair'],'f4')/.33,0,1)*.62-H)*m
    half = lambda a: a.reshape(a.shape[0]//2,2,a.shape[1]//2,2,-1).mean((1,3))
    colour = np.zeros((2048,3072,4),'f4'); detail = np.zeros((2048,3072,4),'f4'); detail[...,:2] = .5; detail[...,2] = .8
    colour[:,:2048,:3] = out; colour[:,:2048,3] = mark; detail[:,:2048,:2] = nor[...,:2]; detail[:,:2048,2] = rough
    colour[:1024,2048:,:3] = half(H); detail[:1024,2048:,:2] = half(HN)[...,:2]; detail[:1024,2048:,2] = .58
    for name,a in (('',colour),('-n',detail)): (np.clip(a,0,1)*255+.5).astype('u1').tofile(f"{OUT}/cast-{o['id']}{name}.raw")

# ---- one after the other ----------------------------------------------------
def main():
  os.makedirs(OUT,exist_ok=True)
  for o in CAST:
      if ONLY and o['id'] not in ONLY: continue
      print('##',o['id']); parts = []
      for part in ('body','head'):
          m = load(o[part],part); m['fit'],m['turned'] = refit(m,o['scale'],o.get('slim',1.)); parts.append(m)
          print('  ',part,len(m['pos']),'verts',len(m['tri']),'tris',m['fit'].min(0).round(3),m['fit'].max(0).round(3))
      body, head = parts
      hands = [k for n_,k in BONES.items() if n_.split('_')[0] in ('hand',*(('lowerarm','upperarm') if o.get('bare') else ()),'thumb','index','middle','ring','pinky','neck')]
      sheets(o,body,head,(body['w'][:,hands].sum(1) > .5).astype(float))
      acc = {k:[] for k in ('pos','nor','uv','joints','weights','kind','index')}; at = 0
      for m,kind,(x,y,s) in ((body,0,(0,0,2048)),(head,4,(2048,0,1024))):
          w = m['w']; jo = np.argsort(-w,1)[:,:4]; we = np.take_along_axis(w,jo,1); we = np.round(we/we.sum(1,keepdims=True)*255).astype(int); we[:,0] += 255-we.sum(1)
          uv = (np.array([x,y])+np.clip(m['uv'],0,1)*s)/np.array([3072,2048])
          for k,v in (('pos',m['fit'].astype('<f4')),('nor',np.round(np.c_[m['turned'],np.zeros(len(w))]*127).astype('i1')),('uv',np.round(uv*65535).astype('<u2')),('joints',jo.astype('u1')),('weights',we.astype('u1')),('kind',np.full(len(w),kind,'u1')),('index',(m['tri'].ravel()+at).astype('<u2'))): acc[k].append(v)
          at += len(w)
      blob = b''; meta = {}
      for k,v in acc.items():
          a = np.concatenate(v); blob += b'\0'*(-len(blob)%4); meta[k] = [len(blob),int(a.size)]; blob += a.tobytes()
      text = json.dumps(dict(body=meta),separators=(',',':')).encode(); text += b' '*(-(len(text)+4)%4)
      open(f"{OUT}/cast-{o['id']}.bin",'wb').write(struct.pack('<I',len(text))+text+blob); print('  bytes',len(blob))
if __name__ == '__main__': main()
