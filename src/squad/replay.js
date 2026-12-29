// "Xem phim đầu chương" on the pause card: the film once more, for him alone;
// the others play on, and he is safe meanwhile (soldier/film/). A row under
// the voices' (soldier/speech-ui.js), whose `rows` it joins. `film()`: the
// chapter's; `watch()`: shuts the card and begins it, and says whether.
export function withFilm(rows, {film, watch}) {
  const row = document.createElement('div')
  row.className = 'row replay'
  row.innerHTML = '<button type="button"> </button><small> </small>'
  const [button,why] = row.children
  function paint(said = '') {
    row.hidden = !film()
    button.textContent = film()?.intro ? 'Xem phim mở đầu' : 'Xem phim đầu chương'
    why.textContent = said
  }
  button.addEventListener('click',() => { if (!watch()) paint('Đứng dậy và xuống xe rồi hãy xem.') })
  rows.node.append(row)
  paint()
  return {node:rows.node,paint() { rows.paint(); paint() }}
}
