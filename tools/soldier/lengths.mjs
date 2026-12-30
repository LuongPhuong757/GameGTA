// How long each task of the ten chapters takes a good player who is alone, at
// the least: for the rule that none is under two minutes, or, where it is a
// plain fight, under one (../../src/soldier/story/director.js,
// LEAST and SOON).
//
//   node tools/soldier/lengths.mjs [chapter ...] [--short]
//
// The chapter is gone through some hundreds of times on paper, whatever the
// dice say, whatever was settled before and whatever is chosen, and of every
// task the shortest is told. A task is a beat with something to do in it,
// together with what goes on under its clock (`timed`) and with the small acts
// after it (to cut someone loose: a few seconds). It is an estimate from the
// plain data, by the figures below; what the fights really take is for play.mjs
// and for whoever plays. `--short`: only what is under that. In the
// table: `work` what there is to do, `task` how long it lasts with the men who
// come as long as it is younger, `limit` what one player has for it.
import {parseArgs} from 'node:util'
import {ALONE,LEAST,NEARLY,ROOM,SOON,leastOf,met,plain,seeded} from '../../src/soldier/story/director.js'
import {TEAM,LULL,hardyOf} from '../../src/soldier/growth.js'
import {WARN} from '../../src/soldier/hunt.js'
import {chapterOf} from '../../src/soldier/story/chapters.js'
import {SITES,out} from '../../src/soldier/posts.js'
import {road,pace} from '../../src/soldier/quarry.js'
import {GUARDS} from '../../src/soldier/story/eiffel.js'

// Metres a second: at a run where no one is about, going from cover to cover,
// unseen; by car, with the bends; and how much longer the way is than a line.
const RUN = 7.5, WARY = 5, SNEAK = 2.4, LOW = 3.9, CAR = 19, BEND = 1.25, DRIVE = 380, BOARD = 14
// Till a team is there to be shot at once it has set out; seconds for one of
// them by a good shot: finding him, and the rounds into him, two in five on
// the mark; more for one behind a shield, or up a tower.
const COME = 7, FIND = 3.5, HIT = 45/.13*.42, PLATE = 4, HIGH = 9
// A riddle, read and done by one who has seen its kind before, by level.
const RIDDLE = {radio:[0,60,75],cipher:[0,60,85,100],locks:[0,60,80],bomb:[0,45,75,95],grid:[0,55,95,130],safe:[0,60,80]}
// Those who watch and are not to be woken, by the team; a house: the way
// there, and what each of its rooms takes besides the men.
const GUARD = 12, PASS = 11, INDOORS = 60, CORNER = 5
// Khôi's parts, and those of the three of the old squad, by their chapter.
const CELL = 16, TNT = 12, BOSS = [0,45,60,75], RIVAL = {3:[0,55,65],6:[0,60,60],8:[0,55,60]}, TANK = 70

const man = n => FIND+100*hardyOf(n)/HIT
const team = (n, size, shields = 0) => size*man(n)+shields*PLATE
const PLAYS = 500

