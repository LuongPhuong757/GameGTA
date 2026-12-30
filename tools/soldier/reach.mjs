// Whether the player can get to everything a chapter asks of him, in the city
// as it is built: no post, place, crate or thing to blow up lies inside a
// house or under a roof, or where no way leads. play.mjs does not see this.
// Who is held indoors can be walked to from the street and out again; and as
// long as such a house is shut (story/locks.js) nobody gets into it, however he
// runs and jumps at its walls, windows and doors.
//
//   node tools/soldier/reach.mjs 3 [4 …]     (after: npx vite build --mode trial)
import {open} from './play.mjs'

const chapters = process.argv.slice(2)
let bad = 0
for (const n of chapters) {
  const {ev,wait,close,errors} = await open(`?chapter=${n}&thu&quality=low`,{w:480,h:270})
  await ev(() => { setInterval(() => { const s = __m.soldier; s.battle.health = 100; s.foes.clear?.(); s.locks.turn(2) },200) })
  const list = await ev(() => {
    const s = __m.soldier, {chapter} = s.story, out = []
    for (const [k,b] of chapter.beats.entries()) if (b.on) out.push({what:`beat ${k} ${b.place}`,x:b.on[0],z:b.on[1],y:b.on[2] ?? -19.2,r:b.within ?? 2.6})
    // The things of a search, and the doors he knocks at.
    for (const [k,b] of chapter.beats.entries()) for (const o of b.kind === 'wipe' || b.kind === 'hide' ? b.spots : []) out.push({what:`beat ${k} ${o.id}`,x:o.on[0],z:o.on[1],y:o.on[2] ?? -19.2,r:b.within ?? 1.9})
    const turn = (c, u, v) => ({x:c.x+u*Math.cos(c.yaw ?? 0)+v*Math.sin(c.yaw ?? 0),z:c.z-u*Math.sin(c.yaw ?? 0)+v*Math.cos(c.yaw ?? 0)})
    const bases = [chapter.base ?? s.sites?.find?.(c => c.id === chapter.post),...chapter.outposts ?? []]
    for (const base of bases) if (base) {
      out.push({what:'post '+base.letter,...turn(base,0,2),y:-19.2+(base.y ?? 0),r:3},{what:'its gate',...turn(base,...base.gate),y:-19.2+(base.y ?? 0),r:3})
      for (const t of base.tasks ?? []) for (const [k,a] of (t.at ?? []).entries()) out.push({what:`${t.kind} ${k}`,...turn(base,a[0],a[1]),y:-19.2+(base.y ?? 0),r:3})
      for (const [k,g] of base.teams.flat().entries()) if (!g[2] || g[2] < 1) out.push({what:'guard '+k,...turn(base,g[0],g[1]),y:-19.2+(base.y ?? 0),r:2})
    }
    for (const w of chapter.works ?? []) for (const [k,c] of (w.crates ?? []).entries()) out.push({what:`crate ${w.id} ${k}`,...turn(w,c[0],c[1]),y:-19.2+(w.y ?? 0),r:3})
    for (const b of chapter.breaks ?? []) out.push({what:'break '+b.id,x:b.x,z:b.z,y:b.y ?? -19.2,r:Math.max(b.w,b.d)/2+4})
    return out
  })
  console.log(`chapter ${n}: ${list.length} places`)
  for (const o of list) {
    // Near enough for the houses about to be loaded, then a look.
    await ev(o => { const {motor} = __m.soldier; if (Math.hypot(motor.position.x-o.x,motor.position.z-o.z) > 12) motor.reset(motor.position.clone().set(o.x,o.y+45,o.z),0) },o)
    let said = null
    for (let k = 0; k < 12; k++) {
      await wait(350)
      const got = await ev(o => {
        const s = __m.soldier, {feet} = s.motor, free = []
        for (let a = 0; a < 16; a++) for (const r of [0,.5,1]) {
          const x = o.x+Math.cos(a*Math.PI/8)*o.r*r, z = o.z+Math.sin(a*Math.PI/8)*o.r*r, top = feet.below(x,o.y+70,z,90)?.y, at = feet.below(x,o.y+1.6,z,4)?.y
          if (at !== undefined && Math.abs(at-o.y) < 1.6) free.push([x,z,top === undefined ? 0 : top-at])
        }
        return {ready:s.ground.ready,near:free.length,open:free.filter(f => f[2] < 1.2).length}
      },o)
      said = got
      if (got.ready && k > 3) break
    }
    const roofed = said.open < 6
    if (roofed) bad++
    console.log(`  ${roofed ? 'BAD ' : 'ok  '} ${o.what} (${o.x.toFixed(0)}, ${o.z.toFixed(0)}) open ${said.open}/${said.near} of 48`)
  }
  // People held in a house: from where they sit one can walk out by every door
  // of it to the street, and so in; casts at the knee and at the chest.
  const held = await ev(() => { const s = __m.soldier, {chapter} = s.story; return !chapter.beats.some(b => b.indoors) ? [] : s.open.list.filter(o => { const own = chapter.beats.flatMap(b => b.house ?? []); return own.length ? own.includes(o.r.plan) : !chapter.houses || chapter.houses.some(h => h.plan === o.r.plan) }).flatMap(({r}) => (r.cells ?? []).flatMap((c,k) => c.hold ? [{plan:r.plan,k,...r.at(c.hold),mx:r.middle.x,mz:r.middle.z}] : [])) })
  let house = null
  for (const o of held) {
    if (house !== o.plan) { house = o.plan; await ev(o => { const {motor} = __m.soldier; motor.reset(motor.position.clone().set(o.mx,-18.9,o.mz),0) },o); await wait(3500) }
    const got = await ev(o => {
      const s = __m.soldier, {geo,feet} = s.motor, V = s.motor.position.constructor, a = new V(), b = new V(), D = .5, r = s.open.list.find(l => l.r.plan === o.plan).r, [x0,z0,x1,z1] = r.box
      const seen = new Map([['0,0',-19.07]]), q = [[0,0]], out = new Set()
      while (q.length && seen.size < 9000) {
        const [i,j] = q.shift(), y = seen.get(i+','+j), x = o.x+i*D, z = o.z+j*D
        // Out of doors: which side, and no further than some metres.
        const off = Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1))
        if (off > 3) { out.add(x < x0 ? 'W' : x > x1 ? 'E' : z < z0 ? 'N' : 'S'); continue }
        for (const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const k = (i+u)+','+(j+v); if (seen.has(k)) continue
          const f = feet.below(x+u*D,y+1,z+v*D,2.2); if (!f || Math.abs(f.y-y) > .55) continue
          let ok = true
          for (const h of [.6,1.2]) for (const side of [-.28,0,.28]) { a.set(x+v*side,y+h,z+u*side); b.set(x+u*(D+.28)+v*side,f.y+h,z+v*(D+.28)+u*side); if (geo.cast(a,b,.03,false) < a.distanceTo(b)-.03) ok = false }
          if (ok) { seen.set(k,f.y); q.push([i+u,j+v]) }
        }
      }
      const rooms = r.cells.map(c => { const p = r.at(c.hold ?? c.walk[0]); return [...seen.keys()].some(k => { const [i,j] = k.split(',').map(Number); return Math.hypot(o.x+i*D-p.x,o.z+j*D-p.z) < 1 }) })
      return {cells:seen.size,out:[...out],rooms:rooms.filter(Boolean).length,of:rooms.length}
    },o)
    const lost = !got.out.length || got.rooms < got.of
    if (lost) bad++
    console.log(`  ${lost ? 'BAD ' : 'ok  '} held in ${o.plan} ${o.k}: out by ${got.out.join(' ') || 'none'}, rooms ${got.rooms}/${got.of}`)
  }
  // Shut again: from all round, straight at it and aslant, running and jumping.
  const shut = await ev(async () => {
    const s = __m.soldier, {motor,locks} = s, turn = locks.turn, out = []
    locks.turn = () => {}
    for (const l of locks.all) {
      if (l.from > s.story.now.at) { s.story.now.save = {at:l.from,spot:{position:motor.position.toArray(),yaw:0}}; s.story.back(1,false); await new Promise(f => setTimeout(f,1500)) }
      if (!l.h) { out.push([l.id,null]); continue }
      const h = l.h, own = h.ways, X = own ? h.X : (h.box[2]-h.box[0])/2, Z = own ? h.Z : (h.box[3]-h.box[1])/2, mx = own ? h.x : h.middle.x, mz = own ? h.z : h.middle.z, yaw = own ? h.yaw : 0, y = l.doors[0].y
      const at = (u, v) => [mx+u*Math.cos(yaw)+v*Math.sin(yaw),mz-u*Math.sin(yaw)+v*Math.cos(yaw)], into = (x, z) => [(x-mx)*Math.cos(yaw)-(z-mz)*Math.sin(yaw),(x-mx)*Math.sin(yaw)+(z-mz)*Math.cos(yaw)]
      motor.reset(motor.position.clone().set(...(([x,z]) => [x,y+.1,z])(at(0,Z+5))),0)
      await new Promise(f => setTimeout(f,3000))
      const {broken} = s.story.now
      for (const k of ['-key','-open']) delete broken[l.id+k]
      turn(0)
      await new Promise(f => setTimeout(f,500))
      const open = l.doors.filter(d => d.state).length
      let tries = 0; const through = []
      const spots = [...l.doors.map(d => into(d.x,d.z)),...Array.from({length:14},(_,k) => (k-6.5)/7).flatMap(t => [[t*X,Z],[t*X,-Z],[X,t*Z],[-X,t*Z]])]
      for (const [u,v] of spots) for (const slant of [0,.7,-.7]) {
        const side = Math.abs(Math.abs(u)-X) < Math.abs(Math.abs(v)-Z), n = side ? [Math.sign(u),0] : [0,Math.sign(v)], from = at(u+n[0]*2.6,v+n[1]*2.6), to = at(u-n[0],v-n[1])
        const look = Math.atan2(-(to[0]-from[0]),-(to[1]-from[1]))+slant
        motor.reset(motor.position.clone().set(from[0],y+.1,from[1]),look)
        // Not from within the house next door.
        if (Math.abs(motor.position.y-y) > 1.6 || motor.geo.query(from[0]-.3,from[1]-.3,from[0]+.3,from[1]+.3,[],y+.5,y+1.6).some(o => o.player !== false && motor.geo.overlap(o,from[0],from[1],.3))) continue
        tries++
        for (let k = 0; k < 110; k++) { const jump = k%36 > 18 && k%36 < 24; motor.step(k/60,1/60,{x:0,y:1,run:1,jump:jump ? 1 : 0,jumpDown:k%36 === 19 ? 1 : 0},look,0) }
        const [a,b] = into(motor.position.x,motor.position.z)
        if (Math.abs(a) < X-.5 && Math.abs(b) < Z-.5) through.push([+u.toFixed(1),+v.toFixed(1),slant,'to',+a.toFixed(1),+(motor.position.y-y).toFixed(1),+b.toFixed(1)])
      }
      out.push([l.id+' in '+(h.plan ?? h.name),tries,through,open])
    }
    return out
  })
  for (const [id,tries,through,open] of shut) {
    if (tries === null) { console.log('  no house for '+id+' at the start'); continue }
    if (through.length) bad++
    console.log(`  ${through.length ? 'BAD ' : 'ok  '} ${id} shut${open ? ', but for '+open : ''}: ${tries} tries, in ${through.length}`,through.length ? JSON.stringify(through.slice(0,8)) : '')
  }
  if (errors.length) console.log('  page errors',errors.length,errors[0])
  await close()
}
console.log(bad ? bad+' to look at' : 'all can be reached')
process.exit(bad ? 1 : 0)
