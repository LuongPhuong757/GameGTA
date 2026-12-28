// The city's current: a board of cable pieces that can be turned, between the
// station on the left and three lines out on the right. The device says which
// quarter waits for its current; the sheet has the list of quarters, with the
// two lines out each hangs on and its load. Every piece bears so much and no more:
// one with a smaller figure on the way burns through. One quarter after
// another is lit.
import {dice} from './dice.js'

// Columns of pieces (always three rows), quarters to light, quarters on the
// list, and whether the lamp on the board adds to the load.
const GRADE = [null,{wide:3,boards:2,list:4,lamp:false},{wide:4,boards:2,list:5,lamp:true},{wide:5,boards:3,list:6,lamp:true}]
export const HIGH = 3, LAMPS = ['đỏ','xanh']
export const QUARTERS = ['Chợ Đông','Chợ Tây','Phố Cảng','Phố Hàng','Bệnh viện','Nhà ga','Khu Bắc','Khu Nam','Bến phà','Trường học']
// The sides of a piece: 0 right, 1 below, 2 left, 3 above. A straight one
// joins `turn` and the side across, a bent one `turn` and the next.
const STEP = [[1,0],[0,1],[-1,0],[0,-1]]
export const ends = (bent, turn) => bent ? [turn%4,(turn+1)%4] : [turn%2,turn%2+2]

// The current as the pieces lie: those it runs through, and which line out it
// comes to, -1 where it breaks off.
export function trace(o, turns) {
  const run = []
  let x = 0, y = o.from, side = 2
  for (;;) {
    const k = y*o.wide+x, two = ends(o.bent[k],turns[k])
    if (!two.includes(side)) return {run,out:-1}
    run.push(k)
    const to = two[0] === side ? two[1] : two[0]
    x += STEP[to][0]; y += STEP[to][1]; side = (to+2)%4
    if (x === o.wide) return {run,out:y}
    if (x < 0 || y < 0 || y >= HIGH || run.length > 40) return {run,out:-1}
  }
}
// Every way there is for the current, however the pieces are turned: [{run, out, turns}].
export function ways(o) {
  const found = []
  const go = (x, y, side, run, turns) => {
    if (x === o.wide) return found.push({run,out:y,turns})
    const k = y*o.wide+x
    if (x < 0 || y < 0 || y >= HIGH || run.includes(k)) return
    for (const turn of o.bent[k] ? [0,1,2,3] : [side%2]) {
      const two = ends(o.bent[k],turn)
      if (!two.includes(side)) continue
      const to = two[0] === side ? two[1] : two[0]
      go(x+STEP[to][0],y+STEP[to][1],(to+2)%4,[...run,k],[...turns,turn])
    }
  }
  go(0,o.from,2,[],[])
  return found
}
const bears = (o, run, load) => run.every(k => o.most[k] >= load)
function board(d, wide, q, lamp, extra) {
  const load = q.load+(lamp ? extra : 0), n = wide*HIGH
  for (;;) {
    const o = {wide,from:d.upto(HIGH),bent:Array.from({length:n},() => +(d.roll() < .66))}
    const all = ways(o), there = all.filter(w => q.outs.includes(w.out))
    if (there.length < 2 || there.length > 6 || all.length === there.length) continue
    const right = d.pick(there)
    if (right.run.length < wide+(right.out === o.from ? 2 : 1)) continue
    o.most = o.bent.map((_,k) => 10*(right.run.includes(k) ? d.from(load/10,Math.max(load/10,8)) : d.from(1,8)))
    // One way bears it and no other; and who forgets the lamp has two to choose from.
    if (there.filter(w => bears(o,w.run,load)).length !== 1 || lamp && there.filter(w => bears(o,w.run,q.load)).length < 2) continue
    do o.start = o.bent.map(() => d.upto(4)); while (trace(o,o.start).out >= 0)
    return {...o,name:q.name,lamp}
  }
}
const at = (r, s) => r.boards[Math.min(s.step,r.boards.length-1)]
// What the quarter that waits takes, and by which lines out.
export function wants(r, o) {
  const q = r.list.find(l => l.name === o.name)
  return {outs:q.outs,load:q.load+(o.lamp ? r.extra : 0)}
}
export const line = q => q.name+': đường ra '+q.outs.map(n => n+1).join(' hoặc ')+', tải '+q.load
export const lamps = r => r.extra ? 'Đèn báo '+LAMPS[r.red ? 0 : 1].toUpperCase()+': cộng thêm '+r.extra+'. Đèn '+LAMPS[r.red ? 1 : 0].toUpperCase()+': giữ nguyên' : null
export const lampOf = (r, o) => LAMPS[r.red === o.lamp ? 0 : 1]

export const grid = {make(seed, level = 1) {
    const d = dice(seed), {wide,boards,list,lamp} = GRADE[level]
    const all = d.mix(QUARTERS).slice(0,list).map(name => ({name,outs:d.mix([0,1,2]).slice(0,2).sort(),load:10*d.from(2,5)}))
    const extra = lamp ? 10*d.from(1,2) : 0, red = d.roll() < .5, dark = d.upto(boards)
    // Among them at least one with the lamp that adds, and one without.
    const lots = Array.from({length:boards},(_,k) => lamp && k === dark || lamp && k !== (dark+1)%boards && d.roll() < .5)
    return {boards:lots.map((on,k) => board(d,wide,all[k],on,extra)),list:d.mix(all),extra,red}
  },
  fresh:r => ({step:0,of:r.boards.length}),
  act(r, s, move) {
    const o = r.boards[s.step], list = move?.turns
    if (!o || !Array.isArray(list) || list.length !== o.bent.length || !list.every(v => Number.isInteger(v) && v >= 0 && v < 4)) return null
    const {run,out} = trace(o,list), want = wants(r,o)
    if (!want.outs.includes(out) || !bears(o,run,want.load)) return 'miss'
    return ++s.step === r.boards.length ? 'done' : 'ok'
  },
  share:s => s.step/s.of,
  solve(r, s) {
    const o = at(r,s), want = wants(r,o), turns = [...o.start]
    const right = ways(o).find(w => want.outs.includes(w.out) && bears(o,w.run,want.load))
    right.run.forEach((k,n) => { turns[k] = right.turns[n] })
    return {turns}
  },
  rows:r => [...r.list.map(line),...r.extra ? [lamps(r)] : []],
  tell(r, s) { const o = at(r,s); return 'Khu cần điện: '+o.name+(r.extra ? '. Đèn báo '+lampOf(r,o) : '') }}
