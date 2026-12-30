// The way up the Eiffel Tower and what goes on there (chapter 10): it draws
// the floors and stairs the enemy has hung in it (eiffel.js, FRAME), runs the
// goods lift, puts up the men who hold each stage, tells the arrow which
// stairs come next, hurts whoever falls, and shows at the end who comes to
// the tower and what becomes of the transmitter. Khôi is boss.js.
//
// A beat of kind 'clear' has `stage`, one of GUARDS: its men are put up as it
// begins and it is over once they are down. `by`: 'lift' or 'stairs', which of
// the two ways from the first platform to the second it is about. `up`: the
// floor a beat is played on, where it has no place of its own.
import * as T from 'three'
import {createSlots} from '../slots.js'
import {createBoss} from './boss.js'
import {shape} from './props.js'
import {FRAME,GUARDS,LEVEL,LIFT,SENDER,SOLIDS,STANDS,TOWER,WAYS,WEST} from './eiffel.js'

const HIGH = {...LEVEL,balcony:WEST.balcony}
// How far one may fall unhurt, and from where no one gets up again.
export const SOFT = 6.5, DEAD = 16
export const fallen = drop => Math.max(0,Math.min(1,(drop-SOFT)/(DEAD-SOFT)))
// How many of a stage's men stand there for so many players.
export const manned = ({least, men}, players) => least+Math.round((men.length-least)*Math.min(1,(players-1)/2))
// How long the lift waits for the rest, and goes down again with no one on it.
const WAIT = 1.4, OTHERS = 7, BACK = 5

// Before the march is made: the floors, and places for the lift among what moves.
const hoists = new WeakMap()
export function solids(ctx) {
  hoists.set(ctx,{pad:createSlots(ctx,2,'post'),rails:createSlots(ctx,3,'rail')})
  return SOLIDS
}

// Which floor a height belongs to; and the next step on the way from there up
// to `y`, {x, y, z, name}, or null where he is on it already.
const floors = [LEVEL.street,LEVEL.a,LEVEL.b,LEVEL.one,LEVEL.roof,LEVEL.two]
export const floorAt = y => floors.reduce((a,f) => f < y+1.2 ? f : a,floors[0])
export function onward(p, y, by = 'lift') {
  if (!(y-p.y > 3)) return null
  const u = p.x-TOWER.x, v = p.z-TOWER.z, ways = WAYS.filter(w => !w.by || w.by === by)
  const on = ways.find(({from,to,on:[a,b,c,d]}) => u > a && v > b && u < c && v < d && p.y > from-1 && p.y < to-1.2 && (p.y > from+.6 || by === 'lift' && from === LEVEL.roof))
  if (on) return {x:on.end[0],y:on.to,z:on.end[1],name:on.by === 'lift' && on.from === LEVEL.roof ? 'Đứng trên thang máy' : 'Lên cầu thang'}
  const w = ways.find(w => w.from === floorAt(p.y))
  return w ? {x:w.foot[0],y:w.from,z:w.foot[1],name:w.by === 'lift' && w.from === LEVEL.roof ? 'Vào thang máy' : 'Tới chân cầu thang'} : null
}

