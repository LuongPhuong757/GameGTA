"""Many people for the wide pictures: each one's walk reckoned once and kept as a moving mesh (out/crowd), so that
hundreds may go about at the price of a few. They are told as walker() of shots.py is."""
import os, json, struct
from lib import *
import pose as P
HOME = ROOT+'/out/crowd'; kinds = {}; LONG = 9.   # seconds kept
def kind(who, gait, pace=1.):
    k = (who,gait,pace)
    if k in kinds: return kinds[k]
    os.makedirs(HOME,exist_ok=True); tag = f'{who}-{gait}-{pace:.2f}'; note = f'{HOME}/{tag}.json'; a = P.Actor(who,(0,0,0),0)
    for o in a.skin:
        for m in list(o.modifiers):
            if m.type != 'ARMATURE': o.modifiers.remove(m)
    names = [o.name for o in a.skin]
    if not os.path.exists(note):
        n = round(LONG*24); out = [[] for _ in names]; first = None
        for f in range(n):
            a.rest().play(gait,f/24,pace); y = a.hips[1]; first = y if first is None else first; a.hips = a.hips-np.array([0,y,0]); a.solve(); a.drop = 0
            if 'walk' not in gait and 'run' not in gait: a.hips = a.hips+np.array([0,y-first,0]); a.solve(); a.ground(0)
            a.write(); bpy.context.view_layer.update(); d = bpy.context.evaluated_depsgraph_get()
            for q,o in enumerate(a.skin): e = o.evaluated_get(d); v = np.empty(3*len(e.data.vertices),'f4'); e.data.vertices.foreach_get('co',v); v = v.reshape(-1,3)@np.array(e.matrix_world,'f4')[:3,:3].T+np.array(e.matrix_world,'f4')[:3,3]; out[q].append(v)
        a.rest().play(gait,LONG,pace); go = (a.hips[1]-first)/LONG if ('walk' in gait or 'run' in gait) else 0.
        for q,v in enumerate(out): open(f'{HOME}/{tag}-{q}.pc2','wb').write(b'POINTCACHE2\0'+struct.pack('<iiffi',1,len(v[0]),0.,1.,n)+np.stack(v).astype('<f4').tobytes())
        json.dump(dict(go=go),open(note,'w')); print('CROWD',tag,'%.2f m/s'%-go,flush=True)
    made = []
    for q,o in enumerate(a.skin): m = o.data; bpy.data.objects.remove(o); made.append((m,f'{HOME}/{tag}-{q}.pc2'))
    bpy.data.objects.remove(a.arm); kinds[k] = (made,json.load(open(note))['go'])
    for m,_ in made:
        for x in m.materials:
            if x and 'quiet' not in x and ('body' in x.name or 'worn' in x.name) and who[0] in 'de': x['quiet'] = 1; t = x.node_tree; p = pick(t.nodes,'BSDF_PRINCIPLED').inputs['Base Color']; h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .55; h.inputs['Value'].default_value = .85; f = p.links[0].from_socket; t.links.new(f,h.inputs['Color']); t.links.new(h.outputs[0],p)
    return kinds[k]
class One:
    """One of the many: at `where`, turned `turn`, his step begun `ahead` seconds ago."""
    def __init__(self, who, gait, where, turn=0., ahead=0., size=1., pace=1., blur=True):
        made, go = kind(who,gait,pace); self.e = link(bpy.data.objects.new(who,None)); self.e.location = where; self.e.rotation_euler = (0,0,math.radians(turn)); self.e.scale = (size,)*3; self.home = Vector(where); a = math.radians(turn); self.way = Vector((-math.sin(a),math.cos(a),0))*go*size
        for m,path in made:
            o = link(bpy.data.objects.new(who,m)); o.parent = self.e; c = o.modifiers.new('walk','MESH_CACHE'); c.cache_format = 'PC2'; c.filepath = path; c.frame_start = -round(ahead*24); c.interpolation = 'LINEAR'; o.cycles.use_motion_blur = blur
    def at(self, f): self.e.location = self.home+self.way*(f/24); self.e.keyframe_insert('location',frame=f)
