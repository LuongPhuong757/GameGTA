// The crosshair, which opens as the rifle's aim does, and the rounds left.
const style = `
.rifle-aim{position:fixed;left:50%;top:50%;width:0;height:0;z-index:1;pointer-events:none}
.rifle-aim i{position:absolute;background:#f4f3ee;box-shadow:0 0 0 1px rgba(12,13,16,.62)}
.rifle-aim i:nth-child(-n+2){width:9px;height:2px;top:-1px}
.rifle-aim i:nth-child(n+3):nth-child(-n+4){width:2px;height:9px;left:-1px}
.rifle-aim b{position:absolute;width:3px;height:3px;left:-1.5px;top:-1.5px;border-radius:50%;background:#e2483d;box-shadow:0 0 0 1px rgba(12,13,16,.6)}
.rifle-rounds{position:fixed;right:max(26px,env(safe-area-inset-right));bottom:84px;z-index:1;pointer-events:none;color:#f4f3ee;text-align:right;
  font:italic 700 15px/1 'Barlow Condensed',sans-serif;letter-spacing:.05em;text-shadow:0 1px 2px rgba(8,9,12,.8),0 0 10px rgba(8,9,12,.45)}
.rifle-rounds strong{display:inline-block;font-size:52px;font-weight:800;letter-spacing:0;font-variant-numeric:tabular-nums}
.rifle-rounds span{font-size:22px;opacity:.75;margin-left:6px}
.rifle-rounds em{display:block;height:3px;margin:7px 0 0 auto;width:112px;background:rgba(244,243,238,.25);box-shadow:0 0 0 1px rgba(12,13,16,.35)}
.rifle-rounds em::after{content:"";display:block;height:100%;width:calc(var(--left)*100%);background:#f4f3ee}
.rifle-rounds.low strong{color:#ff6a5c}
.rifle-rounds.low em::after,.rifle-rounds.busy em::after{background:#d63a35}
.rifle-aim.eye i,.rifle-aim.eye b{display:none}
.rifle-aim.on i{background:#ff5a4a}
.rifle-aim s{position:absolute;inset:0;display:none}
.rifle-aim.shut s{display:block}.rifle-aim.shut b{display:none}.rifle-aim.shut i{opacity:.35}
.rifle-aim s::before,.rifle-aim s::after{content:"";position:absolute;width:16px;height:3px;left:-8px;top:-1.5px;background:#ff4a3a;box-shadow:0 0 0 1px rgba(12,13,16,.6)}
.rifle-aim s::before{transform:rotate(45deg)}.rifle-aim s::after{transform:rotate(-45deg)}
.rifle-aim u{position:absolute;inset:0;opacity:0}
.rifle-aim u::before,.rifle-aim u::after{content:"";position:absolute;width:34px;height:2.5px;left:-17px;top:-1px;background:linear-gradient(90deg,#fff 34%,transparent 34% 66%,#fff 66%);filter:drop-shadow(0 0 1px #000)}
.rifle-aim u::before{transform:rotate(45deg)}.rifle-aim u::after{transform:rotate(-45deg)}
.rifle-aim u.kill::before,.rifle-aim u.kill::after{background:linear-gradient(90deg,#ff4a3a 34%,transparent 34% 66%,#ff4a3a 66%);width:44px;left:-22px}
.rifle-scope{position:fixed;inset:0;z-index:0;pointer-events:none;color:#e9ece8;font:600 14px/1.5 Barlow,sans-serif;text-shadow:0 1px 3px #000;
  background:radial-gradient(circle at 50% 50%,transparent 0 41vmin,rgba(4,5,7,.55) 42.6vmin,#040507 44vmin)}
.rifle-scope i{position:absolute;background:rgba(8,9,11,.92)}
.rifle-scope i:nth-child(1){left:calc(50% - 43vmin);width:33vmin;top:calc(50% - 1.5px);height:3px}.rifle-scope i:nth-child(2){right:calc(50% - 43vmin);width:33vmin;top:calc(50% - 1.5px);height:3px}
.rifle-scope i:nth-child(3){top:calc(50% + 10vmin);height:33vmin;left:calc(50% - 1.5px);width:3px}
.rifle-scope i:nth-child(4){left:calc(50% - 10vmin);width:20vmin;top:calc(50% - .5px);height:1px}.rifle-scope i:nth-child(5){top:calc(50% - 10vmin);height:20vmin;left:calc(50% - .5px);width:1px}
.rifle-scope b{position:absolute;width:4px;height:4px;left:calc(50% - 2px);top:calc(50% - 2px);border-radius:50%;background:#ff3b2c}
.rifle-scope.on b{box-shadow:0 0 0 3px rgba(255,59,44,.45)}
.rifle-scope p{position:absolute;margin:0;left:50%;top:calc(50% + 30vmin);transform:translateX(-50%);text-align:center;white-space:nowrap}
.rifle-scope p strong{font:italic 800 24px/1 'Barlow Condensed',sans-serif}
.rifle-scope p u{display:block;height:3px;width:120px;margin:5px auto 0;background:#e9ece8;transform-origin:50% 50%}
.rifle-scope.held p u{background:#7fd0ff}
.rifle-aim[hidden],.rifle-rounds[hidden],.rifle-scope[hidden]{display:none}`

