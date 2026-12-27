// The tank (tank.js) as it looks: a hull, two tracks that run, a turret and
// a gun, of plain solids made here. No nation's and no maker's marks.
// Metres, +z the front, the foot of it at y 0.
import * as T from 'three'
import {join} from '../ordnance/models.js'

// The turret's middle over the hull's; the gun's height over the ground, how
// far before the turret's middle its shield and its muzzle are.
export const RING = [0,1.42,.25], GUN = .42, FACE = 1.5, MUZZLE = 4.7
// The wheels, seen from the side: the first one's z, and how far apart.
const FIRST = -2.2, APART = .88, WHEELS = 6

// 0 olive paint, 1 dark steel, 2 track, 3 lamp, 4 wheel, 5 canvas, 6 glass.
export const flat = g => {
  const o = g.index ? g.toNonIndexed() : g
  o.computeVertexNormals()
  o.setIndex(Array.from({length:o.attributes.position.count},(_,k) => k))
  return o
}
const box = (x,y,z,w,h,d) => new T.BoxGeometry(w,h,d).translate(x,y,z)
const rod = (x,y,z0,z1,r0,r1 = r0,n = 18) => new T.CylinderGeometry(r1,r0,z1-z0,n).rotateX(Math.PI/2).translate(x,y,(z0+z1)/2)
const drum = (x,y,z,r,w,n = 20) => new T.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2).translate(x,y,z)
// A bulging outline [z, y], from x0 to x1, drawn in a little at `top`.
export function prism(line, x0, x1, inset = 0) {
  const low = Math.min(...line.map(p => p[1])), high = Math.max(...line.map(p => p[1])), pos = []
  const at = ([z,y],x) => { const k = inset*(y-low)/(high-low || 1); return [x === x0 ? x+k : x-k,y,z] }
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i+1)%line.length]
    pos.push(...at(a,x0),...at(b,x0),...at(b,x1),...at(a,x0),...at(b,x1),...at(a,x1))
    if (i > 1) {
      const c = line[i-1]
      pos.push(...at(line[0],x0),...at(a,x0),...at(c,x0),...at(line[0],x1),...at(c,x1),...at(a,x1))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  return g
}
// Round the way that faces out: from the back foot over the top to the front.
const HULL = [[-3.0,.55],[2.55,.5],[3.2,.98],[1.75,1.42],[-3.05,1.38]].reverse()
const OVER = [[-3.12,.98],[3.02,.98],[2.55,1.16],[1.7,1.4],[-3.12,1.36]].reverse()
const TRACK = [[-2.35,0],[2.35,0],[3.02,.42],[3.08,.72],[2.86,.96],[-2.86,.96],[-3.08,.72],[-3.0,.42]].reverse()
const TURRET = [[-1.55,.08],[-1.35,0],[1.2,0],[1.62,.34],[1.1,.74],[-.75,.82],[-1.7,.7],[-1.85,.3]].reverse()

const hull = () => join([
  [flat(prism(HULL,-1.1,1.1)),0],[flat(prism(OVER,-1.7,1.7,.05)),0],
  ...[-1,1].flatMap(s => [
    // Skirts, in plates, over the upper half of the tracks.
    ...Array.from({length:5},(_,k) => [box(s*1.735,.80,-2.32+k*1.16,.05,.46,1.12),0]),
    ...Array.from({length:WHEELS},(_,k) => [drum(s*1.42,.42,FIRST+k*APART,.40,.60),4]),
    [drum(s*1.42,.62,2.62,.31,.59),1],[drum(s*1.42,.62,-2.66,.33,.59),1],
    [box(s*1.42,1.13,3.0,.62,.05,.34),0],[box(s*1.42,1.0,-3.12,.6,.36,.04),0],
    [box(s*1.34,1.27,2.42,.24,.18,.16),1],[box(s*1.34,1.27,2.51,.17,.12,.03),3],
    [box(s*1.45,1.52,-1.2,.42,.26,1.5),0],[box(s*1.45,1.67,-1.2,.44,.03,1.54),1],
    [box(s*1.45,1.50,.5,.36,.20,.7),5],[rod(s*1.05,1.5,-2.9,-2.2,.11),1]]),
  // The engine's grille, the driver's hatch, spare links, a towing cable.
  ...Array.from({length:7},(_,k) => [box(0,1.42,-2.72+k*.17,1.5,.05,.07),1]),
  [drum(0,0,0,.3,.07).rotateZ(Math.PI/2).translate(.45,1.43,1.45),0],[box(.45,1.47,1.68,.34,.07,.07),6],
  ...Array.from({length:4},(_,k) => [box(-.45+k*.3,.88,3.13,.26,.2,.07),1]),
  [rod(-.75,1.47,-1.6,1.4,.028),1],[box(0,.82,-3.06,1.5,.4,.06),1],[box(-.7,.7,3.12,.16,.22,.16),1],[box(.7,.7,3.12,.16,.22,.16),1]])
