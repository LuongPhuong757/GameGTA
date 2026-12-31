// The soldier's light: the city's own plain light (render/wash.frag, CLEAR
// and OPEN_AIR) on cloth, webbing, polymer and steel, with the relief,
// roughness and metal of the model's own sheets.
import * as T from 'three'
import {shadowCode} from '../render/shadows.js'
import {aerial} from '../render/aerial.js'
import {airCode} from '../render/openair.js'

const vertexShader = /* glsl */`
attribute float kind;
varying vec3 rest_,world_,n_;
varying vec2 uv_;
varying float kind_;
#ifdef SKINNED_MARKS
uniform vec2 worn;
uniform float bare;
#endif
#ifdef CAST
uniform float cover;
#endif
#include <common>
#include <skinning_pars_vertex>
void main(){
  rest_=position;
  kind_=kind;
  uv_=uv;
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #ifdef CAST
  // Another character (cast.js): under the soldier's vest his cloth is pressed
  // flat, and under a hat or the helmet his hair.
  if(worn.x>.5&&kind<.5)transformed-=normal*.024*smoothstep(.92,.98,position.y)*(1.-smoothstep(1.47,1.55,position.y))*(1.-smoothstep(.17,.22,abs(position.x)));
  if(cover>.5&&kind>.5&&position.y>1.75){
    vec3 mid=vec3(-.005,1.75,.054),q=(position-mid)/vec3(.088,.086,.107);
    float l=length(q);
    if(l>1.)transformed=mid+(position-mid)/l;
  }
  #endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef SKINNED_MARKS
  // What he has not got is folded away: the vest with its pouches and badge,
  // the helmet with the goggles on it.
  if(worn.x<.5&&(abs(kind-1.)<.5||abs(kind-8.)<.5||abs(kind-10.)<.5)||worn.y<.5&&(abs(kind-3.)<.5||abs(kind-7.)<.5))transformed=vec3(0.,.9,0.);
  // Where another has his place (cast.js), nothing of him but the vest and helmet.
  if(bare>.5&&(kind<.5||kind>1.5&&kind<2.5||kind>3.5&&kind<6.5||abs(kind-9.)<.5))transformed=vec3(0.,.9,0.);
  #endif
  n_=normalize(mat3(modelMatrix)*objectNormal);
  vec4 w=modelMatrix*vec4(transformed,1.);
  world_=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragmentShader = /* glsl */`