export function scene(env) {
  const {ctx, motor, foes, battle, crew, ground, wrecks, say, loud = null} = env
  if (!hoists.has(ctx)) solids(ctx)
  const colonel = createBoss(env,STANDS), {pad,rails} = hoists.get(ctx)
  draw(ctx)
  const lift = drawLift(ctx), sender = drawSender(ctx), crowd = drawCrowd(ctx)
  const at = new T.Vector3()
  // The lift: how high its floor is, which way it goes, how long it has waited.
  const car = {y:LIFT.low,way:0,held:0,empty:0,on:false}
  let beat = -1, group = null, drop = 0, weak = null, hooked = false, clock = 0, tale = null

  // ---- the lift ---------------------------------------------------------
  const inside = ({x, y, z}, more = 0) => Math.abs(x-LIFT.x) < LIFT.w/2+more && Math.abs(z-LIFT.z) < LIFT.w/2+more && y > car.y-1 && y < car.y+2
  // It runs from the beat on that is about it; in the other case once its
  // upper end is the squad's.
  function powered(now, story) {
    const beats = story.chapter.beats, k = beats.findIndex(b => b.by === 'lift')
    return now.at >= k && (now.run.rolls[beats[k].roll[0]] === beats[k].roll[1] || now.at > k+1)
  }
  function run(dt, now, story) {
    car.on = powered(now,story)
    const up = crew.up(), riders = up.filter(c => inside(c.position)), top = car.y > LIFT.high-.05
    if (!car.way) {
      if (!car.on) { car.held = car.empty = 0; return }
      // Those about on its floor are waited for, but not for ever.
      const near = up.filter(c => !riders.includes(c) && Math.abs(c.position.y-car.y) < 4 && Math.hypot(c.position.x-LIFT.x,c.position.z-LIFT.z) < 14)
      car.held = riders.length ? car.held+dt : 0
      car.empty = riders.length ? 0 : car.empty+dt
      if (!top && car.held > (near.length ? OTHERS : WAIT)) { car.way = 1; car.held = 0 }
      // Down again, empty, for who is left below.
      else if (top && car.empty > BACK && up.some(c => c.position.y < LIFT.high-20)) { car.way = -1; car.empty = 0 }
      if (car.way) loud?.('clang',at.set(LIFT.x,car.y+1,LIFT.z),60)
      return
    }
    move(car.way*LIFT.pace*dt)
    if (car.y >= LIFT.high || car.y <= LIFT.low) { car.way = 0; loud?.('clang',at.set(LIFT.x,car.y+1,LIFT.z),60) }
  }
  const move = by => { car.y = Math.max(LIFT.low,Math.min(LIFT.high,car.y+by)) }
  let was = car.y
  function carry(dt) {
    const vy = dt > 0 ? (car.y-was)/dt : 0, {x,z} = LIFT, w = LIFT.w, more = {vy,camera:true}
    was = car.y
    pad.put(0,{x,y:car.y-.3,z,w,d:w,h:.3,...more})
    // Half of it is under a roof of steel.
    pad.put(1,{x:x+w/4,y:car.y+2.45,z,w:w/2,d:w,h:.12,...more})
    for (const [k,[a,b,c,d]] of [[0,-w/2+.05,w,.1],[0,w/2-.05,w,.1],[w/2-.05,0,.1,w]].entries()) rails.put(k,{x:x+a,y:car.y-.05,z:z+b,w:c,d,h:1.1,vy,camera:false})
    lift.position.y = car.y
    lift.lamp.value = car.way ? .5+.5*Math.sin(clock*9) : car.on ? 1 : 0
  }

  // ---- those who hold a stage -------------------------------------------
  const alive = g => g.men.filter(m => m.on && !m.dead && m.home === g.home)
  function garrison(id, name) {
    const spec = GUARDS[id], [u,v,r] = spec.about, g = {id,name,left:manned(spec,crew.list.length),men:[],yet:[],awake:false,over:false}
    g.home = {id:'stage-'+id,x:TOWER.x+u,z:TOWER.z+v,r,yaw:0,down:[],rounds:{r:3.6,stay:0},leash:22,killed(man) {
      if (!g.men.includes(man)) return
      if (--g.left > 0) return
      g.over = true
      tell('Đã dọn xong tầng này','','rest')
    }}
    g.yet = spec.men.slice(0,g.left).map(w => ({w}))
    return g
  }
  const tell = (head, line = '', cue = null) => { const news = {head,line,time:2.6}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }
  function post(g) {
    const {w:[u,v,floor,[a,b],kind = null]} = g.yet[0], y = HIGH[floor], x = TOWER.x+u, z = TOWER.z+v
    const man = foes.enlist({x,z},1.02,{home:g.home,high:kind === 'high' ? y+19.15 : 0,plate:kind === 'plate',role:kind === 'rush' ? 'rush' : null})
    if (!man) return
    g.yet.shift()
    // They look where he must come from.
    const yaw = Math.atan2(-(TOWER.x+a-x),-(TOWER.z+b-z))
    if (kind !== 'high') man.march.reset(at.set(x,y+.06,z),yaw+Math.PI)
    Object.assign(man,{yaw,range:15,calm:true,post:g.men.length,floor:y,faces:yaw})
    g.men.push(man)
  }
  function hold(g) {
    // One a tick, as there is room among the bodies.
    if (g.yet.length) post(g)
    const men = alive(g), up = crew.up()
    if (!g.awake && men.length && (men.some(m => m.stung) || up.some(c => floorAt(c.position.y) >= least(g)-30 && c.position.y > least(g)-22) || men.some(m => m.seen && m.away < 40))) {
      g.awake = true
      tell('Chúng đã thấy bạn','Hạ hết chúng ở tầng này','wave')
    }
    for (const m of men) {
      m.calm = !g.awake
      m.stung = false
      if (m.high) continue
      // Only on the player's own floor does he know the ground.
      const apart = floorAt(m.march.position.y) !== (m.prey.ground?.storey ?? LEVEL.street)
      // On another floor he goes on with his round, and fires from it.
      const pinned = !m.calm && apart
      if (pinned !== m.pinned) Object.assign(m,{pinned,strolls:false,way:null,spot:null})
      if (pinned) m.strafe = 0
    }
  }
  const least = g => Math.min(...GUARDS[g.id].men.map(w => HIGH[w[2]]))
  const quit = () => { if (group) for (const m of alive(group)) foes.dismiss(m); group = null; battle.guards = null }

  // On the platform there is nowhere out of sight to come from but its edges.
  const EDGE = [[-24.4,7.2],[24.2,-13],[24.2,13],[-24.2,-14],[-14,24.2],[14,24.2],[14,-24.2],[-14,-24.2]]
  let tries = 0
  const gate = foes.gate
  if (gate) foes.gate = (view, hidden, ...more) => {
    if (ground.storey !== LEVEL.two) return gate(view,hidden,...more)
    const [u,v] = EDGE[tries++%EDGE.length], x = TOWER.x+u, z = TOWER.z+v, spot = ground.settle(x,z)
    if (!spot || crew.off(x,z) < 21 || hidden && tries%40 < 24 && seen(x,z,view)) return null
    const q = crew.nearest(x,z).position
    return ground.route(spot[0]+.5,spot[1]+.5,q.x,q.z,5000) ? {x:spot[0]+.5,z:spot[1]+.5} : null
  }
  const seen = (x, z, view) => motor.geo.cast(at.set(x,LEVEL.two+1.4,z),view.position,.03,false) > at.distanceTo(view.position)-.1

  // ---- all of it ----------------------------------------------------------
  // His own fall, on every machine: the city's streets are never so far down.
  const ghost = {march:{position:new T.Vector3()}}
  function tumble() {
    const {action} = motor
    if (action.mode === 'air' || action.mode === 'fall' || action.mode === 'jump') { drop = Math.max(drop,action.drop ?? 0); return }
    const hurt = action.mode === 'swim' ? 0 : fallen(drop)
    drop = 0
    if (!hurt || env.player.down) return
    ghost.march.position.copy(motor.position).add(at.set(Math.sin(motor.yaw ?? 0),0,Math.cos(motor.yaw ?? 0)))
    battle.struck(hurt*battle.tough*100,ghost)
  }
  function show(dt, now, story) {
    clock += dt
    if (!hooked) {
      hooked = true
      story.ahead = p => { const b = story.beat, y = b?.up ?? story.place?.y; return b && y !== undefined ? onward(p,y,story.chapter.beats.some(o => o.by === 'stairs' && now.run.rolls[o.roll[0]] === o.roll[1]) ? 'stairs' : 'lift') : null }
    }
    // The card opens the stairs.
    tumble()
    carry(dt)
    // The mast of the transmitter leans once it has been hit; mended it stands.
    const lost = now.facts.signal === 'weak'
    if (weak !== null && lost && !weak) { wrecks.burst(at.set(SENDER[0],SENDER[2]+1.2,SENDER[1]),1.6,0); wrecks.burst(at.set(SENDER[0]+2,SENDER[2]+.4,SENDER[1]-1.5),1.2,0) }
    weak = lost
    sender.step(dt,lost,now.facts.reach ?? null)
    tale = due(now.facts)
    crowd.step(dt,tale)
    if (ctx.beacon) ctx.beacon.value.w += ((tale === 'silence' ? .12 : tale === 'witness' ? .6 : tale ? 1.6 : 1)-ctx.beacon.value.w)*(1-Math.exp(-.7*dt))
  }
  return {boss:colonel.boss,colonel,car,get group() { return group },
    step(dt, now, story) {
      const b = story.beat
      if (now.at !== beat) {
        beat = now.at
        quit()
        if (b?.stage && !battle.prowl.cleared.has(b.place)) group = garrison(b.stage,b.place)
      }
      if (group && !group.over) hold(group)
      // Shot from below they are down, but it is not done till one of them is
      // up there: what comes next is on that floor.
      if (group?.over && reached(crew.up(),story.place)) battle.prowl.cleared.add(group.name)
      battle.guards = group ? {engaged:group.awake && !group.over} : null
      // Whoever has the camp has its card.
      if (!now.broken.stairs && b && story.chapter.beats.findIndex(o => o.kind === 'post') < now.at) now.broken.stairs = 1
      run(dt,now,story)
      show(dt,now,story)
      colonel.step(dt,now,story)
    },
    pack:() => [Math.round(car.y*100)/100,car.on ? 1 : 0,car.way,colonel.pack()],
    watch(dt, told, now, story) {
      if (told) {
        const [y,on,way,khoi] = told
        // It goes at the pace it has over there, and closes in on where it is.
        Object.assign(car,{on:!!on,way})
        const gap = y-car.y
        if (Math.abs(gap) > 6) { car.y = was = y } else if (way) move(way*LIFT.pace*dt+gap*Math.min(1,dt)) ; else move(Math.sign(gap)*Math.min(Math.abs(gap),LIFT.pace*dt))
        colonel.watch(dt,khoi)
      }
      show(dt,now,story)
    },
    reset(now) {
      beat = -1
      drop = 0
      quit()
      weak = null
      Object.assign(car,{way:0,held:0,empty:0})
      // It waits where he is to begin again.
      const y = now?.save?.spot?.position?.[1] ?? 0
      car.y = was = y > LIFT.high-10 ? LIFT.high : LIFT.low
      colonel.reset()
    }}
}

