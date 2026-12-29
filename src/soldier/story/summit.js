// A strong team that holds the end of a way, and those the player has left
// behind him at its foot. The team is there already and walks about; it has to
// be put down, nothing is done with till then. Who of the others is still alive
// when the first shot falls up there comes up behind him; whoever put them down
// before, or never woke them, has only one side to look to.
//
// A beat with `top`: k, about the k-th of `tops` (kyoto.js, TOPS): as a 'break'
// or the like they are there and know nothing yet; as a 'clear' of the place
// 'summit' it lasts till all are down. `words`, each a line: {some, clean}, said
// once before, if there is anyone left below or not; {many, none}, the same as
// the first shot falls; `front`, as more of the team come from the other side. `rear`: what is said to count them,
// a word for where they are ('Dưới chân đồi').
//
// How many are left below is a fact, `below`, kept as the story goes (a beat
// with `counts`: the way there; or as the fight's own begins): the guards still up, the patrol he ran past,
// those after him. It is put on record with the last start, so that one who
// falls up there has the same number behind him again; and struck out once all
// is over. This runs on the one machine that runs the men; the others see it as
// they see any fight.
//
// Not all of them are there at once (../few.js): of the team those who matter
// most, and a few places are left for who comes from behind; the rest wait on
// the far side and come over one by one as others fall.
import * as T from 'three'
import {NEXT} from '../growth.js'
import {most,room} from '../few.js'
import {strength} from '../../squad/crew.js'
import {notice} from './stealth.js'
import {shape} from './props.js'

// How many are the team, for one player and for more; how many can come from
// below, at the least if there is anyone, and at the most.
export const TEAM = [6,8], FEWEST = 3, REAR = [6,8]
// More of them from the front, once so few are left: how many, for one player
// and for more, and only while the fight is younger than so many seconds.
export const FRONT = [{left:2,n:[4,5]},{left:1,n:[4,4],before:140}]
const KINDS = [['rush','captain',null,null,null],['rush','bomber',null,null]]
export const SKILL = 1.03, SECOND = .98
// What part of the places is left for those behind him, while there are any.
const BACKS = .35
// How near he has to be for them to be there; how far a shot is heard, and one
// who falls; and how long they still wonder.
const THERE = 78, SHOT = 62, FALLS = 26, STARTLED = .8
// From the first shot to the first of them at the mouth of their way, and the
// word of it before; how fast they come.
export const BEHIND = 19
const PACE = 5.2, WORD = 8
// So long after the last of the others those who never found their way up are waited for.
const PATIENCE = 30
const BESIDE = [[0,0],...[2,4].flatMap(r => Array.from({length:8},(_,k) => [r*Math.cos(k*Math.PI/4),r*Math.sin(k*Math.PI/4)]))]
const flat = (a, x, z) => Math.hypot(a.x-x,a.z-z)

