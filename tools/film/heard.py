"""When a shot can be heard: every step (the heel comes down) and every touch of a hand on the door, in seconds from the start of the shot.
Nothing is rendered; the poses alone are reckoned, four to a picture.  usage: tools/film/n.sh tools/film/heard.py SHOT [how near, metres]"""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import shots, more, wide, pose as P
a = sys.argv[sys.argv.index('--')+1:]; name = a[0]; near = float(a[1]) if len(a) > 1 else 9.; begin(); seen, now = {}, [0.]
def note(self, frame=None): seen.setdefault(self,{})[now[0]] = self.world(self.P); return self   # reckoned only, not written down
told = shots.SHOTS[name](1); P.Actor.write = note; [setattr(m,n,lambda *k, **q: None) for m in (shots,more,wide) for n in ('key','camera')]; S = 4; T = np.arange(-S,round(told['seconds']*24)*S)/S
for f in T: now[0] = f; told['pose'](f)
eye_ = np.array(bpy.context.scene.camera.location)
for n,(m,W) in enumerate(seen.items()):
    A = np.stack([W[f] for f in T]); far = np.linalg.norm(A[:,m.at_['Pelvis']]-eye_,axis=-1)
    if far.min() > near: continue
    for s in 'LR':
        z = A[:,m.at_[f'{s} Foot'],2]; lo = z.min(); up = z > lo+.035; down = [i for i in range(1,len(T)) if up[i-1] and not up[i] and T[i] >= 0]; down = [i for i in down if not any(0 < T[j]-T[i] < 7 for j in down)]   # the foot dips once on its way too
        if len(down) and z.max()-lo > .06: print('STEPS',n,m.who,s,'metres off',[round(float(far[i]),1) for i in down],'at',[round(float(T[i]/24),2) for i in down])
    if name == 'cua':
        k = A[:,m.at_['R Finger1'],0]*.5+A[:,m.at_['R Finger2'],0]*.5; v = np.diff(k); hits = [i for i in range(2,len(k)-2) if k[i] == k[i-2:i+3].max() and k[i] > k.max()-.06 and T[i] >= 0]
        print('KNUCKLES, the door at',61.0+.078,'reach',[(round(float(T[i]/24),2),round(float(k[i]),3),round(float(A[i,m.at_['R Hand'],2]),2)) for i in hits])
