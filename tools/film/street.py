"""The ground of the city, laid anew: asphalt with its paint worn, wet where water stands, raised pavements of
concrete slabs with a kerb of granite; and what lies and blows about on it."""
import math, random, numpy as np
from lib import *
def asphalt(wet=0., paint=1., middle=45.65, half=11.75, lanes=7):
    n = Net('asphalt'); g = n.add('NewGeometry').outputs['Position']; s = n.add('SeparateXYZ'); n.join(g,s.inputs[0]); x, y = s.outputs[0], s.outputs[1]
    c = n.photo('asphalt_02',3.1); d = n.photo('asphalt_04',5.3); a = n.mix(n.ramp(n.noise(.09,3.),.42,.58),c,d); l = n.math('DIVIDE',n.grey(a),mean('asphalt_02')); big = n.ramp(n.noise(.22,6.),.3,.72,.62,1.25)
    # Darker where tyres run and oil has dropped, between the lines.
    lane = 2*half/lanes; u = n.math('DIVIDE',n.math('SUBTRACT',x,middle-half),lane); f = n.math('FRACT',u); oil = n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',f,.5)),.02,.30,.80,1.); near = n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',x,middle)),half); v = n.math('MULTIPLY',n.math('MULTIPLY',l,big),n.fmix(near,1.,oil)); tar = n.ramp(n.noise(1.6,2.,rough=.2),.60,.61,1.,.72); v = n.math('MULTIPLY',v,tar); col = n.mix(1.,(.050,.050,.053,1),grey3(n,v),'MULTIPLY')
    line = n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',f,n.math('ROUND',f))),.065/lane); dash = n.math('LESS_THAN',n.math('FRACT',n.math('DIVIDE',y,9.)),.36); inner = n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',x,middle)),half-.8); worn = n.ramp(n.math('ADD',n.math('MULTIPLY',n.noise(9.,6.),.6),n.math('MULTIPLY',l,.22)),.36,.52); mark = n.math('MULTIPLY',n.math('MULTIPLY',n.math('MULTIPLY',line,dash),n.math('MULTIPLY',inner,near)),n.math('MULTIPLY',worn,.75*paint)); col = n.mix(mark,col,(.50,.49,.45,1))
    r = n.math('ADD',n.math('MULTIPLY',n.grey(n.photo('asphalt_02',3.1,'rough')),.55),.38); h = n.grey(n.photo('asphalt_02',3.1,'height'))
    if wet:
        # Damp all over, and pools where the ground is low: broad, soft-edged, dark.
        low = n.noise(.33,4.,rough=.45); pool = n.ramp(n.math('ADD',low,n.math('MULTIPLY',h,-.10)),.60-.16*wet,.66-.14*wet); damp = n.math('MULTIPLY',n.ramp(n.noise(.12,4.),.25,.6,.45,1.),wet); r = n.fmix(damp,r,.30); r = n.fmix(pool,r,.035); col = n.mix(n.math('MULTIPLY',damp,.45),col,(.012,.012,.013,1)); col = n.mix(pool,col,(.010,.010,.011,1)); n.bump(h,.010,n.math('SUBTRACT',1.,pool) if 0 else 1.); b = pick(n.t.nodes,'BUMP'); n.put(b.inputs['Strength'],n.math('MULTIPLY',n.math('SUBTRACT',1.,pool),.8))
    else: n.bump(h,.012,.9)
    n.tell(color=col,rough=r); return n.m
