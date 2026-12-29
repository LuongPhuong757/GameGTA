"""Faces made over for heroes.py: the avatars (Rocketbox, MIT) all have the same sheet under
the face, so that a point of one has its fellow on every other. A face here is one of them
blended with others by that, then moulded (eyes, nose, jaw, lips) by soft pushes, and its skin
painted anew: evened out, toned, with brows, lips and eyes of its own. As many points and
triangles as before, on the same bones. The faces are invented; they are no one's likeness."""
import numpy as np, glob, os
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import cast
from cast import load, picture, light, step, unit, spread, noise

smooth = lambda x: (lambda t: t*t*(3-2*t))(np.clip(x,0,1))
fall = lambda d, a, b: 1-smooth((d-a)/(b-a))          # 1 as far as a, 0 from b on
def blur(a, r):
    """cast's, but the wide ones on a quarter of the sheet, for speed."""
    if r < 12 or a.shape[0]%4: return cast.blur(a,r)
    h, w = a.shape[0]//4, a.shape[1]//4; q = cast.blur(a.reshape(h,4,w,4,-1).mean((1,3)),max(1,round(r/4))); return cast.blur(q.repeat(4,0).repeat(4,1),2)
# ---- the shape ---------------------------------------------------------------
def fellow(name):
    """→ where on this avatar's head, from between its eyes, lies a point of the sheet."""
    m = load(name,'head'); E = (m['joints']['REye']+m['joints']['LEye'])/2
    tree = BVHTree.FromPolygons([(*map(float,u),0.) for u in m['uv']],[tuple(map(int,t)) for t in m['tri']])
    def at(uv):
        out = np.zeros((len(uv),3)); ok = np.zeros(len(uv))
        for k,u in enumerate(uv):
            p,_,i,d = tree.find_nearest(Vector((float(u[0]),float(u[1]),0)))
            t = m['tri'][i]; a = m['uv'][t]; q = np.linalg.lstsq(np.c_[a,np.ones(3)].T,np.array([p[0],p[1],1]),rcond=None)[0]
            out[k] = q@m['pos'][t]-E; ok[k] = d < .004
        return out, ok
    return at
def among(uv):  # how much of the face a point of the sheet is: 1 on it, 0 at the hair, the ears and the neck
    return fall(np.hypot((uv[:,0]-.5)/.20,(uv[:,1]-.35)/np.where(uv[:,1] > .35,.19,.17)),.62,1.05)*(uv[:,1] < .60)
def mould(p, how):
    """The pushes, on points from between the eyes, in metres."""
    p = p.copy(); mm = .001
    for kind,*a in how:
        if kind == 'scale':      # middle, how far whole, how far at all, three factors; both sides
            c, r0, r1, f = a; c = np.array(c)*mm; f = np.array(f)
            q = p.copy()
            for s in ((1,-1) if c[0] else (1,)):
                m = c*[s,1,1]; w = fall(np.linalg.norm(p-m,axis=1),r0*mm,r1*mm)[:,None]; q += (p-m)*(f-1)*w
            p = q
        elif kind == 'push':
            c, r0, r1, d = a; c = np.array(c)*mm; d = np.array(d)*mm; q = p.copy()
            for s in ((1,-1) if c[0] else (1,)): q += d*[s,1,1]*fall(np.linalg.norm(p-c*[s,1,1],axis=1),r0*mm,r1*mm)[:,None]
            p = q
        elif kind == 'jaw':      # narrower from the cheekbones down, most at the angle of the jaw
            k, chin = a; y = p[:,1]/mm; w = smooth((-28-y)/45)*(1-smooth((-118-y)/30)); c = smooth((-78-y)/25)*(1-smooth((-118-y)/30))
            x = abs(p[:,0])/mm; p[:,0] *= 1-w*k*smooth((x-8)/28)-c*chin
        elif kind == 'short':    # the face from below the eyes down
            k, = a; y = p[:,1]/mm; front = smooth((p[:,2]/mm+55)/45); p[:,1] += front*k*mm*smooth((-12-y)/90)*(1-smooth((-112-y)/45))
        elif kind == 'wide':     # the cheekbones
            k, = a; y = p[:,1]/mm; w = np.exp(-((y+25)/26)**2)*smooth((abs(p[:,0])/mm-25)/25)*smooth((p[:,2]/mm+70)/50); p[:,0] *= 1+k*w
        elif kind == 'neck':     # slighter, down to where the collar hides it
            k, = a; y = p[:,1]/mm; w = smooth((-100-y)/30)*(1-smooth((-175-y)/25)); p[:,0] *= 1-k*w
        elif kind == 'flat':     # the ridge of the brow taken back
            k, = a; y = p[:,1]/mm; w = np.exp(-((y-19)/11)**2)*smooth((p[:,2]/mm-2)/12); p[:,2] -= k*mm*w
    return p
def turned(pos, tri, new, nor):
    """The normals, turned as the ground under them was."""
    key = np.unique(np.round(pos*1e5).astype(int),axis=0,return_inverse=True)[1].ravel()
    def own(p):
        f = np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]); n = np.zeros((key.max()+1,3))
        for k in range(3): np.add.at(n,key[tri[:,k]],f)
        return unit(n[key])
    a, b = own(pos), own(new); v = np.cross(a,b); c = (a*b).sum(1,keepdims=True); return unit(nor*c+np.cross(v,nor)+v*(v*nor).sum(1,keepdims=True)/(1+np.maximum(c,-.9)))

