"""How the people of the film stand and move: recorded movements (moves.py) laid on the avatars' own bones,
turned further by hand where a picture asks for it: a hand to a cup, a head towards another, a smile.
All reckoned here from the time alone, then written as keys, so that a picture is always the same."""
import bpy, os, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))
moves = {}
def move(name):
    if name not in moves: z = np.load(f'{ROOT}/out/moves/{name}.npz',allow_pickle=False); moves[name] = dict(names=[str(x) for x in z['names']],turn=z['turn'].astype(float),at=z['at'].astype(float),fps=float(z['fps']))
    return moves[name]
unit = lambda v: np.asarray(v,float)/max(1e-9,np.linalg.norm(v))
def about(axis, deg):
    a = math.radians(deg); x, y, z = unit(axis); K = np.array([[0,-z,y],[z,0,-x],[-y,x,0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def onto(a, b):  # the shortest turn from one way to another
    a, b = unit(a), unit(b); v = np.cross(a,b); c = float(a@b)
    if c < -.9999: return about(np.cross(a,[.3,.5,.8]),180)
    K = np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def square(R): u, _, v = np.linalg.svd(R); return u@v
X, Y, Z = np.eye(3)
LID = [2.4,10.5]   # how far a lid goes, in mm: forward, down
FACE = ('Eye','Jaw','Mouth','Lip','Brow','Cheek','Nose','Tongue','Lash')

class Actor:
    """One of out/actors, standing at `where`, turned `turn` degrees about the upright (0: facing -y)."""
    def __init__(self, who, where=(0,0,0), turn=0., size=1., home=None, name=None):
        with bpy.data.libraries.load(f'{ROOT}/out/actors/{who}/{who}.blend') as (a,b): b.objects = list(a.objects)
        self.arm = next(o for o in b.objects if o.type == 'ARMATURE'); self.skin = [o for o in b.objects if o.type == 'MESH']
        for o in (self.arm,*self.skin): (home or bpy.context.scene.collection).objects.link(o)
        self.who = who; self.arm.name = (name or who)+' bones'; self.size = size; self.place(where,turn); B = self.arm.data.bones; self.names = [b.name for b in B]; self.at_ = {n:k for k,n in enumerate(self.names)}; self.up = [self.at_[b.parent.name] if b.parent else -1 for b in B]
        M = np.array([np.array(b.matrix_local) for b in B]); self.R0, self.P0 = M[:,:3,:3], M[:,:3,3]; self.order = sorted(range(len(B)),key=lambda k: self.deep(k)); self.kids = {k:[j for j in range(len(B)) if self.under(j,k)] for k in range(len(B))}
        self.eyes = np.array(self.arm['eyes']); self.sole = -float(self.arm['foot']); self.rest(); self.keyed = False
        for b in self.arm.pose.bones: b.rotation_mode = 'QUATERNION'
    def deep(self, k):
        n = 0
        while self.up[k] >= 0: k = self.up[k]; n += 1
        return n
    def under(self, j, k):
        while j >= 0:
            if j == k: return True
            j = self.up[j]
        return False
    def bare(self, which, kind):
        """Takes off what is worn there; `which(points at rest)` tells what."""
        for o in self.skin:
            m = o.data = o.data.copy(); q = np.zeros(3*len(m.vertices)); m.attributes['rest'].data.foreach_get('vector',q); on = which(q.reshape(-1,3)); mats = [x.name.split('.')[0].endswith(' '+kind) for x in m.materials]; import bmesh; b = bmesh.new(); b.from_mesh(m); bmesh.ops.delete(b,geom=[f for f in b.faces if mats[f.material_index] and all(on[v.index] for v in f.verts)],context='FACES'); b.to_mesh(m); b.free()
    def place(self, where, turn=0.):
        self.where = np.array(where,float); self.turned = turn; self.arm.location = where; self.arm.rotation_euler = (0,0,math.radians(turn)); self.arm.scale = (self.size,)*3; self.Q = about(Z,turn); return self
    def local(self, p): return (np.asarray(p,float)-self.where-[0,0,self.drop*self.size])@self.Q/self.size
    def world(self, p): return (np.asarray(p,float)*self.size)@self.Q.T+self.where+[0,0,self.drop*self.size]
    # ---- the pose
    def rest(self): self.R = self.R0.copy(); self.hips = None; self.push = np.zeros_like(self.P0); self.drop = 0.; self.solve(); return self
    def play(self, name, t=0., speed=1., amount=1., only=None, hips=True, still=False):
        """The movement as it is `t` seconds in (going round and round), all of it or some (`only`: names it begins with)."""
        m = move(name); n = len(m['turn']); f = t*speed*m['fps']%max(1,n-1); a, k = int(f), f-int(f); b = min(a+1,n-1); at = {x:j for j,x in enumerate(m['names'])}
        for x,i in self.at_.items():
            if x not in at or any(q in x for q in FACE) or (only and not x.startswith(tuple(only))): continue
            j = at[x]; r = square(m['turn'][a,j]*(1-k)+m['turn'][b,j]*k); self.R[i] = r if amount >= 1 else square(self.R[i]*(1-amount)+r*amount)
        if hips and not only:
            j = at['Pelvis']; p = m['at'][a,j]*(1-k)+m['at'][b,j]*k; g = min(m['at'][0,at['L Foot'],2],m['at'][0,at['R Foot'],2]); size = self.long()/self.length(m,at); stride = m['at'][-1,j,1]-m['at'][0,j,1]; round_ = math.floor(t*speed*m['fps']/max(1,n-1)); gone = p[1]+(round_*stride if abs(stride) > 1 else 0); self.hips = np.array([p[0]*size,gone*size,p[2]*size]) if not still else np.array([0,0,p[2]*size])
        # The face goes with the head.
        self.carry(); self.solve(); return self
    def carry(self):
        h = self.at_['Head']; d = self.R[h]@self.R0[h].T
        for k in self.kids[h]:
            if k != h: self.R[k] = d@self.R0[k]
    def long(self): p = lambda n: self.P0[self.at_[n]]; return np.linalg.norm(p('L Thigh')-p('L Calf'))+np.linalg.norm(p('L Calf')-p('L Foot'))
    def length(self, m, at): p = lambda n: m['at'][0,at[n]]; return np.linalg.norm(p('L Thigh')-p('L Calf'))+np.linalg.norm(p('L Calf')-p('L Foot'))
    def solve(self):
        P = np.zeros_like(self.P0); hip = self.at_['Pelvis']
        for k in self.order:
            u = self.up[k]
            if u < 0: P[k] = self.P0[k]
            else: P[k] = P[u]+self.R[u]@self.R0[u].T@(self.P0[k]-self.P0[u]+self.push[k])
            if k == hip and self.hips is not None: P[k] = self.hips
        self.P = P; return self
    def bone(self, n): return self.P[self.at_[n]]
    def spot(self, n, off=(0,0,0)):  # where a bone is in the world, or a point fixed to it (told as it was at rest)
        k = self.at_[n]; return self.world(self.P[k]+self.R[k]@self.R0[k].T@np.array(off,float))
    def turn(self, n, axis, deg):
        """A bone and all it bears, about an axis of the body's own (x: its left, -y: its front, z: up)."""
        D = about(axis,deg)
        for k in self.kids[self.at_[n]]: self.R[k] = D@self.R[k]
        return self.solve()
    def lean(self, forward=0., side=0., twist=0., over=('Spine','Spine1','Spine2')):
        for n in over:
            if forward: self.turn(n,X,forward/len(over))
            if side: self.turn(n,Y,side/len(over))
            if twist: self.turn(n,Z,twist/len(over))
        return self
    def aim(self, n, tail, way):  # turn a bone so that its next one lies that way
        k = self.at_[n]; D = onto(self.bone(tail)-self.bone(n),way)
        for j in self.kids[k]: self.R[j] = D@self.R[j]
        return self.solve()
    def reach(self, side, to, elbow=(0,0,-1), hand=None, world=True, palm=None, amount=1., much=1.):
        """The wrist to a point; `elbow`: which way it points; `hand`: which way the fingers, `palm`: which way the palm looks. `much` below 1: elbow and hand are turned so far only from how they are."""
        U, F, H = (f'{side} {x}' for x in ('UpperArm','Forearm','Hand')); w = lambda v: np.asarray(v,float)@self.Q if world else np.asarray(v,float); g = self.local(to) if world else np.asarray(to,float); s = self.bone(U); g = self.bone(H)*(1-amount)+g*amount
        a, b = np.linalg.norm(self.bone(F)-s), np.linalg.norm(self.bone(H)-self.bone(F)); d = g-s; l = np.linalg.norm(d); k = .97*(a+b); l = k+.03*(a+b)*(1-math.exp((k-l)/(.03*(a+b)))) if l > k else l; l = np.clip(l,abs(a-b)+.01,(a+b)*.9995);   # an arm is never quite straight: the elbow would snap
        d = unit(d); e = w(elbow); e = unit(e-d*(e@d)); o = self.bone(F)-s; o = unit(o-d*(o@d)); e = e if much >= 1 else unit(e*much+o*(1-much)); e = unit(e-d*(e@d)); c = (a*a+l*l-b*b)/(2*a*l); self.aim(U,F,d*c+e*math.sqrt(max(0,1-c*c))); self.aim(F,H,s+d*l-self.bone(F))
        if hand is not None: self.hand(side,hand,palm,world,much)
        return self
    def hand(self, side, fingers, palm=None, world=True, much=1.):
        w = lambda v: unit(np.asarray(v,float)@self.Q if world else v); H = f'{side} Hand'; y = w(fingers); m, i, p = (self.bone(f'{side} Finger{x}') for x in ('2','1','4')); a = unit(m-self.bone(H)); s = unit(i-p); n = unit(np.cross(s,a))*(1 if side == 'R' else -1); s = np.cross(n,a)
        z = w(palm) if palm is not None else n; z = unit(z-y*(z@y)); D = np.stack([y,z,np.cross(y,z)],1)@np.stack([a,n,np.cross(a,n)],1).T; k = self.at_[H]; D = D if much >= 1 else square(np.eye(3)*(1-much)+D*much)
        for j in self.kids[k]: self.R[j] = D@self.R[j]
        # Part of the turning is the forearm's.
        return self.solve()
    def palm(self, side): m, i, p, h = (self.bone(f'{side} {x}') for x in ('Finger2','Finger1','Finger4','Hand')); return unit(np.cross(unit(i-p),unit(m-h)))*(1 if side == 'R' else -1)
    def curl(self, side, fingers=(30,30,30,30), thumb=0.):
        """How far each finger is bent, all its joints, in degrees more than it is."""
        for f,d in enumerate(fingers,1):
            for j in ('','1','2'):
                n = f'{side} Finger{f}{j}'
                if n not in self.at_: continue
                i, p = self.bone(f'{side} Finger1'), self.bone(f'{side} Finger4'); self.turn(n,(i-p)*(1 if side == 'R' else -1),d)
        if thumb: h = self.bone(f'{side} Finger2')-self.bone(f'{side} Hand'); [self.turn(f'{side} Finger0{j}',h*(1 if side == 'R' else -1),thumb*(.4 if j else .6)) for j in ('','1') if f'{side} Finger0{j}' in self.at_]
        return self
    def fist(self, side, much=1.): return self.curl(side,(62*much,)*4,40*much)
    def look(self, to, amount=1., eyes=.4, neck=.35, roll=0., level=.8):
        """The head, and for the rest the eyes, towards a point."""
        g = self.local(to); h = self.at_['Head']; c = self.P[h]+self.R[h]@self.R0[h].T@(self.eyes-self.P0[h]); f = self.R[h]@self.R0[h].T@np.array([0,-1.,0]); d = unit(g-c); D = onto(f,d); q = Quaternion(Matrix(D.tolist()).to_quaternion()); a, ax = math.degrees(q.angle), np.array(q.axis[:]); share = amount*(1-eyes*.5); arms = [j for q in 'LR' if f'{q} Clavicle' in self.at_ for j in self.kids[self.at_[f'{q} Clavicle']]]; had = self.R[arms].copy()
        if a > .1: self.turn('Neck',ax,a*share*neck); self.turn('Head',ax,a*share*(1-neck))
        # `level`: more of the lean to a side that the head has (above 0), or upright again (-1).
        x = self.R[h]@self.R0[h].T@X; f = self.R[h]@self.R0[h].T@np.array([0,-1.,0]); s = math.degrees(math.asin(np.clip(x[2],-1,1))); self.turn('Head',f,s*level*amount+roll)
        self.R[arms] = had; self.solve()   # the shoulders hang on the neck, but do not turn with it
        self.gaze(g); return self
    def gaze(self, g, most=24):
        for n in ('LEye','REye'):
            k = self.at_.get(n)
            if k is None: continue
            h = self.at_['Head']; f = self.R[h]@self.R0[h].T@np.array([0,-1.,0]); d = unit(g-self.P[k]); D = onto(f,d); q = Matrix(D.tolist()).to_quaternion(); a = min(most,math.degrees(q.angle)); T = about(q.axis[:],a) if a > .05 else np.eye(3); self.R[k] = T@self.R[h]@self.R0[h].T@self.R0[k]
        return self.solve()
    def face(self, smile=0., open=0., blink=0., brows=0., worry=0., squint=0., round=0.):
        """A smile, the mouth open, the lids down, the brows up, the lips drawn together as for an o: each from 0 to 1."""
        P = self.push; P[:] = 0; h = self.at_['Head']; H = self.R[h]@self.R0[h].T; put = lambda n, v: P.__setitem__(self.at_[n],np.array(v)/1000) if n in self.at_ else None; add = lambda n, v: P.__setitem__(self.at_[n],P[self.at_[n]]+np.array(v)/1000) if n in self.at_ else None
        for s,x in (('L',1),('R',-1)):
            add(s+'MouthCorner',(x*4.2*smile,2.4*smile,4.0*smile)); add(s+'MouthBottom',(x*1.0*smile,.5*smile,.8*smile)); add(s+'MouthTop',(x*.8*smile,.6*smile,.8*smile)); add(s+'Cheek',(x*1.2*smile,-1.6*smile,3.4*smile)); add(s+'MouthCorner',(-x*5.5*round,-2.6*round,-2.0*open)); add(s+'MouthTop',(-x*1.6*round,-3.4*round,.6*round)); add(s+'MouthBottom',(-x*1.6*round,-3.2*round,-.6*round))
            add(s+'OuterEyebrow',(0,0,4*brows-1.0*worry)); add(s+'InnerEyebrow',(x*-.8*worry,0,4*brows+3.0*worry)); add(s+'EyeBlinkBottom',(0,0,1.0*smile+1.2*squint+1.2*blink)); add(s+'EyeBlinkTop',(0,-LID[0]*blink,-LID[1]*blink))   # the lid goes down over the ball: turned alone it hardly moves, its bone lies in it
            for n,deg in ((s+'EyeBlinkTop',24*blink+5*smile+6*squint),(s+'EyeBlinkBottom',-7*blink-2*smile)):
                if n in self.at_: self.R[self.at_[n]] = about(H@X,deg)@H@self.R0[self.at_[n]]
        j = self.at_.get('MJaw')
        if j is not None:
            for k in self.kids[j]: self.R[k] = about(H@X,17*open)@H@self.R0[k]
        return self.solve()
    def ground(self, z=0.):
        """Down, or up, until the lower foot stands at `z`."""
        low = []
        for n in ('L Foot','R Foot','L Toe0','R Toe0'): k = self.at_[n]; low.append(self.P[k][2]-(self.P0[k][2]+self.sole))
        self.drop = (z-self.where[2])/self.size-min(low); return self
    def sit(self, z):  # until what one sits with is at that height
        self.drop = (z-self.where[2])/self.size-(self.bone('Pelvis')[2]-.105); return self
    # ---- written down
    def write(self, frame=None):
        A = self.arm.pose.bones
        for k in self.order:
            b, u = A[self.names[k]], self.up[k]; L = self.R0[k] if u < 0 else self.R0[u].T@self.R0[k]; W = self.R[k] if u < 0 else self.R[u].T@self.R[k]; q = Matrix((L.T@W).tolist()).to_quaternion()
            if frame is not None and self.keyed and q.dot(self.last[k]) < 0: q.negate()
            if not self.keyed: self.last = getattr(self,'last',{})
            self.last[k] = q.copy(); b.rotation_quaternion = q; want = self.P[k]; own = self.P0[k] if u < 0 else self.P[u]+self.R[u]@self.R0[u].T@(self.P0[k]-self.P0[u]); D = (self.R[u] if u >= 0 else np.eye(3))@(self.R0[u].T@self.R0[k] if u >= 0 else self.R0[k]); v = D.T@(want-own); b.location = v
            if frame is not None:
                b.keyframe_insert('rotation_quaternion',frame=frame)
                if np.abs(v).max() > 1e-6 or self.names[k] in ('Pelvis','Root') or self.push.any(): b.keyframe_insert('location',frame=frame)
        self.arm.location = self.where+[0,0,self.drop*self.size]
        if frame is not None: self.arm.keyframe_insert('location',frame=frame); self.keyed = True
        return self
def show(actor, how, frame, blur=True):
    """`how(actor, seconds)`: the pose; written for this picture and a little before and after it, for what moves is not sharp."""
    for f in ((frame-1,frame,frame+1) if blur else (frame,)): actor.rest(); how(actor,f/24); actor.write(f)
