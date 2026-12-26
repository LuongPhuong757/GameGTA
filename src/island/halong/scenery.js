// The islets on the page: one far mesh of them all, each one's own rock
// and trees made as the player nears it and let go behind, and the rock's
// material, a photographed cliff with jungle creeping down over it.
import * as T from 'three'
import {islandAir} from '../water/index.js'
import {rock,wood} from './karst.js'
import {Batch,WATER} from '../water/kit.js'
import {Real} from '../real/build.js'
import {CAVE} from './layout.js'
import {fir,forest} from '../abroad/firs.js'
import {FROM,SPLIT} from '../abroad/layout.js'
import {bay} from '../city.js'

// Where the Matterhorn stands (../sights/alps.js).
const HORN = bay ? '0.' : 'step(3700.,p.x)*step(p.x,4200.)*step(-520.,p.z)*step(p.z,-190.)'

// Metres from the player: where an islet is drawn in full, and its trees.
const FULL = {high:820,low:420}, WOOD = {high:640,low:330}, LINGER = 90
const STEP = {high:6.5,low:10}

// The shared surface with the cliff's own picture on it (render/photo.js,
// plates 20 and 21), laid from three sides so no seam shows on round rock.
// alpine: fir, bare stone and snow all over, for the mountains behind the
// city on the bay (../bay/range.js), whose snow lies higher.
export function stone(ctx,{alpine = false} = {}) {
  const material = ctx.material({name:alpine ? 'Alpine rock' : 'Ha Long rock',side:T.FrontSide,aerial:islandAir})
  if (!ctx.photo) return material
  const swap = (a,b) => {
    if (!material.fragmentShader.includes(a)) throw Error('Ha Long rock: the shared surface has changed: '+a)
    material.fragmentShader = material.fragmentShader.replace(a,() => b)
  }
  swap('int plate=k;','int plate=20; float moss=0.;')
  swap('if(k==2&&N.y>.9&&p.y<-18.9)plate=17;','')
  swap('w=textureGrad(weave,vec3(page/size,float(plate)),across/size,down/size);',`
    vec3 lean=pow(abs(normalize(vForm)),vec3(3.));
    lean/=lean.x+lean.y+lean.z;
    vec3 q0=vBoard/size,qx=dFdx(q0),qy=dFdy(q0);
    w=textureGrad(weave,vec3(q0.zy,20.),qx.zy,qy.zy)*lean.x+textureGrad(weave,vec3(q0.xz+.37,20.),qx.xz,qy.xz)*lean.y+textureGrad(weave,vec3(q0.xy+.61,20.),qx.xy,qy.xy)*lean.z;
    // Its own cracks again, five times the size, for the far view.
    vec4 far2=textureGrad(weave,vec3(q0.zy*.21,20.),qx.zy*.21,qy.zy*.21)*lean.x+textureGrad(weave,vec3(q0.xy*.21,20.),qx.xy*.21,qy.xy*.21)*(1.-lean.x);
    w.r=mix(w.r,far2.r,.45);
    float leaf0=textureGrad(weave,vec3((vBoard.xz*lean.y+vBoard.xy*lean.z+vBoard.zy*lean.x)/5.,21.),qx.xz*4.,qy.xz*4.).r;
    // Jungle on whatever is not sheer, and hanging down the face in tongues.
    float hang=texture2D(strokeSheet,vec2(vBoard.x+vBoard.z,vBoard.y*.32)*.0105).r*.6+texture2D(strokeSheet,vec2(vBoard.x-vBoard.z,vBoard.y*.5)*.031+.4).g*.4;
    hang+=(texture2D(strokeSheet,vec2(vBoard.x+vBoard.z,vBoard.y*.7)*.093+.2).b-.5)*.30+(leaf0-.5)*.22;
    float above2=smoothstep(-21.,-6.,p.y);
    moss=smoothstep(.40,.56,vForm.y*.95+.10+(texture2D(strokeSheet,vec2(vBoard.x+vBoard.z*.7,vBoard.y*1.3)*.0052+.17).r-.45)*1.5+(hang-.42)*2.5*above2+.08*smoothstep(300.,1500.,dist))*smoothstep(-20.6,-17.5,p.y);
    // Past the bay: the Alps to one side, a burnt-out crater to the other.
    // (And the Matterhorn in the park, its snow a hundred and ten metres lower.)
    float horn=${HORN}, alps=${bay ? alpine ? '1.' : '0.' : `step(${FROM.toFixed(1)},p.x)*step(p.z,${SPLIT.toFixed(1)})`}, lava=${bay ? '0.' : `step(${FROM.toFixed(1)},p.x)-alps`}, high=${alpine ? 'p.y*.60+(texture2D(strokeSheet,p.xz*.00083).r-.5)*210.+(texture2D(strokeSheet,p.xz*.0047).g-.5)*110.' : 'p.y+110.*horn'};
    alps=max(alps,horn);
    if(alps>.5)moss=smoothstep(.44,.62,vForm.y*.95+.10+(hang-.42)*2.2)*smoothstep(-20.6,-17.5,p.y)*(1.-smoothstep(170.,235.,high+(hang-.4)*90.));
    if(lava>.5)moss=0.;
    // None inside the cave.
    vec2 hall=p.xz-vec2(${CAVE.x.toFixed(1)},${CAVE.z.toFixed(1)});
    if(p.y<34.5&&length(hall)<100.&&(dot(vForm.xz,hall)<0.||vForm.y<-.5))moss=0.;
    vec4 leafy=textureGrad(weave,vec3(vBoard.xz*lean.y+vBoard.xy*lean.z+vBoard.zy*lean.x,21.)/vec3(9.,9.,1.),qx.xz*2.2,qy.xz*2.2);`)
  swap('base*=mix(.80,1.,smoothstep(.0,.45,w.b));',`base*=mix(.80,1.,smoothstep(.0,.45,w.b));
    // Rain has run down it: dark streaks, and rust where the stone is fresh.
    float run=texture2D(strokeSheet,vec2((vBoard.x+vBoard.z)*.045,vBoard.y*.0045)).b;
    base*=mix(1.,.62,smoothstep(.50,.72,run)*(1.-an.y));
    base=mix(base,base*vec3(1.18,1.,.78),smoothstep(.55,.75,texture2D(strokeSheet,page*.009+.2).g)*.6);
    // The tide's own bands round the foot.
    float tide=p.y-(${WATER.toFixed(1)});
    base*=mix(.38,1.,smoothstep(.3,1.7,tide+(broad.b-.5)*.8));
    base*=vec3(.90,.92,.92);
    base=mix(base,vec3(.62,.60,.54),.45*smoothstep(1.4,2.,tide)*(1.-smoothstep(2.4,4.,tide)));
    vec3 jungle=mix(vec3(.115,.205,.060),vec3(.215,.315,.095),leafy.r)*(.92+.85*texture2D(strokeSheet,vBoard.xz*.021+vBoard.y*.013).r);
    if(alps>.5){
      jungle=mix(vec3(.060,.125,.055),vec3(.135,.210,.075),leafy.r)${alpine ? '*mix(.55,1.35,smoothstep(.3,.7,texture2D(strokeSheet,p.xz*.0061).r*.6+texture2D(strokeSheet,p.xz*.021).g*.4))' : ''};
      base=mix(base*vec3(1.02,1.03,1.06),vec3(.93,.95,.98),smoothstep(.30,.62,vForm.y+(hang-.35)*1.6+smoothstep(210.,400.,high)*${alpine ? '.30' : '(.55-.36*horn)'}-.12)*smoothstep(165.,250.,high+(hang-.4)*70.));
    }
    if(lava>.5){
      // Ash, pumice and rust in beds laid one on another.
      float bed=p.y*.105+(broad.b-.5)*1.5+texture2D(strokeSheet,page*.006).r*.9, u=fract(bed), id=floor(bed);
      float h1=fract(sin(id*127.1)*43758.5),h2=fract(sin((id+1.)*127.1)*43758.5),h=mix(h1,h2,smoothstep(.75,1.,u));
      vec3 beds=h<.33?mix(vec3(.23,.17,.15),vec3(.42,.22,.15),h*3.):h<.66?mix(vec3(.42,.22,.15),vec3(.55,.42,.30),h*3.-1.):mix(vec3(.55,.42,.30),vec3(.30,.25,.24),h*3.-2.);
      base=beds*(.55+1.1*base.g);
      base=mix(base,vec3(.45,.42,.28),.5*smoothstep(.75,.95,vForm.y));
    }
    base=mix(base,jungle,moss);
    if(moss>.5)k=10;`)
  // No street lamps here: by night the moon has the rock to itself.
  swap('float streetB=exp(-max(0.,p.y+19.)*.05);','float streetB=.10*exp(-max(0.,p.y+19.)*.09);')
  swap('dim+=vec3(.165,.100,.046)*streetB;',`dim=dim*3.+vec3(.075,.105,.150)*max(0.,dot(n,normalize(vec3(-.45,.55,.60))));
    // Lights in the water at some of their feet, as the bay's cruises have.
    float which=texture2D(strokeSheet,p.xz*.00071+.3).r;
    vec3 flood=vec3(1.,.55,.20)*smoothstep(.45,.40,which)+vec3(.12,.75,.62)*smoothstep(.46,.50,which)*smoothstep(.58,.54,which)+vec3(.42,.30,.95)*smoothstep(.60,.65,which);
    dim+=flood*.42*(1.-${HORN})*step(p.x,${FROM.toFixed(1)})*exp(-max(0.,p.y+20.)*.055)*(.35+.65*max(0.,1.-n.y));dim+=vec3(.165,.100,.046)*streetB;`)
  return material
}

