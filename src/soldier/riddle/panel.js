// A riddle on the screen: the device, opened with F by the one who is at it,
// and the sheet with its rules at the side of all the others, who go on
// walking and shooting meanwhile (roles.js). One alone has the two side by
// side, the rules read out to him by Vy, or whoever the beat names (`reader`). Only what is settled goes to the
// story (squad.solve); where a knob or a lever stands is this machine's own.
// While the device is open its keys come before the game's, and the mouse is
// free; F or Esc drops it, and so does being hurt.
import {RIDDLES} from './index.js'
import {FACES,cut} from './faces.js'
import {page,pieces} from './split.js'
import {REACH,part,twofold} from './roles.js'
import {COST,MISSES} from '../story/director.js'
import {side} from '../hunt.js'
import './panel.css'

// So much of his health gone, of 100, and he looks up; how long a line that
// was sent stays; and between two lines, so that none is lost on the way.
const HURT = 25, STAYS = 14, PAUSE = .4
const KEYS = {ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'go',NumpadEnter:'go',Space:'go'}
const clock = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')

export function createRiddles({story, squad, crew, battle, motor, lens, drive, say, voice}, status) {
  const root = document.createElement('div')
  root.className = 'riddle'
  root.lang = 'vi'
  root.innerHTML = `<div class="work"><section class="device" hidden aria-label="Thiết bị"><header><b> </b><span class="count"> </span><span class="tries"></span><button class="shut" data-do="shut" aria-label="Đóng">✕</button></header>
      <div class="body"></div><footer></footer><div class="flash" hidden role="status"> </div></section>
    <section class="sheet" hidden aria-label="Bảng hướng dẫn"><header><b> </b><span class="count"> </span><span class="tries"></span></header><div class="body"></div><footer></footer><div class="flash" hidden role="status"> </div></section></div>
    <div class="hears" hidden role="log"></div><button class="near" hidden data-do="open"> </button>`
  document.body.append(root)
  const get = q => root.querySelector(q), device = get('.device'), sheet = get('.sheet'), hears = get('.hears'), near = get('.near'), work = get('.work')
  // Another's own name for himself is text and nothing more.
  const plain = text => String(text).replace(/[&<>"']/g,c => '&#'+c.charCodeAt(0)+';')
  const hide = (node, off) => { if (node.hidden !== off) node.hidden = off }
  const written = new Map(), html = (node, words) => { if (written.get(node) !== words) { written.set(node,words); node.innerHTML = words } }
  // `r` and `s`: the riddle and how far they are with it, as this machine
  // knows; `ui`: where his hands are; `ahead`: what his own last move should
  // have done, till the lead has said so.
  let key = '', r = null, s = null, ui = null, turn = '', open = false, lent = false, health = 100, folded = false, pick = 0, ahead = null, sentAt = 0, time = 0
  let kind = 'bomb', misses = 0, heard = 0, wrong = 0, ended = null, told = '', lines = [], role = {hand:false,sheet:false,alone:true,seek:null,away:0,side:null}
  // Of two at once, which this player is concerned with (roles.js).
  let half = 0, still = 0
  const now = () => half ? story.now.twin : story.now.riddle, face = () => FACES[now().kind]
  // What he may read of the sheet, by which of two places is his.
  const rows = () => parted() ? held().map(p => p.say) : RIDDLES[now().kind].rows(r,s,role.side ?? undefined), sided = () => role.side !== null
  // A sheet that is cut: his own pieces of it, made anew only with the page.
  const parted = () => !!role.mine
  let cards = [], carded = ''
  function held() {
    const sign = key+half+page(now().kind,s)
    if (sign !== carded) { carded = sign; cards = pieces(now().kind,r,s) }
    return role.mine.map(k => cards[k]).filter(Boolean)
  }
  const called = ids => ids.map(id => `<span style="--hue:${squad.looks.look(id || 1).hue}">${plain(squad.looks.nameOf(id || 1))}</span>`).join(', ')
  // One who is down, while the others are at it: he reads all of the sheet and
  // can say what stands there, by his voice; no more.
  const lies = () => battle.down && battle.state !== 'lost' && crew.list.length > 1
  const members = () => crew.list.map(c => ({id:c.id,x:c.position.x,z:c.position.z,down:c.down || c.away}))

  function shut(back = true) {
    if (!open) return
    open = false
    if (lent && back) voice.mouse?.(false)
    lent = false
    say('rustle')
  }
  function look() {
    if (!able()) return
    open = true
    ended = null
    health = battle.health
    lent = !!voice.mouse?.(true)
    say('snap',.35)
  }
  const able = () => !!now() && role.hand && (role.at ?? 0) === half && !now().wait && !now().done && !story.now.late && !drive.on && !battle.down
  // Something is done to it: at once on the lead's machine; elsewhere it is
  // shown as it will be, till the lead tells of it.
  function move(m) {
    if (ahead) return
    if (!squad.following) { squad.solve(m); return }
    const state = structuredClone(s), end = RIDDLES[now().kind].act(r,state,m)
    if (!end) return
    squad.solve(m)
    ahead = {state:end === 'miss' ? null : state,was:JSON.stringify(now().state),misses:now().misses,until:time+1.6}
  }
  function tell(text) {
    if (role.alone || time-sentAt < PAUSE || !text) return
    sentAt = time
    say('squelch')
    squad.solve({say:text})
  }
  function press(what, n) {
    if (what === 'shut') return shut()
    if (what === 'open') return look()
    if (what === 'row') { pick = +n; if (open && sided()) tell(rows()[pick]); return }
    if (!open || !r) return
    const m = face().press(r,s,ui,what,n)
    if (m) move(m)
    else if (what !== 'at') say('tick')
  }
  // Before the game's own keys, and only those that are needed just now.
  addEventListener('keydown',e => {
    if (root.hidden || !now() || e.metaKey || e.ctrlKey || e.altKey) return
    if (lies()) { if (e.code === 'KeyO' && !e.repeat) { folded = !folded; e.preventDefault(); e.stopImmediatePropagation() } return }
    const {code} = e, digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1]
    let mine = true
    if (code === 'KeyF' && (open || able())) { if (!e.repeat) open ? shut() : look() }
    else if (open && code === 'Escape') shut()
    else if (open && code === 'Space' && face().spins) press('spin')
    else if (open && KEYS[code]) { if (KEYS[code] !== 'go' || !e.repeat) press(KEYS[code]) }
    else if (open && digit !== undefined) { if (!e.repeat) press('digit',+digit) }
    else if (open && code === 'KeyJ' && !role.alone) { if (!e.repeat) tell(face().told(r,s,ui)) }
    // With two places he has the sheet beside the device: L sends of that.
    else if ((!open || sided()) && !sheet.hidden && !role.alone && !e.repeat && 'KeyK KeyI KeyJ KeyO KeyL'.includes(code) && code.length === 4) {
      const all = rows()
      if (!all.length) return
      if (code === 'KeyO') folded = !folded
      else if (code === 'KeyJ' || code === 'KeyL') tell(all[pick])
      else { pick = (pick+(code === 'KeyK' ? 1 : -1)+all.length)%all.length; folded = false }
    }
    else mine = false
    if (!mine) return
    e.preventDefault()
    e.stopImmediatePropagation()
  },true)
  // A press keeps no focus: Enter is the device's, not the last button's.
  root.addEventListener('mousedown',e => e.preventDefault())
  root.addEventListener('click',e => {
    const [what,n] = e.target.closest('[data-do]')?.dataset.do.split(':') ?? []
    if (what === 'say') tell(open ? face().told(r,s,ui) : rows()[pick])
    else if (what === 'fold') folded = !folded
    else if (what) press(what,n)
  })
  // A click beside it is for the fight.
  document.addEventListener('pointerlockchange',() => { if (open && document.pointerLockElement) { lent = false; shut(false) } })

  function flash(node, text, how) {
    const f = node.querySelector('.flash')
    f.textContent = text
    f.className = 'flash '+how
    f.hidden = false
    node.classList.remove('miss','well')
    void node.offsetWidth
    node.classList.add(how)
  }
  const calm = () => { for (const node of [device,sheet]) { hide(node.querySelector('.flash'),true); node.classList.remove('miss','well') } }

  // What has changed since the last look: another riddle, a miss, a line, the end.
  function follow() {
    const n = now(), sign = n ? story.now.at+' '+n.seed : '', sent = story.now.riddle?.sent
    if (sign !== key) {
      const {solved} = story.now, was = +key.split(' ')[0]
      if (key && solved?.at === was && !ended) finish(solved.well)
      if (n) { ended = null; calm(); r = RIDDLES[n.kind].make(n.seed,n.level); if (!(story.now.twin && +key.split(' ')[0] === story.now.at)) lines = []; misses = n.misses; heard = sent?.n ?? 0; pick = 0; turn = ''; folded = false }
      if (open) shut()
      key = sign
      ahead = null
    }
    if (!n) return
    if (ahead && (JSON.stringify(n.state) !== ahead.was || n.misses !== ahead.misses || time > ahead.until)) ahead = null
    s = ahead?.state ?? n.state
    // Another step of it: the hands begin anew, and so does the sheet.
    const at = JSON.stringify(face().turn?.(s) ?? s)+role.side
    if (at !== turn) { if (turn && !n.done) say('snap',.6); turn = at; ui = face().start(r,s,role.side); pick = 0 }
    if (role.mine && pick >= role.mine.length) pick = 0
    if (n.misses > misses) {
      wrong = 1.3
      flash(device,'Sai!'+(story.now.limit > 0 ? ' −'+COST+' giây' : ''),'miss')
      flash(sheet,'Sai!'+(story.now.limit > 0 ? ' −'+COST+' giây' : ''),'miss')
      say('fizz',.8)
    }
    misses = n.misses
    if ((sent?.n ?? 0) > heard) { heard = sent.n; lines = [...lines,{by:sent.by,text:sent.text,t:STAYS}].slice(-2); if (sent.by !== squad.id) say('squelch') }
    if (n.done && !ended) finish(true)
  }
  function finish(well) {
    if (told === key) return
    told = key
    ended = {well,t:well ? 2.4 : 1.8,device:open,sheet:!sheet.hidden}
    const text = well ? FACES[kind].well : 'Thất bại'
    flash(device,text,well ? 'well' : 'miss')
    flash(sheet,text,well ? 'well' : 'miss')
    say(well ? 'heal' : 'fizz')
    shut()
  }

  function draw(dt, off) {
    time += dt
    role = part(story,members(),squad.id)
    if (!open && !ended) half = story.now.riddle ? role.at ?? 0 : 0
    const n = now()
    follow()
    still = role.idle ? still+dt : 0
    if (n) kind = n.kind
    story.toward = n ? role.toward ?? role.seek : null
    if (ended && (ended.t -= dt) <= 0) { ended = null; calm() }
    if (wrong > 0 && (wrong -= dt) <= 0 && !ended) calm()
    if (open && (!able() || health-battle.health > HURT)) shut()
    // Mending while he works does not make the next hit count for less.
    if (open) health = Math.max(health-dt*2,battle.health)
    lines = lines.filter(l => (l.t -= dt) > 0)
    hide(root,!!off || !n && !ended && !lines.length || battle.down && !lies())
    if (root.hidden) { status.root.classList.remove('busy','sided'); return }
    const live = !!n && !n.done, showDevice = open || !!ended?.device, fallen = lies(), showSheet = live ? !n.wait && (fallen || role.sheet && (open || !role.alone)) : !!ended?.sheet
    hide(device,!showDevice)
    hide(sheet,!showSheet)
    work.classList.toggle('open',showDevice)
    // What is said meanwhile goes to the top, clear of the device.
    status.root.classList.toggle('busy',showDevice)
    status.root.classList.toggle('sided',showSheet && !showDevice)
    sheet.classList.toggle('folded',folded && !showDevice)
    // Beside the device one clock is enough.
    sheet.classList.toggle('beside',showDevice)
    const head = node => {
      const {limit} = story.now, count = node.querySelector('.count')
      const text = limit > 0 && live ? clock(Math.ceil(limit)) : ''
      if (count.textContent !== text) count.textContent = text
      count.classList.toggle('late',limit < 30)
      html(node.querySelector('.tries'),!live ? '' : Array.from({length:MISSES},(_,k) => `<i class="${k < misses ? 'gone' : ''}"></i>`).join(''))
    }
    if (showDevice) {
      head(device)
      if (live) {
        const f = face()
        html(device.querySelector('header b'),f.title)
        html(device.querySelector('.body'),f.device(r,s,ui))
        html(device.querySelector('footer'),[...f.keys(r,s),...role.alone ? [] : [['J','nhắn']],['F','bỏ ra']].map(([k,what]) => `<${k === 'J' ? 'button data-do="say"' : 'span'}><kbd>${k}</kbd>${what}</${k === 'J' ? 'button' : 'span'}>`).join('')+(parted() && role.others.length ? `<span class="rest">Giữ bảng: ${called(role.others)}</span>` : ''))
      }
      device.classList.toggle('waits',!!ahead)
    }
    if (showSheet) {
      head(sheet)
      if (live) {
        html(sheet.querySelector('header b'),fallen ? 'Đọc giúp đồng đội' : parted() ? 'Phần bảng của bạn' : role.alone ? story.beat?.reader ?? 'Vy đọc qua bộ đàm' : story.now.twin && role.hand ? 'Bảng dán trong nắp thùng' : 'Bảng hướng dẫn')
        html(sheet.querySelector('.body'),fallen ? face().sheet(r,s,-1,null) : parted() ? cut(n.kind,r,s,held(),pick,called(role.others),role.hand && !!story.now.twin) : face().sheet(r,s,role.alone ? -1 : pick,role.side))
        html(sheet.querySelector('footer'),fallen ? `<button data-do="fold"><kbd>O</kbd>${folded ? 'mở' : 'gập'}</button>` : role.alone ? '' : `<span><kbd>I</kbd><kbd>K</kbd>chọn dòng</span><button data-do="${showDevice && sided() ? 'row:'+pick : 'say'}"><kbd>${showDevice && sided() ? 'L' : 'J'}</kbd>nhắn</button>${showDevice && sided() ? '' : `<button data-do="fold"><kbd>O</kbd>${folded ? 'mở' : 'gập'}</button>`}`)
      }
    }
    hide(hears,!lines.length)
    // On the device, over its keys; else beside the sheet.
    const home = showDevice ? device : work
    if (hears.parentNode !== home) home.insertBefore(hears,home === work ? device : home.querySelector('footer'))
    if (lines.length) html(hears,lines.map(l => `<p><b style="--hue:${squad.looks.look(l.by || 1).hue}">${l.by === squad.id ? 'Bạn' : plain(squad.looks.nameOf(l.by || 1))}</b><span></span></p>`).join(''))
    // Someone else's words are text and nothing more.
    hears.querySelectorAll('span').forEach((node,k) => { if (lines[k] && node.textContent !== lines[k].text) node.textContent = lines[k].text })
    // By the device, or on the way to the sheet.
    const at = story.now.places[half ? story.beat?.twin?.place : story.beat?.place], by = live && at && Math.hypot(motor.position.x-at.x,motor.position.z-at.z) < (story.beat.within ?? REACH)+(n.wait ? 1.5 : 0)
    const word = !live || open || ended || fallen ? '' : by && n.wait ? 'Hạ hết lính trước' : able() ? '<kbd>F</kbd>'+(role.alone || story.now.twin ? 'Mở thiết bị' : twofold(n.kind) ? 'Mở ổ '+(role.side+1) : parted() ? 'Mở thiết bị, mỗi đồng đội đọc một phần bảng' : 'Mở thiết bị, đồng đội đọc bảng') : role.seek ? (twofold(n.kind) ? 'Ổ thứ hai: ' : 'Bảng hướng dẫn: ')+Math.round(role.away)+' m, '+side(motor.position,role.seek,lens.yaw)
      : by && n.hand !== null && n.hand !== squad.id ? plain(squad.looks.nameOf(n.hand || 1))+' đang giữ thiết bị'
      // With no piece of it he is told who has them, for a while.
      : role.idle && live && still < 9 ? 'Bảng đã chia cho '+called(role.others)+'. Bạn canh địch'
      : live && !n.wait && role.toward && !by && (!role.sheet || role.alone) && role.away > 8 ? (story.beat.twin.name ?? 'Thiết bị')+' '+(story.now.riddle.done || story.now.twin?.done ? 'còn lại' : 'chưa ai gỡ')+': '+Math.round(role.away)+' m, '+side(motor.position,role.toward,lens.yaw) : ''
    hide(near,!word)
    if (word) html(near,word)
    near.classList.toggle('key',able())
  }
  // His hands are on the device: he neither walks nor fires.
  function read(input) {
    if (open) for (const name of ['x','y','jump','jumpDown','run','trigger','sights','nade','knife','throw','use','seat','lean']) input[name] = 0
  }
  const {draw:before} = status
  status.draw = (dt, off) => { before(dt,off); draw(dt,off) }
  return {read,root,look,shut,get open() { return open },get role() { return role },get ui() { return ui }}
}
