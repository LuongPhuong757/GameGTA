// Venice as a place to fight in (src/island/sights/calle.js): a straight way
// from fight to fight, cover within reach on every square, two ways into
// each, and stairs out of the water.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {venice,shores} from '../src/island/sights/venice.js'
import {stairs} from '../src/island/sights/calle.js'
import {islands,CROSSINGS,LANES,plan,X0,Z0} from '../src/island/sights/lagoon.js'
import {LAGOON} from '../src/island/sights/zones.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createMarch} from '../src/soldier/march.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {WORKS,HILLS,venice as spot} from '../src/soldier/story/venice.js'
import {two} from '../src/soldier/story/two.js'

const inside = (r,x,z) => { let k = false; for (let i = 0, j = r.length-2; i < r.length; j = i, i += 2) if ((r[i+1] > z) !== (r[j+1] > z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) k = !k; return k }
const land = shores(), water = (x,z) => inside(LAGOON,x,z) && ![[2,0],[-2,0],[0,2],[0,-2]].every(([a,b]) => land.some(r => inside(r,x+a,z+b)))
const town = venice({plain:true}).solids, works = solids(WORKS), shapes = [...town,...works]
// The story's own places, and those of the town it has used before.
const TOWN = Object.fromEntries(Object.entries({rialto:[292,159],first:[360.5,232],second:[367,340],third:[360,476],lam:[341.5,520.6]}).map(([k,[u,v]]) => [k,spot(u,v)]))
const places = {...TOWN,...Object.fromEntries(two.beats.filter(b => b.on).map(b => [b.place,b.on]))}
const geo = geometry({shapes},new Vector3()), ground = createGround(geo,body(geo,water),HILLS)
const look = (x,z,n = 400) => { ground.reset(); while (n--) ground.step(new Vector3(x,0,z)) }

test('the way through Venice is short and has no house in it', () => {
  for (const h of plan().houses) for (const [a,b,c,d] of LANES) assert.ok(h.u+h.w/2 <= a+.01 || h.u-h.w/2 >= c-.01 || h.v+h.d/2 <= b+.01 || h.v-h.d/2 >= d-.01)
  const way = ['gate','well','rialto','first','second','mark','third','lam'].map(k => places[k])
  let far = 0
  for (let k = 1; k < way.length; k++) {
    const [a,b] = way[k-1], [c,d] = way[k]
    look((a+c)/2,(b+d)/2)
    const r = ground.route(a,b,c,d,16000)
    assert.ok(r,'no way: '+k)
    let l = 0, x = a, z = b
    for (let n = 0; n < r.length; n += 2) { l += Math.hypot(r[n]-x,r[n+1]-z); x = r[n]; z = r[n+1] }
    assert.ok(l < Math.abs(a-c)+Math.abs(b-d)+12,`roundabout: ${k} ${l}`)
    far += l
  }
  assert.ok(far < 720,`${far}`)
  // From the canal gates to the great square, for who takes Lâm by the road.
  const [a,b] = places.locks, [c,d] = places.mark
  look((a+c)/2,(b+d)/2)
  assert.ok(ground.route(a,b,c,d,16000))
})

test('wherever a fight is there is cover within reach', () => {
  // A dozen metres at most from anywhere open round the place to something
  // at least waist high, on the squares themselves.
  const cover = shapes.filter(s => (s.tag === 'post' || s.tag === 'building' || s.tag === 'rail') && s.y+s.h/2 > -18.4 && s.y-s.h/2 < -18.9)
  for (const [u0,v0,u1,v1] of [[338,42,366,65],[326,146,386,168],[242,374,372,424],[242,340,360,354],[240,444,372,466],[318,508,360,534]]) {
    look(X0+(u0+u1)/2,Z0+(v0+v1)/2)
    for (let u = u0; u <= u1; u += 4) for (let v = v0; v <= v1; v += 4) {
      const x = X0+u, z = Z0+v
      if (!ground.open(Math.floor(x),Math.floor(z))) continue
      const near = Math.min(...cover.map(s => { const c = Math.cos(s.yaw||0), q = Math.sin(s.yaw||0), a = (x-s.x)*c-(z-s.z)*q, b = (x-s.x)*q+(z-s.z)*c; return Math.hypot(Math.max(0,Math.abs(a)-s.w/2),Math.max(0,Math.abs(b)-s.d/2)) }))
      assert.ok(near < 10,`${u} ${v}: ${near}`)
    }
  }
})

test('every fight can be come at from two sides', () => {
  // With the way he came by shut, there is another.
  for (const [at,from,shut] of [['well',[330,93],[356,68]],['mark',[320,345],[367,364]],['mark',[320,470],[366,436]],['lam',[330,470],[360,492]]]) {
    const [x,z] = places[at], u = X0+from[0], v = Z0+from[1]
    look((x+u)/2,(z+v)/2)
    const one = ground.route(u,v,x,z,16000)
    assert.ok(one,at)
    const wall = {x:X0+shut[0],y:-17,z:Z0+shut[1],w:14,h:8,d:1.2,yaw:0,tag:'building'}
    const more = geometry({shapes:[...shapes,wall]},new Vector3()), other = createGround(more,body(more,water),HILLS)
    for (let n = 0; n < 400; n++) other.step(new Vector3((x+u)/2,0,(z+v)/2))
    assert.ok(other.route(u,v,x,z,16000),`${at}: only one way`)
  }
})

test('nobody falls off a bridge, and whoever is in the water can climb out', () => {
  const motor = createMarch({shapes,crossing:true,edges:[],waterAt:water},{ready:false,sights:false}), p = motor.position
  let t = 0
  const go = (x,z,most,done) => { for (let i = 0; i < most*60; i++) { motor.step(t += 1/60,1/60,{y:1,run:true},Math.atan2(-(x-p.x),-(z-p.z))); if (done()) return true } return false }
  // Straight at the parapet from the middle of each bridge.
  for (const [a,c] of CROSSINGS) {
    const x = X0+(a[0]+c[0])/2, z = Z0+(a[1]+c[1])/2, l = Math.hypot(c[0]-a[0],c[1]-a[1]), nx = (c[1]-a[1])/l, nz = -(c[0]-a[0])/l
    for (const s of [1,-1]) { motor.reset([x,-8,z]); go(x,z,1.5,() => motor.action.mode === 'ground'); go(x+nx*s*40,z+nz*s*40,2,() => false); assert.ok(p.y > -20 && motor.action.mode !== 'swim',`${a}: ${p.y}`) }
  }
  const all = stairs(islands(),CROSSINGS), route = all.filter(s => s.u > 230 && s.v < 520)
  assert.ok(route.length > 50)
  for (const s of route) {
    const c = Math.cos(s.yaw), q = Math.sin(s.yaw), way = s.canal ? s.side : s.side*Math.sign(Math.round(-q) || 1), at = (x,z) => [X0+s.u+x*c+z*q,Z0+s.v-x*q+z*c], x = way*(s.canal ? 1.55 : .95)
    const [fx,fz] = at(x,3.4), [hx,hz] = at(x,-2.6)
    motor.reset([fx,-22.9,fz])
    assert.ok(go(hx,hz,9,() => p.y > -19.35 && motor.action.mode !== 'swim'),`${s.u} ${s.v}: ${p.y}`)
  }
})
