// Liberty Island round the statue (liberty.js): the walk about the shore,
// the mall from the boat landing up behind her, plane trees, the flag, the
// brick houses and the landing's shelters.
import {Batch,Far,Solids,Strokes,STREET,amber,warm} from './kit.js'
import {real,dyed} from '../real/layers.js'
import {rng} from '../../world/batch.js'
import {copse} from '../halong/scenery.js'
import {ISLES,inside} from './isles.js'

const HER = [-8157,-1167], BACK = [.276,-.961]
// The island without its landings, and its middle.
const CORE = [[-8040,-1172],[-8077,-1113],[-8122,-1092],[-8169,-1078],[-8200,-1093],[-8223,-1120],[-8232,-1153],[-8222,-1303],[-8185,-1375],
  [-8153,-1428],[-8127,-1436],[-8113,-1455],[-8097,-1458],[-8086,-1451],[-8042,-1390],[-8037,-1371],[-8033,-1246]], MID = [-8134,-1262]
const brick = real('brick',{color:0x9c5a44,kind:'brick'},0x8a8480), trim = {color:0xe2d8c4,kind:'paint'}, slateRoof = dyed('roof',0x5d6468,{kind:'tar'}), pave = dyed('slabs',0xb4a894,{kind:'stone'})
const iron = {color:0x2c3338,kind:'iron'}, plank = dyed('wood',0x8d6e4c,{kind:'wood'}), pane = {color:0xffcf8a,kind:'glass',glow:-1}
const shift = (p,f) => [MID[0]+(p[0]-MID[0])*f,MID[1]+(p[1]-MID[1])*f]
const along = (d,side = 0) => [HER[0]+BACK[0]*d-BACK[1]*side,HER[1]+BACK[1]*d+BACK[0]*side]

// The paths as lines [ax, az, bx, bz, width].
export function paths() {
  const loop = CORE.map(p => shift(p,.90)), out = loop.map((p,k) => [...p,...loop[(k+1)%loop.length],6.5])
  out.push([...along(44),...along(212),13],[...along(212),-8181,-1383,9],[...along(212),-8075,-1395,6])
  out.push([-8086,-1128,-8118,-1146,8],[-8040,-1097,-8092,-1130,8],[-8181,-1383,-8232,-1412,8])
  return out
}
const off = ([ax,az,bx,bz],x,z) => { const dx = bx-ax, dz = bz-az, t = Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))); return Math.hypot(x-ax-dx*t,z-az-dz*t) }

