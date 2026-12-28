// The Controls page of the pause menu: every control the game has, for
// the device in use first (a keyboard and mouse, a touch screen or a
// gamepad), with tabs for the other two. Each line is what it does and
// the keys, buttons or gestures that do it, as controls.js, pointers.js
// and gamepad.js bind them.
import { head } from './ink.js'
import { SLOWEST, FASTEST, STEP } from './sense.js'
import { slide, speeds, times } from './speeds.js'

// [what it does, ...keys]. A key is a <kbd>; words (a gesture) are plain.
export const GUIDE = {
  keyboard: {name:'Keyboard', rows:[
    ['Move', 'W', 'A', 'S', 'D'],
    ['Sprint', 'Shift'],
    ['Walk (hold)', 'C'],
    ['Swing from a point', '~Crosshair on it, click; hold to let go yourself'],
    ['Tug toward a point', '~Click with the crosshair on a roof, the street or a wall level with you'],
    ['Swing by itself (hold)', 'E'],
    ['Jump', 'Space'],
    ['Dive', 'Q', 'Ctrl'],
    ['Look', 'Mouse', '← → ↑ ↓'],
    ['Zoom', 'Mouse wheel'],
    ['Face the checkpoint', 'F', 'T'],
    ['Big map', 'N'],
    ['Leaderboard', 'Tab'],
    ['Restart', 'R', 'V'],
    ['Radio on or off', 'M'],
    ['Radio tuner', 'U'],
    ['Dance, and change it', 'G', '← →'],
    ['Day or night', 'L'],
    ['Hide the HUD', 'H'],
    ['Pause', 'Esc', 'P']
  ], note:'Click the game to aim with the mouse; Esc lets it go. A line shot at the sky takes hold of nothing.'},
  touch: {name:'Touch', rows:[
    ['Move', '~Drag low on the left'],
    ['Run', '~Push the stick far'],
    ['Look', '~Drag anywhere else'],
    ['Zoom', '~Pinch'],
    ['Swing (hold)', '~Swing button'],
    ['Aim the swing', '~Drag on Swing'],
    ['Take a corner', '~Throw Swing sideways'],
    ['Jump', '~Jump button'],
    ['Dive', '~Dive button'],
    ['Face the checkpoint', '~Tap the arrow'],
    ['Big map', '~Tap the map'],
    ['Pause', '~Pause, top right']
  ], note:'Slide between Swing, Jump and Dive without lifting your thumb.'},
  gamepad: {name:'Gamepad', rows:[
    ['Move', 'Left stick'],
    ['Look', 'Right stick'],
    ['Zoom', 'LB', 'RB'],
    ['Sprint', 'LT'],
    ['Swing (hold)', 'RT'],
    ['Jump', 'A'],
    ['Dive', 'B'],
    ['Face the checkpoint', '~Click the right stick'],
    ['Big map', 'Y'],
    ['Restart', 'View'],
    ['Pause', 'Menu']
  ], note:'In the menu: the D-pad moves, A chooses and B goes back.'}
}
// The soldier's (src/soldier), in place of the swinger's.
const SOLDIER = {
  keyboard: {name:'Bàn phím', rows:[
    ['Di chuyển','W','A','S','D'],
    ['Chạy nhanh (giữ)','Shift'],
    ['Ngồi, đi khom: khó trúng đạn, bước không tiếng động (bấm nhanh Shift trái)','Shift','C'],
    ['Nằm, bò: thấp nhất, bắn chắc tay nhất','Z'],
    ['Nghiêng người sang trái, phải để ngó và bắn (giữ)','Q','E'],
    ['Nhảy; đang ngồi hoặc nằm thì đứng dậy; lên bờ khi đang bơi','Space'],
    ['Ngắm (giữ)','Chuột phải'],
    ['Bắn (giữ để bắn liên tục)','Chuột trái'],
    ['Thay đạn','R'],
    ['Cầm lựu đạn nổ, lửa, khói, choáng','G','T','B','V'],
    ['Cầm lựu đạn: giữ để nhắm, thả để ném','Chuột trái'],
    ['Cầm lựu đạn: thôi không ném','Chuột phải'],
    ['Rút dao, cất dao','X'],
    ['Cầm dao: bấm để chém, từ sau lưng thì hạ ngay','Chuột trái'],
    ['Cầm dao: giữ để nhắm, thả để phi, lại gần để nhặt lại','Chuột trái'],
    ['Hai súng chính, súng lục','1','2','3'],
    ['Súng phóng tên lửa','4'],
    ['Nhặt súng dưới chân, đổi với súng đang cầm','F'],
    ['Súng ngắm: phóng to thu nhỏ khi nhìn qua ống','Lăn chuột'],
    ['Súng ngắm: nín thở cho đỡ rung (giữ)','Shift'],
    ['Băng gạc: nhanh, hồi 25% máu, vừa đi vừa băng được','5'],
    ['Túi cứu thương: đứng yên 4,5 giây, hồi 75% máu','6'],
    ['TNT: đặt dưới chân, 5 giây sau nổ, phá vật có dấu vàng','7'],
    ['Khiên dựng: đặt trước mặt để chắn đạn, ngồi sau khiên','8'],
    ['Lên hoặc xuống xe','F'],
    ['Trong xe: ga và phanh, lái','W','S','A','D'],
    ['Trong xe: phanh tay','Space'],
    ['Trong xe: đổi ghế, ghế khách bắn được','E'],
    ['Ca nô, mô tô nước: lên từ bờ hoặc khi đang bơi, rời thuyền','F'],
    ['Trên thuyền: ga, lùi, lái','W','S','A','D'],
    ['Trên thuyền: cua gấp và hãm','Space'],
    ['Trên thuyền: đổi ghế, ghế khách bắn được','E'],
    ['Xa hoặc gần','Lăn chuột'],
    ['Bản đồ lớn: ghim nhiệm vụ, đường đi, chốt địch','M','N'],
    ['Khi đã gục ngã: thử lại','R'],
    ['Chơi chung: bật tắt mic, bật tắt tiếng đồng đội','Y','9'],
    ['Radio','U'],
    ['Ngày hoặc đêm','L'],
    ['Ẩn chữ trên màn hình','H'],
    ['Tạm dừng','Esc','P']
  ], note:'Chế độ Chiếm khu: khiên đỏ trên bản đồ là chốt địch, chấm đỏ là lính bị phát hiện. Tia đỏ là lính bắn tỉa đang ngắm: chạy hoặc nấp. Hạ lính canh rồi đứng trong chốt 10 giây để chiếm. Máu không tự hồi: phải dùng băng gạc hoặc túi cứu thương. Hạ lính và mở thùng gỗ để tìm đạn, lựu đạn, băng gạc, súng. Súng hiếm (AWM, súng 6 nòng) chỉ có trong thùng ở chốt địch và ở tên chỉ huy. Đạn có hạn, hết thì nhặt hộp đạn hoặc súng cùng loại, hoặc dùng dao. Áo giáp đỡ đạn vào người, mũ đỡ đạn vào đầu: cấp 1, 2, 3 đỡ 30, 40, 50% và mòn dần; cấp 3 chỉ có ở chốt địch và chỉ huy. Gục ngã vẫn giữ súng, mất bớt đạn, mất giáp và mũ. Khói che mắt lính, lửa đốt ai đứng trong đó, lựu đạn choáng làm mù tạm thời ai nhìn thấy nó, kể cả đồng đội và bạn. Bấm vào game để dùng chuột ngắm; Esc để thả chuột.'},
  touch: {name:'Cảm ứng', rows:[
    ['Di chuyển','~Kéo góc dưới bên trái'],
    ['Nhìn','~Kéo chỗ khác'],
    ['Bắn (kéo để ngắm)','~Nút lớn'],
    ['Ngắm','~Nút lao xuống'],
    ['Nhảy','~Nút nhảy'],
    ['Ngồi, nằm, nghiêng người','~Bốn nút bên trái'],
    ['Bản đồ lớn','~Chạm bản đồ nhỏ']
  ], note:'Hết đạn thì súng tự thay đạn.'},
  gamepad: {name:'Tay cầm', rows:[
    ['Di chuyển','Cần trái'],
    ['Nhìn','Cần phải'],
    ['Chạy nhanh','LT'],
    ['Bắn','RT'],
    ['Ngắm','B'],
    ['Nhảy','A'],
    ['Lên hoặc xuống xe, thuyền','D-pad lên'],
    ['Đổi ghế','D-pad phải'],
    ['Ngồi, nằm','Bấm cần trái','D-pad xuống'],
    ['Nghiêng người','D-pad trái','D-pad phải'],
    ['Bản đồ lớn','Y']
  ], note:'Hết đạn thì súng tự thay đạn.'}
}
let guide = GUIDE
export const DEVICES = ['keyboard','touch','gamepad']

