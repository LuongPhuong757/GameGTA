"""Vạc, Kền and Nhạn, the old squad: each a body and a head of Microsoft's Rocketbox avatars
(MIT, data/street/CREDITS.md) on the soldier's bones, and what is theirs alone made here:
Vạc's hood, scarf, belt and torn cloth, Kền's plates and beard, Nhạn's straps, sheaths and the
mask that comes off. `-q`: the same in the green the squad once wore, for the film.
The sheets are laid out as heroes.py has them, with a fifth square for clothes from elsewhere.
usage: Blender -b -P tools/soldier/flock.py -- ROCKETBOX_DIR data/street/soldier.bin OUT_DIR [ONLY]"""
import os, sys, json, struct, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from cast import *
import cast, heroes, beauty
from heroes import Wear, W, H, CELL, STUFF, around, front
unit = cast.unit
SMILE = {'HB_07_MouthSmile':.12,'SR_34_Mouth_Smile_Left':.78,'SR_35_Mouth_Smile_Right':.88,'CheekSquintLeft':1.0,'CheekSquintRight':1.0,'EyeSquintLeft':.55,'EyeSquintRight':.55}
LEAN, HUGE, SLIGHT = dict(trunk=.93,arm=.86,leg=.95), dict(trunk=1.13,arm=1.17,leg=1.13,neck=1.14,hand=1.06), dict(trunk=.95,arm=.90,leg=.95)
WHO = [
  dict(id='vac',body='Male_Adult_15',head='Male_Adult_09',girth=LEAN,extra=[('Male_Adult_18','hood'),('Gardener_Male_01','boots')]),
  dict(id='ken',body='Military_Male_04',head='Business_Male_02',girth=HUGE,mien=SMILE,big=1.05,extra=[]),
  dict(id='nhan',body='Female_Adult_07',head='Sports_Female_02',girth=SLIGHT,big=1.04,extra=[]),
  dict(id='vac-q',body='Military_Male_05',head='Male_Adult_09',girth=LEAN,extra=[('Military_Male_02','cap')]),
  dict(id='ken-q',body='Military_Male_05',head='Business_Male_02',girth=HUGE,mien=SMILE,big=1.05,extra=[('Military_Male_02','cap')]),
  dict(id='nhan-q',body='Security_Female_01',head='Sports_Female_02',girth=SLIGHT,big=1.04,extra=[('Military_Male_02','cap')]),
]
# Three heads as they came, and all black of hair and dark of eye; moulded a little: he leaner and more
# tired, he broader, she sharper.
beauty.LOOKS['vac'] = beauty.natural([('push',(42,-46,6),8,28,(-2.6,0,-1.8)),('scale',(0,-48,5),28,80,(.955,1.03,.99)),('scale',(33,-1,-2),12,34,(1.,.93,1.)),('push',(24,-76,20),3,17,(.3,-1.2,-.3)),('neck',.06)],tone=(.715,.545,.425),toned=1.,iris=(.17,.09,.05),even=.12,flush=.12,rested=0.,brows=.9,lips=[.90,.84,.84],matt=.60)
beauty.LOOKS['ken'] = beauty.natural([('jaw',-.075,-.05),('wide',.035),('scale',(0,-42,30),12,34,(1.06,1.,.99)),('neck',-.06)],skull='Business_Male_04',tone=(.745,.565,.435),toned=1.,iris=(.17,.09,.05),even=.2,flush=.2,rested=.3,brows=1.,lips=[.95,.86,.85],matt=.52)
beauty.LOOKS['nhan'] = beauty.natural([('scale',(0,-40,28),11,30,(.95,.97,.97)),('jaw',.055,.03),('scale',(33,-1,-2),17,40,(1.03,1.03,1.02))],tone=(.815,.635,.505),toned=1.,iris=(.17,.09,.05),even=.35,flush=.2,rested=.5,brows=.9,lips=[1.0,.88,.87])

# ---- bodies ------------------------------------------------------------------
def stout(m, g):
    """Thicker or thinner about its own bones, no longer nor shorter."""
    J, p, w = m['joints'], m['pos'], m['w']; out = np.zeros_like(p)
    ys, zs = zip(*sorted((J[k][1],J[k][2]) for k in ('Pelvis','Spine1','Spine2','Neck','Head')))
    def about(a, b, k):
        d = b-a; t = np.clip(((p-a)@d)/(d@d),0,1)[:,None]; c = a+t*d; return c+(p-c)*k
    trunk = np.c_[np.zeros(len(p)),p[:,1],np.interp(p[:,1],ys,zs)]
    for n,b in BONES.items():
        on = w[:,b] > 0
        if not on.any(): continue
        k, s = n.split('_')[0], ('R ' if n.endswith('_r') else 'L ')
        if k in ('hip','spine'): q = trunk+(p-trunk)*[g['trunk'],1,g['trunk']]
        elif k == 'shoulder': q = trunk+(p-trunk)*[1,1,g['trunk']]
        elif k == 'neck': q = trunk+(p-trunk)*[g.get('neck',1),1,g.get('neck',1)]
        elif k == 'upperarm': q = about(J[s+'UpperArm'],J[s+'Forearm'],g['arm'])
        elif k == 'lowerarm': q = about(J[s+'Forearm'],J[s+'Hand'],g['arm'])
        elif k in ('hand','thumb','index','middle','ring','pinky'): q = J[s+'Hand']+(p-J[s+'Hand'])*g.get('hand',1)
        elif k == 'upperleg': q = about(J[s+'Thigh'],J[s+'Calf'],g['leg'])
        elif k == 'lowerleg': q = about(J[s+'Calf'],J[s+'Foot'],g['leg'])
        elif k in ('foot','ball'): q = p*[1,1,1]+(p-J[s+'Foot'])*[(g['leg']-1)*.6,0,0]
        else: q = p
        out[on] += w[on,b:b+1]*q[on]
    m['pos'] = out/w.sum(1,keepdims=True); return m
def pieces(m):  # which of its loose parts each triangle is of
    key = np.unique(np.round(m['pos']*1e4).astype(int),axis=0,return_inverse=True)[1].ravel(); up = np.arange(key.max()+1); t = key[m['tri']]
    while 1:
        low = up[t].min(1); new = up.copy()
        for k in range(3): np.minimum.at(new,t[:,k],low)
        new = new[new]
        if (new == up).all(): return up[t[:,0]]
        up = new
def only(m, keep):  # its triangles where `keep`, and the points they need
    t = m['tri'][keep]; used, inv = np.unique(t,return_inverse=True); return dict(m,tri=inv.reshape(-1,3),**{k:m[k][used] for k in ('pos','nor','uv','w','fit','turned','hand') if k in m})
def closed(m):  # where a tail of hair was cut off: drawn together over the hole
    key = np.unique(np.round(m['fit']*1e4).astype(int),axis=0,return_inverse=True)[1].ravel(); t = m['tri']; e = np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); k = key[e]; have = set(map(tuple,k.tolist())); q = m['fit']-EYES
    rim = np.array([a for a,b in zip(e,k) if (b[1],b[0]) not in have and (q[a][:,2] < -.13).all() and (q[a][:,1] > -.14).all()]).reshape(-1,2)
    if len(rim) < 3: return
    n = len(m['fit']); on = np.unique(rim); c = len(on); print('   closed',len(rim))
    for x in ('pos','nor','uv','w','fit','turned','hand'):
        if x in m: a = m[x][on]; a = np.concatenate([a,a.mean(0,keepdims=True)]) if x != 'uv' else np.repeat(m[x][on[:1]],c+1,0); m[x] = np.concatenate([m[x],a])
    m['turned'][n+c] = unit(m['turned'][n+c]); q = n+np.searchsorted(on,rim); m['tri'] = np.concatenate([t,np.c_[q[:,::-1],np.full(len(q),n+c)]])
def under(tree, m, C, gap=.006):  # what would stand out through a hood or a cap lies beneath it
    n = 0
    for i,p in enumerate(m['fit']):
        d = p-C; r = np.linalg.norm(d); hit = tree.ray_cast(Vector(C),Vector(d/r),.4)
        if hit[0] is not None and r > hit[3]-gap: m['fit'][i] = C+d/r*(hit[3]-gap); n += 1
    print('   pressed',n)

