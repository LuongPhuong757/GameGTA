// What the squad has settled in one chapter and the later ones remember:
// {fact: value}, plain data, kept by the chapter it was so at the end of.
// Each chapter starts from what the one before it left; a chapter played over
// again leaves its own anew.
//   family  'saved' | 'lost'     those who were held in chapter 1
//   proof   how many pieces of evidence, 0 up
//   route   'river' | 'road'     which way Lâm was sent in chapter 2
//   barge   'saved' | 'lost'     the boat with the bomb in chapter 3
//   boatmen 'saved' | 'lost'     and those who could steer it
//   arms    'sunk' | 'loose'     the ship with the enemy's ammunition
//   signal  'strong' | 'weak'    the transmitter on the tower, by its bomb
//   colonel 'spare' | 'arrest' | 'kill'   what became of Khôi
//   air     'all' | 'hide'       whether the squad's own page was read out
//   reach   'far' | 'near'       how many heard it
//   end     which of the four endings it came to (ten.js)
const KEY = 'chim-cat-saga'
const read = () => { try { return JSON.parse(globalThis.localStorage?.getItem(KEY)) ?? {} } catch { return {} } }
export const recall = chapter => { const f = read()[chapter]; return f && typeof f === 'object' ? {...f} : {} }
export function remember(chapter, facts) {
  try { globalThis.localStorage?.setItem(KEY,JSON.stringify({...read(),[chapter]:{...facts}})) } catch { /* private window */ }
}

// How the dice fell in a chapter not yet over: {seed, rolls}. Kept, so that
// whoever begins it again, even on a page loaded anew, has the same tasks;
// once it is over (`null`) the next time is another.
const RUN = 'chim-cat-run'
const runs = () => { try { return JSON.parse(globalThis.localStorage?.getItem(RUN)) ?? {} } catch { return {} } }
export const running = chapter => { const r = runs()[chapter]; return Number.isFinite(r?.seed) ? r : null }
export function run(chapter, of) {
  try { globalThis.localStorage?.setItem(RUN,JSON.stringify({...runs(),[chapter]:of})) } catch { /* private window */ }
}

// The whole story over again: nothing settled is left, nor any dice.
export function afresh() { for (const key of [KEY,RUN]) try { globalThis.localStorage?.removeItem(key) } catch { /* private window */ } }
// Which endings have been come to on this machine, ever; `end` adds one.
const ENDS = 'chim-cat-ends'
export function endings(end = null) {
  let all = []
  try { all = JSON.parse(globalThis.localStorage?.getItem(ENDS)) ?? [] } catch { /* none yet */ }
  if (!Array.isArray(all)) all = []
  if (end && !all.includes(end)) { all = [...all,end]; try { globalThis.localStorage?.setItem(ENDS,JSON.stringify(all)) } catch { /* private window */ } }
  return all
}
