"""Recorded movements (Rocketbox, MIT: their Animations) taken out of .fbx: how every bone is turned in the
world, frame by frame, and where the hips are. usage: Blender -b -P tools/film/moves.py -- IN_DIR OUT_DIR [NAME...]"""
import bpy, sys, os, glob, numpy as np
IN, OUT, *ONLY = sys.argv[sys.argv.index('--')+1:]
clean = lambda n: n.replace('Bip01 ','').replace('Bip01','Root')
for f in sorted(glob.glob(IN+'/*.fbx')):
    n = os.path.basename(f)[:-4]
    if ONLY and n not in ONLY or os.path.exists(f'{OUT}/{n}.npz'): continue
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); s = bpy.context.scene; a, b = (int(round(x)) for x in arm.animation_data.action.frame_range); names = [clean(x.name) for x in arm.data.bones]; keep = [k for k,x in enumerate(names) if not any(q in x for q in ('Nub','Footsteps'))]
    step = max(1,(b-a)//900); R, P = [], []
    for t in range(a,b+1):
        s.frame_set(t); A = np.array(arm.matrix_world); M = np.array([A@np.array(arm.pose.bones[k].matrix) for k in keep]); r = M[:,:3,:3]; R.append((r/np.linalg.norm(r,axis=1,keepdims=True)).astype('f4')); P.append(M[:,:3,3].astype('f4'))
    np.savez_compressed(f'{OUT}/{n}.npz',names=[names[k] for k in keep],turn=np.array(R),at=np.array(P),fps=s.render.fps); print('MOVE',n,len(R),len(keep),s.render.fps,np.round(P[0][keep.index(names.index('Pelvis'))],2),flush=True)
