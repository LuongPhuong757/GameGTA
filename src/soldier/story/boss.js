// Colonel Khôi, fought at the last in three parts (ten.js): with two of his
// guard, from a distance; as a marksman who goes from tower to tower; and
// alone, close, with grenades. He is one of the hired guns (../foes.js), told
// what to do from here, and the only one of them to use explosives. What he
// can take is kept apart from their hundred, and only plain numbers of it are
// told: `boss.share`, how much of a part is done, 0 to 1.
//
// He always gives warning: the red line before a marksman's shot, and a ring
// on the ground, WARN seconds before a grenade is even thrown.
import * as T from 'three'
import {khoiPaint} from './khoi.js'
import {toss,lob,fly,STEP,SIZE} from '../../ordnance/flight.js'
import {grenade,paint} from '../../ordnance/models.js'
import {createCrew} from '../../squad/crew.js'
import {chestAt} from '../stance.js'

export const NAME = 'Đại tá Khôi'
// What each part takes: rounds in the body do some 36.
export const PARTS = [1300,700,1600]
// The most that one tick can do to him, by a round and by a blast.
export const ROUND = 62, BLAST = 210
export const WARN = 1.2
const HP = 1000, REACH = 5.5
const BLIND = 7
const RUSH = [5.5,8], THROW = [6.5,9]
const r2 = v => Math.round(v*100)/100
const any = ([a,b]) => a+(b-a)*Math.random()

// What is left of a part after a tick in which `lost` was taken off him.
export const wear = (left, lost) => Math.max(0,left-Math.min(lost,lost > 125 ? BLAST : ROUND))

