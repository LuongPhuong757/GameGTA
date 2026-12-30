// How each riddle looks: the device under the hands, and the sheet with its
// rules. Each face is
//   title, well              → its name, and what is said once it is solved
//   start(r, s)              → where the hands are to begin with (`ui`): this
//                              machine's own, never sent on
//   device(r, s, ui)         → the device, as HTML; what can be pressed there
//                              has data-do="what:which"
//   press(r, s, ui, what, n) → a key ('up', 'down', 'left', 'right', 'go',
//                              'digit' with n) or such a press: the move it
//                              makes, or nothing
//   spins                    → that Space is a press of its own there, 'spin'
//   keys(r, s)               → what the keys do, [key, what] each
//   told(r, s, ui)           → the line that is sent to the others
//   sheet(r, s, pick)        → the sheet; `pick`: the row that is chosen to be
//                              sent (as in rows()), -1 for none
//   two                      → it has two places for the hands (roles.js):
//                              `ui.side` is his, 0 or 1, null for both, and
//                              start() and sheet() are given it last
//   turn(s)                  → what of `s` has to change for the hands to
//                              begin anew, if not any of it
import {seen,words} from './bomb.js'
import {FORMS,ORDER,cell,looks} from './radio.js'
import {ALPHABET,rule} from './cipher.js'
import {besides,ways} from './locks.js'
import {HIGH,lampOf,lamps,trace as current} from './grid.js'
import {RIDDLES} from './index.js'
import {glyph} from './glyphs.js'

// Each colour has a name and a pattern as well.
const TINT = {đỏ:'red',xanh:'blue',vàng:'yellow',trắng:'white',tím:'violet'}
const turn = (n, by, most) => (n+by+most)%most, hold = (n, by, most) => Math.max(0,Math.min(most-1,n+by))
const on = yes => yes ? ' on' : ''
const row = (k, pick, html) => `<button class="row${on(k === pick)}" data-do="row:${k}">${html}</button>`
const lead = text => `<p class="lead">${text}</p>`
const step = (n, of) => of > 1 ? `<span class="step">Bước ${Math.min(n+1,of)}/${of}</span>` : ''
const go = (text, more = '') => `<div class="deed">${more}<button class="go" data-do="go"><kbd>Enter</kbd>${text}</button></div>`

const SIDE = ['đèn','seri','hình']
const bomb = {title:'Bom hẹn giờ',well:'Đã gỡ bom',
  start:(r, s) => ({at:seen(r,s).whole[0],wire:0}),
  press(r, s, ui, what, n) {
    const {whole} = seen(r,s), side = SIDE.indexOf(ui.at), k = whole.indexOf(ui.at)
    if (what === 'at') ui.at = SIDE.includes(n) ? n : +n
    if (what === 'digit' && whole[n-1] !== undefined) ui.at = whole[n-1]
    if (what === 'up' || what === 'down') { const by = what === 'up' ? -1 : 1; ui.at = side < 0 ? whole[turn(k,by,whole.length)] : SIDE[turn(side,by,3)] }
    if (what === 'left' && side >= 0) ui.at = whole.includes(ui.wire) ? ui.wire : whole[0]
    if (what === 'right' && side < 0) { ui.wire = ui.at; ui.at = SIDE[0] }
    if (what === 'go' && side < 0) return {cut:ui.at}
  },
  device(r, s, ui) {
    const v = seen(r,s), {light} = v
    return `<div class="bomb"><div class="wires">${r.wires.map((c,k) => {
      const place = v.whole.indexOf(k)
      return place < 0 ? `<div class="wire cut"><b></b><span>đã cắt</span><i class="${TINT[c]}"></i><i class="${TINT[c]}"></i></div>`
        : `<button class="wire${on(ui.at === k)}" data-do="at:${k}"><b>${place+1}</b><span>${c}</span><i class="${TINT[c]}"></i></button>`
    }).join('')}</div><div class="plate">
      <button class="info${on(ui.at === 'đèn')}" data-do="at:đèn"><small>Đèn</small><em class="lamp ${TINT[light.colour]}${light.blinks ? ' blinks' : ''}"></em><strong>${light.colour}, ${light.blinks ? 'nhấp nháy' : 'sáng đều'}</strong></button>
      <button class="info${on(ui.at === 'seri')}" data-do="at:seri"><small>Seri</small><strong class="serial">${r.serial}</strong></button>
      <button class="info${on(ui.at === 'hình')}" data-do="at:hình"><small>Hình</small><span class="signs">${r.signs.map(g => `<span>${glyph(g)}<small>${g}</small></span>`).join('')}</span></button></div></div>
      ${go('Cắt dây '+(v.whole.includes(ui.at) ? v.whole.indexOf(ui.at)+1 : ''),step(s.cut.length,r.steps.length))}`
  },
  keys:() => [['↑ ↓','chọn dây'],['Enter','cắt']],
  told:(r, s, ui) => RIDDLES.bomb.tell(r,s,ui.at),
  sheet:(r, s, pick) => lead(`${step(s.cut.length,r.steps.length)} Đọc từ trên xuống, làm theo dòng <b>đúng đầu tiên</b>. Dây đã cắt không tính.`)
    +(r.steps[Math.min(s.cut.length,r.steps.length-1)]).map((o,k) => { const [when,what] = words(o); return row(k,pick,`<b>${k+1}</b><span>${when}<strong>→ ${what}</strong></span>`) }).join('')}

