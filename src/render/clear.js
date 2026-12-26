// The clear sky of the streamed cities: a blue day with white clouds, and
// a dark night with stars, a moon and the city's glow along the horizon.
// Between them a short dusk. Its colours without clouds are the haze's own
// (aerial.js, clearSky), so the farthest roofs meet the sky without a seam.
import * as T from 'three'
import {aerial} from './aerial.js'

// Cloud stuff: tiling noise of six octaves in one byte, a softer one of
// three in another. Drawn once, read three times a pixel.
export function vapour(n=256){
  let seed=90217
  const random=()=>((seed=Math.imul(48271,seed)%2147483647)>>>0)/4294967296
  const cells=Float32Array.from({length:128*128},random)
  // Smooth noise that repeats every `period` cells.
  const noise=(x,y,period)=>{
    const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy)
    const at=(a,b)=>cells[((b%period+period)%period)*128+(a%period+period)%period]
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
  }
  const data=new Uint8Array(n*n*2)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let sum=0,soft=0,gain=.5,period=4
    for(let k=0;k<6;k++){
      const a=noise(x/n*period+k*7,y/n*period+k*13,period)*gain
      sum+=a
      if(k<3)soft+=a
      gain*=.52
      period*=2
    }
    data[2*(y*n+x)]=Math.min(255,sum*262)
    data[2*(y*n+x)+1]=Math.min(255,soft*291)
  }
  const map=new T.DataTexture(data,n,n,T.RGFormat)
  map.name='Clouds'
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipMapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

export function heaven(ctx){
  const mat=new T.ShaderMaterial({
    name:'Clear sky',
    defines:{CLEAR:1},
    uniforms:{...ctx.u,vapour:{value:vapour()}},
    vertexShader:/* glsl */`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
        #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position.z=0.;
        #endif
      }`,
    fragmentShader:/* glsl */`
      uniform float time,night;
      uniform vec3 sun;
      uniform sampler2D vapour;
      varying vec3 direction;
      ${aerial}
      float seed(vec3 p){
        p=fract(p*vec3(.1142,.1031,.1227));
        p+=dot(p,p.yzx+29.17);
        return fract((p.x+p.y)*p.z);
      }
      float cover(vec2 q){
        vec2 drift=vec2(.0011,.0004)*time;
        float big=texture2D(vapour,q*.21+drift*.5).g;
        float fine=texture2D(vapour,q+drift).r;
        return .52*big+.48*fine;
      }
      void main(){
        vec3 d=normalize(direction);
        vec3 c=clearSky(vec3(d.x,max(d.y,.015),d.z));
        float up=smoothstep(.0,.06,d.y);
        // The sun goes down as the evening comes.
        vec3 low=normalize(vec3(sun.x,mix(sun.y,-.12,smoothstep(0.,.62,night)),sun.z));
        float s=max(0.,dot(d,low));
        float day=1.-smoothstep(.35,.7,night);
        vec3 gold=mix(vec3(1.,.95,.84),vec3(1.,.55,.2),smoothstep(0.,.4,night));
        c+=day*gold*(.16*pow(s,8.)+.30*pow(s,90.)+.5*pow(s,900.));
        c+=day*gold*2.4*smoothstep(.99988,.99994,s);
        if(night>.01&&d.y>0.){
          vec3 field=d*150.,cell=floor(field);
          float spark=seed(cell),size=length(fract(field)-.5);
          float star=(1.-smoothstep(.03,.13,size))*smoothstep(.93,.999,spark);
          star*=.75+.25*sin(time*2.+spark*900.);
          c+=vec3(.75,.85,1.)*star*smoothstep(.05,.35,d.y)*night*night;
          vec3 moon=normalize(vec3(-.42,.52,.62));
          float m=dot(d,moon),r=length(d-moon);
          float seas=.86+.14*sin(260.*d.x+140.*d.y)*cos(190.*d.z-90.*d.y);
          c+=night*(vec3(.95,.95,.88)*seas*(1.-smoothstep(.0205,.0218,r))+vec3(.10,.13,.20)*exp(-r*9.)+vec3(.16,.18,.22)*exp(-r*42.));
        }
        if(d.y>.012){
          // A flat layer of fair-weather clouds, lit from the sun's side.
          vec2 q=d.xz/(d.y+.10)*.30;
          float a=cover(q),b=cover(q+normalize(sun.xz)*.022);
          float body=smoothstep(.455,.64,a);
          float light=clamp(.62+(a-b)*4.2-.30*smoothstep(.62,.86,a),0.,1.);
          vec3 lit=mix(vec3(.62,.69,.78),vec3(1.02,1.01,.99),light);
          float turn=4.*night*(1.-night);
          lit=mix(lit,mix(vec3(.42,.30,.42),vec3(1.05,.58,.38),light),clamp(turn,0.,1.)*.85);
          vec3 dark=vec3(.030,.034,.052)+vec3(.045,.030,.020)*exp(-d.y*5.);
          lit=mix(lit,dark,smoothstep(.45,1.,night));
          lit+=day*gold*.35*pow(s,24.);
          c=mix(c,lit,body*smoothstep(.02,.20,d.y)*mix(.92,.6,night));
        }
        gl_FragColor=vec4(c,1.);
      }`,
    side:T.BackSide,depthWrite:false
  })
  const shell=new T.Mesh(new T.SphereGeometry(10,40,22),mat)
  shell.name='Clear sky'
  shell.frustumCulled=false
  shell.renderOrder=1000
  ctx.scene.add(shell)
  return shell
}
