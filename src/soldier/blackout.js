// A night with the power cut. The city's windows, signs and street lamps
// are out (ctx.u.mains, render/); the enemy goes about with torches, and
// sees little but what they fall on (hunt.js, veiled). One of his posts has
// a supply of its own. All of it follows from what the story has on record
// (`now.facts`, `now.broken`, the beat's own clock), which every machine has,
// so nothing else is sent but whose torch is on (squad/mates.js).
//
// What gives a man away in the dark: his own torch (torch.js, key L), the
// flash of his rifle for a moment, a floodlight, a flare in the sky.
//
// A chapter's `power`:
//   post            the post with floodlights of its own
//   from            the city goes out as this line of the first beat is told
//   again           once this is on record it goes out anew
//   lamps           [{id, x, z}] floodlights on masts, to be shot out: then
//                   `id` is on record as broken
//   candles         {when: {fact: value}, at: [[x, z], ...]}: what people
//                   put on their steps, to show a way
// The fact `grid` lights the city ('lit'), one quarter after another
// (render/quarter.js), or puts the post in the dark too ('dark'). A beat with
// `flares`: so many seconds from one flare over the squad to the next.
//   cut, back       what is on record once the post's supply is cut, and once
//                   it is restored, where that is not settled by `grid`
//   city            (now) => whether the city has power, asked instead of all that
//   yard            how bright the post's lamps are while the city is lit too
import * as T from 'three'
import {quarter} from '../render/quarter.js'
import {STREET,out,within} from './posts.js'
import {shape} from './story/props.js'
import {createTorch} from './torch.js'

// How far round its fence a lit post lights the street; how long a beam is
// drawn, and how high it is held.
export const SPILL = 9, SHAFT = 17, HELD = 1.3
// How far about a floodlight and a flare all is as by day; how long a flare
// burns, and the first of them waits; how long a shot shows who fired it.
export const FLOOD = 13, FLARE = {wide:34,burns:6.5,first:4}, FLASH = .9
const LAMPS = 3, MOST = 28, HIGH = 3.45, MAST = 4.4, RISE = 13, FALL = 1.8

// Whether the city, and the post, have power, as the story stands.
export const powered = (spec, now) => ({city:spec.city ? !!spec.city(now) : now.said < (spec.from ?? 0) && now.at < 1 || now.facts?.grid === 'lit' && !now.broken[spec.again],post:spec.cut ? !now.broken[spec.cut] || !!now.broken[spec.back] : now.facts?.grid !== 'dark'})
// The flare of a beat with `flares` at that moment: {n, t}, which it is and
// for how long it has burnt; or null.
export function flareAt(every, clock) {
  const t = clock-FLARE.first, n = Math.floor(t/every)
  return every && t >= 0 && t-n*every < FLARE.burns ? {n,t:t-n*every} : null
}
// How near the round from `a` to `b` came to `p`.
export function passes(a, b, p) {
  const x = b.x-a.x, y = b.y-a.y, z = b.z-a.z, k = Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z || 1)))
  return Math.hypot(a.x+x*k-p.x,a.y+y*k-p.y,a.z+z*k-p.z)
}

const quad = () => new T.PlaneGeometry(2,2)
const MASTS = [[0,.08,0,1.2,.16,1.2,0],[0,MAST/2,0,.12,MAST,.12,2],[0,MAST,0,1.3,.1,.1,0],...[-.42,.42].map(x => [x,MAST+.2,0,.6,.42,.3,0])]

/* `light(id, share)`: how bright a post's lamps are; `tell(head, line)`;
   `loud(name, at, reach)`: a sound from somewhere; `fired`, `marks`: the
   rounds of the player here and of the others (index.js). */