// A wave over a grid four squares high: so many peaks from side to side.
const W = 240, H = 100, CELL = 22
function trace([peaks,high,form = 0]) {
  const points = [], n = 24, one = [t => (1-Math.cos(t*2*Math.PI))/2,t => 1-Math.abs(2*t-1),t => t >= .25 && t < .75 ? 1 : 0,t => t < .92 ? t/.92 : (1-t)/.08][form]
  for (let k = 0; k < peaks; k++) for (let q = 0; q < n; q++) {
    const t = q/n
    // The upright sides of a square are drawn upright.
    if (form === 2 && (q === n/4 || q === n*3/4)) points.push([k+t,q === n/4 ? 0 : 1])
    points.push([k+t,one(t)])
  }
  points.push([peaks,0])
  return points.map(([x,y],k) => (k ? 'L' : 'M')+(x/peaks*W).toFixed(1)+' '+(H-6-y*high*CELL).toFixed(1)).join('')
}
const wave = (list, named = true) => `<svg class="wave" viewBox="${named ? -16 : 0} 0 ${named ? W+16 : W} ${H}" role="img" aria-label="${looks(list)}">${[0,1,2,3,4].map(k => `<path class="grid" d="M0 ${H-6-k*CELL}H${W}"/>${named && k ? `<text x="-5" y="${H-1-k*CELL}">${k}</text>` : ''}`).join('')}<path class="line" d="${trace(list)}"/></svg>`
const label = (k, n) => k.from ? ((k.from+k.step*n)/10).toFixed(1).replace('.',',') : k.name === 'Bộ lọc' ? 'ABCD'[n] : String(n+1)
const radio = {title:'Bộ đàm của địch',well:'Đã nghe được',
  start:(r, s) => s.tuned ? {at:0,code:[0,0,0]} : {at:0,set:[...r.start]},
  press(r, s, ui, what, n) {
    const list = s.tuned ? ui.code : ui.set, most = s.tuned ? 3 : r.knobs.length
    if (what === 'at') ui.at = +n
    if (what === 'go') return s.tuned ? {code:[...list]} : {set:[...list]}
    if (s.tuned) {
      // Past the last he is at the first again, to write another code over it.
      if (what === 'digit') { list[ui.at] = n; ui.at = turn(ui.at,1,3) }
      if (what === 'left' || what === 'right') ui.at = hold(ui.at,what === 'left' ? -1 : 1,most)
      if (what === 'up' || what === 'down') list[ui.at] = turn(list[ui.at],what === 'up' ? 1 : -1,10)
      if (what === 'more' || what === 'less') { ui.at = +n; list[ui.at] = turn(list[ui.at],what === 'more' ? 1 : -1,10) }
    } else {
      if (what === 'up' || what === 'down') ui.at = turn(ui.at,what === 'up' ? -1 : 1,most)
      if (what === 'more' || what === 'less') ui.at = +n
      const by = {left:-1,less:-1,right:1,more:1}[what]
      if (by) list[ui.at] = turn(list[ui.at],by,r.knobs[ui.at].gives.length)
    }
  },
  device(r, s, ui) {
    const name = `<div class="name"><small>Tên máy</small><strong>${r.name}</strong></div>`
    if (s.tuned) return `<div class="radio">${name}<div class="heard"><small>Nghe được 3 số, <strong>chưa phải mã</strong></small><p>${r.heard.map((n,k) => `<span><b>${n}</b><small>${ORDER[k]}</small></span>`).join('')}</p></div></div>
      <div class="dials code"><small>Nhập mã</small>${ui.code.map((n,k) => `<div class="wheel${on(ui.at === k)}"><button data-do="more:${k}" aria-label="Tăng">▲</button><button class="face" data-do="at:${k}"><small>Ô ${k+1}</small>${n}</button><button data-do="less:${k}" aria-label="Giảm">▼</button></div>`).join('')}</div>${go('Gửi mã',step(1,2))}`
    return `<div class="radio">${name}${wave(r.knobs.map((k,n) => k.gives[ui.set[n]]))}</div>
      <div class="knobs">${r.knobs.map((k,n) => `<div class="knob${on(ui.at === n)}"><small>${k.name}</small><button data-do="less:${n}" aria-label="Giảm">◀</button><button class="dial" data-do="at:${n}" style="--turn:${(ui.set[n]/(k.gives.length-1)*270-135).toFixed(0)}deg"><i></i></button><button data-do="more:${n}" aria-label="Tăng">▶</button><strong>${label(k,ui.set[n])}</strong></div>`).join('')}</div>${go('Bắt sóng',step(0,2))}`
  },
  keys:(r, s) => s.tuned ? [['0–9','nhập số'],['← →','chọn ô'],['Enter','gửi']] : [['↑ ↓','chọn núm'],['← →','vặn'],['Enter','bắt sóng']],
  told:(r, s) => RIDDLES.radio.tell(r,s),
  sheet:(r, s, pick) => s.tuned ? lead(step(1,2)+' Số nghe được <b>chưa phải mã</b>. Điền từng ô theo bảng này:')+r.cells.map((c,k) => row(k,pick,`<span class="big">${cell(c,k)}</span>`)).join('')
    : lead(step(0,2)+' Tìm <b>tên ghi trên máy</b>, chỉnh sóng trên máy cho giống sóng này.')+r.list.map((o,k) => row(k,pick,`<span class="call"><strong>${o.name}</strong>${o.wave[0]} đỉnh, cao ${o.wave[1]} ô${o.wave.length > 2 ? '<br>sóng '+FORMS[o.wave[2]] : ''}</span>${wave(o.wave,false)}`)).join('')}

