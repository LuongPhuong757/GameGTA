// The officer in chapter 3 who makes off with the papers: one of the city's
// people (friend.js) in a long pale coat and a peaked cap, a case under his arm,
// so that he is not taken for a soldier from afar. He stands behind the shut
// gate of the jetty once Kền is down, looks back at whoever comes, and runs out
// along it to his boat while the
// gate is seen to (a beat's `officer`: 'runs'), and sits in her stern as she
// makes off ('aboard'), till she goes up. He is there to be seen: rounds pass
// him by. All of it follows from the beat and its clock, on every machine alike.
import * as T from 'three'
import {createPerson} from './friend.js'
import {SEATS} from '../afloat/models.js'
import {along,road} from '../quarry.js'
import {OFFICER} from './marina.js'

const PACE = 6.3, WAIT = 3.4, SEEN = 230, STERN = SEATS.boat[4], SEAT = [STERN.at[0],STERN.at[1]+.08,STERN.at[2]-.2], WAY = road(OFFICER), LAST = WAIT+WAY.long/PACE

// Where he is: {s: metres along his way}, 'aboard', or null. `t`: for how many
// seconds he has been running; `sails`: whether she has left her berth.
export function officerAt(beat, t, sails = false, sunk = false) {
  if (['down','gone','dead'].includes(beat?.rival)) return {s:0}
  if (beat?.officer === 'runs' || beat?.officer === 'aboard' && !sails && t < LAST) return {s:Math.min(WAY.long,Math.max(0,(t-WAIT)*PACE))}
  return beat?.officer === 'aboard' && !sunk ? 'aboard' : null
}

// What he wears, on the joints of pose.js as a body stands at rest: rings
// [y, half its width, half its depth] about an axis, or boxes. Parts: 0 the
// cap's cloth, 1 its band, 2 brass, 3 the coat, 4 the case, 5 pale cotton.
const COAT = [
  [2,0,.045,1,[[1.70,.1,.125],[1.765,.106,.13]]],[2,0,.05,0,[[1.765,.106,.13],[1.80,.15,.165],[1.83,.148,.162],[1.85,.09,.1],[1.852,0,0]]],
  [1,0,.03,3,[[1.53,.1,.11],[1.5,.21,.145],[1.42,.24,.162],[1.3,.215,.172],[1.1,.21,.168],[1.0,.215,.168]]],[0,0,.035,3,[[1.08,.205,.16],[.94,.215,.175],[.8,.225,.18]]],
  ...[1,-1].flatMap(s => [[s > 0 ? 3 : 6,s*.1,.02,3,[[.93,.12,.15],[.7,.135,.155],[.5,.15,.165]]],[s > 0 ? 9 : 12,s*.19,.005,3,[[1.46,.06,.075],[1.3,.074,.082],[1.08,.074,.078]]],[s > 0 ? 10 : 13,s*.2,0,3,[[1.1,.072,.076],[.95,.066,.07],[.83,.06,.064]]]])]
const BOXES = [[2,0,1.708,.2,.17,.014,.1,0],[2,0,1.79,.212,.035,.035,.012,2],[1,.3,1.1,.06,.09,.3,.42,4],[1,.3,1.255,.06,.095,.02,.1,2],[1,0,1.25,.187,.02,.3,.008,2]]
const ROUND = 14
export function garment(rounds, boxes) {
  const pos = [], nor = [], tag = [], index = []
  for (const [joint,cx,cz,part,rings] of rounds) {
    const first = pos.length/3
    rings.forEach(([y,rx,rz],i) => {
      const [y0,x0] = rings[Math.max(0,i-1)], [y1,x1] = rings[Math.min(rings.length-1,i+1)], up = (x1-x0)*Math.sign(y0-y1 || 1), high = Math.abs(y1-y0) || .001
      for (let k = 0; k <= ROUND; k++) {
        const a = k/ROUND*Math.PI*2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c,s,up/high)
        pos.push(cx+c*rx,y,cz+s*rz); nor.push(c/l,-up/high/l,s/l); tag.push(joint,part)
      }
    })
    for (let i = 0; i < rings.length-1; i++) for (let k = 0; k < ROUND; k++) { const a = first+i*(ROUND+1)+k, b = a+ROUND+1; index.push(a,b,a+1,a+1,b,b+1) }
  }
  for (const [joint,x,y,z,w,h,d,part] of boxes) {
    const box = new T.BoxGeometry(w,h,d).translate(x,y,z), first = pos.length/3
    pos.push(...box.attributes.position.array); nor.push(...box.attributes.normal.array)
    for (let k = 0; k < box.attributes.position.count; k++) tag.push(joint,part)
    for (const k of box.index.array) index.push(first+k)
    box.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('tag',new T.Float32BufferAttribute(tag,2))
  g.setIndex(index)
  return g
}

