// The hired guns: men on the soldier's own bones, march and rifle, each
// with a place to fight from, a way there and an eye on the player.
import * as T from 'three'
import {createFigure} from './figure.js'
import {createMarch,wrap} from './march.js'
import {createFall} from './fall.js'
import {soldierPaint} from './paint.js'
import {newArms} from './rifle.js'
import {chestAt,feetAt,headAt} from './stance.js'
import {ATONCE,FIRST,HARDY,HARSH,fair,forSquad} from './growth.js'
import {createTraces,spies} from './hunt.js'
import {veiled} from './story/stealth.js'
import {createCrew} from '../squad/crew.js'
import {createTrack} from '../squad/track.js'
import {MODES} from '../squad/mates.js'
import {PLATE,createPlates,shielded} from './riot.js'
import {HEAVY,SHOT,bite,createRoles,through as armoured} from './roles.js'
import {HALF,PIN,createTogether,rounding} from './together.js'
import {most,reserve} from './few.js'
import {strength} from '../squad/crew.js'
import {OUTING,createFooting,createRounds,leashOf,sally} from './rounds.js'

export const MOST = 8
const BODIES = 20, EYE = 1.55, RATE = .13
// How fast they go about it, against the player's own paces: with the rifle
// up, on the way, and with a long way to go.
const PACE = {ready:.66,walk:.74,run:.62,trot:.68}
// Crouched, how high his eyes and his rifle are; rounds in his magazine, and
// how long he takes to change it.
const MAG = 24, CHANGE = 2.7
// For so many seconds after a burst no other takes the turn of him who fired.
const REST = 1.8
// They come round him, over this much of the circle and no more: some side
// is always left him to have his back to. Of guards only one or two at a time
// (rounds.js).
const ARC = 4.2
// How far a marksman sees, and how long he aims.
const AIM = 1.9
// How far off any of them fires: as far as the player can see a man at all
// (camps.js, GONE), so that no one is shot at who cannot answer. And how far
// apart they keep on their way, and where they stand: a grenade is for one or
// two of them, not for all.
export const FIELD = 140
// So much nearer one of the squad's friends has to be to be shot at before it;
// but every third man would rather have him.
const AIDE = 9
// How far off a man's limbs may move at half the rate.
const AFAR = 55
// From how near to where he was last they go at a walk, their eyes open.
const NIGH = 12
const SPACE = 4.4, STAND = 2.6, PACED = 2.4
// And a guard whose post has lost its lights (home.dark).
const DIM = 36
const {clamp} = T.MathUtils
const any = (a,b) => a+(b-a)*Math.random()
// Where a round counts: joints it passes near, how near, and what it does
// to a man's hundred.
const SPOTS = [['head','head_end',.125,110,'head'],['spine_03','neck',.20,36,'body'],['hip','spine_03',.185,34,'body'],
  ['upperleg_l','lowerleg_l',.095,24,'limb'],['upperleg_r','lowerleg_r',.095,24,'limb'],['lowerleg_l','foot_l',.075,20,'limb'],['lowerleg_r','foot_r',.075,20,'limb'],
  ['upperarm_l','lowerarm_l',.07,20,'limb'],['upperarm_r','lowerarm_r',.07,20,'limb']]

// How far along a ray of length `most` it comes within `r` of a segment, or
// Infinity.
const u = new T.Vector3(), w = new T.Vector3(), e = new T.Vector3()
// How wide a man's rounds go, in radians: `man` {high, lord, skill, aware}, the
// one he fires at so far off and going so fast. Worse at first, and at one who
// runs. FINE, KEEN: what that is of what it was, for the men and for the
// marksmen; the last of them all is as he was. Past 39 metres it
// closes a little, so that they still strike now and then, less the farther.
const FINE = .85, KEEN = .8
export function spread({high, lord, skill = 1, aware = 3}, away, pace = 0) {
  if (high) return (.0045+.03*Math.min(1,Math.max(0,pace-1.5)/5))*(lord ? 1 : KEEN)
  return (.021+.055*Math.exp(-aware*1.1))*(1+Math.min(1.4,pace*.16))/(.72+.28*skill)*(lord ? 1 : FINE*Math.min(1,(39/Math.max(1,away))**.24))
}
export function strikes(o, d, most, a, b, r) {
  u.subVectors(b,a)
  w.subVectors(o,a)
  const uu = u.dot(u), ud = u.dot(d), uw = u.dot(w), dw = d.dot(w), den = uu-ud*ud
  let s = den > 1e-7 ? clamp((uw-ud*dw)/den,0,1) : 0
  let t = clamp(ud*s-dw,0,most)
  s = clamp((uw+ud*t)/uu,0,1)
  t = clamp(ud*s-dw,0,most)
  const gap = e.copy(w).addScaledVector(d,t).addScaledVector(u,-s).lengthSq()
  return gap < r*r ? Math.max(0,t-Math.sqrt(r*r-gap)) : Infinity
}

/* Whether he keeps out of it this moment, one who can: `stay` seconds he is still
   there after a burst, which is when to shoot him; `duck` he has yet to stay away, `change` of his magazine still to do, `turn` whether it is his to
   shoot, `next` seconds before he does, `cover` whether there is something
   before him to be behind. In the open he is ready as soon as it is his turn,
   and behind cover a moment before it. */
export function ducks({stay = 0, duck = 0, change = 0, turn = false, next = 0, cover = false}) {
  if (stay > 0) return false
  if (duck > 0 || change > 0) return true
  if (!turn) return true
  return cover && next > .45
}

/* `ground`: ground.js; `player`: {motor, down, struck(damage, from)};
   `marks`; `say(name, from, ...)`: a sound out in the street; `crew`: all
   who play together (squad/crew.js), of whom each man is after one.
   Of several machines one runs the men; at the others they are `following`,
   that is, only drawn as they are told of (`pack`, `follow`, `fell`). */
