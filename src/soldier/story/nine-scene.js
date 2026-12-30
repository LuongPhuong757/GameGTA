// What ties the headquarters of chapter 9 to the quarters round it, and those
// who fight along (allies.js) to the squad. All that has fallen is in the
// story's own record (`now.broken`, by the names of the quarters), so it is
// kept when the squad falls, sent to the others, and handed to whoever takes
// the story on; the posts are made to agree with it here.
//   fuel      no tank in the streets; no one throws grenades (nine.js, `temper`)
//   radar     no marksmen on the towers; no one comes to help, but where the
//             city is dark (chapter 8): there they need not be called
//   barracks  one in three is gone from every other post, and no shields
//   power     no lights, and the gates unlocked
// and what the way in does: `lure`, the first team of the headquarters is
// drawn off; `drain`, the squad comes up in the inner yard. `still`: there is
// no tank, whatever the reason.
import * as T from 'three'
import {begin,over} from '../tasks.js'
import {out,stations} from '../posts.js'
import {createAllies,SIDES} from './allies.js'
import {createCrowd,SEVEN} from './crowd.js'
import {createPerson} from './friend.js'
import {posted} from './posted.js'
import {shape} from './props.js'
import {thing} from './traces.js'
import {forceFor} from './director.js'
import {BREAKS,DRAIN,FLOOR,HORNS,KEPSAKES,MEET,OUTPOSTS,WALL} from './headquarters.js'

// Who comes once the first team at the headquarters is down or its gate is
// open; from how near that counts; and how far off the squad must be for a
// quarter that is done with to be given up by its guards.
export const RELIEF = {waves:2,size:6,shooters:3,skill:1.1,shields:1,roles:['rush','bomber']}
const ABOUT = 150, LEFT = 145
// How they stand about what they have brought: [x, z, yaw]. The last does the counting.
const ABOUT_IT = [[-1.9,-.6,.4],[1.8,.4,-.5],[-.4,-2,.1],[1.6,-1.7,-.3],[-1.7,-2.4,.3],[.8,-3,-.1],[-2.9,-1.6,.6]]
// The tanks go up one after another, so many seconds after the first.
const CHAIN = [[.35,-3],[.8,3.2],[1.5,0]]
// A shell: how long it is heard, how near it falls to one who runs and to one
// who stands, and how far off at most.
const SHELL = {heard:.95,run:12.5,stand:6.8,most:21}
// How near the drain one is taken along as it is opened, and later.
const TOGETHER = 40, AT = 2.4
// What those who carry bring, by who they are, for each quarter that falls.
const SUPPLY = {folk:{medkit:1,bandage:2,rocket:1,tnt:1,ammo:1},boatmen:{ammo:3,rocket:1,grenade:2,bandage:1}}
const BRINGS = {folk:'Bà con vừa đem đồ tới',boatmen:'Dân bến vừa kéo đạn tới'}

// Which of a post's guards are not there, by number: plain sums, for tests.
// `all`: its stations, [x, z, high, team]; `chief`: its commander's number.
export function missing(all, {marksmen = false, third = false, team = -1, chief = -1} = {}) {
  return all.flatMap(([,,high,of],k) => marksmen && high || of === team || third && k%3 === 1 && !high && k !== chief ? [k] : [])
}

