// Over the picture: the black bars, what is said, the name of the chapter, and
// how to leave it out.
import './film.css'

export function createScreen(title, touch) {
  const root = Object.assign(document.createElement('div'),{className:'film',hidden:true})
  root.innerHTML = `<div class="dark"></div><i class="bar"></i><i class="bar low"></i>
    <div class="name"><small> </small><h1> </h1><p> </p></div>
    <p class="said" role="log"><b> </b><span> </span></p>
    <p class="gate"> </p><button type="button" class="leave"><u></u><span> </span><kbd> </kbd></button><button type="button" class="offer"><u></u><span> </span></button>`
  document.body.append(root)
  const get = s => root.querySelector(s), dark = get('.dark'), name = get('.name'), said = get('.said'), leave = get('.leave'), gate = get('.gate'), offer = get('.offer')
  for (const [k,text] of [title.number,title.title,title.left].entries()) name.children[k].textContent = text
  const text = (node, value) => { if (node.textContent !== value) node.textContent = value }
  const on = (node, value) => node.classList.toggle('on',value)
  let shade = -1
  return {root,
    show(filming, offering = false) { root.hidden = !filming && !offering; root.classList.toggle('playing',filming); document.body.classList.toggle('filming',filming); if (!filming) { on(name,false); on(said,false); on(leave,false); on(gate,false) } if (!offering) on(offer,false) },
    dark(v) { v = Math.round(Math.max(0,Math.min(1,v))*100)/100; if (v !== shade) dark.style.opacity = shade = v },
    say(line) { on(said,!!line); if (line) { text(said.children[0],line.name); text(said.children[1],line.text) } },
    // `plain`: over the picture and not over black.
    title(v, plain = false) { on(name,v); name.classList.toggle('plain',plain) },
    // The button that leaves it out, there all the while; `share`: how far the key that does the same is held.
    skip(share, words, key) { on(leave,true); leave.children[0].style.transform = `scaleX(${share.toFixed(2)})`; text(leave.children[1],words); text(leave.children[2],key) },
    gate(words) { on(gate,!!words); if (words) text(gate,words) },
    offer(v, share, words) { on(offer,v); if (v) { offer.children[0].style.transform = `scaleX(${share.toFixed(2)})`; text(offer.children[1],words) } },
    button:offer,leave,touch}
}
