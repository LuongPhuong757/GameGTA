// What a chapter puts on the pavement: a gas meter, a radio case and a
// transmitter mast, of boxes in the city's plain light, with a lamp on each.
import * as T from 'three'

// What the meter reads, in lamps, on both faces of it: 0.00.
const ZERO = [-1,1].flatMap(f => [[-.12,.09],[.01,.09],[.125,.09]].flatMap(([x,w]) => [[x-w/2,1.28,.018,.17],[x+w/2,1.28,.018,.17],[x,1.365,w,.018],[x,1.195,w,.018]]).concat([[-.055,1.195,.02,.02]]).map(([x,y,w,h]) => [f*x,y,f*.148,w,h,.008,3]))
// [x, y, z, w, h, d, stuff]: 0 dark metal, 1 yellow paint, 2 grey, 3 lamp,
// 4 paper, 5 canvas.
const PARTS = {
  // A small trailer with the company's drums under its open cover.
  cargo:[[0,.55,0,1.7,.12,2.9,0],[0,.95,-1.4,1.7,.7,.06,2],[-.83,.95,0,.06,.7,2.9,2],[.83,.95,0,.06,.7,2.9,2],[-.86,.32,.2,.16,.62,.62,0],[.86,.32,.2,.16,.62,.62,0],[0,.5,1.9,.1,.1,1,0],
    ...[-.42,.42].flatMap(x => [-.95,-.1,.75].map(z => [x,1.0,z,.6,.8,.6,1])),...[-.42,.42].map(x => [x,1.42,.75,.24,.03,.24,3])],
  meter:[[0,.04,0,.62,.08,.5,0],[0,.55,0,.1,.95,.1,2],[0,1.2,0,.56,.62,.26,1],[0,1.28,.135,.4,.26,.02,0],[0,1.28,-.135,.4,.26,.02,0],...ZERO,[0,1.03,.135,.4,.05,.02,0],
    [0,1.55,0,.62,.06,.32,0],[.2,1.76,0,.035,.4,.035,2],[.2,1.97,0,.13,.05,.13,2],[-.18,.3,0,.16,.34,.16,0]],
  case:[[0,.2,0,.92,.4,.56,0],[0,.41,0,.96,.04,.6,2],[0,.66,-.27,.92,.48,.06,0],[-.2,.47,.02,.4,.1,.34,2],[-.2,.53,.02,.3,.02,.2,3],
    [.25,.47,.02,.3,.12,.3,0],[.4,1.05,-.2,.02,1.3,.02,2],[-.47,.2,0,.04,.12,.2,1],[.47,.2,0,.04,.12,.2,1]],
  mast:[[0,.05,0,1.1,.1,1.1,0],[0,.55,0,.62,.9,.44,1],[0,.72,.23,.42,.22,.02,3],[0,2.6,0,.12,3.4,.12,2],[0,4.3,0,1.2,.06,.06,2],[0,3.8,0,.8,.06,.06,2],
    [-.55,4.4,0,.05,.6,.05,0],[.55,4.4,0,.05,.6,.05,0],[0,4.75,0,.05,.9,.05,2],[0,5.25,0,.13,.13,.13,3],[.42,.25,.2,.2,.3,.26,0]],
  // A switch cabinet, its doors open on a row of levers, and what it feeds.
  breaker:[[0,.06,0,1.5,.12,.7,0],[0,1.02,-.05,1.4,1.8,.5,2],[0,1.96,-.05,1.5,.08,.6,0],[-.93,1.02,.38,.06,1.7,.5,2],[.93,1.02,.38,.06,1.7,.5,2],[0,1.02,.205,1.24,1.62,.02,0],
    ...[-.42,-.14,.14,.42].flatMap(x => [[x,1.3,.24,.16,.34,.06,1],[x,1.36,.32,.05,.22,.1,0]]),[-.3,.62,.23,.4,.22,.03,3],[.32,.62,.23,.34,.3,.03,1],[0,2.2,-.05,.1,.42,.1,0],[-.45,2.2,-.05,.1,.42,.1,0],[.45,2.2,-.05,.1,.42,.1,0]],
  // The cabinet all that is broadcast runs through, its face to the north: the
  // sets behind glass, the lever that shuts the microphone off, and on top of it
  // the horn that says out loud what goes out.
  mic:[[0,.06,0,1.7,.12,.8,0],[0,.95,.06,1.6,1.7,.56,2],[0,1.84,.06,1.7,.08,.68,0],[0,1.3,-.235,1.44,.78,.03,0],...[-.5,-.2,.1].flatMap(x => [[x,1.46,-.26,.22,.2,.03,3],[x,1.16,-.26,.2,.05,.04,2]]),[0,1.75,-.24,1.5,.06,.04,4],
    [.5,1.3,-.26,.3,.62,.05,1],[.5,1.4,-.35,.07,.34,.14,0],[.5,1.57,-.42,.2,.08,.08,4],[-.4,.5,-.235,.6,.44,.03,1],[.4,.5,-.235,.6,.44,.03,1],[-.38,1.06,-.29,.24,.3,.015,4],[-.38,1.2,-.3,.1,.04,.03,0],
    [0,2.1,.1,.09,.5,.09,0],[0,2.5,.34,.2,.2,.3,0],...[[.06,.3,.2],[-.1,.5,.18],[-.24,.72,.14],[-.35,.98,.1]].flatMap(([z,r,d]) => [[0,2.5,z,r,r*.62,d,4],[0,2.5,z,r*.62,r,d,4]]),
    ...[[-.405,.8,2],[-.415,.5,0]].flatMap(([z,r,k]) => [[0,2.5,z,r,r*.62,.02,k],[0,2.5,z,r*.62,r,.02,k]]),[0,2.5,-.43,.2,.2,.04,3],[-.8,2.3,.2,.03,.9,.03,2]],
  // A bomb: a steel case, its lid up, tubes in a row, the clock and the wires.
  bomb:[[0,.17,0,.86,.34,.56,0],[0,.36,0,.9,.04,.6,2],[0,.62,-.3,.86,.52,.05,0],[0,.62,-.265,.74,.4,.02,2],...[-.28,-.17,-.06].map(x => [x,.45,.04,.09,.14,.42,1]),[-.17,.53,.04,.36,.03,.06,0],
    [.24,.44,-.06,.3,.12,.24,0],[.24,.51,-.06,.22,.02,.12,3],...[.12,.2,.28,.36].map((x,k) => [x,.41,.18,.025,.04,.2,k%2 ? 1 : 2]),[-.45,.2,0,.05,.12,.2,1],[.45,.2,0,.05,.12,.2,1],[.38,.95,-.3,.02,.5,.02,2],[.38,1.22,-.3,.06,.06,.06,3]],
  // A stand with a sheet of rules on its sloping top, under a small lamp.
  panel:[[0,.04,0,.8,.08,.56,0],[-.3,.52,0,.07,.96,.3,0],[.3,.52,0,.07,.96,.3,0],...[0,1,2,3,4].map(k => [0,1.0+k*.13,.14-k*.07,1.0,.14,.08,2]),[0,1.53,-.09,.84,.07,.03,1],...[0,1,2,3].map(k => [k%2 ? -.1 : 0,1.06+k*.13,.17-k*.07,k%2 ? .6 : .8,.03,.02,0]),
    [0,1.58,-.34,.06,.8,.06,0],[0,1.97,-.2,.7,.06,.3,0],[0,1.93,-.2,.56,.03,.16,3]],
  // The valves of a canal's gates: two pipes, a wheel, and the row of levers.
  valve:[[0,.05,0,1.5,.1,.8,0],[-.5,.62,-.14,.24,1.1,.24,2],[.5,.62,-.14,.24,1.1,.24,2],[0,1.02,-.14,1.3,.2,.2,2],[-.5,1.2,-.14,.34,.06,.34,0],[.5,1.2,-.14,.34,.06,.34,0],
    [-.5,1.34,-.14,.05,.26,.05,0],[-.5,1.47,-.14,.5,.05,.06,1],[-.5,1.47,-.14,.06,.05,.5,1],[0,.62,.12,.86,.5,.2,0],...[-.3,-.1,.1,.3].map((x,k) => [x,k%2 ? .78 : .6,.26,.05,.24,.08,1]),[.5,1.47,-.14,.12,.12,.12,3],[0,.9,.24,.6,.04,.03,3]],
  // A safe on a skid, as they were about to drag it off, a lock in its door;
  // and its second lock, on a post of its own with a cable from it.
  safe:[[0,.06,0,1.5,.12,1.1,1],[0,.86,0,1.15,1.48,.86,0],[0,.86,.44,.98,1.3,.05,2],[0,.86,.475,.88,1.18,.02,0],[-.2,1.0,.5,.3,.3,.06,2],[-.2,1.0,.54,.09,.09,.05,1],[.24,.9,.51,.07,.42,.07,2],[.24,1.28,.49,.24,.14,.03,3],[-.51,.5,.47,.06,.2,.06,2],[-.51,1.25,.47,.06,.2,.06,2]],
  lock:[[0,.04,0,.62,.08,.5,0],[0,.55,0,.14,1.0,.14,2],[0,1.18,.02,.62,.56,.26,0],[-.12,1.18,.16,.28,.28,.05,2],[-.12,1.18,.2,.09,.09,.05,1],[.19,1.26,.16,.16,.12,.03,3],[.19,1.06,.16,.16,.1,.02,1],[.3,.1,-.1,.05,.05,1.2,0]],
  // A lacquered chest, its lid up, and the open book on it.
  ledger:[[0,.22,0,.9,.4,.5,0],[0,.43,0,.94,.03,.54,1],[0,.03,0,.96,.06,.56,1],[0,.7,-.27,.9,.5,.04,0],[0,.7,-.245,.7,.04,.02,1],
    [-.15,.47,.04,.28,.05,.38,2],[.15,.47,.04,.28,.05,.38,2],[0,.455,.04,.62,.02,.42,0],[.36,.5,.04,.05,.1,.05,3]],
  // A marksman's notebook, open on his satchel, above the grass; his pencil by it.
  notebook:[[0,.1,0,.52,.2,.36,5],[0,.2,-.13,.54,.03,.12,0],[-.2,.15,.185,.05,.12,.02,1],[.2,.15,.185,.05,.12,.02,1],[0,.215,.02,.44,.02,.3,0],[-.108,.235,.02,.2,.025,.27,4],[.108,.235,.02,.2,.025,.27,4],
    ...[-.108,.108].flatMap(x => [0,1,2,3,4].map(k => [x-(k === 4 ? .03 : 0),.249,-.07+k*.042,k === 4 ? .08 : .15,.003,.008,0])),[.27,.215,.05,.018,.018,.2,1]]
}
// Another of the same, for two at once.
PARTS.bomb2 = PARTS.bomb
export const GIRTH = {cargo:1.5,meter:.55,case:.75,mast:.8,breaker:1.05,ledger:.7,safe:.95,lock:.6,bomb:.7,bomb2:.7,panel:.75,valve:1.05,mic:1.15,notebook:0}

