// Small things that stand by the way because of what was left undone two or
// three chapters before: seen or not, nobody is sent to them, and what is said
// of one is a line of the chapter's. Each is one mesh, drawn near by only.
//
// A chapter's `traces`: [{kind, x, z, y, yaw, when}], `when` as a beat has it.
import * as T from 'three'
import {copies,sendCopies,vehicleGeometry,vehiclePaint} from '../../render/kit.js'
import {met} from './director.js'
import {shape} from './props.js'
import {HIGH,WIDE} from './chalk.js'

// How far off they are still drawn, and how near a car stops whoever walks into it.
export const SEEN = 130
// [x, y, z, w, h, d, stuff]: 0 dark, 1 yellow, 2 grey, 3 wood, 4 pale, 5 rust, 6 cloth.
const barrel = (x, z, lying = false) => lying ? [[x,.3,z,.9,.58,.58,1],[x-.2,.3,z,.05,.62,.62,0],[x+.2,.3,z,.05,.62,.62,0],[x+.46,.3,z,.02,.44,.44,0]]
  : [[x,.45,z,.58,.9,.58,1],[x,.3,z,.62,.04,.62,0],[x,.62,z,.62,.04,.62,0],[x,.91,z,.5,.03,.5,0],[x,.46,z+.3,.3,.2,.01,4]]
