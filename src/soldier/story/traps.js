// What the enemy has laid on the way: wires from post to post, shin high,
// and mines. Whoever walks into one sets it off; he may as well go round it,
// jump a wire, shoot the charge from afar, or crouch by the charge till it
// has been disarmed. Where they are the dice say, the same all through a
// chapter; the one machine that runs the story minds them, and what is gone
// is on record with the rest (`now.broken`), so that all see the same.
//
// Four kinds, told apart by their box and the lamp on it: 'mine' and 'wire'
// blow up (yellow, red lamp); 'bell' has tins on its wire and a blue horn
// (amber lamp), and whoever of theirs hears it comes to look; 'flash' has a
// white canister on a tall post (white lamp), and blinds as the grenade does.
//
// `zones`: [{name, n, spots, more, roll, till}] (trap-zones.js): of `spots`,
// [{kind, x, z, y, yaw, w, side}], `n` are laid for one player; for more of
// them the others too, and then those of `more`. How many the squad was when
// it first came that way is on record as well, so that nothing appears before
// anyone's eyes when one more joins. `roll`: only there when the dice say so;
// `till`: the place, or the kind, of the last beat they are minded in, if not
// the whole chapter through.
import * as T from 'three'
import {seeded} from './director.js'
import {shape} from './props.js'

// How near a mine is too near, for a man and for a car; how high over the
// ground a foot is past it; from where, and for how long, it is disarmed; what
// it does; how near a round has to pass its charge, or a grenade go off.
// `HOP`: the same for who plays at another machine, whose leap is heard of only
// so many times a second, its top cut off.
const STEP = .72, WHEEL = 1.3, OVER = .42, HOP = .2, REACH = 1.75, WORK = 1.5, SIZE = .5, CHARGE = .3, SHOCK = 3.2
// How far along its wire from whoever walks into it one goes off, and how much
// of a sound man's health that costs: never all of it. In a car, less. Cars
// parked by it, and drums, do not catch from it (wrecks.js, CHAIN).
const ALONG = 1.2, HARM = .65, INSIDE = .4, CHAIN = 3, POWER = 95
// From where one is heard, noted on the map, drawn; and from where on it is
// settled how many there are. How far a bell is heard, and what goes off.
const WARN = 8, NOTE = 13, DRAW = 105
export const COUNT = 125, RING = 65, BANG = 48

// How many there are for so many players, against one.
export const SHARE = [1,1.3,1.6,1.9,2.2]
export const many = (zone, squad = 1) => Math.min(zone.most ?? Infinity,zone.spots.length+(zone.more?.length ?? 0),Math.round(zone.n*SHARE[Math.min(SHARE.length,Math.max(1,squad))-1]))
export const keyOf = zone => 'bay-'+zone.name
export const idOf = (zone, k) => keyOf(zone)+'-'+k
export const placesOf = zone => [...zone.spots,...zone.more ?? []]
// Which of a zone's places have one in this run: for more players the same
// ones and some besides.
export function laid(zone, seed, squad = 1) {
  const roll = seeded(seed+zone.name.length*7717+zone.name.charCodeAt(0)*131), left = zone.spots.map((_,k) => k), out = [], all = placesOf(zone)
  while (left.length > zone.n) out.unshift(...left.splice(Math.floor(roll()*left.length),1))
  const more = all.slice(zone.spots.length).map((_,k) => zone.spots.length+k)
  while (more.length) out.push(...more.splice(Math.floor(roll()*more.length),1))
  left.push(...out.slice(0,Math.max(0,many(zone,squad)-left.length)))
  return left.sort((a,b) => a-b).map(k => ({id:idOf(zone,k),zone,...all[k]}))
}
// The last beat of a chapter in which a zone is minded: all of it, or up to `till`.
export const lastOf = (beats, till) => till ? beats.findLastIndex(b => b.place === till || b.kind === till) : Infinity
// Whether it is there at all, as the dice fell and the story stands.
export const open = (zone, now, last) => now.at <= last && (!zone.roll || now.run?.rolls?.[zone.roll[0]] === zone.roll[1])