const escape = text => String(text).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')
const key = k => k.startsWith('~') ? `<span>${escape(k.slice(1))}</span>` : `<kbd>${escape(k)}</kbd>`

// One device's list: a table of two columns, what and how.
export const list = device => {
  const {rows, note} = guide[device]
  return `<dl class="binds">${rows.map(([what,...keys])=>
    `<div><dt>${escape(what)}</dt><dd>${keys.map(key).join('<i>or</i>')}</dd></div>`).join('')}</dl>`+
    `<p class="note">${escape(note)}</p>`
}

// A look speed as the page shows it: 1×, 0.75×, 2.5× (speeds.js).
export { times }

// The camera's settings under the lists (sense.js), the same on every tab:
// the vertical look the other way round, and how fast every look turns.
export const camera = ({invert = false, speed = 1} = {}) =>
  `<section class="camera" aria-labelledby="camera-title"><h3 id="camera-title">Camera</h3>`+
  `<div class="row"><span id="invert-label">Invert vertical look</span>`+
  `<button type="button" class="flip" data-act="invert" aria-pressed="${invert}" aria-labelledby="invert-label">${invert ? 'On' : 'Off'}</button></div>`+
  `<div class="row speed"><label for="look-speed">Look speed</label>`+
  `<input type="range" id="look-speed" data-act="speed" min="${SLOWEST}" max="${FASTEST}" step="${STEP}" value="${speed}" aria-valuetext="${times(speed)}">`+
  `<output for="look-speed">${times(speed)}</output></div>`+
  `<p class="note">For the mouse, touch, the arrow keys and a gamepad's stick. 1× is the game's own.</p></section>`