export const outfit = () => garment(COAT,BOXES)
// A mesh in these cloths, and the joints it hangs on.
export function dressed(ctx, geometry, name) {
  const joints = Array.from({length:16},() => new T.Matrix4())
  const mesh = new T.Mesh(geometry,new T.ShaderMaterial({name,side:T.DoubleSide,uniforms:{night:ctx.u.night,sun:ctx.u.sun,joints:{value:joints}},
    vertexShader:'attribute vec2 tag; uniform mat4 joints[16]; varying vec3 n_; varying float part_; void main(){ mat4 m=joints[int(tag.x+.5)]; part_=tag.y; n_=mat3(m)*normal; gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }',
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){ vec3 n=normalize(n_)*(gl_FrontFacing?1.:-1.); if(n.y<-.99)n=vec3(0.,1.,0.);
  vec3 base=part_<.5?vec3(.05,.065,.12):part_<1.5?vec3(.42,.05,.04):part_<2.5?vec3(.62,.46,.14):part_<3.5?vec3(.50,.46,.37):part_<4.5?vec3(.10,.055,.03):vec3(.98,.88,.70);
  gl_FragColor=vec4(base*(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.5,night),1.); }`}))
  Object.assign(mesh,{name,visible:false,frustumCulled:false})
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {mesh,joints}
}

export function createOfficer(ctx, {feet, boats = () => null, beats}) {
  // His own body is a clerk's: a white shirt, dark trousers (bodies.js, w-b06).
  const person = createPerson(ctx,15,0), {actor} = person, {mesh,joints} = dressed(ctx,outfit(),'Officer')
  const p = new T.Vector3(), first = beats.findIndex(b => b.officer === 'runs')
  let t = 0, clock = 0, y = -19.2, shown = 0, go = 0, at = -1, there = false
  function hide() { if (there) { person.hide(); mesh.visible = false } there = false; shown = 0 }
  return {person,at:p,get shown() { return there },
    step(dt, now, eye) {
      clock += dt
      const beat = now.done ? null : beats[now.at], fleet = boats(), b = fleet?.fleet.at(-1) ?? null
      // He runs on from the one beat into the next; who comes in by then finds
      // him aboard.
      if (beat?.officer === 'runs') t = at !== now.at || Math.abs(t+dt-now.clock) > 1 ? now.clock : t+dt
      else if (beat?.officer === 'aboard') t = at === now.at || beats[at]?.officer === 'runs' ? t+dt : LAST
      at = now.at
      const o = now.at < first && !beat?.rival ? null : officerAt(beat,t,!!b && Math.abs(b.f) > 1.5,!b || b.sunk >= 0)
      if (!o || !person.ready) return hide()
      const was = there
      if (o === 'aboard') {
        fleet.aboard(b,SEAT,p)
        y = p.y
        actor.yaw = b.yaw
        go = 0
      } else {
        const w = along(WAY,o.s)
        if (!was) y = -19.2
        y += ((feet.below(w.x,y+1,w.z,3.4)?.y ?? y)-y)*(was ? 1-Math.exp(-16*dt) : 1)
        p.set(w.x,y,w.z)
        const to = o.s > 0 ? w.yaw : Math.atan2(eye.x-w.x,eye.z-w.z)
        actor.yaw = was ? actor.yaw+Math.atan2(Math.sin(to-actor.yaw),Math.cos(to-actor.yaw))*(1-Math.exp(-11*dt)) : to
        go += ((o.s > 0 && o.s < WAY.long ? 1 : 0)-go)*(1-Math.exp(-9*dt))
        if (go > .98) go = 1; else if (go < .02) go = 0
      }
      const l = Math.hypot(p.x-eye.x,p.z-eye.z)
      if (l > SEEN) return hide()
      there = true
      shown = Math.min(1,shown+dt*2)
      actor.stride = 2.5
      actor.phase = (actor.phase+go*PACE*dt/2.5)%1
      const sits = o === 'aboard'
      Object.assign(actor,{x:p.x,y:p.y,z:p.z,distance:l*l,coverage:shown,role:sits ? 'sit' : 'wait',seatHeight:sits ? STERN.hip[1]-.08 : undefined,posture:0,
        // Over his shoulder now and then, at those who come after him.
        glance:go ? Math.max(0,Math.sin(clock*1.7)-.5)*1.9 : 0})
      person.draw(clock,'jog',go)
      if (sits) person.shade.visible = false
      person.joints(joints)
      mesh.visible = shown > .5
    },
    reset() { hide(); at = -1; t = 0; go = 0 }}
}
