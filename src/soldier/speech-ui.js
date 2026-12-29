// The voices of the characters on the pause card: on or off, and how loud, a
// row under the look speeds (game/input/speeds.js), whose `rows` it joins.
export function withSpeech(rows, speech) {
  const row = document.createElement('div')
  row.className = 'row speech'
  row.innerHTML = '<label for="speech-volume">Tiếng nhân vật</label><button type="button" class="flip" aria-label="Tiếng nhân vật"></button>'+
    '<input type="range" id="speech-volume" min="0" max="150" step="5" aria-label="Âm lượng tiếng nhân vật"><output for="speech-volume"></output>'
  const [flip,slider,said] = ['button','input','output'].map(name => row.querySelector(name))
  function paint() {
    const loud = Math.round(speech.volume*100)+'%'
    flip.textContent = speech.on ? 'Bật' : 'Tắt'
    flip.setAttribute('aria-pressed',speech.on)
    slider.value = Math.round(speech.volume*100)
    slider.disabled = !speech.on
    slider.setAttribute('aria-valuetext',loud)
    said.textContent = loud
  }
  flip.addEventListener('click',() => { speech.switch(); paint() })
  slider.addEventListener('input',() => { speech.louder(slider.value/100); paint() })
  rows.node.append(row)
  paint()
  return {node:rows.node,paint() { rows.paint(); paint() }}
}
