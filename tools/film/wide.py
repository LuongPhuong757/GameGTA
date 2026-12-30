"""The wide pictures: the city in the morning, the news on the pavement, the going away, and the streets when all are gone."""
import shots
from more import *
from shots import shot, key, camera, sway, lids, on_screen, walker, walk, carried, blown, litter, apart, halted
from crowd import One, many, MEN, WOMEN
COATS = [(.35,.02,.02),(.42,.42,.40),(.015,.02,.035),(.03,.08,.13),(.25,.23,.18),(.03,.05,.035),(.55,.53,.48),(.10,.10,.11),(.28,.30,.32)]
KINDS = [('sedan','newyork'),('hatch','kit'),('suv','newyork'),('mpv','newyork'),('taxi','newyork'),('sedan','newyork'),('grand','rare'),('saloon','rare'),('van','newyork')]
def column(x, y0, y1, turn, r, gap=(1.5,2.9), lit=0., beams=0., bus=.0, dirt=.35, kinds=KINDS):
    """Cars one behind another in a lane."""
    out, y = [], y0
    while y < y1: n, k = r.choice(kinds) if r.random() >= bus else ('bus','newyork'); c = Car(n,(x+r.uniform(-.22,.22),y,0),turn+r.uniform(-2,2),r.choice(COATS) if n != 'taxi' else (1.,.50,.03),k,lit,beams=beams if y < 25 else 0,dirt=dirt); out.append(c); y += c.size[2]+r.uniform(*gap)
    return out
TEAL = (.004,.055,.080,1)
def company_van(where, turn, home=None):
    """White, with the name of those who will look after the city."""
    c = Car('van',where,turn,(.84,.85,.85),'newyork',0.,dirt=.05); m = bpy.data.materials.get('teal') or hard('teal',TEAL,.4)
    for s in (-1,1): o = text('HOÀN CẦU',(s*(c.size[0]/2-.045),.35,1.33),.34,m,turn=(math.pi/2,0,s*math.pi/2),deep=.004); o.parent = c.e; b = box('stripe',(.012,3.0,.07),(s*(c.size[0]/2-.05),.35,1.02),m,bevel=0); b.parent = c.e
    o = text('HOÀN CẦU',(0,c.size[2]/2-.012,1.40),.27,m,turn=(math.pi/2,0,math.pi),deep=.004); o.parent = c.e; b = box('stripe',(1.7,.012,.06),(0,c.size[2]/2-.02,1.10),m,bevel=0); b.parent = c.e
    return c
def pigeon(seed=0):
    """A pigeon; → its empty and its two wings, each on its shoulder."""
    e = link(bpy.data.objects.new('pigeon',None)); m = bpy.data.materials.get('pigeon') or hard('pigeon',(.10,.105,.125,1),.7); d = bpy.data.materials.get('pigeon dark') or hard('pigeon dark',(.035,.037,.045,1),.7); parts = []
    if not BIRD: BIRD.extend([lathe('b',[(0,-.15),(.018,-.13),(.042,-.07),(.052,0),(.044,.06),(.026,.105),(.020,.125),(.021,.140),(.014,.160),(.003,.178),(0,.180)],(0,0,0),m,16,turn=(math.pi/2,0,0)).data,mesh('t',[(-.012,.10,.0),(.012,.10,.0),(.045,.215,.004),(-.045,.215,.004)],[(0,1,2),(0,2,3)],mat=d).data,mesh('w',[(0,-.055,0),(.13,-.075,.006),(.30,.005,0),(.24,.055,-.003),(.12,.060,0),(0,.055,0)],[(0,1,5),(1,4,5),(1,2,3),(1,3,4)],mat=m).data]); [bpy.data.objects.remove(o) for o in list(bpy.context.scene.objects) if o.type == 'MESH' and o.data in BIRD]
    b = link(bpy.data.objects.new('body',BIRD[0])); b.rotation_euler = (math.pi/2,0,0); b.parent = e; t = link(bpy.data.objects.new('tail',BIRD[1])); t.parent = e; W = []
    for s in (1,-1): w = link(bpy.data.objects.new('wing',BIRD[2])); w.parent = e; w.location = (s*.03,-.01,.025); w.scale = (s,1,1); W.append(w)
    return e, W
BIRD = []
def flying(birds, ways, rate=8.5, seed=3):
    """`ways`: for each a function of the seconds → where it is; it looks where it goes, its wings beat."""
    r = random.Random(seed); P = [(r.random(),r.uniform(.85,1.15),r.uniform(.6,1.)) for _ in birds]
    def move(f):
        t = f/24
        for (e,W),w,(p,q,a) in zip(birds,ways,P):
            x, d = np.array(w(t)), np.array(w(t+.02))-np.array(w(t-.02)); up_ = np.linalg.norm(d)/.04 > .4; d = d if up_ else np.array(w(t+.6))-x; d = d if np.linalg.norm(d) > 1e-6 else np.array([0,1,0]); key(e,f,location=x.tolist(),rotation_euler=(math.atan2(d[2],math.hypot(d[0],d[1]))*.7,0,math.atan2(d[1],d[0])+math.pi/2)); u = math.sin(2*math.pi*(t*rate*q+p))
            for s,o in zip((1,-1),W): key(o,f,rotation_euler=(0,s*(-(.15+1.0*a*u) if up_ else 1.45),0))
    return move
