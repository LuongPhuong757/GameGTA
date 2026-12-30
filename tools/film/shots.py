"""The shots of the opening, each a set, its people and its light. Each builds itself and tells how it is graded,
how long it lasts, and `pose(frame)`: everything that moves, as it is at that picture (24 to the second)."""
import math, random, numpy as np
from types import SimpleNamespace
from lib import *
from props import *
from pose import Actor, about, square
from cars import Car
from street import ground
import lib
SHOTS, SQUAD = {}, {'san'}
def shot(f): SHOTS[f.__name__] = f; return f
ease = lambda x: (lambda t: t*t*(3-2*t))(min(1,max(0,x)))
def lids(t, *when):
    """How far the eyes are shut: down in two pictures, up again in five. `when`: the seconds they begin at; never at a cut."""
    return max([0.]+[ease((t-w)/.085) if t < w+.10 else 1-ease((t-w-.10)/.20) for w in when if w <= t < w+.31])
# How far a mouth is open for a line, picture by picture: the loudness of the voice that says it.
SAID = dict(chao=(0,0,4,9,8,7,1,9,8,4,0,0,5,6,6,4,2,0,0,0,0,1,7,9,9,7,9,8,2,1,7,9,8,4,0,0,0,0,5,7,4,0,5,5,1,2,3,3,1,0,3,7,7,7,4,0),
    lam=(0,1,1,9,7,9,9,8,2,5,4,3,5,6,4,5,2,7,6,3,1,0,0,0,0,0,0,0,0,0,0,0,0,6,3,1,1,7,6,2,0,1,6,9,9,5,1,0,0,0,6,7,4,1,0),
    thu=(0,3,8,9,9,8,3,0,0,0,0,6,8,8,3,1,9,9,6,6,8,1,0,0,8,8,8,6,3,3,8,6,8,8,5,7,8,7,5,2,0))
def saying(line, t):  # a little before it is heard, and rounder than it is loud
    v = np.convolve(np.pad(np.array(SAID[line])/9.,4),[.2,.6,.2],'same'); return float(np.interp(t*24+4+.8,np.arange(len(v)),v,0,0))**.8
def shaping(t, line=1.):  # how round the lips are while words come: never twice the same shape one after the other
    return max(0.,math.sin(t*15.3*line)*.6+math.sin(t*9.1*line+1.2)*.5)
def key(o, frame, **k):
    for a,v in k.items(): setattr(o,a,v); o.keyframe_insert(a,frame=frame)
def camera(frame, where, to, focus=None, roll=0.):
    c = bpy.context.scene.camera; look(c,where,to,roll); q = c.rotation_euler.to_quaternion(); c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = q; c.keyframe_insert('location',frame=frame); c.keyframe_insert('rotation_quaternion',frame=frame)
    if focus is not None: c.data.dof.focus_distance = (Vector(focus)-Vector(where)).length; c.data.dof.keyframe_insert('focus_distance',frame=frame)
def there(t, a, b, c, d): return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def sway(t, much=.004, seed=0.):  # a hand that holds the camera, breathing
    return np.array([math.sin(t*.9+seed)*.6+math.sin(t*2.1+seed*3)*.25,math.sin(t*.7+seed*2)*.4,math.sin(t*1.1+seed+1)*.5+math.sin(t*2.7+seed)*.2])*much
def view(path, where, size, bright=1., tint=(1,1,1), turn=0.):
    """What lies beyond a window: a picture of the city taken from there, far off, upright."""
    n = Net('view'); n.t.nodes.remove(n.p); i = n.add('TexImage',image=image(path,False)); i.image.colorspace_settings.name = 'Linear Rec.709'; i.extension = 'EXTEND'; e = n.add('Emission'); n.put(e.inputs[0],n.mix(1.,i.outputs[0],(*tint,1),'MULTIPLY')); e.inputs[1].default_value = bright; n.join(e.outputs[0],n.out.inputs[0]); w, h = size; o = mesh('view',[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2),(0,2,3)],uv=[(0,0),(1,0),(1,1),(0,1)],mat=n.m); o.location = where; o.rotation_euler = (0,0,math.radians(turn)); o.visible_shadow = False; return o
def text(words, where, size, mat, font='/System/Library/Fonts/Supplemental/Arial Bold.ttf', turn=(math.pi/2,0,0), deep=.002):
    c = bpy.data.curves.new('words','FONT'); c.body = words; c.font = bpy.data.fonts.load(font,check_existing=True); c.size = size; c.extrude = deep; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.materials.append(mat); o = link(bpy.data.objects.new('words',c)); o.location = where; o.rotation_euler = turn; return o
def glowing(name, color, bright): n = Net(name); n.tell(color=(*color,1),glow=(*color,1),bright=bright,rough=.5); return n.m
def window(x0, x1, z0, z1, y, mat, thick=.05, across=2, up=2):
    for x in np.linspace(x0,x1,across+1): box('frame',(thick if x in (x0,x1) else thick*.6,.07,z1-z0),(x,y,z0),mat)
    for z in np.linspace(z0,z1,up+1): box('frame',(x1-x0+thick,.07,thick if z in (z0,z1) else thick*.6),((x0+x1)/2,y,z-thick/2),mat)
def wall(x0, x1, z0, z1, y, mat, hole=None, turn=0.):
    """A wall across, with a window left open in it."""
    P = [(x0,x1,z0,z1)] if not hole else [(x0,hole[0],z0,z1),(hole[1],x1,z0,z1),(hole[0],hole[1],z0,hole[2]),(hole[0],hole[1],hole[3],z1)]
    for a,b,c,d in P:
        if b > a and d > c: box('wall',(b-a,.12,d-c),((a+b)/2,y+.06,c),mat,bevel=0)

def studio(where, to, lens, stop=2.0):
    """The station at six in the morning, she at her desk before the microphone; → all of it by name."""
    night = (.42,.62,1.); wood = stuff('desk','wood_table_worn',1.3,(.16,.085,.045,1),bump=.002,keep=.6,coat=.12); plaster = stuff('studio wall','painted_plaster_wall',2.2,(.090,.120,.118,1),bump=.004,stain=.4); dark = hard('dark paint',(.030,.034,.034,1),.5); cam = eye(where,to,lens,stop=stop)
    wall(-3.4,3.2,0,2.9,2.05,plaster,(-.92,.60,.86,2.30)); window(-.92,.60,.86,2.30,2.07,dark,.05,3,2); box('sill',(1.65,.22,.035),(-.16,1.98,.825),dark); box('side',(.12,5,2.9),(-3.0,0,0),plaster,bevel=0); box('floor',(8,6,.02),(0,0,-.02),wood)
    view(ROOT+'/out/back/dawn.exr',(6,30,1.6),(30,16.9),2.4,(.80,.95,1.2)); lamp((-1.9,2.4,2.0),75,1.3,(.45,.66,1.),to=(.1,0,1.1),spread=130)
    # The desk and what is on it.
    box('desk',(2.3,.80,.045),(.05,-.62,.70),wood,bevel=.006); thing('vintage_radio_transceiver',(-.86,-.36,.745),24,1.); thing('desk_lamp_arm_01',(.78,-.55,.745),200); a = Vector((.02,0,0))
    for k,(x,y,t,s) in enumerate(((.10,-.52,8,3),(-.02,-.60,-14,5),(.34,-.70,24,7))):
        r = random.Random(s); p = sheet(seed=s); ink(p,[''.join(r.choice('0123456789') for _ in range(4))+' m  '+r.choice(['7,3','6,1','7,7','5,2']) for _ in range(12)],24,(110,130),r); paper(f'p{k}',flat(f'p{k}',p),(x,y,.7462+k*.0012),turn=t,seed=k)
    for k,(w,q) in enumerate(((.26,4),(.24,-7),(.22,11))): box('book',(w,.17,.034),(-.46,-.30,.7455+k*.0345),stuff_of(random.Random(k+2)),turn=q)
    m = mug((-.46,-.30,.850),(.56,.10,.06,1),turn=-150); steam(m,.24,.055,.55,(.75,.85,1.),seed=3.)
    head = Vector((.150,-.300,1.055)); microphone(head,(.98,-.80,.775),(.80,-.52,1.40),way=Vector((-.55,.62,.42)).normalized())
    # The wall behind her: shelves of tapes, papers, the clock at six, and the red light.
    thing('steel_frame_shelves_01',(1.74,1.72,0),0,tall=2.0); r = random.Random(5)
    for z in (.62,1.10,1.58):
        x = 1.24
        while x < 2.24: w, h = r.uniform(.018,.05), r.uniform(.19,.26); box('tape',(w,.18,h),(x,1.70,z),stuff_of(r),turn=0,tilt=(0,r.choice([0,0,0,.12]))); x += w+.004
    before = set(bpy.data.objects); c = thing('wall_clock',(.90,2.02,.95),0,tall=.24)
    for o in set(bpy.data.objects)-before:   # four minutes past six
        deg = -33.4 if 'minutes' in getattr(o.data,'name','') else -123.5 if 'hours' in getattr(o.data,'name','') else 0
        if deg: mid = o.matrix_local.translation.copy(); o.matrix_local = Matrix.Translation(mid)@Matrix.Rotation(math.radians(deg),4,'Y')@Matrix.Translation(-mid)@o.matrix_local
    box('sign',(.36,.07,.12),(.90,2.01,1.27),dark); text('ĐANG PHÁT',(.90,1.972,1.33),.056,glowing('red',(1.,.05,.02),9.)); lamp((.90,1.80,1.31),2.0,.3,(1.,.10,.05),to=(.1,1.,1.2))
    for k,(x,z,t) in enumerate(((1.10,.76,3),(.72,.72,-4),(-1.2,1.60,2))): p = sheet(420,300,False,seed=20+k); ink(p,['7:0'+str(k)+' - 9'],40,(60,120),random.Random(k)); paper(f'w{k}',flat(f'w{k}',p),(x,2.035,z),(.20,.145),t,.002,tilt=(math.pi/2,0))
    # The lamp's light on her, warm, from low on her left; a little of it back from the papers.
    lamp((.55,-.62,1.20),12,.13,(1.,.60,.30),to=(.0,-.02,1.16),spread=150); lamp((-.55,-1.1,1.55),3.2,1.0,(.62,.74,1.),to=(0,0,1.15)); lamp((.05,-.50,.80),1.3,.35,(1.,.70,.42),to=(0,0,1.15)); sky('qwantani_dawn_puresky',bright=.05)
    v = Actor('vy',(0,.02,0),14,.955); v.bare(lambda p: (p[:,0] > -.005)&(p[:,0] < .080)&(p[:,1] < -.045)&(p[:,2] < 1.632)&(p[:,2] > 1.53),'worn'); mote = motes((-1.2,-.7,.9),(.9,1.2,1.7),60,.0005)
    chair = thing('metal_stool_01',(0,.05,0),0,tall=.47); e = np.array(v.eyes)-v.P0[v.at_['Head']]
    def headset(t, down=0.):
        """One cup held to her ear with the right hand, or let sink a little; the left on her papers."""
        side = v.spot('Head',e+[-.092,.085,-.025]); v.reach('R',np.array(side)+[-.060-.05*down,-.010-.05*down,-.085-.13*down],elbow=(-.35,-.55,-1.),hand=(.10+.2*down,.22,.97),palm=(1,.1,-.2)); v.curl('R',(14,16,20,26),12); v.reach('L',(.20,-.42,.775),elbow=(.9,.2,-.5),hand=(-.55,-.80,-.10),palm=(0,0,-1)); v.curl('L',(16,18,20,22),6)
    return SimpleNamespace(**locals())