// The soldier's, in his own language, with the look through the sights too.
const soldierCamera = sense =>
  `<section class="camera" aria-labelledby="camera-title"><h3 id="camera-title">Chuột và góc nhìn</h3>${speeds(sense)}`+
  `<div class="row"><span id="invert-label">Đảo chiều nhìn lên xuống</span>`+
  `<button type="button" class="flip" data-act="invert" aria-pressed="${!!sense.invert}" aria-labelledby="invert-label">${sense.invert ? 'Bật' : 'Tắt'}</button></div>`+
  `<p class="note">Thấp hơn 1× thì tâm súng đi chậm và dễ ngắm hơn. Áp dụng cho cả cảm ứng và tay cầm.</p></section>`

// The page, on `device` ('keyboard', 'touch' or 'gamepad'). `direct`: opened
// straight from play, with an X back to the game. `sense`: the camera's
// settings, shown under the list when given.
export const markup = (device, direct = false, sense = null) => head('controls-title','Controls',direct)+
  `<div class="tabs" role="tablist" aria-label="Device">${DEVICES.map(d=>
    `<button type="button" role="tab" id="controls-${d}" data-device="${d}" aria-selected="${d === device}" aria-controls="controls-list">${guide[d].name}</button>`).join('')}</div>`+
  `<div class="list" id="controls-list" role="tabpanel" tabindex="0" aria-labelledby="controls-${device}">${list(device)}</div>`+
  (sense ? guide === SOLDIER ? soldierCamera(sense) : camera(sense) : '')

// For the menu (overlay.js offer(…, 'controls')): `device()`, the one in use;
// `sense`, the camera's settings (sense.js), changed here and kept at once.
export function controlsPanel({device, sense = null, soldier = false}) {
  guide = soldier ? SOLDIER : GUIDE
  const node = document.createElement('div')
  node.className = 'guide'
  node.setAttribute('role','group')
  node.setAttribute('aria-labelledby','controls-title')
  let back = () => {}, close = () => {}, shown = 'keyboard'
  function paint(on, direct) {
    shown = on
    node.innerHTML = markup(on,direct,sense)
  }
  // The slider moves the view's speed as it goes, and says it.
  node.addEventListener('input',e=>{
    if (sense) slide(e.target,sense)
  })
  node.addEventListener('click',e=>{
    const hit = e.target.closest('button')
    if (!hit) return
    if (hit.dataset.act === 'back') return back()
    if (hit.dataset.act === 'close') return close()
    if (hit.dataset.act === 'invert' && sense) {
      sense.setInvert(!sense.invert)
      hit.setAttribute('aria-pressed',String(sense.invert))
      hit.textContent = soldier ? sense.invert ? 'Bật' : 'Tắt' : sense.invert ? 'On' : 'Off'
      return
    }
    if (hit.dataset.device && hit.dataset.device !== shown) {
      const direct = !!node.querySelector('[data-act="close"]')
      paint(hit.dataset.device,direct)
      node.querySelector(`[data-device="${shown}"]`).focus({preventScroll:true})
    }
  })
  return {node, label:'Controls',
    open(panel, done, from = 'menu', shut = done) {
      back = done
      close = shut
      paint(DEVICES.includes(device()) ? device() : 'keyboard',from === 'play')
      panel.append(node)
      node.querySelector('[aria-selected="true"]').focus({preventScroll:true})
    }}
}
