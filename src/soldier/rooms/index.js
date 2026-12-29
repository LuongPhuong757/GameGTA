// What is seen of the buildings whose street floor stands open
// (../../island/rooms.js): each from its plan (plans.js), what is drawn and
// what stops a man or a round being one list. The men find their own way in
// and out: the floor is a pavement to them (../ground.js).
import * as T from 'three'
import {FLOOR,HIGH,STREET,THICK,doors,openings,parts,place,rooms as open} from './plans.js'
export {createGarrisons} from './garrison.js'
export {inside,lagoon,rooms,solids} from './plans.js'

// At most so many lamps and openings to a house.
export const LAMPS = 8, HOLES = 17
const SEEN = 620

const vertexShader = `attribute float part; varying vec3 n_,w_; varying float part_;
void main(){ part_=part; n_=normal; vec4 w=modelMatrix*vec4(position,1.); w_=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const fragmentShader = `uniform float night,time; uniform vec3 sun; uniform vec4 box; uniform vec3 lamps[${LAMPS}],wall,panel,cloth,front; uniform float ground,skin; uniform vec4 holes[${HOLES}];
varying vec3 n_,w_; varying float part_;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float rough(vec2 p){return noise(p)*.5+noise(p*2.3+7.)*.3+noise(p*5.1+3.)*.2;}
void main(){
  vec3 n=normalize(n_),p=w_-vec3(box.x,${(STREET+FLOOR).toFixed(3)},box.y),base;
  bool inside=p.x>.01&&p.z>.01&&p.x<box.z-.01&&p.z<box.w-.01;
  // The outer face of the front is the only part of it out of doors.
  if(n.x<-.5&&p.x<.03||n.x>.5&&p.x>box.z-.03||n.z>.5&&p.z>box.w-.03)inside=false;
  vec2 q=abs(n.y)>.7?p.xz:abs(n.x)>abs(n.z)?p.zy:p.xy;
  float wear=rough(q*1.7),shine=0.;
  int k=int(part_+.5);
  if(k>=11&&k<13)inside=false;
  if(k==0){
    if(inside){
      base=wall*mix(1.,.78,wear);
      // Panels of wood to the height of a man's waist, a rail over them.
      if(p.y<1.15)base=panel*(.7+.5*noise(vec2(q.x*2.,q.y*24.)))*(1.-.5*step(.94,fract(q.x*.8)));
      if(abs(p.y-1.18)<.04)base=panel*1.55;
      base*=1.-.45*smoothstep(.55,.72,rough(q*.7+4.));
    }else if(skin>.5){
      // Painted boards laid one over the other, worn at the foot.
      float s=fract(q.y/.21);
      base=front*(.86+.2*wear)*(.93+.1*h2(vec2(floor(q.y/.21),floor(q.x/3.1))))*(1.-.42*smoothstep(.86,1.,s));
      base=mix(base,panel*1.5,step(q.y,.3)*.85);
      base*=mix(.68,1.,smoothstep(0.,1.1,p.y));
    }else{
      // Blocks of the same pale stone as the storeys over them.
      vec2 b=vec2(q.x/1.2+.5*mod(floor(q.y/.6),2.),q.y/.6);vec2 f=abs(fract(b)-.5);
      base=front*(.75+.4*wear)*(1.-.45*max(smoothstep(.482,.495,f.x),smoothstep(.462,.485,f.y)))*(.92+.14*h2(floor(b)));
      base*=mix(.6,1.,smoothstep(0.,.7,p.y));
    }
  }else if(k==1)base=vec3(.20,.11,.055)*(.65+.6*noise(vec2(q.x*3.,q.y*30.)));
  else if(k==2){float v=smoothstep(.06,.0,abs(noise(q*1.3+wear)-.5));base=mix(vec3(.47,.45,.41),vec3(.22,.21,.20),v*.6);shine=.5;}
  else if(k==3){base=vec3(.16,.18,.19)*(.8+.3*wear);shine=.3;}
  else if(k==4)base=cloth*(.7+.5*wear);
  else if(k==5)base=vec3(.34,.24,.14)*(.75+.4*wear)*(1.-.5*step(abs(fract(q.x)-.5),.04));
  else if(k==7)base=vec3(.05,.052,.055);
  else if(k==11){
    // Boards of the gables, and sheets of ribbed steel on the roof.
    float s=fract(p.y/.21);
    base=front*(.86+.2*wear)*(1.-.42*smoothstep(.86,1.,s));
  }else if(k==12){
    float s=abs(fract(p.x/.32)-.5);
    base=vec3(.13,.27,.36)*(.8+.35*wear)*(.8+.3*smoothstep(.1,.4,s));shine=.2;
  }else if(k==13)base=mix(vec3(.70,.68,.62),vec3(.13,.24,.33),step(q.y,.62))*(.75+.35*wear);
  else if(k==8){
    // Squares of marble, boards, carpet, concrete or small tiles, dulled,
    // papers blown about.
    int g_=int(ground+.5);
    float size=g_==4?.32:.9;
    vec2 c=floor(p.xz/size),f=abs(fract(p.xz/size)-.5);
    if(g_==1){vec2 b=vec2(p.x/2.6+.37*floor(p.z/.19),p.z/.19);base=vec3(.25,.155,.085)*(.7+.35*h2(floor(b))+.3*noise(vec2(p.x*2.,p.z*40.)))*(1.-.5*smoothstep(.44,.49,abs(fract(b.y)-.5)));}
    else if(g_==2){float s=step(.5,fract((p.x+p.z)*.45)),t=step(.5,fract((p.x-p.z)*.45));base=mix(vec3(.20,.045,.04),vec3(.26,.075,.045),abs(s-t))*(.7+.5*wear)*(.9+.2*h2(floor(p.xz*60.)));}
    else if(g_==3)base=vec3(.27,.27,.26)*(.65+.6*wear);
    else{base=mix(g_==4?vec3(.42,.44,.42):vec3(.38,.36,.32),g_==4?vec3(.34,.37,.36):vec3(.13,.12,.115),mod(c.x+c.y,2.))*(.7+.45*wear);
      base*=1.-.4*smoothstep(g_==4?.46:.485,.497,max(f.x,f.y));}
    vec2 g=p.xz*1.15,o=fract(g)-.5;float s=h2(floor(g)),a=s*40.;o=mat2(cos(a),-sin(a),sin(a),cos(a))*o;
    if(s>.86&&abs(o.x)<.12&&abs(o.y)<.17)base=vec3(.55,.53,.47);
    shine=(g_==2||g_==3?.06:.55)*(1.-wear);
  }else{base=vec3(.46,.43,.37)*(.75+.3*wear);vec2 f=abs(fract(p.xz/1.17)-.5);base*=1.-.35*smoothstep(.47,.49,max(f.x,f.y));}
  float day=1.-night;
  vec3 v=normalize(cameraPosition-w_),light;
  if(!inside)light=vec3(.40+.20*n.y+.95*max(0.,dot(n,sun))*day)*mix(1.2,.42,night);
  else{
    // Daylight from each opening, by how much of it is seen from here.
    float sky=0.;
    for(int i=0;i<${HOLES};i++){vec3 l=vec3(holes[i].x,holes[i].z,holes[i].y)-p;float d=dot(l,l),r=inversesqrt(d);sky+=holes[i].w*max(0.,.25+.75*dot(n,l)*r)/(3.+d);}
    light=vec3(.34,.35,.38)*(.8+.3*n.y)*mix(1.,.8,night)+vec3(1.05,1.0,.92)*2.3*sky*mix(1.,.10,night);
    for(int i=0;i<${LAMPS};i++){
      vec3 l=lamps[i]-p;float d=dot(l,l),r=inversesqrt(d);
      float on=lamps[i].y<=0.?0.:i==1?step(.35,noise(vec2(time*9.,1.))):i==3||i==6?0.:1.;
      light+=on*vec3(1.,.80,.52)*max(0.,.2+.8*dot(n,l)*r)*mix(9.,13.,night)/(2.+d);
      light+=on*vec3(1.,.8,.5)*shine*pow(max(0.,dot(n,normalize(v+l*r))),60.)*3./(1.+d*.2);
    }
    // Darker toward the corners.
    float e=min(min(p.x,box.z-p.x),min(p.z,box.w-p.z));
    light*=.72+.28*smoothstep(0.,1.6,min(e,min(p.y,${(HIGH-FLOOR).toFixed(2)}-p.y)));
  }
  if(k==6)light=inside?vec3(2.6):mix(vec3(2.1,1.7,1.1),vec3(3.4,2.5,1.3),night);
  gl_FragColor=vec4(base*light,1.);
}`

// A boat on its trestles, u from its middle along it and v across; and a
// pitched roof, its ridge along x, over the ledge.
function boat(long, wide) {
  const pos = [], index = [], rows = 14, ribs = 8
  for (let i = 0; i <= rows; i++) {
    const t = i/rows*2-1, full = (1-Math.max(0,t)**2.6)*(1-.28*Math.max(0,-t)**3), w = wide/2*Math.max(.03,full), keel = .42+.5*Math.max(0,t)**3, top = 1.12+.2*Math.max(0,t)**2
    for (let j = 0; j <= ribs; j++) { const a = j/ribs*Math.PI, s = Math.sin(a)**.75; pos.push(t*long/2,top-(top-keel)*s,Math.cos(a)*w) }
  }
  const n = ribs+1
  for (let i = 0; i < rows; i++) for (let j = 0; j < ribs; j++) { const a = i*n+j; index.push(a,a+1,a+n,a+1,a+n+1,a+n) }
  // Closed over with a sheet, and flat at the stern.
  for (let i = 0; i < rows; i++) { const a = i*n; index.push(a,a+n,a+ribs,a+ribs,a+n,a+n+ribs) }
  for (let j = 1; j < ribs-1; j++) index.push(0,j+1,j)
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(index)
  g.computeVertexNormals()
  return g
}
function pitched(w, d, y) {
  const flat = (...c) => { const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(c.flat(),3)); g.setIndex(c.length > 3 ? [0,1,2,0,2,3] : [0,1,2]); g.computeVertexNormals(); return g }
  const a = w/2, b = d/2, O = .7, E = .55, rise = 3.1, low = y-O*rise/b, high = y+rise
  return {sheets:[1,-1].map(s => flat(...[[-a-E,low,s*(b+O)],[a+E,low,s*(b+O)],[a+E,high,0],[-a-E,high,0]][s > 0 ? 'slice' : 'reverse']())),
    ends:[flat([a,y-.2,b],[a,y-.2,-b],[a,high-.06,0]),flat([-a,y-.2,-b],[-a,y-.2,b],[-a,high-.06,0])]}
}

// The names over the doors, one under another in a picture.
function signs(list) {
  const canvas = document.createElement('canvas'), H = 64
  canvas.width = 512; canvas.height = H*list.length
  const g = canvas.getContext('2d')
  g.textAlign = 'center'; g.textBaseline = 'middle'
  for (const [k,r] of list.entries()) {
    g.fillStyle = '#14110e'; g.fillRect(0,k*H,512,H)
    g.strokeStyle = '#b08a4a'; g.lineWidth = 2; g.strokeRect(5,k*H+5,502,H-10)
    g.fillStyle = '#e8cf98'; g.font = '700 34px Georgia,serif'
    g.fillText(r.sign,256,k*H+H/2+2,470)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function createRooms(ctx, rooms = open) {
  const time = {value:0}
  const board = typeof document === 'undefined' ? null : new T.ShaderMaterial({name:'House signs',uniforms:{map:{value:signs(rooms)},night:ctx.u.night},
    vertexShader:'varying vec2 at_; void main(){ at_=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform sampler2D map; uniform float night; varying vec2 at_; void main(){ gl_FragColor=vec4(texture2D(map,at_).rgb*mix(1.,1.25,night),1.); }'})
  const list = rooms.map((r,row) => {
    const pos = [], nor = [], part = [], index = [], [X0,Z0] = r.box, {w:W,d:D,middle,look} = r
    const add = (g, k) => { const at = pos.length/3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) part.push(k); for (const i of g.index.array) index.push(at+i); g.dispose() }
    for (const p of parts(r).filter(p => p[6] !== 10)) { const {x,y,z,w,h,d} = place(r,p); add(new T.BoxGeometry(w,h,d).translate(x,y,z),p[6]) }
    add(new T.PlaneGeometry(W-.02,D-.02).rotateX(-Math.PI/2).translate(middle.x,STREET+FLOOR,middle.z),8)
    add(new T.PlaneGeometry(W,D).rotateX(Math.PI/2).translate(middle.x,r.top-.12,middle.z),9)
    // The ledge over the front, which hides where the old wall was cut.
    for (const [side,x,z,w,d] of [['S',W/2,D+.12,W+.5,.24],['N',W/2,-.12,W+.5,.24],['E',W+.12,D/2,.24,D],['W',-.12,D/2,.24,D]])
      if (r[side]) add(new T.BoxGeometry(w,.42,d).translate(X0+x,r.top-.06,Z0+z),0)
    for (const [x,z,long,wide] of r.hulls ?? []) add(boat(long,wide).translate(X0+x,STREET+FLOOR,Z0+z),13)
    if (r.skin) { const {sheets,ends} = pitched(W,D,r.top); for (const s of sheets) add(s.translate(middle.x,0,middle.z),12); for (const s of ends) add(s.translate(middle.x,0,middle.z),11) }
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('part',new T.Float32BufferAttribute(part,1)); g.setIndex(index)
    const fill = (n, all, blank) => Array.from({length:n},(_,k) => all[k] ?? blank())
    const mesh = new T.Mesh(g,new T.ShaderMaterial({name:'Open house',vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{night:ctx.u.night,sun:ctx.u.sun,time,box:{value:new T.Vector4(X0,Z0,W,D)},
      wall:{value:new T.Vector3(...look.wall)},panel:{value:new T.Vector3(...look.panel)},cloth:{value:new T.Vector3(...look.cloth)},front:{value:new T.Vector3(...look.front)},ground:{value:look.floor},skin:{value:r.skin ?? 0},
      lamps:{value:fill(LAMPS,r.lamps.map(([x,z]) => new T.Vector3(x,HIGH-FLOOR-.65,z)),() => new T.Vector3())},
      holes:{value:fill(HOLES,openings(r).map(o => new T.Vector4(o.x,o.z,(o.sill+o.head)/2,o.wide*(o.head-o.sill)*.42)),() => new T.Vector4())}}}))
    mesh.name = 'Open house '+r.plan
    mesh.userData.dynamic = true
    if (board) for (const o of doors(r).filter(o => o.side !== r.back)) {
      const plate = new T.PlaneGeometry(Math.min(5.2,o.wide+2.4),.62), uv = plate.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i,1-(row+1-uv.getY(i))/rooms.length)
      const n = o.side === 'S' || o.side === 'E' ? 1 : -1, flat = o.side === 'S' || o.side === 'N'
      plate.rotateY(o.side === 'S' ? 0 : o.side === 'N' ? Math.PI : o.side === 'E' ? Math.PI/2 : -Math.PI/2)
      const sign = new T.Mesh(plate.translate(X0+o.x+(flat ? 0 : n*.26),STREET+FLOOR+o.head+.68,Z0+o.z+(flat ? n*.26 : 0)),board)
      sign.name = 'House sign'
      sign.userData.dynamic = true
      mesh.add(sign)
    }
    ctx.scene.add(mesh)
    return {r,mesh}
  })
  return {list,step(dt, at) {
    time.value += dt
    for (const {r,mesh} of list) mesh.visible = Math.hypot(at.x-r.middle.x,at.z-r.middle.z) < SEEN
  }}
}
