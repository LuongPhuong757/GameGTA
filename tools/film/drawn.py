"""What is written and drawn by hand in the scenes at the end of a chapter: a child's drawings, notes, the firm's sign.
usage: a python with PIL and numpy, tools/film/drawn.py OUT_DIR PatrickHand-Regular.ttf (SIL Open Font License)"""
import sys, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = sys.argv[1]; F = '/System/Library/Fonts/'; HAND = sys.argv[2]; BOLD = F+'Supplemental/Arial Bold.ttf'
grain = lambda h, w, s: np.random.default_rng(s).random((h,w))
class Sheet:
    def __init__(self, w, h, tint=(240,234,218), seed=1):
        self.w, self.h = w, h; self.r = random.Random(seed); self.a = np.ones((h,w,3),'f4')*np.array(tint,'f4')*(1+.02*(grain(h,w,seed)[...,None]-.5)); self.tooth = np.asarray(Image.fromarray((grain(h,w,seed+9)*255).astype('u1')).filter(ImageFilter.GaussianBlur(1.1)),'f4'); t = self.tooth; self.tooth = (t-t.min())/(t.max()-t.min())
    def lay(self, mask, color, much=.95, wax=.55):  # a crayon catches on the paper's tooth
        m = np.asarray(mask.filter(ImageFilter.GaussianBlur(.8)),'f4')/255; k = np.clip((m*1.25-self.tooth*wax),0,1)*much; self.a = self.a*(1-k[...,None])+self.a/255*np.array(color,'f4')*k[...,None]
    def line(self, pts, color, wide=9, shake=2.2, close=False):
        m = Image.new('L',(self.w,self.h)); d = ImageDraw.Draw(m); P = list(pts)+([pts[0]] if close else []); r = self.r
        for (x0,y0),(x1,y1) in zip(P,P[1:]):
            n = max(2,int(math.hypot(x1-x0,y1-y0)/max(1.,wide*.22))); b = [r.uniform(-shake,shake)*2 for _ in range(2)]
            for i in range(n+1): t = i/n; s = math.sin(math.pi*t); x, y = x0+(x1-x0)*t+b[0]*s+r.uniform(-.7,.7), y0+(y1-y0)*t+b[1]*s+r.uniform(-.7,.7); q = wide*r.uniform(.42,.56); d.ellipse((x-q,y-q,x+q,y+q),fill=255)
        self.lay(m,color); return self
    def ring(self, x, y, rx, ry, color, wide=9): n = 26; o = self.r.uniform(0,6); return self.line([(x+rx*math.cos(o+a*2*math.pi/n)*self.r.uniform(.96,1.04),y+ry*math.sin(o+a*2*math.pi/n)*self.r.uniform(.96,1.04)) for a in range(n+2)],color,wide,.6)
    def fill(self, poly, color, step=11, wide=9, slope=.5):  # scribbled in, to and fro
        m = Image.new('L',(self.w,self.h)); ImageDraw.Draw(m).polygon(poly,fill=255); inside = np.asarray(m); xs, ys = zip(*poly); P = []; k = 0
        for c in np.arange(min(ys)-(max(xs)-min(xs))*slope,max(ys),step):
            q = [(x,c+(x-min(xs))*slope) for x in np.arange(min(xs),max(xs),4)]; q = [p for p in q if 0 <= int(p[1]) < self.h and 0 <= int(p[0]) < self.w and inside[int(p[1]),int(p[0])]]
            if len(q) > 1: P += [q[0],q[-1]] if k%2 else [q[-1],q[0]]; k += 1
        return self.line(P,color,wide,1.5) if len(P) > 1 else self
    def write(self, text, x, y, size, color, font=HAND, wax=.45, mid=True, turn=0):
        m = Image.new('L',(self.w,self.h)); ImageDraw.Draw(m).text((x,y),text,255,ImageFont.truetype(font,size),'mm' if mid else 'lm'); m = m.rotate(turn,center=(x,y)) if turn else m; self.lay(m,color,.95,wax); return self
    def save(self, name): Image.fromarray(np.clip(self.a,0,255).astype('u1')).save(f'{OUT}/{name}.png'); print(name)
