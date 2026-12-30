// The wall of pictures at the foot of the tower, on the lawn side of the
// enemy's own row of containers (eiffel.js, WORKS 'north'): what hangs where,
// who stands before it, and how all that is drawn. What is on it is worked out
// in passage.js; here nothing is decided.
//
// `hang` and `stands` are plain sums, the same on every machine. All pictures
// are one mesh, all lights another; those who stand there are the city's own
// people, and the story's own.
import * as T from 'three'
import {createCrowd} from './crowd.js'
import {picture} from '../../again.js'
import {facesFile,TILES,WIDE as ACROSS} from '../faces.js'
import {seeded} from './director.js'
import {WORKS} from './eiffel.js'

const STREET = -19.2, ROW = WORKS.find(w => w.id === 'north')
// The containers from the way in on, each by the middle of its side: a little
// out of line with one another.
export const SIDES = ROW.boxes.map(([a,b]) => ({x:ROW.x+b+1.22,z:ROW.z-a})).sort((a,b) => b.z-a.z)
// On each so many pictures side by side and one over another.
export const COLS = 9, ROWS = 4, STEP = .57, RISE = .47, LOW = .95, FROM = 2
// A picture and how it may be larger: one with several people on it, a sheet.
const SIZE = [.31,.39], LARGE = [.46,.36], SHEET = [.42,.52]
export const place = (c, r) => { const s = SIDES[Math.floor(c/COLS)], u = c%COLS-(COLS-1)/2; return {x:s.x+.03,y:STREET+LOW+r*RISE,z:s.z-u*STEP} }

// Whose picture is which: the order they hang in is that of the story. `face`:
// a tile of faces.webp; `named`: a likeness with the name under it (NAMES);
// without either it is the likeness of somebody not known.
const KNOWN = {
  couple:{large:true},family:{face:['me'],large:true},sau:{named:['sau']},boatmen:{face:['lai','dan']},barge:{face:['do']},ut:{face:['ut']},pal:{},man:{named:['man']},
  tin:{face:['tin']},ha:{face:['ha']},nguyet:{face:['nguyet']},lam:{face:['lam']},driver:{named:['driver']},folk:{named:['thao']},uniform:{face:['linh']},vy:{sheet:'vy'}}
const BLOCK = {1:[1,1],2:[2,1],6:[3,2],7:[4,2]}
export const OF = {ut:'ut',mother:'family',thao:'folk',tu:'barge',man:'man',vy:'vy'}
// Photographs of people nobody here knows, so many different ones.
export const LIKENESS = 16

/* → [{id, k, c, r, x, y, z, w, h, turn, tint, look: {face} or {sheet} or
   {likeness}, state: 'up', 'bare' or 'hand' (it is still up, and somebody will
   take it down), slip}], for what passage() gives. */