const cipher = {title:'Máy mật mã',well:'Đã giải mã',
  start:r => ({at:0,turn:r.wheels.map(() => 0)}),
  press(r, s, ui, what, n) {
    if (what === 'at' || what === 'more' || what === 'less') ui.at = +n
    if (what === 'digit' && n && n <= r.wheels.length) ui.at = n-1
    if (what === 'left' || what === 'right') ui.at = turn(ui.at,what === 'left' ? -1 : 1,r.wheels.length)
    const by = {up:-1,less:-1,down:1,more:1}[what]
    if (by) ui.turn[ui.at] = turn(ui.turn[ui.at],by,r.wheels[ui.at].length)
    if (what === 'go') return {word:r.wheels.map((w,k) => w[ui.turn[k]]).join('')}
  },
  device:(r, s, ui) => `<div class="mark"><small>Dấu</small><strong>${r.mark}</strong></div>
    <div class="dials">${r.wheels.map((w,k) => `<div class="wheel${on(ui.at === k)}"><span class="sent">${r.kind === 'signs' ? glyph(r.sent[k]) : r.sent[k]}</span>${r.kind === 'signs' ? `<small>${r.sent[k]}</small>` : ''}
      <button data-do="less:${k}" aria-label="Chữ trước">▲</button><i>${w[turn(ui.turn[k],-1,w.length)]}</i><button class="face" data-do="at:${k}">${w[ui.turn[k]]}</button><i>${w[turn(ui.turn[k],1,w.length)]}</i><button data-do="more:${k}" aria-label="Chữ sau">▼</button></div>`).join('')}</div>${go('Mở khóa')}`,
  keys:() => [['← →','chọn ô'],['↑ ↓','xoay chữ'],['Enter','mở']],
  told:(r, s) => RIDDLES.cipher.tell(r,s),
  sheet(r, s, pick) {
    if (r.kind === 'signs') return lead('Xem <b>dấu</b> trên máy, đọc chữ ở cột của dấu đó.')+`<div class="table">${r.signs.map((g,n) => row(n,pick,`<span class="sign">${glyph(g)}<small>${g}</small></span>${r.marks.map((m,k) => `<span><small>${m}</small>${r.keys[k][n]}</span>`).join('')}`)).join('')}</div>`
    const marks = r.marks.map((_,k) => { const [m,what] = rule(r,k).split(': '); return row(k,pick,`<b class="tag">${m}</b><span>${what[0].toUpperCase()+what.slice(1)}</span>`) }).join('')
    if (r.kind === 'shift') return lead('Xem <b>dấu</b> trên máy, đổi từng chữ theo dòng của dấu đó.')+marks+`<div class="letters">${[...ALPHABET].map(c => `<i>${c}</i>`).join('')}</div><p class="lead">Lùi 1 chữ: D thành C. Tiến 1 chữ: D thành E.</p>`
    return lead('Mỗi chữ là 2 số: <b>hàng</b> và <b>cột</b>. Số nào trước thì xem dấu trên máy.')+marks+`<div class="square"><i></i>${[1,2,3,4,5].map(n => `<b>${n}</b>`).join('')}${[0,1,2,3,4].map(n => `<b class="${pick === r.marks.length+n ? 'on' : ''}">${n+1}</b>`+[...r.square.slice(n*5,n*5+5)].map(c => `<i class="${pick === r.marks.length+n ? 'on' : ''}">${c}</i>`).join('')).join('')}</div>`
  }}

