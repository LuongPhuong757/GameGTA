// The torch on the player's rifle, for a night without power (blackout.js):
// it helps him to see, and whoever looks his way sees him. On and off with L,
// or its button among what he carries (ordnance/hud.js).
export function createTorch(self, say = () => {}) {
  let button = null, shown = null
  const turn = () => { if (self.down) return; self.torch = !self.torch; say('snap',.4) }
  self.torch = false
  const page = typeof document !== 'undefined'
  // Before the game's own keys, which have the sky on this one.
  if (page) addEventListener('keydown',e => {
    if (e.code !== 'KeyL' || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) turn()
  },true)
  return {turn,step() {
    if (self.down) self.torch = false
    if (!page || shown === self.torch) return
    if (!button) {
      const home = document.querySelector('.gear')
      if (!home) return
      button = document.createElement('button')
      Object.assign(button,{type:'button',tabIndex:-1,innerHTML:'<kbd>L</kbd><small>Đèn pin</small><strong>TẮT</strong>'})
      button.setAttribute('aria-label','Đèn pin')
      button.addEventListener('pointerdown',e => { e.preventDefault(); e.stopPropagation(); turn() })
      home.append(button)
    }
    shown = self.torch
    button.classList.toggle('on',shown)
    button.lastChild.textContent = shown ? 'BẬT' : 'TẮT'
  }}
}
