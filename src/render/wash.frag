uniform float time, wind, paint, night, mains, coverage, cutoff;
uniform vec3 sun;
uniform vec4 tone, grade;
uniform sampler2D strokeSheet;
#ifdef MEMBRANE
uniform sampler2D feltWeather;
#endif
#ifdef CARD
uniform sampler2D card;
#endif
#ifdef SURFACES
uniform highp sampler2DArray weave;
#endif
uniform vec4 lantern[6], flare[6];
uniform int lightCount;
varying vec3 vPoint, vForm, vTint, vSurface, vBoard;
varying vec2 vCard;
/* aerial */
/* shadows */

const float tileSize[16]=float[16](2.,2.4,2.,1.6,1.5,1.5,1.5,2.,3.,.6,1.,1.,3.,2.,1.,1.);
#ifdef PHOTO
// Metres across a photographed plate (render/photo.js), and how deep it is.
const float photoSize[23]=float[23](4.,3.,2.7,2.,1.5,1.5,1.5,2.,3.,.6,1.,1.,4.,2.,1.,1.,3.,2.1,3.,2.7,20.,9.,5.);
const float photoDepth[23]=float[23](.006,.012,.008,.004,0.,0.,.005,0.,0.,0.,0.,0.,.007,0.,0.,0.,.005,.008,.009,.045,.45,.05,.01);
#endif
const float finish[16]=float[16](.11,.04,.098,.24,.36,.65,.135,.16,.69,.055,.152,.069,.105,.048,.43,0.);

vec3 lamplight(vec3 p,vec3 n,vec3 eye,vec3 base,float rough){
  vec3 lit=vec3(0.);
  for (int i=0;i<6;i++){
    if(i>=lightCount)break;
    vec3 d=lantern[i].xyz-p;
    float rad2=dot(d,d);
    float fang=max(0.,1.-rad2*lantern[i].w);
    vec3 l=d*inversesqrt(.001+rad2);
    float hot=max(dot(n,normalize(eye+l)),0.);
    hot*=hot; hot*=hot; hot*=hot;
    vec3 pool=flare[i].rgb*fang*fang*flare[i].w;
    lit+=pool*((.18+.82*max(0.,dot(n,l)))*(.10+.67*base)+rough*hot*hot*.75);
  }
  return lit;
}

// A printer's screen fixed to the surface. The grid doubles its spacing
// each time the distance doubles, so a dot keeps its size in the picture
// and never slides across the wall. Every second dot and line thins out
// on the way to the next octave. Returns the distance to the nearest dot
// and line in units of their full size, and the width of one pixel.
// w is the change of q across one pixel.
vec3 halftone(vec2 q,vec2 w,float dist){
  float octave=log2(max(dist,1.5)*tone.z);
  float fine=floor(octave),between=octave-fine;
  float cell=exp2(fine),grow=exp2(between);
  vec2 g=mat2(.7071,.7071,-.7071,.7071)*q/cell;
  vec2 id=floor(g+.5);
  vec2 odd=step(.25,fract(id*.5));
  float spot=length(g-id)/(grow*(1.-between*max(odd.x,odd.y))+.0001);
  float line=abs(g.x-id.x)/(grow*(1.-between*odd.x)+.0001);
  return vec3(spot,line,.6*(w.x+w.y)/(cell*grow));
}
float gray(vec3 c){return dot(c,vec3(.265,.61,.125));}