export function lengths(number) {
  const c = chapterOf(number), {beats} = c, rows = new Map()
  const sites = [...c.base ? [c.base] : [],...c.outposts ?? [],...SITES].map(s => ({...s,...c.manned?.[s.id]}))
  // All that is ever asked about what was settled before.
  const asked = {}, faces = {}
  for (const b of beats) {
    for (const [k,v] of Object.entries(b.when ?? {})) (asked[k] ??= new Set([null])).add([v].flat()[0])
    if (b.roll) faces[b.roll[0]] = Math.max(faces[b.roll[0]] ?? 0,b.roll[1]+1)
  }
  for (let n = 0; n < PLAYS; n++) {
    const dice = seeded(n*977+5), any = l => l[Math.floor(dice()*l.length)]
    const facts = Object.fromEntries(Object.entries(asked).map(([k,v]) => [k,any([...v])])), rolls = Object.fromEntries(Object.entries(faces).map(([k,v]) => [k,Math.floor(dice()*v)]))
    // What this chapter settles itself is open as it begins.
    for (const b of beats) for (const k of [...Object.keys(b.facts ?? {}),...Object.keys(b.fail?.facts ?? {}),...b.id ? [b.id] : []]) facts[k] = null
    const broken = {}, spots = {}
    // The first streets are some way over a kilometre from where the city is first left.
    let at = c.start ? [c.start.position[0],c.start.position[2]] : c.from ?? null, task = null, left = 0
    const close = () => { if (task && !(rows.get(task.k)?.task <= task.task)) rows.set(task.k,task); task = null }
    for (const [k,b] of beats.entries()) {
      if (b.unless && broken[b.unless] || b.loud && !broken[b.loud] || b.roll && rolls[b.roll[0]] !== b.roll[1] || !met(b.when,facts)) continue
      if (b.quiet && broken[b.quiet]) continue
      const settle = more => { for (const [k,v] of Object.entries(more ?? {})) facts[k] = /^[+-]/.test(v) ? 1 : v }
      if (b.kind === 'choose') { const o = any(b.options); facts[b.id] = o.id; settle(o.facts) }
      // Found out half way: what follows is another task.
      if (b.quiet && dice() < .3) { broken[b.quiet] = 1; task = null; continue }
      const site = [b.post].flat().map(id => sites.find(s => s.id === id)).find(Boolean)
      if (b.kind === 'talk' || b.kind === 'choose') { settle(b.facts); if (b.kind === 'choose') close(); for (const id of [b.sets ?? []].flat()) broken[id] = 1; continue }
      const to = b.on ? [b.on[0],b.on[1]] : spots[b.place] ?? (site ? (p => [p.x,p.z])(out(site,...b.spot ?? [0,0])) : null)
      const far = to && at ? Math.hypot(to[0]-at[0],to[1]-at[1]) : to ? 1100 : b.indoors ? INDOORS : b.far && !(b.place in spots) ? (b.far[0]+b.far[1])/2 : 0
      if (b.place) spots[b.place] = to
      const flight = b.limit && !b.watch && !b.patrol || b.timed && b.force, foot = b.watch ? SNEAK : flight && b.kind === 'go' ? RUN : WARY
      const way = Math.max(0,far*BEND-(b.within ?? 3)), travel = way > DRIVE ? BOARD+way/CAR : way/foot
      const f = b.force, size = f?.size ?? TEAM, fight = f ? WARN+COME+(f.waves-1)*(LULL+COME)+f.waves*team(number,size,f.shields) : 0
      const extra = (b.watch ? (b.kind === 'go' ? 2 : 1)*GUARD : 0)+(b.patrol ?? 0)*22+(b.sides?.length ?? 0)*12+(b.hounds?.n ?? 0)*10+(b.bar ? 20 : 0)+(b.duel ? b.duel.men*18 : 0)
      const guards = b.captors ? team(number,b.captors+1,b.shields) : 0
      let work = 0, end = to
      if (b.kind === 'go') work = travel+extra+(f ? .3*fight : 0)
      else if (b.kind === 'use') work = travel+b.time
      // From one to the next, and what men there are about.
      else if (b.kind === 'wipe') { let [x,z] = at ?? b.spots[0].on, long = 0; for (const {on} of b.spots) { long += Math.hypot(on[0]-x,on[1]-z); [x,z] = on } work = long*BEND/WARY+b.spots.length*b.time+(b.visit ? 22 : 0)+extra; end = [x,z] }
      // From door to door behind them, and in each till they are by.
      else if (b.kind === 'hide') { let [x,z] = at ?? b.spots[0].on, long = 0; for (const {on} of b.spots) { long += Math.hypot(on[0]-x,on[1]-z); [x,z] = on } work = long*BEND/LOW+b.spots.length*(b.time+PASS); end = [x,z] }
      else if (b.kind === 'fight') work = fight+extra
      else if (b.kind === 'hold') work = travel+fight
      else if (b.kind === 'boss') work = (RIVAL[number] ?? BOSS)[b.phase]
      else if (b.kind === 'chase') { const {who,least = .85,way} = b.quarry, fast = who === 'boat' || who === 'car'; work = road(way).long*(fast ? .7 : least)/(who === 'boat' ? 14 : who === 'car' ? 24 : pace(12)); end = way.at(-1) }
      // A team that waits there (summit.js), and those who join in as it falls: the
      // least of them, with no one left alive behind him.
      else if (b.stand) work = travel+team(number,b.stand.men,b.stand.shields)+b.stand.high*HIGH+b.stand.more.reduce((n,m) => n+COME+team(number,m),0)
      else if (b.kind === 'clear') { const own = b.stage ? GUARDS[b.stage].men.slice(0,GUARDS[b.stage].least) : null; work = own ? 14+team(number,own.length)+own.filter(m => m[4] === 'high').length*HIGH+(b.stage === 'lift' ? 25 : b.stage === 'west' ? 40 : 15) : travel+extra+(b.duel ? 0 : b.watch ? 2*GUARD : guards)+(b.indoors ? 4*CORNER : 0) }
      else if (b.kind === 'solve') work = travel+fight+(b.twin ? 2 : 1)*RIDDLE[b.riddle][b.level ?? 1]+(b.panelOn ? 4*Math.hypot(b.panelOn[0]-to[0],b.panelOn[1]-to[1])/RUN : 0)
      else if (b.kind === 'break') {
        const tanks = [b.what].flat().some(id => c.tanks?.some(t => t.id === id)), posts = b.open ? [b.what].flat().map(id => sites.find(s => s.id === id)).filter(Boolean) : []
        work = tanks ? TANK : b.part ? travel+b.what.length*CELL : posts.length ? posts.length*95 : site ? travel+team(number,site.teams[0].length)+20 : travel+extra+TNT+guards
        if (f) work = Math.max(work,fight)
      }
      else if (b.kind === 'post') { const some = site.teams.reduce((n,t) => n+6+team(number,t.length)+t.filter(p => p[2]).length*HIGH,0); work = travel+some+(site.tasks ?? []).reduce((n,t) => n+(t.at?.length ?? 1)*((t.time ?? 2)+4),0) }
      if (end) at = end
      if (b.limit) left = [b.limit].flat()[0]*(b.alone ?? ALONE[b.kind] ?? ALONE.other)
      else if (!b.timed) left = Infinity
      const small = (b.kind === 'use' && work < 25 || b.kind === 'go' && !b.force && work < 12) && !b.limit, was = b.timed ? task?.clock ?? 0 : 0
      // For as long as the men of it keep coming; and then those who come to win it back.
      const till = Math.min(leastOf(b),was+left-ROOM)
      let clock = was+work
      if (b.kind === 'solve' && f) clock = Math.max(clock,till+work-travel-fight)
      // A thing blown up is a task over, but for the men who are there (director.js).
      else if (f && b.kind !== 'go' && b.kind !== 'break') clock = Math.max(clock,till)
      if (b.wake && clock < leastOf(b)-NEARLY) clock = Math.max(clock+WARN+COME+team(number,b.wake.force.size ?? TEAM,b.wake.force.shields),Math.min(b.wake.least ?? LEAST,was+left-ROOM))
      left -= clock-was
      if (!task && small) { left = Infinity; continue }
      if (!task || !(small || b.timed)) { close(); task = {k,b,work:0,task:0,parts:0,tight:Infinity,least:LEAST} }
      if (plain(b)) task.least = SOON
      // A search with nobody about, which may be shorter: as long as it says itself.
      if (b.kind === 'wipe' && b.least) task.least = b.least
      task.work += work; task.task += clock-was; task.parts++; task.clock = b.timed ? clock : clock-was
      if (b.limit) task.limit ??= [b.limit].flat().map(s => Math.round(s*(b.alone ?? ALONE[b.kind] ?? ALONE.other))).join('-')
      if (left < Infinity) task.tight = Math.min(task.tight,left)
      settle(b.fail && dice() < .3 ? b.fail.facts : b.facts)
      for (const id of [b.sets ?? [],b.kind === 'break' ? b.what : []].flat()) broken[id] = 1
    }
    close()
  }
  return [...rows.values()].sort((a,b) => a.k-b.k)
}

