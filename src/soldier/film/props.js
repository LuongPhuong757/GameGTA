// The few things the films alone need: made here of plain solids in one paint
// and one sheet of pictures, all on their places by `at`. They are in the scene
// from the start, unseen, so that nothing is made ready while a film runs, and
// taken out of it once it is over.
import * as T from 'three'

const V = (x, y, z) => new T.Vector3(x,y,z)
export const box = (x, y, z, w, h, d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
export const tube = (x, y, z, r, h, r1 = r, n = 18) => new T.CylinderGeometry(r1,r,h,n).translate(x,y+h/2,z)
const turned = (points, n = 26) => new T.LatheGeometry(points.map(([r,y]) => new T.Vector2(r,y)),n)
const rod = (a, b, r) => {
  const u = V(...a), w = V(...b).sub(u), l = w.length()
  return new T.CylinderGeometry(r,r,l,8).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),w.normalize())).translate(u.x,u.y,u.z)
}
// [[solid, colour, how much of its own light it gives]] as one.
export function build(list) {
  const pos = [], nor = [], tint = [], index = [], c = new T.Color()
  for (const [g,colour,glow = 0] of list) {
    const from = pos.length/3, n = g.attributes.position.count
    pos.push(...g.attributes.position.array)
    nor.push(...g.attributes.normal.array)
    c.setHex(colour,T.LinearSRGBColorSpace)
    for (let i = 0; i < n; i++) tint.push(c.r,c.g,c.b,glow)
    if (g.index) for (const i of g.index.array) index.push(from+i)
    else for (let i = 0; i < n; i++) index.push(from+i)
    g.dispose()
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  out.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  out.setAttribute('tint',new T.Float32BufferAttribute(tint,4))
  out.setIndex(index)
  return out
}

// ---- the sheet: his squad's falcon, the company's sign, a page, a clock --------
const SIDE = 512
const TILE = {falcon:[0,0,.5,.5],sign:[.5,0,1,.25],page:[.5,.25,.75,.5],clock:[.75,.25,1,.5],band:[0,.5,1,.75],foam:[0,.75,.25,1]}
function sheet() {
  const c = Object.assign(document.createElement('canvas'),{width:SIDE*2,height:SIDE*2}), g = c.getContext('2d')
  // The badge: a falcon in its dive, on the green of the squad.
  g.fillStyle = '#17352f'; g.fillRect(0,0,SIDE,SIDE)
  g.save()
  g.translate(256,256); g.rotate(-.5)
  g.fillStyle = '#e9dfc4'
  const wing = s => { g.beginPath(); g.moveTo(0,-34); g.bezierCurveTo(s*70,-96,s*140,-120,s*196,-196); g.bezierCurveTo(s*196,-96,s*150,-20,s*96,34); g.lineTo(s*84,-6); g.lineTo(s*62,58); g.lineTo(s*50,18); g.lineTo(s*26,86); g.closePath(); g.fill() }
  wing(1); wing(-1)
  // The body, its head down between the wings, and the tail.
  g.beginPath(); g.moveTo(0,-150); g.bezierCurveTo(34,-120,34,-60,30,10); g.lineTo(44,150); g.lineTo(16,132); g.lineTo(0,168); g.lineTo(-16,132); g.lineTo(-44,150); g.lineTo(-30,10); g.bezierCurveTo(-34,-60,-34,-120,0,-150); g.fill()
  g.fillStyle = '#17352f'; g.beginPath(); g.arc(12,-108,6,0,7); g.fill()
  g.fillStyle = '#d99a2b'; g.beginPath(); g.moveTo(-9,-142); g.lineTo(9,-142); g.lineTo(3,-176); g.closePath(); g.fill()
  g.restore()
  // The company's: a ring with a wave of air in it, and its name.
  const mark = (x, y, r, ink) => {
    g.strokeStyle = ink; g.lineWidth = r*.2; g.lineCap = 'round'
    g.beginPath(); g.arc(x,y,r,0,7); g.stroke()
    for (const d of [-.36,.0,.36]) { g.beginPath(); g.moveTo(x-r*.56,y+d*r); g.bezierCurveTo(x-r*.2,y+(d-.3)*r,x+r*.2,y+(d+.3)*r,x+r*.56,y+d*r); g.stroke() }
  }
  g.fillStyle = '#f4f6f5'; g.fillRect(SIDE,0,SIDE,SIDE/2)
  mark(SIDE+92,128,56,'#0d8a8c')
  g.fillStyle = '#0c4a55'; g.font = '800 78px "Barlow Condensed",sans-serif'; g.textBaseline = 'middle'; g.fillText('HOÀN CẦU',SIDE+176,112,320)
  g.fillStyle = '#5d7c80'; g.font = '600 30px Barlow,sans-serif'; g.fillText('đo từng hơi thở',SIDE+178,172,310)
  // The sheet she reads from: lines of type, no word of which is to be read.
  g.fillStyle = '#efe9da'; g.fillRect(SIDE,SIDE/2,SIDE/2,SIDE/2)
  g.fillStyle = '#b3382e'; g.fillRect(SIDE+26,SIDE/2+24,92,16)
  g.fillStyle = '#4b4842'; for (let k = 0; k < 9; k++) g.fillRect(SIDE+26,SIDE/2+58+k*20,[196,204,176,200,188,204,150,198,96][k],8)
  // Six o'clock.
  const x = SIDE*1.75, y = SIDE*.75
  g.fillStyle = '#d8d2c2'; g.fillRect(SIDE*1.5,SIDE/2,SIDE/2,SIDE/2)
  g.fillStyle = '#f3efe4'; g.beginPath(); g.arc(x,y,120,0,7); g.fill()
  g.strokeStyle = '#26241f'; g.lineCap = 'butt'
  for (let k = 0; k < 12; k++) { const a = k*Math.PI/6, r = k%3 ? 104 : 92; g.lineWidth = k%3 ? 5 : 10; g.beginPath(); g.moveTo(x+114*Math.sin(a),y-114*Math.cos(a)); g.lineTo(x+r*Math.sin(a),y-r*Math.cos(a)); g.stroke() }
  g.lineWidth = 9; g.beginPath(); g.moveTo(x,y); g.lineTo(x,y+62); g.stroke()
  g.lineWidth = 6; g.beginPath(); g.moveTo(x,y+14); g.lineTo(x,y-96); g.stroke()
  g.fillStyle = '#26241f'; g.beginPath(); g.arc(x,y,9,0,7); g.fill()
  // Along the company's fence.
  g.fillStyle = '#eef2f1'; g.fillRect(0,SIDE,SIDE*2,SIDE/2)
  g.fillStyle = '#0d8a8c'; g.fillRect(0,SIDE,SIDE*2,26); g.fillRect(0,SIDE*1.5-26,SIDE*2,26)
  mark(150,SIDE*1.25,68,'#0d8a8c')
  g.fillStyle = '#0c4a55'; g.font = '800 120px "Barlow Condensed",sans-serif'; g.fillText('TẬP ĐOÀN HOÀN CẦU',270,SIDE*1.25+6,700)
  // Egg-crate paper, against the echo.
  const s = SIDE/2/4
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const a = i*s, b = SIDE*1.5+j*s, r = g.createRadialGradient(a+s/2,b+s*.4,2,a+s/2,b+s/2,s*.72)
    r.addColorStop(0,'#8c8276'); r.addColorStop(.6,'#5f574e'); r.addColorStop(1,'#2a2622')
    g.fillStyle = r; g.fillRect(a,b,s,s)
  }
  const map = new T.CanvasTexture(c)
  map.name = 'Film sheet'
  map.colorSpace = T.NoColorSpace
  map.anisotropy = 4
  return map
}
// A flat picture of the sheet, w by h, facing +z; `n`: its cells across, for cloth.
export function card(tile, w, h, n = 1, times = null) {
  const g = new T.PlaneGeometry(w,h,n,n > 1 ? Math.ceil(n*.6) : 1), [a,b,c,d] = TILE[tile], uv = g.attributes.uv
  const cell = new Float32Array(uv.count*4)
  for (let i = 0; i < uv.count; i++) { cell.set([a,1-d,c-a,d-b],i*4); if (times) uv.setXY(i,uv.getX(i)*times[0],uv.getY(i)*times[1]) }
  g.setAttribute('cell',new T.BufferAttribute(cell,4))
  return g
}

