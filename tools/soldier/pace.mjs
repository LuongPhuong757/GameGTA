// How long a chapter takes one who walks it, to a given beat: the real game in a
// real browser, with a player who is no better than he is written here.
//
//   npx vite build --mode trial
//   node tools/soldier/pace.mjs --chapter 1 [--dice 0] [--pick 0] [--till choose] [--build trial] [--seed 7] [--think 60] [--lines]
//
// He is alone and knows the way: he follows the line on the ground at a jog, on
// foot, and hears a line out only where the story itself waits for it. He stops
// for each man of the task, or after him, whom he sees within EYE metres, and
// takes FIND seconds and the rounds of a fair shot for him (as in lengths.mjs).
// Nobody in sight for some time, he goes to look for them.
// He never looks for boxes or at the view, gets a riddle right after `--think`
// seconds, hides from nobody and does not fall. A person takes longer; between
// two builds the difference is what counts, over some seeds.
// `--lines`: every line as it is said, `!` if someone was after him.
import {parseArgs} from 'node:util'
import {open} from './play.mjs'

const {values:o} = parseArgs({options:{chapter:{type:'string',default:'1'},dice:{type:'string'},pick:{type:'string',default:'0'},till:{type:'string',default:'choose'},build:{type:'string',default:'trial'},seed:{type:'string',default:'7'},think:{type:'string',default:'60'},facts:{type:'string'},secs:{type:'string',default:'160'},lines:{type:'boolean',default:false}}})
const {errors,ev,wait,close} = await open(`?chapter=${o.chapter}&thu&quality=low`,{build:o.build,w:640,h:360})
await wait(1200)
await ev(o => {
  const s = __m.soldier, {game} = __m, {story,foes,motor,battle,guide,lens} = s, {now} = story, step = game.step.bind(game), b0 = story.chapter.beats
  now.run.seed = +o.seed
  if (o.dice !== undefined) for (const k in now.run.rolls) now.run.rolls[k] = Math.min(+o.dice,Math.max(...b0.filter(b => b.roll?.[0] === k).map(b => b.roll[1])))
  if (o.facts) Object.assign(now.facts,JSON.parse(o.facts))
  // Only what is stepped here goes by.
  game.step = () => {}
  const EYE = 48, FIND = 3.5, HIT = 45/.13*.42, p = motor.position, a = p.clone(), c = p.clone()
  const log = [], input = () => ({x:0,y:0,walk:false,lean:0,nade:0,knife:false,run:false,jump:false,jumpDown:false,trigger:false,sights:false,use:false,seat:false})
  let alone = 0, road = null, said = now.said, at = -2, aim = 0, prey = null, still = 0, think = 0, side = 0, met = null, hit = null, kills = 0
  const last = p.clone()
  __m.pace = {log,at:() => ({t:now.time,at:now.at,kind:story.beat?.kind,goal:story.beat?.goal,done:now.done,met,hit,kills,left:guide.goal && Math.round(Math.hypot(guide.goal.x-p.x,guide.goal.z-p.z)),men:foes.men.filter(m => m.on && !m.dead).length,state:battle.state}),
    async run(n) { for (let k = 0; k < n; k++) { tick(); if (k%30 === 29) await new Promise(f => setTimeout(f)) } }}
  function sees(m) {
    const q = m.march.position
    if (!m.on || m.dead || m.safe || Math.hypot(q.x-p.x,q.z-p.z) > EYE) return false
    // Those who keep a house or a post and know nothing of him he leaves alone.
    if (m.calm && !battle.prowl.teams.some(t => t.men.includes(m))) return false
    a.copy(p); a.y += 1.5; c.copy(q); c.y += 1.3
    return motor.geo.cast(a,c,.03,false) > a.distanceTo(c)-.3
  }
  function tick() {
    const DT = 1/60, quiet = battle.state === 'calm' && !s.camps?.engaged && !battle.prowl.engaged
    battle.health = 100
    if (now.at !== at) { at = now.at; log.push(['beat',now.time,at,story.beat?.kind,story.beat?.goal ?? '']) }
    if (now.said !== said) { said = now.said; if (now.line?.text) log.push(['line',now.time,quiet,now.line.who,now.line.text]) }
    if (now.woke && log.at(-1)[0] !== 'woke' && !log.some(l => l[0] === 'woke' && l[2] === at)) log.push(['woke',now.time,at,story.beat.goal])
    if (!quiet) hit ??= now.time
    const i = input()
    if (prey && (prey.dead || !prey.on)) prey = null
    if (!prey || now.time%.5 < DT) { const all = foes.men.filter(sees).sort((x,y) => x.march.position.distanceTo(p)-y.march.position.distanceTo(p)); if (all.length) met ??= now.time; if (!prey || !all.includes(prey)) { prey = all[0] ?? null; aim = 0 } }
    const w = guide.way, b = story.beat
    let to = null
    if (prey) {
      const q = prey.march.position
      lens.yaw = Math.atan2(-(q.x-p.x),-(q.z-p.z))
      if ((aim += DT) > FIND+100*(foes.hardy ?? 1)/HIT) { const h = {man:prey,damage:999,at:q.clone().setY(q.y+1.2),part:'body'}; battle.hit(h,foes.wound(h,p.clone().set(0,0,-1))); kills++; prey = null; aim = 0 }
    } else if (w) { for (let k = 2; k+1 < w.length; k += 2) if (Math.hypot(w[k]-p.x,w[k+1]-p.z) > 1.6 || k+3 >= w.length) { to = [w[k],w[k+1]]; break } }
    else if (guide.goal && b?.kind !== 'fight' && Math.hypot(guide.goal.x-p.x,guide.goal.z-p.z) > 1.2) to = [guide.goal.x,guide.goal.z]
    // Nobody in sight for a while though there is still someone to be put down: he goes to look for him.
    if (prey || !['fight','clear'].includes(b?.kind)) alone = 0
    else if (!to && (alone += DT) > 12) {
      const all = foes.men.filter(m => m.on && !m.dead && !m.safe && (!m.calm || battle.prowl.teams.some(t => t.men.includes(m)))).sort((x,y) => x.march.position.distanceTo(p)-y.march.position.distanceTo(p))
      if (all.length && (!road || now.time%2 < DT)) road = s.ground.route(p.x,p.z,all[0].march.position.x,all[0].march.position.z,9000)
      if (road) for (let k = 0; k+1 < road.length; k += 2) if (Math.hypot(road[k]-p.x,road[k+1]-p.z) > 1.6 || k+3 >= road.length) { to = [road[k],road[k+1]]; break }
    }
    if (to) {
      lens.yaw = Math.atan2(-(to[0]-p.x),-(to[1]-p.z))
      i.y = 1
      if (last.distanceTo(p) > .6) { last.copy(p); still = 0 } else if ((still += DT) > 1) { side = side || (Math.random() < .5 ? -1 : 1); i.x = side; i.jump = i.jumpDown = still%1 < .1; if (still > 2.2) { still = 0; side = 0 } }
    }
    if (b?.kind === 'solve' && now.riddle && !now.riddle.done && !now.riddle.wait && Math.hypot(story.place.x-p.x,story.place.z-p.z) < 4 && (think += DT) > +o.think) story.act(0,story.hint(0))
    if (b?.kind === 'choose' && o.till !== 'choose') story.vote(0,(b.options[+o.pick] ?? b.options[0]).id)
    step(i,{dx:0,dy:0,zoom:0,locked:false,pointer:{dx:0,dy:0},span:1})
  }
},{...o})
const clock = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'), until = Date.now()+o.secs*1000
let n = null, end = 'OUT OF TIME'
while (Date.now() < until) {
  n = await ev(async () => { await __m.pace.run(240); return __m.pace.at() })
  if (n.done || n.kind === o.till || String(n.at) === o.till) { end = n.done ? 'chapter done' : 'reached '+(n.goal || n.kind); break }
}
const log = await ev(() => __m.pace.log)
for (const [what,t,...l] of log) if (what !== 'line') console.log(clock(t),what,l.join(' · ')); else if (o.lines) console.log(clock(t),l[0] ? '  ' : ' !',l[1]+': '+l[2])
console.log(`${end} at ${clock(n.t)}; first man seen at ${n.met === null ? '-' : clock(n.met)}, first one after him at ${n.hit === null ? '-' : clock(n.hit)}; ${n.kills} put down; page errors ${errors.length}`,end[0] === 'O' ? JSON.stringify(n) : '')
await close()
