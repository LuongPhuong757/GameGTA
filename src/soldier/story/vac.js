// Vạc, the marksman, in the village street (chapter 6). He says how far it is
// and how the wind goes, aloud and truly, before every place he fires from.
// First from its balconies: by what he says one knows which; a red line, a
// shot, and while he works the bolt he stands there open. Hit badly enough he
// is off to another one, further up; and he has hung mirrors in some, that
// glint as his scope does and say nothing.
// Then in the street, behind what lies about: from before him little goes
// through, from near by or from his side all of it. He has to be come up to,
// from cover to cover, each time while he has the bolt back.
import * as T from 'three'
import {behind} from './rival.js'
import {createGlints} from './snipers.js'
import {passes} from '../blackout.js'

// Seconds: coming out and going in, how long his line lies on someone, above
// and in the street, how long the bolt takes; what a round of his does.
export const RISE = .7, AIM = 1.9, AIMS = 1.55, BOLT = 2.5, HARM = 50
// What goes through: with the bolt back and else; in the street from before
// him, further off than NEAR, and less than ASIDE from where he looks.
export const SET = .55, FRONT = .25, NEAR = 15, ASIDE = 1.05
// Shots from one place; how long no one is seen till he looks for another.
const SHOTS = 2, LOST = 5, CLOSE = 6.5
// He says the nearest of these.
export const SAYS = [20,40,60,80,100]
export const nearest = d => SAYS.reduce((a,b) => Math.abs(b-d) < Math.abs(a-d) ? b : a)
/* Which place is the next: some way off, in sight of whom he is after, not the
   last. `d`: how far each is from him, `seen`: whether it has him in sight. */
export function pick(list, last, best, roll = Math.random) {
  let k = -1, least = Infinity
  list.forEach(({d, seen}, i) => { const cost = Math.abs(d-best)+(seen ? 0 : 70)+(i === last ? 90 : 0)+(d < 13 ? 60 : 0)+roll()*16; if (cost < least) { least = cost; k = i } })
  return k
}

