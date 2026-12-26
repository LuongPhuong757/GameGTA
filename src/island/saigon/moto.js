// Saigon's motorbikes, and those who ride them: a scooter, an underbone, a
// delivery bike with its box, and one with someone riding behind. Facing
// +z on y = 0. What a rider picks is left white for the instance to colour:
// the bodywork (paint), the shirt (cloth) and the helmet (ceramic).
import {Batch} from '../../world/batch.js'

// The flag's five-pointed star, both sides. at(a, b): the point a across and
// b up from its middle, on one side (+1) or the other (-1) of the cloth.
export function star(b,at,r,style) {
  for (const side of [1,-1]) for (let k = 0; k < 5; k++) {
    const p = (n,q) => at(Math.sin(n*Math.PI/5)*q,Math.cos(n*Math.PI/5)*q,side), tip = p(2*k,r), l = p(2*k-1,r*.382), m = p(2*k+1,r*.382), o = at(0,0,side)
    for (const [x,y,z] of [[o,l,tip],[o,tip,m]]) { b.tri(x,y,z,style); b.tri(x,z,y,style) }
  }
}
export const LENGTH = 1.86
const body = {color:0xffffff,kind:'paint'}, shirt = {color:0xffffff,kind:'cloth'}, helmet = {color:0xffffff,kind:'ceramic'}
const tyre = {color:0x24222a,kind:'tar'}, metal = {color:0xb9bec6,kind:'zinc'}, seat = {color:0x2a2730,kind:'cloth'}, engine = {color:0x55525c,kind:'iron'}
const skin = {color:0xc58d67,kind:'cloth'}, dusk = {color:0x31384e,kind:'cloth'}, mask = {color:0x9fc4dc,kind:'cloth'}, shoe = {color:0x33272a,kind:'cloth'}
const head = {color:0xfff0c8,kind:'light',glow:1.2}, tail = {color:0xff3b45,kind:'light',glow:.9}, amber = {color:0xff9a3c,kind:'light',glow:.1}, plate = {color:0xf4f2ea,kind:'paper'}

// style 0 scooter, 1 underbone; lod 0 close, 1 across a street, 2 afar.
export function bike(b,style = 0,lod = 0,lights = true) {
  const n = lod ? 7 : 14, off = {color:0xd8d2c4,kind:'zinc'}
  if (lod > 1) {
    b.box(0,.5,-.1,.3,.5,1.15,body); b.box(0,.82,-.28,.27,.1,.72,seat)
    b.box(0,.75,.55,.42,.55,.1,body)
    for (const z of [-.62,.62]) b.box(0,.28,z,.1,.54,.54,tyre)
    b.quad([-.12,.85,.62],[.12,.85,.62],[.12,1,.6],[-.12,1,.6],lights ? head : off)
    b.quad([.1,.62,-.74],[-.1,.62,-.74],[-.1,.74,-.74],[.1,.74,-.74],lights ? tail : off)
    return
  }
  for (const z of [-.62,.62]) {
    b.rod([-.055,.28,z],[.055,.28,z],.28,tyre,n)
    b.rod([-.065,.28,z],[.065,.28,z],.17,metal,lod ? 5 : 10)
  }
  // Fork, bars and grips; the front guard.
  b.beam([0,.28,.63],[0,.98,.44],.16,.07,metal)
  b.rod([-.33,1.0,.36],[.33,1.0,.36],.022,engine,5)
  for (const x of [-.29,.29]) b.rod([x-.05,1.0,.35],[x+.05,1.0,.35],.036,seat,6)
  if (style) {
    // An underbone: a slim spine, leg shields and a long flat seat.
    b.beam([0,.56,-.42],[0,.66,.42],.2,.2,body); b.beam([0,.5,.32],[0,.92,.46],.4,.05,body)
    b.beam([0,.68,-.86],[0,.72,-.05],.26,.16,body); b.box(0,.83,-.36,.25,.1,.86,seat)
    b.box(0,.38,.02,.24,.26,.36,engine); b.beam([0,.62,.6],[0,.5,.86],.12,.05,body); b.beam([0,.6,.42],[0,.63,.72],.14,.05,body)
  } else {
    // A scooter: apron, footboard, and the rounded body under the seat.
    b.beam([0,.36,.34],[0,.98,.5],.42,.07,body); b.box(0,.31,.12,.34,.08,.46,body)
    b.sphere(0,.56,-.38,.2,.27,.52,body,lod ? 6 : 10,lod ? 4 : 6); b.box(0,.62,-.26,.3,.24,.5,body)
    b.box(0,.82,-.36,.28,.09,.78,seat); b.beam([0,.56,.42],[0,.58,.78],.15,.06,body); b.box(0,.34,-.34,.26,.2,.44,engine)
  }
  b.sphere(0,.93,.5,.13,.11,.09,body,lod ? 6 : 9,lod ? 3 : 5)
  b.quad([-.09,.86,.6],[.09,.86,.6],[.09,.98,.585],[-.09,.98,.585],lights ? head : off)
  b.box(0,.7,-.83,.2,.07,.05,lights ? tail : {color:0x8f3340,kind:'glass'})
  if (lod) return
  for (const e of [-1,1]) {
    b.box(e*.15,.9,.55,.05,.04,.03,amber); b.rod([e*.24,1.0,.36],[e*.3,1.2,.33],.01,engine,4)
    b.sphere(e*.31,1.23,.33,.06,.045,.015,metal,8,4)
    b.box(e*.19,.31,-.02,.14,.03,.07,seat)
  }
  b.rod([.15,.3,.05],[.17,.36,-.86],.045,metal,8,.055); b.beam([0,.62,-.8],[0,.36,-.93],.17,.03,engine)
  b.push(0,.47,-.915); b.box(0,0,0,.2,.14,.012,plate); b.box(0,.02,-.008,.15,.025,.006,engine); b.box(0,-.03,-.008,.13,.03,.006,engine); b.pop()
  b.beam([0,.85,-.72],[0,.86,-.92],.24,.025,metal)
  b.beam([-.1,.3,-.1],[-.24,.02,-.06],.025,.025,engine)
}

