// The fight: hired guns who set out in squads from the enemy's posts
// (camps.js) till the last post is taken, the soldier's health, first-aid
// bags and the score. With a story (story/), men come only when it calls.
import {Vector3} from 'three'
import {LULL,TEAM,besides,forSquad,nextOf,teamOf} from './growth.js'
import {most,room} from './few.js'
import {trial} from './trial.js'
import {createCrew} from '../squad/crew.js'
import {NEWS,partly} from './tasks.js'
import {CLOSE,FROM,LEAST,MOST,WARN} from './hunt.js'
import {dealt,thick} from './roles.js'
import {seeded} from './story/director.js'
import {strength} from '../squad/crew.js'

export const HEALTH = 100
// With others about, one who is shot down can be got back on his feet for so
// many seconds, with so much health; later he comes back by himself, with a
// little more: so long after his fall (awayFor), or as soon as the fight about
// has been over for BACK seconds.
export const BLEED = 30, RISEN = 45, BACK = 4, SPARE = 60
// The n-th time in one task: a quarter of a minute longer each time, so that
// it is no way through; at the start of the next all is forgotten.
export const awayFor = n => Math.min(90,45+15*(n-1))
// So many bodies there are for them (foes.js, MOST).
const BODIES = 8
// While one after another comes, the word of a new direction at most so often,
// in seconds; and how long a team with none left on its feet waits for a place.
const AGAIN = 12, STALL = 12
// After so many tries they set out though no way leads to him.
const LOST = 110
const START = 5, TAKEN = 500, KEY = 'swing-soldier-best'

// What the n-th wave of the war for the posts is: always one team, the next
// only once it is down; more of them shoot at a time, and better.
export const waveOf = n => ({waves:1,team:TEAM,shields:n >= 4 ? 1 : 0,shooters:Math.min(TEAM,2+Math.ceil(n/3)),skill:Math.min(1.8,.76+.06*n)})
// Nothing heals by itself: what he binds his wounds with has to be found.
// Whether a man shot down leaves some: seldom, a little oftener the worse
// off the player is; but one hurt who has none left (`carried`) finds some on
// the third man at the latest. What it is: mostly a bandage.
export const aidOf = (health, luck) => luck < (health < 35 ? .3 : .12) ? 'medkit' : 'bandage'
// `share`: how much of all there is is his (growth.js).
export const drops = (health, since, luck, carried = 0, share = 1) => !carried && health < 70 && since >= 3 || luck < (health < 35 ? .28 : health < 70 ? .16 : .06)*share

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
const keep = best => { try { localStorage.setItem(KEY,JSON.stringify(best)) } catch { /* private window */ } }