# ---- things worn -------------------------------------------------------------
class Kit(Wear):
    def near(self, body, rigid=None):
        """Weights as the cloth beneath has them; `rigid`: one of these bones, all alike."""
        if rigid: return lambda p: np.tile(sum(np.eye(len(self.bones))[self.bones[n]]*k for n,k in rigid.items()),(len(p),1))
        kd = KDTree(len(body['fit'])); [kd.insert(Vector(p),i) for i,p in enumerate(body['fit'])]; kd.balance()
        return lambda p: np.array([sum(body['w'][i]/(d+.004) for _,i,d in kd.find_n(Vector(q),4)) for q in p])
    def around(self, tree, path, half, off, stuff, weight, axis=lambda y: np.zeros(2), n=28, wrap=False, flare=0.):
        """A strap laid on the body: `path`: angles from the front, and heights; `half` its width."""
        path = np.array(path,float); s = np.r_[0,np.cumsum(np.hypot(np.diff(path[:,0])*.15,np.diff(path[:,1])))]; u = np.linspace(0,s[-1],n); q, y = np.interp(u,s,path[:,0]), np.interp(u,s,path[:,1])
        def reach(q, y):
            c = axis(y); d = Vector((np.sin(q),0,np.cos(q))); o = Vector((c[0],y,c[1])); hit = tree.ray_cast(o+d*.5,-d,.5); return .5-hit[3] if hit[0] else np.nan
        dq, dy = np.gradient(q)*.15, np.gradient(y); l = np.hypot(dq,dy); a, b = -dy/l/.15, dq/l; rows = []
        for e in (-1,-.86,.86,1):
            Q, Y = q+a*half*e, y+b*half*e; r = np.array([reach(*v) for v in zip(Q,Y)]); r = np.where(np.isnan(r),np.nanmedian(r),r); r = np.maximum(r,np.convolve(np.pad(r,2,mode='wrap' if wrap else 'edge'),np.ones(5)/5,'valid')) ; r = np.convolve(np.pad(r,1,mode='wrap' if wrap else 'edge'),np.ones(3)/3,'valid')
            c = np.array([axis(v) for v in Y]); r = r+(off if abs(e) < 1 else .0)+flare; rows.append(np.stack([c[:,0]+np.sin(Q)*r,Y,c[:,1]+np.cos(Q)*r],-1))
        P = np.array(rows)
        if wrap: P[:,-1] = P[:,0]
        self.grid(P,stuff,weight,wrap); return self.facing(np.r_[axis(float(np.mean(y)))[0],np.mean(y),axis(float(np.mean(y)))[1]])
    def facing(self, c):  # the last part's faces turned outward from c
        m = self.parts[-1]; t = m['tri']; f = m['fit'][t]; g = np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0]); d = f.mean(1)-c; d[:,1] *= .1
        if (g*d).sum() < 0: m['tri'] = t[:,[0,2,1]]; m['turned'] = -m['turned']
        return self
    def plate(self, tree, at, stuff, weight, rows=5, cols=7, off=.012, thick=.014, stiff=True, belly=0.):
        """A hard plate before the body: `at(u, v)` gives, for u and v in -1..1, a point far out and the way in; its edges turn in."""
        U, V = np.r_[-1,np.linspace(-1,1,cols),1], np.r_[-1,np.linspace(-1,1,rows),1]; O = np.array([[at(u,v)[0] for u in U] for v in V]); D = np.array([[unit(np.array(at(u,v)[1],float)) for u in U] for v in V]); R = np.full(O.shape[:2],np.nan)
        for i in range(len(V)):
            for j in range(len(U)): hit = tree.ray_cast(Vector(O[i,j]),Vector(D[i,j]),.6); R[i,j] = hit[3] if hit[0] else np.nan
        x, y = np.meshgrid(U,V); ok = ~np.isnan(R); B = lambda x,y: np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
        if stiff: k = np.linalg.lstsq(B(x[ok],y[ok]),R[ok],rcond=None)[0]; F = B(x,y)@k; F = F-np.percentile((F-R)[ok],92)
        else: F = np.where(ok,R,np.nanmedian(R))
        edge = np.zeros_like(F); edge[[0,-1]] = 1; edge[:,[0,-1]] = 1; P = O+D*(F-off-belly*(1-x*x)*(1-y*y)+edge*thick)[...,None]
        self.grid(P,stuff,weight); m = self.parts[-1]; t = m['tri']; f = m['fit'][t]
        if (np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])*-D.reshape(-1,3)[t].mean(1)).sum() < 0: m['tri'] = t[:,[0,2,1]]; m['turned'] = -m['turned']
        return self
    def limb(self, tree, a, b, out, t, wide, stuff, weight, **k):
        """A plate about a limb from a to b, over `t` of its length, its middle towards `out`, `wide` to each side."""
        a, b, d = np.array(a), np.array(b), unit(np.array(b)-np.array(a)); x = unit(np.array(out,float)-d*(np.array(out,float)@d)); z = np.cross(d,x)
        def at(u, v): q = u*wide; w = x*np.cos(q)+z*np.sin(q); return a+(b-a)*(t[0]+(t[1]-t[0])*(v+1)/2)+w*.35, -w
        return self.plate(tree,at,stuff,weight,**k)
    def slab(self, c, long, across, size, stuff, weight, taper=1.):
        """A box: along `long`, `across`; size half each way."""
        l = unit(np.array(long,float)); a = unit(np.array(across,float)-l*(np.array(across,float)@l)); n = np.cross(l,a); hl, ha, hn = size; ring = np.array([[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],float); P = []
        for t,k in ((-1,0),(-1,.88),(-.95,1),(.95,taper),(1,taper*.88),(1,0)): P.append([np.array(c)+l*hl*t+a*ha*k*x+n*hn*k*y for x,y in ring])
        self.grid(np.array(P),stuff,weight,True); m = self.parts[-1]; f = m['fit'][m['tri']]; g = np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])
        if (g*(f.mean(1)-np.array(c))).sum() < 0: m['tri'] = m['tri'][:,[0,2,1]]
        # Its sides are flat: each corner's turn is that of the box.
        m['turned'] = unit(np.where(np.linalg.norm(m['turned'],axis=1,keepdims=True) > .01,(m['fit']-np.array(c))@np.stack([l/hl,a/ha,n/hn],1)**1@np.stack([l,a,n]),l)); return self

def vac(o, k, body, trunk, T):
    near = k.near(body); chest = k.near(trunk)
    k.around(T['trunk'],[(q,1.045+.004*np.cos(q)) for q in np.linspace(-np.pi,np.pi,41)],.021,.007,'leather',chest,n=41,wrap=True)
    c = front(T['trunk'],0,1.046)+np.array([0,0,.010]); k.slab(c,[1,0,0],[0,1,0],(.024,.026,.004),'steel',chest)
    k.around(T['trunk'],[(-.36,1.40),(-.15,1.33),(.35,1.20),(1.0,1.09),(1.5,1.05)],.017,.007,'leather',chest,n=18); k.around(T['trunk'],[(-3.0,1.25),(-3.9,1.12),(-4.78,1.05)],.017,.007,'leather',chest,n=12)
    for x,s in ((.105,1),(-.125,1.15)): c = front(T['trunk'],x,1.0)+np.array([0,0,.018]); k.slab(c,[0,-1,0],[1,0,0],(.045*s,.032*s,.020),'pouch',chest)
    # The scarf, twice about the neck and one end hanging, torn off.
    neck = np.array([0,1.52,.03])
    for y,r0,fat,lean,phase in ((1.545,.014,.030,.016,0.),(1.508,.030,.034,.024,1.7)):
        q, r = around(T['body'],y,neck); r = np.minimum(np.convolve(np.pad(r[:-1],6,mode='wrap'),np.ones(13)/13,'valid'),.115); r = np.r_[r,r[0]]; line = np.stack([neck[0]+np.sin(q)*(r+r0),y-lean*np.cos(q)+.007*np.sin(3*q+phase),neck[2]+np.cos(q)*(r+r0)],-1); line[-1] = line[0]; line = line[::2]
        k.tube(line,fat*(1+.12*np.sin(5*np.linspace(0,2*np.pi,len(line))+phase)),'scarf',lambda p: k.near(trunk,dict(spine_03=.6,neck=.4))(p),7,True)
    rows = []
    for t in np.linspace(0,1,8):
        y = 1.50-.36*t; x = -.055-.020*t+.005*np.sin(8*t); half = .036+.020*t
        rows.append([front(T['trunk'],x+u*half,min(y,1.44))*[1,0,1]+np.array([0,y,.016+.006*np.sin(u*4.5+5*t)+.020*(1-t)]) for u in np.linspace(-1,1,6)])
    k.grid(np.array(rows)[:,::-1],'scarf-end',chest); k.grid(np.array(rows)-np.array([0,0,.004]),'scarf-end',chest)
    # A torn cloth over the shoulders and down the back.
    P = []
    for t in np.linspace(0,1,8):
        row = []
        for u in np.linspace(-1,1,9):
            q = np.pi+u*(.95-.10*t); y = 1.47-.66*t-.03*abs(u)**2*(1-t); hit = T['all' if y > 1.43 else 'trunk'].ray_cast(Vector((np.sin(q)*.6,y,.02+np.cos(q)*.6)),Vector((-np.sin(q),0,-np.cos(q))),.6); r = .6-hit[3] if hit[0] else .16
            r = max(r,.06)+.016+.045*t+.008*np.sin(u*9+2*t)*min(1,t*3); row.append([np.sin(q)*r,y,.02+np.cos(q)*r])
        P.append(row)
    P = np.array(P); P[1:-1] = (P[:-2]+2*P[1:-1]+P[2:])/4; k.grid(P,'cape',chest); k.facing(np.array([0,1.2,.02])); k.grid(P[:,::-1]+unit(np.array([0,1.2,.02])-P)[:,::-1]*.004,'cape',chest); k.parts[-1]['uv'][:,0] = k.parts[-2]['uv'].reshape(8,9,2)[:,::-1,0].ravel()

