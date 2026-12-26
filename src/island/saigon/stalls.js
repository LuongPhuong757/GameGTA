// The models of what stands on Saigon's pavements (kerb.js places them),
// facing +z, the street. Made on the page.
import {Batch} from '../../world/batch.js'
import {bike,star} from './moto.js'
import {parkedMaterial} from './parked.js'

const make = draw => () => { const b = new Batch(); draw(b); return b.geometry() }
const steel = {color:0xc4c9cf,kind:'zinc'}, dark = {color:0x33303a,kind:'iron'}, wood = {color:0x94643f,kind:'wood'}, white = {color:0xf4f0e6,kind:'paint'}
const red = {color:0xd0342c,kind:'paint'}, blue = {color:0x2f6fc0,kind:'paint'}, warm = {color:0xffd998,kind:'light',glow:.3}
function stool(b,x,z,st) {
  b.box(x,.27,z,.28,.035,.28,st)
  for (const p of [-.1,.1]) for (const q of [-.1,.1]) b.beam([x+p,.26,z+q],[x+p*1.3,0,z+q*1.3],.04,.04,st)
}
function table(b,x,z,st) { b.box(x,.46,z,.6,.035,.6,st); for (const p of [-.24,.24]) for (const q of [-.24,.24]) b.box(x+p,.23,z+q,.04,.46,.04,st) }
function umbrella(b,x,z,h,r,c1,c2) {
  b.rod([x,0,z],[x,h+.3,z],.025,steel,6)
  for (let k = 0; k < 8; k++) {
    const a = k*Math.PI/4, d = a+Math.PI/4, p = [x+Math.sin(a)*r,h-.28,z+Math.cos(a)*r], q = [x+Math.sin(d)*r,h-.28,z+Math.cos(d)*r], st = {color:k%2 ? c1 : c2,kind:'cloth'}
    b.tri(p,q,[x,h+.25,z],st); b.tri(q,p,[x,h+.22,z],st)
    b.quad(p,q,[q[0],q[1]-.14,q[2]],[p[0],p[1]-.14,p[2]],st)
  }
}
const glasses = (b,x,y,z) => { for (const [p,q,c] of [[-.12,.1,0xb9743a],[.1,-.05,0xc98a4a]]) b.rod([x+p,y,z+q],[x+p,y+.13,z+q],.035,{color:c,kind:'glass',glow:.05},7,.042) }