export function createBlackout(ctx, spec, {sites, foes, geo, crew, lens = null, marks = null, fired = null, say, light = () => {}, tell = () => {}, loud = () => {}}) {
  const site = sites.find(s => s.id === spec.post), mains = ctx.u.mains ??= {value:1}, own = ctx.lamps ??= []
  const state = {city:1,post:1,on:null,clock:0,turn:0,flare:null}
  const at = new T.Vector3(), to = new T.Vector3(), way = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), m = new T.Matrix4(), ahead = new T.Vector3(0,0,-1)
  const floor = STREET+(site?.y ?? 0), self = crew?.self ?? null, torch = self ? createTorch(self,say) : null, seen = new Map()
  const lamp = (radius, c) => { const l = {p:new T.Vector3(0,-9000,0),radius,c:new T.Color(...c),intensity:0,rank:0}; own.push(l); return l }
  const floods = (site?.lamps ?? []).map(([x,z]) => { const q = out(site,x,z+.3), l = lamp(15,[1,.90,.70]); l.home = new T.Vector3(q.x,floor+HIGH,q.z); return l })
  const near = Array.from({length:LAMPS},() => lamp(5.2,[.86,.93,1]))
  // His own torch, near and far; the others'; what eyes used to the dark make out.
  const mine = [lamp(6.5,[1,.95,.84]),lamp(11,[1,.95,.84])], theirs = Array.from({length:3},() => lamp(8,[1,.95,.84])), eyes = lamp(22,[.62,.76,1]), burning = lamp(58,[1,.90,.76])
  const masts = (spec.lamps ?? []).map(o => { const l = lamp(16,[1,.95,.82]); l.home = new T.Vector3(o.x,(o.y ?? STREET)+MAST+.2,o.z); return {...o,l,on:null} })
  const candles = (spec.candles?.at ?? []).map(([x,z,y]) => { const l = lamp(6.2,[1,.66,.30]); l.home = new T.Vector3(x,(y ?? STREET)+.34,z); return l })
  const put = (l, p, power) => { if (power > .01) l.p.copy(p); else l.p.set(0,-9000,0); l.intensity = power }

  // The beams: a cone from the hand, faint, bright at its foot; and a glare
  // at each, and at every other lamp, that is seen from afar: its size, its
  // strength and, from 1 down to 0, how warm it is are the scale of its place.
  const glow = o => ctx.beam ? ctx.beam(o) : Object.assign(o,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const cone = new T.ConeGeometry(1,1,20,8,true).translate(0,-.5,0).rotateX(Math.PI/2)
  const beams = new T.InstancedMesh(cone,glow(new T.ShaderMaterial({name:'Torch beam',side:T.DoubleSide,
    vertexShader:`varying float far_,rim_; varying vec3 w_;
void main(){ far_=-position.z; mat4 o=modelMatrix*instanceMatrix; vec4 w=o*vec4(position,1.); w_=w.xyz;
  vec3 axis=normalize(o[2].xyz),n=normalize(mat3(o)*vec3(normal.xy,0.)),v=normalize(cameraPosition-w.xyz);
  // Thin at the edges, whichever way one looks through it.
  vec3 side=v-axis*dot(v,axis); rim_=abs(dot(n,side/max(.001,length(side))));
  gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying float far_,rim_; varying vec3 w_;
void main(){ float a=.20*pow(max(0.,1.-far_),1.5)*pow(max(0.,rim_),1.7)*smoothstep(.4,2.2,length(cameraPosition-w_)); gl_FragColor=vec4(vec3(.86,.93,1.)*a,a); }`})),MOST)
  const pools = new T.InstancedMesh(quad().rotateX(-Math.PI/2),glow(new T.ShaderMaterial({name:'Torch pool',polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 at_; void main(){ float r=dot(at_,at_),a=.20*pow(max(0.,1.-r),1.6); gl_FragColor=vec4(vec3(.80,.90,1.)*a,a*.6); }'})),MOST)
  const flares = new T.InstancedMesh(quad(),glow(new T.ShaderMaterial({name:'Glare',
    vertexShader:`varying vec2 at_; varying float power_,warm_; void main(){ at_=position.xy; warm_=1.-instanceMatrix[2].z; vec3 c=instanceMatrix[3].xyz; power_=instanceMatrix[1].y; float d=length(cameraPosition-c),s=instanceMatrix[0].x*(.6+min(1.6,d*.02));
  vec3 v=(cameraPosition-c)/max(.01,d); gl_Position=projectionMatrix*(viewMatrix*vec4(c+v*min(.5,d*.2),1.)+vec4(position.xy*s,0.,0.)); }`,
    fragmentShader:'varying vec2 at_; varying float power_,warm_; void main(){ float r=length(at_),a=power_*(exp(-r*r*26.)+.30*pow(max(0.,1.-r),2.6)); gl_FragColor=vec4(mix(vec3(1.,.93,.80),vec3(1.,.50,.16),warm_)*a,a*.7); }'})),MOST+4+2*floods.length+2*masts.length+3*candles.length)
  for (const o of [beams,pools,flares]) { o.frustumCulled = false; o.userData.dynamic = true; o.count = 0; o.name = o.material.name; ctx.scene.add(o) }
  if (masts.length) {
    const g = shape(MASTS), paint = new T.ShaderMaterial({name:'Lamp mast',uniforms:{night:ctx.u.night ?? {value:1}},
      vertexShader:'attribute float part; varying vec3 n_; varying float part_; void main(){ part_=part; n_=normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
      fragmentShader:'uniform float night; varying vec3 n_; varying float part_; void main(){ gl_FragColor=vec4((part_<.5?vec3(.10,.11,.12):vec3(.33,.35,.37))*(.5+.25*n_.y)*mix(1.2,.5,night),1.); }'})
    for (const o of masts) { const mesh = new T.Mesh(g,paint); mesh.name = 'Lamp mast'; mesh.position.set(o.x,o.y ?? STREET,o.z); mesh.userData.dynamic = true; ctx.scene.add(mesh) }
  }

  // A round of the squad's that came by a lamp's head puts it out. Only the
  // machine that runs the story has it on record; the others are told.
  let record = null
  function hit(a, b) { if (record) for (const o of masts) if (!record[o.id] && passes(a,b,o.l.home) < .75) record[o.id] = 1 }
  fired?.push((b, a) => { if (a) hit(a,b) })
  if (marks?.trace && masts.length) {
    const trace = marks.trace
    marks.trace = (a, b, ...more) => { trace(a,b,...more); if (crew?.list.some(c => !c.me && Math.hypot(c.position.x-a.x,c.position.z-a.z) < 2)) hit(a,b) }
  }

  // One who can be seen for a light of his own.
  const shines = c => !!c.torch || (seen.get(c)?.t ?? 9) < FLASH
  // How dark it is about a place, 0 to 1; asked for wherever someone looks.
  foes.gloom = (x, z) => {
    if (state.flare && Math.hypot(state.flare.x-x,state.flare.z-z) < FLARE.wide) return 0
    for (const o of masts) if (o.on && Math.hypot(o.x-x,o.z-z) < FLOOD) return 0
    if (crew) for (const c of crew.list) if (!c.down && !c.away && Math.hypot(c.position.x-x,c.position.z-z) < 1.5 && shines(c)) return 0
    const dark = 1-quarter(x,z,state.city)
    return site && within(site,x,z,SPILL) ? Math.min(dark,1-state.post) : dark
  }
  function beam(n, long, strong = 1) {
    turn.setFromUnitVectors(ahead,way)
    beams.setMatrixAt(n,m.compose(at,turn,size.set(SHAFT*.20*strong,SHAFT*.20*strong,SHAFT)))
    return long
  }
  function draw() {
    let n = 0, f = 0
    const here = ctx.camera?.position ?? at, all = foes.men.filter(o => o.on && !o.dead && !o.high && !(o.daze > 0) && foes.gloom(o.march.position.x,o.march.position.z) > .5)
    all.sort((p,q) => p.march.position.distanceToSquared(here)-q.march.position.distanceToSquared(here))
    for (const l of [...near,...mine,...theirs]) put(l,at,0)
    for (const man of all.slice(0,MOST-4)) {
      const p = man.march.position, yaw = man.yaw
      way.set(-Math.sin(yaw),-.075,-Math.cos(yaw)).normalize()
      at.set(p.x,p.y+HELD-.4*(man.low ?? 0),p.z).addScaledVector(way,.42)
      // How far it falls: now for one of them, now for another.
      if (man.shaft === undefined || (state.turn+man.name)%7 === 0) man.shaft = geo ? geo.cast(at,to.copy(at).addScaledVector(way,SHAFT),.03,false) : SHAFT
      const long = Math.max(.6,man.shaft)
      beam(n,long)
      // Where it falls on the ground, or on what is in its way.
      const foot = Math.min(long-.3,8.5)
      to.copy(at).addScaledVector(way,foot).setY(p.y+.035)
      pools.setMatrixAt(n,m.compose(to,turn.setFromAxisAngle(size.set(0,1,0),yaw),size.set(1.5+foot*.12,1,Math.min(foot,3.4+foot*.2))))
      flares.setMatrixAt(f++,m.makeScale(.42,.85,1).setPosition(at))
      if (n < LAMPS) put(near[n],to.copy(at).addScaledVector(way,Math.min(long-.5,5)),.8)
      n++
    }
    // The squad's own, warmer than theirs.
    let k = 0
    for (const c of crew?.list ?? []) {
      if (!c.torch || c.down || c.away || c.out) continue
      const yaw = c.me ? lens?.yaw ?? 0 : c.low?.yaw ?? 0, pitch = c.me ? Math.max(-.7,Math.min(.5,lens?.pitch ?? 0)) : -.03, flat = Math.cos(pitch)
      way.set(-Math.sin(yaw)*flat,Math.sin(pitch)-.03,-Math.cos(yaw)*flat).normalize()
      at.copy(c.position)
      at.y += HELD-.45*(c.low?.stance ?? 0)
      at.addScaledVector(way,.5)
      const long = Math.max(1,geo ? geo.cast(at,to.copy(at).addScaledVector(way,26),.03,false) : 26)
      // His own beam would hang before his eyes: only what it falls on is lit.
      if (c.me) { put(mine[0],to.copy(at).addScaledVector(way,Math.min(long-.5,4.5)),.95); put(mine[1],to.copy(at).addScaledVector(way,Math.max(.6,Math.min(long-1,13))),long > 8 ? 1.05 : .4) }
      else { beam(n++,long,.8); pools.setMatrixAt(n-1,m.makeScale(0,0,0)); if (k < theirs.length) put(theirs[k++],to.copy(at).addScaledVector(way,Math.min(long-.5,7)),.9); flares.setMatrixAt(f++,m.makeScale(.42,.7,1).setPosition(at)) }
    }
    const dim = p => 1-quarter(p.x,p.z,state.city)
    if (self) put(eyes,to.copy(self.position).setY(self.position.y+3.4),.30*dim(self.position))
    for (const l of floods) {
      const power = state.post*dim(l.home)
      put(l,l.home,1.7*power+(spec.yard ?? 0)*(state.post-power))
      if (power < .02) continue
      flares.setMatrixAt(f++,m.makeScale(1.5,.9*power,1).setPosition(l.home))
      // And the light in the air over the yard: a bright place in the city.
      flares.setMatrixAt(f++,m.makeScale(9,.16*power,1).setPosition(to.copy(l.home).setY(l.home.y+3)))
    }
    for (const o of masts) {
      put(o.l,o.l.home,o.on ? 1.5 : 0)
      if (!o.on) continue
      flares.setMatrixAt(f++,m.makeScale(1.7,1,1).setPosition(o.l.home))
      flares.setMatrixAt(f++,m.makeScale(8,.13,1).setPosition(to.copy(o.l.home).setY(o.l.home.y+2)))
    }
    for (const [i,l] of candles.entries()) {
      const on = state.shown ? dim(l.home)*(.86+.14*Math.sin(state.clock*(7+i%3)+i*2)) : 0
      put(l,l.home,1.05*on)
      // Three of them on a step.
      if (on > .02) for (const d of [-.24,0,.24]) flares.setMatrixAt(f++,m.makeScale(.46,.95*on,.2).setPosition(to.copy(l.home).add(size.set(d,d ? -.08 : .06,d*.5))))
    }
    const fire = state.flare
    put(burning,fire ? to.set(fire.x,fire.y,fire.z) : at,fire ? 1.15*fire.power : 0)
    if (fire) flares.setMatrixAt(f++,m.makeScale(5,1.3*fire.power,1).setPosition(to))
    beams.count = pools.count = n
    flares.count = f
    for (const o of [beams,pools,flares]) o.instanceMatrix.needsUpdate = true
  }
  // A flare over the squad: it hangs a little to one side of the first of
  // them, sinks and goes out. By the beat's own clock, the same everywhere.
  function sky(now, beat) {
    const one = beat?.flares ? flareAt(beat.flares,now.clock) : null, sign = one && now.at+' '+one.n
    if (!one) { state.flare = null; return }
    if (state.flare?.sign !== sign) {
      const up = (crew?.list ?? []).filter(c => !c.down && !c.away).sort((a,b) => a.id-b.id)[0]
      if (!up) return
      const a = one.n*2.4+now.at
      state.flare = {sign,x:up.position.x+Math.cos(a)*9,z:up.position.z+Math.sin(a)*9,y:0,floor:up.position.y,power:0}
      loud('ignite',to.set(state.flare.x,up.position.y+20,state.flare.z),120)
      tell('Pháo sáng!','Nằm xuống hoặc nấp, nó tắt sau vài giây')
    }
    state.flare.y = state.flare.floor+27-one.t*2.3
    state.flare.power = Math.min(1,one.t*3)*Math.min(1,(FLARE.burns-one.t)*1.2)
  }
  return {state,floods,masts,torch,
    // All as it was at the start, and nothing said of it.
    reset() { state.on = null },
    step(dt, now, beat = null) {
      const want = powered(spec,now), first = state.on === null
      record = now.broken
      state.clock += dt
      state.turn++
      if (!first && want.city !== state.on.city) {
        loud('clang',at.copy(self?.position ?? at),90)
        if (want.city) tell('Thành phố có điện trở lại','Đèn sáng dần từng khu')
        else tell('Thành phố mất điện','Địch chỉ thấy gần, hoặc trong vệt đèn. Bấm L để bật đèn pin')
      }
      if (!first && want.post !== state.on.post) {
        loud('clang',floods[0]?.home ?? at,260)
        tell(site.name+(want.post ? ' có điện trở lại' : ' mất điện'),want.post ? 'Địch lại nhìn được xa' : 'Ở đó cũng tối như ngoài phố')
      }
      state.on = want
      // Out within a breath; on again one quarter after another, each with a bang.
      const was = state.city, to01 = (v, on, rate) => first ? +on : on ? Math.min(1,v+dt*rate) : Math.max(0,v-dt*rate)
      state.city = to01(state.city,want.city,want.city ? 1/RISE : 1/FALL)
      state.post = to01(state.post,want.post,1.2)
      if (want.city && !first && Math.floor(was/.1125) !== Math.floor(state.city/.1125)) loud('clang',to.copy(self?.position ?? at).setY(30),130)
      const flick = v => v > 0 && v < 1 ? v*(.55+.45*Math.sin(state.clock*61)*Math.sin(state.clock*23)) : v
      // The one that comes on just now falters.
      mains.value = state.city > 0 && state.city < 1 ? Math.max(0,state.city-.05*Math.max(0,Math.sin(state.clock*47))) : state.city
      if (site) light(site.id,Math.max(0,flick(state.post)))
      for (const o of masts) {
        const on = !now.broken[o.id] && want.city === false
        if (o.on && !on && !want.city) { loud('shatter',o.l.home,120) }
        o.on = on
      }
      state.shown = Object.entries(spec.candles?.when ?? {}).every(([k,v]) => now.facts?.[k] === v)
      for (const c of crew?.list ?? []) { const s = seen.get(c) ?? {n:c.shots,t:9}; s.t = c.shots !== s.n ? 0 : s.t+dt; s.n = c.shots; seen.set(c,s) }
      torch?.step()
      sky(now,beat)
      draw()
    }}
}
