// Boats for the taking: they lie at the city's moorings (`ctx.moorings`),
// and are got into, driven, shot from and left as the cars are (../drive.js),
// with the same keys. A boat's body is hull.js, what stops it banks.js, how
// it looks models.js, the water it throws up spray.js.
//
// One with `foe`, a function told of what harm it takes and how ('shot',
// 'blast', 'bank': something it ran into; 'ram': one of the squad's boats, and
// then how hard in metres a second), is the enemy's: no
// one gets into it, it goes as its `helm` says, {x, y} as a player's keys,
// or where it is put, and out of use it is as one sunk (../chase.js). It goes
// up by `burst(boat)`, on every machine by itself, which hurts no one.
import * as T from 'three'
import {KINDS,WATER,names,launch,sail,lie,advance,bump,beside,swell,packed,place,elsewhere} from './hull.js'
import {createBanks} from './banks.js'
import {MODELS} from './models.js'
import {createSpray} from './spray.js'
import {createLamps} from './lamps.js'
import {HARSH} from '../growth.js'
import {createEngine} from './engine.js'

const {clamp} = T.MathUtils
const SWIM = 150, SOLID = 14, QUAY = 4.4, REACH = {swim:2.3,shore:3}, FAR = 420, CLOSE = 55, FUSE = 2.6, LEAST = 2.6, UNDER = 4
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))

// The hulls of the nearest boats among the city's movers, always as many
// (../drums.js). Before the march is made.
export function hullSolids(ctx) {
  const none = {x:0,y:-900,z:0,w:.1,h:.1,d:.1,r:0,yaw:0,tag:'skiff',vx:0,vz:0,omega:0,grip:false}
  const slots = Array.from({length:SOLID},() => ({...none})), before = ctx.movers
  ctx.movers = (t,p) => slots.concat(before ? before(t,p) : [])
  return {slots,clear:k => Object.assign(slots[k],none)}
}

// Cars and boats as the one thing the rest of the game asks about: whatever
// he is in, or stands beside.
export function withBoats(cars, boats) {
  const get = read => ({get:read,enumerable:true}), value = act => ({value:act})
  const which = () => boats.on ? boats : cars
  return Object.create(cars,{
    boats:value(boats),
    on:get(() => boats.on || cars.on),afloat:get(() => boats.on),
    near:get(() => cars.near ?? boats.near),speed:get(() => which().speed),
    steering:get(() => which().steering),riding:get(() => which().riding),armed:get(() => boats.on ? boats.riding : cars.armed),
    health:get(() => which().health),burning:get(() => which().burning),
    // What the button beside him says (../dash.js).
    words:get(() => boats.on ? boats.words : cars.near || cars.on ? null : boats.words),
    toggle:value(() => boats.on || !cars.on && !cars.near && boats.near ? boats.toggle() : cars.toggle()),
    // Into the one of that kind he is by, whatever else lies about.
    ride:value(kind => (kind === 'boat' ? boats : cars).toggle()),
    swap:value(() => which().swap()),leave:value(() => which().leave()),
    struck:value((damage, man) => which().struck(damage,man)),
    step:value(dt => { cars.step(dt); boats.step(dt) }),
    reset:value((stay, spot) => { cars.reset(stay,spot); boats.reset(stay,spot) })
  })
}