export function createBoss({ctx, kit, motor, player, ground, foes, battle, wrecks, blaze, rifle, far, spoil = () => {}, crew = createCrew({motor,player,ground})}, {first, perches, high, last}) {
  // The last of the men's bodies is kept for him: the others are taken first.
  const man = foes.men.at(-1), cloth = khoiPaint(ctx,kit,true)
  man.figure.body.material = cloth
  const boss = {name:NAME,on:false,phase:0,share:0,left:0,parts:PARTS.length}
  let beat = -1, perch = 0, rush = 0, dash = 0, next = 0, warn = 0, over = false, tick = 0, blind = 0, bomb = null
  const target = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3()

  const shell = new T.Mesh(grenade().scale(1.5,1.5,1.5),paint(ctx))
  const ring = new T.Mesh(new T.PlaneGeometry(2*REACH,2*REACH).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Incoming',
    uniforms:{near:{value:0}},vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    // It closes in on the middle as the time runs out.
    fragmentShader:`uniform float near; varying vec2 at_;
void main(){ float r=length(at_)/${REACH.toFixed(1)},w=max(.012,fwidth(r)*1.5);
  float a=.95*(1.-smoothstep(w,w*2.,abs(r-.96)))+.8*(1.-smoothstep(w,w*2.,abs(r-.96*(1.-near))))+(r<.96?.16+.14*near:0.);
  if(a<.01)discard; gl_FragColor=vec4(1.,.10,.05,min(1.,a)); }`})))
  for (const [mesh,name] of [[shell,'Khôi grenade'],[ring,'Incoming']]) {
    Object.assign(mesh,{name,visible:false,frustumCulled:false})
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
  }
  ring.renderOrder = 4
  ring.material.depthTest = false

  function smoke(p) {
    for (let k = 0; k < 26; k++) blaze.puff(a.set(p.x+(Math.random()-.5)*1.2,p.y+Math.random()*1.9,p.z+(Math.random()-.5)*1.2),b.set((Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2),false)
  }
  // His own body and no other: the rest are passed over for a moment.
  function stand([x,z], skill, up = 0) {
    const spare = foes.men.filter(m => m !== man && !m.on)
    for (const m of spare) m.on = true
    man.on = man.dead = false
    foes.enlist({x,z},skill,{high:up,fresh:4})
    for (const m of spare) m.on = false
    man.hp = HP
    man.lord = true
    // He always knows where the player is.
    man.sure = true
    smoke(man.march.position)
  }
  // Somewhere the player is not already, and out of his arms' reach.
  const away = s => crew.off(s[0],s[1]), at = () => (man.prey && !man.prey.down ? man.prey : crew.nearest(man.march.position.x,man.march.position.z))
  // Places are [x, z, y], as the beats have them.
  const flat = s => [s[0],s[1]]
  function climb() {
    // Another than the one he is on: one with the player in sight, if there
    // is any, and the farther the better.
    const worth = s => Math.min(60,away(s))+(motor.geo.cast(a.set(s[0],s[2]+high+1.5,s[1]),chestAt(b,at().position,at().low),.03,false) > a.distanceTo(b)-.05 ? 200 : 0)
    const best = perches.map((s,k) => ({k,s,n:worth(s)})).filter(o => o.k !== perch-1).sort((p,q) => q.n-p.n)[0]
    blind = 0
    perch = best.k+1
    stand(flat(best.s),9,high)
    man.next = 1.4
  }
  function begin(phase) {
    Object.assign(boss,{on:true,phase,share:0,left:PARTS[phase-1]})
    over = false
    rush = any(RUSH)
    next = 5
    warn = dash = 0
    perch = 0
    if (phase === 2) return climb()
    const from = phase === 1 ? first : last, spot = [from,...perches].map(flat).filter(s => away(s) > 14)[0] ?? flat(from)
    const free = ground.settle(...spot)
    stand(free ? [free[0]+.5,free[1]+.5] : spot,phase === 1 ? 2.4 : 3.2)
    man.range = phase === 1 ? 24 : 9
  }
  function leave() {
    smoke(man.march.position)
    foes.dismiss(man)
  }
  // `whole`: with his body, too, if he lies there.
  function off(whole = false) {
    if (man.on && (whole || !man.dead)) { foes.dismiss(man); man.dead = false }
    boss.on = false
    bomb = null
    warn = 0
    shell.visible = ring.visible = false
  }

  // Off to one side of the player, rifle down, and near him.
  function flank() {
    const p = man.march.position, q = at().position, side = Math.random() < .5 ? -1 : 1, from = Math.atan2(p.z-q.z,p.x-q.x)
    for (const turn of [1.5,1,2,.6]) for (const s of [side,-side]) {
      const spot = ground.settle(q.x+Math.cos(from+s*turn)*8.5,q.z+Math.sin(from+s*turn)*8.5)
      const way = spot && ground.route(p.x,p.z,spot[0]+.5,spot[1]+.5,5000)
      if (!way) continue
      man.way = way
      man.spot = null
      man.calm = true
      dash = 2.6
      return
    }
  }
  function alone(dt) {
    man.range = 9
    if (dash > 0 && ((dash -= dt) <= 0 || !man.way)) { dash = 0; man.calm = false; man.next = .35 }
    if ((rush -= dt) <= 0 && warn <= 0) { rush = any(RUSH); flank() }
    if (warn > 0) {
      // He stands and throws: no shot from him meanwhile.
      man.calm = true
      if ((warn -= dt) > 0) return
      man.calm = false
      man.next = .8
      const from = a.copy(man.march.position).setY(man.march.position.y+1.75).clone()
      bomb = toss(from,lob(from,target,'quick'),'quick')
      far('toss',from,man.away)
    } else if ((next -= dt) <= 0 && !bomb && dash <= 0) {
      if (man.away < 6.5 || man.away > 38 || !man.seen) { next = .8; return }
      next = any(THROW)
      warn = WARN
      man.way = null
      // Where the player is, or will be if he goes on.
      const {position:q,velocity:v} = at()
      target.copy(q).addScaledVector(d.copy(v).setY(0),.5)
      target.y = motor.feet.below(target.x,q.y+.5,target.z,8)?.y ?? q.y
      far('pin',man.march.position,8)
    }
  }
  // As he makes off he drops a gun: the marksman's, then the great one.
  const left = phase => spoil(phase === 2 ? 'awm' : 'minigun')
  let rest = 0
  const FLIGHT = 2
  function flight(dt) {
    ring.visible = warn > 0 || !!bomb
    shell.visible = !!bomb
    if (warn > 0) { ring.position.copy(target).y += .05; ring.material.uniforms.near.value = .4*(1-warn/WARN) }
    if (!bomb) { rest = 0; return }
    rest = Math.min(rest+dt,STEP*4)
    while (rest >= STEP-1e-6 && bomb) {
      rest -= STEP
      fly(bomb,(o,way,most) => rifle.trace(o,way,most))
      if (bomb.bounced) { ring.position.x = bomb.p.x; ring.position.z = bomb.p.z }
      if (bomb.over) {
        (wrecks.burst ?? wrecks.blast)(bomb.p.clone().setY(bomb.p.y+.25),SIZE.grenade,3)
        bomb = null
      }
    }
    if (!bomb) { shell.visible = ring.visible = false; return }
    shell.position.copy(bomb.p)
    shell.rotation.set(bomb.t*9,bomb.t*5,0)
    ring.material.uniforms.near.value = Math.min(1,.4+.6*bomb.t/FLIGHT)
  }

  function step(dt, now, story) {
    const b = story.beat
    if (b?.kind !== 'boss') { beat = -1; if (!bomb && (boss.on || man.on && !man.dead)) off(); if (bomb) flight(dt); return }
    if (beat !== now.at) {
      // Not before the ground about is known, and there is room to speak.
      if (!ground.ready || crew.idle) return
      beat = now.at
      begin(b.phase)
    }
    flight(dt)
    if (over || crew.idle) return
    // His guard is down, but he is not.
    if (battle.news?.head === 'Hết địch') battle.news.head = 'Hết cận vệ'
    man.adrift = 0
    man.known = 1
    // What was done to him since the last tick.
    const lost = HP-man.hp
    man.hp = HP
    if (lost > .01) {
      const was = boss.left, whole = PARTS[boss.phase-1]
      boss.left = wear(was,lost)
      boss.share = 1-boss.left/whole
      // He is not thrown off his aim by every round.
      man.flinch = Math.min(man.flinch,(tick = Math.max(0,tick)) > 0 ? 0 : .3)
      if (tick <= 0) tick = 2.2
      // From one tower to the next, at each third.
      if (boss.phase === 2 && boss.left > 0 && Math.floor(3*was/whole-1e-6) !== Math.floor(3*boss.left/whole-1e-6)) { leave(); climb() }
    }
    tick -= dt
    if (boss.left <= 0) {
      over = true
      if (boss.phase < PARTS.length) { left(boss.phase); return leave() }
      // The last of it: he goes down as any man does.
      warn = 0
      bomb = null
      shell.visible = ring.visible = false
      const p = man.march.position
      battle.hit({man,part:'body'},foes.wound({man,damage:HP*9,at:a.copy(p).setY(p.y+1.25).clone()},d.subVectors(p,motor.position).setY(0).normalize()))
      return
    }
    if (boss.phase === 3) alone(dt)
    // No sitting him out: with nothing to shoot at he goes to another tower.
    else if (boss.phase === 2) { if ((blind = man.seen ? 0 : blind+dt) > BLIND) { leave(); climb() } }
    else if (boss.phase === 1) man.range = Math.max(man.range,18)
  }
  return {boss,man,step,
    // Whether a ring is on the ground now.
    get warned() { return ring.visible },
    // Fallen, or from the start: he stands up again with the beat (step).
    reset() { off(true); beat = -1; over = false; tick = 0 },
    // For the other machines: how he stands, the ring and what he has thrown.
    pack:() => [boss.on ? 1 : 0,boss.phase,Math.round(boss.share*1000)/1000,ring.visible ? [...ring.position.toArray().map(r2),r2(ring.material.uniforms.near.value)] : 0,shell.visible ? shell.position.toArray().map(r2) : 0],
    watch(dt, told) {
      if (!told) return
      const [on,phase,share,red,ball] = told
      if (boss.on && share >= 1 && boss.share < 1 && phase < PARTS.length) left(phase)
      Object.assign(boss,{on:!!on,phase,share})
      if (red && !ring.visible) far('pin',man.march.position,8)
      ring.visible = !!red
      if (red) { ring.position.set(red[0],red[1],red[2]); ring.material.uniforms.near.value = red[3] }
      shell.visible = !!ball
      if (ball) { shell.position.set(...ball); shell.rotation.x += 9*dt; shell.rotation.y += 5*dt }
    }}
}