// Where its charge is; a wire's hangs on one of its posts.
const HIGH = {wire:.24,bell:.30,flash:.62}
export const charge = t => t.kind === 'mine' ? {x:t.x,y:t.y+.08,z:t.z} : {x:t.x+Math.cos(t.yaw)*t.side*t.w/2,y:t.y+HIGH[t.kind],z:t.z-Math.sin(t.yaw)*t.side*t.w/2}
// Where it goes off when `p` has walked into it: near him, on the charge's side.
export function sprung(t, p) {
  if (t.kind === 'mine') return charge(t)
  const c = Math.cos(t.yaw), s = Math.sin(t.yaw), end = t.side*t.w/2, u = Math.max(-t.w/2,Math.min(t.w/2,(p.x-t.x)*c-(p.z-t.z)*s)), at = u+Math.max(-ALONG,Math.min(ALONG,end-u))
  return {x:t.x+c*at,y:t.y+HIGH[t.kind],z:t.z-s*at}
}
// Whether one who was at `was` and is at `p` now, {x, y, z}, sets it off.
export function trips(t, p, was = p, car = false, over = OVER) {
  if (Math.abs(p.y-t.y) > 1.6 || Math.max(p.y,was.y)-t.y > over) return false
  if (t.kind === 'mine') return Math.hypot(p.x-t.x,p.z-t.z) < (car ? WHEEL : STEP)
  const c = Math.cos(t.yaw), s = Math.sin(t.yaw), local = q => [(q.x-t.x)*c-(q.z-t.z)*s,(q.x-t.x)*s+(q.z-t.z)*c], [u,v] = local(p), [,w] = local(was)
  return Math.abs(u) < t.w/2 && (Math.abs(v) < .16 || v*w < 0 && Math.abs(v-w) < 3)
}
// How near the round from `a` to `b` passes the point `p`.
export function passes(a, b, p) {
  const x = b.x-a.x, y = b.y-a.y, z = b.z-a.z, l = x*x+y*y+z*z, t = l ? Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/l)) : 0
  return [Math.hypot(a.x+x*t-p.x,a.y+y*t-p.y,a.z+z*t-p.z),Math.sqrt(l)*t]
}

// 0 dark, 1 the enemy's yellow, 2 the wire, 6 the bell's blue, 7 white, 8 tin;
// lamps: 3 red, 4 amber, 5 white.
const MINE = [[0,.035,0,.42,.07,.42,0],[0,.08,0,.30,.04,.30,1],[0,.11,0,.09,.04,.09,3],[.16,.09,.16,.05,.05,.05,0],[-.16,.09,-.16,.05,.05,.05,0]]
export function parts(t) {
  if (t.kind === 'mine') return MINE
  const e = t.side*t.w/2, line = [[-t.w/2,.2,0,.05,.4,.05,0],[t.w/2,.2,0,.05,.4,.05,0],[0,.27,0,t.w,.016,.016,2]]
  if (t.kind === 'bell') return [...line,...[-.34,-.12,.1,.32].map((k,n) => [t.w*k,.205-.02*(n%2),0,.07,.11,.07,8]),[e,.32,0,.24,.20,.16,6],[e,.45,.05,.30,.07,.22,6],[e,.53,0,.07,.07,.07,4]]
  if (t.kind === 'flash') return [...line,[e,.35,0,.05,.7,.05,0],[e,.62,0,.15,.26,.15,7],[e,.62,0,.17,.05,.17,0],[e,.80,0,.07,.07,.07,5]]
  return [...line,[e,.24,0,.2,.16,.13,1],[e,.36,0,.06,.06,.06,3]]
}

// Where the lamps and the wire are farther off they are drawn a little thicker,
// so that whoever looks finds them. In a city without power only the lamps
// are to be seen, and what one's own torch falls on.
const VERTEX = `uniform float night; attribute float part; varying vec3 n_,at_; varying float part_;
void main(){ part_=part; n_=normal; vec4 p=modelMatrix*vec4(position,1.);
  float far=distance(p.xyz,cameraPosition);
  if(part>2.5&&part<5.5) p.xyz+=normal*min(.045,far*.0016)*(1.+.7*night); else if(part>1.5&&part<2.5) p.xyz+=normal*min(.018,far*.0009);
  at_=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`
