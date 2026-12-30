// Where the player is to go: the pin and the line on both maps, and the
// arrow over it on the screen (status.js). `seek()` says what is asked now.
import {createTrail} from './trail.js'
import {goalOf,mopping,unwiped} from './story/director.js'
import {sheltered} from './story/refuge.js'

// How far off the line he may be before another is drawn, in metres; how
// near the goal needs no line; and seconds between two looks at it.
const ASTRAY = 24, THERE = 14, LOOK = .12, AGAIN = 2.5

// Where the player must go now, or null: {x, y, z, name, arrow, way}, of
// which `arrow` and `way` say whether it is shown on the screen and by a
// line. While he fights only the pin on the maps is left, at `last`.
export function seek({story, battle, p, tanks = null, quarry = null}, last = null) {
  if (!story) {
    const c = battle.camp
    return c && {...post(c,battle,p),name:'Chiếm '+c.name}
  }
  const {beat, now} = story
  if (!beat || now.done) return null
  if (beat.kind === 'talk' || beat.kind === 'choose') return null
  // Someone who runs is where he is; no line is drawn to him (`runs`).
  // To be kept up with by boat he has to find one first.
  if (beat.kind === 'chase' && quarry?.board) { const {x,y,z} = quarry.board; return {x,y:y+2.4,z,name:quarry.goal,arrow:true,way:false,runs:true} }
  if (beat.kind === 'chase') { const q = quarry?.at; return q ? {x:q.x,y:q.y+2.5,z:q.z,name:quarry.goal ?? beat.goal,arrow:true,way:false,runs:true} : null }
  // Up a tower: the next stairs on the way there, as the chapter knows them.
  const up = story.ahead?.(p)
  if (up) return {x:up.x,y:up.y+2.6,z:up.z,name:up.name ?? beat.goal,arrow:true,way:false}
  // The thing itself is done: what is left is some men.
  if (mopping(beat,now)) return last && {...last,name:goalOf(beat,now),arrow:false,way:false}
  // Of several things to be seen to in any order, the nearest to him.
  if (beat.kind === 'wipe') { const s = nearestOf(unwiped(beat,now),p,last); return s && {x:s.on[0],y:s.on[2]+2.6,z:s.on[1],name:beat.goal,id:s.id,arrow:true,way:true} }
  // Of doors, the one whose turn it is; none while they are after him.
  if (beat.kind === 'hide') { const s = unwiped(beat,now)[0]; return s && !now.hunted ? {x:s.on[0],y:s.on[2]+2.6,z:s.on[1],name:beat.goal,id:s.id,arrow:!sheltered(now,beat,p.x,p.z),way:true} : null }
  const camp = beat.open ? ahead(story,battle,p,last) : beat.post && !beat.place ? nearest(battle.camps?.list ?? [],[beat.post].flat(),p) : null
  if (beat.kind === 'fight' || beat.kind === 'boss') return camp ? {...post(camp,battle,p),name:beat.goal,arrow:false,way:false} : last && {...last,name:beat.goal,arrow:false,way:false}
  if (camp) return {...post(camp,battle,p),name:beat.open ? 'Đánh '+camp.name : beat.goal,id:camp.id}
  // For whoever reads out the rules of a riddle, the place where they are.
  const at = story.toward ?? story.place
  // A tank to be destroyed is where it is.
  const tank = !at && beat.kind === 'break' && tanks?.now
  if (tank) return {x:tank.x,y:tank.y+4.2,z:tank.z,name:beat.goal,arrow:true,way:false}
  if (!at) return null
  if (beat.kind === 'clear' && (battle.prowl?.engaged || battle.guards?.engaged)) return {x:at.x,y:at.y+2.6,z:at.z,name:beat.goal,arrow:!!at.door,way:false}
  // What is held is fought for: the arrow is for whoever has left it.
  const left = beat.kind !== 'hold' || Math.hypot(at.x-p.x,at.z-p.z) > (beat.within ?? 3.4)
  return {x:at.x,y:at.y+2.6,z:at.z,name:beat.goal,arrow:left,way:left}
}
// The one he is on his way to is not lightly changed.
const nearestOf = (list, p, last) => { const off = s => Math.hypot(s.on[0]-p.x,s.on[1]-p.z)*(s.id === last?.id ? .75 : 1); return list.reduce((a,b) => !a || off(b) < off(a) ? b : a,null) }
// Of several posts, to be taken in any order, the nearest still to be had.
function nearest(list, ids, p) {
  const all = list.filter(c => ids.includes(c.id)), left = all.filter(c => c.owner === 'foe'), off = c => Math.hypot(c.x-p.x,c.z-p.z)
  return (left.length ? left : all).reduce((a,b) => !a || off(b) < off(a) ? b : a,null)
}
// Where several places are open at once (story/director.js): those of the
// others that still stand, and which of them all he is sent to. The nearest
// of the small ones, and to the great one once he has gone there by himself
// or no other is left; what he is on his way to is not lightly changed. Where
// there is no great one, first those that the beat asks for.
export const standing = ({beat, now}, battle) => (beat.open ?? []).filter(o => !now.broken[o.id]).map(o => battle.camps?.list.find(c => c.id === o.id)).filter(Boolean)
const CLOSE = 110
export function ahead(story, battle, p, last = null) {
  const main = battle.camps?.list.find(c => c.id === story.beat.post), all = standing(story,battle), must = main ? [] : [story.beat.what].flat(), asked = all.filter(c => must.includes(c.id)), small = asked.length ? asked : all, off = c => Math.hypot(c.x-p.x,c.z-p.z)
  const near = c => c === main ? small.length && off(c) > (last?.id === c.id ? CLOSE+30 : CLOSE) ? Infinity : off(c)*(small.length ? .5 : 1) : off(c)
  return [main,...small].filter(Boolean).reduce((a,b) => a && near(b)*(last?.id === b.id ? .7 : 1) >= near(a)*(last?.id === a.id ? .7 : 1) ? a : b,null)
}
// The other one of two riddles at once, while it is not done.
const other = (story, goal) => { const {now, beat} = story ?? {}; return now?.twin ? [[now.riddle,beat?.place],[now.twin,beat?.twin?.place]].filter(([r]) => !r.done).map(([,name]) => ({...now.places[name],name:goal.name})).filter(at => at.x !== undefined && Math.hypot(at.x-goal.x,at.z-goal.z) > 1) : [] }
// At a post the arrow is over what is to be done there next (tasks.js), or
// over the next of its guards; from afar over the post itself.
function post(c, battle, p) {
  const there = battle.camps.at === c, at = there ? battle.camps.target(c) : c
  const go = !!at && !battle.camps.engaged && (!there || Math.hypot(at.x-p.x,at.z-p.z) > 2.4)
  return {x:(at ?? c).x,y:-19.2+(there && at?.high ? at.high+1.4 : there ? 3.4 : 7.4),z:(at ?? c).z,arrow:go,way:go && !there}
}