@shot
def vy(players=1):
    """Six in the morning, the station: Vy before the microphone, one cup of her headset held to her ear."""
    S = studio((-.52,-1.86,1.36),(.13,0,1.10),50); v = S.v
    def pose(f):
        t = f/24; say = saying('chao',t-.55); glad = ease((t-3.0)/1.0); breath = ease((t-.05)/.45)*(1-ease((t-.52)/.5)); comes = ease((t-1.05)/1.3); nod = math.exp(-((t-2.62)/.16)**2)
        v.rest().play('f_sit_table_idle_relaxed_01',3+.45*t); v.lean(forward=9-3.2*breath+1.4*math.sin(t*1.5)+2.0*comes+1.2*nod,twist=5*comes-3*glad,side=1.5*math.sin(t*.9+1)-1.5*glad); v.sit(.47)
        v.look((.13-.42*glad,-.60-.6*glad,1.02+.10*comes-.05*nod+.06*glad),.9,.5,roll=-4*comes+3*glad); S.headset(t); v.face(.42+.50*glad,.05+.10*breath+.55*say,blink=lids(t,1.25,3.1),brows=.12+.25*breath+.22*comes*(1-glad)+.15*glad,round=.85*say*shaping(t)).write(f); drifting(S.mote,f)
        k = ease(t/5); w = np.array([-.52+.10*k,-1.88+.14*k,1.37-.03*k])+sway(t,.002); camera(f,w,(.13+.02*k,0,1.095),v.spot('Head',S.e))
    return dict(pose=pose,seconds=4.5,look=dict(ev=.35,bloom=.12))
def stuff_of(r): c = r.choice([(.10,.03,.02),(.03,.05,.08),(.12,.11,.09),(.02,.02,.02),(.05,.08,.05),(.16,.10,.03)]); k = 'tape %.2f'%c[0]; return bpy.data.materials.get(k) or hard(k,(*c,1),.55)

@shot
def lam(players=1):
    """The same morning, elsewhere: Lâm on the telephone to her, two cups before him, the night's figures in his own hand."""
    wood = stuff('table','wood_table_001',1.5,(.20,.125,.075,1),bump=.002,keep=.3,coat=.08); plaster = stuff('office wall','plastered_wall_03',2.6,(.36,.33,.26,1),bump=.004,stain=.35); frame = hard('window paint',(.42,.40,.34,1),.5); cam = eye((.42,-1.80,1.56),(.06,0,.92),31,stop=2.2)
    wall(-2.7,3.4,0,2.9,1.75,plaster,(.55,2.25,.95,2.40)); window(.55,2.25,.95,2.40,1.77,frame,.055,3,2); box('sill',(1.9,.24,.035),(1.40,1.68,.915),frame); box('side',(.12,5,2.9),(-2.4,0,0),plaster,bevel=0); box('floor',(8,6,.02),(0,0,-.02),stuff('boards','wood_floor_worn',2.2,None,bump=.003))
    box('table',(1.9,.95,.04),(.05,-.60,.705),wood,bevel=.006); view(ROOT+'/out/back/dawn.exr',(9,30,3.0),(30,16.9),4.2,(1.25,.98,.80))
    # The figures. Every seven has two bars.
    r = random.Random(11); lead = (.105,.105,.115); p = sheet(1000,1414,seed=7); lines = ['6:07','','h = 7,47 m','k = 0,72','','07   7,41','17   7,44','27   7,47','37   7,57','47   7,72','57   7,77','','+ 0,27']; ink(p,lines,62,(150,190),r,lead,wide=2.6); figures = paper('figures',flat('figures',p),(.17,-.52,.7462),(.21,.297),-9,.012,seed=3)
    for k,(x,y,t,s) in enumerate(((-.12,-.48,14,4),(-.42,-.40,-24,9),(.72,-.36,38,12))): q = sheet(seed=s+30); ink(q,[' '.join(''.join(r.choice('01234567789') for _ in range(3)) for _ in range(3)) for _ in range(14)],26,(110,130),r); paper(f'l{k}',flat(f'l{k}',q),(x,y,.7460-k*.0003),turn=t,seed=k+5)
    b = mug((-.30,-.46,.745),(.10,.20,.24,1),turn=200); steam(b,.25,.055,.85,(1.,.86,.66),seed=6.); hers = held_mug((.62,.58,.50,1),r=.041,h=.092,turn=30); st = steam((0,0,.092),.26,.055,.85,(1.,.86,.66),seed=1.); st.parent = hers; thing('stationery_supplies',(.20,-.40,.748),60,1.,only='pencil_new_a'); thing('croissant',(.60,-.56,.752),35); box('plate',(.20,.15,.006),(.60,-.56,.745),hard('plate',(.55,.52,.46,1),.2),30)
    thing('modified_thermos',(-.62,-.42,.745),30); thing('book_encyclopedia_set_01',(-.95,-.35,.745),10); thing('drawer_cabinet',(-1.55,1.45,0),0); thing('potted_plant_02',(.35,1.45,.0),20,tall=1.25); thing('hanging_picture_frame_01',(-.28,1.735,1.25),0,tall=.42)
    phone = handset(); cord = None; low = sun(38,9,5.0,(1.,.58,.27),1.2); lamp((1.4,1.9,1.9),60,1.5,(1.,.72,.46),to=(-.2,-.3,1.0),spread=140); lamp((-1.3,-1.3,1.7),6.5,1.4,(.52,.68,1.),to=(0,0,1.1)); lamp((1.25,-.75,1.75),11,.4,(1.,.70,.42),to=(0,0,1.2),spread=90); lamp((.25,-.85,.80),1.0,.4,(1.,.74,.48),to=(0,0,1.2)); sky('qwantani_sunrise_puresky',bright=.10)
    v = Actor('lam',(0,.10,0),-8,1.); thing('wooden_stool_01',(0,.12,0),0,tall=.46); mote = motes((-.9,-.9,.85),(1.6,1.4,1.8),130,.0005)
    def pose(f):
        t = f/24; say = saying('lam',t+1.2); up = ease((t-1.15)/.9); down = ease((t-1.75)/1.0); push = ease((t-.35)/.75); over = ease((t-2.2)/.75); give = ease((t-3.02)/.72); warm = ease((t-1.9)/1.3); cupx, cupy = .41-.13*give, -.40-.17*give
        v.rest().play('m_sit_chair_idle_relaxed_01',5+t); v.lean(forward=13+.8*math.sin(t*1.4)+5*push*(1-over)+3.5*give-3*up*(1-give),twist=-4*push+7*give,side=1.2*math.sin(t*.8)); v.sit(.46); sheet_ = np.array([.17-.05*push,-.455-.09*push,.80]); far = np.array([1.5,-1.1,1.30]); cup_ = np.array([cupx,cupy,.86]); last = ease((t-3.5)/.6); v.look((sheet_*(1-up)+far*up)*(1-over)+(cup_*(1-last)+far*last)*over,.85,.5,roll=6)
        # The receiver: at his ear while he speaks, then let down against his chest; he listens no longer, he smiles.
        e = np.array(v.eyes)-v.P0[v.at_['Head']]; ear, mouth = v.spot('Head',e+[-.094,.088,-.036]), v.spot('Head',e+[-.050,-.036,-.098]); x = np.array(ear)-np.array(mouth); x = x/np.linalg.norm(x); o = np.array(v.spot('Head',e+[-.2,.03,-.06]))-np.array(v.spot('Head',e+[-.1,.03,-.06])); z = o-x*(o@x); z = z/np.linalg.norm(z); M = np.stack([x,np.cross(z,x),z],1); mid = (np.array(ear)+np.array(mouth))/2-x*.012; q = Matrix(M.tolist()).to_quaternion()
        c = np.array(v.spot('Spine2',(-.075,-.21,.03))); x2 = np.array([-.42,-.10,.90]); x2 = x2/np.linalg.norm(x2); z2 = np.array([-.25,-.95,0]); z2 = z2-x2*(z2@x2); z2 = z2/np.linalg.norm(z2); q2 = Matrix(np.stack([x2,np.cross(z2,x2),z2],1).tolist()).to_quaternion(); q = q.slerp(q2,down); mid = mid*(1-down)+c*down+np.array([-.05,-.05,0])*math.sin(math.pi*down); M = np.array(q.to_matrix()); x, z = M[:,0], M[:,2]; phone.rotation_mode = 'QUATERNION'; key(phone,f,location=mid.tolist(),rotation_quaternion=q)
        v.reach('R',mid+z*.050-x*.060*(1-down)-x*.02*down+np.array([-.05*down,0,-.045*(1-down)]),elbow=(-.45-.4*down,-.35+.3*down,-1.),hand=(x*.75+np.array([.10,-.25,.55]))*(1-down)+np.array([.80,-.15,.45])*down,palm=-z); v.curl('R',(34,38,40,44),26)
        on = np.array([sheet_[0]+.085,sheet_[1]+.125,.775]); at_cup = np.array([cupx+.060,cupy+.100,.800]); h = on*(1-over)+at_cup*over+np.array([0,0,.07*math.sin(math.pi*over)]); v.reach('L',h,elbow=(1.,.1,-.4),hand=np.array([-.35,-.93,-.12])*(1-over)+np.array([-.30,-.95,.02])*over,palm=np.array([-.1,0,-1])*(1-over)+np.array([-.9,.1,-.25])*over); v.curl('L',np.array([14,22,28,32])*(1-over)+np.array([30,34,38,42])*over,12+14*over)
        key(figures,f,location=(sheet_[0],sheet_[1],.7462)); key(hers,f,location=(cupx,cupy,.745)); v.face(.55+.75*warm,.05+.42*say,blink=lids(t,1.12,2.45,3.62),brows=.30+.28*warm,squint=.30*warm,round=.7*say*shaping(t,1.1)).write(f); drifting(mote,f)
        k = ease(t/4.5); w = np.array([.46-.10*k,-1.86+.12*k,1.56-.03*k])+sway(t,.002,2.); camera(f,w,(.07+.03*over,0,.955+.02*up-.085*over),v.spot('Head',e))
    return dict(pose=pose,seconds=4.5,look=dict(ev=.12,bloom=.14))

