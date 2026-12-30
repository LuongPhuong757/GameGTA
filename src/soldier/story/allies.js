// Those who go into a fight along with the squad (nine.js): two or three men on
// the soldier's own bones. They keep near one of the squad, off to his sides
// and out of his line of fire, take whoever is awake and in their sight under
// fire, draw some of it on themselves (../foes.js, `aides`), and go down and
// get up again once it is quiet about them. They hold their fire till the
// enemy knows of the squad, and what they do to a man is little: the squad's
// work stays the squad's.
//
// One machine runs them; the others draw what they are told: pack, watch.
import * as T from 'three'
import {createFigure} from '../figure.js'
import {createFall} from '../fall.js'
import {createMarch,wrap} from '../march.js'
import {soldierPaint} from '../paint.js'
import {newArms} from '../rifle.js'
import {chestAt,newLow} from '../stance.js'
import {createClock,createTrack} from '../../squad/track.js'
import {MODES} from '../../squad/mates.js'

// `turned`: in the enemy's cloth, with a green helmet and green bands; else in
// plain dark cloth, with neither vest nor helmet.
export const SIDES = {brother:{n:3,turned:true,names:['Em trai Vy','Anh lính Hòa','Anh lính Dũng']},boatmen:{n:2,names:['Người lái thuyền','Người lái thuyền']}}
// Their arrows on the maps.
const ALLY = '#c9d6c2'
// What one stands, against rounds of some ten; how much of that he gets up
// with, after how many seconds at the least, and with no enemy how near.
export const HP = 170, UP = {share:.6,after:18,clear:24}
// How far he sees, how often a round of his strikes near by and far off, and
// what it does; seconds between two bursts.
export const AIM = {far:70,near:.34,least:.07,harm:15,rounds:3,every:[2.1,3.6]}
export const chance = away => Math.max(AIM.least,AIM.near*(1.1-away/AIM.far))
// How far behind he is let fall till he runs, and till he comes another way.
const TRAIL = 14, LOST = 52, SEEN = 70, FIRST = 90
const {clamp} = T.MathUtils, any = (a,b) => a+(b-a)*Math.random(), cut = v => Math.round(v*100)/100
// The places they keep to when nothing is afoot: [to the side, behind].
const PLACES = [[-3.4,3],[3.6,3.6],[-1.6,6]]

// Whether a place lies in the way of who shoots from `from` at `to`.
export function between(from, to, x, z, wide = 2.4) {
  const dx = to.x-from.x, dz = to.z-from.z, l = dx*dx+dz*dz || 1, t = ((x-from.x)*dx+(z-from.z)*dz)/l
  return t > .02 && t < 1 && Math.hypot(from.x+dx*t-x,from.z+dz*t-z) < wide
}

