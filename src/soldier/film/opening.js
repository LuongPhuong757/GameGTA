// The first film: what is seen, picture by picture (script.js has what is
// said). Each: `on(s)` once as it begins, `draw(s, t, long, dt)` every tick,
// t seconds in; `cat`: how the soldier himself is to be, or null where he is
// not in it. All of it near where the first chapter begins, so that no part of
// the city has to be fetched for it; heights are over the street there.
import * as T from 'three'

const {lerp,smoothstep,clamp} = T.MathUtils, PI = Math.PI
const ease = (t, a, b) => smoothstep(t,a,b), STREET = -19.2
// Where the yard is, the studio, the door, and the gate.
const YARD = [101,-10], ROOM = [50,9,-52], LANE = 47.5, DOOR = [61.7,12.0], GATE = [50,-40]
const HUE = '#3f5c4e', UNIFORM = {head:1,face:0,back:0,hue:HUE}
// The yard as they stand in it: so far to the right, so far ahead.
const FORE = [.8,-.6], AHEAD = Math.atan2(...FORE), yard = (r, f) => [YARD[0]+FORE[0]*f-FORE[1]*r,YARD[1]+FORE[1]*f+FORE[0]*r]
const on = (s, r, f) => { const [x,z] = yard(r,f); return [x,s.up,z] }

