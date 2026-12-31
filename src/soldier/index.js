// The soldier: who plays in Manhattan now, in place of the swinger. He has a
// body, a way of moving, a view and a rifle of his own, under the names the
// game already uses for its player, motor and lens (game/play.js).
import * as T from 'three'
import {figureShadows} from '../player/shade.js'
import {createFigure} from './figure.js'
import {createMarch,wrap} from './march.js'
import {createSight} from './sight.js'
import {createRifle,newArms} from './rifle.js'
import {createStance} from './stance.js'
import {createMarks} from './marks.js'
import {sounds} from './sounds.js'
import {createFoes} from './foes.js'
import {createGround} from './ground.js'
import {createBattle} from './battle.js'
import {createFall} from './fall.js'
import {createBlaze} from './blaze.js'
import {createDrums} from './drums.js'
import {createCamps} from './camps.js'
import {createBlackout} from './blackout.js'
import {createTaskProps} from './taskprops.js'
import {SITES,createPosts,out,solids} from './posts.js'
import {radar} from '../game/routes/minimap.js'
import {createWrecks,harm} from './wrecks.js'
import {createGarrisons,createRooms,inside as indoors,lagoon,rooms as open_,solids as walls} from './rooms/index.js'
import {createDrive,looseSolids} from './drive.js'
import {createDash} from './dash.js'
import {createBoats,hullSolids,withBoats} from './afloat/index.js'
import {createStatus} from './status.js'
import {createGuide} from './guide.js'
import {createDirector,forceFor,met} from './story/director.js'
import {createProps} from './story/props.js'
import {createLast} from './story/last.js'
import {createClosing} from './story/closing.js'
import {createChalk} from './story/chalk.js'
import {createRefuge} from './story/refuge.js'
import {createTraces} from './story/traces.js'
import {createTraps} from './story/traps.js'
import {ZONES} from './story/trap-zones.js'
import {createLastShot} from './story/last-shot.js'
import {away,brought,played,remember,recall,run,running} from './story/saga.js'
import {recapOf} from './story/recap.js'
import {appoint} from './riddle/roles.js'
import {createRiddles} from './riddle/panel.js'
import {createFriend} from './story/friend.js'
import {createSpots} from './story/spots.js'
import {createWard} from './story/ward.js'
import {createHeld,doorOf,indoors as inHouse,pickHouse} from './story/houses.js'
import {createPatrols} from './patrol.js'
import {berths,createQuarry} from './chase.js'
import {createHounds,hasHounds} from './hounds.js'
import {breakSolids,createBreaks} from './breaks.js'
import {createLocks,lockSolids} from './story/locks.js'
import {createTanks,tankSolids} from './tank.js'
import {MARKSMAN,ROUND,coverSolids,createCovers,SIZE as COVER} from '../ordnance/cover.js'
import {chapterOf} from './story/chapters.js'
import {shelves} from '../ordnance/guns.js'
import {createOrdnance} from '../ordnance/index.js'
import {createLoot} from '../ordnance/loot.js'
import {paint as steel} from '../ordnance/models.js'
import {soldierPaint} from './paint.js'
import {createGearHud} from '../ordnance/hud.js'
import {gradeOf,hardyOf} from './growth.js'
import {createEase} from './ease.js'
import {trial} from './trial.js'
import {createFilm} from './film/index.js'
import {BRIDGES} from './film/script.js'
import {createCrew,strength} from '../squad/crew.js'
import {createSpeech,hereOf,lengthOf} from './speech.js'
import {SOONER,createScore} from './score.js'
import {createLarder,stock} from './larder.js'
import {bridgeTone,createKeeper,createWatch,moodOf} from './mood.js'
import {createSquad,modeOf} from '../squad/index.js'
import {createSquadHud} from '../squad/hud.js'
import {createLessons,createMoment} from './lessons.js'

import {HILLS} from './story/places.js'

export {soldierKit} from './asset.js'
export {filmAhead} from './speech.js'

// Where he starts: on a pavement by the old start, with a wall at his side
// and the longest street ahead. `near`: {position, yaw}.
export function streetStart(near, motor, sun = null) {
  const [cx,,cz] = near.position, a = new T.Vector3(), b = new T.Vector3()
  const free = (x,y,z,dx,dy,dz,most,r = .3) => motor.geo.cast(a.set(x,y,z),b.set(x+dx*most,y+dy*most,z+dz*most),r,false)
  let best = null
  for (let r = 20; r < 150; r += 4) for (let k = 0; k < 48; k++) {
    const x = cx+r*Math.cos(k*Math.PI/24), z = cz+r*Math.sin(k*Math.PI/24), floor = motor.street(x,z)
    if (floor === -Infinity || free(x,floor+4,z,0,-1,0,3.6) < 3.5 || free(x,floor+1,z,0,1,0,40) < 39) continue
    // The pavement stands a little over the road.
    if (!((motor.feet.below(x,floor+.5,z,.8)?.y ?? floor) > floor+.05)) continue
    for (let q = 0; q < 4; q++) {
      const yaw = q*Math.PI/2, fx = -Math.round(Math.sin(yaw)), fz = -Math.round(Math.cos(yaw)), y = floor+1.3
      const back = free(x,y,z,-fx,0,-fz,6), left = free(x,y,z,fz,0,-fx,40), right = free(x,y,z,-fz,0,fx,40)
      if (back < 5.9 || Math.min(left,right) < 1.5 || Math.min(left,right) > 2.7 || Math.max(left,right) < 3) continue
      // The wall at his side is a building's, not a van's: it goes on up.
      const s = left < right ? 1 : -1
      if (free(x,floor+6,z,s*fz,0,-s*fx,6) > 5.5) continue
      const ahead = Math.min(free(x,y,z,fx,0,fz,45),free(x,floor+7,z,fx,0,fz,48))
      // In the sun, if there is a pavement in it.
      const lit = sun && sun.y > .05 && free(x,floor+1.4,z,sun.x,sun.y,sun.z,320) > 319
      const score = ahead-r*.12+(lit ? 60 : 0)
      if (!best || score > best.score) best = {score,position:[x,floor+.02,z],yaw,pitch:.04}
    }
  }
  return best ?? near
}

