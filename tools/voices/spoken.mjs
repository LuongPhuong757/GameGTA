// What is said of what is written: numbers and signs in words, foreign names as
// a Vietnamese says them, and nothing of what is only there to be read.
const ONES = ['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín']
// Up to 999 999, as it is read out.
export function number(n) {
  if (n >= 1000) { const rest = n%1000; return number(Math.floor(n/1000))+' nghìn'+(rest ? ' '+(rest < 100 ? 'không trăm '+(rest < 10 ? 'linh ' : '') : '')+number(rest) : '') }
  if (n >= 100) { const rest = n%100; return ONES[Math.floor(n/100)]+' trăm'+(rest ? ' '+(rest < 10 ? 'linh ' : '')+number(rest) : '') }
  if (n < 10) return ONES[n]
  const tens = Math.floor(n/10), one = n%10
  return (tens === 1 ? 'mười' : ONES[tens]+' mươi')+(one ? ' '+(one === 5 ? 'lăm' : one === 1 && tens > 1 ? 'mốt' : ONES[one]) : '')
}
// By whole words, as they stand in the lines.
const WORDS = {
  TNT:'tê en tê', Venice:'Vê nít', 'San Marco':'San Mác cô', Kyoto:'Ky ô tô', Eiffel:'Ép phen', Shift:'síp',
  AWM:'a vê kép em', Kar98k:'ca chín tám', M4:'em bốn', AK:'a ca', 'ăng-ten':'ăng ten', 'ăng ten':'ăng ten'
}
// A letter by itself is a key, or the name of a place.
const LETTERS = {A:'a',B:'bê',C:'xê',D:'đê',E:'e',F:'ép',G:'giê',H:'hát',M:'em',Q:'quy',R:'e rờ',T:'tê',V:'vê',X:'ích xì',Y:'i dài',Z:'dét'}
const LETTER = '\\p{L}\\p{M}\\p{N}'
const words = (text, table) => Object.entries(table).reduce((s,[from,to]) => s.replace(new RegExp(`(?<![${LETTER}])${from}(?![${LETTER}])`,'gu'),to),text)

/* → what is said, in pieces with a breath between them (at "..."); [] if there
   is nothing to say. */
export function spoken(text) {
  let s = text.normalize('NFC').replace(/\([^)]*\)/g,' ').replace(/♪/g,' ')
  s = words(words(s,WORDS),LETTERS)
  s = s.replace(/(\d+),(\d+)/g,(_,a,b) => number(+a)+' phẩy '+[...b].map(d => ONES[d]).join(' ')).replace(/\d+/g,n => number(+n))
  s = s.replace(/…/g,'...').replace(/\.{3,}\s*([?!])/g,'$1').replace(/\.{4,}/g,'...').replace(/[—–]\s*$/,'.').replace(/\s*[—–]\s*/g,', ').replace(/:\s*["“]/g,', ').replace(/["“”]/g,'').replace(/[:;]/g,',')
    .replace(/([?!])\s*\.(?!\.)/g,'$1').replace(/\s+/g,' ').replace(/\s+([,!?]|\.(?!\.))/g,'$1').trim()
  // A breath only between pieces long enough to be said by themselves.
  const long = p => (p.match(/[\p{L}\p{M}]+/gu) ?? []).length >= 3
  const out = []
  for (const raw of s.split(/\s*(?:\.\.\.|\|)\s*/)) {
    const piece = raw.trim()
    if (!/\p{L}/u.test(piece)) continue
    const last = out.at(-1)
    if (last !== undefined && !(long(last) && long(piece))) out[out.length-1] = last+(/[.!?,]$/.test(last) ? ' ' : /^\p{Lu}/u.test(piece) ? '. ' : ', ')+piece
    else out.push(piece)
  }
  return out.map((p,k) => { const q = /[.!?,]$/.test(p) ? p : p+(k < out.length-1 && !/^\p{Lu}/u.test(out[k+1]) ? ',' : '.'); return q[0].toUpperCase()+q.slice(1) })
}
// How many syllables there are in it: in Vietnamese, the words.
export const syllables = text => (text.replace(/\[[^\]]*\]/g,' ').match(/[\p{L}\p{M}]+/gu) ?? []).length
