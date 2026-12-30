// The big map: the corner map grown to fill the pause dialog, north up, to
// pan and zoom round the city with the names of its places. A click or tap
// on the corner map, its key (plot.js), Map in the pause menu or Y on a
// gamepad opens it over a still frame, as the leaderboard opens; the game
// waits until it closes (main.js). A spot picked on it, or a place from the
// list beside it, can be marked to swing to (goal.js) or gone to at once
// (travel.js): during a run, either ends the run first.
//
// Nothing is made until it first opens: then the ground (ground.js, shared
// with the corner map) is painted once onto a canvas in metres, and each
// view draws that picture turned and scaled. Close in, where it would blur,
// the squares in sight are drawn as shapes instead. It draws only while it
// is open and something changed.
import './atlas.css'
import { beside, called, colours, friend, radar, quest, stem } from './minimap.js'
import { tone, paint, placesOf } from './ground.js'
import { pink } from './goal.js'
import { project, unproject, matrix, fit, keep, zoom, pan, named, place, ranks, measureBar, runs, onward, mapKey as plotKey, goWords, markWords, howWords, metres } from './plot.js'
import { mapName, cityName } from '../../map.js'
import { perf } from '../../perf.js'

const { paper, ink, cool, arrow, sun } = colours
const deck = '#c3c8d2', rail = '#8a7fa3'
// Pixels of plan the city gets at most, and on the low graphics tier; the closest view.
const PLAN = 5e6, PLAN_LOW = 1.6e6, CLOSEST = 2
// Shapes drawn afresh each frame at most.
const SHAPES = 9000
// How much of the city a map first shows round the player, at least.
const AROUND = 2600
// Milliseconds of work at a time while the plan is painted and its outlines made.
const SLICE = 8

const glyph = path => '<svg aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg>'
const marks = {
  close:glyph('<path d="m4.6 2.4 7.6 7.3 7.4-7.5 2.2 2.3-7.4 7.4 7.4 7.6-2.4 2.1-7.4-7.3-7.5 7.4-2.3-2.4 7.6-7.3L2.4 4.8z"/>'),
  plus:glyph('<path d="m10.4 2.6 3.3-.2-.3 8.1 8.2.1-.1 3.2-8.1.2.2 8-3.3.1.1-8.1-8.1-.2.2-3.1 8 .1z"/>'),
  minus:glyph('<path d="m2.5 10.6 19-.4.1 3.2-19.2.3z"/>'),
  pin:glyph('<path d="M12 1.6a7.6 7.6 0 0 0-7.6 7.6c0 5.4 7.6 13.2 7.6 13.2s7.6-7.8 7.6-13.2A7.6 7.6 0 0 0 12 1.6zm0 4.8a2.9 2.9 0 1 1 0 5.8 2.9 2.9 0 0 1 0-5.8z"/>'),
  me:glyph('<path d="M12 1.6 20.6 21 12 16.4 3.3 21.4z"/>')
}

// How each kind of name is set: type, size by rank, colour, capitals and spacing.
const looks = {
  area:{face:"italic 800 {}px 'Barlow Condensed',sans-serif",size:[19,19,16,14],colour:'#ffffff',upper:true,spacing:1.5},
  water:{face:"italic 800 {}px 'Barlow Condensed',sans-serif",size:[15,15,13,12],colour:'#d3ecff',upper:true,spacing:3},
  park:{face:"italic 800 {}px 'Barlow Condensed',sans-serif",size:[16,16,14,13],colour:'#d0f5bd'},
  line:{face:"italic 800 {}px 'Barlow Condensed',sans-serif",size:[12.5,12.5,12.5,12.5],colour:'#d6cbee',upper:true,spacing:1},
  sight:{face:"700 {}px Barlow,sans-serif",size:[15,15,14,13.5],colour:paper}
}

