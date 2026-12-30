// The people on the barge in chapter 3: some of the city's own (world/sidewalk),
// all on one sheet of poses, so that they cost one draw for each body they
// share and one for their shades. They are there to be seen: nobody's round
// finds them, and nobody is in their way.
//
// A beat says where they are by its `folk`: 'aboard', they stand and sit about
// the deck; 'ashore', they come off over the plank one after the other, and the
// first of them, who does the talking, goes up to the player. After that they
// leave in two groups and are gone once nobody sees it. All of it follows from
// the beat and the facts, so every machine has the same; who comes in later finds
// them where they are by then, or gone. Where all this is: marina.js, FOLK.
import * as T from 'three'
import {attire,bodies} from '../../world/sidewalk/bodies.js'
import {company,paletteRow} from '../../world/sidewalk/company.js'
import {FOLK} from './marina.js'
import {dressed,garment} from './officer.js'

// By the numbers bodies.js knows them by: an odd one is a man's. The first is
// the old ferryman, in a blue shirt and a pale cap as on his portrait (faces.js).
export const WHO = [23,8,10,11,2,6]
const QUAY = -19.2, SEEN = 170, HATCH = .33
// Metres a second off the barge and away; one after the other; how near the
// first comes to the player, and in what part of the quay.
const HURRY = 2.7, WALK = 1.55, AFTER = .7, NEAR = 2.4, BESIDE = .62, ROOM = [57,71,-1990.4,-1979.5]
// Seconds till each leaves: the second and third with the fourth, then he
// with the last two.
const OFF = [6.4,.2,.9,1.7,5.4,7.2]
// Rings and boxes about the joint of the head (officer.js).
const CAP = [[2,0,.028,5,[[1.735,.098,.122],[1.79,.103,.128],[1.84,.09,.112],[1.872,.055,.07],[1.882,0,0]]]], BRIM = [[2,0,1.75,.185,.15,.012,.11,5],[2,0,1.888,.028,.022,.012,.022,5]]
const {clamp} = T.MathUtils, wrap = a => Math.atan2(Math.sin(a),Math.cos(a))

// Where they are, as the story stands: 'aboard', 'ashore', 'away' or null.
export function whereabouts(now, beats, was = null) {
  const b = now.done ? null : beats[now.at]
  if (b?.folk) return b.folk
  // Till it goes up under them.
  if (now.facts?.barge === 'lost') return was === 'aboard' && !now.broken?.barge && now.clock < 9 ? 'aboard' : null
  return now.facts?.barge === 'saved' && now.at > beats.findLastIndex(b => b.folk === 'ashore') ? 'away' : null
}