const track = s => flat(join([[flat(prism(TRACK,s*1.42-.27,s*1.42+.27)),2]]))
const turret = () => join([
  [flat(prism(TURRET,-1.22,1.22,.34)),0],
  ...[-1,1].flatMap(s => [[flat(prism([[-.9,.1],[.7,.1],[1.28,.4],[.6,.62],[-.9,.62]].reverse(),s*1.18-.14,s*1.18+.14,.05)),0],...[0,1,2].map(k => [rod(s*1.36,.52,.42+k*.02,.72,.05).translate(0,-k*.13,-k*.12),1])]),
  // The hatches, the sight, a box at the back, a bed roll, an aerial.
  [new T.CylinderGeometry(.42,.46,.2,20).translate(-.45,.88,-.3),0],[new T.CylinderGeometry(.34,.34,.05,20).translate(-.45,1.0,-.3),1],
  ...Array.from({length:6},(_,k) => [box(-.45+.41*Math.cos(k*1.047),.91,-.3+.41*Math.sin(k*1.047),.14,.09,.1),6]),
  [new T.CylinderGeometry(.27,.29,.08,18).translate(.5,.84,-.35),0],[box(.52,.92,.42,.32,.24,.34),0],[box(.52,.93,.6,.24,.14,.03),6],
  [box(0,.42,-2.05,1.9,.42,.5),1],[box(0,.68,-2.05,1.7,.16,.42),5],[drum(0,.84,-1.98,.13,1.5),5],
  [box(.95,1.3,-1.45,.02,1.3,.02),1]])
const gun = () => join([
  [flat(prism([[-.1,-.24],[.34,-.2],[.4,0],[.34,.2],[-.1,.24]].reverse(),-.42,.42,.04)),0],
  [rod(0,0,.3,1.5,.105,.095),0],[rod(0,0,1.45,1.95,.135),0],[rod(0,0,1.9,MUZZLE-FACE-.25,.085,.075),0],
  [rod(0,0,MUZZLE-FACE-.36,MUZZLE-FACE,.12),1],[rod(0,0,MUZZLE-FACE-.01,MUZZLE-FACE+.005,.062),2],[rod(.27,-.03,.3,.85,.03),1]])

