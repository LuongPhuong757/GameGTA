// Kền, with his great gun, on the open quay before the jetty (chapter 3).
// First behind a plate no round goes through: he takes a stand, the ground
// before him turns red, and he fires for some seconds, close together, at where
// whoever he is at is going: walking on does not help, only something to be
// behind, or being so near that one is round him sooner than he turns. Then
// the barrels are too hot, the plate sinks, and he is had from any side. From
// behind he is had at any time, but not for long: whoever stays there has him
// swing round with the gun. Whoever stays behind the same thing for long gets a
// grenade there, with its red ring.
// Then the plate is gone and he fires from boxes of rounds that stand about:
// as long as he is fed little goes through; it is the box that is to be shot,
// not he: it goes up beside him, and he is had while his ears ring.
import * as T from 'three'
import {behind} from './rival.js'
import {shape} from './props.js'
import {passes} from '../blackout.js'
import {createIncoming} from '../incoming.js'
import {SIZE} from '../../ordnance/flight.js'

// How fast he turns while he fires, radians a second; how wide, half of it, and
// how long the red ground is; seconds of warning, of fire, and with hot barrels;
// and the same of the second part, where the warning is the time for the box.
export const TURN = 1.15, FAN = {wide:.17,long:30}, WARN = 1.15, FIRE = 4.4, HOT = 3.5, LOAD = 1.6, LONG = 4.6, STUN = 3.8
// How far ahead of one who goes on he aims, in seconds: what his arms are slow by.
const LEAD = .1, KEEN = 12
// Someone close behind him for so long: he swings round, the ground about him
// red for a moment, and strikes whoever is still that near.
export const SWING = {after:2.2,near:6,warn:.6,reach:3,harm:30}
// Someone who has not left a circle that wide for so long gets a grenade.
export const LOB = {keeps:3.5,stays:6,near:7,far:40,warn:1,pause:9,harm:.7}
// What goes through: before him, behind him, and while he is fed.
export const FRONT = .1, BACK = 1.2, FED = .22
const RATE = .095, HARM = 3.2, STRAY = .036
// The boxes: the middle of one over the ground, and how near a round has to pass.
// How many rounds one stands.
const HIGH = .42, NEAR = .62, FULL = 24, STANDS = 3