export function hang(p) {
  const roll = seeded(7919), out = [], taken = new Set(), hand = new Set(p.hands.map(h => OF[h]))
  const own = Object.keys(KNOWN).map(id => p.wall.find(o => o.id === id)).filter(Boolean)
  // A picture of several has one place.
  const many = o => KNOWN[o.id].large ? 1 : o.n, count = own.reduce((s,o) => s+many(o),0)+p.strangers.n+(p.wipe ? 1 : 0)
  const sides = Math.min(SIDES.length,Math.max(2,Math.ceil(count*1.18/(COLS*ROWS)))), wide = sides*COLS
  const free = (c, r) => c >= 0 && c < wide && r >= 0 && r < ROWS && !taken.has(c+wide*r)
  const fits = (c, r, w, h) => Math.floor(c/COLS) === Math.floor((c+w-1)/COLS) && Array.from({length:w*h},(_,k) => free(c+k%w,r+Math.floor(k/w))).every(Boolean)
  function put(id, k, c, r, look, state, more = {}) {
    taken.add(c+wide*r)
    const [w,h] = look.sheet ? SHEET : more.large ? LARGE : SIZE, at = place(c,r)
    out.push({id,k,c,r,...at,x:at.x+.004*(out.length%5),y:at.y+(roll()-.5)*.05,z:at.z+(roll()-.5)*.05,w,h,turn:(roll()-.5)*.13,tint:roll(),look,state,slip:more.slip ?? null})
  }
  const spread = [...own.map(o => ({o,n:many(o)})),...p.wipe ? [{o:{id:'bulletin',up:1},n:1}] : []]
  // The sheet for her who has no face hangs last, at the far end.
  for (const [i,{o,n}] of spread.sort((a,b) => (a.o.id === 'vy')-(b.o.id === 'vy')).entries()) {
    const [w,h] = BLOCK[n] ?? [n,1], want = Math.round((i+.6)/spread.length*wide-w/2)
    let best = null
    for (let c = 0; c <= wide-w; c++) for (let r = h > 1 ? 0 : 1; r <= ROWS-h; r++) if (fits(c,r,w,h)) { const off = Math.abs(c-want)+(h > 1 ? 0 : Math.abs(r-1)*1.5); if (!best || off < best.off) best = {c,r,off} }
    const {c,r} = best, known = KNOWN[o.id] ?? {}, mine = hand.has(o.id)
    for (let k = 0; k < n; k++) put(o.id,k,c+k%w,r+Math.floor(k/w),o.id === 'bulletin' ? {sheet:'bulletin'} : known.sheet ? {sheet:known.sheet} : known.face?.[k] ? {face:known.face[k]} : known.named?.[k] ? {named:known.named[k]} : {likeness:Math.floor(roll()*LIKENESS)},
      mine && !k ? 'hand' : known.large ? o.up ? 'up' : 'bare' : k < o.up ? 'up' : 'bare',{large:known.large,slip:k ? null : o.slip})
  }
  // All others, with a gap here and there.
  const rest = []
  for (let c = 0; c < wide; c++) for (let r = 0; r < ROWS; r++) if (free(c,r)) rest.push([c,r,roll()+(r === 0 || r === 3 ? .22 : 0)])
  rest.sort((a,b) => a[2]-b[2])
  const gone = p.strangers.n-p.strangers.up
  for (const [k,[c,r]] of rest.slice(0,p.strangers.n).entries()) put('stranger',k,c,r,{likeness:Math.floor(roll()*LIKENESS)},k < gone ? 'bare' : 'up')
  return out
}

// Who they are (friend.js: an even seed is a woman's; 22 and 41 have bodies of
// their own), and those one has not met: no body among them that belongs to someone in the story.
export const SEEDS = {vy:22,ut:41,mother:52,thao:78,tu:23,man:15,uncle:33,sister:52,wife:88,daughter:36,list:73,thanks:115}
const OTHERS = [40,27,68,55,86,43,98,61], POLICE = [67,75]
const DEPTH = 1.05
/* → [{id, seed, x, z, yaw, role, item: which picture he takes down, asks}].
   `asker` alone stands a little apart: at the way in, if he knows whom he is
   waiting for, else a good way along. */
