// A night with the power cut. The city's windows, signs and street lamps
// are out (ctx.u.mains, render/); the enemy goes about with torches, and
// sees little but what they fall on (hunt.js, veiled). One of his posts has
// a supply of its own: its floodlights burn till the squad cuts it, and
// again once it is put back. All of it follows from what the story has on
// record (`now.broken`, sent to every machine), so nothing else is sent.
//
// A chapter's `power`: {post, cut, back}: which post, and what is on record
// once its supply is cut, and once it is restored. The city goes out as the
// chapter's `from`th line is told; or `city(now)` says whether it has power.
// `yard`: how bright the post's own lamps are while the city is lit as well.
import * as T from 'three'
import {STREET,out,within} from './posts.js'

// How far round its fence a lit post lights the street; how long a beam is
// drawn, and how high it is held.
export const SPILL = 9, SHAFT = 17, HELD = 1.3
const LAMPS = 3, MOST = 24, HIGH = 3.45

// Whether the city, and the post, have power, as the story stands.
export const powered = (spec, now) => ({city:spec.city ? !!spec.city(now) : now.said < (spec.from ?? 0) && now.at < 1,post:!now.broken[spec.cut] || !!now.broken[spec.back]})

const quad = () => new T.PlaneGeometry(2,2)

/* `light(id, share)`: how bright a post's lamps are; `tell(head, line)`;
   `loud(name, at, reach)`: a sound from somewhere. */
