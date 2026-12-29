// Those who hold the open houses, and what is found there. A house's men
// go their rounds in it (../rounds.js) till the player comes in or fires on them, one team at a
// time; once shot they are not back till the chapter starts anew.
import {createCrew} from '../../squad/crew.js'
import {FLOOR,STREET,inside,rooms} from './plans.js'

// How near the player its men are put in place, and how far off they go; and
// how near its box is put out. Room is left among the men (`MOST`) for those
// who come for the player.
const NEAR = 58, GONE = 82, DOOR = 14, ROOM = 4, FAR = 150

export function createGarrisons({foes, motor, ground, gear, battle, camps = null, say, skill = .8, on = () => {}, crew = createCrew({motor,player:{down:false},ground})}) {
  const p = motor.position
  const list = rooms.map(r => {
    const all = r.watch.flatMap((team,k) => team.map(at => ({...r.at(at),team:k})))
    const patches = r.watch.map((_,k) => { const mine = all.filter(w => w.team === k), n = mine.length; return {x:mine.reduce((s,w) => s+w.x,0)/n,z:mine.reduce((s,w) => s+w.z,0)/n,r:Math.min(9,r.d/2-1)} })
    const home = {id:'house-'+r.plan,room:r,all,patches,yaw:0,down:new Set(),team:-1,done:false,box:null,emptied:false,lent:false,
      rounds:{r:8,stay:0,inward:true,within:(x,z) => inside(r,x,z,-.7)},leash:24}
    home.killed = man => {
      home.down.add(man.post)
      const {team} = all[man.post]
      if (all.some((w,k) => w.team === team && !home.down.has(k))) return
      home.team = -1
      if (home.down.size < all.length) return
      home.done = true
      say('goal')
      const news = {head:'Đã dọn sạch '+r.name.toLowerCase(),line:home.emptied ? '' : 'Có thùng tiếp tế bên trong',time:3}
      battle.news = news
      battle.told?.({news,cue:'goal'})
      on(home)
    }
    return home
  })
  const from = (h, p) => { const [a,b,c,d] = h.room.box; return Math.hypot(Math.max(a-p.x,0,p.x-c),Math.max(b-p.z,0,p.z-d)) }
  const off = h => crew.list.reduce((d,c) => Math.min(d,from(h,c.position)),Infinity)
  const within = h => crew.up().some(({position:p}) => inside(h.room,p.x,p.z) && p.y < h.room.top)

  function supply(h, far) {
    if (h.emptied || !gear?.loot) return
    const there = h.box && gear.loot.list.includes(h.box)
    if (h.box && !there) { h.emptied = true; h.box = null; return }
    if (!there && far < NEAR) {
      const at = h.room.at(h.room.stash)
      h.box = gear.loot.add('box',motor.position.clone().set(at.x,STREET+FLOOR,at.z),h.id)
      h.box.holds = {ammo:1,...h.room.holds}
      // Every other house has a vest, the rest a helmet.
      h.box.armour = [list.indexOf(h)%2 ? 'helmet' : 'vest',2]
      // Not marked on the picture till he is all but in there.
      Object.assign(h.box,{turn:0,near:18})
    } else if (there && far > FAR) { gear.loot.list.splice(gear.loot.list.indexOf(h.box),1); h.box = null }
  }
  // `following`: another machine has the men; here are only the boxes, which
  // everyone finds for himself.
  function step() {
    if (guests.following) { battle.indoors = guests.busy; for (const h of list) { const far = from(h,p); if (far <= FAR+20 || h.box) supply(h,far) } return }
    const fight = battle.state === 'fight' || battle.state === 'gap', busy = fight || !!camps?.engaged
    battle.indoors = false
    // The nearest first, a man a tick: there may not be enough for all.
    let sent = false
    for (const {h,far} of list.map(h => ({h,far:off(h)})).sort((a,b) => a.far-b.far)) {
      if (far > FAR+20 && !h.box) continue
      supply(h,from(h,p))
      const here = foes.men.filter(m => m.on && !m.dead && m.home === h)
      const mine = within(h)
      // Others have the house: its own men are not there, nor come back.
      if (h.lent) { for (const m of here) foes.dismiss(m); h.team = -1; continue }
      // Others need the places: those no one has met yet give theirs up.
      if (far > GONE || fight && h.team < 0 && far > DOOR && here.length) { for (const m of here) foes.dismiss(m); h.team = -1; continue }
      if (!sent && !h.done && !mine && ground.ready && far < (fight ? DOOR : NEAR)) {
        const k = h.all.findIndex((_,k) => !h.down.has(k) && here.every(m => m.post !== k))
        const on = foes.men.filter(m => m.on && !m.dead).length
        if (k >= 0 && (far < DOOR || on < ROOM)) { const w = h.all[k]; sent = true; foes.enlist(w,skill,{home:h,post:k,patch:h.patches[w.team]}) }
      }
      const stung = here.find(m => m.stung)
      if (h.team < 0 && here.length && (stung || mine && !busy)) h.team = h.all[(stung ?? here.reduce((a,m) => m.post < a.post ? m : a)).post].team
      // He has gone, and they do not follow him into the street for long.
      if (h.team >= 0 && far > 40) h.team = -1
      for (const m of here) { m.calm = h.all[m.post].team !== h.team; m.stung = false }
      if (h.team >= 0 && here.length) battle.indoors = true
    }
  }
  // `fresh`: everything from the start; else only the teams some were left of.
  function reset(fresh = false) {
    battle.indoors = false
    for (const h of list) {
      h.team = -1
      h.box = null
      if (fresh) { h.down.clear(); h.done = h.emptied = h.lent = false; continue }
      const left = k => h.all.some((w,n) => w.team === k && !h.down.has(n))
      for (const n of [...h.down]) if (left(h.all[n].team)) h.down.delete(n)
    }
  }
  const guests = {following:false,busy:false,list,step,reset,
    // For someone the story has in there: `id` a plan's name; `done`: they are
    // down, and the house is as good as cleared. Its box stays.
    lent(id, done = false) { const h = list.find(h => h.room.plan === id); if (h) { h.lent = true; h.done ||= done } },
    pack:() => [battle.indoors ? 1 : 0,...list.map(h => h.done ? 1 : 0)],
    follow([busy,...done]) { guests.busy = !!busy; done.forEach((d,k) => { if (list[k]) list[k].done = !!d }) },
    get engaged() { return list.some(h => h.team >= 0) },
    // For the small map: the houses that stand open.
    marks:() => list.map(h => ({kind:'house',x:h.room.middle.x,z:h.room.middle.z,done:h.done}))}
  return guests
}
