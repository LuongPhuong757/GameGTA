// The cipher: on the device a mark and a word in cipher, over a lock of
// letter wheels; on the sheet the key for every mark. Three ways to write it:
// letters moved along the alphabet, a square of letters read by numbers, or
// signs that stand for letters.
import {dice} from './dice.js'
import {GLYPHS} from './glyphs.js'

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const MARKS = ['KIM','MỘC','THỦY','HỎA','THỔ']
export const WORDS = [null,
  ['BIEN','SONG','NUOC','THAP','CANG','TRAM','KHOI','MUOI','DUOC','KIEM','CHIM','LINH','DIEN','THEP','KHOA','BANG','GIAY','TRUA','CHIN','XANH','VANG','TRON','QUAN','THAN','HANG','NANG','TOAN','CHOT','PHAO','DONG'],
  ['THUOC','THUNG','TRANG','CHUOI','DUONG','TRONG','XUONG','THANG','NHANH','PHONG','CHANH','TRUNG','KHOAN','THANH','CHIEU','BUONG','LUONG','TUONG','GIANG','QUANG','MUONG','CAUTO','TAUHO','BENDO','CUAGO','DAODA'],
  ['THUYEN','CHUONG','TRUONG','CHUYEN','PHUONG','NGHIEM','THUONG','TRUYEN','HALONG','CANTHO','CONDAU','SAIGON','DENPHA','CAUTAY','TAUHOA','NHAMAY','BENTAU','HAMNGO','CONGTO','LAUDAI']]
const GRADE = [null,{marks:2},{marks:3},{marks:3}], WHEEL = 6

function make(seed, level = 1) {
  const d = dice(seed), list = WORDS[level], marks = d.mix(MARKS).slice(0,GRADE[level].marks), own = d.upto(marks.length)
  const word = d.pick(list), kind = d.pick(['shift','square','signs'])
  const r = {kind,marks,mark:marks[own],word}
  if (kind === 'shift') {
    // Never round the end of the alphabet: there is only one way to count.
    const at = [...word].map(c => ALPHABET.indexOf(c)), ways = [-5,-4,-3,-2,2,3,4,5].filter(n => at.every(a => a+n >= 0 && a+n < 26))
    // A word with both an A and a Y can only go up by one.
    const right = d.pick(ways.length ? ways : [1]), others = d.mix([-5,-4,-3,-2,-1,1,2,3,4,5].filter(n => n !== right))
    r.keys = marks.map((_,k) => k === own ? right : others.pop())
    r.sent = at.map(a => ALPHABET[a+right])
  } else if (kind === 'square') {
    // Five by five; no word here has a W.
    r.square = d.mix([...ALPHABET].filter(c => c !== 'W')).join('')
    // Of the marks some give the row first and some the column.
    const row = d.roll() < .5
    r.keys = marks.map((_,k) => k === own ? row : k === (own+1)%marks.length ? !row : d.roll() < .5)
    r.sent = [...word].map(c => { const n = r.square.indexOf(c), a = Math.floor(n/5)+1, b = n%5+1; return row ? ''+a+b : ''+b+a })
  } else {
    r.signs = d.mix(GLYPHS).slice(0,level > 1 ? 10 : 8)
    const own1 = [...new Set(word)], spare = d.mix([...'ABCDEGHIKLMNOPQRSTUVXY'].filter(c => !own1.includes(c)))
    r.keys = marks.map((_,k) => {
      const letters = k === own ? d.mix([...own1,...spare.slice(0,r.signs.length-own1.length)]) : d.mix([...'ABCDEGHIKLMNOPQRSTUVXY']).slice(0,r.signs.length)
      return letters.join('')
    })
    r.sent = [...word].map(c => r.signs[r.keys[own].indexOf(c)])
    // Under no other mark does it read the same.
    if (r.keys.some((key,k) => k !== own && read(r,k) === word)) return make(seed+1,level)
  }
  // The wheels: letters of other words as well, so that none can be guessed
  // from the wheels alone.
  const near = d.mix(list.filter(w => w !== word)).slice(0,4)
  r.wheels = [...word].map((c,k) => {
    const all = [...new Set([c,...near.map(w => w[k])])]
    for (const more of d.mix([...'ABCDEGHIKLMNOPQRSTUVXY'])) if (all.length < WHEEL && !all.includes(more)) all.push(more)
    const wheel = d.mix(all)
    // None of them stands right to begin with.
    if (wheel[0] === c) wheel.push(wheel.shift())
    return wheel.join('')
  })
  return r
}
// The word as it reads under the k-th mark.
export function read(r, k = r.marks.indexOf(r.mark)) {
  const key = r.keys[k]
  return r.sent.map(c => r.kind === 'shift' ? ALPHABET[ALPHABET.indexOf(c)-key] : r.kind === 'signs' ? key[r.signs.indexOf(c)] : r.square[key ? (c[0]-1)*5+(c[1]-1) : (c[1]-1)*5+(c[0]-1)]).join('')
}
// What a mark says is to be done.
export const rule = (r, k) => r.marks[k]+': '+(r.kind === 'shift' ? (r.keys[k] > 0 ? 'lùi ' : 'tiến ')+Math.abs(r.keys[k])+' chữ' : r.keys[k] ? 'số đầu là HÀNG' : 'số đầu là CỘT')

export const cipher = {make,fresh:() => ({open:false}),
  act(r, s, move) {
    if (s.open || typeof move?.word !== 'string' || move.word.length !== r.word.length) return null
    if (move.word !== r.word) return 'miss'
    s.open = true
    return 'done'
  },
  share:s => s.open ? 1 : 0,
  solve:r => ({word:read(r)}),
  rows:r => r.kind === 'signs' ? r.signs.map((g,n) => g+': '+r.marks.map((m,k) => m+' '+r.keys[k][n]).join(', '))
    : [...r.marks.map((_,k) => rule(r,k)),...r.kind === 'square' ? [0,1,2,3,4].map(n => 'Hàng '+(n+1)+': '+[...r.square.slice(n*5,n*5+5)].join(' ')) : []],
  tell:(r, s) => 'Dấu '+r.mark+'. Mật mã: '+r.sent.join(r.kind === 'shift' ? ' ' : ', ')}
