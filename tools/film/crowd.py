"""Many people for the wide pictures: each one's walk reckoned once and kept as a moving mesh (out/crowd), so that
hundreds may go about at the price of a few. They are told as walker() of shots.py is."""
import os, json, math, random, struct, numpy as np
from lib import *
import pose as P
HOME = ROOT+'/out/crowd'; kinds, cast = {}, {}; LONG = 9.   # seconds kept
def kind(who, gait, pace=1.):
    """The moving mesh of one of them; a gait that ends in ^ is one who looks up."""
    k = (who,gait,pace)
    if k in kinds: return kinds[k]
    os.makedirs(HOME,exist_ok=True); tag = f'{who}-{gait.replace("^","-looks")}-{pace:.2f}'; note = f'{HOME}/{tag}.json'; a = P.Actor(who,(0,0,0),0); own = gait.rstrip('^'); goes = 'walk' in own or 'run' in own
    for o in a.skin:
        for m in list(o.modifiers):
            if m.type != 'ARMATURE': o.modifiers.remove(m)
    if not os.path.exists(note):
        n = round(LONG*24); out = [[] for _ in a.skin]; first = None; keep = bpy.context.scene.frame_current
        for f in range(n):
            a.rest().play(own,f/24,pace); y = a.hips[1]; first = y if first is None else first; a.hips = a.hips-np.array([0,y if goes else first,0]); a.solve(); a.drop = 0
            if not goes: a.ground(0)
            if gait.endswith('^'): a.look((.8*np.sin(f/60),-6.,4.3),.9,.35)
            a.write(); bpy.context.view_layer.update(); d = bpy.context.evaluated_depsgraph_get()
            for q,o in enumerate(a.skin): e = o.evaluated_get(d); v = np.empty(3*len(e.data.vertices),'f4'); e.data.vertices.foreach_get('co',v); m = np.array(e.matrix_world,'f4'); out[q].append(v.reshape(-1,3)@m[:3,:3].T+m[:3,3])
        a.rest().play(own,LONG,pace); go = (a.hips[1]-first)/LONG if goes else 0.
        for q,v in enumerate(out): open(f'{HOME}/{tag}-{q}.pc2','wb').write(b'POINTCACHE2\0'+struct.pack('<iiffi',1,len(v[0]),0.,1.,n)+np.stack(v).astype('<f4').tobytes())
        json.dump(dict(go=go),open(note,'w')); print('CROWD',tag,'%.2f m/s'%-go,flush=True)
    made = []
    for q,o in enumerate(a.skin): m = o.data; bpy.data.objects.remove(o); made.append((m,f'{HOME}/{tag}-{q}.pc2'))
    bpy.data.objects.remove(a.arm); kinds[k] = (made,json.load(open(note))['go'])
    for m,_ in made:
        for x in m.materials:
            if x and 'quiet' not in x and ('body' in x.name or 'worn' in x.name) and who[0] == 'd': x['quiet'] = 1; t = x.node_tree; p = pick(t.nodes,'BSDF_PRINCIPLED').inputs['Base Color']; h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .55; h.inputs['Value'].default_value = .85; f = p.links[0].from_socket; t.links.new(f,h.inputs['Color']); t.links.new(h.outputs[0],p)
    return kinds[k]
def played(who, gait, pace, ahead):
    """One of a kind, begun so many seconds ago, out of the picture: those in it are all drawn from this one."""
    k = (who,gait,pace,ahead)
    if k not in cast:
        made, go = kind(who,gait,pace); c = bpy.data.collections.new(' '.join(map(str,k)))
        for m,path in made: o = bpy.data.objects.new(who,m); c.objects.link(o); q = o.modifiers.new('walk','MESH_CACHE'); q.cache_format = 'PC2'; q.filepath = path; q.frame_start = -round(ahead*24); q.interpolation = 'LINEAR'; q.play_mode = 'SCENE'
        cast[k] = (c,go)
    return cast[k]
class One:
    """One of the many: at `where`, turned `turn`, his step begun `ahead` seconds ago."""
    def __init__(self, who, gait, where, turn=0., ahead=0., size=1., pace=1.):
        c, go = played(who,gait,pace,ahead); e = self.e = link(bpy.data.objects.new(who,None)); e.instance_type = 'COLLECTION'; e.instance_collection = c; e.location = where; e.rotation_euler = (0,0,math.radians(turn)); e.scale = (size,)*3; self.home = Vector(where); a = math.radians(turn); self.way = Vector((-math.sin(a),math.cos(a),0))*go*size
    def at(self, f): self.e.location = self.home+self.way*(f/24); self.e.keyframe_insert('location',frame=f)
MEN, WOMEN = ('d02','d06','d08','d10','d12','d14','d16','d18','e3','e5'), ('d01','d03','d05','d09','d11','d13','d15','d17','e4','e6','e7')
def many(n, area, turns=(0,), gaits=(('m_walk_neutral','m_walk_fast_01'),('f_walk_neutral','f_walk_fast_01')), seed=1, room=.75, z=0., phases=3, kinds_=7, wobble=6, free=None):
    """So many of them strewn over an area (x0, x1, y0, y1), nobody nearer to another than `room`; no more than so many kinds are played."""
    r = random.Random(seed); K = []
    for i in range(kinds_*2): man = i%2 == 0; K.append(((MEN if man else WOMEN)[(i//2+seed)%len(MEN if man else WOMEN)],gaits[0 if man else 1][(i//2)%len(gaits[0 if man else 1])],[.3,1.0,1.7,2.4][i%phases],man))
    out, had, tries = [], [], 0
    while len(out) < n and tries < 60*n:
        tries += 1; x, y = r.uniform(*area[:2]), r.uniform(*area[2:])
        if any(abs(x-a) < room and abs(y-b) < room*1.5 for a,b in had) or free and not free(x,y): continue
        w, g, a, man = r.choice(K); had.append((x,y)); out.append(One(w,g,(x,y,z),r.choice(turns)+r.uniform(-wobble,wobble),a,r.uniform(.95,1.04)*(1 if man else .96)))
    return out
