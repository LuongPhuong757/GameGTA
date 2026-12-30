// What stands in the squad's way, or is the enemy's to lose, and gives only
// to TNT: walls already cracked, gates, stores, a supply ship. A chapter
// lists its own (`breaks`), {id, kind, x, z, yaw, w, d, h, y}, y its foot.
// Which are gone is the story's to know (story/director.js, `broken`), so
// that it is kept and sent with the rest.
//
// One may say more of itself: `roll` [group, k, ...] and `when` {fact: value or
// [values]}: it is there at all only if the dice gave one of those, and the
// facts are so (as for a beat, story/director.js); `least`: a smaller blast
// does as well; `ram`: a car that comes this fast goes right through it;
// `shuts`: it lies across a street, and the maps show it once it is seen.
import * as T from 'three'
import {shape} from './story/props.js'
import {createSlots,gap} from './slots.js'

// The least blast that counts, and how near it must be to the thing itself.
export const LEAST = 1.7, WITHIN = 4.6
const BURNS = 14, SHOWN = 170
// Whether it stands in this run at all, as `now` (director.js) has it.
export const there = ({roll, when}, now) => !now || (!roll || roll.slice(1).includes(now.run?.rolls?.[roll[0]])) && Object.entries(when ?? {}).every(([k,v]) => [v].flat().includes(now.facts?.[k] ?? null))

