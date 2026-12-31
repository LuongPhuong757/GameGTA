// A key is told when it is first of use: one at a time, a few words at the
// top of the picture (status.js), gone once he has done it or after a while,
// and never again on this machine. What he does without being told he knows.
// All the keys together are a page of the pause menu (game/input/guide.js).

// Seconds one stands there; its thanks, once done; and between two of them.
export const SHOWN = 9, THANKS = 1.1, REST = 5
// The moment must last a little: not a hint for what is over as it is read.
const SURE = .35, GONE = 1.2, EVERY = .12
const SHELF = 'swing-soldier-lessons'

/* `when` it is of use and `done` when he does it, of the moment as `momentOf`
   has it. `hot`: it is for a fight, and may come in the midst of one and while
   someone speaks (that is told at the foot of the picture). The first that fits
   comes first. `keys`: a function where they hang on the moment. */
export const LESSONS = [
  {id:'reload',hot:true,keys:['R'],text:'Nạp đạn',when:e => e.armed && !e.loading && e.rounds > 0 && e.rounds <= e.size*.27 && e.left > 0,done:e => e.loading && e.rounds > 0},
  {id:'bandage',hot:true,keys:['5'],text:'Băng bó',when:e => e.health < 60 && e.bandage > 0 && !e.hit && !e.aid && e.foot,done:e => e.aid === 'bandage'},
  {id:'medkit',hot:true,keys:['6'],text:'Dùng túi cứu thương, đứng yên một chỗ',when:e => e.health < 45 && e.medkit > 0 && e.bandage < 1 && !e.hit && !e.aid && e.foot,done:e => e.aid === 'medkit'},
  {id:'help',hot:true,keys:['E'],text:e => 'Tới chỗ '+e.fallen+', giữ để cứu',when:e => !!e.fallen && e.foot,done:e => e.helping},
  {id:'crouch',hot:true,keys:['C'],text:e => e.sneak ? 'Ngồi thấp, đi êm hơn' : 'Ngồi thấp, khó bị bắn trúng hơn',when:e => e.foot && e.stance === 0 && (e.hit || e.sneak),done:e => e.stance === 1},
  {id:'dagger',hot:true,keys:['X'],text:'Cầm dao, hạ êm từ sau lưng',when:e => e.sneak && e.foot && e.armed,done:e => e.blade},
  {id:'aim',hot:true,keys:['Chuột phải','Chuột trái'],text:'Giữ để ngắm, rồi bắn',when:e => e.fight && e.armed && e.foes > 0 && !e.hit,done:e => e.sights && e.fired},
  {id:'swap',hot:true,keys:e => [String(e.spare+1)],text:'Đổi súng, nhanh hơn nạp đạn',when:e => e.fight && e.loading && e.close > 0 && e.spare >= 0,done:e => e.swapped},
  {id:'grenade',hot:true,keys:['G','Chuột trái'],text:'Cầm lựu đạn, giữ để ngắm, thả để ném',when:e => e.fight && e.foot && e.nades > 0 && e.bunch && !e.hit && e.health > 40,done:e => e.throwing},
  {id:'lean',hot:true,keys:['Q','E'],text:'Giữ để nghiêng người ra ngoài chỗ nấp',when:e => e.fight && e.foot && e.speed < .5 && (e.wall || e.stance === 1),done:e => e.lean},
  {id:'torch',keys:['L'],text:'Bật, tắt đèn pin',when:e => e.dark && !e.torch && e.foot,done:e => e.torch},
  {id:'walk',keys:['W','A','S','D'],text:'Đi lại',when:e => e.foot && e.still > 2.5 && e.away > 5,done:e => e.foot && e.speed > 1},
  {id:'use',keys:[],text:'Đứng yên tại đây, việc này không cần phím',when:e => e.use && e.speed > .4,done:e => e.use && e.share > .3},
  {id:'run',keys:['Shift'],text:'Giữ để chạy',when:e => e.foot && !e.fight && !e.sneak && e.away > 45 && e.speed > 1 && !e.running,done:e => e.foot && e.running && e.speed > 1},
  {id:'map',keys:['M'],text:'Mở bản đồ',when:e => !e.fight && !e.sneak && e.away > 120 && e.time > 20,done:e => e.map},
  {id:'recall',keys:['N'],text:'Xem lại mấy câu vừa nghe',when:e => !e.fight && !e.sneak && e.told >= 4,done:e => e.recalled}
]

/* `store`: {read(), write(text)}. `now`: what is shown, {id, keys, text, well},
   or null. */
