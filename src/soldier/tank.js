// A tank: three rockets, or TNT and a rocket; rounds wear it down as well, some
// two hundred of the first rifle's, half as many from behind. It goes slowly to and fro along its way, looks for the squad
// as the men do (hunt.js: it sees or hears someone, or knows nothing), and
// always gives warning: a red line, a ring where the shell will come down
// and a rising beep, LAY seconds before it fires. The ring is let go of LOCK
// seconds before that, and stops at whatever stands in the way, so that a
// wall between is a wall between.
//
// A chapter lists its own, `tanks`: {id, x, z, y, yaw, path:[[x, z], ...],
// beats, unless}. `beats`: when it is there, each a beat's number in the
// chapter or its place, goal, or what it is to break; `unless`: not at all
// once that is among what the story knows to be broken. Destroyed, it is in
// `story.now.broken` under its own id, which is what a beat {kind:'break',
// what:id} waits for. `yaw`: it faces (sin yaw, cos yaw).
//
// One machine runs it (`following` on the others, which draw what they are
// told: pack, watch).
import * as T from 'three'
import {createSlots,gap} from './slots.js'
import {spies} from './hunt.js'
import {heard} from './story/stealth.js'
import {chestAt} from './stance.js'
import {strikes} from './foes.js'
import {FACE,GUN,MUZZLE,RING,tankBody} from './tankshape.js'

export const HP = 100, LAY = 2.2, LOCK = .55, NAME = 'Xe tăng'
// What it takes up, foot to roof: the hull, and the turret on it.
export const HULL = {w:3.44,h:1.42,d:6.3}, TOP = {w:2.44,h:.82,d:3.1}
const ROOF = 2.24, EYE = 2.7, BORE = RING[1]+GUN
// Metres and radians a second. The ring goes no faster than SWEEP, so that
// who runs is ahead of it.
const SPEED = 1.9, TURN = .42, SLEW = .8, SWEEP = 3.4
// Seconds between two shells; how near is too near for the gun, and how near
// the turret sees no one at all; how far it fires; how long a place where he
// was seen is still worth a shell, and is remembered at all.
const LOAD = 6, NEAR = 8, BLIND = 5.2, FAR = 76, WORTH = 3.5, KEEPS = 26
// The shell: how large a blast (wrecks.js), and what of its harm is left.
export const SHELL = {size:.8,share:1.15}
// The gun beside the great one: rounds in a burst, between two of them, how
// wide it scatters, what one does.
const ROUNDS = 4, GAP = .13, WIDE = .034, STING = 6, MILD = [3.2,5.2]
const SHOT = 90, WRECK = 45
// From how near the squad is told of it at all.
const KNOWN = 130
const {clamp} = T.MathUtils
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const near = (v, to, most) => v+clamp(to-v,-most,most)
const r2 = v => Math.round(v*100)/100

// What a blast `size` across takes off it, `d` metres from its plates: a
// rocket or a grenade has to strike it, TNT only to lie by it.
export function harmTo(d, size) {
  if (size >= 1.7) return d < 2 ? 67 : d < 4.6 ? 34 : 0
  if (size >= .95) return d < .75 ? 34 : d < 2.2 ? 10 : 0
  return d < .9 ? 5 : 0
}
// What one round takes off it; `power` is the gun's (ordnance/guns.js). Behind,
// where the engine is, it does twice as much.
const ROUND = .4, SMALL = 4, SENT = .2
export const roundTo = (power, rear) => ROUND*clamp(Number(power) || 0,0,6)*(rear ? 2 : 1)
// Whether it is there in this beat, `at` its number.
export const during = (beats, at, beat) => !beats || beats.some(b => typeof b === 'number' ? b === at : !!beat && [beat.id,beat.name,beat.place,beat.goal,beat.scene,...[beat.what].flat()].includes(b))
// How far a point is from it, 0 on or in it.
export const off = (t, x, y, z) => Math.hypot(gap({x:t.x,z:t.z,yaw:t.yaw,...HULL},x,z),Math.max(0,y-t.y-ROOF,t.y-y))

