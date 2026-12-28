// The bomb: wires, a light, a serial number and a few signs on the device; on
// the sheet, for each step, rules drawn for this bomb alone, of which the
// first that fits says which wire to cut. A wire that is cut counts no more,
// and the light changes with every step.
import {dice} from './dice.js'
import {GLYPHS} from './glyphs.js'

export const COLOURS = ['đỏ','xanh','vàng','trắng','tím']
const LIGHTS = ['đỏ','xanh','vàng']
// How many wires, steps, rules in a step, and rules with two conditions.
const GRADE = [null,{wires:4,steps:2,rules:3,twice:0},{wires:5,steps:3,rules:3,twice:1},{wires:6,steps:3,rules:4,twice:2}]

// What the one with his hands on it sees at this step: the wires still whole,
// from the top, by their place among all of them.
export const seen = (r, s) => ({whole:r.wires.map((_,k) => k).filter(k => !s.cut.includes(k)),serial:r.serial,signs:r.signs,light:r.lights[Math.min(s.cut.length,r.lights.length-1)]})

const last = serial => +serial.at(-1)
function holds([kind,a,b], r, v) {
  const wires = v.whole.map(k => r.wires[k])
  if (kind === 'odd') return last(v.serial)%2 === (a ? 1 : 0)
  if (kind === 'digit') return v.serial.includes(a)
  if (kind === 'light') return v.light.colour === a
  if (kind === 'blink') return v.light.blinks === a
  if (kind === 'sign') return v.signs.includes(a) === b
  if (kind === 'count') return wires.filter(w => w === a).length === b
  return (kind === 'first' ? wires[0] : wires.at(-1)) === a
}
// The wire an order means, or undefined where there is none such.
function meant([kind,a,b], r, v) {
  if (kind === 'nth') return v.whole[a]
  if (kind === 'end') return v.whole.at(-1)
  const own = v.whole.filter(k => r.wires[k] === a)
  return b ? own.at(-1) : own[0]
}
const fits = (rule, r, v) => rule.when.every(c => holds(c,r,v))
export const target = (r, s) => { const v = seen(r,s), rule = r.steps[s.cut.length]?.find(rule => fits(rule,r,v)); return rule ? meant(rule.cut,r,v) : null }

const said = ([kind,a,b]) => kind === 'odd' ? 'số cuối của seri '+(a ? 'lẻ' : 'chẵn') : kind === 'digit' ? 'seri có số '+a : kind === 'light' ? 'đèn màu '+a
  : kind === 'blink' ? (a ? 'đèn nhấp nháy' : 'đèn sáng đều') : kind === 'sign' ? (b ? 'có' : 'không có')+' hình '+a
  : kind === 'count' ? (b ? 'có đúng '+b : 'không có')+' dây '+a : 'dây '+(kind === 'first' ? 'đầu tiên' : 'cuối cùng')+' màu '+a
const order = ([kind,a,b]) => 'cắt dây '+(kind === 'nth' ? 'thứ '+(a+1) : kind === 'end' ? 'cuối cùng' : a+(b ? ' cuối cùng' : ' đầu tiên'))
const big = t => t[0].toUpperCase()+t.slice(1)
// A rule in words: [when, what].
export const words = rule => [rule.when.length ? big(rule.when.map(said).join(' và ')) : 'Không dòng nào đúng',order(rule.cut)]

function make(seed, level = 1) {
  const d = dice(seed), {wires:n,steps,rules,twice} = GRADE[level]
  for (;;) {
    const wires = Array.from({length:n},() => d.pick(COLOURS))
    // Colours that come up more than once make the counting worth it.
    if (new Set(wires).size < 2 || new Set(wires).size === n) continue
    const r = {wires,serial:d.pick([...'BCDHKLMNPSTV'])+'-'+Array.from({length:4},() => d.upto(10)).join(''),signs:d.mix(GLYPHS).slice(0,level > 1 ? 3 : 2),
      lights:Array.from({length:steps},() => ({colour:d.pick(LIGHTS),blinks:d.roll() < .5})),steps:[]}
    const s = {cut:[]}
    while (r.steps.length < steps) { r.steps.push(step(d,r,seen(r,s),rules,twice)); s.cut.push(target(r,s)) }
    return r
  }
}
function condition(d, r, v) {
  const colour = d.pick(COLOURS)
  return d.pick([() => ['odd',d.roll() < .5],() => ['digit',String(d.upto(10))],() => ['light',d.pick(LIGHTS)],() => ['blink',d.roll() < .5],
    () => ['sign',d.roll() < .5 ? d.pick(r.signs) : d.pick(GLYPHS),d.roll() < .7],() => ['count',colour,d.upto(4)],() => ['count',colour,v.whole.filter(k => r.wires[k] === colour).length],
    () => [d.roll() < .5 ? 'first' : 'last',colour]])()
}
// The rules of one step: which of them is the first to fit is drawn first.
function step(d, r, v, rules, twice) {
  const right = d.upto(rules)
  for (;;) {
    const two = d.mix([...Array(rules-1).keys()]).slice(0,twice), list = []
    for (let k = 0; k < rules; k++) {
      const rule = {when:[],cut:d.pick([() => ['nth',d.upto(v.whole.length)],() => ['end'],() => ['of',d.pick(COLOURS),d.roll() < .5],() => ['of',r.wires[d.pick(v.whole)],d.roll() < .5]])()}
      // The last is for when none of the others fits.
      while (k < rules-1 && (!rule.when.length || rule.when.length < (two.includes(k) ? 2 : 1))) {
        const c = condition(d,r,v)
        if (!rule.when.some(w => kin(w) === kin(c))) rule.when.push(c)
      }
      list.push(rule)
    }
    if (list.findIndex(rule => fits(rule,r,v)) !== right) continue
    const ends = list.map(rule => meant(rule.cut,r,v))
    // It must be there to be cut, the rules must differ in what they ask, and
    // none may say what another has said already.
    if (ends[right] === undefined || new Set(ends).size < 2 || ends.filter(e => e === ends[right]).length > 1+(rules > 3 ? 1 : 0)) continue
    if (new Set(list.map(rule => rule.when.map(kin).sort().join())).size < rules) continue
    return list
  }
}
// Two conditions of a kin could rule each other out, or say the same.
const kin = ([kind,a]) => kind === 'odd' || kind === 'digit' ? 'serial' : kind === 'count' || kind === 'sign' ? kind+a : kind

export const bomb = {make,fresh:() => ({cut:[],of:0}),
  act(r, s, move) {
    const k = move?.cut
    if (!Number.isInteger(k) || !r.wires[k] || s.cut.includes(k)) return null
    if (k !== target(r,s)) return 'miss'
    s.cut.push(k)
    s.of = r.steps.length
    return s.cut.length === r.steps.length ? 'done' : 'ok'
  },
  share:s => s.of ? s.cut.length/s.of : 0,
  solve:(r, s) => ({cut:target(r,s)}),
  // What the eyes may read out or send, and what the hand may.
  rows:(r, s) => (r.steps[Math.min(s.cut.length,r.steps.length-1)]).map((rule,k) => (k+1)+'. '+words(rule).join(' → ')),
  tell(r, s, at) {
    const v = seen(r,s)
    return at === 'seri' ? 'Seri '+r.serial : at === 'đèn' ? 'Đèn '+v.light.colour+', '+(v.light.blinks ? 'nhấp nháy' : 'sáng đều') : at === 'hình' ? 'Hình: '+r.signs.join(', ')
      : 'Dây từ trên xuống: '+v.whole.map(k => r.wires[k]).join(', ')
  }}
