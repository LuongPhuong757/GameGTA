// Someone the squad has to bring out alive, and whom its own fire can kill: he
// sits bound in a house (houses.js) till he is cut loose, then keeps near one
// of them, behind him while all is quiet, low behind something and out of the
// line of fire while there are men about. The enemy wants him alive: nothing
// of theirs does him harm. The first round of the squad's in his body wounds
// him; another, one in the head, or a blast close by, and he is dead. Both are
// bells of the story's (`now.broken`, director.js): '<id>-hurt', '<id>-down',
// and '<id>-mute' if he had no time for a last word. A task begun again has him as
// he was when it began (director.js: keep, back). He is dead for good only once
// the squad has chosen to go on without him: then the next task's start holds it.
//
// A chapter's `ward`: {id, name, seed, place: where he is held, free: the last
// beat in which he is bound, rest: {at: [beats], place, dx, dz}: where he waits
// meanwhile, gone: [beats] in which he is not there, safe: [beats] in which
// nothing can happen to him any more, hurt: [lines] once he is wounded}.
//
// One machine runs him and counts the rounds; the others draw him where they
// are told he is: pack, watch.
import {Matrix4} from 'three'
import {SIT,createPerson,suitcase} from './friend.js'
import {between,sign} from './allies.js'
import {listen} from './houses.js'
import {createTrack} from '../../squad/track.js'

// So long a burst counts for one round; how wide he is, and his head.
export const BURST = 1
const GIRTH = .34, SKULL = .17, NECK = .27
// How far off he runs to catch up, and is lost; how near an enemy makes him
// keep low; and how he goes: metres a second, in peace, in haste, wounded.
const TRAIL = 6.5, LOST = 48, NEAR = 45, WALK = 3.4, RUN = 6.2, LAME = .74
const LOW = .36, UP = .82, HUE = '#c9d6c2'
const cut = v => Math.round(v*100)/100, wrap = a => Math.atan2(Math.sin(a),Math.cos(a)), any = (a, b) => a+(b-a)*Math.random()
const smooth = (v, a, b) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t) }

// What a round from one point to another strikes of someone at `p` who is
// `tall`: 'head', 'body' or null.
export function struck(from, to, p, tall = 1.75) {
  const dx = to.x-from.x, dz = to.z-from.z, l = dx*dx+dz*dz, t = l ? Math.min(1,Math.max(0,((p.x-from.x)*dx+(p.z-from.z)*dz)/l)) : 0
  const y = from.y+(to.y-from.y)*t-p.y, off = Math.hypot(from.x+dx*t-p.x,from.z+dz*t-p.z)
  return y < 0 || y > tall ? null : y > tall-NECK ? off < SKULL ? 'head' : null : off < GIRTH ? 'body' : null
}