def slabs(wet=0.):
    n = Net('pavement'); g = n.add('NewGeometry').outputs['Position']; b = n.add('TexBrick',offset=0.,squash=1.); n.join(g,b.inputs['Vector']); b.inputs['Scale'].default_value = 1.; b.inputs['Brick Width'].default_value = 1.5; b.inputs['Row Height'].default_value = 1.5; b.inputs['Mortar Size'].default_value = .010; b.inputs['Mortar Smooth'].default_value = .3; b.inputs['Color1'].default_value = (.82,.82,.82,1); b.inputs['Color2'].default_value = (1.08,1.08,1.08,1); b.inputs['Mortar'].default_value = (.35,.35,.35,1)
    c = n.photo('concrete_pavement',2.4); l = n.math('DIVIDE',n.grey(c),mean('concrete_pavement')); stain = n.ramp(n.noise(.55,6.),.32,.7,.60,1.15); gum = n.ramp(n.noise(5.5,1.,rough=0.),.73,.75,1.,.72); v = n.math('MULTIPLY',n.math('MULTIPLY',l,stain),gum); col = n.mix(1.,n.mix(1.,(.150,.143,.132,1),grey3(n,v),'MULTIPLY'),b.outputs['Color'],'MULTIPLY'); r = n.math('ADD',n.math('MULTIPLY',n.grey(n.photo('concrete_pavement',2.4,'rough')),.5),.42)
    if wet: damp = n.math('MULTIPLY',n.ramp(n.noise(.4,4.),.3,.6,.3,1.),wet); r = n.fmix(damp,r,.22); col = n.mix(n.math('MULTIPLY',damp,.5),col,(.02,.02,.02,1))
    h = n.math('ADD',n.math('MULTIPLY',n.grey(n.photo('concrete_pavement',2.4,'height')),.25),n.math('MULTIPLY',b.outputs['Fac'],-1.)); n.bump(h,.006,.9); n.tell(color=col,rough=r); return n.m
def ground(wet=0., paint=1., about=(50,10), reach=420, high=.15, home=None):
    """Roads where the game has them; all between them raised by a kerb."""
    f = 'Asphalt'; p = turnup(field(f,'pos',3)); t = np.fromfile(f'{CITY}/{f}.index.bin','<u4').reshape(-1,3); q = p[t]; c = q.mean(1); t = t[(abs(c[:,0]-about[0]) < reach)&(abs(c[:,1]-about[1]) < reach)]; q = p[t]; u, inv = np.unique(t,return_inverse=True); v = p[u].copy(); v[:,2] = 0; mesh('roads',v,inv.reshape(-1,3),mat=asphalt(wet,paint),home=home)
    lo, hi = q.min(1), q.max(1); X, Y = (np.unique(np.r_[np.round(q[...,k].ravel(),1),about[k]-reach,about[k]+reach]) for k in (0,1)); R = np.zeros((len(X)-1,len(Y)-1),bool); mx, my = (X[1:]+X[:-1])/2, (Y[1:]+Y[:-1])/2
    for a,b in zip(lo,hi): R[np.ix_((mx > a[0]-.02)&(mx < b[0]+.02),(my > a[1]-.02)&(my < b[1]+.02))] = 1
    V, T, KV, KT = [], [], [], []
    def quad(V, T, *c): n = len(V); V.extend(c); T.extend([(n,n+1,n+2),(n,n+2,n+3)])
    k = .16
    for i in range(len(mx)):
        for j in range(len(my)):
            if R[i,j]: continue
            x0, x1, y0, y1 = X[i], X[i+1], Y[j], Y[j+1]; quad(V,T,(x0,y0,high),(x1,y0,high),(x1,y1,high),(x0,y1,high))
            for di,dj,(a,b),(nx,ny) in ((-1,0,((x0,y1),(x0,y0)),(-1,0)),(1,0,((x1,y0),(x1,y1)),(1,0)),(0,-1,((x0,y0),(x1,y0)),(0,-1)),(0,1,((x1,y1),(x0,y1)),(0,1))):
                I, J = i+di, j+dj
                if 0 <= I < len(mx) and 0 <= J < len(my) and R[I,J]: e = .02; quad(KV,KT,(*a,0),(*b,0),(b[0]-nx*e,b[1]-ny*e,high-.005),(a[0]-nx*e,a[1]-ny*e,high-.005)); quad(KV,KT,(a[0]-nx*e,a[1]-ny*e,high-.005),(b[0]-nx*e,b[1]-ny*e,high-.005),(b[0]-nx*k,b[1]-ny*k,high+.004),(a[0]-nx*k,a[1]-ny*k,high+.004))
    mesh('pavements',np.array(V),np.array(T),mat=slabs(wet),home=home); mesh('kerbs',np.array(KV),np.array(KT),mat=stuff('kerb','concrete_wall_008',1.1,(.20,.195,.185,1),rough=.6 if not wet else .3,bump=.004,stain=.4),home=home)