SKIN = (224,150,110)
def person(s, x, foot, tall, color, dress=False, hair=(40,30,28), cap=False):
    r = tall*.15; top = foot-tall; s.fill([(x+r*math.cos(a),top+r+r*math.sin(a)) for a in np.linspace(0,6.28,20)],(243,196,160),7,9); s.ring(x,top+r,r,r*1.05,(60,45,40),7); neck = top+2.1*r; hip = foot-tall*.36; w = tall*.13
    body = [(x-w*.8,neck),(x+w*.8,neck),(x+w*(2 if dress else 1),hip),(x-w*(2 if dress else 1),hip)]; s.fill(body,color,10,9); s.line(body,color,8,close=True)
    for k in (-1,1): s.line([(x+k*w*.6,hip),(x+k*w*.75,foot)],(60,50,70),9); s.line([(x+k*w*.75,foot),(x+k*w*1.35,foot)],(60,50,70),9)
    for k in (-1,1): s.line([(x+k*r*.38,top+r*.85),(x+k*r*.40,top+r*.95)],(30,25,25),8)
    s.line([(x-r*.45,top+r*1.35),(x-r*.1,top+r*1.58),(x+r*.25,top+r*1.52),(x+r*.48,top+r*1.28)],(200,50,45),6)
    if cap: s.fill([(x-r*1.1,top+r*.55),(x-r*.7,top-r*.15),(x+r*.7,top-r*.15),(x+r*1.1,top+r*.55)],color,8,9)
    else:
        for a in np.linspace(math.pi*1.02,math.pi*1.98,13): s.line([(x+r*math.cos(a),top+r+r*math.sin(a)),(x+r*1.22*math.cos(a),top+r+r*1.22*math.sin(a)+(r*.9 if dress and abs(math.cos(a)) > .8 else 0))],hair,8)
    return (x-w*2.4,neck+tall*.20),(x+w*2.4,neck+tall*.20),(x,neck+tall*.05)
def family(name, four):
    s = Sheet(1000,720,seed=4 if four else 3); G, B, R, Y = (70,120,70), (55,95,175), (205,60,60), (235,175,40)
    s.fill([(20,628),(980,628),(980,690),(20,690)],(90,160,80),12,11,.05)
    for k in range(9): a = k/8*math.pi/2; s.line([(20+118*math.cos(a),20+118*math.sin(a)),(20+178*math.cos(a),20+178*math.sin(a))],(245,170,40),10)
    s.fill([(0,0),(110,0),(96,56),(56,96),(0,110)],(250,195,50),10,11)
    if not four: s.line([(660,630),(660,390),(930,390),(930,630)],(150,90,60),10); s.line([(625,395),(795,255),(965,395)],(200,70,50),12); s.fill([(660,385),(795,270),(930,385)],(210,85,60),13,11); s.line([(765,630),(765,490),(835,490),(835,630)],(110,70,50),10); s.line([(860,450),(910,450),(910,500),(860,500)],(70,110,170),8,close=True)
    P = [(190,410,B,False,'BỐ'),(450,375,R,True,'MẸ'),(325,235,Y,False,'EM')]+([(745,420,G,False,'CHÚ CẮT')] if four else []); hands = {}
    for x,tall,c,d,label in P: hands[label] = person(s,x,632,tall,c,d,cap=label == 'CHÚ CẮT'); s.write(label,x,632-tall-26,54,(60,60,80),wax=.35)
    for a,b in (('BỐ','EM'),('EM','MẸ')): h = ((hands[a][1][0]+hands[b][0][0])/2,(hands[a][1][1]+hands[b][0][1])/2+12); s.line([hands[a][2],h],SKIN,8); s.line([hands[b][2],h],SKIN,8)
    if four: h = ((hands['MẸ'][1][0]+hands['CHÚ CẮT'][0][0])/2,470); s.line([hands['MẸ'][2],h],SKIN,8); s.line([hands['CHÚ CẮT'][2],h],SKIN,8); s.line([hands['CHÚ CẮT'][2],(865,380)],SKIN,8)
    s.line([hands['BỐ'][2],hands['BỐ'][0]],SKIN,8); s.save(name)
family('ve-ba-nguoi',False); family('ve-bon-nguoi',True)
s = Sheet(700,340,(244,238,222),6); s.write('Phần anh Cắt',350,150,120,(35,50,120),wax=.12,turn=2); s.line([(120,232),(560,218)],(35,50,120),5,3); s.save('phan-anh-cat')
s = Sheet(900,520,(214,206,186),7); s.write('HOÀN CẦU',450,170,140,(28,44,60),BOLD,.18); s.write('KHÍ ĐỘC',450,385,140,(170,34,24),BOLD,.18); s.line([(40,275),(860,275)],(28,44,60),7,.4); s.save('nhan-thung')
# A page of the paper with that day's news, for the glass of the door.
s = Sheet(1000,1300,(206,198,176),8); s.write('SƠ TÁN KHẨN',500,120,112,(30,30,32),BOLD,.12); s.write('Khí độc lan ra toàn thành phố',500,235,58,(30,30,32),BOLD,.1); s.line([(40,290),(960,290)],(40,40,42),4,.3); r = random.Random(3)
for c in range(4):
    x = 50+c*232
    for k in range(46):
        y = 325+k*20
        if c in (1,2) and k < 18: continue
        s.line([(x,y),(x+r.uniform(150,205),y)],(70,70,70),4,.2)
