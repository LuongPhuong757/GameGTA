// How long each task of the ten chapters takes a good player who is alone, at
// the least: for the rule that none is under two minutes (../../src/soldier/
// story/director.js, LEAST).
//
//   node tools/soldier/lengths.mjs [chapter ...] [--all] [--short]
//
// A task is a beat with something to do in it, together with the small acts
// after it (to cut someone loose, to look at something: a few seconds) and
// with those that go on under its clock (`timed`). It is an estimate from the
// plain data, by the figures below; what the fights really take is for
// play.mjs and for whoever plays. `--all`: small acts too; `--short`: only
// what is under two minutes. In the table: `work` what there is to do, `task`
// how long it lasts once the fights are held up to their least, `limit` what
// one player has for it.
import {parseArgs} from 'node:util'
import {ALONE,LEAST,leastOf} from '../../src/soldier/story/director.js'
import {TEAM,LULL,hardyOf} from '../../src/soldier/growth.js'
import {WARN} from '../../src/soldier/hunt.js'
import {chapterOf} from '../../src/soldier/story/chapters.js'
import {SITES,out} from '../../src/soldier/posts.js'
import {road,pace} from '../../src/soldier/quarry.js'
import {GUARDS} from '../../src/soldier/story/eiffel.js'

// Metres a second: at a run where no one is about, going from cover to cover,
// unseen; by car, with the bends; and how much longer the way is than a line.
const RUN = 7.5, WARY = 5, SNEAK = 2.4, CAR = 19, BEND = 1.25, DRIVE = 380, BOARD = 14
// Till a team is there to be shot at once it has set out; seconds for one of
// them by a good shot: finding him, and the rounds into him, two in five on
// the mark; more for one behind a shield, or up a tower.
const COME = 7, FIND = 3.5, HIT = 45/.13*.42, PLATE = 4, HIGH = 9
// A riddle, read and done by one who has seen its kind before, by level.
const RIDDLE = {radio:[0,60,75],cipher:[0,60,85,100],locks:[0,60,80],bomb:[0,45,75,95],grid:[0,55,95,130],safe:[0,60,80]}
const ROOM = 16, TNT = 12, BOSS = [0,45,60,75], TANK = 70