// `endless`: the war for the posts alone, without the story; else `chapter`:
// which one, by its number. `hall`: the room the page is in (squad/hall.js).
export function createSoldier(ctx, kit, {endless = false, chapter:number = 1, hall = null} = {}) {
  const chapter = chapterOf(number)
  // The posts in the city: all, or the chapter's own and those before it.
  // `base`: one of its own, no part of the war for the posts; `outposts`:
  // more of them, the enemy's too, that may be taken or left; `manned`: what
  // differs at one of the others, by its id. `held`: it has none to take, and
  // all in the city are the squad's.
  const known = chapter.base ? [...SITES.slice(0,chapter.base.after),chapter.base] : SITES, sites = endless ? SITES : [...known.slice(0,known.findIndex(s => s.id === chapter.post)+1).map(s => ({...s,...chapter.manned?.[s.id]})),...chapter.outposts ?? []]
  const arms = newArms()
  // Set once the page has its sound (main.js): (play) => sound.effect(play).
  // `bell`: the audio context, while there is sound to be heard.
  const voice = {play:null,bell:null}, speech = voice.speech = createSpeech({ctx:() => voice.bell?.() ?? null,film:endless ? 0 : chapter.number})
  const score = voice.score = createScore({ctx:() => voice.bell?.() ?? null,wanted:() => voice.tunes?.() ?? true,chapter:endless ? 1 : chapter.number})
  // What will be heard and seen is laid in from the waiting room on (larder.js); `filmed`: the music of its film.
  const larder = createLarder({busy:() => !story?.now.done && ['fight','boss'].includes(score.mood)}), heard = () => ({voices:!endless && speech.on,music:voice.tunes?.() ?? true,people:!endless,fine:!!ctx.kit})
  speech.load = async () => {
    const {voices} = heard(), n = endless ? 1 : chapter.number
    // Those of the film first: it is the first that is heard.
    if (voices) for (const name of [...film ? ['film'] : [],'c'+n,'all']) await speech.fetch([name])
    // What the film itself needs, and once the page is up the rest: the music
    // of the way and of the first fight, the pictures of the end.
    const all = stock(n,{...heard(),film:filmed,voices:false,end:!endless}), soon = all.filter((f,k) => !k || f.includes('/cast-'))
    larder.lay(soon)
    await ctx.entered
    return larder.lay(all)
  }
  const say = (name,...more) => voice.play?.((bell,out) => sounds[name](bell,out,...more))
  // Before the march: the drums are solids of the street's.
  const drums = createDrums(ctx), kerb = looseSolids(ctx), hulls = hullSolids(ctx)
  const works = endless ? [] : chapter.works ?? [], hurdles = endless ? [] : chapter.breaks ?? []
  const stood = coverSolids(ctx), barred = breakSolids(ctx,hurdles), armoured = endless ? [] : chapter.tanks ?? [], hulks = tankSolids(ctx,armoured)
  // The city's houses that stand open, and any of the chapter's own.
  const houses = [...open_,...lagoon,...!endless && chapter.houses || []]
  ctx.shapes.push(...walls(houses))
  // The doors of those in which someone is held.
  const bolted = lockSolids(ctx,endless ? {beats:[]} : chapter,houses)
  if (sites.length+works.length) ctx.shapes.push(...solids([...sites,...works]))
  // What a chapter builds of its own, solids as the city has them.
  if (!endless) ctx.shapes.push(...chapter.solids?.(ctx) ?? [])
  const motor = createMarch(ctx,arms), lens = createSight(ctx.camera,motor,ctx,arms)
  const rifle = createRifle(ctx,arms,say)
  // The guns without a sheet of their own (ordnance/armory.js), one paint.
  const plain = soldierPaint(ctx,kit,false,false,true)
  const figure = createFigure(ctx,kit,null,plain), {root,rig} = figure
  const marks = createMarks(ctx,figure.mag)
  figure.gun.add(marks.flash)
  figure.flash = marks.flash
  // Told of every round he fires: where it went.
  const fired = [], shoot = marks.shot
  marks.shot = (muzzle, at) => { shoot(muzzle,at); for (const f of fired) f(at,muzzle) }
  const player = {motor,down:false,struck:(damage,man,how) => { if (film?.on || last?.on || coda?.on || squad.guard > 0) return; gear.stung(); battle.struck(gear.shield(drive.struck(damage,man),how),man) }}
  const ground = createGround(motor.geo,motor.feet,HILLS), material = steel(ctx)
  const loot = createLoot(ctx,material,{first:{gun:figure.shapes.gun,steel:figure.steel},plain})
  // What heals, among what lies about, as the fight and the marks have it.
  const kits = {get list() { return loot.list.filter(l => l.kind === 'bandage' || l.kind === 'medkit') },get carried() { return gear.pouch.now.bandage+gear.pouch.now.medkit },add:(at, kind = 'bandage') => loot.add(kind,at),clear() {}}
  // All who play together: alone, till others join (squad/).
  const crew = createCrew({motor,player,ground,arms,survey:() => createGround(motor.geo,motor.feet,HILLS)})
  const far = (name,at,away) => {
    if (name === 'distant' && away < 80) score.shot()
    const near = Math.max(0,1-away/95), l = Math.hypot(at.x-ctx.camera.position.x,at.z-ctx.camera.position.z) || 1
    const side = ((at.x-ctx.camera.position.x)*Math.cos(lens.yaw)-(at.z-ctx.camera.position.z)*Math.sin(lens.yaw))/l
    say(name,near,side*Math.min(1,l/6))
  }
  const foes = createFoes(ctx,kit,{ground,player,marks,say:far,crew,steel:material})
  const camps = sites.length ? createCamps(ctx,{motor,foes,ground,sites,crew,about:endless ? null : chapter.about,ours:endless ? 0 : sites.length-(chapter.held ? 0 : 1)-(chapter.outposts?.length ?? 0),skill:endless ? .8 : .744+.036*chapter.number,on:(name,c,more) => {
    if (name === 'taken') grow()
    if (name === 'blown') { wrecks.burst(new T.Vector3(more.x,-18.4,more.z),1.6,0); return }
    // Those who come to win it back are the story's; in the war for the
    // posts there are always more on their way.
    if (name === 'rush') { if (endless || battle.state !== 'calm') return; battle.heard(name,c); return battle.call(forceFor(more,crew.list.length)) }
    battle.heard(name,c,more)
  }}) : null
  const battle = createBattle({ctx,motor,lens,foes,ground,kits,player,say,story:!endless,camps,crew})
  drums.use(ground,motor.feet)
  const blaze = createBlaze(ctx), wrecks = createWrecks({ctx,motor,lens,foes,player,drums,blaze,hit:battle.hit,say})
  // What those of the enemy who throw grenades throw with (roles.js).
  foes.arm({trace:(o,way,most) => rifle.trace(o,way,most),burst:(...o) => wrecks.burst(...o)})
  // Boats of the chapter's own, beside those of the city's moorings.
  if (!endless) ctx.moorings = [...ctx.moorings ?? [],...chapter.boats ?? [],...berths(chapter)]
  const cars = createDrive({ctx,motor,lens,arms,foes,player,wrecks,drums,solids:kerb,battle,say,voice,wheel:!endless && !!chapter.wheel})
  const drive = withBoats(cars,createBoats({ctx,kit:kit.boats,motor,lens,arms,player,cars,wrecks,blaze,solids:hulls,battle,voice}))
  crew.drive = drive
  // How he stands is settled before he moves, whatever he is in.
  const stance = createStance({low:arms.low,motor,arms}), go = motor.step
  motor.step = (t, dt, input = {}, yaw = 0, pitch = 0) => { if (dt > 0) stance.step(dt,input,yaw); return go(t,dt,input,yaw,pitch) }
  cars.crew = crew
  rifle.use(motor,lens,marks,foes,battle.hit,(at,power) => tanks.struck(at,power) || camps?.hit(at,power) || drive.boats.hit(at,power) || wrecks.struck(at,power))
  const loud = (name, at, reach) => {
    const eye = ctx.camera.position, d = at.distanceTo(eye), l = Math.hypot(at.x-eye.x,at.z-eye.z) || 1
    if (d < reach) say(name,1-d/reach,((at.x-eye.x)*Math.cos(lens.yaw)-(at.z-eye.z)*Math.sin(lens.yaw))/l*Math.min(1,l/6))
  }
  // Walls and stores that only TNT brings down, and shields he sets up.
  const breaks = createBreaks(ctx,hurdles,{slots:barred,blaze,on:b => {
    if (story && !squad.following) story.now.broken[b.id] = 1
    loud('crash',point.set(b.x,b.y+1,b.z),160)
    battle.news = {head:b.done ?? 'Đã phá được',line:'',time:2.4}
  }})
  const covers = createCovers({ctx,material,slots:stood,below:(x,y,z) => motor.feet.below(x,y,z,2.4)?.y ?? null,
    free:(x, y, z, yaw) => [-.8,0,.8].every(u => { const a = x+Math.cos(yaw)*u, b = z-Math.sin(yaw)*u; return !motor.geo.query(a-.12,b-.12,a+.12,b+.12,[],y+.3,y+COVER.h).some(s => s.player !== false && motor.geo.overlap(s,a,b,.1)) }),
    burst:c => loud('crash',point.set(c.x,c.y+.6,c.z),60)})
  // What a rifle does little to (tank.js).
  const tanks = createTanks(ctx,armoured,{slots:hulks,geo:motor.geo,crew,foes,wrecks,blaze,marks,loud,covers:() => covers.list,tell:(head,line,time) => { battle.news = {head,line,time} },
    on:t => { if (story) story.now.broken[t.id] = 1; battle.news = {head:'Đã phá hủy xe tăng',line:'',time:3} }})
  foes.felt = (at,man) => covers.struck(at,man.high ? MARKSMAN : ROUND)
  wrecks.felt = (at,size,foe) => { if (!foe) { camps?.blast(at,size); breaks.blast(at,size); locks?.blast(at,size); tanks.blast(at,size) } covers.blast(at,d => harm(d,size)) }
  // The story keeps to the streets: no place of its is picked indoors.
  const streets = Object.create(ground,{paved:{value:(i,j) => !houses.some(r => indoors(r,i,j,1.5)) && ground.paved(i,j)}})
  // The story, and what of it is in the city.
  // Nor close by a post of the enemy's, whose guards would have him there.
  const clear = Object.create(streets,{paved:{value:(i,j) => !sites.some(s => Math.hypot(s.x-i,s.z-j) < (s.r ?? 10)+42) && streets.paved(i,j)}})
  const spots = createSpots(clear)
  const props = endless ? null : createProps(ctx), chalk = !endless && chapter.chalk ? createChalk(ctx,chapter.chalk) : null, refuge = chalk && chapter.beats.some(b => b.kind === 'hide') ? createRefuge({doors:chapter.chalk,motor,lens,player}) : null, traces = !endless && chapter.traces ? createTraces(ctx,chapter.traces) : null, friends = [chapter.friend,...chapter.friends ?? []].filter(f => f && !endless).map(f => createFriend(ctx,f))
  const barricades = createPosts(ctx,works)
  // A chapter's own doings, if it has any: scene(env) → {step(dt, now), reset()}.
  // `glow`: what lights men up at night there, [x, y, z, strength].
  if (chapter.glow) (ctx.beacon ??= {value:new T.Vector4()}).value.fromArray(chapter.glow)
  // Set below, once there is something to leave: his own gun, or a rare one.
  const spoil = (id, tell) => gear.spoil(id,tell)
  // Where a beat's place is.
  const pick = (b,lots) => b.indoors ? pickHouse(b.house ? houses.filter(r => r.plan === b.house) : anew(chapter.houses ?? open_),motor.position,lots) : b.on ? {x:b.on[0],y:b.on[2] ?? -19.2,z:b.on[1]} : b.spot ? {...out(sites.find(s => s.id === b.post),...b.spot),y:-19.2} : spots.pick(b.place,b.far,motor.position)
  const locks = endless ? null : createLocks(ctx,{chapter,houses,slots:bolted,crew,motor,foes,ground,battle,say,loud,blaze,loot,pick})
  // Of the city's houses one the squad has not been by: no one was held there.
  const anew = list => { const rest = list.filter(h => !locks?.knows(h)); return rest.length ? rest : list }
  if (locks) drums.keep((x,z) => !locks.before(x,z))
  const scene = !endless && chapter.scene ? chapter.scene({chapter,ctx,kit,drive,motor,lens,arms,player,ground,foes,battle,camps,marks,props,say,far,wrecks,blaze,rifle,crew,spoil,tanks,loot,loud,fired,figure:() => figure,gear:() => gear,last:chapter.lastShot ? createLastShot({voice,lens}) : null}) : null
  // What the enemy has laid on the way there (story/traps.js, trap-zones.js).
  const traps = !endless && ZONES[chapter.number]?.length ? createTraps(ctx,{zones:ZONES[chapter.number],beats:chapter.beats,crew,marks,wrecks,battle,foes,say,gear:() => gear}) : null
  const tally = {kills:0,heads:0}
  let start = null, spoken = 0, beat = -1, film = null, last = null, coda = null, stored = false
  // The pictures of the end are fetched from the last thing on that there is to
  // do, with some talk still to come: not a byte of them any sooner.
  const soon = endless ? 0 : chapter.beats.findLastIndex(b => b.kind !== 'talk')
  const begun = !endless && !!running(chapter.number)
  // Alone, and hours after he last played: where he was (story/recap.js), once.
  let back = begun && away()
  const story = endless ? null : createDirector(chapter,{
    pick,
    // Asked for by the squad itself (a choice, `back`): as after a fall, but
    // nobody fell.
    again:() => { squad.redo = battle.again = true },
    boss:() => scene?.boss?.share ?? 1,passed:name => patrols.passed(name),hunted:() => battle.state !== 'calm' || !!camps?.engaged || patrols.engaged,cleared:place => patrols.cleared.has(place) || !!locks?.passed(place) || !!scene?.down?.(place),late:() => { battle.lose(); battle.news = null },fight:battle.call,ease:battle.ease,enough:battle.enough,waiting:() => !foes.hunters,stranded:() => battle.stranded,saga:() => brought(chapter.number),run:of => of ? run(chapter.number,of) : running(chapter.number),quarry:b => quarry?.state(b),progress:() => ({beaten:battle.beaten,share:battle.share}),
    held:post => camps.list.find(c => c.id === post).owner === 'mine',taken:post => camps.list.find(c => c.id === post).share,won:() => !['fight','gap','lost'].includes(battle.state),
    // Nor with a tank against them, or cars after them and those who got off.
    quiet:() => battle.state === 'calm' && !camps?.engaged && !patrols.engaged && !player.down && !tanks.boss && !quarry?.cars?.some(h => !h.flees) && !quarry?.afoot?.length,
    spot:() => ({position:motor.position.toArray(),yaw:lens.yaw,pitch:.04})})
  const gear = createOrdnance({covers,breaks:{near:(x,z) => breaks.near(x,z) ?? locks?.near(x,z) ?? null},tanks,ctx,keep:trial.on || endless ? null : shelves(chapter.number === 1),later:!trial.on && !endless && chapter.number > 1,motor,lens,arms,rifle,figure,foes,wrecks,blaze,ground,battle,player,story,loot,material,plain,say,loud,among:() => strength(crew),
    crates:[...sites,...works].filter(w => w.stack !== false).map(s => ({...out(s,4.2,-1.7),y:-19.2+(s.y ?? 0)}))})
  const patrols = battle.prowl = createPatrols({foes,ground:streets,motor,camera:ctx.camera,crew,battle,camps,say,wrecks,rooms:houses,skill:.7+.035*chapter.number})
  locks?.link({patrols,rooms:scene?.rooms})
  // Whoever runs from them (quarry.js), or comes after them by car (hounds.js).
  const quarry = endless ? null : hasHounds(chapter) ? createHounds(ctx,{chapter,kit,marks,motor,crew,foes,drive,wrecks,battle,blaze,say,skill:.7+.035*chapter.number}) : createQuarry(ctx,{chapter,kit,marks,motor,crew,foes,boats:drive.boats,battle,blaze,say})
  battle.fallen = man => gear.dropped(foes.following && camps?.commander(man) ? {...man,chief:true} : man)
  const objects = camps ? createTaskProps(ctx,{camps,sites,blaze,loud}) : null
  // A chapter with the city's power cut.
  const blackout = !endless && chapter.power ? createBlackout(ctx,chapter.power,{lens,marks,fired,say,sites,foes,geo:motor.geo,crew,loud,light:camps?.light,tell:(head,line) => { battle.news = {head,line,time:3.6} }}) : null
  // The houses that stand open, and who is in them (rooms/).
  const open = createRooms(ctx,houses), guests = createGarrisons({foes,motor,ground,gear,battle,camps,crew,say,skill:endless ? .8 : .684+.036*chapter.number})
  // Those who sit bound, and what it costs to hit them.
  const held = story && friends.length ? createHeld({crew,foes,battle,say,marks,wrecks,fired,geo:motor.geo},{held:now => friends.map(f => f.held(now)).filter(Boolean),speaks:chapter.number !== 10}) : null
  // Who is to be brought out, and may be lost by the squad's own fire.
  const ward = story && chapter.ward ? createWard(ctx,chapter.ward,{motor,crew,foes,battle,marks,wrecks,fired,geo:motor.geo,say}) : null
  const guide = createGuide({geo:motor.geo,feet:motor.feet,hills:HILLS,motor,story,battle,arms,ctx,tanks,quarry,seen:() => scene?.seen?.(story.now) ?? []})
  radar.read = () => [...breaks.marks(motor.position),...squad.marks(),...scene?.marks?.() ?? [],...guide.marks(),...guests.marks(),...ward?.marks() ?? [],...tanks.marks(),...camps?.marks() ?? [],...traps?.marks() ?? [],...battle.marks()]
  radar.key = 'M'
  // He is given more with every chapter, or every post taken (growth.js).
  function grow() {
    const n = endless ? 1+camps.list.filter(c => c.owner === 'mine').length+4*(camps.round-1) : chapter.number
    // Five posts are worth about as much as ten chapters.
    const {health,rounds,grenade,rocket,fire,smoke,flash,medkit,tnt,cover} = gradeOf(endless ? 1+(n-1)*1.8 : n)
    battle.tough = trial.tough*health/100
    foes.whole = trial.tough*health
    foes.hardy = gear.rack.hardy = hardyOf(endless ? 1+(n-1)*1.8 : n)
    battle.shots = n > 5 || endless && n > 3 ? 4 : 3
    if (gear.rack.size !== rounds) {
      gear.rack.grade(rounds)
      if (arms.gun.id === 'rifle') arms.rounds = arms.size = rounds
    }
    Object.assign(gear.pouch.most,{grenade,rocket,fire,smoke,flash,medkit,tnt,cover})
  }
  grow()
  // A house where someone is held: its own men are elsewhere; he is sent to the
  // door, then to them; and the line on top says which house it is.
  let door = null, noted = false, asked = false
  function lodge(now) {
    for (const [name,at] of Object.entries(now.places)) if (at.house) guests.lent(at.house,patrols.cleared.has(name))
    const at = story.place, r = at?.house && houses.find(r => r.plan === at.house)
    if (!r) { if (door) story.toward = door = null; if (noted) { now.note = ''; noted = false } return }
    const within = inHouse(r,motor.position), left = patrols.teams.reduce((n,t) => n+((t.of ?? t.place) === story.beat.place ? t.n : 0),0)
    story.toward = door = within ? null : doorOf(r,motor.position,door)
    if (squad.following) return
    noted = true
    now.note = 'Trong '+r.name.toLowerCase()+(left ? ' · còn '+left+' tên canh' : '')
  }
  // And if the house is shut: to who has the key, to the key, to the door.
  function bolt(now) {
    const to = locks.toward(now,story.beat), text = locks.words(now,story.beat)
    if (to !== undefined) story.toward = to
    if (squad.following) return
    if (text) now.note = text
    else if (asked && !noted) now.note = ''
    asked = !!text
  }
  // The task whose start he has his things kept from (gear.remember).
  let task = null, among = ''
  const ease = createEase()
  // A line is told: said, if someone has spoken it, after the click of the
  // radio if that is how it comes. Whoever joins in the middle of it reads.
  function speak(line) {
    speech.stop()
    if (!line) return
    const {who,text,left,low} = line, long = lengthOf(who,text), here = hereOf(who,text)
    // Before a line that is spoken nothing crackles: the words are to be heard.
    if (!(speech.on && (here || long)) && (text || !story.beat?.tune)) say(text ? 'squelch' : 'static')
    if (long && left > long-.45) speech.say(who,text,{low})
  }
  function tell(dt) {
    // How many of them come at a time is settled between one team and the next.
    const team = [battle.state,battle.part,battle.extra,battle.wave,story?.now.at].join()
    if (team !== among) { among = team; foes.fewer = ease.fewer; for (const c of crew.list) c.fresh = false }
    foes.lean = ease.lean
    if (!story) return
    const {now} = story
    start ??= ctx.summit
    // One machine runs the story; the others are told of it.
    battle.duel = foes.duel = story.beat?.kind === 'boss' || !!story.beat?.rival
    const us = crew.list.map(c => ({id:c.id,x:c.position.x,y:c.position.y,z:c.position.z,down:c.down || c.away,fresh:c.fresh}))
    if (!squad.following && !crew.idle && (!film?.on || film.alone && crew.list.length > 1)) { story.step(dt,us); appoint(story,us) }
    const from = now.save?.at ?? null
    if (from !== task && !now.done) { task = from; battle.falls = 0; if (from !== null) gear.remember() }
    // Where the next start is: the last beat kept, or the first street.
    ctx.summit = now.done ? start : now.save?.spot ?? start
    if (now.said !== spoken) { spoken = now.said; speak(now.line) } else if (!now.line && speech.busy && !film?.on && !coda?.on && !last?.on) speech.stop()
    speech.soft = [...squad.voice?.mates.keys() ?? []].some(squad.voice?.speaks)
    if (now.at !== beat) { const late = beat < 0; beat = now.at; played(); if (back) { back = false; if (!hall?.code) squad.told?.(recapOf(now,story.beat?.goal ? story.beat : chapter.beats.find(b => typeof b.goal === 'string'),{number:chapter.number,back:true})) } if (story.beat?.tune && !now.done) say('tune',story.beat.tune); if (now.done) { battle.clock = 0; remember(chapter.number,now.facts); run(chapter.number,null); last?.begin(now.facts,{late}); coda?.begin(now.facts,{late}) } else if (story.beat?.goal) say('goal') }
    // The card waits for the last passage (story/last.js), his own: that the
    // lead has done with his is no matter.
    last?.tick(dt)
    // And for what his choice has cost (story/closing.js), which all see together.
    if (now.done) coda?.tick(dt); else if (now.at >= soon) { coda?.ready(now.facts,dt); last?.ready(now.facts) }
    if (now.done) battle.clock = last?.on || coda?.on ? 0 : battle.clock+dt
    props.step(dt,chapter.beats,now,motor.position)
    chalk?.step(now,story.beat)
    refuge?.step(now,story.beat)
    traces?.step(dt,now,motor.position)
    for (const f of friends) f.step(dt,now,motor.position,ctx.camera.position,drive.boats)
    // The doors first: nobody is put at a house before it is shut.
    locks.step(dt,now)
    patrols.step(dt,now,story.beat,story.place)
    lodge(now)
    held?.step(dt,now)
    ward?.step(dt,now)
    breaks.step(dt,now.broken,now)
    tanks.step(dt,now,story.beat)
    quarry?.step(dt,now,story)
    blackout?.step(dt,now,story.beat)
    if (squad.following) scene?.watch?.(dt,squad.scene(),now,story)
    else scene?.step(dt,now,story)
    traps?.step(dt,now,!squad.following)
    bolt(now)
    if (barricades.length) barricades[0].time.value += dt
  }
  // His own fall, and where he stood when he went down.
  const fall = createFall(rig), rest = {on:false,p:new T.Vector3(),yaw:0,floor:0}
  function fallen(dt) {
    if (!rest.on) {
      rest.on = true
      rest.p.copy(root.position)
      rest.yaw = root.rotation.y
      root.updateMatrixWorld(true)
      rest.floor = motor.feet.below(rest.p.x,rest.p.y+.3,rest.p.z,30)?.y ?? rest.p.y
      const back = turn.copy(root.quaternion).invert()
      fall.start(point.copy(motor.velocity).applyQuaternion(back),eyes.copy(battle.last.way).applyQuaternion(back).multiplyScalar(2.1),
        wrists[0].copy(rig.out.spots[rig.id.spine_03]),() => rest.floor-rest.p.y)
      figure.mag.visible = false
      rest.begin = true
    }
    root.position.copy(rest.p)
    root.rotation.y = rest.yaw
    root.updateMatrixWorld(true)
    if (fall.age > 6) return
    fall.step(dt)
    for (const [i,bone] of figure.body.skeleton.bones.entries()) bone.matrixWorld.copy(rig.out.matrices[i])
    fall.drop(figure.gun.matrix,dt,rest.begin)
    rest.begin = false
    figure.shade.matrix.copy(figure.gun.matrix)
    figure.gun.matrixWorldNeedsUpdate = figure.shade.matrixWorldNeedsUpdate = true
    root.updateMatrixWorld(true)
  }
  figureShadows.add(figure.body)

  const feet = [new T.Vector3(),new T.Vector3()], eyes = new T.Vector3(), wrists = [new T.Vector3(),new T.Vector3()]
  const point = new T.Vector3(), turn = new T.Quaternion()
  let inside = false, tick = 0, up = true
  const squad = createSquad({hall,film:() => film,start:() => start,ctx,kit,ground,mode:modeOf({endless,chapter:chapter.number,trial:trial.on}),crew,motor,lens,arms,foes,battle,camps,story,scene,gear,wrecks,drive,guests,patrols,tanks,quarry,ward,player,marks,far,say,figure,fired,
    within:() => inside,clock:() => tick,rest:() => last?.left ?? 0,coda:() => coda})
  // What is shown before the chapter begins (film/); not where chapters are
  // tried out, unless the address asks for it.
  const asked1 = globalThis.document ? new URLSearchParams(location.search).get('phim') : '0'
  if (story) film = createFilm({ctx,early:ctx.intro,kit,plain,figure,wrecks,drive:cars,boats:drive.boats,motor,lens,squad,crew,story,chapter,say,begun,asked:asked1,off:asked1 === '0' || trial.on && asked1 === null,
    play:act => voice.play?.(act),speech:() => voice.speech ?? null,sound:() => voice.sound?.() ?? 'off',mouse:on => voice.mouse?.(on),facts:() => recall(chapter.number-1),music:() => !!score.playing,look:() => squad.looks.look()})
  // Whoever comes there without having taken the camp under it (a run gone on
  // with, one tried out) has it empty as well.
  const leave = c => { if (c.owner === 'foe') Object.assign(c,{owner:'mine',men:0,guards:0,teams:0,team:-1,few:0,share:1,alert:false,bare:true,held:false,card:null,chief:-1}) }
  if (story && chapter.passage) last = createLast({ctx,motor,lens,crew,squad,speech,clear() { if (squad.following) return; camps?.list.forEach(leave); for (const m of foes.men) if (m.on && !m.dead) foes.dismiss(m) },ready() { if (drive.on) drive.leave(); if (player.down) battle.rise() },over() { squad.past() }})
  if (story) coda = createClosing({chapter:chapter.number,squad,crew,speech,play:act => voice.play?.(act),mouse:on => voice.mouse?.(on)})
  // A film that is about to be shown is not to be a mute one. Its voices are asked
  // for at once, beside the last of the loading, and that is not over without
  // them (main.js), but for `most` seconds. Not for one who comes into the middle.
  const voiced = film?.on && speech.on && !(hall?.begun && hall.newcomer) ? speech.fetch(['film']) : null
  speech.first = most => voiced && Promise.race([voiced,new Promise(done => setTimeout(done,most*1000))])
  // The devices and sheets of the riddles; made with the read-outs (status).
  let riddles = null
  // The music: what goes on, how that feels, and so what is played.
  const toneOf = n => bridgeTone((BRIDGES[n] ?? []).filter(l => met(l[2],recall(n-1)))), filmed = !story || chapter.number === 1 ? 'film' : toneOf(chapter.number)
  const feel = createWatch({battle,camps,patrols,guests,foes,story,chapter:chapter.number,film:() => film?.on ? filmed : coda?.on || coda?.told ? 'sorrow' : last?.on && !last.hush ? last.mood : null,hush:() => !!last?.hush || !!film?.reel,open:() => riddles?.open}), keeper = createKeeper()
  fired.push(score.shot)
  function play(dt) {
    const said = speech.due < SOONER || speech.soft
    // The next chapter's, once this one is over: before its card, while nobody fights.
    if (story?.now.done && !stored && chapter.number < 10) { stored = true; larder.lay(stock(chapter.number+1,{...heard(),film:toneOf(chapter.number+1)}),true) }
    score.step(dt,{mood:keeper(dt,moodOf(feel(dt))),talk:!!story?.now.line || speech.busy || said,said,quiet:voice.radio?.()})
  }
  const dipped = [true,true]
  // The keys, each when it is first of use. `wanted`: only one who plays with
  // them is told (main.js).
  const lessons = createLessons()
  lessons.moment = createMoment({motor,arms,battle,gear,foes,squad,drive,ctx,crew,story,power:!!blackout,recall:() => lessons.recall,goal:() => guide.goal,input:() => input})
  lessons.busy = () => !!film?.on || !!last?.on || squad.waiting
  let input = {}, pressed = false, landed = 0, sink = 0, height = null
  const pose = {speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0}

  function update(t, dt, speed, first, action) {
    tick = t
    if (dt) { squad.step(dt); film?.tick(dt); play(dt) }
    // Helped up, he starts from where he lies.
    if (!player.down && !up) { rest.on = false; first = true; lens.fallen = false }
    up = !player.down
    if (player.down && drive.on) { drive.leave(); root.position.copy(motor.position); root.rotation.y = motor.yaw }
    // At the wheel, or with the rifle in, he is inside; so he is in a door.
    const within = !!refuge?.on || !drive.afloat && (drive.steering && !(drive.armed && arms.ready) || drive.riding && !arms.ready && arms.reload < 0)
    inside = within
    root.rotation.set(player.down ? 0 : -arms.low.slope,root.rotation.y,0,'YXZ')
    if (player.down && dt) {
      fallen(dt)
      figure.body.visible = figure.gun.visible = true
      battle.step(t,dt,input)
      drive.step(dt)
      gear.after(dt)
      wrecks.step(dt)
      objects?.step(dt,motor.position)
      // The fight goes on while the others can still help him.
      if (battle.state !== 'lost') { open.step(dt,motor.position); guests.step(); tell(dt); guide.step(dt) }
      squad.send(dt)
      marks.draw(dt)
      ctx.flash.value = marks.burn
      return
    }
    // While a grenade is in his hand, or the launcher up, the rifle is silent.
    const asked = dt ? gear.ready(dt,input) : input
    if (dt) rifle.hold(dt,asked)
    const yaw = root.rotation.y
    // A kerb or a stair taken in one tick is drawn over a few.
    const y = root.position.y, ground = action.mode === 'ground' || action.mode === 'land'
    if (first || height === null) { sink = 0; landed = 0 }
    else if (ground && Math.abs(y-height) < .62) sink = T.MathUtils.clamp(sink+height-y,-.5,.5)
    height = y
    sink *= Math.exp(-15*dt)
    root.position.y = y+sink
    drive.boats.mount(root)
    root.updateMatrixWorld(true)
    pose.speed = speed
    pose.back = action.back
    pose.twist = action.twist
    pose.mode = action.mode
    pose.vy = motor.velocity.y
    pose.push = action.push
    pose.yaw = T.MathUtils.clamp(wrap(lens.yaw+Math.PI-yaw),-1.9,1.9)
    pose.pitch = lens.pitch
    pose.ready = arms.ready
    pose.sights = arms.sights
    pose.kick = arms.kick
    pose.reload = arms.reload
    pose.tuck = arms.tuck
    pose.seat = drive.boats.sitting
    pose.crouch = arms.low.crouch
    pose.prone = arms.low.prone
    pose.side = arms.low.lean
    gear.steady(pose)
    // At rest he looks where the player does, as far as a neck turns.
    pose.glance = Math.abs(pose.yaw) < 1.7 ? T.MathUtils.clamp(pose.yaw,-.75,.75)*.6 : 0
    const hit = action.mode === 'land' && action.age < .02 ? 1 : 0
    pose.impact = hit && !landed ? action.impact : 0
    landed = hit
    pose.point = arms.ready ? root.worldToLocal(point.copy(arms.point)) : null
    if (film?.on) film.pose(pose)
    root.updateMatrixWorld(true)
    const out = figure.step(pose,dt,first || !!film?.fresh)
    arms.up = out.state.ready*(1-out.state.tuck*.0)
    root.updateMatrixWorld(true)
    if (dt) {
      rifle.step(dt,gear.weapon !== 'rifle' ? {...asked,trigger:false} : asked,figure.gun.matrixWorld,figure.mag.matrixWorld)
      battle.step(t,dt,input)
      drive.step(dt)
      wrecks.step(dt)
      objects?.step(dt,motor.position)
      open.step(dt,motor.position)
      guests.step()
      tell(dt)
      guide.step(dt)
      marks.draw(dt)
    }
    ctx.flash.value = marks.burn
    ctx.drench.value = action.mode === 'swim' ? 1 : Math.max(0,ctx.drench.value-dt*.03)
    for (let k = 0; k < 2; k++) {
      feet[k].copy(out.soles[k]).applyMatrix4(root.matrixWorld)
      wrists[k].copy(out.spots[k ? rig.id.hand_r : rig.id.hand_l]).applyMatrix4(root.matrixWorld)
    }
    feet.contact = out.strike
    // A hand going in throws up a little water.
    const swims = action.mode === 'swim' && speed > 1.2
    for (let k = 0; k < 2; k++) {
      const under = wrists[k].y < action.water
      if (dt && swims && under && !dipped[k]) drive.boats.splash?.(wrists[k].x,wrists[k].z,.34,action.water)
      dipped[k] = under
    }
    eyes.copy(out.spots[out.head]).applyMatrix4(root.matrixWorld)
    eyes.y += .08
    figure.body.visible = figure.gun.visible = !lens.close && !within
    if (lens.close || within) figure.mag.visible = false
    figure.shade.visible = !within
    if (dt) { gear.step(dt,out); squad.send(dt) }
    if (film?.on) film.show(dt)
  }
  const actor = {root,update,wear() {},feet,eyes,wrists,action:motor.action,limits:null,wallContacts:undefined,
    cadence:0,pace:{peak:0,reward:0},outfit:null,dancing:false,toggleDance() {},playDance() {},flipDance:() => 0,travel:0,pattern:() => null}
  feet.act = null
  feet.stroke = 0
  // Where a chapter has him start, and whether by night (main.js).
  const opening = endless || trial.at ? {at:trial.at} : {at:chapter.start ?? null,from:chapter.from ?? null,dark:!!chapter.dark}
  // C and Z.
  const lower = what => {
    if (player.down || battle.state === 'won' || drive.on) return
    if (stance.ask(what,lens.yaw)) { if (arms.low.stance) say('rustle') } else if (what === 'prone' && motor.action.mode === 'ground') battle.news = {head:'Không đủ chỗ để nằm',line:'',time:1.2}
  }
  return {lessons,breath:ease.frame,get film() { return film },hush(on) { speech.hold(on); score.hold(on) },get over() { return (battle.state === 'lost' || battle.state === 'won' || !!story?.now.done) && !last?.on && !coda?.on && battle.clock > 1 },get covered() { return !!coda?.covered },get coda() { return coda },lower,opening,actor,player,motor,lens,arms,rifle,voice,figure,battle,foes,ground,kits,wrecks,drums,drive,speech,camps,open,guests,patrols,breaks,locks,covers,tanks,quarry,ward,traps,marks,story,scene,tally,gear,guide,pack:camera => createGearHud(gear,motor,camera,{low:arms.low,lower,get hid() { return !!lens.peep }},foes.men),dash:() => createDash(drive),squad,crew,status:(camera,again) => { squad.restart = again; const status = createStatus(battle,foes,kits,motor,lens,camera,again,story,tally,gear.rack.size,scene?.boss,guide,squad,tanks,lessons); if (story) riddles = createRiddles({story,squad,crew,battle,motor,lens,drive,say,voice},status); return status },
    mates:camera => createSquadHud(squad,battle,motor,camera),
    // What the player asks this tick, before the motor moves.
    read(next) {
      film?.read(next)
      // Down, a fresh press once the card is up starts again (status.js).
      const press = !!next.trigger
      last?.read(next)
      coda?.read(next)
      const over = battle.state === 'lost' || !!story?.now.done || battle.state === 'won'
      const still = player.down || battle.state === 'lost' || !!story?.now.done && !last?.free || battle.state === 'won'
      // Not at a chapter's end: whoever still fires then would have all play it
      // anew. Without a keyboard the same press goes on.
      if (over && !last?.on && !coda?.on && press && !pressed && battle.clock > 2.4) { if (!story?.now.done) battle.again = true; else if (!lessons.wanted?.()) battle.onward = true }
      pressed = press
      if (last?.on) arms.ready = arms.sights = false
      if (still) { arms.ready = arms.sights = false; for (const key of ['x','y','jump','jumpDown','run','walk','trigger','sights','nade','knife','use','seat']) next[key] = 0 }
      arms.down = player.down
      next.lean ||= gear.leaning || 0
      squad.read(next)
      riddles?.read(next)
      if (!player.down) scene?.hands?.(next)
      gear.away = arms.away = !!drive.on || !!last?.on
      squad.stowed = gear.stowed = !!last?.wall
      // One hand on the wheel he shoots the worse the faster he goes.
      arms.jolt = drive.steering ? .006+.0005*drive.speed : 0
      gear.read(next)
      // In a car his hands are on the wheel; in another seat he has the rifle.
      if (drive.on) {
        gear.hold('rifle')
        next.knife = 0
        gear.held = false; gear.wind = 0; gear.aid = null
        next.throw = next.nade = next.run = 0
        if (!drive.armed) next.trigger = next.sights = 0
      }
      input = next
    },
    reset() { input = {}; height = null; speech.stop(); guide.reset(); rest.on = false; lens.fallen = false; rifle.reset(); stance.reset()
      const {kills,heads} = battle, redo = !!squad.redo, down = redo || battle.state === 'lost' || player.down, done = story?.now.done
      const won = battle.state === 'won'
      battle.reset({fell:down,won})
      held?.reset()
      ward?.reset()
      guests.reset(won || !!done || !!story && story.now.at < 0)
      grow()
      patrols.reset(!story || !!done || story.now.at < 0,down)
      // Back at the start of a task: the cars and boats they took stay where
      // they left them. For a chase all lie ready again.
      const again = !!story && !done && story.now.at >= 0 && !!story.now.save, spot = story?.now.save?.spot.position
      const stay = again && chapter.beats[story.now.save.at].kind !== 'chase' && chapter.beats[story.now.at]?.kind !== 'chase'
      drive.reset(stay,spot)
      wrecks.reset(stay)
      // The first chapter over again begins as the first time.
      if (done && chapter.number === 1 && !squad.following) gear.strip()
      if (!again) task = null
      gear.reset(won,down && !won,again)
      traps?.reset()
      up = true
      squad.reset()
      film?.reset(!!done)
      last?.reset()
      coda?.reset()
      quarry?.reset()
      locks?.reset(!!done || !!story && story.now.at < 0)
      if (!story) return
      if (squad.following) { breaks.restore(story.now.broken,story.now); tanks.reset(story.now); spoken = story.now.said; if (story.now.done) tally.kills = tally.heads = 0; else { tally.kills += kills; tally.heads += heads }; scene?.reset?.(story.now); beat = -1; return }
      // Back at the last beat kept, or at the first once the chapter is over.
      if (done || story.now.at < 0) { story.restart(); blackout?.reset(); camps?.reset(); spots.reset(); tally.kills = tally.heads = 0 }
      else { tally.kills += kills; tally.heads += heads; locks.back(story.now); story.back(crew.list.length,down && !redo) }
      breaks.restore(story.now.broken,story.now)
      tanks.reset(story.now)
      scene?.reset?.(story.now)
      beat = -1
    }}
}