// `trip`, for going somewhere from the map (travel.js): `free()`, whether
// the player may be moved now; `ends()`, whether that ends a run;
// `aim(x, z)`, the spot a pick comes to, or null; `go(x, z)`, the move
// itself, once confirmed; `mark(x, z, name)`, marking it to swing to;
// `marked()`, the spot marked now, or null, and `unmark()`. `routes()`, the course
// raced now, when it is not the city's own.
export function atlas({ host, view, race, routes=()=>race, camera, motor, low=false, device=()=>'keyboard', trip=null, told=false }) {
  let made = null, sheet, canvas, c, how, from = null, bar, roam = false, pin = null, tap = null
  let plan = null, preparing = null, v = null, limits = [1e-3,CLOSEST], box = null
  let frame = 0, again = 0, size = [0,0,1], drawn = 0, list = [], ways = [], picked = ''
  const shown = new Map(), sides = new Map(), widths = new Map(), held = new Map()
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : {matches:false}

  // The card: the city's name and Close, the map with its buttons, and a line on how to use it.
  function build() {
    const mapKey = radar.key ?? plotKey, war = !!radar.read
    host.innerHTML = `
      <header>
        <h2 id="atlas-title"></h2>
        <button type="button" class="close" data-do="map" aria-label="Đóng bản đồ" aria-keyshortcuts="${mapKey}">${marks.close}<span>Đóng</span><kbd>${mapKey}</kbd></button>
      </header>
      <div class="spread">
      <div class="sheet" tabindex="0" role="application" aria-roledescription="map" aria-labelledby="atlas-title">
        <canvas aria-hidden="true"></canvas>
        <div class="zoom">
          <button type="button" data-zoom="in" aria-label="Phóng to" aria-keyshortcuts="+">${marks.plus}</button>
          <button type="button" data-zoom="out" aria-label="Thu nhỏ" aria-keyshortcuts="-">${marks.minus}</button>
          <button type="button" data-zoom="me" aria-label="Về chỗ bạn" aria-keyshortcuts="0">${marks.me}</button>
        </div>
        <div class="go" hidden>
          <button type="button" data-go="mark" aria-keyshortcuts="Enter">${marks.pin}<span>${markWords}</span></button>
          <button type="button" data-go="yes">${marks.me}<span>${goWords}</span></button>
          <button type="button" data-go="no" aria-label="Bỏ chọn">${marks.close}</button>
        </div>
        <button type="button" class="unmark" data-go="unmark" hidden>${marks.close}<span>Bỏ đánh dấu</span></button>
      </div>
      <aside class="side">
        <h3>Địa điểm</h3>
        <ul class="places"></ul>
        <h3>Chú thích</h3>
        <ul class="legend">
          <li><i class="you"></i>Bạn</li>${war ? '<li><i class="quest"></i>Nhiệm vụ và đường đi</li><li><i class="foe"></i>Chốt địch</li><li><i class="mate"></i>Đồng đội</li>' : ''}<li><i class="goal"></i>Điểm đánh dấu</li>
          <li><i class="sight"></i>Địa điểm nổi tiếng</li><li><i class="road"></i>Đường lớn</li>
          <li><i class="park"></i>Công viên</li><li><i class="water"></i>Sông nước</li>
        </ul>
      </aside>
      </div>
      <p class="how"></p>`
    host.querySelector('h2').textContent = told ? 'Bản đồ' : cityName()
    sheet = host.querySelector('.sheet')
    canvas = sheet.querySelector('canvas')
    how = host.querySelector('.how')
    bar = sheet.querySelector('.go')
    c = canvas.getContext('2d')
    listen()
    if (typeof ResizeObserver === 'function') new ResizeObserver(ask).observe(sheet)
    made = true
  }

  // The city's plan, once: the ground painted onto a canvas in metres.
  async function prepare() {
    const began = perf.now()
    const chart = race.chart()
    const [names,ground] = await Promise.all([placesOf(mapName,told),chart.ground()])
    const waited = perf.now()
    list = named(names.places)
    ways = names.ways ?? []
    const {north} = chart, [x0,z0,x1,z1] = ground.box
    const city = [x0-120,z0-120,x1+120,z1+120]
    // The map pans as far as its named places and the course too.
    box = ground.box.slice()
    const grow = (x,z,r=0) => { box = [Math.min(box[0],x-r),Math.min(box[1],z-r),Math.max(box[2],x+r),Math.max(box[3],z+r)] }
    for (const p of list) grow(p.x,p.z,200)
    for (const w of ways) { grow(w[0],w[1]); grow(w[2],w[3]) }
    for (const ring of chart.course) grow(ring.x,ring.z,ring.r)
    // The plan's resolution: as fine as two metres a pixel, within its pixels.
    const res = Math.max(2,Math.sqrt((city[2]-city[0])*(city[3]-city[1])/(low ? PLAN_LOW : PLAN)))
    // Water asked of the world itself, in runs along rows of cells, when
    // there is no outline of the land to draw.
    const wet = ground.land ? null : runs(ground.water,city,Math.max(4,res*2))
    // Water that reaches the plan's edge runs on past it, as the river does.
    const far = wet && onward(wet,city)
    const next = {north,res,city,ground,base:ground.land ? tone.water : tone.land,wet,far,canvas:null}
    next.canvas = await picture(next)
    plan = next
    places()
    perf.span('map built',waited)
    perf.span('map ready',began)
  }

  // The plan painted once, x across and z down, a few milliseconds at a
  // time so a phone stays free to answer. Layer by layer over squares: a
  // batch overlaps the next by nothing but the streets' round ends.
  async function picture(p) {
    const [x0,z0,x1,z1] = p.city
    const out = document.createElement('canvas')
    out.width = Math.ceil((x1-x0)/p.res)
    out.height = Math.ceil((z1-z0)/p.res)
    const g = out.getContext('2d')
    g.setTransform(1/p.res,0,0,1/p.res,-x0/p.res,-z0/p.res)
    under(g,p)
    const cells = p.ground.all()
    const paths = []
    let since = perf.now()
    for (const cell of cells) {
      if (perf.now()-since > SLICE) { await new Promise(go=>setTimeout(go)); since = perf.now() }
      paths.push(p.ground.paths(cell))
    }
    paint(g,paths,1/p.res)
    over(g,1/p.res)
    return out
  }

  // The land on its water, or the water on the land.
  function under(g,p) {
    const [x0,z0,x1,z1] = p.city
    g.fillStyle = tone.land
    if (p.ground.land) return g.fill(p.ground.outline,'evenodd')
    g.fillRect(x0,z0,x1-x0,z1-z0)
    g.fillStyle = tone.water
    const w = p.wet
    for (let i = 0; i < w.length; i += 4) g.fillRect(w[i],w[i+1],w[i+2]-w[i],w[i+3]-w[i+1])
  }
  // The bridges and the lines, over it all. `scale`: pixels to a metre.
  function over(g,scale) {
    g.lineCap = 'butt'
    for (const [ax,az,bx,bz,width,kind] of ways) {
      g.beginPath()
      g.moveTo(ax,az)
      g.lineTo(bx,bz)
      if (kind !== 'cable') {
        g.lineWidth = width+2.4/scale
        g.strokeStyle = ink
        g.stroke()
      }
      g.lineWidth = Math.max(width,1.4/scale)
      g.strokeStyle = kind === 'rail' ? rail : deck
      g.stroke()
    }
  }

  // The list beside the map: the sights, the greatest first, with how far
  // each is from the player.
  function places() {
    const p = motor.position
    const rows = list.filter(l=>l.kind === 'sight' || l.kind === 'park' && l.rank < 3)
      .map(l=>({l,d:Math.hypot(l.x-p.x,l.z-p.z)})).sort((a,b)=>a.d-b.d)
    host.querySelector('.places').replaceChildren(...rows.map(({l,d})=>{
      const item = document.createElement('li'), button = document.createElement('button')
      const name = document.createElement('span'), far = document.createElement('small')
      button.type = 'button'
      button.className = l.kind
      name.textContent = l.name
      far.textContent = metres(d)
      button.append(name,far)
      button.addEventListener('click',()=>show(l))
      item.append(button)
      return item
    }))
  }
  // A place from the list: brought to the middle, and picked.
  function show(l) {
    if (!v) return
    v = keep({...v,x:l.x,z:l.z,s:Math.max(v.s,.35)},box,limits)
    choose(l.x,l.z,l.name)
    ask()
  }

  // A pointer to the map's own pixels, as a ground point under it.
  const local = e => {
    const r = canvas.getBoundingClientRect()
    return [e.clientX-r.left,e.clientY-r.top]
  }

  function listen() {
    canvas.addEventListener('pointerdown',e=>{
      if (e.pointerType === 'mouse' && e.button !== 0) return
      e.preventDefault()
      try { canvas.setPointerCapture(e.pointerId) } catch {}
      held.set(e.pointerId,local(e))
      // One pointer down and up again, hardly moved, is a pick.
      tap = held.size === 1 ? {id:e.pointerId,at:local(e)} : null
      canvas.classList.add('dragging')
    })
    canvas.addEventListener('pointermove',e=>{
      const was = held.get(e.pointerId)
      if (!was || !v) return
      const now = local(e)
      if (tap && (tap.id !== e.pointerId || Math.hypot(now[0]-tap.at[0],now[1]-tap.at[1]) > 8)) tap = null
      if (held.size === 1) v = pan(v,...was,...now)
      else {
        // Two fingers: zoom by how far apart they come, about their middle,
        // and follow the middle as it moves.
        const other = [...held].find(([id])=>id !== e.pointerId)[1]
        const before = Math.hypot(was[0]-other[0],was[1]-other[1])
        const after = Math.hypot(now[0]-other[0],now[1]-other[1])
        const mid = [(was[0]+other[0])/2,(was[1]+other[1])/2], next = [(now[0]+other[0])/2,(now[1]+other[1])/2]
        if (before > 4) v = zoom(v,after/before,...mid,limits)
        v = pan(v,...mid,...next)
      }
      held.set(e.pointerId,now)
      v = keep(v,box,limits)
      ask()
    })
    const lift = e => {
      if (!held.has(e.pointerId)) return
      held.delete(e.pointerId)
      if (!held.size) canvas.classList.remove('dragging')
      if (e.type === 'pointerup' && tap?.id === e.pointerId && !held.size) pick(...local(e))
      if (tap?.id === e.pointerId) tap = null
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,lift)
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if (!v) return
      const pixels = e.deltaY*(e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size[1] : 1)
      // A pinch on a trackpad comes as a wheel with Ctrl held, in small steps.
      v = keep(zoom(v,Math.exp(-Math.max(-300,Math.min(300,pixels))*(e.ctrlKey ? .01 : .0022)),...local(e),limits),box,limits)
      ask()
    },{passive:false})
    canvas.addEventListener('dblclick',e=>{
      if (!v) return
      v = keep(zoom(v,2,...local(e),limits),box,limits)
      ask()
    })
    bar.addEventListener('click',e=>{
      const button = e.target.closest('[data-go]')
      if (!button) return
      if (button.dataset.go === 'yes') go()
      else if (button.dataset.go === 'mark') mark()
      else drop()
    })
    sheet.querySelector('.unmark').addEventListener('click',()=>{
      trip?.unmark?.()
      drop()
    })
    sheet.addEventListener('click',e=>{
      const button = e.target.closest('[data-zoom]')
      if (!button || !v) return
      const go = button.dataset.zoom
      if (go === 'me') home(false)
      else v = keep(zoom(v,go === 'in' ? 1.6 : 1/1.6,size[0]/2,size[1]/2,limits),box,limits)
      ask()
    })
    // From the keyboard: + and - zoom, the arrows move, 0 comes back to you.
    host.addEventListener('keydown',e=>{
      if (!v || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button') && e.key === 'Enter') return
      if (e.key === 'Enter' && pin) { e.preventDefault(); return mark() }
      const step = Math.min(size[0],size[1])*.18
      const moves = {ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}
      if (e.key === '+' || e.key === '=') v = zoom(v,1.6,size[0]/2,size[1]/2,limits)
      else if (e.key === '-' || e.key === '_') v = zoom(v,1/1.6,size[0]/2,size[1]/2,limits)
      else if (e.key === '0') home(false)
      else if (moves[e.key]) v = pan(v,size[0]/2,size[1]/2,size[0]/2-moves[e.key][0],size[1]/2-moves[e.key][1])
      else return
      e.preventDefault()
      v = keep(v,box,limits)
      ask()
    })
  }

  // A spot picked: a pin on the nearest place on land, and the buttons to
  // mark it or go there. Nothing at all while the player may not be moved.
  // A press on a place's dot picks the place, by its name.
  function pick(x,y) {
    if (!v) return
    const dot = list.find(l=>l.kind === 'sight' && v.s >= (ranks[l.rank] ?? 0) && Math.hypot(project(v,l.x,l.z)[0]-x,project(v,l.x,l.z)[1]-y) < 12)
    if (dot) choose(dot.x,dot.z,dot.name)
    else choose(...unproject(v,x,y),'')
  }
  function choose(x,z,name) {
    if (!roam || !trip) return
    const at = trip.aim(x,z)
    pin = at
    picked = name
    buttons()
    if (at) bar.querySelector('[data-go="mark"]').focus({preventScroll:true})
    ask()
  }
  // The buttons for the pin, or the one to take the mark off.
  function buttons() {
    bar.hidden = !pin
    sheet.querySelector('.unmark').hidden = !!pin || !trip?.marked?.()
  }
  function drop() {
    pin = null
    buttons()
    host.focus({preventScroll:true})
    ask()
  }
  function go() {
    const at = pin
    drop()
    // Asked again: the game may have moved on since the pin went down.
    if (at && trip?.free()) trip.go(...at)
  }
  function mark() {
    const at = pin
    drop()
    if (at && trip?.free()) trip.mark(...at,picked)
  }

  // Back to the player: in the middle, at the scale the map had, or the first time
  // at one that shows the whole city, or a few kilometres round the player
  // in a city too long for that, close enough for the great sights' names;
  // never further out than that, so the player is in the middle.
  function home(fresh) {
    const width = sheet.clientWidth, height = sheet.clientHeight
    if (!width || !height || !plan) return
    reach(width,height)
    const p = motor.position
    const first = Math.max(limits[0]/.9,Math.min(width,height)/AROUND,ranks[2]*4/3)
    let s = fresh || !v ? first : Math.max(v.s,first)
    // Where the soldier is sent is in sight too, clear of the edge.
    for (const m of radar.read?.() ?? []) if (m.kind === 'goal') s = Math.min(s,Math.max(limits[0],(Math.min(width,height)/2-70)/Math.max(1,Math.hypot(m.x-p.x,m.z-p.z))))
    v = keep({x:p.x,z:p.z,s,width,height,north:plan.north},box,limits)
  }
  // From the whole city, a little smaller, to the streets close up.
  function reach(width,height) {
    const whole = fit(box,plan.north,width,height)
    limits = [whole*.9,Math.max(CLOSEST,whole)]
  }

  function ask() {
    if (!frame && made && !host.hidden) frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    frame = 0
    if (host.hidden || !plan || !v) return
    const dt = drawn ? Math.min(.1,(now-drawn)/1000) : 1
    drawn = now
    if (draw(dt)) ask()
    // Those who play with him go on moving meanwhile.
    else if (radar.read?.().some(m => m.kind === 'mate')) { clearTimeout(again); again = setTimeout(ask,500) }
  }

  // Each frame the map changes: the plan, the course, the names and you.
  // Says whether a name is still fading.
  function draw(dt) {
    const width = sheet.clientWidth, height = sheet.clientHeight
    const ratio = Math.min(2,devicePixelRatio || 1)
    if (!width || !height) return false
    if (width !== size[0] || height !== size[1] || ratio !== size[2]) {
      size = [width,height,ratio]
      canvas.width = Math.round(width*ratio)
      canvas.height = Math.round(height*ratio)
      reach(width,height)
      v = keep({...v,width,height},box,limits)
    }
    const k = ratio, m = matrix(v)
    c.setTransform(k,0,0,k,0,0)
    c.fillStyle = plan.base
    c.fillRect(0,0,width,height)
    if (plan.far) {
      c.setTransform(k*m[0],k*m[1],k*m[2],k*m[3],k*m[4],k*m[5])
      c.fillStyle = tone.water
      const w = plan.far
      for (let i = 0; i < w.length; i += 4) c.fillRect(w[i],w[i+1],w[i+2]-w[i],w[i+3]-w[i+1])
    }
    // Shapes once the plan's pixels would show, if there are few enough and
    // their paths are made: a few squares' each frame, the plan meanwhile.
    tracing = false
    if (v.s*plan.res*k > 1.3 && few() && traced()) {
      c.setTransform(k*m[0],k*m[1],k*m[2],k*m[3],k*m[4],k*m[5])
      under(c,plan)
      paint(c,sight.map(plan.ground.paths),v.s*k)
      over(c,v.s)
    } else {
      const [x0,z0] = plan.city, r = plan.res
      c.setTransform(k*m[0]*r,k*m[1]*r,k*m[2]*r,k*m[3]*r,k*(m[0]*x0+m[2]*z0+m[4]),k*(m[1]*x0+m[3]*z0+m[5]))
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = v.s*r < 1 ? 'medium' : 'low'
      c.drawImage(plan.canvas,0,0)
    }
    c.setTransform(k,0,0,k,0,0)
    // The race under the names, so every name reads whole.
    course()
    line()
    const seen = radar.read?.() ?? [], quests = seen.filter(m => m.kind === 'goal')
    for (const m of quests) if (m.way) route(m.way)
    const fading = names(dt)
    for (const m of seen) if (m.kind === 'post') shield(m)
      else if (m.kind === 'foe' || m.kind === 'tank') dot(m)
      else if (m.kind === 'trap') snare(m)
      else if (m.kind === 'raid') raid(m)
      else if (m.kind === 'shut') stick([m.x,m.z],m.weak ? '#ffb02e' : '#ff3b30',m.name,11)
    for (const m of quests) stick([m.x,m.z],quest,m.name+' · '+metres(Math.hypot(m.x-motor.position.x,m.z-motor.position.z)),13)
    marker()
    mates(seen.filter(m => m.kind === 'mate'),quests)
    you()
    furniture()
    return fading || tracing
  }

  // Whether the shapes in sight are few enough to draw afresh.
  let sight = []
  function few() {
    const ends = [[0,0],[size[0],0],[0,size[1]],[size[0],size[1]]].map(([x,y])=>unproject(v,x,y))
    const xs = ends.map(p=>p[0]), zs = ends.map(p=>p[1])
    sight = plan.ground.within(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))
    return plan.ground.count(sight) <= SHAPES
  }

  // Whether every square in sight has its paths, making those it can in a
  // slice of this frame.
  let tracing = false
  function traced() {
    const since = perf.now()
    for (const cell of sight) {
      if (cell.paths) continue
      if (perf.now()-since > SLICE) return !(tracing = true)
      plan.ground.paths(cell)
    }
    return true
  }

  // The names: those that fit fade in, those that no longer fit fade out.
  function names(dt) {
    // Clear of the north badge, the buttons, the scale bar and the player.
    const taken = [[0,0,46,46],[size[0]-58,size[1]-170,size[0],size[1]],[0,size[1]-40,150,size[1]]]
    const [px,py] = project(v,motor.position.x,motor.position.z)
    taken.push([px-13,py-13,px+13,py+13])
    // A place with a pin on it is named by its pin.
    const goal = trip?.marked?.(), pinned = [pin && picked,goal?.name].filter(Boolean)
    const placed = place(pinned.length ? list.filter(l=>!pinned.includes(l.name)) : list,v,measure,{taken,player:[px,py]})
    const speed = calm.matches ? Infinity : 5
    let fading = false
    const now = new Map(placed.map(p=>[p.label,p]))
    for (const label of new Set([...shown.keys(),...now.keys()])) {
      const at = now.get(label), want = at ? at.fade : 0
      let alpha = shown.get(label) ?? 0
      alpha = alpha < want ? Math.min(want,alpha+dt*speed) : Math.max(want,alpha-dt*speed)
      if (Math.abs(alpha-want) > 1e-3) fading = true
      if (alpha <= 0) { shown.delete(label); continue }
      shown.set(label,alpha)
      // One fading out stays on the side it last stood.
      if (at) sides.set(label,at)
      const [x,y] = at ? [at.x,at.y] : project(v,label.x,label.z), {side,dy = 0,gap = 8} = sides.get(label) ?? {}
      lettering(label,x,y+dy,alpha,side,gap)
    }
    c.globalAlpha = 1
    return fading
  }
  const lines = label => {
    const look = looks[label.kind] ?? looks.sight
    return (look.upper ? label.name.toUpperCase() : label.name).split('\n')
  }
  function setType(label) {
    const look = looks[label.kind] ?? looks.sight
    const px = look.size[label.rank] ?? look.size[3]
    c.font = look.face.replace('{}',px)
    if ('letterSpacing' in c) c.letterSpacing = (look.spacing ?? 0)+'px'
    return {look,px}
  }
  function measure(label) {
    let w = widths.get(label)
    const {px} = setType(label)
    if (w === undefined) {
      w = Math.max(...lines(label).map(t=>c.measureText(t).width))
      widths.set(label,w)
    }
    return [w,px*1.05*lines(label).length]
  }
  function lettering(label,x,y,alpha,side,gap) {
    const {look,px} = setType(label)
    const text = lines(label), sight = label.kind === 'sight'
    c.globalAlpha = alpha
    if (sight) {
      c.beginPath()
      c.arc(x,y,3.6,0,2*Math.PI)
      c.fillStyle = sun
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = ink
      c.stroke()
    }
    const left = sight && side === 'left'
    c.textAlign = sight ? left ? 'right' : 'left' : 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.lineWidth = 3.6
    c.strokeStyle = ink
    c.fillStyle = look.colour
    const lead = px*1.05, top = y-lead*(text.length-1)/2
    text.forEach((t,i)=>{
      const tx = sight ? left ? x-gap : x+gap : x, ty = top+i*lead
      c.strokeText(t,tx,ty)
      c.fillText(t,tx,ty)
    })
  }

  // The race's way, while one is run: a dashed line from the start through
  // every checkpoint, the next one bright, those passed faint.
  function course() {
    const now = routes(), {course:rings,start} = now.way ?? race.chart()
    if (now.state !== 'run') return
    const points = [project(v,start.x,start.z),...rings.map(r=>project(v,r.x,r.z))]
    c.globalAlpha = 1
    c.beginPath()
    points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y))
    c.lineJoin = 'round'
    c.lineWidth = 4.5
    c.strokeStyle = ink
    c.stroke()
    c.setLineDash([7,6])
    c.lineWidth = 2
    c.strokeStyle = paper
    c.stroke()
    c.setLineDash([])
    const next = now.mark
    // The start, a diamond of sunlight.
    const [sx,sy] = points[0]
    c.beginPath()
    c.moveTo(sx,sy-8); c.lineTo(sx+6.5,sy); c.lineTo(sx,sy+8); c.lineTo(sx-6.5,sy)
    c.closePath()
    c.fillStyle = sun
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = ink
    c.stroke()
    rings.forEach((ring,i)=>{
      const [x,y] = points[i+1], passed = i < next, here = i === next
      const r = Math.max(here ? 7 : 4.8,ring.r*v.s)
      c.globalAlpha = passed ? .4 : 1
      c.beginPath()
      c.arc(x,y,r,0,2*Math.PI)
      c.fillStyle = cool
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = ink
      c.stroke()
      // The finish wears a ring of paper.
      if (i === rings.length-1) {
        c.beginPath()
        c.arc(x,y,r+3.2,0,2*Math.PI)
        c.lineWidth = 2.4
        c.strokeStyle = paper
        c.stroke()
      }
      if (r >= 9) {
        c.font = "italic 800 "+Math.min(14,r*1.1)+"px 'Barlow Condensed',sans-serif"
        if ('letterSpacing' in c) c.letterSpacing = '0px'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillStyle = ink
        c.fillText(String(i+1),x,y+.5)
      }
    })
    c.globalAlpha = 1
  }

  // The way to the spot marked: a dashed line from you, with how far it is.
  function line() {
    const at = trip?.marked?.()
    if (!at) return
    const p = motor.position, [x0,y0] = project(v,p.x,p.z), [x1,y1] = project(v,at.x,at.z)
    c.beginPath()
    c.moveTo(x0,y0)
    c.lineTo(x1,y1)
    c.lineCap = 'round'
    c.lineWidth = 6
    c.strokeStyle = ink
    c.stroke()
    c.setLineDash([9,8])
    c.lineWidth = 3
    c.strokeStyle = pink
    c.stroke()
    c.setLineDash([])
  }

  // The soldier's (src/soldier): the way he is to go, the posts and those of
  // the enemy who have been seen.
  function route(points) {
    c.globalAlpha = 1
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c[i ? 'lineTo' : 'moveTo'](...project(v,points[i],points[i+1]))
    c.lineJoin = c.lineCap = 'round'
    c.lineWidth = 8
    c.strokeStyle = ink
    c.stroke()
    c.lineWidth = 4.6
    c.strokeStyle = quest
    c.stroke()
  }
  function shield(m) {
    const [x,y] = project(v,m.x,m.z), s = 12
    c.globalAlpha = 1
    c.beginPath()
    c.moveTo(x-s*.8,y-s*.85); c.lineTo(x+s*.8,y-s*.85); c.lineTo(x+s*.8,y+s*.3); c.lineTo(x,y+s*1.05); c.lineTo(x-s*.8,y+s*.3)
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = 4
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = m.mine ? '#2f9e62' : '#c92f28'
    c.fill()
    c.font = '800 16px Barlow,sans-serif'
    if ('letterSpacing' in c) c.letterSpacing = '0px'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#ffffff'
    c.fillText(m.letter,x,y-1)
  }
  function dot(m) {
    const [x,y] = project(v,m.x,m.z)
    c.globalAlpha = Math.min(1,m.alpha*1.2)
    c.beginPath()
    c.arc(x,y,5,0,2*Math.PI)
    c.lineWidth = 3
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = '#ff3b30'
    c.fill()
    c.globalAlpha = 1
  }

  // One of their traps, once someone has come by it.
  function snare(m) {
    const [x,y] = project(v,m.x,m.z)
    c.beginPath()
    c.moveTo(x,y-6); c.lineTo(x+6,y); c.lineTo(x,y+6); c.lineTo(x-6,y)
    c.closePath()
    c.lineWidth = 3
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = quest
    c.fill()
  }
  // Those who play with him (minimap.js), kept in sight at the edge.
  function mates(all, quests) {
    if (!all.length) return
    const edge = 18, list = [], [px,py] = project(v,motor.position.x,motor.position.z)
    for (const m of all) {
      const [x,y] = project(v,m.x,m.z), [u,w] = project(v,m.x+Math.sin(m.yaw),m.z+Math.cos(m.yaw))
      const [a,b] = beside(x-px,y-py,10,25,Infinity,list.map(([,p,q]) => [p-px,q-py])), at = [Math.min(size[0]-edge,Math.max(edge,a+px)),Math.min(size[1]-edge,Math.max(edge,b+py))]
      friend(c,...at,10,m,Math.atan2(u-x,y-w))
      list.push([m,...at,10])
    }
    c.globalAlpha = 1
    if ('letterSpacing' in c) c.letterSpacing = '0px'
    // Clear of the pins and what is written over them (stick).
    c.font = '800 15px Barlow,sans-serif'
    const pins = quests.flatMap(m => { const [x,y] = project(v,m.x,m.z), w = c.measureText(m.name).width/2+38; return [[x-w,y-62,x+w,y-40],[x-13,y-42,x+13,y]] })
    called(c,list,15,[[px-13,py-13,px+13,py+13],...pins],(x, y, half, tall) => y < tall || y > size[1]-tall ? null : Math.max(half+3,Math.min(size[0]-half-3,x)))
  }

  // A team on its way: where it comes from, and when.
  function raid(m) { stick([m.x,m.z],'#ff3b30',m.left > 0 ? 'Địch tới sau '+m.left+' giây' : 'Địch tới',13) }

  // The spot picked, a pin of sunlight, and the one marked, a pink one with
  // how far it is.
  function marker() {
    const at = trip?.marked?.()
    if (at) {
      const p = motor.position
      stick([at.x,at.z],pink,(at.name ? at.name+' · ' : '')+metres(Math.hypot(at.x-p.x,at.z-p.z)))
    }
    if (pin) stick(pin,sun,picked)
  }
  function stick(at,colour,words,s = 10) {
    const [x,y] = project(v,...at)
    c.globalAlpha = 1
    c.beginPath()
    c.ellipse(x,y,.7*s,.3*s,0,0,2*Math.PI)
    c.fillStyle = 'rgba(20,15,40,.45)'
    c.fill()
    c.save()
    c.translate(x,y)
    stem(c,s)
    c.fillStyle = colour
    c.fill()
    c.lineJoin = 'round'
    c.lineWidth = 2.4
    c.strokeStyle = ink
    c.stroke()
    c.beginPath()
    c.arc(0,-1.75*s,.36*s,0,2*Math.PI)
    c.fillStyle = ink
    c.fill()
    c.restore()
    if (!words) return
    c.font = '800 15px Barlow,sans-serif'
    if ('letterSpacing' in c) c.letterSpacing = '0px'
    c.textAlign = 'center'
    c.textBaseline = 'bottom'
    c.lineWidth = 4
    // Whole on the map, though its pin stands at the edge.
    const half = c.measureText(words).width/2+6
    const tx = Math.max(half,Math.min(size[0]-half,x)), ty = Math.max(20,y-3.2*s)
    c.strokeText(words,tx,ty)
    c.fillStyle = '#ffffff'
    c.fillText(words,tx,ty)
  }

  // You: the corner map's arrow, turned the way the view looks, kept on
  // the map's edge when you are off it.
  function you() {
    const p = motor.position, e = camera.matrixWorld.elements
    let fx = -e[8], fz = -e[10]
    const fl = Math.hypot(fx,fz) || 1
    fx /= fl; fz /= fl
    const [nx,nz] = plan.north
    let [x,y] = project(v,p.x,p.z)
    const edge = 16, off = x < edge || y < edge || x > size[0]-edge || y > size[1]-edge
    x = Math.min(size[0]-edge,Math.max(edge,x))
    y = Math.min(size[1]-edge,Math.max(edge,y))
    c.save()
    c.translate(x,y)
    c.rotate(Math.atan2(fz*nx-fx*nz,fx*nx+fz*nz))
    c.globalAlpha = off ? .7 : 1
    c.beginPath()
    c.arc(0,0,19,0,2*Math.PI)
    c.fillStyle = 'rgba(255,106,50,.28)'
    c.fill()
    const s = 10
    c.beginPath()
    c.moveTo(0,-s*1.3)
    c.lineTo(s*.85,s)
    c.lineTo(0,s*.45)
    c.lineTo(-s*.85,s)
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = 7
    c.strokeStyle = ink
    c.stroke()
    c.lineWidth = 3.6
    c.strokeStyle = '#ffffff'
    c.stroke()
    c.fillStyle = arrow
    c.fill()
    c.restore()
  }

  // North, always up, and a scale bar.
  function furniture() {
    c.globalAlpha = 1
    c.beginPath()
    c.arc(23,23,14,0,2*Math.PI)
    c.fillStyle = ink
    c.fill()
    c.beginPath()
    c.moveTo(23,4); c.lineTo(28,11); c.lineTo(18,11)
    c.closePath()
    c.fillStyle = sun
    c.fill()
    c.font = "800 13px Barlow,sans-serif"
    if ('letterSpacing' in c) c.letterSpacing = '0px'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = paper
    c.fillText('N',23,25)
    const long = measureBar(v.s), w = long*v.s, y = size[1]-14, x = 14
    c.fillStyle = ink
    c.fillRect(x-2,y-5,w+4,8)
    c.fillStyle = paper
    c.fillRect(x,y-3,w/2,4)
    c.font = "italic 800 13px 'Barlow Condensed',sans-serif"
    c.textAlign = 'left'
    c.textBaseline = 'bottom'
    c.lineWidth = 3.2
    c.strokeStyle = ink
    const text = long >= 1000 ? long/1000+' km' : long+' m'
    c.strokeText(text,x,y-7)
    c.fillText(text,x,y-7)
  }

  async function open(origin) {
    from = origin
    if (!made) build()
    view('atlas')
    // A pick goes somewhere whenever the player may be moved; during a
    // run, going ends it, and the button says so.
    roam = !!trip?.free()
    pin = null
    buttons()
    const ending = roam && !!trip?.ends?.()
    const kind = device()
    how.textContent = howWords(roam,ending,kind)
    how.classList.toggle('only',!roam)
    // The card takes the keys (+, -, the arrows), with no ring on the map.
    host.focus({preventScroll:true})
    if (!plan) {
      sheet.classList.add('waiting')
      preparing ??= prepare().catch(error=>{ preparing = null; throw error })
      try { await preparing }
      catch (error) {
        console.error('Map:',error)
        how.textContent = 'Không vẽ được bản đồ.'
        return
      } finally { sheet.classList.remove('waiting') }
      if (host.hidden) return
    } else places()
    home(!v)
    drawn = 0
    ask()
  }

  return {open,
    get showing(){ return !!made && !host.hidden },
    get from(){ return from }}
}