export function stands(p, items) {
  const out = [], sides = Math.ceil((Math.max(...items.map(i => i.c))+1)/COLS), near = (x, z, r = .85) => out.some(o => Math.hypot(o.x-x,o.z-z) < r)
  const put = (id, seed, x, z, yaw, more) => out.push({id,seed,x,z,yaw,role:'wait',...more})
  // To the wall it is west.
  // Two whose pictures hang one beside the other do not stand in one another.
  for (const h of p.hands) { const k = items.findIndex(i => i.state === 'hand' && i.id === OF[h]), at = items[k]; put(h,SEEDS[h],at.x+DEPTH*.62+(near(at.x+DEPTH*.62,at.z,.75) ? .62 : 0),at.z,-Math.PI/2,{item:k}) }
  if (p.asker) {
    const first = p.first === 'asker' && p.asker.who !== 'wife' && ['sister','uncle'].includes(p.asker.who)
    let z = first ? SIDES[0].z+3.9 : SIDES[0].z-sides*6.06*.42
    while (near(SIDES[0].x+1.9,z,1.1)) z -= .6
    put('asker',SEEDS[p.asker.who],SIDES[0].x+1.9,z,Math.PI/2,{asks:p.asker.who})
  }
  if (p.police) for (const [k,seed] of POLICE.entries()) put('police',seed,SIDES[0].x+4.6+.5*k,SIDES[sides-1].z-6.4-.9*k,.5,{lamp:true})
  // Before whichever picture they have come for, the first at eye level.
  const mine = items.filter(i => i.id === 'stranger' && i.state === 'up' && (i.r === 1 || i.r === 2)), all = p.folk-out.filter(o => o.id !== 'police').length
  for (let k = 0, n = 0; n < all && k < mine.length; k += Math.max(1,Math.floor(mine.length/11))) {
    const {x,z} = mine[k]
    if (near(x+DEPTH,z,1.25)) continue
    put('folk',OTHERS[n%OTHERS.length],x+DEPTH+.25*(n%2),z,-Math.PI/2+(n%3-1)*.22)
    n++
  }
  return out
}
// The lights on the ground along it, [x, y, z]: by how many are there.
export const candles = (p, items) => { const roll = seeded(4001), n = {truth:72,heroes:72,witness:26,silence:0}[p.end] ?? 0, far = Math.min(...items.map(i => i.z)); return Array.from({length:n},(_,k) => [SIDES[0].x+.25+roll()*.5,STREET+.1,SIDES[0].z+2.6-(k+roll())/n*(SIDES[0].z+2.6-far)]) }
// Where each of a squad comes to stand, by his number, and which way he looks:
// along the wall, with it at his left hand.
export const comes = k => ({position:[SIDES[0].x+3.1+(k%2)*1.2,STREET+.05,SIDES[0].z+7.4+Math.floor(k/2)*1.3+(k%2)*.5],yaw:.42,pitch:.02})
// Beyond this he has gone on: past the last picture, but not out of hearing of
// her who took it down.
export const beyond = (x, z, items) => z < Math.min(...items.map(i => i.z))-3 || Math.hypot(x-SIDES[0].x,z-SIDES[0].z) > 46