m = Image.new('L',(1000,1300)); ImageDraw.Draw(m).rectangle((284,325,712,672),fill=200); s.lay(m,(85,85,88),.8,.5); s.save('to-bao')
# ---- chapters 3 to 7
def tick(s, x, y, size, color, wide=7): s.line([(x-size*.5,y),(x-size*.1,y+size*.42),(x+size*.6,y-size*.55)],color,wide,1.5)
INK, RED = (35,50,120), (170,40,30)
# The family of chapter 1 before their own door, an old photograph: not sharp, as such pictures are.
def photograph(name):
    w, h = 420, 600; g = np.linspace(0,1,h)[:,None]; m = Image.fromarray(np.clip(168-40*g+np.zeros((h,w)),0,255).astype('u1')); d = ImageDraw.Draw(m); d.rectangle((120,120,300,460),fill=96); d.rectangle((134,134,286,460),fill=70); d.rectangle((0,455,w,h),fill=118); d.rectangle((330,190,410,330),fill=84)
    def one(x, foot, tall, top, skirt=False, hair=34):
        r = tall*.082; y = foot-tall; d.ellipse((x-r*1.12,y-r*.25,x+r*1.12,y+r*(3.0 if skirt else 1.6)),fill=hair); d.ellipse((x-r*.84,y+r*.22,x+r*.84,y+r*2.2),fill=205); d.rectangle((x-r*.38,y+r*1.9,x+r*.38,y+r*2.7),fill=190); a, b = y+r*2.4, foot-tall*.45; d.polygon([(x-r*1.9,a+r*.5),(x-r*.6,a),(x+r*.6,a),(x+r*1.9,a+r*.5),(x+r*1.5,b),(x-r*1.5,b)],fill=top); d.polygon([(x-r*1.9,a+r*.5),(x-r*2.3,b+r*.6),(x-r*1.6,b+r*.7),(x-r*1.3,a+r*1.2)],fill=top-12); d.polygon([(x+r*1.9,a+r*.5),(x+r*2.3,b+r*.6),(x+r*1.6,b+r*.7),(x+r*1.3,a+r*1.2)],fill=top-12)
        if skirt: d.polygon([(x-r*1.4,b-2),(x+r*1.4,b-2),(x+r*2.1,foot-tall*.13),(x-r*2.1,foot-tall*.13)],fill=top-26); L = [(k*r*.7,foot-tall*.14) for k in (-1,1)]
        else: L = [(k*r*.75,b-3) for k in (-1,1)]
        for q,t in L: d.rectangle((x+q-r*.55,t,x+q+r*.55,foot),fill=60 if not skirt else 185)
        for k in (-1,1): d.ellipse((x+k*r*.34-2.4,y+r*1.05,x+k*r*.34+2.4,y+r*1.05+4),fill=50)
        d.arc((x-r*.42,y+r*1.12,x+r*.42,y+r*1.8),25,155,fill=90,width=3)
    one(140,520,372,150); one(272,522,344,214,True); one(204,532,214,232); a = np.asarray(m.filter(ImageFilter.GaussianBlur(2.6)),'f4')/255; a = a*(1+.05*(grain(h,w,5)-.5)); y, x = np.mgrid[0:h,0:w]; a *= 1-.35*(((x-w/2)/(w*.62))**2+((y-h/2)/(h*.62))**2)**1.5; c = a[...,None]**np.array([.86,1.,1.24])*np.array([246,228,196]); b = np.ones((h+60,w+60,3))*np.array([232,224,204]); b[30:-30,30:-30] = c; Image.fromarray(np.clip(b,0,255).astype('u1')).save(f'{OUT}/{name}.png'); print(name)
