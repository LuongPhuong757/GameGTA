// The Statue of Liberty on her island: the eleven-pointed star of the old
// fort, the granite pedestal with its portals, shields and loggias, and the
// copper figure (figure.js), turned to face the harbour's mouth. Floodlit
// after dark, the torch alight. Every part can be climbed. Placed at the
// statue's own position on the island's frame; heights its own (fort 8 m,
// pedestal top 47 m, torch 93 m above the ground).
import {Batch,Far,Solids,Strokes,STREET,warm,amber} from './kit.js'
import {real,dyed} from '../real/layers.js'
import {figure,outline,lay,ray,pane} from './figure.js'

export const STATUE = {at:[-8157,-1167],facing:[-.276,.961]}

const block = dyed('ashlar',0xb8a78d,{kind:'stone',glow:-.4}), pale = dyed('marble',0xc4b79f,{kind:'stone',glow:-.44})
const joint = {color:0x857a69,kind:'stone',glow:-.2}, dim = {color:0x453f3a,kind:'stone',ao:.7}
const copper = {color:0x8fc4b0,kind:'iron',glow:-.8}, gold = {color:0xf0ae2e,kind:'light',glow:-1.5}, flame = {color:0xffc55c,kind:'light',glow:2.2}
const fort = dyed('ashlar',0x9c8d79,{kind:'stone',glow:-.05}), lawn = real('turf',{color:0x4c6b33,kind:'leaf'},0x86907c), paving = dyed('slabs',0xa79c8a,{kind:'stone'})
const pit = {color:0x20302c,kind:'glass',glow:-.9}

