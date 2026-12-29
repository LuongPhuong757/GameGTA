// Cars for the taking: any that stands in the city (island/traffic/
// deserted.js). One he takes or runs into leaves its place and is a body of
// its own (`car.loose`, body.js) till no one is looking, when it goes back
// to where it belongs. Five seats: who has the first drives, the others
// ride, and shoot out of the window. With `wheel` the driver does too, one
// hand on the wheel, and less well. A car may have someone else at the wheel:
// `loose.pilot`, (dt) → the keys, or null to brake (hounds.js).
import * as T from 'three'
import {asphalt} from '../world/street/map.js'
import {createTrack} from '../squad/track.js'
import {roll,advance,rounds,inside,strike,make} from './body.js'
import {HARSH} from './growth.js'

// What knocks leave of a car, of 100: it smokes from 50 down.
export const WORN = 35
export const knock = (hp, damage, armour = 1) => Math.max(0,Math.min(damage,(hp-WORN)*armour))
const MOST = 24, REACH = 1.75, HIT = 5, KILL = 12.5
const {clamp} = T.MathUtils
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
// How far a point is from a car's side.
export function beside(car, [w,,d], x, z) {
  const px = x-car.x, pz = z-car.z
  return Math.hypot(Math.max(0,Math.abs(px*car.dz-pz*car.dx)-w/2),Math.max(0,Math.abs(px*car.dx+pz*car.dz)-d/2))
}
// Where those in a car are when they shoot: [to the left, forward, up from
// the road], the driver first. In a car they lean out of the windows; on a
// truck or a bus they stand on the steps; the fifth in a car is up through
// the roof.
export function seats(type, [w,,d]) {
  const high = type === 'truck' || type === 'bus', u = high ? w/2+.2 : w/2-.1, y = high ? .45 : .15
  const front = type === 'truck' ? d/2-1.6 : type === 'bus' ? d/2-1.3 : .3, back = type === 'bus' ? -1.5 : -.65
  return type === 'truck' ? [[u,front,y],[-u,front,y],[.6,-d/2-.25,.5],[-.6,-d/2-.25,.5],[u,front-1.7,y]]
    : [[u,front,y],[-u,front,y],[-u,back,y],[u,back,y],type === 'bus' ? [-u,back-1.6,y] : [.02,back,.62]]
}
// What a car does to a man it strikes, by its speed: nothing at a crawl.
export const ram = v => v < HIT ? 0 : v < KILL ? 40+50*(v-HIT)/(KILL-HIT) : 1e3

// The bodies of the loose cars among the city's movers, always as many
// (drums.js). Before the march is made.
export function looseSolids(ctx) {
  const none = {x:0,y:-900,z:0,w:.1,h:.1,d:.1,r:0,yaw:0,tag:'parked',vx:0,vz:0,omega:0,grip:false}
  const slots = Array.from({length:MOST*2},() => ({...none})), before = ctx.movers
  ctx.movers = (t,p) => slots.concat(before ? before(t,p) : [])
  return {slots,clear:k => Object.assign(slots[k],none)}
}