// ---- what is drawn --------------------------------------------------------
// One sheet for all: faces of those one knows, likenesses, what is written.
const W = 128, H = 160, PER = 8, HIGH = 7
const LOOKS = {vy:41,bulletin:42,lies:43,whole:44,torn:45,bare:46,back:47}
// What is written by hand under those one has met; and who of them has no
// portrait, each with a tile of his own: [the tile, which likeness, the name].
const NAMES = {ut:'Út',do:'ông lái đò',lai:'lái thuyền',dan:'lái thuyền',tin:'kỹ sư điện',ha:'Hà',nguyet:'kỹ sư sóng',lam:'Lâm',me:'cả nhà'}
const DRAWN = {man:[48,5,'bác ghi sổ'],thao:[49,2,'trên xe buýt'],sau:[50,8,'bà bán cháo'],driver:[51,3,'chồng tôi']}
const tileOf = look => look.face ? TILES.indexOf(look.face) : look.sheet ? LOOKS[look.sheet] : look.named ? DRAWN[look.named][0] : 24+look.likeness
function paper() {
  const canvas = Object.assign(document.createElement('canvas'),{width:W*PER,height:H*HIGH}), g = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const at = (k, draw) => { g.save(); g.translate(k%PER*W,Math.floor(k/PER)*H); g.beginPath(); g.rect(0,0,W,H); g.clip(); draw(); g.restore() }
  const write = (lines, size, y, step = size*1.25) => { g.fillStyle = '#26231f'; g.textAlign = 'center'; g.font = `600 ${size}px "Patrick Hand",Barlow,sans-serif`; lines.forEach((l,k) => g.fillText(l,W/2,y+k*step,W-14)) }
  const sheet = (tone = '#ddd6c4') => { g.fillStyle = tone; g.fillRect(0,0,W,H) }
  // Head and shoulders against a pale wall, till there are portraits: out of
  // focus and grained, as a small picture is that was made large.
  const soft = document.createElement('canvas'), s = soft.getContext('2d')
  soft.width = W; soft.height = H
  const blur = seed => {
    const roll = seeded(seed), side = roll() > .5 ? 1 : -1
    s.filter = 'none'; s.clearRect(0,0,W,H); s.drawImage(canvas,seed%PER*W,Math.floor(seed/PER)*H,W,H,0,0,W,H)
    g.save(); g.beginPath(); g.rect(8,8,W-16,H-24); g.clip(); g.filter = 'blur(2.6px)'; g.drawImage(soft,0,0); g.filter = 'none'
    // Lit from one side.
    const light = g.createLinearGradient(side > 0 ? 8 : W-8,0,side > 0 ? W-8 : 8,30); light.addColorStop(0,'rgba(255,240,214,.26)'); light.addColorStop(.5,'rgba(60,46,30,0)'); light.addColorStop(1,'rgba(20,14,8,.42)')
    g.fillStyle = light; g.fillRect(8,8,W-16,H-24)
    for (let k = 0; k < 900; k++) { g.fillStyle = roll() > .5 ? 'rgba(255,246,230,.10)' : 'rgba(20,14,8,.13)'; g.fillRect(8+roll()*(W-18),8+roll()*(H-26),1.4,1.4) }
    g.restore()
  }
  for (const [tile,k,name] of [...Array.from({length:LIKENESS},(_,k) => [24+k,k]),...Object.values(DRAWN)]) at(tile,() => {
    const roll = seeded(100+k), tone = v => `rgb(${Math.round(v*1.02)},${Math.round(v*.96)},${Math.round(v*.86)})`, old = roll() > .6, long = k%2 === 0
    sheet(tone(236)); g.fillStyle = tone(150+roll()*50); g.fillRect(8,8,W-16,H-24)
    g.fillStyle = tone(52+roll()*60); g.beginPath(); g.ellipse(64,146,44+roll()*8,42,0,0,7); g.fill()
    const hair = tone(old ? 140 : 34)
    g.fillStyle = hair; g.beginPath(); g.ellipse(64,64,27,long ? 36 : 29,0,0,7); g.fill()
    if (long && roll() > .4) g.fillRect(38,64,52,38)
    g.fillStyle = tone(128); g.fillRect(55,84,18,22)
    g.fillStyle = tone(168+roll()*22); g.beginPath(); g.ellipse(64,70,20+roll()*3,26,0,0,7); g.fill()
    g.fillStyle = hair; g.beginPath(); g.ellipse(64,49,23,11+roll()*6,0,Math.PI,0); g.fill()
    g.fillStyle = tone(92); g.fillRect(52,68,7,2.5); g.fillRect(69,68,7,2.5); g.fillRect(58,84,12,2)
    blur(tile)
    if (name) { g.fillStyle = tone(236); g.fillRect(0,H-26,W,26); write([name],20,H-8) }
  })
  at(LOOKS.vy,() => { sheet('#e4dcc6'); write(['CÔ ĐỌC TIN'],24,58); write(['KHÔNG BIẾT MẶT'],18,96) })
  at(LOOKS.bulletin,() => { sheet('#d9d5cb'); write(['THÔNG BÁO'],20,30); g.fillStyle = '#6b675e'; for (let k = 0; k < 8; k++) g.fillRect(14,44+k*11,k%3 === 2 ? 66 : 100,3); write(['Kỹ sư Lâm'],15,146) })
  at(LOOKS.lies,() => { g.translate(64,86); g.rotate(-.42); g.fillStyle = '#a01f16'; g.textAlign = 'center'; g.font = '800 38px "Barlow Condensed",sans-serif'; g.fillText('NÓI DỐI',0,0,140) })
  at(LOOKS.whole,() => { sheet('#efe9da'); g.strokeStyle = '#3a4a78'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = 12; x < (k === 3 ? 70 : 114); x += 4) g.lineTo(x,36+k*32+5*Math.sin(x*.5+k*2)); g.stroke() } })
  at(LOOKS.torn,() => { g.fillStyle = '#efe9da'; g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); for (let x = W; x >= 0; x -= 10) g.lineTo(x,74+(x/10%2)*9); g.fill(); g.strokeStyle = '#3a4a78'; g.lineWidth = 3; g.beginPath(); for (let x = 12; x < 114; x += 4) g.lineTo(x,36+5*Math.sin(x*.5)); g.stroke() })
  // Where one was: a paler square, four pins.
  at(LOOKS.bare,() => { g.fillStyle = 'rgba(214,208,192,.16)'; g.fillRect(5,5,W-10,H-10); g.fillStyle = '#c9a24a'; for (const x of [9,W-9]) for (const y of [9,H-9]) { g.beginPath(); g.arc(x,y,4,0,7); g.fill() } })
  const pic = new Image()
  pic.crossOrigin = 'anonymous'
  pic.onload = () => {
    const s = pic.width/ACROSS
    for (const k of TILES.keys()) at(k,() => { sheet('#e9e4d8'); g.filter = 'sepia(.35) saturate(.7)'; const name = NAMES[TILES[k]]; g.drawImage(pic,k%ACROSS*s+s*.1,Math.floor(k/ACROSS)*s,s*.8,s*(name ? .9 : 1),7,7,W-14,H-(name ? 34 : 20)); g.filter = 'none'; if (name) write([name],20,H-8) })
    map.needsUpdate = true
  }
  picture(pic,facesFile())
  return map
}
// The light on the wall, from the ground up: `even` of it all along, where
// there are candles, and more by each lamp somebody holds, [z, how much].
const LAMPS = 8, shine = lit => ({even:{value:lit.even},lamps:{value:Array.from({length:LAMPS},(_,k) => new T.Vector2(...(lit.lamps[k] ?? [0,0])))},clock:{value:0}})
const SHINE = `uniform float even,clock; uniform vec2 lamps[${LAMPS}];
float shine(vec3 w){ float h=max(0.,w.y+19.2),l=even*exp(-h*.42); for(int k=0;k<${LAMPS};k++){ vec2 d=vec2(w.z-lamps[k].x,(h-1.)*.8); l+=lamps[k].y*exp(-dot(d,d)*.55); }
  // Never quite still.
  return l*(.93+.07*sin(clock*2.3+w.z*1.7)*sin(clock*3.7+w.z)); }`
