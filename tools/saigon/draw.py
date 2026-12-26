# A plan of the built tiles, to look at: python3 -I draw.py dump.json out.png
import json,sys
from PIL import Image,ImageDraw
d=json.load(open(sys.argv[1]));x0,z0,x1,z1=map(float,sys.argv[3].split(',')) if len(sys.argv)>3 else d['box']
s=2000/max(x1-x0,z1-z0);im=Image.new('RGB',(int((x1-x0)*s),int((z1-z0)*s)),(60,110,170));g=ImageDraw.Draw(im)
P=lambda r:[((r[i]-x0)*s,(r[i+1]-z0)*s) for i in range(0,len(r),2)]
for k in ('land','holes','parks'):
  for r in d[k]: g.polygon(P(r),fill={'land':(205,200,190),'holes':(60,110,170),'parks':(130,175,110)}[k])
for w,r in d['streets']: g.line(P(r),fill=(255,255,255),width=max(1,int(w*s)))
for h,r in d['buildings']:
  t=min(1,h/60);g.polygon(P(r),fill=(int(200-120*t),int(120-80*t),int(70+90*t)))
for r in d['lines']: g.line(P(r),fill=(230,40,40),width=3)
im.save(sys.argv[2])