export function scene({ctx, kit = null, motor = null, lens = null, camps, battle, foes, crew, wrecks, marks = null, blaze = null, say = () => {}, far = () => {}, loot = null, ground = null, tanks = null}) {
  const main = camps.list.find(c => c.id === 'h'), sites = new Map(camps.list.map(c => [c.id,camps.site(c)])), at = new T.Vector3(), to = new T.Vector3()
  const base = id => camps.list.find(c => c.id === id), depot = BREAKS.find(b => b.id === 'depot')
  const dish = antenna(ctx), glow = ctx.beacon?.value.w ?? 0, allies = kit && motor ? createAllies({ctx,kit,motor,crew,foes,battle,marks,far}) : null
  const holes = hatches(ctx), rack = caps(ctx), paper = thing(ctx,'order'), kept = KEPSAKES.map(({kind,at:[x,z,y],yaw}) => { const m = thing(ctx,kind); m.position.set(x,y,z); m.rotation.y = yaw; return m }), seven = kit && motor ? createCrowd(ctx,SEVEN.map(({seed}) => ({seed,x:0,y:FLOOR,z:0,yaw:0}))) : null, carrier = kit && motor && loot ? createCarrier({ctx,motor,foes,battle,loot,ground,say}) : null, lights = lampsOf(ctx)
  paper.position.set(WALL.x+3.95,WALL.y+1.35,WALL.z-.03)
  let blown = null, light = 1, lit = -1, yards = -1, first = true, clock = 0, shells = [], next = 0, passed = false, opened = -1, seen = null, honk = 0, open = false
  // Whether what a quarter is there for is done with, though its guards may live.
  const done = (c, broken) => c.owner === 'mine' || (c.id === 'fuel' ? !!broken.depot : over(sites.get(c.id),c))
  const give = c => Object.assign(c,{owner:'mine',men:0,guards:0,teams:0,team:-1,few:0,share:1,alert:false,bare:true,held:false,card:null,chief:-1})
  const tell = (head, line = '', time = 3) => { battle.news = {head,line,time} }
  // Those of a post who are not there, but for who has been seen already. The
  // extras for a larger squad are numbered after its own, a team at a time.
  function thin(c, how) {
    if (c.owner !== 'foe') return
    const site = sites.get(c.id), own = stations(site), n = site.teams.length, all = c.guards+c.down.length
    const gone = missing(own,{...how,chief:site.tasks?.find(t => t.kind === 'card')?.guard ?? -1})
    if (how.team >= 0) for (let k = own.length; k < all; k++) if ((k-own.length)%n === how.team) gone.push(k)
    let less = false
    for (const k of gone) {
      if (c.down.includes(k)) continue
      const man = foes.men.find(m => m.on && !m.dead && m.home === c && m.post === k)
      if (man && !(how.team >= 0 && man.calm)) continue
      if (man) foes.dismiss(man)
      c.down.push(k)
      c.guards--
      less = true
    }
    if (less) c.teams = site.teams.filter((_,t) => own.some((w,k) => w[3] === t && !c.down.includes(k))).length
  }

  function rule(now, story) {
    const {broken,facts} = now, beat = story?.beat
    for (const {id} of OUTPOSTS) {
      const c = base(id)
      if (!broken[id] && done(c,broken)) broken[id] = 1
      if (broken[id] && c.owner === 'foe' && crew.off(c.x,c.z) > LEFT) give(c)
    }
    // Two of the three levers have been thrown from elsewhere (chapter 5), or
    // one, with the city's grid joined again (chapter 8).
    const house = base('power')
    const thrown = facts.engineer === 'power' ? [0,1] : facts.grid === 'lit' ? [0] : []
    if (house.owner === 'foe' && house.step === 0) for (const k of thrown) if (house.work[k] < 1) house.work[k] = 1
    if (broken.power) broken.side = broken.inner = 1
    if (!tanks || broken.fuel || broken.tank8) broken.still = 1
    // Who runs with the order has gone out by the side.
    if (beat?.kind === 'chase') broken.side = 1
    // No one is left to call for more.
    if (broken.radar && beat?.open && battle.state === 'gap') battle.ease?.()
    if (broken.barracks) for (const c of camps.list) if (c.id !== 'barracks') thin(c,{third:true})
    // Once it is taken nothing in there is locked.
    if (main.owner !== 'foe') { broken.inner = 1; return }
    const site = sites.get('h')
    if (broken.radar) thin(main,{marksmen:true})
    if (broken.lure) thin(main,{team:0})
    // The first thing to do there is to get in.
    if (main.step === 0 && (broken.inner || broken.side || broken.south || broken.drain)) begin(site,main,1)
    // Those who came by the drain are shut in till the general has fallen.
    if (main.step > (broken.drain ? 1 : 0) && !broken.side && !broken.south) broken.inner = 1
    // They come once, till they are beaten: from the barracks, if those stand.
    // That they have been called is in the record too, for who takes over.
    if (broken.called && battle.state === 'calm') { delete broken.called; broken.relief = 1 }
    const begun = main.all-main.teams > (broken.lure ? 1 : 0) || main.step > 0 && !broken.power
    if (!broken.called && (!broken.radar || facts.grid === 'dark') && !broken.relief && beat?.post === 'h' && battle.state === 'calm' && begun && crew.off(main.x,main.z) < ABOUT) {
      broken.called = 1
      main.rushed = true
      battle.call(forceFor(story.chapter?.temper?.(RELIEF,now,beat) ?? RELIEF,crew.list.length),broken.barracks ? null : 'barracks')
      battle.heard('rush',main)
    }
  }

  // ---- shells ------------------------------------------------------------------
  // They fall about the squad, ahead of who runs, nearer to who stands still.
  function shell(dt, every) {
    for (const s of shells) if ((s.t -= dt) <= 0) wrecks.burst(s.p,1.2,0,.6)
    shells = shells.filter(s => s.t > 0)
    if (!every || (next -= dt) > 0) return
    const up = crew.up()
    if (!up.length) return
    next = every*(.7+.6*Math.random())
    const c = up[Math.floor(Math.random()*up.length)], v = Math.hypot(c.velocity?.x ?? 0,c.velocity?.z ?? 0), least = v > 3 ? SHELL.run : SHELL.stand
    for (let n = 0; n < 12; n++) {
      const turn = v > 3 && n < 8 ? Math.atan2(c.velocity.x,c.velocity.z)+(Math.random()-.5)*2.4 : Math.random()*6.283, r = least+Math.random()*(SHELL.most-least)
      const x = c.position.x+Math.sin(turn)*r+(c.velocity?.x ?? 0)*SHELL.heard, z = c.position.z+Math.cos(turn)*r+(c.velocity?.z ?? 0)*SHELL.heard
      if (up.some(o => Math.hypot(o.position.x+(o.velocity?.x ?? 0)*SHELL.heard-x,o.position.z+(o.velocity?.z ?? 0)*SHELL.heard-z) < least) || motor && (motor.feet.below(x,FLOOR+40,z,80)?.y ?? 0) > FLOOR+1) continue
      // A car that goes up with it may not be the one he is behind.
      if (wrecks.cars?.near(x,z,6).some(c => up.some(o => Math.hypot(o.position.x-c.x,o.position.z-c.z) < 9.5))) continue
      const p = new T.Vector3(x,FLOOR+.4,z)
      shells.push({p,t:SHELL.heard})
      far('hiss',p,p.distanceTo(ctx.camera.position))
      return
    }
  }

  // ---- the drain ------------------------------------------------------------------
  // Each machine takes its own player through: with the others as it is
  // opened, or by himself later.
  function pass(dt, {broken}) {
    if (!broken.drain || main.owner !== 'foe' || !motor) { opened = -1; return }
    opened = opened < 0 ? 0 : opened+dt
    if (passed) return
    const {x,z} = motor.position, [hx,hz] = DRAIN.hole
    if (crew.self?.down || Math.hypot(x-hx,z-hz) > (opened < 3 ? TOGETHER : AT)) return
    passed = true
    const k = Math.max(0,crew.list.findIndex(c => c.me ?? c === crew.self)), [ox,oz] = DRAIN.out
    motor.reset(at.set(ox+(k%2)*1.5,FLOOR+.05,oz+(k > 1 ? 1.4 : 0)),0)
    if (lens) { lens.yaw = 0; lens.pitch = .04 }
    say('clang')
    tell('Đã lên sân trong','Địch chưa biết bạn ở sau lều chỉ huy',3.4)
    allies?.gather()
  }

  // ---- what is seen and heard -----------------------------------------------------
  // The seven of the bus: where they are met, and from the assault on by their horns.
  let stood = null
  function company(dt, now, story) {
    if (!seven) return
    const where = now.facts.ally !== 'folk' || !story?.chapter ? null : now.at < story.chapter.raid ? MEET.folk : HORNS
    seven.n = where ? SEVEN.length : 0
    if (where && where !== stood) for (const [k,[dx,dz,yaw]] of ABOUT_IT.entries()) seven.place(k,where[0]+dx,FLOOR,where[1]+dz,yaw)
    stood = where
    seven.step(dt,ctx.camera.position,motor.position)
  }
  function show(dt, now, story) {
    const {broken,facts} = now, beat = story?.beat
    open = facts.safe === 'open'
    clock += dt
    rack(ctx.camera?.position)
    for (const m of kept) m.visible = !!ctx.camera && Math.hypot(ctx.camera.position.x-m.position.x,ctx.camera.position.z-m.position.z) < 110
    // Where she is, on the wall beside them till somebody has run off with it.
    paper.visible = !!ctx.camera && Math.hypot(ctx.camera.position.x-WALL.x,ctx.camera.position.z-WALL.z) < 110 && !(now.run?.rolls?.end === 1 && facts.order)
    company(dt,now,story)
    // The lamps falter, then are out.
    light = broken.power ? first ? 0 : Math.max(0,light-dt/1.6) : 1
    const v = light === 1 || light === 0 ? light : light*(Math.sin(light*61) > -.2 ? 1 : .15)
    if (v !== lit) { lit = v; for (const id of ['h','power']) camps.light(id,v); if (ctx.beacon) ctx.beacon.value.w = glow*v }
    // The other quarters hang on the city's own power (chapter 8).
    const out = facts.grid === 'dark' ? 0 : 1
    if (out !== yards) { yards = out; for (const id of ['fuel','radar','barracks']) camps.light(id,out); if (facts.grid === 'dark') camps.light('power',0) }
    lights(id => id === 'power' && broken.power || broken[id] && id === 'fuel' ? 0 : out)
    main.dark = !!broken.power
    dish.step(dt,!broken.radar)
    holes(facts.ally === 'boatmen')
    // The desk on fire, seen from afar by its light.
    if (beat?.burns && now.places[beat.place] && blaze) {
      const p = now.places[beat.place]
      for (const [x,z] of Array.isArray(beat.burns) ? beat.burns : [[-2.6,1.9],[2.5,1.7],[.2,2.9]]) blaze.burn(at.set(p.x+x,p.y+.5,p.z+z),dt,.45,1.2,1,0)
    }
    // Their horns, far off in the north, till the headquarters is entered.
    if (broken.lure && beat?.post === 'h' && main.owner === 'foe' && (honk -= dt) <= 0) { honk = 1.6+Math.random()*4; far('horn',at.set(HORNS[0],FLOOR,HORNS[1]),70+Math.random()*20) }
    // He whom they run after is not Lâm.
    if (beat?.quarry && battle.news?.head === 'Bám theo anh ấy') tell('Đuổi theo tên tham mưu','Hắn mặc đồ dân, ôm máy gọi pháo',3.4)
    // For what has fallen under his eyes there is something from the others.
    const down = OUTPOSTS.filter(s => broken[s.id]).map(s => s.id)
    if (seen && carrier && SUPPLY[facts.ally]) for (const id of down) if (!seen.includes(id) && id !== 'power') carrier.send(facts.ally,id)
    seen = down
    carrier?.step(dt)
    first = false
  }
  // Whom he goes with, and where they wait: from the beat in which they are met.
  function along(now, chapter) {
    const side = now.facts.ally, met = chapter?.beats.findIndex(b => b.meet && b.when?.ally === side) ?? -1
    if (!SIDES[side] || met < 0 || now.at < met) return [null,null]
    return [side,now.at === met ? {x:MEET[side][0],z:MEET[side][1]} : null]
  }
  return {dish,allies,carrier,get shells() { return shells },
    step(dt, now, story) {
      rule(now,story)
      if (now.broken.depot && blown === null) { blown = first ? 99 : 0 } else if (!now.broken.depot) blown = null
      if (blown !== null && blown < 9) for (const [t,x] of CHAIN) if (blown < t && blown+dt >= t) wrecks.burst(at.set(depot.x+x,FLOOR+1.4,depot.z),1.6,0)
      if (blown !== null) blown += dt
      shell(dt,!now.done && story?.beat?.shells || 0)
      pass(dt,now)
      allies?.step(dt,...along(now,story?.chapter))
      show(dt,now,story)
    },
    // Another machine runs it: here it is only seen.
    watch(dt, told, now, story) { blown = now.broken.depot ? 99 : null; shells = []; pass(dt,now); allies?.watch(dt,told?.a ?? null); show(dt,now,story) },
    pack:() => { const a = allies?.pack(); return a ? {a} : undefined },
    marks:() => [...allies?.marks() ?? [],...open ? posted(foes.men) : []],
    // Those on their way when the squad fell are to be called anew.
    reset(now) { delete now?.broken.called; blown = null; first = true; lit = yards = -1; shells = []; next = 0; passed = false; opened = -1; seen = null; allies?.gather(); carrier?.reset() }}
}