/* `perches` as in castle.js; `covers`: [[x, z], ...] what he may stand behind. */
export function vacSpec(ctx, {first, yaw = 0, exit, grave, perches, covers, y = -19.07}) {
  const chest = new T.Vector3(), eye = new T.Vector3(), a = new T.Vector3()
  // The mirrors: what the glints are drawn for (snipers.js).
  const mirrors = [0,1].map(n => ({on:false,dead:false,high:1,calm:false,mark:.42,name:n*2.7+1,at:-1,figure:{gun:{matrixWorld:new T.Matrix4()}}})), glint = createGlints(ctx,{men:mirrors},2)
  const place = k => { const p = perches[k]; return {x:p.x,y:-19.2+p.high,z:p.z} }
  function hang(n, k) { const m = mirrors[n]; m.at = k; m.on = k >= 0; if (m.on) { const p = place(k); m.figure.gun.matrixWorld.lookAt(a.copy(ctx.camera.position),p,T.Object3D.DEFAULT_UP).setPosition(p.x,p.y+1.35,p.z) } }
  function chestOf(c) { return chest.set(c.position.x,c.position.y+(c.low?.stance === 2 ? .3 : c.low?.stance ? .7 : 1.15),c.position.z) }
  const see = (r, from, c) => { const to = chestOf(c); return r.env.motor.geo.cast(eye.copy(from),to,.03,false) > eye.distanceTo(to)-.4 }
  // Said by him, if no one else is speaking.
  function says(r, d) {
    const line = r.story.beat.calls?.[nearest(d)], {now} = r
    if (line && now.queue && !now.queue.length && !now.line) now.queue.push(line)
  }
  function shoot(r) {
    const {man} = r, c = r.at(), pace = c.velocity?.length?.() ?? 0
    r.env.foes.fire(man,r.away(c.position),{at:chestOf(c),wide:.003+Math.min(.032,Math.max(0,pace-1.5)*.007),harm:HARM})
    man.mark = 0
    man.change = BOLT-.4
  }
  // His line on whom he is after: told true once it has lain there long enough.
  function lay(r, dt, long) {
    const {man} = r, c = r.at()
    man.prey = c
    man.mind = chestOf(c)
    man.aim = true
    r.face(r.toward(c.position),4,dt)
    const seen = see(r,a.copy(man.march.position).setY(man.march.position.y+1.42),c)
    r.data.blind = seen ? 0 : (r.data.blind ?? 0)+dt
    man.mark = Math.max(0,man.mark+(seen ? dt/long : -dt*1.4))
    if (man.mark < 1) return false
    shoot(r)
    return true
  }

  // ---- above --------------------------------------------------------------
  function pin(r) {
    const {man, data:d} = r, p = perches[d.at], {march} = man, k = d.k*d.k*(3-2*d.k)
    march.position.set(p.x+p.hide[0]*k,-19.2+p.high+p.hide[1]*k,p.z+p.hide[2]*k)
    march.velocity.set(0,0,0)
    march.runSpeed = 0
    Object.assign(march.action,{mode:'ground',back:false,twist:0,push:0})
    march.yaw = man.yaw+Math.PI-.32
    man.low = k*.6
  }
  function choose(r) {
    const c = r.at(), list = perches.map((p,k) => ({d:Math.hypot(p.x-c.position.x,p.z-c.position.z),seen:see(r,{...place(k),y:-19.2+p.high+1.42},c)}))
    // From the first step on beyond the square, where one has to go after him.
    if (r.boss.step) list.forEach((p,k) => { if (perches[k].z > -380) p.d += 200 })
    return pick(list,r.data.at,58)
  }
  function above(r) {
    const d = r.data
    d.at = choose(r)
    Object.assign(d,{k:1,shots:0,blind:0})
    r.man.mark = 0
    r.man.high = 1
    r.man.aboard = () => { if (r.man.on && r.data.at >= 0) pin(r) }
    pin(r)
    // Mirrors from the first step on, never where he is.
    const free = perches.map((_,k) => k).filter(k => k !== d.at && Math.hypot(perches[k].x-r.at().position.x,perches[k].z-r.at().position.z) > 14 && Math.abs(perches[k].z-perches[d.at].z) > 9 && Math.abs(perches[k].z-r.at().position.z) < 110)
    for (const n of [0,1]) hang(n,r.boss.step > n && free.length ? free.splice(Math.floor(Math.random()*free.length),1)[0] : -1)
    r.turn('rise')
    says(r,r.away(r.at().position))
  }
  function high(r, dt) {
    const {man, data:d} = r
    if (r.opened && r.mode !== 'bolt') { man.mark = 0; r.turn('bolt') }
    if (r.mode === 'rise') { d.k = Math.max(0,1-r.t/RISE); man.aim = d.k < .4; r.face(r.toward(r.at().position),9,dt); if (d.k <= 0 && r.t > 1.5) r.turn('aim') }
    else if (r.mode === 'aim') { if (lay(r,dt,AIM)) { d.shots++; r.turn('bolt') } else if (d.blind > LOST) r.turn('leave') }
    else if (r.mode === 'bolt') { man.aim = r.t < .3; r.face(r.toward(r.at().position),3,dt); if (r.t > BOLT) r.turn(d.shots >= SHOTS ? 'leave' : 'aim') }
    else { man.aim = false; man.mark = 0; d.k = Math.min(1,r.t/RISE); if (r.t > 1.9) above(r) }
  }
  // ---- in the street ------------------------------------------------------
  function next(r) {
    const q = r.at().position, p = r.man.march.position
    const at = covers.map(([x,z]) => { const l = Math.hypot(x-q.x,z-q.z) || 1; return r.env.ground.settle(x+(x-q.x)/l*1.6,z+(z-q.z)/l*1.6) ?? [x,z] })
    // He does not run past whom he is after.
    const list = at.map(([x,z]) => ({d:Math.hypot(x-q.x,z-q.z),seen:(x-p.x)*(q.x-p.x)+(z-p.z)*(q.z-p.z) < 40}))
    const d = r.data, k = d.at = pick(list,d.at,30)
    Object.assign(d,{shots:0,blind:0})
    r.man.mark = 0
    r.man.aim = false
    r.turn('run')
    r.go(at[k][0]+.5,at[k][1]+.5,true)
  }
  function low(r, dt) {
    const {man, data:d} = r, c = r.at()
    if (r.opened && r.mode !== 'bolt') { man.mark = 0; r.stop(); r.turn('bolt') }
    if (r.mode === 'run') {
      r.face(man.way ? Math.atan2(man.march.position.x-man.way[0],man.march.position.z-man.way[1]) : r.toward(c.position),9,dt)
      if (!man.way || r.t > 7) { r.stop(); says(r,r.away(c.position)); r.turn('aim') }
    } else if (r.mode === 'aim') {
      if (lay(r,dt,AIMS)) { d.shots++; r.turn('bolt') } else if (d.blind > LOST-1.5) next(r)
    } else { man.aim = r.t < .3; r.face(r.toward(c.position),1.6,dt); if (r.t > BOLT) { if (d.shots > SHOTS) next(r); else r.turn('aim') } }
    // Come right up to he does not stay there.
    d.near = r.away(c.position) < CLOSE && r.mode !== 'run' ? (d.near ?? 0)+dt : 0
    if (d.near > 2.2) { d.near = 0; r.smoke(); next(r) }
  }
  const down = r => { r.man.aboard = null; r.man.high = 0; for (const n of [0,1]) hang(n,-1) }
  return {id:'vac',name:'Vạc',about:'Đồng đội cũ, giờ bắn thuê cho Hoàn Cầu',gun:'kar',hold:'rifle',worth:2,first,yaw,exit,grave,skill:2,
    parts:[
      {whole:1200,steps:4,hint:['Vạc luôn đọc đúng cự ly','Đếm nhà theo số mét ông ấy đọc. Ánh khác chỉ là gương'],
        begin(r) { r.data = {at:-1}; above(r) },step:high,
        turned(r) { r.man.aim = false; r.man.mark = 0; r.turn('leave') }},
      {whole:1200,steps:4,hint:['Từ phía trước rất khó trúng Vạc','Áp sát hoặc vòng sang bên lúc ông ấy lên đạn'],
        begin(r) { down(r); r.man.high = 1; r.data = {at:-1}
          // Down from the balcony, some way up the street.
          const p = covers.map(([x,z]) => ({x,z,d:Math.abs(Math.hypot(x-r.at().position.x,z-r.at().position.z)-34)})).sort((p,q) => p.d-q.d)[0], s = r.env.ground.settle(p.x,p.z-1.6)
          if (s) { r.man.march.position.set(s[0]+.5,(r.env.ground.height?.(s[0]+.5,s[1]+.5) ?? y)+.1,s[1]+.5); r.man.march.velocity.set(0,0,0) }
          next(r) },step:low,
        turned(r) { r.smoke(); next(r) }}],
    aimAt:() => null,
    mail(r, part, way) {
      if (r.boss.phase === 1) return r.mode === 'bolt' || r.opened ? 1 : r.data.k > .6 ? 0 : SET
      if (r.opened || r.mode === 'run') return 1
      const near = r.away(r.at().position) < NEAR, side = behind(r.man.yaw,way) > ASIDE
      return near || side ? r.mode === 'bolt' ? 1 : .7 : FRONT
    },
    struck(r, from, to) { for (const m of mirrors) if (m.on) { const p = place(m.at); p.y += 1.35; if (passes(from,to,p) < .7) { hang(mirrors.indexOf(m),-1); r.env.loud?.('crash',a.copy(p).clone(),60) } } },
    // As he bows out, and on every machine: the glints.
    show(r, dt) { for (const [n,m] of mirrors.entries()) if (m.on) hang(n,m.at); glint(dt) },
    off(r) { down(r); r.man.mark = r.man.change = 0 },
    pack:() => mirrors.map(m => m.on ? m.at : -1),
    watch(r, more) { if (Array.isArray(more)) for (const n of [0,1]) hang(n,Number.isInteger(more[n]) && perches[more[n]] ? more[n] : -1) }}
}
