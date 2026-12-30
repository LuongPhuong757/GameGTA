// What the music is to feel like: which mood goes with what is going on. It is
// all worked out from what every machine knows, so that each has its own music
// and nothing of it goes over the net. No sound here (score.js).
//
// The moods: `walk`, on the way with nobody near; `tense`, someone is, or is
// looking for him, or he is not to be heard; `fight`; `boss`; `riddle`;
// `tender`, people who talk; `sorrow`, someone is dead or lost; `rise`, it
// went well; `film`, the one at the beginning. null: silence; a beat that is to
// have none says `mood: 'still'`.
export const MOODS = ['walk','tense','fight','boss','riddle','tender','sorrow','rise','film']

// Who threatens; words of the facts (story/saga.js) that hurt, and that lift.
const FOES = /^(Khôi|Giọng lạ|Lính)/, GONE = /^(dead|lost)$/, WELL = /^(saved|clear|lit|open|strong|far)$/
// Where the rule below would be wrong, by chapter: something that is said in
// the beat, or its goal. A beat may say so itself too: `mood`.
export const APART = [
  [1,/ba người dân sắp bị chở/,'tense'],
  [2,/Một mình thoát khỏi Venice/,'sorrow'],
  [2,/Tới Bến du thuyền đi/,'sorrow'],
  [3,/Không ai gọi\. \.\.\.Nghe đây|còn hai cốc cà phê/,'sorrow'],
  // The one with the rifle turns out to be somebody's brother.
  [4,/Đứng yên! Khoan\.\.\. là anh à/,'tender'],
  [4,/Có ai đang huýt sáo sau dãy nhà|Tôi thấy một người bên máy/,'tense'],
  [5,/tôi nghe thấy tiếng súng ở/,'sorrow'],
  [5,/Phong bì tiền lợp mái/,'sorrow'],
  [6,/Viên đó nhắm vào tôi|mất máu nhiều/,'sorrow'],
  [6,/Khóa lại\. Ra bằng lối sau/,'tense'],
  [7,/Cắt:Vy, tôi xuống núi rồi/,'tense'],
  [7,/Đưa cô ta đi trước khi/,'tense'],
  [7,/Đúng nốt đó là Út toàn/,'sorrow'],
  [8,/Trả lời đi\./,'tense'],
  [9,/Lần này không còn ai để gọi/,'sorrow'],
  [10,/họ trói tôi trên tầng một/,'tense'],
  [10,/Chim\.\.\. về tổ rồi/,'sorrow'],
  [10,/Tòa à\?|Cậu vẫn ngó bên phải/,'tender'],
  [10,/tiếng gì tích tắc/,'tense'],
  [10,/nhưng họ đòi bằng chứng|bật lại trạm bắc/,'tender'],
  [10,/Đưa máy cho tôi|Chính tôi ra lệnh/,'tender'],
  [10,/Không có ngọn đèn nào cả/,'sorrow'],
  [10,/Phong bì lợp mái|Qua sáu giờ rồi/,'sorrow'],
  [10,/Số đo hôm nay: không/,'tender']
]
const facts = when => Object.values(when ?? {}).filter(v => typeof v === 'string')
export const wordsOf = beat => [beat.goal ?? '',...(beat.lines ?? []).map(([who,text]) => (who ?? '')+':'+text)].join('\n')
/* The mood a beat brings of itself, or null: that of a talk is in who speaks,
   how often nobody does, and what the talk is there for. */
export function toneOf(beat, chapter) {
  if (!beat) return null
  if (beat.mood) return beat.mood
  const said = wordsOf(beat), apart = APART.find(([n,words]) => n === chapter && words.test(said))
  if (apart) return apart[2]
  if (beat.kind !== 'talk') return null
  const lines = beat.lines ?? [], still = lines.filter(l => !l[1]).length, why = facts(beat.when)
  if (still > 1 || still && why.some(v => GONE.test(v))) return 'sorrow'
  if (lines.some(l => FOES.test(l[0] ?? ''))) return 'tense'
  if (why.some(v => GONE.test(v))) return 'sorrow'
  return why.some(v => WELL.test(v)) ? 'rise' : 'tender'
}
/* That of the short film before a chapter: `lines`, [who, text, when], those
   of them that are said. */
export const bridgeTone = lines => lines.some(l => facts(l[2]).some(v => GONE.test(v))) ? 'sorrow' : 'walk'

