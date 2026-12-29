// Who is who: the name each player goes by, his colour, and what he wears on
// his head, his face and his back. Kept on his machine, told to the others
// when it changes or somebody comes (never each tick), and settled so that no
// two in a room have the same colour. Plain sums; how it is drawn is in
// soldier/outfit.js and soldier/paint.js.
import {NAMES} from './crew.js'

// None is an enemy's own (soldier/roles.js: orange, yellow, white, blue), nor
// the red of the enemy on the maps. The first five, the seats' own, are as far
// apart as they go, by lightness too, for those who see fewer hues.
export const COLOURS = [
  {name:'Xanh ngọc',hue:'#1fd9c4'},{name:'Cánh sen',hue:'#e8249c'},{name:'Nõn chuối',hue:'#b8f03a'},{name:'Tím',hue:'#8d4dff'},
  {name:'Hồng phấn',hue:'#ffa3cf'},{name:'Xanh lá',hue:'#1fa653'},{name:'Oải hương',hue:'#c9b0ff'},{name:'Mận chín',hue:'#9c1c4e'}]
// What is written on it: dark on the light ones, white on the others.
export const inkOn = hue => { const [r,g,b] = [1,3,5].map(k => parseInt(hue.slice(k,k+2),16)); return .3*r+.59*g+.11*b > 128 ? '#14121a' : '#ffffff' }
// `who`: which character he is (../soldier/cast.js), all alike but in looks.
export const WEARS = {
  who:['Đặc nhiệm','Nữ trinh sát','Nữ du kích','Biệt kích','Lão binh'],
  head:['Không','Mũ nồi','Mũ tai bèo','Mũ lưỡi trai','Khăn buộc'],
  face:['Không','Kính râm','Kính bảo hộ','Khăn rằn'],
  back:['Không','Ba lô','Bộ đàm']}
export const SLOTS = Object.keys(WEARS)
export const LONGEST = 12