const vertexShader = `attribute float part; varying vec3 n_,p_,w_; varying float part_;
void main(){ part_=part; p_=position; n_=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); w_=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const fragmentShader = `uniform float night,burnt,run,time; uniform vec3 sun; varying vec3 n_,p_,w_; varying float part_;
float h1(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
float soft(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+1.),f.x),f.y),f.z); }
void main(){
  vec3 n=normalize(n_),v=normalize(cameraPosition-w_);
  float grain=soft(p_*7.)*.6+soft(p_*23.)*.4,dirt=0.,shine=.10;
  vec3 base;
  if(part_<.5){
    // Two greens in broad patches, worn to the metal here and there, dust below.
    float patch_=smoothstep(.46,.52,soft(p_*vec3(1.1,1.6,.9)+4.));
    base=mix(vec3(.300,.315,.165),vec3(.165,.190,.105),patch_)*(.84+.32*grain);
    base=mix(base,vec3(.42,.41,.38),smoothstep(.70,.80,soft(p_*11.)*.7+soft(p_*37.)*.3)*.7);
    dirt=smoothstep(1.35,.35,p_.y)*.62;
    shine=.16;
  } else if(part_<1.5) { base=vec3(.115,.118,.124)*(.8+.5*grain); shine=.35; }
  else if(part_<2.5) {
    // Links, as they run round.
    float along=(abs(p_.z)<2.6?(p_.y>.48?p_.z:-p_.z):-sign(p_.z)*p_.y)-run;
    float link=fract(along*5.5);
    base=mix(vec3(.045,.042,.040),vec3(.20,.185,.165),smoothstep(.10,.2,link)*(1.-smoothstep(.72,.82,link)))*(.75+.5*grain);
    dirt=.35; shine=.22;
  } else if(part_<3.5) base=mix(vec3(.55,.54,.48),vec3(2.2,2.0,1.5),night*(1.-burnt));
  else if(part_<4.5) {
    vec2 c=vec2(p_.y-.42,p_.z-(${FIRST.toFixed(2)}+${APART.toFixed(2)}*clamp(floor((p_.z-(${FIRST.toFixed(2)}))/${APART.toFixed(2)}+.5),0.,${(WHEELS-1).toFixed(1)})));
    float r=length(c),a=atan(c.x,c.y)+run/.4;
    base=r>.32?vec3(.060):vec3(.24,.26,.145)*(.55+.45*smoothstep(-.2,.3,cos(a*5.)));
    if(r<.10) base=vec3(.05); dirt=.4;
  } else if(part_<5.5) base=vec3(.205,.185,.125)*(.7+.5*soft(p_*vec3(9.,30.,9.)));
  else { base=vec3(.02,.035,.045); shine=.9; }
  base=mix(base,vec3(.40,.345,.27)*(.8+.4*grain),dirt*(1.-burnt)*smoothstep(.2,.75,grain+.25));
  // Gone up: soot, scale, and embers that die down.
  if(burnt>0.) {
    float scale_=soft(p_*4.+9.);
    base=mix(base,mix(vec3(.016,.015,.015),vec3(.12,.062,.035),smoothstep(.45,.85,scale_)),.94*burnt);
    base+=vec3(1.5,.36,.05)*smoothstep(.60,.86,soft(p_*vec3(9.)+vec3(0.,-time*.3,0.))*.55+soft(p_*vec3(31.,17.,31.))*.45)*max(0.,burnt-min(1.,time/26.));
    shine*=.2;
  }
  float lit=(1.-night)*max(0.,dot(n,sun)),light=.40+.24*n.y+.85*lit;
  vec3 c=base*light*mix(1.2,.5,night);
  if(part_>2.5&&part_<3.5) c=base*mix(light,1.,night);
  c+=shine*(vec3(.30,.34,.40)*pow(1.-max(0.,dot(n,v)),4.)+vec3(1.,.93,.8)*lit*pow(max(0.,dot(n,normalize(v+sun))),28.))*mix(1.,.35,night);
  gl_FragColor=vec4(c,1.);
}`

let shapes = null
// One of them: {root, hull, tracks, turret, gun, dress}, `dress` its own
// uniforms: run (each track's), burnt, time.
export function tankBody(ctx, name) {
  shapes ??= {hull:hull(),left:track(1),right:track(-1),turret:turret(),gun:gun()}
  const dress = {burnt:{value:0},time:{value:0}}, run = [{value:0},{value:0}]
  const paint = (k = 0) => new T.ShaderMaterial({name:'Tank',side:T.DoubleSide,uniforms:{night:ctx.u.night,sun:ctx.u.sun,...dress,run:run[k]},vertexShader,fragmentShader})
  const cloth = [paint(0),paint(1)], root = new T.Group(), body = new T.Mesh(shapes.hull,cloth[0])
  const tracks = [new T.Mesh(shapes.left,cloth[0]),new T.Mesh(shapes.right,cloth[1])], top = new T.Mesh(shapes.turret,cloth[0]), barrel = new T.Mesh(shapes.gun,cloth[0])
  top.position.set(...RING)
  barrel.position.set(0,GUN,FACE)
  top.add(barrel)
  root.add(body,...tracks,top)
  // The dark under it.
  const shade = new T.Mesh(new T.PlaneGeometry(5.4,8.4).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Tank shade',
    vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 at_; void main(){ vec2 q=max(vec2(0.),abs(at_)-vec2(1.3,2.8)); gl_FragColor=vec4(0.,0.,0.,.62*pow(max(0.,1.-length(q)/1.35),1.6)); }'})))
  shade.position.y = .035
  shade.renderOrder = 1
  root.add(shade)
  root.name = name
  root.traverse(o => { o.userData.dynamic = true; if (o.isMesh) o.name = 'Tank' })
  root.visible = false
  ctx.scene.add(root)
  return {root,hull:body,tracks,turret:top,gun:barrel,dress,run}
}
