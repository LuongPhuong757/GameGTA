// The gates of a canal: the sheet has the scheme, with a gate on every arm
// and how the levers are to be read; at the place are the levers, and lamps
// that show which gates are stuck shut. The water must run from A to B, one
// way only: every gate on that way open, every other shut.
import {dice} from './dice.js'

// Arms, those stuck, levers that work the other way round, schemes in turn.
const GRADE = [null,{arms:6,stuck:1,odd:0,boards:1},{arms:7,stuck:2,odd:1,boards:2},{arms:8,stuck:2,odd:2,boards:2}]
// Where the water may turn: three by three, 0 to 8, A in the first column and
// B in the last.
const LINES = [0,1,2,3,4,5,6,7,8].flatMap(n => [...n%3 < 2 ? [[n,n+1]] : [],...n < 6 ? [[n,n+3]] : []])

// Every way from A to B that comes nowhere twice, as lists of arms.
export function ways({arms,a,b}, stuck = []) {
  const found = []
  const go = (n, way, been) => {
    if (n === b) return found.push(way)
    arms.forEach(([p,q],k) => { const to = p === n ? q : q === n ? p : -1; if (to >= 0 && !been.includes(to) && !stuck.includes(k)) go(to,[...way,k],[...been,to]) })
  }
  go(a,[],[a])
  return found
}
function board(d, {arms:n,stuck:bad,odd}) {
  for (;;) {
    const a = 3*d.upto(3), b = 3*d.upto(3)+2, arms = d.mix(LINES).slice(0,n)
    const o = {arms,a,b,stuck:d.mix([...Array(n).keys()]).slice(0,bad).sort()}, all = ways(o), clear = ways(o,o.stuck)
    if (clear.length !== 1 || all.length < 2 || all.length > 4 || clear[0].length < 3) continue
    // All of it hangs together, and there is at most one arm to nowhere.
    const ends = n => arms.filter(l => l.includes(n)).length, used = [...new Set(arms.flat())]
    if (used.some(n => n !== a && n !== b && ends(n) < 2 && used.filter(m => m !== a && m !== b && ends(m) < 2).length > 1) || !whole(arms,a)) continue
    o.up = d.roll() < .5
    o.odd = d.mix([...Array(n).keys()].filter(k => !o.stuck.includes(k))).slice(0,odd).sort()
    const right = answer(o)
    do o.start = arms.map(() => d.upto(2)); while (right.every((v,k) => v === null || v === o.start[k]))
    return o
  }
}
function whole(arms, a) {
  const been = new Set([a])
  for (let k = 0; k < arms.length; k++) for (const [p,q] of arms) if (been.has(p) || been.has(q)) { been.add(p); been.add(q) }
  return arms.every(([p]) => been.has(p))
}
// How every lever must stand, 1 up and 0 down; null for one that is stuck.
export function answer(o) {
  const [way] = ways(o,o.stuck)
  return o.arms.map((_,k) => o.stuck.includes(k) ? null : +((way.includes(k) === o.up) !== o.odd.includes(k)))
}
const names = list => list.map(k => k+1).join(', ')
export const reads = o => 'Cần LÊN là '+(o.up ? 'MỞ' : 'ĐÓNG')+', cần XUỐNG là '+(o.up ? 'ĐÓNG' : 'MỞ')
export const besides = o => o.odd.length ? 'Riêng cửa '+names(o.odd)+' thì ngược lại' : null
const at = (r, s) => r.boards[Math.min(s.step,r.boards.length-1)]

export const locks = {make(seed, level = 1) { const d = dice(seed); return {boards:Array.from({length:GRADE[level].boards},() => board(d,GRADE[level]))} },
  fresh:r => ({step:0,of:r.boards.length}),
  act(r, s, move) {
    const o = r.boards[s.step], list = move?.levers
    if (!o || !Array.isArray(list) || list.length !== o.arms.length || !list.every(v => v === 0 || v === 1)) return null
    if (answer(o).some((v,k) => v !== null && v !== list[k])) return 'miss'
    return ++s.step === r.boards.length ? 'done' : 'ok'
  },
  share:s => s.step/s.of,
  solve(r, s) { const o = at(r,s); return {levers:answer(o).map((v,k) => v ?? o.start[k])} },
  // The ways there are, one after another: the eyes need not name every gate.
  rows(r, s) { const o = at(r,s); return [...ways(o).map(w => 'Mở cửa '+names([...w].sort((a,b) => a-b))+', còn lại đóng'),reads(o),...besides(o) ? [besides(o)] : []] },
  tell(r, s) { const {stuck} = at(r,s); return 'Cửa hỏng, không mở được: '+names(stuck) }}