// The lamps of the quarters light what is under them too, as those of the
// headquarters do (../blackout.js). `now(id)`: how bright one's are.
function lampsOf(ctx) {
  const all = OUTPOSTS.flatMap(s => s.lamps.map(([x,z]) => { const p = out(s,x,z+.3); return {id:s.id,p:new T.Vector3(p.x,FLOOR+3.45,p.z),radius:13,c:new T.Color(1,.90,.70),intensity:0,rank:0} }))
  ctx.lamps ??= []
  ctx.lamps.push(...all)
  return now => { for (const l of all) l.intensity = 1.2*now(l.id) }
}

// The two ends of the drain: a round iron lid pushed aside, and the black hole.
function hatches(ctx) {
  const parts = [...Array.from({length:6},(_,k) => { const a = k*Math.PI/6; return [0,.02,0,1.5*Math.abs(Math.cos(a))+.35,.03,1.5*Math.abs(Math.sin(a))+.35,0] }),[1.25,.07,.2,1.05,.08,1.05,2],[1.25,.12,.2,.7,.03,.12,1],[0,.05,-.92,1.5,.09,.1,1]]
  const g = shape(parts), paint = paintOf(ctx,'Drain'), all = [DRAIN.hole,DRAIN.out].map(([x,z]) => {
    const mesh = new T.Mesh(g,paint)
    mesh.name = 'Drain'
    mesh.position.set(x,FLOOR+.01,z)
    mesh.visible = false
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return mesh
  })
  return on => { for (const m of all) m.visible = on }
}
const paintOf = (ctx, name) => new T.ShaderMaterial({name,uniforms:{night:ctx.u.night,sun:ctx.u.sun},
  vertexShader:'attribute float part; varying vec3 n_; varying float part_; void main(){ part_=part; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){ vec3 n=normalize(n_),base=part_<.5?vec3(.012,.013,.016):part_<1.5?vec3(.62,.40,.05):vec3(.26,.29,.24);
  gl_FragColor=vec4(base*(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.62,night),1.); }`})

// Someone who comes running with a box once it is quiet, sets it down by him
// and is off again. Every machine has its own, as it has its own things lying
// about; no one shoots at him.
const LOAD = [[0,0,0,.56,.34,.4,2],[0,.06,0,.58,.05,.42,1]], RUN = 5.4
function createCarrier({ctx, motor, foes, battle, loot, ground, say}) {
  const person = createPerson(ctx,43,0), {actor} = person, box = new T.Mesh(shape(LOAD),paintOf(ctx,'Load'))
  Object.assign(box,{name:'Load',visible:false})
  box.userData.dynamic = true
  ctx.scene.add(box)
  const due = []
  let job = null, clock = 0
  const quiet = () => battle.state === 'calm' && !foes.hunters && !foes.men.some(m => m.on && !m.dead && !m.calm)
  function start() {
    const p = motor.position, from = ground.ready && foes.gate(ctx.camera,true,16,38), way = from && ground.route(from.x,from.z,p.x,p.z,6000)
    if (!way || way.length < 4) return
    job = {...due.shift(),x:from.x,z:from.z,yaw:0,v:0,rest:0,way:[from.x,from.z,...way],k:2,to:{x:p.x,z:p.z},there:false,back:false,shown:0}
  }
  function step(dt) {
    clock += dt
    if (!job) { if (due.length && (due[0].wait -= dt) <= 0 && quiet()) { due[0].wait = .5; start() } if (!job) return }
    const j = job, y = motor.feet.below(j.x,FLOOR+2,j.z,6)?.y ?? FLOOR, off = j.k < 0 || j.k >= j.way.length
    // Some steps short of where he was sent to.
    j.there ||= !j.back && (off || Math.hypot(j.x-j.to.x,j.z-j.to.z) < 2.6)
    if (j.there && !j.back) {
      if (!j.rest) { loot.add('box',at.set(j.x+Math.sin(j.yaw)*.8,y,j.z+Math.cos(j.yaw)*.8),'carried-'+j.id).holds = {...SUPPLY[j.side]}; say('goal'); battle.news = {head:BRINGS[j.side],line:'Lại gần thùng đồ để lấy',time:3} }
      if ((j.rest += dt) > 2.4) { j.back = true; j.k -= 2 }
    } else if (off || j.back && Math.hypot(j.x-motor.position.x,j.z-motor.position.z) > 60) { job = null; box.visible = false; person.hide(); return }
    else {
      const dx = j.way[j.k]-j.x, dz = j.way[j.k+1]-j.z, l = Math.hypot(dx,dz) || .001, s = Math.min(l,RUN*dt)
      j.x += dx/l*s; j.z += dz/l*s
      j.yaw += Math.atan2(Math.sin(Math.atan2(dx,dz)-j.yaw),Math.cos(Math.atan2(dx,dz)-j.yaw))*(1-Math.exp(-10*dt))
      if (l < .4) j.k += j.back ? -2 : 2
    }
    const moves = !j.there || j.back
    j.v += ((moves ? 1 : 0)-j.v)*(1-Math.exp(-9*dt))
    j.shown = Math.min(1,j.shown+dt*2)
    if (!person.ready) return
    actor.stride = 2.3
    actor.phase = (actor.phase+j.v*RUN*dt/2.3)%1
    Object.assign(actor,{x:j.x,y,z:j.z,yaw:j.yaw,coverage:j.shown,distance:(j.x-ctx.camera.position.x)**2+(j.z-ctx.camera.position.z)**2})
    person.draw(clock,'jog',j.v > .98 ? 1 : j.v < .02 ? 0 : j.v)
    box.visible = !j.rest
    box.position.set(j.x+Math.sin(j.yaw)*.42,y+1.08,j.z+Math.cos(j.yaw)*.42)
    box.rotation.y = j.yaw
  }
  const at = new T.Vector3()
  return {step,get job() { return job },send(side, id) { due.push({side,id,wait:3}) },reset() { due.length = 0; job = null; box.visible = false; person.hide() }}
}

// Caps on cords along the side of the general's tent, their tops outwards, the
// peak down, old mud on them: all one mesh. They look north.
export function hung({rows, row} = WALL, at = null) {
  // Three bulbs on arms over them, or at night they are not there at all.
  const parts = [-2.7,0,2.7].flatMap(x => [[x,2.2,-.3,.03,.03,.66,2],[x,2.12,-.62,.09,.09,.09,3]])
  for (let r = 0; r < rows; r++) {
    const h = 1.72-r*.42
    parts.push([0,h+.11,.03,row*.76,.018,.018,2])
    for (let k = 0; k < row; k++) {
      const n = r*row+k, luck = m => { const v = Math.sin(n*12.9898+m*78.233)*43758.5453; return v-Math.floor(v) }, x = (k-(row-1)/2)*.76+(luck(1)-.5)*.12, y = h-luck(2)*.03
      if (at) at(x,y,(luck(9)-.5)*.3)
    }
  }
  return parts
}
// One cap: a soft crown, its band, and the peak below it, tipped outwards.
function cap() {
  const crown = new T.SphereGeometry(1,14,5,0,Math.PI*2,0,Math.PI/2).rotateX(-Math.PI/2).scale(.155,.125,.13), band = new T.CylinderGeometry(1,1,.035,14,1,true).rotateX(Math.PI/2).scale(.158,.128,1).translate(0,0,.004)
  const peak = new T.CylinderGeometry(1,1,.012,12,1,false,-Math.PI/2,Math.PI).rotateX(Math.PI/2).scale(.125,.105,1).rotateX(.5).translate(0,-.1,-.03)
  return [[crown,0],[band,4],[peak,4]]
}
function racked() {
  const at = [], g = shape(hung(WALL,(x,y,turn) => at.push([x,y,turn]))), pos = [...g.attributes.position.array], nor = [...g.attributes.normal.array], part = [...g.attributes.part.array], index = [...g.index.array], one = cap()
  for (const [x,y,turn] of at) for (const [form,k] of one) {
    const f = form.clone().rotateZ(turn).translate(x,y,-.01), n = pos.length/3
    pos.push(...f.attributes.position.array); nor.push(...f.attributes.normal.array)
    for (let i = 0; i < f.attributes.position.count; i++) part.push(k)
    for (const i of f.index.array) index.push(n+i)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('part',new T.Float32BufferAttribute(part,1))
  g.setIndex(index)
  return g
}
function caps(ctx) {
  const mesh = new T.Mesh(racked(),new T.ShaderMaterial({name:'Caps',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
    vertexShader:'attribute float part; varying vec3 n_,p_; varying float part_; void main(){ part_=part; p_=position; n_=normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_; varying float part_;
void main(){ vec3 n=normalize(n_),base=part_<.5?vec3(.21,.235,.165):part_<1.5?vec3(.33,.25,.16):part_<2.5?vec3(.50,.46,.36):part_<3.5?vec3(1.,.78,.45):vec3(.115,.13,.095);
  if(part_>2.5&&part_<3.5){ gl_FragColor=vec4(base*mix(.6,2.,night),1.); return; }
  // Dried mud, on each in other places.
  if(part_<.5||part_>3.5){ float m=sin(p_.x*31.+sin(p_.y*23.)*1.7)*sin(p_.y*37.+sin(p_.x*17.)*2.1)+.35*sin(p_.x*83.+p_.y*61.); base=mix(base,vec3(.25,.19,.13),smoothstep(.35,.75,m)*.85); }
  float near=0.;
  for(int k=0;k<3;k++){ vec3 d=vec3(float(k-1)*2.7,2.12,-.62)-p_; float l=length(d); near+=max(0.,dot(n,d/l)+.25)/(.5+l*l*.55); }
  gl_FragColor=vec4(base*((.42+.22*n.y-.12*n.z+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.62,night)+vec3(1.,.82,.56)*near*night*.95),1.); }`,side:T.DoubleSide}))
  mesh.name = 'Caps'
  mesh.position.set(WALL.x,WALL.y,WALL.z)
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return p => { if (p) mesh.visible = Math.hypot(p.x-WALL.x,p.z-WALL.z) < 110 }
}

