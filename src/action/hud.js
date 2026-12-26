// The action modes' read-outs, in Vietnamese: the two buttons that start
// them, health, score, combo, the ring on the target a strike would take, a
// mark or an edge arrow for every enemy, and the card at the end.
import { Vector3 } from 'three'
import { HEALTH } from './fight.js'
import './action.css'

export const NAMES = {hunt:'Săn drone', chase:'Rượt đuổi', dodge:'Né đạn'}
const KEYS = {hunt:'1', chase:'2', dodge:'3'}
const LOST = {health:'Bạn đã hết máu', time:'Hết giờ', away:'Mục tiêu đã chạy thoát'}
const MARKS = 12

export function clock(s) {
  const whole = Math.max(0,Math.ceil(s))
  return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')
}

// Where a point falls on a screen of w by h: on it, or where on its edge
// the arrow to it goes. `v`: the point in clip space over w, with `behind`.
export function place(x, y, behind, w, h, edge = 54) {
  let px = (x*.5+.5)*w, py = (.5-y*.5)*h
  if (!behind && px > edge && px < w-edge && py > edge && py < h-edge) return {x:px,y:py,out:false,way:0}
  let dx = px-w/2, dy = py-h/2
  if (behind) { dx = -dx; dy = -dy }
  const k = Math.min((w/2-edge)/Math.max(1e-6,Math.abs(dx)),(h/2-edge)/Math.max(1e-6,Math.abs(dy)))
  return {x:w/2+dx*k, y:h/2+dy*k, out:true, way:Math.atan2(dx,-dy)}
}

