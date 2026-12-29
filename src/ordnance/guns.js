// Every gun there is, as plain numbers, and the three the soldier has on him:
// two long ones and one at his side. What they look like is in armory.js, how
// they fire in soldier/rifle.js.
//
// `rate` seconds between rounds; `power`: 1 does some 36 to the body;
// `size` of a magazine; `left` rounds that come with one found, `most` that
// can be carried; `wide`, `fine`, `kick`: how it scatters from the hip and
// with the sights on, and how it jumps, 1 being middling; `far` [from, to, share]: where it weakens and
// to what; `muzzle` in the rifle's own frame.
import {HARDY} from '../soldier/growth.js'

const FAR = [70,200,.7]
export const GUNS = {
  rifle:{name:'M4',kind:'main',auto:true,rate:.13,power:1.25,size:30,left:60,most:210,reload:2.35,wide:.85,fine:.8,kick:.75,far:FAR,muzzle:[0,.057,.46],voice:'rifle'},
  ak:{name:'AK-47',kind:'main',auto:true,rate:.16,power:1.7,size:30,left:90,most:210,reload:2.6,wide:1,fine:1,kick:1.05,far:FAR,muzzle:[0,.057,.50],voice:'heavy'},
  smg:{name:'MP5',kind:'main',auto:true,rate:60/880,power:.74,size:30,left:120,most:240,reload:2,wide:.62,fine:1.1,kick:.6,far:[20,70,.5],muzzle:[0,.057,.30],voice:'light'},
  shotgun:{name:'M870',kind:'main',rate:.82,power:.55,pellets:9,scatter:.042,size:8,left:24,most:56,reload:3,wide:.5,fine:.5,kick:3.2,far:[9,34,.12],muzzle:[0,.057,.52],voice:'shotgun',pump:.36},
  kar:{name:'Kar98k',kind:'main',rate:1.35,power:2.9,size:5,left:25,most:55,reload:3,wide:4.2,fine:.05,kick:3,scope:[3,6],muzzle:[0,.057,.67],voice:'sniper',pump:.5},
  awm:{name:'AWM',kind:'main',rare:true,rate:1.6,power:4.3,size:5,left:20,most:40,reload:3.3,wide:4.6,fine:.03,kick:3.6,scope:[4,10],muzzle:[0,.057,.76],voice:'magnum',pump:.55},
  minigun:{name:'Súng 6 nòng',kind:'main',rare:true,auto:true,rate:.05,power:.7,size:150,left:150,most:450,reload:4.6,wide:1.5,fine:2.6,kick:.32,spin:.65,slow:.72,far:FAR,hold:'hip',muzzle:[0,.02,.60],voice:'minigun'},
  pistol:{name:'P92',kind:'side',rate:.15,power:.85,size:15,left:45,most:90,reload:1.7,wide:.9,fine:1.5,kick:.9,far:[18,60,.5],hold:'pistol',muzzle:[0,.057,.02],voice:'pistol'},
  deagle:{name:'Desert Eagle',kind:'side',rate:.27,power:1.9,size:7,left:28,most:63,reload:1.9,wide:1.3,fine:1.5,kick:2.4,far:[25,80,.6],hold:'pistol',muzzle:[0,.057,.075],voice:'magnum'}
}
for (const [id,g] of Object.entries(GUNS)) g.id = id
export const COMMON = ['rifle','ak','smg','shotgun','kar','deagle'], RARE = ['awm','minigun']
// How often each of them turns up: the two that everyone carries most.
const OFTEN = ['rifle','rifle','rifle','ak','ak','ak','smg','smg','shotgun','kar','deagle']
export const common = luck => OFTEN[Math.min(OFTEN.length-1,Math.floor(luck*OFTEN.length))]

// How much of its harm a round still does `d` metres off.
export function reaches(gun, d) {
  if (!gun.far) return 1
  const [from,to,share] = gun.far, t = Math.max(0,Math.min(1,(d-from)/(to-from)))
  return 1-(1-share)*t
}
export const found = id => ({id,rounds:GUNS[id].size,left:GUNS[id].left})

// What is lost of the spare rounds by one who falls.
const LOST = .35, FIRST = [null,null,'pistol']
const whole = v => Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0

/* The guns on him: `slots`, two long ones and the one at his side, and `now`,
   which is in his hands. `store`: {read(), write(text)}, where they are kept
   from one chapter to the next. */
