"""Before a shot is drawn: do its people move as people do? Nothing is rendered; the poses alone are reckoned.
Tells of joints that jump from one picture to the next, feet that slide while they stand, people who walk through one another or into the camera.
usage: tools/film/n.sh tools/film/check.py SHOT [players]"""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import shots, more, wide, pose as P
a = sys.argv[sys.argv.index('--')+1:]; name = a[0]; begin(); seen, now = {}, [0]; write = P.Actor.write
def note(self, frame=None):
    if frame is not None: seen.setdefault(self,{})[now[0]] = self.world(self.P)
    return write(self,frame)
P.Actor.write = note; told = shots.SHOTS[name](int(a[1]) if len(a) > 1 else 1); n = round(told['seconds']*24); seen.clear(); eye_ = []
for f in range(n): now[0] = f; told['pose'](f); eye_.append(np.array(bpy.context.scene.camera.location))
main = lambda m: [i for i,x in enumerate(m.names) if x in ('Pelvis','Spine2','Head','L Hand','R Hand','L Forearm','R Forearm','L Calf','R Calf','L Foot','R Foot','L Toe0','R Toe0')]
for k,(m,W) in enumerate(seen.items()):
    A = np.stack([W[f] for f in sorted(W)]); J = main(m); v = np.diff(A,axis=0); jerk = np.linalg.norm(np.diff(v,axis=0),axis=-1); worst = max(J,key=lambda j: jerk[:,j].max()); f = int(jerk[:,worst].argmax())+1; slide = []
    for s in 'LR':
        i = m.at_[f'{s} Toe0']; z = A[:,i,2]; low = (z[:-1] < z.min()+.012)&(z[1:] < z.min()+.012); h = np.linalg.norm(v[:,i,:2],axis=-1)[low]; slide.append('%.1f/%.1f'%(1000*np.median(h),1000*h.max()) if len(h) else '-')
    near = min(np.linalg.norm(A[f,m.at_['Head']]-eye_[f]) for f in range(len(A))); go = np.linalg.norm((A[-1]-A[0])[m.at_['Pelvis']])
    print(f'{m.who:8} jump {1000*jerk[:,worst].max():5.1f} mm at {f:3} ({m.names[worst]})  toes standing, mm a picture (half, most) L {slide[0]} R {slide[1]}  went {go:.2f} m  camera {near:.2f} m')
L = list(seen.items())
for i in range(len(L)):
    for j in range(i): 
        d = [np.linalg.norm((L[i][1][f]-L[j][1][f])[L[i][0].at_['Pelvis']][:2]) if len(L[i][1][f]) == len(L[j][1][f]) else np.linalg.norm(L[i][0].world(L[i][0].P[L[i][0].at_['Pelvis']])[:2]-L[j][0].world(L[j][0].P[L[j][0].at_['Pelvis']])[:2]) for f in range(n)]; q = int(np.argmin(d))
        if min(d) < .45: print(f'CLOSE {L[j][0].who} {L[i][0].who} {min(d):.2f} m at {q}, camera {np.linalg.norm(L[i][1][q][0]-eye_[q]):.1f} m')