export function createLessons({store = shelf(), list = LESSONS} = {}) {
  const known = new Set()
  try { for (const id of JSON.parse(store.read() ?? '[]')) if (list.some(l => l.id === id)) known.add(id) } catch { /* not ours */ }
  const lessons = {now:null,known,step,learn,wanted:() => true}
  let left = 0, rest = 2, off = 0, next = null, sure = 0, beat = 0
  function learn(id) {
    if (known.has(id)) return
    known.add(id)
    store.write(JSON.stringify([...known]))
  }
  const of = (v, e) => typeof v === 'function' ? v(e) : v
  // `moment()`: how things stand, asked for a few times a second; null: there
  // is no place for a hint now, and the one that is there waits.
  function step(dt, moment) {
    if ((beat += dt) < EVERY) return
    dt = beat
    beat = 0
    const e = lessons.wanted() ? moment() : null
    if (!e) { lessons.now &&= {...lessons.now,hidden:true}; return }
    for (const l of list) {
      if (known.has(l.id) || !l.done(e)) continue
      learn(l.id)
      if (lessons.now?.id === l.id) { lessons.now = {...lessons.now,well:true}; left = THANKS }
    }
    const {now} = lessons
    if (now) {
      const l = list.find(l => l.id === now.id), free = !e.taken && (l.hot || !e.talk)
      if (now.hidden === free) lessons.now = {...now,hidden:!free}
      if (!free) return
      off = now.well || l.when(e) ? 0 : off+dt
      left -= dt
      // Its moment over, it goes, and may come again another time.
      if (left > 0 && off < GONE) return
      if (left <= 0) learn(l.id)
      lessons.now = next = null
      rest = REST
      return
    }
    if ((rest -= dt) > 0 || e.taken) return
    const l = list.find(l => !known.has(l.id) && (l.hot || !e.talk && !e.fight) && l.when(e))
    if (l !== next) { next = l; sure = 0 }
    if (!l || (sure += dt) < SURE) return
    lessons.now = {id:l.id,keys:of(l.keys,e),text:of(l.text,e),well:false,hidden:false}
    left = SHOWN; off = 0
  }
  return lessons
}

function shelf() {
  return {read() { try { return localStorage.getItem(SHELF) } catch { return null } },write(text) { try { localStorage.setItem(SHELF,text) } catch { /* private window */ } }}
}

/* How things stand, from the soldier's own parts (index.js): told in plain
   words, so that the lessons can be tried without a game. `o.input`: what he
   asks this tick; `taken`, `talk`: status.js knows them. */
export function createMoment(o) {
  const {motor,arms,battle,gear,foes,squad,drive,ctx,crew} = o
  let still = 0, was = 0, shots = 0, slot = -1, loading = false, map = false
  globalThis.addEventListener?.('keydown',e => { if (e.code === 'KeyM' && !e.repeat) map = true })
  const seen = []
  return ({taken, talk, time}) => {
    const {battle:{camps}} = o, {rack,pouch} = gear, p = motor.position, beat = o.story?.beat, goal = o.goal(), input = o.input()
    const speed = motor.runSpeed, foot = !drive.on && motor.action.mode === 'ground', dt = Math.min(1,Math.max(0,time-was))
    was = time
    still = foot && speed < .3 && !taken ? still+dt : 0
    seen.length = 0
    let close = 0, guard = false
    for (const m of foes.men) {
      if (!m.on || m.dead) continue
      if (m.away < 25) close++
      if (m.away < 40) guard = true
      if (m.seen && m.away < 90) seen.push(m)
    }
    const thrown = seen.filter(m => m.away > 10 && m.away < 42), q = m => m.march.position
    const away = goal ? Math.hypot(goal.x-p.x,goal.z-p.z) : 0, fired = arms.shots !== shots, swapped = slot >= 0 && rack.now !== slot && loading
    shots = arms.shots; slot = rack.now; loading = arms.reload >= 0
    const e = {told:o.recall?.()?.lines.length ?? 0,recalled:!!o.recall?.()?.used,taken,talk,time,foot,speed,still,running:!!input.run,away:goal?.arrow ? away : 0,
      fight:battle.state === 'fight' || !!camps?.engaged || !!battle.prowl?.engaged,hit:battle.arcs.length > 0,
      sneak:battle.state === 'calm' && !camps?.engaged && !battle.prowl?.engaged && !!beat?.quiet && guard,
      blade:gear.weapon === 'knife',armed:gear.weapon === 'rifle' && !!arms.slot && !drive.steering,rounds:arms.rounds,size:arms.size,left:arms.slot?.left ?? 0,loading:arms.reload >= 0,sights:arms.sights,fired,swapped,
      spare:rack.slots.findIndex((s,k) => s && k !== rack.now && s.rounds > 0),stance:arms.low.stance,lean:Math.abs(arms.low.lean) > .3,wall:arms.tuck > .15 || arms.shut,
      foes:seen.length,close,bunch:thrown.some((m,k) => thrown.some((n,j) => j > k && Math.hypot(q(m).x-q(n).x,q(m).z-q(n).z) < 9)),
      health:battle.health,bandage:pouch.now.bandage,medkit:pouch.now.medkit,aid:gear.aid?.kind ?? null,nades:pouch.now.grenade,throwing:gear.weapon === 'nade' && gear.fling >= 0,
      dark:!!o.power && ctx.u.mains?.value < .5,torch:!!crew.self.torch,use:beat?.kind === 'use' && !!goal && away < 5,share:o.story?.now.share ?? 0,
      fallen:squad.mates.find(m => m.down && !m.out && !m.away && !m.help && m.position.distanceTo(p) > 2.5)?.name ?? '',helping:!!squad.helping,map}
    map = false
    return e
  }
}
