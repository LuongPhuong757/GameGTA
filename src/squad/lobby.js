// The pages of a room (hall.js) that are there before the game is, on paper
// like the pause menu's, over the loading and over the still city:
//
// "Phòng chờ", till the lead says that all begin: who is there and how far
// each has loaded, the link to send, the chapter (the lead's to choose), and
// beside it who the player here is (dress.js) and his microphone. "Bắt đầu"
// is the lead's; the others read whom they wait for.
//
// "Chuyện tới đây", to one who comes when they are playing: what has happened,
// while his city loads. He goes in by himself as soon as it has, and the same
// lines stay for a while on a small card in play.
//
// Whoever plays alone never sees any of it. It costs nothing once it is shut:
// no timer runs and nothing is drawn.
import {createDress} from './dress.js'
import {voiceSection} from './voice-ui.js'
import {inkOn} from './looks.js'
import {MOST} from './crew.js'
import {inviteOf} from './hall.js'
import {createMirror} from './mirror.js'
import {TITLES,nameOf,wordsFor} from './lobby-words.js'
import {recall,running} from '../soldier/story/saga.js'
import './squad.css'
import './voice.css'
import './lobby.css'

// So long the card stays in play, in seconds; and so long he who is just
// typing his name is not yet put into the fight, in milliseconds.
export const STAYS = 12, TYPING = 4000
const reached = n => n === 1 || !!running(n) || Object.keys(recall(n-1)).length > 0
const percent = p => p >= 100 ? 'đã tải xong' : 'đang tải '+p+'%'