export function hud({camera, start, leave, strike, yank}) {
  const root = document.createElement('div')
  root.className = 'act'
  root.lang = 'vi'
  root.innerHTML = `
    <div class="hurt"></div>
    ${'<div class="foe" hidden><i></i><span> </span></div>'.repeat(MARKS)}
    <div class="aim" hidden><svg viewBox="0 0 54 54"><path d="M4 16V4h12M38 4h12v12M50 38v12H38M16 50H4V38"/><circle cx="27" cy="27" r="3"/></svg></div>
    <div class="modes"><button data-go="hunt"><kbd>1</kbd>${NAMES.hunt}</button><button data-go="chase"><kbd>2</kbd>${NAMES.chase}</button><button data-go="dodge"><kbd>3</kbd>${NAMES.dodge}</button></div>
    <div class="top" hidden><b> </b><span> </span><div class="bar foehp"><i></i></div><div class="bar away"><i></i></div></div>
    <div class="life" hidden role="img" aria-label="Máu"><div class="bar"><i></i></div></div>
    <div class="combo" hidden><b> </b><span> </span></div>
    <div class="banner" hidden role="status"><b> </b><span> </span></div>
    <div class="thumbs"><button data-do="zip">Lao</button><button data-do="yank">Giật</button></div>
    <div class="card" hidden><h2> </h2><p> </p><dl></dl><div><button class="go"> </button><button class="quit"><kbd>R</kbd>Thoát</button></div></div>`
  document.body.append(root)
  const get = query => root.querySelector(query)
  const top = get('.top'), title = get('.top b'), under = get('.top span'), hp = get('.foehp'), away = get('.bar.away')
  const life = get('.life'), combo = get('.combo'), banner = get('.banner'), aim = get('.aim'), card = get('.card'), red = get('.hurt')
  const modes = get('.modes'), thumbs = get('.thumbs')
  const marks = [...root.querySelectorAll('.foe')].map(node => ({node,label:node.querySelector('span')}))
  const text = (node,value) => { if (node.firstChild.data !== value) node.firstChild.data = value }
  const hide = (node,value) => { if (node.hidden !== value) node.hidden = value }
  const scale = (node,k) => { node.firstElementChild.style.transform = `scaleX(${Math.max(0,Math.min(1,k)).toFixed(3)})` }
  let gone = 0, blood = 0, shown = 0, again = 'hunt'

  // A press on a button is not one on the game under it.
  for (const button of root.querySelectorAll('button')) button.tabIndex = -1
  for (const button of modes.children) button.onclick = () => start(button.dataset.go)
  get('.card .go').onclick = () => start(again)
  get('.card .quit').onclick = () => leave()
  for (const button of thumbs.children) button.onpointerdown = e => {
    e.preventDefault()
    ;(button.dataset.do === 'zip' ? strike : yank)()
  }

  function say(head, line = '', time = 2) {
    text(banner.children[0],head)
    text(banner.children[1],line || ' ')
    hide(banner.children[1],!line)
    // From the start again, for a new banner over an old one.
    banner.hidden = true
    void banner.offsetWidth
    banner.hidden = false
    gone = time
  }
  function hurt(share) { blood = Math.min(1,blood+share) }
  function pop() {
    combo.classList.remove('pop')
    void combo.offsetWidth
    combo.classList.add('pop')
  }
  function result({kind,won,reason,score,facts,record}) {
    again = kind
    gone = 0
    banner.hidden = true
    text(card.children[0],won ? 'Hạ gục!' : 'Thất bại')
    text(card.children[1],won ? 'Bạn đã hạ được mục tiêu' : LOST[reason] ?? '')
    const list = [['Điểm',score.toLocaleString('vi')],...facts,[record ? 'Kỷ lục mới!' : 'Kỷ lục',facts.best]]
    card.children[2].replaceChildren(...list.map(([name,value]) => {
      const cell = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
      cell.style.display = 'block'
      dt.textContent = name
      dd.textContent = value
      cell.append(dt,dd)
      return cell
    }))
    const go = card.querySelector('.go'), key = document.createElement('kbd')
    key.textContent = KEYS[kind]
    go.replaceChildren(key,won ? 'Màn tiếp' : 'Chơi lại')
    card.hidden = false
  }

  const p = new Vector3()
  function locate(at) {
    p.copy(at).applyMatrix4(camera.matrixWorldInverse)
    const behind = p.z > 0
    p.applyMatrix4(camera.projectionMatrix)
    // Behind the eye the projection turns over; place() turns it back.
    return place(p.x,p.y,behind,innerWidth,innerHeight)
  }

  // `idle`: whether the buttons may show, out of a mode.
  function draw(fight, dt, {idle, touch, off, body}) {
    hide(root,!!off)
    if (off) return
    root.classList.toggle('touch',!!touch)
    const on = fight.on, live = on || fight.state === 'won' || fight.state === 'lost'
    hide(modes,live || !idle)
    hide(top,!on)
    hide(life,!on)
    hide(thumbs,!on || fight.kind === 'dodge')
    if (on || live) hide(card,on)
    else hide(card,true)
    if (gone > 0 && (gone -= dt) <= 0 || !live) hide(banner,true)
    blood = Math.max(0,blood-dt*1.6)
    const low = on && fight.health < HEALTH*.3 ? .35+.15*Math.sin(fight.t*7) : 0
    const share = Math.max(blood,low)
    if (Math.abs(share-shown) > .004) red.style.opacity = shown = share
    if (!on) {
      hide(combo,true)
      hide(aim,true)
      for (const {node} of marks) hide(node,true)
      return
    }
    const {craft} = fight
    if (fight.kind === 'hunt') {
      text(title,fight.wave ? 'Đợt '+fight.wave : 'Sẵn sàng')
      text(under,(fight.foes.length ? 'Còn '+fight.foes.length+' drone · ' : '')+fight.score.toLocaleString('vi')+' điểm')
    } else if (fight.kind === 'dodge') {
      text(title,fight.wave ? 'Màn '+fight.wave+' · '+clock(fight.left) : 'Sẵn sàng')
      text(under,fight.foes.length && !fight.engaged ? 'Lại gần drone để tính giờ' : Math.round(fight.score).toLocaleString('vi')+' điểm')
    } else {
      text(title,fight.engaged ? clock(fight.left) : 'Cấp '+fight.level)
      text(under,fight.engaged ? (craft?.slow > 0 ? 'Đang bật khiên · ' : '')+'Cách '+Math.round(fight.gap)+' m · '+fight.score.toLocaleString('vi')+' điểm' : 'Áp sát mục tiêu')
    }
    hide(hp,!craft)
    hide(away,!craft || fight.away <= 0)
    if (craft) { scale(hp,craft.hp/craft.max); scale(away,1-fight.away) }
    scale(life.firstElementChild,fight.health/HEALTH)
    life.classList.toggle('low',fight.health < HEALTH*.3)
    hide(combo,fight.combo < 2)
    if (fight.combo > 1) {
      text(combo.children[0],'×'+fight.combo)
      text(combo.children[1],fight.kind === 'dodge' ? 'Suýt trúng' : 'Liên hoàn')
      combo.style.opacity = fight.kind === 'dodge' ? 1 : Math.min(1,fight.comboLeft/1.5).toFixed(2)
    }
    camera.updateMatrixWorld()
    const target = fight.zip?.foe ?? fight.lock
    hide(aim,!target)
    if (target) {
      const at = locate(target.p)
      aim.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) rotate(${fight.zip ? 45 : 0}deg)`
    }
    marks.forEach(({node,label},i) => {
      const foe = fight.foes[i]
      hide(node,!foe)
      if (!foe) return
      const d = foe.p.distanceTo(body)
      p.copy(foe.p)
      p.y += foe.size+.9
      const at = locate(p)
      node.classList.toggle('out',at.out)
      node.classList.toggle('craft',foe.kind === 'craft')
      if (at.out) node.style.setProperty('--way',at.way.toFixed(2)+'rad')
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      hide(label,!at.out && d < 60 && foe !== craft)
      text(label,Math.round(d)+' m')
    })
  }
  return {draw,say,hurt,pop,result,root}
}