// The ring goes after him, `to` {x, z}, as long as he is in sight and it is
// not yet let go of.
export function follows(mark, to, lay, dt) {
  if (!to || lay >= LAY-LOCK) return mark
  const dx = to.x-mark.x, dz = to.z-mark.z, l = Math.hypot(dx,dz), k = l ? Math.min(1,SWEEP*dt/l) : 0
  mark.x += dx*k
  mark.z += dz*k
  mark.y = to.y ?? mark.y
  return mark
}
// Its tracks, a tick on: toward `to` [x, z], forward or, if that is behind it,
// backward. True once it is there.
export function drive(t, to, dt) {
  const dx = to[0]-t.x, dz = to[1]-t.z, l = Math.hypot(dx,dz)
  if (l < .5) return true
  let off = wrap(Math.atan2(dx,dz)-t.yaw), way = 1
  // It keeps to the way it goes, unless the other is plainly nearer.
  if (Math.abs(off) > Math.PI/2+(t.back ? -.25 : .25)) { off = wrap(off+Math.PI); way = -1 }
  t.back = way < 0
  const turn = clamp(off,-TURN*dt,TURN*dt), want = Math.abs(off) > .5 ? 0 : SPEED*(1-Math.abs(off))*Math.min(1,.3+l/3)*way
  t.yaw = wrap(t.yaw+turn)
  t.speed = near(t.speed,want,1.3*dt)
  t.x += Math.sin(t.yaw)*t.speed*dt
  t.z += Math.cos(t.yaw)*t.speed*dt
  t.turning = turn/dt
  return false
}

// Two places of the city's movers for each, before the march.
export const tankSolids = (ctx, list) => createSlots(ctx,list.length*2,'tank')

/* `on(tank)`: one is destroyed; `loud(name, at, reach)`: a sound from there;
   `tell(head, line, time)`: a word on the screen. */