class Face:
    def __init__(self, how): self.how = how; self.old = None
    def head(self, m):
        E = self.E = (m['joints']['REye']+m['joints']['LEye'])/2; p = m['pos']-E; w = among(m['uv']); q = p.copy(); on = w > 0
        for name,k in self.how.get('blend',()):
            to, ok = fellow(name)(m['uv'][on]); q[on] += (to-p[on])*(k*w[on]*ok)[:,None]
        # What the blend tore between points that share a place is drawn together again.
        key = np.unique(np.round(p*1e5).astype(int),axis=0,return_inverse=True)[1].ravel(); n = np.bincount(key); q = np.stack([np.bincount(key,q[:,k])/n for k in range(3)],1)[key]
        if 'less' in self.how: m = dict(m,tri=m['tri'][~self.how['less'](m['uv'])[m['tri']].all(1)])
        if self.how.get('natural'): m = dict(m,tri=m['tri'][~((p[:,1] < -.150)&(abs(p[:,0]) > .080))[m['tri']].all(1)])   # under the jacket
        self.old, self.moved = p, q-p; self.uv = m['uv']; new = mould(q,self.how['mould']); new = self.pressed(new) if 'under' in self.how else new; self.final = new
        nor = turned(p,m['tri'],new,m['nor']); self.tri = m['tri']; return dict(m,pos=new+E,nor=nor)
    def rim(self, q): return .010+.036*np.maximum(0,np.cos(np.arctan2(q[:,0],q[:,2]+.085)))
    def pressed(self, q):    # the hair under a cap lies flat
        c = np.array([0,.035,-.085]); return c+(q-c)*(1-self.how['under']*smooth((q[:,1]-self.rim(q)-.004)/.030))[:,None]
    def hair(self, m):
        """Strands and lashes go with the skin they are near to."""
        p = m['pos']-self.E; d = np.zeros_like(p); face = among(self.uv) > 0; a, mv = self.old[face], self.moved[face]
        for k in range(0,len(p),256):
            r = np.linalg.norm(p[k:k+256,None]-a[None],axis=2); near = np.argsort(r,1)[:,:6]; rr = np.take_along_axis(r,near,1); w = 1/(rr+.0008)**2
            d[k:k+256] = (mv[near]*w[...,None]).sum(1)/w.sum(1)[:,None]*fall(rr[:,0],.004,.030)[:,None]
        m = dict(m,pos=mould(p+d,self.how['mould'])+self.E); q = m['pos']-self.E
        if self.how.get('bare_ears'): m['tri'] = m['tri'][~((abs(q[:,0]) > .060)&(q[:,1] < -.02))[m['tri']].any(1)]
        if 'under' in self.how:   # nothing stands up through a cap
            m['tri'] = m['tri'][(q[:,1] < self.rim(q)-.002)[m['tri']].all(1)]
        return self.fringe(m) if 'fringe' in self.how else m
    def fringe(self, m):
        """Locks over the brow: each from where, how wide, to where, and which piece of the sheet."""
        tree = BVHTree.FromPolygons([tuple(map(float,v)) for v in self.final],[tuple(map(int,t)) for t in self.tri]); add = {k:[] for k in ('pos','nor','uv','w','tri')}; n = len(m['pos'])
        head = np.zeros(m['w'].shape[1]); head[cast.BONES['head']] = 1
        room = rooms(self.how['locks'])
        for (x0,y0),(x1,y1),wide,kind,out in self.how['fringe']:
            x, y = room[abs(kind)-1]; u0, u1, v0, v1 = (x+2)/1024, (x+LOCK[0]-2)/1024, (y+2)/1024, (y+LOCK[1]-2)/1024; u0, u1 = (u0,u1) if kind > 0 else (u1,u0)
            P, N, T = [], [], []
            for i,t in enumerate(np.linspace(0,1,5)):
                for j,k in enumerate((-1,0,1)):
                    x = (x0+(x1-x0)*t**1.4+k*wide*(1-.35*t))/1000; y = (y0+(y1-y0)*t)/1000; hit = tree.ray_cast(Vector((x,y,.3)),Vector((0,0,-1)),1); z = hit[0][2] if hit[0] else 0
                    P.append([x,y,z+(out*(.5+1.1*np.sin(np.pi*min(1,t*.9)))-.8*abs(k))/1000]); N.append(unit(np.array([x*6,.35,1.]))); T.append([u0+(u1-u0)*(k+1)/2,v0+(v1-v0)*t])
            add['pos'].append(np.array(P)+self.E); add['nor'].append(np.array(N)); add['uv'].append(np.array(T)); add['w'].append(np.tile(head,(15,1))); g = np.arange(15).reshape(5,3)
            a, b, c, d = g[:-1,:-1], g[:-1,1:], g[1:,:-1], g[1:,1:]; add['tri'].append(n+np.concatenate([np.stack([a,c,b],-1).reshape(-1,3),np.stack([b,c,d],-1).reshape(-1,3)])); n += 15
        return dict(m,ours=len(self.how['fringe'])*15,**{k:np.concatenate([m[k],*v]) for k,v in add.items()})

# ---- the skin ------------------------------------------------------------------
S = 2048
V, U = (np.mgrid[0:S,0:S].astype('f4')+.5)/S; M = abs(U-.5)          # M: how far from the middle, both halves alike
bell = lambda u, v, a, b: np.exp(-((M-u)/a)**2-((V-v)/b)**2)
oval = lambda u, v, a, b, soft=.25: fall(np.hypot((M-u)/a,(V-v)/b),1-soft,1+soft)
def fill(a, good, radii=(64,24,9,3)):
    """`a` where `good`, elsewhere what lies about it."""
    g = good[...,None].astype('f4'); out = np.zeros_like(a)+(a*g).sum((0,1))/max(1,g.sum())
    for r in radii: q = blur(g,r); out = np.where(q > .03,blur(a*g,r)/np.maximum(q,1e-4),out)
    return out
