// What chapter 7 shows besides its fights: where the people are held, on the
// maps from the start on if the colonel's safe was opened in chapter 6, and
// the bus on fire once the riddle by it was lost or it was driven past
// (`now.broken.lua`, seven.js); the seven who are in it, behind its windows,
// and those of them who came out, by its side; and the hospital boat, out on
// the lake till its landing is held, with the one who speaks from it aboard.
// All of it hangs on the story alone, so it is the same on every machine.
import * as T from 'three'
import {createCrowd} from './crowd.js'
import {createPerson} from './friend.js'
import {thing} from './traces.js'

// Seconds of flame before only smoke is left, and from how far it is seen.
const FLAMES = 75, SEEN = 260
// The seven: how far from the place by the bus each stands, and which way he
// looks. Four of them if the bus burnt: the others are the last three, of whom
// she who counts is one (friend.js: an even seed is a woman's).
export const SEVEN = [{seed:63,dx:1.7,dz:.4,yaw:-2.8},{seed:44,dx:-1.5,dz:.9,yaw:2.7},{seed:35,dx:.5,dz:1.7,yaw:3.1},{seed:70,dx:2.9,dz:1.5,yaw:-2.5},{seed:37,dx:-2.8,dz:1.8,yaw:2.4},{seed:54,dx:-.7,dz:2.7,yaw:3},{seed:78,dx:0,dz:-.1,yaw:3.1}], OUT = 4
// Where the boat lies, by the shore and out on the lake, how fast she comes
// in, and where on her the one who speaks stands: Lâm, or Hà.
export const LAUNCH = {in:[4241.6,-47],out:[4262,-140],pace:2.2,y:-22.2,deck:.78,at:[.2,1.7]}
const ABOARD = {lam:21,ha:58}, WIDE = 320

export function scene({ctx, kit = null, motor = null, blaze}, bus) {
  const at = new T.Vector3(), drawn = kit && motor
  const crowd = drawn && createCrowd(ctx,SEVEN.map(({seed,dx,dz,yaw}) => ({seed,x:bus.x+dx,y:bus.y,z:bus.z+6.4+dz,yaw}))), seated = drawn && thing(ctx,'seated'), launch = drawn && thing(ctx,'launch')
  if (seated) seated.position.set(bus.x,bus.y,bus.z)
  let now = null, burnt = 0, way = null, clock = 0, who = null, person = null
  function people(dt, eye) {
    const {facts,broken} = now, out = facts.bus === 'stay' && now.places?.nguoi
    seated.visible = !facts.folk && !broken.lua && Math.hypot(eye.x-bus.x,eye.z-bus.z) < SEEN
    crowd.n = !out ? 0 : facts.folk === 'saved' ? SEVEN.length : OUT
    crowd.step(dt,eye,motor.position)
  }
  function boat(dt, eye, beats) {
    const {facts} = now, name = Object.keys(ABOARD).find(k => facts[k] === 'alive') ?? null, last = beats.findLastIndex(b => b.place === 'ho'), first = beats.findIndex(b => b.place === 'ho')
    if (name !== who) { person?.hide(); who = name; person = name && createPerson(ctx,ABOARD[name],0) }
    launch.visible = !!name && Math.hypot(eye.x-LAUNCH.in[0],eye.z-LAUNCH.in[1]) < WIDE
    if (!launch.visible) { person?.hide(); return }
    // She comes in while those on the shore are held off.
    const due = now.at > last || now.at >= first && now.woke > 0 ? 1 : 0, long = Math.hypot(LAUNCH.in[0]-LAUNCH.out[0],LAUNCH.in[1]-LAUNCH.out[1])
    way = way === null || now.at > last && way < .5 || way > due ? due : Math.min(due,way+LAUNCH.pace*dt/long)
    clock += dt
    const k = way*(2-way), [x,z] = [0,1].map(i => LAUNCH.out[i]+(LAUNCH.in[i]-LAUNCH.out[i])*k), y = LAUNCH.y+.05*Math.sin(clock*.9), yaw = Math.atan2(LAUNCH.in[0]-LAUNCH.out[0],LAUNCH.in[1]-LAUNCH.out[1])*(1-k)
    launch.position.set(x,y,z)
    launch.rotation.set(0,yaw,.025*Math.sin(clock*1.1))
    if (!person.ready) return
    const a = person.actor, c = Math.cos(yaw), s = Math.sin(yaw), [px,pz] = LAUNCH.at
    // Turned to the shore, or to him once he is there.
    Object.assign(a,{x:x+px*c+pz*s,y:y+LAUNCH.deck,z:z-px*s+pz*c,yaw:Math.atan2(motor.position.x-x,motor.position.z-z)})
    a.distance = (a.x-eye.x)**2+(a.z-eye.z)**2
    if (a.distance < 160**2) person.draw(clock); else person.hide()
  }
  function step(dt, state, story) {
    now = state
    if (drawn) { const eye = ctx.camera.position; people(dt,eye); boat(dt,eye,story?.chapter?.beats ?? []) }
    if (!now.broken.lua) { burnt = 0; return }
    burnt += dt
    const eye = ctx.camera.position
    if (Math.hypot(eye.x-bus.x,eye.z-bus.z) > SEEN) return
    for (const x of [-3.2,2.4]) blaze?.burn(at.set(bus.x+x,bus.y+1.5,bus.z),dt,Math.max(0,1-burnt/FLAMES),3)
  }
  return {step,crowd,watch:(dt, told, state, story) => step(dt,state,story),
    marks:() => now && !now.done && now.facts.safe === 'open' && !(now.facts.folk || now.facts.bus === 'on') ? [{kind:'goal',x:bus.x,z:bus.z,name:'Xe buýt nhốt bảy người'}] : [],
    reset(state) { now = state ?? now; way = null; if (!now?.broken.lua) burnt = 0 }}
}
