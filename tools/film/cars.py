"""The game's own cars (data/street, where each comes from is in CREDITS.md there), whole and near, in lacquer,
glass and rubber; their lamps lit, their wheels turning by how far they have come."""
import json, math, struct, numpy as np
from lib import *
KITS, shaped, painted = {}, {}, {}
def kit(name):
    if name not in KITS: b = open(f'{ROOT}/data/street/{name}.bin','rb').read(); n = struct.unpack('<I',b[:4])[0]; KITS[name] = (json.loads(b[4:4+n]),b,4+n)
    return KITS[name]
def paint(sheet, coat, lit, dirt=.35):
    n = Net(f'{sheet} {coat} {lit}'); P = n.p; t = n.add('TexImage',image=image(f'{ROOT}/data/street/{sheet}.webp')); t.image.alpha_mode = 'CHANNEL_PACKED'; k = n.attr('kind').outputs['Fac']; own = n.math('MULTIPLY',n.math('SUBTRACT',1.,t.outputs[1]),2.008,clamp=True)
    c = n.mix(1.,t.outputs[0],n.mix(own,(1,1,1,1),(*coat,1)),'MULTIPLY'); l = n.grey(t.outputs[0]); is_ = lambda q: n.math('COMPARE',k,float(q),.4); glass, lamp_ = is_(8), is_(15); up = n.add('NewGeometry').outputs['Normal']
    # Dust lies low, and streaks where rain has run.
    o = n.add('TexCoord').outputs['Object']; s = n.add('SeparateXYZ'); n.join(o,s.inputs[0]); low = n.ramp(s.outputs[2],.95,.15); dust = n.math('MULTIPLY',n.math('MULTIPLY',low,n.ramp(n.noise(5.,6.,o),.35,.75)),dirt); c = n.mix(dust,c,(.13,.115,.095,1)); lacquer = n.math('MULTIPLY',own,n.math('SUBTRACT',1.,n.math('MAXIMUM',glass,lamp_)))
    c = n.mix(glass,c,(.012,.014,.016,1)); n.put(P.inputs['Base Color'],c); rough = n.fmix(lacquer,.55,n.math('ADD',.30,n.math('MULTIPLY',dust,.5))); rough = n.fmix(glass,rough,n.math('ADD',.03,n.math('MULTIPLY',dust,.3))); n.put(P.inputs['Roughness'],rough); n.put(P.inputs['Coat Weight'],n.math('MULTIPLY',lacquer,.9)); P.inputs['Coat Roughness'].default_value = .04
    f = n.attr('ahead').outputs['Fac']; e = n.mix(f,(1.,.035,.02,1),(1.,.86,.66,1)); n.put(P.inputs['Emission Color'],e); red = n.ramp(n.math('SUBTRACT',n.add('SeparateColor').outputs[0],0),0,1) if 0 else None
    q = n.add('SeparateColor'); n.join(t.outputs[0],q.inputs[0]); rear = n.ramp(n.math('SUBTRACT',q.outputs[0],q.outputs[1]),.08,.25); n.put(P.inputs['Emission Strength'],n.math('MULTIPLY',lamp_,n.fmix(f,n.math('MULTIPLY',rear,lit*3.),lit*14.))); return n.m
def shape(name, sheet):
    if (name,sheet) in shaped: return shaped[name,sheet]
    k, b, base = kit(sheet); v = k['meshes'][name]; at_, n, first, count = v['lods'][0]; q = np.frombuffer(b,np.uint8,24*n,base+at_).reshape(n,24); pos = q[:,:6].copy().view('<i2')/2000.; uv = q[:,6:10].copy().view('<u2')/65535.; nor = q[:,10:13].copy().view('i1')/127.; ex = q[:,13:18]; tri = np.frombuffer(b,'<u2',count,base+first).reshape(-1,3).astype(int); out = []
    p = np.stack([pos[:,0],-pos[:,2],pos[:,1]],1); m = np.stack([nor[:,0],-nor[:,2],nor[:,1]],1); w = ex[:,2][tri[:,0]]; lo = p[:,2].min()
    for a in range(len(v['axles'])+1):
        t = tri[w == a]; k_ = np.unique(np.sort(t,1),axis=0,return_index=True)[1]; ok = np.zeros(len(t),bool); ok[k_] = 1; t = t[ok&(t[:,0] != t[:,1])&(t[:,1] != t[:,2])&(t[:,0] != t[:,2])]   # Blender falls over a triangle that is none, or is there twice
        if not len(t): continue
        u, inv = np.unique(t,return_inverse=True); c = np.array([0,-v['axles'][a-1][0],v['axles'][a-1][1]]) if a else np.zeros(3); me = bpy.data.meshes.new(f'{name} {a}'); me.from_pydata((p[u]-c).tolist(),[],inv.reshape(-1,3).tolist()); lay = me.uv_layers.new(name='uv'); lay.data.foreach_set('uv',np.c_[uv[t.ravel(),0],1-uv[t.ravel(),1]].astype('f4').ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(t),bool)); me.normals_split_custom_set_from_vertices(m[u].tolist())
        for label,x in (('kind',ex[u,0].astype('f4')),('ahead',(p[u,1] < 0).astype('f4'))): g = me.attributes.new(label,'FLOAT','POINT'); g.data.foreach_set('value',x)
        out.append((me,c,v['axles'][a-1][1] if a else 0))
    shaped[name,sheet] = (out,v['size'],lo); return shaped[name,sheet]
class Car:
    """Standing at `where` with its nose to -y, turned by `turn` degrees; `coat`: its colour."""
    def __init__(self, name, where=(0,0,0), turn=0., coat=(.5,.5,.5), sheet='kit', lit=1., home=None, beams=0., dirt=.35):
        parts, self.size, lo = shape(name,sheet); self.e = link(bpy.data.objects.new(name,None),home); self.e.location = (where[0],where[1],where[2]-lo); self.e.rotation_euler = (0,0,math.radians(turn)); self.wheels = []; own = painted.setdefault((name,sheet,tuple(coat),lit,dirt),[]); m = None if own else paint(sheet,coat,lit,dirt); self.home = self.e.location.copy(); self.way = Vector((math.sin(math.radians(turn)),-math.cos(math.radians(turn)),0))
        if not own:
            for me,c,r in parts: me = me.copy(); me.materials.append(m); own.append((me,c,r))
        for me,c,r in own:   # those of one kind and one colour share their shape
            o = link(bpy.data.objects.new(name,me),home); o.parent = self.e; o.location = c.tolist()
            if r: self.wheels.append((o,r))
        if beams:
            for x in (-.62,.62):
                l = bpy.data.lights.new('beam','SPOT'); l.energy = beams; l.color = (1,.86,.68); l.spot_size = math.radians(52); l.spot_blend = .8; l.shadow_soft_size = .05; o = link(bpy.data.objects.new('beam',l),home); o.parent = self.e; o.location = (x*self.size[0]/2,-self.size[2]/2-.05,.66); o.rotation_euler = Vector((x*.05,-1,-.07)).to_track_quat('-Z','Y').to_euler()
    def drive(self, frame, metres):  # this far on at this picture
        self.e.location = self.home+self.way*metres; self.e.keyframe_insert('location',frame=frame)
        for o,r in self.wheels: o.rotation_euler = (metres/r,0,0); o.keyframe_insert('rotation_euler',frame=frame)
