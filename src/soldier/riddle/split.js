// The sheet of a riddle cut into pieces, for a squad of three and more: each of
// up to four of them holds some, and has to call out what is asked for. Who
// holds which is settled on the one machine that runs the story (roles.js) and
// sent with the riddle; here is what the pieces are and how they are dealt.
//
// Nothing of the riddle itself is other than on the whole sheet (rows()): the
// pieces together say the same. What belongs together, as the peaks and the
// height of one wave, is two pieces one after the other, so that it comes into
// two hands.
import {words} from './bomb.js'
import {FORMS,cell} from './radio.js'
import {besides,reads,ways} from './locks.js'
import {lamps} from './grid.js'

// From so many players on; pieces are held by no more than so many; and how
// many seconds more they have for it, there being more to say.
export const SPLIT = 3, HOLDERS = 4, MORE = 25

const now = (r, s) => r.boards[Math.min(s.step,r.boards.length-1)], big = t => t[0].toUpperCase()+t.slice(1)
/* The pieces as things stand: {head, text, say} and `sign`, a glyph's name;
   `way`: a way through the gates, as arms; `lock`: which of two it is for: not
   to be held by the one who has his hands on that. */
const CUT = {
  bomb:(r, s) => r.steps[Math.min(s.cut.length,r.steps.length-1)].map((rule,k) => { const [when,what] = words(rule); return {head:String(k+1),text:when,then:what,say:(k+1)+'. '+when+' → '+what} }),
  radio:(r, s) => s.tuned ? r.cells.map((c,k) => { const [head,text] = cell(c,k).split(' = '); return {head,text} })
    : r.list.flatMap(({name,wave}) => [{head:name,text:wave[0]+' đỉnh'},{head:name,text:'cao '+wave[1]+' ô'},...wave.length > 2 ? [{head:name,text:'sóng '+FORMS[wave[2]]}] : []]),
  cipher:r => r.kind === 'signs' ? r.signs.map((g,n) => ({sign:g,head:'',text:r.marks.map((m,k) => m+' '+r.keys[k][n]).join(' · '),say:g+': '+r.marks.map((m,k) => m+' '+r.keys[k][n]).join(', ')}))
    : r.kind === 'shift' ? r.marks.flatMap((m,k) => [{head:m,text:r.keys[k] > 0 ? 'lùi' : 'tiến'},{head:m,text:Math.abs(r.keys[k])+' chữ'}])
    : [...r.marks.map((m,k) => ({head:m,text:r.keys[k] ? 'số đầu là HÀNG' : 'số đầu là CỘT'})),...[0,1,2,3,4].map(n => ({head:'Hàng '+(n+1),text:[...r.square.slice(n*5,n*5+5)].join(' ')}))],
  locks(r, s) {
    const o = now(r,s), more = besides(o)
    return [...ways(o).map((w,k) => ({head:'Đường '+(k+1),text:'cửa '+[...w].sort((a,b) => a-b).map(n => n+1).join(', '),way:w})),{head:'Cách gạt',text:reads(o)},...more ? [{head:'Chú ý',text:more}] : []]
  },
  grid:r => [...r.list.flatMap(q => [{head:q.name,text:'ra '+q.outs.map(n => n+1).join(' hoặc ')},{head:q.name,text:'tải '+q.load}]),...r.extra ? [{head:'Đèn báo',text:lamps(r).replace('Đèn báo ','')}] : []],
  safe:r => [...r.signs.flatMap((g,k) => [0,1].map(n => { const [a,b] = r.tables[n][k], text = a+' và '+(r.steps[0][0].number === undefined ? b : 'số ghi '+(b > 0 ? 'cộng ' : 'trừ ')+Math.abs(b)); return {sign:g,head:'Ổ '+(n+1),text,lock:n,say:'Ổ '+(n+1)+', '+g+': '+text} })),...r.swap ? [{head:'Đèn '+r.swap,text:'đổi chỗ hai số'}] : []]
}
export const pieces = (kind, r, s) => CUT[kind](r,s).map(p => ({say:p.head+': '+p.text,...p,text:big(p.text)}))
// Which sheet it is: at another one all is dealt anew.
export const page = (kind, s) => kind === 'bomb' ? s.cut.length : kind === 'radio' ? +s.tuned : kind === 'locks' ? s.step : 0

/* Who holds each of `list`, by id: `holders`, first those who are to have the
   first; `was`, how it stood: whoever is still there keeps what he has, what
   others leave goes to the one with the least, and one with nothing is given
   of the one with the most. `bars(id, piece)`: not for him. null: for no one. */
export function deal(list, holders, was = null, bars = () => false) {
  const ids = holders.slice(0,HOLDERS), own = list.map((p,k) => was && ids.includes(was[k]) && !bars(was[k],p) ? was[k] : null)
  const has = id => own.filter(o => o === id).length
  list.forEach((p,k) => {
    if (own[k] !== null) return
    const fit = ids.filter(id => !bars(id,p))
    own[k] = fit.length ? fit.reduce((a,b) => has(b) < has(a) ? b : a) : null
  })
  for (const id of ids) {
    if (has(id)) continue
    const from = ids.reduce((a,b) => has(b) > has(a) ? b : a), k = has(from) > 1 ? own.findLastIndex((o,k) => o === from && !bars(id,list[k])) : -1
    if (k >= 0) own[k] = id
  }
  return own
}