def ken(o, k, body, trunk, T):
    rigid = lambda **b: k.near(None,b); f = lambda w0, w1, y0, y1, side: lambda u, v: (np.array([u*(w0+(w1-w0)*(v+1)/2),y0+(y1-y0)*(v+1)/2,.6*side]),np.array([0,0,-side]))
    chest, belly = rigid(spine_03=1), rigid(spine_01=.4,spine_02=.6)
    k.plate(T['body'],f(.150,.175,1.44,1.24,1),'plate',chest,5,9,.012,.020); k.plate(T['body'],f(.150,.125,1.215,1.09,1),'plate',belly,4,7,.010,.018)
    k.plate(T['body'],f(.165,.165,1.46,1.16,-1),'plate',chest,6,7,.010,.020)
    # A collar that stands, open before the throat.
    P = []; q = np.linspace(.62,2*np.pi-.62,17); r = .118
    for h,e in ((0,0),(.052,.016),(.058,.012),(.052,.006),(.0,-.008)): P.append([[np.sin(a)*(r+e),1.485+h-.020*np.cos(a)+.012*(1-abs(np.cos(a))),.012+np.cos(a)*(r*.98+e)] for a in q])
    k.grid(np.array(P),'plate',chest); k.facing(np.array([0,1.5,.012]))
    for s,S in ((1,'l'),(-1,'r')):
        a, e, h = P_(f'upperarm_{S}'), P_(f'lowerarm_{S}'), P_(f'hand_{S}'); out = np.array([s*.55,.83,-.05])
        k.limb(T['arm'+S],a,e,out,(-.12,.40),1.45,'plate',rigid(**{f'upperarm_{S}':1}),off=.022,thick=.022,rows=5,cols=7,belly=.012); k.limb(T['arm'+S],a,e,out,(.36,.72),1.15,'plate',rigid(**{f'upperarm_{S}':1}),off=.010,thick=.016,rows=3,cols=6)
        k.limb(T['arm'+S],e,h,out,(.18,.80),1.05,'plate',rigid(**{f'lowerarm_{S}':1}),off=.009,thick=.014,rows=4,cols=6)
        t, c = P_(f'upperleg_{S}'), P_(f'lowerleg_{S}'); k.limb(T['leg'+S],t,c,[s*.55,0,.83],(.20,.70),.95,'plate',rigid(**{f'upperleg_{S}':1}),off=.012,thick=.016,rows=4,cols=6)
        g = P_(f'foot_{S}'); k.limb(T['leg'+S],c,g,[s*.12,0,1],(.20,.78),.95,'plate',rigid(**{f'lowerleg_{S}':1}),off=.010,thick=.016,rows=4,cols=6)

def nhan(o, k, body, trunk, T):
    near = k.near(trunk); leather = 'leather'
    # Two straps crossed on the breast and one round it, a belt, and round the thighs what holds the sheaths.
    for s in (1,-1): k.around(T['trunk'],[(s*.72,1.43),(s*.45,1.36),(0,1.255),(-s*.7,1.16),(-s*1.25,1.12)],.013,.009,leather,near,n=16); k.around(T['trunk'],[(s*.72,1.43),(s*1.5,1.46),(s*2.4,1.41),(s*3.14,1.29),(s*4.1,1.17),(s*5.03,1.12)],.013,.009,leather,near,n=18)
    c = front(T['trunk'],0,1.255)+np.array([0,0,.008]); k.disc(c,[0,0,1],.022,.004,'steel',near,n=14)
    k.around(T['trunk'],[(q,1.035-.012*np.cos(q)) for q in np.linspace(-np.pi,np.pi,25)],.022,.008,leather,near,n=25,wrap=True); c = front(T['trunk'],0,1.025)+np.array([0,0,.012]); k.slab(c,[1,0,0],[0,1,0],(.022,.018,.004),'steel',near)
    for x in (-.085,.085): c = front(T['trunk'],x,1.012)+np.array([0,0,.016]); k.slab(c,[0,-1,0],[1,0,0],(.034,.026,.014),'pouch',near)
    # Two knives on her back, hilts up over the hips to either side; the pistol on the right thigh.
    spine = k.near(None,dict(spine_01=.5,spine_02=.5))
    for s in (1,-1):
        c = front(T['trunk'],s*.055,1.13,-1)+np.array([0,0,-.020]); d = np.array([s*.55,.83,0]); k.slab(c-d*.02,d,[.83,-s*.55,0],(.105,.021,.009),leather,spine,1.15); k.slab(c+d*.135,d,[.83,-s*.55,0],(.050,.013,.011),'grip',spine); k.slab(c+d*.086,d,[.83,-s*.55,0],(.004,.026,.011),'steel',spine)
    for s,S in ((1,'l'),(-1,'r')):
        a, b = P_(f'upperleg_{S}'), P_(f'lowerleg_{S}'); w = k.near(None,{f'upperleg_{S}':1}); axis = lambda y, a=a, b=b: (a+(b-a)*(a[1]-y)/(a[1]-b[1]))[[0,2]]
        for t in ((.30,.42) if s < 0 else (.36,)): y = a[1]+(b[1]-a[1])*t; k.around(T['leg'+S],[(q,y) for q in np.linspace(-np.pi,np.pi,17)],.011,.006,leather,w,axis,17,True)
        if s < 0:
            y = a[1]+(b[1]-a[1])*.34; c = axis(y); hit = T['leg'+S].ray_cast(Vector((c[0]-.4,y,c[1]+.02)),Vector((1,0,0)),.4); at = np.array(hit[0])+np.array([-.018,0,0]); k.slab(at,[0,-1,.10],[0,.1,1],(.085,.040,.017),leather,w,.72); k.slab(at+np.array([0,.095,-.012]),[0,1,-.35],[0,.35,1],(.036,.019,.013),'grip',w)
    # A flat sole of rubber under the boot, where a heel was.
    for S in 'lr':
        q = body['fit'][(body['fit'][:,1] < .10)&(body['w'][:,[v for n_,v in k.bones.items() if n_ in ('foot_'+S,'ball_'+S)]].sum(1) > .5)]; a, b = P_('foot_'+S), P_('ball_'+S); d = unit((b-a)*[1,0,1]); x = np.array([d[2],0,-d[0]]); u = q@d; lo, hi = u.min(), u.max(); rows = []
        for t in np.linspace(0,1,6):
            on = abs(u-(lo+(hi-lo)*t)) < .035; z = q[on]; v = z@x; mid, half = (v.min()+v.max())/2, (v.max()-v.min())/2+.003; half = max(half,.028); up = .058*(1-t)**1.3+.018; e = lo-.004+(hi-lo+.008)*t; rows.append([d*e+x*(mid+half*sx*(1 if h else .97))+np.array([0,h*up+.001,0]) for sx,h in ((-1,0),(-1,1),(1,1),(1,0),(-1,0))])
        rows = [[np.mean(rows[0][:4],0)]*5,*rows,[np.mean(rows[-1][:4],0)]*5]; k.grid(np.array(rows),'sole',k.near(None,{f'foot_{S}':.5,f'ball_{S}':.5}) if 0 else (lambda p, d=d, a=a, b=b, S=S: (lambda t: t*np.eye(len(k.bones))[k.bones['ball_'+S]]+(1-t)*np.eye(len(k.bones))[k.bones['foot_'+S]])(np.clip(((p-a)@d/((b-a)@d)-.75)/.5,0,1)[:,None]))); m = k.parts[-1]; f = m['fit'][m['tri']]; g = np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])
        if (g*(f.mean(1)-m['fit'].mean(0))).sum() < 0: m['tri'] = m['tri'][:,[0,2,1]]; m['turned'] = -m['turned']
    # The collar up over her neck; and the mask, by itself, last.
    neck = np.array([0,1.52,.03]); P = []
    for y,e in ((1.455,.010),(1.485,.007),(1.525,.007),(1.562,.0075),(1.569,.003)):
        up = y > 1.5; q, r = around(T['face' if up else 'all'],y,neck+np.array([0,0,.012*(y-1.455)/.1]),20); r = np.minimum(r,.095); w = np.pad(r[:-1],2,mode='wrap'); w = np.r_[w[0],np.max([w[:-2],w[1:-1],w[2:]],0),w[-1]] if up else w; r = np.r_[np.convolve(w,np.ones(5)/5,'valid'),0]; r[-1] = r[0]; P.append(np.stack([np.sin(q)*(r+e),np.full(len(q),y)-.010*np.cos(q)+.030*(1-np.cos(q))/2*(y < 1.46)+.012*(1-np.cos(q))/2*(1.46 < y < 1.49),neck[2]+np.cos(q)*(r+e)],-1))
    k.grid(np.array(P),'knit',k.near(body)); k.facing(np.array([0,1.5,.03]))
