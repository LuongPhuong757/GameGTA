// The director: takes a chapter (one.js) beat by beat. It knows nothing of
// the picture or of who is playing on which machine: it is told where the
// squad is, and asks `world` for what it needs. One machine runs it; the
// others are to follow by snapshot() and follow(), which are plain data.
//
// world: {pick(beat, lots) → {x, y, z} or null, fight(force, post, done), won() → the
// men called are all down, boss() → how much of a boss's part is done, 0 to 1, progress() → {beaten, share}: waves down and all of it, held(post) → it is the squad's, cleared(place) → those who stood guard there are down, late() → the time is up, taken(post) → how far that is, 0 to 1, spot() → where to come back to,
// enough() → what they came for is done: none sets out any more, quiet() → no one is after them just now, stranded() → no place is found for the men who are due}
//
// A beat with `open` has more places open at once than the one it is about:
// [{id, lines}, ...], each done with, in any order or never, once `id` is in
// `now.broken`, whoever put it there; the beat itself ends as others of its
// kind do. What is told of each, and then by how many there are (`count`),
// follows the order in which they fell, `now.fallen` (`after`: [id, lines],
// what is told instead if that was broken before it); and the next start is
// from there. `near`: {on, within, lines, each}: what is told once they come
// near a place, `each` {id: [while it stands, once it has fallen]}.
// `unless`: a beat passed over once that is broken. `quiet`: a bell that may
// ring while it lasts (stealth.js): from then on, as soon as its name is in
// `now.broken`, the beat is over as it stands, and passed over ever after;
// `loud`: played only if that bell has rung.
// `without`: a beat that is about someone, over and passed over as with `quiet`
// once that one is lost (ward.js); the men who came with it are then nobody's.
// `unless`: a beat passed over once that is broken. `alone`: how much more
// time one who plays by himself has in it, where that is not the usual.
// A chapter's `temper(force, now, beat)`: the men of a beat as they come once
// the squad has done this or that before (nine.js).
//
// What differs from one time to the next, but never within one: whoever falls
// and comes back has the same task again, the same riddle, time and men. All
// of it hangs on `now.run` {seed, rolls}, kept by world.run (saga.js) till the
// chapter is over, so that loading the page anew changes nothing either.
// `roll`: [group, k]: of the beats of one group only those with the k the
// dice gave are played; k from 0 up. `limit`: so many seconds, or [least,
// most]; when they are gone the squad has failed, but
// for a beat with `fail`; in a fight they run only while men are about. `when`: {fact: value or [values]}: passed over
// unless all of it is so; a value of null stands for what never came about.
// A line may have such a `when` of its own, [who, text, when]: what is said
// otherwise in another story, in a beat that is the same for all.
// `facts`: {fact: value, or '+1' or '-1' to count} put on record once the beat is done with. The facts
// are kept from chapter to chapter (saga.js).
// Kinds besides: 'choose' with `id`: what was chosen is a fact of that name,
// and an option may have `facts` of its own; one with `back` is not on but the
// last task over again, all of it, asked for of the world (`again`). The time for any of them
// (PATIENCE, HALF) runs from the first vote on, once all is said that leads up
// to it, and without one nothing is settled. 'solve': a riddle (../riddle/),
// `riddle` its kind, `level` how hard, `panel` and `panelOn` [x, z, y] the
// name and spot of the place where the others read its rules; solved it is done with, once the men
// of its `force`, if any, are down. Every miss costs so many seconds of the
// `limit`. `fail`: {lines, facts}: what follows when the time is up or
// MISSES are made, and the story goes on all the same. `twin`: {place, on,
// prop}: another of the same kind at another place, under the same clock
// (`now.twin`); whichever a player has his hands on is the one he works at,
// and both must be done. 'chase': someone to
// be kept up with (../quarry.js), `quarry` {who, way, ...}; world.quarry(b)
// → {share, lost, caught}. A beat of kind 'go' with a `force` is a flight:
// the men are after them on the way, and need not be put down.
//
// 'wipe': `spots` [{id, on: [x, z, y]}, ...], each of which has to be seen to
// for `time` seconds by someone within `within` metres of it, in any order and
// several at once by a squad; `now.hands` {id: 0 to 1} says how far each is,
// and `now.broken` which are done. Under a `limit` it is done over like any
// other task, all of them. `last`: what is said once hands are on the last of
// them. `of`: what they are called on the screen. `visit`: the men who come there by that clock (../patrol.js); once they
// are down there is no hurry any more. A spot may have `lines` of its own, told
// as someone begins with it. `lapse`: what is in `now.broken` ever after if the
// time once ran out: it is done over all the same, but it is not forgotten.
//
// 'hide': `spots` [{id, door, on: [x, z, y], lines}, ...], doors to be knocked at,
// one after another, while the men of `visit` go up and down before them
// (../patrol.js, `legs`). `time` seconds within `within` metres of one, with
// nobody after the squad, and it is open (`now.door`, the name of the door): who
// stands in it is not seen (refuge.js). They are past it, and the next one is
// due: that is where the fallen come back to. Seen, it is for the squad to shake
// them off, and the doors are shut meanwhile (`now.hunted`); or to put them
// down, which ends it, with `bell` in `now.broken`.
//
// No task is over in a moment (LEAST): a fight lasts so many seconds however
// quickly its men fall, by further teams that come while it is younger
// (../battle.js), and ends once it is older and the last of them is down. A
// plain fight need last only half as long (SOON, `plain`): the teams the
// chapter itself calls for all come, but after that nobody more to fill the
// time, whoever of the squad may be past help just then.
// `least`: another number of seconds, 0 for none; in a beat of another kind it
// is how long the men of its `force` keep coming, on a flight for instance.
// Never so many that the `limit` could not be kept (ROOM). For a thing to be
// blown up with men about it is the usual number.
// `wake`: {goal, lines, force}: what follows within the same beat and under the
// same clock if its own work was done sooner than that: the enemy comes to win
// it back, and it is over once they are down. From then on `beat` is a fight
// with that goal (`now.woke`), also for one who falls in it and comes back.
// `timed`: a beat that goes on under the clock of the one before, its limit and
// how long it has lasted, both being one task: only the first of them is one
// to come back to (`save`). As a number, one with a start of its own all the
// same: whoever falls there and comes back has so many seconds at the least.
//
// A thing done is a task over. Once what a goal names is broken, solved or
// brought down and only men of its `force` are left, no more of them set out,
// the clock stands, and the goal is to put down those who are there (`mopping`,
// `goalOf`; `rest`: another goal for it than the usual). A `break` that is
// `free` does not even wait for that: where the goal says to leave or to go
// after someone it is over with the thing itself, and its men are left behind.
//
// Only a riddle (`solve`) may be lost for good: its time is up or its MISSES are
// made, `fail` {lines, facts, sets, to} follows and the story goes on. Every
// other task has to be done: out of time or down, it is done over, and so is a
// riddle at which the squad falls. `sets` as of a beat; `to`: the `mark` of the
// beat that follows, where that is not simply the next one not passed over.
// From there on is also where the fallen come back to. One that is passed over,
// he whom it was about being lost, counts neither as won nor as lost.
// `hush`: what is said on the way (`at`; of a beat 'go' or 'clear'), or in a beat of talk all of it, waits
// till no one is after them; the talk no longer than IDLE. So does a single
// line of any beat that is `hush` (below): what tells the story, a person or a
// clue. It gives way to all that helps just now, keeps no beat from being over
// while someone is after them, goes with them into the next one, and is told in
// the next beat of talk at the latest, after IDLE whoever is about. A fall does
// not lose it.
// `stake`: {name, won, lost, later}: what hangs on a riddle, in the player's own
// words, told as it begins and again as the time runs short. How it
// went is on record in `now.log`, [{at, well}], and on the card at the end
// (../status.js).