// On the iron itself, side by side as the containers are: added to what they are.
function drawShine(ctx, sides, uniforms) {
  const glow = m => Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}), g = new T.BufferGeometry(), pos = []
  for (const {x,z} of SIDES.slice(0,sides)) { const X = x+.012, a = z+2.88, b = z-2.88, lo = STREET+.05, hi = STREET+2.62; pos.push(X,lo,a, X,lo,b, X,hi,b, X,lo,a, X,hi,b, X,hi,a) }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const mesh = new T.Mesh(g,glow(new T.ShaderMaterial({name:'Light on the wall',uniforms:{...uniforms,night:ctx.u.night},
    vertexShader:'varying vec3 w_; void main(){ w_=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader:SHINE+`uniform float night; varying vec3 w_;
void main(){ // Ribs, as on the iron behind it.
  float rib=.72+.28*smoothstep(-.4,.4,sin(w_.z*22.)); gl_FragColor=vec4(vec3(.215,.128,.062)*shine(w_)*rib*night,1.); }`})))
  mesh.name = 'Light on the wall'
  mesh.userData.dynamic = true
  mesh.renderOrder = -1
  ctx.scene.add(mesh)
  return {mesh,dispose() { ctx.scene.remove(mesh); g.dispose(); mesh.material.dispose() }}
}
function drawPictures(ctx, items, uniforms) {
  // Under a picture that will be taken down is its empty place; a slip hangs
  // from its lower edge, and over the bulletin is what somebody has written.
  const list = items.flatMap((o,k) => [
    ...o.state === 'up' ? [] : [{...o,tile:LOOKS.bare,own:-1,z0:0}],
    ...o.state === 'bare' ? [] : [{...o,tile:tileOf(o.look),own:k,z0:.008}],
    ...o.slip && o.state !== 'bare' ? [{...o,y:o.y-o.h/2-.045,w:.2,h:.12,turn:-o.turn,tile:LOOKS[o.slip],own:k,z0:.014}] : [],
    ...o.id === 'bulletin' ? [{...o,tile:LOOKS.lies,own:items.length,z0:.014}] : []])
  const g = new T.InstancedBufferGeometry(), plane = new T.PlaneGeometry(1,1)
  g.index = plane.index; g.setAttribute('position',plane.attributes.position); g.setAttribute('uv',plane.attributes.uv)
  const put = (name, size, of) => g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(list.flatMap(of)),size))
  put('at',3,o => [o.x+o.z0,o.y,o.z]); put('size',3,o => [o.w,o.h,o.turn]); put('tile',2,o => [o.tile,o.tint]); put('off',1,() => [0])
  g.attributes.off.setUsage(T.DynamicDrawUsage)
  g.instanceCount = list.length
  const map = paper()
  const mesh = new T.Mesh(g,new T.ShaderMaterial({name:'Pictures on the wall',transparent:true,depthWrite:false,uniforms:{...uniforms,map:{value:map},night:ctx.u.night},
    vertexShader:`attribute vec3 at,size; attribute vec2 tile; attribute float off; varying vec2 uv_; varying vec3 w_; varying float tint_,off_;
void main(){ float c=cos(size.z),s=sin(size.z); vec2 q=mat2(c,s,-s,c)*(position.xy*size.xy);
  // It looks east; taken down it comes away from the wall and sinks.
  w_=at+vec3(off*.34,q.y-off*off*.42,-q.x); tint_=tile.y; off_=off;
  uv_=vec2((mod(tile.x,${PER}.)+.02+.96*uv.x)/${PER}.,1.-(floor(tile.x/${PER}.)+.98-.96*uv.y)/${HIGH}.);
  gl_Position=projectionMatrix*viewMatrix*vec4(w_,1.); }`,
    fragmentShader:SHINE+`uniform sampler2D map; uniform float night; varying vec2 uv_; varying vec3 w_; varying float tint_,off_;
void main(){ vec4 t=texture2D(map,uv_); if(t.a<.02) discard;
  vec3 light=mix(vec3(.95),vec3(.34,.36,.42),night)+night*vec3(1.1,.76,.44)*shine(w_);
  gl_FragColor=vec4(t.rgb*light*(.86+.2*tint_),t.a*(1.-smoothstep(.72,1.,off_))); }`}))
  mesh.name = 'Pictures on the wall'
  mesh.frustumCulled = false
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {mesh,
    // `k`: which of `items`, or the writing, as the last; `v`: 0 up, 1 away.
    off(k, v) { list.forEach((o,i) => { if (o.own === k) g.attributes.off.array[i] = v }); g.attributes.off.needsUpdate = true },
    dispose() { ctx.scene.remove(mesh); g.dispose(); mesh.material.dispose(); map.dispose() }}
}
function drawLights(ctx, spots) {
  const plane = new T.PlaneGeometry(2,2), g = new T.InstancedBufferGeometry(), time = {value:0}
  g.index = plane.index; g.setAttribute('position',plane.attributes.position)
  g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(spots.flat()),4))
  g.instanceCount = spots.length
  const glow = ctx.beam ?? (m => Object.assign(m,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const mesh = new T.Mesh(g,glow(new T.ShaderMaterial({name:'Lights by the wall',uniforms:{time},
    vertexShader:'attribute vec4 spot; uniform float time; varying vec2 at_; varying float k_; void main(){ at_=position.xy; k_=.82+.18*sin(time*(5.+mod(spot.z*7.,4.))+spot.z*31.); vec4 m=viewMatrix*vec4(spot.xyz,1.); m.xy+=position.xy*max(spot.w,-m.z*.006); gl_Position=projectionMatrix*m; }',
    fragmentShader:'varying vec2 at_; varying float k_; void main(){ float r=length(at_),a=k_*(exp(-r*r*42.)*1.8+.24*max(0.,1.-r)*max(0.,1.-r)); gl_FragColor=vec4(vec3(1.5,1.0,.5)*a,a); }'})))
  mesh.name = 'Lights by the wall'
  mesh.frustumCulled = false
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  return {mesh,step(dt) { time.value += dt },dispose() { ctx.scene.remove(mesh); g.dispose(); mesh.material.dispose() }}
}
/* All of it put up, for `p` of passage(). step(dt, body): whoever walks into
   somebody is put beside him, and a hand that is due does its work. `at`: the
   seconds he has been there. */
export function createWall(ctx, p) {
  const items = hang(p), people = stands(p,items), folk = createCrowd(ctx,people.map(o => ({...o,y:STREET})),{notice:.35})
  const spots = [...candles(p,items).map(c => [...c,.16]),...people.filter(o => o.lamp).map(o => [o.x+.3,STREET+1,o.z,.4]),
    // Where nobody else is they have a lamp each, in the hand at their side.
    ...p.end === 'silence' ? people.map(o => [o.x-.1,STREET+.84,o.z+.33,.36]) : []]
  // Nobody has set a light down there: then it is what they hold that shows it.
  const lit = shine({even:{silence:.2,witness:.8}[p.end] ?? 1.1,lamps:p.end === 'silence' ? people.map(o => [o.z+.33,.95]) : []})
  const pictures = drawPictures(ctx,items,lit), iron = drawShine(ctx,Math.ceil((Math.max(...items.map(i => i.c))+1)/COLS),lit)
  const lights = drawLights(ctx,spots.length ? spots : [[0,-900,0,.1]]), done = new Map()
  let clock = 0, rub = 0
  const sheet = items.findIndex(i => i.id === 'bulletin')
  return {items,people,met:false,get rub() { return rub },
    step(dt, body) {
      clock += dt
      lit.clock.value += dt; lights.step(dt)
      for (const o of people) {
        const a = folk.actors[people.indexOf(o)], dx = body.x-a.x, dz = body.z-a.z, l = Math.hypot(dx,dz)
        if (l < .55 && Math.abs(body.y-STREET) < 1.5) {
          body.x = a.x+(l > .01 ? dx/l : 1)*.55; body.z = a.z+(l > .01 ? dz/l : 0)*.55
          // And round him, on the side away from the wall: behind his back he would be stuck.
          if (body.x < a.x+.5) body.x += 1.4*dt }
        // He who asks turns to him, and to the wall again.
        const to = o.asks ? o.over ? -Math.PI/2 : l < 7 ? Math.atan2(dx,dz) : o.yaw : this.met && o.id === 'vy' ? Math.atan2(dx,dz) : o.yaw, d = Math.atan2(Math.sin(to-a.yaw),Math.cos(to-a.yaw))
        a.yaw += d*(1-Math.exp(-3*dt))
        // Taken down once he is near enough to see it, or in the end anyway.
        if (o.item === undefined || (done.get(o) ?? 0) >= 1) continue
        if (!done.has(o) && !(l < 5.5 && clock > 2) && clock < 30) continue
        const v = Math.min(1,(done.get(o) ?? 0)+dt/3.2)
        done.set(o,v)
        pictures.off(o.item,v*v*(3-2*v))
      }
      // The word across the sheet goes by his own hand, if he stays by it.
      if (sheet >= 0 && rub < 1) {
        const near = Math.hypot(items[sheet].x+.7-body.x,items[sheet].z-body.z) < 1.1
        if (near) { rub = Math.min(1,rub+dt/3); pictures.off(items.length,rub) }
      }
      folk.step(dt,body)
    },
    dispose() { pictures.dispose(); iron.dispose(); lights.dispose(); folk.dispose() }}
}
