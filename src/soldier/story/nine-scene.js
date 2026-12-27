// What ties the headquarters of chapter 9 to the bases round it. All that
// has fallen is in the story's own record (`now.broken`, by the names of the
// bases), so it is kept when the squad falls, sent to the others, and handed
// to whoever takes the story on; the posts are made to agree with it here.
//   fuel      no tank (nine.js, `unless`)
//   radar     no marksmen on the towers
//   barracks  no one comes to help
//   power     no lights, and the gates unlocked
import * as T from 'three'
import {begin,over} from '../tasks.js'
import {stations} from '../posts.js'
import {shape} from './props.js'
import {forceFor} from './director.js'
import {BREAKS,FLOOR,OUTPOSTS} from './headquarters.js'

// Who comes from the barracks once the first team at the headquarters is
// down or its gate is open; from how near that counts; and how far off the
// squad must be for a base that is done with to be given up by its guards.
export const RELIEF = {waves:2,size:6,shooters:3,skill:1.1,shields:1}
const ABOUT = 150, LEFT = 145
// The tanks go up one after another, so many seconds after the first.
const CHAIN = [[.35,-3],[.8,3.2],[1.5,0]]

export function scene({ctx, camps, battle, foes, crew, wrecks, tanks = null}) {
  const main = camps.list.find(c => c.id === 'h'), posts = stations(camps.site(main)), at = new T.Vector3()
  const base = id => camps.list.find(c => c.id === id), depot = BREAKS.find(b => b.id === 'depot')
  const dish = antenna(ctx), glow = ctx.beacon?.value.w ?? 0
  let blown = null, light = 1, lit = -1, first = true
  // Whether what a base is there for is done with, though its guards may live.
  const done = (c, broken) => c.owner === 'mine' || (c.id === 'fuel' ? !!broken.depot : c.id !== 'barracks' && over(camps.site(c),c))
  const give = c => Object.assign(c,{owner:'mine',men:0,guards:0,teams:0,team:-1,few:0,share:1,alert:false,bare:true,held:false,card:null,chief:-1})

  function rule(now) {
    const {broken} = now
    for (const {id} of OUTPOSTS) {
      const c = base(id)
      if (!broken[id] && done(c,broken)) broken[id] = 1
      if (broken[id] && c.owner === 'foe' && crew.off(c.x,c.z) > LEFT) give(c)
    }
    if (broken.power) broken.side = broken.inner = 1
    // Without a tank (../tank.js) there is none to be waited for.
    if (!tanks) broken.tank9 = 1
    // Once it is taken nothing in there is locked.
    if (main.owner !== 'foe') { broken.inner = 1; return }
    const site = camps.site(main)
    // The first thing to do there is to get in.
    if (main.step === 0 && (broken.inner || broken.side || broken.south)) begin(site,main,1)
    if (main.step > 0 && !broken.side && !broken.south) broken.inner = 1
    if (broken.radar) {
      const gone = posts.flatMap(([,,high],k) => high && !main.down.includes(k) && !foes.men.some(m => m.on && !m.dead && m.home === main && m.post === k) ? [k] : [])
      if (gone.length) { main.down.push(...gone); main.guards = posts.length-main.down.length }
    }
    // Those from the barracks come once, till they are beaten.
    // That they have been called is in the record too, for who takes over.
    if (broken.called && battle.state === 'calm') { delete broken.called; broken.relief = 1 }
    if (!broken.called && !broken.barracks && !broken.relief && battle.state === 'calm' && (main.teams < main.all || main.step > 0 && !broken.power) && crew.off(main.x,main.z) < ABOUT) {
      broken.called = 1
      main.rushed = true
      battle.call(forceFor(RELIEF,crew.list.length,now.tries),'barracks')
      battle.heard('rush',main)
    }
  }
  function show(dt, {broken}) {
    // The lamps falter, then are out.
    light = broken.power ? first ? 0 : Math.max(0,light-dt/1.6) : 1
    const v = light === 1 || light === 0 ? light : light*(Math.sin(light*61) > -.2 ? 1 : .15)
    if (v !== lit) { lit = v; for (const id of ['h','power']) camps.light(id,v); if (ctx.beacon) ctx.beacon.value.w = glow*v }
    main.dark = !!broken.power
    dish.step(dt,!broken.radar)
    first = false
  }
  return {dish,
    step(dt, now) {
      rule(now)
      if (now.broken.depot && blown === null) { blown = first ? 99 : 0 } else if (!now.broken.depot) blown = null
      if (blown !== null && blown < 9) for (const [t,x] of CHAIN) if (blown < t && blown+dt >= t) wrecks.burst(at.set(depot.x+x,FLOOR+1.4,depot.z),1.6,0)
      if (blown !== null) blown += dt
      show(dt,now)
    },
    // Another machine runs it: here it is only seen.
    watch(dt, told, now) { blown = now.broken.depot ? 99 : null; show(dt,now) },
    // Those on their way when the squad fell are to be called anew.
    reset(now) { delete now?.broken.called; blown = null; first = true; lit = -1 }}
}

// The radar's own: it turns on the roof of the container in the middle of
// its base till the machines are shot.
const DISH = [[0,.35,0,.9,.7,.9,0],[0,1.4,0,.3,1.6,.3,2],[0,2.7,0,4.4,.16,.16,2],...Array.from({length:9},(_,k) => [-2+k*.5,2.7,.12+.05*(k-4)**2,.42,1.5-.05*(k-4)**2,.07,k%2 ? 2 : 0]),[0,3.1,.9,.12,.12,1.4,2],[0,3.1,1.6,.34,.34,.3,1],[0,3.6,.1,.2,.2,.2,3]]
function antenna(ctx) {
  const {x,z} = OUTPOSTS.find(s => s.id === 'radar'), lamp = {value:1}
  const mesh = new T.Mesh(shape(DISH),new T.ShaderMaterial({name:'Radar dish',uniforms:{night:ctx.u.night,sun:ctx.u.sun,lamp},
    vertexShader:'attribute float part; varying vec3 n_; varying float part_; void main(){ part_=part; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night,lamp; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){ vec3 n=normalize(n_);
  if(part_>2.5){ gl_FragColor=vec4(mix(vec3(.05,.01,.01),vec3(1.9,.15,.1),lamp),1.); return; }
  vec3 base=part_<.5?vec3(.16,.18,.13):part_<1.5?vec3(.62,.40,.05):vec3(.33,.36,.33);
  gl_FragColor=vec4(base*(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.62,night),1.); }`}))
  mesh.name = 'Radar dish'
  mesh.position.set(x,FLOOR+2.59,z-17)
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  let pace = 1, clock = 0
  return {mesh,step(dt, on) {
    clock += dt
    pace += ((on ? 1 : 0)-pace)*(1-Math.exp(-1.4*dt))
    mesh.rotation.y += pace*1.1*dt
    mesh.rotation.z = (1-pace)*.16
    lamp.value = on ? .5+.5*Math.sin(clock*4) : 0
  }}
}
