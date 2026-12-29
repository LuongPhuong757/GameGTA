// Houses in which someone is held: shut up from the start, with the men and
// those they hold in there whatever the story is at. The doors give in two
// ways. Quietly: the leader of those who stand guard outside has the key; he
// drops it where he falls, whoever walks over it has it for all, and a door
// opens by itself as he comes to it. Or with TNT, a grenade or a rocket right
// in it: then all of them in there and outside are up at once.
//
// A chapter's `locks`: [{id, place: the name of the place in there, by which
// the house is known (houses.js), or `house`: one of its own, {name, x, z, yaw,
// y, X, Z, h, ways: [[x, z, 1 along z]]}; look: 'wood' or 'iron'; key: the
// team whose leader has it (../patrol.js); team: that team if no beat of the
// story's with this place says who it is, {place, on: [x, z, y], captors,
// shields}; rooms, places: the rooms (quarters.js) and other places in there;
// from: the first beat in which it is so, 0 unless told; when: facts
// (director.js), or a test of `now`, without which nobody is held there any more; step: the beat of
// kind 'clear' about this place is done with as soon as the way in is open or
// the key is had; early: {before(now), facts(now), bell, lines}: what follows
// if a door is opened while `before` is so; near: [lines] told once to who
// comes to a door while it is; hint: what is read at a door that is shut}].
//
// All that is known of it is the story's own (director.js), sent and kept
// with the rest: in `now.broken` '<id>-key', '<id>-0' and so on for its doors,
// 1 blown up and 2 opened, '<id>-open' for any of them, and '<id>-clear' once
// all who held it are down; in `now.places` '<id>-key', the key on the ground.
// After a fall doors and key are as they were at the beat he comes back to.
import * as T from 'three'
import {createSlots,gap} from '../slots.js'
import {doors,inside,openings,FLOOR,STREET,THICK} from '../rooms/plans.js'
import {into} from './quarters.js'
import {out} from '../posts.js'
import {shape} from './props.js'
import {met,seeded} from './director.js'
import {PACED,SPEED} from './houses.js'
import {BOX} from '../../ordnance/supply.js'

// How near one has to be to a door that is to open, and to the key; from which
// blast on, how far off, and for TNT; where the TNT is put out.
const OPENS = 1.7, TAKES = 1.7, BLAST = .7, RIGHT = 1.5, HEAVY = 1.7, WIDE = 4.2
const NEARBY = 62, SWING = .55, BURNS = 9, HINT = 6, AFAR = 60

// The doors of a house, and what else of it lies open: [{x, z, yaw, y, w, h, d, n}],
// `n`: which way is in, along its own z.
export function doorsOf(h) {
  if (h.ways) return h.ways.map(([x,z,t]) => ({...out(h,x,z),yaw:h.yaw+(t ? Math.PI/2 : 0),y:STREET+h.y,w:h.wide ?? 2.8,h:h.h ?? 3,d:.16,n:-Math.sign(t ? x : z)}))
  return doors(h).map(o => { const flat = o.side === 'N' || o.side === 'S', n = o.side === 'N' || o.side === 'W' ? 1 : -1; return {x:h.box[0]+o.x+(flat ? 0 : n*THICK/2),z:h.box[1]+o.z+(flat ? n*THICK/2 : 0),yaw:flat ? 0 : Math.PI/2,y:STREET+FLOOR,w:o.wide,h:o.head,d:.16,n,back:o.side === h.back} })
}
// Its windows, barred: they stop a man and nothing else.
export const barsOf = h => h.ways ? [] : openings(h).filter(o => !o.door).map(o => {
  const flat = o.side === 'N' || o.side === 'S', n = o.side === 'N' || o.side === 'W' ? 1 : -1
  return {x:h.box[0]+o.x+(flat ? 0 : n*THICK/2),z:h.box[1]+o.z+(flat ? n*THICK/2 : 0),yaw:flat ? 0 : Math.PI/2,y:STREET+FLOOR+o.sill,w:o.wide,h:o.head-o.sill,d:.1,camera:false}
})
const within = (h, p) => { if (!h.ways) return inside(h,p.x,p.z,-.3) && p.y < h.top; const [x,z] = into(h,p.x,p.z); return Math.abs(x) < h.X && Math.abs(z) < h.Z }
const reach = (h, p) => { if (!h.ways) { const [a,b,c,d] = h.box; return Math.hypot(Math.max(a-p.x,0,p.x-c),Math.max(b-p.z,0,p.z-d)) } const [x,z] = into(h,p.x,p.z); return Math.hypot(Math.max(0,Math.abs(x)-h.X),Math.max(0,Math.abs(z)-h.Z)) }

