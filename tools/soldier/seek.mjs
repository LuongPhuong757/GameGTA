// Whether the enemy comes to the player: he stands where a beat begins (or is moved off
// round a corner once they have him) and does nothing; how long till one of them has him.
//   node tools/soldier/seek.mjs --chapter 1 --beats 8,32 [--build trial] [--url http://...] [--secs 120] [--off 42]
import {parseArgs} from 'node:util'
import {open} from './play.mjs'
const {values:v} = parseArgs({options:{chapter:{type:'string',default:'1'},beats:{type:'string',default:''},build:{type:'string',default:'trial'},url:{type:'string'},secs:{type:'string',default:'120'},off:{type:'string',default:'42'},list:{type:'boolean',default:false}}})
const {page,errors,ev,wait,close} = await open(`?chapter=${v.chapter}&thu&quality=low`,{build:v.build,url:v.url})
await wait(1200)
if (v.list) { console.log(await ev(() => __m.soldier.story.chapter.beats.map((b,k) => [k,b.kind,b.goal ?? '',b.force ? 'force' : '',b.captors || b.groups ? 'guards' : '',b.roll ?? '',JSON.stringify(b.when ?? '')].join(' ')).join('\n'))); await close(); process.exit() }
const run = secs => ev(async secs => {
  const {game,soldier:s} = __m, out = {met:null,near:null,least:999,men:0,log:[]}, t0 = s.story.now.clock
  for (let k = 0; k < secs*60; k++) {
    s.battle.health = 150; if (s.story.now.limit > 0) s.story.now.limit = 400
    if (s.story.now.line) s.story.now.line.left = Math.min(s.story.now.line.left,.05)
    game.step({x:0,y:0},{dx:0,dy:0})
    if (k%30 === 0) {
      const p = s.motor.position, men = s.foes.men.filter(m => m.on && !m.dead), d = men.map(m => Math.hypot(m.march.position.x-p.x,m.march.position.z-p.z))
      out.men = Math.max(out.men,men.length); if (d.length) out.least = Math.min(out.least,...d)
      if (out.near === null && d.some(x => x < 30)) out.near = k/60
      if (out.met === null && men.some(m => m.seen && !m.calm)) out.met = k/60
      if (k%600 === 0) out.log.push(k/60+'s '+men.map((m,i) => d[i].toFixed(0)+(m.seen ? '!' : '')+(m.calm ? 'c' : '')+(m.home ? 'h' : '')).join(' '))
      await new Promise(f => setTimeout(f))
    }
  }
  return out
},secs)
for (const at of v.beats.split(',').map(Number)) {
  const b = await ev(k => { const {story,motor} = __m.soldier, b = story.chapter.beats[k]; if (b.roll) story.now.run.rolls[b.roll[0]] = b.roll[1]; for (const [f,x] of Object.entries(b.when ?? {})) story.now.facts[f] = [x].flat()[0]; story.now.save = {at:k,spot:{position:motor.position.toArray(),yaw:0}}; story.back(1,false); return b.kind+' · '+(b.goal ?? '') },at)
  await wait(400)
  const guards = /^(clear)/.test(b)
  if (guards) { await run(3); await ev(() => { const {story,motor,lens,foes} = __m.soldier, p = story.now.places[story.beat.place]; motor.reset(motor.position.clone().set(p.x+16,p.y+.2,p.z+4),lens.yaw) }) }
  const a = await run(guards ? 25 : +v.secs)
  if (guards) await ev(() => { for (const m of __m.soldier.foes.men) if (m.on && !m.dead) m.stung = true })
  if (guards) await run(2)
  // Off, out of their sight, as far as asked.
  const off = await ev(far => { const {motor,lens,foes} = __m.soldier, men = foes.men.filter(m => m.on && !m.dead), ground = men[0]?.prey.ground; if (!men.length) return 'none left'; const c = men[0].march.position, p = motor.position
    for (let k = 0; k < 400; k++) { const a = Math.random()*6.283, r = far+Math.random()*10, to = ground.settle(c.x+Math.cos(a)*r,c.z+Math.sin(a)*r); if (!to) continue; const x = to[0]+.5, z = to[1]+.5; if (!ground.route(c.x,c.z,x,z,9000)) continue
      const y = ground.height(x,z), geo = motor.geo, A = p.clone(), B = p.clone(); if (men.some(m => { const q = m.march.position; A.set(q.x,q.y+1.6,q.z); B.set(x,y+1.4,z); return geo.cast(A,B,.03,false) >= A.distanceTo(B)-.5 })) continue
      motor.reset(p.clone().set(x,y+.15,z),lens.yaw); return r.toFixed(0)+' m off' } return 'no place' },+v.off)
  const c = await run(+v.secs)
  console.log(`beat ${at} ${b}\n  first: met ${a.met} s, nearer than 30 m ${a.near} s, men ${a.men}, least ${a.least.toFixed(0)} m\n  ${a.log.join(' | ')}\n  moved ${off}: met again ${c.met} s, nearer than 30 m ${c.near} s, least ${c.least.toFixed(0)} m\n  ${c.log.join(' | ')}`)
}
console.log('errors',errors.length,errors[0] ?? ''); await close()
