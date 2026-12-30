// What blows up under fire: the cars parked along the kerbs, and the drums
// (drums.js). A car takes some ten rounds, smokes, catches fire, and goes up
// two or three seconds later; whoever is near is hurt, the player too, and
// what stands close by may catch from it. The shell burns out where it
// stood and is towed off once no one is looking.
import * as T from 'three'
import {envelope,cabins} from '../world/street/fleet.js'
import {make} from './body.js'

export const CAR = 100, ROUND = [9,11.5], CORE = 3, REACH = 8, POWER = 95
const CELL = 16, ROAD = -19.2, CHAIN = 3, ALIGHT = 5, BURNS = 16, LEFT = 45, BACK = 60
const any = (a,b) => a+(b-a)*Math.random()
const {clamp} = T.MathUtils

// The harm done `d` metres from a blast `size` across (1: a car's).
export const harm = (d, size = 1) => POWER*(d <= CORE*size ? 1 : clamp((REACH*size-d)/((REACH-CORE)*size),0,1))

// The parked cars by where they stand: at(point) is the one a round has
// struck, near(x, z, r) those about.
export function lot(cars, sizeOf) {
  const cells = new Map(), where = new Map()
  // Put down where it stands now: some are driven about (drive.js).
  function file(car) {
    const key = Math.floor(car.x/CELL)+','+Math.floor(car.z/CELL), was = where.get(car)
    if (was === key) return
    if (was) cells.get(was).splice(cells.get(was).indexOf(car),1)
    if (!cells.has(key)) cells.set(key,[])
    cells.get(key).push(car)
    where.set(car,key)
  }
  cars.forEach(file)
  function near(x, z, r) {
    const found = []
    for (let i = Math.floor((x-r)/CELL); i <= Math.floor((x+r)/CELL); i++) for (let j = Math.floor((z-r)/CELL); j <= Math.floor((z+r)/CELL); j++)
      for (const car of cells.get(i+','+j) ?? []) if (Math.hypot(car.x-x,car.z-z) <= r) found.push(car)
    return found
  }
  function at(p, slack = .12) {
    for (const car of near(p.x,p.z,7)) {
      const [w,h,d] = sizeOf(car.type), x = p.x-car.x, z = p.z-car.z, y = ROAD+(car.lift || 0)
      if (p.y < y+h+slack && p.y > y-.3 && Math.abs(x*car.dz-z*car.dx) < w/2+slack && Math.abs(x*car.dx+z*car.dz) < d/2+slack) return car
    }
    return null
  }
  return {near,at,file}
}

