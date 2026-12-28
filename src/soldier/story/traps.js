// What the enemy has laid on the way: wires from post to post, shin high,
// and mines. Whoever walks into one sets it off; he may as well go round it,
// jump a wire, shoot the charge from afar, or crouch by the charge till it
// has been disarmed. Where they are the dice say, the same all through a
// chapter; the one machine that runs the story minds them, and what is gone
// is on record with the rest (`now.broken`), so that all see the same.
//
// `zones`: [{name, n, from: [x, z, r], spots: [{kind, x, z, y, yaw, w, side}]}]
// as in castle.js; those of a zone are there while `on(zone, now)`.
import * as T from 'three'
import {seeded} from './director.js'
import {shape} from './props.js'

// How near a mine is too near, how high over the ground a foot is past it;
// from where, and for how long, it is disarmed; what it does; how near a
// round has to pass its charge.
const STEP = .72, OVER = .42, REACH = 1.75, WORK = 1.5, SIZE = .5, CHARGE = .3
const WARN = 8

export const idOf = (zone, k) => 'bay-'+zone.name+'-'+k
// Which of a zone's places have one in this run.
export function laid(zone, seed) {
  const roll = seeded(seed+zone.name.length*7717+zone.name.charCodeAt(0)*131), left = zone.spots.map((_,k) => k)
  while (left.length > zone.n) left.splice(Math.floor(roll()*left.length),1)
  return left.map(k => ({id:idOf(zone,k),zone,...zone.spots[k]}))
}
// Where its charge is; a wire's hangs on one of its posts.
export const charge = t => t.kind === 'mine' ? {x:t.x,y:t.y+.08,z:t.z} : {x:t.x+Math.cos(t.yaw)*t.side*t.w/2,y:t.y+.24,z:t.z-Math.sin(t.yaw)*t.side*t.w/2}
// Whether one who was at `was` and is at `p` now, {x, y, z}, sets it off.
export function trips(t, p, was = p) {
  if (Math.abs(p.y-t.y) > 1.6 || p.y-t.y > OVER) return false
  if (t.kind === 'mine') return Math.hypot(p.x-t.x,p.z-t.z) < STEP
  const c = Math.cos(t.yaw), s = Math.sin(t.yaw), local = q => [(q.x-t.x)*c-(q.z-t.z)*s,(q.x-t.x)*s+(q.z-t.z)*c], [u,v] = local(p), [,w] = local(was)
  return Math.abs(u) < t.w/2 && (Math.abs(v) < .16 || v*w < 0 && Math.abs(v-w) < 3)
}
// How near the round from `a` to `b` passes the point `p`.
export function passes(a, b, p) {
  const x = b.x-a.x, y = b.y-a.y, z = b.z-a.z, l = x*x+y*y+z*z, t = l ? Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/l)) : 0
  return [Math.hypot(a.x+x*t-p.x,a.y+y*t-p.y,a.z+z*t-p.z),Math.sqrt(l)*t]
}

// 0 dark, 1 the enemy's yellow, 2 the wire, 3 the lamp.
const parts = t => t.kind === 'mine' ? [[0,.035,0,.42,.07,.42,0],[0,.08,0,.30,.04,.30,1],[0,.11,0,.09,.04,.09,3],[.16,.09,.16,.05,.05,.05,0],[-.16,.09,-.16,.05,.05,.05,0]]
  : [[-t.w/2,.2,0,.05,.4,.05,0],[t.w/2,.2,0,.05,.4,.05,0],[0,.27,0,t.w,.016,.016,2],[t.side*t.w/2,.24,0,.2,.16,.13,1],[t.side*t.w/2,.36,0,.05,.05,.05,3]]

