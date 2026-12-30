// What has to be done at each of the enemy's posts before it is taken: a
// list of steps for each (`tasks` in posts.js), no two posts alike. This is
// the counting of it, plain data in the post's own state (camps.js), so that
// it can be sent; what it looks like is in taskprops.js.
//   card      the commander's: he must fall, and what he drops be picked up
//   console   opened by standing at it
//   radio     to be shot or blown up, each of them
//   charge    set at the ammunition, which then goes up after `fuse` seconds
//   breaker   to be thrown, one in each yard
//   jammer    to be cut, all of them within `limit` seconds of the first
//   flag      held for `time` seconds, with none of the enemy about
// `rush`: men who come when it is begun, in the story (battle.js).
import {out} from './posts.js'

// How near one stands to work at a thing; to pick the card up; how fast what
// was begun is undone; and how much a radio takes, in rounds of the rifle's.
export const REACH = 2.2, PICK = 1.7, HP = 170, CHIEF = 260
const FLOOR = -19.2
// [across, deep, high] of each thing: what stops a man, and a round.
export const SIZE = {console:[.95,.6,1.25],radio:[1.15,.75,1.5],charge:[2.3,1.4,1.3],breaker:[.85,.45,1.75],jammer:[1.15,1.15,1.9]}
export const things = site => (site.tasks ?? []).flatMap((t,step) => (t.at ?? []).map(([x,z,turn = 0],k) => ({kind:t.kind,step,k,x,z,turn,size:SIZE[t.kind]})))
// Which of its guards is the commander, by number, or -1.
export const cardOf = site => site.tasks?.findIndex(t => t.kind === 'card') ?? -1
export const chiefOf = site => site.tasks?.find(t => t.kind === 'card')?.guard ?? -1

const NAMES = {radio:'Máy liên lạc',breaker:'Cầu dao',jammer:'Máy phá sóng'}
const DOES = {console:'Đang quẹt thẻ',charge:'Đang gài thuốc nổ',breaker:'Đang ngắt cầu dao',jammer:'Đang cắt máy phá sóng',flag:'Đang giữ cờ'}
const tally = c => c.work.filter(w => w >= 1).length+'/'+c.work.length
const left = c => Math.max(1,Math.ceil(c.timer))+' giây'
// What is asked now at a post, in words.
export function ask(site, c) {
  const t = site.tasks?.[c.step]
  if (!t) return c.guards ? site.ask ?? 'Hạ hết lính canh' : c.held ? 'Hạ nốt địch còn lại' : 'Vào trong để chiếm'
  // In words of its own.
  if (t.ask) return t.ask+(t.at?.length > 1 ? ' '+tally(c) : '')
  if (t.kind === 'card') return c.card ? 'Nhặt thẻ chỉ huy' : 'Hạ chỉ huy, lấy thẻ'
  if (t.kind === 'console') return 'Quẹt thẻ ở bảng điều khiển'
  if (t.kind === 'radio') return 'Bắn phá máy liên lạc '+tally(c)
  if (t.kind === 'charge') return c.timer > 0 ? 'Chạy xa ra! Nổ sau '+left(c) : 'Gài thuốc nổ vào kho đạn'
  if (t.kind === 'breaker') return 'Ngắt cầu dao '+tally(c)
  if (t.kind === 'jammer') return 'Cắt máy phá sóng'+(t.at?.length > 1 ? ' '+tally(c) : '')+(c.timer > 0 ? ' · còn '+left(c) : '')
  return c.guards ? 'Hạ hết lính canh' : 'Đứng giữ dưới cờ'
}
// What is being done, and how far it is: {text, share}, or null.
export function doing(site, c) {
  const t = site.tasks?.[c.step]
  if (!t) return null
  if (t.kind === 'charge' && c.timer > 0) return {text:ask(site,c),share:c.timer/t.fuse}
  if (t.kind === 'flag' && c.held && !c.guards) return {text:'Còn địch ở gần',share:c.work[0]}
  if (c.doing >= 0) return {text:DOES[t.kind],share:Math.min(1,c.work[c.doing])}
  return t.kind === 'jammer' && c.timer > 0 ? {text:ask(site,c),share:c.timer/t.limit} : null
}
// The news of a step done, and of one thing of several.
export const NEWS = {card:'Đã lấy được thẻ',console:'Đã mở khóa bảng điều khiển',radio:'Đã phá hết máy liên lạc',charge:'Kho đạn đã nổ tung',breaker:'Đã ngắt hết điện',jammer:'Đã cắt hết máy phá sóng',flag:'Đã giữ được cờ'}
export const partly = (kind, c) => NAMES[kind]+': xong '+tally(c)