// The scheme: the canal's arms with their gates, A on the left, B on the right.
// `only`: these arms and no other, for one who has but a part of it.
function scheme(o, way = [], only = null) {
  const x = n => 40+n%3*110, y = n => 28+Math.floor(n/3)*62, shown = o.arms.map((arm,k) => [arm,k]).filter(([,k]) => !only || only.includes(k)), used = [...new Set(shown.flatMap(([arm]) => arm))], top = Math.min(...used.map(y))-22
  return `<svg class="scheme" viewBox="0 ${top} 300 ${Math.max(...used.map(y))+22-top}" role="img" aria-label="Sơ đồ kênh">${shown.map(([[a,b],k]) => `<path class="${way.includes(k) ? 'way' : ''}" d="M${x(a)} ${y(a)}L${x(b)} ${y(b)}"/>`).join('')}
    ${used.map(n => `<circle class="turn" cx="${x(n)}" cy="${y(n)}" r="6"/>`).join('')}
    ${shown.map(([[a,b],k]) => `<g class="gate${way.includes(k) ? ' way' : ''}" transform="translate(${(x(a)+x(b))/2} ${(y(a)+y(b))/2})"><circle r="13"/><text y="6">${k+1}</text></g>`).join('')}
    ${[['A',o.a],['B',o.b]].map(([c,n]) => `<g class="end" transform="translate(${x(n)+(c === 'A' ? -18 : 18)} ${y(n)})"><rect x="-13" y="-14" width="26" height="28"/><text y="7">${c}</text></g>`).join('')}</svg>`
}
const board = (r, s) => r.boards[Math.min(s.step,r.boards.length-1)]
const locks = {title:'Cần gạt cửa kênh',well:'Nước đã chảy',
  start:(r, s) => ({at:Math.max(0,board(r,s).arms.findIndex((_,k) => !board(r,s).stuck.includes(k))),levers:[...board(r,s).start]}),
  press(r, s, ui, what, n) {
    const o = board(r,s), most = o.arms.length, set = (k, v) => { if (!o.stuck.includes(k)) ui.levers[k] = v }
    if (what === 'left' || what === 'right') ui.at = turn(ui.at,what === 'left' ? -1 : 1,most)
    if (what === 'up' || what === 'down') set(ui.at,what === 'up' ? 1 : 0)
    if (what === 'digit' && n && n <= most) { ui.at = n-1; set(ui.at,1-ui.levers[ui.at]) }
    if (what === 'flip') { ui.at = +n; set(ui.at,1-ui.levers[ui.at]) }
    if (what === 'go') return {levers:[...ui.levers]}
  },
  device(r, s, ui) {
    const o = board(r,s)
    return `<div class="levers">${o.arms.map((_,k) => { const bad = o.stuck.includes(k); return `<button class="lever${on(ui.at === k)}${bad ? ' bad' : ''}" data-do="flip:${k}"><b>${k+1}</b><span class="slot ${ui.levers[k] ? 'up' : 'down'}"><i></i></span><small>${bad ? 'HỎNG' : ui.levers[k] ? 'LÊN' : 'XUỐNG'}</small></button>` }).join('')}</div>
      <p class="lead">Cửa ghi HỎNG bị kẹt, luôn đóng.</p>${go('Mở nước',step(s.step,r.boards.length))}`
  },
  keys:() => [['← →','chọn cần'],['↑ ↓','gạt'],['1–8','gạt nhanh'],['Enter','mở nước']],
  told:(r, s) => RIDDLES.locks.tell(r,s),
  sheet(r, s, pick) {
    const o = board(r,s), all = ways(o), more = besides(o)
    return lead(step(s.step,r.boards.length)+' Cho nước chảy từ <b>A</b> tới <b>B</b> theo một đường <b>không có cửa hỏng</b>. Mở hết cửa trên đường đó, còn lại đóng.')+scheme(o,all[pick])
      +(all[pick] ? `<p class="picked">${RIDDLES.locks.rows(r,s)[pick]}</p>` : '')
      +row(all.length,pick,`<span>Cần LÊN là <b>${o.up ? 'MỞ' : 'ĐÓNG'}</b>, XUỐNG là <b>${o.up ? 'ĐÓNG' : 'MỞ'}</b></span>`)+(more ? row(all.length+1,pick,`<span><b>${more}</b></span>`) : '')
  }}