/* `hit(prey, dead)`: battle.js's count of the men brought down. */
export function createWrecks({ctx, motor, lens, foes, player, drums, blaze, hit, say}) {
  const models = ctx.mapTraffic?.models ?? {}, sizeOf = type => models[type]?.size ?? envelope[type], cabinOf = type => models[type]?.cabin ?? cabins[type]
  const cars = lot(ctx.mapTraffic?.parked ?? [],sizeOf), {geo} = motor
  // Cars that are not as they were: car -> what has become of it.
  const book = new Map(), due = []
  const a = new T.Vector3(), b = new T.Vector3(), way = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1,1,1)
  let check = 0
  // Playing together: every machine has the same cars, and is told of what
  // was done to them elsewhere, by where they first stood.
  const keyOf = car => (car.loose?.home ?? [car.x,car.z]).slice(0,2).map(v => Math.round(v*10)/10)
  function find([x, z]) {
    return ctx.loose?.find(c => Math.hypot(c.loose.home[0]-x,c.loose.home[1]-z) < .3) ?? cars.near(x,z,.4).find(c => !c.loose) ?? null
  }
  // The same chance for the same car, at every machine.
  const chance = (car, salt, a, b) => { const [x,z] = keyOf(car), n = Math.sin(x*12.9898+z*78.233+salt*37.719)*43758.5453; return a+(b-a)*(n-Math.floor(n)) }

  const fresh = car => { let s = book.get(car); if (!s) book.set(car,s = {state:'hit',hp:CAR,t:0,chain:0,solids:[]}); return s }
  const middle = (car, up = .8) => new T.Vector3(car.x,ROAD+(car.lift || 0)+up,car.z)
  const loud = (name, at, reach = 260) => {
    const eye = ctx.camera.position, d = at.distanceTo(eye), l = Math.hypot(at.x-eye.x,at.z-eye.z) || 1
    say(name,Math.max(0,1-d/reach),((at.x-eye.x)*Math.cos(lens.yaw)-(at.z-eye.z)*Math.sin(lens.yaw))/l*Math.min(1,l/6))
  }
  function hurt(car, damage, chain = 0) {
    wrecks.told?.({car:keyOf(car),damage:Math.round(damage*10)/10,chain})
    harmed(car,damage,chain)
  }
  function harmed(car, damage, chain = 0) {
    const s = fresh(car)
    if (s.state !== 'hit' || (s.hp -= damage/make(car.type).armour) > 0) return
    // No more than a few alight at once; the next one waits at its last.
    if (chain && [...book.values()].filter(o => o.state === 'fire').length >= ALIGHT) { s.hp = 1; return }
    Object.assign(s,{state:'fire',t:0,chain,fuse:chain ? chance(car,1,.7,1.7) : chance(car,2,2.2,3)})
    loud('ignite',middle(car),120)
  }
  function dent(drum, damage) { if ((drum.hp -= damage) <= 0 && !drum.due) { drum.due = true; due.push({drum,t:.08,chain:0}) } }
  // A round of the player's in the city at `at`. Whether it struck one of these.
  // `power`: of the gun, against the first rifle's.
  function struck(at, power = 1) {
    const drum = drums.struck(at)
    if (drum) {
      const damage = any(...ROUND)*power
      wrecks.told?.({drum:[at.x,at.y,at.z],damage})
      dent(drum,damage)
      return true
    }
    const car = cars.at(at)
    if (!car || car.gone) return false
    hurt(car,any(...ROUND)*power)
    return true
  }

  // Whether the city stands between a blast and a man: what blew up itself
  // does not count, so the last stretch of the way is left out.
  const sheltered = (from, to, own) => { const l = from.distanceTo(to); return l > own && geo.cast(to,b.copy(from).sub(to).multiplyScalar((l-own)/l).add(to),.03,false) < l-own-.05 }
  let bangs = 0
  // One that came of something thrown: every machine has it, and of the men
  // only the one that runs them counts what it did. `foe`: a tank's shell
  // (tank.js), which hurts the squad alone, and by that share of its harm.
  // `trap`: one of theirs that lay on the way (story/traps.js): it does the
  // squad that share of harm and their own men all of it, but nothing to who
  // is held or led out, nor to a post's things.
  // `whom`: the player at another machine who walked into it. There he is some
  // paces on by the time he hears of it, and pays what it costs here all the same.
  function burst(at, size, chain, foe = 0, trap = 0, whom = 0) {
    wrecks.told?.({burst:[at.x,at.y,at.z],size,chain,...foe && {foe},...trap && {trap:Math.round(trap*100)/100},...whom && {whom}})
    blast(at,size,chain,true,foe,trap)
  }
  // Of what was done at another machine. `mine`: whether the men count as
  // the player's; `me`: who is asked for by `whom`.
  function hear(o, mine = true, me = 0) {
    if (o.car) { const car = find(o.car); if (car && !car.gone) harmed(car,o.damage,o.chain) }
    else if (o.drum) { const drum = drums.struck(a.fromArray(o.drum)); if (drum) dent(drum,o.damage) }
    else if (o.burst) blast(new T.Vector3().fromArray(o.burst),o.size,o.chain,mine,o.foe,o.trap,!!o.whom && o.whom === me)
  }
  function blast(at, size, chain, mine = true, foe = 0, trap = 0, full = false) {
    bangs++
    blaze.boom(at,ROAD,size)
    loud('blast',at)
    const own = size > .8 ? 2.7 : .6
    const felt = p => {
      a.copy(p).setY(p.y+1.1)
      const h = harm(a.distanceTo(at),size)
      return h && sheltered(at,a,own) ? h*.2 : h
    }
    wrecks.felt?.(at,size,foe || trap)
    if (!foes.following && !foe) for (const man of foes.men) {
      if (!man.on || man.dead) continue
      const p = man.march.position, h = felt(p)
      if (h < 2) continue
      way.subVectors(p,at).setY(.6).normalize().multiplyScalar(1.2+h/50)
      hit({man,part:'blast'},foes.wound({man,damage:h*1.15*(man.lord ? 1 : 1+(foes.hardy-1)*Math.min(1,h/POWER)**3),at:p.clone().setY(p.y+.9)},way),mine)
    }
    const p = motor.position, h = (full ? POWER : felt(p))*(foe || trap || 1), d = p.distanceTo(at)
    if (h >= 1) player.struck(h,{march:{position:at.clone()}},'blast')
    const jolt = clamp(1-d/45,0,1)**2*size
    lens.kick(.05*jolt,(Math.random()-.5)*.05*jolt)
    if (chain >= CHAIN) return
    for (const car of cars.near(at.x,at.z,7.5*size)) {
      const l = Math.hypot(car.x-at.x,car.z-at.z)
      if (l > .1 && !car.gone) harmed(car,CAR*(1.75-l/(8*size))*chance(car,3,.7,1.1),chain+1)
    }
    for (const drum of [...drums.list]) if (!drum.due && drum.p.distanceTo(at) < 5.5*size) { drum.due = true; due.push({drum,t:any(.12,.5),chain:chain+1}) }
  }

  const hide = s => { for (const o of s.solids) { o.s.minY = 1e6; o.s.maxY = -1e6 } }
  const seen = p => { b.copy(p).sub(ctx.camera.position); const l = b.length(); return l < 6 || b.dot(way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)) > l*.45 }
  function restore(car, s = book.get(car)) {
    for (const o of s.solids) { o.s.minY = o.low; o.s.maxY = o.high }
    car.gone = car.burnt = false
    car.toss = null
    book.delete(car)
  }
  // The solids of a car towed off, wherever its tile has made them anew.
  function clearAway(car, s) {
    if (car.loose) return
    for (const o of geo.query(car.x-3,car.z-3,car.x+3,car.z+3,[],ROAD,ROAD+4)) {
      if (o.tag !== 'parked' || Math.hypot(o.x-car.x,o.z-car.z) > 1) continue
      s.solids.push({s:o,low:o.minY,high:o.maxY})
    }
    hide(s)
  }
  // Up off its wheels, over a little, and down on its rims.
  function toss(car, s) {
    const t = Math.min(s.t,1.1), up = Math.max(0,4.6*t-7.2*t*t), done = Math.min(1,t/.64)
    e.set(s.pitch*Math.sin(done*Math.PI)+s.rest*done,0,s.roll*Math.sin(done*Math.PI)+s.lean*done)
    car.toss.compose(a.set(0,up-.13*done+(car.lift || 0),0),q.setFromEuler(e),one)
  }

  function step(dt) {
    drums.step(dt,motor.position,seen)
    for (let k = due.length-1; k >= 0; k--) {
      const d = due[k]
      if ((d.t -= dt) > 0) continue
      due.splice(k,1)
      if (d.drum.gone) continue
      drums.lose(d.drum)
      blast(d.drum.p.clone().setY(d.drum.p.y+.5),.68,d.chain)
    }
    const look = (check -= dt) <= 0
    if (look) check = .4
    for (const [car,s] of [...book]) {
      s.t += dt
      const far = Math.hypot(car.x-motor.position.x,car.z-motor.position.z)
      if (s.state === 'hit') {
        if (s.hp < 50 && far < 120) blaze.burn(middle(car,1),dt,0,2.6,car.dx,car.dz)
        if (far > 200 && !car.loose) restore(car,s)
      } else if (s.state === 'fire') {
        blaze.burn(middle(car,1),dt,.5+.5*Math.min(1,s.t/1.5),2.8,car.dx,car.dz)
        if (s.t < s.fuse) continue
        const side = Math.random() < .5 ? -1 : 1
        Object.assign(s,{state:'wreck',t:0,pitch:any(-.16,.16),roll:side*any(.12,.34),rest:any(-.025,.025),lean:any(-.035,.035)})
        car.burnt = true
        car.toss = new T.Matrix4()
        blast(middle(car),1,s.chain)
        // No one gets out of one that goes up under him.
        if (car.loose?.mine) player.struck(1e3,{march:{position:middle(car).clone().add(a.set(car.dx,0,car.dz))}})
      } else if (s.state === 'wreck') {
        if (s.t < 1.2) toss(car,s)
        if (s.t < BURNS && far < 130) blaze.burn(middle(car,.85),dt,1-s.t/BURNS,2.8,car.dx,car.dz)
        if (look && s.t > LEFT && (!seen(middle(car)) || far > 90) && far > 9) {
          car.gone = true
          Object.assign(s,{state:'gone',t:0})
          clearAway(car,s)
        }
      } else if (look) {
        if (far < 130) clearAway(car,s)
        // Another is parked there by the time he comes back this way.
        if (s.t > BACK && far > 150 && !car.loose) restore(car,s)
      }
    }
    blaze.draw(dt)
  }
  // `stay`: the squad is back at the start of its task. What was knocked about
  // stays so, and what was burning has burnt out.
  function reset(stay = false) {
    for (const [car,s] of [...book]) {
      if (!stay) restore(car,s)
      else if (s.state === 'fire') { Object.assign(s,{state:'wreck',t:BURNS,pitch:0,roll:0,rest:0,lean:0}); car.burnt = true; car.toss = new T.Matrix4(); toss(car,s) }
    }
    due.length = 0
    drums.reset()
    blaze.clear()
  }
  const wrecks = {told:null,felt:null,burst,hear,find,keyOf,get bangs() { return bangs },struck,step,reset,blast,cars,book,hurt,restore,sizeOf,cabinOf}
  return wrecks
}