export function createRack(store = null) {
  const rack = {slots:[],now:0,last:0,size:GUNS.rifle.size,hardy:HARDY,
    get held() { return rack.slots[rack.now] },
    // The one to have in hand when he starts: a long one, if he has any.
    get first() { return Math.max(0,rack.slots.findIndex(Boolean)) },
    sizeOf:id => id === 'rifle' ? rack.size : GUNS[id].size,
    // How many spare rounds he can carry: the more the men stand, the more.
    mostOf:id => Math.round(GUNS[id].most*rack.hardy/HARDY),
    has:id => rack.slots.some(s => s?.id === id),
    // Whether he has a long gun at all.
    get armed() { return !!(rack.slots[0] || rack.slots[1]) },
    // Whether every gun of his is empty.
    get dry() { return rack.slots.every(s => !s || s.rounds+s.left < 1) },
    // `hardy`: what the men stand (soldier/growth.js).
    // How many men the rounds on him will bring down, by a middling shot: one
    // round in four strikes, and six of the first rifle's bring down one.
    get men() { return rack.slots.reduce((n,s) => n+(s ? (s.rounds+s.left)*GUNS[s.id].power*(GUNS[s.id].pellets ? 5 : 1)*(GUNS[s.id].scope ? .15 : .085)/rack.hardy : 0),0) },
    get short() { return rack.slots.some(s => s && s.left < rack.mostOf(s.id)) },
    // Room for one as it lies there, without giving up another; its own
    // rounds are always of use to one who has the same.
    fits(item) { const g = GUNS[item.id]; return rack.has(item.id) ? 'rounds' : g.kind === 'main' && rack.slots.slice(0,2).some(s => !s) ? 'free' : null },
    draw(n) {
      if (!rack.slots[n]) return false
      rack.now = n
      if (n < 2) rack.last = n
      return true
    },
    // Takes it up: {slot, gave: the one put down for it or null}, or
    // {rounds} if he has one and took only what was in it.
    take(item) {
      const same = rack.slots.find(s => s?.id === item.id), {kind} = GUNS[item.id]
      if (same) {
        const more = Math.max(0,Math.min(whole(item.rounds)+whole(item.left),rack.mostOf(item.id)-same.left))
        same.left += more
        return {rounds:more}
      }
      const free = [0,1].find(k => !rack.slots[k])
      const slot = kind === 'side' ? 2 : free ?? (rack.now < 2 ? rack.now : rack.last), gave = rack.slots[slot] ?? null
      rack.slots[slot] = {id:item.id,rounds:item.rounds,left:item.left}
      return {slot,gave}
    },
    // So many times what it takes to go on with for each of his guns: two
    // magazines, or four where they are small. How many rounds in all.
    refill(mags = 1) {
      let got = 0
      for (const s of rack.slots) {
        if (!s) continue
        const n = Math.max(0,Math.min(Math.ceil(rack.sizeOf(s.id)*mags*rack.hardy*(s.id === 'minigun' ? .5 : GUNS[s.id].size <= 15 ? 2 : 1)),rack.mostOf(s.id)-s.left))
        s.left += n; got += n
      }
      return got
    },
    // The chapter's own magazine for the first rifle (soldier/growth.js).
    grade(size) { rack.size = size; for (const s of rack.slots) if (s?.id === 'rifle') s.rounds = size },
    // Fallen: the guns stay, some of the rounds do not; at least one
    // magazine is left in each.
    fell() { for (const s of rack.slots) if (s) { s.rounds = rack.sizeOf(s.id); s.left = Math.floor(s.left*(1-LOST)) } rack.save() },
    // Back at the start of his task, with the rounds he had then (`had`, a
    // copy of the slots): the guns he has come by since stay as they are.
    back(had) { for (const s of rack.slots) if (s) { s.rounds = rack.sizeOf(s.id); s.left = had.find(h => h?.id === s.id)?.left ?? s.left } rack.save() },
    load() {
      let was = null
      try { was = JSON.parse(store?.read() ?? 'null') } catch { /* not one of ours */ }
      rack.slots = FIRST.map((first,k) => {
        const s = was?.slots?.[k], g = s && Object.hasOwn(GUNS,s.id) && GUNS[s.id]
        if (!g || g.kind !== (k < 2 ? 'main' : 'side')) return first && found(first)
        return {id:s.id,rounds:Math.min(whole(s.rounds),rack.sizeOf(s.id)),left:Math.min(whole(s.left),g.most*3)}
      })
      if (rack.slots[1] && rack.slots[1].id === rack.slots[0]?.id) rack.slots[1] = null
      rack.last = 0
      rack.now = rack.first
    },
    strip() { rack.slots = FIRST.map(id => id && found(id)); rack.last = 0; rack.now = rack.first; rack.save() },
    save() { store?.write(JSON.stringify({slots:rack.slots.map(s => s && {id:s.id,rounds:s.rounds,left:s.left})})) }}
  rack.load()
  return rack
}
// Where things are kept from chapter to chapter. `fresh`: nothing there is
// counted on, the story starts anew.
const shelf = (key, fresh) => ({
  read() { if (fresh) return null; try { return localStorage.getItem(key) } catch { return null } },
  write(text) { try { localStorage.setItem(key,text) } catch { /* private window */ } }
})
export const shelves = (fresh = false) => ({guns:shelf('swing-soldier-kit',fresh),armour:shelf('swing-soldier-armour',fresh)})