uniform sampler2D colour,detail;
#ifdef SKINNED_MARKS
uniform vec2 worn;
#endif
#if defined(SKINNED_MARKS) || defined(TEAM)
// The player's own colour, and his number in the squad, 0 alone.
uniform vec4 team;
// His number, seven strokes of it, in a field two wide and four high.
float stroke(vec2 p,vec2 a,vec2 b){ vec2 d=b-a,q=p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.); return 1.-smoothstep(.27,.33,max(abs(q.x),abs(q.y))); }
float number(vec2 p,float n){
  if(n<.5||max(abs(p.x),abs(p.y)*.5)>1.4)return 0.;
  if(n<1.5)return max(stroke(p,vec2(0.,-1.7),vec2(0.,1.7)),stroke(p,vec2(-.5,1.7),vec2(0.,1.7)));
  float s=stroke(p,vec2(-.8,0.),vec2(.8,0.));
  s=max(s,stroke(p,vec2(.8,0.),vec2(.8,1.7)));
  if(n<3.5)s=max(s,max(stroke(p,vec2(-.8,1.7),vec2(.8,1.7)),stroke(p,vec2(-.8,-1.7),vec2(.8,-1.7))));
  if(n>3.5)s=max(s,stroke(p,vec2(-.8,0.),vec2(-.8,1.7)));
  return max(s,n<2.5?stroke(p,vec2(-.8,0.),vec2(-.8,-1.7)):stroke(p,vec2(.8,0.),vec2(.8,-1.7)));
}
#endif
uniform float night,mains,flash,drench;
#if defined(SKINNED_MARKS) || defined(TEAM)
// The cloth of the uniform, by suit: patches of three tones, and dust that has settled low on it.
uniform float suit;
float hash1(vec3 p){ p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float blot(vec3 x){ vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash1(i),hash1(i+vec3(1.,0.,0.)),f.x),mix(hash1(i+vec3(0.,1.,0.)),hash1(i+vec3(1.,1.,0.)),f.x),f.y),
    mix(mix(hash1(i+vec3(0.,0.,1.)),hash1(i+vec3(1.,0.,1.)),f.x),mix(hash1(i+vec3(0.,1.,1.)),hash1(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
vec3 clothOf(vec3 p){
  vec3 a,b,c;
  if(suit<.5){ a=vec3(.235,.270,.165);b=vec3(.160,.190,.115);c=vec3(.330,.320,.215); }
  else if(suit<1.5){ a=vec3(.330,.345,.350);b=vec3(.215,.230,.245);c=vec3(.440,.450,.445); }
  else { a=vec3(.150,.180,.235);b=vec3(.105,.125,.165);c=vec3(.205,.240,.300); }
  float u=blot(p*vec3(9.,13.,9.))*.65+blot(p*vec3(21.,30.,21.))*.35,v=blot(p*vec3(11.,16.,11.)+7.)*.65+blot(p*vec3(25.,34.,25.)+3.)*.35;
  vec3 t=mix(a,b,smoothstep(.53,.56,u));
  t=mix(t,c,smoothstep(.60,.63,v));
  float dust=blot(p*vec3(6.,8.,6.)+19.)*.5+blot(p*40.)*.5;
  t*=.86+.28*dust;
  return mix(t,vec3(.40,.35,.27),(1.-smoothstep(.10,.75,p.y))*.42*dust);
}
#endif
#ifdef FOE
uniform vec4 cap,vest;
#endif
uniform vec3 sun;
uniform vec4 lantern[6],flare[6],beacon;
uniform int lightCount;
varying vec3 rest_,world_,n_;
varying vec2 uv_;
varying float kind_;
/* sky */
/* aerial */
/* shadows */
void main(){
  int k=int(kind_+.5);
  float mark=0.;
  #ifdef PLAIN
  // Polymer, blued steel, walnut, bright steel, olive, glass, tan and brass,
  // with a little wear, and grain in the wood.
  vec4 paint1=vec4(0.);
  vec3 g_=rest_*vec3(260.,260.,90.);
  float worn=fract(sin(dot(floor(g_),vec3(12.9898,78.233,37.719)))*43758.5453);
  float grain=.5+.5*sin(rest_.y*620.+9.*sin(rest_.z*23.)+5.*sin(rest_.z*61.+rest_.x*90.));
  vec3 base=k==0?vec3(.115,.118,.125):k==1?vec3(.150,.156,.170):k==2?mix(vec3(.225,.118,.062),vec3(.290,.160,.086),grain*.7):k==3?vec3(.36,.37,.385):k==4?vec3(.170,.182,.118):k==5?vec3(.05,.08,.12):k==6?vec3(.52,.45,.33):vec3(.62,.47,.20);
  float rough=k==0?.62:k==1?.40:k==2?.46:k==3?.30:k==5?.16:k==7?.34:.66,metal=k==1?.75:k==3||k==7?.95:0.;
  base*=.93+.14*worn;
  rough=clamp(rough+.12*(worn-.5),.14,1.);
  #ifdef TEAM
  // Cloth of his own colour, darker, black, or checked with white; and the
  // plate on his back with the number.
  if(k>7){
    float weave=.90+.10*sin(rest_.x*900.)*sin(rest_.y*900.)+.06*(worn-.5);
    vec2 check=step(vec2(.5),fract(vec2(atan(rest_.x,rest_.z-.04)*3.2,rest_.y*34.)));
    float plain1=k==8?1.:k==9?.52:0.;
    if(k>12)base=clothOf(rest_)*(k==14?.72:1.)*weave;else
    base=(k==10?vec3(.085,.088,.095):k==11?mix(team.rgb,vec3(.86,.84,.80),abs(check.x-check.y)*.85):team.rgb*plain1)*weave;
    if(k==12)base=team.a<.5?team.rgb*.72*weave:mix(vec3(.05),vec3(.90),number((rest_.xy-vec2(0.,1.262))*vec2(-1.,1.)/.034,team.a))*weave;
    mark=k==8||k==11?1.:k==9?.5:0.;
    rough=.86;metal=0.;k=8;
  } else k=7;
  #else
  k=7;
  #endif
  #else
  vec4 paint1=texture2D(colour,uv_);
  vec4 fine=texture2D(detail,uv_);
  vec3 base=paint1.rgb;
  float rough=clamp(fine.b,.16,1.),metal=fine.a;
  #ifdef HERO
  // Strands of hair: what lies between them is not there.
  if(paint1.a<.40)discard;
  #endif
  #endif
  vec3 N=normalize(n_)*(gl_FrontFacing?1.:-1.);
  vec3 V=cameraPosition-world_;
  float dist=length(V);
  V/=max(dist,.001);
  #ifdef PLAIN
  vec3 n=N;
  #else
  // The sheet's relief, by how the sheet lies on the body here.
  vec3 dp1=dFdx(world_),dp2=dFdy(world_);
  vec2 d1=dFdx(uv_),d2=dFdy(uv_);
  vec3 a=cross(dp2,N),b=cross(N,dp1);
  vec3 tT=a*d1.x+b*d2.x,tB=a*d1.y+b*d2.y;
  float big=inversesqrt(max(max(dot(tT,tT),dot(tB,tB)),1e-20));
  vec2 t=fine.rg*2.-1.;
  float relief=k==0?1.25:1.;
  vec3 n=normalize(tT*big*t.x*relief-tB*big*t.y*relief+N*sqrt(max(.05,1.-dot(t,t))));
  #endif

  // Black and city grey: the jacket, the armour over it darker still.
  #ifndef CAST
  if(k==0)base*=vec3(.80,.81,.84);
  else if(k==1)base*=vec3(.50,.51,.53);
  else if(k==8||k==9)base*=.72;
  else if(k==2)base*=.7;
  else if(k==6)base=mix(vec3(dot(base,vec3(.3,.59,.11))),base,.80)*.62;
  #endif
  #ifdef SKINNED_MARKS
  // Plain grey cloth at the first level, slate at the second, black at the
  // third.
  if(k==1||k==8||k==3){ float l=k==3?worn.y:worn.x; base*=l<1.5?vec3(2.1,2.05,1.9):l<2.5?vec3(1.05,1.30,1.65):vec3(1.); }
  #endif
  #ifdef FOE
  // A hired gun: sand cloth, brown webbing, no badge and no red on him.
  vec2 on=uv_*vec2(4096.,2048.);
  float shade=dot(paint1.rgb,vec3(.3,.59,.11));
  if(on.x>3072.&&on.y>1536.)shade=.20;
  if(k==0)base=vec3(.80,.70,.54)*(.18+1.05*shade);
  else if(k==1||k==8||k==9)base=vec3(.39,.33,.24)*(.12+1.0*shade);
  else if(k==3)base=vec3(.66,.57,.42)*(.14+.95*shade);
  else if(k==6)base=vec3(.40,.34,.26)*(.10+.95*shade);
  else base=vec3(1.04,1.,.92)*shade*.9;
  // One of another kind than the rest (roles.js): his helmet, his vest, and a
  // band round each arm; the medic's helmet has the red cross on all sides.
  if(cap.a>.5){
    float along=(1.403-rest_.y)/.198;
    vec3 seen1=cap.rgb*(.42+1.3*shade);
    if(k==3){
      base=seen1;
      vec2 c=vec2(min(abs(rest_.x),abs(rest_.z-.05)),abs(rest_.y-1.765));
      if(vest.a>1.5&&max(c.x,c.y)<.042&&min(c.x,c.y)<.015)base=vec3(.70,.03,.03);
    }
    else if(k==1||k==8||k==9)base=vest.rgb*(.42+1.3*shade);
    else if(k==0&&abs(rest_.x)>.20&&along>.28&&along<.66)base=seen1;
  }
  #endif
  // His own colour (squad/looks.js), by which his friends know him: both
  // sleeves to the elbow and the shoulders of the jacket, the same on the vest
  // over it, and a broad band over the helmet. Never the whole helmet: that
  // is how the enemy's own are marked (roles.js).
  #ifdef VETERAN
  // His own mark: dark red round the left arm and down the helmet, as the men
  // Khôi trained once had it, and he still has (story/khoi.js).
  vec3 red=vec3(.36,.040,.048);
  if(k==0){
    // Across the upper arm, from the shoulder to the elbow.
    vec3 s=vec3(.216,1.403,.005),e=vec3(.305,1.205,.022);
    float along=dot(rest_-s,e-s)/dot(e-s,e-s);
    float band=smoothstep(.40,.415,along)*(1.-smoothstep(.60,.615,along))
      *step(-.050,rest_.x-mix(s.x,e.x,along));
    float edge=smoothstep(.40,.43,along)*(1.-smoothstep(.585,.615,along));
    base=mix(base,red*(.70+1.6*dot(base,vec3(.33)))*(.55+.45*edge),band*.94);
    rough=mix(rough,.78,band);
  }
  if(k==3){
    float stripe=1.-smoothstep(.0135,.0150,abs(rest_.x));
    stripe*=smoothstep(1.715,1.735,rest_.y);
    base=mix(base,red*(.75+.8*dot(base,vec3(.33))),stripe*.92);
  }
  #elif defined(SKINNED_MARKS)
  float light1=dot(base,vec3(.33)),ink1=0.;
  #if !defined(CAST) && !defined(HERO)
  if(k==0)base=clothOf(rest_)*(.50+2.6*light1);
  #endif
  if(k==0){
    // Along the arm, from the shoulder to the elbow.
    vec3 q=vec3(abs(rest_.x),rest_.yz),s=vec3(.216,1.403,.005),e=vec3(.305,1.205,.022);
    float along=dot(q-s,e-s)/dot(e-s,e-s),arm=step(-.060,q.x-mix(s.x,e.x,along));
    // A band round each upper arm.
    mark=arm*smoothstep(.34,.350,along)*(1.-smoothstep(.62,.630,along));
    ink1=1.-smoothstep(.0,.03,min(along-.34,.63-along));
  }
  if(k==3)mark=(1.-smoothstep(.030,.032,abs(rest_.x+.004)))*smoothstep(1.700,1.704,rest_.y);
  #ifdef CAST
  // Cloth only: not the bare arm below a short sleeve.
  mark*=paint1.a;
  #endif
  #ifdef HERO
  // One of the story's own (heroes.js) is of no one's colour.
  mark=0.;
  #endif
  if(mark>0.){
    base=mix(base,team.rgb*(.58+1.05*light1)*(1.-.75*ink1),mark*.96);
    rough=mix(rough,.80,mark);
  }
  #ifndef HERO
  if(k<=1&&rest_.z<-.03){
    // High between the shoulders, clear of the pouches on the belt, and on a
    // black plate as on the packs: white alone is lost on the pale colours. None when he plays alone.
    vec2 at1=rest_.xy-vec2(0.,1.385);
    float plate1=step(max(abs(at1.x)/.075,abs(at1.y)/.090),1.)*step(.5,team.a);
    base=mix(base,mix(vec3(.05),vec3(.86),number(at1*vec2(-1.,1.)/.034,team.a)),plate1*.96);
    mark*=1.-plate1;
  }
  #endif
  #endif
  base*=mix(1.,.62,drench);
  rough=mix(rough,rough*.45,drench);

  float facing=max(0.,dot(n,sun));
  float shadow=night<.999?/* sunlit */:0.;
  float bright=(1.-night)*shadow*smoothstep(-.05,.12,dot(N,sun));
  vec3 key=mix(vec3(1.06,.98,.86),vec3(1.05,.52,.22),smoothstep(0.,.55,night))*bright*vec3(1.30,1.20,1.06);
  vec4 skyB,backB;
  airAt(world_+N*.6,skyB,backB);
  float seen=skyOn(skyB,n);
  vec3 from=vec3(-backB.z,0.,-backB.w);
  vec3 fill=vec3(.078,.077,.080)+vec3(.420,.490,.585)*seen
    +vec3(.420,.360,.270)*backB.x*(.55-.45*n.y)
    +vec3(.520,.425,.300)*backB.y*max(0.,.5-.5*dot(n,from));
  fill+=vec3(.760,.735,.700)*(1.-seen)*(.72+.28*n.y);
  // In the shade of the towers he is lit a little more than the street is.
  fill*=1.45-.45*bright;
  float street=exp(-max(0.,world_.y+19.)*.05);
  vec3 dim=vec3(.0125,.0165,.0290)*(1.+.6*n.y)+vec3(.0110,.0150,.0250)*max(0.,dot(n,vec3(-.42,.72,.55)));
  // The street's lamps, or with the power cut the moon.
  dim+=mix(vec3(.036,.052,.086),vec3(.165,.100,.046),mains)*street+mix(vec3(.013,.017,.026),vec3(.052,.036,.024),mains)*(1.-.35*abs(n.y));
  // Something great and lit up near by (beacon: where, and how strong).
  if(beacon.w>0.){
    vec3 l=beacon.xyz-world_;
    float d=length(l);
    dim+=vec3(.36,.225,.095)*beacon.w*exp(-d*.008)*(.45+.55*max(0.,dot(n,l/d)));
  }
  // Folds and the underside of things keep the light out.
  float cup=clamp(.55+.45*dot(n,N),0.,1.)*mix(.78,1.,smoothstep(-.9,.2,n.y));
  vec3 sum=(fill*(1.-night)+dim*night)*cup+key*facing;
  vec3 lit=base*mix(1.,.45,metal)*pow(sum,vec3(.4545));

  // What it mirrors: the sun's own spot, and the sky and the street round it.
  float turn=1.-clamp(dot(V,n),0.,1.),t2=turn*turn,f=t2*t2*turn;
  vec3 tint=mix(vec3(.045),base*1.25+.05,metal);
  float a2=rough*rough;a2*=a2;
  float nh=max(0.,dot(n,normalize(V+sun))),q=nh*nh*(a2-1.)+1.;
  float cloth=k<=1||k==6||k==8?.55:1.;
  lit+=key*facing*min(7.,a2/(q*q)*.32)*(tint+.35*f)*cloth;
  vec3 r=reflect(-V,n);
  vec3 above=clearSky(vec3(r.x,max(r.y,.02),r.z))*mix(1.,.6,night);
  vec3 below=mix(vec3(.30,.28,.25),vec3(.035,.032,.036),night);
  vec3 round1=mix(below,above,smoothstep(-.15,.3,r.y)*(.35+.65*seen));
  float gloss=(1.-rough)*(1.-rough*.45);
  lit+=round1*(tint*(.35+metal)+vec3(.55*f))*gloss*cup*(k==7||k>=11||k==3?1.35:.8);
  // The sky at the edge of the figure parts him from the street.
  lit+=mix(vec3(.115,.140,.170),vec3(.045,.060,.095),night)*pow(turn,3.)*(.35+.65*seen)*cup;

  for(int i=0;i<6;i++){
    if(i>=lightCount)break;
    vec3 d=lantern[i].xyz-world_;
    float far=dot(d,d),range=max(0.,1.-far*lantern[i].w);
    vec3 l=d*inversesqrt(far+.001);
    float hot=pow(max(0.,dot(n,normalize(V+l))),mix(60.,10.,rough));
    lit+=flare[i].rgb*flare[i].w*range*range*(.54+.58*night)*((.15+.85*max(0.,dot(n,l)))*(.05+.65*base)+hot*(.06+.6*metal)*(1.-rough*.6));
  }
  // The rifle's own flash on the hands and the chest that hold it.
  lit+=vec3(1.5,.86,.36)*flash*(.12+base)*max(0.,.35+.65*n.y)*.55;
  // His colour throws back what light there is: seen by night as well.
  #if defined(SKINNED_MARKS) || defined(TEAM)
  lit+=team.rgb*mark*night*(.16+.10*n.y);
  #endif
  // The goggles' lenses.
  #ifdef CAST
  #elif defined(FOE)
  lit=mix(lit,vec3(.05,.06,.07)+.12*lit,paint1.a);
  #else
  lit=mix(lit,paint1.rgb*mix(1.9,2.2,night)+vec3(.22,.01,.01),paint1.a);
  #endif
  gl_FragColor=vec4(air(max(lit,vec3(.003)),world_),0.);
}`

// `ctx.bare`: without the city's sky and shadows, to look at the pose alone.
// `plain`: for a thing without a sheet, by what each part is made of alone;
// 'team': one with cloth of the player's own colour besides (outfit.js).
// `other`: the sheets of another character ({colour, detail}, cast.js);
// `hero`: one of the story's own (heroes.js).
export function soldierPaint(ctx, kit, body, foe = false, plain = false, other = null) {
  const own = {colour:{value:(other ?? kit).colour},detail:{value:(other ?? kit).detail},...body && !foe && {bare:{value:0}},...other && {cover:{value:0}},beacon:ctx.beacon ??= {value:new T.Vector4()},flash:foe ? {value:0} : ctx.flash ??= {value:0},drench:foe ? {value:0} : ctx.drench ??= {value:0},...foe && {cap:{value:new T.Vector4()},vest:{value:new T.Vector4()}},...body && !foe && {worn:{value:new T.Vector2(3,3)}},...(body && !foe || plain === 'team') && {suit:ctx.suit ??= {value:+new URLSearchParams(globalThis.location?.search ?? '').get('suit') || 0},team:{value:new T.Vector4(.12,.85,.77,0)}}}
  const open = !!ctx.u.openAir, cast = !!ctx.u.solar_actor
  return new T.ShaderMaterial({
    name:(foe ? 'Foe ' : '')+(body ? 'Soldier' : plain ? 'Gun' : 'Rifle'),side:T.DoubleSide,
    defines:{CLEAR:1,...open && {OPEN_AIR:1},...body && !foe && {SKINNED_MARKS:1},...other && {CAST:1},...other?.hero && {HERO:1},...foe && {FOE:1},...plain && {PLAIN:1},...plain === 'team' && {TEAM:1}},
    uniforms:{...ctx.u,lantern:ctx.u.lantern,flare:ctx.u.flare,...own},
    vertexShader,
    fragmentShader:fragmentShader
      .replace('/* sky */',open ? airCode : 'void airAt(vec3 q,out vec4 s,out vec4 b){s=vec4(0.,.5,0.,.8);b=vec4(.4,0.,0.,0.);}float skyOn(vec4 s,vec3 n){return max(0.,.5*s.w+.5*dot(n,s.xyz));}')
      .replace('/* aerial */',() => aerial)
      .replace('/* shadows */',() => cast ? shadowCode : '')
      .replace('/* sunlit */',cast ? 'sunlit(world_,N)' : '1.')
  })
}
// `paint`: whose shadow it is, for what he wears.
export const soldierDepth = paint => new T.ShaderMaterial({name:'Soldier silhouette',...paint?.uniforms?.worn && {defines:{SKINNED_MARKS:1},uniforms:{worn:paint.uniforms.worn,bare:paint.uniforms.bare}},side:T.DoubleSide,colorWrite:false,vertexShader,
  fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
