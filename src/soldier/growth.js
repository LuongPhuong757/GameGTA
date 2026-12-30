// What the soldier is given from chapter to chapter, more each time: health,
// rounds in the first rifle's magazine, and how much of each explosive he can carry. In the
// war for the posts alone, every post taken counts as a chapter.
const GRADES = [
  {health:150,rounds:30,grenade:5,rocket:4,fire:3,smoke:3,flash:3,medkit:3,tnt:3,cover:2},
  {health:165,rounds:33,grenade:5,rocket:4,fire:3,smoke:3,flash:3,medkit:3,tnt:3,cover:2},
  {health:180,rounds:36,grenade:6,rocket:4,fire:3,smoke:3,flash:3,medkit:3,tnt:3,cover:2},
  {health:195,rounds:40,grenade:7,rocket:5,fire:4,smoke:4,flash:4,medkit:3,tnt:3,cover:3},
  {health:210,rounds:43,grenade:7,rocket:5,fire:4,smoke:4,flash:4,medkit:4,tnt:3,cover:3},
  {health:225,rounds:46,grenade:8,rocket:5,fire:4,smoke:4,flash:4,medkit:4,tnt:3,cover:3},
  {health:245,rounds:50,grenade:8,rocket:6,fire:5,smoke:5,flash:5,medkit:4,tnt:3,cover:3},
  {health:260,rounds:53,grenade:9,rocket:6,fire:5,smoke:5,flash:5,medkit:4,tnt:3,cover:4},
  {health:280,rounds:56,grenade:9,rocket:6,fire:6,smoke:6,flash:6,medkit:5,tnt:3,cover:4},
  {health:300,rounds:60,grenade:10,rocket:6,fire:6,smoke:6,flash:6,medkit:5,tnt:3,cover:4}
]
export const gradeOf = n => GRADES[Math.max(1,Math.min(GRADES.length,Math.floor(n) || 1))-1]

// The enemy comes in teams of so many, the next only once the last is down
// and so many seconds have gone by. For two players and more a team is twice
// that; at a post no more than so many stand in all.
export const TEAM = 4, LULL = 8, HELD = 16
export const teamOf = players => players > 1 ? 2*TEAM : TEAM
// What one of them stands and what his rounds do, against what they once did:
// a hundred of health, and a few hundredths of the player's.
export const HARDY = 2, HARSH = 2
// What one stands in chapter `n`: a fifth of the first's more each time.
export const hardyOf = n => HARDY*(1+.2*(Math.max(1,Math.min(GRADES.length,n || 1))-1))
// How many more fire at a time for each player beside the first, and how many
// at the most have the same one under fire.
export const besides = players => Math.ceil(1.5*Math.max(0,players-1)), ATONCE = 4

// How hard the fight is for so many players: one row each, the first number
// for one alone, the last for five. All that is to be tuned after a play test is here.
//
// `about`: how few of them have the squad at a time, all who know of it and are
//   about, a team, marksmen, guards. As one falls the next comes (few.js,
//   battle.js), till as many have come as ever did.
// `stands`: how many stand about in all, those with them who know of nobody yet:
//   the rest of a base or of a team comes as they fall. `house`: the same where
//   there are men in every room (story/quarters.js).
// `next`: from .. to so many seconds after one has fallen the next is on his way.
// `harm`, `hits`: what a round of theirs does, and how often it strikes, against
//   what it does to one alone; `stand`: what one of them stands in the body
//   and limbs. Nobody who came with a duel has any of this.
// `rest`: how long they wait between two bursts, against one alone's.
// `pins`: how many keep up the fire while others go round; `flanks`: how many of
//   those there are at a time (together.js).
// `bunch`: after so many seconds close together, two or more of the squad draw a
//   grenade; `apart`: and so many seconds pass from one such to the next.
// `heavy`: how many in a team wear thick armour before them (roles.js).
// `share`: how much of what lies about there is for each (ordnance/index.js):
//   for the whole squad as much as there is for two.
export const SQUAD = {
  about:[4,5,5,6,6],
  stands:[Infinity,8,8,9,9],
  house:[Infinity,12,12,12,12],
  next:[[2,4],[2,3.5],[1.6,2.8],[1.2,2.3],[1,2]],
  harm:[1,1.05,1.12,1.16,1.20],
  hits:[1,1.04,1.09,1.12,1.15],
  stand:[1,1,1.05,1.10,1.15],
  rest:[1,1,.9,.85,.8],
  pins:[0,1,1,2,2],
  flanks:[0,1,1,1,2],
  bunch:[Infinity,7,6,5,5],
  apart:[Infinity,18,16,14,12],
  heavy:[0,0,1,1,1],
  share:[1,1,.6,.4,.3]
}
export const row = players => Math.max(0,Math.min(5,Math.floor(players) || 1)-1)
export const forSquad = (what, players) => SQUAD[what][row(players)]
// What no squad has to bear, whatever the dice: this much of a player's full
// health, and no more, by one man's rounds within so many seconds, and by those
// of all of them together.
export const FAIR = {part:.9,one:1.6,all:1}
/* How much of `harm` he is done at the moment `t` by `man`; `blows`, what he has had
   of late, [{t, man, harm}], is kept here; `whole`: his full health. */
export function fair(blows, t, man, harm, whole) {
  while (blows.length && t-blows[0].t >= FAIR.one) blows.shift()
  const most = FAIR.part*whole, of = test => blows.reduce((n,b) => n+(test(b) ? b.harm : 0),0)
  const done = Math.max(0,Math.min(harm,most-of(b => t-b.t < FAIR.all),most-of(b => b.man === man)))
  if (done > 0) blows.push({t,man,harm:done})
  return done
}
// The first round of one who has not fired at him yet goes so much wider.
export const FIRST = 1.6

export const ABOUT = SQUAD.about
// `fewer`: so many less, where the machine is short of breath (ease.js).
export const aboutOf = (players, fewer = 0) => Math.max(3,forSquad('about',players)-fewer)
export const nextOf = (players, random = Math.random) => { const [a,b] = forSquad('next',players); return a+(b-a)*random() }
