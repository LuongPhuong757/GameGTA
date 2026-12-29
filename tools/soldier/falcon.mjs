// The squad's badge: a falcon with its wings thrown up, head turned, about to stoop. One outline for all who
// wear it: src/soldier/film/falcon.js holds what this writes; heroes.py and sheets.mjs read it there.
// Straight lines only, whole numbers, y down, within 100 of the middle: a figure any of them can fill (even-odd).
// usage: node tools/soldier/falcon.mjs            → src/soldier/film/falcon.js
import {writeFileSync} from 'node:fs'
const line = (d) => {   // an outline of M, L, C → its points
  const n = d.match(/[MLC]|-?[\d.]+/g), out = []; let k = 0, c = 'M'; const num = () => +n[k++]
  while (k < n.length) {
    if (/[MLC]/.test(n[k])) c = n[k++]
    if (c !== 'C') { out.push([num(),num()]); continue }
    const a = out.at(-1), [b,q,e] = [[num(),num()],[num(),num()],[num(),num()]]
    for (let i = 1; i <= 7; i++) { const t = i/7, s = 1-t; out.push([0,1].map(j => s*s*s*a[j]+3*s*s*t*b[j]+3*s*t*t*q[j]+t*t*t*e[j])) }
  }
  return out
}
// One wing, his left as we see it: the leading edge to the point, then the long feathers one by one, then the short.
const wing = 'M9,-14 C20,-26 30,-32 41,-40 C52,-49 66,-66 95,-88 C95,-74 92,-62 86,-51 L82,-55 C83,-42 80,-31 74,-21 L70,-26 C70,-14 66,-5 59,3 L55,-2 C54,9 49,16 42,22 L38,16 C36,25 31,31 25,35 L21,28 C18,33 14,36 9,37'
// Cuts in it, by which it is feathers and not a sail.
const cuts = ['M22,-14 C38,-22 54,-38 70,-56 L72,-53 C57,-33 41,-16 24,-8','M24,2 C36,-3 47,-12 57,-24 L59,-21 C50,-7 38,3 26,8']
const body = 'M-6,-40 C-11,-32 -15,-22 -15,-8 C-15,12 -11,28 -8,42 L-19,84 L-9,79 L-6,91 L0,83 L6,91 L9,79 L19,84 L8,42 C11,28 15,12 15,-8 C15,-20 13,-28 10,-34 L12,-39 C15,-40 18,-39 20,-34 C25,-42 24,-51 17,-55 C12,-63 1,-65 -5,-59 C-10,-54 -10,-46 -6,-40'
const eye = 'M7,-55 C10,-57 13,-55 13,-52 C11,-50 8,-51 7,-55', cheek = 'M3,-46 L8,-46 L7,-35 L3,-39', tail = ['M-5,52 L-2,52 L-3,78 L-8,74','M5,52 L2,52 L3,78 L8,74']
const flip = p => p.map(([x,y]) => [-x,y]), all = [...[wing,...cuts].map(line).flatMap(p => [p,flip(p)]),...[body,eye,cheek,...tail].map(line)]
const text = all.map(p => 'M'+p.map(q => q.map(v => Math.round(v*10)/10).join(',')).join('L')+'Z').join('')
writeFileSync(new URL('../../src/soldier/film/falcon.js',import.meta.url),`// The squad's falcon, written by tools/soldier/falcon.mjs: within 100 of the middle, y down, to be filled 'evenodd'.\nexport const FALCON = '${text}'\n`)