const tape = (x, y, w, h) => [x,y,.075,w,h,.012,4]
const SHAPES = {
  // The firm's drums round a gas meter, one of them over and empty.
  drums:[...[[-1.1,.2],[-.8,-.8],[.3,-1.1],[1.1,-.3]].flatMap(([x,z]) => barrel(x,z)),...barrel(.6,1.2,true),
    [0,.04,0,.62,.08,.5,0],[0,.55,0,.1,.95,.1,2],[0,1.2,0,.56,.62,.26,2],[0,1.28,.135,.4,.26,.02,4],[0,1.55,0,.62,.06,.32,0]],
  // A door like the others (chalk.js), every gap of it stuck over. No mark on it.
  sealed:[[-WIDE/2-.05,HIGH/2,.02,.1,HIGH+.1,.16,0],[WIDE/2+.05,HIGH/2,.02,.1,HIGH+.1,.16,0],[0,HIGH+.07,.02,WIDE+.24,.14,.18,0],[0,.04,.1,WIDE+.2,.08,.3,0],[0,HIGH/2,0,WIDE,HIGH,.09,3],
    [0,1.7,.04,.62,.9,.02,0],tape(-WIDE/2+.03,HIGH/2,.09,HIGH-.1),tape(WIDE/2-.03,HIGH/2,.09,HIGH-.1),tape(0,HIGH-.05,WIDE,.09),tape(0,.13,WIDE,.1),
    tape(0,2.15,.7,.07),tape(0,1.25,.7,.07),tape(-.31,1.7,.07,.94),tape(.31,1.7,.07,.94)],
  // A narrow boat to scull from the stern: a stove, a pot, bowls; the oar trails.
  boat:[[0,.08,0,1.0,.1,3.6,3],[-.55,.3,0,.08,.42,3.5,3],[.55,.3,0,.08,.42,3.5,3],[0,.32,1.85,.9,.44,.1,3],[0,.32,-1.85,.9,.44,.1,3],[0,.42,-.9,1.06,.06,.34,3],[0,.42,.9,1.06,.06,.34,3],
    [0,.26,.1,.42,.26,.42,5],[0,.52,.1,.46,.28,.46,2],[0,.67,.1,.5,.03,.5,0],...[0,1,2,3].map(k => [-.28+.18*k,.49,-.9,.14,.07,.14,4]),[.12,.56,.9,.5,.2,.3,6],[.72,.38,-1.5,.06,.06,2.2,3],
    // Where it was hit, all in a row.
    ...[0,1,2,3,4].map(k => [-.6,.34+.02*(k%2),-1.1+.42*k,.02,.06,.06,0])],
  // On the back seat of the car, up to its windows, and over the lid.
  blankets:[[0,1.0,-.55,1.1,.1,.42,6],[0,1.09,-.55,1.06,.08,.4,4],[0,1.17,-.55,1.1,.08,.42,5],[0,1.25,-.55,1.04,.08,.4,6],[0,1.33,-.55,1.08,.08,.4,2]]
}
const paint = ctx => new T.ShaderMaterial({name:'Story trace',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
  vertexShader:'attribute float part; varying vec3 n_,p_; varying float part_; void main(){ part_=part; p_=position; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_; varying float part_;
void main(){ vec3 n=normalize(n_);
  vec3 base=part_<.5?vec3(.075,.08,.09):part_<1.5?vec3(.58,.40,.07):part_<2.5?vec3(.33,.35,.37):part_<3.5?vec3(.20,.14,.09):part_<4.5?vec3(.66,.62,.52):part_<5.5?vec3(.27,.12,.07):vec3(.20,.27,.36);
  if(part_>2.5&&part_<3.5) base*=.86+.2*fract(sin(floor(p_.y*7.)*12.9)*437.5);
  gl_FragColor=vec4(base*(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,.5,night),1.); }`})

// Written by hand on a sheet behind the glass.
function sheet(words) {
  const c = Object.assign(document.createElement('canvas'),{width:256,height:128}), g = c.getContext('2d')
  g.fillStyle = '#e9e3d2'; g.fillRect(0,0,256,128); g.fillStyle = '#23211e'; g.textAlign = 'center'; g.font = '600 34px "Patrick Hand",Barlow,sans-serif'
  words.forEach((w,k) => { g.save(); g.translate(128,52+k*42); g.rotate(-.03+.02*k); g.fillText(w,0,0,236); g.restore() })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export const SIGN = ['ĐÓN NGƯỜI','CÒN Ở LẠI']

export function createTraces(ctx, list) {
  const stuff = paint(ctx), all = list.map(spec => {
    const {x,z,y = -19.2,yaw = 0,kind} = spec, root = new T.Group(), one = {spec,root,on:false,car:null}
    root.name = 'Story trace '+kind
    root.position.set(x,y,z)
    root.rotation.y = yaw
    const mesh = new T.Mesh(shape(SHAPES[kind === 'car' ? 'blankets' : kind]),stuff)
    mesh.name = 'Story trace'
    mesh.userData.dynamic = true
    root.add(mesh)
    if (kind === 'car') {
      const sign = new T.Mesh(new T.PlaneGeometry(.62,.31),new T.MeshBasicMaterial({map:sheet(SIGN),color:0xb8b4aa}))
      sign.name = 'Story trace sign'
      sign.position.set(.28,1.12,1.02)
      sign.rotation.x = -.5
      sign.userData.dynamic = true
      root.add(sign)
      // One of the city's own small cars, its lamps left on.
      ctx.kit?.then(kit => {
        if (!kit?.meshes.hatch) return
        const m = one.car = copies(ctx,'Story trace car',vehicleGeometry(kit,'hatch',0),kit.vehiclePaint ??= vehiclePaint(ctx,kit),1,['coat','travel','movement'])
        root.updateMatrixWorld(true)
        m.setMatrixAt(0,root.matrixWorld)
        m.geometry.attributes.coat.setXYZW(0,.62,.60,.52,1)
      })
    }
    root.visible = false
    ctx.scene.add(root)
    return one
  })
  let clock = 0
  return {all,step(dt, now, eye) {
    clock += dt
    for (const o of all) {
      const {spec,root} = o
      root.visible = met(spec.when,now.facts) && Math.hypot(spec.x-eye.x,spec.z-eye.z) < SEEN
      if (o.car && o.on !== root.visible) { o.on = root.visible; o.car.count = +o.on; sendCopies(o.car,['coat','travel','movement']) }
      if (spec.kind !== 'boat' || !root.visible) continue
      // Nobody holds her: she turns a little with the river.
      root.position.y = (spec.y ?? -19.2)+.05*Math.sin(clock*.9)
      root.rotation.set(.03*Math.sin(clock*.7),(spec.yaw ?? 0)+.25*Math.sin(clock*.11),.05*Math.sin(clock*1.1+1))
    }
  }}
}
