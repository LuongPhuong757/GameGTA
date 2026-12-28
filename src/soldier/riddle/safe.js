// A safe with two locks, some way apart, so that no one opens it by himself.
// On each lock there is a sign and, from the second level on, a number and
// then a lamp; what they come to, two figures, is written only by the OTHER
// lock. So each tells what is on his own and reads what the other needs.
// Once both are set they are tried together, and one that is wrong lets both
// go again. One who is alone sees all of it, and sets one after the other.
import {dice} from './dice.js'
import {GLYPHS} from './glyphs.js'

const SIGNS = 6, LAMPS = ['đỏ','xanh']
const sum = by => 'số ghi '+(by > 0 ? 'cộng ' : 'trừ ')+Math.abs(by)

// `tables`: for each lock [first figure, second figure or what is added] by
// sign; `steps`: what the two locks show each time, `by` the sign's place;
// `swap`: under which lamp the two figures change places.
function make(seed, level = 1) {
  const d = dice(seed), signs = d.mix(GLYPHS).slice(0,SIGNS), sums = level > 1
  const tables = [0,1].map(() => { const first = d.mix([1,2,3,4,5,6,7,8,9]); return signs.map((_,k) => [first[k],sums ? d.pick([-3,-2,-1,1,2,3]) : d.upto(10)]) })
  const order = [d.mix(signs.map((_,k) => k)),d.mix(signs.map((_,k) => k))]
  const steps = Array.from({length:level > 2 ? 3 : 2},(_,n) => [0,1].map(side => {
    const by = order[side][n], more = tables[side][by][1]
    return {by,...sums && {number:d.from(Math.max(1,-more),Math.min(9,9-more))},...level > 2 && {lamp:d.pick(LAMPS)}}
  }))
  return {signs,tables,steps,...level > 2 && {swap:d.pick(LAMPS)}}
}
const step = (r, s) => r.steps[Math.min(s.step,r.steps.length-1)]
// The two figures of lock `side`, as things stand.
export function figures(r, s, side) {
  const o = step(r,s)[side], [a,b] = r.tables[side][o.by], two = [a,o.number === undefined ? b : o.number+b]
  return o.lamp && o.lamp === r.swap ? two.reverse() : two
}
const said = ([a,b], r) => a+' và '+(r.steps[0][0].number === undefined ? b : sum(b))
const figure = v => Number.isInteger(v) && v >= 0 && v <= 9

export const safe = {make,
  // `set`: what each lock has been put to, null while it has not.
  fresh:() => ({step:0,set:[null,null]}),
  // {dial:[which lock, first figure, second figure]}
  act(r, s, m) {
    const dial = m?.dial
    if (s.step >= r.steps.length || !Array.isArray(dial) || dial.length !== 3 || !(dial[0] === 0 || dial[0] === 1) || !figure(dial[1]) || !figure(dial[2])) return null
    s.set[dial[0]] = dial.slice(1)
    if (s.set.includes(null)) return 'ok'
    const right = s.set.every((v,side) => v.join() === figures(r,s,side).join())
    s.set = [null,null]
    if (!right) return 'miss'
    return ++s.step < r.steps.length ? 'ok' : 'done'
  },
  share:s => (s.step+(s.set[0] || s.set[1] ? .5 : 0))/3,
  // A lock that is set wrong is put right first.
  solve(r, s) {
    const side = [0,1].find(k => s.set[k]?.join() !== figures(r,s,k).join()) ?? 0
    return {dial:[side,...figures(r,s,side)]}
  },
  // `side`: the lock of the one who reads; he has what belongs to the other.
  // Without it, both.
  rows:(r, s, side) => [...r.signs.map((g,k) => g+': '+[0,1].filter(n => n !== side).map(n => 'Ổ '+(n+1)+' = '+said(r.tables[n][k],r)).join(', ')),...r.swap ? ['Đèn '+r.swap+': đổi chỗ hai số'] : []],
  tell:(r, s, side) => [0,1].filter(n => n === (side ?? n)).map(n => { const o = step(r,s)[n]; return 'Ổ '+(n+1)+': hình '+r.signs[o.by]+(o.number === undefined ? '' : ', số '+o.number)+(o.lamp ? ', đèn '+o.lamp : '') }).join('. ')}
