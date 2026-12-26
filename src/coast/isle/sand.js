// The island's ground: white sand above the water and below it, out over the
// reef to the deep. One mesh, fine along the waterline and coarse elsewhere,
// painted by the shared paint with a photograph of beach sand on it, the
// ripples the wind and the waves leave, and the water's own light and colour
// (sea.js, UNDER). The corals that stand on it are here too.
import * as T from 'three'
import {islandAir} from '../../island/water/index.js'
import {Batch,rng} from '../../world/batch.js'
import {UNDER,FRAME,NOISE} from './sea.js'
import {SHEET,WATER,PLACE,world,ground,inland,lagoon,coral,channel,noise,smooth} from './layout.js'

// The shared paint, taught sand and shallow water.
export function bedPaint(ctx) {
  const material = ctx.material({name:'Coral sand',side:T.FrontSide,aerial:islandAir,finish:UNDER})
  const swap = (a,b) => {
    if (!material.fragmentShader.includes(a)) throw Error('Coral sand: the shared paint has changed: '+a)
    material.fragmentShader = material.fragmentShader.replace(a,() => b)
  }
  swap('void main(){',FRAME+NOISE+'void main(){')
  // Seen through ripples, the bottom swims a little.
  swap('vec3 toCamera=cameraPosition-p;',`
  if(k==13){
    float down=clamp(${(WATER).toFixed(1)}-p.y,0.,3.);
    page+=down*.045*vec2(sin(p.z*2.1+time*1.3)+sin(p.x*1.3-time*.9),cos(p.x*1.9+time*1.1)+sin(p.z*1.1+time*.8));
  }
  vec3 toCamera=cameraPosition-p;`)
  if (ctx.photo) swap('if(k==13&&N.y>.4&&p.y<-18.9)plate=22;','')
  // No brush strokes in the sand: grains, and what is written below.
  swap('int plate=k;','int plate=k;\n  if(k==13)w=vec4(.5,.5,.5,.3);')
  swap('float wash = (','float wash = (k==13?.12:1.)*(')
  // No street lamps out here: the moon lies on the sand after dark.
  if (ctx.clear) swap('vec3 sum=fill*(1.-night)+dim*night+key*facing;','if(k==13)dim=vec3(.050,.058,.078)*(.6+.4*max(0.,n.y))+vec3(.034,.019,.007)*isleCloud(p.xz*.045);\n  vec3 sum=fill*(1.-night)+dim*night+key*facing;')
  swap('vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));',`
  if(k==13){
    vec2 at=isleAt(p.xz);
    float deepB=${(WATER).toFixed(1)}-p.y;
    // Ripples: small ones the wind made on dry sand, in drifts, and broad
    // ones the waves made under water; none where the swash smooths it.
    vec4 drifts=vec4(isleCloud(p.xz*.071),isleCloud(p.xz*.093+40.),isleCloud(p.xz*.055+90.),0.),turnB=vec4(isleCloud(p.xz*.23),isleCloud(p.xz*.27+31.),isleCloud(p.xz*.19+77.),0.);
    float dry=smoothstep(.55,1.05,-deepB)*smoothstep(.42,.60,drifts.r),wetR=smoothstep(.25,.8,deepB)*(1.-smoothstep(3.,7.,deepB));
    vec2 wayB=normalize(vec2(.80,.60)+(turnB.rg-.5)*1.1),wayC=normalize(vec2(.42,.91)+(turnB.gb-.5)*1.3);
    float a1=dot(p.xz,wayB)*48.+turnB.b*16.,a2=dot(p.xz,wayC)*15.+turnB.r*14.;
    float fade1=1.-smoothstep(9.,24.,dist),fade2=1.-smoothstep(35.,95.,dist);
    vec2 leanB=wayB*cos(a1)*.20*dry*fade1+wayC*cos(a2)*.30*wetR*fade2;
    // Footless, but not flat: soft hollows.
    if(dist<40.&&deepB<.1){
      float hollow=isleCloud(p.xz*2.3);
      leanB+=vec2(isleCloud(p.xz*2.3+vec2(.09,0.))-hollow,isleCloud(p.xz*2.3+vec2(0.,.09))-hollow)*1.9*(1.-smoothstep(12.,40.,dist))*smoothstep(-.1,.6,-deepB);
    }
    N=normalize(N-vec3(leanB.x,0.,leanB.y));
    base*=1.+(sin(a2)*.045*wetR*fade2+sin(a1)*.03*dry*fade1);
    // Bits of shell and coral, and the line of weed the tide left.
    float bitB=texture2D(strokeSheet,p.xz*1.9).b*.6+texture2D(strokeSheet,p.xz*3.7+.3).g*.4;
    base*=1.-.16*smoothstep(.68,.76,bitB)*(1.-smoothstep(6.,20.,dist));
    // Grains, while they can be told apart.
    vec2 grainB=floor(p.xz*140.);
    float grain1=fract(sin(dot(mod(grainB,619.),vec2(12.9898,78.233)))*43758.5453),grain2=fract(sin(dot(mod(floor(p.xz*45.),619.),vec2(39.346,11.135)))*24634.6345);
    base*=1.+((grain1-.5)*.16*(1.-smoothstep(1.5,6.,dist))+(grain2-.5)*.07*(1.-smoothstep(5.,14.,dist)))*(1.-.85*smoothstep(0.,.25,deepB));
    base*=1.+(turnB.g-.5)*.10+(drifts.b-.5)*.08;
    base=mix(base,vec3(1.),.45*smoothstep(.73,.80,bitB)*(1.-smoothstep(5.,14.,dist)));
    vec2 soft1=vec2(.5);
    if(deepB<0.&&(vCard.y>0.||deepB>-1.))soft1=vec2(isleCloud(p.xz*1.7+11.),isleCloud(p.xz*1.1+53.));
    float wrack=exp2(-pow((-deepB-.62-(drifts.b-.5)*.24)/.045,2.))*smoothstep(.50,.66,turnB.r*.6+soft1.g*.4);
    base=mix(base,vec3(.42,.35,.25),.42*wrack*(1.-smoothstep(60.,160.,dist)));
    // Litter and shade of green under the palms.
    float litter=vCard.y*smoothstep(.36,.62,turnB.g*.55+soft1.r*.45+.12*vCard.y);
    base=mix(base,vec3(.55,.47,.35)*(.7+.6*soft1.g),.50*litter);
    // Coral and weed over the bottom, where no head stands up from it.
    if(vCard.x>.02&&deepB>.4){
    vec4 heads=vec4(isleCloud(p.xz*.21),isleCloud(p.xz*.13+61.),0.,0.),finer=vec4(isleCloud(p.xz*1.3),isleCloud(p.xz*.83+17.),isleCloud(p.xz*2.9),0.);
    float grown=smoothstep(.36,.62,vCard.x*.62+(heads.r-.5)*1.1+(finer.g-.5)*.7);
    vec3 livesB=mix(vec3(.38,.34,.20),vec3(.22,.29,.20),smoothstep(.4,.6,heads.g));
    livesB=mix(livesB,vec3(.50,.40,.30),smoothstep(.55,.7,finer.r)*.7);
    base=mix(base,livesB*(.65+.7*finer.b),.74*grown*smoothstep(.5,1.,deepB));
    }
  }
  vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));`)
  return material
}