export function createTanks(ctx, list, {slots, geo, crew, foes, wrecks, blaze, marks, loud = () => {}, tell = () => {}, on = () => {}, covers = null, random = Math.random}) {
  const any = ([a,b]) => a+(b-a)*random()
  const all = list.map((o,k) => ({...o,k,path:o.path ?? [],y:o.y ?? -19.2,home:{x:o.x,z:o.z,yaw:o.yaw ?? 0},body:tankBody(ctx,'Tank '+o.id),flash:0}))
  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), eye = new T.Vector3(), muzzle = new T.Vector3(), at = new T.Vector3(), heads = [new T.Vector3(),new T.Vector3()]
  let events = [], heed = {}

  // ---- what it shows before it fires ----------------------------------------
  const plain = m => Object.assign(m,{transparent:true,depthWrite:false}), glow = ctx.beam ?? (m => Object.assign(plain(m),{blending:T.AdditiveBlending}))
  const RINGS = 3.4
  for (const t of all) {
    t.line = new T.Mesh(new T.PlaneGeometry(1,1,24,1).translate(.5,.5,0),glow(new T.ShaderMaterial({name:'Tank line',side:T.DoubleSide,uniforms:{from:{value:new T.Vector3()},to:{value:new T.Vector3()},power:{value:0}},
      vertexShader:`uniform vec3 from,to; varying float across,far_;
void main(){ vec3 p=mix(from,to,position.x),w=normalize(cross(to-from,cameraPosition-p)); far_=length(cameraPosition-p); across=position.y*2.-1.;
  gl_Position=projectionMatrix*viewMatrix*vec4(p+w*across*max(.035,far_*.0032),1.); }`,
      fragmentShader:`uniform float power; varying float across,far_;
void main(){ float a=power*pow(max(0.,1.-abs(across)),1.3)*smoothstep(.6,3.,far_); gl_FragColor=vec4(vec3(2.2,.16,.05)*a,a); }`})))
    t.ring = new T.Mesh(new T.PlaneGeometry(2*RINGS,2*RINGS).rotateX(-Math.PI/2),(ctx.mark ?? plain)(new T.ShaderMaterial({name:'Tank ring',uniforms:{near:{value:0}},
      vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
      fragmentShader:`uniform float near; varying vec2 at_;
void main(){ float r=length(at_)/${RINGS.toFixed(1)},w=max(.014,fwidth(r)*1.5);
  float a=.95*(1.-smoothstep(w,w*2.,abs(r-.95)))+.85*(1.-smoothstep(w,w*2.,abs(r-.95*(1.-near))))+(r<.95?.14+.18*near:0.);
  if(a<.01)discard; gl_FragColor=vec4(1.,.10,.05,min(1.,a)); }`})))
    t.ring.material.depthTest = false
    t.ring.renderOrder = 4
    t.line.renderOrder = 7
    for (const m of [t.line,t.ring]) { m.visible = m.frustumCulled = false; m.name = 'Tank warning'; m.userData.dynamic = true; ctx.scene.add(m) }
  }

  // ---- how it stands -------------------------------------------------------
  function fresh(t, whole = true) {
    Object.assign(t,{on:false,gone:false,x:t.home.x,z:t.home.z,yaw:t.home.yaw,aim:t.home.yaw,pitch:0,speed:0,turning:0,back:false,leg:0,step:1,stood:0,wait:0,load:4,lay:-1,mark:new T.Vector3(),hit:new T.Vector3(),
      trace:null,seen:null,look:0,heed:{},owed:0,burst:0,mild:3,next:0,scan:0,kick:0,due:0,burnt:0,run:t.run ?? [0,0],shook:0,rumble:0,beep:0,shown:false})
    if (whole) t.hp = HP
  }
  for (const t of all) fresh(t)
  // Where its gun ends and which way it points, for an `aim` and a `pitch`.
  const cx = t => t.x+Math.sin(t.yaw)*RING[2], cz = t => t.z+Math.cos(t.yaw)*RING[2]
  function barrel(t, into, long = MUZZLE) {
    const k = Math.cos(t.pitch)*(long-FACE)+FACE
    return into.set(cx(t)+Math.sin(t.aim)*k,t.y+BORE+Math.sin(t.pitch)*(long-FACE),cz(t)+Math.cos(t.aim)*k)
  }
  function draw(t, dt = 0) {
    const {body} = t, there = t.on || t.gone
    body.root.visible = there
    if (!there) {
      t.line.visible = t.ring.visible = false
      slots.put(2*t.k,null); slots.put(2*t.k+1,null)
      return
    }
    const s = Math.sin(t.yaw), c = Math.cos(t.yaw)
    body.root.position.set(t.x,t.y,t.z)
    body.root.rotation.y = t.yaw
    // It rocks as it fires, and as it is struck.
    t.shook *= Math.exp(-5*dt)
    t.kick *= Math.exp(-4.5*dt)
    const rel = wrap(t.aim-t.yaw)
    body.root.rotation.x = 0
    body.hull.rotation.set(-.035*t.kick*Math.cos(rel)+.012*t.shook*Math.sin(t.scan*40),0,.03*t.kick*Math.sin(rel))
    body.turret.rotation.set(t.gone ? .10 : 0,t.gone ? rel+.35 : rel,t.gone ? -.13 : 0)
    body.turret.position.set(t.gone ? .28 : 0,RING[1]+(t.gone ? .07 : 0),RING[2]-(t.gone ? .3 : 0))
    body.gun.rotation.x = t.gone ? .17 : -t.pitch
    body.gun.position.z = FACE-.42*t.kick
    body.dress.burnt.value = t.gone ? 1 : 0
    body.dress.time.value = t.burnt
    for (const k of [0,1]) body.run[k].value = t.run[k]
    slots.put(2*t.k,{x:t.x,y:t.y,z:t.z,yaw:t.yaw,...HULL})
    const lid = body.turret.position
    slots.put(2*t.k+1,{x:t.x+s*lid.z+c*lid.x,y:t.y+HULL.h,z:t.z+c*lid.z-s*lid.x,yaw:t.yaw+body.turret.rotation.y,...TOP})
    if (!t.gone) for (const k of [0,1]) Object.assign(slots.slots[2*t.k+k],{vx:s*t.speed,vz:c*t.speed})
    // The line and the ring.
    const warns = t.on && t.lay >= 0
    t.line.visible = t.ring.visible = warns
    if (!warns) return
    const share = Math.min(1,t.lay/LAY), {from,to,power} = t.line.material.uniforms
    from.value.copy(barrel(t,muzzle))
    to.value.copy(t.hit)
    power.value = .35+.65*share
    t.ring.position.set(t.hit.x,t.mark.y+.06,t.hit.z)
    t.ring.material.uniforms.near.value = share
  }

  // ---- what it knows -------------------------------------------------------
  const clear = (p, q) => { if (foes?.veil?.(p,q)) return false; const l = p.distanceTo(q); return geo.cast(p,q,.03,false) > l-.05 }
  function sense(t, dt) {
    if (t.trace && (t.trace.t += dt) > KEEPS) t.trace = null
    if ((t.look -= dt) > 0) return
    t.look = .15
    const was = t.seen, up = crew.up()
    t.seen = null
    let best = Infinity
    for (const c of up) {
      const p = c.position, far = Math.hypot(p.x-t.x,p.z-t.z), speed = Math.hypot(c.velocity?.x ?? 0,c.velocity?.z ?? 0)
      const shots = c.shots ?? 0, fired = t.heed[c.id] !== undefined && t.heed[c.id] !== shots
      t.heed[c.id] = shots
      if (far > BLIND && far < best && spies({x:t.x,z:t.z,yaw:t.aim+Math.PI},{x:p.x,z:p.z,stance:c.car ? 0 : c.low?.stance ?? 0,speed:c.car ? 9 : speed},was === c)) {
        chestAt(b,p,c.low)
        eye.set(cx(t),t.y+EYE,cz(t))
        eye.addScaledVector(d.subVectors(b,eye).normalize(),1.9)
        if (clear(eye,b)) { best = far; t.seen = c }
      }
      // What is only heard is placed less well, and no shell is spent on it.
      if (t.seen !== c && (!t.trace || t.trace.t > .8)) {
        const err = fired && far < SHOT ? 1+far*.09 : far < heard(speed,!!c.car) ? 2 : 0
        if (err) { const turn = random()*6.283; t.trace = {x:p.x+Math.cos(turn)*err,y:p.y,z:p.z+Math.sin(turn)*err,t:0,sure:false} }
      }
    }
    if (t.seen) { const p = t.seen.position; t.trace = {x:p.x,y:p.y,z:p.z,t:0,sure:true} }
  }

  // ---- the great gun ---------------------------------------------------------
  // Where a shell fired now would strike, into `into`; false if the gun's own
  // way out is shut.
  function flight(t, into) {
    barrel(t,muzzle)
    barrel(t,a,1.75)
    if (geo.cast(a,muzzle,.06,false) < a.distanceTo(muzzle)-.05) return false
    // The very point laid on, not the way the barrel is drawn: it lags a little.
    a.set(t.mark.x,t.mark.y+.3,t.mark.z)
    d.subVectors(a,muzzle).normalize()
    b.copy(muzzle).addScaledVector(d,FAR+30)
    const l = geo.cast(muzzle,b,.05,true)
    into.copy(muzzle).addScaledVector(d,Math.max(.3,l-.25))
    // On open ground it goes off at the mark itself.
    if (into.distanceTo(muzzle) > a.distanceTo(muzzle)) into.copy(a)
    return true
  }
  function gunnery(t, dt) {
    t.load = Math.max(0,t.load-dt)
    const {trace} = t, d2 = trace ? Math.hypot(trace.x-cx(t),trace.z-cz(t)) : 0
    if (t.lay < 0) {
      if (t.load > 0 || !trace?.sure || trace.t > WORTH || d2 < NEAR || d2 > FAR || Math.abs(wrap(Math.atan2(trace.x-cx(t),trace.z-cz(t))-t.aim)) > .10) return
      t.mark.set(trace.x,trace.y,trace.z)
      if (!flight(t,t.hit)) { t.load = 1; return }
      t.lay = 0
      t.beep = 0
      return
    }
    follows(t.mark,t.seen?.position,t.lay,dt)
    if (!flight(t,t.hit)) { t.lay = -1; t.load = 1.5; return }
    if ((t.lay += dt) < LAY) return
    fire(t)
  }
  function fire(t) {
    t.lay = -1
    t.load = LOAD+random()*1.5
    barrel(t,muzzle)
    report(t,muzzle,t.hit)
    events.push([t.k,'c',...[...muzzle,...t.hit].map(r2)])
    wrecks.burst(t.hit.clone(),SHELL.size,3,SHELL.share)
  }
  // The flash, the smoke and the noise of it, on every machine.
  function report(t, from, to) {
    t.kick = 1
    d.subVectors(to,from).normalize()
    marks?.trace(from,to)
    for (let k = 0; k < 9; k++) blaze?.puff(a.copy(from).addScaledVector(d,k*.16),b.copy(d).multiplyScalar(7-k*.6).add(eye.set(random()-.5,random()*.6,random()-.5)),k < 6)
    for (const s of [-1,1]) for (let k = 0; k < 3; k++) blaze?.puff(from,b.set(d.z*s*(2+k),.5,-d.x*s*(2+k)),false)
    loud('cannon',from,300)
  }

  // ---- the small one -----------------------------------------------------------
  function mild(t, dt) {
    if (t.burst > 0) {
      if ((t.next -= dt) > 0) return
      t.next = GAP
      t.burst--
      const c = t.seen
      if (!c) { t.burst = 0; return }
      chestAt(b,c.position,c.low)
      barrel(t,a,FACE+.9)
      a.x += Math.cos(t.aim)*.3; a.z -= Math.sin(t.aim)*.3
      d.subVectors(b,a).normalize()
      const turn = random()*6.283, r = WIDE*Math.sqrt(random())
      d.x += Math.cos(t.aim)*Math.cos(turn)*r; d.z -= Math.sin(t.aim)*Math.cos(turn)*r; d.y += Math.sin(turn)*r
      d.normalize()
      let l = geo.cast(a,at.copy(a).addScaledVector(d,90),.02,true), met = null
      for (const o of crew.up()) {
        const p = o.position, tall = [1.72,1.1,.45][o.low?.stance ?? 0]
        const k = strikes(a,d,l,heads[0].set(p.x,p.y+.2,p.z),heads[1].set(p.x,p.y+tall-.15,p.z),.27)
        if (k < l) { l = k; met = o }
      }
      at.copy(a).addScaledVector(d,l)
      rattle(a,at,!met)
      events.push([t.k,'m',...[...a,...at].map(r2),met ? 1 : 0])
      met?.struck(STING,{march:{position:a.clone()}},'round')
      return
    }
    if (t.lay >= 0 || !t.seen || (t.mild -= dt) > 0) return
    const p = t.seen.position, far = Math.hypot(p.x-t.x,p.z-t.z)
    if (far < BLIND || far > 58 || Math.abs(wrap(Math.atan2(p.x-t.x,p.z-t.z)-t.aim)) > .16) return
    t.burst = ROUNDS
    t.next = 0
    t.mild = any(MILD)
  }
  function rattle(from, to, wall) {
    marks?.trace(from,to)
    blaze?.puff(from,b.set(0,.3,0),false)
    if (wall) marks?.hit(to,b.subVectors(from,to).normalize(),{small:true})
    loud('distant',from,120)
  }

  // ---- its way -----------------------------------------------------------------
  // Whoever or whatever is close before it, the way it goes.
  function barred(t) {
    const s = Math.sin(t.yaw)*(t.back ? -1 : 1), c = Math.cos(t.yaw)*(t.back ? -1 : 1)
    const ahead = (x, z, long, wide) => { const u = (x-t.x)*s+(z-t.z)*c, v = Math.abs((x-t.x)*c-(z-t.z)*s); return u > 0 && u < HULL.d/2+long && v < HULL.w/2+wide }
    return crew.list.some(o => !o.away && ahead(o.position.x,o.position.z,3.2,.5)) || !!foes?.men.some(m => m.on && !m.dead && ahead(m.march.position.x,m.march.position.z,2.4,.4))
      || !!wrecks.cars?.near(t.x+s*5,t.z+c*5,4).some(o => !o.gone && ahead(o.x,o.z,3.4,1)) || !!covers?.()?.some(o => ahead(o.x,o.z,1.6,.5)) || all.some(o => o !== t && (o.on || o.gone) && ahead(o.x,o.z,6,2.5))
  }
  function roll(t, dt) {
    const {path} = t, was = [t.x,t.z], yaw = t.yaw
    // It stands to lay its gun, and a moment at each end of its way.
    const halt = !path.length || t.lay >= 0 || (t.wait = Math.max(0,t.wait-dt)) > 0 || barred(t)
    t.stood = halt && path.length && t.lay < 0 && !t.wait ? t.stood+dt : 0
    if (t.stood > 3.5 && path.length > 1) { t.stood = 0; t.step = -t.step; t.leg = clamp(t.leg+t.step,0,path.length-1); t.back = !t.back; t.wait = .8 }
    if (halt) {
      t.speed = near(t.speed,0,3.2*dt)
      t.x += Math.sin(t.yaw)*t.speed*dt
      t.z += Math.cos(t.yaw)*t.speed*dt
      t.turning = 0
    } else if (drive(t,path[t.leg],dt)) {
      const round = path.length > 2 && Math.hypot(path[0][0]-path.at(-1)[0],path[0][1]-path.at(-1)[1]) < 1
      if (round) t.leg = (t.leg+1)%path.length
      else if (path.length > 1) {
        if (t.leg+t.step < 0 || t.leg+t.step >= path.length) { t.step = -t.step; t.wait = 3 }
        t.leg += t.step
      } else t.wait = 1e9
    }
    tread(t,(t.x-was[0])*Math.sin(t.yaw)+(t.z-was[1])*Math.cos(t.yaw),wrap(t.yaw-yaw),dt)
  }
  // How far each track has run, and the noise of it.
  function tread(t, on, turn, dt) {
    t.run[0] += on-turn*1.42
    t.run[1] += on+turn*1.42
    const much = dt ? (Math.abs(on)+Math.abs(turn)*1.4)/dt : 0
    if ((t.rumble -= dt) > 0) return
    t.rumble = much > .25 ? .36 : .72
    loud(much > .25 ? 'tracks' : 'idle',at.set(t.x,t.y+1,t.z),much > .25 ? 95 : 60)
    if (much > .25) for (const s of [-1,1]) blaze?.puff(a.set(t.x-Math.sin(t.yaw)*2.9+Math.cos(t.yaw)*s*1.2,t.y+.3,t.z-Math.cos(t.yaw)*2.9-Math.sin(t.yaw)*s*1.2),b.set(0,.5,0),false)
  }
  function turret(t, dt) {
    const {trace} = t
    let want = t.yaw+Math.sin(t.scan*.42)*1.25, tilt = 0
    if (t.lay >= 0) {
      want = Math.atan2(t.mark.x-cx(t),t.mark.z-cz(t))
      tilt = Math.atan2(t.mark.y+.3-t.y-BORE,Math.hypot(t.mark.x-cx(t),t.mark.z-cz(t))-FACE)
    } else if (trace) {
      const dx = trace.x-cx(t), dz = trace.z-cz(t)
      // Where he was last, and a little to both sides of it.
      want = Math.atan2(dx,dz)+(t.seen ? 0 : Math.sin(t.scan*.9)*Math.min(.5,trace.t*.05))
      tilt = Math.atan2(trace.y+.6-t.y-BORE,Math.max(4,Math.hypot(dx,dz)-FACE))
    }
    t.aim = wrap(t.aim+clamp(wrap(want-t.aim),-SLEW*dt,SLEW*dt))
    t.pitch = near(t.pitch,clamp(tilt,-.16,.35),.4*dt)
  }

  // ---- its end -----------------------------------------------------------------
  function wound(t, damage, from = null) {
    if (!t.on || t.gone || damage <= 0) return false
    t.hp = Math.max(0,t.hp-damage)
    // A few rounds do not shake it, nor ring through it.
    const much = damage >= SMALL
    if (much) t.shook = 1
    // It knows more or less where that came from.
    if (from && !t.seen) t.trace = {x:from.x+(random()-.5)*8,y:from.y,z:from.z+(random()-.5)*8,t:0,sure:false}
    if (much) loud('clang',at.set(t.x,t.y+1.6,t.z),160)
    // The blast that did it is still at work: its own comes a moment later.
    if (t.hp <= 0) { ruin(t); t.due = .16; on(t) }
    return true
  }
  function ruin(t, quiet = false) {
    Object.assign(t,{on:false,gone:true,hp:0,lay:-1,burst:0,speed:0,seen:null,trace:null,burnt:quiet ? WRECK : 0})
    draw(t)
  }
  // Every blast in the city, whoever's (wrecks.js); its own do it nothing.
  function blast(p, size) {
    if (tanks.following) return
    for (const t of all) if (t.on) wound(t,harmTo(off(t,p.x,p.y,p.z),size),size >= .7 && crew.up().length ? crew.nearest(t.x,t.z).position : null)
  }
  // A round of the player's: sparks, and a little less of it. Where another
  // machine runs it, that one is told, of several rounds at a time.
  let said = -1e9, sent = 0
  function struck(p, power = 1) {
    const t = all.find(t => (t.on || t.gone) && off(t,p.x,p.y,p.z) < .2)
    if (!t) return false
    if (t.gone) return true
    // Out from the plate, and up.
    const s = Math.sin(t.yaw), c = Math.cos(t.yaw), u = (p.x-t.x)*c-(p.z-t.z)*s, v = (p.x-t.x)*s+(p.z-t.z)*c
    if (Math.abs(u)/HULL.w > Math.abs(v)/HULL.d) d.set(Math.sign(u)*c,0,-Math.sign(u)*s); else d.set(Math.sign(v)*s,0,Math.sign(v)*c)
    d.add(a.set((random()-.5)*1.1,.35+random()*.8,(random()-.5)*1.1)).normalize()
    marks?.trace(p,b.copy(p).addScaledVector(d,7+random()*9))
    loud('ricochet',p,80)
    const rear = v < 0 && Math.abs(v)/HULL.d >= Math.abs(u)/HULL.w, harm = roundTo(power,rear)
    if (!rear && tanks.clock-said > 20) { said = tanks.clock; tell('Đạn thường chỉ ăn từng chút','Bắn vào đuôi xe mạnh gấp đôi. Tên lửa và TNT vẫn nhanh nhất',2.8) }
    if (tanks.following) t.owed += harm; else wound(t,harm)
    return true
  }

  // ---- tick by tick ------------------------------------------------------------
  // What is alike on every machine: the noise of its aiming, the fire of the
  // wreck, and the word when it first comes.
  function show(t, dt) {
    t.scan += dt
    if (t.on && !t.shown && crew.off(t.x,t.z) < KNOWN) { t.shown = true; tell('Xe tăng!','Tên lửa và TNT mạnh nhất. Đạn thường thì bắn vào đuôi xe',3.4) }
    if (t.on && t.lay >= 0 && (t.beep -= dt) <= 0) {
      const share = t.lay/LAY
      t.beep = t.lay > LAY-LOCK ? .07 : .34-.24*share
      loud(t.lay > LAY-LOCK ? 'locked' : 'lock',at.set(t.x,t.y+2,t.z),110)
      if (!heed[t.id]) { heed[t.id] = 1; tell('Xe tăng đang ngắm','Nấp sau tường hoặc ra khỏi vòng đỏ',2.4) }
    }
    if (t.gone && t.burnt < WRECK*4) {
      t.burnt += dt
      const heat = t.burnt < WRECK ? 1-.75*t.burnt/WRECK : .12
      if (crew.off(t.x,t.z) < 150) blaze?.burn(at.set(t.x,t.y+1.7,t.z),dt,heat,2.2,Math.sin(t.yaw),Math.cos(t.yaw))
    }
    draw(t,dt)
  }
  /* `now`, `beat`: the story's (story/director.js). */
  function step(dt, now, beat) {
    if (!dt) return
    tanks.clock += dt
    for (const t of all) {
      if (now.broken[t.id] && !t.gone) ruin(t,!t.on)
      const due = !t.gone && now.at >= 0 && !now.done && !(t.unless && now.broken[t.unless]) && during(t.beats,now.at,beat)
      if (tanks.following && t.owed > 0 && tanks.clock-sent > SENT) { sent = tanks.clock; tanks.told?.(t.k,r2(t.owed)); t.owed = 0 }
      if (tanks.following) { trail(t,dt); show(t,dt); continue }
      if (due && !t.on) { t.on = true; t.heed = {} }
      // Its beats over, it stays till no one is about to see it go.
      if (t.on && !due && crew.off(t.x,t.z) > 100) t.on = false
      if (t.due > 0 && (t.due -= dt) <= 0) wrecks.burst(new T.Vector3(t.x,t.y+1.9,t.z),1.1,3,.6)
      if (t.on && !crew.idle) {
        sense(t,dt)
        turret(t,dt)
        gunnery(t,dt)
        mild(t,dt)
        roll(t,dt)
      } else if (t.on) { t.lay = -1; t.speed = 0 }
      show(t,dt)
    }
  }

  // ---- for the others ------------------------------------------------------------
  function pack() {
    if (!all.some(t => t.on || t.gone)) { events = []; return undefined }
    const s = all.filter(t => t.on || t.gone).map(t => [t.k,t.on ? 1 : 0,r2(t.x),r2(t.z),r2(t.yaw),r2(t.aim),r2(t.pitch),t.lay < 0 ? -1 : r2(t.lay),t.lay < 0 ? 0 : [t.hit.x,t.hit.y,t.hit.z,t.mark.y].map(r2),r2(t.hp)])
    return {s,...events.length && {e:events.splice(0)}}
  }
  function watch(o) {
    const here = new Set()
    for (const v of o?.s ?? []) {
      const t = all[v[0]]
      if (!t || !Array.isArray(v) || ![2,3,4,5,6,7,9].every(k => Number.isFinite(v[k]))) continue
      here.add(t)
      const first = !t.on && !t.gone
      t.told = v
      if (first || t.gone) { t.x = v[2]; t.z = v[3]; t.yaw = v[4]; t.aim = v[5]; t.pitch = v[6] }
      if (v[1] && !t.gone) t.on = true
      else if (!v[1] && !t.gone) ruin(t,first)
      if (v[9] <= t.hp-SMALL && t.on) { t.shook = 1; loud('clang',at.set(t.x,t.y+1.6,t.z),160) }
      if (t.on) t.hp = v[9]
      t.lay = t.on ? v[7] : -1
      if (t.lay >= 0 && Array.isArray(v[8])) { t.hit.fromArray(v[8]); t.mark.set(v[8][0],v[8][3],v[8][2]) }
    }
    for (const t of all) if (t.on && !here.has(t)) t.on = false
    for (const [k,kind,...p] of o?.e ?? []) {
      const t = all[k]
      if (!t || !p.slice(0,6).every(Number.isFinite)) continue
      const from = new T.Vector3(p[0],p[1],p[2]), to = new T.Vector3(p[3],p[4],p[5])
      if (kind === 'c') report(t,from,to); else rattle(from,to,!p[6])
    }
  }
  function trail(t, dt) {
    if (!t.on || !t.told) return
    const v = t.told, k = 1-Math.exp(-9*dt), x = t.x, z = t.z, yaw = t.yaw
    t.x += (v[2]-t.x)*k
    t.z += (v[3]-t.z)*k
    t.yaw = wrap(t.yaw+wrap(v[4]-t.yaw)*k)
    t.aim = wrap(t.aim+wrap(v[5]-t.aim)*k)
    t.pitch += (v[6]-t.pitch)*k
    if (t.lay >= 0) t.lay = Math.min(LAY,t.lay+dt)
    tread(t,(t.x-x)*Math.sin(t.yaw)+(t.z-z)*Math.cos(t.yaw),wrap(t.yaw-yaw),dt)
  }

  const tanks = {all,following:false,clock:0,step,blast,struck,pack,watch,
    // What the rounds of someone at another machine did to it.
    harm(k, damage) { const t = all[k]; if (t && damage > 0 && damage < 40) wound(t,damage) },
    // The one that lives and is here, or null; its bar (status.js).
    get now() { return all.find(t => t.on) ?? null },
    get boss() { const t = all.find(t => t.on && t.shown && crew.off(t.x,t.z) < KNOWN+30) ?? null; return t && {name:NAME,on:true,share:1-t.hp/HP,parts:1,phase:1} },
    // The one that TNT set down here would tear open, or null.
    near:(x, z, r = 3.2) => all.find(t => t.on && off(t,x,t.y,z) < r) ?? null,
    marks:() => all.filter(t => t.on && t.shown).map(t => ({kind:'tank',x:t.x,z:t.z,yaw:t.yaw,alpha:1})),
    // Back to the last beat kept: it is where it began, no better than it was;
    // `now.at` before the first, all of it over again.
    reset(now) {
      const whole = !now || now.at < 0 || now.done
      heed = {}
      events = []
      said = -1e9
      sent = 0
      for (const t of all) {
        const gone = !whole && !!now.broken[t.id], where = t.gone && gone ? [t.x,t.z,t.yaw,t.aim] : null
        fresh(t,whole || t.hp <= 0)
        if (where) [t.x,t.z,t.yaw,t.aim] = where
        if (gone) ruin(t,true); else draw(t)
      }
    }}
  tanks.reset(null)
  return tanks
}