const ROW = '<li><i> </i><canvas width="112" height="112"></canvas><div><b> </b><small> </small><u><s></s></u></div><em> </em></li>'
export function createLobby(hall, {number, endless = false, root = document.body} = {}) {
  const node = document.createElement('div'), card = document.createElement('div')
  node.className = 'hall'
  node.lang = 'vi'
  node.hidden = true
  node.setAttribute('role','dialog')
  node.setAttribute('aria-modal','true')
  node.setAttribute('aria-labelledby','hall-title')
  node.innerHTML = `<div class="squad-card"><header><div><h1 id="hall-title"> </h1><p class="what"> </p></div><button type="button" data-act="leave">Rời phòng</button></header>
    <div class="cols"><div class="room">
      <section class="tale"><ol></ol><p class="load"><u><s></s></u><span> </span></p></section>
      <section class="invite"><p>Gửi link này cho bạn bè, hoặc đọc mã phòng <strong> </strong></p><div><input class="link" readonly aria-label="Link vào phòng"><button type="button" class="go" data-act="copy">Sao chép</button></div><p class="near" hidden>Máy chủ này chỉ mở cho riêng máy bạn. Để người khác vào được, chạy: npm run lan</p></section>
      <section class="seats"><h2>Tổ Chim Cắt <span> </span></h2><ul>${ROW.repeat(MOST)}</ul></section>
      <section class="chapter"><label for="hall-chapter">Chương</label><select id="hall-chapter">${TITLES.map((_,k) => `<option value="${k+1}">${nameOf(k+1,reached(k+1) || k+1 === number)}</option>`).join('')}</select></section>
      <section class="from" hidden><span>Bắt đầu từ</span><div role="group" aria-label="Bắt đầu từ đâu"><button type="button" data-from="on">Chỗ đang dở</button><button type="button" data-from="anew">Đầu chương</button></div></section>
    </div><div class="own"><h2>Bạn là ai?</h2><div data-dress></div><div data-talk></div></div></div>
    <footer><p role="status"> </p><button type="button" class="go" data-act="start"> </button><strong class="wait"> </strong></footer></div>`
  card.className = 'tale-card'
  card.lang = 'vi'
  card.hidden = true
  card.setAttribute('role','status')
  root.append(node,card)
  const get = q => node.querySelector(q), rows = [...node.querySelectorAll('.seats li')], pick = get('select'), foot = get('footer p'), start = get('[data-act="start"]')
  const text = (n, words) => { if (n.textContent !== words) n.textContent = words }
  const hide = (n, off) => { if (n.hidden !== off) n.hidden = off }
  // Who the player is, and his figure once there is a game to draw it.
  const me = {looks:hall.looks,mirror:null}, dress = createDress(me), talk = voiceSection(hall.voice,() => Object.fromEntries(hall.here.filter(id => id !== hall.id).map(id => [id,hall.nameOf(id)])))
  get('[data-dress]').replaceWith(dress.node)
  get('[data-talk]').replaceWith(talk.node)
  let squad = null, open = null, timer = 0, asked = false, said = '', bases = null, anew = true, typed = -1e9, shut = 0, since = 0
  const lobby = {node,card,city,paint,get open() { return open },changed:null}

  // ---- what stands on it ----------------------------------------------------
  const kind = () => {
    if (!hall.code || hall.mode.endsWith('t') || document.getElementById('dawn')?.classList.contains('error')) return null
    if (hall.waiting) return 'wait'
    if (hall.on && hall.newcomer && !hall.leading && !hall.going) return 'late'
    return hall.going && open ? open : null
  }
  function paint() {
    const now = kind()
    // Loaded: in he goes, unless he is just writing his name.
    if (now === 'late' && open && hall.ready && (hall.recap || performance.now()-since > 3000) && performance.now()-typed > TYPING) { const {recap} = hall; hall.settle(); if (recap?.length) tell(recap); return }
    if (now !== open) turn(now)
    if (!open) return
    const wait = open === 'wait', lead = hall.leading && hall.on, late = !wait
    text(get('h1'),wait ? 'Phòng chờ' : 'Chuyện tới đây')
    text(get('.what'),(endless ? 'Giành chốt' : nameOf(number,true))+(late ? ' · cả tổ đang đánh' : ''))
    for (const [q,off] of [['.tale',wait],['.invite',late || !hall.on],['.chapter',late || endless || !hall.on || !lead],['.from',late || !lead || !hall.made || !squad?.under]]) hide(get(q),off)
    if (late) story()
    text(get('.invite strong'),hall.code)
    const link = get('.link'), url = address()
    if (link.value !== url) link.value = url
    hide(get('.near'),!bases || bases.length > 0)
    seats()
    for (const b of node.querySelectorAll('[data-from]')) b.setAttribute('aria-pressed',String((b.dataset.from === 'anew') === anew))
    const w = late ? {line:hall.ready ? 'Vào trận…' : 'Tải xong là bạn vào ngay, đứng cạnh đồng đội.',button:null} : wordsFor({on:hall.on,lead,leader:hall.nameOf(hall.host),mine:hall.percent,slow:hall.slow.map(hall.nameOf),many:hall.here.length,asked,note:hall.note})
    // Another chapter chosen: the one button does that first, lest they begin
    // the one he no longer wants.
    if (other()) Object.assign(w,{line:'Đổi chương thì cả phòng phải tải lại.',button:'Đổi sang chương '+pick.value,off:false,sure:false,wait:null})
    if (hall.going) Object.assign(w,{line:'Đang đổi chương, cả phòng tải lại…',button:null,wait:null})
    text(foot,said || w.line)
    hide(start,!w.button)
    if (w.button) { text(start,w.button); start.disabled = !!w.off; start.classList.toggle('sure',!!w.sure) }
    hide(get('.wait'),!w.wait)
    text(get('.wait'),w.wait ?? ' ')
    dress.paint()
    talk.paint()
  }
  function seats() {
    const ids = [hall.id,...hall.here.filter(id => id !== hall.id)].filter(id => hall.seats.has(id)).sort((a,b) => hall.looks.order.indexOf(a)-hall.looks.order.indexOf(b))
    text(get('.seats h2 span'),ids.length+'/'+MOST)
    const free = rows.map((r,k) => k+1).filter(n => !ids.includes(n))
    rows.forEach((row,k) => {
      const id = ids[k], [badge,view,box,mic] = row.children
      row.classList.toggle('free',!id)
      row.classList.toggle('me',id === hall.id)
      if (!id) { text(badge,String(free[k-ids.length] ?? k+1)); text(box.children[0],'Chỗ trống'); text(box.children[1],' '); text(mic,''); row.dataset.look = ''; return }
      const l = hall.looks.look(id), s = hall.seats.get(id), p = id === hall.id ? hall.percent : s.p
      text(badge,String(id))
      row.style.setProperty('--hue',l.hue)
      row.style.setProperty('--on',inkOn(l.hue))
      text(box.children[0],l.name+(id === hall.id ? ' (bạn)' : ''))
      text(box.children[1],(id === hall.host ? 'Chủ phòng · ' : '')+percent(p))
      row.classList.toggle('there',p >= 100)
      box.querySelector('s').style.transform = `scaleX(${p/100})`
      const own = id === hall.id, m = hall.voice.mates.get(id), on = own ? hall.voice.state === 'on' : !!m?.mic
      text(mic,(own ? hall.voice.talking && on : hall.voice.speaks(id)) ? 'đang nói' : on ? 'mic bật' : 'mic tắt')
      mic.classList.toggle('on',on)
      const look = [l.colour,l.who,l.head,l.face,l.back,id].join()
      if (row.dataset.look !== look) { row.dataset.look = look; view.getContext('2d').clearRect(0,0,112,112); queue.push({row,view,look,l}) }
    })
    picture()
  }
  // Their figures, one at a time: a character who is not here yet is waited
  // for, and shown once more when he is, before the next one's turn.
  const queue = []
  let mirror = null, busy = 0
  function picture() {
    if (!squad || !queue.length || performance.now() < busy) return
    const {row,view,look,l} = queue.shift()
    if (row.dataset.look !== look) return picture()
    mirror ??= squad.mirror(createMirror)
    const draw = () => { if (row.dataset.look === look) view.getContext('2d').drawImage(mirror.canvas,64,6,132,132,0,0,112,112) }
    busy = performance.now()+(mirror.show(l,() => { draw(); busy = 0 }) ? 6000 : 0)
    draw()
  }
  function story() {
    const lines = hall.recap ?? [], all = get('.tale ol')
    if (all.dataset.of !== lines.join('|')) { all.dataset.of = lines.join('|'); all.replaceChildren(...lines.map(t => Object.assign(document.createElement('li'),{textContent:t}))) }
    get('.load s').style.transform = `scaleX(${hall.percent/100})`
    text(get('.load span'),hall.ready ? 'Đã tải xong' : 'Đang tải thành phố '+hall.percent+'%')
  }
  const address = () => {
    const own = /^(localhost|127\.)/.test(location.hostname) && bases?.[0] ? new URL(location.pathname+location.search,bases[0]).href : location.href
    return hall.code ? inviteOf(own,hall.mode,hall.code) : ''
  }
  function turn(now) {
    const was = open
    open = now
    asked = false
    said = ''
    node.hidden = !now
    node.dataset.page = now ?? ''
    clearInterval(timer)
    if (now) {
      timer = setInterval(paint,400)
      since = performance.now()
      if (!was) { anew = !squad?.under; pick.value = number; document.exitPointerLock?.(); if (bases === null) where() }
      get('.squad-card').scrollTop = 0
    } else { dress.name(); if (node.contains(document.activeElement)) document.activeElement.blur(); queue.length = 0; mirror?.rest?.(); for (const r of rows) r.dataset.look = '' }
    lobby.changed?.(!!now)
  }
  async function where() {
    try { const r = await fetch('/squad/where',{cache:'no-store'}); bases = r.ok ? (await r.json()).urls : [location.href] } catch { bases = [location.href] }
    paint()
  }
  // The same lines, small, in play.
  function tell(lines) {
    card.replaceChildren(Object.assign(document.createElement('b'),{textContent:'Chuyện tới đây'}),...lines.map(t => Object.assign(document.createElement('p'),{textContent:t})))
    card.hidden = false
    clearTimeout(shut)
    shut = setTimeout(() => { card.hidden = true },STAYS*1000)
    paint()
  }

  // ---- what is pressed ----------------------------------------------------------
  const other = () => !hall.begun && hall.on && hall.leading && !endless && +pick.value !== number
  function press() {
    if (other() && !hall.going) { dress.name(); location.href = hall.go(String(pick.value)); return paint() }
    if (!hall.leading || !hall.ready) return
    if (hall.slow.length && !asked) { asked = true; return paint() }
    dress.name()
    hall.begin(anew)
  }
  node.addEventListener('click',async e => {
    const b = e.target.closest?.('button'), act = b?.dataset.act
    if (e.target.matches?.('.link')) e.target.select()
    if (!b) return
    said = ''
    if (act === 'start') return press()
    asked = false
    if (act === 'leave') { hall.leave(); if (!squad) hall.asked = '' }
    if (b.dataset.from) anew = b.dataset.from === 'anew'
    if (act === 'copy') {
      const box = get('.link')
      box.select()
      // The clipboard proper is only for secure addresses.
      try { if (navigator.clipboard) await navigator.clipboard.writeText(box.value); else document.execCommand('copy'); said = 'Đã sao chép link.' } catch { said = 'Chọn link rồi bấm Cmd+C hoặc Ctrl+C.' }
      setTimeout(() => { said = ''; paint() },4000)
    }
    paint()
  })
  node.addEventListener('input',() => { typed = performance.now() })
  pick.addEventListener('change',() => { asked = false; paint() })
  // Nothing pressed here is meant for the game behind it.
  const field = t => t?.matches?.('input:not([readonly]),select')
  for (const type of ['keydown','keyup','keypress']) addEventListener(type,e => {
    if (!open) return
    e.stopImmediatePropagation()
    if (type === 'keydown' && e.key === 'Enter' && e.target.name === 'name') e.target.blur()
    if (!field(e.target) && !node.contains(e.target) && ['Space','Tab','ArrowUp','ArrowDown'].includes(e.code)) { if (e.code !== 'Tab') e.preventDefault() }
  },true)
  for (const type of ['pointerdown','pointerup','mousedown','mouseup','click','wheel','touchstart','touchend','contextmenu']) node.addEventListener(type,e => e.stopPropagation(),{passive:true})
  hall.watch.add(paint)
  hall.voice.watch.add(() => { if (open) paint() })

  // The game is there. `s`: the squad (index.js).
  function city(s) { squad = s; me.mirror = s.mirror; paint() }
  return lobby
}