# ---- the squad ------------------------------------------------------------------------------
def frame_of(o, ahead):
    """A place told by how far right and how far ahead of a point one stands; → where, and a turn that faces a given way."""
    a = Vector((*ahead,0)).normalized(); r = Vector((a.y,-a.x,0)); g = lambda x, y, z=0.: np.array(o)+np.array(r)*x+np.array(a)*y+[0,0,z]; own = math.degrees(math.atan2(a.x,-a.y)); return g, lambda deg=0.: own+deg   # 0: looking ahead; to the right of that is less
def on_screen(p):
    from bpy_extras.object_utils import world_to_camera_view as w; s = bpy.context.scene; q = w(s,s.camera,Vector(p)); return [round(q.x,4),round(1-q.y,4)]
def ribbon(length=.55, wide=.035, color=(.42,.03,.025,1)):
    """A strip of cloth in the wind; → how to lay it at a time, from a point, along a way."""
    n = 28; T = [t for i in range(n-1) for t in ((2*i,2*i+1,2*i+3),(2*i,2*i+3,2*i+2))]; m = Net('ribbon'); m.tell(color=color,rough=.85); d = m.add('BsdfTranslucent'); d.inputs[0].default_value = color; x = m.add('MixShader'); x.inputs[0].default_value = .35; m.join(m.p.outputs[0],x.inputs[1]); m.join(d.outputs[0],x.inputs[2]); m.join(x.outputs[0],m.out.inputs[0]); o = mesh('ribbon',np.zeros((2*n,3)),T,mat=m.m); o.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); q = o.modifiers.new('r','SUBSURF'); q.levels = q.render_levels = 1
    def lay(f, at_, way, fall=.35):
        if o.data.shape_keys and f'{f}' in o.data.shape_keys.key_blocks: return   # laid twice it would fly twice as far
        t = f/24; way = np.array(way,float)/np.linalg.norm(way); side = np.cross(way,[0,0,1.]); u = np.linspace(0,1,n); gust = .75+.45*math.sin(t*1.9)+.25*math.sin(t*4.3+1); P = np.array(at_)+np.outer(u*length,way)+np.outer(-fall*length*u*u*(1.15-.55*gust),[0,0,1.])+np.outer((.055+.050*gust)*u**1.1*np.sin(9.5*u-t*11.),side)+np.outer((.030+.034*gust)*u*np.sin(13*u-t*15.+1),[0,0,1.]); tw = (.5+.35*gust)*np.sin(5*u-t*7)*u**.3+.2; e = np.outer(np.cos(tw),[0,0,1.])+np.outer(np.sin(tw),side); V = np.stack([P-e*wide/2,P+e*wide/2],1).reshape(-1,3); k = o.shape_key_add(name=f'{f}',from_mix=False) if o.data.shape_keys else (o.shape_key_add(name='rest'),o.shape_key_add(name=f'{f}',from_mix=False))[1]; k.data.foreach_set('co',V.astype('f4').ravel())
        for g,v in ((f-1,0.),(f,1.),(f+1,0.)): k.value = v; k.keyframe_insert('value',frame=g)
    return lay
def linear_keys():  # keys of the ribbons go straight from one to the next
    for a in bpy.data.actions:
        for l in a.layers:
            for s in l.strips:
                for b in s.channelbags:
                    for c in b.fcurves: c.keyframe_points.foreach_set('interpolation',np.ones(len(c.keyframe_points),'i4')) if len(c.keyframe_points) else None
ROOF, AHEAD = (110.,53.,53.), (1.,-.75)
def squad(players, place, face, z0):
    """The three and those who play, about a crate; each with what he does. Seats: how far right, how far ahead, how high."""
    crate = place(.30,.15); thing('old_military_crate',crate,face(24),1.,only=lambda n: n.endswith('_a')); return crate
def roof(players=1, where=(-.2,-4.3,1.55), to=(.35,1,1.0), lens=35, stop=2.8, who=('old','ken','nhan','vac','me'), dawn=True, bare=False, wet=False, gather=True):
    """The roof they drill on, with those named in `who` at their places; → all of it by name. `gather`: the crates they sit round."""
    place, face = frame_of(ROOF,AHEAD); cam = eye(place(*where),place(*to),lens,stop=stop); city(night=.35 if dawn else .22,wet=0 if dawn else .8,less=('Asphalt','Island pavements'),reach=None)
    felt = stuff('roof','bitumen',2.6,(.13,.115,.10,1) if not wet else (.050,.050,.052,1),bump=.006,stain=.5,**({'rough':.22} if wet else {})); plaster = stuff('parapet','concrete_wall_008',2.2,(.30,.265,.225,1),bump=.006,stain=.45); cap = stuff('coping','concrete_floor_worn_001',1.5,(.33,.30,.27,1),bump=.004,**({'rough':.25} if wet else {}))
    turn_ = math.degrees(math.atan2(AHEAD[1],AHEAD[0]))-90; box('roof',(16,15,.04),place(0,.2,0),felt,turn_,bevel=0); box('parapet',(16,.26,.62),place(0,4.6,.03),plaster,turn_,bevel=.01); box('coping',(16,.36,.07),place(0,4.6,.65),cap,turn_,bevel=.012); box('edge',(.26,15,.62),place(-7.8,0,.03),plaster,turn_,bevel=.01)
    thing('exterior_aircon_unit',place(4.6,3.6,.04),face(180),only=lambda n: 'rust' in n); thing('exterior_aircon_unit',place(-4.4,3.5,.04),face(172),only=lambda n: 'rust' not in n); thing('plastic_crate_01',place(-2.9,3.4,.04),face(30)); thing('metal_jerrycan_green',place(-2.9,2.6,.04),face(60)); steel = metal('rail',(.30,.27,.24,1),.55)
    for x in (-3.6,3.4): tube('mast',[place(x,4.2,.0),place(x,4.2,4.2)],.022,steel,smooth=False)
    line = hard('line',(.02,.02,.02,1),.7); tube('line',[place(-3.6+7.*k/10,4.2,2.75-.32*math.sin(math.pi*k/10)) for k in range(11)],.004,line); z = .04; top = z+.40
    if gather:   # the crate they sit round: bread, a flask, cups
        thing('wooden_crate_01',place(.42,.05,z),face(86),tall=.40); thing('wicker_basket_01',place(.30,.10,top),face(20)); [thing('croissant',place(.24+.07*k,.08+.05*(k%2),top+.05+.012*k),face(40*k)) for k in range(3)]; thing('plastic_thermos',place(.62,.22,top),face(140)); cups = [(.10,.30),(.60,-.10),(.45,-.18)]
        for k,(x,y) in enumerate(cups): c = mug(place(x,y,top),[(.45,.44,.40,1),(.10,.17,.13,1),(.50,.10,.05,1)][k],r=.036,h=.075,turn=70*k); steam(c,.24,.05,.30,(1.,.80,.58),seed=k*2.)
        thing('wooden_crate_01',place(-.22,1.12,z),face(5),tall=.47); thing('wooden_crate_01',place(.54,1.18,z),face(95),tall=.42)
    old = Actor('khoi',place(-.90,-1.72,z),face(-20),1.0) if 'old' in who else None; ken = Actor('ken-q',place(-.22,1.02,z),face(158),1.045) if 'ken' in who else None; nhan = Actor('nhan-q',place(.52,1.08,z),face(196),.93) if 'nhan' in who else None; vac = Actor('vac-q',place(1.42,1.95,z),face(96),1.03) if 'vac' in who else None
    # Those who play: the first beside him; the second and third sit down to them; the fourth and fifth look out over the city.
    seats = [(1.56,-.72,32,'plastic_crate_01'),(2.52,.55,44,'wooden_stool_01'),(-.96,.78,-58,'wooden_stool_01'),(2.62,3.55,6,None),(-.66,3.75,-10,None)][:players if 'me' in who else 0]; me = []
    for k,(x,y,t,q) in enumerate(seats):
        me.append(Actor(f'toi{k}{"b" if bare else ""}-q',place(x,y,z),face(t),[1.,.985,1.01,.99,1.02][k]))
        if q and gather: thing(q,place(x,y-.02,z),face(t+90),tall=.44)
    az = math.degrees(math.atan2(AHEAD[1],AHEAD[0]))-15
    if dawn: sun(az,7.5,7.5,(1.,.58,.28),.9); sky('qwantani_sunrise_puresky',sun=az,bright=.75); lamp(place(-3.6,-1.4,2.6),30,2.6,(.60,.72,1.),to=place(.2,.6,.9)); lamp(place(4.0,1.6,2.1),120,1.1,(1.,.60,.32),to=place(.2,.9,.9)); lamp(place(.5,-1.6,.5),5,1.6,(1.,.72,.46),to=place(.1,1.,1.1))
    head = lambda a, off=(0,0,0): a.spot('Head',np.array(a.eyes)-a.P0[a.at_['Head']]+np.array(off)); s = np.array(place(1,0))-np.array(place(0,0)); fw = np.array(place(0,1))-np.array(place(0,0)); return SimpleNamespace(**locals())
