// What was said last, to be read again: the last few lines of the story, on N
// ("nghe lại"), for who had his hands full while they were spoken. It keeps
// what the foot of the picture showed (status.js) and nothing else.
export const KEPT = 5, SHOWN = 9
export function createRecall({keep = KEPT} = {}) {
  const lines = []
  let last = null
  return {lines,
    // `now`: the story's; its `said` counts the lines.
    hear(now) {
      const {line} = now
      if (!line?.text || line.id === last) return false
      last = line.id
      lines.push([line.who,line.text])
      if (lines.length > keep) lines.shift()
      return true
    },
    clear() { lines.length = 0; last = null }}
}
/* On the page. `recall.used`: whether he has ever asked for it (lessons.js). */
export function createRecallCard(root, recall = createRecall()) {
  const card = document.createElement('div')
  let left = 0, drawn = ''
  card.className = 'recall'
  card.hidden = true
  card.setAttribute('role','log')
  root.append(card)
  const typing = () => /^(?:INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')
  function draw() {
    const now = recall.lines.map(l => l.join('\t')).join('\n')
    if (now === drawn) return
    drawn = now
    card.replaceChildren(...recall.lines.map(([who,text]) => {
      const p = document.createElement('p'), b = document.createElement('b')
      b.textContent = who ?? ''
      p.append(b,(who ? ' ' : '')+text)
      return p
    }))
  }
  // Before the game's own keys.
  addEventListener('keydown',e => {
    if (e.code !== 'KeyN' || e.metaKey || e.ctrlKey || e.altKey || typing() || !recall.lines.length || root.hidden) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat) return
    left = left > 0 ? 0 : SHOWN
    recall.used = true
  },true)
  return Object.assign(recall,{step(dt, now, away) {
    recall.hear(now)
    left = away ? 0 : Math.max(0,left-dt)
    if (left > 0) draw()
    if (card.hidden !== !(left > 0)) card.hidden = !(left > 0)
  }})
}
