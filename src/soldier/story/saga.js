// What the squad has settled in one chapter and the later ones remember:
// {fact: value}, plain data, kept by the chapter it was so at the end of.
// Each chapter starts from what the one before it left; a chapter played over
// again leaves its own anew.
//
// A riddle (one in every chapter) is the one thing that can be lost with the
// story going on; what it left is felt further on. Where a fact is not there
// at all, a chapter being played by itself, each plays as if nothing hung on it.
//   radio   'heard' | 'lost'     1: their radio, to be listened to: 2, 3 where a
//                                team comes from is told sooner and a patrol is
//                                less, or there is an ambush and a patrol more
//   canal   'open' | 'shut'      2: the gates: Lâm goes by water, a boat brings
//                                things in 4; or only the road is left, and in 3
//                                they wait at the way in
//   barge   'saved' | 'lost'     3: the boat with the bomb: the six aboard, old
//                                the old ferryman among them, help in 5, 6, 7; or
//                                are dead, and there are more on the shores
//   book    'read' | 'lost'      4: the ledger, whole or half a page: in 5 the
//                                hours of the watch or a team more; in 8, 9 Khôi
//                                has to bargain and leaves a box, or a team more
//   bombs   'clear' | 'lost'     5: the two on the coral island: its people help
//                                in 6, 8; or he who kept the measurements dies,
//                                and 6 has been warned
//   safe    'open' | 'shut'      6: Khôi's orders in the castle: in 7 where the
//                                bus is, in 8, 9 his guards on the maps; or not
//   folk    'saved' | 'lost'     7, by the bus: those shut in it: they help in 8, 9; or three
//                                are dead (all, for one who drove on: `bus`)
//   tape    'kept' | 'lost'      7, in the studio: Vy's own recording (a proof more);
//                                lost too to one who stayed with the bus
//   grid    'lit' | 'dark'       8: the city's power: light in 9 and one lever less
//                                at the power house; or dark, a wave more in 9, and
//                                the engineer who held a switch for him is dead
//   order   'got' | 'lost'       9: how the bomb of 10 is made: fewer wires there;
//                                or all of them, and a wave more
//   signal  'strong' | 'weak'    10: the transmitter on the tower, by its bomb
//
// Settled in other ways:
//   proof   how many pieces of evidence, 0 up. Of eight (MOST, ENOUGH): 1 the lorry's papers
//           (for who left the family), 3, 4, 5, 6, 7 the tape (for who left the
//           bus), 8, 9; a real ledger given away in 8 takes one again. Five are
//           enough (ten.js).
//   family  'saved' | 'lost'     those who were held in chapter 1
//   route   'river' | 'road'     which way Lâm was sent in chapter 2
//   held    'lam' | 'ha'         whom Khôi has in the castle: Lâm, or, he being
//                                dead by the squad's own fire in chapter 2,
//                                engineer Hà in his stead; never settled: Lâm
//   boatmen 'saved' | 'lost'     those who could steer a boat, in chapter 3
//   arms    'sunk' | 'loose'     the ship with the enemy's ammunition
//   brother 'friend' | 'bound' | 'dead'  Út, Vy's brother, a hired soldier
//   kyoto   'quiet' | 'loud'     whether they woke there (`shift`: at whose watch)
//   below   how many he has left alive behind him on the way out of there: only
//           while that lasts (summit.js), and no chapter's to remember
//   engineer 'power' | 'radio' | 'dead'  who was got off the island: he who knows
//                                the city's grid, or Hà, who knows transmitters
//                                (where she is `held`: another, as good at it);
//                                'dead' once lost with the grid of chapter 8, and
//   fallen  'tin' | 'ha' | 'nguyet'  who it was
//   lam     'alive' | 'dead'     whether they stayed with him in the castle (dead
//                                since chapter 2 where `held` is 'ha')
//   ha      'alive' | 'dead'     the same of Hà, where she was the one held
//   khoi    'hurt' | 'free'      or went after the colonel
//   bus     'stay' | 'on'        whether he stopped for those in it in chapter 7
//   deal    'real' | 'fake' | 'refused'  what Khôi was given for Vy in chapter 8
//   ally    'brother' | 'boatmen' | 'folk' | 'alone'   who came along in chapter 9
//   wing    'fuel' | 'radar' | 'barracks'              which quarter was broken first
//   ken     'spared' | 'dead'    Kền, of the old squad, met on the quay of 3: by the
//                                boat with the bomb (`barge`); what became of him is
//                                felt in 4, 5, 7 and 10
//   vac     'asked' | 'obeyed'   Vạc, met in the village of 6: by what the safe gave
//                                away; he is dead either way: 9, 10
//   nhan    'home' | 'lost'      Nhạn, met in the dark of 8: by the city's power: 9, 10
//   mic     'on' | 'off'         whether Vy was let speak at the headquarters of 9:
//                                what she was about, 10 tells
//   trust   'near' | 'wary' | 'gone'   never settled by itself: what Vy has come to
//                                think of him, worked out from all of it as a
//                                chapter begins (`trust`, below). Felt in how she
//                                speaks, 8, 10, and once in what she does, 10
//   colonel 'spare' | 'arrest' | 'kill'   what became of Khôi
//   air     'all' | 'hide'       whether the squad's own page was read out
//   reach   'far' | 'near'       how many heard it
//   end     which of the four endings it came to (ten.js)