/* The two paints. `lamp`: one light of a set's own, `glow` its colour;
   `room`: 0 out of doors, 1 between walls, where neither sun nor sky comes. */
export function paints(ctx) {
  const shared = {night:ctx.u.night,sun:ctx.u.sun,lamp:{value:new T.Vector4(0,-900,0,1)},glow:{value:new T.Color(0,0,0)},room:{value:new T.Color(0,0,0)},indoors:{value:0},wind:{value:0}}
  const light = `uniform float night,indoors; uniform vec3 sun,glow,room; uniform vec4 lamp;
vec3 lit(vec3 base,vec3 n,vec3 at){
  float day=1.-night;
  vec3 sky=mix(vec3(.10,.115,.17),vec3(.66,.70,.74),day)*(.74+.26*n.y)+vec3(1.02,.92,.76)*max(0.,dot(n,sun))*day*.5;
  // Late in the day what light there is comes low and warm.
  sky+=vec3(.42,.20,.09)*night*(1.-night)*2.*max(0.,.35-.65*n.z);
  vec3 l=lamp.xyz-at; float d=length(l);
  vec3 near=glow*(.18+.82*max(0.,dot(n,l/max(d,.001))))*(lamp.w*lamp.w)/(lamp.w*lamp.w+d*d);
  return base*(mix(sky,room*(.8+.2*n.y),indoors)+near);
}
`
  const solid = new T.ShaderMaterial({name:'Film solid',uniforms:shared,
    vertexShader:`attribute vec4 tint; varying vec4 tint_; varying vec3 n_,at_;
void main(){ tint_=tint; n_=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); at_=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader:light+`varying vec4 tint_; varying vec3 n_,at_;
void main(){ gl_FragColor=vec4(mix(lit(tint_.rgb,normalize(n_),at_),tint_.rgb*1.15,tint_.a),1.); }`})
  const picture = new T.ShaderMaterial({name:'Film picture',uniforms:{...shared,map:{value:sheet()}},side:T.DoubleSide,
    vertexShader:`attribute vec4 cell; uniform float wind; varying vec2 uv_; varying vec4 cell_; varying vec3 n_,at_;
uniform float flutter;
void main(){
  uv_=uv; cell_=cell; vec3 p=position; float w=flutter*uv.x;
  p.z+=w*(.16*sin(uv.x*6.-wind*5.2+uv.y*1.4)+.06*sin(uv.x*13.-wind*8.6)); p.y-=w*.10*uv.x;
  vec3 n=normalize(vec3(-w*.96*cos(uv.x*6.-wind*5.2+uv.y*1.4)*.6,0.,1.));
  n_=mat3(modelMatrix)*n; vec4 q=modelMatrix*vec4(p,1.); at_=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader:light+`uniform sampler2D map; varying vec2 uv_; varying vec4 cell_; varying vec3 n_,at_;
void main(){ vec3 n=normalize(n_); if(!gl_FrontFacing) n=-n;
  vec2 q=cell_.xy+cell_.zw*clamp(fract(uv_*.99999),.002,.998);
  gl_FragColor=vec4(lit(textureGrad(map,q,dFdx(uv_)*cell_.zw,dFdy(uv_)*cell_.zw).rgb,n,at_),1.); }`})
  picture.uniforms.flutter = {value:0}
  // A cloth in the wind has the same paint but for that.
  const cloth = picture.clone()
  Object.assign(cloth.uniforms,{...shared,map:picture.uniforms.map,flutter:{value:1}})
  return {solid,picture,cloth,shared,dispose() { picture.uniforms.map.value.dispose(); for (const m of [solid,picture,cloth]) m.dispose() }}
}

// ---- the things ---------------------------------------------------------------
const STEEL = 0x8b9296, DARK = 0x24272b, WHITE = 0xf1f3f2, TEAL = 0x0d8a8c, WOOD = 0x6b4527, CLOTH = 0x17352f
export const THINGS = {
  // The squad's flag on its mast.
  mast:() => [[tube(0,0,0,.055,7,.035,12),STEEL],[tube(0,0,0,.34,.12),DARK],[new T.SphereGeometry(.08,12,8).translate(0,7.05,0),0xc99a35]],
  // A stone on the ground, a cloth over it.
  bier:() => [[box(0,.31,0,.78,.62,2.05),0x9a968c],[box(0,.05,0,.98,.10,2.3),0x7f7b72],[box(0,.66,0,.92,.08,2.2),0xb0aca1]],
  // His cap: a beret of dark cloth.
  beret:() => [[turned([[.0,0],[.094,0],[.101,.012],[.099,.034],[.112,.042],[.122,.052],[.120,.066],[.096,.082],[.05,.090],[0,.092]],30).scale(1,1,1.14),0x1d2320],[box(.045,.036,.118,.028,.034,.012),0xd9b45a]],
  // A post that measures: white, with slits for the air and the sign's colour.
  post:() => [[box(0,.05,0,.62,.10,.62),0x9ba3a5],[box(0,1.05,0,.42,1.95,.36),WHITE],[box(0,2.07,0,.50,.09,.44),TEAL],...[0,1,2,3,4,5].map(k => [box(0,1.40+k*.075,.183,.30,.028,.012),DARK]),
    [box(0,.86,.186,.26,.17,.012),0x7ff0dc,1],[tube(.13,2.1,0,.014,.62,.010,8),STEEL],[tube(.13,2.7,0,.05,.05,.05,12),WHITE],[box(0,.62,.183,.30,.10,.012),TEAL]],
  // One leaf of the gate, 5.4 m, on its rail; and the fence on either side.
  leaf:() => [[box(0,.18,0,5.4,.14,.12),STEEL],[box(0,3.32,0,5.4,.12,.12),STEEL],[box(-2.66,1.75,0,.10,3.2,.12),STEEL],[box(2.66,1.75,0,.10,3.2,.12),STEEL],[box(0,1.02,0,5.4,.08,.08),STEEL],
    ...Array.from({length:27},(_,k) => [box(-2.6+k*.2,1.75,0,.032,3.1,.032),0xa9b0b3]),[box(-2.2,.06,0,.22,.12,.16),DARK],[box(2.2,.06,0,.22,.12,.16),DARK]],
  fence:() => [...[-1,1].flatMap(s => [[box(s*7.1,1.75,0,.34,3.7,.34),WHITE],[box(s*7.1,3.66,0,.42,.12,.42),TEAL],[box(s*10,1.0,0,5.6,2.0,.10),WHITE],[box(s*10,.14,0,5.6,.28,.44),0x9ba3a5],
    [box(s*7.1,3.84,0,.16,.24,.16),0xff8a30,1]]),[box(0,.012,0,14.4,.024,.16),DARK]],
  // Left on the road: a suitcase on its side, open a little; one that stands; a shoe.
  case:() => [[box(0,.13,0,.72,.22,.50),0x7a4a2b],[box(0,.27,.02,.72,.05,.50).rotateX(.05),0x8a5733],...[-.2,.2].map(x => [box(x,.14,.255,.05,.24,.012),0x3a2415]),[box(0,.15,.275,.18,.03,.03),0x3a2415],[box(.12,.245,.25,.30,.02,.10),0xc8b9a2]],
  stand:() => [[box(0,.36,0,.46,.62,.24),0x2f4c63],[box(0,.70,0,.20,.05,.04),DARK],...[-.15,.15].map(x => [box(x,.36,.123,.03,.62,.01),0x1d3242]),...[-.17,.17].map(x => [box(x,.03,0,.05,.06,.18),DARK])],
  shoe:() => [[box(0,.016,0,.074,.030,.205),0xe9e4da],[new T.SphereGeometry(.05,14,10).scale(.72,.72,1.25).translate(0,.044,.048),0xb23a34],[box(0,.062,-.052,.066,.070,.088),0xb23a34],[box(0,.099,-.048,.046,.006,.062),0x2a1512],[box(0,.074,.018,.034,.012,.05),0xf2eee6]],
  // The studio: three walls, a window over the desk, and what lies on it.
  room:() => [
    [box(0,-.05,0,4.6,.1,4.8),0x4a3626],[box(0,2.75,0,4.6,.1,4.8),0x6a6258],
    // The wall with the window, 2.3 by 1.15.
    [box(-1.75,1.35,-2.1,1.1,2.8,.14),0x7d7263],[box(1.75,1.35,-2.1,1.1,2.8,.14),0x7d7263],[box(0,.52,-2.1,2.4,1.06,.14),0x7d7263],[box(0,2.47,-2.1,2.4,.56,.14),0x7d7263],
    [box(0,1.06,-2.0,2.5,.05,.26),WOOD],[box(0,2.19,-2.06,2.5,.06,.18),WOOD],[box(-1.2,1.62,-2.06,.06,1.16,.18),WOOD],[box(1.2,1.62,-2.06,.06,1.16,.18),WOOD],[box(0,1.62,-2.08,.05,1.16,.08),WOOD],
    // The desk, and the shelf with the tapes.
    [box(0,.735,-1.55,2.2,.05,.80),0x8a5a34],[box(-1.0,.36,-1.55,.07,.72,.74),WOOD],[box(1.0,.36,-1.55,.07,.72,.74),WOOD],[box(0,.52,-1.86,2.0,.36,.03),WOOD],
    [box(-1.98,1.55,-.9,.46,.04,1.5),WOOD],...Array.from({length:15},(_,k) => [box(-1.94,1.66+(k%4)*.008,-1.56+k*.092,.24,.19+(k%4)*.016,.07),[0x3d5a66,0x8a3a30,0xc9b48a,0x2e2f33,0x6c7a4a][k%5]]),
    // Her microphone on its arm, and the lamp.
    [tube(-.98,.76,-1.80,.05,.05),DARK],[rod([-.98,.80,-1.80],[-.80,1.30,-1.76],.011),STEEL],[rod([-.80,1.30,-1.76],[-.20,1.17,-1.62],.011),STEEL],[tube(-.20,1.02,-1.60,.034,.15,.034,16),0x3c4146],[new T.SphereGeometry(.036,14,10).translate(-.20,1.175,-1.60),0x8f979c],
    [tube(.86,.76,-1.74,.085,.025),0x2f6b5c],[rod([.86,.78,-1.74],[.80,1.16,-1.76],.010),0xb08a3c],[turned([[.030,.11],[.040,.10],[.118,0],[.112,0]],22).rotateX(.35).translate(.78,1.12,-1.70),0x2f6b5c],[new T.SphereGeometry(.036,12,8).translate(.78,1.135,-1.69),0xffe2a8,1],
    // The mixer with its little lights.
    [box(-.62,.80,-1.44,.52,.09,.36).rotateY(0),0x33373b],...Array.from({length:6},(_,k) => [box(-.82+k*.08,.85,-1.40,.022,.02,.05),0xd9d6cc]),...[0,1,2].map(k => [box(-.80+k*.07,.85,-1.56,.02,.012,.02),[0x59e08a,0x59e08a,0xffb347][k],1]),
    // The telephone.
    [box(.36,.79,-1.70,.20,.06,.19),0xa62f28],[tube(.36,.82,-1.68,.052,.016,.052,20),0xe7e0d0],[rod([.27,.862,-1.775],[.45,.862,-1.775],.017),0xa62f28],[tube(.27,.83,-1.775,.030,.04,.026,12),0xa62f28],[tube(.45,.83,-1.775,.030,.04,.026,12),0xa62f28]],
  cup:() => [[turned([[0,.004],[.030,.004],[.034,.012],[.041,.088],[.037,.088],[.031,.016],[0,.014]],22),0xe9e4d6],[new T.CircleGeometry(.0375,20).rotateX(-Math.PI/2).translate(0,.074,0),0x2b1a10],[new T.TorusGeometry(.022,.006,8,14).translate(.052,.046,0),0xe9e4d6]],
  stool:() => [[tube(0,.40,0,.19,.05,.19,20),0x33373b],[tube(0,.03,0,.026,.38,.026,10),STEEL],[tube(0,0,0,.20,.03,.05,20),DARK]],
  // The fire at a muzzle.
  flash:() => [...[0,1,2,3,4].map(k => [new T.ConeGeometry(.05,.42+.1*(k%2),6).translate(0,.24,0).rotateZ(k*Math.PI*.4),0xffc46a,1]),[new T.SphereGeometry(.09,10,8),0xfff3cf,1]],
  // Over the door: she is on the air.
  air:() => [[box(0,0,0,.52,.18,.08),0x2a2d31],[box(0,0,.042,.44,.11,.012),0xff3b2f,1]]
}
export {CLOTH}