def morning(where, to, lens, stop, wet=.12, power=4.6, bright=.85, height=16, az=112):
    """The avenue in the first light of a working day."""
    cam = eye(where,to,lens,stop=stop); city(night=.02,wet=wet,less=LESS); ground(wet=wet); sky('qwantani_sunrise_puresky',sun=az,bright=bright); sun(az,height,power,(1.,.74,.48),.8); return cam
MORN = lambda cam, az=112, h=16, **k: (bpy.context.scene.frame_set(1),bpy.context.view_layer.update(),dict(ev=.25,fog=330,most=.80,air=(.50,.44,.38),glow=(1.45,.90,.50),to=on_screen(Vector(cam.location)+Vector(shots.sun_way(az,h))*500),wide=.6,start=20,skyfog=.3,bloom=.16) | k)[2]
@shot
def pho(players=1):
    """Six o'clock: the avenue seen by one who glides over it. All is as it always was."""
    cam = morning((43.6,-66,15.5),(46.5,10,2.),30,5.6); r = random.Random(5); go = []
    for x in (35.9,39.2,42.4): go += [(c,r.uniform(6.6,7.4)) for c in column(x,-62-r.uniform(0,8),150,0,r,(5,13),bus=.08)]
    for x in (48.9,52.2): go += [(c,r.uniform(6.6,7.4)) for c in column(x,-95-r.uniform(0,8),120,180,r,(5,13),bus=.06)]
    vans = [company_van((55.9,-30,0),180),company_van((55.9,-4,0),180),company_van((45.65,-49,0),180)]; go = [q for q in go if (Vector(q[0].home)-Vector((45.65,-49,0))).length > 5]; folk = many(110,(57.6,60.6,-62,75),(0,180),seed=2,z=.15)+many(90,(30.6,33.4,-62,75),(0,180),seed=3,z=.15); lane_ = {id(c):v for c,v in go}
    B = [pigeon(k) for k in range(15)]; q = random.Random(8); ways = [(lambda x,y,z,a,s: lambda t: (x+3.1*t+.5*math.sin(1.2*t+a),y+9.6*t+.5*math.cos(1.1*t+a),z+.35*t+.4*math.sin(1.7*t+a)+.05*math.sin(9*t+a)))(38+q.uniform(-4,4),-52+q.uniform(-4,5),11.2+q.uniform(-1.5,1.8),q.uniform(0,6),0) for _ in B]; fly = flying(B,ways)
    def pose(f):
        t = f/24
        for c,v in go: c.drive(f,v*t)
        vans[2].drive(f,6.9*t); [p.at(f) for p in folk]; fly(f); k = t/4; e = ease(k); camera(f,np.array([43.6+1.2*k,-66+15.5*k,15.5-2.6*k])+sway(t,.05,2.),(46.5+.4*k,14+12*k,2.2+.4*k),(46,-20,0),roll=1.2*(1-e))
    pose(1); return dict(pose=pose,seconds=4,look=MORN(cam,ev=.65))
