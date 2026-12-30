// The kinds of men who may be among a team of the enemy's, beside the
// riflemen (foes.js): one who runs at the player with a shotgun, one who
// throws grenades at whoever stays in one place, one who gets the fallen back
// on their feet, and the one who leads them. Only men sent after the player
// are any of these, never a post's guards, but for those whose `home` is a
// `team`'s that fights together (story/summit.js); and a `chief` (camps.js) is another
// thing. A wave names the kinds that may turn up (`roles`, battle.js); which
// of them do is drawn each time.
import * as T from 'three'
import {SIZE,arc,lob} from '../ordnance/flight.js'
import {join,vest} from '../ordnance/models.js'
import {REACH,createIncoming} from './incoming.js'
import {soldierPaint} from './paint.js'
import {forSquad} from './growth.js'

// `tough`: what he stands in the body, against the rest; `range`: from how far
// off he likes to fight; `cap`, `vest`: what he wears, by which he is known;
// `hue`, `icon`: of the sign over his head, drawn in 24 by 24 (status.js).
export const ROLES = {
  rush:{name:'Xung kích',tough:1.25,range:[3.5,3.5],cap:[.92,.27,.03],vest:[.10,.09,.09],hue:'#ff7a33',icon:'M4 3l8 9-8 9V3zm9 0l8 9-8 9V3z'},
  bomber:{name:'Ném lựu đạn',range:[16,27],cap:[.86,.66,.04],vest:[.20,.23,.12],hue:'#ffd23e',icon:'M10 2h6v3l4 3-1 2-3-2v1a7 7 0 1 1-6 0V2z'},
  medic:{name:'Cứu thương',range:[15,24],cap:[.92,.92,.90],vest:[.66,.66,.64],hue:'#ffffff',icon:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z'},
  captain:{name:'Toán trưởng',range:[18,28],cap:[.05,.21,.66],vest:[.06,.11,.26],hue:'#6db4ff',icon:'M4 2h3v2h13l-4 5 4 5H7v8H4V2z'},
  // One in each team against three of the squad and more (growth.js), never drawn by lot.
  heavy:{name:'Giáp nặng',range:[10,17],cap:[.045,.05,.06],vest:[.04,.045,.055],hue:'#c8a6ff',icon:'M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z'}
}
const ALL = Object.keys(ROLES)
export const KINDS = ALL.filter(k => k !== 'heavy')
// What of a round goes through his armour, by whether it comes from before him
// (within some 55 degrees), from a side, or from behind: so one has him turn to
// him while another takes him from there. He turns no faster than `turn`.
export const HEAVY = {front:.35,side:1,back:1.3,before:.57,turn:2.2}
export function through(yaw, way, part) {
  if (part !== 'body' && part !== 'head' && part !== 'limb') return 1
  const l = Math.hypot(way.x,way.z) || 1, before = (way.x*Math.sin(yaw)+way.z*Math.cos(yaw))/l
  return before > HEAVY.before ? HEAVY.front : before < -.5 ? HEAVY.back : HEAVY.side
}
/* The kinds of a team of `n` (dealt, below; none if it is an empty list) with
   one of the riflemen in thick armour, for so many `players`: the third, or
   the first after that; none in a team of three. */
export function thick(kinds, n, players, shields = 0) {
  if (!forSquad('heavy',players) || n < 4) return kinds
  const all = Array.from({length:n},(_,k) => kinds[k] ?? null), at = all.findIndex((k,i) => !k && i >= Math.max(2,shields))
  if (at >= 0) all[at] = 'heavy'
  return all
}
// Of these there is one in a team at the most.
const LONE = ['bomber','medic','captain']

// The shotgun: how many pellets, how wide, what one does to the player from
// near by (a rifle's round does some 9.5), full to so many metres and nothing
// past so many; how near he comes before he fires, and what is in it.
export const SHOT = {n:8,wide:.085,harm:7.5,full:5,none:20,reach:12,size:6,every:[1.15,1.55]}
export const bite = d => SHOT.harm*Math.max(0,Math.min(1,(SHOT.none-d)/(SHOT.none-SHOT.full)))
// The grenade: thrown at one who has not left a circle `keeps` wide for
// `stays` seconds, `near` to `far` metres off; the ring lies there for `warn`
// seconds before it is thrown and till it goes off; and so long passes before
// anyone throws again. `harm`: how much of a grenade's it does.
export const NADE = {keeps:3.5,stays:3.5,near:8,far:45,warn:1.5,pause:10,first:6,harm:.8}
// The squad's own: two of them so near each other are close together; how much
// room there has to be to get away from it, on how many sides of eight; and how
// far from it one who lies on the ground has to be.
export const BUNCH = {near:4.5,flee:6.5,ways:3,lies:REACH+2}
// How far off a fallen comrade may be, how long it takes, how often one does
// it, with how much of his health the other gets up, and how long one who has
// been shot at leaves it be.
export const AID = {far:25,near:1.5,time:3,most:2,part:.5,balk:2.5,early:7}
// What a leader's men have of him, and how long they are shaken without him.
export const LEAD = {skill:.3,shaken:6}
const RISE = 1.3, FLING = .55

// Whether his fall is one a medic can do something about.
export const savable = (man, part) => (part === 'body' || part === 'limb') && !man.home && !man.high && !man.lord && !man.chief && !man.saved

/* Which kinds a team of `n` has this time: a list as long as the team, a kind
   or null for each. Those behind the `shields` come first and are riflemen.
   Never more than half are of a kind, and never the same as `last` (such a
   list) if it can be helped. */
export function dealt(roles, n, shields = 0, last = null, random = Math.random) {
  const kinds = KINDS.filter(k => Array.isArray(roles) && roles.includes(k)), most = Math.min(n >> 1,n-shields)
  if (!kinds.length || most < 1) return []
  const sign = list => list.filter(Boolean).sort().join()
  let all = []
  for (let k = 0; k < 6; k++) {
    const left = [...kinds], some = [], many = Math.ceil(most/2)+Math.floor(random()*(most-Math.ceil(most/2)+1))
    while (some.length < many && left.length) {
      const i = Math.floor(random()*left.length), kind = left[i]
      some.push(kind)
      if (LONE.includes(kind)) left.splice(i,1)
    }
    const rest = Array.from({length:n-shields},(_,i) => some[i] ?? null)
    for (let i = rest.length-1; i > 0; i--) { const j = Math.floor(random()*(i+1)); [rest[i],rest[j]] = [rest[j],rest[i]] }
    all = [...Array(shields).fill(null),...rest]
    if (!last || sign(all) !== sign(last)) break
  }
  return all
}

const {clamp,smoothstep} = T.MathUtils
const any = (a,b) => a+(b-a)*Math.random()
const flat = (p, q) => Math.hypot(p.x-q.x,p.z-q.z)
const cut = v => Math.round(v*100)/100

// ---- what he carries, in the frame of the body as it stands -------------
const box = (x,y,z,w,h,d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
const shell = (x,y,z) => new T.CylinderGeometry(.011,.011,.058,8).translate(x,y,z)
const THINGS = {
  // A belt of red shells across the vest, and more at the back.
  rush:() => join([...Array.from({length:9},(_,k) => [shell(-.15+k*.037,1.20+k*.024,.245),7]),...Array.from({length:8},(_,k) => [shell(-.13+k*.037,1.33,-.275),7]),[box(0,1.33,-.262,.32,.05,.012),0]]),
  // A bag of them on his back, a row on the outside.
  bomber:() => join([[box(0,1.32,-.33,.34,.36,.15),1],[box(0,1.43,-.33,.348,.05,.158),4],...[-.11,0,.11].flatMap(x => [[new T.SphereGeometry(.045,12,9).translate(x,1.25,-.425),0],[new T.CylinderGeometry(.015,.018,.03,8).translate(x,1.305,-.425),4]])]),
  // White, with the red cross behind and on both sides.
  medic:() => join([[box(0,1.32,-.33,.36,.40,.16),6],[box(0,1.32,-.413,.24,.075,.008),7],[box(0,1.32,-.413,.075,.24,.008),7],...[-1,1].flatMap(s => [[box(s*.183,1.32,-.33,.008,.05,.13),7],[box(s*.183,1.32,-.33,.008,.15,.045),7]])]),
  // The best vest there is (ordnance/), over what they all wear.
  heavy:() => vest(3).scale(1.14,1.06,2.05).translate(0,1.29,-.02),
  // The radio, and a pennant on its aerial, over all their heads.
  captain:() => join([[box(0,1.32,-.32,.30,.36,.13),0],[box(0,1.42,-.388,.22,.08,.008),11],[box(.12,1.98,-.34,.012,1,.012),0],[box(.02,2.36,-.34,.20,.17,.008),12]])
}
const HOLDS = 6

/* `men`: foes.js's; `raise`, `clear`, `traces`: its own ways of putting a man
   up, of telling whether nothing stands between two points, and of knowing
   where the squad is; `say(name, at, metres)`: a sound out in the street. */
export function createRoles(ctx, kit, {men, crew, feet, steel, raise, clear, traces, say}) {
  const paints = {}, belongings = {}, m4 = new T.Matrix4(), a = new T.Vector3(), b = new T.Vector3()
  for (const kind of ALL) {
    const paint = paints[kind] = soldierPaint(ctx,kit,true,true), {cap,vest} = ROLES[kind]
    paint.uniforms.cap.value.set(...cap,1)
    paint.uniforms.vest.value.set(...vest,kind === 'medic' ? 2 : 1)
    if (!steel) continue
    const mesh = belongings[kind] = new T.InstancedMesh(THINGS[kind](),steel,HOLDS)
    Object.assign(mesh,{name:'Gear '+kind,frustumCulled:false,visible:false,count:0})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
  }
  const up = man => !!man && man.on && !man.dead
  // Those who are of the team: not guards, nor the last of them all.
  const ours = man => up(man) && (!man.home || man.home.team) && !man.high && !man.lord
  // Whether he has something else to do than to shoot.
  const busy = man => man.shaken > 0 || man.rising > 0 || !!man.patient || man.role !== 'medic' && man.doing > 0
  const special = {news:null,nade:null,trace:null}
  // Those who gave up on the way, by kind: they come back as what they were.
  const lost = []
  // Where each of the squad has been for how long, and who is throwing.
  const camped = new Map()
  let sparse = 0, many = 1
  let thrower = null, warn = 0, pause = NADE.first, look = 0, beat = 0, told = null

  // What there is to know of a man besides (foes.js, raise).
  function fresh(role, skill) {
    return {role:ROLES[role] ? role : null,tough:ROLES[role]?.tough ?? 1,base:skill,shaken:0,rising:0,doing:0,face:null,near:false,plan:0,goal:null,
      savable:false,saved:false,patient:null,which:0,care:0,cures:0,went:0,balk:role === 'bomber' ? any(2,4) : 0}
  }
  function dress(man) {
    const {role,figure} = man, {body} = figure
    if (role) { man.cloth ??= body.material; body.material = paints[role]; man.range = any(...ROLES[role].range) }
    else if (man.cloth) { body.material = man.cloth; man.cloth = null }
    figure.wear(role === 'rush' ? 'shotgun' : 'rifle')
  }
  // ---- what they mean to do (foes.js, think) ----------------------------
  // Whether that settles it for now.
  function think(man) {
    if (man.rising > 0) return true
    if (man.shaken > 0) { if (!man.way && man.wait <= 0) flee(man); return true }
    if (man.patient) { nurse(man); return true }
    if (busy(man)) { man.way = null; return true }
    return man.role === 'rush' && charge(man)
  }
  // Straight at him, the way looked for again as he moves. Out of touch, or
  // with no way there, he goes about it as the others do.
  function charge(man) {
    const {prey} = man, {ground} = prey, p = man.march.position, trace = traces.of(prey)
    if (!man.seen && trace.t > 2.2) return false
    const to = man.seen ? prey.position : trace
    if (man.seen && man.away < man.range) { man.way = man.spot = null; return true }
    if (man.way && man.goal && (man.plan > 0 || flat(man.goal,to) < 2)) return true
    man.plan = .5
    const way = ground.route(p.x,p.z,to.x,to.z,9000)
    if (!way) { man.goal = null; return false }
    Object.assign(man,{way,spot:null,stuck:0,goal:{x:to.x,z:to.z}})
    return true
  }
  // Out of his sight if there is such a place, or else away from him.
  function flee(man) {
    const {prey} = man, {ground} = prey, p = man.march.position, q = prey.position
    let best = null
    b.set(q.x,q.y+1.2,q.z)
    for (let k = 0; k < 14; k++) {
      const turn = any(0,6.283), r = any(5,16), to = ground.settle(p.x+Math.cos(turn)*r,p.z+Math.sin(turn)*r)
      if (!to) continue
      const x = to[0]+.5, z = to[1]+.5, hidden = !clear(a.set(x,ground.height(x,z)+1.55,z),b)
      const score = any(0,3)+(hidden ? 14 : 0)+.45*(Math.hypot(x-q.x,z-q.z)-flat(p,q))-.3*Math.hypot(x-p.x,z-p.z)
      if (!best || score > best.score) best = {x,z,score}
    }
    man.spot = null
    man.stuck = 0
    man.way = best && ground.route(p.x,p.z,best.x,best.z,3000)
    if (!man.way) man.wait = .6
  }
  function nurse(man) {
    const p = man.march.position, at = body(man.patient)
    if (man.way || flat(p,at) < AID.near) return
    man.way = man.prey.ground.route(p.x,p.z,at.x,at.z,5000)
    man.spot = null
    man.stuck = 0
    if (!man.way) { man.patient.savable = false; leave(man) }
  }

  // ---- what they do -----------------------------------------------------
  // `players`: how many there are to reckon with, one in a duel.
  function step(dt, alive, players = 1) {
    many = players
    const team = alive.filter(ours), led = team.some(m => m.role === 'captain' && !(m.rising > 0))
    for (const m of team) {
      m.skill = m.base+(led ? LEAD.skill : 0)
      m.balk = Math.max(0,m.balk-dt)
      m.plan = Math.max(0,m.plan-dt)
      m.rising = Math.max(0,m.rising-dt/RISE)
      if (m.shaken > 0 && (m.shaken -= dt) <= 0) { m.shaken = 0; m.way = null; m.wait = 0 }
      if (m.role === 'medic') tend(m,dt)
    }
    toss(dt,team,alive)
    alarm(dt)
  }
  // Where one lies: by the hip, for he may have gone down a step away.
  const hip = new T.Vector3()
  function body(man) {
    const {root,rig} = man.figure
    return hip.copy(rig.out.spots[rig.id.hip]).applyMatrix4(root.matrixWorld)
  }
  function leave(man) { Object.assign(man,{patient:null,care:0,doing:0,face:null,way:null,wait:0,went:0}) }
  function tend(man, dt) {
    if (man.shaken > 0 || man.rising > 0 || man.daze > 0) { if (man.patient) leave(man); return }
    const p = man.march.position
    if (!man.patient) {
      if (man.cures >= AID.most || man.balk > 0 || man.trail) return
      let least = AID.far
      for (const m of men) {
        // Not while he is still falling, nor once he is as good as gone.
        if (!m.on || !m.dead || !m.savable || m.gone < 1.2 || m.gone > AID.early || men.some(o => up(o) && o.patient === m)) continue
        const d = flat(p,body(m))
        if (d < least) { least = d; man.patient = m }
      }
      if (!man.patient) return
      Object.assign(man,{which:man.patient.gen,care:0,went:0,way:null,spot:null,burst:0,duck:0,stay:0,change:0})
    }
    const {patient} = man
    if (!patient.on || !patient.dead || patient.gen !== man.which) return leave(man)
    // He lies there for as long as someone is on his way to him; but not for ever.
    patient.gone = Math.min(patient.gone,3.2)
    if ((man.went += dt) > 18) { patient.savable = false; return leave(man) }
    const at = body(patient)
    if (flat(p,at) > AID.near+(man.care > 0 ? .5 : 0) || Math.abs(p.y-at.y) > 2) { man.care = man.doing = 0; man.face = null; return }
    man.way = null
    man.face = Math.atan2(p.x-at.x,p.z-at.z)
    man.doing = man.care = Math.min(1,man.care+dt/AID.time)
    if (man.care < 1) return
    man.cures++
    man.balk = 1.5
    leave(man)
    revive(patient,at)
  }
  // Up he gets, the same man, with part of his health; once only.
  function revive(man, at) {
    const {role,base,camp} = man, {ground} = man.prey, {position} = man.figure.root
    const spot = ground.open(Math.floor(at.x),Math.floor(at.z)) ? at : position
    raise(man,{x:spot.x,z:spot.z},base,{role,camp})
    man.hp *= AID.part
    Object.assign(man,{saved:true,rising:1,next:1})
    special.news?.('risen',man)
  }
  // One of them has been hit: he who was seeing to another lets him be.
  function hurt(man) {
    if (man.role !== 'medic') return
    man.balk = Math.max(man.balk,AID.balk)
    if (man.patient) leave(man)
  }
  function fell(man, part) {
    man.savable = savable(man,part)
    man.patient = null
    man.doing = 0
    if (man.role !== 'captain' || man.home && !man.home.team) return
    // No one is left to tell them what to do.
    for (const m of men) if (ours(m) && m !== man) {
      if (m.patient) leave(m)
      Object.assign(m,{shaken:LEAD.shaken*any(.9,1.1),way:null,spot:null,wait:0,burst:0,duck:0,stay:0,doing:0,face:null})
    }
    special.news?.('captain',man)
  }

  // ---- the grenade ------------------------------------------------------
  // `arms`: {trace, burst} (index.js); without them no one throws.
  function arm({trace, burst}) {
    special.nade = createIncoming(ctx,{name:'Hired grenade',trace,burst:at => burst(at,SIZE.grenade,3,NADE.harm)})
    special.trace = trace
  }
  function toss(dt, team, alive) {
    const {nade} = special
    if (!nade) return
    for (const c of crew.list) {
      const s = camped.get(c), p = c.position
      if (!s || c.down || c.away || c.car || Math.hypot(p.x-s.x,p.z-s.z) > NADE.keeps) camped.set(c,{x:p.x,z:p.z,t:0})
      else s.t += dt
    }
    for (const m of alive) if (m.role !== 'medic' && m.doing >= 1 && (m.doing += dt/FLING) >= 2) { m.doing = 0; m.face = null }
    pause = Math.max(0,pause-dt)
    sparse = Math.max(0,sparse-dt)
    if (thrower) {
      const {man,gen} = thrower
      // Shot down or stunned he throws nothing, nor among his own.
      if (!up(man) || man.gen !== gen || man.shaken > 0 || man.daze > 0 || crowded(team,man,nade.target)) {
        if (man.gen === gen) Object.assign(man,{doing:0,face:null})
        thrower = null
        pause = 4
      } else if ((warn -= dt) > 0) man.doing = Math.max(.01,Math.min(.99,1-warn/NADE.warn))
      else {
        const from = hand(man)
        nade.toss(from.clone())
        say('toss',from,man.away)
        man.doing = 1
        man.balk = 3
        thrower = null
        pause = NADE.pause
      }
    } else if (!nade.flying && pause <= 0 && (look -= dt) <= 0) {
      look = .4
      for (const m of team) if (m.role === 'bomber' && !m.calm && !busy(m) && m.balk <= 0 && !m.trail && !(m.daze > 0) && aim(m,team)) break
      if (!thrower && sparse <= 0) scold(alive)
    }
    nade.step(dt,thrower ? 1-warn/NADE.warn : null)
  }
  /* Two or more who stay close together draw one, from whoever is well placed:
     one who carries them if there is one, else any rifleman, a guard too. */
  function scold(alive) {
    const long = forSquad('bunch',many)
    if (long === Infinity) return
    const still = crew.list.filter(c => camped.get(c)?.t >= long), pair = still.flatMap((c,k) => still.slice(k+1).filter(o => flat(c.position,o.position) < BUNCH.near && Math.abs(c.position.y-o.position.y) < 1.5).map(o => [c,o]))[0]
    if (!pair) return
    const [c,o] = pair, at = {x:(c.position.x+o.position.x)/2,y:c.position.y,z:(c.position.z+o.position.z)/2}
    if (!fleeable(at,c)) { sparse = 2; return }
    const who = alive.filter(m => !m.calm && !m.high && !m.lord && !m.led && !m.chief && !m.spare && !m.aboard && !m.trail && !m.halt && !busy(m) && !(m.daze > 0) && !(m.plate > 0) && !(m.balk > 0) && m.role !== 'rush' && m.role !== 'medic' && lots_(m.prey,pair))
      .sort((p,q) => (q.role === 'bomber')-(p.role === 'bomber') || !!p.pins-!!q.pins || p.away-q.away)
    // Two tries at the most: each is an arc to be looked along.
    if (who.slice(0,2).some(m => aim(m,alive,at))) sparse = NADE.warn+forSquad('apart',many)
  }
  const lots_ = (prey, pair) => pair.some(c => c === prey || flat(c.position,prey.position) < 14)
  // Under the open sky, with somewhere to run to, and none of them lying there.
  function fleeable(at, c) {
    if (crew.list.some(o => o.down && flat(o.position,at) < BUNCH.lies)) return false
    const {ground} = c, over = a.set(at.x,at.y+1.9,at.z), sky = b.set(at.x,at.y+16,at.z)
    if (!clear(over,sky) || !ground?.straight) return false
    let ways = 0
    for (let k = 0; k < 8 && ways < BUNCH.ways; k++) if (ground.straight(c.position.x,c.position.z,c.position.x+BUNCH.flee*Math.cos(k*Math.PI/4),c.position.z+BUNCH.flee*Math.sin(k*Math.PI/4))) ways++
    return ways >= BUNCH.ways
  }
  const hand = man => a.copy(man.march.position).setY(man.march.position.y+1.75)
  const crowded = (team, man, at) => team.some(m => m !== man && flat(m.march.position,at) < REACH+.5)
  // Whether he may throw at the one he is after, and could reach him.
  // `at`: where two of them are close together, if that is why.
  function aim(man, team, at = null) {
    const {prey} = man, q = at ?? prey.position, away = flat(man.march.position,q), {nade,trace} = special
    if (!at && (prey.down || prey.away || prey.car || !(camped.get(prey)?.t >= NADE.stays)) || away < NADE.near || away > NADE.far) return false
    if (!at && many > 1 && !fleeable(q,prey)) return false
    if (!man.seen && traces.of(prey).t > 6 || crowded(team,man,q)) return false
    nade.target.set(q.x,feet?.below(q.x,q.y+.5,q.z,8)?.y ?? q.y,q.z)
    // Nothing in the way that would send it back.
    const from = hand(man).clone(), end = arc(from,lob(from,nade.target,'quick'),trace,60,'quick').at(-1)
    if (flat(end,nade.target) > 3 || Math.abs(end.y-nade.target.y) > 1.6) { man.balk = 1.5; return false }
    thrower = {man,gen:man.gen}
    warn = NADE.warn
    const p = man.march.position
    Object.assign(man,{doing:.01,way:null,spot:null,burst:0,duck:0,stay:0,change:0,face:Math.atan2(p.x-q.x,p.z-q.z)})
    return true
  }
  // What the player here hears of a ring near him: the pin, then a beep that
  // comes faster and faster.
  let shown = false
  function alarm(dt) {
    const {ring} = special.nade ?? {}
    if (!ring?.visible) { shown = false; return }
    const d = flat(ring.position,crew.self.position)
    if (!shown) { shown = true; beat = 0; if (d < 30) say('pin',ring.position,8); if (d < REACH+3) special.news?.('nade',null) }
    if (d > REACH+4 || (beat -= dt) > 0) return
    say('beep',ring.position,6)
    beat = .46-.36*ring.material.uniforms.near.value
  }

  // ---- how he looks at it -----------------------------------------------
  // Bent over the one he sees to, his arm drawn back for a throw, or on his
  // way up from the ground.
  function act(man) {
    const {pose,doing = 0,role} = man
    pose.prone = man.rising > 0 ? smoothstep(man.rising,0,.85) : 0
    pose.wind = role !== 'medic' && doing > 0 && doing < 1 ? Math.min(1,doing*2) : 0
    pose.fling = role !== 'medic' && doing >= 1 ? Math.min(1,doing-1) : -1
    if (role === 'medic' && doing > 0) pose.pitch = .62+.08*Math.sin(doing*22)
  }
  function draw() {
    for (const kind of ALL) {
      const mesh = belongings[kind]
      if (!mesh) continue
      let n = 0
      for (const man of men) {
        if (!man.on || man.role !== kind || n === HOLDS) continue
        const {root,rig} = man.figure
        mesh.setMatrixAt(n++,m4.multiplyMatrices(root.matrixWorld,rig.out.matrices[rig.id.spine_03]))
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
  }

  // ---- for those who play on other machines -----------------------------
  // What is told of a man beside the rest, nothing of a plain one: [kind,
  // what he is at, how far he has yet to get up, whom he sees to].
  const row = man => man.role || man.rising > 0 || man.doing > 0 ? [ALL.indexOf(man.role)+1,cut(man.doing),cut(man.rising),man.patient ? man.patient.name : -1] : []
  // `list`: such a row, as heard. The kind is read before he is put up.
  const kind = list => ALL[list[0]-1] ?? null
  function heed(man, [, doing, rising, patient] = []) {
    const num = (v, most) => Number.isFinite(v) ? clamp(v,0,most) : 0
    man.doing = num(doing,2)
    man.rising = num(rising,1)
    const other = Number.isInteger(patient) ? men[patient] : null
    if (other?.on && other.dead) other.gone = Math.min(other.gone,3.2)
  }
  // The ring and the grenade, only while there are any.
  const pack = () => special.nade?.ring.visible ? special.nade.pack() : null
  const watch = o => { told = Array.isArray(o) ? o : null }
  function shadow(dt) {
    special.nade?.watch(dt,told?.[0],told?.[1])
    alarm(dt)
  }
  // One who gave up on the way: kept, unless he has spent what he had.
  function astray(man = null) {
    if (man) { lost.push(man.cures > 0 ? null : man.role ?? null); return null }
    return lost.splice(0)
  }
  function reset() {
    lost.length = 0
    camped.clear()
    thrower = told = null
    pause = NADE.first
    sparse = 0
    shown = false
    special.nade?.off()
    for (const mesh of Object.values(belongings)) mesh.visible = false
  }
  return Object.assign(special,{fresh,dress,step,shadow,think,busy,hurt,fell,act,row,kind,heed,pack,watch,arm,draw,astray,clear:reset})
}