// Two locks: each has its own under his hands, and reads for the other one.
const mine = ui => ui.side === null || ui.side === undefined ? [0,1] : [ui.side]
const safe = {title:'Két sắt hai ổ khóa',well:'Két đã mở',two:true,turn:s => s.step,
  start:(r, s, side = null) => ({at:side ? 2 : 0,side,dials:[[0,0],[0,0]]}),
  press(r, s, ui, what, n) {
    const [first,last] = [mine(ui)[0]*2,mine(ui).at(-1)*2+1], hold = k => Math.max(first,Math.min(last,k)), put = v => { ui.dials[ui.at >> 1][ui.at%2] = (v+10)%10 }
    ui.at = hold(['at','more','less'].includes(what) ? +n : ui.at)
    const now = ui.dials[ui.at >> 1][ui.at%2]
    if (what === 'digit') { put(n); ui.at ^= 1 }
    if (what === 'left' || what === 'right') ui.at = hold(ui.at+(what === 'left' ? -1 : 1))
    if (what === 'up' || what === 'more') put(now+1)
    if (what === 'down' || what === 'less') put(now-1)
    if (what === 'go') { const side = ui.at >> 1; if (ui.side === null) ui.at = side ? 0 : 2; return {dial:[side,...ui.dials[side]]} }
  },
  device(r, s, ui) {
    const now = r.steps[Math.min(s.step,r.steps.length-1)], its = mine(ui)
    return `<div class="safe">${its.map(side => { const o = now[side], set = s.set[side]; return `<div class="lock${its.length > 1 && ui.at >> 1 === side ? ' on' : ''}"><strong>Ổ ${side+1}</strong>
      <div class="shows"><span>${glyph(r.signs[o.by])}<small>${r.signs[o.by]}</small></span>${o.number === undefined ? '' : `<span><b>${o.number}</b><small>số ghi</small></span>`}${o.lamp ? `<span><em class="lamp ${TINT[o.lamp]}"></em><small>đèn ${o.lamp}</small></span>` : ''}</div>
      <div class="dials">${ui.dials[side].map((v,k) => `<div class="wheel${on(ui.at === side*2+k)}"><button data-do="more:${side*2+k}" aria-label="Tăng">▲</button><button class="face" data-do="at:${side*2+k}">${v}</button><button data-do="less:${side*2+k}" aria-label="Giảm">▼</button></div>`).join('')}</div>
      <small class="state${set ? ' set' : ''}">${set ? 'Đã đặt '+set.join(' ') : 'Chưa đặt'}</small></div>` }).join('')}
      ${its.length > 1 ? '' : `<p class="lead">Ổ ${2-ui.side} của đồng đội: <b>${s.set[1-ui.side] ? 'đã đặt, chờ bạn' : 'chưa đặt'}</b></p>`}</div>${go('Đặt ổ '+((ui.at >> 1)+1),step(s.step,r.steps.length))}`
  },
  keys:(r, s) => [['0–9','nhập số'],['← →','chọn ô'],['Enter','đặt']],
  told:(r, s, ui) => RIDDLES.safe.tell(r,s,ui.side ?? undefined),
  sheet(r, s, pick, side = null) {
    const rows = r.tables[0].map((_,k) => row(k,pick,`<span class="sign">${glyph(r.signs[k])}<small>${r.signs[k]}</small></span>${[0,1].filter(n => n !== side).map(n => { const [a,b] = r.tables[n][k]; return `<span class="two"><small>Ổ ${n+1}</small><b>${a}</b><b>${r.steps[0][0].number === undefined ? b : `<small>số ghi</small> ${b > 0 ? '+' : '−'} ${Math.abs(b)}`}</b></span>` }).join('')}`)).join('')
    return lead(step(s.step,r.steps.length)+(side === null ? ' Tìm <b>hình trên ổ</b>, đọc hai số ở cột của ổ đó. Đặt ổ 1 rồi ổ 2.' : ` Đây là số của <b>ổ ${2-side}</b>. Hỏi đồng đội ổ đó có <b>hình gì</b>, đọc hai số cho họ.`)+' Cả hai cùng đúng thì mới mở.')
      +`<div class="pairs">${rows}</div>`+(r.swap ? row(r.signs.length,pick,`<span><b>Đèn ${r.swap}</b>: đổi chỗ hai số</span>`) : '')
  }}