const FRAGMENT = `uniform float night,mains,clock,torch; uniform vec3 sun; varying vec3 n_,at_; varying float part_;
void main(){ vec3 n=normalize(n_);
  if(part_>2.5&&part_<5.5){
    vec3 low=part_<3.5?vec3(.45,.03,.02):part_<4.5?vec3(.42,.20,.02):vec3(.34,.40,.48), high=part_<3.5?vec3(1.7,.16,.08):part_<4.5?vec3(1.7,.80,.08):vec3(1.5,1.7,2.);
    float beat=part_<3.5?step(.2,sin(clock*6.)):part_<4.5?step(-.2,sin(clock*3.)):step(.8,sin(clock*9.));
    gl_FragColor=vec4(mix(low,high,.1+.9*beat),1.); return; }
  vec3 base=part_<.5?vec3(.07,.075,.08):part_<1.5?vec3(.60,.42,.06):part_<2.5?vec3(.78,.80,.80):part_<6.5?vec3(.07,.22,.52):part_<7.5?vec3(.80,.82,.84):vec3(.46,.47,.48);
  vec3 way=at_-cameraPosition; float far=length(way); way/=far;
  float light=(.42+.22*n.y+.75*max(0.,dot(n,sun))*(1.-night))*mix(1.2,mix(.16,.55,mains),night);
  light+=torch*smoothstep(.90,.975,dot(way,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])))*clamp(1.2-far/24.,0.,1.);
  // By night its lamp lights the box it sits on, and a little of the wire: blue is still blue.
  if(part_>.5&&part_<1.5||part_>5.5&&part_<7.5) light+=night*.42; else if(part_>1.5) light+=night*.14;
  if(part_>1.5&&part_<2.5) light+=light*2.2*smoothstep(.90,1.,fract(dot(at_.xz,vec2(.31,.29))-clock*.35));
  gl_FragColor=vec4(base*light,1.); }`

const HINTS = {
  mine:['Có bẫy ngay gần bạn','Vòng qua, bắn nổ hộp vàng, hoặc ngồi cạnh nó để gỡ'],
  wire:['Có bẫy ngay gần bạn','Nhảy qua hoặc đi vòng, bắn nổ hộp vàng, hay ngồi cạnh nó để gỡ'],
  bell:['Dây chuông báo động','Vướng vào là lính quanh đây tới. Bắn hỏng hộp xanh, hoặc ngồi cạnh nó để gỡ'],
  flash:['Bẫy chớp sáng','Vướng vào là loá mắt. Nhảy qua, bắn hộp trắng từ xa, hoặc ngồi cạnh nó để gỡ']
}