const trada = make(b => {
  umbrella(b,0,-.15,2.35,1.25,0x2f74b8,0xf3efe4)
  b.box(-.75,.3,-.35,.62,.42,.42,{color:0xe0562c,kind:'paint'}); b.box(-.75,.53,-.35,.64,.05,.44,white)
  table(b,.1,.1,blue); glasses(b,.1,.48,.1)
  stool(b,-.45,.3,red); stool(b,.65,.25,red); stool(b,.1,-.5,blue); stool(b,.95,-.35,red); stool(b,.55,-.75,blue)
  b.box(-.75,.72,-.35,.4,.3,.26,{color:0xf2e9d0,kind:'glass',glow:.1})
})
const hutieu = make(b => {
  b.box(0,.62,0,1.65,.62,.78,steel); b.box(0,.95,0,1.75,.04,.88,{color:0xaeb4bb,kind:'zinc'})
  // The glass case, lit, with its name in red; the pot steaming beside it.
  for (const x of [-.78,.14]) for (const z of [-.3,.34]) b.box(x,1.25,z,.04,.6,.04,steel)
  b.box(-.32,1.56,.02,.98,.05,.7,steel); b.box(-.32,1.2,0,.86,.4,.5,{color:0xfff0c8,kind:'glass',glow:.45})
  b.box(-.32,1.68,.32,.98,.2,.04,red); for (let k = 0; k < 5; k++) b.box(-.66+k*.17,1.68,.345,.09,.11,.01,warm)
  b.rod([.52,.95,0],[.52,1.32,0],.24,steel,14); b.rod([.52,1.32,0],[.52,1.36,0],.25,{color:0x8e949c,kind:'zinc'},14)
  for (const x of [-.55,.55]) for (const z of [-.4,.4]) b.rod([x,.28,z-.03],[x,.28,z+.03],.28,dark,12)
  umbrella(b,.1,-.1,2.5,1.35,0xc8382e,0xf0c23a)
  table(b,1.65,.1,red); stool(b,1.25,.5,blue); stool(b,2.05,.35,blue); stool(b,1.6,-.45,blue); glasses(b,1.65,.48,.1)
  b.box(-.32,1.5,0,.5,.03,.06,warm)
})
const banhmi = make(b => {
  const y = {color:0xf0b92c,kind:'paint'}
  b.box(0,.6,0,1.4,.6,.66,y); b.box(0,.62,.335,1.2,.34,.01,red); for (let k = 0; k < 6; k++) b.box(-.45+k*.18,.62,.345,.1,.18,.01,white)
  b.box(0,1.22,0,1.3,.56,.56,{color:0xfff0cc,kind:'glass',glow:.4}); b.box(0,1.53,0,1.46,.06,.74,red); b.box(0,1.66,.3,1.3,.2,.04,y)
  for (let k = 0; k < 9; k++) b.rod([-.5+k*.125,1.0,.22],[-.47+k*.125,1.03,-.1],.045,{color:0xd08a3e,kind:'wood'},6,.03)
  for (const x of [-.45,.45]) for (const z of [-.34,.34]) b.rod([x,.24,z-.03],[x,.24,z+.03],.24,dark,12)
  stool(b,-1.05,0,blue); stool(b,1.05,.1,red)
})
const thungrac = make(b => {
  const g = {color:0x2f8a4c,kind:'paint'}
  b.beam([0,.1,0],[0,.92,-.03],.52,.56,g); b.box(0,.97,-.02,.58,.07,.64,{color:0x257040,kind:'paint'}); b.rod([-.24,.92,-.36],[.24,.92,-.36],.025,dark,6)
  for (const x of [-.24,.24]) b.rod([x-.03,.1,-.24],[x+.03,.1,-.24],.1,dark,9)
  b.box(0,.6,.285,.24,.2,.01,white)
})
const tudien = make(b => {
  b.box(0,.1,0,.95,.2,.45,{color:0x9a948c,kind:'stone'}); b.box(0,.76,0,.88,1.12,.4,{color:0xaab0ac,kind:'paint'}); b.box(0,1.34,0,.96,.05,.48,{color:0x8a908c,kind:'paint'})
  b.box(0,.76,.205,.01,1.05,.01,dark); b.tri([-.33,.9,.21],[-.13,.9,.21],[-.23,1.08,.21],{color:0xf4c22c,kind:'paint'}); b.box(.2,1,.21,.22,.14,.01,red)
  for (let k = 0; k < 4; k++) b.box(.2,.42+k*.06,.205,.3,.02,.01,dark)
})
const tramxe = make(b => {
  // The city's bus stop: a blue plate on a post, a narrow roof and a bench.
  for (const x of [-1.5,1.5]) b.box(x,1.25,-.55,.08,2.5,.08,steel)
  b.box(0,2.52,-.2,3.4,.07,1.2,{color:0x2f8a5c,kind:'zinc'}); b.box(0,.46,-.42,2.6,.05,.36,steel); for (const x of [-1,1]) b.box(x,.22,-.42,.05,.46,.3,dark)
  b.box(0,1.45,-.57,2.8,1.1,.03,{color:0xe8eef0,kind:'glass',glow:.2}); b.box(.7,1.45,-.55,1.1,.9,.02,{color:0x3a8fc4,kind:'light',glow:-.4})
  b.rod([1.9,0,0],[1.9,2.7,0],.035,steel,7); b.box(1.9,2.45,.04,.5,.66,.03,{color:0x1f62b4,kind:'paint'}); b.box(1.9,2.5,.06,.3,.2,.01,white); b.box(1.9,2.24,.06,.34,.08,.01,white)
})
const covu = make(b => {
  // The flag, on its slant staff from a post.
  b.rod([0,0,0],[0,2.6,0],.03,white,6); b.rod([0,2.3,0],[0,3.5,1.05],.018,wood,5)
  const f = {color:0xda251d,kind:'cloth'}, p = [[0,3.42,.98],[0,2.75,.4]], w = 1.05
  for (const s of [1,-1]) {
    const q = [p[1],p[0],[.12,p[0][1]-.22,p[0][2]+.25-w*.05],[.1,p[1][1]-.62,p[1][2]+.3]]
    b.quad(...(s > 0 ? q : [...q].reverse()),f)
  }
  star(b,(a,c,side) => [.058+side*.03,2.84+c,.82+a],.17,{color:0xffd62e,kind:'paint',glow:.15})
})
const block = (w,h,d,color,kind = 'paint') => make(b => b.box(0,h/2,0,w,h,d,{color,kind}))
const parked = (style,lod) => make(b => bike(b,style,lod,false))

const reach = {high:210,low:110}, near = {high:22,low:14}, mid = {high:62,low:34}
const motos = style => ({geometry:parked(style,0),material:parkedMaterial,reach,shadow:false,budget:{high:420000,low:120000},
  lods:[{from:near,geometry:parked(style,1)},{from:mid,geometry:parked(style,2)}]})
const small = (geometry,far,from = {high:75,low:45}) => ({geometry,material:'trim',reach,shadow:false,lods:far && [{from,geometry:far}]})
const shade = (color,h,w,c2) => make(b => { b.rod([0,h-.28,0],[0,h+.25,0],1.25,{color,kind:'cloth'},6,.05); b.box(0,.5,0,w,1,.8,{color:c2,kind:'zinc'}) })
export const kinds = {
  moto:motos(0),wave:motos(1),
  trada:small(trada,shade(0x7fa6c8,2.35,1.2,0xb0563c)),hutieu:small(hutieu,shade(0xd8702f,2.5,1.7,0xc4c9cf)),banhmi:small(banhmi,block(1.4,1.6,.7,0xe0a030)),
  thungrac:small(thungrac,block(.55,1,.6,0x2f8a4c)),tudien:small(tudien,block(.9,1.35,.45,0xa4aaa6)),tramxe:small(tramxe),covu:small(covu)
}
// The city's models in local colours: [from, to] by hex.
export function repaint(g,pairs) {
  const c = g.attributes.color, list = pairs.map(p => p.map(h => [(h >> 16)/255,(h >> 8 & 255)/255,(h & 255)/255]))
  for (let k = 0; k < c.count; k++) for (const [a,b] of list)
    if (Math.abs(c.getX(k)-a[0])+Math.abs(c.getY(k)-a[1])+Math.abs(c.getZ(k)-a[2]) < .012) { c.setXYZ(k,...b); break }
  return g
}
// Grey-black signal heads; blue street-name plates.
export const HEADS = [[0xf6a324,0x3a3f48],[0xbf5c1e,0x2a2d35],[0xdd781f,0x343842],[0x195254,0x1f56a8]], PLATES = [[0x195254,0x1f56a8]]