export function grounds() {
  const near = new Batch(), far = new Far(), solids = new Solids(), strokes = new Strokes(), rnd = rng(1886), lines = paths(), y = STREET+.05
  const ribbon = (b,[ax,az,bx,bz,w],y) => {
    const l = Math.hypot(bx-ax,bz-az), nx = -(bz-az)/l*w/2, nz = (bx-ax)/l*w/2
    b.quad([ax+nx,y,az+nz],[bx+nx,y,bz+nz],[bx-nx,y,bz-nz],[ax-nx,y,az-nz],pave)
  }
  for (const b of [near,far]) {
    lines.forEach((l,k) => ribbon(b,l,y+k%2*.012))
    for (const [x,z,,,w] of lines.slice(0,CORE.length)) b.rod([x,y-.2,z],[x,y+.006,z],w/2,pave,b === near ? 14 : 6)
    b.rod([HER[0],y-.2,HER[1]],[HER[0],y+.02,HER[1]],58,pave,b === near ? 48 : 16)
    const [px,pz] = along(120)
    b.rod([px,y-.2,pz],[px,y+.03,pz],20,pave,b === near ? 32 : 12)
  }
  // The flag before the mall's circle.
  const [fx,fz] = along(120)
  near.rod([fx,STREET,fz],[fx,STREET+1,fz],3,pave,20)
  near.rod([fx,STREET+1,fz],[fx,STREET+34,fz],.22,trim,8,.1)
  near.sphere(fx,STREET+34.2,fz,.35,.35,.35,{color:0xe2b04a,kind:'zinc'},8,6)
  for (let k = 0; k < 13; k++) for (let i = 0; i < 8; i++) {
    if (k < 7 && i < 3) continue
    const X = i*1.35, w = t => .35*Math.sin(t*1.1)*Math.min(1,t/2), Y = STREET+33-k*.44, style = {color:k%2 ? 0xf2ede2 : 0xb32134,kind:'ceramic',glow:-.35}
    near.quad([fx+X,Y-.44,fz+w(X)],[fx+X+1.35,Y-.44,fz+w(X+1.35)],[fx+X+1.35,Y,fz+w(X+1.35)],[fx+X,Y,fz+w(X)],style)
  }
  near.quad([fx,STREET+33-7*.44,fz],[fx+4.05,STREET+33-7*.44,fz+.2],[fx+4.05,STREET+33,fz+.2],[fx,STREET+33,fz],{color:0x26356b,kind:'ceramic',glow:-.35})
  for (let k = 0; k < 20; k++) for (const s of [1,-1]) near.box(fx+.4+(k%5)*.8,STREET+32.6-Math.floor(k/5)*.72,fz+.02+(k%5)*.04+s*.05,.24,.24,.03,{color:0xf4f0e8,kind:'cloth'})
  solids.list.push({x:fx,y:STREET+17,z:fz,w:.6,h:34,d:.6,yaw:0,r:.3,slope:0,tag:'building',grip:true,roof:true,camera:true})
  // Brick houses under hipped roofs.
  const yaw = Math.atan2(BACK[0],BACK[1]), taken = []
  for (const [d,side,w,h,l] of [[165,52,13,6.5,30],[196,46,12,5.5,18],[150,-46,12,6,24]]) {
    const [x,z] = along(d,side)
    taken.push([x,z,l/2+6])
    for (const b of [near,far]) {
      b.push(x,0,z,yaw)
      b.box(0,STREET+h/2,0,w,h,l,brick)
      const e = [[-w/2-.7,l/2+.7],[w/2+.7,l/2+.7],[w/2+.7,-l/2-.7],[-w/2-.7,-l/2-.7]], r = l/2-w*.42, H = STREET+h+w*.32
      b.quad([e[1][0],STREET+h,e[1][1]],[e[2][0],STREET+h,e[2][1]],[0,H,-r],[0,H,r],slateRoof)
      b.quad([e[3][0],STREET+h,e[3][1]],[e[0][0],STREET+h,e[0][1]],[0,H,r],[0,H,-r],slateRoof)
      b.tri([e[0][0],STREET+h,e[0][1]],[e[1][0],STREET+h,e[1][1]],[0,H,r],slateRoof)
      b.tri([e[2][0],STREET+h,e[2][1]],[e[3][0],STREET+h,e[3][1]],[0,H,-r],slateRoof)
      b.pop()
    }
    near.push(x,0,z,yaw)
    near.box(0,STREET+h-.2,0,w+.9,.4,l+.9,trim)
    near.box(0,STREET+.3,0,w+.3,.6,l+.3,pave)
    for (const s of [1,-1]) for (let v = -l/2+2.5; v < l/2-1; v += 3.2) {
      near.box(s*(w/2+.03),STREET+3,v,.12,2.5,1.5,trim); near.box(s*(w/2+.07),STREET+3,v,.1,2.2,1.2,pane)
      near.box(s*(w/2+.12),STREET+3,v,.08,.08,1.2,trim); near.box(s*(w/2+.12),STREET+3,v,.08,2.2,.08,trim)
    }
    near.box(0,STREET+1.5,l/2+.08,1.8,3,.15,{color:0x35513f,kind:'paint'})
    near.pop()
    solids.plain(x,STREET+h/2,z,w,h,l,{yaw})
    solids.plain(x,STREET+h+1,z,w*.55,2,l*.7,{yaw})
  }
  // Lamps and benches beside the walks.
  for (const [ax,az,bx,bz,w] of lines) {
    const l = Math.hypot(bx-ax,bz-az), ux = (bx-ax)/l, uz = (bz-az)/l
    for (let t = 11; t < l-4; t += 24) for (const s of w > 10 ? [1,-1] : [1]) {
      const x = ax+ux*t-uz*s*(w/2+.7), z = az+uz*t+ux*s*(w/2+.7)
      if (Math.hypot(x-HER[0],z-HER[1]) < 58 || !inside(ISLES.liberty,x,z)) continue
      near.rod([x,STREET,z],[x,STREET+4.2,z],.08,iron,6)
      near.sphere(x,STREET+4.4,z,.26,.34,.26,{color:0xffc978,kind:'light',glow:-1.6},8,6)
      strokes.bulb([x,STREET+4.4,z],.35,amber,.9)
      const q = Math.atan2(ux,uz)
      near.push(x+ux*4,0,z+uz*4,q)
      for (let i = 0; i < 3; i++) near.box(-.2+i*.2,STREET+.48,0,.16,.05,2,plank)
      near.box(-.32,STREET+.8,0,.06,.4,2,plank); near.box(0,STREET+.24,.8,.6,.48,.08,iron); near.box(0,STREET+.24,-.8,.6,.48,.08,iron)
      near.pop()
    }
  }
  // Plane trees: two files up the mall, and groves on the grass.
  const trees = [], plant = (x,z,tall) => trees.push([x,STREET,z,rnd()*6.28,.85+rnd()*.35,tall,.85+rnd()*.35,Math.floor(rnd()*16),Math.floor(rnd()*7),.9+rnd()*.15])
  for (let d = 64; d < 206; d += 11) for (const s of [1,-1]) if (Math.abs(d-120) > 24) plant(...along(d,s*11.5),12+rnd()*3)
  for (let k = 0; k < 4000 && trees.length < 190; k++) {
    const x = -8235+rnd()*205, z = -1460+rnd()*385
    if (!inside(CORE.map(p => shift(p,.97)).flat(),x,z) || Math.hypot(x-HER[0],z-HER[1]) < 66) continue
    if (lines.some(l => off(l,x,z) < l[4]/2+2.6) || taken.some(([a,b,r]) => Math.hypot(a-x,b-z) < r)) continue
    // The view of her from the harbour stays open.
    if (z > -1120 && Math.abs(x+8157) < 45 || trees.some(t => Math.hypot(t[0]-x,t[2]-z) < 7.5)) continue
    plant(x,z,9+rnd()*6)
  }
  for (let k = 0; k < 6; k++) strokes.bulb([...along(120+k,0)].reduce((a,v,i) => i ? [a[0],STREET+2,v] : [v],[]),.3,warm,.6)
  return {name:'Liberty Island',near,far,solids:solids.list,strokes:strokes.list,centre:[MID[0],0,MID[1]],reach:800,photo:true,trees,
    meshes:() => [copse('Liberty Island',trees)]}
}