export function createFolk(ctx, beats) {
  const n = WHO.length, data = new Float32Array(256*n), other = new Float32Array(256), sheet = new T.DataTexture(data,64,n,T.RGBAFormat,T.FloatType)
  sheet.name = 'Folk · gestures and dyes'
  const all = WHO.map((who,k) => { const a = {design:0,role:'wait',x:0,y:0,z:0,yaw:0,scale:1,side:k%2 ? 1 : -1,phase:k*.17,seed:who/7919+1e-6,distance:0,coverage:1,aside:0,glance:0,notice:0,lookSide:0,lookHeight:0,posture:k%3,phase0:0}; attire(a,who); return {k,a,x:0,y:0,z:0,yaw:0,v:0,go:0,leg:0,out:false,shown:1,sits:false} })
  const shade = new T.InstancedMesh(new T.PlaneGeometry(1.5,1.5).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Folk shade',
    vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 at_; void main(){ gl_FragColor=vec4(.03,.03,.05,.5*(1.-smoothstep(.08,.6,length(at_)))); }'})),n)
  Object.assign(shade.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
  Object.assign(shade,{name:'Folk shade',visible:false,frustumCulled:false,count:0})
  shade.userData.dynamic = true
  ctx.scene.add(shade)
  const cap = dressed(ctx,garment(CAP,BRIM),'Folk cap')
  let real = null, plain = null
  // On the low setting there are no detailed bodies: the drawn ones do.
  if (!ctx.kit) plain = company({...ctx,crowdTiers:() => [n,0,0]})
  ctx.kit?.then(kit => { if (kit) { real = bodies(ctx,kit,sheet,n); real.dress(all.map(o => o.a),n) } })

  let phase = null, clock = 0, t = 0
  const place = (o, [x,z], y, yaw) => Object.assign(o,{x,y,z,yaw,v:0,go:0,leg:0,out:false,shown:1,sits:false})
  function set(to, fresh) {
    phase = to
    t = 0
    for (const o of all) {
      if (to === 'aboard') { const [x,z,sits] = FOLK.aboard[o.k]; place(o,[x,z],FOLK.deck,(o.k*2.1)%1.2-.6); o.sits = !!sits }
      // Coming in once they are off it, or falling among them, he finds them ashore.
      else if (to === 'ashore' && !fresh) { place(o,FOLK.ashore[o.k],QUAY,0); o.leg = 9 }
      else if (to === 'away') { o.leg = 0; o.v = 0; o.out = !fresh }
    }
  }
  // A step of `o` towards a point; whether it is there.
  function walk(o, x, z, pace, dt) {
    const dx = x-o.x, dz = z-o.z, l = Math.hypot(dx,dz)
    if (l < .12) return true
    o.v += (pace-o.v)*(1-Math.exp(-7*dt))
    const s = Math.min(l,o.v*dt)
    o.x += dx/l*s; o.z += dz/l*s
    o.yaw += wrap(Math.atan2(dx,dz)-o.yaw)*(1-Math.exp(-9*dt))
    return false
  }
  // Up the plank and down on the quay: how high he stands there.
  const level = z => QUAY+(FOLK.deck-QUAY)*clamp((FOLK.plank[2]-z)/(FOLK.plank[2]-FOLK.plank[1]),0,1)
  function move(o, dt, p) {
    const {k} = o, away = Math.hypot(p.x-o.x,p.z-o.z)
    let still = true, turn = null
    if (phase === 'aboard') { if (!o.sits && away < 40) turn = clamp(wrap(Math.atan2(p.x-o.x,p.z-o.z)),-1.1,1.1) }
    else if (phase === 'ashore' && t > k*AFTER) {
      const [px,za,zb] = FOLK.plank, stops = [[px,za],[px,zb],FOLK.ashore[k]]
      o.sits = false
      if (o.leg < 3) { still = false; if (walk(o,...stops[o.leg],HURRY,dt)) o.leg++ }
      // He who counts goes up to whoever is there, wherever on this quay that is.
      else if (!k && away > NEAR+.4 && away < 26) {
        // A little to the right of him as he looks at the barge, or his own back
        // is before them all the while.
        const [hx,hz] = FOLK.ashore[0], turn = Math.atan2(hx-p.x,hz-p.z)-BESIDE
        const x = clamp(p.x+Math.sin(turn)*NEAR,ROOM[0],ROOM[1]), z = clamp(p.z+Math.cos(turn)*NEAR,ROOM[2],ROOM[3])
        if (Math.hypot(x-o.x,z-o.z) > .5) still = walk(o,x,z,WALK,dt)
      }
      o.y = level(o.z)
      if (still) turn = Math.atan2(p.x-o.x,p.z-o.z)
    } else if (phase === 'away' && t > OFF[k] && o.leg < FOLK.way.length) {
      const [x,z] = FOLK.way[o.leg], side = (k%3-1)*.75
      still = false
      o.y = level(o.z)
      if (walk(o,x+side,z+side*.4,WALK+.05*(k%2),dt)) o.leg++
    } else if (phase === 'away') turn = Math.atan2(p.x-o.x,p.z-o.z)
    if (still) { o.v *= Math.exp(-8*dt); if (turn !== null) o.yaw += wrap(turn-o.yaw)*(1-Math.exp(-3.5*dt)) }
    o.go += ((still ? 0 : 1)-o.go)*(1-Math.exp(-8*dt))
    if (Math.abs(o.go-(still ? 0 : 1)) < .02) o.go = still ? 0 : 1
  }
  const eye = new T.Vector3(), ahead = new T.Vector3(), mat = new T.Matrix4(), list = []
  function draw(dt) {
    list.length = 0
    if (phase) ctx.camera.getWorldDirection(ahead)
    if (phase) eye.copy(ctx.camera.position)
    for (const o of all) {
      if (!phase || o.out) continue
      const dx = o.x-eye.x, dz = o.z-eye.z, l = Math.hypot(dx,dz)
      if (phase === 'away') {
        // Out of the player's sight, or as good as: he is home.
        if (o.leg >= FOLK.way.length || l > 28 && (dx*ahead.x+dz*ahead.z)/l < .3) { if (o.leg) { o.out = true; continue } }
        o.shown = clamp(o.shown+(l > 85 ? -dt : dt)*1.4,0,1)
        if (l > 85 && !o.shown) { o.out = true; continue }
      }
      if (l > SEEN) continue
      const {a} = o, run = phase === 'ashore', stride = run ? 1.9 : 1.3
      a.stride = stride
      a.phase = (a.phase+o.v*dt/stride)%1
      // Those who sit look up at him.
      const look = o.sits ? clamp(wrap(Math.atan2(-dx,-dz)-o.yaw),-.9,.9) : 0
      Object.assign(a,{x:o.x,y:o.y,z:o.z,yaw:o.yaw,distance:l*l,coverage:o.shown,role:o.sits ? 'sit' : 'wait',seatHeight:o.sits ? HATCH : undefined,notice:o.sits && l < 40 ? .7 : 0,lookSide:look})
      list.push(o)
    }
    shade.visible = list.length > 0
    shade.count = list.length
    list.forEach((o,i) => shade.setMatrixAt(i,mat.makeTranslation(o.x,o.y+.015,o.z)))
    if (list.length) shade.instanceMatrix.needsUpdate = true
    const actors = list.map(o => o.a), gait = phase === 'ashore' && list[0]?.leg < 3 ? 'jog' : 'walk'
    if (plain) { for (const o of list) if (o.go > .5) o.a.role = gait; plain.update(clock,actors,() => {}); return }
    if (!real) return
    cap.mesh.visible = false
    list.forEach((o,i) => {
      const {a,go} = o, role = a.role, as = phase === 'ashore' && o.leg < 3 ? 'jog' : 'walk'
      if (go >= 1) a.role = as
      paletteRow(a,i,data,clock)
      if (go > 0 && go < 1) { a.role = as; paletteRow(a,0,other,clock); for (let c = 0; c < 256; c++) data[256*i+c] += (other[c]-data[256*i+c])*go }
      a.role = role
      if (o.k || o.shown < .5) return
      cap.mesh.visible = true
      cap.joints.forEach((m,j) => { const c = 256*i+12*j; m.set(...data.subarray(c,c+12),0,0,0,1) })
    })
    if (list.length) sheet.needsUpdate = true
    real.draw(actors,list.length)
  }
  return {all,get phase() { return phase },
    step(dt, now, p) {
      const to = whereabouts(now,beats,phase)
      if (to !== phase) set(to,phase === 'aboard' && to === 'ashore' || phase === 'ashore' && to === 'away')
      clock += dt
      t += dt
      if (phase) for (const o of all) if (!o.out) move(o,dt,p)
      if (phase || list.length) draw(dt)
    },
    // As on a machine that has only just come in.
    reset() { phase = null; draw(0) }}
}