export function createHud(arms, camera) {
  const sheet = document.createElement('style')
  sheet.textContent = style
  document.head.append(sheet)
  const aim = document.createElement('div'), rounds = document.createElement('div'), scope = document.createElement('div')
  aim.className = 'rifle-aim'
  aim.innerHTML = '<i></i><i></i><i></i><i></i><b></b><u></u><s></s>'
  rounds.className = 'rifle-rounds'
  // The scope of a marksman's gun: all is black but the round of its glass.
  scope.className = 'rifle-scope'
  scope.innerHTML = '<i></i><i></i><i></i><i></i><i></i><b></b><p><strong></strong><br><small>Lăn chuột: phóng to · Shift: nín thở</small><u></u></p>'
  rounds.innerHTML = '<strong></strong><span> </span><em></em>'
  for (const node of [aim,rounds,scope]) { node.setAttribute('aria-hidden','true'); node.hidden = true; document.body.append(node) }
  const [left,right,top,bottom] = aim.querySelectorAll('i'), number = rounds.querySelector('strong')
  const cross = aim.querySelector('u')
  let tick = 0, on = false, shut = false
  let gap = -1, count = -1, bar = -1, shown = null, zoom = '', air = ''
  // `battle`: {tick, kill, down}: how fresh the last hit is, 1 to 0.
  function draw(off, battle = null) {
    off = off || !!battle?.down
    if (aim.hidden !== off) aim.hidden = rounds.hidden = off
    const eye = !off && !!arms.scoped
    if (scope.hidden === eye) scope.hidden = !eye
    if (off) return
    if (eye) {
      const times = arms.power.toFixed(1).replace('.0','')+'×', wind = arms.breath.toFixed(2)
      if (times !== zoom) scope.querySelector('strong').textContent = zoom = times
      if (wind !== air) scope.querySelector('u').style.transform = `scaleX(${air = wind})`
      scope.classList.toggle('on',!!arms.on)
      scope.classList.toggle('held',!!arms.held)
    }
    if (aim.classList.contains('eye') !== eye) aim.classList.toggle('eye',eye)
    const px = Math.round((5+arms.spread/Math.tan(camera.fov*Math.PI/360)*innerHeight/2+arms.kick*5)*2)/2
    if (px !== gap) {
      gap = px
      left.style.left = -px-9+'px'; right.style.left = px+'px'
      top.style.top = -px-9+'px'; bottom.style.top = px+'px'
      // The sights' own dot is enough once they are on.
    }
    if (on !== !!arms.on) aim.classList.toggle('on',on = !!arms.on)
    // Something is in the way of the barrel.
    if (shut !== !!arms.shut) aim.classList.toggle('shut',shut = !!arms.shut)
    if (battle && tick !== battle.tick) {
      cross.style.opacity = tick = battle.tick
      cross.classList.toggle('kill',battle.kill)
    }
    aim.style.opacity = arms.reload >= 0 ? .35 : 1
    // With the launcher up, the rockets left (ordnance/).
    const other = arms.other ?? null, left1 = other ?? arms.rounds, spare = other !== null ? arms.called : '/ '+(arms.slot?.left ?? 0)
    if (spare !== shown) { shown = spare; count = -1; rounds.querySelector('span').textContent = spare }
    if (left1 !== count) {
      count = left1
      number.textContent = count
      rounds.classList.toggle('low',other === null && count <= Math.max(1,arms.size*.23))
    }
    const share = Math.round((arms.reload >= 0 ? arms.reload : arms.rounds/arms.size)*200)/200
    if (share !== bar) {
      bar = share
      rounds.style.setProperty('--left',share)
      rounds.classList.toggle('busy',arms.reload >= 0)
    }
  }
  return {draw}
}
