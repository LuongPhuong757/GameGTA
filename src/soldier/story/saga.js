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
//   book    'read' | 'lost'      the ledger of chapter 4, whole or half a page
//   brother 'friend' | 'bound' | 'dead'  Vy's brother, a hired soldier
//   kyoto   'quiet' | 'loud'     whether they woke there (`shift`: at whose watch)
//   safe    'open' | 'shut'      Khôi's orders, in the castle of chapter 6
//   lam     'alive' | 'dead'     whether they stayed with him there
//   khoi    'hurt' | 'free'      or went after the colonel
//   bombs   'clear' | 'lost'     the two on the coral island in chapter 5
//   engineer 'power' | 'radio'   who was got off it: Tín, who knows the city's
//                                grid, or Hà, who knows transmitters
//   grid    'lit' | 'dark'       the city's power in chapter 8
//   deal    'real' | 'fake' | 'refused'  what Khôi was given there for Vy
//   ally    'brother' | 'boatmen' | 'folk' | 'alone'   who came along in chapter 9
//   wing    'fuel' | 'radar' | 'barracks'              which quarter was broken first
//   folk    'saved' | 'lost'     those shut in the bus in chapter 7
//   tape    'kept' | 'lost'      Vy's own recording there (kept: a proof more)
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