export function createFoes(ctx, kit, {ground, player, marks, say, steel = null, crew = createCrew({motor:player.motor,player,ground})}) {
  const {motor} = player, {geo} = motor, {self} = crew
  const paint = {body:soldierPaint(ctx,kit,true,true),steel:soldierPaint(ctx,kit,false,true)}
  const men = [], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), eye = new T.Vector3(), chest = new T.Vector3(), o1 = new T.Vector3(), d1 = new T.Vector3()
  const turn = new T.Quaternion(), point = new T.Vector3()
  const plates = steel ? createPlates(ctx,steel) : null
  // The shotgun's paint is the player's guns', but not lit by his own flash.
  const guns = soldierPaint(ctx,kit,false,false,true)
  Object.assign(guns.uniforms,{flash:{value:0},drench:{value:0}})
  let clock = 0, thinker = 0
  // How many of the squad there are to reckon with (growth.js); a duel is as
  // for one alone, but for what the story itself makes of their number.
  const many = () => foes.duel ? 1 : strength(crew)
  const together = createTogether()
  // What each of the squad has had of them in the last moments.
  const blows = new Map()
  const extra = (man, prey) => man.lord || man.led || prey.aide ? 1 : many()
  // A round of his has struck: what it does, more to a larger squad, but never
  // all at once.
  function harm(man, prey, damage) {
    const n = extra(man,prey)
    if (n < 2) return prey.struck(damage,man,'round')
    if (!blows.has(prey)) blows.set(prey,[])
    const done = fair(blows.get(prey),clock,man,damage*forSquad('harm',n),foes.whole)
    if (done > 0) prey.struck(done,man,'round')
  }
  // Where those sent after the squad believe each of it to be (hunt.js).
  const traces = createTraces()
  // Those among them who are not riflemen.
  const special = createRoles(ctx,kit,{men,crew,feet:motor.feet,steel,raise:(...o) => raise(...o),clear:(p, q) => clear(p,q),traces,say})

  // What guards do while all is quiet; the ways of a round are looked for on
  // the player's map of squares, where that is of his height.
  const rounds = createRounds({footing:createFooting(geo,motor.feet),route(man, x, z) {
    const {ground} = man.prey, p = man.march.position
    return ground?.ready && Math.abs(ground.height(p.x,p.z)-p.y) < 1 ? ground.route(p.x,p.z,x,z,4000) : null
  }})

  function recruit() {
    const arms = newArms(), march = createMarch(ctx,arms,geo), figure = createFigure(ctx,kit,paint,guns)
    const man = {arms,march,figure,fall:createFall(figure.rig),on:false,dead:false,hp:100,gone:0,yaw:0,pitch:0,first:true,
      way:null,spot:null,wait:0,burst:0,next:0,seen:false,aware:0,lost:0,stuck:0,look:0,flinch:0,daze:0,rank:0,since:0,strafe:0,bearing:0,sunk:0,
      trail:null,home:null,low:0,duck:0,stay:0,change:0,mag:MAG,hid:false,known:0,fresh:0,place:new T.Vector3(),gun:new T.Vector3(),name:men.length,gen:0,prey:self,track:createTrack([3,4]),bits:0,action:null,pose:{speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0}}
    figure.root.name = 'Hired gun'
    figure.root.visible = false
    figure.body.frustumCulled = true
    ctx.scene.add(figure.root)
    men.push(man)
    return man
  }
  const flash = Array.from({length:3},() => marks.flare())

  // Whether nothing of the city's stands between two points.
  // Smoke hides as a wall does (ordnance/clouds.js).
  const clear = (p, q) => { if (foes.veil(p,q)) return false; const l = p.distanceTo(q); return geo.cast(p,q,.03,false) > l-.02 }
  const playerChest = (into, prey) => chestAt(into,prey.position,prey.low)
  const spared = prey => prey.down || prey.away
  // Those whom they may be after: the squad, and those who fight along with it
  // (story/allies.js), who count for nothing else that is asked of the squad.
  const targets = () => foes.aides.length ? [...crew.list,...foes.aides] : crew.list
  // Whom he is after: the nearest who can still fight, but for a little
  // the one he already has.
  function pick(man) {
    const p = man.march.position
    let best = null, least = Infinity
    for (const c of targets()) {
      if (spared(c)) continue
      const d = Math.hypot(c.position.x-p.x,c.position.z-p.z)-(c === man.prey ? 6 : 0)+(c.aide ? man.name%3 ? 2*AIDE : -AIDE : 0)
      if (d < least) { least = d; best = c }
    }
    if (!best || best === man.prey) return
    man.prey = best
    man.aware = Math.min(man.aware,.3)
    man.mark = 0
  }

  /* A place to come from: a way off, out of sight, with a way to the
     player. Null when this try finds none. `from`, `to`: how far off. */
  // `lost`: there is no way to him from anywhere, a door blocked perhaps: then
  // from the street all the same, some way off, and not from a yard shut off.
  function gate(view, hidden = true, from = 34, to = 62, lost = false) {
    const up = crew.up(), prey = up[Math.floor(Math.random()*up.length)] ?? self, {ground} = prey
    const q = prey.position, turn = any(0,Math.PI*2), r = any(from,to)
    const spot = ground.settle(q.x+Math.cos(turn)*r,q.z+Math.sin(turn)*r)
    if (!spot) return null
    const [x,z] = [spot[0]+.5,spot[1]+.5]
    for (const m of men) if (m.on && !m.dead && Math.hypot(m.march.position.x-x,m.march.position.z-z) < 3) return null
    a.set(x,ground.height(x,z)+1.3,z)
    // Out of all sight: the player may turn round.
    if (hidden && watched(a,view)) return null
    if (ground.route(x,z,q.x,q.z,to > 62 ? 14000 : 7000)) return {x,z,ground}
    const on = lost && ground.settle(x+Math.cos(turn+1.6)*45,z+Math.sin(turn+1.6)*45)
    return on && ground.route(x,z,on[0]+.5,on[1]+.5,14000) ? {x,z,ground} : null
  }
  const watched = (at, view) => clear(at,view.position) || crew.up().some(c => clear(at,headAt(chest,c.position,c.low)))
  // The same of a man who would be put at (x, z), his feet at y.
  const plain = (x, y, z, view) => watched(a.set(x,y+1.3,z),view)
  // Whether a place found a while ago will still do: no one sees it, and the
  // squad has neither come upon it nor gone far off.
  function fits({x, z, ground}, view, least, most) {
    const d = crew.off(x,z)
    return d > least && d < most && !watched(a.set(x,ground.height(x,z)+1.3,z),view)
  }
  // The red line of a marksman's sight, brighter as he comes to fire.
  const rays = Array.from({length:7},() => {
    const uniforms = {from:{value:new T.Vector3()},to:{value:new T.Vector3()},power:{value:0}}
    const glow = ctx.beam ?? (m => Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    const mesh = new T.Mesh(new T.PlaneGeometry(1,1,24,1).translate(.5,.5,0),glow(new T.ShaderMaterial({name:'Marksman line',side:T.DoubleSide,uniforms,vertexShader:`uniform vec3 from,to; varying float across,far_;
void main(){ vec3 p=mix(from,to,position.x),w=normalize(cross(to-from,cameraPosition-p)); far_=length(cameraPosition-p); across=position.y*2.-1.;
  gl_Position=projectionMatrix*viewMatrix*vec4(p+w*across*max(.012,far_*.0017),1.); }`,
      fragmentShader:`uniform float power; varying float across,far_;
void main(){ float a=power*pow(max(0.,1.-abs(across)),1.5)*smoothstep(.6,3.,far_); gl_FragColor=vec4(vec3(1.9,.08,.05)*a,a); }`})))
    mesh.name = 'Marksman line'
    mesh.frustumCulled = mesh.visible = false
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return mesh
  })
  /* `trail`: a long way to come by first, [x, z, ...]; `home`: the post he
     watches and stays by (camps.js); `fresh`: seconds he is still tracked;
     `high`: how far over the street a marksman stands; `patch` {x, z, r}: the
     part of the post he keeps to, and `round` of the man made, the one he
     walks while he is calm (rounds.js); `chief`: what the commander of one can take; `role`: a kind
     of his own (roles.js). One who is `calm` stands his watch and
     leaves the player be (camps.js). */
  // Whether there is a body for one more.
  const free = () => men.some(m => (!m.on || m.dead) && !m.kept)
  function enlist({x, z}, skill, {trail = null, home = null, post = 0, camp = null, fresh = 0, high = 0, patch = home, chief = 0, plate = false, role = null} = {}) {
    // One is `kept` for someone the story has yet to bring (story/boss.js).
    const man = men.find(m => !m.on && !m.kept) ?? men.filter(m => m.dead && !m.kept).sort((p,q) => q.gone-p.gone)[0]
    if (!man) return null
    return raise(man,{x,z},skill,{trail,home,post,camp,fresh,high,patch,chief,plate,role})
  }
  function raise(man, {x, z}, skill, {trail = null, home = null, post = 0, camp = null, fresh = 0, high = 0, patch = home, chief = 0, plate = false, role = null} = {}) {
    const prey = crew.nearest(x,z), q = prey.position, {ground} = prey
    // Who fell in this body last, and where, for who had an eye on him (story/locks.js).
    man.last = man.dead ? {gen:man.gen,...man.march.position} : null
    man.gen++
    man.track.clear()
    Object.assign(man,special.fresh(role,skill))
    if (!chief) man.tough *= forSquad('stand',many())
    Object.assign(man,{prey,on:true,dead:false,hp:(chief || 100)*foes.hardy*man.tough,chief:!!chief,lord:false,gone:0,first:true,way:null,spot:null,wait:any(0,.4),burst:0,next:0,seen:false,aware:0,lost:0,stuck:0,
      flinch:0,daze:0,adrift:0,bide:0,patience:any(.8,2),side:null,seen:false,away:50,since:9,strafe:0,sunk:0,skill,bearing:Math.atan2(z-q.z,x-q.x)+any(-.8,.8),range:any(9,24),trail,home,post,camp,fresh,high,patch,calm:!!home,trot:false,stung:false,bound:false,
      // For one not alarmed yet (story/stealth.js): which way he is made to
      // look, or null; whether he halts, holds his rifle up, can be hurt.
      turn:null,halt:false,aim:false,safe:false,mail:null,rests:false,worth:1,led:false,hurry:false,trot:false,mind:null,faces:null,sally:0,tied:0,stays:false,spare:false,out:false,...rounds.fresh(),aboard:null,trace:-1,sure:false,plate:plate && !high ? PLATE.hp : 0,low:0,duck:0,stay:0,change:0,mag:MAG,hid:false,mark:0,aimed:0,known:fresh > 0 ? 1 : 0})
    Object.assign(man,{pins:false,covers:false,blind:false,flank:null,balked:0,opened:null})
    if (role === 'heavy') man.mail = (part, way, at) => clang(man,part,way,at)
    // Behind a shield he comes closer.
    if (man.plate) man.range = any(7,12)
    if (role === 'rush') man.mag = SHOT.size
    special.dress(man)
    man.pose.seat = null
    man.place.set(x,0,z)
    // Sent after him: they were told about where he is.
    if (!home && traces.of(prey).t > 10) traces.mark(prey,8)
    Object.assign(man.arms,newArms(),{point:man.arms.point})
    man.yaw = Math.atan2(-(q.x-x),-(q.z-z))
    if (home) man.yaw = home.yaw+Math.PI
    man.march.reset(new T.Vector3(x,(high ? -19.1+high : ground.height(x,z)+.1),z),man.yaw+Math.PI)
    man.figure.root.visible = man.figure.body.visible = man.figure.gun.visible = man.figure.mag.visible = true
    return man
  }

  // Thick armour before him: it rings, and sparks fly.
  let rang = 0
  function clang(man, part, way, at) {
    const k = armoured(man.yaw,way,part), t = performance.now()
    if (k < .5 && at && t-rang > 70) { rang = t; marks.hit(at,o1.copy(way).negate().normalize(),{small:false,metal:true}); say('ricochet',at,at.distanceTo(ctx.camera.position)) }
    return k
  }
  /* What there is at (x, z) to be behind: null, or {x, z}, the next step from
     there, where he is out of sight on his feet: they never kneel. `chest`:
     the player's, set already. */
  const SIDES = [[1,0],[-1,0],[0,1],[0,-1]]
  function cover(ground, x, z) {
    const y = ground.height(x,z)
    // Only by a wall or a car is there one.
    const i = Math.floor(x), j = Math.floor(z)
    if (SIDES.every(([s,t]) => ground.open(i+s,j+t))) return null
    for (const [s,t] of SIDES) if (ground.open(i+s,j+t) && !clear(a.set(x+s,y+EYE,z+t),chest)) return {x:x+s,z:z+t}
    return null
  }
  // One who does not mind the rounds: the marksman, a commander, a man behind
  // a shield, and those who are told what to do (story/).
  const bold = man => man.led || man.role === 'rush' || man.role === 'heavy' || special.busy(man) || man.high || man.chief || man.calm || man.pinned || man.halt || man.aim || man.turn !== null || man.plate > 0

  // Whether that is at the foot of the hill the player is on, or on it while he
  // is below: near him on the map alone. No bridge is so high.
  const under = (ground, x, z, q) => ground.open(Math.floor(q.x),Math.floor(q.z)) && Math.abs(ground.height(x,z)-ground.height(q.x,q.z)) > 10

  // Somewhere to fight from: in sight of the player, not too near or far,
  // apart from the others, and best with something close by to stand behind.
  function choose(man) {
    const {ground} = man.prey, q = traces.of(man.prey), p = man.march.position
    // One of a post goes round him as far as his leash.
    const leash = man.sally > 0 ? leashOf(man) : Infinity
    let best = null
    for (let k = 0; k < 26; k++) {
      const bearing = (man.side ?? man.bearing)+any(-1,1)*((man.side === null ? .5 : .2)+k*.09), r = clamp(man.range+any(-5,6),7,30)
      const x = Math.floor(q.x+Math.cos(bearing)*r)+.5, z = Math.floor(q.z+Math.sin(bearing)*r)+.5
      const i = Math.floor(x), j = Math.floor(z)
      if (!ground.open(i,j)) continue
      if (leash < Infinity && Math.hypot(x-man.patch.x,z-man.patch.z) > leash) continue
      let score = (man.sally > 0 ? -.12*Math.hypot(x-p.x,z-p.z)-16*Math.abs(wrap(bearing-man.side)) : -.32*Math.hypot(x-p.x,z-p.z))+any(0,3)
      if (men.some(m => m !== man && m.on && !m.dead && Math.hypot((m.spot?.x ?? m.march.position.x)-x,(m.spot?.z ?? m.march.position.z)-z) < 5)) score -= 24
      if (!ground.paved(i,j)) score -= 26
      if (under(ground,x,z,q)) score -= 60
      if (foes.hot(x,z)) score -= 40
      a.set(x,ground.height(x,z)+EYE,z)
      const sees = clear(a,playerChest(chest,man.prey))
      if (!sees) score -= 9
      // Looked for only where it could make this the best of them.
      const behind = sees && !bold(man) && (!best || score+14 > best.score) ? cover(ground,x,z) : null
      if (behind) score += 14
      else if (SIDES.some(([s,t]) => !ground.open(i+s,j+t))) score += 3
      if (!best || score > best.score) best = {x,z,score,behind,paved:ground.paved(i,j)}
    }
    if (!best) return false
    // In the road only when nothing better turns up for a while.
    if (!best.paved && (man.poor = (man.poor ?? 0)+1) < 6) return null
    man.poor = 0
    const way = ground.route(p.x,p.z,best.x,best.z)
    if (!way) return false
    man.spot = best
    man.way = way
    man.stuck = 0
    return true
  }

  /* His way round to a side (together.js): first out to one half of it, wide of
     where the squad looks and out of its sight if he can; then in from there
     (choose). One way a turn is looked for, as ever. Whether that is seen to. */
  function round(man) {
    const {flank} = man, {ground} = man.prey, p = man.march.position, q = traces.of(man.prey)
    if (q.t > 7) { together.balk(man); return false }
    if (flank.leg === 0) {
      let to = null
      playerChest(chest,man.prey)
      for (let k = 0; k < 4 && !to?.hidden; k++) {
        const turn = flank.mid+flank.hand*flank.by*(HALF+.12*(k%2)), r = clamp(Math.max(man.away,19)+4*(k >> 1)+any(0,3),18,36), s = ground.settle(q.x+Math.cos(turn)*r,q.z+Math.sin(turn)*r)
        if (!s) continue
        const x = s[0]+.5, z = s[1]+.5
        if (under(ground,x,z,q) || foes.hot(x,z)) continue
        const hidden = !clear(a.set(x,ground.height(x,z)+EYE,z),chest)
        if (!to || hidden) to = {x,z,hidden}
      }
      const way = to && ground.route(p.x,p.z,to.x,to.z)
      if (!way) { together.balk(man); return false }
      Object.assign(man,{way,spot:null,stuck:0,wait:0})
      flank.leg = 1
      return true
    }
    if (man.way) return true
    if (flank.leg === 1) {
      if (!choose(man)) { if ((flank.lost = (flank.lost ?? 0)+1) > 5) together.balk(man); return !!man.flank }
      flank.leg = 2
      return true
    }
    // He is there: from now on he fires from where he stands.
    if (flank.leg === 2) { flank.leg = 3; man.wait = any(3,5) }
    return false
  }

  // Out of touch: to where the player was last, and then about it, from one
  // corner to the next, farther out the longer it takes.
  function search(man) {
    const {ground} = man.prey, trace = traces.of(man.prey), p = man.march.position
    man.spot = null
    if (man.trace !== trace.n) {
      man.trace = trace.n
      const to = ground.settle(trace.x+any(-2.5,2.5),trace.z+any(-2.5,2.5)), way = to && Math.hypot(trace.x-p.x,trace.z-p.z) > 4 && ground.route(p.x,p.z,to[0]+.5,to[1]+.5,16000)
      if (way) { man.way = way; man.stuck = 0; man.wait = 0; return }
    }
    const wide = Math.min(34,9+trace.t*.6)
    let best = null
    for (let k = 0; k < 10; k++) {
      const turn = any(0,6.283), r = wide*Math.sqrt(Math.random()), to = ground.settle(trace.x+Math.cos(turn)*r,trace.z+Math.sin(turn)*r)
      if (!to) continue
      const [i,j] = to, x = i+.5, z = j+.5
      let score = any(0,5)-.12*Math.hypot(x-p.x,z-p.z)-(ground.paved(i,j) ? 0 : 6)-(foes.hot(x,z) ? 40 : 0)-(under(ground,x,z,trace) ? 60 : 0)
      if (Math.hypot(x-p.x,z-p.z) < 5) score -= 6
      for (const m of men) if (m !== man && m.on && !m.dead && Math.hypot(m.march.position.x-x,m.march.position.z-z) < 6) score -= 3
      for (const [s,t] of [[1,0],[-1,0],[0,1],[0,-1]]) if (!ground.open(i+s,j+t)) { score += 3; break }
      if (!best || score > best.score) best = {x,z,score}
    }
    man.way = best && ground.route(p.x,p.z,best.x,best.z,5000)
    man.stuck = 0
    man.wait = man.way ? 0 : .8
  }

  // How far off he makes the player out: less by night and before he is
  // roused, and the last of them all as he always did.
  const range = (man, gloom) => man.high ? man.lord || gloom ? 105 : FIELD : man.home?.dark ? DIM : man.calm || man.lord || gloom ? 75 : FIELD

  // One who watches a post keeps to it, and one there is no place for yet
  // (few.js) to where he is: somewhere in it from which he sees
  // the player, if there is such a place, and not where he is already. The one
  // who stays by what they guard keeps closer still.
  function keep(man) {
    const {ground} = man.prey, p = man.march.position, q = man.prey.position, near = man.spare && man.home.chase, home = near ? p : man.patch, wide = near ? 9 : man.stays ? Math.max(3,home.r*.7) : home.r*1.3
    let best = null
    for (let k = 0; k < 14; k++) {
      const x = Math.floor(home.x+any(-wide,wide))+.5, z = Math.floor(home.z+any(-wide,wide))+.5
      if (!ground.open(Math.floor(x),Math.floor(z))) continue
      if (men.some(m => m !== man && m.on && !m.dead && Math.hypot((m.spot?.x ?? m.march.position.x)-x,(m.spot?.z ?? m.march.position.z)-z) < 4.6)) continue
      const far = Math.hypot(x-p.x,z-p.z)
      let score = any(0,2)-.15*far-(far < 2.4 ? 9 : 0)-(foes.hot(x,z) ? 30 : 0)-(man.home.chase && Math.hypot(x-q.x,z-q.z) < 7 ? 8 : 0)
      a.set(x,ground.height(x,z)+EYE,z)
      const sees = man.away < FIELD && clear(a,playerChest(chest,man.prey)), behind = sees && !bold(man) && (!best || score+14 > best.score) ? cover(ground,x,z) : null
      if (sees) score += behind ? 14 : 6
      if (!best || score > best.score) best = {x,z,score,behind,paved:false}
    }
    const way = best && ground.route(p.x,p.z,best.x,best.z,Math.hypot(best.x-p.x,best.z-p.z) > 12 ? 5000 : 1200)
    if (way) { man.spot = best; man.way = way; man.stuck = 0 }
    else man.wait = 1.5
  }

  // Whether a car comes by where he would be in the next moments, going
  // this way.
  const cars = []
  function traffic(p, x, z) {
    for (const s of geo.query(p.x-22,p.z-22,p.x+22,p.z+22,cars,p.y+.3,p.y+1.6)) {
      if (!s.dynamic || Math.abs(s.vx)+Math.abs(s.vz) < 1) continue
      for (const t of [.35,.8,1.25,1.7]) {
        const dx = p.x+x*6.5*t-s.x-s.vx*t, dz = p.z+z*6.5*t-s.z-s.vz*t
        if (Math.abs(dx*s.cos-dz*s.sin) < s.w/2+.8 && Math.abs(dx*s.sin+dz*s.cos) < s.d/2+1.4) return true
      }
    }
    return false
  }

  // Whether he goes by what he sees and hears himself: one sent after the
  // squad, or one of a place who is out looking for him (hunt.js, seekers).
  const loose = man => (!man.home || !!man.out && !man.spare && !man.calm) && !man.high && !man.sure

  // What he sees and means to do, one or two men a tick.
  function think(man) {
    pick(man)
    const {ground} = man.prey, p = man.march.position, q = man.prey.position
    const away = Math.hypot(p.x-q.x,p.z-q.z)
    eye.copy(p).setY(p.y+EYE)
    // Out of sight beside his place he still knows what he would see from it.
    if (man.hid && man.spot) eye.set(man.spot.x,p.y+EYE,man.spot.z)
    const gloom = foes.gloom(q.x,q.z), had = man.seen, hunts = loose(man)
    // One sent after him has only his own eyes; a guard at his post is told.
    man.seen = !(man.daze > 0) && (hunts ? man.stung || spies({x:p.x,z:p.z,yaw:man.yaw},{x:q.x,z:q.z,stance:man.prey.low?.stance ?? 0,speed:man.prey.velocity.length(),dark:gloom},had) : away*veiled({x:p.x,z:p.z,yaw:man.yaw},{x:q.x,z:q.z,dark:gloom}) < range(man,gloom)) && (clear(eye,playerChest(chest,man.prey)) || clear(eye,headAt(chest,q,man.prey.low)))
    man.away = away
    if (hunts && (man.seen || man.stung)) { traces.mark(man.prey,man.seen ? 0 : 4); man.trace = man.seen ? traces.of(man.prey).n : -1 }
    if (hunts) man.stung = false
    // Who holds the place calls out to those who went where he is.
    else if (man.seen && !man.calm && man.home?.sends) traces.mark(man.prey,0)
    // One of a post, or of a team on its round, who goes about him as well: at
    // a post with `rounds` those whose turn it is, seen or not.
    const roams = !!man.home && !hunts && !man.spare && !man.chief && !man.calm && !man.bound && (man.sally > 0 || man.seen && (man.home.chase || !man.home.rounds && man.name%2 === 1 && !!man.patch && Math.hypot(man.patch.x-q.x,man.patch.z-q.z) < OUTING))
    if (roams) traces.mark(man.prey,0)
    if (man.high || man.calm || man.pinned || man.aboard || man.led) return
    // Whether what he is behind still does him any good.
    if (!man.way && man.spot?.behind) {
      playerChest(chest,man.prey)
      man.spot.behind = cover(ground,man.spot.x,man.spot.z)
      if (!man.spot.behind) man.wait = Math.min(man.wait,.4)
    }
    if (man.trail) {
      // Still a long way off: along the way he was sent, till the streets
      // round the player are known to him.
      const end = man.trail.length < 4 && Math.hypot(man.trail[0]-p.x,man.trail[1]-p.z) < 2.5
      if (ground.ready && (away < 62 || end)) { man.trail = null; man.way = null; man.wait = 0 }
      else {
        if (!man.way) {
          // Held up by something parked: a little to a side, then on.
          while (man.trail.length > 2 && Math.hypot(man.trail[0]-p.x,man.trail[1]-p.z) < 1.2) man.trail.splice(0,2)
          man.way = man.held ? [p.x+any(-3,3),p.z+any(-3,3),...man.trail] : man.trail.slice()
          man.held = true
        }
        return
      }
    }
    // One who runs at him is held back by it too.
    const held = man.role === 'rush' && !!man.home?.rounds && !hunts && Math.hypot(man.patch.x-q.x,man.patch.z-q.z) > leashOf(man)
    if (!held && special.think(man)) return
    if (man.home && !hunts && !roams && !rounding(man)) {
      if (!man.way && away < FIELD && (man.wait <= 0 || away < 40 && man.lost > 2.5)) { keep(man); man.lost = 0 }
      return
    }
    if (rounding(man) && round(man)) return
    // What is known of him is new, or he is in sight again: no more searching.
    const lost = !man.seen && traces.of(man.prey).t > 2.2
    if (man.way && !man.spot && (man.seen && !had || !man.seen && man.trace !== traces.of(man.prey).n)) { man.way = null; man.wait = 0 }
    const idle = !man.way
    if (lost && !man.sure) { if (idle && man.wait <= 0 && man.duck <= 0 && man.change <= 0) search(man); return }
    // Carried up onto a car's roof, or left out in the road, he moves on.
    const bare = !ground.paved(Math.floor(p.x),Math.floor(p.z)) && man.spot?.paved
    if (idle && man.duck <= 0 && man.change <= 0 && (bare || man.wait <= 0 || man.lost > (man.blind ? PIN.blind : 1.6) || away < 4.5)) {
      if (choose(man) === false) {
        man.wait = .6
        // Round there is no way for one of a post: he holds it.
        if (man.sally > 0) { man.sally = .01; return }
        // Nowhere near the player to go: straight at him, then.
        const at = traces.of(man.prey)
        man.way = ground.route(p.x,p.z,at.x,at.z,7000)
        man.spot = null
      }
    }
  }

  // `leave`: whether he may shoot this tick (battle.js hands out turns).
  function live(man, t, dt, leave) {
    const {march,arms,pose,figure,prey} = man, {ground} = prey, p = march.position
    man.since += dt
    man.wait -= dt
    man.flinch = Math.max(0,man.flinch-dt)
    man.lost = man.seen ? 0 : man.lost+dt
    man.aware = clamp(man.aware+(man.seen ? dt : -dt*.6),0,3)
    // The aim comes round to the player; or to where he is going.
    playerChest(chest,prey)
    a.set(p.x,p.y+1.42-.45*man.low,p.z)
    d.subVectors(chest,a)
    // One who keeps up the fire while another goes round: at where he saw him last.
    if (man.blind) { const at = traces.of(prey); chest.set(at.x,chest.y,at.z); d.subVectors(chest,a) }
    const flat = Math.hypot(d.x,d.z), sees = man.seen || man.blind, dash = rounding(man) && !!man.way && flat > 9
    // Without him in sight he looks and runs to where he believes him to be.
    const hunts = loose(man), trace = hunts && !man.seen ? traces.of(prey) : null, gap = trace ? Math.hypot(trace.x-p.x,trace.z-p.z) : flat
    let x = 0, z = 0, haste = 1, road = false
    // Whether he rests: till it is his turn, after each burst, once he is hit,
    // and while he changes his magazine. Behind a corner then, or on the move.
    man.duck -= dt
    man.stay -= dt
    if (man.change > 0 && (man.change -= dt) <= 0) man.mag = man.role === 'rush' ? SHOT.size : MAG
    // One who runs at the player, and one with something else to do.
    const rush = man.role === 'rush', busy = special.busy(man)
    const brave = bold(man) || man.daze > 0, behind = !man.way && man.spot?.behind || null
    const down = !brave && !man.way && man.aware > .2 && ducks({stay:man.stay,duck:man.duck,change:man.change,turn:leave,next:man.next,cover:!!behind})
    const aside = behind?.x !== undefined && !brave && Math.hypot(man.spot.x-p.x,man.spot.z-p.z) < 2.2
    man.hid = aside
    if (man.way) {
      const slack = man.trail ? 1 : man.high ? .15 : .45
      while (man.way.length && Math.hypot(man.way[0]-p.x,man.way[1]-p.z) < slack) { man.way.splice(0,2); if (man.trail) { man.trail = man.way.length ? man.way.slice() : man.trail; man.held = false } }
      if (!man.way.length) { man.way = null; man.wait = trace && trace.t > 2.2 ? any(1.2,2.8) : man.home?.rounds && !man.home.chase && !hunts ? any(2,4)*(man.spot?.behind ? 1.4 : 1) : any(2.6,5.5)/(.8+.25*man.skill)*(man.spot?.behind ? 2.4 : 1) }
      else {
        const l = Math.hypot(man.way[0]-p.x,man.way[1]-p.z)
        x = (man.way[0]-p.x)/l; z = (man.way[1]-p.z)/l
        // At the kerb he lets the cars by.
        const i = Math.floor(p.x), j = Math.floor(p.z)
        road = !ground.paved(i,j) && !!man.spot?.paved
        if (!road && !ground.paved(Math.floor(p.x+x*1.1),Math.floor(p.z+z*1.1)) && traffic(p,x,z)) { x = z = 0; man.stuck = 0 }
        else man.stuck = march.runSpeed < .5 ? man.stuck+dt : Math.max(0,man.stuck-dt)
        if (man.stuck > .9) { man.way = null; man.wait = 0; man.stuck = 0 }
        if (!man.spot && man.seen && flat < man.range && !busy && !man.strolls && !man.led && !man.flank) man.way = null
      }
    } else if (aside) {
      // Behind the corner, or out from it to shoot.
      const to = down ? behind : man.spot, l = Math.hypot(to.x-p.x,to.z-p.z)
      if (l > .22) { x = (to.x-p.x)/l; z = (to.z-p.z)/l }
    } else if (man.seen && !behind && !brave && down || man.seen && man.strafe && !behind) {
      // To one side and back while he waits, reloads or has just been hit, and
      // a step between bursts, if there is room; never far from his place.
      if (!man.strafe) man.strafe = Math.random() < .5 ? -1 : 1
      const off = man.spot ? [p.x-man.spot.x,p.z-man.spot.z] : [0,0]
      if (down && (off[0]*-d.z+off[1]*d.x)/flat*man.strafe > PACED) man.strafe = -man.strafe
      x = -d.z/flat*man.strafe; z = d.x/flat*man.strafe
      if (!ground.paved(Math.floor(p.x+x*.8),Math.floor(p.z+z*.8))) { x = z = 0; man.strafe = down ? -man.strafe : 0 }
    }
    // The men keep a little apart.
    if (!man.high) for (const m of men) {
      if (m === man || !m.on || m.dead) continue
      const dx = p.x-m.march.position.x, dz = p.z-m.march.position.z, l = Math.hypot(dx,dz)
      if (!(l > .01)) continue
      const u = dx/l, v = dz/l
      // Far apart only where there is ground to give way on, not off a jetty.
      const room = man.calm || man.lord || !ground.open(Math.floor(p.x+u*.9),Math.floor(p.z+v*.9)) ? 1.3 : man.way ? SPACE : man.spot?.behind ? 1.3 : STAND
      const by = (room-l)/room*1.3
      if (by > .05) { x += u*by; z += v*by }
    }
    // Stunned he stands where he is, his hands down, and sees nothing.
    const dazed = man.daze > 0
    if (dazed) { man.daze -= dt; man.aware = man.mark = man.burst = man.stuck = 0; man.next = Math.max(man.next,.6) }
    if (man.halt || dazed || man.rising > 0 || busy && man.face !== null) x = z = 0
    const wet = march.action.mode === 'swim'
    const ready = !dazed && !busy && !dash && (!man.led || man.aim) && !(rush && flat > SHOT.reach) && (man.aim || !wet && !man.calm && sees && flat < (man.lord ? man.high ? 105 : 48 : FIELD) && !(road && man.way && flat > 9 && !leave) && !(man.way && flat > man.range+12 && !leave))
    arms.ready = ready
    // His gun has to come up before the first shot.
    if (rush && ready && !man.near) man.next = Math.max(man.next,.45)
    man.near = ready
    // Out of sight he does not hold the rifle up, and out of it he is up only
    // once he stands.
    const hidden = down && (!!behind || man.change > 0) || rush && man.change > 0
    const want = dazed ? man.yaw+Math.sin(clock*2.1+man.name)*.16 : man.face !== null ? man.face : man.turn !== null ? man.turn : man.gaze !== null && man.calm && !x && !z ? man.gaze+.2*Math.sin(clock*.5+man.name)
      // One of a post in a fight looks to where he was seen last.
      : man.home?.rounds && !trace && !man.calm && !man.seen && !x && !z ? Math.atan2(p.x-traces.of(prey).x,p.z-traces.of(prey).z)+.5*Math.sin(clock*.9+man.name*2)
      : man.home && !trace && (man.calm || !man.seen) && !x && !z ? man.home.yaw+Math.PI+.7*Math.sin(clock*.35+man.post*2)
      : trace && !x && !z ? (gap > 3 ? Math.atan2(p.x-trace.x,p.z-trace.z) : man.bearing)+1.5*Math.sin(clock*1.1+man.name*2)
      : ready || !x && !z ? Math.atan2(-d.x,-d.z) : Math.atan2(-x,-z)
    man.yaw += wrap(want-man.yaw)*(1-Math.exp(-(man.led && man.keen ? man.keen : man.plate > 0 ? 2.4 : man.role === 'heavy' ? HEAVY.turn : ready ? 7 : man.calm && man.gaze !== null && !x && !z && man.turn === null ? 3 : 9)*dt))
    man.pitch += ((ready ? Math.atan2(-d.y,flat) : 0)-man.pitch)*(1-Math.exp(-8*dt))
    const l = Math.hypot(x,z)
    if (l > 1) { x /= l; z /= l }
    // Out of sight and far he runs; hit, he falters.
    const far = man.led ? !!man.hurry && !ready : !ready && !(man.plate > 0) && (rush && man.seen || busy || !man.home || (hunts || man.home.chase || man.sally > 0) && !man.calm) && ((man.home && !hunts ? flat : gap) > (trace ? NIGH : 26) || road || dash)
    haste = man.led ? 1 : (man.flinch > 0 ? .3 : man.calm ? man.trot ? PACE.trot : 1 : ready ? rush ? .9 : PACE.ready : far ? PACE.run : PACE.walk)*(man.plate > 0 ? .78 : man.role === 'heavy' ? .85 : 1)
    const s = Math.sin(man.yaw), c = Math.cos(man.yaw)
    // In a boat he is where his seat is (chase.js).
    if (man.aboard) man.aboard(man)
    else march.step(t,dt,{x:(x*c-z*s)*haste,y:(-x*s-z*c)*haste,run:far,walk:man.calm && !man.trot},man.yaw)
    figure.root.position.copy(p)
    figure.root.rotation.y = march.yaw
    figure.root.updateMatrixWorld(true)

    const {action} = march
    arms.kick *= Math.exp(-15*dt)
    pose.speed = march.runSpeed
    pose.back = action.back
    pose.twist = action.twist
    pose.mode = action.mode
    pose.vy = march.velocity.y
    pose.push = action.push
    pose.yaw = clamp(wrap(man.yaw+Math.PI-march.yaw),-1.9,1.9)
    pose.pitch = man.pitch
    reel(man)
    pose.ready = ready && !hidden && (man.led || man.flinch < .12)
    pose.crouch = man.low
    pose.reload = man.change > 0 ? 1-man.change/CHANGE : -1
    pose.kick = arms.kick
    pose.impact = man.jolt ?? 0
    man.jolt = 0
    special.act(man)
    // The barrel lies on the player only as well as he has found him.
    const line = Math.abs(wrap(want-man.yaw)) < .16
    pose.point = pose.ready && line ? figure.root.worldToLocal(point.copy(man.mind ?? chest)) : null
    bend(man,dt)
    // One who is led fires when he is told to (story/rival.js).
    if (man.led) return

    if (man.high) return snipe(man,dt,flat,ready && line && figure.rig.out.state.ready > .85 && !spared(prey) && man.flinch <= 0)
    // Bursts, once he has had the player in sight for a moment.
    man.next -= dt
    if (!ready || man.flinch > 0 || figure.rig.out.state.ready < .85 || !line || man.aware < .55 || !leave || spared(prey)) return
    // Out from behind his cover first.
    if (down || aside && Math.hypot(man.spot.x-p.x,man.spot.z-p.z) > .5) return
    if (man.next > 0) return
    if (rush) { if (!(man.change > 0)) scatter(man); return }
    if (man.burst <= 0) { man.burst = 3+Math.floor(Math.random()*3)+(man.pins ? PIN.rounds : 0); man.aimed = any(-1,1) }
    fire(man,flat)
    man.next = RATE
    if (--man.burst <= 0) {
      const rest = forSquad('rest',many())
      man.next = any(1.1,2.2)/(.75+.25*man.skill)*rest
      man.strafe = Math.random() < .55 ? Math.sign(any(-1,1)) : 0
      man.since = 0
      if (brave) return
      // He stays up a moment longer, then down he goes; in the open only now
      // and then.
      if (man.mag < 5) man.change = CHANGE
      if (behind || Math.random() < .5) { man.stay = any(.55,.95); man.duck = man.stay+any(1.3,2.3)*rest; man.strafe = 0; man.next = Math.max(man.next,man.duck+.35) }
    }
  }

  // His limbs, as his pose has them; where time is short (ease.js) those of men
  // far off every other tick.
  let beat = 0
  function bend(man, dt) {
    const owed = (man.owed ?? 0)+dt
    if (foes.lean && !man.first && man.away > AFAR && !man.high && (beat+man.name)%2) { man.owed = owed; return }
    man.owed = 0
    man.figure.step(man.pose,owed,man.first)
    man.first = false
    man.figure.root.updateMatrixWorld(true)
  }
  // Head down and swaying, while his sight comes back.
  function reel(man) {
    const {pose} = man, k = clamp(man.daze/.5,0,1)
    pose.pitch += (.62-pose.pitch)*k
    pose.glance = k*.45*Math.sin(clock*3.3+man.name)
  }
  function daze(man, s) {
    if (!man.on || man.dead || man.safe || !(s > .3)) return
    // The colonel is hard to put out.
    if (man.lord) s *= .3
    if (man.daze <= 0) man.jolt = 9
    man.daze = Math.max(man.daze,s)
    man.stung = true
  }

  // A marksman: he lays his line on the player for a while, then fires
  // once. Getting out of his sight, or running, spoils it.
  function snipe(man, dt, away, steady) {
    man.next -= dt
    if (!steady || man.next > 0) { man.mark = Math.max(0,man.mark-dt*2); return }
    man.mark += dt/AIM
    if (man.mark < 1) return
    fire(man,away)
    man.mark = 0
    man.next = any(2.6,3.8)
    // A step or two along between one shot and the next.
    const to = man.home?.rounds && man.own && man.round?.find(([x,z]) => Math.hypot(x-man.march.position.x,z-man.march.position.z) > .5)
    if (to) man.way = [to[0],to[1]]
  }
  function lines() {
    let k = 0
    for (const man of men) {
      if (!man.on || man.dead || !man.high || man.mark <= .02 || k === rays.length) continue
      const ray = rays[k++], {from,to,power} = ray.material.uniforms
      from.value.set(0,.057,.46).applyMatrix4(man.figure.gun.matrixWorld)
      playerChest(chest,man.prey)
      d.subVectors(chest,from.value).normalize()
      // It wavers, then settles.
      const off = .02*(1-man.mark)*from.value.distanceTo(chest)
      to.value.copy(from.value).addScaledVector(d,geo.cast(from.value,b.copy(from.value).addScaledVector(d,from.value.distanceTo(chest)+14),.012,false))
      to.value.y += Math.sin(clock*5)*off
      to.value.x += Math.cos(clock*3.7)*off
      power.value = man.mark > .8 ? 1.5+.5*Math.sin(clock*60) : .35+.5*man.mark
      ray.visible = true
    }
    while (k < rays.length) rays[k++].visible = false
  }
  let lamp = 0
  function recoil(man) {
    man.arms.kick = 1
    man.mag--
    man.known = 1
    man.place.copy(man.march.position)
  }
  /* The one who runs at the player: a shell of many pellets, each on its own
     way. What they do is told as one, and the others hear of one round. */
  function scatter(man) {
    const from = man.gun.set(0,.057,.46).applyMatrix4(man.figure.gun.matrixWorld), {prey} = man, p = prey.position
    recoil(man)
    let hurt = 0
    for (let k = 0; k < SHOT.n; k++) {
      d.copy(playerChest(chest,prey)).sub(from).normalize()
      const r = SHOT.wide/forSquad('hits',extra(man,prey))*Math.sqrt(Math.random()), turn = Math.random()*6.283
      a.set(-d.z,0,d.x).normalize()
      b.crossVectors(a,d)
      d.addScaledVector(a,r*Math.cos(turn)).addScaledVector(b,r*Math.sin(turn)).normalize()
      let met = geo.cast(from,b.copy(from).addScaledVector(d,FIELD),.012,false)
      const t = d.y < -1e-4 ? (from.y+19.2)/-d.y : Infinity, street = t < met
      if (street) met = t
      const hit = strikes(from,d,met,feetAt(o1,p,prey.low),headAt(d1,p,prey.low),.27)
      b.copy(from).addScaledVector(d,Math.min(met,hit))
      marks.trace(from,b)
      if (!k) foes.told?.shot(man,b,0)
      if (hit !== Infinity) { hurt += bite(hit)*(.85+.15*man.skill); continue }
      if (met > FIELD-1) continue
      if (!street && !k) foes.felt?.(b,man)
      if (k%2) marks.hit(b,street ? a.set(0,1,0) : a.copy(d).negate(),{small:true})
    }
    flash[lamp = (lamp+1)%flash.length].show(man.figure.gun.matrixWorld)
    say('scatter',from,from.distanceTo(ctx.camera.position))
    if (hurt > 0) harm(man,prey,hurt)
    man.next = any(...SHOT.every)
    man.since = 0
    if (man.mag <= 0) man.change = CHANGE
  }
  // `aim`: at a point of its own, whoever is there, not at the one he is after,
  // {at, wide: how far it strays, harm} (story/rival.js).
  function fire(man, away, aim = null) {
    const from = man.gun.set(0,.057,.46).applyMatrix4(man.figure.gun.matrixWorld)
    recoil(man)
    const {prey} = man, pace = prey.velocity.length()
    playerChest(chest,prey)
    if (!aim && man.blind) { const at = traces.of(prey); chest.set(at.x,chest.y,at.z) }
    d.copy(aim ? aim.at : chest).sub(from).normalize()
    // Off by more at first, and while the player runs.
    // And by yet more with the first round at one of a squad, who may not have
    // known of him; after that a little less than at one alone.
    const n = aim ? 1 : extra(man,prey), off = aim ? aim.wide : spread(man,away,pace)/forSquad('hits',n)*(n > 1 && man.opened !== prey ? FIRST : 1)
    man.opened = prey
    const r = off*Math.sqrt(Math.random()), turn = Math.random()*6.283
    a.set(-d.z,0,d.x).normalize()
    b.crossVectors(a,d)
    d.addScaledVector(a,r*Math.cos(turn)+(aim ? 0 : man.aimed*.006)).addScaledVector(b,r*Math.sin(turn)).normalize()
    let met = geo.cast(from,b.copy(from).addScaledVector(d,FIELD+60),.012,false), street = false
    if (d.y < -1e-4) {
      // The street, or, out over the river, the water.
      let t = (from.y+19.2)/-d.y
      if (t < met && motor.street(from.x+d.x*t,from.z+d.z*t) === -Infinity) t = (from.y+22.2)/-d.y
      if (t < met) { met = t; street = true }
    }
    // The player, however he stands or lies, as one thick line.
    const p = prey.position, low = feetAt(o1,p,prey.low), high = headAt(d1,p,prey.low)
    const hit = strikes(from,d,met,low,high,.27)
    const end = Math.min(met,hit === Infinity ? FIELD+60 : hit)
    b.copy(from).addScaledVector(d,end)
    marks.trace(from,b)
    foes.told?.shot(man,b,hit === Infinity && met < FIELD+59 ? street ? 2 : 1 : 0)
    if (hit === Infinity && met < FIELD+59 && !street) foes.felt?.(b,man)
    const f = flash[lamp = (lamp+1)%flash.length]
    f.show(man.figure.gun.matrixWorld)
    say('distant',from,prey.me ? away : from.distanceTo(ctx.camera.position))
    if (hit !== Infinity) { if (aim) prey.struck(aim.harm,man,'round'); else harm(man,prey,(man.high ? 24+4*man.skill : 3.8+1.2*man.skill)*(man.lord ? 1 : HARSH)) }
    else {
      if (met < FIELD+59) marks.hit(b,street ? a.set(0,1,0) : a.copy(d).negate(),{small:true})
      // Past his ear.
      e.subVectors(chest,from)
      const t1 = e.dot(d), gap = Math.sqrt(Math.max(0,e.lengthSq()-t1*t1))
      if (prey.me && gap < 1.6 && t1 < met+.5 && Math.random() < .6) say('whiz',chest,0)
    }
  }

  const inverse = new T.Matrix4()
  /* The first man a round meets: {d, man, damage, part, at} or null. */
  function meet(o, way, most) {
    let best = null
    for (const man of men) {
      if (!man.on || man.dead || man.safe) continue
      const p = man.march.position
      a.set(p.x,p.y+.95,p.z)
      if (strikes(o,way,most,a,b.copy(a).setY(p.y+.96),1.25) === Infinity) continue
      inverse.copy(man.figure.root.matrixWorld).invert()
      o1.copy(o).applyMatrix4(inverse)
      // Far off a near miss is let count: a man there is a few dots wide.
      const more = Math.min(.07,.0016*o1.length())
      d1.copy(way).transformDirection(inverse)
      const {spots} = man.figure.rig.out, {id} = man.figure.rig
      for (const [from,to,r,damage,part] of SPOTS) {
        const t = strikes(o1,d1,best?.d ?? most,spots[id[from]],spots[id[to]],r+more)
        if (t !== Infinity) best = {d:t,man,damage,part}
      }
      const t = man.plate > 0 && !(man.daze > .2) ? shielded(o,way,best?.d ?? most,p,man.yaw) : Infinity
      if (t !== Infinity) best = {d:t,man,damage:34,part:'plate'}
    }
    if (best) best.at = new T.Vector3().copy(o).addScaledVector(way,best.d)
    return best
  }
  // A round into him. Whether it killed him.
  function wound({man, damage, at, part}, way) {
    if (man.safe) return false
    // One in armour of the story's says how much of it goes through (story/rival.js).
    const through = part === 'plate' ? 1 : man.mail?.(part,way,at) ?? 1
    // Another machine has them: it is told, and says in time if he falls.
    if (foes.following) {
      if (part !== 'plate' && !(man.role === 'heavy' && through < .5)) { man.flinch = Math.max(man.flinch,.34); man.jolt = 7 }
      foes.told?.hit(man,damage,at,part,way)
      return false
    }
    if (!(through > 0)) return false
    damage *= through
    if (part === 'plate') {
      man.plate -= damage
      man.stung = true
      man.aware = Math.max(man.aware,1.2)
      // It gives, and he reels.
      if (man.plate <= 0) { man.plate = 0; man.flinch = 1.1; man.jolt = 9; man.range = any(9,24); say('crash',at,at.distanceTo(ctx.camera.position)) }
      return false
    }
    // One in the head, or a fast car, is still enough for any but the last of
    // them all.
    // them all; and fire burns as it did, however much they stand.
    man.hp -= damage*(man.lord ? 1 : part === 'head' || part === 'car' ? foes.hardy : part === 'fire' ? foes.hardy/HARDY : 1)*(part === 'body' || part === 'limb' || man.lord ? 1 : man.tough)*any(.92,1.08)
    special.hurt(man)
    man.stung = true
    man.aware = Math.max(man.aware,1.2)
    // Alight he runs, and does not shoot; struck, he falters.
    if (part === 'fire') man.next = Math.max(man.next,.7)
    else if (man.role === 'heavy' && through < .5) man.jolt = 3
    else { man.flinch = Math.max(man.flinch,.34); man.jolt = 7 }
    if (man.hp > 0) {
      // Badly hurt he keeps down for longer, behind something if he can.
      if (!bold(man)) {
        if (man.spot?.behind || man.way) man.duck = Math.max(man.duck,any(1.2,2)+(man.hp < 50*foes.hardy ? 1 : 0))
        else man.wait = man.duck = 0
        man.stay = 0
      }
      return false
    }
    fell(man,at,way)
    special.fell(man,part)
    foes.told?.fell(man,at,way,part)
    return true
  }
  function fell(man, at, way) {
    man.dead = true
    man.gone = 0
    man.arms.ready = false
    const {root} = man.figure, back = turn.copy(root.quaternion).invert()
    const base = root.position.y
    man.floor = motor.feet.below(root.position.x,base+.3,root.position.z,30)?.y ?? (man.aboard ? base-1.2 : base)
    man.fall.start(a.copy(man.march.velocity).setY(Math.min(0,man.march.velocity.y)).applyQuaternion(back),
      b.copy(way).setY(way.y*.3).applyQuaternion(back).multiplyScalar(any(1.7,2.5)),
      root.worldToLocal(o1.copy(at)),() => man.floor-base)
    man.figure.mag.visible = false
    man.begin = true
  }
  function lie(man, dt) {
    man.gone += dt
    const {root,body,gun,rig} = man.figure
    const settled = man.fall.step(dt,man.gone < 1.6 ? (p,q,r) => {
      const l = p.distanceTo(q)
      if (l < .004) return 1
      return geo.cast(root.localToWorld(o1.copy(p)),root.localToWorld(d1.copy(q)),r,false)/l
    } : null)
    if (!settled || man.gone < 3) {
      for (const [i,bone] of body.skeleton.bones.entries()) bone.matrixWorld.copy(rig.out.matrices[i])
      man.fall.drop(gun.matrix,dt,man.begin)
      man.begin = false
      gun.matrixWorldNeedsUpdate = true
    }
    // After a while the street is cleared of him.
    if (man.gone > 9 && !man.rests) {
      root.position.y -= dt*.28
      if (man.gone > 11) { man.on = false; root.visible = false }
    }
    root.updateMatrixWorld(true)
  }

  // While others fire he does not sit and wait: round to a side he goes, and
  // closer, till it is his turn.
  function bide(man, dt, turn) {
    if (turn || man.led || man.way || !man.seen || man.high || man.spare || man.role === 'rush' || man.flank || special.busy(man) || man.calm || man.halt || man.turn !== null || man.daze > 0 || man.change > 0) { man.bide = 0; return }
    if ((man.bide += dt) < man.patience) return
    const q = man.prey.position, p = man.march.position
    man.bide = man.duck = man.wait = 0
    man.patience = any(1.2,2.6)
    if (man.side === null) man.bearing = Math.atan2(p.z-q.z,p.x-q.x)+(man.name%2 ? 1 : -1)*any(.5,1.2)
    man.range = clamp(man.away*any(.8,1.05),11,24)
  }
  // Which side each takes who is after the same one: spread evenly about the
  // way they came from, in the order they stand, so that none cross.
  const fronts = new Map()
  let shuffle = 0, count = 0
  function surround(alive, dt) {
    if ((shuffle -= dt) > 0) return
    const passed = .5-shuffle
    shuffle = .5
    for (const c of crew.list) {
      const near = alive.filter(m => m.prey === c && !m.high && !m.calm && !m.halt && !m.trail && m.away < 60)
      for (const m of near) m.side = null
      if (near.length < 2) { if (!near.length) fronts.delete(c); continue }
      const q = c.position, angle = m => Math.atan2(m.march.position.z-q.z,m.march.position.x-q.x)
      if (!fronts.has(c)) fronts.set(c,Math.atan2(near.reduce((n,m) => n+Math.sin(angle(m)),0),near.reduce((n,m) => n+Math.cos(angle(m)),0)))
      const mid = fronts.get(c), arc = Math.min(ARC,near.length*.95)
      near.map(m => [wrap(angle(m)-mid),m]).sort((a,b) => a[0]-b[0]).forEach(([,m],k) => { m.side = mid+arc*((k+.5)/near.length-.5) })
    }
    together.step(passed,alive,crew.up(),many())
  }
  function step(t, dt, shooters) {
    clock += dt; beat++
    if (foes.following) return shadow(dt)
    const alive = men.filter(m => m.on && !m.dead)
    surround(alive,dt)
    if ((count -= dt) <= 0) { count = .25; reserve(alive,most(foes,strength(crew))) }
    sally(alive.filter(m => !m.spare),dt)
    rounds.step(dt,alive)
    const after = alive.filter(m => !m.home || loose(m))
    // The last of a place get word of him too, or they would be looked for.
    traces.step(dt,targets(),after.map(m => m.march.position),after.some(m => !m.home || alive.every(o => o === m || o.home !== m.home || o.out || o.bound)))
    for (let k = 0; k < Math.min(1,alive.length); k++) think(alive[(thinker+k)%alive.length])
    thinker = (thinker+1)%Math.max(1,alive.length)
    special.step(dt,alive,many())
    for (const m of alive) m.blind = m.covers && !m.seen && m.lost < PIN.blind && m.opened === m.prey && !m.way
    // Who shoots: one in the middle of a burst first, then the near and
    // those who have waited longest. The rest move and wait.
    for (const m of alive) m.rank = m.away-m.since*6-(m.burst > 0 ? 500 : 0)-(m.pins ? 30 : 0)
    // Never more than so many have the same one under fire, a marksman being
    // one of them.
    const above = c => alive.filter(m => m.prey === c && m.seen && m.high && !m.calm).length
    // One who has just fired leaves a pause behind him, however many wait.
    const spent = c => alive.filter(m => (!c || m.prey === c) && !m.high && m.burst <= 0 && m.since < REST).length
    const room = new Map(targets().map(c => [c,Math.min(shooters,ATONCE-above(c))-spent(c)])), turns = []
    shooters -= spent()
    for (const m of alive.filter(m => (m.seen || m.blind) && !(rounding(m) && m.away > 9) && !m.high && !m.calm && !m.led && !m.spare && !special.busy(m) && !(m.role === 'rush' && m.away > SHOT.reach+2)).sort((p,q) => p.rank-q.rank)) {
      if (turns.length >= shooters) break
      if (!(room.get(m.prey) > 0)) continue
      room.set(m.prey,room.get(m.prey)-1)
      turns.push(m)
    }
    for (const man of men) {
      if (!man.on) continue
      if (man.dead) lie(man,dt)
      else { const turn = turns.includes(man); bide(man,dt,turn); live(man,t,dt,turn) }
      // Left far behind, in the water, or with no way to go: he comes back from elsewhere.
      const lost = !man.dead && man.march.action.mode === 'swim' || !man.dead && !special.busy(man) && !man.seen && !man.home && (man.trail ? man.march.runSpeed < .4 : man.away > 85 || !man.way)
      man.adrift = lost ? man.adrift+dt : 0
      // Tracked at first, then while he is in the player's sight, and for a
      // little after, where he was.
      spot(man,dt)
      if (man.adrift > 12) { man.on = false; man.figure.root.visible = false; strays++; special.astray(man) }
    }
    for (const f of flash) f.step(dt)
    lines()
    shadows()
  }
  function spot(man, dt) {
    man.fresh -= dt
    b.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
    if (man.fresh > 0 || man.seen && a.subVectors(man.march.position,ctx.camera.position).normalize().dot(b) > .62) { man.known = 1; man.place.copy(man.march.position) }
    else man.known = Math.max(0,man.known-dt/6)
  }

  // ---- for those who play on other machines ----------------------------
  // The men as they are now: [name, turn, bits, x, y, z, faces, aims, pitch,
  // speed, twist, push, whom he is after, how far his line has settled, for
  // how long he is still stunned, how low he is, how far on his reload is,
  // what is left of his shield, and of one who is no rifleman what roles.js has].
  const cut = v => Math.round(v*100)/100, BITS = {ready:1,back:2,seen:4,calm:8,safe:16,high:32,home:64}
  function pack() {
    const list = []
    for (const m of men) {
      if (!m.on || m.dead) continue
      const p = m.march.position, {action} = m.march
      const bits = (m.pose.ready ? 1 : 0)+(action.back ? 2 : 0)+(m.seen ? 4 : 0)+(m.calm ? 8 : 0)+(m.safe ? 16 : 0)+(m.high ? 32 : 0)+(m.home ? 64 : 0)+128*Math.max(0,MODES.indexOf(action.mode))
      list.push([m.name,m.gen,bits,cut(p.x),cut(p.y),cut(p.z),cut(m.march.yaw),cut(m.yaw),cut(m.pitch),cut(m.march.runSpeed),cut(action.twist),cut(action.push),m.prey.id,cut(m.mark),cut(Math.max(0,m.daze)),cut(m.low),cut(m.pose.reload ?? -1),Math.round(m.plate),...special.row(m)])
    }
    return list
  }
  // `t`: when that was, on the other's clock.
  function follow(list, t) {
    const told = new Set()
    for (const [name,gen,bits,x,y,z,faces,aims,pitch,speed,twist,push,prey,mark,daze = 0,low = 0,change = -1,plate = 0,...more] of list) {
      const man = men[name]
      if (!man) continue
      told.add(man)
      if (!man.on || man.dead || man.told !== gen) { raise(man,{x,z},1,{role:special.kind(more)}); man.told = gen; man.march.position.set(x,y,z) }
      Object.assign(man,{bits,mark,daze,lower:low,changing:change,plate,seen:!!(bits&BITS.seen),calm:!!(bits&BITS.calm),safe:!!(bits&BITS.safe),high:bits&BITS.high ? 1 : 0,home:bits&BITS.home ? elsewhere : null,
        prey:targets().find(c => c.id === prey) ?? self})
      special.heed(man,more)
      man.track.push(t,[x,y,z,faces,aims,pitch,speed,twist,push])
    }
    for (const man of men) if (man.on && !man.dead && !told.has(man)) { man.on = false; man.figure.root.visible = false }
  }
  const elsewhere = {elsewhere:true,down:[]}
  let moment = null
  function shadow(dt) {
    for (const man of men) {
      if (!man.on) continue
      if (man.dead) lie(man,dt)
      else ghost(man,dt)
      spot(man,dt)
    }
    for (const f of flash) f.step(dt)
    special.shadow(dt)
    lines()
    shadows()
  }
  function ghost(man, dt) {
    const v = moment === null ? null : man.track.at(moment), {march,figure,pose,arms} = man, p = march.position
    if (!v) return
    p.set(v[0],v[1],v[2])
    march.yaw = v[3]
    man.yaw = v[4]
    man.away = Math.hypot(p.x-motor.position.x,p.z-motor.position.z)
    march.runSpeed = v[6]
    march.velocity.set(-Math.sin(v[3]),0,-Math.cos(v[3])).multiplyScalar(-v[6])
    man.flinch = Math.max(0,man.flinch-dt)
    figure.root.position.copy(p)
    figure.root.rotation.y = v[3]
    figure.root.updateMatrixWorld(true)
    arms.kick *= Math.exp(-15*dt)
    const ready = !!(man.bits&BITS.ready) && man.flinch < .12
    Object.assign(pose,{speed:v[6],back:!!(man.bits&BITS.back),twist:v[7],mode:MODES[man.bits >> 7] ?? 'ground',vy:0,push:v[8],yaw:clamp(wrap(v[4]+Math.PI-v[3]),-1.9,1.9),pitch:v[5],
      ready,kick:arms.kick,impact:man.jolt ?? 0})
    man.jolt = 0
    man.low += ((man.lower ?? 0)-man.low)*(1-Math.exp(-10*dt))
    pose.crouch = man.low
    pose.reload = man.changing ?? -1
    man.daze = Math.max(0,man.daze-dt)
    reel(man)
    special.act(man)
    playerChest(chest,man.prey)
    a.set(p.x,p.y+1.42-.45*man.low,p.z)
    const line = Math.abs(wrap(Math.atan2(-(chest.x-a.x),-(chest.z-a.z))-v[4])) < .2
    pose.point = ready && line ? figure.root.worldToLocal(point.copy(chest)) : null
    bend(man,dt)
  }
  // A round of his: `struck`: 0 someone or nothing, 1 a wall, 2 the street.
  function shoot(man, end, struck) {
    if (!man.on || man.dead) return
    const from = man.gun.set(0,.057,.46).applyMatrix4(man.figure.gun.matrixWorld)
    man.arms.kick = 1
    man.known = 1
    man.place.copy(man.march.position)
    if (man.role === 'rush') {
      // The rest of the shell, about the one they were told of.
      const far = from.distanceTo(end)
      for (let k = 0; k < 4; k++) marks.trace(from,b.copy(end).add(a.set(any(-1,1),any(-.7,.7),any(-1,1)).multiplyScalar(far*SHOT.wide*.8)))
    }
    marks.trace(from,end)
    if (struck === 1) foes.felt?.(end,man)
    flash[lamp = (lamp+1)%flash.length].show(man.figure.gun.matrixWorld)
    say(man.role === 'rush' ? 'scatter' : 'distant',from,from.distanceTo(ctx.camera.position))
    d.subVectors(end,from).normalize()
    if (struck) marks.hit(end,struck === 2 ? a.set(0,1,0) : a.copy(d).negate(),{small:true})
    if (man.prey.me && struck && Math.random() < .5) {
      e.subVectors(playerChest(chest,self),from)
      const t = e.dot(d)
      if (Math.sqrt(Math.max(0,e.lengthSq()-t*t)) < 1.6) say('whiz',chest,0)
    }
  }
  // The dark under each: at his feet, and out along the ground from the sun.
  const shade = new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Hired shade',
    uniforms:{night:ctx.u.night},vertexShader:`varying vec2 at_; varying float long_;
void main(){ at_=position.xz; long_=length(instanceMatrix[0].xyz); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float night; varying vec2 at_; varying float long_;
void main(){
  float along=(at_.x*.5+.5)*long_*2.-.45, wide=at_.y*.45;
  float foot=1.-smoothstep(.10,.44,length(vec2(along,wide)));
  float reach=long_*2.-.45, thin=mix(.20,.30,clamp(along/reach,0.,1.));
  float thrown=(1.-smoothstep(thin*.4,thin,abs(wide)))*smoothstep(-.1,.15,along)*(1.-smoothstep(reach*.55,reach,along));
  gl_FragColor=vec4(.03,.03,.05,max(foot*.55,thrown*.5*(1.-night)));
}`})),BODIES+6)
  Object.assign(shade.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
  shade.name = 'Hired shade'
  shade.frustumCulled = false
  shade.renderOrder = 1
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shade.userData.dynamic = true
  ctx.scene.add(shade)
  const m4 = new T.Matrix4(), low = new T.Vector3(), across = new T.Vector3(), over = new T.Vector3(0,1,0)
  function shadows() {
    plates?.draw(men)
    special.draw()
    const sun = ctx.u.sun.value
    let n = 0
    for (const man of men) {
      if (!man.on || man.gone > 9) continue
      const {root,rig} = man.figure
      // A man lying down throws hardly any.
      const down = man.dead ? Math.min(1,man.gone*1.6) : 0
      o1.copy(man.dead ? rig.out.spots[rig.id.hip] : e.set(0,0,0)).applyMatrix4(root.matrixWorld)
      const y = man.dead ? man.floor : root.position.y
      const far = T.MathUtils.lerp(clamp(1.7*Math.hypot(sun.x,sun.z)/Math.max(.15,sun.y),.4,3.4),.55,down)
      low.set(-sun.x,0,-sun.z)
      if (low.lengthSq() < 1e-6) low.set(1,0,0)
      low.normalize()
      across.crossVectors(low,over)
      const half = (far+.45)/2
      m4.makeBasis(e.copy(low).multiplyScalar(half),over,d1.copy(across).multiplyScalar(.45+.25*down))
      m4.setPosition(o1.x+low.x*(half-.45),y+.02,o1.z+low.z*(half-.45))
      shade.setMatrixAt(n++,m4)
    }
    // And under the teammates, on their feet.
    for (const c of targets()) {
      if (c.me || !c.root?.visible || c.down || !c.figure.body.visible) continue
      const {position:at} = c.root, far = clamp(1.7*Math.hypot(sun.x,sun.z)/Math.max(.15,sun.y),.4,3.4), half = (far+.45)/2
      low.set(-sun.x,0,-sun.z)
      if (low.lengthSq() < 1e-6) low.set(1,0,0)
      low.normalize()
      across.crossVectors(low,over)
      m4.makeBasis(e.copy(low).multiplyScalar(half),over,d1.copy(across).multiplyScalar(.45))
      m4.setPosition(at.x+low.x*(half-.45),at.y+.02,at.z+low.z*(half-.45))
      shade.setMatrixAt(n++,m4)
    }
    shade.count = n
    shade.visible = n > 0
    if (n) shade.instanceMatrix.needsUpdate = true
  }
  let strays = 0
  while (men.length < BODIES) recruit()
  shade.count = 0
  function clearAll() {
    strays = 0
    traces.clear()
    together.clear()
    blows.clear()
    special.clear()
    shade.visible = false
    if (plates) plates.mesh.visible = false
    for (const f of flash) f.off()
    for (const r of rays) r.visible = false
    for (const man of men) { man.on = man.dead = false; man.figure.root.visible = false }
  }
  const foes = {men,aides:[],special,hardy:HARDY,
    // The full health of each of the squad, and whether it is a duel (index.js).
    whole:Infinity,duel:false,step,fire,gate,fits,watched:plain,traces,enlist,meet,wound,daze,clear:clearAll,MOST,
    // So many fewer at a time than usual (ease.js); whether a marksman near by
    // waits to come up (story/snipers.js).
    fewer:0,perched:null,free,
    // Whether men far off are drawn anew only every other tick.
    lean:false,
    following:false,told:null,felt:null,pack,follow,shoot,veil:() => false,
    // How dark it is about a place, 0 to 1 (blackout.js).
    gloom:() => 0,hot:() => false,
    // The moment of the other's to show them at; and one of them has fallen.
    now(t) { moment = t },fell(man, at, way) { if (man.on && !man.dead) fell(man,at,way) },
    dismiss(man) { man.on = false; man.figure.root.visible = false },
    // Those who come for the player, not the ones who watch a post.
    get hunters() { return men.reduce((n,m) => n+(m.on && !m.dead && !m.home && !m.lord),0) },
    // Those of roles.js: what they throw with, and what is to be told of them.
    arm:special.arm,set news(f) { special.news = f },
    // How many gave up since last asked, and of what kind they were.
    astray:() => special.astray(),
    strayed() { const n = strays; strays = 0; return n },
    get alive() { return men.reduce((n,m) => n+(m.on && !m.dead),0) }}
  return foes
}