export const opening = {
  // Dawn on the roof they drill on: three from behind, before them the old man,
  // and past him the city.
  san:{
    on(s) { s.up = s.floor(YARD[0],YARD[1],60); s.dress(UNIFORM); s.men[0].look({head:1,hue:HUE}); s.men[1].look({head:1,back:2,hue:HUE}); s.men[2].look({head:1,hue:'#4a4a3c'}) },
    draw(s, t, long, dt) {
      const y = s.up, k = t/long
      s.light(.55)
      s.wind(t)
      const [mx,mz] = yard(-4.6,8.2)
      s.at(s.set.mast,mx,y,mz).scale.y = .72
      s.at(s.set.flag,mx+.92*Math.cos(.35),y+4.35,mz-.92*Math.sin(.35),.35)
      s.men[2].put(dt,...on(s,-.16,2.7),AHEAD,{hold:'one'})
      s.men[0].put(dt,...on(s,.95,.15),AHEAD+.03,{gun:true})
      s.men[1].put(dt,...on(s,2.1,.3),AHEAD-.02,{gun:true})
      const [x,z] = yard(lerp(1.15,.95,k),lerp(-4.9,-4.2,k)), [u,w] = yard(.35,4)
      s.eye(x,y+lerp(.62,.80,k),z,u,y+lerp(1.95,1.80,k),w,38)
    },
    cat(s) { const [x,y,z] = on(s,-.35,0); return {x,y,z,yaw:AHEAD-.02,badge:true,gun:true} }},
  // The same yard, another day: his cap on the stone, theirs in their hands.
  tang:{
    on(s) { s.dress({...UNIFORM,head:0}); for (const m of s.men) m.look({head:0}) },
    draw(s, t, long, dt) {
      const [x,z] = YARD, y = s.up, k = ease(t/long,0,1)
      s.light(.16)
      s.at(s.set.bier,x,y,z,PI/2)
      s.at(s.set.pall,x-.30,y+.703,z,0,-PI/2)
      s.at(s.set.beret,x+.52,y+.705,z+.10,-.5)
      for (const [i,dx] of [-1.15,.62,1.55].entries()) { s.men[i].put(dt,x+dx,y,z-1.35-.1*(i%2),.04*(1-i),{pitch:1.15,badge:false}); s.cap(i,s.men[i].figure) }
      s.cap(3,s.figure)
      s.eye(x+lerp(1.05,.78,k),y+lerp(1.30,1.20,k),z+lerp(2.35,1.85,k),x+lerp(.05,.14,k),y+.88,z-.3,34)
    },
    cat:s => ({x:YARD[0]-.25,y:s.up,z:YARD[1]-1.42,yaw:.02,pitch:1.15,hold:'pistol',badge:false,gun:false})},
  // Morning over the city.
  pho:{
    draw(s, t, long) {
      const k = t/long
      s.light(0)
      s.eye(lerp(118,96,k),STREET+lerp(92,78,k),lerp(210,150,k),lerp(20,24,k),STREET+34,lerp(-150,-180,k),42)
    }},
  // Down in it: their white posts along the kerb, and a lorry of theirs.
  tram:{
    on(s) { s.gone1 = false },
    draw(s, t, long) {
      const k = t/long, z = lerp(-122,-40,k)
      s.light(0)
      if (!s.gone1) { s.gone1 = true; s.say('engine',long+.4,.05) }
      for (const [i,p] of s.set.posts.entries()) {
        const x = 36.1, at = -59.5-i*8.5, y = s.floor(x,at)
        s.at(p,x,y,at,.55)
        s.at(s.set.plates[i],x+.196*Math.sin(.55),y+1.17,at+.196*Math.cos(.55),.55)
      }
      s.car('truck',41.4,z,0,{travel:z,paint:0xf4f7f7})
      for (const [i,f] of s.set.flanks.entries()) s.at(f,41.4+(i ? -1.13 : 1.13),STREET+1.95,z-.95,i ? -PI/2 : PI/2)
      s.eye(lerp(44.6,44.0,k),STREET+1.5,lerp(-51.5,-52.5,k),lerp(37.6,38.8,k),STREET+1.75,-78,44)
    }},
  // Six o'clock, a small studio, the telephone.
  thu:{
    on(s) { s.rings = 0 },
    draw(s, t, long, dt) {
      // It rings till it is taken up.
      if (s.rings < 2 && t > [.25,s.first-.35][s.rings]) s.say(s.rings++ ? 'swap' : 'ring')
      studio(s,t,dt)
      const [x,y,z] = ROOM, k = ease(t/long,0,1)
      s.light(.52)
      s.within(.20,.16,.13)
      s.lamp(x+.78,y+STREET+1.30,z-1.60,.85,1.5,1.02,.55,1.15)
      s.eye(x+lerp(1.05,.62,k),y+STREET+lerp(1.62,1.50,k),z+lerp(1.55,.75,k),x+.02,y+STREET+1.12,z-1.75,40)
    }},
  // Another evening: the lamp is out, the sheet lies before her.
  tin:{
    draw(s, t, long, dt) {
      studio(s,t,dt,true)
      const [x,y,z] = ROOM, k = ease(t/long,0,1)
      s.light(.30)
      s.within(.46,.50,.56)
      s.lamp(x,y+STREET+2.2,z-1.2,1.1,.42,.10,.07,.35)
      s.eye(x+lerp(.72,.50,k),y+STREET+lerp(1.66,1.60,k),z+lerp(-.42,-.62,k),x+lerp(-.16,-.14,k),y+STREET+.84,z-1.62,40)
    }},
  // The streets, empty already.
  vang:{
    on(s) { s.whistled = false; s.say('engine',6,.03) },
    draw(s, t, long) {
      const k = t/long, {set} = s
      s.light(.36)
      if (t > s.spoken+.25 && !s.whistled) { s.whistled = true; s.say('tune','ut',.55) }
      s.at(set.cases[0],49.4,STREET+.02,37.6,.5)
      s.at(set.stands[0],52.3,STREET+.02,33.4,-.3)
      s.at(set.stands[1],46.2,STREET+.02,27.5,.9)
      s.at(set.shoe,50.72,STREET+.03,39.0,2.5)
      const far = 7.5*Math.max(0,t-.3)+Math.max(0,t-1)**2*.55
      s.car('bus',LANE+3.4,21-far,PI,{lights:true,travel:-far})
      s.eye(lerp(51.4,51.15,k),STREET+lerp(.46,.40,k),lerp(42.2,41.2,k),50.2,STREET+lerp(.62,.86,k),20,40)
    }},
  // Their gate, drawn shut across the street.
  cong:{
    on(s) { s.shut = false; s.say('engine',5,.018) },
    draw(s, t, long) {
      const [x,z] = GATE, {set} = s, k = ease(t,.6,long-2.2), open = 5.3*(1-k)
      s.light(.44)
      s.at(set.fence,x,STREET+.02,z)
      for (const n of [0,1]) {
        const q = n ? 1 : -1
        s.at(set.leaves[n],x+q*(2.72+open),STREET+.02,z+(n ? .05 : -.05))
        s.at(set.bands[n],x+q*(2.72+open),STREET+2.42,z+(n ? .12 : .02))
      }
      if (k >= .995 && !s.shut) { s.shut = true; s.say('clang',.7) }
      s.eye(x+lerp(-3.4,-1.6,t/long),STREET+lerp(1.7,1.5,t/long),z+lerp(15.5,12,t/long),x+.5,STREET+2.0,z,42)
    }},
  // From door to door.
  cua:{
    on(s) { s.knocks = -1; s.dress(null) },
    draw(s, t, long) {
      const [x,z] = DOOR
      s.light(.52)
      s.eye(x-lerp(3.6,3.2,t/long),s.floor(x-.9,z)+1.55,z+lerp(2.5,2.1,t/long),x-.3,s.floor(x-.9,z)+1.46,z-.35,42)
    },
    cat(s, t) {
      const beat = [1.0,1.32,1.64,4.3,4.62].findIndex(b => t >= b && t < b+.3), since = beat < 0 ? 1 : (t-[1.0,1.32,1.64,4.3,4.62][beat])/.3
      if (beat > s.knocks) { s.knocks = beat; s.say('knock') }
      const up = ease(t,.2,.8)*(1-ease(t,2.3,3.0))+ease(t,3.7,4.2)*(1-ease(t,5.3,6))
      return {x:DOOR[0]-.86,y:s.floor(DOOR[0]-.9,DOOR[1]),z:DOOR[1],yaw:PI/2,gun:false,badge:true,hold:'one',slash:up > .02 ? .16+.10*up+.05*Math.sin(PI*clamp(since,0,1))*up : -1,glance:ease(t,5.4,6.4)*.5}
    }},
  // The last one left stands at the kerb.
  don:{
    on(s) { s.dress(null) },
    draw(s, t, long) {
      s.light(.60)
      s.eye(lerp(46.5,47.2,t/long),STREET+1.2,lerp(27,26.2,t/long),lerp(57.6,57.8,t/long),STREET+2.6,9,36)
    },
    cat:(s, t) => ({x:57.5,y:s.floor(57.9,12.6),z:12.6,yaw:-PI/2-.9,gun:false,badge:true,hold:'one',glance:.45*Math.sin(t*.9-.6)})},
  // The lamps of a car; then shots.
  den:{
    on(s) { s.fired = 0; s.dress(null); s.say('engine',3.6,.09) },
    draw(s, t, long, dt) {
      const go = clamp(t/3.0,0,1), z = lerp(-58,-3.2,1-(1-go)**1.7)
      s.light(.86)
      s.car('van',LANE+7.0,z,0,{lights:true,travel:z,dip:.03*ease(t,2,3)*(1-ease(t,3,3.4))})
      const shake = s.fired ? .012 : 0
      s.eye(57.8+shake*Math.sin(t*91),STREET+1.32+shake*Math.cos(t*77),17.6,lerp(55.4,55.0,t/long),STREET+1.45,-12,34)
      for (const [k,at] of [3.05,3.19,3.33,3.72,3.86].entries()) if (t >= at && s.fired <= k) { s.fired = k+1; s.say('shot') }
      // What the shots light up: he, and the air before the car.
      const flare = s.fired ? Math.max(0,1-(t-[3.05,3.19,3.33,3.72,3.86][s.fired-1])/.08) : 0
      s.lamp(54.6,STREET+1.5,1.2,6,0,0,0,flare*2.6)
      if (flare > .05) { s.at(s.set.flash,54.2+.22*(s.fired%2),STREET+1.42,1.1,0,0).scale.setScalar(.6+.5*flare); s.set.flash.rotation.z = s.fired*1.9 }
    },
    cat:(s, t) => ({x:55.5,y:s.floor(55.5,9.6),z:9.6,yaw:PI,gun:false,badge:true,hold:'one',impact:0,twist:0,crouch:ease(t,3.1,3.5)})},
  // Nothing to be seen: a voice; and then the name of the chapter.
  toi:{black:true,draw(s) { s.light(0) }},
  ten:{black:true,title:true,draw(s) { s.light(0) }},
  // Day. The pistol beside him; he gets up, and the eye comes round behind him.
  day:{
    on(s) { s.dress(null) },
    draw(s, t, long) {
      const p = s.home, up = ease(t,2.4,4.6), turn = ease(t,1.6,long-.4), k = ease(t,long-2.6,long)
      s.light(0)
      const a = lerp(.62,0,turn)*PI, r = lerp(1.75,2.6,ease(t,1,long-1)), y = p.y+lerp(.22,1.75,ease(t,1.8,5.2))
      // Round his right side, from before his head to his back.
      s.eye(p.x+r*Math.sin(a),y,p.z+r*Math.cos(a),p.x+lerp(.10,0,turn),p.y+lerp(.20,1.42,up),p.z-lerp(.25,.0,turn),lerp(44,52,turn))
      s.mix = k
      if (t < 3.05) { s.pistol.visible = true; s.pistol.position.set(p.x+.46,p.y+.028,p.z-.52); s.pistol.rotation.set(0,2.3,PI/2,'YXZ') }
    },
    cat(s, t) {
      const lie = 1-ease(t,2.5,4.0), kneel = ease(t,2.3,3.2)*(1-ease(t,4.0,5.4))
      return {x:s.home.x,y:s.home.y,z:s.home.z,yaw:PI+s.yaw,prone:lie,crouch:kneel,pitch:lerp(.95,0,ease(t,.9,2.4)),gun:t >= 3.05,badge:false,hold:s.hold,glance:.4*ease(t,4.6,5.4)*(1-ease(t,6,7))}
    }}
}

// The studio, wherever it stands: over the street, its window to the city.
function studio(s, t, dt, read = false) {
  const [x,over,z] = ROOM, y = over+STREET, {set,at} = s
  at(set.room,x,y,z)
  at(set.stool,x-.08,y,z-.92)
  at(set.foam[0],x-1.75,y+1.38,z-2.02); at(set.foam[1],x+1.75,y+1.38,z-2.02)
  at(set.foam[2],x-2.28,y+1.38,z,PI/2); at(set.foam[3],x+2.28,y+1.38,z,-PI/2)
  at(set.clock,x+1.42,y+1.80,z-1.99)
  at(set.air,x-1.48,y+2.36,z-1.96)
  at(set.cups[0],x+.10,y+.76,z-1.40,-.6)
  at(set.cups[1],x+.62,y+.76,z-1.50,.4)
  if (read) at(set.page,x-.09,y+.766,z-1.42,.06,-PI/2)
  const {actor} = s.vy
  Object.assign(actor,{x:x-.08,y,z:z-.92,yaw:PI,role:'cafe',seatHeight:.47,posture:0,notice:0,lookHeight:read ? -.35 : -.05,distance:0})
  s.vy.draw(t)
}
