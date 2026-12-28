// The squad on the screen: who is in it and how he is, a name over each,
// the way to one who is down, and what the player waits for when he is.
import {Vector3} from 'three'
import {place} from '../action/hud.js'
import {NAMES} from './crew.js'
import {voiceSigns} from './voice-ui.js'
import './squad.css'
import './voice.css'

export function createSquadHud(squad, battle, motor, camera) {
  const root = document.createElement('div')
  root.className = 'mates'
  root.lang = 'vi'
  root.hidden = true
  root.innerHTML = `<div class="roll"><small> </small>${NAMES.map(() => '<p hidden><b> </b><i><u></u></i><span> </span></p>').join('')}</div>
    ${'<div class="tag" hidden><b> </b><span> </span></div>'.repeat(NAMES.length-1)}
    <div class="help" hidden><b> </b><i><u></u></i></div>
    <div class="fallen" hidden><b> </b><span> </span><i><u></u></i></div>
    <div class="note" hidden role="status"> </div>`
  document.body.append(root)
  const get = q => root.querySelector(q), rows = [...root.querySelectorAll('.roll p')], tags = [...root.querySelectorAll('.tag')], p = new Vector3()
  const talk = voiceSigns(squad.voice,get('.roll'),() => !!squad.code)
  const hide = (node, off) => { if (node.hidden !== off) node.hidden = off }
  const text = (node, words) => { if (node.textContent !== words) node.textContent = words }
  const fill = (node, share) => { node.style.transform = `scaleX(${Math.max(0,Math.min(1,share)).toFixed(3)})` }
  function draw(off) {
    hide(root,!!off || !squad.code)
    if (root.hidden) return
    const {mates,helping,near} = squad, over = battle.state === 'lost' || battle.state === 'won' || !!squad.over, down = battle.down && !over
    text(get('.roll small'),'Phòng '+squad.code+(mates.length ? '' : ' · đang đợi đồng đội'))
    rows.forEach((row,k) => {
      const m = mates[k]
      hide(row,!m)
      if (!m) return
      text(row.querySelector('b'),m.name)
      fill(row.querySelector('u'),m.down ? m.bleed/30 : m.share)
      text(row.querySelector('span'),m.out ? 'đã gục' : m.down ? 'cần cứu' : m.away ? 'tạm vắng' : '')
      row.classList.toggle('down',m.down)
    })
    tags.forEach((tag,k) => {
      const m = mates[k]
      hide(tag,!m || !m.known || m.out || over || helping === m)
      if (tag.hidden) return
      p.copy(m.position).setY(m.position.y+(m.down ? .9 : 2.05)).applyMatrix4(camera.matrixWorldInverse)
      const behind = p.z > 0, far = m.position.distanceTo(motor.position)
      p.applyMatrix4(camera.projectionMatrix)
      const at = place(p.x,p.y,behind,innerWidth,innerHeight,52)
      tag.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      text(tag.children[0],m.name)
      text(tag.children[1],m.down ? 'Cứu · '+m.bleed+' giây' : far > 12 ? Math.round(far)+' m' : ' ')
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
      text(fallen.children[1],by ? ' ' : battle.out ? 'Bạn trở lại khi trận này xong' : 'Đồng đội còn '+Math.ceil(battle.bleed)+' giây để cứu bạn')
      fill(fallen.querySelector('u'),by ? by.aid : battle.bleed/30)
      fallen.classList.toggle('saved',!!by)
    }
    hide(get('.note'),!squad.note)
    if (squad.note) text(get('.note'),squad.note)
  }
  return {draw,root}
}
