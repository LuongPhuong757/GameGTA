"""What the people of the film are made of: cloth with a weave to it, wool, skin that lets light in, hair,
wet eyes. The fine grain is laid by where a point was at rest, so that it does not swim when they move."""
import bpy
from lib import Net, grey3
def of(name, im, wool=None):
    """→ body, face, strands, things worn, wool."""
    out = []
    for k in ('body','face','strands','worn','wool'):
        n = Net(f'{name} {k}'); P = n.p; face = k == 'face'; rest = n.add('Attribute',attribute_name='rest').outputs['Vector']; col = n.add('TexImage',image=im['face' if face else 'col']); det = n.add('TexImage',image=im['turn' if face else 'det']); s = n.add('SeparateColor'); n.join(det.outputs[0],s.inputs[0])
        j = n.add('CombineColor'); n.join(s.outputs[0],j.inputs[0]); n.join(s.outputs[1],j.inputs[1]); j.inputs[2].default_value = .95; q = n.add('NormalMap'); q.inputs[0].default_value = 1.; n.join(j.outputs[0],q.inputs[1]); turn = q.outputs[0]; colour, rough = col.outputs[0], s.outputs[2]
        def fine(h, far, strength, turn):
            b = n.add('Bump'); n.put(b.inputs['Strength'],strength); b.inputs['Distance'].default_value = far; n.join(h,b.inputs['Height']); n.join(turn,b.inputs['Normal']); return b.outputs[0]
        if face:
            # Pores, from near; and light a little way into the skin, not into brows or a beard.
            e = n.attr('eye').outputs['Fac']; dry = n.math('SUBTRACT',1.,e); turn = fine(n.noise(1100,3.,rest),.0006,n.math('MULTIPLY',dry,.16),turn); n.join(n.math('MULTIPLY',n.ramp(s.outputs[2],.56,.72,.40,0.),dry),P.inputs['Subsurface Weight']); P.inputs['Subsurface Radius'].default_value = (1,.36,.22); P.inputs['Subsurface Scale'].default_value = .0065
            if name.startswith('nhan'):   # her hair, painted on the head between the strands
                dark = n.math('MULTIPLY',n.ramp(n.grey(colour),.030,.075,1.,0.),dry); colour = n.mix(dark,colour,(.012,.011,.013,1)); n.put(P.inputs['Specular IOR Level'],n.fmix(dark,.5,.04))
            rough = n.fmix(e,n.math('SUBTRACT',n.math('ADD',s.outputs[2],n.math('MULTIPLY',n.noise(140,2.,rest),.12)),.15),.06); n.join(e,P.inputs['Coat Weight']); P.inputs['Coat Roughness'].default_value = .02
        elif k == 'strands':
            a = n.add('TexImage',image=im['alpha']); n.join(a.outputs[0],P.inputs['Alpha']); rough = .55; P.inputs['Specular IOR Level'].default_value = .18; P.inputs['Anisotropic'].default_value = .6
            # Hair by hair: the sheets of it are few and plain.
            m = n.add('Mapping'); m.inputs['Scale'].default_value = (420,5,1); n.join(n.add('UVMap',uv_map='uv').outputs[0],m.inputs['Vector']); w = n.noise(1.,2.,m.outputs[0]); colour = n.mix(1.,colour,grey3(n,n.ramp(w,.30,.70,.35,1.7)),'MULTIPLY'); turn = fine(w,.002,.6,turn)
            if name.startswith('nhan'): colour = n.mix(.8,colour,n.mix(1.,(.020,.018,.020,1),grey3(n,n.ramp(w,.30,.70,.5,1.6)),'MULTIPLY')); rough = .75; P.inputs['Specular IOR Level'].default_value = .07
            if name.startswith('vac'): colour = n.mix(.72,colour,n.mix(1.,(.40,.385,.365,1),grey3(n,n.ramp(w,.30,.70,.25,1.3)),'MULTIPLY'))
        elif k == 'wool':
            # The sheet's own ribs and shades, and over them the yarn.
            c = n.photo('knitted_fleece',.085,'color',rest); g = n.ramp(n.grey(c),.02,.22,.45,1.35); own = n.math('DIVIDE',n.grey(colour),max(1e-3,sum(x*y for x,y in zip(wool or (.3,.3,.3),(.3,.59,.11))))) ; own = n.ramp(own,.2,1.6,.55,1.25); colour = n.mix(1.,tuple(wool or (.3,.3,.3))+(1.,),grey3(n,n.math('MULTIPLY',g,own)),'MULTIPLY'); turn = fine(n.grey(n.photo('knitted_fleece',.085,'height',rest)),.0045,1.,turn); rough = .95; P.inputs['Sheen Weight'].default_value = .10; P.inputs['Sheen Roughness'].default_value = .35; P.inputs['Sheen Tint'].default_value = tuple(min(1,x*2.4+.05) for x in (wool or (.3,.3,.3)))+(1.,); P.inputs['Specular IOR Level'].default_value = .15
        else:
            a = n.add('TexImage',image=im['alpha']); n.join(a.outputs[0],P.inputs['Alpha'])
            if k == 'worn': n.join(det.outputs[1],P.inputs['Metallic'])
            else:
                # The weave where it is rough: cloth, not leather nor a hand.
                bare = n.attr('hand').outputs['Fac']; cloth = n.math('MULTIPLY',n.ramp(rough,.60,.78),n.math('SUBTRACT',1.,bare)); g = n.grey(n.photo('rough_linen',.22,'color',rest)); turn = fine(n.photo('rough_linen',.22,'height',rest),.0016,cloth,turn); colour = n.mix(n.math('MULTIPLY',cloth,.55),colour,n.mix(1.,colour,n.ramp(g,.15,.60,.55,1.35),'MULTIPLY')); n.join(n.math('MULTIPLY',cloth,.18),P.inputs['Sheen Weight'])
                if name == 'khoi':
                    # No band round his arm here: on a black coat, from behind, it says something it should not.
                    q_ = n.add('SeparateXYZ'); n.join(rest,q_.inputs[0]); r_ = n.add('SeparateColor'); n.join(colour,r_.inputs[0]); red = n.math('MULTIPLY',n.math('GREATER_THAN',n.math('ABSOLUTE',q_.outputs[0]),.20),n.math('MULTIPLY',n.ramp(n.math('SUBTRACT',r_.outputs[0],n.math('MULTIPLY',r_.outputs[2],1.6)),.002,.010),n.math('SUBTRACT',1.,bare))); colour = n.mix(red,colour,(.016,.017,.020,1))
                if name.endswith('-q'):
                    # The squad's green has been washed often, and creases where they bend.
                    colour = n.mix(cloth,colour,n.mix(1.,colour,(1.22,.92,.98,1),'MULTIPLY')); m = n.add('Mapping'); m.inputs['Scale'].default_value = (1,1,1.9); n.join(rest,m.inputs['Vector']); w = n.noise(5.5,2.5,m.outputs[0]); fold = n.math('SUBTRACT',1.,n.math('ABSOLUTE',n.math('SUBTRACT',n.math('MULTIPLY',w,4.),2.))); turn = fine(fold,.011,n.math('MULTIPLY',cloth,.55),turn); q.inputs[0].default_value = 1.7; colour = n.mix(cloth,colour,n.mix(1.,colour,grey3(n,n.ramp(n.noise(3.2,4.,rest),.3,.7,.72,1.22)),'MULTIPLY'))
                n.join(n.math('MULTIPLY',bare,.25),P.inputs['Subsurface Weight']); P.inputs['Subsurface Radius'].default_value = (1,.36,.22); P.inputs['Subsurface Scale'].default_value = .006
        n.put(P.inputs['Base Color'],colour); n.put(P.inputs['Roughness'],rough); n.join(turn,P.inputs['Normal']); out.append(n.m)
    return out