void main(){
  vec3 p = vPoint;
  vec3 N = normalize(vForm);
  if(!gl_FrontFacing)N=-N;
  int k=clamp(int(vSurface.x+.5),0,15);
  vec3 base=vTint;
  float alpha=coverage;
#ifdef CARD
  vec4 mark=texture2D(card,vCard);
  if(mark.a<cutoff)discard;
#ifdef CARD_TRANSPARENT
  alpha*=mark.a;
#endif
  base*=mark.rgb;
#endif
  // Triplanar selection is based on the underlying surface. Vertically
  // brushed chalk on walls, long passes along the roof membrane on top.
  vec3 an=abs(N);
  vec2 page=(an.y>max(an.x,an.z))? vBoard.xz : (an.z>an.x?vBoard.xy:vBoard.zy);
  vec3 toCamera=cameraPosition-p;
  float dist=length(toCamera);
  vec3 eye=toCamera/max(.0001,dist);
  vec4 w=vec4(.5);
#ifdef SURFACES
  w=texture(weave,vec3(page/tileSize[k],float(k)));
#endif
#ifdef PHOTO
  // A photographed surface. What moves is enamel, leather and rubber: it
  // keeps its painted plate, and its bodywork none.
  int plate=k;
#ifdef IN_MOTION
  if(k<=3||k==6||k==12)w=vec4(.5);
  bool real=false;
#else
  if(k==2&&N.y>.9&&p.y<-18.9)plate=17;
  if(k==5&&N.y>.5)plate=19;
  if(k==13&&N.y>.4&&p.y<-18.9)plate=22;
  bool real=photoDepth[plate]>0.;
  if(real){
    vec2 across=dFdx(page),down=dFdy(page);
    float size=photoSize[plate];
    vec4 broad=texture2D(strokeSheet,page*vec2(.0131,.0117)+.31);
    float old=broad.r*.6+broad.g*.4+(texture2D(strokeSheet,page*.043).b-.5)*.35;
    // Old paint and patched road, in places.
    float worn=0.;
    int second=plate;
    if((plate==3||plate==0)&&an.y<.5){
      second=16;
      worn=.85*smoothstep(.50,.66,old+.10*smoothstep(-13.,-19.,p.y));
    }
    if(plate==12){second=18;worn=smoothstep(.46,.56,old);}
    w=textureGrad(weave,vec3(page/size,float(plate)),across/size,down/size);
    if(worn>.02){
      float s2=photoSize[second];
      w=mix(w,textureGrad(weave,vec3(page/s2,float(second)),across/s2,down/s2),worn);
      if(worn>.5){plate=second;size=s2;}
    }
    if(dist<60.){
      // Its relief turns the light.
      float e=.0028;
      vec3 q=vec3(page/size,float(plate));
      float here=textureGrad(weave,q,across/size,down/size).b;
      float du=textureGrad(weave,q+vec3(e,0.,0.),across/size,down/size).b-here;
      float dv=textureGrad(weave,q+vec3(0.,e,0.),across/size,down/size).b-here;
      vec2 slope=clamp(vec2(du,dv)*photoDepth[plate]/(e*size),-1.2,1.2)*(1.-smoothstep(30.,60.,dist));
      bool flatB=an.y>max(an.x,an.z);
      vec3 along=flatB||an.z>an.x?vec3(1.,0.,0.):vec3(0.,0.,1.),up=flatB?vec3(0.,0.,1.):vec3(0.,1.,0.);
      N=normalize(N-along*slope.x-up*slope.y);
    }
    base*=mix(1.,2.*w.r,.92)*(1.+(broad.r-.5)*.34);
    base*=1.+(w.g-.5)*vec3(1.1,.1,-1.1);
    base*=mix(.80,1.,smoothstep(.0,.45,w.b));
    w.rgb=vec3(.5);
  }
#endif
#endif
#if defined(MUTED) && !defined(IN_MOTION)
  // Colours mixed for a sunset, brought back to what each stuff is in plain
  // light: masonry to brick and stone, metal and roofs to greys, leaves to
  // green for the most part. What shines keeps its colour after dark.
  {
    float top=max(base.r,max(base.g,base.b)),low=min(base.r,min(base.g,base.b));
    float rich=(top-low)/max(top,.001);
    float most=k==0?.42:k==1||k==2||k==7?.34:k==3||k==11?.40:k==13&&N.y>.4?.42:k==5||k==9||k==12||k==13?.14:k==4||k==14?.50:k==8?.30:k==10?.72:k==15?mix(.55,.85,night):.60;
    float keep=min(1.,most/max(rich,.001));
    base=mix(vec3(gray(base)),base,keep);
    // Cream stone in daylight is only a little yellow.
    if(k!=8&&k!=10&&k!=15){
      float creamB=clamp(1.6-5.*abs(base.r-base.g)/max(base.r,.001),0.,1.);
      base.b=max(base.b,mix(base.b,.86*min(base.r,base.g),creamB));
    }
    // Nothing built is violet, and its metal is not blue.
    if(k!=8&&k!=15&&k!=3)base=mix(base,vec3(gray(base))*vec3(1.03,1.,.95),step(base.g,base.b)*.75);
  }
#endif
  vec4 b=texture2D(strokeSheet,page*vec2(.203,.174));
  vec4 s=texture2D(strokeSheet,page*vec2(.051,.067)+.52);
  float wash = ((b.r-.49)*.39+(s.g-.49)*.35+(b.g-.49)*.135);
  float chisel=b.b-.5;
  vec3 dx=dFdx(p), dy=dFdy(p);
  float height=(w.b-.5)*.006+(b.g-.5)*.005;
  vec3 u1=cross(dy,N),u2=cross(N,dx);
  float det=dot(dx,u1);
  vec3 scratch=(dFdx(height)*u1+dFdy(height)*u2)*sign(det)/max(.000001,abs(det));
  float relief = (k==8||k==9||k==11)?.04:(k==5?.39:1.);
  vec3 n=normalize(N-scratch*relief*(1.-smoothstep(8.,36.,dist)));
  float grip=vSurface.z;
  float glow=vSurface.y;
  if(k==15&&glow==0.)glow=1.;
  if(glow<0.)glow=-glow*mix(.35,1.,night);
  // Nothing shines by itself with the power cut.
  glow*=mix(1.,quarter(p.xz,mains),night);
  float spec=finish[k]*(w.a*1.58+.21);
  float glass=k==8?1.:0.;
#ifdef CLEAR
  // By day a lit room is only a little lighter than its window.
  if(k==8)glow*=mix(.10,1.25,night);
#endif
#ifdef CARD
  if(k==8&&glow>.3&&tone.w>.001){
    // The same few rooms repeat along a block. Give each its own lamp:
    // most amber, some paper white, a television, a neon sign next door.
    float room=fract(dot(floor(vTint*255.+.5),vec3(.1031,.11369,.13787))+glow*7.31);
    float second=fract(room*17.37+.31);
    vec3 lamp=room<.6?mix(vec3(1.12,.74,.42),vec3(1.1,.9,.6),second):
      room<.73?vec3(.9,.97,1.1):room<.83?vec3(.5,.95,1.06):
      room<.91?vec3(1.14,.56,.84):room<.95?vec3(.78,1.06,.56):vec3(1.2,.52,.3);
    float watching=room>=.73&&room<.83?.78+.22*step(.42,fract(time*(.7+2.6*second)+room*9.)):1.;
    base=mix(base,gray(base)*lamp*1.18,tone.w*.66);
    glow*=mix(1.,(.52+.95*second)*watching,tone.w);
  }
#endif
  float strength=mix(1.,.45,glass);
  float silk= k==10 ? .52:0.;
  base*=1.+strength*((w.r-.5)*.88+wash*paint);
  base+=strength*(w.g-.5)*vec3(.135,.016,-.10)*(.38+.62*base);
  float subtle=1.-smoothstep(.35,1.,glow);
  float sunDot=dot(n,sun);
  float face=dot(N,sun);
  float openSky = clamp(n.y*.51+.49,0.,1.);
  float above = smoothstep(-19.,7.,p.y);
  float pen = (b.a-.5)*.11*paint;
  float solid=smoothstep(-.03,.12,face+pen);
  float peak=max(0.,dot(eye,sun));
  float shadow=1.;
  if(subtle>.001&&night<.999)shadow=sunlit(p,N);
  float bright=(1.-night)*shadow;
  float edge=1.-clamp(dot(eye,n),0.,1.);
  float rim=edge*edge;
  float facing=max(0.,sunDot);
  float exposure=mix(facing,solid*(.42+.65*facing),paint);
  exposure+=silk*.78*smoothstep(.05,.5,-sunDot);
  float brightness=bright*exposure;
  // Blue skylight, red brick bounce, the reflected blue of the street.
  vec3 irradiance=mix(vec3(.478,.343,.452),vec3(.54,.713,.876),openSky);
  irradiance=mix(irradiance,vec3(.212,.246,.505)+vec3(.086,.106,.19)*openSky,night);
  irradiance*=mix(vec3(.768,.779,.897),vec3(1.),above);
  float bounced=clamp(-sunDot*.35+.38,0.,1.);
  vec3 bounce=mix(vec3(.046,.019,.042),vec3(.013,.098,.158),smoothstep(-6.,7.,p.y)*bounced);
  vec3 ambient=base*irradiance+bounce*(.48+base*.7);
  ambient+=vec3(.064,.009,.026)*max(0.,n.x)*(.52+.48*above)*(1.-night);
  vec3 sunColor=mix(vec3(.902,.617,.39),vec3(.917,.52,.221),paint);
  vec3 direct=brightness*(base+.067)*sunColor;
  float geometric=max(0.,dot(N,normalize(eye+sun)));
  float radial=dot(n,normalize(eye+sun));
  float specular=pow(max(0.,radial),mix(23.,90.,glass));
  float ribbon=smoothstep(.14,.37,specular+chisel*.29+b.b*.04);
  float kiss=smoothstep(.935,.995,geometric+chisel*.035);
  float tap=spec*mix(specular,mix(ribbon*.72,specular,.52)+kiss*.18,paint);
  vec3 skyglaze=vec3(.163,.277,.431)*spec*(.125+openSky+.24*night)*(.38+rim);
  float rose=pow(peak,6.);
  vec3 solar=vec3(1.56,.767,.34)*bright*max(solid,silk*.82);
  vec3 glints=solar*(1.545*tap+rim*rim*(.062+spec*.45+rose*.29));
#if defined(CARD) && !defined(CARD_TRANSPARENT)
  if(k==8)glints*=smoothstep(.62,1.,mark.a);
#endif
  // Flint on the turned metal, the blue violet of the city in window panes.
  vec3 fresnel=skyglaze*(.64+paint*(b.r-.5)*.98);
  vec3 lit=ambient+direct+glints+fresnel;
#ifdef MEMBRANE
  // Dark matte bitumen, repaired with a much glossier tar. The water
  // sheen follows the light vector, broken into brush-length reflections.
  vec2 roof=(p.xz+vec2(18.,31.))/60.;
  vec4 stain=texture2D(feltWeather,roof+vec2(b.g-.5,s.r-.5)*.003);
  vec4 dash=texture2D(strokeSheet,page*vec2(.193,.973)+.147);
  float grit=(s.b-.5)*.31+(w.r-.5)*.48+(b.a-.5)*.42;
  float pool=stain.r+grit+(dash.a-.5)*.35;
  float wet=smoothstep(.24,.47,pool);
  float slick=smoothstep(.61,.69,pool);
  float repair=clamp(stain.g*1.17,0.,1.);
  vec2 boundary=p.x>18.?vec2(min(p.x-22.,40.-p.x),min(p.z+29.,25.-p.z)):
    vec2(16.-abs(p.x),p.z>0.?min(25.-p.z,p.z-2.):min(-9.-p.z,p.z+29.));
  float cove=smoothstep(.13,1.15,min(boundary.x,boundary.y)+.28*grit);
  vec3 felt=ambient*(.92-.16*repair)+direct*.48+fresnel*.49;
  float soft=specular*(.62+.52*grit+.48*chisel);
  float gleam=smoothstep(.855,.994,peak+.075*grit+.048*chisel);
  float metallic=pow(max(0.,dot(n,normalize(eye+sun))),8.);
  felt+=solar*(.065*soft+.062*gleam*(.38+rim)+.026*metallic+
    .06*repair*soft+.009+smoothstep(.72,.94,w.a)*.17);
  felt+=vec3(.12,.08,.101)*grit;
  felt*=.69+.31*cove;
  vec3 ray=reflect(-eye,vec3(0.,1.,0.));
  float halfSky=clamp(.28+rim*.77,0.,1.);
  float west=pow(max(0.,dot(ray,sun)),5.);
  vec3 cooled=vec3(.187,.265,.46)+vec3(.42,.163,.028)*west;
  cooled=mix(cooled,vec3(.089,.135,.308),night);
  vec3 reflection=cooled*(.25+halfSky)+solar*(.195*gleam+.22*soft+.06*metallic);
  reflection+=vec3(.2,.15,.068)*(dash.b-.5);
  felt=mix(felt,felt*.72+reflection*.16,wet);
  felt=mix(felt,felt*.43+reflection*.49,slick);
  felt+=solar*slick*step(.564,dash.a+grit)*pow(max(0.,dot(ray,sun)),215.)*.72;
  vec3 flakes=mix(vec3(.98,.365,.21),vec3(.29,.74,.73),step(.04,b.g-.5));
  lit=mix(felt,flakes*(.46+bright*.53),smoothstep(.32,.49,stain.b+grit*.35));
#endif
  float sunny=solid*bright;
  // Work out where the screens can print before paying for them: the
  // turn of a round form, a cast shadow and the rim of a lamp's pool.
  // Most of a picture is none of these.
  // Where no screen is printed at all (tone, the same for the whole picture)
  // none of it is worked out.
  vec3 mesh=vec3(1.,1.,.01);
  bool screens=tone.x+tone.y>0.;
  float printed=0.,graze=0.,hatching=0.;
  vec2 pageStep=vec2(0.);
  if(screens){
    printed=(tone.x+tone.y)*(1.-smoothstep(260.,520.,dist))*smoothstep(.07,.3,abs(dot(N,eye)));
    pageStep=fwidth(page);
    vec3 turnOfForm=fwidth(N);
    float curved=smoothstep(.0008,.006,turnOfForm.x+turnOfForm.y+turnOfForm.z);
    graze=curved*shadow*smoothstep(-.12,.02,sunDot)*(1.-smoothstep(.0,.6,sunDot));
    graze*=(1.-night)*(1.-.8*glass)*subtle;
    float fallen=solid*(1.-shadow)*(1.-night);
    hatching=fallen*subtle*(1.-.7*glass)*(1.-smoothstep(70.,190.,dist));
  }
  vec3 lampPool=vec3(0.);
  float poolRim=0.;
  if(lightCount>0 && dist<50.){
    lampPool=lamplight(p,n,eye,base,spec)*(.49+.69*night)*(1.-smoothstep(30.,50.,dist));
    if(screens){
      float pool=gray(lampPool);
      poolRim=smoothstep(.003,.02,pool)*(1.-smoothstep(.04,.26,pool));
    }
  }
  if(printed*(tone.x*(graze+poolRim)+tone.y*hatching)>.004)mesh=halftone(page,pageStep,dist);
  if(grade.x>.001){
    // Group the tones. Shade leans to one family of violet and blue
    // whatever the wall is made of, and sunlight to one of peach.
    float shade=(1.-clamp(brightness*1.7,0.,1.))*(1.-night)*grade.x*strength;
    vec3 cool=mix(vec3(.50,.30,.80),vec3(.34,.34,.88),openSky*openSky);
    cool=mix(cool,vec3(.72,.24,.62),.4*bounced*(1.-above));
    float body=gray(lit);
    // Shade is never grey or black: the darkest tones are lifted into
    // the same violet.
    lit=mix(lit,cool*body*2.05+lit*.22,.50*shade)+cool*.045*shade*(1.-.6*glass);
    // Down between towers the shade is high in key: the road is a pale
    // lavender under the open sky and the walls a lighter violet.
    float canyonShade=clamp((night-mist.y)*5.,0.,1.)*shade;
    lit+=mix(vec3(.05,.035,.09),vec3(.18,.15,.29),openSky*openSky)*canyonShade*(1.-.7*glass);
    vec3 peach=vec3(1.22,.80,.56)*gray(lit);
    lit=mix(lit,peach,.24*clamp(brightness,0.,1.)*grade.x*strength*(1.-.6*glass));
  }
  if(grade.y>.001){
    // The edge of a cast shadow burns red before it turns violet.
    float ember=sunny*4.*shadow*(1.-shadow)*smoothstep(.02,.2,face);
    lit+=grade.y*ember*(base*.55+.2)*vec3(1.35,.22,.06);
  }
  if(glass>.5&&grade.z>.001&&glow<.3){
    // Dark panes mirror the evening: a hot band toward the sun, blue
    // overhead and the stepped shadow of the block across the street.
    vec3 ray=reflect(-eye,N);
    ray.xy+=(w.rg-.5)*.07;
    vec2 az=ray.xz*inversesqrt(dot(ray.xz,ray.xz)+.0001);
    float west=dot(az,normalize(sun.xz))*.5+.5;
    west*=west;
    vec3 low=mix(mix(vec3(.46,.47,.90),vec3(1.42,.60,.34),west),vec3(.15,.19,.46)+vec3(.34,.10,.05)*west,night);
    vec3 high=mix(vec3(.20,.24,.58),vec3(.05,.07,.21),night);
    float steps=floor(atan(ray.x,ray.z)*7.+floor(p.y*.035)*1.7);
    float skyline=-.1+.2*fract(sin(steps*12.9898)*43758.5453);
    vec3 mirror=mix(low,high,smoothstep(.02,.62,ray.y));
    float blocks=1.-smoothstep(skyline-.012,skyline+.012,ray.y);
    mirror=mix(mirror,mix(vec3(.14,.11,.34),vec3(.035,.045,.12),night)+.3*bounce,blocks*.8);
    // Two broad bars of shine cross the wall and slide as we pass.
    float bars=sin((page.x+.55*page.y)*.21+dot(eye.xz,vec2(N.z,-N.x))*5.+eye.y*3.);
    mirror+=(.5*low+.1)*(.22*smoothstep(.72,.8,bars)+.12*smoothstep(-.96,-.9,-bars)*step(bars,-.9));
    float glance=1.-clamp(dot(eye,N),0.,1.);
    float amount=grade.z*(.5+.4*glance*glance)*mix(1.,.55,smoothstep(160.,520.,dist));
    lit=mix(lit,mirror*(.74+.52*w.a),amount)+glints*.35*amount;
  }
  if(tone.x>.001&&mesh.z<.5){
    // Dots where the light is glancing, growing toward the shade.
    // A flat wall is one tone and stays clean. Dots belong to the
    // turn of a tank, a pipe or a dome, where the light falls away.
    float r=.5*sqrt(graze)*(1.-smoothstep(.22,.5,mesh.z));
    float ink=tone.x*printed*(1.-smoothstep(r-mesh.z,r+mesh.z,mesh.x))*smoothstep(.01,.08,graze);
    lit*=mix(vec3(1.),vec3(.66,.46,.62),.6*ink);
  }
  if(tone.y>.001&&mesh.z<.5){
    // Lines across a cast shadow.
    float weight=hatching;
    float r=(.04+.1*weight)*(1.-smoothstep(.2,.5,mesh.z));
    float ink=tone.y*printed*(1.-smoothstep(r-mesh.z,r+mesh.z,mesh.y))*smoothstep(.02,.2,weight);
    lit*=mix(vec3(1.),vec3(.56,.5,.84),.3*ink);
  }
  if(tone.x>.001&&mesh.z<.5&&poolRim>.01){
    // A pool of lamplight breaks into dots at its rim.
    float r=.52*sqrt(poolRim)*(1.-smoothstep(.22,.5,mesh.z));
    lampPool*=1.-.8*tone.x*printed*(1.-smoothstep(r-mesh.z,r+mesh.z,mesh.x));
  }
  lit+=lampPool;
  vec3 raw = base*(vec3(.52,.51,.53)*(.6+.64*openSky)+bright*facing*vec3(.85,.76,.65))+.012+glints*.57;
#ifdef CLEAR
  // Clear daylight, or a dark night lit by its lamps. The light is summed
  // as light and only then turned into the picture's own scale, so a wall
  // in shade keeps its colour and one in the sun is truly brighter.
  vec3 key=mix(vec3(1.06,.98,.86),vec3(1.05,.52,.22),smoothstep(0.,.55,night))*bright;
  vec3 fill=mix(vec3(.150,.140,.125),vec3(.215,.285,.400),openSky)*mix(.72,1.,above);
#ifdef PHOTO
  // Light walls and pavements throw the day on into the shade of a street.
  fill*=mix(1.38,1.06,above);
#ifdef MUTED
  // Deep between towers it is still broad day.
  fill*=mix(1.55,1.12,above);
#endif
#endif
  // At night the moon and the sky leave a floor to see a hold by, and the
  // lamps of the street warm the first floors.
  float streetB=exp(-max(0.,p.y+19.)*.05);
  vec3 dim=vec3(.0125,.0165,.0290)*(.55+.75*openSky)+vec3(.0040,.0060,.0110)*max(0.,dot(n,vec3(-.42,.72,.55)));
  dim+=vec3(.165,.100,.046)*streetB;
  if(k==12)dim+=vec3(.150,.088,.038);
  // With the power cut (mains) there is the moon instead.
  dim+=(1.-mains)*(vec3(-.135,-.056,.028)*streetB-(k==12?vec3(.140,.074,.012):vec3(0.)));
  // Sun through the leaves.
  fill+=(1.-night)*silk*.42*shadow*smoothstep(.05,.6,-sunDot)*vec3(1.,1.,.55);
#ifdef OPEN_AIR
  // The sky this place truly sees, and the sun the ground and the walls
  // round it throw back (openair.js).
  vec4 skyB,backB;
  airAt(p+normalize(vForm)*(gl_FrontFacing?1.:-1.)*1.7,skyB,backB);
  float seenB=skyOn(skyB,n);
  vec3 fromB=vec3(-backB.z,0.,-backB.w);
  fill=vec3(.078,.077,.080)+vec3(.420,.490,.585)*seenB
    +vec3(.420,.360,.270)*backB.x*(.55-.45*n.y)
    +vec3(.520,.425,.300)*backB.y*max(0.,.5-.5*dot(n,fromB));
#ifdef MUTED
  // Deep in a canyon the eye opens: shade there is shade, not dusk.
  fill+=vec3(.760,.735,.700)*(1.-seenB);
#endif
  key*=vec3(1.30,1.20,1.06);
  dim*=mix(.55,1.,sqrt(seenB));
#ifdef MUTED
  // A great city's own light at night: up from the avenues, down off the haze.
  dim+=vec3(.052,.036,.024)*exp(-max(0.,p.y+19.)*.016)*(.65+.35*(1.-abs(n.y)))+vec3(.0085,.0090,.0135)*(.4+.6*seenB);
  dim-=(1.-mains)*vec3(.039,.019,-.002)*exp(-max(0.,p.y+19.)*.016)*(.65+.35*(1.-abs(n.y)));
#endif
#endif
  vec3 sum=fill*(1.-night)+dim*night+key*facing;
  vec3 body=mix(base,base*.30,glass);
  // Leaves are an olive green, lighter where the sun comes through them.
  if(k==10&&dist>60.&&body.r>body.g*.8)body=mix(body,vec3(.62*body.g+.05,.55*body.r+.35*body.g,.6*body.b),.8);
  if(k==10)body=mix(vec3(gray(body)),body,.80)*vec3(1.18,1.,.80);
  lit=body*pow(sum,vec3(.4545));
  lit+=key*spec*(1.1*specular+.25*rim*rim);
  float mirrored=max(glass,k==5||k==14?.22:0.);
  if(mirrored>.01){
    vec3 back=reflect(-eye,N);
    back.xy+=(w.rg-.5)*.03;
    vec3 seen=clearSky(back);
    // Across the street stands another row of buildings.
    float across=floor(atan(back.x,back.z)*7.+floor(p.y*.035)*1.7);
    float row=.02+.26*fract(sin(across*12.9898)*43758.5453);
    vec3 block=mix(vec3(.30,.34,.38),vec3(.030,.030,.042),night);
    seen=mix(block,seen,smoothstep(row-.02,row+.02,back.y));
#ifdef MUTED
    seen=mix(vec3(gray(seen)),seen,.50);
#endif
    float turnB=1.-clamp(dot(eye,N),0.,1.);
    lit=mix(lit,seen,mirrored*(.30+.62*turnB*turnB*turnB));
    lit+=key*glass*pow(max(0.,dot(back,sun)),180.)*1.4;
  }
#ifdef OPEN_AIR
  if(mirrored<=.01&&glow<.3&&k!=10){
    // Everything mirrors a little of what stands round it: polished stone
    // and wet tiles much, old plaster hardly any.
    float roughB=clamp(1.02-w.a*.95,.16,1.);
    if(k==9||k==4)roughB=.42;
    float turnC=1.-clamp(dot(eye,n),0.,1.),t2=turnC*turnC;
    float even=(1.-roughB)*(1.-roughB*.5);
    vec3 r=reflect(-eye,n);
    vec3 above1=clearSky(vec3(r.x,max(r.y,.02),r.z))*mix(1.,.5,night);
    vec3 below1=mix(vec3(.30,.28,.25),vec3(.03,.03,.04),night);
    vec3 round1=mix(below1,above1,smoothstep(-.12,.22,r.y)*smoothstep(.04,.62,skyOn(skyB,normalize(r+n*roughB))));
    lit=mix(lit,round1,(.05+.62*t2*t2*turnC)*even*grip);
    // The sun on it, as wide as it is rough.
    float a2=roughB*roughB;a2*=a2;
    float nh=max(0.,dot(n,normalize(eye+sun))),q1=nh*nh*(a2-1.)+1.;
    lit+=key*facing*min(6.,a2/(q1*q1)*.32)*(.04+.5*t2*t2)*(1.-.5*roughB);
  }
#endif
  solar=vec3(1.05,.97,.84)*bright*solid;
  // Finishes that give up a share of the sun have none to give up here.
  direct=glints=fresnel=vec3(0.);
  lit+=lampPool*1.35;
#else
  lit=mix(raw,lit,paint);
#endif
  lit*=grip;
  lit=mix(lit,base*max(1.,glow),clamp(glow,0.,1.));
  /* finish */
#ifdef CLEAR
#ifdef MUTED
  // By day a pane shows the street and a dim room, not a sunset.
  if(k==8)lit=mix(vec3(gray(lit))*vec3(.96,1.,1.05),lit,mix(.25,1.,night));
#endif
  // The painted city's violets (its shade, its lavender stone) read as grey
  // stone in plain light. What shines by itself keeps its colour.
  float violet=max(0.,min(lit.r,lit.b)-lit.g)*.85*(1.-step(.3,glow)*(1.-glass));
  lit=max(vec3(0.),lit+violet*vec3(-.8,.25,-.8));
#endif
  // A cool shadow on the masonry picks up the same copper as the
  // high windows on the opposite side of the avenue.
  vec3 rooftops=air(max(lit,vec3(.002)),p);
  float neighborhood=paint*smoothstep(112.,313.,cameraPosition.y)*smoothstep(286.,732.,dist);
  // Only from high up, and far off.
  vec3 result=rooftops;
  if(neighborhood>0.){
    float shadeLift=1.-smoothstep(86.,206.,p.y);
    float blueShift=neighborhood*shadeLift*(smoothstep(-292.,-138.,p.z));
    float warmth=smoothstep(.26,.79,.38+(vTint.r-vTint.b)*1.41+dot(n,sun)*.28);
    vec3 burnt=mix(vec3(.062,.039,.082),vec3(.321,.066,.024),warmth);
    vec3 tone=rooftops*mix(vec3(.82,.645,.71),vec3(.79,.574,.664),warmth);
    tone+=burnt*(1.-night)*(.06+.29*max(0.,n.y)+.27*warmth);
    result=mix(rooftops,tone,.15*blueShift*(1.-night));
    float story=smoothstep(54.,161.,p.y);
    float rake=smoothstep(.216,.927,dot(n,sun));
    result+=neighborhood*(1.-night)*rake*story*vec3(.125,.027,.014);
    result+=neighborhood*night*vec3(.003,.004,.014);
  }
  gl_FragColor=vec4(result,alpha);
}
