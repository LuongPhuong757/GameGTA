import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {CUT,HARM,REACH,THROWN,dagger,drop,glide,loose,thrown,unaware,within,createKnife} from '../src/ordnance/knife.js'
import {STEP} from '../src/ordnance/flight.js'

const V = (x,y,z) => new T.Vector3(x,y,z)
// A floor at 0 and a wall at z = -20.
const planes = [[V(0,1,0),0],[V(0,0,1),-20]]
const wall = (o, d, most) => {
  let best = null
  for (const [n,c] of planes) {
    const into = d.dot(n), t = (c-o.dot(n))/into
    if (into < 0 && t >= -1e-9 && t <= most && (!best || t < best.d)) best = {d:Math.max(0,t),n}
  }
  return best
}
const floor = () => 0, none = () => null
const run = (o, man = none) => { let prey = null; for (let n = 0; n < 2000 && !o.rest && !o.lost; n++) { glide(o,wall,man,floor); prey ??= o.prey; assert.ok(o.p.y > -.05 && o.p.z > -20.05,'it went through') } return prey }
const guard = (x, z, yaw = 0, more = {}) => ({on:true,dead:false,safe:false,hp:100,calm:false,daze:0,flinch:0,yaw,march:{position:V(x,0,z)},...more})

test('it goes where it was aimed, near or far', () => {
  for (const to of [V(0,1.2,-4),V(3,1.5,-18),V(-2,.6,-12),V(0,1.4,-19)]) {
    const from = V(.2,1.7,0), o = thrown(from,loose(from,to))
    let least = Infinity
    while (!o.rest && !o.lost) { const was = o.p.clone(); glide(o,wall,none,floor); least = Math.min(least,new T.Line3(was,o.p).closestPointToPoint(to,true,V(0,0,0)).distanceTo(to)) }
    assert.ok(least < .04,least)
  }
})

test('it sticks in a wall he can reach, and falls from one he cannot', () => {
  const low = thrown(V(0,1.7,0),loose(V(0,1.7,0),V(0,1.3,-20)))
  run(low)
  assert.ok(low.rest && !low.lies && Math.abs(low.p.y-1.3) < .1 && low.p.z < -19.9)
  const high = thrown(V(0,1.7,0),loose(V(0,1.7,0),V(0,9,-20)))
  run(high)
  assert.ok(high.rest && high.lies && high.p.y < .1 && high.p.z < -17)
  // What it was in drives off: down it comes.
  drop(low)
  planes.pop()
  run(low)
  planes.push([V(0,0,1),-20])
  assert.ok(low.rest && low.lies && low.p.y < .1)
})

test('it strikes a man once, and lies at his feet', () => {
  let asked = 0
  const man = (o, d, most) => { const t = (-10-o.z)/d.z; asked++; return t >= 0 && t <= most ? {d:t,man:1,part:'body'} : null }
  const o = thrown(V(0,1.7,0),loose(V(0,1.7,0),V(0,1.2,-10)))
  assert.equal(run(o,man).man,1)
  const before = asked
  assert.ok(o.lies && Math.hypot(o.p.x,o.p.z+10) < 3 && asked === before)
})

test('out over the water, or off the edge of all things, it is lost', () => {
  const o = thrown(V(0,1.7,0),loose(V(0,1.7,0),V(0,0,-6)))
  while (!o.rest && !o.lost) glide(o,wall,none,() => null)
  assert.ok(o.lost)
  const up = thrown(V(0,1.7,0),V(0,40,0))
  for (let n = 0; n < 500; n++) glide(up,none,none,none)
  assert.ok(up.lost)
})

test('a cut reaches the nearest before him, not one behind him, far off or past a wall', () => {
  const men = [guard(0,-1.9),guard(.3,-1.2),guard(0,1),guard(0,-4)]
  assert.equal(within(men,V(0,0,0),0),men[1])
  men[1].dead = true
  assert.equal(within(men,V(0,0,0),0),men[0])
  assert.equal(within(men,V(0,0,0),0,() => false),null)
  assert.equal(within(men,V(0,0,0),Math.PI),men[2])
  men[0].safe = true
  assert.equal(within(men,V(0,0,0),0),null)
  assert.ok(REACH > 1.8 && REACH < 3)
})

test('from behind, or unseen, one cut is enough; from before him it takes two', () => {
  // He looks along -z.
  const man = guard(0,0,0)
  assert.equal(unaware(man,V(0,0,-2)),false)
  assert.equal(unaware(man,V(0,0,2)),true)
  assert.equal(unaware({...man,calm:true},V(0,0,-2)),true)
  assert.equal(unaware({...man,daze:1},V(0,0,-2)),true)
  assert.ok(HARM.unseen*.92 > 100 && HARM.front*1.08 < 100 && HARM.front*2*.92 > 100)
  assert.ok(THROWN.body*.92 > 100 && THROWN.limb < 100)
})

