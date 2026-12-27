// What is worked at in the enemy's posts (tasks.js), as it stands there: the
// console, the radios, the ammunition, the breakers and the jammers, each
// with a lamp that is red till it is done; the charge on the ammunition, and
// the commander's card where he dropped it. Every machine draws them from
// the posts' state alone, and hears from it when one is done.
import * as T from 'three'
import {out} from './posts.js'
import {things} from './tasks.js'
import {shape} from './story/props.js'

const FLOOR = -19.2
// [x, y, z, w, h, d, stuff]: 0 dark metal, 1 olive paint, 2 grey, 3 lamp,
// 4 timber, 5 brass.
const PARTS = {
  console:[[0,.42,0,.95,.84,.6,1],[0,.88,.06,.99,.08,.52,0],[0,1.08,-.2,.95,.36,.12,0],[0,1.09,-.13,.72,.25,.02,3],[-.28,.94,.12,.28,.03,.2,2],[.26,.95,.12,.22,.05,.16,5],[0,.06,0,1.01,.12,.66,0],[.42,1.55,-.22,.025,.9,.025,2]],
  radio:[[0,.38,0,1.15,.76,.75,4],[0,1.02,-.04,1.02,.5,.56,1],[-.24,1.06,.25,.42,.26,.03,0],[.28,1.14,.25,.3,.08,.03,3],[.18,.95,.26,.08,.08,.05,2],[.36,.95,.26,.08,.08,.05,2],[0,1.3,-.04,1.06,.06,.6,0],
    [.44,2.15,-.2,.03,1.7,.03,2],[-.44,1.85,-.2,.03,1.1,.03,2],[.44,2.98,-.2,.5,.03,.03,2],[-.35,.8,.36,.24,.1,.12,0]],
  charge:[[-.62,.24,-.24,.9,.48,.6,4],[.4,.24,-.24,.9,.48,.6,4],[-.12,.24,.42,1.5,.44,.5,1],[-.55,.72,-.22,.86,.46,.56,1],[.42,.72,-.2,.8,.46,.54,4],[-.1,1.12,-.2,.95,.34,.5,4],[.98,.4,.3,.3,.8,.3,5],[-1.0,.35,.35,.26,.7,.26,5],
    [-.12,.49,.42,1.54,.03,.06,0],[-.55,.96,-.22,.9,.03,.06,0],[-.1,1.3,-.2,.99,.03,.06,0],[.42,.97,-.2,.2,.06,.2,3]],
  breaker:[[0,.95,0,.85,1.6,.38,2],[0,.08,0,.95,.16,.45,0],[0,1.0,.2,.7,1.2,.03,0],[0,1.56,.215,.3,.1,.03,3],[-.18,1.1,.24,.08,.42,.08,1],[.12,1.1,.24,.08,.42,.08,1],[0,1.34,.27,.46,.07,.07,5],[.3,.4,.215,.16,.26,.02,5],[0,1.78,0,.9,.05,.45,0]],
  jammer:[[0,.12,0,1.15,.24,1.15,0],[0,.62,0,.8,.8,.7,1],[0,.72,.36,.5,.3,.03,0],[0,.9,.38,.3,.08,.03,3],[0,1.6,0,.12,1.3,.12,2],[0,2.2,0,1.0,.05,.05,2],[0,2.2,0,.05,.05,1.0,2],[-.48,2.2,0,.05,.5,.05,0],[.48,2.2,0,.05,.5,.05,0],[0,2.2,-.48,.05,.5,.05,0],[0,2.2,.48,.05,.5,.05,0],[0,2.45,0,.16,.16,.16,3],[.5,.42,.2,.2,.4,.4,0]],
  // The charge itself, and the card, which hangs in the air to be seen.
  bomb:[[0,.1,0,.34,.2,.24,0],[0,.22,0,.2,.05,.14,5],[.08,.25,.02,.06,.06,.06,3]],
  card:[[0,0,0,.44,.29,.02,3],[-.1,.02,.013,.13,.16,.006,0],[.09,.05,.013,.16,.03,.006,0],[.09,-.02,.013,.16,.03,.006,0]]
}
const GREEN = [.2,1.5,.55], RED = [1.8,.16,.1], AMBER = [1.9,1.1,.2]