@shot
def do(players=1):
    """The same morning on the ground: Hà and Tín at the post that reads the air, people to work past them, pigeons up."""
    cam = morning((60.05,-29.6,1.38),(58.1,-20,1.30),38,2.8); r = random.Random(4); go = [(c,r.uniform(5.5,7)) for x in (45.65,49.1) for c in column(x,-60,60,180,r,(4,9))]+[(c,r.uniform(5.5,7)) for x in (39.2,42.4) for c in column(x,-30,90,0,r,(4,9))]; z = .15; company_van((55.75,-17.2,0),180)
    white = hard('post white',(.72,.74,.74,1),.35,.3); teal = bpy.data.materials.get('teal') or hard('teal',TEAL,.4); steel = metal('leg',(.55,.56,.58,1),.3); X, Y = 58.15,-21.7
    for a in (90,210,330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube('leg',[(X+.04*c,Y+.04*s,z+.80),(X+.36*c,Y+.36*s,z)],.014,steel,smooth=False)
    box('case',(.30,.22,.42),(X,Y,z+.82),white,bevel=.02); box('band',(.304,.224,.055),(X,Y,z+1.13),teal,bevel=.004); box('dial',(.15,.004,.09),(X,Y-.112,z+.95),glowing('dial',(.35,.95,.80),1.3),bevel=0); tube('mast',[(X,Y,z+1.24),(X,Y,z+1.85)],.012,steel,smooth=False); [lathe('cowl',[(.02,0),(.085,.0),(.095,-.012),(.06,.010),(.02,.012)],(X,Y,z+1.36+.045*k),white,32) for k in range(6)]; spin = link(bpy.data.objects.new('cups',None)); spin.location = (X,Y,z+1.86)
    for k in range(3): a = 2*math.pi*k/3; o = tube('arm',[(0,0,0),(.13*math.cos(a),.13*math.sin(a),0)],.004,steel,smooth=False); o.parent = spin; o = lathe('cup',[(0,-.03),(.022,-.022),(.032,0)],(.13*math.cos(a),.13*math.sin(a),0),white,20,turn=(math.pi/2,0,a+math.pi)); o.parent = spin
    ha, tin_ = Actor('ha',(58.86,-22.15,z),-62,.96), Actor('tin',(57.55,-22.25,z),52,1.); clip_ = thing('clipboard',(0,0,0)); lamp((60.8,-27.5,2.6),40,1.6,(.70,.82,1.),to=(58.4,-22,1.2)); lamp((56.2,-24.6,1.0),7,1.0,(1.,.80,.58),to=(58.2,-22,1.3))
    P = [walker('e7',60.15,-22.6,0,'f_walk_fast_01',.2,.96,None),walker('e3',59.75,-19.6,3,'m_walk_neutral',.5,1.,None),walker('e2',60.45,-17.4,-2,'f_walk_neutral',.9,.97,None),walker('e5',56.75,-27.7,180,'m_walk_fast_01',.1,1.,carried(which='suitcase_02',tall=.40),'R'),walker('d13',60.2,-33.1,178,'f_walk_fast_01',.7,.95,None),walker('d08',58.7,-15.2,0,'m_walk_fast_02',.3,1.,None)]
    folk = many(34,(57.5,60.6,-12,40),(0,180),seed=6,z=z)+many(40,(30.6,33.4,-20,40),(0,180),seed=7,z=z); B = [pigeon(k) for k in range(17)]; q = random.Random(12); ways = []
    for k in range(17):
        x, y = 58.9+q.uniform(-.95,1.25), -27.0+q.uniform(-1.2,1.6); go_ = .02+.30*q.random()**1.4+.10*max(0,y+27); v = (q.uniform(.6,2.6),q.uniform(.8,3.2),q.uniform(2.1,3.4)); ways.append((lambda x,y,go_,v: lambda t: (lambda u: (x+v[0]*(u-.35*(1-math.exp(-u/.35))),y+v[1]*(u-.35*(1-math.exp(-u/.35))),z+.07+v[2]*(u-.18*(1-math.exp(-u/.18)))))(max(0,t-go_)))(x,y,go_,v))
    fly = flying(B,ways,9.5,5); up = np.array([0,0,1.])
    def pose(f):
        t = f/24
        for c,v in go: c.drive(f,v*t)
        for a in P: walk(a,f,z)
        [p.at(f) for p in folk]; fly(f); key(spin,f,rotation_euler=(0,0,t*7.5)); post = np.array([X,Y,z+1.0]); at_him = ease((t-1.2)/.7)
        ha.rest().play('f_documents_idle',2+t).ground(z); c = ha.world(np.array([.03,-.31,1.16])); q0 = (Matrix.Rotation(math.radians(-62),3,'Z')@Matrix.Rotation(math.radians(-52),3,'X')@Matrix.Rotation(math.pi,3,'Z')).to_quaternion(); turned(clip_,f,c,q0); si = ha.Q@np.array([1.,0,0]); ah = ha.Q@np.array([0,-1.,0]); ha.reach('L',c+si*.13-ah*.05-up*.055,elbow=si*.5-up,hand=-si*.6+ah*.75+up*.25,palm=up*.8-si*.4); ha.curl('L',(18,22,26,30),12); w = c-si*(.045-.02*math.sin(t*9))+ah*(.02*math.sin(t*3))+up*.055-ah*.09; ha.reach('R',w,elbow=-si*.7-up*.8,hand=ah*.8+si*.35-up*.35,palm=-up*.6+si*.7); ha.curl('R',(34,40,44,48),28); ha.look((np.array(c))*(1-at_him)+np.array(tin_.spot('Head'))*at_him if tin_.keyed else c,.55+.3*at_him,.6); ha.face(.35+.45*at_him,.10*at_him*max(0,math.sin(t*13)),blink=lids(t,.7)).write(f)
        tin_.rest().play('m_work_table',4+t).ground(z); tin_.lean(forward=3); si = tin_.Q@np.array([1.,0,0]); ah = tin_.Q@np.array([0,-1.,0]); tin_.reach('R',post+np.array([-.11,-.20,.10+.012*math.sin(t*5)]),elbow=-si-up*.6,hand=np.array([.45,.80,.1]),palm=(.8,-.4,-.3)); tin_.curl('R',(14,30,40,46),18); tin_.reach('L',post+np.array([-.225,-.02,.10]),elbow=si-up*.7,hand=np.array([.4,.75,.35]),palm=(1.,-.2,0)); tin_.curl('L',(16,18,22,26),10); tin_.look(post+[0,-.1,.12],.6,.5); tin_.face(.25,0,blink=lids(t,1.3)).write(f)
        k = ease(t/3.4); camera(f,np.array([60.05-1.25*k,-29.6+1.5*k,1.38])+sway(t,.012,3.),(58.30+.05*k,-20.5,1.22),(58.4,-22,1.3))
    pose(1); return dict(pose=pose,seconds=3,look=MORN(cam,ev=.35))
@shot
def tin(players=1):
    """The news comes out of the horns on a pole. One after another they stand still and look up; the sun goes in."""
    cam = morning((59.05,-31.4,1.35),(58.9,-22,1.75),31,3.2,power=0); s_ = sun(104,20,4.4,(1.,.76,.50),.8); z = .15; r = random.Random(3); dark = metal('horn',(.42,.44,.44,1),.5); X, Y = 57.75,-20.4; column(55.8,-14,50,180,r,(1.,2.)); go = [(c,4.) for x in (49.,45.65) for c in column(x,-50,60,180,r,(3,7))]
    tube('pole',[(X,Y,0),(X,Y,4.5)],.055,dark,smooth=False)
    for k,(a,h) in enumerate(((20,4.12),(-55,4.05),(160,4.12),(95,4.0))): o = thing('Megaphone_01',(X+.22*math.sin(math.radians(a)),Y-.22*math.cos(math.radians(a)),h),a,1.35)
    horn = np.array([X,Y-.2,4.15]); lamp((60.4,-29,3.),46,2.2,(.70,.80,1.),to=(58.8,-24.5,1.4)); W = []
    # Who stands there: (who, where, which way he went, when he stops, how he takes it)
    for who,x,y,t_,g,st,mv,w_ in (('e2',58.35,-26.0,8,'f_walk_neutral',.75,'f_idle_neutral_04',.75),('e3',59.72,-26.7,-10,'m_walk_neutral',.40,'m_idle_neutral_03',.45),('e7',60.35,-24.6,-14,'f_walk_fast_01',1.0,'f_idle_breathe_02',.6),('e5',58.85,-23.4,4,'m_walk_neutral',.9,'m_idle_neutral_06',.4),('e6',59.65,-22.6,174,'f_walk_neutral',1.25,'f_idle_neutral_04',.7),('d08',60.45,-21.3,-20,'m_walk_neutral',.6,'m_idle_breathe_02',.5)):
        a = walker(who,x,y,t_,g,{'e2':.35,'e3':.8,'e7':.1,'e5':.55,'e6':.2,'d08':1.1}[who],.96 if g[0] == 'f' else 1.); a.stop, a.idle, a.fear = st, mv, w_; W.append(a)
    child = walker('e0',57.90,-26.05,8,'f_walk_neutral',.35,KID); child.stop, child.idle, child.fear, child.pace = .75,'f_idle_neutral_04',.5,W[0].pace; folk = many(60,(57.6,60.6,-19,40),(0,180,20,-20),(('m_idle_neutral_03^','m_idle_neutral_06^'),('f_idle_neutral_04^','f_idle_breathe_02^')),seed=5,z=z,room=.9,kinds_=5,free=lambda x,y: math.hypot(x-X,y-Y) > .8)
    def raised(a, p, high=27., aside=50.):   # towards it, but no further than a neck goes
        h = np.array(a.spot('Head')); d = a.Q.T@(np.array(p)-h); az_ = np.clip(math.degrees(math.atan2(d[0],-d[1])),-aside,aside); el = min(high,math.degrees(math.atan2(d[2],math.hypot(d[0],d[1])))); az_, el = math.radians(az_), math.radians(el); return h+a.Q@np.array([math.sin(az_)*math.cos(el),-math.cos(az_)*math.cos(el),math.sin(el)])*5
    def pose(f):
        t = f/24
        for c,v in go: c.drive(f,v*(t-.5*max(0,t-1)**2 if t < 2 else 1.5))
        for i,a in enumerate((*W,child)):
            on = ease((t-a.stop)/.55); halted(a,t,a.stop,z); up_ = ease((t-a.stop+.25)/.7); ahead = np.array(a.spot('Head'))+a.Q@np.array([0,-3.,-.1]); a.look(ahead*(1-up_)+raised(a,horn)*up_,.92,.35)
            if a is child: hand_ = np.array(a.spot('L UpperArm'))*.6+np.array(W[0].spot('R UpperArm'))*.4; hand_[2] = a.eyes[2]*a.size*.67; m0 = W[0]; m0.reach('R',hand_+[.02,.02,.075],elbow=(-.5,.8,-.2),hand=(-.25,-.25,-1.),palm=(-.9,0,.1)); m0.curl('R',(38,40,42,44),26); m0.write(f); a.reach('L',hand_+[0,.01,-.045],elbow=(.5,.6,-.8),hand=(.1,-.1,1.),palm=(.8,.2,0)); a.curl('L',(30,30,30,30),15)
            a.face(.05,.10*up_*a.fear+.10*max(0,math.sin(t*1.7+i))*up_,worry=a.fear*up_,brows=.35*up_,blink=lids(t,1.1+.37*i%1.9,3.0+.2*(i%4))).write(f)
        [p.at(f) for p in folk]; dim = ease((t-1.3)/1.9); key(s_.data,f,energy=4.4*(1-.90*dim)); k = ease(t/4.6); camera(f,np.array([59.05,-31.4+.7*k,1.35+.70*k])+sway(t,.006,4.),(58.95,-22,1.88+.16*k),(58.9,-26.2,1.5))
    pose(1); return dict(pose=pose,seconds=4,look=MORN(cam,ev=.30,fog=240,air=(.42,.41,.40),glow=(.95,.72,.50)))
# ---- 12, 13: the going away ------------------------------------------------------------------------------------
def dusk(where, to, lens, stop=2.8, lit=.85):
    cam = eye(where,to,lens,stop=stop); city(night=lit,wet=.5,less=LESS); ground(wet=.55); sky('industrial_sunset_puresky',sun=97,bright=.55); sun(97,5.5,3.6,(1.,.50,.22),1.6); return cam
KID = .80
GOING = (('m_walk_neutral','m_walk_fast_01','m_run_slow_01'),('f_walk_neutral','f_walk_fast_01','f_walk_fast_02'))
@shot
def xa(players=1):
    """From above: the whole avenue moves one way."""
    cam = dusk((44.0,-45,11.),(46.,0,1.),30,4.); r = random.Random(8); cars = []
    for lane,x in enumerate((35.7,39.0,42.4,45.7)): cars += [(c,.40+.3*r.random(),r.random()) for c in column(x,-44+lane*2.3,125,0,r,lit=1.,beams=60,bus=.07)]
    folk = many(250,(47.5,56.6,-40,95),(0,),GOING,seed=4,room=.62,phases=3,kinds_=9)+many(70,(57.6,60.5,-40,80),(0,),GOING,seed=9,room=.7,z=.15,phases=2,kinds_=5)+many(36,(30.8,33.3,-30,80),(0,),GOING,seed=11,room=.8,z=.15,phases=2,kinds_=4); c_ = Car('police',(55.6,-14,0),12,(.5,.5,.5),'newyork',1.); blue = lamp((55.5,-14.2,1.75),0,.08,(.05,.16,1.),kind='POINT'); fly = blown(16,(44,-38,.3),(57,0,3.),(-1.,-1.8,.15)); litter(40,46.5,57,-38,30)
    def pose(f):
        t = f/24
        for c,v,q in cars: c.drive(f,v*max(0,t*.8-q))
        [p.at(f) for p in folk]; fly(f); key(blue.data,f,energy=420. if (t*2.2)%1 < .34 else 8.); k = t/5; camera(f,np.array([44.+.5*k,-45+6.5*k,11.-.9*k])+sway(t,.04,1.),(46.2,2.+5*k,1.),(47,-18,1))
    pose(1); return dict(pose=pose,seconds=5,look=GONE)
GONE = dict(ev=.15,fog=105,most=.78,contrast=1.26,air=(.27,.19,.16),glow=(1.7,.70,.26),to=(.52,.24),wide=.42,start=14,skyfog=.45,bloom=.2,hot=1.4)
@shot
def choi(players=1):
    """What a child let fall. A foot touches it; the feet go on, and grow fewer."""
    D = np.array([50.32,-31.35,0]); cam = dusk((50.13,-32.30,.105),(50.40,-30.8,.115),36,2.2); duck = thing('rubber_duck_toy',D,205,.62); P = []; hit = .45; best = None
    # She whose shoe it is: her step is begun so that her foot swings by low and fast at .45.
    a = walker('e7',50.4,-31,0,'f_walk_fast_01',0,.96)
    for s in np.linspace(0,1.3,53):
        y0 = Actor.play(a.rest(),a.gait,s,1.).hips[1]
        def foot(t): a.rest().play(a.gait,s+t,1.); a.hips = a.hips-np.array([0,y0,0]); a.solve(); a.drop = 0; return np.array(a.spot('R Toe0'))
        p, v = foot(hit), (foot(hit+.02)-foot(hit-.02))/.04; score = -v[1]-40*max(0,p[2]-.06)-60*max(0,.025-p[2])
        if best is None or score > best[0]: best = (score,s,p-a.where)
    a.start = best[1]; a.where = D+np.array([.075,.075,0])-np.array([best[2][0],best[2][1],0]); P.append(a); r = random.Random(6); print('SHOE',best[1],best[0])
    for who,x,y,g,s,bag in (('e3',49.55,-29.3,'m_walk_fast_01',.2,1),('d13',51.35,-28.6,'f_walk_fast_01',.7,0),('e2',50.95,-25.4,'f_walk_neutral',.1,0),('d02',49.2,-26.2,'m_run_slow_01',.3,0),('e5',51.9,-26.5,'m_walk_neutral',.9,1),('d05',49.8,-23.2,'f_walk_fast_01',.5,0)): P.append(walker(who,x,y,r.uniform(-4,4),g,s,1. if g[0] == 'm' else .96,carried(which='suitcase_01') if bag else None,'R'))
    folk = many(26,(47.2,54.,-19,20),(0,),GOING,seed=21,room=.9,phases=2,kinds_=4); cars = [c for x in (42.4,45.7) for c in column(x,-26,70,0,r,lit=1.,beams=60)]; litter(16,47,54,-31.6,-20); lamp((49.4,-33.2,1.1),9,.8,(.62,.76,1.),to=D+[0,0,.08])
    def pose(f):
        t = f/24
        for q in P: walk(q,f)
        [p.at(f) for p in folk]; [c.drive(f,.5*t) for c in cars]; u = max(0,t-hit); go_ = .085*(1-math.exp(-u/.16)); rock = math.exp(-u/.42)*math.sin(u*17)*(1 if u > 0 else 0); squash = math.exp(-((t-hit-.02)/.045)**2); key(duck,f,location=(D+[-.45*go_,-1.*go_,0]).tolist(),rotation_euler=(.30*rock,.16*rock,205+(1.-math.exp(-u/.25))*.75),scale=(.62*(1+.05*squash),.62*(1+.05*squash),.62*(1-.09*squash)))
        k = ease(t/2.5); camera(f,np.array([50.13-.02*k,-32.30+.05*k,.105])+sway(t,.0018,5.),(50.36,-30.8,.125),D+[-.03*k,-.07*k,.07])
    pose(1); return dict(pose=pose,seconds=2.5,look=GONE | dict(ev=.35,fog=80,start=6))
@shot
def xe(players=1):
    """From behind: tail lamps, lane upon lane, into what is left of the light."""
    cam = dusk((45.4,34,17),(45.6,-60,1.),36,5.6,lit=.9); r = random.Random(9); cars = []
    for lane,x in enumerate((35.4,38.7,42.1,45.6,49.0,52.4,55.4)): cars += [(c,.9+.5*r.random(),r.random()*.8) for c in column(x,-165+lane*2.1,33-abs(3-lane)*2,0,r,(1.3,2.7),lit=2.6,bus=.05)]
    folk = many(26,(57.6,60.5,-70,14),(0,),GOING,seed=31,room=1.2,z=.15,phases=2,kinds_=4); fly = blown(14,(38,-6,1.),(54,22,7.),(-.6,-1.9,.2),seed=11)
    def pose(f):
        t = f/24
        for c,v,q in cars: c.drive(f,v*max(0,t*.9-q)+.2*t)
        [p.at(f) for p in folk]; fly(f); k = t/4; camera(f,np.array([45.4+.3*k,34-1.*k,16.2+2.6*k])+sway(t,.04,7.),(45.6,-52,-1.+1.5*k),(45.5,-6,0))
    pose(1); return dict(pose=pose,seconds=4,look=GONE | dict(ev=.30,fog=300,air=(.13,.13,.19),glow=(.95,.44,.30),to=(.5,.06),wide=.55,start=40,skyfog=.6,contrast=1.32,bloom=.26,hot=.9))
# ---- 14: nobody --------------------------------------------------------------------------------------------------------
def empty_street(where, to, lens, stop): cam = eye(where,to,lens,stop=stop); city(night=.0,wet=.15,less=LESS); ground(wet=.25); sky('qwantani_sunrise_puresky',sun=106,bright=.7); sun(106,11,8.5,(1.,.62,.34),1.0); return cam
STILL = lambda cam, **k: (bpy.context.scene.frame_set(1),bpy.context.view_layer.update(),dict(ev=.3,fog=170,most=.8,air=(.40,.33,.28),glow=(1.5,.78,.36),to=on_screen(Vector(cam.location)+Vector(shots.sun_way(106,11))*500),wide=.5,start=12,skyfog=.3,bloom=.18) | k)[2]
@shot
def trong1(players=1):
    """Seven lanes, and a light that turns green for nobody."""
    cam = empty_street((46.6,-54,1.15),(45.2,0,6.2),30,5.6); steel = metal('mast',(.20,.21,.20,1),.5); dark = hard('lamp case',(.020,.030,.022,1),.5,.3); X, Y = 57.9,-36.; tube('mast',[(X,Y,0),(X,Y,5.9)],.085,steel,smooth=False); tube('arm',[(X,Y,5.55),(X-4,Y,5.75),(X-8.2,Y,5.80)],.055,steel); L = []
    for x in (X-7.6,X-3.9): box('case',(.34,.26,1.02),(x,Y-.05,4.75),dark,bevel=.03); [L.append((k,glowing(f'light {x} {k}',c,.02),box('hood',(.24,.16,.03),(x,Y-.24,4.75+.80-.31*k+.10),dark,bevel=.01),lathe('lens',[(0,.018),(.06,.014),(.105,0)],(x,Y-.185,4.75+.83-.31*k),None or bpy.data.materials[f'light {x} {k}'] if bpy.data.materials.get(f'light {x} {k}') else dark,32,turn=(math.pi/2,0,0)))) for k,c in enumerate(((1.,.03,.02),(1.,.42,.03),(.05,1.,.42)))]
    litter(46,35,57,-50,-5); fly = blown(6,(41,-47,.15),(50,-36,.9),(.9,.5,.02),seed=14); thing('plastic_monobloc_chair_01',(41.6,-41.5,.25),40,tilt=(math.pi/2*.98,0)); thing('vintage_suitcase',(51.4,-43.2,0),25,only=lambda n: 'suitcase_01' in n); Car('hatch',(56.2,-24,0),181,(.10,.16,.20),'kit',0.,dirt=.6); Car('sedan',(35.2,-18,0),4,(.30,.27,.22),'newyork',0.,dirt=.6)
    def pose(f):
        t = f/24; fly(f)
        for k,m,_,_ in L: on = (k == 0 and t < 1.0) or (k == 2 and t >= 1.0); s = pick(m.node_tree.nodes,'BSDF_PRINCIPLED').inputs['Emission Strength']; s.default_value = 9. if on else .02; s.keyframe_insert('default_value',frame=f)
        k = t/2; camera(f,np.array([46.6,-54+.8*k,1.15])+sway(t,.006,2.),(45.2,0,6.2),(46,-34,2))
    pose(1); return dict(pose=pose,seconds=2,look=STILL(cam))
@shot
def trong2(players=1):
    """Two doors and a window. One stands open, and moves a little."""
    X, Y = DOOR; cam = empty_street((54.0,Y+4.6,1.62),(X,Y+.95,1.70),32,3.6); z = .15; plaster = stuff('render','plastered_wall_03',2.4,(.42,.36,.28,1),bump=.006,stain=.5); y1, y2, w0, w1 = Y-1.6,Y+3.4,Y+.15,Y+1.65
    lamp((57.6,Y-6.,3.4),60,1.8,(.62,.74,1.),to=(X,Y,1.4)); lamp((57.0,Y+13,3.6),1100,.5,(1.,.60,.32),to=(X-.3,Y+1,1.3))
    for a,b,c,d in ((Y-8,w0,z,5.2),(w1,y2-.66,z,5.2),(y2+.66,Y+9,z,5.2),(y2-.66,y2+.66,z+2.60,5.2),(w0,w1,z,z+1.05),(w0,w1,z+2.45,5.2)): box('front',(.9,b-a,d-c),(X+.62,(a+b)/2,c),plaster,bevel=0)
    doorway(y1,z,number='16',tint=(.10,.035,.028,1),light=False); leaf = doorway(y2,z,number='18',notice=True,tint=(.050,.085,.13,1),light=False); black = hard('dark within',(.004,.004,.005,1),1.); box('within',(.02,1.9,2.7),(X+1.02,y2,z),black,bevel=0); frame = hard('sash',(.40,.37,.30,1),.5)
    box('room',(.02,1.5,1.4),(X+.95,(w0+w1)/2,z+1.05),black,bevel=0); [box('sash',(.05,.05,1.4),(X+.24,y,z+1.05),frame) for y in (w0+.025,(w0+w1)/2,w1-.025)]; [box('sash',(.05,1.5,.05),(X+.24,(w0+w1)/2,h),frame) for h in (z+1.05,z+2.40)]; box('sill',(.26,1.72,.07),(X+.10,(w0+w1)/2,z+.98),stuff('sill','concrete_wall_008',1.,(.34,.31,.27,1)),bevel=.012); thing('potted_plant_02',(X+.06,w0+.32,z+1.05),30,tall=.34)
    # A curtain blown out over the sill.
    n, m = 22,26; T = [t for j in range(m-1) for i in range(n-1) for t in ((j*n+i,j*n+i+1,(j+1)*n+i+1),(j*n+i,(j+1)*n+i+1,(j+1)*n+i))]; c_ = Net('curtain'); c_.tell(color=(.62,.58,.50,1),rough=.9); d_ = c_.add('BsdfTranslucent'); d_.inputs[0].default_value = (.66,.60,.48,1); x_ = c_.add('MixShader'); x_.inputs[0].default_value = .5; c_.join(c_.p.outputs[0],x_.inputs[1]); c_.join(d_.outputs[0],x_.inputs[2]); c_.join(x_.outputs[0],c_.out.inputs[0]); cloth = mesh('curtain',np.zeros((n*m,3)),T,mat=c_.m); cloth.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); done = set()
    def hang(f):
        if f in done: return
        done.add(f); t = f/24; U, V = np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,m)); gust = .55+.45*math.sin(t*1.7+.4); out = V**1.6*(.16+.34*gust+.06*np.sin(3*U+t*2.3))+.045*V*np.sin(8*V-t*6+3*U); fold = .022*np.sin(U*34+1.5*np.sin(V*4-t*2)); x = X+.195-out-fold; y = w0+.78+U*.66+.05*V*np.sin(t*1.9+V*3); h = z+2.38-V*1.42+out*.45*V; k = cloth.shape_key_add(name=f'{f}',from_mix=False) if cloth.data.shape_keys else (cloth.shape_key_add(name='rest'),cloth.shape_key_add(name=f'{f}',from_mix=False))[1]; k.data.foreach_set('co',np.stack([x,y,h],-1).astype('f4').ravel())
        for g,v in ((f-1,0.),(f,1.),(f+1,0.)): k.value = v; k.keyframe_insert('value',frame=g)
    # On the shut door, low and to one side: a ring in chalk, by hand.
    r = random.Random(5); ring = [((.125+.006*math.sin(3*a+1)+.0035*math.sin(5*a))*math.cos(a)*(1.05-.0),(.125+.006*math.sin(3*a+1))*math.sin(a)) for a in np.linspace(1.9,1.9+2*math.pi*1.06,90)]; o = drawn([ring],[(-9,-8)],.013,(.80,.79,.74),0,'chalk'); o.rotation_euler = (math.pi/2,0,-math.pi/2); o.location = (X+.0762,y1-.31,z+1.30)
    litter(18,57.6,60.4,Y-4,Y+7,z=z+.003); fly = blown(3,(56.5,Y+4,.25),(58.5,Y+6,.7),(.1,-1.1,.0),seed=19); thing('vintage_suitcase',(X-.45,y2-1.25,z),82,only=lambda n: 'suitcase_01' in n); thing('metal_trash_can',(X-.35,Y-4.2,z),0)
    def pose(f):
        t = f/24; fly(f); hang(f); key(leaf,f,rotation_euler=(0,0,math.radians(-(26+9*ease((t-.75)/1.0)+.8*math.sin(t*2))))); k = t/2; camera(f,np.array([54.0+.35*k,Y+4.6-.10*k,1.62])+sway(t,.005,4.),(X,Y+.95,1.70),(X,Y+.5,1.6))
    pose(1); return dict(pose=pose,seconds=2,look=STILL(cam,ev=.45))