export function createBattle({ctx, motor, lens, foes, ground, kits, player, say, story = false, camps = null, crew = createCrew({motor,player,ground})}) {
  const best = {wave:0,score:0,...read()}
  // `tough`: how many hundredths of his health make one of `health`; `part` of
  // `parts`: which of its waves a fight of the story's is at.
  // `more`: so many seconds further teams may still set out, in a fight that is
  // to last a while; `extra`: how many of them have.
  const battle = {health:HEALTH,more:0,extra:0,tough:trial.tough,shots:3,part:0,parts:0,gap:0,wave:0,left:0,score:0,kills:0,heads:0,state:'calm',clock:0,tick:0,kill:false,hurt:0,arcs:[],best,record:false,
    news:null,camp:null,inside:null,camps,round:1,time:0,get down() { return player.down },last:{way:new Vector3()},step,struck,hit,reset,call,heard,
    // Playing together (squad/): `bleed`, seconds he can still be helped up;
    // `out`, past that, and back by himself in `due` seconds of `long`, the
    // `falls`-th time of this task; `told`, by which the others hear of what is for all.
    // `raid`: a team on its way: where from, how many, in how many seconds.
    // `guns`: how many fire at a time, where the story has men of its own.
    raid:null,guns:null,marks,crew,bleed:0,out:false,due:0,long:1,falls:0,following:false,told:null,ease,enough,gain,felled,rise,follow,pack,lose,prowl:null,
    // How far a fight has come: waves down for good, and all of it, 0 to 1.
    get beaten() { return battle.state === 'calm' ? battle.parts : battle.part-(battle.state === 'gap' ? 0 : 1) },
    // No place at all has been found yet for those who are due, and none of them is there.
    get stranded() { return battle.state === 'fight' && coming > 0 && battle.left <= coming && !battle.raid && !late && tries >= 55 },
    get share() { return battle.parts ? Math.min(1,(battle.beaten+(battle.state === 'fight' ? 1-battle.left/wave.team : 0))/battle.parts) : 1 }}
  let age = 0, side = null, moved = 0, late = null, coming = 0, since = 0, wave = waveOf(1), tries = 0, wait = 0, fails = 0, awake = false, source = null, first = null
  // Once the first of a team are there the rest come one by one (flow).
  let landed = false, pause = 0, full = false, stall = 0, spoken = 0
  const at = new Vector3()
  // What is for all of them: `news`, `cue` a sound.
  function gain({news = null, cue = null}) {
    if (cue) say(cue)
    if (news) battle.news = {...news}
  }
  const share = all => { gain(all); battle.told?.(all) }
  const words = (head,line = '',time = 2.4) => ({head,line,time})

  // Having fallen he keeps the posts he took, for a share of the score;
  // with every post taken a harder round begins.
  function reset({fell = false, won = false} = {}) {
    const kept = camps && !story ? {score:Math.round(battle.score*(fell ? .8 : 1)),kills:battle.kills,heads:battle.heads,time:won ? 0 : battle.time,
      wave:won ? 0 : Math.max(0,battle.wave-(battle.state === 'fight' ? 1 : 0)),round:battle.round+(won ? 1 : 0)} : null
    Object.assign(battle,{health:HEALTH,more:0,extra:0,wave:0,left:0,score:0,kills:0,heads:0,state:'calm',clock:0,tick:0,kill:false,hurt:0,record:false,news:null,again:false,part:0,parts:0,gap:0,bleed:0,out:false,due:0,falls:0})
    battle.arcs.length = 0
    gone(false)
    player.down = awake = false
    coming = since = tries = wait = fails = moved = 0
    battle.raid = late = null
    landed = false
    stall = 0
    foes.clear()
    kits.clear()
    ground.reset()
    source = battle.camp = battle.inside = null
    if (kept) Object.assign(battle,kept)
    if (battle.following) return
    if (won) camps.reset(battle.round)
    else camps?.regroup()
  }
  // The story's: a fight of so many waves, `done` of them already won.
  // `from`: the post they set out from, if any (its id). `force.least`: till it
  // has gone on for so many seconds another team comes as soon as the last is
  // all but down, a few men, from another side, with no pause between.
  // `force.early`: so many seconds more from the word that a team comes to the
  // team itself, their calls being overheard.
  function call(force, from = null, done = 0) {
    wave = {team:TEAM,...force}
    source = from && camps?.list.find(c => c.id === from && c.owner === 'foe') || null
    battle.parts = wave.waves
    battle.part = Math.min(done,wave.waves-1)
    const before = foes.hunters ?? 0
    age = battle.extra = 0
    side = null
    battle.more = soon()
    muster(before)
  }
  const soon = () => wave.least ? Math.max(0,wave.least-WARN-age) : 0
  // The next of them: some three in four of the usual team, the same whenever
  // it is fought, and never more about at once than there are bodies for.
  const thin = () => battle.more > 0 && battle.part >= battle.parts && !coming && battle.left <= Math.max(1,wave.team >> 2)
  function swell() {
    const team = teamOf(crew.list.length), dice = seeded((wave.seed ?? 0)+7919*++battle.extra)
    battle.left = Math.max(0,battle.left)
    coming = Math.min(Math.round(team*(.7+.3*dice())),BODIES-battle.left)
    battle.left += coming
    kinds = dealt(wave.roles,coming,0,drawn,dice)
    if (kinds.length) drawn = [...kinds]
    lead(); arm()
    plates = tries = moved = wait = 0
    battle.raid = late = null
    landed = false
    bind()
  }
  // Someone badly hurt with nothing to bind it finds a bag near by.
  function bind() {
    if (battle.health < 60 && !kits.carried && !kits.list.length) for (let k = 0; k < 24; k++) {
      const turn = Math.random()*6.283, r = 5+Math.random()*6, x = motor.position.x+Math.cos(turn)*r, z = motor.position.z+Math.sin(turn)*r
      if (!ground.open(Math.floor(x),Math.floor(z))) continue
      kits.add(at.set(x,ground.height(x,z),z),'medkit')
      break
    }
  }
  // Whether a place lies where the last team came from, as he sees it.
  const same = spot => { const {x,z} = motor.position; return !!side && Math.cos(Math.atan2(spot.x-x,spot.z-z)-Math.atan2(side.x-x,side.z-z)) > .5 }
  // They have been left behind: no more come, and those about are nobody's to
  // count till the next fight, which takes them in.
  function ease() {
    if (battle.state !== 'fight' && battle.state !== 'gap') return
    battle.state = 'calm'
    battle.left = coming = battle.more = 0
    battle.raid = late = null
  }
  // What they came for is done: nobody sets out any more. Those who are there,
  // and those already said to come, are the last; one left behind stays there.
  function enough() {
    if (battle.state !== 'fight' && battle.state !== 'gap') return
    wave.last = true
    wave.least = battle.more = 0
    if (battle.state === 'gap') { if (!battle.raid) return ease(); battle.parts = battle.part+1; return share({cue:'goal'}) }
    battle.parts = battle.part
    if (!battle.raid && !late && !landed) { battle.left = Math.max(0,battle.left-coming); coming = 0 }
    if (battle.left > 0) share({cue:'goal'})
  }
  // How many more of this wave have a shield: the first few of them.
  let plates = 0
  // What kinds are among those yet to come (roles.js), and how it was last.
  // With a `seed` a wave is of the same kinds whenever it comes.
  let kinds = [], drawn = null
  const deal = () => { if ((kinds = wave.seed === undefined ? dealt(wave.roles,coming,wave.shields,drawn) : dealt(wave.roles,coming,wave.shields,null,seeded(wave.seed+battle.part))).length) drawn = [...kinds]; lead(); arm() }
  // Who leads them is among the first, and who gets them back on their feet.
  const lead = () => { for (const kind of ['medic','captain']) { const k = kinds.indexOf(kind); if (k > 0) kinds.unshift(...kinds.splice(k,1)) } }
  // And one of them in thick armour, against a squad (growth.js).
  const arm = () => { kinds = thick(kinds,coming,battle.duel ? 1 : strength(crew),wave.shields) }
  const places = () => room(foes,strength(crew))
  // How many of them come together, and what is said of the rest.
  const firsts = n => Math.max(1,Math.min(n,most(foes,strength(crew))))
  const strong = n => { const k = firsts(n); return k < n ? k+' lính, '+(n-k)+' tên nữa theo sau' : n+' lính' }
  /* The word that men come, and from where, and then the men: whether they
     are there now. Till then the place is only shown (marks below); if the
     player comes to see it, or goes far off, they come another way. */
  function told(dt) {
    const {raid} = battle
    if (!raid) {
      if ((wait -= dt) > 0 || !ground.ready) return null
      wait = .12
      // A far place out of sight; then a nearer one; then, out on a quay where
      // all lies open, one in sight but far off; at long last any.
      const far = ++tries < 30, bare = tries >= 55, lost = tries >= LOST
      // And with no way to him at all, on a street some way off: he will meet them there.
      const spot = foes.gate(ctx.camera,!bare || lost && tries < LOST+30,far ? FROM[0] : bare && tries < 85 || lost ? 46 : CLOSE,far || lost ? FROM[1] : 62,lost)
      if (!spot || battle.extra && tries < 24 && same(spot)) return null
      side = {x:spot.x,z:spot.z}
      const all = Math.max(1,battle.state === 'gap' ? wave.team : coming)
      battle.raid = {...spot,bare,n:firsts(all),left:Math.max(moved ? WARN/2 : WARN,battle.state === 'gap' ? battle.gap : 0)+(moved ? 0 : wave.early ?? 0)}
      share({cue:'wave',news:{...words(wave.early ? 'Nghe được sóng: địch sắp tới' : 'Địch sắp tới',strong(all)+' · tìm chỗ nấp',3.4),from:{x:spot.x,z:spot.z}}})
      return null
    }
    if ((raid.left = Math.max(0,raid.left-dt)) > 0 || battle.state !== 'fight') return null
    // Others have him still: these hold back, but not for ever.
    if (places() < 1 && (stall += dt) < STALL) return null
    stall = 0
    battle.raid = null
    if (raid.ground && !raid.bare && foes.fits && moved < 2 && !foes.fits(raid,ctx.camera,LEAST-6*moved,MOST)) { moved++; tries = 0; return null }
    moved = tries = 0
    return raid
  }
  /* The rest of a team: as one falls the next is on his way, by himself, from
     out of sight and from another side than the last. He is on the map at once
     for a moment; the word that they come from elsewhere now is not said for
     each of them. */
  function flow(dt) {
    spoken += dt
    // Where those who have him are none of this fight's, they may not fall.
    if (places() < 1 && (battle.left > coming || (stall += dt) < STALL)) { full = true; return }
    if (full) { full = false; pause = nextOf(strength(crew)); tries = wait = 0 }
    if ((pause -= dt) > 0 || !ground.ready || (wait -= dt) > 0) return
    wait = .12
    // Houses full of guards may have all the bodies there are: a try counts only with one free.
    if (foes.free?.() === false) return
    const far = ++tries > 60, lost = tries > 130+LOST, spot = foes.gate(ctx.camera,tries < 130,far ? FROM[0] : CLOSE,far ? FROM[1] : 62,lost)
    if (!spot || tries < 24 && same(spot)) return
    const man = land(spot.x,spot.z)
    if (!man) return
    if (spoken > AGAIN && !same(spot)) { spoken = 0; share({news:{...words('Thêm lính','',2),from:{x:spot.x,z:spot.z}}}) }
    side = {x:spot.x,z:spot.z}
    tries = stall = 0
    // Was his the last place, the next waits for one to fall, be it this very moment.
    full = places() < 1
    pause = .8+.8*Math.random()
  }
  // The first of them at one place, one side; who finds no room there yet
  // comes out a moment later.
  function gather(dt) {
    const spot = late ?? told(dt)
    if (!spot) return
    if (late) wait -= dt
    if (!late) { late = {...spot,n:0,t:8,first:null,most:firsts(Math.min(coming,Math.max(1,places())))}; wait = 0 }
    late.t -= dt
    if (wait <= 0) {
      wait = .35
      for (let n = 0; n < 4 && coming > 0 && late.n < late.most; n++) {
        const turn = Math.random()*6.283, r = late.first ? 3.5+Math.random()*3.5 : 0, near = (spot.ground ?? ground).settle(spot.x+Math.cos(turn)*r,spot.z+Math.sin(turn)*r)
        // Nor out where he would be seen to come from nowhere, if it can be helped.
        if (near && late.first && !late.bare && late.t > 5 && foes.fits && !foes.fits({x:near[0]+.5,z:near[1]+.5,ground:spot.ground ?? ground},ctx.camera,0,1e4)) continue
        const free = near && foes.men.every(m => !m.on || m.dead || Math.hypot(m.march.position.x-near[0]-.5,m.march.position.z-near[1]-.5) > 3.4)
        const one = free && land(near[0]+.5,near[1]+.5)
        if (!one) continue
        const {man,role} = one
        const k = ++late.n
        if (late.first) { man.bearing = late.first.bearing+(k%2 ? -.25 : .25); if (!role && !late.first.role) man.range = late.first.range+(k%2 ? 2 : -2) } else late.first = man
      }
    }
    if (late.n >= late.most || late.t <= 0) { landed = late.n > 0; late = null; wait = .5; pause = spoken = 0; full = false }
  }
  // One more of them stands there: of the kind whose turn it is.
  function land(x, z) {
    const role = kinds[0] ?? null, plate = plates > 0 && !role, man = foes.enlist({x,z},wave.skill,{fresh:5,plate,...role && {role}})
    if (!man) return null
    kinds.shift()
    if (plate) plates--
    coming--
    return {man,role}
  }
  // For the maps: where those who are on their way come from.
  function marks() { const r = battle.raid; return r ? [{kind:'raid',x:r.x,z:r.z,n:r.n,left:Math.ceil(r.left)}] : [] }
  // `about`: those still after him from what came before; no more in all than
  // there are bodies for.
  function muster(about = 0) {
    battle.part++
    plates = wave.shields ?? 0
    coming = about ? Math.max(1,Math.min(wave.team,BODIES-about)) : wave.team
    battle.left = coming+about
    deal()
    battle.state = 'fight'
    battle.gap = wait = tries = fails = stall = 0
    late = null
    landed = false
    share({cue:'wave'})
  }
  function next() {
    // Men come from the post nearest the player; one with none left to
    // send has only its guards, and waits to be taken.
    source = camps.nearest()
    if (!source) return
    if (source.men < 1) { battle.state = 'quiet'; return }
    wave = waveOf(++battle.wave+4*(battle.round-1))
    wave.team = teamOf(crew.list.length)
    coming = battle.left = Math.min(wave.team,source.men)
    deal()
    battle.state = 'fight'
    landed = false
    wait = fails = 0
    share({cue:'wave',news:words('Đợt '+battle.wave,coming+' lính đang rời '+source.name)})
  }
  // A round in the player: `man` fired it.
  function struck(damage, man) {
    if (player.down) return
    battle.health = Math.max(0,battle.health-damage/battle.tough)
    battle.hurt = 1
    battle.last.way.subVectors(motor.position,man.march.position).setY(0).normalize()
    battle.arcs = battle.arcs.filter(a => a.man !== man)
    battle.arcs.push({man,at:man.march.position.clone(),t:0})
    say('hurt')
    lens.kick(.006,(Math.random()-.5)*.012)
    if (battle.health > 0) return
    player.down = lens.fallen = true
    // With someone left to help him he is only down.
    if (crew.list.length > 1) { battle.bleed = BLEED; gone(false); calm = 0; return }
    lose()
  }
  // All are down; or the story's time is up.
  function lose() {
    battle.state = 'lost'
    battle.clock = 0
    if (story) return
    record()
  }
  // Past help, or not: the others hear of it, and this machine's own crew.
  const gone = v => { battle.out = v; if (crew.self) crew.self.out = v }
  // Back on his feet, helped up or come back by himself.
  let calm = 0
  function rise(health = RISEN) {
    if (!player.down || battle.state === 'lost') return
    player.down = lens.fallen = false
    gone(false)
    battle.bleed = battle.due = 0
    battle.health = health
    say('heal')
  }
  // Down, with the others still in the fight. Whether he is to come back: with
  // nobody by to help him he does so by himself, whatever goes on, but the
  // longer after the oftener he falls; and soon, once there is peace.
  function fallen(dt) {
    if (battle.bleed > 0 && !crew.list.some(c => !c.me && c.help === crew.self.id) && (battle.bleed = Math.max(0,battle.bleed-dt)) <= 0) { gone(true); battle.due = battle.long = awayFor(++battle.falls)-BLEED }
    if (!battle.out) return
    calm = battle.state !== 'fight' && !camps?.engaged && !battle.indoors && !battle.duel ? calm+dt : 0
    battle.due = Math.max(0,Math.min(battle.due-dt,calm > 0 ? BACK-calm : Infinity))
    if (battle.due <= 0 && crew.list.some(c => !c.me && !c.down && !c.away)) { calm = 0; rise(SPARE); battle.back?.() }
  }
  // Whether all are down, or as good as gone.
  const over = () => crew.list.length > 1 && crew.list.some(c => c.down) && crew.list.every(c => c.down || c.away)
    && (crew.list.every(c => c.down) || crew.list.some(c => c.out))
  function taken(c) {
    if (story) {
      if (source === c) { battle.left -= coming; coming = 0 }
      return share({cue:'rest',news:words('Đã chiếm '+c.name,'Lục thùng đồ trong căn cứ trước khi đi',3)})
    }
    battle.score += TAKEN
    first ??= ctx.summit
    // A harder round starts where the first did, away from every post.
    ctx.summit = camps.active().length ? camps.start(c) : first
    // Those of this wave who had yet to leave it never will.
    if (source === c) { battle.left -= coming; coming = 0 }
    share({cue:'rest',news:camps.active().length ? words('Đã chiếm '+c.name,'Tăng máu tối đa và cỡ băng đạn',3.4) : null})
    if (camps.active().length) return
    battle.state = 'won'
    battle.clock = 0
    battle.left = coming = 0
    record()
  }
  function record() {
    // Nothing won on trial is kept.
    if (trial.on) return
    battle.record = battle.score > 0 && battle.score > best.score
    best.score = Math.max(best.score,battle.score)
    best.wave = Math.max(best.wave,battle.wave)
    keep(best)
  }
  // Told by the posts of what happens at them.
  function heard(name, c, more) {
    const todo = () => c.guards ? camps.ask(c)+' · còn '+c.guards+' lính' : camps.ask(c)
    if (name === 'chief') return share({cue:'goal',news:words('Chỉ huy đã gục','Nhặt thẻ hắn đánh rơi · có súng hiếm gần bạn',3.4)})
    if (name === 'step') return share({cue:'goal',news:words(NEWS[more],todo(),3)})
    if (name === 'part') return share({news:words(partly(more,c),todo(),2.2)})
    if (name === 'armed') return share({cue:'wave',news:words('Đã gài thuốc nổ',camps.ask(c),3)})
    if (name === 'lapse') return share({cue:'wave',news:words('Hết giờ! Máy đã bật lại','Phải cắt cả bốn máy trong một lượt',3.4)})
    if (name === 'rush') return share({news:words('Địch phản công!','',2.4)})
    if (name === 'taken') return taken(c)
    if (name === 'team') return share({cue:'rest',news:words('Đã hạ một cụm lính','Còn '+c.teams+' cụm',3)})
    if (name === 'bare') share({cue:'goal',news:words('Hết lính canh',camps.ask(c),3)})
    else share({news:words(c.name+' đã phát hiện bạn','',1.8)})
  }
  // A round of the player's in a man, or of a teammate's, not `mine`.
  function hit(prey, dead, mine = true) {
    if (mine) {
      battle.tick = 1
      battle.kill = dead
      say(dead ? 'kill' : 'tick')
    }
    if (!dead) return
    if (prey.man.home) (prey.man.home.killed ?? camps.killed)(prey.man)
    else battle.left--
    felled(prey,mine)
  }
  // Every machine finds its own player something on him.
  function felled({man, part}, mine) {
    const head = part === 'head', p = man.march.position
    if (mine) { battle.kills++; if (head) battle.heads++ }
    if (mine && battle.following) { battle.tick = 1; battle.kill = true; say('kill') }
    battle.score += head ? 150 : 100
    since++
    // What falls into the river is gone.
    if (man.aboard) return
    battle.fallen?.(man)
    if (drops(battle.health,since,Math.random(),kits.carried,forSquad('share',strength(crew)))) { kits.add(at.copy(p).setY(man.high ? -19.2+(man.home?.base ?? 0) : man.floor),aidOf(battle.health,Math.random())); since = 0 }
  }
  /* What the men of roles.js are about. One got back on his feet counts again,
     and is to be put down again; a ring near him each hears of by himself. */
  foes.news = (what, man) => {
    if (what === 'nade') { battle.news = words('Lựu đạn!','Chạy ra khỏi vòng đỏ',1.8); return }
    if (what === 'risen') {
      if (battle.state === 'fight') battle.left++
      return share({news:words('Lính cứu thương vừa cứu một tên','Hạ tên mũ trắng trước',2.6)})
    }
    share({cue:'goal',news:words('Toán trưởng đã gục','Cả toán hoảng loạn, xông lên!',2.6)})
  }
  // How the fight stands, for the others.
  const TOLD = ['state','part','parts','gap','more','extra','left','wave','score','clock','round','time']
  function pack() { return [...TOLD.map(k => typeof battle[k] === 'number' ? Math.round(battle[k]*100)/100 : battle[k]),wave.team,battle.raid && ['x','z','n','left'].map(k => Math.round(battle.raid[k]*10)/10)] }
  function follow(list) {
    const was = battle.state
    TOLD.forEach((k,n) => { if (k !== 'clock' || battle.state !== 'lost' && battle.state !== 'won' || was !== battle.state) battle[k] = list[n] })
    wave.team = list[TOLD.length]
    const raid = list[TOLD.length+1]
    battle.raid = raid ? {x:raid[0],z:raid[1],n:raid[2],left:raid[3]} : null
  }
  // Those of a patrol (patrol.js) or a watch (story/stealth.js) who have him.
  const hounds = () => !!battle.prowl?.engaged || !!battle.guards?.engaged
  function posted(dt) {
    if (battle.state !== 'won' && battle.state !== 'lost') battle.time += dt
    camps.busy = battle.state === 'fight' || battle.state === 'gap' || !!battle.duel || !!battle.indoors || hounds()
    battle.inside = camps.step(dt,player.down)
    battle.camp = camps.nearest()
    // One has been taken, or another is nearer now.
    if (battle.state === 'quiet' && battle.camp?.men > 0) { battle.state = 'rest'; battle.clock = START }
  }
  function step(t, dt, input) {
    battle.tick = Math.max(0,battle.tick-dt*(battle.kill ? 2.6 : 4.5))
    battle.hurt = Math.max(0,battle.hurt-dt*1.8)
    for (const a of battle.arcs) a.t += dt
    if (battle.arcs.length && battle.arcs[0].t > 1.6) battle.arcs.shift()
    ground.step(motor.position)
    // Nothing starts till the player does something.
    if (!story && !awake && (input.x || input.y || input.trigger || input.sights)) { awake = true; battle.clock = START }
    if (camps) posted(dt)
    if (player.down && battle.state !== 'lost') fallen(dt)
    if (!battle.following && battle.state !== 'lost' && battle.state !== 'won' && over()) lose()
    if (battle.following) { if (battle.state === 'lost' || battle.state === 'won') battle.clock += dt; if (battle.state === 'gap') battle.gap = Math.max(0,battle.gap-dt) }
    else if (awake && battle.state === 'calm' || battle.state === 'rest') {
      battle.clock -= dt
      if (battle.clock <= 0 && ground.ready && !camps?.engaged && !battle.prowl?.engaged) next()
    }
    if (!battle.following && (battle.state === 'fight' || battle.state === 'gap')) { age += dt; battle.more = soon() }
    if (!battle.following && battle.state === 'gap' && (battle.gap = Math.max(0,battle.gap-dt)) <= 0 && !camps?.engaged && !hounds()) muster()
    // The next team's way is told while they still draw breath.
    if (!battle.following && battle.state === 'gap' && !source && battle.gap <= WARN && !hounds()) told(dt)
    if (battle.following) { if (battle.raid) battle.raid.left = Math.max(0,battle.raid.left-dt) } else if (battle.state === 'fight') {
      if (thin()) swell()
      const back = foes.strayed()
      if (back) { const gone = foes.astray?.() ?? []; if (wave.last) battle.left -= back; else { coming += back; kinds.push(...gone) } }
      // A patrol or a watch has him: they wait till it is done with.
      const hounded = hounds() && !foes.hunters
      if (coming > 0 && source && fails < 20) wait = hounded ? Math.max(wait,.6) : wait-dt
      // Together: from their post; or, where no way leads from it, and in
      // the story's other fights, from out of sight.
      if (coming > 0 && wait <= 0 && source && fails < 20) {
        if (camps.send(source,coming,wave.skill,story ? 110 : undefined,wave.shields ?? 0,kinds)) {
          const from = camps.latest?.()
          if (from) share({news:{...words(source.name+' cho quân ra',coming+' lính · tìm chỗ nấp',3.4),from}})
          source.men = Math.max(0,source.men-coming); coming = 0; kinds = []
        } else { fails++; wait = .5 }
      } else if (coming > 0 && !hounded && !(source && fails < 20)) {
        if (landed) flow(dt); else gather(dt)
      } else late = null
      if (battle.left <= 0) {
        battle.raid = late = null
        tries = moved = wait = 0
        if (story && battle.part < battle.parts) {
          battle.state = 'gap'
          battle.gap = LULL
          share({cue:'rest',news:words('Tiếp viện tới sau '+LULL+' giây','Đã xong đợt '+battle.part+(battle.more > 0 ? '' : '/'+battle.parts)+' · tranh thủ băng bó',3)})
        } else if (story) {
          battle.state = 'calm'
          share({cue:'rest',news:words('Hết địch','',2.4)})
        } else {
          battle.state = 'rest'
          battle.clock = LULL
          const bonus = battle.wave*100
          battle.score += bonus
          share({cue:'rest'})
          if (source.men > 0) share({news:words('Xong đợt '+battle.wave,'Tiếp viện tới sau '+LULL+' giây · tranh thủ băng bó',3)})
          else if (source.owner === 'foe') share({news:words(source.name+' hết quân tiếp viện','Tới dọn lính canh và chiếm lấy',4)})
        }
        bind()
      }
    } else if (battle.state === 'lost' || battle.state === 'won') battle.clock += dt
    foes.step(t,dt,battle.state === 'lost' ? 0 : battle.guns ? battle.guns+besides(strength(crew)) : !story || camps?.engaged || battle.prowl?.engaged ? (camps?.engaged || battle.prowl?.engaged ? battle.shots : wave.shooters)+besides(strength(crew)) : wave.shooters)
  }
  return battle
}