/* `s`: {film: the mood of the one that is on; hush: it is to be still; lost: he is down for good; done:
   the chapter is over; last: the tone it ended on; kind: of the beat; tone: of
   the beat; open: he has a riddle in his hands; hot: there is shooting; siege:
   there was, and more of the same fight is to come; near: someone of the enemy
   is about, or he is being looked for} */
export function moodOf(s) {
  if (s.hush) return null
  if (s.film) return s.film
  if (s.lost) return null
  // A chapter that ends on somebody in danger has no triumph.
  if (s.done) return s.last === 'sorrow' || s.last === 'tense' ? s.last : 'rise'
  if (s.kind === 'boss') return 'boss'
  if (s.tone === 'still') return null
  if (s.tone === 'sorrow') return 'sorrow'
  if (s.hot || s.kind === 'chase') return 'fight'
  if (s.open) return 'riddle'
  if (s.kind === 'solve' || s.kind === 'choose') return s.near ? 'tense' : 'riddle'
  if (s.tone) return s.tone
  // Between one team and the next it is one fight.
  if (s.siege) return 'fight'
  return s.near ? 'tense' : 'walk'
}

// How near one of them is who knows nothing yet, for it to be felt, and one
// who has seen him; in metres.
const NEAR = 45, SEEN = 85, CLOSE = 40, OUT = 8
/* What moodOf asks, read from the game: `env` {battle, camps, patrols, guests,
   foes, story, film: its mood or null, open: () => a riddle is in his hands,
   chapter: its number}. The men are looked at some times a second only. */
export function createWatch(env) {
  const seen = {hot:false,near:false}, s = {}
  let left = 0, at = -2, tone = null, last = null, siege = false
  return function watch(dt) {
    const {battle, camps, patrols, guests, foes, story, chapter} = env, now = story?.now, beat = story?.beat
    if ((left -= dt) <= 0) {
      left = .25
      seen.hot = seen.near = false
      for (const m of foes.men) {
        if (!m.on || m.dead || m.safe || m.spare) continue
        if (m.calm) seen.near ||= m.away < NEAR
        else if (m.seen && m.away < SEEN || m.away < CLOSE && (m.lost ?? 0) < OUT) { seen.hot = true; break }
        else seen.near ||= m.away < SEEN
      }
    }
    if (now && now.at !== at) { at = now.at; if (tone) last = tone; tone = now.done ? null : toneOf(beat,chapter) }
    s.film = env.film?.() ?? null
    s.hush = !!env.hush?.()
    s.lost = battle.state === 'lost'
    s.done = now ? !!now.done : battle.state === 'won'
    s.last = last
    s.kind = now?.done ? null : beat?.kind ?? null
    s.tone = tone
    s.open = !!env.open?.()
    siege = (battle.state === 'fight' || battle.state === 'gap') && (siege || seen.hot)
    s.hot = seen.hot
    s.siege = siege
    s.near = seen.near || battle.state === 'gap' || battle.state === 'fight' || !!battle.raid || !!camps?.engaged || !!patrols?.engaged || !!guests?.engaged || !!(now?.limit && now.at >= 0) || !!beat?.quiet && beat.kind !== 'talk'
    return s
  }
}

// How long a mood stays at the least; how long another must be wanted before it
// comes; and how long there must have been no fight, or nobody near, before
// that music goes. `SOONER`: if people have something to say.
export const STAY = 8, SURE = 1.2, AFTER = {fight:10,boss:4,tense:5,sorrow:4}, SOONER = 4
// What is sad is not over with the last word.
const MOURNS = 18
// These wait for nothing.
const ATONCE = new Set([null,'sorrow','film','boss'])
/* No nervous changes: told each tick what is wanted, says what is played. */
export function createKeeper(first = undefined) {
  let mood = first, next = first, age = 0, wait = 0, all = 0
  return function keep(dt, want) {
    age += dt
    all += dt
    if (want === mood) { next = want; wait = 0; return mood }
    if (want !== next) { next = want; wait = 0 } else wait += dt
    const out = AFTER[mood] ?? SURE, need = want === 'fight' ? .5 : want === 'tense' || mood === 'tense' && want === 'riddle' ? SURE : want === 'tender' || want === 'riddle' || want === 'rise' ? Math.min(SOONER,out) : out
    // At the very start nothing has been heard yet.
    const now = all < 3 || mood === undefined || mood === null || mood === 'film' || ATONCE.has(want) || want === 'fight' && wait >= need || mood === 'fight' && want === 'tense' && wait >= out || !(mood === 'fight' && want === 'tense') && wait >= need && age >= (mood === 'sorrow' ? MOURNS : STAY)
    if (now) { mood = want; age = wait = 0 }
    return mood
  }
}
