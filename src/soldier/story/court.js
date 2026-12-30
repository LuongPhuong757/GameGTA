// The inner court of the castle in chapter 6, for what is told of there to be
// seen: Vạc on the wall over it, his line on whoever cuts that one loose, and
// beside him, where he has read what was in the safe and asks why, the one who
// fires in his stead and whom he then fells; and he who comes by water for
// Lâm, or Hà, if they stay: he waits round a corner while they fight, and takes
// that one with him to his boat once nobody looks. On one machine; where the boat
// is each has for itself (`row`).
import * as T from 'three'
import {along,road} from '../quarry.js'
import {HOME,NOOK,OVER,SKIFF,VAC} from './castle.js'

// Seconds till one on the wall is up, or down again; from the shot till Vạc has
// felled who fired it; metres a second of the boat, and from how far off no one
// sees them go.
const RISE = .7, ANSWER = 1.5, PACE = 4.6, FAR = 60
// Where the rifle is of one who stands up at a perch.
export const muzzle = (p, into) => into.set(p.x,-19.2+p.high+1.4,p.z)

export function createCourt(env, vac) {
  const {foes, motor, crew, marks, say} = env, from = new T.Vector3(), to = new T.Vector3()
  // ---- on the wall ----------------------------------------------------------
  // Up behind the battlement and down again: `k` of the way out of sight.
  function pin(man, p, k) {
    const {march} = man, s = k*k*(3-2*k)
    march.position.set(p.x+p.hide[0]*s,-19.2+p.high+p.hide[1]*s,p.z+p.hide[2]*s)
    march.velocity.set(0,0,0)
    march.runSpeed = 0
    Object.assign(march.action,{mode:'ground',back:false,twist:0,push:0})
    march.yaw = man.yaw+Math.PI-.32
    man.low = s*.6
  }
  // His rifle on whoever is nearest to him down there, and the red line of it.
  function level(man, p, mark, dt) {
    const c = crew.nearest(p.x,p.z), q = c.position, {data} = man === vac.man ? high : mate
    data.k = Math.max(0,Math.min(1,data.k+(data.up ? -dt : dt)/RISE))
    man.high = 1
    man.prey = c
    man.mind = (data.mind ??= new T.Vector3()).set(q.x,q.y+1.1,q.z)
    man.yaw = Math.atan2(p.x-q.x,p.z-q.z)
    man.turn = man.yaw
    man.aim = data.k < .4
    man.mark = data.k > .1 ? 0 : mark
    man.aboard = () => pin(man,p,data.k)
    pin(man,p,data.k)
  }
  const high = {data:{k:1,up:true}}, mate = {man:null,gen:-1,data:{k:1,up:true}}
  const there = () => !!mate.man && mate.man.on && !mate.man.dead && mate.man.gen === mate.gen
  function dismiss() { if (there()) { mate.man.aboard = null; foes.dismiss(mate.man) } mate.man = null }
  let since = 0, felled = false
  function aloft(dt, now, story) {
    const b = story.beat, on = b?.rival === 'wait', [p,p2] = OVER
    vac.spec.first = on ? [p.x,p.z,-19.2+p.high] : VAC.first
    vac.step(dt,now,story)
    since = b?.scene === 'shot' ? since+dt : 0
    if (!on) { Object.assign(high.data,{k:1,up:true}); felled = false; return dismiss() }
    // Once it is done, and one has to choose, both of them are gone from there.
    high.data.up = mate.data.up = b.kind !== 'choose'
    if (vac.man.on && !vac.man.dead) level(vac.man,p,b.scene === 'shot' ? 0 : b.scene === 'order' ? .75 : .35,dt)
    if (now.facts.safe !== 'open' || felled) return
    if (!there()) {
      if (b.scene === 'shot') return
      const man = foes.enlist({x:p2.x,z:p2.z},1,{high:p2.high,home:{id:'wall',x:p2.x,z:p2.z,r:2,yaw:p2.yaw,down:{includes:() => true},killed() {}},post:0,fresh:0})
      if (!man) return
      Object.assign(mate,{man,gen:man.gen,data:{k:1,up:true}})
    }
    const {man} = mate
    Object.assign(man,{safe:true,led:true,calm:true,halt:true})
    level(man,p2,b.scene === 'order' ? .6 : 0,dt)
    if (since < ANSWER) return
    // Vạc sees to him who fired.
    felled = true
    Object.assign(man,{safe:false,aboard:null})
    muzzle(p,from); muzzle(p2,to)
    marks.trace(from,to)
    say('distant',.9,0)
    foes.wound({man,damage:1e5,part:'body',at:to.clone()},to.clone().sub(from).normalize())
  }
  // ---- the boat for the one that is hurt ------------------------------------
  const homeward = road(HOME), skiff = env.drive?.boats?.fleet.find(b => b.home?.[0] === SKIFF.x && b.home[1] === SKIFF.z) ?? null
  let gone = 0
  if (skiff) { skiff.foe = () => {}; skiff.sunk = 99 }
  const unseen = ([x,z,y]) => crew.up().every(({position:p}) => Math.hypot(p.x-x,p.z-z) > FAR || motor.geo.cast(from.set(p.x,p.y+1.5,p.z),to.set(x,y+1.1,z),.03,false) < from.distanceTo(to)-.3)
  // He is there from the time they fight for the court, and takes that one with
  // him once nobody has either of them in sight.
  function ferry(now, story) {
    const {facts, places:at} = now, {beats} = story.chapter, hurt = facts.held === 'ha' ? 'ha' : 'lam', oar = facts.boatmen === 'saved' ? 'oar' : 'oar-2'
    if (facts.court !== 'stay' || !skiff) return
    const back = beats.findIndex(b => b.place === 'back')
    if (now.at < back) { if (story.beat?.kind === 'fight' && !at[oar] && unseen(NOOK)) at[oar] = {x:NOOK[0],y:NOOK[2],z:NOOK[1]}; return }
    if (at[oar]?.boat !== undefined) return
    const p = at[hurt]
    if ((!p || p.boat !== undefined || unseen([p.x,p.z,p.y])) && unseen(NOOK)) { at[hurt] = {boat:skiff.id,seat:3}; at[oar] = {boat:skiff.id,seat:0} }
  }
  // On every machine: where she is by now, with them in her.
  function row(dt, now) {
    if (!skiff) return
    const off = Object.values(now.places).some(p => p?.boat === skiff.id)
    if (!off) { gone = 0; skiff.sunk = 99; return }
    gone += dt*PACE*Math.min(1,.2+gone/12,.2+(homeward.long-gone)/12)
    const s = Math.min(gone,homeward.long), p = along(homeward,s), a = along(homeward,s+9), b = along(homeward,Math.max(0,s-9)), l = homeward.long-s
    Object.assign(skiff,{x:p.x,z:p.z,yaw:Math.atan2(a.x-b.x,a.z-b.z),vx:0,vz:0,spin:0,sunk:-1,fire:-1,helm:null,f:l > 1 ? PACE*.6 : 0})
  }
  return {row,get mate() { return there() ? mate.man : null },
    step(dt, now, story) { aloft(dt,now,story); ferry(now,story) },
    reset() { dismiss(); felled = false; since = 0; Object.assign(high.data,{k:1,up:true}) }}
}