// The radio's own: it turns on the roof of the container in the middle of
// its base till the machines are shot.
const DISH = [[0,.35,0,.9,.7,.9,0],[0,1.4,0,.3,1.6,.3,2],[0,2.7,0,4.4,.16,.16,2],...Array.from({length:9},(_,k) => [-2+k*.5,2.7,.12+.05*(k-4)**2,.42,1.5-.05*(k-4)**2,.07,k%2 ? 2 : 0]),[0,3.1,.9,.12,.12,1.4,2],[0,3.1,1.6,.34,.34,.3,1],[0,3.6,.1,.2,.2,.2,3]]
function antenna(ctx) {
  const {x,z} = OUTPOSTS.find(s => s.id === 'radar'), lamp = {value:1}
  const mesh = new T.Mesh(shape(DISH),new T.ShaderMaterial({name:'Radar dish',uniforms:{night:ctx.u.night,sun:ctx.u.sun,lamp},
    vertexShader:'attribute float part; varying vec3 n_; varying float part_; void main(){ part_=part; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night,lamp; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){ vec3 n=normalize(n_);
  if(part_>2.5){ gl_FragColor=vec4(mix(vec3(.05,.01,.01),vec3(1.9,.15,.1),lamp),1.); return; }
  vec3 base=part_<.5?vec3(.16,.18,.13):part_<1.5?vec3(.62,.40,.05):vec3(.33,.36,.33);
  gl_FragColor=vec4(base*(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.62,night),1.); }`}))
  mesh.name = 'Radar dish'
  mesh.position.set(x,FLOOR+2.59,z-17)
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  let pace = 1, clock = 0
  return {mesh,step(dt, on) {
    clock += dt
    pace += ((on ? 1 : 0)-pace)*(1-Math.exp(-1.4*dt))
    mesh.rotation.y += pace*1.1*dt
    mesh.rotation.z = (1-pace)*.16
    lamp.value = on ? .5+.5*Math.sin(clock*4) : 0
  }}
}