// A beat's or a line's `when` (director.js): the story in which Lâm lived to be
// taken, and the one in which the player shot him.
export const LAM = {held:['lam',null]}, HA = {held:'ha'}
// How she speaks to him in 5 and 6: as ever, or, her brother being dead by his
// hand, in as few words as will do.
export const WARM = {brother:['friend','bound',null]}, COLD = {brother:'dead'}
// How many pieces of evidence there are to be had, and how many it takes:
// written on the card after every chapter (../status.js).
export const MOST = 8, ENOUGH = 5
export function evidence(facts) {
  const n = Math.min(MOST,Number(facts?.proof) || 0), well = n >= ENOUGH, text = `Có ${n}. ${well ? `Từ ${ENOUGH} trở lên là chúng hết đường chối` : `Phải đủ ${ENOUGH} thì chúng mới hết đường chối`}.`
  return {name:'Bằng chứng',won:text,lost:text,well,sign:well ? '✓' : '·'}
}
// What of all he has settled lies between Vy and him: those he left, each time
// there was somebody to be left; Lâm, by his own round, and her brother, which
// weigh more; that he once gave everything for her, which makes up for two of
// them, though never for her brother; and that he did not believe her when she asked it of him. No riddle
// lost is among them: that was no choice of his. null: nothing is known of him.
const LEFT = [['family','lost'],['boatmen','lost'],['court','go'],['bus','on']]
export function trust(f) {
  if (['family','boatmen','held','brother','court','bus','deal','mic'].every(k => (f[k] ?? null) === null)) return null
  let owed = LEFT.filter(([k,v]) => f[k] === v).length+(f.held === 'ha' ? 2 : 0)+(f.brother === 'dead' ? 3 : 0)
  if (f.deal === 'real') owed = Math.max(0,owed-2)
  if (f.mic === 'off') owed += 2
  return owed >= 4 ? 'gone' : owed >= 2 || f.brother === 'dead' ? 'wary' : 'near'
}
const KEY = 'chim-cat-saga'
const read = () => { try { return JSON.parse(globalThis.localStorage?.getItem(KEY)) ?? {} } catch { return {} } }
export const recall = chapter => { const f = read()[chapter]; return f && typeof f === 'object' ? {...f} : {} }
// What a chapter begins with: what the one before it left, and what Vy makes of it.
export function brought(chapter) {
  const {trust:_, ...f} = recall(chapter-1), now = trust(f)
  return now ? {...f,trust:now} : f
}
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

// When the story was last played on this machine, in ms. Who comes back after
// `AWAY` to a chapter he had begun is told where he was (recap.js): the film
// before it is not shown to him again.
const LAST = 'chim-cat-last'
export const AWAY = 3*3600e3
export function played(now = Date.now()) { try { globalThis.localStorage?.setItem(LAST,String(now)) } catch { /* private window */ } }
export function away(now = Date.now()) {
  let then = NaN
  try { then = Number(globalThis.localStorage?.getItem(LAST) ?? NaN) } catch { /* private window */ }
  return Number.isFinite(then) && now-then >= AWAY
}

// The whole story over again: nothing settled is left, nor any dice.
export function afresh() { for (const key of [KEY,RUN,LAST]) try { globalThis.localStorage?.removeItem(key) } catch { /* private window */ } }
// Which endings have been come to on this machine, ever; `end` adds one.
const ENDS = 'chim-cat-ends'
export function endings(end = null) {
  let all = []
  try { all = JSON.parse(globalThis.localStorage?.getItem(ENDS)) ?? [] } catch { /* none yet */ }
  if (!Array.isArray(all)) all = []
  if (end && !all.includes(end)) { all = [...all,end]; try { globalThis.localStorage?.setItem(ENDS,JSON.stringify(all)) } catch { /* private window */ } }
  return all
}