export function createTraps(ctx, {zones, crew, marks, wrecks, battle, say, on = () => true}) {
  const pulse = {value:0}, eye = ctx.camera.position, all = []
  const paint = new T.ShaderMaterial({name:'Trap',uniforms:{night:ctx.u.night,sun:ctx.u.sun,pulse},
    vertexShader:'attribute float part; varying vec3 n_; varying float part_; void main(){ part_=part; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night,pulse; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){ vec3 n=normalize(n_);
  if(part_>2.5){ gl_FragColor=vec4(mix(vec3(.45,.03,.02),vec3(1.7,.16,.08),pulse),1.); return; }
  vec3 base=part_<.5?vec3(.07,.075,.08):part_<1.5?vec3(.60,.42,.06):vec3(.78,.80,.80);
  float light=.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.55,night),1.); }`})
  let seed = null, clock = 0, told = 0, rest = 0, now = null, lead = false
  const was = new Map(), spot = new T.Vector3()
  function lay(run) {
    for (const t of all.splice(0)) { ctx.scene.remove(t.mesh); t.mesh.geometry.dispose() }
    seed = run.seed
    for (const zone of zones) for (const t of laid(zone,run.seed)) {
      const mesh = new T.Mesh(shape(parts(t)),paint)
      mesh.name = 'Trap'
      mesh.position.set(t.x,t.y,t.z)
      mesh.rotation.y = t.yaw
      mesh.visible = false
      mesh.userData.dynamic = true
      ctx.scene.add(mesh)
      all.push({...t,mesh,work:0,at:charge(t)})
    }
  }
  const live = t => !now.broken[t.id] && on(t.zone,now)
  const tell = (head, line, cue, time = 2.4) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }
  function blow(t) {
    now.broken[t.id] = 1
    wrecks.burst(spot.set(t.at.x,t.at.y+.2,t.at.z),SIZE,0)
  }
  // A round of anyone's, on the machine that minds them.
  function round(a, b) {
    if (!lead || !now) return
    for (const t of all) if (live(t)) { const [d,far] = passes(a,b,t.at); if (d < CHARGE+far*.0025) blow(t) }
  }
  for (const name of ['shot','trace']) { const own = marks[name]; marks[name] = (a, b) => { own(a,b); round(a,b) } }
  return {all,round,live,
    step(dt, state, runs) {
      now = state; lead = runs
      if (now.run && now.run.seed !== seed) lay(now.run)
      clock += dt
      pulse.value = Math.sin(clock*6) > .2 ? 1 : .1
      let near = false
      for (const t of all) {
        t.mesh.visible = live(t) && Math.hypot(t.x-eye.x,t.z-eye.z) < 130
        if (!t.mesh.visible && !lead || !live(t)) continue
        const me = crew.list.find(c => c.me)?.position ?? eye
        if (Math.hypot(t.x-me.x,t.z-me.z) < WARN && Math.abs(me.y-t.y) < 2) near = true
        if (!lead) continue
        let work = 0
        for (const c of crew.list) {
          if (c.down || c.away || c.car) continue
          const p = c.position
          if (trips(t,p,was.get(c.id) ?? p)) { blow(t); break }
          if (c.low?.stance && Math.hypot(p.x-t.at.x,p.z-t.at.z) < REACH && Math.abs(p.y-t.y) < 1.2) work++
        }
        if (now.broken[t.id]) continue
        t.work = work ? t.work+dt*work : Math.max(0,t.work-dt)
        if (t.work >= WORK) { now.broken[t.id] = 2; tell('Đã gỡ bẫy','','snap',1.6) }
      }
      // The first few times someone comes near one he is told what to do.
      rest -= dt
      if (near && told < 3 && rest < 0) { told++; rest = 14; battle.news = {head:'Có bẫy ngay gần bạn',line:'Vòng qua, bắn nổ hộp vàng, hoặc ngồi cạnh nó để gỡ',time:3.6} }
      for (const c of crew.list) { const {x,y,z} = c.position; was.set(c.id,{x,y,z}) }
    },
    reset() { was.clear(); for (const t of all) t.work = 0 }}
}