def mask(o, k, T):
    """From the bridge of the nose to under the chin, and back below the ears."""
    E = EYES; C = E+np.array([0,-.040,-.085]); P = []; Q = np.linspace(-1.75,1.75,21); low = np.linspace(0,1,9)
    for t in low:
        row = []
        for q in Q:
            c = max(0,np.cos(q)); top = E[1]-.026-.024*(1-c)**1.2; end = E[1]-.128+.045*(1-c)**1.3; y = top+(end-top)*t; o_ = np.array([C[0],y,C[2]+.02]); r = np.nan
            for e in (-.044,0,.044):
                for h_ in (-.005,0,.005):
                    d = Vector((np.sin(q+e),0,np.cos(q+e))); hit = T['face'].ray_cast(Vector(o_+np.array([0,h_,0]))+d*.3,-d,.3); r = np.fmax(r,.3-hit[3] if hit[0] else np.nan)
            row.append(r)
        P.append(row)
    R = np.array(P); R = np.where(np.isnan(R),np.nanmedian(R),R)
    for _ in range(3): Z = np.pad(R,1,mode='edge'); R = np.maximum(R,(Z[1:-1,1:-1]*4+Z[:-2,1:-1]+Z[2:,1:-1]+Z[1:-1,:-2]+Z[1:-1,2:])/8)
    out = []
    for i,t in enumerate(low):
        row = []
        for j,q in enumerate(Q): c = max(0,np.cos(q)); top = E[1]-.026-.024*(1-c)**1.2; end = E[1]-.128+.045*(1-c)**1.3; r = R[i,j]+(.0060 if 0 < i < 8 else .0025)-.012*max(0,t-.8)/.2; row.append([C[0]+np.sin(q)*r,top+(end-top)*t,C[2]+.02+np.cos(q)*r])
        out.append(row)
    k.grid(np.array(out),'mask','head'); k.facing(C)
def green(o, k, body, trunk, T):   # the squad's old dress: the falcon on the left arm, a plain belt
    a, e = P_('upperarm_l'), P_('lowerarm_l'); k.limb(T['arml'],a,e,[.62,.35,.70],(.34,.56),.42,'falcon',k.near(None,dict(upperarm_l=1)),rows=4,cols=5,off=.004,thick=.004)
    k.around(T['trunk'],[(q,1.045) for q in np.linspace(-np.pi,np.pi,37)],.022,.007,'leather',k.near(trunk),n=37,wrap=True); c = front(T['trunk'],0,1.045)+np.array([0,0,.011]); k.slab(c,[1,0,0],[0,1,0],(.024,.022,.004),'gold',k.near(trunk))
P_ = lambda n: np.array(P[n])

