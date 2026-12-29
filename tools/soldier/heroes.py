"""Vy, Lâm and Khôi, who carry the story: each a body and a head of Microsoft's Rocketbox
avatars (MIT, data/street/CREDITS.md), with what is theirs alone made here: Vy's headset
and red scarf, Lâm's knitted cap and round glasses, Khôi's beret, scar, ribbons and
shoulder boards. Khôi hangs on the soldier's bones, as the characters of cast.py do; Vy
and Lâm on the sixteen joints of the city's people, in the pose those are bound in
(src/world/sidewalk/pattern.js), for they stand, sit, walk and run by its poses.
usage: Blender -b -P tools/soldier/heroes.py -- ROCKETBOX_DIR data/street/soldier.bin OUT_DIR [ONLY]"""
import os, sys, json, struct, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from cast import *
import cast, beauty
W, H = 4096, 2048
unit = cast.unit
HEROES = [
  dict(id='vy',body='Female_Adult_04',head='Female_Adult_01',street=True),
  dict(id='lam',body='Male_Adult_01',head='Male_Adult_10',street=True),
  # Út twice: on the city's joints, and on the soldier's bones for where he is one (story/stealth.js); of one pair of sheets.
  dict(id='ut',body='Military_Male_05',head='Male_Adult_16',street=True,plain=True),
  dict(id='ut-s',**{'as':'ut'},body='Military_Male_05',head='Male_Adult_16',street=False,plain=True),
  dict(id='khoi',body='Male_Adult_03',head='Male_Adult_03',street=False),
  # The engineers as they are in their pictures; and those who are but a voice, for their pictures alone.
  *[dict(id=i,body=b,head=h,street=True,plain=True) for i,b,h in (('ha','Business_Female_03','Business_Female_03'),('tin','Male_Adult_02','Male_Adult_02'),('nguyet','Female_Adult_05','Female_Adult_05'),
    ('lai','Male_Adult_13','Male_Adult_13'),('do','Wood_Male_01','Wood_Male_01'),('ca','Male_Adult_17','Male_Adult_10'),('me','Female_Adult_11','Female_Adult_11'),
    ('xe','Female_Adult_02','Female_Adult_02'),('dan','Male_Adult_07','Male_Adult_07'),('linh','Police_Male_02','Police_Male_02'))]
]
# ---- the city's people: straight arms, sixteen joints -----------------------
HIP, SHOULDER, ELBOW, WRIST, KNEE, ANKLE, HEAD = .981, 1.414, 1.09, .809, .536, .091, 1.544
def joint(n):
    side = 3 if n.endswith('_r') else 0; k = n.split('_')[0]
    if k in ('hip',): return 0
    if k in ('spine','neck','shoulder'): return 1
    if k == 'upperarm': return 9+side
    if k == 'lowerarm': return 10+side
    if k in ('hand','thumb','index','middle','ring','pinky'): return 11+side
    if k == 'upperleg': return 3+side
    if k == 'lowerleg': return 4+side
    if k in ('foot','ball'): return 5+side
    return 2
def turned(v, axis, a):
    axis = unit(axis); return v*np.cos(a)+np.cross(axis,v)*np.sin(a)+axis*(v@axis)[...,None]*(1-np.cos(a)) if v.ndim > 1 else v*np.cos(a)+np.cross(axis,v)*np.sin(a)+axis*(v@axis)*(1-np.cos(a))
def hang(m, eyes):
    """Its points where the city's people are bound; `eyes`: where the body's eyes came, for a head from elsewhere."""
    J, pos, nor, w = m['joints'], m['pos'], m['nor'], m['w']; own = (J['REye']+J['LEye'])/2
    k = 1.79/(own[1]+.115)
    mid = (J['L UpperArm']+J['R UpperArm'])/2*k; lift = np.array([0,SHOULDER-mid[1],-mid[2]])
    move, spin = {}, {}
    trunk = (lambda p: p*k+lift) if eyes is None else (lambda p: (p-own)*k+eyes)
    for n in ('hip','spine_01','spine_02','spine_03','neck','head','shoulder_l','shoulder_r'): move[n] = trunk
    down = np.array([0,-1.,0])
    def stretch(name, p0, p1, q0, long, R0):
        d = (p1-p0)*k; R = align(R0@d,down)@R0; u = unit(d); S_ = R@(np.eye(3)+np.outer(u,u)*(long/np.linalg.norm(d)-1))
        move[name] = lambda p: q0+((p-p0)*k)@S_.T; spin[name] = R; return R
    for s,S in (('_l','L '),('_r','R ')):
        a, e, h = (J[S+n] for n in ('UpperArm','Forearm','Hand')); x = a[0]*k
        R = stretch('upperarm'+s,a,e,np.array([x,SHOULDER,0]),SHOULDER-ELBOW,np.eye(3)); R = stretch('lowerarm'+s,e,h,np.array([x,ELBOW,0]),ELBOW-WRIST,R)
        at = np.array([x,WRIST,0]); hand = lambda p, h=h, R=R, at=at: at+((p-h)*k)@R.T
        move['hand'+s] = hand; spin['hand'+s] = R
        # The fingers a little closed, as an empty hand hangs.
        across = R@(J[S+'Finger1']-J[S+'Finger4'])
        for f,n in enumerate(FINGER):
            T_, q0, prev = R, hand(J[f'{S}Finger{f}'][None])[0], J[f'{S}Finger{f}']
            for i in range(3):
                p0 = J[f'{S}Finger{f}{i or ""}']; q0 = q0+(p0-prev)*k@T_.T; prev = p0
                if f:
                    n0, n1 = (['','1','2'][min(k,2)] for k in (min(1,i),min(2,i+1))); tip = T_@(J[f'{S}Finger{f}{n1}']-J[f'{S}Finger{f}{n0}']); best = None
                    for sign in (1,-1):
                        q = turned(tip,across,sign*np.radians((16,24,16)[i])); score = q[0]*np.sign(x)
                        if best is None or score < best[0]: best = (score,sign*np.radians((16,24,16)[i]))
                    c = unit(across); K = np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]); T_ = (np.eye(3)+np.sin(best[1])*K+(1-np.cos(best[1]))*K@K)@T_
                move[f'{n}_0{i+1}{s}'] = lambda p, p0=p0, q0=q0, T_=T_: q0+((p-p0)*k)@T_.T; spin[f'{n}_0{i+1}{s}'] = T_
        th, ca, fo = (J[S+n] for n in ('Thigh','Calf','Foot')); top = th[1]*k+lift[1]; x = th[0]*k
        R = stretch('upperleg'+s,th,ca,np.array([x,top,0]),top-KNEE,np.eye(3)); stretch('lowerleg'+s,ca,fo,np.array([x,KNEE,0]),KNEE-ANKLE,R)
        move['foot'+s] = move['ball'+s] = lambda p, fo=fo, x=x: np.array([x,ANKLE,0])+(p-fo)*k
    out = np.zeros_like(pos); nn = np.zeros_like(nor)
    for n,b in BONES.items():
        on = w[:,b] > 0
        if on.any(): out[on] += w[on,b:b+1]*move[n](pos[on]); nn[on] += w[on,b:b+1]*(nor[on]@spin.get(n,np.eye(3)).T)
    j16 = np.zeros((len(w),16))
    for n,b in BONES.items(): j16[:,joint(n)] += w[:,b]
    m['w'] = j16; m['eyes'] = trunk(own[None])[0]
    return out/w.sum(1,keepdims=True), unit(nn)

