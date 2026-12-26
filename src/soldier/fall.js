// A body that has been shot down. From the pose it was in, its joints fall
// as points held together by the lengths of the bones and by how far a
// joint opens, onto the ground and against the walls; the bones are then
// turned to follow them. All in the figure's own frame, as the rig's.
import {Matrix4,Quaternion,Vector3} from 'three'

const V = () => new Vector3(), Q = () => new Quaternion()
const NAMES = ['hip','spine_03','neck','head_end','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r',
  'upperleg_l','lowerleg_l','foot_l','ball_l','upperleg_r','lowerleg_r','foot_r','ball_r']
// How thick each is, over the ground.
const THICK = {hip:.14,spine_03:.15,neck:.10,head_end:.09,hand:.045,lowerarm:.055,upperarm:.10,upperleg:.10,lowerleg:.065,foot:.07,ball:.035}
const G = 14
const same = (a,b) => [[a+'_l',b+'_l'],[a+'_r',b+'_r']]
// Pairs a fixed way apart, and pairs with the least and the most, in shares
// of how far apart they are on a body standing straight.
const RIGID = [['hip','spine_03'],['hip','upperleg_l'],['hip','upperleg_r'],['upperleg_l','upperleg_r'],['spine_03','neck'],
  ['spine_03','upperarm_l'],['spine_03','upperarm_r'],['neck','upperarm_l'],['neck','upperarm_r'],['upperarm_l','upperarm_r'],['neck','head_end'],
  ...same('upperarm','lowerarm'),...same('lowerarm','hand'),...same('upperleg','lowerleg'),...same('lowerleg','foot'),...same('foot','ball')]
const LOOSE = [['hip','neck',.86,1.01],['spine_03','upperleg_l',.80,1.12],['spine_03','upperleg_r',.80,1.12],
  ['hip','upperarm_l',.80,1.12],['hip','upperarm_r',.80,1.12],['spine_03','head_end',.86,1.02],
  ['head_end','upperarm_l',.72,1.3],['head_end','upperarm_r',.72,1.3],
  ...same('upperleg','foot').map(p => [...p,.74,.997]),...same('upperarm','hand').map(p => [...p,.42,.997]),
  ...same('lowerleg','ball').map(p => [...p,.86,1.14]),['lowerleg_l','lowerleg_r',.55,3.2],['foot_l','foot_r',.5,5],
  ['spine_03','lowerleg_l',.78,1.05],['spine_03','lowerleg_r',.78,1.05]]

const x = V(), y = V(), z = V(), basis = new Matrix4()
function frame(across, along, into) {
  y.copy(along).normalize()
  x.copy(across).addScaledVector(y,-across.dot(y)).normalize()
  z.crossVectors(x,y)
  return into.setFromRotationMatrix(basis.makeBasis(x,y,z))
}