# ---- the sheets --------------------------------------------------------------
STUFF[STUFF.index('ribbons')] = 'plate'; STUFF[STUFF.index('board')] = 'cape'; STUFF[STUFF.index('glass')] = 'pouch'; STUFF[STUFF.index('lens')] = 'mask'; STUFF[STUFF.index('spare')] = 'grip'; STUFF[STUFF.index('cuff')] = 'scarf-end'; STUFF[STUFF.index('felt')] = 'sole'
def stuffs(o):
    who = o['id'].split('-')[0]; STUFF_ = list(STUFF); back = dict(plate='ribbons',cape='board',pouch='glass',mask='lens',grip='spare'); back.update({'scarf-end':'cuff','sole':'felt'})
    for a,b in back.items(): STUFF[STUFF.index(a)] = b
    c, d = heroes.stuffs(); STUFF[:] = STUFF_
    n = CELL; y, x = np.mgrid[0:n,0:n]/n; r = np.random.default_rng(11); grain = r.random((n,n)).astype('f4'); soft = lambda k: (lambda a: (a-a.min())/(a.max()-a.min()))(blur(r.random((n,n,1)).astype('f4'),k)[...,0]); g3 = lambda c_: np.array(c_)[None,None]
    def put(name, col, high=None, rough=.8, metal=0., deep=1., alpha=1.):
        k = STUFF.index(name); a = np.s_[k//4*n:(k//4+1)*n,k%4*n:(k%4+1)*n]; c[a][...,:3] = col; c[a][...,3] = alpha; d[a][...,:2] = .5
        if high is not None: gy, gx = np.gradient(high.astype('f4')); d[a][...,0] = .5-np.clip(gx*deep,-.45,.45); d[a][...,1] = .5+np.clip(gy*deep,-.45,.45)
        d[a][...,2] = rough; d[a][...,3] = metal
    fold = .5+.5*np.sin(2*np.pi*(x*5+.35*np.sin(2*np.pi*y*3))); weave = .5+.25*np.sin(x*n*1.6)+.25*np.sin(y*n*1.6); wear = soft(5); torn = (y < .80+.20*soft(3)-.10*abs(np.sin(x*31+4*wear)))
    if who == 'vac':
        fold = .5+.5*np.sin(2*np.pi*(y*3+.30*np.sin(2*np.pi*x*2)+.5*soft(20))); grey = g3([.335,.325,.315])*(.72+.30*fold[...,None])*(.86+.22*grain[...,None])*(.72+.45*wear[...,None]); put('scarf',grey,fold*4+grain*.5+wear*2,.95); fold = .5+.5*np.sin(2*np.pi*(x*3+.25*np.sin(2*np.pi*y*1.5)+.4*soft(20))); grey = g3([.335,.325,.315])*(.72+.30*fold[...,None])*(.86+.22*grain[...,None])*(.72+.45*wear[...,None]); put('scarf-end',grey,fold*4+grain*.5+wear*2,.95,alpha=torn)
        cloth = g3([.37,.31,.225])*(.62+.55*soft(14)[...,None])*(.92+.12*grain[...,None])*(1-.45*np.clip((y-.55)/.45,0,1)[...,None]*(.5+wear[...,None])); side = abs(x-.5)*2 < .97-.10*soft(4)*(y > .15); put('cape',np.clip(cloth,0,1),soft(9)*6+soft(4)*2+grain*.25,.94,alpha=(y < .74+.26*soft(5)-.16*abs(np.sin(x*23+3*wear)))*side)
        put('leather',g3([.17,.105,.062])*(.55+.7*soft(3)[...,None])+.02*grain[...,None],soft(2)*2,.55,0,1.4); seam = (abs(abs(x-.5)-.42) < .008)|(abs(y-.30) < .012); put('pouch',g3([.225,.165,.105])*(.55+.6*soft(4)[...,None])*(1-.5*seam[...,None]),soft(3)*3-seam*1.,.8)
    if who == 'ken':
        edge = np.minimum(np.minimum(x,1-x),np.minimum(y,1-y))-.05; worn = np.clip(1-edge/(.020+.045*soft(3)),0,1)*(edge < .09); nick = (soft(2) > .80)*(soft(9) > .52)*1.; bare = np.clip(np.maximum(worn*.9,nick*.75),0,1); scr = np.zeros((n,n))
        for _ in range(34): a0, b0, l, t = r.random()*n, r.random()*n, 10+50*r.random(), r.normal(.6,.5); s_ = np.linspace(0,l,80); i, j = (b0+s_*np.sin(t)).astype(int)%n, (a0+s_*np.cos(t)).astype(int)%n; scr[i,j] = .5+.5*r.random()
        bare = np.maximum(bare,scr*.7); rivet = np.zeros((n,n))
        for cx in (.13,.87):
            for cy in (.13,.87): rivet = np.maximum(rivet,np.clip(1-np.hypot(x-cx,y-cy)/.030,0,1))
        rib = (abs(y-.5) < .012)|(abs(y-.62) < .012); paint = g3([.365,.118,.058])*(.62+.42*soft(16)[...,None])*(1-.35*soft(5)[...,None]*np.clip(y*1.3-.3,0,1)[...,None])*(1-.45*rib[...,None]); col = paint+(g3([.42,.38,.35])*(.6+.5*grain[...,None])-paint)*bare[...,None]; col = col*(1-.35*((rivet > 0)&(rivet < .4)))[...,None]
        put('plate',col,np.minimum(rivet*3,1.4)*1.6-bare*.8-rib*1.5+soft(3)*.5,.60-.22*bare,bare*.75,1.2)
        put('leather',g3([.075,.058,.050])*(.6+.6*soft(3)[...,None]),soft(2)*2,.6)
    if who == 'nhan':
        put('leather',g3([.044,.041,.041])*(.8+.3*soft(6)[...,None])+.015*(abs(abs(y-.5)-.36) < .02)[...,None],soft(5)*1.5,.66,0,1.); put('pouch',g3([.045,.045,.050])*(.7+.5*soft(4)[...,None]),soft(3)*3,.8)
        rib = .5+.5*np.sin(x*2*np.pi*46); put('knit',g3([.030,.031,.036])*(.6+.6*rib[...,None]),rib*1.4,.92); wrap = .5+.5*np.sin(2*np.pi*(y*14)); put('grip',g3([.035,.034,.036])*(.5+.8*wrap[...,None]),wrap*2,.7)
        put('sole',g3([.030,.030,.032])*(.7+.5*grain[...,None]),(abs(np.sin(x*40)) > .7)*1.,.85)
        # The mask: black, a seam down the middle, and on its left cheek a swallow in one pale stroke.
        seam = abs(x-.5) < .008; pale = np.zeros((n,n),bool); X, Y = (x-.72)/.15, (.46-y)/.27; ax = abs(X); pale |= (ax < 1)&(abs(Y-(.35*ax-.55*ax*ax+.10)) < .17*(1-ax)**.8+.01); pale |= (Y < .10)&(Y > -.75)&(abs(ax-.30*(.10-Y)) < .07)
        weave2 = soft(2); put('mask',np.where(pale[...,None],g3([.72,.71,.67])*(.85+.15*weave2[...,None]),g3([.036,.037,.043])*(.75+.4*weave2[...,None])*(1-.4*seam[...,None])),weave2*.6-seam*1.5,.86)
    return c, d

# Real flags, names, ranks and badges of units on the library's uniforms: x0, x1, y0, y1 on the sheet, and how far off plain cloth lies.
MARKS = {
  'Military_Male_04': [(264,424,1078,1300,-162,30),(1624,1784,1078,1300,162,30),(1134,1200,1890,1946,-70,0)],
  'Military_Male_05': [(262,424,1032,1246,-160,62),(1626,1788,1032,1246,160,62),(996,1064,1200,1268,76,0),(808,950,1114,1168,20,-62)],
}
def unmarked(name, *sheets):
    """The same cloth with nothing on it: shaded as what lies round about, woven as what lies beside."""
    out = [a.copy() for a in sheets]; S = out[0].shape[0]; ys, xs = np.mgrid[0:S,0:S]; k = S/2048
    for x0,x1,y0,y1,dx,dy in MARKS.get(name,[]):
        x0, x1, y0, y1, dx, dy = [int(v*k) for v in (x0,x1,y0,y1,dx,dy)]; m = 90; Y, X = slice(y0-m,y1+m), slice(x0-m,min(S,x1+m)); inside = np.minimum.reduce([ys[Y,X]-y0,y1-ys[Y,X],xs[Y,X]-x0,x1-xs[Y,X]]); on = np.clip(inside/8+1,0,1)[...,None]; free = (inside < -4).astype('f4')[...,None]
        for a in out:
            here = a[Y,X].astype('f4'); there = a[y0-m+dy:y1+m+dy,x0-m+dx:min(S,x1+m)+dx].astype('f4'); low = np.zeros_like(here); done = np.zeros_like(free)
            for r in (10,22,48): w = blur(free,r); q = np.clip((w-.02)/.10,0,1)*(1-done); low += blur(here*free,r)/np.maximum(w,1e-4)*q; done = done+q
            a[Y,X] = here+(low/np.maximum(done,1e-4)+there-blur(there,20)-here)*on
    return out

def cloth(o, who, body, col, nor):
    """The dress of one of them: what was there dyed, its marks off it."""
    col, nor = unmarked(o['body'],col,nor)
    S = col.shape[0]; at = np.nan_to_num(spread(body['uv'],body['tri'],body['fit'],S)); l = light(col); on = (at[...,1] != 0).astype('f4'); hand = o['hand']; U, V = np.meshgrid((np.arange(S)+.5)/S,(np.arange(S)+.5)/S); rough = np.full((S,S),.86,'f4'); alpha = np.ones((S,S),'f4'); y = at[...,1]; c3 = lambda c: np.array(c,'f4')
    mean = lambda a, k=24: blur((a*on)[...,None],k)[...,0]/np.maximum(blur(on[...,None],k)[...,0],.2); fine = l-mean(l,24); skin = is_skin(col)*step(.05,.3,hand); big, mid_, tiny = noise(at*[7,5,7]+3), noise(at*[19,13,19]+9), noise(at*[60,46,60])
    if who == 'vac':
        leg = ((U < .335)|(U > .665))&(V < .45)&(y < 1.02); dirt = np.clip(step(1.05,.50,y)*(.35+.9*mid_)+.25*step(.45,.8,big),0,1); coat = c3([.50,.415,.30])*np.clip(.62+(l/np.maximum(.3,mean(l,60))-1)*1.5+.36*big,0,1.25)[...,None]*(.90+.18*tiny[...,None]); coat = coat*(1-.50*dirt[...,None]*c3([.85,1,1.15])); trousers = c3([.165,.155,.140])*np.clip(.6+(l/np.maximum(.3,mean(l,60))-1)*1.6+.4*mid_,0,1.3)[...,None]
        # Down the front it is open: a dark line, its edge turned.
        slit = (at[...,2] > .05)*(abs(at[...,0]+.004) < .0035)*(y < 1.40)*(~leg); coat = coat*(1-.75*slit[...,None]); out = np.where(leg[...,None],trousers,coat); low = body['fit'][body['fit'][:,1] > .5][:,1].min(); q = np.stack([at[...,0]*30,y*7,at[...,2]*30],-1); hem = o['hem']; alpha = np.where((~leg)&(y < hem+.012+.13*np.clip(noise(q)*1.5-.55,0,1)+.02*noise(at*[90,20,90]))&(hand < .1),0,1).astype('f4')
        wrap = step(.13,.10,o['reach'])*(hand > .4); bind = c3([.13,.12,.115])*(.6+.5*np.sin(o['reach']*620)[...,None]*.5+.3); out = out+(col-out)*skin[...,None]; out = np.where(((wrap > .5)&(hand > .4))[...,None],bind,out); rough = np.where((hand > .4)&(wrap <= .5),.55,rough); return np.clip(out,0,1), nor, rough, alpha
    if who == 'ken':
        vest = (((abs(U-.5) < .215)&(V < .72))|((V < .42)&(abs(U-.5) > .19)&(abs(U-.5) < .235)))&(y > .90); boots = (y < .17); glove = hand > .35; sat = col.max(-1)-col.min(-1); l = np.where(sat > .22,mean(l),l); tag = (at[...,2] < 0)*(abs(at[...,0]) < .115)*step(1.395,1.41,y)*step(1.52,1.505,y); l = l+(mean(l)-l)*tag; nor = nor+(blur(nor,24)-nor)*(tag*.8)[...,None]; lum = np.clip(mean(l)+np.clip((l-mean(l,5))*.9,-.25,.16),0,1)
        out = c3([.355,.122,.068])*(.38+1.05*lum[...,None])*(.80+.35*big[...,None])*(.92+.14*tiny[...,None]); dark = c3([.115,.098,.088])*(.35+1.75*l[...,None])*(.85+.3*mid_[...,None]); out = np.where(vest[...,None],dark,out); out = np.where(boots[...,None],c3([.105,.078,.062])*(.4+1.3*l[...,None]),out); out = np.where(glove[...,None],c3([.085,.070,.062])*(.35+1.8*l[...,None]),out); dirt = step(.95,.25,y)*(.3+.7*mid_)*.35; return np.clip(out*(1-dirt[...,None]),0,1), nor, np.where(boots|glove,.62,rough), alpha
    if who == 'nhan':
        jeans = (V > .53)&((U < .30)|(U > .70))&(y > .40); chest = (abs(U-.5) < .07)&(V > .43)&(V < .65); out = c3([.052,.054,.062])*(.42+2.6*l[...,None])*(.9+.2*big[...,None]); out = np.where(jeans[...,None],c3([.046,.050,.062])*(.35+1.5*l[...,None]),out); out = np.where(chest[...,None],c3([.030,.031,.036])*(.6+.5*(.5+.5*np.sin(U*1500))[...,None]),out); glove = hand > .3; out = np.where(glove[...,None],c3([.040,.040,.044])*(.5+.9*l[...,None]),out); boots = (y < .42)*(~jeans)*(~glove); out = np.where(boots[...,None],c3([.040,.037,.036])*(.5+3.2*l[...,None]),out); rough = np.where(boots,.42,np.where(glove,.55,rough))
        # One pale mark: the left shoulder and the sleeve down to the middle of the upper arm.
        a, e = P_('upperarm_l'), P_('lowerarm_l'); t = ((at-a)@(e-a))/((e-a)@(e-a)); sleeve = (abs(U-.5) > .145)&(V > .24)&(V < .53); mark = sleeve*(at[...,0] > 0)*step(.47,.45,t+.03*mid_)*(~glove); pale = c3([.70,.69,.65])*(.60+.45*np.clip(l/np.maximum(.03,mean(l,30)),0,1.4)*.8)[...,None]*(.86+.16*mid_[...,None]); out = out+(pale-out)*mark[...,None]; return np.clip(out,0,1), nor, rough, alpha
    # The green the squad once wore: plain, a little faded; no name, flag or rank.
    if o['body'] == 'Security_Female_01':   # what stands written across her back and on the pocket
        tag = step(1.310,1.325,y)*step(1.435,1.42,y)*(at[...,2] < 0)*step(.165,.15,abs(at[...,0]))+step(1.315,1.325,y)*step(1.385,1.375,y)*(at[...,2] > 0)*step(-.02,-.03,at[...,0])*(at[...,0] > -.16); tag = np.clip(tag,0,1); l = l+(mean(l,40)-l)*tag; nor = nor+(blur(nor,40)-nor)*tag[...,None]
    boots = y < .15; own = l; sewn = np.maximum(np.maximum(step(1.12,1.14,y)*(1-step(1.43,1.46,y)),step(1.02,1.05,y)*(abs(at[...,0]) > .16)),.75) if o['body'] == 'Military_Male_05' else step(1.05,1.10,y)*.92
    k = own/np.maximum(.02,mean(own,30)); lum = np.clip(.5+(k-1)*.55*(1-sewn)+np.clip(own-mean(own,4),-.05,.05)*1.6,.1,1); nor = nor+(blur(nor,24)-nor)*(sewn*step(1.0,1.05,y))[...,None]*.6; out = c3([.225,.270,.135])*(.42+1.05*lum[...,None])*(.86+.25*big[...,None])*(.94+.12*tiny[...,None])
    out = np.where(boots[...,None],c3([.075,.062,.052])*(.5+.9*lum[...,None]),out); skin = is_skin(col)*np.maximum(step(.05,.2,hand),step(1.46,1.48,y)); tone = o['tone']; skin_ = np.clip(col*(1+(tone/np.median(col[skin > .9],0)*.97-1)),0,1) if tone is not None and (skin > .9).sum() > 400 else col; out = out+(skin_-out)*skin[...,None]; return np.clip(out,0,1), nor, np.where(skin > .5,.55,rough), alpha

def hairs(place, n, long, seed, wide=1.15, away=.35, dark=(.55,1.)):
    """Short hairs, each drawn: `place`: how thick they stand, on the sheet; they grow downwards and a little outwards."""
    r = np.random.default_rng(seed); q = place[::4,::4]; at = r.choice(q.size,n,p=(q/q.sum()).ravel()); v, u = np.unravel_index(at,q.shape); a = (np.stack([u,v],-1)+r.random((n,2)))/q.shape[0]
    turn = away*np.clip((a[:,0]-.5)/.12,-1.4,1.4)+r.normal(0,.28,n); l = long*(.6+.8*r.random(n)); d = np.stack([np.sin(turn),np.cos(turn)],-1); c = a+d*l[:,None]; b = (a+c)/2+np.stack([-d[:,1],d[:,0]],-1)*(r.normal(0,.12,n)*l)[:,None]
    return beauty.strokes(zip(a,b,c,r.uniform(*dark,n)),wide)
def bearded(hd, hn, hr, place, n, long, seed, colour, grey=0., base=.5):
    """A short beard: the skin a shade darker under it, then hair by hair, so that it has no edge but where they thin out."""
    ground = blur(place[...,None],10)[...,0]*(.75+.5*noise(np.stack([beauty.U*46,beauty.V*46,beauty.V*0+seed],-1))); hd = hd+(np.array([.115,.092,.080])-hd)*(np.clip(ground,0,1)*base)[...,None]
    one = hairs(place,n,long,seed); hd = hd+(np.array(colour)-hd)*(one*.92)[...,None]; gy, gx = np.gradient(blur(one[...,None],1)[...,0]); hn = hn.copy(); hn[...,0] = np.clip(hn[...,0]-gx*.35,0,1); hn[...,1] = np.clip(hn[...,1]+gy*.35,0,1)
    if grey: two = hairs(place*(.35+1.3*step(.40,.50,beauty.V)),int(n*grey),long,seed+1,1.05,dark=(.45,.95)); hd = hd+(np.array([.50,.475,.45])-hd)*(two*.85)[...,None]
    return hd, hn, hr+(.86-hr)*np.clip(ground,0,1)
def faced(o, who, head, hd, hn):
    hr = o['rough'] if o.get('rough') is not None else np.where(light(hd) < .22,.80,.56).astype('f4'); S = hd.shape[0]; V, U, M = beauty.V, beauty.U, beauty.M; oval, bell = beauty.oval, beauty.bell; l = light(hd); lt = light(np.median(hd[(M > .08)&(M < .11)&(V > .36)&(V < .42)],0)); on = l > .02
    eye, brow, nose, lip = oval(.069,.284,.040,.026), oval(.071,.2485,.047,.020), oval(0,.355,.047,.022), oval(0,.4075,.054,.017)
    rag = noise(np.stack([U*34,V*34,V*0+7],-1))-.5
    def aged(name, k, where):   # the lines of an older man, whose face lies the same on its sheet, on this one's skin
        old, on_ = picture(name,'head','color'), picture(name,'head','normal'); q = light(old); line = np.clip(blur(q[...,None],1)[...,0]/np.maximum(.05,blur(q[...,None],22)[...,0]),.55,1.18); return hd*(1+(line-1)*where*k)[...,None], hn+(on_-hn)*(where*k*.88)[...,None]
    mimic = oval(0,.30,.17,.115,.22)*(1-oval(0,.445,.13,.075,.25))*(1-oval(.069,.284,.030,.013,.2))*(1-brow*.8)*(1-oval(0,.352,.040,.016))
    def browed(tall, n, colour, k): b = dict(wide=1.2,line=[(.030,.2545),(.050,.2480),(.078,.2435),(.104,.2470),(.120,.2560)],tall=tall,hairs=n,colour=colour,dark=.70,soft=.26,long=1.); return hd+(np.array(colour)-hd)*(np.clip(beauty.brows(b,9),0,1)*k)[...,None]
    if who == 'ken':
        # Shaven: his hair taken away, the skin of the face drawn over the skull, and on it the shadow of what would grow.
        was = np.clip((lt*.86-l)/(lt*.30),0,1)*(V < .50)*(1-np.maximum.reduce([oval(.069,.270,.062,.052),oval(0,.36,.13,.13),oval(.246,.358,.030,.056,.15)])); was = np.clip(blur(was[...,None],7)[...,0]*2.4,0,1); bald = beauty.fill(hd,(was < .04)&on&(V < .56)&(l > lt*.62),(110,48,20,8))
        grain = noise(np.stack([U*520,V*520,V*0],-1)); tan = np.median(hd[(abs(U-.5) < .05)&(V > .17)&(V < .21)],0); bald = bald+(tan-bald)*(.55*step(.30,.16,V))[...,None]; hd = hd+(bald*(.965+.07*grain)[...,None]-hd)*was[...,None]; hn = hn+(np.array([.5,.5,1.])-hn)*(was*.85)[...,None]
        near = blur(was[...,None],16)[...,0]*was; hd = hd*(1-(near*(.27+.10*(grain-.5)+.08*(noise(np.stack([U*24,V*24,V*0+3],-1))-.5)))[...,None]*np.array([1.,.92,.84])); hr = hr+(.50-hr)*was
        hd, hn = aged('Business_Male_04',.55,mimic); hd = browed((.0060,.0072,.0060,.0022),360,(.052,.043,.039),.82)
        up = np.interp(M,[0,.018,.045,.062,.085,.115,.145,.175,.198,.215],[.372,.374,.383,.400,.428,.436,.422,.392,.330,.290])+.016*rag; thick = np.interp(M,[0,.02,.06,.10,.15,.19,.215],[.85,1.,1.,.90,.62,.48,.32]); soul = 1-.75*oval(.030,.440,.016,.014,.6)
        place = step(-.010,.022,V-up)*step(.225,.196,M+.4*rag*.05)*step(.540,.475,V+.03*rag)*thick*(1-lip)*soul; hd, hn, hr = bearded(hd,hn,hr,place,9000,.0092,3,(.034,.029,.028),0,.62); o['place'] = place
    if who == 'vac':
        # Forty-five and tired.
        hd, hn = aged('Gardener_Male_01',.85,mimic); hd = browed((.0052,.0062,.0050,.0018),230,(.135,.120,.112),.66)
        hd = hd*(1-(bell(.066,.314,.034,.011)*.16+bell(.050,.395,.012,.035)*.10+bell(.130,.400,.040,.040)*.10)[...,None]*np.array([.8,1.,1.05]))
        up = np.interp(M,[0,.018,.045,.062,.085,.115,.150,.180,.21],[.374,.376,.385,.404,.436,.446,.436,.410,.38])+.018*rag; thick = np.interp(M,[0,.02,.055,.075,.12,.17,.21],[.6,.95,1.,.72,.32,.12,.03]); place = step(-.010,.024,V-up)*step(.215,.180,M)*step(.555,.480,V+.03*rag)*thick*(1-lip); hd, hn, hr = bearded(hd,hn,hr,place,4200,.0105,5,(.060,.054,.052),1.05,.34)
        # What shows of his hair, grey in it, most before the ears.
        crown = step(.190,.165,V+.35*np.maximum(0,.05-M)+.02*rag)*step(.10,.13,V)*(M < .15); hd = hd+(np.array([.10,.09,.085])-hd)*(hairs(crown,2600,.016,8)*.9)[...,None]; hd = hd+(np.array([.42,.40,.38])-hd)*(hairs(crown,900,.016,9)*.8)[...,None]
        thread = noise(np.stack([V*70+U*30,U*620,V*0+2],-1)); hair = np.clip((lt*.55-l)/(lt*.25),0,1)*(V < .50)*on*(1-np.maximum(eye,brow))*(M > .10); hd = hd+(np.array([.40,.385,.37])-hd)*(hair*step(.50,.82,thread)*(.30+.45*bell(.20,.27,.07,.11)))[...,None]
    if who == 'nhan' and '-' not in o['id']:
        ha = np.nan_to_num(spread(head['uv'],head['tri'],head['fit'],S)); low = step(1.552,1.546,ha[...,1])*(ha[...,1] != 0)*(V < .97); hd = hd+(np.array([.030,.031,.036])*(.7+.5*(.5+.5*np.sin(U*900)))[...,None]-hd)*low[...,None]; hr = np.where(low > .5,.9,hr)
    return np.clip(hd,0,1).astype('f4'), hn.astype('f4'), hr.astype('f4')

# ---- one after the other -----------------------------------------------------
def main():
    os.makedirs(OUT,exist_ok=True); half = lambda a: a.reshape(a.shape[0]//2,2,a.shape[1]//2,2,-1).mean((1,3)); fine = os.environ.get('FINE')
    for o in WHO:
        if ONLY and o['id'] not in ONLY: continue
        who, dress = (o['id'].split('-')+['own'])[:2]; g = o['girth']; print('##',o['id']); locks = bool(glob.glob(f"{SRC}/{o['head']}/*opacity_color*")); look = beauty.LOOKS.get(who); face = (beauty.Face(look),beauty.Natural(look) if look.get('natural') else None) if look else None
        def fitted(name, part, mien=None, big=1.):
            m = load(name,part,mien)
            if face and name == o['head'] and part != 'body': m = face[0].head(m) if part == 'head' else face[0].hair(m)
            if part == 'body': stout(m,g)
            m['hand'] = m['w'][:,[k for n,k in BONES.items() if n.split('_')[0] in ('hand','thumb','index','middle','ring','pinky')]].sum(1); m['fit'],m['turned'] = refit(m,big); return m
        big = o.get('big',1.); body = fitted(o['body'],'body',None,big); head = fitted(o['head'],'head',o.get('mien'),big); head['kind'] = 4; body['kind'] = 0; eyes = EYES; extra = []
        for name,what in o['extra']:
            m = fitted(name,'head' if what == 'cap' else 'body',None,big*(1.03 if what == 'cap' else 1)); f = m['fit'][m['tri']]; uv = m['uv'][m['tri']]; part = pieces(m)
            if what == 'hood': keep = (uv[...,1].min(1) > .640)&(abs(uv[...,0]-.5).max(1) < .27)&(f[...,1].min(1) > 1.2)
            elif what == 'boots': keep = (f[...,1].max(1) < .46)&(((uv[...,1] > .335)&(uv[...,1] < .475)&(abs(uv[...,0]-.5) > .24)).all(1)|((uv[...,1] > .85)&(abs(uv[...,0]-.5) > .05)&(abs(uv[...,0]-.5) < .29)).all(1)|(f[...,1].max(1) < .10))
            else: top = [p for p in np.unique(part) if f[part == p][...,1].max() > EYES[1]+.075 and (uv[part == p][...,1] > .45).mean() > .9]; keep = np.isin(part,top)
            m = only(m,keep); m['kind'] = 5; m['fit'] = m['fit']+(np.array([0,.007,-.016])*step(1.52,1.60,m['fit'][:,1:2]) if what == 'hood' else 0); m['from'] = (name,'head' if what == 'cap' else 'body',what); extra.append(m); print('  ',what,len(m['tri']),m['fit'].min(0).round(3),m['fit'].max(0).round(3))
        if who == 'vac' and dress == 'own':   # his trousers go into the boots, his sandals away
            t = body['tri']; f = body['fit'][t]; leg = ((abs(body['uv'][t][...,0]-.5) > .165)&(body['uv'][t][...,1] < .45)).all(1); drop = (f[...,1].max(1) < .30)|((~leg)&(f[...,1].max(1) < .40)); body = only(body,~drop); boot = extra[1]['fit']; q = body['fit']; low = (q[:,1] < .52)&(((abs(body['uv'][:,0]-.5) > .165)&(body['uv'][:,1] < .45)))
            for s in (1,-1):
                b = boot[(boot[:,0]*s > 0)&(boot[:,1] > .24)]; c = (b.min(0)+b.max(0))/2; r = (b.max(0)-b.min(0))/2-.006; on = low&(q[:,0]*s > 0); d = (q[on]-c)/np.maximum(r,.01); a = np.hypot(d[:,0],d[:,2]); k = np.clip((.50-q[on][:,1])/.12,0,1); f_ = 1+(np.minimum(1,.93/np.maximum(a,1e-3))-1)*k; q[on] = np.c_[c[0]+(q[on][:,0]-c[0])*f_,q[on][:,1],c[2]+(q[on][:,2]-c[2])*f_]
            coat = ~((abs(body['uv'][:,0]-.5) > .165)&(body['uv'][:,1] < .45)); o['hem'] = np.percentile(q[coat&(q[:,1] > .40)&(body['hand'] < .1)&(abs(q[:,0]) < .3)][:,1],.5); print('   hem',o['hem'])
        hair = None
        if locks: hair = fitted(o['head'],'opacity',o.get('mien'),big); hair['kind'] = 4
        # No long hair: of him under the hood and him who is shaven only the lashes; of her all but the tail.
        t = head['tri']; head.update(only(head,~((head['uv'][t][...,0] > .36)&(head['uv'][t][...,1] > .60)&((head['fit']-EYES)[t][...,2] < -.13)).all(1)))
        if who == 'nhan': f = head['fit'][head['tri']]; head.update(only(head,~((f[...,1] < (1.50 if dress == 'own' else 1.38)).all(1)|((f[...,1] < 1.535)&(abs(f[...,0]) > .064)).any(1))))   # what lies under her jacket
        if who != 'ken': closed(head)
        if locks: part = pieces(hair); f = (hair['fit']-EYES)[hair['tri']]; hair.update(only(hair,np.isin(part,[p for p in np.unique(part) if (lambda q: not (q[:,2].max() < -.09 and q[:,1].min() < -.04) if who == 'nhan' else abs(q[:,1]).max() < .028 and q[:,2].min() > -.045)(f[part == p].reshape(-1,3))]))); print('   hair',len(hair['tri']),'head',len(head['tri'])); locks = len(hair['tri']) > 0; hair = hair if locks else None
        C = EYES+np.array([0,.035,-.085]); bvh = lambda *ms: BVHTree.FromPolygons([tuple(map(float,p)) for m in ms for p in m['fit']],[tuple(int(v)+n for v in t) for m,n in zip(ms,np.cumsum([0]+[len(m['fit']) for m in ms[:-1]])) for t in m['tri']])
        for m in extra:
            if m['from'][2] in ('hood','cap'):
                cover = bvh(m); [under(cover,x,C) for x in (head,hair) if x is not None]
                if m['from'][2] == 'hood': head.update(only(head,~((head['fit']-EYES)[head['tri']][...,2] < -.095).all(1)))   # the back of his head, which came through the hood when he bent
                if m['from'][2] == 'cap' and hair is not None: q = hair['fit']; rim = m['fit'][:,1].min(); hair['tri'] = hair['tri'][~(q[hair['tri']][...,1] > rim+.03).all(1)]
        if hair is not None:
            q = unit(hair['fit']-C+np.array([0,.035,0])); t = hair['tri']; f = hair['fit'][t]; turn = (np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])*q[t].mean(1)).sum(1) < 0; hair['tri'] = np.where(turn[:,None],t[:,[0,2,1]],t); s_ = np.sign((hair['turned']*q).sum(1,keepdims=True)); hair['turned'] = unit(hair['turned']*np.where(s_ == 0,1,s_)*.45+q*.55)
        # What each thing is laid upon.
        bones = BONES; some = lambda m, *names: only(m,m['w'][:,[k for n,k in bones.items() if n.startswith(names)]].sum(1)[m['tri']].min(1) > .5); trunk = some(body,'hip','spine','shoulder','neck','upperleg'); core = only(body,body['w'][:,[k for n,k in bones.items() if n in ('hip','spine_01','spine_02','spine_03','upperleg_l','upperleg_r')]].sum(1)[body['tri']].min(1) > .5)
        T = dict(body=bvh(body),all=bvh(body,head),trunk=bvh(core),face=bvh(head))
        for S in 'lr': T['arm'+S] = bvh(only(body,body['w'][:,[k for n,k in bones.items() if n.endswith('_'+S) and n.split('_')[0] in ('shoulder','upperarm','lowerarm','hand')]].sum(1)[body['tri']].min(1) > .5)); T['leg'+S] = bvh(only(body,body['w'][:,[k for n,k in bones.items() if n.endswith('_'+S) and n.split('_')[0] in ('upperleg','lowerleg')]].sum(1)[body['tri']].min(1) > .4))
        k = Kit(T['all'],eyes,bones); (green if dress == 'q' else globals()[who])(o,k,body,core,T); masked = 0
        if who == 'nhan' and dress == 'own': mask(o,k,T); masked = 1
        o['hand'] = np.nan_to_num(spread(body['uv'],body['tri'],body['hand'][:,None],2048))[...,0]; reach = np.zeros(len(body['fit']))
        for S in 'lr': a, b = P_('hand_'+S), P_('middle_01_'+S); d = unit(b-a); side = body['fit'][:,0]*(1 if S == 'l' else -1) > 0; reach = np.where(side,(body['fit']-a)@d,reach)
        o['reach'] = np.nan_to_num(spread(body['uv'],body['tri'],reach[:,None]+.0,2048))[...,0]
        hd, hn = picture(o['head'],'head','color'), picture(o['head'],'head','normal')
        if face and face[1]: hd, hn, o['rough'] = face[1].paint(head,hd,hn,None)
        hd, hn, hr = faced(o,who,head,hd,hn)
        o['tone'] = np.median(hd[int(.36*2048):int(.41*2048),int(.60*2048):int(.61*2048)].reshape(-1,3),0) if who == 'nhan' else np.median(hd[int(.31*2048):int(.335*2048),int(.60*2048):int(.61*2048)].reshape(-1,3),0); print('   tone',o['tone'].round(3))
        col, nor, rough, alpha = cloth(o,who if dress == 'own' else 'green',body,picture(o['body'],'body','color'),picture(o['body'],'body','normal'))
        c = np.zeros((H,W,4),'f4'); d = np.zeros((H,W,4),'f4'); c[...,3] = 1; d[...,:2] = .5; d[...,2] = .8; c[:,:2048,:3] = col; c[:,:2048,3] = alpha; d[:,:2048,:2] = nor[...,:2]; d[:,:2048,2] = rough; c[:1024,2048:3072,:3] = half(hd); d[:1024,2048:3072,:2] = half(hn)[...,:2]; d[:1024,2048:3072,2] = half(hr[...,None])[...,0]
        if fine: np.savez_compressed(f"{OUT}/head-{o['id']}.npz",col=(hd*255+.5).astype('u1'),nor=(np.clip(hn,0,1)*255+.5).astype('u1'),rough=(np.clip(hr,0,1)*255+.5).astype('u1'))
        c[1024:,2048:3072],d[1024:,2048:3072] = stuffs(o)
        if locks:
            op = bpy.data.images.load(os.path.abspath(glob.glob(f"{SRC}/{o['head']}/*opacity_color*")[0])); op.colorspace_settings.name = 'Non-Color'; a = np.zeros(len(op.pixels),'f4'); op.pixels.foreach_get(a); a = a.reshape(op.size[1],op.size[0],-1)[::-1]; a = a.repeat(max(1,1024//op.size[1]),0).repeat(max(1,1024//op.size[0]),1); kx, ky = max(1,op.size[0]//1024), max(1,op.size[1]//1024); a = a.reshape(1024,ky,1024,kx,-1).mean((1,3))
            good = (a[...,3:] > .25)*(a[...,:3].max(-1,keepdims=True) > .03).astype('f4'); fill = np.zeros_like(a[...,:3])+(a[...,:3]*good).sum((0,1))/max(1,good.sum())
            for r in (48,20,8,3): q = blur(good,r); fill = np.where(q > .02,blur(a[...,:3]*good,r)/np.maximum(q,1e-4),fill)
            strand = np.where(good > 0,a[...,:3],fill)
            if face and face[1]: q = np.concatenate([face[1].strands(strand),a[...,3:]],2); q, hair['turned'] = beauty.matched(hair,head,q,hd,face[1].strand,1.2,.8); strand = q[...,:3]
            c[:1024,3072:,:3] = strand; c[:1024,3072:,3] = np.clip(a[...,3]*1.35,0,1); d[:1024,3072:,2] = .72 if who == 'nhan' else .86
        # Clothes from elsewhere: what of their sheets is needed, in the square below the strands.
        top = 0
        for m in extra:
            name, part, what = m['from']; x, n = picture(name,part,'color'), picture(name,part,'normal'); lo, hi = np.maximum(0,m['uv'].min(0)-.004), np.minimum(1,m['uv'].max(0)+.004); tall = dict(hood=560,boots=464,cap=700)[what]; at = np.nan_to_num(spread(m['uv'],m['tri'],m['fit'],x.shape[0])); l = light(x)[...,None]; ok = (at[...,1] != 0)[...,None].astype('f4'); m_ = blur(l*ok,24)/np.maximum(blur(ok,24),.2); big_ = noise(at*[9,7,9]+3)[...,None]
            if what == 'hood': x = np.array([.455,.372,.265])*np.clip(.62+(l/np.maximum(.2,m_)-1)*1.3+.34*big_,0,1.2)*(.92+.14*noise(at*60)[...,None]); r_ = .92
            elif what == 'boots': x = np.array([.150,.098,.062])*np.clip(.60+np.clip(l/np.maximum(.2,m_)-1,-.25,.25)*1.6+.50*big_,.2,1.2)*(1-.35*step(.10,.02,at[...,1])[...,None]); r_ = .62
            else: x = np.array([.215,.262,.130])*(.86+.22*big_)*(.94+.12*noise(at*60)[...,None])*np.clip(1+((blur(l,2)+(blur(l,30)-blur(l,2))*step(.02,-.01,at[...,2]-EYES[2]+.10)[...,None])/np.maximum(.2,m_)-1)*.18,.7,1.2); rear = step(.02,-.01,at[...,2]-EYES[2]+.10)[...,None]; n = n+(blur(n,16)-n)*np.maximum(.5,rear); r_ = .88
            a, b = (lo*x.shape[0]).astype(int), (hi*x.shape[0]).astype(int); img = np.concatenate([x[a[1]:b[1],a[0]:b[0]],n[a[1]:b[1],a[0]:b[0],:2]],2); iy, ix = np.linspace(0,img.shape[0]-1,tall), np.linspace(0,img.shape[1]-1,1024); y0, x0 = np.minimum(iy.astype(int),img.shape[0]-2), np.minimum(ix.astype(int),img.shape[1]-2); f, h = (iy-y0)[:,None,None], (ix-x0)[None,:,None]
            sm = blur(img,max(0,img.shape[0]//tall-1)) if img.shape[0] > tall*1.5 else img; img = sm[y0][:,x0]*(1-f)*(1-h)+sm[y0+1][:,x0]*f*(1-h)+sm[y0][:,x0+1]*(1-f)*h+sm[y0+1][:,x0+1]*f*h
            c[1024+top:1024+top+tall,3072:,:3] = img[...,:3]; d[1024+top:1024+top+tall,3072:,:2] = img[...,3:]; d[1024+top:1024+top+tall,3072:,2] = r_; m['uv'] = (np.array([3072,1024+top])+(m['uv']-a/x.shape[0])/((b-a)/x.shape[0])*np.array([1024,tall]))/np.array([W,H]); top += tall
        for name,a in (('',c),('-n',d)): (np.clip(a,0,1)*255+.5).astype('u1').tofile(f"{OUT}/cast-{o['id']}{name}.raw")
        for m,(x,y,s) in ((body,(0,0,2048)),(head,(2048,0,1024)),*([(hair,(3072,0,1024))] if locks else [])): m['uv'] = (np.array([x,y])+np.clip(m['uv'],0,1)*s)/np.array([W,H])
        acc = {q:[] for q in ('pos','nor','uv','joints','weights','kind','index')}; n = 0; tris = 0
        for i,m in enumerate([body,*extra,head,*([hair] if locks else []),*k.parts]):
            w = m['w']; jo = np.argsort(-w,1)[:,:4]; we = np.take_along_axis(w,jo,1); we = np.round(we/we.sum(1,keepdims=True)*255).astype(int); we[:,0] += 255-we.sum(1)
            for q,v in (('pos',m['fit'].astype('<f4')),('nor',np.round(np.c_[m['turned'],np.zeros(len(w))]*127).astype('i1')),('uv',np.round(np.clip(m['uv'],0,1)*65535).astype('<u2')),('joints',jo.astype('u1')),('weights',we.astype('u1')),('kind',np.full(len(w),m['kind'],'u1')),('index',(m['tri'].ravel()+n).astype('<u2'))): acc[q].append(v)
            n += len(w); last, tris = tris, tris+len(m['tri'])
        blob = b''; meta = {}
        for q,v in acc.items(): a = np.concatenate(v); blob += b'\0'*(-len(blob)%4); meta[q] = [len(blob),int(a.size)]; blob += a.tobytes()
        # `mask`: from which corner on it is the mask, that it may be left out.
        text = json.dumps(dict(body=meta,**(dict(mask=last*3) if masked else {})),separators=(',',':')).encode(); text += b' '*(-(len(text)+4)%4); open(f"{OUT}/cast-{o['id']}.bin",'wb').write(struct.pack('<I',len(text))+text+blob); print('#  ',o['id'],'triangles',tris,'vertices',n,'bytes',len(blob),'worn',sum(len(m['tri']) for m in k.parts))
if __name__ == '__main__': main()
