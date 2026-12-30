// A small map of the city in the top left corner: its streets, blocks and
// parks (ground.js), with you in the middle. It turns with the camera, so
// what is up on it is ahead, as the stick steers, and draws back a little
// as you go faster. In a race it shows the next checkpoints, and at any
// time the spot marked on the big map (goal.js): beyond the edge either
// waits on the rim, never hidden behind the player's marker. The sights
// near you are gold dots, the nearest with its name, and the other players
// small pale ones. The street and the district you are over are written
// under it (hud.js), from `here`.
//
// The ground is painted once into tiles as they come into reach, one at a
// time, so nothing is held for the parts of the city you are nowhere near.
import { tone, paint, CELL } from './ground.js'
import { pink } from './goal.js'

// Where the soldier is sent (src/soldier/guide.js): its pin and its line.
export const quest = '#ffd21f'
const paper = '#ffedcf', ink = '#201b34', cool = '#47d8c7', arrow = '#ff6a32', sun = '#ffc35c'
// The same colours on the big map (atlas.js), so it reads as this map grown.
export const colours = {paper,ink,cool,arrow,sun}
// Metres from the middle to the rim: standing or slow, and at full speed.
export const REACH = [300,470]
const SLOW = 18, FAST = 62
// More to show, set by who has it (src/soldier/camps.js): read() gives
// {kind:'post', x, z, letter, mine, share}, {kind:'foe', x, z, alpha} and
// {kind:'house', x, z, done}: one that can be walked into, and {kind:'goal',
// x, z, name, way}: where to go, with the way there, [x, z, ...], if there
// is one, {kind:'shut', x, z, weak}: what lies across a street, `weak` if a
// car goes through it, and {kind:'raid', x, z, left}: where a team is to come from, in so
// many seconds, and {kind:'trap', x, z}: one of theirs on the way, that someone
// of the squad has come by. `key`: the key that opens the big map, told on this one.
export const radar = {read:null,key:null}
// Most other players dotted on the map: as many as a page ever holds.
const crowd = 320
// Tiles kept at most, those longest out of sight let go first.
const KEPT = 40
// The street, in metres: heights on the map count from here.
const street = -19.2

// The buildings' footprints, taken once from the collision shapes while the
// city still holds them: x, z, half width, half depth, the turn of each and
// its height above the street, lowest first, so a tower is painted over
// the podium it stands on.
export function footprints(shapes=[]) {
  const out = []
  for (const s of shapes) {
    if (s.player === false || s.dynamic || s.vx || s.vz) continue
    const h = s.h || 0, top = (s.y || 0)+h/2
    const w = s.w ?? 2*(s.r||0), d = s.d ?? 2*(s.r||0)
    // Solid blocks that stand up out of the street, not props, decks or trim.
    if (h < 6 || top < -12 || w*d < 60 || /^(trim|prop|sign|pier|rail|bridge|awning|canopy|pole|spar|ship)$/.test(s.tag||'')) continue
    out.push([s.x,s.z,w/2,d/2,s.yaw||0,top-street])
  }
  out.sort((a,b)=>a[5]-b[5])
  return new Float32Array(out.flat())
}

// One square of the ground as a picture, `res` pixels to a metre.
function tile(city,i,j,res) {
  const canvas = document.createElement('canvas'), size = CELL*res
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  const x0 = i*CELL, z0 = j*CELL
  g.fillStyle = city.land ? tone.water : tone.land
  g.fillRect(0,0,size,size)
  g.setTransform(res,0,0,res,-x0*res,-z0*res)
  if (city.land) {
    g.fillStyle = tone.land
    g.fill(city.outline,'evenodd')
  } else if (city.water) {
    // No outline of the land: the water asked of the world itself, in runs
    // along rows of cells.
    const cell = 5
    g.fillStyle = tone.water
    for (let z = z0; z < z0+CELL; z += cell) {
      let from = null
      for (let x = x0; x <= x0+CELL; x += cell) {
        const wet = x < x0+CELL && city.water(x+cell/2,z+cell/2)
        if (wet && from === null) from = x
        else if (!wet && from !== null) { g.fillRect(from,z,x-from,cell); from = null }
      }
    }
  }
  paint(g,city.within(x0,z0,x0+CELL-1,z0+CELL-1).map(city.paths),res)
  return canvas
}