photograph('ca-nha')
# Tín's plan of the city's grid: three switches, each with the name of one of his daughter's cats.
s = Sheet(1400,990,(232,232,222),11); r = random.Random(9)
for k in range(1,28): s.line([(k*50,0),(k*50,990)],(170,190,200),1.6,.1)
for k in range(1,20): s.line([(0,k*50),(1400,k*50)],(170,190,200),1.6,.1)
s.write('LƯỚI ĐIỆN',250,90,96,INK,wax=.2)
for k,(x,n) in enumerate(((300,'MƯỚP'),(700,'MUN'),(1100,'VÀNG'))):
    s.line([(x-110,420),(x+110,420),(x+110,600),(x-110,600)],INK,7,1.,True); s.line([(x-50,560),(x+36,462)],INK,9,1.); s.ring(x-50,560,11,11,INK,6); s.ring(x+50,560,11,11,INK,6); s.write(n,x,665,92,RED,wax=.15); s.line([(x,420),(x,250+30*k)],INK,6,.6); s.line([(x-10,725),(x-10,860),(x+120,860)],INK,5,.8)
    for q in (0,1,2): s.ring(x+150,810+45*q,16,16,INK,5)
    e = [(x+80,366),(x+92,330),(x+106,350),(x+124,350),(x+138,330),(x+150,366)]; s.line(e,RED,5,.6); s.ring(x+115,384,38,32,RED,5); s.line([(x+100,380),(x+101,386)],RED,7); s.line([(x+130,380),(x+131,386)],RED,7)   # a cat's face over each
s.line([(200,250),(1200,250),(1200,310)],INK,7,1.); s.save('luoi-dien')
s = Sheet(620,300,(244,236,206),12); s.write('Xin lỗi mày',310,140,118,INK,wax=.12,turn=-2); s.save('xin-loi-may')
# Hà's slate: the hours and what she measured. Chalk on black.
s = Sheet(1000,760,(236,236,236),13); W = (24,24,24)   # drawn dark on light, and turned about at the end
for k,(h_,v) in enumerate((('5:00','6,41'),('5:10','6,44'),('5:20','6,48'),('5:30','6,53'),('5:40','6,62'),('5:50','6,85'))): s.write(h_,190,110+k*96,86,W,wax=.62); s.write(v,470,110+k*96,86,W,wax=.62)
s.line([(320,50),(320,700)],W,6); s.write('6:00',190,110+6*96-6,86,W,wax=.62); s.write('HÀ',800,120,110,W,wax=.62); s.a = (255-s.a)*np.array([.93,.95,.92])+np.array([12,17,17]); s.save('bang-so')
# The register of those on the bus: seven, each ticked.
def register(name, burnt=False):
    s = Sheet(900,1200,(236,230,210),14)
    for k in range(3,24): s.line([(60,k*50),(840,k*50)],(150,170,190),2,.2)
    s.line([(150,120),(150,1160)],(190,90,90),3,.3); s.write('ĐIỂM DANH',450,85,96,INK,wax=.15)
    for k,n in enumerate(('Thảo','Hòa','Liên','Bình','Tâm','Sửu','Nga')): s.write(str(k+1),105,222+k*122,84,INK,wax=.15); s.write(n,200,222+k*122,96,INK,wax=.15,mid=False); tick(s,690,216+k*122,70,RED,11)
    if burnt:
        n = Image.fromarray((np.random.default_rng(4).random((14,11))*255).astype('u1')).resize((900,1200),Image.BICUBIC); q = np.asarray(n,'f4')/255; y, x = np.mgrid[0:1200,0:900]; e = np.minimum(np.minimum(x,900-x),np.minimum(y,1200-y))/150.; k = np.clip((e+q*.8-.20)/.30,0,1)[...,None]; s.a = s.a*k+np.array([22,17,14])*(1-k)
    s.save(name)
register('diem-danh'); register('diem-danh-chay',True)
# By the telephone in the studio: who rang at six, day by day; the last one has no tick.
s = Sheet(800,1040,(240,234,216),15); s.write('SÁU GIỜ SÁNG',400,90,92,INK,wax=.15)
for k,n in enumerate(('Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy','Chủ nhật')):
    y = 220+k*112; s.write(n,70,y,82,INK,wax=.15,mid=False); s.line([(60,y+52),(740,y+52)],(150,170,190),3,.3)
    if k < 6: s.write('Lâm',480,y,86,INK,wax=.15); tick(s,670,y,64,RED,10)
s.save('sau-gio')
s = Sheet(1000,520,(236,230,212),16); s.write('ĐÓN NGƯỜI',500,165,190,(30,30,34),wax=.12); s.write('CÒN Ở LẠI',500,365,190,(30,30,34),wax=.12); s.save('don-nguoi')
for k in range(1,13): s = Sheet(420,130,(230,222,200),20+k); s.write(f'THÁNG {k}',210,62,86,INK,wax=.12); s.save(f'thang-{k}')
