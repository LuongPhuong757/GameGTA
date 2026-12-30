// A file asked for again. Friends load the game over the room maker's home
// line and a tunnel (npm run lan), and now and then one file of two hundred does
// not come: the line was shut just then, or was too full. One that is not there
// (404) is not asked for twice; anything else is, a few times, further and
// further apart, and never all pages at the same moment.
export const WAITS = [700,2500,7000]
const later = ms => new Promise(done => setTimeout(done,ms*(.8+.4*Math.random())))

// In place of fetch, for files alone: the answer comes when the whole file has.
export async function again(url, how, {get = (...a) => fetch(...a), rest = later} = {}) {
  for (let k = 0;; k++) {
    let failed = null
    try {
      const answer = await get(url,how)
      if (answer.ok) return new Response(await answer.arrayBuffer(),{status:200,headers:answer.headers})
      if (answer.status < 500 && ![408,425,429].includes(answer.status) || k >= WAITS.length) return answer
    } catch (error) { failed = error }
    if (failed && (k >= WAITS.length || failed.name === 'AbortError')) throw failed
    await rest(WAITS[k])
  }
}
// The same for a part of the game itself: tries(() => import('./x.js')).
export async function tries(make, rest = later) {
  for (let k = 0;; k++) {
    try { return await make() } catch (error) {
      if (k >= WAITS.length) throw error
      await rest(WAITS[k])
    }
  }
}
// And for a picture the browser fetches by itself: the image, asked for.
export function picture(image, src, rest = later) {
  let k = 0
  image.onerror = async () => {
    if (k >= WAITS.length) return
    await rest(WAITS[k++])
    image.src = ''
    image.src = src
  }
  image.src = src
  return image
}