export function createBlackout(ctx, spec, {sites, foes, geo, crew, light = () => {}, tell = () => {}, loud = () => {}}) {
  const site = sites.find(s => s.id === spec.post), mains = ctx.u.mains ??= {value:1}, own = ctx.lamps ??= []
  const state = {city:1,post:1,on:null,clock:0,turn:0}
  const at = new T.Vector3(), to = new T.Vector3(), way = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(), m = new T.Matrix4(), ahead = new T.Vector3(0,0,-1)
  const floor = STREET+(site?.y ?? 0)
  const floods = (site?.lamps ?? []).map(([x,z]) => { const q = out(site,x,z+.3); return {p:new T.Vector3(q.x,floor+HIGH,q.z),radius:15,c:new T.Color(1,.90,.70),intensity:0,rank:0} })
  const near = Array.from({length:LAMPS},() => ({p:new T.Vector3(0,-900,0),radius:5.2,c:new T.Color(.86,.93,1),intensity:0,rank:0}))
  own.push(...floods,...near)

  // The beams: a cone from the hand, faint, bright at its foot; and a glare
  // at each, and at the post's lamps, that is seen from afar.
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
void main(){ float a=.20*pow(max(0.,1.-far_),1.5)*pow(rim_,1.7)*smoothstep(.4,2.2,length(cameraPosition-w_)); gl_FragColor=vec4(vec3(.86,.93,1.)*a,a); }`})),MOST)
  const pools = new T.InstancedMesh(quad().rotateX(-Math.PI/2),glow(new T.ShaderMaterial({name:'Torch pool',polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 at_; void main(){ float r=dot(at_,at_),a=.20*pow(max(0.,1.-r),1.6); gl_FragColor=vec4(vec3(.80,.90,1.)*a,a*.6); }'})),MOST)
  const flares = new T.InstancedMesh(quad(),glow(new T.ShaderMaterial({name:'Glare',
    vertexShader:`varying vec2 at_; varying float power_; void main(){ at_=position.xy; vec3 c=instanceMatrix[3].xyz; power_=instanceMatrix[1].y; float d=length(cameraPosition-c),s=instanceMatrix[0].x*(.6+min(1.6,d*.02));
  vec3 v=(cameraPosition-c)/max(.01,d); gl_Position=projectionMatrix*(viewMatrix*vec4(c+v*min(.5,d*.2),1.)+vec4(position.xy*s,0.,0.)); }`,
    fragmentShader:'varying vec2 at_; varying float power_; void main(){ float r=length(at_),a=power_*(exp(-r*r*26.)+.30*pow(max(0.,1.-r),2.6)); gl_FragColor=vec4(vec3(1.,.93,.80)*a,a*.7); }'})),MOST+2*floods.length)
  for (const o of [beams,pools,flares]) { o.frustumCulled = false; o.userData.dynamic = true; o.count = 0; o.name = o.material.name; ctx.scene.add(o) }

  // How dark it is about a place, 0 to 1; asked for wherever someone looks.
  foes.gloom = (x, z) => {
    if (state.city > .5) return 0
    return site && within(site,x,z,SPILL) ? 1-state.post : 1
  }
  function draw() {
    let n = 0, f = 0
    const here = ctx.camera?.position ?? at, all = foes.men.filter(o => o.on && !o.dead && !o.high && !(o.daze > 0) && foes.gloom(o.march.position.x,o.march.position.z) > .5)
    all.sort((p,q) => p.march.position.distanceToSquared(here)-q.march.position.distanceToSquared(here))
    for (const [k,l] of near.entries()) l.intensity = 0
    for (const man of all.slice(0,MOST)) {
      const p = man.march.position, yaw = man.yaw
      way.set(-Math.sin(yaw),-.075,-Math.cos(yaw)).normalize()
      at.set(p.x,p.y+HELD-.4*(man.low ?? 0),p.z).addScaledVector(way,.42)
      // How far it falls: now for one of them, now for another.
      if (man.shaft === undefined || (state.turn+man.name)%7 === 0) man.shaft = geo ? geo.cast(at,to.copy(at).addScaledVector(way,SHAFT),.03,false) : SHAFT
      const long = Math.max(.6,man.shaft)
      turn.setFromUnitVectors(ahead,way)
      beams.setMatrixAt(n,m.compose(at,turn,size.set(SHAFT*.20,SHAFT*.20,SHAFT)))
      // Where it falls on the ground, or on what is in its way.
      const foot = Math.min(long-.3,8.5)
      to.copy(at).addScaledVector(way,foot).setY(p.y+.035)
      pools.setMatrixAt(n,m.compose(to,turn.setFromAxisAngle(size.set(0,1,0),yaw),size.set(1.5+foot*.12,1,Math.min(foot,3.4+foot*.2))))
      flares.setMatrixAt(f++,m.makeScale(.42,.85,1).setPosition(at))
      if (n < LAMPS) { near[n].p.copy(at).addScaledVector(way,Math.min(long-.5,5)); near[n].intensity = .8 }
      n++
    }
    for (const l of floods) { l.intensity = 1.7*state.post; if (state.post > .02 && state.city < .5) {
      flares.setMatrixAt(f++,m.makeScale(1.5,.9*state.post,1).setPosition(l.p))
      // And the light in the air over the yard: the one bright place in the city.
      flares.setMatrixAt(f++,m.makeScale(9,.16*state.post,1).setPosition(to.copy(l.p).setY(l.p.y+3)))
    } }
    if (state.city > .5) for (const l of floods) l.intensity = (spec.yard ?? 0)*state.post
    beams.count = pools.count = n
    flares.count = f
    for (const o of [beams,pools,flares]) o.instanceMatrix.needsUpdate = true
  }
  return {state,floods,
    // All as it was at the start, and nothing said of it.
    reset() { state.on = null },
    step(dt, now) {
      const want = powered(spec,now), first = state.on === null
      state.clock += dt
      state.turn++
      if (!first && want.city !== state.on.city && !want.city) { loud('clang',at.copy(crew?.self?.position ?? at),90); tell('Thành phố mất điện','Địch chỉ thấy gần, hoặc trong vệt đèn pin') }
      if (!first && want.post !== state.on.post) {
        const c = floods[0]?.p ?? at
        loud('clang',c,260)
        if (want.post) tell(site.name+' có điện trở lại','Địch lại nhìn được xa')
        else tell(site.name+' mất điện','Địch chỉ thấy gần, hoặc trong vệt đèn pin')
      }
      state.on = want
      // Out with a flicker, on with another.
      const ease = (v, on) => { const k = v+((on ? 1 : 0)-v)*(first ? 1 : 1-Math.exp(-5*dt)); return Math.abs(k-(on ? 1 : 0)) < .01 ? +on : k }
      state.city = ease(state.city,want.city)
      state.post = ease(state.post,want.post)
      const flick = v => v > 0 && v < 1 ? v*(.55+.45*Math.sin(state.clock*61)*Math.sin(state.clock*23)) : v
      mains.value = Math.max(0,flick(state.city))
      if (site) light(site.id,Math.max(0,flick(state.post)))
      draw()
    }}
}