// All of a chapter's in one mesh, of which only those near are drawn, and only
// those near are looked at from tick to tick. `gear()`: what the flash of a
// grenade is asked of; `mains`, `night`: the city's (ctx.u).
export function createTraps(ctx, {zones, beats, crew, marks, wrecks, battle, foes = null, say, gear = () => null}) {
  const clock = {value:0}, torch = {value:0}, eye = ctx.camera.position, spot = new T.Vector3()
  const paint = new T.ShaderMaterial({name:'Trap',uniforms:{night:ctx.u.night,sun:ctx.u.sun,mains:ctx.u.mains ?? {value:1},clock,torch},vertexShader:VERTEX,fragmentShader:FRAGMENT})
  const book = new Map(), areas = zones.map(zone => {
    const all = placesOf(zone), x = all.reduce((n,t) => n+t.x,0)/all.length, z = all.reduce((n,t) => n+t.z,0)/all.length
    return {zone,x,z,r:Math.max(...all.map(t => Math.hypot(t.x-x,t.z-z))),last:lastOf(beats,zone.till),squad:0,list:[]}
  })
  // Everything that may ever be there, made once; what is drawn is its index.
  const mesh = new T.Mesh(build(),paint), {geometry} = mesh
  mesh.name = 'Traps'
  mesh.visible = false
  mesh.frustumCulled = true
  mesh.userData.dynamic = true
  ctx.scene.add(mesh)
  function build() {
    const pos = [], nor = [], part = [], index = [], g = new T.BufferGeometry()
    for (const {zone} of areas) for (const [k,t] of placesOf(zone).entries()) {
      const one = shape(parts(t)), c = Math.cos(t.yaw ?? 0), s = Math.sin(t.yaw ?? 0), first = pos.length/3, {position:p,normal:n,part:q} = one.attributes, from = index.length
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), u = n.getX(i), v = n.getZ(i)
        pos.push(t.x+x*c+z*s,t.y+p.getY(i),t.z-x*s+z*c)
        nor.push(u*c+v*s,n.getY(i),v*c-u*s)
        part.push(q.getX(i))
      }
      for (const i of one.index.array) index.push(first+i)
      book.set(idOf(zone,k),{id:idOf(zone,k),zone,...t,at:charge(t),work:0,index:index.slice(from)})
      one.dispose()
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    g.setAttribute('part',new T.Float32BufferAttribute(part,1))
    g.setIndex(new T.BufferAttribute(new (pos.length/3 > 65535 ? Uint32Array : Uint16Array)(index.length),1))
    g.setDrawRange(0,0)
    g.boundingSphere = new T.Sphere()
    return g
  }

  let seed = null, look = 0, rest = 0, told = 0, tink = 0, now = null, lead = false, ringing = null
  // Those there are; of these the ones someone is near; what is drawn.
  let live = [], close = [], drawn = []
  const was = new Map(), state = new Map(), known = new Set(), shown = new Set(), due = []
  const tell = (head, line, cue, time = 2.4) => { const news = {head,line,time}; battle.news = news; if (cue) say(cue); battle.told?.({news,...cue && {cue}}) }
  const off = (x, z) => crew.off?.(x,z) ?? crew.list.reduce((d,c) => Math.min(d,Math.hypot(c.position.x-x,c.position.z-z)),Infinity)
  // By ear: how near, and from which side.
  function hear(name, p, reach, ...more) {
    const e = ctx.camera.matrixWorld?.elements, dx = p.x-eye.x, dz = p.z-eye.z, d = Math.hypot(dx,dz)
    if (d < reach) say(name,1-d/reach,e && d > .5 ? (dx*e[0]+dz*e[2])/d*Math.min(1,d/4) : 0,...more)
  }

  // Which there are, a few times a second.
  function scan() {
    live = []
    for (const a of areas) {
      a.list = []
      if (!open(a.zone,now,a.last)) continue
      let n = now.broken[keyOf(a.zone)]
      if (!n) {
        if (!lead || off(a.x,a.z)-a.r > COUNT) continue
        n = now.broken[keyOf(a.zone)] = Math.max(1,crew.list.length)
      }
      if (a.squad !== n || a.seed !== seed) { a.squad = n; a.seed = seed; a.laid = laid(a.zone,seed,n).map(t => book.get(t.id)) }
      for (const t of a.laid) if (!now.broken[t.id]) live.push(t)
      a.list = a.laid
    }
    close = live.filter(t => off(t.x,t.z) < 14+t_(t))
    for (const t of close) if (crew.list.some(c => Math.hypot(c.position.x-t.x,c.position.z-t.z) < NOTE && Math.abs(c.position.y-t.y) < 3)) known.add(t.id)
    draw(live.filter(t => Math.hypot(t.x-eye.x,t.z-eye.z) < DRAW))
  }
  // One of those takes another way on: a wide wire is reached at its end.
  const t_ = t => (t.w ?? 0)/2
  function draw(list) {
    if (list.length === drawn.length && list.every((t,k) => t === drawn[k])) return
    drawn = list
    mesh.visible = list.length > 0
    if (!list.length) return
    const index = geometry.index, ball = geometry.boundingSphere
    let n = 0
    for (const t of list) { index.array.set(t.index,n); n += t.index.length }
    index.needsUpdate = true
    geometry.setDrawRange(0,n)
    ball.center.set(list.reduce((s,t) => s+t.x,0)/list.length,list.reduce((s,t) => s+t.y,0)/list.length,list.reduce((s,t) => s+t.z,0)/list.length)
    ball.radius = Math.max(...list.map(t => Math.hypot(t.x-ball.center.x,t.y-ball.center.y,t.z-ball.center.z)+t_(t)))+1.2
  }
  // What has become of one since: heard on every machine that has it near.
  function news() {
    for (const a of areas) for (const t of a.list) {
      const s = now.broken[t.id] ?? 0, had = state.get(t.id)
      if (s === had) continue
      state.set(t.id,s)
      if (had === undefined || !s) continue
      if (s === 2) hear('snap',t.at,40)
      else if (s === 3) hear('fizz',t.at,60)
      else if (t.kind === 'bell') ringing = {t:0,n:0,at:t.at}
    }
  }

  // ---- on the one machine that minds them ----
  // Whoever of theirs hears it comes and looks about there; never more of them
  // than there are already (../patrol.js, stealth.js, hunt.js).
  function rouse(p, r, who = null) {
    battle.prowl?.stir?.(p.x,p.z,r)
    battle.guards?.stir?.(p.x,p.z,r)
    if (who && foes?.hunters) foes.traces?.mark(who)
  }
  // `who`: he has walked into it; without, its box was hit.
  function blow(t, who = null) {
    if (now.broken[t.id]) return
    const at = who ? sprung(t,who.position) : t.at
    now.broken[t.id] = t.kind === 'bell' && !who ? 3 : 1
    live = live.filter(o => o !== t)
    if (t.kind === 'bell') {
      if (!who) return
      rouse(at,RING,who)
      return tell('Chuông báo động','Lính quanh đây sẽ tới xem, rời chỗ này ngay',null,3)
    }
    if (t.kind === 'flash') {
      const o = {kind:'flash',p:[at.x,at.y+.3,at.z]}
      gear()?.pouredBy?.(o)
      gear()?.poured?.(o)
      return rouse(at,BANG,who)
    }
    wrecks.burst(spot.set(at.x,at.y+.2,at.z),SIZE,CHAIN,0,HARM*(battle.tough ?? 1)*100/POWER*(who?.car ? INSIDE : 1),who && !who.me ? who.id : 0)
  }
  // A round of anyone's.
  function round(a, b) {
    if (!lead || !now) return
    for (const t of live) { const [d,far] = passes(a,b,t.at); if (d < CHARGE+far*.0025) blow(t) }
  }
  for (const name of ['shot','trace']) { const own = marks[name]; marks[name] = (a, b, ...more) => { own(a,b,...more); round(a,b) } }
  // Something that goes off by it, a grenade for one: a moment later it does too.
  const {felt} = wrecks
  wrecks.felt = (at, size, foe, ...more) => {
    felt?.(at,size,foe,...more)
    if (lead && now && !foe) for (const t of live) if (Math.hypot(t.at.x-at.x,t.at.y-at.y,t.at.z-at.z) < SHOCK*size) due.push([.12,t])
  }

  return {get all() { return areas.flatMap(a => a.list) },get live() { return live },get close() { return close },known,mesh,round,blow,
    step(dt, state_, runs) {
      now = state_; lead = runs
      if (!now.run) return
      if (now.run.seed !== seed) { seed = now.run.seed; known.clear(); state.clear(); was.clear(); look = 0 }
      clock.value = (clock.value+dt)%1000
      torch.value = crew.self?.torch ? 1.5 : 0
      if ((look -= dt) <= 0) { look = .3; scan() }
      news()
      for (const o of [...due]) if ((o[0] -= dt) <= 0) { due.splice(due.indexOf(o),1); if (lead) blow(o[1]) }
      if (ringing) {
        // The horn and its tins, four times over.
        ringing.t -= dt
        if (ringing.t <= 0) { hear('alarm',ringing.at,150); ringing.t = .85; if (++ringing.n > 4) ringing = null }
      }
      const me = crew.self?.position ?? crew.list.find(c => c.me)?.position ?? eye
      let near = null, least = WARN
      for (const t of close) {
        if (now.broken[t.id]) continue
        const d = Math.min(Math.hypot(t.at.x-me.x,t.at.z-me.z),Math.hypot(t.x-me.x,t.z-me.z))
        if (d < least && Math.abs(me.y-t.y) < 2) { least = d; near = t }
        if (!lead) continue
        let work = 0
        for (const c of crew.list) {
          if (c.down || c.away) continue
          const p = c.position
          if (trips(t,p,was.get(c.id) ?? p,c.car,c.me ? OVER : HOP)) { blow(t,c); break }
          if (!c.car && c.low?.stance && Math.hypot(p.x-t.at.x,p.z-t.at.z) < REACH && Math.abs(p.y-t.y) < 1.2) work++
        }
        if (now.broken[t.id]) continue
        t.work = work ? t.work+dt*work : Math.max(0,t.work-dt)
        if (t.work >= WORK) { now.broken[t.id] = 2; tell('Đã gỡ bẫy','','',1.6) }
      }
      // A small sound as one comes by, faster the nearer; and the first few
      // times, and at each new kind, what it is and what to do.
      tink -= dt; rest -= dt
      if (near && !crew.self?.down) {
        if (tink <= 0) { hear('tink',near.at,WARN+6); tink = .5+least*.2 }
        const fresh = !shown.has(near.kind === 'mine' ? 'wire' : near.kind)
        if ((fresh || told < 3) && rest < 0) {
          const [head,line] = HINTS[near.kind]
          told++; rest = 14
          shown.add(near.kind === 'mine' ? 'wire' : near.kind)
          battle.news = {head,line,time:3.6}
        }
      }
      for (const c of crew.list) { const {x,y,z} = c.position, o = was.get(c.id); if (o) { o.x = x; o.y = y; o.z = z } else was.set(c.id,{x,y,z}) }
    },
    // Those someone of the squad has come by, for everybody's map.
    marks:() => live.filter(t => known.has(t.id)).map(t => ({kind:'trap',x:t.x,z:t.z})),
    reset() { was.clear(); state.clear(); due.length = 0; ringing = null; look = 0; for (const t of book.values()) t.work = 0 }}
}