def dawn_look(cam, az, **k):
    """How the roof at dawn is graded: brighter towards the sun, wherever it stands in this picture."""
    bpy.context.scene.frame_set(1); bpy.context.view_layer.update(); return dict(ev=.0,fog=700,most=.85,air=(.42,.33,.30),glow=(1.3,.62,.26),to=on_screen(Vector(cam.location)+Vector(sun_way(az,7.5))*500),wide=.55,start=20,skyfog=.25,bloom=.18) | k
def held_mug(color=(.12,.20,.16,1), r=.036, h=.075, turn=0.):
    """A cup to be carried about; its foot is at the empty's place."""
    had = set(bpy.context.scene.objects); mug((0,0,0),color,r=r,h=h,turn=turn); e = link(bpy.data.objects.new('cup',None))
    for o in set(bpy.context.scene.objects)-had-{e}: o.parent = e
    return e
MOUTH = np.array([0,-.030,-.078])   # from between the eyes
def laughing(t, a, b):
    """How much one laughs, and the shaking of it."""
    k = ease((t-a)/.30)*(1-ease((t-b)/.9)); return k, math.sin(2*math.pi*4.3*(t-a))*k*(.55+.45*math.sin((t-a)*2.6+.6))
@shot
def san(players=1):
    """Dawn on the roof they drill on: the old man's back, and before him his pupils, over bread and something hot."""
    R = roof(players); place, face, cam, old, ken, nhan, vac, me, head, s, z, top = (getattr(R,k) for k in 'place face cam old ken nhan vac me head s z top'.split()); b = -R.fw
    gun = thing('bolt_action_rifle_7_62',(0,0,0),only=lambda n: 'bullet' not in n and 'wrap' not in n); bread = thing('croissant',(0,0,0)); hers, his = held_mug(), held_mug((.42,.40,.36,1)); lay = ribbon(.66,.045); up = np.array([0,0,1.])
    def pose(f):
        t = f/24; g = lambda a: np.array(head(a)); L, shake = laughing(t,4.45,6.2); give = ease((t-.45)/1.25); taken = ease((t-1.95)/.22); back = ease((t-2.25)/.9); sip = ease((t-2.75)/.75)*(1-ease((t-3.75)/.6))
        old.rest().play('m_idle_neutral_03',2+t).ground(old.where[2]); old.lean(forward=4,side=1.2*math.sin(t*.8)); c = np.array(old.spot('Pelvis')); w = c+b*.19+up*.09; old.reach('R',w+s*.03,elbow=s*1.+b*.5+[0,0,-.3],hand=-s*.75+[0,0,-.45],palm=b); old.reach('L',w-s*.05+[0,0,.035],elbow=-s*1.+b*.5+[0,0,-.3],hand=s*.75+[0,0,-.45],palm=b); [old.curl(q,(35,38,42,46),20) for q in 'LR']; old.look(np.array(place(.3,1.1,1.05)),.8,.2).write(f)
        # Kền: gives the bread away, drinks, and laughs at what is said.
        ken.rest().play('m_sit_chair_idle_relaxed_01',5.2+t); ken.lean(forward=7+3*give*(1-back)-7*sip-14*L+2.6*shake,side=-4+1.2*shake); ken.sit(ken.where[2]+.47); knee = lambda q: (np.array(ken.spot(f'{q} Calf')),np.array(ken.spot(f'{q} Thigh'))); kn, hip = knee('L'); u3 = (kn-hip)/np.linalg.norm(kn-hip); rest_ = kn-u3*.14+[0,0,.135]
        at_ = np.array(place(-.10,.56,.72))*(1-give)+np.array(place(.20,.60,.80))*give+[0,0,.05*math.sin(math.pi*give)]; at_ = at_*(1-back)+rest_*back+up*.06*math.sin(math.pi*back); way = np.array(place(.62,-.30,.12))-np.array(place(0,0)); ken.reach('L',at_,elbow=np.array(place(-.2,0,-1))-np.array(place(0,0)),hand=way*(1-back)+(u3+[0,0,-.12])*back,palm=np.array([0,0,1.-2*back])+way*.02+b*math.sin(math.pi*back)); ken.curl('L',(22,24,28,30),18*(1-back)+8*back)
        to = ease((t-.3)/.5)*(1-ease((t-2.35)/.6)); ken.look(np.array(place(.50,.86,1.10))*to+np.array(place(1.2,-1.1,1.12+.35*L))*(1-to),.8,.45,roll=-4*L); kn, hip = knee('R'); u3 = (kn-hip)/np.linalg.norm(kn-hip); low = kn-u3*.13+[0,0,.10]-s*.01; lips = np.array(head(ken,MOUTH+[.0,-.045,-.055])); cup_ = low*(1-sip)+lips*sip; hd = u3*.55+s*.75; ken.reach('R',cup_-s*.055+b*.0-u3*.035+up*.045,elbow=-s*.9+[0,0,-.35]+b*.25,hand=hd,palm=s*.4-u3*0+b*.0-hd*0+R.fw*0+np.cross(hd,[0,0,1.])*-1); ken.curl('R',(48,50,52,54),34); ken.face(.75+.55*L+.2*(1-sip),.04+.42*L*(.65+.35*math.sin(t*27)),brows=.25+.35*L,squint=.35+.45*L,blink=lids(t,2.6,4.25,6.4)).write(f)
        wrist = np.array(ken.spot('R Finger2',(0,0,0)))*.5+np.array(ken.spot('R Finger1',(0,0,0)))*.5; key(his,f,location=(wrist+s*.030-up*.045).tolist(),rotation_euler=(0,0,0)); q = Quaternion(np.cross(R.fw,up).tolist(),0.); tip = Quaternion(s.tolist(),math.radians(34*ease((t-3.15)/.4)*(1-ease((t-3.70)/.4)))); his.rotation_mode = 'QUATERNION'; key(his,f,rotation_quaternion=tip)
        # Nhạn: sets her cup down, takes the bread in both hands, bites.
        down = ease(t/.50); lift = ease((t-.62)/1.25); eat = ease((t-2.75)/.65)*(1-ease((t-4.05)/.8)); nhan.rest().play('f_sit_chair_idle_relaxed_01',6+t); nhan.lean(forward=9+15*down*(1-lift)-3*L+1.1*shake,side=1+.8*math.sin(t*1.3)); nhan.sit(nhan.where[2]+.42); foot = np.array(place(.55,.72,.86))*(1-down)+np.array(place(.50,.33,top))*down
        c_ = foot+up*.040; lap = np.array(place(.40,.66,.80)); hold_ = np.array(place(.27,.62,.835)); m = c_*(1-lift)+hold_*lift+up*.05*math.sin(math.pi*lift); m = m*(1-back)+lap*back; m = m*(1-eat)+(np.array(head(nhan,MOUTH))+b*.045-up*.012)*eat
        nhan.reach('R',m-s*.045+b*-.03,elbow=-s*.6+[0,0,-1.],hand=s*.35+b*.75+[0,0,.35-.5*(1-lift)],palm=s); m2 = np.array(place(.62,.72,.74))*(1-back)+(m+s*.09)*back; nhan.reach('L',m2+s*.0-b*.03,elbow=s*.6+[0,0,-1.]-b*.7*back,hand=-s*.35+b*.75+[0,0,.35],palm=-s); nhan.curl('R',(26,28,30,32),16+14*(1-lift)); nhan.curl('L',(26,28,30,32),16)
        to = foot*(1-ease((t-.25)/.5))+g(ken)*ease((t-.25)/.5); nhan.look(to+[0,0,-.02],.75,.6,roll=10); chew = eat*(.25+.75*max(0,math.sin((t-3.2)*9))) if t > 3.3 else 0; nhan.face(.55+.5*max(L,back)*(1-eat),.05+.30*eat*chew+.20*L,brows=.3,blink=lids(t,.9,3.9,6.1)).write(f)
        key(hers,f,location=foot.tolist()); p = np.array(ken.spot('L Finger2'))+up*.030; q_ = np.array(nhan.spot('R Finger2'))*.5+np.array(nhan.spot('R Finger1'))*.5+b*.012+up*.012; key(bread,f,location=(p*(1-taken)+q_*taken).tolist(),rotation_euler=(.1,.2+.5*eat,math.radians(face(70-40*taken))))
        # Vạc: the wind; then, at the laugh, them.
        turn = ease((t-4.75)/.8); vac.rest().play('m_idle_neutral_06',3+t).ground(vac.where[2]); vac.lean(forward=1); h = np.array(place(1.12,1.74,1.16+.006*math.sin(t*1.7))); vac.reach('L',h,elbow=s*.7-R.fw*.5+[0,0,-.8],hand=-s*.9+[0,0,.35],palm=R.fw); vac.fist('L',1.); vac.look(np.array(place(-14,30,2.6))*(1-turn)+np.array(place(-14,8,1.0))*turn,.8,.3); vac.face(.12+.45*turn,0,squint=.8-.4*turn,blink=lids(t,2.2,4.8)).write(f); h = np.array(vac.spot('L Finger2'))+R.fw*.030+s*.030; key(gun,f,location=(h+[0,0,-.40]).tolist(),rotation_euler=(0,-math.pi/2,math.radians(face(90))))
        lay(f,h+[0,0,.13],np.array(place(-.95,.12))-np.array(place(0,0)))
        for k,a in enumerate(me):
            a.rest().play(['m_sit_chair_idle_relaxed_01','m_sit_table_breathe_01','m_sit_chair_idle_relaxed_01','m_idle_neutral_06','m_idle_neutral_03'][k],[5.2,2.7,5.4,8.1,10.8][k]+t); q = laughing(t,4.6+.12*k,6.0)[1] if k < 3 else 0.; a.lean(forward=[12,4,10,3,2][k]+.7*math.sin(t*1.4+k)+1.1*q); a.sit(a.where[2]+.44) if k < 3 else a.ground(a.where[2]); a.look([g(ken),g(ken),g(nhan),place(5,60,3),place(-9,60,3)][k],.8,.2); a.face(.4,0,blink=lids(t,1.3+.3*k,4.9+.3*k)).write(f)
        k = ease(t/7); w_ = np.array(place(-.31+.14*k,-4.36+.42*k,1.56-.04*k))+sway(t,.004); camera(f,w_,place(.42,1,.97),head(ken))
    def heads(f): q = bpy.context.scene; q.frame_set(f); pose(f); return [on_screen(head(a,(0,.09,.20))) for a in me]
    pose(1); return dict(pose=pose,seconds=7,heads=heads,look=dawn_look(cam,R.az))
