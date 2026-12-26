"""The soldier the player is (src/soldier): "S.W.A.T. Operator" by jeandiz, CC BY 4.0
(data/street/CREDITS.md), cut into a body on the game's own bone names, a rifle and its
magazine, and how the hands hold it. The sheets are made by sheets.mjs, on the same plan.
usage: python pack.py SWAT.glb data/street/soldier.bin   (needs numpy; Blender's own Python has it)"""
import json, struct, sys, numpy as np
src, out = sys.argv[1:3]
b = open(src,'rb').read(); n = struct.unpack('<I',b[12:16])[0]
j = json.loads(b[20:20+n]); B = b[28+n:]
V, A, N = j['bufferViews'], j['accessors'], j['nodes']
def acc(i):
    a = A[i]; v = V[a['bufferView']]; c = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    t = np.dtype({5126:'f4',5123:'u2',5121:'u1',5125:'u4'}[a['componentType']])
    o = v.get('byteOffset',0)+a.get('byteOffset',0); s = v.get('byteStride') or c*t.itemsize
    r = np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o),(a['count'],c*t.itemsize),(s,1))
    return np.ascontiguousarray(r).view(t).reshape(-1,c)
def rot(q):
    x,y,z,w = q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def quat(m):
    k = np.array([[m[0,0]-m[1,1]-m[2,2],0,0,0],[m[0,1]+m[1,0],m[1,1]-m[0,0]-m[2,2],0,0],[m[0,2]+m[2,0],m[1,2]+m[2,1],m[2,2]-m[0,0]-m[1,1],0],
        [m[2,1]-m[1,2],m[0,2]-m[2,0],m[1,0]-m[0,1],m[0,0]+m[1,1]+m[2,2]]])/3
    w,v = np.linalg.eigh(k); q = v[:,-1]
    return q if q[3] >= 0 else -q
# The clip's first frame: standing at ease with the rifle, which hangs in the scene where the hands are.
posed = {}
for ch in j['animations'][0]['channels']:
    s = j['animations'][0]['samplers'][ch['sampler']]
    posed.setdefault(ch['target']['node'],{})[ch['target']['path']] = acc(s['output'])[0]
def local(i, anim):
    x = {**N[i],**(posed.get(i,{}) if anim else {})}
    if 'matrix' in x and i not in posed: return np.array(x['matrix'],float).reshape(4,4).T
    m = np.eye(4)
    if 'rotation' in x: m[:3,:3] = rot(np.array(x['rotation'],float))
    if 'scale' in x: m[:3,:3] = m[:3,:3]*np.array(x['scale'],float)
    if 'translation' in x: m[:3,3] = x['translation']
    return m
par = {c:i for i,x in enumerate(N) for c in x.get('children',[])}
def world(i):
    m = local(i,True)
    while i in par: i = par[i]; m = local(i,True)@m
    return m
def stiff(m):
    r = np.eye(4); r[:3,:3] = m[:3,:3]/np.linalg.norm(m[:3,:3],axis=0); r[:3,3] = m[:3,3]; return r