export function begin(site, c, step = 0) {
  const t = site.tasks?.[step]
  Object.assign(c,{step,work:t ? (t.at ?? [0]).map(() => 0) : [],timer:0,doing:-1})
}
// The squad having fallen: what was half done is to be done again.
export function again(site, c) {
  const t = site.tasks?.[c.step]
  c.timer = 0
  c.doing = -1
  c.rushed = false
  if (t && t.kind !== 'radio') c.work = c.work.map(w => t.kind === 'breaker' && w >= 1 ? 1 : 0)
}
export const over = (site, c) => c.step >= (site.tasks?.length ?? 0)
// How far it all is, 0 to 1, by steps.
export const progress = (site, c) => c.owner === 'mine' ? 1 : site.tasks?.length ? c.step/site.tasks.length : 0

/* One tick of the step a post is at. `up`: those of the squad on their feet;
   `busy`: men are on their way or about; `on(name, more)`: told of what
   happens: 'step' (its kind) once one is done, 'part' of several, 'armed',
   'blown' (where), 'lapse', 'rush' (the force). */
export function tend(site, c, dt, up, busy, on) {
  const t = site.tasks?.[c.step]
  c.doing = -1
  if (!t) return
  const near = (x, z, r) => up.some(o => Math.hypot(o.position.x-x,o.position.z-z) < r && Math.abs(o.position.y-FLOOR) < 3)
  const next = () => { begin(site,c,c.step+1); on('step',t.kind) }
  const rush = () => { if (t.rush && !c.rushed) { c.rushed = true; on('rush',t.rush) } }
  if (t.kind === 'card') { if (c.card && near(...c.card,PICK)) { c.card = null; next() } return }
  if (t.kind === 'radio') { if (c.work.every(w => w >= 1)) next(); return }
  if (t.kind === 'flag') {
    if (c.guards) return
    const here = near(c.x,c.z,c.r)
    if (here) rush()
    if (here) c.doing = 0
    if (here && !c.held) c.work[0] = Math.min(1,c.work[0]+dt/t.time)
    else if (!here) c.work[0] = Math.max(0,c.work[0]-dt/t.time*.5)
    if (c.work[0] >= 1 && !(c.rushed && busy)) next()
    return
  }
  if (t.kind === 'charge' && c.timer > 0) {
    if ((c.timer -= dt) > 0) return
    c.timer = 0
    const [x,z] = t.at[0]
    on('blown',out(site,x,z))
    return next()
  }
  for (const [k,[x,z]] of t.at.entries()) {
    if (c.work[k] >= 1) continue
    const p = out(site,x,z)
    if (!near(p.x,p.z,REACH)) { c.work[k] = Math.max(0,c.work[k]-dt/t.time*.5); continue }
    c.doing = k
    // Of a pair they come once the first is cut; of one alone as it is begun.
    if (t.limit && t.at.length < 2) rush()
    if ((c.work[k] += dt/t.time) < 1) continue
    c.work[k] = 1
    c.doing = -1
    if (t.kind === 'charge') { c.timer = t.fuse; on('armed'); return }
    if (c.work.every(w => w >= 1)) return next()
    on('part',t.kind)
    if (t.limit && !c.timer) { c.timer = t.limit; rush() }
  }
  if (t.limit && c.timer > 0 && (c.timer -= dt) <= 0) { c.timer = 0; c.work.fill(0); on('lapse') }
}

// Which radio of a post a round at `at` is in, or -1.
export function struck(site, c, at, slack = .16) {
  const t = site.tasks?.[c.step]
  if (t?.kind !== 'radio') return -1
  const [w,d,h] = SIZE.radio
  return t.at.findIndex(([x,z,turn = 0]) => {
    const p = out(site,x,z), a = site.yaw+turn, u = at.x-p.x, v = at.z-p.z
    return at.y < FLOOR+(site.y ?? 0)+h+slack && Math.abs(u*Math.cos(a)-v*Math.sin(a)) < w/2+slack && Math.abs(u*Math.sin(a)+v*Math.cos(a)) < d/2+slack
  })
}

// Where to go now at a post: {x, z, high}, or null when it is to get away.
// `from`: where he is; `spots`: where its guards stand; `ahead`: where the
// next of them are.
export function aim(site, c, from, spots, ahead) {
  const t = site.tasks?.[c.step]
  if (t?.kind === 'charge' && c.timer > 0) return null
  if (t?.kind === 'card') return c.card ? {x:c.card[0],z:c.card[1],high:2} : spots[t.guard]
  if (t?.at) {
    const all = t.at.map(([x,z],k) => ({...out(site,x,z),high:SIZE[t.kind][2]+1.2,k})).filter(o => c.work[o.k] < 1)
    return all.reduce((a,b) => !a || Math.hypot(b.x-from.x,b.z-from.z) < Math.hypot(a.x-from.x,a.z-from.z) ? b : a,null)
  }
  return c.guards ? ahead : {x:c.x,z:c.z}
}