// [x, y, z, w, h, d, stuff]: 0 dark metal, 1 yellow, 2 concrete, 3 lamp,
// 4 brick, 5 olive, 6 rust red, 7 white, 8 black crack, 9 worn deck plates.
const bars = (w, h) => Array.from({length:Math.max(2,Math.round(w/.32))},(_,k,n = Math.max(2,Math.round(w/.32))) => [-w/2+.12+k*(w-.24)/(n-1),h/2,0,.05,h-.1,.05,0])
const mark = (w, h, d) => [-1,1].flatMap(s => [[0,h*.52,s*(d/2+.012),.72,.72,.02,1],[0,h*.52,s*(d/2+.026),.5,.12,.02,8],[0,h*.52,s*(d/2+.026),.12,.5,.02,8]])
const SHAPES = {
  wall:({w,h,d}) => [...Array.from({length:Math.ceil(h/.42)},(_,k,n = Math.ceil(h/.42)) => [k%2 ? .04 : -.04,(k+.5)*h/n,0,w-.1,h/n-.03,d-(k%3)*.03,4]),[0,h-.06,0,w+.1,.14,d+.1,2],
    ...[-1,1].flatMap(s => [[-.7,h*.62,s*(d/2+.004),.06,h*.6,.02,8],[-.5,h*.36,s*(d/2+.004),.42,.06,.02,8],[.62,h*.3,s*(d/2+.004),.06,h*.5,.02,8],[.8,h*.56,s*(d/2+.004),.36,.05,.02,8]]),...mark(w,h,d)],
  gate:({w,h,d}) => [[-w/2+.1,h/2,0,.2,h,.2,0],[w/2-.1,h/2,0,.2,h,.2,0],[0,h-.08,0,w,.14,.12,0],[0,.14,0,w,.12,.12,0],[0,h*.52,0,w,.1,.1,0],...bars(w,h),...mark(w,h,Math.min(d,.14))],
  store:({w,h,d}) => [...[0,1].flatMap(k => Array.from({length:Math.max(1,Math.round(w/1.15))},(_,i,n = Math.max(1,Math.round(w/1.15))) => [-w/2+(i+.5)*w/n+(k ? .06 : 0),(k+.5)*h/2,(i%2 ? .05 : -.05),w/n-.06,h/2-.05,d-.14,i%3 === 1 ? 0 : 5])),
    [0,h*.98,0,w*.7,.05,d,5],...mark(w,h,d)],
  // Two tanks lying side by side along x, on saddles.
  fuel:({w,h,d}) => [...[-1,1].flatMap(s => [...[[.12,.5],[.3,.82],[.5,1],[.7,.82],[.88,.5]].map(([y,k]) => [0,.5+(h-.5)*y,s*d*.26,w,(h-.5)*.2,d*.44*k,7]),...[-.3,.3].map(x => [w*x,.3,s*d*.26,.5,.6,d*.4,2]),
    [0,.5+(h-.5)*.5,s*d*.26,.7,(h-.5)*.24,d*.45,6],[w*.2,h+.1,s*d*.26,.5,.3,.5,0]]),...mark(w,h,d*.97)],
  block:({w,h,d}) => [[0,h*.2,0,w,h*.4,d,2],[0,h*.55,0,w*.98,h*.34,d*.6,2],[0,h*.86,0,w*.96,h*.28,d*.4,2],...mark(w,h,d*.6)],
  // Trestles and planks in warning colours, a row of drums behind: it looks
  // like more than it is.
  bar:({w,h,d}) => [...[-1,1].flatMap(s => [.36,.78].map(y => Array.from({length:Math.round(w/.6)},(_,k,n = Math.round(w/.6)) => [-w/2+(k+.5)*w/n,h*y,s*d*.36,w/n,h*.2,.05,k%2 ? 7 : 6]))).flat(),
    ...Array.from({length:Math.max(2,Math.round(w/2.2))},(_,k,n = Math.max(2,Math.round(w/2.2))) => [[-w/2+.2+k*(w-.4)/(n-1),h*.5,0,.09,h,d*.8,1],[-w/2+.2+k*(w-.4)/(n-1),.05,0,.12,.1,d*1.2,0]]).flat()],
  // A city bus, along x: people shut in it. It is there to be opened, not broken.
  bus:({w,h,d}) => [[0,h*.36,0,w,h*.42,d,7],[0,h*.70,0,w*.99,h*.27,d*.97,8],[0,h*.92,0,w,h*.17,d,7],[0,h*.99,0,w*.5,h*.06,d*.6,2],[0,h*.33,0,w+.02,h*.06,d+.02,5],
    ...[-.44,-.27,-.1,.07,.24,.46].flatMap(x => [-1,1].map(s => [w*x,h*.7,s*d*.488,.12,h*.28,.03,7])),...[-.3,.32].flatMap(x => [-1,1].map(s => [w*x,h*.15,s*(d*.5-.14),1,h*.3,.3,8])),
    ...[-1,1].map(s => [w*.36,h*.45,s*(d*.5+.01),1.1,h*.66,.03,0]),...[-1,1].map(s => [w*.36,h*.46,s*(d*.5+.03),1.3,.09,.04,1]),[w*.502,h*.7,0,.02,h*.3,d*.86,8],...[-.34,.34].map(z => [w*.504,h*.27,z*d,.03,.18,.3,3])],
  // One with a lock, which a card opens as well.
  door:({w,h,d}) => [...SHAPES.gate({w,h,d}).filter(p => p[6] === 0),[w*.32,h*.44,d*.5+.06,.24,.34,.12,2],[w*.32,h*.47,d*.5+.125,.12,.08,.02,3]],
  // A trailer with a hut and aerials on it, that shouts down every radio.
  jammer:({w,h,d}) => [[0,h*.09,0,w,h*.06,d,0],...[-1,1].flatMap(s => [-.62,.62].map(x => [x,h*.06,s*(d/2-.1),.62,h*.12,.2,8])),[-w*.1,h*.27,0,w*.72,h*.30,d*.86,5],[w*.38,h*.18,0,w*.2,h*.12,d*.6,0],
    [-w*.1,h*.44,0,w*.76,h*.03,d*.92,0],[-w*.1,h*.70,0,.14,h*.52,.14,7],[-w*.1,h*.95,0,1.7,.08,.08,7],[-w*.1,h*.86,0,1.2,.08,.08,7],[-w*.1,h*.78,0,.08,.08,1.3,7],[w*.16,h*.58,0,.1,h*.26,.1,0],[w*.18,h*.68,0,.16,.9,.9,7],
    ...[-1,1].map(s => [w*.12,h*.34,s*d*.435,.34,.12,.03,3]),...mark(w*.7,h*.52,d*.86)],
  // A flat barge moored along a quay that lies to its +z: a hatch to sit on,
  // bollards, tyres along the quay's side, and a step up.
  barge:({w,h,d}) => [[0,h*.46,0,w,h*.92,d,6],[0,h-.05,0,w-.1,.1,d-.1,9],[0,h+.15,-.1,4.8,.3,1.1,2],[0,h+.31,-.1,4.9,.04,1.2,0],[0,h+.12,-d/2+.08,w,.24,.12,7],
    ...[-1,1].flatMap(s => [[s*(w/2-.08),h+.12,0,.12,.24,d,7],[s*(w/2-.6),h+.2,d/2-.5,.22,.4,.22,0],[s*(w/2-.6),h+.2,-d/2+.6,.22,.4,.22,0]]),...[-.4,-.05,.25,.42].map(x => [w*x,h*.7,d/2+.08,.7,.7,.16,8]),
    [-2.5,h+.13,d/2-.3,1.2,.26,.9,1],[-2.5,h+.38,d/2+.35,1.2,.08,1.3,1]],
  // Her bow along +x.
  ship:({w,h,d}) => [[0,h*.24,0,w*.8,h*.48,d,6],[w*.44,h*.27,0,w*.12,h*.42,d*.6,6],[w*.5,h*.31,0,w*.05,h*.34,d*.26,6],[0,h*.5,0,w*.82,.12,d+.1,7],[w*.45,h*.5,0,w*.12,.12,d*.62,7],
    [-w*.27,h*.66,0,w*.2,h*.32,d*.7,7],[-w*.27,h*.88,0,w*.14,h*.22,d*.56,7],[-w*.2,h*.9,0,.05,h*.1,d*.5,0],[-w*.3,h*1.08,0,1,h*.24,1,0],[-w*.27,h*1.25,0,.1,h*.4,.1,0],
    ...[-.06,.08,.22,.34].flatMap((x,i) => [-1,1].map(s => [w*x,h*.6,s*d*.2,w*.12,h*.2,d*.34,i%2 ? 5 : 0])),...mark(w,h*.62,d)]
}
// What is left of it: slabs lying about, low enough to walk over.
const rubble = ({kind,w,d}, k) => ['ship','barge','door','bus'].includes(kind) ? [] : Array.from({length:9},(_,i) => { const a = Math.sin(i*12.9+k*7.1)*.5, b = Math.sin(i*78.2+k*3.3)*.5; return [a*w,.06+.05*(i%3),b*(d+1.6),.35+.3*Math.abs(b),.12+.1*(i%2),.3+.3*Math.abs(a),kind === 'gate' || kind === 'jammer' ? 0 : kind === 'bar' ? 6+(i%2) : kind === 'wall' ? 4 : 2] })

