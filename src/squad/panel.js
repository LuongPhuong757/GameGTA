// "Chơi chung" in the pause menu: make a room, or go into a friend's by its
// code, and the link to send them; from there on the page of those who wait has
// it (lobby.js). First of all who he is (dress.js).
import {head} from '../game/input/ink.js'
import {addressOf} from './index.js'
import {tidy} from './room.js'
import {voiceSection} from './voice-ui.js'
import {createDress} from './dress.js'
import {inkOn} from './looks.js'

const escape = text => String(text).replace(/[&<>"']/g,c => '&#'+c.charCodeAt(0)+';')
// One in the list: his number, in his colour, and his name; both `who` and
// what it is made into are others' words, and only text.
const row = (who, me = false) => `<li${me ? ' class="me"' : ''} style="--hue:${who.hue};--on:${inkOn(who.hue)}"><i>${+who.id || 1}</i>${escape(who.name)}${me ? ' (bạn)' : ''}</li>`
const DRESS = '<section class="dress"></section>'
// What it shows. `bases`: where others on the network find this computer;
// null while asked for, false where the server has no rooms. `me`, `others`:
// {id, name, hue} of each.
export function card({code, me, others, lead, note, bases, link, said, from}) {
  const top = head('squad-title','Nhân vật · Chơi chung',from === 'play')+DRESS, say = '<p role="status">'+escape(said || note || '')+'</p>'
  if (bases === false) return top+'<section><p>Trang này đang chạy ở máy chủ chưa có phòng chơi chung. Trên máy chủ, chạy: npm run lan</p></section>'
  if (!code) return top+`<section><p>Chơi cùng 2 đến 5 người. Người tạo phòng nên là máy mạnh nhất.</p><button type="button" class="go" data-act="open">Tạo phòng</button></section>
    <section><p>Bạn bè đã có phòng? Nhập mã:</p><form><input name="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Mã phòng"><button type="submit" class="go">Vào phòng</button></form></section>`+say
  return top+`<section><p>Mã phòng</p><div class="code">${escape(code)}</div></section>
    <section><p>Gửi link này cho bạn bè:</p><input class="link" readonly value="${escape(link)}" aria-label="Link vào phòng">
    ${bases && !bases.length ? '<p>Máy chủ này chỉ mở cho riêng máy bạn. Để người khác vào được, chạy: npm run lan</p>' : ''}<button type="button" class="go" data-act="copy">Sao chép link</button></section>
    <section><p>${lead ? 'Bạn là chủ phòng. Máy bạn điều khiển lính và cốt truyện, đừng tắt trang.' : 'Chủ phòng điều khiển trận đấu.'}</p><ul>${row(me,true)}${others.map(o => row(o)).join('')}</ul></section>
    <div data-talk></div><section><button type="button" class="go" data-act="leave">Rời phòng</button></section>`+say
}

export function squadPanel(squad) {
  const node = document.createElement('div')
  node.className = 'squad-card'
  node.lang = 'vi'
  node.setAttribute('role','group')
  node.setAttribute('aria-labelledby','squad-title')
  let back = () => {}, close = () => {}, from = 'menu', bases = null, said = '', last = '', ticker = 0
  const talk = voiceSection(squad.voice,() => Object.fromEntries(squad.mates.map(m => [m.id,m.name])))
  const dress = createDress(squad)
  const link = () => {
    const own = /^(localhost|127\.)/.test(location.hostname) && bases?.[0] ? new URL(location.pathname+location.search,bases[0]).href : location.href
    return addressOf(own,squad.mode,squad.code)
  }
  function paint() {
    const html = card({code:squad.code,me:squad.looks.look(),others:squad.mates.map(m => squad.looks.look(m.id)),lead:squad.lead,note:squad.note,bases,link:squad.code ? link() : '',said,from})
    if (html === last) { talk.paint(); return dress.paint() }
    last = html
    const kept = node.querySelector('[name="code"]')?.value, had = node.contains(document.activeElement) && dress.node.contains(document.activeElement) ? document.activeElement : null
    node.innerHTML = html
    // His own part stays as it is, with what he is typing in it.
    node.querySelector('.dress')?.replaceWith(dress.node)
    had?.focus({preventScroll:true})
    dress.paint()
    const box = node.querySelector('[name="code"]')
    if (box && kept) box.value = kept
    node.querySelector('[data-talk]')?.replaceWith(talk.node)
    talk.paint()
  }
  async function ask() {
    try { const r = await fetch('/squad/where',{cache:'no-store'}); bases = r.ok ? (await r.json()).urls : false } catch { bases = false }
    paint()
  }
  node.addEventListener('submit',e => { e.preventDefault(); dress.name(); said = squad.join(node.querySelector('[name="code"]').value) ? '' : 'Mã phòng gồm 4 chữ hoặc số'; paint() })
  // The game's keys are not meant while a code is typed.
  node.addEventListener('keydown',e => {
    if (!e.target.matches?.('input') || e.key === 'Escape') return
    e.stopPropagation()
    if (e.key === 'Enter' && e.target.name === 'name') e.target.blur()
  })
  node.addEventListener('click',async e => {
    const act = e.target.closest('[data-act]')?.dataset.act
    if (e.target.matches?.('.link')) e.target.select()
    if (act === 'back') return back()
    if (act === 'close') { dress.name(); return close() }
    said = ''
    if (act === 'open') { dress.name(); squad.open() }
    if (act === 'leave') squad.leave()
    if (act === 'copy') {
      const box = node.querySelector('.link')
      box.select()
      // The clipboard proper is only for secure addresses.
      try { if (navigator.clipboard) await navigator.clipboard.writeText(box.value); else document.execCommand('copy'); said = 'Đã sao chép link' } catch { said = 'Chọn link rồi bấm Cmd+C hoặc Ctrl+C' }
    }
    paint()
  })
  return {node,label:'Nhân vật và chơi chung',
    open(panel, done, origin = 'menu', shut = done) {
      back = done; close = shut; from = origin; last = ''; said = ''
      panel.append(node)
      paint()
      ask()
      clearInterval(ticker)
      ticker = setInterval(() => { if (!node.isConnected || !node.closest('dialog[open]') || node.closest('[hidden]')) return clearInterval(ticker); paint() },500)
    }}
}
