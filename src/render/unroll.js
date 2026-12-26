// Short loops of a shader written out, turn by turn.
//
// On Apple's graphics cards the browser guards every loop with a write to
// memory, so that a loop without end cannot hang the machine. That write
// makes the whole program keep its numbers in memory: one loop of two turns
// in the wall glass, even where it was never run, took half of each picture's
// time. A loop whose number of turns is known is therefore written out before
// its shader is built; what it reckons stays the same.

const TURNS = 16, LONGEST = 24000
const HEAD = /\bfor\s*\(\s*int\s+(\w+)\s*=\s*(\w+)\s*;\s*\1\s*(<=|>=|<|>)\s*(\w+)\s*;\s*(?:\1\s*(\+\+|--)|(\+\+|--)\s*\1)\s*\)\s*\{/g

// The whole numbers a shader names, by #define or const int. One named twice
// with two values is left alone, unless the second only stands in for none.
function named(text) {
  const by = new Map()
  const say = (name,value,spare) => {
    if (!by.has(name)) by.set(name,value)
    else if (!spare && by.get(name) !== value) by.set(name,NaN)
  }
  for (const m of text.matchAll(/(#\s*ifndef\s+(\w+)\s*\n\s*)?#\s*define\s+(\w+)[ \t]+(\S+)[ \t]*(?=\n|$)/g))
    say(m[3],/^\d+$/.test(m[4]) ? +m[4] : NaN,m[2] === m[3])
  for (const m of text.matchAll(/\bconst\s+int\s+(\w+)\s*=\s*(\d+)\s*;/g)) say(m[1],+m[2])
  return by
}

function end(text,open) {
  let deep = 1, i = open
  for (; i < text.length && deep; i++) {
    if (text[i] === '{') deep++
    else if (text[i] === '}') deep--
  }
  return deep ? -1 : i
}

function turns(m,names) {
  const value = word => /^\d+$/.test(word) ? +word : names.get(word) ?? NaN
  const a = value(m[2]), b = value(m[4]), up = (m[5] ?? m[6]) === '++', out = []
  if (Number.isNaN(a+b) || up !== m[3].startsWith('<')) return null
  const on = {'<':k => k < b,'<=':k => k <= b,'>':k => k > b,'>=':k => k >= b}[m[3]]
  for (let k = a; on(k); k += up ? 1 : -1) if (out.push(k) > TURNS) return null
  return out
}

function written(text,names) {
  let out = '', from = 0
  HEAD.lastIndex = 0
  for (let m; (m = HEAD.exec(text));) {
    const open = m.index+m[0].length, close = end(text,open)
    if (close < 0) break
    // The loops inside it first.
    const at = HEAD.lastIndex, inside = written(text.slice(open,close-1),names)
    HEAD.lastIndex = at
    const list = turns(m,names), name = m[1]
    const plain = list && inside.length*list.length < LONGEST &&
      !/\b(break|continue)\b|#\s*define/.test(inside) &&
      !new RegExp(`\\b${name}\\s*([-+*/]?=(?!=)|\\+\\+|--)|\\bint\\s+${name}\\b`).test(inside)
    out += text.slice(from,m.index)
    out += plain ? list.map(k => '{'+inside.replace(new RegExp(`(?<![.\\w])${name}\\b`,'g'),k)+'\n}').join('\n') : m[0]+inside+'}'
    from = HEAD.lastIndex = close
  }
  return out+text.slice(from)
}

export function unroll(text) {
  if (!/\bfor\s*\(/.test(text)) return text
  const bare = text.replace(/\/\*[\s\S]*?\*\//g,' ').replace(/\/\/[^\n]*/g,'')
  return written(bare,named(bare))
}

// Every shader this context is given goes through it.
export function unrolled(gl) {
  if (!gl?.shaderSource) return
  const give = gl.shaderSource.bind(gl)
  gl.shaderSource = (shader,text) => give(shader,unroll(text))
}