function stage() {
  const men = [guard(0,-1.6)], said = [], told = []
  const scene = new T.Group(), ctx = {scene,camera:new T.PerspectiveCamera()}
  const motor = {position:V(0,0,0),geo:{cast:(a,b) => a.distanceTo(b)},feet:{below:() => ({y:0})},street:() => 0}
  const arms = {point:V(0,1.2,-15),reload:.4}, battle = {hit(prey, dead) { if (dead) prey.man.dead = true }}, player = {down:false}
  const foes = {men,hardy:1,wound:({man,damage}) => (man.hp -= damage) <= 0,
    meet:(o, d, most) => { for (const m of men) { if (!m.on || m.dead) continue; const t = (m.march.position.z-o.z)/d.z; if (t >= 0 && t <= most && Math.abs(o.x+d.x*t-m.march.position.x) < .3) return {d:t,man:m,part:'body',damage:34,at:o.clone().addScaledVector(d,t)} } return null }}
  let free = true
  const calls = []
  const knife = createKnife({ctx,motor,lens:{yaw:0,kick() {}},arms,figure:{root:new T.Group()},foes,battle,player,say:n => said.push(n),loud() {},material:new T.MeshBasicMaterial(),trace:wall,
    origin:() => V(.2,1.7,-.2),free:() => free,gone:() => calls.push('gone'),back:() => calls.push('back')})
  knife.told = o => told.push(o)
  const tick = (input, n = 1) => { let back; for (let k = 0; k < n; k++) { back = knife.ready(STEP,{trigger:0,sights:0,run:0,...input}); knife.step(STEP) } return back }
  return {knife,men,motor,arms,battle,player,said,told,calls,tick,free:v => free = v}
}

test('a short press cuts and a second one brings him down; the gun is silent meanwhile', () => {
  const {knife,men,tick,said} = stage()
  men[0].yaw = Math.PI
  tick({trigger:1},3); tick({})
  assert.ok(knife.busy && knife.slash >= 0)
  assert.equal(tick({trigger:1}).trigger,0)
  tick({},Math.ceil(CUT/STEP)+1)
  assert.ok(!knife.busy && !men[0].dead && men[0].flinch > .5)
  tick({trigger:1},3); tick({},Math.ceil(CUT/STEP)+2)
  assert.ok(men[0].dead && said.filter(n => n === 'stab').length === 2)
})

test('held it is aimed, let go it is thrown; he has none till he comes for it', () => {
  const {knife,men,motor,told,tick,battle,calls,free} = stage()
  men[0].march.position.set(.1,0,-15)
  tick({trigger:1},30)
  assert.ok(knife.held && knife.home)
  tick({},90)
  assert.ok(men[0].dead && !knife.home && told.length === 1 && told[0].kind === 'knife')
  assert.ok(knife.flying.rest && knife.flying.p.distanceTo(V(0,0,-15)) < 4)
  // His gun is up again, and there is nothing to cut with.
  assert.deepEqual(calls,['gone'])
  free(false)
  tick({trigger:1},3); tick({},2)
  assert.ok(!knife.busy)
  motor.position.copy(knife.flying.p).setY(0)
  tick({},2)
  assert.ok(knife.home && /nhặt lại/.test(battle.news.head))
  assert.deepEqual(calls,['gone','back'])
})

test('the other button puts it away again, and one too far off is made up for', () => {
  const {knife,men,motor,tick} = stage()
  men[0].on = false
  tick({trigger:1},30); tick({trigger:1,sights:1},2)
  assert.ok(!knife.held)
  tick({trigger:1},30); tick({},40)
  assert.ok(knife.home && !knife.busy)
  tick({trigger:1},30); tick({},90)
  assert.ok(!knife.home)
  motor.position.set(0,0,80)
  tick({},2)
  assert.ok(knife.home)
})

test('down, or with his hands full, he does not reach for it', () => {
  const {knife,tick,free} = stage()
  free(false)
  tick({trigger:1},30); tick({},3)
  assert.ok(!knife.busy)
})

test('its shape is one whole with a part for every point', () => {
  const g = dagger()
  assert.equal(g.attributes.part.count,g.attributes.position.count)
  g.computeBoundingBox()
  assert.ok(g.boundingBox.max.y > .2 && g.boundingBox.min.y < -.05)
})