// The board of cable pieces: what the current runs through is lit, the figure
// on a piece is what it bears.
const PIECE = 58
function cables(o, turns, at) {
  const {run,out} = current(o,turns), y = n => n*PIECE+PIECE/2, wide = o.wide*PIECE, arm = 'M0 0H'+PIECE/2
  const end = (x, n, yes) => `<path class="cable${yes ? ' live' : ''}" d="M${x} ${y(n)}h16"/>`
  return `<svg class="cables" viewBox="-78 -4 ${wide+156} ${HIGH*PIECE+8}" role="group" aria-label="Bảng dây điện">
    <rect class="plant" x="-78" y="${y(o.from)-17}" width="60" height="34"/><text class="on" x="-48" y="${y(o.from)+6}">TRẠM</text>${end(-17,o.from,true)}
    ${Array.from({length:HIGH},(_,n) => `${end(wide+1,n,out === n)}<g class="out${out === n ? ' live' : ''}" transform="translate(${wide+46} ${y(n)})"><rect x="-29" y="-17" width="58" height="34"/><text y="6">RA ${n+1}</text></g>`).join('')}
    ${o.bent.map((bent,k) => `<g class="piece${run.includes(k) ? ' live' : ''}${on(at === k)}" data-do="spin:${k}" transform="translate(${k%o.wide*PIECE+PIECE/2} ${y(Math.floor(k/o.wide))})"><rect x="${-PIECE/2+2}" y="${-PIECE/2+2}" width="${PIECE-4}" height="${PIECE-4}"/><g style="transform:rotate(${turns[k]*90}deg)"><path class="cable" d="${arm}"/><path class="cable" d="${arm}" transform="rotate(${bent ? 90 : 180})"/></g><circle r="12"/><text y="5">${o.most[k]}</text></g>`).join('')}</svg>`
}
const grid = {title:'Tủ điện thành phố',well:'Đã nối lưới điện',spins:true,
  start:(r, s) => ({at:board(r,s).from*board(r,s).wide,turns:[...board(r,s).start]}),
  press(r, s, ui, what, n) {
    const {wide} = board(r,s), x = ui.at%wide, y = Math.floor(ui.at/wide)
    if (what === 'left' || what === 'right') ui.at = y*wide+turn(x,what === 'left' ? -1 : 1,wide)
    if (what === 'up' || what === 'down') ui.at = turn(y,what === 'up' ? -1 : 1,HIGH)*wide+x
    if (what === 'spin') { if (n !== undefined) ui.at = +n; ui.turns[ui.at] = (ui.turns[ui.at]+1)%4 }
    if (what === 'go') return {turns:[...ui.turns]}
  },
  device(r, s, ui) {
    const o = board(r,s)
    return `<div class="waits-for"><span><small>Khu cần điện</small><strong>${o.name}</strong></span>${r.extra ? `<span><small>Đèn báo</small><em class="lamp ${lampOf(r,o) === 'đỏ' ? 'red' : 'blue'}"></em><strong>${lampOf(r,o)}</strong></span>` : ''}</div>
      ${cables(o,ui.turns,ui.at)}<p class="lead">Số trên dây là sức chịu. Dây yếu hơn mức tải sẽ cháy.</p>${go('Đóng điện',step(s.step,r.boards.length))}`
  },
  keys:() => [['← ↑ ↓ →','chọn dây'],['Dấu cách','xoay'],['Enter','đóng điện']],
  told:(r, s) => RIDDLES.grid.tell(r,s),
  sheet:(r, s, pick) => lead(step(s.step,r.boards.length)+' Xoay dây cho điện chạy từ <b>TRẠM</b> tới <b>một trong hai đường ra</b> của khu đang cần. Mọi đoạn dây đi qua phải chịu được <b>mức tải</b>.')
    +r.list.map((q,k) => row(k,pick,`<span class="quarter"><strong>${q.name}</strong><span>ra <b>${q.outs.map(n => n+1).join(' / ')}</b></span><span>tải <b>${q.load}</b></span></span>`)).join('')
    +(r.extra ? row(r.list.length,pick,`<span><b>${lamps(r)}</b></span>`) : '')}