def sun_way(az, h): a, b = math.radians(az), math.radians(h); return (math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))

# ---- the streets ------------------------------------------------------------------------------------
LESS = ('Asphalt','Island pavements')
def carried(kind='vintage_suitcase', which='suitcase_01', tall=None):
    """Something with a handle; → an empty at its handle."""
    e = link(bpy.data.objects.new('carried',None)); q = thing(kind,(0,0,0),only=lambda n: which in n,tall=tall); q.parent = e; q.location = (0,0,-q['size'][2]-.0); return e
def walker(who, x, y, turn, gait, start, size=1., bag=None, side='R', look_at=None, pace=1.):
    a = Actor(who,(x,y,0),turn,size); a.gait, a.start, a.bag, a.side, a.pace, a.eye_ = gait, start, bag, side, pace, look_at
    if who[0] == 'd':   # what the many wear is quiet
        for o in a.skin:
            for m in o.data.materials:
                if m and 'quiet' not in m and ('body' in m.name or 'worn' in m.name): m['quiet'] = 1; t = m.node_tree; p = pick(t.nodes,'BSDF_PRINCIPLED').inputs['Base Color']; h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .55; h.inputs['Value'].default_value = .85; f = p.links[0].from_socket; t.links.new(f,h.inputs['Color']); t.links.new(h.outputs[0],p)
    far = (Vector((x,y,1))-bpy.context.scene.camera.location).length
    if far > 9:   # too far to tell: lighter to draw
        for o in a.skin:
            for m in list(o.modifiers):
                if m.type != 'ARMATURE': o.modifiers.remove(m)
            if far > 30: o.cycles.use_motion_blur = False
    return a
def walk(a, f, z=0.):
    t = f/24; a.rest().play(a.gait,a.start+t,a.pace); a.hips = a.hips-np.array([0,a.hips0,0]) if hasattr(a,'hips0') else a.hips
    if not hasattr(a,'hips0'): b = Actor.play(a.rest(),a.gait,a.start,a.pace); a.hips0 = b.hips[1]; a.rest().play(a.gait,a.start+t,a.pace); a.hips = a.hips-np.array([0,a.hips0,0])
    a.solve(); a.drop = z-a.where[2]; s = 1 if a.side == 'L' else -1
    if a.bag is not None:
        sh = a.bone(f'{a.side} UpperArm'); swing = a.bone(f'{a.side} Hand')-sh; a.reach(a.side,sh+np.array([s*.07,-.02+.12*swing[1],-.545*np.linalg.norm(a.P0[a.at_[a.side+' UpperArm']]-a.P0[a.at_[a.side+' Forearm']])/.27]),elbow=(s*.4,.9,0),hand=(s*.05,-.10,-1.),palm=(-s,0,0),world=False); a.fist(a.side,.95); a.lean(side=-s*3.5)
    if getattr(a,'back',0):   # now and then over the shoulder, back at what is left
        k = a.back*ease((t-a.when)/.45)*(1-ease((t-a.when-1.25)/.5)); a.lean(twist=30*k); h = np.array(a.spot('Head')); w = a.Q@np.array([math.sin(math.radians(82*k)),-math.cos(math.radians(82*k)),-.05]); a.look(h+w*6,.9,.35)
    elif a.eye_ is not None: a.look(a.eye_,.75,.3)
    if getattr(a,'fear',0): a.face(0,.14+.12*max(0,math.sin(t*3.1+a.start*5)),worry=.8*a.fear,brows=.35*a.fear,blink=lids(t,.4+a.start%.9,2.6+a.start%.8))
    a.write(f)
    if a.bag is not None: p = a.spot(f'{a.side} Finger2'); key(a.bag,f,location=(np.array(p)+[0,0,-.022]).tolist(),rotation_euler=(.05*math.sin(t*4+a.start),0,math.radians(a.turned+90)))
def halted(a, t, stop, z=0., long=.55, idle=None):
    """One who walks, and at `stop` begins to stand still: his steps die away, and what is left of them turns into standing."""
    w = t if t < stop else stop+long*.42*(1-math.exp(-(t-stop)/(long*.42))); on = ease((t-stop-.05)/(long+.25)); a.rest().play(a.gait,a.start+w,a.pace)
    if not hasattr(a,'hips0'): a.rest().play(a.gait,a.start,a.pace); a.hips0 = a.hips[1]; a.rest().play(a.gait,a.start+w,a.pace)
    h = a.hips-np.array([0,a.hips0,0])
    if on > 0: b = a.R.copy(); a.rest().play(idle or a.idle,3+t+a.start,1.); q = a.R.copy(); from_ = a.hips.copy(); a.R = np.stack([square(b[i]*(1-on)+q[i]*on) for i in range(len(b))]); a.hips = np.array([h[0],h[1],h[2]*(1-on)+from_[2]*on])
    else: a.hips = h
    a.solve(); a.drop = z-a.where[2]; return a.ground(z) if on > .02 else a
def wheels(o, them):
    """Cuts the wheels out of a model, each (its middle, its radius) as the model is told at rest; → [(object, radius)], to be turned about x."""
    import bmesh; body = next(c for c in o.children if c.type == 'MESH'); own = body.data; out = []; M = np.array(body.matrix_local); mid = None
    whole = np.array([v.co[:] for v in own.vertices])@M[:3,:3].T+M[:3,3]; lo, hi = whole.min(0), whole.max(0); b = bmesh.new(); b.from_mesh(own); b.verts.ensure_lookup_table(); left = set(range(len(b.verts))); parts = []
    while left:
        i = left.pop(); st, part = [i], [i]
        while st:
            for e in b.verts[st.pop()].link_edges:
                for v in e.verts:
                    if v.index in left: left.remove(v.index); st.append(v.index); part.append(v.index)
        parts.append(part)
    b.free(); shift = np.array([0,-(-.605+.486)/2,-.006]); taken = set()
    for (c,q) in them:
        c = np.array(c)+shift; mine = [i for p in parts for i in p if (lambda w: (np.hypot(w[:,1]-c[1],w[:,2]-c[2]) < q).all() and (np.abs(w[:,0]-c[0]) < .055).all())(whole[p])]; taken |= set(mine); out.append((c,q,set(mine)))
    def cut(keep, name):
        m = own.copy(); k = bmesh.new(); k.from_mesh(m); k.verts.ensure_lookup_table(); bmesh.ops.delete(k,geom=[v for v in k.verts if v.index not in keep],context='VERTS'); k.to_mesh(m); k.free(); return m
    done = []
    for c,q,mine in out:
        e = link(bpy.data.objects.new('wheel',None)); e.parent = o; e.location = c; w = link(bpy.data.objects.new('wheel',cut(mine,'wheel'))); w.parent = e; w.matrix_local = Matrix.Translation(-c)@body.matrix_local; done.append((e,q)); print('WHEEL',len(mine))
    body.data = cut(set(range(len(own.vertices)))-taken,'body'); return done
def apart(P, chair, seconds, room=.62):
    """Moves those who would walk through one another aside before they set out; the first three stay where they were put."""
    def way(a): b = Actor.play(a.rest(),a.gait,0,a.pace); h = b.hips[1]; Actor.play(a.rest(),a.gait,seconds,a.pace); return a.Q@np.array([0,a.hips[1]-h,0])*a.size/seconds
    fast = [way(a)[:2] for a in P]; push, at_ = chair; v = way(push)[:2]; T = np.linspace(0,seconds,25)[:,None]
    for _ in range(60):
        moved = 0
        for i,a in enumerate(P):
            d = a.where[:2]+fast[i]*T-(np.array(at_)+[0,.35]+v*T); k = int(np.argmin(np.hypot(d[:,0],d[:,1]*.55))); lack = .92-abs(d[k,0])
            if i > 2 and np.hypot(d[k,0],d[k,1]*.55) < .85 and lack > 0: a.where[0] += (1 if d[k,0] > 0 else -1)*lack*.6; moved += 1
            for j in range(i):
                d = a.where[:2]+fast[i]*T-P[j].where[:2]-fast[j]*T; l = np.hypot(*d.T); k = int(np.argmin(l))
                if l[k] < room:
                    s = (1 if d[k,0] > 0 else -1)*(room-l[k]+.02)*.6; moved += 1
                    if i > 2: a.where[0] += s*(1 if j <= 2 else .5)
                    if j > 2: P[j].where[0] -= s*.5
        if not moved: break
    print('APART',_,moved)