export function createWard(ctx, spec, {motor, crew, foes, battle, marks, wrecks, fired, geo, say = () => {}, person = createPerson(ctx,spec.seed)}) {
  const {actor} = person, seat = ctx.scene ? suitcase(ctx) : null, arrow = ctx.scene ? sign(ctx) : null, track = createTrack([3])
  const HURT = spec.id+'-hurt', DOWN = spec.id+'-down', MUTE = spec.id+'-mute'
  const a = motor.position.clone(), b = a.clone()
  // Shot down he sinks to the ground and over on his side, his knees drawn up:
  // all of him turned about the way he faces, `laid` 0 to 1.
  let laid = 0
  const over = new Matrix4()
  actor.afterPose = (who, t, bones) => {
    if (!laid) return
    over.makeRotationZ(1.5*laid).setPosition(.35*laid,.23*laid,0)
    for (const m of bones) m.premultiply(over)
  }
  // `me`: where he is; null till it is known.
  let me = null, now = null, clock = 0, last = -9, tick = 0, bowed = 0, run = 0, heading = 0
  const floor = (x, z, y) => motor.feet.below(x,y+1,z,3.4)?.y ?? y
  const clear = (p, q) => geo.cast(p,q,.03,false) > p.distanceTo(q)-.05
  // 'bound', 'loose', 'down', or null: not there.
  function stage(o) {
    if (!o || o.at < 0 || !o.places[spec.place]) return null
    if (o.broken[DOWN]) return 'down'
    return o.at <= spec.free ? 'bound' : spec.gone?.includes(o.at) ? null : 'loose'
  }
  const at = (x, y, z, yaw) => ({x,y,z,yaw,v:0,low:0,way:null,to:null,hold:0,lost:0,danger:false})
  const spot = o => { const p = o.places[spec.place]; return at(p.x,p.y,p.z,p.yaw ?? 0) }

  // ---- what is done to him ------------------------------------------------------
  const counts = () => { const s = stage(now); return !!me && (s === 'bound' || s === 'loose') && !foes.following && !now.done && !now.late && !spec.safe?.includes(now.at) }
  const tell = (head, line, cue) => { const news = {head,line,time:3,bad:true}; battle.news = news; say(cue); battle.told?.({news:{...news}}) }
  function hit(part) {
    if (part === 'body' && clock-last < BURST) return
    last = clock
    if (part === 'body' && !now.broken[HURT]) {
      now.broken[HURT] = 1
      tell('Bạn bắn trúng '+spec.name+'!','Thêm một phát nữa là mất anh ấy','fizz')
      now.queue.unshift(...spec.hurt ?? [])
      return
    }
    now.broken[DOWN] = 1
    if (part !== 'body') now.broken[MUTE] = 1
    tell(spec.name+' đã gục','Trúng đạn của bạn','fizz')
  }
  const tall = () => stage(now) === 'bound' ? 1.12 : 1.75-.57*me.low
  listen({crew,foes,marks,wrecks,fired,geo},{counts,round:(from,to) => { const part = struck(from,to,me,tall()); if (part) hit(part) },blast:(from,near) => { if (near(me)) hit('blast') }})

  // ---- where he goes -------------------------------------------------------------
  const awake = () => foes.men.filter(m => m.on && !m.dead && !m.calm && Math.hypot(m.march.position.x-me.x,m.march.position.z-me.z) < NEAR)
  const inWay = (x, z, about, wide = 2.2) => about.some(m => crew.list.some(c => !c.down && !c.away && between(c.position,m.march.position,x,z,wide)))
  // By a wall and near whom he goes with, where none of them sees him; never
  // between the squad and the enemy.
  function hide(lead, about) {
    const {ground,position:q} = lead, ways = about.slice(0,3)
    let best = null
    for (let n = 0; n < 22; n++) {
      const turn = any(0,6.283), r = any(2.6,11), x = Math.floor(q.x+Math.cos(turn)*r)+.5, z = Math.floor(q.z+Math.sin(turn)*r)+.5
      if (!ground.open(Math.floor(x),Math.floor(z)) || inWay(x,z,about) || crew.off(x,z) < 1.8) continue
      const y = ground.height(x,z), seen = ways.filter(m => clear(a.copy(m.march.position).setY(m.march.position.y+1.5),b.set(x,y+.7,z))).length
      let score = any(0,2)-seen*7-.25*Math.hypot(x-me.x,z-me.z)-.2*r
      if ([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v]) => !ground.open(Math.floor(x)+u,Math.floor(z)+v))) score += 4
      for (const m of ways) score += Math.min(3,.12*Math.hypot(x-m.march.position.x,z-m.march.position.z))
      if (!best || score > best.score) best = {x,z,score}
    }
    return best
  }
  function send(ground, to) { me.way = ground.route(me.x,me.z,to.x,to.z,6000); me.to = {x:to.x,z:to.z} }
  function think() {
    const up = crew.up(), far = c => Math.hypot(c.position.x-me.x,c.position.z-me.z), lead = up.reduce((p,c) => !p || far(c) < far(p) ? c : p,null)
    if (!lead?.ground?.ready) return
    const q = lead.position, {ground} = lead, off = far(lead), about = awake(), {rest} = spec, post = rest?.at.includes(now.at) && now.places[rest.place]
    if (Math.hypot(lead.velocity.x,lead.velocity.z) > 1.5) heading = Math.atan2(lead.velocity.x,lead.velocity.z)
    me.danger = about.length > 0
    if (post) { const to = {x:post.x+rest.dx,z:post.z+rest.dz}; if (!me.way && Math.hypot(to.x-me.x,to.z-me.z) > 1) send(ground,to); if (off < LOST) return }
    // With no way to them, or far behind: by another way, unseen.
    me.lost = off > LOST || off > TRAIL*2 && !me.way ? me.lost+.25 : 0
    if (me.lost > 2.5) { const to = foes.gate?.(ctx.camera,true,12,34); if (to) { me = at(to.x,floor(to.x,to.z,q.y),to.z,heading); return } }
    if (about.length && off < 24) {
      if (me.way) return
      if (me.hold > 0 && !inWay(me.x,me.z,about,1.6)) return
      const to = hide(lead,about)
      me.hold = to ? any(5,9) : .5
      if (to) send(ground,to)
      return
    }
    if (off < TRAIL && !me.way) return
    const s = Math.sin(heading), c = Math.cos(heading), x = q.x-s*2.8-c*2, z = q.z-c*2.8+s*2
    if (me.way && Math.hypot(me.to.x-x,me.to.z-z) < 3) return
    const to = ground.settle(x,z)
    send(ground,to && Math.hypot(to[0]+.5-q.x,to[1]+.5-q.z) < 6 ? {x:to[0]+.5,z:to[1]+.5} : q)
  }
  function go(dt) {
    me.hold -= dt
    if ((tick -= dt) <= 0) { tick = .25; think() }
    const near = crew.nearest(me.x,me.z).position, off = Math.hypot(near.x-me.x,near.z-me.z)
    let want = 0, x = 0, z = 0
    while (me.way?.length && Math.hypot(me.way[0]-me.x,me.way[1]-me.z) < .3) me.way.splice(0,2)
    if (!me.way?.length) me.way = null
    else {
      const l = Math.hypot(me.way[0]-me.x,me.way[1]-me.z)
      x = (me.way[0]-me.x)/l; z = (me.way[1]-me.z)/l
      want = Math.min(l*8,(me.danger || off > TRAIL*1.6 ? RUN : WALK)*(now.broken[HURT] ? LAME : 1))
    }
    // Up first, then off.
    me.v += ((me.low > .5 ? 0 : want)-me.v)*(1-Math.exp(-9*dt))
    me.low += ((!me.way && me.danger ? 1 : 0)-me.low)*(1-Math.exp(-7*dt))
    me.x += x*me.v*dt; me.z += z*me.v*dt
    if (me.way) me.yaw += wrap(Math.atan2(x,z)-me.yaw)*(1-Math.exp(-12*dt))
    else if (off < 9) me.yaw += wrap(Math.atan2(near.x-me.x,near.z-me.z)-me.yaw)*(1-Math.exp(-4*dt))
    // Aside for whoever walks into him, where there is room.
    if (off < .7 && off > .01) { const u = me.x+(me.x-near.x)/off*2*dt, v = me.z+(me.z-near.z)/off*2*dt; if (crew.nearest(u,v).ground?.open(Math.floor(u),Math.floor(v))) { me.x = u; me.z = v } }
    me.y += (floor(me.x,me.z,me.y)-me.y)*(1-Math.exp(-16*dt))
  }

  // ---- how he is seen --------------------------------------------------------------
  function show(dt, is) {
    const eye = ctx.camera.position, far = Math.hypot(me.x-eye.x,me.z-eye.z), p = motor.position
    if (seat) { seat.visible = is === 'bound' && far < 160; if (seat.visible) { seat.position.set(me.x,me.y,me.z); seat.rotation.y = me.yaw } }
    if (arrow) { arrow.visible = is === 'loose' && far < 70; arrow.position.set(me.x,me.y+2.2-.6*me.low,me.z); arrow.material.uniforms.down.value = now.broken[HURT] ? 1 : 0 }
    if (person.shade) person.shade.visible = far < 160
    if (!person.ready) return
    if (far > 160) return person.hide()
    const still = me.v < .6
    run += ((still ? 0 : 1)-run)*(1-Math.exp(-9*dt))
    if (Math.abs(run-(still ? 0 : 1)) < .02) run = still ? 0 : 1
    actor.stride = Math.min(3.1,1.2+me.v*.22)
    actor.phase = (actor.phase+me.v*dt/actor.stride)%1
    bowed = is === 'down' ? bowed+dt : 0
    const sunk = smooth(bowed,0,1.1), bow = now.broken[MUTE] ? smooth(bowed,.5,1.6) : smooth(bowed,1,3)*.5+smooth(bowed,7,10)*.5
    laid = is === 'down' ? smooth(bowed,.2,1.2) : 0
    const low = is === 'bound' ? SIT : is === 'down' ? Math.min(UP-(UP-LOW)*me.low,UP-(UP-.22)*sunk) : me.low > .02 ? UP-(UP-LOW)*me.low : null
    Object.assign(actor,{x:me.x,y:me.y,z:me.z,yaw:me.yaw,distance:far*far,role:low === null ? 'wait' : 'sit',seatHeight:low ?? undefined,posture:is === 'loose' ? 2 : 1,notice:bow,lookHeight:-.72*bow})
    if (is === 'bound') { actor.x += Math.sin(me.yaw)*.06; actor.z += Math.cos(me.yaw)*.06 }
    if (low === null) person.draw(clock,'jog',run); else person.draw(clock)
    // Nobody walks through one who sits there.
    const dx = p.x-me.x, dz = p.z-me.z, l = Math.hypot(dx,dz)
    if (is === 'bound' && l < .5 && Math.abs(p.y-me.y) < 1.5) { p.x = me.x+(l > .01 ? dx/l : 1)*.5; p.z = me.z+(l > .01 ? dz/l : 0)*.5 }
  }
  function away() { if (seat) seat.visible = false; if (arrow) arrow.visible = false; if (person.shade) person.shade.visible = false; if (person.ready) person.hide() }

  const ward = {id:spec.id,following:false,moment:null,
    get stage() { return stage(now) },
    // Where he is, for the maps and for whoever tries the game out.
    get at() { return me && stage(now) ? me : null },get tall() { return tall() },
    step(dt, state) {
      clock += dt
      now = state
      const is = stage(now)
      if (!is) { me = null; return away() }
      if (is === 'bound') me = spot(now)
      else if (!me) {
        // After a fall he is by the one he goes with.
        const c = crew.nearest(motor.position.x,motor.position.z), q = c.position, s = is === 'loose' && c.ground?.ready && c.ground.settle(q.x-Math.sin(heading)*2,q.z-Math.cos(heading)*2)
        if (is === 'loose' && !s && !ward.following) return away()
        me = s ? at(s[0]+.5,floor(s[0]+.5,s[1]+.5,q.y),s[1]+.5,heading) : spot(now)
      }
      if (ward.following) { const v = ward.moment === null || is === 'bound' ? null : track.at(ward.moment); if (v) Object.assign(me,{x:v[0],y:v[1],z:v[2],yaw:v[3],v:v[4],low:v[5]}) }
      else if (is === 'loose') go(dt)
      else if (is === 'down') me.v = 0
      show(dt,is)
    },
    pack:() => me && stage(now) && stage(now) !== 'bound' ? [me.x,me.y,me.z,me.yaw,me.v,me.low].map(cut) : undefined,
    watch(o, t) { if (Array.isArray(o) && o.length === 6 && o.every(v => typeof v === 'number' && Number.isFinite(v))) track.push(t,o) },
    marks:() => me && stage(now) === 'loose' ? [{kind:'mate',id:'+',name:spec.name,hue:HUE,x:me.x,z:me.z,yaw:me.yaw,down:false}] : [],
    // Someone fell, or it is begun anew: he is by them again; but if they went
    // on without him he lies where he died.
    reset() { if (!now?.save?.ward?.includes(DOWN)) me = null; now = null; last = -9; bowed = me ? 20 : 0; track.clear(); away() }}
  return ward
}