export function createTaskProps(ctx, {camps, sites, blaze = null, loud = () => {}}) {
  const shapes = {}, all = [], p = new T.Vector3(), up = new T.Vector3()
  const meshOf = (kind, name) => {
    const uniforms = {night:ctx.u.night,sun:ctx.u.sun,lamp:{value:new T.Vector3(...RED)},burnt:{value:0}}
    const mesh = new T.Mesh(shapes[kind] ??= shape(PARTS[kind]),new T.ShaderMaterial({name:'Post work',uniforms,
      vertexShader:`attribute float part; varying vec3 n_,p_; varying float part_;
void main(){ part_=part; p_=position; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
      fragmentShader:`uniform float night,burnt; uniform vec3 sun,lamp; varying vec3 n_,p_; varying float part_;
void main(){
  vec3 n=normalize(n_);
  if(part_>2.5&&part_<3.5){ gl_FragColor=vec4(burnt>.5?vec3(.02):lamp,1.); return; }
  vec3 base=part_<.5?vec3(.075,.08,.09):part_<1.5?vec3(.17,.20,.10):part_<2.5?vec3(.33,.35,.37):part_<4.5?vec3(.27,.20,.11):vec3(.52,.40,.12);
  if(part_>3.5&&part_<4.5)base*=.82+.18*step(.12,fract(p_.y*6.));
  base=mix(base,vec3(.022,.020,.018)+base*.05,burnt);
  float light=.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.62,night),1.);
}`}))
    mesh.name = name
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return mesh
  }
  for (const s of sites) for (const t of things(s)) {
    const mesh = meshOf(t.kind,'Post '+t.kind), at = out(s,t.x,t.z)
    mesh.position.set(at.x,FLOOR+(s.y ?? 0),at.z)
    mesh.rotation.y = s.yaw+t.turn
    all.push({...t,site:s,mesh,done:null,last:0})
  }
  const bombs = all.filter(o => o.kind === 'charge').map(o => { const mesh = meshOf('bomb','Post bomb'); mesh.position.copy(o.mesh.position).y += 1.3; mesh.rotation.y = o.mesh.rotation.y; mesh.visible = false; return {o,mesh,beep:0} })
  const cards = sites.filter(s => s.tasks?.some(t => t.kind === 'card')).map(s => { const mesh = meshOf('card','Post card'); mesh.visible = false; mesh.material.uniforms.lamp.value.set(...AMBER); return {s,mesh} })
  let clock = 0
  function step(dt, eye) {
    clock += dt
    const blink = .55+.45*Math.sin(clock*6)
    for (const o of all) {
      const c = camps.list.find(c => c.id === o.site.id), now = c.step > o.step || c.step === o.step && c.work[o.k] >= 1, blown = o.kind === 'radio' ? now : o.kind === 'charge' && c.step > o.step
      const {lamp,burnt} = o.mesh.material.uniforms, near = Math.hypot(o.mesh.position.x-eye.x,o.mesh.position.z-eye.z)
      if (o.done !== now) {
        // Not at the start, nor when a post is made up anew.
        if (o.done === false && near < 160) {
          loud(o.kind === 'radio' ? 'fizz' : 'snap',o.mesh.position,90)
          if (o.kind === 'radio' && blaze) for (let k = 0; k < 14; k++) blaze.puff(p.copy(o.mesh.position).add(up.set((Math.random()-.5)*.9,.8+Math.random()*.7,(Math.random()-.5)*.6)),up.set((Math.random()-.5)*2.4,1+Math.random()*2,(Math.random()-.5)*2.4),k < 5)
          o.last = clock
        }
        o.done = now
      }
      lamp.value.set(...now ? GREEN : RED).multiplyScalar(now ? 1 : blink)
      burnt.value = blown ? 1 : 0
      o.mesh.scale.y = blown && o.kind === 'charge' ? .3 : 1
      o.mesh.rotation.z = blown && o.kind === 'radio' ? .09 : 0
      if (blown && o.last && clock-o.last < 14 && near < 120) blaze?.burn(p.copy(o.mesh.position).setY(o.mesh.position.y+.7),dt,o.kind === 'charge' ? .7*(1-(clock-o.last)/14) : 0,o.kind === 'charge' ? 2 : .9)
    }
    for (const b of bombs) {
      const c = camps.list.find(c => c.id === b.o.site.id), on = c.step === b.o.step && c.timer > 0
      b.mesh.visible = on
      if (!on) { b.beep = 0; continue }
      // Faster as it runs out.
      if ((b.beep -= dt) <= 0) { b.beep = c.timer < 3 ? .25 : c.timer < 6 ? .5 : 1; loud('beep',b.mesh.position,70) }
      b.mesh.material.uniforms.lamp.value.set(...RED).multiplyScalar(b.beep > .12 ? 1.4 : .1)
    }
    for (const {s,mesh} of cards) {
      const {card} = camps.list.find(c => c.id === s.id)
      mesh.visible = !!card
      if (!card) continue
      mesh.position.set(card[0],FLOOR+(s.y ?? 0)+1.05+.07*Math.sin(clock*2.4),card[1])
      mesh.rotation.y = clock*1.9
    }
  }
  return {step,all}
}