// `me`: this player's name among those in a car's seats.
export function createDrive({ctx, motor, lens, arms, foes, player, wrecks, drums, solids, battle, say, voice, wheel = false, me = 0}) {
  const {geo,feet,position:p} = motor, {cars,sizeOf,cabinOf} = wrecks, loose = ctx.loose = []
  const drive = {on:false,car:null,seat:-1,near:null,speed:0,loose,step,toggle,swap,leave,reset,struck,free,states,heed,seated,back:car => { if (car.loose) home(car) },crew:null,rename(id) { if (drive.on) drive.car.loose.seats[drive.seat] = id; me = id },
    // At the wheel; or in another seat, with his hands free.
    get steering() { return drive.on && drive.seat === 0 }, get riding() { return drive.on && drive.seat > 0 },
    // Whether he may fire from where he sits.
    get armed() { return drive.on && (wheel || drive.seat > 0) },
    get health() { return drive.car ? Math.max(0,wrecks.book.get(drive.car)?.hp ?? 100) : 0 },
    get burning() { return !!drive.car && wrecks.book.get(drive.car)?.state === 'fire' }}
  const eye = new T.Vector3(), pivot = new T.Vector3(), way = new T.Vector3(), a = new T.Vector3(), e = new T.Euler(), q = new T.Quaternion(), one = new T.Vector3(1,1,1)
  let clock = 0, now = 0, look = 0, asked = false, changed = false, idle = 0, arm = 6, out = 0, over = 0, screech = -1, crashed = -1, backYaw = 0, backPitch = 0, threat = null
  const list = []
  // The car each of the squad was last in: it stays where it was left, however
  // far off he is.
  const last = new Map(), waits = car => [...last.values()].includes(car) && !car.gone && !car.burnt

  const seen = (x, z) => { a.set(x-ctx.camera.position.x,0,z-ctx.camera.position.z); const l = a.length(); way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize(); return l < 8 || l < 260 && a.dot(way) > l*.35 }
  const off = (x, z) => Math.hypot(x-p.x,z-p.z)
  const floor = (x, z, y) => feet.below(x,y+.3,z,3)?.y ?? null

  // Off its place.
  function free(car, must = false) {
    if (car.loose) return car.loose
    if (loose.length >= MOST) {
      const old = must && loose.filter(c => !c.loose.pilot && !c.loose.seats.some(s => s !== null)).sort((c,d) => waits(c)-waits(d) || off(d.x,d.z)-off(c.x,c.z))[0]
      if (!old) return null
      home(old)
    }
    car.loose = {vx:0,vz:0,spin:0,steer:0,f:0,travel:0,brake:0,slip:0,pull:0,dip:0,lean:0,tip:0,y:floor(car.x,car.z,asphalt+.3) ?? asphalt,
      size:sizeOf(car.type),home:[car.x,car.z,car.dx,car.dz],solids:[],since:clock,kept:false,seats:Array(5).fill(null),mine:false,driven:false,pilot:null,knock:0,far:null,told:-9,stirred:clock}
    shut(car)
    loose.push(car)
    return car.loose
  }
  // Its old place no longer stops anyone, however often the ground there is
  // made anew.
  function shut(car) {
    const [x,z] = car.loose.home
    for (const s of geo.query(x-3,z-3,x+3,z+3,[],asphalt,asphalt+4)) {
      if (s.tag !== 'parked' || s.dynamic || Math.hypot(s.x-x,s.z-z) > 1) continue
      car.loose.solids.push({s,low:s.minY,high:s.maxY})
      s.minY = 1e6; s.maxY = -1e6
    }
  }
  function home(car) {
    const l = car.loose
    loose.splice(loose.indexOf(car),1)
    if (wrecks.book.has(car)) wrecks.restore(car)
    for (const o of l.solids) { o.s.minY = o.low; o.s.maxY = o.high }
    car.loose = car.toss = null
    car.lift = 0
    ;[car.x,car.z,car.dx,car.dz] = l.home
    cars.file(car)
  }

  // ---- in and out -----------------------------------------------------
  const sound = car => { const s = wrecks.book.get(car); return !car.gone && !car.burnt && (!s || s.state === 'hit') }
  function nearest() {
    if (player.down || motor.action.mode === 'swim' || p.y > asphalt+3.6 || p.y < asphalt-.6) return null
    let best = null, least = REACH
    for (const car of cars.near(p.x,p.z,9)) {
      const d = beside(car,sizeOf(car.type),p.x,p.z)
      if (d < least && sound(car) && (!car.loose || !car.loose.pilot && car.loose.seats.includes(null))) { best = car; least = d }
    }
    return best
  }
  function toggle() {
    if (drive.on) return leave()
    const car = nearest(), l = car && free(car,true)
    if (!l) return
    l.kept = l.mine = true
    last.set(me,car)
    Object.assign(drive,{on:true,car,near:null})
    sit(l.seats.indexOf(null))
    look = 1; arm = 4; idle = backYaw = backPitch = 0
    say('door')
    seat()
  }
  function sit(k) {
    const l = drive.car.loose
    if (drive.seat >= 0) l.seats[drive.seat] = null
    l.seats[k] = me
    l.driven = l.seats[0] !== null
    drive.seat = k
    hum(k === 0)
  }
  // The next seat no one has.
  function swap() {
    if (!drive.on) return
    const {seats:s} = drive.car.loose
    for (let n = 1; n < s.length; n++) { const k = (drive.seat+n)%s.length; if (s[k] === null) { say('swap'); sit(k); idle = 0; return } }
  }
  function seat(dt = 0, aim = 0) {
    const {car} = drive, l = car.loose, yaw = Math.atan2(car.dx,car.dz)
    if (drive.seat || drive.armed && arms.ready) {
      const [u,v,y] = seats(car.type,l.size)[drive.seat]
      p.set(car.x+car.dz*u+car.dx*v,l.y+y,car.z-car.dx*u+car.dz*v)
      const want = arms.ready ? aim+Math.PI-.32 : yaw
      motor.yaw += wrap(want-motor.yaw)*(1-Math.exp(-12*dt))
    } else { p.set(car.x,l.y+.12,car.z); motor.yaw = yaw }
    motor.velocity.set(l.vx,0,l.vz)
    motor.runSpeed = 0
    Object.assign(motor.action,{mode:'ground',speed:0,twist:0,back:false,push:0,clearance:0,drop:0,support:null,boundary:false})
    drive.speed = Math.hypot(l.vx,l.vz)
  }
  function leave() {
    const {car} = drive
    if (!car) return
    const l = car.loose, [w,h,d] = l.size, fast = Math.hypot(l.vx,l.vz), side = w/2+.55
    const first = Math.sign(seats(car.type,l.size)[drive.seat][0]), spots = []
    for (const o of [.2,-1.1,1.3]) for (const s of [first,-first]) spots.push([s*side,o])
    spots.push([0,-d/2-.6],[0,d/2+.6])
    let to = null
    for (const [u,v] of spots) {
      const x = car.x+car.dz*u+car.dx*v, z = car.z-car.dx*u+car.dz*v, y = floor(x,z,l.y+.6)
      if (y === null || Math.abs(y-l.y) > .7 || !feet.clear(x,y+.04,z)) continue
      if (cars.near(x,z,8).some(c => c !== car && !c.gone && beside(c,sizeOf(c.type),x,z) < .36)) continue
      const from = new T.Vector3(car.x,l.y+1,car.z), at = new T.Vector3(x,y+1,z)
      if (geo.cast(from,at,.05,false) < from.distanceTo(at)-.1) continue
      to = [x,y+.04,z]
      break
    }
    l.seats[drive.seat] = null
    l.mine = false
    l.driven = l.seats[0] !== null
    l.since = clock
    Object.assign(drive,{on:false,car:null,seat:-1,speed:0})
    hum(false)
    place()
    motor.reset(to ?? [car.x,l.y+h+.05,car.z],Math.atan2(car.dx,car.dz),now)
    say('door')
    // Out of one that goes fast he falls.
    if (fast > 9 && !player.down) battle.struck((fast-9)*3,{march:{position:new T.Vector3(car.x,l.y,car.z)}})
  }
  // A round of theirs at someone in a car: its doors take more than half.
  function struck(damage, man) {
    if (!drive.on || !man.figure) return damage
    wrecks.hurt(drive.car,damage*1.1/HARSH)
    return damage*.4
  }

  // ---- on the road ----------------------------------------------------
  // Knocks cost the car, never who sits in it: they wear it down till it
  // smokes, and no further; only rounds and blasts can set it alight.
  function wear(car, damage) {
    const take = knock(wrecks.book.get(car)?.hp ?? 100,damage,make(car.type).armour)
    if (take) wrecks.hurt(car,take)
  }
  function crash(car, hard, other = null) {
    if (hard < 3.5) return
    const mine = car === drive.car || other === drive.car
    // For whoever else is at the wheel; he feels it most of a car that means it.
    for (const c of [car,other]) if (c?.loose) c.loose.knock = Math.max(c.loose.knock,hard*(mine ? 1.7 : 1))
    if (hard > 5) { wear(car,(hard-5)*1.9*(other ? make(other.type).ram : 1)); if (other) wear(other,(hard-5)*1.9*make(car.type).ram) }
    if (off(car.x,car.z) < 90 && clock-crashed > .12) { crashed = clock; say('crash',clamp(hard/18,.15,1)*(mine ? 1 : clamp(1-off(car.x,car.z)/90,0,1))) }
    if (!mine) return
    lens.kick(Math.min(.03,hard*.0016),(Math.random()-.5)*Math.min(.05,hard*.003))
  }
  function meet(car) {
    const l = car.loose, y = l.y
    for (const [x0,z0,r] of rounds(car,l.size)) {
      let x = x0, z = z0
      for (const s of geo.query(x-r,z-r,x+r,z+r,list,y+.45,y+1.25)) {
        if (s.player === false || s.tag === 'parked' || s.tag === 'car') continue
        if (geo.top(s,x,z) < y+.45 || geo.bottom(s,x,z,r) > y+1.25) continue
        const hit = geo.overlap(s,x,z,r)
        if (!hit) continue
        if (s.tag === 'drum' && Math.hypot(l.vx,l.vz) > 4) {
          const drum = drums.list.find(d => Math.hypot(d.p.x-s.x,d.p.z-s.z) < .1)
          // Knocked flying, not set off: that takes a round or a blast.
          if (drum) { drums.lose(drum); l.vx *= .9; l.vz *= .9; wear(car,4); say('crash',.35) }
          continue
        }
        const {nx,nz,depth} = hit
        car.x += nx*depth; car.z += nz*depth; x += nx*depth; z += nz*depth
        crash(car,strike(car,x-nx*r-car.x,z-nz*r-car.z,nx,nz))
      }
    }
  }
  function bump(car) {
    const l = car.loose
    for (const other of cars.near(car.x,car.z,l.size[2]/2+8)) {
      if (other === car || other.gone) continue
      const size = sizeOf(other.type)
      if (Math.hypot(other.x-car.x,other.z-car.z) > Math.hypot(l.size[0],l.size[2])/2+Math.hypot(size[0],size[2])/2) continue
      let deep = null
      for (const [x,z,r] of rounds(car,l.size)) { const hit = inside(other,size,x,z,r); if (hit && (!deep || hit.depth > deep.depth)) deep = {...hit,x:x-hit.nx*r,z:z-hit.nz*r} }
      if (!deep) continue
      const o = free(other), share = o ? make(other.type).mass/(make(car.type).mass+make(other.type).mass) : 1
      car.x += deep.nx*deep.depth*share; car.z += deep.nz*deep.depth*share
      if (o) { other.x -= deep.nx*deep.depth*(1-share); other.z -= deep.nz*deep.depth*(1-share); cars.file(other) }
      crash(car,strike(car,deep.x-car.x,deep.z-car.z,deep.nx,deep.nz,o && other,deep.x-other.x,deep.z-other.z),o ? other : null)
    }
  }
  // Men in the way: pushed aside at a crawl, hurt at a town's pace, and
  // brought down and thrown by one that comes fast.
  function mow(car) {
    const l = car.loose, v = Math.hypot(l.vx,l.vz)
    if (v < .5) return
    for (const man of foes.men) {
      const m = man.march.position
      if (!man.on || man.dead || man.aboard || l.pilot || Math.abs(m.y-l.y) > 1.6) continue
      const hit = inside(car,l.size,m.x,m.z,.32)
      if (!hit) continue
      const x = m.x+hit.nx*(hit.depth+.02), z = m.z+hit.nz*(hit.depth+.02)
      if (feet.clear(x,m.y+.04,z)) { m.x = x; m.z = z }
      const damage = ram(v)
      if (!damage || clock-(man.run ?? -9) < .7) continue
      man.run = clock
      battle.hit({man,part:'car'},foes.wound({man,part:'car',damage,at:m.clone().setY(m.y+.8)},new T.Vector3(l.vx,v*.5,l.vz).multiplyScalar(1/v).multiplyScalar(1+v/14)))
      say('thump')
      l.vx *= .92; l.vz *= .92
      if (car === drive.car) lens.kick(.008,0)
      wear(car,v < KILL ? 2 : 5)
    }
  }
  // Those who see it coming jump aside. Each man's march is asked through
  // here, so that foes.js need not know of cars.
  function wary(man) {
    const {march} = man, {step} = march
    march.wary = true
    let scare = 0
    march.step = (t, dt, input, yaw) => {
      const c = threat
      let go = null
      if (c && man.on && !man.dead) {
        const x = march.position.x-c.x, z = march.position.z-c.z, near = x*c.dx+z*c.dz-c.long, aside = x*c.dz-z*c.dx
        if (man.seen && near > 0 && near < c.v*1.7 && Math.abs(aside) < c.wide+1.1) {
          if ((scare += dt) > .5-.06*Math.min(4,man.skill ?? 1)) { const s = aside < 0 ? -1 : 1; go = [c.dz*s,-c.dx*s] }
        } else scare = 0
      }
      if (!go) return step(t,dt,input,yaw)
      const s = Math.sin(yaw), k = Math.cos(yaw)
      step(t,dt,{x:go[0]*k-go[1]*s,y:-go[0]*s-go[1]*k,run:true},yaw)
    }
  }
  function warn() {
    const car = drive.car, l = car?.loose
    threat = l && drive.speed > HIT ? {x:car.x,z:car.z,dx:l.vx/drive.speed,dz:l.vz/drive.speed,v:drive.speed,wide:l.size[0]/2,long:l.size[2]/2} : null
    if (threat) for (const man of foes.men) if (man.on && !man.march.wary) wary(man)
  }

  // ---- for those who play on other machines ----------------------------
  // Whoever drives a car, or was the last to, says where it is; the rest
  // only put it there. Everyone says for himself where he sits.
  const cut = v => Math.round(v*100)/100
  const afar = car => { const l = car.loose; return l.seats[0] !== null ? l.seats[0] !== me && !!l.far : clock-l.told < 1 }
  // The cars this machine is to tell of: those that move, and now and then
  // (`all`) those that have been.
  function states(all = false) {
    const list = []
    for (const car of loose) {
      const l = car.loose
      if (car.gone || afar(car) || l.elsewhere && l.seats[0] !== me) continue
      if (Math.hypot(l.vx,l.vz) > .05 || Math.abs(l.spin) > .02 || l.seats[0] === me) l.stirred = clock
      if (!all && clock-l.stirred > .6) continue
      list.push([...wrecks.keyOf(car),cut(car.x),cut(l.y),cut(car.z),Math.round(Math.atan2(car.dx,car.dz)*1000)/1000,cut(l.vx),cut(l.vz),cut(l.tip+l.dip),cut(l.lean),l.seats[0] === me ? 1 : 0])
    }
    return list
  }
  function heed(list, t, clockOf) {
    for (const [hx,hz,x,y,z,yaw,vx,vz,tip,lean] of list) {
      const car = wrecks.find([hx,hz])
      if (!car || car.gone || drive.car === car && drive.seat === 0) continue
      const l = free(car,true)
      if (!l) continue
      l.far ??= createTrack([3])
      l.far.push(t,[x,y,z,yaw,vx,vz,tip,lean])
      l.when = clockOf
      l.told = clock
      l.kept = l.elsewhere = true
    }
  }
  // `list`: [[id, key, seat], ...] of the teammates in cars.
  function seated(list) {
    for (const car of loose) for (let k = 0; k < 5; k++) if (car.loose.seats[k] !== null && car.loose.seats[k] !== me) car.loose.seats[k] = null
    for (const [id,key,k] of list) {
      const car = wrecks.find(key), l = car && !car.gone && free(car,true)
      if (!l) continue
      l.kept = true
      last.set(id,car)
      if (l.seats[k] === me) {
        // Two for one seat: the first of the squad has it.
        if (me < id) continue
        const other = [0,1,2,3,4].find(n => l.seats[n] === null && !list.some(o => o[2] === n && wrecks.find(o[1]) === car))
        if (other === undefined) { leave(); if (l.seats[k] === me) continue } else sit(other)
      }
      l.seats[k] = id
    }
    for (const car of loose) { const l = car.loose; l.driven = l.seats[0] !== null || !!l.pilot; if (l.seats[0] === me) { l.elsewhere = false; l.far = null } }
  }
  function carried(car, dt) {
    const l = car.loose, v = l.far?.at(l.when())
    if (!v) return
    car.x = v[0]; l.y = v[1]; car.z = v[2]
    car.dx = Math.sin(v[3]); car.dz = Math.cos(v[3])
    l.vx = v[4]; l.vz = v[5]; l.spin = 0; l.tip = v[6]; l.dip = 0; l.lean = v[7]
    l.f = l.vx*car.dx+l.vz*car.dz
    cars.file(car)
    car.lift = l.y-asphalt
    if (!car.burnt) (car.toss ??= new T.Matrix4()).compose(a.set(0,car.lift,0),q.setFromEuler(e.set(l.tip,0,l.lean)),one)
  }

  function move(car, dt, ask) {
    const l = car.loose
    if (!ask && afar(car)) return carried(car,dt)
    if (ask) { l.elsewhere = false; l.far = null }
    roll(car,dt,ask)
    const v = Math.hypot(l.vx,l.vz)
    if (v > .05 || Math.abs(l.spin) > .02 || ask) {
      const n = Math.max(1,Math.ceil(v*dt/.35))
      for (let k = 0; k < n; k++) {
        const {x,z} = car, h = l.size[2]*.42
        advance(car,dt/n)
        meet(car)
        bump(car)
        // Not into the water.
        if ([1,-1].some(s => floor(car.x+car.dx*h*s,car.z+car.dz*h*s,l.y+.2) === null)) { car.x = x; car.z = z; crash(car,v*.5); l.vx *= -.2; l.vz *= -.2 }
      }
      l.spin = clamp(l.spin,-4,4)
      cars.file(car)
      mow(car)
      const h = l.size[2]*.3, front = floor(car.x+car.dx*h,car.z+car.dz*h,l.y+.2) ?? l.y, back = floor(car.x-car.dx*h,car.z-car.dz*h,l.y+.2) ?? l.y
      const k = 1-Math.exp(-16*dt)
      l.y += ((front+back)/2-l.y)*k
      l.tip += (Math.atan2(back-front,2*h)-l.tip)*k
    }
    // The body leans on its springs.
    const s = 1-Math.exp(-7*dt)
    l.dip += (clamp(-l.pull*.0042,-.05,.055)-l.dip)*s
    l.lean += (clamp(l.spin*l.f*.0065,-.075,.075)-l.lean)*s
    car.lift = l.y-asphalt
    if (!car.burnt) (car.toss ??= new T.Matrix4()).compose(a.set(0,car.lift,0),q.setFromEuler(e.set(l.tip+l.dip,0,l.lean)),one)
  }
  // The loose ones as solids; his own is not in his own way.
  function place() {
    let k = 0
    for (const car of loose) {
      const l = car.loose
      if (car === drive.car || car.gone) continue
      const [w,h,d] = l.size, cab = cabinOf(car.type), hood = cab?.[0] ?? h, yaw = Math.atan2(car.dx,car.dz)
      Object.assign(solids.slots[k++],{x:car.x,y:l.y+hood/2,z:car.z,w,h:hood,d,yaw,vx:l.vx,vz:l.vz})
      if (cab) Object.assign(solids.slots[k++],{x:car.x+car.dx*cab[3],y:l.y+(h+hood)/2,z:car.z+car.dz*cab[3],w:cab[1],h:h-hood,d:cab[2],yaw,vx:l.vx,vz:l.vz})
    }
    while (k < solids.slots.length) solids.clear(k++)
  }
  function settle() {
    for (const car of [...loose]) {
      const l = car.loose, [x,z] = l.home, away = off(car.x,car.z), state = wrecks.book.get(car)?.state
      if (l.pilot || l.seats.some(s => s !== null) || waits(car)) continue
      // Nor while a teammate is by it.
      if (drive.crew?.list.some(c => !c.me && Math.min(Math.hypot(c.position.x-car.x,c.position.z-car.z),Math.hypot(c.position.x-x,c.position.z-z)) < 90)) continue
      if (off(x,z) < 130) shut(car)
      if (state === 'fire' || state === 'wreck' && away < 190) continue
      if (!car.gone && (seen(car.x,car.z) || away < (l.kept ? 150 : 45) || clock-l.since < 6)) continue
      // Never before his eyes, here or there.
      if (off(x,z) > 40 && !seen(x,z)) home(car)
    }
  }

  // Before the picture: the car, in place of his own two feet.
  const walk = motor.step
  motor.step = (t, dt, input = {}, yaw = 0, pitch = 0) => {
    now = t
    const press = !!input.use, next = !!input.seat
    if (press && !asked) toggle()
    else if (next && !changed) swap()
    asked = press; changed = next
    if (!drive.on) return walk(t,dt,input,yaw,pitch)
    if (!(dt > 0)) return
    motor.action.age += dt
    geo.update(t,p,dt)
    const {car} = drive, l = car.loose
    move(car,dt,drive.seat ? null : {x:input.x || 0,y:input.y || 0,hand:!!input.jump})
    seat(dt,yaw)
    if (drive.seat) return
    if ((Math.abs(l.slip) > 3.2 || input.jump && drive.speed > 6) && clock-screech > .22) { screech = clock; say('screech',clamp(Math.abs(l.slip)/9+.25,0,1)) }
    hum(true,drive.speed*make(car.type).rev,Math.max(0,input.y || 0))
  }
  // Each tick, whoever drives: the other loose cars.
  function step(dt) {
    const was = clock
    clock += dt
    for (const car of loose) if (car !== drive.car && !car.gone) move(car,dt,dt ? car.loose.pilot?.(dt) ?? null : null)
    if (Math.floor(clock*2) !== Math.floor(was*2)) settle()
    warn()
    place()
    drive.near = drive.on ? null : nearest()
  }
  // Off the place where the squad comes back: along the road or to the side.
  function aside(car, spot) {
    const {size} = car.loose, [w,,d] = size
    if (!spot || beside(car,size,spot[0],spot[2]) > 1.6) return true
    const {x,z} = car, y = car.loose.y
    const free = () => beside(car,size,spot[0],spot[2]) > 1.6 && rounds(car,size).every(([u,v,r]) => {
      const f = floor(u,v,y+.2)
      return f !== null && Math.abs(f-y) < .5 && geo.query(u-r,v-r,u+r,v+r,[],y+.45,y+1.25).every(s => s.player === false || geo.top(s,u,v) < y+.45 || geo.bottom(s,u,v,r) > y+1.25 || !geo.overlap(s,u,v,r))
    })
    for (const [along,across] of [[d/2+2,0],[-d/2-2,0],[d+2,0],[-d-2,0],[0,w/2+2],[0,-w/2-2],[0,w+2.4],[0,-w-2.4]]) {
      car.x = x+car.dx*along+car.dz*across; car.z = z+car.dz*along-car.dx*across
      if (free()) { cars.file(car); return true }
    }
    car.x = x; car.z = z
    return false
  }
  // `stay`: the squad is back at the start of its task, at `spot`. The cars it
  // took stay where they were left, and a wreck is a wreck.
  function reset(stay = false, spot = null) {
    hum(false)
    Object.assign(drive,{on:false,car:null,seat:-1,near:null,speed:0})
    threat = null
    if (!stay) last.clear()
    for (const car of [...loose]) {
      const l = car.loose
      if (!stay || !l.kept || l.pilot || !car.gone && !car.burnt && !aside(car,spot)) { home(car); continue }
      l.seats.fill(null)
      Object.assign(l,{vx:0,vz:0,spin:0,f:0,steer:0,slip:0,pull:0,mine:false,driven:false,elsewhere:false,far:null,since:clock,stirred:clock})
    }
    place()
  }

  // ---- the view from behind it ------------------------------------------
  const onFoot = lens.update, turn = lens.look, kick = lens.kick
  lens.look = (d = {}) => { if (Math.abs(d.dx || 0)+Math.abs(d.dy || 0) > 1e-5) idle = 0; turn(d) }
  lens.kick = (rise, side) => {
    if (!drive.on) return kick(rise,side)
    lens.pitch -= rise; lens.yaw += side
    backPitch += rise*.72; backYaw -= side*.6
  }
  lens.update = (dt, input, at) => drive.on ? chase(dt) : onFoot(dt,input,at)
  function chase(dt) {
    const {car} = drive, l = car.loose, [,h,d] = l.size, v = drive.speed, aims = drive.armed && arms.ready
    idle += dt
    const k = 1-Math.exp(-7*dt)
    lens.pitch += backPitch*k; lens.yaw += backYaw*k; backPitch *= 1-k; backYaw *= 1-k
    // It comes round behind the car by itself, once the hand on the mouse rests.
    look = Math.max(0,look-dt)
    if (!aims && (look > 0 || idle > 1 && v > 3)) {
      const want = Math.atan2(car.dx,car.dz)+(l.f < -1 ? 0 : Math.PI)
      lens.yaw += wrap(want-lens.yaw)*(1-Math.exp(-(look > 0 ? 7 : 2.6)*dt))
      lens.pitch += (.17-lens.pitch)*(1-Math.exp(-2*dt))
    }
    const {yaw,pitch} = lens, {camera} = ctx
    way.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    // With the rifle out, over the man who holds it.
    out += ((aims ? 1 : 0)-out)*(1-Math.exp(-9*dt))
    pivot.set(car.x,l.y+h+.35,car.z)
    if (out > .001) {
      // On the steps of a truck or a bus, from further out than he stands.
      const [u,v,y] = seats(car.type,l.size)[Math.max(0,drive.seat)], step = y > .4, s = step ? Math.sign(u)*(Math.abs(u) > 1 ? .75 : 0) : 0, f = step && v < -2 ? -.7 : 0
      a.set(p.x+Math.cos(yaw)*.4+car.dz*s+car.dx*f,step ? p.y+1.75 : Math.max(l.y+h+.3,p.y+1.7),p.z-Math.sin(yaw)*.4-car.dx*s+car.dz*f)
      // With his own truck or bus in the way, over its roof.
      const [w,,d] = l.size, dx = -Math.sin(yaw), dz = -Math.cos(yaw)
      let blind = false
      if (step) for (let r = -2.4; r < 9 && !blind; r += .5) blind = a.y+way.y*r < l.y+h && !!inside(car,[w,h,d],a.x+dx*r,a.z+dz*r,.15)
      over += ((blind ? 1 : 0)-over)*(1-Math.exp(-8*dt))
      a.y += Math.max(0,l.y+h+.6-a.y)*over
      pivot.lerp(a,out)
    }
    const want = (d*.7+3.7+Math.min(2,v*.07))*(1-out)+(arms.sights ? 1.5 : 2.6)*out
    eye.copy(pivot).addScaledVector(way,-want)
    let room = motor.cast(pivot,eye,.3,true,0)
    const low = l.y+.5
    if (eye.y < low && pivot.y > low) room = Math.min(room,(pivot.y-low)/(pivot.y-eye.y)*want)
    arm = !dt || room < arm ? Math.max(.6,Math.min(room,arm+20*dt)) : arm+(room-arm)*(1-Math.exp(-(aims ? 9 : 4)*dt))
    const fov = aims ? arms.sights ? 38 : 52 : 56+Math.min(14,v*.42)
    camera.position.copy(pivot).addScaledVector(way,-arm)
    camera.rotation.set(-pitch,yaw,0,'YXZ')
    if (Math.abs(camera.fov-fov) > .02) { camera.fov += (fov-camera.fov)*(dt ? 1-Math.exp(-7*dt) : 1); camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    Object.assign(lens,{arm,focus:arm+1,speed:v,close:false})
  }

  // ---- the engine -------------------------------------------------------
  let engine = null
  function hum(on, v = 0, gas = 0) {
    if (!on) {
      if (engine) { const {bell,gain,voices} = engine; gain.gain.cancelScheduledValues(bell.currentTime); gain.gain.setTargetAtTime(0,bell.currentTime,.08); for (const [o] of voices) o.stop(bell.currentTime+.6) }
      engine = null
      return
    }
    if (!engine) voice.play?.((bell,to) => {
      const gain = bell.createGain(), filter = bell.createBiquadFilter()
      const voices = [['sawtooth',1,.5],['square',.5,.4],['sawtooth',1.51,.18]].map(([type,k,level]) => {
        const o = bell.createOscillator(), g = bell.createGain()
        o.type = type; g.gain.value = level
        o.connect(g).connect(filter)
        o.start()
        return [o,k]
      })
      filter.type = 'lowpass'
      gain.gain.value = 0
      filter.connect(gain).connect(to)
      engine = {bell,gain,filter,voices}
    })
    if (!engine) return
    // Four gears: the note climbs and falls back.
    const {bell,gain,filter,voices} = engine, at = bell.currentTime, g = Math.min(3,Math.floor(v/8)), f = 38+(g ? 26 : 0)+Math.min(1.3,v/8-g)*46+gas*8
    for (const [o,k] of voices) o.frequency.setTargetAtTime(f*k,at,.06)
    filter.frequency.setTargetAtTime(240+f*4+gas*420,at,.06)
    // It dies away by itself when the game stands still.
    gain.gain.cancelScheduledValues(at)
    gain.gain.setTargetAtTime(.075+.07*gas,at,.05)
    gain.gain.setTargetAtTime(0,at+.2,.05)
  }
  return drive
}