// Which houses a lock may be on.
const those = (l, houses, chapter) => l.house ? [l.house] : (own => own.length ? houses.filter(h => own.includes(h.plan)) : chapter.houses ?? houses.filter(h => h.cells && h.watch.length))(chapter.beats.filter(b => b.place === l.place && b.house).map(b => b.house))
// For the city's list, before the march: places for the doors and the bars.
export function lockSolids(ctx, chapter, houses) {
  const sizes = (chapter.locks ?? []).map(l => Math.max(...those(l,houses,chapter).map(h => doorsOf(h).length+barsOf(h).length)))
  return {sizes,...createSlots(ctx,sizes.reduce((a,b) => a+b,0),'break')}
}

// [x, y, z, w, h, d, stuff]: 0 dark iron, 1 yellow, 2 steel, 3 lamp, 4 wood,
// 5 dark wood, 6 rust. One leaf, `w` wide, from its hinge on along x.
function leaf({w, h, d}, look, s) {
  const at = (x, y, z, a, b, c, k) => [s*x,y,z,a,b,c,k], iron = look === 'iron', faces = [-1,1]
  return [at(w/2,h/2,0,w-.02,h-.04,d*.55,iron ? 2 : 4),
    ...iron ? [...faces.flatMap(f => [at(w/2,h*.03,f*d*.36,w-.04,.12,.05,0),at(w/2,h*.5,f*d*.36,w-.04,.12,.05,0),at(w/2,h*.97,f*d*.36,w-.04,.12,.05,0),at(.08,h/2,f*d*.36,.1,h-.05,.05,0),at(w-.08,h/2,f*d*.36,.1,h-.05,.05,0),at(w*.5,h*.74,f*d*.36,w*.42,.2,.03,6)])]
      : [...faces.flatMap(f => [...[.2,.4,.6,.8].map(x => at(w*x,h/2,f*d*.29,.02,h-.06,.012,5)),at(w/2,h*.14,f*d*.36,w-.06,.16,.05,5),at(w/2,h*.86,f*d*.36,w-.06,.16,.05,5),at(w*.4,h*.14,f*d*.42,w*.76,.05,.02,0),at(w*.4,h*.86,f*d*.42,w*.76,.05,.02,0)])],
    ...faces.map(f => at(w-.2,h*.36,f*(d*.4+.03),.05,.3,.05,0))]
}
// What holds the two together: a bar, a padlock and a red lamp; and the yellow
// sign of what TNT brings down.
const lock = ({w, h, d}) => [-1,1].flatMap(f => [[0,h*.45,f*(d*.4+.05),w*.42,.1,.05,0],[0,h*.4,f*(d*.4+.1),.2,.24,.08,1],[0,h*.4,f*(d*.4+.145),.05,.09,.01,0],[0,h*.62,f*(d*.4+.03),.16,.16,.06,0],[0,h*.62,f*(d*.4+.065),.09,.09,.02,3]])
const grille = ({w, h}) => [...Array.from({length:Math.ceil(w/.3)+1},(_,k,n = Math.ceil(w/.3)) => [-w/2+k*w/n,h/2,0,.035,h,.035,0]),...[.06,.36,.66,.95].map(y => [0,h*y,0,w,.05,.05,0])]
// A big old key with a red tag, on edge so that it is seen.
const KEY = [[0,.62,0,.05,.44,.05,1],[.07,.46,0,.12,.05,.04,1],[.08,.56,0,.14,.05,.04,1],[0,.88,0,.26,.05,.05,1],[0,1.08,0,.26,.05,.05,1],[-.11,.98,0,.05,.24,.05,1],[.11,.98,0,.05,.24,.05,1],[.2,.8,0,.12,.2,.03,3]]

/* `slots`: from lockSolids; `pick(beat, lots)`: where a place is (director.js,
   world); `patrols`, `rooms`: given later (`link`), those outside, and those of a
   house that is a chapter's own (quarters.js); `loot`: where TNT is put out. */