// Where some trees stand (karst.js, wood). The trees are the island's own
// (dress/grove.js), which reads them from any mesh of this name.
const hidden = new T.ShaderMaterial()
hidden.visible = false
const speck = new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(9),3))
const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), up = new T.Vector3(0,1,0)
export function copse(name,list) {
  const mesh = new T.InstancedMesh(speck,hidden,Math.max(1,list.length))
  mesh.count = list.length
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3*list.length || 3),3)
  list.forEach(([x,y,z,yaw,w,tall,d,study,hue,light],i) => {
    mesh.setMatrixAt(i,M.compose(P.set(x,y,z),Q.setFromAxisAngle(up,yaw),S.set(w,tall,d)))
    mesh.instanceColor.array.set([study,hue,light],3*i)
  })
  mesh.name = name+' · tree'
  mesh.frustumCulled = false
  mesh.userData.dynamic = true
  return mesh
}

// rocks: [{x, z, r, h, seed, stacks}]; far: more of them, never neared.
export function scenery(ctx,rocks,far,summit) {
  const size = ctx.low ? 'low' : 'high', full = FULL[size], woods = WOOD[size]
  const material = stone(ctx)
  const geometry = m => {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(m.position,3))
    g.setAttribute('normal',new T.BufferAttribute(m.normal,4,true))
    g.setAttribute('color',new T.BufferAttribute(m.color,3,true))
    g.setAttribute('surface',new T.BufferAttribute(m.surface,3))
    g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(m.position.length/3*2),2))
    g.setIndex(new T.BufferAttribute(m.index,1))
    return g
  }
  // All of them plain, in one draw. One that stands in full is taken out of
  // the index while it does.
  const plain = [...rocks,...far].map(k => rock(k.stacks)), all = {}
  for (const [name,Type,n] of [['position',Float32Array,3],['normal',Int8Array,4],['color',Uint8Array,3],['surface',Float32Array,3]]) {
    all[name] = new Type(plain.reduce((s,m) => s+m.position.length/3*n,0))
    let at = 0
    for (const m of plain) { all[name].set(m[name],at); at += m[name].length }
  }
  all.index = new Uint32Array(plain.reduce((s,m) => s+m.index.length,0))
  let base = 0, from = 0
  plain.forEach((m,i) => {
    for (let k = 0; k < m.index.length; k++) all.index[from+k] = m.index[k]+base
    if (rocks[i]) Object.assign(rocks[i],{from,count:m.index.length})
    base += m.position.length/3; from += m.index.length
  })
  const whole = all.index.slice(), distant = new T.Mesh(geometry(all),material)
  distant.name = 'Ha Long · far'
  distant.userData.dynamic = true
  distant.frustumCulled = false
  distant.matrixAutoUpdate = false
  distant.castShadow = false
  function hide(k,on) {
    const index = distant.geometry.index
    if (on) index.array.fill(0,k.from,k.from+k.count)
    else index.array.set(whole.subarray(k.from,k.from+k.count),k.from)
    index.addUpdateRange(k.from,k.count)
    index.needsUpdate = true
  }
  distant.onAfterRender = () => distant.geometry.index.clearUpdateRanges()

  function raise(k) {
    const mesh = k.mesh = new T.Mesh(geometry(rock(k.stacks,STEP[size]*(k.flora === 'fir' ? 1.35 : 1))),material)
    mesh.name = 'Ha Long · '+k.seed
    mesh.matrixAutoUpdate = false
    mesh.userData.dynamic = true
    mesh.castShadow = mesh.receiveShadow = true
    ctx.scene.add(mesh)
    hide(k,true)
  }
  function lower(k) {
    ctx.scene.remove(k.mesh)
    k.mesh.geometry.dispose()
    k.mesh = null
    hide(k,false)
  }
  // The mountains' own woods are one mesh each.
  const boughs = ctx.material({name:'Spruces',side:T.DoubleSide,aerial:islandAir})
  function plant(k) {
    if (k.flora) {
      // The Matterhorn's stand among photographed houses: they are, too.
      const real = !bay && ctx.detailPaint && k.x > 3700 && k.x < 4200, b = real ? new Real(k.seed) : new Batch()
      if (real) forest(k.stacks,k.seed,k.among).forEach(([x,y,z,tall,n],i) => { if (i%2 === 0) b.spruce(x,y-.4,z,tall*1.1,n) })
      else if (k.flora === 'fir') forest(k.stacks,k.seed,k.among).forEach(([x,y,z,tall,n],i) => { if (!ctx.low || i%2 === 0) fir(b,x,y,z,tall,n,3,6) })
      k.trees = new T.Mesh(b.geometry(true),real ? ctx.detailPaint : boughs)
      k.trees.name = 'Spruces '+k.seed
      k.trees.matrixAutoUpdate = false
      k.trees.userData.dynamic = true
      k.trees.castShadow = k.trees.receiveShadow = true
      ctx.scene.add(k.trees)
      return
    }
    const list = wood(k.stacks,k.seed).filter((t,i) => (!ctx.low || i%2 === 0) && Math.hypot(t[0]-summit.x,t[2]-summit.z) > 9 && !(t[1] < 34 && Math.hypot(t[0]-CAVE.x,t[2]-CAVE.z) < 96))
    k.trees = copse('Ha Long '+k.seed,list)
    ctx.scene.add(k.trees)
  }
  function fell(k) { ctx.scene.remove(k.trees); k.flora ? k.trees.geometry.dispose() : k.trees.dispose(); k.trees = null }

  // One thing a frame, the nearest first.
  const seen = new T.Vector3(Infinity,0,0)
  let busy = true, first = true
  function step(p,most) {
    if (!busy && seen.distanceToSquared(p) < 14*14) return
    seen.copy(p)
    busy = false
    let best = null, least = Infinity
    for (const k of rocks) {
      const d = Math.max(0,Math.hypot(k.x-p.x,k.z-p.z)-k.r)
      if (k.mesh && d > full+LINGER) lower(k)
      if (k.trees && d > woods+LINGER) fell(k)
      if ((!k.mesh && d < full || !k.trees && d < woods) && d < least) { least = d; best = k }
    }
    if (!best) return
    busy = true
    if (!best.mesh) raise(best)
    else plant(best)
    if (most > 1) step(p,most-1)
  }
  ctx.tick((t,dt,camera,p) => {
    if (!p) return
    // Set down in the midst of them (from the map), they all come at once.
    const jump = first || seen.distanceToSquared(p) > 300*300
    first = false
    step(p,jump ? 90 : 1)
  })
  return [distant]
}