export function createFall(rig) {
  const {out,id,at,parents,order} = rig, {spots,turns,matrices} = out, n = spots.length
  const P = NAMES.map(name => ({name,i:id[name],r:THICK[name.replace(/_[lr]$/,'')] ?? .06,at:V(),was:V()}))
  const of = Object.fromEntries(P.map(p => [p.name,p]))
  const far = (a,b) => at[id[a]].distanceTo(at[id[b]])
  const rigid = RIGID.map(([a,b]) => [of[a],of[b],far(a,b),far(a,b)])
  const loose = LOOSE.map(([a,b,low,high]) => [of[a],of[b],far(a,b)*low,far(a,b)*high,far(a,b)*low,far(a,b)*high])
  const first = turns.map(Q), delta = turns.map(Q)
  const hip0 = Q(), chest0 = Q(), hips = Q(), chest = Q(), turn = Q(), a = V(), b = V(), d = V()
  // The bones swung to point from their own joint to the next, parents first.
  const swung = ['_l','_r'].flatMap(s => [['upperarm'+s,'lowerarm'+s,'spine_03'],['lowerarm'+s,'hand'+s,'upperarm'+s],
    ['upperleg'+s,'lowerleg'+s,'hip'],['lowerleg'+s,'foot'+s,'upperleg'+s],['foot'+s,'ball'+s,'lowerleg'+s]])
    .map(([bone,to,from]) => ({bone:id[bone],p:of[bone],to:of[to],from:id[from],way:V()}))
  const swing = new Map(swung.map(s => [s.bone,s])), head = V(), gunV = V()
  let age = 0, floor = () => 0, still = 0

  const hipFrame = into => frame(a.subVectors(of.upperleg_l.at,of.upperleg_r.at),b.subVectors(of.spine_03.at,of.hip.at),into)
  const chestFrame = into => frame(a.subVectors(of.upperarm_l.at,of.upperarm_r.at),b.subVectors(of.neck.at,of.spine_03.at),into)

  /* `v`: how the body was moving, `push` what the round gave it (both m/s),
     where it struck, and `ground(x, z)`: the height of the floor. */
  function start(v, push, struck, ground = () => 0) {
    age = still = 0
    floor = ground
    for (const p of P) {
      p.at.copy(spots[p.i])
      d.copy(v).multiplyScalar(.7)
      const near = Math.exp(-3.2*p.at.distanceTo(struck))
      d.addScaledVector(push,.28+1.1*near)
      // Down he goes the way he was hit, the head and the chest ahead.
      if (/spine|neck|head|upperarm/.test(p.name)) d.addScaledVector(push,.45)
      // The legs give way first.
      if (/hip|upperleg/.test(p.name)) d.y -= .8
      if (/lowerleg/.test(p.name)) d.z += .7
      p.was.copy(p.at).addScaledVector(d,-1/60)
    }
    // A joint already past what it opens to starts from there: a runner's
    // folded leg is not flung out.
    for (const c of loose) {
      const l = c[0].at.distanceTo(c[1].at)
      c[2] = Math.min(c[4],l)
      c[3] = Math.max(c[5],l)
    }
    for (let i = 0; i < n; i++) first[i].copy(turns[i])
    hipFrame(hip0).invert()
    chestFrame(chest0).invert()
    for (const s of swung) s.way.subVectors(s.to.at,s.p.at).normalize()
    head.subVectors(of.head_end.at,of.neck.at).normalize()
    gunV.copy(v).multiplyScalar(.6).addScaledVector(push,.3).setY(1)
  }

  const hold = ([p,q,low,high]) => {
    d.subVectors(q.at,p.at)
    const l = d.length() || 1e-6
    if (l >= low && l <= high) return
    d.multiplyScalar((l-(l < low ? low : high))/l*.5)
    p.at.add(d)
    q.at.sub(d)
  }
  const gunTurn = Q(), gunAt = V(), flat = Q(), one = V().set(1,1,1), e = V(), Yup = V().set(0,1,0), Zup = V().set(0,0,1)
  /* One tick. `wall(from, to, r)`: the share of the way that is free. */
  function step(dt, wall = null) {
    age += dt
    if (still < .5) {
      let moved = 0
      for (const p of P) {
        d.subVectors(p.at,p.was).multiplyScalar(.985).clampLength(0,.13)
        // Nothing lifts him again once he is going down.
        if (d.y > .02) d.y = .02
        p.was.copy(p.at)
        p.at.add(d)
        p.at.y -= G*dt*dt
      }
      for (let k = 0; k < 9; k++) {
        for (const c of loose) {
          if (!k) { c[2] += (c[4]-c[2])*.05; c[3] += (c[5]-c[3])*.05 }
          hold(c)
        }
        // The knees bend the way knees do.
        hipFrame(hips)
        a.set(0,0,1).applyQuaternion(turn.copy(hips).multiply(hip0).multiply(first[id.hip]))
        for (const s of ['_l','_r']) {
          const u = of['upperleg'+s].at, l = of['lowerleg'+s], f = of['foot'+s].at
          d.addVectors(u,f).multiplyScalar(.5)
          const ahead = b.subVectors(l.at,d).dot(a)
          // Put right in place, not thrown: the fall gains no speed by it.
          if (ahead < .015) { l.at.addScaledVector(a,(.015-ahead)*.5); l.was.addScaledVector(a,(.015-ahead)*.5) }
        }
        for (const c of rigid) hold(c)
        for (const p of P) {
          const low = floor(p.at.x,p.at.z)+p.r
          if (p.at.y >= low) continue
          p.at.y = low
          // It drags on the ground rather than slides.
          if (k === 8) { p.was.y = p.at.y; p.was.lerp(p.at,age < .7 ? .16 : .42) }
        }
      }
      if (wall) for (const p of [of.hip,of.spine_03,of.head_end]) {
        const free = wall(p.was,p.at,.13)
        if (free < 1) { p.at.lerpVectors(p.was,p.at,Math.max(0,free)); p.was.copy(p.at) }
      }
      for (const p of P) moved = Math.max(moved,p.at.distanceToSquared(p.was))
      still = moved < 2.5e-6 || age > 5 ? still+dt : 0
    }
    pose()
    return still >= .5
  }
  function pose() {
    hipFrame(hips).multiply(hip0)
    chestFrame(chest).multiply(chest0)
    for (const i of order) {
      const p = parents[i], s = swing.get(i)
      if (i === id.hip || p < 0) delta[i].copy(hips)
      else if (i === id.spine_01) delta[i].slerpQuaternions(hips,chest,.33)
      else if (i === id.spine_02) delta[i].slerpQuaternions(hips,chest,.67)
      else if (i === id.spine_03) delta[i].copy(chest)
      else if (i === id.neck || i === id.head) {
        a.copy(head).applyQuaternion(chest)
        b.subVectors(of.head_end.at,of.neck.at).normalize()
        delta[i].setFromUnitVectors(a,b).multiply(chest)
        if (i === id.neck) delta[i].slerp(chest,.5)
      } else if (s) {
        a.copy(s.way).applyQuaternion(delta[s.from])
        b.subVectors(s.to.at,s.p.at).normalize()
        delta[i].setFromUnitVectors(a,b).multiply(delta[s.from])
      } else delta[i].copy(delta[p])
      turns[i].multiplyQuaternions(delta[i],first[i])
    }
    for (const i of order) {
      const p = parents[i]
      if (i === id.hip) spots[i].copy(of.hip.at)
      else if (i === id.upperleg_l || i === id.upperleg_r || i === id.upperarm_l || i === id.upperarm_r) spots[i].copy(of[names[i]].at)
      else if (p >= 0) spots[i].subVectors(at[i],at[p]).applyQuaternion(turns[p]).add(spots[p])
    }
    for (let i = 0; i < n; i++) matrices[i].compose(a.copy(at[i]).applyQuaternion(turns[i]).negate().add(spots[i]),turns[i],one)
  }
  const names = Object.fromEntries(Object.entries(id).map(([name,i]) => [i,name]))
  // The rifle let go: it drops and comes to lie on its side.
  function drop(matrix, dt, begin) {
    if (begin) matrix.decompose(gunAt,gunTurn,e)
    gunV.y -= G*dt
    gunAt.addScaledVector(gunV,dt)
    const low = floor(gunAt.x,gunAt.z)+.035
    if (begin) {
      a.set(0,0,1).applyQuaternion(gunTurn).setY(0)
      flat.setFromAxisAngle(Yup,Math.atan2(a.x,a.z)+.5).multiply(turn.setFromAxisAngle(Zup,Math.PI/2))
    }
    if (gunAt.y < low) { gunAt.y = low; gunV.set(gunV.x*.7,0,gunV.z*.7) }
    gunTurn.slerp(flat,1-Math.exp(-(gunAt.y < low+.25 ? 14 : 3)*dt))
    return matrix.compose(gunAt,gunTurn,one)
  }
  return {start,step,drop,of,get age() { return age }}
}