/* A sheet that is cut (split.js): `list`, his own pieces; `rest`, who has the
   others, as HTML; `own`: the device is his too. */
const ASK = {bomb:'Dòng <b>đúng đầu tiên</b>, tính từ dòng 1, cho biết cắt dây nào. Dây đã cắt không tính.',radio:'Hỏi <b>tên ghi trên máy</b>, đọc phần của tên đó.',cipher:'Hỏi <b>dấu</b> và mật mã trên máy, đọc phần khớp.',
  locks:'Nước chạy từ <b>A</b> tới <b>B</b> theo một đường <b>không có cửa hỏng</b>. Hỏi cửa nào hỏng rồi đọc.',grid:'Hỏi <b>khu nào cần điện</b>, đọc phần của khu đó.',safe:'Hỏi ổ khóa đó có <b>hình gì</b>, đọc hai số của hình.'}
export function cut(kind, r, s, list, pick, rest, own = false) {
  const way = kind === 'locks' ? list[pick]?.way ?? list.find(p => p.way)?.way : null, ways = list.flatMap(p => p.way ?? [])
  const text = kind === 'radio' && s.tuned ? 'Ba số nghe được <b>chưa phải mã</b>. Đọc cách điền từng ô.' : ASK[kind]
  const more = kind === 'cipher' ? r.kind === 'shift' ? `<p class="lead">Lùi 1 chữ: D thành C. Tiến 1 chữ: D thành E.</p>` : r.kind === 'square' ? '<p class="lead">Trong một hàng, chữ đầu là cột 1, chữ cuối là cột 5.</p>' : '' : ''
  return lead((own ? '' : 'Bạn giữ một phần bảng, <b>đọc cho đồng đội</b>. ')+text)+(way ? scheme(board(r,s),way,ways) : '')
    +list.map((p,k) => row(k,pick,kind === 'bomb' ? `<b>${p.head}</b><span>${p.text}<strong>→ ${p.then}</strong></span>` : `${p.sign ? `<span class="sign">${glyph(p.sign)}<small>${p.sign}</small></span>` : ''}${p.head ? `<b class="tag">${p.head}</b>` : ''}<span class="big">${p.text}</span>`)).join('')
    +more+(rest ? `<p class="lead rest">Phần còn lại: ${rest}</p>` : '')
}

export const FACES = {bomb,radio,cipher,locks,safe,grid}
