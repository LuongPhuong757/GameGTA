// The lagoon's water. The rivers' surface (island/water/river.js) is opaque
// paint; round the island a sheet of it is cut out and laid back as clear
// water: the same shader, so that the two are one sea where they meet, but
// over the reef what lies beneath shows through it, and only the sky's
// reflection, the sun's glitter and the foam are the surface's own. The
// colour of depth is given to what lies beneath (sand.js reads `UNDER`), which
// is how it comes out turquoise over white sand and blue past the reef.
import * as T from 'three'
import {PLACE,SHEET,WATER,world,local,ground,inland,lagoon,channel} from './layout.js'

const RIM = 192, f = v => Number(v).toFixed(4)
const C = Math.cos(PLACE.yaw), S = Math.sin(PLACE.yaw)
// Where the sheet's edge runs, [x, z] on the map.
const rim = () => Array.from({length:RIM},(_,k) => { const a = 2*Math.PI*k/RIM; return world(SHEET.u+SHEET.a*Math.cos(a),SHEET.b*Math.sin(a)) })

// The river's surface, w by d round (cx, cz), with the sheet taken out.
export function holed(w,d,cx,cz) {
  const shape = new T.Shape([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([x,y]) => new T.Vector2(x,y)))
  // Drawn upright and laid down, so z runs the other way.
  shape.holes.push(new T.Path(rim().map(([x,z]) => new T.Vector2(x-cx,cz-z))))
  return new T.ShapeGeometry(shape).rotateX(-Math.PI/2)
}
// The sheet itself, in rings, on the same points at its edge.
export function sheet(cx,cz) {
  const edge = rim(), [mx,mz] = world(SHEET.u,0), rings = 24, pos = new Float32Array(3*(1+rings*RIM)), calm = new Float32Array(1+rings*RIM), index = []
  pos.set([mx-cx,0,mz-cz]); calm[0] = 1
  for (let r = 1; r <= rings; r++) for (let k = 0; k < RIM; k++) {
    const i = 1+(r-1)*RIM+k, t = r/rings, next = 1+(r-1)*RIM+(k+1)%RIM
    pos[3*i] = r === rings ? edge[k][0]-cx : mx-cx+(edge[k][0]-mx)*t
    pos[3*i+2] = r === rings ? edge[k][1]-cz : mz-cz+(edge[k][1]-mz)*t
    calm[i] = 1-Math.max(0,(t-.75)/.25)
    if (r === 1) index.push(0,next,i)
    else index.push(i-RIM,next,i,i-RIM,next-RIM,next)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('calm',new T.BufferAttribute(calm,1))
  g.setIndex(index)
  return g
}

// What the water has to know of the ground, a texel to 2 m: its height by the
// waterline, its depth, metres inside the reef, and the boats' way in.
const COLS = 416, ROWS = 288
export function chart() {
  const data = new Uint8Array(4*COLS*ROWS), byte = v => Math.max(0,Math.min(255,Math.round(v*255)))
  for (let j = 0, k = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++, k += 4) {
    const u = SHEET.u+((i+.5)/COLS*2-1)*SHEET.a, v = ((j+.5)/ROWS*2-1)*SHEET.b
    const h = ground(u,v)
    data[k] = byte((h+1.2)/1.8); data[k+1] = byte(Math.sqrt(Math.max(0,-h)/16))
    data[k+2] = byte(.5+lagoon(u,v)/128); data[k+3] = byte(channel(u,v))
  }
  const t = new T.DataTexture(data,COLS,ROWS)
  t.name = 'Lagoon chart'; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true
  return t
}

// Whether a point p is about the island, for paint that others share.
export const ABOUT = `(abs(p.x-(${f(PLACE.x)}))<420.&&abs(p.z-(${f(PLACE.z)}))<400.)`
// The island's own frame from the map's, for shaders.
export const FRAME = /* glsl */`
vec2 isleAt(vec2 p){vec2 q=p-vec2(${f(PLACE.x)},${f(PLACE.z)});return vec2(q.x*${f(C)}-q.y*${f(S)},q.x*${f(S)}+q.y*${f(C)});}
float isleRing(vec2 p){return length((isleAt(p)-vec2(${f(SHEET.u)},0.))/vec2(${f(SHEET.a)},${f(SHEET.b)}));}
`
// How the whole sheet breathes: a slow swell that runs up the sand and back.
export const SWELL = /* glsl */`
float isleSwell(vec2 p,float t){return .030*sin(t*.62+p.x*.021)+.020*sin(t*.97-p.y*.034+1.3);}
`
export const DECLARE = /* glsl */`
${FRAME}
#ifdef LAGOON
${SWELL}
uniform sampler2D isleChart;
#endif
`
// The river turns from its own green to an ocean's blue as it nears.
export const TINT = /* glsl */`
  deep = mix(deep,mix(vec3(.030,.190,.335),vec3(.007,.020,.036),night),.94*(1.-smoothstep(.96,2.1,isleRing(water.xz))));
`
// Laid over the river's own finished colour, before the air.
export const SURFACE = /* glsl */`
#ifdef LAGOON
  {
  vec2 isle = (isleAt(water.xz)-vec2(${f(SHEET.u)},0.))/vec2(${f(2*SHEET.a)},${f(2*SHEET.b)})+.5;
  vec4 told = texture2D(isleChart,isle);
  float lift = isleSwell(water.xz,time);
  float bed = told.r > .01 ? 1.2-told.r*1.8 : told.g*told.g*16.;
  float depth = bed+lift, q = (told.b-.5)*128., way = told.a;
  // The water inside the reef lies quiet: small clear ripples.
  vec3 pane = normalize(vec3((r.x+.7*vein.x+.8*quill.x*close0)*.125*calm,1.,(r.y+.7*vein.y+.8*quill.y*close0)*.125*calm));
  vec3 off = reflect(look,pane);
  off.y = abs(off.y);
  float lean = 1.-max(0.,dot(-look,pane));
  float cover = .02+.90*pow(lean,5.);
  vec3 skin = clearSky(off)*cover;
  float glint = max(0.,dot(off,sun));
  skin += (1.-night)*vec3(1.,.95,.84)*(.85*pow(glint,520.)+.05*pow(glint,40.));
  // Foam: the lap of the water on the sand, the line of the wave before it,
  // and the breakers along the reef, open where the boats go in.
  vec2 lace = texture2D(tide,water.xz*vec2(.11,.17)+drift*2.).rg, broad = texture2D(tide,water.xz*vec2(.012,.019)-drift).rg;
  // Bubbles: the holes in a sheet of foam.
  vec2 cells = texture2D(tide,water.xz*vec2(.53,.61)+drift*3.).rg;
  float holes = smoothstep(.34,.62,cells.r*.6+cells.g*.5+.10*lace.r);
  float fringe = max(1.-smoothstep(.008,.034,depth),holes*(1.-smoothstep(.02,.085+.07*lace.r,depth)));
  float age = fract(time*.095+broad.r*.9), mark = mix(.42,.03,age);
  float line = soft((depth-mark)/(.018+.035*(1.-age)))*smoothstep(.0,.35,age)*smoothstep(.30,.62,lace.g+.25*age);
  float froth = clamp(.95*fringe+.70*line*(.35+.65*holes),0.,1.)*(1.-smoothstep(260.,900.,dist));
  // The breakers.
  float roll = fract((q+10.*broad.g)/13.+time*.085), belt = smoothstep(-6.,-1.,q)*(1.-smoothstep(1.,10.,q))*(1.-way)*smoothstep(.30,.62,texture2D(tide,water.xz*.0041+.3).r);
  float crestW = smoothstep(.0,.10,roll)*(1.-smoothstep(.10,.62,roll));
  froth = max(froth,belt*smoothstep(.40,.95,crestW*.80+.34*lace.r+.10*broad.r)*.85);
  froth = max(froth,clamp(foam,0.,.8));
  vec3 spray = mix(vec3(.93,.965,.97),vec3(.25,.29,.35),night);
  // The thin dark lip the foam throws on the sand before it.
  float lip_ = smoothstep(.030,.045,depth)*(1.-smoothstep(.05,.10,depth))*(1.-froth)*(1.-smoothstep(20.,70.,dist));
  cover = max(cover,.16*lip_); skin = mix(skin,vec3(.05,.12,.12)*(1.-night),.8*lip_*.16);
  skin = mix(skin,spray,froth);
  cover = 1.-(1.-cover)*(1.-froth);
  // Out past the reef the bottom is lost, and it is the river's sea again.
  float lost = smoothstep(4.5,12.5,depth);
  lost = max(lost,smoothstep(.93,.985,length(isle-.5)*2.));
  vec3 whole = air(mix(c,spray,froth*.9),water);
  gl_FragColor = vec4(mix(air(skin/cover,water)*cover,whole,lost),mix(cover,1.,lost));
  return;
  }
#endif
`

// A smooth noise, 0 to 1, and two of it: the stroke sheet the shared paint
// carries is brushwork, and shows as such in sand and water.
export const NOISE = /* glsl */`
float isleGrain(vec2 q){vec2 i=mod(floor(q),1021.),f=fract(q);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(i.x+i.y*57.,i.x+1.+i.y*57.,i.x+(i.y+1.)*57.,i.x+1.+(i.y+1.)*57.)*.7131+vec4(0.,0.,0.,0.))*437.585);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float isleCloud(vec2 q){return isleGrain(q)*.55+isleGrain(q*2.13+7.7)*.29+isleGrain(q*4.31+3.1)*.16;}
`

// Light that has come down through the water and back, for all that lies in
// it: a finish for the shared paint (render/wash.frag). `lit` is the colour
// it would have dry.
export const UNDER = /* glsl */`
  float under=${f(WATER+.04)}-p.y;
  if(under>-.42){
    float wetB=smoothstep(-.42,-.02,under+.10*(b.r-.5));
    // Sand that the last wave reached is darker, and shines a little.
    if(under<=0.){
      lit*=mix(vec3(1.),vec3(.74,.785,.86),wetB*step(12.5,float(k))*step(float(k),13.5));
      float skyB=1.-clamp(dot(eye,N),0.,1.);
      lit+=clearSky(reflect(-eye,N))*wetB*.55*skyB*skyB*skyB;
    }else{
      lit*=vec3(.90,.89,.87);
      // The net of light the ripples throw on the bottom.
      if(dist<95.&&night<.99){
        vec2 wob=vec2(sin(p.z*.71+p.x*.23),sin(p.x*.63-p.z*.31))*1.1;
        vec2 q3=mod(p.xz*1.15+wob,6.28318)-250.,i3=q3;
        float net=1.;
        for(int n3=0;n3<4;n3++){
          float t3=(time*.55+23.)*(1.-3.5/float(n3+1));
          i3=q3+vec2(cos(t3-i3.x)+sin(t3+i3.y),sin(t3-i3.y)+cos(t3+i3.x));
          net+=1./length(vec2(q3.x*.005/sin(i3.x+t3),q3.y*.005/cos(i3.y+t3)));
        }
        net=min(2.2,pow(abs(1.17-pow(net*.25,1.4)),8.)*1.0);
        lit*=1.+(net-.28)*.62*bright*smoothstep(.05,.45,under)*(1.-smoothstep(2.2,7.,under))*(1.-smoothstep(28.,95.,dist));
      }
      float steep=max(.42,eye.y),path=under*mix(1.,.5/steep+.5,.55);
      vec3 through=exp(-path*vec3(.60,.112,.050));
      vec3 lightB=(1.-night)*vec3(.004,.105,.150)*(.35+.65*shadow)+night*vec3(.001,.010,.016);
      lit=lit*through+lightB*(1.-exp(-path*.20));
    }
  }
`