// Someone astride at z; hands at the bars, or on the rider before them.
function person(b,z,lod,drives,cloth = shirt) {
  const y = .86
  if (lod > 1) {
    b.box(0,y+.3,z,.36,.56,.24,cloth); b.box(0,y+.74,z+.03,.26,.27,.28,helmet); b.box(0,y-.1,z+.18,.46,.24,.4,dusk)
    return
  }
  const n = lod ? 5 : 8, back = [0,y,z-.04], neck = [0,y+.53,z+.07]
  b.rod(back,neck,.165,cloth,n+1,.185); b.sphere(0,y+.52,z+.07,.2,.09,.13,cloth,n,4)
  b.sphere(0,y+.72,z+.12,.1,.13,.115,skin,n,5); b.sphere(0,y+.78,z+.1,.145,.135,.165,helmet,lod ? 7 : 12,lod ? 4 : 6)
  if (!lod) { b.box(0,y+.665,z+.215,.13,.09,.05,mask); b.box(0,y+.78,z+.235,.2,.05,.09,helmet) }
  for (const e of [-1,1]) {
    const knee = [e*.21,y+.0,z+.46], foot = [e*.19,.33,z+(drives ? .36 : .3)]
    b.rod([e*.09,y,z],knee,.088,dusk,n,.068); b.rod(knee,foot,.066,dusk,n,.05); b.box(foot[0],.34,foot[2]+.06,.09,.08,.24,shoe)
    const shoulder = [e*.2,y+.5,z+.06], elbow = [e*.29,y+.24,z+.2], hand = drives ? [e*.28,1.02,.34] : [e*.17,y+.22,z+.38]
    b.rod(shoulder,elbow,.058,cloth,n,.05); b.rod(elbow,hand,.046,cloth,n,.034); if (!lod) b.sphere(...hand,.045,.045,.05,skin,6,4)
  }
}

export const RIDES = ['scooter','underbone','delivery','pair']
export function ride(b,kind,lod) {
  bike(b,kind === 'underbone' || kind === 'delivery' ? 1 : 0,lod)
  person(b,kind === 'pair' ? -.12 : -.22,lod,true)
  if (kind === 'pair') person(b,-.56,lod,false,{color:0xe7b7a4,kind:'cloth'})
  if (kind === 'delivery') {
    b.box(0,1.12,-.78,.5,.5,.46,shirt); if (lod < 2) { b.box(0,1.385,-.78,.52,.03,.48,engine); b.box(0,1.14,-1.015,.34,.16,.01,plate) }
  }
}
export function rideModel(kind,lod) { const b = new Batch(); ride(b,kind,lod); return b }
