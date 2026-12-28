// Marksmen who do not wait to be found: each has several perches, fires once
// from one of them, draws back out of sight and comes up at another. Before
// he fires there is his red line (../foes.js), and a glint of his scope for
// whoever looks his way; to be had he is only while he is up. How badly he is
// hurt goes with him, and who has fallen is on record (`broken`), so that a
// squad that falls does not meet him again.
//
// A perch: {x, z, high, yaw, hide: [x, y, z], hint}, see castle.js.
import * as T from 'three'
import {seeded} from './director.js'

// Seconds: coming up and drawing back; how long he stays up once he has
// fired, and once he is hit; till he is at the next place; how long he waits
// for someone to show himself. And from how near to how far he picks one.
const RISE = .7, STAYS = .95, HIT = .4, WAY = [2.4,4.2], IDLE = 15, NEAR = 16, FAR = 118
// How long no one has had him till someone says where he is.
const HELP = 24
const nobody = {includes:() => true}

// Which perch is next: another than the last, not one that is `taken`, and
// one from which he may reach someone of the `squad`, [{x, z}].
export function another(perches, was, taken, squad, roll) {
  const off = p => squad.reduce((d,q) => Math.min(d,Math.hypot(p.x-q.x,p.z-q.z)),Infinity)
  const all = perches.map((p,k) => ({k,d:off(p)})).filter(o => o.k !== was && !taken.includes(o.k)), good = all.filter(o => o.d > NEAR && o.d < FAR)
  if (good.length) return good[Math.min(good.length-1,Math.floor(roll*good.length))].k
  return all.sort((a,b) => Math.abs(a.d-60)-Math.abs(b.d-60))[0]?.k ?? was
}

export function createSnipers({foes, crew, tell = () => {}, say = () => {}}) {
  let all = [], perches = [], roll = Math.random, skill = 1, name = '', broken = {}, quiet = 0, on = () => {}
  const up = () => crew.up().map(c => ({x:c.position.x,z:c.position.z}))
  const own = h => !!h.man && h.man.on && !h.man.dead && h.man.gen === h.gen
  const key = h => 'tia-'+name+'-'+h.n

  // `men` of them about `o.perches`, by the dice of this run.
  function begin(o, now, done = () => {}) {
    end()
    ;({name,perches} = o)
    skill = o.skill ?? 1
    broken = now.broken
    on = done
    quiet = 0
    roll = seeded(now.run.seed*3+name.length*977+name.charCodeAt(0))
    all = Array.from({length:o.men},(_,n) => ({n,at:-1,man:null,gen:-1,state:'away',t:0,wait:(o.after ?? 1)+n*1.8,left:null,mag:0,k:1,dead:!!broken['tia-'+name+'-'+n]}))
  }
  function end() {
    for (const h of all) if (own(h)) { h.man.aboard = null; foes.dismiss(h.man) }
    all = []
  }
  function killed(h) {
    h.dead = true
    // From here on he falls as others do.
    h.man.aboard = null
    broken[key(h)] = 1
    quiet = 0
    on(all.filter(o => !o.dead).length)
  }
  // Where he is, `k` of the way out of sight.
  function pin(h) {
    const p = perches[h.at], {march} = h.man, k = h.k*h.k*(3-2*h.k)
    march.position.set(p.x+p.hide[0]*k,-19.2+p.high+p.hide[1]*k,p.z+p.hide[2]*k)
    march.velocity.set(0,0,0)
    march.runSpeed = 0
    Object.assign(march.action,{mode:'ground',back:false,twist:0,push:0})
    march.yaw = h.man.yaw+Math.PI-.32
    h.man.low = k
  }
  function rise(h) {
    h.at = another(perches,h.at,all.filter(o => o !== h && !o.dead && o.at >= 0).map(o => o.at),up(),roll())
    const p = perches[h.at], man = foes.enlist({x:p.x,z:p.z},skill,{high:p.high,home:{id:'tia',x:p.x,z:p.z,r:2,yaw:p.yaw,down:nobody,killed:() => killed(h)},post:0,fresh:0})
    if (!man) { h.t = 0; h.wait = .6; return }
    Object.assign(h,{man,gen:man.gen,state:'rise',t:0,k:1,mag:man.mag})
    if (h.left !== null) man.hp = h.left
    h.left = man.hp
    man.calm = true
    man.aboard = () => { if (h.man === man) pin(h) }
    pin(h)
  }
  function step(dt) {
    let near = null
    for (const h of all) {
      if (h.dead) continue
      h.t += dt
      if (h.state === 'away') { if (h.t >= h.wait) rise(h); continue }
      // Taken off the field meanwhile (a new start): he comes again.
      if (!own(h)) { Object.assign(h,{state:'away',t:0,wait:1.5,man:null}); continue }
      const {man} = h
      if (man.hp < h.left) { h.left = man.hp; if (h.state !== 'leave') Object.assign(h,{state:'leave',t:-HIT}) }
      if (h.state === 'rise') {
        h.k = Math.max(0,1-h.t/RISE)
        if (h.k <= 0) { h.state = 'up'; h.t = 0; man.calm = false }
      } else if (h.state === 'up') {
        near ??= h
        if (man.mag < h.mag) Object.assign(h,{state:'leave',t:-STAYS})
        else if (h.t > IDLE && !man.seen) Object.assign(h,{state:'leave',t:0})
      } else {
        h.k = Math.min(1,Math.max(0,h.t/RISE))
        if (h.t > 0) man.calm = true
        if (h.k >= 1) { man.aboard = null; foes.dismiss(man); Object.assign(h,{state:'away',t:0,man:null,wait:WAY[0]+(WAY[1]-WAY[0])*roll()}) }
      }
    }
    quiet += dt
    if (quiet > HELP && near && near.t > 1.5) { quiet = 0; tell(perches[near.at].hint) }
  }
  return {begin,end,step,get name() { return name },get list() { return all },get left() { return all.filter(h => !h.dead).length },
    // The squad has fallen: whoever was up is gone from there.
    reset() { for (const h of all) if (!h.dead) { if (own(h)) { h.man.aboard = null; foes.dismiss(h.man) } Object.assign(h,{state:'away',t:0,wait:2+h.n*1.8,man:null,k:1,left:null}) } }}
}