// ---- what is seen ---------------------------------------------------------
// Steel in the city's plain light, lit by lamps of its own at night: 0 frame,
// 1 yellow edge, 2 grating, 3 a lamp, 4 red lamp.
const steel = (ctx, name, more = {}) => new T.ShaderMaterial({name,uniforms:{night:ctx.u.night,sun:ctx.u.sun,...more},
  vertexShader:'attribute float part; varying vec3 n_,w_; varying float part_; void main(){ part_=part; n_=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); w_=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader:`uniform float night; uniform vec3 sun; ${more.lamp ? 'uniform float lamp;' : 'const float lamp=1.;'} varying vec3 n_,w_; varying float part_;
void main(){ vec3 n=normalize(n_);
  if(part_>3.5){ gl_FragColor=vec4(mix(vec3(.08,.01,.01),vec3(2.1,.18,.10),lamp),1.); return; }
  if(part_>2.5){ gl_FragColor=vec4(mix(vec3(.10,.09,.07),vec3(1.9,1.55,.95),lamp*max(.35,night)),1.); return; }
  float near=1.-smoothstep(5.,22.,length(cameraPosition-w_));
  vec3 base=part_<.5?vec3(.20,.17,.14):part_<1.5?vec3(.62,.42,.06):vec3(.23,.24,.25);
  if(part_>1.5&&abs(n.y)>.7){ vec2 q=abs(fract(w_.xz*5.)-.5); base*=mix(1.,.55+.9*step(.36,max(q.x,q.y)),near); }
  if(part_>.5&&part_<1.5)base=mix(base,vec3(.05),step(.5,fract((w_.x+w_.z+w_.y)*1.6)));
  float light=.46+.24*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.95,night)*mix(vec3(1.),vec3(1.12,1.,.82),night),1.); }`})

// A box from one point to another, w thick: rails that go up with the stairs.
function beam(list, x0, y0, z0, x1, y1, z1, w, k) { list.push([x0,y0,z0,x1,y1,z1,w,k]) }
function lines(list) {
  const pos = [], nor = [], part = [], index = [], a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), m = new T.Matrix4(), one = new T.Vector3(1,1,1), up = new T.Vector3(0,0,1)
  for (const [x0,y0,z0,x1,y1,z1,w,k] of list) {
    a.set(x0,y0,z0); b.set(x1,y1,z1)
    const l = a.distanceTo(b), g = new T.BoxGeometry(w,w,l).applyMatrix4(m.compose(a.clone().add(b).multiplyScalar(.5),q.setFromUnitVectors(up,b.clone().sub(a).normalize()),one)), n = pos.length/3
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array)
    for (let i = 0; i < 24; i++) part.push(k)
    for (const i of g.index.array) index.push(n+i)
    g.dispose()
  }
  return {pos,nor,part,index}
}
function draw(ctx) {
  const boxes = [], long = [], X = TOWER.x, Z = TOWER.z
  for (const o of FRAME) {
    const x = o.x-X, z = o.z-Z, foot = o.y-o.h/2, top = o.y+o.h/2
    if (o.look === 'floor' || o.look === 'grate') {
      boxes.push([x,o.y,z,o.w,o.h,o.d,2])
      // A yellow edge, beams below, and a lamp under it.
      for (const s of [-1,1]) { boxes.push([x+s*(o.w/2-.04),o.y,z,.09,o.h+.03,o.d,1],[x,o.y,z+s*(o.d/2-.04),o.w,o.h+.03,.09,1]) }
      if (o.w*o.d > 60) for (let k = -2; k < 3; k++) boxes.push([x+k*o.w/5,foot-.16,z,.18,.32,o.d,0])
      else if (o.look === 'floor') boxes.push([x,foot-.05,z,.7,.07,.16,3])
    } else if (o.look === 'stair') {
      const n = Math.round(o.d/.38), rise = o.slope*o.d
      for (let k = 0; k < n; k++) { const t = (k+.5)/n-.5; boxes.push([x,o.y+.09+rise*t,z+o.d*t,o.w-.1,.06,.33,2]) }
      for (const s of [-1,1]) beam(long,x+s*(o.w/2-.05),o.y-.02-rise/2,z-o.d/2,x+s*(o.w/2-.05),o.y-.02+rise/2,z+o.d/2,.2,0)
    } else if (o.look === 'hand') {
      const rise = o.slope*o.d
      for (const s of [-1,1]) {
        const u = x+s*(o.w/2-.05)
        for (const [h,k] of [[0,1],[-.5,0]]) beam(long,u,o.y+h-rise/2,z-o.d/2,u,o.y+h+rise/2,z+o.d/2,.055,k)
        for (let k = 0; k < 7; k++) { const t = k/6-.5; boxes.push([u,o.y-.52+rise*t,z+o.d*t,.05,1.05,.05,0]) }
      }
    } else if (o.look === 'bar') {
      const side = o.d > o.w, l = Math.max(o.w,o.d), n = Math.max(1,Math.round(l/1.7))
      for (const [y,k] of [[top-.03,1],[top-.5,0]]) boxes.push([x,y,z,side ? .055 : l,.055,side ? l : .055,k])
      for (let k = 0; k <= n; k++) { const t = -l/2+l*k/n; boxes.push([x+(side ? 0 : t),(foot+top)/2,z+(side ? t : 0),.05,top-foot,.05,0]) }
    } else if (o.look === 'post') {
      boxes.push([x,o.y,z,o.w,o.h,o.d,0])
    } else if (o.look === 'fence') {
      boxes.push([x,top-.05,z,.09,.1,o.d,1])
      for (let k = 0; k < 14; k++) boxes.push([x,o.y,z-o.d/2+(k+.5)*o.d/14,.05,o.h,.05,0])
    }
  }
  const g = shape(boxes), more = lines(long), n = g.attributes.position.count
  const join = (name, list, size) => g.setAttribute(name,new T.Float32BufferAttribute([...g.attributes[name].array,...list],size))
  const index = [...g.index.array,...more.index.map(i => i+n)]
  join('position',more.pos,3); join('normal',more.nor,3); join('part',more.part,1)
  g.setIndex(index)
  const mesh = new T.Mesh(g,steel(ctx,'Tower works'))
  mesh.name = 'Tower works'
  mesh.position.set(X,0,Z)
  ctx.scene.add(mesh)
  return mesh
}
function drawLift(ctx) {
  const w = LIFT.w, h = w/2, lamp = {value:0}
  const mesh = new T.Mesh(shape([[0,-.15,0,w,.3,w,2],...[-1,1].flatMap(s => [[0,-.13,s*(h-.03),w,.36,.1,1],[s*(h-.03),-.13,0,.1,.36,w,1],[0,1.02,s*(h-.05),w,.06,.06,1],[0,.55,s*(h-.05),w,.05,.05,0]]),[h-.05,1.02,0,.06,.06,w,1],[h-.05,.55,0,.05,.05,w,0],
    ...[-1,1].flatMap(s => [0,1,2].map(k => [-h+.05+k*(h-.05),.5,s*(h-.05),.06,1.1,.06,0])),[h/2,2.51,0,h,.12,w,0],[h/2,2.6,0,h,.05,w,1],...[-1,1].flatMap(s => [[.08,1.2,s*(h-.08),.1,2.5,.1,0],[h-.08,1.2,s*(h-.08),.1,2.5,.1,0]]),
    [h/2,2.42,0,1.2,.05,.2,3],[-h+.1,1.3,-h+.1,.12,.12,.12,3],[-h+.1,1.3,h-.1,.12,.12,.12,3]]),steel(ctx,'Tower lift',{lamp}))
  mesh.name = 'Tower lift'
  mesh.position.set(LIFT.x,LIFT.low,LIFT.z)
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return Object.assign(mesh,{lamp})
}
// What sends the news: a rack, a dish and a mast on the roof of the hall. Hit,
// the mast hangs over; `reach`: 'far' once all hear it, 'near' if few do.
function drawSender(ctx) {
  const lamp = {value:.4}, paint = steel(ctx,'Tower sender',{lamp}), [x,z,y] = SENDER
  const base = new T.Mesh(shape([[0,.5,0,2.4,1,1.3,0],[0,1.02,0,2.5,.06,1.4,1],[-.7,.55,.67,.6,.5,.04,3],[.5,.55,.67,.9,.5,.04,2],[2.2,.35,-1.2,1.1,.7,1.1,0],[2.2,1.3,-1.2,.12,1.4,.12,0],[2.2,2.1,-.9,1.7,1.5,.14,2],[2.2,2.1,-.7,.14,.14,.6,0]]),paint)
  const mast = new T.Mesh(shape([[0,4,0,.22,8,.22,0],...[2,3.4,4.8,6.2,7.4].flatMap((h,k) => [[0,h,0,2.6-.36*k,.08,.08,2],[0,h,0,.08,.08,2.6-.36*k,2]]),[0,8.1,0,.3,.3,.3,4],[0,4.1,.16,.2,.2,.1,4]]),paint)
  for (const m of [base,mast]) { m.position.set(x,y,z); m.userData.dynamic = true; m.name = 'Tower sender'; ctx.scene.add(m) }
  mast.position.y = y+1
  let lean = 0, clock = 0
  return {base,mast,step(dt, weak, reach) {
    clock += dt
    lean += ((weak ? 1 : 0)-lean)*(1-Math.exp(-(weak ? 3 : 1)*dt))
    mast.rotation.set(lean*.55,0,lean*-.42)
    lamp.value = weak ? (Math.sin(clock*19) > .55 ? .7 : .04) : reach === 'far' ? 1 : .45+.35*Math.sin(clock*3)
  }}
}
// Those who come to the tower at the end, each with a light in his hand: up
// the avenue and over the lawn from the east, as far as one sees from up
// there; many, a few, or no one at all. Where all of it is told a few blink
// blue among them: the police.
const COME = {truth:260,heroes:260,witness:26,silence:0}
// Whether one of the squad is on the floor of `at`, and about there.
export const reached = (up, at) => !!at && up.some(c => Math.abs(c.position.y-at.y) < 4 && Math.hypot(c.position.x-at.x,c.position.z-at.z) < 34)
// Which ending it is to be, from the moment the news is out: they set out at
// once, so that they are seen from the rail (ten.js has the same by its beats).
export const due = f => f.end ?? (f.reach === 'far' ? f.air === 'hide' && f.trust !== 'gone' ? 'heroes' : 'truth' : f.reach === 'near' ? f.colonel === 'kill' ? 'silence' : 'witness' : null)
function drawCrowd(ctx) {
  const n = 260, spots = Array.from({length:n},(_,k) => { const a = Math.sin(k*12.9898)*43758.5453, b = Math.sin(k*78.233)*12543.21; return {u:a-Math.floor(a),v:b-Math.floor(b)} })
  const uniforms = {time:{value:0},power:{value:0},police:{value:0}}
  const glow = ctx.beam ?? (m => Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const g = new T.InstancedBufferGeometry(), plane = new T.PlaneGeometry(2,2)
  g.index = plane.index
  g.setAttribute('position',plane.attributes.position)
  g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(spots.flatMap(({u,v}) => [u,v,u*7+v*3])),3))
  g.setAttribute('blue',new T.InstancedBufferAttribute(new Float32Array(spots.map((_,k) => +(k%52 === 7))),1))
  g.instanceCount = 0
  const mesh = new T.Mesh(g,glow(new T.ShaderMaterial({name:'Those who come',uniforms,vertexShader:`attribute vec3 spot; attribute float blue; uniform float time,police; varying vec2 at_; varying float k_,blue_;
