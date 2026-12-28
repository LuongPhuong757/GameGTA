// By the car: how to take it, and in it how fast it goes and what it can
// still take. On a touch screen the same mark is the button.
import './dash.css'
import {nameOf} from './garage.js'

export function createDash(drive) {
  const root = document.createElement('div')
  root.className = 'dash'
  root.lang = 'vi'
  root.hidden = true
  root.innerHTML = `<button type="button" tabindex="-1"><kbd>F</kbd><span></span></button><button type="button" tabindex="-1" class="seat" hidden><kbd>E</kbd><span></span></button>
    <div class="speed" hidden><em></em><strong>0</strong><small>km/h</small><i><b></b></i></div>`
  document.body.append(root)
  root.classList.toggle('touch',matchMedia('(pointer: coarse)').matches)
  const button = root.querySelector('button'), word = button.querySelector('span'), speed = root.querySelector('.speed'), bar = root.querySelector('b'), badge = root.querySelector('em'), digits = root.querySelector('strong'), was = {}
  const other = root.querySelector('.seat')
  other.addEventListener('pointerdown',e => { e.preventDefault(); e.stopPropagation(); drive.swap() })
  button.addEventListener('pointerdown',e => { e.preventDefault(); e.stopPropagation(); drive.toggle() })
  const set = (key, value, act) => { if (was[key] !== value) act(was[key] = value) }
  function draw(off) {
    const {on,near,burning} = drive
    set('off',!!off || !on && !near,v => { root.hidden = v })
    if (root.hidden) return
    set('word',on ? burning ? drive.words?.burning ?? 'Xe cháy! Nhảy ra' : drive.words?.leave ?? 'Xuống xe' : drive.words?.take ?? (near && nameOf(near.type) ? 'Lên xe '+nameOf(near.type) : 'Lên xe'),v => { word.textContent = v })
    set('hot',on && burning,v => root.classList.toggle('hot',v))
    set('on',on,v => { speed.hidden = other.hidden = !v; root.classList.toggle('in',v) })
    if (!on) return
    set('name',nameOf(drive.car?.type),v => { badge.textContent = v })
    set('ride',drive.riding,v => { other.lastChild.textContent = v ? 'Đổi ghế' : 'Sang ghế bắn' })
    // Beside the rounds of his gun, where he can use it.
    set('gun',drive.riding || !!drive.armed,v => root.classList.toggle('ride',v))
    set('v',Math.round(drive.speed*3.6),v => { digits.textContent = v })
    set('hp',Math.round(drive.health),v => { bar.style.width = v+'%'; bar.classList.toggle('low',v < 35) })
  }
  return {draw,root}
}