// And after its `when` (null for always) how it is said, {for, sets, early, low, hush}: `for`:
// how many seconds it stays, where that is not for as long as it takes to read;
// `sets`: what is in `now.broken` from the moment it ends on, so that something
// may happen on the very word where someone is cut short; `early`: so many
// seconds before the end of the voice, which is then still in it; `low`: how
// loud it is said, 1 if it is not given; `hush`: it waits for a quiet moment. A line of no one's
// with no text, [null, '', null, {for: 3}], is so long a silence.
// `tune` of a beat of talk: 'vy', her tune hummed as it goes, or 'ut', whistled
// with the one note wrong (../sounds.js), four seconds from its beginning on; a
// silence in such a beat is without the hiss of the radio. It is for the ear
// alone: what is to be known by it stands in no text.

import {TEAM,besides,teamOf} from '../growth.js'
import {lengthOf} from '../speech.js'
import {RIDDLES} from '../riddle/index.js'

// Numbers from 0 up to 1 that are the same for the same seed.
export function seeded(seed) {
  let a = seed>>>0
  return () => { a = a+0x6D2B79F5>>>0; let t = Math.imul(a^a>>>15,a|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296 }
}

// Of a beat of kind 'wipe', those that are still to be seen to.
export const unwiped = (beat, now) => (beat?.spots ?? []).filter(s => !now.broken[s.id])

// Whether all that is left of a beat is some of its men; and what is to be done
// in it now, for the line on top, the arrow and whoever comes back to it.
export const mopping = (b, now) => !!b?.force && !b.free && (b.kind === 'break' ? [b.what].flat().every(id => now.broken?.[id])
  : b.kind === 'solve' ? !!now.riddle?.done && (!now.twin || now.twin.done) : b.kind === 'boss' && now.share >= 1)
export const REST = 'Hạ nốt toán lính'
export const goalOf = (b, now) => mopping(b,now) ? b.rest ?? REST : b?.goal

// How often a riddle may be got wrong, and what each time costs.
export const MISSES = 3, COST = 20
// What is put on record: a text like '+1' or '-1' is added to what there is, never below none.
const put = (facts, more) => { for (const [k,v] of Object.entries(more ?? {})) facts[k] = /^[+-]\d+$/.test(v) ? Math.max(0,(Number(facts[k]) || 0)+Number(v)) : v }
// One who plays alone has so much more time, for a riddle and for the rest.
export const ALONE = {solve:1.5,other:1.25}
export const met = (want, facts) => Object.entries(want ?? {}).every(([k,v]) => [v].flat().includes(facts[k] ?? null))
// Of some lines those that are said, as things stand.
export const spoken = (lines, facts) => (lines ?? []).filter(l => met(l[2],facts)).map(([who,text,,how]) => how ? [who,text,how] : [who,text])

// The least a task takes, in seconds; the least a plain fight takes; how
// long before the time is up the last men set out at the latest; and how near
// the least it is let be.
export const LEAST = 120, SOON = 60, ROOM = 45, NEARLY = 5
// How long the men of a beat keep coming. A riddle goes on beside them, or,
// for one who is alone, after them.
// A fight that is nothing else, and asks for no other number: not one that is to
// fill the time of a thing done too soon (`wake`).
export const plain = b => b.kind === 'fight' && b.least === undefined && !b.wake
export const leastOf = (b, squad = 1) => b.kind === 'solve' && b.force && squad > 1 ? LEAST-10 : b.least ?? (plain(b) ? SOON : b.kind === 'fight' || b.wake || b.kind === 'break' && b.force && !b.free ? LEAST : b.kind === 'solve' && b.force ? 40 : 0)

export const NEAR = 2.6
// Of a squad half of those on their feet have to have come where a beat of kind
// 'go' leads, or it is over so many seconds after the first of them has:
// nobody is dragged along by one who runs ahead, nor kept by one who does not
// come. Whoever has been there counts, though he may have driven on.
export const WAITS = 20
export const needed = up => Math.ceil(up/2)
// How long a line stays: long enough to read.
export const span = text => Math.min(7,1.5+text.length*.056)
// How long a line stands: till it is read, and said to its end (speech.js), on
// every machine alike. One that breaks off in a word (—) ends with its sound:
// whatever cuts it short comes then.
export function lasts(who, text, more) {
  const said = who ? lengthOf(who,text) : 0
  return said && /—$/.test(text) ? said-(more?.early ?? 0) : Math.max(more?.for ?? span(text),said)
}
// A chapter's force is written for one: so many `waves` of a team, one after
// another. More of them come at a time for a squad, and work together better,
// but each takes no more to bring down. They are no milder to a squad that
// has fallen to them before.
// `beside`: how many fight along with them who are no part of it (boss.js).
// `size`: how many come at once, where it is not the usual team.
// `shields`: how many of a wave come behind a shield (../riot.js).
// `roles`: what kinds of men may be among them (../roles.js).
// `early`: so many seconds sooner than usual it is told where they come from.
// `after`: they set out only so long after the beat has begun, that something
// may be seen first; for a beat that does not last till they are down (`free`).
export function forceFor({waves, shooters, skill, beside = 0, shields = 0, size = TEAM, roles = null, early = 0}, squad = 1, most = 8) {
  const more = Math.max(0,squad-1), team = Math.min(most,Math.round(size*teamOf(squad)/TEAM))-beside
  return {waves,team,...roles && {roles},...early && {early},...shields && {shields:Math.min(team-1,shields+Math.floor(more/2))},shooters:Math.max(1,Math.min(team,shooters+1+besides(squad))),
    skill:Math.max(.5,Math.min(2.2,skill+.05*more))}
}

// What a vote comes to: the option most are for; of those level, the one that
// he is for who has got the most of the others back on their feet, and then
// the first by the players' own order. `votes`: {player: option}, `revives`:
// {player: how many}, both plain data. Null while no one has voted.
export const verdict = (votes, revives) => reckon(votes,revives)?.choice ?? null
/* The same with how it came about: {choice, by: 'most', 'revives' or 'order',
   who: the player it went by, where they were level, counts: most first}. */
export function reckon(votes, revives = {}) {
  const ids = Object.keys(votes).sort(), count = {}
  if (!ids.length) return null
  for (const id of ids) count[votes[id]] = (count[votes[id]] ?? 0)+1
  const most = Math.max(...Object.values(count)), level = ids.filter(id => count[votes[id]] === most)
  const who = level.reduce((a,b) => (revives[b] ?? 0) > (revives[a] ?? 0) ? b : a), choice = votes[who]
  const by = level.every(id => votes[id] === choice) ? 'most' : level.some(id => votes[id] !== choice && (revives[id] ?? 0) === (revives[who] ?? 0)) ? 'order' : 'revives'
  return {choice,by,who,counts:Object.values(count).sort((a,b) => b-a)}
}
// How long the others wait for one who does not vote, once half of them have;
// and how long the few wait for that half, who may still be reading.
export const PATIENCE = 30, HALF = 90
// The same line, but for a quiet moment.
export const hushed = ([who, text, when = null, how]) => [who,text,when,{...how,hush:true}]
// Which of the two it is, of so many votes and so many who may vote.
export const patience = (votes, squad) => votes >= needed(squad) ? PATIENCE : HALF
// All have voted: so long one of them may still think better of it.
export const SECOND = 3
// So long the clock of a fight stands while no one comes.
export const IDLE = 40

// A beat's `gift`: {kind, id}, a box put near them as it begins; `by` a place
// of the chapter's, or `on` [x, z, y], for one that waits further on.
// A beat that is `aloft` is so high up that who stands below is not there.
// A beat that is `indoors` is about people held in a house (houses.js): `lots`
// of the run's dice say which and where in it; its place has `box`, the house,
// in which one must be to be there, and `more` seconds for the way.
// A beat's `back`: where the fallen come back to, {position, yaw, pitch}, when
// that is not where the squad stood as it began (out in a boat); `post` may be a list.
export function createDirector(chapter, world, random = Math.random) {
  const {beats} = chapter
  // Everything there is to know, and all that is sent.
  const fresh = () => ({at:-1,clock:0,share:0,places:{},line:null,queue:[],told:0,save:null,done:false,time:0,falls:0,beaten:0,way:0,votes:{},revives:{},choice:null,sure:0,wait:PATIENCE,tally:null,broken:{},hands:{},fallen:[],kept:0,near:-1,limit:0,woke:0,idle:0,late:false,door:null,hunted:false,solved:null,stake:null,log:[],facts:{...world.saga?.()},run:draw(),riddle:null,twin:null,meet:null})
  // What the dice gave each group, and the seed of all the rest.
  function draw() {
    const most = {}, old = world.run?.()
    for (const b of beats) if (b.roll) most[b.roll[0]] = Math.max(most[b.roll[0]] ?? 0,b.roll[1]+1)
    const run = {seed:old?.seed ?? Math.floor(random()*1e9),rolls:Object.fromEntries(Object.entries(most).map(([k,n]) => [k,Math.min(n-1,old?.rolls?.[k] ?? Math.floor(random()*n))]))}
    world.run?.(run)
    return run
  }
  // The same for one beat however often it is begun, 0 up to 1; `what` tells
  // its several uses apart.
  const lot = what => seeded(now.run.seed+now.at*7919+what*104729)()
  const now = {said:0,...fresh()}
  const skipped = b => b.if && b.if !== now.choice || now.broken[b.unless] || now.broken[b.without] || b.quiet && now.broken[b.quiet] || b.loud && !now.broken[b.loud] || b.roll && now.run.rolls[b.roll[0]] !== b.roll[1] || !met(b.when,now.facts)
  // What a beat has become once its men have come to win it back.
  const woken = new Map()
  const beat = () => {
    const b = beats[now.at] ?? null
    if (!now.woke || !b?.wake) return b
    if (!woken.has(b)) woken.set(b,{least:LEAST,...b,kind:'fight',place:null,post:null,what:null,patrol:0,captors:0,sides:null,bar:null,hounds:null,quarry:null,open:null,near:null,at:null,gift:null,...b.wake})
    return woken.get(b)
  }
  const place = () => now.places[beat()?.place] ?? null
  // Where to come back to, and what was settled by then; and how he was whom
  // the squad brings out (`ward`, the bells of ward.js), if anything had
  // happened to him.
  const bells = chapter.ward ? ['-hurt','-down','-mute'].map(s => chapter.ward.id+s) : []
  const keep = (at, spot = world.spot()) => {
    const ward = bells.filter(id => now.broken[id])
    now.save = {at,spot,facts:{...now.facts},log:now.log.length,stake:now.stake,...ward.length && {ward},...now.woke && {woke:now.woke}}
  }
  // The task that is open is done with, well or not.
  function settle(well) {
    if (now.stake === null) return
    now.log.push({at:now.stake,well})
    now.stake = null
  }
  // One that waits for a quiet moment knows of which beat it is.
  const say = (...lines) => { now.queue.push(...told(lines).map(l => l[2]?.hush ? [l[0],l[1],{...l[2],at:now.at}] : l)) }
  const waits = l => !!l[2]?.hush
  // Those of them that are still to be said, up to beat `till`; and one that is
  // broken off by what comes is said again from its beginning.
  const kept = (till = now.at) => [...now.line?.hush ? [[now.line.who,now.line.text,now.line.hush]] : [],...now.queue.filter(waits)].filter(l => l[2].at <= till)
  // What is said may also hang on whether there is more than one of them: a
  // line's `when` {many: 'yes'} or {many: null}. It is no fact, nor kept.
  // For how long into the beat its men are held back (`after`), or 0.
  let held = 0
  let many = null
  // Who has been where the beat leads, by name, and for how long the first of
  // them waits; `now.meet` {n, of, left} is what all are told of it.
  const been = new Set()
  let waited = 0
  function meet(squad, there, dt) {
    const up = squad.map((p,k) => [p.id ?? k,p]).filter(([,p]) => !p.down)
    for (const [id,p] of up) if (there(p)) been.add(id)
    const n = up.filter(([id]) => been.has(id)).length, of = needed(up.length)
    if (n && n < of) waited += dt
    const left = Math.ceil(WAITS-waited)
    if (n >= of || left <= 0 || !n) { now.meet = null; return n > 0 }
    if (now.meet?.n !== n || now.meet.of !== of || now.meet.left !== left) now.meet = {n,of,left}
    return false
  }
  // The beat whose men have been told that there is nothing left to come for.
  let enough = -1
  const told = lines => spoken(lines,many ? {...now.facts,many} : now.facts)

  function begin(at, squad, again = false) {
    // Past what is for those who chose otherwise; what comes then is new to them.
    while (beats[at] && skipped(beats[at])) { at++; again = false }
    if (!again) now.woke = 0
    now.at = at
    enough = -1
    been.clear()
    waited = 0
    now.meet = null
    now.share = now.told = now.way = 0
    if (again || !beats[at]?.timed) now.clock = now.woke
    if (!again) now.beaten = 0
    const b = beat()
    if (!again && !b?.timed) settle(true)
    if (!b) { now.done = true; now.queue = []; now.line = null; return }
    if (b.stake) now.stake = now.at
    if (b.kind === 'wipe') { now.hands = {}; if (again) for (const s of b.spots) delete now.broken[s.id] }
    // The doors that are behind him stay so.
    if (b.kind === 'hide') now.hands = {}
    now.door = null
    now.hunted = false
    if (b.cut) { now.queue = kept(); now.line = null }
    // So many seconds for it, and for those after it that are `timed`.
    if (b.limit) {
      const [least,most] = [b.limit,b.limit].flat()
      now.limit = Math.round((least+(most-least)*lot(1))*(squad < 2 ? b.alone ?? ALONE[b.kind] ?? ALONE.other : 1))+(now.places[b.place]?.more ?? 0)
    }
    else if (!b.timed) now.limit = 0
    // Whoever fell in one with a start of its own has so many again, if fewer were left.
    else if (again && b.timed !== true) now.limit = Math.max(now.limit,Number(b.timed)*(squad < 2 ? b.alone ?? ALONE.other : 1))
    now.late = false
    // Lines once heard are not told again to someone who comes back.
    if (!again) say(...b.lines ?? [])
    now.riddle = b.kind === 'solve' ? pose(b,squad) : null
    now.twin = b.twin ? pose(b,squad,4) : null
    if (b.kind === 'choose') Object.assign(now,{votes:{},sure:0,tally:null})
    // Under the clock of the one before there is no start of its own.
    if (b.save && !again && !(b.timed === true && !b.limit && now.limit > 0)) keep(at,b.back)
    held = b.force?.after ?? 0
    if (b.force && !held) send(b,squad)
  }
  // The men of a beat, and for how long there are more of them.
  function send(b, squad) {
    const least = Math.min(leastOf(b,squad)-now.clock,now.limit > 0 ? now.limit-ROOM : Infinity)
    world.fight({...forceFor(chapter.temper?.(b.force,now,b) ?? b.force,squad),seed:Math.floor(lot(now.woke ? 7 : 3)*1e9),...least > 0 && {least}},b.post ?? null,now.beaten)
  }
  // Done with from afar, or in a hurry: what was to be told on the way is not lost.
  function rest(b) {
    if (!b.hush || !b.at) return
    say(...b.at.slice(now.told).map(([,line]) => hushed(line)))
    now.told = b.at.length
  }
  // Done too soon: they come to win it back, and this is where to begin again.
  function wake(b, squad) {
    rest(b)
    now.woke = Math.max(.01,now.clock)
    now.beaten = now.share = 0
    if (now.save?.at === now.at) keep(now.at)
    say(...b.wake.lines ?? [])
    send(beat(),squad)
  }
  // Another riddle of its kind in every run. One by himself does one thing after
  // the other: `wait` till the men who came with it are down.
  function pose(b, squad, what = 2) {
    const seed = Math.floor(lot(what)*1e9), level = b.level ?? 1
    return {kind:b.riddle,seed,level,wait:squad < 2 && !!b.force,misses:0,done:false,wrong:0,sent:null,state:RIDDLES[b.riddle].fresh(RIDDLES[b.riddle].make(seed,level))}
  }
  // Those still to be done, and the one of them that `player` is at.
  const riddles = () => [now.riddle,now.twin].filter(Boolean)
  const undone = () => riddles().filter(r => !r.done)
  const his = player => undone().find(r => (r.hand ?? null) === (player ?? NaN)) ?? undone()[0] ?? null
  // One of the squad does something to it: `move`, plain data. What is said
  // goes to all, whichever of two they are at.
  function act(player, move) {
    const r = move?.say !== undefined && undone().length ? now.riddle : his(player)
    if (!r || r.wait || now.late) return null
    if (move?.say !== undefined) { r.sent = {by:player,text:String(move.say).slice(0,90),n:(r.sent?.n ?? 0)+1}; return 'sent' }
    const kind = RIDDLES[r.kind], end = kind.act(kind.make(r.seed,r.level),r.state,move)
    if (end === 'done') r.done = true
    if (end === 'miss') { r.misses++; r.wrong = now.time; if (now.limit) now.limit = Math.max(.01,now.limit-COST) }
    return end
  }
  // The time is up, or it was got wrong too often: on with the story.
  function failed(b, squad) {
    settle(false)
    put(now.facts,b.fail.facts)
    for (const id of [b.fail.sets ?? []].flat()) now.broken[id] = 1
    now.queue = [...told(b.fail.lines),...kept()]
    now.line = null
    now.limit = 0
    world.failed?.(b)
    if (b.kind === 'solve') now.solved = {at:now.at,well:false}
    if (b.force) world.ease?.()
    const to = b.fail.to ? beats.findIndex((o,k) => k > now.at && o.mark === b.fail.to && !skipped(o)) : -1
    begin(to < 0 ? now.at+1 : to,squad,false)
    // He who falls from here on does not get it back.
    if (!now.done && now.save?.at !== now.at) keep(now.at,beat().back)
  }
  function talk(dt) {
    if (now.line && (now.line.left -= dt) > 0) return
    if (now.line?.sets) now.broken[now.line.sets] = 1
    now.line = null
    if (!now.queue.length) return
    // First what has to do with the task, then what else belongs to the beat,
    // and what is left from those before it last, but not over a thing in hand.
    const b = beat(), talks = b?.kind === 'talk', still = (world.quiet?.() ?? true) || talks && now.clock >= IDLE
    let k = now.queue.findIndex(l => !waits(l) || talks && l[2].at === now.at)
    if (k < 0) k = now.queue.findIndex(l => l[2].at === now.at)
    if (k < 0 && b?.kind !== 'use') k = 0
    if (k < 0 || !still && (talks && b.hush || waits(now.queue[k]))) return
    const [next] = now.queue.splice(k,1), more = next[2]
    now.line = {who:next[0],text:next[1],left:lasts(...next),id:++now.said,...more?.sets && {sets:more.sets},...more?.low && {low:more.low},...more?.hush && {hush:more}}
  }
  // Of the places that are open besides: which has just fallen, whether the
  // squad has come to where something is told, and the start moved up.
  function abroad(b, squad) {
    for (const o of b.open ?? []) {
      if (!now.broken[o.id] || now.fallen.includes(o.id)) continue
      now.fallen.push(o.id)
      say(...(o.after && now.broken[o.after[0]] ? o.after[1] : o.lines) ?? [],...b.count?.[now.fallen.length-1] ?? [])
    }
    if (now.kept < now.fallen.length && (world.quiet?.() ?? true)) { now.kept = now.fallen.length; keep(now.at) }
    const n = b.near
    if (!n || now.near === now.at || !squad.some(p => !p.down && Math.hypot(p.x-n.on[0],p.z-n.on[1]) < n.within)) return
    now.near = now.at
    say(...n.lines ?? [],...Object.entries(n.each ?? {}).flatMap(([id,[stands,gone]]) => (now.broken[id] ? gone : stands) ?? []))
  }
  // `squad`: [{x, z, down, fresh}].
  function step(dt, squad) {
    if (now.done) return
    now.time += dt
    many = squad.length > 1 ? 'yes' : null
    if (now.at < 0) begin(0,squad.length)
    talk(dt)
    const b = beat()
    if (!b) return
    now.clock += dt
    if (now.late) return
    if (held && now.clock >= held) { held = 0; send(b,squad.length) }
    if (now.broken[b.quiet] || now.broken[b.without]) { if (b.without && b.force) world.ease?.(); now.stake = null; now.queue = b.without && now.broken[b.without] ? [] : kept(); now.line = null; return begin(now.at+1,squad.length) }
    if (b.visit && now.limit > 0 && world.cleared?.(b.visit.name)) now.limit = 0
    if (now.riddle?.wait && world.won()) for (const r of riddles()) r.wait = false
    const solved = !!now.riddle && !undone().length
    if (b.kind === 'solve' && !solved && riddles().some(r => r.misses >= MISSES)) { if (b.fail) return failed(b,squad.length); now.limit = 0; now.late = true; world.late?.(); return }
    const last = mopping(b,now)
    if (last && enough !== now.at) { enough = now.at; world.enough?.() }
    // In a fight the clock runs only while there is someone to be fought; but
    // not for ever, for one who hides where nobody comes. While no place at all
    // is found for those who are due it stands still: that is not his doing.
    now.idle = b.kind === 'fight' && world.waiting?.() ? now.idle+dt : 0
    const early = now.idle > 0 && (now.idle < IDLE || world.stranded?.()) || now.riddle?.wait || now.meet
    if (now.limit > 0 && !solved && !last && !early && (now.limit -= dt) <= 0) { now.limit = 0; if (b.fail) return failed(b,squad.length); if (b.lapse) now.broken[b.lapse] = 1; now.late = true; world.late?.(); return }
    if (b.place && !now.places[b.place]) {
      const found = world.pick(b,[lot(5),lot(6)])
      if (!found) return
      const {x,y,z,yaw,house,cell,box,more} = found
      now.places[b.place] = {x,y,z,...house && {yaw,house,cell,box,more}}
      if (more && now.limit) now.limit += more
    }
    // Where the rules of a riddle are to be read, if not everywhere.
    if (b.panelOn && !now.places[b.panel]) { const [x,z,y] = b.panelOn; now.places[b.panel] = {x,y:y ?? -19.2,z} }
    if (b.twin && !now.places[b.twin.place]) { const [x,z,y] = b.twin.on; now.places[b.twin.place] = {x,y:y ?? -19.2,z} }
    const at = place(), there = (p, r) => Math.hypot(p.x-at.x,p.z-at.z) < r && (!at.box || p.x > at.box[0] && p.x < at.box[2] && p.z > at.box[1] && p.z < at.box[3]) && (!b.aloft || Math.abs((p.y ?? at.y)-at.y) < 4), near = r => squad.some(p => !p.down && there(p,r))
    if (b.open || b.near) abroad(b,squad)
    // Whatever waits for a quiet moment keeps only a beat of talk, or its own if it is quiet.
    const busy = !(world.quiet?.() ?? true), quiet = !now.line && (b.kind === 'talk' ? !now.queue.length : now.queue.every(l => waits(l) && (busy || l[2].at !== now.at)))
    let over = false
    // What is said on the way there, by how much of it is behind him.
    if (b.at && (b.kind === 'go' || b.kind === 'clear')) {
      const d = Math.min(...squad.filter(p => !p.down).map(p => Math.hypot(p.x-at.x,p.z-at.z)))
      if (d < Infinity) { now.way ||= Math.max(1,d); now.share = Math.max(now.share,1-d/now.way) }
      for (const [share,line] of b.at.slice(now.told)) if (now.share >= share) { say(b.hush ? hushed(line) : line); now.told++ }
    }
    if (b.kind === 'talk') over = quiet
    else if (b.kind === 'go') over = meet(squad,p => there(p,b.within ?? NEAR),dt)
    // Those who stand about a place are to be put down; a thing to be blown up.
    else if (b.kind === 'solve') { now.share = solved ? 1 : riddles().reduce((n,r) => n+(r.done ? 1 : RIDDLES[r.kind].share?.(r.state) ?? 0),0)/riddles().length; if (b.force) now.beaten = world.progress().beaten; over = solved && (!b.force || world.won()) }
    else if (b.kind === 'chase') {
      const q = world.quarry?.(b) ?? {share:1,caught:true}
      now.share = q.share
      for (const [share,line] of (b.at ?? []).slice(now.told)) if (now.share >= share) { say(line); now.told++ }
      if (q.lost) { if (b.fail) return failed(b,squad.length); now.late = true; world.late?.(); return }
      over = !!q.caught
    }
    else if (b.kind === 'clear') over = !!world.cleared?.(b.place)
    // Of men who come with it (`force`), the last is to be down too.
    else if (b.kind === 'break') { const all = [b.what].flat(), n = all.filter(id => now.broken[id]).length; now.share = n/all.length; if (b.force) now.beaten = world.progress().beaten; over = n === all.length && (!b.force || b.free || world.won()) }
    else if (b.kind === 'wipe') {
      const by = b.within ?? 2.2, left = unwiped(b,now), n = b.spots.length
      // Both hands on the last of them, whoever's they are.
      if (b.last && left.length === 1 && now.hands[left[0].id] && !now.told) { now.told = 1; say(...b.last) }
      for (const {id, on:[x,z], lines} of left) if (squad.some(p => !p.down && Math.hypot(p.x-x,p.z-z) < by) && (id in now.hands || say(...lines ?? []),now.hands[id] = Math.min(1,(now.hands[id] ?? 0)+dt/b.time)) >= 1) { now.broken[id] = 1; delete now.hands[id] }
      now.share = 1-unwiped(b,now).length/n
      over = now.share >= 1 && quiet
      // The clock was theirs who were on their way there.
      if (now.share >= 1) now.limit = 0
    }
    else if (b.kind === 'hide') {
      const s = unwiped(b,now)[0], down = !!world.cleared?.(b.visit.name)
      now.hunted = world.hunted?.() ?? !(world.quiet?.() ?? true)
      if (now.hunted) now.door = null
      else if (s && !down) {
        const {id,door,on:[x,z,y],lines} = s
        if (!now.door && squad.some(p => !p.down && Math.hypot(p.x-x,p.z-z) < (b.within ?? 1.8)) && (now.hands[id] = Math.min(1,(now.hands[id] ?? 0)+dt/b.time)) >= 1) { now.door = door; delete now.hands[id]; say(...lines ?? []) }
        // Whoever let them by without it is past it too. With nobody about, an open door will do.
        const by = world.passed?.(b.visit.name)
        if (by === undefined ? now.door : by === id) { now.broken[id] = 1; now.door = null; keep(now.at,{...world.spot(),position:[x,(y ?? -19.2)+.15,z]}) }
      }
      now.share = 1-unwiped(b,now).length/b.spots.length
      if (down) { if (b.bell) now.broken[b.bell] = 1; now.queue = [] }
      over = down || !s && quiet
    }
    else if (b.kind === 'choose') {
      // All of the squad, the fallen too; `id` where there are several.
      // Whoever came in the middle of it (`fresh`) may vote, and is not waited for.
      // The time runs from the first vote on, and not while something is being said.
      const cast = Object.keys(now.votes).length
      if (!cast || !quiet) now.clock = 0
      now.wait = patience(cast,squad.length)
      const all = squad.every((p,k) => p.fresh || now.votes[p.id ?? k])
      // `sure`: how long they have all been agreed that it is said; who is alone is at once.
      now.sure = all ? now.sure+dt : 0
      const said = all && (squad.length < 2 || now.sure >= SECOND) || now.clock > now.wait ? reckon(now.votes,now.revives) : null
      now.choice = said?.choice ?? null
      if (said && squad.length > 1) now.tally = {at:now.at,...said}
      over = !!now.choice
      // Not on, but back: all of it is begun anew from outside.
      if (over && b.options.find(o => o.id === now.choice)?.back) return void world.again?.()
      if (over) { if (b.id) now.facts[b.id] = now.choice; put(now.facts,b.options.find(o => o.id === now.choice)?.facts) }
    } else if (b.kind === 'use' || b.kind === 'hold' || b.kind === 'boss') {
      // What is held is held till the last wave is down, and someone is there.
      if (b.kind === 'hold') Object.assign(now,world.progress())
      else if (b.kind === 'boss') { now.share = world.boss?.() ?? 1; if (b.force) now.beaten = world.progress().beaten }
      else if (near(b.within ?? NEAR+.8)) now.share = Math.min(1,now.share+dt/b.time)
      for (const [share,line] of (b.at ?? []).slice(now.told)) if (now.share >= share) { say(line); now.told++ }
      over = now.share >= 1 && quiet && (b.kind === 'use' || world.won() && (b.kind === 'boss' || near(b.within ?? NEAR+.8)))
    } else if (b.kind === 'post') {
      // Of several, each may be taken first: the share is of those taken.
      const all = [b.post].flat(), n = all.filter(id => world.held(id)).length, held = n === all.length
      now.share = held ? 1 : all.length > 1 ? n/all.length : world.taken?.(b.post) ?? 0
      for (const [share,line] of (b.at ?? []).slice(now.told)) if (now.share >= share) { say(line); now.told++ }
      over = held && now.queue.every(waits)
    }
    else { now.beaten = world.progress().beaten; over = world.won() }
    // `astir`, said by the chapter's own ground: those who run away are still
    // about, and no more are to come before most of them have gone.
    if (over && b.wake && !now.woke && now.clock < leastOf(b,squad.length)-NEARLY) { if (now.astir) over = false; else return wake(b,squad.length) }
    if (over) rest(b)
    // `sets`: what is on record as done with once this is, one or several.
    if (over && b.sets) for (const id of [b.sets].flat()) now.broken[id] = 1
    if (over) put(now.facts,b.facts)
    if (over && (b.kind === 'go' || b.kind === 'chase' || b.free) && b.force) world.ease?.()
    if (over && b.kind === 'solve') now.solved = {at:now.at,well:true}
    if (over) begin(now.at+1,squad.length)
  }
  return {now,chapter,step,get beat() { return beat() },
    // Which beat follows, as things stand.
    get next() { let k = now.at+1; while (beats[k] && skipped(beats[k])) k++; return k },
    // The next of a kind still to come, or -1.
    soon(kind) { for (let k = now.at+1; k < beats.length; k++) if (beats[k].kind === kind && !skipped(beats[k])) return k; return -1 },
    get place() { return place() },
    // Back to the last beat kept: `fell`, the squad being down, or as asked.
    back(squad = 1, fell = true) {
      if (!now.save) return restart()
      if (fell) now.falls++
      now.queue = kept(now.save.at)
      now.line = null
      // What was settled since then is open again.
      if (now.save.facts) now.facts = {...now.save.facts}
      now.log.length = Math.min(now.log.length,now.save.log ?? Infinity)
      now.stake = now.save.stake ?? null
      for (const id of bells) delete now.broken[id]
      for (const id of now.save.ward ?? []) now.broken[id] = 1
      now.woke = now.save.woke ?? 0
      // Waves already down stay so, and what was said of them.
      const from = now.save.at, same = now.at === from, told = same ? now.told : 0
      if (!same) now.beaten = 0
      begin(now.save.at,squad,true)
      if (now.at === from) now.told = told
    },
    restart,act,
    // The next right move, for trying things out (tools/soldier/play.mjs).
    hint(player) { const r = his(player); return r ? RIDDLES[r.kind].solve(RIDDLES[r.kind].make(r.seed,r.level),r.state) : null },
    // One of the squad is for one of the beat's options; he may change his mind
    // till all have voted.
    vote(player, option) { if (beat()?.kind === 'choose' && beat().options.some(o => o.id === option)) { if (now.votes[player] !== option) now.sure = 0; now.votes[player] = option } },
    snapshot:() => structuredClone(now),
    follow(state) { Object.assign(now,structuredClone(state)) }}
  function restart() {
    Object.assign(now,fresh())
  }
}