export function createLocks(ctx, {chapter, houses, slots, crew, motor, foes, ground, battle, say, loud = () => {}, blaze = null, loot = null, pick}) {
  const {beats} = chapter, night = ctx.u?.night ?? {value:0}, sun = ctx.u?.sun ?? {value:new T.Vector3(0,1,0)}, pulse = {value:0}
  const paint = new T.ShaderMaterial({name:'Locks',side:T.DoubleSide,uniforms:{night,sun,pulse},
    vertexShader:'attribute float part; varying vec3 n_,p_; varying float part_; void main(){ part_=part; p_=position; n_=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night,pulse; uniform vec3 sun; varying vec3 n_,p_; varying float part_;
float h1(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
void main(){
  vec3 n=normalize(n_);
  if(part_>2.5&&part_<3.5){ gl_FragColor=vec4(mix(vec3(.5,.05,.03),vec3(1.5,.16,.08),pulse),1.); return; }
  vec3 base=part_<.5?vec3(.07,.075,.085):part_<1.5?vec3(.86,.58,.07):part_<2.5?vec3(.23,.27,.29):part_<4.5?vec3(.36,.20,.095):part_<5.5?vec3(.17,.088,.04):vec3(.34,.13,.06);
  base*=part_>3.5&&part_<5.5?.72+.42*h1(floor(p_*vec3(9.,1.2,9.))):.86+.28*h1(floor(p_*vec3(3.,6.,3.)));
  float light=.44+.22*n.y+.7*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.2,.6,night),1.);
}`})
  const put = (parts, name, to) => { const m = new T.Mesh(shape(parts),paint); m.name = 'Lock '+name; m.userData.dynamic = true; to.add(m); return m }
  const at = new T.Vector3()
  let clock = 0, seen = new Set(), saved = null, now = null, hinted = -9, patrols = null, rooms = null
  let from = 0
  const all = (chapter.locks ?? []).map((l,k) => {
    const first = from, size = slots.sizes[k]
    from += size
    const mine = beats.flatMap((b,n) => l.place && b.place === l.place && b.indoors ? [n] : []), key = put(KEY,l.id+' key',ctx.scene)
    key.visible = false
    return {...l,first,size,mine,mesh:key,h:null,doors:[],group:null,man:null,gen:-1,told:false,tnt:false,wait:0,off:true}
  })
  // The doors of every house there may be a lock on, on this map.
  const gates = (chapter.locks ?? []).flatMap(l => those(l,houses,chapter)).flatMap(doorsOf)
  const flag = (l, what) => l.id+'-'+what
  // Whether anybody is held there as things stand.
  const kept = (l, o = now) => !!o && o.at >= (l.from ?? 0) && !o.done && (typeof l.when === 'function' ? l.when(o) : met(l.when,o.facts))
  const done = l => !!now.broken[flag(l,'clear')]
  const opened = l => !!now.broken[flag(l,'open')], had = l => !!now.broken[flag(l,'key')]
  // Whether a beat is about it.
  const about = (l, beat) => !!beat && ([l.place,l.step,...l.places ?? []].filter(Boolean).includes(beat.place) || [beat.what].flat().some(id => l.rooms?.includes(id)))
  const tell = (head, line = '', cue = null, time = 3) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news:{...news},...cue && {cue}}) }

  // ---- the house -------------------------------------------------------------------
  const find = (l, o = now) => l.house ?? (o.places[l.place]?.house && houses.find(h => h.plan === o.places[l.place].house)) ?? null
  function build(l, h) {
    if (l.group) { l.group.traverse(m => m.geometry?.dispose()); ctx.scene.remove(l.group) }
    l.h = h
    l.group = null
    l.doors = []
    for (let k = 0; k < l.size; k++) slots.put(l.first+k,null)
    if (!h) return
    const group = l.group = new T.Group(), look = l.look ?? 'wood'
    group.name = 'Locks '+l.id
    l.doors = doorsOf(h).map((o,k) => {
      const g = new T.Group(), w = {...o,w:o.w/2}
      g.position.set(o.x,o.y,o.z)
      g.rotation.y = o.yaw
      const leaves = [1,-1].map(s => { const m = put(leaf(w,look,s),l.id+' '+k,g); m.position.x = -s*o.w/2; return m })
      const bolt = put(lock(o),l.id+' bolt '+k,g)
      group.add(g)
      return {...o,id:flag(l,k),leaves,bolt,state:0,swing:0,burn:99,slot:l.first+k}
    })
    for (const [k,o] of barsOf(h).entries()) {
      const m = put(grille(o),l.id+' bars '+k,group)
      m.position.set(o.x,o.y,o.z)
      m.rotation.y = o.yaw
      slots.put(l.first+l.doors.length+k,o)
    }
    ctx.scene.add(group)
    for (const d of l.doors) set(d,now?.broken[d.id] ?? 0,true)
  }
  function set(d, state, still = false) {
    d.state = state
    slots.put(d.slot,state ? null : {x:d.x,y:d.y,z:d.z,w:d.w,h:d.h,d:d.d,yaw:d.yaw,camera:true})
    d.bolt.visible = !state
    d.swing = still && state ? 1 : 0
    d.burn = state === 1 && !still ? 0 : 99
    // The squares about it are other ones now, once the city has it so.
    d.stir = .15
  }
  function draw(l, dt) {
    for (const d of l.doors) {
      if (d.stir > 0 && (d.stir -= dt) <= 0) for (const c of new Set(crew.list.map(c => c.ground))) c?.relook?.(d.x-3,d.z-3,d.x+3,d.z+3)
      if (d.state && d.swing < 1) d.swing = Math.min(1,d.swing+dt/(d.state === 1 ? .16 : SWING))
      const k = d.swing*d.swing*(3-2*d.swing), [a,b] = d.leaves
      // Opened they stand back against the wall; blown up one lies on the
      // floor in there and the other hangs from a hinge.
      if (d.state === 1) {
        a.rotation.set(d.n*1.5*k,-d.n*.3*k,0)
        a.position.set(-d.w/2+.2*k,.09*k,d.n*.5*k)
        b.rotation.set(0,d.n*2.2*k,.13*k)
      } else { a.rotation.set(0,-d.n*1.65*k,0); b.rotation.set(0,d.n*1.65*k,0); a.position.set(-d.w/2,0,0) }
      if (d.burn < BURNS) { d.burn += dt; blaze?.burn(at.set(d.x,d.y+.3,d.z),dt,Math.max(0,1-d.burn/BURNS),1.4) }
    }
  }

  // ---- the key ----------------------------------------------------------------------
  function take(l, line = 'Cửa '+l.h.name.toLowerCase()+' mở được rồi') { now.broken[flag(l,'key')] = 1; delete now.places[flag(l,'key')]; l.man = null; tell('Đã lấy chìa khoá',line,'pick') }
  // Where he fell; or, where nobody could walk to, into the squad's hands.
  function drop(l, p) {
    const near = crew.nearest(p.x,p.z), g = near.ground ?? ground, i = Math.floor(p.x), j = Math.floor(p.z)
    l.man = null
    if (g.known?.(i,j) === false) { now.places[flag(l,'key')] = {x:p.x,y:p.y,z:p.z}; return note(l) }
    const s = g.settle(p.x,p.z), q = s && {x:s[0]+.5,z:s[1]+.5}
    if (!s || within(l.h,{x:q.x,y:p.y,z:q.z}) || Math.abs(g.height(q.x,q.z)-p.y) > 2.5) return take(l)
    now.places[flag(l,'key')] = {x:q.x,y:g.height(q.x,q.z),z:q.z}
    note(l)
  }
  const note = l => { l.wait = 0; tell('Toán trưởng đánh rơi chìa khoá','Tới nhặt để mở cửa '+l.h.name.toLowerCase(),'clink') }
  function key(l, dt) {
    if (had(l) || !l.key) return
    const lies = now.places[flag(l,'key')]
    if (lies) {
      // Walked over; or he stands by it, and there is no way to it.
      const c = crew.up().find(c => Math.hypot(c.position.x-lies.x,c.position.z-lies.z) < TAKES && Math.abs(c.position.y-lies.y) < 2.2)
      if (c) return take(l)
      const by = crew.up().find(c => c.ground?.ready && Math.hypot(c.position.x-lies.x,c.position.z-lies.z) < 12)
      l.wait = by ? l.wait+dt : 0
      if (l.wait > 2) { l.wait = 0; if (!by.ground.route(by.position.x,by.position.z,lies.x,lies.z,3000)) take(l) }
      return
    }
    const m = l.man
    if (m && m.gen === l.gen && m.dead) return drop(l,m.march.position)
    // Down, and his body another's already.
    if (m && m.gen !== l.gen && m.last?.gen === l.gen) return drop(l,m.last)
    if (m && (m.gen !== l.gen || !m.on)) l.man = null
    if (l.man) return
    const t = patrols?.teams.find(t => t.place === l.key), up = t?.men.filter(m => m.on && !m.dead) ?? []
    l.man = up.find(m => m.role === 'captain') ?? up.find(m => !within(l.h,m.march.position)) ?? null
    if (l.man) l.gen = l.man.gen
    // None of them left, and the key nowhere: he has it.
    else if (patrols?.cleared.has(l.key) && !up.length) take(l)
  }

  // ---- the doors ---------------------------------------------------------------------
  function open(l, d, how) {
    now.broken[d.id] = how
    now.broken[flag(l,'open')] = 1
    set(d,how)
    const {early} = l
    if (early && early.before(now) && !now.broken[early.bell]) {
      now.broken[early.bell] = 1
      Object.assign(now.facts,early.facts(now))
      l.due = early.lines(now)
    }
  }
  function blast(p, size) {
    if (!now || foes.following || size < BLAST) return
    for (const l of all) {
      if (l.off) continue
      const hit = l.doors.filter(d => !d.state && Math.abs(p.y-d.y) < d.h+1.5 && gap(d,p.x,p.z) < (size >= HEAVY ? WIDE : RIGHT))
      if (!hit.length) continue
      for (const d of hit) { open(l,d,1); loud('crash',at.set(d.x,d.y+1.2,d.z),160) }
      if (done(l)) continue
      tell('Cửa đã bị phá tung','Cả bọn canh đều nghe thấy','wave')
      for (const name of new Set([l.key,l.place,l.step].filter(Boolean))) patrols?.alarm(name)
      rooms?.alarm?.(l.house?.id)
    }
  }
  // A door that is shut, from near by: what it says.
  function read(l) {
    if (had(l) && !l.off || clock-hinted < HINT || within(l.h,motor.position) || !l.doors.some(d => !d.state && gap(d,motor.position.x,motor.position.z) < 2.4)) return
    hinted = clock
    battle.news = {head:'Cửa khoá',line:l.off ? 'Trong đó không còn ai nữa' : now.places[flag(l,'key')] ? 'Chìa rơi ngoài kia, tới nhặt' : l.hint ?? 'Toán trưởng canh ngoài giữ chìa',time:3}
    say('locked')
  }
  // Someone may want to go in at once: TNT, a little way from the front door.
  function supply(l) {
    if (l.tnt || !loot || opened(l) || loot.list?.some(o => o.id === 'tnt-'+l.id) || reach(l.h,motor.position) > NEARBY || !ground.ready) return
    const d = l.doors.find(d => !d.back), s = -d.n
    for (const [far,aside] of [[15,7],[15,-7],[18,0],[12,9],[12,-9],[21,5],[9,-6],[9,6],[7,4]]) {
      const x = d.x+(Math.sin(d.yaw)*s*far)+Math.cos(d.yaw)*aside, z = d.z+(Math.cos(d.yaw)*s*far)-Math.sin(d.yaw)*aside, q = ground.settle(x,z)
      if (!q || reach(l.h,{x:q[0]+.5,z:q[1]+.5}) < 4 || !ground.route(motor.position.x,motor.position.z,q[0]+.5,q[1]+.5,9000)) continue
      const box = loot.add('box',at.set(q[0]+.5,ground.height(q[0]+.5,q[1]+.5),q[1]+.5).clone(),'tnt-'+l.id)
      box.holds = {...BOX.tnt}
      l.tnt = true
      return
    }
  }

  // ---- before the story comes to it --------------------------------------------------
  // The house and the room as the story itself would draw them (director.js).
  function foresee(l) {
    if (!l.mine.length || now.places[l.place] || now.at > l.mine.at(-1) || !ground.ready) return
    const k = l.mine.find(k => { const {roll,unless} = beats[k]; return (!roll || now.run.rolls[roll[0]] === roll[1]) && !now.broken[unless] })
    if (k === undefined) return
    const lot = what => seeded(now.run.seed+k*7919+what*104729)(), found = pick(beats[k],[lot(5),lot(6)])
    if (found) now.places[l.place] = {x:found.x,y:found.y,z:found.z,yaw:found.yaw,house:found.house,cell:found.cell,box:found.box,more:0}
  }
  // Who is to be there whatever the story is at.
  function ahead() {
    const list = []
    for (const l of all) {
      if (l.off || !l.h) continue
      // Just shut, its doors are still open for whoever asks for a way: nobody
      // is put there yet, or he might stand in a yard with no way to it.
      const wait = l.doors.some(d => d.stir > 0)
      // Those outside stay for as long as there is a door to be opened.
      if (l.team && !(done(l) && opened(l))) { const {place,on:[x,z,y],...rest} = l.team; list.push({...rest,place,led:true,wait,at:{x,z,y}}) }
      if (done(l)) continue
      const b = l.place && beats[l.mine.find(k => { const {roll,when} = beats[k]; return (!roll || now.run.rolls[roll[0]] === roll[1]) && met(when,{...now.facts,...l.when && Object.fromEntries(Object.entries(l.when).map(([k,v]) => [k,[v].flat()[0]]))}) }) ?? l.mine[0]]
      if (b && now.places[l.place]) list.push({place:l.place,wait,at:now.places[l.place],captors:b.captors,groups:b.groups,shields:b.shields})
    }
    return list
  }

  // ---- back to the last beat kept -------------------------------------------------------
  const state = o => Object.fromEntries(all.flatMap(l => Object.entries(o.broken).filter(([k]) => k !== flag(l,'clear') && k.startsWith(l.id+'-') || k === l.early?.bell)))
  const locks = {all,
    link(more) { patrols = more.patrols ?? patrols; rooms = more.rooms ?? rooms },
    // Whether the squad has been by one of the city's houses, and so knows that
    // nobody was held there.
    knows:h => seen.has(h.plan),
    // A beat about who stands before a house is done with once one can go in.
    passed:place => !!now && all.some(l => l.step === place && (opened(l) || had(l))),
    blast,
    // Whether it is right before such a door, where nothing is to stand in the way.
    before:(x, z) => gates.some(d => gap(d,x,z) < 4),
    // For the hint about TNT (ordnance/).
    near(x, z) { for (const l of all) if (!l.off) for (const d of l.doors) if (!d.state && gap(d,x,z) < WIDE-.8) return d; return null },
    // Where to, for whoever is on his way in: the one with the key, the key, the
    // door; undefined if it is not about such a house, or he is in there.
    toward(o, beat) {
      if (!o || !beat) return undefined
      const l = all.find(l => !l.off && about(l,beat))
      if (!l || within(l.h,motor.position)) return undefined
      const p = motor.position, off = d => { const far = Math.hypot(d.x-p.x,d.z-p.z); return far+(d.back && !d.state && far > 6 ? 60 : 0) }, nearest = list => list.reduce((a,b) => !a || off(b) < off(a) ? b : a,null)
      const way = (d, more) => d && {x:d.x,y:d.y,z:d.z,door:true,...more}
      // With the key any of them will do, and the nearest may be a shut one.
      if (o.broken[flag(l,'open')]) { const d = nearest(o.broken[flag(l,'key')] ? l.doors : l.doors.filter(d => d.state)); return way(d,d && !d.state && {shut:true}) }
      if (o.broken[flag(l,'key')]) return way(nearest(l.doors),{shut:true})
      const lies = o.places[flag(l,'key')]
      if (lies) return way(lies,{key:true})
      const m = foes.following ? foes.men.filter(m => m.on && !m.dead && m.role === 'captain' && m.home).sort((a,b) => reach(l.h,a.march.position)-reach(l.h,b.march.position))[0] : l.man
      return m?.on && !m.dead ? way(m.march.position,{who:true}) : l.step && beat.place === l.step ? undefined : way(nearest(l.doors))
    },
    // What the line on top says of it.
    words(o, beat) { const to = locks.toward(o,beat); return to?.key ? 'Nhặt chìa khoá' : to?.who ? 'Hạ toán trưởng canh ngoài để lấy chìa' : to?.shut ? 'Có chìa rồi, tới mở cửa' : '' },
    step(dt, o) {
      clock += dt
      pulse.value = .5+.5*Math.sin(clock*5)
      now = o
      if (o.at < 0) return
      const lead = !foes.following
      if (lead) for (const h of houses) if (h.plan && !seen.has(h.plan) && reach(h,motor.position) < 34) seen.add(h.plan)
      for (const l of all) {
        const is = kept(l)
        if (is && lead && l.place) foresee(l)
        const h = is || l.h && o.places[l.place] || l.house ? find(l) : null
        if (h !== l.h && (h || !o.places[l.place])) build(l,h)
        l.off = !is || !l.h
        const lies = o.places[flag(l,'key')]
        l.mesh.visible = !!lies
        if (lies) { l.mesh.position.set(lies.x,lies.y+.06*Math.sin(clock*2.4),lies.z); l.mesh.rotation.y = clock*1.6 }
        if (!l.h) continue
        for (const d of l.doors) { const s = o.broken[d.id] ?? 0; if (s !== d.state) set(d,s) }
        draw(l,dt)
        if (l.group) l.group.visible = reach(l.h,motor.position) < 420
        // Nobody is held there any more: gone, once no one is by to see it.
        if (!is) { read(l); if (lead && l.place && o.places[l.place] && crew.list.every(c => reach(l.h,c.position) > AFAR)) delete o.places[l.place]; continue }
        supply(l)
        if (!lead) { read(l); continue }
        if (l.place && patrols?.cleared.has(l.place)) o.broken[flag(l,'clear')] = 1
        // The seconds for the way there are those from where they are now.
        const spot = l.place && o.places[l.place]
        if (spot && !l.mine.includes(o.at)) spot.more = Math.round(Math.max(0,reach(l.h,motor.position)-PACED)/SPEED)
        key(l,dt)
        // Told once the beat that ends with it is over, and its own lines with it.
        if (l.due && beats[o.at]?.quiet !== l.early.bell) { o.queue.unshift(...l.due); l.due = null }
        if (had(l)) for (const d of l.doors) if (!d.state && crew.up().some(c => gap(d,c.position.x,c.position.z) < OPENS && Math.abs(c.position.y-d.y) < 2)) { open(l,d,2); loud('door',at.set(d.x,d.y+1,d.z),40); tell('Cửa đã mở','Vào thật khẽ, chúng chưa biết',null,2.4) }
        read(l)
        if (l.near && !l.told && l.early?.before(o) && !opened(l) && l.doors.some(d => gap(d,motor.position.x,motor.position.z) < 13)) { l.told = true; o.queue.push(...typeof l.near === 'function' ? l.near(o) : l.near) }
      }
      if (!lead) return
      if (patrols) patrols.ahead = ahead()
      // How it stood as the story came to where one begins again.
      if (o.save && o.save !== saved) { saved = o.save; o.save.locks ??= {broken:state(o),keys:Object.fromEntries(all.flatMap(l => o.places[flag(l,'key')] ? [[flag(l,'key'),{...o.places[flag(l,'key')]}]] : []))} }
    },
    // Before the story is taken back (director.js): doors and key as they were
    // then; but what a team had that is down for good is not to be had again.
    back(o) {
      const was = o.save?.locks ?? {broken:{},keys:{}}
      for (const l of all) {
        const mine = !!o.broken[flag(l,'key')] && patrols?.cleared.has(l.key)
        for (const k of Object.keys(o.broken)) if (k !== flag(l,'clear') && k.startsWith(l.id+'-') || k === l.early?.bell) delete o.broken[k]
        delete o.places[flag(l,'key')]
        if (mine) o.broken[flag(l,'key')] = 1
      }
      Object.assign(o.broken,was.broken)
      Object.assign(o.places,structuredClone(was.keys))
    },
    reset(fresh = false) {
      saved = null
      hinted = -9
      for (const l of all) { l.man = l.due = null; l.wait = 0; l.tnt = false; if (fresh) l.told = false }
      if (fresh) seen = new Set()
    },
    // All of them open, or shut again: for trying things out (tools/soldier/).
    turn(how) { for (const l of all) if (l.h && now) for (const d of l.doors) { if (how) now.broken[d.id] = how; else delete now.broken[d.id] } }}
  return locks
}