export function shape(parts) {
  const pos = [], nor = [], part = [], index = []
  for (const [x,y,z,w,h,d,k] of parts) {
    const box = new T.BoxGeometry(w,h,d).translate(x,y,z), at = pos.length/3
    pos.push(...box.attributes.position.array)
    nor.push(...box.attributes.normal.array)
    for (let i = 0; i < box.attributes.position.count; i++) part.push(k)
    for (const i of box.index.array) index.push(at+i)
    box.dispose()
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('part',new T.Float32BufferAttribute(part,1))
  g.setIndex(index)
  return g
}

export function createProps(ctx) {
  const pulse = {value:0}
  const paint = new T.ShaderMaterial({name:'Story prop',uniforms:{night:ctx.u.night,sun:ctx.u.sun,pulse},
    vertexShader:`attribute float part; varying vec3 n_; varying float part_;
void main(){ part_=part; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float night,pulse; uniform vec3 sun; varying vec3 n_; varying float part_;
void main(){
  vec3 n=normalize(n_);
  if(part_>2.5&&part_<3.5){ gl_FragColor=vec4(mix(vec3(.12,.5,.3),vec3(.45,1.,.66),pulse),1.); return; }
  vec3 base=part_<.5?vec3(.075,.08,.09):part_<1.5?vec3(.62,.40,.05):part_<2.5?vec3(.33,.35,.37):part_<4.5?vec3(.86,.82,.70):vec3(.30,.27,.17);
  float light=.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.5,night),1.);
}`})
  const meshes = Object.fromEntries(Object.entries(PARTS).map(([name,parts]) => {
    const mesh = new T.Mesh(shape(parts),paint)
    mesh.name = 'Story '+name
    mesh.visible = false
    // Drawn once while loading, with the rest of the city's programs.
    mesh.userData.dynamic = true
    ctx.scene.add(mesh)
    return [name,mesh]
  }))
  let clock = 0
  return {meshes,
    // `now` is the director's; whoever walks into one is put beside it.
    step(dt, beats, now, body) {
      clock += dt
      pulse.value = .5+.5*Math.sin(clock*5)
      // One of a kind stands where the story last came to; and a riddle's
      // sheet has a stand of its own (../riddle/roles.js). `till`: gone once its
      // beat is done with. `stands`: it is there from the first, not only once
      // the story has come to it.
      const where = {}
      for (const [k,b] of beats.entries()) for (const [name,at] of [[b.prop,now.places[b.place] ?? (b.stands ? {x:b.on[0],y:b.on[2],z:b.on[1]} : undefined)],[b.panel && (b.panelProp ?? 'panel'),now.places[b.panel]],[b.twin?.prop,now.places[b.twin?.place]]]) if (name) where[name] = (b.till && now.at > k ? null : at) ?? where[name] ?? null
      for (const name in where) {
        const mesh = meshes[name], at = where[name]
        mesh.visible = !!at
        if (!at) continue
        mesh.position.set(at.x,at.y,at.z)
        const dx = body.x-at.x, dz = body.z-at.z, l = Math.hypot(dx,dz), r = GIRTH[name]
        if (l < r && Math.abs(body.y-at.y) < 1.5) { body.x = at.x+(l > .01 ? dx/l : 1)*r; body.z = at.z+(l > .01 ? dz/l : 0)*r }
      }
    }}
}
