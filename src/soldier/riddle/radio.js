// The radio: the device has a name on it and knobs that shape its wave; the
// sheet has a wave for each of several names. Tuned like the one that is its
// own, three numbers are heard, and the sheet says how a code is made of them.
import {dice} from './dice.js'

const NAMES = ['HẢI ÂU','ĐẠI BÀNG','CÁ VOI','SAO MAI','SẤM RỀN','GIÓ MÙA','SƠN CA','BẠCH HỔ','CÁ MẬP','HOA SEN','NÚI LỬA','TRĂNG NON']
export const FORMS = ['tròn','nhọn','vuông','răng cưa']
// The names on the sheet, the most peaks, the forms, and the numbers changed.
const GRADE = [null,{names:2,peaks:6,forms:1,sums:0},{names:3,peaks:7,forms:3,sums:1},{names:4,peaks:8,forms:4,sums:2}]
export const ORDER = ['đầu tiên','thứ hai','thứ ba']

function make(seed, level = 1) {
  const d = dice(seed), {names,peaks,forms,sums} = GRADE[level]
  const range = (a, b) => { const list = Array.from({length:b-a+1},(_,k) => a+k); return d.roll() < .5 ? list : list.reverse() }
  // Which place of a knob gives what is another matter with every device.
  const knobs = [{name:'Tần số',from:870+d.upto(120),step:d.from(3,17),gives:range(2,peaks)},{name:'Âm lượng',gives:range(1,4)},...forms > 1 ? [{name:'Bộ lọc',gives:d.mix(FORMS.slice(0,forms).map((_,k) => k))}] : []]
  const list = []
  for (const name of d.mix(NAMES).slice(0,names)) for (;;) {
    const wave = knobs.map(k => d.pick(k.gives))
    if (list.some(o => o.wave.every((v,k) => v === wave[k]))) continue
    list.push({name,wave})
    break
  }
  const own = d.upto(names), right = knobs.map((k,n) => k.gives.indexOf(list[own].wave[n]))
  let start
  do start = knobs.map(k => d.upto(k.gives.length)); while (start.every((v,n) => v === right[n]))
  // Numbers that differ, in another order than they are heard.
  const heard = d.mix([1,2,3,4,5,6,7,8,9]).slice(0,3)
  let from
  do from = d.mix([0,1,2]); while (from.every((v,k) => v === k))
  const add = [0,0,0]
  for (const k of d.mix([0,1,2]).slice(0,sums)) add[k] = d.pick([-2,-1,1,2].filter(a => heard[from[k]]+a >= 0 && heard[from[k]]+a <= 9))
  return {knobs,list,own,name:list[own].name,start,heard,cells:from.map((f,k) => ({from:f,add:add[k]}))}
}
export const settled = r => r.knobs.map((k,n) => k.gives.indexOf(r.list[r.own].wave[n]))
export const code = r => r.cells.map(c => r.heard[c.from]+c.add)
export const looks = wave => wave[0]+' đỉnh, cao '+wave[1]+' ô'+(wave.length > 2 ? ', sóng '+FORMS[wave[2]] : '')
export const cell = (c, k) => 'Ô '+(k+1)+' = số '+ORDER[c.from]+(c.add ? (c.add > 0 ? ', cộng ' : ', trừ ')+Math.abs(c.add) : '')

export const radio = {make,fresh:() => ({tuned:false}),
  act(r, s, move) {
    const list = s.tuned ? move?.code : move?.set
    if (!Array.isArray(list) || list.length !== (s.tuned ? 3 : r.knobs.length) || !list.every(Number.isInteger)) return null
    if ((s.tuned ? code(r) : settled(r)).some((v,k) => v !== list[k])) return 'miss'
    if (s.tuned) return 'done'
    s.tuned = true
    return 'ok'
  },
  share:s => s.tuned ? .5 : 0,
  solve:(r, s) => s.tuned ? {code:code(r)} : {set:settled(r)},
  rows:(r, s) => s.tuned ? r.cells.map(cell) : r.list.map(o => o.name+': '+looks(o.wave)),
  tell:(r, s) => s.tuned ? 'Nghe được 3 số: '+r.heard.join(', ') : 'Máy mang tên '+r.name}
