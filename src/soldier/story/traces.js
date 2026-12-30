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
import {CORNER} from './corner.js'
import {picture} from '../../again.js'

// How far off they are still drawn, and how near a car stops whoever walks into it.
export const SEEN = 130
// [x, y, z, w, h, d, stuff]: 0 dark, 1 yellow, 2 grey, 3 wood, 4 pale, 5 rust, 6 cloth, 7 red, 8 skin.
const barrel = (x, z, lying = false) => lying ? [[x,.3,z,.9,.58,.58,1],[x-.2,.3,z,.05,.62,.62,0],[x+.2,.3,z,.05,.62,.62,0],[x+.46,.3,z,.02,.44,.44,0]]
  : [[x,.45,z,.58,.9,.58,1],[x,.3,z,.62,.04,.62,0],[x,.62,z,.62,.04,.62,0],[x,.91,z,.5,.03,.5,0],[x,.46,z+.3,.3,.2,.01,4]]
const tape = (x, y, w, h) => [x,y,.075,w,h,.012,4]
// The prints of a small shoe, one after another from here to there.
const steps = (x0, z0, x1, z1, n) => Array.from({length:n},(_,k) => { const t = k/(n-1), l = Math.hypot(x1-x0,z1-z0), s = (k%2 ? .11 : -.11)/l; return [x0+(x1-x0)*t+(z1-z0)*s,.006,z0+(z1-z0)*t-(x1-x0)*s,.085,.01,.2,0] })
const DESK = [[0,.74,0,1.06,.04,.6,3],...[[-.47,-.24],[.47,-.24],[-.47,.24],[.47,.24]].map(([x,z]) => [x,.36,z,.05,.72,.05,3])]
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
  blankets:[[0,1.0,-.55,1.1,.1,.42,6],[0,1.09,-.55,1.06,.08,.4,4],[0,1.17,-.55,1.1,.08,.42,5],[0,1.25,-.55,1.04,.08,.4,6],[0,1.33,-.55,1.08,.08,.4,2]],
  // In a room someone was taken from: a chair thrown over, two cups on the end
  // of the table that stands there, and the prints of a small shoe that go out.
  room:[[.3,.24,.2,.44,.44,.05,3],[.52,.44,.22,.05,.05,.92,3],[.52,.06,.22,.05,.05,.92,3],[.02,.44,.22,.42,.04,.04,3],[.02,.06,.22,.42,.04,.04,3],[.52,.25,.66,.03,.4,.12,3],
    ...[[-.62,.1],[-.6,-.38]].flatMap(([x,z]) => [[x,.99,z,.09,.12,.09,4],[x,1.045,z,.07,.012,.07,0],[x+.06,.995,z,.04,.07,.02,4]]),...steps(.9,.5,2.5,2.4,6),...steps(1.0,-.2,2.2,1.5,4)],
  // A small old screen on a table, still on; what is on it: `corner`, below.
  screen:[[0,.02,-.1,.3,.04,.24,0],[0,.24,-.05,.54,.42,.1,0],[0,.24,-.2,.4,.32,.24,0],[.2,.055,.005,.03,.02,.02,1],[.13,.055,.005,.03,.02,.02,2],[-.3,.02,.12,.03,.03,.5,0]],
  // A flood siren on its post: the drum, a horn at either end, and the crank.
  siren:[[0,.05,0,.7,.1,.7,0],[0,.7,0,.12,1.3,.12,2],[0,1.5,0,.62,.4,.4,7],[0,1.5,0,.64,.08,.42,4],...[-1,1].flatMap(s => [[s*.38,1.5,0,.16,.5,.5,7],[s*.52,1.5,0,.14,.66,.66,7],[s*.6,1.5,0,.02,.56,.56,0]]),
    [0,1.3,.26,.06,.06,.16,0],[0,1.2,.34,.05,.3,.05,2],[0,1.07,.42,.05,.05,.2,1],[0,1.0,-.08,.4,.26,.02,4],[0,1.03,-.093,.28,.03,.006,0],[0,.97,-.093,.2,.03,.006,0]],
  // A chair with cut ropes about it, and what is left of them on the ground.
  chair:[[0,.45,0,.46,.05,.44,3],...[[-.2,-.19],[.2,-.19],[-.2,.19],[.2,.19]].map(([x,z]) => [x,.22,z,.05,.44,.05,3]),[-.2,.72,-.2,.05,.56,.05,3],[.2,.72,-.2,.05,.56,.05,3],[0,.9,-.2,.42,.14,.04,3],[0,.7,-.2,.42,.08,.04,3],
    [-.2,.6,-.2,.09,.05,.09,4],[.2,.6,-.2,.09,.05,.09,4],[-.2,.12,.19,.09,.04,.09,4],[.2,.12,.19,.09,.04,.09,4],[.42,.015,.3,.5,.03,.03,4],[.62,.015,.42,.03,.03,.26,4],[-.36,.015,.42,.03,.03,.44,4],[-.24,.015,.6,.26,.03,.03,4]],
  // A typed sheet, signed and sealed, pinned to a canvas wall; it looks along -z.
  order:[[0,0,0,.3,.42,.012,4],[0,.15,-.008,.2,.022,.004,0],...[.09,.05,.01,-.03].map(y => [0,y,-.008,.23,.009,.004,0]),[-.05,-.1,-.008,.1,.012,.004,0],[.08,-.13,-.008,.07,.07,.004,7],[0,.195,-.012,.02,.02,.02,1]],
  // Names in two rows on a long sheet, on a board; and two small
  // tables: a sheet under a harbour lamp, and an open book with a bundle of
  // envelopes. They look along -z.
  names:[[-.36,.98,.03,.05,1.96,.05,3],[.36,.98,.03,.05,1.96,.05,3],[0,1.4,.02,.72,1.02,.02,3],[0,1.4,0,.62,.92,.012,4],[0,1.8,-.008,.34,.026,.004,0],...Array.from({length:20},(_,k) => k).flatMap(k => [-.15,.15].map(x => [x+.012*((k*7)%3-1),1.72-.036*k,-.008,.2-.02*((k*5+(x > 0 ? 2 : 0))%4),.011,.004,0])),[-.28,1.83,-.012,.022,.022,.02,7],[.28,1.83,-.012,.022,.022,.02,7]],
  lamp:[...DESK,[-.12,.765,-.04,.3,.012,.42,4],[-.12,.773,-.2,.2,.004,.02,0],...[-.13,-.08,-.03,.02].map(z => [-.12,.773,z,.23,.004,.009,0]),[-.06,.773,.1,.08,.004,.07,7],
    [.3,.79,.05,.22,.06,.22,0],[.3,.93,.05,.15,.22,.15,1],...[[-.09,-.09],[.09,-.09],[-.09,.09],[.09,.09]].map(([x,z]) => [.3+x,.93,.05+z,.018,.24,.018,0]),[.3,1.07,.05,.24,.05,.24,0],[.3,1.13,.05,.09,.08,.09,0]],
  book:[...DESK,[-.17,.775,-.02,.26,.03,.38,4],[.1,.775,-.02,.26,.03,.38,4],[-.035,.77,-.02,.03,.03,.4,5],...[-.16,-.11,-.06,-.01,.04,.09].flatMap(z => [-.17,.1].map(x => [x,.793,z,.2,.004,.009,0])),
    ...[0,1,2,3,4].map(k => [.36+.01*(k%2),.775+.022*k,.02,.2,.018,.28,k%2 ? 4 : 2]),[.36,.83,.02,.03,.13,.3,7]],
  // A white launch with a red cross on her cabin, her bow along +z.
  launch:[[0,.22,-.4,2.5,.9,7.2,2],[0,.24,3.5,1.9,.86,1.1,2],[0,.27,4.3,1.1,.78,.8,2],[0,.7,-.4,2.66,.12,7.3,4],[0,.72,3.5,2.0,.12,1.2,4],[0,.74,4.35,1.2,.12,.9,4],[0,.5,-.4,2.56,.12,7.22,7],
    [0,1.4,-1.7,2.0,1.35,3.2,4],[0,2.12,-1.7,2.2,.1,3.4,4],[0,1.72,-1.7,2.03,.42,2.9,0],[0,1.72,-1.7,1.7,.42,3.23,0],[0,2.6,-1.9,.08,.9,.08,0],[0,2.75,-1.9,.9,.06,.06,0],
    ...[-1,1].flatMap(s => [[s*1.03,1.14,-.6,.02,.5,.16,7],[s*1.03,1.14,-.6,.02,.16,.5,7],[s*1.22,1.0,1.6,.04,.5,.04,0],[s*1.22,1.0,3,.04,.5,.04,0],[s*1.22,1.24,2.3,.04,.04,1.5,0],[s*1.3,.35,-2.6,.16,.5,.5,0],[s*1.3,.35,1.2,.16,.5,.5,0]]),
    // Where she was hit.
    ...[[.3,-2],[.42,-1.2],[.28,.1],[.36,.9]].map(([y,z]) => [-1.27,y,z,.02,.08,.08,0])],
  // Behind the windows of a bus, seven who sit close together (../breaks.js, bus).
  seated:[-4.2,-3.3,-1.9,-.3,1.2,1.95,3.1].flatMap((x,k) => { const low = (k%3)*.05-(k === 2 ? .16 : 0); return [-1,1].flatMap(s => [[x,1.84+low/2,s*1.272,.44,.24+low,.012,[6,5,2,3,6,2,5][k]],[x,2.08+low,s*1.272,.17,.23,.014,8],[x+s*.01,2.2+low,s*1.273,.2,.09,.016,k%3 === 1 ? 2 : 0]]) })
}
const paint = ctx => new T.ShaderMaterial({name:'Story trace',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
  vertexShader:'attribute float part; varying vec3 n_,p_; varying float part_; void main(){ part_=part; p_=position; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_; varying float part_;
void main(){ vec3 n=normalize(n_);
  vec3 base=part_<.5?vec3(.075,.08,.09):part_<1.5?vec3(.58,.40,.07):part_<2.5?vec3(.33,.35,.37):part_<3.5?vec3(.20,.14,.09):part_<4.5?vec3(.66,.62,.52):part_<5.5?vec3(.27,.12,.07):part_<6.5?vec3(.20,.27,.36):part_<7.5?vec3(.52,.05,.04):vec3(.44,.30,.21);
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
// A still of a street corner as a camera on a mast has it (corner.js), its lines and its number over it.
function still() {
  const c = Object.assign(document.createElement('canvas'),{width:256,height:192}), g = c.getContext('2d'), map = new T.CanvasTexture(c), image = new Image()
  map.colorSpace = T.SRGBColorSpace
  image.onload = () => {
    g.drawImage(image,0,0,256,192)
    g.fillStyle = 'rgba(0,10,14,.28)'
    for (let y = 0; y < 192; y += 3) g.fillRect(0,y,256,1)
    g.fillStyle = '#dff4ea'; g.font = '600 13px Barlow,sans-serif'; g.fillText('CAM 14',10,20)
    map.needsUpdate = true
  }
  picture(image,CORNER)
  return map
}
export const SIGN = ['ĐÓN NGƯỜI','CÒN Ở LẠI']

// One of these by itself, for a chapter's own doings to put about.
export function thing(ctx, kind) {
  const mesh = new T.Mesh(shape(SHAPES[kind]),paint(ctx))
  mesh.name = 'Story '+kind
  mesh.visible = false
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return mesh
}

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
    if (kind === 'screen') {
      const glass = new T.Mesh(new T.PlaneGeometry(.46,.345),new T.MeshBasicMaterial({map:still(),color:new T.Color(1.9,1.9,1.9)}))
      glass.name = 'Story trace screen'
      glass.position.set(0,.25,.003)
      glass.userData.dynamic = true
      root.add(glass)
    }
    if (kind === 'car') {
      const sign = new T.Mesh(new T.PlaneGeometry(.62,.31),new T.MeshBasicMaterial({map:sheet(SIGN),color:0xb8b4aa}))
      sign.name = 'Story trace sign'
      sign.position.set(.28,1.12,1.02)
      sign.rotation.x = -.5
      sign.userData.dynamic = true
      root.add(sign)
      // One of the city's own small cars; its lamps have gone out (coda.js).
      ctx.kit?.then(kit => {
        if (!kit?.meshes.hatch) return
        const m = one.car = copies(ctx,'Story trace car',vehicleGeometry(kit,'hatch',0),kit.vehiclePaint ??= vehiclePaint(ctx,kit),1,['coat','travel','movement'])
        root.updateMatrixWorld(true)
        m.setMatrixAt(0,root.matrixWorld)
        m.geometry.attributes.coat.setXYZW(0,.62,.60,.52,.2)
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