// What goes down where it lay, with nothing left of it.
const sinks = b => b.kind === 'ship' || b.kind === 'barge'

// For the city's list, before the march: one place for each.
export const breakSolids = (ctx, list) => createSlots(ctx,list.length,'break')

/* `slots`: from breakSolids; `on(thing)`: one has just gone up. */
export function createBreaks(ctx, list, {slots, blaze, on = () => {}}) {
  const paint = new T.ShaderMaterial({name:'Breaks',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
    vertexShader:'attribute float part; varying vec3 n_,p_; varying float part_; void main(){ part_=part; p_=position; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,p_; varying float part_;
float h1(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
float soft(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(vec3(i,1.)),h1(vec3(i+vec2(1.,0.),1.)),f.x),mix(h1(vec3(i+vec2(0.,1.),1.)),h1(vec3(i+1.,1.)),f.x),f.y); }
void main(){
  vec3 n=normalize(n_);
  vec3 base=part_<.5?vec3(.075,.08,.09):part_<1.5?vec3(.80,.52,.05):part_<2.5?vec3(.40,.39,.37):part_<3.5?vec3(.4,1.,.6):part_<4.5?vec3(.34,.17,.12):part_<5.5?vec3(.17,.20,.10):part_<6.5?vec3(.34,.09,.06):part_<7.5?vec3(.66,.66,.62):vec3(.02);
  if(part_>8.5){
    vec2 q=p_.xz, e=abs(fract(q/vec2(2.35,1.75)+.5)-.5)*vec2(2.35,1.75);
    float rust=smoothstep(.5,.78,.6*soft(q*.9)+.28*soft(q*3.1)+.12*soft(q*11.)), seam=1.-smoothstep(.012,.03,min(e.x,e.y));
    base=mix(vec3(.20,.225,.225)*(.86+.28*soft(q*vec2(1.3,7.))),vec3(.25,.115,.06)*(.75+.5*soft(q*17.)),rust);
    base*=(1.-.55*seam)*(1.-.25*(1.-smoothstep(.0,.22,min(e.x,e.y))));
  } else base*=.86+.28*h1(floor(p_*vec3(3.,6.,3.)));
  float light=.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.5,night),1.);
}`})
  const mesh = (parts, o, name) => {
    const m = new T.Mesh(shape(parts),paint)
    m.name = 'Break '+name
    m.position.set(o.x,o.y,o.z)
    m.rotation.y = o.yaw ?? 0
    m.userData.dynamic = true
    ctx.scene.add(m)
    return m
  }
  const all = list.map((o,k) => ({...o,y:o.y ?? -19.2,gone:false,out:false,known:false,t:0,whole:mesh(SHAPES[o.kind](o),{...o,y:o.y ?? -19.2},o.id),left:mesh(rubble(o,k),{...o,y:o.y ?? -19.2},o.id+' left')}))
  const at = new T.Vector3()
  function show(b) {
    b.whole.visible = !b.out && (!b.gone || sinks(b) && b.t < 9)
    b.left.visible = !b.out && b.gone && !sinks(b)
    slots.put(all.indexOf(b),b.gone || b.out ? null : b)
  }
  function lose(b, loud = true) {
    b.gone = true
    b.t = loud ? 0 : 99
    show(b)
    if (loud) on(b)
  }
  // `now`: the story's, for those that are not always there.
  function restore(broken = {}, now = null) {
    for (const b of all) { b.out = !there(b,now); b.known = false; b.gone = !!broken[b.id]; b.t = b.gone ? 99 : 0; b.whole.rotation.set(0,b.yaw ?? 0,0); b.whole.position.y = b.y; show(b) }
  }
  restore()
  return {all,restore,
    // A blast at `p`: what of these it takes with it.
    blast(p, size) { for (const b of all) if (!b.gone && !b.out && size >= (b.least ?? LEAST) && Math.abs(p.y-b.y) < b.h+2.5 && gap(b,p.x,p.z) < WITHIN) lose(b) },
    // The one that TNT set down here would take, or null.
    near:(x, z, r = WITHIN-.6) => all.find(b => !b.gone && !b.out && (b.least ?? 0) < 9 && gap(b,x,z) < r) ?? null,
    // For the maps: what shuts a street, once one of theirs has come so near.
    marks:({x, z}) => all.filter(b => b.shuts && !b.gone && !b.out && (b.known ||= Math.hypot(b.x-x,b.z-z) < SHOWN)).map(b => ({kind:'shut',x:b.x,z:b.z,weak:!!b.ram,name:b.ram ? 'Rào gỗ' : 'Khối bê tông'})),
    step(dt, broken, now = null) {
      for (const b of all) {
        const out = !there(b,now)
        if (out !== b.out) { b.out = out; show(b) }
        if (out) continue
        if (b.ram && !b.gone) for (const car of ctx.loose ?? []) {
          const l = car.loose, v = Math.hypot(l.vx,l.vz)
          // Before its bumper is there: the car goes on, slower.
          if (v < b.ram || car.gone || Math.abs(l.y-b.y) > 2 || gap(b,car.x+l.vx/v*(l.size[2]/2+v*.07),car.z+l.vz/v*(l.size[2]/2+v*.07)) > .5) continue
          l.vx *= .72; l.vz *= .72
          lose(b)
          break
        }
        // Told of at another machine, or before this one came in.
        // The barge is the story's to take: whoever sees it hears it too.
        if (broken?.[b.id] && !b.gone) lose(b,b.kind === 'barge' && now?.clock < 9)
        if (!b.gone || b.t > BURNS) continue
        b.t += dt
        blaze?.burn(at.set(b.x,b.y+(sinks(b) ? 2.4 : .5),b.z),dt,Math.max(0,1-b.t/BURNS),3)
        if (!sinks(b)) continue
        // She heels over and goes down by the stern.
        b.whole.position.y = b.y-Math.min(9,b.t*b.t*.14)
        b.whole.rotation.set(Math.min(.5,b.t*.06),b.yaw ?? 0,Math.min(.35,b.t*.045))
        b.whole.visible = b.t < 9
      }
    }}
}