const SAND = [247,241,226]
// The mesh: squares of 5 m, and nine in place of one by the waterline.
export function bed() {
  const step = 5, cols = Math.ceil(2*SHEET.a/step)+1, rows = Math.ceil(2*SHEET.b/step)+1, u0 = SHEET.u-SHEET.a-2, v0 = -SHEET.b-2
  const pos = [], col = [], sur = [], uv = [], index = []
  const add = (u,v,h) => {
    const d = inland(u,v), [x,z] = world(u,v)
    h ??= heightAt(u,v,d)
    pos.push(x-PLACE.x,h,z-PLACE.z)
    const t = .965+.05*noise(u*.06,v*.06)
    col.push(...SAND.map(k => Math.min(255,Math.round(k*t))))
    sur.push(13,0,1)
    uv.push(coral(u,v,d),smooth(17,31,d)*(.35+.75*noise(u*.09+4,v*.09)))
    return pos.length/3-1
  }
  const fine = [], reach = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = u0+(i+.5)*step, v = v0+(j+.5)*step, d = inland(u,v)
    reach.push(Math.hypot((u-SHEET.u)/SHEET.a,v/SHEET.b) < 1.03)
    fine.push(d > -20 && d < 25)
  }
  const cell = (i,j) => i >= 0 && j >= 0 && i < cols && j < rows ? j*cols+i : -1
  const coarse = new Map(), small = new Map()
  const corner = (i,j) => { const k = j*4096+i; if (!coarse.has(k)) coarse.set(k,add(u0+i*step,v0+j*step)); return coarse.get(k) }
  // A point of the finer net, i and j in thirds. Where its square meets a
  // coarse one it lies on that one's edge, so no crack shows.
  function third(i,j) {
    if (i%3 === 0 && j%3 === 0) return corner(i/3,j/3)
    const k = j*4096+i
    if (small.has(k)) return small.get(k)
    let h
    const mix = (a,b,t) => pos[3*a+1]*(1-t)+pos[3*b+1]*t
    if (j%3 === 0) { const a = Math.floor(i/3), q = j/3; if (!fine[cell(a,q)] || !fine[cell(a,q-1)]) h = mix(corner(a,q),corner(a+1,q),(i%3)/3) }
    if (i%3 === 0) { const a = i/3, q = Math.floor(j/3); if (!fine[cell(a,q)] || !fine[cell(a-1,q)]) h = mix(corner(a,q),corner(a,q+1),(j%3)/3) }
    small.set(k,add(u0+i*step/3,v0+j*step/3,h))
    return small.get(k)
  }
  const square = (a,b,c,d) => index.push(a,c,b,b,c,d)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = cell(i,j)
    if (!reach[n]) continue
    if (!fine[n]) square(corner(i,j),corner(i+1,j),corner(i,j+1),corner(i+1,j+1))
    else for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) square(third(3*i+p,3*j+q),third(3*i+p+1,3*j+q),third(3*i+p,3*j+q+1),third(3*i+p+1,3*j+q+1))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3))
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(col),3,true))
  g.setAttribute('surface',new T.BufferAttribute(new Float32Array(sur),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2))
  g.setIndex(index)
  // The slopes from the mesh itself: working out the shore for each again
  // took most of the time. Bytes hold them well enough.
  g.computeVertexNormals()
  const n = g.getAttribute('normal').array, bytes = new Int8Array(n.length/3*4)
  for (let i = 0; i < n.length; i++) bytes[Math.floor(i/3)*4+i%3] = Math.round(n[i]*127)
  g.setAttribute('normal',new T.BufferAttribute(bytes,4,true))
  return g
}
// The drawn height: what is walked on, and the least of dunes over it.
const heightAt = (u,v,d = inland(u,v)) => WATER+ground(u,v,d)+(d > 14 ? (noise(u*.11,v*.11)-.5)*.10*smooth(14,30,d) : 0)