const PLATE = 480
/* `at`: {first, yaw, exit, boxes: [[x, z], ...]}. */
export function kenSpec(ctx, {first, yaw = 0, exit, boxes, y = -19.2}, {rifle = null, wrecks = null} = {}) {
  const nade = rifle && wrecks?.burst ? createIncoming(ctx,{name:'Kền grenade',trace:(o, way, most) => rifle.trace(o,way,most),burst:at => wrecks.burst(at,SIZE.grenade,3,LOB.harm)}) : null
  let camped = new Map(), pause = 0, behindHim = 0
  const mesh = new T.InstancedMesh(shape([[0,.4,0,1.0,.72,.7,1],[0,.78,0,1.06,.06,.76,0],[0,.4,.36,.5,.3,.02,2],[0,.4,-.36,.5,.3,.02,2],[-.51,.5,0,.04,.1,.3,0],[.51,.5,0,.04,.1,.3,0],[.2,.86,0,.5,.1,.16,3]]),new T.ShaderMaterial({name:'Box of rounds',uniforms:{night:ctx.u.night,sun:ctx.u.sun,pulse:{value:0}},
    vertexShader:'attribute float part; varying vec3 n_; varying float part_; void main(){ part_=part; n_=mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night,pulse; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){ vec3 n=normalize(n_);
  if(part_>2.5){ gl_FragColor=vec4(mix(vec3(.55,.05,.02),vec3(1.9,.35,.10),pulse),1.); return; }
  vec3 base=part_<.5?vec3(.09,.10,.08):part_<1.5?vec3(.30,.33,.16):vec3(.66,.50,.10);
  gl_FragColor=vec4(base*(.45+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.5,night),1.); }`}),boxes.length)
  Object.assign(mesh,{name:'Boxes of rounds',frustumCulled:false,visible:true,count:0})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  const m = new T.Matrix4(), a = new T.Vector3(), b = new T.Vector3()
  // For each box, seconds till there is another in its place; 0: it is there.
  let gone = boxes.map(() => 0), hits = boxes.map(() => 0), shown = false, clock = 0, was = ''
  const left = () => boxes.map((_,k) => k).filter(k => gone[k] <= 0)
  const middle = k => a.set(boxes[k][0],y+HIGH,boxes[k][1])

  function burst(r, k) {
    if (gone[k] > 0) return
    gone[k] = FULL
    hits[k] = 0
    r.env.wrecks.burst?.(middle(k).clone(),1.1,0)
    // Only while he is fed from it; else he goes to the next.
    if (r.boss.phase !== 2 || r.data.box !== k || r.mode !== 'aim' && r.mode !== 'fire' || r.away({x:boxes[k][0],z:boxes[k][1]}) > 3.4) return
    r.danger.off()
    r.open(STUN)
    r.turn('hot')
    r.tell('Thùng đạn nổ!','Bắn hắn ngay, lúc hắn còn choáng','goal')
  }
  function warn(r, wide) {
    const p = r.man.march.position
    r.danger.put(0,{kind:'fan',x:p.x,y,z:p.z,yaw:r.yaw,...FAN,wide,near:r.mode === 'aim' ? r.t/(r.boss.phase === 2 ? LOAD : WARN) : 1})
  }
  // Fires for so long, the ground before him red.
  function sweep(r, dt, wide, long) {
    const {man} = r, d = r.data, q = r.at(), to = b.copy(q.position).addScaledVector(q.velocity,LEAD)
    man.aim = true
    man.keen = KEEN
    if (r.mode === 'aim') {
      r.face(r.toward(to),2.4,dt)
      warn(r,wide)
      if (r.t >= (r.boss.phase === 2 ? LOAD : WARN)) { r.turn('fire'); d.next = 0 }
      return false
    }
    r.face(r.toward(to),TURN,dt)
    warn(r,wide)
    man.arms.kick = Math.max(man.arms.kick,.35)
    for (d.next -= dt; d.next <= 0; d.next += RATE) r.fire(STRAY,HARM)
    return r.t >= long
  }
  // Somewhere on the open ground with the one he is after before him, not too near.
  function close(r) {
    const q = r.at().position, p = r.man.march.position, d = Math.hypot(p.x-q.x,p.z-q.z) || 1
    const s = r.env.ground.settle(q.x+(p.x-q.x)/d*12,q.z+(p.z-q.z)/d*12)
    return s ? r.go(s[0]+.5,s[1]+.5) : false
  }
  // Whether someone has been close behind him for too long; and then: round he
  // goes, and strikes.
  function swings(r, dt) {
    if (r.mode === 'swing') {
      const c = r.data.behind, p = r.man.march.position, near = Math.min(1,r.t/SWING.warn)
      if (c && !c.down) r.face(r.toward(c.position),8,dt)
      for (const k of [0,1]) r.danger.put(k,{kind:'fan',x:p.x,y,z:p.z,yaw:k*Math.PI,wide:1.57,long:SWING.reach,near})
      if (r.t < SWING.warn) return true
      for (const c of r.crew.up()) if (r.away(c.position) < SWING.reach) r.hurt(c,SWING.harm)
      r.man.arms.kick = 1
      r.env.far('crash',p,6)
      r.danger.off()
      if (c && !c.down) r.man.prey = c
      r.turn('aim')
      return true
    }
    const c = r.mode !== 'hot' && r.mode !== 'run' && !r.opened && r.crew.up().find(c => r.away(c.position) < SWING.near && behind(r.yaw,{x:r.man.march.position.x-c.position.x,z:r.man.march.position.z-c.position.z}) > 2)
    behindHim = c ? behindHim+dt : Math.max(0,behindHim-dt*2)
    if (!c || behindHim < SWING.after) return false
    behindHim = 0
    r.data.behind = c
    r.stop()
    r.man.aim = true
    r.danger.off()
    if (!r.data.swung) { r.data.swung = true; r.tell('Kền xoay người quật súng!','Lùi ra khỏi vòng đỏ') }
    r.turn('swing')
    return true
  }
  // Someone who keeps behind the same thing gets a grenade there, before he
  // fires again.
  function camps(r, dt) {
    pause = Math.max(0,pause-dt)
    for (const c of r.crew.list) {
      const s = camped.get(c), p = c.position
      if (!s || c.down || c.away || Math.hypot(p.x-s.x,p.z-s.z) > LOB.keeps) camped.set(c,{x:p.x,z:p.z,t:0})
      else s.t += dt
    }
  }
  function lobs(r) {
    if (!nade || nade.flying || pause > 0) return false
    const c = r.crew.up().filter(c => { const l = r.away(c.position); return camped.get(c)?.t > LOB.stays && l > LOB.near && l < LOB.far }).sort((p,o) => camped.get(o).t-camped.get(p).t)[0]
    if (!c) return false
    const q = c.position
    nade.target.set(q.x,r.env.motor.feet?.below(q.x,q.y+.5,q.z,8)?.y ?? q.y,q.z)
    pause = LOB.pause
    r.stop()
    r.man.aim = false
    r.turn('lob')
    r.env.far('pin',r.man.march.position,8)
    return true
  }
  // Whether he is about that; `then`: what comes after it.
  function lobbing(r, dt, then) {
    if (r.mode !== 'lob') return false
    r.face(r.toward(nade.target),5,dt)
    if (r.t < LOB.warn) return true
    const from = r.man.march.position.clone()
    from.y += 1.75
    nade.toss(from)
    r.env.far('toss',from,r.man.away)
    then()
    return true
  }
  // A flash or a blast of the squad's has him reeling: he fires no more then.
  const reels = r => r.opened && r.mode !== 'hot' && (r.danger.off(),r.turn('hot'),true)
  function first_(r, dt) {
    const {man} = r
    if (reels(r)) return
    man.plate = PLATE
    man.arms.slow = .8
    camps(r,dt)
    if (swings(r,dt) || lobbing(r,dt,() => r.turn('aim'))) return
    if (r.mode === 'come') {
      r.face(r.toward(r.at().position),1.7,dt)
      const l = r.away(r.at().position), s = r.sees(r.at().position)
      if (r.t > 1 && (!man.way || r.t > 5 || l < 13 && s) && (s || r.t > 6)) { r.stop(); if (!lobs(r)) r.turn('aim') } else if (!man.way && r.t > .4) { close(r); man.aim = true }
    } else if (r.mode === 'hot') { if (!r.opened) { r.turn('come'); close(r) } }
    else if (r.mode === 'back') { r.face(r.toward(r.at().position),6,dt); if (r.t > 1.1) { r.turn('come'); close(r) } }
    else if (sweep(r,dt,FAN.wide,FIRE)) { r.danger.off(); r.open(HOT); r.turn('hot') }
  }
  // To a box that still stands, not the one he was at.
  function next(r) {
    if (!left().length) gone = gone.map(() => 0)
    const all = left(), rest = all.filter(k => k !== r.data.box), q = r.at().position
    const from = rest.length ? rest : all, far = k => Math.abs(Math.hypot(boxes[k][0]-q.x,boxes[k][1]-q.z)-14)
    const k = r.data.box = from.sort((p,o) => far(p)-far(o))[0], [x,z] = boxes[k], turn = Math.atan2(x-q.x,z-q.z)
    // At first he stands behind it; from the second step on before it, so that
    // one has to get round him.
    const side = r.boss.step > 1 ? -1.5 : 1.5, s = r.env.ground.settle(x+Math.sin(turn)*side,z+Math.cos(turn)*side)
    r.turn('run')
    r.go(s ? s[0]+.5 : x+1.4,s ? s[1]+.5 : z,true)
  }
  function second(r, dt) {
    const {man} = r, d = r.data
    if (reels(r)) return
    man.plate = 0
    man.arms.slow = 1
    camps(r,dt)
    if (swings(r,dt) || lobbing(r,dt,() => next(r))) return
    if (r.mode === 'run') {
      man.aim = false
      const [x,z] = boxes[d.box]
      r.face(man.way ? Math.atan2(man.march.position.x-man.way[0],man.march.position.z-man.way[1]) : r.toward(r.at().position),8,dt)
      if (gone[d.box] > 0) return next(r)
      if (!man.way || r.t > 7) { if (r.away({x,z}) < 3.4 || r.t > 7) { r.stop(); r.turn('aim') } else next(r) }
    } else if (r.mode === 'hot') { if (!r.opened) next(r) }
    else if (r.mode === 'rest') { r.face(r.toward(r.at().position),2,dt); if (r.t > 1.2) { d.bursts = (d.bursts ?? 0)+1; if (lobs(r)) return; if (d.bursts%2 || !r.sees(r.at().position)) next(r); else r.turn('aim') } }
    else if (gone[d.box] > 0) next(r)
    else if (sweep(r,dt,FAN.wide,LONG)) { r.danger.off(); man.aim = false; r.turn('rest') }
  }
  const fresh = r => { camped = new Map(); pause = 4; behindHim = 0; r.danger.off(); nade?.off() }
  return {id:'ken',nade,name:'Kền',about:'Đồng đội cũ, giữ cầu tàu cho Hoàn Cầu',gun:'minigun',hold:'hip',worth:2,first,yaw,exit,skill:2,
    parts:[
      {whole:1080,steps:3,hint:['Tấm chắn của Kền chặn hết đạn','Nấp cho tới khi nòng súng bốc khói, hoặc vòng ra sau lưng'],
        begin(r) { fresh(r); r.data = {}; r.man.plate = PLATE; r.turn('come') },step:first_,
        turned(r) { r.danger.off(); r.man.aim = false; r.turn('back') }},
      {whole:1440,steps:4,hint:['Kền có thùng đạn tiếp súng','Bắn nổ cái thùng cạnh hắn, rồi hãy bắn hắn'],
        begin(r) { fresh(r); r.data = {box:-1}; gone = boxes.map(() => 0); hits = boxes.map(() => 0); r.man.plate = 0; r.env.loud?.('crash',r.man.march.position,70); next(r) },step:second,
        turned(r) { r.danger.off(); r.man.aim = false; next(r) }}],
    // What is to be shot just now, if not he (for a bot that tries the duel).
    aimAt:r => r.boss.phase === 2 && !r.opened && r.data.box >= 0 && gone[r.data.box] <= 0 && r.away({x:boxes[r.data.box][0],z:boxes[r.data.box][1]}) < 3.4 ? middle(r.data.box) : null,
    // By a blast or a blade as by a round.
    mail(r, part, way) {
      if (r.opened || r.mode === 'hot') return 1
      const back = behind(r.man.yaw,way) > 1.75
      return r.boss.phase === 2 ? back ? .6 : FED : back ? BACK : FRONT
    },
    struck(r, from, to) { if (r.boss.phase === 2) for (const k of left()) if (passes(from,to,middle(k)) < NEAR) return ++hits[k] < STANDS ? r.env.marks?.hit?.(a.copy(to).clone(),b.subVectors(from,to).normalize().clone(),{small:false,metal:true}) : burst(r,k) },
    blast(r, p) { if (r.boss.phase === 2) for (const k of left()) if (middle(k).distanceTo(p) < 3) return burst(r,k) },
    show(r, dt) {
      const {boss, man} = r
      clock += dt
      if (!foesFollow(r)) { gone = gone.map(s => Math.max(0,s-dt)); nade?.step(dt,boss.on && r.mode === 'lob' ? Math.min(1,r.t/LOB.warn) : null) }
      // The boxes are there from the start: he had them brought.
      const on = !!r.mode || boss.on
      if (shown = on) {
        let n = 0
        for (const k of left()) mesh.setMatrixAt(n++,m.makeRotationY(k*1.3).setPosition(boxes[k][0],y,boxes[k][1]))
        mesh.count = n
        mesh.instanceMatrix.needsUpdate = true
      }
      mesh.visible = shown
      mesh.material.uniforms.pulse.value = boss.phase === 2 ? .5+.5*Math.sin(clock*6) : 0
      // The barrels turn, and smoke when they are hot.
      const turning = man.figure.gun.userData.barrels
      if (turning) turning.rotation.z -= dt*(boss.mode === 'fire' ? 34 : boss.mode === 'aim' ? 16 : 1)
      if (boss.mode === 'hot' && boss.on && man.on && Math.random() < dt*16) r.env.blaze.puff(a.set(0,.06,.5).applyMatrix4(man.figure.gun.matrixWorld),b.set(0,1.3,0),false)
      if (was !== boss.mode) { was = boss.mode; if (was === 'hot') r.env.far('hiss',man.march.position,man.away); if (was === 'aim') r.env.far('pin',man.march.position,6) }
    },
    off(r) { mesh.visible = false; gone = boxes.map(() => 0); nade?.off(); r.man.keen = undefined },
    pack:() => [gone.map(s => s > 0 ? 1 : 0),nade?.pack() ?? 0],
    watch(r, more, dt = 0) {
      if (!Array.isArray(more)) return
      gone = boxes.map((_,k) => more[0]?.[k] ? 1 : 0)
      if (nade?.watch(dt,more[1]?.[0],more[1]?.[1])) r.env.far('pin',r.man.march.position,8)
    }}
}
const foesFollow = r => r.env.foes.following