// `me`: this player's name among those in a boat's seats. `cars`: ../drive.js. `kit`:
// the models (models.js boatKit).
export function createBoats({ctx, kit, motor, lens, arms, player, cars, wrecks, blaze, solids, battle, voice, me = 0}) {
  const {geo,feet,position:p} = motor
  const banks = createBanks(ctx,geo), spray = createSpray(ctx), engine = createEngine(voice)
  const ways = (ctx.moorings ?? []).filter(m => KINDS[m.kind ?? 'boat']).map(m => ({kind:'boat',yaw:0,...m})), ids = names(ways)
  const fleet = ways.map((m,k) => launch(m,ids[k])), lamps = createLamps(ctx,fleet.length)
  const boats = {fleet,banks,on:false,boat:null,seat:-1,near:null,speed:0,step,toggle,swap,leave,reset,struck,hit,mount,burst,thump,fetch,splash:spray.splash,sitting:null,
    get steering() { return boats.on && boats.seat === 0 }, get riding() { return boats.on && boats.seat > 0 },
    get health() { return boats.boat ? 100*Math.max(0,boats.boat.hp)/KINDS[boats.boat.kind].hp : 0 },
    get burning() { return boats.boat?.fire >= 0 },
    words:{take:'Lên thuyền',leave:'Rời thuyền',burning:'Thuyền cháy! Nhảy ra'},
    rename(id) { if (boats.on) boats.boat.seats[boats.seat] = id; me = id },
    // Which boat he is in, and where; and the teammates in boats, [[id, boat, seat], ...].
    get place() { return boats.on ? [boats.boat.id,boats.seat] : null },
    seated(list) {
      for (const b of fleet) for (let k = 0; k < b.seats.length; k++) if (b.seats[k] !== null && b.seats[k] !== me) b.seats[k] = null
      for (const [id,name,k] of list) { const b = fleet.find(b => b.id === name); if (b && b.seats[k] !== me) { b.seats[k] = id; b.taken = true } }
    },
    // Where in the city a point of a boat is, as she lies now.
    aboard(b, at, into) { lay(b,m); return into.fromArray(at).applyMatrix4(m) },
    // For playing together: what another machine needs of each boat, and a
    // boat put where another machine says it is.
    states:() => fleet.filter(b => b.taken).map(packed),
    set(state) { const b = fleet.find(b => b.id === state.id); if (b) { place(b,state,me); if (b.seats[0] !== null) b.since = clock } return b }}
  let mild = false, clock = 0, now = 0, asked = false, changed = false, spent = false, idle = 0, look = 0, arm = 6, out = 0, backYaw = 0, backPitch = 0, lift = 0, knocked = -9, height = WATER
  const eye = new T.Vector3(), pivot = new T.Vector3(), way = new T.Vector3(), a = new T.Vector3(), e = new T.Euler(0,0,0,'YXZ'), q = new T.Quaternion(), turned = new T.Quaternion(), m = new T.Matrix4(), one = new T.Vector3(1,1,1), up = new T.Vector3(0,1,0), wave = {y:0,pitch:0,roll:0}
  const off = (x, z) => Math.hypot(x-p.x,z-p.z)
  const seen = (x, z) => { a.set(x-ctx.camera.position.x,0,z-ctx.camera.position.z); const l = a.length(); way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize(); return l < 8 || l < 380 && a.dot(way) > l*.35 }

  // ---- as drawn ----------------------------------------------------------
  // One draw for each kind, and one for its glass; those far off are left out.
  const pane = ctx.material({name:'Boats · glass',side:T.DoubleSide,dynamic:true,transparent:true,opacity:.34})
  const kinds = Object.entries(MODELS).filter(([kind]) => fleet.some(b => b.kind === kind)).map(([kind,make]) => {
    const {near,far,glass,paint,coats,seats} = make(ctx,kit), list = fleet.filter(b => b.kind === kind)
    // The same boat has the same coat on every machine.
    for (const b of list) b.coat = coats[Math.round(b.seed/.0063)%coats.length]
    const [close,off,panes] = [[near,paint],[far,paint],[glass,pane]].map(([g,material],k) => {
      if (!g) return null
      if (k < 2) g.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(3*list.length),3).setUsage(T.DynamicDrawUsage))
      const mesh = new T.InstancedMesh(g,material,list.length)
      mesh.name = 'Boats · '+kind+['',' far',' glass'][k]
      mesh.userData.dynamic = true
      mesh.frustumCulled = false
      mesh.castShadow = k < 2
      mesh.count = 0
      ctx.scene.add(mesh)
      return mesh
    })
    return {kind,list,seats,close,off,panes,meshes:[close,off,panes].filter(Boolean)}
  })
  const seatsOf = b => kinds.find(k => k.kind === b.kind).seats
  // Where a boat lies this moment, on the swell or on the sand.
  function lay(b, into) {
    swell(b,clock,wave)
    const down = b.sunk < 0 ? 0 : b.sunk*b.sunk*.35
    e.set(-(b.trim+wave.pitch+b.tilt)-(b.sunk < 0 ? 0 : Math.min(.5,b.sunk*.2)),b.yaw,b.roll+wave.roll)
    return into.compose(a.set(b.x,WATER+wave.y+b.rise+b.bed-down,b.z),q.setFromEuler(e),one)
  }
  function draw() {
    const from = ctx.camera.position
    lamps.begin()
    for (const {list,close,off,panes,meshes} of kinds) {
      for (const mesh of meshes) mesh.count = 0
      for (const b of list) {
        const away = Math.max(Math.abs(b.x-from.x),Math.abs(b.z-from.z))
        if (b.sunk > UNDER || away > FAR) continue
        lay(b,m)
        lamps.add(b,m)
        const mesh = away < CLOSE || b === boats.boat ? close : off
        mesh.geometry.attributes.coat.setXYZ(mesh.count,b.coat[0],b.coat[1],b.coat[2])
        mesh.setMatrixAt(mesh.count++,m)
        if (panes && mesh === close) panes.setMatrixAt(panes.count++,m)
      }
      for (const mesh of meshes) {
        mesh.visible = mesh.count > 0
        if (!mesh.visible) continue
        mesh.instanceMatrix.needsUpdate = true
        if (mesh !== panes) mesh.geometry.attributes.coat.needsUpdate = true
      }
    }
    lamps.end()
    if (!clock) warm()
  }
  // Under the loading screen, before the first tick, everything of theirs is
  // drawn once at no size: the graphics card readies a paint when it is
  // first drawn, which would else hold up the frame a boat first moves in.
  function warm() {
    m.makeScale(0,0,0)
    for (const {meshes} of kinds) for (const mesh of meshes) if (!mesh.count) { mesh.setMatrixAt(0,m); mesh.count = 1; mesh.visible = true }
    lamps.mesh.geometry.instanceCount = 1
    lamps.mesh.visible = true
    spray.warm()
  }

  // ---- in and out ---------------------------------------------------------
  const sound = b => b.sunk < 0 && b.fire < 0
  function nearest() {
    if (player.down || cars.on || boats.on) return null
    const swim = motor.action.mode === 'swim'
    if (p.y > WATER+QUAY || p.y < WATER-1.4) return null
    let best = null, least = swim ? REACH.swim : REACH.shore
    for (const b of fleet) {
      if (Math.abs(b.x-p.x) > 9 || Math.abs(b.z-p.z) > 9 || b.foe || !sound(b) || !b.seats.includes(null)) continue
      const d = beside(b,p.x,p.z)
      if (d < least) { best = b; least = d }
    }
    return best
  }
  function toggle() {
    if (boats.on) return leave()
    const b = nearest()
    if (!b) return
    b.taken = true
    if (motor.action.mode === 'swim') spray.splash(p.x,p.z,.5)
    Object.assign(boats,{on:true,boat:b,near:null})
    sit(b.seats.indexOf(null))
    look = 1; arm = 5; lift = 0; idle = backYaw = backPitch = 0; height = WATER
    engine.knock(.12)
    seat()
  }
  function sit(k) {
    const {seats} = boats.boat
    if (boats.seat >= 0) seats[boats.seat] = null
    seats[k] = me
    boats.seat = k
    if (k) engine.stop()
  }
  // The next seat no one has.
  function swap() {
    if (!boats.on) return
    const {seats} = boats.boat
    for (let n = 1; n < seats.length; n++) { const k = (boats.seat+n)%seats.length; if (seats[k] === null) { sit(k); idle = 0; return } }
  }
  function seat(dt = 0, aim = 0) {
    const b = boats.boat, s = seatsOf(b)[boats.seat], up = arms.ready && boats.seat > 0
    lay(b,m)
    p.set(...s.at).applyMatrix4(m)
    // He stands up to shoot; astride, he turns only as far as his back does.
    let want = b.yaw
    if (up) { want = aim+Math.PI-.32; if (!s.stand) { const o = wrap(want-b.yaw); want = b.yaw+Math.sign(o)*Math.max(0,Math.abs(o)-1.35) } }
    motor.yaw = dt && boats.seat ? motor.yaw+wrap(want-motor.yaw)*(1-Math.exp(-12*dt)) : want
    boats.sitting = up && s.stand ? null : s
    motor.velocity.set(b.vx,0,b.vz)
    motor.runSpeed = 0
    Object.assign(motor.action,{mode:'ground',speed:0,twist:0,back:false,push:0,clearance:0,drop:0,support:null,boundary:false,water:null,immersion:0})
    boats.speed = Math.hypot(b.vx,b.vz)
  }
  // Onto the quay, the pier or the sand beside it where there is room, or
  // else into the water.
  function leave() {
    const b = boats.boat
    if (!b) return
    const [w,,d] = KINDS[b.kind].size, dx = Math.sin(b.yaw), dz = Math.cos(b.yaw), first = Math.sign(seatsOf(b)[boats.seat].at[0]) || 1
    b.seats[boats.seat] = null
    b.since = clock
    Object.assign(boats,{on:false,boat:null,seat:-1,speed:0,sitting:null})
    engine.stop()
    let to = null, best = Infinity
    if (!player.down) for (const o of [.55,1.3,2.1,3]) {
      // Round it: along both sides, off the bow and off the stern.
      for (const [u,v] of [[first*(w/2+o),0],[first*(w/2+o),d*.3],[first*(w/2+o),-d*.3],[-first*(w/2+o),0],[-first*(w/2+o),d*.3],[-first*(w/2+o),-d*.3],[0,d/2+o],[0,-d/2-o]]) {
        const x = b.x+dz*u+dx*v, z = b.z-dx*u+dz*v, spot = ground(x,z)
        if (spot === null || spot-WATER+o*1.4 >= best) continue
        // Nothing between: up out of the boat, then across.
        const from = new T.Vector3(b.x,spot+1.7,b.z), at = new T.Vector3(x,spot+1.7,z)
        if (geo.cast(from,at,.05,false) < from.distanceTo(at)-.1) continue
        best = spot-WATER+o*1.4
        to = [x,spot+.04,z]
      }
      if (to) break
    }
    const sides = [[first*(w/2+.6),0],[-first*(w/2+.6),0],[0,-d/2-.7],[0,d/2+.7]]
    if (!to) for (const [u,v] of sides) { const x = b.x+dz*u+dx*v, z = b.z-dx*u+dz*v; if (banks.wet(x,z) && feet.clear(x,WATER-.72,z)) { to = [x,WATER-.72,z]; spray.splash(x,z); break } }
    shut()
    const yaw = b.yaw
    motor.reset(to ?? [b.x,WATER+1.4,b.z],yaw,now)
    // One who has been shot lies on the water, not under it.
    if (player.down && motor.action.mode === 'swim') p.y = WATER-.14
    engine.knock(.1)
  }
  // Somewhere to stand near the height of a boat, or null.
  function ground(x, z) {
    const s = feet.below(x,WATER+QUAY,z,QUAY+.3)
    return s && s.s?.tag !== 'skiff' && s.s?.tag !== 'vessel' && s.y > WATER-.25 && feet.clear(x,s.y+.04,z) ? s.y : null
  }

  // ---- harm ---------------------------------------------------------------
  function hurt(b, damage, how = 'shot') {
    if (b.foe) return b.foe(damage,how)
    if (b.sunk >= 0 || b.fire >= 0 || (b.hp -= damage) > 0) return
    b.fire = 0
    const at = a.set(b.x,WATER+.5,b.z), l = at.distanceTo(ctx.camera.position)
    if (l < 120) engine.knock(.6*(1-l/120))
  }
  // A round of theirs at someone aboard: the runabout's sides take some of
  // it, the ski none.
  function struck(damage, man) {
    if (!boats.on || !man.figure) return damage
    hurt(boats.boat,damage*.7/HARSH)
    return boats.boat.kind === 'boat' ? damage*.7 : damage
  }
  // A round of the player's in the city at `at`: whether it struck a boat.
  function hit(at, power = 1) {
    if (at.y > WATER+1.8 || at.y < WATER-.6) return false
    for (const b of fleet) if (b !== boats.boat && b.sunk < 0 && beside(b,at.x,at.z) < .14) { hurt(b,(9+2.5*Math.random())*power); return true }
    return false
  }
  // Every blast goes by the fire that is drawn for it: those near the water
  // hurt boats, and burn on the water, not at the height of the street.
  const {boom} = blaze
  blaze.boom = (at, floor, size = 1) => {
    const over = at.y < floor && ctx.waterAt(at.x,at.z)
    // Or on sand or boards that lie lower than the street.
    const sand = over ? feet.below(at.x,at.y+.6,at.z,3)?.y ?? WATER : WATER, dry = sand > WATER+.1
    if (over) blaze.wet = true
    boom(at,over ? dry ? sand : WATER : floor,size)
    blaze.wet = false
    if (over && !dry) blaze.layers.scorch.list.pop()
    if (!mild) for (const b of fleet) if (b.sunk < 0) { const l = Math.hypot(beside(b,at.x,at.z),at.y-WATER-.6); if (l < 7*size) hurt(b,150*(1-l/(7*size)),'blast') }
  }
  // Fire, noise and water thrown up, and no harm to anyone: the squad's own boat
  // is hard by when one of theirs goes up.
  function flare(at, size) {
    mild = true
    wrecks.blast(at,size,3,false,1e-3)
    mild = false
    for (let k = 0; k < 7; k++) { const a = k*.9, l = 1.1*size*(1+k%3); spray.splash(at.x+Math.cos(a)*l,at.z+Math.sin(a)*l,1.7*size*(1+.35*(k%2))) }
  }
  // An enemy's boat goes up where she is: first her tank, then what is left of
  // her; she goes down, and her fuel burns on the water for a while.
  const after = []
  function burst(b) {
    Object.assign(b,{fire:-1,sunk:0,helm:null,vx:b.vx*.45,vz:b.vz*.45,spin:b.spin+.8})
    flare(new T.Vector3(b.x,WATER+.9,b.z),1.25)
    const dx = Math.sin(b.yaw)*2.6, dz = Math.cos(b.yaw)*2.6
    after.push({t:.32,at:new T.Vector3(b.x-dx,WATER+.7,b.z-dz),size:.8},{t:.85,at:new T.Vector3(b.x+dx,WATER+.6,b.z+dz),size:.6})
  }
  function smoulder(b, dt) {
    if (b.sunk > 9 || off(b.x,b.z) > 260) return
    blaze.wet = true
    blaze.burn(a.set(b.x,WATER+.75,b.z),dt,Math.min(1,(9-b.sunk)/5),6.5,Math.sin(b.yaw),Math.cos(b.yaw))
    blaze.wet = false
  }
  // A drum goes up at the bow of the boat he is in (../flotsam.js).
  function thump(at, harm = 0) {
    flare(at,.62)
    const b = boats.boat
    if (!harm || !b) return
    if (boats.seat === 0) { b.vx *= .55; b.vz *= .55; b.spin += (b.seed%2 < 1 ? 1 : -1)*.7 }
    hurt(b,harm)
    if (!player.down) battle.struck(harm*.3,{march:{position:at.clone()}})
  }
  // One who swims far from any boat, with the chase behind him: one no one has
  // drifts near. Whether one was found.
  function fetch() {
    if (boats.on || fleet.some(b => !b.foe && sound(b) && b.seats.includes(null) && off(b.x,b.z) < 90)) return false
    const b = fleet.filter(b => !b.foe && b.kind === 'boat' && sound(b) && b.seats.every(s => s === null)).sort((b,c) => off(c.x,c.z)-off(b.x,b.z))[0]
    if (!b) return false
    for (const l of [26,18,34,12]) for (let k = 0; k < 8; k++) {
      const x = p.x+Math.cos(k*.785)*l, z = p.z+Math.sin(k*.785)*l
      if (!banks.free(x,z,4.5)) continue
      Object.assign(b,launch({kind:b.kind,x,z,yaw:k},b.id),{home:b.home,taken:true,since:clock})
      return true
    }
    return false
  }
  function burn(b, dt) {
    if (b.foe && b.sunk >= 0) return smoulder(b,dt)
    if (b.fire < 0) return
    b.fire += dt
    blaze.wet = true
    if (off(b.x,b.z) < 200) blaze.burn(a.set(b.x,WATER+.9,b.z),dt,.5+.5*Math.min(1,b.fire/1.4),KINDS[b.kind].size[2]*.6,Math.sin(b.yaw),Math.cos(b.yaw))
    blaze.wet = false
    if (b.fire < FUSE) return
    b.fire = -1; b.sunk = 0
    const at = new T.Vector3(b.x,WATER+.7,b.z)
    wrecks.blast(at,b.kind === 'boat' ? .9 : .6,0)
    // No one gets out of one that goes up under him.
    if (b === boats.boat && !player.down) battle.struck(1e3,{march:{position:at.clone().add(a.set(Math.sin(b.yaw),0,Math.cos(b.yaw)))}})
  }

  // ---- on the water ---------------------------------------------------------
  function clash(b, hard, sand = false) {
    if (hard < 1.6) return
    const mine = b === boats.boat, away = off(b.x,b.z)
    if (b.foe || hard > 6) hurt(b,b.foe ? hard : (hard-6)*2.2,'bank')
    if (away < 80 && clock-knocked > .16) { knocked = clock; engine.knock(clamp(hard/16,.08,1)*(mine ? 1 : 1-away/80),sand) }
    if (!mine) return
    lens.kick(Math.min(.03,hard*.0016),(Math.random()-.5)*Math.min(.05,hard*.003))
    if (hard > 14 && !player.down) battle.struck((hard-14)*2,{march:{position:new T.Vector3(b.x+Math.sin(b.yaw)*3,p.y,b.z+Math.cos(b.yaw)*3)}})
  }
  // His own boat against one of theirs: a jolt and a bang, a scratch at most.
  function jar(b, hard) {
    if (clock-knocked < .16) return
    knocked = clock
    engine.knock(clamp(hard/8,.2,1))
    lens.kick(Math.min(.045,hard*.004),(Math.random()-.5)*Math.min(.07,hard*.008))
    if (hard < 3) return
    b.hp = Math.max(Math.min(b.hp,30),b.hp-6)
    if (!player.down && battle.health > 15) battle.struck(3,{march:{position:new T.Vector3(b.x+Math.sin(b.yaw)*3,p.y,b.z+Math.cos(b.yaw)*3)}})
  }
  function against(b) {
    const {rounds,size} = KINDS[b.kind]
    for (const o of fleet) {
      if (o === b || o.sunk > (o.foe ? -1 : 1.5) || Math.abs(o.x-b.x) > 9 || Math.abs(o.z-b.z) > 9) continue
      const to = KINDS[o.kind].rounds
      if (Math.hypot(o.x-b.x,o.z-b.z) > (size[2]+KINDS[o.kind].size[2])/2) continue
      for (const [u,r] of rounds) for (const [v,s] of to) {
        const ax = Math.sin(b.yaw)*u, az = Math.cos(b.yaw)*u, bx = Math.sin(o.yaw)*v, bz = Math.cos(o.yaw)*v
        const x = b.x+ax-o.x-bx, z = b.z+az-o.z-bz, l = Math.hypot(x,z)
        if (l >= r+s || l < 1e-4) continue
        const nx = x/l, nz = z/l, deep = r+s-l, held = elsewhere(o,me), share = held ? 1 : KINDS[o.kind].mass/(KINDS[b.kind].mass+KINDS[o.kind].mass)
        b.x += nx*deep*share; b.z += nz*deep*share
        if (!held) { o.x -= nx*deep*(1-share); o.z -= nz*deep*(1-share); o.taken = true; if (o !== boats.boat) o.since = clock }
        const hard = bump(b,ax-nx*r,az-nz*r,nx,nz,held ? null : o,bx+nx*s,bz+nz*s)
        // Hull to hull, one of the squad's and one of theirs.
        const foe = b.foe ? b : o.foe ? o : null, ours = foe === b ? o : b
        if (foe && ours.seats.some(s => s !== null)) {
          if (hard < .4) continue
          if (ours === boats.boat) jar(ours,hard)
          foe.foe(hard,'ram')
          if (foe.sunk >= 0) return
          continue
        }
        clash(b,hard)
        if (hard > 6 && !held) hurt(o,(hard-6)*2.2,'bank')
      }
    }
  }
  function move(b, dt, ask) {
    // Someone else has the helm: it keeps the way it was last seen to have.
    if (elsewhere(b,me)) { b.f = Math.hypot(b.vx,b.vz)*Math.sign(b.vx*Math.sin(b.yaw)+b.vz*Math.cos(b.yaw) || 1); lie(b,dt); advance(b,dt); return }
    sail(b,dt,ask)
    const v = Math.hypot(b.vx,b.vz)
    if (v < .03 && Math.abs(b.spin) < .01 && !ask) { b.vx = b.vz = b.spin = 0; if (b.aground > .02) banks.touch(b,dt); return }
    const n = Math.max(1,Math.ceil(v*dt/.35)), was = b.aground
    for (let k = 0; k < n; k++) {
      const {x,z,yaw} = b
      advance(b,dt/n)
      clash(b,banks.meet(b,x,z,yaw))
      if (b.sunk >= 0) return
      against(b)
      if (b.sunk >= 0) return
    }
    banks.touch(b,dt)
    if (was < .25 && b.aground >= .25 && v > 2) clash(b,Math.min(7,v),true)
  }
  // The nearest ones as solids; his own is not in his own way.
  const close = []
  function shut() {
    close.length = 0
    for (const b of fleet) if (b !== boats.boat && b.sunk < 1 && Math.abs(b.x-p.x) < 160 && Math.abs(b.z-p.z) < 160) close.push(b)
    if (close.length > SOLID) close.sort((b,c) => off(b.x,b.z)-off(c.x,c.z))
    for (let k = 0; k < SOLID; k++) {
      const b = close[k], s = solids.slots[k]
      if (!b) { if (s.y > -800) solids.clear(k); continue }
      const [w,,d] = KINDS[b.kind].size, high = b.kind === 'boat' ? .98 : .55
      s.x = b.x; s.y = WATER+high/2-.3+b.rise+b.bed; s.z = b.z; s.w = w*.94; s.h = high+.6; s.d = d*.95; s.yaw = b.yaw; s.vx = b.vx; s.vz = b.vz
    }
  }
  function home(b) {
    const fresh = launch({kind:b.kind,x:b.home[0],z:b.home[1],yaw:b.home[2]},b.id)
    Object.assign(b,fresh)
    if (b.foe) b.sunk = 99
  }
  // Left far behind, a boat is back at its mooring by the time he is, never
  // before his eyes: so are those that sank.
  function settle() {
    for (const b of fleet) {
      if (b.foe || !b.taken && b.hp === KINDS[b.kind].hp || b.seats.some(s => s !== null) || b.fire >= 0) continue
      const lost = b.sunk > UNDER
      if (!lost && (off(b.x,b.z) < 700 || clock-b.since < 30) || lost && b.sunk < 20) continue
      if (off(b.home[0],b.home[1]) > 60 && !seen(b.home[0],b.home[1])) home(b)
    }
  }

  // Before the picture: the boat, in place of his own two feet.
  const walk = motor.step
  motor.step = (t, dt, input = {}, yaw = 0, pitch = 0) => {
    now = t
    const press = !!input.use, next = !!input.seat
    if (!press) spent = false
    // One press is for one thing: a car beside him comes first.
    if (press && !asked && (boats.on || !cars.on && !cars.near && boats.near)) { toggle(); spent = true }
    else if (next && !changed) swap()
    asked = press; changed = next
    if (spent) input.use = 0
    if (!boats.on) return walk(t,dt,input,yaw,pitch)
    if (!(dt > 0)) return
    motor.action.age += dt
    geo.update(t,p,dt)
    const b = boats.boat, helm = boats.seat === 0
    if (helm || b.seats[0] === null) move(b,dt,helm ? {x:input.x || 0,y:input.y || 0,hand:!!input.jump} : null)
    seat(dt,yaw)
    if (helm) engine.run(b.kind,Math.abs(b.f),Math.abs(input.y || 0),b.plane,b.slip)
  }
  // Each tick, whoever drives: the other boats, the water, the picture.
  const wakes = ctx.launches ??= []
  function step(dt) {
    const was = clock
    clock += dt
    wakes.length = 0
    for (let k = after.length; k--;) if ((after[k].t -= dt) <= 0) flare(after[k].at,after.splice(k,1)[0].size)
    for (const b of fleet) {
      const own = b === boats.boat && (boats.seat === 0 || b.seats[0] === null)
      if (b.sunk >= 0) { b.sunk += dt; b.vx *= Math.exp(-dt); b.vz *= Math.exp(-dt); if (b.sunk < UNDER && b !== boats.boat) advance(b,dt) }
      else if (b.foe) { if (b.helm) move(b,dt,b.helm); else lie(b,dt) }
      else if (!own && (b.vx || b.vz || b.spin || b.aground > .02 || elsewhere(b,me))) move(b,dt,null)
      else if (!own) lie(b,dt)
      burn(b,dt)
      if (b.sunk < 0 && Math.abs(b.f) > .5 && off(b.x,b.z) < 500) {
        const {size} = KINDS[b.kind]
        spray.throwUp(b,dt,size[2],size[0]/2,b.kind === 'ski')
        wakes.push(b)
      }
    }
    if (Math.floor(clock*2) !== Math.floor(was*2)) settle()
    shut()
    boats.near = nearest()
    boats.words.take = boats.near?.kind === 'ski' ? 'Lên mô tô nước' : 'Lên ca nô'
    draw()
    spray.draw(dt)
  }
  // `stay`: the squad is back at the start of its task, at `spot`: the boats it
  // took lie where they were left, if he can come to them from there.
  function reset(stay = false, spot = null) {
    engine.stop()
    Object.assign(boats,{on:false,boat:null,seat:-1,near:null,speed:0,sitting:null})
    spent = false
    for (const b of fleet) {
      if (!stay || !b.taken || b.foe || b.sunk >= 0 || b.fire >= 0 || spot && Math.hypot(b.x-spot[0],b.z-spot[2]) > SWIM) { home(b); continue }
      b.seats.fill(null)
      Object.assign(b,{vx:0,vz:0,spin:0,f:0,steer:0,slip:0,since:clock})
    }
    after.length = 0
    spray.clear()
    shut()
    draw()
  }
  // The figure on its seat, leaning and pitching with the boat.
  let tipped = false
  function mount(root) {
    if (!boats.on) { if (tipped) { root.rotation.set(0,motor.yaw,0); tipped = false } return }
    lay(boats.boat,m)
    m.decompose(a,q,eye)
    root.position.copy(p)
    // The turn is his own, the tilt the boat's.
    turned.setFromAxisAngle(up,motor.yaw-boats.boat.yaw)
    root.quaternion.copy(q).multiply(turned)
    tipped = true
  }

  // ---- the view from behind it ------------------------------------------
  const onFoot = lens.update, turn = lens.look, kick = lens.kick
  lens.look = (d = {}) => { if (Math.abs(d.dx || 0)+Math.abs(d.dy || 0) > 1e-5) idle = 0; turn(d) }
  lens.kick = (rise, side) => {
    if (!boats.on) return kick(rise,side)
    lens.pitch -= rise; lens.yaw += side
    backPitch += rise*.72; backYaw -= side*.6
  }
  lens.update = (dt, input, at) => boats.on ? chase(dt) : onFoot(dt,input,at)
  // How far behind the boat the eye can be, `rise` of the way up a quay. It
  // leaves `pivot` and `way` as they are for that.
  function space(yaw, pitch, want, rise) {
    way.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    pivot.set(boats.boat.x,height+(boats.boat.kind === 'ski' ? 1.45 : 1.75)+3.2*rise,boats.boat.z)
    if (out > .001) pivot.lerp(a.set(p.x+Math.cos(yaw)*.5,p.y+(boats.sitting ? 1.42 : 1.66),p.z-Math.sin(yaw)*.5),out)
    eye.copy(pivot).addScaledVector(way,-want)
    const room = motor.cast(pivot,eye,.3,true,0)
    // Never under the water, nor through the floor of a quay.
    const low = (ctx.waterAt(eye.x,eye.z) ? WATER : -19.2)+.55
    return eye.y < low && pivot.y > low ? Math.min(room,(pivot.y-low)/(pivot.y-eye.y)*want) : room
  }
  function chase(dt) {
    const b = boats.boat, ski = b.kind === 'ski', d = KINDS[b.kind].size[2], v = boats.speed, aims = boats.riding && arms.ready
    idle += dt
    const k = 1-Math.exp(-7*dt)
    lens.pitch += backPitch*k; lens.yaw += backYaw*k; backPitch *= 1-k; backYaw *= 1-k
    look = Math.max(0,look-dt)
    if (!aims && (look > 0 || idle > 1 && v > 2)) {
      // Behind the bow, and a little toward the way it slides.
      const want = b.yaw+(b.f < -1 ? 0 : Math.PI)-clamp(b.spin*.16,-.2,.2)
      lens.yaw += wrap(want-lens.yaw)*(1-Math.exp(-(look > 0 ? 7 : 2.4)*dt))
      lens.pitch += ((ski ? .20 : .19)-lens.pitch)*(1-Math.exp(-2*dt))
    }
    out += ((aims ? 1 : 0)-out)*(1-Math.exp(-9*dt))
    const {camera} = ctx, {yaw} = lens
    // The eye does not ride the swell, only the sand and the plane.
    height += (WATER+b.rise+b.bed-height)*(1-Math.exp(-5*dt))
    const want = (d*.55+(ski ? 3.5 : 4.3)+Math.min(2,v*.07))*(1-out)+(arms.sights ? 1.4 : 2.4)*out
    // Hard by a quay there is no room behind him: the eye goes up over its
    // edge and looks down, before it would come too near.
    const up = (1-T.MathUtils.smoothstep(space(yaw,lens.pitch,want,0),2.8,5.2))*(1-out)
    lift += (up-lift)*(dt ? 1-Math.exp(-(up > lift ? 9 : 2.2)*dt) : 1)
    const pitch = lens.pitch+Math.max(0,1.28-lens.pitch)*lift, room = space(yaw,pitch,want,lift)
    const least = LEAST*(1-out)+.6*out
    arm = !dt || room < arm ? Math.max(.6,Math.min(room,arm+20*dt)) : arm+(room-arm)*(1-Math.exp(-(aims ? 9 : 4)*dt))
    // Nearer than that, it rises rather than sit in his back.
    if (arm < least) pivot.y += Math.sqrt(least*least-arm*arm)*.8
    const fov = aims ? arms.sights ? 38 : 52 : 56+Math.min(15,v*.52)
    camera.position.copy(pivot).addScaledVector(way,-arm)
    // From up there it looks down at the boat, which stays in the picture.
    const down = Math.atan2(camera.position.y-height-.6,Math.max(.5,Math.hypot(camera.position.x-b.x,camera.position.z-b.z)))-.22
    camera.rotation.set(-(pitch+Math.max(0,down-pitch)*Math.min(1,lift*1.3)),yaw,aims ? 0 : clamp(b.roll*.10,-.04,.04)*Math.cos(yaw-b.yaw),'YXZ')
    if (Math.abs(camera.fov-fov) > .02) { camera.fov += (fov-camera.fov)*(dt ? 1-Math.exp(-7*dt) : 1); camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    Object.assign(lens,{arm,focus:arm+1,speed:v,close:arm < 1.1 && !aims})
  }
  draw()
  return boats
}