S = j['skins'][0]; ibm = acc(S['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
raw = [N[i]['name'].split(':')[-1].rsplit('_',1)[0] for i in S['joints']]
fixed = {'Hips':'hip','Spine':'spine_01','Spine1':'spine_02','Spine2':'spine_03','Neck':'neck','Head':'head','HeadTop_End':'head_end'}
limb = {'Shoulder':'shoulder','Arm':'upperarm','ForeArm':'lowerarm','Hand':'hand','UpLeg':'upperleg','Leg':'lowerleg','Foot':'foot','ToeBase':'ball','Toe_End':'foot_end'}
def named(r):
    if r in fixed: return fixed[r]
    for side,s in (('Left','_l'),('Right','_r')):
        if r.startswith(side):
            r = r[len(side):]
            if r in limb: return limb[r]+s
            return r[4:-1].lower()+'_0'+r[-1]+s
    return 'root'
names = [named(r) for r in raw]
shift = np.eye(4); shift[0,3] = -.0321     # the model stands a little off its own middle
bind = [stiff(shift@np.linalg.inv(m)) for m in ibm]
parents = [S['joints'].index(par[i]) if par.get(i) in S['joints'] else -1 for i in S['joints']]
skins = [world(i)@m for i,m in zip(S['joints'],ibm)]
bones = [stiff(world(i)) for i in S['joints']]

# Where each material's picture lies on the sheet: x, y, size of 4096 x 2048 (sheets.mjs has the same).
plan = json.load(open(__file__.rsplit('/',1)[0]+'/plan.json'))
KIND = {'uniform':1,'boots':2,'helmet':3,'face':4,'eyes':5,'mask':6,'night_vis_goggles':7,'pouch':8,'lambert1.003':8,'gloves':9,'patch':10}
CLOTH = {'Object_75','Object_37','Object_63'}
def placed(uv, idx, slot):
    x,y,s = plan[slot]; uv = uv.astype(float).copy()
    # Tiled over the edge: each face back into the one picture.
    tri = idx.reshape(-1,3); low = np.floor(uv[tri].min(1)+1e-4)
    first = {}
    for t,l in zip(tri,low):
        for v in t: first.setdefault(int(v),l)
    move = np.array([first.get(i,(0,0)) for i in range(len(uv))]); uv = np.clip(uv-move,0,1)
    uv = (np.array([x,y])+2+uv*(s-4))/np.array([4096,2048])
    return np.round(uv*65535).astype('<u2')
def prim(i): return j['meshes'][N[i]['mesh']]['primitives'][0]

body = dict(pos=[],nor=[],uv=[],joints=[],weights=[],kind=[],index=[]); at = 0
def add(pos,nor,uv,jo,we,kind,idx):
    global at
    we = np.round(we/we.sum(1,keepdims=True)*255).astype(int); we[np.arange(len(we)),we.argmax(1)] += 255-we.sum(1)
    for k,v in zip(body,(pos.astype('<f4'),nor,uv,jo.astype('u1'),we.astype('u1'),np.full(len(pos),kind,'u1'),(idx+at).astype('<u2'))): body[k].append(v)
    at += len(pos)
unit = lambda v: v/np.maximum(1e-9,np.linalg.norm(v,axis=1,keepdims=True))
i8 = lambda v: np.round(np.c_[unit(v),np.zeros(len(v))]*127).astype('i1')
cloth = []
for i,x in enumerate(N):
    if 'skin' not in x: continue
    p = prim(i); mat = j['materials'][p['material']]['name']; at_ = p['attributes']
    pos, nor, idx = acc(at_['POSITION']).astype(float), acc(at_['NORMAL']), acc(p['indices']).ravel().astype(int)
    jo, we = acc(at_['JOINTS_0']), acc(at_['WEIGHTS_0']).astype(float)
    kind = 0 if x['name'] in CLOTH else KIND[mat]
    slot = {'uniform':'uniform','lambert1.003':'lambert'}.get(mat,mat)
    if slot != 'uniform' or True: pass
    add(pos+shift[:3,3],i8(nor),placed(acc(at_['TEXCOORD_0']),idx,slot),jo,we,kind,idx)
    if mat == 'uniform': cloth.append((pos,jo,we))
# The badges hang in the scene where the posed cloth is: back onto it, as it was bound.
cp = np.concatenate([c[0] for c in cloth]); cj = np.concatenate([c[1] for c in cloth]); cw = np.concatenate([c[2] for c in cloth])
K = np.array(skins); M = np.einsum('vk,vkab->vab',cw,K[cj]); seen = np.einsum('vab,vb->va',M,np.c_[cp,np.ones(len(cp))])[:,:3]
for i,slot in ((148,'badge_arm'),(150,'badge_back')):
    p = prim(i); m = world(i); pos = acc(p['attributes']['POSITION']); nor = acc(p['attributes']['NORMAL']); idx = acc(p['indices']).ravel().astype(int)
    q = (m@np.c_[pos,np.ones(len(pos))].T).T[:,:3]; d = unit((m[:3,:3]@nor.T).T)
    # One place's cloth carries the whole badge, so it stays flat.
    near = np.argmin(np.linalg.norm(seen-q.mean(0),axis=1)); back = np.linalg.inv(M[near])
    pos = (back@np.c_[q,np.ones(len(q))].T).T[:,:3]; nor = unit((back[:3,:3]@d.T).T)
    out_ = unit(nor.mean(0)[None])[0]; up = np.array([0,1,0])-out_*out_[1]; up /= np.linalg.norm(up); right = np.cross(up,out_)
    c = pos-pos.mean(0); u, v = c@right, c@up
    uv = np.c_[(u-u.min())/np.ptp(u),1-(v-v.min())/np.ptp(v)]
    print(slot,pos.mean(0),out_,'size',np.ptp(u),np.ptp(v))
    add(pos+shift[:3,3]+out_*.002,i8(nor),placed(uv,idx,slot),np.repeat(cj[near][None],len(pos),0),np.repeat(cw[near][None],len(pos),0),10,idx)

# The rifle in its own frame: +Z down the barrel, +Y up, metres, the origin over the grip.
gun = dict(pos=[],nor=[],uv=[],kind=[],index=[]); mag = dict(pos=[],nor=[],uv=[],kind=[],index=[])
G = world(142); scale = np.linalg.norm(G[:3,0]); turn = np.array([[1,0,0],[0,0,-1],[0,1,0]],float)
slots = {142:('lambert',11),143:('receiver',11),144:('stock',11),145:('rail',11),146:('sight',12)}
for i,(slot,kind) in slots.items():
    p = prim(i); pos = acc(p['attributes']['POSITION']); nor = acc(p['attributes']['NORMAL']); idx = acc(p['indices']).ravel().astype(int)
    uv = placed(acc(p['attributes']['TEXCOORD_0']),idx,slot); tri = idx.reshape(-1,3); own = np.zeros(len(tri),bool)
    if i == 142:
        key = np.round(pos*2e4).astype(np.int64); _,w = np.unique(key,axis=0,return_inverse=True); w = w.ravel(); root = np.arange(w.max()+1)
        def f(a):
            while root[a] != a: root[a] = root[root[a]]; a = root[a]
            return a
        for t in w[tri]: r = f(t[0]); root[f(t[1])] = r; root[f(t[2])] = r
        lab = np.array([f(x) for x in w])
        for l in np.unique(lab):
            s = pos[lab == l]
            if s[:,1].min() > -.06 and s[:,1].max() < .04 and s[:,2].min() > -.03 and abs(s[:,0]).max() < .014: own |= lab[tri[:,0]] == l
    for part,faces in ((gun,tri[~own]),(mag,tri[own])):
        if not len(faces): continue
        used,inv = np.unique(faces,return_inverse=True); base = sum(map(len,part['pos']))
        part['pos'].append((pos[used]@turn.T*scale).astype('<f4')); part['nor'].append(i8(nor[used]@turn.T)); part['uv'].append(uv[used])
        part['kind'].append(np.full(len(used),kind,'u1')); part['index'].append((inv.ravel()+base).astype('<u2'))
hold = np.eye(4); hold[:3,:3] = G[:3,:3]/scale@turn.T; hold[:3,3] = G[:3,3]
inv = np.linalg.inv(hold); grip = {}
at_bone = {n:k for k,n in enumerate(names)}
for s in '_l','_r':
    m = inv@bones[at_bone['hand'+s]]
    fingers = {}
    for k,nm in enumerate(names):
        if nm.endswith(s) and nm.split('_')[0] in ('thumb','index','middle','ring','pinky'):
            fingers[nm] = quat(np.linalg.inv(bones[parents[k]])[:3,:3]@bones[k][:3,:3]).round(5).tolist()
    grip[s] = dict(at=m[:3,3].round(5).tolist(),turn=quat(m[:3,:3]).round(5).tolist(),fingers=fingers)
# How the rifle hangs at ease, by the chest.
chest = np.linalg.inv(bones[at_bone['spine_03']])@hold

blob = b''; meta = {}
def put(part):
    global blob
    r = {}
    for k,v in part.items():
        a = np.concatenate(v); blob += b'\0'*(-len(blob)%4); r[k] = [len(blob),int(a.size)]; blob += a.tobytes()
    r['n'] = int(sum(map(len,part['pos']))); return r
meta = dict(body=put(body),gun=put(gun),mag=put(mag),bones=[dict(name=n,parent=p,rest=m.T.ravel().round(6).tolist()) for n,p,m in zip(names,parents,bind)],
    grip=grip,ease=chest.T.ravel().round(5).tolist())
head = json.dumps(meta,separators=(',',':')).encode(); head += b' '*(-(len(head)+4)%4)
open(out,'wb').write(struct.pack('<I',len(head))+head+blob)
g = np.concatenate(gun['pos']); m = np.concatenate(mag['pos'])
print('body',at,len(np.concatenate(body['index']))//3,'gun',len(g),g.min(0),g.max(0),'mag',len(m),m.min(0),m.max(0),'bytes',len(head)+len(blob))
print({s:(grip[s]['at'],grip[s]['turn']) for s in grip}); print(names); print('ease',chest.round(3))
