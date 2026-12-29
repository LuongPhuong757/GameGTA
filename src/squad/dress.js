// "Nhân vật của bạn" in the panel (panel.js): his name, his colour and what
// he wears, with his figure as it will be. One node of its own, which the
// panel sets back in its place whenever it writes the rest anew.
import {COLOURS,LONGEST,SLOTS,WEARS} from './looks.js'
import {createMirror} from './mirror.js'

const TITLES = {who:'Người',head:'Đầu',face:'Mặt',back:'Lưng'}
// How long he may be typing before the others are told of the name.
const TYPED = 500

export function createDress(squad) {
  const node = document.createElement('section'), {looks} = squad
  node.className = 'dress'
  node.innerHTML = `<div class="view"></div><div class="who"><label>Tên của bạn<input name="name" maxlength="${LONGEST*2}" autocomplete="off" spellcheck="false"></label>
    <p class="hues" role="group" aria-label="Màu của bạn">${COLOURS.map((c,k) => `<button type="button" data-hue="${k}" style="--hue:${c.hue}" aria-label="${c.name}" title="${c.name}"></button>`).join('')}</p><small class="which"> </small></div>
    <div class="slots">${SLOTS.map(s => `<div class="slot" role="group" aria-label="${TITLES[s]}"><span>${TITLES[s]}</span><button type="button" data-slot="${s}" data-by="-1" aria-label="${TITLES[s]}: kiểu trước">‹</button><b aria-live="polite"> </b><button type="button" data-slot="${s}" data-by="1" aria-label="${TITLES[s]}: kiểu sau">›</button></div>`).join('')}</div>`
  const get = q => node.querySelector(q), field = get('input')
  let mirror = null, seen = '', timer = 0
  const text = (n, words) => { if (n.textContent !== words) n.textContent = words }
  // The name he has without giving one is only shown to him, not chosen.
  function name() { clearTimeout(timer); if (looks.own.name || field.value !== looks.look().name) looks.choose({name:field.value}) }
  field.addEventListener('input',() => { clearTimeout(timer); timer = setTimeout(name,TYPED) })
  field.addEventListener('change',() => { name(); field.value = looks.look().name; paint() })
  field.addEventListener('focus',() => field.select())
  node.addEventListener('click',e => {
    const b = e.target.closest?.('button')
    if (!b) return
    const {hue,slot,by} = b.dataset
    if (hue !== undefined) looks.choose({colour:+hue})
    if (slot) { const n = WEARS[slot].length; looks.choose({[slot]:(looks.look()[slot]+ +by+n)%n}) }
    paint()
  })
  // Called each half second while the panel is open: a colour may have been taken.
  function paint() {
    const look = looks.look()
    if (document.activeElement !== field && field.value !== look.name) field.value = look.name
    for (const b of node.querySelectorAll('[data-hue]')) {
      const k = +b.dataset.hue, taken = looks.taken(k)
      b.setAttribute('aria-pressed',String(k === look.colour))
      if (b.disabled !== taken) { b.disabled = taken; b.title = COLOURS[k].name+(taken ? ' · đồng đội đã chọn' : '') }
    }
    text(get('.which'),COLOURS[look.colour].name)
    for (const [k,s] of SLOTS.entries()) text(node.querySelectorAll('.slot b')[k],WEARS[s][look[s]])
    const now = [look.colour,look.who,look.head,look.face,look.back,look.id].join()
    // Before the city is there his figure cannot be drawn (lobby.js).
    if (now === seen || !squad.mirror) return
    mirror ??= squad.mirror(createMirror)
    if (!mirror.canvas.isConnected) get('.view').append(mirror.canvas)
    seen = now
    mirror.show(look,() => dispatchEvent(new Event('resize')))
    // And one picture more of the game that stands still behind (main.js).
    dispatchEvent(new Event('resize'))
  }
  return {node,paint,name}
}