def strokes(lines, wide):
    """Fine hairs: each from, bend, to, how strong → how dark, on the sheet."""
    out = np.zeros((S,S),'f4')
    for a,b,c,k in lines:
        t = np.linspace(0,1,14)[:,None]; q = ((1-t)**2*a+2*t*(1-t)*b+t*t*c)*S; lo = np.floor(q.min(0)).astype(int)-4; hi = np.ceil(q.max(0)).astype(int)+5
        y, x = np.mgrid[lo[1]:hi[1],lo[0]:hi[0]]; g = np.stack([x,y],-1)+.5; best = np.zeros(g.shape[:2])
        for i in range(len(q)-1):
            d = q[i+1]-q[i]; s = np.clip(((g-q[i])@d)/max(1e-9,d@d),0,1); r = np.linalg.norm(g-q[i]-s[...,None]*d,axis=-1); w = wide*(1-.75*(i+s)/(len(q)-1))
            best = np.maximum(best,np.clip(1.15-r/np.maximum(w,.25),0,1))
        z = out[lo[1]:hi[1],lo[0]:hi[0]]; z[:] = 1-(1-z)*(1-best*k)
    return out
def brows(b, seed=5):
    """`b`: points of its middle line (from the nose outwards) and half its height there, how many hairs."""
    r = np.random.default_rng(seed); P = np.array(b['line'],float); T = np.linspace(0,1,len(P)); H = b['tall']; lines = []; soft = np.zeros((S,S),'f4')
    at = lambda t: np.array([np.interp(t,T,P[:,k]) for k in range(2)]); tall = lambda t: np.interp(t,np.linspace(0,1,len(H)),H)
    for side in (1,-1):
        for _ in range(b['hairs']):
            t = r.random()**.92; h = r.uniform(-1,1); a = at(t)+np.array([0,h*tall(t)*.8]); along = unit(at(min(1,t+.06))-at(max(0,t-.06)))
            up = np.interp(t,[0,.25,.7,1],[1.25,.62,.18,.05])*(1 if h > -.3 else .55); d = unit(along+np.array([0,-up]))*r.uniform(.010,.018)*b.get('long',1.)
            m = a+d*.5+np.array([0,-.0012]); c = a+d+np.array([0,h*-.001]); lines.append([np.array([.5+side*q[0],q[1]]) for q in (a,m,c)]+[r.uniform(.45,.95)*np.interp(t,[0,.12,.8,1],[.55,1,1,.7])])
    t_ = np.interp(M,P[:,0],T,left=-1,right=-1); mid = np.interp(M,P[:,0],P[:,1]); hh = np.interp(np.clip(t_,0,1),np.linspace(0,1,len(H)),H); soft = fall(abs(V-mid)/np.maximum(hh,1e-4),.35,1.25)*smooth(t_/.16)*smooth((1.04-t_)/.14)*(t_ >= 0)
    return np.clip(strokes(lines,b.get('wide',1.5))*b['dark']+blur(soft[...,None],2)[...,0]*b['soft'],0,1)