export function createGuide({geo, feet, hills, motor, story, battle, arms, ctx = {}, tanks = null, quarry = null, seen = () => []}) {
  const trail = createTrail(geo,feet,hills), p = motor.position
  const guide = {goal:null,way:null,trail,step,marks,reset,quarry,seen,get dim() { return arms.sights }}
  let asked = false
  let key = '', clock = 0, wait = 0, full = null, at = 0, sought = false, reachable = true
  // How far he is from the line, and where on it: at, in points.
  function along() {
    let best = Infinity, x = 0, z = 0, n = 0
    for (let k = 0; k+3 < full.length; k += 2) {
      const ax = full[k], az = full[k+1], dx = full[k+2]-ax, dz = full[k+3]-az, l = dx*dx+dz*dz
      const t = l ? Math.min(1,Math.max(0,((p.x-ax)*dx+(p.z-az)*dz)/l)) : 0, u = ax+dx*t, v = az+dz*t, d = Math.hypot(p.x-u,p.z-v)
      // Of two stretches as near, the one further on.
      if (d <= best+.01) { best = d; x = u; z = v; n = k+2 }
    }
    at = n
    guide.way = [p.x,p.z,x,z,...full.slice(n)]
    return best
  }
  function step(dt) {
    // The maps' ground is made when the first of them is drawn (routes.js).
    if (!asked && ctx.survey) { asked = true; ctx.survey.then(ground => { trail.use(ground); reset() }).catch(() => trail.use(null)) }
    const goal = seek({story,battle,p,tanks,quarry},guide.goal)
    guide.goal = goal
    if (goal?.runs) { key = '-'; full = guide.way = null; return }
    if (ctx.towers && !trail.city) return
    const now = goal ? Math.round(goal.x)+','+Math.round(goal.z) : ''
    if (now !== key) {
      key = now
      full = guide.way = null
      wait = 0
      reachable = !!goal && trail.aim(goal.x,goal.z)
      sought = reachable
    }
    if (!goal || !reachable) return
    if (!goal.way || Math.hypot(goal.x-p.x,goal.z-p.z) < THERE) { guide.way = null; return }
    if ((clock -= dt) <= 0 && full) { clock = LOOK; if (along() > ASTRAY) sought = true }
    if (!sought || (wait -= dt) > 0) return
    const found = trail.find(p.x,p.z)
    // Still being looked for; the old line, if any, stays meanwhile.
    if (found === undefined) return
    sought = false
    // Out on the water or up on a roof: asked again in a while.
    if (!found) { wait = AGAIN; sought = true; if (full && along() > 4*ASTRAY) full = guide.way = null; return }
    full = [...found,goal.x,goal.z]
    along()
  }
  // For the maps (../game/routes/minimap.js).
  function marks() {
    const {goal,way} = guide
    if (!goal) return []
    // The others that are open have a pin too, without a way.
    const more = story?.beat?.open ? [...standing(story,battle),battle.camps.list.find(c => c.id === story.beat.post)].filter(c => c && c.id !== goal.id) : story?.beat?.kind === 'wipe' ? unwiped(story.beat,story.now).filter(s => s.id !== goal.id).map(s => ({x:s.on[0],z:s.on[1],name:goal.name})) : story?.beat?.kind === 'chase' ? quarry?.board && quarry.at ? [{...quarry.at,name:story.beat.goal}] : [] : other(story,goal)
    return [{kind:'goal',x:goal.x,z:goal.z,name:goal.name,way},...more.map(c => ({kind:'goal',x:c.x,z:c.z,name:c.name}))]
  }
  function reset() { key = '-' ; guide.goal = null; full = guide.way = null }
  return guide
}
