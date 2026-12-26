// What the other two grenades leave: a patch of street on fire, which burns
// whoever stands in it, and a bank of smoke, which no one sees through.
// Every machine of a squad has both; the men are burnt by the one that runs
// them, and a player by his own.
import * as T from 'three'
import {clouds as noise} from '../soldier/blaze.js'

export const FIRE = {r:3.7,life:9,burn:32,after:10,clings:2.2}, SMOKE = {r:5.2,life:15,grows:1.6,fades:3}
// Seconds between two scorches; how many of each kind at a time.
const BEAT = .25, MANY = 3, PUFFS = 20, NEAR = 2.6
const any = (a,b) => a+(b-a)*Math.random()

// How wide a bank of smoke is `t` seconds on.
export const spread = t => t < 0 || t > SMOKE.life ? 0 : SMOKE.r*Math.min(1,.25+.75*t/SMOKE.grows)*Math.min(1,(SMOKE.life-t)/SMOKE.fades)
// Whether the smoke `c` {p, t} hides `b` from `a`: the line goes well through
// it, and they are not all but touching.
export function hides(c, a, b) {
  const r = spread(c.t)*.86
  if (r < 1.4) return false
  const dx = b.x-a.x, dy = b.y-a.y, dz = b.z-a.z, l = dx*dx+dy*dy+dz*dz
  if (l < NEAR*NEAR) return false
  const x = c.p.x-a.x, y = c.p.y+1.3-a.y, z = c.p.z-a.z, t = Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/l))
  return (x-dx*t)**2+(y-dy*t)**2+(z-dz*t)**2 < r*r
}
// Whether one with his feet at `p` stands in the fire `c`.
export const burns = (c, p) => Math.hypot(p.x-c.p.x,p.z-c.p.z) < FIRE.r*Math.min(1,.4+c.t*2) && Math.abs(p.y-c.p.y) < 1.5

/* `below(x, y, z)`: the floor under a point, or null; `scorch(man, damage,
   by)`: a man is burnt; `singe(damage, at)`: the player is; `heat(p, r)`: what
   stands about gets hot. */
