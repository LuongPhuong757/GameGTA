// The soldier's movement. The legs come from the recorded clips
// (crowd/poses.js) put onto this body (crowd/retarget.js); the chest, the
// head, both arms and the rifle are worked out here each tick, so that the
// barrel always points where the player aims. All of it is in the body's own
// frame: metres, +Y up, facing +Z, the left hand on the +X side.
import {MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import {poses} from '../crowd/poses.js'
import {fit,scaleOf,solve} from '../crowd/retarget.js'

const {clamp,lerp} = MathUtils
const V = (x = 0,y = 0,z = 0) => new Vector3(x,y,z), Q = () => new Quaternion()
const X = V(1,0,0), Y = V(0,1,0), Z = V(0,0,1), ONE = V(1,1,1)
const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t) }
const J = poses.names.length, TURN = Math.PI*2
const wrap1 = x => x-Math.floor(x)

// Where the stock sits: in the pocket of the right shoulder, at rest.
const POCKET = V(-.118,1.452,.105), STOCK = V(0,.022,-.44)
// How far the chest stands turned from the target behind a shouldered rifle.
const BLADE = .62
// The left hand on the magazine, and the pouch the next one comes from.
const ON_MAG = V(.072,-.085,-.055), POUCH = V(.2,1.03,.15)
// An overhand throw with the right hand, from its shoulder: drawn back by
// the ear, high as it lets go, ahead, and down across the body; with the way
// the elbow points at each.
const THROW = [V(-.20,.17,-.25),V(-.10,.49,.10),V(.10,.10,.50),V(.30,-.34,.27)]
const ELBOW = [V(-.92,-.05,-.38),V(-.95,.15,.10),V(-.75,-.55,.10),V(-.70,-.40,.15)]
// A cut with a blade in the right hand: from out to the right, across before
// him, and down to the left.
const SLASH = [V(-.36,.16,.06),V(-.20,.10,.44),V(.16,-.08,.52),V(.34,-.30,.24)]
const BENDS = [V(-.80,-.55,-.25),V(-.80,-.60,.05),V(-.55,-.80,.10),V(-.55,-.60,.10)]
// The rifle on the back, for swimming.
const SLUNG = new Matrix4().compose(V(.02,1.27,-.24),new Quaternion().setFromUnitVectors(Z,V(.45,-.89,0).normalize()),ONE)

// A pistol: how far ahead of the eyes the right wrist holds it, how he
// carries it at ease, and where the left hand lies round the right.
const OUT = V(-.035,-.075,.43), LOW = V(-.115,-.33,.26), DOWN1 = new Quaternion().setFromUnitVectors(Z,V(.42,-.72,.55).normalize())
const CUP = V(.030,-.052,-.232)
// A gun fired from the hip, and the bar over it that the left hand has.
const HIP = V(-.17,-.36,.30), OVER = V(0,.088,-.155)

// At a sprint: the rifle up across the chest, muzzle to the left, and how
// it lies there. A free arm pumps between the two ends, from its shoulder.
const PORT = V(.01,-.235,.285), PORTED = new Quaternion().setFromRotationMatrix(facing(V(.66,.60,.42),V(-.5,.8,-.1)))
const PUMP = [V(.05,-.33,-.13),V(-.10,-.13,.34)]
// A stroke of the crawl from the shoulder: [toward the head, down into the
// water, out to the side], from the reach through the pull and back over the
// water. Treading, the hands press to and fro before him.
const STROKE = [[.55,.04,.00],[.36,.32,.05],[-.02,.43,-.05],[-.45,.13,.07],[-.16,-.22,.27],[.30,-.15,.15]].map(k => V(...k))
// What he lies on the water with: hips and chest from upright, and the head.
const PRONE = [1.50,1.42,.66], SURFACE = .72

function facing(along, up) {
  const z = along.clone().normalize(), x = V().crossVectors(up,z).normalize()
  return new Matrix4().makeBasis(x,V().crossVectors(z,x),z)
}
function clips() {
  const raw = atob(poses.data), bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return Float32Array.from(new Int16Array(bytes.buffer),v => v/1000)
}

