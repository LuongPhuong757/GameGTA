// The island at the bridge's far end, and the lighthouse on it: a white
// tower with red bands on a stone plinth, its keeper's houses under it, and
// after dark a beam that goes round over the bay.
import {AdditiveBlending,Color,ConeGeometry,DoubleSide,Group,Mesh,ShaderMaterial} from 'three'
import {Site,STREET,WATER,piece,plant,iron} from '../sights/kit.js'
import {rng} from '../../world/batch.js'
import {LIGHT,ISLE,SPAN} from './layout.js'

const white = {color:0xf2ede2,kind:'ceramic',glow:-.25}, red = {color:0xb23a2c,kind:'ceramic',glow:-.2}, stone = {color:0xa89c88,kind:'stone'}, tile = {color:0xa9593a,kind:'tar'}, glass = {color:0xffe2a4,kind:'light',glow:-1.9}, path = {color:0xb7ab98,kind:'stone'}, wood = {color:0x4a3426,kind:'wood'}
export const LAMP = 58

export function lighthouse() {
  const S = new Site(false), trees = [], rnd = rng(511)
  S.at(LIGHT[0],STREET,LIGHT[1],Math.PI*1.15,() => {
    S.drum(0,0,0,5,15,stone,{sides:20,top:14}); S.drum(0,5,0,3,9.5,stone,{sides:20,top:8.6})
    // The tower, drawn in bands, solid in the same.
    const h = 44, n = 5, r = f => 6.2-2.4*f
    for (let i = 0; i < n; i++) S.drum(0,8+h*i/n,0,h/n,r(i/n),i%2 ? red : white,{sides:24,top:r((i+1)/n)})
    for (let i = 0; i < 6; i++) { const a = i*2.4, y = 13+i*6.4, q = r((y-8)/h)+.05; S.near.push(0,0,0,a); S.near.box(0,y,q,1,1.9,.24,wood); S.near.box(0,y+.1,q+.08,.7,1.5,.2,glass); S.near.pop() }
    S.drum(0,8+h,0,1,6,stone,{sides:20}); S.drum(0,53,0,5.6,2.7,glass,{sides:12}); S.drum(0,58.6,0,3.4,3.7,red,{sides:14,top:.5})
    for (let i = 0; i < 20; i++) { const a = i*Math.PI/10, b = a+Math.PI/10, p = (a,y) => [5.7*Math.sin(a),y,5.7*Math.cos(a)]; S.near.rod(p(a,53),p(a,54.2),.07,iron,4); S.near.rod(p(a,54.2),p(b,54.2),.07,iron,4) }
    for (let i = 0; i < 8; i++) { const a = i*Math.PI/4; S.near.rod([2.8*Math.sin(a),53,2.8*Math.cos(a)],[2.8*Math.sin(a),58.6,2.8*Math.cos(a)],.12,iron,4) }
    S.near.rod([0,62,0],[0,65,0],.12,iron,5,.03)
    S.bulb(0,55.8,0,2.6,0xffe7b0,1.3)
  })
  // The keepers' houses.
  for (const [u,v,w,d,yaw] of [[-29,-10,15,8,.4],[4,-32,11,8,-.5]]) S.at(LIGHT[0]+u,STREET,LIGHT[1]+v,yaw,() => {
    S.mass(0,0,0,w,5.4,d,white); S.gable(w,d,5.4,3,tile,white)
    for (let i = 0; i < 3; i++) { const x = ((i+.5)/3-.5)*w; for (const s of [1,-1]) { S.near.box(x,2.6,s*(d/2+.04),1.1,1.6,.12,i === 1 && s > 0 ? wood : glass); S.near.box(x,1.7,s*(d/2+.1),1.4,.14,.3,stone) } }
    S.bulb(0,4,d/2+.6,.3,0xffc27c,1)
  })
  // The road on from the bridge.
  const from = SPAN.z+SPAN.to, points = [[SPAN.x,from-6],[SPAN.x+4,from+60],[SPAN.x+30,from+130],[LIGHT[0]-12,LIGHT[1]-14]]
  for (let i = 0; i+1 < points.length; i++) { const [a,c] = [points[i],points[i+1]]; S.both(b => b.beam([a[0],STREET+.1,a[1]],[c[0],STREET+.1,c[1]],i ? 9 : 14,.2,path,[0,1,0])) }
  for (let i = 0; i < 40; i++) { const a = rnd()*6.28, l = 40+rnd()*84, x = ISLE.x+Math.cos(a)*l, z = ISLE.z+Math.sin(a)*l; if (Math.abs(x-ISLE.x-10) > 44 && points.every(p => Math.hypot(p[0]-x,p[1]-z) > 24) && Math.hypot(x-LIGHT[0],z-LIGHT[1]) > 34) plant(trees,rnd,x,STREET,z,8+rnd()*6,Math.floor(rnd()*7)) }
  return piece('Lighthouse',S,trees,{plain:false,centre:[LIGHT[0],0,LIGHT[1]],reach:900,extra:ctx => { ctx.light?.(LIGHT[0],STREET+12,LIGHT[1],40,0xffd9a0,1); return [beam(ctx)] }})
}

// Two shafts of light from the lamp, only after dark.
function beam(ctx) {
  const material = new ShaderMaterial({name:'Lighthouse beam',transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{night:ctx.u.night,hue:{value:new Color(1,.86,.6)}},
    vertexShader:'varying float far;varying vec3 n,e;void main(){far=uv.y;vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'uniform float night;uniform vec3 hue;varying float far;varying vec3 n,e;void main(){float edge=abs(dot(normalize(e),normalize(n)));gl_FragColor=vec4(hue*far*far*edge*edge*.34*night,1.);}'})
  const turn = new Group(), length = 620
  for (const s of [1,-1]) { const g = new ConeGeometry(26,length,24,1,true).translate(0,-length/2,0).rotateX(s*Math.PI/2); const m = new Mesh(g,material); m.frustumCulled = false; m.userData.dynamic = true; m.castShadow = false; turn.add(m) }
  turn.name = 'Lighthouse beam'
  turn.position.set(LIGHT[0],STREET+55.8,LIGHT[1])
  turn.userData.dynamic = true
  ctx.tick(t => { turn.visible = ctx.u.night.value > .05; turn.rotation.y = t*.35 })
  return turn
}
