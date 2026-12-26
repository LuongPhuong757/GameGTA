// The lit lenses of Saigon's signals: one disc a head, on the red, the
// amber or the green as the traffic's own clock has it (world/street/
// fleet.js: a queue sets off its approach's phase before each CYCLE seconds).
import {BufferAttribute,BufferGeometry,ShaderMaterial} from 'three'
import {SPAN,LIFTED} from '../road/posts.js'

export const CYCLE = 30, GREEN = 12.5, AMBER = 14.5
// The lens lit at a time, by the approach's phase: 0 red, 1 amber, 2 green.
export function lit(time,phase) {
  const age = ((time+phase)%CYCLE+CYCLE)%CYCLE
  return age < GREEN ? 2 : age < AMBER ? 1 : 0
}

function disc() {
  const n = 12, pos = [0,0,0], index = []
  for (let k = 0; k < n; k++) {
    const a = k*Math.PI*2/n
    pos.push(Math.cos(a)*.128,Math.sin(a)*.128,0)
    index.push(0,1+k,1+(k+1)%n)
  }
  const g = new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  g.setIndex(index)
  return g
}

function material(ctx) {
  const clock = {value:0}
  ctx?.tick?.(t => { clock.value = t%CYCLE })
  return new ShaderMaterial({name:'Signal lenses',uniforms:{clock},
    vertexShader:`
      uniform float clock;
      varying vec3 vLight;
      varying vec2 vAt;
      void main(){
        vec3 deep=instanceMatrix[2].xyz;
        float held=length(deep);
        float age=mod(clock+(held-${LIFTED.toFixed(1)}),${CYCLE.toFixed(1)});
        float k=age<${GREEN.toFixed(1)}?2.:age<${AMBER.toFixed(1)}?1.:0.;
        vLight=k>1.5?vec3(.16,1.,.55):k>.5?vec3(1.,.7,.12):vec3(1.,.13,.1);
        vAt=position.xy/.128;
        vec3 at=vec3(position.x-${SPAN.reach.toFixed(4)},position.y+${SPAN.y.toFixed(4)}+.32*(1.-k),0.);
        vec4 world=modelMatrix*instanceMatrix*vec4(at,1.);
        world.xyz+=deep/held*.17;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 vLight;
      varying vec2 vAt;
      void main(){ gl_FragColor=vec4(mix(vLight*1.5,vLight,smoothstep(0.,1.,length(vAt))),1.); }`})
}
export const lens = {geometry:disc,material,reach:{high:300,low:180},shadow:false}