// A name as it may be shown: letters of any tongue, digits and a few signs.
// Marks left over once the letters are made whole are piled on, not written.
export const cleanName = text => typeof text !== 'string' ? '' : [...text.slice(0,200).normalize('NFC').replace(/\s+/gu,' ').replace(/[^\p{L}\p{N} ._'’-]/gu,'').replace(/ +/g,' ').trim()].slice(0,LONGEST).join('').trim()
const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : null
export const colourOf = v => whole(v,COLOURS.length)
// What another machine says of its player, whatever it is: {name, colour,
// head, face, back}, each null where nothing sound was said.
export const readLook = o => ({name:cleanName(o?.n),colour:colourOf(o?.c),who:whole(o?.p,WEARS.who.length),head:whole(o?.h,WEARS.head.length),face:whole(o?.f,WEARS.face.length),back:whole(o?.b,WEARS.back.length)})

const rgb = COLOURS.map(({hue}) => [1,3,5].map(k => parseInt(hue.slice(k,k+2),16)/255))
// How unlike two of them are: lightness for everyone, then the two hues.
const apart = (a, b) => { const [r,g,u] = [0,1,2].map(k => rgb[a][k]-rgb[b][k]); return 2*Math.abs(.3*r+.59*g+.11*u)+Math.abs(r-g)*.5+Math.abs(.5*(r+g)-u) }

/* Who has which colour. `list`: [{id, colour}] in the order they came, what
   each asks for, null while nothing is known of it. Whoever came first keeps
   his; a later one who asks for the same is given a free one, the most
   unlike all the others'. What nobody asks for alone is given, so that one
   who takes what he was given (createLooks) moves no one else. */
export function settle(list) {
  const out = new Map(), asked = new Set(list.map(p => p.colour).filter(c => c !== null)), used = new Set()
  for (const p of list) if (p.colour !== null && !used.has(p.colour)) { used.add(p.colour); out.set(p.id,p.colour) }
  for (const known of [true,false]) for (const p of list) {
    if (out.has(p.id) || (p.colour !== null) !== known) continue
    const others = new Set([...asked,...used]), least = c => Math.min(9,...[...others].map(o => apart(c,o)))
    const free = COLOURS.map((_,c) => c).filter(c => !others.has(c)), own = p.id-1
    const c = !known && free.includes(own) ? own : free.reduce((a,b) => least(b) > least(a)+1e-9 ? b : a)
    used.add(c)
    out.set(p.id,c)
  }
  return out
}

const KEY = 'squad-look', ROOM = 'squad-look-room'
const shelf = where => ({read(key) { try { return JSON.parse(globalThis[where]?.getItem(key)) } catch { return null } },
  write(key, value) { try { globalThis[where]?.setItem(key,JSON.stringify(value)) } catch { /* private window */ } }})

/* The looks of all in the room, or of the player alone. `send(who, data)`: to
   one of them, or to all with 0; `changed(id)`: one looks otherwise now.
   `keep` lasts on this machine, `stay` as long as the page's window. */
export function createLooks({send = () => {}, changed = () => {}, keep = shelf('localStorage'), stay = shelf('sessionStorage')} = {}) {
  const own = {name:'',colour:null,who:null,head:null,face:null,back:null}
  const was = keep.read(KEY)
  Object.assign(own,readLook({n:was?.name,c:was?.colour,p:was?.who,h:was?.head,f:was?.face,b:was?.back}))
  // `self`: his seat, 0 alone; `order`: the seats, first come first; `said`:
  // what is known of each; `claim`: the colour this one asks for in this room.
  let self = 0, code = null, order = [], claim = null, given = new Map(), shown = new Map()
  const said = new Map()
  // By his seat, what he has not chosen: no two of them start alike.
  const filled = (o, id) => { const k = Math.max(0,(id || 1)-1)%NAMES.length; return {name:o?.name || NAMES[k],who:o?.who ?? k,head:o?.head ?? (k+1)%WEARS.head.length,face:o?.face ?? 0,back:o?.back ?? 1} }
  function look(id = self) {
    const o = id === self ? own : said.get(id), colour = id === self && !code ? own.colour ?? 0 : given.get(id) ?? Math.max(0,id-1)%COLOURS.length
    return {id,...filled(o,id),colour,hue:COLOURS[colour].hue}
  }
  const word = () => { const l = look(); return {look:{n:own.name,c:claim,p:l.who,h:l.head,f:l.face,b:l.back}} }
  // Settles the colours anew. Who was not given his own takes what he got for
  // his own from now on, so that it stays his when the other one leaves.
  function sort() {
    let told = false
    if (code) {
      given = settle(order.map(id => ({id,colour:id === self ? claim : said.get(id)?.colour ?? null})))
      if (given.has(self) && given.get(self) !== claim) { claim = given.get(self); stay.write(ROOM,{code,colour:claim}); told = true }
    }
    for (const id of new Set([self,...order])) { const now = JSON.stringify(look(id)); if (shown.get(id) !== now) { shown.set(id,now); changed(id) } }
    return told
  }
  const listed = (list, id) => { if (Array.isArray(list)) order = list.filter((n,k) => Number.isInteger(n) && list.indexOf(n) === k); if (!order.includes(id)) order.push(id) }
  return {look,sort:() => { sort() },get own() { return {...own} },get order() { return [...order] },
    nameOf:id => look(id).name,
    // Whether another in the room has it.
    taken:c => !!code && [...given].some(([id,g]) => g === c && id !== self),
    // Into a room, or into it again: his seat and all of them as they came.
    enter(room, id, list) {
      if (code !== room) said.clear()
      const old = stay.read(ROOM)
      if (code !== room || claim === null) claim = (old?.code === room ? colourOf(old.colour) : null) ?? own.colour ?? id-1
      code = room
      self = id
      order = []
      listed(list,id)
      for (const n of [...said.keys()]) if (!order.includes(n)) said.delete(n)
      shown.clear()
      sort()
      send(0,word())
    },
    came(id, list) { listed(list,id); sort(); send(id,word()) },
    // `back`: he may only be loading the next chapter; his is kept for him.
    left(id, back) { if (back) return; order = order.filter(n => n !== id); said.delete(id); shown.delete(id); given.delete(id); sort() },
    heard(id, data) { if (id === self) return false; const first = !said.has(id); said.set(id,readLook(data)); if (sort()) send(0,word()); return first },
    leave() { code = claim = null; self = 0; order = []; said.clear(); given.clear(); shown.clear(); sort() },
    // His own choice, any part of it. A colour another has is not to be had.
    choose(o) {
      const next = {...own}
      if ('name' in o) next.name = cleanName(o.name)
      for (const s of SLOTS) if (s in o) next[s] = whole(o[s],WEARS[s].length) ?? own[s]
      if ('colour' in o && colourOf(o.colour) !== null && ![...given].some(([id,g]) => code && g === o.colour && id !== self)) { next.colour = o.colour; if (code) { claim = o.colour; stay.write(ROOM,{code,colour:claim}) } }
      if (JSON.stringify(next) === JSON.stringify(own) && !('colour' in o)) return
      Object.assign(own,next)
      keep.write(KEY,own)
      sort()
      if (code) send(0,word())
    }}
}