// plain: the figure as from afar, for where the whole of her comes later.
export function liberty({plain = false} = {}) {
  const near = new Batch(), far = new Far(), solids = new Solids(), strokes = new Strokes()
  const [cx,cz] = STATUE.at, yaw = Math.atan2(STATUE.facing[0],STATUE.facing[1])
  const g = STREET, c = Math.cos(yaw), s = Math.sin(yaw)
  const world = (x,y,z) => [cx+c*x+s*z,y,cz-s*x+c*z]
  near.push(cx,0,cz,yaw)
  far.push(cx,0,cz,yaw)

  // The star fort: eleven points, walls 8 m of coursed granite, a terrace on
  // top with grass to its edge.
  const points = 11, outer = 46, inner = 33, wall = 8, star = []
  for (let i = 0; i < 2*points; i++) {
    const a = Math.PI*i/points, r = i%2 ? inner : outer
    star.push([Math.sin(a)*r,Math.cos(a)*r])
  }
  for (let i = 0; i < star.length; i++) {
    const [ax,az] = star[i], [bx,bz] = star[(i+1)%star.length], out = 1.035
    for (const b of [near,far]) {
      b.quad([ax*out,g,az*out],[bx*out,g,bz*out],[bx,g+wall,bz],[ax,g+wall,az],fort)
      b.tri([0,g+wall+.02,0],[ax,g+wall+.02,az],[bx,g+wall+.02,bz],lawn)
    }
    near.quad([ax*1.012,g+wall-.5,az*1.012],[bx*1.012,g+wall-.5,bz*1.012],[bx*1.012,g+wall+.7,bz*1.012],[ax*1.012,g+wall+.7,az*1.012],pale)
    near.quad([ax*1.012,g+wall+.7,az*1.012],[bx*1.012,g+wall+.7,bz*1.012],[bx*.98,g+wall+.7,bz*.98],[ax*.98,g+wall+.7,az*.98],pale)
    near.quad([bx*.98,g+wall,bz*.98],[ax*.98,g+wall,az*.98],[ax*.98,g+wall+.7,az*.98],[bx*.98,g+wall+.7,bz*.98],pale)
    for (let k = 1; k < 6; k++) {
      const y = g+k*1.32, t = 1.035-.035*k*1.32/wall+.0012
      near.quad([ax*t,y,az*t],[bx*t,y,bz*t],[bx*t,y+.09,bz*t],[ax*t,y+.09,az*t],joint)
    }
  }
  near.rod([0,g+wall-.5,0],[0,g+wall+.05,0],26,paving,44)
  for (let i = 0; i < 6; i++) solids.plain(cx,g+wall/2,cz,2*inner,wall,2*inner*.58,{yaw:yaw+Math.PI*i/3})
  solids.list.push({x:cx,y:g+wall/2,z:cz,w:2*inner,h:wall,d:2*inner,yaw:0,r:inner,slope:0,tag:'building',grip:true,roof:true,camera:true})

  // The pedestal, each course [from, to, width at its foot, at its head,
  // stone], heights from the fort's top.
  const p0 = g+wall, tiers = [[0,1.2,28,28,pale],[1.2,2.4,25.5,25.5,pale],[2.4,11,22.4,20.4,block],[11,13.4,20.8,20.8,block],[13.4,14.6,22.4,22.4,pale],
    [14.6,16.2,19.2,18.6,pale],[16.2,31.4,17.8,16.6,block],[31.4,32.6,17.6,18.4,pale],[32.6,33.6,20,20,pale],[33.6,38,14.6,13.8,block],[38,39,15,15,pale]]
  for (const [a,b,w0,w1,style] of tiers) {
    const y0 = p0+a, y1 = p0+b, u = w0/2, v = w1/2, foot = [[-u,u],[u,u],[u,-u],[-u,-u]], head = [[-v,v],[v,v],[v,-v],[-v,-v]]
    for (const t of [near,far]) {
      for (let k = 0; k < 4; k++) {
        const p = foot[k], q = foot[(k+1)%4], m = head[(k+1)%4], n = head[k]
        t.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[m[0],y1,m[1]],[n[0],y1,n[1]],style)
      }
      t.quad(...head.map(([x,z]) => [x,y1,z]),style)
    }
    if (style === block) for (let y = 1.3; y < b-a-.3; y += 1.3) {
      const w = w0+(w1-w0)*y/(b-a)+.03
      near.box(0,y0+y,0,w,.1,w,joint)
    }
    solids.plain(cx,(y0+y1)/2,cz,(w0+w1)/2,y1-y0,(w0+w1)/2,{yaw})
  }
  for (let k = 0; k < 4; k++) {
    near.push(0,0,0,k*Math.PI/2)
    // A Doric portal at the foot, the states' shields along the frieze.
    near.box(0,p0+5.4,10.65,4.6,6,.9,pale)
    near.box(0,p0+5,11.15,2.6,5.2,.1,dim)
    near.box(0,p0+8.7,10.9,6,.8,1.4,pale)
    near.tri([-3.1,p0+9.1,11.5],[3.1,p0+9.1,11.5],[0,p0+10.7,11.3],pale)
    for (let i = -4.5; i <= 4.5; i++) {
      near.rod([i*2.05,p0+12.2,10.35],[i*2.05,p0+12.2,10.62],.74,pale,14)
      near.rod([i*2.05,p0+12.2,10.6],[i*2.05,p0+12.2,10.72],.46,joint,12)
    }
    // The loggia: a deep shade behind four piers, a lintel over them.
    near.box(0,p0+23,8.72,9,9.4,.3,dim)
    for (const x of [-4.9,-2.45,0,2.45,4.9]) {
      near.box(x,p0+23,8.95,.95,9.4,.9,pale)
      near.box(x,p0+27.5,9,1.35,.5,1.1,pale)
      near.box(x,p0+18.5,9,1.35,.5,1.1,pale)
    }
    near.box(0,p0+28.3,9,11.6,1.1,1.2,pale)
    near.box(0,p0+17.9,9.1,11.6,.8,1.2,pale)
    for (const x of [-7.4,7.4]) near.box(x,p0+23.5,8.62,1.9,13.6,.5,pale)
    // The balcony's parapet.
    near.box(0,p0+34.75,9.8,20,.25,.4,pale)
    for (let x = -9.4; x <= 9.4; x += .94) near.box(x,p0+34.1,9.8,.3,1.1,.26,pale)
    solids.box({world:(a,y,b) => world(a,y,b),yaw},...[[0,p0+34.2,9.8],[9.8,p0+34.2,0],[0,p0+34.2,-9.8],[-9.8,p0+34.2,0]][k],k%2 ? .4 : 20,1.3,k%2 ? 20 : .4,{tag:'building'})
    near.pop()
  }

  // The figure, her diadem's rays and panes, and the torch.
  const top = p0+39
  for (const [b,skins] of [[near,plain ? outline() : figure()],[far,outline()]]) {
    for (const [f,mesh,cell] of skins) lay(b,f,mesh,top,cell)
    const up = ([x,y,z]) => [x,y+top,z]
    for (let a = -3; a <= 3; a++) b.rod(...ray(a).map(up),.24,copper,b === near ? 6 : 3,.05)
  }
  for (let k = 0; k < 25; k++) { const [x,y,z,t] = pane(k); near.box(x,y+top,z,.17,.36,.12,pit,t) }
  const tx = -5.6, tz = .35
  near.rod([tx,top+40.6,tz],[tx,top+41.7,tz],.7,copper,16,1.95)
  near.rod([tx,top+41.7,tz],[tx,top+42,tz],2.05,copper,20)
  for (let k = 0; k < 20; k++) { const a = Math.PI*k/10; near.rod([tx+Math.sin(a)*1.9,top+42,tz+Math.cos(a)*1.9],[tx+Math.sin(a)*1.95,top+42.9,tz+Math.cos(a)*1.95],.05,copper,4) }
  for (let k = 0; k < 20; k++) { const a = Math.PI*k/10, b = a+Math.PI/10; near.rod([tx+Math.sin(a)*1.95,top+42.9,tz+Math.cos(a)*1.95],[tx+Math.sin(b)*1.95,top+42.9,tz+Math.cos(b)*1.95],.08,copper,4) }
  near.rod([tx,top+42,tz],[tx,top+42.8,tz],1.15,copper,14,.95)
  // The flame, gilded, licking round as it rises.
  for (const b of [near,far]) {
    const rows = 9, sides = b === near ? 18 : 6, at = (i,j) => {
      const t = i/rows, a = 2*Math.PI*j/sides+t*1.5, r = 1.12*Math.sin(Math.PI*(.16+.84*t))**.8*(1+.17*Math.sin(5*(a-t*2.2)))
      return [tx+Math.sin(a)*r+.25*Math.sin(t*4)*t,top+42.7+3.3*t,tz+Math.cos(a)*r]
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) b.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),gold)
  }
  near.sphere(tx,top+43.4,tz,.7,.8,.7,flame,8,6)
  near.pop()
  far.pop()

  const pillar = (x,y0,y1,z,r) => { const [wx,,wz] = world(x,0,z); solids.list.push({x:wx,y:(y0+y1)/2,z:wz,w:2*r,h:y1-y0,d:2*r,yaw:0,r,slope:0,tag:'building',grip:true,roof:true,camera:true}) }
  pillar(0,top,top+13,0,5)
  pillar(0,top+13,top+25.5,.1,4)
  pillar(0,top+25.5,top+28.5,0,1.7)
  pillar(0,top+28.5,top+33.8,.3,2)
  pillar(4.9,top+16,top+25.4,2.6,2)
  pillar(-4.6,top+25.5,top+31,-.1,1.7)
  pillar(-5.6,top+31,top+40.6,.1,1.1)
  pillar(tx,top+40.6,top+42.2,tz,2)
  pillar(tx,top+42.2,top+45.8,tz,.9)
  // Lights: the torch, and floods round the pedestal and the fort.
  strokes.bulb(world(tx,top+44.4,tz),1.5,0xffd27a,1)
  for (let k = 0; k < 8; k++) {
    const a = Math.PI*k/4
    strokes.bulb(world(Math.sin(a)*21,p0+.6,Math.cos(a)*21),.45,warm,.8)
    strokes.bulb(world(Math.sin(a)*50,g+.8,Math.cos(a)*50),.35,amber,.7)
  }
  return {name:'Statue of Liberty',near,far,solids:solids.list,strokes:strokes.list,centre:world(0,0,0),reach:1500,top:top+45,photo:true}
}