// A pin's outline, its point at the origin and its head up, `s` across half.
export function stem(c, s) {
  c.beginPath()
  c.moveTo(0,0)
  c.bezierCurveTo(-.3*s,-.75*s,-s,-1.1*s,-s,-1.75*s)
  c.arc(0,-1.75*s,s,Math.PI,0)
  c.bezierCurveTo(s,-1.1*s,.3*s,-.75*s,0,0)
  c.closePath()
}

// A teammate, on this map and the big one: an arrow in his own colour, the way
// he faces (`turn`, clockwise from up), `s` its half length; while he is down
// a red disc with a cross in it, beating, his colour round it.
export function friend(c, x, y, s, m, turn, now = 0) {
  c.save()
  c.translate(x,y)
  c.lineJoin = 'round'
  c.beginPath()
  if (m.down) {
    const k = s*(1.05+.14*Math.sin(now*6))
    c.arc(0,0,k,0,2*Math.PI)
    c.lineWidth = s*.95
    c.strokeStyle = ink
    c.stroke()
    c.lineWidth = s*.5
    c.strokeStyle = m.hue
    c.stroke()
    c.fillStyle = '#e02a22'
    c.fill()
    c.beginPath()
    c.rect(-k*.6,-k*.18,k*1.2,k*.36)
    c.rect(-k*.18,-k*.6,k*.36,k*1.2)
    c.fillStyle = '#ffffff'
    c.fill()
  } else {
    c.rotate(turn)
    c.moveTo(0,-s*1.25); c.lineTo(s*.88,s*.95); c.lineTo(0,s*.42); c.lineTo(-s*.88,s*.95)
    c.closePath()
    c.lineWidth = s*.62
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = m.hue
    c.fill()
  }
  c.restore()
}
// Where to draw him, measured from you: no nearer than `least`, for at this
// scale those near you are all in one spot, beside the ones already there
// (`others`), and no further than `most`.
export function beside(x, y, s, least, most, others) {
  const d = Math.hypot(x,y), to = Math.min(most,Math.max(least,d)), a = d > .01 ? Math.atan2(y,x) : -Math.PI/2
  let at = [Math.cos(a)*to,Math.sin(a)*to]
  if (d < least*1.7) for (let k = 0; k < 8 && others.some(([u,w]) => Math.hypot(u-at[0],w-at[1]) < s*1.7); k++) {
    const b = a+(k%2 ? -1 : 1)*(1+(k >> 1))*.75
    at = [Math.cos(b)*to,Math.sin(b)*to]
  }
  return at
}
// His colour light enough to be read on the dark of the map.
const pale = hue => '#'+[1,3,5].map(k => Math.round(parseInt(hue.slice(k,k+2),16)*.45+255*.55).toString(16).padStart(2,'0')).join('')
// Their names, `list` of [mark, x, y, s], over or under the arrow; where
// they would run into each other or into `taken` only the number in the
// squad, or nothing. `fit(x, y, half, tall)`: where across it is whole on the
// map, or null.
export function called(c, list, px, taken, fit) {
  const full = [...taken,...list.map(([,x,y,s]) => [x-s,y-s,x+s,y+s])]
  c.font = `800 ${px}px Barlow,sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  list.forEach(([m,x,y,s],k) => {
    const own = taken.length+k
    for (const words of [m.name,String(m.id)]) {
      const half = (c.measureText(words)?.width ?? 0)/2+px*.12, tall = px*.55
      for (const ty of [y-s*1.35-tall,y+s*1.35+tall]) {
        const tx = fit(x,ty,half,tall)
        if (tx === null || full.some(([a,b,d,e],n) => n !== own && tx+half > a && tx-half < d && ty+tall > b && ty-tall < e)) continue
        full.push([tx-half,ty-tall,tx+half,ty+tall])
        c.lineWidth = px*.34
        c.strokeStyle = ink
        c.strokeText(words,tx,ty)
        c.fillStyle = pale(m.hue)
        c.fillText(words,tx,ty)
        return
      }
    }
  })
}

// `source`: gives the promise of the ground (ground.js), asked for at the
// first draw. `north`: the city's north as a direction on the ground, [x, z].
// `sights`: the places to dot, {name, x, z}, filled in as they arrive.
export function minimap(parent,source=null,north=[0,1],{low=false,sights=[]}={}) {
  let city = null, asked = false
  const canvas = document.createElement('canvas')
  canvas.className = 'map'
  canvas.setAttribute('aria-hidden','true')
  parent.append(canvas)
  const c = canvas.getContext('2d')
  const res = low ? 1 : 1.6, wait = low ? .08 : .04
  const tiles = new Map()
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches
  let size = 0, scale = 1, looked = -1, last = -1, kept = true, reach = REACH[0], turn = 0

  // Asking how wide it is makes the browser lay the whole page out, so once a
  // second is enough after the first.
  function fit(now) {
    if (size && now >= looked && now-looked < 1) return
    looked = now
    const css = canvas.clientWidth
    const ratio = Math.min(2,devicePixelRatio||1)
    if (!css || Math.round(css*ratio) === size) return
    size = Math.round(css*ratio)
    canvas.width = canvas.height = size
    scale = ratio
  }

  // The tiles in reach of (px, pz), drawn in the ground's own metres; the
  // nearest one missing is painted, one a redraw.
  function floor(px,pz) {
    turn++
    let missing = null, nearest = Infinity
    const far = reach+CELL*.71
    for (let i = Math.floor((px-reach)/CELL); i <= Math.floor((px+reach)/CELL); i++)
      for (let j = Math.floor((pz-reach)/CELL); j <= Math.floor((pz+reach)/CELL); j++) {
        const d = Math.hypot((i+.5)*CELL-px,(j+.5)*CELL-pz)
        if (d > far) continue
        const id = i+','+j, t = tiles.get(id)
        if (t) {
          t.turn = turn
          // A hair over its square, so no seam shows between two.
          c.drawImage(t.canvas,i*CELL-.4,j*CELL-.4,CELL+.8,CELL+.8)
        } else if (d < nearest) { nearest = d; missing = [i,j,id] }
      }
    if (!missing) return
    if (tiles.size >= KEPT) {
      let old = null
      for (const [id,t] of tiles) if (t.turn !== turn && (!old || t.turn < tiles.get(old).turn)) old = id
      if (old) tiles.delete(old)
    }
    tiles.set(missing[2],{canvas:tile(city,missing[0],missing[1],res),turn})
  }

  // Where the others are, x and z of each, read anew at each redraw.
  const spots = new Float32Array(crowd*2)

  // Without marks, no checkpoints. `others`, if any, is the crowd:
  // `spots(into)` writes x and z of every other player into the array and
  // returns how many (crowd/index.js). `goal`: the spot marked, or null.
  function draw(run,camera,now,marks=true,others=null,goal=null) {
    // Two dozen times a second, a phone half that, and at once when the
    // marks come or go.
    if (now-last < wait && now >= last && marks === kept) return
    const dt = last < 0 || now < last ? 1 : Math.min(1,now-last)
    last = now
    kept = marks
    fit(now)
    if (!size) return
    const {course,mark,state} = run
    const e = camera.matrixWorld.elements
    // Forward on the ground, from the camera's own axes.
    let fx = -e[8], fz = -e[10]
    const fl = Math.hypot(fx,fz) || 1
    fx /= fl; fz /= fl
    const p = run.motor?.position || camera.position, v = run.motor?.velocity
    // Faster sees further, easing in and out so it never jumps.
    const pace = v ? Math.min(1,Math.max(0,(Math.hypot(v.x,v.z)-SLOW)/(FAST-SLOW))) : 0
    reach += (REACH[0]+(REACH[1]-REACH[0])*pace-reach)*(1-Math.exp(-dt*1.4))
    const r = size/2, edge = r-5*scale, k = edge/reach
    // Ground offsets to the canvas: forward is up, right is right.
    const sx = (x,z)=>r+((x-p.x)*-fz+(z-p.z)*fx)*k
    const sy = (x,z)=>r-((x-p.x)*fx+(z-p.z)*fz)*k
    c.clearRect(0,0,size,size)
    c.save()
    c.beginPath()
    c.arc(r,r,r-1.5*scale,0,2*Math.PI)
    c.fillStyle = tone.land
    c.fill()
    if (!asked && source) { asked = true; source().then(g=>{ city = g }).catch(error=>console.warn('Map:',error)) }
    if (city) {
      // The ground turned with the view: world to canvas is the same turn
      // and scale as the dots below.
      c.save()
      c.clip()
      c.setTransform(-fz*k,-fx*k,fx*k,-fz*k,r+k*(fz*p.x-fx*p.z),r+k*(fx*p.x+fz*p.z))
      floor(p.x,p.z)
      c.restore()
    }
    c.lineWidth = 3*scale
    c.strokeStyle = ink
    c.stroke()
    c.restore()
    const seen = radar.read?.() ?? []
    for (const m of seen) if (m.kind === 'goal' && m.way) way(m.way)
    // The sights in reach, the nearest of them named.
    // The one you stand at needs no name: it is under the arrow.
    let named = null, nearest = .72*edge
    for (const s of sights) {
      const x = sx(s.x,s.z), y = sy(s.x,s.z), d = Math.hypot(x-r,y-r)
      if (d > edge-5*scale) continue
      c.beginPath()
      c.arc(x,y,3.6*scale,0,2*Math.PI)
      c.fillStyle = sun
      c.fill()
      c.lineWidth = 1.8*scale
      c.strokeStyle = ink
      c.stroke()
      if (d < nearest && d > 24*scale) { nearest = d; named = [s.name,x,y] }
    }
    // Everyone else in the city within the map's reach: one path of small
    // dots, pale with a dark ring, where the player's own marker is a
    // large orange arrow. A dot is the same share of a small map as of a
    // large one, so a full street does not run together on a phone.
    const n = others ? others.spots(spots) : 0
    if (n) {
      const dot = Math.min(2*scale,Math.max(1.3*scale,size/62)), far = edge-dot-scale
      let any = false
      c.beginPath()
      for (let i=0;i<n;i++) {
        const x = sx(spots[i*2],spots[i*2+1]), y = sy(spots[i*2],spots[i*2+1])
        if ((x-r)*(x-r)+(y-r)*(y-r) > far*far) continue
        c.moveTo(x+dot,y)
        c.arc(x,y,dot,0,2*Math.PI)
        any = true
      }
      if (any) {
        c.lineWidth = .75*dot
        c.strokeStyle = ink
        c.stroke()
        c.fillStyle = paper
        c.fill()
      }
    }
    // The checkpoint to reach, bright, and once one is passed the one after
    // it, small and faint. No line of the course.
    if (marks && state !== 'idle') for (let j=mark>0?1:0;j>=0;j--) {
      const ring = course[mark+j]
      if (ring) spot(ring,j ? 3 : 5.5,cool,j ? .45 : 1,j ? .8 : 1)
    }
    if (goal) spot(goal,6.5,pink,1,1)

    // Men over the posts, to be seen from the moment they set out.
    for (const m of seen) if (m.kind === 'house') house(m)
    for (const m of seen) if (m.kind === 'post') post(m)
    // A house that stands open: a small roof over a door, dimmer once cleared.
    function house(m) {
      const x = sx(m.x,m.z), y = sy(m.x,m.z), s = Math.max(4.6*scale,size/36)
      if (Math.hypot(x-r,y-r) > edge-s) return
      c.globalAlpha = m.done ? .5 : 1
      c.beginPath()
      c.moveTo(x-s*1.15,y-s*.05); c.lineTo(x,y-s*1.1); c.lineTo(x+s*1.15,y-s*.05); c.lineTo(x+s*.8,y-s*.05); c.lineTo(x+s*.8,y+s*.95)
      c.lineTo(x+s*.28,y+s*.95); c.lineTo(x+s*.28,y+s*.25); c.lineTo(x-s*.28,y+s*.25); c.lineTo(x-s*.28,y+s*.95); c.lineTo(x-s*.8,y+s*.95); c.lineTo(x-s*.8,y-s*.05)
      c.closePath()
      c.lineJoin = 'round'
      c.lineWidth = 2*scale
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = sun
      c.fill()
      c.globalAlpha = 1
    }
    for (const m of seen) if (m.kind === 'trap') trap(m)
    for (const m of seen) if (m.kind === 'foe') foe(m)
    for (const m of seen) if (m.kind === 'tank') tank(m)
    // A tank: a red block and its gun, the way it faces; held at the edge.
    function tank(m) {
      let x = sx(m.x,m.z)-r, y = sy(m.x,m.z)-r
      const s = Math.max(4.6*scale,size/38), l = Math.hypot(x,y), most = edge-s, far = l > most
      if (far) { x *= most/l; y *= most/l }
      const u = sx(m.x+Math.sin(m.yaw),m.z+Math.cos(m.yaw))-sx(m.x,m.z), v = sy(m.x+Math.sin(m.yaw),m.z+Math.cos(m.yaw))-sy(m.x,m.z)
      c.save()
      c.translate(x+r,y+r)
      c.rotate(Math.atan2(u,-v))
      c.lineWidth = 1.8*scale
      c.strokeStyle = ink
      c.fillStyle = '#ff3b30'
      c.beginPath()
      c.rect(-s*.62,-s*.8,s*1.24,s*1.6)
      if (!far) c.rect(-s*.13,-s*1.5,s*.26,s*.9)
      c.stroke()
      c.fill()
      c.restore()
    }
    for (const m of seen) if (m.kind === 'raid') raid(m)
    const friends = []
    for (const m of seen) if (m.kind === 'mate') mate(m)
    for (const m of seen) if (m.kind === 'shut') shut(m)
    // A street that is shut: a cross, amber where a car breaks through.
    function shut(m) {
      const x = sx(m.x,m.z), y = sy(m.x,m.z), s = Math.max(3.6*scale,size/44)
      if (Math.hypot(x-r,y-r) > edge-s) return
      c.lineCap = 'round'
      for (const [wide,color] of [[4.6*scale,ink],[2.6*scale,m.weak ? '#ffb02e' : '#ff3b30']]) {
        c.beginPath()
        c.moveTo(x-s,y-s); c.lineTo(x+s,y+s); c.moveTo(x+s,y-s); c.lineTo(x-s,y+s)
        c.lineWidth = wide
        c.strokeStyle = color
        c.stroke()
      }
      c.lineCap = 'butt'
    }
    // A teammate, past the edge shown on it, and never quite under you.
    function mate(m) {
      const l = Math.max(5.6*scale,size/30)
      const [x,y] = beside(sx(m.x,m.z)-r,sy(m.x,m.z)-r,l,11*scale+l,edge-l*1.05,friends.map(([,u,w]) => [u-r,w-r]))
      friends.push([m,x+r,y+r,l])
      friend(c,x+r,y+r,l,m,Math.atan2(sx(m.x+Math.sin(m.yaw),m.z+Math.cos(m.yaw))-sx(m.x,m.z),sy(m.x,m.z)-sy(m.x+Math.sin(m.yaw),m.z+Math.cos(m.yaw))),now)
    }
    for (const m of seen) if (m.kind === 'goal') pin(m)
    // A trap: a small yellow square on its corner.
    function trap(m) {
      const x = sx(m.x,m.z), y = sy(m.x,m.z), s = Math.max(3*scale,size/60)
      if (Math.hypot(x-r,y-r) > edge-s) return
      c.beginPath()
      c.moveTo(x,y-s*1.3); c.lineTo(x+s*1.3,y); c.lineTo(x,y+s*1.3); c.lineTo(x-s*1.3,y)
      c.closePath()
      c.lineWidth = 1.6*scale
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = quest
      c.fill()
    }
    // One of the enemy: a red dot, fainter the longer ago he was seen.
    function foe(m) {
      const x = sx(m.x,m.z), y = sy(m.x,m.z), dot = Math.max(2.6*scale,size/58)
      if (Math.hypot(x-r,y-r) > edge-dot) return
      c.globalAlpha = Math.min(1,m.alpha*1.2)
      c.beginPath()
      c.arc(x,y,dot,0,2*Math.PI)
      c.lineWidth = 1.6*scale
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = '#ff3b30'
      c.fill()
      c.globalAlpha = 1
    }
    // A team on its way: the side it comes from as a red beam out from the
    // player, with a big arrow at him and the seconds left.
    function raid(m) {
      const x = sx(m.x,m.z)-r, y = sy(m.x,m.z)-r, a = Math.atan2(y,x), beat = .5+.5*Math.sin(now*7), far = edge*.70, s = Math.max(9*scale,size/15)
      c.save()
      c.translate(r,r)
      c.rotate(a)
      c.globalAlpha = .26+.22*beat
      c.beginPath()
      c.moveTo(0,0)
      c.arc(0,0,edge,-.36,.36)
      c.closePath()
      c.fillStyle = '#ff3b30'
      c.fill()
      c.globalAlpha = 1
      c.translate(far-s*.5*beat,0)
      c.beginPath()
      c.moveTo(-s,0); c.lineTo(s*.5,-s); c.lineTo(s*.15,0); c.lineTo(s*.5,s)
      c.closePath()
      c.lineJoin = 'round'
      c.lineWidth = 3*scale
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = '#ff3b30'
      c.fill()
      c.restore()
      if (!(m.left > 0)) return
      const tx = r+Math.cos(a)*edge*.88, ty = r+Math.sin(a)*edge*.88
      c.font = `800 ${Math.max(13*scale,size/13)}px Barlow,sans-serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineWidth = 4*scale
      c.strokeStyle = ink
      c.strokeText(String(m.left),tx,ty)
      c.fillStyle = '#ffffff'
      c.fillText(String(m.left),tx,ty)
    }
    // A post: its letter on a shield, red or, once taken, green; on the rim
    // when it is beyond it.
    function post(m) {
      const s = Math.max(7.5*scale,size/21)
      let x = sx(m.x,m.z)-r, y = sy(m.x,m.z)-r
      const d = Math.hypot(x,y), far = edge-s*.9
      if (d > far) { x *= far/d; y *= far/d }
      x += r; y += r
      c.beginPath()
      c.moveTo(x-s*.8,y-s*.85); c.lineTo(x+s*.8,y-s*.85); c.lineTo(x+s*.8,y+s*.3); c.lineTo(x,y+s*1.05); c.lineTo(x-s*.8,y+s*.3)
      c.closePath()
      c.lineJoin = 'round'
      c.lineWidth = 2.6*scale
      c.strokeStyle = m.share > 0 && !m.mine ? '#ffffff' : ink
      c.stroke()
      c.fillStyle = m.mine ? '#2f9e62' : '#c92f28'
      c.fill()
      c.font = `800 ${s*1.35}px Barlow,sans-serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#ffffff'
      c.fillText(m.letter,x,y-s*.08)
    }

    // The way to go, along the streets.
    function way(points) {
      c.save()
      c.beginPath()
      c.arc(r,r,edge+2*scale,0,2*Math.PI)
      c.clip()
      c.beginPath()
      for (let i = 0; i < points.length; i += 2) c[i ? 'lineTo' : 'moveTo'](sx(points[i],points[i+1]),sy(points[i],points[i+1]))
      c.lineJoin = c.lineCap = 'round'
      c.lineWidth = 7*scale
      c.strokeStyle = ink
      c.stroke()
      c.lineWidth = 4*scale
      c.strokeStyle = quest
      c.stroke()
      c.restore()
    }
    // Where to go: a pin, its point on the spot; beyond the rim it lies on
    // it, its point the way to go.
    function pin(m) {
      let x = sx(m.x,m.z)-r, y = sy(m.x,m.z)-r
      const s = Math.max(8*scale,size/19), d = Math.hypot(x,y), far = edge-s*.2, out = d > far
      if (out) { x *= far/d; y *= far/d }
      c.save()
      c.translate(r+x,r+y)
      if (out) c.rotate(Math.atan2(y,x)-Math.PI/2)
      stem(c,s)
      c.lineWidth = 2.6*scale
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = quest
      c.fill()
      c.beginPath()
      c.arc(0,-1.75*s,.36*s,0,2*Math.PI)
      c.fillStyle = ink
      c.fill()
      c.restore()
    }

    // A spot to reach, held on the rim when far, as a wedge pointing on.
    function spot(at,dot,colour,alpha,rim) {
      let x = sx(at.x,at.z)-r, y = sy(at.x,at.z)-r
      const d = Math.hypot(x,y), out = d > edge-dot*scale
      if (out) { x *= (edge-dot*scale)/d; y *= (edge-dot*scale)/d }
      c.globalAlpha = alpha
      c.beginPath()
      if (out) {
        const a = Math.atan2(y,x), w = dot*1.5*scale
        c.moveTo(r+x+Math.cos(a)*w,r+y+Math.sin(a)*w)
        c.lineTo(r+x+Math.cos(a+2.3)*w,r+y+Math.sin(a+2.3)*w)
        c.lineTo(r+x+Math.cos(a-2.3)*w,r+y+Math.sin(a-2.3)*w)
        c.closePath()
      } else c.arc(r+x,r+y,Math.max(dot,Math.min(12,at.r*k/scale))*scale,0,2*Math.PI)
      c.fillStyle = colour
      c.fill()
      // A dark ring keeps it apart from the streets and the water.
      c.globalAlpha = rim
      c.lineWidth = 2*scale
      c.strokeStyle = ink
      c.stroke()
      c.globalAlpha = 1
    }
    // You, always pointing up: a large arrow edged in white, and dark past
    // that, so it stands out of streets and blocks alike.
    const s = 8*scale
    c.beginPath()
    c.moveTo(r,r-s*1.3)
    c.lineTo(r+s*.85,r+s)
    c.lineTo(r,r+s*.45)
    c.lineTo(r-s*.85,r+s)
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = 6.5*scale
    c.strokeStyle = ink
    c.stroke()
    c.lineWidth = 3.5*scale
    c.strokeStyle = '#ffffff'
    c.stroke()
    c.fillStyle = arrow
    c.fill()
    called(c,friends,Math.min(12,Math.max(10,size/scale/16))*scale,[[r-s,r-s*1.3,r+s,r+s]],(x,y,half,tall) => {
      const wide = Math.sqrt(Math.max(0,(edge-2*scale)**2-(Math.abs(y-r)+tall)**2))-half
      return wide > 0 ? Math.min(r+wide,Math.max(r-wide,x)) : null
    })
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    // The nearest sight's name under its dot, or over it when that would
    // cover the arrow, whole inside the rim.
    if (named) {
      const [name,x,y] = named, px = Math.min(12,Math.max(9,size/scale/15))*scale
      c.font = `700 ${px}px Barlow,sans-serif`
      const half = (c.measureText(name)?.width ?? 0)/2
      const up = y < r && y > r-34*scale, ty = y+(up ? -1 : 1)*(px*.6+6*scale)
      const room = Math.sqrt(Math.max(0,(edge-3*scale)**2-(Math.abs(ty-r)+px/2)**2))-half
      if (room > 0) {
        const tx = Math.min(r+room,Math.max(r-room,x))
        c.lineWidth = 3.4*scale
        c.strokeStyle = ink
        c.strokeText(name,tx,ty)
        c.fillStyle = '#ffffff'
        c.fillText(name,tx,ty)
      }
    }
    if (radar.key && !touch) {
      const kx = r+edge*.72, ky = r+edge*.72, b = 9*scale
      c.beginPath()
      c.arc(kx,ky,b,0,2*Math.PI)
      c.fillStyle = paper
      c.fill()
      c.lineWidth = 2*scale
      c.strokeStyle = ink
      c.stroke()
      c.font = `800 ${12*scale}px Barlow,sans-serif`
      c.fillStyle = ink
      c.fillText(radar.key,kx,ky+.5*scale)
    }
    // North, on the rim.
    const ax = p.x+north[0], az = p.z+north[1]
    const nx = sx(ax,az)-r, ny = sy(ax,az)-r, nl = Math.hypot(nx,ny) || 1
    c.font = `800 ${11*scale}px Barlow,sans-serif`
    c.lineWidth = 3.4*scale
    c.strokeStyle = ink
    c.strokeText('N',r+nx/nl*(edge-3*scale),r+ny/nl*(edge-3*scale))
    c.fillStyle = paper
    c.fillText('N',r+nx/nl*(edge-3*scale),r+ny/nl*(edge-3*scale))
  }
  return {draw,canvas,get ground(){ return city }}
}
