// The people on foot in a city in plain light: detailed bodies (render/
// kit.js) in place of the drawn ones, hung on the same joints and moved by
// the same poses (pose.js), whose sheet they read.
import {InstancedBufferAttribute,InstancedBufferGeometry,DynamicDrawUsage,Mesh} from 'three'
import {personGeometry,walkerPaint} from '../../render/kit.js'
import {palette} from './wardrobe.js'

// Designs with empty hands, whose poses suit a body that carries nothing.
const women = [8,13,22], men = [9,11,15,19,23]
const bendDecl = /* glsl */`
attribute vec3 stitch;
attribute float seat;
uniform highp sampler2D castSheet;
varying float pedestrian;
mat3x4 pose(float joint){
  ivec2 p=ivec2(int(joint)*3,int(seat));
  return mat3x4(texelFetch(castSheet,p,0),texelFetch(castSheet,p+ivec2(1,0),0),texelFetch(castSheet,p+ivec2(2,0),0));
}
`
const bend = /* glsl */`
mat3x4 skinPose=pose(stitch.x);
if(stitch.z>.004)skinPose=skinPose*(1.-stitch.z)+pose(stitch.y)*stitch.z;
wp=vec4(position,1.)*skinPose;
norm=normalize(vec4(normal,0.)*skinPose);
pedestrian=texelFetch(castSheet,ivec2(58,int(seat)),0).w;
// A shirt in the wearer's own colour, lifted out of the evening's palette.
pigment=mix(texelFetch(castSheet,ivec2(49,int(seat)),0).rgb,vec3(1.),.22);
`
// Keep the opaque pass when the camera passes through a figure.
const finish = /* glsl */`
if(pedestrian<.999&&pedestrian<fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837)))))discard;
`

// Which clothes someone wears, by their number: always the same.
export function attire(a, n) {
  const designs = n%2 ? men : women
  a.design = designs[(n >> 3)%designs.length]
  a.dyes = palette(a.design,(n >> 4)%4)
}
export function bodies(ctx,kit,texture,count) {
  const names = Object.keys(kit.meshes).filter(n => n.startsWith('w-'))
  const material = walkerPaint(ctx,kit,bend,bendDecl,finish,{castSheet:{value:texture}})
  material.fragmentShader = 'varying float pedestrian;\n'+material.fragmentShader
  const sexes = [names.filter(n => kit.meshes[n].woman),names.filter(n => !kit.meshes[n].woman)]
  const draws = new Map(names.map(name => [name,[0,1,2].map(lod => {
    const source = personGeometry(kit,name,lod), g = new InstancedBufferGeometry()
    g.setIndex(source.index)
    for (const [key,a] of Object.entries(source.attributes)) g.setAttribute(key,a)
    g.setAttribute('seat',new InstancedBufferAttribute(new Float32Array(count),1).setUsage(DynamicDrawUsage))
    g.instanceCount = 0
    const mesh = new Mesh(g,material)
    mesh.name = 'Sidewalk • '+name+' · '+lod
    mesh.frustumCulled = false; mesh.userData.dynamic = true; mesh.visible = false
    ctx.scene.add(mesh)
    return mesh
  })]))
  const all = [...draws.values()].flat(), worn = new WeakMap()
  // Who this is, for as long as they are about.
  function wear(a) {
    const n = Math.floor(Math.abs(a.seed*7919+(a.phase0 ?? 0))), sex = n%2, list = sexes[sex]
    const name = list[(n >> 1)%list.length]
    if (a.role === 'walk' || a.role === 'wait' || a.role === 'talk' || a.role === 'jog') attire(a,n)
    worn.set(a,name)
    return name
  }
  return {
    // Before their poses are worked out: each is given a body.
    dress(actors,n) { for (let i = 0; i < n; i++) if (!worn.has(actors[i])) wear(actors[i]) },
    draw(actors,n) {
      for (const m of all) m.geometry.instanceCount = 0
      for (let i = 0; i < n; i++) {
        const a = actors[i], d = a.distance, g = draws.get(worn.get(a))[d < 81 ? 0 : d < 900 ? 1 : 2].geometry
        g.attributes.seat.array[g.instanceCount++] = i
      }
      for (const m of all) {
        const g = m.geometry, seat = g.attributes.seat
        m.visible = g.instanceCount > 0
        if (!m.visible) continue
        seat.clearUpdateRanges(); seat.addUpdateRange(0,g.instanceCount); seat.needsUpdate = true
      }
    }
  }
}