def blown(n, lo, hi, wind, seed=3, size=(.21,.297), img=None):
    """Sheets of paper in the wind, turning over; → to be moved picture by picture."""
    r = random.Random(seed); out = []
    for i in range(n): o = paper(f'blown {i}',img or flat(f'blown {i}',(ink(sheet(350,495,seed=i+seed),[' '.join(''.join(r.choice('0123456789') for _ in range(4)) for _ in range(2)) for _ in range(10)],18,(60,70),r) if i < 6 else sheet(200,283,False,seed=i))),(0,0,0),size,0,.05,seed=i); o['p'] = [r.uniform(a,b) for a,b in zip(lo,hi)]; o['w'] = [w*r.uniform(.6,1.3) for w in wind]; o['s'] = [r.uniform(-4,4) for _ in range(3)]; o['a'] = [r.uniform(0,6.28) for _ in range(3)]; out.append(o)
    def move(f):
        t = f/24
        for o in out: p, w, s, a = o['p'], o['w'], o['s'], o['a']; key(o,f,location=[p[0]+w[0]*t+.12*math.sin(t*2.1+a[0]),p[1]+w[1]*t,max(.03,p[2]+w[2]*t+.10*math.sin(t*3.1+a[1]))],rotation_euler=[a[k]+s[k]*t for k in range(3)])
    return move
def litter(n, x0, x1, y0, y1, seed=5, z=.004):
    r = random.Random(seed); imgs = [flat(f'litter {i}',ink(sheet(350,495,i%2 == 0,(.80,.77,.69),seed=i+60),[''.join(r.choice('0123456789') for _ in range(5)) for _ in range(9)],18,(60,70),r)) for i in range(4)]
    for i in range(n): paper(f'litter {i}',r.choice(imgs),(r.uniform(x0,x1),r.uniform(y0,y1),z),turn=r.uniform(0,360),curl=r.uniform(.01,.05),seed=i)