LOCK = (120,150)      # a lock's piece of the strands' sheet
def opacity(name):
    f = glob.glob(f'{cast.SRC}/{name}/*opacity_color*')[0]; op = bpy.data.images.load(os.path.abspath(f)); op.colorspace_settings.name = 'Non-Color'; a = np.zeros(len(op.pixels),'f4'); op.pixels.foreach_get(a); a = a.reshape(op.size[1],op.size[0],-1)[::-1]; k = max(1,op.size[0]//1024)
    return a.reshape(1024,k,1024,k,-1).mean((1,3))[...,3]
found = {}
def rooms(name, n=3):
    """Where on that avatar's sheet of strands nothing lies, for locks of our own."""
    if name in found: return found[name]
    full = np.pad(np.cumsum(np.cumsum(opacity(name) > .004,0),1),((1,0),(1,0))); w, h = LOCK; out = []
    for y in range(8,1024-h-8,16):
        for x in range(8,1024-w-8,16):
            if full[y+h+6,x+w+6]-full[y-6,x+w+6]-full[y+h+6,x-6]+full[y-6,x-6] == 0 and all(abs(x-a) > w+6 or abs(y-b) > h+6 for a,b in out): out.append((x,y))
            if len(out) == n: found[name] = out; return out
    raise SystemExit('no room for locks on '+name)
def locks(a, name):
    w, h = LOCK; Y, X = (np.mgrid[0:h,0:w]+.5)
    for k,(x0,y0) in enumerate(rooms(name)):
        r = np.random.default_rng(20+k); al = np.zeros((h,w)); lu = np.full((h,w),.07); tip = (.40,.62,.50)[k]; bend = (.12,-.10,.05)[k]; split = (.16,.20,.12)[k]
        for i in range(64):
            u = r.uniform(.10,.90); g = np.sign(r.random()-.42)*split*.5; end = r.uniform(.62,.97)-.30*abs(u-.5); t = np.linspace(0,1,12)
            px = (u+(tip+g+(u-.5)*.22-u)*t**1.5+bend*np.sin(np.pi*t)*.5+r.normal(0,.012)*t)*w; py = t*end*h; best = np.zeros((h,w))
            for j in range(11):
                d = np.array([px[j+1]-px[j],py[j+1]-py[j]]); z = np.clip(((X-px[j])*d[0]+(Y-py[j])*d[1])/(d@d),0,1); q = np.hypot(X-px[j]-z*d[0],Y-py[j]-z*d[1]); wide = 2.3*(1-.82*((j+z)/11)**1.3); best = np.maximum(best,np.clip(wide+.5-q,0,1)*np.minimum(1,wide/1.1))
            v = r.uniform(.035,.115); lu = lu+(v-lu)*best; al = 1-(1-al)*(1-best*.93)
        a[y0:y0+h,x0:x0+w,:3] = lu[...,None]; a[y0:y0+h,x0:x0+w,3] = al*smooth(Y/h/.10)
    return a
def matched(hair, head, strand, sheet, hairy, most=1.5, least=.55):
    """Each piece of the strands as light as the hair painted under it, and lit as that is, so that none ends in a band."""
    n = len(hair['fit']); root = np.arange(n)
    def top(i):
        while root[i] != i: root[i] = root[root[i]]; i = root[i]
        return i
    same = {}
    for i,p in enumerate(np.round(hair['fit']*1e5).astype(int)): root[top(i)] = top(same.setdefault(tuple(p),i))
    for a,b,c in hair['tri']: root[top(a)] = top(b); root[top(b)] = top(c)
    isle = np.array([top(i) for i in range(n)]); pick = lambda img, uv: img[np.clip((uv[:,1]*img.shape[0]).astype(int),0,img.shape[0]-1),np.clip((uv[:,0]*img.shape[1]).astype(int),0,img.shape[1]-1)]
    dark = pick(hairy,head['uv']) > .6; at, un = head['fit'][dark], pick(light(blur(sheet,9))[...,None],head['uv'][dark])[:,0]; nor = head['turned'][dark]; near = np.zeros(n,int); far = np.zeros(n)
    for k in range(0,n,256): d = np.linalg.norm(hair['fit'][k:k+256,None]-at[None],axis=2); near[k:k+256] = d.argmin(1); far[k:k+256] = d.min(1)
    gain = np.ones((n,1)); ln = light(strand[...,:3])
    for g in np.unique(isle[:n-hair.get('ours',0)]):
        on = isle == g; t = hair['tri'][on[hair['tri'][:,0]]]
        if not len(t) or np.median(far[on]) > .030: continue
        mid = hair['uv'][t].mean(1); al = pick(strand[...,3:],mid)[:,0]; q = np.concatenate([(hair['uv'][t]*np.array(b)[None,:,None]).sum(1) for b in ((.8,.1,.1),(.1,.8,.1),(.1,.1,.8),(.5,.5,0),(0,.5,.5),(.5,0,.5))]+[mid]); al = pick(strand[...,3:],q)[:,0]; own = (pick(ln[...,None],q)[:,0]*al).sum()/max(1e-3,al.sum()); gain[on] = np.clip(np.median(un[near[on]])/max(own,.01),least,most) if al.sum() > 1 else 1
    by = np.nan_to_num(spread(hair['uv'],hair['tri'],gain,1024),nan=1.); out = strand.copy(); out[...,:3] = strand[...,:3]*blur(by,2)
    w = fall(far,.010,.035)[:,None]*.8; turned_ = unit(hair['turned']*(1-w)+nor[near]*w); return out, turned_
class Skin:
    def strands(self, strand): return dyed(strand,self.how['hair'])
    def __init__(self, how): self.how = how
    def paint(self, head, hd, hn, hr):
        """The avatar's own sheet, its hair kept, the face put in."""
        h = self.how; name, own = h['skin'], hd.copy()
        src = picture(name,'head','color'); sn = picture(name,'head','normal'); l = light(src)
        eye, lips, nose = oval(.069,.284,.040,.026), oval(0,.4075,.058,.021), oval(0,.352,.047,.019)
        centre = np.maximum.reduce([oval(.069,.262,.050,.050),oval(0,.36,.09,.09)])
        # What is hair on the sheet the skin comes from is skin here.
        tone = np.median(src[(M > .08)&(M < .11)&(V > .36)&(V < .42)],0); lt = light(tone); body = (V < .62)&(l > 0)
        hairy = blur((np.clip((lt*.80-l)/(lt*.30),0,1)*(centre < .5))[...,None],2)[...,0]; hairy = np.clip(blur(hairy[...,None],6)[...,0]*3,0,1)*(1-centre)
        brow = blur((oval(.071,.2485,.047,.020)*(V < .2685))[...,None],3)[...,0]; good = (hairy < .1)&(brow < .05)&(eye < .1)&(lips < .1)&(nose < .1)&(V < .60)&(l > .15)
        even = fill(src,good); fine = src-blur(src,5); skin = src+(even-src)*np.maximum(hairy,brow)[...,None]
        # Evened out: the broad shades kept, blotches and lines taken down, a little grain left.
        keep = np.maximum.reduce([eye,lips,nose])[...,None]; ear = smooth((M-.225)/.03)[...,None]*0; flat = fill(src,good,(64,26,16)); soft = flat+(blur(skin,4)-flat)*h.get('lines',.35)+np.clip(fine,-.05,.05)*h.get('grain',.5)*(1-hairy[...,None])*(1-brow[...,None])
        calm = src+(blur(src,2)-src)*.5; skin = soft*(1-keep)+(calm+(soft-calm)*h.get('calm',.15))*keep
        broad = fill(src,good,(150,90)); skin = skin+(tone-broad)*(h.get('level',.5)*smooth((.50-V)/.08))[...,None]*(1-keep*.6)
        gain = np.array(h['tone'])/tone; skin = np.clip(skin,0,1)**1.0*gain; skin = np.where(skin > .9,.9+(skin-.9)*.4,skin)
        def lay(mask, colour, k): nonlocal skin; skin = skin+(np.array(colour)-skin)*(np.clip(mask,0,1)*k)[...,None]
        def tint(mask, by, k): nonlocal skin; skin = skin*(1+(np.array(by)-1)*(np.clip(mask,0,1)*k)[...,None])
        # Under the eyes no shadow; the cheeks, the nose and the chin a little flushed; the bridge of the nose light.
        tint(bell(.066,.312,.040,.010)*(1-eye),[1.10,1.09,1.08],h.get('rested',.8)); tint(bell(.118,.350,.045,.030),[1.03,.86,.84],h['flush']); tint(bell(0,.338,.018,.012)+bell(0,.450,.03,.014),[1.02,.93,.92],h['flush'])
        tint(bell(0,.30,.0085,.036),[1.07,1.07,1.06],h.get('bridge',.6)); tint(bell(0,.352,.034,.016),[1.10,1.12,1.12],h.get('lit',.6))
        # Lips.
        red = h['lips']; q = np.clip(((src[...,0]-src[...,1])/(np.maximum(.08,src[...,0]))-red.get('from',.30))/.12,0,1)*oval(0,.4075,.056,.0215,.12); q = blur(q[...,None],2)[...,0]; ll = light(calm)[...,None]; ll = ll/np.median(ll[q > .6]) if (q > .6).any() else ll
        skin = skin+(np.clip(np.array(red['colour'])*(.35+.65*ll),0,1)-skin)*(q*red['k'])[...,None]; gloss = q
        # Brows, and the line of the lashes.
        b = brows(h['brows']); lay(b,h['brows']['colour'],1.); 
        if h.get('lash'):
            d = np.hypot((M-.0685)/.0285,(V-.2850)/.0165); line = np.exp(-((d-1.0)/.10)**2)*(V < .2845); lay(line,[.07,.045,.04],h['lash']); lay(np.exp(-((d-1.42)/.055)**2)*(V < .272)*fall(abs(M-.069)/.03,.6,1.1),np.array(h['tone'])*[.60,.50,.45],h.get('crease',.35))
        # The avatar's own hair over it.
        ol = light(own); ot = light(np.median(own[(M > .08)&(M < .11)&(V > .36)&(V < .42)],0)); at = oval(.058,.292,.058,.036)+oval(0,.37,.10,.09); strand = np.clip((ot*h.get('edge',.72)-ol)/(ot*.38),0,1)*(1-np.clip(at,0,1))*(V < .62)
        if 'bare' in h: strand = strand*h['bare'](U,V,M)
        dye = np.array(h['hair']); sheet = np.clip(ol[...,None]*dye,0,1); out = np.where((V < .62)[...,None],skin+(sheet-skin)*strand[...,None],own)
        tail = (light(own) < .25)&(V >= .60)&(U > .36); out = np.where(tail[...,None],sheet,out)        # the locks that are of the head's own mesh
        neck = (V >= .54)&(U > .2)&(light(own) > .33)&(own[...,0] > own[...,2]*1.15); low = np.clip(own*(np.array(h['tone'])/np.median(own[(M > .08)&(M < .11)&(V > .36)&(V < .42)],0)),0,1); clean = neck&(abs(light(own)-light(blur(own,9))) < .018); clean = blur(clean[...,None].astype('f4'),2)[...,0] > .8; low = fill(low,clean,(24,12,6)); low = blur(low,14) if h.get('chain') else low; out = np.where((neck&(V >= .62))[...,None],low,np.where((neck&(strand < .5))[...,None],out+(low-out)*smooth((V-.54)/.08)[...,None],out))
        # Eyes: large dark irises, a clear white.
        out = self.eyes(out,own); inside = (V > .84)&(U < .36)
        flat_n = np.array([.5,.5,1.]); face = np.clip(1-strand,0,1)*(V < .60); n = flat_n+(sn-flat_n)*np.where(keep > .3,.8,h.get('relief',.45)); n = np.where(hairy[...,None]+brow[...,None] > .1,flat_n+(n-flat_n)*.2,n); hn = hn+(n-hn)*face[...,None]
        low = neck&(strand < .5); rough = np.where((face > .5)|low,h.get('matt',.52),.86); hn = hn+((flat_n+(hn-flat_n)*h.get('relief',.45))-hn)*(low&(V >= .60))[...,None]; rough = rough+(.34-rough)*gloss*.8; ball = (np.hypot(U-self.at[0],V-self.at[1]) < .055); rough = np.where(ball,.14,rough); self.strand = strand
        return np.clip(out,0,1).astype('f4'), hn.astype('f4'), rough.astype('f4')
    at = (.2637,.9324)
    def eyes(self, out, own):
        e = self.how['eyes']; x, y = (U-self.at[0]), (V-self.at[1]); r = np.hypot(x,y); a = np.arctan2(y,x); R = e.get('size',.0180); q = r/R
        near = r < .056; ball = own.copy(); lum = light(own)[...,None]; pale = fall(r,.040,.056)[...,None]
        lum = np.where(r[...,None] < .021,.75,lum); white = np.clip(np.array([.79,.77,.755])*(.55+.45*np.clip(lum/.75,0,1.1)),0,1); ball = ball+(white-ball)*pale*.9
        ball = ball*(1-.30*smooth((-y/R-.35)/1.1))[...,None]
        rays = .5+.5*np.sin(a*37+3*np.sin(a*5))*np.sin(a*23+1.3); deep, warm = np.array(e['deep']), np.array(e['warm']); low = smooth((y/R+.55)/1.3)
        iris = deep+(warm-deep)*((np.exp(-((q-.58)/.24)**2)*(.45+.55*rays)*(.30+.70*low))[...,None]); iris = iris*(1-.75*smooth((q-.80)/.20))[...,None]
        iris = iris*(1-fall(q,.36,.46))[...,None]+.012*fall(q,.36,.46)[...,None]
        ball = ball+(iris-ball)*fall(q,.95,1.07)[...,None]
        for cx,cy,s,k in ((-.34,-.38,.17,.95),(.36,.42,.10,.35)): ball = ball+(np.array([1,1,1])-ball)*(k*fall(np.hypot(x/R-cx,y/R-cy)/s,.6,1.15))[...,None]
        return np.where(near[...,None],ball,out)

class Natural:
    """An avatar's own skin and hair, let be but for this: rested, a little even, a little flushed; the eyes' colour; what of the hair is dyed."""
    def __init__(self, how): self.how = dict(how)
    def paint(self, head, hd, hn, hr):
        h = self.how; own = hd.copy(); cheek = (M > .08)&(M < .11)&(V > .36)&(V < .42); t = np.median(own[cheek],0); want = t+(np.array(h.get('tone',t))-t)*h.get('toned',.6); h['tone'] = want
        far = np.abs(own/np.maximum(light(own),.02)[...,None]-t/light(t)).sum(-1); fair = np.median(light(own)[(V < .12)&(M > .10)&(M < .35)&(light(own) > .02)])/light(t) > .40      # hair as light as skin is told by its colour
        like = step(.30,.62,light(own)/light(t)); line = np.interp(V,[.12,.14,.16,.20,.25,.30,.34],[0,.055,.105,.142,.165,.185,.205])+h.get('line',0.)+(0 if fair else .022); by = np.where(V < .43,1-smooth((M-line)/.018)*(1-oval(.250,.355,.036,.066,.15)),1.); like = by*(step(.22,.42,light(own)/light(t)) if fair else like); like = blur(like[...,None],2)[...,0]*(V < .62)
        eye, lips, nose, brow = oval(.069,.284,.036,.021), oval(0,.4075,.056,.020), oval(0,.352,.043,.017), oval(.071,.2485,.046,.016); face = oval(0,.34,.17,.16,.12); plain = like*face*(1-np.maximum.reduce([eye,lips,nose,brow]))
        # Blotches and lines taken down by a part; pores and shades stay.
        w = plain[...,None]; near = blur(own*w,4)/np.maximum(blur(w,4),.05); wide = blur(own*w,26)/np.maximum(blur(w,26),.05); out = own+(wide-near)*w*h.get('even',.35)
        shade = lambda mask, by, k: out*(1+(np.array(by)-1)*(np.clip(mask,0,1)*k)[...,None])
        out = shade(bell(.066,.311,.036,.009)*(1-eye),[1.10,1.10,1.10],h.get('rested',.6)); out = shade(bell(.118,.350,.042,.028),[1.02,.88,.86],h.get('flush',.35)); out = shade(bell(0,.338,.016,.011),[1.01,.93,.92],h.get('flush',.35))
        red = np.clip(((own[...,0]-own[...,1])/np.maximum(.08,own[...,0])-h.get('from',.30))/.10,0,1)*oval(0,.4075,.057,.021,.12); red = blur(red[...,None],2)[...,0]; out = shade(red,h.get('lips',[1.03,.90,.90]),1.)
        out = shade(brow*(1-step(.55,.85,light(own)/light(t))),[.72,.70,.70],h.get('brows',.5))
        gain = want/t; skin = np.maximum(like*(1-eye*0),0)[...,None]; out = out*(1+(gain-1)*skin)
        # Hair: whatever lies outside the face and is not skin.
        region = np.clip(1-oval(0,.33,.185,.15,.10),0,1); hair = np.clip(1-like*1.3,0,1)*np.maximum(region,(V < .235)*1.)*(V < .62)*(1-eye)*(1-oval(.232,.36,.035,.06)); low = (V >= .60)&(U > .36)&(light(own) > .01)&(blur(like[...,None]*0+(1-step(.35,.6,far))[...,None],2)[...,0] < .5)
        if not fair: low = low|((V >= .60)&(U > .36)&(blur(light(own)[...,None],3)[...,0] < .42*light(t)))
        if 'front' in h: low = low|((U > h['front'][0])&(V > h['front'][1])&(light(own) > .01))      # a lock before the face, on a piece of its own
        self.strand = np.maximum(hair,low); dye = np.array(h.get('dye',(1,1,1))); g = h.get('grey',0.); l = light(own)[...,None]; dyed_ = np.clip((own+(l-own)*g)*dye,0,1); on = (self.strand > .9)&(light(own) > .02); h['mean'] = np.median(dyed_[on],0) if on.any() else None; dyed_ = self.level(dyed_,on); out = out+(dyed_-out)*np.clip(self.strand,0,1)[...,None]
        # The eyes keep their own picture, shadow of the lashes and all; only the colour goes warm.
        x, y = U-Skin.at[0], V-Skin.at[1]; r = np.hypot(x,y); l = light(own)[...,None]; ring = fall(r,.0150,.0175)[...,None]
        if 'iris' in h: c = np.array(h['iris']); out = out+(np.clip((l/max(1e-3,light(c)))*c*h.get('bright',.55),0,1)*(1-step(.45,.75,l))+l*step(.45,.75,l)-out)*ring
        white = (fall(r,.034,.046)[...,None])*(1-ring); out = out+(np.clip(l*np.array([.97,.945,.925]),0,1)-out)*white*.55
        rough = np.where(self.strand > .5,.86,h.get('matt',.54)); rough = rough+(.36-rough)*red*.8; rough = np.maximum(rough,.68*oval(.250,.355,.036,.066,.15)); rough = np.where(r < .046,.24,rough)
        return np.clip(out,0,1).astype('f4'), hn, rough.astype('f4')
    def level(self, img, on):
        """Hair whose pieces were each of another shade, brought to one; the threads of it stay."""
        k = self.how.get('level',0.)
        if not k or self.how['mean'] is None: return img
        w = on[...,None].astype('f4'); wide = blur(img*w,22)/np.maximum(blur(w,22),.03); return np.clip(img*(1+(self.how['mean']/np.maximum(wide,.03)-1)*k*np.clip(blur(w,22)/.1,0,1)),0,1)
    def strands(self, strand):
        h = self.how; l = light(strand)[...,None]; out = np.clip((strand+(l-strand)*h.get('grey',0.))*np.array(h.get('dye',(1,1,1))),0,1); return self.level(out,light(strand) > .02)

# ---- who has which -------------------------------------------------------------
ROSE = dict(colour=(.80,.40,.40),k=.75)
DARK = dict(deep=(.085,.045,.030),warm=(.42,.23,.125),size=.0182)
# Vy, 24: large dark eyes in a soft oval, brows nearly straight, the corners of her mouth a little up.
VY = dict(
  blend=[('Sports_Female_02',.55)],
  mould=[('scale',(31.5,-1,-4),17,40,(1.11,1.19,1.05)),('push',(31,-10,6),3,11,(0,.8,0)),('push',(47,2,-6),6,26,(0,1.0,0)),('scale',(0,-34,26),11,30,(.88,.97,.96)),('push',(0,-30,36),6,26,(0,1.2,-.8)),
    ('short',5.),('jaw',.10,.05),('push',(31,-30,14),10,36,(0,0,1.6)),('scale',(0,-62,24),11,30,(.98,1.13,1.02)),('push',(24,-62,14),3,18,(.9,3.2,-.6)),('flat',1.)],
  skin='Sports_Female_02',tone=(.865,.668,.550),flush=.62,lips=ROSE,lash=.35,hair=(1.75,1.42,1.28),
  brows=dict(line=[(.034,.2520),(.050,.2480),(.075,.2445),(.096,.2465),(.110,.2525)],tall=(.0046,.0052,.0042,.0018),hairs=210,colour=(.20,.135,.105),dark=.50,soft=.38),
  eyes=DARK)
# The same, with a full fringe and her hair tied back.
VYB = dict(VY,chain=True,mould=[('jaw',.05,.02),*VY['mould']],blend=[('Sports_Female_02',.50),('Female_Adult_03',.25)],hair=(.95,.77,.69),less=lambda uv: (uv[:,0] > .28)&(uv[:,0] < .44)&(uv[:,1] > .77)&(uv[:,1] < .92),
  bare=lambda U,V,M: ~(((M < .16)&(V > .305))|((M > .205)&(M < .33)&(V > .33)&(V < .46))|((M < .31)&(V > .50))))
# Lâm, 28: clear eyes, a straight nose, a jaw that is there but not hard; hair falls from under the cap.
LAM = dict(
  blend=[('Business_Male_02',.35),('Sports_Female_02',.12)],
  mould=[('scale',(33.5,-1,-2),17,42,(1.06,1.14,1.04)),('scale',(0,-42,30),12,34,(.90,.97,.96)),('short',4.),('jaw',.035,.02),('push',(0,-108,28),8,30,(0,0,1.5)),('scale',(0,-77,28),11,30,(1.,1.08,1.)),('push',(24,-76,20),3,17,(.5,1.8,-.3)),('flat',2.2)],
  skin='Business_Male_02',tone=(.830,.640,.520),flush=.25,lips=dict(colour=(.70,.42,.37),k=.55,**{'from':.26}),hair=(1.45,1.22,1.12),lines=.28,grain=.9,relief=.5,matt=.55,lash=.22,crease=.25,
  brows=dict(line=[(.030,.2530),(.050,.2475),(.078,.2445),(.102,.2490),(.118,.2570)],tall=(.0062,.0072,.0060,.0024),hairs=420,colour=(.12,.085,.065),dark=.66,soft=.40,long=1.1),
  eyes=dict(DARK,size=.0172),under=.15,locks='Male_Adult_10',bare=lambda U,V,M: 1-smooth((V-.285-.35*abs(M-.215))/.022)*(M > .16)*fall(M,.222,.232)*(V < .38),
  fringe=[((-38,53),(-47,20),11,1,2.5),((-26,55),(-36,19),12,2,3.5),((-13,56),(-24,21),12,1,4.),((0,57),(-9,26),11,3,3.),((14,56),(8,33),10,-2,2.5),((32,54),(40,27),11,-1,2.5)])
# The same, more of a man: the first avatar's own jaw and brows, a firmer chin, bare brow.
LAMB = dict(LAM,blend=[('Business_Male_02',.12)],
  mould=[('scale',(33.5,-1,-2),17,42,(1.04,1.12,1.03)),('scale',(0,-42,30),12,34,(.91,.97,.97)),('short',1.),('jaw',-.025,-.01),('push',(0,-108,28),8,30,(0,-.5,2.)),('scale',(0,-77,28),11,30,(1.02,1.05,1.)),('push',(24,-76,20),3,17,(.5,1.8,-.3)),('flat',.8)],
  tone=(.785,.580,.445),flush=.15,brows=dict(LAM['brows'],line=[(.029,.2540),(.050,.2470),(.076,.2420),(.102,.2465),(.121,.2570)],tall=(.0070,.0084,.0070,.0028),hairs=520,dark=.78))
LAMB.pop('fringe'); LAMB.pop('locks')
# Út, 19: his sister's eyes and nose in a boy's face, the hair short.
UT = dict(
  blend=[('Sports_Female_02',.42),('Male_Adult_10',.15)],
  mould=[('scale',(33,-1,-3),17,41,(1.08,1.13,1.04)),('push',(47,2,-6),6,26,(0,1.0,0)),('scale',(0,-40,28),12,32,(.89,.95,.95)),('push',(0,-32,36),6,26,(0,1.2,-1.)),('short',9.),('jaw',.13,.06),('push',(32,-34,14),10,38,(.8,0,1.8)),('scale',(0,-72,26),11,30,(.95,1.10,1.)),('flat',2.5)],
  skin='Business_Male_02',tone=(.850,.655,.535),flush=.32,lips=dict(colour=(.76,.43,.39),k=.65,**{'from':.26}),hair=(1.45,1.22,1.12),lines=.28,grain=.9,relief=.45,matt=.55,lash=.25,crease=.25,
  brows=dict(VY['brows'],line=[(.030,.2530),(.050,.2485),(.075,.2450),(.098,.2475),(.112,.2540)],tall=(.0054,.0064,.0052,.0020),hairs=330,colour=(.15,.105,.08),dark=.58,soft=.38),
  eyes=DARK,locks='Business_Male_02',fringe=[((-46,82),(-51,46),13,1,2.),((-36,87),(-43,41),13,2,3.),((-25,90),(-34,45),12,1,3.5),((-14,92),(-24,38),13,3,4.),((-3,92),(-12,43),12,2,4.),((8,92),(1,40),13,1,3.5),((19,90),(15,46),12,-3,3.),((30,87),(30,42),13,-1,3.),((41,83),(45,46),13,-2,2.)])
# Heads as they came, hardly touched: `mould` a breath of a smile.
SMILE = [('push',(23,-64,15),3,17,(.5,1.4,-.2))]
# The same a few years younger: a shade less of the length below the nose, a softer jaw and a smaller nose.
FRESH = [('scale',(0,-38,28),11,30,(.95,.97,.97)),('short',3.),('jaw',.04,.02),('scale',(33,-1,-2),17,40,(1.02,1.05,1.02)),*SMILE]
# A boy of nineteen: the same man with less jaw, less brow and a slighter neck.
YOUNG = [('scale',(33,-1,-2),17,41,(1.03,1.05,1.02)),('scale',(0,-42,30),12,34,(.93,.96,.95)),('short',5.),('jaw',.06,.035),('flat',2.),('neck',.08),('push',(24,-76,20),3,17,(.5,1.6,-.3))]
def natural(mould=FRESH, **k): return dict(dict(natural=True,mould=mould,iris=(.30,.165,.09)),**k)
CHOICE = dict(
  v1=('Female_Adult_08',natural(even=.5)),v2=('Female_Adult_01',natural(even=.5)),v3=('Female_Adult_05',natural(brows=.7,even=.5)),v4=('Female_Adult_13',natural(flush=.1,even=.5,match=(1.,1.),level=.85,front=(.70,.70))),v5=('Female_Adult_04',natural(line=.012,bare_ears=True,even=.5)),v6=('Medical_Female_02',natural(even=.5)),
  u1=('Male_Adult_01',natural(YOUNG,flush=.2,even=.55)),u2=('Male_Adult_06',natural(YOUNG,flush=.2,even=.55)),u3=('Male_Adult_16',natural(YOUNG,flush=.2,even=.55,brows=.8)),u4=('Police_Male_06',natural(YOUNG,flush=.15,even=.6)),u5=('Business_Male_01',natural(YOUNG,flush=.2,even=.55)))
LOOKS = dict(vy=VY,vyb=VYB,lam=LAM,ut=UT,**{k:h for k,(n,h) in CHOICE.items()})
def dyed(strand, hair):
    l = light(strand)[...,None]; return np.clip(np.minimum(l,.16+(l-.16)*.35)*np.array(hair),0,1)
def limbs(o, body, col):
    """The arms and hands, and the shins, in the colour of the face."""
    skin = cast.is_skin(col)*(blur((col[...,0]-col[...,1])[...,None]/np.maximum(.05,col[...,:1]),3)[...,0] > .19); w, S_ = body['w'], col.shape[0]
    for part in (w[:,9:15].sum(1),(w[:,3:9].sum(1) > .5)*(body['fit'][:,1] < .50)):
        on = skin*(np.nan_to_num(spread(body['uv'],body['tri'],part[:,None].astype(float),S_))[...,0] > .5)
        if (on > .8).sum() > 400: by = np.array(o['face'][1].how['tone'])*.97/np.median(col[on > .8],0); col = np.clip(col*(1+(by-1)*blur(on[...,None].astype('f4'),1)),0,1)
    return col
def look(o):
    how = LOOKS.get(o.get('look',o['id'])); return (Face(how),Natural(how) if how.get('natural') else Skin(how)) if how else None