// `tops`: see kyoto.js; `stones`: steps to be drawn, solids of the chapter's.
export function createSummit(env, guards, {tops, stones = null}) {
  const {ctx, foes, battle, crew, motor, wrecks, say} = env
  const squad = () => crew.list.length > 1 ? 1 : 0
  let top = null, men = [], rear = [], more = [], raids = [], words = {}, roused = false, alarm = 0, clock = 0, at = -2, shots = 0, bangs = 0, clear = 0, wave = 0, full = false, pause = 0, party = null, told = null, held = null, noted = false, over = false
  const loose = new Map()
  const here = o => !!o.man && o.man.on && o.man.gen === o.gen && !o.man.dead
  const fired = () => crew.list.reduce((n,c) => n+(c.shots || 0),0)
  const tell = (head, line, from = null) => { const news = {head,line,time:3.2,...from && {from:{x:from.x,z:from.z}}}; battle.news = news; say('wave'); battle.told?.({news,cue:'wave'}) }
  const left = list => list.filter(o => !o.down).length
  const groundOf = (x, z) => crew.nearest(x,z).ground
  const living = () => foes.men.filter(m => m.on && !m.dead).length
  const all = () => most(foes,strength(crew)), places = () => room(foes,strength(crew))
  // How many places those behind him have, and how many of them are open still.
  const behind_ = () => Math.min(left(rear),Math.max(1,Math.round(all()*BACKS)))
  const kept = () => Math.max(0,behind_()-rear.filter(here).length)
  // Whether another may come over from the far side now: a moment after one fell.
  function next_(dt) {
    if (places() <= kept()) { full = true; return false }
    if (full) { full = false; pause = NEXT[0]+(NEXT[1]-NEXT[0])*Math.random() }
    return (pause -= dt) <= 0
  }
  const free = ({x, z}, by = 2.6) => foes.men.every(m => !m.on || m.dead || flat(m.march.position,x,z) > by)

  // ---- who is left below -------------------------------------------------
  // Men with no post of their own, and those of a patrol, once seen about.
  function count(now) {
    for (const m of foes.men) {
      const patrol = !!m.home && !!battle.prowl?.teams.some(t => !t.place && t.home === m.home)
      if (m.on && !m.dead && !m.safe && (!m.home || patrol)) loose.set(m.name+':'+m.gen,{man:m,gen:m.gen,patrol})
    }
    for (const [k,o] of loose) {
      const gone = !o.man.on || o.man.gen !== o.gen
      // One who gave up on the way is sent again while the fight is on.
      if (o.man.gen === o.gen && o.man.dead || gone && battle.state === 'fight') loose.delete(k)
    }
    // Called off by one of their own, or never woken, the guards stay where they are.
    const {brother,kyoto} = now.facts, stand = kyoto === 'quiet' && brother !== 'dead' ? 0 : guards.left
    now.facts.below = Math.min(REAR[squad()],loose.size+(brother === 'friend' ? Math.min(3,stand) : stand))
  }
  // From here on each of them is someone.
  function gather(now) {
    if (now.facts.below === undefined) count(now)
    if (now.save?.at === now.at) now.save.facts.below = now.facts.below
    const n = Math.min(REAR[squad()],Number(now.facts.below) || 0), about = [...loose.values(),...guards.list.filter(g => g.man?.on && !g.man.dead && !g.man.calm).map(g => ({man:g.man,gen:g.man.gen}))].filter(here)
    rear = Array.from({length:n},(_,k) => ({man:about[k]?.man ?? null,gen:about[k]?.gen ?? 0,down:false,after:0,k}))
    battle.prowl?.forget?.()
    loose.clear()
  }

  // ---- those at the top --------------------------------------------------
  const post = () => held ??= {x:top.at[0],z:top.at[1],r:14,yaw:top.faces-Math.PI,base:top.at[2]+19.2,team:true,down:[],quiet() {},killed() {},rounds:{r:6,stay:0,eye:top.eye}}
  function man(o) {
    const {role = null,plate = false,high = 0,patch = 0} = o.spec, p = top.patches[patch], ground = groundOf(o.spec.x,o.spec.z)
    // Where something has come to stand on his place, beside it.
    const [x,z] = (high ? BESIDE.slice(0,1) : BESIDE).map(([a,b]) => [o.spec.x+a,o.spec.z+b]).find(([x,z]) => (high || ground?.open(Math.floor(x),Math.floor(z))) && free({x,z},1.4)) ?? []
    if (x === undefined) return
    const m = foes.enlist({x,z},SKILL,{home:post(),patch:{x:p.x,z:p.z,r:p.r},high,plate,role})
    if (!m) return
    Object.assign(m,{calm:!roused,wait:Math.random(),known:0,faces:top.faces})
    Object.assign(o,{man:m,gen:m.gen})
  }
  // What they make of him: seen, heard, or one of them down.
  function watch(dt, now, warn) {
    const all = fired(), loud = all !== shots || warn && wrecks && wrecks.bangs !== bangs
    shots = all; bangs = wrecks?.bangs ?? 0
    let sure = false
    for (const o of men) {
      if (!here(o)) continue
      const m = o.man, p = m.march.position
      let rate = 0
      for (const c of crew.up()) {
        const {position:q,velocity:v} = c
        rate = Math.max(rate,notice({x:p.x,z:p.z,yaw:m.yaw},{x:q.x,z:q.z,speed:Math.hypot(v.x,v.z),car:!!c.car,stance:c.low?.stance ?? 0},m.seen && (m.prey ?? c) === c))
      }
      o.doubt = Math.max(0,Math.min(1,(o.doubt ?? 0)+(rate || -.25)*dt))
      if (o.doubt >= 1 || m.stung || loud && crew.off(p.x,p.z) < SHOT) sure = true
      m.halt = o.doubt > .4
      if (o.doubt > .06) battle.signs?.push({name:m.name,at:p,share:o.doubt,sure:false})
    }
    if (men.some(o => o.fell && clock-o.fell > STARTLED && men.some(e => here(e) && Math.hypot(e.man.march.position.x-o.x,e.man.march.position.z-o.z) < FALLS))) sure = true
    if (sure) rouse(now)
  }
  function rouse(now) {
    roused = true
    alarm = clock
    for (const o of men) if (here(o)) Object.assign(o.man,{calm:false,halt:false,turn:null,way:null,wait:Math.random()*.5,aware:.3})
    const n = left(rear)
    // From now on it is so many who come, however often he falls here.
    now.facts.below = n
    if (now.save?.facts) now.save.facts.below = n
    if (!n) {
      tell('Bị phát hiện','Hạ cả toán, không còn ai phía sau')
      if (words.none) now.queue.unshift(words.none)
      return
    }
    while (left(rear) < FEWEST) rear.push({man:null,gen:0,down:false,after:0,k:rear.length})
    const many = left(rear)
    raids.push({...top.mouth,n:many,left:BEHIND,word:true})
    tell('Bị kẹp hai đầu',many+' lính đang lên từ phía sau · '+Math.round(BEHIND)+' giây',top.mouth)
    if (words.many) now.queue.unshift(words.many)
    // Who has him already goes on as he is; the rest gather at the foot.
    for (const o of rear) if (here(o) && !(o.man.seen && !o.man.calm && o.man.away < 45)) {
      if (o.man.seen) join(o.man)
      else { foes.dismiss(o.man); o.man = null }
    }
  }
  // One of those below, who had not known of him: after him now.
  function join(m) { Object.assign(m,{home:null,patch:null,calm:false,halt:false,turn:null,aim:false,way:null,round:null,wait:0,stung:true}) }

  // ---- those below ---------------------------------------------------------
  // Till there is shooting up there they are about at its foot, looking for
  // him: he may put them down first, or leave them.
  function search(dt) {
    party ??= {x:top.low[0].x,z:top.low[0].z,r:9,yaw:0,down:[],quiet() {},killed() {},rounds:{r:5,stay:0}}
    let sure = false
    for (const o of rear) {
      if (o.down) continue
      if (here(o)) {
        const m = o.man, p = m.march.position
        if (m.home !== party) continue
        if (crew.off(p.x,p.z) > 130 || living() > all() && crew.off(p.x,p.z) > 40 && !m.seen) { foes.dismiss(m); o.man = null; continue }
        let rate = 0
        for (const c of crew.up()) {
          const {position:q,velocity:v} = c
          if (Math.abs(q.y-p.y) < 12) rate = Math.max(rate,notice({x:p.x,z:p.z,yaw:m.yaw},{x:q.x,z:q.z,speed:Math.hypot(v.x,v.z),car:!!c.car,stance:c.low?.stance ?? 0},m.seen && (m.prey ?? c) === c))
        }
        o.doubt = Math.max(0,Math.min(1,(o.doubt ?? 0)+(rate || -.25)*dt))
        if (o.doubt > .06) battle.signs?.push({name:m.name,at:p,share:o.doubt,sure:false})
        if (o.doubt >= 1 || m.stung) sure = true
        continue
      }
      o.man = null
      const spot = top.low[o.k%top.low.length], ground = groundOf(spot.x,spot.z)
      if ((o.after -= dt) > 0 || living() >= all() || !ground?.ready || !ground.open(Math.floor(spot.x),Math.floor(spot.z)) || !free(spot)) continue
      o.after = .5+o.k*.1
      if (!foes.fits({...spot,ground},ctx.camera,24,112)) continue
      const m = foes.enlist(spot,SECOND,{home:party,patch:{...spot,r:6}})
      if (m) { Object.assign(m,{wait:Math.random()*2,known:0}); Object.assign(o,{man:m,gen:m.gen,doubt:0}) }
    }
    if (!sure) return
    for (const o of rear) if (here(o) && o.man.home === party) join(o.man)
    tell('Bị phát hiện','Tốp dưới này thấy bạn rồi')
  }
  // They set out so that they are at the mouth of their way in time.
  function climb(dt) {
    for (const o of rear) {
      if (o.down || here(o)) continue
      o.man = null
      if ((o.after -= dt) > 0 || places() < 1) continue
      // A little late anywhere there will do, seen or not: it is a long way off.
      const seen = p => !foes.fits({...p,ground:{height:() => -19.2}},ctx.camera,18,400), late = (o.due ?? clock) < clock-6
      const start = [...top.rise.slice(o.k%top.rise.length),...top.rise].find(p => free(p,1.6) && (late || !seen(p))), trail = top.trail.flatMap(p => [p.x,p.z]), last = top.mouth
      o.due ??= clock
      if (!start) { o.after = .4; continue }
      let far = 0, p = start
      for (const q of top.trail) { far += Math.hypot(q.x-p.x,q.z-p.z); p = q; if (q.x === last.x && q.z === last.z) break }
      if (alarm+BEHIND-far/PACE > clock+.1) continue
      const m = foes.enlist(start,SECOND,{trail,role:o.k === 1 ? 'rush' : null})
      if (!m) { o.after = .5; continue }
      Object.assign(o,{man:m,gen:m.gen,after:1})
    }
  }

  // ---- those from the front ------------------------------------------------
  function front(dt, now) {
    const up = left(men), next = FRONT[wave]
    if (next && up <= next.left && !more.some(o => !o.down) || next && up+left(more) <= next.left && wave) {
      const n = next.n[squad()], old = next.before && clock-alarm > next.before
      wave++
      if (old) return
      const from = top.front.find(p => fit(p)) ?? top.front[0]
      for (let k = 0; k < n; k++) more.push({man:null,gen:0,down:false,after:WORD+k*.35,k,role:KINDS[wave-1][k] ?? null,from})
      raids.push({x:from.x,z:from.z,n,left:WORD})
      tell('Địch sắp tới',n+' lính nữa · từ phía trước',from)
      if (words.front && wave < 2) now.queue.unshift(words.front)
    }
    // The rest of the team, then those who come after it.
    const open = next_(dt)
    let one = false
    for (const o of [...men,...more]) {
      if (o.down || here(o)) continue
      o.man = null
      if ((o.after = (o.after ?? 0)-dt) > 0 || !open || one) continue
      o.after = .3
      o.from ??= top.front[0]
      const near = top.front.slice().sort((a,b) => flat(a,o.from.x,o.from.z)-flat(b,o.from.x,o.from.z)), late = (o.wait = (o.wait ?? 0)+.3) > 6
      const spot = near.find(p => free(p) && fit(p,late))
      const m = spot && foes.enlist(spot,o.spec ? SKILL : SECOND,{role:o.role ?? o.spec?.role ?? null,plate:!!o.spec?.plate,fresh:4})
      if (m) { Object.assign(o,{man:m,gen:m.gen}); one = true; pause = .5+.5*Math.random() }
    }
  }
  function fit(p, late = false) {
    const ground = groundOf(p.x,p.z)
    return !!ground?.open(Math.floor(p.x),Math.floor(p.z)) && (late ? crew.off(p.x,p.z) > 14 : foes.fits({...p,ground},ctx.camera,16,110))
  }

  // Who has fallen since; who is gone without having fallen is still to come.
  function tally(list) {
    for (const o of list) if (!o.down && o.man && o.man.gen === o.gen && o.man.dead) { const p = o.man.march.position; Object.assign(o,{down:true,fell:clock,x:p.x,z:p.z}) }
  }
  function begin(k) {
    top = tops[k]
    // Those with a part of their own are there from the first.
    men = top.men.slice(0,TEAM[squad()]).map(spec => ({spec,man:null,gen:0,down:false,doubt:0})).sort((a,b) => part(b.spec)-part(a.spec))
    full = false; pause = 0
    rear = []; more = []; raids = []; wave = clear = alarm = 0; roused = false; held = party = null; over = false
    shots = fired(); bangs = wrecks?.bangs ?? 0
  }
  const part = ({role, high, plate}) => role === 'captain' ? 3 : high ? 2 : role || plate ? 1 : 0
  function leave(now) {
    for (const o of [...men,...rear]) if (here(o) && o.man.calm) foes.dismiss(o.man)
    top = null; men = []; rear = []; more = []; raids = []
    battle.guns = null
    if (battle.raid?.own) battle.raid = null
    if (noted) { now.note = ''; noted = false }
  }
  function warn(dt) {
    for (const r of raids) r.left = Math.max(0,r.left-dt)
    raids = raids.filter(r => r.left > 0)
    const r = raids.reduce((a,b) => !a || b.left < a.left ? b : a,null)
    if (r) battle.raid = {x:r.x,z:r.z,n:r.n,left:r.left,own:true}
    else if (battle.raid?.own) battle.raid = null
  }

  function step(dt, now, story) {
    const {beat} = story
    clock += dt
    guards.step(dt,now,story)
    if (beat?.counts) { count(now); note(now,beat,now.facts.below) }
    const k = beat?.top ?? null
    if (k === null) { if (top) leave(now); if (!beat?.counts && noted) { now.note = ''; noted = false } return }
    if (!top || top !== tops[k]) begin(k)
    words = beat.words ?? {}
    // Once in a run, though he may fall and come back.
    if (told !== k) { told = k; const line = Number(now.facts.below) ? words.some : words.clean; if (line) now.queue.push(line) }
    const fight = beat.kind === 'clear'
    if (fight && !roused && at !== now.at) { gather(now); at = now.at }
    // Nor does the patrol he ran past meet him a second time.
    battle.prowl?.forget?.()
    tally(men); tally(rear); tally(more)
    // Once they fight, who is still to come does not stand up out of nothing.
    if (!roused) {
      const first = Math.max(1,all()-(Number(now.facts.below) || left(rear) ? Math.round(all()*BACKS) || 1 : 0)-men.filter(o => o.down).length)
      for (const o of men.filter(o => !o.down).slice(0,first)) if (!here(o) && crew.off(o.spec.x,o.spec.z) < THERE) { o.man = null; man(o) }
    }
    if (!fight) { shots = fired(); bangs = wrecks?.bangs ?? 0; return }
    if (over) return
    // All of them put down without a word to anyone: the others miss them.
    if (!roused && !men.some(here) && men.some(o => o.down)) rouse(now)
    // The blast that opened the way to them tells them nothing yet.
    if (roused) { climb(dt); front(dt,now) } else { search(dt); watch(dt,now,now.clock > 3) }
    warn(dt)
    const up = left(men)+left(more), behind = left(rear)
    now.facts.below = behind
    // Three of them fire at a time; four, once he has them on both sides.
    battle.guns = !roused ? foes.hunters ? 2 : null : rear.some(o => here(o) && !o.man.trail) && up ? 4 : 3
    if (!roused) note(now,beat,behind)
    else write(now,[up && 'Phía trước còn '+up,behind && 'phía sau '+behind].filter(Boolean).join(' · '))
    clear = up || !roused ? 0 : clear+dt
    if (roused && !up && (!behind || clear > PATIENCE && !rear.some(o => here(o) && o.man.seen))) finish(now)
  }
  const write = (now, text) => { noted = true; now.note = text }
  const note = (now, beat, n) => write(now,(beat.rear ?? 'Dưới chân đồi')+(n ? ' còn '+n+' tên' : ' đã sạch'))
  function finish(now) {
    over = true
    delete now.facts.below
    battle.guns = null
    raids = []
    warn(0)
    const news = {head:'Đã hạ toán lính giữ đường',line:'',time:2.8}
    battle.news = news; say('rest'); battle.told?.({news,cue:'rest'})
  }
  const scene = Object.create(guards,Object.getOwnPropertyDescriptors({
    step,
    down:place => place === 'summit' ? over : guards.down(place),
    // While they have him, or those below: no others come meanwhile.
    get engaged() { return guards.engaged || !!top && !over && (roused || rear.some(o => here(o) && !o.man.calm)) },
    // How it stands: for the tests, and for trying things out.
    get summit() { return {top,men,rear,more,roused,over,since:roused ? clock-alarm : 0} },
    reset(now) {
      guards.reset(now)
      if (now.at < 0) told = null
      if (top) leave(now)
      loose.clear()
      at = -2
      noted = over = false
    }}))
  steps(ctx,stones)
  return battle.guards = scene
}

// The steps up to the temple's floor, in its own stone.
function steps(ctx, list) {
  if (!list?.length || !ctx?.scene?.add || !ctx.u) return
  const mesh = new T.Mesh(shape(list.map(s => [s.x,s.y,s.z,s.w,s.h,s.d,0])),new T.ShaderMaterial({name:'Temple steps',uniforms:{night:ctx.u.night,sun:ctx.u.sun},
    vertexShader:'varying vec3 n_,w_; void main(){ n_=normal; w_=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float night; uniform vec3 sun; varying vec3 n_,w_;
float h(vec2 p){ return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5); }
void main(){ vec3 n=normalize(n_); vec2 q=abs(n.y)>.5?w_.xz:vec2(w_.x+w_.z,w_.y);
  float grain=h(floor(q*60.))*.5+h(floor(q*19.))*.5,near=1.-smoothstep(6.,24.,length(cameraPosition-w_));
  vec3 base=vec3(.50,.48,.44)*(.92+.16*(grain-.5)*near);
  float light=.42+.24*n.y+.72*max(0.,dot(n,sun))*(1.-night);
  gl_FragColor=vec4(base*light*mix(1.,.42,night),1.); }`}))
  mesh.name = 'Temple steps'
  ctx.scene.add(mesh)
}
