// The bridge over the bay: a red suspension bridge whose towers step in as
// they rise, tied by four deep struts (../water/steel.js does the rest).
import {suspension} from '../water/steel.js'
import {STREET,WATER} from '../water/kit.js'
import {SPAN} from './layout.js'

const both = [-1,1], red = {color:0xb8432c,kind:'iron',glow:-.12}, dark = {color:0x96341f,kind:'iron'}, stone = {color:0xa89c88,kind:'stone'}
export const TOP = STREET+SPAN.top

function tower(near,far,solids,strokes,f,s,spec,y) {
  const base = STREET-1, X = 11.6
  // Each leg in four lengths, smaller by a step.
  const cuts = [base,y(s)+2,y(s)+30,y(s)+56,TOP-3], size = [[6.4,9.6],[5.6,8.2],[4.8,7],[4.1,5.8]]
  for (const x of both) for (let i = 0; i < 4; i++) {
    const [w,d] = size[i], y0 = cuts[i], h = cuts[i+1]-y0
    for (const b of [near,far]) b.box(x*X,y0+h/2,s,w,h,d,red)
    solids.box(f,x*X,y0+h/2,s,w,h,d,{tag:'building'})
    // The fluting on its faces, and the step's cap.
    for (const e of both) for (const u of [-.28,0,.28]) near.box(x*X+u*w,y0+h/2,s+e*(d/2+.12),w*.14,h-1.4,.3,dark)
    for (const e of both) near.box(x*X+e*(w/2+.1),y0+h/2,s,.26,h-1.4,d*.5,dark)
    near.box(x*X,y0+h,s,w+.5,.7,d+.5,red)
  }
  // The struts, each with a stepped head like the legs'.
  for (let i = 1; i < 4; i++) {
    const top = cuts[i+1]-(i === 3 ? 0 : 3), h = 7.4-i, d = 4.6-i*.5
    for (const b of [near,far]) b.box(0,top-h/2,s,2*X,h,d,red)
    solids.box(f,0,top-h/2,s,2*X,h,d,{tag:'bridge'})
    for (let k = -3; k <= 3; k++) for (const e of both) near.box(k*2.5,top-h/2,s+e*(d/2+.1),1.1,h*.7,.26,dark)
    for (const x of both) for (const [u,v] of [[2.6,2.4],[4.4,1.2]]) near.box(x*(X-3-u*.5),top-h-v/2,s,u,v,d*.8,red)
  }
  // The platform over the top, to stand on.
  for (const b of [near,far]) b.box(0,TOP-1.5,s,2*X+6.4,3,7.6,red)
  solids.box(f,0,TOP-1.5,s,2*X+6.4,3,7.6,{tag:'building'})
  near.box(0,TOP-.1,s,2*X+7,.2,8.2,dark)
  // The pier it stands on, and its fender.
  for (const [w,h,d] of [[40,STREET-WATER+4,24],[48,STREET-WATER+.6,32]]) { near.box(0,WATER-3+h/2,s,w,h,d,stone); far.box(0,WATER-3+h/2,s,w,h,d,stone); solids.box(f,0,WATER-3+h/2,s,w,h,d,{tag:'building'}) }
  for (const x of both) for (const e of both) strokes.bulb(f.world(x*X,y(s)+3,s+e*7),.45,0xffb46a,.9)
}

export const span = () => suspension({
  name:'Cầu Vịnh Mây',origin:[SPAN.x,SPAN.z],dir:[0,1],
  main:SPAN.main,side:[SPAN.side,SPAN.side],ends:[SPAN.from,SPAN.to],
  land:s => s < SPAN.from+228 || s > SPAN.main+SPAN.side+40,
  deck:{width:18,depth:5,tower:20,middle:25,anchor:7,colour:0xb8432c,rail:0xd9683f},
  cables:[{across:11.6,saddle:TOP-1,low:30,anchor:9,sideDip:6,width:.6,lamps:true}],
  pitch:9,stays:0,anchorLength:26,tower,beacon:[11.6,TOP+1.2]
})
