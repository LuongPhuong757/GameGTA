// What the squad has settled in one chapter and the later ones remember:
// {fact: value}, plain data, kept by the chapter it was so at the end of.
// Each chapter starts from what the one before it left; a chapter played over
// again leaves its own anew.
//   family  'saved' | 'lost'     those who were held in chapter 1
//   proof   how many pieces of evidence, 0 up
//   route   'river' | 'road'     which way Lâm was sent in chapter 2
//   held    'lam' | 'ha'         whom Khôi has in the castle: Lâm, or, he being
//                                dead by the squad's own fire in chapter 2,
//                                engineer Hà in his stead; never settled: Lâm
//   barge   'saved' | 'lost'     the boat with the bomb in chapter 3
//   boatmen 'saved' | 'lost'     and those who could steer it
//   arms    'sunk' | 'loose'     the ship with the enemy's ammunition
//   book    'read' | 'lost'      the ledger of chapter 4, whole or half a page
//   brother 'friend' | 'bound' | 'dead'  Vy's brother, a hired soldier
//   kyoto   'quiet' | 'loud'     whether they woke there (`shift`: at whose watch)
//   below   how many he has left alive behind him on the way out of there: only
//           while that lasts (summit.js), and no chapter's to remember
//   safe    'open' | 'shut'      Khôi's orders, in the castle of chapter 6
//   lam     'alive' | 'dead'     whether they stayed with him there (dead since
//                                chapter 2 where `held` is 'ha')
//   ha      'alive' | 'dead'     the same of Hà, where she was the one held
//   khoi    'hurt' | 'free'      or went after the colonel
//   bombs   'clear' | 'lost'     the two on the coral island in chapter 5
//   engineer 'power' | 'radio'   who was got off it: Tín, who knows the city's
//                                grid, or Hà, who knows transmitters (where
//                                she is `held`: Nguyệt, as good at it)
//   grid    'lit' | 'dark'       the city's power in chapter 8
//   deal    'real' | 'fake' | 'refused'  what Khôi was given there for Vy
//   ally    'brother' | 'boatmen' | 'folk' | 'alone'   who came along in chapter 9
//   wing    'fuel' | 'radar' | 'barracks'              which quarter was broken first
//   folk    'saved' | 'lost'     those shut in the bus in chapter 7
//   tape    'kept' | 'lost'      Vy's own recording there (kept: a proof more)
//   signal  'strong' | 'weak'    the transmitter on the tower, by its bomb
//   colonel 'spare' | 'arrest' | 'kill'   what became of Khôi
//   air     'all' | 'hide'       whether the squad's own page was read out
//   reach   'far' | 'near'       how many heard it
//   end     which of the four endings it came to (ten.js)
// A beat's or a line's `when` (director.js): the story in which Lâm lived to be
// taken, and the one in which the player shot him.
export const LAM = {held:['lam',null]}, HA = {held:'ha'}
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
