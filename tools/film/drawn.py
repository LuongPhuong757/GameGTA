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