@shot
def trong3(players=1):
    """A table for two, a cup on it still, and nobody."""
    X, Y, z = 59.0,-27.2,.15; cam = empty_street((57.55,-29.9,.62),(59.15,-24.5,.80),30,2.8); had = lambda s: (lambda n: n.split('.')[0].endswith(s)); t_ = thing('outdoor_table_chair_set_01',(X,Y,z),20,only=had('table')); top = z+t_['size'][2]; thing('outdoor_table_chair_set_01',(X-.78,Y+.12,z),110,only=had('chair_01')); thing('outdoor_table_chair_set_01',(X+.95,Y+.75,z+.24),200,only=had('chair_02'),tilt=(math.pi/2*.97,0)); mug((X-.14,Y-.08,top),(.62,.58,.50,1),turn=200); mug((X+.16,Y+.10,top),(.10,.20,.24,1),turn=60)
    p = sheet(420,594,seed=5); ink(p,['6:07','','07   7,41','17   7,44'],30,(60,90),random.Random(4)); lamp((57.2,-31,2.2),16,1.4,(.62,.74,1.),to=(X,Y,.6)); lamp((X-.3,Y+11,3.4),700,.5,(1.,.60,.32),to=(X,Y,.7)).visible_glossy = False; litter(26,57.6,60.8,-28,-10,z=z+.003); fly = blown(7,(57.7,-23,.3),(60.4,-15,1.3),(-.25,-1.5,.05),seed=23); thing('potted_plant_02',(60.75,-25.4,z),20,tall=.8); thing('cardboard_box_01',(60.5,-20.6,z),25); Car('mpv',(55.9,-17,0),181,(.25,.23,.18),'newyork',0.,dirt=.6)
    def pose(f): t = f/24; fly(f); k = t/2; camera(f,np.array([57.55+.10*k,-29.9+.35*k,.62+.02*k])+sway(t,.004,6.),(59.15,-24.5,.80),(X,Y,top))
    pose(1); return dict(pose=pose,seconds=2,look=STILL(cam))