if (import.meta.main) {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{short:{type:'boolean',default:false}}})
  let low = 0, all = 0
  for (const n of positionals.length ? positionals.map(Number) : [1,2,3,4,5,6,7,8,9,10]) {
    console.log('\nChapter '+n+' · '+chapterOf(n).title)
    for (const r of lengths(n)) {
      const {b} = r, short = r.task < r.least*.95, note = [b.when && Object.entries(b.when).map(([k,v]) => k+'='+[v].flat().map(x => x ?? '-').join('|')).join(' '),b.roll?.join(':')].filter(Boolean).join(' ')
      all++
      if (short) low++
      if (values.short && !short) continue
      const men = b.force ? b.force.waves+'x'+(b.force.size ?? TEAM) : b.captors ? 'c'+(b.captors+1) : b.patrol ? 'p'+b.patrol : b.hounds ? 'h'+b.hounds.n : b.duel ? 'd'+b.duel.men : ''
      console.log([short ? '<' : ' ',String(r.k).padStart(3),b.kind.padEnd(6),(b.goal ?? '').slice(0,44).padEnd(44),men.padEnd(5),'work '+String(Math.round(r.work)).padStart(3),'task '+String(Math.round(r.task)).padStart(3),(r.limit ? 'limit '+r.limit : '').padEnd(14),r.parts > 1 ? r.parts+' parts' : '       ',note].join('  '))
    }
  }
  console.log('\n'+low+' of '+all+' tasks under '+LEAST+' s, or '+SOON+' for a plain fight')
}
