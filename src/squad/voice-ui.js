// The squad's talk on the screen (voice.js): its part of the page "Chơi
// chung", and in play a sign for the microphone and one for the loudspeaker
// with their keys, and who is speaking just now.

export const KEYS = {KeyY:'mic',Digit9:'ear'}
const NAMES = {mic:'Y',ear:'9'}
const line = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'
const cross = `<path class="off" ${line} d="M4 4l16 16"/>`
const ICONS = {
  mic:`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.6" y="2.5" width="6.8" height="12" rx="3.4" fill="currentColor"/><path ${line} d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22"/>${cross}</svg>`,
  ear:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 9h4l5.5-5v16l-5.5-5h-4z" fill="currentColor"/><path class="on" ${line} d="M15.5 9q2.6 3 0 6m3-9q5.4 6 0 12"/>${cross}</svg>`
}
// What is said of the microphone: here in full, and in play in a word.
export function wordsOf({state, waiting, talking}, {port = ''} = {}) {
  if (waiting) return ['Bấm một phím hoặc bấm chuột vào trang để bật tiếng.','Bấm chuột để bật tiếng']
  switch (state) {
    case 'asking': return ['Trình duyệt đang hỏi quyền dùng mic. Hãy chọn Cho phép.','Hãy cho phép mic']
    case 'on': return [talking ? 'Mic đang bật. Đồng đội đang nghe bạn nói.' : 'Mic đang bật. Cứ nói bình thường, đồng đội nghe được.','']
    case 'denied': return ['Trình duyệt đang chặn mic. Bấm vào biểu tượng bên trái địa chỉ trang, cho phép Micrô, rồi bật lại.','Mic bị chặn']
    case 'insecure': return ['Địa chỉ này không dùng được mic vì không phải https. Hãy vào bằng link https của chủ phòng'+(port ? ', hoặc nếu đang ngồi ở máy chủ thì mở http://localhost:'+port : '')+'. Bạn vẫn nghe được đồng đội.','Mic cần link https']
    case 'none': return ['Không tìm thấy mic. Cắm mic hoặc tai nghe có mic rồi bật lại.','Không có mic']
    case 'busy': return ['Không mở được mic. Tắt ứng dụng khác đang dùng mic rồi bật lại.','Mic đang bận']
    case 'lost': return ['Mic vừa bị ngắt. Cắm lại rồi bật mic.','Mic bị ngắt']
    case 'old': return ['Trình duyệt này không gửi được tiếng. Hãy dùng Chrome, Edge hoặc Safari bản mới. Bạn vẫn nghe được đồng đội.','Trình duyệt không hỗ trợ mic']
    default: return ['Mic đang tắt. Bật lên rồi cứ nói bình thường, không cần giữ phím.','']
  }
}
const text = (node, words) => { if (node.textContent !== words) node.textContent = words }

/* Its part of the panel, one node that stays the same however often the page
   about it is written anew. `names()`: {id: name} of those in the room. */
export function voiceSection(voice, names) {
  const node = document.createElement('section')
  node.className = 'voice'
  node.setAttribute('aria-label','Nói chuyện')
  const flip = (what, label) => `<div class="row"><span id="voice-${what}">${ICONS[what]}${label}<kbd>${NAMES[what]}</kbd></span><button type="button" class="flip" data-voice="${what}" aria-labelledby="voice-${what}"> </button></div>`
  node.innerHTML = flip('mic','Mic')+flip('ear','Loa')+`<div class="row"><label for="voice-volume">Tiếng đồng đội</label><input type="range" id="voice-volume" min="0" max="200" step="5"><output for="voice-volume"> </output></div><p role="status"> </p><p class="who"> </p>${location.protocol === 'http:' ? '<p class="hint">Qua link http ở trên, bạn bè nghe được nhưng không bật được mic. Muốn cả hai bên cùng nói, hãy gửi link https.</p>' : ''}`
  const [mic,ear] = node.querySelectorAll('.flip'), slider = node.querySelector('input'), [status,who] = node.querySelectorAll('p')
  node.addEventListener('click',e => {
    const what = e.target.closest('[data-voice]')?.dataset.voice
    if (what === 'mic') voice.flipMic()
    if (what === 'ear') voice.flipEar()
  })
  slider.addEventListener('input',() => voice.louder(slider.value/100))
  function paint() {
    if (!node.isConnected) return
    for (const [button,on] of [[mic,voice.mic],[ear,voice.ear]]) { button.setAttribute('aria-pressed',on); text(button,on ? 'Bật' : 'Tắt') }
    const loud = Math.round(voice.volume*100)
    if (+slider.value !== loud) slider.value = loud
    slider.disabled = !voice.ear
    slider.setAttribute('aria-valuetext',loud+'%')
    text(node.querySelector('output'),loud+'%')
    text(status,wordsOf(voice,{port:location.port})[0])
    status.classList.toggle('bad',!['off','on','asking'].includes(voice.state))
    const hint = node.querySelector('.hint')
    if (hint) hint.hidden = voice.state === 'insecure'
    const all = names()
    text(who,[...voice.mates].map(([id,m]) => (all[id] ?? 'Đồng đội')+': '+(voice.speaks(id) ? 'đang nói' : m.mic ? 'mic bật' : 'mic tắt')+(m.ear ? '' : ', loa tắt')).join(' · '))
  }
  voice.watch.add(paint)
  return {node,paint}
}

/* The two signs over the squad's list, and the keys. `able()`: whether the
   player is in a room. */
export function voiceSigns(voice, roll, able) {
  const node = document.createElement('div')
  node.className = 'talk'
  node.innerHTML = ['mic','ear'].map(what => `<button type="button" tabindex="-1" data-voice="${what}">${ICONS[what]}<kbd>${NAMES[what]}</kbd></button>`).join('')+'<span> </span>'
  roll.querySelector('small').after(node)
  const [mic,ear] = node.children
  // Why there is no microphone is said for a while, not for good.
  let state = '', since = 0
  const flip = what => { state = ''; if (what === 'mic') voice.flipMic(); else voice.flipEar() }
  node.addEventListener('click',e => { const what = e.target.closest('[data-voice]')?.dataset.voice; if (what) flip(what) })
  addEventListener('keydown',e => {
    const what = KEYS[e.code]
    if (!what || e.repeat || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !able() || e.isComposing || e.target.isContentEditable || e.target.matches?.('textarea, input:not([type=range]), select')) return
    e.preventDefault()
    flip(what)
  })
  return {draw(mates, rows, tags) {
    mic.className = voice.state === 'on' ? voice.talking ? 'on talks' : 'on' : ''
    mic.setAttribute('aria-label',voice.state === 'on' ? 'Mic đang bật' : 'Mic đang tắt')
    ear.className = voice.ear ? 'on' : ''
    ear.setAttribute('aria-label',voice.ear ? 'Loa đang bật' : 'Loa đang tắt')
    if (voice.state !== state) { state = voice.state; since = performance.now() }
    text(node.lastElementChild,voice.waiting || state === 'asking' || performance.now()-since < 9000 ? wordsOf(voice)[1] : '')
    mates.forEach((m,k) => { const on = voice.speaks(m.id); rows[k]?.classList.toggle('talks',on); tags[k]?.classList.toggle('talks',on) })
  }}
}