// Corals on the reef and in heads about the lagoon: domes, tables and
// thickets of antlers.
export function corals() {
  const b = new Batch(), rnd = rng(616)
  const hue = [0x8a7448,0x6f6a3c,0x9a7a5c,0x7d5a6a,0xa68a4e,0x5f7358,0xb08d74,0x8c5648]
  let n = 0
  for (let k = 0; k < 24000 && n < 560; k++) {
    const u = SHEET.u+(rnd()*2-1)*SHEET.a, v = (rnd()*2-1)*SHEET.b, c = coral(u,v)
    if (c < .28 || rnd() > c*c*1.3 || channel(u,v) > .02 || lagoon(u,v) < -12) continue
    const h = ground(u,v), [x,z] = world(u,v), room = Math.min(1.35,-h-.28), style = {color:hue[Math.floor(rnd()*hue.length)],kind:'stone',ao:.95}
    if (room < .2) continue
    const y = WATER+h, form = rnd(), s = .5+rnd()*1.1
    if (form < .5) for (let i = 0; i < 3+rnd()*3; i++) { const r = s*(.45+rnd()*.55), t = Math.min(room,r*(.55+rnd()*.35)); b.sphere(x+(rnd()-.5)*2*s,y,z+(rnd()-.5)*2*s,r,t,r*(.8+rnd()*.4),style,9,6) }
    else if (form < .72) { const t = room*(.45+rnd()*.45); b.rod([x,y-.1,z],[x,y+t,z],.12*s,style,6,s*.35); b.rod([x,y+t-.07,z],[x+.05,y+t,z],s*.8,style,11,s) }
    else for (let i = 0; i < 13; i++) {
      const a = rnd()*6.283, l = Math.min(room,.35+rnd()*.6), o = .5+rnd()*.6, p = [x+(rnd()-.5)*.9*s,y-.05,z+(rnd()-.5)*.9*s], q = [p[0]+Math.sin(a)*l*o*.6,y+l*.62,p[2]+Math.cos(a)*l*o*.6]
      b.rod(p,q,.06,style,5,.045,false); b.rod(q,[q[0]+(rnd()-.5)*.3,y+l,q[2]+(rnd()-.5)*.3],.045,style,4,.025)
      b.rod(q,[q[0]+Math.sin(a+1.3)*l*.4,y+l*.9,q[2]+Math.cos(a+1.3)*l*.4],.04,style,4,.02)
    }
    n++
  }
  return b.geometry(true)
}