// The glint of a marksman's scope: a small star where his rifle is, brighter
// the nearer he comes to his shot. On every machine, for all who are up.
export function createGlints(ctx, foes, most = 4) {
  const glow = ctx.beam ?? (m => Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const stars = Array.from({length:most},() => {
    const uniforms = {power:{value:0},size:{value:1}}
    const mesh = new T.Mesh(new T.PlaneGeometry(2,2),glow(new T.ShaderMaterial({name:'Scope glint',uniforms,
      vertexShader:'uniform float size; varying vec2 at_; void main(){ at_=position.xy; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.); v.xy+=position.xy*size; v.z+=.4; gl_Position=projectionMatrix*v; }',
      fragmentShader:'uniform float power; varying vec2 at_; void main(){ vec2 a=abs(at_); float r=length(at_),s=max(0.,1.-r); float cross_=(1.-smoothstep(0.,.10,min(a.x,a.y)))*s*s; float a_=power*(pow(s,6.)*2.+cross_); gl_FragColor=vec4(vec3(1.5,1.35,1.05)*a_,a_); }'})))
    mesh.name = 'Scope glint'
    mesh.visible = mesh.frustumCulled = false
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return mesh
  })
  let clock = 0
  const at = new T.Vector3(), way = new T.Vector3()
  return dt => {
    clock += dt
    let n = 0
    const eye = ctx.camera.position
    for (const man of foes.men) {
      if (!man.on || man.dead || !man.high || man.calm || n === stars.length) continue
      const star = stars[n], {matrixWorld} = man.figure.gun
      at.set(0,.12,.12).applyMatrix4(matrixWorld)
      way.set(0,0,1).transformDirection(matrixWorld)
      const d = at.distanceTo(eye), facing = way.dot(eye.clone().sub(at))/Math.max(1,d)
      // Only towards where he looks, and it comes and goes as he moves it.
      const power = T.MathUtils.smoothstep(facing,.8,.97)*(.25+.75*man.mark+.45*Math.max(0,Math.sin(clock*2.3+man.name)))
      if (power < .05 || d < 12) continue
      n++
      star.position.copy(at)
      star.material.uniforms.power.value = power
      star.material.uniforms.size.value = .16+d*.011
      star.visible = true
    }
    while (n < stars.length) stars[n++].visible = false
  }
}
