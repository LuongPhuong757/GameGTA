// The squad on the screen: who is in it and how he is, a name over each, all
// with the number and the colour he is known by (looks.js),
// the way to one who is down, and what the player waits for when he is.
import {Vector3} from 'three'
import {place} from '../action/hud.js'
import {voiceSigns} from './voice-ui.js'
import {MOST} from './crew.js'
import {inkOn} from './looks.js'
import './squad.css'
import './voice.css'

export function createSquadHud(squad, battle, motor, camera) {
  const root = document.createElement('div')
  root.className = 'mates'
  root.lang = 'vi'
  root.hidden = true
  root.innerHTML = `<div class="roll"><small><em> </em><q> </q></small>${'<p hidden><em> </em><b> </b><i><u></u></i><span> </span></p>'.repeat(MOST)}</div>
    ${'<div class="tag" hidden><div><em> </em><b> </b><span> </span></div></div>'.repeat(MOST-1)}
    <div class="help" hidden><b> </b><i><u></u></i></div>
    <div class="fallen" hidden><b> </b><span> </span><i><u></u></i></div>
    <div class="note" hidden role="status"> </div>`
  document.body.append(root)
  const get = q => root.querySelector(q), rows = [...root.querySelectorAll('.roll p')], tags = [...root.querySelectorAll('.tag')], p = new Vector3()
  const talk = voiceSigns(squad.voice,get('.roll'),() => !!squad.code)
  const hide = (node, off) => { if (node.hidden !== off) node.hidden = off }
  const text = (node, words) => { if (node.textContent !== words) node.textContent = words }
  const dyed = (node, m) => { const em = node.querySelector('em'); text(em,String(m.id || 1)); if (node.dataset.hue !== m.hue) { node.dataset.hue = m.hue; node.style.setProperty('--hue',m.hue); node.style.setProperty('--on',inkOn(m.hue)) } }
  // How near the middle of the picture a tag is in the way of the aim.
  const AIM = 80
  const fill = (node, share) => { node.style.transform = `scaleX(${Math.max(0,Math.min(1,share)).toFixed(3)})` }
  function draw(off) {
    hide(root,!!off || !squad.code)
    if (root.hidden) return
    const {mates,helping,near} = squad, over = battle.state === 'lost' || battle.state === 'won' || !!squad.over, down = battle.down && !over
    dyed(get('.roll small'),squad.looks.look())
    text(get('.roll q'),'Phòng '+squad.code+(mates.length ? '' : ' · đang đợi đồng đội'))
    rows.forEach((row,k) => {
      const m = mates[k]
      hide(row,!m)
      if (!m) return
      dyed(row,m)
      text(row.querySelector('b'),m.name)
      fill(row.querySelector('u'),m.out ? 0 : m.down ? m.bleed/30 : m.share)
      text(row.querySelector('span'),m.out ? 'trở lại: '+m.bleed+' giây' : m.down ? 'cần cứu' : m.away ? 'tạm vắng' : '')
      row.classList.toggle('down',m.down)
    })
    const taken = []
    tags.forEach((tag,k) => {
      const m = mates[k]
      hide(tag,!m || !m.known || m.out || over || helping === m)
      if (tag.hidden) return
      p.copy(m.position).setY(m.position.y+(m.down ? .9 : 2.05)).applyMatrix4(camera.matrixWorldInverse)
      const behind = p.z > 0, far = m.position.distanceTo(motor.position)
      p.applyMatrix4(camera.projectionMatrix)
      const at = place(p.x,p.y,behind,innerWidth,innerHeight,52)
      // Side by side in the distance, one over the other: each can be read.
      const half = at.out && !m.down ? 12 : 38+m.name.length*(far > 35 ? 3.6 : 4.4)
      for (let n = 0; n < taken.length; n++) for (const [x,y,w] of taken) if (Math.abs(x-at.x) < w+half && Math.abs(y-at.y) < 24) at.y = y-24
      taken.push([at.x,at.y,half])
      tag.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      dyed(tag,m)
      tag.classList.toggle('far',far > 35)
      // Out of the picture only his number, which way he is, unless he needs help.
      tag.classList.toggle('out',at.out && !m.down)
      tag.classList.toggle('dim',!m.down && squad.aiming && Math.hypot(at.x-innerWidth/2,at.y-innerHeight/2) < AIM)
      text(tag.querySelector('b'),m.name)
      text(tag.querySelector('span'),m.down ? 'Cứu · '+m.bleed+' giây' : far > 12 ? Math.round(far)+' m' : '')
      tag.classList.toggle('down',m.down)
    })
    talk.draw(mates,rows,tags)
    const help = get('.help')
    hide(help,!near || down || over)
    if (near) { text(help.children[0],helping ? 'Đang cứu '+near.name+'…' : 'Giữ E để cứu '+near.name); fill(help.querySelector('u'),helping ? squad.share : 0) }
    const fallen = get('.fallen')
    hide(fallen,!down)
    if (down) {
      const by = mates.find(m => m.help === squad.id)
      text(fallen.children[0],by ? by.name+' đang cứu bạn' : battle.out ? 'Bạn đã gục' : 'Bạn bị bắn gục')
      text(fallen.children[1],by ? ' ' : battle.out ? 'Bạn trở lại cạnh đồng đội sau '+Math.max(1,Math.ceil(battle.due))+' giây' : 'Đồng đội còn '+Math.ceil(battle.bleed)+' giây để cứu bạn')
      fill(fallen.querySelector('u'),by ? by.aid : battle.out ? 1-battle.due/battle.long : battle.bleed/30)
      fallen.classList.toggle('saved',!!by || battle.out)
    }
    hide(get('.note'),!squad.note)
    if (squad.note) { text(get('.note'),squad.note); get('.note').classList.toggle('over',over) }
  }
  return {draw,root}
}