// What is worked out of the clips once for every figure on the same bones.
const studied = new WeakMap()
export function createRig({bones,grip,ease}) {
  const known = studied.get(bones)
  const n = bones.length, place = name => bones.findIndex(b => b.name === name)
  const parents = bones.map(b => b.parent), rest = bones.map(b => new Matrix4().fromArray(b.rest))
  const at = rest.map(m => V().setFromMatrixPosition(m)), restQ = rest.map(m => Q().setFromRotationMatrix(m).normalize())
  const back = restQ.map(q => q.clone().invert())
  const plan = fit({bones,parents,rest,inverses:rest.map(m => m.clone().invert())},poses.names)
  const {turns,spots,order} = plan
  const joints = known?.joints ?? clips(), scale = known?.scale ?? scaleOf(plan,joints,J,poses.clips.run.at)
  const id = Object.fromEntries(bones.map((b,i) => [b.name,i]))
  const joint = name => poses.names.indexOf(name)
  const under = (i,root) => { for (; i >= 0; i = parents[i]) if (i === root) return true; return false }
  // Everything the chest carries, parents first, without what is set by hand.
  const torso = ['spine_01','spine_02','spine_03','neck','head','head_end','shoulder_l','shoulder_r'].map(place)
  const arms = ['_l','_r'].map(s => {
    const [clavicle,upper,lower,hand] = ['shoulder','upperarm','lowerarm','hand'].map(k => id[k+s])
    const a = at[lower].clone().sub(at[upper]), b = at[hand].clone().sub(at[lower])
    const fingers = order.filter(i => i !== hand && under(i,hand))
    const hold = Object.entries(grip[s].fingers).map(([name,q]) => [id[name],Q().fromArray(q)])
    return {side:s === '_l' ? 1 : -1,clavicle,upper,lower,hand,a:a.length(),b:b.length(),
      restUpper:frame(a,V().crossVectors(a,b),Q()).invert(),restLower:frame(b,V().crossVectors(a,b),Q()).invert(),
      axis:b.clone().normalize(),at:V().fromArray(grip[s].at),turn:Q().fromArray(grip[s].turn),fingers,
      hold:hold.sort((p,q) => order.indexOf(p[0])-order.indexOf(q[0]))}
  })
  const legs = ['_l','_r'].map(s => {
    const [upper,lower,foot,ball] = ['upperleg','lowerleg','foot','ball'].map(k => id[k+s])
    return {side:s === '_l' ? 1 : -1,upper,lower,foot,ball,end:id['foot_end'+s],a:at[upper].distanceTo(at[lower]),b:at[lower].distanceTo(at[foot]),
      thigh:at[lower].clone().sub(at[upper]).normalize(),shin:at[foot].clone().sub(at[lower]).normalize()}
  })
  const restEase = new Matrix4().fromArray(ease)

  function frame(along, across, into) {
    fy.copy(along).normalize()
    fx.copy(across).addScaledVector(fy,-across.dot(fy)).normalize()
    fz.crossVectors(fx,fy)
    return into.setFromRotationMatrix(basis.makeBasis(fx,fy,fz))
  }

  // ---- the clips -------------------------------------------------------
  const pose = new Float32Array(J*3)
  const f1 = (c,k) => (c.at+((k%c.n)+c.n)%c.n)*J*3
  // A looped clip at a share of its loop, weighed into the pose.
  function loop(name, phase, weight, amount = 1) {
    if (weight <= 0) return
    const c = poses.clips[name], f = wrap1(phase)*c.n, k = Math.floor(f), t = f-k
    const a = f1(c,k-1), b = f1(c,k), d = f1(c,k+1), e = f1(c,k+2)
    for (let i = 0; i < J*3; i++) {
      const p = joints[a+i], q = joints[b+i], r = joints[d+i], s = joints[e+i]
      pose[i] += weight*amount*(q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p))))
    }
  }
  function keyed(name, value, weight) {
    if (weight <= 0) return
    const c = poses.clips[name], keys = c.keys
    let k = 0
    while (k < keys.length-2 && value > keys[k+1]) k++
    const t = keys.length > 1 ? clamp((value-keys[k])/(keys[k+1]-keys[k]),0,1) : 0
    const a = (c.at+k)*J*3, b = (c.at+Math.min(c.n-1,k+1))*J*3
    for (let i = 0; i < J*3; i++) pose[i] += weight*lerp(joints[a+i],joints[b+i],t)
  }
  // The run set to step with the walk: the left foot ahead at the same time.
  const reach = (name,phase) => {
    pose.fill(0)
    loop(name,phase,1)
    return pose[joint('foot_l')*3+2]-pose[joint('foot_r')*3+2]
  }
  let lag = known?.lag ?? 0, best = -Infinity
  if (!known) for (let s = 0; s < 48; s++) {
    let sum = 0
    for (let k = 0; k < 24; k++) sum += reach('walk',k/24)*reach('run',k/24+s/48)
    if (sum > best) { best = sum; lag = s/48 }
  }
  // How high each clip stands on this body's soles.
  const SOLE = {foot:at[id.foot_l].y,ball:at[id.ball_l].y}
  const low = () => Math.min(...legs.map(l => Math.min(spots[l.foot].y-SOLE.foot,spots[l.ball].y-SOLE.ball)))
  const stand = known?.stand ?? {}
  if (!known) for (const name of ['idle','walk','run','land']) {
    let least = Infinity
    for (let k = 0; k < 24; k++) {
      pose.fill(0)
      if (name === 'land') keyed(name,0,1)
      else loop(name,k/24,1)
      solve(plan,pose,J,0,scale)
      least = Math.min(least,low())
    }
    stand[name] = least
  }

  if (!known) studied.set(bones,{joints,scale,lag,stand})

  // ---- what the pose is made of, eased from tick to tick ---------------
  const state = {phase:0,move:0,run:0,air:0,land:0,swim:0,crawl:0,ready:0,sights:0,twist:0,yaw:0,pitch:0,lean:0,kick:0,tuck:0,lead:0,time:0,vy:0,toss:0,sit:0,hurry:0,stroke:0,haul:0}
  const matrices = bones.map(() => new Matrix4()), gun = new Matrix4(), mag = new Matrix4()
  const out = {matrices,gun,mag,back:new Matrix4(),palm:id.hand_l,reach:V(),grip:Q(),spots,turns,magazine:true,soles:[V(),V()],strike:0,head:id.head,state}
  const down = [true,true], ankle = V(), flat = Q()
  let bench = null

  const follow = i => spots[i].subVectors(at[i],at[parents[i]]).applyQuaternion(turns[parents[i]]).add(spots[parents[i]])
  const e1 = V(), e2 = V(), e3 = V(), e4 = V(), pole = V(), elbow = V(), want = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), chest = Q(), look = Q()

  // The middle joint of two bones that reach from s to w, bent toward `to`.
  function bend(s, w, a, b, to, into) {
    e1.subVectors(w,s)
    const d = clamp(e1.length(),Math.abs(a-b)+.002,a+b-.0015)
    e1.normalize()
    e2.copy(to).addScaledVector(e1,-to.dot(e1)).normalize()
    const c = (a*a+d*d-b*b)/(2*a*d)
    into.copy(s).addScaledVector(e1,a*c).addScaledVector(e2,a*Math.sqrt(Math.max(0,1-c*c)))
    return e3.copy(s).addScaledVector(e1,d)
  }

  // A leg from the hip to where its ankle should be.
  function leg(l, ankle, forward, foot) {
    const end = bend(spots[l.upper],ankle,l.a,l.b,forward,elbow)
    want.copy(end)
    turns[l.upper].copy(turns[id.hip]).premultiply(q1.setFromUnitVectors(e1.copy(l.thigh).applyQuaternion(turns[id.hip]),e2.subVectors(elbow,spots[l.upper]).normalize()))
    spots[l.lower].copy(elbow)
    turns[l.lower].copy(turns[l.upper]).premultiply(q1.setFromUnitVectors(e1.copy(l.shin).applyQuaternion(turns[l.upper]),e2.subVectors(want,elbow).normalize()))
    spots[l.foot].copy(want)
    turns[l.foot].copy(foot)
    follow(l.ball)
    turns[l.ball].copy(foot)
    follow(l.end)
    turns[l.end].copy(foot)
  }

  // An arm from the shoulder to a wrist held at w with the hand turned h.
  function arm(l, w, h, to, open = false) {
    const S = spots[l.upper], reach1 = l.a+l.b-.004
    // The shoulder blade gives a little toward a far hand.
    const short = clamp(S.distanceTo(w)-reach1,0,.085)
    if (short > 0) {
      e4.subVectors(w,S).normalize()
      e1.subVectors(S,spots[l.clavicle]).normalize()
      S.addScaledVector(e4,short)
      turns[l.clavicle].premultiply(q1.setFromUnitVectors(e1,e2.subVectors(S,spots[l.clavicle]).normalize()))
    }
    want.copy(bend(S,w,l.a,l.b,to,elbow))
    e1.subVectors(elbow,S)
    e2.subVectors(want,elbow)
    e3.crossVectors(e1,e2)
    frame(e1,e3,turns[l.upper]).multiply(l.restUpper)
    frame(e2,e3,turns[l.lower]).multiply(l.restLower)
    if (open) {
      // The hand flat, on along the forearm.
      spots[l.lower].copy(elbow)
      spots[l.hand].copy(want)
      turns[l.hand].copy(turns[l.lower])
      for (const [i] of l.hold) { turns[i].copy(turns[parents[i]]); follow(i) }
      return
    }
    // The forearm takes half of the wrist's turn about its own length.
    q1.copy(turns[l.lower]).invert().multiply(h)
    const along = q1.x*l.axis.x+q1.y*l.axis.y+q1.z*l.axis.z
    q2.set(l.axis.x*along,l.axis.y*along,l.axis.z*along,q1.w).normalize()
    if (q2.w < 0) q2.set(-q2.x,-q2.y,-q2.z,-q2.w)
    turns[l.lower].multiply(q3.identity().slerp(q2,.55))
    spots[l.lower].copy(elbow)
    spots[l.hand].copy(want)
    turns[l.hand].copy(h)
    for (const [i,local] of l.hold) {
      const p = parents[i]
      turns[i].copy(turns[p]).multiply(restQ[p]).multiply(local).multiply(back[i])
      follow(i)
    }
  }

  const gunAt = V(), gunTurn = Q(), easeAt = V(), easeTurn = Q(), aimAt = V(), aimTurn = Q(), dir = V(), side = V(), up = V(), scaleOut = V()
  const hold1 = Q(), wrists = [V(),V()], hands = [Q(),Q()], held = new Matrix4(), chestAt = new Matrix4()
  // The reload, by the share of it gone: the hand on the magazine, pulling
  // it out, to the pouch, back with the next, home, and to the handguard.
  const under1 = V(), BORE = V(0,.06,0), on = V(), pouch = V(), magHand = new Matrix4(), magBack = new Matrix4()
  magBack.compose(ON_MAG,arms[0].turn,ONE).invert()

  /* One tick. `s`: speed m/s over the ground, `back` whether the feet step
     backward, `twist` how far the step is turned from the hips, mode, vy,
     `yaw`/`pitch` the way of the aim from the body's own, `ready` whether the
     rifle is up, `sights`, `kick` 0..1, `reload` 0..1 or -1, `tuck` 0..1,
     `impact` of a landing this tick, `hold` how the gun is held: 'pistol', 'hip', or
     as a rifle is, `seat` where he sits, if he does
     (afloat/models.js, SEATS); `crouch`, `prone` 0 to 1 and `side` -1 to 1,
     how he stands and leans (stance.js), already eased. */
  function step(s, dt, first = false) {
    const ease1 = (key,to,rate,down1 = rate) => state[key] = first ? to : state[key]+(to-state[key])*(1-Math.exp(-(to > state[key] ? rate : down1)*dt))
    state.time += dt
    const ground = s.mode === 'ground' || s.mode === 'land', swim = ease1('swim',s.mode === 'swim' ? 1 : 0,6)
    const air = ease1('air',ground || s.mode === 'swim' ? 0 : 1,11,16)
    const move = ease1('move',ground ? smooth(.15,1.2,s.speed) : state.move > .3 ? .8 : 0,10)
    const run = ease1('run',smooth(1.7,6.2,s.speed),8)
    // Out of the water the gun is his again at once: `swim` dies away for
    // minutes before it is nothing at all.
    const ready = ease1('ready',s.ready && s.mode !== 'swim' && swim < .3 ? 1 : 0,13,5.5), sights = ease1('sights',s.sights ? 1 : 0,12,9)
    ease1('twist',s.twist,10)
    ease1('tuck',s.tuck,12,8)
    ease1('vy',s.vy,14)
    ease1('lean',clamp((s.push ?? 0)*.02,-.12,.16),6)
    if (s.impact > 0) state.land = Math.max(state.land,clamp((s.impact-3)/16,.12,1))
    state.land *= Math.exp(-5.2*dt)
    const yaw = state.yaw = s.yaw, pitch = state.pitch = s.pitch
    // A step is as long as the clip's own; between the two, in between.
    const stride = lerp(poses.clips.walk.stride,poses.clips.run.stride*.93,run)*scale
    state.phase = wrap1(state.phase+(s.back ? -1 : 1)*s.speed*dt/stride*(ground ? 1 : .25))

    // Lying down leaves nothing of the crouch it goes through.
    const prone = (s.prone ?? 0)*(1-swim), low = (s.crouch ?? 0)*(1-prone)*(1-swim)*(1-air), side2 = (s.side ?? 0)*(1-prone)*(1-swim)
    state.haul = wrap1(state.haul+(s.back ? -1 : 1)*Math.min(s.speed,1.6)*dt*.95)

    // The legs and the hips, off the clips.
    pose.fill(0)
    const g = 1-air, land = clamp(state.land*1.1,0,1)*g, still = (1-move)*g*(1-swim)
    const w = {idle:still*(1-land),land:still*land+move*g*land*.35*(1-swim),walk:move*(1-run)*g*(1-swim),run:move*run*g*(1-swim),air:air*(1-swim)}
    const go = 1-(move*g*land*.35)
    loop('idle',state.time*.22,w.idle)
    keyed('land',0,w.land)
    loop('walk',state.phase,w.walk*go)
    loop('run',state.phase+lag,w.run*go)
    keyed('air',clamp(-state.vy,-12,20),w.air*.62)
    loop('walk',.12,w.air*.38)
    const crawl = ease1('crawl',s.mode === 'swim' ? smooth(.4,1.8,s.speed) : 0,3.5)
    if (swim > .001) state.stroke = wrap1(state.stroke+dt*lerp(.62,clamp(.52+.10*s.speed,.6,1.3),crawl))
    loop('swim',.56,swim)
    const total = w.idle+w.land+(w.walk+w.run)*go+w.air+swim
    for (let i = 0; i < pose.length; i++) pose[i] /= total || 1
    solve(plan,pose,J,0,scale)
    const lift = -(stand.idle*w.idle+stand.land*w.land+stand.walk*w.walk+stand.run*w.run)-swim*.34
    for (const p of spots) p.y += lift
    // A shouldered rifle steadies the hips, and spreads and bends the legs.
    const steady = ready*still, crouch = ready*g*(1-swim)*(.035+.03*sights)
    const hip = spots[id.hip], stepped = state.twist
    if (crouch > .001 || Math.abs(stepped) > .01 || steady > .01 || low > .001) {
      const c = Math.cos(stepped), q = Math.sin(stepped)
      const ankles = legs.map(l => {
        const a = spots[l.foot].clone(), mx = l.side*.125, x = a.x-mx, z = a.z-hip.z
        a.x = mx+x*c+z*q
        a.z = hip.z-x*q+z*c
        // Feet apart, the left one ahead.
        a.x += steady*l.side*.05
        a.z += steady*l.side*.13
        // Crouched and still he is on one knee, the right one, by the heel.
        a.x += low*l.side*.035
        a.z = lerp(a.z,l.side > 0 ? .27 : -.27,low*still)
        if (l.side < 0) a.y += .075*low*still
        return a
      })
      hip.y -= crouch*(1-low)
      hip.y = lerp(hip.y,lerp(.55,.47,still),low)
      hip.z -= .05*low
      for (const [k,l] of legs.entries()) {
        follow(l.upper)
        const foot = q4.copy(turns[l.foot]).premultiply(q2.setFromAxisAngle(Y,stepped*.5+steady*(l.side < 0 ? -.45 : 0)*(1-low)))
        if (l.side < 0) foot.multiply(q2.setFromAxisAngle(X,.75*low*still))
        leg(l,ankles[k],pole.set(Math.sin(stepped*.45)+l.side*.12,0,Math.cos(stepped*.45)),foot.clone())
      }
    }

    // Down on his belly: the feet out behind, turned out; at a crawl one knee
    // after the other is drawn up along the ground.
    const crept = prone*smooth(.12,.5,s.speed), haul = state.haul*TURN
    if (prone > .001) {
      hip.lerp(e1.set(.03*Math.sin(haul)*crept,.17+.05*Math.sin(Math.PI*prone)*(1-prone),-.16),prone)
      turns[id.hip].slerp(q1.setFromAxisAngle(X,1.50).premultiply(q2.setFromAxisAngle(Y,.16*Math.sin(haul)*crept)),prone)
      for (const [k,l] of legs.entries()) {
        follow(l.upper)
        const draw = crept*(.5+.5*Math.sin(haul+(k ? Math.PI : 0)))
        on.set(l.side*(.20+.12*draw),.085,-.16-(l.a+l.b)*lerp(.965,.62,draw))
        ankle.copy(spots[l.foot]).lerp(on,prone)
        // On the inside of the boot, the toes out.
        flat.copy(turns[l.foot]).slerp(q1.setFromAxisAngle(Y,l.side*.75).multiply(q2.setFromAxisAngle(X,1.45)),prone)
        pole.set(l.side*lerp(.12,1.1,prone),lerp(0,-.25,prone)*(1-draw),lerp(1,.35*draw,prone))
        leg(l,ankle.clone(),pole,flat.clone())
      }
    }

    // In the water: upright, treading, or flat on it at the crawl.
    if (swim > .001) {
      const t = state.stroke*TURN, bob = .025*Math.sin(t*2)*(1-crawl)
      e1.set(0,lerp(.31+bob,SURFACE-.04,crawl),lerp(-.04,-.30,crawl))
      hip.lerp(e1,swim)
      const roll = .20*Math.sin(t)*crawl
      turns[id.hip].slerp(q1.setFromAxisAngle(X,lerp(.16,PRONE[0],crawl)).multiply(q2.setFromAxisAngle(Y,roll)),swim)
      for (const [k,l] of legs.entries()) {
        follow(l.upper)
        const a = t+k*Math.PI, beat = Math.sin(t*3+k*Math.PI)
        // Each foot its own ring under him; at the crawl, a quick flutter.
        ankle.set(l.side*(.17+.11*Math.cos(a)),-.66+.10*Math.sin(a),.12+.15*Math.sin(a)).add(spots[l.upper])
        on.set(l.side*.03,-(l.a+l.b)*.955,.10+.15*beat).applyQuaternion(turns[id.hip]).add(spots[l.upper])
        ankle.lerp(on,crawl)
        ankle.lerp(on.copy(spots[l.foot]),1-swim)
        flat.copy(turns[id.hip]).multiply(q1.setFromAxisAngle(X,lerp(.45+.3*Math.sin(a),1.15-.25*beat,crawl)))
        flat.slerp(turns[l.foot],1-swim)
        pole.set(l.side*lerp(.7,.05,crawl),0,1).applyQuaternion(turns[id.hip])
        leg(l,ankle.clone(),pole,flat.clone())
      }
    }

    // Seated: the hips on the seat and the feet where it has them, and at the
    // helm the hands on the wheel, with the rifle on his back.
    if (s.seat) bench = s.seat
    const sit = ease1('sit',s.seat && swim < .6 ? 1 : 0,9,7), steer = sit > .5 && !!bench.hands && ready < .5
    if (sit > .001) {
      const wide = bench.spread ?? .12
      hip.x = lerp(hip.x,bench.hip[0],sit); hip.y = lerp(hip.y,bench.hip[1],sit); hip.z = lerp(hip.z,bench.hip[2],sit)
      for (const [k,l] of legs.entries()) {
        ankle.copy(spots[l.foot]).lerp(on.fromArray(bench.feet[k]),sit)
        flat.copy(turns[l.foot]).slerp(q1.setFromAxisAngle(Y,l.side*wide*.35),sit)
        follow(l.upper)
        leg(l,ankle,pole.set(l.side*wide,.35*sit,1),flat)
      }
    }

    // The chest between the clip's own and square to the target.
    // A throw: `wind` 0 to 1 is how far back the arm is, `fling` 0 to 1, or
    // -1, how much of it is over. The shoulders wind up with it, and follow.
    const cuts = (s.slash ?? -1) >= 0, f = cuts ? s.slash : s.fling ?? -1, tossing = ease1('toss',s.wind > 0 || f >= 0 && f < .74 ? 1 : 0,15,9)
    const one1 = s.hold === 'one', side1 = one1 || s.hold === 'pistol', hip1 = s.hold === 'hip'
    // How the stride swings him: +1 with the left foot ahead, -1 the right.
    const sway = clamp((spots[legs[0].foot].z-spots[legs[1].foot].z)*1.25,-1,1)*move*g*(1-swim)
    const hurry = ease1('hurry',ground && !s.ready && !s.back && !tossing1(s) ? smooth(6,8.2,s.speed) : 0,7,10)
    const swing = f < 0 ? 0 : smooth(.06,.52,f)*(1-smooth(.72,1,f)), wound = f < 0 ? s.wind ?? 0 : 1-smooth(.06,.40,f)
    // Standing, the whole body throws: back on the right foot, then a step
    // ahead onto the left, and over it.
    const heave = tossing*(1-move)*g*(1-swim)*(sit > .01 ? 0 : 1)*(1-Math.max(low,prone))
    if (heave > .001) {
      const gone = f < 0 ? 0 : smooth(.05,.42,f), ahead = heave*(f < 0 ? .45*wound : 1-smooth(.80,1,f)*.6)
      const ankles = legs.map(l => spots[l.foot].clone())
      on.set(Math.sin(yaw),0,Math.cos(yaw))
      hip.addScaledVector(on,heave*lerp(-.11*wound,.15,gone))
      hip.y -= heave*(.045+.05*Math.sin(Math.PI*clamp(f < 0 ? .3*wound : f,0,1)))
      turns[id.hip].premultiply(q1.setFromAxisAngle(Y,heave*(yaw*.5-.42*wound+.40*swing)))
      for (const [k,l] of legs.entries()) {
        const front = l.side > 0, step = front ? .34*ahead : -.20*heave
        ankles[k].addScaledVector(on,step)
        ankles[k].x += l.side*.05*heave
        // The left foot is off the floor for the step, the right heel after.
        if (front) ankles[k].y += .10*heave*Math.sin(Math.PI*clamp(f < 0 ? 0 : f/.30,0,1))
        else ankles[k].y += .085*heave*gone
        follow(l.upper)
        const foot = turns[l.foot].clone().premultiply(q1.setFromAxisAngle(Y,heave*(yaw*.6+(front ? .05 : -.55+.35*gone))))
        if (!front) foot.multiply(q1.setFromAxisAngle(X,.60*heave*gone))
        leg(l,ankles[k],pole.set(l.side*.15+Math.sin(yaw)*heave,0,1),foot)
      }
    }
    const kick = s.kick, breath = Math.sin(state.time*1.7)*.006*(1-move)
    const lean = lerp(.03+.09*run*move,.09+.05*move,ready)+.17*hurry+state.lean+.05*sights+.28*land+low*lerp(.55,.20,still)*(1-.35*ready)+(sit > .001 ? bench.lean*sit*(1-ready) : 0)
    const square = Math.max(ready,tossing), hold = lerp(lerp(.25,.80,move),1,square)*(1-swim)
    chest.setFromAxisAngle(Y,(yaw-lerp(side1 ? .10 : hip1 ? .38 : BLADE,.12,tossing))*square+(-.62*wound*tossing+.62*swing)+sway*(.10+.14*run+.06*hurry)*(1-ready))
    chest.multiply(q1.setFromAxisAngle(X,lean+pitch*.62*ready+breath-kick*.035-.22*wound*tossing+.40*swing))
    chest.multiply(q1.setFromAxisAngle(Z,-.05*ready-.12*wound*tossing+.10*swing-.05*sway*run*(1-ready)))
    // Leaning out he goes over from the hips up.
    if (side2) {
      chest.premultiply(q1.setFromAxisAngle(e1.set(Math.sin(yaw),0,Math.cos(yaw)),.50*side2))
      hip.addScaledVector(e1.set(-Math.cos(yaw),0,Math.sin(yaw)),.07*side2)
    }
    // On his elbows, the chest up off the ground, higher to look up.
    if (prone > .001) {
      q1.setFromAxisAngle(Y,yaw*.55+.10*Math.sin(haul)*crept).multiply(q2.setFromAxisAngle(X,1.16+clamp(pitch,-.6,.3)*.45-kick*.02))
      chest.slerp(q1,prone)
    }
    // Without the rifle up, the shoulders swing with the stride, by half.
    const chest0 = q4.copy(turns[id.spine_03]).slerp(chest,Math.max(hold,prone,Math.abs(side2),low*.8))
    chest.copy(chest0)
    const hips = turns[id.hip]
    look.setFromAxisAngle(Y,yaw*square+(s.glance ?? 0)*(1-square))
    look.multiply(q1.setFromAxisAngle(X,pitch*lerp(.35,.92,ready)+.06*ready-kick*.02+.05*hurry))
    look.multiply(q1.setFromAxisAngle(Z,.13*ready+.06*sights))
    if (side2) look.premultiply(q1.setFromAxisAngle(e1.set(Math.sin(yaw),0,Math.cos(yaw)),.22*side2))
    // Lying, the head is up, and he looks ahead.
    if (prone > .001) look.slerp(q1.setFromAxisAngle(Y,yaw).multiply(q2.setFromAxisAngle(X,.12+pitch*.8)),prone)
    const face = q3.copy(turns[id.head]).slerp(look,Math.max(lerp(.75,1,square),prone)*(1-swim))
    look.copy(face)
    turns[id.spine_01].copy(hips).slerp(chest,.30)
    turns[id.spine_02].copy(hips).slerp(chest,.64)
    turns[id.spine_03].copy(chest)
    turns[id.neck].copy(chest).slerp(look,.5)
    turns[id.head].copy(look)
    turns[id.head_end].copy(look)
    if (swim > .001) {
      // Rolled to the arm that reaches; now and then a breath to the right.
      const t = state.stroke*TURN, roll = .52*Math.sin(t)*crawl, air1 = Math.max(0,Math.sin(t+.35))**2*crawl
      e4.set(lerp(.14,PRONE[1],crawl),roll,0)
      q1.setFromAxisAngle(X,e4.x).multiply(q2.setFromAxisAngle(Y,e4.y))
      chest.slerp(q1,swim)
      q1.setFromAxisAngle(X,lerp(-.02,PRONE[2],crawl)).multiply(q2.setFromAxisAngle(Y,-.75*air1+(s.glance ?? 0)*(1-crawl)))
      look.slerp(q1,swim)
      turns[id.spine_01].copy(hips).slerp(chest,.34)
      turns[id.spine_02].copy(hips).slerp(chest,.68)
      turns[id.spine_03].copy(chest)
      turns[id.neck].copy(chest).slerp(look,.55)
      turns[id.head].copy(look)
      turns[id.head_end].copy(look)
    }
    for (const l of arms) turns[l.clavicle].copy(chest)
    for (const i of torso) follow(i)
    for (const l of arms) follow(l.upper)

    // The rifle: slung across the chest, or into the shoulder.
    chestAt.compose(e1.copy(spots[id.spine_03]),q1.copy(chest).multiply(restQ[id.spine_03]),ONE)
    held.multiplyMatrices(chestAt,restEase).decompose(easeAt,easeTurn,scaleOut)
    // At ease on the move the muzzle hangs a little closer in.
    dir.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    if (s.point) {
      e1.copy(POCKET).sub(at[id.spine_03]).applyQuaternion(chest).add(spots[id.spine_03])
      e2.subVectors(s.point,e1)
      if (e2.length() > 2.2) dir.lerp(e2.normalize(),.999).normalize()
    }
    const reload = s.reload, busy = reload < 0 ? 0 : smooth(0,.12,reload)*(1-smooth(.86,1,reload))
    side.crossVectors(Y,dir).normalize()
    up.crossVectors(dir,side)
    aimTurn.setFromRotationMatrix(basis.makeBasis(side,up,dir))
    // Too close to a wall the muzzle goes up; a reload tips the rifle over.
    aimTurn.multiply(q1.setFromAxisAngle(X,+.72*state.tuck-.30*busy-kick*.016))
    aimTurn.multiply(q1.setFromAxisAngle(Z,-.42*busy))
    aimAt.copy(POCKET).sub(at[id.spine_03]).applyQuaternion(chest).add(spots[id.spine_03])
    aimAt.y += .012+.022*sights-.05*busy
    aimAt.addScaledVector(dir,-.030*kick)
    aimAt.sub(e1.copy(STOCK).applyQuaternion(aimTurn))
    aimAt.addScaledVector(dir,.03*busy-.12*state.tuck)
    if (side1) {
      // Both arms out before the eyes; at ease, low before the belt.
      e2.copy(OUT).setZ(OUT.z-.10*busy-.16*state.tuck-.022*kick)
      e2.y -= .10*busy
      aimAt.copy(spots[id.head]).addScaledVector(side,e2.x).addScaledVector(up,e2.y).addScaledVector(dir,e2.z)
      aimAt.sub(e1.copy(arms[1].at).applyQuaternion(aimTurn))
      easeTurn.copy(chest).multiply(DOWN1)
      easeAt.copy(LOW).applyQuaternion(chest).add(spots[id.spine_03]).sub(e1.copy(arms[1].at).applyQuaternion(easeTurn))
    } else if (hip1) {
      aimAt.copy(HIP).applyQuaternion(q2.setFromAxisAngle(Y,yaw)).add(spots[id.spine_03]).addScaledVector(dir,-.02*kick)
      easeTurn.copy(chest).multiply(q2.setFromAxisAngle(X,.62)).multiply(q2.setFromAxisAngle(Y,.35))
      easeAt.copy(HIP).setY(HIP.y-.03).applyQuaternion(chest).add(spots[id.spine_03])
    }
    // At a sprint it comes up across the chest, and rides with the shoulders.
    if (hurry > .001 && !side1 && !hip1) {
      e2.copy(PORT).applyQuaternion(chest).add(spots[id.spine_03])
      e2.addScaledVector(X,-.035*sway)
      e2.y += .018*Math.cos(state.phase*TURN*2)
      easeAt.lerp(e2,smooth(0,1,hurry))
      easeTurn.slerp(q1.copy(chest).multiply(PORTED).multiply(q2.setFromAxisAngle(X,.07*sway)),smooth(0,1,hurry))
    }
    // For the throw the left hand takes it out of the way.
    if (tossing > .001 && !side1) easeAt.addScaledVector(e2.set(.13,-.03+.10*wound,.05).applyQuaternion(chest),tossing)
    // A pistol goes with the arm that has it, back and forth.
    const pump = side1 ? smooth(.35,.9,run)*move*g*(1-smooth(0,.5,ready))*(1-tossing) : 0
    if (pump > .001) {
      const w = pumped(1,sway,chest,e4)
      q1.copy(chest).multiply(q2.setFromAxisAngle(X,-.25-.45*(sway*.5+.5)))
      easeTurn.slerp(q1,pump)
      easeAt.lerp(e1.copy(arms[1].at).applyQuaternion(easeTurn).negate().add(w),pump)
    }
    // Lying down the gun is always before him, laid over a little at a crawl.
    const raise = Math.max(smooth(0,1,ready),prone)*(1-smooth(0,1,tossing))
    if (prone > .001) {
      const at1 = prone*(1-smooth(0,1,ready))
      aimAt.y = Math.max(aimAt.y,.16*prone)
      aimAt.addScaledVector(dir,.03*at1+.05*Math.sin(haul)*crept*(1-ready)).y -= .05*at1
      aimTurn.multiply(q1.setFromAxisAngle(Z,-.55*at1*crept))
    }
    gunAt.lerpVectors(easeAt,aimAt,raise)
    gunAt.addScaledVector(Z,.05*Math.sin(Math.PI*raise))
    gunTurn.copy(easeTurn).slerp(aimTurn,raise)
    if (reload >= 0 && raise < .5) gunTurn.multiply(q1.setFromAxisAngle(X,-.15*busy))
    gun.compose(gunAt,gunTurn,ONE)
    out.back.multiplyMatrices(chestAt,back3).multiply(SLUNG)
    if (swim > .5 || steer) gun.copy(out.back)

    if (swim < .5) {
      // The hands on it.
      for (const [k,l] of arms.entries()) {
        wrists[k].copy(l.at).applyQuaternion(gunTurn).add(gunAt)
        hands[k].copy(gunTurn).multiply(l.turn)
      }
      // Shouldered, the left hand comes round under the handguard.
      q1.setFromAxisAngle(Z,hip1 ? .95 : -.95*raise)
      under1.copy(arms[0].at).sub(BORE).applyQuaternion(q1).add(BORE)
      if (hip1) under1.add(OVER)
      wrists[0].copy(under1).applyQuaternion(gunTurn).add(gunAt)
      hands[0].copy(gunTurn).multiply(q1).multiply(arms[0].turn)
      // The left hand takes the handguard as far out as it reaches.
      const l = arms[0]
      for (let slide = 0; slide > -.14 && spots[l.upper].distanceTo(wrists[0]) > l.a+l.b+.06; slide -= .02)
        wrists[0].copy(under1).setZ(under1.z+slide-.02).applyQuaternion(gunTurn).add(gunAt)
      if (side1) {
        // Round the right one: that hand's own hold, in a mirror.
        wrists[0].copy(CUP).applyQuaternion(gunTurn).add(gunAt)
        q1.copy(arms[1].turn).multiply(back[arms[1].hand])
        hands[0].copy(gunTurn).multiply(q2.set(q1.x,-q1.y,-q1.z,q1.w)).multiply(restQ[l.hand])
        // Running, or throwing, the left one is free.
        const free = one1 ? 1 : Math.max(pump,tossing*(1-pump))
        if (free > .001) {
          if (tossing > pump) e4.set(.10,-.16+.18*wound,.36).applyQuaternion(chest).add(spots[l.upper])
          else pumped(0,-sway,chest,e4)
          wrists[0].lerp(e4,free)
          q3.copy(chest).multiply(e0.setFromAxisAngle(X,-.25-.45*(.5-sway*.5)))
          hands[0].slerp(q3.multiply(q2).multiply(restQ[l.hand]),free)
        }
      }
      out.magazine = true
      mag.copy(gun)
      if (reload >= 0) {
        on.copy(ON_MAG)
        // Pulled down out of the well, and back up into it.
        const out1 = smooth(.16,.27,reload)*(1-smooth(.62,.74,reload))
        on.y -= .13*out1
        on.applyQuaternion(gunTurn).add(gunAt)
        pouch.copy(POUCH).sub(at[id.spine_02]).applyQuaternion(turns[id.spine_02]).add(spots[id.spine_02])
        const away = smooth(.27,.42,reload)*(1-smooth(.46,.64,reload)), on1 = smooth(.02,.15,reload)*(1-smooth(.80,.96,reload))
        on.lerp(pouch,away)
        wrists[0].lerp(on,on1)
        hands[0].slerp(hold1.copy(gunTurn).multiply(arms[0].turn),on1)
        out.magazine = reload < .30 || reload > .45
        if (reload > .16 && reload < .74) {
          magHand.compose(wrists[0],hold1.copy(gunTurn).multiply(arms[0].turn),ONE)
          mag.multiplyMatrices(magHand,magBack)
        }
      }
      out.grip.copy(gunTurn)
      // The rifle hangs from the left hand, and the right throws.
      pole.set(-.62,-.72,-.32)
      if (pump > .001) pole.lerp(e4.set(-.30,-.35,-1),pump)
      pole.applyQuaternion(chest)
      if (tossing > .001) {
        const k = f < 0 ? 0 : 3*clamp((f-.04)/.62,0,1), n0 = Math.min(2,Math.floor(k)), t = k-n0
        const path = cuts ? SLASH : THROW, bends = cuts ? BENDS : ELBOW, P = n => path[clamp(n,0,3)]
        // A smooth way through the four.
        on.set(0,0,0)
        for (const [n,c] of [[n0-1,-.5*t+t*t-.5*t*t*t],[n0,1-2.5*t*t+1.5*t*t*t],[n0+1,.5*t+2*t*t-1.5*t*t*t],[n0+2,-.5*t*t+.5*t*t*t]]) on.addScaledVector(P(n),c)
        q1.setFromAxisAngle(Y,yaw).multiply(q2.setFromAxisAngle(X,pitch*.35))
        on.applyQuaternion(q1).add(spots[arms[1].upper])
        // From the ground the arm comes over the side, not through it.
        if (prone > .001) on.y = Math.max(on.y,.10)
        const mine = smooth(0,1,tossing)
        // On its way up from the grip it goes round, not through, the chest.
        on.addScaledVector(e1.set(-.16,-.05,.10).applyQuaternion(q1),Math.sin(Math.PI*mine)*(f < 0 ? 1 : 0))
        wrists[1].lerp(on,mine)
        e4.copy(bends[n0]).lerp(bends[n0+1],t).applyQuaternion(q1)
        pole.lerp(e4,mine)
        // Palm ahead, the fingers up, then down over the ball.
        if (cuts) q1.multiply(q2.setFromAxisAngle(Y,-.35+.55*k)).multiply(q2.setFromAxisAngle(X,.35+.25*k))
        else q1.multiply(q2.setFromAxisAngle(Y,-1.1*(1-clamp(k/2,0,1)))).multiply(q2.setFromAxisAngle(X,-1.75+.62*k))
        hands[1].slerp(hold1.copy(q1).multiply(arms[1].turn),mine)
        out.grip.slerp(q1,mine)
      }
      out.reach.set(.03,-.005,.085).applyQuaternion(out.grip)
      if (steer) for (const [k,l] of arms.entries()) {
        // Both as the right one holds the rifle's grip, the left in a mirror.
        wrists[k].fromArray(bench.hands[k])
        hands[k].setFromAxisAngle(Z,-bench.grip[1]).multiply(q1.setFromAxisAngle(X,bench.grip[0])).multiply(arms[1].turn).multiply(q1.copy(back[arms[1].hand]))
        if (l.side > 0) hands[k].set(hands[k].x,-hands[k].y,-hands[k].z,hands[k].w)
        hands[k].multiply(restQ[l.hand])
        pole.set(-.75,-.65,-.10)
      }
      out.palm = arms[1].hand
      // The elbows rest out to the sides, on the ground.
      if (prone > .001) { pole.lerp(e4.set(-.95,-.42,-.15),prone*(1-tossing)); wrists[0].y = Math.max(wrists[0].y,.05*prone) }
      arm(arms[1],wrists[1],e0.copy(hands[1]).multiply(back[arms[1].hand]),pole)
      arm(arms[0],wrists[0],e0.copy(hands[0]).multiply(back[arms[0].hand]),steer ? pole.set(.75,-.65,-.10) : pole.set(.30,-.94,.05).lerp(e4.set(.30,-.35,-1),pump).applyQuaternion(chest).lerp(e4.set(.85,-.52,-.10),prone))
    } else {
      mag.copy(gun)
      out.magazine = true
      for (const [k,l] of arms.entries()) {
        const a = state.stroke*TURN+k*Math.PI, S = spots[l.upper]
        on.set(l.side*(.24+.13*Math.cos(a*2)),-.27+.035*Math.sin(a*2),.30+.05*Math.sin(a)).applyQuaternion(chest)
        // The right arm reaches as he rolls to it, the left half a turn on.
        const c = around(wrap1(state.stroke+.25+k*.5),e4)
        on.lerp(e1.set(l.side*c.z,c.x,c.y).applyQuaternion(chest),crawl).add(S)
        pole.set(l.side*lerp(.8,.75,crawl),lerp(-.35,.15,crawl),lerp(-.35,-.85,crawl)).applyQuaternion(chest)
        arm(l,on,null,pole,true)
      }
    }

    for (let i = 0; i < n; i++) matrices[i].compose(e1.copy(at[i]).applyQuaternion(turns[i]).negate().add(spots[i]),turns[i],ONE)
    // Where the soles are, and the one that has just come down: 1 left, -1 right.
    out.strike = 0
    for (const [k,l] of legs.entries()) {
      out.soles[k].set(0,-.1,.05).applyQuaternion(turns[l.foot]).add(spots[l.foot])
      const low1 = spots[l.foot].y-SOLE.foot < .035 || spots[l.ball].y-SOLE.ball < .02
      if (low1 && !down[k] && ground && s.speed > .4 && !first) out.strike = l.side
      down[k] = low1
    }
    return out
  }
  // Where the wrist of a pumping arm is, `ahead` -1 to 1.
  const pumped = (k, ahead, chest, into) => {
    into.lerpVectors(PUMP[0],PUMP[1],ahead*.5+.5)
    into.x *= arms[k].side
    return into.applyQuaternion(chest).add(spots[arms[k].upper])
  }
  // A smooth ring through the stroke.
  function around(share, into) {
    const n1 = STROKE.length, k = share*n1, i = Math.floor(k), t = k-i, P = j => STROKE[(j+n1)%n1]
    into.set(0,0,0)
    for (const [j,c] of [[i-1,-.5*t+t*t-.5*t*t*t],[i,1-2.5*t*t+1.5*t*t*t],[i+1,.5*t+2*t*t-1.5*t*t*t],[i+2,-.5*t*t+.5*t*t*t]]) into.addScaledVector(P(j),c)
    return into
  }
  const tossing1 = s => s.wind > 0 || (s.fling ?? -1) >= 0 || (s.slash ?? -1) >= 0
  const back3 = rest[id.spine_03].clone().invert(), e0 = Q()
  return {step,out,id,at,parents,order}
}
const fx = V(), fy = V(), fz = V(), basis = new Matrix4()
