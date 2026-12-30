// Plays the soldier's chapters in a real browser, to see that they run from
// the first beat to the last, and takes a picture at each.
//
//   npx vite build --mode trial
//   node tools/soldier/play.mjs --chapter 5 [--from 3] [--to 7] [--shots out/shots/c5] [--secs 240]
//     [--fail all|7,12]
//     [--pick 1] [--dice 2] [--dull] [--loud] [--facts JSON] [--shoot 9 [--head]] [--fast 60] [--blow]
//
// The player is put down at each beat's place; the enemy is felled for him,
// some at a time; what is to be blown up is blown up. Into a house that is shut
// (story/locks.js) he goes by the key; `--blow`: by TNT, and as soon as anyone is
// held there, whatever the story asks, all of them down before it goes on. It proves that a
// chapter can be finished and shows it, and says nothing of how hard it is.
// In the list: how many seconds of play had gone by as each beat began; as he
// is so quick, a fight takes just the least it can. `--fast`: so many steps of
// the game besides at every turn, so that a chapter of a quarter of an hour is
// seen in two or three minutes.
// `open` serves other scripts: a page with `__m` = {game, soldier, ctx}.
import {mkdirSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {chromium} from 'playwright-core'
import {serve} from '../../scripts/serve.mjs'

export async function open(query, {w = 960, h = 540, build = 'trial', url = null, browser = null} = {}) {
  const server = url ? null : await serve(build,0,'127.0.0.1',{})
  const b = browser ?? await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
  const page = await (await b.newContext({viewport:{width:w,height:h}})).newPage(), errors = []
  page.on('pageerror',e => errors.push(e.stack?.slice(0,600) ?? String(e)))
  page.on('console',m => { if (m.type() === 'error') errors.push(m.text().slice(0,300)) })
  await page.goto((url ?? `http://127.0.0.1:${server.address().port}/`)+query)
  await page.waitForSelector('#dawn.ready,#dawn.error',{timeout:90000,state:'attached'})
  await page.waitForFunction(() => globalThis.__m?.soldier,null,{timeout:30000})
  await page.mouse.click(w/2,h/2)
  return {page,errors,ev:(f, x) => page.evaluate(f,x),wait:ms => page.waitForTimeout(ms),
    close:async () => { if (!browser) await b.close(); server?.close(); server?.closeAllConnections?.() }}
}

if (import.meta.main) {
  const {values:{chapter,from,to,shots,secs,pick,dice,dull,loud,facts,shoot,head,fast,fail,blow}} = parseArgs({options:{blow:{type:'boolean',default:false},chapter:{type:'string',default:'1'},from:{type:'string',default:'0'},to:{type:'string',default:'999'},shots:{type:'string'},secs:{type:'string',default:'240'},pick:{type:'string',default:'0'},dice:{type:'string'},dull:{type:'boolean',default:false},loud:{type:'boolean',default:false},facts:{type:'string'},shoot:{type:'string'},fail:{type:'string'},head:{type:'boolean',default:false},fast:{type:'string',default:'0'}}})
  const {page,errors,ev,wait,close} = await open(`?chapter=${chapter}&thu&quality=low`), until = Date.now()+secs*1000
  if (shots) mkdirSync(shots,{recursive:true})
  await wait(1500)
  // `--pick 1`: the other choice each time; `--dice 2`: that way of every group; `--dull`: riddles are got wrong; `--loud`: every bell rings; `--facts '{"family":"saved"}'`: what was settled before; `--shoot 9`: the player's own rounds hit whom he is to bring out (ward.js) from beat 9 on, `--head`: in the head.
  await ev(([pick,dice,dull,facts,loud,shoot,head,blow]) => { const {story} = __m.soldier; Object.assign(__m,{pick,dull,loud,shoot,head,blow}); if (dice !== undefined) for (const k in story.now.run.rolls) story.now.run.rolls[k] = Math.min(+dice,Math.max(...story.chapter.beats.filter(b => b.roll?.[0] === k).map(b => b.roll[1]))); if (facts) Object.assign(story.now.facts,JSON.parse(facts)) },[+pick,dice,dull,facts,loud,shoot === undefined ? null : +shoot,head,blow])
  const look = () => ev(() => { const s = __m.soldier, n = s.story.now, b = s.story.beat; return {at:n.at+(n.woke ? .5 : 0),t:n.time,limit:Math.round(n.limit),done:n.done,kind:b?.kind,goal:b?.goal ?? '',place:n.places[b?.place] ?? null,share:+n.share.toFixed(2),state:s.battle.state,men:s.foes.men.filter(m => m.on && !m.dead).length,health:Math.round(s.battle.health),me:s.motor.position.toArray().map(v => Math.round(v)),broken:Object.keys(n.broken).join(' '),keys:Object.keys(n.places).filter(k => /-key$/.test(k)).join(' ')} })
  // One turn of the helper: to the place, the enemy down, the lines through.
  const help = () => ev(() => {
    const s = __m.soldier, {story,battle,foes,motor} = s, {now,beat:b} = story
    battle.health = 100
    if (now.line) now.line.left = Math.min(now.line.left,.05)
    if (__m.fail && b?.fail && (__m.fail === 'all' || __m.fail.includes(now.at))) { if (now.clock > 3) { if (now.limit > 0) { now.limit = .01; if (now.riddle) now.riddle.wait = false } else if (b.kind === 'chase' && s.quarry?.now) s.quarry.now.lost = true }; return }
    const p = now.places[b?.place]
    const {locks} = s, go = (x,y,z) => { s.drive.on && s.drive.leave?.(); motor.reset(motor.position.clone().set(x,y+.15,z),s.lens.yaw) }, before = (d,far) => go(d.x-Math.sin(d.yaw)*d.n*far,d.y,d.z-Math.cos(d.yaw)*d.n*far)
    const fell = m => { if (!m) return; const prey = {man:m,damage:999,at:m.march.position.clone().setY(m.march.position.y+1.2),part:'body'}; battle.hit(prey,foes.wound(prey,motor.position.clone().set(0,0,-1))) }
    const l = __m.blow ? locks?.all.find(l => !l.off && !now.broken[l.id+'-clear']) : null, room = l?.rooms && s.scene.rooms.rooms.find(r => l.rooms.includes(r.id) && !now.broken[r.id])
    if (l) {
      const d = l.doors.find(d => !d.back) ?? l.doors[0], in_ = l.place && now.places[l.place]
      l.turns = (l.turns ?? 0)+1
      if (!l.doors.some(d => d.state)) { before(d,9); if (l.turns > 3) s.wrecks.burst(motor.position.clone().set(d.x,d.y+.4,d.z-.2),1.8,0) }
      else if (room) go(room.at.x,d.y,room.at.z)
      else if (in_) go(in_.x,in_.y,in_.z)
      return fell(foes.men.find(m => m.on && !m.dead && !m.safe && (!m.home?.lends || l.rooms?.some(id => m.home.id === 'room-'+id))))
    }
    // He is put down in there, by whichever door is nearest, maybe one on a closed yard: all are opened, or no one could come after him.
    if (now.woke) for (const l of locks?.all ?? []) if (l.place === story.chapter.beats[now.at].place && l.doors.some(d => !d.state)) locks.turn(2)
    const to = locks?.toward(now,b), rooms = b?.kind === 'break' && locks?.all.some(l => l.rooms?.includes([b.what].flat()[0]))
    if (to) {
      const d = locks.all.flatMap(l => l.doors).reduce((a,d) => !a || Math.hypot(d.x-to.x,d.z-to.z) < Math.hypot(a.x-to.x,a.z-to.z) ? d : a,null)
      if (to.key) go(to.x,to.y,to.z)
      else if (to.who || !to.shut && !d.state) { before(d,9); if (now.clock > 2) fell(foes.men.filter(m => m.on && !m.dead && m.role === 'captain' && m.home).sort((a,b) => a.away-b.away)[0]) }
      else before(d,d.state ? -1.6 : .9)
      return
    }
    if (rooms) { const q = s.scene.rooms.toward(now,b); if (q) go(q.x,q.y,q.z) }
    if (__m.loud && b?.quiet) { if (now.clock > 3) now.broken[b.quiet] = 1 }
    // Right where a guard is to stand he would keep him from coming.
    else if (p && b?.kind === 'clear' && !b.indoors && now.clock > 6 && now.clock%8 > 4) motor.reset(motor.position.clone().set(p.x+4,p.y+.15,p.z+4),s.lens.yaw)
    else if (b?.kind === 'wipe') { const s_ = b.spots.find(o => !now.broken[o.id]); if (s_) go(s_.on[0],s_.on[2],s_.on[1]) }
    // At the door whose turn it is, till they are by; to the next once they are some way from it.
    else if (b?.kind === 'hide') { const s_ = b.spots.find(o => !now.broken[o.id]); if (s_ && (now.door || !foes.men.some(m => m.on && !m.dead && Math.hypot(m.march.position.x-s_.on[0],m.march.position.z-s_.on[1]) < 24))) go(s_.on[0],s_.on[2],s_.on[1]) }
    else if (p && !(b.kind === 'break')) { if (Math.hypot(motor.position.x-p.x,motor.position.z-p.z) > 2.2 || Math.abs(motor.position.y-p.y) > 5) { s.drive.on && s.drive.leave?.(); motor.reset(motor.position.clone().set(p.x,p.y+.15,p.z),s.lens.yaw) } }
    else if (p && Math.hypot(motor.position.x-p.x,motor.position.z-p.z) > 26) motor.reset(motor.position.clone().set(p.x+9,p.y+.15,p.z+9),s.lens.yaw)
    if (b?.kind === 'post') { const all = s.camps.list.filter(c => [b.post].flat().includes(c.id)), c = all.find(c => c.owner === 'foe') ?? all[0]; if (Math.hypot(motor.position.x-c.x,motor.position.z-c.z) > 30) motor.reset(motor.position.clone().set(c.x,motor.position.y+.2,c.z),s.lens.yaw); if (now.clock > 4) Object.assign(c,{owner:'mine',men:0,guards:0,teams:0,team:-1,few:0,share:1,alert:false,bare:true}) }
    if (b?.kind === 'break' && !rooms && now.clock > 3) for (const id of [b.what].flat()) now.broken[id] = 1
    if (b?.kind === 'solve' && now.clock > 2) { if (__m.dull) now.riddle.misses = 3; else story.act(0,story.hint(0)) }
    // Of two at once, on to the other once the first is done.
    if (b?.twin && now.riddle?.done && now.places[b.twin.place]) { const q = now.places[b.twin.place]; motor.reset(motor.position.clone().set(q.x,q.y+.15,q.z),s.lens.yaw) }
    // Hard by whoever runs, and the rest is his own way; a boat is run into,
    // full tilt from astern (left to close once he is on his way), and what floats up from her is gone to.
    if (b?.kind === 'chase' && b.quarry.who === 'boat') {
      const {boats} = s.drive, own = boats.boat, q = s.quarry.now, foe = boats.fleet.find(o => o.foe)
      if (!own) { const o = boats.fleet.find(o => !o.foe && o.kind === 'boat' && o.sunk < 0 && o.fire < 0 && o.seats.every(v => v === null)); if (boats.near) s.drive.toggle(); else motor.reset(motor.position.clone().set(o.x,-21.9,o.z),s.lens.yaw) }
      else if (q?.sunk >= 0) { if (s.quarry.at) Object.assign(own,{x:s.quarry.at.x+3,z:s.quarry.at.z,vx:0,vz:0}) }
      else if (q && now.clock > 5 && !(Math.hypot(own.x-foe.x,own.z-foe.z) < 15 && own.f > foe.f+5)) { const {x,z,yaw} = foe, dx = Math.sin(yaw), dz = Math.cos(yaw); Object.assign(own,{x:x-dx*13,z:z-dz*13,yaw,spin:0,vx:dx*(foe.f+16),vz:dz*(foe.f+16)}) }
    }
    else if (b?.kind === 'chase' && s.quarry?.at) { const {x,y,z} = s.quarry.at; motor.reset(motor.position.clone().set(x+.9,y+.15,z),s.lens.yaw) }
    if (b?.kind === 'choose') story.vote(0,(b.options[__m.pick] ?? b.options[0]).id)
    const w = s.ward?.at
    if (w && typeof __m.shoot === 'number' && now.at >= __m.shoot && now.clock > 1.5 && s.ward.stage !== 'down') { const y = w.y+(__m.head ? s.ward.tall-.1 : s.ward.tall*.5), v = motor.position.clone(); s.marks.shot(v.clone().set(w.x-3,y,w.z),v.clone().set(w.x+2,y,w.z)) }
    if (b?.kind === 'boss' && now.clock > 3) s.scene?.boss && (s.scene.boss.share = 1)
    // Those in the rooms of a house (story/quarters.js) once he is to go there.
    // Those who go by the doors are to be hidden from, unless he is `--loud`.
    if (now.clock > 2 && (!b?.visit?.legs || __m.loud || now.hunted)) fell(foes.men.find(m => m.on && !m.dead && !m.safe && (!m.home?.lends || rooms && b.what.some(id => m.home.id === 'room-'+id))))
  })
  // `--fail`: the time of these tasks, or of all that have a clock, runs out, and who is chased gets away.
  if (fail) await ev(f => { __m.fail = f === 'all' ? 'all' : f.split(',').map(Number) },fail)
  if (+from > 0) await ev(k => { const {story,motor} = __m.soldier; story.now.save = {at:k,spot:{position:motor.position.toArray(),yaw:0}}; story.back(1,false) },+from)
  let last = -9, since = Date.now(), end = null, seen = ''
  while (Date.now() < until) {
    const n = await look(), sign = [n.at,n.share,n.state,n.men].join()
    if (sign !== seen) { seen = sign; since = Date.now() }
    if (n.done || n.at > +to) { end = n.done ? 'chapter done' : 'reached beat '+n.at; break }
    if (n.at !== last) {
      console.log(String(n.at).padStart(4),String(Math.round(n.t)).padStart(5)+' s',n.limit ? 'limit '+n.limit : '',n.kind,'·',n.goal,n.place ? `(${n.place.x.toFixed(0)}, ${n.place.y.toFixed(1)}, ${n.place.z.toFixed(0)})` : '')
      last = n.at
      await help(); await wait(900)
      if (shots) await page.screenshot({path:`${shots}/${String(n.at).padStart(2,'0')}.jpg`,type:'jpeg',quality:70})
    } else if (Date.now()-since > 30000) { end = 'STUCK at beat '+n.at+' '+JSON.stringify(n)+' '+await ev(() => JSON.stringify(__m.soldier.foes.men.filter(m => m.on && !m.dead).map(m => [...['x','y','z'].map(k => +m.march.position[k].toFixed(1)),m.halt,+m.wait.toFixed(1),m.way,m.calm]))); break }
    await help()
    if (+fast) await ev(async n => { const {game} = __m; for (let k = 0; k < n; k++) { game.step({x:0,y:0},{dx:0,dy:0}); if (k%20 === 19) await new Promise(f => setTimeout(f)) } },+fast)
    else await wait(180)
  }
  if (shots) { await wait(1800); await page.screenshot({path:shots+'/end.jpg',type:'jpeg',quality:70}) }
  console.log(end ?? 'OUT OF TIME at beat '+last,'· page errors:',errors.length)
  for (const e of [...new Set(errors)].slice(0,6)) console.log('  ',e)
  await close()
  process.exit(/^(chapter|reached)/.test(end ?? '') && !errors.length ? 0 : 1)
}