# ---- what is theirs alone ---------------------------------------------------
CELL = 256  # each kind of stuff has a square of its own on the sheet, sixteen in all
STUFF = ['knit','scarf','black','steel','felt','gold','ribbons','falcon','red','board','leather','foam','glass','cuff','lens','spare']
class Wear:
    def __init__(self, tree, face, bones): self.tree, self.face, self.bones, self.parts = tree, face, bones, []
    def reach(self, c, d, far=.35):  # how far out the head goes that way, hair and all
        o, best = Vector(c), None; at = 0
        while True:
            hit = self.tree.ray_cast(o+Vector(d)*at,Vector(d),far-at)
            if hit[0] is None: return best
            at += hit[3]+.0008; best = at
    def grid(self, P, stuff, bone, wrap=False, rep=(1,1), twist=False):
        """A sheet of points [rows, columns, 3] in one stuff; `bone`: a name, or weights by the points."""
        r, c = P.shape[:2]; n = np.zeros_like(P)
        i = np.arange(r*c).reshape(r,c); a, b_, d, e = i[:-1,:-1], i[:-1,1:], i[1:,:-1], i[1:,1:]
        tri = np.concatenate([np.stack([a,d,b_],-1).reshape(-1,3),np.stack([b_,d,e],-1).reshape(-1,3)]); p = P.reshape(-1,3)
        f = np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]); n = np.zeros_like(p)
        for k in range(3): np.add.at(n,tri[:,k],f)
        n = n.reshape(P.shape)
        if wrap: n[:,0] = n[:,-1] = n[:,0]+n[:,-1]
        u, v = np.meshgrid(np.linspace(0,1,c),np.linspace(0,1,r)); k = STUFF.index(stuff)
        uv = np.stack([u,v],-1).reshape(-1,2)*.94+.03; uv = (np.array([2048,1024])+(np.array([k%4,k//4])+uv)*CELL)/np.array([W,H])
        w = np.zeros((r*c,len(self.bones)))
        if isinstance(bone,str): w[:,self.bones[bone]] = 1
        else: w[:] = bone(p)
        self.parts.append(dict(fit=p,turned=unit(n.reshape(-1,3)),uv=uv,w=w,tri=tri,kind=5)); return self
    def tube(self, line, radius, stuff, bone, sides=8, close=False):
        line = np.array(line,float); radius = np.broadcast_to(np.array(radius,float),(len(line),)); t = unit(np.gradient(line,axis=0))
        if close: t[0] = t[-1] = unit(line[1]-line[-2])
        up = np.array([.31,.87,.38]); a = unit(np.cross(t,up)); b_ = np.cross(t,a); q = np.linspace(0,2*np.pi,sides+1)
        return self.grid(line[:,None]+radius[:,None,None]*(np.cos(q)[None,:,None]*a[:,None]+np.sin(q)[None,:,None]*b_[:,None])*1.0,stuff,bone,True)
    def ball(self, c, r, stuff, bone, n=10):
        a, b_ = np.meshgrid(np.linspace(0,2*np.pi,n+1),np.linspace(.01,np.pi-.01,n)); return self.grid(np.array(c)+np.array(r)*np.stack([np.sin(b_)*np.cos(a),np.cos(b_),-np.sin(b_)*np.sin(a)],-1),stuff,bone,True)
    def disc(self, c, axis, r, thick, stuff, bone, edge=None, n=20):
        axis = unit(np.array(axis,float)); a = unit(np.cross(axis,[.1,1,.2])); b_ = np.cross(axis,a); q = np.linspace(0,2*np.pi,n+1); ring = lambda s,h: np.array(c)+axis*h+s*(np.cos(q)[:,None]*a+np.sin(q)[:,None]*b_)
        self.grid(np.stack([ring(1e-4,thick),ring(r*.86,thick),ring(r,thick*.72),ring(r,0)])[::-1],stuff,bone,True); return self
    def shell(self, c, edge, out, stuff, bone, rows=16, cols=48, start=0., soft=3):
        """A cap over the head: `edge(phi)`: how high its rim is there; `out(phi, t)`: how far off the head, t from the top 0 to the rim 1."""
        c = np.array(c); phi = np.linspace(0,2*np.pi,cols+1); t = np.linspace(start,1,rows); R = np.zeros((rows,cols+1)); TH = np.zeros_like(R)
        for j,f in enumerate(phi):
            flat = np.array([np.sin(f),0,np.cos(f)]); low = 2.3
            for a in np.linspace(.6,2.3,40):
                d = flat*np.sin(a)+np.array([0,np.cos(a),0]); r = self.reach(c,d) or .11
                if (c+d*r)[1] < edge(f): low = a; break
            TH[:,j] = np.maximum(t*low,1e-3)
            for i in range(rows): R[i,j] = self.reach(c,flat*np.sin(TH[i,j])+np.array([0,np.cos(TH[i,j]),0])) or .11
        R[:,-1] = R[:,0]; TH[:,-1] = TH[:,0]
        for _ in range(soft):
            Q = np.pad(R[:,:-1],((1,1),(1,1)),mode='wrap'); Q[0,1:-1] = R[0,:-1].mean() if start == 0 else R[0,:-1]; Q[-1,1:-1] = R[-1,:-1]
            R[:,:-1] = np.maximum(R[:,:-1]*.5,(Q[1:-1,1:-1]*4+Q[:-2,1:-1]+Q[2:,1:-1]+Q[1:-1,:-2]+Q[1:-1,2:])/8); R[:,-1] = R[:,0]
        d = np.stack([np.sin(TH)*np.sin(phi),np.cos(TH),np.sin(TH)*np.cos(phi)],-1); o = np.array([[out(f,x) for f in phi] for x in t])
        self.grid(c+d*(R+o)[...,None],stuff,bone,True); return self

def around(tree, y, c, n=48, up=0.):  # the outline of the neck or trunk at a height
    q = np.linspace(0,2*np.pi,n+1); r = []
    for f in q:
        d = Vector((np.sin(f),0,np.cos(f))); hit = tree.ray_cast(Vector((c[0],y,c[2]))+d*.5,-d,.5); r.append(.5-hit[3] if hit[0] else np.nan)
    r = np.array(r); r = np.where(np.isnan(r),np.nanmedian(r),r); return q, r
def front(tree, x, y, side=1):  # the cloth before (or behind) a point of the trunk
    hit = tree.ray_cast(Vector((x,y,.6*side)),Vector((0,0,-side)),1); return np.array(hit[0]) if hit[0] else np.array([x,y,.1*side])

def vy(o, wear, E, body, all_, trunk_):
    C = E+np.array([0,.035,-.085]); b = 'head'
    # A radio operator's headset: a band over the hair, two cups, the microphone before her mouth.
    arc = []
    for a in np.linspace(-1.62,1.62,29):
        d = np.array([np.sin(a),np.cos(a),-.10]); d = unit(d); r = wear.reach(C,d) or .1; arc.append(r)
    arc = np.convolve(np.pad(arc,3,mode='edge'),np.ones(7)/7,'valid'); A = np.linspace(-1.62,1.62,29)
    line = np.array([C+unit(np.array([np.sin(a),np.cos(a),-.10]))*(max(r,.092)+.010) for a,r in zip(A,arc)])
    side = np.array([0,0,1.])*.011
    band = np.stack([line-side,line-side+unit(line-C)*.006,line+side+unit(line-C)*.006,line+side],1); wear.grid(band[:,::-1],'black',b)
    for s in (-1,1):
        x = line[0 if s < 0 else -1]; ear = np.array([x[0]-s*.004,E[1]-.018,x[2]])
        wear.tube([line[1 if s < 0 else -2],ear+np.array([s*.010,.02,0])],.0045,'steel',b)
        wear.disc(ear-np.array([s*.012,0,0]),[s,0,0],.037,.016,'foam',b); wear.disc(ear+np.array([s*.002,0,0]),[s,0,0],.033,.017,'black',b); wear.disc(ear+np.array([s*.018,0,0]),[s,0,0],.017,.004,'red',b)
    ear = np.array([line[-1][0],E[1]-.030,line[-1][2]+.012]); tip = E+np.array([.030,-.078,.020])
    p = np.linspace(0,1,14)[:,None]; mid = np.array([ear[0]*.92,E[1]-.080,E[2]-.03]); wear.tube((1-p)**2*ear+2*p*(1-p)*mid+p**2*tip,.0022,'black',b); wear.ball(tip,[.0095,.0075,.0085],'foam',b)
    # The scarf, twice round, its end down over the jacket.
    neck = np.array([0,1.47,E[2]-.075]) if o['street'] else E
    w = lambda p: np.eye(len(wear.bones))[np.full(len(p),wear.bones['chest'])]
    for k,(y,r0,fat,lean,phase) in enumerate(((1.468,.016,.026,.020,0),(1.443,.030,.029,.030,1.9))):
        q, r = around(all_,y,neck); r = np.minimum(np.convolve(np.pad(r[:-1],6,mode='wrap'),np.ones(13)/13,'valid'),.115); r = np.r_[r,r[0]]; back = np.clip(-np.cos(q)*1.6-.1,0,1); r = r*(1-back)+np.minimum(r,.060)*back; r0 = r0*(1-back)
        line = np.stack([neck[0]+np.sin(q)*(r+r0),y+lean*-np.cos(q)*.9+.006*np.sin(3*q+phase),neck[2]+np.cos(q)*(r+r0)],-1); line[-1] = line[0]
        wear.tube(line,fat*(1-.35*back)*(1+.13*np.sin(5*q+phase)+.07*np.sin(11*q)),'scarf',w,11,True)
    rows = []
    for t in np.linspace(0,1,14):
        y = 1.43-.27*t; x = .045+.018*t+.004*np.sin(9*t); half = .030+.014*t
        rows.append([front(body,x+u*half,y)+np.array([0,0,.012+.005*np.sin(u*4.5+5*t)+(.018*(1-t))]) for u in np.linspace(-1,1,9)])
    wear.grid(np.array(rows)[:,::-1],'scarf',w); wear.grid(np.array(rows)-np.array([0,0,.004]),'scarf',w)

def lam(o, wear, E, body, all_, trunk_):
    C = E+np.array([0,.035,-.085]); b = 'head'
    rim = lambda f: E[1]+.012+.036*max(0,np.cos(f))**1.0-.012*max(0,-np.cos(f))
    wear.shell(C,rim,lambda f,t: .008+.020*(1-t*t)**2+.010*np.sin(np.pi*t)*-np.cos(f),'knit',b)
    # Its turned-up brim.
    phi = np.linspace(0,2*np.pi,49); base = []
    for f in phi:
        y = rim(f)+.002; d = np.array([np.sin(f),0,np.cos(f)]); r = max(wear.reach(np.array([C[0],y+.012,C[2]]),d) or .09,.075); base.append((y,r))
    base = np.array(base); base[-1] = base[0]; base[:,1] = np.r_[np.convolve(np.pad(base[:-1,1],3,mode='wrap'),np.ones(7)/7,'valid'),0]; base[-1] = base[0]
    prof = [(-.002,.003),(-.004,.012),(.010,.0165),(.026,.0165),(.036,.013),(.038,.005)]
    wear.grid(np.array([[[C[0]+np.sin(f)*(r+k),y+h,C[2]+np.cos(f)*(r+k)] for f,(y,r) in zip(phi,base)] for h,k in prof])[::-1],'cuff',b,True)
    # Round glasses in thin steel.
    z = max(front(wear.tree,E[0]+s*.030,E[1]-.028)[2] for s in (-1,1))+.007; q = np.linspace(0,2*np.pi,29)
    for s in (-1,1):
        c = np.array([E[0]+s*.0335,E[1]-.003,z]); wear.tube(np.stack([c[0]+np.cos(q)*.0225,c[1]+np.sin(q)*.0215,c[2]-abs(np.cos(q)*.0225*s+.0)*.12*np.sign(1)],-1),.00135,'black',b,6,True)
        side = max(abs((wear.reach(np.array([C[0],E[1]+.002,E[2]-.075]),[s,0,0]) or .075)),.070)+.003
        wear.tube([c+np.array([s*.0225,.006,-.003]),np.array([E[0]+s*(.056*.62+side*.38),E[1]+.005,z*.62+(E[2]-.075)*.38]),np.array([C[0]+s*side,E[1]+.003,E[2]-.075]),np.array([C[0]+s*side,E[1]-.012,E[2]-.095])],.0013,'black',b,6)
    x = np.linspace(-1,1,9); wear.tube(np.stack([E[0]+x*.0112,E[1]+.003+.004*(1-x*x),z+.002*(1-x*x)],-1),.0013,'black',b,6)

def khoi(o, wear, E, body, all_, trunk_):
    C = E+np.array([0,.035,-.085]); b = 'head'
    # The beret: its band round the brow, the crown pulled down over his right ear, the falcon over the left eye.
    rim = lambda f: E[1]+.046+.012*np.cos(f)-.004*np.sin(f)
    def crown(f, t): return .010+.036*np.sin(np.pi*min(1,t*1.02))**.8*(.55+.75*max(0,-np.sin(f)))*(t < .995)+.006*(1-t)
    wear.shell(C,rim,crown,'felt',b,20,56)
    phi = np.linspace(0,2*np.pi,49); pts = []
    for h,k in ((-.004,.004),(-.004,.009),(.012,.011),(.014,.004)):
        row = []
        for f in phi: y = rim(f); d = np.array([np.sin(f),0,np.cos(f)]); row.append(max(wear.reach(np.array([C[0],y+.004,C[2]]),d) or .09,.07))
        row = np.array(row); row = np.r_[np.convolve(np.pad(row[:-1],3,mode='wrap'),np.ones(7)/7,'valid'),0]; row[-1] = row[0]
        pts.append([[C[0]+np.sin(f)*(r+k),rim(f)+h,C[2]+np.cos(f)*(r+k)] for f,r in zip(phi,row)])
    wear.grid(np.array(pts)[::-1],'leather',b,True)
    q = np.concatenate([wear.parts[0]['fit'],wear.parts[1]['fit']]); f = .42; mid = np.array([np.sin(f),0,np.cos(f)]); right = np.array([np.cos(f),0,-np.sin(f)]); y = rim(f)+.030
    out = max((q-C)[abs(q[:,1]-y) < .02]@mid)+C@mid+.003; at = mid*(out-0)+right*((C@right)); at[1] = y
    u = np.linspace(-1,1,7); wear.grid(np.array([[at+right*(x*.021)+np.array([0,v*.021,0])-mid*(.004*x*x+.010*max(0,v)) for x in u] for v in u[::-1]]),'falcon',b)
    chest = lambda p: np.eye(len(wear.bones))[np.full(len(p),wear.bones['spine_03'])]
    # Three rows of ribbons on the left breast, two bars, the boards on his shoulders.
    P = np.array([[front(body,.088+x*.036,1.345-v*.024)+np.array([0,0,.0045]) for x in np.linspace(-1,1,7)] for v in np.linspace(-1,1,5)]); wear.grid(P,'ribbons',chest)
    P = np.array([[front(body,-.092+x*.026,1.345-v*.007)+np.array([0,0,.005]) for x in np.linspace(-1,1,5)] for v in np.linspace(-1,1,3)]); wear.grid(P,'gold',chest)
    for s in (-1,1):
        rows = []
        for t in np.linspace(0,1,8):
            x = s*(.075+.105*t); row = []
            for z in np.linspace(-1,1,5):
                hit = body.ray_cast(Vector((x,1.75,-.010+z*.026)),Vector((0,-1,0)),1); row.append(np.array(hit[0])+np.array([0,.0055-.002*abs(z),0]) if hit[0] else np.array([x,1.46,-.01+z*.026]))
            rows.append(row)
        rows = np.array(rows); rows[...,1] = (rows[...,1]+rows[...,1].mean(1,keepdims=True))/2
        wear.grid(rows if s < 0 else rows[:,::-1],'board',lambda p, s=s: np.eye(len(wear.bones))[np.full(len(p),wear.bones['shoulder_'+('l' if s > 0 else 'r')])])
    # The strap across his chest to the right shoulder, and the belt, in black leather.
    n = 26; line = []
    for t in np.linspace(0,1,n): line.append(front(trunk_,-.125+.255*t,1.43-.36*t)+np.array([0,0,.005]))
    line = np.array(line); line[1:-1] = (line[:-2]+line[1:-1]*2+line[2:])/4; off = unit(np.array([.36,.255,0]))*.014
    trunk = lambda p: (lambda k: k/k.sum(1,keepdims=True))(np.stack([np.clip(1-abs(p[:,1]-c)/.16,0,1) if n_ in ('spine_01','spine_02','spine_03') else np.zeros(len(p)) for n_,c in [(x,{'spine_01':1.08,'spine_02':1.21,'spine_03':1.36}.get(x,0)) for x in wear.bones]],1)+1e-9*np.array([x == 'spine_02' for x in wear.bones]))
    wear.grid(np.stack([line-off,line-off*.6+[0,0,.002],line+off*.6+[0,0,.002],line+off],1),'leather',trunk)
    q, r = around(trunk_,1.075,np.array([0,0,.02]),64); r = np.r_[np.convolve(np.pad(r[:-1],2,mode='wrap'),np.ones(5)/5,'valid'),0]; r[-1] = r[0]
    wear.grid(np.array([[[np.sin(f)*(x+k),1.075+h,.02+np.cos(f)*(x+k)] for f,x in zip(q,r)] for h,k in ((.026,.002),(.022,.006),(-.022,.006),(-.026,.002))]),'leather',trunk,True)
    c = front(body,0,1.075)+np.array([0,0,.010]); wear.grid(np.array([[c+np.array([x*.027,-v*.022,0]) for x in (-1,-.8,.8,1)] for v in (-1,-.8,.8,1)]),'gold',trunk)

# ---- the sheets ---------------------------------------------------------------
def stuffs():
    """What the things are made of: colour with 1 in the fourth, and turn, roughness, metal."""
    n = CELL; y, x = np.mgrid[0:n,0:n]/n; c = np.zeros((1024,1024,4),'f4'); c[...,3] = 1; d = np.zeros((1024,1024,4),'f4'); d[...,:2] = .5; d[...,2] = .8
    r = np.random.default_rng(3); grain = r.random((n,n)).astype('f4')
    def put(name, col, high=None, rough=.8, metal=0., deep=1.):
        k = STUFF.index(name); a = np.s_[k//4*n:(k//4+1)*n,k%4*n:(k%4+1)*n]; c[a][...,:3] = col
        if high is not None: gy, gx = np.gradient(np.broadcast_to(high,(n,n)).astype('f4')); d[a][...,0] = .5-np.clip(gx*deep,-.45,.45); d[a][...,1] = .5+np.clip(gy*deep,-.45,.45)
        d[a][...,2] = rough; d[a][...,3] = metal
    wool = lambda u,v: abs(np.sin(np.pi*x*u))**.7*(.72+.28*np.sin(2*np.pi*(y*v+.25*abs(np.sin(np.pi*x*u)))))
    h = wool(44,40); put('knit',np.array([.075,.175,.36])[None,None]*(.45+.75*h[...,None])*(.9+.2*grain[...,None]),h,.95,0,2.2)
    h = wool(60,8); put('cuff',np.array([.062,.145,.31])[None,None]*(.42+.75*h[...,None])*(.9+.2*grain[...,None]),h,.95,0,2.6)
    fold = .5+.5*np.sin(2*np.pi*(x*5+.35*np.sin(2*np.pi*y*3))); weave = .5+.25*np.sin(x*n*1.6)+.25*np.sin(y*n*1.6); put('scarf',np.array([.62,.052,.045])[None,None]*(.55+.45*fold[...,None])*(.80+.25*weave[...,None]),fold*3+weave*.25,.92,0,1.)
    put('black',np.full((n,n,3),.035)+grain[...,None]*.012,grain*.2,.38); put('steel',np.full((n,n,3),.55),None,.3,.9); put('foam',np.full((n,n,3),.055)*(.6+.8*grain[...,None]),grain,.98,0,.8)
    put('felt',np.array([.052,.055,.062])[None,None]*(.8+.4*grain[...,None]),blur(grain[...,None],2)[...,0],.97,0,1.5)
    put('gold',np.array([.78,.56,.20])[None,None]*(.9+.15*grain[...,None]),None,.28,.95); put('red',np.array([.42,.035,.040])[None,None]*(.85+.3*grain[...,None]),grain*.4,.9); put('leather',np.full((n,n,3),.028)+.018*grain[...,None],blur(grain[...,None],1)[...,0],.42,0,1.6)
    put('glass',np.full((n,n,3),.05),None,.2)
    # Ribbons: three rows of three, each in stripes of its own.
    rows = [[(.45,.03,.03),(.85,.72,.25)],[(.05,.12,.34),(.85,.85,.82)],[(.06,.26,.12),(.80,.66,.20)],[(.30,.05,.30),(.85,.8,.7)],[(.62,.10,.06),(.08,.08,.10)],[(.80,.58,.12),(.45,.03,.03)],[(.10,.10,.12),(.65,.1,.08)],[(.07,.22,.42),(.85,.7,.2)],[(.4,.4,.42),(.45,.03,.03)]]
    col = np.zeros((n,n,3)); hi = np.zeros((n,n))
    for i in range(3):
        for j in range(3):
            a = (y*3 >= i)&(y*3 < i+1)&(x*3 >= j)&(x*3 < j+1); u = abs((x*3-j)-.5); v = y*3-i; edge = (v < .07)|(v > .93)|(u > .475); k = rows[i*3+j]; w = (u < .10)|(u > .32)&(u < .40)
            col[a] = np.where(w[...,None],k[1],k[0])[a]; col[a&edge] = .02; hi[a&~edge] = 1
    put('ribbons',col*(.85+.2*np.sin(y*n*2.1)[...,None]),hi*2,.7,0,1.)
    # The falcon, stooping, gold on dark red: wings, body, tail.
    X, Y = (x-.5)*2, (.5-y)*2; bird = np.zeros((n,n),bool); ax = abs(X)
    for k in range(6): t = (ax-.10)/.62; mid = .34-.12*k+.30*t-.62*t*t*(.4+.12*k); bird |= (t > 0)&(t < 1-.10*k)&(abs(Y-mid) < .050*(1-t*.55))
    bird |= ((X/.15)**2+((Y-.02)/.40)**2 < 1)|(np.hypot(X,(Y-.47)) < .13)|((X > .05)&(X < .25)&(abs(Y-.45) < .05*(1-(X-.05)/.2)))
    for k in (-1,0,1): bird |= (Y < -.30)&(Y > -.74)&(abs(X-k*.16*(-.30-Y)/.44) < .055)
    ring = abs(np.hypot(X,Y)-.93) < .055; g = (bird|ring).astype('f4'); disc = np.hypot(X,Y) < .99
    k = STUFF.index('falcon'); put('falcon',np.where(g[...,None] > 0,np.array([.86,.64,.25]),np.array([.30,.022,.028])),blur(g[...,None],2)[...,0]*3,np.where(g > 0,.28,.8),np.where(g > 0,.95,0),1.); c[k//4*n:(k//4+1)*n,k%4*n:(k%4+1)*n,3] = disc
    # A shoulder board: gold braid at its edges, two stars and a stripe on dark red.
    u, v = (x-.5)*2, y; star = np.zeros((n,n),bool)
    for cy in (.36,.58,.80): a = np.arctan2(u,(cy-v)*2.6); q = np.hypot(u*.9,(cy-v)*2.6*1.0); star |= q < .20+.11*np.cos(5*a)
    g = (abs(u) > .80)|(v > .955)|star|(abs(abs(u)-.42) < .03); put('board',np.where(g[...,None],np.array([.80,.58,.20]),np.array([.16,.016,.020])),blur(g[...,None].astype('f4'),2)[...,0]*3,np.where(g,.32,.85),np.where(g,.9,0),1.)
    return c, d

def dyed(o, body, head):
    col = picture(o['body'],'body','color'); nor = picture(o['body'],'body','normal'); hd = picture(o['head'],'head','color'); hn = picture(o['head'],'head','normal'); S = col.shape[0]
    at = np.nan_to_num(spread(body['uv'],body['tri'],body['fit'],S)); l = light(col); ha = np.nan_to_num(spread(head['uv'],head['tri'],head['fit'],hd.shape[0])); E = o['eyes']; rough = np.full((S,S),.80,'f4'); hr = np.full(hd.shape[:2],.55,'f4')
    if o['face']: hd, hn, hr = o['face'][1].paint(head,hd,hn,hr)
    if o['face']: col = beauty.limbs(o,body,col)
    skin = is_skin(col)
    if o.get('as',o['id']) == 'ut':
        # No name, flag, rank or badge on him: the cloth gives way to its own mean there, and its patches are laid over anew.
        x, y = abs(at[...,0]), at[...,1]; on = (at[...,1] != 0).astype('f4'); cl = .5+(l-.5)*.55; mean = blur(cl[...,None]*on[...,None],24)[...,0]/np.maximum(blur(on[...,None],24)[...,0],.2); fine = cl-blur(cl[...,None],3)[...,0]; boots = y < .15; skin = skin*np.maximum(step(.05,.2,o['hand']),step(1.46,1.48,y))
        sewn = np.maximum(np.maximum(step(1.12,1.14,y)*(1-step(1.43,1.46,y))*(x < .20),step(1.02,1.05,y)*(1-step(1.44,1.47,y))*(x >= .16)),.8)*(1-skin); lum = cl+(np.clip(mean+np.clip(fine,-.05,.05),0,1)-cl)*sewn; nor = nor+(blur(nor,24)-nor)*(sewn*step(1.0,1.05,y))[...,None]*.75
        cloth = lum[...,None]*np.array([.80,.84,.78]); q = at[...,:3]*np.array([24,20,24])+3; q = np.round(q*5.5)/5.5
        for k,c in enumerate(([.44,.50,.46],[1.02,1.02,.94],[.60,.66,.62])): n = noise(q*(1+.25*k)+k*7.3)+.45*noise(q*2.7+k*3.1)+.2*noise(q*6.1); m_ = step(.0,.03,n-(.86,.95,1.04)[k])[...,None]; cloth = cloth+(lum[...,None]*np.array(c)-cloth)*m_*.9
        col = np.where(boots[...,None],col*.62,col+(np.clip(cloth,0,1)-col)*(1-np.clip(skin,0,1))[...,None])
    if o.get('as',o['id']) == 'vy':
        # The leather warmer and darker, worn at the seams; her own skin on the hands.
        lea = (at[...,1] > .93)*(skin < .5)*(l < .55); col = np.where(lea[...,None] > 0,np.clip((l[...,None]*1.25)**1.12*np.array([1.30,.70,.42]),0,1),col); rough = np.where(lea > 0,.46,rough); hood = lea*step(1.40,1.44,at[...,1])*(1-step(.13,.16,abs(at[...,0]))); col = col+(np.clip(l[...,None]*np.array([.98,.60,.42])*1.30,0,1)-col)*hood[...,None]*.8; rough = rough+(.70-rough)*hood; waist = blur(((at[...,1] > .89)*(at[...,1] < 1.0)*(at[...,2] < -.01)*(abs(at[...,0]) < .145)*(col[...,0] > 1.45*col[...,1])*(o['hand'] < .3)).astype('f4')[...,None],5)[...,0] > .25; col = np.where((waist > 0)[...,None],l[...,None]*.12,col)
    if o.get('as',o['id']) == 'lam':
        # Navy stripes on off-white, and a darker collar; trousers of grey-green canvas.
        shirt = (at[...,1] > .80)*(skin < .45); sat = col.max(-1)-col.min(-1); dark = step(.70,.42,l); base = np.array([.88,.86,.80]); col = np.where((shirt > 0)[...,None],(base*(1-dark[...,None])+np.array([.055,.105,.23])*dark[...,None])*(.55+.5*np.clip(l+dark*.6,0,1))[...,None],col)
        leg = (at[...,1] < .95)*(at[...,1] > .44)*(o['hand'] < .4)*(skin < .5)*(shirt == 0); col = np.where((leg > 0)[...,None],l[...,None]*np.array([.60,.62,.52]),col)
    if o['id'] == 'linh': m_ = blur((col.max(-1)-col.min(-1) > .16).astype('f4')[...,None],4)[...,0] > .02; col = np.where(m_[...,None],.035,col)
    if o['id'] == 'khoi':
        # The coat charcoal, nearly black; the shirt dark red; black gloves; a band of the old unit's red round the left arm.
        glove = (at[...,1] > 1.0)*0
        hand = o['hand'] > .5; shirt = (col[...,0] > 1.9*col[...,1])*(col[...,0] > .12)*(at[...,1] > 1.05)*(~hand); coat = (shirt < 1)*(at[...,1] > .13)*(~hand)
        col = np.where((coat > 0)[...,None],np.clip(.018+(l[...,None]*.42)**1.15*np.array([.40,.42,.47]),0,1),col); col = np.where((shirt > 0)[...,None],np.clip(l[...,None]*np.array([1.5,.16,.17]),0,1),col)
        col = np.where(hand[...,None],.016+l[...,None]*.075,col); rough = np.where(hand,.40,rough)
        a, e = P['upperarm_l'], P['lowerarm_l']; t = ((at[...,:3]-a)@(e-a))/((e-a)@(e-a)); arm = (at[...,0] > .19)*step(.40,.42,t)*(1-step(.64,.66,t))*coat; col = col+(np.clip(l*1.7+.25,0,1)[...,None]*np.array([.42,.035,.042])-col)*arm[...,None]
        # The scar: from over the left brow through the eye to the cheek; that eye gone pale.
        p = ha[...,:2]-E[:2]; line = np.array([[.024,.040],[.029,.018],[.033,-.004],[.037,-.030],[.046,-.052]]); dist = np.full(p.shape[:2],9.)
        for u,v in zip(line[:-1],line[1:]): k = np.clip(((p-u)@(v-u))/((v-u)@(v-u)),0,1); dist = np.minimum(dist,np.linalg.norm(p-u-k[...,None]*(v-u),axis=-1))
        dist = dist+(noise(ha*260)-.5)*.0016; ys = np.arange(hd.shape[0])[:,None]/hd.shape[0]; f = (ha[...,2] > E[2]-.045)*(ys < .72)
        inner = step(.0021,.0009,dist)*f; ring = step(.0060,.0022,dist)*f; hd = hd*(1-ring[...,None]*np.array([.10,.34,.34])); hd = hd+(np.array([.80,.56,.50])-hd)*inner[...,None]*.85; hr = hr-inner*.15
        gy, gx = np.gradient(blur(inner[...,None].astype('f4'),2)[...,0]); hn[...,0] = np.clip(hn[...,0]-gx*2.2,0,1); hn[...,1] = np.clip(hn[...,1]+gy*2.2,0,1)
        # Harder in the face, the hair a colder grey.
        hl = light(hd)[...,None]; hd = hd+((hl-.5)*1.10+.47-hd)*.22
    # Hair shines less than skin does, on the head as in the strands.
    if not o['face']: hr = hr+(.70-hr)*step(.24,.12,light(hd))
    return col, nor, rough, hd, hn, hr

def main():
    os.makedirs(OUT,exist_ok=True); stuff = stuffs()
    for o in HEROES:
        if ONLY and o['id'] not in ONLY: continue
        print('##',o['id']); parts = []; eyes = None; o['face'] = beauty.look(o)
        bones = BONES if not o['street'] else {'hip':0,'chest':1,'head':2}
        locks = glob.glob(f"{SRC}/{o['head']}/*opacity_color*") if o['id'] != 'linh' else []  # his would be a visor
        for who,part,kind in ((o['body'],'body',0),(o['head'],'head',4),*[(o['head'],'opacity',4)]*bool(locks)):
            m = load(who,part); new = o['face'][0] if o['face'] else None; m = m if part == 'body' or not new else new.head(m) if part == 'head' else new.hair(m); m['hand'] = m['w'][:,[k for n,k in BONES.items() if n.split('_')[0] in ('hand','thumb','index','middle','ring','pinky')]].sum(1)
            if o['street']: m['fit'],m['turned'] = hang(m,eyes); eyes = m['eyes'] if eyes is None else eyes
            else: m['fit'],m['turned'] = refit(m,1.0,o.get('slim',1.)); eyes = EYES
            m['kind'] = kind; parts.append(m); print('  ',part,len(m['pos']),len(m['tri']),m['fit'].min(0).round(3),m['fit'].max(0).round(3))
        body, head = parts[:2]
        if o['face'] and o.get('as',o['id']) == 'vy': q = body['fit']; body['tri'] = body['tri'][~((q[:,1] > eyes[1]-.11)&(abs(q[:,0]) > .045))[body['tri']].all(1)]   # her body's own earrings
        hair = parts[2] if locks else dict(head,fit=head['fit'][:3],turned=head['turned'][:3],tri=np.zeros((0,3),int))
        if locks: parts[2] = hair
        # Strands lie either way about; all are lit as the head beneath them is.
        q = hair['fit']-(eyes+np.array([0,.0,-.085])); q = unit(q); t = hair['tri']; g = np.cross(hair['fit'][t[:,1]]-hair['fit'][t[:,0]],hair['fit'][t[:,2]]-hair['fit'][t[:,0]]); turn = (g*q[t].mean(1)).sum(1) < 0
        hair['tri'] = np.where(turn[:,None],t[:,[0,2,1]],t); s_ = np.sign((hair['turned']*q).sum(1,keepdims=True)); hair['turned'] = unit(hair['turned']*np.where(s_ == 0,1,s_)*.45+q*.55)
        o['eyes'] = eyes; print('   eyes',eyes.round(3))
        if o['street']: bones = {**{f'j{k}':k for k in range(16)},'hip':0,'chest':1,'head':2}; bones = {n:k for n,k in sorted(bones.items(),key=lambda x: x[1]) if not n.startswith('j') or k > 2}
        tree = lambda *ms: BVHTree.FromPolygons([tuple(p) for m in ms for p in m['fit']],[tuple(int(v)+n for v in t) for m,n in zip(ms,np.cumsum([0]+[len(m['fit']) for m in ms[:-1]])) for t in m['tri']])
        o['hand'] = np.nan_to_num(spread(body['uv'],body['tri'],body['hand'][:,None],2048))[...,0]
        trunk_ = dict(body,tri=body['tri'][body['w'][body['tri']][:,:,[k for n,k in bones.items() if n in ('hip','chest','spine_01','spine_02','spine_03','upperleg_l','upperleg_r')]].sum(2).min(1) > .5]); wear = Wear(tree(head,hair) if o.get('as',o['id']) != 'lam' else tree(head),eyes,bones)
        if not o.get('plain'): globals()[o.get('as',o['id'])](o,wear,eyes,tree(body),tree(body,head),tree(trunk_))
        col, nor, rough, hd, hn, hr = dyed(o,body,head); a = np.zeros((1024,1024,4),'f4')
        if locks:
          op = bpy.data.images.load(os.path.abspath(locks[0])); op.colorspace_settings.name = 'Non-Color'; a = np.zeros(len(op.pixels),'f4'); op.pixels.foreach_get(a); a = a.reshape(op.size[1],op.size[0],-1)[::-1]; a = a.repeat(max(1,1024//op.size[1]),0).repeat(max(1,1024//op.size[0]),1); kx, ky = max(1,op.size[0]//1024), max(1,op.size[1]//1024); a = a.reshape(1024,ky,1024,kx,-1).mean((1,3))
          if o['face'] and 'locks' in o['face'][0].how: a = beauty.locks(a,o['head'])
        half = lambda a: a.reshape(a.shape[0]//2,2,a.shape[1]//2,2,-1).mean((1,3))
        c = np.zeros((H,W,4),'f4'); d = np.zeros((H,W,4),'f4'); c[...,3] = 1; d[...,:2] = .5; d[...,2] = .8
        c[:,:2048,:3] = col; d[:,:2048,:2] = nor[...,:2]; d[:,:2048,2] = rough; c[:1024,2048:3072,:3] = half(hd); d[:1024,2048:3072,:2] = half(hn)[...,:2]; d[:1024,2048:3072,2] = half(hr[...,None])[...,0]
        # What lies about a strand takes its colour, so that no edge is pale.
        good = (a[...,3:] > .25)*(a[...,:3].max(-1,keepdims=True) > .03).astype('f4'); fill = np.zeros_like(a[...,:3])+(a[...,:3]*good).sum((0,1))/max(1,good.sum())
        for k in (48,20,8,3): q = blur(good,k); fill = np.where(q > .02,blur(a[...,:3]*good,k)/np.maximum(q,1e-4),fill)
        strand = np.where(good > 0,a[...,:3],fill)
        if o['face'] and locks: q = np.concatenate([o['face'][1].strands(strand),a[...,3:]],2); q, hair['turned'] = beauty.matched(hair,head,q,hd,o['face'][1].strand,*(o['face'][1].how.get('match',(1.2,.8)) if o['face'][1].how.get('natural') else ())); strand = q[...,:3]
        if o['face'] and 'tail' in o['face'][1].how: beauty.core(hair,a[...,3],bones['head']); q = hair['fit']-np.array([o['face'][1].how['tail'][0],0,o['face'][1].how['tail'][1]]); q[:,1] = .010; hair['turned'] = unit(hair['turned']*.2+unit(q)*.8*(hair['fit'][:,2:] < -.06)); t = hair['tri']; f = hair['fit'][t]; g = np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0]); hair['tri'] = np.where(((g*hair['turned'][t].sum(1)).sum(1) < 0)[:,None],t[:,[0,2,1]],t)   # a tail is lit as one round thing
        if o['id'] == 'khoi': strand = light(strand)[...,None]*np.array([1.02,1.,.97])*.92
        c[:1024,3072:,:3] = strand; c[:1024,3072:,3] = np.clip(a[...,3]*1.35,0,1); d[:1024,3072:,2] = .86 if o['face'] else .66
        c[1024:,2048:3072] = stuff[0]; d[1024:,2048:3072] = stuff[1]
        for name,a in (('',c),('-n',d)) if o['id'] != 'ut-s' else (): (np.clip(a,0,1)*255+.5).astype('u1').tofile(f"{OUT}/cast-{o['id']}{name}.raw")
        for m,(x,y,s) in zip(parts,((0,0,2048),(2048,0,1024),(3072,0,1024))): m['uv'] = (np.array([x,y])+np.clip(m['uv'],0,1)*s)/np.array([W,H])
        acc = {k:[] for k in ('pos','nor','uv','joints','weights','kind','index')}; n = 0
        for m in [*parts,*wear.parts]:
            w = m['w']; jo = np.argsort(-w,1)[:,:4]; we = np.take_along_axis(w,jo,1); we = np.round(we/we.sum(1,keepdims=True)*255).astype(int); we[:,0] += 255-we.sum(1)
            for k,v in (('pos',m['fit'].astype('<f4')),('nor',np.round(np.c_[m['turned'],np.zeros(len(w))]*127).astype('i1')),('uv',np.round(m['uv']*65535).astype('<u2')),('joints',jo.astype('u1')),('weights',we.astype('u1')),('kind',np.full(len(w),m['kind'],'u1')),('index',(m['tri'].ravel()+n).astype('<u2'))): acc[k].append(v)
            n += len(w)
        blob = b''; meta = {}
        for k,v in acc.items(): a = np.concatenate(v); blob += b'\0'*(-len(blob)%4); meta[k] = [len(blob),int(a.size)]; blob += a.tobytes()
        text = json.dumps(dict(body=meta),separators=(',',':')).encode(); text += b' '*(-(len(text)+4)%4)
        open(f"{OUT}/cast-{o['id']}.bin",'wb').write(struct.pack('<I',len(text))+text+blob); print('   vertices',n,'bytes',len(blob))
if __name__ == '__main__': main()