void main(){ at_=position.xy;
  // From far down the avenue to the feet of the tower, at a walk.
  float along=min(1.,time/32.+spot.x*.5), u=mix(350.,70.+spot.x*215.,along), side=(spot.y-.5)*mix(30.,120.,smoothstep(.3,1.,along));
  vec3 p=vec3(${TOWER.x.toFixed(1)}+u,-19.2+1.35+.05*sin(time*5.+spot.z*9.),${TOWER.z.toFixed(1)}+side+sin(time*.4+spot.z)*.8);
  k_=smoothstep(spot.x*7.,spot.x*7.+3.,time)*(.75+.25*sin(time*3.+spot.z*20.));
  blue_=blue*police; if(blue_>.5) k_*=2.2*step(0.,sin(time*11.+spot.z));
  vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*max(.2,-m.z*.0085)*(1.+.8*blue_); gl_Position=projectionMatrix*m; }`,
    fragmentShader:`uniform float power; varying vec2 at_; varying float k_,blue_; void main(){ float r=length(at_),a=power*k_*(exp(-r*r*16.)*2.2+.42*max(0.,1.-r)*max(0.,1.-r)); gl_FragColor=vec4(mix(vec3(1.5,1.12,.62),vec3(.25,.55,2.),blue_)*a,a); }`})))
  mesh.name = 'Those who come'
  mesh.frustumCulled = false
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {mesh,step(dt, end) {
    const many = COME[end] ?? 0
    if (!end) { uniforms.time.value = 0; uniforms.power.value = 0 } else { uniforms.time.value += dt; uniforms.power.value = Math.min(1,uniforms.power.value+dt*.5) }
    uniforms.police.value = +(end === 'truth')
    g.instanceCount = many
    mesh.visible = many > 0 || !end
  }}
}