const man = n => FIND+100*hardyOf(n)/HIT
const team = (n, size, shields = 0) => size*man(n)+shields*PLATE
export function lengths(number) {
  const c = chapterOf(number), sites = [...c.base ? [c.base] : [],...c.outposts ?? [],...SITES].map(s => ({...s,...c.manned?.[s.id]})), rows = []
  // Where he is: the last place anyone was sent to. The first streets are some
  // way over a kilometre from where the city is first left.
  let at = c.start ? [c.start.position[0],c.start.position[2]] : c.from ?? null
  const spots = {}
  for (const [k,b] of c.beats.entries()) {
    const site = [b.post].flat().map(id => sites.find(s => s.id === id)).find(Boolean)
    const to = b.on ? [b.on[0],b.on[1]] : spots[b.place] ?? (site ? (p => [p.x,p.z])(out(site,...b.spot ?? [0,0])) : null)
    const from = at, far = to && from ? Math.hypot(to[0]-from[0],to[1]-from[1]) : to ? 1100 : b.far ? (b.far[0]+b.far[1])/2 : 0
    if (b.place && to) spots[b.place] = to
    const quick = b.limit && !b.watch && !b.patrol, foot = b.watch ? SNEAK : quick && b.kind === 'go' ? RUN : WARY
    const way = Math.max(0,far*BEND-(b.within ?? 3)), travel = way > DRIVE ? BOARD+way/CAR : way/foot
    const f = b.force, size = f?.size ?? TEAM, fight = f ? WARN+COME+(f.waves-1)*(LULL+COME)+f.waves*team(number,size,f.shields) : 0
    const extra = (b.patrol ?? 0)*22+(b.sides?.length ?? 0)*12+(b.hounds?.n ?? 0)*10+(b.bar ? 20 : 0)+(b.duel ? b.duel.men*18 : 0)
    let work = 0
    if (b.kind === 'talk' || b.kind === 'choose') { if (to && b.place) at = to; continue }
    if (b.kind === 'go') work = travel+extra+(f ? .3*fight : 0)
    else if (b.kind === 'use') work = travel+b.time
    else if (b.kind === 'fight') work = fight+extra
    else if (b.kind === 'hold') work = travel+fight
    else if (b.kind === 'boss') work = BOSS[b.phase]
    else if (b.kind === 'chase') { const r = road(b.quarry.way), v = b.quarry.who === 'boat' ? 14 : b.quarry.who === 'car' ? 24 : pace(12); work = r.long*(b.quarry.who === 'boat' || b.quarry.who === 'car' ? .7 : b.quarry.least ?? .85)/v; at = b.quarry.way.at(-1) }
    else if (b.kind === 'clear') { const own = b.stage ? GUARDS[b.stage].men.slice(0,GUARDS[b.stage].least) : null; work = own ? 14+team(number,own.length)+own.filter(m => m[4] === 'high').length*HIGH+(b.stage === 'lift' ? 25 : b.stage === 'west' ? 40 : 15) : b.duel ? travel+extra : travel+team(number,(b.captors ?? 0)+(b.captors ? 1 : 0),b.shields) }
    else if (b.kind === 'solve') work = travel+fight+(b.twin ? 2 : 1)*RIDDLE[b.riddle][b.level ?? 1]+(b.panelOn ? 4*Math.hypot(b.panelOn[0]-to[0],b.panelOn[1]-to[1])/RUN : 0)
    else if (b.kind === 'break') {
      const tanks = [b.what].flat().some(id => c.tanks?.some(t => t.id === id)), rooms = b.part ? b.what.length : 0
      const posts = b.open ? [b.what].flat().map(id => sites.find(s => s.id === id)).filter(Boolean) : []
      work = tanks ? TANK+fight : rooms ? travel+rooms*ROOM : posts.length ? posts.length*95 : site ? travel+team(number,site.teams[0].length)+20 : travel+extra+TNT*(Array.isArray(b.what) ? 1 : 1)+fight+(b.captors ? team(number,b.captors+1,b.shields) : 0)
    }
    else if (b.kind === 'post') { const some = site.teams.reduce((n,t) => n+6+team(number,t.length)+t.filter(p => p[2]).length*HIGH,0); work = travel+some+(site.tasks ?? []).reduce((n,t) => n+(t.at?.length ?? 1)*((t.time ?? 2)+4),0) }
    if (to) at = to
    // Once its own work is done, those who come to win it back.
    const least = leastOf(b), after = b.wake ? WARN+COME+team(number,b.wake.size ?? TEAM,b.wake.shields) : 0
    const task = b.kind === 'fight' || b.wake ? Math.max(work+after,least) : b.kind === 'solve' && f ? Math.max(work,least+RIDDLE[b.riddle][b.level ?? 1]) : work
    rows.push({k,b,work,task,limit:b.limit ? [b.limit].flat().map(s => Math.round(s*(b.alone ?? ALONE[b.kind] ?? ALONE.other))).join('-') : '',note:[b.when && Object.entries(b.when).map(([k,v]) => k+'='+[v].flat().map(x => x ?? '-').join('|')).join(' '),b.roll?.join(':')].filter(Boolean).join(' ')})
  }
  // Small acts and what goes on under the same clock belong to the task before.
  const same = (a, b) => !b.roll || !a.roll || a.roll[0] !== b.roll[0] || a.roll[1] === b.roll[1]
  const agree = (a, b) => same(a,b) && Object.entries(b.when ?? {}).every(([k,v]) => a.when?.[k] === undefined || [v].flat().some(x => [a.when[k]].flat().includes(x)))
  for (const [i,r] of rows.entries()) {
    const small = r.b.kind === 'use' && r.work < 25
    if (!small && !r.b.timed) continue
    r.small = true
    // Of several that could have come before, each has it.
    let last = null
    for (let j = i-1; j >= 0 && (last === null || rows[j].k > last); j--) if (!rows[j].small && agree(rows[j].b,r.b)) { rows[j].task += r.task; rows[j].parts = (rows[j].parts ?? 0)+1; last ??= rows[j].k-(rows[j].b.roll || rows[j].b.when ? 8 : 0) }
  }
  return rows
}

if (import.meta.main) {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{all:{type:'boolean',default:false},short:{type:'boolean',default:false}}})
  let low = 0, all = 0
  for (const n of positionals.length ? positionals.map(Number) : [1,2,3,4,5,6,7,8,9,10]) {
    console.log('\nChapter '+n+' · '+chapterOf(n).title)
    for (const r of lengths(n)) {
      if (r.small && !values.all) continue
      const short = !r.small && r.task < LEAST-3
      if (!r.small) { all++; if (short) low++ }
      if (values.short && !short) continue
      const {b} = r, men = b.force ? b.force.waves+'x'+(b.force.size ?? TEAM) : b.captors ? 'c'+(b.captors+1) : b.patrol ? 'p'+b.patrol : b.hounds ? 'h'+b.hounds.n : b.duel ? 'd'+b.duel.men : ''
      console.log([short ? '<' : r.small ? '.' : ' ',String(r.k).padStart(3),b.kind.padEnd(6),(b.goal ?? '').slice(0,44).padEnd(44),men.padEnd(5),'work '+String(Math.round(r.work)).padStart(3),'task '+String(Math.round(r.task)).padStart(3),(r.limit && 'limit '+r.limit).padEnd(14),r.note].join('  '))
    }
  }
  console.log('\n'+low+' of '+all+' tasks under '+LEAST+' s')
}