@shot
def don(players=1):
    """Dusk, the whole city going: columns of cars with their lamps lit, and between them on foot those who had none."""
    cam = eye((51.0,-33.5,1.02),(48.2,0,1.75),32,stop=2.8); city(night=.85,wet=.5,less=LESS); ground(wet=.55); sky('industrial_sunset_puresky',sun=97,bright=.55); sun(97,5.5,3.6,(1.,.50,.22),1.6)
    r = random.Random(8); coats = [(.35,.02,.02),(.42,.42,.40),(.015,.02,.035),(.03,.08,.13),(.25,.23,.18),(.03,.05,.035),(.55,.53,.48)]; cars = []
    for lane,x in enumerate((35.7,39.0,42.4,45.7)):
        y = -26.+lane*2.7-(7 if lane == 3 else 0)
        while y < 120: n, k = r.choice([('sedan','newyork'),('hatch','kit'),('suv','newyork'),('mpv','newyork'),('taxi','newyork'),('van','newyork'),('sedan','newyork'),('grand','rare'),('saloon','rare')]) if not (lane == 0 and y > -5 and len(cars)%5 == 2) else ('bus','newyork'); c = Car(n,(x+r.uniform(-.25,.25),y,0),r.uniform(-2.5,2.5),r.choice(coats) if n != 'taxi' else (1.,.50,.03),k,1.,beams=(90 if y < 25 else 0)); cars.append((c,.35+.25*r.random(),r.random())); y += c.size[2]+r.uniform(1.5,2.9)
    c = Car('police','newyork' and (55.4,-8,0),14,(.5,.5,.5),'newyork',1.); blue = lamp((55.2,-8.2,1.75),0,.08,(.05,.16,1.),kind='POINT'); red = lamp((55.9,-8.0,1.75),0,.08,(1.,.03,.02),kind='POINT')
    case = lambda k: carried(which=('suitcase_01','suitcase_02')[k%2]); P = []
    # Near: a man with two cases and his wife; an old one pushed in a chair; then the many.
    P += [walker('e5',49.45,-27.9,4,'m_walk_fast_01',.1,1.,case(0),'L'),walker('e4',48.65,-27.1,-3,'f_walk_fast_01',.45,.95),walker('e7',52.75,-28.4,-6,'f_walk_fast_01',.62,.97,case(1),'R'),walker('e2',50.10,-24.2,1,'f_walk_fast_01',.2,.97),walker('d08',47.7,-15.5,-1,'m_run_slow_01',.1,1.),walker('d09',53.5,-14.,3,'f_run_slow_01',.4,.95),walker('e3',51.95,-24.6,-3,'m_walk_fast_01',.8,1.,case(2),'L')]
    chair = thing('wheelchair_01',(51.0,-20.8,0),0); spin = wheels(chair,[((-.36,.148,.343),.35),((.36,.148,.343),.35),((-.28,-.507,.109),.104),((.28,-.507,.109),.104)]); old = Actor('e1',(51.0,-20.85,0),0,.96); push = walker('e6',51.0,-19.95,0,'f_walk_neutral',.2,.97)
    # What his feet rest on, his hat, and a blanket somebody laid over his knees.
    steel = metal('rests',(.42,.42,.43,1),.35); black = hard('plates',(.02,.02,.02,1),.6); own_ = []
    for x in (-.13,.13): own_ += [box('plate',(.15,.20,.014),(x,-.66,.135),black,bevel=.004),tube('post',[(x*1.45,-.36,.46),(x*1.45,-.50,.34),(x*1.3,-.62,.15)],.010,steel)]
    n, m = 17,14; prof = np.array([(-.02,.67),(-.14,.685),(-.28,.69),(-.42,.685),(-.52,.655),(-.575,.58),(-.60,.48),(-.615,.38),(-.62,.29)]); V, T = [], []
    for j in range(m):
        u = j/(m-1)*(len(prof)-1); i = min(int(u),len(prof)-2); y_, h_ = prof[i]+(prof[i+1]-prof[i])*(u-i)
        for k in range(n): q = (k/(n-1)-.5)*2; side = max(0,abs(q)-.62)/.38; V.append((.235*min(1,abs(q)/.80)*(1 if q > 0 else -1)*(1+.05*math.sin(j*1.3+q*3)),y_-.012*math.cos(q*9+j*.4),h_-.035*math.cos(min(1,abs(q)*1.1)*math.pi)*(-.25)-.20*side**1.3+.010*math.sin(q*13+j)))
    for j in range(m-1):
        for k in range(n-1): a_, b_ = j*n+k, (j+1)*n+k; T += [(a_,b_,b_+1),(a_,b_+1,a_+1)]
    rug = mesh('blanket',np.array(V),T,mat=stuff('blanket','rough_linen',.35,(.20,.055,.035,1),bump=.0015,keep=.35)); rug.data.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); q = rug.modifiers.new('t','SOLIDIFY'); q.thickness = .010; q = rug.modifiers.new('s','SUBSURF'); q.levels = q.render_levels = 1; own_.append(rug); f_ = lamp((-1.0,-2.6,1.75),15,.9,(1.,.80,.62),to=(0,-.2,1.15)); f_.visible_glossy = False; own_.append(f_)
    for o in own_: o.parent = chair
    hat = thing('fishermans_hat',(0,0,0),size=.98)
    who = ['d14','d03','d16','d13','d10','d15','d12','d13','d12','d15','d16','d17','d18','d17','d06','d02','d01','d10','d05','d11']; k = 0; y = -23.
    while y < 60:
        for x in r.sample([47.6,48.5,49.4,50.4,51.6,52.6,53.6,54.4,58.6,59.6],3 if y < 15 else 4):
            if y < -20 and 49.9 < x < 52.2: continue
            w = who[(k+k//20)%20]; man = w in ('d00','d02','d04','d06','d08','d10','d12','d14','d16','d18'); g = r.choice(['m_walk_neutral','m_walk_fast_01','m_walk_fast_02','m_walk_fast_01','m_run_slow_01']) if man else r.choice(['f_walk_neutral','f_walk_fast_01','f_walk_fast_02','f_walk_fast_03','f_run_slow_01']); P.append(walker(w,x+r.uniform(-.3,.3),y+r.uniform(-.9,.9),r.uniform(-7,7),g,r.uniform(0,2),r.uniform(.94,1.03)*(1 if man else .95),case(k) if r.random() < .45 and y < 25 else None,r.choice('LR'))); P[-1].kerb = x > 57.5; k += 1
        y += 1.9 if y < 15 else 3.2
    apart(P,[push,(51.0,-20.8)],6); r2 = random.Random(3)
    for i,a in enumerate(P): a.fear = r2.uniform(.6,1.)
    for i,w_ in ((1,1.1),(6,2.9),(2,3.4),(9,1.9),(12,.6),(15,3.2)): P[i].back, P[i].when = (1 if i%2 else -1), w_
    mum = P[3]; kid = walker('e0',mum.where[0]-.47,mum.where[1]+.05,1,'f_walk_fast_01',.62,.80); go_ = lambda a: abs(Actor.play(a.rest(),a.gait,4.,1.).hips[1]-Actor.play(a.rest(),a.gait,0.,1.).hips[1])*a.size; kid.pace = go_(mum)/go_(kid); kid.fear = .9; print('KID',round(kid.pace,2),kid.eyes)
    litter(46,46,58,-31,20); fly = blown(12,(44,-21,.2),(56,-2,2.4),(-1.0,-1.6,.10)); thing('rubber_duck_toy',(50.32,-31.35,.0),205,.55); thing('vintage_suitcase',(53.7,-30.2,.0),70,only=lambda n: 'suitcase_01' in n,tilt=(0,0)); thing('cardboard_box_01',(54.4,-29.4,0),20)
    lamp((49.5,-35.5,3.2),70,3.0,(.62,.76,1.),to=(49.6,-26,1.2)).visible_glossy = False   # a little sky on those near, but not in their eyes
    if FOG: haze(FOG)
    def pose(f):
        t = f/24
        for c,v,q in cars: c.drive(f,v*max(0,t*.8-q))
        for a in P: walk(a,f,.15 if getattr(a,'kerb',0) else 0.)
        walk(kid,f); up = np.array([0,0,1.]); sh, sk = np.array(mum.spot('R UpperArm')), np.array(kid.spot('L UpperArm')); m_ = (sh*.45+sk*.55)*[1,1,0]+up*(kid.eyes[2]*kid.size*.67+.015*math.sin(t*9))+np.array([0,-.10,0]); mum.reach('R',m_+up*.075+[.02,.02,0],elbow=(-.5,.8,-.2),hand=(-.25,-.25,-1.),palm=(-.9,0,.1)); mum.curl('R',(38,40,42,44),26); mum.look(np.array(kid.spot('Head'))*(1-ease((t-2.2)/.5)*.999)+np.array([50.5,-60,1.5])*ease((t-2.2)/.5),.6,.4); mum.write(f); kid.reach('L',m_-up*.045+[0,.01,0],elbow=(.6,.6,-.6),hand=(.25,-.15,1.),palm=(.9,.2,0)); kid.curl('L',(34,36,38,40),20); kid.look((50.7,-36,1.5+.3*math.sin(t*1.3)),.8,.4); kid.write(f)
        walk(push,f); go = -push.hips[1]*push.size; [key(o,f,rotation_euler=(go/q,0,0)) for o,q in spin]; key(chair,f,location=(51.0,-20.8-go,0)); old.where = np.array([51.0,-20.90-go,0]); old.rest().play('m_sit_chair_idle_relaxed_01',5.2+t); old.sit(.53); old.lean(forward=8); [old.reach(q,(51.0+x*.10,-20.8-go-.30,.735),elbow=(x*.9,.5,-.5),hand=(-x*.75,-.6,-.05),palm=(0,0,-1.)) for q,x in (('L',1),('R',-1))]; [old.curl(q,(20,24,28,30),12) for q in 'LR']; w_ = ease((t-1.2)/.9); old.look((50.6-2.6*w_,-20.8-go-4,1.10),.85,level=-1.); old.face(0,.05,worry=.7,blink=lids(t,.8,3.3)).write(f); k = old.at_['Head']; D_ = old.Q@old.R[k]@old.R0[k].T; hat.rotation_mode = 'QUATERNION'; key(hat,f,location=np.array(old.spot('Head',np.array(old.eyes)-old.P0[k]+np.array([0,.078,.036]))).tolist(),rotation_quaternion=Matrix(D_.tolist()).to_quaternion())
        [push.reach(q,(51.0+x*.275,-20.8-go+.50,1.115),elbow=(x*.5,.6,-.8),hand=(0,-1.,-.12),palm=(0,.1,-1.)) for q,x in (('L',1),('R',-1))]; push.fist('L',.8); push.fist('R',.8); push.write(f); fly(f)
        for l,p in ((blue,0.),(red,.5)): key(l.data,f,energy=(330. if l is blue else 520.) if (t*2.2+p)%1 < .34 else 8.)
        k = ease(t/6); camera(f,np.array([51.0-.15*k,-33.5+.5*k,1.02+.10*k])+sway(t,.012),(48.4,0,1.75),(49.4,-28.,1.3))
    return dict(pose=pose,seconds=6,look=dict(ev=.08,fog=95,most=.76,contrast=1.3,air=(.27,.19,.16),glow=(1.7,.70,.26),to=(.60,.40),wide=.40,start=9,skyfog=.45,bloom=.2,hot=1.4))
FOG = 0.
def haze(thick, lo=(20,-60,-.2), hi=(75,90,14), color=(1,1,1), ahead=.55):
    """Air that beams of light are seen in."""
    m = bpy.data.materials.new('haze'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o, v = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value = thick; v.inputs['Anisotropy'].default_value = ahead; v.inputs['Color'].default_value = (*color,1); t.links.new(v.outputs[0],o.inputs['Volume']); a, b = np.array(lo), np.array(hi); q = box('haze',tuple(b-a),((a[0]+b[0])/2,(a[1]+b[1])/2,a[2]),m,bevel=0); c = bpy.context.scene.cycles; c.volume_bounces = 0; return q

DOOR = (61.0,-28.)
def doorway(Y, z=.15, X=DOOR[0], number='27', notice=True, tint=(.070,.200,.160,1), ajar=0., light=True):
    """A house door in its frame of stone, looking to -x; → its leaf, that swings about its hinge."""
    stone = stuff('surround','large_sandstone_blocks_01',1.6,(.36,.31,.25,1),bump=.006,stain=.4); wood = stuff('door','dark_wood',1.1,tint,bump=.003,keep=.12,coat=.25,stain=.45); brass = metal('brass',(.62,.42,.16,1),.32)
    for q in wood.node_tree.nodes:
        if q.type == 'MAPPING': q.inputs['Rotation'].default_value = (math.pi/2,0,0)   # its grain runs upright
    for y in (-.78,.78): box('post',(.30,.26,2.62),(X+.10,Y+y,z),stone,bevel=.02)
    box('head',(.42,2.0,.32),(X+.10,Y,z+2.62),stone,bevel=.025); box('step',(.75,1.75,.16),(X-.24,Y,z),stone,bevel=.02); had = set(bpy.context.scene.objects)
    box('leaf',(.07,1.30,2.44),(X+.13,Y,z+.17),wood,bevel=.006)
    for a,b,c,d in ((-.31,.40,.46,.72),(.31,.40,.46,.72),(-.31,1.22,.46,1.05),(.31,1.22,.46,1.05)): box('panel',(.035,c,d),(X+.095,Y+a,z+.17+b-.18),wood,bevel=.014)
    lathe('knob',[(0,0),(.02,0),(.014,.02),(.012,.035),(.030,.052),(.032,.068),(.018,.082),(0,.084)],(X+.092,Y+.50,z+1.16),brass,32,turn=(0,-math.pi/2,0)); box('slot',(.012,.26,.06),(X+.088,Y,z+1.05),brass); text(number,(X+.088,Y+.0,z+1.93),.13,brass,turn=(math.pi/2,0,-math.pi/2),deep=.004)
    if notice: img = ink(sheet(420,594,False,(.86,.82,.72),seed=2),['72 h'],112,(36,150),random.Random(2),(.45,.03,.02),9.); o = paper('notice',flat('notice',img),(X+.074,Y-.30,z+1.62),(.21,.297),0,.004,tilt=(math.pi/2,0)); o.rotation_euler = (math.pi/2,0,-math.pi/2)
    leaf = link(bpy.data.objects.new('hinge',None)); leaf.location = (X+.13,Y-.65,z)
    for o in set(bpy.context.scene.objects)-had-{leaf}: o.location = Vector(o.location)-leaf.location; o.parent = leaf
    leaf.rotation_euler = (0,0,math.radians(-ajar))
    if light: lathe('light',[(0,0),(.09,.0),(.11,.10),(.10,.16),(0,.18)],(X-.02,Y,z+2.95-.30),glowing('porch',(1.,.62,.30),2.2),32); lamp((X-.12,Y,z+2.55),7,.12,(1.,.66,.36),to=(X-.3,Y,0))
    return leaf
def doorstep(where, to, lens, stop=2.8):
    """The house at 27, the street left as it was, and he who goes last before it; → all of it by name."""
    X, Y = DOOR; cam = eye(where,to,lens,stop=stop); city(night=.03,wet=.15,less=LESS); ground(wet=.25); sky('qwantani_sunrise_puresky',sun=106,bright=.7); sun(106,11,8.5,(1.,.62,.34),1.0); lamp((57.2,Y-2.6,2.6),26,1.6,(.62,.74,1.),to=(X-.6,Y,1.2)); z = .15
    lamp((58.0,Y+8.5,3.3),900,.5,(1.,.60,.32),to=(X-.6,Y-.2,1.2))   # what of the sun comes down the street to him
    box('front',(.9,7.0,4.6),(X+.62,Y+.6,z),stuff('render','plastered_wall_03',2.4,(.42,.36,.28,1),bump=.006,stain=.5),bevel=0); doorway(Y,z)
    # What was left at the doors and on the pavement.
    thing('vintage_suitcase',(X-.10,Y+2.05,z),78,only=lambda n: 'suitcase_02' in n); thing('rubber_duck_toy',(X-.62,Y+1.62,z),250,.6); thing('potted_plant_02',(X-.05,Y-1.35,z),0,tall=.85); thing('potted_plant_02',(X-.05,Y+1.36,z),215,tall=.66); thing('cardboard_box_01',(X-.9,Y+4.6,z),30); thing('trashbag',(X-.1,Y+5.4,z),30); thing('plastic_monobloc_chair_01',(X-.3,Y+3.6,z+.27),-60,tilt=(math.pi/2*.98,0)); litter(26,57.7,60.8,Y-1.5,Y+16,z=.153); litter(20,50,57,Y,Y+30)
    Car('hatch',(56.1,Y+9.5,0),183,(.10,.16,.20),'kit',0.,dirt=.6); Car('sedan',(56.2,Y+17,0),178,(.30,.27,.22),'newyork',0.,dirt=.6)
    v = Actor('toi0-q',(X-.86,Y-.05,z),90,1.); on_back = tuple((Matrix.Rotation(math.radians(4),3,'Y')@Euler((math.radians(8),math.radians(-118),math.radians(90))).to_matrix()).to_euler())   # flat on his back, not through his belt
    gun = thing('bolt_action_rifle_7_62',(0,0,0),only=lambda n: 'bullet' not in n and 'wrap' not in n); fly = blown(5,(56.5,Y+1.2,.3),(60,Y+9,1.3),(-.3,-.9,.02),seed=9); white = hard('chalk',(.80,.79,.74,1),.95); cord = hard('cord',(.20,.15,.09,1),.9)
    stick = link(bpy.data.objects.new('stick',None)); o = lathe('stick',[(0,0),(.0050,0),(.0056,.003),(.0056,.062),(.004,.065),(0,.065)],(0,0,-.065),white,20); o.parent = stick; o = tube('cord',[(0,0,-.012),(.003,.001,.05),(-.002,0,.10),(0,0,.150)],.0011,cord); o.parent = stick
    def hang(f, t):   # the chalk on its cord, at his left side, swinging a little with him
        h = v.world(v.P[v.at_['Pelvis']]+v.R[v.at_['Pelvis']]@v.R0[v.at_['Pelvis']].T@np.array([-.222,-.030,.035])); key(stick,f,location=(h-[0,0,.150]).tolist(),rotation_euler=(.05*math.sin(t*3.1),.07*math.sin(t*2.6+1),0))
    def sling(f, off=(.02,.17,.02)): s = np.array(v.spot('Spine2',off)); key(gun,f,location=(s-[.045,0,0]).tolist(),rotation_euler=on_back)
    look = lambda: (bpy.context.scene.frame_set(1),bpy.context.view_layer.update(),dict(ev=.3,fog=130,most=.8,air=(.40,.33,.28),glow=(1.5,.78,.36),to=on_screen(Vector(cam.location)+Vector(sun_way(106,11))*500),wide=.5,start=8,skyfog=.3,bloom=.18))[2]
    return SimpleNamespace(**locals())
def knuckle(v, side, at_, elbow, much=1., turned_=1.):
    """A fist whose knuckles touch a point of the door, his fingers towards it."""
    mid = lambda: (np.array(v.spot(f'{side} Finger11'))+np.array(v.spot(f'{side} Finger21')))/2; off = np.array([.105,0,.012])*turned_+(mid()-np.array(v.spot(f'{side} Hand')))*(1-turned_)
    v.reach(side,np.array(at_)-off,elbow=elbow,hand=(1.,0,.30),palm=(.2,.55,-.8),much=turned_); v.fist(side,.92*much); p = mid(); v.reach(side,np.array(v.spot(f'{side} Hand'))+(np.array(at_)-p),elbow=elbow,hand=(1.,0,.30),palm=(.2,.55,-.8),much=turned_); v.fist(side,.92*much)
@shot
def cua(players=1):
    """The city empty: one who goes last, knocking at a door, to hear whether anyone is left. Three knocks, slowly."""
    X, Y = DOOR; D = doorstep((58.65,Y-3.1,1.50),(60.45,Y+1.5,1.42),32); v, z = D.v, D.z+.16; v.where = np.array([X-.42,Y-.05,z]); hits = (2.3,3.1,3.9)   # on the step: from the pavement his arm is a foot too short
    def pose(f):
        t = f/24; v.rest().play('m_idle_neutral_06',6+t); v.ground(z); up = ease((t-1.25)/.75)*(1-ease((t-4.55)/.9)); on = max(math.exp(-((t-h)/.075)**2) for h in hits); lean_ = ease((t-4.6)/1.2)
        v.lean(forward=2+3.5*up+1.2*on+5*lean_,twist=-10*up); v.look((X+.1,Y-.06+.30*lean_,z+1.62-.10*ease((t-.3)/.8)*(1-up)-.06*lean_),.85,.3,roll=9*lean_); k = 1-on; ready = np.array([X+.092-.110*k,Y+.10,z+1.46+.020*k])
        v.curl('R',(20,22,24,26),10); low = (np.array(v.spot('R Finger11'))+np.array(v.spot('R Finger21')))/2
        if up > 0: far = 1-up; knuckle(v,'R',ready*(1-far)+low*far+[-.06*math.sin(math.pi*far),0,0],np.array([-.35,-.8,-.75])*up+np.array([-1.,-.5,.2])*(1-up),.66*up,min(1.,up*2.))
        v.write(f); D.fly(f); D.sling(f); D.hang(f,t); k = ease(t/6); camera(f,np.array([58.60+.12*k,Y-3.2+.35*k,1.50])+sway(t,.006,3.),(60.45,Y+1.5,1.40),v.spot('Head'))
    pose(1); return dict(pose=pose,seconds=6,look=D.look())

@shot
def toi(players=1):
    """Night, rain just gone: lamps across the road, men walking out of the light; and the one they wait for."""
    cam = eye((47.6,-41.5,.92),(46.4,0,1.55),35,stop=2.5); city(night=.30,wet=.9,less=LESS,dark=.8); ground(wet=1.); sky('qwantani_night_puresky',bright=.012,tint=(.55,.72,1.2)); haze(.0065,(24,-48,-.2),(70,45,16),(.80,.90,1.))
    for x,y,t,n,k in ((41.6,-14.5,12,'suv','newyork'),(46.4,-12.0,-3,'van','newyork'),(51.6,-14.8,-14,'g','rare')): Car(n,(x,y,0),t,(.008,.008,.010),k,2.2,beams=2600,dirt=.2)
    car = Car('sedan',(49.9,-35.4,0),201,(.012,.016,.024),'newyork',1.6,dirt=.15); men = []
    guns = []
    for i,(x,y,w,s,p,st) in enumerate(((42.6,-21.2,'v0',.0,.94,3.75),(44.6,-23.4,'v2',.35,1.06,3.35),(46.15,-20.4,'v0',.7,1.0,3.05),(48.9,-22.8,'v0',.2,.90,3.60),(50.7,-19.2,'v2',.9,1.10,3.90))):
        a = walker(w,x,y,[3,-2,0,-4,5][i],['m_walk_slow_01','m_walk_neutral','m_walk_slow_01','m_walk_slow_01','m_walk_neutral'][i],s*1.5,[1.03,1.,1.05,.98,1.02][i],pace=p*[1.,.80,1.,1.,.78][i]); a.stop, a.idle = st, ['m_idle_neutral_06','m_idle_waiting_01','m_idle_neutral_03','m_idle_neutral_06','m_idle_breathe_02'][i]; men.append(a); guns.append(thing('bolt_action_rifle_7_62',(0,0,0),.0,.92,only=lambda n: 'bullet' not in n and 'wrap' not in n))
    v = Actor('toi0-q',(47.35,-37.6,0),188,1.); g0 = thing('bolt_action_rifle_7_62',(0,0,0),only=lambda n: 'bullet' not in n and 'wrap' not in n); lamp((49.0,-37.9,.75),9,.25,(1.,.05,.03),to=(47.4,-37.6,1.0)); lamp((44.5,-41,3.6),22,1.2,(.38,.55,1.),to=(47.4,-37.6,1.1)); lamp((45.2,-31.5,1.9),26,.35,(.86,.94,1.),to=(47.4,-37.6,1.2),spread=40,air=0.); litter(18,43,51,-38,-14)
    puff = steam((0,0,0),.30,.11,.32,(.80,.90,1.),seed=2.,speed=1.6); flash = lamp((0,0,0),0.,.05,(1.,.80,.50),kind='POINT')
    def hold(a, g, f, low=True, aim=0.):
        m = np.array(a.bone('Spine2')); c = m+np.array([-.02,-.27,-.20+.24*aim]); d = np.array([.80,-.35,-.42])*(1-aim)+np.array([.08,-1.,-.10])*aim if low else np.array([.25,-.9,.0]); d = d/np.linalg.norm(d); a.reach('R',c-d*.13,elbow=(-.8,.5,-.6),hand=d*.6+[0,-.4,-.2],palm=(.6,.4,.4),world=False); a.reach('L',c+d*.24,elbow=(.8,.1,-.8),hand=d*.4+[-.5,-.3,.3],palm=(0,.3,1),world=False); a.fist('R',.7); a.fist('L',.6); w = a.Q@d; q = Matrix(np.stack([-w,np.cross([0,0,1.],-w)/np.linalg.norm(np.cross([0,0,1.],w)),np.cross(-w,np.cross([0,0,1.],-w)/np.linalg.norm(np.cross([0,0,1.],w)))],1).tolist()).to_quaternion(); g.rotation_mode = 'QUATERNION'; key(g,f,location=(np.array(a.world(c))+[0,0,-.10]).tolist(),rotation_quaternion=q); return np.array(a.world(c)), w
    def pose(f):
        t = f/24
        lift = ease((t-3.95)/.40)*(1-ease((t-4.65)/.4)); aim_ = ease((t-4.25)/.50)
        for i,(a,g) in enumerate(zip(men,guns)):
            halted(a,t,a.stop); a.look((47.35,-37.6,1.0),[.5,.7,.95,.6,.8][i],.3); a.lean(forward=[2,1,0,3,1][i]+(4*aim_ if i == 3 else 0),side=.8*math.sin(t*1.1+i)); c, w = hold(a,g,f,aim=aim_ if i == 3 else 0.)
            if i == 2 and lift > 0: h_ = np.array(a.spot('L Hand')); a.reach('L',h_*(1-lift)+(np.array(a.spot('L UpperArm'))+a.Q@np.array([.24,-.16,.12]))*lift,elbow=a.Q@np.array([.6,.1,-.9]),hand=a.Q@np.array([.15,-.1,1.]),palm=a.Q@np.array([0,-1.,0])); a.curl('L',(4,4,6,8),4)
            if i == 3: tip_ = c+w*.72; key(flash,f,location=tip_.tolist()); key(flash.data,f,energy=1100. if f >= 118 else 0.)
            a.write(f)
        inn = .5+.5*math.sin(2*math.pi*(t-.35)/1.9); v.rest().play('m_crouch_idle',1+t); v.ground(0); v.lean(forward=7-4.0*inn+3*ease((t-3.9)/.3)); turn_ = there(t,1.3,1.75,2.7,3.1); v.look(np.array([46.6,-10,1.5])*(1-turn_)+np.array([42.2,-22,1.4])*turn_,.85,.25); hold(v,g0,f,False); e_ = np.array(v.eyes)-v.P0[v.at_['Head']]; key(puff,f,location=(np.array(v.spot('Head',e_+[0,-.09,-.09]))).tolist(),scale=(1,1,.35+.9*(1-inn))); v.write(f)
        k = ease(t/5); camera(f,np.array([47.6-.25*k,-41.5+.5*k,.92])+sway(t,.012,5.),(46.6,0,1.62),v.spot('Head'))
    return dict(pose=pose,seconds=5,look=dict(steady=1,ev=.1,bloom=.26,hot=1.6,vignette=.38,contrast=1.28,cool=(.82,1.0,1.20)))