export function createAllies({ctx, kit, motor, crew, foes, battle, marks, far = () => {}}) {
  const {geo} = motor, list = [], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), eye = new T.Vector3(), chest = new T.Vector3(), turn = new T.Quaternion(), point = new T.Vector3()
  let who = null, clock = 0, turnOf = 0, paint = null, moment = createClock(), heard = -1, said = -99, wait = null
  const clear = (p, q) => !foes.veil?.(p,q) && geo.cast(p,q,.03,false) > p.distanceTo(q)-.05
  const floor = (x, z, y = -19.2) => motor.feet.below(x,y+1.2,z,30)?.y ?? y

  function recruit(side, k) {
    if (!paint?.[side]) {
      const own = SIDES[side].turned ? soldierPaint(ctx,kit,true,true) : soldierPaint(ctx,kit,true)
      if (own.uniforms.cap) { own.uniforms.cap.value.set(.06,.62,.24,1); own.uniforms.vest.value.set(.10,.24,.13,1) }
      else Object.assign(own.uniforms,{flash:{value:0},drench:{value:0}})
      own.uniforms.worn?.value.set(0,0)
      // None of the squad's colours (../../squad/looks.js) on them.
      own.uniforms.team?.value.set(.15,.14,.12,0)
      paint = {steel:paint?.steel ?? soldierPaint(ctx,kit,false,true),...paint,[side]:own}
    }
    const arms = newArms(), march = createMarch(ctx,arms,geo), figure = createFigure(ctx,kit,{body:paint[side],steel:paint.steel}), {root,rig} = figure
    root.name = 'Ally'
    root.visible = false
    figure.body.frustumCulled = true
    ctx.scene.add(root)
    const man = {id:90+k,name:SIDES[side].names[k],side,k,me:false,aide:true,away:false,car:false,on:false,down:false,hp:HP,low:newLow(),position:march.position,velocity:march.velocity,march,arms,figure,root,fall:createFall(rig),track:createTrack([3,4]),flash:marks.flare(),sign:sign(ctx),
      get ground() { return crew.nearest(march.position.x,march.position.z).ground },
      struck(damage) { if (!man.down && man.on && !foes.following) { man.hp -= damage; man.sore = 0; if (man.hp <= 0) drop(man) } },
      pose:{speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0}}
    fresh(man)
    return man
  }
  const fresh = man => Object.assign(man,{on:false,down:false,hp:HP,first:true,yaw:0,pitch:0,way:null,spot:null,hold:0,foe:null,next:1,burst:0,duck:0,sore:9,lay:0,stuck:0,lost:0,shots:0,seenShots:null,end:[0,0,0],aim:null,heading:0})
  const tell = (head, line = '', time = 2.8) => { const news = {head,line,time}; battle.news = news; battle.told?.({news}) }

  // ---- where they come in -----------------------------------------------------
  function stand(man, x, z, yaw) {
    fresh(man)
    man.on = true
    man.yaw = yaw
    man.march.reset(new T.Vector3(x,floor(x,z)+.03,z),yaw+Math.PI)
  }
  // Beside whom he goes with; or, `hidden`, from out of sight.
  function join(man, lead, hidden = false) {
    const {position:p} = lead
    if (hidden) {
      const spot = foes.gate(ctx.camera,true,14,34)
      if (!spot) return false
      const {hp,shots} = man
      stand(man,spot.x,spot.z,Math.atan2(spot.x-p.x,spot.z-p.z))
      return Object.assign(man,{hp,shots}),true
    }
    for (let n = 0; n < 24; n++) {
      const turn = man.k*2.1+n*.8+1, r = 2.6+n*.18, x = p.x+Math.cos(turn)*r, z = p.z+Math.sin(turn)*r, y = floor(x,z,p.y)
      if (Math.abs(y-p.y) > .8 || !motor.feet.clear(x,y+.04,z) || geo.cast(a.set(p.x,p.y+1,p.z),b.set(x,y+1,z),.2,false) < r-.1 || list.some(o => o !== man && o.on && Math.hypot(o.position.x-x,o.position.z-z) < 1.6)) continue
      stand(man,x,z,Math.atan2(-(p.x-x),-(p.z-z)))
      return true
    }
    // Nowhere yet: looked for again.
    return false
  }

  // ---- what they do -------------------------------------------------------------
  const leadOf = man => { const up = crew.up(); return up.length ? up[man.k%up.length] : null }
  function look(man) {
    const p = man.position
    eye.set(p.x,p.y+1.5,p.z)
    const near = foes.men.filter(m => m.on && !m.dead && !m.calm && !m.safe && Math.hypot(m.march.position.x-p.x,m.march.position.z-p.z) < AIM.far)
      .sort((m,n) => m.march.position.distanceToSquared(p)-n.march.position.distanceToSquared(p)-(m === man.foe ? 60 : 0)+(n === man.foe ? 60 : 0))
    man.near = near[0] ? Math.hypot(near[0].march.position.x-p.x,near[0].march.position.z-p.z) : Infinity
    man.foe = near.slice(0,3).find(m => clear(eye,chestAt(chest,m.march.position,null))) ?? null
    return near[0] ?? null
  }
  function think(man) {
    const lead = leadOf(man), p = man.position, about = look(man)
    if (!lead) return
    const q = lead.position, {ground} = lead, off = Math.hypot(q.x-p.x,q.z-p.z), post = wait
    const speed = Math.hypot(lead.velocity.x,lead.velocity.z)
    if (speed > 1.5) man.heading = Math.atan2(lead.velocity.x,lead.velocity.z)
    if (post) { if (!man.way && Math.hypot(post.x-p.x,post.z-p.z) > 4) man.way = ground.route(p.x,p.z,post.x+PLACES[man.k][0]*.6,post.z+PLACES[man.k][1]*.4,6000); return }
    // Left behind, or with no way to him: from elsewhere, unseen.
    man.lost = off > LOST || off > TRAIL && !man.way && !man.foe ? man.lost+.05*Math.max(1,list.length) : 0
    if (man.lost > 1.2 && !lead.car && ground.ready && !seen(man)) { man.lost = .4; join(man,lead,true); return }
    if (about && off < 34) {
      if (man.way || man.hold > 0 && man.foe) return
      const to = choose(man,lead,about.march.position)
      if (to) { man.way = ground.route(p.x,p.z,to.x,to.z,2500); man.spot = to; man.hold = any(4,8) }
      return
    }
    // After him, to a place of his own at his back.
    const h = man.heading, [side,back] = PLACES[man.k], x = q.x+Math.cos(h)*side-Math.sin(h)*back, z = q.z-Math.sin(h)*side-Math.cos(h)*back
    if (Math.hypot(x-p.x,z-p.z) < (speed > 1 ? 2 : 4.5)) { if (speed < 1) man.way = null; return }
    if (man.way && Math.hypot((man.to?.x ?? x)-x,(man.to?.z ?? z)-z) < 3) return
    const to = ground.settle(x,z) ?? ground.settle(q.x,q.z)
    man.way = to && ground.route(p.x,p.z,to[0]+.5,to[1]+.5,6000)
    man.to = {x,z}
    man.spot = null
  }
  const seen = man => { a.copy(man.position).setY(man.position.y+1.2); b.subVectors(a,ctx.camera.position); const l = b.length(); return l < 60 && b.dot(d.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)) > l*.5 && clear(ctx.camera.position,a) }
  // Somewhere to one side of him from which that man is seen, by something if
  // there is any, and never between the two.
  function choose(man, lead, at) {
    const {ground,position:q} = lead, p = man.position, to = Math.atan2(at.z-q.z,at.x-q.x), side = man.k%2 ? 1 : -1
    let best = null
    for (let n = 0; n < 14; n++) {
      const turn = to+side*any(.6,2), r = any(4,13), x = Math.floor(q.x+Math.cos(turn)*r)+.5, z = Math.floor(q.z+Math.sin(turn)*r)+.5, i = Math.floor(x), j = Math.floor(z)
      if (!ground.open(i,j) || crew.list.some(c => between(c.position,at,x,z)) || crew.off(x,z) < 2.4) continue
      if (list.some(o => o !== man && o.on && Math.hypot((o.spot ?? o.position).x-x,(o.spot ?? o.position).z-z) < 3.2)) continue
      let score = any(0,3)-.2*Math.hypot(x-p.x,z-p.z)-(foes.hot(x,z) ? 40 : 0)
      const by = [[1,0],[-1,0],[0,1],[0,-1]].some(([s,t]) => !ground.open(i+s,j+t))
      if (by) score += 4
      if (clear(eye.set(x,ground.height(x,z)+1.5,z),chestAt(chest,at,null))) score += 9
      if (!best || score > best.score) best = {x,z,score,by}
    }
    return best
  }
  function live(man, t, dt) {
    const {march,arms,pose,figure,low} = man, p = march.position, lead = leadOf(man)
    man.hold -= dt; man.next -= dt; man.duck -= dt; man.sore += dt
    if (man.sore > 7) man.hp = Math.min(HP,man.hp+9*dt)
    const foe = man.foe && man.foe.on && !man.foe.dead ? man.foe : null
    let x = 0, z = 0
    if (man.way) {
      while (man.way.length && Math.hypot(man.way[0]-p.x,man.way[1]-p.z) < .5) man.way.splice(0,2)
      if (!man.way.length) man.way = null
      else {
        const l = Math.hypot(man.way[0]-p.x,man.way[1]-p.z)
        x = (man.way[0]-p.x)/l; z = (man.way[1]-p.z)/l
        man.stuck = march.runSpeed < .5 ? man.stuck+dt : 0
        if (man.stuck > .9) { man.way = null; man.stuck = 0; man.hold = 0 }
      }
    }
    // Never in the way: out of it for any of the squad who comes close, and
    // out from between him and whom they shoot at.
    for (const c of [...crew.list,...list]) {
      if (c === man || c.down || c.aide && !c.on) continue
      const dx = p.x-c.position.x, dz = p.z-c.position.z, l = Math.hypot(dx,dz), room = c.aide ? 1.6 : 1.9
      if (l < room && l > .01) { x += dx/l*(room-l)*1.4; z += dz/l*(room-l)*1.4 }
    }
    if (foe && !man.way) for (const c of crew.list) if (!c.down && between(c.position,foe.march.position,p.x,p.z,1.5)) {
      const q = c.position, f = foe.march.position, l = Math.hypot(f.x-q.x,f.z-q.z) || 1, u = -(f.z-q.z)/l, v = (f.x-q.x)/l, s = (p.x-q.x)*u+(p.z-q.z)*v < 0 ? -1 : 1
      x += u*s; z += v*s
    }
    // Nor between the eye and the player here.
    if (between(ctx.camera.position,motor.position,p.x,p.z,1.3)) {
      const e = ctx.camera.position, q = motor.position, u = -(q.z-e.z), v = q.x-e.x, w = Math.hypot(u,v) || 1, s = (p.x-e.x)*u+(p.z-e.z)*v < 0 ? -1 : 1
      x += u/w*s*1.2; z += v/w*s*1.2
    }
    const l = Math.hypot(x,z), gap = lead ? Math.hypot(lead.position.x-p.x,lead.position.z-p.z) : 0
    if (l > 1) { x /= l; z /= l }
    const ready = !!foe && march.action.mode !== 'swim', crouched = ready && !man.way && man.duck > 0
    arms.ready = ready
    low.crouch += ((crouched ? 1 : 0)-low.crouch)*(1-Math.exp(-9*dt))
    low.stance = crouched ? 1 : 0
    if (foe) chestAt(chest,foe.march.position,null).y -= .4*(foe.low || 0)
    const dx = foe ? chest.x-p.x : 0, dz = foe ? chest.z-p.z : 0, want = foe ? Math.atan2(-dx,-dz) : l > .2 ? Math.atan2(-x,-z) : lead ? man.heading+Math.PI+(man.k-1)*.7+.4*Math.sin(clock*.4+man.k) : man.yaw
    man.yaw += wrap(want-man.yaw)*(1-Math.exp(-8*dt))
    man.pitch += ((foe ? Math.atan2(chest.y-p.y-1.42,Math.hypot(dx,dz)) : 0)-man.pitch)*(1-Math.exp(-8*dt))
    const s = Math.sin(man.yaw), c = Math.cos(man.yaw), run = !ready && (gap > TRAIL || !!lead && Math.hypot(lead.velocity.x,lead.velocity.z) > 6.2), haste = wait ? .7 : 1
    march.step(t,dt,{x:(x*c-z*s)*haste,y:(-x*s-z*c)*haste,run,walk:false},man.yaw)
    arms.kick *= Math.exp(-15*dt)
    const {action} = march
    Object.assign(pose,{speed:march.runSpeed,back:action.back,twist:action.twist,mode:action.mode,vy:march.velocity.y,push:action.push,yaw:clamp(wrap(man.yaw+Math.PI-march.yaw),-1.9,1.9),pitch:man.pitch,ready:ready && !crouched,kick:arms.kick,crouch:low.crouch})
    man.aim = foe && Math.abs(wrap(want-man.yaw)) < .2 ? chest.toArray() : null
    show(man,dt,march.yaw)
    if (!foe || crouched || man.next > 0 || !man.aim || figure.rig.out.state.ready < .85 || crew.list.some(c => !c.down && between(p,chest,c.position.x,c.position.z,.8))) return
    fire(man,foe)
    man.burst = man.burst > 0 ? man.burst-1 : AIM.rounds-1
    man.next = man.burst > 0 ? .13 : any(...AIM.every)
    if (!man.burst && man.spot?.by) man.duck = any(1.1,2)
  }
  function muzzle(man) { return point.set(0,.057,.46).applyMatrix4(man.figure.gun.matrixWorld) }
  function fire(man, foe) {
    const from = muzzle(man).clone(), away = from.distanceTo(chest), hits = Math.random() < chance(away)
    d.subVectors(chest,from).normalize()
    if (!hits) d.add(b.set(any(-1,1),any(-.4,.8),any(-1,1)).multiplyScalar(.03+.6/Math.max(6,away))).normalize()
    const end = hits ? chest.clone() : from.clone().addScaledVector(d,geo.cast(from,b.copy(from).addScaledVector(d,120),.012,false))
    shot(man,from,end)
    man.shots++
    man.end = end.toArray().map(cut)
    if (!hits) return
    const prey = {man:foe,damage:AIM.harm,at:end,part:foe.plate > 0 ? 'plate' : 'body'}
    battle.hit(prey,foes.wound(prey,d),false)
  }
  function shot(man, from, end) {
    man.arms.kick = 1
    marks.trace(from,end)
    man.flash.show(man.figure.gun.matrixWorld)
    far('distant',from,from.distanceTo(ctx.camera.position))
  }

  // ---- how they are seen ----------------------------------------------------------
  function show(man, dt, faces) {
    man.turn = faces
    const {root} = man.figure, {pose} = man, away = man.position.distanceTo(ctx.camera.position)
    // Not into the eye of who looks past him.
    root.visible = away < 170 && (man.down || away > 1.9)
    man.flash.step(dt)
    signal(man,away)
    if (!root.visible) return
    root.position.copy(man.position)
    root.rotation.y = faces
    root.updateMatrixWorld(true)
    pose.point = pose.ready && man.aim ? root.worldToLocal(point.fromArray(man.aim)) : null
    man.figure.step(pose,dt,man.first)
    man.first = false
    root.updateMatrixWorld(true)
  }
  function signal(man, away) {
    const {sign} = man
    sign.visible = man.on && away < SEEN
    if (!sign.visible) return
    sign.position.copy(man.position)
    sign.position.y += man.down ? 1 : 2.2
    sign.material.uniforms.down.value = man.down ? 1 : 0
  }
  function drop(man) {
    man.down = true
    man.lay = 0
    man.foe = man.way = man.aim = null
    man.first = true
    const {root,rig,mag} = man.figure, back = turn.copy(root.quaternion).invert(), base = root.position.y, y = floor(root.position.x,root.position.z,root.position.y)
    root.updateMatrixWorld(true)
    man.fall.start(a.copy(man.velocity).applyQuaternion(back),b.set(0,0,-1.6),chest.copy(rig.out.spots[rig.id.spine_03]),() => y-base)
    mag.visible = false
    if (!foes.following && clock-said > 12) { said = clock; tell(man.name+' trúng đạn','Hết địch quanh đó cậu ấy sẽ đứng dậy') }
  }
  function lie(man, dt) {
    const {root,body,gun,rig} = man.figure
    man.flash.step(dt)
    signal(man,man.position.distanceTo(ctx.camera.position))
    if (man.lay < 6) {
      man.fall.step(dt)
      for (const [i,bone] of body.skeleton.bones.entries()) bone.matrixWorld.copy(rig.out.matrices[i])
      man.fall.drop(gun.matrix,dt,man.lay === 0)
      gun.matrixWorldNeedsUpdate = true
      root.updateMatrixWorld(true)
    }
    man.lay += dt
  }
  function rise(man) {
    const p = man.position
    if (man.lay < UP.after || foes.men.some(m => m.on && !m.dead && !m.calm && Math.hypot(m.march.position.x-p.x,m.march.position.z-p.z) < UP.clear)) return
    const {k,yaw} = man, at = p.clone()
    stand(man,at.x,at.z,yaw)
    man.k = k
    man.hp = HP*UP.share
  }

  // ---- tick by tick ------------------------------------------------------------------
  // `side`: who they are (SIDES), or null for none; `post`: where they wait,
  // {x, z}, or null once they go along.
  function muster(side) {
    if (side === who) return
    who = side
    for (const man of list) { man.on = false; man.root.visible = man.sign.visible = false; man.flash.off() }
    list.splice(0,list.length,...side && SIDES[side] ? Array.from({length:SIDES[side].n},(_,k) => kept(side,k)) : [])
    for (const man of list) { fresh(man); man.track.clear() }
    foes.aides = [...list]
  }
  const book = new Map(), kept = (side, k) => { const key = side+k; if (!book.has(key)) book.set(key,recruit(side,k)); return book.get(key) }
  let step0 = 0
  function step(dt, side, post = null) {
    clock += dt
    muster(SIDES[side] ? side : null)
    wait = post
    if (!list.length) return
    for (const man of list) if (!man.on) {
      const lead = leadOf(man)
      if (post && crew.off(post.x,post.z) < FIRST) stand(man,post.x+PLACES[man.k][0]*.6,post.z+PLACES[man.k][1]*.4,Math.atan2(-(motor.position.x-post.x),-(motor.position.z-post.z)))
      else if (!post && lead?.ground?.ready && !lead.car) join(man,lead)
      if (man.on) man.position.y = floor(man.position.x,man.position.z)
    }
    foes.aides = list.filter(m => m.on)
    const up = foes.aides.filter(m => !m.down)
    if (up.length && (step0 = (step0+1)%3) === 0) think(up[turnOf = (turnOf+1)%up.length])
    for (const man of foes.aides) if (man.down) { lie(man,dt); rise(man) } else live(man,clock,dt)
  }
  // [who he is, bits, x, y, z, faces, aims, pitch, speed, twist, push, crouch,
  // rounds fired, where the last went]; and when that was.
  const now = () => performance.now()/1000
  const pack = () => who ? {w:who,t:cut(now()),l:list.filter(m => m.on).map(m => [m.k,(m.pose.ready ? 1 : 0)|(m.pose.back ? 2 : 0)|(m.down ? 4 : 0)|(m.aim ? 8 : 0)|16*Math.max(0,MODES.indexOf(m.pose.mode)),...[m.position.x,m.position.y,m.position.z,m.march.yaw,m.yaw,m.pitch,m.pose.speed,m.pose.twist,m.pose.push,m.low.crouch].map(cut),m.shots,...m.end])} : null
  function watch(dt, told) {
    clock += dt
    muster(SIDES[told?.w] ? told.w : null)
    if (!told || !list.length) return
    if (told.t !== heard && Array.isArray(told.l)) {
      heard = told.t
      moment.hear(told.t,now())
      const here = new Set()
      for (const v of told.l) {
        const man = list[v?.[0]]
        if (!man || v.length !== 16 || !v.every(Number.isFinite)) continue
        here.add(man)
        const again = !man.on || man.down && !(v[1]&4)
        if (again) { man.on = man.first = true; man.down = false; man.track.clear(); man.position.set(v[2],v[3],v[4]) }
        man.track.push(told.t,v.slice(2,12))
        man.told = v
        if (v[1]&4 && !man.down) drop(man)
        man.aim = v[1]&8 && v[12] ? v.slice(13) : null
        if (man.seenShots !== null && v[12] > man.seenShots && !man.down && !again) shot(man,muzzle(man).clone(),b.fromArray(v,13).clone())
        man.seenShots = v[12]
      }
      for (const man of list) if (!here.has(man) && man.on) { man.on = false; man.root.visible = man.sign.visible = false }
    }
    foes.aides = list.filter(m => m.on)
    const at = moment.at(now())
    for (const man of foes.aides) {
      const v = at === null ? null : man.track.at(at), f = man.told[1]
      if (man.down) { lie(man,dt); continue }
      if (!v) continue
      man.position.set(v[0],v[1],v[2])
      man.velocity.set(Math.sin(v[3])*v[6],0,Math.cos(v[3])*v[6])
      man.arms.kick *= Math.exp(-15*dt)
      man.low.crouch = v[9]
      Object.assign(man.pose,{speed:v[6],twist:v[7],push:v[8],back:!!(f&2),mode:MODES[f >> 4] ?? 'ground',vy:0,yaw:clamp(wrap(v[4]+Math.PI-v[3]),-1.9,1.9),pitch:v[5],ready:!!(f&1),kick:man.arms.kick,crouch:v[9]})
      show(man,dt,v[3])
    }
  }
  return {list,step,pack,watch,
    marks:() => list.filter(m => m.on).map(m => ({kind:'mate',id:'+',name:m.name,hue:ALLY,x:m.position.x,z:m.position.z,yaw:m.turn ?? 0,down:m.down})),
    // All at his side again at once: he has fallen, or gone some way that they cannot.
    gather() { for (const man of list) { fresh(man); man.root.visible = man.sign.visible = false } foes.aides = [] },
    reset() { this.gather(); muster(null); heard = -1 }}
}

// A green arrow over each, by which they are known from the enemy, seen
// through whatever is between; red while he is down.
let arrow = null
export function sign(ctx) {
  arrow ??= new T.PlaneGeometry(.42,.3)
  const mesh = new T.Mesh(arrow,Object.assign(new T.ShaderMaterial({name:'Ally sign',uniforms:{down:{value:0}},side:T.DoubleSide,
    vertexShader:'varying vec2 at_; void main(){ at_=uv*2.-1.; vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.); float s=clamp(-c.z*.06,.2,2.4); gl_Position=projectionMatrix*(c+vec4(position.xy*s,0.,0.)); }',
    fragmentShader:`uniform float down; varying vec2 at_;
void main(){ float v=at_.y+.55-1.15*abs(at_.x); if(v<0.||v>.62||abs(at_.x)>.95)discard; gl_FragColor=vec4(mix(vec3(.25,1.,.42),vec3(1.,.22,.12),down),.92); }`}),{transparent:true,depthTest:false,depthWrite:false}))
  Object.assign(mesh,{name:'Ally sign',visible:false,frustumCulled:false,renderOrder:6})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return mesh
}