export function createClouds({ctx, blaze, foes, motor, player, below, loud, scorch, singe, heat}) {
  const list = [], burning = new Map()
  let beat = 0, own = 0, seed = 0
  // ---- the smoke: sheets that face the eye, thick at the middle -------
  const quad = new T.PlaneGeometry(2,2), most = MANY*PUFFS
  const material = (ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Smoke screen',side:T.DoubleSide,
    uniforms:{night:ctx.u.night,sun:ctx.u.sun,clouds:{value:noise()}},
    vertexShader:`attribute vec3 state; varying vec2 at_; varying vec3 state_; varying float up_;
void main(){ at_=position.xy; state_=state; vec4 w=instanceMatrix*vec4(position,1.); up_=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`,
    // state: a seed that drifts, how thick, the floor's height.
    fragmentShader:`uniform float night; uniform vec3 sun; uniform sampler2D clouds; varying vec2 at_; varying vec3 state_; varying float up_;
void main(){
  float r=length(at_);
  if(r>1.)discard;
  vec2 q=at_*1.1+vec2(state_.x*7.,state_.x*3.);
  float n=texture2D(clouds,q*.05+texture2D(clouds,q*.031).r*.05).r;
  float a=(1.-smoothstep(.35,1.,r+(n-.5)*.9))*state_.y*smoothstep(0.,.7,up_-state_.z);
  if(a<.01)discard;
  float lit=.62+.24*at_.y+.55*(n-.5);
  vec3 day=mix(vec3(.50,.51,.53),vec3(.88,.87,.85),clamp(lit,0.,1.));
  gl_FragColor=vec4(mix(day,vec3(.085,.090,.105)*(.7+lit),night),a);
}`}))
  const bank = new T.InstancedMesh(quad,material,most), state = new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage)
  quad.setAttribute('state',state)
  bank.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Drawn once at no size, for the graphics card to ready it.
  bank.setMatrixAt(0,new T.Matrix4().makeScale(0,0,0))
  Object.assign(bank,{name:'Smoke screen',frustumCulled:false,count:1,visible:true,renderOrder:6})
  bank.userData.dynamic = true
  ctx.scene.add(bank)

  // `mine`: thrown by the player here; `by`: whose it is (squad/).
  function add(kind, at, {mine = true, by = 0} = {}) {
    const floor = below(at.x,at.y+.3,at.z) ?? at.y, c = {kind,p:at.clone().setY(floor),t:0,mine,by,spots:[],puffs:[]}
    const same = list.filter(o => o.kind === kind)
    if (same.length >= MANY) list.splice(list.indexOf(same[0]),1)
    if (kind === 'fire') {
      for (let k = 0; k < 22; k++) {
        const r = FIRE.r*.92*Math.sqrt((k+.5)/22), a = k*2.4+any(-.2,.2), x = at.x+Math.cos(a)*r, z = at.z+Math.sin(a)*r, y = below(x,floor+.9,z)
        if (y !== null && Math.abs(y-floor) < 1.1) c.spots.push(new T.Vector3(x,y,z))
      }
      if (!c.spots.length) c.spots.push(c.p.clone())
      blaze.splash(c.p,FIRE.r)
      loud('shatter',at,90)
      loud('ignite',at,120)
    } else {
      for (let k = 0; k < PUFFS; k++) {
        // Over the whole half ball, the low ones widest.
        const up = Math.pow((k+.5)/PUFFS,1.25), a = k*2.4, r = Math.sqrt(1-up*up)*(.35+.5*((k*.618)%1))
        c.puffs.push({x:Math.cos(a)*r,y:.16+up*.62,z:Math.sin(a)*r,r:any(.40,.52),seed:any(0,40),turn:any(-.12,.12)})
      }
      loud('hiss',at,90)
    }
    list.push(c)
    return c
  }

  // ---- the harm ------------------------------------------------------
  function harm() {
    const fires = list.filter(c => c.kind === 'fire' && c.t < FIRE.life)
    // The player: at once in it, and for a little after.
    const inside = !player.down && motor.action.mode !== 'swim' && fires.find(c => burns(c,motor.position))
    if (inside) { own = FIRE.clings; if (seed++%2 === 0) singe(FIRE.burn*BEAT*2*.55,inside.p) }
    else if (own > 0) {
      own = motor.action.mode === 'swim' || player.down ? 0 : own-BEAT
      if (own > 0 && seed++%4 === 0) singe(FIRE.after*BEAT*4*.4,motor.position)
    }
    for (const c of fires) if (c.mine) heat(c.p,FIRE.r+1.2)
    if (foes.following) { burning.clear(); return }
    for (const man of foes.men) {
      if (!man.on || man.dead || man.safe) { burning.delete(man); continue }
      const c = fires.find(c => burns(c,man.march.position)), was = burning.get(man)
      if (c) {
        // Out of it, by whatever way there is.
        if (!was || c.t%1 < BEAT) { man.way = null; man.wait = 0; man.lost = 9 }
        burning.set(man,{left:FIRE.clings,by:c})
      } else if (was && (was.left -= BEAT) <= 0) { burning.delete(man); continue }
      const now = burning.get(man)
      if (now) scorch(man,(c ? FIRE.burn : FIRE.after)*BEAT,now.by.by)
    }
  }

  const m = new T.Matrix4(), at = new T.Vector3(), size = new T.Vector3()
  function step(dt) {
    for (let k = list.length-1; k >= 0; k--) {
      const c = list[k]
      c.t += dt
      if (c.t > (c.kind === 'fire' ? FIRE : SMOKE).life) list.splice(k,1)
    }
    if ((beat += dt) >= BEAT) { beat %= BEAT; harm() }
    for (const c of list) if (c.kind === 'fire') blaze.floor(c.spots,c.p,FIRE.r,dt,Math.min(1,.4+c.t*2)*Math.min(1,(FIRE.life-c.t)/1.6))
    for (const [man,b] of burning) if (!man.dead) blaze.lick(at.copy(man.march.position).setY(man.march.position.y+1),dt,Math.min(1,b.left))
    if (own > 0 && !player.down) blaze.lick(at.copy(motor.position).setY(motor.position.y+.9),dt,Math.min(1,own)*.6)
    draw()
  }
  function draw() {
    const eye = ctx.camera.position
    let n = 0
    const sheets = []
    for (const c of list) {
      if (c.kind !== 'smoke') continue
      const r = spread(c.t), thick = Math.min(1,c.t*2.2)*Math.min(1,(SMOKE.life-c.t)/SMOKE.fades)
      for (const p of c.puffs) {
        const turn = p.turn*c.t, u = p.x*Math.cos(turn)-p.z*Math.sin(turn), v = p.x*Math.sin(turn)+p.z*Math.cos(turn), wide = p.r*r*1.12
        at.set(c.p.x+u*r,c.p.y+p.y*r*.78,c.p.z+v*r)
        const d = at.distanceTo(eye)
        sheets.push([d,at.x,at.y,at.z,wide,p.seed+c.t*.035,thick*.93*T.MathUtils.smoothstep(d,.25,1.3),c.p.y])
      }
    }
    // The far ones first: they lie one over another.
    sheets.sort((a,b) => b[0]-a[0])
    for (const [,x,y,w,wide,s,thick,floor] of sheets) {
      m.compose(at.set(x,y,w),ctx.camera.quaternion,size.setScalar(wide))
      bank.setMatrixAt(n,m)
      state.setXYZ(n++,s,thick,floor)
    }
    bank.count = n
    bank.visible = n > 0
    if (n) bank.instanceMatrix.needsUpdate = state.needsUpdate = true
  }
  return {list,add,step,
    veil:(a, b) => list.some(c => c.kind === 'smoke' && hides(c,a,b)),
    // Whether a place is one to keep out of.
    hot:(x, w) => list.some(c => c.kind === 'fire' && Math.hypot(x-c.p.x,w-c.p.z) < FIRE.r+1),
    get alight() { return own > 0 },
    clear() { list.length = 0; burning.clear(); own = 0; bank.visible = false; bank.count = 0 }}
}
