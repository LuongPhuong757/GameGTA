// Marksmen, each with one perch of his own for the whole fight: he fires once,
// draws back out of sight and comes up again at the same place. Which perches
// they have the dice of the run say. Before
// he fires there is his red line (../foes.js), and a glint of his scope for
// whoever looks his way; to be had he is only while he is up. How badly he is
// hurt goes with him, and who has fallen is on record (`broken`), so that a
// squad that falls does not meet him again.
//
// A perch: {x, z, high, yaw, hide: [x, y, z], hint}, see castle.js.
import * as T from 'three'
import {seeded} from './director.js'
import {perches as fits} from '../few.js'
import {strength} from '../../squad/crew.js'

// Seconds: coming up and drawing back; how long he stays up once he has
// fired, and once he is hit; how long he is down. And from how far he comes
// up for someone: till then he is not there to be drawn at all.
const RISE = .7, STAYS = .95, HIT = .4, WAY = [2.4,4.2], FAR = 128
// No more than so many are up at a time, and fewer while others are out for
// the squad (../few.js); the rest wait till one of them draws back.
export const ATONCE = 4
// How long no one has had him till someone says where he is.
const HELP = 24
const nobody = {includes:() => true}

// Whose perch is which: `men` different ones of `count`, by the dice.
export function posts(count, men, roll) {
  const all = Array.from({length:count},(_,k) => k)
  for (let k = count-1; k > 0; k--) { const j = Math.min(k,Math.floor(roll()*(k+1))); [all[k],all[j]] = [all[j],all[k]] }
  return all.slice(0,men)
}

export function createSnipers({foes, crew, tell = () => {}, say = () => {}}) {
  let all = [], perches = [], roll = Math.random, skill = 1, name = '', broken = {}, quiet = 0, on = () => {}
  const up = () => crew.up().map(c => ({x:c.position.x,z:c.position.z}))
  // How far the nearest of the squad is from his perch.
  const reach = h => up().reduce((d,q) => Math.min(d,Math.hypot(perches[h.at].x-q.x,perches[h.at].z-q.z)),Infinity)
  const own = h => !!h.man && h.man.on && !h.man.dead && h.man.gen === h.gen
  const key = h => 'tia-'+name+'-'+h.n

  // `men` of them about `o.perches`, by the dice of this run.
  function begin(o, now, done = () => {}) {
    end()
    foes.perched = () => all.some(h => !h.dead && reach(h) < FAR)
    ;({name,perches} = o)
    skill = o.skill ?? 1
    broken = now.broken
    on = done
    quiet = 0
    roll = seeded(now.run.seed*3+name.length*977+name.charCodeAt(0))
    all = posts(perches.length,o.men,roll).map((at,n) => ({n,at,man:null,gen:-1,state:'away',t:0,wait:(o.after ?? 1)+n*1.8,left:null,mag:0,k:1,dead:!!broken['tia-'+name+'-'+n]}))
  }
  function end() {
    for (const h of all) if (own(h)) { h.man.aboard = null; foes.dismiss(h.man) }
    all = []
    foes.perched = null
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
    const p = perches[h.at]
    if (reach(h) > FAR || all.filter(o => !o.dead && o.state !== 'away').length >= Math.min(ATONCE,fits(foes,strength(crew)))) { h.t = 0; h.wait = .5; return }
    const man = foes.enlist({x:p.x,z:p.z},skill,{high:p.high,home:{id:'tia',x:p.x,z:p.z,r:2,yaw:p.yaw,down:nobody,killed:() => killed(h)},post:0,fresh:0})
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
        else if (!man.seen && reach(h) > FAR+15) Object.assign(h,{state:'leave',t:0})
      } else {
        h.k = Math.min(1,Math.max(0,h.t/RISE))
        if (h.t > 0) man.calm = true
        if (h.k >= 1) { man.aboard = null; foes.dismiss(man); Object.assign(h,{state:'away',t:0,man:null,wait:WAY[0]+(WAY[1]-WAY[0])*roll()}) }
      }
    }
    quiet += dt
    if (quiet > HELP) {
      const h = near ?? all.filter(h => !h.dead).sort((a,b) => reach(a)-reach(b))[0]
      if (h) { quiet = 0; tell(perches[h.at].hint) }
    }
  }
  return {begin,end,step,get name() { return name },get list() { return all },get left() { return all.filter(h => !h.dead).length },
    // The squad has fallen: whoever was up is gone from there.
    reset() { for (const h of all) if (!h.dead) { if (own(h)) { h.man.aboard = null; foes.dismiss(h.man) } Object.assign(h,{state:'away',t:0,wait:2+h.n*1.8,man:null,k:1,left:null}) } }}
}

// The glint of a marksman's scope: a small star where his rifle is, brighter
// the nearer he comes to his shot. On every machine, for all who are up.
export function createGlints(ctx, foes, most = 7) {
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
