// The soldier's two look speeds on the pause card itself, under the settings
// (overlay.js), as well as on his Controls page (guide.js): the look, and the
// look through the sights. Both are kept at once by sense.js.
import { SLOWEST, FASTEST, STEP } from './sense.js'

export const times = speed => `${+speed.toFixed(2)}×`

const row = (id, act, name, speed) => `<div class="row speed"><label for="${id}">${name}</label>`+
  `<input type="range" id="${id}" data-act="${act}" min="${SLOWEST}" max="${FASTEST}" step="${STEP}" value="${speed}" aria-valuetext="${times(speed)}">`+
  `<output for="${id}">${times(speed)}</output></div>`

// `on`: which page they are on, since both pages are in one document.
export const speeds = ({speed = 1, aim = 1} = {}, on = 'look') =>
  row(on+'-speed','speed','Độ nhạy chuột',speed)+row(on+'-aim','aim','Độ nhạy khi ngắm',aim)

// A slider of either page was moved. Whether it was one of these.
export function slide(input, sense) {
  const act = input.dataset?.act
  if (act !== 'speed' && act !== 'aim') return false
  if (act === 'aim') sense.setAim(input.value)
  else sense.setSpeed(input.value)
  tell(input,act === 'aim' ? sense.aim : sense.speed)
  return true
}
function tell(input, speed) {
  input.setAttribute('aria-valuetext',times(speed))
  const said = input.parentElement.querySelector('output')
  if (said) said.textContent = times(speed)
}

// The two on the pause card: {node, paint()}; paint() shows what the other
// page has made of them since.
export function speedRows(sense) {
  const node = document.createElement('div')
  node.className = 'speeds'
  node.setAttribute('role','group')
  node.setAttribute('aria-label','Độ nhạy')
  node.innerHTML = speeds(sense,'card')
  node.addEventListener('input',e => slide(e.target,sense))
  return {node,paint() {
    for (const input of node.querySelectorAll('input')) {
      const speed = input.dataset.act === 'aim' ? sense.aim : sense.speed
      input.value = speed
      tell(input,speed)
    }
  }}
}
